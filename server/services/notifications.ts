/**
 * CosmicCouncil — Phase 06 Authoritative Lifecycle Event & Notification Bus
 *
 * Single backend entry point (`emitLifecycleEvent`) powering:
 *   1. Durable transactional emails via Resend (`notification_delivery_logs`)
 *   2. In-app bell inbox (`user_notifications`)
 *   3. Future Phase 11 Moments (`moment_seen_at` on `user_notifications`)
 *
 * Guarantees & Honest Boundaries:
 *   - NEVER throws uncaught exceptions (publication & wallet ops stay decoupled).
 *   - Escapes ALL template variables before rendering HTML email content.
 *   - Deduplicates inbox items by unique `dedupe_key`.
 *   - Deduplicates DB email records by unique `idempotency_key` and forwards Resend's
 *     `Idempotency-Key` header on outbound calls. This does NOT fabricate external
 *     exactly-once delivery guarantees — delivery state is transparently tracked.
 *   - Reports `skipped_unconfigured` honestly when `RESEND_API_KEY` is absent.
 *   - Performs bounded inline retries with backoff only on retryable transport/5xx/429 errors.
 */

import {
  DEFAULT_NOTIFICATION_BRAND_SETTINGS,
  DEFAULT_NOTIFICATION_TEMPLATES,
  LIFECYCLE_EVENT_KEYS,
  findDisallowedTemplateVariables,
  isLifecycleEventKey,
  maskEmail,
  renderSubjectLine,
  renderTemplateString,
  sanitizeActionUrl,
  type LifecycleEventKey,
  type NotificationBrandSettings,
  type NotificationDeliveryStatus,
  type NotificationTemplateDefinition,
  type NotificationTemplateVersionEntry,
} from '../../lib/notifications';
import { getSupabaseAdmin } from '../lib/supabaseAdmin';
import { logger } from '../lib/logger';
import {
  getDefaultFromEmail,
  isResendConfigured,
  sendResendEmail,
  wrapObservatoryLayout,
  type EmailSendOutcomeStatus,
} from './email';
import { subscribeChartLifecycleEvent } from './chartLifecycleEvents';

export interface EmitLifecycleEventParams {
  eventKey: LifecycleEventKey;
  userId?: string | null;
  recipientEmail?: string | null;
  dedupeKey: string;
  vars?: Record<string, string | number | boolean | null | undefined>;
  actionUrl?: string | null;
  sendEmail?: boolean;
  createInboxItem?: boolean;
  appUrl?: string | null;
  metadata?: Record<string, unknown>;
  /** Optional explicit Resend idempotency key; defaults to derived `eventKey:dedupeKey`. */
  emailIdempotencyKey?: string;
  /** Optional override for retry backoff delay during offline tests (ms). */
  retryDelayMsOverride?: number;
}

export interface EmitLifecycleEventResult {
  eventKey: LifecycleEventKey;
  dedupeKey: string;
  enabled: boolean;
  notificationAvailable: boolean;
  inboxCreated: boolean;
  inboxDeduplicated: boolean;
  inboxNotificationId: string | null;
  emailStatus: NotificationDeliveryStatus | 'disabled' | 'skipped_no_recipient' | 'deduplicated';
  providerMessageId: string | null;
  attemptCount: number;
  lastError: string | null;
}

export interface UserNotificationRow {
  id: string;
  user_id: string;
  event_key: string;
  title: string;
  body: string;
  action_url: string | null;
  metadata_json: Record<string, unknown>;
  read_at: string | null;
  moment_seen_at: string | null;
  dedupe_key: string;
  created_at: string;
}

export interface DeliveryLogRow {
  id: string;
  event_key: string;
  user_id: string | null;
  recipient_email_masked: string;
  dedupe_key: string | null;
  template_version: number | null;
  idempotency_key: string;
  status: NotificationDeliveryStatus;
  provider_message_id: string | null;
  attempt_count: number;
  max_attempts: number;
  next_retry_at: string | null;
  last_error: string | null;
  metadata_json: Record<string, unknown>;
  created_at: string;
  updated_at: string;
  sent_at: string | null;
}

const MAX_EMAIL_ATTEMPTS = 3;
const DEFAULT_APP_ORIGIN = 'https://app.cosmiccouncil.chat';
const RETRY_BACKOFF_MS = [250, 750];

let chartBridgeRegistered = false;

export function isNotificationEmailAvailable(): boolean {
  return isResendConfigured();
}

function getAppOrigin(override?: string | null): string {
  const candidate =
    override ||
    process.env.APP_URL ||
    process.env.VITE_APP_URL ||
    DEFAULT_APP_ORIGIN;
  return String(candidate).trim().replace(/\/+$/, '') || DEFAULT_APP_ORIGIN;
}

function isMissingTableError(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  const code = String(err.code || '');
  const msg = String(err.message || '');
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    /does not exist|could not find the table/i.test(msg)
  );
}

function isUniqueViolation(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  return (
    String(err.code || '') === '23505' ||
    /duplicate key|unique constraint/i.test(String(err.message || ''))
  );
}

function formatFromHeader(name: string, email: string): string {
  const cleanName = name.replace(/[\r\n<>"]/g, '').trim() || 'CosmicCouncil';
  const cleanEmail = email.replace(/[\r\n<>\s]/g, '').trim() || 'concierge@cosmiccouncil.chat';
  return `${cleanName} <${cleanEmail}>`;
}

function buildPlainTextFallback(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim();
}

function delay(ms: number): Promise<void> {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function buildIdempotencyKey(eventKey: LifecycleEventKey, dedupeKey: string, override?: string): string {
  if (override && override.trim()) return override.trim().slice(0, 240);
  return `cc:${eventKey}:${dedupeKey}`.slice(0, 240);
}

/**
 * Loads brand settings from DB with safe default fallback if Migration 054 is not yet applied.
 */
export async function getNotificationBrandSettings(): Promise<NotificationBrandSettings> {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) return { ...DEFAULT_NOTIFICATION_BRAND_SETTINGS };

  try {
    const res = await supabaseAdmin
      .from('notification_brand_settings')
      .select('id, sender_name, sender_email, reply_to_email, support_email, footer_text, updated_at')
      .eq('id', 'default')
      .maybeSingle();

    if (res.error || !res.data) {
      return { ...DEFAULT_NOTIFICATION_BRAND_SETTINGS };
    }
    const row = res.data as Partial<NotificationBrandSettings>;
    return {
      id: 'default',
      sender_name: row.sender_name || DEFAULT_NOTIFICATION_BRAND_SETTINGS.sender_name,
      sender_email: row.sender_email || DEFAULT_NOTIFICATION_BRAND_SETTINGS.sender_email,
      reply_to_email:
        row.reply_to_email !== undefined
          ? row.reply_to_email
          : DEFAULT_NOTIFICATION_BRAND_SETTINGS.reply_to_email,
      support_email: row.support_email || DEFAULT_NOTIFICATION_BRAND_SETTINGS.support_email,
      footer_text: row.footer_text || DEFAULT_NOTIFICATION_BRAND_SETTINGS.footer_text,
      updated_at: row.updated_at,
    };
  } catch {
    return { ...DEFAULT_NOTIFICATION_BRAND_SETTINGS };
  }
}

export async function updateNotificationBrandSettings(params: {
  sender_name?: string;
  sender_email?: string;
  reply_to_email?: string | null;
  support_email?: string;
  footer_text?: string;
  updatedBy: string;
}): Promise<{ ok: boolean; settings?: NotificationBrandSettings; error?: string }> {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) return { ok: false, error: 'Database unavailable' };

  const current = await getNotificationBrandSettings();
  const next: NotificationBrandSettings = {
    id: 'default',
    sender_name:
      typeof params.sender_name === 'string' && params.sender_name.trim()
        ? params.sender_name.trim().slice(0, 80)
        : current.sender_name,
    sender_email:
      typeof params.sender_email === 'string' && params.sender_email.includes('@')
        ? params.sender_email.trim().slice(0, 140)
        : current.sender_email,
    reply_to_email:
      params.reply_to_email === null || params.reply_to_email === ''
        ? null
        : typeof params.reply_to_email === 'string' && params.reply_to_email.includes('@')
        ? params.reply_to_email.trim().slice(0, 140)
        : current.reply_to_email,
    support_email:
      typeof params.support_email === 'string' && params.support_email.includes('@')
        ? params.support_email.trim().slice(0, 140)
        : current.support_email,
    footer_text:
      typeof params.footer_text === 'string' && params.footer_text.trim()
        ? params.footer_text.trim().slice(0, 220)
        : current.footer_text,
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await supabaseAdmin
    .from('notification_brand_settings')
    .upsert({
      ...next,
      updated_by: params.updatedBy,
    })
    .select('id, sender_name, sender_email, reply_to_email, support_email, footer_text, updated_at')
    .single();

  if (error) {
    return {
      ok: false,
      error: isMissingTableError(error)
        ? 'Apply Migration 054 before saving notification brand settings.'
        : error.message,
    };
  }
  return { ok: true, settings: data as NotificationBrandSettings };
}

/**
 * Loads a single template merged over code defaults.
 */
export async function getNotificationTemplate(
  eventKey: LifecycleEventKey
): Promise<NotificationTemplateDefinition> {
  const fallback = { ...DEFAULT_NOTIFICATION_TEMPLATES[eventKey] };
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) return fallback;

  try {
    const res = await supabaseAdmin
      .from('notification_templates')
      .select(
        'event_key, display_name, category, description, subject_template, body_html_template, body_text_template, allowed_variables, cta_label, cta_route_template, sender_name_override, sender_email_override, reply_to_override, is_enabled, email_enabled, inbox_enabled, moment_enabled, version, version_history_json, updated_at'
      )
      .eq('event_key', eventKey)
      .maybeSingle();

    if (res.error || !res.data) return fallback;
    return res.data as NotificationTemplateDefinition;
  } catch {
    return fallback;
  }
}

/**
 * Lists all 16 lifecycle event templates (DB overrides merged with in-code defaults).
 */
export async function listNotificationTemplates(): Promise<{
  templates: NotificationTemplateDefinition[];
  migrationApplied: boolean;
}> {
  const supabaseAdmin = getSupabaseAdmin();
  const baseMap = new Map<string, NotificationTemplateDefinition>();
  for (const key of LIFECYCLE_EVENT_KEYS) {
    baseMap.set(key, { ...DEFAULT_NOTIFICATION_TEMPLATES[key] });
  }

  if (!supabaseAdmin) {
    return { templates: Array.from(baseMap.values()), migrationApplied: false };
  }

  try {
    const res = await supabaseAdmin
      .from('notification_templates')
      .select(
        'event_key, display_name, category, description, subject_template, body_html_template, body_text_template, allowed_variables, cta_label, cta_route_template, sender_name_override, sender_email_override, reply_to_override, is_enabled, email_enabled, inbox_enabled, moment_enabled, version, version_history_json, updated_at'
      )
      .order('category', { ascending: true })
      .order('event_key', { ascending: true });

    if (res.error) {
      return {
        templates: Array.from(baseMap.values()),
        migrationApplied: !isMissingTableError(res.error),
      };
    }

    for (const row of (res.data || []) as NotificationTemplateDefinition[]) {
      if (isLifecycleEventKey(row.event_key)) {
        baseMap.set(row.event_key, {
          ...DEFAULT_NOTIFICATION_TEMPLATES[row.event_key],
          ...row,
          allowed_variables: Array.isArray(row.allowed_variables)
            ? row.allowed_variables
            : DEFAULT_NOTIFICATION_TEMPLATES[row.event_key].allowed_variables,
          version_history_json: Array.isArray(row.version_history_json)
            ? row.version_history_json
            : [],
        });
      }
    }

    return { templates: Array.from(baseMap.values()), migrationApplied: true };
  } catch {
    return { templates: Array.from(baseMap.values()), migrationApplied: false };
  }
}

export async function updateNotificationTemplate(params: {
  eventKey: LifecycleEventKey;
  patch: Partial<{
    subject_template: string;
    body_html_template: string;
    body_text_template: string;
    cta_label: string | null;
    cta_route_template: string | null;
    sender_name_override: string | null;
    sender_email_override: string | null;
    reply_to_override: string | null;
    is_enabled: boolean;
    email_enabled: boolean;
    inbox_enabled: boolean;
    moment_enabled: boolean;
  }>;
  updatedBy: string;
}): Promise<{ ok: boolean; template?: NotificationTemplateDefinition; error?: string }> {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) return { ok: false, error: 'Database unavailable' };

  const current = await getNotificationTemplate(params.eventKey);
  const allowedVariables =
    DEFAULT_NOTIFICATION_TEMPLATES[params.eventKey].allowed_variables;

  const nextSubject =
    typeof params.patch.subject_template === 'string'
      ? params.patch.subject_template.trim().slice(0, 180)
      : current.subject_template;
  const nextHtml =
    typeof params.patch.body_html_template === 'string'
      ? params.patch.body_html_template.trim().slice(0, 12000)
      : current.body_html_template;
  const nextText =
    typeof params.patch.body_text_template === 'string'
      ? params.patch.body_text_template.trim().slice(0, 6000)
      : current.body_text_template;
  const nextCtaLabel =
    params.patch.cta_label === null || params.patch.cta_label === ''
      ? null
      : typeof params.patch.cta_label === 'string'
      ? params.patch.cta_label.trim().slice(0, 80)
      : current.cta_label;
  const nextCtaRoute =
    params.patch.cta_route_template === null || params.patch.cta_route_template === ''
      ? null
      : typeof params.patch.cta_route_template === 'string'
      ? params.patch.cta_route_template.trim().slice(0, 260)
      : current.cta_route_template;

  if (!nextSubject || !nextHtml) {
    return { ok: false, error: 'Subject and HTML body templates are required.' };
  }

  const disallowed = findDisallowedTemplateVariables(
    [nextSubject, nextHtml, nextText, nextCtaLabel, nextCtaRoute],
    allowedVariables
  );
  if (disallowed.length > 0) {
    return {
      ok: false,
      error: `Disallowed template variable(s): ${disallowed.join(', ')}. Allowed: ${allowedVariables.join(', ')}`,
    };
  }

  if (nextCtaRoute && /^\s*(javascript|data|vbscript|file):/i.test(nextCtaRoute)) {
    return { ok: false, error: 'CTA route cannot use an unsafe URL scheme.' };
  }

  const contentChanged =
    nextSubject !== current.subject_template ||
    nextHtml !== current.body_html_template ||
    nextText !== current.body_text_template ||
    nextCtaLabel !== current.cta_label ||
    nextCtaRoute !== current.cta_route_template;

  const existingHistory = Array.isArray(current.version_history_json)
    ? current.version_history_json
    : [];
  const nextHistory: NotificationTemplateVersionEntry[] = contentChanged
    ? [
        {
          version: current.version || 1,
          subject_template: current.subject_template,
          body_html_template: current.body_html_template,
          body_text_template: current.body_text_template,
          cta_label: current.cta_label,
          cta_route_template: current.cta_route_template,
          saved_at: new Date().toISOString(),
          saved_by: params.updatedBy,
        },
        ...existingHistory,
      ].slice(0, 20)
    : existingHistory;

  const nextVersion = contentChanged ? (current.version || 1) + 1 : current.version || 1;
  const nowIso = new Date().toISOString();

  const rowToSave = {
    event_key: params.eventKey,
    display_name: current.display_name,
    category: current.category,
    description: current.description,
    subject_template: nextSubject,
    body_html_template: nextHtml,
    body_text_template: nextText || buildPlainTextFallback(nextHtml),
    allowed_variables: allowedVariables,
    cta_label: nextCtaLabel,
    cta_route_template: nextCtaRoute,
    sender_name_override:
      params.patch.sender_name_override === undefined
        ? current.sender_name_override
        : params.patch.sender_name_override?.trim().slice(0, 80) || null,
    sender_email_override:
      params.patch.sender_email_override === undefined
        ? current.sender_email_override
        : params.patch.sender_email_override?.includes('@')
        ? params.patch.sender_email_override.trim().slice(0, 140)
        : null,
    reply_to_override:
      params.patch.reply_to_override === undefined
        ? current.reply_to_override
        : params.patch.reply_to_override?.includes('@')
        ? params.patch.reply_to_override.trim().slice(0, 140)
        : null,
    is_enabled:
      typeof params.patch.is_enabled === 'boolean' ? params.patch.is_enabled : current.is_enabled,
    email_enabled:
      typeof params.patch.email_enabled === 'boolean'
        ? params.patch.email_enabled
        : current.email_enabled,
    inbox_enabled:
      typeof params.patch.inbox_enabled === 'boolean'
        ? params.patch.inbox_enabled
        : current.inbox_enabled,
    moment_enabled:
      typeof params.patch.moment_enabled === 'boolean'
        ? params.patch.moment_enabled
        : current.moment_enabled,
    version: nextVersion,
    version_history_json: nextHistory,
    updated_by: params.updatedBy,
    updated_at: nowIso,
  };

  const { data, error } = await supabaseAdmin
    .from('notification_templates')
    .upsert(rowToSave, { onConflict: 'event_key' })
    .select(
      'event_key, display_name, category, description, subject_template, body_html_template, body_text_template, allowed_variables, cta_label, cta_route_template, sender_name_override, sender_email_override, reply_to_override, is_enabled, email_enabled, inbox_enabled, moment_enabled, version, version_history_json, updated_at'
    )
    .single();

  if (error) {
    return {
      ok: false,
      error: isMissingTableError(error)
        ? 'Apply Migration 054 before editing notification templates.'
        : error.message,
    };
  }

  return { ok: true, template: data as NotificationTemplateDefinition };
}

/**
 * Renders a template preview with ALL variables HTML-escaped.
 */
export function renderNotificationPreview(params: {
  template: NotificationTemplateDefinition;
  brand: NotificationBrandSettings;
  vars?: Record<string, string | number | boolean | null | undefined>;
  appUrl?: string | null;
  actionUrlOverride?: string | null;
}): {
  subject: string;
  bodyHtml: string;
  wrappedHtml: string;
  bodyText: string;
  ctaLabel: string | null;
  ctaUrl: string | null;
  fromHeader: string;
  replyTo: string | null;
} {
  const origin = getAppOrigin(params.appUrl);
  const mergedVars: Record<string, string | number | boolean | null | undefined> = {
    appUrl: origin,
    supportEmail: params.brand.support_email,
    userName: 'Seeker',
    ...(params.vars || {}),
  };
  const allowed = params.template.allowed_variables;

  const subject = renderSubjectLine(params.template.subject_template, mergedVars, allowed);
  const bodyHtml = renderTemplateString(params.template.body_html_template, mergedVars, 'html', allowed);
  const bodyText = renderTemplateString(params.template.body_text_template, mergedVars, 'text', allowed);

  let ctaUrl: string | null = null;
  if (params.actionUrlOverride) {
    ctaUrl = sanitizeActionUrl(params.actionUrlOverride, origin);
  } else if (params.template.cta_route_template) {
    const renderedRoute = renderTemplateString(
      params.template.cta_route_template,
      mergedVars,
      'route',
      allowed
    );
    ctaUrl = sanitizeActionUrl(renderedRoute, origin);
  }

  const ctaLabel =
    ctaUrl && params.template.cta_label
      ? renderSubjectLine(params.template.cta_label, mergedVars, allowed)
      : null;

  const wrappedHtml = wrapObservatoryLayout(subject, bodyHtml, {
    eyebrow: params.brand.sender_name || 'CosmicCouncil',
    ctaLabel,
    ctaUrl,
    footerText: params.brand.footer_text,
  });

  const senderName = params.template.sender_name_override || params.brand.sender_name;
  const senderEmail = params.template.sender_email_override || params.brand.sender_email;
  const fromHeader =
    senderName && senderEmail
      ? formatFromHeader(senderName, senderEmail)
      : getDefaultFromEmail();
  const replyTo = params.template.reply_to_override || params.brand.reply_to_email || null;

  return {
    subject,
    bodyHtml,
    wrappedHtml,
    bodyText: bodyText || buildPlainTextFallback(bodyHtml),
    ctaLabel,
    ctaUrl,
    fromHeader,
    replyTo,
  };
}

/**
 * Authoritative Lifecycle Event Emitter.
 * Safely writes in-app inbox entry (deduped by `dedupeKey`) and durably attempts
 * Resend email delivery (tracked in `notification_delivery_logs` with `idempotency_key`).
 */
export async function emitLifecycleEvent(
  params: EmitLifecycleEventParams
): Promise<EmitLifecycleEventResult> {
  const notificationAvailable = isNotificationEmailAvailable();
  const baseResult: EmitLifecycleEventResult = {
    eventKey: params.eventKey,
    dedupeKey: params.dedupeKey,
    enabled: false,
    notificationAvailable,
    inboxCreated: false,
    inboxDeduplicated: false,
    inboxNotificationId: null,
    emailStatus: 'disabled',
    providerMessageId: null,
    attemptCount: 0,
    lastError: null,
  };

  try {
    const [template, brand] = await Promise.all([
      getNotificationTemplate(params.eventKey),
      getNotificationBrandSettings(),
    ]);

    baseResult.enabled = template.is_enabled;
    if (!template.is_enabled) {
      return baseResult;
    }

    const supabaseAdmin = getSupabaseAdmin();
    const vars = params.vars || {};

    // Resolve recipient email (and fallback userName) if missing and userId provided
    let recipientEmail = typeof params.recipientEmail === 'string' && params.recipientEmail.trim()
      ? params.recipientEmail.trim()
      : null;
    let resolvedVars = { ...vars };

    if ((!recipientEmail || !resolvedVars.userName) && params.userId && supabaseAdmin) {
      try {
        const userRes = await supabaseAdmin
          .from('users')
          .select('email, full_name')
          .eq('id', params.userId)
          .maybeSingle();
        if (!userRes.error && userRes.data) {
          const u = userRes.data as { email?: string | null; full_name?: string | null };
          if (!recipientEmail && u.email) recipientEmail = u.email.trim();
          if (!resolvedVars.userName && u.full_name) {
            resolvedVars = { ...resolvedVars, userName: u.full_name.trim() };
          }
        }
      } catch {
        // Non-fatal
      }
    }

    const rendered = renderNotificationPreview({
      template,
      brand,
      vars: resolvedVars,
      appUrl: params.appUrl,
      actionUrlOverride: params.actionUrl,
    });

    // 1. In-app inbox item (idempotent via unique dedupe_key)
    const shouldCreateInbox =
      Boolean(params.userId) &&
      template.inbox_enabled &&
      params.createInboxItem !== false &&
      Boolean(supabaseAdmin);

    if (shouldCreateInbox && supabaseAdmin && params.userId) {
      const rawRoute = params.actionUrl || template.cta_route_template || null;
      const renderedRoute = rawRoute
        ? renderTemplateString(
            rawRoute,
            { appUrl: getAppOrigin(params.appUrl), ...resolvedVars },
            'route',
            template.allowed_variables
          )
        : null;
      const safeInboxAction = renderedRoute
        ? sanitizeActionUrl(renderedRoute)
        : null;
      const inboxBody = rendered.bodyText.replace(/\s+/g, ' ').trim().slice(0, 500);

      const insRes = await supabaseAdmin
        .from('user_notifications')
        .insert({
          user_id: params.userId,
          event_key: params.eventKey,
          title: rendered.subject.slice(0, 180),
          body: inboxBody,
          action_url: safeInboxAction,
          metadata_json: {
            ...(params.metadata || {}),
            momentEnabled: Boolean(template.moment_enabled),
          },
          dedupe_key: params.dedupeKey,
        })
        .select('id')
        .single();

      if (!insRes.error && insRes.data) {
        baseResult.inboxCreated = true;
        baseResult.inboxNotificationId = String((insRes.data as { id: string }).id);
      } else if (isUniqueViolation(insRes.error)) {
        baseResult.inboxDeduplicated = true;
        const existingRes = await supabaseAdmin
          .from('user_notifications')
          .select('id')
          .eq('dedupe_key', params.dedupeKey)
          .maybeSingle();
        if (!existingRes.error && existingRes.data) {
          baseResult.inboxNotificationId = String((existingRes.data as { id: string }).id);
        }
      } else if (insRes.error && !isMissingTableError(insRes.error)) {
        logger.warn('[notifications] Failed to create user_notifications row', {
          eventKey: params.eventKey,
          dedupeKey: params.dedupeKey,
          error: insRes.error.message,
        });
      }
    }

    // 2. Durable email dispatch via Resend (tracked in notification_delivery_logs)
    const shouldSendEmail = template.email_enabled && params.sendEmail !== false;
    if (!shouldSendEmail) {
      baseResult.emailStatus = 'disabled';
      return baseResult;
    }

    if (!recipientEmail) {
      baseResult.emailStatus = 'skipped_no_recipient';
      return baseResult;
    }

    const idempotencyKey = buildIdempotencyKey(
      params.eventKey,
      params.dedupeKey,
      params.emailIdempotencyKey
    );
    const maskedRecipient = maskEmail(recipientEmail);
    let deliveryLogId: string | null = null;
    let existingAttempts = 0;

    // DB-level idempotency check before sending
    if (supabaseAdmin) {
      try {
        const existingLogRes = await supabaseAdmin
          .from('notification_delivery_logs')
          .select('id, status, provider_message_id, attempt_count')
          .eq('idempotency_key', idempotencyKey)
          .maybeSingle();

        if (!existingLogRes.error && existingLogRes.data) {
          const ex = existingLogRes.data as {
            id: string;
            status: NotificationDeliveryStatus;
            provider_message_id?: string | null;
            attempt_count?: number;
          };
          if (ex.status === 'sent') {
            baseResult.emailStatus = 'deduplicated';
            baseResult.providerMessageId = ex.provider_message_id || null;
            baseResult.attemptCount = ex.attempt_count || 1;
            return baseResult;
          }
          deliveryLogId = ex.id;
          existingAttempts = Number(ex.attempt_count || 0);
        } else if (!existingLogRes.error) {
          const insertLogRes = await supabaseAdmin
            .from('notification_delivery_logs')
            .insert({
              event_key: params.eventKey,
              user_id: params.userId || null,
              recipient_email_masked: maskedRecipient,
              dedupe_key: params.dedupeKey,
              template_version: template.version || 1,
              idempotency_key: idempotencyKey,
              status: notificationAvailable ? 'pending' : 'skipped_unconfigured',
              attempt_count: 0,
              max_attempts: MAX_EMAIL_ATTEMPTS,
              metadata_json: params.metadata || {},
            })
            .select('id')
            .single();

          if (!insertLogRes.error && insertLogRes.data) {
            deliveryLogId = String((insertLogRes.data as { id: string }).id);
          } else if (isUniqueViolation(insertLogRes.error)) {
            baseResult.emailStatus = 'deduplicated';
            return baseResult;
          }
        }
      } catch {
        // Table may not exist yet before Migration 054 — continue gracefully without throwing
      }
    }

    const updateDeliveryLog = async (patch: Record<string, unknown>) => {
      if (!supabaseAdmin || !deliveryLogId) return;
      try {
        await supabaseAdmin
          .from('notification_delivery_logs')
          .update({
            ...patch,
            updated_at: new Date().toISOString(),
          })
          .eq('id', deliveryLogId);
      } catch {
        // Non-fatal
      }
    };

    // Bounded inline send + retry loop (uses identical Idempotency-Key for safe retries)
    let finalOutcome: EmailSendOutcomeStatus = 'skipped_unconfigured';
    let providerId: string | null = null;
    let lastError: string | null = null;
    let attempts = existingAttempts;

    const remainingInlineAttempts = Math.max(1, MAX_EMAIL_ATTEMPTS - existingAttempts);
    for (let i = 0; i < remainingInlineAttempts; i++) {
      attempts += 1;
      const sendRes = await sendResendEmail({
        to: recipientEmail,
        subject: rendered.subject,
        html: rendered.wrappedHtml,
        text: rendered.bodyText,
        from: rendered.fromHeader,
        replyTo: rendered.replyTo,
        idempotencyKey,
      });

      finalOutcome = sendRes.status;
      providerId = sendRes.id || null;
      lastError = sendRes.reason || null;

      if (sendRes.status === 'sent' || sendRes.status === 'skipped_unconfigured' || sendRes.status === 'failed_terminal') {
        break;
      }

      if (i < remainingInlineAttempts - 1) {
        const waitMs =
          typeof params.retryDelayMsOverride === 'number'
            ? params.retryDelayMsOverride
            : RETRY_BACKOFF_MS[Math.min(i, RETRY_BACKOFF_MS.length - 1)];
        await delay(waitMs);
      }
    }

    const nextRetryAt =
      finalOutcome === 'failed_retryable'
        ? new Date(Date.now() + 5 * 60 * 1000).toISOString()
        : null;

    await updateDeliveryLog({
      status: finalOutcome,
      provider_message_id: providerId,
      attempt_count: attempts,
      last_error: lastError,
      next_retry_at: nextRetryAt,
      sent_at: finalOutcome === 'sent' ? new Date().toISOString() : null,
    });

    baseResult.emailStatus = finalOutcome;
    baseResult.providerMessageId = providerId;
    baseResult.attemptCount = attempts;
    baseResult.lastError = lastError;
    return baseResult;
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Notification dispatch failed';
    logger.warn('[notifications] emitLifecycleEvent isolated error', {
      eventKey: params.eventKey,
      dedupeKey: params.dedupeKey,
      error: msg,
    });
    baseResult.emailStatus = 'failed_retryable';
    baseResult.lastError = msg;
    return baseResult;
  }
}

/**
 * Registers the Phase 05 `chartLifecycleEvents` bridge into the Phase 06 event bus once.
 */
export function registerChartLifecycleNotificationBridge(): void {
  if (chartBridgeRegistered) return;
  chartBridgeRegistered = true;

  subscribeChartLifecycleEvent('*', async (evt) => {
    const profileName =
      typeof evt.metadata?.profileName === 'string' && evt.metadata.profileName.trim()
        ? evt.metadata.profileName.trim()
        : 'your profile';

    if (evt.eventType === 'chart.saved') {
      await emitLifecycleEvent({
        eventKey: 'chart.saved',
        userId: evt.userId,
        dedupeKey: `chart.saved:${evt.profileId}`,
        vars: {
          profileName,
          activationPrice: '$5.00',
        },
        actionUrl: '/app/profiles',
        metadata: { profileId: evt.profileId },
      });
      return;
    }

    if (evt.eventType === 'chart.activated') {
      if (evt.alreadyActivated) return;
      const amountFormatted = evt.adminExempt
        ? '$0.00 (Admin test exemption)'
        : typeof evt.creditsCharged === 'number'
        ? `$${(evt.creditsCharged / 1000).toFixed(2)}`
        : '$5.00';

      await emitLifecycleEvent({
        eventKey: 'chart.activated',
        userId: evt.userId,
        dedupeKey: `chart.activated:${evt.profileId}`,
        vars: {
          profileName,
          amountFormatted,
        },
        actionUrl: '/app/profiles',
        metadata: { profileId: evt.profileId, adminExempt: Boolean(evt.adminExempt) },
      });
      return;
    }

    if (evt.eventType === 'chart.preparation.completed') {
      await emitLifecycleEvent({
        eventKey: 'chart.preparation.completed',
        userId: evt.userId,
        dedupeKey: `chart.preparation.completed:${evt.profileId}:${evt.occurredAt.slice(0, 10)}`,
        vars: { profileName },
        actionUrl: '/app/intelligence',
        metadata: { profileId: evt.profileId },
      });
      return;
    }

    if (evt.eventType === 'chart.preparation.failed') {
      const refunded = Boolean(evt.metadata?.refundConfirmed);
      const refundStatusText = refunded
        ? 'Your activation charge was refunded automatically to your wallet.'
        : 'No duplicate activation charge will occur; our team can help complete preparation.';

      await emitLifecycleEvent({
        eventKey: 'chart.preparation.failed',
        userId: evt.userId,
        dedupeKey: `chart.preparation.failed:${evt.profileId}:${evt.occurredAt.slice(0, 13)}`,
        vars: {
          profileName,
          refundStatusText,
          reason: evt.errorMessage || 'Chart calculation could not be completed.',
        },
        actionUrl: '/app/profiles',
        metadata: { profileId: evt.profileId, refundConfirmed: refunded },
      });
    }
  });
}

// ---------------------------------------------------------------------------
// Authenticated User Inbox Helpers
// ---------------------------------------------------------------------------

export async function listUserNotifications(params: {
  userId: string;
  limit?: number;
  unreadOnly?: boolean;
}): Promise<{
  notifications: UserNotificationRow[];
  unreadCount: number;
  notificationAvailable: boolean;
}> {
  const supabaseAdmin = getSupabaseAdmin();
  const notificationAvailable = isNotificationEmailAvailable();
  if (!supabaseAdmin) {
    return { notifications: [], unreadCount: 0, notificationAvailable };
  }

  const limit = Math.max(1, Math.min(100, Number(params.limit) || 30));
  try {
    let query = supabaseAdmin
      .from('user_notifications')
      .select(
        'id, user_id, event_key, title, body, action_url, metadata_json, read_at, moment_seen_at, dedupe_key, created_at'
      )
      .eq('user_id', params.userId)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (params.unreadOnly) {
      query = query.is('read_at', null);
    }

    const [rowsRes, unreadRes] = await Promise.all([
      query,
      supabaseAdmin
        .from('user_notifications')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', params.userId)
        .is('read_at', null),
    ]);

    if (rowsRes.error) {
      return { notifications: [], unreadCount: 0, notificationAvailable };
    }

    return {
      notifications: (rowsRes.data || []) as UserNotificationRow[],
      unreadCount: Number(unreadRes.count || 0),
      notificationAvailable,
    };
  } catch {
    return { notifications: [], unreadCount: 0, notificationAvailable };
  }
}

export async function markUserNotificationRead(
  userId: string,
  notificationId: string
): Promise<{ ok: boolean; error?: string }> {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) return { ok: false, error: 'Database unavailable' };

  const { error } = await supabaseAdmin
    .from('user_notifications')
    .update({ read_at: new Date().toISOString() })
    .eq('id', notificationId)
    .eq('user_id', userId)
    .is('read_at', null);

  if (error && !isMissingTableError(error)) {
    return { ok: false, error: error.message };
  }
  return { ok: true };
}

export async function markAllUserNotificationsRead(
  userId: string
): Promise<{ ok: boolean; error?: string }> {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) return { ok: false, error: 'Database unavailable' };

  const { error } = await supabaseAdmin
    .from('user_notifications')
    .update({ read_at: new Date().toISOString() })
    .eq('user_id', userId)
    .is('read_at', null);

  if (error && !isMissingTableError(error)) {
    return { ok: false, error: error.message };
  }
  return { ok: true };
}

export async function markUserNotificationMomentSeen(
  userId: string,
  notificationId: string
): Promise<{ ok: boolean; error?: string }> {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) return { ok: false, error: 'Database unavailable' };

  const { error } = await supabaseAdmin
    .from('user_notifications')
    .update({ moment_seen_at: new Date().toISOString() })
    .eq('id', notificationId)
    .eq('user_id', userId)
    .is('moment_seen_at', null);

  if (error && !isMissingTableError(error)) {
    return { ok: false, error: error.message };
  }
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Admin Delivery Logs & Test-Send
// ---------------------------------------------------------------------------

export async function listNotificationDeliveryLogs(params: {
  status?: string;
  eventKey?: string;
  fromDate?: string;
  toDate?: string;
  limit?: number;
}): Promise<{ logs: DeliveryLogRow[]; migrationApplied: boolean }> {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) return { logs: [], migrationApplied: false };

  const limit = Math.max(1, Math.min(200, Number(params.limit) || 50));
  try {
    let query = supabaseAdmin
      .from('notification_delivery_logs')
      .select(
        'id, event_key, user_id, recipient_email_masked, dedupe_key, template_version, idempotency_key, status, provider_message_id, attempt_count, max_attempts, next_retry_at, last_error, metadata_json, created_at, updated_at, sent_at'
      )
      .order('created_at', { ascending: false })
      .limit(limit);

    if (params.status && params.status !== 'all') {
      query = query.eq('status', params.status);
    }
    if (params.eventKey && params.eventKey !== 'all') {
      query = query.eq('event_key', params.eventKey);
    }
    if (params.fromDate) {
      query = query.gte('created_at', `${params.fromDate}T00:00:00.000Z`);
    }
    if (params.toDate) {
      query = query.lte('created_at', `${params.toDate}T23:59:59.999Z`);
    }

    const res = await query;
    if (res.error) {
      return { logs: [], migrationApplied: !isMissingTableError(res.error) };
    }
    return { logs: (res.data || []) as DeliveryLogRow[], migrationApplied: true };
  } catch {
    return { logs: [], migrationApplied: false };
  }
}

export async function getOrderNotificationDeliveryStatus(
  orderId: string
): Promise<{
  status: NotificationDeliveryStatus | null;
  eventKey: string | null;
  sentAt: string | null;
  attemptCount: number;
}> {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    return { status: null, eventKey: null, sentAt: null, attemptCount: 0 };
  }
  try {
    const res = await supabaseAdmin
      .from('notification_delivery_logs')
      .select('status, event_key, sent_at, attempt_count')
      .in('dedupe_key', [
        `consultation.published:${orderId}`,
        `consultation.failed:${orderId}`,
      ])
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (res.error || !res.data) {
      return { status: null, eventKey: null, sentAt: null, attemptCount: 0 };
    }
    const row = res.data as {
      status: NotificationDeliveryStatus;
      event_key: string;
      sent_at: string | null;
      attempt_count: number;
    };
    return {
      status: row.status,
      eventKey: row.event_key,
      sentAt: row.sent_at,
      attemptCount: Number(row.attempt_count || 0),
    };
  } catch {
    return { status: null, eventKey: null, sentAt: null, attemptCount: 0 };
  }
}

/**
 * Safe Admin-only test email sender.
 * Strictly sends ONLY to the requesting Admin's verified account email (`adminEmail`).
 */
export async function sendAdminTemplateTestEmail(params: {
  eventKey: LifecycleEventKey;
  adminUserId: string;
  adminEmail: string;
  adminName?: string | null;
  sampleVars?: Record<string, string | number | boolean | null | undefined>;
  appUrl?: string | null;
}): Promise<{
  ok: boolean;
  status: EmailSendOutcomeStatus;
  providerMessageId: string | null;
  recipientMasked: string;
  reason?: string;
  preview: ReturnType<typeof renderNotificationPreview>;
}> {
  const [template, brand] = await Promise.all([
    getNotificationTemplate(params.eventKey),
    getNotificationBrandSettings(),
  ]);

  const defaultSamples: Record<string, string> = {
    userName: params.adminName || 'Admin Reviewer',
    profileName: 'Sample Birth Chart',
    reportTitle: 'Sample Consultation',
    traditionLabel: 'Western Astrology',
    category: 'Guidance',
    orderId: 'test-order-preview',
    referenceId: 'test-ref-preview',
    amountFormatted: '$5.00',
    creditsAmount: '5,000',
    activationPrice: '$5.00',
    packageLabel: 'Sample Pack',
    currency: 'USD',
    amountPaid: '10.00',
    refundStatusText: 'This is a preview test. No credits were modified.',
    reason: 'Operator test preview from Admin Notification Centre.',
    supportEmail: brand.support_email,
  };

  const preview = renderNotificationPreview({
    template,
    brand,
    vars: { ...defaultSamples, ...(params.sampleVars || {}) },
    appUrl: params.appUrl,
  });

  const testSubject = `[TEST PREVIEW] ${preview.subject}`;
  const idempotencyKey = `admin-test:${params.eventKey}:${params.adminUserId}:${Date.now()}`;
  const sendRes = await sendResendEmail({
    to: params.adminEmail,
    subject: testSubject,
    html: preview.wrappedHtml,
    text: preview.bodyText,
    from: preview.fromHeader,
    replyTo: preview.replyTo,
    idempotencyKey,
  });

  const recipientMasked = maskEmail(params.adminEmail);
  const supabaseAdmin = getSupabaseAdmin();
  if (supabaseAdmin) {
    try {
      await supabaseAdmin.from('notification_delivery_logs').insert({
        event_key: params.eventKey,
        user_id: params.adminUserId,
        recipient_email_masked: recipientMasked,
        dedupe_key: `admin-test:${params.eventKey}:${Date.now()}`,
        template_version: template.version || 1,
        idempotency_key: idempotencyKey,
        status: sendRes.status,
        provider_message_id: sendRes.id || null,
        attempt_count: 1,
        max_attempts: 1,
        last_error: sendRes.reason || null,
        metadata_json: { isAdminTest: true },
        sent_at: sendRes.status === 'sent' ? new Date().toISOString() : null,
      });
    } catch {
      // Non-fatal if Migration 054 not yet applied
    }
  }

  return {
    ok: sendRes.status === 'sent',
    status: sendRes.status,
    providerMessageId: sendRes.id || null,
    recipientMasked,
    reason: sendRes.reason,
    preview,
  };
}
