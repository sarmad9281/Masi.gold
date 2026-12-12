import { html, type SafeHtml } from "../lib/html";
import { icons } from "../lib/icons";
import { toPersianDigits } from "../lib/weight";
import { buildResponsiveImage } from "../lib/images";
import { ProductGrid } from "../components/product-card";
import { goldDust, flourishSvg } from "../components/ornament";
import type { Category, ProductWithImage, SiteSettings } from "../lib/types";

export function CollectionPage(opts: {
  settings: SiteSettings;
  category: Category;
  products: ProductWithImage[];
  allCategories: Category[];
}): SafeHtml {
  const { category, products, allCategories } = opts;
  return html`
    <div class="page-glow">
      <div class="container">
        <section class="collection-hero" aria-labelledby="collection-title">
          ${goldDust(12, 4)}
          <span class="collection-hero__icon" aria-hidden="true">${icons.sparkles}</span>
          <div class="collection-hero__body">
            <span class="eyebrow eyebrow--center" style="color:rgba(255,253,248,.92)">کالکشن</span>
            <h1 id="collection-title">${category.name_fa}</h1>
            <p>${category.description ?? "مجموعه‌ای از پلاک‌های دست‌ساز Masi با خطاطی فارسی و عیار ۱۸."}</p>
            <span class="collection-hero__count">
              ${icons.sparkles}
              ${toPersianDigits(products.length)} قطعه در این کالکشن
            </span>
          </div>
        </section>

        <div class="flourish" aria-hidden="true" style="margin-block-end:var(--sp-8)">${flourishSvg}</div>

        <div class="section-head section-head--stack-mobile" style="margin-block-end:var(--sp-5)">
          <div class="section-head__title">
            <span class="eyebrow">همه‌ی قطعات</span>
          </div>
          <div class="filter-options filter-options--wrap">
            <a class="chip is-active" href="/collections/${category.slug}">${category.name_fa}</a>
            ${allCategories
              .filter((c) => c.slug !== category.slug)
              .slice(0, 3)
              .map((c) => html`<a class="chip" href="/collections/${c.slug}">${c.name_fa}</a>`)}
            <a class="chip" href="/shop">همه محصولات</a>
          </div>
        </div>

        ${ProductGrid(products, { priorityCount: 4 })}
      </div>
    </div>
  `;
}
