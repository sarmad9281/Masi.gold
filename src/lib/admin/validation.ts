/**
 * اعتبارسنجی سمت سرور — تنها منبع حقیقت
 * -------------------------------------------------------------------------
 * فرم‌های پنل هرگز به اعتبارسنجی HTML تکیه نمی‌کنند: هر مقدار دوباره اینجا
 * بررسی می‌شود. خروجی همیشه «یا داده‌ی تمیز یا پیام خطای فارسی» است.
 */

import { validateAdminWeight } from "../weight";
import { MEDIA_ID_RE } from "../media";

export interface FieldError {
  field: string;
  message: string;
}

export type ValidationResult<T> = { ok: true; data: T } | { ok: false; errors: FieldError[] };

/* ---------- وزن: گرم + سوت → weight_soot ---------- */

export interface WeightInput {
  weightSoot: number;
  gramsFa: string;
}

/**
 * تبدیل دو فیلد «گرم» و «سوت» به weight_soot.
 * هر دو فیلد ممکن است با ارقام فارسی/عربی هم وارد شوند (کاربر موبایل).
 * اینجا بدون هیچ عملیات اعشاری کار می‌کنیم: grams * 1000 + soot.
 */
export function parseWeightInput(gramsRaw: unknown, sootRaw: unknown): ValidationResult<WeightInput> {
  const gramsText = normalizeDigits(String(gramsRaw ?? "").trim());
  const sootText = normalizeDigits(String(sootRaw ?? "").trim());

  if (gramsText === "" && sootText === "") {
    return { ok: false, errors: [{ field: "weight", message: "وزن را وارد کنید." }] };
  }

  const grams = gramsText === "" ? 0 : Number(gramsText);
  const soot = sootText === "" ? 0 : Number(sootText);

  if (!Number.isInteger(grams) || !Number.isInteger(soot)) {
    return { ok: false, errors: [{ field: "weight", message: "گرم و سوت باید عدد صحیح باشند." }] };
  }

  const result = validateAdminWeight(grams, soot);
  if (!result.ok) return { ok: false, errors: [{ field: "weight", message: result.error }] };

  return {
    ok: true,
    data: { weightSoot: result.weightSoot, gramsFa: formatWeightFa(result.weightSoot) },
  };
}

/* ---------- ابزار متن ---------- */

/** ارقام فارسی/عربی را به لاتین برمی‌گرداند */
export function normalizeDigits(value: string): string {
  return value
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .trim();
}

/** متن کوتاه با محدودیت طول — خالی → null */
export function parseOptionalText(value: unknown, maxLength: number): string | null {
  const text = String(value ?? "").trim();
  if (!text) return null;
  return text.slice(0, maxLength);
}

/** متن الزامی */
export function parseRequiredText(value: unknown, maxLength: number, field: string): ValidationResult<string> {
  const text = String(value ?? "").trim();
  if (!text) return { ok: false, errors: [{ field, message: "این فیلد الزامی است." }] };
  return { ok: true, data: text.slice(0, maxLength) };
}

/** چک‌باکس HTML (فقدان = false) */
export function parseCheckbox(value: unknown): boolean {
  const v = String(value ?? "").toLowerCase();
  return v === "1" || v === "on" || v === "true" || v === "yes";
}

/** شناسه‌ی عددی مثبت — فقط رقمی خالص (نه "1; DROP" یا "12abc") */
export function parseId(value: unknown): number | null {
  const text = normalizeDigits(String(value ?? "")).trim();
  if (!/^\d{1,12}$/.test(text)) return null;
  const n = Number.parseInt(text, 10);
  return Number.isInteger(n) && n > 0 ? n : null;
}

/* ---------- شماره واتساپ ---------- */

/**
 * شماره واتساپ: فقط ارقام، بدون +.
 * خالی مجاز است (CTA به /contact می‌رود).
 */
export function parseWhatsappNumber(value: unknown): ValidationResult<string> {
  const raw = String(value ?? "").trim();
  if (!raw) return { ok: true, data: "" };

  const digits = normalizeDigits(raw).replace(/[\s\-().]/g, "").replace(/^\+/, "");

  if (!/^\d+$/.test(digits)) {
    return { ok: false, errors: [{ field: "whatsapp_number", message: "شماره باید فقط رقم باشد (بدون + و فاصله)." }] };
  }
  if (digits.length < 8 || digits.length > 15) {
    return { ok: false, errors: [{ field: "whatsapp_number", message: "شماره باید بین ۸ تا ۱۵ رقم باشد." }] };
  }
  if (!digits.startsWith("9") && !digits.startsWith("1") && !digits.startsWith("2") && !digits.startsWith("3") && !digits.startsWith("4")) {
    return {
      ok: false,
      errors: [{ field: "whatsapp_number", message: "شماره را با کد کشور و بدون + وارد کنید (مثل 989121234567)." }],
    };
  }
  return { ok: true, data: digits };
}

/* ---------- آدرس سایت ---------- */

/** site_url — باید http(s) معتبر باشد؛ اسلش انتهایی حذف می‌شود */
export function parseSiteUrl(value: unknown): ValidationResult<string> {
  const raw = String(value ?? "").trim();
  if (!raw) return { ok: false, errors: [{ field: "site_url", message: "آدرس سایت الزامی است." }] };

  const withScheme = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  let url: URL;
  try {
    url = new URL(withScheme);
  } catch {
    return { ok: false, errors: [{ field: "site_url", message: "آدرس سایت معتبر نیست." }] };
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    return { ok: false, errors: [{ field: "site_url", message: "آدرس سایت باید با http یا https شروع شود." }] };
  }
  // مسیر فقط با اسلش، بدون query/hash
  const clean = `${url.protocol}//${url.host}${url.pathname.replace(/\/+$/, "")}`;
  return { ok: true, data: clean };
}

/* ---------- مسیر تصویر ---------- */

/**
 * مسیر تصویر: نسبی و داخل /images/products.
 * ورودی ممکن است /images/products/x/01.webp یا images/products/x/01 یا x/01 باشد.
 */
export function parseImagePath(value: unknown): ValidationResult<string> {
  const raw = String(value ?? "").trim();
  if (!raw) return { ok: false, errors: [{ field: "path", message: "مسیر تصویر الزامی است." }] };

  // رسانه‌ی آپلودی گالری (فاز ۶) — مسیر دقیقاً /media/<uuid> است و هیچ
  // نرمال‌سازی مسیرِ تصاویر ریپو نباید رویش اعمال شود.
  if (raw.startsWith("/media/")) {
    const id = raw.slice("/media/".length);
    if (MEDIA_ID_RE.test(id)) return { ok: true, data: `/media/${id.toLowerCase()}` };
    return { ok: false, errors: [{ field: "path", message: "شناسه‌ی رسانه نامعتبر است." }] };
  }

  let path = raw.replace(/\\/g, "/");
  if (!path.startsWith("/")) path = `/${path}`;
  if (!path.startsWith("/images/")) {
    path = path.startsWith("/products/") ? `/images${path}` : `/images/products/${path.replace(/^\/+/, "")}`;
  }

  // مسیر نباید به بیرون پرش کند
  if (path.includes("..") || /[<>"'`\s]/.test(path)) {
    return { ok: false, errors: [{ field: "path", message: "مسیر تصویر نامعتبر است." }] };
  }
  if (!/\.(webp|avif|jpe?g|png)$/i.test(path)) {
    // پسوند مرورگر را از طریق lib/images اضافه می‌کند؛ اینجا فقط پایه را نگه می‌داریم
    if (!/^\/images\/[\p{L}\p{N}\-_/]+$/u.test(path)) {
      return { ok: false, errors: [{ field: "path", message: "مسیر باید داخل /images باشد." }] };
    }
  }
  return { ok: true, data: path.slice(0, 300) };
}

/* ---------- ایمپورت از weight برای نمایش یکسان ---------- */
import { formatWeightFa } from "../weight";
