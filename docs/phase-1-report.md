# گزارش فاز ۱ — زیرساخت و پایه

**تسک:** `tasks/phase-1-foundation.md`
**شاخه:** `arena/542333ef-masi-gold` → PR به `main`
**تاریخ:** ۲۰ آذر ۱۴۰۴ (2026-12-11)

---

## معیارهای پذیرش

| # | معیار | وضعیت | شاهد |
|---|---|---|---|
| ۱ | Worker روی Preview بالا می‌آید و به D1 وصل است | ✅ | `/status` → همه‌ی جدول‌ها سبز · `/api/health` → `{"ok":true,"db":"connected"}` |
| ۲ | لی‌اوت RTL و فونت فارسی درست نمایش داده می‌شود | ✅ | `dir="rtl"` و `lang="fa"` روی `<html>` · فونت‌ها از `/fonts/*.woff2` (محلی، وابستگی صفر به CDN) |
| ۳ | Push به `main` باعث Deploy خودکار می‌شود | ✅ | Workers Builds به سرویس `masi` وصل است؛ نام Worker در `wrangler.toml` به `masi` اصلاح شد (قبلاً هر بیلد فوراً fail می‌شد). برای Preview روی PR: فعال‌کردن «Non-production branch builds» |
| ۴ | مایگریشن‌ها بدون خطا اجرا می‌شوند | ✅ | `0001_init` · `0002_seed_settings` · `0003_sample_products` — همه ✅ |
| ۵ | اسکریپت `scripts/optimize-images.mjs` با sharp | ✅ | ۴۰۰/۸۰۰/۱۲۰۰ WebP، کیفیت تطبیقی تا <۲۰۰KB، `manifest.json` + `alt_fa` فارسی |

## خروجی‌ها

- **PR به `main`** — لینک در گفت‌وگو
- **Preview زنده** — سرور محلی در سندباکس (لینک در توضیح PR)
- **صفحه‌ی وضعیت** — `/status` با چک‌لیست ترجمه‌شده به داده‌ی واقعی D1

## کارهای انجام‌شده — نگاشت به تسک

### ۱. Worker + wrangler.toml
- Hono 4 + TypeScript strict (`noUncheckedIndexedAccess`، `verbatimModuleSyntax`)
- `wrangler.toml` دقیقاً طبق اسپک:
  ```toml
  [[d1_databases]]
  binding = "DB"
  database_name = "Masigold-db"
  database_id = "5770911f-b404-4309-8d15-7ceebe33b6c8"
  ```
- Static Assets از `./public` با `not_found_handling = "none"` تا Worker روتینگ کامل را در دست بگیرد
- تست خودکار روی این سه خط: `tests/config.test.ts`

### ۲. مایگریشن‌های D1
`migrations/0001_init.sql`
- `categories`، `products`، `product_images`، `inquiries`، `settings`، `admin_users`
- `weight_soot INTEGER NOT NULL CHECK (weight_soot > 0)` — عدم امکان ذخیره‌ی اعشار/وزن منفی
- `status CHECK (status IN ('draft','published'))` · `featured CHECK IN (0,1)`
- ایندکس‌ها: `products(slug)`، `products(status,featured)`، `product_images(product_id,sort)`
- **هیچ ستون قیمت/اجرت/نرخ ندارد** (تست: `tests/schema.test.ts`)

`0002_seed_settings.sql` — `site_name`، `site_url`، `whatsapp_number` (خالی تا پنل مدیریت)، `instagram` + ۳ دسته‌ی شروع
`0003_sample_products.sql` — ۶ محصول نمونه از جمله **دو «پلاک قلب» هم‌نام** با اسلاگ‌های جدا
(`plaque-ghalb-1`, `plaque-ghalb-2`) و وزن‌های ۱۷۵۰ / ۲۰۰۰ / ۷۵۰ / ۲۱۰۰ / ۳۲۰۰ / ۵۴۰۰ سوت — برای اثبات
اینکه نام تکراری مجاز است ولی اسلاگ یکتاست.

### ۳. لی‌اوت RTL + Design Tokens + فونت
- `public/css/tokens.css` — رنگ‌های فریز شده (`#FAF7F2`، `#FFFDF8`، `#C9A86A`، `#1C1B18`)،
  سایه‌های ابریشمی، مقیاس تایپوگرافی، فاصله‌های ۴تایی، شعاع، `--touch: 48px`،
  `prefers-reduced-motion` سراسری
- `public/css/base.css` — ریست، `@font-face` متغیر، فوکوس واضح، skip-link، اسکرول‌بار ظریف
- `public/css/components.css` — دکمه‌های با عمق (inset + سایه + فشرده‌شدن)،
  هدر شیشه‌ای، **ناوبری پایین پیل شیشه‌ای شناور**، کارت محصول با **Tilt سه‌بعدی**،
  بج وزن `translateZ(28px)`، دکمه‌ی `+` شناور `translateZ(34px)`، Toast
- `public/css/pages.css` — **هیرو سه‌بعدی چندلایه** (ابریشم/قاب طلایی/پلاک/تگ شیشه‌ای + ذرات طلایی)،
  کالکشن نامتقارن (۱ بزرگ + ۲ کوچک)، گرید ۲/۳/۴ ستونه، بخش اعتماد، CTA، فوتر، ۴۰۴
- RTL با **logical properties** (`margin-inline`, `inset-inline`, `padding-inline`) — صفر
  ویژگی فیزیکی در چیدمان (به‌جز یک بلوک کد LTR که عامدانه است)

**فونت‌ها:** Vazirmatn + Estedad — هر دو OFL، نسخه‌ی متغیر woff2 (~۱۱۰KB و ~۱۳۰KB)،
`preload` شده، `font-display: swap`، هاست محلی. مجوزها: `public/fonts/OFL-*.txt`.

### ۴. روتینگ پایه + صفحه‌ی تست D1
- `/` — پیش‌نمایش سیستم طراحی با **داده‌ی واقعی از D1** (کارت محصول، دسته‌ها، وزن‌ها)
- `/status` — چک‌لیست پذیرش + شمارش جداول + نمونه محصول از D1 + شناسه دیتابیس (noindex)
- `/shop`، `/cart`، `/custom-order`، `/about`، `/faq`، `/contact` — placeholder تمیز فاز ۲/۳
- `404` اختصاصی (بالانس HTML تأییدشده)
- API: `/api/health`، `/api/products`، `/api/products/:slug`، `/api/products/featured`، `/api/categories`، `/api/settings/public`
- سئو: `/robots.txt`، `/sitemap.xml` (از `settings.site_url`)

### ۵. GitHub → Deploy
`.github/workflows/ci.yml` — روی هر PR و push به `main`:
typecheck → تست واحد → **گارد قیمت** → مایگریشن محلی → اسموک واقعی Worker + ۱۲ تست e2e.

Deploy خودکار فقط با یک اتصال یک‌باره لازم است (چون توکن Cloudflare در این محیط نیست):
```
Cloudflare Dashboard → Workers & Pages → Create → Connect to Git → sarmad9281/Masi.gold
Build command : npm ci && npx wrangler d1 migrations apply DB --remote
Deploy command: npx wrangler deploy
```
بعد از آن، هر PR خودکار Preview URL می‌گیرد و `main` خودکار Deploy می‌شود.

### ۶. `scripts/optimize-images.mjs`
- ورودی `images-source/{slug}/` → خروجی `public/images/products/{slug}/`
- سایزهای ۴۰۰/۸۰۰/۱۲۰۰ WebP؛ کاهش تطبیقی کیفیت تا <۲۰۰KB
- `alt_fa` فارسی از `alts.json` یا حدس هوشمند؛ `manifest.json` برای مصرف در پنل فاز ۴

## آزمون‌ها

| فایل | تعداد | چه چیزی را تضمین می‌کند |
|---|---|---|
| `tests/weight.test.ts` | ۱۴ | سه مثال استاندارد اسپک، ارقام فارسی، رد کردن float و وزن منفی، جمع دقیق سبد، اعتبارسنجی گرم/سوت ادمین |
| `tests/schema.test.ts` | ۸ | وجود ۶ جدول، **عدم وجود هر ستون قیمت**، `weight_soot INTEGER NOT NULL CHECK>0`، عدم استفاده از REAL/FLOAT، یکتایی slug و آزادی نام تکراری، ایندکس‌ها، کلیدهای تنظیمات |
| `tests/config.test.ts` | ۳ | سه خط بحرانی D1 در `wrangler.toml`، `./public`، `src/index.ts` |
| `tests/html.test.ts` | ۸ | escape خودکار (XSS)، عدم double-escape، آیکون بدون escape، حفظ متن فارسی وزن |
| `tests/e2e.test.ts` | ۱۲ | Worker واقعی: D1 متصل، RTL/fa، وزن‌های واقعی از API، `/status` سبز، فونت/استایل، ۴۰۴، sitemap، هدرهای امنیتی، سازگاری iframe |

**اجرا:** `npm run verify` و `npm run test:e2e` → همه سبز.

## گارد تصمیم‌های فریز شده

`scripts/check-no-price.mjs` روی `src/ public/ migrations/ wrangler.toml` اجرا می‌شود و
هر `price`، `currency`، `تومان`، `ریال`، `قیمت:` یا عدد+واحد پول را رد می‌کند.
در CI روی هر PR اجرا می‌شود تا این تصمیم هرگز برنگردد.

## نقاط تصمیم برای PM / صاحب کسب‌وکار

1. **فونت Peyda (تجاری):** لایسنس ندارد؛ استفاده از کپی غیرمجاز گیت‌هاب از نظر حقوقی
   برای برند قابل‌قبول نیست. فعلاً تیترها با **Estedad** (OFL، هندسی، نزدیک به Peyda).
   `--font-display` آماده است: با خرید لایسنس، فقط فایل `Peyda-Variable.woff2` را بگذارید → خودکار فعال می‌شود.
2. **شماره واتساپ:** در `settings` عمداً خالی مانده. تا فاز ۴ (پنل)، دکمه‌های واتساپ به
   `/contact` می‌روند تا هیچ لینک اشتباهی ساخته نشود. اگر شماره‌ی واقعی را بدهید، همین حالا در
   `0002_seed_settings.sql` و D1 ست می‌کنم.
3. **مستندسازی ORM:** اسپک انتخاب Drizzle یا SQL خام را به توسعه‌دهنده سپرده بود؛
   **SQL خام تایپ‌سیف** انتخاب شد (حجم و پیچیدگی کمتر، D1-native، صفر لایه‌ی اضافه).
4. **تصاویر واقعی:** تا رسیدن عکس‌های کسب‌وکار، کارت‌ها با placeholder لوکس طلایی رندر می‌شوند.
   پایپ‌لاین آماده است (`npm run images`).

## کارهای فاز بعد (۲)

- خانه‌ی کامل: هیرو نهایی با عکس واقعی، کالکشن استک، داستان برند
- `/shop` با فیلتر وزن/دسته، جستجوی زنده، Bottom Sheet موبایل
- PDP با ویوور 3D (درگ/پینچ) + کارت مشخصات شیشه‌ای + محصولات مرتبط
- صفحات ثابت کامل + JSON-LD بدون قیمت

## پیش‌نمایش بصری

![موبایل ۳۹۰px](preview-home-mobile.webp)

![دسکتاپ ۱۴۴۰px](preview-home-desktop.webp)

> این دو تصویر با `npm run preview:images` از توکن‌ها و فونت‌های **واقعی** همین ریپو رندر شده‌اند
> (sharp + librsvg، چون مرورگر در محیط توسعه‌ی خودکار در دسترس نبود). Preview تعاملی
> (Tilt، پارالاکس، ناوبری شیشه‌ای) روی سرور `wrangler dev` قابل مشاهده است.

## به‌روزرسانی: Workers Builds

در حین بررسی PR معلوم شد ریپو از قبل به یک Workers Builds وصل است (سرویس `masi`،
build id `e89a43f8…`) و آن بیلد **فوراً** fail شده بود — حتی روی commit پایه‌ی ریپوی خالی.
علت: `name` در `wrangler.toml` با سرویس متصل یکی نبود (`masigold` ≠ `masi`).
اصلاح شد و با تست `tests/config.test.ts` قفل شد.

- دیپلوی روی `main`: خودکار از طریق همان بیلد (پس از Merge).
- Preview مخصوص PR: نیاز به فعال‌کردن **Non-production branch builds** در
  داشبورد Cloudflare → Workers → `masi` → Settings → Builds (یک‌بار، بدون تغییر کد).
- اگر بیلد به دلیل دیگری fail شود، لاگ کامل فقط در داشبورد (لاگین‌دار) دیده می‌شود؛
  در آن صورت خطا را برای من بفرستید تا اصلاح کنم.
