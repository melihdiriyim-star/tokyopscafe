// Yönetici girişi: kullanıcı adı ve şifre Cloudflare'de gizli değişken olarak durur
// (ADMIN_USER, ADMIN_PASSWORD). Oturum, imzalı ve HttpOnly bir çerezle tutulur.

const enc = new TextEncoder();
const COOKIE = 'tps_admin';
const SESSION_HOURS = 12;

function b64url(buf) {
  const bytes = buf instanceof ArrayBuffer ? new Uint8Array(buf) : buf;
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function fromB64url(s) {
  s = s.replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  const bin = atob(s);
  return Uint8Array.from(bin, ch => ch.charCodeAt(0));
}

async function sha256(str) {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(str)));
}

// Sabit zamanlı karşılaştırma (iki değerin özetini karşılaştırır).
export async function safeEqual(a, b) {
  const [x, y] = await Promise.all([sha256(String(a)), sha256(String(b))]);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}

async function hmacKey(env) {
  const secret = env.SESSION_SECRET || `tps:${env.ADMIN_PASSWORD}:${env.ADMIN_USER}`;
  return crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

export async function makeSession(env, user) {
  const payload = b64url(enc.encode(JSON.stringify({ u: user, exp: Date.now() + SESSION_HOURS * 3600e3 })));
  const sig = await crypto.subtle.sign('HMAC', await hmacKey(env), enc.encode(payload));
  return `${payload}.${b64url(sig)}`;
}

export function sessionCookie(token, request) {
  const secure = new URL(request.url).protocol === 'https:' ? '; Secure' : '';
  return `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${SESSION_HOURS * 3600}${secure}`;
}
export function clearCookie(request) {
  const secure = new URL(request.url).protocol === 'https:' ? '; Secure' : '';
  return `${COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${secure}`;
}

function readCookie(request) {
  const raw = request.headers.get('cookie') || '';
  for (const part of raw.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === COOKIE) return v.join('=');
  }
  return null;
}

export async function getUser(request, env) {
  if (!env.ADMIN_PASSWORD) return null;
  const token = readCookie(request);
  if (!token || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  try {
    const ok = await crypto.subtle.verify('HMAC', await hmacKey(env), fromB64url(sig), enc.encode(payload));
    if (!ok) return null;
    const data = JSON.parse(new TextDecoder().decode(fromB64url(payload)));
    if (!data.exp || data.exp < Date.now()) return null;
    return data.u;
  } catch {
    return null;
  }
}

// Değişiklik yapan isteklerde: giriş yapılmış olmalı ve istek panelden gelmeli.
export async function requireAdmin(request, env, { mutate = false } = {}) {
  const user = await getUser(request, env);
  if (!user) return { error: new Response(JSON.stringify({ error: 'Oturum yok veya süresi doldu. Lütfen tekrar giriş yapın.' }), { status: 401, headers: { 'content-type': 'application/json; charset=utf-8' } }) };
  if (mutate && request.headers.get('x-admin') !== '1') {
    return { error: new Response(JSON.stringify({ error: 'Geçersiz istek.' }), { status: 403, headers: { 'content-type': 'application/json; charset=utf-8' } }) };
  }
  return { user };
}

// Basit deneme sınırı: aynı IP'den 15 dakikada en fazla 8 hatalı giriş.
export async function tooManyAttempts(env, ip) {
  if (!env.CONTENT) return false;
  const n = Number((await env.CONTENT.get(`rl:${ip}`)) || 0);
  return n >= 8;
}
export async function recordFailure(env, ip) {
  if (!env.CONTENT) return;
  const n = Number((await env.CONTENT.get(`rl:${ip}`)) || 0) + 1;
  await env.CONTENT.put(`rl:${ip}`, String(n), { expirationTtl: 900 });
}
export async function clearFailures(env, ip) {
  if (env.CONTENT) await env.CONTENT.delete(`rl:${ip}`);
}
