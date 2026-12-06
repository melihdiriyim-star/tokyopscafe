export async function onRequestGet({ params, env }) {
  const id = String(params.id || '');
  if (!/^[a-z0-9-]+\.(jpg|png|webp|gif)$/i.test(id) || !env.CONTENT) return new Response('Bulunamadı', { status: 404 });
  const { value, metadata } = await env.CONTENT.getWithMetadata(`media:${id}`, { type: 'arrayBuffer', cacheTtl: 3600 });
  if (!value) return new Response('Bulunamadı', { status: 404 });
  return new Response(value, {
    headers: {
      'content-type': (metadata && metadata.type) || 'application/octet-stream',
      'cache-control': 'public, max-age=31536000, immutable',
      'x-content-type-options': 'nosniff',
    },
  });
}
