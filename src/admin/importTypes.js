/**
 * Bulk Upload definitions: columns, example rows and per-row checks for each kind of upload.
 * The API upserts, so re-uploading a corrected sheet updates rows instead of duplicating them.
 */
import { slugify } from '../lib/format.js';
import { CONTENT_SECTIONS } from '../../shared/registry.js';

const OPTS = ['option_a', 'option_b', 'option_c', 'option_d', 'option_e', 'option_f'];

export const TYPES = {
  quiz: {
    label: 'quiz questions',
    path: '/api/quiz',
    batch: 300,
    columns: ['format', 'category', 'quiz_set', 'difficulty', 'question', 'option_a', 'option_b', 'option_c', 'option_d', 'correct', 'answer', 'explanation', 'status'],
    examples: [
      { format: 'mcq', category: 'corporate', quiz_set: 'October 2026', difficulty: 'easy', question: 'What does the "H" in HR stand for?', option_a: 'Human', option_b: 'Holistic', option_c: 'Hiring', option_d: 'Health', correct: 'A', answer: '', explanation: 'Human Resources.', status: 'published' },
      { format: 'qa', category: 'telugu-literature', quiz_set: 'October 2026', difficulty: 'medium', question: 'Who wrote "Kanyasulkam"?', option_a: '', option_b: '', option_c: '', option_d: '', correct: '', answer: 'Gurajada Apparao', explanation: 'The play was first staged in 1892.', status: 'published' }
    ],
    key: r => `${slugify(r.category)}|${String(r.question || r.q || '').trim().toLowerCase()}`,
    normalize(r) {
      // An "answer" holding a letter/number on a multiple-choice row means the correct option
      const hasOptions = OPTS.some(k => String(r[k] || '').trim());
      const fmt = String(r.format || '').trim().toLowerCase();
      const isQA = fmt === 'qa' || fmt === 'q&a' || fmt === 'answer' || (!fmt && !hasOptions);
      if (!isQA && !String(r.correct || '').trim() && String(r.answer || '').trim()) r.correct = r.answer;
      if (!r.format) r.format = isQA ? 'qa' : 'mcq';
      return r;
    },
    check(r) {
      if (!String(r.question || r.q || '').trim()) return 'question is empty';
      if (!slugify(r.category)) return 'category is empty';
      const fmt = String(r.format).toLowerCase();
      if (fmt === 'qa' || fmt === 'q&a' || fmt === 'answer') return String(r.answer || '').trim() ? '' : 'a question & answer row needs an answer';
      const opts = OPTS.map(k => String(r[k] || '').trim());
      const filled = opts.filter(Boolean);
      if (filled.length < 2) return 'needs at least 2 options (option_a, option_b …)';
      const last = opts.map(Boolean).lastIndexOf(true);
      if (opts.slice(0, last + 1).some(o => !o)) return 'options must be filled from option_a onwards with no gaps';
      const c = String(r.correct || '').trim();
      if (!c) return 'say which option is correct (A, B, C …)';
      const idx = /^[a-f]$/i.test(c) ? c.toUpperCase().charCodeAt(0) - 65 : /^\d+$/.test(c) ? Number(c) - 1 : filled.findIndex(o => o.toLowerCase() === c.toLowerCase());
      if (idx < 0 || idx >= filled.length) return `correct answer "${c}" is not one of the options`;
      return '';
    },
    summary: r => [r.question, String(r.format).toLowerCase() === 'qa' ? r.answer : `${r.correct}: ${r['option_' + String(r.correct || '').toLowerCase()] || r.correct}`, r.category]
  },

  content: {
    label: 'stories & articles',
    path: '/api/content',
    batch: 100,
    columns: ['section', 'category', 'title', 'slug', 'subtitle', 'excerpt', 'body', 'image', 'video_url', 'author', 'tags', 'date', 'read_time', 'age_group', 'featured', 'status'],
    examples: [
      { section: 'stories', category: 'children', title: 'The Little Lamp', subtitle: 'A story about patience', excerpt: 'A small lamp learns why waiting matters.', body: 'Once upon a time…\n\nA blank line starts a new paragraph.', author: 'PVS Ravindra Varma', tags: 'patience, values', date: '2026-10-15', age_group: 'Ages 6-10', featured: 'no', status: 'published' },
      { section: 'blogs', category: 'hr-counselling', title: 'Five Questions Every HR Head Should Ask', excerpt: 'A checklist for the next review cycle.', body: '<p>HTML is allowed too.</p>', tags: 'hr, leadership', date: '2026-10', featured: 'yes', status: 'draft' },
      { section: 'videos', category: 'keynotes', title: 'Leading Through Change', excerpt: 'Keynote at an industry conclave.', video_url: 'https://www.youtube.com/watch?v=VIDEO_ID', read_time: '18:20', date: '2026-09', status: 'published' }
    ],
    key: r => `${slugify(r.section)}|${slugify(r.category)}|${slugify(r.slug || r.title)}`,
    normalize: r => r,
    check(r) {
      const sec = CONTENT_SECTIONS.find(s => s.id === slugify(r.section));
      if (!sec) return `section "${r.section || ''}" is not one of: ${CONTENT_SECTIONS.map(s => s.id).join(', ')}`;
      if (!sec.categories.some(c => c.id === slugify(r.category))) return `category "${r.category || ''}" is not in ${sec.id} (use: ${sec.categories.map(c => c.id).join(', ')})`;
      if (!String(r.title || '').trim()) return 'title is empty';
      if (r.date && !/^\d{4}(-\d{2}(-\d{2})?)?$/.test(String(r.date).trim())) return 'date must look like 2026-10-15 or 2026-10';
      if (r.video_url && !/^https:\/\//i.test(String(r.video_url).trim())) return 'video_url must start with https://';
      return '';
    },
    summary: r => [r.title, `${r.section} › ${r.category}`, r.status || 'published']
  },

  books: {
    label: 'books',
    path: '/api/books',
    batch: 100,
    columns: ['title', 'slug', 'subtitle', 'category', 'pages', 'synopsis', 'chapters', 'points', 'cover', 'pdf_url', 'buy_url', 'status', 'sort_order'],
    examples: [
      { title: 'People Before Process', subtitle: 'Building organisations around people', category: 'Leadership', pages: '240', synopsis: 'Why people-first organisations last.', chapters: 'Chapter 1: Foundations; Chapter 2: Culture', points: 'Trust; Clarity; Growth', cover: '/assets/books/people-before-process.png', status: 'published', sort_order: '1' }
    ],
    key: r => slugify(r.slug || r.title),
    normalize: r => r,
    check(r) {
      if (!String(r.title || '').trim()) return 'title is empty';
      if (String(r.cover || '').startsWith('data:')) return 'upload the cover in Images & PDFs and paste its link';
      return '';
    },
    summary: r => [r.title, r.category, r.status || 'published']
  }
};

export function parseCsv(text) {
  text = text.replace(/^﻿/, '');
  const rows = [];
  let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch;
    } else if (ch === '"') q = true;
    else if (ch === ',') { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += ch;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  const nonEmpty = rows.filter(r => r.some(c => String(c).trim() !== ''));
  if (!nonEmpty.length) return [];
  const head = nonEmpty[0].map(h => String(h).trim().toLowerCase().replace(/\s+/g, '_'));
  return nonEmpty.slice(1).map(r => Object.fromEntries(head.map((h, i) => [h, r[i] == null ? '' : r[i]])));
}

const XLSX_URL = 'https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js';
let xlsxPromise = null;
export function loadXlsx() {
  if (window.XLSX) return Promise.resolve(window.XLSX);
  if (!xlsxPromise) {
    xlsxPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = XLSX_URL;
      s.onload = () => resolve(window.XLSX);
      s.onerror = () => { xlsxPromise = null; reject(new Error('The Excel reader could not load. Check the internet connection, or save the sheet as CSV.')); };
      document.head.appendChild(s);
    });
  }
  return xlsxPromise;
}

export async function readFile(file) {
  const name = file.name.toLowerCase();
  if (name.endsWith('.json')) {
    const data = JSON.parse(await file.text());
    const list = Array.isArray(data) ? data : data.questions || data.items || data.content || data.books || data.quiz;
    if (!Array.isArray(list)) throw new Error('The JSON file should be a list of items.');
    return list;
  }
  if (name.endsWith('.csv')) return parseCsv(await file.text());
  if (/\.xlsx?$/.test(name)) {
    const XLSX = await loadXlsx();
    const wb = XLSX.read(await file.arrayBuffer(), { type: 'array' });
    return XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '', raw: false })
      .map(r => Object.fromEntries(Object.entries(r).map(([k, v]) => [String(k).trim().toLowerCase().replace(/\s+/g, '_'), v])));
  }
  throw new Error('Use an .xlsx, .csv or .json file.');
}

/** -> [{ row, error }] with duplicate rows flagged */
export function checkRows(kind, list) {
  const t = TYPES[kind];
  const seen = new Map();
  return list.map((raw, i) => {
    const row = t.normalize({ ...raw });
    let error = t.check(row);
    if (!error) {
      const k = t.key(row);
      if (seen.has(k)) error = `same as row ${seen.get(k) + 2}`;
      else seen.set(k, i);
    }
    return { row, error };
  });
}
