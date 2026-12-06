import { requireAdmin } from '../_lib/auth.js';
import { getContentFresh, putContent, validateContent, json, requireKV } from '../_lib/store.js';

export async function onRequestGet({ request, env }) {
  const a = await requireAdmin(request, env);
  if (a.error) return a.error;
  return json(await getContentFresh(env, new URL(request.url)));
}

export async function onRequestPut({ request, env }) {
  const a = await requireAdmin(request, env, { mutate: true });
  if (a.error) return a.error;
  const noKV = requireKV(env); if (noKV) return noKV;
  let body;
  try { body = await request.json(); } catch { return json({ error: 'Geçersiz veri.' }, 400); }
  const err = validateContent(body);
  if (err) return json({ error: err }, 400);
  await putContent(env, body, a.user);
  return json({ ok: true, savedAt: new Date().toISOString() });
}
