-- =============================================================================
-- Migration 029: Transparent Gzip Envelope Support in Lineage Selective RPC
-- Safe, idempotent migration (run in Supabase SQL Editor)
-- =============================================================================

-- Update get_natal_snapshot_lineage_entry so compressed `lineage_index_json`
-- (`{ "__codec": "gzip_b64_v1", "data": "..." }`) returns the envelope for
-- worker decompression while legacy uncompressed JSONB continues key extraction.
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
    CASE
      WHEN s.lineage_index_json ? '__codec' THEN s.lineage_index_json
      ELSE s.lineage_index_json -> p_entity_ref
    END AS lineage_entry,
    s.updated_at
  FROM public.profile_analytical_snapshots s
  WHERE s.profile_id = p_profile_id
    AND s.user_id = p_user_id
    AND s.engine_bundle_version = p_bundle_version
  ORDER BY s.updated_at DESC
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.get_natal_snapshot_lineage_entry(uuid, uuid, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_natal_snapshot_lineage_entry(uuid, uuid, text, text) TO authenticated, service_role;
