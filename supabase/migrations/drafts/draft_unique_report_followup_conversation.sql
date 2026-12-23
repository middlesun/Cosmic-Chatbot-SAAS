-- DRAFT ONLY — DO NOT RUN BLINDLY AGAINST PRODUCTION.
--
-- Before promoting/applying this migration:
-- 1. Verify the live Supabase migration sequence number (repo snapshot only
--    shows 001–022, 049, 050; live DB may already have higher numbers).
-- 2. Run this READ-ONLY duplicate check first in Supabase SQL Editor:
--
--      SELECT linked_report_id, COUNT(*) AS dup_count,
--             array_agg(id ORDER BY created_at ASC) AS conversation_ids
--      FROM public.conversations
--      WHERE linked_report_id IS NOT NULL
--        AND mode_type = 'report_followup'
--      GROUP BY linked_report_id
--      HAVING COUNT(*) > 1
--      ORDER BY dup_count DESC;
--
--    If any rows are returned, reconcile duplicates (preserving the oldest
--    conversation referenced by report_orders.linked_conversation_id and
--    re-assigning or archiving extras — never delete user messages blindly)
--    BEFORE creating the unique index below.
--
-- 3. Note: secondary consultant/forceNew threads created via
--    POST /api/reports/orders/:id/followup-chat automatically fall back to
--    mode_type = 'reading' (with linked_report_id still populated) if this
--    unique index is active, so every order has at most ONE primary
--    mode_type = 'report_followup' thread while keeping multi-consultant
--    follow-ups working seamlessly.

CREATE UNIQUE INDEX IF NOT EXISTS conversations_unique_primary_report_followup_idx
  ON public.conversations (linked_report_id)
  WHERE linked_report_id IS NOT NULL
    AND mode_type = 'report_followup';
