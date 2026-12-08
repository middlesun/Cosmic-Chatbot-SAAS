-- =============================================================================
-- Migration 031: Preparation Queue Security, Retry Backoff, Lease Recovery,
--                Version-Aware Trigger Scope & Atomic Worker Profile Repair
--
-- Forward-compatible corrective migration for Migration 030 (leaves 030 untouched).
-- Addresses:
--   - OPS-005: Restrict claim_next_preparation_job() & privileged queue writes to service_role
--   - OPS-006: Enforce next_retry_at backoff on pending jobs, fix off-by-one attempts return,
--              and transition expired max-attempt processing leases to terminal 'failed'
--   - OPS-007: Dynamic active bundle version config, chart/birth-only trigger scope (skipping
--              metadata-only edits & NULL chart_json inserts), stale-lease invalidation on edit,
--              and transaction-local trigger suppression for atomic worker chart/dossier repairs
--
-- Safe, idempotent migration (run in Supabase SQL Editor after Migration 030)
-- =============================================================================

-- 1. Tighten direct table privileges on profile_preparation_queue (defense-in-depth alongside RLS)
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE public.profile_preparation_queue FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.profile_preparation_queue TO authenticated;
GRANT ALL ON TABLE public.profile_preparation_queue TO service_role;

-- 2. Service-role-only active bundle version registry (eliminates hardcoded trigger version drift)
CREATE TABLE IF NOT EXISTS public.preparation_engine_config (
  config_key text PRIMARY KEY,
  active_bundle_version text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.preparation_engine_config ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.preparation_engine_config FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.preparation_engine_config TO service_role;

INSERT INTO public.preparation_engine_config (config_key, active_bundle_version, updated_at)
VALUES ('default', 'chart_intelligence.dev08b.1.1', now())
ON CONFLICT (config_key) DO NOTHING;

-- 3. Hardened atomic job claiming RPC (service_role only, parameterized interval, backoff, post-increment attempts)
CREATE OR REPLACE FUNCTION public.claim_next_preparation_job(
  p_worker_id text,
  p_bundle_version text,
  p_lease_duration_sec integer DEFAULT 300
)
RETURNS TABLE (
  job_id uuid,
  profile_id uuid,
  user_id uuid,
  profile_updated_at timestamptz,
  engine_bundle_version text,
  attempts integer
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_jwt_role text;
  v_claims_raw text;
  v_lease_sec integer;
  v_job_id uuid;
  v_claimed record;
BEGIN
  -- Defense-in-depth caller role check (in addition to GRANT EXECUTE ... TO service_role).
  -- Direct SQL sessions (postgres / supabase_admin) have empty JWT role claims and are permitted.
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
    RAISE EXCEPTION 'permission denied for function claim_next_preparation_job'
      USING ERRCODE = '42501';
  END IF;

  IF p_worker_id IS NULL OR btrim(p_worker_id) = '' THEN
    RAISE EXCEPTION 'p_worker_id must be a non-empty string'
      USING ERRCODE = '22023';
  END IF;

  IF p_bundle_version IS NULL OR btrim(p_bundle_version) = '' THEN
    RAISE EXCEPTION 'p_bundle_version must be a non-empty string'
      USING ERRCODE = '22023';
  END IF;

  v_lease_sec := GREATEST(30, COALESCE(p_lease_duration_sec, 300));

  -- Reconcile expired processing leases that already exhausted max_attempts so they terminate cleanly
  UPDATE public.profile_preparation_queue q
  SET status = 'failed',
      error_message = COALESCE(NULLIF(q.error_message, ''), 'Lease expired after reaching max_attempts'),
      locked_at = NULL,
      locked_by = NULL,
      updated_at = now()
  WHERE q.engine_bundle_version = p_bundle_version
    AND q.status = 'processing'
    AND q.locked_at IS NOT NULL
    AND q.locked_at < now() - make_interval(secs => v_lease_sec)
    AND q.attempts >= q.max_attempts;

  -- Claim next eligible job atomically with FOR UPDATE SKIP LOCKED
  SELECT q.id
  INTO v_job_id
  FROM public.profile_preparation_queue q
  WHERE q.engine_bundle_version = p_bundle_version
    AND q.attempts < q.max_attempts
    AND (
      (q.status = 'pending' AND q.next_retry_at <= now())
      OR (
        q.status = 'processing'
        AND q.locked_at IS NOT NULL
        AND q.locked_at < now() - make_interval(secs => v_lease_sec)
      )
      OR (q.status = 'failed' AND q.next_retry_at <= now())
    )
  ORDER BY q.next_retry_at ASC, q.created_at ASC
  LIMIT 1
  FOR UPDATE SKIP LOCKED;

  IF FOUND THEN
    UPDATE public.profile_preparation_queue q
    SET status = 'processing',
        locked_at = now(),
        locked_by = btrim(p_worker_id),
        attempts = q.attempts + 1,
        updated_at = now()
    WHERE q.id = v_job_id
    RETURNING
      q.id,
      q.profile_id,
      q.user_id,
      q.profile_updated_at,
      q.engine_bundle_version,
      q.attempts
    INTO v_claimed;

    RETURN QUERY
    SELECT
      v_claimed.id,
      v_claimed.profile_id,
      v_claimed.user_id,
      v_claimed.profile_updated_at,
      v_claimed.engine_bundle_version,
      v_claimed.attempts;
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.claim_next_preparation_job(text, text, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_next_preparation_job(text, text, integer) TO service_role;

-- 4. Atomic optimistic-locked profile repair RPC for preparation worker (suppresses trigger loop)
CREATE OR REPLACE FUNCTION public.apply_worker_profile_repair(
  p_profile_id uuid,
  p_expected_updated_at timestamptz,
  p_new_updated_at timestamptz,
  p_chart_json jsonb DEFAULT NULL,
  p_chart_text_context text DEFAULT NULL,
  p_dossier_json jsonb DEFAULT NULL,
  p_dossier_version integer DEFAULT NULL
)
RETURNS TABLE (
  applied boolean,
  persisted_updated_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_jwt_role text;
  v_claims_raw text;
  v_returned_updated_at timestamptz;
  v_live_updated_at timestamptz;
BEGIN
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
    RAISE EXCEPTION 'permission denied for function apply_worker_profile_repair'
      USING ERRCODE = '42501';
  END IF;

  -- Transaction-local flag prevents tr_enqueue_profile_preparation from re-queueing worker repairs
  PERFORM set_config('cosmic.skip_prep_enqueue', '1', true);

  UPDATE public.profiles p
  SET chart_json = COALESCE(p_chart_json, p.chart_json),
      chart_text_context = COALESCE(p_chart_text_context, p.chart_text_context),
      natal_truth_dossier_json = COALESCE(p_dossier_json, p.natal_truth_dossier_json),
      natal_dossier_version = COALESCE(p_dossier_version, p.natal_dossier_version),
      updated_at = COALESCE(p_new_updated_at, now())
  WHERE p.id = p_profile_id
    AND p.updated_at IS NOT DISTINCT FROM p_expected_updated_at
  RETURNING p.updated_at INTO v_returned_updated_at;

  IF FOUND THEN
    RETURN QUERY SELECT true, v_returned_updated_at;
    RETURN;
  END IF;

  SELECT p.updated_at INTO v_live_updated_at
  FROM public.profiles p
  WHERE p.id = p_profile_id;

  RETURN QUERY SELECT false, v_live_updated_at;
END;
$$;

REVOKE ALL ON FUNCTION public.apply_worker_profile_repair(uuid, timestamptz, timestamptz, jsonb, text, jsonb, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.apply_worker_profile_repair(uuid, timestamptz, timestamptz, jsonb, text, jsonb, integer) TO service_role;

-- 5. Narrowed, version-aware enqueue trigger (skips metadata-only edits, NULL chart_json, and worker repairs)
CREATE OR REPLACE FUNCTION public.fn_enqueue_profile_preparation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_bundle_version text;
  v_should_enqueue boolean := false;
BEGIN
  IF COALESCE(current_setting('cosmic.skip_prep_enqueue', true), '') = '1' THEN
    RETURN NEW;
  END IF;

  -- Never enqueue uncompiled draft profiles without chart_json
  IF NEW.chart_json IS NULL THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    v_should_enqueue := true;
  ELSIF TG_OP = 'UPDATE' THEN
    v_should_enqueue :=
      (OLD.chart_json IS DISTINCT FROM NEW.chart_json)
      OR (OLD.birth_date IS DISTINCT FROM NEW.birth_date)
      OR (OLD.birth_time IS DISTINCT FROM NEW.birth_time)
      OR (OLD.latitude IS DISTINCT FROM NEW.latitude)
      OR (OLD.longitude IS DISTINCT FROM NEW.longitude)
      OR (OLD.timezone_offset IS DISTINCT FROM NEW.timezone_offset)
      OR (OLD.is_activated IS DISTINCT FROM NEW.is_activated AND COALESCE(NEW.is_activated, false) = true);
  END IF;

  IF NOT v_should_enqueue THEN
    RETURN NEW;
  END IF;

  SELECT c.active_bundle_version
  INTO v_bundle_version
  FROM public.preparation_engine_config c
  WHERE c.config_key = 'default'
  LIMIT 1;

  v_bundle_version := COALESCE(NULLIF(btrim(v_bundle_version), ''), 'chart_intelligence.dev08b.1.1');

  INSERT INTO public.profile_preparation_queue (
    profile_id,
    user_id,
    profile_updated_at,
    engine_bundle_version,
    status,
    attempts,
    locked_at,
    locked_by,
    error_message,
    next_retry_at,
    updated_at
  )
  VALUES (
    NEW.id,
    NEW.user_id,
    COALESCE(NEW.updated_at, now()),
    v_bundle_version,
    'pending',
    0,
    NULL,
    NULL,
    NULL,
    now(),
    now()
  )
  ON CONFLICT (profile_id, engine_bundle_version)
  DO UPDATE SET
    profile_updated_at = EXCLUDED.profile_updated_at,
    status = 'pending',
    attempts = 0,
    locked_at = NULL,
    locked_by = NULL,
    error_message = NULL,
    next_retry_at = now(),
    updated_at = now();

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.fn_enqueue_profile_preparation() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS tr_enqueue_profile_preparation ON public.profiles;
CREATE TRIGGER tr_enqueue_profile_preparation
  AFTER INSERT OR UPDATE OF chart_json, birth_date, birth_time, latitude, longitude, timezone_offset, is_activated
  ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.fn_enqueue_profile_preparation();
