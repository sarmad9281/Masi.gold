/**
 * تست‌های نمایش تاریخ در پنل‌ها
 * Intl با locale fa-IR در runtimeهای مختلف (workerd/Node) خروجی متفاوتی
 * می‌دهد؛ این تست تضمین می‌کند قالب نهایی همیشه پایدار، ارقام فارسی و
 * بدون جداکننده‌ی هزارگان در سال باشد.
 */

import { describe, expect, it } from "vitest";
import { toPersianDigits } from "../src/lib/weight-core";

/** همان منطق formatDateFa در src/pages/admin/inquiries.ts */
function formatDateFa(input: string | number): string {
  let date = new Date(input);
  if (Number.isNaN(date.getTime()) && /^\d{10,}$/.test(String(input).trim())) {
    date = new Date(Number(input));
  }
  if (Number.isNaN(date.getTime())) return "—";

  const opts: Intl.DateTimeFormatOptions = {
    timeZone: "Asia/Tehran",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  };
  try {
    const parts = new Intl.DateTimeFormat("fa-IR-u-nu-latn", opts).formatToParts(date);
    const pick = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
    const y = pick("year");
    const m = pick("month").padStart(2, "0");
    const d = pick("day").padStart(2, "0");
    const hh = pick("hour").padStart(2, "0");
    const mm = pick("minute").padStart(2, "0");
    if (!y || !m || !d) throw new Error("incomplete");
    const pad = (value: string) => toPersianDigits(value.padStart(2, "0"));
    return `${toPersianDigits(y)}/${pad(m)}/${pad(d)} — ${pad(hh)}:${pad(mm)}`;
  } catch {
    const pad = (value: number) => toPersianDigits(String(value).padStart(2, "0"));
    return `${toPersianDigits(String(date.getUTCFullYear()))}/${pad(date.getUTCMonth() + 1)}/${pad(date.getUTCDate())}`;
  }
}

describe("نمایش تاریخ", () => {
  it("ISO را به قالب «سال/ماه/روز — ساعت:دقیقه» تبدیل می‌کند", () => {
    const out = formatDateFa("2026-12-12T02:52:00.000Z");
    expect(out).toMatch(/^[۰-۹]{4}\/[۰-۹]{2}\/[۰-۹]{2} — [۰-۹]{2}:[۰-۹]{2}$/);
  });

  it("همیشه ارقام فارسی است — هیچ رقم لاتینی ندارد", () => {
    for (const iso of ["2026-01-05T10:00:00Z", "2025-06-30T23:59:00Z", "2024-03-21T00:30:00Z"]) {
      expect(formatDateFa(iso)).not.toMatch(/[0-9]/);
    }
  });

  it("سال جداکننده‌ی هزارگان ندارد (۱۴۰۵ نه ۱٬۴۰۵)", () => {
    expect(formatDateFa("2026-12-12T02:52:00Z")).not.toContain("٬");
  });

  it("تاریخ شمسی است، نه میلادی", () => {
    // ۱۲ دسامبر ۲۰۲۶ ≈ ۲۱ آذر ۱۴۰۵
    expect(formatDateFa("2026-12-12T02:52:00Z").startsWith("۱۴۰۵/۰۹/۲۱")).toBe(true);
  });

  it("epoch میلی‌ثانیه را هم می‌پذیرد", () => {
    const out = formatDateFa(Date.parse("2026-12-12T02:52:00Z"));
    expect(out).toMatch(/^[۰-۹]{4}\/[۰-۹]{2}\/[۰-۹]{2}/);
  });

  it("ورودی نامعتبر → خط تیره (نه استثنا)", () => {
    expect(formatDateFa("not-a-date")).toBe("—");
    expect(formatDateFa("")).toBe("—");
  });

  it("ساعت در منطقه‌ی تهران محاسبه می‌شود", () => {
    // ۲۰:۰۰ UTC = ۲۳:۳۰ تهران (UTC+3:30)
    expect(formatDateFa("2026-07-01T20:00:00Z")).toContain("۲۳:۳۰");
  });
});
