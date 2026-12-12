/**
 * پنل کارفرما — استعلام‌ها
 * مشاهده‌ی پیام‌های ثبت‌شده + تغییر وضعیت در یک قدم
 */

import { formatFaNumber, toPersianDigits } from "../../lib/weight-core";
import { html, type SafeHtml } from "../../lib/html";
import { AdminShell, ADMIN_ICONS, CLIENT_NAV } from "../../components/admin-shell";
import { Alert } from "../../lib/admin/ui-html";
import type { SiteSettings } from "../../lib/types";
import type { SessionInfo } from "../../lib/admin/session";
import { INQUIRY_STATUSES, INQUIRY_STATUS_LABELS, type InquiryRow } from "../../lib/admin/data";

const fa = formatFaNumber;

/**
 * تاریخ ISO (یا epoch میلی‌ثانیه) → «۱۴۰۴/۰۹/۲۰ — ۱۴:۳۰»
 * تقویم جلالی از Intl fa-IR گرفته می‌شود ولی قالب صریح است تا خروجی
 * در runtimeهای مختلف (workerd/Node) یکسان باشد.
 */
function formatDateFa(iso: string): string {
  let date = new Date(iso);
  if (Number.isNaN(date.getTime()) && /^\d{10,}$/.test(String(iso).trim())) {
    date = new Date(Number(iso));
  }
  if (Number.isNaN(date.getTime())) return "—";

  const opts: Intl.DateTimeFormatOptions = {
    timeZone: "Asia/Tehran",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  };

  try {
    const parts = new Intl.DateTimeFormat("fa-IR-u-nu-latn", opts).formatToParts(date);
    const pick = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
    const y = pick("year");
    const m = pick("month").padStart(2, "0");
    const d = pick("day").padStart(2, "0");
    const hh = pick("hour").padStart(2, "0");
    const mm = pick("minute").padStart(2, "0");
    if (!y || !m || !d) throw new Error("incomplete");
    // سال و اجزای دو رقمی نباید جداکننده‌ی هزارگان بگیرند
    const pad = (value: string) => toPersianDigits(value.padStart(2, "0"));
    return `${toPersianDigits(y)}/${pad(m)}/${pad(d)} — ${pad(hh)}:${pad(mm)}`;
  } catch {
    // آخرین خط دفاع: تاریخ میلادی با ارقام فارسی
    const pad = (value: number) => toPersianDigits(String(value).padStart(2, "0"));
    return `${toPersianDigits(String(date.getUTCFullYear()))}/${pad(date.getUTCMonth() + 1)}/${pad(date.getUTCDate())}`;
  }
}

export function AdminInquiriesPage(opts: {
  session: SessionInfo;
  settings: SiteSettings;
  inquiries: InquiryRow[];
  counts: Record<string, number>;
  notice?: string;
  error?: string;
}): SafeHtml {
  const { session, settings, inquiries, counts, notice, error } = opts;
  const total = Object.values(counts).reduce((sum, n) => sum + n, 0);

  return AdminShell({
    role: "client",
    title: "استعلام‌ها",
    subtitle: `${fa(total)} درخواست ثبت‌شده — وضعیت هر کدام را همین‌جا تغییر دهید.`,
    username: session.user.username,
    currentPath: "/admin/inquiries",
    settings,
    nav: CLIENT_NAV,
    scripts: ["/js/admin-shell.js"],
    body: html`
      ${notice ? Alert("ok", notice) : ""}
      ${error ? Alert("error", error) : ""}

      <div class="admin-stats">
        ${INQUIRY_STATUSES.slice(0, 4).map((status) =>
          markupStat(INQUIRY_STATUS_LABELS[status] ?? status, counts[status] ?? 0, status === "new"),
        )}
      </div>

      <section class="admin-card">
        <div class="admin-card-head">
          <h2 class="admin-card-title">${ADMIN_ICONS.inbox}<span>فهرست درخواست‌ها</span></h2>
        </div>
        <div class="admin-card-body admin-card-body--flush">
          ${inquiries.length === 0
            ? html`<div class="admin-empty">
                <div class="admin-empty-icon">${ADMIN_ICONS.inbox}</div>
                <p style="margin:0 0 .35rem;font-weight:600;color:var(--c-ink)">هنوز استعلامی ثبت نشده</p>
                <p style="margin:0">
                  بیشتر استعلام‌ها در واتساپ انجام می‌شوند؛ این فهرست فقط درخواست‌هایی را نشان می‌دهد
                  که از فرم سفارش اختصاصی ارسال شده‌اند.
                </p>
              </div>`
            : html`
                <div class="admin-table-wrap">
                  <table class="admin-table">
                    <thead>
                      <tr>
                        <th>نام و شماره</th>
                        <th>پیام</th>
                        <th>تاریخ</th>
                        <th>وضعیت</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${inquiries.map(
                        (inquiry) => html`
                          <tr>
                            <td>
                              <strong style="display:block">${inquiry.name ?? "—"}</strong>
                              ${inquiry.phone
                                ? html`<a href="tel:${inquiry.phone}" dir="ltr" style="display:inline-block;font-size:.78rem;color:var(--admin-accent);text-decoration:none;font-variant-numeric:tabular-nums">${inquiry.phone}</a>`
                                : ""}
                            </td>
                            <td>
                              <span style="display:block;max-inline-size:22rem;line-height:1.85;color:var(--c-ink-70)">${truncate(inquiry.message, 160)}</span>
                            </td>
                            <td><span style="white-space:nowrap;font-size:.76rem;color:var(--c-ink-50)">${formatDateFa(inquiry.created_at)}</span></td>
                            <td>
                              <form method="post" action="/admin/inquiries/${inquiry.id}/status" style="display:flex;gap:.35rem;align-items:center">
                                <select class="admin-select" name="status" style="inline-size:9rem;min-block-size:2.25rem;padding-block:.4rem;font-size:.78rem" aria-label="وضعیت ${inquiry.name ?? ""}">
                                  ${INQUIRY_STATUSES.map(
                                    (status) => html`<option value="${status}" ${inquiry.status === status ? "selected" : ""}>${INQUIRY_STATUS_LABELS[status]}</option>`,
                                  )}
                                </select>
                                <button class="admin-btn admin-btn-sm" type="submit">ثبت</button>
                              </form>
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

function markupStat(label: string, value: number, accent: boolean): SafeHtml {
  return html`
    <div class="admin-stat${accent && value > 0 ? " admin-stat--accent" : ""}">
      <span class="admin-stat-label">${label}</span>
      <strong class="admin-stat-value">${fa(value)}</strong>
    </div>
  `;
}

function truncate(text: string | null, max: number): string {
  if (!text) return "—";
  const value = text.trim().replace(/\s+/g, " ");
  return value.length > max ? `${value.slice(0, max)}…` : value;
}
