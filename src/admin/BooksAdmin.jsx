import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { urls } from '../../shared/registry.js';
import { api, useAdmin, useStudio, PanelHeader, StatusBadge, EmptyRow, UploadField, StudioDialog } from './lib.jsx';
import { slugify } from '../lib/format.js';
import { IconPen, IconTrash } from './icons.jsx';

const EMPTY = { title: '', slug: '', subtitle: '', category: '', pages: '', status: 'published', sortOrder: 0, buyUrl: '', synopsis: '', chapters: '', points: '', cover: '', pdfUrl: '' };

function BookForm({ book, onDone, onCancel }) {
  const { toast, refreshStatus } = useStudio();
  const [f, setF] = useState(book ? { ...EMPTY, ...book, chapters: book.chapters.join('\n'), points: book.points.join('\n') } : EMPTY);
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setF(p => ({ ...p, [k]: v, ...(k === 'title' && !book ? { slug: slugify(v) } : {}) }));
  const bind = k => ({ name: k, value: f[k], onChange: e => set(k, e.target.value) });
  const save = async e => {
    e.preventDefault();
    if (!f.title.trim()) { toast('The book needs a title.', 'error'); return; }
    const payload = Object.fromEntries(Object.keys(EMPTY).map(k => [k, typeof f[k] === 'string' ? f[k].trim() : f[k]]));
    payload.sortOrder = Number(f.sortOrder) || 0;
    if (book) payload.id = book.id;
    setBusy(true);
    try { await api('/api/books', { method: 'POST', body: payload }); toast('Book saved.'); refreshStatus(); onDone(); }
    catch (err) { toast(err.message, 'error'); }
    finally { setBusy(false); }
  };
  return (
    <form id="bookForm" className="studio-form" onSubmit={save} noValidate>
      <div className="studio-grid-2">
        <div className="form-group"><label className="form-label" htmlFor="bookTitle">Title</label><input className="admin-input" id="bookTitle" {...bind('title')} required autoFocus /></div>
        <div className="form-group"><label className="form-label" htmlFor="bookSlug">Web address (slug)</label><input className="admin-input" id="bookSlug" {...bind('slug')} placeholder="made from the title" /></div>
        <div className="form-group"><label className="form-label" htmlFor="bookSubtitle">Subtitle</label><input className="admin-input" id="bookSubtitle" {...bind('subtitle')} /></div>
        <div className="form-group"><label className="form-label" htmlFor="bookCategory">Category / genre</label><input className="admin-input" id="bookCategory" {...bind('category')} /></div>
        <div className="form-group"><label className="form-label" htmlFor="bookPages">Pages</label><input className="admin-input" id="bookPages" {...bind('pages')} /></div>
        <div className="form-group"><label className="form-label" htmlFor="bookStatus">Status</label>
          <select className="admin-input" id="bookStatus" {...bind('status')}><option value="published">Published</option><option value="scheduled">Upcoming</option><option value="draft">Draft (hidden)</option></select></div>
        <div className="form-group"><label className="form-label" htmlFor="bookSort">Display order</label><input className="admin-input" id="bookSort" type="number" {...bind('sortOrder')} /></div>
        <div className="form-group"><label className="form-label" htmlFor="bookBuy">Buy link</label><input className="admin-input" id="bookBuy" {...bind('buyUrl')} placeholder="https://…" /></div>
      </div>
      <div className="form-group"><label className="form-label" htmlFor="bookSynopsis">Synopsis</label><textarea className="admin-input" id="bookSynopsis" {...bind('synopsis')} /></div>
      <div className="studio-grid-2">
        <div className="form-group"><label className="form-label" htmlFor="bookChapters">Chapters (one per line)</label><textarea className="admin-input" id="bookChapters" {...bind('chapters')} /></div>
        <div className="form-group"><label className="form-label" htmlFor="bookPoints">Key points (one per line)</label><textarea className="admin-input" id="bookPoints" {...bind('points')} /></div>
      </div>
      <div className="form-group"><label className="form-label" htmlFor="bookCover">Cover image</label>
        <UploadField id="bookCover" name="cover" value={f.cover} onChange={v => set('cover', v)} placeholder="/media/… or /assets/…" meta={{ category: 'Book cover' }} /></div>
      <div className="form-group"><label className="form-label" htmlFor="bookPdf">Book PDF for the online reader</label>
        <UploadField id="bookPdf" name="pdfUrl" value={f.pdfUrl} onChange={v => set('pdfUrl', v)} placeholder="/media/….pdf" accept="application/pdf" label="Upload PDF"
          meta={{ title: f.title || 'Book', category: 'Book' }}
          onUploaded={m => setF(p => ({ ...p, cover: p.cover || m.coverUrl || '', pages: p.pages || (m.pages ? String(m.pages) : '') }))} /></div>
      <div className="studio-actions">
        <button type="button" className="btn-action-secondary" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn-action-primary" id="bookSaveBtn" disabled={busy}>{busy ? 'Saving…' : 'Save book'}</button>
      </div>
    </form>
  );
}

export default function BooksAdmin() {
  const { toast, refreshStatus } = useStudio();
  const { data, error, loading, reload } = useAdmin('/api/books?all=1');
  const [editing, setEditing] = useState(null); // null closed, {} new, book edit
  const [params, setParams] = useSearchParams();
  // /admin/books?new=1 (from the studio's New menu) opens the add-book form
  useEffect(() => { if (params.get('new')) { setEditing({}); setParams({}, { replace: true }); } }, [params, setParams]);
  const books = data?.books || [];
  const remove = async b => {
    if (!confirm(`Delete the book “${b.title}”?`)) return;
    try { await api('/api/books?id=' + encodeURIComponent(b.id), { method: 'DELETE' }); toast('Book deleted.'); reload(); refreshStatus(); }
    catch (err) { toast(err.message, 'error'); }
  };
  return (
    <section className="cms-tab-panel" id="panel-books">
      <PanelHeader title="Books" lead="Books appear on the Books page, the home carousel and in the page-flip reader. Upload a PDF to make a book readable online.">
        <button type="button" className="btn-action-primary" id="newBookBtn" onClick={() => setEditing({})}>+ Add Book</button>
      </PanelHeader>
      <div className="cms-card">
        <div className="table-responsive">
          <table className="cms-table">
            <thead><tr><th>Book</th><th>Reader</th><th>Status</th><th>Order</th><th className="ta-right">Actions</th></tr></thead>
            <tbody id="booksTableBody">
              {loading && <EmptyRow cols={5}>Loading…</EmptyRow>}
              {error && <EmptyRow cols={5}>{error.message}</EmptyRow>}
              {data && !books.length && <EmptyRow cols={5}>No books yet. Press “Add Book”, or use Bulk Upload.</EmptyRow>}
              {books.map(b => (
                <tr key={b.id}>
                  <td><div className="studio-book-cell">
                    {b.cover && <img src={b.cover} alt="" className="studio-book-thumb" />}
                    <div><div className="table-item-title">{b.title}</div><div className="table-item-slug">{b.subtitle || b.category || '/' + b.slug}</div></div>
                  </div></td>
                  <td><a href={urls.reader(b.slug)} target="_blank" rel="noopener">{b.pdfUrl ? 'Open PDF in reader' : 'Preview pages'}</a></td>
                  <td><StatusBadge status={b.status} /></td>
                  <td>{b.sortOrder}</td>
                  <td><div className="table-actions ta-end">
                    <button type="button" className="btn-tbl-action edit" aria-label={`Edit ${b.title}`} onClick={() => setEditing(b)}><IconPen size={16} /></button>
                    <button type="button" className="btn-tbl-action delete" aria-label={`Delete ${b.title}`} onClick={() => remove(b)}><IconTrash size={16} /></button>
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <StudioDialog id="bookDialog" open={Boolean(editing)} onClose={() => setEditing(null)} title={editing?.id ? 'Edit book' : 'Add book'}>
        <BookForm book={editing?.id ? editing : null} onCancel={() => setEditing(null)} onDone={() => { setEditing(null); reload(); }} />
      </StudioDialog>
    </section>
  );
}
