/**
 * پنل کارفرما — تنظیمات سایت
 * -------------------------------------------------------------------------
 * سه کلید مهم: شماره واتساپ، نام سایت، آدرس سایت.
 * پس از ذخیره، کش settings **فوراً** باطل می‌شود (الزام فاز ۳) — یعنی تغییر
 * شماره واتساپ بلافاصله در پیام سبد و دکمه‌های PDP دیده می‌شود.
 */

import { html, type SafeHtml } from "../../lib/html";
import { AdminShell, ADMIN_ICONS, CLIENT_NAV } from "../../components/admin-shell";
import { Alert } from "../../lib/admin/ui-html";
import type { SiteSettings } from "../../lib/types";
import type { SessionInfo } from "../../lib/admin/session";

export function AdminSettingsPage(opts: {
  session: SessionInfo;
  settings: SiteSettings;
  raw: Record<string, string>;
  errors: { field: string; message: string }[];
  notice?: string;
}): SafeHtml {
  const { session, settings, raw, errors, notice } = opts;
  const errorFor = (field: string) => errors.find((e) => e.field === field)?.message;

  const whatsapp = raw.whatsapp_number ?? "";
  const siteName = raw.site_name ?? "";
  const siteUrl = raw.site_url ?? "";
  const instagram = raw.instagram ?? "";

  // پیش‌نمایش لینک واتساپ — بدون ارسال پیام واقعی
  const waPreview = /^\d{8,15}$/.test(whatsapp) ? `https://wa.me/${whatsapp}` : "";

  return AdminShell({
    role: "client",
    title: "تنظیمات سایت",
    subtitle: "تغییرات پس از ذخیره بلافاصله روی کل سایت اعمال می‌شوند.",
    username: session.user.username,
    currentPath: "/admin/settings",
    settings,
    nav: CLIENT_NAV,
    scripts: ["/js/admin-shell.js"],
    body: html`
      ${notice ? Alert("ok", notice) : ""}
      ${errors.length ? Alert("error", errors.map((e) => e.message).join(" ")) : ""}

      <form class="admin-form" method="post" action="/admin/settings">
        <div class="admin-split">
          <div>
            <section class="admin-card">
              <div class="admin-card-head">
                <h2 class="admin-card-title">${ADMIN_ICONS.sliders}<span>ارتباط و برند</span></h2>
              </div>
              <div class="admin-card-body admin-form">
                <!-- شماره واتساپ -->
                <div class="admin-field">
                  <label class="admin-label" for="whatsapp_number">
                    شماره واتساپ
                    <span class="admin-label-hint">— بین‌المللی، بدون + و فاصله</span>
                  </label>
                  <input
                    class="admin-input"
                    id="whatsapp_number"
                    name="whatsapp_number"
                    type="text"
                    inputmode="tel"
                    value="${whatsapp}"
                    placeholder="989121234567"
                    dir="ltr"
                    style="text-align:start;letter-spacing:.06em;font-variant-numeric:tabular-nums"
                    autocomplete="off"
                  >
                  ${errorFor("whatsapp_number") ? html`<p class="admin-error-text">${errorFor("whatsapp_number")}</p>` : ""}
                  <p class="admin-help">
                    اگر خالی بگذارید، دکمه‌های «استعلام در واتساپ» به صفحه‌ی تماس می‌روند و
                    دکمه‌ی «کپی متن استعلام» در سبد همچنان کار می‌کند. با ثبت شماره،
                    همه‌ی دکمه‌ها فوراً به واتساپ خودتان وصل می‌شوند.
                  </p>
                  ${waPreview
                    ? html`<p class="admin-help" style="margin-block-start:.35rem">
                        لینک ساخته‌شده: <code dir="ltr">${waPreview}</code>
                      </p>`
                    : ""}
                </div>

                <div class="admin-field">
                  <label class="admin-label" for="site_name">نام سایت</label>
                  <input class="admin-input" id="site_name" name="site_name" type="text" value="${siteName}" maxlength="60" placeholder="Masi.gold" required>
                  ${errorFor("site_name") ? html`<p class="admin-error-text">${errorFor("site_name")}</p>` : ""}
                  <p class="admin-help">در هدر، عنوان صفحات و پیام‌های پنل دیده می‌شود.</p>
                </div>

                <div class="admin-field">
                  <label class="admin-label" for="site_url">آدرس سایت</label>
                  <input class="admin-input" id="site_url" name="site_url" type="text" value="${siteUrl}" maxlength="200" placeholder="https://masi.gold" dir="ltr" style="text-align:start" required>
                  ${errorFor("site_url") ? html`<p class="admin-error-text">${errorFor("site_url")}</p>` : ""}
                  <p class="admin-help">
                    از این آدرس برای ساخت لینک محصول در پیام واتساپ و آدرس canonical استفاده می‌شود.
                    بدون اسلش انتهایی.
                  </p>
                </div>

                <div class="admin-field">
                  <label class="admin-label" for="instagram">اینستاگرام <span class="admin-label-hint">(بدون @)</span></label>
                  <input class="admin-input" id="instagram" name="instagram" type="text" value="${instagram}" maxlength="60" placeholder="masi.gold" dir="ltr" style="text-align:start">
                  <p class="admin-help">در فوتر و صفحه‌ی تماس لینک می‌شود.</p>
                </div>

                <div class="admin-form-actions">
                  <button class="admin-btn admin-btn-primary" type="submit">ذخیره تنظیمات</button>
                  <span class="admin-help" style="margin:0">پس از ذخیره، کش سایت پاک می‌شود.</span>
                </div>
              </div>
            </section>
          </div>

          <div>
            <section class="admin-card">
              <div class="admin-card-head">
                <h2 class="admin-card-title">${ADMIN_ICONS.pulse}<span>وضعیت فعلی</span></h2>
              </div>
              <div class="admin-card-body">
                <div class="admin-health-list">
                  <div class="admin-health-row">
                    <span class="admin-health-dot ${whatsapp ? "admin-health-dot--ok" : "admin-health-dot--warn"}" aria-hidden="true"></span>
                    <span class="admin-health-label">واتساپ</span>
                    <span class="admin-health-value">${whatsapp || "تنظیم نشده"}</span>
                  </div>
                  <div class="admin-health-row">
                    <span class="admin-health-dot admin-health-dot--ok" aria-hidden="true"></span>
                    <span class="admin-health-label">نام سایت</span>
                    <span class="admin-health-value">${settings.siteName}</span>
                  </div>
                  <div class="admin-health-row">
                    <span class="admin-health-dot admin-health-dot--ok" aria-hidden="true"></span>
                    <span class="admin-health-label">آدرس</span>
                    <span class="admin-health-value">${settings.siteUrl.replace(/^https?:\/\//, "")}</span>
                  </div>
                  <div class="admin-health-row">
                    <span class="admin-health-dot ${settings.siteLocked ? "admin-health-dot--bad" : "admin-health-dot--ok"}" aria-hidden="true"></span>
                    <span class="admin-health-label">وضعیت سایت</span>
                    <span class="admin-health-value">${settings.siteLocked ? "قفل (تعمیرات)" : "باز"}</span>
                  </div>
                </div>

                <p class="admin-help" style="margin-block-start:.9rem">
                  قفل و باز کردن سایت فقط از پنل مالک ممکن است.
                </p>
              </div>
            </section>

            <section class="admin-card">
              <div class="admin-card-body">
                <p class="admin-help" style="margin:0">
                  <strong style="color:var(--c-ink)">چرا فوری اعمال می‌شود؟</strong><br>
                  کش تنظیمات با یک شمارنده‌ی نسخه در دیتابیس کار می‌کند؛ هر ذخیره نسخه را
                  جلو می‌برد و همه‌ی ایزوله‌ها در همان درخواست بعدی مقدار تازه را می‌خوانند.
                </p>
              </div>
            </section>
          </div>
        </div>
      </form>
    `,
  });
}
