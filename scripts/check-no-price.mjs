#!/usr/bin/env node
/**
 * گارد «هیچ قیمتی در هیچ‌جای کد» — تصمیم فریز شده‌ی Masi.gold.
 *
 * اسکنر روی کد و محتوای قابل سرو (src, public, migrations) اجرا می‌شود.
 * وجود ستون/فیلد/کلمه‌ی قیمت (price, قیمت به‌عنوان داده، تومان، ریال، ...)
 * باعث خروج با کد ۱ می‌شود تا هرگز به main نرسد.
 *
 * محدوده‌ی مستثنی: خود این فایل و پوشه‌ی docs/tasks (متن اسپک اجازه‌ی اسم‌بردن دارد)
 * و تست‌ها (که عمداً الگوی ممنوع را بررسی می‌کنند).
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = new URL("..", import.meta.url).pathname;
const TARGETS = ["src", "public", "migrations", "wrangler.toml"];
const SKIP_DIRS = new Set(["node_modules", ".git", ".wrangler", "dist", "coverage", "fonts"]);
const EXT = /\.(ts|js|mjs|css|sql|html|json|toml|webmanifest|svg|txt)$/i;

/** الگوهای ممنوع — با word boundary تا «مقایسه» و «استعلام» خطا ندهد */
const BANNED = [
  { re: /\bprice\b/i, why: "ستون/فیلد price" },
  { re: /\bprices\b/i, why: "ستون/فیلد prices" },
  { re: /\bcurrency\b/i, why: "فیلد currency" },
  { re: /\bتومان\b/, why: "واحد پول در متن نمایشی" },
  { re: /\bریال\b/, why: "واحد پول در متن نمایشی" },
  { re: /قیمت\s*[:：]/, why: "برچسب قیمت با مقدار" },
  { re: /[\d۰-۹][\d۰-۹٬,\.]*\s*(تومان|ریال)/, why: "عدد پول در UI" },
];

/** استثناهای مستند: فایل‌هایی که درباره‌ی ممنوعیت «حرف می‌زنند» نه اینکه قیمت نشان دهند */
const ALLOW = [
  // متن‌های توضیحی درباره‌ی «بدون قیمت» در کامنت‌ها مجازند
  /^\s*(\/\/|\*|\/\*|--|#)/,
];

const violations = [];

function walk(path) {
  const stat = statSync(path, { throwIfNoEntry: false });
  if (!stat) return;
  if (stat.isDirectory()) {
    const base = path.split("/").pop();
    if (SKIP_DIRS.has(base)) return;
    for (const entry of readdirSync(path)) walk(join(path, entry));
    return;
  }
  if (!EXT.test(path)) return;

  const text = readFileSync(path, "utf8");
  const lines = text.split("\n");
  lines.forEach((line, i) => {
    if (!line.trim()) return;
    if (ALLOW.some((re) => re.test(line))) return;
    for (const rule of BANNED) {
      if (rule.re.test(line)) {
        violations.push(`${relative(ROOT, path)}:${i + 1}  [${rule.why}]  ${line.trim().slice(0, 120)}`);
      }
    }
  });
}

for (const target of TARGETS) walk(join(ROOT, target));

if (violations.length > 0) {
  console.error("✗ قیمت در کد پیدا شد — تصمیم فریز شده نقض شده است:\n");
  for (const v of violations) console.error("  " + v);
  console.error(`\n${violations.length} مورد. اصلاح کنید و دوباره اجرا کنید.`);
  process.exit(1);
}

console.log("✓ هیچ قیمتی در کد نمایش داده نمی‌شود (src، public، migrations).");
