// İçerik deposu: Cloudflare KV (bağlama adı: CONTENT).
// KV'de içerik yoksa sitedeki varsayılan public/content.json kullanılır.

export async function defaultContent(env, url) {
  const r = await env.ASSETS.fetch(new URL('/content.json', url));
  return r.json();
}

export async function getContent(env, url) {
  if (env.CONTENT) {
    const saved = await env.CONTENT.get('content', { type: 'json', cacheTtl: 30 });
    if (saved) return saved;
  }
  return defaultContent(env, url);
}

export async function getContentFresh(env, url) {
  if (env.CONTENT) {
    const saved = await env.CONTENT.get('content', { type: 'json' });
    if (saved) return saved;
  }
  return defaultContent(env, url);
}

export async function putContent(env, obj, user) {
  const prev = await env.CONTENT.get('content');
  if (prev) {
    const key = `backup:${new Date().toISOString()}`;
    // Yedekler 60 gün saklanır.
    await env.CONTENT.put(key, prev, { expirationTtl: 60 * 24 * 3600, metadata: { user } });
  }
  await env.CONTENT.put('content', JSON.stringify(obj));
}

export async function listBackups(env) {
  const out = [];
  let cursor;
  do {
    const r = await env.CONTENT.list({ prefix: 'backup:', cursor });
    out.push(...r.keys.map(k => ({ key: k.name, at: k.name.slice(7) })));
    cursor = r.list_complete ? undefined : r.cursor;
  } while (cursor);
  return out.sort((a, b) => (a.at < b.at ? 1 : -1)).slice(0, 30);
}

export function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
  });
}

export function requireKV(env) {
  if (!env.CONTENT) return json({ error: 'Depolama (KV) bağlanmamış. Kurulum rehberindeki "KV bağlama" adımını yapın.' }, 500);
  return null;
}

// Kaydedilen içeriği kabaca doğrula: doğru tipte alanlar, makul boyut.
export function validateContent(c) {
  if (!c || typeof c !== 'object' || Array.isArray(c)) return 'İçerik geçersiz.';
  const arrays = ['games', 'gallery', 'prices', 'zones', 'menu'];
  for (const k of arrays) if (c[k] !== undefined && !Array.isArray(c[k])) return `"${k}" bir liste olmalı.`;
  const objs = ['site', 'hero', 'contact', 'sections', 'rental', 'reviews', 'extra'];
  for (const k of objs) if (c[k] !== undefined && (typeof c[k] !== 'object' || Array.isArray(c[k]))) return `"${k}" geçersiz.`;
  if (JSON.stringify(c).length > 400_000) return 'İçerik çok büyük.';
  return null;
}
