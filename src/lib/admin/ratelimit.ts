/**
 * محدودیت نرخ ورود — لایه‌ی DB-based
 * -------------------------------------------------------------------------
 * Workers ایزوله‌های زیادی دارد و حافظه‌ی هر ایزوله مشترک نیست؛ پس شمارنده
 * در D1 نگه داشته می‌شود. هر ورود (موفق یا ناموفق) یک ردیف ثبت می‌کند و
 * پنجره‌ی زمانی روی `at` (epoch ms) فیلتر می‌شود.
 *
 * سیاست:
 *   • ۵ تلاش ناموفق در ۱۵ دقیقه برای یک «کلید» → قفل موقت
 *   • کلید = `ip:<address>` و `user:<username>` (هر دو جدا بررسی می‌شوند)
 *   • ورود موفق، شمارنده‌ی همان کلیدها را صفر می‌کند
 */

import type { Env } from "../types";

export const WINDOW_MS = 15 * 60 * 1000;
export const MAX_ATTEMPTS = 5;

export interface RateLimitResult {
  allowed: boolean;
  /** ثانیه‌های باقی‌مانده تا آزاد شدن (برای هدر Retry-After) */
  retryAfter?: number;
  remaining?: number;
}

/** شمارش تلاش‌های ناموفق اخیر برای یک کلید */
export async function checkRateLimit(env: Env, keys: string[]): Promise<RateLimitResult> {
  const since = Date.now() - WINDOW_MS;
  let worst: RateLimitResult = { allowed: true, remaining: MAX_ATTEMPTS };

  for (const key of keys) {
    const row = await env.DB.prepare(
      `SELECT COUNT(*) AS n, MIN(at) AS first_at
       FROM login_attempts WHERE bucket = ? AND at >= ? AND ok = 0`,
    )
      .bind(key, since)
      .first<{ n: number; first_at: number | null }>();

    const n = row?.n ?? 0;
    if (n >= MAX_ATTEMPTS) {
      const firstAt = row?.first_at ?? Date.now();
      const retryAfter = Math.max(1, Math.ceil((firstAt + WINDOW_MS - Date.now()) / 1000));
      if (retryAfter > (worst.retryAfter ?? 0)) worst = { allowed: false, retryAfter, remaining: 0 };
    } else {
      const remaining = Math.min(worst.remaining ?? MAX_ATTEMPTS, MAX_ATTEMPTS - n);
      worst = { allowed: worst.allowed, ...(worst.retryAfter ? { retryAfter: worst.retryAfter } : {}), remaining };
    }
  }

  return worst;
}

/** ثبت یک تلاش (ok=0 ناموفق، ok=1 موفق) */
export async function recordAttempt(env: Env, keys: string[], ok: boolean): Promise<void> {
  const now = Date.now();
  const stmt = env.DB.prepare("INSERT INTO login_attempts (bucket, at, ok) VALUES (?, ?, ?)");
  // batch: یک رفت‌وبرگشت برای همه‌ی کلیدها
  await env.DB.batch(keys.map((key) => stmt.bind(key, now, ok ? 1 : 0)));
}

/** صفر کردن شمارنده‌ها پس از ورود موفق */
export async function clearAttempts(env: Env, keys: string[]): Promise<void> {
  const stmt = env.DB.prepare("DELETE FROM login_attempts WHERE bucket = ?");
  await env.DB.batch(keys.map((key) => stmt.bind(key)));
}

/** پاک‌سازی ردیف‌های کهنه — جلوگیری از رشد بی‌پایان جدول */
export async function pruneAttempts(env: Env): Promise<void> {
  await env.DB.prepare("DELETE FROM login_attempts WHERE at < ?").bind(Date.now() - 24 * 60 * 60 * 1000).run();
}

/** کلیدهای rate-limit برای یک درخواست ورود */
export function attemptKeys(ip: string, username: string): string[] {
  const keys = [`ip:${ip}`];
  if (username) keys.push(`user:${username.toLowerCase()}`);
  return keys;
}

/** آی‌پی کلاینت از هدرهای Cloudflare با fallback امن */
export function clientIp(headers: Headers): string {
  return (
    headers.get("CF-Connecting-IP") ??
    headers.get("X-Real-IP") ??
    headers.get("X-Forwarded-For")?.split(",")[0]?.trim() ??
    "unknown"
  );
}
