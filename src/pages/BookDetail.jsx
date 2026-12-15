import { Link, useParams } from 'react-router-dom';
import { urls } from '../../shared/registry.js';
import { useApi, usePageMeta } from '../lib/hooks.js';
import { PageHero, Spinner, ErrorNote } from '../components/Blocks.jsx';
import { BookOpen } from '../components/Icons.jsx';
import { BookCover } from '../components/Covers.jsx';
import NotFound from './NotFound.jsx';

export default function BookDetail() {
  const { slug } = useParams();
  const { data, error, loading, reload } = useApi(`/api/books?slug=${encodeURIComponent(slug)}`);
  const book = data?.books[0];
  usePageMeta(book?.title, book?.synopsis);
  if (error?.status === 404) return <NotFound what="book" />;
  if (loading) return <Spinner />;
  if (error) return <ErrorNote error={error} onRetry={reload} />;
  const published = book.status === 'published';
  return (
    <>
      <PageHero label="BOOK" title={book.title} lead={book.subtitle}
        crumbs={[{ label: 'Home', to: '/' }, { label: 'Books', to: '/books' }, { label: book.title }]} />
      <section className="ia-section">
        <div className="content-wrapper">
          <div className="ia-article-grid">
            <article className="ia-prose">
              {book.synopsis && <><h2>Synopsis</h2><p>{book.synopsis}</p></>}
              {book.points.length > 0 && <><h2>Key Insights</h2><ul>{book.points.map(p => <li key={p}>{p}</li>)}</ul></>}
              {book.chapters.length > 0 && <><h2>Chapters</h2><ol className="ia-chapters">{book.chapters.map(c => <li key={c}>{String(c).replace(/^\s*(?:chapter\s*)?\d+\s*[.:)\-–]\s*/i, '')}</li>)}</ol></>}
            </article>
            <aside className="ia-aside">
              <div className="ia-aside-card ia-book-aside">
                <BookCover book={book} className="ia-aside-cover" eager />
                <dl className="ia-facts">
                  <dt>Author</dt><dd>{book.author}</dd>
                  {book.pages && <><dt>Pages</dt><dd>{book.pages}</dd></>}
                  {book.category && <><dt>Category</dt><dd>{book.category}</dd></>}
                  <dt>Status</dt><dd>{published ? 'Available now' : 'Coming soon'}</dd>
                </dl>
                <div className="ia-aside-actions">
                  <Link to={urls.reader(book.slug)} className="btn btn-gold-solid btn-full-width"><BookOpen /><span>Read in 3D</span></Link>
                  {book.buyUrl && published
                    ? <a href={book.buyUrl} target="_blank" rel="noopener noreferrer" className="btn btn-brown-pill btn-full-width">Buy a Copy</a>
                    : <Link to={`/contact?subject=${encodeURIComponent((published ? 'Order: ' : 'Notify me: ') + book.title)}`} className="btn btn-brown-pill btn-full-width">{published ? 'Order a Copy' : 'Notify Me'}</Link>}
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </>
  );
}
