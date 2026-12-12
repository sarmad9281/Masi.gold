import { html, type SafeHtml } from "../lib/html";
import { icons } from "../lib/icons";
import { formatWeightFa } from "../lib/weight";
import type { ProductWithImage } from "../lib/types";

/**
 * کارت محصول — اسپک docs/03-pages-and-ux.md
 * عکس بزرگ، نام، بج وزن، دکمه + شناور، افکت Tilt سه‌بعدی
 * بدون قیمت — فقط وزن.
 */

/** تصویر جایگزین زیبا وقتی هنوز عکس محصولی در ریپو نیست (فاز ۰/۱) */
function PlaceholderMedia(title: string): SafeHtml {
  const initial = title.trim().charAt(0) || "M";
  return html`
    <div
      aria-hidden="true"
      style="
        position:absolute; inset:0; display:grid; place-items:center;
        background:
          radial-gradient(80% 70% at 50% 28%, #fffefb, transparent 60%),
          linear-gradient(160deg, #f4ecdd, #e6d6b8 70%, #dcc9a4);
      "
    >
      <span
        style="
          inline-size: 58%; aspect-ratio: 1; border-radius: 50%;
          display: grid; place-items: center;
          background: radial-gradient(circle at 32% 26%, #fff9ea 0%, #f0dfb6 20%, #d5b87c 48%, #b0904f 78%, #8a6a30 100%);
          box-shadow: 0 1px 1px rgba(255,255,255,.6) inset, 0 -8px 16px rgba(110,82,32,.4) inset, 0 18px 30px -16px rgba(110,82,32,.55);
          font-family: var(--font-display); font-weight: 800; font-size: clamp(1.2rem, 3vw, 1.6rem);
          color: rgba(255,251,238,.95); text-shadow: 0 1px 2px rgba(110,82,32,.45);
          padding-block-end: .1em;
        "
      >${initial}</span>
      <span style="position:absolute;inset-block-end:8%;font-size:var(--fs-micro);color:rgba(110,82,32,.55);letter-spacing:.14em" dir="ltr">MASI.GOLD</span>
    </div>
  `;
}

export function ProductCard(p: ProductWithImage, opts: { href?: string } = {}): SafeHtml {
  const href = opts.href ?? `/products/${p.slug}`;
  const weightFa = formatWeightFa(p.weight_soot);
  return html`
    <article class="product-card" data-tilt-card>
      <a class="product-card__media" href="${href}" aria-label="${p.title_fa} — ${weightFa}">
        ${p.image_path
          ? html`<img
              src="${p.image_path}"
              alt="${p.image_alt ?? p.title_fa}"
              loading="lazy"
              decoding="async"
              width="800"
              height="848"
            >`
          : PlaceholderMedia(p.title_fa)}

        <span class="weight-badge">${icons.scale}<span>${weightFa}</span></span>
        <button
          type="button"
          class="quick-add"
          data-quick-add
          data-slug="${p.slug}"
          data-title="${p.title_fa}"
          data-weight="${p.weight_soot}"
          aria-label="افزودن ${p.title_fa} به سبد استعلام"
        >${icons.plus}</button>
      </a>

      <a class="product-card__body" href="${href}">
        <span>
          <span class="product-card__title">${p.title_fa}</span>
          ${p.category_name ? html`<span class="product-card__cat">${p.category_name}</span>` : ""}
        </span>
        <span class="visually-hidden">${weightFa}</span>
      </a>
    </article>
  `;
}

export function ProductGrid(products: ProductWithImage[]): SafeHtml {
  if (products.length === 0) {
    return html`
      <div class="card" style="padding:var(--sp-8);text-align:center">
        <p class="text-muted">هنوز محصولی برای نمایش نیست. به‌زودی کالکشن‌ها این‌جا می‌آیند.</p>
      </div>
    `;
  }
  return html`<div class="product-grid">${products.map((p) => ProductCard(p))}</div>`;
}
