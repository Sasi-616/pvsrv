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

export function StatusBadge({ status }) {
  const cls = status === 'new' ? 'scheduled' : status === 'responded' || status === 'active' ? 'published' : status;
  return <span className={`badge-status ${cls}`}>{status}</span>;
}

export function EmptyRow({ cols, children }) {
  return <tr><td colSpan={cols} className="studio-empty">{children}</td></tr>;
}

export function PanelHeader({ title, lead, children, id }) {
  return (
    <div className="panel-header-row">
      <div className="panel-title-area"><h1 id={id}>{title}</h1>{lead && <p>{lead}</p>}</div>
      {children && <div className="panel-actions-area">{children}</div>}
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
      <div className="studio-upload-line">
        <input className="admin-input" id={id} name={name} value={value} onChange={e => onChange(e.target.value)} placeholder={busy ? 'Uploading…' : placeholder} />
        <button type="button" className="btn-action-secondary studio-small-btn" onClick={pick} disabled={Boolean(busy)}>{label}</button>
      </div>
      {busy && <p className="studio-progress">{busy}</p>}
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
export function StudioDialog({ open, onClose, title, children, id }) {
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} className="cmd-dialog studio-dialog" id={id} onClose={onClose}>
      <div className="cmd-box">
        <h2>{title}</h2>
        {open && children}
      </div>
    </dialog>
  );
}
