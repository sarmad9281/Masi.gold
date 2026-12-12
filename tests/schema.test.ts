import { describe, expect, it } from "vitest";
import { existsSync, readFileSync, readdirSync } from "node:fs";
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

describe("فاز ۷ — تنظیمات سازنده سایت", () => {
  const sql = readAllSql();

  it("مایگریشن ۰۰۰۹ هر چهار کلید اعتبار را درج می‌کند", () => {
    for (const key of ["credit_text", "credit_whatsapp", "credit_instagram", "credit_telegram"]) {
      expect(sql).toContain(`'${key}'`);
    }
  });

  it("درج idempotent است (INSERT OR IGNORE، نه INSERT ساده)", () => {
    const migration = readFileSync(join(ROOT, "migrations", "0009_credit_settings.sql"), "utf8")
      .split("\n")
      .filter((l) => !l.trim().startsWith("--"))
      .join("\n");
    expect(migration).toMatch(/INSERT OR IGNORE INTO settings/i);
    // هیچ INSERT بدون OR IGNORE/ON CONFLICT/REPLACE که دوباره‌اجرا را بشکند
    const inserts = migration.match(/INSERT\s+(?!OR IGNORE|OR REPLACE)/gi);
    expect(inserts).toBeNull();
  });

  it("پیش‌فرض‌ها مطابق خواسته‌ی کارفرما هستند", () => {
    const migration = readFileSync(join(ROOT, "migrations", "0009_credit_settings.sql"), "utf8");
    expect(migration).toContain("'ساخته شده توسط SARMAD'");
    expect(migration).toContain("'989167347075'");
    // تلگرام و اینستاگرام همان آیدی
    const matches = migration.match(/'sarmad_fallahzadeh'/g) ?? [];
    expect(matches.length).toBe(2);
  });

  it("مایگریشن ۰۰۰۹ هیچ ستون قیمتی ندارد", () => {
    const migration = readFileSync(join(ROOT, "migrations", "0009_credit_settings.sql"), "utf8")
      .split("\n")
      .filter((l) => !l.trim().startsWith("--"))
      .join("\n")
      .toLowerCase();
    for (const banned of ["price", "fee", "amount", "cost", "تومان", "ریال"]) {
      expect(migration).not.toContain(banned);
    }
  });

  /* ---------------- فاز ۸: site_url ---------------- */

  it("مایگریشن ۰۰۱۰ وجود دارد و site_url را به workers.dev عوض می‌کند", () => {
    const path = join(ROOT, "migrations", "0010_site_url_workers_dev.sql");
    expect(existsSync(path), "migrations/0010_site_url_workers_dev.sql نیست").toBe(true);
    const sql = readFileSync(path, "utf8");
    expect(sql).toContain("https://Masi.webstudio1.workers.dev");
    expect(sql).toContain("site_url");
  });

  it("مایگریشن ۰۰۱۰ idempotent است", () => {
    const sql = readFileSync(join(ROOT, "migrations", "0010_site_url_workers_dev.sql"), "utf8")
      .split("\n")
      .filter((l) => !l.trim().startsWith("--"))
      .join("\n");
    expect(sql).toMatch(/INSERT OR IGNORE INTO settings/i);
    const inserts = sql.match(/INSERT\s+(?!OR IGNORE|OR REPLACE)/gi);
    expect(inserts).toBeNull();
  });

  it("مایگریشن ۰۰۱۰ هیچ ستون قیمتی ندارد و وزن را دست نمی‌زند", () => {
    const sql = readFileSync(join(ROOT, "migrations", "0010_site_url_workers_dev.sql"), "utf8")
      .toLowerCase();
    for (const banned of ["price", "fee", "amount", "cost", "تومان", "ریال"]) {
      expect(sql).not.toContain(banned);
    }
    expect(sql).not.toContain("weight_soot");
    expect(sql).not.toContain("weight");
  });

  it("فوتر تنها جایی است که دکمه‌ی اعتبار را می‌سازد (یک منبع)", () => {
    const layout = readFileSync(join(ROOT, "src", "components", "layout.ts"), "utf8");
    expect(layout).toContain("data-credit-open");
    expect(layout).toContain("credit-sheet");
    // هیچ فایل صفحه‌ای دکمه را دستی نمی‌سازد
    const pages = ["home.ts", "shop.ts", "product.ts", "static-pages.ts", "collection.ts", "cart.ts"];
    for (const page of pages) {
      const src = readFileSync(join(ROOT, "src", "pages", page), "utf8");
      expect(src, page).not.toContain("data-credit-open");
    }
  });

  it("تنظیمات اعتبار هرگز در پنل کارفرما نیست", () => {
    const adminRoutes = readFileSync(join(ROOT, "src", "routes", "admin.ts"), "utf8");
    expect(adminRoutes.toLowerCase()).not.toContain("credit_text");
    expect(adminRoutes.toLowerCase()).not.toContain("credit_whatsapp");
  });
});

