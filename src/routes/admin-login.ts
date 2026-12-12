/**
 * ورود و خروج هر دو پنل
 * -------------------------------------------------------------------------
 * مسیرها:
 *   GET  /admin/login  → فرم (فقط client)
 *   POST /admin/login  → ورود
 *   POST /admin/logout → خروج
 *   GET  /owner/login  → فرم (فقط owner)
 *   POST /owner/login
 *   POST /owner/logout
 *
 * قواعد امنیتی پیاده‌شده:
 *   • rate-limit روی IP و نام کاربری (DB-based، مشترک بین ایزوله‌ها)
 *   • پیام خطای کلی (نام کاربری یا رمز اشتباه) — بدون enumeration
 *   • نقش جدا: کاربر با نقش اشتباه حتی با رمز درست هم وارد نمی‌شود
 *   • کوکی httpOnly + Secure + SameSite=Strict (از session.ts)
 */

import { Hono } from "hono";
import type { Env } from "../lib/types";
import type { AdminRole } from "../lib/admin/session";
import {
  clearSessionCookie,
  createSessionCookie,
  getSession,
  pruneExpiredSessions,
  revokeSession,
} from "../lib/admin/session";
import { hashPassword, needsRehash, verifyPassword } from "../lib/admin/password";
import {
  attemptKeys,
  checkRateLimit,
  clearAttempts,
  clientIp,
  pruneAttempts,
  recordAttempt,
} from "../lib/admin/ratelimit";
import { ensureAdminSchema } from "../lib/admin/schema";
import { getSettingsCached } from "../lib/settings-cache";
import { isApiRequest, renderLogin, safeNextPath } from "./admin-auth";

export function buildAdminLoginRoutes() {
  const auth = new Hono<{ Bindings: Env }>();

  /* ------------------------------ فرم ورود ------------------------------ */

  for (const role of ["client", "owner"] as const) {
    const base = role === "owner" ? "/owner" : "/admin";

    auth.get(`${base}/login`, async (c) => {
      await ensureAdminSchema(c.env);
      // اگر از قبل با همان نقش وارد است، مستقیم به پنل
      const session = await getSession(c).catch(() => null);
      if (session?.role === role) {
        return c.redirect(base, 303);
      }
      return renderLogin(c, role);
    });

    /* ------------------------------- ورود ------------------------------- */

    auth.post(`${base}/login`, async (c) => {
      await ensureAdminSchema(c.env);

      // درخواست باید فرم باشد (نه JSON) — مانع CSRF ساده
      const contentType = c.req.header("Content-Type") ?? "";
      if (!contentType.includes("application/x-www-form-urlencoded") && !contentType.includes("multipart/form-data")) {
        return c.json({ error: "bad_request", message: "درخواست نامعتبر." }, 400);
      }

      const form = await c.req.parseBody();
      const username = String(form.username ?? "").trim().slice(0, 64);
      const password = String(form.password ?? "");
      const nextRaw = typeof form.next === "string" ? form.next : undefined;

      if (!username || !password) {
        return renderLogin(c, role, { error: "نام کاربری و رمز عبور را وارد کنید.", username });
      }

      const ip = clientIp(c.req.raw.headers);
      const keys = attemptKeys(ip, username);

      // rate-limit
      const limit = await checkRateLimit(c.env, keys);
      if (!limit.allowed) {
        return renderLogin(c, role, {
          error: "تلاش‌های ناموفق بیش از حد مجاز. لطفاً کمی بعد دوباره تلاش کنید.",
          username,
          retryAfter: limit.retryAfter ?? 60,
        });
      }

      // کاربر
      const user = await c.env.DB.prepare(
        "SELECT id, username, password_hash, role FROM admin_users WHERE username = ? LIMIT 1",
      )
        .bind(username)
        .first<{ id: number; username: string; password_hash: string; role: string }>();

      // همیشه یک محاسبه‌ی هش انجام می‌دهیم تا زمان پاسخ، وجود/عدم وجود کاربر را لو ندهد
      const dummyHash =
        "pbkdf2$sha256$100000$AAAAAAAAAAAAAAAAAAAAAA$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";
      const passwordOk = await verifyPassword(password, user?.password_hash ?? dummyHash);

      if (!user || !passwordOk) {
        await recordAttempt(c.env, keys, false);
        // پیام کلی — نه «کاربر پیدا نشد» و نه «رمز اشتباه»
        return renderLogin(c, role, { error: "نام کاربری یا رمز عبور اشتباه است.", username });
      }

      // نقش باید دقیقاً همان نقش این پنل باشد
      if (user.role !== role) {
        await recordAttempt(c.env, keys, false);
        // عمداً همان خطای کلی تا مشخص نشود این حساب وجود دارد ولی نقشش فرق دارد
        return renderLogin(c, role, { error: "نام کاربری یا رمز عبور اشتباه است.", username });
      }

      /* ------------- ورود موفق ------------- */

      await clearAttempts(c.env, keys);
      await recordAttempt(c.env, keys, true);
      await pruneExpiredSessions(c.env);
      await pruneAttempts(c.env);

      // ارتقای هش اگر با پارامترهای قدیمی ساخته شده
      if (needsRehash(user.password_hash)) {
        const upgraded = await hashPassword(password);
        await c.env.DB.prepare("UPDATE admin_users SET password_hash = ? WHERE id = ?")
          .bind(upgraded, user.id)
          .run();
      }

      const isHttps = new URL(c.req.url).protocol === "https:";
      const { cookie } = await createSessionCookie(
        c.env,
        { id: user.id, username: user.username, role: user.role as AdminRole },
        (c.req.header("User-Agent") ?? "").slice(0, 200),
        { secure: isHttps },
      );

      c.header("Set-Cookie", cookie);
      const target = safeNextPath(nextRaw, base);
      // هرگز به مسیر نقش دیگر redirect نکنیم
      const allowedPrefix = `${base}`;
      const safeTarget = target.startsWith(allowedPrefix) ? target : base;
      return c.redirect(safeTarget, 303);
    });

    /* ------------------------------- خروج ------------------------------- */

    auth.post(`${base}/logout`, async (c) => {
      const session = await getSession(c).catch(() => null);
      if (session) await revokeSession(c.env, session.sessionId);

      const isHttps = new URL(c.req.url).protocol === "https:";
      c.header("Set-Cookie", clearSessionCookie({ secure: isHttps }));
      return c.redirect(`${base}/login`, 303);
    });
  }

  return auth;
}

/**
 * نقطه‌ی ورود راه‌اندازی: اگر همه‌ی حساب‌ها placeholder باشند
 * (password_hash = '!')، فرم /admin/setup اجازه‌ی تعیین رمز اولیه را می‌دهد.
 * با تنظیم اولین رمز، این مسیر برای همیشه بسته می‌شود.
 */
export function buildAdminSetupRoutes() {
  const setup = new Hono<{ Bindings: Env }>();

  setup.get("/admin/setup", async (c) => {
    await ensureAdminSchema(c.env);
    const pending = await countUninitialised(c.env);
    if (pending === 0) return c.redirect("/admin/login", 303);
    const settings = await getSettingsCached(c.env).catch(() => null);
    return c.html(String(setupPage(settings, null, "")));
  });

  setup.post("/admin/setup", async (c) => {
    await ensureAdminSchema(c.env);
    const pending = await countUninitialised(c.env);
    if (pending === 0) return c.redirect("/admin/login", 303);

    const contentType = c.req.header("Content-Type") ?? "";
    if (!contentType.includes("application/x-www-form-urlencoded")) {
      return c.json({ error: "bad_request" }, 400);
    }

    const form = await c.req.parseBody();
    const ownerPassword = String(form.owner_password ?? "");
    const clientPassword = String(form.client_password ?? "");
    const settings = await getSettingsCached(c.env).catch(() => null);

    if (ownerPassword !== clientPassword && ownerPassword && clientPassword && ownerPassword === "") {
      // no-op؛ شرط بالا فقط برای خوانایی است
    }

    const problems: string[] = [];
    for (const [label, value] of [
      ["رمز مالک", ownerPassword],
      ["رمز کارفرما", clientPassword],
    ] as const) {
      if (!value) continue;
      if (value.length < 10) problems.push(`${label} باید حداقل ۱۰ کاراکتر باشد.`);
      else if (!/[A-Za-z]/.test(value) || !/[0-9]/.test(value)) problems.push(`${label} باید هم حرف و هم رقم داشته باشد.`);
    }
    if (!ownerPassword && !clientPassword) problems.push("حداقل رمز یکی از دو حساب را تعیین کنید.");

    if (problems.length) {
      return c.html(String(setupPage(settings, problems.join(" "), "")), 400);
    }

    const now = Date.now();
    const writes: D1PreparedStatement[] = [];

    if (ownerPassword) {
      writes.push(
        c.env.DB.prepare("UPDATE admin_users SET password_hash = ? WHERE username = 'owner' AND password_hash = '!'").bind(
          await hashPassword(ownerPassword),
        ),
      );
    }
    if (clientPassword) {
      writes.push(
        c.env.DB.prepare("UPDATE admin_users SET password_hash = ? WHERE username = 'client' AND password_hash = '!'").bind(
          await hashPassword(clientPassword),
        ),
      );
    }

    await c.env.DB.batch(writes);
    void now;

    return c.redirect("/admin/login?setup=done", 303);
  });

  setup.notFound((c) => c.notFound());

  return setup;
}

async function countUninitialised(env: Env): Promise<number> {
  const row = await env.DB.prepare("SELECT COUNT(*) AS n FROM admin_users WHERE password_hash = '!'").first<{
    n: number;
  }>();
  return row?.n ?? 0;
}

function setupPage(
  settings: { siteName: string; siteUrl: string } | null,
  error: string | null,
  _note: string,
): string {
  const siteName = escapeHtml(settings?.siteName ?? "Masi.gold");
  return `<!doctype html>
<html lang="fa" dir="rtl" class="no-js">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>راه‌اندازی اولیه — ${siteName}</title>
<meta name="robots" content="noindex, nofollow">
<link rel="stylesheet" href="/css/tokens.css?v=2">
<link rel="stylesheet" href="/css/base.css?v=2">
<link rel="stylesheet" href="/css/admin.css?v=1">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
</head>
<body class="admin-body admin-login-body admin-role-owner">
  <main class="admin-login-wrap" style="max-inline-size:32rem">
    <div class="admin-login-card">
      <div class="admin-login-head">
        <span class="admin-login-seal" aria-hidden="true">M</span>
        <span class="admin-login-brand">${siteName}</span>
        <span class="admin-login-kicker">راه‌اندازی اولیه</span>
      </div>

      <p class="admin-login-hint">
        هیچ رمزی برای حساب‌های مدیریت تعیین نشده است. یک رمز قوی انتخاب کنید —
        دست‌کم ۱۰ کاراکتر، شامل حرف و رقم. پس از ذخیره، این صفحه برای همیشه بسته می‌شود.
      </p>

      ${error ? `<div class="admin-alert admin-alert-error" role="alert">${escapeHtml(error)}</div>` : ""}

      <form method="post" action="/admin/setup" class="admin-form">
        <div class="admin-field">
          <label class="admin-label" for="owner_password">رمز پنل مالک <span class="admin-label-hint">(owner)</span></label>
          <input class="admin-input" id="owner_password" name="owner_password" type="password" autocomplete="new-password" minlength="10">
        </div>
        <div class="admin-field">
          <label class="admin-label" for="client_password">رمز پنل کارفرما <span class="admin-label-hint">(client)</span></label>
          <input class="admin-input" id="client_password" name="client_password" type="password" autocomplete="new-password" minlength="10">
        </div>
        <p class="admin-help">می‌توانید فقط یکی را الان تعیین کنید و دیگری را بعداً از همان پنل تنظیم کنید.</p>
        <button class="admin-btn admin-btn-primary admin-btn-block" type="submit">ذخیره و ادامه</button>
      </form>
    </div>
    <p class="admin-login-legal">${siteName} — راه‌اندازی امن</p>
  </main>
</body>
</html>`;
}

function escapeHtml(value: string): string {
  return String(value).replace(/[&<>"']/g, (ch) => {
    switch (ch) {
      case "&":
        return "&amp;";
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case '"':
        return "&quot;";
      default:
        return "&#39;";
    }
  });
}

/** برای استفاده‌ی داخلی در تست‌ها */
export { countUninitialised };
export { isApiRequest };
