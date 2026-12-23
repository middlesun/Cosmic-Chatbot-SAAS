-- ============================================================================
-- DRAFT MIGRATION — DO NOT APPLY AUTOMATICALLY TO PRODUCTION
-- File: supabase/migrations/drafts/draft_048_instant_clarity_modernization.sql
-- Purpose: Additive schema support for Vedic Instant Clarity Modernization:
--   1. Immutable checkout profile snapshots on public.report_orders
--   2. Complete Admin-only forensic execution traces in public.report_order_traces
--   3. Idempotent seed for Prompt Library modifier 'aci_comprehensive_consultation'
--
-- Safety notes:
--   - Additive only (zero destructive table or column removals).
--   - Strict Admin-only RLS on public.report_order_traces (zero public read).
--   - Safe to re-run (IF NOT EXISTS / ON CONFLICT (slug) DO NOTHING).
--   - Founder review & explicit approval required before applying to live DB.
-- ============================================================================

-- 1. Immutable checkout birth-chart profile snapshots on report_orders
ALTER TABLE public.report_orders
  ADD COLUMN IF NOT EXISTS profile_snapshot_json jsonb,
  ADD COLUMN IF NOT EXISTS partner_profile_snapshot_json jsonb;

COMMENT ON COLUMN public.report_orders.profile_snapshot_json IS
  'Immutable snapshot of the primary profile birth details confirmed at checkout so later profile edits never alter purchased order identity.';

COMMENT ON COLUMN public.report_orders.partner_profile_snapshot_json IS
  'Immutable snapshot of the partner profile birth details confirmed at checkout for dual-chart synastry orders.';

-- 2. Complete, immutable forensic execution traces (Admin-only)
CREATE TABLE IF NOT EXISTS public.report_order_traces (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  report_order_id uuid NOT NULL REFERENCES public.report_orders(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  schema_version text NOT NULL DEFAULT 'ic_order_trace.1.0',
  final_status text NOT NULL DEFAULT 'completed',
  error_code text,
  trace_json jsonb NOT NULL,
  retention_expires_at timestamptz,
  captured_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_report_order_traces_order_captured
  ON public.report_order_traces (report_order_id, captured_at DESC);

CREATE INDEX IF NOT EXISTS idx_report_order_traces_retention_expires
  ON public.report_order_traces (retention_expires_at);

ALTER TABLE public.report_order_traces ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS report_order_traces_admin_select ON public.report_order_traces;
CREATE POLICY report_order_traces_admin_select
  ON public.report_order_traces
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM public.users u
      WHERE u.id = auth.uid()
        AND u.is_admin = true
    )
  );

DROP POLICY IF EXISTS report_order_traces_admin_insert ON public.report_order_traces;
CREATE POLICY report_order_traces_admin_insert
  ON public.report_order_traces
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.users u
      WHERE u.id = auth.uid()
        AND u.is_admin = true
    )
  );

-- 3. Idempotent Prompt Library seed for comprehensive consultation modifier
INSERT INTO public.system_prompts (
  slug,
  category,
  display_name,
  prompt_body,
  is_active
)
VALUES (
  'aci_comprehensive_consultation',
  'master_prompts',
  'ACI Comprehensive Consultation Modifier',
  'Deliver a thorough, grounded, plain-English yet classically exact Vedic astrology consultation. Address every promised deliverable in the investigative mandate directly using the provided Chart Intelligence and Temporal evidence only. Keep Support and Constraint factors strictly separate (never subtract into a net score, never invent event probability percentages or composite scores). State uncertainty and birth-time sensitivity honestly, respect human agency, and never use fear-mongering, fatalism, medical/legal diagnosis, or ritual/gemstone upsells.',
  true
)
ON CONFLICT (slug) DO NOTHING;
