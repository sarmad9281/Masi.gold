import { describe, expect, it } from "vitest";
import {
  buildQuoteMessage,
  buildSingleProductQuote,
  buildWhatsappUrl,
  isValidWhatsappNumber,
  normalizeQuantity,
  normalizeSiteUrl,
  productUrl,
  sanitizeWhatsappNumber,
  totalPieces,
  totalWeightSoot,
  type QuoteItem,
} from "../src/lib/whatsapp";

const SITE = "https://masi.gold";

const twoHearts: QuoteItem[] = [
  { productId: 1, slug: "plaque-ghalb-1", title: "پلاک قلب", weightSoot: 1200, quantity: 1 },
  { productId: 2, slug: "plaque-ghalb-2", title: "پلاک قلب", weightSoot: 1500, quantity: 2 },
];

describe("whatsapp quote message — docs/04-cart-whatsapp.md", () => {
  it("matches the spec template exactly", () => {
    const message = buildQuoteMessage(twoHearts, { siteUrl: SITE });

    expect(message).toBe(
      [
        "سلام، وقت بخیر.",
        "برای محصولات زیر درخواست استعلام قیمت دارم:",
        "",
        "▫️ پلاک قلب",
        "وزن: ۱ گرم و ۲۰۰ سوت",
        "تعداد: ۱ عدد",
        "لینک: https://masi.gold/products/plaque-ghalb-1",
        "",
        "▫️ پلاک قلب",
        "وزن: ۱ گرم و ۵۰۰ سوت",
        "تعداد: ۲ عدد",
        "لینک: https://masi.gold/products/plaque-ghalb-2",
        "",
        "وزن کل: ۴ گرم و ۲۰۰ سوت (۳ قلم)",
        "",
        "لطفاً قیمت روز و شرایط سفارش را اعلام بفرمایید.",
      ].join("\n"),
    );
  });

  it("keeps two same-name models as separate lines with different links", () => {
    const message = buildQuoteMessage(twoHearts, { siteUrl: SITE });
    const links = message.match(/لینک: \S+/g) ?? [];
    expect(links).toHaveLength(2);
    expect(links[0]).toContain("plaque-ghalb-1");
    expect(links[1]).toContain("plaque-ghalb-2");
    expect(new Set(links).size).toBe(2);
    // هر دو «پلاک قلب» ولی دو وزن متفاوت — بدون ابهام
    expect(message).toContain("وزن: ۱ گرم و ۲۰۰ سوت");
    expect(message).toContain("وزن: ۱ گرم و ۵۰۰ سوت");
  });

  it("uses site_url from settings so a domain change propagates", () => {
    const message = buildQuoteMessage([twoHearts[0]!], { siteUrl: "https://shop.example.ir" });
    expect(message).toContain("لینک: https://shop.example.ir/products/plaque-ghalb-1");
  });

  it("computes total weight without floating point error", () => {
    expect(totalWeightSoot(twoHearts)).toBe(4200);
    const awkward: QuoteItem[] = [
      { slug: "a", title: "الف", weightSoot: 100, quantity: 3 },
      { slug: "b", title: "ب", weightSoot: 200, quantity: 6 },
    ];
    const total = totalWeightSoot(awkward);
    expect(Number.isInteger(total)).toBe(true);
    expect(total).toBe(1500);
    expect(buildQuoteMessage(awkward, { siteUrl: SITE })).toContain("وزن کل: ۱ گرم و ۵۰۰ سوت (۹ قلم)");
  });

  it("counts pieces (sum of quantities), not rows", () => {
    expect(totalPieces(twoHearts)).toBe(3);
    expect(buildQuoteMessage(twoHearts, { siteUrl: SITE })).toContain("(۳ قلم)");
  });

  it("omits the total line for a single piece", () => {
    const single = buildQuoteMessage([twoHearts[0]!], { siteUrl: SITE });
    expect(single).not.toContain("وزن کل:");
  });

  it("orders items exactly as added by the user", () => {
    const message = buildQuoteMessage([twoHearts[1]!, twoHearts[0]!], { siteUrl: SITE });
    const firstIndex = message.indexOf("plaque-ghalb-2");
    const secondIndex = message.indexOf("plaque-ghalb-1");
    expect(firstIndex).toBeGreaterThan(-1);
    expect(firstIndex).toBeLessThan(secondIndex);
  });

  it("single-product quote uses the same format with one item", () => {
    const message = buildSingleProductQuote(
      { slug: "plaque-mah", title: "پلاک ماه", weightSoot: 750 },
      { siteUrl: SITE },
    );
    expect(message).toContain("▫️ پلاک ماه");
    expect(message).toContain("وزن: ۷۵۰ سوت");
    expect(message).toContain("تعداد: ۱ عدد");
    expect(message).toContain("لینک: https://masi.gold/products/plaque-mah");
    expect(message.startsWith("سلام، وقت بخیر.")).toBe(true);
    expect(message).not.toContain("وزن کل:");
  });

  it("falls back to a polite message for an empty cart", () => {
    const message = buildQuoteMessage([], { siteUrl: SITE });
    expect(message).toContain("سلام، وقت بخیر.");
    expect(message).not.toContain("▫️");
    expect(message).not.toContain("وزن کل:");
  });

  it("never contains any price wording", () => {
    const message = buildQuoteMessage(twoHearts, { siteUrl: SITE });
    for (const word of ["تومان", "ریال", "price", "قیمت:", "مبلغ"]) {
      expect(message.toLowerCase()).not.toContain(word.toLowerCase());
    }
  });

  it("keeps Persian digits everywhere (no latin numerals)", () => {
    const message = buildQuoteMessage(twoHearts, { siteUrl: SITE });
    // ارقام لاتین فقط ممکن است در دامنه/اسلاگ لینک باشند
    const withoutLinks = message.replace(/https?:\/\/\S+/g, "");
    expect(withoutLinks).not.toMatch(/[0-9]/);
  });
});

describe("whatsapp url + settings guard", () => {
  it("encodes the message so Persian/newlines survive", () => {
    const message = buildQuoteMessage(twoHearts, { siteUrl: SITE });
    const url = buildWhatsappUrl(message, "989121234567");
    expect(url).toBe(`https://wa.me/989121234567?text=${encodeURIComponent(message)}`);
    const encoded = url!.split("text=")[1]!;
    expect(decodeURIComponent(encoded)).toBe(message);
    // Persian characters must be percent-encoded, not raw
    expect(encoded).not.toMatch(/[\u0600-\u06FF]/);
  });

  it("returns null when no whatsapp number is configured (guard → /contact)", () => {
    expect(buildWhatsappUrl("سلام", "")).toBeNull();
    expect(buildWhatsappUrl("سلام", null)).toBeNull();
    expect(buildWhatsappUrl("سلام", "abc")).toBeNull();
    expect(buildWhatsappUrl("سلام", "123")).toBeNull(); // too short
  });

  it("accepts international numbers with or without punctuation", () => {
    expect(isValidWhatsappNumber("989121234567")).toBe(true);
    expect(isValidWhatsappNumber("+98 912 123 4567")).toBe(true);
    expect(sanitizeWhatsappNumber("+98 912 123 4567")).toBe("989121234567");
  });

  it("normalizes site_url with or without scheme and trailing slashes", () => {
    expect(normalizeSiteUrl("https://masi.gold/")).toBe("https://masi.gold");
    expect(normalizeSiteUrl("masi.gold")).toBe("https://masi.gold");
    // فاز ۸: فالبک ورودی خالی به دامنه‌ی زنده‌ی سایت عوض شد
    // (masi.gold هنوز DNS ندارد و لینک واتساپ باید باز شود)
    expect(normalizeSiteUrl("")).toBe("https://Masi.webstudio1.workers.dev");
    expect(normalizeSiteUrl("   ")).toBe("https://Masi.webstudio1.workers.dev");
    expect(productUrl(SITE, "/plaque-khat")).toBe("https://masi.gold/products/plaque-khat");
  });

  it("clamps quantities to a sane integer range", () => {
    expect(normalizeQuantity(0)).toBe(1);
    expect(normalizeQuantity(-5)).toBe(1);
    expect(normalizeQuantity(2.7)).toBe(2);
    expect(normalizeQuantity(1000)).toBe(99);
    expect(normalizeQuantity("3")).toBe(3);
  });

  it("ignores malformed cart lines instead of crashing", () => {
    const dirty = [
      { slug: "", title: "بدون اسلاگ", weightSoot: 1000, quantity: 1 },
      { slug: "ok", title: "سالم", weightSoot: 2000, quantity: 1 },
    ] as QuoteItem[];
    const message = buildQuoteMessage(dirty, { siteUrl: SITE });
    expect(message).toContain("▫️ سالم");
    expect(message).not.toContain("بدون اسلاگ");
  });
});
