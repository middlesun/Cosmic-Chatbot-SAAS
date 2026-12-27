-- DRAFT Migration 059: Persistent Inline Interpretations ("What it means")
--
-- STATUS: DRAFT — Verify live applied migrations in Supabase before numbering/applying
--         (`057` is the latest retained migration; `draft_058_multilingual_chat_translations.sql`
--         is reserved in drafts). Never apply without founder approval.
--
-- FORWARD-ONLY ADDITIVE MIGRATION:
--   1. Widens `public.credit_transactions.tx_type` CHECK constraint (preserving ALL values
--      from Migration 055) to include `'subject_interpretation'`.
--   2. Creates `public.subject_interpretations` with strict NON-NULL canonical identity
--      (`temporal_interval_key TEXT NOT NULL DEFAULT 'natal'` — eliminates PostgreSQL NULL
--      distinctness bypasses inside UNIQUE constraints).
--   3. Creates `public.subject_interpretation_translations` keyed by
--      `(interpretation_id, revision, language_slug)`.
--   4. Enables strict RLS (users read only their own rows; all writes via service_role / RPCs).
--   5. Adds THREE single-transaction atomic PostgreSQL RPCs mirroring Migrations 053 & 057:
--        * `acquire_subject_interpretation_atomic`   (advisory lock + ownership + idempotency
--          + atomic wallet debit + lease acquisition in ONE transaction)
--        * `refund_subject_interpretation_atomic`    (deadlock-safe users-first lock order
--          + stale-worker lease fencing + debit verification + atomic wallet credit +
--          status/refund update in ONE transaction — zero crash gap)
--        * `acquire_interpretation_translation_lock_atomic` (prevents concurrent duplicate
--          paid AI translation calls and reclaims expired leases)

-- ============================================================================
-- 1. Widen credit_transactions.tx_type allowlist (preserving ALL Migration 055 values)
-- ============================================================================
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'credit_transactions_tx_type_check'
      AND conrelid = 'public.credit_transactions'::regclass
  ) THEN
    ALTER TABLE public.credit_transactions
      DROP CONSTRAINT credit_transactions_tx_type_check;
  END IF;
END $$;

ALTER TABLE public.credit_transactions
  ADD CONSTRAINT credit_transactions_tx_type_check
  CHECK (
    tx_type IN (
      'purchase',
      'subscription_grant',
      'manual_topup',
      'chat_usage',
      'profile_activation',
      'report_order',
      'consultation',
      'life_portrait',
      'life_portrait_unlock',
      'portable_export',
      'subject_interpretation',
      'referral_bonus',
      'admin_adjustment',
      'account_adjustment',
      'admin_bonus',
      'promo_bonus',
      'refund',
      'welcome_bonus',
      'signup_bonus'
    )
  );

REVOKE INSERT, UPDATE, DELETE ON TABLE public.credit_transactions FROM anon, authenticated;

-- ============================================================================
-- 2. public.subject_interpretations
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.subject_interpretations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,

  -- Canonical non-NULL identity (NEVER rely on nullable columns in UNIQUE)
  chart_version text NOT NULL,
  tradition text NOT NULL DEFAULT 'vedic',
  conventions_hash text NOT NULL,
  canonical_subject_key text NOT NULL,
  scope text NOT NULL CHECK (scope IN ('natal', 'dasha', 'transit')),
  temporal_interval_key text NOT NULL DEFAULT 'natal',

  -- Enforce natal <-> 'natal' sentinel pairing
  CONSTRAINT subject_interpretations_scope_interval_check CHECK (
    (scope = 'natal' AND temporal_interval_key = 'natal')
    OR (scope <> 'natal' AND temporal_interval_key <> 'natal' AND length(btrim(temporal_interval_key)) > 0)
  ),
  CONSTRAINT subject_interpretations_canonical_unique UNIQUE (
    user_id,
    profile_id,
    chart_version,
    tradition,
    conventions_hash,
    canonical_subject_key,
    scope,
    temporal_interval_key
  ),

  -- Display metadata
  subject_label text,
  subject_summary text,

  -- Lifecycle & lease fencing
  status text NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'generating', 'ready', 'failed', 'refunded')),
  revision integer NOT NULL DEFAULT 1 CHECK (revision >= 1),
  lease_owner text,
  lease_token text,
  lease_expires_at timestamptz,
  attempt_count integer NOT NULL DEFAULT 1 CHECK (attempt_count >= 0),

  -- Financial ledger audit
  credits_charged integer NOT NULL DEFAULT 0 CHECK (credits_charged >= 0),
  charge_tx_id uuid,
  debit_reference_id text,
  refund_tx_id uuid,
  refund_reference_id text,
  refunded_at timestamptz,
  is_admin_test_run boolean NOT NULL DEFAULT false,
  recovery_hold boolean NOT NULL DEFAULT false,

  -- Safe error summary (never raw prompts or stack traces)
  error_code text,
  error_message_safe text,

  -- Layer 1: Applicability bounds (half-open [temporal_start, temporal_end_excl) for temporal scopes)
  temporal_start timestamptz,
  temporal_end_excl timestamptz,

  -- Layer 2: Contextual snapshot (soft footnote only — never invalidates enduring natal readings)
  life_context_hash text,
  life_context_captured_at timestamptz,

  -- Layer 3: Generation provenance & full AI cost telemetry (recorded even on 0-credit test runs)
  original_language text NOT NULL DEFAULT 'English',
  output_format text NOT NULL DEFAULT 'narrative' CHECK (output_format IN ('narrative', 'structured_dossier')),
  model_used text,
  reasoning_effort text,
  master_prompt_slug text,
  master_prompt_version text,
  master_prompt_hash text,
  modifier_versions_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  editorial_instructions_hash text,
  effective_prompt_config_json jsonb NOT NULL DEFAULT '{}'::jsonb,

  prompt_tokens integer NOT NULL DEFAULT 0 CHECK (prompt_tokens >= 0),
  completion_tokens integer NOT NULL DEFAULT 0 CHECK (completion_tokens >= 0),
  total_tokens integer NOT NULL DEFAULT 0 CHECK (total_tokens >= 0),
  cached_tokens integer NOT NULL DEFAULT 0 CHECK (cached_tokens >= 0),
  reasoning_tokens integer NOT NULL DEFAULT 0 CHECK (reasoning_tokens >= 0),
  actual_cost_usd numeric(12, 6),
  latency_ms integer,

  verification_status text NOT NULL DEFAULT 'pending' CHECK (verification_status IN ('pending', 'passed', 'failed', 'skipped')),
  verification_notes_json jsonb NOT NULL DEFAULT '[]'::jsonb,

  -- Immutable generated original-language Markdown content
  content_markdown text,

  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_subject_interpretations_user_profile_status
  ON public.subject_interpretations (user_id, profile_id, status, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_subject_interpretations_stale_lease
  ON public.subject_interpretations (status, lease_expires_at)
  WHERE status IN ('queued', 'generating');

CREATE INDEX IF NOT EXISTS idx_subject_interpretations_telemetry
  ON public.subject_interpretations (created_at DESC, scope, output_format, is_admin_test_run);

ALTER TABLE public.subject_interpretations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS subject_interpretations_select_own ON public.subject_interpretations;
CREATE POLICY subject_interpretations_select_own
  ON public.subject_interpretations
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

REVOKE INSERT, UPDATE, DELETE ON TABLE public.subject_interpretations FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.subject_interpretations TO authenticated;
GRANT ALL ON TABLE public.subject_interpretations TO service_role;

-- ============================================================================
-- 3. public.subject_interpretation_translations
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.subject_interpretation_translations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  interpretation_id uuid NOT NULL REFERENCES public.subject_interpretations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  revision integer NOT NULL CHECK (revision >= 1),
  language_slug text NOT NULL,
  status text NOT NULL DEFAULT 'generating' CHECK (status IN ('generating', 'ready', 'failed')),
  lease_token text,
  lease_expires_at timestamptz,
  translated_markdown text,
  dir text NOT NULL DEFAULT 'ltr' CHECK (dir IN ('ltr', 'rtl')),
  model_used text,
  prompt_tokens integer NOT NULL DEFAULT 0 CHECK (prompt_tokens >= 0),
  completion_tokens integer NOT NULL DEFAULT 0 CHECK (completion_tokens >= 0),
  total_tokens integer NOT NULL DEFAULT 0 CHECK (total_tokens >= 0),
  cached_tokens integer NOT NULL DEFAULT 0 CHECK (cached_tokens >= 0),
  reasoning_tokens integer NOT NULL DEFAULT 0 CHECK (reasoning_tokens >= 0),
  actual_cost_usd numeric(12, 6),
  latency_ms integer,
  error_message_safe text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT subject_interpretation_translations_unique UNIQUE (
    interpretation_id,
    revision,
    language_slug
  )
);

CREATE INDEX IF NOT EXISTS idx_subject_interp_translations_lookup
  ON public.subject_interpretation_translations (interpretation_id, revision, status);

ALTER TABLE public.subject_interpretation_translations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS subject_interpretation_translations_select_own ON public.subject_interpretation_translations;
CREATE POLICY subject_interpretation_translations_select_own
  ON public.subject_interpretation_translations
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

REVOKE INSERT, UPDATE, DELETE ON TABLE public.subject_interpretation_translations FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.subject_interpretation_translations TO authenticated;
GRANT ALL ON TABLE public.subject_interpretation_translations TO service_role;

-- ============================================================================
-- 4. Atomic RPC: acquire_subject_interpretation_atomic
--    Serializes by (user_id, profile_id, chart_version, tradition, conventions_hash,
--    canonical_subject_key, scope, temporal_interval_key) via pg_advisory_xact_lock.
--    Deadlock-safe lock order: public.users FIRST, subject_interpretations SECOND.
--    Charges credits + inserts/acquires row inside ONE transaction (zero crash gap).
-- ============================================================================
CREATE OR REPLACE FUNCTION public.acquire_subject_interpretation_atomic(
  p_user_id uuid,
  p_profile_id uuid,
  p_chart_version text,
  p_tradition text,
  p_conventions_hash text,
  p_canonical_subject_key text,
  p_scope text,
  p_temporal_interval_key text,
  p_credits_to_charge integer,
  p_is_admin_test_run boolean,
  p_original_language text,
  p_output_format text,
  p_lease_owner text,
  p_lease_token text,
  p_lease_ttl_sec integer DEFAULT 180,
  p_meta jsonb DEFAULT '{}'::jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_now timestamptz := now();
  v_interval_key text := CASE
    WHEN p_scope = 'natal' THEN 'natal'
    ELSE btrim(COALESCE(p_temporal_interval_key, ''))
  END;
  v_tradition text := COALESCE(NULLIF(lower(btrim(p_tradition)), ''), 'vedic');
  v_chart_version text := btrim(COALESCE(p_chart_version, ''));
  v_conventions_hash text := btrim(COALESCE(p_conventions_hash, ''));
  v_subject_key text := btrim(COALESCE(p_canonical_subject_key, ''));
  v_lang text := COALESCE(NULLIF(btrim(p_original_language), ''), 'English');
  v_format text := CASE
    WHEN p_output_format = 'structured_dossier' THEN 'structured_dossier'
    ELSE 'narrative'
  END;
  v_ttl_sec integer := LEAST(GREATEST(COALESCE(p_lease_ttl_sec, 180), 30), 900);
  v_lease_expires timestamptz := v_now + make_interval(secs => v_ttl_sec);
  v_is_test boolean := COALESCE(p_is_admin_test_run, false);
  v_charge integer := CASE WHEN v_is_test THEN 0 ELSE GREATEST(0, COALESCE(p_credits_to_charge, 0)) END;
  v_lock_key text;
  v_user_balance bigint;
  v_next_balance bigint;
  v_existing public.subject_interpretations%ROWTYPE;
  v_interp_id uuid;
  v_charge_tx_id uuid := NULL;
  v_debit_ref text := NULL;
  v_desc text;
  v_subject_label text := NULLIF(left(btrim(COALESCE(p_meta ->> 'subject_label', '')), 200), '');
  v_subject_summary text := NULLIF(left(btrim(COALESCE(p_meta ->> 'subject_summary', '')), 600), '');
  v_temp_start_raw text := NULLIF(btrim(COALESCE(p_meta ->> 'temporal_start', '')), '');
  v_temp_end_raw text := NULLIF(btrim(COALESCE(p_meta ->> 'temporal_end_excl', '')), '');
  v_temp_start timestamptz := NULL;
  v_temp_end timestamptz := NULL;
  v_lc_hash text := NULLIF(btrim(COALESCE(p_meta ->> 'life_context_hash', '')), '');
  v_lc_at_raw text := NULLIF(btrim(COALESCE(p_meta ->> 'life_context_captured_at', '')), '');
  v_lc_at timestamptz := NULL;
BEGIN
  IF p_user_id IS NULL OR p_profile_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'outcome', 'invalid_identity', 'error', 'user_id and profile_id are required.');
  END IF;
  IF p_scope NOT IN ('natal', 'dasha', 'transit') THEN
    RETURN jsonb_build_object('ok', false, 'outcome', 'invalid_scope', 'error', 'Invalid interpretation scope.');
  END IF;
  IF v_chart_version = '' OR v_conventions_hash = '' OR v_subject_key = '' OR v_interval_key = '' THEN
    RETURN jsonb_build_object('ok', false, 'outcome', 'invalid_identity', 'error', 'All canonical identity fields must be non-empty.');
  END IF;
  IF p_scope <> 'natal' AND v_interval_key = 'natal' THEN
    RETURN jsonb_build_object('ok', false, 'outcome', 'invalid_temporal_key', 'error', 'Temporal scope requires a non-natal temporal_interval_key.');
  END IF;
  IF NULLIF(btrim(COALESCE(p_lease_token, '')), '') IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'outcome', 'invalid_lease_token', 'error', 'Lease token is required.');
  END IF;

  -- Guarded timestamptz parsing so malformed client metadata returns a clean JSON error
  IF v_temp_start_raw IS NOT NULL THEN
    IF v_temp_start_raw !~ '^\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}(:\d{2}(\.\d{1,6})?)?(Z|[+-]\d{2}:?\d{2})?)?$' THEN
      RETURN jsonb_build_object('ok', false, 'outcome', 'invalid_timestamp', 'error', 'Invalid temporal_start timestamp format.');
    END IF;
    BEGIN
      v_temp_start := v_temp_start_raw::timestamptz;
    EXCEPTION WHEN others THEN
      RETURN jsonb_build_object('ok', false, 'outcome', 'invalid_timestamp', 'error', 'Invalid temporal_start timestamp value.');
    END;
  END IF;
  IF v_temp_end_raw IS NOT NULL THEN
    IF v_temp_end_raw !~ '^\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}(:\d{2}(\.\d{1,6})?)?(Z|[+-]\d{2}:?\d{2})?)?$' THEN
      RETURN jsonb_build_object('ok', false, 'outcome', 'invalid_timestamp', 'error', 'Invalid temporal_end_excl timestamp format.');
    END IF;
    BEGIN
      v_temp_end := v_temp_end_raw::timestamptz;
    EXCEPTION WHEN others THEN
      RETURN jsonb_build_object('ok', false, 'outcome', 'invalid_timestamp', 'error', 'Invalid temporal_end_excl timestamp value.');
    END;
  END IF;
  IF v_temp_start IS NOT NULL AND v_temp_end IS NOT NULL AND v_temp_start >= v_temp_end THEN
    RETURN jsonb_build_object('ok', false, 'outcome', 'invalid_timestamp', 'error', 'temporal_start must be earlier than temporal_end_excl.');
  END IF;
  IF v_lc_at_raw IS NOT NULL THEN
    IF v_lc_at_raw !~ '^\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}(:\d{2}(\.\d{1,6})?)?(Z|[+-]\d{2}:?\d{2})?)?$' THEN
      RETURN jsonb_build_object('ok', false, 'outcome', 'invalid_timestamp', 'error', 'Invalid life_context_captured_at timestamp format.');
    END IF;
    BEGIN
      v_lc_at := v_lc_at_raw::timestamptz;
    EXCEPTION WHEN others THEN
      RETURN jsonb_build_object('ok', false, 'outcome', 'invalid_timestamp', 'error', 'Invalid life_context_captured_at timestamp value.');
    END;
  END IF;

  -- Ownership check
  IF NOT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = p_profile_id AND user_id = p_user_id
  ) THEN
    RETURN jsonb_build_object('ok', false, 'outcome', 'profile_forbidden', 'error', 'Birth profile not found or access denied.');
  END IF;

  -- Serialize concurrent requests for the exact canonical identity
  v_lock_key := 'wim:' || p_user_id::text || '|' || p_profile_id::text || '|' || v_chart_version || '|' ||
                v_tradition || '|' || v_conventions_hash || '|' || v_subject_key || '|' || p_scope || '|' || v_interval_key;
  PERFORM pg_advisory_xact_lock(hashtextextended(v_lock_key, 0));

  -- Deadlock-safe lock order: users FIRST
  SELECT credits_balance::bigint INTO v_user_balance
  FROM public.users
  WHERE id = p_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'outcome', 'user_not_found', 'error', 'Account not found.');
  END IF;

  -- Row lookup SECOND (FOR UPDATE)
  SELECT * INTO v_existing
  FROM public.subject_interpretations
  WHERE user_id = p_user_id
    AND profile_id = p_profile_id
    AND chart_version = v_chart_version
    AND tradition = v_tradition
    AND conventions_hash = v_conventions_hash
    AND canonical_subject_key = v_subject_key
    AND scope = p_scope
    AND temporal_interval_key = v_interval_key
  FOR UPDATE;

  IF FOUND THEN
    -- Already completed: never regenerate or recharge
    IF v_existing.status = 'ready' THEN
      RETURN jsonb_build_object(
        'ok', true,
        'outcome', 'already_ready',
        'should_generate', false,
        'id', v_existing.id,
        'status', v_existing.status,
        'revision', v_existing.revision,
        'credits_charged', v_existing.credits_charged,
        'original_language', v_existing.original_language,
        'output_format', v_existing.output_format,
        'content_markdown', v_existing.content_markdown
      );
    END IF;

    -- Active in-flight lease: let caller poll cleanly (zero double charge / double LLM)
    IF v_existing.status IN ('queued', 'generating')
       AND v_existing.lease_expires_at IS NOT NULL
       AND v_existing.lease_expires_at > v_now THEN
      RETURN jsonb_build_object(
        'ok', true,
        'outcome', 'already_generating',
        'should_generate', false,
        'id', v_existing.id,
        'status', v_existing.status,
        'revision', v_existing.revision,
        'lease_expires_at', v_existing.lease_expires_at,
        'credits_charged', v_existing.credits_charged
      );
    END IF;

    -- Expired lease on queued/generating: reclaim WITHOUT charging again!
    IF v_existing.status IN ('queued', 'generating') THEN
      UPDATE public.subject_interpretations
      SET status = 'generating',
          lease_owner = p_lease_owner,
          lease_token = p_lease_token,
          lease_expires_at = v_lease_expires,
          attempt_count = COALESCE(v_existing.attempt_count, 0) + 1,
          error_code = NULL,
          error_message_safe = NULL,
          updated_at = v_now
      WHERE id = v_existing.id;

      RETURN jsonb_build_object(
        'ok', true,
        'outcome', 'lease_reclaimed',
        'should_generate', true,
        'id', v_existing.id,
        'status', 'generating',
        'revision', v_existing.revision,
        'attempt_count', COALESCE(v_existing.attempt_count, 0) + 1,
        'lease_token', p_lease_token,
        'lease_expires_at', v_lease_expires,
        'credits_charged', v_existing.credits_charged,
        'is_admin_test_run', v_existing.is_admin_test_run,
        'original_language', v_existing.original_language,
        'output_format', v_existing.output_format
      );
    END IF;

    -- Previously failed or refunded: re-acquire atomically (charge only if non-test & > 0)
    v_interp_id := v_existing.id;
    IF v_charge > 0 THEN
      IF v_user_balance < v_charge THEN
        RETURN jsonb_build_object(
          'ok', false,
          'outcome', 'insufficient_credits',
          'required_credits', v_charge,
          'balance_available', v_user_balance::integer,
          'error', 'Insufficient credits to generate this interpretation.'
        );
      END IF;
      v_next_balance := v_user_balance - v_charge;
      v_debit_ref := v_interp_id::text || ':a' || (COALESCE(v_existing.attempt_count, 0) + 1)::text;
      v_desc := left('What it means: ' || COALESCE(v_subject_label, v_subject_key), 240);

      UPDATE public.users
      SET credits_balance = v_next_balance::integer,
          updated_at = v_now
      WHERE id = p_user_id;

      INSERT INTO public.credit_transactions (
        user_id, amount, balance_after, tx_type, reference_id, description
      ) VALUES (
        p_user_id, -v_charge, v_next_balance::integer, 'subject_interpretation', v_debit_ref, v_desc
      )
      RETURNING id INTO v_charge_tx_id;
    ELSE
      v_next_balance := v_user_balance;
    END IF;

    UPDATE public.subject_interpretations
    SET status = 'generating',
        lease_owner = p_lease_owner,
        lease_token = p_lease_token,
        lease_expires_at = v_lease_expires,
        attempt_count = COALESCE(v_existing.attempt_count, 0) + 1,
        credits_charged = v_charge,
        charge_tx_id = v_charge_tx_id,
        debit_reference_id = v_debit_ref,
        refund_tx_id = NULL,
        refund_reference_id = NULL,
        refunded_at = NULL,
        is_admin_test_run = v_is_test,
        error_code = NULL,
        error_message_safe = NULL,
        original_language = v_lang,
        output_format = v_format,
        subject_label = COALESCE(v_subject_label, subject_label),
        subject_summary = COALESCE(v_subject_summary, subject_summary),
        life_context_hash = COALESCE(v_lc_hash, life_context_hash),
        life_context_captured_at = COALESCE(v_lc_at, life_context_captured_at),
        updated_at = v_now
    WHERE id = v_interp_id;

    RETURN jsonb_build_object(
      'ok', true,
      'outcome', 'reacquired',
      'should_generate', true,
      'id', v_interp_id,
      'status', 'generating',
      'revision', v_existing.revision,
      'attempt_count', COALESCE(v_existing.attempt_count, 0) + 1,
      'lease_token', p_lease_token,
      'lease_expires_at', v_lease_expires,
      'credits_charged', v_charge,
      'charge_tx_id', v_charge_tx_id,
      'balance_after', v_next_balance::integer,
      'is_admin_test_run', v_is_test,
      'original_language', v_lang,
      'output_format', v_format
    );
  END IF;

  -- Brand new row: validate balance, debit + insert atomically in ONE transaction
  IF v_charge > 0 THEN
    IF v_user_balance < v_charge THEN
      RETURN jsonb_build_object(
        'ok', false,
        'outcome', 'insufficient_credits',
        'required_credits', v_charge,
        'balance_available', v_user_balance::integer,
        'error', 'Insufficient credits to generate this interpretation.'
      );
    END IF;
    v_next_balance := v_user_balance - v_charge;
  ELSE
    v_next_balance := v_user_balance;
  END IF;

  v_interp_id := gen_random_uuid();

  IF v_charge > 0 THEN
    v_debit_ref := v_interp_id::text || ':a1';
    v_desc := left('What it means: ' || COALESCE(v_subject_label, v_subject_key), 240);

    UPDATE public.users
    SET credits_balance = v_next_balance::integer,
        updated_at = v_now
    WHERE id = p_user_id;

    INSERT INTO public.credit_transactions (
      user_id, amount, balance_after, tx_type, reference_id, description
    ) VALUES (
      p_user_id, -v_charge, v_next_balance::integer, 'subject_interpretation', v_debit_ref, v_desc
    )
    RETURNING id INTO v_charge_tx_id;
  END IF;

  INSERT INTO public.subject_interpretations (
    id, user_id, profile_id, chart_version, tradition, conventions_hash,
    canonical_subject_key, scope, temporal_interval_key,
    subject_label, subject_summary,
    status, revision, lease_owner, lease_token, lease_expires_at, attempt_count,
    credits_charged, charge_tx_id, debit_reference_id, is_admin_test_run,
    temporal_start, temporal_end_excl,
    life_context_hash, life_context_captured_at,
    original_language, output_format,
    created_at, updated_at
  ) VALUES (
    v_interp_id, p_user_id, p_profile_id, v_chart_version, v_tradition, v_conventions_hash,
    v_subject_key, p_scope, v_interval_key,
    v_subject_label, v_subject_summary,
    'generating', 1, p_lease_owner, p_lease_token, v_lease_expires, 1,
    v_charge, v_charge_tx_id, v_debit_ref, v_is_test,
    v_temp_start, v_temp_end,
    v_lc_hash, v_lc_at,
    v_lang, v_format,
    v_now, v_now
  );

  RETURN jsonb_build_object(
    'ok', true,
    'outcome', 'acquired',
    'should_generate', true,
    'id', v_interp_id,
    'status', 'generating',
    'revision', 1,
    'attempt_count', 1,
    'lease_token', p_lease_token,
    'lease_expires_at', v_lease_expires,
    'credits_charged', v_charge,
    'charge_tx_id', v_charge_tx_id,
    'balance_after', v_next_balance::integer,
    'is_admin_test_run', v_is_test,
    'original_language', v_lang,
    'output_format', v_format
  );
END;
$$;

REVOKE ALL ON FUNCTION public.acquire_subject_interpretation_atomic(
  uuid, uuid, text, text, text, text, text, text, integer, boolean, text, text, text, text, integer, jsonb
) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.acquire_subject_interpretation_atomic(
  uuid, uuid, text, text, text, text, text, text, integer, boolean, text, text, text, text, integer, jsonb
) TO service_role;

-- ============================================================================
-- 5. Atomic RPC: refund_subject_interpretation_atomic
--    Mirrors Migration 057 `refund_report_order_atomic`:
--    - Deadlock-safe lock order: users FIRST, subject_interpretations SECOND.
--    - Stale-worker fencing (lease_token + attempt_count).
--    - Verifies exact debit transaction in `public.credit_transactions` + refundable cap.
--    - Marks refunded AND restores credits in ONE atomic transaction (zero crash gap).
--    - Idempotent on repeat invocations.
-- ============================================================================
CREATE OR REPLACE FUNCTION public.refund_subject_interpretation_atomic(
  p_interpretation_id uuid,
  p_reason text DEFAULT NULL,
  p_error_code text DEFAULT NULL,
  p_expected_lease_token text DEFAULT NULL,
  p_expected_attempt_count integer DEFAULT NULL,
  p_is_admin_override boolean DEFAULT false,
  p_actor_id uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_now timestamptz := now();
  v_user_id uuid;
  v_user_balance bigint;
  v_next_balance bigint;
  v_row public.subject_interpretations%ROWTYPE;
  v_amount integer;
  v_verified_debit_abs bigint := 0;
  v_already_refunded bigint := 0;
  v_refund_tx_id uuid := NULL;
  v_refund_ref text;
  v_reason text := left(btrim(COALESCE(NULLIF(p_reason, ''), 'Automatic refund: Interpretation generation failed')), 400);
  v_err_code text := NULLIF(left(btrim(COALESCE(p_error_code, '')), 80), '');
  v_is_admin_override boolean := COALESCE(p_is_admin_override, false);
  v_is_lease_live boolean := false;
  v_desc text;
BEGIN
  IF p_interpretation_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'outcome', 'invalid_id', 'error', 'Interpretation ID is required.');
  END IF;

  IF v_is_admin_override AND p_actor_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'outcome', 'admin_actor_required', 'error', 'Admin actor UUID is required for refund overrides.');
  END IF;

  SELECT user_id INTO v_user_id
  FROM public.subject_interpretations
  WHERE id = p_interpretation_id;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'outcome', 'not_found', 'id', p_interpretation_id);
  END IF;

  -- Deadlock-safe lock order: users FIRST
  SELECT credits_balance::bigint INTO v_user_balance
  FROM public.users
  WHERE id = v_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'outcome', 'user_not_found', 'id', p_interpretation_id);
  END IF;

  -- Target row SECOND
  SELECT * INTO v_row
  FROM public.subject_interpretations
  WHERE id = p_interpretation_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'outcome', 'not_found', 'id', p_interpretation_id);
  END IF;

  IF v_row.user_id <> v_user_id THEN
    RAISE EXCEPTION 'Interpretation ownership changed concurrently (id %)', p_interpretation_id
      USING ERRCODE = '40001';
  END IF;

  IF v_row.refunded_at IS NOT NULL OR v_row.status = 'refunded' THEN
    RETURN jsonb_build_object(
      'ok', true,
      'outcome', 'already_refunded',
      'id', p_interpretation_id,
      'refunded_at', v_row.refunded_at,
      'refund_tx_id', v_row.refund_tx_id,
      'credits_refunded', 0
    );
  END IF;

  IF COALESCE(v_row.recovery_hold, false) = true AND NOT v_is_admin_override THEN
    RETURN jsonb_build_object('ok', false, 'outcome', 'recovery_hold_active', 'id', p_interpretation_id);
  END IF;

  IF v_row.status = 'ready' AND NOT v_is_admin_override THEN
    RETURN jsonb_build_object('ok', false, 'outcome', 'already_ready', 'id', p_interpretation_id, 'error', 'Completed interpretations cannot be refunded automatically.');
  END IF;

  IF NOT v_is_admin_override THEN
    IF p_expected_lease_token IS NOT NULL AND v_row.lease_token IS DISTINCT FROM p_expected_lease_token THEN
      RETURN jsonb_build_object('ok', false, 'outcome', 'stale_lease_token', 'id', p_interpretation_id);
    END IF;
    IF p_expected_attempt_count IS NOT NULL AND COALESCE(v_row.attempt_count, 0) <> p_expected_attempt_count THEN
      RETURN jsonb_build_object('ok', false, 'outcome', 'stale_attempt_count', 'id', p_interpretation_id);
    END IF;

    v_is_lease_live := v_row.lease_expires_at IS NOT NULL AND v_row.lease_expires_at > v_now;
    IF v_row.status IN ('queued', 'generating')
       AND v_is_lease_live
       AND p_expected_lease_token IS NULL THEN
      RETURN jsonb_build_object('ok', false, 'outcome', 'currently_processing', 'id', p_interpretation_id);
    END IF;
  END IF;

  v_amount := CASE WHEN COALESCE(v_row.is_admin_test_run, false) THEN 0 ELSE GREATEST(0, COALESCE(v_row.credits_charged, 0)) END;
  v_next_balance := v_user_balance;

  IF v_amount > 0 THEN
    -- Verify exact debit transaction in ledger before restoring any credit
    SELECT abs(ct.amount::bigint)
    INTO v_verified_debit_abs
    FROM public.credit_transactions ct
    WHERE ct.id = v_row.charge_tx_id
      AND ct.user_id = v_user_id
      AND ct.tx_type = 'subject_interpretation'
      AND ct.amount < 0
      AND (
        v_row.debit_reference_id IS NULL
        OR ct.reference_id = v_row.debit_reference_id
      );

    IF NOT FOUND OR COALESCE(v_verified_debit_abs, 0) <= 0 THEN
      RETURN jsonb_build_object(
        'ok', false,
        'outcome', 'debit_unverified',
        'id', p_interpretation_id,
        'error', 'Original interpretation debit could not be verified.'
      );
    END IF;

    v_refund_ref := COALESCE(v_row.debit_reference_id, p_interpretation_id::text) || ':refund';

    SELECT COALESCE(SUM(ct.amount::bigint), 0)
    INTO v_already_refunded
    FROM public.credit_transactions ct
    WHERE ct.user_id = v_user_id
      AND ct.tx_type = 'refund'
      AND ct.amount > 0
      AND ct.reference_id = v_refund_ref;

    IF v_amount::bigint > GREATEST(0, v_verified_debit_abs - v_already_refunded) THEN
      RETURN jsonb_build_object(
        'ok', false,
        'outcome', 'debit_cap_exceeded',
        'id', p_interpretation_id,
        'error', 'Refund amount exceeds remaining verified debit.'
      );
    END IF;

    v_next_balance := v_user_balance + v_amount;
    IF v_next_balance > 2147483647 THEN
      RAISE EXCEPTION 'Credits balance overflow while refunding interpretation %', p_interpretation_id
        USING ERRCODE = '22003';
    END IF;

    v_desc := left(
      CASE
        WHEN v_is_admin_override THEN 'Admin refund [actor=' || p_actor_id::text || ']: ' || v_reason
        ELSE 'Automatic refund: ' || v_reason
      END,
      300
    );

    UPDATE public.users
    SET credits_balance = v_next_balance::integer,
        updated_at = v_now
    WHERE id = v_user_id;

    INSERT INTO public.credit_transactions (
      user_id, amount, balance_after, tx_type, reference_id, description
    ) VALUES (
      v_user_id, v_amount, v_next_balance::integer, 'refund', v_refund_ref, v_desc
    )
    RETURNING id INTO v_refund_tx_id;
  END IF;

  UPDATE public.subject_interpretations
  SET status = CASE WHEN v_amount > 0 THEN 'refunded' ELSE 'failed' END,
      refunded_at = CASE WHEN v_amount > 0 THEN v_now ELSE refunded_at END,
      refund_tx_id = COALESCE(v_refund_tx_id, refund_tx_id),
      refund_reference_id = COALESCE(v_refund_ref, refund_reference_id),
      error_code = COALESCE(v_err_code, error_code),
      error_message_safe = v_reason,
      lease_owner = NULL,
      lease_token = NULL,
      lease_expires_at = NULL,
      updated_at = v_now
  WHERE id = p_interpretation_id;

  RETURN jsonb_build_object(
    'ok', true,
    'outcome', CASE WHEN v_amount > 0 THEN 'refunded' ELSE 'zero_charge_marked_failed' END,
    'id', p_interpretation_id,
    'refund_tx_id', v_refund_tx_id,
    'credits_refunded', v_amount,
    'balance_after', v_next_balance::integer,
    'refunded_at', CASE WHEN v_amount > 0 THEN v_now ELSE NULL END
  );
END;
$$;

REVOKE ALL ON FUNCTION public.refund_subject_interpretation_atomic(
  uuid, text, text, text, integer, boolean, uuid
) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.refund_subject_interpretation_atomic(
  uuid, text, text, text, integer, boolean, uuid
) TO service_role;

-- ============================================================================
-- 6. Atomic RPC: acquire_interpretation_translation_lock_atomic
--    Prevents duplicate concurrent paid AI translation calls for the same
--    (interpretation_id, revision, language_slug) and reclaims expired leases.
-- ============================================================================
CREATE OR REPLACE FUNCTION public.acquire_interpretation_translation_lock_atomic(
  p_interpretation_id uuid,
  p_user_id uuid,
  p_revision integer,
  p_language_slug text,
  p_lease_token text,
  p_lease_ttl_sec integer DEFAULT 90
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_now timestamptz := now();
  v_lang text := btrim(COALESCE(p_language_slug, ''));
  v_ttl_sec integer := LEAST(GREATEST(COALESCE(p_lease_ttl_sec, 90), 20), 300);
  v_lease_expires timestamptz := v_now + make_interval(secs => v_ttl_sec);
  v_existing public.subject_interpretation_translations%ROWTYPE;
  v_parent_user_id uuid;
  v_parent_status text;
  v_parent_revision integer;
  v_id uuid;
BEGIN
  IF p_interpretation_id IS NULL OR p_user_id IS NULL OR v_lang = '' OR COALESCE(p_revision, 0) < 1 THEN
    RETURN jsonb_build_object('ok', false, 'outcome', 'invalid_args', 'error', 'Invalid translation lock arguments.');
  END IF;

  PERFORM pg_advisory_xact_lock(
    hashtextextended('wim_tr:' || p_interpretation_id::text || '|' || p_revision::text || '|' || lower(v_lang), 0)
  );

  SELECT user_id, status, revision
  INTO v_parent_user_id, v_parent_status, v_parent_revision
  FROM public.subject_interpretations
  WHERE id = p_interpretation_id
  FOR SHARE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'outcome', 'not_found', 'error', 'Parent interpretation not found.');
  END IF;

  IF v_parent_user_id <> p_user_id THEN
    RETURN jsonb_build_object('ok', false, 'outcome', 'forbidden', 'error', 'Access denied.');
  END IF;

  IF v_parent_status <> 'ready' THEN
    RETURN jsonb_build_object('ok', false, 'outcome', 'not_ready', 'error', 'Interpretation is not ready for translation.');
  END IF;

  IF v_parent_revision <> p_revision THEN
    RETURN jsonb_build_object('ok', false, 'outcome', 'revision_mismatch', 'error', 'Interpretation revision mismatch.');
  END IF;

  SELECT * INTO v_existing
  FROM public.subject_interpretation_translations
  WHERE interpretation_id = p_interpretation_id
    AND revision = p_revision
    AND language_slug = v_lang
  FOR UPDATE;

  IF FOUND THEN
    IF v_existing.user_id <> p_user_id THEN
      RETURN jsonb_build_object('ok', false, 'outcome', 'forbidden', 'error', 'Access denied.');
    END IF;

    IF v_existing.status = 'ready' AND v_existing.translated_markdown IS NOT NULL THEN
      RETURN jsonb_build_object(
        'ok', true,
        'outcome', 'cached',
        'should_translate', false,
        'id', v_existing.id,
        'status', 'ready',
        'translated_markdown', v_existing.translated_markdown,
        'dir', v_existing.dir,
        'model_used', v_existing.model_used
      );
    END IF;

    IF v_existing.status = 'generating'
       AND v_existing.lease_expires_at IS NOT NULL
       AND v_existing.lease_expires_at > v_now THEN
      RETURN jsonb_build_object(
        'ok', true,
        'outcome', 'in_progress',
        'should_translate', false,
        'id', v_existing.id,
        'status', 'generating',
        'lease_expires_at', v_existing.lease_expires_at
      );
    END IF;

    UPDATE public.subject_interpretation_translations
    SET status = 'generating',
        lease_token = p_lease_token,
        lease_expires_at = v_lease_expires,
        error_message_safe = NULL,
        updated_at = v_now
    WHERE id = v_existing.id;

    RETURN jsonb_build_object(
      'ok', true,
      'outcome', 'lease_reclaimed',
      'should_translate', true,
      'id', v_existing.id,
      'status', 'generating',
      'lease_token', p_lease_token,
      'lease_expires_at', v_lease_expires
    );
  END IF;

  INSERT INTO public.subject_interpretation_translations (
    interpretation_id, user_id, revision, language_slug,
    status, lease_token, lease_expires_at,
    created_at, updated_at
  ) VALUES (
    p_interpretation_id, p_user_id, p_revision, v_lang,
    'generating', p_lease_token, v_lease_expires,
    v_now, v_now
  )
  RETURNING id INTO v_id;

  RETURN jsonb_build_object(
    'ok', true,
    'outcome', 'acquired',
    'should_translate', true,
    'id', v_id,
    'status', 'generating',
    'lease_token', p_lease_token,
    'lease_expires_at', v_lease_expires
  );
END;
$$;

REVOKE ALL ON FUNCTION public.acquire_interpretation_translation_lock_atomic(
  uuid, uuid, integer, text, text, integer
) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.acquire_interpretation_translation_lock_atomic(
  uuid, uuid, integer, text, text, integer
) TO service_role;
