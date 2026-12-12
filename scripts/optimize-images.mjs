#!/usr/bin/env node
/**
 * Masi.gold — پایپ‌لاین بهینه‌سازی تصاویر (بدون R2؛ خروجی داخل ریپو)
 * Spec: docs/05-images-no-r2.md
 *
 * ورودی:  images-source/{slug}/   (فایل‌های jpg/png/tiff ≥ 1200px)
 * خروجی:  public/images/products/{slug}/{nn}-{width}.webp
 *         + public/images/products/{slug}/{nn}-1200.jpg   ← پیش‌نمایش شبکه‌های اجتماعی
 *         + public/images/products/{slug}/manifest.json (سایزها، ابعاد، alt)
 *
 * سایزهای استاندارد: 400 / 800 / 1200 · فرمت WebP · هر فایل < 200KB
 *
 * چرا JPG هم؟ خزنده‌ی واتساپ (و بعضی کلاینت‌های تلگرام/اینستاگرام) WebP را
 * برای og:image نمی‌خوانند و پیش‌نمایش بدون عکس می‌ماند. استاندارد مطمئن JPG
 * است، پس برای هر تصویر یک نسخه‌ی 1200px با فرمت JPG هم ساخته می‌شود.
 * این فایل‌ها دارایی استاتیک‌اند و باید کامیت شوند.
 *
 * استفاده:
 *   npm run images                    # همه‌ی پوشه‌ها
 *   npm run images -- --only=plaque-mah
 *   npm run images -- --check         # فقط گزارش حجم/سایز (بدون نوشتن)
 *   npm run images -- --og-only       # فقط JPGهای og (بدون بازسازی webp)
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
/** عرض نسخه‌ی og:image — از استاندارد ۱۲۰۰px؛ خزنده‌ها حداقل ۶۰۰px می‌خواهند */
const OG_WIDTH = 1200;
const OG_JPEG_QUALITY = 82;
/** سقف حجم og:image — واتساپ سقف سختی اعلام نکرده ولی ~۳۰۰KB مطمئن است */
const OG_MAX_BYTES = 300 * 1024;
const INPUT_EXT = new Set([".jpg", ".jpeg", ".png", ".tif", ".tiff", ".webp", ".avif"]);
const CHECK_ONLY = process.argv.includes("--check");
const OG_ONLY = process.argv.includes("--og-only");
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

/**
 * ساخت og:image از روی 1200.webp موجود، وقتی images-source در دسترس نیست.
 * اسکن می‌کند `public/images/products/{slug}/` را و برای هر webp با عرض
 * ۱۲۰۰، فایل `{nn}-1200.jpg` را می‌سازد (اگر نباشد یا --check نباشد).
 */
async function backfillOgFromWebp() {
  if (!existsSync(OUT_DIR)) return 0;
  const dirs = (await readdir(OUT_DIR, { withFileTypes: true }))
    .filter((e) => e.isDirectory() && (!ONLY || e.name === ONLY))
    .map((e) => e.name)
    .sort();

  let made = 0;
  for (const slug of dirs) {
    const dir = join(OUT_DIR, slug);
    const files = (await readdir(dir))
      .filter((f) => /^\d{2}-1200\.webp$/i.test(f))
      .sort();
    for (const file of files) {
      const index = Number(file.slice(0, 2)) - 1;
      const outName = file.replace(/\.webp$/i, ".jpg");
      const outPath = join(dir, outName);
      if (existsSync(outPath) && !CHECK_ONLY) {
        log(`${slug}/${outName} — از قبل هست، رد شد`);
        continue;
      }
      const og = await optimizeOgJpg(join(dir, file), slug, index);
      if (!CHECK_ONLY) log(`${slug}/${file} → ${og.path} (${(og.bytes / 1024).toFixed(0)}KB)`);
      made++;
    }
  }
  if (!CHECK_ONLY) log(`پایان. ${made} فایل og:image ساخته شد.`);
  return made;
}

/**
 * نسخه‌ی JPG برای og:image (پیش‌نمایش واتساپ/تلگرام).
 * خزنده‌ی واتساپ WebP را نمی‌خواند؛ JPG استاندارد مطمئن است.
 * پس‌زمینه‌ی سفید می‌گذاریم چون JPG کانال آلفا ندارد و بدون آن نواحی شفاف
 * مشکی می‌شوند (عکس‌های محصول PNG/WebP با شفافیت ممکن است داشته باشند).
 */
async function optimizeOgJpg(srcPath, slug, index) {
  const image = sharp(srcPath, { failOn: "none" });
  const meta = await image.metadata();
  if (!meta.width || !meta.height) throw new Error(`ابعاد نامشخص: ${srcPath}`);

  const filename = `${String(index + 1).padStart(2, "0")}-${OG_WIDTH}.jpg`;
  const outPath = join(OUT_DIR, slug, filename);

  if (CHECK_ONLY) {
    return { width: OG_WIDTH, height: Math.round((meta.height * OG_WIDTH) / meta.width), path: `/images/products/${slug}/${filename}`, format: "jpg" };
  }

  let quality = OG_JPEG_QUALITY;
  let buffer = await image
    .clone()
    .resize({ width: OG_WIDTH, withoutEnlargement: true })
    .flatten({ background: "#ffffff" })
    .jpeg({ quality, progressive: true, mozjpeg: true })
    .toBuffer();
  while (buffer.byteLength > OG_MAX_BYTES && quality > 55) {
    quality -= 6;
    buffer = await image
      .clone()
      .resize({ width: OG_WIDTH, withoutEnlargement: true })
      .flatten({ background: "#ffffff" })
      .jpeg({ quality, progressive: true, mozjpeg: true })
      .toBuffer();
  }
  await writeFile(outPath, buffer);
  if (buffer.byteLength > OG_MAX_BYTES) {
    log(`✗ ${filename} هنوز ${(buffer.byteLength / 1024).toFixed(0)}KB است`);
  }
  return {
    width: OG_WIDTH,
    height: Math.round((meta.height * OG_WIDTH) / meta.width),
    path: `/images/products/${slug}/${filename}`,
    format: "jpg",
    bytes: buffer.byteLength,
    quality,
  };
}

async function run() {
  const slugs = await listPortfolioDirs();
  if (OG_ONLY) {
    await backfillOgFromWebp();
    return;
  }
  if (slugs.length === 0) {
    // پوشه‌ی منبع در دسترس نیست (یا خالی است). برای og:image لازم نیست
    // عکس اصلی را داشته باشیم: همان 1200.webp موجود در ریپو را به jpg
    // reencode می‌کنیم. کیفیت برای پیش‌نمایش کافی است.
    const made = await backfillOgFromWebp();
    if (made === 0) log("هیچ تصویری برای ساخت og:image پیدا نشد.");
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
      let sizes = [];
      if (!OG_ONLY) {
        sizes = await optimizeOne(srcPath, slug, i);
        total += sizes.length;
        oversized += sizes.filter((s) => (s.bytes ?? 0) > MAX_BYTES).length;
      }
      const og = await optimizeOgJpg(srcPath, slug, i);
      manifest.images.push({
        order: i + 1,
        source: `images-source/${slug}/${file}`,
        sourceBytes: srcStat.size,
        alt_fa: alts[i] ?? guessAlt(slug, i, slug),
        sizes,
        og,
      });
      log(`${slug}/${file} → ${sizes.length} سایز WebP + og ${og.path}`);
    }

    if (!CHECK_ONLY) {
      await writeFile(join(OUT_DIR, slug, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
    }
  }

  log(`پایان. ${total} فایل WebP ساخته شد${oversized ? ` — ${oversized} فایل بیش از ۲۰۰KB` : " — همه زیر ۲۰۰KB"}.`);
  log(`سایزها: ${WIDTHS.join(" / ")} · خروجی: public/images/products/{slug}/`);

  // همیشه در پایان: هر slugی که 1200.webp دارد ولی 1200.jpg ندارد، jpg بگیرد.
  // ایدمپوتنت است (فایل‌های موجود را رد می‌کند) و پوشه‌های بی‌منبع را هم پوشش می‌دهد.
  await backfillOgFromWebp();
}

run().catch((err) => {
  console.error("[images] خطا:", err);
  process.exit(1);
});
