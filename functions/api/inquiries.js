/**
 * /api/inquiries — contact form enquiries
 *
 *   POST   /api/inquiries          public: submit the contact form (rate limited)
 *   GET    /api/inquiries          admin: list (newest first)  ?status=new
 *   PATCH  /api/inquiries?id=..    admin: { status: 'new' | 'responded' | 'archived' }
 *   DELETE /api/inquiries?id=..    admin
 */
import { route, json, readJson, HttpError, rateLimit, sha256Hex, clientIp, nowIso } from '../../lib/http.js';
import { requireAdmin, assertSameOrigin } from '../../lib/auth.js';
import { inquiryFromRow, inquiryToRow, INQUIRY_STATUS } from '../../lib/models.js';
import { sendInquiryAlert } from '../../lib/email.js';

const COLS = ['id', 'name', 'email', 'phone', 'organization', 'designation', 'topic', 'timeline', 'message', 'status'];

export const onRequest = route({
  async POST(ctx) {
    const { request, env } = ctx;
    assertSameOrigin(request);
    const body = await readJson(request, 32 * 1024);

    // Bots fill the hidden "website" field; pretend it worked and store nothing
    if (body.website) return json({ ok: true });

    const ipKey = 'inq:' + (await sha256Hex(clientIp(request))).slice(0, 32);
    if (!(await rateLimit(env.DB, ipKey, 5, 10 * 60))) {
      throw new HttpError(429, 'Too many messages from your connection. Please try again in a few minutes, or email the office directly.');
    }

    const { row, error } = inquiryToRow(body);
    if (error) throw new HttpError(400, error);
    const now = nowIso();
    await env.DB.prepare(
      `INSERT INTO inquiries (${COLS.join(', ')}, created_at, updated_at) VALUES (${COLS.map((_, i) => `?${i + 1}`).join(', ')}, ?${COLS.length + 1}, ?${COLS.length + 1})`
    ).bind(...COLS.map(c => row[c]), now).run();

    const siteUrl = env.SITE_URL || new URL(request.url).origin;
    ctx.waitUntil(sendInquiryAlert(env, row, siteUrl).catch(err => console.error('[email]', err)));
    return json({ ok: true, id: row.id });
  },

  async GET(ctx) {
    await requireAdmin(ctx);
    const status = new URL(ctx.request.url).searchParams.get('status');
    const stmt = INQUIRY_STATUS.includes(status)
      ? ctx.env.DB.prepare('SELECT * FROM inquiries WHERE status = ?1 ORDER BY created_at DESC LIMIT 2000').bind(status)
      : ctx.env.DB.prepare('SELECT * FROM inquiries ORDER BY created_at DESC LIMIT 2000');
    const { results } = await stmt.all();
    return json({ inquiries: results.map(inquiryFromRow) });
  },

  async PATCH(ctx) {
    await requireAdmin(ctx);
    const id = new URL(ctx.request.url).searchParams.get('id');
    const body = await readJson(ctx.request, 4 * 1024);
    if (!id) throw new HttpError(400, 'Give the enquiry id.');
    if (!INQUIRY_STATUS.includes(body.status)) throw new HttpError(400, `Status must be one of: ${INQUIRY_STATUS.join(', ')}.`);
    const row = await ctx.env.DB.prepare('UPDATE inquiries SET status = ?2, updated_at = ?3 WHERE id = ?1 RETURNING *')
      .bind(id, body.status, nowIso()).first();
    if (!row) throw new HttpError(404, 'Enquiry not found.');
    return json({ inquiry: inquiryFromRow(row) });
  },

  async DELETE(ctx) {
    await requireAdmin(ctx);
    const id = new URL(ctx.request.url).searchParams.get('id');
    if (!id) throw new HttpError(400, 'Give the enquiry id.');
    const res = await ctx.env.DB.prepare('DELETE FROM inquiries WHERE id = ?1').bind(id).run();
    if (!res.meta.changes) throw new HttpError(404, 'Enquiry not found.');
    return json({ deleted: 1 });
  }
});
