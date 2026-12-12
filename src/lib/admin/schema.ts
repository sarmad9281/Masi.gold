/**
 * نگهبان شمای پنل — idempotent و ارزان
 * -------------------------------------------------------------------------
 * مایگریشن 0005 را D1 فقط یک بار اجرا می‌کند، ولی دو حالت واقعی وجود دارد که
 * می‌تواند شمای نیمه‌کاره بگذارد: اجرای دستی فایل، یا rollback ناقص.
 * این تابع در اولین درخواست پنل، وجود ستون/جدول‌ها را تأیید می‌کند و اگر
 * چیزی کم بود با دستورهای IF NOT EXISTS همان مایگریشن را تکمیل می‌کند.
 *
 * عمداً ALTER TABLE برای ستون `role` اینجا تکرار نمی‌شود: SQLite از
 * `ADD COLUMN IF NOT EXISTS` پشتیبانی نمی‌کند و تکرارش خطا می‌دهد. به‌جایش
 * فقط «وجود» ستون بررسی می‌شود و در صورت نبود، خطای واضح لاگ می‌شود.
 */

import type { Env } from "../types";

let ensured: Promise<boolean> | null = null;

const TABLES: ReadonlyArray<{ name: string; sql: string }> = [
  {
    name: "analytics_daily",
    sql: `CREATE TABLE IF NOT EXISTS analytics_daily (
      day TEXT NOT NULL, kind TEXT NOT NULL, path TEXT NOT NULL,
      product_id INTEGER, hits INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
      PRIMARY KEY (day, kind, path))`,
  },
  {
    name: "login_attempts",
    sql: `CREATE TABLE IF NOT EXISTS login_attempts (
      id INTEGER PRIMARY KEY AUTOINCREMENT, bucket TEXT NOT NULL,
      at INTEGER NOT NULL, ok INTEGER NOT NULL DEFAULT 0)`,
  },
  {
    name: "admin_sessions",
    sql: `CREATE TABLE IF NOT EXISTS admin_sessions (
      id TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
      role TEXT NOT NULL, created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL,
      user_agent TEXT, revoked_at INTEGER)`,
  },
];

const INDEXES: readonly string[] = [
  "CREATE INDEX IF NOT EXISTS idx_admin_users_role ON admin_users (role)",
  "CREATE INDEX IF NOT EXISTS idx_analytics_daily_day ON analytics_daily (day, kind)",
  "CREATE INDEX IF NOT EXISTS idx_analytics_daily_prod ON analytics_daily (product_id, day)",
  "CREATE INDEX IF NOT EXISTS idx_login_attempts_bucket ON login_attempts (bucket, at)",
  "CREATE INDEX IF NOT EXISTS idx_admin_sessions_user ON admin_sessions (user_id, expires_at)",
];

/**
 * یک‌بار در طول عمر ایزوله اجرا می‌شود.
 * خروجی: true اگر شمای پنل قابل استفاده باشد.
 */
export function ensureAdminSchema(env: Env): Promise<boolean> {
  if (!ensured) ensured = run(env);
  return ensured;
}

async function run(env: Env): Promise<boolean> {
  try {
    // ستون role باید وجود داشته باشد؛ اگر نداشته باشد پنل‌ها قابل استفاده نیستند
    const cols = await env.DB.prepare("PRAGMA table_info(admin_users)").all<{ name: string }>();
    const hasRole = (cols.results ?? []).some((c) => c.name === "role");
    if (!hasRole) {
      console.error("[admin] ستون admin_users.role پیدا نشد — مایگریشن 0005 اجرا نشده است.");
      ensured = null; // اجازه‌ی تلاش دوباره در request بعدی
      return false;
    }

    for (const table of TABLES) {
      await env.DB.prepare(table.sql).run();
    }
    for (const index of INDEXES) {
      await env.DB.prepare(index).run();
    }
    await env.DB.prepare(
      "INSERT INTO settings (key, value) VALUES ('site_locked','0') ON CONFLICT(key) DO NOTHING",
    ).run();
    return true;
  } catch (error) {
    console.error("[admin] ensureAdminSchema failed:", error);
    ensured = null;
    return false;
  }
}

/** فقط برای تست‌ها — کش را پاک می‌کند */
export function resetSchemaCache(): void {
  ensured = null;
}
