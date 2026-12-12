-- Masi.gold — home page defaults point at the real catalogue (post-launch content).
-- Keep the 6 sample products published (they stay in /shop), but move the
-- `featured` flag to the 10 real channel products so hero/shelf/featured
-- sections on the home page render real items only.

UPDATE products
SET featured = 0,
    updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug IN ('plaque-ghalb-1', 'plaque-ghalb-2', 'plaque-khat', 'plaque-mah', 'necklace-zar', 'bracelet-masi');

UPDATE products
SET featured = 1,
    updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug IN (
  'pelak-chohar-2', 'pelak-parvaneh', 'pelak-ghiyei-soroodi', 'zechain-paperclip',
  'pelak-ghiyei-sorkh', 'pelak-gol-sefid', 'pelak-yaghut-abi',
  'dastband-chohar', 'dastband-bi-nihayat', 'dastband-papion'
);
