-- =============================================================================
-- Migration 044: Additive Dedup Form A & Pre-Rendered Hybrid Markdown Snapshots
--
-- Additive, idempotent migration (DO NOT apply to live Supabase without
-- explicit founder authorization).
--
-- Scope:
--   1. `public.profile_analytical_snapshots`:
--      - `natal_dedup_gz jsonb`: gzip_b64_v1 envelope of canonical NatalDedupDocument
--      - `natal_md_full_gz jsonb`: gzip_b64_v1 envelope of full Hybrid .md sheet
--      - `natal_md_micro text`: pre-rendered ~35-55 KB fast consultation .md sheet
--   2. `public.profile_temporal_snapshots`:
--      - `temporal_dedup_gz jsonb`: gzip_b64_v1 envelope of canonical TemporalDedupDocument
--      - `temporal_md_full_gz jsonb`: gzip_b64_v1 envelope of full Temporal Hybrid .md section
--
-- Strictly preserves all existing tables, columns, RLS policies, RPCs, and triggers.
-- =============================================================================

ALTER TABLE public.profile_analytical_snapshots
  ADD COLUMN IF NOT EXISTS natal_dedup_gz jsonb,
  ADD COLUMN IF NOT EXISTS natal_md_full_gz jsonb,
  ADD COLUMN IF NOT EXISTS natal_md_micro text;

ALTER TABLE public.profile_temporal_snapshots
  ADD COLUMN IF NOT EXISTS temporal_dedup_gz jsonb,
  ADD COLUMN IF NOT EXISTS temporal_md_full_gz jsonb;
