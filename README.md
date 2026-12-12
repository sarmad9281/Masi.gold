# Masi.gold

ویترین لوکس **پلاک طلا** — Cloudflare Workers + Hono + D1
بدون قیمت در هیچ صفحه‌ای · سبد استعلام + واتساپ · RTL کامل · Persian-first

> **وضعیت:** فاز ۲ (استورفرانت) — پیاده‌سازی شد، PR آماده‌ی بررسی PM.
> گزارش‌ها: [`docs/phase-1-report.md`](docs/phase-1-report.md) · [`docs/phase-2-report.md`](docs/phase-2-report.md)

---

## شروع سریع

```bash
npm ci
npm run db:migrate       # اجرای مایگریشن‌ها روی D1 محلی
npm run dev              # http://localhost:8787
```

| صفحه | مسیر |
|---|---|
| خانه (هیرو ۳D + کالکشن + منتخب + داستان برند) | `/` |
| فروشگاه (فیلتر/جستجو/مرتب‌سازی) | `/shop` |
| صفحه محصول (ویوور ۳D + مشخصات + مرتبط) | `/products/:slug` |
| کالکشن | `/collections/:slug` |
| سبد استعلام | `/cart` |
| درباره / سؤالات متداول / تماس / سفارش اختصاصی | `/about` · `/faq` · `/contact` · `/custom-order` |
| وضعیت زیرساخت و اتصال D1 | `/status` |
| robots / sitemap | `/robots.txt` · `/sitemap.xml` |
| API سلامت | `/api/health` |

## دستورها

| دستور | کار |
|---|---|
| `npm run dev` | اجرای محلی Worker (wrangler، پورت ۸۷۸۷) |
| `npm run db:migrate` | مایگریشن D1 — محلی |
| `npm run db:migrate:remote` | مایگریشن D1 — منتشرشده (`Masigold-db`) |
| `npm run typecheck` | بررسی تایپ TypeScript |
| `npm test` | تست‌های واحد (وزن، اسکیما، امنیت HTML) |
| `npm run test:e2e` | تست یکپارچه روی سرور محلی |
| `npm run check:no-price` | گارد «هیچ قیمتی در کد» |
| `npm run images` | بهینه‌سازی تصاویر با sharp (۴۰۰/۸۰۰/۱۲۰۰، WebP) |
| `npm run verify` | typecheck + test + گارد قیمت |
| `npm run deploy` | دیپلوی به Cloudflare Workers |

## ساختار

```
src/
  index.ts              # Hono app — روتینگ، 404، خطا
  db/index.ts           # لایه داده روی D1 (SQL خام، تایپ‌سیف)
  lib/
    weight.ts           # ⚖️ تنها منبع تبدیل/نمایش weight_soot
    html.ts             # قالب امن (SafeHtml + escape خودکار)
    icons.ts            # آیکون‌های SVG خط‌دار
    types.ts            # تایپ‌های دامنه
  components/
    layout.ts           # هدر/فوتر/ناوبری موبایل + قالب Page
    product-card.ts     # کارت محصول (Tilt، بج وزن، + سریع)
  pages/                # foundation · status · not-found
  routes/               # api.ts · seo.ts
migrations/             # 0001 اسکیما · 0002 تنظیمات · 0003 نمونه محصول
public/
  css/                  # tokens · base · components · pages
  js/app.js             # Tilt، هدر، Toast، شمارنده سبد (Vanilla، ~۴KB)
  fonts/                # Vazirmatn + Estedad (woff2 متغیر، محلی)
scripts/
  optimize-images.mjs   # sharp → WebP ۴۰۰/۸۰۰/۱۲۰۰ (زیر ۲۰۰KB)
  check-no-price.mjs    # گارد تصمیم فریز شده
tests/                  # weight · schema · config · html · e2e
```

## تصمیم‌های فریز شده (غیرقابل مذاکره)

1. **هیچ قیمتی در هیچ‌جای سایت** — نه ستون دیتابیس، نه UI، نه API.
   گارد خودکار: `npm run check:no-price` (در CI اجرا می‌شود).
2. **وزن فقط `weight_soot` (INTEGER)** — ۱ گرم = ۱۰۰۰ سوت. هرگز float.
   فرمت استاندارد: `۱ گرم و ۷۵۰ سوت` / `۲ گرم` / `۷۵۰ سوت` — ارقام فارسی.
3. **D1:** نام `Masigold-db` · ID `5770911f-b404-4309-8d15-7ceebe33b6c8` · Binding `DB`.
4. **بدون R2** — تصاویر در ریپو (`public/images/products/{slug}/`).
5. **RTL و `lang="fa"`** روی HTML؛ منطق چیدمان با logical properties.
6. **Mobile-First از ۳۶۰px**؛ هدف لمسی ≥ ۴۸px.

## فونت‌ها

- **Vazirmatn** و **Estedad** — هر دو SIL OFL، نسخه‌ی متغیر woff2، هاست‌شده در `/public/fonts` (مجوزها همان‌جا).
- اسپک تیتر **Peyda** را نام می‌برد، اما Peyda یک فونت **تجاری** (fontiran.com) است و
  نسخه‌های روی گیت‌هاب بدون مجوزند. بنابراین تیترها با **Estedad** (OFL، هندسی و لوکس) نمایش
  داده می‌شوند و `--font-display` به «Peyda» اشاره می‌کند تا **پس از خرید لایسنس**، فقط فایل
  `Peyda-Variable.woff2` در `/public/fonts` گذاشته شود و بدون تغییر کد فعال شود.
  👉 نیاز به تصمیم صاحب کسب‌وکار (به `docs/phase-1-report.md` مراجعه کنید).

## D1 و مایگریشن‌ها

```bash
npx wrangler d1 migrations apply DB --local    # توسعه
npx wrangler d1 migrations apply DB --remote   # روی Masigold-db واقعی
```

جداول: `categories` · `products` · `product_images` · `inquiries` · `settings` · `admin_users`
(بدون هیچ ستون قیمت/اجرت).

## دیپلوی

فاز ۱ در `wrangler.toml` کامل پیکربندی شده است. دو مسیر:

1. **Workers Builds (پیشنهادی — Preview برای هر PR):**
   داشبورد Cloudflare → Workers & Pages → Create → Connect to Git →
   *Build command:* `npm ci && npx wrangler d1 migrations apply DB --remote`
   *Deploy command:* `npx wrangler deploy`
2. **GitHub Actions:** سکرت‌های `CLOUDFLARE_API_TOKEN` و `CLOUDFLARE_ACCOUNT_ID` را تنظیم
   و متغیر ریپوی `ENABLE_CLOUDFLARE_DEPLOY=true` را فعال کنید.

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
| ۰ — تثبیت طراحی و اسپک | ✅ توسط PM |
| **۱ — زیرساخت و پایه** | ✅ **این PR — در انتظار تأیید PM** |
| ۲ — ویترین عمومی | ⏳ |
| ۳ — سبد و واتساپ | ⏳ |
| ۴ — پنل مدیریت | ⏳ |
| ۵ — پولیش و لانچ | ⏳ |
