import { html, type SafeHtml } from "../lib/html";
import { icons } from "../lib/icons";
import { buildResponsiveImage } from "../lib/images";
import { goldDust, flourishSvg } from "../components/ornament";
import { waHref } from "../components/layout";
import type { ProductWithImage, SiteSettings } from "../lib/types";

/** سرصفحه‌ی مشترک صفحات ثابت */
function PageHero(opts: { eyebrow: string; title: SafeHtml | string; text: string }): SafeHtml {
  return html`
    <header class="page-head">
      <span class="eyebrow eyebrow--center">${opts.eyebrow}</span>
      <h1 class="kinetic-title">${opts.title}</h1>
      <p>${opts.text}</p>
      <div class="flourish" aria-hidden="true">${flourishSvg}</div>
    </header>
  `;
}

export function AboutPage(opts: { settings: SiteSettings; hero: ProductWithImage | undefined }): SafeHtml {
  const { hero } = opts;
  const img = buildResponsiveImage(hero?.image_path, "پلاک طلای دست‌ساز Masi", { sizes: "(max-width: 900px) 100vw, 50vw", width: hero?.image_width ?? null, height: hero?.image_height ?? null });
  return html`
    <div class="page-glow">
      <div class="container">
        ${PageHero({
          eyebrow: "درباره ما",
          title: html`داستانِ <span class="gold-text shimmer">Masi</span>`,
          text: "از یک میز کار کوچک تا آتلیه‌ای که پلاک‌های طلا را با خطاطی فارسی امضا می‌کند.",
        })}

        <div class="brand-story" style="padding-block-end:clamp(2rem,6vw,4rem)">
          <div class="brand-story__media">
            ${img ? html`<img src="${img.src}" srcset="${img.srcset}" sizes="${img.sizes}" alt="پلاک طلای دست‌ساز Masi" width="900" height="810" loading="lazy" decoding="async">` : ""}
            <span class="brand-story__chip">${icons.sparkles} آتلیه Masi · تهران</span>
          </div>

          <div class="prose" style="margin-inline:0;max-inline-size:none">
            <h2>چرا Masi؟</h2>
            <p>
              Masi از یک ایده‌ی ساده شروع شد: طلا نباید فقط فلز گران‌بها باشد؛ باید <strong>یادگاری</strong> باشد.
              هر پلاک را با دست طراحی می‌کنیم، خطاطی فارسی را روی آن می‌نشانیم و تا آخرین مرحله‌ی پرداخت،
              خودمان همراه قطعه هستیم.
            </p>
            <h2>ساخت دست، عیار ۱۸</h2>
            <p>
              همه‌ی قطعات با طلای زرد ۱۸ عیار ساخته می‌شوند و شناسنامه‌ی اصالت دارند.
              وزن هر قطعه دقیقاً به <strong>گرم و سوت</strong> ثبت می‌شود تا بدانید چه می‌خرید.
            </p>
            <h2>چرا قیمت در سایت نیست؟</h2>
            <p>
              نرخ طلا روزانه تغییر می‌کند. به‌جای نمایش عددی که سریع کهنه می‌شود، محصولات را به سبد استعلام
              اضافه می‌کنید و ما در واتساپ قیمت روز، اجرت و شرایط ارسال را شفاف اعلام می‌کنیم.
            </p>
            <div class="hero__cta" style="justify-content:flex-start">
              <a class="btn btn-primary" href="/shop">مشاهده کالکشن</a>
              <a class="btn btn-ghost" href="/custom-order">سفارش اختصاصی ${icons.arrowStart}</a>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

export const FAQS: { q: string; a: string }[] = [
  {
    q: "طلای Masi اصالت دارد؟",
    a: "بله. تمام قطعات از طلای زرد ۱۸ عیار هستند و همراه هر سفارش شناسنامه‌ی اصالت و فاکتور رسمی ارائه می‌شود.",
  },
  {
    q: "چرا قیمت محصولات در سایت درج نشده؟",
    a: "قیمت طلا روزانه نوسان دارد. برای اینکه همیشه نرخ دقیق و به‌روز دریافت کنید، قیمت روز (طلا + اجرت) در واتساپ اعلام می‌شود. کافی است محصولات را به سبد استعلام اضافه کنید.",
  },
  {
    q: "وزن را چطور بخوانم؟ «۱ گرم و ۷۵۰ سوت» یعنی چه؟",
    a: "وزن طلا در ایران با «گرم» و «سوت» بیان می‌شود؛ هر گرم برابر ۱۰۰۰ سوت است. پس «۱ گرم و ۷۵۰ سوت» یعنی ۱٫۷۵۰ گرم. در Masi وزن هر قطعه همیشه با همین فرمت دقیق نمایش داده می‌شود.",
  },
  {
    q: "ارسال چطور انجام می‌شود؟",
    a: "سفارش‌ها با پست پیشتاز بیمه‌شده یا پیک اختصاصی (در تهران) ارسال می‌شوند و کد پیگیری در اختیار شما قرار می‌گیرد.",
  },
  {
    q: "امکان سفارش طرح دلخواه وجود دارد؟",
    a: "بله. از صفحه‌ی «سفارش اختصاصی» طرح، خطاطی و وزن تقریبی مدنظرتان را ثبت کنید؛ تیم ما در واتساپ با شما هماهنگ می‌کند.",
  },
  {
    q: "بسته‌بندی هدیه دارد؟",
    a: "هر سفارش در جعبه‌ی مخملی اختصاصی Masi و با کارت تبریک دست‌نویس ارسال می‌شود.",
  },
  {
    q: "امکان مرجوعی هست؟",
    a: "برای قطعات آماده، تا ۷ روز پس از دریافت و در صورت سالم بودن پلمب، امکان مرجوعی وجود دارد. سفارش‌های اختصاصی مرجوعی ندارند.",
  },
];

export function FaqPage(): SafeHtml {
  return html`
    <div class="page-glow">
      <div class="container">
        ${PageHero({
          eyebrow: "پاسخ‌ها",
          title: html`سؤالات <span class="thin">متداول</span>`,
          text: "هر چیزی که پیش از سفارش باید بدانید — از اصالت و وزن تا ارسال و مرجوعی.",
        })}

        <div class="faq-list" style="padding-block-end:var(--sp-12)">
          ${FAQS.map(
            (f, i) => html`
              <details class="faq-item" ${i === 0 ? html`open` : ""}>
                <summary>
                  <span>${f.q}</span>
                  ${icons.plus}
                </summary>
                <div class="faq-item__body">${f.a}</div>
              </details>
            `,
          )}
        </div>
      </div>
    </div>
  `;
}

export function ContactPage(opts: { settings: SiteSettings }): SafeHtml {
  const { settings } = opts;
  const wa = waHref(settings, "سلام، وقت بخیر. از سایت Masi.gold پیام می‌دهم و سؤالی دارم.");
  return html`
    <div class="page-glow">
      <div class="container container-narrow">
        ${PageHero({
          eyebrow: "تماس",
          title: html`با ما در <span class="gold-text">گفت‌وگو</span> باشید`,
          text: "سریع‌ترین راه، واتساپ است. برای استعلام قیمت روز و سفارش، همین‌جا شروع کنید.",
        })}

        <div class="contact-grid" style="padding-block-end:var(--sp-6)">
          <a class="contact-tile" href="${wa}" ${settings.whatsappNumber ? html`target="_blank" rel="noopener"` : ""}>
            <span class="contact-tile__icon">${icons.whatsapp}</span>
            <h2>واتساپ</h2>
            <p>استعلام قیمت، مشاوره‌ی طرح و پیگیری سفارش — پاسخ در ساعات کاری.</p>
            <span class="pill">${settings.whatsappNumber ? settings.whatsappNumber : "پیام در واتساپ"}</span>
          </a>

          <a class="contact-tile" href="https://instagram.com/${settings.instagram}" target="_blank" rel="noopener">
            <span class="contact-tile__icon">${icons.instagram}</span>
            <h2>اینستاگرام</h2>
            <p>عکس‌ها و ویدیوهای آتلیه، قطعات جدید و پشت‌صحنه‌ی ساخت.</p>
            <span class="pill" dir="ltr">@${settings.instagram}</span>
          </a>

          <a class="contact-tile" href="/custom-order">
            <span class="contact-tile__icon">${icons.sparkles}</span>
            <h2>سفارش اختصاصی</h2>
            <p>طرح دلخواه، خطاطی سفارشی و وزن موردنظرتان را ثبت کنید.</p>
            <span class="pill">فرم سفارش</span>
          </a>

          <a class="contact-tile" href="/faq">
            <span class="contact-tile__icon">${icons.info}</span>
            <h2>پرسش‌های رایج</h2>
            <p>پاسخ سریع درباره‌ی اصالت، وزن، ارسال و مرجوعی.</p>
            <span class="pill">سؤالات متداول</span>
          </a>
        </div>

        <div class="cta-band" style="margin-block-end:var(--sp-12)">
          <span class="eyebrow">ساعات پاسخ‌گویی</span>
          <h2 style="font-size:var(--fs-h3)">شنبه تا پنجشنبه · ۱۰ صبح تا ۷ عصر</h2>
          <p>پیام‌های واتساپ خارج از این ساعات، اولین فرصت پاسخ داده می‌شوند.</p>
        </div>
      </div>
    </div>
  `;
}

export function CustomOrderPage(opts: { settings: SiteSettings }): SafeHtml {
  const { settings } = opts;
  const wa = waHref(settings);
  return html`
    <div class="page-glow">
      <div class="container container-narrow">
        ${PageHero({
          eyebrow: "سفارش اختصاصی",
          title: html`قطعه‌ای که فقط <span class="gold-text shimmer">مالِ تو</span> باشد`,
          text: "طرح، خطاطی و وزن موردنظرت را بگو؛ ما آن را در آتلیه می‌سازیم.",
        })}

        <div class="steps-flow" style="margin-block:var(--sp-8) var(--sp-10)">
          <div class="step-card" data-step-num="۱">
            <h2>طرح را انتخاب کن</h2>
            <p>قلب، ماه، مستطیل یا هر فرم دیگری — همراه با خطاطی یا نام دلخواه.</p>
          </div>
          <div class="step-card" data-step-num="۲">
            <h2>مشخصات را ثبت کن</h2>
            <p>نام، وزن تقریبی (گرم و سوت) و توضیحاتت را در فرم بنویس.</p>
          </div>
          <div class="step-card" data-step-num="۳">
            <h2>در واتساپ نهایی کن</h2>
            <p>ما طرح و قیمت روز را برایت می‌فرستیم و سفارش را نهایی می‌کنیم.</p>
          </div>
        </div>

        <form class="form-grid" data-custom-order data-wa-number="${settings.whatsappNumber}" aria-label="فرم سفارش اختصاصی">
          <div class="field">
            <label for="co-name">نام شما</label>
            <input id="co-name" name="name" type="text" required autocomplete="name" placeholder="مثلاً سارا">
          </div>
          <div class="field">
            <label for="co-phone">شماره تماس</label>
            <input id="co-phone" name="phone" type="tel" required inputmode="tel" autocomplete="tel" placeholder="۰۹۱۲…">
          </div>
          <div class="field">
            <label for="co-design">طرح مدنظر</label>
            <input id="co-design" name="design" type="text" placeholder="مثلاً پلاک هلال با خطاطی «عشق»">
          </div>
          <div class="field">
            <label>وزن تقریبی (گرم و سوت)</label>
            <div class="field-row">
              <input name="grams" type="number" min="0" max="200" inputmode="numeric" placeholder="گرم" aria-label="گرم">
              <input name="soot" type="number" min="0" max="999" inputmode="numeric" placeholder="سوت" aria-label="سوت">
            </div>
            <span class="hint">هر گرم = ۱۰۰۰ سوت. اگر مطمئن نیستی خالی بگذار.</span>
          </div>
          <div class="field">
            <label for="co-note">توضیحات</label>
            <textarea id="co-note" name="note" placeholder="هر جزئیاتی که برای طراحی مهم است…"></textarea>
          </div>
          <button type="submit" class="btn btn-primary btn-lg btn-block">
            ${icons.whatsapp}
            ارسال و ادامه در واتساپ
          </button>
          <p class="hint" style="text-align:center">با ادامه، پیام آماده در واتساپ باز می‌شود. اگر واتساپ باز نشد، متن برایت کپی می‌شود.</p>
        </form>

        <div class="flourish" aria-hidden="true" style="margin-block:var(--sp-10)">${flourishSvg}</div>
      </div>
    </div>
  `;
}
