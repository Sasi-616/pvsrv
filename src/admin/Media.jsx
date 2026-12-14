import { useState } from 'react';
import { api, useAdmin, useStudio, PanelHeader, uploadAny } from './lib.jsx';
import { fmtSize } from '../lib/format.js';
import { IconTrash } from './icons.jsx';

export default function Media() {
  const { toast, refreshStatus } = useStudio();
  const { data, error, loading, reload } = useAdmin('/api/media');
  const [kind, setKind] = useState('all');
  const [progress, setProgress] = useState('');
  const [busy, setBusy] = useState(false);
  const list = (data?.media || []).filter(m => kind === 'all' || m.kind === kind);

  const upload = async e => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = form.elements;
    const file = f.file.files[0];
    if (!file) { toast('Choose a file first.', 'error'); return; }
    setBusy(true);
    try {
      await uploadAny(file, { title: f.title.value.trim(), category: f.category.value.trim(), description: f.description.value.trim() }, setProgress);
      form.reset();
      toast('File uploaded.');
      reload(); refreshStatus();
    } catch (err) { setProgress(''); toast(err.message, 'error'); }
    finally { setBusy(false); }
  };

  const copy = async url => {
    const full = location.origin + url;
    try { await navigator.clipboard.writeText(full); toast('Link copied.'); } catch (err) { prompt('Copy this link:', full); }
  };
  const remove = async m => {
    if (!confirm(`Delete “${m.title}”? Pages that use it will show a broken link.`)) return;
    try { await api('/api/media?id=' + encodeURIComponent(m.id), { method: 'DELETE' }); toast('File deleted.'); reload(); refreshStatus(); }
    catch (err) { toast(err.message, 'error'); }
  };

  return (
    <section className="cms-tab-panel" id="panel-media">
      <PanelHeader title="Images & PDFs" lead="Files are stored in Cloudflare R2. Images up to 10 MB; PDFs up to 95 MB." />
      <div className="cms-card studio-pad studio-gap-bottom">
        <form id="mediaUploadForm" className="studio-form" onSubmit={upload} noValidate>
          <div className="studio-grid-2">
            <div className="form-group"><label className="form-label" htmlFor="mediaFile">File (image or PDF)</label>
              <input type="file" className="admin-input" id="mediaFile" name="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif,application/pdf" required /></div>
            <div className="form-group"><label className="form-label" htmlFor="mediaTitle">Title</label><input className="admin-input" id="mediaTitle" name="title" placeholder="the file name if left blank" /></div>
            <div className="form-group"><label className="form-label" htmlFor="mediaCategory">Category</label><input className="admin-input" id="mediaCategory" name="category" placeholder="e.g. Book, Brochure, Event photo" /></div>
            <div className="form-group"><label className="form-label" htmlFor="mediaDescription">Description</label><input className="admin-input" id="mediaDescription" name="description" /></div>
          </div>
          <div className="studio-actions ta-between">
            <span className="studio-progress" id="mediaUploadStatus">{progress}</span>
            <button type="submit" className="btn-action-primary" id="mediaUploadBtn" disabled={busy}>{busy ? 'Uploading…' : 'Upload file'}</button>
          </div>
        </form>
      </div>
      <div className="studio-filters">
        <div className="studio-tabs-inline">
          {[['all', 'All'], ['image', 'Images'], ['pdf', 'PDFs']].map(([k, l]) => (
            <button key={k} type="button" className={`btn-action-secondary studio-small-btn${kind === k ? ' active' : ''}`} onClick={() => setKind(k)}>{l}</button>
          ))}
        </div>
      </div>
      <div className="studio-media-grid" id="mediaGrid">
        {loading && <div className="studio-empty span-all">Loading…</div>}
        {error && <div className="studio-empty span-all">{error.message}</div>}
        {data && !list.length && <div className="studio-empty span-all">No files uploaded yet.</div>}
        {list.map(m => (
          <div className="studio-media-card" key={m.id}>
            <div className="studio-media-thumb">
              {m.kind === 'image' ? <img src={m.url} alt={m.title} loading="lazy" />
                : m.coverUrl ? <img src={m.coverUrl} alt={m.title} loading="lazy" /> : <span className="studio-pdf-tag">PDF</span>}
            </div>
            <div className="studio-media-body">
              <strong>{m.title}</strong>
              <span className="studio-hint">{m.kind.toUpperCase()} · {fmtSize(m.size || 0)}{m.pages ? ` · ${m.pages} pages` : ''}{m.category ? ` · ${m.category}` : ''}</span>
              <div className="studio-media-actions">
                <button type="button" className="btn-action-secondary studio-small-btn" onClick={() => copy(m.url)}>Copy link</button>
                <a className="btn-action-secondary studio-small-btn" href={m.url} target="_blank" rel="noopener">Open</a>
                <button type="button" className="btn-tbl-action delete" data-delete-media={m.id} aria-label={`Delete ${m.title}`} onClick={() => remove(m)}><IconTrash size={16} /></button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
