/**
 * build-client.mjs — تولید باندل مرورگر از منابع TypeScript
 * ---------------------------------------------------------------
 * قالب پیام واتساپ و فرمت وزن باید **دقیقاً** یکسان در سرور و مرورگر باشد.
 * به‌جای نگه‌داشتن دو کپی دستی (که به‌سرعت از هم دور می‌شوند)، این اسکریپت
 * همان فایل‌های `src/lib/*.ts` را به JS مرورگری تبدیل می‌کند.
 *
 *   src/lib/weight-core.ts  →  public/js/weight-core.js
 *   src/lib/whatsapp.ts     →  public/js/whatsapp.js   (وابسته به weight-core)
 *
 * خروجی: ES module ساده (بدون وابستگی خارجی)، همراه با pragma «تولیدشده».
 * اجرا: npm run build:client   (پیش از typecheck/تست/deploy خودکار اجرا می‌شود)
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { transformSync } from "esbuild";

const ROOT = new URL("..", import.meta.url).pathname;
const OUT_DIR = join(ROOT, "public/js");

const BUNDLES = [
  {
    entry: join(ROOT, "src/lib/weight-core.ts"),
    out: "weight-core.js",
    banner: "وزن گرم/سوت — تولید خودکار از src/lib/weight-core.ts (ویرایش نکنید)",
  },
  {
    entry: join(ROOT, "src/lib/whatsapp.ts"),
    out: "whatsapp.js",
    banner: "سازنده پیام استعلام واتساپ — تولید خودکار از src/lib/whatsapp.ts (ویرایش نکنید)",
  },
  {
    entry: join(ROOT, "public/js/cart-page.ts"),
    out: "cart-page.js",
    banner: "منطق صفحه سبد استعلام — تولید خودکار از public/js/cart-page.ts (ویرایش نکنید)",
  },
];

mkdirSync(OUT_DIR, { recursive: true });

for (const bundle of BUNDLES) {
  const source = readFileSync(bundle.entry, "utf8");
  const result = transformSync(source, {
    loader: "ts",
    format: "esm",
    target: "es2020",
    minify: false,
    legalComments: "none",
  });

  const header =
    `/**\n * ${bundle.banner}\n * منبع: ${bundle.entry.replace(ROOT, "")}\n */\n`;
  // نگاشت importهای داخلی به نام فایل‌های خروجی (weight → weight-core)
  const IMPORT_MAP = {
    'from "./weight"': 'from "./weight-core.js"',
    "from './weight'": "from './weight-core.js'",
  };
  let body = result.code;
  for (const [from, to] of Object.entries(IMPORT_MAP)) body = body.split(from).join(to);

  const code = header + body;
  const file = join(OUT_DIR, bundle.out);
  writeFileSync(file, code, "utf8");
  console.log(`✓ public/js/${bundle.out}  (${(code.length / 1024).toFixed(1)} KB)`);
}
