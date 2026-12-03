-- Align national asset provenance fields used by cross-domain AI retrieval.
-- Additive and idempotent: existing asset records are preserved; missing evidence stays unknown.
ALTER TABLE IF EXISTS national_assets
  ADD COLUMN IF NOT EXISTS source_published_at text,
  ADD COLUMN IF NOT EXISTS geographic_scope text,
  ADD COLUMN IF NOT EXISTS verification_status text NOT NULL DEFAULT 'UNVERIFIED',
  ADD COLUMN IF NOT EXISTS data_origin text NOT NULL DEFAULT 'unknown';
