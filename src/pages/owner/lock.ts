/**
 * پنل مالک — قفل/باز کردن سایت
 * -------------------------------------------------------------------------
 * قانون اسپک: «قفل را فقط مالک می‌زند و فقط مالک باز می‌کند. کارفرما هیچ
 * دکمه‌ای برای باز کردن ندارد.»
 *
 * این صفحه دقیقاً می‌گوید قفل چه چیزی را می‌بندد و چه چیزی را باز می‌گذارد،
 * تا مالک با آگاهی تصمیم بگیرد. تأیید دوباره برای قفل اجباری است.
 */

import { formatFaNumber } from "../../lib/weight-core";
import { html, type SafeHtml } from "../../lib/html";
import { AdminShell, ADMIN_ICONS, OWNER_NAV } from "../../components/admin-shell";
import { Alert, HealthRow } from "../../lib/admin/ui-html";
import type { SiteSettings } from "../../lib/types";
import type { SessionInfo } from "../../lib/admin/session";

export function OwnerLockPage(opts: {
  session: SessionInfo;
  settings: SiteSettings;
  locked: boolean;
  notice?: string;
  error?: string;
}): SafeHtml {
  const { session, settings, locked, notice, error } = opts;

  return AdminShell({
    role: "owner",
    title: "قفل و باز کردن سایت",
    subtitle: "در حالت قفل، بازدیدکننده‌ها صفحه‌ی تعمیرات می‌بینند و پنل کارفرما بسته می‌شود.",
    username: session.user.username,
    currentPath: "/owner/lock",
    settings,
    nav: OWNER_NAV,
    scripts: ["/js/admin-shell.js"],
    body: html`
      ${notice ? Alert("ok", notice) : ""}
      ${error ? Alert("error", error) : ""}

      <section class="admin-card">
        <div class="admin-card-body">
          <div class="admin-lock-panel${locked ? " is-locked" : ""}">
            <div class="admin-lock-copy">
              <h2>
                <span class="admin-icon" style="color:${locked ? "#8c3b2e" : "var(--admin-accent)"}">${locked ? ADMIN_ICONS.lock : ADMIN_ICONS.unlock}</span>
                وضعیت فعلی: ${locked ? "قفل (حالت تعمیرات)" : "باز"}
              </h2>
              <p>
                ${locked
                  ? "سایت هم‌اکنون برای بازدیدکننده‌ها صفحه‌ی «سایت موقتاً در دسترس نیست» نشان می‌دهد. پنل کارفرما هم قفل است؛ فقط همین پنل باز است."
                  : "همه‌ی صفحات سایت برای بازدیدکننده‌ها در دسترس‌اند و پنل کارفرما با ورود خودش کار می‌کند."}
              </p>
            </div>

            <form method="post" action="/owner/lock" style="margin:0">
              <input type="hidden" name="action" value="${locked ? "unlock" : "lock"}">
              ${locked
                ? html`<button class="admin-btn admin-btn-primary" type="submit">باز کردن سایت</button>`
                : html`<button class="admin-btn admin-btn-danger" type="submit" data-confirm="با قفل کردن سایت، همه‌ی بازدیدکننده‌ها صفحه‌ی تعمیرات می‌بینند و پنل کارفرما بسته می‌شود. مطمئن هستید؟">
                    قفل کردن سایت
                  </button>`}
            </form>
          </div>

          <div style="margin-block-start:1.25rem">
            <h3 style="font-size:.85rem;margin:0 0 .6rem;color:var(--c-ink-70)">در حالت قفل چه اتفاقی می‌افتد؟</h3>
            <div class="admin-health-list">
              ${HealthRow({ label: "صفحات عمومی سایت", value: locked ? "صفحه تعمیرات" : "در دسترس", state: locked ? "warn" : "ok" })}
              ${HealthRow({ label: "پنل کارفرما (/admin)", value: locked ? "قفل شده" : "در دسترس", state: locked ? "bad" : "ok" })}
              ${HealthRow({ label: "پنل مالک (/owner)", value: "همیشه باز", state: "ok" })}
              ${HealthRow({ label: "API عمومی", value: locked ? "قفل" : "در دسترس", state: locked ? "warn" : "ok" })}
              ${HealthRow({ label: "سلامت سیستم (/api/health)", value: "همیشه باز", state: "ok" })}
            </div>
          </div>

          ${locked
            ? html`<p class="admin-help" style="margin-block-start:1.15rem">
                هنگام قفل، سشن‌های فعال کارفرما باطل می‌شوند تا دسترسی قبلی باز نماند.
                مالک می‌تواند هر لحظه سایت را باز کند.
              </p>`
            : html`<p class="admin-help" style="margin-block-start:1.15rem">
                قفل کردن، سشن‌های کارفرما را فوراً باطل می‌کند. پس از باز کردن، کارفرما باید
                دوباره وارد شود.
              </p>`}
        </div>
      </section>
    `,
  });
}

export function OwnerHealthPage(opts: {
  session: SessionInfo;
  settings: SiteSettings;
  health: {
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
    tableDetails: { name: string; ok: boolean; rows: number }[];
  };
}): SafeHtml {
  const { session, settings, health } = opts;
  const fa = formatFaNumber;

  return AdminShell({
    role: "owner",
    title: "سلامت سایت",
    subtitle: "وضعیت دیتابیس، جدول‌ها، دیپلوی و قفل — همه در یک نگاه.",
    username: session.user.username,
    currentPath: "/owner/health",
    settings,
    nav: OWNER_NAV,
    scripts: ["/js/admin-shell.js"],
    body: html`
      <div class="admin-stats">
        <div class="admin-stat ${health.dbOk ? "admin-stat--accent" : ""}">
          <span class="admin-stat-label">اتصال D1</span>
          <strong class="admin-stat-value">${health.dbOk ? "سالم" : "قطع"}</strong>
          <span class="admin-stat-sub">${health.dbOk ? `${health.dbLatencyMs} میلی‌ثانیه` : "دیتابیس پاسخ نمی‌دهد"}</span>
        </div>
        <div class="admin-stat">
          <span class="admin-stat-label">مایگریشن‌ها</span>
          <strong class="admin-stat-value">${fa(health.migrations)}</strong>
          <span class="admin-stat-sub">اجرا شده</span>
        </div>
        <div class="admin-stat">
          <span class="admin-stat-label">محصولات</span>
          <strong class="admin-stat-value">${fa(health.products)}</strong>
          <span class="admin-stat-sub">${fa(health.categories)} دسته · ${fa(health.images)} تصویر</span>
        </div>
        <div class="admin-stat ${health.locked ? "admin-stat--accent" : ""}">
          <span class="admin-stat-label">وضعیت قفل</span>
          <strong class="admin-stat-value">${health.locked ? "قفل" : "باز"}</strong>
          <a href="/owner/lock" class="admin-stat-sub" style="color:var(--admin-accent);text-decoration:none;font-weight:600">مدیریت</a>
        </div>
      </div>

      <div class="admin-split">
        <section class="admin-card">
          <div class="admin-card-head">
            <h2 class="admin-card-title">${ADMIN_ICONS.pulse}<span>جدول‌های دیتابیس</span></h2>
          </div>
          <div class="admin-card-body admin-card-body--flush">
            <div class="admin-table-wrap">
              <table class="admin-table">
                <thead><tr><th>جدول</th><th>وضعیت</th><th>ردیف</th></tr></thead>
                <tbody>
                  ${health.tableDetails.map(
                    (table) => html`
                      <tr>
                        <td><code dir="ltr" style="font-size:.78rem">${table.name}</code></td>
                        <td>
                          ${table.ok
                            ? html`<span class="admin-badge admin-badge--published">سالم</span>`
                            : html`<span class="admin-badge admin-badge--lock">خطا</span>`}
                        </td>
                        <td><span class="admin-weight">${fa(table.rows)}</span></td>
                      </tr>
                    `,
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <div>
          <section class="admin-card">
            <div class="admin-card-head">
              <h2 class="admin-card-title">${ADMIN_ICONS.sliders}<span>سرویس‌ها</span></h2>
            </div>
            <div class="admin-card-body">
              <div class="admin-health-list">
                ${HealthRow({ label: "Worker", value: "فعال", state: "ok" })}
                ${HealthRow({ label: "Static Assets", value: "فعال", state: "ok" })}
                ${HealthRow({ label: "D1 (Masigold-db)", value: health.dbOk ? "متصل" : "قطع", state: health.dbOk ? "ok" : "bad" })}
                ${HealthRow({ label: "آخرین دیپلوی", value: health.deployId.slice(0, 12), state: "ok" })}
              </div>
            </div>
          </section>

          <section class="admin-card">
            <div class="admin-card-head">
              <h2 class="admin-card-title">${ADMIN_ICONS.grid}<span>محتوا</span></h2>
            </div>
            <div class="admin-card-body">
              <div class="admin-health-list">
                ${HealthRow({ label: "محصولات", value: fa(health.products), state: "ok" })}
                ${HealthRow({ label: "دسته‌بندی", value: fa(health.categories), state: "ok" })}
                ${HealthRow({ label: "تصاویر", value: fa(health.images), state: "ok" })}
                ${HealthRow({ label: "استعلام‌ها", value: fa(health.inquiries), state: "ok" })}
                ${HealthRow({ label: "کاربران مدیریت", value: fa(health.admins), state: "ok" })}
              </div>
            </div>
          </section>
        </div>
      </div>
    `,
  });
}
