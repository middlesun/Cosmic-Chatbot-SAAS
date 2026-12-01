-- =============================================================================
-- Migration 025: Chart Intelligence (DEV08-B) Analytical Snapshot Cache
-- Safe, idempotent migration (run in Supabase SQL Editor)
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.profile_analytical_snapshots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  natal_cache_identity_hash text NOT NULL,
  engine_bundle_version text NOT NULL,
  bridge_status text NOT NULL CHECK (bridge_status IN ('full_canonical', 'partial_bridged', 'insufficient_inputs')),
  dataset_provenance_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  summary_projection_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  slices_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  lineage_index_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_profile_analytical_snapshots_key
    UNIQUE (profile_id, natal_cache_identity_hash, engine_bundle_version)
);

CREATE INDEX IF NOT EXISTS idx_profile_analytical_snapshots_user_profile_updated
  ON public.profile_analytical_snapshots (user_id, profile_id, updated_at DESC);

ALTER TABLE public.profile_analytical_snapshots ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'profile_analytical_snapshots'
      AND policyname = 'Users can read own analytical snapshots'
  ) THEN
    CREATE POLICY "Users can read own analytical snapshots"
      ON public.profile_analytical_snapshots
      FOR SELECT
      TO authenticated
      USING (auth.uid() = user_id);
  END IF;
END $$;
