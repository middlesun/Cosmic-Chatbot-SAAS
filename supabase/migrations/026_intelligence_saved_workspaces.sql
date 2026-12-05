-- =============================================================================
-- Migration 026: Chart Intelligence Account-Level Saved Custom Workspaces
-- Profile-independent multi-panel layout configurations (hard cap: 20 per user)
-- Safe, idempotent migration (run in Supabase SQL Editor)
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.intelligence_saved_workspaces (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(trim(name)) BETWEEN 1 AND 80),
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 300),
  layout_version integer NOT NULL DEFAULT 1 CHECK (layout_version >= 1 AND layout_version <= 100),
  config_json jsonb NOT NULL CHECK (jsonb_typeof(config_json) = 'object'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_intelligence_saved_workspaces_user_updated
  ON public.intelligence_saved_workspaces (user_id, updated_at DESC);

ALTER TABLE public.intelligence_saved_workspaces ENABLE ROW LEVEL SECURITY;

-- Owner-only RLS policies (SELECT / INSERT / UPDATE / DELETE)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'intelligence_saved_workspaces'
      AND policyname = 'Users can read own intelligence saved workspaces'
  ) THEN
    CREATE POLICY "Users can read own intelligence saved workspaces"
      ON public.intelligence_saved_workspaces
      FOR SELECT
      TO authenticated
      USING (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'intelligence_saved_workspaces'
      AND policyname = 'Users can insert own intelligence saved workspaces'
  ) THEN
    CREATE POLICY "Users can insert own intelligence saved workspaces"
      ON public.intelligence_saved_workspaces
      FOR INSERT
      TO authenticated
      WITH CHECK (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'intelligence_saved_workspaces'
      AND policyname = 'Users can update own intelligence saved workspaces'
  ) THEN
    CREATE POLICY "Users can update own intelligence saved workspaces"
      ON public.intelligence_saved_workspaces
      FOR UPDATE
      TO authenticated
      USING (auth.uid() = user_id)
      WITH CHECK (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'intelligence_saved_workspaces'
      AND policyname = 'Users can delete own intelligence saved workspaces'
  ) THEN
    CREATE POLICY "Users can delete own intelligence saved workspaces"
      ON public.intelligence_saved_workspaces
      FOR DELETE
      TO authenticated
      USING (auth.uid() = user_id);
  END IF;
END $$;

-- Atomic per-user 20-workspace hard cap trigger (prevents concurrent insert races)
CREATE OR REPLACE FUNCTION public.enforce_intelligence_saved_workspaces_limit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_existing_count integer;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('intelligence_saved_workspaces:' || NEW.user_id::text));

  SELECT count(*)::integer
    INTO v_existing_count
    FROM public.intelligence_saved_workspaces
   WHERE user_id = NEW.user_id;

  IF v_existing_count >= 20 THEN
    RAISE EXCEPTION 'Maximum of 20 custom saved workspaces per account reached.'
      USING ERRCODE = 'P0001';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_intelligence_saved_workspaces_limit
  ON public.intelligence_saved_workspaces;

CREATE TRIGGER trg_intelligence_saved_workspaces_limit
  BEFORE INSERT ON public.intelligence_saved_workspaces
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_intelligence_saved_workspaces_limit();

-- Keep updated_at current on row mutations
CREATE OR REPLACE FUNCTION public.touch_intelligence_saved_workspaces_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_intelligence_saved_workspaces_updated_at
  ON public.intelligence_saved_workspaces;

CREATE TRIGGER trg_intelligence_saved_workspaces_updated_at
  BEFORE UPDATE ON public.intelligence_saved_workspaces
  FOR EACH ROW
  EXECUTE FUNCTION public.touch_intelligence_saved_workspaces_updated_at();
