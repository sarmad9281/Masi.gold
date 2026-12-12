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
