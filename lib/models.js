/**
 * Validation and row <-> API mapping for every content type.
 * Each `toRow` returns { row } or { error } so bulk imports can report
 * problems per row instead of failing the whole file.
 */
import { newId, nowIso } from './http.js';
import { sanitizeHtml, textToHtml } from './sanitize.js';

const str = (v, max = 500) => String(v == null ? '' : v).trim().slice(0, max);
const slugify = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 120);
const parseJsonArray = v => {
  if (Array.isArray(v)) return v;
  if (typeof v === 'string' && v.trim().startsWith('[')) {
    try { const a = JSON.parse(v); return Array.isArray(a) ? a : []; } catch (e) { return []; }
  }
  return [];
};
/** "a, b; c" / "a\nb" / ["a","b"] -> ["a","b","c"] */
const toList = (v, sep = /[,;\n]/) => (Array.isArray(v) ? v : String(v == null ? '' : v).split(sep))
  .map(x => String(x == null ? '' : x).trim()).filter(Boolean);
const rowPrefix = i => (i == null ? '' : `Row ${i + 1}: `);

export { slugify };

/* =========================================================================
   QUIZ QUESTIONS   (format 'mcq' | 'qa'; API uses 'options' | 'qa')
   ========================================================================= */
const QUIZ_STATUS = ['published', 'draft'];

export function quizFromRow(r) {
  const isQA = r.format === 'qa';
  return {
    id: r.id,
    format: isQA ? 'qa' : 'options',
    category: r.category || 'general',
    quizSet: r.quiz_set || '',
    difficulty: r.difficulty || '',
    q: r.question,
    ...(isQA ? {} : { options: parseJsonArray(r.options) }),
    answer: isQA ? (r.answer_text || '') : (r.correct_idx == null ? 0 : r.correct_idx),
    explain: r.explanation || '',
    status: r.status || 'published',
    updatedAt: r.updated_at
  };
}

/** Accepts the API shape, plus spreadsheet-style columns (option_a.., correct = 'B' or 2). */
export function quizToRow(q, i) {
  const where = rowPrefix(i);
  if (!q || typeof q !== 'object') return { error: `${where}not a question.` };
  const question = str(q.q ?? q.question, 2000);
  if (!question) return { error: `${where}question text is required.` };

  const fmt = str(q.format, 20).toLowerCase();
  let options = Array.isArray(q.options) ? q.options : ['option_a', 'option_b', 'option_c', 'option_d', 'option_e', 'option_f']
    .map(k => q[k]).filter(v => v != null && String(v).trim() !== '');
  options = options.map(o => str(o, 500));
  const isQA = fmt === 'qa' || fmt === 'q&a' || fmt === 'answer' || (!fmt && options.length === 0);

  const row = {
    id: q.id ? str(q.id, 80) : null,
    format: isQA ? 'qa' : 'mcq',
    question,
    category: slugify(q.category) || 'general',
    quiz_set: str(q.quizSet ?? q.quiz_set, 120),
    difficulty: str(q.difficulty, 30).toLowerCase(),
    explanation: str(q.explain ?? q.explanation, 4000),
    status: QUIZ_STATUS.includes(str(q.status).toLowerCase()) ? str(q.status).toLowerCase() : 'published'
  };

  if (isQA) {
    const answer = str(q.answer_text ?? q.answer, 2000);
    if (!answer) return { error: `${where}a Q&A question needs an answer.` };
    row.options = '[]';
    row.correct_idx = null;
    row.answer_text = answer;
  } else {
    if (options.length < 2 || options.some(o => !o)) {
      return { error: `${where}a multiple-choice question needs at least 2 non-empty options.` };
    }
    if (options.length > 6) return { error: `${where}at most 6 options are supported.` };
    // Spreadsheets give `correct` as a letter (A–F), a 1-based number or the option text.
    // The API gives `answer` as a 0-based index.
    const fromSheet = q.correct != null && String(q.correct).trim() !== '';
    const s = String((fromSheet ? q.correct : q.answer) ?? '').trim();
    let idx = NaN;
    if (/^[a-f]$/i.test(s)) idx = s.toUpperCase().charCodeAt(0) - 65;
    else if (/^\d+$/.test(s)) idx = parseInt(s, 10) - (fromSheet ? 1 : 0);
    else if (s) idx = options.findIndex(o => o.toLowerCase() === s.toLowerCase());
    if (!Number.isInteger(idx) || idx < 0 || idx >= options.length) {
      return { error: `${where}the correct answer must be one of the options (A–${String.fromCharCode(64 + options.length)}).` };
    }
    row.options = JSON.stringify(options);
    row.correct_idx = idx;
    row.answer_text = null;
  }
  return { row };
}

/* =========================================================================
   CONTENT ITEMS   (stories, blogs, publications, knowledge, community …)
   ========================================================================= */
const CONTENT_STATUS = ['published', 'draft', 'scheduled'];
const SECTION_RE = /^[a-z0-9-]{2,40}$/;

export function contentFromRow(r, { withBody = true } = {}) {
  return {
    id: r.id,
    section: r.section,
    category: r.category,
    slug: r.slug,
    title: r.title,
    subtitle: r.subtitle || '',
    excerpt: r.excerpt || '',
    ...(withBody ? { body: r.body || '' } : {}),
    image: r.image || '',
    videoUrl: r.video_url || '',
    author: r.author || '',
    authorRole: r.author_role || '',
    tags: parseJsonArray(r.tags),
    readTime: r.read_time || '',
    ageGroup: r.age_group || '',
    date: r.date || '',
    featured: !!r.featured,
    status: r.status,
    createdAt: r.created_at,
    updatedAt: r.updated_at
  };
}

export async function contentToRow(c, i) {
  const where = rowPrefix(i);
  if (!c || typeof c !== 'object') return { error: `${where}not an item.` };
  const section = slugify(c.section);
  const category = slugify(c.category);
  const title = str(c.title, 300);
  if (!SECTION_RE.test(section)) return { error: `${where}section is required (e.g. stories, blogs).` };
  if (!category) return { error: `${where}category is required (e.g. children, parenting).` };
  if (!title) return { error: `${where}title is required.` };
  const slug = slugify(c.slug || c.title);
  if (!slug) return { error: `${where}could not make a URL slug from the title.` };

  const rawBody = c.body ?? c.content ?? '';
  const body = await sanitizeHtml(textToHtml(String(rawBody).slice(0, 400000)));
  const status = str(c.status).toLowerCase();
  const date = str(c.date, 10);
  if (date && !/^\d{4}(-\d{2}(-\d{2})?)?$/.test(date)) return { error: `${where}date must look like 2026-10-15 or 2026-10.` };
  const videoUrl = str(c.videoUrl ?? c.video_url, 500);
  if (videoUrl && !/^https:\/\/[^\s<>"]+$/i.test(videoUrl)) return { error: `${where}the video link must start with https://` };

  return {
    row: {
      id: c.id ? str(c.id, 80) : null,
      section, category, slug, title,
      subtitle: str(c.subtitle, 500),
      excerpt: str(c.excerpt ?? c.summary, 1000),
      body,
      image: str(c.image ?? c.cover_img, 1000),
      video_url: videoUrl || null,
      author: str(c.author, 120) || 'PVS Ravindra Varma',
      author_role: str(c.authorRole ?? c.author_role, 160),
      tags: JSON.stringify(toList(c.tags).slice(0, 20)),
      read_time: str(c.readTime ?? c.read_time, 40) || estimateReadTime(body),
      age_group: str(c.ageGroup ?? c.age_group, 60),
      date: date || nowIso().slice(0, 10),
      featured: c.featured === true || c.featured === 1 || /^(1|true|yes)$/i.test(String(c.featured || '')) ? 1 : 0,
      status: CONTENT_STATUS.includes(status) ? status : 'published'
    }
  };
}

function estimateReadTime(html) {
  const words = String(html).replace(/<[^>]*>/g, ' ').split(/\s+/).filter(Boolean).length;
  return words ? `${Math.max(1, Math.round(words / 200))} min read` : '';
}

/* =========================================================================
   BOOKS
   ========================================================================= */
const BOOK_STATUS = ['published', 'scheduled', 'draft'];

export function bookFromRow(r) {
  return {
    id: r.id,
    slug: r.slug,
    title: r.title,
    subtitle: r.subtitle || '',
    author: r.author || '',
    category: r.category || '',
    pages: r.pages || '',
    cover: r.cover || '',
    pdfUrl: r.pdf_url || '',
    buyUrl: r.buy_url || '',
    synopsis: r.synopsis || '',
    chapters: parseJsonArray(r.chapters),
    points: parseJsonArray(r.points),
    previewPages: parseJsonArray(r.preview_pages),
    status: r.status,
    sortOrder: r.sort_order || 0,
    createdAt: r.created_at,
    updatedAt: r.updated_at
  };
}

export function bookToRow(b, i) {
  const where = rowPrefix(i);
  if (!b || typeof b !== 'object') return { error: `${where}not a book.` };
  const title = str(b.title, 300);
  if (!title) return { error: `${where}title is required.` };
  const slug = slugify(b.slug || title);
  const status = str(b.status).toLowerCase();
  const cover = str(b.cover, 2000);
  if (cover.startsWith('data:')) return { error: `${where}upload the cover image instead of embedding it.` };
  return {
    row: {
      id: b.id ? str(b.id, 80) : null,
      slug, title,
      subtitle: str(b.subtitle, 500),
      author: str(b.author, 120) || 'PVS Ravindra Varma',
      category: str(b.category, 120),
      pages: str(b.pages, 40),
      cover,
      pdf_url: str(b.pdfUrl ?? b.pdf_url, 2000),
      buy_url: str(b.buyUrl ?? b.buy_url, 2000),
      synopsis: str(b.synopsis, 5000),
      chapters: JSON.stringify(toList(b.chapters, /\n|;/).slice(0, 200)),
      points: JSON.stringify(toList(b.points, /\n|;/).slice(0, 50)),
      status: BOOK_STATUS.includes(status) ? status : 'published',
      sort_order: Number.isFinite(Number(b.sortOrder ?? b.sort_order)) ? Number(b.sortOrder ?? b.sort_order) : 0
    }
  };
}

/* =========================================================================
   INQUIRIES
   ========================================================================= */
const EMAIL_RE = /^[^\s@<>()"',;]+@[^\s@<>()"',;]+\.[^\s@<>()"',;]{2,}$/;
export const isEmail = e => EMAIL_RE.test(String(e || '').trim()) && String(e).length <= 254;

export function inquiryFromRow(r) {
  return {
    id: r.id,
    name: r.name,
    email: r.email,
    phone: r.phone || '',
    organization: r.organization || '',
    designation: r.designation || '',
    topic: r.topic || '',
    timeline: r.timeline || '',
    message: r.message || '',
    status: r.status,
    createdAt: r.created_at,
    updatedAt: r.updated_at
  };
}

export function inquiryToRow(q) {
  if (!q || typeof q !== 'object') return { error: 'Invalid request.' };
  const name = str(q.name, 120);
  const email = str(q.email, 254);
  const message = str(q.message, 5000);
  if (!name) return { error: 'Please enter your name.' };
  if (!isEmail(email)) return { error: 'Please enter a valid email address.' };
  if (!message) return { error: 'Please enter a message.' };
  return {
    row: {
      id: newId('inq'),
      name, email,
      phone: str(q.phone, 40),
      organization: str(q.organization ?? q.org, 160),
      designation: str(q.designation, 160),
      topic: str(q.topic ?? q.service ?? q.inquiry, 160) || 'General enquiry',
      timeline: str(q.timeline, 160),
      message,
      status: 'new'
    }
  };
}

export const INQUIRY_STATUS = ['new', 'responded', 'archived'];

/* =========================================================================
   MEDIA (R2 objects)
   ========================================================================= */
export function mediaFromRow(r) {
  return {
    id: r.id,
    kind: r.kind,
    url: r.url,
    key: r.r2_key,
    title: r.title || r.filename,
    filename: r.filename,
    contentType: r.content_type,
    size: r.size,
    width: r.width,
    height: r.height,
    pages: r.pages,
    category: r.category || '',
    description: r.description || '',
    author: r.author || '',
    coverUrl: r.cover_url || '',
    status: r.status,
    createdAt: r.created_at,
    updatedAt: r.updated_at
  };
}

export { str, toList, parseJsonArray };
