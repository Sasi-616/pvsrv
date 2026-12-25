import { Link } from 'react-router-dom';
import { section, urls } from '../../shared/registry.js';
import { useApi, usePageMeta } from '../lib/hooks.js';
import { Spinner, ErrorNote } from '../components/Blocks.jsx';
import { ItemCard, EmptyState } from '../components/Cards.jsx';
import Listing from '../components/Listing.jsx';
import { Arrow, Globe, Instagram, People } from '../components/Icons.jsx';
import '../styles/about.css';
import '../styles/blogs.css';
import '../styles/stories.css';
import '../styles/gallery.css';
import '../styles/community.css';

const SEC = section('community');
const INSTAGRAM = 'https://www.instagram.com/ravindravarmapvs/';
// His own photos and the club's creatives (from his public Instagram)
const PICS = {
  'rotary-updates': ['/assets/img/gallery/rotary-charter-day.jpg', 'Charter Day poster of the Rotary Club of Greater Hyderabad, with club members', 'Rotary District 3150'],
  'community-activities': ['/assets/img/varma/community-event.jpg', 'Mr. Varma greeting a guest at a community gathering', 'Service & volunteering'],
  'events-announcements': ['/assets/img/gallery/interact-installation.jpg', 'Invitation to the installation of the Interact Club of Roots and Ripples', 'What is coming up']
};
const pic = id => PICS[id] || ['/assets/img/varma/rotary-honour.jpg', '', ''];
const ROLES = [
  ['2025–26', 'President, Rotary Club of Greater Hyderabad'],
  ['District 3150', 'Regional Chairman, Rotary International']
];
const FOUR_WAY = ['Is it the truth?', 'Is it fair to all concerned?', 'Will it build goodwill and better friendships?', 'Will it be beneficial to all concerned?'];

export default function Community() {
  usePageMeta(SEC.title, SEC.lead);
  const { data, error, loading, reload } = useApi('/api/content?section=community');
  const gallery = useApi('/api/content?section=gallery');
  const items = data?.items || [];
  const counts = items.reduce((m, i) => ({ ...m, [i.category]: (m[i.category] || 0) + 1 }), {});
  // Event photos first, then the Rotary creatives, newest first
  const moments = (gallery.data?.items || []).filter(i => i.image && (i.category === 'events' || i.category === 'social-media-creatives'))
    .sort((a, b) => (b.category === 'events') - (a.category === 'events') || String(b.date).localeCompare(String(a.date)))
    .slice(0, 6);
  const metrics = [
    ['2025–26', 'Club president'],
    ['3150', 'Rotary district'],
    ['2008', 'Club chartered'],
    [String(SEC.categories.length), 'Update channels']
  ];

  return (
    <>
      <section className="ab-hero gl-hero cm-hero">
        <img className="ab-hero-img" src="/assets/img/hero-1672.jpg" srcSet="/assets/img/hero-960.jpg 960w, /assets/img/hero-1672.jpg 1672w" sizes="100vw" alt="" fetchPriority="high" />
        <div className="ab-hero-shade" aria-hidden="true" />
        <div className="content-wrapper ab-hero-grid gl-hero-grid">
          <div className="ab-hero-text">
            <p className="ab-eyebrow"><span aria-hidden="true" />Social &amp; community</p>
            <h1 className="ab-hero-title gl-hero-title">Service above self.</h1>
            <p className="ab-hero-lead">
              Rotary updates, community initiatives and upcoming events from Mr. Varma's work with the Rotary Club of Greater Hyderabad and beyond.
            </p>
            <div className="ab-hero-actions">
              <a href="#channels" className="ab-btn-gold"><span>See the updates</span><Arrow /></a>
              <a href={INSTAGRAM} target="_blank" rel="noopener noreferrer" className="ab-btn-outline"><Instagram /><span>Follow on Instagram</span></a>
            </div>
          </div>
          <div className="gl-collage n-3" aria-hidden="true">
            <img src="/assets/img/varma/community-event.jpg" alt="" />
            <img src="/assets/img/gallery/rotary-charter-day.jpg" alt="" />
            <img src="/assets/img/varma/rotary-honour.jpg" alt="" />
          </div>
        </div>
      </section>

      <div className="content-wrapper ab-metrics-wrap">
        <ul className={`ab-metrics n-${metrics.length}`}>
          {metrics.map(([v, l]) => <li key={l}><span className="ab-metric-val">{v}</span><span className="ab-metric-lbl">{l}</span></li>)}
        </ul>
      </div>

      <section className="cm-role">
        <div className="content-wrapper cm-role-grid">
          <figure className="cm-role-photo">
            <img src="/assets/img/varma/rotary-honour.jpg" width="640" height="468" loading="lazy"
              alt="Mr. Varma, wearing the Rotary president’s collar, honours a guest with a shawl and flowers" />
            <figcaption>Honouring a guest at a Rotary meeting in Hyderabad</figcaption>
          </figure>
          <div className="cm-role-text">
            <span className="section-label-gold">In Rotary</span>
            <h2 className="bl-section-title">Leading a club built on service</h2>
            <p>
              Alongside his HR and leadership work, Mr. Varma gives his time to Rotary International: service projects, youth programmes and fellowship across Hyderabad.
            </p>
            <ul className="cm-roles">
              {ROLES.map(([k, v]) => (
                <li key={v}>
                  <span className="cm-role-ico" aria-hidden="true"><Globe size={20} sw={1.8} /></span>
                  <span><strong>{v}</strong>{k}</span>
                </li>
              ))}
            </ul>
            <div className="cm-fourway">
              <span className="cm-fourway-head">The Rotary Four-Way Test</span>
              <p>Of the things we think, say or do:</p>
              <ol>{FOUR_WAY.map(q => <li key={q}>{q}</li>)}</ol>
            </div>
          </div>
        </div>
      </section>

      <section className="st-collections cm-channels" id="channels">
        <div className="content-wrapper">
          <div className="bl-head">
            <span className="section-label-gold">Updates</span>
            <h2 className="bl-section-title">Three ways to follow along</h2>
            <p>Pick a channel for its news and announcements.</p>
          </div>
          <div className="st-col-grid cm-col-grid">
            {SEC.categories.map(c => {
              const [src, alt, tag] = pic(c.id);
              const n = data ? counts[c.id] || 0 : null;
              return (
                <Link key={c.id} to={urls.category(SEC.id, c.id)} className="st-col">
                  <img src={src} alt={alt} loading="lazy" />
                  <span className="st-col-shade" aria-hidden="true" />
                  <span className="st-col-body">
                    <span className="st-col-tag">{tag}</span>
                    <span className="st-col-title">{c.title}</span>
                    <span className="st-col-desc">{c.desc}</span>
                    <span className="st-col-foot">
                      {n != null && <span className="st-col-count">{n ? `${n} ${n === 1 ? 'update' : 'updates'}` : 'Coming soon'}</span>}
                      <span className="st-col-go">Open <Arrow size={13} /></span>
                    </span>
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {moments.length > 0 && (
        <section className="cm-moments">
          <div className="content-wrapper">
            <div className="cm-moments-head">
              <div className="bl-head">
                <span className="section-label-gold">Recent moments</span>
                <h2 className="bl-section-title">From the gallery</h2>
              </div>
              <Link to="/gallery" className="link-view-all"><span>Open the gallery</span><Arrow size={14} /></Link>
            </div>
            <ul className={`cm-moment-grid n-${moments.length}`}>
              {moments.map(it => (
                <li key={it.id}>
                  <Link to="/gallery" className="cm-moment">
                    <img src={it.image} alt={it.title} loading="lazy" />
                    <span className="cm-moment-cap">{it.title}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <section className="blogs-archive-section bl-archive st-all" id="all">
        <div className="content-wrapper">
          <div className="bl-head">
            <span className="section-label-gold">Every update</span>
            <h2 className="bl-section-title">News &amp; announcements</h2>
            <p>Search Rotary updates, community activities and events.</p>
          </div>
          {loading && <Spinner />}
          {error && <ErrorNote error={error} onRetry={reload} />}
          {data && (
            <Listing items={items} defaultSort={SEC.sort || 'new'} placeholder="Search updates…"
              filters={SEC.categories.filter(c => counts[c.id]).map(c => ({ id: c.id, label: c.title }))}
              render={it => <ItemCard key={it.id} item={it} showCategory />}
              empty={<EmptyState title="Updates are on the way" text="Until then, the latest news from Rotary and community work is on Instagram." />} />
          )}
        </div>
      </section>

      <section className="ab-cta cm-cta">
        <div className="content-wrapper">
          <div className="ab-cta-card">
            <span className="ab-cta-icon" aria-hidden="true"><People size={24} sw={1.8} /></span>
            <div className="ab-cta-text">
              <span className="ab-cta-eyebrow">Get involved</span>
              <h2>Partner on a service project or event</h2>
              <p>Schools, clubs and organizations can write to Mr. Varma about community programmes, youth initiatives and event invitations.</p>
            </div>
            <div className="ab-cta-actions">
              <Link to={`/contact?subject=${encodeURIComponent('Community or Rotary')}`} className="ab-btn-gold"><span>Get in touch</span><Arrow /></Link>
              <a href={INSTAGRAM} target="_blank" rel="noopener noreferrer" className="ab-cta-link">Follow on Instagram <Arrow /></a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
