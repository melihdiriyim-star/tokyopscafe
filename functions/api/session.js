import { getUser } from '../_lib/auth.js';
import { json } from '../_lib/store.js';
export async function onRequestGet({ request, env }) {
  const user = await getUser(request, env);
  return json({ ok: !!user, user: user || null, storage: !!env.CONTENT });
}
