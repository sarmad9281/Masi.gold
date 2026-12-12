/**
 * احراز هویت و نگهبان نقش — مشترک بین دو پنل
 * -------------------------------------------------------------------------
 * قاعده‌ی اسپک: «هر روت‌پنل فقط نقش خودش را قبول می‌کند
 *                (/admin فقط client، /owner فقط owner)»
 *
 * پیاده‌سازی: یک guard واحد که نقش مورد انتظار را می‌گیرد و هر نقش دیگری را
 * با صفحه‌ی «دسترسی غیرمجاز» (۴۰۳) رد می‌کند — نه ریدایرکت به لاگین، چون
 * کاربر واقعاً لاگین است و باید بفهمد حسابش برای این پنل نیست.
 *
 * نکته‌ی امنیتی: هیچ‌جا به `next` (آدرس بازگشت) اعتماد نمی‌کنیم مگر اینکه
 * با اسلش شروع شود و «//» نباشد (جلوگیری از open redirect).
 */

import type { Context, Env as HonoEnv, Next } from "hono";
import type { Env, SiteSettings } from "../lib/types";
import { CREDIT_SETTINGS_FALLBACK } from "../lib/credit";
import { getSession, type AdminRole, type SessionInfo } from "../lib/admin/session";
import { ensureAdminSchema } from "../lib/admin/schema";
import { AdminLoginPage, AdminRoleMismatchPage } from "../components/admin-login";
import { getSettingsCached } from "../lib/settings-cache";

/** مبنا و برچسب هر نقش */
export const ROLE_BASE: Record<AdminRole, string> = { client: "/admin", owner: "/owner" };
export const ROLE_LABEL: Record<AdminRole, string> = { client: "پنل کارفرما", owner: "پنل مالک" };

import type { AdminContext } from "./admin-auth-types";
export type { AdminContext };

/** آیا آدرس بازگشت امن است؟ فقط مسیر داخلی */
export function safeNextPath(raw: string | undefined | null, fallback: string): string {
  if (!raw) return fallback;
  const value = String(raw).trim();
  if (!value.startsWith("/") || value.startsWith("//")) return fallback;
  if (/[\r\n]/.test(value)) return fallback;
  return value.slice(0, 300);
}

/**
 * نگهبان پنل — یک بار برای همه‌ی روت‌های محافظت‌شده.
 * ۱) شمای پنل را تأیید می‌کند (idempotent)
 * ۲) سشن را می‌خواند
 * ۳) نقش را تطبیق می‌دهد
 */
export function requireRole(role: AdminRole) {
  return async (c: Context<AdminContext>, next: Next) => {
    await ensureAdminSchema(c.env);

    const session = await getSession(c);

    if (!session) {
      // API: پاسخ JSON، صفحه: ریدایرکت به لاگین همان نقش
      if (isApiRequest(c)) {
        return c.json({ error: "unauthorised", message: "برای دسترسی باید وارد شوید." }, 401);
      }
      const loginUrl = `${ROLE_BASE[role]}/login?next=${encodeURIComponent(c.req.path)}`;
      return c.redirect(loginUrl, 303);
    }

    if (session.role !== role) {
      if (isApiRequest(c)) {
        return c.json({ error: "forbidden", message: "این بخش برای نقش دیگری است." }, 403);
      }
      const settings = await getSettingsCached(c.env).catch(() => null);
      return c.html(
        String(
          AdminRoleMismatchPage({
            settings:
              settings ?? {
                siteName: "Masi.gold",
                siteUrl: "https://Masi.webstudio1.workers.dev",
                whatsappNumber: "",
                instagram: "",
                siteLocked: false,
                ...CREDIT_SETTINGS_FALLBACK,
              },
            requiredRole: role,
            currentRole: session.role,
          }),
        ),
        403,
      );
    }

    c.set("admin", session);
    return next();
  };
}

/** آیا درخواست API است؟ (بر اساس مسیر یا Accept) */
export function isApiRequest<E extends HonoEnv>(c: Context<E>): boolean {
  const path = c.req.path;
  return path.startsWith("/api/") || (c.req.header("Accept") ?? "").includes("application/json");
}

/** ریدایرکت امن به صفحه‌ی بعد از ورود */
export function postLoginPath(role: AdminRole, next: string | undefined): string {
  return safeNextPath(next, ROLE_BASE[role]);
}

/** نمایش فرم ورود (GET) */
export async function renderLogin<E extends HonoEnv>(
  c: Context<E>,
  role: AdminRole,
  opts: { error?: string; username?: string; retryAfter?: number; notice?: string } = {},
): Promise<Response> {
  const env = c.env as unknown as Env;
  const settings = await getSettingsCached(env).catch(() => null);
  const fallback: SiteSettings = {
    siteName: "Masi.gold",
    siteUrl: "https://masi.gold",
    whatsappNumber: "",
    instagram: "masi.gold",
    siteLocked: false,
    ...CREDIT_SETTINGS_FALLBACK,
  };

  const next = c.req.query("next");

  return c.html(
    String(
      AdminLoginPage({
        role,
        settings: settings ?? fallback,
        username: opts.username ?? "",
        ...(opts.error ? { error: opts.error } : {}),
        ...(opts.retryAfter ? { retryAfter: opts.retryAfter } : {}),
        ...(opts.notice ? { notice: opts.notice } : {}),
        ...(next ? { next } : {}),
      }),
    ),
    opts.retryAfter ? 429 : 200,
  );
}
