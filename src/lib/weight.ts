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

/**
 * بازصادرات هسته‌ی بدون‌وابستگی — همه‌ی مصرف‌کننده‌ها این‌جا را import می‌کنند
 * (Worker، تست‌ها) و نسخه‌ی مرورگر از همان فایل ساخته می‌شود.
 */
export {
  SOOT_PER_GRAM,
  MAX_SOOT_REMAINDER,
  toPersianDigits,
  toLatinDigits,
  formatFaNumber,
  splitSoot,
  toSoot,
  formatWeightFa,
  formatWeightCompact,
} from "./weight-core";

import { SOOT_PER_GRAM, MAX_SOOT_REMAINDER, toPersianDigits, splitSoot } from "./weight-core";

/** یک قلم سبد در سطح سیستم (شناسایی با slug — نه نام) */
export interface WeightCartItem {
  slug: string;
  title: string;
  weightSoot: number;
  quantity: number;
}

/**
 * وزن کل یک لیست سبد/استعلام به سوت — جمع دقیق `weightSoot × تعداد`.
 * فقط عدد صحیح؛ هیچ عملیات اعشاری. (نام قدیمی: totalCartSoot — حفظ سازگاری تست‌ها)
 */
export function totalCartSoot(items: readonly (Partial<WeightCartItem> & { weightSoot: number; quantity: number })[]): number {
  return items.reduce((sum, item) => {
    if (!Number.isInteger(item.weightSoot) || item.weightSoot < 0) {
      throw new TypeError(`Invalid weight in cart item: ${item.weightSoot}`);
    }
    if (!Number.isInteger(item.quantity) || item.quantity < 1) {
      throw new TypeError(`Invalid quantity in cart item: ${item.quantity}`);
    }
    return sum + item.weightSoot * item.quantity;
  }, 0);
}

/** نام مستعار صریح‌تر برای همان تابع */
export const totalCartWeight = totalCartSoot;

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
