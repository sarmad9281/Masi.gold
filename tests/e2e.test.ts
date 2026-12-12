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
    const { status, text } = await get("/");
    expect(status).toBe(200);
    expect(text).toContain('dir="rtl"');
    expect(text).toContain('lang="fa"');
    expect(text).toContain("Masi.gold");
    // هیچ قیمتی
    expect(text).not.toMatch(/\bprice\b/i);
    expect(text).not.toContain("تومان");
    expect(text).not.toContain("ریال");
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
    const { status, text } = await get("/this-does-not-exist");
    expect(status).toBe(404);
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
    // اگر شماره تنظیم شده باشد: لینک wa.me با لینک محصول
    if (text.includes("wa.me/")) {
      const href = /href="(https:\/\/wa\.me\/[^"]+)"/.exec(text)?.[1] ?? "";
      const decoded = decodeURIComponent(href.replace(/&amp;/g, "&"));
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

  it("serves the OG share image", async () => {
    if (!serverUp) return;
    const res = await fetch(BASE + "/images/og-default.webp");
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type") ?? "").toContain("image/webp");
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
});
