import { safeEqual, makeSession, sessionCookie, tooManyAttempts, recordFailure, clearFailures } from '../_lib/auth.js';
import { json } from '../_lib/store.js';

export async function onRequestPost({ request, env }) {
  if (!env.ADMIN_USER || !env.ADMIN_PASSWORD) {
    return json({ error: 'Yönetici kullanıcı adı/şifresi henüz ayarlanmamış (ADMIN_USER, ADMIN_PASSWORD).' }, 500);
  }
  const ip = request.headers.get('cf-connecting-ip') || 'yerel';
  if (await tooManyAttempts(env, ip)) {
    return json({ error: 'Çok fazla hatalı deneme. 15 dakika sonra tekrar deneyin.' }, 429);
  }
  let body;
  try { body = await request.json(); } catch { return json({ error: 'Geçersiz istek.' }, 400); }
  const userOk = await safeEqual(String(body.username || '').trim(), env.ADMIN_USER);
  const passOk = await safeEqual(String(body.password || ''), env.ADMIN_PASSWORD);
  if (!userOk || !passOk) {
    await recordFailure(env, ip);
    await new Promise(r => setTimeout(r, 600));
    return json({ error: 'Kullanıcı adı veya şifre hatalı.' }, 401);
  }
  await clearFailures(env, ip);
  const token = await makeSession(env, env.ADMIN_USER);
  return json({ ok: true }, 200, { 'set-cookie': sessionCookie(token, request) });
}
