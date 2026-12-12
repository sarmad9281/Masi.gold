/**
 * پوسته‌ی مشترک پنل‌ها (کارفرما و مالک)
 * -------------------------------------------------------------------------
 * دو پنل ظاهر هم‌خانواده دارند ولی ناوبری، رنگ تأکید و مسیرها کاملاً جدا هستند.
 * هیچ‌کدام از صفحات پنل، هدر/فوتر/ناوبری عمومی را لود نمی‌کنند (noIndex).
 */

import { html, raw, type SafeHtml } from "../lib/html";
import type { SiteSettings } from "../lib/types";
import type { AdminRole } from "../lib/admin/session";

export interface AdminNavItem {
  href: string;
  label: string;
  icon: keyof typeof ADMIN_ICONS;
  /** برچسب شمارنده (اختیاری) */
  badge?: string | number;
}

/** آیکون‌های پنل — خط نازک، همان زبان بصری سایت */
/** نام نمایشی فارسی — نام کاربری فنی (owner/client) هیچ‌جا به کاربر نشان داده نمی‌شود */
export function displayNameFor(username: string): string {
  const MAP: Record<string, string> = { owner: "مالک", client: "کارفرما" };
  return MAP[username] ?? username;
}

export const ADMIN_ICONS = {
  grid: raw(`<svg viewBox="0 0 24 24" width="1.15em" height="1.15em" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.6"/></svg>`),
  plaque: raw(`<svg viewBox="0 0 24 24" width="1.15em" height="1.15em" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.2c3 2.6 5.2 5 5.2 8.1 0 3.3-2.4 5.6-5.2 5.6s-5.2-2.3-5.2-5.6c0-3.1 2.2-5.5 5.2-8.1Z"/><path d="M12 6.6c1.1 1.6 1.8 2.9 1.8 4.4 0 1.3-.8 2.2-1.8 2.2s-1.8-.9-1.8-2.2c0-1.5.7-2.8 1.8-4.4Z"/><path d="M12 16.9V21"/></svg>`),
  image: raw(`<svg viewBox="0 0 24 24" width="1.15em" height="1.15em" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="4.5" width="17" height="15" rx="2.4"/><circle cx="8.8" cy="9.6" r="1.6"/><path d="m4.5 17 4.8-4.6a1.6 1.6 0 0 1 2.2 0l4 3.9"/><path d="m14.4 15.6 1.8-1.7a1.6 1.6 0 0 1 2.2 0l1.1 1"/></svg>`),
  sliders: raw(`<svg viewBox="0 0 24 24" width="1.15em" height="1.15em" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h9"/><path d="M17 7h3"/><circle cx="15" cy="7" r="2"/><path d="M4 17h4"/><path d="M12 17h8"/><circle cx="10" cy="17" r="2"/></svg>`),
  inbox: raw(`<svg viewBox="0 0 24 24" width="1.15em" height="1.15em" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 13.5 6 5.4A2 2 0 0 1 7.9 4h8.2a2 2 0 0 1 1.9 1.4l2.5 8.1"/><path d="M3.5 13.5h4l1.3 2.4h6.4l1.3-2.4h4v4.6a2 2 0 0 1-2 2H5.5a2 2 0 0 1-2-2Z"/></svg>`),
  chart: raw(`<svg viewBox="0 0 24 24" width="1.15em" height="1.15em" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V9"/><path d="M10 20V4.5"/><path d="M16 20v-7"/><path d="M21 20H3"/></svg>`),
  pulse: raw(`<svg viewBox="0 0 24 24" width="1.15em" height="1.15em" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12.5h4l2.2-5.4 3.4 10.2 2.6-6.3 1.6 2.2H21"/></svg>`),
  lock: raw(`<svg viewBox="0 0 24 24" width="1.15em" height="1.15em" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="4.5" y="10.5" width="15" height="10" rx="2.4"/><path d="M8 10.5V7.8a4 4 0 0 1 8 0v2.7"/><path d="M12 14.4v2.6"/></svg>`),
  unlock: raw(`<svg viewBox="0 0 24 24" width="1.15em" height="1.15em" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="4.5" y="10.5" width="15" height="10" rx="2.4"/><path d="M8 10.5V7.8a3.6 3.6 0 0 1 7.1-.8"/><path d="M12 14.4v2.6"/></svg>`),
  logout: raw(`<svg viewBox="0 0 24 24" width="1.15em" height="1.15em" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M14 8V6.4A1.9 1.9 0 0 0 12.1 4.5H6.4A1.9 1.9 0 0 0 4.5 6.4v11.2a1.9 1.9 0 0 0 1.9 1.9h5.7a1.9 1.9 0 0 0 1.9-1.9V16"/><path d="M9.5 12h10"/><path d="m16.4 8.6 3.4 3.4-3.4 3.4"/></svg>`),
  medal: raw(`<svg viewBox="0 0 24 24" width="1.15em" height="1.15em" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="14.5" r="5.5"/><path d="M8.5 4h7M9.6 4l1.4 5M14.4 4 13 9"/><path d="m12 12.3.9 1.8 2 .3-1.4 1.4.3 2-1.8-.9-1.8.9.3-2L9.1 14.4l2-.3Z"/></svg>`),
  external: raw(`<svg viewBox="0 0 24 24" width="1.15em" height="1.15em" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4.5h5.5V10"/><path d="m19.5 4.5-8 8"/><path d="M18 14v4.5a1.6 1.6 0 0 1-1.6 1.6H5.6A1.6 1.6 0 0 1 4 18.5V7.6A1.6 1.6 0 0 1 5.6 6H10"/></svg>`),
} as const;

/** آیکون خام امن — برای درج مستقیم در قالب */

export const CLIENT_NAV: AdminNavItem[] = [
  { href: "/admin", label: "داشبورد", icon: "grid" },
  { href: "/admin/products", label: "محصولات", icon: "plaque" },
  { href: "/admin/inquiries", label: "استعلام‌ها", icon: "inbox" },
  { href: "/admin/settings", label: "تنظیمات", icon: "sliders" },
];

export const OWNER_NAV: AdminNavItem[] = [
  { href: "/owner", label: "گزارش‌ها", icon: "chart" },
  { href: "/owner/analytics", label: "بازدید و استعلام", icon: "pulse" },
  { href: "/owner/health", label: "سلامت سایت", icon: "lock" },
  { href: "/owner/lock", label: "قفل سایت", icon: "lock" },
  { href: "/owner/credit", label: "سازنده سایت", icon: "medal" },
];

/**
 * پوسته‌ی پایه — بدون هدر عمومی، با ناوبری کنار (دسکتاپ) و پایین (موبایل).
 */
export function AdminShell(opts: {
  role: AdminRole;
  title: string;
  subtitle?: string;
  username: string;
  currentPath: string;
  settings: SiteSettings;
  nav: AdminNavItem[];
  body: string | SafeHtml;
  /** دکمه‌ی اضافه در هدر صفحه */
  actions?: string;
  /** اسکریپت‌های صفحه */
  scripts?: string[];
  moduleScripts?: string[];
  bodyClass?: string;
}): SafeHtml {
  const {
    role,
    title,
    subtitle,
    username,
    currentPath,
    settings,
    nav,
    body,
    actions = "",
    scripts = [],
    moduleScripts = [],
    bodyClass = "",
  } = opts;

  const base = role === "owner" ? "/owner" : "/admin";
  const roleLabel = role === "owner" ? "پنل مالک" : "پنل کارفرما";
  const displayName = displayNameFor(username);

  return html`<!doctype html>
<html lang="fa" dir="rtl" class="no-js">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${title} — ${roleLabel}</title>
  <meta name="robots" content="noindex, nofollow">
  <meta name="theme-color" content="#FAF7F2">
  <link rel="preload" href="/fonts/Vazirmatn-Variable.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="/css/tokens.css?v=2">
  <link rel="stylesheet" href="/css/base.css?v=2">
  <link rel="stylesheet" href="/css/admin.css?v=1">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
</head>
<body class="admin-body admin-role-${role} ${bodyClass}" data-admin-page data-site-url="${settings.siteUrl}">
  <script>document.documentElement.classList.remove('no-js');</script>

  <header class="admin-topbar">
    <div class="admin-topbar-inner">
      <a class="admin-brand" href="${base}">
        <span class="admin-brand-seal" aria-hidden="true">M</span>
        <span class="admin-brand-text">
          <span class="admin-brand-name">${settings.siteName}</span>
          <span class="admin-brand-role">${roleLabel}</span>
        </span>
      </a>

      <div class="admin-topbar-actions">
        <a class="admin-topbar-link" href="/" target="_blank" rel="noopener">
          <span class="admin-icon">${ADMIN_ICONS.external}</span>
          <span class="admin-hide-sm">مشاهده سایت</span>
        </a>
        <span class="admin-user" title="${displayName}">
          <span class="admin-user-avatar" aria-hidden="true">${displayName.slice(0, 1)}</span>
          <span class="admin-hide-sm">${displayName}</span>
        </span>
        <form method="post" action="${base}/logout" class="admin-logout-form">
          <button type="submit" class="admin-topbar-link admin-logout" title="خروج">
            <span class="admin-icon">${ADMIN_ICONS.logout}</span>
            <span class="admin-hide-sm">خروج</span>
          </button>
        </form>
      </div>
    </div>
  </header>

  <div class="admin-layout">
    <aside class="admin-sidebar">
      <nav class="admin-nav" aria-label="ناوبری پنل">
        ${nav.map(
          (item) => html`
            <a class="admin-nav-link${isActive(currentPath, item.href) ? " is-active" : ""}" href="${item.href}"${isActive(currentPath, item.href) ? html` aria-current="page"` : ""}>
              <span class="admin-nav-icon">${ADMIN_ICONS[item.icon]}</span>
              <span class="admin-nav-label">${item.label}</span>
              ${item.badge !== undefined && item.badge !== "" ? html`<span class="admin-nav-badge">${item.badge}</span>` : ""}
            </a>
          `,
        )}
      </nav>

      ${role === "owner"
        ? html`<div class="admin-sidebar-note">
            <span class="admin-sidebar-note-icon">${ADMIN_ICONS.lock}</span>
            <p>قفل و باز کردن سایت فقط از این پنل ممکن است.</p>
            <a class="admin-btn admin-btn-sm admin-btn-ghost" href="/owner/lock">مدیریت قفل</a>
          </div>`
        : html`<div class="admin-sidebar-note">
            <span class="admin-sidebar-note-icon">${ADMIN_ICONS.sliders}</span>
            <p>تغییر شماره واتساپ بلافاصله در پیام سبد اعمال می‌شود.</p>
            <a class="admin-btn admin-btn-sm admin-btn-ghost" href="/admin/settings">تنظیمات سایت</a>
          </div>`}
    </aside>

    <main class="admin-main">
      <div class="admin-page-head">
        <div>
          <h1 class="admin-page-title">${title}</h1>
          ${subtitle ? html`<p class="admin-page-sub">${subtitle}</p>` : ""}
        </div>
        ${actions ? html`<div class="admin-page-actions">${raw(actions)}</div>` : ""}
      </div>

      ${body}
    </main>
  </div>

  <nav class="admin-mobile-nav" aria-label="ناوبری پنل">
    ${nav.map(
      (item) => html`
        <a href="${item.href}" class="${isActive(currentPath, item.href) ? "is-active" : ""}"${isActive(currentPath, item.href) ? html` aria-current="page"` : ""}>
          <span class="admin-nav-icon">${ADMIN_ICONS[item.icon]}</span>
          <span>${item.label}</span>
        </a>
      `,
    )}
  </nav>

  <div class="toast admin-toast" data-toast role="status" aria-live="polite"></div>
  ${scripts.map((src) => html`<script src="${src}?v=1" defer></script>`)}
  ${moduleScripts.map((src) => html`<script type="module" src="${src}?v=1"></script>`)}
</body>
</html>`;
}

function isActive(current: string, href: string): boolean {
  if (href === "/admin" || href === "/owner") return current === href;
  return current === href || current.startsWith(`${href}/`);
}

