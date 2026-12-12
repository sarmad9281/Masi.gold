/**
 * روت‌های پنل کارفرما — /admin
 * -------------------------------------------------------------------------
 * همه‌ی مسیرها پشت requireRole("client") هستند. هیچ مسیری در این فایل به
 * گزارش‌ها یا قفل سایت دسترسی ندارد (جداسازی نقش‌ها).
 */

import { Hono } from "hono";
import type { AdminContext, AdminRole } from "./admin-auth-types";
import { requireRole } from "./admin-auth";
import type { Env } from "../lib/types";
import { getSettingsCached, bumpSettingsVersion } from "../lib/settings-cache";
import {
  addProductImage,
  buildProductInput,
  countInquiriesByStatus,
  deleteProduct,
  deleteProductImage,
  getAdminProduct,
  isInquiryStatus,
  listAdminProducts,
  listCategoriesForAdmin,
  listInquiries,
  replaceProductImages,
  saveProduct,
  toggleProductFeatured,
  toggleProductStatus,
  updateInquiryStatus,
  updateSettings,
  getRawSettings,
} from "../lib/admin/data";
import {
  parseCheckbox,
  parseImagePath,
  parseId,
  parseOptionalText,
  parseRequiredText,
  parseSiteUrl,
  parseWhatsappNumber,
} from "../lib/admin/validation";
import { slugTaken, slugify, uniqueSlug } from "../lib/admin/slug";
import { storeUpload } from "../lib/media";
import { AdminDashboardPage } from "../pages/admin/dashboard";
import { AdminProductsPage } from "../pages/admin/products";
import { AdminProductEditPage, productFormValues } from "../pages/admin/product-edit";
import { AdminSettingsPage } from "../pages/admin/settings";
import { AdminInquiriesPage } from "../pages/admin/inquiries";
import { formatWeightFa } from "../lib/weight";

/** پیام‌های استاندارد پس از اقدام (در query می‌آیند و به صفحه منتقل می‌شوند) */
const NOTICES: Record<string, string> = {
  created: "محصول با موفقیت ثبت شد.",
  updated: "تغییرات محصول ذخیره شد.",
  deleted: "محصول حذف شد.",
  status: "وضعیت انتشار تغییر کرد.",
  featured: "وضعیت «ویژه» تغییر کرد.",
  settings: "تنظیمات ذخیره شد و کش سایت فوراً پاک شد.",
  inquiry: "وضعیت استعلام به‌روزرسانی شد.",
  images: "تصاویر محصول به‌روزرسانی شد.",
};

const ERRORS: Record<string, string> = {
  invalid: "اطلاعات وارد‌شده معتبر نیست.",
  upload_too_big: "حجم عکس بیش از ۲۵ مگابایت است؛ عکس کوچک‌تری انتخاب کنید.",
  upload_empty: "فایلی انتخاب نشده یا خالی است.",
  upload_bad_type: "فایل انتخاب‌شده تصویر معتبر نیست (JPG، PNG، WebP، GIF یا HEIC).",
  upload_failed: "ذخیره‌ی عکس انجام نشد؛ دوباره تلاش کنید.",
  slug: "ساخت اسلاگ یکتا ممکن نشد؛ دوباره تلاش کنید.",
  weight: "وزن وارد‌شده معتبر نیست.",
  notfound: "محصول پیدا نشد.",
  delete: "حذف محصول انجام نشد.",
};

function noticeFromQuery(value: string | undefined): string | undefined {
  return value ? NOTICES[value] : undefined;
}
function errorFromQuery(value: string | undefined): string | undefined {
  return value ? ERRORS[value] : undefined;
}

/** کوئری بازگشت با پیام (بدون از دست دادن فیلترهای فعلی) */
function backTo(path: string, key: "notice" | "error", code: string): string {
  return `${path}${path.includes("?") ? "&" : "?"}${key}=${encodeURIComponent(code)}`;
}

export function buildAdminRoutes() {
  const admin = new Hono<AdminContext>();

  admin.use("*", requireRole("client"));

  /* ============================ داشبورد ============================ */

  admin.get("/", async (c) => {
    const settings = await getSettingsCached(c.env);
    const [products, inquiries, images, categories] = await Promise.all([
      listAdminProducts(c.env, { limit: 500 }),
      countInquiriesByStatus(c.env),
      c.env.DB.prepare("SELECT COUNT(*) AS n FROM product_images").first<{ n: number }>(),
      listCategoriesForAdmin(c.env),
    ]);

    const totalInquiries = Object.values(inquiries).reduce((sum, n) => sum + n, 0);
    const session = c.get("admin");

    return c.html(
      String(
        AdminDashboardPage({
          session,
          settings,
          data: {
            publishedCount: products.filter((p) => p.status === "published").length,
            draftCount: products.filter((p) => p.status === "draft").length,
            totalCount: products.length,
            newInquiries: inquiries.new ?? 0,
            totalInquiries,
            imageCount: images?.n ?? 0,
            categoryCount: categories.length,
            whatsappNumber: settings.whatsappNumber,
            recentProducts: products.slice(0, 6).map((p) => ({
              id: p.id,
              slug: p.slug,
              title_fa: p.title_fa,
              weight_soot: p.weight_soot,
              status: p.status,
              image_path: p.image_path,
            })),
            ...(c.req.query("notice") ? { notice: noticeFromQuery(c.req.query("notice")) } : {}),
            ...(c.req.query("error") ? { error: errorFromQuery(c.req.query("error")) } : {}),
          },
        }),
      ),
    );
  });

  /* ============================ محصولات ============================ */

  admin.get("/products", async (c) => {
    const settings = await getSettingsCached(c.env);
    const search = (c.req.query("search") ?? "").trim().slice(0, 80);
    const statusRaw = c.req.query("status");
    const status: "all" | "published" | "draft" =
      statusRaw === "published" || statusRaw === "draft" ? statusRaw : "all";

    const products = await listAdminProducts(c.env, {
      ...(search ? { search } : {}),
      status,
    });

    return c.html(
      String(
        AdminProductsPage({
          session: c.get("admin"),
          settings,
          products,
          filters: { search, status },
          ...(c.req.query("notice") ? { notice: noticeFromQuery(c.req.query("notice")) } : {}),
          ...(c.req.query("error") ? { error: errorFromQuery(c.req.query("error")) } : {}),
        }),
      ),
    );
  });

  /* ---------- فرم ساخت ---------- */

  admin.get("/products/new", async (c) => {
    const settings = await getSettingsCached(c.env);
    const categories = await listCategoriesForAdmin(c.env);

    return c.html(
      String(
        AdminProductEditPage({
          session: c.get("admin"),
          settings,
          mode: "new",
          productId: null,
          // اسلاگ خالی می‌ماند تا از عنوان ساخته شود؛ یکتاسازی نهایی سمت سرور است
          values: productFormValues(null, { autoSlug: "" }),
          images: [],
          categories,
          errors: [],
        }),
      ),
    );
  });

  /**
   * ساخت محصول.
   * نکته‌ی کلیدی: اگر نام تکراری باشد، اسلاگ با پسوند عددی یکتا می‌شود
   * (پلاک قلب → plaque-ghalb-2) — دقیقاً همان چیزی که اسپک می‌خواهد.
   */
  admin.post("/products/new", async (c) => {
    const { fields: form, files } = await readFormAndFiles(c);
    const settings = await getSettingsCached(c.env);
    const categories = await listCategoriesForAdmin(c.env);

    // اسلاگ: ورودی دستی یا از عنوان
    const titleInput = String(form.title_fa ?? "").trim();
    const slugInput = String(form.slug ?? "").trim();
    const baseForSlug = slugInput || titleInput;

    let slug = slugify(baseForSlug) || "product";
    if (!slugInput) {
      // خودکار: اگر پایه آزاد است ولی عنوان تکراری است، باز هم پسوند بخورد
      const titleDuplicated = titleInput
        ? Boolean(
            await c.env.DB.prepare("SELECT id FROM products WHERE title_fa = ? LIMIT 1")
              .bind(titleInput)
              .first<{ id: number }>(),
          )
        : false;
      slug = await uniqueSlug(slug, (candidate) => slugTaken(c.env, candidate), titleDuplicated);
    } else {
      slug = await uniqueSlug(slug, (candidate) => slugTaken(c.env, candidate));
    }

    const built = await buildProductInput(c.env, form, { id: null, slug });
    if (!built.ok) {
      const values = productFormValues(null, { autoSlug: slug });
      applyFormToValues(values, form);
      return c.html(String(AdminProductEditPage({
        session: c.get("admin"),
        settings,
        mode: "new",
        productId: null,
        values,
        images: [],
        categories,
        errors: built.errors,
      })), 400);
    }

    // اعتبارسنجی فایل **قبل** از ساخت محصول تا با فایل بد، محصول نیمه‌کاره ساخته نشود
    const upload = await handleImageUpload(c.env, files.new_image_file);
    if (!upload.ok) {
      const values = productFormValues(null, { autoSlug: slug });
      applyFormToValues(values, form);
      return c.html(
        String(
          AdminProductEditPage({
            session: c.get("admin"),
            settings,
            mode: "new",
            productId: null,
            values,
            images: [],
            categories,
            errors: [{ field: "new_image_file", message: ERRORS[upload.code] ?? ERRORS.upload_failed! }],
          }),
        ),
        400,
      );
    }

    const productId = await saveProduct(c.env, built.data);

    // ایمپورت تصاویر جدید از همان فرم
    await importNewImages(c.env, productId, form, upload.data, built.data.titleFa);

    return c.redirect(backTo(`/admin/products/${productId}`, "notice", "created"), 303);
  });

  /* ---------- فرم ویرایش ---------- */

  admin.get("/products/:id", async (c) => {
    const id = parseId(c.req.param("id"));
    if (!id) return c.redirect(backTo("/admin/products", "error", "notfound"), 303);

    const [settings, found, categories] = await Promise.all([
      getSettingsCached(c.env),
      getAdminProduct(c.env, id),
      listCategoriesForAdmin(c.env),
    ]);

    if (!found) return c.redirect(backTo("/admin/products", "error", "notfound"), 303);

    return c.html(
      String(
        AdminProductEditPage({
          session: c.get("admin"),
          settings,
          mode: "edit",
          productId: id,
          values: productFormValues(found.product),
          images: found.images,
          categories,
          errors: [],
          ...(c.req.query("notice") ? { notice: noticeFromQuery(c.req.query("notice")) } : {}),
        }),
      ),
    );
  });

  admin.post("/products/:id", async (c) => {
    const id = parseId(c.req.param("id"));
    if (!id) return c.redirect(backTo("/admin/products", "error", "notfound"), 303);

    const { fields: form, files } = await readFormAndFiles(c);
    const settings = await getSettingsCached(c.env);
    const found = await getAdminProduct(c.env, id);
    const categories = await listCategoriesForAdmin(c.env);

    if (!found) return c.redirect(backTo("/admin/products", "error", "notfound"), 303);

    const slugInput = String(form.slug ?? "").trim();
    const slugBase = slugInput || found.product.slug;
    const slug = await uniqueSlug(slugBase, (candidate) => slugTaken(c.env, candidate, id));

    const built = await buildProductInput(c.env, form, { id, slug });
    if (!built.ok) {
      const values = productFormValues(found.product);
      applyFormToValues(values, form);
      values.slug = slug;
      return c.html(String(AdminProductEditPage({
        session: c.get("admin"),
        settings,
        mode: "edit",
        productId: id,
        values,
        images: found.images,
        categories,
        errors: built.errors,
      })), 400);
    }

    await saveProduct(c.env, built.data);

    /* ---- تصاویر: ویرایش alt/مسیر، حذف تیک‌خورده، افزودن آپلود جدید ---- */
    const upload = await handleImageUpload(c.env, files.new_image_file);
    if (!upload.ok) {
      const values = productFormValues(found.product);
      applyFormToValues(values, form);
      return c.html(
        String(
          AdminProductEditPage({
            session: c.get("admin"),
            settings,
            mode: "edit",
            productId: id,
            values,
            images: found.images,
            categories,
            errors: [{ field: "new_image_file", message: ERRORS[upload.code] ?? ERRORS.upload_failed! }],
          }),
        ),
        400,
      );
    }

    const kept = found.images
      .filter((image) => String(form[`image_delete_${image.id}`] ?? "") !== "1")
      .map((image, index) => {
        const pathRaw = form[`image_path_${image.id}`];
        const altRaw = form[`image_alt_${image.id}`];
        const parsedPath = parseImagePath(pathRaw);
        return {
          path: parsedPath.ok ? parsedPath.data : image.path,
          altFa: parseOptionalText(altRaw, 200) ?? image.alt_fa,
          // ابعاد تصاویر موجود از پایگاه حفظ می‌شود (فرم فقط path/alt دارد)
          width: image.width ?? null,
          height: image.height ?? null,
          sort: index,
        };
      });

    if (upload.data) {
      kept.push({
        path: upload.data.path,
        altFa: parseOptionalText(form.new_image_alt, 200) ?? found.product.title_fa,
        width: upload.data.width,
        height: upload.data.height,
        sort: kept.length,
      });
    }

    await replaceProductImages(c.env, id, kept);

    return c.redirect(backTo(`/admin/products/${id}`, "notice", "updated"), 303);
  });

  /* ---------- اقدام‌های سریع ---------- */

  admin.post("/products/:id/delete", async (c) => {
    const id = parseId(c.req.param("id"));
    if (!id) return c.redirect(backTo("/admin/products", "error", "notfound"), 303);
    await deleteProduct(c.env, id).catch(() => null);
    return c.redirect(backTo("/admin/products", "notice", "deleted"), 303);
  });

  admin.post("/products/:id/toggle-status", async (c) => {
    const id = parseId(c.req.param("id"));
    if (!id) return c.redirect(backTo("/admin/products", "error", "notfound"), 303);
    await toggleProductStatus(c.env, id);
    return c.redirect(backTo("/admin/products", "notice", "status"), 303);
  });

  admin.post("/products/:id/toggle-featured", async (c) => {
    const id = parseId(c.req.param("id"));
    if (!id) return c.redirect(backTo("/admin/products", "error", "notfound"), 303);
    await toggleProductFeatured(c.env, id);
    return c.redirect(backTo("/admin/products", "notice", "featured"), 303);
  });

  /* ---------- تصاویر: افزودن/حذف مستقل ---------- */

  admin.post("/products/:id/images", async (c) => {
    const id = parseId(c.req.param("id"));
    if (!id) return c.redirect(backTo("/admin/products", "error", "notfound"), 303);

    const { fields: form, files } = await readFormAndFiles(c);

    // مسیر دستی قدیمی هنوز پشتیبانی می‌شود (سازگاری با لینک‌های قبلی)
    const upload = await handleImageUpload(c.env, files.image_file);
    if (!upload.ok) return c.redirect(backTo(`/admin/products/${id}`, "error", upload.code), 303);

    if (upload.data) {
      const product = await c.env.DB.prepare("SELECT title_fa FROM products WHERE id = ?")
        .bind(id)
        .first<{ title_fa: string }>();
      await addProductImage(c.env, id, {
        path: upload.data.path,
        altFa: parseOptionalText(form.alt_fa, 200) ?? product?.title_fa ?? null,
        width: upload.data.width,
        height: upload.data.height,
      });
      return c.redirect(backTo(`/admin/products/${id}`, "notice", "images"), 303);
    }

    const path = parseImagePath(form.path);
    if (!path.ok) return c.redirect(backTo(`/admin/products/${id}`, "error", "invalid"), 303);

    await addProductImage(c.env, id, { path: path.data, altFa: parseOptionalText(form.alt_fa, 200) });
    return c.redirect(backTo(`/admin/products/${id}`, "notice", "images"), 303);
  });

  admin.post("/products/:id/images/:imageId/delete", async (c) => {
    const id = parseId(c.req.param("id"));
    const imageId = parseId(c.req.param("imageId"));
    if (!id || !imageId) return c.redirect(backTo("/admin/products", "error", "notfound"), 303);

    await deleteProductImage(c.env, imageId, id);
    return c.redirect(backTo(`/admin/products/${id}`, "notice", "images"), 303);
  });

  /* ============================ تنظیمات ============================ */

  admin.get("/settings", async (c) => {
    const settings = await getSettingsCached(c.env, { fresh: true });
    const raw = await getRawSettings(c.env);

    return c.html(
      String(
        AdminSettingsPage({
          session: c.get("admin"),
          settings,
          raw,
          errors: [],
          ...(c.req.query("notice") ? { notice: noticeFromQuery(c.req.query("notice")) } : {}),
        }),
      ),
    );
  });

  /**
   * ذخیره‌ی تنظیمات.
   * **بعد از هر UPDATE باید bumpSettingsVersion صدا زده شود** — همان اشکال
   * کش کهنه‌ی فاز ۳ را تکرار نمی‌کنیم.
   */
  admin.post("/settings", async (c) => {
    const form = await readForm(c);
    const settings = await getSettingsCached(c.env, { fresh: true });
    const errors: { field: string; message: string }[] = [];

    const siteName = parseRequiredText(form.site_name, 60, "site_name");
    if (!siteName.ok) errors.push(...siteName.errors);

    const siteUrl = parseSiteUrl(form.site_url);
    if (!siteUrl.ok) errors.push(...siteUrl.errors);

    const whatsapp = parseWhatsappNumber(form.whatsapp_number);
    if (!whatsapp.ok) errors.push(...whatsapp.errors);

    const instagram = parseOptionalText(form.instagram, 60);

    if (errors.length) {
      const raw = await getRawSettings(c.env);
      return c.html(
        String(AdminSettingsPage({ session: c.get("admin"), settings, raw, errors })),
        400,
      );
    }

    await updateSettings(c.env, {
      siteName: siteName.ok ? siteName.data : settings.siteName,
      siteUrl: siteUrl.ok ? siteUrl.data : settings.siteUrl,
      whatsappNumber: whatsapp.ok ? whatsapp.data : settings.whatsappNumber,
      ...(instagram !== null ? { instagram } : {}),
    });

    // 🔑 ابطال فوری کش — الزام یکپارچگی فاز ۳
    await bumpSettingsVersion(c.env);

    return c.redirect(backTo("/admin/settings", "notice", "settings"), 303);
  });

  /* ============================ استعلام‌ها ============================ */

  admin.get("/inquiries", async (c) => {
    const settings = await getSettingsCached(c.env);
    const [inquiries, counts] = await Promise.all([listInquiries(c.env, 200), countInquiriesByStatus(c.env)]);

    return c.html(
      String(
        AdminInquiriesPage({
          session: c.get("admin"),
          settings,
          inquiries,
          counts,
          ...(c.req.query("notice") ? { notice: noticeFromQuery(c.req.query("notice")) } : {}),
        }),
      ),
    );
  });

  admin.post("/inquiries/:id/status", async (c) => {
    const id = parseId(c.req.param("id"));
    if (!id) return c.redirect(backTo("/admin/inquiries", "error", "invalid"), 303);

    const form = await readForm(c);
    const status = form.status;
    if (!isInquiryStatus(status)) return c.redirect(backTo("/admin/inquiries", "error", "invalid"), 303);

    await updateInquiryStatus(c.env, id, status);
    return c.redirect(backTo("/admin/inquiries", "notice", "inquiry"), 303);
  });

  /* ============================ ۴۰۴ پنل ============================ */

  admin.notFound((c) => c.redirect(backTo("/admin", "error", "notfound"), 303));

  return admin;
}

/* ============================ ابزارهای داخلی ============================ */

type ParsedBody = Record<string, unknown>;

/** خواندن فرم به شیء ساده — فقط ورودی‌های متنی (رفتار قبلی، دست‌نخورده) */
async function readForm(c: { req: { parseBody: () => Promise<ParsedBody> } }): Promise<Record<string, string>> {
  const body = await c.req.parseBody();
  return fieldsOf(body);
}

/**
 * خواندن هم‌زمان فیلدهای متنی و فایل‌ها.
 * `readForm` قدیمی دست‌نخورده ماند تا رفتار بقیه‌ی هندلرها عوض نشود؛
 * این helper فقط جایی استفاده می‌شود که آپلود فایل داریم.
 */
async function readFormAndFiles(
  c: { req: { parseBody: () => Promise<ParsedBody> } },
): Promise<{ fields: Record<string, string>; files: Record<string, File> }> {
  const body = await c.req.parseBody();
  const files: Record<string, File> = {};
  for (const [key, value] of Object.entries(body)) {
    if (value instanceof File) files[key] = value;
  }
  return { fields: fieldsOf(body), files };
}

/** ساخت شیء متنی؛ برای فایل‌ها فقط نام نگه داشته می‌شود (سازگاری با کد قبلی) */
function fieldsOf(body: ParsedBody): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(body)) {
    if (typeof value === "string") out[key] = value;
    else if (value instanceof File) out[key] = value.name;
  }
  return out;
}

/**
 * آپلود فایل انتخاب‌شده از گالری به D1.
 * - `file` می‌تواند undefined باشد (کاربر فایلی انتخاب نکرده) → ok با data: null
 * - `storeUpload` همه‌ی اعتبارسنجی‌ها را انجام می‌دهد (حجم، type، magic bytes)
 * - فایل **بایت‌به‌بایت** ذخیره می‌شود؛ هیچ تغییری روی آن داده نمی‌شود
 */
async function handleImageUpload(
  env: Env,
  file: File | undefined,
): Promise<{ ok: true; data: { path: string; width: number | null; height: number | null; contentType: string } | null } | { ok: false; code: string }> {
  if (!file || !file.size) return { ok: true, data: null };
  const stored = await storeUpload(env, file);
  if (!stored.ok) return { ok: false, code: stored.code };
  return {
    ok: true,
    data: {
      path: stored.data.path,
      width: stored.data.width,
      height: stored.data.height,
      contentType: stored.data.contentType,
    },
  };
}

/** کپی ورودی‌های فرم روی مقادیر صفحه (برای نمایش مجدد با خطا) */
function applyFormToValues(
  values: ReturnType<typeof productFormValues>,
  form: Record<string, string>,
): void {
  values.title_fa = String(form.title_fa ?? values.title_fa);
  values.description = String(form.description ?? values.description);
  values.weight_grams = String(form.weight_grams ?? values.weight_grams);
  values.weight_soot = String(form.weight_soot ?? values.weight_soot);
  values.purity = String(form.purity ?? values.purity);
  values.dimensions = String(form.dimensions ?? values.dimensions);
  values.category_id = String(form.category_id ?? values.category_id);
  values.status = form.status === "published" ? "published" : "draft";
  values.featured = parseCheckbox(form.featured) || String(form.featured ?? "") === "1";
}

/** افزودن تصویر آپلودی که همراه فرم آمده است */
async function importNewImages(
  env: Env,
  productId: number,
  form: Record<string, string>,
  uploaded: { path: string; width: number | null; height: number | null } | null,
  productTitle: string,
): Promise<void> {
  if (!uploaded) return;
  await addProductImage(env, productId, {
    path: uploaded.path,
    // alt خالی → عنوان محصول (الزام a11y اسپک)
    altFa: parseOptionalText(form.new_image_alt, 200) ?? productTitle,
    width: uploaded.width,
    height: uploaded.height,
  });
}
