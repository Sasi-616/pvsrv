/**
 * Admin authentication.
 *
 * - One admin account, configured with two secrets in Cloudflare:
 *     ADMIN_EMAIL          the login email
 *     ADMIN_PASSWORD_HASH  output of `node scripts/hash-password.mjs`
 * - Sessions are random 256-bit tokens. Only their SHA-256 hash is stored in
 *   D1 (table `sessions`), so a database leak does not leak live sessions.
 * - Cookie: HttpOnly, SameSite=Strict, Secure (on https), 12 hours.
 * - Mutating admin requests must also come from the site's own origin.
 */
import { HttpError, sha256Hex, nowIso } from './http.js';

export const SESSION_COOKIE = 'pvsrv_session';
const SESSION_HOURS = 12;
const PBKDF2_MAX_ITERATIONS = 100000; // Workers' WebCrypto limit

function b64ToBytes(b64) {
  const bin = atob(b64);
  return Uint8Array.from(bin, c => c.charCodeAt(0));
}

function bytesToB64Url(bytes) {
  let s = '';
  bytes.forEach(b => { s += String.fromCharCode(b); });
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function timingSafeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

/** Verify a password against `pbkdf2_sha256$<iterations>$<salt b64>$<hash b64>`. */
export async function verifyPassword(password, stored) {
  const parts = String(stored || '').split('$');
  if (parts.length !== 4 || parts[0] !== 'pbkdf2_sha256') return false;
  const iterations = parseInt(parts[1], 10);
  if (!iterations || iterations > PBKDF2_MAX_ITERATIONS) return false;
  const salt = b64ToBytes(parts[2]);
  const expected = b64ToBytes(parts[3]);
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations },
    key,
    expected.length * 8
  );
  return timingSafeEqual(new Uint8Array(bits), expected);
}

export function authConfigured(env) {
  return Boolean(env.ADMIN_EMAIL && env.ADMIN_PASSWORD_HASH);
}

function readCookie(request, name) {
  const header = request.headers.get('Cookie') || '';
  for (const part of header.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return decodeURIComponent(v.join('='));
  }
  return null;
}

function cookieAttrs(request, maxAge) {
  const secure = new URL(request.url).protocol === 'https:' ? '; Secure' : '';
  return `Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${secure}`;
}

export async function createSession(env, request, email) {
  const token = bytesToB64Url(crypto.getRandomValues(new Uint8Array(32)));
  const expires = new Date(Date.now() + SESSION_HOURS * 3600 * 1000).toISOString();
  await env.DB.prepare('INSERT INTO sessions (token_hash, email, created_at, expires_at) VALUES (?1, ?2, ?3, ?4)')
    .bind(await sha256Hex(token), email, nowIso(), expires)
    .run();
  // Remove expired sessions now and then
  await env.DB.prepare('DELETE FROM sessions WHERE expires_at < ?1').bind(nowIso()).run();
  return `${SESSION_COOKIE}=${encodeURIComponent(token)}; ${cookieAttrs(request, SESSION_HOURS * 3600)}`;
}

export async function destroySession(env, request) {
  const token = readCookie(request, SESSION_COOKIE);
  if (token && env.DB) {
    await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?1').bind(await sha256Hex(token)).run();
  }
  return `${SESSION_COOKIE}=; ${cookieAttrs(request, 0)}`;
}

/** Returns { email } for a valid session, otherwise null. */
export async function getSession(env, request) {
  if (!env.DB) return null;
  const token = readCookie(request, SESSION_COOKIE);
  if (!token) return null;
  const row = await env.DB.prepare('SELECT email, expires_at FROM sessions WHERE token_hash = ?1')
    .bind(await sha256Hex(token))
    .first();
  if (!row || row.expires_at < nowIso()) return null;
  // The admin email may have been changed since the session started
  if (env.ADMIN_EMAIL && row.email.toLowerCase() !== String(env.ADMIN_EMAIL).toLowerCase()) return null;
  return { email: row.email };
}

/** Mutating requests must originate from this site (defence in depth on top of SameSite=Strict). */
export function assertSameOrigin(request) {
  const method = request.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return;
  const origin = request.headers.get('Origin');
  const self = new URL(request.url).origin;
  if (origin && origin !== self) throw new HttpError(403, 'Cross-site request refused.');
  if (!origin) {
    const site = request.headers.get('Sec-Fetch-Site');
    if (site && site !== 'same-origin' && site !== 'none') throw new HttpError(403, 'Cross-site request refused.');
  }
}

/** Throws 401 unless the request carries a valid admin session. */
export async function requireAdmin(ctx) {
  assertSameOrigin(ctx.request);
  const session = await getSession(ctx.env, ctx.request);
  if (!session) throw new HttpError(401, 'Please sign in to the admin.');
  return session;
}
