import { describe, expect, it } from "vitest";
import {
  SOOT_PER_GRAM,
  formatFaNumber,
  formatWeightFa,
  splitSoot,
  toPersianDigits,
  toSoot,
  totalCartSoot,
  validateAdminWeight,
} from "../src/lib/weight";

describe("weight system — docs/02-database-schema.md", () => {
  it("uses 1 gram = 1000 soot", () => {
    expect(SOOT_PER_GRAM).toBe(1000);
  });

  it("formats 1750 soot as «۱ گرم و ۷۵۰ سوت»", () => {
    expect(formatWeightFa(1750)).toBe("۱ گرم و ۷۵۰ سوت");
  });

  it("formats 2000 soot as «۲ گرم» (no remainder)", () => {
    expect(formatWeightFa(2000)).toBe("۲ گرم");
  });

  it("formats 750 soot as «۷۵۰ سوت» (less than one gram)", () => {
    expect(formatWeightFa(750)).toBe("۷۵۰ سوت");
  });

  it("formats 1000 soot as «۱ گرم»", () => {
    expect(formatWeightFa(1000)).toBe("۱ گرم");
  });

  it("formats 0 soot as «۰ سوت» (empty states only)", () => {
    expect(formatWeightFa(0)).toBe("۰ سوت");
  });

  it("uses Persian digits in every output", () => {
    const out = formatWeightFa(3245);
    expect(out).not.toMatch(/[0-9]/);
    expect(out).toBe("۳ گرم و ۲۴۵ سوت");
  });

  it("splits soot into integer grams and remainder", () => {
    expect(splitSoot(1750)).toEqual({ grams: 1, soot: 750 });
    expect(splitSoot(999)).toEqual({ grams: 0, soot: 999 });
    expect(splitSoot(5400)).toEqual({ grams: 5, soot: 400 });
  });

  it("rejects non-integer or negative weights — never floats", () => {
    expect(() => splitSoot(1.75)).toThrow(TypeError);
    expect(() => splitSoot(-5)).toThrow(TypeError);
    expect(() => formatWeightFa(10.5)).toThrow(TypeError);
  });

  it("builds soot from admin grams + soot inputs", () => {
    expect(toSoot(1, 750)).toBe(1750);
    expect(toSoot(2, 0)).toBe(2000);
    expect(toSoot(0, 750)).toBe(750);
    expect(() => toSoot(0, 1000)).toThrow(RangeError); // soot must be 0..999
    expect(() => toSoot(-1, 10)).toThrow(RangeError);
  });

  it("converts digits both ways", () => {
    expect(toPersianDigits("1234567890")).toBe("۱۲۳۴۵۶۷۸۹۰");
    expect(toPersianDigits(1750)).toBe("۱۷۵۰");
    expect(formatFaNumber(1750)).toBe("۱٬۷۵۰");
  });

  it("computes cart total exactly — no floating point error", () => {
    expect(
      totalCartSoot([
        { weightSoot: 1200, quantity: 1 },
        { weightSoot: 1500, quantity: 2 },
      ]),
    ).toBe(4200);
    // 0.1 + 0.2 style trap is impossible: everything is integers
    const total = totalCartSoot([
      { weightSoot: 100, quantity: 3 },
      { weightSoot: 200, quantity: 6 },
    ]);
    expect(Number.isInteger(total)).toBe(true);
    expect(total).toBe(1500);
  });

  it("rejects invalid cart lines", () => {
    expect(() => totalCartSoot([{ weightSoot: 1750.5, quantity: 1 }])).toThrow();
    expect(() => totalCartSoot([{ weightSoot: 1750, quantity: 0 }])).toThrow();
    expect(() => totalCartSoot([{ weightSoot: -1, quantity: 1 }])).toThrow();
  });

  it("validates admin weight input", () => {
    expect(validateAdminWeight(1, 750)).toEqual({ ok: true, weightSoot: 1750 });
    expect(validateAdminWeight(0, 0).ok).toBe(false);
    expect(validateAdminWeight(0, 1000).ok).toBe(false);
    expect(validateAdminWeight(-1, 100).ok).toBe(false);
    expect(validateAdminWeight(1.5, 100).ok).toBe(false);
  });
});
