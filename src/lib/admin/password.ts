/**
 * هش رمز با Web Crypto — PBKDF2-SHA256
 * -------------------------------------------------------------------------
 * رمز هرگز به‌صورت متن ساده ذخیره نمی‌شود. قالب ذخیره‌شده:
 *
 *   pbkdf2$sha256$<iterations>$<saltB64>$<hashB64>
 *
 * نمک ۱۶ بایت تصادفی و هش ۳۲ بایت است. تعداد تکرارها داخل خود رشته ذخیره
 * می‌شود تا ارتقای بعدی الگوریتم، رمزهای قدیمی را نامعتبر نکند
 * (`needsRehash` برای مهاجرت نرم اضافه شده).
 *
 * ۱۰۰٬۰۰۰ تکرار ≈ ۲۰ms روی Workers — زیر سقف CPU و در برابر حملات
 * دیکشنری به‌طور محسوسی کندتر از یک هش ساده است.
 */

const ITERATIONS = 100_000;
const SALT_BYTES = 16;
const HASH_BITS = 256;
const ENC = new TextEncoder();

function b64(bytes: Uint8Array): string {
  let s = "";
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i] as number);
  return btoa(s);
}

function unb64(text: string): Uint8Array {
  const bin = atob(text);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/** مقایسه‌ی زمان‌ثابت — جلوگیری از حملات timing */
export function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function derive(password: string, salt: Uint8Array, iterations: number): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey("raw", ENC.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: salt as BufferSource, iterations, hash: "SHA-256" },
    key,
    HASH_BITS,
  );
  return new Uint8Array(bits);
}

/** ساخت هش قابل ذخیره برای رمز جدید */
export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(SALT_BYTES));
  const hash = await derive(password, salt, ITERATIONS);
  return `pbkdf2$sha256$${ITERATIONS}$${b64(salt)}$${b64(hash)}`;
}

/** بررسی رمز در برابر هش ذخیره‌شده */
export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  // هش خالی/placeholder هرگز تطبیق نمی‌یابد (کاربر هنوز راه‌اندازی نشده)
  if (!stored || !stored.startsWith("pbkdf2$sha256$")) return false;

  const parts = stored.split("$");
  if (parts.length !== 5) return false;

  const iterations = Number.parseInt(parts[2] as string, 10);
  if (!Number.isFinite(iterations) || iterations < 1000 || iterations > 1_000_000) return false;

  let salt: Uint8Array;
  let expected: string;
  try {
    salt = unb64(parts[3] as string);
    expected = parts[4] as string;
  } catch {
    return false;
  }

  const actual = b64(await derive(password, salt, iterations));
  return timingSafeEqual(actual, expected);
}

/** آیا هش با تنظیمات فعلی ساخته شده؟ (برای ارتقای نرم) */
export function needsRehash(stored: string): boolean {
  if (!stored.startsWith("pbkdf2$sha256$")) return true;
  const iterations = Number.parseInt(stored.split("$")[2] ?? "0", 10);
  return iterations < ITERATIONS;
}

/** آیا این حساب هنوز راه‌اندازی نشده؟ (هش placeholder) */
export function isUninitialised(stored: string | null): boolean {
  return !stored || stored === "!" || !stored.startsWith("pbkdf2$sha256$");
}

/** اعتبارسنجی قدرت رمز — سمت سرور، همان‌طور که در فرم هم نشان داده می‌شود */
export function validatePasswordStrength(password: string): { ok: boolean; error?: string } {
  if (typeof password !== "string" || password.length < 10) {
    return { ok: false, error: "رمز باید حداقل ۱۰ کاراکتر باشد." };
  }
  if (password.length > 200) {
    return { ok: false, error: "رمز بیش از حد بلند است." };
  }
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    return { ok: false, error: "رمز باید هم حرف و هم رقم داشته باشد." };
  }
  return { ok: true };
}
