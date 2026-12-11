import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(__dirname, "..");

describe("wrangler.toml — D1 binding (frozen decision)", () => {
  const toml = readFileSync(join(ROOT, "wrangler.toml"), "utf8");

  it("binds DB to Masigold-db with the exact database id", () => {
    expect(toml).toContain('binding = "DB"');
    expect(toml).toContain('database_name = "Masigold-db"');
    expect(toml).toContain('database_id = "5770911f-b404-4309-8d15-7ceebe33b6c8"');
  });

  it("serves static assets from ./public", () => {
    expect(toml).toContain('directory = "./public"');
  });

  it("points the worker at src/index.ts", () => {
    expect(toml).toContain('main = "src/index.ts"');
  });

  it("uses the worker name connected to Workers Builds", () => {
    expect(toml).toMatch(/^name = "masi"$/m);
  });
});
