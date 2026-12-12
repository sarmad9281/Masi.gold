/**
 * پنل مالک — داشبورد گزارش‌ها (۴ گزارش اسپک)
 * ۱) بازدیدها   ۲) کلیک/استعلام واتساپ   ۳) محصولات پربازدید   ۴) سلامت سایت
 */

import { formatFaNumber } from "../../lib/weight-core";
import { html, type SafeHtml } from "../../lib/html";
import { AdminShell, ADMIN_ICONS, OWNER_NAV } from "../../components/admin-shell";
import { StatCard, Alert, HealthRow } from "../../lib/admin/ui-html";
import type { SiteSettings } from "../../lib/types";
import type { SessionInfo } from "../../lib/admin/session";
import type { DayTotals, TopPage, TopProduct } from "../../lib/admin/analytics";

const fa = formatFaNumber;

export interface HealthSnapshot {
  dbOk: boolean;
  dbLatencyMs: number;
  products: number;
  categories: number;
  images: number;
  inquiries: number;
  admins: number;
  migrations: number;
  deployId: string;
  locked: boolean;
  tablesOk: boolean;
}

export interface ReportsData {
  range: { from: string; to: string; label: string };
  totals: { views: number; productViews: number; inquiryClicks: number };
  prevTotals: { views: number; productViews: number; inquiryClicks: number };
  series: DayTotals[];
  topPages: TopPage[];
  topProducts: TopProduct[];
  health: HealthSnapshot;
}

/** مسیر فنی → برچسب فارسی */
export function pageLabel(path: string): string {
  const map: Record<string, string> = {
    "/": "خانه",
    "/shop": "فروشگاه",
    "/cart": "سبد استعلام",
    "/contact": "تماس",
    "/about": "درباره ما",
    "/faq": "سؤالات متداول",
    "/custom-order": "سفارش اختصاصی",
    "/collections/:slug": "کالکشن‌ها",
    "/products/:slug": "صفحه محصول",
  };
  return map[path] ?? path;
}

/** تغییر نسبت به دوره‌ی قبل */
function delta(current: number, previous: number): SafeHtml {
  if (previous === 0 && current === 0) return html`<span class="admin-stat-sub">—</span>`;
  if (previous === 0) return html`<span class="admin-stat-sub" style="color:#2e6b3e">جدید</span>`;
  const pct = Math.round(((current - previous) / previous) * 100);
  if (pct === 0) return html`<span class="admin-stat-sub">بدون تغییر</span>`;
  const up = pct > 0;
  return html`<span class="admin-stat-sub" style="color:${up ? "#2e6b3e" : "#8c3b2e"}">${up ? "▲" : "▼"} ${fa(Math.abs(pct))}٪</span>`;
}

export function OwnerReportsPage(opts: {
  session: SessionInfo;
  settings: SiteSettings;
  data: ReportsData;
  notice?: string;
}): SafeHtml {
  const { session, settings, data, notice } = opts;
  const { totals, prevTotals, series, topPages, topProducts, health } = data;

  const maxPageHits = Math.max(1, ...topPages.map((p) => p.hits));
  const maxProductViews = Math.max(1, ...topProducts.map((p) => p.views));
  const maxSeries = Math.max(1, ...series.map((d) => Math.max(d.views, d.productViews, d.inquiryClicks)));
  const conversion = totals.views > 0 ? Math.round((totals.inquiryClicks / totals.views) * 1000) / 10 : 0;

  return AdminShell({
    role: "owner",
    title: "گزارش‌های سایت",
    subtitle: `بازه‌ی ${data.range.label} — همه‌ی اعداد از رویدادهای first-party خود سایت می‌آیند.`,
    username: session.user.username,
    currentPath: "/owner",
    settings,
    nav: OWNER_NAV,
    scripts: ["/js/admin-shell.js"],
    body: html`
      ${notice ? Alert("ok", notice) : ""}

      <div class="admin-alert ${health.locked ? "admin-alert-warn" : "admin-alert-ok"}" style="align-items:center">
        <span class="admin-health-dot ${health.locked ? "admin-health-dot--bad" : "admin-health-dot--ok"}" aria-hidden="true"></span>
        <span style="flex:1 1 auto">
          ${health.locked
            ? "سایت در حالت تعمیرات است — بازدیدکننده‌ها صفحه‌ی تعمیرات می‌بینند و پنل کارفرما قفل است."
            : "سایت باز است و همه‌ی بخش‌ها در دسترس‌اند."}
        </span>
        <a class="admin-btn admin-btn-sm" href="/owner/lock">${health.locked ? "باز کردن سایت" : "مدیریت قفل"}</a>
      </div>

      <div class="admin-stats">
        ${StatCard({ label: "بازدید صفحات", value: fa(totals.views), accent: true })}
        ${StatCard({ label: "بازدید محصول", value: fa(totals.productViews) })}
        ${StatCard({ label: "کلیک استعلام واتساپ", value: fa(totals.inquiryClicks) })}
        ${StatCard({ label: "نرخ استعلام", value: `${fa(conversion)}٪`, sub: "نسبت کلیک به بازدید" })}
      </div>

      <div class="admin-split">
        <div>
          <section class="admin-card">
            <div class="admin-card-head">
              <h2 class="admin-card-title">${ADMIN_ICONS.chart}<span>روند روزانه</span></h2>
              <span class="admin-help" style="margin:0">${data.range.from} → ${data.range.to}</span>
            </div>
            <div class="admin-card-body">
              ${series.length === 0
                ? html`<p class="admin-help" style="margin:0">هنوز داده‌ای ثبت نشده. با اولین بازدیدها، این نمودار پر می‌شود.</p>`
                : html`
                    <div class="admin-bars" style="gap:.85rem">
                      ${series.map(
                        (day) => html`
                          <div>
                            <div style="display:flex;justify-content:space-between;font-size:.72rem;color:var(--c-ink-50);margin-block-end:.3rem">
                              <span>${day.day}</span>
                              <span>${fa(day.views)} بازدید · ${fa(day.inquiryClicks)} استعلام</span>
                            </div>
                            <div style="display:flex;flex-direction:column;gap:.22rem">
                              <div class="admin-bar-track"><div class="admin-bar-fill" style="inline-size:${(day.views / maxSeries) * 100}%"></div></div>
                              <div class="admin-bar-track" style="block-size:.32rem"><div class="admin-bar-fill" style="inline-size:${(day.inquiryClicks / maxSeries) * 100}%;background:var(--c-ink-50)"></div></div>
                            </div>
                          </div>
                        `,
                      )}
                    </div>
                    <p class="admin-help" style="margin-block-start:.9rem;display:flex;gap:1rem">
                      <span style="display:inline-flex;align-items:center;gap:.35rem"><span style="inline-size:.7rem;block-size:.32rem;border-radius:2px;background:var(--g-gold-btn)"></span>بازدید</span>
                      <span style="display:inline-flex;align-items:center;gap:.35rem"><span style="inline-size:.7rem;block-size:.32rem;border-radius:2px;background:var(--c-ink-50)"></span>کلیک استعلام</span>
                    </p>
                  `}
            </div>
          </section>

          <section class="admin-card">
            <div class="admin-card-head">
              <h2 class="admin-card-title">${ADMIN_ICONS.plaque}<span>محصولات پربازدید</span></h2>
            </div>
            <div class="admin-card-body">
              ${topProducts.length === 0
                ? html`<p class="admin-help" style="margin:0">هنوز بازدیدی روی محصول‌ها ثبت نشده.</p>`
                : html`
                    <div class="admin-bars admin-bars--fa">
                      ${topProducts.map(
                        (product) => html`
                          <div class="admin-bar-row">
                            <span class="admin-bar-label" title="${product.title}">${product.title}</span>
                            <span class="admin-bar-track"><span class="admin-bar-fill" style="inline-size:${(product.views / maxProductViews) * 100}%"></span></span>
                            <span class="admin-bar-value" style="min-inline-size:5.5rem">${fa(product.views)} بازدید</span>
                          </div>
                        `,
                      )}
                    </div>
                    <p class="admin-help" style="margin-block-start:.85rem">
                      مجموع استعلام‌های این محصولات: ${fa(topProducts.reduce((sum, p) => sum + p.inquiries, 0))}
                    </p>
                  `}
            </div>
          </section>
        </div>

        <div>
          <section class="admin-card">
            <div class="admin-card-head">
              <h2 class="admin-card-title">${ADMIN_ICONS.grid}<span>صفحات پربازدید</span></h2>
            </div>
            <div class="admin-card-body">
              ${topPages.length === 0
                ? html`<p class="admin-help" style="margin:0">هنوز بازدیدی ثبت نشده.</p>`
                : html`
                    <div class="admin-bars admin-bars--fa">
                      ${topPages.map(
                        (page) => html`
                          <div class="admin-bar-row">
                            <span class="admin-bar-label" title="${page.path}">${pageLabel(page.path)}</span>
                            <span class="admin-bar-track"><span class="admin-bar-fill" style="inline-size:${(page.hits / maxPageHits) * 100}%"></span></span>
                            <span class="admin-bar-value">${fa(page.hits)}</span>
                          </div>
                        `,
                      )}
                    </div>
                  `}
            </div>
          </section>

          <section class="admin-card">
            <div class="admin-card-head">
              <h2 class="admin-card-title">${ADMIN_ICONS.pulse}<span>سلامت سایت</span></h2>
              <a class="admin-btn admin-btn-sm" href="/owner/health">جزئیات</a>
            </div>
            <div class="admin-card-body">
              <div class="admin-health-list">
                ${HealthRow({ label: "اتصال D1", value: health.dbOk ? `${health.dbLatencyMs} ms` : "قطع", state: health.dbOk ? "ok" : "bad" })}
                ${HealthRow({ label: "جدول‌های پایه", value: health.tablesOk ? "کامل" : "ناقص", state: health.tablesOk ? "ok" : "bad" })}
                ${HealthRow({ label: "آخرین دیپلوی", value: health.deployId.slice(0, 10), state: "ok" })}
                ${HealthRow({ label: "وضعیت قفل", value: health.locked ? "قفل" : "باز", state: health.locked ? "warn" : "ok" })}
              </div>
              <p class="admin-help" style="margin-block-start:.75rem">${delta(totals.views, prevTotals.views)} بازدید نسبت به دوره‌ی قبل</p>
            </div>
          </section>
        </div>
      </div>
    `,
  });
}

export function OwnerAnalyticsPage(opts: {
  session: SessionInfo;
  settings: SiteSettings;
  data: ReportsData;
}): SafeHtml {
  const { session, settings, data } = opts;
  const { totals, series, topPages } = data;
  const max = Math.max(1, ...series.map((d) => d.views));

  return AdminShell({
    role: "owner",
    title: "بازدید و استعلام",
    subtitle: `بازه‌ی ${data.range.label}`,
    username: session.user.username,
    currentPath: "/owner/analytics",
    settings,
    nav: OWNER_NAV,
    scripts: ["/js/admin-shell.js"],
    actions: `<a class="admin-btn" href="/owner/analytics?range=7">۷ روز</a><a class="admin-btn" href="/owner/analytics?range=30">۳۰ روز</a><a class="admin-btn" href="/owner/analytics?range=90">۹۰ روز</a>`,
    body: html`
      <div class="admin-stats">
        ${StatCard({ label: "بازدید صفحات", value: fa(totals.views), sub: `${fa(totals.productViews)} بازدید محصول`, accent: true })}
        ${StatCard({ label: "کلیک استعلام", value: fa(totals.inquiryClicks) })}
        ${StatCard({ label: "میانگین روزانه", value: fa(series.length ? Math.round(totals.views / series.length) : 0) })}
        ${StatCard({ label: "روزهای با فعالیت", value: fa(series.filter((d) => d.views > 0).length), sub: `از ${fa(series.length)} روز` })}
      </div>

      <section class="admin-card">
        <div class="admin-card-head">
          <h2 class="admin-card-title">${ADMIN_ICONS.chart}<span>بازدید روزانه</span></h2>
        </div>
        <div class="admin-card-body">
          ${series.length === 0
            ? html`<p class="admin-help" style="margin:0">داده‌ای در این بازه نیست.</p>`
            : html`<div class="admin-bars">
                ${series.map(
                  (day) => html`
                    <div class="admin-bar-row">
                      <span class="admin-bar-label">${day.day}</span>
                      <span class="admin-bar-track"><span class="admin-bar-fill" style="inline-size:${(day.views / max) * 100}%"></span></span>
                      <span class="admin-bar-value">${fa(day.views)}</span>
                    </div>
                  `,
                )}
              </div>`}
        </div>
      </section>

      <section class="admin-card">
        <div class="admin-card-head">
          <h2 class="admin-card-title">${ADMIN_ICONS.grid}<span>همه‌ی مسیرها</span></h2>
        </div>
        <div class="admin-card-body admin-card-body--flush">
          <div class="admin-table-wrap">
            <table class="admin-table">
              <thead><tr><th>مسیر</th><th>بازدید</th></tr></thead>
              <tbody>
                ${topPages.length === 0
                  ? html`<tr><td colspan="2" style="text-align:center;color:var(--c-ink-50)">داده‌ای نیست</td></tr>`
                  : topPages.map(
                      (page) => html`<tr><td>${pageLabel(page.path)} <code dir="ltr" style="font-size:.7rem;color:var(--c-ink-50)">${page.path}</code></td><td><span class="admin-weight">${fa(page.hits)}</span></td></tr>`,
                    )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    `,
  });
}
