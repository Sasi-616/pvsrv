import { Link, Navigate, useParams } from 'react-router-dom';
import { section, category, typeOf, urls } from '../../shared/registry.js';
import { useApi, usePageMeta } from '../lib/hooks.js';
import { PageHero, Spinner, ErrorNote } from '../components/Blocks.jsx';
import { ItemCard, EmptyState } from '../components/Cards.jsx';
import Listing from '../components/Listing.jsx';
import NotFound from './NotFound.jsx';

export default function CategoryPage() {
  const { section: sId, category: cId } = useParams();
  const sec = section(sId);
  const cat = category(sec, cId);
  const regular = cat && sId !== 'quiz';
  const { data, error, loading, reload } = useApi(regular ? `/api/content?section=${sId}&category=${cId}` : null);
  usePageMeta(cat ? `${cat.title} — ${sec.title}` : null, cat?.desc);
  if (cat && sId === 'quiz') return <Navigate to={urls.category(sId, cId)} replace />;
  if (!cat) return <NotFound />;
  const type = typeOf(sec, cat);
  return (
    <>
      <PageHero crumbs={[{ label: 'Home', to: '/' }, { label: sec.title, to: urls.hub(sec.id) }, { label: cat.title }]}
        label={sec.title} title={cat.title} lead={cat.desc} />
      <section className="ia-section">
        <div className="content-wrapper">
          <div className="category-filter-wrapper ia-siblings">
            <nav className="category-filter-bar" aria-label={`${sec.title} categories`}>
              {sec.categories.map(c => (
                <Link key={c.id} className={`filter-tag${c.id === cat.id ? ' active' : ''}`} to={urls.category(sec.id, c.id)}
                  aria-current={c.id === cat.id ? 'page' : undefined}>{c.title}</Link>
              ))}
            </nav>
          </div>
          {loading && <Spinner />}
          {error && <ErrorNote error={error} onRetry={reload} />}
          {data && (
            <Listing items={data.items} defaultSort={sec.sort || 'new'}
              gridClass={type === 'gallery' ? 'ia-gallery-grid' : 'blogs-archive-grid'}
              placeholder={type === 'profile' ? 'Search by name, organisation or keyword…' : `Search ${cat.title.toLowerCase()}…`}
              render={it => <ItemCard key={it.id} item={it} />}
              empty={(
                <EmptyState title={`${cat.title} are on the way`} text={`New ${sec.noun[1].toLowerCase()} for this category are being prepared. Please check back soon.`}>
                  <Link to={`/contact?subject=${encodeURIComponent('Suggestion: ' + cat.title)}`} className="btn btn-brown-pill btn-sm">Suggest a Topic</Link>
                </EmptyState>
              )} />
          )}
        </div>
      </section>
    </>
  );
}
