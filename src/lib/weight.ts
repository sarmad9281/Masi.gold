/**
 * سیستم وزن گرم و سوت — Masi.gold
 * ---------------------------------
 * قانون قطعی: وزن فقط به‌صورت «سوت» و به شکل عدد صحیح ذخیره می‌شود.
 *   ۱ گرم = ۱۰۰۰ سوت
 *   «۱ گرم و ۷۵۰ سوت» = 1750 سوت
 *
 * هیچ‌جای سیستم (محصول، سبد، پیام واتساپ، پنل مدیریت) نباید با اعشار کار کند.
 * این فایل تنها منبع تبدیل و نمایش وزن است — همه‌جا از همین توابع استفاده کنید.
 */

/** ۱ گرم = ۱۰۰۰ سوت */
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
 *   0    → «۰ سوت»  (فقط برای حالت‌های خالی؛ weight_soot محصول همیشه > ۰ است)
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

/**
 * فرمت کوتاه برای بج‌های کارت/چیپ (همان قواعد، لفظ کامل):
 *   1750 → «۱ گرو ۷۵۰ سوت»؟ نه — کوتاه فقط برای فضاهای بسیار کوچک:
 *   1750 → «۱ گرم + ۷۵۰ سوت» استفاده نمی‌شود؛ طبق اسپک همیشه فرم استاندارد.
 * برای سازگاری، این تابع همان فرمت استاندارد را برمی‌گرداند.
 */
export function formatWeightBadgeFa(weightSoot: number): string {
  return formatWeightFa(weightSoot);
}

/** جمع وزن کل سبد: Σ (weight_soot × تعداد) — عدد صحیح، بدون خطای اعشاری */
export function totalCartSoot(items: ReadonlyArray<{ weightSoot: number; quantity: number }>): number {
  return items.reduce((sum, item) => {
    const w = Math.trunc(item.weightSoot);
    const q = Math.trunc(item.quantity);
    if (!Number.isInteger(item.weightSoot) || item.weightSoot < 0) {
      throw new TypeError(`Invalid weightSoot in cart item: ${item.weightSoot}`);
    }
    if (!Number.isInteger(item.quantity) || item.quantity < 1) {
      throw new TypeError(`Invalid quantity in cart item: ${item.quantity}`);
    }
    return sum + w * q;
  }, 0);
}

/** اعتبارسنجی وزن ورودی ادمین: مجموع > ۰ و سوت در بازه ۰ تا ۹۹۹ */
export function validateAdminWeight(grams: number, soot: number): { ok: true; weightSoot: number } | { ok: false; error: string } {
  if (!Number.isInteger(grams) || !Number.isInteger(soot)) {
    return { ok: false, error: "گرم و سوت باید عدد صحیح باشند." };
  }
  if (grams < 0) return { ok: false, error: "گرم نمی‌تواند منفی باشد." };
  if (soot < 0 || soot > MAX_SOOT_REMAINDER) {
    return { ok: false, error: "سوت باید بین ۰ تا ۹۹۹ باشد." };
  }
  const weightSoot = grams * SOOT_PER_GRAM + soot;
  if (weightSoot <= 0) return { ok: false, error: "مجموع وزن باید بیشتر از صفر باشد." };
  return { ok: true, weightSoot };
}
