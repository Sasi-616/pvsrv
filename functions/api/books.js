/**
 * /api/books — book catalogue
 *
 *   GET    /api/books               published + upcoming books (public)
 *   GET    /api/books?slug=<slug>   one book (public, unless draft)
 *   GET    /api/books?all=1         every book incl. drafts (admin)
 *   POST   /api/books               one book (create, or update when it has an id)
 *                                   or an array (bulk import: matched by slug)
 *   DELETE /api/books?id=<id>       (admin)
 */
import { route, json, readJson, HttpError, flag, newId, nowIso } from '../../lib/http.js';
import { requireAdmin } from '../../lib/auth.js';
import { bookFromRow, bookToRow, slugify } from '../../lib/models.js';

const COLS = ['slug', 'title', 'subtitle', 'author', 'category', 'pages', 'cover', 'pdf_url', 'buy_url', 'synopsis', 'chapters', 'points', 'status', 'sort_order'];

export const onRequest = route({
  async GET(ctx) {
    const url = new URL(ctx.request.url);
    const all = flag(url, 'all');
    if (all) await requireAdmin(ctx);
    const slug = slugify(url.searchParams.get('slug'));
    const where = [];
    const binds = [];
    if (!all) where.push("status IN ('published', 'scheduled')");
    if (slug) { binds.push(slug); where.push('slug = ?1'); }
    const { results } = await ctx.env.DB
      .prepare(`SELECT * FROM books ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY sort_order, created_at`)
      .bind(...binds)
      .all();
    if (slug && !results.length) throw new HttpError(404, 'Book not found.');
    return json({ books: results.map(bookFromRow) }, 200, all ? {} : { 'Cache-Control': 'public, max-age=30' });
  },

  async POST(ctx) {
    await requireAdmin(ctx);
    const body = await readJson(ctx.request, 4 * 1024 * 1024);
    const bulk = Array.isArray(body);
    const items = bulk ? body : [body];
    if (!items.length || items.length > 500) throw new HttpError(400, 'Send between 1 and 500 books.');

    const rows = [];
    const errors = [];
    items.forEach((b, i) => {
      const { row, error } = bookToRow(b, bulk ? i : null);
      if (error) errors.push(error); else rows.push(row);
    });
    if (errors.length) throw new HttpError(400, errors[0], { errors });

    const db = ctx.env.DB;
    const now = nowIso();
    const placeholders = COLS.map((_, i) => `?${i + 2}`).join(', ');
    const insertHead = `INSERT INTO books (id, ${COLS.join(', ')}, created_at, updated_at) VALUES (?1, ${placeholders}, ?${COLS.length + 2}, ?${COLS.length + 2})`;
    const setList = COLS.map(c => `${c} = excluded.${c}`).join(', ') + ', updated_at = excluded.updated_at';

    const stmts = rows.map(r => {
      const vals = COLS.map(c => r[c]);
      if (r.id) {
        return db.prepare(`UPDATE books SET ${COLS.map((c, i) => `${c} = ?${i + 2}`).join(', ')}, updated_at = ?${COLS.length + 2} WHERE id = ?1 RETURNING *`)
          .bind(r.id, ...vals, now);
      }
      if (bulk) return db.prepare(`${insertHead} ON CONFLICT(slug) DO UPDATE SET ${setList} RETURNING *`).bind(newId('book'), ...vals, now);
      return db.prepare(`${insertHead} RETURNING *`).bind(newId('book'), ...vals, now);
    });

    let raw;
    try {
      raw = (await db.batch(stmts)).map(r => r.results[0]);
    } catch (err) {
      if (/UNIQUE constraint failed/i.test(String(err && err.message))) {
        throw new HttpError(409, `Another book already uses the URL slug "${rows[0].slug}".`);
      }
      throw err;
    }
    if (raw.some(r => !r)) throw new HttpError(404, 'The book being edited no longer exists.');
    const saved = raw.map(bookFromRow);
    const created = raw.filter(r => r.created_at === now).length;
    return json({ saved: saved.length, created, updated: saved.length - created, books: saved, ...(bulk ? {} : { book: saved[0] }) });
  },

  async DELETE(ctx) {
    await requireAdmin(ctx);
    const id = new URL(ctx.request.url).searchParams.get('id');
    if (!id) throw new HttpError(400, 'Give the book id to delete.');
    const res = await ctx.env.DB.prepare('DELETE FROM books WHERE id = ?1').bind(id).run();
    if (!res.meta.changes) throw new HttpError(404, 'Book not found.');
    return json({ deleted: 1 });
  }
});
