import { html, type SafeHtml } from "../lib/html";
import { icons } from "../lib/icons";
import { formatWeightFa, toPersianDigits } from "../lib/weight";
import { buildResponsiveImage } from "../lib/images";
import { ProductCard } from "../components/product-card";
import { goldDust } from "../components/ornament";
import { waHref } from "../components/layout";
import { buildSingleProductQuote } from "../lib/whatsapp";
import type { ProductImage, ProductWithImage, SiteSettings } from "../lib/types";

/**
 * صفحه محصول — کانسپت تأییدشده:
 * ویوور 3D (درگ چرخش، پینچ/دکمه زوم) + کارت مشخصات شیشه‌ای شناور
 * + نوار چسبان CTA موبایل + محصولات مرتبط.
 * هیچ قیمتی — وزن با فرمت استاندارد و ارقام فارسی.
 */

export function ProductPage(opts: {
  settings: SiteSettings;
  product: ProductWithImage;
  images: ProductImage[];
  related: ProductWithImage[];
}): SafeHtml {
  const { settings, product: p, images, related } = opts;
  const weightFa = formatWeightFa(p.weight_soot);
  const hero = buildResponsiveImage(p.image_path, p.title_fa, { sizes: "(max-width: 959px) 100vw, 46vw" });

  /* قالب پیام دقیقاً از ماژول مشترک (docs/04) — تک‌قلمی، با لینک مطلق */
  const waText = buildSingleProductQuote(
    { slug: p.slug, title: p.title_fa, weightSoot: p.weight_soot },
    { siteUrl: settings.siteUrl, whatsappNumber: settings.whatsappNumber },
  );

  const wa = waHref(settings, waText);

  // اگر چند عکس ثبت شده باشد، گالری نمایش داده می‌شود
  const gallery = images.length > 1 ? images : [];

  return html`
    <div class="container">
      <div class="pdp">
        <!-- =============== ویوور سه‌بعدی =============== -->
        <div>
          <div class="pdp-viewer" data-pdp-viewer aria-label="نمای سه‌بعدی ${p.title_fa}">
            ${goldDust(10, 5)}
            <div class="pdp-viewer__stage">
              <div class="pdp-viewer__shadow" aria-hidden="true"></div>
              ${hero
                ? html`<img
                    class="pdp-viewer__img"
                    src="${hero.src}"
                    srcset="${hero.srcset}"
                    sizes="${hero.sizes}"
                    alt="${p.image_alt ?? p.title_fa}"
                    width="1200"
                    height="1200"
                    data-pdp-image
                    fetchpriority="high"
                    loading="eager"
                    decoding="async"
                    draggable="false"
                  >`
                : html`<div class="pdp-viewer__img" style="display:grid;place-items:center;background:var(--c-cream-deep);border-radius:50%">
                    <span style="font-family:var(--font-display);font-weight:800;font-size:3rem;color:var(--c-gold-deep)">${p.title_fa.charAt(0)}</span>
                  </div>`}
            </div>

            <span class="pdp-viewer__chip" aria-label="وزن ${weightFa}">
              ${icons.scale}
              ${weightFa}
            </span>

            <span class="pdp-viewer__hint" data-viewer-hint>
              ${icons.rotate}
              برای چرخش بکشید · دوانگشتی زوم کنید
            </span>

            <div class="pdp-viewer__tools">
              <button type="button" class="btn-icon" data-viewer-zoom="in" aria-label="بزرگ‌نمایی">${icons.zoomIn}</button>
              <button type="button" class="btn-icon" data-viewer-zoom="out" aria-label="کوچک‌نمایی">${icons.zoomOut}</button>
              <button type="button" class="btn-icon" data-viewer-reset aria-label="بازنشانی نما">${icons.rotate}</button>
            </div>

          </div>

          <!-- کارت مشخصات شیشه‌ای (زیر ویوور در موبایل، شناور روی آن در دسکتاپ) -->
          <div class="pdp-spec-card">
            <div class="pdp-spec-card__grid">
              <div class="pdp-spec-card__item">
                <span class="pdp-spec-card__label">وزن</span>
                <span class="pdp-spec-card__value pdp-spec-card__value--weight">${weightFa}</span>
              </div>
              <div class="pdp-spec-card__item">
                <span class="pdp-spec-card__label">عیار</span>
                <span class="pdp-spec-card__value">${p.purity ?? "۱۸ عیار"}</span>
              </div>
              <div class="pdp-spec-card__item">
                <span class="pdp-spec-card__label">ابعاد</span>
                <span class="pdp-spec-card__value">${p.dimensions ?? "—"}</span>
              </div>
            </div>
          </div>

          ${gallery.length > 0
            ? html`
              <div class="pdp-thumbs" role="group" aria-label="گالری تصاویر">
                ${images.map((img, i) => {
                  const ri = buildResponsiveImage(img.path, img.alt_fa ?? p.title_fa, { sizes: "64px" });
                  const full = buildResponsiveImage(img.path, img.alt_fa ?? p.title_fa, { sizes: "(max-width: 959px) 100vw, 46vw" });
                  return html`
                    <button type="button" class="${i === 0 ? "is-active" : ""}" data-thumb data-full-src="${full?.src ?? img.path}" data-full-srcset="${full?.srcset ?? ""}" aria-label="تصویر ${toPersianDigits(i + 1)}">
                      <img src="${ri?.src ?? img.path}" alt="${img.alt_fa ?? p.title_fa}" width="64" height="64" loading="lazy" decoding="async">
                    </button>
                  `;
                })}
              </div>
            `
            : ""}
        </div>

        <!-- =============== اطلاعات محصول =============== -->
        <div class="pdp-info">
          <nav class="pdp-breadcrumb" aria-label="مسیر صفحه">
            <a href="/">خانه</a>
            ${icons.chevronStart}
            <a href="/shop">فروشگاه</a>
            ${p.category_slug ? html`${icons.chevronStart}<a href="/collections/${p.category_slug}">${p.category_name ?? p.category_slug}</a>` : ""}
          </nav>

          <div>
            <span class="eyebrow" style="margin-block-end:var(--sp-2)">${p.category_name ?? "کالکشن Masi"}</span>
            <h1 class="pdp-title">${p.title_fa}</h1>
          </div>

          ${p.description ? html`<p class="pdp-desc">${p.description}</p>` : ""}

          <dl class="pdp-specs">
            <div><dt>عیار</dt><dd>${p.purity ?? "۱۸ عیار"}</dd></div>
            <div><dt>ابعاد</dt><dd>${p.dimensions ?? "—"}</dd></div>
            <div><dt>جنس</dt><dd>طلای زرد ۱۸ عیار</dd></div>
            <div><dt>ساخت</dt><dd>دست‌ساز · آتلیه Masi</dd></div>
          </dl>

          <div class="pdp-swatches">
            <span class="pdp-swatches__label">رنگ طلا</span>
            <div class="pdp-swatches__row">
              <button type="button" class="swatch is-active" style="background:linear-gradient(140deg,#f2dda9,#c9a86a 60%,#a8874a)" aria-label="طلای زرد" aria-pressed="true"></button>
              <button type="button" class="swatch" style="background:linear-gradient(140deg,#fbf3e4,#e8dcc8 60%,#cdbfa4)" aria-label="طلای سفید" aria-pressed="false"></button>
              <button type="button" class="swatch" style="background:linear-gradient(140deg,#f6d7c3,#d9a884 60%,#b98a63)" aria-label="طلای رزگلد" aria-pressed="false"></button>
            </div>
          </div>

          <!-- استپر + استعلام -->
          <div class="pdp-buy">
            <div class="pdp-buy__row">
              <div class="stepper" data-stepper aria-label="تعداد">
                <button type="button" data-step="-1" aria-label="کاهش تعداد">${icons.minus}</button>
                <span class="stepper__value" data-step-value>۱</span>
                <button type="button" data-step="1" aria-label="افزایش تعداد">${icons.plus}</button>
              </div>
              <button
                type="button"
                class="btn btn-primary"
                data-quick-add
                data-product-id="${p.id}"
                data-slug="${p.slug}"
                data-title="${p.title_fa}"
                data-weight="${p.weight_soot}"
                data-image="${p.image_path ?? ""}"
                data-alt="${p.image_alt ?? p.title_fa}"
                data-with-qty="1"
              >
                ${icons.bag}
                افزودن به سبد استعلام
              </button>
            </div>

            <a class="pdp-wa" href="${wa}" data-inquiry-cta ${settings.whatsappNumber ? html`target="_blank" rel="noopener"` : ""}>
              ${icons.whatsapp}
              استعلام همین قطعه در واتساپ
            </a>

            <div class="hero__badges" style="margin-block-start:var(--sp-1)">
              <span>${icons.medal} شناسنامه اصالت</span>
              <span>${icons.gift} بسته‌بندی هدیه</span>
              <span>${icons.truck} ارسال بیمه‌شده</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- نوار چسبان موبایل -->
    <div class="pdp-sticky" data-pdp-sticky>
      <span class="pdp-sticky__weight">
        <span>وزن</span>
        <strong>${weightFa}</strong>
      </span>
      <button
        type="button"
        class="btn btn-primary"
        data-quick-add
        data-product-id="${p.id}"
        data-slug="${p.slug}"
        data-title="${p.title_fa}"
        data-weight="${p.weight_soot}"
        data-image="${p.image_path ?? ""}"
        data-alt="${p.image_alt ?? p.title_fa}"
        data-with-qty="1"
      >
        ${icons.bag}
        افزودن به سبد
      </button>
      <a class="btn-icon" href="${wa}" ${settings.whatsappNumber ? html`target="_blank" rel="noopener"` : ""} aria-label="استعلام در واتساپ">${icons.whatsapp}</a>
    </div>

    <!-- محصولات مرتبط -->
    ${related.length > 0
      ? html`
        <section class="related container" aria-labelledby="related-title">
          <div class="section-head">
            <div class="section-head__title">
              <span class="eyebrow">پیشنهاد Masi</span>
              <h2 id="related-title" class="kinetic-title">شاید این‌ها را هم <span class="thin">بپسندید</span></h2>
            </div>
            <a class="btn btn-ghost btn-sm" href="/shop">همه محصولات ${icons.chevronStart}</a>
          </div>
          <div class="product-grid">
            ${related.slice(0, 4).map((r) => ProductCard(r))}
          </div>
        </section>
      `
      : ""}
  `;
}

/** JSON-LD محصول — بدون قیمت (فقط نام، تصویر، وزن) */
export function productJsonLd(p: ProductWithImage, settings: SiteSettings): string {
  const img = buildResponsiveImage(p.image_path, p.title_fa);
  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.title_fa,
    description: p.description ?? undefined,
    sku: p.slug,
    category: p.category_name ?? undefined,
    brand: { "@type": "Brand", name: settings.siteName },
    material: "طلای زرد ۱۸ عیار",
    weight: {
      "@type": "QuantitativeValue",
      value: p.weight_soot / 1000,
      unitText: "گرم",
    },
    /* توجه: هیچ فیلد قیمتی در JSON-LD نیست — تصمیم فریز شده.
       قیمت روز فقط از طریق واتساپ اعلام می‌شود. */
    offers: {
      "@type": "Offer",
      availability: "https://schema.org/InStock",
      url: `${settings.siteUrl}/products/${p.slug}`,
      seller: { "@type": "Organization", name: settings.siteName },
    },
  };
  if (img) data.image = `${settings.siteUrl}${img.src}`;
  return JSON.stringify(data);
}
