/**
 * قفل سایت (حالت تعمیرات) — اعمال در لایه‌ی مسیریابی Worker
 * -------------------------------------------------------------------------
 * اسپک: «حالت قفل باید در همان لایه‌ی مسیریابی Worker اعمال شود تا همه‌ی
 * صفحات عمومی و /admin را بپوشاند (نه فقط صفحه‌ی خانه).»
 *
 * ترتیب در index.ts:
 *   app.use("*", siteLockGuard)   ← قبل از همه‌ی روت‌ها
 *   ← assets (تصویر/فونت/CSS) آزاد
 *   ← /owner و /api/owner آزاد
 *   ← /api/health آزاد
 *   ← بقیه: صفحه‌ی تعمیرات (۲۰۳) یا قفل پنل کارفرما
 */

import type { Context, Next } from "hono";
import type { Env, SiteSettings } from "./types";
import { getSettingsCached } from "./settings-cache";

/** مسیرهایی که در حالت قفل هم باید کار کنند */
const BYPASS_PREFIXES = [
  "/api/health",
  "/owner", // پنل مالک کامل باز است
  "/api/owner",
  "/robots.txt", // کرالر نباید صفحه‌ی تعمیرات را ایندکس کند
];

/** دارایی‌های استاتیک — بدون این‌ها صفحه‌ی تعمیرات هم نمی‌تواند استایل بگیرد */
const ASSET_PREFIXES = ["/css/", "/js/", "/fonts/", "/images/", "/favicon", "/apple-touch-icon", "/manifest"];

function matches(pathname: string, prefixes: readonly string[]): boolean {
  return prefixes.some((p) => (p.endsWith("/") ? pathname.startsWith(p) : pathname === p || pathname.startsWith(p + "/")));
}

/** آیا سایت قفل است؟ (کش‌شده با نسخه — همان کش تنظیمات) */
export async function isSiteLocked(env: Env): Promise<{ locked: boolean; settings: SiteSettings }> {
  const settings = await getSettingsCached(env);
  const locked = settings.siteLocked === true;
  return { locked, settings };
}

/**
 * میان‌افزار قفل سایت.
 * اگر سایت باز باشد، فقط `next()` می‌شود — هزینه‌اش یک خواندن کش‌شده است.
 */
export function siteLockGuard() {
  return async (c: Context<{ Bindings: Env }>, next: Next) => {
    const pathname = new URL(c.req.url).pathname;

    // دارایی‌های استاتیک و مسیرهای آزاد: مستقیماً عبور
    if (matches(pathname, ASSET_PREFIXES) || matches(pathname, BYPASS_PREFIXES)) {
      return next();
    }

    let locked = false;
    try {
      ({ locked } = await isSiteLocked(c.env));
    } catch {
      // اگر D1 در دسترس نیست، سایت را قفل نمی‌کنیم (خطای DB نباید سایت را بخواباند)
      return next();
    }
    if (!locked) return next();

    // ---- سایت قفل است ----

    // پنل کارفرما و API آن: قفل با پیام مشخص
    if (matches(pathname, ["/admin", "/api/admin"])) {
      if (pathname.startsWith("/api/")) {
        return c.json({ error: "site_locked", message: "سایت توسط مالک قفل شده است." }, 423);
      }
      return c.html(await lockedPanelHtml(c), 423);
    }

    // API عمومی: قفل
    if (pathname.startsWith("/api/")) {
      return c.json({ error: "site_locked", message: "سایت موقتاً در دسترس نیست." }, 503);
    }

    // همه‌ی صفحات عمومی: صفحه‌ی تعمیرات (۲۰۳ تا کرالر آن را موقت بداند)
    return c.html(await maintenanceHtml(c), 503);
  };
}

/* ---------- HTML صفحه‌ی تعمیرات (اینجا inline است تا به لایه‌ی صفحات وابسته نباشد) ---------- */

async function maintenanceHtml(c: Context<{ Bindings: Env }>): Promise<string> {
  const s = await getSettingsCached(c.env).catch(() => null);
  const siteName = s?.siteName ?? "Masi.gold";
  return `<!doctype html>
<html lang="fa" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${escape(siteName)} — در حال به‌روزرسانی</title>
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#FAF7F2">
<link rel="preload" href="/fonts/Vazirmatn-Variable.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/css/tokens.css?v=2">
<link rel="stylesheet" href="/css/base.css?v=2">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<style>
  html,body{height:100%}
  body{margin:0;display:grid;place-items:center;padding:clamp(1.25rem,4vw,2.5rem);
       background:
         radial-gradient(120% 90% at 50% -10%, rgba(201,168,106,.22), transparent 60%),
         radial-gradient(90% 70% at 100% 100%, rgba(201,168,106,.13), transparent 55%),
         #faf7f2;
       color:#1c1b18;font-family:Vazirmatn,Tahoma,system-ui,sans-serif;text-align:center}
  .wrap{max-inline-size:34rem}
  .seal{inline-size:5.5rem;block-size:5.5rem;margin:0 auto 1.75rem;border-radius:50%;
        display:grid;place-items:center;
        background:linear-gradient(145deg,#e7cf98,#c9a86a 45%,#a07c40);
        box-shadow:0 18px 44px -18px rgba(160,124,64,.75), inset 0 1px 0 rgba(255,255,255,.5);
        color:#fffdf8;font:700 2.1rem/1 Estedad,Vazirmatn,sans-serif;letter-spacing:.02em}
  .kicker{display:inline-flex;align-items:center;gap:.6rem;font-size:.72rem;letter-spacing:.28em;
          text-transform:uppercase;color:#a07c40;margin-block-end:1rem}
  .kicker::before,.kicker::after{content:"";inline-size:1.75rem;block-size:1px;
          background:linear-gradient(90deg,transparent,#c9a86a,transparent)}
  h1{font-family:Estedad,Vazirmatn,sans-serif;font-size:clamp(1.75rem,5.4vw,2.6rem);
     line-height:1.25;margin:0 0 .9rem;letter-spacing:-.01em}
  p{margin:0 auto;max-inline-size:29rem;line-height:2;color:#6b6257;font-size:clamp(.94rem,2.4vw,1.02rem)}
  .rule{inline-size:5rem;block-size:2px;margin:2rem auto;
        background:linear-gradient(90deg,transparent,#c9a86a,transparent);border-radius:2px}
  .meta{font-size:.78rem;color:#8b8175;letter-spacing:.04em}
  .card{margin-block-start:2.25rem;padding:1.35rem 1.5rem;border-radius:1.25rem;
        background:rgba(255,253,248,.72);border:1px solid rgba(201,168,106,.28);
        box-shadow:0 20px 50px -34px rgba(28,27,24,.4);backdrop-filter:blur(10px)}
  .dots{display:inline-flex;gap:.4rem;margin-block-start:.15rem}
  .dots i{inline-size:.42rem;block-size:.42rem;border-radius:50%;background:#c9a86a;
          opacity:.35;animation:pulse 1.5s ease-in-out infinite}
  .dots i:nth-child(2){animation-delay:.22s}
  .dots i:nth-child(3){animation-delay:.44s}
  @keyframes pulse{0%,100%{opacity:.25;transform:scale(.85)}50%{opacity:1;transform:scale(1)}}
  @media (prefers-reduced-motion:reduce){.dots i{animation:none;opacity:.6}}
</style>
</head>
<body>
  <main class="wrap">
    <div class="seal" aria-hidden="true">M</div>
    <div class="kicker">MAISON DE PLAQUES</div>
    <h1>سایت موقتاً در دسترس نیست</h1>
    <p>
      برای به‌روزرسانی و بهبود تجربه‌ی شما، ${escape(siteName)} لحظه‌ای در دسترس نیست.
      به‌زودی با همان ظرافت همیشگی برمی‌گردیم.
    </p>
    <div class="rule" aria-hidden="true"></div>
    <div class="card">
      <div class="dots" aria-hidden="true"><i></i><i></i><i></i></div>
      <div class="meta" style="margin-block-start:.75rem">در حال به‌روزرسانی &middot; لطفاً بعداً سر بزنید</div>
    </div>
  </main>
</body>
</html>`;
}

async function lockedPanelHtml(c: Context<{ Bindings: Env }>): Promise<string> {
  const s = await getSettingsCached(c.env).catch(() => null);
  const siteName = s?.siteName ?? "Masi.gold";
  return `<!doctype html>
<html lang="fa" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>پنل قفل است — ${escape(siteName)}</title>
<meta name="robots" content="noindex, nofollow">
<link rel="stylesheet" href="/css/tokens.css?v=2">
<link rel="stylesheet" href="/css/base.css?v=2">
<link rel="stylesheet" href="/css/admin.css?v=1">
</head>
<body class="admin-body admin-body--centered">
  <div class="admin-locked-card">
    <div class="admin-locked-icon" aria-hidden="true">
      <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4.5" y="10.5" width="15" height="10" rx="2.4"/><path d="M8 10.5V7.8a4 4 0 0 1 8 0v2.7"/><path d="M12 14.4v2.6"/></svg>
    </div>
    <h1>پنل توسط مالک قفل شده است</h1>
    <p>
      سایت در حال حاضر در حالت تعمیرات است و دسترسی به پنل کارفرما موقتاً بسته شده.
      اگر لازم است تغییری انجام شود، با صاحب کسب‌وکار تماس بگیرید.
    </p>
    <div class="admin-locked-actions">
      <a class="btn btn-secondary" href="/owner">ورود مالک</a>
    </div>
  </div>
</body>
</html>`;
}

function escape(value: string): string {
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
