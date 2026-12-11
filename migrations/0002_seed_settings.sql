-- Masi.gold — default settings (key/value)
-- whatsapp_number: digits only, no leading "+" (E.164 without plus), e.g. 989121234567

INSERT INTO settings (key, value) VALUES ('site_name',       'Masi.gold')             ON CONFLICT(key) DO NOTHING;
INSERT INTO settings (key, value) VALUES ('site_url',        'https://masi.gold')     ON CONFLICT(key) DO NOTHING;
-- whatsapp_number عمداً خالی است تا از پنل مدیریت (فاز ۴) با شماره واقعی تنظیم شود.
-- تا آن زمان دکمه‌های واتساپ به صفحه‌ی «تماس» می‌روند (هیچ لینک اشتباهی ساخته نمی‌شود).
INSERT INTO settings (key, value) VALUES ('whatsapp_number', '')                      ON CONFLICT(key) DO NOTHING;
INSERT INTO settings (key, value) VALUES ('instagram',       'masi.gold')             ON CONFLICT(key) DO NOTHING;

-- Starter categories (can be edited from the admin panel later)
INSERT INTO categories (slug, name_fa, description, sort) VALUES
  ('plaque',    'پلاک',      'پلاک‌های طلا با طرح‌های ظریف', 1),
  ('necklace',  'گردن‌بند',  'گردن‌بندهای طلا',               2),
  ('bracelet',  'دستبند',    'دستبندهای طلا',                3)
ON CONFLICT(slug) DO NOTHING;
