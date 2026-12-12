/**
 * صفحه‌ی ورود پنل — ظاهر یکسان، رفتار جدا برای هر نقش
 * -------------------------------------------------------------------------
 * /admin/login فقط نقش client را می‌پذیرد
 * /owner/login فقط نقش owner را می‌پذیرد
 * پیام خطا همیشه کلی است (نام کاربری یا رمز اشتباه) تا enumeration ممکن نباشد.
 */

import { html, type SafeHtml } from "../lib/html";
import type { SiteSettings } from "../lib/types";
import type { AdminRole } from "../lib/admin/session";

export function AdminLoginPage(opts: {
  role: AdminRole;
  settings: SiteSettings;
  /** پیام خطا (فارسی) */
  error?: string;
  /** نام کاربری واردشده — برای پر کردن مجدد */
  username?: string;
  /** قفل موقت به‌دلیل تلاش زیاد */
  retryAfter?: number;
  /** پیام موفقیت (مثلاً پس از خروج) */
  notice?: string;
  next?: string;
}): SafeHtml {
  const { role, settings, error, username = "", retryAfter, notice, next } = opts;
  const base = role === "owner" ? "/owner" : "/admin";
  const roleLabel = role === "owner" ? "پنل مالک" : "پنل کارفرما";
  const roleHint =
    role === "owner"
      ? "این بخش مخصوص صاحب کسب‌وکار است — گزارش‌ها و کنترل قفل سایت."
      : "این بخش برای مدیریت روزمره‌ی محصولات، تصاویر و تنظیمات سایت است.";
  const otherHref = role === "owner" ? "/admin/login" : "/owner/login";
  const otherLabel = role === "owner" ? "ورود کارفرما" : "ورود مالک";

  return html`<!doctype html>
<html lang="fa" dir="rtl" class="no-js">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>ورود — ${roleLabel}</title>
  <meta name="robots" content="noindex, nofollow">
  <meta name="theme-color" content="#FAF7F2">
  <link rel="preload" href="/fonts/Vazirmatn-Variable.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="/css/tokens.css?v=2">
  <link rel="stylesheet" href="/css/base.css?v=2">
  <link rel="stylesheet" href="/css/admin.css?v=1">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
</head>
<body class="admin-body admin-login-body admin-role-${role}">
  <script>document.documentElement.classList.remove('no-js');</script>

  <main class="admin-login-wrap">
    <div class="admin-login-card">
      <div class="admin-login-head">
        <span class="admin-login-seal" aria-hidden="true">M</span>
        <span class="admin-login-brand">${settings.siteName}</span>
        <span class="admin-login-kicker">${roleLabel}</span>
      </div>

      <p class="admin-login-hint">${roleHint}</p>

      ${error ? html`<div class="admin-alert admin-alert-error" role="alert">${error}</div>` : ""}
      ${notice ? html`<div class="admin-alert admin-alert-ok" role="status">${notice}</div>` : ""}

      <form method="post" action="${base}/login" class="admin-form admin-login-form" autocomplete="off">
        ${next ? html`<input type="hidden" name="next" value="${next}">` : ""}
        <div class="admin-field">
          <label class="admin-label" for="username">نام کاربری</label>
          <input
            class="admin-input"
            id="username"
            name="username"
            type="text"
            value="${username}"
            autocomplete="username"
            autocapitalize="none"
            spellcheck="false"
            required
            ${retryAfter ? html`disabled` : ""}
          >
        </div>
        <div class="admin-field">
          <label class="admin-label" for="password">رمز عبور</label>
          <div class="admin-input-wrap">
            <input
              class="admin-input"
              id="password"
              name="password"
              type="password"
              autocomplete="current-password"
              required
              ${retryAfter ? html`disabled` : ""}
            >
            <button type="button" class="admin-input-toggle" data-password-toggle aria-label="نمایش رمز">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.8"/></svg>
            </button>
          </div>
        </div>

        <button class="admin-btn admin-btn-primary admin-btn-block" type="submit" ${retryAfter ? html`disabled` : ""}>
          ورود به ${roleLabel}
        </button>
      </form>

      <div class="admin-login-foot">
        <span>${retryAfter ? `تلاش‌های ناموفق زیاد بود. ${retryAfter} ثانیه دیگر تلاش کنید.` : ""}</span>
        <a href="${otherHref}">${otherLabel}</a>
      </div>
    </div>

    <p class="admin-login-legal">دسترسی محدود · تمام تلاش‌ها ثبت می‌شوند</p>
  </main>

  <script src="/js/admin-login.js?v=1" defer></script>
</body>
</html>`;
}

/** صفحه‌ی خطای دسترسی (نقش اشتباه) — بدون افشای اطلاعات */
export function AdminRoleMismatchPage(opts: {
  settings: SiteSettings;
  requiredRole: AdminRole;
  currentRole: AdminRole;
}): SafeHtml {
  const { settings, requiredRole } = opts;
  const base = requiredRole === "owner" ? "/owner" : "/admin";
  const label = requiredRole === "owner" ? "مالک" : "کارفرما";
  const otherBase = requiredRole === "owner" ? "/admin" : "/owner";
  const otherLabel = requiredRole === "owner" ? "پنل کارفرما" : "پنل مالک";

  return html`<!doctype html>
<html lang="fa" dir="rtl" class="no-js">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>دسترسی غیرمجاز</title>
  <meta name="robots" content="noindex, nofollow">
  <link rel="stylesheet" href="/css/tokens.css?v=2">
  <link rel="stylesheet" href="/css/base.css?v=2">
  <link rel="stylesheet" href="/css/admin.css?v=1">
</head>
<body class="admin-body admin-body--centered">
  <div class="admin-locked-card">
    <div class="admin-locked-icon admin-locked-icon--warn" aria-hidden="true">
      <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 8.5v4.6"/><path d="M12 16.6h.01"/><circle cx="12" cy="12" r="9"/></svg>
    </div>
    <h1>این بخش برای نقش ${label} است</h1>
    <p>
      حساب فعلی شما به ${label === "مالک" ? "پنل مالک" : "پنل کارفرما"} دسترسی ندارد.
      اگر با هر دو نقش کار می‌کنید، ابتدا از پنل فعلی خارج شوید و سپس با حساب مناسب وارد شوید.
    </p>
    <div class="admin-locked-actions">
      <form method="post" action="${base}/logout" class="admin-logout-inline">
        <button type="submit" class="btn btn-primary">خروج از حساب فعلی</button>
      </form>
      <a class="btn btn-secondary" href="${otherBase}/login">${otherLabel}</a>
    </div>
    <p class="admin-login-legal" style="margin-block-start:1.15rem">پس از خروج، با حساب ${label} وارد شوید.</p>
    <p class="admin-login-legal" style="margin-block-start:1.5rem">${settings.siteName}</p>
  </div>
</body>
</html>`;
}
