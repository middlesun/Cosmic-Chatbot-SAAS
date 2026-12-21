-- Migration 046: Additive Conversation Transcript Snapshot support for public.notes
-- Forward-only, idempotent migration (does NOT modify historical migrations 001-045).
-- Enables saving immutable full-conversation transcripts (Markdown + timing widgets + metadata)
-- independently from live conversations so deleting a thread never deletes or corrupts saved notes.

ALTER TABLE public.notes
  ADD COLUMN IF NOT EXISTS note_type text NOT NULL DEFAULT 'insight';

ALTER TABLE public.notes
  ADD COLUMN IF NOT EXISTS transcript_json jsonb NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'notes_note_type_check'
      AND conrelid = 'public.notes'::regclass
  ) THEN
    ALTER TABLE public.notes
      ADD CONSTRAINT notes_note_type_check
      CHECK (note_type IN ('insight', 'conversation'));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_notes_user_type_created
  ON public.notes (user_id, note_type, created_at DESC);

COMMENT ON COLUMN public.notes.note_type IS
  'Distinguishes single saved insights (insight) from immutable full-conversation snapshots (conversation).';

COMMENT ON COLUMN public.notes.transcript_json IS
  'Immutable read-only snapshot of a saved conversation transcript (messages, timing widgets, tarot spread, entity citations, astrologer & profile labels). Never injected into AI context or memory.';
