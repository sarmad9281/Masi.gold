/**
 * JSON-LD ساختاریافته — بدون هیچ فیلد قیمتی (تصمیم فریز شده)
 * -------------------------------------------------------------------------
 * نکته‌ی مهم امنیتی/فنی: محتوای JSON-LD نباید HTML-escape شود، وگرنه
 * کرالر آن را JSON معتبر نمی‌بیند. درج با `raw()` انجام می‌شود، ولی
 * `<` به `\u003c` تبدیل می‌شود تا `</script>` تزریقی در متن محصول
 * نتواند از تگ بیرون بزند (XSS).
 */

import type { ProductWithImage, SiteSettings } from "./types";
import { formatWeightFa } from "./weight";
import { buildOgImage, buildResponsiveImage } from "./images";

type JsonLd = Record<string, unknown>;

/** سریال‌سازی امن برای درج داخل <script type="application/ld+json"> */
export function serializeJsonLd(data: JsonLd): string {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

/**
 * آدرس مطلق تصویر محصول (برای OG و JSON-LD).
 * `dimensions` اختیاری است — برای مسیرهای `/media/<uuid>` (آپلود گالری) needed نیست،
 * چون absoluteImageUrl فقط `src` را می‌خواهد و buildResponsiveImage برای آن مسیرها
 * دقیقاً همان path را برمی‌گرداند.
 */
export function absoluteImageUrl(settings: SiteSettings, path: string | null | undefined): string | null {
  if (!path) return null;
  const img = buildResponsiveImage(path, "");
  if (!img) return null;
  if (/^https?:\/\//.test(img.src)) return img.src;
  return `${settings.siteUrl}${img.src}`;
}

/**
 * آدرس مطلق تصویر اجتماع (og:image) — **همیشه JPG**.
 *
 * فرقش با `absoluteImageUrl` فقط در فرمت است: آن یکی webp می‌دهد (برای
 * JSON-LD که گوگل می‌فهمد)، این یکی jpg (برای خزنده‌ی واتساپ که نمی‌فهمد).
 */
export function absoluteOgImageUrl(
  settings: SiteSettings,
  path: string | null | undefined,
): string | null {
  if (!path) return null;
  const img = buildOgImage(path);
  if (!img) return null;
  if (/^https?:\/\//.test(img.src)) return img.src;
  return `${settings.siteUrl}${img.src}`;
}

/** ابعاد og:image برای برچسب‌های og:image:width/height */
export function ogImageDimensions(
  path: string | null | undefined,
): { width: number; height: number } | null {
  if (!path) return null;
  const img = buildOgImage(path);
  return img ? { width: img.width, height: img.height } : null;
}

/**
 * Organization + WebSite — در همه‌ی صفحات درج می‌شود.
 * آدرس و تلفن فقط اگر واقعاً تنظیم شده باشند (شماره واتساپ) افزوده می‌شوند.
 */
export function organizationJsonLd(settings: SiteSettings): JsonLd {
  const org: JsonLd = {
    "@type": "Organization",
    "@id": `${settings.siteUrl}/#organization`,
    name: settings.siteName,
    url: settings.siteUrl,
    logo: `${settings.siteUrl}/favicon.svg`,
  };
  if (/^\d{8,15}$/.test(settings.whatsappNumber)) {
    org.contactPoint = {
      "@type": "ContactPoint",
      contactType: "sales",
      telephone: `+${settings.whatsappNumber}`,
      availableLanguage: ["fa"],
    };
  }
  if (settings.instagram) {
    org.sameAs = [`https://instagram.com/${settings.instagram}`];
  }
  return org;
}

export function websiteJsonLd(settings: SiteSettings): JsonLd {
  return {
    "@type": "WebSite",
    "@id": `${settings.siteUrl}/#website`,
    name: settings.siteName,
    url: settings.siteUrl,
    inLanguage: "fa-IR",
    publisher: { "@id": `${settings.siteUrl}/#organization` },
  };
}

/** BreadcrumbList — مسیر صفحه در ساختار سایت */
export function breadcrumbJsonLd(
  settings: SiteSettings,
  crumbs: { name: string; path: string }[],
): JsonLd {
  return {
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.name,
      item: `${settings.siteUrl}${crumb.path}`,
    })),
  };
}

/**
 * Product — طبق اسپک: «بدون قیمت — فقط نام، تصویر، وزن».
 * وزن به‌صورت متن فارسی («۱ گرم و ۷۵۰ سوت») + مقدار گرمی صحیح گزارش می‌شود؛
 * هیچ مقدار اعشاری حاصل از تقسیم ذخیره نمی‌شود.
 */
export function productJsonLd(
  product: ProductWithImage,
  settings: SiteSettings,
  extras: { categorySlug?: string | null; images?: string[] } = {},
): JsonLd {
  const { grams, soot } = splitSootSafe(product.weight_soot);
  const data: JsonLd = {
    "@type": "Product",
    "@id": `${settings.siteUrl}/products/${product.slug}#product`,
    name: product.title_fa,
    sku: product.slug,
    url: `${settings.siteUrl}/products/${product.slug}`,
    inLanguage: "fa-IR",
    brand: { "@type": "Brand", name: settings.siteName },
  };

  if (product.description) data.description = product.description;
  if (product.category_name) data.category = product.category_name;
  if (product.purity) data.material = `طلای ${product.purity}`;

  const image = absoluteImageUrl(settings, product.image_path);
  if (image) data.image = [image];

  // وزن: متن فارسی + QuantitativeValue با عدد صحیح (بدون float)
  const additional: JsonLd[] = [];
  if (grams > 0) additional.push({ "@type": "PropertyValue", name: "گرم", value: grams });
  if (soot > 0) additional.push({ "@type": "PropertyValue", name: "سوت", value: soot });

  const weight: JsonLd = {
    "@type": "QuantitativeValue",
    value: product.weight_soot,
    unitText: formatWeightFa(product.weight_soot),
    description: `${formatWeightFa(product.weight_soot)} — ۱ گرم = ۱۰۰۰ سوت`,
  };
  if (additional.length) weight.additionalProperty = additional;
  data.weight = weight;

  if (product.dimensions) data.size = product.dimensions;

  // بدون offers/priceRange — عمداً. قیمت فقط از طریق واتساپ اعلام می‌شود.
  if (extras.categorySlug) {
    data.isPartOf = {
      "@type": "CollectionPage",
      "@id": `${settings.siteUrl}/collections/${extras.categorySlug}#collection`,
      name: product.category_name ?? extras.categorySlug,
    };
  }
  return data;
}

/** تجزیه‌ی امن وزن — بدون پرتاب استثنا */
function splitSootSafe(weightSoot: number): { grams: number; soot: number } {
  const total = Number.isInteger(weightSoot) && weightSoot >= 0 ? weightSoot : 0;
  return { grams: Math.floor(total / 1000), soot: total % 1000 };
}

/** بسته‌ی کامل JSON-LD یک صفحه */
export function pageGraph(settings: SiteSettings, nodes: JsonLd[]): JsonLd {
  return { "@context": "https://schema.org", "@graph": [organizationJsonLd(settings), websiteJsonLd(settings), ...nodes] };
}

/** FAQPage — پرسش‌های متداول (rich result در گوگل) */
export function faqJsonLd(faqs: { q: string; a: string }[]): JsonLd {
  return {
    "@type": "FAQPage",
    mainEntity: faqs.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };
}

/** صفحه‌ی عمومی (بدون داده‌ی خاص) */
export function simpleGraph(settings: SiteSettings, crumbs: { name: string; path: string }[]): JsonLd {
  return pageGraph(settings, [breadcrumbJsonLd(settings, crumbs)]);
}
