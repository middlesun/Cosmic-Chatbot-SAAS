-- =============================================================================
-- DRAFT MIGRATION 058 — Unified Multilingual Chat Translations & Typography
-- STATUS: REVIEW-ONLY DRAFT — DO NOT AUTO-EXECUTE.
--
-- Reservation Note:
--   - Migration 056 (chat dual reading modes) is already applied in production.
--   - Migration 057 belongs exclusively to Instant Clarity and is already applied.
--   - Migration 058 is provisionally reserved for ChatBot Workstream D (Phase B),
--     pending central integration review and founder approval.
--
-- Scope:
--   1. public.message_translations: Persistent zero-credit translation cache
--      for Council, Consultants (Companions), and Instant Clarity follow-up chats.
--      Supports separate entries per (message_id, language_code, reading_mode) so
--      Essence ('simple') and Analysis ('detailed') translate independently on demand.
--      NEVER modifies original messages.content or messages.simple_content, and
--      NEVER touches immutable published Instant Clarity report_orders.
--   2. public.users.chat_reading_font: Optional cross-device persistence for
--      Phase A's Reading Font prose typeface selector (nullable, defaults 'default').
--
-- Safety:
--   - Forward-only, additive, idempotent (IF NOT EXISTS).
--   - Zero changes to billing weights, wallet RPCs, or historical migrations 001–057.
-- =============================================================================

-- 1. Persistent chat message translation cache
CREATE TABLE IF NOT EXISTS public.message_translations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id uuid NOT NULL REFERENCES public.messages(id) ON DELETE CASCADE,
  conversation_id uuid NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  reading_mode text NOT NULL DEFAULT 'detailed'
    CHECK (reading_mode IN ('detailed', 'simple')),
  language_slug text NOT NULL,
  language_code text NOT NULL,
  language_name text NOT NULL,
  dir text NOT NULL DEFAULT 'ltr'
    CHECK (dir IN ('ltr', 'rtl')),
  source_language_code text NULL,
  translated_content text NOT NULL,
  model_used text NULL,
  tokens_in integer NULL,
  tokens_out integer NULL,
  actual_cost_usd numeric(12, 8) NULL,
  latency_ms integer NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT message_translations_unique_msg_lang_mode
    UNIQUE (message_id, language_code, reading_mode)
);

CREATE INDEX IF NOT EXISTS idx_message_translations_message_id
  ON public.message_translations (message_id);

CREATE INDEX IF NOT EXISTS idx_message_translations_conversation_id
  ON public.message_translations (conversation_id);

CREATE INDEX IF NOT EXISTS idx_message_translations_user_id
  ON public.message_translations (user_id);

ALTER TABLE public.message_translations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own message translations" ON public.message_translations;
CREATE POLICY "Users can view their own message translations"
  ON public.message_translations
  FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own message translations" ON public.message_translations;
CREATE POLICY "Users can insert their own message translations"
  ON public.message_translations
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own message translations" ON public.message_translations;
CREATE POLICY "Users can delete their own message translations"
  ON public.message_translations
  FOR DELETE
  USING (auth.uid() = user_id);

COMMENT ON TABLE public.message_translations IS
  'Cached pure zero-credit translations of chat messages keyed by (message_id, language_code, reading_mode). Original messages remain immutable.';

-- 2. Phase A deferred Reading Font preference column (cross-device sync)
ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS chat_reading_font text NOT NULL DEFAULT 'default';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'users_chat_reading_font_check'
      AND conrelid = 'public.users'::regclass
  ) THEN
    ALTER TABLE public.users
      ADD CONSTRAINT users_chat_reading_font_check
      CHECK (
        chat_reading_font IN (
          'default',
          'plus_jakarta_sans',
          'dm_sans',
          'inter',
          'manrope',
          'newsreader',
          'cormorant_garamond',
          'fraunces'
        )
      );
  END IF;
END $$;

COMMENT ON COLUMN public.users.chat_reading_font IS
  'Optional prose Reading Font choice for astrologer replies (Phase A/B). Default preserves platform --cc-font-body.';

-- Preflight verification (read-only):
--   SELECT table_name FROM information_schema.tables
--    WHERE table_schema = 'public' AND table_name = 'message_translations';
--   SELECT column_name, data_type, column_default
--     FROM information_schema.columns
--    WHERE table_schema = 'public' AND table_name = 'users' AND column_name = 'chat_reading_font';
