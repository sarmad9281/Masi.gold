/**
 * تصاویر محصول — تولید srcset از مسیر پایه
 * product_images.path مثل `/images/products/plaque-ghalb-1/01` ذخیره می‌شود
 * و اسکریپت بهینه‌سازی سه سایز می‌سازد: -400، -800، -1200 (WebP)
 */

export const IMAGE_WIDTHS = [400, 800, 1200] as const;

export interface ResponsiveImage {
  src: string;
  srcset: string;
  /** سایز پیش‌فرض `sizes` — در کامپوننت‌ها قابل override */
  sizes: string;
  width: number;
  height: number;
}

/** آیا مسیر یک مسیر محصول بهینه‌شده است (پایه، بدون عدد سایز)؟ */
function isOptimizedBase(path: string): boolean {
  return path.startsWith("/images/products/") && !/-\d+\.(webp|avif|jpe?g|png)$/i.test(path);
}

export function buildResponsiveImage(
  path: string | null | undefined,
  altFallback: string,
  opts: { sizes?: string; width?: number | null; height?: number | null } = {},
): ResponsiveImage | null {
  if (!path) return null;
  const trimmed = path.trim();
  if (!trimmed) return null;

  const sizes = opts.sizes ?? "(max-width: 640px) 50vw, (max-width: 1080px) 33vw, 25vw";

  if (!isOptimizedBase(trimmed)) {
    // مسیرهای غیر از پایپ‌لاین بهینه‌سازی — مثل /media/<uuid> — فقط یک فایل دارند
    // و ابعاد واقعی‌شان از هدر فایل خوانده شده (فاز ۶). پیش‌فرض ۸۰۰×۸۴۸ برای
    // مسیرهای قدیمیِ ریپو مانده است تا چیدمان صفحه عوض نشود.
    const w = opts.width && opts.width > 0 ? opts.width : 800;
    const h = opts.height && opts.height > 0 ? opts.height : 848;
    return {
      src: trimmed,
      srcset: `${trimmed} ${w}w`,
      sizes,
      width: w,
      height: h,
    };
  }

  const base = trimmed.replace(/\/(01)?$/, "/01");
  const srcset = IMAGE_WIDTHS.map((w) => `${base}-${w}.webp ${w}w`).join(", ");
  return {
    src: `${base}-800.webp`,
    srcset,
    sizes,
    width: 800,
    height: 848,
  };
}

/** تصویر بزرگ صفحه محصول (نسبت ۱:۱) */
export function buildProductHeroImage(
  path: string | null | undefined,
  opts: { sizes?: string; width?: number | null; height?: number | null } = {},
): ResponsiveImage | null {
  return buildResponsiveImage(path, "", {
    sizes: opts.sizes ?? "(max-width: 959px) 100vw, 46vw",
    width: opts.width ?? null,
    height: opts.height ?? null,
  });
}

/**
 * نسخه‌ی JPG تصویر محصول برای `og:image`.
 *
 * چرا جدا: خزنده‌ی واتساپ (و بخشی از کلاینت‌های تلگرام/اینستاگرام) WebP را
 * برای پیش‌نمایش نمی‌خوانند و لینک بدون عکس نمایش داده می‌شود. استاندارد
 * مطمئن JPG است. اسکریپت `scripts/optimize-images.mjs` برای هر تصویر محصول
 * یک فایل `{nn}-1200.jpg` کنار webpها می‌سازد.
 *
 * برای مسیرهای غیر از پایپ‌لاین (مثل `/media/<uuid>` آپلود گالری) نسخه‌ی jpg
 * وجود ندارد؛ در آن حالت همان مسیر اصلی برمی‌گردد تا og:image خالی نماند.
 */
export function buildOgImage(
  path: string | null | undefined,
  opts: { width?: number | null; height?: number | null } = {},
): ResponsiveImage | null {
  if (!path) return null;
  const trimmed = path.trim();
  if (!trimmed) return null;

  if (!isOptimizedBase(trimmed)) {
    return buildResponsiveImage(trimmed, "", { sizes: "1200px", width: opts.width, height: opts.height });
  }

  const base = trimmed.replace(/\/(01)?$/, "/01");
  // نسخه‌ی og همیشه ۱۲۰۰px است — ابعاد مربع ۱۲۰۰×۱۲۰۰ برای تصاویر محصول.
  // اگر تصویر در آینده نسبت دیگری داشت، از خود فایل خوانده می‌شود (تست fs).
  const w = opts.width && opts.width > 0 ? opts.width : 1200;
  const h = opts.height && opts.height > 0 ? opts.height : 1200;
  return {
    src: `${base}-1200.jpg`,
    srcset: `${base}-1200.jpg ${w}w`,
    sizes: "1200px",
    width: w,
    height: h,
  };
}
