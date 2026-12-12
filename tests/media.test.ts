/**
 * تست‌های فاز ۶ — آپلود گالری، قطعه‌بندی D1 و خواندن ابعاد
 * -------------------------------------------------------------------------
 * قراردادهای فریز شده:
 *  - فایل بایت‌به‌بایت ذخیره می‌شود (بدون crop/resize/re-encode)
 *  - هر قطعه ≤ ۱٬۹۰۰٬۰۰۰ بایت (سقف D1 = ۲٬۰۰۰٬۰۰۰)
 *  - /media/:id فقط با UUID معتبر پاسخ می‌دهد
 *  - هیچ چیزی از این ماژول قیمت تولید نمی‌کند
 */

import { describe, expect, it } from "vitest";
import {
  CHUNK_SIZE,
  MAX_UPLOAD_BYTES,
  MEDIA_ID_RE,
  isMediaPath,
  joinChunks,
  readImageDimensions,
  sniffImageType,
  splitChunks,
} from "../src/lib/media";

/* ---------------- سازنده‌های فایل نمونه (کمترین بایت لازم) ---------------- */

/** PNG ساختگی با IHDR; ابعاد در بایت ۱۶..۲۴ */
function makePng(width: number, height: number, padding = 0): Uint8Array {
  const header = [
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, // امضا
    0x00, 0x00, 0x00, 0x0d, // طول IHDR
    0x49, 0x48, 0x44, 0x52, // "IHDR"
  ];
  const dims = [
    (width >>> 24) & 0xff, (width >>> 16) & 0xff, (width >>> 8) & 0xff, width & 0xff,
    (height >>> 24) & 0xff, (height >>> 16) & 0xff, (height >>> 8) & 0xff, height & 0xff,
  ];
  const out = new Uint8Array(24 + padding);
  out.set([...header, ...dims], 0);
  // بدنه‌ی ساختگی تا حجم واقعی شبیه شود
  for (let i = 24; i < out.length; i++) out[i] = i % 251;
  return out;
}

/** GIF ساختگی — ابعاد little-endian در بایت ۶..۱۰ */
function makeGif(width: number, height: number): Uint8Array {
  return new Uint8Array([
    0x47, 0x49, 0x46, 0x38, 0x39, 0x61, // "GIF89a"
    width & 0xff, (width >> 8) & 0xff,
    height & 0xff, (height >> 8) & 0xff,
    0x00, 0x00, 0x00,
  ]);
}

/** JPEG ساختگی با SOF0 (C0) و ابعاد */
function makeJpeg(width: number, height: number): Uint8Array {
  return new Uint8Array([
    0xff, 0xd8, // SOI
    0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00, // APP0
    0xff, 0xc0, 0x00, 0x11, 0x08, // SOF0 + طول + دقت
    (height >> 8) & 0xff, height & 0xff, // ارتفاع
    (width >> 8) & 0xff, width & 0xff, // عرض
    0x03, 0x01, 0x22, 0x00, 0x02, 0x11, 0x01, 0x03, 0x11, 0x01,
  ]);
}

/** WebP ساختگی — "RIFF" + طول + "WEBP" + "VP8 " + ابعاد در بایت ۲۶..۳۰ */
function makeWebp(width: number, height: number): Uint8Array {
  const out = new Uint8Array(40);
  out.set([0x52, 0x49, 0x46, 0x46], 0); // RIFF
  out.set([0x57, 0x45, 0x42, 0x50], 8); // WEBP
  out.set([0x56, 0x50, 0x38, 0x20], 12); // "VP8 "
  out[26] = width & 0xff;
  out[27] = (width >> 8) & 0xff;
  out[28] = height & 0xff;
  out[29] = (height >> 8) & 0xff;
  return out;
}

/* ============================ تست‌ها ============================ */

describe("شناسایی نوع تصویر از امضای بایت‌ها", () => {
  it("JPEG / PNG / WebP / GIF را درست تشخیص می‌دهد", () => {
    expect(sniffImageType(makeJpeg(10, 10))).toBe("image/jpeg");
    expect(sniffImageType(makePng(10, 10))).toBe("image/png");
    expect(sniffImageType(makeWebp(10, 10))).toBe("image/webp");
    expect(sniffImageType(makeGif(10, 10))).toBe("image/gif");
  });

  it("AVIF/HEIC را از ftyp تشخیص می‌دهد", () => {
    const avif = new Uint8Array(32);
    avif.set([0x00, 0x00, 0x00, 0x20], 0);
    avif.set([0x66, 0x74, 0x79, 0x70], 4); // ftyp
    avif.set([0x61, 0x76, 0x69, 0x66], 8); // avif
    expect(sniffImageType(avif)).toBe("image/avif");
  });

  it("فایل غیرتصویری را رد می‌کند", () => {
    expect(sniffImageType(new TextEncoder().encode("hello world, not an image"))).toBeNull();
    expect(sniffImageType(new Uint8Array([0x50, 0x4b, 0x03, 0x04]))).toBeNull(); // zip
    expect(sniffImageType(new Uint8Array([0x25, 0x50, 0x44, 0x46]))).toBeNull(); // pdf
    expect(sniffImageType(new Uint8Array(0))).toBeNull();
  });

  it("HTML/JS جعلی (که مرورگر با type=image بالا می‌فرستد) رد می‌شود", () => {
    const evil = new TextEncoder().encode("<script>alert(1)</script>");
    expect(sniffImageType(evil)).toBeNull();
  });
});

describe("خواندن ابعاد از هدر", () => {
  it("PNG", () => {
    expect(readImageDimensions(makePng(1200, 900))).toEqual({ width: 1200, height: 900 });
  });

  it("GIF", () => {
    expect(readImageDimensions(makeGif(320, 240))).toEqual({ width: 320, height: 240 });
  });

  it("JPEG (SOF0)", () => {
    expect(readImageDimensions(makeJpeg(1080, 1350))).toEqual({ width: 1080, height: 1350 });
  });

  it("WebP (VP8 lossy)", () => {
    expect(readImageDimensions(makeWebp(640, 480))).toEqual({ width: 640, height: 480 });
  });

  it("فایل ناقص/بی‌سرفرصت → null (نه استثنا)", () => {
    expect(readImageDimensions(new Uint8Array([0x89, 0x50]))).toBeNull();
    expect(readImageDimensions(new Uint8Array(0))).toBeNull();
    expect(readImageDimensions(new TextEncoder().encode("nonsense"))).toBeNull();
  });

  it("ابعاد صفر یا منفی گزارش نمی‌شود", () => {
    const zero = makePng(0, 0);
    expect(readImageDimensions(zero)).toBeNull();
  });
});

describe("قطعه‌بندی و الحاق — بدون هیچ تغییری در بایت‌ها", () => {
  it("فایل کوچک‌تر از یک قطعه → یک قطعه", () => {
    const bytes = new TextEncoder().encode("small file");
    const chunks = splitChunks(bytes);
    expect(chunks).toHaveLength(1);
    expect(joinChunks(chunks)).toEqual(bytes);
  });

  it("فایل سه‌قطعه‌ای → بازخوانی بایت‌به‌بایت یکسان", () => {
    // ۳ قطعه: 2.5 برابر CHUNK_SIZE
    const total = Math.floor(CHUNK_SIZE * 2.5);
    const bytes = new Uint8Array(total);
    for (let i = 0; i < total; i++) bytes[i] = (i * 7 + 13) % 256;

    const chunks = splitChunks(bytes);
    expect(chunks).toHaveLength(3);
    expect(chunks[0]!.length).toBe(CHUNK_SIZE);
    expect(chunks[1]!.length).toBe(CHUNK_SIZE);
    expect(chunks[2]!.length).toBe(total - CHUNK_SIZE * 2);

    // هیچ قطعه‌ای از سقف D1 بزرگ‌تر نیست
    for (const chunk of chunks) {
      expect(chunk.length).toBeLessThan(2_000_000);
      expect(chunk.length).toBeLessThanOrEqual(CHUNK_SIZE);
    }

    // برابری بایت‌به‌بایت
    const joined = joinChunks(chunks);
    expect(joined.length).toBe(bytes.length);
    expect(joined).toEqual(bytes);
  });

  it("دقیقاً مضربی از CHUNK_SIZE → قطعه‌ی خالی اضافه نمی‌شود", () => {
    const bytes = new Uint8Array(CHUNK_SIZE * 2);
    const chunks = splitChunks(bytes);
    expect(chunks).toHaveLength(2);
    expect(chunks.every((c) => c.length === CHUNK_SIZE)).toBe(true);
  });

  it("فایل خالی → صفر قطعه", () => {
    expect(splitChunks(new Uint8Array(0))).toEqual([]);
    expect(joinChunks([])).toEqual(new Uint8Array(0));
  });

  it("بازسازی شامل بایت‌های مرزی (۰ و ۲۵۵) است", () => {
    const bytes = new Uint8Array(CHUNK_SIZE + 10);
    bytes[0] = 0;
    bytes[CHUNK_SIZE - 1] = 255;
    bytes[CHUNK_SIZE] = 0;
    bytes[CHUNK_SIZE + 9] = 255;
    const joined = joinChunks(splitChunks(bytes));
    expect(joined[0]).toBe(0);
    expect(joined[CHUNK_SIZE - 1]).toBe(255);
    expect(joined[CHUNK_SIZE]).toBe(0);
    expect(joined[CHUNK_SIZE + 9]).toBe(255);
  });

  it("الحاق ترتیب را حفظ می‌کند (قطعه‌ها به هم نمی‌چسبند اشتباه)", () => {
    const a = new Uint8Array([1, 2, 3]);
    const b = new Uint8Array([4, 5, 6]);
    expect(joinChunks([a, b])).toEqual(new Uint8Array([1, 2, 3, 4, 5, 6]));
  });
});

describe("محدوده‌ها و شناسه", () => {
  it("سقف قطعه ۱٬۹۰۰٬۰۰۰ است (نه ۲٬۰۰۰٬۰۰۰ D1)", () => {
    expect(CHUNK_SIZE).toBe(1_900_000);
    expect(CHUNK_SIZE).toBeLessThan(2_000_000);
  });

  it("سقف آپلود ۲۵ مگابایت است", () => {
    expect(MAX_UPLOAD_BYTES).toBe(25 * 1024 * 1024);
  });

  it("UUID معتبر می‌پذیرد و بقیه را رد می‌کند", () => {
    expect(MEDIA_ID_RE.test("1b4e28ba-2fa1-11d2-883f-0016d3cca427")).toBe(true);
    expect(MEDIA_ID_RE.test("1B4E28BA-2FA1-11D2-883F-0016D3CCA427")).toBe(true);

    for (const bad of [
      "",
      "../etc/passwd",
      "1b4e28ba-2fa1-11d2-883f-0016d3cca42", // یک کاراکتر کم
      "1b4e28ba2fa111d2883f0016d3cca427", // بدون خط تیره
      "1b4e28ba-2fa1-11d2-883f-0016d3cca427.svg",
      "1b4e28ba/2fa1-11d2-883f-0016d3cca427",
      "<script>",
    ]) {
      expect(MEDIA_ID_RE.test(bad), bad).toBe(false);
    }
  });

  it("isMediaPath فقط مسیر /media/ را می‌شناسد", () => {
    expect(isMediaPath("/media/1b4e28ba-2fa1-11d2-883f-0016d3cca427")).toBe(true);
    expect(isMediaPath("/images/products/x/01")).toBe(false);
    expect(isMediaPath(null)).toBe(false);
    expect(isMediaPath("")).toBe(false);
    expect(isMediaPath("/mediaevil/x")).toBe(false);
  });
});

describe("گارد بدون قیمت برای ماژول رسانه", () => {
  it("هیچ واژه‌ی قیمتی در کد رسانه نیست", async () => {
    const { readFileSync } = await import("node:fs");
    const { join } = await import("node:path");
    const source = readFileSync(join(__dirname, "..", "src", "lib", "media.ts"), "utf8");
    for (const banned of ["تومان", "ریال", "price", "fee"]) {
      expect(source.toLowerCase()).not.toContain(banned.toLowerCase());
    }
  });
});
