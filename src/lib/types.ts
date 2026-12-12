/** تایپ‌های دامنه‌ای Masi.gold — منطبق با docs/02-database-schema.md */

export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  SITE_URL?: string;
  WHATSAPP_NUMBER?: string;
  /** راز امضای کوکی سشن — در production با `wrangler secret put SESSION_SECRET` */
  SESSION_SECRET?: string;
  /** متادیتای نسخه‌ی دیپلوی (Cloudflare Workers Builds) */
  CF_VERSION_METADATA?: { id?: string; tag?: string; timestamp?: string };
}

export interface Category {
  id: number;
  slug: string;
  name_fa: string;
  description: string | null;
  sort: number;
}

/**
 * محصول — توجه: هیچ فیلد قیمت/اجرت/نرخ وجود ندارد (تصمیم قطعی فریز شده).
 * وزن فقط weight_soot (عدد صحیح) است؛ هرگز float.
 */
export interface Product {
  id: number;
  slug: string;
  title_fa: string;
  description: string | null;
  category_id: number | null;
  weight_soot: number;
  purity: string | null;
  dimensions: string | null;
  status: "draft" | "published";
  featured: 0 | 1;
  created_at: string;
  updated_at: string;
}

export interface ProductWithImage extends Product {
  image_path: string | null;
  image_alt: string | null;
  image_width?: number | null;
  image_height?: number | null;
  category_slug: string | null;
  category_name: string | null;
}

export interface ProductImage {
  id: number;
  product_id: number;
  path: string;
  alt_fa: string | null;
  sort: number;
  /** ابعاد اصلی تصویر — از هدر فایل در آپلود گالری (فاز ۶) */
  width?: number | null;
  height?: number | null;
}

export interface Setting {
  key: string;
  value: string | null;
}

/** تنظیمات کش‌شده در request */
export interface SiteSettings {
  siteName: string;
  siteUrl: string;
  /** فقط ارقام — بدون + و فاصله. خالی = تنظیم نشده (CTA به /contact می‌رود) */
  whatsappNumber: string;
  instagram: string;
  /** قفل سایت (حالت تعمیرات) — فقط مالک می‌تواند تغییر دهد */
  siteLocked: boolean;
  /* ---- اعتبار سازنده (فاز ۷) — فقط از پنل مالک /owner/credit ویرایش می‌شود ---- */
  /** جمله‌ی فوتر؛ خالی = دکمه رندر نمی‌شود */
  creditText: string;
  /** فقط ارقام — برای wa.me */
  creditWhatsapp: string;
  /** handle یا URL کامل http(s) */
  creditInstagram: string;
  /** handle یا URL کامل http(s) */
  creditTelegram: string;
}
