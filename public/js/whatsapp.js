/**
 * سازنده پیام استعلام واتساپ — تولید خودکار از src/lib/whatsapp.ts (ویرایش نکنید)
 * منبع: src/lib/whatsapp.ts
 */
import { formatWeightFa, toPersianDigits } from "./weight-core.js";
const QUOTE_GREETING = "\u0633\u0644\u0627\u0645\u060C \u0648\u0642\u062A \u0628\u062E\u06CC\u0631.";
const QUOTE_INTRO = "\u0628\u0631\u0627\u06CC \u0645\u062D\u0635\u0648\u0644\u0627\u062A \u0632\u06CC\u0631 \u062F\u0631\u062E\u0648\u0627\u0633\u062A \u0627\u0633\u062A\u0639\u0644\u0627\u0645 \u0642\u06CC\u0645\u062A \u062F\u0627\u0631\u0645:";
const QUOTE_OUTRO = "\u0644\u0637\u0641\u0627\u064B \u0642\u06CC\u0645\u062A \u0631\u0648\u0632 \u0648 \u0634\u0631\u0627\u06CC\u0637 \u0633\u0641\u0627\u0631\u0634 \u0631\u0627 \u0627\u0639\u0644\u0627\u0645 \u0628\u0641\u0631\u0645\u0627\u06CC\u06CC\u062F.";
const QUOTE_ITEM_BULLET = "\u25AB\uFE0F";
function normalizeSiteUrl(siteUrl) {
  const trimmed = (siteUrl || "").trim().replace(/\/+$/, "");
  if (!trimmed) return "https://Masi.webstudio1.workers.dev";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}
function productUrl(siteUrl, slug) {
  const base = normalizeSiteUrl(siteUrl);
  const cleanSlug = String(slug ?? "").trim().replace(/^\/+/, "");
  return `${base}/products/${cleanSlug}`;
}
function normalizeQuantity(quantity) {
  const n = Math.trunc(Number(quantity));
  if (!Number.isFinite(n) || n < 1) return 1;
  return Math.min(99, n);
}
function totalWeightSoot(items) {
  return items.reduce((sum, item) => {
    const unit = Number.isFinite(item.weightSoot) ? Math.trunc(item.weightSoot) : 0;
    return sum + Math.max(0, unit) * normalizeQuantity(item.quantity);
  }, 0);
}
function totalPieces(items) {
  return items.reduce((sum, item) => sum + normalizeQuantity(item.quantity), 0);
}
function totalWeightLine(items) {
  return `${formatWeightFa(totalWeightSoot(items))} (${toPersianDigits(totalPieces(items))} \u0642\u0644\u0645)`;
}
function buildQuoteMessage(items, options) {
  const list = items.filter((item) => item && String(item.slug ?? "").trim());
  const siteUrl = normalizeSiteUrl(options.siteUrl);
  if (list.length === 0) {
    return [
      QUOTE_GREETING,
      "\u062F\u0631\u062E\u0648\u0627\u0633\u062A \u0627\u0633\u062A\u0639\u0644\u0627\u0645 \u0642\u06CC\u0645\u062A \u062F\u0627\u0631\u0645.",
      "",
      QUOTE_OUTRO
    ].join("\n");
  }
  const blocks = list.map(
    (item) => [
      `${QUOTE_ITEM_BULLET} ${String(item.title ?? "").trim()}`,
      `\u0648\u0632\u0646: ${formatWeightFa(item.weightSoot)}`,
      `\u062A\u0639\u062F\u0627\u062F: ${toPersianDigits(normalizeQuantity(item.quantity))} \u0639\u062F\u062F`,
      `\u0644\u06CC\u0646\u06A9: ${productUrl(siteUrl, item.slug)}`
    ].join("\n")
  );
  const lines = [QUOTE_GREETING, QUOTE_INTRO, "", blocks.join("\n\n")];
  const pieces = totalPieces(list);
  if (pieces > 1) {
    lines.push("", `\u0648\u0632\u0646 \u06A9\u0644: ${totalWeightLine(list)}`);
  }
  lines.push("", QUOTE_OUTRO);
  return lines.join("\n");
}
function isValidWhatsappNumber(number) {
  return /^\d{8,15}$/.test(String(number ?? "").replace(/[^\d]/g, ""));
}
function sanitizeWhatsappNumber(number) {
  return String(number ?? "").replace(/[^\d]/g, "");
}
function buildWhatsappUrl(message, whatsappNumber) {
  const number = sanitizeWhatsappNumber(whatsappNumber);
  if (!isValidWhatsappNumber(number)) return null;
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}
function buildSingleProductQuote(product, options, quantity = 1) {
  return buildQuoteMessage(
    [
      {
        slug: product.slug,
        title: product.title,
        weightSoot: product.weightSoot,
        quantity
      }
    ],
    options
  );
}
export {
  QUOTE_GREETING,
  QUOTE_INTRO,
  QUOTE_ITEM_BULLET,
  QUOTE_OUTRO,
  buildQuoteMessage,
  buildSingleProductQuote,
  buildWhatsappUrl,
  isValidWhatsappNumber,
  normalizeQuantity,
  normalizeSiteUrl,
  productUrl,
  sanitizeWhatsappNumber,
  totalPieces,
  totalWeightLine,
  totalWeightSoot
};
