/**
 * /api/content — stories, blogs, publications, knowledge and community posts
 *
 *   GET  /api/content?section=stories&category=children   published list (no bodies)
 *        &slug=<slug>         one item with its body
 *        &body=1              include bodies in a list
 *        &featured=1  &limit=  &offset=  &q=<search>
 *   GET  /api/content?id=<id>                    one item, any status (admin)
 *   GET  /api/content?all=1[&section=..]         every item incl. drafts (admin)
 *   POST /api/content        one item  -> creates it, or updates it when it has an id
 *                            array     -> bulk import: rows update the item with the same
 *                                         section + category + slug, others are created
 *   DELETE /api/content?id=<id>                  (admin)
 *
 * "scheduled" items become public once their date has arrived.
 */
import { route, json, readJson, HttpError, flag, newId, nowIso, clampInt } from '../../lib/http.js';
import { requireAdmin } from '../../lib/auth.js';
import { contentFromRow, contentToRow, slugify } from '../../lib/models.js';

const COLS = ['section', 'category', 'slug', 'title', 'subtitle', 'excerpt', 'body', 'image', 'video_url', 'author', 'author_role', 'tags', 'read_time', 'age_group', 'date', 'featured', 'status'];
const MAX_BATCH = 500;
const PUBLIC_FILTER = "(status = 'published' OR (status = 'scheduled' AND date <= ?1))";

export const onRequest = route({
  async GET(ctx) {
    const url = new URL(ctx.request.url);
    const db = ctx.env.DB;
    const today = nowIso().slice(0, 10);

    const id = url.searchParams.get('id');
    if (id) {
      await requireAdmin(ctx);
      const row = await db.prepare('SELECT * FROM content_items WHERE id = ?1').bind(id).first();
      if (!row) throw new HttpError(404, 'Item not found.');
      return json({ item: contentFromRow(row) });
    }

    const all = flag(url, 'all');
    if (all) await requireAdmin(ctx);

    const where = [];
    const binds = [];
    const bind = v => { binds.push(v); return `?${binds.length}`; };
    if (!all) { binds.push(today); where.push(PUBLIC_FILTER); }
    const section = slugify(url.searchParams.get('section'));
    const category = slugify(url.searchParams.get('category'));
    const slug = slugify(url.searchParams.get('slug'));
    if (section) where.push(`section = ${bind(section)}`);
    if (category) where.push(`category = ${bind(category)}`);
    if (slug) where.push(`slug = ${bind(slug)}`);
    if (flag(url, 'featured')) where.push('featured = 1');
    const q = (url.searchParams.get('q') || '').trim().slice(0, 100);
    if (q) {
      const like = bind(`%${q.replace(/[%_]/g, '')}%`);
      where.push(`(title LIKE ${like} OR excerpt LIKE ${like} OR tags LIKE ${like})`);
    }

    const withBody = Boolean(slug) || flag(url, 'body');
    const limit = clampInt(url.searchParams.get('limit'), 1, 1000, all ? 1000 : 200);
    const offset = clampInt(url.searchParams.get('offset'), 0, 100000, 0);
    const cols = withBody ? '*' : COLS.filter(c => c !== 'body').concat(['id', 'created_at', 'updated_at']).join(', ');
    const sqlWhere = where.length ? 'WHERE ' + where.join(' AND ') : '';
    const { results } = await db
      .prepare(`SELECT ${cols} FROM content_items ${sqlWhere} ORDER BY date DESC, created_at DESC LIMIT ${limit} OFFSET ${offset}`)
      .bind(...binds)
      .all();
    const total = await db.prepare(`SELECT COUNT(*) AS n FROM content_items ${sqlWhere}`).bind(...binds).first('n');

    if (slug && !results.length) throw new HttpError(404, 'Item not found.');
    return json(
      { items: results.map(r => contentFromRow(r, { withBody })), total },
      200,
      all ? {} : { 'Cache-Control': 'public, max-age=30' }
    );
  },

  async POST(ctx) {
    await requireAdmin(ctx);
    const body = await readJson(ctx.request, 20 * 1024 * 1024);
    const bulk = Array.isArray(body);
    const items = bulk ? body : [body];
    if (!items.length) throw new HttpError(400, 'Nothing to save.');
    if (items.length > MAX_BATCH) throw new HttpError(400, `At most ${MAX_BATCH} items per upload.`);

    const rows = [];
    const errors = [];
    for (let i = 0; i < items.length; i++) {
      const { row, error } = await contentToRow(items[i], bulk ? i : null);
      if (error) errors.push(error); else rows.push(row);
    }
    if (errors.length) throw new HttpError(400, errors[0], { errors });

    const seen = new Map();
    rows.forEach((r, i) => {
      const k = `${r.section}/${r.category}/${r.slug}`;
      if (seen.has(k)) errors.push(`Row ${i + 1}: same URL slug as row ${seen.get(k) + 1} ("${r.slug}") in ${r.section} › ${r.category}.`);
      else seen.set(k, i);
    });
    if (errors.length) throw new HttpError(400, errors[0], { errors });

    const db = ctx.env.DB;
    const now = nowIso();
    const placeholders = COLS.map((_, i) => `?${i + 2}`).join(', ');
    const setList = COLS.map(c => `${c} = excluded.${c}`).join(', ') + ', updated_at = excluded.updated_at';
    const insertHead = `INSERT INTO content_items (id, ${COLS.join(', ')}, created_at, updated_at) VALUES (?1, ${placeholders}, ?${COLS.length + 2}, ?${COLS.length + 2})`;

    const stmts = rows.map(r => {
      const vals = COLS.map(c => r[c]);
      if (r.id) {
        // Editing a known item (slug may change)
        return db.prepare(`UPDATE content_items SET ${COLS.map((c, i) => `${c} = ?${i + 2}`).join(', ')}, updated_at = ?${COLS.length + 2} WHERE id = ?1 RETURNING *`)
          .bind(r.id, ...vals, now);
      }
      if (bulk) {
        return db.prepare(`${insertHead} ON CONFLICT(section, category, slug) DO UPDATE SET ${setList} RETURNING *`)
          .bind(newId('ci'), ...vals, now);
      }
      return db.prepare(`${insertHead} RETURNING *`).bind(newId('ci'), ...vals, now);
    });

    let raw;
    try {
      raw = (await db.batch(stmts)).map(r => r.results[0]);
    } catch (err) {
      if (/UNIQUE constraint failed/i.test(String(err && err.message))) {
        throw new HttpError(409, `Another item in this category already uses the URL slug "${rows[0].slug}". Change the slug and save again.`);
      }
      throw err;
    }
    if (raw.some(r => !r)) throw new HttpError(404, 'The item being edited no longer exists.');

    const saved = raw.map(r => contentFromRow(r));
    const created = raw.filter(r => r.created_at === now).length;
    return json({
      saved: saved.length, created, updated: saved.length - created,
      items: saved,
      ...(bulk ? {} : { item: saved[0] })
    });
  },

  async DELETE(ctx) {
    await requireAdmin(ctx);
    const id = new URL(ctx.request.url).searchParams.get('id');
    if (!id) throw new HttpError(400, 'Give the item id to delete.');
    const res = await ctx.env.DB.prepare('DELETE FROM content_items WHERE id = ?1').bind(id).run();
    if (!res.meta.changes) throw new HttpError(404, 'Item not found.');
    return json({ deleted: 1 });
  }
});
