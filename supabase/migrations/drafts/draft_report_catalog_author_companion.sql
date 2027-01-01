-- DRAFT MIGRATION — DO NOT EXECUTE BLINDLY AGAINST PRODUCTION.
--
-- Before promoting and applying this migration:
-- 1. Check the live Supabase migration sequence (repo applied migrations run through 057;
--    drafts/ contains draft_058–draft_061). Rename this file to the next available number.
-- 2. Verify public.companions.id is uuid in your live schema.
-- 3. Forward-only additive migration: leaves all existing packages, orders, CI configs,
--    create_report_orders_atomic RPC, and report-to-chat flows untouched when
--    author_companion_id IS NULL.

alter table public.report_catalog
  add column if not exists author_companion_id uuid
    references public.companions(id) on delete set null;

create index if not exists idx_report_catalog_author_companion
  on public.report_catalog (author_companion_id, is_active)
  where author_companion_id is not null;

alter table public.report_orders
  add column if not exists author_companion_id uuid
    references public.companions(id) on delete set null;

create index if not exists idx_report_orders_author_companion
  on public.report_orders (author_companion_id)
  where author_companion_id is not null;

-- Atomically snapshot the package's assigned author onto report_orders at insert time.
-- Using a lightweight BEFORE INSERT trigger covers create_report_orders_atomic, direct
-- inserts, and admin test orders without modifying the audited Migration 053 finance RPC.
create or replace function public.snapshot_report_order_author()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.author_companion_id is null and new.report_catalog_id is not null then
    select c.author_companion_id
      into new.author_companion_id
    from public.report_catalog c
    where c.id = new.report_catalog_id;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_snapshot_report_order_author on public.report_orders;
create trigger trg_snapshot_report_order_author
  before insert on public.report_orders
  for each row
  execute function public.snapshot_report_order_author();
