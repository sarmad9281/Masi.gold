/**
 * پنل کارفرما — داشبورد
 * نمای کلی: شمارش محصولات، استعلام‌های جدید، میان‌بُر کارهای روزمره
 */

import { displayNameFor } from "../../components/admin-shell";
import { formatFaNumber } from "../../lib/weight-core";
import { html, type SafeHtml } from "../../lib/html";
import { AdminShell, ADMIN_ICONS, CLIENT_NAV } from "../../components/admin-shell";
import { StatCard, Alert } from "../../lib/admin/ui-html";
import type { SiteSettings } from "../../lib/types";
import type { SessionInfo } from "../../lib/admin/session";
import { formatWeightFa } from "../../lib/weight";

export interface DashboardData {
  publishedCount: number;
  draftCount: number;
  totalCount: number;
  newInquiries: number;
  totalInquiries: number;
  imageCount: number;
  categoryCount: number;
  whatsappNumber: string;
  recentProducts: {
    id: number;
    slug: string;
    title_fa: string;
    weight_soot: number;
    status: string;
    image_path: string | null;
  }[];
  notice?: string;
  error?: string;
}

const fa = formatFaNumber;

export function AdminDashboardPage(opts: {
  session: SessionInfo;
  settings: SiteSettings;
  data: DashboardData;
}): SafeHtml {
  const { session, settings, data } = opts;
  const missingWhatsapp = !data.whatsappNumber;

  return AdminShell({
    role: "client",
    title: `سلام، ${displayNameFor(session.user.username)}`,
    subtitle: "خلاصه‌ی امروز سایت و میان‌بُر کارهای روزمره.",
    username: session.user.username,
    currentPath: "/admin",
    settings,
    nav: CLIENT_NAV,
    scripts: ["/js/admin-shell.js"],
    body: html`
      ${data.notice ? Alert("ok", data.notice) : ""}
      ${data.error ? Alert("error", data.error) : ""}
      ${missingWhatsapp
        ? html`<div class="admin-alert admin-alert-warn">
            <span>شماره واتساپ هنوز تنظیم نشده — دکمه‌های استعلام فعلاً به صفحه‌ی تماس می‌روند.</span>
            <a class="admin-btn admin-btn-sm" style="margin-inline-start:auto" href="/admin/settings">تنظیم شماره</a>
          </div>`
        : ""}

      <div class="admin-stats">
        ${StatCard({ label: "محصولات منتشرشده", value: fa(data.publishedCount), sub: `از ${fa(data.totalCount)} محصول`, accent: true })}
        ${StatCard({ label: "پیش‌نویس", value: fa(data.draftCount), sub: "در انتظار انتشار" })}
        ${StatCard({ label: "استعلام‌های جدید", value: fa(data.newInquiries), sub: `از ${fa(data.totalInquiries)} استعلام` })}
        ${StatCard({ label: "تصاویر ثبت‌شده", value: fa(data.imageCount), sub: `${fa(data.categoryCount)} دسته‌بندی` })}
      </div>

      <div class="admin-split">
        <section class="admin-card">
          <div class="admin-card-head">
            <h2 class="admin-card-title">${ADMIN_ICONS.plaque}<span>آخرین تغییرات محصولات</span></h2>
            <a class="admin-btn admin-btn-sm" href="/admin/products">همه‌ی محصولات</a>
          </div>
          <div class="admin-card-body admin-card-body--flush">
            ${data.recentProducts.length
              ? html`
                  <div class="admin-table-wrap">
                    <table class="admin-table">
                      <thead>
                        <tr>
                          <th>محصول</th>
                          <th>وزن</th>
                          <th>وضعیت</th>
                          <th></th>
                        </tr>
                      </thead>
                      <tbody>
                        ${data.recentProducts.map(
                          (product) => html`
                            <tr>
                              <td>
                                <span class="admin-table-product">
                                  ${product.image_path
                                    ? html`<img class="admin-thumb" src="${product.image_path}-400.webp" alt="" loading="lazy" width="42" height="42">`
                                    : html`<span class="admin-thumb admin-thumb--empty">بدون<br>عکس</span>`}
                                  <span>
                                    <span class="admin-product-title">${product.title_fa}</span>
                                    <span class="admin-product-slug">${product.slug}</span>
                                  </span>
                                </span>
                              </td>
                              <td><span class="admin-weight">${formatWeightFa(product.weight_soot)}</span></td>
                              <td>
                                ${product.status === "published"
                                  ? html`<span class="admin-badge admin-badge--published">منتشرشده</span>`
                                  : html`<span class="admin-badge admin-badge--draft">پیش‌نویس</span>`}
                              </td>
                              <td>
                                <a class="admin-btn admin-btn-sm" href="/admin/products/${product.id}">ویرایش</a>
                              </td>
                            </tr>
                          `,
                        )}
                      </tbody>
                    </table>
                  </div>
                `
              : html`<div class="admin-empty">
                  <div class="admin-empty-icon">${ADMIN_ICONS.plaque}</div>
                  <p style="margin:0 0 .35rem;font-weight:600;color:var(--c-ink)">هنوز محصولی ثبت نشده</p>
                  <p style="margin:0">اولین پلاک را اضافه کنید تا در فروشگاه دیده شود.</p>
                  <div style="margin-block-start:1rem"><a class="admin-btn admin-btn-primary" href="/admin/products/new">افزودن محصول</a></div>
                </div>`}
          </div>
        </section>

        <div>
          <section class="admin-card">
            <div class="admin-card-head">
              <h2 class="admin-card-title">${ADMIN_ICONS.grid}<span>اقدام‌های سریع</span></h2>
            </div>
            <div class="admin-card-body" style="display:flex;flex-direction:column;gap:.55rem">
              <a class="admin-btn admin-btn-primary" href="/admin/products/new">افزودن محصول جدید</a>
              <a class="admin-btn" href="/admin/inquiries">بررسی استعلام‌ها${data.newInquiries > 0 ? html` <span class="admin-badge admin-badge--new">${fa(data.newInquiries)}</span>` : ""}</a>
              <a class="admin-btn" href="/admin/settings">تنظیمات سایت</a>
            </div>
          </section>

          <section class="admin-card">
            <div class="admin-card-head">
              <h2 class="admin-card-title">${ADMIN_ICONS.sliders}<span>وضعیت واتساپ</span></h2>
            </div>
            <div class="admin-card-body">
              ${data.whatsappNumber
                ? html`
                    <div class="admin-health-list">
                      <div class="admin-health-row">
                        <span class="admin-health-dot admin-health-dot--ok" aria-hidden="true"></span>
                        <span class="admin-health-label">شماره ثبت‌شده</span>
                        <span class="admin-health-value">${data.whatsappNumber}</span>
                      </div>
                    </div>
                    <p class="admin-help" style="margin-block-start:.7rem">
                      تغییر شماره، بلافاصله در پیام سبد اعمال می‌شود.
                    </p>
                  `
                : html`
                    <p class="admin-help" style="margin:0 0 .8rem">
                      بدون شماره، دکمه‌های «استعلام در واتساپ» به صفحه‌ی تماس می‌روند و
                      دکمه‌ی «کپی متن استعلام» در سبد همچنان کار می‌کند.
                    </p>
                    <a class="admin-btn admin-btn-sm" href="/admin/settings">افزودن شماره</a>
                  `}
            </div>
          </section>
        </div>
      </div>
    `,
  });
}
