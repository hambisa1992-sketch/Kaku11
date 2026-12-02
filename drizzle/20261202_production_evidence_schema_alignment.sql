-- Additive compatibility migration for production tables used by the evidence-first API.
-- Safe to rerun: every column is guarded with IF NOT EXISTS.
ALTER TABLE IF EXISTS national_projects
  ADD COLUMN IF NOT EXISTS source_publisher text,
  ADD COLUMN IF NOT EXISTS source_published_at text,
  ADD COLUMN IF NOT EXISTS geographic_scope text;

ALTER TABLE IF EXISTS economic_indicators
  ADD COLUMN IF NOT EXISTS source_published_at text,
  ADD COLUMN IF NOT EXISTS geographic_scope text;

ALTER TABLE IF EXISTS map_locations
  ADD COLUMN IF NOT EXISTS source_published_at text,
  ADD COLUMN IF NOT EXISTS geographic_scope text,
  ADD COLUMN IF NOT EXISTS data_origin text NOT NULL DEFAULT 'unknown',
  ADD COLUMN IF NOT EXISTS verification_status text NOT NULL DEFAULT 'UNVERIFIED',
  ADD COLUMN IF NOT EXISTS metadata jsonb;
