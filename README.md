# Masi.gold

ویترین لوکس **پلاک طلا** — Cloudflare Workers + Hono + D1
بدون قیمت در هیچ صفحه‌ای · سبد استعلام + واتساپ · RTL کامل · Persian-first

> **وضعیت:** فاز ۵ (پولیش و لانچ) — نسخه‌ی نهایی آماده‌ی تحویل.
> گزارش‌ها: [`reports/phase-5-report.md`](reports/phase-5-report.md) · [`docs/`](docs/)

---

## فهرست

- [شروع سریع](#شروع-سریع)
- [راهنمای صاحب کسب‌وکار](#راهنمای-صاحب-کسب‌وکار)
  - [افزودن محصول](#افزودن-محصول)
  - [تنظیم شماره واتساپ](#تنظیم-شماره-واتساپ)
  - [قفل کردن سایت](#قفل-کردن-سایت-حالت-تعمیرات)
  - [گرفتن بکاپ](#گرفتن-بکاپ-از-دیتابیس)
  - [بازیابی رمز فراموش‌شده](#بازیابی-رمز-فراموش‌شده)
- [راهنمای توسعه‌دهنده](#راهنمای-توسعهدهنده)
- [تصمیم‌های فریز شده](#تصمیم‌های-فریز-شده-غیرقابل-مذاکره)
- [ساختار پروژه](#ساختار-پروژه)

---

## شروع سریع

```bash
npm ci
npm run db:migrate       # مایگریشن‌ها روی D1 محلی
npm run dev              # http://localhost:8787
```

اگر پنل‌ها هنوز رمز ندارند، یک‌بار رمز تعیین کنید:

```bash
npm run db:seed:admin -- --owner "رمز-مالک" --client "رمز-کارفرما" --persist-to .wrangler/state/v3/d1
```

| صفحه | مسیر |
|---|---|
| خانه (هیرو ۳بعدی + کالکشن + منتخب) | `/` |
| فروشگاه (فیلتر/جستجو/مرتب‌سازی) | `/shop` |
| صفحه محصول (ویوور ۳بعدی + مشخصات + مرتبط) | `/products/:slug` |
| کالکشن | `/collections/:slug` |
| سبد استعلام | `/cart` |
| درباره / سؤالات متداول / تماس / سفارش اختصاصی | `/about` · `/faq` · `/contact` · `/custom-order` |
| **پنل کارفرما** (مدیریت محتوا) | `/admin/login` |
| **پنل مالک** (گزارش‌ها و قفل) | `/owner/login` |
| robots / sitemap | `/robots.txt` · `/sitemap.xml` |
| وضعیت زیرساخت | `/status` · `/api/health` |

---

## راهنمای صاحب کسب‌وکار

همه‌ی کارهای روزمره از پنل‌ها انجام می‌شود — نیازی به کد یا ترمینال نیست.

### دو پنل، دو نقش

| پنل | آدرس | چه کسی | چه کاری |
|---|---|---|---|
| **کارفرما** | `/admin` | مدیر محتوا | محصولات، تصاویر، تنظیمات، استعلام‌ها |
| **مالک** | `/owner` | صاحب کسب‌وکار | گزارش‌های سایت + قفل/بازکردن سایت |

🔒 **هر پنل فقط با نقش خودش باز می‌شود.** اگر با حساب کارفرما وارد `/owner` شوید، پیام «این بخش برای نقش مالک است» می‌بینید. بدون ورود، هیچ پنلی در دسترس نیست.

### افزودن محصول

1. وارد `/admin` شوید → **محصولات** → **+ محصول جدید**
2. فیلدها را پر کنید:
   - **نام محصول** — می‌تواند تکراری باشد (مثلاً چند «پلاک قلب»)
   - **اسلاگ (آدرس)** — اگر خالی بگذارید، خودکار از نام ساخته می‌شود؛ اگر تکراری باشد پسوند عددی می‌گیرد (`plaque-ghalb-2`)
   - **وزن** — دو فیلد جدا: **گرم** و **سوت**
     > ۱ گرم = ۱۰۰۰ سوت. برای «۱ گرم و ۷۵۰ سوت» بنویسید گرم=`1` و سوت=`750`.
     > همان لحظه پیش‌نمایش می‌بینید: **۱ گرم و ۷۵۰ سوت (مجموع: ۱۷۵۰ سوت)**
     > فقط عدد صحیح — اعشار پذیرفته نمی‌شود.
   - **عیار**، **ابعاد**، **توضیح**، **دسته**، **وضعیت**، **ویژه**
3. **تصاویر** — در بخش «افزودن عکس از گالری» دکمه‌ی انتخاب فایل را بزنید و
   عکس را **از گالری گوشی** انتخاب کنید:
   - همان فایل، **با همان ابعاد و کیفیت اصلی** ذخیره و نمایش داده می‌شود
   - هیچ برشی، کوچک‌سازی یا فشرده‌سازی انجام نمی‌شود
   - حداکثر حجم: **۲۵ مگابایت** — فرمت‌های JPG، PNG، WebP، GIF، HEIC
   - **متن جایگزین فارسی** بنویسید (اختیاری؛ خالی بماند، عنوان محصول می‌شود)
   - می‌توانید چند عکس برای یک محصول اضافه کنید (هر بار یکی)
4. **ذخیره** — محصول فوراً در سایت دیده می‌شود.

> 💡 ویرایش مسیر/متن تصاویر موجود همچنان در همان بخش ممکن است. برای عکس‌های
> ریپوی قدیمی (`/images/products/...`) همان روش قبلی با `npm run images` است.

### تنظیم شماره واتساپ

1. `/admin` → **تنظیمات سایت**
2. در فیلد **شماره واتساپ** فقط ارقام با کد کشور وارد کنید — **بدون + و بدون فاصله**:
   ```
   989121234567
   ```
3. **ذخیره تنظیمات**

✅ شماره **بلافاصله** روی همه‌ی صفحات اعمال می‌شود (کش خودکار پاک می‌شود) — بدون نیاز به دیپلوی.
تا وقتی شماره تنظیم نشده باشد، دکمه‌های واتساپ به صفحه‌ی «تماس» می‌روند.

### قفل کردن سایت (حالت تعمیرات)

فقط **مالک** می‌تواند این کار را کند: `/owner` → **مدیریت قفل**

| وقتی قفل است | کاربر چه می‌بیند |
|---|---|
| بازدیدکننده‌ی عادی | صفحه‌ی «سایت موقتاً در دسترس نیست» |
| پنل کارفرما `/admin` | بسته می‌شود (دسترسی قطع) |
| پنل مالک `/owner` | **باز می‌ماند** — همیشه |
| `/api/health` | باز (برای مانیتورینگ) |

⚠️ با قفل‌شدن، **همه‌ی نشست‌های کارفرما باطل می‌شوند** و باید دوباره وارد شوند.
برای بازکردن: `/owner` → **مدیریت قفل** → **باز کردن سایت**.

### گرفتن بکاپ از دیتابیس

**روش ۱ — داشبورد Cloudflare (ساده‌ترین، بدون CLI):**

1. وارد [dash.cloudflare.com](https://dash.cloudflare.com) شوید
2. **Workers & Pages** → **D1** → **Masigold-db**
3. تب **Backups**
   - **بکاپ خودکار روزانه** فعال است ✅
   - برای بکاپ دستی: **Download** بزنید → فایل `.sql` ذخیره می‌شود
4. فایل را در جای امن نگه دارید (کامپیوتر شخصی یا فضای ابری) — **نه در گیت**

**روش ۲ — خط فرمان (برای توسعه‌دهنده):**

```bash
CLOUDFLARE_API_TOKEN=<توکن> npm run db:backup
# → backups/masigold-YYYY-MM-DD.sql
```

پوشه‌ی `backups/` در `.gitignore` است و هرگز کامیت نمی‌شود.

**بازیابی:** داشبورد → D1 → Masigold-db → Backups → فایل مورد نظر → **Restore**
یا با CLI: `npx wrangler d1 execute DB --remote --file=backups/masigold-YYYY-MM-DD.sql`

### بازیابی رمز فراموش‌شده

اگر رمز پنل را فراموش کردید، دو راه دارید:

**راه ۱ — از داشبورد Cloudflare (بدون ترمینال):**

1. **Workers & Pages** → سرویس **masi** → **Deployments**
2. روی آخرین دیپلوی → **Edit variables** — یا ساده‌تر: از تب **Quick edit / Console** یک دستور D1 اجرا کنید
3. در D1 → Masigold-db → تب **Console**:
   ```sql
   UPDATE admin_users SET password_hash = '!' WHERE username = 'owner';
   ```
   (همین را با `'client'` برای پنل کارفرما تکرار کنید)
4. حالا `/admin/setup` دوباره باز می‌شود → رمز جدید تعیین کنید.

> ⚠️ `/admin/setup` فقط وقتی کار می‌کند که hash هنوز `'!'` باشد — یعنی **یک‌بارمصرف** است. هرگز آن را روی حساب رمزدار اجرا نکنید.

**راه ۲ — از ترمینال (توسعه‌دهنده):**

```bash
npm run db:seed:admin -- --owner "رمز-جدید" --client "رمز-جدید" --remote --reset
```

`--reset` رمز را بازنویسی می‌کند. سایر نشست‌های باز هم با تغییر رمز باطل می‌شوند.

---

## راهنمای توسعه‌دهنده

### دستورها

| دستور | کار |
|---|---|
| `npm run dev` | اجرای محلی Worker (پورت ۸۷۸۷) |
| `npm run db:migrate` | مایگریشن D1 — محلی |
| `npm run db:migrate:remote` | مایگریشن D1 — روی `Masigold-db` |
| `npm run db:seed:admin` | تعیین/تغییر رمز پنل‌ها |
| `npm run db:backup` | خروجی SQL از D1 (نیاز به توکن) |
| `npm run typecheck` | بررسی تایپ TypeScript |
| `npm test` | تست‌های واحد |
| `npm run test:e2e` | تست یکپارچه روی سرور محلی |
| `npm run check:no-price` | گارد «هیچ قیمتی در کد» |
| `npm run verify` | build + typecheck + test + گارد قیمت |
| `npm run images` | بهینه‌سازی تصاویر (۴۰۰/۸۰۰/۱۲۰۰ WebP) |
| `npm run deploy` | دیپلوی به Cloudflare Workers |

### متغیرهای محیطی

| نام | محل | توضیح |
|---|---|---|
| `SITE_URL` | `wrangler.toml` (`[vars]`) | آدرس پایه — برای canonical و sitemap |
| `SESSION_SECRET` | `wrangler secret put SESSION_SECRET` | **الزامی در production** — راز امضای کوکی |
| `CLOUDFLARE_API_TOKEN` | فقط برای CLI/CI | دیپلوی و بکاپ |

> ⚠️ اگر `SESSION_SECRET` تنظیم نشود، کوکی‌ها با یک مقدار پیش‌فرض امضا می‌شوند. **قبل از لانچ حتماً تنظیمش کنید:**
> `npx wrangler secret put SESSION_SECRET`

### سئو

- **canonical** و **OG فارسی** روی همه‌ی صفحات عمومی
- **JSON-LD** ساختاریافته: `Organization` + `WebSite` + `BreadcrumbList` در همه‌ی صفحات؛
  `Product` در صفحه محصول (بدون `offers` و بدون هیچ قیمت)؛ `FAQPage` در `/faq`
- `sitemap.xml` شامل همه‌ی محصولات و کالکشن‌ها با `lastmod`
- `robots.txt` مسیرهای `/admin`، `/owner`، `/api/`، `/cart`، `/status` را مسدود می‌کند

### سرعت

- تصاویر: WebP سه‌سایز + `srcset`/`sizes` + `loading="lazy"` (بجز هیرو)
- فونت‌ها: زیرمجموعه‌ی گلیف‌های استفاده‌شده (۲۳۴KB → ۱۰۲KB) + `preload` + کش یک‌ساله
- `font-display: optional` روی فونت‌ها → **CLS صفر** (بدون پرش متن)
- هدرهای کش در `public/_headers`: فونت/تصویر `immutable` یک‌ساله
- بودجه: **LCP < ۲ ثانیه در 4G** — اندازه‌گیری در [`reports/phase-5-report.md`](reports/phase-5-report.md)

### دیپلوی

**Workers Builds (پیشنهادی — Preview برای هر PR):**

داشبورد Cloudflare → Workers & Pages → Create → Connect to Git →
- *Build command:* `npm ci && npx wrangler d1 migrations apply DB --remote`
- *Deploy command:* `npx wrangler deploy`

**GitHub Actions:** سکرت‌های `CLOUDFLARE_API_TOKEN` و `CLOUDFLARE_ACCOUNT_ID` را تنظیم و متغیر ریپوی `ENABLE_CLOUDFLARE_DEPLOY=true` را فعال کنید.

**دستی:**
```bash
npx wrangler d1 migrations apply DB --remote
npx wrangler secret put SESSION_SECRET
npm run deploy
```

### دامنه

اتصال دامنه‌ی `masi.gold` در داشبورد Cloudflare انجام می‌شود (مرحله‌ی جدا، بدون تغییر کد):
**Workers & Pages → masi → Settings → Domains & Routes → Add custom domain**

> تصمیم درباره‌ی دامنه با صاحب کسب‌وکار است. تا اتصال، سایت روی `*.workers.dev` سرو می‌شود.

---

## تصمیم‌های فریز شده (غیرقابل مذاکره)

1. **هیچ قیمتی در هیچ‌جای سایت** — نه ستون دیتابیس، نه UI، نه API، نه JSON-LD.
   گارد خودکار: `npm run check:no-price` (در CI اجرا می‌شود).
2. **وزن فقط `weight_soot` (INTEGER)** — ۱ گرم = ۱۰۰۰ سوت. هرگز float.
   فرمت استاندارد: `۱ گرم و ۷۵۰ سوت` / `۲ گرم` / `۷۵۰ سوت` — ارقام فارسی.
3. **D1:** نام `Masigold-db` · ID `5770911f-b404-4309-8d15-7ceebe33b6c8` · Binding `DB`.
4. **بدون R2** — تصاویر در ریپو (`public/images/products/{slug}/`).
5. **RTL و `lang="fa"`** روی HTML؛ چیدمان با logical properties.
6. **Mobile-First از ۳۶۰px**؛ هدف لمسی ≥ ۲۴×۲۴ (WCAG 2.5.8).
7. **کنتراست WCAG AA** — همه‌ی رنگ‌های متن ≥ ۴.۵:۱ روی پس‌زمینه‌های سایت.

## ساختار پروژه

```
src/
  index.ts                # Hono app — روتینگ، 404، خطا
  db/index.ts             # لایه داده روی D1 (SQL خام، تایپ‌سیف)
  lib/
    weight.ts             # ⚖️ تنها منبع تبدیل/نمایش weight_soot
    weight-core.ts        # منطق مشترک سمت کلاینت/سرور
    jsonld.ts             # JSON-LD ساختاریافته (بدون قیمت)
    html.ts               # قالب امن (SafeHtml + escape خودکار)
    images.ts             # ساخت srcset از مسیر پایه (+ ابعاد واقعی /media)
    media.ts              # آپلود گالری: اعتبارسنجی magic bytes، ابعاد، قطعه‌بندی D1
    settings-cache.ts     # کش نسخه‌دار تنظیمات (TTL ۳۰s)
    site-lock.ts          # گارد قفل سایت در لایه‌ی مسیریابی
    admin/                # احراز هویت، اعتبارسنجی، اسلاگ، گزارش
  components/             # layout · product-card · admin-shell · admin-login
  pages/                  # home · shop · product · collection · cart · static
    admin/                # dashboard · products · product-edit · settings · inquiries
    owner/                # reports · analytics · lock · health
  routes/                 # api · seo · analytics · admin · owner · admin-login
migrations/               # 0001..0005 (idempotent)
public/
  css/                    # tokens · base · components · pages · admin
  js/                     # app · cart-page · whatsapp · admin-shell · analytics
  fonts/                  # Vazirmatn + Estedad (زیرمجموعه، woff2 متغیر)
  images/                 # products/{slug}/{nn}-{400|800|1200}.webp + og-default
scripts/                  # optimize-images · check-no-price · seed-admin · backup-d1
tests/                    # weight · schema · admin-auth · admin-validation · e2e
reports/                  # گزارش فازها + اسکرین‌شات‌های QA
```

## فونت‌ها

**Vazirmatn** و **Estedad** — هر دو SIL OFL، نسخه‌ی متغیر woff2 در `/public/fonts` (مجوزها همان‌جا).
هر دو فونت به گلیف‌های واقعاً استفاده‌شده **زیرمجموعه** شده‌اند (۱۹۹ کاراکتر) تا حجم از ۲۳۴KB به ۱۰۲KB برسد.

اسپک تیتر **Peyda** را نام می‌برد، اما Peyda یک فونت تجاری است؛ بنابراین تیترها با **Estedad** نمایش داده می‌شوند. `--font-display` به «Peyda» اشاره می‌کند تا پس از خرید لایسنس، فقط فایل `Peyda-Variable.woff2` در `/public/fonts` گذاشته شود و بدون تغییر کد فعال شود.

## تصاویر

```bash
# عکس‌های اصلی (≥ ۱۲۰۰px) را این‌جا بگذارید:
#   images-source/{slug}/01.jpg  02.jpg …
# اختیاری: images-source/{slug}/alts.json  → ["آلت فارسی ۱", …]
npm run images
```

خروجی: `public/images/products/{slug}/{nn}-{400|800|1200}.webp` + `manifest.json`
(کیفیت تطبیقی تا زیر ۲۰۰KB، طبق `docs/05-images-no-r2.md`).

## وضعیت فازها

| فاز | وضعیت |
|---|---|
| ۰ — تثبیت طراحی و اسپک | ✅ |
| ۱ — زیرساخت و پایه | ✅ Merge شد |
| ۲ — ویترین عمومی | ✅ Merge شد |
| ۳ — سبد و واتساپ | ✅ Merge شد |
| ۴ — پنل‌های مدیریت | ✅ Merge شد |
| **۵ — پولیش و لانچ** | ✅ **نسخه‌ی نهایی** |
