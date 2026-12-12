-- =============================================================================
-- Migration 039: Isolated Server-Side Canonical Layer A Storage (`canonical_layer_a_json`),
--                Column-Level Client Isolation, Birth-Input Invalidation &
--                Fenced Worker Persistence RPC (Checkpoint C2-C)
--
-- Design goals (Option A, forward-only additive migration):
--   1. Stores raw 4-endpoint FreeAstroAPI `LayerARawProviderRecord` payloads on
--      `public.profiles.canonical_layer_a_json` independently of `engine_bundle_version`,
--      avoiding `chart_json` inflation and keeping client-facing responses lean.
--   2. Locks `canonical_layer_a_json` out of direct `PUBLIC`, `anon`, and `authenticated`
--      PostgREST access at the Postgres privilege layer (defense-in-depth over RLS).
--      Only `service_role` (backend & preparation worker) may read/write it.
--   3. Narrowly nulls `canonical_layer_a_json` on actual birth-input changes
--      (`birth_date`, `birth_time`, `latitude`, `longitude`, `timezone_offset`), while
--      leaving metadata edits (`short_name`, `is_default`, `life_context_json`) untouched.
--   4. Provides `public.persist_worker_canonical_layer_a(...)` (`service_role` only),
--      fenced by active `profile_preparation_queue` lease (`locked_by`), expected
--      `updated_at`, and expected birth inputs, updating ONLY `canonical_layer_a_json`
--      without bumping `updated_at`/`analytical_updated_at` or re-firing `031` triggers.
--
-- Safe, idempotent migration (do NOT apply to live DB without founder authorization).
-- =============================================================================

-- 1. Nullable server-side canonical astronomical record column
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS canonical_layer_a_json jsonb;

-- 2. Column-level access isolation: `PUBLIC`/`anon` receive zero access;
--    `authenticated` retains row ownership via RLS for all non-canonical columns
--    only (wildcard `SELECT *` or direct `canonical_layer_a_json` reads/writes fail with 42501);
--    `service_role` retains full access.
REVOKE ALL ON TABLE public.profiles FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.profiles TO service_role;
GRANT DELETE ON TABLE public.profiles TO authenticated;

DO $$
DECLARE
  v_non_canonical_cols text;
BEGIN
  SELECT string_agg(quote_ident(a.attname), ', ' ORDER BY a.attnum)
  INTO v_non_canonical_cols
  FROM pg_attribute a
  WHERE a.attrelid = 'public.profiles'::regclass
    AND a.attnum > 0
    AND NOT a.attisdropped
    AND a.attname <> 'canonical_layer_a_json';

  IF v_non_canonical_cols IS NOT NULL THEN
    EXECUTE format('GRANT SELECT (%s) ON TABLE public.profiles TO authenticated', v_non_canonical_cols);
    EXECUTE format('GRANT INSERT (%s) ON TABLE public.profiles TO authenticated', v_non_canonical_cols);
    EXECUTE format('GRANT UPDATE (%s) ON TABLE public.profiles TO authenticated', v_non_canonical_cols);
  END IF;
END $$;

-- 3. Narrow BEFORE UPDATE trigger: automatically invalidate stale canonical inputs
--    whenever actual birth inputs change without an explicit replacement payload.
CREATE OR REPLACE FUNCTION public.fn_invalidate_canonical_layer_a_on_birth_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF (OLD.birth_date IS DISTINCT FROM NEW.birth_date)
     OR (OLD.birth_time IS DISTINCT FROM NEW.birth_time)
     OR (OLD.latitude IS DISTINCT FROM NEW.latitude)
     OR (OLD.longitude IS DISTINCT FROM NEW.longitude)
     OR (OLD.timezone_offset IS DISTINCT FROM NEW.timezone_offset) THEN
    IF NEW.canonical_layer_a_json IS NOT DISTINCT FROM OLD.canonical_layer_a_json THEN
      NEW.canonical_layer_a_json := NULL;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.fn_invalidate_canonical_layer_a_on_birth_change() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_profiles_invalidate_canonical_layer_a ON public.profiles;
CREATE TRIGGER trg_profiles_invalidate_canonical_layer_a
  BEFORE UPDATE OF birth_date, birth_time, latitude, longitude, timezone_offset
  ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.fn_invalidate_canonical_layer_a_on_birth_change();

-- 4. Lease-fenced & birth-revision-fenced canonical Layer A persistence RPC (service_role only).
--    Updates ONLY `canonical_layer_a_json` so neither `031` enqueue trigger nor `038`
--    `analytical_updated_at` advancement is accidentally triggered during preparation.
CREATE OR REPLACE FUNCTION public.persist_worker_canonical_layer_a(
  p_profile_id uuid,
  p_job_id uuid,
  p_worker_id text,
  p_expected_updated_at timestamptz,
  p_expected_birth_date text,
  p_expected_birth_time text,
  p_expected_latitude double precision,
  p_expected_longitude double precision,
  p_expected_timezone_offset double precision,
  p_canonical_layer_a_json jsonb
)
RETURNS TABLE (
  applied boolean,
  reason text,
  persisted_updated_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_jwt_role text;
  v_claims_raw text;
  v_lease_id uuid;
  v_prof record;
  v_expected_date date;
  v_expected_time time;
  v_existing_fp text;
  v_existing_status text;
  v_new_fp text;
  v_new_status text;
BEGIN
  -- Defense-in-depth caller role check (in addition to GRANT EXECUTE ... TO service_role).
  v_jwt_role := NULLIF(current_setting('request.jwt.claim.role', true), '');
  IF v_jwt_role IS NULL THEN
    v_claims_raw := NULLIF(current_setting('request.jwt.claims', true), '');
    IF v_claims_raw IS NOT NULL THEN
      BEGIN
        v_jwt_role := NULLIF((v_claims_raw::jsonb ->> 'role'), '');
      EXCEPTION WHEN others THEN
        v_jwt_role := NULL;
      END;
    END IF;
  END IF;

  IF v_jwt_role IS NOT NULL AND v_jwt_role <> 'service_role' THEN
    RAISE EXCEPTION 'permission denied for function persist_worker_canonical_layer_a'
      USING ERRCODE = '42501';
  END IF;

  IF p_profile_id IS NULL OR p_job_id IS NULL OR p_worker_id IS NULL OR btrim(p_worker_id) = '' THEN
    RAISE EXCEPTION 'p_profile_id, p_job_id, and non-empty p_worker_id are required'
      USING ERRCODE = '22023';
  END IF;

  IF p_canonical_layer_a_json IS NULL OR jsonb_typeof(p_canonical_layer_a_json) <> 'object' THEN
    RAISE EXCEPTION 'p_canonical_layer_a_json must be a non-null JSON object'
      USING ERRCODE = '22023';
  END IF;

  -- Verify caller still holds an active processing lease on this preparation job
  SELECT q.id
  INTO v_lease_id
  FROM public.profile_preparation_queue q
  WHERE q.id = p_job_id
    AND q.profile_id = p_profile_id
    AND q.status = 'processing'
    AND q.locked_by = btrim(p_worker_id)
  FOR SHARE;

  IF NOT FOUND THEN
    RETURN QUERY SELECT false, 'lease_lost'::text, NULL::timestamptz;
    RETURN;
  END IF;

  -- Lock profile row and verify optimistic concurrency (`updated_at`) + exact birth inputs
  SELECT
    p.updated_at,
    p.birth_date,
    p.birth_time,
    p.latitude,
    p.longitude,
    p.timezone_offset,
    p.canonical_layer_a_json
  INTO v_prof
  FROM public.profiles p
  WHERE p.id = p_profile_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN QUERY SELECT false, 'profile_not_found'::text, NULL::timestamptz;
    RETURN;
  END IF;

  v_expected_date := NULLIF(btrim(p_expected_birth_date), '')::date;
  v_expected_time := NULLIF(btrim(p_expected_birth_time), '')::time;

  IF v_prof.updated_at IS DISTINCT FROM p_expected_updated_at
     OR v_prof.birth_date IS DISTINCT FROM v_expected_date
     OR v_prof.birth_time IS DISTINCT FROM v_expected_time
     OR v_prof.latitude IS DISTINCT FROM p_expected_latitude
     OR v_prof.longitude IS DISTINCT FROM p_expected_longitude
     OR v_prof.timezone_offset IS DISTINCT FROM p_expected_timezone_offset THEN
    RETURN QUERY SELECT false, 'stale_profile'::text, v_prof.updated_at;
    RETURN;
  END IF;

  -- Monotonic safeguard: never overwrite a complete canonical record for the same
  -- inputFingerprint with a partial or failed payload.
  v_existing_fp := NULLIF(v_prof.canonical_layer_a_json ->> 'inputFingerprint', '');
  v_existing_status := NULLIF(v_prof.canonical_layer_a_json ->> 'acquisitionStatus', '');
  v_new_fp := NULLIF(p_canonical_layer_a_json ->> 'inputFingerprint', '');
  v_new_status := NULLIF(p_canonical_layer_a_json ->> 'acquisitionStatus', '');

  IF v_existing_fp IS NOT NULL
     AND v_existing_fp = v_new_fp
     AND v_existing_status = 'complete'
     AND COALESCE(v_new_status, '') <> 'complete' THEN
    RETURN QUERY SELECT true, 'already_complete'::text, v_prof.updated_at;
    RETURN;
  END IF;

  -- Narrow column-only update: leaves updated_at and analytical_updated_at untouched,
  -- does NOT fire 031 tr_enqueue_profile_preparation, and preserves worker staleness parity.
  UPDATE public.profiles p
  SET canonical_layer_a_json = p_canonical_layer_a_json
  WHERE p.id = p_profile_id;

  RETURN QUERY SELECT true, 'applied'::text, v_prof.updated_at;
END;
$$;

REVOKE ALL ON FUNCTION public.persist_worker_canonical_layer_a(
  uuid, uuid, text, timestamptz, text, text, double precision, double precision, double precision, jsonb
) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.persist_worker_canonical_layer_a(
  uuid, uuid, text, timestamptz, text, text, double precision, double precision, double precision, jsonb
) TO service_role;
