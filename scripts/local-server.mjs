/**
 * Local stand-in for Cloudflare Pages, for development and the Playwright tests.
 *
 * Use `npm run dev` (wrangler pages dev) when Cloudflare's runtime can run on
 * your machine. This script exists because some Windows PCs (Smart App Control)
 * block workerd.exe. It runs the same code:
 *   - functions/ are bundled with esbuild and called with the Pages context
 *     (middleware chain, params, next(), waitUntil)
 *   - D1  -> Node's built-in SQLite, with migrations/ applied at start
 *   - R2  -> files under the persist folder, or memory
 *   - HTMLRewriter -> the WebAssembly build of Cloudflare's lol-html
 *   - static files from dist/ with _redirects and .html-less URLs
 *
 * Environment:
 *   PORT=8788  PERSIST_DIR=.local-data (omit for a fresh in-memory run)
 *   ADMIN_EMAIL, and ADMIN_PASSWORD_HASH or ADMIN_PASSWORD (hashed at start)
 *   SITE_URL
 *   (also read from a .dev.vars file in the project folder)
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { Readable } from 'node:stream';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const FUNCTIONS = path.join(ROOT, 'functions');
// Settings from .dev.vars (KEY=value per line, the file wrangler uses), unless already set
try {
  for (const line of fs.readFileSync(path.join(ROOT, '.dev.vars'), 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*"?(.*?)"?\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2];
  }
} catch (e) { /* no .dev.vars */ }
const PORT = Number(process.env.PORT) || 8788;
const PERSIST = process.env.PERSIST_DIR ? path.resolve(ROOT, process.env.PERSIST_DIR) : null;
const BUILD_DIR = path.join(ROOT, '.local-build', String(PORT));

/* ---------------------------------------------------------------- HTMLRewriter */
const { HTMLRewriter: WasmRewriter } = require('html-rewriter-wasm');
class HTMLRewriter {
  constructor() { this.handlers = []; }
  on(selector, handler) { this.handlers.push(['on', selector, handler]); return this; }
  onDocument(handler) { this.handlers.push(['doc', handler]); return this; }
  transform(response) {
    const handlers = this.handlers;
    const run = async () => {
      const input = new Uint8Array(await response.arrayBuffer());
      const chunks = [];
      const rw = new WasmRewriter(c => chunks.push(Buffer.from(c)));
      for (const [kind, a, b] of handlers) kind === 'on' ? rw.on(a, b) : rw.onDocument(a);
      try { await rw.write(input); await rw.end(); } finally { rw.free && rw.free(); }
      return Buffer.concat(chunks);
    };
    const headers = new Headers(response.headers);
    headers.delete('Content-Length');
    const stream = new ReadableStream({
      async start(ctrl) {
        try { ctrl.enqueue(new Uint8Array(await run())); ctrl.close(); } catch (e) { ctrl.error(e); }
      }
    });
    return new Response(stream, { status: response.status, statusText: response.statusText, headers });
  }
}
globalThis.HTMLRewriter = HTMLRewriter;

/* ---------------------------------------------------------------- D1 */
class D1Statement {
  constructor(db, sql, params = []) { this.db = db; this.sql = sql; this.params = params; }
  bind(...params) {
    return new D1Statement(this.db, this.sql, params.map(p => (p === undefined ? null : typeof p === 'boolean' ? Number(p) : p)));
  }
  _exec() {
    const st = this.db.prepare(this.sql);
    const returnsRows = typeof st.columns === 'function' ? st.columns().length > 0 : /^\s*(select|with|pragma)|\breturning\b/i.test(this.sql);
    if (returnsRows) {
      const rows = st.all(...this.params).map(r => ({ ...r }));
      const isWrite = !/^\s*(select|with|pragma)/i.test(this.sql);
      return { results: rows, success: true, meta: { changes: isWrite ? rows.length : 0, rows_read: rows.length } };
    }
    const info = st.run(...this.params);
    return { results: [], success: true, meta: { changes: Number(info.changes), last_row_id: Number(info.lastInsertRowid) } };
  }
  async all() { return this._exec(); }
  async run() { return this._exec(); }
  async first(col) {
    const row = this._exec().results[0];
    if (!row) return null;
    return col ? (row[col] ?? null) : row;
  }
  async raw() { return this._exec().results.map(r => Object.values(r)); }
}
class D1Database {
  constructor(file) {
    this.db = new DatabaseSync(file);
    this.db.exec('PRAGMA foreign_keys = ON;');
  }
  prepare(sql) { return new D1Statement(this.db, sql); }
  async batch(stmts) {
    this.db.exec('BEGIN');
    try {
      const out = stmts.map(s => s._exec());
      this.db.exec('COMMIT');
      return out;
    } catch (e) {
      this.db.exec('ROLLBACK');
      throw e;
    }
  }
  async exec(sql) { this.db.exec(sql); return { count: 1 }; }
}

/* ---------------------------------------------------------------- R2 */
class R2Bucket {
  constructor(dir) { this.dir = dir; this.mem = new Map(); if (dir) fs.mkdirSync(dir, { recursive: true }); }
  _file(key) { return path.join(this.dir, encodeURIComponent(key)); }
  _load(key) {
    if (!this.dir) return this.mem.get(key) || null;
    const f = this._file(key);
    if (!fs.existsSync(f)) return null;
    return { body: fs.readFileSync(f), ...JSON.parse(fs.readFileSync(f + '.meta.json', 'utf8')) };
  }
  async put(key, value, opts = {}) {
    let body;
    if (value instanceof ReadableStream) body = Buffer.from(await new Response(value).arrayBuffer());
    else if (value instanceof ArrayBuffer || ArrayBuffer.isView(value)) body = Buffer.from(value.buffer ? value.buffer : value);
    else body = Buffer.from(String(value));
    const rec = { httpMetadata: opts.httpMetadata || {}, customMetadata: opts.customMetadata || {}, etag: crypto.createHash('md5').update(body).digest('hex'), uploaded: new Date().toISOString() };
    if (this.dir) {
      fs.writeFileSync(this._file(key), body);
      fs.writeFileSync(this._file(key) + '.meta.json', JSON.stringify(rec));
    } else {
      this.mem.set(key, { body, ...rec });
    }
    return { key, size: body.length, etag: rec.etag };
  }
  async get(key, opts = {}) {
    const rec = this._load(key);
    if (!rec) return null;
    const base = {
      key, size: rec.body.length, etag: rec.etag, httpEtag: `"${rec.etag}"`, httpMetadata: rec.httpMetadata,
      customMetadata: rec.customMetadata,
      writeHttpMetadata(h) {
        if (rec.httpMetadata.contentType) h.set('Content-Type', rec.httpMetadata.contentType);
        if (rec.httpMetadata.cacheControl) h.set('Cache-Control', rec.httpMetadata.cacheControl);
      }
    };
    const onlyIf = opts.onlyIf instanceof Headers ? opts.onlyIf.get('If-None-Match') : null;
    if (onlyIf && onlyIf.replace(/"/g, '') === rec.etag) return base; // no body: condition failed
    let offset = 0;
    let length = rec.body.length;
    const rangeHeader = opts.range instanceof Headers ? opts.range.get('Range') : null;
    const m = rangeHeader && /^bytes=(\d*)-(\d*)$/.exec(rangeHeader);
    if (m) {
      if (m[1] === '') { length = Math.min(Number(m[2]), rec.body.length); offset = rec.body.length - length; }
      else { offset = Number(m[1]); const end = m[2] === '' ? rec.body.length - 1 : Math.min(Number(m[2]), rec.body.length - 1); length = end - offset + 1; }
    }
    const slice = rec.body.subarray(offset, offset + length);
    return { ...base, range: m ? { offset, length } : undefined, body: new Response(slice).body, arrayBuffer: async () => slice };
  }
  async head(key) { const o = await this.get(key); if (o) delete o.body; return o; }
  async delete(keys) {
    for (const k of Array.isArray(keys) ? keys : [keys]) {
      if (this.dir) { for (const f of [this._file(k), this._file(k) + '.meta.json']) if (fs.existsSync(f)) fs.unlinkSync(f); }
      else this.mem.delete(k);
    }
  }
}

/* ---------------------------------------------------------------- env */
async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.pbkdf2Sync(password, salt, 100000, 32, 'sha256');
  return `pbkdf2_sha256$100000$${salt.toString('base64')}$${hash.toString('base64')}`;
}

function openDatabase() {
  let file = ':memory:';
  if (PERSIST) { fs.mkdirSync(PERSIST, { recursive: true }); file = path.join(PERSIST, 'd1.sqlite'); }
  const d1 = new D1Database(file);
  // Same table as wrangler and lib/migrate.js, so the Worker's own check finds them applied
  d1.db.exec('CREATE TABLE IF NOT EXISTS d1_migrations (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT UNIQUE, applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP)');
  const done = new Set(d1.db.prepare('SELECT name FROM d1_migrations').all().map(r => r.name));
  for (const f of fs.readdirSync(path.join(ROOT, 'migrations')).filter(f => f.endsWith('.sql')).sort()) {
    if (done.has(f)) continue;
    d1.db.exec(fs.readFileSync(path.join(ROOT, 'migrations', f), 'utf8'));
    d1.db.prepare('INSERT INTO d1_migrations (name) VALUES (?)').run(f);
    console.log(`[local] applied migration ${f}`);
  }
  return d1;
}

/* ---------------------------------------------------------------- functions routing */
async function loadFunctions() {
  const esbuild = require('esbuild');
  fs.rmSync(BUILD_DIR, { recursive: true, force: true });
  const files = [];
  (function walk(dir) {
    for (const d of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, d.name);
      if (d.isDirectory()) walk(p); else if (/\.(m?js|ts)$/.test(d.name)) files.push(p);
    }
  })(FUNCTIONS);

  const routes = [];
  const middleware = [];
  for (const file of files) {
    const rel = path.relative(FUNCTIONS, file).split(path.sep).join('/');
    const outfile = path.join(BUILD_DIR, rel.replace(/\.(m?js|ts)$/, '.mjs').replace(/\[|\]/g, '_'));
    await esbuild.build({ entryPoints: [file], bundle: true, format: 'esm', platform: 'neutral', outfile, logLevel: 'error' });
    const mod = await import(pathToFileURL(outfile).href);
    const parts = rel.replace(/\.(m?js|ts)$/, '').split('/');
    const name = parts.pop();
    if (name === '_middleware') { middleware.push({ prefix: parts, mod }); continue; }
    if (name !== 'index') parts.push(name);
    routes.push({ parts, mod, rel });
  }
  middleware.sort((a, b) => a.prefix.length - b.prefix.length);
  // Static segments before dynamic, deeper first (Pages' specificity order)
  const score = r => r.parts.reduce((s, p) => s + (p.startsWith('[[') ? 1 : p.startsWith('[') ? 2 : 3), 0) * 10 + r.parts.length;
  routes.sort((a, b) => score(b) - score(a));
  return { routes, middleware };
}

function matchRoute(routes, segs) {
  for (const r of routes) {
    const params = {};
    let ok = true;
    let i = 0;
    for (let j = 0; j < r.parts.length; j++) {
      const p = r.parts[j];
      if (p.startsWith('[[')) { const rest = segs.slice(i); if (!rest.length) { ok = false; break; } params[p.slice(2, -2)] = rest; i = segs.length; break; }
      if (p.startsWith('[')) { if (i >= segs.length) { ok = false; break; } params[p.slice(1, -1)] = segs[i++]; continue; }
      if (segs[i] !== p) { ok = false; break; }
      i++;
    }
    if (ok && i === segs.length) return { route: r, params };
  }
  return null;
}

function handlerFor(mod, method) {
  const m = method.charAt(0) + method.slice(1).toLowerCase();
  return mod[`onRequest${m}`] || mod.onRequest || null;
}

/* ---------------------------------------------------------------- static assets */
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.webp': 'image/webp', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml', '.pdf': 'application/pdf', '.mjs': 'application/javascript; charset=utf-8', '.woff2': 'font/woff2', '.avif': 'image/avif', '.webmanifest': 'application/manifest+json' };

function readRedirects() {
  const f = path.join(DIST, '_redirects');
  if (!fs.existsSync(f)) return [];
  return fs.readFileSync(f, 'utf8').split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#'))
    .map(l => { const [from, to, status] = l.split(/\s+/); return { from, to, status: Number(status) || 302 }; });
}

function serveStatic(request, redirects) {
  const url = new URL(request.url);
  let p = decodeURIComponent(url.pathname);
  const rule = redirects.find(r => r.from === p);
  if (rule) {
    if (rule.status === 200) p = rule.to;
    else return Response.redirect(new URL(rule.to, url).href + url.search, rule.status);
  }
  const candidates = p.endsWith('/') ? [p + 'index.html'] : [p, p + '.html', p + '/index.html'];
  for (const c of candidates) {
    const f = path.join(DIST, c);
    if (!f.startsWith(DIST)) break;
    if (fs.existsSync(f) && fs.statSync(f).isFile()) {
      return new Response(request.method === 'HEAD' ? null : fs.readFileSync(f), {
        headers: { 'Content-Type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream' }
      });
    }
  }
  // Single-page app: page URLs without a file extension get index.html (as Cloudflare Pages does)
  if (!path.extname(p)) {
    return new Response(request.method === 'HEAD' ? null : fs.readFileSync(path.join(DIST, 'index.html')), {
      headers: { 'Content-Type': 'text/html; charset=utf-8' }
    });
  }
  return new Response('Not found', { status: 404, headers: { 'Content-Type': 'text/plain' } });
}

/* ---------------------------------------------------------------- server */
async function main() {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) {
    console.error('[local] dist/ is missing: run `npm run build` first.');
    process.exit(1);
  }
  const env = {
    DB: openDatabase(),
    MEDIA: new R2Bucket(PERSIST ? path.join(PERSIST, 'r2') : null),
    SITE_URL: process.env.SITE_URL || `http://127.0.0.1:${PORT}`,
    ADMIN_EMAIL: process.env.ADMIN_EMAIL || '',
    ADMIN_PASSWORD_HASH: process.env.ADMIN_PASSWORD_HASH || (process.env.ADMIN_PASSWORD ? await hashPassword(process.env.ADMIN_PASSWORD) : '')
  };
  const { routes, middleware } = await loadFunctions();
  const redirects = readRedirects();

  const server = http.createServer(async (req, res) => {
    try {
      const url = `http://${req.headers.host || '127.0.0.1:' + PORT}${req.url}`;
      const headers = new Headers();
      for (const [k, v] of Object.entries(req.headers)) if (v != null) headers.set(k, Array.isArray(v) ? v.join(', ') : v);
      if (!headers.has('CF-Connecting-IP')) headers.set('CF-Connecting-IP', req.socket.remoteAddress || '127.0.0.1');
      const hasBody = !['GET', 'HEAD'].includes(req.method);
      let request = new Request(url, { method: req.method, headers, body: hasBody ? Readable.toWeb(req) : undefined, duplex: 'half' });

      const segs = new URL(url).pathname.split('/').filter(Boolean);
      const chain = middleware.filter(m => m.prefix.every((p, i) => segs[i] === p)).map(m => ({ mod: m.mod, params: {} }));
      const matched = matchRoute(routes, segs);
      const pending = [];
      const data = {};

      const run = async (i, req2) => {
        if (i < chain.length) {
          const h = handlerFor(chain[i].mod, req2.method);
          if (!h) return run(i + 1, req2);
          return h({ request: req2, env, params: {}, data, waitUntil: p => pending.push(p), next: (input, init) => run(i + 1, input ? new Request(input, init) : req2) });
        }
        if (matched) {
          const h = handlerFor(matched.route.mod, req2.method);
          if (h) return h({ request: req2, env, params: matched.params, data, waitUntil: p => pending.push(p), next: () => serveStatic(req2, redirects) });
        }
        return serveStatic(req2, redirects);
      };

      const response = await run(0, request);
      const outHeaders = {};
      response.headers.forEach((v, k) => { if (k !== 'set-cookie') outHeaders[k] = v; });
      const cookies = response.headers.getSetCookie ? response.headers.getSetCookie() : [];
      if (cookies.length) outHeaders['set-cookie'] = cookies;
      res.writeHead(response.status, outHeaders);
      if (response.body && req.method !== 'HEAD') Readable.fromWeb(response.body).pipe(res);
      else res.end();
      Promise.allSettled(pending).then(rs => rs.forEach(r => r.status === 'rejected' && console.error('[waitUntil]', r.reason)));
    } catch (err) {
      console.error('[local] unhandled', err);
      res.writeHead(500, { 'Content-Type': 'text/plain' });
      res.end('Local server error: ' + err.message);
    }
  });
  server.listen(PORT, '127.0.0.1', () => {
    console.log(`[local] PVSRV running at http://127.0.0.1:${PORT}  (${routes.length} functions, data: ${PERSIST || 'in-memory'})`);
    if (!env.ADMIN_EMAIL) console.log('[local] Admin sign-in disabled: set ADMIN_EMAIL and ADMIN_PASSWORD to enable it.');
  });
}

main().catch(err => { console.error(err); process.exit(1); });
