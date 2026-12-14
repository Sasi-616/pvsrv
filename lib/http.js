/**
 * Small HTTP helpers shared by every Pages Function.
 * Lives outside functions/ so it is bundled, not routed.
 */

export function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...headers
    }
  });
}

export function error(status, message, extra = {}) {
  return json({ error: message, ...extra }, status);
}

export class HttpError extends Error {
  constructor(status, message, extra) {
    super(message);
    this.status = status;
    this.extra = extra || {};
  }
}

/** Read a JSON body, refusing anything over `maxBytes`. */
export async function readJson(request, maxBytes = 2 * 1024 * 1024) {
  const len = Number(request.headers.get('Content-Length') || 0);
  if (len > maxBytes) throw new HttpError(413, `Request too large (max ${Math.round(maxBytes / 1024)} KB).`);
  const text = await request.text();
  if (text.length > maxBytes) throw new HttpError(413, `Request too large (max ${Math.round(maxBytes / 1024)} KB).`);
  if (!text.trim()) throw new HttpError(400, 'Request body is empty.');
  try {
    return JSON.parse(text);
  } catch (e) {
    throw new HttpError(400, 'Request body is not valid JSON.');
  }
}

/**
 * Wrap a handler map ({ GET, POST, ... }) into Pages Function exports with
 * uniform error handling. Usage: export const onRequest = route({ GET, POST }).
 */
export function route(handlers) {
  return async (ctx) => {
    const method = ctx.request.method.toUpperCase();
    const handler = handlers[method] || (method === 'HEAD' ? handlers.GET : null);
    if (!handler) {
      return json({ error: 'Method not allowed' }, 405, { Allow: Object.keys(handlers).join(', ') });
    }
    try {
      if (!ctx.env.DB) throw new HttpError(503, 'The database is not configured (D1 binding "DB" is missing).');
      return await handler(ctx);
    } catch (err) {
      if (err instanceof HttpError) return error(err.status, err.message, err.extra);
      const msg = String((err && err.message) || err);
      if (/UNIQUE constraint failed/i.test(msg)) {
        return error(409, 'An item with the same identifier already exists.', { detail: msg });
      }
      console.error('[api]', ctx.request.method, new URL(ctx.request.url).pathname, err);
      return error(500, 'Internal error.', { detail: msg });
    }
  };
}

export function newId(prefix) {
  const rand = crypto.getRandomValues(new Uint8Array(6));
  const r = Array.from(rand, b => b.toString(36).padStart(2, '0')).join('').slice(0, 8);
  return `${prefix}-${Date.now().toString(36)}${r}`;
}

export function nowIso() {
  return new Date().toISOString();
}

export function clientIp(request) {
  return request.headers.get('CF-Connecting-IP') || request.headers.get('X-Forwarded-For') || '0.0.0.0';
}

export async function sha256Hex(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf), b => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Fixed-window rate limit stored in D1. Returns true when the call is allowed.
 * `key` should already be non-identifying (e.g. a hash).
 */
export async function rateLimit(db, key, limit, windowSeconds) {
  const now = Math.floor(Date.now() / 1000);
  const windowStart = now - (now % windowSeconds);
  const row = await db
    .prepare(
      `INSERT INTO rate_limits (key, window_start, count) VALUES (?1, ?2, 1)
       ON CONFLICT(key, window_start) DO UPDATE SET count = count + 1
       RETURNING count`
    )
    .bind(key, windowStart)
    .first();
  // Opportunistic cleanup of old windows
  if (Math.random() < 0.05) {
    await db.prepare('DELETE FROM rate_limits WHERE window_start < ?1').bind(now - 86400).run();
  }
  return (row && row.count) <= limit;
}

/** Query-string flag helper: ?all=1 / ?all=true */
export function flag(url, name) {
  const v = url.searchParams.get(name);
  return v === '1' || v === 'true';
}

export function clampInt(value, min, max, fallback) {
  const n = parseInt(value, 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}
