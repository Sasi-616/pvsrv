import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { EmptyState } from './Cards.jsx';

const PAGE_SIZE = 12;

function pages(cur, total) {
  const out = [];
  for (let i = 1; i <= total; i++) {
    if (i === 1 || i === total || Math.abs(i - cur) <= 1) out.push(i);
    else if (out[out.length - 1] !== '…') out.push('…');
  }
  return out;
}

const sorters = {
  new: (a, b) => String(b.date || '').localeCompare(String(a.date || '')),
  old: (a, b) => String(a.date || '').localeCompare(String(b.date || '')),
  az: (a, b) => a.title.localeCompare(b.title)
};

/**
 * Search, filter, sort and paginate a list; state lives in the address (?q= &sort= &f= &p=)
 * so results can be bookmarked and the back button works.
 *   filters: [{ id, label }] matched against item[filterKey]
 */
export default function Listing({ items, render, gridClass = 'blogs-archive-grid', filters, filterKey = 'category',
  defaultSort = 'new', placeholder = 'Search…', empty }) {
  const [params, setParams] = useSearchParams();
  const top = useRef(null);
  const [q, setQ] = useState(params.get('q') || '');
  const sort = params.get('sort') || defaultSort;
  const f = params.get('f') || 'all';
  const page = Math.max(1, +params.get('p') || 1);

  const update = (changes, scroll) => {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([k, v]) => {
      const isDefault = v === '' || v == null || (k === 'sort' && v === defaultSort) || (k === 'f' && v === 'all') || (k === 'p' && v === 1);
      if (isDefault) next.delete(k); else next.set(k, String(v));
    });
    setParams(next, { replace: true });
    if (scroll) top.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // Typing filters after a short pause
  useEffect(() => {
    const t = setTimeout(() => { if ((params.get('q') || '') !== q.trim()) update({ q: q.trim(), p: 1 }); }, 200);
    return () => clearTimeout(t);
  }, [q]); // eslint-disable-line react-hooks/exhaustive-deps

  const list = useMemo(() => {
    const term = (params.get('q') || '').toLowerCase();
    return items
      .filter(it => f === 'all' || it[filterKey] === f)
      .filter(it => !term || [it.title, it.excerpt, it.subtitle, it.synopsis, ...(it.tags || [])].join(' ').toLowerCase().includes(term))
      .sort(sorters[sort] || sorters.new);
  }, [items, f, sort, params, filterKey]);

  const total = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  const cur = Math.min(page, total);
  const shown = list.slice((cur - 1) * PAGE_SIZE, cur * PAGE_SIZE);
  const filtered = Boolean(params.get('q')) || f !== 'all';

  return (
    <div ref={top} className="ia-listing">
      <div className="category-filter-wrapper ia-toolbar-wrap">
        {filters && filters.length > 0 && (
          <div className="category-filter-bar" role="tablist">
            {[{ id: 'all', label: 'All' }, ...filters].map(x => (
              <button key={x.id} type="button" role="tab" aria-selected={f === x.id} className={`filter-tag${f === x.id ? ' active' : ''}`}
                onClick={() => update({ f: x.id, p: 1 })}>{x.label}</button>
            ))}
          </div>
        )}
        {items.length > 1 && (
          <div className="ia-toolbar">
            <input type="search" className="ia-search-input" placeholder={placeholder} aria-label={placeholder} value={q} onChange={e => setQ(e.target.value)} />
            <select className="ia-sort-select" aria-label="Sort" value={sort} onChange={e => update({ sort: e.target.value, p: 1 })}>
              <option value="new">Newest first</option>
              <option value="old">Oldest first</option>
              <option value="az">A – Z</option>
            </select>
            <span className="ia-result-count" aria-live="polite">{list.length.toLocaleString()} {list.length === 1 ? 'result' : 'results'}</span>
          </div>
        )}
      </div>
      <div className={`${gridClass} ia-listing-grid`}>
        {shown.length ? shown.map(render) : (
          <div className="ia-grid-span">
            {filtered ? <EmptyState label="NO MATCHES" title="No matches found" text="Try a different keyword or clear the filters." /> : empty}
          </div>
        )}
      </div>
      {total > 1 && (
        <nav className="ia-pagination" aria-label="Pagination">
          {cur > 1 && <button type="button" className="filter-tag" onClick={() => update({ p: cur - 1 }, true)}>← Prev</button>}
          {pages(cur, total).map((n, i) => n === '…'
            ? <span key={`g${i}`} className="ia-page-gap">…</span>
            : <button key={n} type="button" className={`filter-tag${n === cur ? ' active' : ''}`} aria-current={n === cur ? 'page' : undefined} onClick={() => update({ p: n }, true)}>{n}</button>)}
          {cur < total && <button type="button" className="filter-tag" onClick={() => update({ p: cur + 1 }, true)}>Next →</button>}
        </nav>
      )}
    </div>
  );
}
