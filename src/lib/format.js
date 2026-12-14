/** 'YYYY', 'YYYY-MM' or 'YYYY-MM-DD' -> "October 2026" (or "15 October 2026" with withDay). */
export function fmtDate(value, withDay) {
  if (!value) return '';
  const [y, m, d] = String(value).slice(0, 10).split('-').map(Number);
  if (!m) return String(y);
  const date = new Date(y, m - 1, d || 1);
  return date.toLocaleDateString('en-IN', withDay && d ? { day: 'numeric', month: 'long', year: 'numeric' } : { month: 'long', year: 'numeric' });
}

export function fmtDateTime(v) {
  const d = new Date(v);
  return isNaN(d) ? '' : d.toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export const fmtSize = n => (n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB');

export const slugify = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 120);

export const titleCase = id => String(id || 'general').split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');

/** YouTube / Vimeo watch links -> an embeddable player URL (null when unknown). */
export function embedUrl(url) {
  if (!url) return null;
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\.|^m\./, '');
    if (host === 'youtu.be') return `https://www.youtube-nocookie.com/embed/${u.pathname.slice(1)}?autoplay=1`;
    if (host === 'youtube.com') {
      const id = u.searchParams.get('v') || (u.pathname.match(/^\/(?:embed|shorts|live)\/([^/?]+)/) || [])[1];
      return id ? `https://www.youtube-nocookie.com/embed/${id}?autoplay=1` : null;
    }
    if (host === 'vimeo.com') {
      const id = (u.pathname.match(/^\/(\d+)/) || [])[1];
      return id ? `https://player.vimeo.com/video/${id}?autoplay=1` : null;
    }
    if (host === 'player.vimeo.com' || host === 'youtube-nocookie.com') return url;
  } catch (e) { /* not a URL */ }
  return null;
}
