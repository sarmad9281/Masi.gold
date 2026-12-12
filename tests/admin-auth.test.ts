/**
 * تست‌های لایه‌ی احراز هویت و امنیت پنل‌ها
 * (بدون نیاز به Worker — فقط منطق خالص)
 */

import { describe, expect, it } from "vitest";
import {
  hashPassword,
  isUninitialised,
  needsRehash,
  timingSafeEqual,
  validatePasswordStrength,
  verifyPassword,
} from "../src/lib/admin/password";
import { safeNextPath } from "../src/routes/admin-auth";
import {
  attemptKeys,
  MAX_ATTEMPTS,
  WINDOW_MS,
} from "../src/lib/admin/ratelimit";
import { normalizePath, utcDay, isAnalyticsKind, rangeDays } from "../src/lib/admin/analytics";

describe("هش رمز — PBKDF2-SHA256", () => {
  it("هش را با قالب مشخص و نمک تصادفی می‌سازد", async () => {
    const a = await hashPassword("CorrectHorse123");
    const b = await hashPassword("CorrectHorse123");

    expect(a.startsWith("pbkdf2$sha256$100000$")).toBe(true);
    expect(a.split("$")).toHaveLength(5);
    // نمک تصادفی → دو هش متفاوت برای یک رمز
    expect(a).not.toBe(b);
  });

  it("رمز درست را می‌پذیرد و رمز غلط را رد می‌کند", async () => {
    const hash = await hashPassword("S3cretPassw0rd");
    await expect(verifyPassword("S3cretPassw0rd", hash)).resolves.toBe(true);
    await expect(verifyPassword("s3cretPassw0rd", hash)).resolves.toBe(false);
    await expect(verifyPassword("", hash)).resolves.toBe(false);
    await expect(verifyPassword("S3cretPassw0rd ", hash)).resolves.toBe(false);
  });

  it("هرگز رمز را در خروجی هش نگه نمی‌دارد", async () => {
    const password = "VeryUniqueP4ssword";
    const hash = await hashPassword(password);
    expect(hash).not.toContain(password);
    expect(hash).not.toContain("VeryUnique");
  });

  it("placeholder و هش‌های خراب را رد می‌کند", async () => {
    for (const stored of ["", "!", "plaintext", "pbkdf2$sha256$abc", "bcrypt$x"]) {
      await expect(verifyPassword("anything", stored)).resolves.toBe(false);
    }
  });

  it("تعداد تکرار غیرمنطقی را رد می‌کند (جلوگیری از DoS)", async () => {
    const hash = await hashPassword("TestPassw0rd1");
    const parts = hash.split("$");
    // تکرار خیلی بالا → رد، بدون محاسبه
    parts[2] = "99999999";
    await expect(verifyPassword("TestPassw0rd1", parts.join("$"))).resolves.toBe(false);
    // تکرار خیلی پایین → رد
    parts[2] = "1";
    await expect(verifyPassword("TestPassw0rd1", parts.join("$"))).resolves.toBe(false);
  });

  it("needsRehash برای پارامترهای قدیمی true است", async () => {
    const hash = await hashPassword("TestPassw0rd1");
    expect(needsRehash(hash)).toBe(false);
    const old = hash.replace("100000", "10000");
    expect(needsRehash(old)).toBe(true);
    expect(needsRehash("!")).toBe(true);
  });

  it("isUninitialised فقط برای placeholder درست است", async () => {
    expect(isUninitialised("!")).toBe(true);
    expect(isUninitialised(null)).toBe(true);
    expect(isUninitialised("")).toBe(true);
    expect(isUninitialised(await hashPassword("TestPassw0rd1"))).toBe(false);
  });

  it("مقایسه‌ی زمان‌ثابت درست کار می‌کند", () => {
    expect(timingSafeEqual("abc123", "abc123")).toBe(true);
    expect(timingSafeEqual("abc123", "abc124")).toBe(false);
    expect(timingSafeEqual("abc", "abcdef")).toBe(false);
    expect(timingSafeEqual("", "")).toBe(true);
  });
});

describe("قدرت رمز", () => {
  it("رمز کوتاه، بی‌حرف یا بی‌رقم را رد می‌کند", () => {
    expect(validatePasswordStrength("short1").ok).toBe(false);
    expect(validatePasswordStrength("alllettersonly").ok).toBe(false);
    expect(validatePasswordStrength("1234567890").ok).toBe(false);
  });

  it("رمز قوی را می‌پذیرد", () => {
    expect(validatePasswordStrength("StrongPass123").ok).toBe(true);
    expect(validatePasswordStrength("a123456789").ok).toBe(true);
  });

  it("رمز بیش از حد بلند را رد می‌کند", () => {
    expect(validatePasswordStrength("a1".repeat(200)).ok).toBe(false);
  });
});

describe("آدرس بازگشت امن — ضد open redirect", () => {
  it("مسیر داخلی را می‌پذیرد", () => {
    expect(safeNextPath("/admin/products", "/admin")).toBe("/admin/products");
    expect(safeNextPath("/owner/lock", "/owner")).toBe("/owner/lock");
  });

  it("آدرس خارجی، پروتکل‌دار یا // را رد می‌کند", () => {
    expect(safeNextPath("https://evil.com", "/admin")).toBe("/admin");
    expect(safeNextPath("//evil.com", "/admin")).toBe("/admin");
    expect(safeNextPath("javascript:alert(1)", "/admin")).toBe("/admin");
    expect(safeNextPath("\\\\evil.com", "/admin")).toBe("/admin");
  });

  it("حملات CRLF و ورودی خالی را رد می‌کند", () => {
    expect(safeNextPath("/admin\r\nSet-Cookie: x=1", "/admin")).toBe("/admin");
    expect(safeNextPath("", "/admin")).toBe("/admin");
    expect(safeNextPath(null, "/admin")).toBe("/admin");
    expect(safeNextPath(undefined, "/owner")).toBe("/owner");
  });
});

describe("rate-limit ورود", () => {
  it("کلید IP و کاربر را می‌سازد", () => {
    expect(attemptKeys("1.2.3.4", "owner")).toEqual(["ip:1.2.3.4", "user:owner"]);
  });

  it("نام کاربری را کوچک می‌کند (جلوگیری از دور زدن با حروف بزرگ)", () => {
    expect(attemptKeys("1.2.3.4", "OWNER")).toContain("user:owner");
  });

  it("بدون نام کاربری فقط IP را برمی‌گرداند", () => {
    expect(attemptKeys("1.2.3.4", "")).toEqual(["ip:1.2.3.4"]);
  });

  it("سیاست: ۵ تلاش در ۱۵ دقیقه", () => {
    expect(MAX_ATTEMPTS).toBe(5);
    expect(WINDOW_MS).toBe(15 * 60 * 1000);
  });
});

describe("نرمال‌سازی مسیر تحلیل", () => {
  it("اسلاگ محصول را به الگو تبدیل می‌کند (کاردینالیتی پایین)", () => {
    expect(normalizePath("/products/plaque-ghalb-1")).toEqual({
      path: "/products/:slug",
      productSlug: "plaque-ghalb-1",
    });
    expect(normalizePath("/products/پلاک-قلب").path).toBe("/products/:slug");
  });

  it("کوئری و hash را حذف می‌کند", () => {
    expect(normalizePath("/shop?category=plaque#top").path).toBe("/shop");
    expect(normalizePath("/").path).toBe("/");
  });

  it("کالکشن را نرمال می‌کند", () => {
    expect(normalizePath("/collections/necklace").path).toBe("/collections/:slug");
  });

  it("مسیرهای ناشناخته/مخرب را بی‌خطر می‌کند", () => {
    expect(normalizePath("../../../etc/passwd").path.startsWith("/")).toBe(true);
    expect(normalizePath("/x<script>alert(1)</script>").path).not.toContain("<");
    expect(normalizePath("")).toBeTruthy();
  });

  it("شماره‌ها را در مسیر با :n جایگزین می‌کند", () => {
    expect(normalizePath("/shop/page/2").path).toBe("/shop/page/:n");
  });
});

describe("ابزار تحلیل", () => {
  it("utcDay قالب YYYY-MM-DD می‌دهد", () => {
    expect(utcDay(new Date("2026-12-11T23:30:00Z"))).toBe("2026-12-11");
    expect(utcDay(new Date("2026-01-05T00:00:00Z"))).toBe("2026-01-05");
  });

  it("rangeDays بازه‌ی درست می‌سازد", () => {
    const today = new Date("2026-12-11T12:00:00Z");
    expect(rangeDays(1, today)).toEqual({ from: "2026-12-11", to: "2026-12-11" });
    expect(rangeDays(7, today)).toEqual({ from: "2026-12-05", to: "2026-12-11" });
    expect(rangeDays(30, today)).toEqual({ from: "2026-11-12", to: "2026-12-11" });
  });

  it("فقط نوع‌های مجاز رویداد را می‌پذیرد", () => {
    expect(isAnalyticsKind("view")).toBe(true);
    expect(isAnalyticsKind("product_view")).toBe(true);
    expect(isAnalyticsKind("inquiry_click")).toBe(true);
    expect(isAnalyticsKind("purchase")).toBe(false);
    expect(isAnalyticsKind("")).toBe(false);
    expect(isAnalyticsKind(null)).toBe(false);
    expect(isAnalyticsKind(42)).toBe(false);
  });
});
