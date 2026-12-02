-- Additive alignment for domain_profiles fields used by the live domain intelligence query.
ALTER TABLE IF EXISTS domain_profiles
  ADD COLUMN IF NOT EXISTS source_published_at text,
  ADD COLUMN IF NOT EXISTS geographic_scope text,
  ADD COLUMN IF NOT EXISTS verification_status text NOT NULL DEFAULT 'UNVERIFIED',
  ADD COLUMN IF NOT EXISTS data_origin text NOT NULL DEFAULT 'unknown',
  ADD COLUMN IF NOT EXISTS linked_entity_id integer,
  ADD COLUMN IF NOT EXISTS last_verified_at text;
