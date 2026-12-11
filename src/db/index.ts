import type { Product, ProductWithImage, Category, SiteSettings } from "../lib/types";

/**
 * لایه دسترسی داده — SQL خام روی D1 (انتخاب فاز ۱: SQL خام ساده و تایپ‌سیف‌تر از ORM برای این ابعاد).
 * هیچ کوئری‌ای ستون قیمت ندارد — چون چنین ستونی در اسکیما وجود ندارد.
 */

/** لیست محصولات منتشرشده با اولین تصویر و دسته */
export async function listPublishedProducts(db: D1Database, opts: { limit?: number; categorySlug?: string; search?: string; sort?: "newest" | "lightest" | "heaviest" } = {}): Promise<ProductWithImage[]> {
  const limit = Math.min(Math.max(Math.trunc(opts.limit ?? 24), 1), 100);
  const where: string[] = ["p.status = 'published'"];
  const bindings: unknown[] = [];

  if (opts.categorySlug) {
    where.push("c.slug = ?");
    bindings.push(opts.categorySlug);
  }
  if (opts.search && opts.search.trim()) {
    where.push("(p.title_fa LIKE ? OR p.description LIKE ?)");
    const q = `%${opts.search.trim()}%`;
    bindings.push(q, q);
  }

  let orderBy = "p.created_at DESC, p.id DESC";
  if (opts.sort === "lightest") orderBy = "p.weight_soot ASC, p.id ASC";
  if (opts.sort === "heaviest") orderBy = "p.weight_soot DESC, p.id DESC";

  const sql = `
    SELECT p.*, c.slug AS category_slug, c.name_fa AS category_name,
           (SELECT pi.path FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.sort ASC, pi.id ASC LIMIT 1) AS image_path,
           (SELECT pi.alt_fa FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.sort ASC, pi.id ASC LIMIT 1) AS image_alt
    FROM products p
    LEFT JOIN categories c ON c.id = p.category_id
    WHERE ${where.join(" AND ")}
    ORDER BY ${orderBy}
    LIMIT ${limit}
  `;

  const result = await db.prepare(sql).bind(...bindings).all<ProductWithImage>();
  return result.results ?? [];
}

/** یک محصول منتشرشده با اسلاگ */
export async function getPublishedProductBySlug(db: D1Database, slug: string): Promise<ProductWithImage | null> {
  const result = await db
    .prepare(
      `SELECT p.*, c.slug AS category_slug, c.name_fa AS category_name,
              (SELECT pi.path FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.sort ASC, pi.id ASC LIMIT 1) AS image_path,
              (SELECT pi.alt_fa FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.sort ASC, pi.id ASC LIMIT 1) AS image_alt
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE p.slug = ? AND p.status = 'published'
       LIMIT 1`,
    )
    .bind(slug)
    .first<ProductWithImage>();
  return result ?? null;
}

/** محصولات منتخب برای صفحه اصلی */
export async function listFeaturedProducts(db: D1Database, limit = 8): Promise<ProductWithImage[]> {
  const result = await db
    .prepare(
      `SELECT p.*, c.slug AS category_slug, c.name_fa AS category_name,
              (SELECT pi.path FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.sort ASC, pi.id ASC LIMIT 1) AS image_path,
              (SELECT pi.alt_fa FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.sort ASC, pi.id ASC LIMIT 1) AS image_alt
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE p.status = 'published' AND p.featured = 1
       ORDER BY p.weight_soot ASC, p.id ASC
       LIMIT ?`,
    )
    .bind(Math.min(Math.max(limit, 1), 24))
    .all<ProductWithImage>();
  return result.results ?? [];
}

/** لیست دسته‌ها */
export async function listCategories(db: D1Database): Promise<Category[]> {
  const result = await db
    .prepare("SELECT * FROM categories ORDER BY sort ASC, id ASC")
    .all<Category>();
  return result.results ?? [];
}

/** تعداد محصولات منتشرشده و دسته‌ها — برای صفحه وضعیت فاز ۱ */
export async function getDbStats(db: D1Database): Promise<{ products: number; categories: number; images: number; settings: number }> {
  const row = await db
    .prepare(
      `SELECT
        (SELECT COUNT(*) FROM products)      AS products,
        (SELECT COUNT(*) FROM categories)    AS categories,
        (SELECT COUNT(*) FROM product_images) AS images,
        (SELECT COUNT(*) FROM settings)      AS settings`,
    )
    .first<{ products: number; categories: number; images: number; settings: number }>();
  return row ?? { products: 0, categories: 0, images: 0, settings: 0 };
}

/** خواندن همه تنظیمات و تبدیل به آبجکت */
export async function getSettings(db: D1Database): Promise<SiteSettings> {
  const result = await db.prepare("SELECT key, value FROM settings").all<{ key: string; value: string | null }>();
  const map = new Map<string, string>();
  for (const row of result.results ?? []) {
    if (row.value !== null) map.set(row.key, row.value);
  }
  return {
    siteName: map.get("site_name") ?? "Masi.gold",
    siteUrl: (map.get("site_url") ?? "https://masi.gold").replace(/\/+$/, ""),
    whatsappNumber: (map.get("whatsapp_number") ?? "").replace(/[^\d]/g, ""),
    instagram: map.get("instagram") ?? "masi.gold",
  };
}

/** Health check سبک برای تست اتصال D1 */
export async function pingDb(db: D1Database): Promise<boolean> {
  try {
    const row = await db.prepare("SELECT 1 AS ok").first<{ ok: number }>();
    return row?.ok === 1;
  } catch {
    return false;
  }
}

/** نوع بازگشتی برای استفاده در فایل‌های دیگر */
export type { Product, ProductWithImage };
