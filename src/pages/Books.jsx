import { Link, useSearchParams } from 'react-router-dom';
import { section, urls } from '../../shared/registry.js';
import { useApi, usePageMeta } from '../lib/hooks.js';
import { PageHero, SectionTitle, Spinner, ErrorNote } from '../components/Blocks.jsx';
import { BookCard, EmptyState } from '../components/Cards.jsx';
import { BookOpen } from '../components/Icons.jsx';
import { BookCover } from '../components/Covers.jsx';

const SEC = section('books');
// Registry categories -> which books they show
const FILTERS = {
  published: b => b.status === 'published',
  upcoming: b => b.status === 'scheduled',
  series: b => /series/i.test(b.category),
  drafts: () => false
};

export default function Books() {
  const [params, setParams] = useSearchParams();
  const c = params.get('c') || 'all';
  const cat = SEC.categories.find(x => x.id === c);
  usePageMeta(cat ? cat.title : 'Books', 'Books by Mr. PVS Ravindra Varma — read them in the 3D page-flip reader.');
  const { data, error, loading, reload } = useApi('/api/books');
  const books = data?.books || [];
  const flagship = books.find(b => b.status === 'published') || books[0];
  const shown = cat ? books.filter(FILTERS[cat.id] || (() => true)) : books;
  const tabs = [{ id: 'all', title: 'All Books' }, ...SEC.categories.filter(x => x.id !== 'drafts')];

  return (
    <>
      <PageHero label="AUTHOR & THOUGHT LEADER" title={cat ? cat.title : 'Published Works & Strategic Handbooks'}
        lead={cat ? cat.desc : 'Transformative frameworks, practical case studies, and field-tested leadership philosophies, all readable in our 3D page-flip reader.'}
        crumbs={cat ? [{ label: 'Home', to: '/' }, { label: 'Books', to: '/books' }, { label: cat.title }] : null} />

      {!cat && flagship && (
        <section className="book-featured-section">
          <div className="content-wrapper">
            <div className="book-featured-card">
              <div className="book-featured-cover-col">
                <div className="book-3d-wrapper">
                  <BookCover book={flagship} className="book-featured-img" eager />
                  <span className="book-ribbon-tag">FLAGSHIP TITLE</span>
                </div>
              </div>
              <div className="book-featured-details-col">
                <span className="section-label-gold">FEATURED TITLE</span>
                <h2 className="book-flagship-title">{flagship.title}</h2>
                <h3 className="book-flagship-subtitle">{flagship.subtitle}</h3>
                <p className="book-synopsis-text">{flagship.synopsis}</p>
                {flagship.points.length > 0 && (
                  <div className="book-core-takeaways">
                    <h4 className="takeaways-heading">Key Insights from the Book:</h4>
                    <ul className="takeaways-list">{flagship.points.map(p => <li key={p}><span>{p}</span></li>)}</ul>
                  </div>
                )}
                <div className="book-action-row">
                  <Link to={urls.reader(flagship.slug)} className="btn btn-gold-solid"><BookOpen /><span>Read with 3D Page Flip</span></Link>
                  {flagship.buyUrl
                    ? <a href={flagship.buyUrl} target="_blank" rel="noopener noreferrer" className="btn btn-outline-dark"><span>Buy a Copy</span></a>
                    : <Link to={`/contact?subject=${encodeURIComponent('Order: ' + flagship.title)}`} className="btn btn-outline-dark"><span>Order a Copy</span></Link>}
                  <Link to={urls.book(flagship.slug)} className="btn btn-outline-dark"><span>View Outline</span></Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      <section className="books-catalog-section" id="catalog">
        <div className="content-wrapper">
          <SectionTitle label="THE COMPLETE COLLECTION" title="Strategic Guides for Every Stage of Leadership"
            lead="Comprehensive handbooks designed for founders, HR practitioners, department heads, and aspiring executives." />
          <div className="category-filter-bar" role="tablist">
            {tabs.map(t => (
              <button key={t.id} type="button" role="tab" aria-selected={c === t.id} className={`filter-tag${c === t.id ? ' active' : ''}`}
                onClick={() => setParams(t.id === 'all' ? {} : { c: t.id }, { replace: true })}>{t.title}</button>
            ))}
          </div>
          {loading && <Spinner />}
          {error && <ErrorNote error={error} onRetry={reload} />}
          {data && (shown.length
            ? <div className="books-detailed-grid">{shown.map(b => <BookCard key={b.id} book={b} />)}</div>
            : <EmptyState title={`No ${cat ? cat.title.toLowerCase() : 'books'} yet`} text="New titles are on the way — check back soon." />)}
        </div>
      </section>
    </>
  );
}
