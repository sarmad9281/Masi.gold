#!/usr/bin/env node
/**
 * بکاپ D1 — خروجی SQL کامل از دیتابیس Masigold-db
 * -------------------------------------------------------------------------
 * روش اول (بدون CLI، پیشنهادی برای صاحب کسب‌وکار):
 *   داشبورد Cloudflare → Workers & Pages → D1 → Masigold-db → Backups
 *   (بکاپ خودکار روزانه + دکمه‌ی دانلود دستی)
 *
 * روش دوم (این اسکریپت، برای توسعه‌دهنده):
 *   CLOUDFLARE_API_TOKEN=xxx npm run db:backup
 *   → backups/masigold-YYYY-MM-DD.sql
 *
 * توکن نیاز دارد به مجوز: D1:Edit (یا Account D1 Read)
 */

import { execFileSync } from "node:child_process";
import { mkdirSync, statSync } from "node:fs";
import path from "node:path";

const DB_NAME = "Masigold-db";
const root = path.resolve(import.meta.dirname, "..");
const outDir = path.join(root, "backups");
mkdirSync(outDir, { recursive: true });

const stamp = new Date().toISOString().slice(0, 10);
const outFile = path.join(outDir, `masigold-${stamp}.sql`);

if (!process.env.CLOUDFLARE_API_TOKEN) {
  console.error(`
✖ متغیر CLOUDFLARE_API_TOKEN تنظیم نشده است.

  دو راه دارید:

  ۱) بدون CLI (ساده‌ترین):
     داشبورد Cloudflare → D1 → ${DB_NAME} → Backups → Download
     بکاپ خودکار روزانه هم در همان صفحه فعال است.

  ۲) با CLI:
     CLOUDFLARE_API_TOKEN=<توکن> npm run db:backup
`);
  process.exit(1);
}

console.log(`→ گرفتن بکاپ از ${DB_NAME} …`);
try {
  execFileSync(
    "npx",
    ["wrangler", "d1", "export", DB_NAME, "--remote", "--output", outFile],
    { stdio: "inherit", env: process.env, cwd: root },
  );
  const size = (statSync(outFile).size / 1024).toFixed(1);
  console.log(`✔ بکاپ ساخته شد: ${path.relative(root, outFile)} (${size}KB)`);
} catch (error) {
  console.error("✖ گرفتن بکاپ شکست خورد:", error.message);
  process.exit(1);
}
