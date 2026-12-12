/**
 * وزن گرم/سوت — تولید خودکار از src/lib/weight-core.ts (ویرایش نکنید)
 * منبع: src/lib/weight-core.ts
 */
const SOOT_PER_GRAM = 1e3;
const MAX_SOOT_REMAINDER = 999;
const FA_DIGITS = ["\u06F0", "\u06F1", "\u06F2", "\u06F3", "\u06F4", "\u06F5", "\u06F6", "\u06F7", "\u06F8", "\u06F9"];
function toPersianDigits(value) {
  return String(value).replace(/[0-9]/g, (d) => FA_DIGITS[Number(d)]);
}
function toLatinDigits(value) {
  return value.replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 1776)).replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632));
}
function formatFaNumber(n) {
  return toPersianDigits(Math.trunc(n).toLocaleString("en-US").replace(/,/g, "\u066C"));
}
function splitSoot(weightSoot) {
  if (!Number.isInteger(weightSoot) || weightSoot < 0) {
    throw new TypeError(`weight_soot must be a non-negative integer, got: ${weightSoot}`);
  }
  return {
    grams: Math.floor(weightSoot / SOOT_PER_GRAM),
    soot: weightSoot % SOOT_PER_GRAM
  };
}
function toSoot(grams, soot = 0) {
  const g = Math.trunc(grams);
  const s = Math.trunc(soot);
  if (g < 0 || s < 0 || s > MAX_SOOT_REMAINDER) {
    throw new RangeError(`Invalid weight: grams=${grams}, soot=${soot}`);
  }
  return g * SOOT_PER_GRAM + s;
}
function formatWeightFa(weightSoot) {
  const { grams, soot } = splitSoot(weightSoot);
  if (grams > 0 && soot > 0) {
    return `${toPersianDigits(grams)} \u06AF\u0631\u0645 \u0648 ${toPersianDigits(soot)} \u0633\u0648\u062A`;
  }
  if (grams > 0) {
    return `${toPersianDigits(grams)} \u06AF\u0631\u0645`;
  }
  return `${toPersianDigits(soot)} \u0633\u0648\u062A`;
}
function formatWeightCompact(weightSoot) {
  const { grams, soot } = splitSoot(weightSoot);
  if (soot === 0) return `${toPersianDigits(grams)} \u06AF\u0631\u0645`;
  return `${toPersianDigits(grams)}\u066B${toPersianDigits(String(soot).padStart(3, "0"))} \u06AF\u0631\u0645`;
}
export {
  MAX_SOOT_REMAINDER,
  SOOT_PER_GRAM,
  formatFaNumber,
  formatWeightCompact,
  formatWeightFa,
  splitSoot,
  toLatinDigits,
  toPersianDigits,
  toSoot
};
