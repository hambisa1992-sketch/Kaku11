-- Additive alignment for entity relationship evidence fields used by the directory.
ALTER TABLE IF EXISTS entity_links
  ADD COLUMN IF NOT EXISTS source_publisher text,
  ADD COLUMN IF NOT EXISTS source_published_at text,
  ADD COLUMN IF NOT EXISTS geographic_scope text;
