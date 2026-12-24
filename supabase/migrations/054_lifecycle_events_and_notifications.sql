-- ============================================================================
-- Migration 054: Lifecycle Event Bus, Notification Centre & Durable Emails
--
-- Scope (Phase 06):
--   - public.notification_templates       (Admin-managed event templates & rules)
--   - public.notification_brand_settings  (Sender/reply-to/footer brand defaults)
--   - public.user_notifications           (In-app bell inbox & Phase 11 Moments)
--   - public.notification_delivery_logs   (Durable email delivery attempt ledger)
--
-- Safety notes:
--   - Forward-only additive migration. Zero edits to 001–053.
--   - Preserves Migration 051 security discipline: strict RLS enabled on every
--     table, zero anon/authenticated write grants, service_role owns mutations.
--   - `notification_templates`, `notification_brand_settings`, and
--     `notification_delivery_logs` have ZERO direct client policies/grants so
--     drafts, delivery metadata, and admin settings are only accessible through
--     server-side `requireAdmin` routes using `service_role`.
--   - `user_notifications` grants owner-only SELECT (`auth.uid() = user_id`).
--   - `referral.reward.granted` is seeded DISABLED by default.
--   - Does NOT blindly apply `conversations_unique_primary_report_followup_idx`
--     here because existing live rows must be checked for duplicates first;
--     run the preflight SQL from draft_unique_report_followup_conversation.sql
--     before creating that unique index in production.
-- ============================================================================

BEGIN;

-- ----------------------------------------------------------------------------
-- 1. Notification Brand Settings (single-row global defaults)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.notification_brand_settings (
  id text PRIMARY KEY DEFAULT 'default' CHECK (id = 'default'),
  sender_name text NOT NULL DEFAULT 'CosmicCouncil',
  sender_email text NOT NULL DEFAULT 'concierge@cosmiccouncil.pro',
  reply_to_email text DEFAULT 'support@cosmiccouncil.pro',
  support_email text NOT NULL DEFAULT 'support@cosmiccouncil.pro',
  footer_text text NOT NULL DEFAULT 'CosmicCouncil Observatory · Ancient Wisdom. Modern Intelligence.',
  updated_by uuid REFERENCES public.users(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.notification_brand_settings (id)
VALUES ('default')
ON CONFLICT (id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 2. Notification Templates & Event Rules (Admin-managed, versioned)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.notification_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_key text NOT NULL UNIQUE,
  display_name text NOT NULL,
  category text NOT NULL DEFAULT 'system',
  description text NOT NULL DEFAULT '',
  subject_template text NOT NULL,
  body_html_template text NOT NULL,
  body_text_template text NOT NULL,
  allowed_variables text[] NOT NULL DEFAULT ARRAY[]::text[],
  cta_label text,
  cta_route_template text,
  sender_name_override text,
  sender_email_override text,
  reply_to_override text,
  is_enabled boolean NOT NULL DEFAULT true,
  email_enabled boolean NOT NULL DEFAULT true,
  inbox_enabled boolean NOT NULL DEFAULT true,
  moment_enabled boolean NOT NULL DEFAULT false,
  version integer NOT NULL DEFAULT 1 CHECK (version >= 1),
  version_history_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  updated_by uuid REFERENCES public.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS notification_templates_category_idx
  ON public.notification_templates (category, event_key);

-- ----------------------------------------------------------------------------
-- 3. User In-App Notification Inbox (also powers Phase 11 Moments)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  event_key text NOT NULL,
  title text NOT NULL,
  body text NOT NULL,
  action_url text,
  metadata_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  read_at timestamptz,
  moment_seen_at timestamptz,
  dedupe_key text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS user_notifications_user_created_idx
  ON public.user_notifications (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS user_notifications_user_unread_idx
  ON public.user_notifications (user_id, read_at)
  WHERE read_at IS NULL;

CREATE INDEX IF NOT EXISTS user_notifications_user_unseen_moment_idx
  ON public.user_notifications (user_id, moment_seen_at)
  WHERE moment_seen_at IS NULL;

-- ----------------------------------------------------------------------------
-- 4. Durable Email Delivery Attempt Ledger (Admin-only observability)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.notification_delivery_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_key text NOT NULL,
  user_id uuid REFERENCES public.users(id) ON DELETE SET NULL,
  recipient_email_masked text NOT NULL,
  dedupe_key text,
  template_version integer,
  idempotency_key text NOT NULL,
  status text NOT NULL CHECK (
    status IN (
      'pending',
      'sent',
      'skipped_unconfigured',
      'failed_retryable',
      'failed_terminal',
      'bounced'
    )
  ),
  provider_message_id text,
  attempt_count integer NOT NULL DEFAULT 0 CHECK (attempt_count >= 0),
  max_attempts integer NOT NULL DEFAULT 3 CHECK (max_attempts >= 1),
  next_retry_at timestamptz,
  last_error text,
  metadata_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  sent_at timestamptz
);

CREATE UNIQUE INDEX IF NOT EXISTS notification_delivery_logs_idempotency_idx
  ON public.notification_delivery_logs (idempotency_key);

CREATE INDEX IF NOT EXISTS notification_delivery_logs_event_status_idx
  ON public.notification_delivery_logs (event_key, status, created_at DESC);

CREATE INDEX IF NOT EXISTS notification_delivery_logs_user_idx
  ON public.notification_delivery_logs (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS notification_delivery_logs_retry_idx
  ON public.notification_delivery_logs (status, next_retry_at)
  WHERE status = 'failed_retryable' AND next_retry_at IS NOT NULL;

-- ----------------------------------------------------------------------------
-- 5. Strict Row-Level Security & Migration 051 Privilege Discipline
-- ----------------------------------------------------------------------------
ALTER TABLE public.notification_brand_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_delivery_logs ENABLE ROW LEVEL SECURITY;

-- Revoke all default client privileges on all 4 tables
REVOKE ALL ON TABLE public.notification_brand_settings FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.notification_templates FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.notification_delivery_logs FROM PUBLIC, anon, authenticated;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE public.user_notifications FROM PUBLIC, anon, authenticated;

-- Grant explicit privileges to service_role
GRANT ALL ON TABLE public.notification_brand_settings TO service_role;
GRANT ALL ON TABLE public.notification_templates TO service_role;
GRANT ALL ON TABLE public.user_notifications TO service_role;
GRANT ALL ON TABLE public.notification_delivery_logs TO service_role;

-- Owner-only read policy on user_notifications
GRANT SELECT ON TABLE public.user_notifications TO authenticated;

DROP POLICY IF EXISTS "Users read own notifications" ON public.user_notifications;
CREATE POLICY "Users read own notifications"
  ON public.user_notifications
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Explicit deny-all client policies on admin-only tables (service_role bypasses RLS)
DROP POLICY IF EXISTS "No direct client access to notification templates" ON public.notification_templates;
CREATE POLICY "No direct client access to notification templates"
  ON public.notification_templates
  FOR SELECT
  TO authenticated
  USING (false);

DROP POLICY IF EXISTS "No direct client access to notification delivery logs" ON public.notification_delivery_logs;
CREATE POLICY "No direct client access to notification delivery logs"
  ON public.notification_delivery_logs
  FOR SELECT
  TO authenticated
  USING (false);

DROP POLICY IF EXISTS "No direct client access to notification brand settings" ON public.notification_brand_settings;
CREATE POLICY "No direct client access to notification brand settings"
  ON public.notification_brand_settings
  FOR SELECT
  TO authenticated
  USING (false);

-- ----------------------------------------------------------------------------
-- 6. Seed Default Lifecycle Event Templates (idempotent; preserves edits)
-- ----------------------------------------------------------------------------
INSERT INTO public.notification_templates (
  event_key, display_name, category, description,
  subject_template, body_html_template, body_text_template,
  allowed_variables, cta_label, cta_route_template,
  is_enabled, email_enabled, inbox_enabled, moment_enabled
)
VALUES
  (
    'account.created', 'Account Created', 'account',
    'Sent when a new member completes CosmicCouncil sign-up.',
    'Welcome to CosmicCouncil',
    '<p>Namaste {{userName}},</p><p>Your private CosmicCouncil workspace is ready. You can save up to 20 birth charts for free and activate Chart Intelligence whenever you choose.</p><p>Practical safety, medical care, and real-world obligations always come first.</p>',
    'Namaste {{userName}}, your private CosmicCouncil workspace is ready. Save up to 20 birth charts for free and activate Chart Intelligence whenever you choose.',
    ARRAY['userName', 'appUrl'],
    'Open Your Workspace', '/app',
    true, true, true, true
  ),
  (
    'chart.saved', 'Birth Chart Saved', 'chart',
    'In-app confirmation when a birth chart is saved for free.',
    'Birth chart saved: {{profileName}}',
    '<p>Namaste {{userName}},</p><p>Your birth chart for <strong>{{profileName}}</strong> has been saved safely to your account (free up to 20 saved charts). Activate it anytime for {{activationPrice}} one-time to unlock full Chart Intelligence.</p>',
    'Namaste {{userName}}, your birth chart for {{profileName}} has been saved. Activate it anytime for {{activationPrice}} one-time to unlock Chart Intelligence.',
    ARRAY['userName', 'profileName', 'activationPrice', 'appUrl'],
    'View Saved Charts', '/app/profiles',
    true, false, true, false
  ),
  (
    'chart.activated', 'Chart Activated', 'chart',
    'Confirmation when permanent one-time Chart Intelligence activation is unlocked.',
    'Chart activated: {{profileName}}',
    '<p>Namaste {{userName}},</p><p>Your permanent Chart Intelligence access for <strong>{{profileName}}</strong> is now active. Calculations prepare in the background if not yet complete — you will never be charged again for this chart activation.</p><p>Reference: {{amountFormatted}}</p>',
    'Namaste {{userName}}, permanent Chart Intelligence access for {{profileName}} is now active ({{amountFormatted}}). Calculations prepare automatically with no recurring activation fee.',
    ARRAY['userName', 'profileName', 'amountFormatted', 'orderId', 'appUrl'],
    'Open Chart', '/app/profiles',
    true, true, true, true
  ),
  (
    'chart.preparation.completed', 'Chart Preparation Completed', 'chart',
    'Fired when asynchronous chart intelligence calculations finish.',
    'Your chart is ready: {{profileName}}',
    '<p>Namaste {{userName}},</p><p>All analytical calculations for <strong>{{profileName}}</strong> are ready inside your Chart Intelligence observatory.</p>',
    'Namaste {{userName}}, all analytical calculations for {{profileName}} are ready inside Chart Intelligence.',
    ARRAY['userName', 'profileName', 'appUrl'],
    'Explore Chart Intelligence', '/app/intelligence',
    true, false, true, true
  ),
  (
    'chart.preparation.failed', 'Chart Preparation Failed', 'chart',
    'Fired when initial chart preparation fails and needs recovery or refund notice.',
    'Action needed for chart: {{profileName}}',
    '<p>Namaste {{userName}},</p><p>We could not finish preparing <strong>{{profileName}}</strong>. {{refundStatusText}}</p><p>Note: {{reason}}</p>',
    'Namaste {{userName}}, we could not finish preparing {{profileName}}. {{refundStatusText}} Note: {{reason}}',
    ARRAY['userName', 'profileName', 'refundStatusText', 'reason', 'appUrl'],
    'View Profiles', '/app/profiles',
    true, true, true, false
  ),
  (
    'consultation.ordered', 'Consultation Ordered', 'consultation',
    'Fired when an Instant Clarity consultation order is queued.',
    'Order received: {{reportTitle}}',
    '<p>Namaste {{userName}},</p><p>Your {{traditionLabel}} consultation <strong>{{reportTitle}}</strong> for <strong>{{profileName}}</strong> is queued and underway.</p><p>Order reference: {{orderId}}</p>',
    'Namaste {{userName}}, your {{traditionLabel}} consultation {{reportTitle}} for {{profileName}} is queued. Order reference: {{orderId}}',
    ARRAY['userName', 'reportTitle', 'profileName', 'traditionLabel', 'orderId', 'amountFormatted', 'appUrl'],
    'Track Order', '/app/reports/{{orderId}}',
    true, false, true, false
  ),
  (
    'consultation.published', 'Consultation Published', 'consultation',
    'Sent when an Instant Clarity consultation is permanently published.',
    'Your consultation is ready: {{reportTitle}}',
    '<p>Namaste {{userName}},</p><p>Your <strong>{{traditionLabel}}</strong> consultation <strong>{{reportTitle}}</strong> for <strong>{{profileName}}</strong> is published and permanently saved in your library.</p><p>Your reading, printable PDF dossier, and linked follow-up conversation are ready whenever you wish to revisit them.</p>',
    'Namaste {{userName}}, your {{traditionLabel}} consultation {{reportTitle}} for {{profileName}} is published and ready at {{appUrl}}/app/reports/{{orderId}}.',
    ARRAY['userName', 'reportTitle', 'profileName', 'traditionLabel', 'category', 'orderId', 'appUrl'],
    'Open Your Consultation', '/app/reports/{{orderId}}',
    true, true, true, true
  ),
  (
    'consultation.extended', 'Consultation Extended', 'consultation',
    'Fired when a published consultation receives an additive extension or translation edition.',
    'New edition added: {{reportTitle}}',
    '<p>Namaste {{userName}},</p><p>A new edition has been added to your published consultation <strong>{{reportTitle}}</strong> for <strong>{{profileName}}</strong>.</p>',
    'Namaste {{userName}}, a new edition has been added to your consultation {{reportTitle}} for {{profileName}}.',
    ARRAY['userName', 'reportTitle', 'profileName', 'traditionLabel', 'orderId', 'appUrl'],
    'Open Consultation', '/app/reports/{{orderId}}',
    true, false, true, false
  ),
  (
    'consultation.failed', 'Consultation Failed', 'consultation',
    'Sent when a consultation cannot be completed. Only mentions refund when confirmed.',
    'Update on your consultation: {{reportTitle}}',
    '<p>Namaste {{userName}},</p><p>We were unable to complete your <strong>{{traditionLabel}}</strong> consultation <strong>{{reportTitle}}</strong> for <strong>{{profileName}}</strong>.</p><p><strong>Balance status:</strong> {{refundStatusText}}</p><p>Reference: {{orderId}}</p>',
    'Namaste {{userName}}, we could not complete your {{traditionLabel}} consultation {{reportTitle}} for {{profileName}}. Balance status: {{refundStatusText}}. Order reference: {{orderId}}.',
    ARRAY['userName', 'reportTitle', 'profileName', 'traditionLabel', 'orderId', 'refundStatusText', 'amountFormatted', 'reason', 'appUrl'],
    'View Order Details', '/app/reports/{{orderId}}',
    true, true, true, false
  ),
  (
    'refund.completed', 'Refund Completed', 'wallet',
    'Sent only after an atomic database refund has been confirmed.',
    'Refund confirmed: {{amountFormatted}}',
    '<p>Namaste {{userName}},</p><p>A refund of <strong>{{amountFormatted}}</strong> has been returned to your CosmicCouncil wallet balance.</p><p>Reason: {{reason}}<br/>Reference: {{referenceId}}</p>',
    'Namaste {{userName}}, a refund of {{amountFormatted}} has been returned to your CosmicCouncil wallet. Reason: {{reason}}. Reference: {{referenceId}}.',
    ARRAY['userName', 'amountFormatted', 'creditsAmount', 'reason', 'referenceId', 'appUrl'],
    'View Wallet Ledger', '/app/billing',
    true, true, true, false
  ),
  (
    'wallet.topup.online', 'Online Wallet Top-Up', 'wallet',
    'Confirmation receipt when an online payment adds wallet balance.',
    'Receipt: {{amountFormatted}} added to your wallet',
    '<p>Namaste {{userName}},</p><p>Thank you for adding funds to CosmicCouncil. Your balance has been updated immediately.</p><p><strong>Item:</strong> {{packageLabel}}<br/><strong>Added:</strong> {{amountFormatted}}<br/><strong>Paid:</strong> {{currency}} {{amountPaid}}<br/><strong>Reference:</strong> {{orderId}}</p>',
    'Namaste {{userName}}, thank you. {{amountFormatted}} has been added to your CosmicCouncil wallet ({{packageLabel}}, ref {{orderId}}).',
    ARRAY['userName', 'packageLabel', 'amountFormatted', 'creditsAmount', 'currency', 'amountPaid', 'orderId', 'appUrl'],
    'View Wallet Ledger', '/app/billing',
    true, true, true, false
  ),
  (
    'wallet.topup.manual', 'Manual Wallet Top-Up', 'wallet',
    'Confirmation when an operator applies an approved manual credit top-up.',
    'Wallet updated: {{amountFormatted}} added',
    '<p>Namaste {{userName}},</p><p><strong>{{amountFormatted}}</strong> has been added to your CosmicCouncil wallet by our team.</p><p>Note: {{reason}}<br/>Reference: {{referenceId}}</p>',
    'Namaste {{userName}}, {{amountFormatted}} has been added to your CosmicCouncil wallet. Note: {{reason}}. Ref: {{referenceId}}.',
    ARRAY['userName', 'amountFormatted', 'creditsAmount', 'reason', 'referenceId', 'appUrl'],
    'View Wallet Ledger', '/app/billing',
    true, true, true, false
  ),
  (
    'wallet.bonus.granted', 'Wallet Bonus Granted', 'wallet',
    'Notification when a welcome or promotional credit bonus is granted.',
    'Welcome balance added: {{amountFormatted}}',
    '<p>Namaste {{userName}},</p><p><strong>{{amountFormatted}}</strong> in bonus balance has been added to your CosmicCouncil wallet.</p><p>{{reason}}</p>',
    'Namaste {{userName}}, {{amountFormatted}} in bonus balance has been added to your CosmicCouncil wallet. {{reason}}',
    ARRAY['userName', 'amountFormatted', 'creditsAmount', 'reason', 'referenceId', 'appUrl'],
    'View Wallet', '/app/billing',
    true, false, true, true
  ),
  (
    'referral.reward.granted', 'Referral Reward Granted', 'wallet',
    'Disabled by default until referral rewards are explicitly enabled in Admin.',
    'You earned a referral credit: {{amountFormatted}}',
    '<p>Namaste {{userName}},</p><p>A friend you invited completed their first qualifying paid action. <strong>{{amountFormatted}}</strong> has been added to your wallet balance.</p>',
    'Namaste {{userName}}, a friend you invited completed their first qualifying paid action. {{amountFormatted}} has been added to your wallet.',
    ARRAY['userName', 'amountFormatted', 'creditsAmount', 'referenceId', 'appUrl'],
    'View Wallet', '/app/billing',
    false, false, false, false
  ),
  (
    'account.deletion.requested', 'Account Deletion Requested', 'account',
    'Confirmation when a member submits an account deletion request.',
    'Account deletion request received',
    '<p>Namaste {{userName}},</p><p>We have received your request to delete your CosmicCouncil account. If you did not make this request, please contact support immediately at {{supportEmail}}.</p>',
    'Namaste {{userName}}, we received your request to delete your CosmicCouncil account. Contact {{supportEmail}} if you did not request this.',
    ARRAY['userName', 'supportEmail', 'appUrl'],
    'Contact Support', '/app/support',
    true, true, true, false
  ),
  (
    'account.deletion.completed', 'Account Deletion Completed', 'account',
    'Final confirmation after account deletion finishes.',
    'Your CosmicCouncil account has been deleted',
    '<p>Namaste {{userName}},</p><p>Your CosmicCouncil account and personal workspace data have been deleted as requested. Thank you for spending time with us.</p>',
    'Namaste {{userName}}, your CosmicCouncil account has been deleted as requested.',
    ARRAY['userName', 'supportEmail'],
    NULL, NULL,
    true, true, false, false
  )
ON CONFLICT (event_key) DO NOTHING;

COMMIT;
