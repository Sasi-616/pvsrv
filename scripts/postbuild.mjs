/**
 * After `vite build`:
 *  1. checks that wrangler.toml sends every address that needs server code (API, media,
 *     admin guard, sitemap, search-engine tags on content pages) to the Worker first;
 *     everything else is served straight from the static app in dist/;
 *  2. compiles functions/ into one Worker script at dist-worker/index.js.
 */
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { CONTENT_SECTIONS } from '../shared/registry.js';

const needed = ['/api/*', '/media/*', '/admin', '/admin/*', '/sitemap.xml', '/books/*', ...CONTENT_SECTIONS.map(s => `/${s.id}/*`)];
const toml = readFileSync(new URL('../wrangler.toml', import.meta.url), 'utf8');
const block = toml.match(/run_worker_first\s*=\s*\[([\s\S]*?)\]/);
const listed = block ? [...block[1].matchAll(/"([^"]+)"/g)].map(m => m[1]) : [];
const missing = needed.filter(p => !listed.includes(p));
if (missing.length) {
  console.error(`wrangler.toml [assets] run_worker_first is missing: ${missing.map(p => `"${p}"`).join(', ')}`);
  process.exit(1);
}

execSync('npx wrangler pages functions build functions --outdir dist-worker --compatibility-date 2025-09-01', {
  stdio: 'inherit', env: { ...process.env, WRANGLER_HIDE_BANNER: 'true', WRANGLER_SEND_METRICS: 'false' }
});
console.log(`Worker ready: ${needed.length} route patterns run server code first`);
