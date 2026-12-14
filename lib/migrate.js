/**
 * Applies the SQL files in migrations/ to D1 the first time the Worker handles a
 * request, so a fresh deploy sets up its own database (no separate migration step).
 *
 * It uses the same `d1_migrations` table as `wrangler d1 migrations apply`, so the
 * two can be mixed: whichever runs first records the file and the other skips it.
 */
import { MIGRATIONS } from './migrations.generated.js';

let ready = null;

/** Runs pending migrations once per Worker instance. */
export function ensureMigrated(db) {
  if (!ready) ready = migrate(db).catch(err => { ready = null; throw err; });
  return ready;
}

async function migrate(db) {
  await db.prepare(`CREATE TABLE IF NOT EXISTS d1_migrations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE,
    applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP)`).run();
  const { results } = await db.prepare('SELECT name FROM d1_migrations').all();
  const done = new Set((results || []).map(r => r.name));
  for (const m of MIGRATIONS) {
    if (done.has(m.name)) continue;
    // One batch = one transaction: a file is applied completely or not at all.
    const stmts = splitSql(m.sql).map(s => db.prepare(s));
    stmts.push(db.prepare('INSERT OR IGNORE INTO d1_migrations (name) VALUES (?)').bind(m.name));
    await db.batch(stmts);
  }
}

/** Splits a SQL file into statements, ignoring semicolons inside strings and comments. */
export function splitSql(sql) {
  const out = [];
  let cur = '';
  let i = 0;
  const n = sql.length;
  while (i < n) {
    const c = sql[i];
    const next = sql[i + 1];
    if (c === '-' && next === '-') {                       // line comment
      const end = sql.indexOf('\n', i);
      i = end === -1 ? n : end + 1;
      cur += '\n';
    } else if (c === '/' && next === '*') {                // block comment
      const end = sql.indexOf('*/', i + 2);
      i = end === -1 ? n : end + 2;
      cur += ' ';
    } else if (c === "'" || c === '"' || c === '`') {      // quoted text ('' escapes a quote)
      let j = i + 1;
      while (j < n) {
        if (sql[j] === c) {
          if (sql[j + 1] === c) { j += 2; continue; }
          break;
        }
        j++;
      }
      cur += sql.slice(i, j + 1);
      i = j + 1;
    } else if (c === ';') {
      if (cur.trim()) out.push(cur.trim());
      cur = '';
      i++;
    } else {
      cur += c;
      i++;
    }
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}
