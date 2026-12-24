-- ============================================================================
-- Migration 053: Instant Clarity Durable Execution, Recovery Hold & Atomic Finance
-- Phase 01 — Forward-only additive migration. ZERO edits to migrations 001–052.
--
-- Scope:
--   1. Explicit wallet-ledger linkage on public.report_orders:
--      charge_tx_id, charge_reference_id, refund_tx_id
--   2. Operator recovery-hold safeguards & durable execution columns:
--      recovery_hold, recovery_hold_reason, recovery_hold_at,
--      queued_at, dispatched_at, last_progress_at, stage_key,
--      stage_started_at, lease_token, checkpoint_json, cost_is_partial
--   3. Notification tracking & ETA cache columns on public.report_orders
--   4. Optional immutability columns & final-trace protection trigger on
--      public.report_order_traces (guarded with to_regclass)
--   5. Targeted partial indexes (unheld recovery scan, ETA history, ledger FKs)
--   6. Deadlock-safe, service_role-only atomic PostgreSQL RPCs:
--      - public.refund_report_order_atomic(...)
--      - public.create_report_orders_atomic(...)
--
-- Safety notes:
--   - All new columns are nullable or safely defaulted; zero row rewrites.
--   - Legacy columns (step_outputs_json, refunded_at, etc.) stay untouched.
--   - Migration 051 locks on deduct_user_credits, grant_user_credits, users,
--     credit_transactions, payment_orders, referrals, and report_order_translations
--     are preserved completely unchanged.
--   - Client write privileges on report_orders (and report_order_traces) remain
--     revoked; both new RPCs are SECURITY DEFINER, SET search_path = public,
--     and restricted exclusively to service_role.
--   - Does NOT touch, retry, refund, or alter any existing order rows.
-- ============================================================================

BEGIN;

-- ----------------------------------------------------------------------------
-- 1. Extend public.report_orders (additive, nullable or safely defaulted)
-- ----------------------------------------------------------------------------
ALTER TABLE public.report_orders
  -- Explicit wallet-ledger linkage (nullable for pre-053 historical orders)
  ADD COLUMN IF NOT EXISTS charge_tx_id uuid REFERENCES public.credit_transactions(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS charge_reference_id text,
  ADD COLUMN IF NOT EXISTS refund_tx_id uuid REFERENCES public.credit_transactions(id) ON DELETE SET NULL,
  -- Operator recovery-hold safeguards
  ADD COLUMN IF NOT EXISTS recovery_hold boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS recovery_hold_reason text,
  ADD COLUMN IF NOT EXISTS recovery_hold_at timestamptz,
  -- Durable execution lifecycle, lease fencing & partial cost tracking
  ADD COLUMN IF NOT EXISTS queued_at timestamptz,
  ADD COLUMN IF NOT EXISTS dispatched_at timestamptz,
  ADD COLUMN IF NOT EXISTS last_progress_at timestamptz,
  ADD COLUMN IF NOT EXISTS stage_key text,
  ADD COLUMN IF NOT EXISTS stage_started_at timestamptz,
  ADD COLUMN IF NOT EXISTS lease_token text,
  ADD COLUMN IF NOT EXISTS checkpoint_json jsonb,
  ADD COLUMN IF NOT EXISTS cost_is_partial boolean NOT NULL DEFAULT false,
  -- Delivery notification tracking & ETA cache
  ADD COLUMN IF NOT EXISTS notification_status text,
  ADD COLUMN IF NOT EXISTS notification_attempt_count integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS notification_last_attempt_at timestamptz,
  ADD COLUMN IF NOT EXISTS notification_sent_at timestamptz,
  ADD COLUMN IF NOT EXISTS notification_provider_message_id text,
  ADD COLUMN IF NOT EXISTS notification_idempotency_key text,
  ADD COLUMN IF NOT EXISTS notification_last_error text,
  ADD COLUMN IF NOT EXISTS estimated_duration_ms integer,
  ADD COLUMN IF NOT EXISTS eta_computed_at timestamptz;

-- Safe CHECK constraints (idempotent via pg_constraint inspection)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'report_orders_notification_status_check'
      AND conrelid = 'public.report_orders'::regclass
  ) THEN
    ALTER TABLE public.report_orders
      ADD CONSTRAINT report_orders_notification_status_check
      CHECK (
        notification_status IS NULL
        OR notification_status IN ('pending', 'sending', 'sent', 'failed', 'skipped')
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'report_orders_notification_attempt_count_check'
      AND conrelid = 'public.report_orders'::regclass
  ) THEN
    ALTER TABLE public.report_orders
      ADD CONSTRAINT report_orders_notification_attempt_count_check
      CHECK (notification_attempt_count >= 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'report_orders_estimated_duration_ms_check'
      AND conrelid = 'public.report_orders'::regclass
  ) THEN
    ALTER TABLE public.report_orders
      ADD CONSTRAINT report_orders_estimated_duration_ms_check
      CHECK (estimated_duration_ms IS NULL OR estimated_duration_ms >= 0);
  END IF;
END $$;

COMMENT ON COLUMN public.report_orders.charge_tx_id IS
  'Explicit FK to the debit credit_transactions row created atomically at checkout (NULL for pre-053 or zero-charge/test orders).';
COMMENT ON COLUMN public.report_orders.charge_reference_id IS
  'Canonical charge reference ID recorded on credit_transactions.reference_id: report_orders.id for single orders, batch_id for batch orders.';
COMMENT ON COLUMN public.report_orders.refund_tx_id IS
  'Explicit FK to the refund credit_transactions row created atomically on refund (NULL if unrefunded, pre-053, or zero-charge).';
COMMENT ON COLUMN public.report_orders.recovery_hold IS
  'Operator fail-closed hold flag: when true, automatic expired-lease recovery, lease claims, requeues, and un-overridden admin retries MUST skip this order.';
COMMENT ON COLUMN public.report_orders.checkpoint_json IS
  'Optional durable stage checkpoint payload (separate from legacy step_outputs_json, which remains preserved untouched).';
COMMENT ON COLUMN public.report_orders.cost_is_partial IS
  'True when generation_cost_usd/generation_tokens_json reflects partial work recorded before terminal completion.';

-- ----------------------------------------------------------------------------
-- 2. Partial indexes for unheld recovery scan, ETA history & ledger linkage
-- ----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_report_orders_unheld_recovery_scan
  ON public.report_orders (status, lease_expires_at)
  WHERE status IN ('queued', 'processing') AND recovery_hold = false;

CREATE INDEX IF NOT EXISTS idx_report_orders_eta_history
  ON public.report_orders (report_catalog_id, astrology_mode, completed_at DESC)
  WHERE status = 'completed' AND completed_at IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_report_orders_charge_tx_id
  ON public.report_orders (charge_tx_id)
  WHERE charge_tx_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_report_orders_refund_tx_id
  ON public.report_orders (refund_tx_id)
  WHERE refund_tx_id IS NOT NULL;

-- Preserve RLS and explicitly ensure zero client write privileges on report_orders
ALTER TABLE public.report_orders ENABLE ROW LEVEL SECURITY;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE public.report_orders
  FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.report_orders
  TO service_role;

-- ----------------------------------------------------------------------------
-- 3. Extend public.report_order_traces (guarded; draft_048 prerequisite)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.prevent_final_report_order_trace_mutation()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND COALESCE(OLD.is_final, false) = true THEN
    RAISE EXCEPTION 'Final report_order_traces row (%) is immutable and cannot be updated', OLD.id
      USING ERRCODE = '55000';
  END IF;

  IF TG_OP = 'DELETE' AND COALESCE(OLD.is_final, false) = true THEN
    -- Allow FK ON DELETE CASCADE when the parent report_orders row is being removed (e.g. account deletion)
    IF EXISTS (SELECT 1 FROM public.report_orders WHERE id = OLD.report_order_id) THEN
      RAISE EXCEPTION 'Final report_order_traces row (%) is immutable and cannot be deleted while parent order exists', OLD.id
        USING ERRCODE = '55000';
    END IF;
    RETURN OLD;
  END IF;

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.prevent_final_report_order_trace_mutation()
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.prevent_final_report_order_trace_mutation()
  TO service_role;

DO $$
BEGIN
  IF to_regclass('public.report_order_traces') IS NOT NULL THEN
    ALTER TABLE public.report_order_traces
      ADD COLUMN IF NOT EXISTS is_final boolean NOT NULL DEFAULT false,
      ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now(),
      ADD COLUMN IF NOT EXISTS attempt_number integer;

    DROP TRIGGER IF EXISTS trg_prevent_final_report_order_trace_mutation
      ON public.report_order_traces;
    CREATE TRIGGER trg_prevent_final_report_order_trace_mutation
      BEFORE UPDATE OR DELETE ON public.report_order_traces
      FOR EACH ROW
      EXECUTE PROCEDURE public.prevent_final_report_order_trace_mutation();

    ALTER TABLE public.report_order_traces ENABLE ROW LEVEL SECURITY;
    REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE public.report_order_traces
      FROM PUBLIC, anon, authenticated;
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.report_order_traces
      TO service_role;
  END IF;
END $$;

-- ----------------------------------------------------------------------------
-- 4. Atomic Refund RPC (Single DB Transaction · Deadlock-Safe Lock Order)
--    Lock order: 1) public.users FOR UPDATE, 2) public.report_orders FOR UPDATE
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.refund_report_order_atomic(
  p_order_id uuid,
  p_reason text DEFAULT NULL,
  p_progress_step text DEFAULT NULL,
  p_refunded_at timestamptz DEFAULT now(),
  p_allow_completed boolean DEFAULT false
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
  v_reason text := left(btrim(COALESCE(p_reason, 'Automatic refund: Research report synthesis failed')), 500);
  v_progress_step text := left(btrim(COALESCE(p_progress_step, 'Failed — credits refunded automatically')), 240);
  v_desc text;
BEGIN
  IF p_order_id IS NULL THEN
    RETURN jsonb_build_object(
      'ok', false,
      'outcome', 'invalid_order_id',
      'error', 'Order ID is required'
    );
  END IF;

  -- Step 1: Unlocked lookup to resolve owning user_id for deadlock-safe lock order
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

  -- Step 2: Lock wallet owner row FIRST (matches create_report_orders_atomic / deduct_user_credits)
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

  -- Step 3: Lock report_orders row SECOND and verify ownership consistency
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

  -- Hard block: credit-free Admin test orders can never trigger wallet refunds
  IF COALESCE(v_order.is_test_order, false) = true THEN
    RETURN jsonb_build_object(
      'ok', false,
      'outcome', 'test_order_blocked',
      'order_id', p_order_id,
      'error', 'Admin test orders are credit-free and cannot be refunded.'
    );
  END IF;

  -- Strict idempotency guard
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

  -- Optional guard against accidental automated refund of a completed order
  IF v_order.status = 'completed' AND NOT COALESCE(p_allow_completed, false) THEN
    RETURN jsonb_build_object(
      'ok', false,
      'outcome', 'already_completed',
      'order_id', p_order_id,
      'error', 'Order is already completed and cannot be automatically refunded.'
    );
  END IF;

  v_amount := GREATEST(0, COALESCE(v_order.credits_charged, 0));
  v_next_balance := v_user_balance;

  IF v_amount > 0 THEN
    v_next_balance := v_user_balance + v_amount;
    IF v_next_balance > 2147483647 THEN
      RAISE EXCEPTION 'Credits balance overflow while refunding order %', p_order_id
        USING ERRCODE = '22003';
    END IF;

    v_desc := left(
      CASE
        WHEN COALESCE(p_allow_completed, false) THEN 'Admin refund: ' || v_reason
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

  UPDATE public.report_orders
  SET status = 'failed',
      progress_step = v_progress_step,
      error_message = v_reason,
      refunded_at = v_refunded_at,
      refund_tx_id = v_refund_tx_id,
      lease_owner = NULL,
      lease_expires_at = NULL,
      lease_token = NULL,
      stage_key = NULL,
      stage_started_at = NULL
  WHERE id = p_order_id;

  RETURN jsonb_build_object(
    'ok', true,
    'outcome', CASE WHEN v_amount > 0 THEN 'refunded' ELSE 'zero_charge_marked_failed' END,
    'order_id', p_order_id,
    'user_id', v_user_id,
    'refund_tx_id', v_refund_tx_id,
    'credits_refunded', v_amount,
    'balance_after', v_next_balance::integer,
    'refunded_at', v_refunded_at
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.refund_report_order_atomic(uuid, text, text, timestamptz, boolean)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.refund_report_order_atomic(uuid, text, text, timestamptz, boolean)
  TO service_role;

-- ----------------------------------------------------------------------------
-- 5. Atomic Single & Batch Checkout RPC (Single DB Transaction)
--    - Pre-generates order_id (single) or batch_id (batch) inside TX
--    - Serializes identical idempotency keys via pg_advisory_xact_lock
--    - Validates catalog, profile ownership, synastry rules & server pricing
--    - Locks public.users FOR UPDATE, deducts credits, inserts ledger row with
--      reference_id = order_id (single) or batch_id (batch), and links EVERY
--      inserted report_orders row via charge_tx_id & charge_reference_id.
--    - Any insert/constraint error rolls back the entire transaction atomically.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.create_report_orders_atomic(
  p_user_id uuid,
  p_items jsonb,
  p_idempotency_key text DEFAULT NULL,
  p_is_batch boolean DEFAULT false,
  p_charge_description text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uuid_re constant text := '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';
  v_item_count integer;
  v_base_key text := nullif(left(btrim(COALESCE(p_idempotency_key, '')), 128), '');
  v_is_batch boolean := COALESCE(p_is_batch, false);
  v_candidate_keys text[] := ARRAY[]::text[];
  v_existing_orders jsonb;
  v_existing_batch_id uuid;
  v_existing_total bigint;
  v_existing_charge_tx_id uuid;
  v_existing_charge_ref_id text;
  v_idx integer;
  v_item jsonb;
  v_profile_id_raw text;
  v_partner_id_raw text;
  v_catalog_id_raw text;
  v_profile_id uuid;
  v_partner_id uuid;
  v_catalog_id uuid;
  v_credits_raw text;
  v_item_credits integer;
  v_cat_price integer;
  v_cat_active boolean;
  v_cat_synastry boolean;
  v_cat_custom boolean;
  v_total_credits bigint := 0;
  v_user_balance bigint;
  v_next_balance bigint;
  v_batch_id uuid := NULL;
  v_single_order_id uuid := NULL;
  v_order_id uuid;
  v_charge_ref_id text;
  v_charge_tx_id uuid := NULL;
  v_item_key text;
  v_astrology_mode text;
  v_progress_step text;
  v_user_questions text;
  v_custom_question_text text;
  v_custom_scope_accepted_at timestamptz;
  v_intake_answers jsonb;
  v_profile_snapshot jsonb;
  v_partner_snapshot jsonb;
  v_desc text;
  v_inserted_row public.report_orders%ROWTYPE;
  v_inserted_orders jsonb := '[]'::jsonb;
BEGIN
  IF p_user_id IS NULL THEN
    RETURN jsonb_build_object(
      'ok', false,
      'outcome', 'invalid_user',
      'error', 'User ID is required'
    );
  END IF;

  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' THEN
    RETURN jsonb_build_object(
      'ok', false,
      'outcome', 'invalid_items',
      'error', 'p_items must be a JSON array'
    );
  END IF;

  v_item_count := jsonb_array_length(p_items);
  IF v_item_count < 1 THEN
    RETURN jsonb_build_object(
      'ok', false,
      'outcome', 'empty_checkout',
      'error', 'At least one consultation item is required.'
    );
  END IF;
  IF v_item_count > 10 THEN
    RETURN jsonb_build_object(
      'ok', false,
      'outcome', 'batch_too_large',
      'error', 'A single batch checkout supports up to 10 consultations.'
    );
  END IF;

  -- Serialize concurrent requests sharing (user_id, idempotency_key)
  IF v_base_key IS NOT NULL THEN
    PERFORM pg_advisory_xact_lock(
      hashtextextended('ic_checkout:' || p_user_id::text || ':' || v_base_key, 0)
    );

    IF v_is_batch THEN
      FOR v_idx IN 0 .. (v_item_count - 1) LOOP
        v_candidate_keys := array_append(
          v_candidate_keys,
          left(v_base_key || '::' || v_idx::text, 140)
        );
      END LOOP;
    ELSE
      v_candidate_keys := ARRAY[v_base_key];
    END IF;

    SELECT
      jsonb_agg(
        jsonb_build_object(
          'id', ro.id,
          'user_id', ro.user_id,
          'profile_id', ro.profile_id,
          'partner_profile_id', ro.partner_profile_id,
          'profile_snapshot_json', ro.profile_snapshot_json,
          'partner_profile_snapshot_json', ro.partner_profile_snapshot_json,
          'report_catalog_id', ro.report_catalog_id,
          'astrology_mode', ro.astrology_mode,
          'user_questions', ro.user_questions,
          'intake_answers_json', ro.intake_answers_json,
          'custom_question_text', ro.custom_question_text,
          'custom_scope_accepted_at', ro.custom_scope_accepted_at,
          'idempotency_key', ro.idempotency_key,
          'batch_id', ro.batch_id,
          'charge_tx_id', ro.charge_tx_id,
          'charge_reference_id', ro.charge_reference_id,
          'refund_tx_id', ro.refund_tx_id,
          'credits_charged', ro.credits_charged,
          'status', ro.status,
          'progress_step', ro.progress_step,
          'pdf_status', ro.pdf_status,
          'queued_at', ro.queued_at,
          'created_at', ro.created_at
        )
        ORDER BY ro.created_at ASC, ro.id ASC
      ),
      (array_agg(ro.batch_id ORDER BY ro.created_at ASC, ro.id ASC))[1],
      COALESCE(SUM(ro.credits_charged::bigint), 0),
      (array_agg(ro.charge_tx_id ORDER BY ro.created_at ASC, ro.id ASC))[1],
      (array_agg(ro.charge_reference_id ORDER BY ro.created_at ASC, ro.id ASC))[1]
    INTO
      v_existing_orders,
      v_existing_batch_id,
      v_existing_total,
      v_existing_charge_tx_id,
      v_existing_charge_ref_id
    FROM public.report_orders ro
    WHERE ro.user_id = p_user_id
      AND ro.idempotency_key = ANY(v_candidate_keys);

    IF v_existing_orders IS NOT NULL AND jsonb_array_length(v_existing_orders) > 0 THEN
      RETURN jsonb_build_object(
        'ok', true,
        'idempotent_replay', true,
        'batch_id', v_existing_batch_id,
        'total_credits_charged', v_existing_total::integer,
        'charge_tx_id', v_existing_charge_tx_id,
        'charge_reference_id', v_existing_charge_ref_id,
        'orders', v_existing_orders
      );
    END IF;
  END IF;

  -- Pass 1: Validate every item, profile ownership, catalog status & pricing BEFORE charging
  FOR v_idx IN 0 .. (v_item_count - 1) LOOP
    v_item := p_items -> v_idx;
    IF jsonb_typeof(v_item) <> 'object' THEN
      RETURN jsonb_build_object('ok', false, 'outcome', 'invalid_item', 'error', 'Invalid checkout item payload.');
    END IF;

    v_profile_id_raw := lower(btrim(COALESCE(v_item ->> 'profile_id', '')));
    v_partner_id_raw := nullif(lower(btrim(COALESCE(v_item ->> 'partner_profile_id', ''))), '');
    v_catalog_id_raw := lower(btrim(COALESCE(v_item ->> 'report_catalog_id', '')));

    IF v_profile_id_raw !~ v_uuid_re THEN
      RETURN jsonb_build_object('ok', false, 'outcome', 'invalid_profile', 'error', 'Invalid primary profile ID.');
    END IF;
    IF v_partner_id_raw IS NOT NULL AND v_partner_id_raw !~ v_uuid_re THEN
      RETURN jsonb_build_object('ok', false, 'outcome', 'invalid_partner_profile', 'error', 'Invalid partner profile ID.');
    END IF;
    IF v_catalog_id_raw !~ v_uuid_re THEN
      RETURN jsonb_build_object('ok', false, 'outcome', 'invalid_catalog', 'error', 'Invalid report catalog ID.');
    END IF;

    v_profile_id := v_profile_id_raw::uuid;
    v_partner_id := CASE WHEN v_partner_id_raw IS NOT NULL THEN v_partner_id_raw::uuid ELSE NULL END;
    v_catalog_id := v_catalog_id_raw::uuid;

    IF v_partner_id IS NOT NULL AND v_partner_id = v_profile_id THEN
      RETURN jsonb_build_object('ok', false, 'outcome', 'duplicate_synastry_profile', 'error', 'Please select two distinct birth profiles for a dual-chart consultation.');
    END IF;

    IF NOT EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = v_profile_id AND user_id = p_user_id
    ) THEN
      RETURN jsonb_build_object('ok', false, 'outcome', 'profile_forbidden', 'error', 'Primary birth profile not found or access denied.');
    END IF;

    IF v_partner_id IS NOT NULL AND NOT EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = v_partner_id AND user_id = p_user_id
    ) THEN
      RETURN jsonb_build_object('ok', false, 'outcome', 'partner_profile_forbidden', 'error', 'Partner birth profile not found or access denied.');
    END IF;

    SELECT
      GREATEST(0, COALESCE(price_credits, 0)),
      COALESCE(is_active, false),
      COALESCE(requires_synastry, false),
      COALESCE(is_custom_order_template, false)
    INTO
      v_cat_price,
      v_cat_active,
      v_cat_synastry,
      v_cat_custom
    FROM public.report_catalog
    WHERE id = v_catalog_id;

    IF NOT FOUND OR NOT v_cat_active THEN
      RETURN jsonb_build_object('ok', false, 'outcome', 'catalog_not_found', 'error', 'Selected report was not found or is inactive.');
    END IF;

    IF v_cat_synastry AND v_partner_id IS NULL THEN
      RETURN jsonb_build_object('ok', false, 'outcome', 'partner_profile_required', 'error', 'This compatibility consultation requires selecting a second birth profile.');
    END IF;

    v_credits_raw := btrim(COALESCE(v_item ->> 'credits_charged', ''));
    IF jsonb_typeof(v_item -> 'credits_charged') <> 'number' OR v_credits_raw !~ '^[0-9]+$' THEN
      RETURN jsonb_build_object('ok', false, 'outcome', 'invalid_credits', 'error', 'credits_charged must be a non-negative integer.');
    END IF;
    v_item_credits := v_credits_raw::integer;

    -- Enforce catalog price integrity inside Postgres for non-custom products
    IF NOT v_cat_custom AND v_item_credits <> v_cat_price THEN
      RETURN jsonb_build_object(
        'ok', false,
        'outcome', 'price_mismatch',
        'error', format('Price changed for report %s (expected %s, received %s). Please refresh and retry.', v_catalog_id, v_cat_price, v_item_credits)
      );
    END IF;

    IF v_cat_custom AND v_item_credits <= 0 THEN
      RETURN jsonb_build_object(
        'ok', false,
        'outcome', 'custom_pricing_invalid',
        'error', 'Custom consultation credits must be positive.'
      );
    END IF;

    v_total_credits := v_total_credits + v_item_credits::bigint;
  END LOOP;

  IF v_total_credits > 2147483647 THEN
    RETURN jsonb_build_object('ok', false, 'outcome', 'invalid_credits', 'error', 'Total credits exceeds supported maximum.');
  END IF;

  -- Pre-generate canonical IDs BEFORE inserting credit_transactions row
  IF v_is_batch THEN
    v_batch_id := gen_random_uuid();
    v_charge_ref_id := v_batch_id::text;
  ELSE
    v_single_order_id := gen_random_uuid();
    v_charge_ref_id := v_single_order_id::text;
  END IF;

  -- Lock wallet owner row FOR UPDATE (matches refund_report_order_atomic & deduct_user_credits)
  SELECT credits_balance::bigint INTO v_user_balance
  FROM public.users
  WHERE id = p_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'ok', false,
      'outcome', 'user_not_found',
      'error', 'User account not found'
    );
  END IF;

  v_next_balance := v_user_balance;

  IF v_total_credits > 0 THEN
    IF v_user_balance < v_total_credits THEN
      RETURN jsonb_build_object(
        'ok', false,
        'outcome', 'insufficient_credits',
        'error', format('Insufficient credits (available: %s, required: %s)', v_user_balance, v_total_credits),
        'available_credits', v_user_balance::integer,
        'required_credits', v_total_credits::integer
      );
    END IF;

    v_next_balance := v_user_balance - v_total_credits;
    v_desc := left(
      btrim(COALESCE(
        nullif(p_charge_description, ''),
        CASE
          WHEN v_is_batch THEN format('Instant Clarity batch (%s consultations)', v_item_count)
          ELSE 'Instant Clarity consultation order'
        END
      )),
      300
    );

    UPDATE public.users
    SET credits_balance = v_next_balance::integer,
        updated_at = now()
    WHERE id = p_user_id;

    INSERT INTO public.credit_transactions (
      user_id,
      amount,
      balance_after,
      tx_type,
      reference_id,
      description
    )
    VALUES (
      p_user_id,
      -(v_total_credits::integer),
      v_next_balance::integer,
      'report_order',
      v_charge_ref_id,
      v_desc
    )
    RETURNING id INTO v_charge_tx_id;
  END IF;

  -- Pass 2: Insert every report_orders row linked explicitly to charge_tx_id & charge_reference_id
  FOR v_idx IN 0 .. (v_item_count - 1) LOOP
    v_item := p_items -> v_idx;
    v_order_id := CASE WHEN v_is_batch THEN gen_random_uuid() ELSE v_single_order_id END;
    v_profile_id := lower(btrim(v_item ->> 'profile_id'))::uuid;
    v_partner_id := CASE
      WHEN nullif(btrim(COALESCE(v_item ->> 'partner_profile_id', '')), '') IS NOT NULL
      THEN lower(btrim(v_item ->> 'partner_profile_id'))::uuid
      ELSE NULL
    END;
    v_catalog_id := lower(btrim(v_item ->> 'report_catalog_id'))::uuid;
    v_item_credits := btrim(v_item ->> 'credits_charged')::integer;
    v_astrology_mode := CASE WHEN lower(COALESCE(v_item ->> 'astrology_mode', '')) = 'western' THEN 'western' ELSE 'vedic' END;
    v_progress_step := left(
      btrim(COALESCE(
        nullif(v_item ->> 'progress_step', ''),
        format('Queued for %s sequential synthesis', CASE WHEN v_astrology_mode = 'western' THEN 'Western' ELSE 'Vedic' END)
      )),
      240
    );
    v_item_key := CASE
      WHEN v_base_key IS NULL THEN NULL
      WHEN v_is_batch THEN left(v_base_key || '::' || v_idx::text, 140)
      ELSE v_base_key
    END;
    v_user_questions := nullif(v_item ->> 'user_questions', '');
    v_custom_question_text := nullif(v_item ->> 'custom_question_text', '');
    v_custom_scope_accepted_at := CASE
      WHEN jsonb_typeof(v_item -> 'custom_scope_accepted_at') = 'string'
        AND btrim(v_item ->> 'custom_scope_accepted_at') <> ''
      THEN (v_item ->> 'custom_scope_accepted_at')::timestamptz
      ELSE NULL
    END;
    v_intake_answers := CASE
      WHEN jsonb_typeof(v_item -> 'intake_answers_json') = 'object'
      THEN v_item -> 'intake_answers_json'
      ELSE '{}'::jsonb
    END;
    v_profile_snapshot := CASE
      WHEN jsonb_typeof(v_item -> 'profile_snapshot_json') = 'object'
      THEN v_item -> 'profile_snapshot_json'
      ELSE NULL
    END;
    v_partner_snapshot := CASE
      WHEN jsonb_typeof(v_item -> 'partner_profile_snapshot_json') = 'object'
      THEN v_item -> 'partner_profile_snapshot_json'
      ELSE NULL
    END;

    INSERT INTO public.report_orders (
      id,
      user_id,
      profile_id,
      partner_profile_id,
      profile_snapshot_json,
      partner_profile_snapshot_json,
      report_catalog_id,
      astrology_mode,
      user_questions,
      intake_answers_json,
      custom_question_text,
      custom_scope_accepted_at,
      idempotency_key,
      batch_id,
      charge_tx_id,
      charge_reference_id,
      credits_charged,
      status,
      pdf_status,
      progress_step,
      recovery_hold,
      is_test_order,
      queued_at
    )
    VALUES (
      v_order_id,
      p_user_id,
      v_profile_id,
      v_partner_id,
      v_profile_snapshot,
      v_partner_snapshot,
      v_catalog_id,
      v_astrology_mode,
      v_user_questions,
      v_intake_answers,
      v_custom_question_text,
      v_custom_scope_accepted_at,
      v_item_key,
      v_batch_id,
      v_charge_tx_id,
      v_charge_ref_id,
      v_item_credits,
      'queued',
      'pending',
      v_progress_step,
      false,
      false,
      now()
    )
    RETURNING * INTO v_inserted_row;

    v_inserted_orders := v_inserted_orders || jsonb_build_array(
      jsonb_build_object(
        'id', v_inserted_row.id,
        'user_id', v_inserted_row.user_id,
        'profile_id', v_inserted_row.profile_id,
        'partner_profile_id', v_inserted_row.partner_profile_id,
        'profile_snapshot_json', v_inserted_row.profile_snapshot_json,
        'partner_profile_snapshot_json', v_inserted_row.partner_profile_snapshot_json,
        'report_catalog_id', v_inserted_row.report_catalog_id,
        'astrology_mode', v_inserted_row.astrology_mode,
        'user_questions', v_inserted_row.user_questions,
        'intake_answers_json', v_inserted_row.intake_answers_json,
        'custom_question_text', v_inserted_row.custom_question_text,
        'custom_scope_accepted_at', v_inserted_row.custom_scope_accepted_at,
        'idempotency_key', v_inserted_row.idempotency_key,
        'batch_id', v_inserted_row.batch_id,
        'charge_tx_id', v_inserted_row.charge_tx_id,
        'charge_reference_id', v_inserted_row.charge_reference_id,
        'refund_tx_id', v_inserted_row.refund_tx_id,
        'credits_charged', v_inserted_row.credits_charged,
        'status', v_inserted_row.status,
        'progress_step', v_inserted_row.progress_step,
        'pdf_status', v_inserted_row.pdf_status,
        'queued_at', v_inserted_row.queued_at,
        'created_at', v_inserted_row.created_at
      )
    );
  END LOOP;

  RETURN jsonb_build_object(
    'ok', true,
    'idempotent_replay', false,
    'batch_id', v_batch_id,
    'total_credits_charged', v_total_credits::integer,
    'balance_after', v_next_balance::integer,
    'charge_tx_id', v_charge_tx_id,
    'charge_reference_id', v_charge_ref_id,
    'orders', v_inserted_orders
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.create_report_orders_atomic(uuid, jsonb, text, boolean, text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_report_orders_atomic(uuid, jsonb, text, boolean, text)
  TO service_role;

COMMIT;
