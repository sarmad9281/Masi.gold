-- Masi.gold — gallery uploads stored in D1 (phase 6)
-- The owner uploads a photo from the phone gallery; it is stored byte-for-byte.
-- D1 caps a single value (BLOB/string/row) at 2,000,000 bytes, so each photo is
-- split into chunks of at most 1,900,000 bytes and reassembled on read.
-- No R2, no KV, no new service — D1 only.

CREATE TABLE IF NOT EXISTS product_media (
  id           TEXT PRIMARY KEY,          -- crypto.randomUUID()
  content_type TEXT NOT NULL,             -- image/jpeg, image/png, ...
  byte_size    INTEGER NOT NULL,          -- exact byte length of the original file
  created_at   TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS product_media_chunks (
  media_id TEXT NOT NULL,
  seq      INTEGER NOT NULL,              -- 0, 1, 2 ...
  bytes    BLOB NOT NULL,
  PRIMARY KEY (media_id, seq)
);

CREATE INDEX IF NOT EXISTS idx_product_media_chunks_media ON product_media_chunks(media_id, seq);

ALTER TABLE product_images ADD COLUMN width  INTEGER;
ALTER TABLE product_images ADD COLUMN height INTEGER;
