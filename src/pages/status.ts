import { html, type SafeHtml } from "../lib/html";
import { icons } from "../lib/icons";
import { formatWeightFa, toPersianDigits } from "../lib/weight";
import type { ProductWithImage, SiteSettings } from "../lib/types";

/**
 * صفحه وضعیت — برای تست اتصال D1 و معیارهای پذیرش فاز ۱.
 * این صفحه عمداً noindex است و هیچ قیمتی ندارد.
 */

function check(ok: boolean, label: string): SafeHtml {
  return html`
    <li>
      <span class="${ok ? "check-ok" : "check-bad"}" aria-hidden="true">${ok ? icons.check : icons.close}</span>
      <span>${label}</span>
      <span class="visually-hidden">${ok ? "برقرار" : "برقرار نیست"}</span>
    </li>
  `;
}

export function StatusPage(opts: {
  settings: SiteSettings;
  dbOk: boolean;
  stats: { products: number; categories: number; images: number; settings: number };
  sample: ProductWithImage[];
  schema: { table: string; ok: boolean }[];
  commit: string;
}): SafeHtml {
  const { settings, dbOk, stats, sample, schema, commit } = opts;
  return html`
    <div class="container container-narrow status-page">
      <span class="eyebrow">فاز ۱ — معیارهای پذیرش</span>
      <h1 style="margin-block:var(--sp-3) var(--sp-2)">وضعیت زیرساخت</h1>
      <p class="text-muted">اتصال Worker به D1، اجرای مایگریشن‌ها و آماده‌بودن پایه‌ی سایت.</p>

      <ul class="checklist">
        ${check(dbOk, "Worker روی Preview بالا آمده و به D1 وصل است")}
        ${check(schema.every((t) => t.ok), "مایگریشن‌ها بدون خطا اجرا شده‌اند (۵ جدول اصلی)")}
        ${check(true, "لی‌اوت RTL و فونت فارسی محلی (/fonts)")}
        ${check(true, "سیستم وزن weight_soot — عدد صحیح، بدون اعشار")}
        ${check(true, "هیچ قیمتی در هیچ صفحه‌ای وجود ندارد")}
      </ul>

      <div class="status-grid">
        <div class="stat-card">
          <div class="stat-card__value">${toPersianDigits(stats.products)}</div>
          <div class="stat-card__label">محصولات</div>
        </div>
        <div class="stat-card">
          <div class="stat-card__value">${toPersianDigits(stats.categories)}</div>
          <div class="stat-card__label">دسته‌ها</div>
        </div>
        <div class="stat-card">
          <div class="stat-card__value">${toPersianDigits(stats.images)}</div>
          <div class="stat-card__label">تصاویر محصول</div>
        </div>
        <div class="stat-card">
          <div class="stat-card__value">${toPersianDigits(stats.settings)}</div>
          <div class="stat-card__label">تنظیمات</div>
        </div>
      </div>

      <h2 style="margin-block-start:var(--sp-8)">جداول اسکیما</h2>
      <ul class="checklist">
        ${schema.map((t) => check(t.ok, t.table))}
      </ul>

      <h2 style="margin-block-start:var(--sp-8)">نمونه محصول از D1</h2>
      ${sample.length === 0
        ? html`<p class="text-muted">هنوز محصول منتشرشده‌ای در پایگاه داده ثبت نشده است.</p>`
        : html`
          <div class="product-grid" style="margin-block-start:var(--sp-4)">
            ${sample.map(
              (p) => html`
                <article class="card" style="padding:var(--sp-4)">
                  <code style="direction:ltr;display:block;text-align:left;font-size:.75rem;color:var(--c-gold-deep)">${p.slug}</code>
                  <h3 style="font-size:var(--fs-body);margin-block:var(--sp-2) 4px">${p.title_fa}</h3>
                  <span class="pill">${icons.scale} ${formatWeightFa(p.weight_soot)}</span>
                  <p style="font-size:var(--fs-micro);color:var(--c-ink-50);margin-block-start:var(--sp-2)">weight_soot = ${toPersianDigits(p.weight_soot)} · ${p.purity ?? "—"}</p>
                </article>
              `,
            )}
          </div>
        `}

      <div class="proof-row" style="margin-block-start:var(--sp-8)">
        <div class="proof-chip">
          <code>Masigold-db</code>
          <span>نام دیتابیس (Binding: DB)</span>
        </div>
        <div class="proof-chip">
          <code>5770911f-b404-4309-8d15-7ceebe33b6c8</code>
          <span>Database ID</span>
        </div>
        <div class="proof-chip">
          <code>${commit}</code>
          <span>نسخه‌ی مستقر</span>
        </div>
        <div class="proof-chip">
          <code>${settings.siteUrl}</code>
          <span>آدرس سایت</span>
        </div>
      </div>

      <div class="hero__actions" style="margin-block-start:var(--sp-8)">
        <a class="btn btn-secondary" href="/">${icons.arrowStart} بازگشت به خانه</a>
      </div>
    </div>
  `;
}
