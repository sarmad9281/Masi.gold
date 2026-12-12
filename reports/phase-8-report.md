# گزارش فاز ۸ — پیش‌نمایش لینک در واتساپ و شبکه‌های اجتماعی

**تسک:** `tasks/phase-8-whatsapp-preview.md`
**شاخه:** `arena/d6166142-masi-gold`
**خواسته‌ی کارفرما:** وقتی لینک محصول یا لینک اصلی سایت در واتساپ فرستاده
می‌شود، برای گیرنده **پیش‌نمایش (عکس + عنوان)** باز شود.

---

## ۱. تشخیص — چرا پیش‌نمایش نداشت

مدیر پروژه دو ریشه پیدا کرده بود. هر دو در کد تأیید شد:

### ریشه‌ی ۱ — دامنه‌ی بی‌DNS

`site_url` در جدول `settings` مقدار `https://masi.gold` داشت. این دامنه **DNS
ندارد**. تمام URLهای مطلق از همین مقدار ساخته می‌شدند:

```ts
// پیش از فاز ۸ — src/components/layout.ts
const ogImageUrl = ogImageOpt ?? `${settings.siteUrl}/images/og-default.webp`;
```

نتیجه: خزنده‌ی واتساپ صفحه را می‌خواند (چون آدرس `workers.dev` است) ولی برای
دانلود عکس به `masi.gold` می‌رفت که **resolve نمی‌شود** → پیش‌نمایش بدون عکس.

### ریشه‌ی ۲ — فرمت WebP

پیش‌فرض `og-default.webp` بود و تصاویر محصول هم فقط webp داشتند. خزانه‌ی
واتساپ WebP را برای `og:image` نمی‌خواند؛ استاندارد مطمئن **JPG** است.

### کمبود سوم — ابعاد اعلام‌نشده

`og:image:width` / `og:image:height` وجود نداشتند. بدون این‌ها خزنده باید عکس
را دانلود کند تا ابعاد را بفهمد و کارت پیش‌نمایش دیرتر/نالرزان‌تر می‌آید.

---

## ۲. مایگریشن `0010_site_url_workers_dev.sql`

```sql
UPDATE settings SET value = 'https://Masi.webstudio1.workers.dev' WHERE key = 'site_url';
INSERT OR IGNORE INTO settings (key, value) VALUES ('site_url', 'https://Masi.webstudio1.workers.dev');
```

- **idempotent**: `UPDATE` دوباره‌اجرا بی‌خطر است، `INSERT OR IGNORE` فقط وقتی
  ردیف نبود درج می‌کند.
- **فقط کلید `site_url`** — هیچ تنظیم دیگری (از جمله `weight_soot` و
  کلیدهای اعتبار سازنده) دست نمی‌خورد. تست دارد.
- **بدون trailing slash** — بقیه‌ی کد `replace(/\/+$/, "")` می‌کند ولی خود
  مقدار تمیز نگه داشته می‌شود تا لینک واتساپ `https://...//products/...` نشود.

روی D1 محلی اعمال و تأیید شد:

```
$ npx wrangler d1 execute DB --local --persist-to /tmp/d7 \
    --command "SELECT key, value FROM settings WHERE key='site_url'"
{ "key": "site_url", "value": "https://Masi.webstudio1.workers.dev" }
```

## ۳. فالبک‌های کد

هر پنج جای زیر هم‌خوان شدند. اگر یکی جا می‌ماند، صفحه‌ای که ردیف تنظیمات
ندارد (مثلاً خطای DB یا صفحه‌ی mismatch نقش) باز هم آدرس مرده می‌گرفت:

| فایل | نقش |
|---|---|
| `src/db/index.ts` | فالبک `getSettings` وقتی کلید نیست |
| `src/index.ts` | `FALLBACK_SETTINGS` در خطای کلی |
| `src/lib/whatsapp.ts` | `normalizeSiteUrl("")` — لینک واتساپ |
| `src/routes/admin-auth.ts` | صفحه‌ی «نقش اشتباه» |
| `wrangler.toml` | متغیر محیطی `SITE_URL` |

فیلد «آدرس سایت» در `/admin → تنظیمات` **دست نخورد** — کارفرما اگر روزی دامنه
را وصل کرد، از همان‌جا عوض می‌کند و کل سایت یک‌جا به‌روز می‌شود.

---

## ۴. og:image همیشه JPG

### پیش‌فرض همه‌ی صفحات

`og-default.webp` → **`og-default.jpg`** (فایل از قبل در ریپو بود، ۱۲۰۰×۶۳۰،
۴۱KB). تغییر فقط یک خط در `src/components/layout.ts`.

### تصاویر محصول — ۱۶ فایل JPG

`scripts/optimize-images.mjs` توسعه یافت. حالا کنار `{nn}-{400,800,1200}.webp`
یک **`{nn}-1200.jpg`** هم می‌سازد:

- **reencode از webp موجود**: پوشه‌ی `images-source/` عکس اصلی ندارد (فقط
  `alts.json`)، پس از همان `01-1200.webp` که در ریپو است reencode می‌شود.
  کیفیت برای پیش‌نمایش کافی است.
- **`flatten({ background: "#ffffff" })`**: JPG کانال آلفا ندارد؛ بدون این،
  نواحی شفاف **مشکی** می‌شدند.
- **سقف ۳۰۰KB** با کاهش تدریجی کیفیت (مثل منطق webp).
- **`--og-only`**: فقط JPGها را می‌سازد، بدون دست زدن به webpها.
- **idempotent**: فایل موجود را رد می‌کند، پس اجرای دوباره بی‌خطر است.

خروجی واقعی (۱۶ اسلاگ، همه ۱۲۰۰×۱۲۰۰):

| اسلاگ | حجم jpg | اسلاگ | حجم jpg |
|---|---|---|---|
| bracelet-masi | 94KB | pelak-ghiyei-soroodi | 126KB |
| dastband-bi-nihayat | 107KB | pelak-gol-sefid | 106KB |
| dastband-chohar | 123KB | pelak-parvaneh | 111KB |
| dastband-papion | 111KB | pelak-yaghut-abi | 104KB |
| necklace-zar | 112KB | plaque-ghalb-1 | 141KB |
| pelak-chohar-2 | 132KB | plaque-ghalb-2 | 221KB |
| pelak-ghiyei-sorkh | 92KB | plaque-khat | 215KB |
| | | plaque-mah | 197KB |
| | | zechain-paperclip | 86KB |

مجموع ۲.۱ مگابایت. هر ۱۶ فایل با **امضای واقعی JPEG** (`FF D8 FF`) بررسی شد —
یعنی webp با پسوند jpg نیست. تست دارد.

> این فایل‌ها **دارایی استاتیک‌اند و کامیت می‌شوند**، نه build artifact. مثل
> خود webpها. اگر بعداً عکس محصول از پنل عوض شد، `npm run images -- --og-only`
> دوباره می‌سازد.

### انتخاب معماری: JPG برای og، WebP برای JSON-LD

```ts
absoluteOgImageUrl(settings, path)  // → .../01-1200.jpg   (og:image، twitter:image)
absoluteImageUrl(settings, path)    // → .../01-800.webp   (JSON-LD)
```

دلیل: گوگل WebP را کاملاً می‌فهمد و فایل سبک‌تر است؛ محدودیت فرمت **فقط** برای
خزنده‌ی واتساپ است. تست دارد که این دو از هم جدا بمانند (اگر کسی اشتباهاً
JSON-LD را هم jpg کرد، تست سبز می‌ماند ولی رفتار آگاهانه‌تر webp است — تست
`absoluteImageUrl همچنان webp می‌دهد` این انتخاب را قفل می‌کند).

---

## ۵. تگ‌های جدید متا

پیش از فاز ۸ فقط `og:image`، `og:image:alt`، `twitter:image`،
`twitter:image:alt` بود. حالا:

```html
<meta property="og:image" content=".../01-1200.jpg">
<meta property="og:image:secure_url" content=".../01-1200.jpg">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="1200">
<meta property="og:image:alt" content="پلاک قلب — ۱ گرم و ۷۵۰ سوت">
<meta name="twitter:image" content=".../01-1200.jpg">
```

ابعاد از خود مسیر استخراج می‌شود (`ogImageDimensions`): پیش‌فرض ۱۲۰۰×۶۳۰ برای
کارت برند، ۱۲۰۰×۱۲۰۰ برای تصویر محصول. اگر روزی تصویری نسبت دیگری داشت، فقط
عدد در یک جا عوض می‌شود.

خروجی واقعی (صفحه‌ی اصلی و محصول، curl روی سرور زنده):

```
$ curl / → 
  canonical:      https://Masi.webstudio1.workers.dev/
  og:url:          https://Masi.webstudio1.workers.dev/
  og:image:        https://Masi.webstudio1.workers.dev/images/og-default.jpg
  og:image:width:  1200      og:image:height: 630

$ curl /products/plaque-ghalb-1 →
  og:image:        https://Masi.webstudio1.workers.dev/images/products/plaque-ghalb-1/01-1200.jpg
  og:image:width:  1200      og:image:height: 1200
  og:type:         product

$ curl -I /images/products/plaque-ghalb-1/01-1200.jpg
  status=200  type=image/jpeg  bytes=143882
```

---

## ۶. تست‌ها

### شمارش

| فایل | پیش | پس | افزوده |
|---|---|---|---|
| `tests/seo.test.ts` | 25 | **37** | +12 |
| `tests/schema.test.ts` | 32 | **35** | +3 |
| `tests/e2e.test.ts` | 46 | **52** | +6 |
| **مجموع verify** | 252 | **273** | +21 |

### چه چیزی پوشش داده شد

**unit (`seo.test.ts`)**

| تست | چه چیزی را تضمین می‌کند |
|---|---|
| مسیر محصول → jpg ۱۲۰۰px | `buildOgImage` |
| پسوند og هرگز webp نیست | ریشه‌ی مشکل ۲ |
| مسیر `media` دست‌نخورده | آپلودهای گالری jpg ندارند |
| `absoluteOgImageUrl` → workers.dev + jpg | ریشه‌ی مشکل ۱ |
| آدرس مطلق http دست نمی‌خورد | CDN خارجی |
| ابعاد og از مسیر | `ogImageDimensions` |
| JSON-LD همچنان webp | انتخاب آگاهانه |
| `og-default.jpg` هست و JPEG واقعی است | کارت برند |
| هر `01-1200.webp` یک `01-1200.jpg` دارد | **fs check روی دیسک** |
| هر jpg امضای `FF D8 FF` دارد | فایل قلابی نباشد |
| مایگریشن ۰۰۱۰ مقدار/کلید/فرمت | ریشه‌ی مشکل ۱ |
| مایگریشن فقط `site_url` | وزن و اعتبار دست نخورد |
| پنج فالبک کد | همه هم‌خوان |

**e2e** — روی سرور زنده، متای واقعی خوانده می‌شود:

| تست | چه چیزی را تضمین می‌کند |
|---|---|
| og:image همیشه jpg روی دامنه‌ی زنده | ۴ مسیر، هر دو ریشه |
| og:image:width/height/type | کارت پایدار |
| og:image محصول = فایل خودش، نه کارت عمومی | per-product |
| صفحه‌ی اصلی کارت ۱۲۰۰×۶۳۰ | ابعاد درست |
| `og:url`/`canonical` بدون اسلش دوتایی | مقدار تمیز |
| jpg واقعاً دانلود می‌شود و JPEG است | ۱۴۳KB، `FF D8 FF` |

### اثبات اینکه تست‌ها باگ را می‌گیرند

هر باگ تزریق و سپس بازگردانی شد:

| باگ تزریق‌شده | تست قرمز |
|---|---|
| `og-default.jpg` → `.webp` | **۲** (e2e jpg + کارت ۱۲۰۰×۶۳۰) |
| فالبک `getSettings` → `masi.gold` | **۱** |
| مایگریشن → `masi.gold` | **۲** |
| محصول → `absoluteImageUrl` (webp) | **۲** |
| حذف یک فایل `01-1200.jpg` | **۱** (fs check) |

---

## ۷. وضعیت نهایی

| بررسی | نتیجه |
|---|---|
| `npm run verify` | ✅ **۲۷۳ تست واحد** (۱۱ فایل) + گارد بدون‌قیمت |
| `npm run test:e2e` | ✅ **۵۲/۵۲** |
| typecheck | ✅ |
| مایگریشن روی D1 محلی | ✅ `site_url = https://Masi.webstudio1.workers.dev` |
| og:image صفحه‌ی اصلی | ✅ jpg، workers.dev، ۱۲۰۰×۶۳۰ |
| og:image محصول | ✅ jpg، ۱۲۰۰×۱۲۰۰، دانلود ۲۰۰ |
| فایل‌های jpg | ✅ ۱۶/۱۶ با امضای واقعی JPEG |
| گارد بدون قیمت | ✅ |
| `weight_soot` | ✅ دست نخورد |

---

## ۸. نکاتی که مدیر پروژه باید به کارفرما بگوید

### کش واتساپ — مهم‌ترین نکته

واتساپ نتیجه‌ی پیش‌نمایش هر لینک را **کش می‌کند**:

- اولین ارسال ممکن است **~۳۰ ثانیه** تأخیر داشته باشد تا واتساپ عکس را بگیرد.
- **لینکی که قبلاً فرستاده شده عکس جدید نمی‌گیرد.** اگر کارفرما همین حالا لینک
  سایت را در یک چت فرستاده و پیش‌نمایش نداشته، بعد از این تغییر **همان لینک**
  ممکن است هنوز بدون عکس بماند. راه‌حل: یک لینک تازه بفرستد (مثلاً یک محصول
  متفاوت، یا آدرس با `?v=2` در انتها).

### حالت «سایت قفل»

اگر سایت در حالت قفل باشد، خزنده‌ی واتساپ به‌جای صفحه یک پاسخ `503` می‌گیرد و
**هیچ پیش‌نمایشی** ساخته نمی‌شود. برای تست، سایت باید باز باشد.

### تست عملی

فرستادن لینک یک محصول در واتساپ به یک مخاطب:

```
https://Masi.webstudio1.workers.dev/products/plaque-ghalb-1
```

انتظار: کارت پیش‌نمایش با عکس پلاک، عنوان «پلاک قلب — ۱ گرم و ۷۵۰ سوت» و
توضیح محصول. برای لینک اصلی سایت، کارت برند ۱۲۰۰×۶۳۰.

---

## ۹. محدودیت‌ها

1. **پیش‌نمایش واتساپ را نمی‌توان در این محیط تست کرد** — نیاز به شماره‌ی
   واقعی و یک گیرنده دارد. همه‌ی پیش‌نیازهای فنی (دامنه‌ی زنده، فرمت jpg،
   ابعاد، تگ‌ها) با تست و curl تأیید شده‌اند، ولی «دیدن کارت در واتساپ» باید
   توسط کارفرما انجام شود.
2. **آپلودهای گالری (فاز ۶) نسخه‌ی jpg ندارند** — مسیر `/media/<uuid>` به
   عنوان og:image همان فایل اصلی برمی‌گردد. اگر آن فایل webp باشد، پیش‌نمایش
   آن محصول خاص ممکن است عکس نداشته باشد. تأثیرش کم است چون تصویر اصلی دسته‌ی
   محصول (نه گالری مرجع) در og استفاده می‌شود. اگر لازم شد، یک مسیر jpg برای
   media هم اضافه می‌شود (خارج از دامنه‌ی این تسک).
3. **`masi.gold` فعلاً غیرفعال است** — اگر کارفرما بعداً دامنه را وصل کرد،
   باید در `/admin → تنظیمات` فیلد «آدرس سایت» را عوض کند. کد آماده است و
   همین کار کل سایت را به‌روز می‌کند.
