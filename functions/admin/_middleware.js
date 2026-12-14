/**
 * Runs before every /admin request (and only those).
 *  - Admin pages (rendered by the app), except the sign-in page, need a valid admin session;
 *    otherwise the browser is sent to /admin/login.
 *  - Admin pages are never cached or indexed.
 * The data itself is protected separately: every admin API call checks the session.
 */
import { getSession } from '../../lib/auth.js';

const LOGIN_PATHS = new Set(['/admin/login']);

export async function onRequest(ctx) {
  const url = new URL(ctx.request.url);
  const path = url.pathname.replace(/\/+$/, '') || '/';

  if (path === '/admin' || (path.startsWith('/admin/') && !LOGIN_PATHS.has(path))) {
    const session = await getSession(ctx.env, ctx.request).catch(() => null);
    if (!session) {
      const next = encodeURIComponent(url.pathname + url.search);
      return Response.redirect(`${url.origin}/admin/login?next=${next}`, 302);
    }
    const res = await ctx.next();
    const out = new Response(res.body, res);
    out.headers.set('Cache-Control', 'no-store');
    out.headers.set('X-Robots-Tag', 'noindex, nofollow');
    return out;
  }

  if (LOGIN_PATHS.has(path)) {
    const res = await ctx.next();
    const out = new Response(res.body, res);
    out.headers.set('Cache-Control', 'no-store');
    out.headers.set('X-Robots-Tag', 'noindex, nofollow');
    return out;
  }

  return ctx.next();
}
