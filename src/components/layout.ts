import { html, raw, type SafeHtml } from "../lib/html";
import { icons } from "../lib/icons";
import { brandSeal } from "./brand";
import { goldDust } from "./ornament";
import type { SiteSettings } from "../lib/types";
import { serializeJsonLd } from "../lib/jsonld";
import { creditLinks, type CreditChannel, type CreditLink } from "../lib/credit";

/** ناوبری اصلی موبایل (پیل شیشه‌ای) — خانه، فروشگاه، سبد استعلام، تماس */
const NAV_ITEMS = [
  { href: "/", label: "خانه", icon: "home" },
  { href: "/shop", label: "فروشگاه", icon: "shop" },
  { href: "/cart", label: "سبد استعلام", icon: "bag" },
  { href: "/contact", label: "تماس", icon: "phone" },
] as const;

const DESKTOP_NAV = [
  { href: "/", label: "خانه" },
  { href: "/shop", label: "فروشگاه" },
  { href: "/collections/plaque", label: "کالکشن‌ها" },
  { href: "/custom-order", label: "سفارش اختصاصی" },
  { href: "/about", label: "درباره ما" },
  { href: "/contact", label: "تماس" },
] as const;

function isActive(current: string, href: string): boolean {
  if (href === "/") return current === "/";
  if (href === "/shop") return current === "/shop" || current.startsWith("/products/");
  if (href === "/collections/plaque") return current.startsWith("/collections/");
  return current === href || current.startsWith(href + "/");
}

/** آدرس امن واتساپ — اگر شماره تنظیم نشده باشد به صفحه تماس می‌رود */
export function waHref(settings: SiteSettings, text?: string): string {
  if (!/^\d{8,15}$/.test(settings.whatsappNumber)) return "/contact";
  const base = `https://wa.me/${settings.whatsappNumber}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

export function SiteHeader(opts: { currentPath: string; settings: SiteSettings }): SafeHtml {
  const { currentPath, settings } = opts;
  return html`
    <header class="site-header" data-header>
      <div class="container header-inner">
        <a class="brand" href="/" aria-label="${settings.siteName} — صفحه اصلی">
          <span class="brand-marquee">${brandSeal}</span>
          <span class="brand-marquee-text" style="display:flex;flex-direction:column;align-items:center">
            <span class="brand-name">${settings.siteName}</span>
            <span class="brand-sub">MAISON DE PLAQUES</span>
          </span>
        </a>

        <nav class="header-nav" aria-label="ناوبری اصلی">
          ${DESKTOP_NAV.map((item) =>
            item.href === currentPath
              ? html`<a href="${item.href}" aria-current="page">${item.label}</a>`
              : html`<a href="${item.href}">${item.label}</a>`,
          )}
        </nav>

        <div class="header-actions">
          <a class="btn-icon" href="/shop#search" aria-label="جستجو در محصولات" title="جستجو">
            ${icons.search}
          </a>
          <a class="btn-icon cart-link" href="/cart" aria-label="سبد استعلام" data-cart-link>
            ${icons.bag}
            <span class="cart-count${0 > 0 ? " is-visible" : ""}" data-cart-count aria-hidden="true">0</span>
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

/** آیکون هر کانال در برگه */
const ICONS_FOR_CREDIT: Record<CreditChannel, SafeHtml> = {
  whatsapp: icons.whatsapp,
  instagram: icons.instagram,
  telegram: icons.telegram,
};

export function SiteFooter(settings: SiteSettings): SafeHtml {
  const wa = waHref(settings);
  const creditText = (settings.creditText ?? "").trim();
  return html`
    <footer class="site-footer">
      <div class="container">
        <div class="footer-grid">
          <div class="footer-brand">
            <a class="brand" href="/" aria-label="${settings.siteName}" style="flex-direction:row">
              <span class="brand-marquee">${brandSeal}</span>
              <span>
                <span class="brand-name">${settings.siteName}</span>
                <span class="brand-sub">MAISON DE PLAQUES</span>
              </span>
            </a>
            <p>پلاک‌های طلا با اجرت دست‌ساز و اصالت ایرانی. برای استعلام قیمت روز، محصولات را به سبد استعلام اضافه کنید و در واتساپ با ما در گفت‌وگو باشید.</p>
          </div>

          <div class="footer-col">
            <h2 class="footer-col-title">کاوش</h2>
            <ul>
              <li><a href="/shop">فروشگاه</a></li>
              <li><a href="/collections/plaque">پلاک‌ها</a></li>
              <li><a href="/custom-order">سفارش اختصاصی</a></li>
              <li><a href="/about">درباره ما</a></li>
              <li><a href="/faq">سؤالات متداول</a></li>
            </ul>
          </div>

          <div class="footer-col">
            <h2 class="footer-col-title">ارتباط با ما</h2>
            <ul>
              <li><a href="${wa}" rel="noopener">${icons.whatsapp}<span>واتساپ</span></a></li>
              <li><a href="https://instagram.com/${settings.instagram}" target="_blank" rel="noopener">${icons.instagram}<span>اینستاگرام</span></a></li>
              <li><a href="/contact">${icons.phone}<span>تماس با ما</span></a></li>
            </ul>
          </div>
        </div>

        <div class="footer-bottom">
          <span>© ${settings.siteName} — تمامی حقوق محفوظ است.</span>
          <span>استعلام قیمت روز فقط از طریق واتساپ · بدون نمایش قیمت در سایت</span>
        </div>
        ${creditText
          ? html`<div class="footer-credit-row">
              <button type="button" class="footer-credit" data-credit-open aria-expanded="false" aria-controls="credit-sheet" aria-haspopup="dialog">
                <span class="footer-credit-text">${creditText}</span>
                <span class="footer-credit-mark" aria-hidden="true">${icons.sparkles}</span>
              </button>
            </div>`
          : ""}
      </div>
    </footer>
  `;
}

/**
 * برگه‌ی راه‌های ارتباطی سازنده — markup ثابت در همه‌ی صفحات.
 * باز/بسته شدن با public/js/credit-sheet.js است؛ بدون JS برگه بسته می‌ماند
 * و لینک‌های واقعی هم در همان فوتر عادی سالم‌اند (تخریب تدریجی).
 */
function CreditSheet(opts: { links: CreditLink[] }): SafeHtml {
  const { links } = opts;
  return html`
    <div class="credit-sheet" id="credit-sheet" data-credit-sheet hidden>
      <div class="credit-sheet-backdrop" data-credit-close></div>
      <div class="credit-sheet-panel" role="dialog" aria-modal="true" aria-labelledby="credit-sheet-title">
        <div class="credit-sheet-head">
          <h2 class="credit-sheet-title" id="credit-sheet-title">راه‌های ارتباطی سازنده سایت</h2>
          <button type="button" class="credit-sheet-close" data-credit-close aria-label="بستن">${icons.close}</button>
        </div>
        ${links.length
          ? html`<ul class="credit-sheet-links">
              ${links.map(
                (link) => html`
                  <li>
                    <a class="credit-sheet-link" href="${link.href}" target="_blank" rel="noopener noreferrer">
                      <span class="credit-sheet-icon" aria-hidden="true">${ICONS_FOR_CREDIT[link.channel]}</span>
                      <span class="credit-sheet-label">${link.label}</span>
                      <span class="credit-sheet-go" aria-hidden="true">${icons.arrowEnd}</span>
                    </a>
                  </li>
                `,
              )}
            </ul>`
          : html`<p class="credit-sheet-empty">هنوز راه ارتباطی ثبت نشده است.</p>`}
      </div>
    </div>
  `;
}

/** قالب کامل صفحه */
export function Page(opts: {
  title: string;
  description: string;
  currentPath: string;
  settings: SiteSettings;
  body: string | SafeHtml;
  noIndex?: boolean;
  /** اسکریپت‌های اضافه — مسیرهایی که به `.js` ختم می‌شوند classic و
   *  بقیه (مثل `/js/cart-page.js`) می‌توانند module باشند */
  scripts?: string[];
  /** اسکریپت‌های ES module (import/export دارند) */
  moduleScripts?: string[];
  /** JSON-LD (بدون قیمت) — شیء از src/lib/jsonld */
  jsonLd?: Record<string, unknown> | null;
  /** تصویر اشتراک‌گذاری (مطلق) — پیش‌فرض: کارت ۱۲۰۰×۶۳۰ برند */
  ogImage?: string | null;
  /** ابعاد og:image — توصیه‌ی واتساپ/تلگرام برای پیش‌نمایش پایدار */
  ogImageWidth?: number | null;
  ogImageHeight?: number | null;
  /** og:type — product برای صفحه محصول */
  ogType?: "website" | "article" | "product";
  /** کلاس اضافه روی body */
  bodyClass?: string;
  /** شناسه محصول — برای رویداد‌نگاری صفحه محصول */
  productId?: number;
}): SafeHtml {
  const {
    title,
    description,
    currentPath,
    settings,
    body,
    noIndex = false,
    scripts = [],
    moduleScripts = [],
    jsonLd,
    ogImage: ogImageOpt,
    ogImageWidth,
    ogImageHeight,
    ogType = "website",
    bodyClass = "",
    productId,
  } = opts;
  const fullTitle = title === settings.siteName ? title : `${title} | ${settings.siteName}`;
  /* پیش‌فرض JPG است، نه WebP: خزنده‌ی واتساپ WebP را برای پیش‌نمایش
     نمی‌خواند. `og-default.jpg` از قبل در ریپو هست (۱۲۰۰×۶۳۰). */
  const ogImageUrl = ogImageOpt ?? `${settings.siteUrl}/images/og-default.jpg`;
  /* ابعاد: اگر صفحه اعلام کرده باشد استفاده می‌شود، وگرنه پیش‌فرض کارت برند. */
  const ogW = ogImageWidth && ogImageWidth > 0 ? ogImageWidth : 1200;
  const ogH = ogImageHeight && ogImageHeight > 0 ? ogImageHeight : 630;
  /* اگر توضیح از قبل با نام سایت شروع شود، دوباره تکرارش نکن */
  const ogImageAlt = ogImageOpt
    ? title
    : description.startsWith(settings.siteName)
      ? description.slice(0, 120)
      : `${settings.siteName} — ${description.slice(0, 80)}`;
  return html`<!doctype html>
<html lang="fa" dir="rtl" class="no-js">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${fullTitle}</title>
  <meta name="description" content="${description}">
  ${noIndex ? html`<meta name="robots" content="noindex, nofollow">` : html`<link rel="canonical" href="${settings.siteUrl}${currentPath}">`}
  <meta name="theme-color" content="#FAF7F2">
  <meta property="og:type" content="${ogType}">
  <meta property="og:locale" content="fa_IR">
  <meta property="og:site_name" content="${settings.siteName}">
  <meta property="og:title" content="${fullTitle}">
  <meta property="og:description" content="${description}">
  <meta property="og:url" content="${settings.siteUrl}${currentPath}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${fullTitle}">
  <meta name="twitter:description" content="${description}">
  ${ogImageUrl
    ? html`<meta property="og:image" content="${ogImageUrl}">
  <meta property="og:image:secure_url" content="${ogImageUrl}">
  <meta property="og:image:type" content="image/jpeg">
  <meta property="og:image:width" content="${ogW}">
  <meta property="og:image:height" content="${ogH}">
  <meta property="og:image:alt" content="${ogImageAlt}">
  <meta name="twitter:image" content="${ogImageUrl}">
  <meta name="twitter:image:alt" content="${ogImageAlt}">`
    : ""}
  <link rel="preload" href="/fonts/Estedad-Variable.woff2" as="font" type="font/woff2" crossorigin fetchpriority="high">
  <link rel="preload" href="/fonts/Vazirmatn-Variable.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="/css/tokens.css?v=4">
  <link rel="stylesheet" href="/css/base.css?v=3">
  <link rel="stylesheet" href="/css/components.css?v=3">
  <link rel="stylesheet" href="/css/pages.css?v=5">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  ${jsonLd ? html`<script type="application/ld+json">${raw(serializeJsonLd(jsonLd))}</script>` : ""}
</head>
<body class="${bodyClass}" data-page="${currentPath}" data-wa-number="${settings.whatsappNumber}" data-site-url="${settings.siteUrl}"${productId ? html` data-product-id="${productId}"` : ""}>
  <a class="skip-link" href="#main">پرش به محتوای اصلی</a>
  <script>document.documentElement.classList.remove('no-js');</script>
  ${SiteHeader({ currentPath, settings })}
  <main id="main">
    ${body}
  </main>
  ${SiteFooter(settings)}
  ${MobileNav(currentPath)}
  ${settings.creditText ? CreditSheet({ links: creditLinks(settings) }) : ""}
  <div class="toast" data-toast role="status" aria-live="polite"></div>
  <script src="/js/app.js?v=3" defer></script>
  <script src="/js/analytics.js?v=1" defer></script>
  ${scripts.map((src) => html`<script src="${src}?v=3" defer></script>`)}
  <!-- برگه‌ی اعتبار سازنده در فوتر همه‌ی صفحات است — اسکریپتش هم همیشه -->
  ${settings.creditText
    ? html`<script src="/js/credit-sheet.js?v=2" defer></script>`
    : ""}
  ${moduleScripts.map((src) => html`<script type="module" src="${src}?v=3"></script>`)}
</body>
</html>`;
}
