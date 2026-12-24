-- Migration 055: Phase 07 — Commercial Ledger Fund Classification tx_type Values
--
-- Forward-only additive migration:
--   - Widens `public.credit_transactions.tx_type` CHECK constraint to distinguish:
--       * `manual_topup`       (external payment recorded by Admin: PayPal, bank transfer, other)
--       * `admin_bonus`        (complimentary grant by Admin)
--       * `account_adjustment` (reconciliation / correction entry)
--       * `promo_bonus`        (promotional bonus credit)
--       * `signup_bonus`       (alias alongside existing `welcome_bonus`)
--   - Preserves ALL historical `tx_type` values including `admin_adjustment`.
--   - Does NOT relabel or mutate any existing ledger rows.
--   - Does NOT alter Migration 051 locks on `deduct_user_credits` / `grant_user_credits`
--     or client table write privileges.
--
-- Apply manually in Supabase SQL Editor after founder approval.

do $$
begin
  if exists (
    select 1
    from pg_constraint
    where conname = 'credit_transactions_tx_type_check'
      and conrelid = 'public.credit_transactions'::regclass
  ) then
    alter table public.credit_transactions
      drop constraint credit_transactions_tx_type_check;
  end if;
end $$;

alter table public.credit_transactions
  add constraint credit_transactions_tx_type_check
  check (
    tx_type in (
      'purchase',
      'subscription_grant',
      'manual_topup',
      'chat_usage',
      'profile_activation',
      'report_order',
      'consultation',
      'life_portrait',
      'portable_export',
      'referral_bonus',
      'admin_adjustment',
      'account_adjustment',
      'admin_bonus',
      'promo_bonus',
      'refund',
      'welcome_bonus',
      'signup_bonus'
    )
  );

-- Explicit Migration 051 safety assertion: keep client write privileges revoked
revoke insert, update, delete on table public.credit_transactions from anon, authenticated;
