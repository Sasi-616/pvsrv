import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { REGISTRY, SECTIONS, section, urls } from '../../shared/registry.js';
import { cachedGet } from '../lib/api.js';
import { Search } from './Icons.jsx';

// Fixed pages and every category, searchable without a network call
const STATIC = [
  ...REGISTRY.corePages.map(p => ({ type: 'Page', title: p.label, desc: '', url: p.href })),
  ...SECTIONS.flatMap(s => [
    { type: 'Section', title: s.title, desc: s.lead, url: urls.hub(s.id) },
    ...s.categories.map(c => ({ type: s.title, title: c.title, desc: c.desc || '', url: urls.category(s.id, c.id) }))
  ])
];

export default function SearchDialog({ open, onClose }) {
  const ref = useRef(null);
  const input = useRef(null);
  const [q, setQ] = useState('');
  const [results, setResults] = useState([]);

  useEffect(() => {
    const d = ref.current;
    if (open && !d.open) { d.showModal(); setTimeout(() => input.current?.focus(), 30); }
    if (!open && d.open) d.close();
    if (!open) { setQ(''); setResults([]); }
  }, [open]);

  useEffect(() => {
    const term = q.trim().toLowerCase();
    if (term.length < 2) { setResults([]); return; }
    let live = true;
    const t = setTimeout(async () => {
      const local = STATIC.filter(r => (r.title + ' ' + r.desc).toLowerCase().includes(term));
      let remote = [];
      try {
        const [content, books] = await Promise.all([
          cachedGet(`/api/content?q=${encodeURIComponent(term)}&limit=12`),
          cachedGet('/api/books')
        ]);
        remote = [
          ...books.books.filter(b => (b.title + ' ' + b.subtitle + ' ' + b.synopsis).toLowerCase().includes(term))
            .map(b => ({ type: 'Book', title: b.title, desc: b.subtitle, url: urls.book(b.slug) })),
          ...content.items.map(it => ({
            type: section(it.section)?.noun[0] || 'Post', title: it.title, desc: it.excerpt,
            url: it.section === 'videos' ? `/videos?play=${encodeURIComponent(it.slug)}` : urls.item(it.section, it.category, it.slug)
          }))
        ];
      } catch (e) { /* offline: local matches only */ }
      if (live) setResults([...remote, ...local].slice(0, 20));
    }, 200);
    return () => { live = false; clearTimeout(t); };
  }, [q]);

  return (
    <dialog ref={ref} className="app-dialog search-dialog" id="searchModal" aria-label="Search" onClose={onClose}
      onClick={e => { if (e.target === ref.current) onClose(); }}>
      <div className="dialog-card">
        <div className="dialog-header">
          <div className="search-input-wrapper">
            <Search size={20} />
            <input ref={input} type="text" id="siteSearchInput" value={q} onChange={e => setQ(e.target.value)}
              placeholder="Search books, stories, blogs, videos…" aria-label="Search content" />
            <kbd className="kbd-shortcut">ESC</kbd>
          </div>
          <button className="dialog-close-btn" onClick={onClose} aria-label="Close search">✕</button>
        </div>
        <div className="dialog-body">
          <div className="search-results-list" id="searchResultsList">
            {q.trim().length < 2 && <div className="search-hint">Type keywords like <em>"Growth Mindset"</em>, <em>"Culture"</em>, <em>"Parenting"</em>…</div>}
            {q.trim().length >= 2 && !results.length && <div className="search-hint">No matches for “{q}”.</div>}
            {results.map((m, i) => (
              <Link key={i} to={m.url} className="search-result-row" onClick={onClose}>
                <div className="sr-head"><span className="sr-type">{m.type}</span><strong>{m.title}</strong></div>
                {m.desc && <span className="sr-desc">{m.desc}</span>}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </dialog>
  );
}
