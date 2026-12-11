import { html, type SafeHtml } from "../lib/html";
import { icons } from "../lib/icons";
import { formatWeightFa, toPersianDigits } from "../lib/weight";
import { ProductGrid } from "../components/product-card";
import type { Category, ProductWithImage, SiteSettings } from "../lib/types";

/**
 * صفحه پایه فاز ۱ — پیش‌نمایش سیستم طراحی + اثبات اتصال D1 با داده واقعی.
 * صفحه اصلی کامل (هیرو/کالکشن نهایی/محصول مرتبط) در فاز ۲ ساخته می‌شود.
 * هیچ قیمتی — نه در این صفحه و نه در هیچ جای سایت.
 */

function Particles(): SafeHtml {
  const dots = Array.from({ length: 16 }, (_, i) => {
    const left = (i * 37 + 8) % 94;
    const top = (i * 53 + 12) % 80;
    const size = 2 + ((i * 7) % 4);
    const dur = 9 + ((i * 5) % 10);
    const delay = (i * 1.3) % 8;
    const drift = ((i % 5) - 2) * 16;
    const style = `inset-inline-start:${left}%;inset-block-start:${top}%;--size:${size}px;--dur:${dur}s;--delay:${delay}s;--drift:${drift}px`;
    return html`<span style="${style}"></span>`;
  });
  return html`<div class="hero__particles" aria-hidden="true">${dots}</div>`;
}

const COLLECTION_BG: Record<string, string> = {
  plaque: "linear-gradient(150deg,#f4ecdc,#dfc9a1 60%,#c8ad7c)",
  necklace: "linear-gradient(150deg,#ead9bd,#c9a86a)",
  bracelet: "linear-gradient(150deg,#2c2a24,#1c1b18)",
};

export function FoundationHome(
  s: SiteSettings,
  data: { products: ProductWithImage[]; featured: ProductWithImage[]; categories: Category[] },
): SafeHtml {
  const { products, featured, categories } = data;
  const showcase = featured.length > 0 ? featured : products.slice(0, 4);
  // شماره واتساپ فقط از تنظیمات می‌آید؛ اگر تنظیم نشده باشد به صفحه تماس می‌رویم
  const waHref = s.whatsappNumber ? `https://wa.me/${s.whatsappNumber}` : "/contact";
  const weightSamples = [1750, 2000, 750];

  return html`
    <section class="hero">
      <div class="hero__bg" aria-hidden="true"></div>
      ${Particles()}

      <div class="container hero__inner">
        <div class="hero__copy">
          <span class="eyebrow">پیش‌نمایش فاز ۱ — زیرساخت و پایه</span>
          <h1 class="hero__title">
            درخششِ <span class="gold">ظریف</span>،<br>
            ماندگار در دستانِ تو
          </h1>
          <p class="hero__lead">
            Masi.gold خانه‌ی پلاک‌های طلا با اجرت دست‌ساز و اصالت ایرانی است.
            محصولات را ببینید، وزنشان را مقایسه کنید و برای استعلام قیمت روز در واتساپ با ما در گفت‌وگو باشید.
          </p>
          <div class="hero__actions">
            <a class="btn btn-primary" href="/shop">
              مشاهده کالکشن
              ${icons.chevronStart}
            </a>
            <a class="btn btn-secondary" href="${waHref}" ${s.whatsappNumber ? "target=\"_blank\" rel=\"noopener\"" : ""}>
              ${icons.whatsapp}
              گفت‌وگو در واتساپ
            </a>
          </div>
          <div class="hero__meta">
            <span>${icons.shield} اصالت و عیار تضمینی</span>
            <span>${icons.gift} بسته‌بندی هدیه</span>
            <span>${icons.scale} وزن دقیق به گرم و سوت</span>
          </div>
        </div>

        <div class="hero__stage" data-tilt-stage aria-label="پیش‌نمایش سه‌بعدی پلاک طلا">
          <div class="hero__glow" aria-hidden="true"></div>
          <div class="hero__layer hero__layer--silk" aria-hidden="true"></div>
          <div class="hero__layer hero__layer--frame" aria-hidden="true"></div>
          <div class="hero__layer hero__layer--piece" aria-hidden="true"><span>M</span></div>
          <div class="hero__layer hero__layer--tag">
            ${icons.scale}
            <span>${formatWeightFa(1750)}</span>
          </div>
          <div class="hero__layer hero__layer--tag2">دست‌ساز · ۱۸ عیار</div>
        </div>
      </div>
    </section>

    <section class="section" aria-labelledby="showcase-title" style="padding-block-end:clamp(2rem,5vw,3rem)">
      <div class="container">
        <div class="section-head">
          <div>
            <span class="eyebrow">از پایگاه داده D1</span>
            <h2 id="showcase-title">منتخب محصولات</h2>
          </div>
          <a class="btn btn-ghost btn-sm" href="/shop">همه محصولات ${icons.chevronStart}</a>
        </div>
        ${ProductGrid(showcase)}
      </div>
    </section>

    <section class="section" aria-labelledby="collections-title" style="padding-block-start:0">
      <div class="container">
        <div class="section-head">
          <div>
            <span class="eyebrow">کالکشن‌ها</span>
            <h2 id="collections-title">دسته‌بندی‌ها</h2>
          </div>
        </div>

        <div class="collection-grid">
          ${categories.slice(0, 3).map(
            (c, i) => html`
              <a
                class="collection-card"
                href="/collections/${c.slug}"
                style="--collection-bg:${COLLECTION_BG[c.slug] ?? "linear-gradient(150deg,#f0e4cd,#d8c094)"}"
              >
                <div class="collection-card__body" style="${i === 2 ? "" : ""}">
                  <span class="collection-card__name">${c.name_fa}</span>
                  <span class="collection-card__meta">${c.description ?? "مشاهده کالکشن"}</span>
                </div>
              </a>
            `,
          )}
        </div>
      </div>
    </section>

    <section class="section" aria-labelledby="weights-title" style="padding-block-start:0">
      <div class="container">
        <div class="section-head">
          <div>
            <span class="eyebrow">سیستم وزن</span>
            <h2 id="weights-title">همیشه دقیق: گرم و سوت</h2>
          </div>
          <a class="btn btn-ghost btn-sm" href="/status">وضعیت زیرساخت ${icons.chevronStart}</a>
        </div>

        <p class="text-muted" style="max-inline-size:44rem;margin-block-end:var(--sp-6)">
          وزن هر قطعه فقط به‌صورت عدد صحیح «سوت» ذخیره می‌شود (۱ گرم = ۱۰۰۰ سوت) و در همه‌جای سایت —
          محصول، سبد استعلام و پیام واتساپ — با یک فرمت یکسان نمایش داده می‌شود. هیچ محاسبه‌ای با اعشار انجام نمی‌شود.
        </p>

        <div class="proof-row">
          ${weightSamples.map(
            (w) => html`
              <div class="proof-chip">
                <code>weight_soot = ${w}</code>
                <span>${formatWeightFa(w)}</span>
              </div>
            `,
          )}
        </div>
      </div>
    </section>

    <section class="section" aria-labelledby="trust-title" style="padding-block-start:0">
      <div class="container">
        <div class="section-head">
          <div>
            <span class="eyebrow">اعتماد</span>
            <h2 id="trust-title">چرا Masi.gold</h2>
          </div>
        </div>

        <div class="trust-grid">
          <div class="trust-item">
            <span class="trust-item__icon">${icons.shield}</span>
            <h3>اصالت و عیار</h3>
            <p>تمامی پلاک‌ها با عیار مشخص و تضمین اصالت عرضه می‌شوند.</p>
          </div>
          <div class="trust-item">
            <span class="trust-item__icon">${icons.gift}</span>
            <h3>بسته‌بندی هدیه</h3>
            <p>هر سفارش در جعبه‌ی اختصاصی Masi و آماده‌ی هدیه‌دادن ارسال می‌شود.</p>
          </div>
          <div class="trust-item">
            <span class="trust-item__icon">${icons.truck}</span>
            <h3>ارسال امن</h3>
            <p>ارسال بیمه‌شده و پیگیری کامل تا لحظه‌ی تحویل.</p>
          </div>
        </div>
      </div>
    </section>

    <section class="section" style="padding-block-start:0">
      <div class="container">
        <div class="cta-band">
          <span class="eyebrow">استعلام قیمت روز</span>
          <h2>قیمت‌ها همیشه به‌روز و در واتساپ</h2>
          <p>
            به‌دلیل نوسان روزانه‌ی طلا، قیمتی در سایت نمایش داده نمی‌شود.
            محصولات را به سبد استعلام اضافه کنید و سفارش خود را با یک پیام آماده در واتساپ نهایی کنید.
          </p>
          <div class="hero__actions">
            <a class="btn btn-primary" href="${waHref}" ${s.whatsappNumber ? "target=\"_blank\" rel=\"noopener\"" : ""}>
              ${icons.whatsapp}
              استعلام در واتساپ
            </a>
            <a class="btn btn-secondary" href="/status">وضعیت اتصال D1</a>
          </div>
        </div>
      </div>
    </section>
  `;
}
