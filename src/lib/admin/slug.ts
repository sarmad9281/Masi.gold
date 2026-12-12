/**
 * ساخت اسلاگ یکتا — نام محصول می‌تواند تکراری باشد، اسلاگ نه
 * -------------------------------------------------------------------------
 * قاعده (docs/02-database-schema.md): «چند پلاک قلب» باید
 * plaque-ghalb-1 و plaque-ghalb-2 بسازند، نه خطا.
 *
 * الگوریتم:
 *   ۱) اگر اسلاگ دستی داده شده و آزاد است → همان.
 *   ۲) اگر دستی داده شده و گرفته است → پسوند عددی.
 *   ۳) اگر خودکار: پایه از عنوان ساخته می‌شود؛ اگر پایه آزاد است ولی
 *      عنوان تکراری است، باز هم پسوند می‌خورد تا پیام واتساپ گویا بماند.
 */

import type { Env } from "../types";

/** نویسه‌های مجاز اسلاگ: حروف لاتین/فارسی، رقم، خط تیره */
const MAX_SLUG_LENGTH = 80;

/**
 * پاک‌سازی پایه‌ی اسلاگ.
 * فارسی نگه داشته می‌شود (سئوی بهتر برای سایت فارسی) ولی فاصله و علائم
 * به خط تیره تبدیل می‌شوند.
 */
export function slugify(input: string): string {
  return String(input ?? "")
    .trim()
    .toLowerCase()
    .replace(/[\u200c\u200f\u200e]/g, "") // نیم‌فاصله و کاراکترهای جهت
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/-{2,}/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, MAX_SLUG_LENGTH)
    .replace(/-+$/, "");
}

/** اعتبارسنجی اسلاگ دستی */
export function isValidSlug(slug: string): boolean {
  return /^[\p{L}\p{N}][\p{L}\p{N}-]{0,79}$/u.test(slug);
}

/**
 * ساخت اسلاگ یکتا در دیتابیس.
 *
 * @param base       پایه‌ی پیشنهادی (از عنوان یا ورودی ادمین)
 * @param isTaken    تابعی که می‌گوید اسلاگ گرفته است یا نه
 * @param forceSuffix اگر true باشد، حتی اگر پایه آزاد باشد پسوند می‌خورد
 */
export async function uniqueSlug(
  base: string,
  isTaken: (slug: string) => Promise<boolean>,
  forceSuffix = false,
): Promise<string> {
  const cleaned = slugify(base) || "product";

  if (!forceSuffix && !(await isTaken(cleaned))) return cleaned;

  // از ۲ شروع می‌کنیم تا «پلاک قلب» تکراری → -2، -3، ...
  for (let n = 2; n <= 999; n++) {
    const candidate = `${cleaned}-${n}`;
    if (!(await isTaken(candidate))) return candidate;
  }
  // در عمل هرگز نمی‌رسیم؛ برای اطمینان یک شناسه‌ی زمان‌دار
  return `${cleaned}-${Date.now().toString(36)}`;
}

/** بررسی گرفته‌بودن اسلاگ در جدول products */
export async function slugTaken(env: Env, slug: string, exceptId: number | null = null): Promise<boolean> {
  const row = exceptId
    ? await env.DB.prepare("SELECT id FROM products WHERE slug = ? AND id != ? LIMIT 1")
        .bind(slug, exceptId)
        .first<{ id: number }>()
    : await env.DB.prepare("SELECT id FROM products WHERE slug = ? LIMIT 1").bind(slug).first<{ id: number }>();
  return Boolean(row);
}
