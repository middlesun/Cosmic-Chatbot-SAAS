-- =============================================================================
-- Migration 042: Time Tracker Personalised Almanac Cache (PROPOSED)
-- Status: PROPOSED / NOT APPLIED LIVE (awaiting explicit founder approval)
-- Purpose: Stores deterministic content-addressed AI Almanac readings
--          keyed by (user_id, profile_id, cache_key) so cached revisits are
--          instantaneous and cost zero LLM tokens or credits.
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.profile_almanac_cache (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  cache_key TEXT NOT NULL,
  horizon_kind TEXT NOT NULL CHECK (horizon_kind IN ('daily', 'weekly', 'monthly')),
  period_key TEXT NOT NULL,
  intent_lens_id TEXT NOT NULL,
  model_used TEXT,
  reading_json JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT profile_almanac_cache_unique UNIQUE (user_id, profile_id, cache_key)
);

CREATE INDEX IF NOT EXISTS idx_profile_almanac_cache_lookup
  ON public.profile_almanac_cache (user_id, profile_id, cache_key);

CREATE INDEX IF NOT EXISTS idx_profile_almanac_cache_updated
  ON public.profile_almanac_cache (updated_at DESC);

ALTER TABLE public.profile_almanac_cache ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own almanac cache" ON public.profile_almanac_cache;
CREATE POLICY "Users can view own almanac cache"
  ON public.profile_almanac_cache
  FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can manage own almanac cache" ON public.profile_almanac_cache;
CREATE POLICY "Users can manage own almanac cache"
  ON public.profile_almanac_cache
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
