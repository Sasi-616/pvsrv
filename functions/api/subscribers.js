/**
 * /api/subscribers — newsletter ("The People-First Memo")
 *
 *   POST   /api/subscribers        public: { email, name?, source? } (rate limited)
 *   GET    /api/subscribers        admin: list
 *   DELETE /api/subscribers?id=..  admin
 */
import { route, json, readJson, HttpError, rateLimit, sha256Hex, clientIp, newId, nowIso } from '../../lib/http.js';
import { requireAdmin, assertSameOrigin } from '../../lib/auth.js';
import { isEmail, str } from '../../lib/models.js';

export const onRequest = route({
  async POST({ request, env }) {
    assertSameOrigin(request);
    const body = await readJson(request, 8 * 1024);
    if (body.website) return json({ ok: true });
    const ipKey = 'sub:' + (await sha256Hex(clientIp(request))).slice(0, 32);
    if (!(await rateLimit(env.DB, ipKey, 10, 10 * 60))) throw new HttpError(429, 'Too many requests. Please try again later.');

    const email = str(body.email, 254).toLowerCase();
    if (!isEmail(email)) throw new HttpError(400, 'Please enter a valid email address.');
    // Re-subscribing reactivates; the response is the same either way so it does not reveal who is subscribed
    await env.DB.prepare(
      `INSERT INTO subscribers (id, email, name, source, status, created_at) VALUES (?1, ?2, ?3, ?4, 'active', ?5)
       ON CONFLICT(email) DO UPDATE SET status = 'active'`
    ).bind(newId('sub'), email, str(body.name, 120), str(body.source, 60), nowIso()).run();
    return json({ ok: true });
  },

  async GET(ctx) {
    await requireAdmin(ctx);
    const { results } = await ctx.env.DB.prepare('SELECT * FROM subscribers ORDER BY created_at DESC').all();
    return json({
      subscribers: results.map(r => ({ id: r.id, email: r.email, name: r.name, source: r.source, status: r.status, createdAt: r.created_at }))
    });
  },

  async DELETE(ctx) {
    await requireAdmin(ctx);
    const id = new URL(ctx.request.url).searchParams.get('id');
    if (!id) throw new HttpError(400, 'Give the subscriber id.');
    const res = await ctx.env.DB.prepare('DELETE FROM subscribers WHERE id = ?1').bind(id).run();
    if (!res.meta.changes) throw new HttpError(404, 'Subscriber not found.');
    return json({ deleted: 1 });
  }
});
