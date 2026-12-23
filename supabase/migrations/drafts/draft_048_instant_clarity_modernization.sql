-- =============================================================================
-- DRAFT MIGRATION — DO NOT APPLY BLINDLY WITHOUT RECONCILING WITH LIVE DB
-- File: supabase/migrations/drafts/draft_048_instant_clarity_modernization.sql
--
-- Status: DRAFT (pending reconciliation after live migration 046 / 047).
-- Never modify historical migrations 001–046.
-- Before applying to production, confirm exact latest applied migration number
-- in Supabase and copy/renumber this additive script accordingly.
--
-- What this additive draft adds:
--   1. Nullable immutable birth/profile snapshot columns on public.report_orders
--      (`profile_snapshot_json`, `partner_profile_snapshot_json`) so historical
--      consultations retain the exact birth data used at generation time.
--   2. Dedicated Admin-only `public.report_order_traces` table for full,
--      un-truncated Instant Clarity Inspector execution traces with a separate
--      90-day payload retention window (`expires_at`) — permanent order metadata
--      on `public.report_orders` is never affected when trace payloads expire.
--      RLS is strictly Admin-only (`public.users.is_admin = true`); zero public
--      or customer SELECT policies exist.
--   3. Idempotent `INSERT ... ON CONFLICT (slug) DO NOTHING` seed for the
--      editable Prompt Library modifier `aci_comprehensive_consultation`.
--      Worker logic must read this modifier dynamically from `system_prompts`,
--      never hardcoding astrological prompt bodies.
-- =============================================================================

-- 1. Immutable generation-time profile snapshots on report_orders (additive)
ALTER TABLE public.report_orders
  ADD COLUMN IF NOT EXISTS profile_snapshot_json jsonb,
  ADD COLUMN IF NOT EXISTS partner_profile_snapshot_json jsonb;

-- 2. Dedicated full-fidelity execution trace store (Admin-only RLS)
CREATE TABLE IF NOT EXISTS public.report_order_traces (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.report_orders(id) ON DELETE CASCADE,
  trace_schema_version text NOT NULL DEFAULT 'ic_trace_v1',
  final_status text NOT NULL DEFAULT 'pending',
  investigative_mandate_json jsonb,
  profile_snapshots_json jsonb,
  resolved_config_json jsonb,
  prompt_assembly_json jsonb,
  evidence_payload_json jsonb,
  stages_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  deterministic_findings_json jsonb,
  defects_found_json jsonb,
  remaining_defects_json jsonb,
  final_markdown text,
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '90 days'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_report_order_traces_order_id
  ON public.report_order_traces(order_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_report_order_traces_expires_at
  ON public.report_order_traces(expires_at);

ALTER TABLE public.report_order_traces ENABLE ROW LEVEL SECURITY;

-- Zero public/customer access. Only admins (users.is_admin = true) may read/manage traces.
DROP POLICY IF EXISTS "Admins can manage report order traces" ON public.report_order_traces;
CREATE POLICY "Admins can manage report order traces"
  ON public.report_order_traces
  FOR ALL
  USING (
    EXISTS (
      SELECT 1
      FROM public.users u
      WHERE u.id = auth.uid()
        AND u.is_admin = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.users u
      WHERE u.id = auth.uid()
        AND u.is_admin = true
    )
  );

-- 3. Optional idempotent seed for editable Comprehensive Consultation Modifier
--    (Editable inside Admin Prompt Library; never hardcoded in worker logic.)
INSERT INTO public.system_prompts (
  slug,
  category,
  display_name,
  subtitle,
  prompt_body,
  version,
  previous_versions,
  is_active,
  tags,
  sort_order,
  description
)
VALUES (
  'aci_comprehensive_consultation',
  'master_prompts',
  'ACI Comprehensive Consultation Modifier',
  'Scope-led multi-question synthesis instructions for Vedic Instant Clarity consultations',
  $prompt$You are conducting a comprehensive, scope-led Vedic Instant Clarity consultation rather than answering a single isolated chat question.

Treat the primary inquiry, every promised deliverable, any intake details, and any additional customer questions as one unified investigative mandate.

1. Conduct One Cohesive Investigation
- Synthesize underlying natal promise, supporting and constraining factors, divisional confirmations, planetary strengths, yogas, and relevant temporal activations together before structuring your findings.
- Do not produce disconnected mini-answers that repeat the same placements or contradict one another across sections.

2. Cover Every Promised Deliverable Completely
- Address each deliverable explicitly with calm, plain-English interpretation grounded in classical Jyotish evidence.
- Keep Support and Constraint distinct (never net or subtract opposing influences into a single score).
- Never invent probability percentages, composite life scores, or unsupported dates.

3. Maintain Epistemic Honesty & Human Agency
- Distinguish clearly between firm natal configurations, time-bound activations, and areas sensitive to birth-time accuracy or unavailable evidence.
- When real-world circumstances, health, legal duties, or safety considerations apply, keep practical judgment primary over astrological timing.

4. Write in the Modern Observatory Journal Voice
- Organized, dignified, compassionate, and clear for everyday readers while retaining exact Jyotish terminology with quiet plain-English explanations.
- Avoid filler, fatalism, fear-mongering, melodrama, or ritual/gemstone upsells.$prompt$,
  1,
  '[]'::jsonb,
  true,
  ARRAY['instant_clarity', 'adaptive_ci', 'vedic', 'comprehensive']::text[],
  45,
  'Preliminary scope-led modifier for Vedic Instant Clarity consultations. Referenced via Global Instant Clarity Settings (comprehensive_modifier_slug) and editable in Prompt Library.'
)
ON CONFLICT (slug) DO NOTHING;
