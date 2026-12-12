import { Hono } from "hono";
import type { Env } from "../lib/types";
import { getSettings, listCategories, listPublishedProducts, pingDb, getPublishedProductBySlug, listFeaturedProducts } from "../db";
import { formatWeightFa } from "../lib/weight";

/**
 * API داخلی — فاز ۱: خواندن محصولات/دسته‌ها + health.
 * هیچ پاسخ API‌ای قیمت ندارد (ستون قیمت وجود ندارد).
 * وزن همیشه هم به‌صورت weight_soot و هم weight_fa (فرمت استاندارد) برمی‌گردد.
 */

type SerializedProduct = {
  id: number;
  slug: string;
  title: string;
  description: string | null;
  weight_soot: number;
  weight_fa: string;
  purity: string | null;
  dimensions: string | null;
  category: { slug: string; name: string } | null;
  image: { path: string; alt: string } | null;
};

export function buildApi() {
  const api = new Hono<{ Bindings: Env }>();

  api.get("/health", async (c) => {
    const ok = await pingDb(c.env.DB);
    return c.json({ ok, db: ok ? "connected" : "unavailable", ts: new Date().toISOString() }, ok ? 200 : 503);
  });

  api.get("/products", async (c) => {
    const category = c.req.query("category") ?? undefined;
    const search = c.req.query("search") ?? undefined;
    const sortRaw = c.req.query("sort");
    const sort = sortRaw === "lightest" || sortRaw === "heaviest" || sortRaw === "newest" ? sortRaw : undefined;
    const limit = Number.parseInt(c.req.query("limit") ?? "24", 10);

    const rows = await listPublishedProducts(c.env.DB, {
      limit: Number.isFinite(limit) ? limit : 24,
      ...(category ? { categorySlug: category } : {}),
      ...(search ? { search } : {}),
      ...(sort ? { sort } : {}),
    });

    const items: SerializedProduct[] = rows.map((p) => ({
      id: p.id,
      slug: p.slug,
      title: p.title_fa,
      description: p.description,
      weight_soot: p.weight_soot,
      weight_fa: formatWeightFa(p.weight_soot),
      purity: p.purity,
      dimensions: p.dimensions,
      category: p.category_slug ? { slug: p.category_slug, name: p.category_name ?? "" } : null,
      image: p.image_path ? { path: p.image_path, alt: p.image_alt ?? p.title_fa } : null,
    }));

    return c.json({ items, count: items.length });
  });

  api.get("/products/featured", async (c) => {
    const rows = await listFeaturedProducts(c.env.DB, 8);
    return c.json({
      items: rows.map((p) => ({
        id: p.id,
        slug: p.slug,
        title: p.title_fa,
        weight_soot: p.weight_soot,
        weight_fa: formatWeightFa(p.weight_soot),
        image: p.image_path ? { path: p.image_path, alt: p.image_alt ?? p.title_fa } : null,
      })),
    });
  });

  api.get("/products/:slug", async (c) => {
    const slug = c.req.param("slug");
    const found = await getPublishedProductBySlug(c.env.DB, slug);
    if (!found) return c.json({ error: "not_found" }, 404);
    const p = found.product;
    return c.json({
      id: p.id,
      slug: p.slug,
      title: p.title_fa,
      description: p.description,
      weight_soot: p.weight_soot,
      weight_fa: formatWeightFa(p.weight_soot),
      purity: p.purity,
      dimensions: p.dimensions,
      category: p.category_slug ? { slug: p.category_slug, name: p.category_name ?? "" } : null,
      image: p.image_path ? { path: p.image_path, alt: p.image_alt ?? p.title_fa } : null,
    });
  });

  api.get("/categories", async (c) => {
    const rows = await listCategories(c.env.DB);
    return c.json({ items: rows.map((r) => ({ id: r.id, slug: r.slug, name: r.name_fa, description: r.description })) });
  });

  api.get("/settings/public", async (c) => {
    const s = await getSettings(c.env.DB);
    // فقط داده‌های عمومی — هیچ سکرتی برنمی‌گردد
    return c.json({ site_name: s.siteName, site_url: s.siteUrl, whatsapp_number: s.whatsappNumber, instagram: s.instagram });
  });

  api.notFound((c) => c.json({ error: "not_found" }, 404));

  return api;
}
