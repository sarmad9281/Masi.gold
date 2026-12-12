/**
 * screenshot.mjs — اسکرین‌شات واقعی مرورگر (Chromium) از صفحات سایت
 * ---------------------------------------------------------------
 * برخلاف نسخه‌ی قبلی (رندر SVG شبیه‌سازی‌شده)، این اسکریپت صفحه‌ی واقعی را
 * با یک Chromium headless باز می‌کند و PNG می‌گیرد — همان چیزی که کاربر می‌بیند.
 *
 * پیش‌نیاز: سرور محلی روی 8787 (`npm run dev`)
 *   npm i -D puppeteer-core @sparticuz/chromium
 *
 * اجرا:
 *   node scripts/screenshot.mjs                      # ۳۹۰px خانه + PDP + دسکتاپ
 *   BASE_URL=http://127.0.0.1:8787 node scripts/screenshot.mjs
 *
 * در محیط‌هایی که کتابخانه‌های سیستمی Chromium ناقص‌اند (مثل سندباکس)،
 * مسیر کتابخانه‌های @sparticuz/chromium را با LD_LIBRARY_PATH بدهید.
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";

const BASE = process.env.BASE_URL ?? "http://127.0.0.1:8787";
const OUT = new URL("../docs/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });

const SHOTS = [
  { path: "/", file: "preview-home-mobile.png", width: 390, height: 844, mobile: true },
  { path: "/products/plaque-ghalb-1", file: "preview-pdp-mobile.png", width: 390, height: 844, mobile: true },
  { path: "/shop", file: "preview-shop-mobile.png", width: 390, height: 844, mobile: true },
  { path: "/", file: "preview-home-desktop.png", width: 1440, height: 1000, mobile: false },
  { path: "/shop", file: "preview-shop-desktop.png", width: 1440, height: 1000, mobile: false },
  { path: "/collections/plaque", file: "preview-collection-mobile.png", width: 390, height: 844, mobile: true },
];

let puppeteer;
let chromium;
try {
  puppeteer = (await import("puppeteer-core")).default;
  chromium = (await import("@sparticuz/chromium")).default;
} catch {
  console.error(
    "✗ puppeteer-core یا @sparticuz/chromium نصب نیست.\n" +
      "  نصب: npm i -D puppeteer-core @sparticuz/chromium\n" +
      "  یا از اسکرین‌شات مرورگر خودتان استفاده کنید.",
  );
  process.exit(1);
}

const executablePath = process.env.CHROME_PATH ?? (await chromium.executablePath());

const browser = await puppeteer.launch({
  args: [...chromium.args, "--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"],
  executablePath,
  headless: true,
  protocolTimeout: 120_000,
});

try {
  for (const shot of SHOTS) {
    const page = await browser.newPage();
    await page.setViewport({
      width: shot.width,
      height: shot.height,
      deviceScaleFactor: shot.mobile ? 2 : 1,
      isMobile: shot.mobile,
      hasTouch: shot.mobile,
    });

    const response = await page.goto(`${BASE}${shot.path}`, { waitUntil: "domcontentloaded", timeout: 45_000 });
    if (!response || !response.ok()) {
      console.error(`✗ ${shot.path} → HTTP ${response?.status()}`);
      await page.close();
      continue;
    }

    // فرصت برای فونت‌ها، تصاویر و انیمیشن‌های ورودی
    await new Promise((r) => setTimeout(r, 1200));

    const file = join(OUT, shot.file);
    await page.screenshot({ path: file });
    console.log(`✓ ${shot.file}  (${shot.width}×${shot.height})`);
    await page.close();
  }
} finally {
  await browser.close();
}
