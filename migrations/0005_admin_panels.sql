-- Masi.gold — phase 4: admin roles, site lock, analytics
-- Spec: docs/07-admin-panels.md · tasks/phase-4-admin.md
--
-- Idempotency: D1 records applied files in `d1_migrations` and never re-runs
-- them, so the one non-guardable statement below (SQLite has no
-- `ALTER TABLE ... ADD COLUMN IF NOT EXISTS`) executes exactly once. Every
-- other statement is idempotent, and `ensureAdminSchema()` (src/lib/admin/
-- schema.ts) re-asserts the column and tables at boot, so a partially applied
-- or manually re-run file can never leave the panels broken.

PRAGMA foreign_keys = ON;

-- ---------------------------------------------------------------------------
-- 1) admin role: `client` (employer) | `owner` (business owner)
-- ---------------------------------------------------------------------------
ALTER TABLE admin_users ADD COLUMN role TEXT NOT NULL DEFAULT 'client'
  CHECK (role IN ('client', 'owner'));

CREATE INDEX IF NOT EXISTS idx_admin_users_role ON admin_users (role);

-- ---------------------------------------------------------------------------
-- 2) bootstrap admins
-- ---------------------------------------------------------------------------
-- Password hashes are NOT seeded here: PBKDF2-SHA256 with a random salt cannot
-- be produced in SQL. '!' is an unusable placeholder that never matches any
-- hash. Real passwords come from `npm run db:seed:admin` or the one-time
-- /admin/setup form, which only works while every account is a placeholder.
INSERT INTO admin_users (username, password_hash, role)
VALUES ('owner', '!', 'owner')
ON CONFLICT(username) DO NOTHING;

INSERT INTO admin_users (username, password_hash, role)
VALUES ('client', '!', 'client')
ON CONFLICT(username) DO NOTHING;

-- ---------------------------------------------------------------------------
-- 3) new setting: site lock (0 = open, 1 = maintenance)
-- ---------------------------------------------------------------------------
INSERT INTO settings (key, value) VALUES ('site_locked', '0') ON CONFLICT(key) DO NOTHING;

-- ---------------------------------------------------------------------------
-- 4) analytics_daily — daily rollup, one row per (day, kind, path)
-- ---------------------------------------------------------------------------
-- Raw hits are never stored: each beacon is folded straight into a counter, so
-- D1 write volume stays flat (spec §"داده‌گزارش"). `kind` is one of
-- view | product_view | inquiry_click. `path` is the normalised route, or
-- 'product:<id>' for product-scoped rows.
CREATE TABLE IF NOT EXISTS analytics_daily (
  day        TEXT NOT NULL,             -- YYYY-MM-DD (UTC)
  kind       TEXT NOT NULL,
  path       TEXT NOT NULL,
  product_id INTEGER,
  hits       INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (day, kind, path)
);

CREATE INDEX IF NOT EXISTS idx_analytics_daily_day  ON analytics_daily (day, kind);
CREATE INDEX IF NOT EXISTS idx_analytics_daily_prod ON analytics_daily (product_id, day);

-- ---------------------------------------------------------------------------
-- 5) login_attempts — rate-limit bucket shared across all isolates
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS login_attempts (
  id     INTEGER PRIMARY KEY AUTOINCREMENT,
  bucket TEXT NOT NULL,                 -- "ip:1.2.3.4" | "user:owner"
  at     INTEGER NOT NULL,              -- epoch ms
  ok     INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_login_attempts_bucket ON login_attempts (bucket, at);

-- ---------------------------------------------------------------------------
-- 6) admin_sessions — signed cookie + revocable server-side record
-- ---------------------------------------------------------------------------
-- Sessions live in D1 so that logout, password changes, and the site lock can
-- invalidate them immediately. `id` is sha256(token); the raw token is never
-- stored.
CREATE TABLE IF NOT EXISTS admin_sessions (
  id         TEXT PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  role       TEXT NOT NULL,
  created_at INTEGER NOT NULL,          -- epoch ms
  expires_at INTEGER NOT NULL,
  user_agent TEXT,
  revoked_at INTEGER
);

CREATE INDEX IF NOT EXISTS idx_admin_sessions_user ON admin_sessions (user_id, expires_at);
