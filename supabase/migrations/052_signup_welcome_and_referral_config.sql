-- ============================================================================
-- Migration 052: Config-Driven Signup Welcome Balance & Referral Defaults
-- Addresses: COM-001, COM-002 (and re-asserts SEC-006 execute restriction)
--
-- Safety notes:
--   - Forward-only additive migration. Zero edits to historical 001/003.
--   - Reads authoritative public.platform_settings (key = 'pricing_config')
--     with validated fallbacks matching DEFAULT_PRICING_CONFIG:
--       * signup_welcome_credits  -> fallback 500 ($0.500)
--       * referral_reward_credits -> fallback 0   (paused)
--   - Keeps initial public.users.credits_balance, welcome_bonus ledger amount,
--     balance_after, and description strictly consistent.
--   - Inserts welcome_bonus ledger row ONLY when welcome balance > 0 (no $0 rows).
--   - Preserves referral attribution (referred_by + referrals row) while setting
--     reward_credits = configured amount (0 when paused — zero unintended liability).
--   - Does NOT modify existing user balances, historical credit_transactions,
--     or historical referrals rows.
-- ============================================================================

BEGIN;

-- 1. Align table column defaults with approved commercial configuration
ALTER TABLE public.users
  ALTER COLUMN credits_balance SET DEFAULT 500;

ALTER TABLE public.referrals
  ALTER COLUMN reward_credits SET DEFAULT 0;

-- 2. Update handle_new_user() to consume authoritative platform_settings.pricing_config
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_ref_code text;
  ref_by_uuid uuid;
  ref_code_input text;
  inserted_user_id uuid;
  v_pricing_json jsonb := '{}'::jsonb;
  v_raw_welcome text;
  v_raw_referral text;
  v_welcome_credits integer := 500;  -- Default fallback matches DEFAULT_PRICING_CONFIG
  v_referral_reward integer := 0;    -- Default fallback matches DEFAULT_PRICING_CONFIG (paused)
BEGIN
  -- Read authoritative pricing_config without failing signup if row is absent
  SELECT COALESCE(ps.value_json, '{}'::jsonb)
    INTO v_pricing_json
  FROM public.platform_settings ps
  WHERE ps.key = 'pricing_config'
  LIMIT 1;

  IF v_pricing_json IS NULL THEN
    v_pricing_json := '{}'::jsonb;
  END IF;

  -- Safely parse signup_welcome_credits (non-negative finite integer; fallback 500)
  v_raw_welcome := btrim(COALESCE(v_pricing_json ->> 'signup_welcome_credits', ''));
  IF v_raw_welcome ~ '^\d+(\.\d+)?$' THEN
    IF v_raw_welcome::numeric >= 0 AND v_raw_welcome::numeric <= 2000000000 THEN
      v_welcome_credits := round(v_raw_welcome::numeric)::integer;
    END IF;
  END IF;

  -- Safely parse referral_reward_credits (non-negative finite integer; fallback 0)
  v_raw_referral := btrim(COALESCE(v_pricing_json ->> 'referral_reward_credits', ''));
  IF v_raw_referral ~ '^\d+(\.\d+)?$' THEN
    IF v_raw_referral::numeric >= 0 AND v_raw_referral::numeric <= 2000000000 THEN
      v_referral_reward := round(v_raw_referral::numeric)::integer;
    END IF;
  END IF;

  -- Generate unique referral code
  new_ref_code := public.generate_referral_code();
  WHILE EXISTS (SELECT 1 FROM public.users WHERE referral_code = new_ref_code) LOOP
    new_ref_code := public.generate_referral_code();
  END LOOP;

  -- Optional referral attribution (never blocks signup if code is invalid)
  ref_code_input := NULLIF(btrim(COALESCE(new.raw_user_meta_data ->> 'referral_code', '')), '');
  IF ref_code_input IS NOT NULL THEN
    SELECT id INTO ref_by_uuid
    FROM public.users
    WHERE referral_code = upper(ref_code_input)
    LIMIT 1;
  END IF;

  INSERT INTO public.users (
    id, email, full_name, credits_balance, referral_code, referred_by, must_change_password
  ) VALUES (
    new.id,
    new.email,
    COALESCE(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    v_welcome_credits,
    new_ref_code,
    ref_by_uuid,
    COALESCE((new.raw_user_meta_data ->> 'must_change_password')::boolean, false)
  )
  ON CONFLICT (id) DO NOTHING
  RETURNING id INTO inserted_user_id;

  -- Write matching welcome_bonus ledger row ONLY when welcome balance > 0
  IF inserted_user_id IS NOT NULL AND v_welcome_credits > 0 THEN
    INSERT INTO public.credit_transactions (
      user_id, amount, balance_after, tx_type, reference_id, description
    ) VALUES (
      inserted_user_id,
      v_welcome_credits,
      v_welcome_credits,
      'welcome_bonus',
      inserted_user_id::text,
      'Welcome balance — $' || to_char(v_welcome_credits::numeric / 1000.0, 'FM999990.000') || ' signup credit'
    );
  END IF;

  -- Preserve referral attribution while using authoritative configured reward (0 when paused)
  IF ref_by_uuid IS NOT NULL AND ref_by_uuid <> new.id THEN
    INSERT INTO public.referrals (referrer_id, referee_id, status, reward_credits)
    VALUES (ref_by_uuid, new.id, 'pending', v_referral_reward)
    ON CONFLICT (referee_id) DO NOTHING;
  END IF;

  RETURN new;
END;
$$;

-- Re-assert SEC-006: keep trigger function non-executable directly by client roles
REVOKE EXECUTE ON FUNCTION public.handle_new_user()
  FROM PUBLIC, anon, authenticated;

COMMIT;
