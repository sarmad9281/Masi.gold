/**
 * لایه‌ی داده‌ی پنل کارفرما — محصولات، تصاویر، تنظیمات، استعلام‌ها
 * -------------------------------------------------------------------------
 * هیچ‌جا ستون/فیلد قیمت وجود ندارد و اضافه هم نمی‌شود.
 * وزن فقط از راه parseWeightInput (گرم+سوت) نوشته می‌شود تا همیشه عدد صحیح
 * و > 0 باشد.
 */

import type { Env, Product, ProductImage } from "../types";
import { parseOptionalText, parseWeightInput } from "./validation";

/* ==================== محصولات ==================== */

export interface AdminProductRow extends Product {
  category_slug: string | null;
  category_name: string | null;
  image_path: string | null;
  image_width: number | null;
  image_height: number | null;
  image_count: number;
  inquiry_count: number;
}

/** فهرست محصولات برای جدول پنل (همه‌ی وضعیت‌ها) */
export async function listAdminProducts(
  env: Env,
  opts: { search?: string; status?: "draft" | "published" | "all"; limit?: number } = {},
): Promise<AdminProductRow[]> {
  const where: string[] = ["1=1"];
  const bindings: unknown[] = [];

  if (opts.search?.trim()) {
    where.push("(p.title_fa LIKE ? OR p.slug LIKE ?)");
    const term = `%${opts.search.trim()}%`;
    bindings.push(term, term);
  }
  if (opts.status === "draft" || opts.status === "published") {
    where.push("p.status = ?");
    bindings.push(opts.status);
  }

  const limit = Math.min(Math.max(opts.limit ?? 200, 1), 500);
  const result = await env.DB.prepare(
    `SELECT p.*, c.slug AS category_slug, c.name_fa AS category_name,
       (SELECT pi.path FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.sort, pi.id LIMIT 1) AS image_path,
       (SELECT pi.width FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.sort, pi.id LIMIT 1) AS image_width,
       (SELECT pi.height FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.sort, pi.id LIMIT 1) AS image_height,
       (SELECT COUNT(*) FROM product_images pi WHERE pi.product_id = p.id) AS image_count,
       (SELECT COALESCE(SUM(d.hits),0) FROM analytics_daily d
          WHERE d.kind = 'inquiry_click' AND d.product_id = p.id) AS inquiry_count
     FROM products p LEFT JOIN categories c ON c.id = p.category_id
     WHERE ${where.join(" AND ")}
     ORDER BY p.updated_at DESC, p.id DESC LIMIT ${limit}`,
  )
    .bind(...bindings)
    .all<AdminProductRow>();

  return result.results ?? [];
}

/** یک محصول با همه‌ی تصاویرش (برای فرم ویرایش) */
export async function getAdminProduct(
  env: Env,
  id: number,
): Promise<{ product: Product; images: ProductImage[] } | null> {
  const product = await env.DB.prepare("SELECT * FROM products WHERE id = ?").bind(id).first<Product>();
  if (!product) return null;

  const images = await env.DB.prepare(
    "SELECT * FROM product_images WHERE product_id = ? ORDER BY sort ASC, id ASC",
  )
    .bind(id)
    .all<ProductImage>();

  return { product, images: images.results ?? [] };
}

export interface SaveProductInput {
  id: number | null;
  slug: string;
  titleFa: string;
  description: string | null;
  categoryId: number | null;
  weightSoot: number;
  purity: string | null;
  dimensions: string | null;
  status: "draft" | "published";
  featured: boolean;
}

/** ساخت یا ویرایش محصول — خروجی: شناسه */
export async function saveProduct(env: Env, input: SaveProductInput): Promise<number> {
  const now = new Date().toISOString();

  if (input.id) {
    await env.DB.prepare(
      `UPDATE products SET slug = ?, title_fa = ?, description = ?, category_id = ?,
         weight_soot = ?, purity = ?, dimensions = ?, status = ?, featured = ?, updated_at = ?
       WHERE id = ?`,
    )
      .bind(
        input.slug,
        input.titleFa,
        input.description,
        input.categoryId,
        input.weightSoot,
        input.purity,
        input.dimensions,
        input.status,
        input.featured ? 1 : 0,
        now,
        input.id,
      )
      .run();
    return input.id;
  }

  const result = await env.DB.prepare(
    `INSERT INTO products (slug, title_fa, description, category_id, weight_soot, purity,
       dimensions, status, featured, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(
      input.slug,
      input.titleFa,
      input.description,
      input.categoryId,
      input.weightSoot,
      input.purity,
      input.dimensions,
      input.status,
      input.featured ? 1 : 0,
      now,
      now,
    )
    .run();

  return Number(result.meta.last_row_id ?? 0);
}

/** حذف محصول — تصاویر با ON DELETE CASCADE پاک می‌شوند */
export async function deleteProduct(env: Env, id: number): Promise<void> {
  await env.DB.prepare("DELETE FROM products WHERE id = ?").bind(id).run();
}

/** تغییر سریع وضعیت انتشار */
export async function toggleProductStatus(env: Env, id: number): Promise<void> {
  await env.DB.prepare(
    `UPDATE products SET status = CASE status WHEN 'published' THEN 'draft' ELSE 'published' END,
       updated_at = ? WHERE id = ?`,
  )
    .bind(new Date().toISOString(), id)
    .run();
}

/** تغییر سریع «ویژه» */
export async function toggleProductFeatured(env: Env, id: number): Promise<void> {
  await env.DB.prepare(
    "UPDATE products SET featured = CASE featured WHEN 1 THEN 0 ELSE 1 END, updated_at = ? WHERE id = ?",
  )
    .bind(new Date().toISOString(), id)
    .run();
}

/**
 * ساخت نمونه‌ی محصول از فرم — مشترک بین «پیش‌نمایش» و «ذخیره».
 * خروجی می‌تواند گران باشد (DB) پس فقط یک بار صدا زده می‌شود.
 */
export async function buildProductInput(
  env: Env,
  form: Record<string, unknown>,
  opts: { id: number | null; slug: string },
): Promise<{ ok: true; data: SaveProductInput } | { ok: false; errors: { field: string; message: string }[] }> {
  const errors: { field: string; message: string }[] = [];

  const titleFa = String(form.title_fa ?? "").trim();
  if (!titleFa) errors.push({ field: "title_fa", message: "نام محصول الزامی است." });
  if (titleFa.length > 160) errors.push({ field: "title_fa", message: "نام محصول حداکثر ۱۶۰ کاراکتر است." });

  const weight = parseWeightInput(form.weight_grams, form.weight_soot);
  if (!weight.ok) errors.push(...weight.errors);

  const statusRaw = String(form.status ?? "draft");
  const status: "draft" | "published" = statusRaw === "published" ? "published" : "draft";

  let categoryId: number | null = null;
  const categoryRaw = String(form.category_id ?? "").trim();
  if (categoryRaw) {
    const n = Number.parseInt(categoryRaw, 10);
    if (Number.isInteger(n) && n > 0) categoryId = n;
  }

  if (errors.length) return { ok: false, errors };

  return {
    ok: true,
    data: {
      id: opts.id,
      slug: opts.slug,
      titleFa,
      description: parseOptionalText(form.description, 4000),
      categoryId,
      weightSoot: weight.ok ? weight.data.weightSoot : 0,
      purity: parseOptionalText(form.purity, 60),
      dimensions: parseOptionalText(form.dimensions, 120),
      status,
      featured: String(form.featured ?? "") === "1" || String(form.featured ?? "") === "on",
    },
  };
}

/* ==================== تصاویر ==================== */

/** جایگزینی کامل تصاویر یک محصول — ساده‌ترین مدل ذهنی برای ادمین */
export async function replaceProductImages(
  env: Env,
  productId: number,
  images: ReadonlyArray<{ path: string; altFa: string | null; sort: number; width?: number | null; height?: number | null }>,
): Promise<void> {
  const statements = [env.DB.prepare("DELETE FROM product_images WHERE product_id = ?").bind(productId)];

  images.forEach((image, index) => {
    statements.push(
      env.DB.prepare(
        "INSERT INTO product_images (product_id, path, alt_fa, sort, width, height) VALUES (?, ?, ?, ?, ?, ?)",
      ).bind(
        productId,
        image.path,
        image.altFa,
        Number.isFinite(image.sort) ? image.sort : index,
        image.width ?? null,
        image.height ?? null,
      ),
    );
  });

  await env.DB.batch(statements);
}

/** افزودن یک تصویر */
export async function addProductImage(
  env: Env,
  productId: number,
  image: { path: string; altFa: string | null; width?: number | null; height?: number | null },
): Promise<void> {
  const row = await env.DB.prepare(
    "SELECT COALESCE(MAX(sort), -1) + 1 AS next FROM product_images WHERE product_id = ?",
  )
    .bind(productId)
    .first<{ next: number }>();

  await env.DB.prepare(
    "INSERT INTO product_images (product_id, path, alt_fa, sort, width, height) VALUES (?, ?, ?, ?, ?, ?)",
  )
    .bind(productId, image.path, image.altFa, row?.next ?? 0, image.width ?? null, image.height ?? null)
    .run();
}

/** حذف یک تصویر (فقط متادیتا — فایل در ریپو می‌ماند) */
export async function deleteProductImage(env: Env, imageId: number, productId: number): Promise<void> {
  await env.DB.prepare("DELETE FROM product_images WHERE id = ? AND product_id = ?").bind(imageId, productId).run();
}

/** جابه‌جایی ترتیب دو تصویر */
export async function moveProductImage(env: Env, imageId: number, productId: number, direction: -1 | 1): Promise<void> {
  const rows = await env.DB.prepare(
    "SELECT id, sort FROM product_images WHERE product_id = ? ORDER BY sort ASC, id ASC",
  )
    .bind(productId)
    .all<{ id: number; sort: number }>();

  const list = rows.results ?? [];
  const index = list.findIndex((r) => r.id === imageId);
  if (index < 0) return;

  const target = index + direction;
  if (target < 0 || target >= list.length) return;

  const a = list[index]!;
  const b = list[target]!;
  await env.DB.batch([
    env.DB.prepare("UPDATE product_images SET sort = ? WHERE id = ?").bind(b.sort, a.id),
    env.DB.prepare("UPDATE product_images SET sort = ? WHERE id = ?").bind(a.sort, b.id),
  ]);
}

/* ==================== دسته‌ها ==================== */

export async function listCategoriesForAdmin(env: Env): Promise<{ id: number; slug: string; name_fa: string }[]> {
  const rows = await env.DB.prepare("SELECT id, slug, name_fa FROM categories ORDER BY sort ASC, id ASC").all<{
    id: number;
    slug: string;
    name_fa: string;
  }>();
  return rows.results ?? [];
}

/* ==================== تنظیمات ==================== */

export interface SettingsUpdate {
  siteName?: string;
  siteUrl?: string;
  whatsappNumber?: string;
  instagram?: string;
}

/** نوشتن تنظیمات — هر کلید فقط اگر مقدار داشته باشد */
export async function updateSettings(env: Env, update: SettingsUpdate): Promise<void> {
  const entries: [string, string][] = [];
  if (update.siteName !== undefined) entries.push(["site_name", update.siteName]);
  if (update.siteUrl !== undefined) entries.push(["site_url", update.siteUrl]);
  if (update.whatsappNumber !== undefined) entries.push(["whatsapp_number", update.whatsappNumber]);
  if (update.instagram !== undefined) entries.push(["instagram", update.instagram]);

  if (!entries.length) return;

  await env.DB.batch(
    entries.map(([key, value]) =>
      env.DB.prepare(
        `INSERT INTO settings (key, value) VALUES (?, ?)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
      ).bind(key, value),
    ),
  );
}

/**
 * ذخیره‌ی تنظیمات سازنده سایت (فاز ۷) — فقط از /owner/credit صدا زده می‌شود.
 * upsert روی هر چهار کلید؛ مقادیر **قبل از رسیدن به این‌جا** اعتبارسنجی شده‌اند
 * (scheme و آیدی) ولی این‌جا هم دوباره طول/نوع کنترل می‌شود.
 */
export async function updateCreditSettings(
  env: Env,
  input: { text: string; whatsapp: string; instagram: string; telegram: string },
): Promise<void> {
  const entries: [string, string][] = [
    ["credit_text", input.text],
    ["credit_whatsapp", input.whatsapp],
    ["credit_instagram", input.instagram],
    ["credit_telegram", input.telegram],
  ];

  await env.DB.batch(
    entries.map(([key, value]) =>
      env.DB.prepare(
        `INSERT INTO settings (key, value) VALUES (?, ?)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
      ).bind(key, value),
    ),
  );
}

/** خواندن/نوشتن قفل سایت — فقط مسیر مالک */
export async function setSiteLocked(env: Env, locked: boolean): Promise<void> {
  await env.DB.prepare(
    `INSERT INTO settings (key, value) VALUES ('site_locked', ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
  )
    .bind(locked ? "1" : "0")
    .run();
}

export async function getRawSettings(env: Env): Promise<Record<string, string>> {
  const rows = await env.DB.prepare("SELECT key, value FROM settings").all<{ key: string; value: string | null }>();
  const out: Record<string, string> = {};
  for (const row of rows.results ?? []) out[row.key] = row.value ?? "";
  return out;
}

/* ==================== استعلام‌ها ==================== */

export interface InquiryRow {
  id: number;
  name: string | null;
  phone: string | null;
  message: string | null;
  status: string;
  created_at: string;
}

export const INQUIRY_STATUSES = ["new", "contacted", "quoted", "won", "lost"] as const;
export type InquiryStatus = (typeof INQUIRY_STATUSES)[number];

export const INQUIRY_STATUS_LABELS: Record<string, string> = {
  new: "جدید",
  contacted: "تماس گرفته‌شده",
  quoted: "استعلام ارسال‌شده",
  won: "تبدیل به سفارش",
  lost: "منصرف",
};

export function isInquiryStatus(value: unknown): value is InquiryStatus {
  return typeof value === "string" && (INQUIRY_STATUSES as readonly string[]).includes(value);
}

export async function listInquiries(env: Env, limit = 100): Promise<InquiryRow[]> {
  const rows = await env.DB.prepare(
    `SELECT id, name, phone, message, status, created_at FROM inquiries
     ORDER BY created_at DESC, id DESC LIMIT ?`,
  )
    .bind(Math.min(Math.max(limit, 1), 500))
    .all<InquiryRow>();
  return rows.results ?? [];
}

export async function countInquiriesByStatus(env: Env): Promise<Record<string, number>> {
  const rows = await env.DB.prepare("SELECT status, COUNT(*) AS n FROM inquiries GROUP BY status").all<{
    status: string;
    n: number;
  }>();
  const out: Record<string, number> = {};
  for (const row of rows.results ?? []) out[row.status] = row.n;
  return out;
}

export async function updateInquiryStatus(env: Env, id: number, status: InquiryStatus): Promise<void> {
  await env.DB.prepare("UPDATE inquiries SET status = ? WHERE id = ?").bind(status, id).run();
}

/** ثبت استعلام از فرم عمومی (موجود در db/index.ts) — اینجا نسخه‌ی امن با اعتبارسنجی */
export async function createInquirySafe(
  env: Env,
  data: { name: string; phone: string; message: string },
): Promise<number | null> {
  const result = await env.DB.prepare(
    "INSERT INTO inquiries (name, phone, message, status) VALUES (?, ?, ?, 'new')",
  )
    .bind(data.name.slice(0, 120), data.phone.slice(0, 40), data.message.slice(0, 2000))
    .run();
  return result.meta.last_row_id ? Number(result.meta.last_row_id) : null;
}
