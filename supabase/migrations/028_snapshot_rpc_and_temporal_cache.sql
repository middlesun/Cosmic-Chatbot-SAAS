-- =============================================================================
-- Migration 028: Selective Natal Snapshot RPCs, Multi-Frame Pre-Projections,
--                Compact Natal Temporal Core, and Temporal Snapshot Cache
-- Safe, idempotent migration (run in Supabase SQL Editor)
-- =============================================================================

-- 1. Extend profile_analytical_snapshots with pre-projected alternate frames
--    ('sripati', 'placidus') and compact NatalTemporalCore (< 250 KB)
ALTER TABLE public.profile_analytical_snapshots
  ADD COLUMN IF NOT EXISTS frame_slices_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS natal_temporal_core_json jsonb;

-- 2. Create profile_temporal_snapshots for date/frame/transit-variant caching
CREATE TABLE IF NOT EXISTS public.profile_temporal_snapshots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  natal_cache_identity_hash text NOT NULL,
  target_date_iso text NOT NULL,
  house_frame text NOT NULL DEFAULT 'whole_sign' CHECK (house_frame IN ('whole_sign', 'sripati', 'placidus')),
  transit_variant_key text NOT NULL DEFAULT 'deterministic_local',
  temporal_slice_json jsonb,
  domains_slice_json jsonb,
  overview_timing_json jsonb,
  timing_radar_json jsonb,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_profile_temporal_snapshots_key
    UNIQUE (profile_id, natal_cache_identity_hash, target_date_iso, house_frame, transit_variant_key)
);

CREATE INDEX IF NOT EXISTS idx_profile_temporal_snapshots_expires_at
  ON public.profile_temporal_snapshots (expires_at);

CREATE INDEX IF NOT EXISTS idx_profile_temporal_snapshots_lookup
  ON public.profile_temporal_snapshots (user_id, profile_id, target_date_iso, house_frame, updated_at DESC);

ALTER TABLE public.profile_temporal_snapshots ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'profile_temporal_snapshots'
      AND policyname = 'Users can read own temporal snapshots'
  ) THEN
    CREATE POLICY "Users can read own temporal snapshots"
      ON public.profile_temporal_snapshots
      FOR SELECT
      TO authenticated
      USING (auth.uid() = user_id);
  END IF;
END $$;

-- 3. Narrow JSONB RPC: Fetch a single natal slice for any house_frame without transferring ~2.9 MB
CREATE OR REPLACE FUNCTION public.get_natal_snapshot_slice(
  p_profile_id uuid,
  p_user_id uuid,
  p_bundle_version text,
  p_slice_key text,
  p_house_frame text DEFAULT 'whole_sign'
)
RETURNS TABLE (
  natal_cache_identity_hash text,
  engine_bundle_version text,
  bridge_status text,
  dataset_provenance_json jsonb,
  slice_payload jsonb,
  updated_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT
    s.natal_cache_identity_hash,
    s.engine_bundle_version,
    s.bridge_status,
    s.dataset_provenance_json,
    CASE
      WHEN COALESCE(NULLIF(p_house_frame, ''), 'whole_sign') = 'whole_sign'
        THEN s.slices_json -> p_slice_key
      ELSE COALESCE(
        s.frame_slices_json -> p_house_frame -> p_slice_key,
        s.slices_json -> p_slice_key
      )
    END AS slice_payload,
    s.updated_at
  FROM public.profile_analytical_snapshots s
  WHERE s.profile_id = p_profile_id
    AND s.user_id = p_user_id
    AND s.engine_bundle_version = p_bundle_version
  ORDER BY s.updated_at DESC
  LIMIT 1;
$$;

-- 4. Narrow JSONB RPC: Fetch a single lineage entry without transferring the full ~400+ KB index
CREATE OR REPLACE FUNCTION public.get_natal_snapshot_lineage_entry(
  p_profile_id uuid,
  p_user_id uuid,
  p_bundle_version text,
  p_entity_ref text
)
RETURNS TABLE (
  natal_cache_identity_hash text,
  engine_bundle_version text,
  dataset_provenance_json jsonb,
  lineage_entry jsonb,
  updated_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT
    s.natal_cache_identity_hash,
    s.engine_bundle_version,
    s.dataset_provenance_json,
    s.lineage_index_json -> p_entity_ref AS lineage_entry,
    s.updated_at
  FROM public.profile_analytical_snapshots s
  WHERE s.profile_id = p_profile_id
    AND s.user_id = p_user_id
    AND s.engine_bundle_version = p_bundle_version
  ORDER BY s.updated_at DESC
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.get_natal_snapshot_slice(uuid, uuid, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_natal_snapshot_slice(uuid, uuid, text, text, text) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.get_natal_snapshot_lineage_entry(uuid, uuid, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_natal_snapshot_lineage_entry(uuid, uuid, text, text) TO authenticated, service_role;
