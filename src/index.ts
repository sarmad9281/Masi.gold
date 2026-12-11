import { Hono } from "hono";
import type { Env } from "./lib/types";
import { Page } from "./components/layout";
import {
  getDbStats,
  getSettings,
  listCategories,
  listFeaturedProducts,
  listPublishedProducts,
  pingDb,
} from "./db";
import { FoundationHome } from "./pages/foundation";
import { StatusPage } from "./pages/status";
import { NotFoundPage } from "./pages/not-found";
import { buildApi } from "./routes/api";
import { buildSeoRoutes } from "./routes/seo";
import type { SiteSettings } from "./lib/types";

/**
 * Masi.gold — Worker
 * Cloudflare Workers + Hono · D1 (Masigold-db / binding DB)
 * فاز ۱: زیرساخت، لی‌اوت RTL، سیستم طراحی، مایگریشن‌ها، صفحه وضعیت.
 */

const app = new Hono<{ Bindings: Env }>();

const FALLBACK_SETTINGS: SiteSettings = {
  siteName: "Masi.gold",
  siteUrl: "https://masi.gold",
  whatsappNumber: "",
  instagram: "masi.gold",
};

/** خواندن تنظیمات با fallback تا خطای D1 کل صفحه را از کار نیندازد */
async function settingsOrFallback(env: Env): Promise<SiteSettings> {
  try {
    return await getSettings(env.DB);
  } catch {
    return FALLBACK_SETTINGS;
  }
}

// ---------- هدرهای امنیتی پایه ----------
app.use("*", async (c, next) => {
  await next();
  c.res.headers.set("X-Content-Type-Options", "nosniff");
  c.res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  // X-Frame-Options عمداً تنظیم نشده — پیش‌نمایش‌ها در iframe نمایش داده می‌شوند.
  c.res.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
});

// ---------- API و سئو ----------
app.route("/api", buildApi());
app.route("/", buildSeoRoutes());

// ---------- صفحه اصلی (پیش‌نمایش پایه فاز ۱ + داده واقعی D1) ----------
app.get("/", async (c) => {
  const db = c.env.DB;
  const settings = await settingsOrFallback(c.env);
  const [products, featured, categories] = await Promise.all([
    listPublishedProducts(db, { limit: 8 }).catch(() => []),
    listFeaturedProducts(db, 4).catch(() => []),
    listCategories(db).catch(() => []),
  ]);
  return c.html(
    String(
      Page({
        title: settings.siteName,
        description:
          "Masi.gold — پلاک‌های طلا با اجرت دست‌ساز و اصالت ایرانی. مشاهده محصولات و استعلام قیمت روز در واتساپ.",
        currentPath: "/",
        settings,
        body: FoundationHome(settings, { products, featured, categories }),
      }),
    ),
  );
});

// ---------- صفحه وضعیت زیرساخت (تست اتصال D1) ----------
app.get("/status", async (c) => {
  const db = c.env.DB;
  const dbOk = await pingDb(db);
  const settings = await settingsOrFallback(c.env);

  let stats = { products: 0, categories: 0, images: 0, settings: 0 };
  let sample: Awaited<ReturnType<typeof listPublishedProducts>> = [];
  const schema: { table: string; ok: boolean }[] = [];
  const TABLES = ["categories", "products", "product_images", "settings", "admin_users"];

  if (dbOk) {
    stats = await getDbStats(db);
    sample = await listPublishedProducts(db, { limit: 4 }).catch(() => []);
    for (const table of TABLES) {
      try {
        await db.prepare(`SELECT 1 FROM ${table} LIMIT 1`).all();
        schema.push({ table, ok: true });
      } catch {
        schema.push({ table, ok: false });
      }
    }
  } else {
    for (const table of TABLES) schema.push({ table, ok: false });
  }

  const cfMeta = c.env as unknown as { CF_VERSION_METADATA?: { id?: string } };
  const commit = cfMeta.CF_VERSION_METADATA?.id ?? "local-dev";
  const categories = dbOk ? await listCategories(db).catch(() => []) : [];

  return c.html(
    String(
      Page({
        title: "وضعیت زیرساخت",
        description: "وضعیت اتصال Worker به D1 و آماده‌بودن پایه‌ی Masi.gold.",
        currentPath: "/status",
        settings,
        noIndex: true,
        body: StatusPage({
          settings,
          dbOk,
          stats,
          sample,
          schema: [...schema, { table: `categories (${categories.length})`, ok: dbOk }],
          commit,
        }),
      }),
    ),
  );
});

// ---------- مسیرهای آماده برای فازهای بعدی (placeholder، نه ۴۰۴) ----------
const COMING_SOON: Record<string, { title: string; text: string }> = {
  "/shop": { title: "فروشگاه", text: "کاتالوگ کامل محصولات با فیلتر وزن و دسته در فاز ۲ فعال می‌شود." },
  "/cart": { title: "سبد استعلام", text: "سبد استعلام و ساخت پیام واتساپ در فاز ۳ فعال می‌شود." },
  "/custom-order": { title: "سفارش اختصاصی", text: "فرم سفارش اختصاصی در فاز ۲ فعال می‌شود." },
  "/about": { title: "درباره ما", text: "داستان برند در فاز ۲ تکمیل می‌شود." },
  "/faq": { title: "سؤالات متداول", text: "پاسخ پرسش‌های رایج در فاز ۲ تکمیل می‌شود." },
  "/contact": { title: "تماس با ما", text: "راه‌های ارتباطی کامل در فاز ۲ تکمیل می‌شود." },
};

for (const [path, meta] of Object.entries(COMING_SOON)) {
  app.get(path, async (c) => {
    const settings = await settingsOrFallback(c.env);
    const waHref = /^\d{8,15}$/.test(settings.whatsappNumber) ? `https://wa.me/${settings.whatsappNumber}` : "/contact";
    return c.html(
      String(
        Page({
          title: meta.title,
          description: meta.text,
          currentPath: path,
          settings,
          noIndex: true,
          body: `<div class="container container-narrow status-page">
            <span class="eyebrow">در حال آماده‌سازی</span>
            <h1 style="margin-block:var(--sp-3) var(--sp-3)">${meta.title}</h1>
            <p class="text-muted" style="max-inline-size:30rem">${meta.text}</p>
            <div class="hero__actions" style="margin-block-start:var(--sp-6)">
              <a class="btn btn-primary" href="/">بازگشت به خانه</a>
              <a class="btn btn-secondary" href="${waHref}">استعلام در واتساپ</a>
            </div>
          </div>`,
        }),
      ),
    );
  });
}

// ---------- ۴۰۴ اختصاصی ----------
app.notFound(async (c) => {
  const settings = await settingsOrFallback(c.env);
  const page = Page({
    title: "صفحه پیدا نشد",
    description: "صفحه‌ی مورد نظر یافت نشد.",
    currentPath: c.req.path,
    settings,
    noIndex: true,
    body: NotFoundPage(settings),
  });
  return c.html(String(page), 404);
});

// ---------- خطای سراسری ----------
app.onError((err, c) => {
  console.error("Unhandled error:", err);
  return c.html(
    `<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><title>خطا</title>
     <meta name="viewport" content="width=device-width, initial-scale=1">
     <link rel="stylesheet" href="/css/tokens.css"><link rel="stylesheet" href="/css/base.css">
     </head><body><div class="container status-page"><h1>خطای موقت</h1>
     <p class="text-muted">مشکلی پیش آمد. لطفاً چند لحظه بعد دوباره تلاش کنید.</p>
     <a class="btn btn-primary" href="/">بازگشت به خانه</a></div></body></html>`,
    500,
  );
});

export default app;
