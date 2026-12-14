# Deploying on Cloudflare (Pages + D1 + R2)

The site is a React app (built with Vite, in `src/`) plus a small API in `functions/` (Cloudflare Pages Functions). `npm run build` writes the app to `dist/` and adds `dist/_routes.json`, which sends only the API, media, sitemap, admin and content addresses to the functions. Everything else is served straight from the CDN.

| Piece | Cloudflare product | Binding / name |
|---|---|---|
| App and API | Pages + Pages Functions | project `pvsrv` |
| Database (books, stories, articles, quizzes, enquiries, subscribers, file list, sessions) | D1 | `DB` → `pvsrv-db` |
| Uploaded images and PDFs | R2 | `MEDIA` → `pvsrv-media` |

All of it fits in Cloudflare's free tier for a site of this size.

## One-time setup

Run these from the project folder. `npx wrangler login` opens a browser to sign in to Cloudflare.

```bash
npm install
npx wrangler login

# 1. Database
npx wrangler d1 create pvsrv-db
#    copy the printed database_id into wrangler.toml ([[d1_databases]] database_id)
npm run db:migrate:remote          # creates the tables and loads the starter books, articles, videos and quiz questions

# 2. File storage
npx wrangler r2 bucket create pvsrv-media

# 3. Pages project
npx wrangler pages project create pvsrv --production-branch main
```

### Admin sign-in

There is one admin account. The password is stored only as a salted PBKDF2 hash.

```bash
npm run hash-password              # asks for a password (10+ characters), prints the hash
npx wrangler pages secret put ADMIN_EMAIL           --project-name pvsrv
npx wrangler pages secret put ADMIN_PASSWORD_HASH   --project-name pvsrv   # paste the printed hash
```

To change the password later, run `hash-password` again and put the new hash. Existing sessions keep working until they expire (12 hours). Changing `ADMIN_EMAIL` ends them straight away.

### Optional: email alert for each new enquiry

This needs a free [Resend](https://resend.com) account with a verified sending domain.

```bash
npx wrangler pages secret put RESEND_API_KEY  --project-name pvsrv
npx wrangler pages secret put NOTIFY_EMAIL    --project-name pvsrv   # where alerts go
npx wrangler pages secret put MAIL_FROM       --project-name pvsrv   # e.g. "Website <site@your-domain>"
```

Without these, enquiries are still saved and shown in the admin under **Enquiries**.

### Site address

Set `SITE_URL` in `wrangler.toml` to the final address, e.g. `https://www.your-domain.in`. Sitemap, canonical links and share previews use it. Add the custom domain under **Workers & Pages → pvsrv → Custom domains**.

## Deploying

**From this computer:**

```bash
npm run deploy                     # builds dist/ and uploads it with the functions
```

**Or automatically from GitHub:** connect the repository under **Workers & Pages → Create → Pages → Connect to Git**, then set:

- Build command: `npm run build`
- Build output directory: `dist`

The D1/R2 bindings and `SITE_URL` come from `wrangler.toml`. Set the secrets above once in the dashboard or with wrangler.

When a new file appears in `migrations/`, run `npm run db:migrate:remote` before or right after deploying.

## Checking a deployment

- `https://<site>/api/status` should show `"database": true`, `"storage": true` and `"adminLogin": true`.
- `https://<site>/admin` should send you to the sign-in page (`/admin/login`).
- Old addresses such as `/pages/about.html` should forward to the new ones (`/about`).
- After signing in, the studio's top bar should say **Database connected**.

## Running locally

`npm run dev` uses `wrangler pages dev`, which runs Cloudflare's `workerd` runtime.

**On this Windows PC, Smart App Control blocks `workerd.exe`.** Wrangler fails with `spawn UNKNOWN`, and so does `npm run db:migrate:local`. Remote commands (`d1 create`, `migrations apply --remote`, `pages deploy`, `secret put`) are not affected.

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
| `migrations/` | Database tables and starter content |
| `public/` | Images, fonts and other files copied as they are |

## Tests

```bash
npx playwright install chromium    # first time only
npm test                           # builds, starts scripts/local-server.mjs on port 5599, runs tests/
```

The tests use a fresh in-memory database and a throwaway local admin account defined in `playwright.config.js`. That account is never used in production.

## Backups

In the admin, go to **Backup & Settings → Download backup** for a JSON copy of all content and enquiries. **Restore** in the same tab re-imports books, stories, articles and quiz questions.

Uploaded files stay in R2. To copy them too, use `npx wrangler r2 object get` or the Cloudflare dashboard.
