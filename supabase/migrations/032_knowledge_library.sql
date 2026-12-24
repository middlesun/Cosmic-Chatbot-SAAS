-- =============================================================================
-- Migration 032: CosmicCouncil Master Knowledge Library & YouTube Engine
--
-- Establishes the shared, chart-independent astrological library taxonomy,
-- canonical single-record YouTube video metadata registry (strictly separated
-- from CosmicCouncil editorial curation), source tracking, resumable import
-- jobs, and YouTube API quota/error telemetry logs.
--
-- Security & Egress Design:
--   - RLS enabled on all tables; write access restricted to service_role.
--   - Draft/Admin/API tables have zero public or authenticated access policies.
--   - Idempotent & safe to re-run in Supabase Dashboard -> SQL Editor.
-- =============================================================================

-- 1. Canonical Master Astrological Libraries
CREATE TABLE IF NOT EXISTS public.knowledge_libraries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  subtitle text NOT NULL DEFAULT '',
  category text NOT NULL CHECK (
    category IN (
      'foundations',
      'planet_house',
      'planet_sign',
      'sign_house',
      'ascendant_lord',
      'house_lordship',
      'ascendant_conditional',
      'nakshatra',
      'nakshatra_pada',
      'planet_nakshatra',
      'planetary_condition',
      'planetary_relationship',
      'yoga_dosha',
      'divisional',
      'dasha_timing',
      'transit_principles',
      'specialised_method',
      'western_foundation',
      'western_placement',
      'western_aspect_condition',
      'custom'
    )
  ),
  tradition text NOT NULL DEFAULT 'vedic' CHECK (
    tradition IN ('vedic', 'western', 'shared')
  ),
  life_areas text[] NOT NULL DEFAULT '{}'::text[],
  match_spec_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  aliases text[] NOT NULL DEFAULT '{}'::text[],
  search_keywords text[] NOT NULL DEFAULT '{}'::text[],
  parent_slug text,
  sort_order integer NOT NULL DEFAULT 1000,
  is_system_generated boolean NOT NULL DEFAULT true,
  is_active boolean NOT NULL DEFAULT true,
  editorial_notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_knowledge_libraries_cat_trad
  ON public.knowledge_libraries (category, tradition, is_active, sort_order);

CREATE INDEX IF NOT EXISTS idx_knowledge_libraries_parent_slug
  ON public.knowledge_libraries (parent_slug)
  WHERE parent_slug IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_knowledge_libraries_life_areas_gin
  ON public.knowledge_libraries USING GIN (life_areas);

CREATE INDEX IF NOT EXISTS idx_knowledge_libraries_aliases_gin
  ON public.knowledge_libraries USING GIN (aliases);

-- 2. Trusted YouTube Sources (Channels, Playlists, Single Videos)
CREATE TABLE IF NOT EXISTS public.knowledge_sources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_type text NOT NULL CHECK (source_type IN ('channel', 'playlist', 'single_video')),
  youtube_source_id text NOT NULL UNIQUE,
  normalized_url text NOT NULL,
  title text NOT NULL DEFAULT '',
  channel_id text,
  channel_title text,
  default_tradition text NOT NULL DEFAULT 'vedic' CHECK (
    default_tradition IN ('vedic', 'western', 'shared')
  ),
  default_library_slug text REFERENCES public.knowledge_libraries(slug) ON DELETE SET NULL,
  editorial_notes text NOT NULL DEFAULT '',
  is_enabled boolean NOT NULL DEFAULT true,
  last_imported_at timestamptz,
  stats_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_knowledge_sources_type_enabled
  ON public.knowledge_sources (source_type, is_enabled, updated_at DESC);

-- 3. Central Video Registry (Exactly One Canonical Row Per youtube_video_id)
CREATE TABLE IF NOT EXISTS public.knowledge_videos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  youtube_video_id text NOT NULL UNIQUE,

  -- YouTube API-sourced metadata (refreshable without overwriting editorial fields)
  title text NOT NULL DEFAULT '',
  thumbnail_url text NOT NULL DEFAULT '',
  duration_sec integer,
  channel_id text,
  channel_title text,
  published_at timestamptz,
  embeddable boolean NOT NULL DEFAULT true,
  yt_availability text NOT NULL DEFAULT 'ok' CHECK (
    yt_availability IN ('ok', 'unavailable', 'private', 'deleted')
  ),
  yt_metadata_fetched_at timestamptz,
  description_excerpt text NOT NULL DEFAULT '',
  tags_excerpt text[] NOT NULL DEFAULT '{}'::text[],

  -- CosmicCouncil independent editorial & classification metadata
  language text NOT NULL DEFAULT 'en',
  is_short boolean NOT NULL DEFAULT false,
  is_horoscope_or_ephemeral boolean NOT NULL DEFAULT false,
  publication_status text NOT NULL DEFAULT 'imported' CHECK (
    publication_status IN ('imported', 'classified', 'needs_review', 'approved', 'excluded', 'unavailable')
  ),
  classification_status text NOT NULL DEFAULT 'unmatched' CHECK (
    classification_status IN ('clear', 'ambiguous', 'multi_subject', 'unmatched', 'playlist_conflict')
  ),
  classification_evidence_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  editorial_notes text NOT NULL DEFAULT '',
  editorial_manual_lock boolean NOT NULL DEFAULT false,

  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_knowledge_videos_pub_class_stale
  ON public.knowledge_videos (publication_status, classification_status, yt_metadata_fetched_at);

CREATE INDEX IF NOT EXISTS idx_knowledge_videos_channel_lang
  ON public.knowledge_videos (channel_id, language, is_short);

CREATE INDEX IF NOT EXISTS idx_knowledge_videos_updated_at
  ON public.knowledge_videos (updated_at DESC);

-- 4. Source <-> Video Join (Tracks Which Channels/Playlists Discovered Each Video)
CREATE TABLE IF NOT EXISTS public.knowledge_source_videos (
  source_id uuid NOT NULL REFERENCES public.knowledge_sources(id) ON DELETE CASCADE,
  video_id uuid NOT NULL REFERENCES public.knowledge_videos(id) ON DELETE CASCADE,
  position_in_source integer NOT NULL DEFAULT 0,
  discovered_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (source_id, video_id)
);

CREATE INDEX IF NOT EXISTS idx_knowledge_source_videos_video_id
  ON public.knowledge_source_videos (video_id);

-- 5. Video <-> Library Join (Many-to-Many Teaching Associations & Ranking)
CREATE TABLE IF NOT EXISTS public.knowledge_video_libraries (
  video_id uuid NOT NULL REFERENCES public.knowledge_videos(id) ON DELETE CASCADE,
  library_id uuid NOT NULL REFERENCES public.knowledge_libraries(id) ON DELETE CASCADE,
  teaching_scope text NOT NULL DEFAULT 'direct' CHECK (
    teaching_scope IN ('direct', 'specialized_conditional', 'comprehensive_multi')
  ),
  condition_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  assignment_source text NOT NULL DEFAULT 'deterministic' CHECK (
    assignment_source IN ('deterministic', 'playlist', 'manual', 'bulk_import')
  ),
  is_locked_by_editor boolean NOT NULL DEFAULT false,
  editorial_rank integer NOT NULL DEFAULT 100,
  is_recommended_start boolean NOT NULL DEFAULT false,
  timestamps_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  editorial_note text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (video_id, library_id)
);

CREATE INDEX IF NOT EXISTS idx_knowledge_video_libraries_library_rank
  ON public.knowledge_video_libraries (library_id, editorial_rank ASC, is_recommended_start DESC);

-- 6. Resumable Bounded Import Jobs
CREATE TABLE IF NOT EXISTS public.knowledge_import_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_id uuid REFERENCES public.knowledge_sources(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (
    status IN ('pending', 'running', 'paused', 'completed', 'failed')
  ),
  input_urls_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  cursor_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  counters_json jsonb NOT NULL DEFAULT '{"discovered":0,"retrieved":0,"newlyAdded":0,"existingRecognised":0,"classified":0,"needsReview":0,"unavailable":0,"excludedShortsOrHoroscopes":0,"errors":0}'::jsonb,
  last_error_code text,
  last_error_message text,
  created_by uuid REFERENCES public.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_knowledge_import_jobs_status_updated
  ON public.knowledge_import_jobs (status, updated_at DESC);

-- 7. YouTube Data API Activity, Quota & Error Telemetry Logs
CREATE TABLE IF NOT EXISTS public.knowledge_api_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  operation text NOT NULL,
  quota_units_estimated integer NOT NULL DEFAULT 0,
  status_code integer,
  error_category text CHECK (
    error_category IS NULL OR error_category IN (
      'invalid_credentials',
      'quota_exceeded',
      'unavailable_or_private',
      'forbidden_or_disabled',
      'network_or_upstream',
      'invalid_source_url'
    )
  ),
  error_message text,
  context_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_knowledge_api_logs_created_at
  ON public.knowledge_api_logs (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_knowledge_api_logs_error_cat
  ON public.knowledge_api_logs (error_category, created_at DESC)
  WHERE error_category IS NOT NULL;

-- =============================================================================
-- Row Level Security & Privilege Hardening
-- =============================================================================
ALTER TABLE public.knowledge_libraries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.knowledge_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.knowledge_videos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.knowledge_source_videos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.knowledge_video_libraries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.knowledge_import_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.knowledge_api_logs ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.knowledge_libraries FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.knowledge_sources FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.knowledge_videos FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.knowledge_source_videos FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.knowledge_video_libraries FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.knowledge_import_jobs FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.knowledge_api_logs FROM PUBLIC, anon, authenticated;

GRANT ALL ON TABLE public.knowledge_libraries TO service_role;
GRANT ALL ON TABLE public.knowledge_sources TO service_role;
GRANT ALL ON TABLE public.knowledge_videos TO service_role;
GRANT ALL ON TABLE public.knowledge_source_videos TO service_role;
GRANT ALL ON TABLE public.knowledge_video_libraries TO service_role;
GRANT ALL ON TABLE public.knowledge_import_jobs TO service_role;
GRANT ALL ON TABLE public.knowledge_api_logs TO service_role;
