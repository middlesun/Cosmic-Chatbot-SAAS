-- ============================================================================
-- DRAFT MIGRATION (DO NOT APPLY BLINDLY)
-- ============================================================================
-- Purpose: Add independent AI provider cost tracking and prospective billing
--          snapshot columns to public.messages for profitability visibility
--          and weighted-token calibration (~50× API cost benchmark).
--
-- IMPORTANT BEFORE APPLYING:
-- 1. Verify the highest applied migration number in your live Supabase project
--    (repo currently includes 001–022, 049, 050 on disk).
-- 2. Rename this file to the next sequential additive migration number
--    (e.g. 051_messages_actual_cost_and_pricing_snapshot.sql) before running.
-- 3. Never modify historical migrations 001–031.
-- 4. Runtime code gracefully falls back if these columns are not yet present,
--    so deploying application code before applying this SQL will not break chat.
-- ============================================================================

ALTER TABLE public.messages
  ADD COLUMN IF NOT EXISTS actual_cost_usd numeric(12,6),
  ADD COLUMN IF NOT EXISTS estimated_cost_usd numeric(12,6),
  ADD COLUMN IF NOT EXISTS pricing_snapshot_json jsonb,
  ADD COLUMN IF NOT EXISTS reasoning_tokens integer,
  ADD COLUMN IF NOT EXISTS cached_tokens integer;

COMMENT ON COLUMN public.messages.actual_cost_usd IS
  'Authoritative provider-reported USD cost summed across billable main/continuation calls for this turn (excluding absorbed background calls). Used for margin analysis and calibration only — never replaces weighted-token runtime charging.';

COMMENT ON COLUMN public.messages.estimated_cost_usd IS
  'Fallback estimated USD cost when provider did not return usage.cost. Kept separate from actual_cost_usd so Admin margin reports can distinguish reported vs. estimated cost.';

COMMENT ON COLUMN public.messages.pricing_snapshot_json IS
  'Immutable snapshot of the weighted-token parameters applied when charging this turn (billing_mode, input_weight, output_weight, global_multiplier, model_multiplier_applied, model_id, min_units, max_units, deep_audit_applied, deep_audit_multiplier).';

COMMENT ON COLUMN public.messages.reasoning_tokens IS
  'Provider-reported reasoning tokens for the turn (informational; not double-counted against completion tokens).';

COMMENT ON COLUMN public.messages.cached_tokens IS
  'Provider-reported cached prompt tokens for the turn (informational; useful for calibrating input token weights).';
