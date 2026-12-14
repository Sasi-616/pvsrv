import { Link } from 'react-router-dom';
import { REGISTRY, SECTIONS, urls } from '../../shared/registry.js';
import { PageHero } from '../components/Blocks.jsx';
import { usePageMeta } from '../lib/hooks.js';

function Block({ title, to, desc, links }) {
  return (
    <div className="ia-sitemap-card">
      <Link className="ia-sitemap-head" to={to}>{title}</Link>
      {desc && <p className="ia-aside-note">{desc}</p>}
      <ul className="ia-aside-links">{links.map(l => <li key={l.to}><Link to={l.to}>{l.label}</Link></li>)}</ul>
    </div>
  );
}

export default function Explore() {
  usePageMeta('Explore', 'Every section and category on the site, in one place.');
  return (
    <>
      <PageHero crumbs={[{ label: 'Home', to: '/' }, { label: 'Explore' }]} label="SITE DIRECTORY" title="Explore Everything"
        lead="Every section and category on the site, in one place." />
      <section className="ia-section">
        <div className="content-wrapper">
          <div className="ia-sitemap-grid">
            <Block title="Main Pages" to="/" links={REGISTRY.corePages.map(p => ({ label: p.label, to: p.href }))} />
            {SECTIONS.map(s => (
              <Block key={s.id} title={s.title} to={urls.hub(s.id)} desc={s.lead}
                links={s.categories.filter(c => c.id !== 'drafts').map(c => ({ label: c.title, to: urls.category(s.id, c.id) }))} />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
