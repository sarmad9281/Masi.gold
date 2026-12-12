/**
 * اعتبار و راه‌های ارتباطی سازنده — ساخت لینک‌های امن
 * -------------------------------------------------------------------------
 * جمله‌ی فوتر («ساخته شده توسط SARMAD») و سه لینک واتساپ/اینستاگرام/تلگرام
 * فقط از پنل مالک قابل ویرایش‌اند. این ماژول **تنها منبع** ساخت URL است تا
 * قواعد امنیتی در یک جا بمانند و هم فرم ذخیره و هم رندر فوتر از آن استفاده کنند.
 *
 * قاعده‌ی امنیتی قطعی: فقط scheme های `http` و `https` مجازند. هر چیز دیگری
 * (`javascript:`، `data:`، `vbscript:`، `file:` و…) **رد** می‌شود — هم هنگام
 * ذخیره و هم هنگام رندر، تا حتی داده‌ی قدیمیِ آلوده هم به لینک تبدیل نشود.
 */

export type CreditChannel = "whatsapp" | "instagram" | "telegram";

/** پیش‌فرض‌های تأییدشده‌ی کارفرما (همان مقادیر مایگریشن ۰۰۰۹) */
export const CREDIT_DEFAULTS = {
  text: "ساخته شده توسط SARMAD",
  whatsapp: "989167347075",
  instagram: "sarmad_fallahzadeh",
  telegram: "sarmad_fallahzadeh",
} as const;

/** حداکثر طول جمله — هم در فرم و هم در رندر یکسان است */
export const CREDIT_TEXT_MAX = 120;

/**
 * آیا این رشته یک URL مطلق http(s) است؟
 * با `new URL` بررسی می‌شود تا چیزهایی مثل `java\nscript:` هم رد شوند.
 */
export function isSafeHttpUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  // فقط اگر واقعاً با http:// یا https:// شروع شود (حساس به حرف بزرگ/کوچک نیست)
  if (!/^https?:\/\//i.test(trimmed)) return false;
  try {
    const url = new URL(trimmed);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * حذف `@` ابتدایی و فاصله‌های ابتدا/انتها.
 * فاصله‌ی **داخلی** حذف نمی‌شود: «bad handle» نباید بی‌صدا به «badhandle» تبدیل
 * شود و لینک غلط بسازد — با فاصله‌ی داخلی، اعتبارسنجی ردش می‌کند تا کاربر
 * متوجه اشتباهش شود.
 */
export function normalizeHandle(value: string): string {
  return value.trim().replace(/^@+/, "").trim();
}

/**
 * آیا این مقدار برای ذخیره امن است؟
 * - خالی مجاز است (یعنی آن کانال نمایش داده نمی‌شود)
 * - URL مطلق فقط اگر http(s) باشد
 * - handle: فقط حروف/ارقام/نقطه/خط‌تیره/زیرخط (بدون `:` و `/` و فاصله)
 */
export function isSafeCreditValue(channel: CreditChannel, value: string): boolean {
  const v = value.trim();
  if (!v) return true;

  // اگر شبیه URL باشد، باید http(s) باشد — هر scheme دیگری رد
  if (/^[a-z][a-z0-9+.-]*:/i.test(v) || v.startsWith("//")) {
    if (channel === "whatsapp") return false; // واتساپ فقط شماره است
    return isSafeHttpUrl(v);
  }

  if (channel === "whatsapp") {
    return /^\+?\d{8,15}$/.test(v.replace(/[\s\-().]/g, ""));
  }

  const handle = normalizeHandle(v);
  return handle.length > 0 && handle.length <= 60 && /^[A-Za-z0-9._-]+$/.test(handle);
}

/* ============================ ساخت لینک ============================ */

/** ارقام فارسی/عربی → لاتین (کارفرما ممکن است با کیبورد فارسی تایپ کند) */
export function toLatinDigits(value: string): string {
  return value
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660));
}

/**
 * لینک واتساپ — فقط ارقام.
 * `+989167347075` → `https://wa.me/989167347075`
 * اگر چیزی جز رقم نماند، null (کانال مخفی می‌شود).
 *
 * نکته: ابتدا ارقام فارسی/عربی به لاتین تبدیل می‌شوند؛ وگرنه `\D` آن‌ها را
 * حذف نمی‌کند و یک لینک wa.me با کاراکترهای درصدیِ خراب ساخته می‌شد.
 */
export function whatsappHref(raw: string | null | undefined): string | null {
  const digits = toLatinDigits(String(raw ?? "")).replace(/\D/g, "");
  if (digits.length < 8 || digits.length > 15) return null;
  return `https://wa.me/${digits}`;
}

/**
 * لینک اینستاگرام.
 * URL کامل http(s) → همان‌طور که هست (بدون تغییر)
 * handle → `https://www.instagram.com/<handle>`
 */
export function instagramHref(raw: string | null | undefined): string | null {
  const value = String(raw ?? "").trim();
  if (!value) return null;

  if (/^https?:\/\//i.test(value)) {
    return isSafeHttpUrl(value) ? value : null;
  }
  // هر scheme دیگری (javascript:, data:, …) قطعاً رد
  if (/^[a-z][a-z0-9+.-]*:/i.test(value) || value.startsWith("//")) return null;

  const handle = normalizeHandle(value);
  if (!handle || !/^[A-Za-z0-9._]+$/.test(handle)) return null;
  return `https://www.instagram.com/${handle}`;
}

/**
 * لینک تلگرام.
 * URL کامل http(s) → همان‌طور که هست
 * handle یا `@handle` → `https://t.me/<handle>`
 */
export function telegramHref(raw: string | null | undefined): string | null {
  const value = String(raw ?? "").trim();
  if (!value) return null;

  if (/^https?:\/\//i.test(value)) {
    return isSafeHttpUrl(value) ? value : null;
  }
  if (/^[a-z][a-z0-9+.-]*:/i.test(value) || value.startsWith("//")) return null;

  const handle = normalizeHandle(value);
  if (!handle || !/^[A-Za-z0-9_]+$/.test(handle)) return null;
  return `https://t.me/${handle}`;
}

/**
 * مقادیر پیش‌فرض چهار فیلد برای هر جایی که SiteSettings بدون دیتابیس ساخته
 * می‌شود (فالبک خطا، صفحه‌ی ورود). یک منبع، تا پیش‌فرض‌ها از هم جدا نشوند.
 */
export const CREDIT_SETTINGS_FALLBACK = {
  creditText: CREDIT_DEFAULTS.text,
  creditWhatsapp: CREDIT_DEFAULTS.whatsapp,
  creditInstagram: CREDIT_DEFAULTS.instagram,
  creditTelegram: CREDIT_DEFAULTS.telegram,
} as const;

/** لینک هر کانال به‌صورت یکسان — برای رندر برگه */
export function creditHref(channel: CreditChannel, raw: string | null | undefined): string | null {
  switch (channel) {
    case "whatsapp":
      return whatsappHref(raw);
    case "instagram":
      return instagramHref(raw);
    case "telegram":
      return telegramHref(raw);
  }
}

export interface CreditLink {
  channel: CreditChannel;
  label: string;
  href: string;
}

export interface CreditSettingsInput {
  creditText?: string | null;
  creditWhatsapp?: string | null;
  creditInstagram?: string | null;
  creditTelegram?: string | null;
}

/**
 * فهرست لینک‌های قابل نمایش — ترتیب: واتساپ، اینستاگرام، تلگرام.
 * کانال‌های خالی یا ناامن **حذف** می‌شوند (نه لینک جعلی).
 */
export function creditLinks(settings: CreditSettingsInput): CreditLink[] {
  const LABELS: Record<CreditChannel, string> = {
    whatsapp: "واتساپ",
    instagram: "اینستاگرام",
    telegram: "تلگرام",
  };
  const SOURCES: Record<CreditChannel, string | null | undefined> = {
    whatsapp: settings.creditWhatsapp,
    instagram: settings.creditInstagram,
    telegram: settings.creditTelegram,
  };

  const out: CreditLink[] = [];
  for (const channel of ["whatsapp", "instagram", "telegram"] as const) {
    const href = creditHref(channel, SOURCES[channel]);
    if (href) out.push({ channel, label: LABELS[channel], href });
  }
  return out;
}

/** آیا جمله‌ی فوتر باید رندر شود؟ (خالی = مخفی) */
export function creditTextVisible(settings: CreditSettingsInput): boolean {
  const text = (settings.creditText ?? "").trim();
  return text.length > 0;
}
