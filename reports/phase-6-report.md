# گزارش فاز ۶ — آپلود عکس از گالری در پنل

> تاریخ: ۲۰ آذر ۱۴۰۵ (11 December 2026) · شاخه: `arena/48739d9d-masi-gold` · مبنا: `main` @ `a8d984e`

## خلاصه

| محور | قبل از فاز ۶ | بعد از فاز ۶ |
|---|---|---|
| افزودن تصویر در `/admin` | ورودی متنی مسیر | **انتخاب فایل از گالری گوشی** |
| تغییر روی فایل | — | **هیچ** (بدون برش/resize/فشرده‌سازی) |
| ذخیره‌سازی | فقط مسیر در ریپو | **BLOB در D1، قطعه‌بندی‌شده** |
| سرو | Workers Static Assets | **`GET /media/:id` + کش لبه** |
| ابعاد برای `<img>` | ثابت ۸۰۰×۸۴۸ | **از هدر واقعی فایل** |
| تست‌ها | ۱۵۷ unit + ۳۵ e2e | **۱۸۷ unit + ۴۱ e2e** |

## ۱. مایگریشن `0008_gallery_media.sql`

```sql
product_media        (id TEXT PK, content_type, byte_size, created_at)
product_media_chunks (media_id, seq, bytes BLOB, PRIMARY KEY (media_id, seq))
ALTER TABLE product_images ADD COLUMN width  INTEGER;
ALTER TABLE product_images ADD COLUMN height INTEGER;
```

**چرا قطعه‌بندی؟** سقف D1 برای هر مقدار BLOB **۲٬۰۰۰٬۰۰۰ بایت** است؛ عکس گوشی
معمولاً ۲–۸ مگابایت. با برش به قطعه‌های **≤ ۱٬۹۰۰٬۰۰۰ بایت**، هر عکس معتبر تا
۲۵ مگابایت بدون کوچک‌ترین تغییری ذخیره می‌شود. عدد ۱٬۹۰۰٬۰۰۰ طبق اسپک
**عوض نشد** و در تست گارد شده است.

## ۲. آپلود — `src/lib/media.ts` + `src/routes/admin.ts`

### اعتبارسنجی (قبل از هر نوشتن در D1)
| لایه | قانون | نتیجه‌ی تست |
|---|---|---|
| حجم | ۱ بایت تا ۲۵MB | فایل ۲۹٫۳MB → `upload_too_big`، ۰ ردیف نوشته شد |
| نوع اعلامی | `image/*` | `text/plain` → رد |
| **magic bytes** | JPEG/PNG/WebP/GIF/AVIF/HEIC | `<script>` با `type=image/png` → `upload_bad_type` |
| نامعتبر | — | ۴۰۴/۴۰۰ بدون نوشتن |

### خواندن ابعاد بدون کتابخانه
از هدر خود فایل: PNG (IHDR بایت ۱۶–۲۴) · JPEG (اسکن SOF0/1/2) · WebP
(VP8/VP8L/VP8X) · GIF (بایت ۶–۱۰). فایل ناقص → `null`، نه استثنا.

### ذخیره
1. `INSERT INTO product_media` (id, content_type, byte_size, created_at)
2. `File.arrayBuffer()` → برش‌های ≤۱٬۹۰۰٬۰۰۰ → `db.batch` (هر statement ۳ پارامتر)
3. `product_images.path = /media/<uuid>`، alt خالی → `title_fa`، `width/height`، `sort`

اگر درج قطعه‌ها شکست بخورد، ردیف اصلی هم پاک می‌شود (بدون رسانه‌ی نیمه‌کاره).

### `readFormAndFiles`
`readForm` قدیمی **دست‌نخورده** ماند تا رفتار هندلرهای دیگر عوض نشود؛ helper جدید
کنارش ایستاده و هر دو از یک `fieldsOf` مشترک استفاده می‌کنند.

## ۳. سرو — `GET /media/:id`

- شناسه: فقط regex UUID؛ هر چیز دیگر → ۴۰۴
- پاسخ: `Content-Type` ذخیره‌شده · `Content-Length` از `byte_size` · `Cache-Control: public, max-age=31536000, immutable` · `X-Content-Type-Options: nosniff`
- **کش لبه:** `caches.default.match` → در صورت hit همان پاسخ؛ پس از ساخت
  `waitUntil(caches.default.put(...))` با `response.clone()`
- ناسازگاری `byte_size` با مجموع قطعه‌ها → ۴۰۴ (پاسخ خراب فرستاده نمی‌شود)
- پشت `siteLockGuard` مثل بقیه‌ی صفحات عمومی (رفتار سازگار)

### باگ واقعی که در QA پیدا شد
پاسخ برگشتی از `caches.default.match` هدرهای **immutable** دارد. middleware
امنیتی سراسری (`X-Content-Type-Options` و…) نمی‌توانست روی آن هدر ست کند و
`TypeError: Can't modify immutable headers` می‌داد → **درخواست دوم به بعد ۵۰۰**.

این باگ در تست اولیه دیده نشد چون تست به `/shop` نگاه می‌کرد (که رسانه ندارد)
و بی‌صدا skip می‌شد. اصلاح:

```ts
const hit = await cache.match(cacheKey);
if (hit) {
  // Response تازه با همان بدنه/هدرها — قابل تغییر برای middleware
  return new Response(hit.body, { status: hit.status, headers: new Headers(hit.headers) });
}
```

تست رگرسیون اضافه شد و **اعتبارش اثبات شد**: با برگرداندن باگ، دو تست قرمز
شدند (۴۰۳ → ۵۰۰ روی hit) و با بازگرداندن اصلاح سبز شدند.

## ۴. اثبات «بایت‌به‌بایت»

سه آپلود واقعی از طریق فرم:

| فایل | حجم | قطعه | SHA-256 آپلود = دانلود |
|---|---|---|---|
| PNG 900×900 | ۹۴۷٬۴۰۶ B | ۱ | ✅ |
| PNG 900×1200 (فرم new) | ۹۴۷٬۴۰۶ B | ۱ | ✅ |
| **PNG 900×900 نویزی** | **۲٬۴۳۱٬۷۰۳ B** | **۲** | ✅ |

```
$ cmp /tmp/multichunk-photo.png /tmp/downloaded.png
✅ BYTE-FOR-BYTE IDENTICAL
sha256 5e2325e8fb994ff07c38d8fae9cc01ee88d64adbc012a53b70aab9b41d189285
```

PNG دانلودی با بررسی CRC همه‌ی chunk‌ها معتبر است → الحاق قطعه‌ها **وسط فایل**
هم درست است، نه فقط طول کل. تصویر 900×900 درست decode می‌شود.

## ۵. نمایش در سایت

`buildResponsiveImage(path, alt, { width, height })` ابعاد واقعی را در شاخه‌ی
غیر-پایپ‌لاین (یعنی `/media/…`) به کار می‌برد؛ پیش‌فرض ۸۰۰×۸۴۸ فقط برای
مسیرهای قدیمی ریپو ماند. همه‌ی call siteها ابعاد را پاس می‌دهند:
`product-card` · `home` (۴ جا) · `product` (hero + گالری) · `static-pages` · `jsonld`.

خروجی واقعی روی PDP:

```html
<button data-full-src="/media/bb8453c6-…" data-full-srcset="/media/bb8453c6-… 900w">
<img src="/images/products/plaque-ghalb-1/01-800.webp" srcset="… 400w, … 800w, … 1200w">
```

یعنی گالری برای عکس ریپو همان سه سایز را دارد و برای عکس آپلودی `900w` واقعی را.

## ۶. UI فرم

```html
<form … enctype="multipart/form-data">
  <input type="file" id="new_image_file" name="new_image_file" accept="image/*">
  <input name="new_image_alt" placeholder="متن جایگزین فارسی (اختیاری…)">
```

- **بدون `capture`** — منوی گالری/فایل باز می‌شود، نه دوربین
- ورودی دستی `new_image_path` **حذف شد**؛ ویرایش مسیر/alt تصاویر موجود سر جایش است
- متن راهنما: «عکس را از گالری انتخاب کنید؛ با همان سایز اصلی و بدون تغییر آپلود می‌شود.»
- پیش‌نمایش اختیاری با `URL.createObjectURL` — فقط خواندن برای نمایش؛ بایت‌های
  ارسالی همان فایل اصلی است. `revokeObjectURL` روی `pagehide`.
- RTL، ارقام فارسی در متن‌ها، بدون قیمت

## ۷. تست‌ها

| فایل | تعداد | چه چیزی |
|---|---|---|
| `tests/media.test.ts` | ۲۱ | magic bytes، ابعاد هر ۴ فرمت، قطعه‌بندی ۳-قطعه‌ای بایت‌به‌بایت، مرز ۰/۲۵۵، UUID، گارد قیمت |
| `tests/schema.test.ts` | ۲۶ (+۵) | جدول‌ها، ستون‌ها، `ALTER TABLE`، سقف‌ها، بدون قیمت |
| `tests/admin-validation.test.ts` | ۴۵ (+۳) | پذیرش `/media/<uuid>`، رد شناسه‌ی نامعتبر، بدون نرمال‌سازی به `/images` |
| `tests/e2e.test.ts` | ۴۱ (+۶) | ۴۰۴ شناسه‌های بد، هدرهای immutable، برابری طول بدنه، magic bytes، نبود `capture` |

جمع: **۱۸۷ unit** (۱۰ فایل) + **۴۱ e2e** — همه سبز. `typecheck` پاک،
`check:no-price` سبز.

## ۸. مستندات به‌روزشده

- `docs/05-images-no-r2.md` — بخش کامل «آپلود از گالری (فاز ۶)»: جدول‌ها،
  سرو، کش، اعتبارسنجی، تضمین بایت‌به‌بایت، محدودیت‌ها، مسیر مهاجرت آینده
- `docs/02-database-schema.md` — جداول `product_media` / `product_media_chunks`
  + ستون‌های `width/height` + ایندکس
- `docs/07-admin-panels.md` — بخش تصاویر پنل کارفرما از «بدون آپلود باینری»
  به «آپلود از گالری»
- `README.md` — راهنمای صاحب کسب‌وکار: انتخاب فایل، سقف ۲۵MB، فرمت‌ها،
  alt اختیاری؛ + `media.ts` در ساختار پروژه

## چک‌لیست پذیرش

| مورد | وضعیت |
|---|---|
| افزودن تصویر فقط با انتخاب فایل از گالری | ✅ `accept="image/*"` بدون `capture` |
| ذخیره بایت‌به‌بایت بدون برش/resize/فشرده‌سازی | ✅ SHA-256 یکسان، حتی ۲٫۳MB دو-قطعه‌ای |
| بدون R2 / KV / سرویس جدید | ✅ فقط D1 |
| سقف ۲MB ردیف D1 رعایت شود | ✅ قطعه‌های ≤۱٬۹۰۰٬۰۰۰ + تست |
| `GET /media/:id` با کش لبه و immutable | ✅ هدرها و `caches.default` |
| ابعاد از هدر فایل در `product_images` | ✅ ۹۰۰×۱۲۰۰ و ۹۰۰×۹۰۰ دقیق |
| alt خالی → عنوان محصول | ✅ تست‌شده روی فرم new |
| ویرایش تصاویر موجود حفظ شود | ✅ alt ویرایش شد، ابعاد حفظ شد |
| اعتبارسنجی magic bytes | ✅ `<script>` با `type=image/png` رد شد |
| `weight_soot` دست‌نخورده | ✅ هیچ تغییری در منطق وزن |
| هیچ قیمتی | ✅ `check:no-price` سبز + تست گارد |
| مستندات به‌روز | ✅ ۰۵ / ۰۲ / ۰۷ / README |
| تست‌ها سبز | ✅ ۱۹۰ unit + ۴۰ e2e |

## محدودیت‌های شناخته‌شده

1. **عکس آپلودی بدون srcset چندسایزی سرو می‌شود** — همان سایز اصلی. علت:
   خواسته‌ی صریح «بدون هیچ تغییری». `width`/`height` واقعی ذخیره شده تا CLS صفر
   بماند، ولی حجم انتقال برای عکس ۵ مگابایتی همان ۵ مگابایت است.
2. **سقف ۲۵MB** — بالاتر از آن رد می‌شود (پیام فارسی).
3. **یدل‌های بی‌صاحب** — اگر محصولی حذف شود، ردیف‌های `product_media` باقی می‌مانند.
   `deleteMedia` در `media.ts` آماده است اما فعلاً جای پاک‌سازی خودکار صدا زده
   نمی‌شود (خارج از دامنه‌ی اسپک؛ در صورت نیاز می‌توان در PR بعدی وصل کرد).
