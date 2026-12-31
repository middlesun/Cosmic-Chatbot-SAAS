-- =============================================================================
-- Draft Migration 061: Commercial Payments Hardening & Chart Intelligence Unlocks
-- =============================================================================
-- Status: DRAFT (forward-only, additive; DO NOT auto-apply without founder approval)
-- Dependencies:
--   - Applied migrations 001..057 (users, profiles, credit_transactions, payment_orders,
--     051_lock_wallet_rpcs_and_privileges, 055_fund_classification_tx_types)
--   - Check live DB migration numbering before promoting from drafts/ (drafts currently
--     include 048, 058, 059, 060).
-- Safety:
--   - Zero destructive changes; preserves all existing balances, transactions,
--     payment_orders, dodo_payment_id column, and entitlements.
--   - All new RPCs are SECURITY DEFINER and executable strictly by service_role.
-- =============================================================================

BEGIN;

-- ---------------------------------------------------------------------------
-- 1. Extend payment_orders (backward-compatible; preserves dodo_payment_id)
-- ---------------------------------------------------------------------------
ALTER TABLE public.payment_orders
  ADD COLUMN IF NOT EXISTS provider text NOT NULL DEFAULT 'dodo',
  ADD COLUMN IF NOT EXISTS provider_order_id text,
  ADD COLUMN IF NOT EXISTS provider_session_id text,
  ADD COLUMN IF NOT EXISTS provider_capture_id text,
  ADD COLUMN IF NOT EXISTS base_amount_minor integer,
  ADD COLUMN IF NOT EXISTS discount_amount_minor integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS tax_amount_minor integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS settlement_amount_minor integer,
  ADD COLUMN IF NOT EXISTS settlement_currency text,
  ADD COLUMN IF NOT EXISTS bonus_credits integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS dispute_status text,
  ADD COLUMN IF NOT EXISTS raw_event_id text,
  ADD COLUMN IF NOT EXISTS failure_reason text,
  ADD COLUMN IF NOT EXISTS refunded_amount_minor integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

CREATE INDEX IF NOT EXISTS idx_payment_orders_provider_session_id
  ON public.payment_orders (provider, provider_session_id)
  WHERE provider_session_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_payment_orders_provider_order_id
  ON public.payment_orders (provider, provider_order_id)
  WHERE provider_order_id IS NOT NULL;

-- Widen payment_orders.status CHECK constraint safely to cover full gateway lifecycle
DO $$
DECLARE
  v_conname text;
BEGIN
  FOR v_conname IN
    SELECT c.conname
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    JOIN pg_namespace n ON n.oid = t.relnamespace
    WHERE n.nspname = 'public'
      AND t.relname = 'payment_orders'
      AND c.contype = 'c'
      AND pg_get_constraintdef(c.oid) ILIKE '%status%'
  LOOP
    EXECUTE format('ALTER TABLE public.payment_orders DROP CONSTRAINT %I', v_conname);
  END LOOP;
END $$;

ALTER TABLE public.payment_orders
  ADD CONSTRAINT payment_orders_status_check
  CHECK (status IN (
    'pending',
    'succeeded',
    'failed',
    'refunded',
    'partially_refunded',
    'disputed',
    'cancelled'
  ));

-- ---------------------------------------------------------------------------
-- 2. Webhook Event Deduplication Table (service_role only)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.payment_webhook_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider text NOT NULL DEFAULT 'dodo',
  event_id text NOT NULL,
  event_type text NOT NULL,
  payment_order_id uuid REFERENCES public.payment_orders(id) ON DELETE SET NULL,
  payload_summary jsonb NOT NULL DEFAULT '{}'::jsonb,
  processed_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (provider, event_id)
);

ALTER TABLE public.payment_webhook_events ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.payment_webhook_events FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.payment_webhook_events TO service_role;

-- ---------------------------------------------------------------------------
-- 3. Widen credit_transactions.tx_type CHECK constraint & add idempotency index
-- Preserves ALL values from 041, 055, and draft_059 while adding commercial
-- unlock/export tx types so unlock_chart_intelligence_atomic and Portable Pack
-- charges never fail with check_violation (23514).
-- ---------------------------------------------------------------------------
DO $$
DECLARE
  v_conname text;
BEGIN
  FOR v_conname IN
    SELECT c.conname
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    JOIN pg_namespace n ON n.oid = t.relnamespace
    WHERE n.nspname = 'public'
      AND t.relname = 'credit_transactions'
      AND c.contype = 'c'
      AND pg_get_constraintdef(c.oid) ILIKE '%tx_type%'
  LOOP
    EXECUTE format('ALTER TABLE public.credit_transactions DROP CONSTRAINT %I', v_conname);
  END LOOP;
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
      'chart_intelligence_unlock',
      'portable_export',
      'portable_md_pack',
      'portable_md_temporal',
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

-- Explicit Migration 051 safety assertion: keep client write privileges revoked
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE public.credit_transactions
  FROM PUBLIC, anon, authenticated;

-- Prevents duplicate purchase/subscription grants & CI unlocks at DB level
CREATE UNIQUE INDEX IF NOT EXISTS uq_credit_transactions_idempotent_ref
  ON public.credit_transactions (tx_type, reference_id)
  WHERE reference_id IS NOT NULL
    AND tx_type IN ('purchase', 'subscription_grant', 'chart_intelligence_unlock');

-- ---------------------------------------------------------------------------
-- 4. Chart Intelligence Unlocks (one-time permanent unlock per profile)
-- Mirrors life_portrait_unlocks RLS & atomic entitlement architecture
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.chart_intelligence_unlocks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  unlock_source text NOT NULL DEFAULT 'credits'
    CHECK (unlock_source IN ('credits', 'complimentary', 'admin_grant')),
  credits_charged integer NOT NULL DEFAULT 0 CHECK (credits_charged >= 0),
  charge_reference_id text,
  refunded_at timestamptz,
  refund_reference_id text,
  unlocked_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- At most one active (non-refunded) Chart Intelligence unlock per profile
CREATE UNIQUE INDEX IF NOT EXISTS uq_ci_unlocks_active_profile
  ON public.chart_intelligence_unlocks (profile_id)
  WHERE refunded_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_ci_unlocks_user_id
  ON public.chart_intelligence_unlocks (user_id);

ALTER TABLE public.chart_intelligence_unlocks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own chart intelligence unlocks" ON public.chart_intelligence_unlocks;
CREATE POLICY "Users can view own chart intelligence unlocks"
  ON public.chart_intelligence_unlocks
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

REVOKE ALL ON TABLE public.chart_intelligence_unlocks FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.chart_intelligence_unlocks TO authenticated;
GRANT ALL ON TABLE public.chart_intelligence_unlocks TO service_role;

-- ---------------------------------------------------------------------------
-- 5. Atomic Payment Settlement RPC (single transaction, row-locked, idempotent)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.settle_payment_order_atomic(
  p_order_id uuid,
  p_provider_payment_id text,
  p_tx_type text,
  p_description text,
  p_event_id text DEFAULT NULL,
  p_provider text DEFAULT 'dodo',
  p_tax_amount_minor integer DEFAULT 0,
  p_settlement_amount_minor integer DEFAULT NULL,
  p_settlement_currency text DEFAULT NULL,
  p_target_tier text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order public.payment_orders%ROWTYPE;
  v_user_balance integer;
  v_new_balance integer;
  v_ref_id text;
  v_event_inserted integer;
BEGIN
  IF p_order_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'MISSING_ORDER_ID');
  END IF;

  IF p_tx_type NOT IN ('purchase', 'subscription_grant') THEN
    RETURN jsonb_build_object('ok', false, 'error', 'INVALID_TX_TYPE');
  END IF;

  -- Lock order row first to prevent concurrent double-settlement
  SELECT * INTO v_order
  FROM public.payment_orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'ORDER_NOT_FOUND');
  END IF;

  IF v_order.status = 'succeeded' THEN
    SELECT credits_balance INTO v_user_balance FROM public.users WHERE id = v_order.user_id;
    RETURN jsonb_build_object(
      'ok', true,
      'idempotent', true,
      'order_id', v_order.id,
      'user_id', v_order.user_id,
      'credits_granted', v_order.credits_granted,
      'balance', COALESCE(v_user_balance, 0)
    );
  END IF;

  IF v_order.status <> 'pending' THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error', 'ORDER_NOT_PENDING',
      'status', v_order.status
    );
  END IF;

  IF v_order.credits_granted IS NULL OR v_order.credits_granted <= 0 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'INVALID_CREDITS_GRANTED');
  END IF;

  -- Deduplicate webhook event id inside the same transaction
  IF p_event_id IS NOT NULL AND length(trim(p_event_id)) > 0 THEN
    INSERT INTO public.payment_webhook_events (provider, event_id, event_type, payment_order_id)
    VALUES (COALESCE(p_provider, 'dodo'), trim(p_event_id), 'payment.succeeded', v_order.id)
    ON CONFLICT (provider, event_id) DO NOTHING;
    GET DIAGNOSTICS v_event_inserted = ROW_COUNT;
    IF v_event_inserted = 0 THEN
      SELECT credits_balance INTO v_user_balance FROM public.users WHERE id = v_order.user_id;
      RETURN jsonb_build_object(
        'ok', true,
        'idempotent', true,
        'order_id', v_order.id,
        'user_id', v_order.user_id,
        'credits_granted', 0,
        'balance', COALESCE(v_user_balance, 0)
      );
    END IF;
  END IF;

  v_ref_id := COALESCE(NULLIF(trim(p_provider_payment_id), ''), v_order.dodo_payment_id);

  -- Lock user wallet row
  SELECT credits_balance INTO v_user_balance
  FROM public.users
  WHERE id = v_order.user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'USER_NOT_FOUND');
  END IF;

  -- Guard against duplicate ledger credit for the same payment reference
  IF EXISTS (
    SELECT 1 FROM public.credit_transactions
    WHERE tx_type = p_tx_type AND reference_id = v_ref_id
  ) THEN
    UPDATE public.payment_orders
    SET status = 'succeeded',
        dodo_payment_id = COALESCE(NULLIF(trim(p_provider_payment_id), ''), dodo_payment_id),
        provider_order_id = COALESCE(NULLIF(trim(p_provider_payment_id), ''), provider_order_id),
        raw_event_id = COALESCE(NULLIF(trim(p_event_id), ''), raw_event_id),
        updated_at = now()
    WHERE id = v_order.id;

    RETURN jsonb_build_object(
      'ok', true,
      'idempotent', true,
      'order_id', v_order.id,
      'user_id', v_order.user_id,
      'credits_granted', 0,
      'balance', COALESCE(v_user_balance, 0)
    );
  END IF;

  v_new_balance := COALESCE(v_user_balance, 0) + v_order.credits_granted;

  UPDATE public.users
  SET credits_balance = v_new_balance,
      tier = CASE
        WHEN p_target_tier IN ('pro', 'guru') AND p_tx_type = 'subscription_grant' THEN p_target_tier
        ELSE tier
      END,
      updated_at = now()
  WHERE id = v_order.user_id;

  INSERT INTO public.credit_transactions (
    user_id,
    amount,
    balance_after,
    tx_type,
    reference_id,
    description
  ) VALUES (
    v_order.user_id,
    v_order.credits_granted,
    v_new_balance,
    p_tx_type,
    v_ref_id,
    COALESCE(p_description, 'Wallet Balance Top-Up')
  );

  UPDATE public.payment_orders
  SET status = 'succeeded',
      dodo_payment_id = COALESCE(NULLIF(trim(p_provider_payment_id), ''), dodo_payment_id),
      provider_order_id = COALESCE(NULLIF(trim(p_provider_payment_id), ''), provider_order_id),
      tax_amount_minor = GREATEST(0, COALESCE(p_tax_amount_minor, 0)),
      settlement_amount_minor = COALESCE(p_settlement_amount_minor, settlement_amount_minor),
      settlement_currency = COALESCE(NULLIF(trim(p_settlement_currency), ''), settlement_currency),
      raw_event_id = COALESCE(NULLIF(trim(p_event_id), ''), raw_event_id),
      updated_at = now()
  WHERE id = v_order.id;

  RETURN jsonb_build_object(
    'ok', true,
    'idempotent', false,
    'order_id', v_order.id,
    'user_id', v_order.user_id,
    'credits_granted', v_order.credits_granted,
    'balance', v_new_balance,
    'reference_id', v_ref_id
  );
END;
$$;

REVOKE ALL ON FUNCTION public.settle_payment_order_atomic(
  uuid, text, text, text, text, text, integer, integer, text, text
) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.settle_payment_order_atomic(
  uuid, text, text, text, text, text, integer, integer, text, text
) TO service_role;

-- ---------------------------------------------------------------------------
-- 6. Atomic Payment Reversal / Failure / Refund / Dispute RPC
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.reverse_payment_order_atomic(
  p_order_id uuid,
  p_event_type text,
  p_new_status text,
  p_refund_amount_minor integer DEFAULT 0,
  p_clawback_credits integer DEFAULT 0,
  p_reference_id text DEFAULT NULL,
  p_description text DEFAULT NULL,
  p_event_id text DEFAULT NULL,
  p_provider text DEFAULT 'dodo',
  p_dispute_status text DEFAULT NULL,
  p_failure_reason text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order public.payment_orders%ROWTYPE;
  v_user_balance integer;
  v_actual_clawback integer := 0;
  v_new_balance integer;
  v_event_inserted integer;
  v_shortfall integer := 0;
  v_ref_id text;
BEGIN
  IF p_order_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'MISSING_ORDER_ID');
  END IF;

  IF p_new_status NOT IN ('failed', 'cancelled', 'refunded', 'partially_refunded', 'disputed', 'succeeded') THEN
    RETURN jsonb_build_object('ok', false, 'error', 'INVALID_STATUS');
  END IF;

  SELECT * INTO v_order
  FROM public.payment_orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'ORDER_NOT_FOUND');
  END IF;

  -- Idempotency guard per webhook event id
  IF p_event_id IS NOT NULL AND length(trim(p_event_id)) > 0 THEN
    INSERT INTO public.payment_webhook_events (provider, event_id, event_type, payment_order_id)
    VALUES (COALESCE(p_provider, 'dodo'), trim(p_event_id), COALESCE(p_event_type, 'reversal'), v_order.id)
    ON CONFLICT (provider, event_id) DO NOTHING;
    GET DIAGNOSTICS v_event_inserted = ROW_COUNT;
    IF v_event_inserted = 0 THEN
      RETURN jsonb_build_object('ok', true, 'idempotent', true, 'order_id', v_order.id);
    END IF;
  END IF;

  v_ref_id := COALESCE(NULLIF(trim(p_reference_id), ''), v_order.dodo_payment_id || ':' || COALESCE(p_event_type, 'reversal'));

  -- Claw back wallet credits safely if requested and order had previously been credited
  IF COALESCE(p_clawback_credits, 0) > 0 AND v_order.status IN ('succeeded', 'partially_refunded', 'disputed') THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.credit_transactions
      WHERE tx_type = 'account_adjustment' AND reference_id = v_ref_id
    ) THEN
      SELECT credits_balance INTO v_user_balance
      FROM public.users
      WHERE id = v_order.user_id
      FOR UPDATE;

      IF FOUND THEN
        v_actual_clawback := LEAST(GREATEST(COALESCE(v_user_balance, 0), 0), p_clawback_credits);
        v_shortfall := GREATEST(0, p_clawback_credits - v_actual_clawback);
        v_new_balance := GREATEST(0, COALESCE(v_user_balance, 0) - v_actual_clawback);

        IF v_actual_clawback > 0 THEN
          UPDATE public.users
          SET credits_balance = v_new_balance,
              updated_at = now()
          WHERE id = v_order.user_id;
        END IF;

        INSERT INTO public.credit_transactions (
          user_id,
          amount,
          balance_after,
          tx_type,
          reference_id,
          description
        ) VALUES (
          v_order.user_id,
          -v_actual_clawback,
          v_new_balance,
          'account_adjustment',
          v_ref_id,
          COALESCE(p_description, 'Payment reversal adjustment')
            || CASE WHEN v_shortfall > 0 THEN format(' (unrecovered shortfall: %s units)', v_shortfall) ELSE '' END
        );
      END IF;
    END IF;
  END IF;

  UPDATE public.payment_orders
  SET status = p_new_status,
      refunded_amount_minor = CASE
        WHEN COALESCE(p_refund_amount_minor, 0) > 0
          THEN GREATEST(refunded_amount_minor, p_refund_amount_minor)
        ELSE refunded_amount_minor
      END,
      dispute_status = COALESCE(NULLIF(trim(p_dispute_status), ''), dispute_status),
      failure_reason = COALESCE(NULLIF(trim(p_failure_reason), ''), failure_reason),
      raw_event_id = COALESCE(NULLIF(trim(p_event_id), ''), raw_event_id),
      updated_at = now()
  WHERE id = v_order.id;

  RETURN jsonb_build_object(
    'ok', true,
    'idempotent', false,
    'order_id', v_order.id,
    'new_status', p_new_status,
    'credits_clawed_back', v_actual_clawback,
    'shortfall_credits', v_shortfall
  );
END;
$$;

REVOKE ALL ON FUNCTION public.reverse_payment_order_atomic(
  uuid, text, text, integer, integer, text, text, text, text, text, text
) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reverse_payment_order_atomic(
  uuid, text, text, integer, integer, text, text, text, text, text, text
) TO service_role;

-- ---------------------------------------------------------------------------
-- 7. Atomic Chart Intelligence Unlock RPC (single tx, profile-scoped, idempotent)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.unlock_chart_intelligence_atomic(
  p_user_id uuid,
  p_profile_id uuid,
  p_amount integer,
  p_reference_id text,
  p_description text,
  p_unlock_source text DEFAULT 'credits'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_profile_owner uuid;
  v_is_activated boolean;
  v_existing_id uuid;
  v_balance integer;
  v_new_balance integer;
  v_charge integer;
  v_ref_id text;
  v_unlock_id uuid;
BEGIN
  IF p_user_id IS NULL OR p_profile_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'MISSING_IDS');
  END IF;

  IF p_unlock_source NOT IN ('credits', 'complimentary', 'admin_grant') THEN
    RETURN jsonb_build_object('ok', false, 'error', 'INVALID_UNLOCK_SOURCE');
  END IF;

  -- Verify profile ownership & activation
  SELECT user_id, is_activated
  INTO v_profile_owner, v_is_activated
  FROM public.profiles
  WHERE id = p_profile_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'PROFILE_NOT_FOUND');
  END IF;

  IF v_profile_owner <> p_user_id THEN
    RETURN jsonb_build_object('ok', false, 'error', 'PROFILE_FORBIDDEN');
  END IF;

  IF NOT COALESCE(v_is_activated, false) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'PROFILE_NOT_ACTIVATED');
  END IF;

  -- Idempotency: return cleanly if already unlocked
  SELECT id INTO v_existing_id
  FROM public.chart_intelligence_unlocks
  WHERE profile_id = p_profile_id AND refunded_at IS NULL;

  IF FOUND THEN
    SELECT credits_balance INTO v_balance FROM public.users WHERE id = p_user_id;
    RETURN jsonb_build_object(
      'ok', true,
      'already_unlocked', true,
      'unlock_id', v_existing_id,
      'credits_charged', 0,
      'balance', COALESCE(v_balance, 0)
    );
  END IF;

  v_charge := GREATEST(0, COALESCE(p_amount, 0));
  v_ref_id := COALESCE(NULLIF(trim(p_reference_id), ''), 'ci_unlock:' || p_profile_id::text);

  -- Allow re-unlocking a profile whose prior unlock was explicitly refunded
  -- (concurrent duplicate calls are already serialized by profiles FOR UPDATE above)
  IF EXISTS (
    SELECT 1 FROM public.credit_transactions
    WHERE tx_type = 'chart_intelligence_unlock' AND reference_id = v_ref_id
  ) THEN
    v_ref_id := v_ref_id || ':reunlock:' || gen_random_uuid()::text;
  END IF;

  SELECT credits_balance INTO v_balance
  FROM public.users
  WHERE id = p_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'USER_NOT_FOUND');
  END IF;

  v_new_balance := COALESCE(v_balance, 0);

  IF v_charge > 0 THEN
    IF v_new_balance < v_charge THEN
      RETURN jsonb_build_object(
        'ok', false,
        'error', 'INSUFFICIENT_CREDITS',
        'required_credits', v_charge,
        'balance', v_new_balance
      );
    END IF;

    v_new_balance := v_new_balance - v_charge;

    UPDATE public.users
    SET credits_balance = v_new_balance,
        updated_at = now()
    WHERE id = p_user_id;

    INSERT INTO public.credit_transactions (
      user_id,
      amount,
      balance_after,
      tx_type,
      reference_id,
      description
    ) VALUES (
      p_user_id,
      -v_charge,
      v_new_balance,
      'chart_intelligence_unlock',
      v_ref_id,
      COALESCE(p_description, 'Chart Intelligence Dashboard Unlock')
    );
  END IF;

  INSERT INTO public.chart_intelligence_unlocks (
    user_id,
    profile_id,
    unlock_source,
    credits_charged,
    charge_reference_id
  ) VALUES (
    p_user_id,
    p_profile_id,
    p_unlock_source,
    v_charge,
    v_ref_id
  )
  RETURNING id INTO v_unlock_id;

  RETURN jsonb_build_object(
    'ok', true,
    'already_unlocked', false,
    'unlock_id', v_unlock_id,
    'credits_charged', v_charge,
    'balance', v_new_balance
  );
END;
$$;

REVOKE ALL ON FUNCTION public.unlock_chart_intelligence_atomic(
  uuid, uuid, integer, text, text, text
) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.unlock_chart_intelligence_atomic(
  uuid, uuid, integer, text, text, text
) TO service_role;

COMMIT;
