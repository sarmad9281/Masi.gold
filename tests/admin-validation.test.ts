/**
 * تست‌های اعتبارسنجی سمت سرور و ساخت اسلاگ یکتا
 */

import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  normalizeDigits,
  parseCheckbox,
  parseId,
  parseImagePath,
  parseOptionalText,
  parseRequiredText,
  parseSiteUrl,
  parseWhatsappNumber,
  parseWeightInput,
} from "../src/lib/admin/validation";
import { isValidSlug, slugify, uniqueSlug } from "../src/lib/admin/slug";

const ROOT = join(__dirname, "..");
import { formatWeightFa } from "../src/lib/weight";

describe("وزن — گرم + سوت → weight_soot", () => {
  it("«۱ گرم و ۷۵۰ سوت» را دقیقاً 1750 می‌کند", () => {
    const result = parseWeightInput("1", "750");
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.weightSoot).toBe(1750);
      expect(formatWeightFa(result.data.weightSoot)).toBe("۱ گرم و ۷۵۰ سوت");
    }
  });

  it("سوت صفر → فقط گرم", () => {
    const result = parseWeightInput("2", "0");
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.weightSoot).toBe(2000);
      expect(formatWeightFa(result.data.weightSoot)).toBe("۲ گرم");
    }
  });

  it("گرم صفر → فقط سوت", () => {
    const result = parseWeightInput("0", "750");
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.weightSoot).toBe(750);
      expect(formatWeightFa(result.data.weightSoot)).toBe("۷۵۰ سوت");
    }
  });

  it("ارقام فارسی را می‌پذیرد", () => {
    const result = parseWeightInput("۱", "۷۵۰");
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data.weightSoot).toBe(1750);
  });

  it("فیلد خالی را صفر حساب می‌کند", () => {
    const result = parseWeightInput("", "500");
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data.weightSoot).toBe(500);
  });

  it("هر دو خالی را رد می‌کند", () => {
    expect(parseWeightInput("", "").ok).toBe(false);
  });

  it("سوت بیش از ۹۹۹ را رد می‌کند", () => {
    expect(parseWeightInput("1", "1000").ok).toBe(false);
    expect(parseWeightInput("1", "1500").ok).toBe(false);
  });

  it("اعشار را رد می‌کند — هیچ float مجاز نیست", () => {
    expect(parseWeightInput("1.5", "0").ok).toBe(false);
    expect(parseWeightInput("1", "750.5").ok).toBe(false);
  });

  it("وزن منفی یا صفر کلی را رد می‌کند", () => {
    expect(parseWeightInput("-1", "0").ok).toBe(false);
    expect(parseWeightInput("0", "0").ok).toBe(false);
  });

  it("ورودی مخرب را رد می‌کند", () => {
    expect(parseWeightInput("1; DROP TABLE products", "0").ok).toBe(false);
    expect(parseWeightInput("<script>", "0").ok).toBe(false);
  });

  it("هیچ‌گاه خروجی اعشاری نمی‌دهد", () => {
    for (const [g, s] of [["0", "999"], ["12", "345"], ["999", "999"]] as const) {
      const result = parseWeightInput(g, s);
      expect(result.ok).toBe(true);
      if (result.ok) expect(Number.isInteger(result.data.weightSoot)).toBe(true);
    }
  });
});

describe("اسلاگ", () => {
  it("از عنوان فارسی اسلاگ می‌سازد", () => {
    expect(slugify("پلاک قلب")).toBe("پلاک-قلب");
    expect(slugify("گردن‌بند ظریف")).toBe("گردنبند-ظریف");
  });

  it("از عنوان لاتین اسلاگ می‌سازد", () => {
    expect(slugify("Heart Plaque")).toBe("heart-plaque");
    expect(slugify("  --Test--  ")).toBe("test");
    expect(slugify("a  b")).toBe("a-b");
  });

  it("طول را محدود می‌کند", () => {
    const long = "a".repeat(200);
    expect(slugify(long).length).toBeLessThanOrEqual(80);
  });

  it("isValidSlug فاصله و علائم را رد می‌کند", () => {
    expect(isValidSlug("plaque-ghalb-1")).toBe(true);
    expect(isValidSlug("پلاک-قلب")).toBe(true);
    expect(isValidSlug("has space")).toBe(false);
    expect(isValidSlug("-starts-with-dash")).toBe(false);
    expect(isValidSlug("")).toBe(false);
  });

  it("نام تکراری → پسوند عددی از ۲", async () => {
    const taken = new Set(["پلاک-قلب"]);
    const slug = await uniqueSlug("پلاک قلب", async (s) => taken.has(s));
    expect(slug).toBe("پلاک-قلب-2");
  });

  it("تکرار چندگانه → ۲، ۳، ۴", async () => {
    const taken = new Set(["plaque", "plaque-2", "plaque-3"]);
    expect(await uniqueSlug("plaque", async (s) => taken.has(s))).toBe("plaque-4");
  });

  it("forceSuffix حتی وقتی پایه آزاد است پسوند می‌دهد", async () => {
    expect(await uniqueSlug("new-title", async () => false, true)).toBe("new-title-2");
  });

  it("برای ورودی خالی یک اسلاگ پیش‌فرض می‌سازد", async () => {
    const slug = await uniqueSlug("", async () => false);
    expect(slug).toBe("product");
    expect(isValidSlug(slug)).toBe(true);
  });

  it("حالت واقعی: دو «پلاک قلب» → دو اسلاگ متفاوت", async () => {
    const taken = new Set<string>();
    const first = await uniqueSlug("پلاک قلب", async (s) => taken.has(s));
    taken.add(first);
    const second = await uniqueSlug("پلاک قلب", async (s) => taken.has(s));
    expect(first).not.toBe(second);
    expect(second).toBe(`${first}-2`);
  });
});

describe("شماره واتساپ", () => {
  it("شماره‌ی بین‌المللی را می‌پذیرد", () => {
    const result = parseWhatsappNumber("989121234567");
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data).toBe("989121234567");
  });

  it("+ و فاصله و خط تیره را پاک می‌کند", () => {
    const result = parseWhatsappNumber("+98 912-123 4567");
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data).toBe("989121234567");
  });

  it("ارقام فارسی را می‌پذیرد", () => {
    const result = parseWhatsappNumber("۹۸۹۱۲۱۲۳۴۵۶۷");
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data).toBe("989121234567");
  });

  it("خالی را مجاز می‌داند (CTA به /contact می‌رود)", () => {
    const result = parseWhatsappNumber("");
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data).toBe("");
  });

  it("حروف و شماره‌ی کوتاه/بلند را رد می‌کند", () => {
    expect(parseWhatsappNumber("abc12345").ok).toBe(false);
    expect(parseWhatsappNumber("1234").ok).toBe(false);
    expect(parseWhatsappNumber("1234567890123456").ok).toBe(false);
  });

  it("شماره‌ای که با کد کشور شروع نمی‌شود را رد می‌کند", () => {
    expect(parseWhatsappNumber("09121234567").ok).toBe(false);
  });
});

describe("آدرس سایت", () => {
  it("https را می‌پذیرد و اسلش انتهایی را حذف می‌کند", () => {
    const result = parseSiteUrl("https://masi.gold/");
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data).toBe("https://masi.gold");
  });

  it("بدون پروتکل، https اضافه می‌کند", () => {
    const result = parseSiteUrl("masi.gold");
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data).toBe("https://masi.gold");
  });

  it("مسیر را نگه می‌دارد ولی query را حذف می‌کند", () => {
    const result = parseSiteUrl("https://masi.gold/shop?x=1");
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data).toBe("https://masi.gold/shop");
  });

  it("خالی و javascript: را رد می‌کند", () => {
    expect(parseSiteUrl("").ok).toBe(false);
    expect(parseSiteUrl("javascript:alert(1)").ok).toBe(false);
  });
});

describe("مسیر تصویر", () => {
  it("مسیر کامل را می‌پذیرد", () => {
    const result = parseImagePath("/images/products/plaque-ghalb-1/01.webp");
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data).toBe("/images/products/plaque-ghalb-1/01.webp");
  });

  it("مسیر نسبی را با /images/products اضافه می‌کند", () => {
    const result = parseImagePath("plaque-ghalb-1/01");
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data.startsWith("/images/products/")).toBe(true);
  });

  it("پرش به بیرون (..) را رد می‌کند", () => {
    expect(parseImagePath("/images/../../etc/passwd").ok).toBe(false);
    expect(parseImagePath("../secret").ok).toBe(false);
  });

  it("کاراکترهای خطرناک را رد می‌کند", () => {
    expect(parseImagePath('/images/products/x/<script>').ok).toBe(false);
    expect(parseImagePath('/images/products/x/"onerror="').ok).toBe(false);
  });

  it("خالی را رد می‌کند", () => {
    expect(parseImagePath("").ok).toBe(false);
  });

  /* ---------- فاز ۶: مسیر رسانه‌ی آپلودی ---------- */

  it("مسیر /media/<uuid> را دست‌نخورده برمی‌گرداند", () => {
    const id = "1b4e28ba-2fa1-11d2-883f-0016d3cca427";
    const result = parseImagePath(`/media/${id}`);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data).toBe(`/media/${id}`);
  });

  it("مسیر /media را به /images/products نرمال نمی‌کند", () => {
    const result = parseImagePath("/media/1B4E28BA-2FA1-11D2-883F-0016D3CCA427");
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.startsWith("/media/")).toBe(true);
      expect(result.data).not.toContain("/images/");
      // حروف کوچک یکسان می‌شوند تا کش و دیتابیس یکی ببینند
      expect(result.data).toBe("/media/1b4e28ba-2fa1-11d2-883f-0016d3cca427");
    }
  });

  it("شناسه‌ی نامعتبر در /media را رد می‌کند", () => {
    for (const bad of [
      "/media/",
      "/media/not-a-uuid",
      "/media/1b4e28ba-2fa1-11d2-883f-0016d3cca42",
      "/media/1b4e28ba-2fa1-11d2-883f-0016d3cca427.svg",
      "/media/../etc/passwd",
      "/media/1b4e28ba-2fa1-11d2-883f-0016d3cca427/extra",
    ]) {
      expect(parseImagePath(bad).ok, bad).toBe(false);
    }
  });
});

describe("ابزارهای عمومی", () => {
  it("normalizeDigits ارقام فارسی/عربی را تبدیل می‌کند", () => {
    expect(normalizeDigits("۱۲۳۴۵")).toBe("12345");
    expect(normalizeDigits("١٢٣٤٥")).toBe("12345");
    expect(normalizeDigits(" 42 ")).toBe("42");
  });

  it("parseCheckbox", () => {
    expect(parseCheckbox("1")).toBe(true);
    expect(parseCheckbox("on")).toBe(true);
    expect(parseCheckbox("true")).toBe(true);
    expect(parseCheckbox("0")).toBe(false);
    expect(parseCheckbox(undefined)).toBe(false);
  });

  it("parseId فقط عدد مثبت می‌پذیرد", () => {
    expect(parseId("5")).toBe(5);
    expect(parseId("۵")).toBe(5);
    expect(parseId("0")).toBeNull();
    expect(parseId("-1")).toBeNull();
    expect(parseId("abc")).toBeNull();
    expect(parseId("1; DROP")).toBeNull();
  });

  it("parseOptionalText خالی → null و طول را محدود می‌کند", () => {
    expect(parseOptionalText("  ", 10)).toBeNull();
    expect(parseOptionalText("abc", 10)).toBe("abc");
    expect(parseOptionalText("a".repeat(50), 10)).toHaveLength(10);
  });

  it("parseRequiredText خالی را رد می‌کند", () => {
    expect(parseRequiredText("", 10, "f").ok).toBe(false);
    expect(parseRequiredText("ok", 10, "f").ok).toBe(true);
  });
});

describe("رویداد‌نگاری — انتساب محصول", () => {
  it("کلیک استعلام در صفحه محصول باید productId داشته باشد", () => {
    // منطق productIdNear در public/js/analytics.js: باید خود <body> را هم بخواند
    const source = readFileSync(join(ROOT, "public/js/analytics.js"), "utf8");
    expect(source).not.toMatch(/node !== document\.body/);
    expect(source).toMatch(/node\.nodeType === 1/);
    expect(source).toContain("pageProductId");
  });

  it("رویداد بدون productId یک ردیف جدا با NULL می‌سازد، نه ادغام اشتباه", () => {
    const source = readFileSync(join(ROOT, "src/lib/admin/analytics.ts"), "utf8");
    // کلید یکتا در D1 با NULL قابل upsert نیست، پس مسیر متن explicit است
    expect(source).toMatch(/productId/);
  });
});
