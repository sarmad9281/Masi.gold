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

/* =========================================================================
 * قفل اسکرول صفحه‌ی پشتی (QA مدیر پروژه)
 * -------------------------------------------------------------------------
 * باگ واقعی: JS کلاس `credit-sheet-open` را روی body می‌گذاشت ولی **هیچ
 * استایل CSS برای آن وجود نداشت** — یعنی صفحه‌ی پشتی آزادانه اسکرول می‌شد.
 * تست اول این بلوک دقیقاً همان شکاف را می‌بندد: رشته‌ی کلاس در JS و سلکتور
 * در CSS باید یکی باشند. اگر روزی کسی یکی را عوض کند و دیگری را نه، قرمز می‌شود.
 * ========================================================================= */

describe("قفل اسکرول صفحه‌ی پشتی هنگام باز بودن برگه", async () => {
  const { readFileSync } = await import("node:fs");
  const { join } = await import("node:path");
  const css = readFileSync(join(__dirname, "..", "public", "css", "pages.css"), "utf8");
  const js = readFileSync(join(__dirname, "..", "public", "js", "credit-sheet.js"), "utf8");

  /** بدنه‌ی یک بلوک CSS با سلکتور دقیق */
  function block(selector: string): string | null {
    const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const m = new RegExp(escaped + "\\s*\\{([^}]*)\\}").exec(css);
    return m?.[1] ?? null;
  }

  it("کلاس JS و سلکتور CSS یکی هستند (همان باگی که QA گرفت)", () => {
    // کلاسی که JS اضافه می‌کند
    const added = /classList\.add\("([a-z-]+)"\)/.exec(js)?.[1];
    expect(added).toBe("credit-sheet-open");
    const removed = /classList\.remove\("([a-z-]+)"\)/.exec(js)?.[1];
    expect(removed).toBe(added);

    // و CSS باید **دقیقاً** همین کلاس را استایل کند
    expect(css).toContain(`body.${added}`);
  });

  it("body.credit-sheet-open اسکرول را قفل می‌کند", () => {
    const rule = block("body.credit-sheet-open");
    expect(rule, "قاعده‌ی body.credit-sheet-open وجود ندارد").not.toBeNull();
    expect(rule).toContain("overflow: hidden");
  });

  it("برای iOS Safari از position: fixed استفاده می‌کند (overflow تنها کافی نیست)", () => {
    const rule = block("body.credit-sheet-open");
    expect(rule).toContain("position: fixed");
    // عرض باید ۱۰۰٪ باشد تا صفحه با تکنیک fixed باریک نشود
    expect(rule).toMatch(/inline-size:\s*100%/);
  });

  it("ارتفاع body را عمداً آزاد می‌گذارد (وگرنه صفحه با top:-scrollY خالی می‌شود)", () => {
    const rule = block("body.credit-sheet-open");
    // رگرسیون واقعی: هر ارتفاع ثابتی روی bodyِ fixed باعث می‌شود وقتی کاربر
    // پایین صفحه است، کل body بالای viewport بیفتد و صفحه سیاه/خالی شود.
    expect(rule).not.toMatch(/block-size\s*:/);
    expect(rule).not.toMatch(/(^|[^-])height\s*:/);
    expect(rule).not.toMatch(/inset-block-end\s*:/);
  });

  it("نسخه‌ی کش صفحات/اسکریپت برگه افزایش یافته است", () => {
    // فایل‌های استاتیک با max-age=604800 (۷ روز) سرو می‌شوند. اگر نسخه‌ی
    // کوئری‌استرینگ عوض نشود، QA همان CSS قدیمیِ بدون قاعده‌ی قفل را می‌بیند
    // و باگ «رفع‌شده» به نظر نمی‌رسد. این تست جلوی تکرار آن را می‌گیرد.
    const { readFileSync } = require("node:fs");
    const layout = readFileSync(join(__dirname, "..", "src", "components", "layout.ts"), "utf8");
    const cssV = /pages\.css\?v=(\d+)/.exec(layout)?.[1];
    const jsV = /credit-sheet\.js\?v=(\d+)/.exec(layout)?.[1];
    expect(cssV, "نسخه‌ی pages.css پیدا نشد").toBeTruthy();
    expect(jsV, "نسخه‌ی credit-sheet.js پیدا نشد").toBeTruthy();
    // هر دو باید از نسخه‌ی اولیه بالاتر باشند (v=1 نسخه‌ی پیش از رفع باگ است)
    expect(Number(cssV)).toBeGreaterThan(3);
    expect(Number(jsV)).toBeGreaterThan(1);
  });

  it("بازگردانی اسکرول از انیمیشن smooth جلوگیری می‌کند", () => {
    // html در base.css مقدار scroll-behavior: smooth دارد؛ اسکرول بازگردانی
    // باید instant باشد وگرنه کاربر یک اسکرول خودکار عجیب می‌بیند.
    expect(js).toMatch(/behavior:\s*["']instant["']/);
  });

  it("زنجیره‌ی overscroll هم بسته است", () => {
    expect(block("body.credit-sheet-open")).toContain("overscroll-behavior");
    expect(block(".credit-sheet")).toContain("overscroll-behavior: contain");
  });

  it("backdrop لمس/اسکرول را به صفحه‌ی پشتی منتقل نمی‌کند", () => {
    const rule = block(".credit-sheet-backdrop");
    expect(rule).not.toBeNull();
    expect(rule).toContain("touch-action");
    expect(rule).toContain("overscroll-behavior: contain");
  });

  it("اگر کانال‌ها زیاد شدند، پنل خودش اسکرول می‌شود نه صفحه", () => {
    const rule = block(".credit-sheet-panel");
    expect(rule).toContain("overflow-y: auto");
    expect(rule).toContain("overscroll-behavior: contain");
    // ارتفاع محدود، وگرنه overflow-y بی‌اثر است
    expect(rule).toMatch(/max-block-size/);
  });

  it("JS موقعیت اسکرول را جبران می‌کند (وگرنه صفحه به بالا می‌پرد)", () => {
    // top منفی برای position:fixed و بازگرداندن موقعیت در بستن
    expect(js).toContain('document.body.style.top');
    expect(js).toContain("window.scrollTo");
    expect(js).toMatch(/scrollLockY/);
    // قفل و بازکردن هر دو تابع مشخص دارند
    expect(js).toContain("function lockBodyScroll");
    expect(js).toContain("function unlockBodyScroll");
  });

  it("عرض اسکرول‌بار جبران می‌شود (وگرنه چیدمان هنگام باز شدن می‌پرد)", () => {
    // سایت اسکرول‌بار ۱۰px سفارشی دارد؛ با position:fixed ناپدید می‌شود
    expect(js).toMatch(/scrollbarWidth|clientWidth/);
    expect(js).toContain("paddingInlineStart");
    expect(js).toContain("paddingInlineEnd");
    // در RTL از inline-start استفاده می‌کند
    expect(js).toContain('"rtl"');
    // و هنگام بستن پاک می‌شود
    expect(js).toMatch(/paddingInlineStart = ""/);
  });

  it("قفل پس از pagehide رها می‌شود (صفحه‌ی بعدی نباید قفل بماند)", () => {
    expect(js).toContain('"pagehide"');
    expect(js).toContain('"pageshow"');
  });

  it("افزودن/حذف کلاس فقط داخل توابع قفل است (نه پراکنده در open/close)", () => {
    // بدنه‌ی lockBodyScroll و unlockBodyScroll
    const lockFn = /function lockBodyScroll\(\)[\s\S]*?\n  \}/.exec(js)?.[0] ?? "";
    const unlockFn = /function unlockBodyScroll\(\)[\s\S]*?\n  \}/.exec(js)?.[0] ?? "";
    expect(lockFn).toContain('classList.add("credit-sheet-open")');
    expect(unlockFn).toContain('classList.remove("credit-sheet-open")');

    // بدنه‌ی open() و close() نباید مستقیم کلاس را دست بزنند
    const openFn = /function open\(\)[\s\S]*?\n  \}/.exec(js)?.[0] ?? "";
    const closeFn = /function close\(\)[\s\S]*?\n  \}/.exec(js)?.[0] ?? "";
    expect(openFn).not.toContain('classList.add("credit-sheet-open")');
    expect(closeFn).not.toContain('classList.remove("credit-sheet-open")');

    // و باید توابع را صدا بزنند
    expect(openFn).toContain("lockBodyScroll()");
    expect(closeFn).toContain("unlockBodyScroll()");
  });

  it("انیمیشن slide-up با قفل اسکرول تعارض ندارد", () => {
    // body نباید transform بگیرد (containing block برگه را می‌شکند)
    const rule = block("body.credit-sheet-open") ?? "";
    expect(rule).not.toMatch(/transform\s*:/);
    // و پنل همان transform قبلی را دارد
    expect(block(".credit-sheet-panel")).toContain("transform: translateY(100%)");
  });
});

