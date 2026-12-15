/** Shared helpers for the CMS studio. */
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { api as baseApi, ApiError, clearCache } from '../lib/api.js';
import { loadPdfJs } from '../lib/flipbook.js';
import { fmtSize } from '../lib/format.js';
import { SECTIONS, CONTENT_SECTIONS, section } from '../../shared/registry.js';

export { CONTENT_SECTIONS };
export const QUIZ_TOPICS = section('quiz').categories.filter(c => c.type !== 'bank').map(c => ({ id: c.id, title: c.title }));
export const sectionTitle = id => SECTIONS.find(s => s.id === id)?.title || id;
export const categoryTitle = (sid, cid) => section(sid)?.categories.find(c => c.id === cid)?.title || cid;
export const topicTitle = id => QUIZ_TOPICS.find(t => t.id === id)?.title || id;

/** API call that sends the browser to the sign-in page when the session has ended. */
export async function api(path, opts = {}) {
  try {
    const data = await baseApi(path, opts);
    if (opts.method && opts.method !== 'GET') clearCache(); // public lists show the change straight away
    return data;
  } catch (err) {
    if (err instanceof ApiError && err.status === 401 && !opts.allow401) {
      location.href = '/admin/login?next=' + encodeURIComponent(location.pathname);
      throw new Error('Your session has ended. Please sign in again.');
    }
    throw err;
  }
}

/** Loads an admin list: { data, error, loading, reload, setData } */
export function useAdmin(path) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let live = true;
    setState(s => ({ ...s, loading: true }));
    api(path).then(data => live && setState({ data, error: null, loading: false }))
      .catch(error => live && setState({ data: null, error, loading: false }));
    return () => { live = false; };
  }, [path, tick]);
  const reload = useCallback(() => setTick(t => t + 1), []);
  const setData = useCallback(fn => setState(s => ({ ...s, data: fn(s.data) })), []);
  return { ...state, reload, setData };
}

/* ---------- toasts + shared status ---------- */
export const StudioContext = createContext(null);
export const useStudio = () => useContext(StudioContext);

const STATUS_LABEL = { published: 'Published', draft: 'Draft', scheduled: 'Scheduled', new: 'New', responded: 'Responded', archived: 'Archived', active: 'Active', unsubscribed: 'Unsubscribed' };
export function StatusBadge({ status, label }) {
  return <span className={`sp-badge is-${status}`}><span className="sp-badge-dot" aria-hidden="true" />{label || STATUS_LABEL[status] || status}</span>;
}

export function EmptyRow({ cols, children, icon: Icon, title, action }) {
  return (
    <tr className="sp-empty-row"><td colSpan={cols}>
      <Empty icon={Icon} title={title} action={action}>{children}</Empty>
    </td></tr>
  );
}

/** Centred message for an empty list. */
export function Empty({ icon: Icon, title, children, action }) {
  return (
    <div className="sp-empty">
      {Icon && <span className="sp-empty-icon"><Icon size={22} /></span>}
      {title && <strong className="sp-empty-title">{title}</strong>}
      {children && <p className="sp-empty-text">{children}</p>}
      {action}
    </div>
  );
}

/** Segmented tabs with counts: items = [{ id, label, count }] */
export function Tabs({ items, value, onChange, label, id }) {
  return (
    <div className="sp-tabs" role="tablist" aria-label={label} id={id}>
      {items.map(t => (
        <button key={t.id} type="button" role="tab" aria-selected={value === t.id} data-tab-id={t.id}
          className={`sp-tab${value === t.id ? ' active' : ''}`} onClick={() => onChange(t.id)}>
          <span>{t.label}</span>{t.count != null && <span className="sp-tab-count">{t.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function SearchBox({ value, onChange, placeholder, id, label }) {
  return (
    <label className="sp-search">
      <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
      <input type="search" id={id} placeholder={placeholder} aria-label={label || placeholder} value={value} onChange={e => onChange(e.target.value)} />
      {value && <button type="button" className="sp-search-clear" aria-label="Clear search" onClick={() => onChange('')}>×</button>}
    </label>
  );
}

/** Splits a list into pages; goes back to page 1 when resetKey changes. */
export function usePaged(rows, size, resetKey) {
  const [page, setPage] = useState(1);
  useEffect(() => { setPage(1); }, [resetKey]);
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const cur = Math.min(page, pages);
  return { page: cur, pages, setPage, slice: rows.slice((cur - 1) * size, cur * size), from: rows.length ? (cur - 1) * size + 1 : 0, to: Math.min(cur * size, rows.length), total: rows.length };
}

export function Pager({ page, pages, setPage, from, to, total, noun = 'items' }) {
  if (!total) return null;
  const nums = [];
  for (let i = 1; i <= pages; i++) if (i === 1 || i === pages || Math.abs(i - page) <= 1) nums.push(i); else if (nums[nums.length - 1] !== '…') nums.push('…');
  return (
    <div className="sp-pager">
      <span className="sp-pager-info">Showing <b>{from}–{to}</b> of <b>{total}</b> {noun}</span>
      {pages > 1 && (
        <div className="sp-pager-nums">
          <button type="button" className="sp-page-btn" disabled={page <= 1} onClick={() => setPage(page - 1)} aria-label="Previous page">‹</button>
          {nums.map((n, i) => n === '…' ? <span key={'g' + i} className="sp-page-gap">…</span>
            : <button key={n} type="button" className={`sp-page-btn${n === page ? ' active' : ''}`} aria-current={n === page ? 'page' : undefined} onClick={() => setPage(n)}>{n}</button>)}
          <button type="button" className="sp-page-btn" disabled={page >= pages} onClick={() => setPage(page + 1)} aria-label="Next page">›</button>
        </div>
      )}
    </div>
  );
}

/** Small figure tile used at the top of list pages. */
export function MiniStat({ label, value, note, tone }) {
  return (
    <div className={`sp-mini${tone ? ' is-' + tone : ''}`}>
      <span className="sp-mini-label">{label}</span>
      <strong className="sp-mini-value">{value}</strong>
      {note && <span className="sp-mini-note">{note}</span>}
    </div>
  );
}

/** "3 hours ago", "yesterday", "12 Oct" */
export function relTime(value) {
  const d = new Date(value);
  if (isNaN(d)) return '';
  const s = (Date.now() - d.getTime()) / 1000;
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  if (s < 172800) return 'yesterday';
  if (s < 604800) return `${Math.floor(s / 86400)} days ago`;
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: d.getFullYear() === new Date().getFullYear() ? undefined : 'numeric' });
}

export const initials = name => String(name || '?').trim().split(/[\s@._-]+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('') || '?';

/** Stable colour slot (0–7) for a section, topic or name. */
export function hueOf(key) {
  let h = 0;
  for (const ch of String(key || '')) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h % 8;
}

export function PanelHeader({ title, lead, children, id, crumb }) {
  return (
    <div className="sp-head">
      <div className="sp-head-text">{crumb && <span className="sp-crumb">{crumb}</span>}<h1 id={id}>{title}</h1>{lead && <p>{lead}</p>}</div>
      {children && <div className="sp-head-actions">{children}</div>}
    </div>
  );
}

/* ---------- files ---------- */
export function downloadFile(name, text, type = 'text/plain') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}

export function toCsv(rows, cols) {
  const cell = v => {
    let s = String(v == null ? '' : v);
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // keep spreadsheet formulas from running
    return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  return '\ufeff' + [cols.join(',')].concat(rows.map(r => cols.map(c => cell(r[c])).join(','))).join('\r\n');
}

export const today = () => new Date().toISOString().slice(0, 10);

async function imageSize(file) {
  try {
    const bmp = await createImageBitmap(file);
    const out = { width: bmp.width, height: bmp.height };
    bmp.close?.();
    return out;
  } catch (e) { return {}; }
}

/** Page count and a JPEG of page 1, made in the browser with pdf.js. */
async function pdfCover(file) {
  try {
    const lib = await loadPdfJs();
    const pdf = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
    const page = await pdf.getPage(1);
    const scale = Math.min(2, 600 / page.getViewport({ scale: 1 }).width);
    const view = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(view.width);
    canvas.height = Math.round(view.height);
    await page.render({ canvasContext: canvas.getContext('2d'), viewport: view }).promise;
    const blob = await new Promise(r => canvas.toBlob(r, 'image/jpeg', 0.85));
    return { pages: pdf.numPages, cover: blob ? new File([blob], 'cover.jpg', { type: 'image/jpeg' }) : null };
  } catch (e) {
    return { pages: null, cover: null }; // the upload still works without a thumbnail
  }
}

/** Uploads an image or PDF to R2 via /api/media. say(text) reports progress. */
export async function uploadAny(file, meta = {}, say = () => {}) {
  const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
  const extra = { ...meta };
  if (isPdf) {
    say('Reading the PDF…');
    const info = await pdfCover(file);
    if (info.pages) extra.pages = info.pages;
    if (info.cover) extra.cover = info.cover;
  } else {
    Object.assign(extra, await imageSize(file));
  }
  say(`Uploading ${file.name} (${fmtSize(file.size)})…`);
  const fd = new FormData();
  fd.append('file', file);
  Object.entries(extra).forEach(([k, v]) => { if (v != null && v !== '') fd.append(k, v); });
  const { media } = await api('/api/media', { method: 'POST', body: fd });
  say('');
  return media;
}

/** Text box with an "Upload image" button that fills in the uploaded file's link. */
export function UploadField({ id, name, value, onChange, placeholder, accept = 'image/jpeg,image/png,image/webp,image/gif,image/avif', label = 'Upload image', meta, onUploaded }) {
  const { toast } = useStudio();
  const [busy, setBusy] = useState('');
  const pick = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = accept;
    input.onchange = async () => {
      const file = input.files[0];
      if (!file) return;
      try {
        const media = await uploadAny(file, meta, setBusy);
        onChange(media.url);
        onUploaded?.(media);
        toast(accept.includes('pdf') ? 'PDF uploaded.' : 'Image uploaded.');
      } catch (err) { toast(err.message, 'error'); }
      finally { setBusy(''); }
    };
    input.click();
  };
  return (
    <>
      <div className="sp-upload-line">
        <input className="admin-input" id={id} name={name} value={value} onChange={e => onChange(e.target.value)} placeholder={busy ? 'Uploading…' : placeholder} />
        <button type="button" className="sp-btn sp-btn-soft" onClick={pick} disabled={Boolean(busy)}>
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><path d="m17 8-5-5-5 5" /><path d="M12 3v12" /></svg>
          <span>{busy ? 'Uploading…' : label}</span>
        </button>
      </div>
      {busy && <p className="sp-progress-text" role="status">{busy}</p>}
    </>
  );
}

/** POSTs a list in chunks; returns totals. */
export async function postInBatches(path, items, size, onProgress) {
  const total = { saved: 0, created: 0, updated: 0 };
  for (let i = 0; i < items.length; i += size) {
    const r = await api(path, { method: 'POST', body: items.slice(i, i + size) });
    total.saved += r.saved; total.created += r.created; total.updated += r.updated;
    onProgress?.(Math.min(items.length, i + size), items.length);
  }
  return total;
}

/** Modal used for the book and question forms. */
export function StudioDialog({ open, onClose, title, lead, children, id, size }) {
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} className={`sp-dialog${size ? ' is-' + size : ''}`} id={id} onClose={onClose} aria-labelledby={id ? id + 'Title' : undefined}>
      <div className="sp-dialog-box">
        <header className="sp-dialog-head">
          <div><h2 id={id ? id + 'Title' : undefined}>{title}</h2>{lead && <p>{lead}</p>}</div>
          <button type="button" className="sp-icon-btn" aria-label="Close" onClick={() => ref.current?.close()}>
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M18 6 6 18" /><path d="m6 6 12 12" /></svg>
          </button>
        </header>
        {open && children}
      </div>
    </dialog>
  );
}
