import { Link } from 'react-router-dom';
import { urls } from '../../shared/registry.js';
import { Linkedin, Youtube, XLogo } from './Icons.jsx';

const LINKS = [
  ['Home', '/'], ['About', '/about'], ['Books', '/books'], ['Blogs', '/blogs'], ['Stories', urls.hub('stories')],
  ['Quiz', '/quiz'], ['Videos', '/videos'], ["Who's Who", urls.hub('whoswho')], ['Contact', '/contact'], ['Explore', '/explore']
];

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-container">
        <div className="footer-main-row">
          <div className="footer-brand-col">
            <Link to="/" className="footer-logo"><img src="/assets/logo.png" alt="PVS Ravindra Varma" width="1302" height="625" loading="lazy" /></Link>
            <p className="footer-quote">"Culture is not a poster on the wall. It is the sum of choices your people make when nobody is watching."</p>
          </div>
          <nav className="footer-links-nav" aria-label="Footer Menu">
            {LINKS.map(([label, href]) => <Link key={label} to={href}>{label}</Link>)}
          </nav>
          <div className="footer-social-icons">
            <a href="https://linkedin.com/in/ravindravarma" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn"><Linkedin /></a>
            <a href="https://youtube.com" target="_blank" rel="noopener noreferrer" aria-label="YouTube"><Youtube /></a>
            <a href="https://x.com" target="_blank" rel="noopener noreferrer" aria-label="X"><XLogo /></a>
          </div>
        </div>
        <div className="footer-copyright-strip">
          <span>© {new Date().getFullYear()} PVS Ravindra Varma. All rights reserved.</span>
          <span className="footer-tagline-quote">People. Ideas. A Better Tomorrow.</span>
        </div>
      </div>
    </footer>
  );
}
