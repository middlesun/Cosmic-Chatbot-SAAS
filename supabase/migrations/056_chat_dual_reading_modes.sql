-- Migration 056: Phase 09 — Chat Simple | Detailed Dual Intelligence
-- Purpose:
--   1. Persist companion `simple_content` alongside authoritative `content` (Detailed)
--      from a SINGLE analytical investigation & completion so switching between Simple
--      and Detailed is instantaneous, zero-cost, and zero-contradiction.
--   2. Track `reading_mode_default` per message (optional metadata) and
--      `users.default_reading_mode` preference (defaults to 'detailed').
--
-- Safety:
--   - Forward-only, additive, idempotent (`IF NOT EXISTS`).
--   - Historical messages retain `simple_content = NULL` (UI honestly states
--     "Simple view unavailable for earlier responses" instead of slicing text).
--   - Does NOT touch billing weights, RLS write locks (Migration 051), or live orders.
--
-- Preflight check (read-only):
--   SELECT table_name, column_name, data_type, is_nullable, column_default
--   FROM information_schema.columns
--   WHERE table_schema = 'public'
--     AND ((table_name = 'messages' AND column_name IN ('simple_content', 'reading_mode_default'))
--       OR (table_name = 'users' AND column_name = 'default_reading_mode'));
--
-- Post-apply verify (read-only):
--   SELECT count(*) AS total_messages,
--          count(simple_content) AS with_simple_content
--   FROM public.messages;
--   SELECT default_reading_mode, count(*) FROM public.users GROUP BY 1;

ALTER TABLE public.messages
  ADD COLUMN IF NOT EXISTS simple_content text NULL;

ALTER TABLE public.messages
  ADD COLUMN IF NOT EXISTS reading_mode_default text NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'messages_reading_mode_default_check'
      AND conrelid = 'public.messages'::regclass
  ) THEN
    ALTER TABLE public.messages
      ADD CONSTRAINT messages_reading_mode_default_check
      CHECK (reading_mode_default IS NULL OR reading_mode_default IN ('simple', 'detailed'));
  END IF;
END $$;

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS default_reading_mode text NOT NULL DEFAULT 'detailed';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'users_default_reading_mode_check'
      AND conrelid = 'public.users'::regclass
  ) THEN
    ALTER TABLE public.users
      ADD CONSTRAINT users_default_reading_mode_check
      CHECK (default_reading_mode IN ('simple', 'detailed'));
  END IF;
END $$;

COMMENT ON COLUMN public.messages.simple_content IS
  'Companion plain-language reading derived from the exact same single investigation as `content` (Detailed). NULL for historical messages or when dual-output delimiter parsing fell back cleanly.';

COMMENT ON COLUMN public.messages.reading_mode_default IS
  'User reading mode active when this message was generated (simple or detailed).';

COMMENT ON COLUMN public.users.default_reading_mode IS
  'Persisted Chat reading mode preference across sessions (default: detailed).';
