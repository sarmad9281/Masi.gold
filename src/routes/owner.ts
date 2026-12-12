/**
 * روت‌های پنل مالک — /owner
 * -------------------------------------------------------------------------
 * جدا از پنل کارفرما: requireRole("owner") روی همه‌ی مسیرها.
 * کارفرما حتی با سشن معتبر هم به این‌جا راه ندارد و برعکس.
 */

import { Hono } from "hono";
import type { AdminContext } from "./admin-auth-types";
import { requireRole } from "./admin-auth";
import { getSettingsCached, bumpSettingsVersion } from "../lib/settings-cache";
import { setSiteLocked } from "../lib/admin/data";
import { revokeClientSessions } from "../lib/admin/session";
import {
  dailySeries,
  rangeDays,
  topPages,
  topProducts,
  totalsForRange,
} from "../lib/admin/analytics";
import { OwnerAnalyticsPage, OwnerReportsPage, type ReportsData } from "../pages/owner/reports";
import { OwnerLockPage, OwnerHealthPage } from "../pages/owner/lock";
import { OwnerCreditPage } from "../pages/owner/credit";
import { getRawSettings, updateCreditSettings } from "../lib/admin/data";
import { isSafeCreditValue, CREDIT_TEXT_MAX } from "../lib/credit";
import { parseWhatsappNumber } from "../lib/admin/validation";
import type { HealthSnapshot } from "../pages/owner/reports";

const RANGE_LABELS: Record<number, string> = {
  7: "۷ روز گذشته",
  30: "۳۰ روز گذشته",
  90: "۹۰ روز گذشته",
};

function parseRange(raw: string | undefined): number {
  const n = Number.parseInt(raw ?? "7", 10);
  if (n === 30 || n === 90) return n;
  return 7;
}

/** جمع‌آوری همه‌ی داده‌های گزارش */
async function collectReportsData(
  env: AdminContext["Bindings"],
  rangeDaysCount: number,
): Promise<ReportsData> {
  const range = rangeDays(rangeDaysCount);
  // دوره‌ی قبل: همان طول، بلافاصله قبل از from
  const prevTo = new Date(new Date(`${range.from}T00:00:00Z`).getTime() - 24 * 60 * 60 * 1000);
  const prevRange = rangeDays(rangeDaysCount, prevTo);

  const [totals, prevTotals, series, pages, products, health] = await Promise.all([
    totalsForRange(env, range.from, range.to),
    totalsForRange(env, prevRange.from, prevRange.to),
    dailySeries(env, range.from, range.to),
    topPages(env, range.from, range.to, 8),
    topProducts(env, range.from, range.to, 8),
    collectHealth(env),
  ]);

  return {
    range: {
      from: range.from,
      to: range.to,
      label: RANGE_LABELS[rangeDaysCount] ?? `${rangeDaysCount} روز گذشته`,
    },
    totals,
    prevTotals,
    series,
    topPages: pages,
    topProducts: products,
    health,
  };
}

/** وضعیت سلامت — D1، جدول‌ها، مایگریشن، دیپلوی */
async function collectHealth(env: AdminContext["Bindings"]): Promise<ReportsData["health"]> {
  const started = Date.now();
  let dbOk = false;
  try {
    const ping = await env.DB.prepare("SELECT 1 AS ok").first<{ ok: number }>();
    dbOk = ping?.ok === 1;
  } catch {
    dbOk = false;
  }
  const dbLatencyMs = Date.now() - started;

  const counts = { products: 0, categories: 0, images: 0, inquiries: 0, admins: 0 };
  let migrations = 0;
  let locked = false;

  if (dbOk) {
    const rows = await env.DB.batch<{ n: number }>([
      env.DB.prepare("SELECT COUNT(*) AS n FROM products"),
      env.DB.prepare("SELECT COUNT(*) AS n FROM categories"),
      env.DB.prepare("SELECT COUNT(*) AS n FROM product_images"),
      env.DB.prepare("SELECT COUNT(*) AS n FROM inquiries"),
      env.DB.prepare("SELECT COUNT(*) AS n FROM admin_users"),
    ]).catch(() => []);
    if (rows.length === 5) {
      counts.products = rows[0]?.results?.[0]?.n ?? 0;
      counts.categories = rows[1]?.results?.[0]?.n ?? 0;
      counts.images = rows[2]?.results?.[0]?.n ?? 0;
      counts.inquiries = rows[3]?.results?.[0]?.n ?? 0;
      counts.admins = rows[4]?.results?.[0]?.n ?? 0;
    }

    const migrationRow = await env.DB.prepare("SELECT COUNT(*) AS n FROM d1_migrations")
      .first<{ n: number }>()
      .catch(() => null);
    migrations = migrationRow?.n ?? 0;

    const lockRow = await env.DB.prepare("SELECT value FROM settings WHERE key = 'site_locked'")
      .first<{ value: string | null }>()
      .catch(() => null);
    locked = lockRow?.value === "1";
  }

  const version = (env as unknown as { CF_VERSION_METADATA?: { id?: string } }).CF_VERSION_METADATA?.id ?? "local-dev";

  return {
    dbOk,
    dbLatencyMs,
    ...counts,
    migrations,
    deployId: version,
    locked,
    tablesOk: dbOk && migrations >= 5,
  };
}

/** جدول‌های پایه برای صفحه‌ی سلامت */
const BASE_TABLES = [
  "products",
  "product_images",
  "categories",
  "inquiries",
  "settings",
  "admin_users",
  "admin_sessions",
  "analytics_daily",
  "login_attempts",
] as const;

async function collectTableDetails(
  env: AdminContext["Bindings"],
): Promise<{ name: string; ok: boolean; rows: number }[]> {
  const details: { name: string; ok: boolean; rows: number }[] = [];
  for (const table of BASE_TABLES) {
    try {
      const row = await env.DB.prepare(`SELECT COUNT(*) AS n FROM ${table}`).first<{ n: number }>();
      details.push({ name: table, ok: true, rows: row?.n ?? 0 });
    } catch {
      details.push({ name: table, ok: false, rows: 0 });
    }
  }
  return details;
}

export function buildOwnerRoutes() {
  const owner = new Hono<AdminContext>();

  owner.use("*", requireRole("owner"));

  /* ============================ گزارش‌ها ============================ */

  owner.get("/", async (c) => {
    const settings = await getSettingsCached(c.env, { fresh: true });
    const range = parseRange(c.req.query("range"));
    const data = await collectReportsData(c.env, range);

    return c.html(
      String(
        OwnerReportsPage({
          session: c.get("admin"),
          settings,
          data,
          ...(c.req.query("notice") === "unlocked" ? { notice: "سایت باز شد — همه‌ی بخش‌ها دوباره در دسترس‌اند." } : {}),
          ...(c.req.query("notice") === "locked" ? { notice: "سایت قفل شد. بازدیدکننده‌ها صفحه‌ی تعمیرات می‌بینند." } : {}),
        }),
      ),
    );
  });

  owner.get("/analytics", async (c) => {
    const settings = await getSettingsCached(c.env, { fresh: true });
    const range = parseRange(c.req.query("range"));
    const data = await collectReportsData(c.env, range);

    return c.html(
      String(OwnerAnalyticsPage({ session: c.get("admin"), settings, data })),
    );
  });

  /* ============================ سلامت ============================ */

  owner.get("/health", async (c) => {
    const settings = await getSettingsCached(c.env, { fresh: true });
    const [health, tableDetails] = await Promise.all([collectHealth(c.env), collectTableDetails(c.env)]);

    return c.html(
      String(
        OwnerHealthPage({
          session: c.get("admin"),
          settings,
          health: { ...health, tableDetails },
        }),
      ),
    );
  });

  /* ============================ قفل سایت ============================ */

  owner.get("/lock", async (c) => {
    const settings = await getSettingsCached(c.env, { fresh: true });

    return c.html(
      String(
        OwnerLockPage({
          session: c.get("admin"),
          settings,
          locked: settings.siteLocked,
          ...(c.req.query("notice") === "unlocked" ? { notice: "سایت باز شد." } : {}),
          ...(c.req.query("notice") === "locked" ? { notice: "سایت قفل شد و سشن‌های کارفرما باطل شدند." } : {}),
          ...(c.req.query("error") === "invalid" ? { error: "درخواست نامعتبر بود." } : {}),
        }),
      ),
    );
  });

  /**
   * تغییر وضعیت قفل.
   * قفل: سشن‌های کارفرما فوراً باطل می‌شوند تا دسترسی قبلی باز نماند.
   * باز کردن: سایت بلافاصله باز می‌شود (کارفرما باید دوباره وارد شود).
   */
  owner.post("/lock", async (c) => {
    const contentType = c.req.header("Content-Type") ?? "";
    if (!contentType.includes("application/x-www-form-urlencoded")) {
      return c.redirect("/owner/lock?error=invalid", 303);
    }

    const form = await c.req.parseBody();
    const action = String(form.action ?? "");

    if (action !== "lock" && action !== "unlock") {
      return c.redirect("/owner/lock?error=invalid", 303);
    }

    const shouldLock = action === "lock";

    await setSiteLocked(c.env, shouldLock);
    await bumpSettingsVersion(c.env);

    // هنگام قفل، تمام سشن‌های کارفرما باطل می‌شوند
    if (shouldLock) {
      await revokeClientSessions(c.env).catch(() => undefined);
    }

    return c.redirect(`/owner/lock?notice=${shouldLock ? "locked" : "unlocked"}`, 303);
  });

  /* ============================ سازنده سایت ============================ */
  /**
   * فقط مالک. در /admin هیچ معادلی وجود ندارد — خواسته‌ی صریح کارفرما.
   * تغییر جمله یا لینک‌ها بلافاصله در فوتر همه‌ی صفحات دیده می‌شود.
   */

  owner.get("/credit", async (c) => {
    const settings = await getSettingsCached(c.env, { fresh: true });
    const raw = await getRawSettings(c.env);

    return c.html(
      String(
        OwnerCreditPage({
          session: c.get("admin"),
          settings,
          raw,
          errors: [],
          ...(c.req.query("notice") === "updated" ? { notice: "تنظیمات سازنده سایت ذخیره شد." } : {}),
          ...(c.req.query("error") === "invalid" ? { errors: [{ field: "credit_text", message: "درخواست نامعتبر بود." }] } : {}),
        }),
      ),
    );
  });

  owner.post("/credit", async (c) => {
    const contentType = c.req.header("Content-Type") ?? "";
    if (!contentType.includes("application/x-www-form-urlencoded")) {
      return c.redirect("/owner/credit?error=invalid", 303);
    }

    const form = await c.req.parseBody();
    const settings = await getSettingsCached(c.env, { fresh: true });
    const errors: { field: string; message: string }[] = [];

    // ۱) جمله — trim و سقف طول؛ خالی مجاز است (دکمه‌ی فوتر حذف می‌شود)
    const textRaw = String(form.credit_text ?? "").trim().slice(0, CREDIT_TEXT_MAX);

    // ۲) واتساپ — همان اعتبارسنجی تنظیمات سایت (فقط ارقام، ۸ تا ۱۵ رقم)
    const whatsapp = parseWhatsappNumber(form.credit_whatsapp);
    if (!whatsapp.ok) {
      errors.push({ field: "credit_whatsapp", message: whatsapp.errors[0]?.message ?? "شماره واتساپ معتبر نیست." });
    }

    // ۳) اینستاگرام و ۴) تلگرام — handle یا URL کامل http(s)
    const instagramRaw = String(form.credit_instagram ?? "").trim().slice(0, 120);
    if (!isSafeCreditValue("instagram", instagramRaw)) {
      errors.push({
        field: "credit_instagram",
        message: "فقط آیدی یا لینک http/https مجاز است.",
      });
    }

    const telegramRaw = String(form.credit_telegram ?? "").trim().slice(0, 120);
    if (!isSafeCreditValue("telegram", telegramRaw)) {
      errors.push({
        field: "credit_telegram",
        message: "فقط آیدی یا لینک http/https مجاز است.",
      });
    }

    if (errors.length) {
      const raw = await getRawSettings(c.env);
      // ورودی‌های کاربر را نشان بده تا دوباره تایپ نکند
      return c.html(
        String(
          OwnerCreditPage({
            session: c.get("admin"),
            settings,
            raw: {
              ...raw,
              credit_text: textRaw,
              credit_whatsapp: String(form.credit_whatsapp ?? ""),
              credit_instagram: instagramRaw,
              credit_telegram: telegramRaw,
            },
            errors,
          }),
        ),
        400,
      );
    }

    await updateCreditSettings(c.env, {
      text: textRaw,
      whatsapp: whatsapp.ok ? whatsapp.data : "",
      instagram: instagramRaw,
      telegram: telegramRaw,
    });

    // 🔑 ابطال فوری کش — جمله‌ی فوتر در همه‌ی صفحات بلافاصله عوض می‌شود
    await bumpSettingsVersion(c.env);

    return c.redirect("/owner/credit?notice=updated", 303);
  });

  owner.notFound((c) => c.redirect("/owner", 303));

  return owner;
}

export type { HealthSnapshot };
