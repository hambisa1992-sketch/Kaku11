-- Additive, idempotent alignment for the live research and intelligence queries.
-- No records are deleted or rewritten by this migration.
ALTER TABLE IF EXISTS jobs_skills_intelligence
  ADD COLUMN IF NOT EXISTS source_published_at text,
  ADD COLUMN IF NOT EXISTS geographic_scope text,
  ADD COLUMN IF NOT EXISTS verification_status text NOT NULL DEFAULT 'UNVERIFIED',
  ADD COLUMN IF NOT EXISTS data_origin text NOT NULL DEFAULT 'unknown';

ALTER TABLE IF EXISTS benchmark_indicators
  ADD COLUMN IF NOT EXISTS verification_status text NOT NULL DEFAULT 'UNVERIFIED',
  ADD COLUMN IF NOT EXISTS source_published_at text,
  ADD COLUMN IF NOT EXISTS geographic_scope text,
  ADD COLUMN IF NOT EXISTS data_origin text NOT NULL DEFAULT 'unknown';

ALTER TABLE IF EXISTS national_project_history
  ADD COLUMN IF NOT EXISTS previous_state jsonb,
  ADD COLUMN IF NOT EXISTS new_state jsonb,
  ADD COLUMN IF NOT EXISTS completion_summary text,
  ADD COLUMN IF NOT EXISTS reported_outcomes text,
  ADD COLUMN IF NOT EXISTS verified_results text,
  ADD COLUMN IF NOT EXISTS source_url text,
  ADD COLUMN IF NOT EXISTS source_publisher text,
  ADD COLUMN IF NOT EXISTS source_published_at text,
  ADD COLUMN IF NOT EXISTS geographic_scope text;
