-- Masi.gold — a few sample products so the foundation placeholder page can
-- prove the D1 connection end-to-end (weights only — NO price).
-- Real catalogue data will be entered from the admin panel in phase 4.

INSERT INTO products (slug, title_fa, description, category_id, weight_soot, purity, dimensions, status, featured)
SELECT 'plaque-ghalb-1', 'پلاک قلب', 'پلاک قلب با حاشیه ظریف و پرداخت دست‌ساز؛ مناسب استفاده روزمره.',
       (SELECT id FROM categories WHERE slug = 'plaque'), 1750, '۱۸ عیار', '۱٫۲ × ۱٫۵ سانتی‌متر', 'published', 1
WHERE NOT EXISTS (SELECT 1 FROM products WHERE slug = 'plaque-ghalb-1');

INSERT INTO products (slug, title_fa, description, category_id, weight_soot, purity, dimensions, status, featured)
SELECT 'plaque-ghalb-2', 'پلاک قلب', 'پلاک قلب با سطح صیقلی و طراحی مینیمال؛ نسخه‌ای متفاوت از پلاک قلب.',
       (SELECT id FROM categories WHERE slug = 'plaque'), 2100, '۱۸ عیار', '۱٫۴ × ۱٫۷ سانتی‌متر', 'published', 1
WHERE NOT EXISTS (SELECT 1 FROM products WHERE slug = 'plaque-ghalb-2');

INSERT INTO products (slug, title_fa, description, category_id, weight_soot, purity, dimensions, status, featured)
SELECT 'plaque-mah', 'پلاک ماه', 'پلاک ماه با بافت نامنظم و درخشش ملایم؛ الهام‌گرفته از هلال ماه.',
       (SELECT id FROM categories WHERE slug = 'plaque'), 750, '۱۸ عیار', '۱ سانتی‌متر', 'published', 0
WHERE NOT EXISTS (SELECT 1 FROM products WHERE slug = 'plaque-mah');

INSERT INTO products (slug, title_fa, description, category_id, weight_soot, purity, dimensions, status, featured)
SELECT 'plaque-khat', 'پلاک خط', 'پلاک با حروف فارسی برجسته؛ ظرافت خطاطی روی طلا.',
       (SELECT id FROM categories WHERE slug = 'plaque'), 2000, '۱۸ عیار', '۱٫۵ × ۰٫۸ سانتی‌متر', 'published', 1
WHERE NOT EXISTS (SELECT 1 FROM products WHERE slug = 'plaque-khat');

INSERT INTO products (slug, title_fa, description, category_id, weight_soot, purity, dimensions, status, featured)
SELECT 'necklace-zar', 'گردن‌بند ظریف', 'گردن‌بند طلا با زنجیر ظریف و قفل امن؛ ساده و ماندگار.',
       (SELECT id FROM categories WHERE slug = 'necklace'), 3200, '۱۸ عیار', '۴۵ سانتی‌متر', 'published', 0
WHERE NOT EXISTS (SELECT 1 FROM products WHERE slug = 'necklace-zar');

INSERT INTO products (slug, title_fa, description, category_id, weight_soot, purity, dimensions, status, featured)
SELECT 'bracelet-masi', 'دستبند ماسی', 'دستبند طلا با طرح کلاسیک و بند قابل تنظیم.',
       (SELECT id FROM categories WHERE slug = 'bracelet'), 5400, '۱۸ عیار', 'قابل تنظیم', 'published', 0
WHERE NOT EXISTS (SELECT 1 FROM products WHERE slug = 'bracelet-masi');
