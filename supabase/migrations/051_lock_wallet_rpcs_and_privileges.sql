-- ============================================================================
-- Migration 051: Database Security & Privilege Hardening
-- Addresses: SEC-001, SEC-002, SEC-003, SEC-004, SEC-005, SEC-006
--
-- Safety notes:
--   - Forward-only additive privilege hardening. Zero edits to 001-050.
--   - Preserves exact function signatures, SECURITY DEFINER execution,
--     FOR UPDATE row locks, amount checks, and ledger recording semantics.
--   - Does NOT modify the 6 preparation/repair RPCs or get_knowledge_chart_catalog
--     (already confirmed restricted live).
--   - Does NOT modify existing user balances, ledger rows, or commercial pricing.
--   - Verified in repo: 0 browser client calls to wallet RPCs, snapshot RPCs,
--     public.users writes, financial tables writes, or report_order_translations.
-- ============================================================================

BEGIN;

-- ----------------------------------------------------------------------------
-- SEC-001: Restrict wallet RPC execution exclusively to service_role
-- ----------------------------------------------------------------------------
REVOKE EXECUTE ON FUNCTION public.deduct_user_credits(uuid, integer, text, text, text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.deduct_user_credits(uuid, integer, text, text, text)
  TO service_role;

REVOKE EXECUTE ON FUNCTION public.grant_user_credits(uuid, integer, text, text, text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.grant_user_credits(uuid, integer, text, text, text)
  TO service_role;

-- ----------------------------------------------------------------------------
-- SEC-002: Block direct client privilege escalation on public.users
-- All legitimate account preference & profile updates run server-side via
-- service_role. Preserves owner SELECT RLS policy ("Users view own record").
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Users update own preferences" ON public.users;

REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE public.users
  FROM PUBLIC, anon, authenticated;

-- Revoke any explicit column-level INSERT/UPDATE grants on public.users
DO $$
DECLARE
  col_rec record;
BEGIN
  FOR col_rec IN
    SELECT DISTINCT table_schema, table_name, column_name, privilege_type
    FROM information_schema.column_privileges
    WHERE table_schema = 'public'
      AND table_name = 'users'
      AND grantee IN ('PUBLIC', 'anon', 'authenticated')
      AND privilege_type IN ('INSERT', 'UPDATE')
  LOOP
    EXECUTE format(
      'REVOKE %s (%I) ON TABLE %I.%I FROM PUBLIC, anon, authenticated',
      col_rec.privilege_type,
      col_rec.column_name,
      col_rec.table_schema,
      col_rec.table_name
    );
  END LOOP;
END $$;

-- ----------------------------------------------------------------------------
-- SEC-003: Revoke unnecessary client write/truncate privileges on financial
-- tables (preserves existing owner-scoped SELECT RLS policies & service_role)
-- ----------------------------------------------------------------------------
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE public.credit_transactions
  FROM PUBLIC, anon, authenticated;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE public.payment_orders
  FROM PUBLIC, anon, authenticated;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE public.referrals
  FROM PUBLIC, anon, authenticated;

-- Revoke any explicit column-level INSERT/UPDATE grants on financial tables
DO $$
DECLARE
  col_rec record;
BEGIN
  FOR col_rec IN
    SELECT DISTINCT table_schema, table_name, column_name, privilege_type
    FROM information_schema.column_privileges
    WHERE table_schema = 'public'
      AND table_name IN ('credit_transactions', 'payment_orders', 'referrals')
      AND grantee IN ('PUBLIC', 'anon', 'authenticated')
      AND privilege_type IN ('INSERT', 'UPDATE')
  LOOP
    EXECUTE format(
      'REVOKE %s (%I) ON TABLE %I.%I FROM PUBLIC, anon, authenticated',
      col_rec.privilege_type,
      col_rec.column_name,
      col_rec.table_schema,
      col_rec.table_name
    );
  END LOOP;
END $$;

-- ----------------------------------------------------------------------------
-- SEC-004: Make public.report_order_translations strictly server-only writes
-- Verified: ALL reads/writes run through server/routes/reports.ts using
-- supabaseAdmin after checking order.user_id === req.appUser.id.
-- Preserves existing SELECT access for owners.
-- ----------------------------------------------------------------------------
DO $$
DECLARE
  pol_rec record;
  col_rec record;
BEGIN
  IF to_regclass('public.report_order_translations') IS NOT NULL THEN
    -- Drop client write policies; convert any FOR ALL policy to read-only SELECT
    FOR pol_rec IN
      SELECT policyname, cmd, roles, qual
      FROM pg_policies
      WHERE schemaname = 'public'
        AND tablename = 'report_order_translations'
        AND cmd IN ('INSERT', 'UPDATE', 'DELETE', 'ALL')
    LOOP
      EXECUTE format(
        'DROP POLICY IF EXISTS %I ON public.report_order_translations',
        pol_rec.policyname
      );
      IF pol_rec.cmd = 'ALL' AND pol_rec.qual IS NOT NULL THEN
        EXECUTE format(
          'CREATE POLICY %I ON public.report_order_translations FOR SELECT USING (%s)',
          pol_rec.policyname || '_select_only',
          pol_rec.qual
        );
      END IF;
    END LOOP;

    -- Revoke table-level client write privileges
    REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE public.report_order_translations
      FROM PUBLIC, anon, authenticated;

    -- Revoke any explicit column-level INSERT/UPDATE grants
    FOR col_rec IN
      SELECT DISTINCT table_schema, table_name, column_name, privilege_type
      FROM information_schema.column_privileges
      WHERE table_schema = 'public'
        AND table_name = 'report_order_translations'
        AND grantee IN ('PUBLIC', 'anon', 'authenticated')
        AND privilege_type IN ('INSERT', 'UPDATE')
    LOOP
      EXECUTE format(
        'REVOKE %s (%I) ON TABLE %I.%I FROM PUBLIC, anon, authenticated',
        col_rec.privilege_type,
        col_rec.column_name,
        col_rec.table_schema,
        col_rec.table_name
      );
    END LOOP;

    -- Explicitly ensure service_role keeps full access
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.report_order_translations
      TO service_role;
  END IF;
END $$;

-- ----------------------------------------------------------------------------
-- SEC-005: Restrict server-only natal snapshot RPCs to service_role
-- Verified: Called exclusively by server/services/chartIntelligenceSnapshotStore.ts
-- via getSupabaseAdmin().
-- ----------------------------------------------------------------------------
DO $$
DECLARE
  fn_rec record;
BEGIN
  FOR fn_rec IN
    SELECT n.nspname, p.proname, pg_get_function_identity_arguments(p.oid) AS args
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname IN (
        'get_natal_snapshot_slice',
        'get_natal_snapshot_lineage_entry'
      )
  LOOP
    EXECUTE format(
      'REVOKE EXECUTE ON FUNCTION %I.%I(%s) FROM PUBLIC, anon, authenticated',
      fn_rec.nspname,
      fn_rec.proname,
      fn_rec.args
    );
    EXECUTE format(
      'GRANT EXECUTE ON FUNCTION %I.%I(%s) TO service_role',
      fn_rec.nspname,
      fn_rec.proname,
      fn_rec.args
    );
  END LOOP;
END $$;

-- ----------------------------------------------------------------------------
-- SEC-006: Restrict direct client EXECUTE on signup trigger function
-- Trigger execution on auth.users continues unaffected under function owner.
-- ----------------------------------------------------------------------------
DO $$
BEGIN
  IF to_regprocedure('public.handle_new_user()') IS NOT NULL THEN
    REVOKE EXECUTE ON FUNCTION public.handle_new_user()
      FROM PUBLIC, anon, authenticated;
  END IF;
END $$;

COMMIT;
