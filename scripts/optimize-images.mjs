#!/usr/bin/env node
/**
 * Masi.gold — پایپ‌لاین بهینه‌سازی تصاویر (بدون R2؛ خروجی داخل ریپو)
 * Spec: docs/05-images-no-r2.md
 *
 * ورودی:  images-source/{slug}/   (فایل‌های jpg/png/tiff ≥ 1200px)
 * خروجی:  public/images/products/{slug}/{nn}-{width}.webp
 *         + public/images/products/{slug}/manifest.json (سایزها، ابعاد، alt)
 *
 * سایزهای استاندارد: 400 / 800 / 1200 · فرمت WebP · هر فایل < 200KB
 *
 * استفاده:
 *   npm run images                    # همه‌ی پوشه‌ها
 *   npm run images -- --only=plaque-mah
 *   npm run images -- --check         # فقط گزارش حجم/سایز (بدون نوشتن)
 */
import { mkdir, readdir, readFile, stat, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { basename, extname, join, resolve } from "node:path";
import sharp from "sharp";

const ROOT = resolve(new URL("..", import.meta.url).pathname);
const SRC_DIR = join(ROOT, "images-source");
const OUT_DIR = join(ROOT, "public", "images", "products");
const WIDTHS = [400, 800, 1200];
const MAX_BYTES = 200 * 1024; // < 200KB per spec
const INPUT_EXT = new Set([".jpg", ".jpeg", ".png", ".tif", ".tiff", ".webp", ".avif"]);
const CHECK_ONLY = process.argv.includes("--check");
const ONLY = (process.argv.find((a) => a.startsWith("--only=")) ?? "").split("=")[1];

function log(...args) {
  console.log("[images]", ...args);
}

async function listPortfolioDirs() {
  if (!existsSync(SRC_DIR)) {
    log(`پوشه ورودی نیست: ${SRC_DIR}`);
    log("ساختار: images-source/{slug}/01.jpg, 02.jpg ... (حداقل ۱۲۰۰px)");
    return [];
  }
  const entries = await readdir(SRC_DIR, { withFileTypes: true });
  return entries
    .filter((e) => e.isDirectory() && (!ONLY || e.name === ONLY))
    .map((e) => e.name)
    .sort();
}

async function listInputs(slug) {
  const dir = join(SRC_DIR, slug);
  const files = await readdir(dir);
  return files
    .filter((f) => INPUT_EXT.has(extname(f).toLowerCase()))
    .sort();
}

/** alt فارسی از نام فایل یا نام پوشه — قابل ویرایش بعدی در پنل مدیریت */
function guessAlt(slug, index, titleHint) {
  const base = (titleHint ?? slug).replace(/[-_]+/g, " ").trim();
  return `${base} — نمای ${index + 1}`;
}

/** خواندن کنارِ اختیاری alt: images-source/{slug}/alts.json = ["...", "..."] */
async function readAlts(slug) {
  const p = join(SRC_DIR, slug, "alts.json");
  if (!existsSync(p)) return [];
  try {
    const parsed = JSON.parse(await readFile(p, "utf8"));
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    log(`alts.json نامعتبر: ${p}`);
    return [];
  }
}

async function optimizeOne(srcPath, slug, index) {
  const image = sharp(srcPath, { failOn: "none" });
  const meta = await image.metadata();
  if (!meta.width || !meta.height) throw new Error(`ابعاد نامشخص: ${srcPath}`);
  if (meta.width < 1200) {
    log(`هشدار: ${basename(srcPath)} عرض ${meta.width}px < ۱۲۰۰px — خروجی ۱۲۰۰ نخواهد داشت`);
  }

  const outputs = [];
  const dir = join(OUT_DIR, slug);
  if (!CHECK_ONLY) await mkdir(dir, { recursive: true });

  for (const width of WIDTHS) {
    if (meta.width < width) continue;
    const filename = `${String(index + 1).padStart(2, "0")}-${width}.webp`;
    const outPath = join(dir, filename);

    if (!CHECK_ONLY) {
      // WebP با کیفیت تطبیقی تا زیر ۲۰۰KB بماند
      let quality = 82;
      let buffer = await image.clone().resize({ width, withoutEnlargement: true }).webp({ quality, effort: 5 }).toBuffer();
      while (buffer.byteLength > MAX_BYTES && quality > 55) {
        quality -= 6;
        buffer = await image.clone().resize({ width, withoutEnlargement: true }).webp({ quality, effort: 5 }).toBuffer();
      }
      await writeFile(outPath, buffer);
      outputs.push({ width, path: `/images/products/${slug}/${filename}`, bytes: buffer.byteLength, quality });
      if (buffer.byteLength > MAX_BYTES) {
        log(`✗ ${filename} هنوز ${(buffer.byteLength / 1024).toFixed(0)}KB است — عکس ساده‌تر لازم است`);
      }
    } else {
      outputs.push({ width, path: `/images/products/${slug}/${filename}` });
    }
  }
  return outputs;
}

async function run() {
  const slugs = await listPortfolioDirs();
  if (slugs.length === 0) {
    log("هیچ پوشه‌ای برای بهینه‌سازی پیدا نشد.");
    log("این اسکریپت فقط باید عکس‌ها را تبدیل کند؛ تا رسیدن عکس‌های کسب‌وکار چیزی تغییر نمی‌کند.");
    return;
  }

  let total = 0;
  let oversized = 0;

  for (const slug of slugs) {
    const inputs = await listInputs(slug);
    if (inputs.length === 0) continue;
    const alts = await readAlts(slug);
    const manifest = { slug, generatedAt: new Date().toISOString(), images: [] };

    for (let i = 0; i < inputs.length; i++) {
      const file = inputs[i];
      const srcPath = join(SRC_DIR, slug, file);
      const srcStat = await stat(srcPath);
      const sizes = await optimizeOne(srcPath, slug, i);
      total += sizes.length;
      oversized += sizes.filter((s) => (s.bytes ?? 0) > MAX_BYTES).length;
      manifest.images.push({
        order: i + 1,
        source: `images-source/${slug}/${file}`,
        sourceBytes: srcStat.size,
        alt_fa: alts[i] ?? guessAlt(slug, i, slug),
        sizes,
      });
      log(`${slug}/${file} → ${sizes.length} سایز WebP`);
    }

    if (!CHECK_ONLY) {
      await writeFile(join(OUT_DIR, slug, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
    }
  }

  log(`پایان. ${total} فایل WebP ساخته شد${oversized ? ` — ${oversized} فایل بیش از ۲۰۰KB` : " — همه زیر ۲۰۰KB"}.`);
  log(`سایزها: ${WIDTHS.join(" / ")} · خروجی: public/images/products/{slug}/`);
}

run().catch((err) => {
  console.error("[images] خطا:", err);
  process.exit(1);
});
