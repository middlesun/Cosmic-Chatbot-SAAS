-- =============================================================================
-- Migration 038: Isolate Analytical Freshness Timestamp (`analytical_updated_at`)
--                from Generic `profiles.updated_at` Mutations
--
-- Additive fix on top of Migrations 031 and 037:
--   1. Adds `public.profiles.analytical_updated_at` (backfilled from current
--      `COALESCE(updated_at, created_at, now())`).
--   2. Adds BEFORE INSERT OR UPDATE trigger that advances `analytical_updated_at`
--      ONLY when analytical inputs change (or on worker `apply_worker_profile_repair`),
--      never on metadata / `life_context_json` / memory edits even if `updated_at`
--      is bumped. Also keeps `updated_at` synced on direct SQL analytical edits so
--      worker snapshot provenance never falls behind `analytical_updated_at`.
--   3. Updates `public.enqueue_missing_profile_preparations` to compare snapshot
--      provenance (`profileUpdatedAt >= analytical_updated_at`) instead of exact
--      equality against generic `profiles.updated_at`.
--
-- Safe, idempotent migration.
-- =============================================================================

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS analytical_updated_at timestamptz;

UPDATE public.profiles
SET analytical_updated_at = COALESCE(updated_at, created_at, now())
WHERE analytical_updated_at IS NULL;

ALTER TABLE public.profiles
  ALTER COLUMN analytical_updated_at SET DEFAULT now();

CREATE OR REPLACE FUNCTION public.fn_maintain_profile_analytical_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_analytical_changed boolean := false;
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.analytical_updated_at := COALESCE(NEW.analytical_updated_at, NEW.updated_at, NEW.created_at, now());
    RETURN NEW;
  END IF;

  -- Worker atomic repair path (`031` apply_worker_profile_repair): worker immediately
  -- persists a snapshot stamped with `NEW.updated_at`.
  IF COALESCE(current_setting('cosmic.skip_prep_enqueue', true), '') = '1' THEN
    NEW.analytical_updated_at := COALESCE(NEW.updated_at, OLD.analytical_updated_at, OLD.created_at, now());
    RETURN NEW;
  END IF;

  v_analytical_changed :=
    (OLD.chart_json IS DISTINCT FROM NEW.chart_json)
    OR (OLD.birth_date IS DISTINCT FROM NEW.birth_date)
    OR (OLD.birth_time IS DISTINCT FROM NEW.birth_time)
    OR (OLD.latitude IS DISTINCT FROM NEW.latitude)
    OR (OLD.longitude IS DISTINCT FROM NEW.longitude)
    OR (OLD.timezone_offset IS DISTINCT FROM NEW.timezone_offset)
    OR (OLD.is_activated IS DISTINCT FROM NEW.is_activated AND COALESCE(NEW.is_activated, false) = true);

  IF v_analytical_changed THEN
    IF NEW.updated_at IS NOT DISTINCT FROM OLD.updated_at THEN
      NEW.updated_at := GREATEST(now(), COALESCE(OLD.updated_at, '-infinity'::timestamptz) + interval '1 millisecond');
    END IF;
    NEW.analytical_updated_at := COALESCE(
      NEW.updated_at,
      GREATEST(now(), COALESCE(OLD.analytical_updated_at, '-infinity'::timestamptz) + interval '1 millisecond')
    );
  ELSE
    -- Metadata, short_name, is_default, life_context_json, memory notes, etc.:
    -- preserve prior analytical_updated_at even if updated_at changed.
    NEW.analytical_updated_at := COALESCE(OLD.analytical_updated_at, OLD.updated_at, OLD.created_at, now());
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.fn_maintain_profile_analytical_updated_at() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_profiles_maintain_analytical_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_maintain_analytical_updated_at
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.fn_maintain_profile_analytical_updated_at();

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
      COALESCE(p.analytical_updated_at, p.updated_at, p.created_at, now()) AS profile_updated_at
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
          ) >= COALESCE(p.analytical_updated_at, p.updated_at, p.created_at, now())
      )
      AND NOT EXISTS (
        SELECT 1
        FROM public.profile_preparation_queue q
        WHERE q.profile_id = p.id
          AND q.engine_bundle_version = v_bundle_version
          AND q.status IN ('pending', 'processing', 'failed')
      )
    ORDER BY COALESCE(p.analytical_updated_at, p.updated_at, p.created_at) DESC NULLS LAST,
             p.created_at DESC NULLS LAST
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
