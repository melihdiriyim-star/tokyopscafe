import { requireAdmin } from '../_lib/auth.js';
import { json, requireKV } from '../_lib/store.js';

const TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' };
const MAX = 6 * 1024 * 1024;

export async function onRequestPost({ request, env }) {
  const a = await requireAdmin(request, env, { mutate: true });
  if (a.error) return a.error;
  const noKV = requireKV(env); if (noKV) return noKV;
  let form;
  try { form = await request.formData(); } catch { return json({ error: 'Dosya okunamadı.' }, 400); }
  const file = form.get('file');
  if (!file || typeof file === 'string') return json({ error: 'Dosya seçilmedi.' }, 400);
  const ext = TYPES[file.type];
  if (!ext) return json({ error: 'Sadece JPG, PNG, WEBP veya GIF yükleyebilirsiniz.' }, 400);
  if (file.size > MAX) return json({ error: 'Dosya en fazla 6 MB olabilir.' }, 400);
  const buf = await file.arrayBuffer();
  const id = `${Date.now().toString(36)}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
  await env.CONTENT.put(`media:${id}`, buf, { metadata: { type: file.type, name: String(file.name || '').slice(0, 80), by: a.user } });
  return json({ ok: true, url: `/media/${id}` });
}
