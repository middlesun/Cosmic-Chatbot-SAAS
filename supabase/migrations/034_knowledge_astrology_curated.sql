-- =============================================================================
-- Migration 034: Separate Curated 'Astrology' Library Scope & Theme Grouping
--
-- Introduces collection_scope ('placement' | 'astrology'), flexible free-text
-- theme_group, and cover_accent on public.knowledge_libraries so the CosmicCouncil
-- 'Astrology' discovery library stays completely isolated from deterministic
-- personal chart placement matching while sharing the canonical video registry.
--
-- Idempotent & safe to re-run in Supabase Dashboard -> SQL Editor.
-- =============================================================================

ALTER TABLE public.knowledge_libraries
  ADD COLUMN IF NOT EXISTS collection_scope text NOT NULL DEFAULT 'placement';

ALTER TABLE public.knowledge_libraries
  ADD COLUMN IF NOT EXISTS theme_group text NOT NULL DEFAULT '';

ALTER TABLE public.knowledge_libraries
  ADD COLUMN IF NOT EXISTS cover_accent text NOT NULL DEFAULT '';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'chk_knowledge_libraries_collection_scope'
  ) THEN
    ALTER TABLE public.knowledge_libraries
      ADD CONSTRAINT chk_knowledge_libraries_collection_scope
      CHECK (collection_scope IN ('placement', 'astrology'));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_knowledge_libraries_scope_active_order
  ON public.knowledge_libraries (collection_scope, is_active, sort_order ASC);

CREATE INDEX IF NOT EXISTS idx_knowledge_libraries_theme_group
  ON public.knowledge_libraries (collection_scope, theme_group)
  WHERE collection_scope = 'astrology';

-- Starter Curated 'Astrology' Collections (flexible themes; editable/expandable in Admin)
INSERT INTO public.knowledge_libraries (
  slug,
  title,
  subtitle,
  category,
  tradition,
  collection_scope,
  theme_group,
  cover_accent,
  life_areas,
  match_spec_json,
  aliases,
  search_keywords,
  parent_slug,
  sort_order,
  is_system_generated,
  is_active,
  editorial_notes
)
VALUES
  (
    'astrology-foundations-of-jyotish',
    'Foundations of Jyotish',
    'A serene entry into signs, houses, planets, and how Vedic synthesis reads lived human experience.',
    'custom',
    'vedic',
    'astrology',
    'Foundational Learning',
    'Core chart architecture & first principles',
    ARRAY['education', 'identity']::text[],
    '{"kind":"custom","conceptKey":"astrology_foundations_of_jyotish"}'::jsonb,
    ARRAY['Jyotish Foundations', 'Vedic Astrology Basics']::text[],
    ARRAY['vedic astrology foundations', 'jyotish basics']::text[],
    NULL,
    10,
    true,
    true,
    'Starter curated collection for Astrology discovery tab.'
  ),
  (
    'astrology-grahas-and-psychology',
    'Planets, Psyche & Inner Archetypes',
    'Exploring how planetary symbols illuminate emotional patterns, desire, defence mechanisms, and inner agency.',
    'custom',
    'vedic',
    'astrology',
    'Astrology & Psychology',
    'Grahas as mirrors of temperament & motive',
    ARRAY['identity', 'health']::text[],
    '{"kind":"custom","conceptKey":"astrology_grahas_and_psychology"}'::jsonb,
    ARRAY['Astrology and Psychology', 'Planetary Archetypes']::text[],
    ARRAY['astrology psychology archetypes', 'planetary psychology vedic']::text[],
    NULL,
    20,
    true,
    true,
    'Starter curated collection for Astrology discovery tab.'
  ),
  (
    'astrology-puranic-mythology-symbolism',
    'Vedic Mythology & Sacred Symbolism',
    'The Puranic stories behind constellations, Nakshatra deities, and planetary lineages—and what they reveal symbolically.',
    'custom',
    'vedic',
    'astrology',
    'Mythology & Symbolism',
    'Stories behind Nakshatras, deities & signs',
    ARRAY['spirituality', 'education']::text[],
    '{"kind":"custom","conceptKey":"astrology_puranic_mythology_symbolism"}'::jsonb,
    ARRAY['Astrology Mythology', 'Nakshatra Stories']::text[],
    ARRAY['vedic mythology nakshatra symbolism', 'astrology puranic stories']::text[],
    NULL,
    30,
    true,
    true,
    'Starter curated collection for Astrology discovery tab.'
  ),
  (
    'astrology-beauty-art-aesthetics',
    'Beauty, Charm & Venusian Aesthetics',
    'Reflections on Venus, Moon, Lagna charm, artistic refinement, and how harmony expresses visually and emotionally.',
    'custom',
    'vedic',
    'astrology',
    'Beauty & Archetypes',
    'Form, grace, creativity & refinement',
    ARRAY['identity', 'relationships']::text[],
    '{"kind":"custom","conceptKey":"astrology_beauty_art_aesthetics"}'::jsonb,
    ARRAY['Beauty in Astrology', 'Venusian Aesthetics']::text[],
    ARRAY['beauty aesthetics vedic astrology', 'venus lagna charm']::text[],
    NULL,
    40,
    true,
    true,
    'Starter curated collection for Astrology discovery tab.'
  ),
  (
    'astrology-relationships-and-synastry',
    'Relationships, Compatibility & Synastry',
    'Thoughtful studies on attraction, partnership dynamics, emotional reciprocity, and relational maturity.',
    'custom',
    'vedic',
    'astrology',
    'Relationships & Synastry',
    'Bonding patterns, attraction & partnership depth',
    ARRAY['relationships', 'family']::text[],
    '{"kind":"custom","conceptKey":"astrology_relationships_and_synastry"}'::jsonb,
    ARRAY['Synastry', 'Relationship Astrology']::text[],
    ARRAY['relationship synastry vedic astrology', 'compatibility jyotish']::text[],
    NULL,
    50,
    true,
    true,
    'Starter curated collection for Astrology discovery tab.'
  ),
  (
    'astrology-spirituality-and-dharma',
    'Karma, Dharma & Spiritual Inquiry',
    'Contemplative perspectives on purpose, Ketu detachment, grace, and inner stillness without fatalism.',
    'custom',
    'vedic',
    'astrology',
    'Spirituality & Dharma',
    'Contemplative growth, detachment & purpose',
    ARRAY['spirituality', 'identity']::text[],
    '{"kind":"custom","conceptKey":"astrology_spirituality_and_dharma"}'::jsonb,
    ARRAY['Dharma Astrology', 'Spiritual Jyotish']::text[],
    ARRAY['dharma karma spiritual astrology', 'ketu moksha vedic astrology']::text[],
    NULL,
    60,
    true,
    true,
    'Starter curated collection for Astrology discovery tab.'
  ),
  (
    'astrology-case-studies-research',
    'Classical Chart Case Studies & Research',
    'Guided real-chart walkthroughs examining how multiple yogas, house lords, and dashas weave together in life.',
    'custom',
    'vedic',
    'astrology',
    'Research & Case Studies',
    'Observational comparisons & chart walkthroughs',
    ARRAY['education', 'timing']::text[],
    '{"kind":"custom","conceptKey":"astrology_case_studies_research"}'::jsonb,
    ARRAY['Chart Case Studies', 'Astrology Research']::text[],
    ARRAY['vedic astrology case study', 'chart reading walkthrough']::text[],
    NULL,
    70,
    true,
    true,
    'Starter curated collection for Astrology discovery tab.'
  ),
  (
    'astrology-advanced-synthesis',
    'Multi-Layer Chart Synthesis',
    'How seasoned practitioners weigh Divisional charts, Shadbala, Ashtakavarga, and Vimshottari timing as one whole.',
    'custom',
    'vedic',
    'astrology',
    'Advanced Astrology',
    'Weaving Vargas, Dashas & strength cleanly',
    ARRAY['education', 'career', 'timing']::text[],
    '{"kind":"custom","conceptKey":"astrology_advanced_synthesis"}'::jsonb,
    ARRAY['Advanced Jyotish', 'Chart Synthesis']::text[],
    ARRAY['advanced jyotish chart synthesis', 'shadbala ashtakavarga vargas']::text[],
    NULL,
    80,
    true,
    true,
    'Starter curated collection for Astrology discovery tab.'
  )
ON CONFLICT (slug) DO NOTHING;
