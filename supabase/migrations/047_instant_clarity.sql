-- Migration 047: Instant Clarity commercial foundation
-- Forward-only additive migration. Never modifies historical migrations 001–046.
-- Reuses existing public.report_catalog, public.report_orders, public.report_order_translations,
-- public.conversations.linked_report_id, and credit RPCs (deduct_user_credits / grant_user_credits).

-- 1. Admin-editable commercial topics (ordering, muted mineral colour tokens, defaults, visibility)
create table if not exists public.instant_clarity_topics (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  short_description text,
  color_token text not null default 'slate_blue',
  accent_hex text,
  tint_bg_hex text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  is_default boolean not null default false,
  default_product_slug text,
  max_visible_questions integer not null default 8 check (max_visible_questions >= 1 and max_visible_questions <= 50),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_instant_clarity_topics_order
  on public.instant_clarity_topics (is_active, sort_order asc);

create unique index if not exists idx_instant_clarity_topics_single_default
  on public.instant_clarity_topics (is_default)
  where is_default = true;

alter table public.instant_clarity_topics enable row level security;

drop policy if exists "Public can read active instant clarity topics" on public.instant_clarity_topics;
create policy "Public can read active instant clarity topics"
  on public.instant_clarity_topics
  for select
  using (is_active = true);

-- 2. Extend public.report_catalog with editorial micro sales page, intake, CI & verification fields
alter table public.report_catalog
  add column if not exists topic_id uuid references public.instant_clarity_topics(id) on delete set null,
  add column if not exists customer_question text,
  add column if not exists alt_questions_json jsonb not null default '[]'::jsonb,
  add column if not exists is_featured boolean not null default false,
  add column if not exists is_custom_order_template boolean not null default false,
  add column if not exists requires_synastry boolean not null default false,
  add column if not exists about_markdown text,
  add column if not exists deliverables_json jsonb not null default '[]'::jsonb,
  add column if not exists methodology_markdown text,
  add column if not exists artwork_url text,
  add column if not exists intake_schema_json jsonb not null default '[]'::jsonb,
  add column if not exists important_note_markdown text,
  add column if not exists complementary_slugs_json jsonb not null default '[]'::jsonb,
  add column if not exists internal_profile_tier text not null default 'standard',
  add column if not exists ci_config_json jsonb not null default '{}'::jsonb,
  add column if not exists verification_config_json jsonb not null default '{}'::jsonb,
  add column if not exists source_playbook_ids_json jsonb not null default '[]'::jsonb,
  add column if not exists delivery_copy text,
  add column if not exists estimated_duration_label text;

create index if not exists idx_report_catalog_topic
  on public.report_catalog (topic_id, is_active, sort_order asc);

create index if not exists idx_report_catalog_featured
  on public.report_catalog (is_featured, is_active)
  where is_featured = true;

-- 3. Extend public.report_orders for idempotency, batching, synastry, durable leases, verification & chat capsule
-- NOTE: public.conversations.linked_report_id already exists in migration 001 (do NOT add duplicate FK).
alter table public.report_orders
  add column if not exists idempotency_key text,
  add column if not exists batch_id uuid,
  add column if not exists partner_profile_id uuid references public.profiles(id) on delete set null,
  add column if not exists intake_answers_json jsonb not null default '{}'::jsonb,
  add column if not exists custom_question_text text,
  add column if not exists custom_scope_accepted_at timestamptz,
  add column if not exists lease_owner text,
  add column if not exists lease_expires_at timestamptz,
  add column if not exists attempt_count integer not null default 0,
  add column if not exists max_attempts integer not null default 3,
  add column if not exists last_heartbeat_at timestamptz,
  add column if not exists pdf_status text not null default 'pending',
  add column if not exists verification_json jsonb,
  add column if not exists report_summary_capsule text,
  add column if not exists generation_cost_usd numeric(10, 6),
  add column if not exists generation_tokens_json jsonb,
  add column if not exists refunded_at timestamptz;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'report_orders_pdf_status_check'
      and conrelid = 'public.report_orders'::regclass
  ) then
    alter table public.report_orders
      add constraint report_orders_pdf_status_check
      check (pdf_status in ('pending', 'generating', 'ready', 'failed'));
  end if;
end $$;

create unique index if not exists idx_report_orders_user_idempotency
  on public.report_orders (user_id, idempotency_key)
  where idempotency_key is not null;

create index if not exists idx_report_orders_lease_scan
  on public.report_orders (status, lease_expires_at)
  where status in ('queued', 'processing');

create index if not exists idx_report_orders_batch_id
  on public.report_orders (batch_id)
  where batch_id is not null;

-- 4. Privacy-safe funnel analytics (server service-role only; zero raw personal context or birth data)
create table if not exists public.instant_clarity_events (
  id uuid primary key default gen_random_uuid(),
  session_id text,
  user_id uuid references public.users(id) on delete set null,
  event_name text not null,
  topic_slug text,
  product_slug text,
  step_name text,
  intent_tag text,
  metadata_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_instant_clarity_events_name_time
  on public.instant_clarity_events (event_name, created_at desc);

create index if not exists idx_instant_clarity_events_product_time
  on public.instant_clarity_events (product_slug, created_at desc)
  where product_slug is not null;

create index if not exists idx_instant_clarity_events_topic_time
  on public.instant_clarity_events (topic_slug, created_at desc)
  where topic_slug is not null;

alter table public.instant_clarity_events enable row level security;
-- Intentionally NO client RLS policies: all inserts and reads go strictly through server service role.
