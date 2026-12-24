-- =============================================================================
-- Migration 030: Persistent Autonomous Preparation Queue & Atomic Job Claiming
-- Safe, idempotent migration (run in Supabase SQL Editor)
-- =============================================================================

-- 1. Create profile_preparation_queue table
CREATE TABLE IF NOT EXISTS public.profile_preparation_queue (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  profile_updated_at timestamptz NOT NULL,
  engine_bundle_version text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
  attempts integer NOT NULL DEFAULT 0,
  max_attempts integer NOT NULL DEFAULT 5,
  error_message text,
  locked_at timestamptz,
  locked_by text,
  next_retry_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_profile_preparation_queue_key
    UNIQUE (profile_id, engine_bundle_version)
);

CREATE INDEX IF NOT EXISTS idx_profile_preparation_queue_poll
  ON public.profile_preparation_queue (status, next_retry_at, created_at ASC);

CREATE INDEX IF NOT EXISTS idx_profile_preparation_queue_profile
  ON public.profile_preparation_queue (profile_id, updated_at DESC);

ALTER TABLE public.profile_preparation_queue ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'profile_preparation_queue'
      AND policyname = 'Users can view own preparation queue jobs'
  ) THEN
    CREATE POLICY "Users can view own preparation queue jobs"
      ON public.profile_preparation_queue
      FOR SELECT
      TO authenticated
      USING (auth.uid() = user_id);
  END IF;
END $$;

-- 2. Atomic job claiming RPC using FOR UPDATE SKIP LOCKED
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
  v_job record;
BEGIN
  SELECT q.id, q.profile_id, q.user_id, q.profile_updated_at, q.engine_bundle_version, q.attempts
  INTO v_job
  FROM public.profile_preparation_queue q
  WHERE q.engine_bundle_version = p_bundle_version
    AND (
      q.status = 'pending'
      OR (q.status = 'processing' AND q.locked_at < now() - (p_lease_duration_sec || ' seconds')::interval)
      OR (q.status = 'failed' AND q.attempts < q.max_attempts AND q.next_retry_at <= now())
    )
  ORDER BY q.next_retry_at ASC, q.created_at ASC
  LIMIT 1
  FOR UPDATE SKIP LOCKED;

  IF FOUND THEN
    UPDATE public.profile_preparation_queue
    SET status = 'processing',
        locked_at = now(),
        locked_by = p_worker_id,
        attempts = attempts + 1,
        updated_at = now()
    WHERE id = v_job.id;

    RETURN QUERY
    SELECT v_job.id, v_job.profile_id, v_job.user_id, v_job.profile_updated_at, v_job.engine_bundle_version, v_job.attempts;
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.claim_next_preparation_job(text, text, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.claim_next_preparation_job(text, text, integer) TO authenticated, service_role;

-- 3. Auto-enqueue trigger function when profile is inserted or chart_json/updated_at changes
CREATE OR REPLACE FUNCTION public.fn_enqueue_profile_preparation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF (TG_OP = 'INSERT') OR (OLD.updated_at IS DISTINCT FROM NEW.updated_at) OR (OLD.chart_json IS DISTINCT FROM NEW.chart_json) THEN
    INSERT INTO public.profile_preparation_queue (
      profile_id,
      user_id,
      profile_updated_at,
      engine_bundle_version,
      status,
      attempts,
      next_retry_at,
      updated_at
    )
    VALUES (
      NEW.id,
      NEW.user_id,
      COALESCE(NEW.updated_at, now()),
      'chart_intelligence.dev08b.1.1',
      'pending',
      0,
      now(),
      now()
    )
    ON CONFLICT (profile_id, engine_bundle_version)
    DO UPDATE SET
      profile_updated_at = EXCLUDED.profile_updated_at,
      status = 'pending',
      attempts = 0,
      error_message = NULL,
      next_retry_at = now(),
      updated_at = now();
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS tr_enqueue_profile_preparation ON public.profiles;
CREATE TRIGGER tr_enqueue_profile_preparation
  AFTER INSERT OR UPDATE OF chart_json, updated_at, birth_date, birth_time, latitude, longitude
  ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.fn_enqueue_profile_preparation();
