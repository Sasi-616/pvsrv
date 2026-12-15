import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { urls } from '../../shared/registry.js';
import { api, useAdmin, useStudio, PanelHeader, StatusBadge, UploadField, StudioDialog, Empty, MiniStat } from './lib.jsx';
import { slugify } from '../lib/format.js';
import { BookCover } from '../components/Covers.jsx';
import { IconPen, IconTrash, IconPlus, IconBook, IconExternal, IconFile, IconEye } from './icons.jsx';

const EMPTY = { title: '', slug: '', subtitle: '', category: '', pages: '', status: 'published', sortOrder: 0, buyUrl: '', synopsis: '', chapters: '', points: '', cover: '', pdfUrl: '' };
const lines = s => String(s || '').split('\n').map(x => x.trim()).filter(Boolean);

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
  const chapters = lines(f.chapters);
  const points = lines(f.points);
  return (
    <form id="bookForm" className="sp-dialog-form" onSubmit={save} noValidate>
      <div className="sp-dialog-body sp-book-form">
        <div className="sp-book-form-main">
          <fieldset className="sp-fieldset">
            <legend>Basics</legend>
            <div className="sp-field"><label className="form-label" htmlFor="bookTitle">Title</label><input className="admin-input sp-input-lg" id="bookTitle" {...bind('title')} required autoFocus placeholder="e.g. People Before Process" /></div>
            <div className="sp-field"><label className="form-label" htmlFor="bookSubtitle">Subtitle</label><input className="admin-input" id="bookSubtitle" {...bind('subtitle')} placeholder="Shown under the title" /></div>
            <div className="sp-grid-2">
              <div className="sp-field"><label className="form-label" htmlFor="bookCategory">Category / genre</label><input className="admin-input" id="bookCategory" {...bind('category')} placeholder="HR Strategy" /></div>
              <div className="sp-field"><label className="form-label" htmlFor="bookPages">Pages</label><input className="admin-input" id="bookPages" {...bind('pages')} placeholder="248" /></div>
              <div className="sp-field"><label className="form-label" htmlFor="bookStatus">Status</label>
                <select className="admin-input" id="bookStatus" {...bind('status')}><option value="published">Published</option><option value="scheduled">Upcoming</option><option value="draft">Draft (hidden)</option></select></div>
              <div className="sp-field"><label className="form-label" htmlFor="bookSort">Display order</label><input className="admin-input" id="bookSort" type="number" {...bind('sortOrder')} /><p className="sp-help">Lower numbers come first.</p></div>
              <div className="sp-field"><label className="form-label" htmlFor="bookSlug">Web address</label><input className="admin-input" id="bookSlug" {...bind('slug')} placeholder="made from the title" /><p className="sp-help">/books/{f.slug || slugify(f.title) || '…'}</p></div>
              <div className="sp-field"><label className="form-label" htmlFor="bookBuy">Buy link</label><input className="admin-input" id="bookBuy" {...bind('buyUrl')} placeholder="https://…" /><p className="sp-help">Empty: visitors are sent to the contact form.</p></div>
            </div>
          </fieldset>
          <fieldset className="sp-fieldset">
            <legend>About the book</legend>
            <div className="sp-field">
              <div className="sp-label-row"><label className="form-label" htmlFor="bookSynopsis">Synopsis</label><span className="sp-counter">{f.synopsis.length} characters</span></div>
              <textarea className="admin-input" id="bookSynopsis" {...bind('synopsis')} placeholder="Two or three sentences about the book." />
            </div>
            <div className="sp-grid-2">
              <div className="sp-field">
                <div className="sp-label-row"><label className="form-label" htmlFor="bookChapters">Chapters</label><span className="sp-counter">{chapters.length}</span></div>
                <textarea className="admin-input sp-tall" id="bookChapters" {...bind('chapters')} placeholder={'One per line\nChapter 1: …'} />
              </div>
              <div className="sp-field">
                <div className="sp-label-row"><label className="form-label" htmlFor="bookPoints">Key points</label><span className="sp-counter">{points.length}</span></div>
                <textarea className="admin-input sp-tall" id="bookPoints" {...bind('points')} placeholder={'One per line\nThe first three show on the card'} />
              </div>
            </div>
          </fieldset>
        </div>
        <aside className="sp-book-form-side">
          <div className="sp-book-preview">
            <BookCover book={{ title: f.title || 'Book title', subtitle: f.subtitle, slug: f.slug || f.title, cover: f.cover }} eager />
          </div>
          <p className="sp-help ta-center">{f.cover ? 'Uploaded cover' : 'Designed cover, used until you upload one'}</p>
          <div className="sp-field"><label className="form-label" htmlFor="bookCover">Cover image</label>
            <UploadField id="bookCover" name="cover" value={f.cover} onChange={v => set('cover', v)} placeholder="/media/…" meta={{ category: 'Book cover' }} /></div>
          <div className="sp-field"><label className="form-label" htmlFor="bookPdf">Book PDF for the online reader</label>
            <UploadField id="bookPdf" name="pdfUrl" value={f.pdfUrl} onChange={v => set('pdfUrl', v)} placeholder="/media/….pdf" accept="application/pdf" label="Upload PDF"
              meta={{ title: f.title || 'Book', category: 'Book' }}
              onUploaded={m => setF(p => ({ ...p, cover: p.cover || m.coverUrl || '', pages: p.pages || (m.pages ? String(m.pages) : '') }))} />
            <p className="sp-help">{f.pdfUrl ? '✓ The reader shows this PDF page by page.' : 'Without a PDF the reader shows the preview pages.'}</p>
          </div>
        </aside>
      </div>
      <footer className="sp-dialog-foot">
        <span className="sp-help sp-hide-sm">Changes appear on the website as soon as you save.</span>
        <button type="button" className="sp-btn sp-btn-ghost" onClick={onCancel}>Cancel</button>
        <button type="submit" className="sp-btn sp-btn-primary" id="bookSaveBtn" disabled={busy}>{busy ? 'Saving…' : book ? 'Save changes' : 'Add book'}</button>
      </footer>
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
  const books = useMemo(() => [...(data?.books || [])].sort((a, b) => (a.sortOrder - b.sortOrder) || a.title.localeCompare(b.title)), [data]);
  const remove = async b => {
    if (!confirm(`Delete the book “${b.title}”?`)) return;
    try { await api('/api/books?id=' + encodeURIComponent(b.id), { method: 'DELETE' }); toast('Book deleted.'); reload(); refreshStatus(); }
    catch (err) { toast(err.message, 'error'); }
  };
  const count = s => books.filter(b => b.status === s).length;

  return (
    <section className="cms-tab-panel" id="panel-books">
      <PanelHeader title="Books" lead="Books appear on the Books page, the home carousel and in the page-flip reader. Upload a PDF to make a book readable online.">
        <button type="button" className="sp-btn sp-btn-primary" id="newBookBtn" onClick={() => setEditing({})}><IconPlus size={16} /><span>Add book</span></button>
      </PanelHeader>

      {books.length > 0 && (
        <div className="sp-minis">
          <MiniStat label="Books" value={books.length} />
          <MiniStat label="Published" value={count('published')} tone="ok" />
          <MiniStat label="Upcoming" value={count('scheduled')} />
          <MiniStat label="With a PDF" value={books.filter(b => b.pdfUrl).length} note="readable page by page" />
        </div>
      )}

      <div className="sp-book-grid" id="booksTableBody">
        {loading && <div className="sp-card span-all"><Empty>Loading books…</Empty></div>}
        {error && <div className="sp-card span-all"><Empty title="Could not load books">{error.message}</Empty></div>}
        {data && !books.length && (
          <div className="sp-card span-all">
            <Empty icon={IconBook} title="No books yet" action={<button type="button" className="sp-btn sp-btn-primary" onClick={() => setEditing({})}><IconPlus size={16} /><span>Add the first book</span></button>}>
              Add a book here, or many at once with Bulk upload.
            </Empty>
          </div>
        )}
        {books.map((b, i) => (
          <article className="sp-book-card" key={b.id}>
            <button type="button" className="sp-book-cover" onClick={() => setEditing(b)} aria-label={`Edit ${b.title}`}>
              <BookCover book={b} />
              <span className="sp-book-order" title={`Position ${i + 1} on the website (display order ${b.sortOrder})`}>{i + 1}</span>
            </button>
            <div className="sp-book-info">
              <div className="sp-book-badges"><StatusBadge status={b.status} label={b.status === 'scheduled' ? 'Upcoming' : undefined} />{b.category && <span className="sp-chip">{b.category}</span>}</div>
              <h3 className="sp-book-title">{b.title}</h3>
              {b.subtitle && <p className="sp-book-sub">{b.subtitle}</p>}
              <dl className="sp-book-facts">
                <div><dt>Reader</dt><dd>{b.pdfUrl ? <><IconFile size={13} /> PDF</> : 'Preview'}</dd></div>
                <div><dt>Pages</dt><dd>{String(b.pages || '').replace(/\s*pages?$/i, '') || '—'}</dd></div>
                <div><dt>Chapters</dt><dd>{b.chapters.length || '—'}</dd></div>
              </dl>
              <div className="sp-book-actions">
                <button type="button" className="sp-btn sp-btn-soft sp-btn-sm" onClick={() => setEditing(b)}><IconPen size={14} /><span>Edit</span></button>
                <a className="btn-tbl-action" href={urls.reader(b.slug)} target="_blank" rel="noopener" title="Open in the reader" aria-label={`Open ${b.title} in the reader`}><IconEye size={16} /></a>
                <a className="btn-tbl-action" href={urls.book(b.slug)} target="_blank" rel="noopener" title="View book page" aria-label={`View ${b.title} on the website`}><IconExternal size={16} /></a>
                <button type="button" className="btn-tbl-action delete" aria-label={`Delete ${b.title}`} title="Delete" onClick={() => remove(b)}><IconTrash size={16} /></button>
              </div>
            </div>
          </article>
        ))}
        {books.length > 0 && (
          <button type="button" className="sp-book-add" onClick={() => setEditing({})}>
            <span className="sp-empty-icon"><IconPlus size={20} /></span><strong>Add a book</strong><span>Title, cover and PDF</span>
          </button>
        )}
      </div>

      <StudioDialog id="bookDialog" size="wide" open={Boolean(editing)} onClose={() => setEditing(null)}
        title={editing?.id ? `Edit “${editing.title}”` : 'Add a book'} lead="Covers and PDFs are stored in your file storage.">
        <BookForm book={editing?.id ? editing : null} onCancel={() => setEditing(null)} onDone={() => { setEditing(null); reload(); }} />
      </StudioDialog>
    </section>
  );
}

