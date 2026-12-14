import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { REGISTRY, section, urls } from '../../shared/registry.js';
import { Arrow, Chevron, Search } from './Icons.jsx';

function MegaColumn({ sec }) {
  const links = sec.categories;
  return (
    <div className="mega-col">
      <span className="mega-heading">{sec.title}</span>
      <ul className={`mega-links${links.length > 6 ? ' is-split' : ''}`}>
        {links.map(c => <li key={c.id}><Link to={urls.category(sec.id, c.id)}>{c.title}</Link></li>)}
      </ul>
      <Link className="mega-all" to={urls.hub(sec.id)}>All {sec.noun[1]} →</Link>
    </div>
  );
}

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
    const onKey = e => { if (e.key === 'Escape') setOpenMega(-1); };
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
                  <div className="mega-panel" id={`mega-${i}`}>
                    <div className="mega-grid" style={{ '--mega-cols': secs.length }}>
                      {secs.map(s => <MegaColumn key={s.id} sec={s} />)}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="header-actions">
          <button className="icon-search-btn" id="openSearchBtn" aria-label="Search site" title="Search site (Ctrl+K)" onClick={onSearch}>
            <Search />
          </button>
          <Link to="/contact" className="btn btn-gold-pill"><span>Let's Connect</span><Arrow /></Link>
          <button className={`mobile-toggle-btn${mobileOpen ? ' active' : ''}`} id="mobileToggleBtn" aria-label="Toggle menu"
            aria-expanded={mobileOpen} onClick={() => setMobileOpen(o => !o)}>
            <span className="bar" /><span className="bar" /><span className="bar" />
          </button>
        </div>
      </div>
    </header>
  );
}
