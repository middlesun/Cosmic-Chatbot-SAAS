-- =============================================================================
-- Migration 043: CosmicCouncil Working Notes Generator — Analytical Lenses &
--                Experimental/Production Generation Runs Ledger (Phase 1)
--
-- Additive, idempotent migration (DO NOT apply to live Supabase without
-- explicit founder authorization).
--
-- Scope & Deferrals:
--   - Independent of `system_prompts` and `prompt_recipes` so live chat/report
--     prompt caches remain completely untouched.
--   - Defers `profile_working_notes` (production per-chart active note table),
--     automatic background scheduling, and staleness propagation to Phase C /
--     Checkpoints 2-3.
--
-- Security Design:
--   - Strict Admin server-side access only (`service_role`).
--   - RLS enabled on both tables with zero `anon` / `authenticated` policies.
-- =============================================================================

-- 1. Analytical Lenses (Configurable investigation definitions)
CREATE TABLE IF NOT EXISTS public.analytical_lenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  scope_classification text NOT NULL CHECK (
    scope_classification IN ('natal_only', 'timing_dependent')
  ),
  source_spec_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  system_prompt text NOT NULL DEFAULT '',
  user_prompt_template text NOT NULL DEFAULT '',
  model_id text,
  model_params_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 100,
  version integer NOT NULL DEFAULT 1,
  previous_versions jsonb NOT NULL DEFAULT '[]'::jsonb,
  updated_by uuid REFERENCES public.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_analytical_lenses_active_sort
  ON public.analytical_lenses (is_active, sort_order, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_analytical_lenses_scope
  ON public.analytical_lenses (scope_classification, is_active);

-- 2. Working Note Generation Runs (Append-only experimental & future prod ledger)
CREATE TABLE IF NOT EXISTS public.working_note_generation_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  run_kind text NOT NULL DEFAULT 'experimental' CHECK (
    run_kind IN ('experimental', 'production')
  ),
  collection_run_id uuid,
  lens_id uuid REFERENCES public.analytical_lenses(id) ON DELETE SET NULL,
  lens_slug text NOT NULL DEFAULT '',
  lens_name text NOT NULL DEFAULT '',
  lens_version integer NOT NULL DEFAULT 1,
  chart_source_kind text NOT NULL CHECK (
    chart_source_kind IN ('db_profile', 'fixture', 'uploaded_digest')
  ),
  profile_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  fixture_key text,
  chart_label text NOT NULL DEFAULT '',
  scope_classification text NOT NULL CHECK (
    scope_classification IN ('natal_only', 'timing_dependent')
  ),
  target_date_iso text,
  house_frame text DEFAULT 'whole_sign',
  engine_bundle_version text,
  digest_schema_version text,
  evidence_origin text,
  natal_cache_identity_hash text,
  temporal_cache_identity_hash text,
  source_spec_hash text,
  assembled_source_hash text,
  assembled_source_bytes integer NOT NULL DEFAULT 0,
  estimated_input_tokens integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'running' CHECK (
    status IN ('running', 'completed', 'failed', 'aborted')
  ),
  model_used text,
  prompt_snapshot_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  output_markdown text NOT NULL DEFAULT '',
  tokens_in integer NOT NULL DEFAULT 0,
  tokens_out integer NOT NULL DEFAULT 0,
  actual_cost_usd numeric(12, 8),
  latency_ms integer NOT NULL DEFAULT 0,
  error_message text,
  created_by uuid REFERENCES public.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_wn_runs_lens_created
  ON public.working_note_generation_runs (lens_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_wn_runs_collection
  ON public.working_note_generation_runs (collection_run_id);

CREATE INDEX IF NOT EXISTS idx_wn_runs_profile_created
  ON public.working_note_generation_runs (profile_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_wn_runs_status_created
  ON public.working_note_generation_runs (status, created_at DESC);

-- 3. Strict Row-Level Security (Admin service_role only; zero client exposure)
ALTER TABLE public.analytical_lenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.working_note_generation_runs ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.analytical_lenses FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.analytical_lenses TO service_role;

REVOKE ALL ON TABLE public.working_note_generation_runs FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.working_note_generation_runs TO service_role;
