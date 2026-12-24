-- =============================================================================
-- Migration 037: Preparation Queue Targeted Claim & Bounded Catch-Up Recovery
--                (Checkpoint I2-2)
--
-- Forward-only additive migration building on Migrations 030 and 031:
--   - `claim_preparation_job_by_profile`: Service-role-only targeted job claim
--     for Cloudflare Queue wake-up signals (FOR UPDATE SKIP LOCKED, lease
--     reconciliation, next_retry_at backoff check, post-increment attempts).
--   - `enqueue_missing_profile_preparations`: Service-role-only idempotent
--     catch-up enqueue for historical/missed activated profiles with valid
--     `chart_json` lacking a fresh snapshot or active/retrying queue entry.
--
-- Safe, idempotent migration (do NOT apply without explicit founder approval).
-- =============================================================================

CREATE INDEX IF NOT EXISTS idx_profile_preparation_queue_bundle_status
  ON public.profile_preparation_queue (engine_bundle_version, status, next_retry_at, created_at ASC);

-- 1. Targeted atomic job claim for Queue wake-up signals (service_role only)
CREATE OR REPLACE FUNCTION public.claim_preparation_job_by_profile(
  p_worker_id text,
  p_profile_id uuid,
  p_bundle_version text,
  p_lease_duration_sec integer DEFAULT 300
)
RETURNS TABLE (
  job_id uuid,
  profile_id uuid,
  user_id uuid,
  profile_updated_at timestamptz,
  engine_bundle_version text,
  attempts integer,
  max_attempts integer
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_jwt_role text;
  v_claims_raw text;
  v_lease_sec integer;
  v_bundle_version text;
  v_worker_id text;
  v_job_id uuid;
  v_claimed record;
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
    RAISE EXCEPTION 'permission denied for function claim_preparation_job_by_profile'
      USING ERRCODE = '42501';
  END IF;

  IF p_worker_id IS NULL OR btrim(p_worker_id) = '' THEN
    RAISE EXCEPTION 'p_worker_id must be a non-empty string'
      USING ERRCODE = '22023';
  END IF;

  IF p_profile_id IS NULL THEN
    RAISE EXCEPTION 'p_profile_id must not be null'
      USING ERRCODE = '22023';
  END IF;

  IF p_bundle_version IS NULL OR btrim(p_bundle_version) = '' THEN
    RAISE EXCEPTION 'p_bundle_version must be a non-empty string'
      USING ERRCODE = '22023';
  END IF;

  v_worker_id := btrim(p_worker_id);
  v_bundle_version := btrim(p_bundle_version);
  v_lease_sec := GREATEST(30, COALESCE(p_lease_duration_sec, 300));

  -- Reconcile any expired processing lease on this profile that already exhausted max_attempts
  UPDATE public.profile_preparation_queue q
  SET status = 'failed',
      error_message = COALESCE(NULLIF(q.error_message, ''), 'Lease expired after reaching max_attempts'),
      locked_at = NULL,
      locked_by = NULL,
      updated_at = now()
  WHERE q.profile_id = p_profile_id
    AND q.engine_bundle_version = v_bundle_version
    AND q.status = 'processing'
    AND q.locked_at IS NOT NULL
    AND q.locked_at < now() - make_interval(secs => v_lease_sec)
    AND q.attempts >= q.max_attempts;

  -- Claim matching eligible job atomically with FOR UPDATE SKIP LOCKED
  SELECT q.id
  INTO v_job_id
  FROM public.profile_preparation_queue q
  WHERE q.profile_id = p_profile_id
    AND q.engine_bundle_version = v_bundle_version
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
  LIMIT 1
  FOR UPDATE SKIP LOCKED;

  IF FOUND THEN
    UPDATE public.profile_preparation_queue q
    SET status = 'processing',
        locked_at = now(),
        locked_by = v_worker_id,
        attempts = q.attempts + 1,
        updated_at = now()
    WHERE q.id = v_job_id
    RETURNING
      q.id,
      q.profile_id,
      q.user_id,
      q.profile_updated_at,
      q.engine_bundle_version,
      q.attempts,
      q.max_attempts
    INTO v_claimed;

    RETURN QUERY
    SELECT
      v_claimed.id,
      v_claimed.profile_id,
      v_claimed.user_id,
      v_claimed.profile_updated_at,
      v_claimed.engine_bundle_version,
      v_claimed.attempts,
      v_claimed.max_attempts;
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.claim_preparation_job_by_profile(text, uuid, text, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_preparation_job_by_profile(text, uuid, text, integer) TO service_role;

-- 2. Bounded idempotent catch-up enqueue for historical / missed activated profiles (service_role only)
CREATE OR REPLACE FUNCTION public.enqueue_missing_profile_preparations(
  p_bundle_version text,
  p_limit integer DEFAULT 20
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_jwt_role text;
  v_claims_raw text;
  v_bundle_version text;
  v_limit integer;
  v_enqueued_count integer := 0;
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
    RAISE EXCEPTION 'permission denied for function enqueue_missing_profile_preparations'
      USING ERRCODE = '42501';
  END IF;

  IF p_bundle_version IS NULL OR btrim(p_bundle_version) = '' THEN
    RAISE EXCEPTION 'p_bundle_version must be a non-empty string'
      USING ERRCODE = '22023';
  END IF;

  v_bundle_version := btrim(p_bundle_version);
  v_limit := LEAST(100, GREATEST(1, COALESCE(p_limit, 20)));

  WITH candidates AS (
    SELECT
      p.id AS profile_id,
      p.user_id,
      COALESCE(p.updated_at, p.created_at, now()) AS profile_updated_at
    FROM public.profiles p
    WHERE p.is_activated IS TRUE
      AND p.chart_json IS NOT NULL
      AND NOT EXISTS (
        SELECT 1
        FROM public.profile_analytical_snapshots s
        WHERE s.profile_id = p.id
          AND s.engine_bundle_version = v_bundle_version
          AND (
            CASE
              WHEN NULLIF(s.dataset_provenance_json ->> 'profileUpdatedAt', '') ~ '^\d{4}-\d{2}-\d{2}[T ]'
              THEN (s.dataset_provenance_json ->> 'profileUpdatedAt')::timestamptz
              ELSE NULL
            END
          ) IS NOT DISTINCT FROM COALESCE(p.updated_at, p.created_at, now())
      )
      AND NOT EXISTS (
        SELECT 1
        FROM public.profile_preparation_queue q
        WHERE q.profile_id = p.id
          AND q.engine_bundle_version = v_bundle_version
          AND q.status IN ('pending', 'processing', 'failed')
      )
    ORDER BY p.updated_at DESC NULLS LAST, p.created_at DESC NULLS LAST
    LIMIT v_limit
  ),
  upserted AS (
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
    SELECT
      c.profile_id,
      c.user_id,
      c.profile_updated_at,
      v_bundle_version,
      'pending',
      0,
      NULL,
      NULL,
      NULL,
      now(),
      now()
    FROM candidates c
    ON CONFLICT (profile_id, engine_bundle_version)
    DO UPDATE SET
      profile_updated_at = EXCLUDED.profile_updated_at,
      status = 'pending',
      attempts = 0,
      locked_at = NULL,
      locked_by = NULL,
      error_message = NULL,
      next_retry_at = now(),
      updated_at = now()
    WHERE public.profile_preparation_queue.status = 'completed'
    RETURNING 1
  )
  SELECT count(*)::integer INTO v_enqueued_count FROM upserted;

  RETURN COALESCE(v_enqueued_count, 0);
END;
$$;

REVOKE ALL ON FUNCTION public.enqueue_missing_profile_preparations(text, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.enqueue_missing_profile_preparations(text, integer) TO service_role;
