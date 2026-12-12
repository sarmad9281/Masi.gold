-- Masi.gold — bind catalogue images to products (phase 2)
-- Images live in the repo: public/images/products/{slug}/01-{400,800,1200}.webp
-- product_images.path stores the *base* path; srcset is composed in code.

INSERT INTO product_images (product_id, path, alt_fa, sort)
SELECT id, '/images/products/plaque-ghalb-1/01', 'پلاک قلب با حاشیه گل‌برجسته و خطاطی فارسی', 1
FROM products WHERE slug = 'plaque-ghalb-1'
  AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.product_id = products.id AND pi.path LIKE '%plaque-ghalb-1%');

INSERT INTO product_images (product_id, path, alt_fa, sort)
SELECT id, '/images/products/plaque-ghalb-2/01', 'پلاک گرد با خطاطی برجسته فارسی', 1
FROM products WHERE slug = 'plaque-ghalb-2'
  AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.product_id = products.id AND pi.path LIKE '%plaque-ghalb-2%');

INSERT INTO product_images (product_id, path, alt_fa, sort)
SELECT id, '/images/products/plaque-mah/01', 'پلاک هلال ماه با ستاره‌های کنده‌کاری', 1
FROM products WHERE slug = 'plaque-mah'
  AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.product_id = products.id AND pi.path LIKE '%plaque-mah%');

INSERT INTO product_images (product_id, path, alt_fa, sort)
SELECT id, '/images/products/plaque-khat/01', 'پلاک مستطیل با خطاطی نستعلیق برجسته', 1
FROM products WHERE slug = 'plaque-khat'
  AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.product_id = products.id AND pi.path LIKE '%plaque-khat%');

INSERT INTO product_images (product_id, path, alt_fa, sort)
SELECT id, '/images/products/necklace-zar/01', 'گردن‌بند زنجیر ظریف طلا', 1
FROM products WHERE slug = 'necklace-zar'
  AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.product_id = products.id AND pi.path LIKE '%necklace-zar%');

INSERT INTO product_images (product_id, path, alt_fa, sort)
SELECT id, '/images/products/bracelet-masi/01', 'دستبند بافت‌دار طلا', 1
FROM products WHERE slug = 'bracelet-masi'
  AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.product_id = products.id AND pi.path LIKE '%bracelet-masi%');
