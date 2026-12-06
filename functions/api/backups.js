import { requireAdmin } from '../_lib/auth.js';
import { listBackups, putContent, json, requireKV } from '../_lib/store.js';

export async function onRequestGet({ request, env }) {
  const a = await requireAdmin(request, env);
  if (a.error) return a.error;
  const noKV = requireKV(env); if (noKV) return noKV;
  return json({ backups: await listBackups(env) });
}

// Bir yedeği geri yükle: { key: "backup:..." }
export async function onRequestPost({ request, env }) {
  const a = await requireAdmin(request, env, { mutate: true });
  if (a.error) return a.error;
  const noKV = requireKV(env); if (noKV) return noKV;
  const { key } = await request.json().catch(() => ({}));
  if (!key || !String(key).startsWith('backup:')) return json({ error: 'Yedek bulunamadı.' }, 400);
  const data = await env.CONTENT.get(key, { type: 'json' });
  if (!data) return json({ error: 'Yedek bulunamadı veya süresi dolmuş.' }, 404);
  await putContent(env, data, a.user);
  return json({ ok: true });
}
