-- Migration 045: Free cached web-reader translation editions for completed reports
-- Forward-only additive migration. Never modifies report_orders.final_markdown or historical migrations 001-044.

create table if not exists public.report_order_translations (
  id uuid primary key default gen_random_uuid(),
  report_order_id uuid not null references public.report_orders(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  language_code text not null,
  language_name text not null,
  dir text not null default 'ltr' check (dir in ('ltr', 'rtl')),
  translated_markdown text not null,
  model_used text,
  created_at timestamptz not null default now(),
  constraint report_order_translations_order_lang_unique unique (report_order_id, language_code)
);

create index if not exists idx_report_order_translations_order_id
  on public.report_order_translations (report_order_id);

create index if not exists idx_report_order_translations_user_id
  on public.report_order_translations (user_id);

alter table public.report_order_translations enable row level security;

drop policy if exists "Users can view their own report translations" on public.report_order_translations;
create policy "Users can view their own report translations"
  on public.report_order_translations
  for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own report translations" on public.report_order_translations;
create policy "Users can insert their own report translations"
  on public.report_order_translations
  for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own report translations" on public.report_order_translations;
create policy "Users can delete their own report translations"
  on public.report_order_translations
  for delete
  using (auth.uid() = user_id);
