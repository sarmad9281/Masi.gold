/**
 * داده‌گزارش — beacon سبک first-party + تجمیع روزانه
 * -------------------------------------------------------------------------
 * نوشتن خام ممنوع است (حجم D1): هر beacon مستقیماً به یک upsert تبدیل می‌شود
 *   hits = hits + 1  روی (day, kind, path)
 *
 * مسیرها نرمال می‌شوند تا کاردینالیتی منفجر نشود:
 *   /products/plaque-ghalb-1  →  /products/:slug   (+ product_id)
 *   /shop?category=plaque      →  /shop
 *   /collections/necklace      →  /collections/:slug
 */

import type { Env } from "../types";

export const ANALYTICS_KINDS = ["view", "product_view", "inquiry_click"] as const;
export type AnalyticsKind = (typeof ANALYTICS_KINDS)[number];

export function isAnalyticsKind(value: unknown): value is AnalyticsKind {
  return typeof value === "string" && (ANALYTICS_KINDS as readonly string[]).includes(value);
}

/** تاریخ UTC به شکل YYYY-MM-DD */
export function utcDay(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

/**
 * نرمال‌سازی مسیر.
 * ورودی نامطمئن است (از مرورگر) — هر چیز غیرمنتظره به "/" تبدیل می‌شود.
 */
export function normalizePath(rawPath: string): { path: string; productSlug: string | null } {
  let path = String(rawPath ?? "/").split("?")[0]!.split("#")[0]!;
  if (!path.startsWith("/")) path = `/${path}`;
  // فقط کاراکترهای امن مسیر (فارسی/لاتین/رقم/-/_/)
  path = path.replace(/[^\p{L}\p{N}\-_/]/gu, "").slice(0, 200) || "/";

  const productMatch = /^\/products\/([\p{L}\p{N}\-_]+)$/u.exec(path);
  if (productMatch) return { path: "/products/:slug", productSlug: productMatch[1] ?? null };

  if (/^\/collections\/[\p{L}\p{N}\-_]+$/u.test(path)) return { path: "/collections/:slug", productSlug: null };

  // اعداد صفحه‌بندی/شناسه‌ها را پاک کن تا کاردینالیتی پایین بماند
  return { path: path.replace(/\/\d+(?=\/|$)/g, "/:n"), productSlug: null };
}

/** ثبت یک رویداد (قفل‌شده در برابر خطا — تحلیل هرگز نباید صفحه را بشکند) */
export async function recordEvent(
  env: Env,
  kind: AnalyticsKind,
  rawPath: string,
  productId: number | null = null,
): Promise<void> {
  try {
    const { path } = normalizePath(rawPath);
    const day = utcDay();
    // productId فقط برای kindهای محصولی؛ کلید تجمیع شامل مسیر است
    const rowPath = productId ? `${path}#${productId}` : path;

    await env.DB.prepare(
      `INSERT INTO analytics_daily (day, kind, path, product_id, hits, updated_at)
       VALUES (?, ?, ?, ?, 1, ?)
       ON CONFLICT(day, kind, path) DO UPDATE SET
         hits = hits + 1,
         updated_at = excluded.updated_at`,
    )
      .bind(day, kind, rowPath, productId, new Date().toISOString())
      .run();
  } catch (error) {
    // عمداً فقط لاگ — شکست تحلیل نباید تجربه‌ی کاربر را خراب کند
    console.error("[analytics] recordEvent failed:", error);
  }
}

/* ---------- خواندن برای پنل مالک ---------- */

export interface DayTotals {
  day: string;
  views: number;
  productViews: number;
  inquiryClicks: number;
}

export interface TopPage {
  path: string;
  hits: number;
}

export interface TopProduct {
  productId: number | null;
  title: string;
  views: number;
  inquiries: number;
}

/** بازه‌ی روزها [from, to] بر حسب UTC */
export function rangeDays(days: number, today = new Date()): { from: string; to: string } {
  const to = utcDay(today);
  const start = new Date(today.getTime() - (days - 1) * 24 * 60 * 60 * 1000);
  return { from: utcDay(start), to };
}

/** جمع کل هر نوع رویداد در بازه */
export async function totalsForRange(env: Env, from: string, to: string): Promise<{
  views: number;
  productViews: number;
  inquiryClicks: number;
}> {
  const row = await env.DB.prepare(
    `SELECT
       COALESCE(SUM(CASE WHEN kind = 'view' THEN hits END), 0) AS views,
       COALESCE(SUM(CASE WHEN kind = 'product_view' THEN hits END), 0) AS product_views,
       COALESCE(SUM(CASE WHEN kind = 'inquiry_click' THEN hits END), 0) AS inquiry_clicks
     FROM analytics_daily WHERE day BETWEEN ? AND ?`,
  )
    .bind(from, to)
    .first<{ views: number; product_views: number; inquiry_clicks: number }>();

  return {
    views: row?.views ?? 0,
    productViews: row?.product_views ?? 0,
    inquiryClicks: row?.inquiry_clicks ?? 0,
  };
}

/** سری روزانه — برای نمودار میله‌ای ساده */
export async function dailySeries(env: Env, from: string, to: string): Promise<DayTotals[]> {
  const result = await env.DB.prepare(
    `SELECT day,
       COALESCE(SUM(CASE WHEN kind = 'view' THEN hits END), 0) AS views,
       COALESCE(SUM(CASE WHEN kind = 'product_view' THEN hits END), 0) AS product_views,
       COALESCE(SUM(CASE WHEN kind = 'inquiry_click' THEN hits END), 0) AS inquiry_clicks
     FROM analytics_daily WHERE day BETWEEN ? AND ?
     GROUP BY day ORDER BY day ASC`,
  )
    .bind(from, to)
    .all<{ day: string; views: number; product_views: number; inquiry_clicks: number }>();

  return (result.results ?? []).map((r) => ({
    day: r.day,
    views: r.views,
    productViews: r.product_views,
    inquiryClicks: r.inquiry_clicks,
  }));
}

/** صفحات پربازدید (بدون مسیرهای محصول — آن‌ها گزارش جدا دارند) */
export async function topPages(env: Env, from: string, to: string, limit = 8): Promise<TopPage[]> {
  const result = await env.DB.prepare(
    `SELECT path, SUM(hits) AS hits FROM analytics_daily
     WHERE day BETWEEN ? AND ? AND kind = 'view' AND product_id IS NULL
     GROUP BY path ORDER BY hits DESC, path ASC LIMIT ?`,
  )
    .bind(from, to, Math.min(Math.max(limit, 1), 50))
    .all<{ path: string; hits: number }>();
  return result.results ?? [];
}

/** محصولات پربازدید + تعداد استعلام هر کدام */
export async function topProducts(env: Env, from: string, to: string, limit = 8): Promise<TopProduct[]> {
  const result = await env.DB.prepare(
    `SELECT d.product_id,
            COALESCE(p.title_fa, 'حذف‌شده') AS title,
            COALESCE(SUM(CASE WHEN d.kind = 'product_view' THEN d.hits END), 0) AS views,
            COALESCE(SUM(CASE WHEN d.kind = 'inquiry_click' THEN d.hits END), 0) AS inquiries
     FROM analytics_daily d
     LEFT JOIN products p ON p.id = d.product_id
     WHERE d.day BETWEEN ? AND ? AND d.product_id IS NOT NULL
     GROUP BY d.product_id
     ORDER BY views DESC, inquiries DESC
     LIMIT ?`,
  )
    .bind(from, to, Math.min(Math.max(limit, 1), 50))
    .all<{ product_id: number | null; title: string; views: number; inquiries: number }>();

  return (result.results ?? []).map((r) => ({
    productId: r.product_id,
    title: r.title,
    views: r.views,
    inquiries: r.inquiries,
  }));
}

/** تعداد کل استعلام‌های کلیک‌شده برای یک محصول (کل تاریخ) */
export async function inquiryCountForProduct(env: Env, productId: number): Promise<number> {
  const row = await env.DB.prepare(
    `SELECT COALESCE(SUM(hits), 0) AS n FROM analytics_daily
     WHERE kind = 'inquiry_click' AND product_id = ?`,
  )
    .bind(productId)
    .first<{ n: number }>();
  return row?.n ?? 0;
}

/** پاک‌سازی ردیف‌های قدیمی‌تر از N روز (اختیاری، از پنل مالک) */
export async function pruneAnalytics(env: Env, keepDays = 400): Promise<void> {
  const cutoff = utcDay(new Date(Date.now() - keepDays * 24 * 60 * 60 * 1000));
  await env.DB.prepare("DELETE FROM analytics_daily WHERE day < ?").bind(cutoff).run();
}
