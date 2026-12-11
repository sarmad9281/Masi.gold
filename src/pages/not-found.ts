import { html, type SafeHtml } from "../lib/html";
import { icons } from "../lib/icons";
import type { SiteSettings } from "../lib/types";

/** ۴۰۴ اختصاصی — مینیمال و لوکس */
export function NotFoundPage(s: SiteSettings): SafeHtml {
  return html`
    <div class="container container-narrow error-page">
      <div>
        <div class="error-page__code" aria-hidden="true">۴۰۴</div>
        <h1>این صفحه درخششی ندارد</h1>
        <p>صفحه‌ای که دنبال آن هستید پیدا نشد. شاید جابه‌جا شده یا هرگز وجود نداشته. از این‌جا ادامه دهید:</p>
        <div class="hero__actions" style="justify-content:center">
          <a class="btn btn-primary" href="/">${icons.home} بازگشت به خانه</a>
          <a class="btn btn-secondary" href="/shop">مشاهده فروشگاه</a>
        </div>
        <p class="text-soft" style="margin-block-start:var(--sp-6);font-size:var(--fs-caption)">
          اگر نیاز به کمک دارید، از
          <a href="/contact" style="color:var(--c-gold-deep);text-decoration:underline">صفحه‌ی تماس</a>
          با ما در ارتباط باشید.
        </p>
      </div>
    </div>
  `;
}
