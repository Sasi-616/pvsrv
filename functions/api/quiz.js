/**
 * /api/quiz — quiz bank (multiple choice and question & answer)
 *
 *   GET    /api/quiz                 published questions (public)
 *            ?category=film           filter
 *   GET    /api/quiz?all=1           every question incl. drafts (admin)
 *   POST   /api/quiz                 one question or an array of up to 1000 (admin)
 *                                    rows with an id update that question; rows without
 *                                    an id update the question with the same category + text
 *   DELETE /api/quiz?id=<id>         (admin)  or body { ids: [...] }
 */
import { route, json, readJson, HttpError, flag, newId, nowIso } from '../../lib/http.js';
import { requireAdmin } from '../../lib/auth.js';
import { quizFromRow, quizToRow, slugify } from '../../lib/models.js';

const MAX_BATCH = 1000;
const COLS = ['format', 'question', 'options', 'correct_idx', 'answer_text', 'explanation', 'category', 'quiz_set', 'difficulty', 'status'];

export const onRequest = route({
  async GET(ctx) {
    const url = new URL(ctx.request.url);
    const all = flag(url, 'all');
    if (all) await requireAdmin(ctx);
    const where = [];
    const binds = [];
    if (!all) where.push("status = 'published'");
    const category = slugify(url.searchParams.get('category'));
    if (category) { where.push(`category = ?${binds.length + 1}`); binds.push(category); }
    const { results } = await ctx.env.DB
      .prepare(`SELECT * FROM quiz_questions ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY created_at, id`)
      .bind(...binds)
      .all();
    return json({ questions: results.map(quizFromRow) }, 200, all ? {} : { 'Cache-Control': 'public, max-age=30' });
  },

  async POST(ctx) {
    await requireAdmin(ctx);
    const body = await readJson(ctx.request, 8 * 1024 * 1024);
    const items = Array.isArray(body) ? body : [body];
    if (!items.length) throw new HttpError(400, 'No questions supplied.');
    if (items.length > MAX_BATCH) throw new HttpError(400, `At most ${MAX_BATCH} questions per upload.`);

    const rows = [];
    const errors = [];
    items.forEach((item, i) => {
      const { row, error } = quizToRow(item, Array.isArray(body) ? i : null);
      if (error) errors.push(error); else rows.push(row);
    });
    if (errors.length) throw new HttpError(400, errors[0], { errors });

    // Duplicate questions inside one upload would silently overwrite each other
    const seen = new Map();
    rows.forEach((r, i) => {
      const k = `${r.category}|${r.question.toLowerCase()}`;
      if (seen.has(k)) errors.push(`Row ${i + 1}: same question as row ${seen.get(k) + 1} in the same category.`);
      else seen.set(k, i);
    });
    if (errors.length) throw new HttpError(400, errors[0], { errors });

    const now = nowIso();
    const db = ctx.env.DB;
    const setList = COLS.map(c => `${c} = excluded.${c}`).join(', ') + ', updated_at = excluded.updated_at';
    const stmts = rows.map(r => {
      const vals = COLS.map(c => r[c]);
      if (r.id) {
        return db.prepare(
          `INSERT INTO quiz_questions (id, ${COLS.join(', ')}, created_at, updated_at)
           VALUES (?1, ${COLS.map((_, i) => `?${i + 2}`).join(', ')}, ?${COLS.length + 2}, ?${COLS.length + 2})
           ON CONFLICT(id) DO UPDATE SET ${setList}
           RETURNING *`
        ).bind(r.id, ...vals, now);
      }
      return db.prepare(
        `INSERT INTO quiz_questions (id, ${COLS.join(', ')}, created_at, updated_at)
         VALUES (?1, ${COLS.map((_, i) => `?${i + 2}`).join(', ')}, ?${COLS.length + 2}, ?${COLS.length + 2})
         ON CONFLICT(category, question) DO UPDATE SET ${setList}
         RETURNING *`
      ).bind(newId('qz'), ...vals, now);
    });

    const raw = (await db.batch(stmts)).map(r => r.results[0]);
    const saved = raw.map(quizFromRow);
    // New rows carry this request's timestamp as created_at; updated rows keep their original one
    const created = raw.filter(r => r.created_at === now).length;
    return json({
      saved: saved.length,
      created,
      updated: saved.length - created,
      questions: saved,
      ...(Array.isArray(body) ? {} : { question: saved[0] })
    });
  },

  async DELETE(ctx) {
    await requireAdmin(ctx);
    const url = new URL(ctx.request.url);
    let ids = url.searchParams.getAll('id');
    if (!ids.length && ctx.request.headers.get('Content-Type')?.includes('json')) {
      const body = await readJson(ctx.request, 256 * 1024);
      ids = Array.isArray(body.ids) ? body.ids.map(String) : [];
    }
    if (!ids.length) throw new HttpError(400, 'Give the question id to delete.');
    const stmts = ids.slice(0, 1000).map(id => ctx.env.DB.prepare('DELETE FROM quiz_questions WHERE id = ?1').bind(id));
    const res = await ctx.env.DB.batch(stmts);
    const deleted = res.reduce((n, r) => n + (r.meta.changes || 0), 0);
    if (!deleted) throw new HttpError(404, 'Question not found.');
    return json({ deleted });
  }
});
