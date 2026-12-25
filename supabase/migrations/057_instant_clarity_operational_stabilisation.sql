-- ============================================================================
-- Migration 057: Instant Clarity Operational Stabilisation
-- Forward-only additive migration. ZERO edits to migrations 001–056.
--
-- Scope:
--   1. Extend report_orders status CHECK constraint to include 'cancelled'
--   2. Add durable dispatch-tracking, cancellation, refund-request, and
--      immutable unique consultation_ref columns on public.report_orders
--   3. Collision-safe, immutable consultation_ref trigger (expands deterministically
--      across full UUID hex before random fallback so valid orders never fail)
--      + safe NULL-only backfill without altering execution/hold/refund state
--   4. Add targeted partial index for undispatched queued reconciliation
--   5. Provision ONE dedicated canonical Custom Consultation template row in
--      public.report_catalog with non-restrictive adaptive CI/TI defaults
--      (never repurposes existing packages; idempotent)
--   6. Add shared service_role-only public.verify_report_order_debit(...) helper
--      enforcing ownership, tx_type = 'report_order', authoritative order/batch
--      association, actual negative debit, and cumulative sibling + ledger cap
--   7. Add deadlock-safe, service_role-only public.cancel_report_order_atomic(...)
--   8. Upgrade public.refund_report_order_atomic(...) (drops exact 5-arg overload
--      to prevent PostgREST PGRST203 ambiguity; preserves 5-arg named-param compat)
--      to independently enforce verified-debit checks, recovery_hold, active
--      execution safeguards, stale-worker fencing, immutable completed orders,
--      and auditable admin override (requires p_is_admin_override + p_actor_id)
--
-- Safety guarantees:
--   - Does NOT retry, recover, cancel, refund, or release recovery_hold on ANY
--     existing production order (including 9b7c4cbf-01ba-484a-908c-be9ef4db3934
--     and 14ce9d8f-3d71-4dc9-905d-b72d83c2c04b).
--   - Preserves all Migration 051/053/055 wallet locks and RLS policies.
--   - Client write privileges remain revoked; all RPCs/helpers are service_role-only.
-- ============================================================================

BEGIN;

-- ----------------------------------------------------------------------------
-- 1. Extend public.report_orders status CHECK constraint to include 'cancelled'
-- ----------------------------------------------------------------------------
DO $$
DECLARE
  v_con record;
BEGIN
  FOR v_con IN
    SELECT conname
    FROM pg_constraint
    WHERE conrelid = 'public.report_orders'::regclass
      AND contype = 'c'
      AND pg_get_constraintdef(oid) ILIKE '%status%'
      AND pg_get_constraintdef(oid) ILIKE '%queued%'
      AND pg_get_constraintdef(oid) ILIKE '%generating_pdf%'
  LOOP
    EXECUTE format('ALTER TABLE public.report_orders DROP CONSTRAINT IF EXISTS %I', v_con.conname);
  END LOOP;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'report_orders_status_check'
      AND conrelid = 'public.report_orders'::regclass
  ) THEN
    ALTER TABLE public.report_orders
      ADD CONSTRAINT report_orders_status_check
      CHECK (
        status IN ('queued', 'processing', 'generating_pdf', 'completed', 'failed', 'cancelled')
      );
  END IF;
END $$;

-- ----------------------------------------------------------------------------
-- 2. Add dispatch tracking, cancellation, refund-request & consultation_ref
-- ----------------------------------------------------------------------------
ALTER TABLE public.report_orders
  ADD COLUMN IF NOT EXISTS consultation_ref text,
  ADD COLUMN IF NOT EXISTS cancelled_at timestamptz,
  ADD COLUMN IF NOT EXISTS cancellation_reason text,
  ADD COLUMN IF NOT EXISTS dispatch_state text,
  ADD COLUMN IF NOT EXISTS dispatch_attempts integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS dispatch_last_attempt_at timestamptz,
  ADD COLUMN IF NOT EXISTS dispatch_last_error text,
  ADD COLUMN IF NOT EXISTS refund_request_status text,
  ADD COLUMN IF NOT EXISTS refund_requested_at timestamptz,
  ADD COLUMN IF NOT EXISTS refund_request_reason text;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'report_orders_dispatch_state_check'
      AND conrelid = 'public.report_orders'::regclass
  ) THEN
    ALTER TABLE public.report_orders
      ADD CONSTRAINT report_orders_dispatch_state_check
      CHECK (
        dispatch_state IS NULL
        OR dispatch_state IN ('pending', 'sending', 'sent', 'failed', 'local_fallback')
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'report_orders_dispatch_attempts_check'
      AND conrelid = 'public.report_orders'::regclass
  ) THEN
    ALTER TABLE public.report_orders
      ADD CONSTRAINT report_orders_dispatch_attempts_check
      CHECK (dispatch_attempts >= 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'report_orders_refund_request_status_check'
      AND conrelid = 'public.report_orders'::regclass
  ) THEN
    ALTER TABLE public.report_orders
      ADD CONSTRAINT report_orders_refund_request_status_check
      CHECK (
        refund_request_status IS NULL
        OR refund_request_status IN ('requested', 'under_review', 'approved', 'declined')
      );
  END IF;
END $$;

COMMENT ON COLUMN public.report_orders.consultation_ref IS
  'Immutable unique customer-facing consultation reference derived from report_orders.id (CC-<12+ uppercase hex>, collision-safe).';
COMMENT ON COLUMN public.report_orders.dispatch_state IS
  'Durable queue dispatch outcome: pending, sending, sent, failed, or local_fallback (NULL for pre-057 orders).';
COMMENT ON COLUMN public.report_orders.cancelled_at IS
  'Timestamp when the order was safely cancelled (NULL unless status = cancelled).';
COMMENT ON COLUMN public.report_orders.refund_request_status IS
  'Customer support refund-request status for completed/held/unverified-debit orders.';

-- ----------------------------------------------------------------------------
-- 3. Collision-safe, immutable consultation_ref trigger & unique index
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.derive_consultation_ref(p_order_id uuid)
RETURNS text
LANGUAGE sql
IMMUTABLE
STRICT
AS $$
  SELECT 'CC-' || upper(left(replace(p_order_id::text, '-', ''), 12));
$$;

CREATE OR REPLACE FUNCTION public.enforce_report_order_consultation_ref()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_raw_hex text;
  v_candidate text;
  v_attempt integer := 0;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    -- Strict immutability once assigned
    IF OLD.consultation_ref IS NOT NULL AND NEW.consultation_ref IS DISTINCT FROM OLD.consultation_ref THEN
      RAISE EXCEPTION 'consultation_ref (%) is immutable and cannot be changed', OLD.consultation_ref
        USING ERRCODE = '55000';
    END IF;
    IF OLD.consultation_ref IS NOT NULL THEN
      RETURN NEW;
    END IF;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.id IS NULL THEN
      NEW.id := gen_random_uuid();
    END IF;
    IF NEW.dispatch_state IS NULL AND COALESCE(NEW.status, 'queued') = 'queued' THEN
      NEW.dispatch_state := 'pending';
    END IF;
  END IF;

  v_raw_hex := upper(replace(NEW.id::text, '-', ''));

  IF NEW.consultation_ref IS NULL OR btrim(NEW.consultation_ref) = '' THEN
    v_candidate := 'CC-' || left(v_raw_hex, 12);
  ELSE
    v_candidate := btrim(NEW.consultation_ref);
  END IF;

  -- Resolve any theoretical prefix collision without failing a valid order:
  -- 1) Expand deterministically across full 32-char UUID hex (16, 20, 24, 28, 32)
  -- 2) Final fallback appends random uppercase hex bytes from gen_random_uuid()
  WHILE EXISTS (
    SELECT 1
    FROM public.report_orders ro
    WHERE ro.consultation_ref = v_candidate
      AND ro.id <> NEW.id
  ) LOOP
    v_attempt := v_attempt + 1;
    IF v_attempt <= 5 THEN
      v_candidate := 'CC-' || left(v_raw_hex, LEAST(32, 12 + v_attempt * 4));
    ELSIF v_attempt <= 15 THEN
      v_candidate := 'CC-' || left(v_raw_hex, 12) || '-' || upper(left(replace(gen_random_uuid()::text, '-', ''), 6));
    ELSE
      RAISE EXCEPTION 'Unable to allocate unique consultation_ref for order %', NEW.id
        USING ERRCODE = '55000';
    END IF;
  END LOOP;

  NEW.consultation_ref := v_candidate;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.derive_consultation_ref(uuid)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.derive_consultation_ref(uuid)
  TO service_role;

REVOKE ALL ON FUNCTION public.enforce_report_order_consultation_ref()
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.enforce_report_order_consultation_ref()
  TO service_role;

DROP TRIGGER IF EXISTS trg_enforce_report_order_consultation_ref
  ON public.report_orders;
CREATE TRIGGER trg_enforce_report_order_consultation_ref
  BEFORE INSERT OR UPDATE ON public.report_orders
  FOR EACH ROW
  EXECUTE PROCEDURE public.enforce_report_order_consultation_ref();

CREATE UNIQUE INDEX IF NOT EXISTS idx_report_orders_consultation_ref_unique
  ON public.report_orders (consultation_ref)
  WHERE consultation_ref IS NOT NULL;

-- Backfill consultation_ref ONLY where NULL (trigger handles any prefix collision cleanly;
-- leaves status, leases, holds, and financial columns untouched)
UPDATE public.report_orders
SET consultation_ref = public.derive_consultation_ref(id)
WHERE consultation_ref IS NULL;

-- Targeted partial index for undispatched queued order reconciliation
CREATE INDEX IF NOT EXISTS idx_report_orders_undispatched_scan
  ON public.report_orders (status, dispatch_state, created_at ASC)
  WHERE status = 'queued' AND recovery_hold = false AND lease_expires_at IS NULL;

-- ----------------------------------------------------------------------------
-- 4. Provision dedicated canonical Custom Consultation template (idempotent)
--    Uses non-restrictive adaptive CI/TI configuration:
--      - Does NOT hardcode domain, sheetMode, includeTemporal, or traditionMode
--        so resolveEffectiveInstantClarityConfig() inherits global adaptive
--        settings and the order's actual astrology_mode ('vedic' | 'western').
--      - Does NOT pin modifiers or force unnecessary vargas/houses/KP cusps/
--        karakas/timing stack onto arbitrary custom questions.
--    Server-side pricing remains controlled by platform_settings
--    (default $5 single-chart / 5000 units, $10 dual-chart / 10000 units).
-- ----------------------------------------------------------------------------
INSERT INTO public.report_catalog (
  slug,
  name,
  category,
  short_description,
  long_description,
  price_credits,
  sort_order,
  is_active,
  prompt_chain_json,
  topic_id,
  customer_question,
  alt_questions_json,
  is_featured,
  is_custom_order_template,
  requires_synastry,
  about_markdown,
  deliverables_json,
  methodology_markdown,
  artwork_url,
  intake_schema_json,
  important_note_markdown,
  complementary_slugs_json,
  internal_profile_tier,
  ci_config_json,
  verification_config_json,
  source_playbook_ids_json,
  delivery_copy,
  estimated_duration_label
)
SELECT
  'custom-consultation-template',
  'Custom Consultation',
  'Custom',
  'A tailored astrological investigation built around your specific situation, context, and questions.',
  'Submit your own context and up to five focused questions for a bespoke single-chart or dual-chart investigation grounded in your activated birth chart data and independent verification.',
  5000,
  999,
  true,
  '[]'::jsonb,
  NULL,
  'Ask your own question with full personal context.',
  '[]'::jsonb,
  false,
  true,
  false,
  'This canonical template backs custom single-chart and dual-chart Instant Clarity consultations. Effective checkout pricing is governed dynamically by server platform settings (single-chart and dual-chart rates).',
  '[{"id":"direct_answers","title":"Direct Answers to Your Questions","description":"Focused, evidence-grounded responses addressing each question you submitted.","required_for_verifier":true},{"id":"chart_drivers","title":"Primary Chart Drivers & Evidence","description":"Relevant chart placements and structural strengths vs constraints kept strictly separate.","required_for_verifier":true},{"id":"practical_guidance","title":"Practical Context & Next Steps","description":"Grounded real-world considerations and relevant timing observations when applicable to your question.","required_for_verifier":true}]'::jsonb,
  'Uses the adaptive Consultation Intelligence prompt pipeline governed by global platform settings, strict tradition separation (Vedic Sidereal or Western Tropical), and mandatory independent verification and AutoCorrect before delivery. Does not fabricate event probabilities or collapsed composite scores.',
  NULL,
  '[]'::jsonb,
  'Astrological guidance complements — and never replaces — medical, legal, financial, or safety advice.',
  '[]'::jsonb,
  'standard',
  '{"domain":null,"pinnedModifiers":[],"reportPromptSlugs":[],"requiredVargas":[],"requiredHouses":[],"requiredKpCusps":[],"requiredKarakas":[],"requiresTimingStack":false,"executionStrategy":"unified","specialistModifiers":[],"investigativeInstructions":"Tailor one unified, decisive, and epistemically honest investigation directly to the seeker''s submitted context and numbered questions. Preserve strict separation between Support and Constraint factors, never invent probability percentages or collapsed composite scores, and respect Desh-Kaal-Patra (place, time, and real-world circumstances). For dual-chart requests, keep Chart A and Chart B strictly isolated before analysing inter-chart interactions."}'::jsonb,
  '{"enabled":true,"requireDeliverableCoverage":true,"autoCorrectEnabled":true,"maxAutoCorrectPasses":1,"blockFabricatedProbabilities":true,"blockCompositeScores":true,"blockFatalismAndDiagnoses":true}'::jsonb,
  '[]'::jsonb,
  'Delivered to Your Analyses with a linked follow-up conversation and downloadable PDF.',
  'A few minutes'
WHERE NOT EXISTS (
  SELECT 1
  FROM public.report_catalog
  WHERE is_custom_order_template = true
)
ON CONFLICT (slug) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 5. Shared Verified-Debit Helper (used identically by cancel + refund RPCs)
--    Validates:
--      - Transaction owner matches order owner
--      - tx_type = 'report_order' (consultation debit only)
--      - amount < 0 (actual debit)
--      - Authoritative association via charge_tx_id (+ reference_id check) OR
--        legacy exact order_id / non-empty charge_reference_id / non-null batch_id
--      - Cumulative refunds across associated sibling orders AND any standalone
--        tx_type = 'refund' rows referencing this order_id / batch_id
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.verify_report_order_debit(
  p_order public.report_orders,
  p_owner_id uuid,
  p_amount integer
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_debit_verified boolean := false;
  v_matched_tx_id uuid := NULL;
  v_matched_ref text := NULL;
  v_verified_debit_abs bigint := 0;
  v_refunded_on_orders bigint := 0;
  v_refunded_on_ledger bigint := 0;
  v_already_refunded bigint := 0;
  v_refundable_cap bigint := 0;
  v_charge_ref_clean text := NULLIF(btrim(p_order.charge_reference_id), '');
BEGIN
  IF p_amount IS NULL OR p_amount <= 0 THEN
    RETURN jsonb_build_object(
      'ok', true,
      'debit_verified', true,
      'verified_debit_abs', 0,
      'already_refunded', 0,
      'refundable_cap', 0
    );
  END IF;

  IF p_order.charge_tx_id IS NOT NULL THEN
    SELECT ct.id, ct.reference_id, abs(ct.amount::bigint)
    INTO v_matched_tx_id, v_matched_ref, v_verified_debit_abs
    FROM public.credit_transactions ct
    WHERE ct.id = p_order.charge_tx_id
      AND ct.user_id = p_owner_id
      AND ct.tx_type = 'report_order'
      AND ct.amount < 0
      AND (
        ct.reference_id = p_order.id::text
        OR (v_charge_ref_clean IS NOT NULL AND ct.reference_id = v_charge_ref_clean)
        OR (p_order.batch_id IS NOT NULL AND ct.reference_id = p_order.batch_id::text)
      );

    IF FOUND AND v_verified_debit_abs > 0 THEN
      v_debit_verified := true;

      SELECT COALESCE(SUM(ro.credits_charged::bigint), 0)
      INTO v_refunded_on_orders
      FROM public.report_orders ro
      WHERE ro.charge_tx_id = v_matched_tx_id
        AND ro.id <> p_order.id
        AND ro.refunded_at IS NOT NULL;

      SELECT COALESCE(SUM(ct.amount::bigint), 0)
      INTO v_refunded_on_ledger
      FROM public.credit_transactions ct
      WHERE ct.user_id = p_owner_id
        AND ct.tx_type = 'refund'
        AND ct.amount > 0
        AND (
          ct.reference_id = p_order.id::text
          OR (v_matched_ref IS NOT NULL AND ct.reference_id = v_matched_ref AND p_order.batch_id IS NOT NULL)
          OR (p_order.batch_id IS NOT NULL AND ct.reference_id = p_order.batch_id::text)
          OR (
            p_order.batch_id IS NOT NULL
            AND ct.reference_id IN (
              SELECT ro2.id::text
              FROM public.report_orders ro2
              WHERE ro2.charge_tx_id = v_matched_tx_id
                AND ro2.refunded_at IS NULL
            )
          )
        );
    END IF;
  ELSE
    -- Legacy pre-053 order fallback (no charge_tx_id FK): exact authoritative references only
    SELECT ct.id, ct.reference_id, abs(ct.amount::bigint)
    INTO v_matched_tx_id, v_matched_ref, v_verified_debit_abs
    FROM public.credit_transactions ct
    WHERE ct.user_id = p_owner_id
      AND ct.tx_type = 'report_order'
      AND ct.amount < 0
      AND (
        ct.reference_id = p_order.id::text
        OR (v_charge_ref_clean IS NOT NULL AND ct.reference_id = v_charge_ref_clean)
        OR (p_order.batch_id IS NOT NULL AND ct.reference_id = p_order.batch_id::text)
      )
    ORDER BY
      CASE WHEN ct.reference_id = p_order.id::text THEN 0 ELSE 1 END ASC,
      ct.created_at DESC
    LIMIT 1;

    IF FOUND AND v_verified_debit_abs > 0 THEN
      v_debit_verified := true;

      IF v_matched_ref = p_order.id::text THEN
        v_refunded_on_orders := 0;
        SELECT COALESCE(SUM(ct.amount::bigint), 0)
        INTO v_refunded_on_ledger
        FROM public.credit_transactions ct
        WHERE ct.user_id = p_owner_id
          AND ct.tx_type = 'refund'
          AND ct.amount > 0
          AND ct.reference_id = p_order.id::text;
      ELSE
        SELECT COALESCE(SUM(ro.credits_charged::bigint), 0)
        INTO v_refunded_on_orders
        FROM public.report_orders ro
        WHERE ro.user_id = p_owner_id
          AND ro.id <> p_order.id
          AND ro.refunded_at IS NOT NULL
          AND (
            (p_order.batch_id IS NOT NULL AND ro.batch_id = p_order.batch_id)
            OR (v_charge_ref_clean IS NOT NULL AND ro.charge_reference_id = v_charge_ref_clean)
          );

        SELECT COALESCE(SUM(ct.amount::bigint), 0)
        INTO v_refunded_on_ledger
        FROM public.credit_transactions ct
        WHERE ct.user_id = p_owner_id
          AND ct.tx_type = 'refund'
          AND ct.amount > 0
          AND (
            ct.reference_id = p_order.id::text
            OR ct.reference_id = v_matched_ref
            OR (
              p_order.batch_id IS NOT NULL
              AND ct.reference_id IN (
                SELECT ro2.id::text
                FROM public.report_orders ro2
                WHERE ro2.user_id = p_owner_id
                  AND ro2.batch_id = p_order.batch_id
                  AND ro2.refunded_at IS NULL
              )
            )
          );
      END IF;
    END IF;
  END IF;

  IF NOT v_debit_verified THEN
    RETURN jsonb_build_object(
      'ok', false,
      'outcome', 'debit_unverified',
      'error', 'We could not automatically verify the original consultation debit (owner, report_order type, order/batch reference, and amount) for this order. No credits were refunded — please contact support with your consultation reference.'
    );
  END IF;

  v_already_refunded := v_refunded_on_orders + v_refunded_on_ledger;
  v_refundable_cap := GREATEST(0, v_verified_debit_abs - v_already_refunded);

  IF p_amount::bigint > v_refundable_cap THEN
    RETURN jsonb_build_object(
      'ok', false,
      'outcome', 'debit_cap_exceeded',
      'verified_debit_abs', v_verified_debit_abs,
      'already_refunded', v_already_refunded,
      'refundable_cap', v_refundable_cap,
      'error', 'Refund amount exceeds the remaining verified consultation debit across associated orders. Please contact support for manual review.'
    );
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'debit_verified', true,
    'charge_tx_id', v_matched_tx_id,
    'matched_reference_id', v_matched_ref,
    'verified_debit_abs', v_verified_debit_abs,
    'already_refunded', v_already_refunded,
    'refundable_cap', v_refundable_cap
  );
END;
$$;

REVOKE ALL ON FUNCTION public.verify_report_order_debit(public.report_orders, uuid, integer)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.verify_report_order_debit(public.report_orders, uuid, integer)
  TO service_role;

-- ----------------------------------------------------------------------------
-- 6. Atomic Cancellation & Verified-Refund RPC (Deadlock-Safe Lock Order)
--    Lock order: 1) public.users FOR UPDATE, 2) public.report_orders FOR UPDATE
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.cancel_report_order_atomic(
  p_order_id uuid,
  p_user_id uuid DEFAULT NULL,
  p_reason text DEFAULT NULL,
  p_allow_stalled boolean DEFAULT true,
  p_allow_processing boolean DEFAULT false,
  p_is_admin boolean DEFAULT false,
  p_cancelled_at timestamptz DEFAULT now()
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_owner_id uuid;
  v_user_balance bigint;
  v_next_balance bigint;
  v_order public.report_orders%ROWTYPE;
  v_amount integer;
  v_refund_tx_id uuid := NULL;
  v_cancelled_at timestamptz := COALESCE(p_cancelled_at, now());
  v_reason text := left(btrim(COALESCE(nullif(p_reason, ''), 'Cancelled by customer before completion')), 500);
  v_is_lease_live boolean := false;
  v_debit_check jsonb;
  v_progress_step text;
  v_desc text;
BEGIN
  IF p_order_id IS NULL THEN
    RETURN jsonb_build_object(
      'ok', false,
      'outcome', 'invalid_order_id',
      'error', 'Order ID is required.'
    );
  END IF;

  -- Step 1: Unlocked lookup for deadlock-safe lock ordering
  SELECT user_id INTO v_owner_id
  FROM public.report_orders
  WHERE id = p_order_id;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'ok', false,
      'outcome', 'not_found',
      'order_id', p_order_id,
      'error', 'Consultation order not found.'
    );
  END IF;

  IF NOT COALESCE(p_is_admin, false) AND (p_user_id IS NULL OR v_owner_id <> p_user_id) THEN
    RETURN jsonb_build_object(
      'ok', false,
      'outcome', 'forbidden',
      'order_id', p_order_id,
      'error', 'You do not have permission to cancel this consultation.'
    );
  END IF;

  -- Step 2: Lock wallet owner row FIRST
  SELECT credits_balance::bigint INTO v_user_balance
  FROM public.users
  WHERE id = v_owner_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'ok', false,
      'outcome', 'user_not_found',
      'order_id', p_order_id,
      'error', 'User account not found.'
    );
  END IF;

  -- Step 3: Lock report_orders row SECOND
  SELECT * INTO v_order
  FROM public.report_orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'ok', false,
      'outcome', 'not_found',
      'order_id', p_order_id,
      'error', 'Consultation order not found.'
    );
  END IF;

  IF v_order.user_id <> v_owner_id THEN
    RAISE EXCEPTION 'Order ownership changed concurrently during cancellation (order %)', p_order_id
      USING ERRCODE = '40001';
  END IF;

  -- Strict terminal/idempotency checks
  IF v_order.status = 'cancelled' THEN
    RETURN jsonb_build_object(
      'ok', false,
      'outcome', 'already_cancelled',
      'order_id', p_order_id,
      'cancelled_at', v_order.cancelled_at,
      'refunded_at', v_order.refunded_at,
      'refund_tx_id', v_order.refund_tx_id,
      'error', 'This consultation has already been cancelled.'
    );
  END IF;

  IF v_order.refunded_at IS NOT NULL THEN
    RETURN jsonb_build_object(
      'ok', false,
      'outcome', 'already_refunded',
      'order_id', p_order_id,
      'refunded_at', v_order.refunded_at,
      'refund_tx_id', v_order.refund_tx_id,
      'error', 'Credits have already been refunded for this consultation.'
    );
  END IF;

  IF v_order.status = 'completed' THEN
    RETURN jsonb_build_object(
      'ok', false,
      'outcome', 'already_completed',
      'order_id', p_order_id,
      'error', 'Completed consultations cannot be cancelled automatically. Please submit a support request if you need assistance.'
    );
  END IF;

  -- Operator recovery-hold protection
  IF COALESCE(v_order.recovery_hold, false) = true AND NOT COALESCE(p_is_admin, false) THEN
    RETURN jsonb_build_object(
      'ok', false,
      'outcome', 'recovery_hold_active',
      'order_id', p_order_id,
      'error', 'This consultation is paused for manual review. Please contact support for assistance.'
    );
  END IF;

  -- Active lease protection (includes queued, processing, generating_pdf)
  v_is_lease_live := v_order.lease_expires_at IS NOT NULL AND v_order.lease_expires_at > now();

  IF v_order.status IN ('processing', 'generating_pdf') AND v_is_lease_live AND NOT COALESCE(p_allow_processing, false) THEN
    RETURN jsonb_build_object(
      'ok', false,
      'outcome', 'currently_processing',
      'order_id', p_order_id,
      'error', 'This consultation is actively processing and cannot be cancelled automatically right now.'
    );
  END IF;

  IF v_order.status IN ('processing', 'generating_pdf') AND NOT v_is_lease_live AND NOT COALESCE(p_allow_stalled, true) THEN
    RETURN jsonb_build_object(
      'ok', false,
      'outcome', 'stalled_review_required',
      'order_id', p_order_id,
      'error', 'This interrupted consultation requires support review before cancellation.'
    );
  END IF;

  IF v_order.status = 'queued' AND v_is_lease_live AND NOT COALESCE(p_allow_processing, false) THEN
    RETURN jsonb_build_object(
      'ok', false,
      'outcome', 'currently_processing',
      'order_id', p_order_id,
      'error', 'This consultation has just started processing and cannot be cancelled automatically.'
    );
  END IF;

  -- Admin test orders cancel cleanly without any wallet mutation
  IF COALESCE(v_order.is_test_order, false) = true THEN
    UPDATE public.report_orders
    SET status = 'cancelled',
        cancelled_at = v_cancelled_at,
        cancellation_reason = v_reason,
        progress_step = 'Cancelled (test order — no credits charged)',
        lease_owner = NULL,
        lease_expires_at = NULL,
        lease_token = NULL,
        stage_key = NULL,
        stage_started_at = NULL,
        cost_is_partial = false
    WHERE id = p_order_id;

    RETURN jsonb_build_object(
      'ok', true,
      'outcome', 'cancelled_test_order',
      'order_id', p_order_id,
      'consultation_ref', v_order.consultation_ref,
      'credits_refunded', 0,
      'cancelled_at', v_cancelled_at,
      'refunded_at', NULL,
      'refund_tx_id', NULL
    );
  END IF;

  v_amount := GREATEST(0, COALESCE(v_order.credits_charged, 0));
  v_next_balance := v_user_balance;

  IF v_amount > 0 THEN
    v_debit_check := public.verify_report_order_debit(v_order, v_owner_id, v_amount);
    IF COALESCE((v_debit_check ->> 'ok')::boolean, false) IS NOT TRUE THEN
      RETURN jsonb_build_object(
        'ok', false,
        'outcome', COALESCE(v_debit_check ->> 'outcome', 'debit_unverified'),
        'order_id', p_order_id,
        'consultation_ref', v_order.consultation_ref,
        'error', COALESCE(v_debit_check ->> 'error', 'Original wallet debit could not be verified.')
      );
    END IF;

    v_next_balance := v_user_balance + v_amount;
    IF v_next_balance > 2147483647 THEN
      RAISE EXCEPTION 'Credits balance overflow while cancelling order %', p_order_id
        USING ERRCODE = '22003';
    END IF;

    v_desc := left(
      CASE
        WHEN COALESCE(p_is_admin, false) THEN 'Cancellation refund (admin): ' || v_reason
        ELSE 'Cancellation refund: ' || v_reason
      END,
      300
    );

    UPDATE public.users
    SET credits_balance = v_next_balance::integer,
        updated_at = now()
    WHERE id = v_owner_id;

    INSERT INTO public.credit_transactions (
      user_id,
      amount,
      balance_after,
      tx_type,
      reference_id,
      description
    )
    VALUES (
      v_owner_id,
      v_amount,
      v_next_balance::integer,
      'refund',
      p_order_id::text,
      v_desc
    )
    RETURNING id INTO v_refund_tx_id;
  END IF;

  v_progress_step := CASE
    WHEN v_amount > 0 THEN 'Cancelled — full balance refunded'
    ELSE 'Cancelled'
  END;

  UPDATE public.report_orders
  SET status = 'cancelled',
      cancelled_at = v_cancelled_at,
      cancellation_reason = v_reason,
      progress_step = v_progress_step,
      error_message = NULL,
      refunded_at = CASE WHEN v_amount > 0 THEN v_cancelled_at ELSE refunded_at END,
      refund_tx_id = CASE WHEN v_amount > 0 THEN v_refund_tx_id ELSE refund_tx_id END,
      recovery_hold = CASE WHEN COALESCE(p_is_admin, false) THEN false ELSE recovery_hold END,
      lease_owner = NULL,
      lease_expires_at = NULL,
      lease_token = NULL,
      stage_key = NULL,
      stage_started_at = NULL,
      cost_is_partial = false
  WHERE id = p_order_id;

  RETURN jsonb_build_object(
    'ok', true,
    'outcome', CASE WHEN v_amount > 0 THEN 'cancelled_and_refunded' ELSE 'cancelled_zero_charge' END,
    'order_id', p_order_id,
    'consultation_ref', v_order.consultation_ref,
    'user_id', v_owner_id,
    'refund_tx_id', v_refund_tx_id,
    'credits_refunded', v_amount,
    'balance_after', v_next_balance::integer,
    'cancelled_at', v_cancelled_at,
    'refunded_at', CASE WHEN v_amount > 0 THEN v_cancelled_at ELSE NULL END
  );
END;
$$;

REVOKE ALL ON FUNCTION public.cancel_report_order_atomic(uuid, uuid, text, boolean, boolean, boolean, timestamptz)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_report_order_atomic(uuid, uuid, text, boolean, boolean, boolean, timestamptz)
  TO service_role;

-- ----------------------------------------------------------------------------
-- 7. Upgrade refund_report_order_atomic with full debit verification,
--    recovery_hold protection, active-execution safeguard, stale-worker fencing,
--    immutable published consultation protection & auditable admin override.
--
--    Drop the exact 5-arg overload from Migration 053 first so PostgREST never
--    raises PGRST203 overload ambiguity; trailing defaulted args preserve full
--    named-parameter compatibility with 5-arg callers.
-- ----------------------------------------------------------------------------
DROP FUNCTION IF EXISTS public.refund_report_order_atomic(uuid, text, text, timestamptz, boolean);

CREATE OR REPLACE FUNCTION public.refund_report_order_atomic(
  p_order_id uuid,
  p_reason text DEFAULT NULL,
  p_progress_step text DEFAULT NULL,
  p_refunded_at timestamptz DEFAULT now(),
  p_allow_completed boolean DEFAULT false,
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
  v_user_id uuid;
  v_user_balance bigint;
  v_next_balance bigint;
  v_order public.report_orders%ROWTYPE;
  v_amount integer;
  v_refund_tx_id uuid := NULL;
  v_refunded_at timestamptz := COALESCE(p_refunded_at, now());
  v_reason text := left(btrim(COALESCE(nullif(p_reason, ''), 'Automatic refund: Research report synthesis failed')), 500);
  v_progress_step text := left(btrim(COALESCE(nullif(p_progress_step, ''), 'Failed — credits refunded automatically')), 240);
  v_is_lease_live boolean := false;
  v_is_admin_override boolean := COALESCE(p_is_admin_override, false);
  v_debit_check jsonb;
  v_desc text;
BEGIN
  IF p_order_id IS NULL THEN
    RETURN jsonb_build_object(
      'ok', false,
      'outcome', 'invalid_order_id',
      'error', 'Order ID is required'
    );
  END IF;

  -- Auditable admin override requires an explicit actor UUID
  IF v_is_admin_override AND p_actor_id IS NULL THEN
    RETURN jsonb_build_object(
      'ok', false,
      'outcome', 'admin_actor_required',
      'order_id', p_order_id,
      'error', 'Explicit administrator actor ID is required for refund overrides.'
    );
  END IF;

  SELECT user_id INTO v_user_id
  FROM public.report_orders
  WHERE id = p_order_id;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'ok', false,
      'outcome', 'not_found',
      'order_id', p_order_id
    );
  END IF;

  -- Deadlock-safe lock order: users FIRST, report_orders SECOND
  SELECT credits_balance::bigint INTO v_user_balance
  FROM public.users
  WHERE id = v_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'ok', false,
      'outcome', 'user_not_found',
      'order_id', p_order_id,
      'user_id', v_user_id
    );
  END IF;

  SELECT * INTO v_order
  FROM public.report_orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'ok', false,
      'outcome', 'not_found',
      'order_id', p_order_id
    );
  END IF;

  IF v_order.user_id <> v_user_id THEN
    RAISE EXCEPTION 'Order ownership changed concurrently during refund (order %)', p_order_id
      USING ERRCODE = '40001';
  END IF;

  IF COALESCE(v_order.is_test_order, false) = true THEN
    RETURN jsonb_build_object(
      'ok', false,
      'outcome', 'test_order_blocked',
      'order_id', p_order_id,
      'error', 'Admin test orders are credit-free and cannot be refunded.'
    );
  END IF;

  IF v_order.refunded_at IS NOT NULL THEN
    RETURN jsonb_build_object(
      'ok', false,
      'outcome', 'already_refunded',
      'order_id', p_order_id,
      'refunded_at', v_order.refunded_at,
      'refund_tx_id', v_order.refund_tx_id,
      'error', 'Credits have already been refunded for this order.'
    );
  END IF;

  -- Independent recovery-hold protection (cannot be bypassed by automatic/worker callers)
  IF COALESCE(v_order.recovery_hold, false) = true AND NOT v_is_admin_override THEN
    RETURN jsonb_build_object(
      'ok', false,
      'outcome', 'recovery_hold_active',
      'order_id', p_order_id,
      'error', 'Order is on recovery_hold and cannot be refunded without an explicit auditable administrator override.'
    );
  END IF;

  -- Protect cancelled orders from automatic failure overwrite
  IF v_order.status = 'cancelled' AND NOT v_is_admin_override THEN
    RETURN jsonb_build_object(
      'ok', false,
      'outcome', 'already_cancelled',
      'order_id', p_order_id,
      'cancelled_at', v_order.cancelled_at,
      'error', 'Order was cancelled and cannot be modified by automatic failure handling.'
    );
  END IF;

  -- Protect immutable published consultations (requires explicit auditable admin override + allow_completed)
  IF v_order.status = 'completed' AND NOT (COALESCE(p_allow_completed, false) AND v_is_admin_override) THEN
    RETURN jsonb_build_object(
      'ok', false,
      'outcome', 'already_completed',
      'order_id', p_order_id,
      'error', 'Published completed consultations are immutable and require an explicit auditable administrator override to refund.'
    );
  END IF;

  -- Stale-worker fencing (for non-override worker callers)
  IF NOT v_is_admin_override THEN
    IF p_expected_lease_token IS NOT NULL AND v_order.lease_token IS DISTINCT FROM p_expected_lease_token THEN
      RETURN jsonb_build_object(
        'ok', false,
        'outcome', 'stale_lease_token',
        'order_id', p_order_id,
        'error', 'Worker lease token no longer matches current lease owner; aborting stale refund.'
      );
    END IF;

    IF p_expected_attempt_count IS NOT NULL AND COALESCE(v_order.attempt_count, 0) <> p_expected_attempt_count THEN
      RETURN jsonb_build_object(
        'ok', false,
        'outcome', 'stale_attempt_count',
        'order_id', p_order_id,
        'error', 'Worker attempt count no longer matches current order state; aborting stale refund.'
      );
    END IF;

    -- Active-execution safeguard when caller is NOT presenting the active lease token
    v_is_lease_live := v_order.lease_expires_at IS NOT NULL AND v_order.lease_expires_at > now();
    IF v_order.status IN ('queued', 'processing', 'generating_pdf')
       AND v_is_lease_live
       AND p_expected_lease_token IS NULL THEN
      RETURN jsonb_build_object(
        'ok', false,
        'outcome', 'currently_processing',
        'order_id', p_order_id,
        'error', 'Order currently holds an active execution lease and cannot be refunded without lease fencing or explicit administrator override.'
      );
    END IF;
  END IF;

  v_amount := GREATEST(0, COALESCE(v_order.credits_charged, 0));
  v_next_balance := v_user_balance;

  IF v_amount > 0 THEN
    -- Identical verified-debit check across cancellation, automatic refund, and admin refund
    v_debit_check := public.verify_report_order_debit(v_order, v_user_id, v_amount);
    IF COALESCE((v_debit_check ->> 'ok')::boolean, false) IS NOT TRUE THEN
      RETURN jsonb_build_object(
        'ok', false,
        'outcome', COALESCE(v_debit_check ->> 'outcome', 'debit_unverified'),
        'order_id', p_order_id,
        'consultation_ref', v_order.consultation_ref,
        'error', COALESCE(v_debit_check ->> 'error', 'Original consultation debit could not be verified.')
      );
    END IF;

    v_next_balance := v_user_balance + v_amount;
    IF v_next_balance > 2147483647 THEN
      RAISE EXCEPTION 'Credits balance overflow while refunding order %', p_order_id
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
        updated_at = now()
    WHERE id = v_user_id;

    INSERT INTO public.credit_transactions (
      user_id,
      amount,
      balance_after,
      tx_type,
      reference_id,
      description
    )
    VALUES (
      v_user_id,
      v_amount,
      v_next_balance::integer,
      'refund',
      p_order_id::text,
      v_desc
    )
    RETURNING id INTO v_refund_tx_id;
  END IF;

  -- Preserve 'cancelled' and 'completed' immutable published states even on auditable admin refund
  UPDATE public.report_orders
  SET status = CASE
        WHEN v_order.status IN ('cancelled', 'completed') THEN v_order.status
        ELSE 'failed'
      END,
      progress_step = v_progress_step,
      error_message = CASE
        WHEN v_order.status = 'completed' THEN v_order.error_message
        ELSE v_reason
      END,
      refunded_at = v_refunded_at,
      refund_tx_id = v_refund_tx_id,
      lease_owner = CASE WHEN v_order.status = 'completed' THEN v_order.lease_owner ELSE NULL END,
      lease_expires_at = CASE WHEN v_order.status = 'completed' THEN v_order.lease_expires_at ELSE NULL END,
      lease_token = CASE WHEN v_order.status = 'completed' THEN v_order.lease_token ELSE NULL END,
      stage_key = CASE WHEN v_order.status = 'completed' THEN v_order.stage_key ELSE NULL END,
      stage_started_at = CASE WHEN v_order.status = 'completed' THEN v_order.stage_started_at ELSE NULL END
  WHERE id = p_order_id;

  RETURN jsonb_build_object(
    'ok', true,
    'outcome', CASE WHEN v_amount > 0 THEN 'refunded' ELSE 'zero_charge_marked_failed' END,
    'order_id', p_order_id,
    'consultation_ref', v_order.consultation_ref,
    'user_id', v_user_id,
    'refund_tx_id', v_refund_tx_id,
    'credits_refunded', v_amount,
    'balance_after', v_next_balance::integer,
    'refunded_at', v_refunded_at,
    'admin_override', v_is_admin_override,
    'admin_actor_id', CASE WHEN v_is_admin_override THEN p_actor_id ELSE NULL END
  );
END;
$$;

REVOKE ALL ON FUNCTION public.refund_report_order_atomic(uuid, text, text, timestamptz, boolean, text, integer, boolean, uuid)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.refund_report_order_atomic(uuid, text, text, timestamptz, boolean, text, integer, boolean, uuid)
  TO service_role;

-- Re-assert strict RLS & zero client write privileges on report_orders
ALTER TABLE public.report_orders ENABLE ROW LEVEL SECURITY;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE public.report_orders
  FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.report_orders
  TO service_role;

COMMIT;
