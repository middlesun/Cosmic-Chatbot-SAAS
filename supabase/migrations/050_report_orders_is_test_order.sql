-- Additive migration: dedicated flag for credit-free Admin test consultation orders
-- Ensures Admin test runs execute the exact production generation & verification pipeline,
-- record actual model usage / generation_cost_usd, skip credit charges & refunds,
-- and are cleanly excluded from commercial revenue analytics.

BEGIN;

ALTER TABLE public.report_orders
  ADD COLUMN IF NOT EXISTS is_test_order boolean NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS idx_report_orders_is_test_order
  ON public.report_orders (created_at DESC)
  WHERE is_test_order = true;

COMMIT;
