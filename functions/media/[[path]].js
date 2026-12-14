/**
 * GET /media/<key> — public delivery of uploaded files from R2.
 * Supports Range requests (PDF reader) and conditional requests (ETag).
 */
export async function onRequestGet({ request, env, params }) {
  if (!env.MEDIA) return new Response('File storage is not configured.', { status: 503 });
  const key = (Array.isArray(params.path) ? params.path : [params.path]).join('/');
  if (!key.startsWith('uploads/') || key.includes('..')) return new Response('Not found', { status: 404 });

  const object = await env.MEDIA.get(key, { range: request.headers, onlyIf: request.headers });
  if (object === null) return new Response('Not found', { status: 404 });

  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set('ETag', object.httpEtag);
  headers.set('Accept-Ranges', 'bytes');
  headers.set('X-Content-Type-Options', 'nosniff');
  if (!headers.has('Cache-Control')) headers.set('Cache-Control', 'public, max-age=31536000, immutable');

  // onlyIf failed (e.g. If-None-Match matched): R2 returns metadata without a body
  if (!('body' in object) || !object.body) return new Response(null, { status: 304, headers });

  if (object.range && request.headers.has('Range')) {
    const { offset = 0, length = object.size - offset } = object.range;
    headers.set('Content-Range', `bytes ${offset}-${offset + length - 1}/${object.size}`);
    headers.set('Content-Length', String(length));
    return new Response(object.body, { status: 206, headers });
  }
  headers.set('Content-Length', String(object.size));
  return new Response(object.body, { headers });
}

export const onRequestHead = onRequestGet;
