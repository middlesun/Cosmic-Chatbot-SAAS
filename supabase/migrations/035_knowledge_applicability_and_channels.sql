-- =============================================================================
-- Migration 035: Video-Level Applicability Predicates, Content Channels &
-- Targeted Retrieval Indexes
--
-- Extends public.knowledge_videos (preserving 032–034 untouched) with:
--   - applicability_json: fail-closed structured chart-match predicate
--   - content_channel: separates personal_chart, transit_evergreen,
--     transit_forecast, cosmic_library, and foundational primers
--   - transit_meta_json: structured metadata for transit scopes/years/signs
-- And adds targeted indexes so runtime discovery never requires full scans.
--
-- Idempotent & safe to re-run in Supabase Dashboard -> SQL Editor.
-- =============================================================================

ALTER TABLE public.knowledge_videos
  ADD COLUMN IF NOT EXISTS applicability_json jsonb NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE public.knowledge_videos
  ADD COLUMN IF NOT EXISTS content_channel text NOT NULL DEFAULT 'personal_chart';

ALTER TABLE public.knowledge_videos
  ADD COLUMN IF NOT EXISTS transit_meta_json jsonb NOT NULL DEFAULT '{}'::jsonb;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'chk_knowledge_videos_content_channel'
  ) THEN
    ALTER TABLE public.knowledge_videos
      ADD CONSTRAINT chk_knowledge_videos_content_channel
      CHECK (
        content_channel IN (
          'personal_chart',
          'transit_evergreen',
          'transit_forecast',
          'cosmic_library',
          'foundational'
        )
      );
  END IF;
END $$;

-- Targeted indexes for fast chart-first retrieval (avoid full-table scans)
CREATE INDEX IF NOT EXISTS idx_knowledge_videos_eligible_channel
  ON public.knowledge_videos (publication_status, content_channel, is_short);

CREATE INDEX IF NOT EXISTS idx_knowledge_videos_applicability_gin
  ON public.knowledge_videos USING GIN (applicability_json);

CREATE INDEX IF NOT EXISTS idx_knowledge_video_libraries_library_video
  ON public.knowledge_video_libraries (library_id, video_id);

CREATE INDEX IF NOT EXISTS idx_knowledge_libraries_slug_active
  ON public.knowledge_libraries (slug, is_active);

-- Preserve 034 compatibility gracefully if run immediately after 034
COMMENT ON COLUMN public.knowledge_videos.applicability_json IS
  'Fail-closed deterministic video-level applicability predicate evaluated before surfacing videos to personal charts.';

COMMENT ON COLUMN public.knowledge_videos.content_channel IS
  'Channel classification isolating personal_chart, transit_evergreen, transit_forecast, cosmic_library, and foundational primers.';
