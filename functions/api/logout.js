import { clearCookie } from '../_lib/auth.js';
import { json } from '../_lib/store.js';
export async function onRequestPost({ request }) {
  return json({ ok: true }, 200, { 'set-cookie': clearCookie(request) });
}
