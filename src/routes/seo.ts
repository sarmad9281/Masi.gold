import { Hono } from "hono";
import type { Env } from "../lib/types";
import { getSettings, listCategories, listPublishedProducts } from "../db";

/** robots.txt و sitemap.xml — سئوی پایه؛ در فاز ۵ کامل می‌شود */
export function buildSeoRoutes() {
  const seo = new Hono<{ Bindings: Env }>();

  seo.get("/robots.txt", async (c) => {
    const s = await getSettings(c.env.DB).catch(() => null);
    const base = s?.siteUrl ?? "https://masi.gold";
    const body = [
      "User-agent: *",
      "Allow: /",
      "Disallow: /status",
      "Disallow: /admin",
      "Disallow: /api/",
      "",
      `Sitemap: ${base}/sitemap.xml`,
      "",
    ].join("\n");
    return c.body(body, 200, { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" });
  });

  seo.get("/sitemap.xml", async (c) => {
    const db = c.env.DB;
    const [settings, products, categories] = await Promise.all([
      getSettings(db),
      listPublishedProducts(db, { limit: 100 }),
      listCategories(db),
    ]);
    const base = settings.siteUrl;
    const urls: { loc: string; priority: string }[] = [
      { loc: `${base}/`, priority: "1.0" },
      { loc: `${base}/shop`, priority: "0.9" },
      { loc: `${base}/about`, priority: "0.5" },
      { loc: `${base}/faq`, priority: "0.5" },
      { loc: `${base}/contact`, priority: "0.5" },
      { loc: `${base}/custom-order`, priority: "0.7" },
    ];
    for (const cat of categories) urls.push({ loc: `${base}/collections/${cat.slug}`, priority: "0.7" });
    for (const p of products) urls.push({ loc: `${base}/products/${p.slug}`, priority: "0.8" });

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${u.loc.replace(/&/g, "&amp;")}</loc><priority>${u.priority}</priority></url>`).join("\n")}
</urlset>`;
    return c.body(xml, 200, { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" });
  });

  return seo;
}
