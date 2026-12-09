-- =============================================================================
-- Migration 033: Seeker Video Library Collections & Preferred Caption Language
--
-- Keeps user Watch Later, Favourite Videos, and Recently Watched strictly
-- inside the Knowledge Video Library experience (separate from app-wide
-- user_favorite_apps / user_favorite_reports / conversations / notes).
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.knowledge_user_collections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  video_id uuid NOT NULL REFERENCES public.knowledge_videos(id) ON DELETE CASCADE,
  collection_type text NOT NULL CHECK (
    collection_type IN ('watch_later', 'favourite', 'watched')
  ),
  last_watched_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, video_id, collection_type)
);

CREATE INDEX IF NOT EXISTS idx_knowledge_user_collections_user_type_recent
  ON public.knowledge_user_collections (user_id, collection_type, created_at DESC);

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS preferred_video_language text NOT NULL DEFAULT 'en';

ALTER TABLE public.knowledge_user_collections ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own knowledge video collections"
  ON public.knowledge_user_collections;

CREATE POLICY "Users manage own knowledge video collections"
  ON public.knowledge_user_collections
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.knowledge_user_collections TO authenticated;
GRANT ALL ON TABLE public.knowledge_user_collections TO service_role;
