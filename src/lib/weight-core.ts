/**
 * هسته‌ی سیستم وزن گرم/سوت — بدون هیچ وابستگی (هم Worker، هم مرورگر).
 * -----------------------------------------------------------------
 * قوانین قطعی:
 *  ۱ گرم = ۱۰۰۰ سوت
 *  وزن فقط عدد صحیح سوت؛ هیچ‌گاه اعشاری.
 *  نمایش: «۱ گرم و ۷۵۰ سوت» / «۲ گرم» / «۷۵۰ سوت» — با ارقام فارسی.
 *
 * این فایل در `public/js/` هم کپی می‌شود (build:client) تا فرمت وزن در
 * سرور، سبد و پیام واتساپ دقیقاً یکسان باشد.
 */

export const SOOT_PER_GRAM = 1000;

/** حداکثر سوت مجاز در بخش سوت (۰ تا ۹۹۹) */
export const MAX_SOOT_REMAINDER = 999;

const FA_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"] as const;

/** تبدیل ارقام لاتین به ارقام فارسی */
export function toPersianDigits(value: string | number): string {
  return String(value).replace(/[0-9]/g, (d) => FA_DIGITS[Number(d)] as string);
}

/** تبدیل ارقام فارسی/عربی به لاتین (برای ورودی‌های فرم) */
export function toLatinDigits(value: string): string {
  return value
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660));
}

/** جداکننده هزارگان با ارقام فارسی */
export function formatFaNumber(n: number): string {
  return toPersianDigits(Math.trunc(n).toLocaleString("en-US").replace(/,/g, "٬"));
}

/** تجزیه وزن سوت به بخش گرم و سوت — فقط عدد صحیح */
export function splitSoot(weightSoot: number): { grams: number; soot: number } {
  if (!Number.isInteger(weightSoot) || weightSoot < 0) {
    throw new TypeError(`weight_soot must be a non-negative integer, got: ${weightSoot}`);
  }
  return {
    grams: Math.floor(weightSoot / SOOT_PER_GRAM),
    soot: weightSoot % SOOT_PER_GRAM,
  };
}

/** جمع وزن به سوت از ورودی گرم و سوت پنل مدیریت (بدون اعشار) */
export function toSoot(grams: number, soot = 0): number {
  const g = Math.trunc(grams);
  const s = Math.trunc(soot);
  if (g < 0 || s < 0 || s > MAX_SOOT_REMAINDER) {
    throw new RangeError(`Invalid weight: grams=${grams}, soot=${soot}`);
  }
  return g * SOOT_PER_GRAM + s;
}

/**
 * فرمت استاندارد نمایش وزن (یکسان در محصول، سبد و واتساپ) با ارقام فارسی:
 *   1750 → «۱ گرم و ۷۵۰ سوت»
 *   2000 → «۲ گرم»
 *   750  → «۷۵۰ سوت»
 *   «۱ گرم و ۰۵۰ سوت» هرگز — صفر سوت چاپ نمی‌شود.
 */
export function formatWeightFa(weightSoot: number): string {
  const { grams, soot } = splitSoot(weightSoot);
  if (grams > 0 && soot > 0) {
    return `${toPersianDigits(grams)} گرم و ${toPersianDigits(soot)} سوت`;
  }
  if (grams > 0) {
    return `${toPersianDigits(grams)} گرم`;
  }
  return `${toPersianDigits(soot)} سوت`;
}

/** فرمت کوتاه برای فضاهای تنگ: «۱٫۷۵۰ گرم» — فقط نمایشی */
export function formatWeightCompact(weightSoot: number): string {
  const { grams, soot } = splitSoot(weightSoot);
  if (soot === 0) return `${toPersianDigits(grams)} گرم`;
  return `${toPersianDigits(grams)}٫${toPersianDigits(String(soot).padStart(3, "0"))} گرم`;
}
