// Designed stand-ins for book covers, video thumbnails and article images, used until a
// real image is uploaded in the studio. They are plain HTML/CSS, so they stay sharp at any size.
import { section, category } from '../../shared/registry.js';
import { embedUrl } from '../lib/format.js';

const PALETTES = [
  ['#1c2a44', '#0e1626'], // midnight navy
  ['#1e3a32', '#0f1f1a'], // forest
  ['#4a1e2b', '#250e15'], // burgundy
  ['#23262e', '#111318'], // charcoal
  ['#173a40', '#0b1d21'], // deep teal
  ['#3a2a4a', '#1b1324']  // plum
];

export function pick(key = '') {
  let h = 0;
  for (const ch of String(key)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return PALETTES[h % PALETTES.length];
}

/** A book cover: the uploaded image, or a typeset cover in one of the house colours. */
export function BookCover({ book, className = '', eager = false }) {
  if (book.cover) {
    return <img src={book.cover} alt={`${book.title} cover`} className={`cv-book-img ${className}`} loading={eager ? 'eager' : 'lazy'} />;
  }
  const [a, b] = pick(book.slug || book.title);
  return (
    <div className={`cv-book ${className}`} style={{ '--cv-a': a, '--cv-b': b }} role="img" aria-label={`${book.title} cover`}>
      <span className="cv-book-spine" aria-hidden="true" />
      <span className="cv-book-author">PVS Ravindra Varma</span>
      <span className="cv-book-title">{book.title}</span>
      <span className="cv-book-rule" aria-hidden="true" />
      {book.subtitle && <span className="cv-book-sub">{book.subtitle}</span>}
    </div>
  );
}

/** YouTube's own thumbnail for a video link, when there is one. */
function youtubeThumb(url) {
  const src = embedUrl(url || '');
  const m = src && src.match(/youtube(?:-nocookie)?\.com\/embed\/([\w-]{6,})/);
  return m ? `https://i.ytimg.com/vi/${m[1]}/hqdefault.jpg` : null;
}

/** A video thumbnail: the uploaded image, YouTube's thumbnail, or a designed speaker card. */
export function VideoThumb({ item, className = '' }) {
  const src = item.image || youtubeThumb(item.videoUrl);
  if (src) return <img src={src} alt="" className={`cv-video-img ${className}`} loading="lazy" />;
  const cat = category(section('videos'), item.category);
  return (
    <div className={`cv-video ${className}`} aria-hidden="true">
      <img src="/assets/ravindravarma.jpeg" alt="" className="cv-video-portrait" loading="lazy" />
      <span className="cv-video-label">{cat?.title || 'Keynote'}</span>
    </div>
  );
}

/** An article or story image: the uploaded image, or a warm typographic panel. */
export function ArticleThumb({ item, className = '', imgClassName = '' }) {
  if (item.image) return <img src={item.image} alt="" className={imgClassName} loading="lazy" />;
  const sec = section(item.section);
  const cat = category(sec, item.category);
  return (
    <div className={`cv-article ${className}`} aria-hidden="true">
      <span className="cv-article-mark">“</span>
      <span className="cv-article-cat">{cat?.title || sec?.title || ''}</span>
    </div>
  );
}
