/**
 * /api/media — uploaded images and PDFs (stored in R2, listed in D1)
 *
 *   GET    /api/media[?kind=image|pdf]   admin: list
 *   POST   /api/media                    admin: multipart/form-data
 *            file         the image or PDF (required)
 *            cover        optional JPEG/PNG cover thumbnail for a PDF
 *            title, category, description, author, pages, width, height
 *   PATCH  /api/media?id=..              admin: JSON { title, category, description, author, status, coverUrl }
 *   DELETE /api/media?id=..              admin: removes the file(s) from R2 too
 *
 * Files are served publicly from /media/<key> (functions/media/[[path]].js).
 */
import { route, json, readJson, HttpError, newId, nowIso, clampInt } from '../../lib/http.js';
import { requireAdmin } from '../../lib/auth.js';
import { mediaFromRow, str } from '../../lib/models.js';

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
      ? ctx.env.DB.prepare('SELECT * FROM media WHERE kind = ?1 ORDER BY created_at DESC').bind(kind)
      : ctx.env.DB.prepare('SELECT * FROM media ORDER BY created_at DESC');
    const { results } = await stmt.all();
    return json({ media: results.map(mediaFromRow) });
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
