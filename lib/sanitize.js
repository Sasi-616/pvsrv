/**
 * HTML clean-up for article / story bodies, using the Workers HTMLRewriter
 * (a real HTML parser, not regexes).
 *
 * Bodies are written only by the signed-in admin, so this is a safety net:
 * it removes anything that can run code, and keeps ordinary formatting.
 */

const DROP_WITH_CONTENT = ['script', 'style', 'iframe', 'object', 'embed', 'noscript', 'template', 'frame', 'frameset', 'applet', 'base', 'meta', 'link', 'form', 'input', 'button', 'select', 'textarea', 'svg', 'math'];

const ALLOWED_TAGS = new Set([
  'p', 'br', 'hr', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'strong', 'b', 'em', 'i', 'u', 's', 'mark', 'small', 'sub', 'sup',
  'blockquote', 'q', 'cite', 'code', 'pre', 'ul', 'ol', 'li', 'dl', 'dt', 'dd', 'a', 'img', 'figure', 'figcaption',
  'table', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td', 'caption', 'span', 'div', 'section', 'article', 'aside', 'header', 'footer', 'abbr', 'time'
]);

const ALLOWED_ATTRS = new Set(['href', 'src', 'alt', 'title', 'width', 'height', 'colspan', 'rowspan', 'class', 'id', 'datetime', 'loading', 'target', 'rel', 'cite', 'lang', 'dir']);

function safeUrl(value) {
  const v = String(value || '').trim();
  // Strip control chars and whitespace that browsers ignore inside schemes
  const compact = v.replace(/[\u0000- \u007f-\u009f]/g, '').toLowerCase();
  if (/^(javascript|vbscript|data|file):/.test(compact)) {
    // Allow inline raster images only
    if (/^data:image\/(png|jpe?g|gif|webp|avif);base64,/.test(compact)) return v;
    return null;
  }
  return v;
}

export async function sanitizeHtml(html) {
  const input = String(html || '');
  if (!input.trim()) return '';

  let rewriter = new HTMLRewriter();
  for (const tag of DROP_WITH_CONTENT) {
    rewriter = rewriter.on(tag, { element(el) { el.remove(); } });
  }
  rewriter = rewriter
    .on('*', {
      element(el) {
        const tag = el.tagName.toLowerCase();
        if (DROP_WITH_CONTENT.includes(tag)) return;
        if (!ALLOWED_TAGS.has(tag)) {
          el.removeAndKeepContent();
          return;
        }
        const names = [];
        for (const [name] of el.attributes) names.push(name);
        for (const name of names) {
          const lower = name.toLowerCase();
          if (!ALLOWED_ATTRS.has(lower)) {
            el.removeAttribute(name);
            continue;
          }
          if (lower === 'href' || lower === 'src' || lower === 'cite') {
            const ok = safeUrl(el.getAttribute(name));
            if (ok === null) el.removeAttribute(name);
          }
        }
        if (tag === 'a' && el.getAttribute('target') === '_blank') {
          el.setAttribute('rel', 'noopener noreferrer');
        }
      },
      comments(c) { c.remove(); }
    });

  return rewriter.transform(new Response(input, { headers: { 'Content-Type': 'text/html' } })).text();
}

export function escapeHtml(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/** Plain text (e.g. from a spreadsheet cell) -> paragraphs. HTML input is returned as-is. */
export function textToHtml(text) {
  const t = String(text || '').replace(/\r\n?/g, '\n').trim();
  if (!t) return '';
  if (/<(p|br|h[1-6]|ul|ol|li|blockquote|div|strong|em|a|img)\b/i.test(t)) return t;
  return t.split(/\n{2,}/).map(p => `<p>${escapeHtml(p).replace(/\n/g, '<br>')}</p>`).join('\n');
}
