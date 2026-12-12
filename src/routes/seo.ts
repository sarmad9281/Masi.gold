import { Hono } from "hono";
import type { Env } from "../lib/types";
import { getSettings, listCategories, listPublishedProducts } from "../db";

/**
 * robots.txt و sitemap.xml — سئوی پایه (فاز ۵: کامل)
 * -------------------------------------------------------------------------
 * • sitemap شامل همه‌ی صفحات عمومی + محصولات + کالکشن‌ها
 * • lastmod از تاریخ واقعی به‌روزرسانی محصول/دسته
 * • robots: مسیرهای پنل، API، سبد و وضعیت مسدودند (بدون محتوای ایندکس‌شدنی)
 */

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/** تاریخ ISO → YYYY-MM-DD (فرمت sitemap) */
function isoDate(value: string | null | undefined): string | null {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 10);
}

export function buildSeoRoutes() {
  const seo = new Hono<{ Bindings: Env }>();

  seo.get("/robots.txt", async (c) => {
    const s = await getSettings(c.env.DB).catch(() => null);
    const base = s?.siteUrl ?? "https://masi.gold";
    const body = [
      "User-agent: *",
      "Allow: /",
      "",
      "# پنل‌های مدیریت — هرگز ایندکس نشوند",
      "Disallow: /admin",
      "Disallow: /admin/",
      "Disallow: /owner",
      "Disallow: /owner/",
      "",
      "# API و صفحات عملیاتی",
      "Disallow: /api/",
      "Disallow: /cart",
      "Disallow: /status",
      "",
      `Sitemap: ${base}/sitemap.xml`,
      "",
    ].join("\n");
    return c.body(body, 200, {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    });
  });

  seo.get("/sitemap.xml", async (c) => {
    const db = c.env.DB;
    const [settings, products, categories] = await Promise.all([
      getSettings(db),
      listPublishedProducts(db, { limit: 500 }).catch(() => []),
      listCategories(db).catch(() => []),
    ]);
    const base = settings.siteUrl.replace(/\/$/, "");

    type Entry = { loc: string; priority: string; changefreq: string; lastmod?: string | null };
    const entries: Entry[] = [
      { loc: `${base}/`, priority: "1.0", changefreq: "daily" },
      { loc: `${base}/shop`, priority: "0.9", changefreq: "daily" },
      { loc: `${base}/custom-order`, priority: "0.7", changefreq: "monthly" },
      { loc: `${base}/about`, priority: "0.5", changefreq: "yearly" },
      { loc: `${base}/faq`, priority: "0.5", changefreq: "monthly" },
      { loc: `${base}/contact`, priority: "0.5", changefreq: "yearly" },
    ];

    for (const cat of categories) {
      entries.push({
        loc: `${base}/collections/${cat.slug}`,
        priority: "0.7",
        changefreq: "weekly",
      });
    }

    for (const p of products) {
      entries.push({
        loc: `${base}/products/${p.slug}`,
        priority: "0.8",
        changefreq: "weekly",
        lastmod: isoDate(p.updated_at),
      });
    }

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries
  .map((u) => {
    const parts = [`    <loc>${escapeXml(u.loc)}</loc>`];
    if (u.lastmod) parts.push(`    <lastmod>${u.lastmod}</lastmod>`);
    parts.push(`    <changefreq>${u.changefreq}</changefreq>`);
    parts.push(`    <priority>${u.priority}</priority>`);
    return `  <url>\n${parts.join("\n")}\n  </url>`;
  })
  .join("\n")}
</urlset>
`;
    return c.body(xml, 200, {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    });
  });

  return seo;
}
