-- Masi.gold — credit line + maker contact settings (phase 7)
-- The footer line "ساخته شده توسط SARMAD" opens a bottom sheet with the maker's
-- contact links. Text and links are editable ONLY from the owner panel (/owner).
-- INSERT OR IGNORE keeps this idempotent in both local and production D1.

INSERT OR IGNORE INTO settings (key, value) VALUES
  ('credit_text',      'ساخته شده توسط SARMAD'),
  ('credit_whatsapp',  '989167347075'),
  ('credit_instagram', 'sarmad_fallahzadeh'),
  ('credit_telegram',  'sarmad_fallahzadeh');
