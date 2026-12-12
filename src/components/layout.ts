import { html, type SafeHtml } from "../lib/html";
import { icons } from "../lib/icons";
import type { SiteSettings } from "../lib/types";

/** ناوبری اصلی — آیکون‌ها جهت‌دار و RTL-safe */
const NAV_ITEMS = [
  { href: "/", label: "خانه", icon: "home" },
  { href: "/shop", label: "فروشگاه", icon: "shop" },
  { href: "/cart", label: "سبد استعلام", icon: "bag" },
  { href: "/contact", label: "تماس", icon: "phone" },
] as const;

const DESKTOP_NAV = [
  { href: "/", label: "خانه" },
  { href: "/shop", label: "فروشگاه" },
  { href: "/custom-order", label: "سفارش اختصاصی" },
  { href: "/about", label: "درباره ما" },
  { href: "/contact", label: "تماس" },
] as const;

function isActive(current: string, href: string): boolean {
  if (href === "/") return current === "/";
  if (href === "/shop") return current === "/shop" || current.startsWith("/products/") || current.startsWith("/collections/");
  return current === href || current.startsWith(href + "/");
}

export function SiteHeader(opts: { currentPath: string; siteName: string; cartCount?: number }): SafeHtml {
  const { currentPath, siteName, cartCount = 0 } = opts;
  return html`
    <header class="site-header" data-header>
      <div class="container header-inner">
        <a class="brand" href="/" aria-label="${siteName} — صفحه اصلی">
          <span class="brand-mark" aria-hidden="true">M</span>
          <span class="brand-text">
            <span class="brand-name">${siteName}</span>
            <span class="brand-tag" dir="ltr">GOLD · PLAQUES</span>
          </span>
        </a>

        <nav class="header-nav" aria-label="ناوبری اصلی">
          ${DESKTOP_NAV.map(
            (item) =>
              item.href === currentPath
                ? html`<a href="${item.href}" aria-current="page">${item.label}</a>`
                : html`<a href="${item.href}">${item.label}</a>`,
          )}
        </nav>

        <div class="header-actions">
          <a class="btn-icon" href="/shop" aria-label="جستجو در محصولات" title="جستجو">
            ${icons.search}
          </a>
          <a class="btn-icon cart-link" href="/cart" aria-label="سبد استعلام" data-cart-link>
            ${icons.bag}
            <span class="cart-count${cartCount > 0 ? " is-visible" : ""}" data-cart-count aria-hidden="true">${cartCount}</span>
          </a>
        </div>
      </div>
    </header>
  `;
}

export function MobileNav(currentPath: string): SafeHtml {
  return html`
    <nav class="mobile-nav" aria-label="ناوبری موبایل">
      ${NAV_ITEMS.map(
        (item) => html`
          <a href="${item.href}" ${isActive(currentPath, item.href) ? "aria-current=\"page\"" : ""}>
            ${icons[item.icon]}
            <span>${item.label}</span>
            ${item.href === "/cart" ? html`<span class="cart-count" data-cart-count aria-hidden="true">0</span>` : ""}
          </a>
        `,
      )}
    </nav>
  `;
}

export function SiteFooter(opts: { siteName: string; whatsappNumber: string; instagram: string }): SafeHtml {
  const { siteName, whatsappNumber, instagram } = opts;
  const waHref = /^\d{8,15}$/.test(whatsappNumber) ? `https://wa.me/${whatsappNumber}` : "/contact";
  return html`
    <footer class="site-footer">
      <div class="container">
        <div class="footer-grid">
          <div class="footer-brand">
            <a class="brand" href="/" aria-label="${siteName}">
              <span class="brand-mark" aria-hidden="true">M</span>
              <span class="brand-text">
                <span class="brand-name">${siteName}</span>
                <span class="brand-tag" dir="ltr">GOLD · PLAQUES</span>
              </span>
            </a>
            <p>پلاک‌های طلا با اجرت دست‌ساز و اصالت ایرانی. برای استعلام قیمت روز، محصولات را به سبد استعلام اضافه کنید و در واتساپ با ما در گفت‌وگو باشید.</p>
          </div>

          <div class="footer-col">
            <h3>دسترسی سریع</h3>
            <ul>
              <li><a href="/shop">فروشگاه</a></li>
              <li><a href="/custom-order">سفارش اختصاصی</a></li>
              <li><a href="/about">درباره ما</a></li>
              <li><a href="/faq">سؤالات متداول</a></li>
            </ul>
          </div>

          <div class="footer-col">
            <h3>ارتباط با ما</h3>
            <ul>
              <li><a href="${waHref}" rel="noopener">${icons.whatsapp}<span>واتساپ</span></a></li>
              <li><a href="https://instagram.com/${instagram}" target="_blank" rel="noopener">${icons.instagram}<span>اینستاگرام</span></a></li>
              <li><a href="/contact">${icons.phone}<span>تماس با ما</span></a></li>
            </ul>
          </div>
        </div>

        <div class="footer-bottom">
          <span>© ${siteName} — تمامی حقوق محفوظ است.</span>
          <span>استعلام قیمت روز فقط از طریق واتساپ · بدون نمایش قیمت در سایت</span>
        </div>
      </div>
    </footer>
  `;
}

/** قالب کامل صفحه — dir=rtl و lang=fa روی HTML */
export function Page(opts: {
  title: string;
  description: string;
  currentPath: string;
  settings: SiteSettings;
  body: string | SafeHtml;
  /** فقط برای صفحه وضعیت فاز ۱ — پیش‌فرض false (هیچ قیمتی در هیچ صفحه‌ای) */
  noIndex?: boolean;
  scripts?: string[];
}): SafeHtml {
  const { title, description, currentPath, settings, body, noIndex = false, scripts = [] } = opts;
  const fullTitle = title === settings.siteName ? title : `${title} | ${settings.siteName}`;
  return html`<!doctype html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${fullTitle}</title>
  <meta name="description" content="${description}">
  ${noIndex ? html`<meta name="robots" content="noindex, nofollow">` : ""}
  <meta name="theme-color" content="#FAF7F2">
  <meta property="og:type" content="website">
  <meta property="og:locale" content="fa_IR">
  <meta property="og:site_name" content="${settings.siteName}">
  <meta property="og:title" content="${fullTitle}">
  <meta property="og:description" content="${description}">
  <link rel="preload" href="/fonts/Vazirmatn-Variable.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="/fonts/Estedad-Variable.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="/css/tokens.css?v=1">
  <link rel="stylesheet" href="/css/base.css?v=1">
  <link rel="stylesheet" href="/css/components.css?v=1">
  <link rel="stylesheet" href="/css/pages.css?v=1">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
</head>
<body>
  <a class="skip-link" href="#main">پرش به محتوای اصلی</a>
  ${SiteHeader({ currentPath, siteName: settings.siteName })}
  <main id="main">
    ${body}
  </main>
  ${SiteFooter({ siteName: settings.siteName, whatsappNumber: settings.whatsappNumber, instagram: settings.instagram })}
  ${MobileNav(currentPath)}
  <div class="toast" data-toast role="status" aria-live="polite"></div>
  <script src="/js/app.js?v=1" defer></script>
  ${scripts.map((src) => html`<script src="${src}?v=1" defer></script>`)}
</body>
</html>`;
}
