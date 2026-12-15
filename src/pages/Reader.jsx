import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { urls } from '../../shared/registry.js';
import { useApi, usePageMeta } from '../lib/hooks.js';
import { buildPages, pdfToPages, playPageTurn } from '../lib/flipbook.js';
import '../styles/flipbook.css';

const FLIP_MS = 650;
// One page at a time on phones and on portrait tablets, where a two-page spread is too small to read.
const SINGLE_QUERY = '(max-width: 768px), (orientation: portrait) and (max-width: 1100px)';

const ico = (d, size = 18) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>
);
const I = {
  back: ico(<><line x1="19" y1="12" x2="5" y2="12" /><polyline points="12 19 5 12 12 5" /></>),
  list: ico(<><line x1="9" y1="6" x2="20" y2="6" /><line x1="9" y1="12" x2="20" y2="12" /><line x1="9" y1="18" x2="20" y2="18" /><circle cx="4.5" cy="6" r="1" /><circle cx="4.5" cy="12" r="1" /><circle cx="4.5" cy="18" r="1" /></>),
  grid: ico(<><rect x="3" y="3" width="7" height="9" rx="1.5" /><rect x="14" y="3" width="7" height="9" rx="1.5" /><rect x="3" y="15" width="7" height="6" rx="1.5" /><rect x="14" y="15" width="7" height="6" rx="1.5" /></>),
  soundOn: ico(<><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" /><path d="M15.5 8.5a5 5 0 0 1 0 7" /><path d="M19 5a10 10 0 0 1 0 14" /></>),
  soundOff: ico(<><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" /><line x1="22" y1="9" x2="16" y2="15" /><line x1="16" y1="9" x2="22" y2="15" /></>),
  full: ico(<><polyline points="15 3 21 3 21 9" /><polyline points="9 21 3 21 3 15" /><line x1="21" y1="3" x2="14" y2="10" /><line x1="3" y1="21" x2="10" y2="14" /></>),
  upload: ico(<><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><polyline points="14 3 14 8 19 8" /><line x1="12" y1="17" x2="12" y2="11" /><polyline points="9 13.5 12 10.5 15 13.5" /></>),
  prev: ico(<polyline points="15 18 9 12 15 6" />, 20),
  next: ico(<polyline points="9 18 15 12 9 6" />, 20),
  first: ico(<><polyline points="17 18 11 12 17 6" /><line x1="7" y1="6" x2="7" y2="18" /></>, 18),
  last: ico(<><polyline points="7 18 13 12 7 6" /><line x1="17" y1="6" x2="17" y2="18" /></>, 18),
  close: ico(<><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></>)
};

function useSingle() {
  const [single, setSingle] = useState(() => typeof window !== 'undefined' && window.matchMedia(SINGLE_QUERY).matches);
  useEffect(() => {
    const mq = window.matchMedia(SINGLE_QUERY);
    const on = () => setSingle(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return single;
}

/** One page of the open book. */
function Page({ page, idx, total, book }) {
  if (!page) return <div className="fb-page-content fb-blank" />;
  if (page.image) {
    const kind = idx === 0 ? 'fb-cover-page' : idx === total - 1 ? 'fb-backcover-page' : 'fb-interior-page';
    return (
      <div className={`fb-pdf-page ${kind}`}>
        <img src={page.image} alt={idx === 0 ? 'Front Cover' : `Page ${idx + 1}`} />
        {idx > 0 && idx < total - 1 && <span className="fb-pdf-num">{idx + 1}</span>}
      </div>
    );
  }
  if (page.type === 'cover') {
    if (page.coverImg) {
      return (
        <div className="fb-page-cover fb-custom-cover">
          <img src={page.coverImg} alt={page.title} className="fb-cover-img" />
        </div>
      );
    }
    return (
      <div className="fb-page-cover fb-plain-cover">
        <span className="fb-cover-kicker">{page.author}</span>
        <div className="fb-cover-main">
          <h1 className="fb-cover-title">{page.title}</h1>
          <div className="fb-cover-rule" />
          {page.subtitle && <p className="fb-cover-subtitle">{page.subtitle}</p>}
        </div>
        <img src="/assets/logo.png" alt="" className="fb-cover-emblem" />
      </div>
    );
  }
  if (page.type === 'back-cover') {
    return (
      <div className="fb-page-content fb-back-cover">
        <div className="fb-back-body">
          <img src="/assets/ravindravarma.jpeg" alt="PVS Ravindra Varma" className="fb-author-photo" />
          <span className="fb-back-kicker">About the Author</span>
          <h2>{page.title}</h2>
          <div className="fb-back-text" dangerouslySetInnerHTML={{ __html: page.content || '' }} />
        </div>
      </div>
    );
  }
  return (
    <div className="fb-page-content">
      <div className="fb-page-running-head"><span>{page.chapter || book.title}</span></div>
      <div className="fb-page-body">
        <h2>{page.title}</h2>
        <div dangerouslySetInnerHTML={{ __html: page.content || '' }} />
      </div>
      <div className="fb-page-footer"><span>{book.title}</span><span>{idx + 1}</span></div>
    </div>
  );
}

const InsideCover = () => (
  <div className="fb-page-content fb-inside-cover">
    <img src="/assets/logo.png" alt="" />
  </div>
);

export default function Reader() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { data, error } = useApi('/api/books');
  const books = data?.books || [];
  const meta = books.find(b => b.slug === slug) || (!slug ? books[0] : null);
  const single = useSingle();

  const [book, setBook] = useState({ title: 'Loading…', author: 'PVS Ravindra Varma' });
  const [pages, setPages] = useState([]);
  const [cur, setCur] = useState(0);       // spread: left page of the open spread (0 = closed cover); single: the page shown
  const [sheet, setSheet] = useState(null); // page being turned (spread mode)
  const [slide, setSlide] = useState(null); // 'next' | 'prev' animation (single mode)
  const [busy, setBusy] = useState(null);   // PDF progress text
  const [zoom, setZoom] = useState(1);
  const [sound, setSound] = useState(true);
  const [strip, setStrip] = useState(false);
  const [notice, setNotice] = useState('');
  const toc = useRef(null);
  const fileInput = useRef(null);
  const touch = useRef(null);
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

  // Switching between one-page and two-page layouts keeps the reader on the same page
  const firstRun = useRef(true);
  useEffect(() => {
    if (firstRun.current) { firstRun.current = false; return; }
    setSheet(null);
    setCur(c => (single ? c : c === 0 ? 0 : c % 2 ? c : c - 1));
  }, [single]);

  useEffect(() => { document.body.classList.add('reader-body'); return () => document.body.classList.remove('reader-body'); }, []);

  const total = pages.length;
  const spreadCanNext = cur < total - 2 + (cur === 0 ? 1 : 0) && total > 1;
  const canNext = single ? cur < total - 1 : !sheet && spreadCanNext;
  const canPrev = single ? cur > 0 : !sheet && cur > 0;

  const flip = useCallback(dir => {
    if (single) {
      const target = cur + dir;
      if (target < 0 || target >= total) return;
      if (sound) playPageTurn();
      setSlide(dir === 1 ? 'next' : 'prev');
      setCur(target);
      return;
    }
    if (sheet) return;
    if (dir === 1 && !spreadCanNext) return;
    if (dir === -1 && cur <= 0) return;
    const target = dir === 1 ? (cur === 0 ? 1 : cur + 2) : (cur === 1 ? 0 : cur - 2);
    if (sound) playPageTurn();
    setSheet({ dir, target, front: dir === 1 ? (cur === 0 ? 0 : cur + 1) : (target === 0 ? 0 : target + 1), back: dir === 1 ? target : cur, go: false });
    requestAnimationFrame(() => requestAnimationFrame(() => setSheet(s => s && { ...s, go: true })));
    setTimeout(() => { setCur(target); setSheet(null); }, FLIP_MS);
  }, [cur, total, sheet, sound, single, spreadCanNext]);

  const jump = idx => {
    if (idx < 0 || idx >= total || sheet) return;
    if (sound) playPageTurn();
    if (single) { setSlide(idx >= cur ? 'next' : 'prev'); setCur(idx); return; }
    setCur(idx === 0 ? 0 : idx % 2 === 0 ? idx - 1 : idx);
  };

  const fullscreen = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {}));

  useEffect(() => {
    const onKey = e => {
      if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || toc.current?.open) return;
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
      setNotice(`Opened ${p.length} pages. Use the arrow keys, swipe, or tap the arrows to turn pages.`);
    } catch (e) { setNotice(e.message || 'Could not read that PDF.'); }
    finally { setBusy(null); }
  };

  const onTouchStart = e => { const t = e.touches[0]; touch.current = { x: t.clientX, y: t.clientY }; };
  const onTouchEnd = e => {
    if (!touch.current) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touch.current.x;
    const dy = t.clientY - touch.current.y;
    touch.current = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) flip(dx < 0 ? 1 : -1);
  };

  // Base pages: during a turn the page underneath already shows the destination
  const leftIdx = sheet && sheet.dir === -1 ? sheet.target : cur;
  const rightIdx = single ? cur : sheet && sheet.dir === 1 ? sheet.target + 1 : (cur === 0 ? 0 : cur + 1);
  const leftIsInside = leftIdx === 0;
  const closed = !single && cur === 0 && !sheet;
  let indicator = '';
  if (total) {
    if (single) indicator = cur === 0 ? `Cover (Page 1 of ${total})` : cur === total - 1 ? `Back Cover (Page ${total} of ${total})` : `Page ${cur + 1} of ${total}`;
    else indicator = cur === 0 ? `Cover (Page 1 of ${total})` : cur >= total - 2 ? `Back Cover (Page ${total} of ${total})` : `Spread: Pages ${cur + 1}–${Math.min(cur + 2, total)} of ${total}`;
  }
  const progress = total > 1 ? (cur / (total - 1)) * 100 : 0;

  if (data && slug && !meta) {
    return (
      <div className="flipbook-viewport fb-missing">
        <h1>Book not found</h1>
        <p>This book may have been moved or is not published yet.</p>
        <Link to="/books" className="fb-pill-btn is-gold">Browse all books</Link>
      </div>
    );
  }

  return (
    <div className={`flipbook-viewport${single ? ' is-single' : ''}`} id="viewportMain"
      onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); openFile(e.dataTransfer.files?.[0]); }}>
      <header className="fb-top-bar">
        <div className="fb-top-left">
          <Link to="/books" className="fb-icon-btn fb-back" title="Back to books" aria-label="Back to books">{I.back}</Link>
          <div className="fb-book-meta">
            <span className="fb-book-title" id="topBookTitle">{book.title}</span>
            <span className="fb-book-author">{book.author} · Digital edition</span>
          </div>
        </div>
        <div className="fb-top-actions">
          {books.length > 0 && (
            <label className="fb-select-wrap">
              <span className="fb-visually-hidden">Choose a book</span>
              <select id="bookSelector" className="fb-select" value={meta?.slug || ''}
                onChange={e => navigate(urls.reader(e.target.value))}>
                {books.map(b => <option key={b.id} value={b.slug}>{b.title}</option>)}
              </select>
            </label>
          )}
          <div className="fb-tools">
            <button type="button" className="fb-icon-btn" id="btnContents" title="Contents" aria-label="Contents" onClick={() => toc.current.showModal()}>{I.list}</button>
            <button type="button" className={`fb-icon-btn${strip ? ' active' : ''}`} id="btnPages" title="All pages" aria-label="All pages" aria-pressed={strip} onClick={() => setStrip(s => !s)}>{I.grid}</button>
            <button type="button" className={`fb-icon-btn${sound ? '' : ' is-off'}`} title={sound ? 'Page sound on' : 'Page sound off'} aria-label={sound ? 'Turn page sound off' : 'Turn page sound on'} onClick={() => setSound(s => !s)}>{sound ? I.soundOn : I.soundOff}</button>
            <button type="button" className="fb-icon-btn fb-hide-sm" title="Full screen" aria-label="Toggle full screen" onClick={fullscreen}>{I.full}</button>
            <button type="button" className="fb-pill-btn" id="btnUploadPDF" title="Open a PDF from your device" onClick={() => fileInput.current.click()}>{I.upload}<span>Open PDF</span></button>
          </div>
          <input ref={fileInput} type="file" accept="application/pdf" hidden onChange={e => { openFile(e.target.files[0]); e.target.value = ''; }} />
        </div>
      </header>

      {notice && <div className="fb-notice" role="status"><span>{notice}</span><button type="button" onClick={() => setNotice('')} aria-label="Dismiss">{I.close}</button></div>}
      {error && <div className="fb-notice" role="alert"><span>{error.message}</span></div>}

      <main className="fb-stage-wrapper" id="flipbookStage" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        <div className={`fb-book-spread${closed ? ' is-closed' : ''}`} id="fbSpreadBox"
          style={{ '--fb-zoom': zoom }}>
          {!single && <div className="fb-spine-shadow" />}
          {!single && (
            <div className="fb-page-static left-base" onClick={() => flip(-1)}>
              {leftIsInside ? <InsideCover /> : <Page page={pages[leftIdx]} idx={leftIdx} total={total} book={book} />}
            </div>
          )}
          <div className="fb-page-static right-base" onClick={() => !single && flip(1)}>
            <div key={single ? `${cur}-${slide}` : 'spread'} className={`fb-page-frame${single && slide ? ` slide-${slide}` : ''}`}>
              {rightIdx < total ? <Page page={pages[rightIdx]} idx={rightIdx} total={total} book={book} />
                : <div className="fb-page-content fb-end-page"><p>End of the preview</p></div>}
            </div>
            {!single && canNext && <div className="fb-corner-curl" title="Turn the page" />}
          </div>
          {sheet && (
            <div className="fb-sheet-layer" style={{
              transition: sheet.go ? `transform ${FLIP_MS}ms cubic-bezier(0.25, 1, 0.5, 1)` : 'none',
              transform: `rotateY(${(sheet.dir === 1) === sheet.go ? -180 : 0}deg)`
            }}>
              <div className="fb-sheet-face front-face"><Page page={pages[sheet.front]} idx={sheet.front} total={total} book={book} /></div>
              <div className="fb-sheet-face back-face">{sheet.back < total ? <Page page={pages[sheet.back]} idx={sheet.back} total={total} book={book} /> : <div className="fb-page-content" />}</div>
              <div className="fb-turn-shadow" />
            </div>
          )}
        </div>
        <button type="button" className="fb-nav-arrow prev" aria-label="Previous Page" disabled={!canPrev} onClick={() => flip(-1)}>{I.prev}</button>
        <button type="button" className="fb-nav-arrow next" aria-label="Next Page" disabled={!canNext} onClick={() => flip(1)}>{I.next}</button>
      </main>

      {strip && (
        <div className="fb-filmstrip-drawer">
          <div className="fb-filmstrip-head">
            <span>All pages</span>
            <button type="button" className="fb-icon-btn" onClick={() => setStrip(false)} aria-label="Close">{I.close}</button>
          </div>
          <div className="fb-filmstrip-scroll">
            {pages.map((p, i) => {
              const active = single ? i === cur : (cur === 0 && i === 0) || (cur > 0 && (i === cur || i === cur + 1));
              const thumb = p.image || (i === 0 && p.coverImg);
              const dark = !thumb && (p.type === 'cover');
              return (
                <button type="button" key={i} className={`fb-filmstrip-item${active ? ' active' : ''}`} onClick={() => jump(i)}>
                  <div className={`fb-thumb${dark ? ' is-dark' : ''}`}>{thumb ? <img src={thumb} alt="" /> : <span>{p.title || 'Page'}</span>}</div>
                  <div className="fb-thumb-label">{i === 0 ? 'Cover' : i === total - 1 ? 'Back' : i + 1}</div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <footer className="fb-dock">
        <button type="button" className="fb-dock-btn fb-hide-sm" aria-label="First page" disabled={!canPrev} onClick={() => jump(0)}>{I.first}</button>
        <button type="button" className="fb-dock-btn" id="dockBtnPrev" aria-label="Previous page" disabled={!canPrev} onClick={() => flip(-1)}>{I.prev}</button>
        <div className="fb-page-slider-wrap">
          <input type="range" className="fb-slider" id="fbPageSlider" min={0} max={Math.max(0, total - 1)} value={cur} aria-label="Page"
            style={{ '--p': `${progress}%` }} onChange={e => jump(parseInt(e.target.value, 10))} />
          <span className="fb-page-indicator" id="fbPageIndicator">{indicator}</span>
        </div>
        <button type="button" className="fb-dock-btn" id="dockBtnNext" aria-label="Next page" disabled={!canNext} onClick={() => flip(1)}>{I.next}</button>
        <button type="button" className="fb-dock-btn fb-hide-sm" aria-label="Last page" disabled={!canNext} onClick={() => jump(total - 1)}>{I.last}</button>
        <div className="fb-zoom fb-hide-sm">
          <button type="button" className="fb-dock-btn" aria-label="Zoom out" disabled={zoom <= 0.8} onClick={() => setZoom(z => Math.max(0.8, +(z - 0.1).toFixed(1)))}>−</button>
          <span>{Math.round(zoom * 100)}%</span>
          <button type="button" className="fb-dock-btn" aria-label="Zoom in" disabled={zoom >= 1.4} onClick={() => setZoom(z => Math.min(1.4, +(z + 0.1).toFixed(1)))}>+</button>
        </div>
      </footer>

      <dialog className="fb-modal-dialog" ref={toc} onClick={e => { if (e.target === toc.current) toc.current.close(); }}>
        <div className="fb-modal-box">
          <div className="fb-modal-head">
            <div>
              <span className="fb-modal-kicker">Contents</span>
              <h3>{book.title}</h3>
            </div>
            <button type="button" className="fb-icon-btn" onClick={() => toc.current.close()} aria-label="Close">{I.close}</button>
          </div>
          <ol className="fb-toc-list">
            {pages.map((p, i) => (p.title || p.chapter) && (
              <li key={i}>
                <button type="button" className={`fb-toc-item${(single ? i === cur : i === cur || i === cur + 1) ? ' is-current' : ''}`}
                  onClick={() => { toc.current.close(); jump(i); }}>
                  <span className="fb-toc-text">{p.chapter && <small>{p.chapter}</small>}<span>{p.title || 'Chapter'}</span></span>
                  <span className="fb-toc-page">{i === 0 ? 'Cover' : i + 1}</span>
                </button>
              </li>
            ))}
            {!pages.some(p => p.title || p.chapter) && <li className="fb-toc-empty">This document has no chapter list. Use “All pages” instead.</li>}
          </ol>
        </div>
      </dialog>

      {busy && (
        <div className="fb-loading-overlay" role="status">
          <div className="fb-spinner" />
          <h3>Opening the book…</h3>
          <p>{busy}</p>
        </div>
      )}
    </div>
  );
}
