/** Talks to the Cloudflare API (functions/api). Throws Error(message) on failure. */
export class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

export async function api(path, { method = 'GET', body, signal } = {}) {
  const headers = { Accept: 'application/json' };
  let payload = body;
  if (body !== undefined && !(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  const res = await fetch(path, { method, headers, body: payload, credentials: 'same-origin', signal });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.error || `Request failed (${res.status}).`, res.status, data);
  return data;
}

// Public lists are cached for the visit, so moving between pages is instant
const cache = new Map();
export function cachedGet(path) {
  if (!cache.has(path)) {
    const p = api(path).catch(err => { cache.delete(path); throw err; });
    cache.set(path, p);
  }
  return cache.get(path);
}
export const clearCache = () => cache.clear();
