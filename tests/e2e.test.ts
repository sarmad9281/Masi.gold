/**
 * تست‌های یکپارچه‌ی Worker — روی سرور واقعی wrangler dev (پورت ۸۷۸۷)
 * اجرا: npm run dev  (در ترمینال دیگر)  +  npm run test:e2e
 *
 * اگر سرور بالا نباشد، تست‌ها skip می‌شوند تا CI سبک بماند.
 */
import { describe, expect, it, beforeAll } from "vitest";

const BASE = process.env.E2E_BASE_URL ?? "http://127.0.0.1:8787";
let serverUp = false;

async function get(path: string): Promise<{ status: number; text: string; headers: Headers }> {
  const res = await fetch(BASE + path, { redirect: "manual" });
  return { status: res.status, text: await res.text(), headers: res.headers };
}

beforeAll(async () => {
  try {
    const res = await fetch(BASE + "/api/health", { signal: AbortSignal.timeout(3000) });
    serverUp = res.ok;
  } catch {
    serverUp = false;
  }
  if (!serverUp) console.warn(`⚠ سرور محلی روی ${BASE} بالا نیست — تست‌های e2e رد شدند.`);
});

describe("Worker + D1 — e2e", () => {
  it("health endpoint reports D1 connected", async () => {
    if (!serverUp) return;
    const { status, text } = await get("/api/health");
    expect(status).toBe(200);
    const body = JSON.parse(text) as { ok: boolean; db: string };
    expect(body.ok).toBe(true);
    expect(body.db).toBe("connected");
  });

  it("renders the home page with RTL, Persian and no price", async () => {
    if (!serverUp) return;
    const { status, text, headers } = await get("/");
    expect(status).toBe(200);
    expect(headers.get("cache-control")).toBe("no-store");
    expect(text).toContain('dir="rtl"');
    expect(text).toContain('lang="fa"');
    expect(text).toContain("Masi.gold");
    // هیچ قیمتی
    expect(text).not.toMatch(/\bprice\b/i);
    expect(text).not.toContain("تومان");
    expect(text).not.toContain("ریال");
  });

  it("product page is not stored in browser cache", async () => {
    if (!serverUp) return;
    const { status, headers } = await get("/products/plaque-ghalb-1");
    expect(status).toBe(200);
    expect(headers.get("cache-control")).toBe("no-store");
  });

  it("serves every product with a Persian weight badge", async () => {
    if (!serverUp) return;
    const { text } = await get("/api/products");
    const body = JSON.parse(text) as { items: { weight_soot: number; weight_fa: string }[] };
    expect(body.items.length).toBeGreaterThan(0);
    for (const item of body.items) {
      expect(Number.isInteger(item.weight_soot)).toBe(true);
      expect(item.weight_soot).toBeGreaterThan(0);
      expect(item.weight_fa).toMatch(/[۰-۹]/);
      expect(item.weight_fa).toMatch(/گرم|سوت/);
    }
  });

  it("formats the standard examples exactly as the spec", async () => {
    if (!serverUp) return;
    const { text } = await get("/api/products");
    const body = JSON.parse(text) as { items: { weight_soot: number; weight_fa: string }[] };
    const byWeight = new Map(body.items.map((i) => [i.weight_soot, i.weight_fa]));
    if (byWeight.has(1750)) expect(byWeight.get(1750)).toBe("۱ گرم و ۷۵۰ سوت");
    if (byWeight.has(2000)) expect(byWeight.get(2000)).toBe("۲ گرم");
    if (byWeight.has(750)) expect(byWeight.get(750)).toBe("۷۵۰ سوت");
  });

  it("status page shows migrations applied against D1", async () => {
    if (!serverUp) return;
    const { status, text } = await get("/status");
    expect(status).toBe(200);
    expect(text).toContain("Masigold-db");
    expect(text).toContain("5770911f-b404-4309-8d15-7ceebe33b6c8");
    for (const table of ["categories", "products", "product_images", "settings", "admin_users"]) {
      expect(text).toContain(table);
    }
    expect(text).not.toContain("check-bad");
  });

  it("serves local fonts and versioned CSS", async () => {
    if (!serverUp) return;
    for (const path of ["/fonts/Vazirmatn-Variable.woff2", "/fonts/Estedad-Variable.woff2", "/css/tokens.css", "/js/app.js"]) {
      const res = await fetch(BASE + path);
      expect(res.status, path).toBe(200);
      expect(Number(res.headers.get("content-length") ?? "1")).toBeGreaterThan(0);
    }
  });

  it("sets immutable cache headers on fonts", async () => {
    if (!serverUp) return;
    const res = await fetch(BASE + "/fonts/Vazirmatn-Variable.woff2");
    expect(res.headers.get("cache-control") ?? "").toMatch(/immutable|max-age/);
  });

  it("returns a custom 404 page", async () => {
    if (!serverUp) return;
    const { status, text, headers } = await get("/this-does-not-exist");
    expect(status).toBe(404);
    expect(headers.get("cache-control")).toBe("no-store");
    expect(text).toContain("۴۰۴");
    expect(text).toContain('dir="rtl"');
  });

  it("exposes sitemap and robots with the site url from settings", async () => {
    if (!serverUp) return;
    const robots = await get("/robots.txt");
    expect(robots.status).toBe(200);
    expect(robots.text).toContain("Sitemap:");
    const sitemap = await get("/sitemap.xml");
    expect(sitemap.status).toBe(200);
    expect(sitemap.text).toContain("<urlset");
    expect(sitemap.text).toContain("/products/");
  });

  it("never leaks a placeholder whatsapp link when the number is unset", async () => {
    if (!serverUp) return;
    const { text } = await get("/api/settings/public");
    const s = JSON.parse(text) as { whatsapp_number: string };
    if (!s.whatsapp_number) {
      const home = await get("/");
      expect(home.text).not.toMatch(/wa\.me\/989120000000/);
    }
  });

  it("does not allow framing to be blocked (preview compatibility)", async () => {
    if (!serverUp) return;
    const res = await fetch(BASE + "/");
    expect(res.headers.get("x-frame-options")).toBeNull();
  });

  it("security headers present", async () => {
    if (!serverUp) return;
    const res = await fetch(BASE + "/");
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    expect(res.headers.get("referrer-policy")).toBe("strict-origin-when-cross-origin");
  });

  /* ---------------- فاز ۳: سبد و واتساپ ---------------- */

  it("cart page ships the shared module bundles (message + weight)", async () => {
    if (!serverUp) return;
    const { status, text } = await get("/cart");
    expect(status).toBe(200);
    // اسکریپت ماژول سبد (فرمت پیام مشترک با Worker)
    expect(text).toContain('type="module"');
    expect(text).toContain("cart-page.js");
    // تنظیمات لازم برای ساخت لینک مطلق و پیام
    expect(text).toMatch(/data-site-url="https?:\/\/[^"]+"/);
    expect(text).toContain("data-wa-number=");
    // وزن کل و تعداد در پوسته‌ی SSR وجود دارند (JS پر می‌کند)
    expect(text).toContain("data-cart-total-weight");
    expect(text).toContain("data-cart-total-qty");
    // دکمه کپی جایگزین
    expect(text).toContain("data-cart-copy");
    expect(text).toContain("کپی متن استعلام");
  });

  it("cart page has no price anywhere", async () => {
    if (!serverUp) return;
    const { text } = await get("/cart");
    expect(text).not.toMatch(/تومان|ریال/);
    expect(text).not.toMatch(/data-cart-total-price/);
  });

  it("serves the generated whatsapp module with the spec template", async () => {
    if (!serverUp) return;
    const { status, text, headers } = await get("/js/whatsapp.js");
    expect(status).toBe(200);
    expect(headers.get("content-type") ?? "").toMatch(/javascript/);
    // قالب باید در ماژول خروجی باشد (ساخته‌شده از منبع مشترک)
    expect(text).toContain("buildQuoteMessage");
    expect(text).toContain("products/");
  });

  it("serves the generated weight module", async () => {
    if (!serverUp) return;
    const { status, text } = await get("/js/weight-core.js");
    expect(status).toBe(200);
    expect(text).toContain("formatWeightFa");
    expect(text).toContain("SOOT_PER_GRAM");
  });

  it("PDP whatsapp CTA includes the product link and weight (or falls back to contact)", async () => {
    if (!serverUp) return;
    const { status, text } = await get("/products/plaque-ghalb-1");
    expect(status).toBe(200);
    // توجه: از فاز ۷ لینک واتساپ سازنده هم در برگه‌ی فوتر هست و text= ندارد؛
    // پس باید همان لینک CTA محصول (که query «text» دارد) را انتخاب کنیم.
    const ctaHref = [...text.matchAll(/href="(https:\/\/wa\.me\/[^"]+)"/g)]
      .map((m) => m[1] ?? "")
      .find((href) => href.includes("text="));

    if (ctaHref) {
      const decoded = decodeURIComponent(ctaHref.replace(/&amp;/g, "&"));
      expect(decoded).toContain("/products/plaque-ghalb-1");
      expect(decoded).toContain("وزن:");
    } else {
      // بدون شماره: محافظ → صفحه تماس
      expect(text).toContain('href="/contact"');
    }
  });

  /* ---------------- فاز ۴: پنل‌های مدیریت ---------------- */

  it("admin panels redirect to their own login when unauthenticated", async () => {
    if (!serverUp) return;
    const admin = await get("/admin");
    expect([301, 302, 303]).toContain(admin.status);
    expect(admin.headers.get("location") ?? "").toContain("/admin/login");

    const owner = await get("/owner");
    expect([301, 302, 303]).toContain(owner.status);
    expect(owner.headers.get("location") ?? "").toContain("/owner/login");
  });

  it("both login pages are reachable and carry no price", async () => {
    if (!serverUp) return;
    for (const path of ["/admin/login", "/owner/login"]) {
      const { status, text } = await get(path);
      expect(status).toBe(200);
      expect(text).not.toMatch(/تومان|ریال/);
      expect(text).toContain('name="username"');
      expect(text).toContain('name="password"');
      // عنوان نقش درست
      expect(text).toContain(path.startsWith("/owner") ? "پنل مالک" : "پنل کارفرما");
    }
  });

  it("login pages are noindex and never expose password hashes", async () => {
    if (!serverUp) return;
    const { text } = await get("/admin/login");
    expect(text).toContain("noindex");
    expect(text).not.toContain("pbkdf2$");
    expect(text).not.toContain("password_hash");
  });

  it("rejects login with an unknown user and gives a generic error", async () => {
    if (!serverUp) return;
    const res = await fetch(BASE + "/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ username: "no-such-user", password: "Whatever123" }),
      redirect: "manual",
    });
    // صفحه‌ی ورود با خطا (۲۰۰) — نه ریدایرکت
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain("نام کاربری یا رمز عبور اشتباه است");
    // هیچ جزئیاتی درباره‌ی وجود/عدم وجود کاربر
    expect(html).not.toContain("کاربر پیدا نشد");
    expect(html).not.toContain("no-such-user not found");
  });

  it("rejects JSON bodies on the login endpoint (form-only)", async () => {
    if (!serverUp) return;
    const res = await fetch(BASE + "/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: "client", password: "x" }),
      redirect: "manual",
    });
    expect(res.status).toBe(400);
  });

  it("analytics beacon always answers 204 and rejects unknown kinds silently", async () => {
    if (!serverUp) return;
    const ok = await fetch(BASE + "/api/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "view", path: "/" }),
    });
    expect(ok.status).toBe(204);

    const bad = await fetch(BASE + "/api/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "purchase", path: "/" }),
    });
    expect(bad.status).toBe(204);

    const garbage = await fetch(BASE + "/api/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "not json",
    });
    expect(garbage.status).toBe(204);
  });

  it("serves the admin stylesheet and scripts", async () => {
    if (!serverUp) return;
    for (const path of ["/css/admin.css", "/js/admin-shell.js", "/js/admin-login.js", "/js/analytics.js"]) {
      const { status } = await get(path);
      expect(status).toBe(200);
    }
  });

  it("public pages include the analytics beacon", async () => {
    if (!serverUp) return;
    const { text } = await get("/");
    expect(text).toContain("/js/analytics.js");
  });

  /* ---------------- فاز ۵: سئو و لانچ ---------------- */

  it("every public page has a valid, unescaped JSON-LD graph", async () => {
    if (!serverUp) return;
    for (const path of ["/", "/shop", "/about", "/faq", "/contact", "/custom-order", "/products/plaque-ghalb-1"]) {
      const { text } = await get(path);
      const match = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(text);
      expect(match, `missing JSON-LD on ${path}`).toBeTruthy();
      const raw = match?.[1] ?? "";
      // نباید HTML-escape شده باشد
      expect(raw).not.toContain("&quot;");
      const parsed = JSON.parse(raw);
      expect(parsed["@context"]).toBe("https://schema.org");
      const types = parsed["@graph"].map((n: { "@type": string }) => n["@type"]);
      expect(types).toContain("Organization");
      expect(types).toContain("WebSite");
    }
  });

  it("product JSON-LD is type Product with integer soot weight and no price", async () => {
    if (!serverUp) return;
    const { text } = await get("/products/plaque-ghalb-1");
    const raw = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(text)?.[1] ?? "";
    expect(raw).not.toBe("");
    const graph = JSON.parse(raw)["@graph"];
    const product = graph.find((n: { "@type": string }) => n["@type"] === "Product");
    expect(product).toBeTruthy();
    expect(product.weight.value).toBe(1750);
    expect(product.weight.unitText).toBe("۱ گرم و ۷۵۰ سوت");
    expect(Number.isInteger(product.weight.value)).toBe(true);
    expect(raw.toLowerCase()).not.toContain("price");
    expect(raw).not.toContain("offers");
  });

  it("faq page exposes FAQPage structured data", async () => {
    if (!serverUp) return;
    const { text } = await get("/faq");
    const raw = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(text)?.[1] ?? "";
    expect(raw).not.toBe("");
    const types = JSON.parse(raw)["@graph"].map((n: { "@type": string }) => n["@type"]);
    expect(types).toContain("FAQPage");
  });

  it("every public page carries og:image and canonical", async () => {
    if (!serverUp) return;
    for (const path of ["/", "/shop", "/about", "/products/plaque-ghalb-1"]) {
      const { text } = await get(path);
      expect(text, `og:image missing on ${path}`).toContain('property="og:image"');
      expect(text).toContain('name="twitter:image"');
      expect(text, `canonical missing on ${path}`).toContain('rel="canonical"');
      expect(text).toContain('og:locale" content="fa_IR"');
    }
  });

  it("og:image is always JPG on the live domain (whatsapp preview)", async () => {
    if (!serverUp) return;
    for (const path of ["/", "/shop", "/about", "/products/plaque-ghalb-1"]) {
      const { text } = await get(path);
      const og = /<meta property="og:image" content="([^"]+)">/.exec(text)?.[1];
      expect(og, `og:image missing on ${path}`).toBeTruthy();
      // خزنده‌ی واتساپ webp را نمی‌خواند
      expect(og, `og:image is not jpg on ${path}: ${og}`).toMatch(/\.jpg$/);
      expect(og, `og:image still webp on ${path}`).not.toContain(".webp");
      // دامنه‌ی بدون DNS نباید در پیش‌نمایش باشد
      expect(og, `og:image uses dead domain on ${path}: ${og}`).toContain(
        "Masi.webstudio1.workers.dev",
      );
      expect(og).not.toContain("masi.gold/");
    }
  });

  it("og:image carries width and height (stable whatsapp card)", async () => {
    if (!serverUp) return;
    for (const path of ["/", "/products/plaque-ghalb-1"]) {
      const { text } = await get(path);
      const w = /<meta property="og:image:width" content="(\d+)">/.exec(text)?.[1];
      const h = /<meta property="og:image:height" content="(\d+)">/.exec(text)?.[1];
      expect(w, `og:image:width missing on ${path}`).toBeTruthy();
      expect(h, `og:image:height missing on ${path}`).toBeTruthy();
      expect(Number(w)).toBeGreaterThanOrEqual(600);
      expect(Number(h)).toBeGreaterThanOrEqual(315);
      expect(text).toContain('property="og:image:type" content="image/jpeg"');
    }
  });

  it("product page og:image points at the product jpg, not the generic card", async () => {
    if (!serverUp) return;
    const { text } = await get("/products/plaque-ghalb-1");
    const og = /<meta property="og:image" content="([^"]+)">/.exec(text)?.[1] ?? "";
    expect(og).toContain("/images/products/plaque-ghalb-1/01-1200.jpg");
    expect(og).not.toContain("og-default");
  });

  it("home page uses the 1200x630 brand card", async () => {
    if (!serverUp) return;
    const { text } = await get("/");
    expect(text).toContain("/images/og-default.jpg");
    expect(text).toContain('property="og:image:width" content="1200"');
    expect(text).toContain('property="og:image:height" content="630"');
  });

  it("og:url and canonical use the workers.dev domain with no double slash", async () => {
    if (!serverUp) return;
    for (const path of ["/", "/shop", "/products/plaque-ghalb-1"]) {
      const { text } = await get(path);
      const ogUrl = /<meta property="og:url" content="([^"]+)">/.exec(text)?.[1] ?? "";
      const canonical = /<link rel="canonical" href="([^"]+)">/.exec(text)?.[1] ?? "";
      const pairs: [string, string][] = [
        ["og:url", ogUrl],
        ["canonical", canonical],
      ];
      for (const [label, url] of pairs) {
        expect(url, `${label} missing on ${path}`).toBeTruthy();
        expect(url, `${label} uses dead domain: ${url}`).toContain("Masi.webstudio1.workers.dev");
        expect(url, `${label} has double slash: ${url}`).not.toMatch(/[^:]\/\//);
        // بدون اسلش انتها (به‌جز ریشه که فقط دامنه است)
        if (path !== "/") expect(url.endsWith("/"), `${label} trailing slash: ${url}`).toBe(false);
      }
    }
  });

  it("product jpg actually downloads and is a real JPEG", async () => {
    if (!serverUp) return;
    const res = await fetch(BASE + "/images/products/plaque-ghalb-1/01-1200.jpg");
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type") ?? "").toContain("image/jpeg");
    const buf = new Uint8Array(await res.arrayBuffer());
    // امضای JPEG
    expect([...buf.slice(0, 3)]).toEqual([0xff, 0xd8, 0xff]);
    expect(buf.byteLength).toBeGreaterThan(10_000);
  });

  it("serves a valid sitemap including products and collections", async () => {
    if (!serverUp) return;
    const { status, text } = await get("/sitemap.xml");
    expect(status).toBe(200);
    expect(text).toContain("<urlset");
    expect(text).toContain("/products/plaque-ghalb-1");
    expect(text).toContain("/collections/plaque");
    expect(text).toContain("<changefreq>");
    // تعداد URLها منطقی است
    const urls = text.match(/<url>/g) ?? [];
    expect(urls.length).toBeGreaterThanOrEqual(10);
  });

  it("robots.txt blocks panels and points to the sitemap", async () => {
    if (!serverUp) return;
    const { text } = await get("/robots.txt");
    expect(text).toContain("Disallow: /admin");
    expect(text).toContain("Disallow: /owner");
    expect(text).toContain("Disallow: /api/");
    expect(text).toMatch(/Sitemap: https?:\/\/.*\/sitemap\.xml/);
  });

  it("serves the OG share image as JPG (whatsapp crawler cannot read webp)", async () => {
    if (!serverUp) return;
    const res = await fetch(BASE + "/images/og-default.jpg");
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type") ?? "").toContain("image/jpeg");
  });

  it("all product images declare alt text", async () => {
    if (!serverUp) return;
    for (const path of ["/", "/shop", "/collections/plaque", "/products/plaque-ghalb-1"]) {
      const { text } = await get(path);
      const imgs = text.match(/<img[^>]*>/g) ?? [];
      for (const tag of imgs) {
        expect(tag, `img without alt on ${path}: ${tag.slice(0, 60)}`).toContain("alt=");
      }
    }
  });

  it("pages ship self-hosted subset fonts, not Google Fonts", async () => {
    if (!serverUp) return;
    const { text } = await get("/");
    expect(text).toContain("/fonts/Vazirmatn-Variable.woff2");
    expect(text).toContain('rel="preload"');
    expect(text).not.toContain("fonts.googleapis.com");
  });

  it("og:image:alt never repeats the site name", async () => {
    if (!serverUp) return;
    for (const path of ["/", "/shop", "/about", "/contact"]) {
      const { text } = await get(path);
      const alt = /<meta property="og:image:alt" content="([^"]*)">/.exec(text)?.[1] ?? "";
      expect(alt.length).toBeGreaterThan(10);
      expect(alt, `duplicated site name on ${path}: ${alt}`).not.toContain("Masi.gold — Masi.gold");
    }
  });

  /* ---------------- فاز ۶: رسانه‌ی گالری ---------------- */

  it("media route rejects malformed ids with 404", async () => {
    if (!serverUp) return;
    for (const id of ["not-a-uuid", "123", "..%2Fetc%2Fpasswd", "1b4e28ba-2fa1-11d2-883f-0016d3cca42"]) {
      const res = await fetch(`${BASE}/media/${id}`);
      expect(res.status, id).toBe(404);
    }
  });

  it("unknown but valid uuid returns 404", async () => {
    if (!serverUp) return;
    const res = await fetch(`${BASE}/media/00000000-0000-0000-0000-000000000000`);
    expect(res.status).toBe(404);
  });

  it("serves uploaded gallery media byte-for-byte with immutable cache", async () => {
    if (!serverUp) return;
    // یک رسانه‌ی واقعی از پایگاه محلی انتخاب کن (اگر آپلودی وجود دارد)
    const health = await fetch(`${BASE}/api/health`);
    expect(health.ok).toBe(true);

    const probe = await fetch(`${BASE}/media/00000000-0000-0000-0000-000000000000`);
    expect(probe.status).toBe(404);

    // مسیر رسانه از صفحه‌ی محصول خوانده می‌شود (آپلود گالری روی PDP دیده می‌شود)
    const { text } = await get("/products/plaque-ghalb-1");
    const m = /\/media\/([0-9a-f-]{36})/.exec(text);
    if (!m) {
      console.warn("⚠ هیچ رسانه‌ی آپلودی روی PDP نیست — تست سرو رسانه رد شد.");
      return;
    }

    const res = await fetch(`${BASE}/media/${m[1]}`);
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control") ?? "").toContain("immutable");
    expect(res.headers.get("content-type") ?? "").toMatch(/^image\//);
    const declared = Number(res.headers.get("content-length"));
    const bytes = new Uint8Array(await res.arrayBuffer());
    expect(bytes.length).toBe(declared);
    expect(bytes.length).toBeGreaterThan(0);
    expect(bytes.length).toBeLessThan(2_000_000 * 26); // زیر سقف چندقطعه‌ای

    // magic bytes باید تصویر واقعی باشند (نه HTML یا فایل جعلی)
    const isPng = bytes[0] === 0x89 && bytes[1] === 0x50;
    const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8;
    const isWebp = bytes[0] === 0x52 && bytes[1] === 0x49;
    const isGif = bytes[0] === 0x47 && bytes[1] === 0x49;
    expect(isPng || isJpeg || isWebp || isGif).toBe(true);
  });

  it("admin product form offers a gallery file picker without capture", async () => {
    if (!serverUp) return;
    const res = await fetch(`${BASE}/admin/products/new`, { redirect: "manual" });
    // بدون ورود → ریدایرکت به لاگین؛ اگر محافظت نداشت، HTML را بررسی کن
    if (res.status !== 200) {
      expect([302, 303]).toContain(res.status);
      return;
    }
    const html = await res.text();
    expect(html).toContain('type="file"');
    expect(html).toContain('accept="image/*"');
    expect(html).toContain('enctype="multipart/form-data"');
    expect(html).not.toContain("capture=");
    expect(html).not.toContain('name="new_image_path"');
  });

  it("no price leaks on the media-bearing product page", async () => {
    if (!serverUp) return;
    const { text } = await get("/products/plaque-ghalb-1");
    expect(text).not.toMatch(/\bprice\b/i);
    expect(text).not.toContain("تومان");
    expect(text).not.toContain("ریال");
  });

  it("media route survives repeated cache hits (immutable-header regression)", async () => {
    if (!serverUp) return;
    const { text } = await get("/products/plaque-ghalb-1");
    const m = /\/media\/([0-9a-f-]{36})/.exec(text);
    if (!m) {
      console.warn("⚠ هیچ رسانه‌ی آپلودی روی PDP نیست — تست کش رد شد.");
      return;
    }

    // بار دوم و سوم از کش لبه می‌آید — قبلاً اینجا ۵۰۰ می‌داد چون هدرهای
    // پاسخ کش‌شده immutable است و middleware امنیتی نمی‌توانست ست کند.
    const bodies: Uint8Array[] = [];
    for (let i = 0; i < 3; i++) {
      const res = await fetch(`${BASE}/media/${m[1]}`);
      expect(res.status, `request #${i + 1}`).toBe(200);
      const bytes = new Uint8Array(await res.arrayBuffer());
      expect(bytes.length).toBeGreaterThan(0);
      bodies.push(bytes);
      // هدر امنیتی باید روی پاسخ کش‌شده هم حاضر باشد
      expect(res.headers.get("x-content-type-options")).toBe("nosniff");
      expect(res.headers.get("cache-control") ?? "").toContain("immutable");
    }

    // همه‌ی پاسخ‌ها بایت‌به‌بایت یکسان
    expect(bodies[1]).toEqual(bodies[0]);
    expect(bodies[2]).toEqual(bodies[0]);
  });

  /* ---------------- فاز ۷: جمله‌ی سازنده و برگه‌ی ارتباطات ---------------- */

  it("footer carries the credit line as a button with dialog controls", async () => {
    if (!serverUp) return;
    const { status, text } = await get("/");
    expect(status).toBe(200);
    // دکمه (نه لینک بی‌مقصد) با ARIA درست
    expect(text).toContain('class="footer-credit"');
    expect(text).toContain('data-credit-open');
    expect(text).toContain('aria-expanded="false"');
    expect(text).toContain('aria-controls="credit-sheet"');
    expect(text).toContain('aria-haspopup="dialog"');
  });

  it("credit sheet markups exists with dialog semantics and the Persian title", async () => {
    if (!serverUp) return;
    const { text } = await get("/");
    expect(text).toContain('id="credit-sheet"');
    expect(text).toContain('role="dialog"');
    expect(text).toContain('aria-modal="true"');
    expect(text).toContain('aria-labelledby="credit-sheet-title"');
    expect(text).toContain("راه‌های ارتباطی سازنده سایت");
    // قاعده رویدادها در همه‌ی صفحات پس از حذف/پنهان‌کردن جمله هم باید بماند
    expect(text).toContain("/js/credit-sheet.js");
  });

  it("credit links are absolute, safe schemes, and open in a new tab", async () => {
    if (!serverUp) return;
    const { text } = await get("/");
    const links = [...text.matchAll(/<a class="credit-sheet-link" href="([^"]+)"([^>]*)>/g)];
    expect(links.length).toBeGreaterThan(0);

    for (const [, hrefRaw, extraRaw] of links) {
      const href = hrefRaw ?? "";
      const extra = extraRaw ?? "";
      expect(href, href).toMatch(/^https:\/\//);
      // هیچ scheme خطرناکی — حتی اگر داده‌ی دیتابیس آلوده باشد
      expect(href.toLowerCase()).not.toContain("javascript:");
      expect(href.toLowerCase()).not.toContain("data:");
      expect(extra).toContain('target="_blank"');
      expect(extra).toContain('rel="noopener noreferrer"');
    }
  });

  it("footer credit text is rendered from settings, not hard-coded per page", async () => {
    if (!serverUp) return;
    // همان متن در دو صفحه‌ی متفاوت (SSR مشترک فوتر)
    const home = await get("/");
    const shop = await get("/shop");
    const extract = (html: string) =>
      /<span class="footer-credit-text">([^<]*)<\/span>/.exec(html)?.[1] ?? null;

    const homeText = extract(home.text);
    const shopText = extract(shop.text);
    expect(homeText).toBeTruthy();
    expect(homeText).toBe(shopText);
  });

  it("owner credit page is guarded: anonymous redirects, client is forbidden", async () => {
    if (!serverUp) return;

    // ۱) بدون ورود → ریدایرکت به ورود مالک
    const anon = await fetch(BASE + "/owner/credit", { redirect: "manual" });
    expect([302, 303]).toContain(anon.status);
    expect(anon.headers.get("location") ?? "").toContain("/owner/login");

    // ۲) با سشن کارفرما → ۴۰۳ (نقش اشتباه)
    const clientLogin = await fetch(BASE + "/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ username: "client", password: "ClientTest2026x" }),
      redirect: "manual",
    });
    // اگر رمز seed نشده یا rate-limit فعال است، تست بی‌معناست — skip کن
    // (بدون این، یک تست به بودجه‌ی rate-limit تست‌های دیگر گره می‌خورد و flaky می‌شود)
    if (clientLogin.status === 429) return;
    const cookie = clientLogin.headers.get("set-cookie");
    if (clientLogin.status !== 303 || !cookie) return;

    const withClient = await fetch(BASE + "/owner/credit", {
      headers: { cookie: cookie.split(";")[0] ?? "" },
      redirect: "manual",
    });
    expect(withClient.status).toBe(403);
  });
});
