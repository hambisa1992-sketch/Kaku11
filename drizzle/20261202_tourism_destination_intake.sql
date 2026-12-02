CREATE TABLE IF NOT EXISTS tourism_destination_intake (
  id serial PRIMARY KEY,
  title text NOT NULL,
  normalized_name text NOT NULL,
  category text NOT NULL,
  region text NOT NULL,
  normalized_region text NOT NULL,
  zone text,
  woreda text,
  locality text,
  kebele text,
  village text,
  settlement_type text NOT NULL DEFAULT 'unknown',
  latitude double precision,
  longitude double precision,
  coordinate_source_url text,
  summary text NOT NULL,
  source_name text NOT NULL,
  source_url text NOT NULL,
  source_published_at text,
  evidence_notes text,
  submitter_name text NOT NULL,
  submitter_email text NOT NULL,
  status text NOT NULL DEFAULT 'pending_review',
  duplicate_candidate_id integer,
  duplicate_candidate_type text,
  reviewer_notes text,
  reviewed_by text,
  reviewed_at timestamptz,
  created_at timestamptz DEFAULT now(),
  CONSTRAINT tourism_destination_intake_coordinate_pair
    CHECK ((latitude IS NULL AND longitude IS NULL) OR (latitude BETWEEN -90 AND 90 AND longitude BETWEEN -180 AND 180))
);
CREATE INDEX IF NOT EXISTS tourism_destination_intake_review_idx
  ON tourism_destination_intake (status, created_at DESC);
CREATE INDEX IF NOT EXISTS tourism_destination_intake_duplicate_idx
  ON tourism_destination_intake (normalized_name, normalized_region);
