/**
 * تست‌های فاز ۷ — جمله‌ی «ساخته شده توسط SARMAD» و لینک‌های سازنده
 * -------------------------------------------------------------------------
 * قراردادهای فریز شده:
 *  - واتساپ فقط ارقام (`+` و فاصله حذف می‌شوند) → `https://wa.me/<digits>`
 *  - اینستاگرام/تلگرام: handle یا URL کامل http(s)
 *  - **فقط** scheme های http/https؛ `javascript:`، `data:`، `vbscript:` و… رد
 *  - جمله‌ی خالی = دکمه‌ی فوتر رندر نمی‌شود
 */

import { describe, expect, it } from "vitest";
import {
  CREDIT_DEFAULTS,
  CREDIT_SETTINGS_FALLBACK,
  CREDIT_TEXT_MAX,
  creditHref,
  creditLinks,
  creditTextVisible,
  instagramHref,
  isSafeCreditValue,
  isSafeHttpUrl,
  normalizeHandle,
  telegramHref,
  whatsappHref,
} from "../src/lib/credit";

describe("پیش‌فرض‌ها — تأییدشده‌ی کارفرما", () => {
  it("شماره واتساپ سازنده همان 989167347075 است", () => {
    expect(CREDIT_DEFAULTS.whatsapp).toBe("989167347075");
  });

  it("تلگرام و اینستاگرام همان آیدی sarmad_fallahzadeh هستند", () => {
    expect(CREDIT_DEFAULTS.telegram).toBe("sarmad_fallahzadeh");
    expect(CREDIT_DEFAULTS.instagram).toBe("sarmad_fallahzadeh");
  });

  it("جمله‌ی پیش‌فرض دقیقاً «ساخته شده توسط SARMAD» است", () => {
    expect(CREDIT_DEFAULTS.text).toBe("ساخته شده توسط SARMAD");
  });

  it("fallback کامل چهار فیلد را دارد (هم‌ارز مایگریشن ۰۰۰۹)", () => {
    expect(CREDIT_SETTINGS_FALLBACK).toEqual({
      creditText: "ساخته شده توسط SARMAD",
      creditWhatsapp: "989167347075",
      creditInstagram: "sarmad_fallahzadeh",
      creditTelegram: "sarmad_fallahzadeh",
    });
  });
});

describe("لینک واتساپ", () => {
  it("شماره‌ی خالی این کانال را مخفی می‌کند", () => {
    expect(whatsappHref("")).toBeNull();
    expect(whatsappHref(null)).toBeNull();
    expect(whatsappHref(undefined)).toBeNull();
  });

  it("پیش‌فرض را به wa.me تبدیل می‌کند", () => {
    expect(whatsappHref("989167347075")).toBe("https://wa.me/989167347075");
  });

  it("`+` و فاصله و خط تیره و پرانتز را حذف می‌کند", () => {
    expect(whatsappHref("+98 916 734 7075")).toBe("https://wa.me/989167347075");
    expect(whatsappHref("+98-916-734-7075")).toBe("https://wa.me/989167347075");
    expect(whatsappHref("(989) 167 347 075")).toBe("https://wa.me/989167347075");
    expect(whatsappHref("  +989167347075  ")).toBe("https://wa.me/989167347075");
  });

  it("ارقام فارسی را تبدیل می‌کند", () => {
    expect(whatsappHref("۹۸۹۱۶۷۳۴۷۰۷۵")).toBe("https://wa.me/989167347075");
  });

  it("عدد خیلی کوتاه یا خیلی بلند را رد می‌کند", () => {
    expect(whatsappHref("1234567")).toBeNull(); // ۷ رقم
    expect(whatsappHref("1234567890123456")).toBeNull(); // ۱۶ رقم
  });
});

describe("لینک اینستاگرام", () => {
  it("handle ساده → instagram.com", () => {
    expect(instagramHref("sarmad_fallahzadeh")).toBe(
      "https://www.instagram.com/sarmad_fallahzadeh",
    );
  });

  it("`@` ابتدایی حذف می‌شود", () => {
    expect(instagramHref("@sarmad_fallahzadeh")).toBe(
      "https://www.instagram.com/sarmad_fallahzadeh",
    );
    expect(instagramHref("@@@sarmad_fallahzadeh")).toBe(
      "https://www.instagram.com/sarmad_fallahzadeh",
    );
  });

  it("URL کامل http/https دست‌نخورده می‌ماند", () => {
    expect(instagramHref("https://www.instagram.com/sarmad_fallahzadeh/")).toBe(
      "https://www.instagram.com/sarmad_fallahzadeh/",
    );
    expect(instagramHref("http://instagram.com/x")).toBe("http://instagram.com/x");
    expect(instagramHref("HTTPS://instagram.com/Upper")).toBe("HTTPS://instagram.com/Upper");
  });

  it("خالی → null (کانال مخفی)", () => {
    expect(instagramHref("")).toBeNull();
    expect(instagramHref("   ")).toBeNull();
    expect(instagramHref(null)).toBeNull();
  });

  it("`javascript:` و `data:` را رد می‌کند", () => {
    expect(instagramHref("javascript:alert(1)")).toBeNull();
    expect(instagramHref("JaVaScRiPt:alert(1)")).toBeNull();
    expect(instagramHref("data:text/html,<script>alert(1)</script>")).toBeNull();
    expect(instagramHref("vbscript:msgbox(1)")).toBeNull();
    expect(instagramHref("file:///etc/passwd")).toBeNull();
  });

  it("آیدی با کاراکتر خطرناک را رد می‌کند", () => {
    expect(instagramHref("bad handle")).toBeNull();
    expect(instagramHref("evil/../x")).toBeNull();
    expect(instagramHref("x?y=1")).toBeNull();
    expect(instagramHref("<script>")).toBeNull();
  });
});

describe("لینک تلگرام", () => {
  it("handle ساده → t.me", () => {
    expect(telegramHref("sarmad_fallahzadeh")).toBe("https://t.me/sarmad_fallahzadeh");
  });

  it("`@` ابتدایی حذف می‌شود", () => {
    expect(telegramHref("@sarmad_fallahzadeh")).toBe("https://t.me/sarmad_fallahzadeh");
  });

  it("URL کامل http/https دست‌نخورده می‌ماند", () => {
    expect(telegramHref("https://t.me/sarmad_official")).toBe(
      "https://t.me/sarmad_official",
    );
  });

  it("`javascript:` را رد می‌کند", () => {
    expect(telegramHref("javascript:alert(1)")).toBeNull();
    expect(telegramHref("data:text/html,x")).toBeNull();
  });

  it("خالی → null", () => {
    expect(telegramHref("")).toBeNull();
    expect(telegramHref(null)).toBeNull();
  });
});

describe("قواعد امنیتی scheme", () => {
  it("isSafeHttpUrl فقط http/https را می‌پذیرد", () => {
    expect(isSafeHttpUrl("https://example.com")).toBe(true);
    expect(isSafeHttpUrl("http://example.com")).toBe(true);
    expect(isSafeHttpUrl("ftp://example.com")).toBe(false);
    expect(isSafeHttpUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeHttpUrl("data:text/html,x")).toBe(false);
    expect(isSafeHttpUrl("//example.com")).toBe(false);
    expect(isSafeHttpUrl("")).toBe(false);
    expect(isSafeHttpUrl("example.com")).toBe(false);
  });

  it("isSafeHttpUrl با URL نامعتبر جعلی هم مقاوم است", () => {
    expect(isSafeHttpUrl("http://")).toBe(false);
    expect(isSafeHttpUrl("https://")).toBe(false);
    // فاصله/خط جدید داخل scheme
    expect(isSafeHttpUrl("java\nscript:alert(1)")).toBe(false);
  });

  it("isSafeCreditValue برای واتساپ فقط شماره می‌پذیرد", () => {
    expect(isSafeCreditValue("whatsapp", "989167347075")).toBe(true);
    expect(isSafeCreditValue("whatsapp", "+98 916 734 7075")).toBe(true);
    expect(isSafeCreditValue("whatsapp", "javascript:alert(1)")).toBe(false);
    expect(isSafeCreditValue("whatsapp", "https://wa.me/123")).toBe(false);
    expect(isSafeCreditValue("whatsapp", "")).toBe(true); // خالی مجاز
  });

  it("isSafeCreditValue برای اینستاگرام/تلگرام handle یا http(s)", () => {
    expect(isSafeCreditValue("instagram", "sarmad_fallahzadeh")).toBe(true);
    expect(isSafeCreditValue("instagram", "@sarmad")).toBe(true);
    expect(isSafeCreditValue("instagram", "https://instagram.com/x")).toBe(true);
    expect(isSafeCreditValue("instagram", "javascript:x")).toBe(false);
    expect(isSafeCreditValue("instagram", "//evil.com")).toBe(false);
    expect(isSafeCreditValue("telegram", "data:x")).toBe(false);
    expect(isSafeCreditValue("telegram", "")).toBe(true);
  });

  it("handle بلندتر از ۶۰ نویسه رد می‌شود", () => {
    expect(isSafeCreditValue("instagram", "a".repeat(60))).toBe(true);
    expect(isSafeCreditValue("instagram", "a".repeat(61))).toBe(false);
  });
});

describe("normalizeHandle", () => {
  it("`@` و فاصله‌های اطراف را حذف می‌کند", () => {
    expect(normalizeHandle("@abc")).toBe("abc");
    expect(normalizeHandle("  @abc  ")).toBe("abc");
    expect(normalizeHandle("@@a")).toBe("a");
  });

  it("فاصله‌ی داخلی را **حذف نمی‌کند** (تا لینک غلط ساخته نشود)", () => {
    // قبلاً «bad handle» بی‌صدا به «badhandle» تبدیل می‌شد و لینک غلط می‌ساخت
    expect(normalizeHandle("a b c")).toBe("a b c");
    // و اعتبارسنجی آن را رد می‌کند
    expect(isSafeCreditValue("instagram", "bad handle")).toBe(false);
    expect(instagramHref("bad handle")).toBeNull();
  });
});

describe("فهرست لینک‌ها برای برگه", () => {
  it("سه کانال با ترتیب واتساپ ← اینستاگرام ← تلگرام", () => {
    const links = creditLinks({
      creditWhatsapp: "989167347075",
      creditInstagram: "sarmad_fallahzadeh",
      creditTelegram: "sarmad_fallahzadeh",
    });
    expect(links.map((l) => l.channel)).toEqual(["whatsapp", "instagram", "telegram"]);
    expect(links.map((l) => l.label)).toEqual(["واتساپ", "اینستاگرام", "تلگرام"]);
    expect(links.map((l) => l.href)).toEqual([
      "https://wa.me/989167347075",
      "https://www.instagram.com/sarmad_fallahzadeh",
      "https://t.me/sarmad_fallahzadeh",
    ]);
  });

  it("کانال خالی حذف می‌شود (نه لینک جعلی)", () => {
    const links = creditLinks({ creditWhatsapp: "", creditInstagram: "x", creditTelegram: "" });
    expect(links).toHaveLength(1);
    expect(links[0]?.channel).toBe("instagram");
  });

  it("همه خالی → فهرست خالی", () => {
    expect(creditLinks({})).toEqual([]);
  });

  it("کانال ناامن حذف می‌شود", () => {
    const links = creditLinks({
      creditWhatsapp: "989167347075",
      creditInstagram: "javascript:alert(1)",
      creditTelegram: "sarmad_fallahzadeh",
    });
    expect(links.map((l) => l.channel)).toEqual(["whatsapp", "telegram"]);
  });

  it("creditHref برای هر کانال درست مسیریابی می‌کند", () => {
    expect(creditHref("whatsapp", "989167347075")).toBe("https://wa.me/989167347075");
    expect(creditHref("instagram", "@a")).toBe("https://www.instagram.com/a");
    expect(creditHref("telegram", "@a")).toBe("https://t.me/a");
  });
});

describe("نمایش جمله‌ی فوتر", () => {
  it("جمله‌ی معمولی نمایش داده می‌شود", () => {
    expect(creditTextVisible({ creditText: "ساخته شده توسط SARMAD" })).toBe(true);
  });

  it("خالی یا فقط فاصله → دکمه رندر نمی‌شود", () => {
    expect(creditTextVisible({ creditText: "" })).toBe(false);
    expect(creditTextVisible({ creditText: "   " })).toBe(false);
    expect(creditTextVisible({})).toBe(false);
    expect(creditTextVisible({ creditText: null })).toBe(false);
  });

  it("سقف طول جمله ۱۲۰ نویسه است", () => {
    expect(CREDIT_TEXT_MAX).toBe(120);
  });
});

describe("گارد بدون قیمت برای ماژول اعتبار", () => {
  it("هیچ واژه‌ی قیمتی در کد نیست", async () => {
    const { readFileSync } = await import("node:fs");
    const { join } = await import("node:path");
    const source = readFileSync(join(__dirname, "..", "src", "lib", "credit.ts"), "utf8");
    for (const banned of ["تومان", "ریال", "price", "fee"]) {
      expect(source.toLowerCase()).not.toContain(banned.toLowerCase());
    }
  });
});
