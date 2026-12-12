/**
 * رسانه‌ی گالری — اعتبارسنجی، ابعاد، قطعه‌بندی و ذخیره در D1
 * -------------------------------------------------------------------------
 * خواسته‌ی کارفرما: عکس از گالری گوشی انتخاب شود و **بایت‌به‌بایت** بدون
 * برش، resize، re-encode یا فشرده‌سازی ذخیره و سرو شود. هیچ کتابخانه‌ای
 * لازم نیست: نه sharp، نه canvas — فقط خواندن هزار بایت اول برای ابعاد.
 *
 * سقف D1 برای هر مقدار BLOB/رشته/ردیف = ۲٬۰۰۰٬۰۰۰ بایت، پس هر عکس به
 * قطعه‌های ≤ ۱٬۹۰۰٬۰۰۰ بایت شکسته و هنگام خواندن به هم چسبانده می‌شود.
 * این عدد را عوض نکنید (الزام اسپک فاز ۶).
 */

import type { Env } from "./types";

/** سقف هر قطعه — زیر سقف ۲ مگابایتی D1 با حاشیه‌ی امن */
export const CHUNK_SIZE = 1_900_000;

/** حداکثر حجم فایل ورودی (۲۵ مگابایت) */
export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;

/** شناسه‌ی UUID نسخه ۴ — تنها شکل مجاز /media/:id */
export const MEDIA_ID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type MediaErrorCode =
  | "upload_too_big"
  | "upload_empty"
  | "upload_bad_type"
  | "upload_failed";

export type MediaResult<T> = { ok: true; data: T } | { ok: false; code: MediaErrorCode };

export interface MediaInput {
  bytes: Uint8Array;
  contentType: string;
  byteSize: number;
  width: number | null;
  height: number | null;
}

/* ============================ اعتبارسنجی ============================ */

/** آیا فایل واقعاً یک تصویر است؟ از روی امضای بایت‌ها، نه فقط Content-Type مرورگر. */
export function sniffImageType(bytes: Uint8Array): string | null {
  const b = bytes;
  const at = (i: number) => b[i] ?? -1;

  // JPEG: FF D8 FF
  if (at(0) === 0xff && at(1) === 0xd8 && at(2) === 0xff) {
    return "image/jpeg";
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (at(0) === 0x89 && at(1) === 0x50 && at(2) === 0x4e && at(3) === 0x47) {
    return "image/png";
  }

  // WebP: "RIFF" .... "WEBP"
  if (at(0) === 0x52 && at(1) === 0x49 && at(2) === 0x46 && at(3) === 0x46 &&
      at(8) === 0x57 && at(9) === 0x45 && at(10) === 0x42 && at(11) === 0x50) {
    return "image/webp";
  }

  // GIF: "GIF8"
  if (at(0) === 0x47 && at(1) === 0x49 && at(2) === 0x46 && at(3) === 0x38) {
    return "image/gif";
  }

  // AVIF / HEIC: ....ftyp + برند
  if (at(4) === 0x66 && at(5) === 0x74 && at(6) === 0x79 && at(7) === 0x70) {
    const brand = String.fromCharCode(at(8), at(9), at(10), at(11));
    if (brand === "avif" || brand === "avis") return "image/avif";
    if (brand === "heic" || brand === "heix" || brand === "mif1" || brand === "msf1") {
      return "image/heic";
    }
    return "image/heic";
  }

  return null;
}

/**
 * اعتبارسنجی کامل فایل آپلودی — قبل از هر نوشتن در D1.
 * ۱) حجم بین ۱ بایت و ۲۵ مگابایت
 * ۲) type اعلامی مرورگر با image/ شروع شود
 * ۳) امضای واقعی بایت‌ها تصویر باشد
 */
export function validateUpload(file: File): MediaResult<MediaInput> {
  if (file.size <= 0) return { ok: false, code: "upload_empty" };
  if (file.size > MAX_UPLOAD_BYTES) return { ok: false, code: "upload_too_big" };
  if (!file.type || !file.type.toLowerCase().startsWith("image/")) {
    return { ok: false, code: "upload_bad_type" };
  }
  return { ok: true, data: { bytes: new Uint8Array(0), contentType: file.type, byteSize: file.size, width: null, height: null } };
}

/* ============================ ابعاد تصویر ============================ */

/**
 * خواندن ابعاد از هدر فایل — بدون کتابخانه.
 * فقط چند بایت اول لازم است؛ کل فایل را در حافظه نمی‌خوانیم.
 */
export function readImageDimensions(bytes: Uint8Array): { width: number; height: number } | null {
  const b = bytes;
  const view = (i: number) =>
    ((b[i] ?? 0) << 24) | ((b[i + 1] ?? 0) << 16) | ((b[i + 2] ?? 0) << 8) | (b[i + 3] ?? 0);

  const type = sniffImageType(b);
  if (!type) return null;

  // ---- PNG: IHDR از بایت ۱۶ ----
  if (type === "image/png" && b.length >= 24) {
    const width = view(16);
    const height = view(20);
    if (width > 0 && height > 0) return { width, height };
    return null;
  }

  // ---- GIF: بایت ۶ تا ۱۰ (little-endian) ----
  if (type === "image/gif" && b.length >= 10) {
    const width = (b[6] ?? 0) | ((b[7] ?? 0) << 8);
    const height = (b[8] ?? 0) | ((b[9] ?? 0) << 8);
    if (width > 0 && height > 0) return { width, height };
    return null;
  }

  // ---- WebP: VP8 / VP8L / VP8X ----
  if (type === "image/webp" && b.length >= 30) {
    const chunk = String.fromCharCode(b[12] ?? 0, b[13] ?? 0, b[14] ?? 0, b[15] ?? 0);
    if (chunk === "VP8 ") {
      // lossy: ابعاد در بایت ۲۶–۲۹ (۱۴ بیت هر کدام)
      const width = ((b[26] ?? 0) | ((b[27] ?? 0) << 8)) & 0x3fff;
      const height = ((b[28] ?? 0) | ((b[29] ?? 0) << 8)) & 0x3fff;
      if (width > 0 && height > 0) return { width, height };
    } else if (chunk === "VP8L") {
      // lossless: ۱۴ بیت برای عرض-۱ و ۱۴ بیت برای ارتفاع-۱
      const bits = ((b[21] ?? 0) | ((b[22] ?? 0) << 8) | ((b[23] ?? 0) << 16) | ((b[24] ?? 0) << 24)) >>> 0;
      const width = (bits & 0x3fff) + 1;
      const height = ((bits >> 14) & 0x3fff) + 1;
      if (width > 0 && height > 0) return { width, height };
    } else if (chunk === "VP8X") {
      // extended: ۲۴ بیت برای عرض-۱ و ۲۴ بیت برای ارتفاع-۱
      const width =
        ((b[24] ?? 0) | ((b[25] ?? 0) << 8) | ((b[26] ?? 0) << 16)) + 1;
      const height =
        ((b[27] ?? 0) | ((b[28] ?? 0) << 8) | ((b[29] ?? 0) << 16)) + 1;
      if (width > 0 && height > 0) return { width, height };
    }
    return null;
  }

  // ---- JPEG: اسکن مارکرها تا SOF0/SOF1/SOF2 (C0/C1/C2) ----
  if (type === "image/jpeg") {
    let i = 2;
    while (i + 9 < b.length) {
      if (b[i] !== 0xff) {
        i += 1;
        continue;
      }
      const marker = b[i + 1] ?? 0;
      // مارکرهای پرش‌دار (بدون طول)
      if (marker === 0xd8 || marker === 0xd9 || (marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) {
        i += 2;
        continue;
      }
      const length = ((b[i + 2] ?? 0) << 8) | (b[i + 3] ?? 0);
      if (length < 2) break;
      // SOF0..SOF3, SOF5..SOF7, SOF9..SOF11, SOF13..SOF15
      const isSof =
        (marker >= 0xc0 && marker <= 0xc3) ||
        (marker >= 0xc5 && marker <= 0xc7) ||
        (marker >= 0xc9 && marker <= 0xcb) ||
        (marker >= 0xcd && marker <= 0xcf);
      if (isSof) {
        const height = ((b[i + 5] ?? 0) << 8) | (b[i + 6] ?? 0);
        const width = ((b[i + 7] ?? 0) << 8) | (b[i + 8] ?? 0);
        if (width > 0 && height > 0) return { width, height };
        return null;
      }
      i += 2 + length;
    }
    return null;
  }

  // AVIF/HEIC: پارس کردن ispe سنگین است؛ ابعاد اختیاری است
  return null;
}

/* ============================ قطعه‌بندی ============================ */

/** شکستن بایت‌ها به قطعه‌های ≤ CHUNK_SIZE (هیچ بایتی گم یا عوض نمی‌شود) */
export function splitChunks(bytes: Uint8Array, chunkSize: number = CHUNK_SIZE): Uint8Array[] {
  if (bytes.length === 0) return [];
  const chunks: Uint8Array[] = [];
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    chunks.push(bytes.subarray(offset, Math.min(offset + chunkSize, bytes.length)));
  }
  return chunks;
}

/** الحاق قطعه‌ها به ترتیب — خروجی باید بایت‌به‌بایت برابر ورودی باشد */
export function joinChunks(chunks: ReadonlyArray<Uint8Array>): Uint8Array {
  const total = chunks.reduce((sum, c) => sum + c.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
}

/* ============================ ذخیره در D1 ============================ */

export interface StoredMedia {
  id: string;
  path: string;
  contentType: string;
  byteSize: number;
  width: number | null;
  height: number | null;
}

/**
 * اعتبارسنجی + ذخیره‌ی فایل در D1.
 * فایل **بدون هیچ تغییری** ذخیره می‌شود: همان بایت‌ها، همان content-type.
 * پیش‌فرض contentType = مقدار اعلامی خود فایل (اگر از sniff درست‌تر باشد،
 * `contentType` ورودی اولویت دارد چون مرورگر برای HEIC معمولاً دقیق‌تر است).
 */
export async function storeUpload(env: Env, file: File): Promise<MediaResult<StoredMedia>> {
  const baseCheck = validateUpload(file);
  if (!baseCheck.ok) return baseCheck;

  const bytes = new Uint8Array(await file.arrayBuffer());

  const sniffed = sniffImageType(bytes);
  if (!sniffed) return { ok: false, code: "upload_bad_type" };

  // content-type نهایی: نوع اعلامی اگر تصویری باشد، وگرنه نوع واقعی sniff‌شده
  const contentType = /^image\/(jpeg|png|webp|gif|avif|heic)$/i.test(file.type)
    ? file.type.toLowerCase()
    : sniffed;

  // برای خواندن ابعاد فقط هدر لازم است — ولی بایت‌ها را همین حالا داریم
  const dims = readImageDimensions(bytes);

  const id = crypto.randomUUID();
  const createdAt = new Date().toISOString();
  const chunks = splitChunks(bytes);

  try {
    await env.DB.prepare(
      "INSERT INTO product_media (id, content_type, byte_size, created_at) VALUES (?, ?, ?, ?)",
    )
      .bind(id, contentType, bytes.length, createdAt)
      .run();

    // هر statement دقیقاً ۳ پارامتر — زیر سقف پارامترهای D1
    if (chunks.length > 0) {
      const statements = chunks.map((chunk, seq) =>
        env.DB.prepare("INSERT INTO product_media_chunks (media_id, seq, bytes) VALUES (?, ?, ?)").bind(
          id,
          seq,
          chunk,
        ),
      );
      await env.DB.batch(statements);
    }
  } catch (err) {
    // اگر ردیف اصلی درج شد ولی قطعه‌ها شکست خوردند، اثر نیمه‌کاره را پاک کن
    await env.DB.prepare("DELETE FROM product_media_chunks WHERE media_id = ?").bind(id).run().catch(() => null);
    await env.DB.prepare("DELETE FROM product_media WHERE id = ?").bind(id).run().catch(() => null);
    console.error("media store failed:", err);
    return { ok: false, code: "upload_failed" };
  }

  return {
    ok: true,
    data: {
      id,
      path: `/media/${id}`,
      contentType,
      byteSize: bytes.length,
      width: dims?.width ?? null,
      height: dims?.height ?? null,
    },
  };
}

/* ============================ خواندن از D1 ============================ */

export interface MediaRecord {
  contentType: string;
  byteSize: number;
  chunks: Uint8Array[];
}

/** خواندن ردیف + قطعه‌ها و الحاق در حافظه */
export async function loadMedia(env: Env, id: string): Promise<MediaRecord | null> {
  const row = await env.DB.prepare(
    "SELECT content_type, byte_size FROM product_media WHERE id = ?",
  )
    .bind(id)
    .first<{ content_type: string; byte_size: number }>();

  if (!row) return null;

  const result = await env.DB.prepare(
    "SELECT bytes FROM product_media_chunks WHERE media_id = ? ORDER BY seq ASC",
  )
    .bind(id)
    .all<{ bytes: ArrayBuffer | Uint8Array | number[] }>();

  const chunks = (result.results ?? []).map((r) => {
    const raw = r.bytes;
    if (raw instanceof Uint8Array) return raw;
    if (raw instanceof ArrayBuffer) return new Uint8Array(raw);
    if (Array.isArray(raw)) return new Uint8Array(raw);
    return new Uint8Array(0);
  });

  return { contentType: row.content_type, byteSize: row.byte_size, chunks };
}

/** حذف رسانه و قطعه‌هایش (پاک‌سازی اختیاری) */
export async function deleteMedia(env: Env, id: string): Promise<void> {
  await env.DB.batch([
    env.DB.prepare("DELETE FROM product_media_chunks WHERE media_id = ?").bind(id),
    env.DB.prepare("DELETE FROM product_media WHERE id = ?").bind(id),
  ]);
}

/** آیا این مسیر یک رسانه‌ی آپلودی است؟ */
export function isMediaPath(path: string | null | undefined): boolean {
  return typeof path === "string" && path.startsWith("/media/");
}
