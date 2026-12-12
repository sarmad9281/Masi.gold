/**
 * تست‌های فاز ۵ — سئو، JSON-LD و دسترس‌پذیری
 * تصمیم‌های فریز شده: بدون قیمت، وزن فقط weight_soot صحیح.
 */

import { describe, expect, it } from "vitest";
import {
  absoluteImageUrl,
  breadcrumbJsonLd,
  faqJsonLd,
  pageGraph,
  productJsonLd,
  serializeJsonLd,
} from "../src/lib/jsonld";
import type { ProductWithImage, SiteSettings } from "../src/lib/types";

const settings: SiteSettings = {
  siteName: "Masi.gold",
  siteUrl: "https://masi.gold",
  whatsappNumber: "989121234567",
  instagram: "masi.gold",
  siteLocked: false,
  creditText: "ساخته شده توسط SARMAD",
  creditWhatsapp: "989167347075",
  creditInstagram: "sarmad_fallahzadeh",
  creditTelegram: "sarmad_fallahzadeh",
};

const product: ProductWithImage = {
  id: 1,
  slug: "plaque-ghalb-1",
  title_fa: "پلاک قلب",
  description: "پلاک قلب با حاشیه ظریف و پرداخت دست‌ساز؛ مناسب استفاده روزمره.",
  category_id: 1,
  category_name: "پلاک",
  category_slug: "plaque",
  weight_soot: 1750,
  purity: "۱۸ عیار",
  dimensions: "۱.۵ × ۱.۲ سانتی‌متر",
  status: "published",
  featured: 1,
  created_at: "2026-01-01T00:00:00.000Z",
  updated_at: "2026-12-01T10:00:00.000Z",
  image_path: "/images/products/plaque-ghalb-1/01",
  image_alt: "پلاک قلب طلا",
};

describe("JSON-LD — سریال‌سازی امن", () => {
  it("خروجی JSON معتبر است", () => {
    const out = serializeJsonLd({ "@type": "Thing", name: "تست" });
    expect(() => JSON.parse(out)).not.toThrow();
  });

  it("`<` را escape می‌کند تا از تگ script بیرون نزند", () => {
    const out = serializeJsonLd({ name: "</script><img src=x onerror=alert(1)>" });
    expect(out).not.toContain("</script>");
    expect(out).toContain("\\u003c");
    // همچنان JSON معتبر و قابل بازیابی است
    expect(JSON.parse(out).name).toBe("</script><img src=x onerror=alert(1)>");
  });

  it("کاراکترهای جداکننده‌ی خط یونیکد را امن می‌کند", () => {
    const out = serializeJsonLd({ x: "a\u2028b\u2029c" });
    expect(out).not.toMatch(/[\u2028\u2029]/);
  });
});

describe("JSON-LD — محصول", () => {
  const ld = productJsonLd(product, settings);

  it("نوع Product با نام و sku درست", () => {
    expect(ld["@type"]).toBe("Product");
    expect(ld.name).toBe("پلاک قلب");
    expect(ld.sku).toBe("plaque-ghalb-1");
  });

  it("هیچ فیلد قیمتی ندارد (تصمیم فریز شده)", () => {
    const json = JSON.stringify(ld).toLowerCase();
    expect(json).not.toContain("price");
    expect(json).not.toContain("offers");
    expect(json).not.toContain("تومان");
    expect(json).not.toContain("ریال");
  });

  it("وزن به‌صورت عدد صحیح سوت است، نه اعشار گرم", () => {
    const weight = ld.weight as Record<string, unknown>;
    expect(weight.value).toBe(1750);
    expect(Number.isInteger(weight.value)).toBe(true);
    expect(JSON.stringify(ld)).not.toMatch(/\d+\.\d+/);
  });

  it("وزن با متن فارسی استاندارد گزارش می‌شود", () => {
    const weight = ld.weight as Record<string, unknown>;
    expect(weight.unitText).toBe("۱ گرم و ۷۵۰ سوت");
  });

  it("گرم و سوت جداگانه هم آمده‌اند", () => {
    const weight = ld.weight as { additionalProperty: { name: string; value: number }[] };
    const grams = weight.additionalProperty.find((p) => p.name === "گرم");
    const soot = weight.additionalProperty.find((p) => p.name === "سوت");
    expect(grams?.value).toBe(1);
    expect(soot?.value).toBe(750);
  });

  it("وزن درست برای حالت‌های مرزی", () => {
    for (const [soot, expected] of [
      [2000, "۲ گرم"],
      [750, "۷۵۰ سوت"],
      [6950, "۶ گرم و ۹۵۰ سوت"],
    ] as const) {
      const p = { ...product, weight_soot: soot };
      const w = productJsonLd(p, settings).weight as Record<string, unknown>;
      expect(w.unitText).toBe(expected);
      expect(w.value).toBe(soot);
    }
  });

  it("تاریخ به‌روزرسانی اعشاری تولید نمی‌کند", () => {
    const json = JSON.stringify(ld);
    // هیچ عدد اعشاری مجاز نیست (وزن/ابعاد عددی نیستند)
    expect(json.match(/\d+\.\d+/)).toBeNull();
  });

  it("بدون تصویر هم کار می‌کند", () => {
    const p = { ...product, image_path: null };
    const out = productJsonLd(p, settings);
    expect(out.image).toBeUndefined();
    expect(out.name).toBe("پلاک قلب");
  });
});

describe("JSON-LD — نمودار کامل صفحه", () => {
  it("Organization و WebSite در همه‌ی صفحات هستند", () => {
    const graph = pageGraph(settings, []) as { "@graph": { "@type": string }[] };
    const types = graph["@graph"].map((n) => n["@type"]);
    expect(types).toContain("Organization");
    expect(types).toContain("WebSite");
  });

  it("شماره تماس فقط وقتی تنظیم شده باشد درج می‌شود", () => {
    const withNum = pageGraph(settings, []) as { "@graph": { "@type": string; contactPoint?: unknown }[] };
    const org = withNum["@graph"].find((n) => n["@type"] === "Organization");
    expect(org?.contactPoint).toBeDefined();

    const noNum = pageGraph({ ...settings, whatsappNumber: "" }, []) as {
      "@graph": { "@type": string; contactPoint?: unknown }[];
    };
    const org2 = noNum["@graph"].find((n) => n["@type"] === "Organization");
    expect(org2?.contactPoint).toBeUndefined();
  });

  it("BreadcrumbList موقعیت‌ها را از ۱ شماره‌گذاری می‌کند", () => {
    const bc = breadcrumbJsonLd(settings, [
      { name: "خانه", path: "/" },
      { name: "فروشگاه", path: "/shop" },
    ]) as { itemListElement: { position: number; item: string }[] };
    expect(bc.itemListElement[0]?.position).toBe(1);
    expect(bc.itemListElement[1]?.position).toBe(2);
    expect(bc.itemListElement[1]?.item).toBe("https://masi.gold/shop");
  });

  it("FAQPage همه‌ی پرسش‌ها را با پاسخ می‌آورد", () => {
    const faq = faqJsonLd([
      { q: "س۱", a: "پ۱" },
      { q: "س۲", a: "پ۲" },
    ]) as { mainEntity: { name: string; acceptedAnswer: { text: string } }[] };
    expect(faq.mainEntity).toHaveLength(2);
    expect(faq.mainEntity[1]?.acceptedAnswer.text).toBe("پ۲");
  });
});

describe("تصویر مطلق برای OG", () => {
  it("مسیر داخلی را با دامنه مطلق می‌کند", () => {
    expect(absoluteImageUrl(settings, "/images/products/x/01")).toBe(
      "https://masi.gold/images/products/x/01-800.webp",
    );
  });

  it("مسیر خالی → null", () => {
    expect(absoluteImageUrl(settings, null)).toBeNull();
    expect(absoluteImageUrl(settings, "")).toBeNull();
  });
});

describe("گاردهای محتوایی فاز ۵", () => {
  it("صفحه‌ی نهایی هیچ فیلد price در JSON-LD ندارد", () => {
    const full = pageGraph(settings, [productJsonLd(product, settings)]);
    expect(JSON.stringify(full).toLowerCase()).not.toContain("price");
  });

  it("وزن فقط از weight_soot می‌آید (نه گرم اعشاری)", () => {
    const full = serializeJsonLd(pageGraph(settings, [productJsonLd(product, settings)]));
    expect(full).toContain("1750");
    expect(full).not.toContain("1.75");
  });
});
