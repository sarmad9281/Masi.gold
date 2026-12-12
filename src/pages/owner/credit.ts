/**
 * پنل مالک — «سازنده سایت» (/owner/credit)
 * -------------------------------------------------------------------------
 * تنها جایی که جمله‌ی «ساخته شده توسط SARMAD» و لینک‌های ارتباطی سازنده
 * ویرایش می‌شوند. **در `/admin` هیچ فیلد یا روت معادلی وجود ندارد** —
 * خواسته‌ی صریح کارفرما: فقط مالک.
 *
 * هر ذخیره با bumpSettingsVersion() کش را فوراً باطل می‌کند؛ جمله‌ی فوتر
 * در همه‌ی صفحات بلافاصله عوض می‌شود.
 */

import { html, type SafeHtml } from "../../lib/html";
import { AdminShell, ADMIN_ICONS, OWNER_NAV } from "../../components/admin-shell";
import { Alert } from "../../lib/admin/ui-html";
import type { SiteSettings } from "../../lib/types";
import type { SessionInfo } from "../../lib/admin/session";
import { creditLinks, CREDIT_TEXT_MAX } from "../../lib/credit";

export function OwnerCreditPage(opts: {
  session: SessionInfo;
  settings: SiteSettings;
  /** مقادیر خام ذخیره‌شده در settings (نه fallback) — برای نمایش صادقانه در فرم */
  raw: Record<string, string>;
  errors: { field: string; message: string }[];
  notice?: string;
}): SafeHtml {
  const { session, settings, raw, errors, notice } = opts;
  const errorFor = (field: string) => errors.find((e) => e.field === field)?.message;

  const text = raw.credit_text ?? "";
  const whatsapp = raw.credit_whatsapp ?? "";
  const instagram = raw.credit_instagram ?? "";
  const telegram = raw.credit_telegram ?? "";

  // پیش‌نمایش زنده‌ی همان چیزی که در برگه دیده می‌شود
  const previewLinks = creditLinks({
    creditWhatsapp: whatsapp,
    creditInstagram: instagram,
    creditTelegram: telegram,
  });

  return AdminShell({
    role: "owner",
    title: "سازنده سایت",
    subtitle:
      "جمله‌ی پایین فوتر و راه‌های ارتباطی سازنده. این تنظیمات فقط از همین صفحه قابل ویرایش است.",
    username: session.user.username,
    currentPath: "/owner/credit",
    settings,
    nav: OWNER_NAV,
    scripts: ["/js/admin-shell.js"],
    actions: `<a class="admin-btn" href="/" target="_blank" rel="noopener">مشاهده در سایت${ADMIN_ICONS.external}</a>`,
    body: html`
      ${notice ? Alert("ok", notice) : ""}
      ${errors.length
        ? Alert("error", errors.map((e) => e.message).join(" ") || "خطایی در فرم وجود دارد.")
        : ""}

      <form class="admin-form" method="post" action="/owner/credit" enctype="application/x-www-form-urlencoded" novalidate>
        <div class="admin-split">
          <!-- ---------------- ستون اصلی: فرم ---------------- -->
          <div>
            <section class="admin-card">
              <div class="admin-card-head">
                <h2 class="admin-card-title">${ADMIN_ICONS.medal}<span>جمله‌ی فوتر</span></h2>
              </div>
              <div class="admin-card-body admin-form">
                <div class="admin-field">
                  <label class="admin-label" for="credit_text">
                    جمله‌ی پایین سایت
                    <span class="admin-label-hint">— حداکثر ${toFaNumber(CREDIT_TEXT_MAX)} نویسه</span>
                  </label>
                  <input
                    class="admin-input"
                    id="credit_text"
                    name="credit_text"
                    type="text"
                    value="${text}"
                    maxlength="${CREDIT_TEXT_MAX}"
                    placeholder="ساخته شده توسط SARMAD"
                    autocomplete="off"
                  >
                  <p class="admin-help" style="margin-block-start:.45rem">
                    همین جمله در فوتر همه‌ی صفحات نمایش داده می‌شود و با کلیک روی آن،
                    برگه‌ی راه‌های ارتباطی از پایین باز می‌شود.
                    <strong>اگر خالی بگذارید، جمله‌ی فوتر کلاً حذف می‌شود.</strong>
                  </p>
                  ${errorFor("credit_text") ? html`<p class="admin-error-text">${errorFor("credit_text")}</p>` : ""}
                </div>
              </div>
            </section>

            <section class="admin-card">
              <div class="admin-card-head">
                <h2 class="admin-card-title">${ADMIN_ICONS.external}<span>راه‌های ارتباطی</span></h2>
                <span class="admin-help" style="margin:0">هر کدام خالی بماند، در برگه نمایش داده نمی‌شود</span>
              </div>
              <div class="admin-card-body admin-form">
                <div class="admin-field">
                  <label class="admin-label" for="credit_whatsapp">
                    واتساپ
                    <span class="admin-label-hint">— بین‌المللی، بدون + و فاصله</span>
                  </label>
                  <input
                    class="admin-input"
                    id="credit_whatsapp"
                    name="credit_whatsapp"
                    type="text"
                    value="${whatsapp}"
                    maxlength="20"
                    placeholder="989167347075"
                    dir="ltr"
                    inputmode="numeric"
                    autocomplete="off"
                  >
                  <p class="admin-help" style="margin-block-start:.35rem">
                    لینک ساخته‌شده: <code dir="ltr">https://wa.me/${whatsapp.replace(/\D/g, "") || "989167347075"}</code>
                  </p>
                  ${errorFor("credit_whatsapp") ? html`<p class="admin-error-text">${errorFor("credit_whatsapp")}</p>` : ""}
                </div>

                <div class="admin-field">
                  <label class="admin-label" for="credit_instagram">
                    اینستاگرام
                    <span class="admin-label-hint">— آیدی یا لینک کامل</span>
                  </label>
                  <input
                    class="admin-input"
                    id="credit_instagram"
                    name="credit_instagram"
                    type="text"
                    value="${instagram}"
                    maxlength="120"
                    placeholder="sarmad_fallahzadeh"
                    dir="ltr"
                    autocomplete="off"
                  >
                  <p class="admin-help" style="margin-block-start:.35rem">
                    اگر فقط آیدی بنویسید، لینک <code dir="ltr">https://www.instagram.com/&lt;آیدی&gt;</code> ساخته می‌شود.
                  </p>
                  ${errorFor("credit_instagram") ? html`<p class="admin-error-text">${errorFor("credit_instagram")}</p>` : ""}
                </div>

                <div class="admin-field">
                  <label class="admin-label" for="credit_telegram">
                    تلگرام
                    <span class="admin-label-hint">— آیدی یا لینک کامل</span>
                  </label>
                  <input
                    class="admin-input"
                    id="credit_telegram"
                    name="credit_telegram"
                    type="text"
                    value="${telegram}"
                    maxlength="120"
                    placeholder="sarmad_fallahzadeh"
                    dir="ltr"
                    autocomplete="off"
                  >
                  <p class="admin-help" style="margin-block-start:.35rem">
                    اگر فقط آیدی بنویسید، لینک <code dir="ltr">https://t.me/&lt;آیدی&gt;</code> ساخته می‌شود.
                  </p>
                  ${errorFor("credit_telegram") ? html`<p class="admin-error-text">${errorFor("credit_telegram")}</p>` : ""}
                </div>

                <p class="admin-help" style="margin-block-start:.25rem">
                  فقط لینک‌های <code dir="ltr">http</code> و <code dir="ltr">https</code> پذیرفته می‌شوند؛
                  هر ورودی دیگری (مثل <code dir="ltr">javascript:</code>) رد می‌شود.
                </p>
              </div>
            </section>
          </div>

          <!-- ---------------- ستون کنار: پیش‌نمایش ---------------- -->
          <div>
            <section class="admin-card">
              <div class="admin-card-head">
                <h2 class="admin-card-title">${ADMIN_ICONS.grid}<span>پیش‌نمایش برگه</span></h2>
              </div>
              <div class="admin-card-body">
                <div class="admin-credit-preview">
                  <div class="admin-credit-preview-head">راه‌های ارتباطی سازنده سایت</div>
                  ${previewLinks.length
                    ? html`<ul class="admin-credit-preview-list">
                        ${previewLinks.map(
                          (link) => html`
                            <li>
                              <span class="admin-credit-preview-channel">${link.label}</span>
                              <span class="admin-credit-preview-url" dir="ltr">${link.href}</span>
                            </li>
                          `,
                        )}
                      </ul>`
                    : html`<p class="admin-help" style="margin:0">هیچ راه ارتباطی معتبری وجود ندارد.</p>`}
                </div>
                <p class="admin-help" style="margin-block-start:.75rem">
                  جمله‌ی فوتر: <strong>${text || "— (حذف‌شده)"}</strong>
                </p>
              </div>
            </section>

            <section class="admin-card">
              <div class="admin-card-body admin-form">
                <div class="admin-form-actions">
                  <button class="admin-btn admin-btn-primary admin-btn-block" type="submit">ذخیره تغییرات</button>
                </div>
                <p class="admin-help" style="margin:.6rem 0 0">
                  تغییرات بلافاصله در سایت اعمال می‌شود (کش تنظیمات فوراً پاک می‌شود).
                </p>
              </div>
            </section>
          </div>
        </div>
      </form>
    `,
  });
}

/** ارقام فارسی برای متن‌های UI */
function toFaNumber(value: number): string {
  return String(value).replace(/[0-9]/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)] as string);
}
