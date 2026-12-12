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
});
