-- =============================================================================
-- Migration 041: CosmicCouncil Life Portrait — Persisted Editions, Sections,
--                Topic Catalog, Entitlement Unlocks & Credit Ledger Support
--
-- Additive, idempotent migration (DO NOT apply to live Supabase without
-- explicit founder authorization).
--
-- Security & Privacy Design:
--   - Strict RLS on user-owned tables (`auth.uid() = user_id` for SELECT only;
--     mutations enforced server-side via service_role).
--   - `life_portrait_topics` admin prompt overrides (`prompt_instruction_override`,
--     `model_override`) remain hidden from direct browser reads.
--   - Partial unique index guarantees at most 1 complimentary `Life` profile
--     unlock per user account atomically at the database layer.
-- =============================================================================

-- 1. Extend credit_transactions tx_type CHECK constraint safely to include `life_portrait_unlock`
DO $$
DECLARE
  constraint_rec RECORD;
BEGIN
  FOR constraint_rec IN
    SELECT conname
    FROM pg_constraint
    WHERE conrelid = 'public.credit_transactions'::regclass
      AND contype = 'c'
      AND pg_get_constraintdef(oid) ILIKE '%tx_type%'
  LOOP
    EXECUTE format('ALTER TABLE public.credit_transactions DROP CONSTRAINT IF EXISTS %I', constraint_rec.conname);
  END LOOP;
END $$;

ALTER TABLE public.credit_transactions
  ADD CONSTRAINT credit_transactions_tx_type_check
  CHECK (
    tx_type IN (
      'purchase',
      'subscription_grant',
      'chat_usage',
      'profile_activation',
      'report_order',
      'life_portrait_unlock',
      'referral_bonus',
      'admin_adjustment',
      'refund',
      'welcome_bonus'
    )
  );

-- 2. Life Portrait Topics Catalog (Admin-governed domain/topic templates)
CREATE TABLE IF NOT EXISTS public.life_portrait_topics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  domain_key text NOT NULL CHECK (
    domain_key IN ('life', 'relationships', 'career', 'wealth', 'wellbeing', 'evolution')
  ),
  category text NOT NULL CHECK (category IN ('overview', 'foundational', 'pattern')),
  title text NOT NULL,
  short_hook text NOT NULL DEFAULT '',
  applicability_clauses_jsonb jsonb NOT NULL DEFAULT '{}'::jsonb,
  priority_weight integer NOT NULL DEFAULT 100,
  illustration_key text NOT NULL DEFAULT 'domain-life',
  prompt_instruction_override text,
  model_override text,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 100,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_life_portrait_topics_domain_active
  ON public.life_portrait_topics (domain_key, is_active, sort_order);

-- 3. Life Portrait Editions (One persisted blueprint edition per profile & methodology)
CREATE TABLE IF NOT EXISTS public.life_portrait_editions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  methodology text NOT NULL DEFAULT 'vedic_sidereal',
  birth_input_revision text NOT NULL,
  dossier_version integer NOT NULL DEFAULT 1,
  blueprint_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  generation_status text NOT NULL DEFAULT 'blueprint_ready' CHECK (
    generation_status IN ('blueprint_ready', 'generating', 'partial', 'complete', 'failed', 'stale')
  ),
  error_summary text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (profile_id, methodology)
);

CREATE INDEX IF NOT EXISTS idx_life_portrait_editions_user_profile
  ON public.life_portrait_editions (user_id, profile_id, updated_at DESC);

-- 4. Life Portrait Sections (Identical canonical store read by Explore Mode & Report Mode)
CREATE TABLE IF NOT EXISTS public.life_portrait_sections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  edition_id uuid NOT NULL REFERENCES public.life_portrait_editions(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  domain_key text NOT NULL CHECK (
    domain_key IN ('life', 'relationships', 'career', 'wealth', 'wellbeing', 'evolution')
  ),
  topic_slug text NOT NULL,
  section_kind text NOT NULL CHECK (section_kind IN ('overview', 'foundational', 'pattern')),
  title text NOT NULL,
  prominence_rank integer NOT NULL DEFAULT 1,
  subtitle text NOT NULL DEFAULT '',
  summary_hook text NOT NULL DEFAULT '',
  body_markdown text NOT NULL DEFAULT '',
  support_points_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  constraint_points_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  technical_notes_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  cited_fact_refs_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  verification_status text NOT NULL DEFAULT 'verified_deterministic',
  generation_status text NOT NULL DEFAULT 'pending' CHECK (
    generation_status IN ('pending', 'generating', 'complete', 'failed')
  ),
  model_used text,
  sort_order integer NOT NULL DEFAULT 100,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (edition_id, domain_key, topic_slug)
);

CREATE INDEX IF NOT EXISTS idx_life_portrait_sections_edition_domain
  ON public.life_portrait_sections (edition_id, domain_key, sort_order);
CREATE INDEX IF NOT EXISTS idx_life_portrait_sections_profile_status
  ON public.life_portrait_sections (profile_id, domain_key, generation_status);

-- 5. Life Portrait Unlocks (Per-profile domain entitlements + 1 complimentary Life guard + idempotent refunds)
CREATE TABLE IF NOT EXISTS public.life_portrait_unlocks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  domain_key text NOT NULL CHECK (
    domain_key IN ('life', 'relationships', 'career', 'wealth', 'wellbeing', 'evolution')
  ),
  unlock_source text NOT NULL CHECK (
    unlock_source IN ('complimentary_life', 'credits', 'admin_grant')
  ),
  credits_charged integer NOT NULL DEFAULT 0 CHECK (credits_charged >= 0),
  edition_id uuid REFERENCES public.life_portrait_editions(id) ON DELETE SET NULL,
  refunded_at timestamptz,
  refund_reference_id text,
  unlocked_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (profile_id, domain_key)
);

CREATE INDEX IF NOT EXISTS idx_life_portrait_unlocks_user
  ON public.life_portrait_unlocks (user_id, unlocked_at DESC);

-- Atomic DB enforcement: max 1 active complimentary `life` profile per user account
CREATE UNIQUE INDEX IF NOT EXISTS uq_life_portrait_one_complimentary_life_per_user
  ON public.life_portrait_unlocks (user_id)
  WHERE domain_key = 'life' AND unlock_source = 'complimentary_life' AND refunded_at IS NULL;

-- 6. Row-Level Security (Strict ownership isolation; server-side writes)
ALTER TABLE public.life_portrait_topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.life_portrait_editions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.life_portrait_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.life_portrait_unlocks ENABLE ROW LEVEL SECURITY;

-- Topics: server-side service_role retains full access; authenticated users cannot read prompt overrides
REVOKE ALL ON TABLE public.life_portrait_topics FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.life_portrait_topics TO service_role;
GRANT SELECT (
  id, slug, domain_key, category, title, short_hook,
  applicability_clauses_jsonb, priority_weight, illustration_key,
  is_active, sort_order, created_at, updated_at
) ON TABLE public.life_portrait_topics TO authenticated;

DROP POLICY IF EXISTS "Authenticated users read active life portrait topics"
  ON public.life_portrait_topics;
CREATE POLICY "Authenticated users read active life portrait topics"
  ON public.life_portrait_topics
  FOR SELECT
  TO authenticated
  USING (is_active = true);

-- Editions
REVOKE ALL ON TABLE public.life_portrait_editions FROM PUBLIC, anon;
GRANT ALL ON TABLE public.life_portrait_editions TO service_role;
GRANT SELECT ON TABLE public.life_portrait_editions TO authenticated;

DROP POLICY IF EXISTS "Users read own life portrait editions"
  ON public.life_portrait_editions;
CREATE POLICY "Users read own life portrait editions"
  ON public.life_portrait_editions
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Sections
REVOKE ALL ON TABLE public.life_portrait_sections FROM PUBLIC, anon;
GRANT ALL ON TABLE public.life_portrait_sections TO service_role;
GRANT SELECT ON TABLE public.life_portrait_sections TO authenticated;

DROP POLICY IF EXISTS "Users read own life portrait sections"
  ON public.life_portrait_sections;
CREATE POLICY "Users read own life portrait sections"
  ON public.life_portrait_sections
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Unlocks
REVOKE ALL ON TABLE public.life_portrait_unlocks FROM PUBLIC, anon;
GRANT ALL ON TABLE public.life_portrait_unlocks TO service_role;
GRANT SELECT ON TABLE public.life_portrait_unlocks TO authenticated;

DROP POLICY IF EXISTS "Users read own life portrait unlocks"
  ON public.life_portrait_unlocks;
CREATE POLICY "Users read own life portrait unlocks"
  ON public.life_portrait_unlocks
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- 7. Idempotent Topic Seeds across all 6 Vedic Sidereal Domains
INSERT INTO public.life_portrait_topics (
  slug, domain_key, category, title, short_hook, applicability_clauses_jsonb, priority_weight, illustration_key, sort_order
) VALUES
  -- Chapter I: Life
  ('life-overview', 'life', 'overview', 'Life''s Purpose & Karmic Patterns', 'Integrated editorial reading of Ascendant architecture, Lagnesh trajectory, and emotional counterweight.', '{"alwaysInclude":true}'::jsonb, 100, 'domain-life', 10),
  ('life-foundational-lagnesh', 'life', 'foundational', 'Ascendant & Lagnesh Architecture', 'How the chart ruler shapes vitality, timing, and personal sovereignty.', '{"alwaysInclude":true}'::jsonb, 98, 'planet-mars', 20),
  ('life-pattern-bhava-chalit-projection', 'life', 'pattern', 'Bhava Chalit Cusp Shift', 'Where planetary psychology in Rashi meets external house delivery in Chalit.', '{"kind":"concept","conceptKey":"bhava_chalit_shift"}'::jsonb, 85, 'domain-life', 30),
  ('life-pattern-1st-7th-axis-dialogue', 'life', 'pattern', 'The 1st–7th Axis Mirror', 'Mutual planetary dialogue across Lagna and Descendant.', '{"matchMode":"any","clauses":[{"kind":"house_lordship","lordOfHouse":1,"inHouse":7},{"kind":"house_lordship","lordOfHouse":7,"inHouse":1},{"kind":"exchange"}]}'::jsonb, 84, 'planet-moon', 40),

  -- Chapter II: Relationships
  ('relationships-overview', 'relationships', 'overview', 'Love, Marriage & Relationship Destiny', 'Integrated reading of the 7th house, Venus/Jupiter signifiers, Navamsa reality, and partnership pacing.', '{"alwaysInclude":true}'::jsonb, 100, 'domain-relationships', 110),
  ('relationships-foundational-venus', 'relationships', 'foundational', 'Venus & Relational Values', 'Closeness, reciprocity, and how affection handles vulnerability.', '{"alwaysInclude":true}'::jsonb, 90, 'planet-venus', 120),
  ('relationships-pattern-punarphoo', 'relationships', 'pattern', 'Saturn–Moon Punarphoo Calibration', 'Deliberate emotional caution and earned trust in committed bonds.', '{"matchMode":"any","clauses":[{"kind":"conjunction","planets":["Saturn","Moon"]},{"kind":"aspect_relationship","planet":"Saturn","targetPlanet":"Moon"},{"kind":"aspect_relationship","planet":"Moon","targetPlanet":"Saturn"}]}'::jsonb, 82, 'planet-saturn', 130),

  -- Chapter III: Career
  ('career-overview', 'career', 'overview', 'Vocation, Ambition & Professional Destiny', 'Integrated reading of 10th house authority, Amatyakaraka craft, D10 structure, and vocational turning points.', '{"alwaysInclude":true}'::jsonb, 100, 'domain-career', 210),
  ('career-pattern-vipareeta-raja-yoga', 'career', 'pattern', 'Vipareeta Raja Yoga Dynamics', 'Turning friction, rivals, and unconventional conditions into strategic leadership.', '{"kind":"yoga_dosha","yogaName":"Vipareeta Raja Yoga"}'::jsonb, 92, 'planet-mars', 220),
  ('career-pattern-neecha-bhanga', 'career', 'pattern', 'Neecha Bhanga Earned Mastery', 'Early self-doubt transmuted into specialized authority over time.', '{"matchMode":"any","clauses":[{"kind":"special_condition","condition":"neecha_bhanga"},{"kind":"yoga_dosha","yogaName":"Neecha Bhanga Raja Yoga"}]}'::jsonb, 90, 'planet-jupiter', 230),

  -- Chapter IV: Wealth
  ('wealth-overview', 'wealth', 'overview', 'Wealth, Prosperity & Material Fortune', 'Integrated reading of 2nd/11th resource axes, D2 Hora reserves, and compounding habits.', '{"alwaysInclude":true}'::jsonb, 100, 'domain-wealth', 310),
  ('wealth-pattern-chalit-combust-discipline', 'wealth', 'pattern', 'Resource Boundary Discipline', 'Separating sustainable compounding from quiet financial leakage.', '{"matchMode":"any","clauses":[{"kind":"special_condition","condition":"combust"},{"kind":"house_lordship","lordOfHouse":2,"inHouse":12},{"kind":"house_lordship","lordOfHouse":2,"inHouse":6},{"kind":"house_lordship","lordOfHouse":2,"inHouse":8}]}'::jsonb, 84, 'domain-wealth', 320),

  -- Chapter V: Wellbeing
  ('wellbeing-overview', 'wellbeing', 'overview', 'Vitality, Mind & Inner Balance', 'Integrated reading of Lagna stamina, Lunar mind, 6th-house recovery rhythms, and stress calibration.', '{"alwaysInclude":true}'::jsonb, 100, 'domain-wellbeing', 410),
  ('wellbeing-pattern-kemadruma-bhanga', 'wellbeing', 'pattern', 'Lunar Solitude & Recovery Architecture', 'Balancing inner self-reliance with grounded daily emotional rhythms.', '{"kind":"yoga_dosha","yogaName":"Kemadruma Yoga"}'::jsonb, 86, 'planet-moon', 420),

  -- Chapter VI: Evolution
  ('evolution-overview', 'evolution', 'overview', 'Life Lessons & Spiritual Evolution', 'Integrated reading of Atmakaraka curriculum, Karakamsha, nodal growth axis, and D20 maturity.', '{"alwaysInclude":true}'::jsonb, 100, 'domain-evolution', 510),
  ('evolution-pattern-atmakaraka', 'evolution', 'pattern', 'Atmakaraka & Karakamsha Curriculum', 'The soul significator''s long arc from early questioning to mature wisdom.', '{"kind":"jaimini","karakaCode":"AK"}'::jsonb, 92, 'domain-evolution', 520)
ON CONFLICT (slug) DO NOTHING;
