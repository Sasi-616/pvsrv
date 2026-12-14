/**
 * After `vite build`: writes dist/_routes.json so Cloudflare runs the Functions only
 * where they are needed (API, media, admin guard, sitemap and search-engine tags on
 * content pages). Everything else is served straight from the static app.
 */
import { writeFileSync } from 'node:fs';
import { CONTENT_SECTIONS } from '../shared/registry.js';

const include = ['/api/*', '/media/*', '/admin', '/admin/*', '/sitemap.xml', '/books/*', ...CONTENT_SECTIONS.map(s => `/${s.id}/*`)];
const routes = { version: 1, include, exclude: ['/static/*', '/assets/*'] };
writeFileSync(new URL('../dist/_routes.json', import.meta.url), JSON.stringify(routes, null, 2) + '\n');
console.log(`dist/_routes.json: ${include.length} function routes`);
