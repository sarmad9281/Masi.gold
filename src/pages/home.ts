import { html, type SafeHtml } from "../lib/html";
import { icons } from "../lib/icons";
import { formatWeightFa, toPersianDigits } from "../lib/weight";
import { buildResponsiveImage } from "../lib/images";
import { ProductCard } from "../components/product-card";
import { goldDust, plaqueFrameSvg, flourishSvg } from "../components/ornament";
import { waHref } from "../components/layout";
import type { Category, ProductWithImage, SiteSettings } from "../lib/types";

/**
 * خانه — کانسپت تأییدشده:
 * هیرو با قاب طلایی کارتوش + تیتر نمایشی + ذرات طلایی + بج‌های شیشه‌ای
 * کارت‌های محصول با عمق، کالکشن استک، داستان برند، اعتماد، CTA
 * هیچ قیمتی — فقط وزن با ارقام فارسی.
 */

type CategoryWithCount = Category & { product_count: number; image_path: string | null; image_width?: number | null; image_height?: number | null };

function HeroPiece(p: ProductWithImage | undefined): SafeHtml {
  if (!p?.image_path) {
    return html`<div class="hero__piece" aria-hidden="true">
      <div class="hero__piece-fallback"></div>
    </div>`;
  }
  const img = buildResponsiveImage(p.image_path, "پلاک طلا", { sizes: "(max-width: 640px) 42vw, 240px", width: p.image_width ?? null, height: p.image_height ?? null });
  return html`
    <div class="hero__piece" aria-hidden="true">
      <img
        src="${img?.src ?? p.image_path}"
        srcset="${img?.srcset ?? ""}"
        sizes="(max-width: 640px) 42vw, 240px"
        alt=""
        width="800"
        height="800"
        loading="eager"
        fetchpriority="high"
        decoding="sync">
    </div>
  `;
}

export function HomePage(opts: {
  settings: SiteSettings;
  heroProduct?: ProductWithImage;
  featured: ProductWithImage[];
  newest: ProductWithImage[];
  categories: CategoryWithCount[];
  shelf: ProductWithImage[];
  totalProducts: number;
}): SafeHtml {
  const { settings, heroProduct, featured, newest, categories, shelf, totalProducts } = opts;
  const wa = waHref(settings, "سلام، وقت بخیر.\nبرای استعلام قیمت روز پلاک‌های طلا با شما تماس گرفتم.");
  const showcase = featured.length > 0 ? featured.slice(0, 8) : newest.slice(0, 8);

  /* کارت‌های بادبزنی: سه محصول یکتا (بدون تکرار اسلاگ) */
  const seen = new Set<string>();
  const fanCards = [...shelf, ...newest, ...featured]
    .filter((p) => {
      if (seen.has(p.slug)) return false;
      seen.add(p.slug);
      return true;
    })
    .slice(0, 3);

  return html`
    <!-- ==================== هیرو (کانسپت: پلاک طلایی با تیتر داخل آن + مدالیون شناور) ==================== -->
    <section class="hero page-glow" aria-labelledby="hero-title">
      <div class="hero__bg" aria-hidden="true"></div>
      ${goldDust(22, 3)}

      <div class="container">
        <div class="hero__layout">
          <div class="hero__stage-wrap">
            <div class="hero__stage" data-hero-stage>
              <div class="hero__halo" aria-hidden="true"></div>

              <div class="hero__frame" aria-hidden="true">
                ${plaqueFrameSvg}
              </div>

              <!-- تیتر داخل پلاک — همان چیدمان کانسپت -->
              <div class="hero__frame-copy">
                <span class="hero__kicker">MASI · GOLD ATELIER</span>
                <h1 class="hero__headline" id="hero-title">
                  درخششِ <em>ابدی</em><br>هنر و زیبایی
                </h1>
                <span class="hero__pledge">ساخته‌ی دست · عیار ۱۸</span>
              </div>

              <!-- مدالیون محصول، شناور روی لبه‌ی پلاک -->
              ${HeroPiece(heroProduct)}

              <span class="hero__float hero__float--weight">
                ${icons.scale}
                ${heroProduct ? formatWeightFa(heroProduct.weight_soot) : formatWeightFa(1750)}
              </span>
              <span class="hero__float hero__float--tag">
                ${icons.sparkles}
                کالکشن جدید
              </span>
            </div>
          </div>

          <div class="hero__lead">
            <span class="eyebrow">ماسی · خانه‌ی پلاک‌های طلا</span>
            <p class="hero__sub">
              پلاک‌های طلا با خطاطی فارسی، کنده‌کاری دست و عیار ۱۸ — ساخته‌شده در آتلیه‌ی Masi
              تا سال‌ها روی گردن تو بدرخشد. قیمت روز، شفاف در واتساپ.
            </p>
            <div class="hero__cta">
              <a class="btn btn-primary btn-lg" href="/shop">
                مشاهده کالکشن
                ${icons.chevronStart}
              </a>
              <a class="btn btn-secondary btn-lg" href="${wa}" ${settings.whatsappNumber ? html`target="_blank" rel="noopener"` : ""}>
                ${icons.whatsapp}
                استعلام واتساپ
              </a>
            </div>
            <div class="hero__badges">
              <span>${icons.medal} اصالت و عیار تضمینی</span>
              <span>${icons.gift} بسته‌بندی هدیه</span>
              <span>${icons.scale} وزن دقیق گرم و سوت</span>
            </div>
          </div>
        </div>

        <!-- کارت‌های بادبزنی شماره‌دار (کانسپت) -->
        ${fanCards.length > 0
          ? html`
            <div class="hero-fan" aria-label="پیش‌نمایش محصولات">
              ${fanCards.reverse().map((p, i) => {
                const img = buildResponsiveImage(p.image_path, p.title_fa, { sizes: "(max-width: 640px) 34vw, 180px", width: p.image_width ?? null, height: p.image_height ?? null });
                return html`
                  <a class="hero-fan__card" href="/products/${p.slug}" style="--i:${i}" aria-label="${p.title_fa} — ${formatWeightFa(p.weight_soot)}">
                    <span class="hero-fan__num">${toPersianDigits(i + 1)}</span>
                    <span class="hero-fan__flag">${i === 0 ? "جدید" : "موجود"}</span>
                    <span class="hero-fan__media">
                      ${img
                        ? html`<img src="${img.src}" srcset="${img.srcset}" sizes="${img.sizes}" alt="${p.image_alt ?? p.title_fa}" width="360" height="360" loading="eager" decoding="async">`
                        : ""}
                    </span>
                    <span class="hero-fan__name">${p.title_fa}</span>
                    <span class="hero-fan__weight">${formatWeightFa(p.weight_soot)}</span>
                  </a>
                `;
              })}
              <span class="hero-fan__dots" aria-hidden="true"><i></i><i></i><i></i></span>
            </div>
          `
          : ""}
      </div>
    </section>

    <!-- ==================== نوار اعتماد ==================== -->
    <div class="trust-strip" aria-label="مزیت‌های Masi">
      <div class="trust-strip__item">
        ${icons.shield}
        <span class="trust-strip__text"><strong>عیار ۱۸</strong><span>تضمین اصالت</span></span>
      </div>
      <div class="trust-strip__item">
        ${icons.gift}
        <span class="trust-strip__text"><strong>بسته‌بندی هدیه</strong><span>جعبه‌ی اختصاصی</span></span>
      </div>
      <div class="trust-strip__item">
        ${icons.truck}
        <span class="trust-strip__text"><strong>ارسال امن</strong><span>بیمه‌شده و پیگیری</span></span>
      </div>
      <div class="trust-strip__item">
        ${icons.whatsapp}
        <span class="trust-strip__text"><strong>پاسخ سریع</strong><span>استعلام در واتساپ</span></span>
      </div>
    </div>

    <!-- ==================== کالکشن‌ها (نامتقارن) ==================== -->
    <section class="section" aria-labelledby="collections-title">
      <div class="container">
        <div class="section-head">
          <div class="section-head__title">
            <span class="eyebrow">کالکشن‌ها</span>
            <h2 id="collections-title" class="kinetic-title">برای هر <span class="thin">لحظه</span></h2>
          </div>
          <a class="btn btn-ghost btn-sm" href="/shop">همه محصولات ${icons.chevronStart}</a>
        </div>

        <div class="collection-layout">
          ${categories.slice(0, 3).map((c) => {
            const img = buildResponsiveImage(c.image_path, c.name_fa, { sizes: "(max-width: 720px) 100vw, 40vw", width: c.image_width ?? null, height: c.image_height ?? null });
            return html`
              <a class="collection-tile" href="/collections/${c.slug}">
                ${img
                  ? html`<img src="${img.src}" srcset="${img.srcset}" sizes="${img.sizes}" alt="${c.name_fa}" width="800" height="600" loading="lazy" decoding="async">`
                  : ""}
                <div class="collection-tile__body">
                  <span class="collection-tile__name">${c.name_fa}</span>
                  <span class="collection-tile__meta">
                    ${toPersianDigits(c.product_count)} قطعه
                    ${icons.chevronStart}
                  </span>
                </div>
              </a>
            `;
          })}
        </div>
      </div>
    </section>

    <!-- ==================== منتخب محصولات ==================== -->
    <section class="section" aria-labelledby="featured-title" style="padding-block-start:0">
      <div class="container">
        <div class="section-head">
          <div class="section-head__title">
            <span class="eyebrow">منتخب آتلیه</span>
            <h2 id="featured-title" class="kinetic-title">پلاک‌های <span class="thin">منتخب</span></h2>
          </div>
          <a class="btn btn-ghost btn-sm" href="/shop">مشاهده همه ${icons.chevronStart}</a>
        </div>

        <div class="product-grid">
          ${showcase.slice(0, 4).map((p, i) => ProductCard(p, { priority: i < 2, flag: i === 0 ? "جدید" : undefined }))}
        </div>

        ${showcase.length > 4
          ? html`<div class="product-grid" style="margin-block-start:var(--sp-4) var(--sp-5)">
              ${showcase.slice(4, 8).map((p) => ProductCard(p))}
            </div>`
          : ""}
      </div>
    </section>

    <!-- ==================== جداکننده‌ی طلایی ==================== -->
    <div class="container" aria-hidden="true"><div class="flourish">${flourishSvg}</div></div>

    <!-- ==================== داستان برند ==================== -->
    <section class="section" aria-labelledby="story-title">
      <div class="container">
        <div class="brand-story">
          <div class="brand-story__media">
            ${heroProduct?.image_path
              ? html`<img src="${buildResponsiveImage(heroProduct.image_path, "پلاک طلا", { sizes: "(max-width: 900px) 100vw, 50vw", width: heroProduct.image_width ?? null, height: heroProduct.image_height ?? null })?.src}" alt="پلاک طلای دست‌ساز Masi" width="900" height="810" loading="lazy" decoding="async">`
              : ""}
            <span class="brand-story__chip">${icons.sparkles} کنده‌کاری دست، خطاطی فارسی</span>
          </div>

          <div class="brand-story__copy">
            <span class="eyebrow">داستان Masi</span>
            <p class="brand-story__quote" id="story-title">
              طلا را <span class="gold-text">امضا</span> می‌کنیم، نه فقط می‌فروشیم.
            </p>
            <p>
              هر پلاک در آتلیه‌ی ما طراحی، قلم‌زنی و پرداخت می‌شود؛ از انتخاب وزن دقیق به سوت
              تا خطاطی فارسی که روی فلز جان می‌گیرد. قطعه‌ای که می‌خرید، شناسنامه‌ی دست سازنده را دارد.
            </p>
            <div class="hero__cta">
              <a class="btn btn-secondary" href="/about">داستان ما را بخوانید</a>
              <a class="btn btn-ghost" href="/custom-order">سفارش اختصاصی ${icons.arrowStart}</a>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- ==================== اعتمادسازی ==================== -->
    <section class="section" aria-labelledby="trust-title" style="padding-block-start:0">
      <div class="container">
        <div class="section-head" style="justify-content:center;text-align:center">
          <div class="section-head__title" style="align-items:center">
            <span class="eyebrow eyebrow--center">قول Masi</span>
            <h2 id="trust-title" class="kinetic-title" style="text-align:center">چرا به ما <span class="thin">اعتماد</span> کنید</h2>
          </div>
        </div>

        <div class="trust-grid">
          <div class="trust-item">
            <span class="trust-item__icon">${icons.medal}</span>
            <h3>اصالت و عیار</h3>
            <p>هر قطعه با عیار ۱۸ و شناسنامه‌ی اصالت عرضه می‌شود؛ بدون استثنا.</p>
          </div>
          <div class="trust-item">
            <span class="trust-item__icon">${icons.gift}</span>
            <h3>بسته‌بندی هدیه</h3>
            <p>جعبه‌ی مخملی اختصاصی Masi، آماده‌ی هدیه‌دادن در همان لحظه.</p>
          </div>
          <div class="trust-item">
            <span class="trust-item__icon">${icons.shield}</span>
            <h3>قیمت روز، شفاف</h3>
            <p>به‌دلیل نوسان طلا، قیمت در واتساپ و بر پایه‌ی نرخ همان روز اعلام می‌شود.</p>
          </div>
        </div>
      </div>
    </section>

    <!-- ==================== CTA واتساپ ==================== -->
    <section class="section" style="padding-block-start:0">
      <div class="container">
        <div class="cta-band">
          ${goldDust(14, 9)}
          <span class="eyebrow" style="position:relative">استعلام قیمت روز</span>
          <h2 class="kinetic-title" style="font-size:var(--fs-h1);position:relative">سفارش خود را با یک <span class="gold-text">پیام</span> نهایی کنید</h2>
          <p style="position:relative">
            محصولات را به سبد استعلام اضافه کنید؛ ما یک پیش‌فاکتور آماده با وزن دقیق هر قطعه می‌سازیم
            و در واتساپ با نرخ همان روز پاسخ می‌دهیم.
          </p>
          <div class="hero__cta" style="position:relative">
            <a class="btn btn-primary btn-lg" href="${wa}" ${settings.whatsappNumber ? html`target="_blank" rel="noopener"` : ""}>
              ${icons.whatsapp}
              استعلام در واتساپ
            </a>
            <a class="btn btn-secondary btn-lg" href="/shop">مشاهده محصولات</a>
          </div>
          <span class="text-soft" style="position:relative;font-size:var(--fs-nano)">
            ${toPersianDigits(totalProducts)} قطعه در کاتالوگ · بدون نمایش قیمت در سایت
          </span>
        </div>
      </div>
    </section>
  `;
}
