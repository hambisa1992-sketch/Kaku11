-- Additive alignment for city profile evidence fields used by cross-domain retrieval.
ALTER TABLE IF EXISTS city_profiles
  ADD COLUMN IF NOT EXISTS source_published_at text,
  ADD COLUMN IF NOT EXISTS geographic_scope text,
  ADD COLUMN IF NOT EXISTS last_verified_at text,
  ADD COLUMN IF NOT EXISTS verification_status text NOT NULL DEFAULT 'UNVERIFIED',
  ADD COLUMN IF NOT EXISTS data_origin text NOT NULL DEFAULT 'unknown';

-- Restore evidence provenance fields expected by the admin community-submissions queue.
ALTER TABLE IF EXISTS community_submissions
  ADD COLUMN IF NOT EXISTS source_publisher text,
  ADD COLUMN IF NOT EXISTS source_published_at text,
  ADD COLUMN IF NOT EXISTS geographic_scope text;
