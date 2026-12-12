/**
 * پنل کارفرما — فرم محصول (ساخت/ویرایش)
 * -------------------------------------------------------------------------
 * دو ستون در دسکتاپ: فرم اصلی + کنار (وضعیت، دسته، ویژه)
 * وزن: دو فیلد گرم/سوت با پیش‌نمایش زنده («۱ گرم و ۷۵۰ سوت — مجموع: ۱۷۵۰ سوت»)
 * تصاویر: متادیتای مسیر/alt/ترتیب — بدون آپلود باینری (docs/05)
 */

import { formatFaNumber } from "../../lib/weight-core";
import { html, type SafeHtml } from "../../lib/html";
import { AdminShell, ADMIN_ICONS, CLIENT_NAV } from "../../components/admin-shell";
import { Alert } from "../../lib/admin/ui-html";
import type { SiteSettings, Product, ProductImage } from "../../lib/types";
import type { SessionInfo } from "../../lib/admin/session";
import { formatWeightFa } from "../../lib/weight";

export interface ProductFormValues {
  title_fa: string;
  slug: string;
  description: string;
  category_id: string;
  weight_grams: string;
  weight_soot: string;
  purity: string;
  dimensions: string;
  status: "draft" | "published";
  featured: boolean;
}

/** ساخت مقادیر فرم از محصول موجود (یا خالی برای جدید) */
export function productFormValues(
  product: Product | null,
  opts: { autoSlug?: string } = {},
): ProductFormValues {
  if (!product) {
    return {
      title_fa: "",
      slug: opts.autoSlug ?? "",
      description: "",
      category_id: "",
      weight_grams: "",
      weight_soot: "",
      purity: "۱۸ عیار",
      dimensions: "",
      status: "draft",
      featured: false,
    };
  }

  const grams = Math.floor(product.weight_soot / 1000);
  const soot = product.weight_soot % 1000;

  return {
    title_fa: product.title_fa,
    slug: product.slug,
    description: product.description ?? "",
    category_id: product.category_id ? String(product.category_id) : "",
    // اگر سوت صفر است، فیلد خالی بماند تا ادمین فقط «۲ گرم» ببیند
    weight_grams: String(grams),
    weight_soot: soot > 0 ? String(soot) : "",
    purity: product.purity ?? "",
    dimensions: product.dimensions ?? "",
    status: product.status,
    featured: product.featured === 1,
  };
}

export function AdminProductEditPage(opts: {
  session: SessionInfo;
  settings: SiteSettings;
  mode: "new" | "edit";
  productId: number | null;
  values: ProductFormValues;
  images: ProductImage[];
  categories: { id: number; slug: string; name_fa: string }[];
  errors: { field: string; message: string }[];
  notice?: string;
}): SafeHtml {
  const { session, settings, mode, productId, values, images, categories, errors, notice } = opts;
  const isNew = mode === "new";
  const action = isNew ? "/admin/products/new" : `/admin/products/${productId}`;
  const errorFor = (field: string) => errors.find((e) => e.field === field)?.message;

  // پیش‌نمایش اولیه — JS آن را زنده می‌کند، اما HTML باید بدون JS هم درست باشد
  const initialTotal =
    Number(values.weight_grams || "0") * 1000 + Number(values.weight_soot || "0");
  const initialPreview = initialTotal > 0 ? formatWeightFa(initialTotal) : "وزن را وارد کنید";

  return AdminShell({
    role: "client",
    title: isNew ? "محصول جدید" : `ویرایش «${values.title_fa}»`,
    subtitle: isNew
      ? "نام تکراری مجاز است — اسلاگ به‌صورت خودکار یکتا می‌شود."
      : "تغییرات پس از ذخیره بلافاصله در فروشگاه دیده می‌شوند.",
    username: session.user.username,
    currentPath: "/admin/products",
    settings,
    nav: CLIENT_NAV,
    scripts: ["/js/admin-shell.js"],
    actions: `<a class="admin-btn" href="/admin/products">بازگشت به فهرست</a>${
      !isNew ? `<a class="admin-btn" href="/products/${values.slug}" target="_blank" rel="noopener">مشاهده در سایت</a>` : ""
    }`,
    body: html`
      ${notice ? Alert("ok", notice) : ""}
      ${errors.length
        ? Alert("error", errors.map((e) => e.message).join(" ") || "خطایی در فرم وجود دارد.")
        : ""}

      <form class="admin-form" method="post" action="${action}" enctype="multipart/form-data" novalidate>
        <div class="admin-split">
          <!-- ---------------- ستون اصلی ---------------- -->
          <div>
            <section class="admin-card">
              <div class="admin-card-head">
                <h2 class="admin-card-title">${ADMIN_ICONS.plaque}<span>مشخصات محصول</span></h2>
              </div>
              <div class="admin-card-body admin-form">
                <div class="admin-field">
                  <label class="admin-label" for="title_fa">نام محصول <span class="admin-label-hint">(تکراری مجاز است)</span></label>
                  <input class="admin-input" id="title_fa" name="title_fa" type="text" value="${values.title_fa}" maxlength="160" required data-title-input autocomplete="off">
                  ${errorFor("title_fa") ? html`<p class="admin-error-text">${errorFor("title_fa")}</p>` : ""}
                </div>

                <div class="admin-field">
                  <label class="admin-label" for="slug">اسلاگ (آدرس) <span class="admin-label-hint">— خالی بگذارید تا از نام ساخته شود</span></label>
                  <input class="admin-input" id="slug" name="slug" type="text" value="${values.slug}" maxlength="80" data-slug-input data-slug-locked="${values.slug ? "1" : "0"}" dir="ltr" style="text-align:start" placeholder="plaque-ghalb-3" autocomplete="off">
                  <p class="admin-help">اگر تکراری باشد، به‌صورت خودکار پسوند عددی می‌گیرد (مثل <code dir="ltr">plaque-ghalb-2</code>).</p>
                </div>

                <div class="admin-field">
                  <label class="admin-label" for="description">توضیح</label>
                  <textarea class="admin-textarea" id="description" name="description" maxlength="4000" placeholder="درباره‌ی طرح، خطاطی و ظرافت این قطعه…">${values.description}</textarea>
                </div>

                <!-- ---------- وزن: دو فیلد + پیش‌نمایش زنده ---------- -->
                <div class="admin-weight-group" data-weight-group>
                  <label class="admin-label" style="margin-block-end:.55rem">وزن <span class="admin-label-hint">(فقط عدد صحیح)</span></label>
                  <div class="admin-weight-fields">
                    <div class="admin-field">
                      <label class="admin-label" for="weight_grams" style="font-size:.73rem;font-weight:500">گرم</label>
                      <div class="admin-weight-input-wrap">
                        <input class="admin-input" id="weight_grams" name="weight_grams" type="text" inputmode="numeric" value="${values.weight_grams}" placeholder="۱" data-weight-grams autocomplete="off" aria-describedby="weight_help">
                      </div>
                    </div>
                    <div class="admin-field">
                      <label class="admin-label" for="weight_soot" style="font-size:.73rem;font-weight:500">سوت</label>
                      <div class="admin-weight-input-wrap">
                        <input class="admin-input" id="weight_soot" name="weight_soot" type="text" inputmode="numeric" value="${values.weight_soot}" placeholder="۰ تا ۹۹۹" data-weight-soot autocomplete="off" aria-describedby="weight_help">
                      </div>
                    </div>
                  </div>

                  <div class="admin-weight-preview" data-weight-preview aria-live="polite">
                    <span class="admin-weight-preview-label">پیش‌نمایش</span>
                    <strong class="admin-weight-preview-value" data-weight-value>${initialPreview}</strong>
                    <span class="admin-weight-preview-soot" data-weight-total>${initialTotal > 0 ? `مجموع: ${formatFaNumber(initialTotal)} سوت` : ""}</span>
                  </div>
                  ${errorFor("weight") ? html`<p class="admin-error-text" style="margin-block-start:.5rem">${errorFor("weight")}</p>` : ""}
                  <p class="admin-help" id="weight_help" style="margin-block-start:.5rem">۱ گرم = ۱۰۰۰ سوت. همین‌جا دقیقاً همان چیزی را می‌بینید که روی سایت و در پیام واتساپ نمایش داده می‌شود.</p>
                </div>

                <div class="admin-field-row">
                  <div class="admin-field">
                    <label class="admin-label" for="purity">عیار</label>
                    <input class="admin-input" id="purity" name="purity" type="text" value="${values.purity}" maxlength="60" placeholder="۱۸ عیار">
                  </div>
                  <div class="admin-field">
                    <label class="admin-label" for="dimensions">ابعاد</label>
                    <input class="admin-input" id="dimensions" name="dimensions" type="text" value="${values.dimensions}" maxlength="120" placeholder="۱.۵ × ۱.۲ سانتی‌متر">
                  </div>
                </div>
              </div>
            </section>

            <!-- ---------- تصاویر: فقط متادیتا ---------- -->
            <section class="admin-card">
              <div class="admin-card-head">
                <h2 class="admin-card-title">${ADMIN_ICONS.image}<span>تصاویر</span></h2>
                <span class="admin-help" style="margin:0">عکس را از گالری انتخاب کنید — بایت‌به‌بایت بدون تغییر ذخیره می‌شود</span>
              </div>
              <div class="admin-card-body">
                ${images.length === 0
                  ? html`<p class="admin-help" style="margin:0 0 .85rem">
                      هنوز تصویری ثبت نشده. عکس را از گالری گوشی انتخاب کنید؛ همان فایل، با همان ابعاد و کیفیت اصلی ذخیره می‌شود.
                    </p>`
                  : html``}

                <div class="admin-image-list" data-image-list>
                  ${images.map(
                    (image, index) => html`
                      <div class="admin-image-row">
                        <img src="${image.path.startsWith("/media/") ? image.path : `${image.path}-400.webp`}" alt="${image.alt_fa ?? ""}" loading="lazy" width="56" height="56" onerror="this.style.visibility='hidden'">
                        <div class="admin-image-fields">
                          <input class="admin-input" name="image_path_${image.id}" value="${image.path}" placeholder="/images/products/slug/01.webp" dir="ltr" style="text-align:start" aria-label="مسیر تصویر ${index + 1}">
                          <input class="admin-input" name="image_alt_${image.id}" value="${image.alt_fa ?? ""}" placeholder="متن جایگزین فارسی" maxlength="200" aria-label="متن جایگزین تصویر ${index + 1}">
                        </div>
                        <div class="admin-row-actions" style="flex-direction:column;gap:.25rem">
                          <span class="admin-image-index">${toFa(index + 1)}</span>
                          <label class="admin-help" style="display:flex;align-items:center;gap:.25rem;font-size:.68rem">
                            <input type="checkbox" name="image_delete_${image.id}" value="1" aria-label="حذف تصویر ${index + 1}">
                            حذف
                          </label>
                        </div>
                      </div>
                    `,
                  )}
                </div>

                <div class="admin-field" style="margin-block-start:.9rem">
                  <label class="admin-label" for="new_image_file">افزودن عکس از گالری</label>
                  <p class="admin-help" id="new_image_file_help" style="margin:0 0 .5rem">
                    عکس را از گالری انتخاب کنید؛ با همان سایز اصلی و بدون تغییر آپلود می‌شود.
                  </p>
                  <div class="admin-image-row" style="grid-template-columns:minmax(0,1fr);padding:.6rem;background:var(--c-cream-deep)">
                    <div class="admin-image-fields">
                      <input class="admin-input" id="new_image_file" name="new_image_file" type="file" accept="image/*" aria-describedby="new_image_file_help">
                      <input class="admin-input" name="new_image_alt" placeholder="متن جایگزین فارسی (اختیاری — خالی بماند، عنوان محصول می‌شود)" maxlength="200">
                      <img data-upload-preview alt="" hidden style="max-inline-size:8rem;max-block-size:8rem;border-radius:.5rem;margin-block-start:.35rem">
                    </div>
                  </div>
                  ${errorFor("new_image_file") ? html`<p class="admin-error-text" style="margin-block-start:.5rem">${errorFor("new_image_file")}</p>` : ""}
                </div>
              </div>
            </section>
          </div>

          <!-- ---------------- ستون کنار ---------------- -->
          <div>
            <section class="admin-card">
              <div class="admin-card-head">
                <h2 class="admin-card-title">${ADMIN_ICONS.sliders}<span>انتشار</span></h2>
              </div>
              <div class="admin-card-body admin-form">
                <div class="admin-field">
                  <label class="admin-label" for="status">وضعیت</label>
                  <select class="admin-select" id="status" name="status">
                    <option value="draft" ${values.status === "draft" ? "selected" : ""}>پیش‌نویس (در سایت دیده نمی‌شود)</option>
                    <option value="published" ${values.status === "published" ? "selected" : ""}>منتشرشده (در سایت دیده می‌شود)</option>
                  </select>
                </div>

                <div class="admin-field">
                  <label class="admin-label" for="category_id">دسته‌بندی</label>
                  <select class="admin-select" id="category_id" name="category_id">
                    <option value="">بدون دسته</option>
                    ${categories.map(
                      (category) => html`<option value="${category.id}" ${values.category_id === String(category.id) ? "selected" : ""}>${category.name_fa}</option>`,
                    )}
                  </select>
                </div>

                <label class="admin-check">
                  <input type="checkbox" name="featured" value="1" ${values.featured ? "checked" : ""}>
                  نمایش در بخش «ویژه» صفحه‌ی اصلی
                </label>

                <div class="admin-form-actions">
                  <button class="admin-btn admin-btn-primary admin-btn-block" type="submit">
                    ${isNew ? "ثبت محصول" : "ذخیره تغییرات"}
                  </button>
                </div>
              </div>
            </section>

            <section class="admin-card">
              <div class="admin-card-body">
                <p class="admin-help" style="margin:0 0 .6rem">
                  اسلاگ فعلی: <code dir="ltr">${values.slug || "—"}</code>
                </p>
                <p class="admin-help" style="margin:0">
                  مسیر تصاویر باید با اسلاگ هم‌خوان باشد تا لینک‌ها و srcset درست ساخته شوند.
                </p>
              </div>
            </section>
          </div>
        </div>
      </form>
    `,
  });
}

function toFa(value: number): string {
  return String(value).replace(/[0-9]/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)] as string);
}
