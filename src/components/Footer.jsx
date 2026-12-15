import { Link } from 'react-router-dom';
import { urls } from '../../shared/registry.js';
import { Arrow, Linkedin, Youtube, Instagram, Mail, Pin } from './Icons.jsx';
import { NewsletterForm } from './Forms.jsx';

const COLUMNS = [
  ['Read', [['Blogs', '/blogs'], ['Stories', urls.hub('stories')], ['Reviews & Publications', urls.hub('publications')], ['Knowledge & Development', urls.hub('knowledge')]]],
  ['Watch & Play', [['Videos', urls.hub('videos')], ['Quiz', '/quiz'], ['Photos & Visuals', urls.hub('gallery')], ["Who's Who", urls.hub('whoswho')]]],
  ['About', [['About Mr. Varma', '/about'], ['Books', '/books'], ['Community', urls.hub('community')], ['Everything', '/explore'], ['Contact', '/contact']]]
];

const SOCIAL = [
  ['LinkedIn', 'https://linkedin.com/in/ravindravarma', Linkedin],
  ['YouTube', 'https://youtube.com', Youtube],
  ['Instagram', 'https://www.instagram.com/ravindravarmapvs/', Instagram]
];

const EMAIL = 'contact@ravindravarma.com';

export default function Footer() {
  return (
    <footer className="site-footer ft">
      <div className="footer-container">
        <section className="ft-news" aria-labelledby="ftNewsTitle">
          <div className="ft-news-text">
            <span className="ft-eyebrow">The People-First Memo</span>
            <h2 id="ftNewsTitle">Ideas on people and leadership, in your inbox</h2>
            <p>New articles, stories and talks from Mr. PVS Ravindra Varma, sent now and then.</p>
          </div>
          <div className="ft-news-form"><NewsletterForm /></div>
        </section>

        <div className="footer-top ft-top">
          <div className="footer-brand-col ft-brand">
            <Link to="/" className="footer-logo" aria-label="PVS Ravindra Varma, home">
              <img src="/assets/img/logo-full.png" alt="PVS Ravindra Varma" width="640" height="307" loading="lazy" />
            </Link>
            <p className="footer-quote">“Culture is not a poster on the wall. It is the sum of choices your people make when nobody is watching.”</p>
            <ul className="ft-contact">
              <li><span className="ft-contact-icon"><Mail size={15} /></span><a href={`mailto:${EMAIL}`}>{EMAIL}</a></li>
              <li><span className="ft-contact-icon"><Pin size={15} /></span><span>Hyderabad, India</span></li>
            </ul>
            <Link to="/contact" className="footer-cta">Let's Connect <Arrow size={14} /></Link>
          </div>

          {COLUMNS.map(([title, links]) => (
            <nav className="footer-col ft-col" key={title} aria-label={title}>
              <h2 className="footer-col-title">{title}</h2>
              <ul>{links.map(([label, href]) => <li key={label}><Link to={href}>{label}</Link></li>)}</ul>
            </nav>
          ))}
        </div>

        <div className="footer-copyright-strip ft-bottom">
          <span>© {new Date().getFullYear()} PVS Ravindra Varma. All rights reserved.</span>
          <span className="footer-tagline-quote">People. Ideas. A Better Tomorrow.</span>
          <div className="ft-bottom-right">
            <div className="footer-social-icons" aria-label="Follow">
              {SOCIAL.map(([label, href, Icon]) => (
                <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={`${label} (opens in a new tab)`} title={label}><Icon /></a>
              ))}
            </div>
            <button type="button" className="ft-top-btn" onClick={() => window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })}>
              <Arrow size={13} className="ft-up" /><span>Back to top</span>
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
