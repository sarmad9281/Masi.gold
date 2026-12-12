/**
 * تست‌های فاز ۵ — سئو، JSON-LD و دسترس‌پذیری
 * تصمیم‌های فریز شده: بدون قیمت، وزن فقط weight_soot صحیح.
 */

import { describe, expect, it } from "vitest";
import {
  absoluteImageUrl,
  absoluteOgImageUrl,
  ogImageDimensions,
  breadcrumbJsonLd,
  faqJsonLd,
  pageGraph,
  productJsonLd,
  serializeJsonLd,
} from "../src/lib/jsonld";
import { buildOgImage } from "../src/lib/images";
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

/* ==================================================================
 * فاز ۸ — پیش‌نمایش لینک در واتساپ / شبکه‌های اجتماعی
 * ================================================================== */

describe("فاز ۸ — og:image همیشه JPG (خزنده‌ی واتساپ webp را نمی‌خواند)", () => {
  const live = () => ({ ...settings, siteUrl: "https://Masi.webstudio1.workers.dev" });

  it("مسیر محصول به نسخه‌ی jpg ۱۲۰۰px تبدیل می‌شود", () => {
    expect(buildOgImage("/images/products/plaque-ghalb-1/01")).toMatchObject({
      src: "/images/products/plaque-ghalb-1/01-1200.jpg",
      width: 1200,
      height: 1200,
    });
  });

  it("پسوند فایل og هرگز webp نیست", () => {
    const img = buildOgImage("/images/products/plaque-mah/01");
    expect(img?.src).toMatch(/\.jpg$/);
    expect(img?.src).not.toContain(".webp");
  });

  it("مسیر غیر از پایپ‌لاین (media) دست‌نخورده برمی‌گردد", () => {
    // آپلودهای گالری نسخه‌ی jpg ندارند؛ نباید مسیر را خراب کنیم.
    const img = buildOgImage("/media/abc-123");
    expect(img?.src).toBe("/media/abc-123");
  });

  it("ورودی خالی → null", () => {
    expect(buildOgImage(null)).toBeNull();
    expect(buildOgImage("")).toBeNull();
    expect(buildOgImage("   ")).toBeNull();
  });

  it("absoluteOgImageUrl دامنه‌ی workers.dev و پسوند jpg می‌دهد", () => {
    const url = absoluteOgImageUrl(live(), "/images/products/plaque-khat/01");
    expect(url).toBe(
      "https://Masi.webstudio1.workers.dev/images/products/plaque-khat/01-1200.jpg",
    );
    expect(url).toMatch(/\.jpg$/);
    // دامنه‌ی بدون DNS نباید هیچ جای og:image بماند
    expect(url).not.toContain("masi.gold");
  });

  it("absoluteOgImageUrl آدرس مطلق http را دست نمی‌زند", () => {
    expect(absoluteOgImageUrl(live(), "https://cdn.example.com/a.webp")).toBe(
      "https://cdn.example.com/a.webp",
    );
  });

  it("ابعاد og از مسیر محصول استخراج می‌شود", () => {
    expect(ogImageDimensions("/images/products/plaque-mah/01")).toEqual({
      width: 1200,
      height: 1200,
    });
    expect(ogImageDimensions(null)).toBeNull();
  });

  it("absoluteImageUrl (JSON-LD) همچنان webp می‌دهد — گوگل آن را می‌فهمد", () => {
    const url = absoluteImageUrl(live(), "/images/products/plaque-khat/01");
    expect(url).toContain("-800.webp");
    // انتخاب آگاهانه: فایل سبک‌تر برای داده‌ی ساختاریافته
    expect(url).not.toContain(".jpg");
  });
});

describe("فاز ۸ — فایل‌های og:image روی دیسک", () => {
  const { readFileSync, readdirSync, existsSync } = require("node:fs") as typeof import("node:fs");
  const { join } = require("node:path") as typeof import("node:path");
  const ROOT = join(__dirname, "..");
  const PRODUCTS = join(ROOT, "public", "images", "products");

  it("کارت پیش‌فرض og-default.jpg وجود دارد و JPG واقعی است", () => {
    const p = join(ROOT, "public", "images", "og-default.jpg");
    expect(existsSync(p), "og-default.jpg نیست").toBe(true);
    // امضای JPEG: FF D8 FF
    const sig = readFileSync(p).subarray(0, 3).toString("hex");
    expect(sig).toBe("ffd8ff");
  });

  it("برای هر 01-1200.webp یک 01-1200.jpg هم هست", () => {
    const slugs = readdirSync(PRODUCTS, { withFileTypes: true })
      .filter((e) => e.isDirectory())
      .map((e) => e.name);

    const missing: string[] = [];
    let checked = 0;
    for (const slug of slugs) {
      const dir = join(PRODUCTS, slug);
      const webps = readdirSync(dir).filter((f) => /^\d{2}-1200\.webp$/i.test(f));
      for (const w of webps) {
        checked++;
        const jpg = w.replace(/\.webp$/i, ".jpg");
        if (!existsSync(join(dir, jpg))) missing.push(`${slug}/${jpg}`);
      }
    }

    expect(checked, "هیچ 1200.webp پیدا نشد — تست بی‌معنی است").toBeGreaterThan(0);
    expect(missing, `og:image jpg ندارد: ${missing.join(", ")}`).toEqual([]);
  });

  it("هر jpg با امضای معتبر JPEG شروع می‌شود (نه webp با پسوند jpg)", () => {
    const slugs = readdirSync(PRODUCTS, { withFileTypes: true })
      .filter((e) => e.isDirectory())
      .map((e) => e.name);
    const bad: string[] = [];
    for (const slug of slugs) {
      const dir = join(PRODUCTS, slug);
      for (const f of readdirSync(dir).filter((f) => /^\d{2}-1200\.jpg$/i.test(f))) {
        const sig = readFileSync(join(dir, f)).subarray(0, 3).toString("hex");
        if (sig !== "ffd8ff") bad.push(`${slug}/${f} (${sig})`);
      }
    }
    expect(bad, `فایل با پسوند jpg ولی محتوای غیر‌JPEG: ${bad.join(", ")}`).toEqual([]);
  });
});

describe("فاز ۸ — دامنه‌ی سایت workers.dev", () => {
  const { readFileSync } = require("node:fs") as typeof import("node:fs");
  const { join } = require("node:path") as typeof import("node:path");
  const ROOT = join(__dirname, "..");
  const LIVE_URL = "https://Masi.webstudio1.workers.dev";

  it("مایگریشن 0010 مقدار site_url را عوض می‌کند", () => {
    const sql = readFileSync(join(ROOT, "migrations", "0010_site_url_workers_dev.sql"), "utf8");
    expect(sql).toContain(LIVE_URL);
    expect(sql).toContain("site_url");
    // idempotent
    expect(sql).toContain("UPDATE settings");
    expect(sql).toContain("INSERT OR IGNORE");
    // مقدار تمیز: بدون اسلش انتها
    expect(sql).not.toMatch(new RegExp(LIVE_URL.replace(/[.]/g, "\\.") + "/"));
  });

  it("مایگریشن هیچ کلید دیگری را دست نمی‌زند", () => {
    const sql = readFileSync(join(ROOT, "migrations", "0010_site_url_workers_dev.sql"), "utf8");
    // فقط site_url مجاز است
    const keys = [...sql.matchAll(/key\s*=\s*'([a-z_]+)'|VALUES \('([a-z_]+)'/gi)].map(
      (m) => m[1] ?? m[2],
    );
    for (const k of keys) expect(k, `کلید غیرمجاز در مایگریشن: ${k}`).toBe("site_url");
  });

  it("فالبک getSettings به workers.dev اشاره می‌کند", () => {
    const src = readFileSync(join(ROOT, "src", "db", "index.ts"), "utf8");
    expect(src).toContain(LIVE_URL);
    // دامنه‌ی بدون DNS نباید فالبک باشد
    expect(src).not.toContain('"https://masi.gold"');
  });

  it("FALLBACK_SETTINGS در index.ts هم workers.dev است", () => {
    const src = readFileSync(join(ROOT, "src", "index.ts"), "utf8");
    expect(src).toContain(`siteUrl: "${LIVE_URL}"`);
    expect(src).not.toContain('siteUrl: "https://masi.gold"');
  });

  it("فالبک whatsapp normalizeSiteUrl هم به‌روز است", () => {
    const src = readFileSync(join(ROOT, "src", "lib", "whatsapp.ts"), "utf8");
    expect(src).toContain(LIVE_URL);
    expect(src).not.toContain('return "https://masi.gold"');
  });

  it("wrangler.toml هم همان آدرس را دارد", () => {
    const toml = readFileSync(join(ROOT, "wrangler.toml"), "utf8");
    expect(toml).toContain(`SITE_URL = "${LIVE_URL}"`);
    expect(toml).not.toContain('SITE_URL = "https://masi.gold"');
  });

  it("آدرس سایت بدون اسلش انتهاست", () => {
    expect(LIVE_URL.endsWith("/")).toBe(false);
  });
});
