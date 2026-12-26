-- Ozbekistan'i Kesfedin: editoryal modul. Yalniz ekler; mevcut tablolara dokunmaz. Geri alma: migrations/rollback/0002_explore_down.sql
CREATE TABLE IF NOT EXISTS xp_groups (
  id TEXT PRIMARY KEY, type TEXT NOT NULL CHECK (type IN ('hub','category','article')), category_id TEXT, sort INTEGER NOT NULL DEFAULT 0,
  review_days INTEGER NOT NULL, owner_role TEXT NOT NULL DEFAULT 'editor', status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','review','approved','published','blocked','recheck')),
  checked_at TEXT NOT NULL, published_at TEXT, updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS xp_translations (
  group_id TEXT NOT NULL REFERENCES xp_groups(id), locale TEXT NOT NULL CHECK (locale IN ('tr','en','ru','uz')), url TEXT NOT NULL, title TEXT NOT NULL, description TEXT NOT NULL,
  body TEXT NOT NULL, hash TEXT NOT NULL, revision INTEGER NOT NULL DEFAULT 1, editorial_status TEXT NOT NULL DEFAULT 'pending', translation_status TEXT NOT NULL DEFAULT 'pending', source_status TEXT NOT NULL DEFAULT 'pending',
  PRIMARY KEY (group_id, locale), UNIQUE (locale, url)
);
CREATE INDEX IF NOT EXISTS idx_xp_url ON xp_translations(url);
CREATE TABLE IF NOT EXISTS xp_sources (
  id TEXT PRIMARY KEY, url TEXT NOT NULL, publisher TEXT NOT NULL, title TEXT NOT NULL, lang TEXT, period TEXT, claim TEXT, checked_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'verified' CHECK (status IN ('verified','changed','unreachable','unverified')), last_run TEXT, last_http INTEGER, body_hash TEXT
);
CREATE TABLE IF NOT EXISTS xp_group_sources (group_id TEXT NOT NULL REFERENCES xp_groups(id), source_id TEXT NOT NULL REFERENCES xp_sources(id), PRIMARY KEY (group_id, source_id));
CREATE TABLE IF NOT EXISTS xp_assets (id TEXT PRIMARY KEY, group_id TEXT, page TEXT NOT NULL, author TEXT NOT NULL, license TEXT NOT NULL, license_url TEXT NOT NULL, acquired_at TEXT NOT NULL, rights TEXT NOT NULL DEFAULT 'verified', alt TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS xp_links (group_id TEXT NOT NULL REFERENCES xp_groups(id), kind TEXT NOT NULL, target TEXT NOT NULL, PRIMARY KEY (group_id, kind, target));
CREATE TABLE IF NOT EXISTS xp_revisions (
  id INTEGER PRIMARY KEY AUTOINCREMENT, group_id TEXT NOT NULL, locale TEXT, version INTEGER NOT NULL, prev INTEGER, actor TEXT NOT NULL, at TEXT NOT NULL, action TEXT NOT NULL, reason TEXT, snapshot TEXT
);
CREATE INDEX IF NOT EXISTS idx_xp_rev ON xp_revisions(group_id, id DESC);
CREATE TABLE IF NOT EXISTS xp_tasks (
  id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL, dedupe TEXT NOT NULL, group_id TEXT, source_id TEXT, due TEXT NOT NULL, priority INTEGER NOT NULL DEFAULT 2, status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','waiting_provider','done')), role TEXT NOT NULL DEFAULT 'editor', detail TEXT, created_at TEXT NOT NULL, closed_at TEXT, closed_by TEXT
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_xp_task_open ON xp_tasks(dedupe) WHERE status <> 'done';
CREATE INDEX IF NOT EXISTS idx_xp_task_due ON xp_tasks(status, due);
CREATE TABLE IF NOT EXISTS xp_misses (lang TEXT NOT NULL, term TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 1, last_day TEXT NOT NULL, PRIMARY KEY (lang, term));
