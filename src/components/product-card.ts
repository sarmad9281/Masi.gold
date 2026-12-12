import { html, type SafeHtml } from "../lib/html";
import { icons } from "../lib/icons";
import { formatWeightFa } from "../lib/weight";
import { buildResponsiveImage } from "../lib/images";
import type { ProductWithImage } from "../lib/types";

/**
 * کارت محصول — کانسپت تأییدشده:
 * عکس بزرگ، عمق سه‌بعدی + Tilt، بج وزن برجسته، دکمه + شناور.
 * بدون قیمت — فقط نام، دسته و وزن.
 */

/** اگر هنوز عکسی ثبت نشده، یک کارتوش طلایی با حرف اول نام رسم می‌شود */
function Placeholder(t: string): SafeHtml {
  const initial = (t.trim().charAt(0) || "M").toUpperCase();
  return html`
    <div class="product-card__ph" aria-hidden="true">
      <span>${initial}</span>
    </div>
  `;
}

export function ProductCard(p: ProductWithImage, opts: { priority?: boolean; flag?: string } = {}): SafeHtml {
  const href = `/products/${p.slug}`;
  const weightFa = formatWeightFa(p.weight_soot);
  const img = buildResponsiveImage(p.image_path, p.title_fa, { width: p.image_width ?? null, height: p.image_height ?? null });

  return html`
    <article class="product-card" data-tilt-card>
      <a class="product-card__media" href="${href}" aria-label="${p.title_fa} — ${weightFa}">
        ${img
          ? html`<img
              src="${img.src}"
              srcset="${img.srcset}"
              sizes="${img.sizes}"
              alt="${p.image_alt ?? p.title_fa}"
              width="${img.width}"
              height="${img.height}"
              ${opts.priority ? html`loading="eager" fetchpriority="high" decoding="sync"` : html`loading="lazy" decoding="async"`}
            >`
          : Placeholder(p.title_fa)}

        ${opts.flag ? html`<span class="card-flag">${opts.flag}</span>` : ""}

        <span class="weight-badge">${icons.scale}<span>${weightFa}</span></span>

        <button
          type="button"
          class="quick-add"
          data-quick-add
          data-product-id="${p.id}"
          data-slug="${p.slug}"
          data-title="${p.title_fa}"
          data-weight="${p.weight_soot}"
          data-image="${p.image_path ?? ""}"
          data-alt="${p.image_alt ?? p.title_fa}"
          aria-label="افزودن ${p.title_fa} به سبد استعلام"
        >${icons.plus}</button>
      </a>

      <a class="product-card__body" href="${href}">
        <span>
          <span class="product-card__title">${p.title_fa}</span>
          ${p.category_name ? html`<span class="product-card__cat">${p.category_name}</span>` : ""}
        </span>
        <span class="product-card__go" aria-hidden="true">${icons.chevronStart}</span>
        <span class="visually-hidden">${weightFa}</span>
      </a>
    </article>
  `;
}

export function ProductGrid(products: ProductWithImage[], opts: { priorityCount?: number } = {}): SafeHtml {
  if (products.length === 0) {
    return html`
      <div class="empty-state">
        <h2>محصولی پیدا نشد</h2>
        <p>فیلترها را تغییر دهید یا همه‌ی محصولات را ببینید.</p>
        <a class="btn btn-primary" href="/shop">همه محصولات</a>
      </div>
    `;
  }
  const priorityCount = opts.priorityCount ?? 0;
  return html`<div class="product-grid">${products.map((p, i) => ProductCard(p, { priority: i < priorityCount }))}</div>`;
}
