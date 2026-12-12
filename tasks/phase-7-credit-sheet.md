# تسک فاز ۷ — جمله «ساخته شده توسط SARMAD» در فوتر + برگه راه‌های ارتباطی سازنده

## خواسته صریح کارفرما
1. در **پایین سایت (فوتر)** یک جمله قابل ویرایش ثبت شود — پیش‌فرض:
   **«ساخته شده توسط SARMAD»**
2. طوری طراحی شود که **هر بیننده‌ای بفهمه کلیک‌خورده است** (قابل کلیک زدن بودن کاملاً معلوم باشد).
3. هر کسی روی جمله کلیک کند → **راه‌های ارتباطیِ سازنده (SARMAD) از پایین بالا بیاید**:
   واتساپ، اینستاگرام، تلگرام.
4. ویرایشِ جمله و لینک‌ها **فقط در پنل مالک `/owner`** — نه در `/admin`.
5. لینک‌های پیش‌فرض (تأییدشده توسط کارفرما):
   - واتساپ: `+989167347075`
   - تلگرام: `@sarmad_fallahzadeh`
   - اینستاگرام: `@sarmad_fallahzadeh` (همان ایدی تلگرام)

> جواب کارفرما: «همون جمله پایین سایت زده بشه، قابل کلیک بشه، هر مشتری یا شخصی روش
> کلیک کنه راه‌های ارتباطی من براش بالا بیاد» — یعنی **دکمهٔ چهارم جدا لازم نیست**؛
> خود جمله محرک است و برگه سربرگ «راه‌های ارتباطی سازنده سایت» دارد.

## طرح پیاده‌سازی

### ۱. مایگریشن `migrations/0009_credit_settings.sql`
`INSERT OR IGNORE` (idempotent) — کلیدهای جدید جدول `settings`:
```sql
INSERT OR IGNORE INTO settings (key, value) VALUES
  ('credit_text',     'ساخته شده توسط SARMAD'),
  ('credit_whatsapp', '989167347075'),
  ('credit_instagram','sarmad_fallahzadeh'),
  ('credit_telegram', 'sarmad_fallahzadeh');
```
(همه‌ی مایگریشن‌ها یک‌بار اجرا می‌شوند؛ INSERT OR IGNORE هم محلی هم تولید را امن می‌کند.)

### ۲. لایه تنظیمات
- `SiteSettings` در `src/lib/types.ts` چهار فیلد جدید:
  `creditText: string; creditWhatsapp: string; creditInstagram: string; creditTelegram: string`
- `getSettings` در `src/db/index.ts` کلیدها را بخواند؛ اگر ردیف نبود fallback همان
  پیش‌فرض‌های بالا باشد (مثل الگوی فعلی `site_name` و…).
- `settings-cache` نیاز به تغییر ندارد (همه‌چیز از `getSettings` می‌آید)؛ فقط در save
  حتماً `bumpSettingsVersion()` صدا زده شود.

### ۳. فوتر — `src/components/layout.ts` (بخش `footer-bottom`)
- افزودن دکمه‌ای (نه `<a>` بدون مقصد) با متن `settings.creditText`:
  ```html
  <button type="button" class="footer-credit" data-credit-open
          aria-expanded="false" aria-controls="credit-sheet">…</button>
  ```
- اگر `creditText` خالی بود، دکمه رندر نشود.
- **نشانه‌های «کلیک‌خورده بودن» (خواسته صریح):**
  - زیرخط نقطه‌چین (`border-bottom: 1px dotted`) یا underline با فاصله
  - `cursor: pointer`
  - حالت hover/focus: تغییر رنگ به رنگ تأکید طراحی + کمی روشن‌تر/کمی بالا رفتن
  - یک نشانه کوچک کنار جمله (مثل `✦` یا `↗`) — ظریف و مطابق زبان بصری سایت
  - استایل با توکن‌های `tokens.css`؛ RTL؛ بدون شلوغی
- CSS در همان فایل‌های استایل عمومی (`public/css/pages.css` یا `components.css` —
  جایی که استایل فوتر هست).

### ۴. برگه راه‌های ارتباطی (bottom sheet) — «بالا بیاد»
- markup ثابت داخل فوتر (همه صفحات):
  - `div#credit-sheet` با `role="dialog" aria-modal="true" aria-labelledby="credit-sheet-title"`
  - backdrop نیمه‌شفاف + پنلی که **از پایین slide-up** می‌شود
  - سربرگ: **«راه‌های ارتباطی سازنده سایت»**
  - سه ردیف لینک (هر ردیفی که تنظیمش خالی بود مخفی بماند):
    | ردیف | متن | لینک |
    |---|---|---|
    | واتساپ | «واتساپ» | `https://wa.me/<digits>` از `credit_whatsapp` (فقط ارقام) |
    | اینستاگرام | «اینستاگرام» | اگر مقدار با `http://` یا `https://` شروع شود همان؛ وگرنه `https://www.instagram.com/<handle>` (حذف `@` اول) |
    | تلگرام | «تلگرام» | اگر http(s) همان؛ وگرنه `https://t.me/<handle>` (حذف `@` اول) |
  - `target="_blank" rel="noopener noreferrer"`
  - **گارد امنیتی:** فقط scheme های `http`/`https` مجاز؛ مقادیر `javascript:`، `data:` و… رد شوند (در لایه ذخیره هم اعتبارسنجی شود).
- رفتار:
  - باز شدن با کلیک روی جمله؛ بستن با دکمه ✕، کلیک روی backdrop، کلید `Esc`
  - بعد از باز شدن، فوکوس روی دکمه ✕؛ بعد از بستن، فوکوس به محرک برگردد؛
    `aria-expanded` درست تعویض شود
  - انیمیشن slide-up با `transform`؛ اگر `prefers-reduced-motion: reduce` بود بدون انیمیشن
- موبایل-فرست: در موبایل تمام عرض پایین؛ در دسکتاپ همان bottom sheet با `max-width`
  حدود `26rem` وسط‌چینِ پایین.
- بدون کتابخانه — فقط HTML/CSS/vanilla JS:
  - JS: فایل جدید `public/js/credit-sheet.js` (classic) و ثبت در `Page({ scripts: [...] })`
  - هیچ فایل دیگری از اسکریپت‌ها را خراب نکن.

### ۵. پنل مالک — ویرایش فقط اینجا
- صفحه جدید **`/owner/credit`** با `AdminShell` + `OWNER_NAV` (یک آیتم جدید در nav مثل
  بقیه صفحات owner — نام آیتم: «سازنده سایت» یا «اعتبار سایت»).
- روت‌ها در `src/routes/owner.ts` (که قبلاً `requireRole("owner")` دارد — از همان
  guard موجود استفاده کن؛ **هیچ روت جدیدی خارج از guard نساز**):
  - `GET /owner/credit` — نمایش فرم با مقادیر فعلی
  - `POST /owner/credit` — ذخیره
- فرم چهار فیلد:
  1. **جمله** (متن، `maxlength=120`، trim؛ خالی مجاز = دکمه فوتر مخفی می‌شود)
  2. **واتساپ** — با `parseWhatsappNumber` موجود (فقط ارقام؛ مثل تنظیم واتساپ سایت)
  3. **اینستاگرام** — متن آزاد (handle یا URL کامل)
  4. **تلگرام** — متن آزاد (handle یا URL کامل)
- ذخیره: `INSERT … ON CONFLICT(key) DO UPDATE` (یا SELECT+UPDATE) برای هر ۴ کلید +
  **`bumpSettingsVersion()`** در انتها + redirect با `notice=updated`.
- پیام موفقیت/خطا با همان `Alert` بقیه پنل‌ها؛ متن‌های فارسی؛ اعداد فارسی در UI.
- **در `/admin` هیچ فیلد، روت یا منویی برای این تنظیمات اضافه نشود** (خواسته صریح:
  «فقط در پنل مالک قابل ویرایش باشد»).

### ۶. قوانین ثابت پروژه
- هیچ قیمتی نمایش داده نشود (گارد CI).
- فونت فقط Estedad؛ RTL؛ بدون کتابخانه جدید؛ بدون تغییر معماری.
- خروجی‌های HTML حتماً escape (الگوی `html`/`SafeHtml` موجود).
- `weight_soot` و بقیه تنظیمات دست نخورند.
- `docs/03-pages-and-ux.md` (فوتر/برگه) و `docs/07-admin-panels.md` (بخش مالک) را
  در همان PR کوتاه به‌روز کن + `reports/phase-7-report.md` مثل فاز ۶.

## تست‌ها (اجباری)
- `npm run typecheck` + `npm test` (واحد + e2e) + گارد no-price همه سبز.
- واحد جدید: ساخت لینک‌ها (wa.me با شماره `+`/فاصله‌دار، t.me و instagram از handle و
  از URL کامل، رد `javascript:`)، fallback پیش‌فرض‌ها در `getSettings`.
- e2e: صفحه اصلی جمله فوتر و markup برگه (`credit-sheet`) را دارد؛ صفحه `/owner/credit`
  فرم دارد (پس از ورود مالک — الگوی ورود e2e موجود را ببین)؛ بعد از POST، مقدار جدید
  در footer بازتاب می‌یابد.
- `tests/schema.test.ts` مایگریشن 0009 را خودکار می‌بیند — در صورت نیاز فقط با
  تغییراتِ ناشی از اسپک تطبیق بده.

## Definition of Done
- PR به main با توضیح کامل + لینک Preview در توضیح PR.
- CI سبز (Typecheck · Tests · No-price).
- بعد از Push، مدیر پروژه را خبر کن — بدون تأیید او merge نکن.
