import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Header from './Header.jsx';
import Footer from './Footer.jsx';
import SearchDialog from './SearchDialog.jsx';
import { ToastProvider } from './Toast.jsx';
import { VideoProvider } from './VideoPlayer.jsx';

/** Public site frame: header, page, footer, plus the site-wide search, video player and toasts. */
export default function Layout() {
  const [searchOpen, setSearchOpen] = useState(false);
  const { pathname, hash } = useLocation();

  // New page: go to the top, or to the #anchor once it has rendered
  useEffect(() => {
    if (!hash) { window.scrollTo(0, 0); return; }
    let tries = 0;
    const seek = () => {
      const el = document.getElementById(decodeURIComponent(hash.slice(1)));
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      else if (tries++ < 20) setTimeout(seek, 100);
    };
    seek();
  }, [pathname, hash]);

  useEffect(() => {
    const onKey = e => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setSearchOpen(true); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <ToastProvider>
      <VideoProvider>
        <a href="#main" className="skip-link">Skip to content</a>
        <Header onSearch={() => setSearchOpen(true)} />
        <main id="main">
          <Outlet />
        </main>
        <Footer />
        <SearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} />
      </VideoProvider>
    </ToastProvider>
  );
}
