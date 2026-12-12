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

export function buildResponsiveImage(path: string | null | undefined, altFallback: string, opts: { sizes?: string } = {}): ResponsiveImage | null {
  if (!path) return null;
  const trimmed = path.trim();
  if (!trimmed) return null;

  const sizes = opts.sizes ?? "(max-width: 640px) 50vw, (max-width: 1080px) 33vw, 25vw";

  if (!isOptimizedBase(trimmed)) {
    const ext = /\.(avif|jpe?g|png|svg)$/i.exec(trimmed)?.[0] ?? ".webp";
    return {
      src: trimmed,
      srcset: `${trimmed} 800w`,
      sizes,
      width: 800,
      height: 848,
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
export function buildProductHeroImage(path: string | null | undefined, opts: { sizes?: string } = {}): ResponsiveImage | null {
  return buildResponsiveImage(path, "", { sizes: opts.sizes ?? "(max-width: 959px) 100vw, 46vw" });
}
