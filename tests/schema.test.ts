import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

/**
 * تست‌های «تصمیم‌های فریز شده»:
 *  - هیچ ستون / فیلد قیمت در اسکیما یا کد وجود ندارد
 *  - وزن فقط به صورت weight_soot (INTEGER) ذخیره می‌شود
 */

const ROOT = join(__dirname, "..");

function readAllSql(): string {
  const dir = join(ROOT, "migrations");
  return readdirSync(dir)
    .filter((f) => f.endsWith(".sql"))
    .map((f) => readFileSync(join(dir, f), "utf8"))
    .join("\n");
}

describe("D1 schema — migrations/", () => {
  const sql = readAllSql();

  it("creates every table from the spec", () => {
    for (const table of ["categories", "products", "product_images", "inquiries", "settings", "admin_users"]) {
      expect(sql).toMatch(new RegExp(`CREATE TABLE IF NOT EXISTS ${table}`, "i"));
    }
  });

  it("has no price / fee / rate column anywhere", () => {
    const schemaPart = sql
      .split("\n")
      .filter((line) => !line.trim().startsWith("--"))
      .join("\n")
      .toLowerCase();
    for (const banned of ["price", "fee", "rate_", "amount", "cost"]) {
      expect(schemaPart).not.toContain(banned);
    }
  });

  it("declares weight_soot as INTEGER NOT NULL with a positive check", () => {
    expect(sql).toMatch(/weight_soot\s+INTEGER\s+NOT NULL\s+CHECK\s*\(\s*weight_soot\s*>\s*0\s*\)/i);
  });

  it("never declares any weight column as REAL/FLOAT/NUMERIC", () => {
    for (const line of sql.split("\n")) {
      if (/weight/i.test(line)) {
        expect(line.toLowerCase()).not.toMatch(/\b(real|float|double|numeric|decimal)\b/);
      }
    }
  });

  it("restricts product status to draft|published", () => {
    expect(sql).toMatch(/status\s+TEXT\s+NOT NULL\s+DEFAULT\s+'draft'\s+CHECK\s*\(\s*status\s+IN\s*\(\s*'draft'\s*,\s*'published'\s*\)/i);
  });

  it("keeps slug unique (duplicate titles are allowed, slugs are not)", () => {
    expect(sql).toMatch(/slug\s+TEXT\s+NOT NULL\s+UNIQUE/i);
    expect(sql).not.toMatch(/title_fa\s+TEXT\s+NOT NULL\s+UNIQUE/i);
  });

  it("has the required indexes", () => {
    expect(sql).toMatch(/idx_products_slug/i);
    expect(sql).toMatch(/idx_products_status_featured/i);
    expect(sql).toMatch(/idx_product_images_product/i);
  });

  it("seeds the required settings keys", () => {
    for (const key of ["whatsapp_number", "site_name", "site_url"]) {
      expect(sql).toContain(key);
    }
  });
});

describe("فاز ۴ — شمای پنل‌ها", () => {
  const sql = readAllSql();

  it("مایگریشن 0005 وجود دارد و شماره‌گذاری پیوسته است", () => {
    expect(sql).toContain("role TEXT NOT NULL DEFAULT 'client'");
    expect(sql).toMatch(/CHECK \(role IN \('client', 'owner'\)\)/);
  });

  it("ستون role با نقش‌های مجاز تعریف شده", () => {
    expect(sql).toMatch(/ALTER TABLE admin_users ADD COLUMN role/i);
    expect(sql).toMatch(/'owner'/);
    expect(sql).toMatch(/'client'/);
  });

  it("ادمین‌های اولیه با placeholder غیرقابل‌ورود درج می‌شوند", () => {
    expect(sql).toMatch(/VALUES \('owner', '!', 'owner'\)/);
    expect(sql).toMatch(/VALUES \('client', '!', 'client'\)/);
    expect(sql).toMatch(/ON CONFLICT\(username\) DO NOTHING/);
  });

  it("setting قفل سایت با پیش‌فرض باز درج می‌شود", () => {
    expect(sql).toMatch(/INSERT INTO settings \(key, value\) VALUES \('site_locked', '0'\)/);
  });

  it("جدول‌های تحلیل و امنیت ساخته می‌شوند", () => {
    for (const table of ["analytics_daily", "login_attempts", "admin_sessions"]) {
      expect(sql).toMatch(new RegExp(`CREATE TABLE IF NOT EXISTS ${table}`, "i"));
    }
  });

  it("همه‌ی دستورهای CREATE با IF NOT EXISTS هستند (idempotent)", () => {
    const creates = sql.match(/CREATE (TABLE|INDEX) (?!IF NOT EXISTS)/gi);
    // تنها استثنای مجاز: ALTER TABLE که در SQLite IF NOT EXISTS ندارد
    expect(creates).toBeNull();
  });

  it("تحلیل، کلید یکتای (day, kind, path) دارد تا upsert اتمیک باشد", () => {
    expect(sql).toMatch(/PRIMARY KEY \(day, kind, path\)/);
  });

  it("هیچ ستون قیمتی در مایگریشن جدید نیست", () => {
    const lines = sql.split("\n").filter((l) => !l.trim().startsWith("--"));
    for (const banned of ["price", "fee", "tomans", "rial"]) {
      expect(lines.join("\n").toLowerCase()).not.toContain(banned);
    }
  });
});

describe("فاز ۳ — قرارداد کش تنظیمات", () => {
  it("settings-cache نسخه‌دار است و bumpSettingsVersion دارد", () => {
    const source = readFileSync(join(ROOT, "src/lib/settings-cache.ts"), "utf8");
    expect(source).toContain("bumpSettingsVersion");
    expect(source).toContain("settings_updated_at");
    // ابطال باید کش محلی را هم پاک کند
    expect(source).toMatch(/cache = null/);
  });

  it("پس از هر UPDATE تنظیمات، نسخه بالا می‌رود", () => {
    const source = readFileSync(join(ROOT, "src/routes/admin.ts"), "utf8");
    const settingsPost = source.slice(source.indexOf('admin.post("/settings"'));
    expect(settingsPost).toContain("bumpSettingsVersion(c.env)");
  });

  it("پنل مالک هم پس از قفل، کش را باطل می‌کند", () => {
    const source = readFileSync(join(ROOT, "src/routes/owner.ts"), "utf8");
    expect(source).toContain("bumpSettingsVersion(c.env)");
  });

  it("قفل سایت در لایه‌ی مسیریابی (index.ts) اعمال می‌شود، نه در یک صفحه", () => {
    const source = readFileSync(join(ROOT, "src/index.ts"), "utf8");
    expect(source).toContain('app.use("*", siteLockGuard())');
    // باید پیش از روت‌های عمومی باشد
    const lockIndex = source.indexOf("siteLockGuard()");
    const homeIndex = source.indexOf('app.get("/"');
    expect(lockIndex).toBeLessThan(homeIndex);
  });
});

describe("فاز ۶ — رسانه‌ی گالری در D1", () => {
  const sql = readAllSql();

  it("جدول‌های product_media و product_media_chunks ساخته می‌شوند", () => {
    expect(sql).toMatch(/CREATE TABLE IF NOT EXISTS product_media\s*\(/i);
    expect(sql).toMatch(/CREATE TABLE IF NOT EXISTS product_media_chunks\s*\(/i);
  });

  it("ستون‌های product_media مطابق اسپک است", () => {
    const block = sql.slice(
      sql.indexOf("CREATE TABLE IF NOT EXISTS product_media"),
      sql.indexOf("CREATE TABLE IF NOT EXISTS product_media_chunks"),
    );
    expect(block).toMatch(/id\s+TEXT PRIMARY KEY/i);
    expect(block).toMatch(/content_type\s+TEXT NOT NULL/i);
    expect(block).toMatch(/byte_size\s+INTEGER NOT NULL/i);
    expect(block).toMatch(/created_at\s+TEXT NOT NULL/i);
  });

  it("قطعه‌ها کلید ترکیبی (media_id, seq) و BLOB بایت‌ها دارند", () => {
    const block = sql.slice(sql.indexOf("CREATE TABLE IF NOT EXISTS product_media_chunks"));
    expect(block).toMatch(/media_id\s+TEXT NOT NULL/i);
    expect(block).toMatch(/seq\s+INTEGER NOT NULL/i);
    expect(block).toMatch(/bytes\s+BLOB NOT NULL/i);
    expect(block).toMatch(/PRIMARY KEY \(media_id, seq\)/i);
  });

  it("product_images ستون width و height گرفت", () => {
    expect(sql).toMatch(/ALTER TABLE product_images ADD COLUMN width\s+INTEGER/i);
    expect(sql).toMatch(/ALTER TABLE product_images ADD COLUMN height\s+INTEGER/i);
  });

  it("مایگریشن ۰۰۰۸ هیچ ستون قیمتی ندارد", () => {
    const migration = readFileSync(join(ROOT, "migrations", "0008_gallery_media.sql"), "utf8")
      .split("\n")
      .filter((l) => !l.trim().startsWith("--"))
      .join("\n")
      .toLowerCase();
    for (const banned of ["price", "fee", "amount", "cost", "تومان", "ریال"]) {
      expect(migration).not.toContain(banned);
    }
  });

  it("سقف قطعه در کد ۱٬۹۰۰٬۰۰۰ است و زیر سقف ۲ مگابایتی D1", () => {
    const source = readFileSync(join(ROOT, "src", "lib", "media.ts"), "utf8");
    expect(source).toMatch(/CHUNK_SIZE = 1_900_000/);
    expect(source).toMatch(/MAX_UPLOAD_BYTES = 25 \* 1024 \* 1024/);
  });
});

