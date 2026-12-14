/** GET /api/export — full JSON backup of the database (admin). Files in R2 are listed, not embedded. */
import { route, json } from '../../lib/http.js';
import { requireAdmin } from '../../lib/auth.js';
import { bookFromRow, contentFromRow, quizFromRow, inquiryFromRow, mediaFromRow } from '../../lib/models.js';

export const onRequest = route({
  async GET(ctx) {
    await requireAdmin(ctx);
    const db = ctx.env.DB;
    const [books, content, quiz, inquiries, subscribers, media] = await db.batch([
      db.prepare('SELECT * FROM books ORDER BY sort_order, created_at'),
      db.prepare('SELECT * FROM content_items ORDER BY section, category, date DESC'),
      db.prepare('SELECT * FROM quiz_questions ORDER BY category, created_at'),
      db.prepare('SELECT * FROM inquiries ORDER BY created_at DESC'),
      db.prepare('SELECT id, email, name, source, status, created_at FROM subscribers ORDER BY created_at DESC'),
      db.prepare('SELECT * FROM media ORDER BY created_at DESC')
    ]);
    const stamp = new Date().toISOString();
    return json({
      format: 'pvsrv-backup-v2',
      exportedAt: stamp,
      books: books.results.map(bookFromRow),
      content: content.results.map(r => contentFromRow(r)),
      quiz: quiz.results.map(quizFromRow),
      inquiries: inquiries.results.map(inquiryFromRow),
      subscribers: subscribers.results.map(r => ({ id: r.id, email: r.email, name: r.name, source: r.source, status: r.status, createdAt: r.created_at })),
      media: media.results.map(mediaFromRow)
    }, 200, { 'Content-Disposition': `attachment; filename="pvsrv-backup-${stamp.slice(0, 10)}.json"` });
  }
});
