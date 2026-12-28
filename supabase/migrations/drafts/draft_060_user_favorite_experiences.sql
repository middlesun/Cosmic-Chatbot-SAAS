-- DRAFT MIGRATION (DO NOT APPLY LIVE WITHOUT FOUNDER APPROVAL)
-- Workstream 02: Durable account-level catalogue Favourites (Chat identities & Apps).
-- Strictly separate from saved conversations (conversations.is_bookmarked),
-- starred messages (messages.is_starred), saved reports (user_favorite_reports),
-- and starred profiles (profiles.is_starred).

CREATE TABLE IF NOT EXISTS public.user_favorite_experiences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  experience_type text NOT NULL CHECK (experience_type IN ('chat', 'app')),
  experience_key text NOT NULL CHECK (char_length(trim(experience_key)) > 0 AND char_length(experience_key) <= 120),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT user_favorite_experiences_unique UNIQUE (user_id, experience_type, experience_key)
);

CREATE INDEX IF NOT EXISTS idx_user_favorite_experiences_user_created
  ON public.user_favorite_experiences (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_user_favorite_experiences_user_type
  ON public.user_favorite_experiences (user_id, experience_type);

ALTER TABLE public.user_favorite_experiences ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'user_favorite_experiences'
      AND policyname = 'user_favorite_experiences_select_own'
  ) THEN
    CREATE POLICY user_favorite_experiences_select_own
      ON public.user_favorite_experiences
      FOR SELECT
      USING (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'user_favorite_experiences'
      AND policyname = 'user_favorite_experiences_insert_own'
  ) THEN
    CREATE POLICY user_favorite_experiences_insert_own
      ON public.user_favorite_experiences
      FOR INSERT
      WITH CHECK (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
      WHERE schemaname = 'public'
      AND tablename = 'user_favorite_experiences'
      AND policyname = 'user_favorite_experiences_delete_own'
  ) THEN
    CREATE POLICY user_favorite_experiences_delete_own
      ON public.user_favorite_experiences
      FOR DELETE
      USING (auth.uid() = user_id);
  END IF;
END $$;

-- Safe, idempotent backfill from legacy user_favorite_apps if present
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_name = 'user_favorite_apps'
  ) THEN
    INSERT INTO public.user_favorite_experiences (user_id, experience_type, experience_key, created_at)
    SELECT
      ufa.user_id,
      'app',
      trim(ufa.app_slug),
      COALESCE(ufa.created_at, now())
    FROM public.user_favorite_apps ufa
    WHERE ufa.app_slug IS NOT NULL
      AND char_length(trim(ufa.app_slug)) > 0
      AND char_length(ufa.app_slug) <= 120
    ON CONFLICT (user_id, experience_type, experience_key) DO NOTHING;
  END IF;
END $$;
