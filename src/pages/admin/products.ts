/**
 * پنل کارفرما — فهرست محصولات
 * جستجو + فیلتر وضعیت + اقدام‌های سریع (انتشار/ویژه/حذف)
 */

import { formatFaNumber } from "../../lib/weight-core";
import { html, type SafeHtml } from "../../lib/html";
import { AdminShell, ADMIN_ICONS, CLIENT_NAV } from "../../components/admin-shell";
import { Alert } from "../../lib/admin/ui-html";
import type { SiteSettings } from "../../lib/types";
import type { SessionInfo } from "../../lib/admin/session";
import type { AdminProductRow } from "../../lib/admin/data";
import { formatWeightFa } from "../../lib/weight";

const fa = formatFaNumber;

export function AdminProductsPage(opts: {
  session: SessionInfo;
  settings: SiteSettings;
  products: AdminProductRow[];
  filters: { search: string; status: "all" | "published" | "draft" };
  notice?: string;
  error?: string;
}): SafeHtml {
  const { session, settings, products, filters, notice, error } = opts;

  const statusLink = (value: "all" | "published" | "draft", label: string) => {
    const params = new URLSearchParams();
    if (filters.search) params.set("search", filters.search);
    if (value !== "all") params.set("status", value);
    const href = `/admin/products${params.size ? `?${params.toString()}` : ""}`;
    return html`<a class="admin-toolbar-pill${filters.status === value ? " is-active" : ""}" href="${href}">${label}</a>`;
  };

  return AdminShell({
    role: "client",
    title: "محصولات",
    subtitle: `${fa(products.length)} محصول — نام تکراری مجاز است، اسلاگ یکتا ساخته می‌شود.`,
    username: session.user.username,
    currentPath: "/admin/products",
    settings,
    nav: CLIENT_NAV,
    scripts: ["/js/admin-shell.js"],
    actions: `<a class="admin-btn admin-btn-primary" href="/admin/products/new">+ محصول جدید</a>`,
    body: html`
      ${notice ? Alert("ok", notice) : ""}
      ${error ? Alert("error", error) : ""}

      <form class="admin-toolbar" method="get" action="/admin/products" role="search">
        <input class="admin-input" type="search" name="search" value="${filters.search}" placeholder="جستجو در نام یا اسلاگ…" aria-label="جستجوی محصول">
        ${filters.status !== "all" ? html`<input type="hidden" name="status" value="${filters.status}">` : ""}
        <button class="admin-btn" type="submit">جستجو</button>
        <div class="admin-toolbar-pills" role="tablist" aria-label="فیلتر وضعیت">
          ${statusLink("all", "همه")}
          ${statusLink("published", "منتشرشده")}
          ${statusLink("draft", "پیش‌نویس")}
        </div>
      </form>

      <section class="admin-card">
        <div class="admin-card-body admin-card-body--flush">
          ${products.length === 0
            ? html`<div class="admin-empty">
                <div class="admin-empty-icon">${ADMIN_ICONS.plaque}</div>
                <p style="margin:0 0 .35rem;font-weight:600;color:var(--c-ink)">محصولی پیدا نشد</p>
                <p style="margin:0">${filters.search || filters.status !== "all" ? "فیلترها را تغییر دهید یا محصول جدیدی اضافه کنید." : "اولین محصول را اضافه کنید."}</p>
                <div style="margin-block-start:1rem"><a class="admin-btn admin-btn-primary" href="/admin/products/new">افزودن محصول</a></div>
              </div>`
            : html`
                <div class="admin-table-wrap">
                  <table class="admin-table">
                    <thead>
                      <tr>
                        <th>محصول</th>
                        <th>وزن</th>
                        <th>دسته</th>
                        <th>وضعیت</th>
                        <th>استعلام</th>
                        <th style="text-align:end">اقدام</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${products.map(
                        (product) => html`
                          <tr>
                            <td>
                              <span class="admin-table-product">
                                ${product.image_path
                                  ? html`<img class="admin-thumb" src="${product.image_path}-400.webp" alt="" loading="lazy" width="42" height="42">`
                                  : html`<span class="admin-thumb admin-thumb--empty">بدون<br>عکس</span>`}
                                <span>
                                  <span class="admin-product-title">
                                    ${product.title_fa}
                                    ${product.featured === 1 ? html`<span class="admin-badge admin-badge--featured">ویژه</span>` : ""}
                                  </span>
                                  <span class="admin-product-slug">${product.slug}</span>
                                </span>
                              </span>
                            </td>
                            <td><span class="admin-weight">${formatWeightFa(product.weight_soot)}</span></td>
                            <td>${product.category_name ?? "—"}</td>
                            <td>
                              <form method="post" action="/admin/products/${product.id}/toggle-status" style="display:inline">
                                <button type="submit" class="admin-badge ${product.status === "published" ? "admin-badge--published" : "admin-badge--draft"}" style="border:1px solid transparent;cursor:pointer;font-family:inherit" title="تغییر وضعیت">
                                  ${product.status === "published" ? "منتشرشده" : "پیش‌نویس"}
                                </button>
                              </form>
                            </td>
                            <td>${product.inquiry_count > 0 ? html`<span class="admin-weight">${fa(product.inquiry_count)}</span>` : html`<span style="color:var(--c-ink-50)">۰</span>`}</td>
                            <td>
                              <div class="admin-row-actions">
                                <form method="post" action="/admin/products/${product.id}/toggle-featured" style="display:inline">
                                  <button type="submit" class="admin-icon-btn" title="${product.featured === 1 ? "حذف از ویژه" : "افزودن به ویژه"}" aria-label="${product.featured === 1 ? "حذف از ویژه" : "افزودن به ویژه"}">
                                    <svg viewBox="0 0 24 24" fill="${product.featured === 1 ? "currentColor" : "none"}" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="m12 3.6 2.5 5.2 5.7.8-4.1 4 1 5.7-5.1-2.7-5.1 2.7 1-5.7-4.1-4 5.7-.8Z"/></svg>
                                  </button>
                                </form>
                                <a class="admin-icon-btn" href="/admin/products/${product.id}" title="ویرایش" aria-label="ویرایش">
                                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M16.5 4.5a2.1 2.1 0 0 1 3 3L8.4 18.6l-4 1 1-4Z"/></svg>
                                </a>
                                <form method="post" action="/admin/products/${product.id}/delete" style="display:inline" onsubmit="return confirm('«${product.title_fa.replace(/'/g, "\\'")}» برای همیشه حذف شود؟ این کار قابل بازگشت نیست.')">
                                  <button type="submit" class="admin-icon-btn admin-icon-btn--danger" title="حذف" aria-label="حذف">
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 7h15"/><path d="M9.5 7V5.4A1.4 1.4 0 0 1 10.9 4h2.2a1.4 1.4 0 0 1 1.4 1.4V7"/><path d="M6.5 7l.9 11.6A1.9 1.9 0 0 0 9.3 20.5h5.4a1.9 1.9 0 0 0 1.9-1.9L17.5 7"/></svg>
                                  </button>
                                </form>
                              </div>
                            </td>
                          </tr>
                        `,
                      )}
                    </tbody>
                  </table>
                </div>
              `}
        </div>
      </section>
    `,
  });
}
