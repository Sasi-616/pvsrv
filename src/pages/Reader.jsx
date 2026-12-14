import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { urls } from '../../shared/registry.js';
import { useApi, usePageMeta } from '../lib/hooks.js';
import { buildPages, pdfToPages, playPageTurn } from '../lib/flipbook.js';
import '../styles/flipbook.css';

const FLIP_MS = 650;

function Badge({ back }) {
  return <span className={`fb-cover-badge${back ? ' is-back' : ''}`}>{back ? 'Back Cover' : 'Front Cover'}</span>;
}

/** One page of the open book. */
function Page({ page, idx, total, book }) {
  if (!page) return <div className="fb-page-content" />;
  if (page.image) {
    const kind = idx === 0 ? 'fb-cover-page' : idx === total - 1 ? 'fb-backcover-page' : 'fb-interior-page';
    return (
      <div className={`fb-pdf-page ${kind}`}>
        {idx === 0 && <Badge />}
        {idx === total - 1 && idx > 0 && <Badge back />}
        {idx > 0 && idx < total - 1 && <span className={`fb-pdf-num ${idx % 2 ? 'is-left' : 'is-right'}`}>Page {idx + 1}</span>}
        <img src={page.image} alt={idx === 0 ? 'Front Cover' : `Page ${idx + 1}`} />
      </div>
    );
  }
  if (page.type === 'cover') {
    if (page.coverImg) {
      return (
        <div className="fb-page-cover fb-custom-cover">
          <Badge />
          <img src={page.coverImg} alt={page.title} className="fb-cover-img" />
          <div className="fb-cover-hint">Click Right Corner to Flip • 3D Interactive</div>
        </div>
      );
    }
    return (
      <div className="fb-page-cover fb-plain-cover">
        <Badge />
        <img src="/assets/logo.png" alt="" className="fb-cover-emblem" />
        <h1 className="fb-cover-title">{page.title}</h1>
        <p className="fb-cover-subtitle">{page.subtitle}</p>
        <div className="fb-cover-rule" />
        <div className="fb-cover-author">{page.author}</div>
        <div className="fb-cover-hint-plain">Digital Edition • Click Corner to Open</div>
      </div>
    );
  }
  if (page.type === 'back-cover') {
    return (
      <div className="fb-page-content fb-back-cover">
        <div className="fb-page-running-head"><span>About the Author</span><span>PVS Ravindra Varma</span></div>
        <div className="fb-page-body fb-back-body">
          <img src="/assets/ravindravarma.jpeg" alt="Author" className="fb-author-photo" />
          <h2>{page.title}</h2>
          <div dangerouslySetInnerHTML={{ __html: page.content || '' }} />
        </div>
        <div className="fb-page-footer"><span>PVS Varma Books</span><span>Back Cover</span></div>
      </div>
    );
  }
  return (
    <div className="fb-page-content">
      <div className="fb-page-running-head"><span>{page.chapter || book.title}</span><span>{book.author}</span></div>
      <div className="fb-page-body">
        <h2>{page.title}</h2>
        <div dangerouslySetInnerHTML={{ __html: page.content || '' }} />
      </div>
      <div className="fb-page-footer"><span>{book.title}</span><span>Page {idx + 1}</span></div>
    </div>
  );
}

const InsideCover = () => (
  <div className="fb-page-content fb-inside-cover">
    <img src="/assets/logo.png" alt="" /><span>Inside Front Cover</span>
  </div>
);

export default function Reader() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { data, error } = useApi('/api/books');
  const books = data?.books || [];
  const meta = books.find(b => b.slug === slug) || (!slug ? books[0] : null);

  const [book, setBook] = useState({ title: 'Loading…', author: 'PVS Ravindra Varma' });
  const [pages, setPages] = useState([]);
  const [cur, setCur] = useState(0);       // left page of the open spread (0 = closed cover)
  const [sheet, setSheet] = useState(null); // page being turned
  const [busy, setBusy] = useState(null);   // PDF progress text
  const [zoom, setZoom] = useState(1);
  const [sound, setSound] = useState(true);
  const [strip, setStrip] = useState(false);
  const [notice, setNotice] = useState('');
  const toc = useRef(null);
  const fileInput = useRef(null);
  usePageMeta(meta ? `${meta.title} — 3D Reader` : 'Book Reader', meta?.synopsis);

  // Open the chosen book: its uploaded PDF if it has one, otherwise the preview pages
  useEffect(() => {
    if (!meta) return;
    let live = true;
    setBook({ title: meta.title, author: meta.author });
    setPages(buildPages(meta));
    setCur(0);
    setNotice('');
    if (meta.pdfUrl) {
      setBusy('Preparing the book…');
      pdfToPages(meta.pdfUrl, (n, t) => live && setBusy(`Rendering page ${n} of ${t}…`))
        .then(p => { if (live) { setPages(p); setCur(0); } })
        .catch(e => live && setNotice(e.message))
        .finally(() => live && setBusy(null));
    }
    return () => { live = false; };
  }, [meta]);

  useEffect(() => { document.body.classList.add('reader-body'); return () => document.body.classList.remove('reader-body'); }, []);

  const total = pages.length;
  const canNext = !sheet && cur < total - 2 + (cur === 0 ? 1 : 0) && total > 1;
  const canPrev = !sheet && cur > 0;

  const flip = useCallback(dir => {
    if (sheet) return;
    if (dir === 1 && !(cur < total - 2 + (cur === 0 ? 1 : 0) && total > 1)) return;
    if (dir === -1 && cur <= 0) return;
    const target = dir === 1 ? (cur === 0 ? 1 : cur + 2) : (cur === 1 ? 0 : cur - 2);
    if (sound) playPageTurn();
    setSheet({ dir, target, front: dir === 1 ? (cur === 0 ? 0 : cur + 1) : (target === 0 ? 0 : target + 1), back: dir === 1 ? target : cur, go: false });
    requestAnimationFrame(() => requestAnimationFrame(() => setSheet(s => s && { ...s, go: true })));
    setTimeout(() => { setCur(target); setSheet(null); }, FLIP_MS);
  }, [cur, total, sheet, sound]);

  const jump = idx => {
    if (idx < 0 || idx >= total || sheet) return;
    if (sound) playPageTurn();
    setCur(idx === 0 ? 0 : idx % 2 === 0 ? idx - 1 : idx);
  };

  useEffect(() => {
    const onKey = e => {
      if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
      if (['ArrowRight', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); flip(1); }
      else if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); flip(-1); }
      else if (e.key === 'Home') { e.preventDefault(); jump(0); }
      else if (e.key === 'End') { e.preventDefault(); jump(total - 1); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const openFile = async file => {
    if (!file || file.type !== 'application/pdf') { setNotice('Please choose a PDF document.'); return; }
    setBook({ title: file.name.replace(/\.[^/.]+$/, ''), author: 'Your document' });
    setBusy('Preparing your PDF…');
    setNotice('');
    try {
      const p = await pdfToPages(file, (n, t) => setBusy(`Rendering page ${n} of ${t}…`));
      setPages(p); setCur(0);
      setNotice(`Opened ${p.length} pages. Use the arrow keys or click the page corners to turn pages.`);
    } catch (e) { setNotice(e.message || 'Could not read that PDF.'); }
    finally { setBusy(null); }
  };

  // Base pages: during a turn the page underneath already shows the destination
  const leftIdx = sheet && sheet.dir === -1 ? sheet.target : cur;
  const rightIdx = sheet && sheet.dir === 1 ? sheet.target + 1 : (cur === 0 ? 0 : cur + 1);
  const leftIsInside = leftIdx === 0;
  const indicator = !total ? '' : cur === 0 ? `Cover (Page 1 of ${total})` : cur >= total - 2 ? `Back Cover (Page ${total} of ${total})` : `Spread: Pages ${cur + 1}–${Math.min(cur + 2, total)} of ${total}`;

  if (data && slug && !meta) {
    return (
      <div className="flipbook-viewport fb-missing">
        <h1>Book not found</h1>
        <p>This book may have been moved or is not published yet.</p>
        <Link to="/books" className="fb-btn-action active">Browse all books</Link>
      </div>
    );
  }

  return (
    <div className="flipbook-viewport" id="viewportMain"
      onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); openFile(e.dataTransfer.files?.[0]); }}>
      <header className="fb-top-bar">
        <Link to="/books" className="fb-brand" title="Return to Books">
          <span aria-hidden="true">←</span>
          <img src="/assets/logo.png" alt="PVS Ravindra Varma" />
          <div className="fb-book-meta">
            <span className="fb-book-title" id="topBookTitle">{book.title}</span>
            <span className="fb-book-author">By {book.author} • 3D Interactive Edition</span>
          </div>
        </Link>
        <div className="fb-top-actions">
          {books.length > 0 && (
            <select id="bookSelector" className="fb-btn-action fb-select" value={meta?.slug || ''} aria-label="Choose a book"
              onChange={e => navigate(urls.reader(e.target.value))}>
              {books.map(b => <option key={b.id} value={b.slug}>Book: {b.title}</option>)}
            </select>
          )}
          <button type="button" className="fb-btn-action" onClick={() => jump(0)}>Cover</button>
          <button type="button" className="fb-btn-action" onClick={() => jump(1)}>Spreads</button>
          <button type="button" className="fb-btn-action" onClick={() => jump(total - 1)}>Back</button>
          <button type="button" className={`fb-btn-action${strip ? ' active' : ''}`} onClick={() => setStrip(s => !s)}>Pages</button>
          <button type="button" className="fb-btn-action active" id="btnUploadPDF" onClick={() => fileInput.current.click()}>Upload PDF</button>
          <input ref={fileInput} type="file" accept="application/pdf" hidden onChange={e => { openFile(e.target.files[0]); e.target.value = ''; }} />
          <button type="button" className="fb-btn-action" onClick={() => toc.current.showModal()}>Chapters</button>
          <button type="button" className={`fb-btn-action${sound ? ' active' : ''}`} onClick={() => setSound(s => !s)}>{sound ? 'Sound On' : 'Sound Off'}</button>
          <button type="button" className="fb-btn-action" aria-label="Toggle fullscreen"
            onClick={() => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {}))}>⛶</button>
        </div>
      </header>

      {notice && <div className="fb-notice" role="status">{notice}<button type="button" onClick={() => setNotice('')} aria-label="Dismiss">✕</button></div>}
      {error && <div className="fb-notice" role="alert">{error.message}</div>}

      <main className="fb-stage-wrapper" id="flipbookStage">
        <div className="fb-book-spread" id="fbSpreadBox" style={{ transform: `scale(${zoom})` }}>
          <div className="fb-spine-shadow" />
          <div className="fb-page-static left-base" onClick={() => flip(-1)}>
            {leftIsInside ? <InsideCover /> : <Page page={pages[leftIdx]} idx={leftIdx} total={total} book={book} />}
          </div>
          <div className="fb-page-static right-base" onClick={() => flip(1)}>
            {rightIdx < total ? <Page page={pages[rightIdx]} idx={rightIdx} total={total} book={book} />
              : <div className="fb-page-content fb-end-page"><p>End of Publication Preview</p></div>}
            <div className="fb-corner-curl" title="Click to turn page" />
          </div>
          {sheet && (
            <div className="fb-sheet-layer" style={{
              display: 'block',
              transition: sheet.go ? `transform ${FLIP_MS}ms cubic-bezier(0.25, 1, 0.5, 1)` : 'none',
              transform: `rotateY(${(sheet.dir === 1) === sheet.go ? -180 : 0}deg)`
            }}>
              <div className="fb-sheet-face front-face"><Page page={pages[sheet.front]} idx={sheet.front} total={total} book={book} /></div>
              <div className="fb-sheet-face back-face">{sheet.back < total ? <Page page={pages[sheet.back]} idx={sheet.back} total={total} book={book} /> : <div className="fb-page-content" />}</div>
              <div className="fb-turn-shadow" style={{ opacity: 1 }} />
            </div>
          )}
        </div>
        <button type="button" className="fb-nav-arrow prev" aria-label="Previous Page" disabled={!canPrev} onClick={() => flip(-1)}>‹</button>
        <button type="button" className="fb-nav-arrow next" aria-label="Next Page" disabled={!canNext} onClick={() => flip(1)}>›</button>
      </main>

      {strip && (
        <div className="fb-filmstrip-drawer">
          <div className="fb-filmstrip-head"><span>Pages</span><button type="button" onClick={() => setStrip(false)} aria-label="Close">✕</button></div>
          <div className="fb-filmstrip-scroll">
            {pages.map((p, i) => {
              const active = (cur === 0 && i === 0) || (cur > 0 && (i === cur || i === cur + 1));
              const thumb = p.image || (i === 0 && p.coverImg);
              return (
                <button type="button" key={i} className={`fb-filmstrip-item${active ? ' active' : ''}`} onClick={() => jump(i)}>
                  <div className="fb-thumb">{thumb ? <img src={thumb} alt="" /> : <span>{(p.title || 'Page').slice(0, 15)}</span>}</div>
                  <div className="fb-thumb-label">{i === 0 ? 'Cover' : i === total - 1 ? 'Back Cover' : `P. ${i + 1}`}</div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <footer className="fb-dock">
        <div className="fb-dock-left">
          <button type="button" className="fb-dock-btn" id="dockBtnPrev" aria-label="Previous page" disabled={!canPrev} onClick={() => flip(-1)}>‹</button>
          <button type="button" className="fb-dock-btn" id="dockBtnNext" aria-label="Next page" disabled={!canNext} onClick={() => flip(1)}>›</button>
        </div>
        <div className="fb-page-slider-wrap">
          <input type="range" className="fb-slider" id="fbPageSlider" min={0} max={Math.max(0, total - 1)} value={cur} aria-label="Page"
            onChange={e => jump(parseInt(e.target.value, 10))} />
          <span className="fb-page-indicator" id="fbPageIndicator">{indicator}</span>
        </div>
        <div className="fb-dock-right">
          <button type="button" className="fb-dock-btn" aria-label="Zoom out" onClick={() => setZoom(z => Math.max(0.8, +(z - 0.1).toFixed(1)))}>−</button>
          <button type="button" className="fb-dock-btn" aria-label="Zoom in" onClick={() => setZoom(z => Math.min(1.4, +(z + 0.1).toFixed(1)))}>+</button>
        </div>
      </footer>

      <dialog className="fb-modal-dialog" ref={toc} onClick={e => { if (e.target === toc.current) toc.current.close(); }}>
        <div className="fb-modal-box">
          <div className="fb-modal-head"><h3>Table of Contents</h3><button type="button" onClick={() => toc.current.close()} aria-label="Close">✕</button></div>
          <p className="fb-modal-note">Click any chapter to turn straight to it:</p>
          <ul className="fb-toc-list">
            {pages.map((p, i) => (p.title || p.chapter) && (
              <li key={i} className="fb-toc-item" onClick={() => { toc.current.close(); jump(i); }}>
                <span>{p.chapter && <strong>{p.chapter}: </strong>}{p.title || 'Chapter'}</span><span className="fb-toc-page">Page {i + 1}</span>
              </li>
            ))}
            {!pages.some(p => p.title || p.chapter) && <li className="fb-toc-item">This document has no chapter list. Use the Pages strip instead.</li>}
          </ul>
        </div>
      </dialog>

      {busy && (
        <div className="fb-loading-overlay" role="status">
          <div className="fb-spinner" />
          <h3>Opening the book in 3D…</h3>
          <p>{busy}</p>
        </div>
      )}
    </div>
  );
}
