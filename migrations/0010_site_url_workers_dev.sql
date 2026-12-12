-- Site URL: workers.dev instead of the unattached custom domain (owner decision)
-- masi.gold has no DNS yet, so absolute URLs (OG image, canonical, JSON-LD)
-- would point at a host a WhatsApp crawler cannot download from.
-- No trailing slash: the rest of the code strips it, but keep the value clean.
UPDATE settings SET value = 'https://Masi.webstudio1.workers.dev' WHERE key = 'site_url';
INSERT OR IGNORE INTO settings (key, value) VALUES ('site_url', 'https://Masi.webstudio1.workers.dev');
