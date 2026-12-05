-- =============================================================================
-- Migration 027: T08 Temporal Evaluation, Historical Anchors & Immutable
--                Prospective Investigation Registry (DEV17 / Phase P7)
-- Safe, idempotent migration (run in Supabase SQL Editor)
-- =============================================================================

-- 1. Consented Historical Life Anchors & Confirmed Non-Events (Bitemporal)
CREATE TABLE IF NOT EXISTS public.historical_life_anchors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  event_kind text NOT NULL CHECK (event_kind IN ('event', 'non_event')),
  domain text NOT NULL CHECK (
    domain IN (
      'wealth',
      'career',
      'relationships',
      'education',
      'family',
      'creativity',
      'residence',
      'social_influence',
      'spirituality',
      'general'
    )
  ),
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 1 AND 160),
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 2000),
  occurred_on date NOT NULL,
  window_start date,
  window_end date,
  date_precision text NOT NULL CHECK (
    date_precision IN ('exact_minute', 'exact_day', 'week', 'month', 'quarter', 'year')
  ),
  provenance_source text NOT NULL CHECK (
    provenance_source IN (
      'user_verified_record',
      'user_recollection',
      'clinical_or_official_doc',
      'imported_case_note',
      'synthetic_test_fixture'
    )
  ),
  knowledge_recorded_at timestamptz NOT NULL DEFAULT now(),
  reliability text NOT NULL CHECK (
    reliability IN ('verified', 'self_reported', 'estimated', 'uncertain')
  ),
  expected_proposition_ref text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_historical_life_anchors_owner_profile
  ON public.historical_life_anchors (user_id, profile_id, occurred_on DESC);

ALTER TABLE public.historical_life_anchors ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'historical_life_anchors'
      AND policyname = 'Users can read own historical life anchors'
  ) THEN
    CREATE POLICY "Users can read own historical life anchors"
      ON public.historical_life_anchors FOR SELECT TO authenticated
      USING (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'historical_life_anchors'
      AND policyname = 'Users can insert own historical life anchors'
  ) THEN
    CREATE POLICY "Users can insert own historical life anchors"
      ON public.historical_life_anchors FOR INSERT TO authenticated
      WITH CHECK (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'historical_life_anchors'
      AND policyname = 'Users can update own historical life anchors'
  ) THEN
    CREATE POLICY "Users can update own historical life anchors"
      ON public.historical_life_anchors FOR UPDATE TO authenticated
      USING (auth.uid() = user_id)
      WITH CHECK (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'historical_life_anchors'
      AND policyname = 'Users can delete own historical life anchors'
  ) THEN
    CREATE POLICY "Users can delete own historical life anchors"
      ON public.historical_life_anchors FOR DELETE TO authenticated
      USING (auth.uid() = user_id);
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.touch_historical_life_anchors_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_historical_life_anchors_updated_at
  ON public.historical_life_anchors;

CREATE TRIGGER trg_historical_life_anchors_updated_at
  BEFORE UPDATE ON public.historical_life_anchors
  FOR EACH ROW
  EXECUTE FUNCTION public.touch_historical_life_anchors_updated_at();

-- 2. Immutable Prospective Investigation Registry (PAR) — Strictly Append-Only
CREATE TABLE IF NOT EXISTS public.prospective_investigation_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  astrologer_ref text,
  chart_version text NOT NULL CHECK (char_length(trim(chart_version)) BETWEEN 1 AND 160),
  domain text NOT NULL CHECK (
    domain IN (
      'wealth',
      'career',
      'relationships',
      'education',
      'family',
      'creativity',
      'residence',
      'social_influence',
      'spirituality',
      'general'
    )
  ),
  proposition_ref text NOT NULL CHECK (char_length(trim(proposition_ref)) BETWEEN 1 AND 160),
  proposition_statement text NOT NULL CHECK (char_length(trim(proposition_statement)) BETWEEN 1 AND 2000),
  prediction_date date NOT NULL,
  valid_from date NOT NULL,
  valid_to date NOT NULL CHECK (valid_to >= valid_from),
  adjudicated_verdict text NOT NULL CHECK (
    adjudicated_verdict IN (
      'established',
      'conditional',
      'constrained',
      'contested',
      'insufficient_evidence',
      'unsupported'
    )
  ),
  precision_tier text NOT NULL CHECK (
    precision_tier IN (
      'multi_year',
      'annual',
      'quarterly',
      'monthly',
      'weekly',
      'daily_intraday'
    )
  ),
  prospective_record_hash text NOT NULL UNIQUE CHECK (char_length(prospective_record_hash) = 64),
  immutable_seal_digest text NOT NULL CHECK (char_length(immutable_seal_digest) = 64),
  t08_hash text NOT NULL CHECK (char_length(t08_hash) >= 16),
  k10_hash text NOT NULL CHECK (char_length(k10_hash) >= 16),
  uncertainty_8d_json jsonb NOT NULL CHECK (jsonb_typeof(uncertainty_8d_json) = 'object'),
  sealed_payload_json jsonb NOT NULL CHECK (jsonb_typeof(sealed_payload_json) = 'object'),
  empirical_status text NOT NULL DEFAULT 'not_validated' CHECK (empirical_status = 'not_validated'),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_prospective_records_owner_profile
  ON public.prospective_investigation_records (user_id, profile_id, created_at DESC);

ALTER TABLE public.prospective_investigation_records ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'prospective_investigation_records'
      AND policyname = 'Users can read own prospective records'
  ) THEN
    CREATE POLICY "Users can read own prospective records"
      ON public.prospective_investigation_records FOR SELECT TO authenticated
      USING (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'prospective_investigation_records'
      AND policyname = 'Users can insert own prospective records'
  ) THEN
    CREATE POLICY "Users can insert own prospective records"
      ON public.prospective_investigation_records FOR INSERT TO authenticated
      WITH CHECK (auth.uid() = user_id);
  END IF;
END $$;

-- Database-level immutability guard blocking UPDATE and DELETE even against privileged clients
CREATE OR REPLACE FUNCTION public.prevent_prospective_record_mutation()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'Prospective investigation records are strictly append-only and immutable once sealed.'
    USING ERRCODE = '42501';
END;
$$;

DROP TRIGGER IF EXISTS trg_prospective_records_immutable_guard
  ON public.prospective_investigation_records;

CREATE TRIGGER trg_prospective_records_immutable_guard
  BEFORE UPDATE OR DELETE ON public.prospective_investigation_records
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_prospective_record_mutation();

-- 3. Prospective Outcome Appendices (Separate Linked Append-Only Resolution Table)
CREATE TABLE IF NOT EXISTS public.prospective_outcome_appendices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  prospective_record_id uuid NOT NULL REFERENCES public.prospective_investigation_records(id) ON DELETE RESTRICT,
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  outcome_status text NOT NULL CHECK (
    outcome_status IN (
      'occurred_in_window',
      'occurred_outside_window',
      'confirmed_non_event',
      'unresolved_or_withdrawn'
    )
  ),
  classification text NOT NULL CHECK (
    classification IN ('correspondence', 'temporal_miss', 'non_event', 'unresolved')
  ),
  actual_date date,
  distance_days_from_window numeric(10, 2),
  sealed_hash_verified_intact boolean NOT NULL,
  summary text NOT NULL CHECK (char_length(trim(summary)) BETWEEN 1 AND 2000),
  resolved_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_prospective_outcome_record
  ON public.prospective_outcome_appendices (prospective_record_id, resolved_at DESC);

ALTER TABLE public.prospective_outcome_appendices ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'prospective_outcome_appendices'
      AND policyname = 'Users can read own prospective outcome appendices'
  ) THEN
    CREATE POLICY "Users can read own prospective outcome appendices"
      ON public.prospective_outcome_appendices FOR SELECT TO authenticated
      USING (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'prospective_outcome_appendices'
      AND policyname = 'Users can insert own prospective outcome appendices'
  ) THEN
    CREATE POLICY "Users can insert own prospective outcome appendices"
      ON public.prospective_outcome_appendices FOR INSERT TO authenticated
      WITH CHECK (auth.uid() = user_id);
  END IF;
END $$;

DROP TRIGGER IF EXISTS trg_prospective_outcomes_immutable_guard
  ON public.prospective_outcome_appendices;

CREATE TRIGGER trg_prospective_outcomes_immutable_guard
  BEFORE UPDATE OR DELETE ON public.prospective_outcome_appendices
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_prospective_record_mutation();

-- 4. Temporal Analytical Memory (T08.22 & O11 Investigation Continuity)
CREATE TABLE IF NOT EXISTS public.temporal_analytical_memory (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  astrologer_ref text,
  layer text NOT NULL CHECK (
    layer IN ('case_timeline', 'confirmed_pattern', 'non_event_counterexample', 'prospective_seal')
  ),
  domain text NOT NULL CHECK (
    domain IN (
      'wealth',
      'career',
      'relationships',
      'education',
      'family',
      'creativity',
      'residence',
      'social_influence',
      'spirituality',
      'general'
    )
  ),
  reference_date date NOT NULL,
  t08_conclusion_class text NOT NULL,
  adjudicated_verdict text NOT NULL CHECK (
    adjudicated_verdict IN (
      'established',
      'conditional',
      'constrained',
      'contested',
      'insufficient_evidence',
      'unsupported'
    )
  ),
  summary text NOT NULL CHECK (char_length(trim(summary)) BETWEEN 1 AND 2000),
  key_mechanism_tags jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(key_mechanism_tags) = 'array'),
  t08_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_temporal_analytical_memory_owner_profile
  ON public.temporal_analytical_memory (user_id, profile_id, created_at DESC);

ALTER TABLE public.temporal_analytical_memory ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'temporal_analytical_memory'
      AND policyname = 'Users can read own temporal analytical memory'
  ) THEN
    CREATE POLICY "Users can read own temporal analytical memory"
      ON public.temporal_analytical_memory FOR SELECT TO authenticated
      USING (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'temporal_analytical_memory'
      AND policyname = 'Users can insert own temporal analytical memory'
  ) THEN
    CREATE POLICY "Users can insert own temporal analytical memory"
      ON public.temporal_analytical_memory FOR INSERT TO authenticated
      WITH CHECK (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'temporal_analytical_memory'
      AND policyname = 'Users can delete own temporal analytical memory'
  ) THEN
    CREATE POLICY "Users can delete own temporal analytical memory"
      ON public.temporal_analytical_memory FOR DELETE TO authenticated
      USING (auth.uid() = user_id);
  END IF;
END $$;
