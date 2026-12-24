-- =============================================================================
-- Migration 040: Multi-Row Cosmic Library Targeted Catalog RPC
--
-- Extends `public.get_knowledge_chart_catalog` (from migration 036) so
-- `p_lens = 'astrology'` (Cosmic Library) returns BOTH curated
-- `collection_scope = 'astrology'` collections AND qualifying generic
-- educational entity libraries (`foundations`, `nakshatra`,
-- `planetary_condition`, `planetary_relationship`, `yoga_dosha`, `divisional`,
-- `dasha_timing`, `transit_principles`, `specialised_method`), while excluding
-- `vedic-transit-dated-forecasts` and specific placement/compatibility specs.
-- Application-layer `isGenericCosmicEducationalLibrary()` + Pure-General Purity
-- Gate provide exact final filtering and purity enforcement.
--
-- Keeps the exact 036 function signature `(text[], text[], text, text)` and
-- service_role-only grants for zero-downtime compatibility.
-- Idempotent & safe to run in Supabase Dashboard -> SQL Editor.
-- =============================================================================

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
        (
          v_lens = 'astrology'
          AND (
            kl.collection_scope = 'astrology'
            OR (
              kl.collection_scope = 'placement'
              AND kl.slug <> 'vedic-transit-dated-forecasts'
              AND kl.category = ANY(ARRAY[
                'foundations',
                'nakshatra',
                'planetary_condition',
                'planetary_relationship',
                'yoga_dosha',
                'divisional',
                'dasha_timing',
                'transit_principles',
                'specialised_method'
              ]::text[])
              AND (kl.match_spec_json->>'kind') = ANY(ARRAY[
                'planet',
                'sign',
                'house',
                'concept',
                'nakshatra',
                'condition',
                'special_condition',
                'aspect',
                'exchange',
                'dispositor',
                'yoga_dosha',
                'divisional_concept',
                'dasha_concept',
                'transit_concept',
                'jaimini',
                'ashtakavarga',
                'kp'
              ]::text[])
              AND COALESCE(kl.match_spec_json->>'conceptKey', '') <> 'dated-transit-forecast'
            )
          )
        )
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
  'Single-roundtrip chart-targeted catalog retrieval (including multi-row Cosmic Library generic educational entities and curated collections) for service_role discovery endpoints.';
