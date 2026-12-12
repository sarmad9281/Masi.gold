import { html, type SafeHtml } from "../lib/html";
import { icons } from "../lib/icons";
import { toPersianDigits } from "../lib/weight";
import { ProductGrid } from "../components/product-card";
import { goldDust, flourishSvg } from "../components/ornament";
import type { Category, ProductWithImage, SiteSettings } from "../lib/types";

/**
 * فروشگاه — گرید ۲/۳/۴، فیلتر دسته و بازه‌ی وزن، جستجوی زنده، مرتب‌سازی.
 * موبایل: Bottom Sheet · دسکتاپ: سایدبار.
 * فیلترها سمت سرور با پارامتر URL کار می‌کنند (لینک‌پذیر/SSR) و JS فقط تجربه را سریع‌تر می‌کند.
 */

export type ShopFilters = {
  category?: string;
  search?: string;
  sort?: "newest" | "lightest" | "heaviest";
  weight?: "all" | "light" | "mid" | "heavy";
};

export const WEIGHT_RANGES = {
  all: { label: "همه", min: undefined, max: undefined },
  light: { label: "سبک · زیر ۲ گرم", min: undefined, max: 1999 },
  mid: { label: "متوسط · ۲ تا ۴ گرم", min: 2000, max: 4000 },
  heavy: { label: "سنگین · بالای ۴ گرم", min: 4001, max: undefined },
} as const;

/** ساخت آدرس با حفظ فیلترهای فعال */
export function shopUrl(base: ShopFilters, patch: Partial<ShopFilters>): string {
  const merged = { ...base, ...patch };
  const params = new URLSearchParams();
  if (merged.category) params.set("category", merged.category);
  if (merged.search) params.set("search", merged.search);
  if (merged.sort && merged.sort !== "newest") params.set("sort", merged.sort);
  if (merged.weight && merged.weight !== "all") params.set("weight", merged.weight);
  const qs = params.toString();
  return qs ? `/shop?${qs}` : "/shop";
}

function FilterControls(categories: Category[], filters: ShopFilters, idPrefix: string): SafeHtml {
  return html`
    <div class="filter-group">
      <div class="filter-group__title" id="${idPrefix}-cat">دسته</div>
      <div class="filter-options" role="group" aria-labelledby="${idPrefix}-cat">
        <a class="chip ${!filters.category ? "is-active" : ""}" href="${shopUrl(filters, { category: undefined })}">همه</a>
        ${categories.map(
          (c) => html`<a class="chip ${filters.category === c.slug ? "is-active" : ""}" href="${shopUrl(filters, { category: c.slug })}">${c.name_fa}</a>`,
        )}
      </div>
    </div>

    <div class="filter-group">
      <div class="filter-group__title" id="${idPrefix}-wt">وزن</div>
      <div class="filter-options" role="group" aria-labelledby="${idPrefix}-wt">
        ${(Object.keys(WEIGHT_RANGES) as (keyof typeof WEIGHT_RANGES)[]).map((key) => {
          const r = WEIGHT_RANGES[key];
          const active = (filters.weight ?? "all") === key;
          return html`<a class="chip ${active ? "is-active" : ""}" href="${shopUrl(filters, { weight: key })}">${r.label}</a>`;
        })}
      </div>
    </div>

    <div class="filter-group" style="margin-block-end:0">
      <div class="filter-group__title" id="${idPrefix}-sort">مرتب‌سازی</div>
      <div class="filter-options" role="group" aria-labelledby="${idPrefix}-sort">
        <a class="chip ${(!filters.sort || filters.sort === "newest") ? "is-active" : ""}" href="${shopUrl(filters, { sort: "newest" })}">جدیدترین</a>
        <a class="chip ${filters.sort === "lightest" ? "is-active" : ""}" href="${shopUrl(filters, { sort: "lightest" })}">سبک‌ترین</a>
        <a class="chip ${filters.sort === "heaviest" ? "is-active" : ""}" href="${shopUrl(filters, { sort: "heaviest" })}">سنگین‌ترین</a>
      </div>
    </div>
  `;
}

export function ShopPage(opts: {
  settings: SiteSettings;
  products: ProductWithImage[];
  total: number;
  categories: Category[];
  filters: ShopFilters;
}): SafeHtml {
  const { products, total, categories, filters } = opts;
  const activeCategory = categories.find((c) => c.slug === filters.category);
  const hasFilters = Boolean(filters.category || filters.search || (filters.weight && filters.weight !== "all") || (filters.sort && filters.sort !== "newest"));

  return html`
    <div class="page-glow">
      <div class="container">
        <header class="shop-head">
          <span class="eyebrow eyebrow--center">کاتالوگ Masi</span>
          <h1 class="kinetic-title">${activeCategory ? activeCategory.name_fa : "همه‌ی محصولات"}</h1>
          <p class="text-muted measure" style="font-size:var(--fs-sm)">
            ${activeCategory?.description ?? "پلاک‌ها، گردن‌بندها و دستبندهای طلا — با وزن دقیق و اصالت تضمینی. قیمت روز در واتساپ."}
          </p>
          <div class="flourish" aria-hidden="true">${flourishSvg}</div>
        </header>
      </div>

      <!-- نوار ابزار: جستجو + فیلتر موبایل -->
      <div class="shop-toolbar" id="search">
        <div class="container shop-toolbar__inner">
          <form class="search-box" role="search" action="/shop" method="get" data-live-search>
            ${icons.search}
            <input
              type="search"
              name="search"
              value="${filters.search ?? ""}"
              placeholder="جستجو در پلاک‌ها…"
              aria-label="جستجوی محصولات"
              autocomplete="off"
              enterkeyhint="search"
            >
            ${filters.category ? html`<input type="hidden" name="category" value="${filters.category}">` : ""}
            ${filters.sort && filters.sort !== "newest" ? html`<input type="hidden" name="sort" value="${filters.sort}">` : ""}
            ${filters.weight && filters.weight !== "all" ? html`<input type="hidden" name="weight" value="${filters.weight}">` : ""}
          </form>

          <button type="button" class="btn btn-glass btn-sm shop-filters-mobile-btn" data-sheet-open="filter-sheet" aria-haspopup="dialog">
            ${icons.filter}
            فیلتر
            ${hasFilters ? html`<span class="pill" style="padding:1px 7px;font-size:0.6rem">فعال</span>` : ""}
          </button>

          <span class="shop-count">${toPersianDigits(total)} قطعه</span>
        </div>
      </div>

      <div class="container">
        <div class="shop-layout">
          <!-- سایدبار دسکتاپ -->
          <aside class="shop-filters" aria-label="فیلتر محصولات">
            <div class="shop-filters__box">
              <div class="filters-head">
                <h2>فیلترها</h2>
                ${hasFilters ? html`<a class="filters-reset" href="/shop">حذف همه</a>` : ""}
              </div>
              ${FilterControls(categories, filters, "side")}
            </div>
          </aside>

          <div>
            ${ProductGrid(products, { priorityCount: 4 })}
          </div>
        </div>
      </div>

      <!-- Bottom Sheet موبایل -->
      <div class="sheet" id="filter-sheet" data-sheet role="dialog" aria-modal="true" aria-labelledby="sheet-title">
        <div class="sheet__backdrop" data-sheet-close></div>
        <div class="sheet__panel">
          <div class="sheet__grip" aria-hidden="true"></div>
          <div class="sheet__head">
            <h2 id="sheet-title">فیلتر و مرتب‌سازی</h2>
            <button type="button" class="btn-icon" data-sheet-close aria-label="بستن">${icons.close}</button>
          </div>
          ${FilterControls(categories, filters, "sheet")}
          <div style="display:flex;gap:var(--sp-2);margin-block-start:var(--sp-6)">
            <a class="btn btn-primary btn-block" href="${shopUrl(filters, {})}" data-sheet-close>نمایش ${toPersianDigits(total)} محصول</a>
          </div>
          ${hasFilters ? html`<a class="btn btn-ghost btn-block" href="/shop" style="margin-block-start:var(--sp-2)">حذف فیلترها</a>` : ""}
        </div>
      </div>
    </div>
  `;
}
