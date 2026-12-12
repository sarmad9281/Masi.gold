-- Masi.gold — real catalogue from the shop's WhatsApp channel (post-launch content).
-- Weights confirmed by the shop owner; stored as integer soot (1 gram = 1000 soot).
-- NO price column anywhere — inquiry cart only.
-- Images live in the repo: public/images/products/{slug}/01-{400,800,1200}.webp

INSERT INTO products (slug, title_fa, description, category_id, weight_soot, purity, dimensions, status, featured)
SELECT 'pelak-chohar-2', 'پلاک چهاربرگ دوتایی', NULL,
       (SELECT id FROM categories WHERE slug = 'plaque'), 50, NULL, NULL, 'published', 0
WHERE NOT EXISTS (SELECT 1 FROM products WHERE slug = 'pelak-chohar-2');

INSERT INTO products (slug, title_fa, description, category_id, weight_soot, purity, dimensions, status, featured)
SELECT 'pelak-parvaneh', 'پلاک پروانه', NULL,
       (SELECT id FROM categories WHERE slug = 'plaque'), 70, NULL, NULL, 'published', 0
WHERE NOT EXISTS (SELECT 1 FROM products WHERE slug = 'pelak-parvaneh');

INSERT INTO products (slug, title_fa, description, category_id, weight_soot, purity, dimensions, status, featured)
SELECT 'pelak-ghiyei-soroodi', 'پلاک قلب صورتی', NULL,
       (SELECT id FROM categories WHERE slug = 'plaque'), 150, NULL, NULL, 'published', 0
WHERE NOT EXISTS (SELECT 1 FROM products WHERE slug = 'pelak-ghiyei-soroodi');

INSERT INTO products (slug, title_fa, description, category_id, weight_soot, purity, dimensions, status, featured)
SELECT 'zechain-paperclip', 'زنجیر پپرکلیپ با پلاک قلب', NULL,
       (SELECT id FROM categories WHERE slug = 'necklace'), 1460, NULL, NULL, 'published', 0
WHERE NOT EXISTS (SELECT 1 FROM products WHERE slug = 'zechain-paperclip');

INSERT INTO products (slug, title_fa, description, category_id, weight_soot, purity, dimensions, status, featured)
SELECT 'pelak-ghiyei-sorkh', 'پلاک قلب قرمز', NULL,
       (SELECT id FROM categories WHERE slug = 'plaque'), 120, NULL, NULL, 'published', 0
WHERE NOT EXISTS (SELECT 1 FROM products WHERE slug = 'pelak-ghiyei-sorkh');

INSERT INTO products (slug, title_fa, description, category_id, weight_soot, purity, dimensions, status, featured)
SELECT 'pelak-gol-sefid', 'پلاک گل صدفی', NULL,
       (SELECT id FROM categories WHERE slug = 'plaque'), 310, NULL, NULL, 'published', 0
WHERE NOT EXISTS (SELECT 1 FROM products WHERE slug = 'pelak-gol-sefid');

INSERT INTO products (slug, title_fa, description, category_id, weight_soot, purity, dimensions, status, featured)
SELECT 'pelak-yaghut-abi', 'پلاک یاقوت کبود', NULL,
       (SELECT id FROM categories WHERE slug = 'plaque'), 150, NULL, NULL, 'published', 0
WHERE NOT EXISTS (SELECT 1 FROM products WHERE slug = 'pelak-yaghut-abi');

INSERT INTO products (slug, title_fa, description, category_id, weight_soot, purity, dimensions, status, featured)
SELECT 'dastband-chohar', 'دستبند چهاربرگ', NULL,
       (SELECT id FROM categories WHERE slug = 'bracelet'), 100, NULL, NULL, 'published', 0
WHERE NOT EXISTS (SELECT 1 FROM products WHERE slug = 'dastband-chohar');

INSERT INTO products (slug, title_fa, description, category_id, weight_soot, purity, dimensions, status, featured)
SELECT 'dastband-bi-nihayat', 'دستبند بی‌نهایت', NULL,
       (SELECT id FROM categories WHERE slug = 'bracelet'), 100, NULL, NULL, 'published', 0
WHERE NOT EXISTS (SELECT 1 FROM products WHERE slug = 'dastband-bi-nihayat');

INSERT INTO products (slug, title_fa, description, category_id, weight_soot, purity, dimensions, status, featured)
SELECT 'dastband-papion', 'دستبند پاپیون', NULL,
       (SELECT id FROM categories WHERE slug = 'bracelet'), 100, NULL, NULL, 'published', 0
WHERE NOT EXISTS (SELECT 1 FROM products WHERE slug = 'dastband-papion');

INSERT INTO product_images (product_id, path, alt_fa, sort)
SELECT id, '/images/products/pelak-chohar-2/01', 'پلاک طلا با دو نشان چهاربرگ', 1
FROM products WHERE slug = 'pelak-chohar-2'
AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.path LIKE '%pelak-chohar-2%');

INSERT INTO product_images (product_id, path, alt_fa, sort)
SELECT id, '/images/products/pelak-parvaneh/01', 'پلاک طلای پروانه‌ای در قاب دایره‌ای', 1
FROM products WHERE slug = 'pelak-parvaneh'
AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.path LIKE '%pelak-parvaneh%');

INSERT INTO product_images (product_id, path, alt_fa, sort)
SELECT id, '/images/products/pelak-ghiyei-soroodi/01', 'پلاک قلب طلا با نگین‌های صورتی', 1
FROM products WHERE slug = 'pelak-ghiyei-soroodi'
AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.path LIKE '%pelak-ghiyei-soroodi%');

INSERT INTO product_images (product_id, path, alt_fa, sort)
SELECT id, '/images/products/zechain-paperclip/01', 'زنجیر طلا با پلاک قلب صیقلی', 1
FROM products WHERE slug = 'zechain-paperclip'
AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.path LIKE '%zechain-paperclip%');

INSERT INTO product_images (product_id, path, alt_fa, sort)
SELECT id, '/images/products/pelak-ghiyei-sorkh/01', 'پلاک قلب طلا با نگین قرمز و حاشیه نگین', 1
FROM products WHERE slug = 'pelak-ghiyei-sorkh'
AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.path LIKE '%pelak-ghiyei-sorkh%');

INSERT INTO product_images (product_id, path, alt_fa, sort)
SELECT id, '/images/products/pelak-gol-sefid/01', 'پلاک گل مروارید سفید با آویز طلا', 1
FROM products WHERE slug = 'pelak-gol-sefid'
AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.path LIKE '%pelak-gol-sefid%');

INSERT INTO product_images (product_id, path, alt_fa, sort)
SELECT id, '/images/products/pelak-yaghut-abi/01', 'پلاک طلا با یاقوت کبود قطره‌ای', 1
FROM products WHERE slug = 'pelak-yaghut-abi'
AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.path LIKE '%pelak-yaghut-abi%');

INSERT INTO product_images (product_id, path, alt_fa, sort)
SELECT id, '/images/products/dastband-chohar/01', 'دستبند ریسمانی با نشان چهاربرگ', 1
FROM products WHERE slug = 'dastband-chohar'
AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.path LIKE '%dastband-chohar%');

INSERT INTO product_images (product_id, path, alt_fa, sort)
SELECT id, '/images/products/dastband-bi-nihayat/01', 'دستبند طلا با نگین‌های رنگین‌کمانی و قفل بی‌نهایت', 1
FROM products WHERE slug = 'dastband-bi-nihayat'
AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.path LIKE '%dastband-bi-nihayat%');

INSERT INTO product_images (product_id, path, alt_fa, sort)
SELECT id, '/images/products/dastband-papion/01', 'دستبند ریسمانی با نشان پاپیون', 1
FROM products WHERE slug = 'dastband-papion'
AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.path LIKE '%dastband-papion%');
