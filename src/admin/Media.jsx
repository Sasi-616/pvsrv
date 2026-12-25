import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, useAdmin, useStudio, PanelHeader, uploadAny, Tabs, SearchBox, Empty, MiniStat, relTime, StudioDialog } from './lib.jsx';
import { section } from '../../shared/registry.js';
import { fmtSize } from '../lib/format.js';
import { IconTrash, IconUpload, IconCopy, IconCheck, IconExternal, IconImage, IconFile, IconClose } from './icons.jsx';

const ACCEPT = 'image/jpeg,image/png,image/webp,image/gif,image/avif,application/pdf';
const GALLERY_CATS = section('gallery').categories;
const live = m => m.usedIn?.status === 'published';
// Filenames like "IMG_2041" or "WhatsApp Image 2026-12-20 at 10.15" make poor titles
const niceTitle = m => {
  const t = String(m.title || '').trim();
  return /^(img|dsc|pxl|screenshot|whatsapp|image|photo|scan|document|file)[\s_-]?\d*/i.test(t) || /^[\d\s_.-]+$/.test(t) ? '' : t;
};
// A file that the "Show on website" button applies to (not live, not inside someone else's post or book)
const publishable = m => !live(m) && !(m.usedIn && m.usedIn.id !== `gal-${m.id}` && m.usedIn.id !== `bk-${m.id}`);
// Where a used file lives on the public site
const publicHref = u => u.type === 'book' ? `/books/${encodeURIComponent(u.slug)}`
  : u.section === 'gallery' ? '/gallery' : `/${u.section}/${u.category}/${encodeURIComponent(u.slug)}`;

/** Puts an image in the Gallery, or a PDF on the Books page with the 3D reader. */
function PublishForm({ file, onDone, onCancel }) {
  const { toast } = useStudio();
  const isPdf = file.kind === 'pdf';
  const ownDraft = file.usedIn && (file.usedIn.id === `gal-${file.id}` || file.usedIn.id === `bk-${file.id}`);
  const [f, setF] = useState({
    title: (ownDraft && file.usedIn.title) || niceTitle(file),
    category: (ownDraft && file.usedIn.category) || GALLERY_CATS[0].id,
    excerpt: file.description || '',
    status: 'published'
  });
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setF(p => ({ ...p, [k]: v }));
  const save = async e => {
    e.preventDefault();
    if (!f.title.trim()) { toast('Give it a title.', 'error'); return; }
    setBusy(true);
    try {
      const r = await api('/api/media?id=' + encodeURIComponent(file.id), {
        method: 'PUT', body: { target: isPdf ? 'book' : 'gallery', title: f.title.trim(), category: f.category, excerpt: f.excerpt.trim(), status: f.status }
      });
      toast(f.status === 'published'
        ? (isPdf ? 'Published. The book is live on the Books page with the 3D reader.' : 'Published. The photo is live in the Gallery.')
        : 'Saved as a hidden draft.');
      onDone(r);
    } catch (err) { toast(err.message, 'error'); }
    finally { setBusy(false); }
  };
  return (
    <form className="sp-dialog-form" onSubmit={save} noValidate>
      <div className="sp-dialog-body sp-publish">
      <div className="sp-publish-preview">
        {isPdf ? (file.coverUrl ? <img src={file.coverUrl} alt="" /> : <IconFile size={34} />) : <img src={file.url} alt="" />}
        <small>{isPdf ? `PDF${file.pages ? ` · ${file.pages} pages` : ''}` : 'Image'} · {fmtSize(file.size || 0)}</small>
      </div>
      <div className="sp-publish-fields">
        <div className="sp-field">
          <label className="form-label" htmlFor="pubTitle">{isPdf ? 'Book title' : 'Photo title'}</label>
          <input className="admin-input sp-input-lg" id="pubTitle" value={f.title} onChange={e => set('title', e.target.value)} required autoFocus
            placeholder={isPdf ? 'e.g. Leading with Empathy' : 'e.g. Rotary blood donation camp'} />
        </div>
        {!isPdf && (
          <div className="sp-field">
            <label className="form-label" htmlFor="pubCategory">Gallery section</label>
            <select className="admin-input" id="pubCategory" value={f.category} onChange={e => set('category', e.target.value)}>
              {GALLERY_CATS.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}
            </select>
          </div>
        )}
        <div className="sp-field">
          <label className="form-label" htmlFor="pubExcerpt">{isPdf ? 'Short description of the book' : 'Caption'} <span className="sp-optional">optional</span></label>
          <textarea className="admin-input" id="pubExcerpt" rows={isPdf ? 4 : 3} value={f.excerpt} onChange={e => set('excerpt', e.target.value)}
            placeholder={isPdf ? 'A few lines shown on the book page' : 'Where and when it was taken, who is in it'} />
        </div>
        <div className="sp-field">
          <span className="form-label">Visibility</span>
          <div className="sp-seg" role="radiogroup" aria-label="Visibility">
            <label className={f.status === 'published' ? 'is-on' : ''}><input type="radio" name="pubStatus" checked={f.status === 'published'} onChange={() => set('status', 'published')} />Live on the website</label>
            <label className={f.status === 'draft' ? 'is-on' : ''}><input type="radio" name="pubStatus" checked={f.status === 'draft'} onChange={() => set('status', 'draft')} />Hidden draft</label>
          </div>
        </div>
        <p className="sp-help">{isPdf
          ? 'It appears on the Books page and opens in the 3D page-turning reader. Add chapters, a buy link or a different cover later under Books.'
          : 'It appears in the Gallery, where visitors can open it full size.'}</p>
      </div>
      </div>
      <div className="sp-dialog-foot">
        <button type="button" className="sp-btn sp-btn-ghost" onClick={onCancel}>Cancel</button>
        <button type="submit" className="sp-btn sp-btn-primary" id="pubSubmit" disabled={busy}>
          <IconCheck size={16} /><span>{busy ? 'Saving…' : f.status === 'published' ? 'Publish' : 'Save draft'}</span>
        </button>
      </div>
    </form>
  );
}

/** Publishes many files at once: images to one Gallery section, PDFs as books. */
function BulkPublishForm({ files, onDone, onCancel }) {
  const { toast } = useStudio();
  const [titles, setTitles] = useState(() => Object.fromEntries(files.map(m => [m.id, niceTitle(m) || m.title || ''])));
  const [category, setCategory] = useState(GALLERY_CATS[0].id);
  const [status, setStatus] = useState('published');
  const [progress, setProgress] = useState('');
  const [busy, setBusy] = useState(false);
  const images = files.filter(m => m.kind !== 'pdf').length;
  const pdfs = files.length - images;
  const save = async e => {
    e.preventDefault();
    setBusy(true);
    const failed = [];
    for (let i = 0; i < files.length; i++) {
      const m = files[i];
      setProgress(`Saving ${i + 1} of ${files.length}…`);
      try {
        await api('/api/media?id=' + encodeURIComponent(m.id), {
          method: 'PUT',
          body: { target: m.kind === 'pdf' ? 'book' : 'gallery', title: (titles[m.id] || '').trim(), category, excerpt: m.description || '', status }
        });
      } catch (err) { failed.push({ m, err }); }
    }
    setBusy(false); setProgress('');
    const ok = files.length - failed.length;
    if (failed.length) toast(`${ok} saved. ${failed.length} could not be saved: ${failed[0].err.message}`, 'error');
    else toast(status === 'published' ? `${ok} file${ok === 1 ? '' : 's'} now on the website.` : `${ok} file${ok === 1 ? '' : 's'} saved as hidden drafts.`);
    onDone(failed.map(f => f.m.id));
  };
  return (
    <form className="sp-dialog-form" onSubmit={save} noValidate>
      <div className="sp-dialog-body sp-bulk">
        <p className="sp-help">
          {images ? `${images} photo${images === 1 ? '' : 's'} go${images === 1 ? 'es' : ''} in the Gallery. ` : ''}
          {pdfs ? `${pdfs} PDF${pdfs === 1 ? '' : 's'} go${pdfs === 1 ? 'es' : ''} on the Books page with the 3D reader. ` : ''}
          Check the titles; you can change each one later.
        </p>
        <div className="sp-bulk-opts">
          {images > 0 && (
            <div className="sp-field">
              <label className="form-label" htmlFor="bulkCategory">Gallery section for the photos</label>
              <select className="admin-input" id="bulkCategory" value={category} onChange={e => setCategory(e.target.value)}>
                {GALLERY_CATS.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}
              </select>
            </div>
          )}
          <div className="sp-field">
            <span className="form-label">Visibility</span>
            <div className="sp-seg" role="radiogroup" aria-label="Visibility">
              <label className={status === 'published' ? 'is-on' : ''}><input type="radio" name="bulkStatus" checked={status === 'published'} onChange={() => setStatus('published')} />Live on the website</label>
              <label className={status === 'draft' ? 'is-on' : ''}><input type="radio" name="bulkStatus" checked={status === 'draft'} onChange={() => setStatus('draft')} />Hidden drafts</label>
            </div>
          </div>
        </div>
        <ul className="sp-bulk-list">
          {files.map(m => (
            <li key={m.id}>
              <span className="sp-bulk-thumb">
                {m.kind === 'pdf' ? (m.coverUrl ? <img src={m.coverUrl} alt="" /> : <IconFile size={20} />) : <img src={m.url} alt="" loading="lazy" />}
              </span>
              <label className="sp-bulk-title">
                <small>{m.kind === 'pdf' ? `Book${m.pages ? ` · ${m.pages} pages` : ''}` : 'Photo'}</small>
                <input className="admin-input" data-bulk-title={m.id} value={titles[m.id]} placeholder={m.title}
                  onChange={e => setTitles(t => ({ ...t, [m.id]: e.target.value }))} aria-label={`Title for ${m.title}`} />
              </label>
            </li>
          ))}
        </ul>
      </div>
      <div className="sp-dialog-foot">
        <span className="sp-help" role="status">{progress}</span>
        <button type="button" className="sp-btn sp-btn-ghost" onClick={onCancel} disabled={busy}>Cancel</button>
        <button type="submit" className="sp-btn sp-btn-primary" id="bulkSubmit" disabled={busy}>
          <IconCheck size={16} /><span>{busy ? 'Saving…' : status === 'published' ? `Publish ${files.length}` : `Save ${files.length} drafts`}</span>
        </button>
      </div>
    </form>
  );
}

export default function Media() {
  const { toast, refreshStatus } = useStudio();
  const { data, error, loading, reload } = useAdmin('/api/media');
  const [params] = useSearchParams();
  const [kind, setKind] = useState(() => (params.get('show') === 'waiting' ? 'waiting' : 'all'));
  const [q, setQ] = useState('');
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [meta, setMeta] = useState({ title: '', category: '', description: '' });
  const [progress, setProgress] = useState('');
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const [copied, setCopied] = useState(null);
  const [publishing, setPublishing] = useState(null);
  const [sel, setSel] = useState(() => new Set());
  const [bulk, setBulk] = useState(null);
  const input = useRef(null);
  const media = data?.media || [];
  const waiting = media.filter(m => !live(m)).length;
  const list = useMemo(() => media.filter(m => (kind === 'all' || (kind === 'waiting' ? !live(m) : m.kind === kind)) &&
    (!q || `${m.title} ${m.category || ''} ${m.description || ''}`.toLowerCase().includes(q.toLowerCase()))), [media, kind, q]);
  const canPick = list.filter(publishable);
  const picked = media.filter(m => sel.has(m.id) && publishable(m));
  const allPicked = canPick.length > 0 && canPick.every(m => sel.has(m.id));
  const toggle = id => setSel(p => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const toggleAll = () => setSel(p => { const n = new Set(p); canPick.forEach(m => (allPicked ? n.delete(m.id) : n.add(m.id))); return n; });
  const totalSize = media.reduce((n, m) => n + (m.size || 0), 0);

  useEffect(() => {
    if (!file || !file.type.startsWith('image/')) { setPreview(''); return undefined; }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const choose = f => { if (!f) return; setFile(f); setMeta(m => ({ ...m, title: '' })); };
  const cancel = () => { setFile(null); setMeta({ title: '', category: '', description: '' }); setProgress(''); if (input.current) input.current.value = ''; };

  const upload = async e => {
    e.preventDefault();
    if (!file) { toast('Choose a file first.', 'error'); return; }
    setBusy(true);
    try {
      await uploadAny(file, { title: meta.title.trim(), category: meta.category.trim(), description: meta.description.trim() }, setProgress);
      cancel();
      toast('File uploaded. Click “Show on website” on it to put it on the site.');
      reload(); refreshStatus();
    } catch (err) { setProgress(''); toast(err.message, 'error'); }
    finally { setBusy(false); }
  };

  const copy = async m => {
    const full = location.origin + m.url;
    try { await navigator.clipboard.writeText(full); setCopied(m.id); setTimeout(() => setCopied(c => (c === m.id ? null : c)), 1800); toast('Link copied.'); }
    catch (err) { prompt('Copy this link:', full); }
  };
  const remove = async m => {
    if (!confirm(`Delete “${m.title}”? Pages that use it will show a broken link.`)) return;
    try { await api('/api/media?id=' + encodeURIComponent(m.id), { method: 'DELETE' }); toast('File deleted.'); reload(); refreshStatus(); }
    catch (err) { toast(err.message, 'error'); }
  };

  const isPdf = file && (file.type === 'application/pdf' || /\.pdf$/i.test(file.name));

  return (
    <section className="cms-tab-panel" id="panel-media">
      <PanelHeader title="Images & PDFs" lead="Files are stored in Cloudflare R2. Images up to 10 MB; PDFs up to 95 MB. Copy a file's link to use it in a post or book.">
        <button type="button" className="sp-btn sp-btn-primary" onClick={() => input.current?.click()}><IconUpload size={16} /><span>Upload file</span></button>
      </PanelHeader>

      <div className="sp-minis">
        <MiniStat label="Files" value={media.length} />
        <MiniStat label="Images" value={media.filter(m => m.kind === 'image').length} />
        <MiniStat label="PDFs" value={media.filter(m => m.kind === 'pdf').length} />
        <MiniStat label="Space used" value={totalSize ? fmtSize(totalSize) : "0 KB"} note="R2 includes 10 GB free" />
      </div>

      <form id="mediaUploadForm" className="sp-card sp-pad" onSubmit={upload} noValidate>
        <label className={`sp-drop${drag ? ' is-drag' : ''}${file ? ' has-file' : ''}`}
          onDragOver={e => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
          onDrop={e => { e.preventDefault(); setDrag(false); choose(e.dataTransfer.files?.[0]); }}>
          <input ref={input} type="file" className="sp-file-input" id="mediaFile" name="file" accept={ACCEPT} onChange={e => choose(e.target.files[0])} />
          {file ? (
            <span className="sp-drop-file">
              <span className="sp-drop-thumb">{preview ? <img src={preview} alt="" /> : isPdf ? <IconFile size={22} /> : <IconImage size={22} />}</span>
              <span><strong>{file.name}</strong><small>{isPdf ? 'PDF' : file.type.replace('image/', '').toUpperCase()} · {fmtSize(file.size)}{isPdf ? ' · a cover image and page count are made automatically' : ''}</small></span>
              <button type="button" className="sp-icon-btn" aria-label="Remove file" onClick={e => { e.preventDefault(); cancel(); }}><IconClose size={16} /></button>
            </span>
          ) : (
            <span className="sp-drop-empty">
              <span className="sp-empty-icon"><IconUpload size={22} /></span>
              <strong>Drop an image or PDF here, or <u>browse</u></strong>
              <small>JPG, PNG, WebP, GIF, AVIF or PDF</small>
            </span>
          )}
        </label>
        {file && (
          <div className="sp-upload-details">
            <div className="sp-grid-3">
              <div className="sp-field"><label className="form-label" htmlFor="mediaTitle">Title</label><input className="admin-input" id="mediaTitle" name="title" value={meta.title} onChange={e => setMeta(m => ({ ...m, title: e.target.value }))} placeholder={file.name.replace(/\.[^.]+$/, '')} /></div>
              <div className="sp-field"><label className="form-label" htmlFor="mediaCategory">Category</label><input className="admin-input" id="mediaCategory" name="category" value={meta.category} onChange={e => setMeta(m => ({ ...m, category: e.target.value }))} placeholder="Book, Brochure, Event photo" /></div>
              <div className="sp-field"><label className="form-label" htmlFor="mediaDescription">Description</label><input className="admin-input" id="mediaDescription" name="description" value={meta.description} onChange={e => setMeta(m => ({ ...m, description: e.target.value }))} placeholder="optional" /></div>
            </div>
            <div className="sp-form-foot">
              <span className="sp-help" id="mediaUploadStatus" role="status">{progress}</span>
              <button type="button" className="sp-btn sp-btn-ghost" onClick={cancel}>Cancel</button>
              <button type="submit" className="sp-btn sp-btn-primary" id="mediaUploadBtn" disabled={busy}><IconUpload size={16} /><span>{busy ? 'Uploading…' : 'Upload file'}</span></button>
            </div>
          </div>
        )}
      </form>

      <div className="sp-card">
        <div className="sp-toolbar">
          <Tabs label="File type" value={kind} onChange={setKind} items={[
            { id: 'all', label: 'All', count: media.length },
            { id: 'image', label: 'Images', count: media.filter(m => m.kind === 'image').length },
            { id: 'pdf', label: 'PDFs', count: media.filter(m => m.kind === 'pdf').length },
            { id: 'waiting', label: 'Not on the website', count: waiting }
          ]} />
          <div className="sp-toolbar-right"><SearchBox value={q} onChange={setQ} placeholder="Search files…" label="Search files" /></div>
        </div>
        {canPick.length > 0 && (
          <div className={`sp-bulkbar${picked.length ? ' is-on' : ''}`} id="mediaBulkBar">
            <label className="sp-check">
              <input type="checkbox" id="mediaSelectAll" checked={allPicked} onChange={toggleAll} />
              <span>{allPicked ? 'Unselect all' : `Select all ${canPick.length} not on the website`}</span>
            </label>
            {picked.length > 0 && (
              <div className="sp-bulkbar-actions">
                <span className="sp-bulkbar-count">{picked.length} selected</span>
                <button type="button" className="sp-btn sp-btn-ghost sp-btn-sm" onClick={() => setSel(new Set())}>Clear</button>
                <button type="button" className="sp-btn sp-btn-primary sp-btn-sm" id="bulkPublishBtn" onClick={() => setBulk(picked)}>
                  <IconUpload size={14} /><span>Show {picked.length} on website</span>
                </button>
              </div>
            )}
          </div>
        )}
        <div className="studio-media-grid sp-media-grid" id="mediaGrid">
          {loading && <div className="span-all"><Empty>Loading files…</Empty></div>}
          {error && <div className="span-all"><Empty title="Could not load files">{error.message}</Empty></div>}
          {data && !list.length && (
            <div className="span-all">
              <Empty icon={IconImage} title={media.length ? 'No files match' : 'No files yet'}>{media.length ? 'Try another search or file type.' : 'Upload images for posts and covers, and PDFs for the book reader.'}</Empty>
            </div>
          )}
          {list.map(m => (
            <div className={`studio-media-card sp-media-card${sel.has(m.id) && publishable(m) ? ' is-picked' : ''}`} key={m.id}>
              {publishable(m) && (
                <label className="sp-media-check" title="Select">
                  <input type="checkbox" data-select-media={m.id} checked={sel.has(m.id)} onChange={() => toggle(m.id)} aria-label={`Select ${m.title}`} />
                </label>
              )}
              <a className={`sp-media-thumb${m.kind === 'image' ? ' is-image' : ''}`} href={m.url} target="_blank" rel="noopener" aria-label={`Open ${m.title}`}>
                {m.kind === 'image' ? <img src={m.url} alt={m.title} loading="lazy" />
                  : m.coverUrl ? <img src={m.coverUrl} alt={m.title} loading="lazy" /> : <IconFile size={30} />}
                <span className={`sp-media-kind is-${m.kind}`}>{m.kind === 'pdf' ? 'PDF' : (m.contentType || 'image').replace('image/', '').replace('jpeg', 'jpg').toUpperCase()}</span>
              </a>
              <div className="sp-media-body">
                <strong title={m.title}>{m.title}</strong>
                <span className="sp-media-meta">
                  {fmtSize(m.size || 0)}
                  {m.width && m.height ? ` · ${m.width}×${m.height}` : ''}
                  {m.pages ? ` · ${m.pages} pages` : ''}
                </span>
                <span className="sp-media-meta">{m.category ? <span className="sp-chip">{m.category}</span> : null}{m.createdAt && <span>{relTime(m.createdAt)}</span>}</span>
                {live(m) ? (
                  <a className="sp-media-where is-live" href={publicHref(m.usedIn)} target="_blank" rel="noopener" data-media-state="live">
                    <IconCheck size={13} /><span>On the website: {m.usedIn.title}</span>
                  </a>
                ) : m.usedIn && m.usedIn.type === 'post' && m.usedIn.id !== `gal-${m.id}` ? (
                  <Link className="sp-media-where is-draft" to={`/admin/posts/${m.usedIn.id}`} data-media-state="draft">
                    <span>In a hidden {m.usedIn.status} post: {m.usedIn.title}. Open it to publish.</span>
                  </Link>
                ) : m.usedIn && m.usedIn.type === 'book' && m.usedIn.id !== `bk-${m.id}` ? (
                  <Link className="sp-media-where is-draft" to="/admin/books" data-media-state="draft">
                    <span>In a hidden book: {m.usedIn.title}. Publish it under Books.</span>
                  </Link>
                ) : (
                  <button type="button" className="sp-btn sp-btn-primary sp-btn-sm sp-media-publish" data-publish-media={m.id} onClick={() => setPublishing(m)}>
                    <IconUpload size={14} /><span>{m.usedIn ? 'Hidden draft: publish' : 'Show on website'}</span>
                  </button>
                )}
                <div className="sp-media-actions">
                  <button type="button" className={`sp-btn sp-btn-soft sp-btn-sm${copied === m.id ? ' is-done' : ''}`} onClick={() => copy(m)}>
                    {copied === m.id ? <IconCheck size={14} /> : <IconCopy size={14} />}<span>{copied === m.id ? 'Copied' : 'Copy link'}</span>
                  </button>
                  <a className="btn-tbl-action" href={m.url} target="_blank" rel="noopener" title="Open" aria-label={`Open ${m.title}`}><IconExternal size={16} /></a>
                  <button type="button" className="btn-tbl-action delete" data-delete-media={m.id} title="Delete" aria-label={`Delete ${m.title}`} onClick={() => remove(m)}><IconTrash size={16} /></button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <StudioDialog id="publishDialog" open={Boolean(publishing)} onClose={() => setPublishing(null)}
        title={publishing?.kind === 'pdf' ? 'Put this PDF on the website as a book' : 'Put this photo in the Gallery'}
        lead={publishing?.kind === 'pdf' ? 'Visitors can read it with the 3D page-turning reader.' : 'Visitors see it in the Gallery and can open it full size.'}>
        {publishing && <PublishForm file={publishing} onCancel={() => setPublishing(null)} onDone={() => { setPublishing(null); reload(); refreshStatus(); }} />}
      </StudioDialog>
      <StudioDialog id="bulkPublishDialog" open={Boolean(bulk)} onClose={() => setBulk(null)}
        title={bulk ? `Put ${bulk.length} file${bulk.length === 1 ? '' : 's'} on the website` : ''}
        lead="Photos go in the Gallery; PDFs become books with the 3D reader.">
        {bulk && <BulkPublishForm files={bulk} onCancel={() => setBulk(null)}
          onDone={failedIds => { setBulk(null); setSel(new Set(failedIds)); reload(); refreshStatus(); }} />}
      </StudioDialog>
    </section>
  );
}
