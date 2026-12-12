import { html, type SafeHtml } from "../lib/html";
import { icons } from "../lib/icons";
import { waHref } from "../components/layout";
import type { SiteSettings } from "../lib/types";

/**
 * صفحه سبد استعلام.
 * سبد در localStorage نگه داشته می‌شود؛ این صفحه پوسته‌ی SSR را می‌دهد و JS آن را با اقلام پر می‌کند
 * (الگوی Progressive Enhancement — بدون JS هم پیام «خالی» و راهنمای واتساپ دیده می‌شود).
 */
export function CartPage(opts: { settings: SiteSettings }): SafeHtml {
  const { settings } = opts;
  const wa = waHref(settings);
  return html`
    <div class="page-glow">
      <div class="container container-narrow" style="padding-block-end:var(--sp-10)">
        <header class="page-head" style="padding-block-start:0">
          <span class="eyebrow eyebrow--center">استعلام قیمت</span>
          <h1 class="kinetic-title" style="font-size:var(--fs-h1)">سبد <span class="thin">استعلام</span></h1>
          <p>محصولات انتخابی شما؛ وزن دقیق هر قطعه ثبت شده و قیمت روز در واتساپ اعلام می‌شود.</p>
        </header>

        <!-- حالت خالی (SSR) -->
        <div id="cart-empty" data-cart-empty>
          <div class="empty-state">
            <span class="empty-state__icon" aria-hidden="true">${icons.bag}</span>
            <h2>سبد استعلام خالی است</h2>
            <p>هنوز محصولی اضافه نکرده‌اید. از فروشگاه شروع کنید و با دکمه‌ی + هر قطعه را اضافه کنید.</p>
            <a class="btn btn-primary" href="/shop">مشاهده محصولات</a>
          </div>
        </div>

        <!-- لیست اقلام (JS) -->
        <div id="cart-root" data-cart-root hidden></div>

        <!-- خلاصه و CTA -->
        <div class="cart-summary" data-cart-summary hidden>
          <div class="cart-summary__row">
            <span>تعداد قطعات</span>
            <strong data-cart-total-qty>۰</strong>
          </div>
          <div class="cart-summary__row">
            <span>استعلام قیمت</span>
            <strong class="gold-text">در واتساپ</strong>
          </div>
          <p class="hint" style="text-align:start">
            قیمت روز طلا هر روز تغییر می‌کند؛ به‌جای نمایش عدد قدیمی، فاکتور دقیق (وزن × نرخ روز + اجرت) را در واتساپ برایتان می‌فرستیم.
          </p>
          <a class="btn btn-primary btn-lg btn-block" href="${wa}" data-cart-wa>
            ${icons.whatsapp}
            ارسال لیست در واتساپ
          </a>
          <button type="button" class="btn btn-ghost btn-block" data-cart-clear style="margin-block-start:var(--sp-2)">
            پاک کردن سبد
          </button>
        </div>

        <div style="margin-block-start:var(--sp-6);text-align:center">
          <a class="btn btn-ghost btn-sm" href="/shop">ادامه‌ی خرید ${icons.arrowStart}</a>
        </div>
      </div>
    </div>

    <template id="cart-item-tpl">
      <article class="cart-item">
        <a class="cart-item__media" data-item-link>
          <img data-item-img alt="" width="96" height="96" loading="lazy" decoding="async">
        </a>
        <div class="cart-item__body">
          <a class="cart-item__title" data-item-title></a>
          <span class="cart-item__weight" data-item-weight></span>
          <div class="cart-item__actions">
            <div class="stepper">
              <button type="button" data-item-minus aria-label="کاهش">${icons.minus}</button>
              <span class="stepper__value" data-item-qty>۱</span>
              <button type="button" data-item-plus aria-label="افزایش">${icons.plus}</button>
            </div>
            <button type="button" class="btn-icon" data-item-remove aria-label="حذف">${icons.close}</button>
          </div>
        </div>
      </article>
    </template>
  `;
}
