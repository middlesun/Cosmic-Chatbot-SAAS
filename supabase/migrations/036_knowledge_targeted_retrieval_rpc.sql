-- =============================================================================
-- Migration 036: Single-Roundtrip Targeted Knowledge Catalog RPC &
-- Composite Eligibility Index (Cloudflare Workers Free Ready)
--
-- Collapses the 3 sequential PostgREST retrieval stages in
-- `loadChartTargetedCatalog()` into a single indexed PostgreSQL RPC call
-- (`public.get_knowledge_chart_catalog`) while keeping service_role-only
-- execution privileges and strict compatibility with migrations 032–035.
--
-- Idempotent & safe to re-run in Supabase Dashboard -> SQL Editor.
-- =============================================================================

-- 1. Composite eligibility + language indexes on knowledge_videos and
-- editorial rank ordering index on knowledge_video_libraries
CREATE INDEX IF NOT EXISTS idx_knowledge_videos_pub_lang_eligible
  ON public.knowledge_videos (publication_status, language, is_short, is_horoscope_or_ephemeral);

CREATE INDEX IF NOT EXISTS idx_knowledge_videos_eligible_partial
  ON public.knowledge_videos (publication_status, language)
  WHERE embeddable = true
    AND yt_availability = 'ok'
    AND is_short = false
    AND is_horoscope_or_ephemeral = false;

CREATE INDEX IF NOT EXISTS idx_knowledge_video_libraries_lib_rank_vid
  ON public.knowledge_video_libraries (library_id, editorial_rank ASC, video_id ASC);

-- 2. Single-roundtrip chart-targeted catalog retrieval RPC
CREATE OR REPLACE FUNCTION public.get_knowledge_chart_catalog(
  p_target_slugs text[] DEFAULT '{}'::text[],
  p_allowed_statuses text[] DEFAULT ARRAY['approved']::text[],
  p_lens text DEFAULT 'my_chart',
  p_language text DEFAULT 'en'
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_lens text := COALESCE(NULLIF(btrim(p_lens), ''), 'my_chart');
  v_statuses text[] := CASE
    WHEN p_allowed_statuses IS NULL OR cardinality(p_allowed_statuses) = 0
      THEN ARRAY['approved']::text[]
    ELSE p_allowed_statuses
  END;
  v_slugs text[] := COALESCE(p_target_slugs, '{}'::text[]);
  v_lang text := NULLIF(lower(split_part(replace(COALESCE(p_language, ''), '_', '-'), '-', 1)), '');
  v_libraries jsonb := '[]'::jsonb;
  v_links jsonb := '[]'::jsonb;
  v_videos jsonb := '[]'::jsonb;
BEGIN
  WITH matched_libs AS (
    SELECT
      kl.id,
      kl.slug,
      kl.title,
      kl.subtitle,
      kl.category,
      kl.tradition,
      kl.collection_scope,
      kl.theme_group,
      kl.cover_accent,
      kl.life_areas,
      kl.match_spec_json,
      kl.aliases,
      kl.search_keywords,
      kl.parent_slug,
      kl.sort_order,
      kl.is_system_generated,
      kl.is_active,
      kl.editorial_notes,
      kl.created_at,
      kl.updated_at
    FROM public.knowledge_libraries kl
    WHERE kl.is_active = true
      AND kl.tradition <> 'western'
      AND (
        (v_lens = 'astrology' AND kl.collection_scope = 'astrology')
        OR (v_lens = 'transits' AND kl.category = 'transit_principles')
        OR (
          v_lens NOT IN ('astrology', 'transits')
          AND kl.collection_scope = 'placement'
          AND (
            kl.slug = ANY(v_slugs)
            OR kl.is_system_generated = false
            OR kl.category = 'ascendant_conditional'
          )
        )
      )
  ),
  transit_extra_videos AS (
    SELECT kv.id AS video_id
    FROM public.knowledge_videos kv
    WHERE v_lens = 'transits'
      AND kv.embeddable = true
      AND kv.yt_availability = 'ok'
      AND kv.is_short = false
      AND kv.is_horoscope_or_ephemeral = false
      AND kv.publication_status = ANY(v_statuses)
      AND kv.content_channel IN ('transit_evergreen', 'transit_forecast')
      AND (
        v_lang IS NULL
        OR kv.language IS NULL
        OR btrim(kv.language) = ''
        OR lower(kv.language) = 'und'
        OR lower(split_part(replace(kv.language, '_', '-'), '-', 1)) = v_lang
      )
  ),
  transit_extra_libs AS (
    SELECT DISTINCT
      kl.id,
      kl.slug,
      kl.title,
      kl.subtitle,
      kl.category,
      kl.tradition,
      kl.collection_scope,
      kl.theme_group,
      kl.cover_accent,
      kl.life_areas,
      kl.match_spec_json,
      kl.aliases,
      kl.search_keywords,
      kl.parent_slug,
      kl.sort_order,
      kl.is_system_generated,
      kl.is_active,
      kl.editorial_notes,
      kl.created_at,
      kl.updated_at
    FROM transit_extra_videos tev
    JOIN public.knowledge_video_libraries kvl ON kvl.video_id = tev.video_id
    JOIN public.knowledge_libraries kl ON kl.id = kvl.library_id
    WHERE kl.is_active = true
      AND kl.tradition <> 'western'
  ),
  all_libs AS (
    SELECT DISTINCT ON (u.id) u.*
    FROM (
      SELECT * FROM matched_libs
      UNION ALL
      SELECT * FROM transit_extra_libs
    ) u
    ORDER BY u.id
  ),
  joined_links AS (
    SELECT
      kvl.video_id,
      kvl.library_id,
      kvl.teaching_scope,
      kvl.condition_json,
      kvl.assignment_source,
      kvl.is_locked_by_editor,
      kvl.editorial_rank,
      kvl.is_recommended_start,
      kvl.timestamps_json
    FROM public.knowledge_video_libraries kvl
    JOIN all_libs al ON al.id = kvl.library_id
    JOIN public.knowledge_videos kv ON kv.id = kvl.video_id
    WHERE kv.embeddable = true
      AND kv.yt_availability = 'ok'
      AND kv.is_short = false
      AND kv.is_horoscope_or_ephemeral = false
      AND kv.publication_status = ANY(v_statuses)
      AND (
        v_lang IS NULL
        OR kv.language IS NULL
        OR btrim(kv.language) = ''
        OR lower(kv.language) = 'und'
        OR lower(split_part(replace(kv.language, '_', '-'), '-', 1)) = v_lang
      )
  ),
  distinct_videos AS (
    SELECT DISTINCT ON (kv.id)
      kv.id,
      kv.youtube_video_id,
      kv.title,
      kv.thumbnail_url,
      kv.duration_sec,
      kv.language,
      kv.channel_id,
      kv.channel_title,
      kv.published_at,
      kv.publication_status,
      kv.classification_status,
      kv.editorial_manual_lock,
      kv.is_short,
      kv.is_horoscope_or_ephemeral,
      kv.applicability_json,
      kv.content_channel,
      kv.transit_meta_json,
      kv.created_at,
      kv.updated_at
    FROM joined_links jl
    JOIN public.knowledge_videos kv ON kv.id = jl.video_id
    ORDER BY kv.id
  )
  SELECT
    COALESCE((
      SELECT jsonb_agg(to_jsonb(al) ORDER BY al.sort_order ASC, al.id ASC)
      FROM all_libs al
    ), '[]'::jsonb),
    COALESCE((
      SELECT jsonb_agg(to_jsonb(jl) ORDER BY jl.editorial_rank ASC, jl.video_id ASC)
      FROM joined_links jl
    ), '[]'::jsonb),
    COALESCE((
      SELECT jsonb_agg(to_jsonb(dv))
      FROM distinct_videos dv
    ), '[]'::jsonb)
  INTO v_libraries, v_links, v_videos;

  RETURN jsonb_build_object(
    'libraries', v_libraries,
    'links', v_links,
    'videos', v_videos
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_knowledge_chart_catalog(text[], text[], text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_knowledge_chart_catalog(text[], text[], text, text) TO service_role;

COMMENT ON FUNCTION public.get_knowledge_chart_catalog(text[], text[], text, text) IS
  'Single-roundtrip chart-targeted catalog retrieval (libraries, video links, and eligible videos) for service_role discovery endpoints.';
