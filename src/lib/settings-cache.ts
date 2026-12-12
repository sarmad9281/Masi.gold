/**
 * کش تنظیمات — با ابطال فوری پس از هر UPDATE
 * -------------------------------------------------------------------------
 * در فاز ۳ کش کهنه مشکل‌ساز شد: تغییر شماره واتساپ باید **بلافاصله** در پیام
 * سبد اثر کند. چون Workers ایزوله‌های متعدد دارد، ابطال فقط در حافظه‌ی
 * ایزوله‌ی فعلی کافی نیست؛ برای همین:
 *
 *   ۱) یک ردیف `settings_updated_at` (epoch ms) در جدول settings نگه داشته
 *      می‌شود. هر بار خواندن از کش، ابتدا همین ردیف (یک کوئری بسیار ارزان)
 *      خوانده می‌شود؛ اگر بزرگ‌تر از نسخه‌ی کش باشد، کش دور ریخته می‌شود.
 *   ۲) پس از هر write، `bumpSettingsVersion()` هم ردیف نسخه را جلو می‌برد و
 *      هم کش محلی را پاک می‌کند.
 *
 * نتیجه: ایزوله‌های دیگر حداکثر یک کوئری تأخیر دارند، نه یک TTL کامل.
 */

import type { Env, SiteSettings } from "./types";
import { getSettings } from "../db";

const TTL_MS = 30_000;

interface CacheEntry {
  settings: SiteSettings;
  version: number;
  at: number;
}

let cache: CacheEntry | null = null;

/** خواندن نسخه‌ی فعلی تنظیمات از دیتابیس (سبک) */
async function readVersion(env: Env): Promise<number> {
  try {
    const row = await env.DB.prepare("SELECT value FROM settings WHERE key = 'settings_updated_at'")
      .first<{ value: string | null }>();
    return Number.parseInt(row?.value ?? "0", 10) || 0;
  } catch {
    return 0;
  }
}

/**
 * تنظیمات با کش.
 * `fresh: true` کش را دور می‌زند (برای پیش‌نمایش پنل بعد از ذخیره).
 */
export async function getSettingsCached(env: Env, opts: { fresh?: boolean } = {}): Promise<SiteSettings> {
  const now = Date.now();

  if (!opts.fresh && cache && now - cache.at < TTL_MS) {
    // حتی وقتی کش جوان است، نسخه را چک می‌کنیم تا تغییر ایزوله‌ی دیگر فوری دیده شود
    const version = await readVersion(env);
    if (version === cache.version) return cache.settings;
  }

  const [settings, version] = await Promise.all([getSettings(env.DB), readVersion(env)]);
  cache = { settings, version, at: now };
  return settings;
}

/**
 * ابطال کش + جلو بردن نسخه.
 * **بعد از هر UPDATE روی settings باید صدا زده شود.**
 */
export async function bumpSettingsVersion(env: Env): Promise<void> {
  cache = null;
  const now = Date.now();
  await env.DB.prepare(
    `INSERT INTO settings (key, value) VALUES ('settings_updated_at', ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
  )
    .bind(String(now))
    .run();
}

/** فقط برای تست‌ها */
export function resetSettingsCache(): void {
  cache = null;
}
