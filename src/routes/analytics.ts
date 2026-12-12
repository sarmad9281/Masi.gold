/**
 * API رویداد‌نگاری — beacon سبک first-party
 * -------------------------------------------------------------------------
 * POST /api/events
 *   body: application/json  { kind, path, productId? }
 *   یا sendBeacon با Content-Type text/plain (sendBeacon نوع را محدود می‌کند)
 *
 * قواعد:
 *   • هیچ داده‌ی شخصی ذخیره نمی‌شود (نه IP، نه UA، نه شناسه‌ی کوکی)
 *   • همیشه ۲۰۴ برمی‌گرداند (حتی خطا) تا هرگز تجربه‌ی کاربر را نشکند
 *   • محدودیت نرخ نرم: بیش از ۶۰ رویداد در دقیقه از یک IP → نادیده گرفته می‌شود
 *     (شمارش در حافظه‌ی ایزوله؛ تحلیل تقریبی کافی است و روی D1 نمی‌نویسیم)
 */

import { Hono } from "hono";
import type { Env } from "../lib/types";
import { isAnalyticsKind, recordEvent } from "../lib/admin/analytics";

/** پنجره‌ی ساده‌ی ضد اسپم در حافظه — per-isolate */
const buckets = new Map<string, { count: number; resetAt: number }>();
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 60;

function allow(ip: string): boolean {
  const now = Date.now();
  const current = buckets.get(ip);
  if (!current || now > current.resetAt) {
    buckets.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    // جلوگیری از رشد بی‌پایان نقشه
    if (buckets.size > 5000) buckets.clear();
    return true;
  }
  if (current.count >= MAX_PER_WINDOW) return false;
  current.count += 1;
  return true;
}

function clientIp(headers: Headers): string {
  return headers.get("CF-Connecting-IP") ?? "unknown";
}

export function buildAnalyticsRoutes() {
  const events = new Hono<{ Bindings: Env }>();

  events.post("/events", async (c) => {
    // همیشه ۲۰۴ — حتی اگر داده معتبر نبود
    const noContent = () => c.body(null, 204);

    const ip = clientIp(c.req.raw.headers);
    if (!allow(ip)) return noContent();

    let payload: unknown = null;
    try {
      const text = await c.req.text();
      if (text && text.length <= 2000) payload = JSON.parse(text);
    } catch {
      return noContent();
    }

    if (!payload || typeof payload !== "object") return noContent();

    const body = payload as { kind?: unknown; path?: unknown; productId?: unknown };
    if (!isAnalyticsKind(body.kind)) return noContent();

    const path = typeof body.path === "string" ? body.path.slice(0, 200) : "/";
    const productId =
      typeof body.productId === "number" && Number.isInteger(body.productId) && body.productId > 0
        ? body.productId
        : null;

    // قفل سایت: رویدادهای بازدیدکننده در حالت تعمیرات ثبت نمی‌شوند
    await recordEvent(c.env, body.kind, path, productId);

    return noContent();
  });

  events.notFound((c) => c.json({ error: "not_found" }, 404));

  return events;
}
