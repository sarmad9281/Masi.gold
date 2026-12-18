import { Hono } from "hono";
import type { Env, SiteSettings } from "./lib/types";
import { Page } from "./components/layout";
import { formatWeightFa } from "./lib/weight";
import {
  countPublishedProducts,
  getDbStats,
  getPublishedProductBySlug,
  listCategories,
  listCategoriesWithCounts,
  listFeaturedProducts,
  listPublishedProducts,
  listRelatedProducts,
  pingDb,
} from "./db";
import { HomePage } from "./pages/home";
import type { ProductQuery } from "./db";
import { ShopPage, WEIGHT_RANGES, type ShopFilters } from "./pages/shop";
import { ProductPage } from "./pages/product";
import { absoluteImageUrl, absoluteOgImageUrl, ogImageDimensions, breadcrumbJsonLd, faqJsonLd, pageGraph, productJsonLd, simpleGraph } from "./lib/jsonld";
import { CollectionPage } from "./pages/collection";
import { AboutPage, ContactPage, CustomOrderPage, FAQS, FaqPage } from "./pages/static-pages";
import { CartPage } from "./pages/cart";
import { StatusPage } from "./pages/status";
import { NotFoundPage } from "./pages/not-found";
import { buildApi } from "./routes/api";
import { buildSeoRoutes } from "./routes/seo";
import { siteLockGuard } from "./lib/site-lock";
import { buildAdminLoginRoutes, buildAdminSetupRoutes } from "./routes/admin-login";
import { buildAdminRoutes } from "./routes/admin";
import { buildOwnerRoutes } from "./routes/owner";
import { buildAnalyticsRoutes } from "./routes/analytics";
import { getSettingsCached } from "./lib/settings-cache";
import { CREDIT_SETTINGS_FALLBACK } from "./lib/credit";
import { joinChunks, loadMedia, MEDIA_ID_RE } from "./lib/media";

/**
 * Masi.gold — Worker (phase 2: storefront)
 * Cloudflare Workers + Hono · D1 (Masigold-db / binding DB)
 * هیچ قیمتی — وزن با weight_soot.
 */

const app = new Hono<{ Bindings: Env }>();

const FALLBACK_SETTINGS: SiteSettings = {
  siteName: "Masi.gold",
  siteUrl: "https://Masi.webstudio1.workers.dev",
  whatsappNumber: "",
  instagram: "masi.gold",
  siteLocked: false,
  ...CREDIT_SETTINGS_FALLBACK,
};

async function settingsOrFallback(env: Env): Promise<SiteSettings> {
  try {
    // کش نسخه‌دار — تغییر از پنل کارفرما فوراً دیده می‌شود
    return await getSettingsCached(env);
  } catch {
    return FALLBACK_SETTINGS;
  }
}

/* ---------- هدرهای امنیتی ---------- */
app.use("*", async (c, next) => {
  await next();
  if (!c.res.headers.has("Cache-Control")) {
    c.res.headers.set("Cache-Control", "no-store");
  }
  c.res.headers.set("X-Content-Type-Options", "nosniff");
  c.res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  c.res.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  // X-Frame-Options عمداً تنظیم نمی‌شود تا پیش‌نمایش‌ها در iframe نمایش داده شوند.
});

/* ---------- قفل سایت (حالت تعمیرات) ---------- */
/* عمداً پیش از همه‌ی روت‌ها: صفحه‌ی تعمیرات باید روی هر مسیر عمومی و /admin
   اعمال شود، ولی /owner و دارایی‌های استاتیک آزاد بمانند. */
app.use("*", siteLockGuard());

/* ---------- سرو رسانه‌ی گالری (D1) ---------- */
/**
 * GET /media/:id — عکس آپلودی، **بایت‌به‌بایت** همان فایل انتخاب‌شده.
 * کش لبه: caches.default (همان کش CDN) — پاسخ immutable.
 * این روت عمومی است و مثل بقیه‌ی صفحات پشت قفل سایت است (سازگاری رفتار).
 */
app.get("/media/:id", async (c) => {
  const id = c.req.param("id");
  if (!MEDIA_ID_RE.test(id)) return c.notFound();

  const cache = caches.default;
  const cacheKey = c.req.raw;

  // ۱) کش لبه
  // نکته: پاسخ کش‌شده هدرهای **immutable** دارد و middleware امنیتی بالادست
  // نمی‌تواند هدرش را ست کند (TypeError: Can't modify immutable headers).
  // پس روی hit یک Response تازه با همان بدنه و هدرها می‌سازیم.
  const hit = await cache.match(cacheKey);
  if (hit) {
    return new Response(hit.body, {
      status: hit.status,
      headers: new Headers(hit.headers),
    });
  }

  // ۲) خواندن از D1
  const media = await loadMedia(c.env, id).catch(() => null);
  if (!media) return c.notFound();

  const body = joinChunks(media.chunks);

  // اگر ردیف و قطعه‌ها ناسازگار بودند، پاسخ خراب نفرست
  if (body.length !== media.byteSize) {
    console.error(`media ${id}: expected ${media.byteSize} bytes, got ${body.length}`);
    return c.notFound();
  }

  const response = new Response(body, {
    status: 200,
    headers: {
      "Content-Type": media.contentType,
      "Content-Length": String(media.byteSize),
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      // تصویر آپلودی سربرگ HTML نیست — جلوی فعال‌شدن slug/HTML را بگیر
      "Content-Disposition": "inline",
    },
  });

  // ۳) پر کردن کش لبه در پس‌زمینه
  c.executionCtx.waitUntil(cache.put(cacheKey, response.clone()));

  return response;
});

/* ---------- پنل‌ها (ورود پیش از نگهبان نقش) ---------- */
app.route("/", buildAdminLoginRoutes());
app.route("/", buildAdminSetupRoutes());
app.route("/api", buildAnalyticsRoutes());
app.route("/owner", buildOwnerRoutes());
app.route("/admin", buildAdminRoutes());

/* ---------- API و سئو ---------- */
app.route("/api", buildApi());
app.route("/", buildSeoRoutes());

/* ==================== خانه ==================== */
app.get("/", async (c) => {
  const db = c.env.DB;
  const settings = await settingsOrFallback(c.env);
  const [featured, newest, categories, featuredAll, total] = await Promise.all([
    listFeaturedProducts(db, 8).catch(() => []),
    listPublishedProducts(db, { limit: 8 }).catch(() => []),
    listCategoriesWithCounts(db).catch(() => []),
    listPublishedProducts(db, { limit: 3, featuredOnly: true }).catch(() => []),
    countPublishedProducts(db).catch(() => 0),
  ]);

  const heroProduct = featuredAll[0] ?? newest[0];

  return c.html(
    String(
      Page({
        title: settings.siteName,
        description:
          "Masi.gold — آتلیه پلاک‌های طلا. پلاک‌های دست‌ساز با خطاطی فارسی، عیار ۱۸ و وزن دقیق گرم و سوت. استعلام قیمت روز در واتساپ.",
        currentPath: "/",
        settings,
        jsonLd: simpleGraph(settings, [{ name: "خانه", path: "/" }]),
        body: HomePage({
          settings,
          heroProduct,
          featured,
          newest,
          categories,
          shelf: featured.slice(0, 3),
          totalProducts: total,
        }),
      }),
    ),
  );
});

/* ==================== فروشگاه ==================== */
app.get("/shop", async (c) => {
  const db = c.env.DB;
  const settings = await settingsOrFallback(c.env);

  const category = c.req.query("category")?.trim() || undefined;
  const search = c.req.query("search")?.trim() || undefined;
  const sortRaw = c.req.query("sort");
  const sort = sortRaw === "lightest" || sortRaw === "heaviest" || sortRaw === "newest" ? sortRaw : undefined;
  const weightRaw = c.req.query("weight");
  const weight = weightRaw === "light" || weightRaw === "mid" || weightRaw === "heavy" ? weightRaw : undefined;

  const filters: ShopFilters = {
    ...(category ? { category } : {}),
    ...(search ? { search } : {}),
    ...(sort ? { sort } : {}),
    ...(weight ? { weight } : {}),
  };

  const range = WEIGHT_RANGES[weight ?? "all"];
  const query: ProductQuery = {
    limit: 48,
    ...(category ? { categorySlug: category } : {}),
    ...(search ? { search } : {}),
    ...(sort ? { sort } : {}),
    ...(range.min !== undefined ? { weightMin: range.min } : {}),
    ...(range.max !== undefined ? { weightMax: range.max } : {}),
  };

  const [products, total, categories] = await Promise.all([
    listPublishedProducts(db, query).catch(() => []),
    countPublishedProducts(db, query).catch(() => 0),
    listCategories(db).catch(() => []),
  ]);

  const cat = category ? categories.find((x) => x.slug === category) : undefined;
  const pageTitle = cat ? `${cat.name_fa} — فروشگاه` : "فروشگاه";

  return c.html(
    String(
      Page({
        title: pageTitle,
        description: cat
          ? `${cat.name_fa} — ${cat.description ?? "کالکشن Masi"}. وزن دقیق، عیار ۱۸، استعلام قیمت روز در واتساپ.`
          : "فروشگاه Masi.gold — همه‌ی پلاک‌ها، گردن‌بندها و دستبندهای طلا با وزن دقیق گرم و سوت.",
        currentPath: "/shop",
        settings,
        jsonLd: simpleGraph(settings, [
          { name: "خانه", path: "/" },
          { name: "فروشگاه", path: "/shop" },
        ]),
        body: ShopPage({ settings, products, total, categories, filters }),
      }),
    ),
  );
});

/* ==================== صفحه محصول ==================== */
app.get("/products/:slug", async (c) => {
  const db = c.env.DB;
  const settings = await settingsOrFallback(c.env);
  const slug = c.req.param("slug");

  const found = await getPublishedProductBySlug(db, slug).catch(() => null);
  if (!found) {
    const page = Page({
      title: "محصول پیدا نشد",
      description: "محصول مورد نظر یافت نشد.",
      currentPath: c.req.path,
      settings,
      noIndex: true,
      body: NotFoundPage(settings),
    });
    return c.html(String(page), 404);
  }

  const related = await listRelatedProducts(db, found.product, 4).catch(() => []);

  return c.html(
    String(
      Page({
        title: `${found.product.title_fa} — ${formatWeightTitle(found.product.weight_soot)}`,
        description:
          found.product.description?.slice(0, 150) ??
          `${found.product.title_fa} — پلاک طلای دست‌ساز Masi با عیار ۱۸ و وزن ${formatWeightTitle(found.product.weight_soot)}.`,
        currentPath: `/products/${slug}`,
        settings,
        ogType: "product",
        /* og:image همیشه JPG است (خزنده‌ی واتساپ WebP را نمی‌خواند) و
           ابعادش از همان فایل ۱۲۰۰px می‌آید. JSON-LD پایین‌تر همان webp را
           نگه می‌دارد — گوگل webp را می‌فهمد و فایل سبک‌تری است. */
        ogImage: absoluteOgImageUrl(settings, found.product.image_path),
        ogImageWidth: ogImageDimensions(found.product.image_path)?.width,
        ogImageHeight: ogImageDimensions(found.product.image_path)?.height,
        jsonLd: pageGraph(settings, [
          breadcrumbJsonLd(settings, [
            { name: "خانه", path: "/" },
            { name: "فروشگاه", path: "/shop" },
            ...(found.product.category_name && found.product.category_slug
              ? [{ name: found.product.category_name, path: `/collections/${found.product.category_slug}` }]
              : []),
            { name: found.product.title_fa, path: `/products/${slug}` },
          ]),
          productJsonLd(found.product, settings, { categorySlug: found.product.category_slug }),
        ]),
        productId: found.product.id,
        body: ProductPage({ settings, product: found.product, images: found.images, related }),
      }),
    ),
  );
});

/** وزن برای عنوان صفحه — همان فرمت استاندارد UI */
const formatWeightTitle = formatWeightFa;

/* ==================== کالکشن ==================== */
app.get("/collections/:slug", async (c) => {
  const db = c.env.DB;
  const settings = await settingsOrFallback(c.env);
  const slug = c.req.param("slug");

  const categories = await listCategories(db).catch(() => []);
  const category = categories.find((x) => x.slug === slug);

  if (!category) {
    const page = Page({
      title: "کالکشن پیدا نشد",
      description: "کالکشن مورد نظر یافت نشد.",
      currentPath: c.req.path,
      settings,
      noIndex: true,
      body: NotFoundPage(settings),
    });
    return c.html(String(page), 404);
  }

  const products = await listPublishedProducts(db, { categorySlug: slug, limit: 48 }).catch(() => []);

  return c.html(
    String(
      Page({
        title: category.name_fa,
        description: category.description ?? `${category.name_fa} — کالکشن Masi.gold. وزن دقیق و استعلام قیمت روز در واتساپ.`,
        currentPath: `/collections/${slug}`,
        settings,
        ogImage: absoluteOgImageUrl(settings, products[0]?.image_path),
        ogImageWidth: ogImageDimensions(products[0]?.image_path)?.width,
        ogImageHeight: ogImageDimensions(products[0]?.image_path)?.height,
        jsonLd: pageGraph(settings, [
          breadcrumbJsonLd(settings, [
            { name: "خانه", path: "/" },
            { name: "فروشگاه", path: "/shop" },
            { name: category.name_fa, path: `/collections/${slug}` },
          ]),
          {
            "@type": "CollectionPage",
            "@id": `${settings.siteUrl}/collections/${slug}#collection`,
            name: category.name_fa,
            description: category.description ?? undefined,
            inLanguage: "fa-IR",
            isPartOf: { "@id": `${settings.siteUrl}/#website` },
          },
        ]),
        body: CollectionPage({ settings, category, products, allCategories: categories }),
      }),
    ),
  );
});

/* ==================== صفحات ثابت ==================== */
app.get("/about", async (c) => {
  const db = c.env.DB;
  const settings = await settingsOrFallback(c.env);
  const heroList = await listPublishedProducts(db, { limit: 1, featuredOnly: true }).catch(() => []);
  return c.html(
    String(
      Page({
        title: "درباره ما",
        description: "داستان Masi — آتلیه‌ی پلاک‌های طلا با خطاطی فارسی، ساخت دست و عیار ۱۸.",
        currentPath: "/about",
        settings,
        jsonLd: simpleGraph(settings, [
          { name: "خانه", path: "/" },
          { name: "درباره ما", path: "/about" },
        ]),
        body: AboutPage({ settings, hero: heroList[0] }),
      }),
    ),
  );
});

app.get("/faq", async (c) => {
  const settings = await settingsOrFallback(c.env);
  return c.html(
    String(
      Page({
        title: "سؤالات متداول",
        description: "پاسخ پرسش‌های رایج درباره‌ی اصالت، وزن گرم و سوت، ارسال و مرجوعی خرید از Masi.gold.",
        currentPath: "/faq",
        settings,
        jsonLd: pageGraph(settings, [
          breadcrumbJsonLd(settings, [
            { name: "خانه", path: "/" },
            { name: "سؤالات متداول", path: "/faq" },
          ]),
          faqJsonLd(FAQS),
        ]),
        body: FaqPage(),
      }),
    ),
  );
});

app.get("/contact", async (c) => {
  const settings = await settingsOrFallback(c.env);
  return c.html(
    String(
      Page({
        title: "تماس با ما",
        description: "راه‌های تماس با Masi.gold — واتساپ، اینستاگرام و فرم سفارش اختصاصی.",
        currentPath: "/contact",
        settings,
        jsonLd: simpleGraph(settings, [
          { name: "خانه", path: "/" },
          { name: "تماس با ما", path: "/contact" },
        ]),
        body: ContactPage({ settings }),
      }),
    ),
  );
});

app.get("/custom-order", async (c) => {
  const settings = await settingsOrFallback(c.env);
  return c.html(
    String(
      Page({
        title: "سفارش اختصاصی",
        description: "سفارش پلاک طلای اختصاصی از آتلیه Masi — طرح، خطاطی و وزن دلخواه، استعلام در واتساپ.",
        currentPath: "/custom-order",
        settings,
        jsonLd: simpleGraph(settings, [
          { name: "خانه", path: "/" },
          { name: "سفارش اختصاصی", path: "/custom-order" },
        ]),
        body: CustomOrderPage({ settings }),
      }),
    ),
  );
});

/* ==================== سبد استعلام (صفحه) ==================== */
app.get("/cart", async (c) => {
  const settings = await settingsOrFallback(c.env);
  // سبد در localStorage است؛ رندر اولیه سمت سرور انجام می‌شود و JS آن را کامل می‌کند
  return c.html(
    String(
      Page({
        title: "سبد استعلام",
        description: "سبد استعلام Masi — لیست محصولات انتخابی با وزن دقیق و پیام آماده‌ی واتساپ.",
        currentPath: "/cart",
        settings,
        noIndex: true,
        moduleScripts: ["/js/cart-page.js"],
        body: CartPage({ settings }),
      }),
    ),
  );
});

/* ==================== وضعیت زیرساخت ==================== */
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

/* ==================== ۴۰۴ ==================== */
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

/* ==================== خطای سراسری ==================== */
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
