-- ============================================================================
-- PVSRV platform — Cloudflare D1 schema
-- Apply with:  npx wrangler d1 migrations apply pvsrv-db --remote
-- ============================================================================

-- Books catalogue
CREATE TABLE IF NOT EXISTS books (
  id          TEXT PRIMARY KEY,
  slug        TEXT NOT NULL UNIQUE,
  title       TEXT NOT NULL,
  subtitle    TEXT NOT NULL DEFAULT '',
  author      TEXT NOT NULL DEFAULT 'PVS Ravindra Varma',
  category    TEXT NOT NULL DEFAULT '',
  pages       TEXT NOT NULL DEFAULT '',
  cover       TEXT NOT NULL DEFAULT '',
  pdf_url     TEXT NOT NULL DEFAULT '',
  buy_url     TEXT NOT NULL DEFAULT '',
  synopsis    TEXT NOT NULL DEFAULT '',
  chapters    TEXT NOT NULL DEFAULT '[]',   -- JSON array of strings
  points      TEXT NOT NULL DEFAULT '[]',   -- JSON array of strings
  status      TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'scheduled', 'draft')),
  sort_order  INTEGER NOT NULL DEFAULT 0,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- Every text item: stories, blogs, publications, knowledge, community posts.
-- `section` and `category` match content/registry.js.
CREATE TABLE IF NOT EXISTS content_items (
  id          TEXT PRIMARY KEY,
  section     TEXT NOT NULL,
  category    TEXT NOT NULL,
  slug        TEXT NOT NULL,
  title       TEXT NOT NULL,
  subtitle    TEXT NOT NULL DEFAULT '',
  excerpt     TEXT NOT NULL DEFAULT '',
  body        TEXT NOT NULL DEFAULT '',     -- sanitised HTML
  image       TEXT NOT NULL DEFAULT '',
  author      TEXT NOT NULL DEFAULT 'PVS Ravindra Varma',
  author_role TEXT NOT NULL DEFAULT '',
  tags        TEXT NOT NULL DEFAULT '[]',   -- JSON array of strings
  read_time   TEXT NOT NULL DEFAULT '',
  age_group   TEXT NOT NULL DEFAULT '',
  date        TEXT NOT NULL DEFAULT '',     -- YYYY-MM-DD or YYYY-MM (sort key)
  featured    INTEGER NOT NULL DEFAULT 0,
  status      TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'draft', 'scheduled')),
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (section, category, slug)
);
CREATE INDEX IF NOT EXISTS content_items_listing ON content_items (section, category, status, date DESC);

-- Quiz bank: 'mcq' uses options + correct_idx, 'qa' uses answer_text
CREATE TABLE IF NOT EXISTS quiz_questions (
  id          TEXT PRIMARY KEY,
  format      TEXT NOT NULL DEFAULT 'mcq' CHECK (format IN ('mcq', 'qa')),
  question    TEXT NOT NULL,
  options     TEXT NOT NULL DEFAULT '[]',   -- JSON array of strings
  correct_idx INTEGER,
  answer_text TEXT,
  explanation TEXT NOT NULL DEFAULT '',
  category    TEXT NOT NULL DEFAULT 'general',
  quiz_set    TEXT NOT NULL DEFAULT '',
  difficulty  TEXT NOT NULL DEFAULT '',
  status      TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'draft')),
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (category, question)               -- re-importing a sheet updates instead of duplicating
);
CREATE INDEX IF NOT EXISTS quiz_questions_listing ON quiz_questions (status, category);

-- Contact form enquiries (private: admin only)
CREATE TABLE IF NOT EXISTS inquiries (
  id           TEXT PRIMARY KEY,
  name         TEXT NOT NULL,
  email        TEXT NOT NULL,
  phone        TEXT NOT NULL DEFAULT '',
  organization TEXT NOT NULL DEFAULT '',
  designation  TEXT NOT NULL DEFAULT '',
  topic        TEXT NOT NULL DEFAULT '',
  timeline     TEXT NOT NULL DEFAULT '',
  message      TEXT NOT NULL,
  status       TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'responded', 'archived')),
  created_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS inquiries_created ON inquiries (created_at DESC);

-- Newsletter subscribers (private: admin only)
CREATE TABLE IF NOT EXISTS subscribers (
  id          TEXT PRIMARY KEY,
  email       TEXT NOT NULL UNIQUE COLLATE NOCASE,
  name        TEXT NOT NULL DEFAULT '',
  source      TEXT NOT NULL DEFAULT '',
  status      TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'unsubscribed')),
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- Uploaded files (images, PDFs) stored in the R2 bucket bound as MEDIA
CREATE TABLE IF NOT EXISTS media (
  id           TEXT PRIMARY KEY,
  kind         TEXT NOT NULL CHECK (kind IN ('image', 'pdf')),
  r2_key       TEXT NOT NULL UNIQUE,
  url          TEXT NOT NULL,
  title        TEXT NOT NULL DEFAULT '',
  filename     TEXT NOT NULL DEFAULT '',
  content_type TEXT NOT NULL DEFAULT '',
  size         INTEGER NOT NULL DEFAULT 0,
  width        INTEGER,
  height       INTEGER,
  pages        INTEGER,
  category     TEXT NOT NULL DEFAULT '',
  description  TEXT NOT NULL DEFAULT '',
  author       TEXT NOT NULL DEFAULT '',
  cover_url    TEXT NOT NULL DEFAULT '',
  status       TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'draft')),
  created_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS media_kind ON media (kind, created_at DESC);

-- Admin sessions (only the SHA-256 of each token is stored)
CREATE TABLE IF NOT EXISTS sessions (
  token_hash  TEXT PRIMARY KEY,
  email       TEXT NOT NULL,
  created_at  TEXT NOT NULL,
  expires_at  TEXT NOT NULL
);

-- Fixed-window counters for login / contact / subscribe throttling
CREATE TABLE IF NOT EXISTS rate_limits (
  key          TEXT NOT NULL,
  window_start INTEGER NOT NULL,
  count        INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (key, window_start)
);
