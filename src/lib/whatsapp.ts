/**
 * سازنده‌ی پیام استعلام واتساپ — Masi.gold
 * -----------------------------------------------------------------
 * تنها منبع قالب پیام. این ماژول هم در Worker (لینک PDP) و هم در مرورگر
 * (صفحه سبد، از طریق `public/js/cart-whatsapp.js`) استفاده می‌شود تا
 * قالب پیام در هر دو جا مو‌به‌مو یکسان بماند.
 *
 * قالب مطابق `docs/04-cart-whatsapp.md`:
 *
 *   سلام، وقت بخیر.
 *   برای محصولات زیر درخواست استعلام قیمت دارم:
 *
 *   ▫️ پلاک قلب
 *   وزن: ۱ گرم و ۲۰۰ سوت
 *   تعداد: ۱ عدد
 *   لینک: https://masi.gold/products/plaque-ghalb-1
 *
 *   وزن کل: ۳ گرم و ۲۰۰ سوت (۳ قلم)
 *
 *   لطفاً قیمت روز و شرایط سفارش را اعلام بفرمایید.
 *
 * قوانین قطعی:
 *  - هیچ قیمتی در پیام نیست (هیچ فیلد قیمتی به این ماژول راه ندارد).
 *  - وزن فقط از `weightSoot` (عدد صحیح سوت) و با تابع استاندارد فرمت می‌شود.
 *  - همه اعداد فارسی‌اند.
 *  - شناسایی قلم با slug است، نه نام (چند محصول می‌توانند هم‌نام باشند).
 */

import { formatWeightFa, toPersianDigits } from "./weight";

/** یک قلم سبد — ساختار localStorage مطابق بخش ۰۴ */
export interface QuoteItem {
  /** شناسه عددی محصول (اگر در زمان افزودن معلوم بود) */
  productId?: number | null;
  /** اسلاگ یکتای محصول — کلید شناسایی قلم */
  slug: string;
  /** نام نمایشی (می‌تواند تکراری باشد) */
  title: string;
  /** وزن هر واحد به سوت (عدد صحیح) */
  weightSoot: number;
  quantity: number;
  /** مسیر تصویر پایه (اختیاری) */
  image?: string;
  alt?: string;
}

export interface QuoteOptions {
  /** دامنه‌ی سایت بدون اسلش انتها، مثل `https://masi.gold` */
  siteUrl: string;
  /** فقط عدد، بدون + — برای شماره بین‌المللی مثل `989121234567` */
  whatsappNumber?: string;
}

export const QUOTE_GREETING = "سلام، وقت بخیر.";
export const QUOTE_INTRO = "برای محصولات زیر درخواست استعلام قیمت دارم:";
export const QUOTE_OUTRO = "لطفاً قیمت روز و شرایط سفارش را اعلام بفرمایید.";
export const QUOTE_ITEM_BULLET = "▫️";

/** دامنه را نرمال می‌کند: حذف اسلش/فاصله‌های انتهایی و اسکیم ضروری */
export function normalizeSiteUrl(siteUrl: string): string {
  const trimmed = (siteUrl || "").trim().replace(/\/+$/, "");
  if (!trimmed) return "https://Masi.webstudio1.workers.dev";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

/** لینک مطلق و کلیک‌پذیر محصول — از site_url + /products/ + slug */
export function productUrl(siteUrl: string, slug: string): string {
  const base = normalizeSiteUrl(siteUrl);
  const cleanSlug = String(slug ?? "").trim().replace(/^\/+/, "");
  return `${base}/products/${cleanSlug}`;
}

/** تعداد را صحیح و محدود می‌کند (۱ تا ۹۹) */
export function normalizeQuantity(quantity: unknown): number {
  const n = Math.trunc(Number(quantity));
  if (!Number.isFinite(n) || n < 1) return 1;
  return Math.min(99, n);
}

/**
 * وزن کل سبد به سوت — جمع دقیق `weightSoot × تعداد`.
 * فقط عدد صحیح؛ بدون عملیات اعشاری (تصمیم فریز شده).
 */
export function totalWeightSoot(items: readonly QuoteItem[]): number {
  return items.reduce((sum, item) => {
    const unit = Number.isFinite(item.weightSoot) ? Math.trunc(item.weightSoot) : 0;
    return sum + Math.max(0, unit) * normalizeQuantity(item.quantity);
  }, 0);
}

/** تعداد کل قطعات (جمع تعدادها، نه تعداد ردیف‌ها) */
export function totalPieces(items: readonly QuoteItem[]): number {
  return items.reduce((sum, item) => sum + normalizeQuantity(item.quantity), 0);
}

/** «۳ گرم و ۲۰۰ سوت (۳ قلم)» */
export function totalWeightLine(items: readonly QuoteItem[]): string {
  return `${formatWeightFa(totalWeightSoot(items))} (${toPersianDigits(totalPieces(items))} قلم)`;
}

/**
 * پیام کامل استعلام برای سبد (یا یک قلم در صفحه محصول).
 * ترتیب اقلام = همان ترتیب آرایه (ترتیب افزودن کاربر).
 */
export function buildQuoteMessage(items: readonly QuoteItem[], options: QuoteOptions): string {
  const list = items.filter((item) => item && String(item.slug ?? "").trim());
  const siteUrl = normalizeSiteUrl(options.siteUrl);

  if (list.length === 0) {
    return [
      QUOTE_GREETING,
      "درخواست استعلام قیمت دارم.",
      "",
      QUOTE_OUTRO,
    ].join("\n");
  }

  const blocks = list.map((item) =>
    [
      `${QUOTE_ITEM_BULLET} ${String(item.title ?? "").trim()}`,
      `وزن: ${formatWeightFa(item.weightSoot)}`,
      `تعداد: ${toPersianDigits(normalizeQuantity(item.quantity))} عدد`,
      `لینک: ${productUrl(siteUrl, item.slug)}`,
    ].join("\n"),
  );

  const lines = [QUOTE_GREETING, QUOTE_INTRO, "", blocks.join("\n\n")];

  // وزن کل فقط وقتی بیش از یک قلم (یا تعداد) وجود دارد — طبق بخش ۰۴
  const pieces = totalPieces(list);
  if (pieces > 1) {
    lines.push("", `وزن کل: ${totalWeightLine(list)}`);
  }

  lines.push("", QUOTE_OUTRO);
  return lines.join("\n");
}

/** شماره معتبر؟ فقط ارقام، ۸ تا ۱۵ رقم */
export function isValidWhatsappNumber(number: string | null | undefined): boolean {
  return /^\d{8,15}$/.test(String(number ?? "").replace(/[^\d]/g, ""));
}

/** ارقام خالص شماره */
export function sanitizeWhatsappNumber(number: string | null | undefined): string {
  return String(number ?? "").replace(/[^\d]/g, "");
}

/**
 * لینک نهایی `wa.me`. اگر شماره تنظیم نشده باشد `null` برمی‌گرداند
 * تا فراخواننده به `/contact` (یا دکمه‌ی کپی) هدایت کند.
 */
export function buildWhatsappUrl(message: string, whatsappNumber: string | null | undefined): string | null {
  const number = sanitizeWhatsappNumber(whatsappNumber);
  if (!isValidWhatsappNumber(number)) return null;
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

/** متن تک‌قلمی صفحه محصول — همان قالب، با یک قلم */
export function buildSingleProductQuote(
  product: { slug: string; title: string; weightSoot: number },
  options: QuoteOptions,
  quantity = 1,
): string {
  return buildQuoteMessage(
    [
      {
        slug: product.slug,
        title: product.title,
        weightSoot: product.weightSoot,
        quantity,
      },
    ],
    options,
  );
}
