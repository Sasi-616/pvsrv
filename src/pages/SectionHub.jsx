import { Navigate, useParams } from 'react-router-dom';
import { section, SPECIAL_HUBS } from '../../shared/registry.js';
import { useApi, usePageMeta } from '../lib/hooks.js';
import { PageHero, SectionTitle, Spinner, ErrorNote } from '../components/Blocks.jsx';
import { CategoryCard, ItemCard, EmptyState } from '../components/Cards.jsx';
import Listing from '../components/Listing.jsx';
import NotFound from './NotFound.jsx';

export default function SectionHub() {
  const { section: id } = useParams();
  const sec = section(id);
  const ok = sec && !SPECIAL_HUBS[id];
  const { data, error, loading, reload } = useApi(ok ? `/api/content?section=${id}` : null);
  usePageMeta(sec?.title, sec?.lead);
  if (sec && SPECIAL_HUBS[id]) return <Navigate to={SPECIAL_HUBS[id]} replace />;
  if (!sec) return <NotFound />;
  const items = data?.items || [];
  const counts = items.reduce((m, i) => ({ ...m, [i.category]: (m[i.category] || 0) + 1 }), {});
  return (
    <>
      <PageHero crumbs={[{ label: 'Home', to: '/' }, { label: sec.title }]} label={sec.label} title={sec.heading || sec.title} lead={sec.lead} />
      <section className="ia-section">
        <div className="content-wrapper">
          <SectionTitle label="BROWSE BY CATEGORY" title={`${sec.title} Categories`}
            lead={`${sec.categories.length} categories${data ? ` · ${items.length} ${items.length === 1 ? sec.noun[0] : sec.noun[1]}` : ''}`} />
          <div className="blogs-archive-grid">
            {sec.categories.map(c => <CategoryCard key={c.id} sec={sec} cat={c} count={data ? counts[c.id] || 0 : null} />)}
          </div>
        </div>
      </section>
      <section className="ia-section ia-section-alt">
        <div className="content-wrapper">
          <SectionTitle label="THE COLLECTION" title={`All ${sec.noun[1]}`} lead="Search across every category." />
          {loading && <Spinner />}
          {error && <ErrorNote error={error} onRetry={reload} />}
          {data && (
            <Listing items={items} defaultSort={sec.sort || 'new'} placeholder={`Search ${sec.title.toLowerCase()}…`}
              gridClass={sec.type === 'gallery' ? 'ia-gallery-grid' : 'blogs-archive-grid'}
              render={it => <ItemCard key={it.id} item={it} showCategory />}
              empty={<EmptyState title={`${sec.title} are on the way`} text="New content is being prepared for this section. Please check back soon." />} />
          )}
        </div>
      </section>
    </>
  );
}
