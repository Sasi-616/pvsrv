import { useEffect, useMemo, useRef, useState } from 'react';
import { api, useAdmin, useStudio, PanelHeader, uploadAny, Tabs, SearchBox, Empty, MiniStat, relTime } from './lib.jsx';
import { fmtSize } from '../lib/format.js';
import { IconTrash, IconUpload, IconCopy, IconCheck, IconExternal, IconImage, IconFile, IconClose } from './icons.jsx';

const ACCEPT = 'image/jpeg,image/png,image/webp,image/gif,image/avif,application/pdf';

export default function Media() {
  const { toast, refreshStatus } = useStudio();
  const { data, error, loading, reload } = useAdmin('/api/media');
  const [kind, setKind] = useState('all');
  const [q, setQ] = useState('');
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [meta, setMeta] = useState({ title: '', category: '', description: '' });
  const [progress, setProgress] = useState('');
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const [copied, setCopied] = useState(null);
  const input = useRef(null);
  const media = data?.media || [];
  const list = useMemo(() => media.filter(m => (kind === 'all' || m.kind === kind) &&
    (!q || `${m.title} ${m.category || ''} ${m.description || ''}`.toLowerCase().includes(q.toLowerCase()))), [media, kind, q]);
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
      toast('File uploaded.');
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
            { id: 'pdf', label: 'PDFs', count: media.filter(m => m.kind === 'pdf').length }
          ]} />
          <div className="sp-toolbar-right"><SearchBox value={q} onChange={setQ} placeholder="Search files…" label="Search files" /></div>
        </div>
        <div className="studio-media-grid sp-media-grid" id="mediaGrid">
          {loading && <div className="span-all"><Empty>Loading files…</Empty></div>}
          {error && <div className="span-all"><Empty title="Could not load files">{error.message}</Empty></div>}
          {data && !list.length && (
            <div className="span-all">
              <Empty icon={IconImage} title={media.length ? 'No files match' : 'No files yet'}>{media.length ? 'Try another search or file type.' : 'Upload images for posts and covers, and PDFs for the book reader.'}</Empty>
            </div>
          )}
          {list.map(m => (
            <div className="studio-media-card sp-media-card" key={m.id}>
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
    </section>
  );
}
