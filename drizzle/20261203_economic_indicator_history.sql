-- Additive history table required by the World Bank and IMF source collectors.
-- Existing indicator records are untouched.
CREATE TABLE IF NOT EXISTS public.economic_indicator_history (
  id serial PRIMARY KEY,
  indicator_code text NOT NULL,
  snapshot jsonb NOT NULL,
  source_publisher text,
  source_url text,
  source_published_at text,
  geographic_scope text,
  change_reason text NOT NULL,
  captured_at timestamp without time zone NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS economic_indicator_history_code_captured_idx
  ON public.economic_indicator_history (indicator_code, captured_at DESC);
