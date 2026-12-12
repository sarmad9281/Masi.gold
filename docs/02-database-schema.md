# ۰۲ — دیتابیس D1 و سیستم وزن

## اتصال
```toml
[[d1_databases]]
binding = "DB"
database_name = "Masigold-db"
database_id = "5770911f-b404-4309-8d15-7ceebe33b6c8"
```
- در کد: `env.DB`
- مایگریشن‌ها با `wrangler d1 migrations apply DB --local` (توسعه) و `--remote` (انتشار)
- ORM پیشنهادی: Drizzle (تایپ‌سیف) یا SQL خام — انتخاب توسعه‌دهنده در فاز ۱، با تأیید PM

## جداول

### categories
- `id` INTEGER PK
- `slug` TEXT UNIQUE NOT NULL
- `name_fa` TEXT NOT NULL
- `description` TEXT
- `sort` INTEGER DEFAULT 0

### products
- `id` INTEGER PK
- `slug` TEXT UNIQUE NOT NULL — اسلاگ یکتا حتی اگر نام تکراری باشد (مثلاً چند «پلاک قلب»: `plaque-ghalb-1`, `plaque-ghalb-2`)
- `title_fa` TEXT NOT NULL — **می‌تواند تکراری باشد**
- `description` TEXT
- `category_id` INTEGER FK → categories
- `weight_soot` INTEGER NOT NULL CHECK (weight_soot > 0) — **وزن کل به سوت (عدد صحیح)**
- `purity` TEXT (مثلاً «۱۸ عیار»)
- `dimensions` TEXT (اختیاری)
- `status` TEXT DEFAULT 'draft' — مقادیر: `draft` | `published`
- `featured` INTEGER DEFAULT 0 (0/1)
- `created_at`, `updated_at` TEXT (ISO)

**نکته:** هیچ ستون قیمت/اجرت وجود ندارد.

### product_images
- `id` INTEGER PK
- `product_id` INTEGER FK → products
- `path` TEXT NOT NULL — مسیر نسبی؛ یا `/images/products/{slug}/...` (ریپو) یا `/media/{uuid}` (آپلود گالری — فاز ۶)
- `alt_fa` TEXT — خالی بماند، در آپلود با `title_fa` پر می‌شود (a11y)
- `sort` INTEGER DEFAULT 0
- `width` INTEGER NULL — عرض اصلی تصویر (از هدر فایل، فاز ۶)
- `height` INTEGER NULL — ارتفاع اصلی تصویر

### product_media (فاز ۶ — آپلود گالری در D1)
- `id` TEXT PK — `crypto.randomUUID()`
- `content_type` TEXT NOT NULL — `image/jpeg` و…
- `byte_size` INTEGER NOT NULL — طول دقیق فایل اصلی (برای `Content-Length`)
- `created_at` TEXT NOT NULL

### product_media_chunks (فاز ۶)
- `media_id` TEXT NOT NULL
- `seq` INTEGER NOT NULL — ۰، ۱، ۲…
- `bytes` BLOB NOT NULL — حداکثر ۱٬۹۰۰٬۰۰۰ بایت
- `PRIMARY KEY (media_id, seq)`

> **چرا قطعه‌بندی؟** سقف D1 برای هر مقدار = ۲٬۰۰۰٬۰۰۰ بایت. عکس گوشی ۲–۸ مگابایت
> است، پس به قطعه‌های ≤۱٬۹۰۰٬۰۰۰ شکسته و در `GET /media/:id` دوباره چسبانده می‌شود.
> فایل **بایت‌به‌بایت** بدون تغییر می‌ماند. جزئیات سرو و اعتبارسنجی در
> `docs/05-images-no-r2.md`.

### inquiries (در صورت نیاز به ثبت فرم — وگرنه فقط واتساپ)
- `id` INTEGER PK
- `name` TEXT, `phone` TEXT, `message` TEXT
- `status` TEXT DEFAULT 'new'
- `created_at` TEXT

### settings (کلید-مقدار)
- `key` TEXT PK, `value` TEXT
- کلیدهای مورد نیاز: `whatsapp_number` (فقط عدد، بدون +)، `site_name`، `site_url` (برای ساخت لینک محصول در پیام واتساپ)
- کلیدهای فاز ۷ (مایگریشن `0009_credit_settings.sql`): `credit_text` (جمله‌ی فوتر)،
  `credit_whatsapp` (فقط ارقام)، `credit_instagram`، `credit_telegram` (آیدی یا URL).
  پیش‌فرض‌ها با `INSERT OR IGNORE` درج می‌شوند. اگر ردیفی نبود، `getSettings` همان
  پیش‌فرض‌ها را برمی‌گرداند.

### admin_users
- `id` INTEGER PK
- `username` TEXT UNIQUE NOT NULL
- `password_hash` TEXT NOT NULL (هش با Web Crypto — PBKDF2 یا مشابه، هرگز متن ساده ذخیره نشود)

## سیستم وزن گرم و سوت (تصمیم قطعی)

### مبنا
- `۱ گرم = ۱۰۰۰ سوت`
- مثال: «۱ گرم و ۷۵۰ سوت» = `1750` سوت

### ذخیره‌سازی
- فقط `weight_soot` (INTEGER) ذخیره می‌شود — **هرگز float/اعشاری ذخیره نشود** (جلوگیری از خطای `0.1+0.2`)
- محاسبه نمایش:
  - گرم = `floor(weight_soot / 1000)`
  - سوت باقی‌مانده = `weight_soot % 1000`

### تابع نمایش استاندارد (یکسان در محصول، سبد، واتساپ)
- `1750` → «۱ گرم و ۷۵۰ سوت»
- `2000` → «۲ گرم»
- `750` → «۷۵۰ سوت»
- همه اعداد با **ارقام فارسی**

### وزن کل سبد
- جمع `weight_soot × تعداد` برای همه قلم‌ها، بعد تبدیل به همان فرمت

### پنل مدیریت
- دو فیلد جدا: **گرم** (صحیح ≥ ۰) + **سوت** (صحیح ۰ تا ۹۹۹)
- پیش‌نمایش زنده: «۱ گرم و ۷۵۰ سوت (مجموع: ۱۷۵۰ سوت)»
- سیستم مجموع را حساب و ذخیره می‌کند؛ ادمین هرگز با اعشار کار نمی‌کند
- اعتبارسنجی: مجموع > ۰، سوت در بازه ۰-۹۹۹

## ایندکس‌ها
- `products(slug)`, `products(status, featured)`, `product_images(product_id, sort)`
- `product_media_chunks(media_id, seq)` — خواندن مرتب قطعه‌ها (فاز ۶)
- جستجو: FTS5 یا LIKE ساده در V1 (حجم کم است)

## بکاپ
- خروجی دوره‌ای با `wrangler d1 export` — در فاز ۵ مستند شود
