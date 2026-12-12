import { html, type SafeHtml } from "../lib/html";
import { icons } from "../lib/icons";
import { waHref } from "../components/layout";
import type { SiteSettings } from "../lib/types";

/**
 * صفحه سبد استعلام — docs/04-cart-whatsapp.md
 * -------------------------------------------------------------
 * • لیست عمودی: تصویر، نام، وزن هر قلم، استپر تعداد، حذف
 * • پایین لیست: وزن کل (جمع دقیق weightSoot × تعداد) + تعداد کل اقلام
 * • CTA اصلی چسبان موبایل: «استعلام و سفارش در واتساپ»
 * • دکمه جایگزین «کپی متن استعلام» وقتی واتساپ باز نشد
 * • حالت خالی با پیام ظریف
 *
 * ساختار اقلام در localStorage است؛ این صفحه پوسته‌ی SSR می‌دهد و
 * `public/js/cart-page.js` (باندل‌شده از همان ماژول پیام) آن را پر می‌کند.
 * بدون JS هم حالت خالی و راهنمای واتساپ دیده می‌شود.
 */
export function CartPage(opts: { settings: SiteSettings }): SafeHtml {
  const { settings } = opts;
  const wa = waHref(settings);
  const hasWhatsapp = /^\d{8,15}$/.test(settings.whatsappNumber);

  return html`
    <div class="page-glow">
      <div class="container container-narrow cart-page">
        <header class="page-head cart-head">
          <span class="eyebrow eyebrow--center">استعلام قیمت</span>
          <h1 class="kinetic-title">سبد <span class="thin">استعلام</span></h1>
          <p>
            محصولات انتخابی شما؛ وزن دقیق هر قطعه ثبت شده و قیمت روز در واتساپ اعلام می‌شود.
          </p>
        </header>

        <!-- ---------- حالت خالی (SSR) ---------- -->
        <div id="cart-empty" data-cart-empty>
          <div class="empty-state">
            <span class="empty-state__icon" aria-hidden="true">${icons.bag}</span>
            <h2>سبد استعلام خالی است</h2>
            <p>هنوز محصولی اضافه نکرده‌اید. از فروشگاه شروع کنید و با دکمه‌ی + هر قطعه را اضافه کنید.</p>
            <a class="btn btn-primary" href="/shop">مشاهده محصولات</a>
          </div>
        </div>

        <!-- ---------- لیست اقلام (JS) ---------- -->
        <div id="cart-root" class="cart-list" data-cart-root hidden></div>

        <!-- ---------- خلاصه ---------- -->
        <div class="cart-summary" id="cart-summary" data-cart-summary hidden>
          <div class="cart-summary__totals">
            <div class="cart-total-row">
              <span class="cart-total-row__label">تعداد قطعات</span>
              <strong class="cart-total-row__value" data-cart-total-qty>۰</strong>
            </div>
            <div class="cart-total-row cart-total-row--weight">
              <span class="cart-total-row__label">وزن کل</span>
              <strong class="cart-total-row__value gold-text" data-cart-total-weight>۰ سوت</strong>
            </div>
          </div>

          <p class="hint cart-summary__hint">
            قیمت روز طلا هر روز تغییر می‌کند؛ به‌جای نمایش عدد قدیمی، فاکتور دقیق
            (وزن × نرخ روز + اجرت) را در واتساپ برایتان می‌فرستیم.
          </p>

          <a
            class="btn btn-primary btn-lg btn-block cart-cta"
            href="${wa}"
            data-cart-wa
            data-inquiry-cta
            ${hasWhatsapp ? html`target="_blank" rel="noopener"` : ""}
          >
            ${icons.whatsapp}
            استعلام و سفارش در واتساپ
          </a>

          <button type="button" class="btn btn-secondary btn-block" data-cart-copy>
            ${icons.copy}
            کپی متن استعلام
          </button>

          <div class="cart-summary__links">
            <a class="btn btn-ghost btn-sm" href="/shop">ادامه‌ی خرید ${icons.arrowStart}</a>
            <button type="button" class="cart-clear-link" data-cart-clear>
              پاک کردن سبد
            </button>
          </div>
        </div>

        <div class="cart-footnote" data-cart-footnote hidden>
          <p class="hint" style="text-align:center">
            با بردن لیست به واتساپ، هیچ سفارشی خودکار ثبت نمی‌شود؛ ابتدا قیمت و شرایط را تأیید می‌کنید.
          </p>
        </div>
      </div>
    </div>

    <!-- نوار چسبان موبایل (فقط وقتی سبد پر است) -->
    <div class="cart-sticky" data-cart-sticky hidden>
      <span class="cart-sticky__info">
        <span class="cart-sticky__count"><strong data-cart-sticky-count>۰</strong> قلم</span>
        <span class="cart-sticky__weight" data-cart-sticky-weight>۰ سوت</span>
      </span>
      <a class="btn btn-primary" href="${wa}" data-cart-wa data-inquiry-cta ${hasWhatsapp ? html`target="_blank" rel="noopener"` : ""}>
        ${icons.whatsapp}
        استعلام در واتساپ
      </a>
    </div>

    <template id="cart-item-tpl">
      <article class="cart-item">
        <a class="cart-item__media" data-item-link>
          <img data-item-img alt="" width="96" height="120" loading="lazy" decoding="async">
        </a>
        <div class="cart-item__body">
          <div class="cart-item__head">
            <a class="cart-item__title" data-item-title></a>
            <button type="button" class="btn-icon cart-item__remove" data-item-remove aria-label="حذف از سبد">
              ${icons.close}
            </button>
          </div>
          <span class="cart-item__weight">${icons.scale}<span data-item-weight></span></span>
          <div class="cart-item__actions">
            <div class="stepper">
              <button type="button" data-item-minus aria-label="کاهش تعداد">${icons.minus}</button>
              <span class="stepper__value" data-item-qty>۱</span>
              <button type="button" data-item-plus aria-label="افزایش تعداد">${icons.plus}</button>
            </div>
            <span class="cart-item__line-weight" data-item-line-weight></span>
          </div>
        </div>
      </article>
    </template>
  `;
}
