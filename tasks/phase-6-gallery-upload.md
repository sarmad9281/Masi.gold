# تسک فاز ۶ — آپلود عکس از گالری در پنل مدیریت

## زمینه (مشکل گزارش‌شده توسط کارفرما)
در فرم محصولِ پنل `/admin` برای افزودن تصویر فقط یک ورودی متنی «مسیر» وجود دارد:
کارفرما نمی‌تواند عکس را از گالری گوشی انتخاب و آپلود کند. همچنین `readForm`
در `src/routes/admin.ts` فایل‌های آپلودی را نادیده می‌گیرد (فقط `File.name` را نگه می‌دارد).

## خواسته‌های صریح کارفرما (غیرقابل مذاکره)
1. افزودن تصویر **فقط با انتخاب فایل از گالری** — `<input type="file" accept="image/*">`
   بدون صفت `capture` (بدون `capture` منوی گالری/فایل باز می‌شود؛ با `capture` دوربین باز می‌شود — ممنوع).
2. آپلود **بایت‌به‌بایت بدون هیچ تغییری**: بدون برش، بدون تغییر ابعاد (resize)،
   بدون re-encode یا فشرده‌سازی. همان فایلی که انتخاب شد باید ذخیره و سرو شود.
3. **بدون R2** (تصمیم قطعی قبلی پروژه — `docs/05-images-no-r2.md`).

## طرح تأییدشده توسط کارفرما

### ۱. مایگریشن `migrations/0008_gallery_media.sql`
```sql
CREATE TABLE IF NOT EXISTS product_media (
  id           TEXT PRIMARY KEY,          -- crypto.randomUUID()
  content_type TEXT NOT NULL,             -- image/jpeg و…
  byte_size    INTEGER NOT NULL,
  created_at   TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS product_media_chunks (
  media_id TEXT NOT NULL,
  seq      INTEGER NOT NULL,              -- 0,1,2…
  bytes    BLOB NOT NULL,
  PRIMARY KEY (media_id, seq)
);
ALTER TABLE product_images ADD COLUMN width  INTEGER;
ALTER TABLE product_images ADD COLUMN height INTEGER;
```
- مایگریشن‌ها فقط یک‌بار اجرا می‌شوند (D1 مسیرها را ثبت می‌کند)؛ `ALTER TABLE … ADD COLUMN`
  بدون `IF NOT EXISTS` مشکلی ندارد. ولی فایل باید با بقیه مایگریشن‌ها سازگار و تمیز باشد.
- **چرا قطعه‌بندی؟** سقف D1 برای هر مقدار BLOB/رشته/ردیف = **۲٬۰۰۰٬۰۰۰ باایت**
  (منبع: developers.cloudflare.com/d1/platform/limits). عکس گوشی معمولاً ۲–۸ مگابایت است؛
  با برش به قطعات ≤ ۱٬۹۰۰٬۰۰۰ باایت، هر عکسِ معتبرِ تا ۲۵ مگابایت بدون کوچک‌ترین تغییر ذخیره می‌شود.
  این عدد را تغییر نده و «بهینه»‌اش نکن.

### ۲. آپلود در `src/routes/admin.ts`
- یک helper جدید `readFormAndFiles(c)` که هر دو را برگرداند:
  `{ fields: Record<string,string>, files: Record<string, File> }`
  (`readForm` فعلی یا روی همین بنا شود یا دست‌نخورده بماند — رفتار هندلرهای دیگر نباید عوض شود).
- فرم‌های محصول (`src/pages/admin/product-edit.ts` — هم حالت edit و هم new)
  باید `enctype="multipart/form-data"` داشته باشند.
- کلید فایل در فرم: **`new_image_file`**. کلید alt: `new_image_alt` (مثل امروز).
- اعتبارسنجی قبل از هر نوشتن در D1:
  - `file.size` بین ۱ باایت تا **۲۵ مگابایت**
  - `file.type` شروع با `image/`
  - magic bytes واقعی: JPEG `FF D8 FF`، PNG `89 50 4E 47`، WebP `RIFF….WEBP`،
    GIF `GIF8`، AVIF/HEIC `….ftyp`
- خواندن ابعاد **سروری** از هدر فایل (بدون کتابخانه سنگین):
  - PNG: IHDR (بایت 16–24)
  - JPEG: اسکن марکر SOF0/1/2 (C0/C1/C2)
  - WebP: VP8/VP8L/VP8X
  - GIF: بایت 6–10
  نتیجه در `product_images.width/height` ذخیره شود (برای `<img width/height>` در سایت).
- ذخیره‌سازی:
  1. `INSERT INTO product_media` (id, content_type, byte_size, created_at)
  2. `File.arrayBuffer()` → برش‌های ≤ ۱٬۹۰۰٬۰۰۰ باایت → `db.batch` از
     `INSERT INTO product_media_chunks` (هر statement حداکثر ۳ پارامتر — سقف D1)
  3. `product_images.path = "/media/<uuid>"`، alt از `new_image_alt`
     (خالی → `title_fa` محصول برای a11y)، `width/height` از مرحله ۴، `sort` = بعد از آخرین تصویر.
- در فرم edit: این تصویر به لیست `kept` قبل از `replaceProductImages` اضافه شود
  (نکته: `replaceProductImages` همه ردیف‌ها را بازنویسی می‌کند — ابعادِ تصاویرِ موجود
  باید از `found.images` حفظ شود، چون در فرم فقط path/alt هر ردیف است).
- در فرم new: از `importNewImages` با همان منطق فایل.
- خطای اعتبارسنجی: redirect با `backTo(..., "error", code)` و افزودن کدهای فارسی به
  `NOTICES` در `src/routes/admin.ts` (مثل `upload_too_big`، `upload_bad_type`، `upload_failed`).
- **ورودی دستی مسیرِ «افزودن تصویر جدید» حذف و با فایل‌پیکر جایگزین شود؛**
  ویرایش مسیر/alt تصاویر موجود سر جایش بماند.

### ۳. سرو تصویر — `GET /media/:id` در `src/index.ts`
- اعتبارسنجی شناسه: regex UUID (بدون نقطه‌گذاری اضافه)؛ نامعتبر → 404.
- کش لبه: اول `caches.default.match(c.req.raw)` → در صورت hit همان response برگردد؛
  پس از ساخت پاسخ، `c.executionCtx.waitUntil(caches.default.put(...))` با `response.clone()`.
- خواندن `product_media` + `product_media_chunks ORDER BY seq` → الحاق در حافظه → پاسخ.
- هدرها: `Content-Type` همان content_type ذخیره‌شده، `Content-Length` از byte_size،
  `Cache-Control: public, max-age=31536000, immutable`.
- نبودِ ردیف → 404. این روت عمومی است و **بعد** از middlewareهای موجود ثبت شود
  (قفل سایت مثل بقیه صفحات 503 بدهد — رفتار سازگار).
- نکته: `not_found_handling = "none"` در wrangler.toml یعنی مسیرهای موجود در worker
  از assets عبور می‌کنند — `/media/*` با فایل‌های public تداخل ندارد.

### ۴. نمایش در سایت — `src/lib/images.ts` + data
- `buildResponsiveImage(path, alt, opts)` آرگومان اختیاری `width?: number, height?: number`
  بگیرد؛ در شاخه fallback (مسیرهای غیر `/images/products/`، یعنی `/media/…`)
  از همین ابعاد استفاده شود (پیش‌فرض فعلی 800×848 فقط برای مسیرهای قدیمی بماند).
- `src/lib/admin/data.ts`: در SELECT لیست محصولات، `pi.width` و `pi.height` هم کنار
  `image_path` خوانده شود؛ نوع `Product` فیلدهای `image_width`/`image_height` پیدا کند
  (نکته: صفحه محصول از `SELECT *` ردیف تصویر استفاده می‌کند — خودش درست می‌شود).
- همه call siteها ابعاد را پاس بدهند: `product-card.ts`، `home.ts` (۴ جا)，
  `product.ts` (hero + گالری)، `static-pages.ts`، `jsonld.ts`.
- در پنل admin، thumbnail ردیف تصویر (`src/pages/admin/product-edit.ts` حدود خط ۱۹۲)
  همیشه `-400.webp` می‌چسباند: برای مسیرهای `/media/` از خود `path` استفاده شود
  (شرط `startsWith("/images/products/")`)، برای بقیه رفتار فعلی.

### ۵. `parseImagePath` در `src/lib/admin/validation.ts`
- علاوه بر مسیرهای فعلی، مسیر `/media/<uuid36>` را معتبر برگرداند
  (همان regex UUID از بند ۳). بقیه قواعد (نرمال‌سازی، ردِ قیمت و…) دست نخورند.

### ۶. UI فرم محصول — `src/pages/admin/product-edit.ts`
- بخش «افزودن تصویر جدید»:
  ```html
  <input type="file" id="new_image_file" name="new_image_file" accept="image/*">
  <input name="new_image_alt" placeholder="متن جایگزین فارسی" maxlength="200">
  ```
  به‌همراه متن راهنمای فارسی: «عکس را از گالری انتخاب کنید؛ با همان سایز اصلی و بدون تغییر آپلود می‌شود.»
- **بدون JS اجباری** — پیکر فایل بومی کافی است؛ پیش‌نمایش اختیاری فقط با `URL.createObjectURL`
  و بدون هیچ تغییری روی فایل.
- RTL، اعداد فارسی در متن‌ها، بدون قیمت.

## قوانین ثابت پروژه (بدون استثنا)
- **هیچ قیمتی** در هیچ‌جای کد/UI نمایش داده نشود (گارد CI).
- فونت فقط Estedad — چیزی به CSS فونت اضافه نشود.
- `weight_soot` و منطق وزن دست نخورند.
- D1: نام `Masigold-db`، ID `5770911f-b404-4309-8d15-7ceebe33b6c8`، Binding `DB`.
- معماری را عوض نکن؛ R2/KV/سرویس جدید اضافه نکن؛ حدس نزن — اگر مبهم بود سؤال بپرس.
- `docs/02-database-schema.md` و `docs/05-images-no-r2.md` را در همان PR به‌روز کن
  (جداول جدید + توضیح سرو `/media`).

## تست‌ها (اجباری)
- `npm run typecheck`، `npm test` (واحد + e2e) و گارد no-price همه سبز.
- `tests/schema.test.ts` مایگریشن‌ها را از پوشه `migrations/` می‌خواند — اگر به تطبیق نیاز داشت فقط
  با تغییراتِ ناشی از اسپک جدید ویرایش کن (منطق تست را شل نکن).
- تست واحد جدید برای قطعه‌بندی/الحاق: درج blob نمونه ۳ قطعه‌ای در حافظه →
  بازخوانی → برابری بایت‌به‌بایت + درستی content_type/byte_size.
- اگر e2e قابل اجرا بود: یک GET `/media/:id` با هدرهای کش و برابری بدنه.

## Definition of Done
- PR به `main` با توضیح کامل؛ CI سبز (Typecheck · Tests · No-price + سایر چک‌ها).
- لینک Preview در توضیح PR.
- پس از Push، مدیر پروژه را خبر کن تا QA کند — بدون تأیید او merge نکن.
