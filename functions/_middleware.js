import { renderIndex, renderMenu } from './_lib/render.js';
import { getContent } from './_lib/store.js';

const PAGES = { '/': 'index', '/index.html': 'index', '/menu': 'menu', '/menu.html': 'menu' };

export async function onRequest(ctx) {
  const url = new URL(ctx.request.url);
  const page = PAGES[url.pathname];

  if (page && (ctx.request.method === 'GET' || ctx.request.method === 'HEAD')) {
    const tpl = await ctx.env.ASSETS.fetch(new URL(page === 'menu' ? '/menu' : '/', url));
    if (!tpl.ok) return tpl;
    const content = await getContent(ctx.env, url);
    if (page === 'menu' && content.sections && content.sections.menu === false) {
      return Response.redirect(new URL('/', url), 302);
    }
    const out = page === 'menu' ? renderMenu(tpl, content) : renderIndex(tpl, content, url.origin);
    const res = new Response(out.body, out);
    res.headers.set('content-type', 'text/html; charset=utf-8');
    res.headers.set('cache-control', 'public, max-age=0, must-revalidate');
    res.headers.delete('etag');
    return res;
  }

  const res = await ctx.next();
  if (url.pathname.startsWith('/admin') || url.pathname.startsWith('/api')) {
    const r = new Response(res.body, res);
    r.headers.set('x-robots-tag', 'noindex, nofollow');
    r.headers.set('cache-control', 'no-store');
    return r;
  }
  return res;
}
