/**
 * Page-flip reader helpers: turn a book from /api/books into flipbook pages,
 * render PDFs to page images with pdf.js, and play a synthesized paper-turn sound.
 */
const PDFJS = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
const PDFJS_WORKER = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** cover + preview pages (or a contents page and synopsis built from the chapters) + back cover */
export function buildPages(book) {
  const cover = { type: 'cover', title: book.title, subtitle: book.subtitle, author: book.author, coverImg: book.cover };
  let inner = (book.previewPages || []).filter(p => p && (p.title || p.content));
  if (!inner.length) {
    const chapters = book.chapters.map(c => `<li><strong>${esc(c)}</strong></li>`).join('');
    inner = [
      { type: 'toc', chapter: 'Contents', title: 'Table of Contents',
        content: `<p><strong>Overview:</strong> ${esc(book.synopsis || book.subtitle || 'A publication by PVS Ravindra Varma.')}</p>${chapters ? `<ul>${chapters}</ul>` : ''}` },
      { type: 'text', chapter: 'Introduction', title: book.subtitle || book.title,
        content: `<p>${esc(book.synopsis || 'The full text of this book will be available soon.')}</p>${book.points.length ? `<ul>${book.points.map(p => `<li>${esc(p)}</li>`).join('')}</ul>` : ''}` }
    ];
  }
  const back = { type: 'back-cover', title: 'About Mr. PVS Ravindra Varma',
    content: '<p>Mr. PVS Ravindra Varma is a senior HR and organizational development leader with over 25 years of experience guiding enterprises, SMEs and public institutions across India.</p><p class="fb-back-note">To book advisory or keynote sessions: connect@pvsravindravarma.in</p>' };
  return [cover, ...inner, back];
}

let pdfjsPromise;
export function loadPdfJs() {
  if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
  if (!pdfjsPromise) {
    pdfjsPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = PDFJS;
      s.onload = () => {
        if (!window.pdfjsLib) { reject(new Error('The PDF reader could not start.')); return; }
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER;
        resolve(window.pdfjsLib);
      };
      s.onerror = () => { pdfjsPromise = null; reject(new Error('The PDF reader could not be loaded. Check your connection.')); };
      document.head.appendChild(s);
    });
  }
  return pdfjsPromise;
}

/** PDF (File, Blob or URL) -> [{ type: 'pdf', image }] one JPEG per page. onProgress(done, total) */
export async function pdfToPages(source, onProgress) {
  const lib = await loadPdfJs();
  let data;
  if (typeof source === 'string') {
    const res = await fetch(source);
    if (!res.ok) throw new Error('The book file could not be downloaded.');
    data = new Uint8Array(await res.arrayBuffer());
  } else {
    data = new Uint8Array(await source.arrayBuffer());
  }
  const pdf = await lib.getDocument({ data }).promise;
  const pages = [];
  for (let n = 1; n <= pdf.numPages; n++) {
    const page = await pdf.getPage(n);
    const viewport = page.getViewport({ scale: 1.5 });
    const canvas = document.createElement('canvas');
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
    pages.push({ type: 'pdf', image: canvas.toDataURL('image/jpeg', 0.9) });
    onProgress && onProgress(n, pdf.numPages);
  }
  return pages;
}

let audioCtx;
/** A short filtered-noise burst that sounds like a page turning. */
export function playPageTurn() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    audioCtx = audioCtx || new AC();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const duration = 0.35;
    const size = Math.floor(audioCtx.sampleRate * duration);
    const buffer = audioCtx.createBuffer(1, size, audioCtx.sampleRate);
    const d = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < size; i++) { d[i] = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; last = d[i]; d[i] *= 3.5; }
    const src = audioCtx.createBufferSource();
    src.buffer = buffer;
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(800, audioCtx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(2500, audioCtx.currentTime + duration);
    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0, audioCtx.currentTime);
    gain.gain.linearRampToValueAtTime(0.18, audioCtx.currentTime + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    src.connect(filter); filter.connect(gain); gain.connect(audioCtx.destination);
    src.start(); src.stop(audioCtx.currentTime + duration);
  } catch (e) { /* sound is optional */ }
}
