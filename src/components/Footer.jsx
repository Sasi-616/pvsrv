import { Link } from 'react-router-dom';
import { urls } from '../../shared/registry.js';
import { Arrow, Linkedin, Youtube, XLogo } from './Icons.jsx';

const COLUMNS = [
  ['Explore', [['Home', '/'], ['About', '/about'], ['Books', '/books'], ['Blogs', '/blogs'], ['Stories', urls.hub('stories')]]],
  ['Discover', [['Quiz', '/quiz'], ['Videos', '/videos'], ["Who's Who", urls.hub('whoswho')], ['Everything', '/explore'], ['Contact', '/contact']]]
];

const SOCIAL = [
  ['LinkedIn', 'https://linkedin.com/in/ravindravarma', Linkedin],
  ['YouTube', 'https://youtube.com', Youtube],
  ['X', 'https://x.com', XLogo]
];

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-container">
        <div className="footer-top">
          <div className="footer-brand-col">
            <Link to="/" className="footer-logo" aria-label="PVS Ravindra Varma, home">
              <img src="/assets/img/logo-full.png" alt="PVS Ravindra Varma" width="640" height="307" loading="lazy" />
            </Link>
            <p className="footer-quote">“Culture is not a poster on the wall. It is the sum of choices your people make when nobody is watching.”</p>
            <Link to="/contact" className="footer-cta">Let's Connect <Arrow size={14} /></Link>
          </div>

          {COLUMNS.map(([title, links]) => (
            <nav className="footer-col" key={title} aria-label={title}>
              <h2 className="footer-col-title">{title}</h2>
              <ul>{links.map(([label, href]) => <li key={label}><Link to={href}>{label}</Link></li>)}</ul>
            </nav>
          ))}

          <div className="footer-col">
            <h2 className="footer-col-title">Follow</h2>
            <p className="footer-col-text">Talks, articles and updates.</p>
            <div className="footer-social-icons">
              {SOCIAL.map(([label, href, Icon]) => (
                <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label}><Icon /></a>
              ))}
            </div>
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
