import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { REGISTRY, section, urls } from '../../shared/registry.js';
import { Arrow, Chevron, Search } from './Icons.jsx';

function MegaColumn({ sec, single }) {
  const links = sec.categories;
  return (
    <div className="mega-col">
      <Link to={urls.hub(sec.id)} className="mega-heading">{sec.title}</Link>
      {!single && sec.lead && <p className="mega-lead">{sec.lead}</p>}
      <ul className={`mega-links${links.length > 6 ? ' is-split' : ''}`}>
        {links.map(c => <li key={c.id}><Link to={urls.category(sec.id, c.id)}><span>{c.title}</span></Link></li>)}
      </ul>
      <Link className="mega-all" to={urls.hub(sec.id)}>All {sec.noun[1]} <Arrow size={13} /></Link>
    </div>
  );
}

/** A short "where to start" card beside the links, for menus with room for one. */
const FEATURES = {
  Read: { eyebrow: 'Start here', title: 'Ideas on people, leadership and growth', text: 'Articles, stories and long-form writing for parents, professionals and organizations.', to: '/blogs', cta: 'Read the latest' },
  Books: { eyebrow: 'Read online', title: 'Turn the pages in the 3D reader', text: 'Open any book and flip through it right in your browser, on any device.', to: '/books', cta: 'Browse the books' },
  Quiz: { eyebrow: 'Play now', title: 'Test what you know', text: 'Multiple-choice and question-and-answer rounds on film, sport, science, mythology and more.', to: '/quiz', cta: 'Start a quiz' }
};

/** Which top-level menu entry the current address belongs to. */
function activeIndex(pathname) {
  const first = pathname.split('/')[1] || '';
  return REGISTRY.nav.findIndex(n => {
    if (n.groups) return n.groups.includes(first) || n.href === `/${first}`;
    return first ? n.href === `/${first}` : n.href === '/';
  });
}

export default function Header({ onSearch }) {
  const { pathname } = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openMega, setOpenMega] = useState(-1);
  const navRef = useRef(null);
  const timer = useRef(null);
  const active = activeIndex(pathname);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // A new page closes every menu
  useEffect(() => { setMobileOpen(false); setOpenMega(-1); }, [pathname]);

  useEffect(() => {
    document.body.classList.toggle('nav-open-lock', mobileOpen);
    return () => document.body.classList.remove('nav-open-lock');
  }, [mobileOpen]);

  useEffect(() => {
    const onDoc = e => { if (!e.target.closest('.has-mega')) setOpenMega(-1); };
    const onKey = e => { if (e.key === 'Escape') { setOpenMega(-1); setMobileOpen(false); } };
    document.addEventListener('click', onDoc);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('click', onDoc); document.removeEventListener('keydown', onKey); };
  }, []);

  const hoverable = () => window.matchMedia('(hover: hover) and (min-width: 1101px)').matches;

  return (
    <header className={`site-header${scrolled ? ' scrolled' : ''}`} id="siteHeader">
      <div className="header-container">
        <Link to="/" className="brand-logo" aria-label="PVS Ravindra Varma Home">
          <img src="/assets/logo.png" alt="PVS Ravindra Varma - Senior HR Leader, Author & Keynote Speaker" width="1302" height="625" />
        </Link>

        <nav className={`nav-menu${mobileOpen ? ' open' : ''}`} id="navMenu" aria-label="Main Navigation" ref={navRef}>
          <ul className="nav-list">
            {REGISTRY.nav.map((n, i) => {
              const cls = i === active ? ' active' : '';
              if (!n.groups) {
                return (
                  <li key={n.label} className={`nav-item${n.mobileOnly ? ' nav-mobile-only' : ''}`}>
                    <NavLink to={n.href} end className={() => `nav-link${cls}`}>{n.label}</NavLink>
                  </li>
                );
              }
              const secs = n.groups.map(section).filter(Boolean);
              const open = openMega === i;
              const feature = FEATURES[n.label];
              return (
                <li
                  key={n.label}
                  className={`nav-item has-mega${secs.length > 1 ? ' is-wide' : ''}${open ? ' open' : ''}`}
                  onMouseEnter={() => { if (hoverable()) { clearTimeout(timer.current); setOpenMega(i); } }}
                  onMouseLeave={() => { if (hoverable()) timer.current = setTimeout(() => setOpenMega(o => (o === i ? -1 : o)), 180); }}
                >
                  <button type="button" className={`nav-link nav-trigger${cls}`} aria-expanded={open} aria-controls={`mega-${i}`}
                    onClick={() => setOpenMega(open ? -1 : i)}>
                    {n.label}<Chevron />
                  </button>
                  <div className={`mega-panel${feature ? ' has-feature' : ''}${secs.length === 1 ? ' is-single' : ''}`} id={`mega-${i}`}>
                    <div className="mega-body">
                      <div className="mega-grid" style={{ '--mega-cols': secs.length }}>
                        {secs.map(s => <MegaColumn key={s.id} sec={s} single={secs.length === 1} />)}
                      </div>
                      {feature && (
                        <Link to={feature.to} className="mega-feature">
                          <span className="mega-feature-eyebrow">{feature.eyebrow}</span>
                          <strong>{feature.title}</strong>
                          <span className="mega-feature-text">{feature.text}</span>
                          <span className="mega-feature-cta">{feature.cta} <Arrow size={13} /></span>
                        </Link>
                      )}
                    </div>
                    <div className="mega-foot">
                      <button type="button" className="mega-search" onClick={() => { setOpenMega(-1); onSearch(); }}>
                        <Search size={15} /><span>Search everything</span><kbd>Ctrl K</kbd>
                      </button>
                      <Link to="/contact" className="mega-contact">Questions? Get in touch <Arrow size={13} /></Link>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
          <div className="nav-mobile-cta">
            <Link to="/contact" className="btn btn-gold-pill"><span>Let's Connect</span><Arrow /></Link>
            <button type="button" className="nav-mobile-search" onClick={() => { setMobileOpen(false); onSearch(); }}>
              <Search size={16} /><span>Search the website</span>
            </button>
          </div>
        </nav>
        {mobileOpen && <button type="button" className="nav-backdrop" aria-label="Close menu" tabIndex={-1} onClick={() => setMobileOpen(false)} />}

        <div className="header-actions">
          <button className="icon-search-btn" id="openSearchBtn" aria-label="Search site" title="Search site (Ctrl+K)" onClick={onSearch}>
            <Search />
          </button>
          <Link to="/contact" className="btn btn-gold-pill"><span>Let's Connect</span><Arrow /></Link>
          <button className={`mobile-toggle-btn${mobileOpen ? ' active' : ''}`} id="mobileToggleBtn" aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-controls="navMenu" aria-expanded={mobileOpen} onClick={() => setMobileOpen(o => !o)}>
            <span className="bar" /><span className="bar" /><span className="bar" />
          </button>
        </div>
      </div>
    </header>
  );
}
