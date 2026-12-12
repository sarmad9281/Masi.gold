import type { ProductWithImage, Category, SiteSettings, ProductImage, Product } from "../lib/types";
import { CREDIT_DEFAULTS } from "../lib/credit";

/**
 * لایه دسترسی داده — SQL خام روی D1.
 * هیچ ستونی برای قیمت وجود ندارد (تصمیم فریز شده).
 * وزن فقط weight_soot (INTEGER) — سوت.
 */

/** عبارت SELECT مشترک: محصول + دسته + اولین تصویر */
const PRODUCT_SELECT = `
  SELECT p.*, c.slug AS category_slug, c.name_fa AS category_name,
         (SELECT pi.path FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.sort ASC, pi.id ASC LIMIT 1) AS image_path,
         (SELECT pi.alt_fa FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.sort ASC, pi.id ASC LIMIT 1) AS image_alt,
         (SELECT pi.width FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.sort ASC, pi.id ASC LIMIT 1) AS image_width,
         (SELECT pi.height FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.sort ASC, pi.id ASC LIMIT 1) AS image_height
  FROM products p
  LEFT JOIN categories c ON c.id = p.category_id
`;

export type ProductQuery = {
  limit?: number;
  offset?: number;
  categorySlug?: string;
  search?: string;
  sort?: "newest" | "lightest" | "heaviest";
  /** بازه‌ی وزن به سوت — روی weight_soot فیلتر می‌شود */
  weightMin?: number;
  weightMax?: number;
  featuredOnly?: boolean;
  excludeId?: number;
};

function buildProductWhere(q: ProductQuery): { where: string; bindings: unknown[] } {
  const where: string[] = ["p.status = 'published'"];
  const bindings: unknown[] = [];

  if (q.categorySlug) {
    where.push("c.slug = ?");
    bindings.push(q.categorySlug);
  }
  if (q.search && q.search.trim()) {
    where.push("(p.title_fa LIKE ? OR p.description LIKE ?)");
    const term = `%${q.search.trim()}%`;
    bindings.push(term, term);
  }
  if (typeof q.weightMin === "number" && Number.isFinite(q.weightMin)) {
    where.push("p.weight_soot >= ?");
    bindings.push(Math.max(0, Math.trunc(q.weightMin)));
  }
  if (typeof q.weightMax === "number" && Number.isFinite(q.weightMax)) {
    where.push("p.weight_soot <= ?");
    bindings.push(Math.max(0, Math.trunc(q.weightMax)));
  }
  if (q.featuredOnly) where.push("p.featured = 1");
  if (typeof q.excludeId === "number") {
    where.push("p.id != ?");
    bindings.push(q.excludeId);
  }

  return { where: where.join(" AND "), bindings };
}

function buildOrder(sort: ProductQuery["sort"]): string {
  switch (sort) {
    case "lightest":
      return "p.weight_soot ASC, p.id ASC";
    case "heaviest":
      return "p.weight_soot DESC, p.id DESC";
    case "newest":
    default:
      return "p.created_at DESC, p.id DESC";
  }
}

/** لیست محصولات با فیلتر/جستجو/مرتب‌سازی/صفحه‌بندی */
export async function listPublishedProducts(db: D1Database, q: ProductQuery = {}): Promise<ProductWithImage[]> {
  const limit = Math.min(Math.max(Math.trunc(q.limit ?? 24), 1), 96);
  const offset = Math.max(Math.trunc(q.offset ?? 0), 0);
  const { where, bindings } = buildProductWhere(q);

  const sql = `${PRODUCT_SELECT} WHERE ${where} ORDER BY ${buildOrder(q.sort)} LIMIT ${limit} OFFSET ${offset}`;
  const result = await db.prepare(sql).bind(...bindings).all<ProductWithImage>();
  return result.results ?? [];
}

/** شمارش کل نتایج (برای «X محصول») */
export async function countPublishedProducts(db: D1Database, q: ProductQuery = {}): Promise<number> {
  const { where, bindings } = buildProductWhere(q);
  const row = await db
    .prepare(
      `SELECT COUNT(*) AS n FROM products p LEFT JOIN categories c ON c.id = p.category_id WHERE ${where}`,
    )
    .bind(...bindings)
    .first<{ n: number }>();
  return row?.n ?? 0;
}

/** محصول با اسلاگ + همه‌ی تصاویرش */
export async function getPublishedProductBySlug(
  db: D1Database,
  slug: string,
): Promise<{ product: ProductWithImage; images: ProductImage[] } | null> {
  const product = await db
    .prepare(`${PRODUCT_SELECT} WHERE p.slug = ? AND p.status = 'published' LIMIT 1`)
    .bind(slug)
    .first<ProductWithImage>();

  if (!product) return null;

  const imgs = await db
    .prepare("SELECT * FROM product_images WHERE product_id = ? ORDER BY sort ASC, id ASC")
    .bind(product.id)
    .all<ProductImage>();

  return { product, images: imgs.results ?? [] };
}

/** محصول منتخب برای صفحه اصلی */
export async function listFeaturedProducts(db: D1Database, limit = 8): Promise<ProductWithImage[]> {
  return listPublishedProducts(db, { featuredOnly: true, limit, sort: "newest" });
}

/** محصولات مرتبط — همان دسته، سپس هر چیز دیگر */
export async function listRelatedProducts(
  db: D1Database,
  product: Pick<Product, "id" | "category_id">,
  limit = 4,
): Promise<ProductWithImage[]> {
  const sameCategory = product.category_id
    ? await db
        .prepare(
          `${PRODUCT_SELECT} WHERE p.status = 'published' AND p.id != ? AND p.category_id = ?
           ORDER BY ABS(p.weight_soot - (SELECT weight_soot FROM products WHERE id = ?)) ASC
           LIMIT ?`,
        )
        .bind(product.id, product.category_id, product.id, Math.min(limit, 12))
        .all<ProductWithImage>()
    : { results: [] as ProductWithImage[] };

  const found = sameCategory.results ?? [];
  if (found.length >= limit) return found.slice(0, limit);

  const rest = await db
    .prepare(
      `${PRODUCT_SELECT} WHERE p.status = 'published' AND p.id != ?
       ${product.category_id ? "AND (p.category_id IS NULL OR p.category_id != ?)" : ""}
       ORDER BY ABS(p.weight_soot - (SELECT weight_soot FROM products WHERE id = ?)) ASC LIMIT ?`,
    )
    .bind(
      ...(product.category_id ? [product.id, product.category_id, product.id, limit - found.length] : [product.id, product.id, limit - found.length]),
    )
    .all<ProductWithImage>();

  return [...found, ...(rest.results ?? [])].slice(0, limit);
}

/** لیست دسته‌ها با تعداد محصولات منتشرشده + یک تصویر نمونه */
export async function listCategoriesWithCounts(
  db: D1Database,
): Promise<(Category & { product_count: number; image_path: string | null })[]> {
  const result = await db
    .prepare(
      `SELECT c.*,
        (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id AND p.status = 'published') AS product_count,
        (SELECT pi.path FROM products p2
           JOIN product_images pi ON pi.product_id = p2.id
         WHERE p2.category_id = c.id AND p2.status = 'published'
         ORDER BY p2.featured DESC, p2.id ASC LIMIT 1) AS image_path
       FROM categories c
       ORDER BY c.sort ASC, c.id ASC`,
    )
    .all<Category & { product_count: number; image_path: string | null }>();
  return result.results ?? [];
}

/** لیست ساده دسته‌ها */
export async function listCategories(db: D1Database): Promise<Category[]> {
  const result = await db.prepare("SELECT * FROM categories ORDER BY sort ASC, id ASC").all<Category>();
  return result.results ?? [];
}

/** سفارش اختصاصی → ثبت در inquiries (اگر فرم استفاده شود) */
export async function createInquiry(
  db: D1Database,
  data: { name: string; phone: string; message: string },
): Promise<number | null> {
  const result = await db
    .prepare("INSERT INTO inquiries (name, phone, message) VALUES (?, ?, ?)")
    .bind(data.name, data.phone, data.message)
    .run();
  return result.meta.last_row_id ? Number(result.meta.last_row_id) : null;
}

/** آمار برای صفحه‌ی وضعیت */
export async function getDbStats(
  db: D1Database,
): Promise<{ products: number; categories: number; images: number; settings: number }> {
  const row = await db
    .prepare(
      `SELECT
        (SELECT COUNT(*) FROM products) AS products,
        (SELECT COUNT(*) FROM categories) AS categories,
        (SELECT COUNT(*) FROM product_images) AS images,
        (SELECT COUNT(*) FROM settings) AS settings`,
    )
    .first<{ products: number; categories: number; images: number; settings: number }>();
  return row ?? { products: 0, categories: 0, images: 0, settings: 0 };
}

/** تنظیمات سایت */
export async function getSettings(db: D1Database): Promise<SiteSettings> {
  const result = await db.prepare("SELECT key, value FROM settings").all<{ key: string; value: string | null }>();
  const map = new Map<string, string>();
  for (const row of result.results ?? []) {
    if (row.value !== null) map.set(row.key, row.value);
  }
  return {
    siteName: map.get("site_name") ?? "Masi.gold",
    siteUrl: (map.get("site_url") ?? "https://Masi.webstudio1.workers.dev").replace(/\/+$/, ""),
    whatsappNumber: (map.get("whatsapp_number") ?? "").replace(/[^\d]/g, ""),
    instagram: map.get("instagram") ?? "masi.gold",
    siteLocked: map.get("site_locked") === "1",
    // اعتبار سازنده — اگر ردیف نبود همان پیش‌فرض‌های مایگریشن ۰۰۰۹
    creditText: map.get("credit_text") ?? CREDIT_DEFAULTS.text,
    creditWhatsapp: (map.get("credit_whatsapp") ?? CREDIT_DEFAULTS.whatsapp).replace(/\D/g, ""),
    creditInstagram: map.get("credit_instagram") ?? CREDIT_DEFAULTS.instagram,
    creditTelegram: map.get("credit_telegram") ?? CREDIT_DEFAULTS.telegram,
  };
}

/** health check */
export async function pingDb(db: D1Database): Promise<boolean> {
  try {
    const row = await db.prepare("SELECT 1 AS ok").first<{ ok: number }>();
    return row?.ok === 1;
  } catch {
    return false;
  }
}

export type { Product, ProductWithImage };
