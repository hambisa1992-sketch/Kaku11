-- Additive alignment for the Ethiopia regions directory query.
ALTER TABLE IF EXISTS ethiopia_regions
  ADD COLUMN IF NOT EXISTS source_published_at text,
  ADD COLUMN IF NOT EXISTS geographic_scope text,
  ADD COLUMN IF NOT EXISTS last_verified_at text,
  ADD COLUMN IF NOT EXISTS verification_status text NOT NULL DEFAULT 'UNVERIFIED',
  ADD COLUMN IF NOT EXISTS data_origin text NOT NULL DEFAULT 'unknown';
