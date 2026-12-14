# Deploying on Cloudflare (Workers + D1 + R2)

The site is a React app (built with Vite, in `src/`) plus a small API in `functions/`. Both run as one Cloudflare **Worker**:

- `npm run build` builds the app into `dist/` and compiles `functions/` into one Worker script, `dist-worker/index.js`.
- `dist/` is uploaded as the Worker's static assets. Addresses that need server code go to the Worker first: the API, media, the admin guard, the sitemap and search-engine tags on content pages. That list is `run_worker_first` in `wrangler.toml`. Everything else comes straight from the CDN, and unknown addresses get the app, which shows its own "not found" page.

| Piece | Cloudflare product | Binding / name |
|---|---|---|
| App and API | Worker with static assets | `misty-tooth-73f8` |
| Database (books, stories, articles, quizzes, enquiries, subscribers, file list, sessions) | D1 | `DB` → `pvsrv-db` |
| Uploaded images and PDFs | R2 | `MEDIA` → `pvsrv-media` |

All of it fits in Cloudflare's free tier for a site of this size. R2 has to be switched on once in the dashboard (R2 Object Storage); Cloudflare asks for a payment method even on the free tier.

## How deploys happen

The GitHub repository is connected to the Worker under **Workers & Pages → misty-tooth-73f8 → Settings → Builds** (Workers Builds). Every push to `main` makes Cloudflare:

1. install the packages;
2. run `npx wrangler deploy`, which first runs `npm run build` (the `[build]` step in `wrangler.toml`), then uploads the Worker and `dist/`.

On the **first** deploy, wrangler creates the `pvsrv-db` database and the `pvsrv-media` bucket in the Worker's account and links them. `wrangler.toml` deliberately has no ids. The Worker creates its tables and the starter content itself on its first request (`functions/_middleware.js` → `lib/migrate.js`). It records them in the same `d1_migrations` table that `wrangler d1 migrations apply` uses. A new file in `migrations/` is applied automatically after the next deploy.

GitHub Actions (`.github/workflows/tests.yml`) runs the test suite on every push and pull request. It does not deploy.

## One-time settings after the first deploy

In **Workers & Pages → misty-tooth-73f8 → Settings → Variables and secrets**:

| Name | Type | Value |
|---|---|---|
| `ADMIN_EMAIL` | Secret | the email used to sign in to `/admin` |
| `ADMIN_PASSWORD_HASH` | Secret | output of `npm run hash-password` (asks for a password of 10+ characters) |
| `SITE_URL` | Text (optional) | the final address, e.g. `https://ravindravarma.com`. Sitemap and share links use it; without it, the address the visitor used is taken |
| `RESEND_API_KEY`, `NOTIFY_EMAIL`, `MAIL_FROM` | Secrets (optional) | email alert for each new enquiry, via a [Resend](https://resend.com) account with a verified domain |

These survive later deploys (`keep_vars = true`). Without the email settings, enquiries are still saved and shown in the admin under **Enquiries**.

To change the admin password, run `npm run hash-password` again and replace `ADMIN_PASSWORD_HASH`. Existing sessions keep working until they expire (12 hours). Changing `ADMIN_EMAIL` ends them straight away.

**Custom domain:** under the Worker's **Domains** tab, add `ravindravarma.com` (and `www.` if wanted) as a custom domain.

## Deploying by hand

From a computer where wrangler is signed in to the same Cloudflare account (`npx wrangler login`, check with `npx wrangler whoami`):

```bash
npm run deploy                     # = wrangler deploy: builds, then uploads
```

## Checking a deployment

- `https://<site>/api/status` should show `"database": true`, `"storage": true` and `"adminLogin": true`.
- `https://<site>/admin` should send you to the sign-in page (`/admin/login`).
- Old addresses such as `/pages/about.html` should forward to the new ones (`/about`).
- After signing in, the studio's top bar should say **Database connected**.
- Errors appear in the Worker's **Observability** tab.

## Running locally

`npm run dev` uses `wrangler dev`, which runs Cloudflare's `workerd` runtime.

**On this Windows PC, Smart App Control blocks `workerd.exe`.** Wrangler fails with `spawn UNKNOWN`. Building and deploying are not affected.

On machines where `workerd` is blocked, use the Node stand-in. It runs the same `functions/` code with SQLite in place of D1 and memory or folder storage in place of R2. Put the local settings in a `.dev.vars` file (it is git-ignored):

```ini
ADMIN_EMAIL=you@example.com
ADMIN_PASSWORD=a-local-password
PERSIST_DIR=.local-data
```

Then, in two terminals:

```bash
npm run dev:api     # builds, then serves the API and the built app on http://127.0.0.1:8788
npm run dev:app     # Vite dev server with instant reload; it forwards /api and /media to port 8788
```

`dev:api` on its own is enough to try the built site. Use `dev:app` as well when changing files in `src/`.

## Where things are

| Folder | What it holds |
|---|---|
| `src/pages/` | Public pages: home, about, books, reader, quiz, stories and articles, videos, contact |
| `src/admin/` | The admin studio at `/admin`: posts, books, quiz, bulk upload, media, enquiries, subscribers, backup |
| `src/components/`, `src/lib/` | Shared parts: header, footer, search, video player, forms, API helpers |
| `shared/registry.js` | Sections, categories, menu and URL rules, used by both the app and the functions |
| `functions/` | The API, admin sign-in, sitemap and page titles for search engines |
| `lib/` | Server helpers: auth, database models, HTML cleaning, email, migrations |
| `migrations/` | Database tables and starter content |
| `public/` | Images, fonts, `_headers` and `_redirects`, copied into `dist/` as they are |

Adding a content section in `shared/registry.js` also means adding `"/<section>/*"` to `run_worker_first` in `wrangler.toml`. The build stops with a message if it is missing.

## Tests

```bash
npx playwright install chromium    # first time only
npm test                           # builds, starts scripts/local-server.mjs on port 5599, runs tests/
```

The tests use a fresh in-memory database and a throwaway local admin account defined in `playwright.config.js`. That account is never used in production.

## Backups

In the admin, go to **Backup & Settings → Download backup** for a JSON copy of all content and enquiries. **Restore** in the same tab re-imports books, stories, articles and quiz questions.

Uploaded files stay in R2. To copy them too, use `npx wrangler r2 object get` or the Cloudflare dashboard.
