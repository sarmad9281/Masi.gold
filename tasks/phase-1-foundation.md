# تسک فاز ۱ — زیرساخت و پایه

## هدف
Worker بالا، D1 وصل، لی‌اوت و استایل پایه آماده — بدون صفحات محصول هنوز.

## اسپک‌های مرجع
- `docs/00-overview.md` (فناوری)
- `docs/01-design-system.md` (توکن‌ها، RTL، فونت)
- `docs/02-database-schema.md` (اتصال D1)

## کارهای لازم
1. راه‌اندازی Worker (TypeScript + Hono) + `wrangler.toml` با:
```toml
[[d1_databases]]
binding = "DB"
database_name = "Masigold-db"
database_id = "5770911f-b404-4309-8d15-7ceebe33b6c8"
```
2. مایگریشن‌های اولیه D1 طبق اسکیما (categories, products, product_images, settings, admin_users)
3. لی‌اوت پایه RTL (`dir="rtl"`, `lang="fa"`) + Design Tokens (رنگ‌ها، فونت Peyda/Vazirmatn به‌صورت woff2 در `/public/fonts`)
4. روتینگ پایه + صفحه placeholder برای تست اتصال D1
5. اتصال GitHub → Workers Builds (Deploy خودکار از `main` + Preview برای PR)
6. اسکریپت `scripts/optimize-images.mjs` با sharp (سایزهای 400/800/1200، WebP)

## معیار پذیرش
- [ ] Worker روی Preview بالا می‌آید و به D1 وصل است
- [ ] لی‌اوت RTL و فونت فارسی درست نمایش داده می‌شود
- [ ] Push به `main` باعث Deploy خودکار می‌شود
- [ ] مایگریشن‌ها بدون خطا اجرا می‌شوند

## خروجی مورد انتظار برای بررسی PM
- لینک Preview
- PR به `main` از شاخه‌ی `arena/542333ef-masi-gold`
