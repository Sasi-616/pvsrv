/**
 * /api/media — uploaded images and PDFs (stored in R2, listed in D1)
 *
 *   GET    /api/media[?kind=image|pdf]   admin: list
 *   POST   /api/media                    admin: multipart/form-data
 *            file         the image or PDF (required)
 *            cover        optional JPEG/PNG cover thumbnail for a PDF
 *            title, category, description, author, pages, width, height
 *   PATCH  /api/media?id=..              admin: JSON { title, category, description, author, status, coverUrl }
 *   PUT    /api/media?id=..              admin: put the file on the website
 *            JSON { target: 'gallery' | 'book', title, category, excerpt, status }
 *            an image becomes a Gallery item, a PDF a book with the 3D reader;
 *            publishing again updates the same item instead of adding another
 *
 * Every listed file carries usedIn: the post or book that shows it (or null),
 * so the admin can tell what is on the website and what is not.
 *   DELETE /api/media?id=..              admin: removes the file(s) from R2 too
 *
 * Files are served publicly from /media/<key> (functions/media/[[path]].js).
 */
import { route, json, readJson, HttpError, newId, nowIso, clampInt } from '../../lib/http.js';
import { requireAdmin } from '../../lib/auth.js';
import { mediaFromRow, contentFromRow, bookFromRow, slugify, str } from '../../lib/models.js';
import { section } from '../../shared/registry.js';

// Where a file is used: a post that shows it (as its image or inside its text) or a
// book that uses it as cover or PDF. Published uses come first. Links may be stored
// as /media/... or as a full address, so match by containment.
const USAGE = `
  (SELECT json_object('type', 'post', 'id', c.id, 'title', c.title, 'status', c.status,
                      'section', c.section, 'category', c.category, 'slug', c.slug)
     FROM content_items c WHERE instr(c.image, m.url) > 0 OR instr(c.body, m.url) > 0
     ORDER BY c.status = 'published' DESC, c.updated_at DESC LIMIT 1) AS used_post,
  (SELECT json_object('type', 'book', 'id', b.id, 'title', b.title, 'status', b.status, 'slug', b.slug)
     FROM books b WHERE instr(b.cover, m.url) > 0 OR instr(b.pdf_url, m.url) > 0
     ORDER BY b.status = 'published' DESC, b.updated_at DESC LIMIT 1) AS used_book`;

const withUsage = row => {
  const parse = v => { try { return v ? JSON.parse(v) : null; } catch { return null; } };
  const post = parse(row.used_post);
  const book = parse(row.used_book);
  // A published use wins; otherwise any draft or scheduled use
  const usedIn = [post, book].filter(Boolean).sort((a, b) => (b.status === 'published') - (a.status === 'published'))[0] || null;
  return { ...mediaFromRow(row), usedIn };
};

const GALLERY = section('gallery');
const today = () => nowIso().slice(0, 10);

/** A slug not yet taken in the given scope; falls back to adding part of the file id. */
async function freeSlug(db, base, taken, id) {
  const slug = base || 'upload';
  return (await taken(slug)) ? `${slug}-${id.slice(-6).toLowerCase()}` : slug;
}

const IMAGE_TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'image/avif': 'avif' };
const MAX_IMAGE = 10 * 1024 * 1024;
const MAX_PDF = 95 * 1024 * 1024; // Workers request bodies are capped at 100 MB

function requireBucket(env) {
  if (!env.MEDIA) throw new HttpError(503, 'File storage is not configured (R2 binding "MEDIA" is missing).');
  return env.MEDIA;
}

/** Check the first bytes, so a renamed HTML file cannot be stored as an "image". */
async function sniff(file) {
  const b = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  const ascii = (from, to) => String.fromCharCode(...b.slice(from, to));
  if (ascii(0, 5) === '%PDF-') return 'application/pdf';
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b[0] === 0x89 && ascii(1, 4) === 'PNG') return 'image/png';
  if (ascii(0, 4) === 'GIF8') return 'image/gif';
  if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') return 'image/webp';
  if (ascii(4, 8) === 'ftyp' && /avi[fs]/.test(ascii(8, 12))) return 'image/avif';
  return null;
}

function safeName(name) {
  return String(name || 'file').toLowerCase().replace(/\.[a-z0-9]+$/, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'file';
}

async function putFile(bucket, file, id, type, suffix = '') {
  const ext = type === 'application/pdf' ? 'pdf' : IMAGE_TYPES[type];
  const d = new Date();
  const key = `uploads/${d.getUTCFullYear()}/${String(d.getUTCMonth() + 1).padStart(2, '0')}/${id}${suffix}-${safeName(file.name)}.${ext}`;
  await bucket.put(key, file.stream(), {
    httpMetadata: { contentType: type, cacheControl: 'public, max-age=31536000, immutable' },
    customMetadata: { originalName: String(file.name || '').slice(0, 200) }
  });
  return key;
}

export const onRequest = route({
  async GET(ctx) {
    await requireAdmin(ctx);
    const kind = new URL(ctx.request.url).searchParams.get('kind');
    const stmt = kind === 'image' || kind === 'pdf'
      ? ctx.env.DB.prepare(`SELECT m.*, ${USAGE} FROM media m WHERE m.kind = ?1 ORDER BY m.created_at DESC`).bind(kind)
      : ctx.env.DB.prepare(`SELECT m.*, ${USAGE} FROM media m ORDER BY m.created_at DESC`);
    const { results } = await stmt.all();
    return json({ media: results.map(withUsage) });
  },

  async POST(ctx) {
    await requireAdmin(ctx);
    const bucket = requireBucket(ctx.env);
    const ct = ctx.request.headers.get('Content-Type') || '';
    if (!ct.includes('multipart/form-data')) throw new HttpError(400, 'Upload the file as multipart/form-data.');

    const form = await ctx.request.formData();
    const file = form.get('file');
    if (!file || typeof file === 'string') throw new HttpError(400, 'Choose a file to upload.');
    const type = await sniff(file);
    if (!type) throw new HttpError(415, 'Only JPEG, PNG, WebP, GIF, AVIF images and PDF files can be uploaded.');
    const kind = type === 'application/pdf' ? 'pdf' : 'image';
    if (kind === 'image' && file.size > MAX_IMAGE) throw new HttpError(413, 'Images must be 10 MB or smaller.');
    if (kind === 'pdf' && file.size > MAX_PDF) throw new HttpError(413, 'PDFs must be 95 MB or smaller.');

    const id = newId('m');
    const key = await putFile(bucket, file, id, type);
    const keys = [key];

    let coverUrl = str(form.get('coverUrl'), 2000);
    const cover = form.get('cover');
    if (cover && typeof cover !== 'string' && cover.size) {
      const coverType = await sniff(cover);
      if (!coverType || coverType === 'application/pdf' || cover.size > MAX_IMAGE) {
        await bucket.delete(keys);
        throw new HttpError(415, 'The cover must be an image of 10 MB or less.');
      }
      const coverKey = await putFile(bucket, cover, id, coverType, '-cover');
      keys.push(coverKey);
      coverUrl = `/media/${coverKey}`;
    }

    const now = nowIso();
    const intOrNull = v => (v == null || v === '' ? null : clampInt(v, 0, 1000000, null));
    try {
      const row = await ctx.env.DB.prepare(
        `INSERT INTO media (id, kind, r2_key, url, title, filename, content_type, size, width, height, pages, category, description, author, cover_url, status, created_at, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, 'published', ?16, ?16) RETURNING *`
      ).bind(
        id, kind, key, `/media/${key}`,
        str(form.get('title'), 300) || String(file.name || '').replace(/\.[^.]+$/, ''),
        str(file.name, 255), type, file.size,
        intOrNull(form.get('width')), intOrNull(form.get('height')), intOrNull(form.get('pages')),
        str(form.get('category'), 120), str(form.get('description'), 2000), str(form.get('author'), 120),
        coverUrl, now
      ).first();
      return json({ media: mediaFromRow(row) }, 201);
    } catch (err) {
      await bucket.delete(keys); // keep R2 and D1 in step
      throw err;
    }
  },

  async PATCH(ctx) {
    await requireAdmin(ctx);
    const id = new URL(ctx.request.url).searchParams.get('id');
    if (!id) throw new HttpError(400, 'Give the file id.');
    const b = await readJson(ctx.request, 16 * 1024);
    const coverUrl = str(b.coverUrl, 2000);
    if (coverUrl.startsWith('data:')) throw new HttpError(400, 'Upload the cover image instead of embedding it.');
    const row = await ctx.env.DB.prepare(
      `UPDATE media SET title = COALESCE(?2, title), category = COALESCE(?3, category), description = COALESCE(?4, description),
              author = COALESCE(?5, author), status = COALESCE(?6, status), cover_url = COALESCE(?7, cover_url), updated_at = ?8
       WHERE id = ?1 RETURNING *`
    ).bind(
      id,
      b.title != null ? str(b.title, 300) : null,
      b.category != null ? str(b.category, 120) : null,
      b.description != null ? str(b.description, 2000) : null,
      b.author != null ? str(b.author, 120) : null,
      b.status === 'draft' || b.status === 'published' ? b.status : null,
      b.coverUrl != null ? coverUrl : null,
      nowIso()
    ).first();
    if (!row) throw new HttpError(404, 'File not found.');
    return json({ media: mediaFromRow(row) });
  },

  async PUT(ctx) {
    await requireAdmin(ctx);
    const db = ctx.env.DB;
    const id = new URL(ctx.request.url).searchParams.get('id');
    if (!id) throw new HttpError(400, 'Give the file id.');
    const m = await db.prepare('SELECT * FROM media WHERE id = ?1').bind(id).first();
    if (!m) throw new HttpError(404, 'File not found.');
    const b = await readJson(ctx.request, 16 * 1024);
    const target = m.kind === 'pdf' ? 'book' : 'gallery';
    if (b.target && b.target !== target) {
      throw new HttpError(400, m.kind === 'pdf' ? 'A PDF goes on the website as a book.' : 'An image goes on the website in the Gallery.');
    }
    const title = str(b.title, 300) || m.title || m.filename;
    if (!title) throw new HttpError(400, 'Give a title.');
    const status = b.status === 'draft' ? 'draft' : 'published';
    const excerpt = str(b.excerpt, target === 'book' ? 5000 : 1000);
    const now = nowIso();

    if (target === 'gallery') {
      const category = slugify(b.category) || GALLERY.categories[0].id;
      if (!GALLERY.categories.some(c => c.id === category)) throw new HttpError(400, 'Choose one of the gallery categories.');
      const itemId = `gal-${m.id}`;
      const slug = await freeSlug(db, slugify(str(b.slug, 120) || title), async s =>
        !!(await db.prepare('SELECT 1 FROM content_items WHERE section = ?1 AND category = ?2 AND slug = ?3 AND id != ?4')
          .bind('gallery', category, s, itemId).first()), m.id);
      const row = await db.prepare(
        `INSERT INTO content_items (id, section, category, slug, title, excerpt, image, tags, date, status, created_at, updated_at)
         VALUES (?1, 'gallery', ?2, ?3, ?4, ?5, ?6, '[]', ?7, ?8, ?9, ?9)
         ON CONFLICT(id) DO UPDATE SET category = excluded.category, slug = excluded.slug, title = excluded.title,
           excerpt = excluded.excerpt, image = excluded.image, status = excluded.status, updated_at = excluded.updated_at
         RETURNING *`
      ).bind(itemId, category, slug, title, excerpt, m.url, (m.created_at || now).slice(0, 10) || today(), status, now).first();
      const item = contentFromRow(row, { withBody: false });
      return json({ target, item, href: '/gallery' });
    }

    const bookId = `bk-${m.id}`;
    const slug = await freeSlug(db, slugify(str(b.slug, 120) || title), async s =>
      !!(await db.prepare('SELECT 1 FROM books WHERE slug = ?1 AND id != ?2').bind(s, bookId).first()), m.id);
    const order = await db.prepare('SELECT COALESCE(MAX(sort_order), 0) + 1 AS n FROM books').first();
    const row = await db.prepare(
      `INSERT INTO books (id, slug, title, subtitle, category, pages, cover, pdf_url, synopsis, status, sort_order, created_at, updated_at)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?12)
       ON CONFLICT(id) DO UPDATE SET slug = excluded.slug, title = excluded.title, subtitle = excluded.subtitle,
         synopsis = excluded.synopsis, cover = CASE WHEN books.cover = '' THEN excluded.cover ELSE books.cover END,
         pdf_url = excluded.pdf_url, status = excluded.status, updated_at = excluded.updated_at
       RETURNING *`
    ).bind(bookId, slug, title, str(b.subtitle, 500), str(b.category, 120), m.pages ? String(m.pages) : '',
      m.cover_url || '', m.url, excerpt, status, order?.n || 1, now).first();
    const book = bookFromRow(row);
    return json({ target, book, href: `/books/${encodeURIComponent(book.slug)}`, reader: `/read/${encodeURIComponent(book.slug)}` });
  },

  async DELETE(ctx) {
    await requireAdmin(ctx);
    const bucket = requireBucket(ctx.env);
    const id = new URL(ctx.request.url).searchParams.get('id');
    if (!id) throw new HttpError(400, 'Give the file id.');
    const row = await ctx.env.DB.prepare('SELECT * FROM media WHERE id = ?1').bind(id).first();
    if (!row) throw new HttpError(404, 'File not found.');
    const keys = [row.r2_key];
    if (row.cover_url && row.cover_url.startsWith('/media/uploads/')) keys.push(row.cover_url.slice('/media/'.length));
    await bucket.delete(keys);
    await ctx.env.DB.prepare('DELETE FROM media WHERE id = ?1').bind(id).run();
    return json({ deleted: 1 });
  }
});
