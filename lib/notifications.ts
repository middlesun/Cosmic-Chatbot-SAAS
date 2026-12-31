/**
 * CosmicCouncil — Phase 06 Shared Lifecycle Event & Notification Definitions
 *
 * Web-pure shared contract used by:
 *   - server/services/notifications.ts (authoritative bus)
 *   - server/services/email.ts         (Resend transport & HTML safety)
 *   - components/admin/AdminNotificationCentre.tsx
 *   - client inbox consumers & future Phase 11 Moments
 */

export const LIFECYCLE_EVENT_KEYS = [
  'account.created',
  'chart.saved',
  'chart.activated',
  'chart.preparation.completed',
  'chart.preparation.failed',
  'consultation.ordered',
  'consultation.published',
  'consultation.extended',
  'consultation.failed',
  'refund.completed',
  'wallet.topup.online',
  'wallet.topup.manual',
  'wallet.bonus.granted',
  'referral.reward.granted',
  'account.deletion.requested',
  'account.deletion.completed',
] as const;

export type LifecycleEventKey = (typeof LIFECYCLE_EVENT_KEYS)[number];

export type NotificationCategory = 'account' | 'chart' | 'consultation' | 'wallet' | 'system';

export type NotificationDeliveryStatus =
  | 'pending'
  | 'sent'
  | 'skipped_unconfigured'
  | 'failed_retryable'
  | 'failed_terminal'
  | 'bounced';

export interface NotificationTemplateVersionEntry {
  version: number;
  subject_template: string;
  body_html_template: string;
  body_text_template: string;
  cta_label: string | null;
  cta_route_template: string | null;
  saved_at: string;
  saved_by?: string | null;
}

export interface NotificationTemplateDefinition {
  event_key: LifecycleEventKey;
  display_name: string;
  category: NotificationCategory;
  description: string;
  subject_template: string;
  body_html_template: string;
  body_text_template: string;
  allowed_variables: string[];
  cta_label: string | null;
  cta_route_template: string | null;
  sender_name_override: string | null;
  sender_email_override: string | null;
  reply_to_override: string | null;
  is_enabled: boolean;
  email_enabled: boolean;
  inbox_enabled: boolean;
  moment_enabled: boolean;
  version: number;
  version_history_json?: NotificationTemplateVersionEntry[];
  updated_at?: string;
}

export interface NotificationBrandSettings {
  id: 'default';
  sender_name: string;
  sender_email: string;
  reply_to_email: string | null;
  support_email: string;
  footer_text: string;
  updated_at?: string;
}

export const DEFAULT_NOTIFICATION_BRAND_SETTINGS: NotificationBrandSettings = {
  id: 'default',
  sender_name: 'CosmicCouncil',
  sender_email: 'concierge@cosmiccouncil.chat',
  reply_to_email: 'support@cosmiccouncil.chat',
  support_email: 'support@cosmiccouncil.chat',
  footer_text: 'CosmicCouncil Observatory · Ancient Wisdom. Modern Intelligence.',
};

export const DEFAULT_NOTIFICATION_TEMPLATES: Record<
  LifecycleEventKey,
  NotificationTemplateDefinition
> = {
  'account.created': {
    event_key: 'account.created',
    display_name: 'Account Created',
    category: 'account',
    description: 'Sent when a new member completes CosmicCouncil sign-up.',
    subject_template: 'Welcome to CosmicCouncil',
    body_html_template:
      '<p>Namaste {{userName}},</p><p>Your private CosmicCouncil workspace is ready. You can save up to 20 birth charts for free and activate Chart Intelligence whenever you choose.</p><p>Practical safety, medical care, and real-world obligations always come first.</p>',
    body_text_template:
      'Namaste {{userName}}, your private CosmicCouncil workspace is ready. Save up to 20 birth charts for free and activate Chart Intelligence whenever you choose.',
    allowed_variables: ['userName', 'appUrl'],
    cta_label: 'Open Your Workspace',
    cta_route_template: '/app',
    sender_name_override: null,
    sender_email_override: null,
    reply_to_override: null,
    is_enabled: true,
    email_enabled: true,
    inbox_enabled: true,
    moment_enabled: true,
    version: 1,
  },
  'chart.saved': {
    event_key: 'chart.saved',
    display_name: 'Birth Chart Saved',
    category: 'chart',
    description: 'In-app confirmation when a birth chart is saved for free.',
    subject_template: 'Birth chart saved: {{profileName}}',
    body_html_template:
      '<p>Namaste {{userName}},</p><p>Your birth chart for <strong>{{profileName}}</strong> has been saved safely to your account (free up to 20 saved charts). Activate it anytime for {{activationPrice}} one-time to unlock full Chart Intelligence.</p>',
    body_text_template:
      'Namaste {{userName}}, your birth chart for {{profileName}} has been saved. Activate it anytime for {{activationPrice}} one-time to unlock Chart Intelligence.',
    allowed_variables: ['userName', 'profileName', 'activationPrice', 'appUrl'],
    cta_label: 'View Saved Charts',
    cta_route_template: '/app/profiles',
    sender_name_override: null,
    sender_email_override: null,
    reply_to_override: null,
    is_enabled: true,
    email_enabled: false,
    inbox_enabled: true,
    moment_enabled: false,
    version: 1,
  },
  'chart.activated': {
    event_key: 'chart.activated',
    display_name: 'Chart Activated',
    category: 'chart',
    description: 'Confirmation when permanent one-time Chart Intelligence activation is unlocked.',
    subject_template: 'Chart activated: {{profileName}}',
    body_html_template:
      '<p>Namaste {{userName}},</p><p>Your permanent Chart Intelligence access for <strong>{{profileName}}</strong> is now active. Calculations prepare in the background if not yet complete — you will never be charged again for this chart activation.</p><p>Reference: {{amountFormatted}}</p>',
    body_text_template:
      'Namaste {{userName}}, permanent Chart Intelligence access for {{profileName}} is now active ({{amountFormatted}}). Calculations prepare automatically with no recurring activation fee.',
    allowed_variables: ['userName', 'profileName', 'amountFormatted', 'orderId', 'appUrl'],
    cta_label: 'Open Chart',
    cta_route_template: '/app/profiles',
    sender_name_override: null,
    sender_email_override: null,
    reply_to_override: null,
    is_enabled: true,
    email_enabled: true,
    inbox_enabled: true,
    moment_enabled: true,
    version: 1,
  },
  'chart.preparation.completed': {
    event_key: 'chart.preparation.completed',
    display_name: 'Chart Preparation Completed',
    category: 'chart',
    description: 'Fired when asynchronous chart intelligence calculations finish.',
    subject_template: 'Your chart is ready: {{profileName}}',
    body_html_template:
      '<p>Namaste {{userName}},</p><p>All analytical calculations for <strong>{{profileName}}</strong> are ready inside your Chart Intelligence observatory.</p>',
    body_text_template:
      'Namaste {{userName}}, all analytical calculations for {{profileName}} are ready inside Chart Intelligence.',
    allowed_variables: ['userName', 'profileName', 'appUrl'],
    cta_label: 'Explore Chart Intelligence',
    cta_route_template: '/app/intelligence',
    sender_name_override: null,
    sender_email_override: null,
    reply_to_override: null,
    is_enabled: true,
    email_enabled: false,
    inbox_enabled: true,
    moment_enabled: true,
    version: 1,
  },
  'chart.preparation.failed': {
    event_key: 'chart.preparation.failed',
    display_name: 'Chart Preparation Failed',
    category: 'chart',
    description: 'Fired when initial chart preparation fails and needs recovery or refund notice.',
    subject_template: 'Action needed for chart: {{profileName}}',
    body_html_template:
      '<p>Namaste {{userName}},</p><p>We could not finish preparing <strong>{{profileName}}</strong>. {{refundStatusText}}</p><p>Note: {{reason}}</p>',
    body_text_template:
      'Namaste {{userName}}, we could not finish preparing {{profileName}}. {{refundStatusText}} Note: {{reason}}',
    allowed_variables: ['userName', 'profileName', 'refundStatusText', 'reason', 'appUrl'],
    cta_label: 'View Profiles',
    cta_route_template: '/app/profiles',
    sender_name_override: null,
    sender_email_override: null,
    reply_to_override: null,
    is_enabled: true,
    email_enabled: true,
    inbox_enabled: true,
    moment_enabled: false,
    version: 1,
  },
  'consultation.ordered': {
    event_key: 'consultation.ordered',
    display_name: 'Consultation Ordered',
    category: 'consultation',
    description: 'Fired when an Instant Clarity consultation order is queued.',
    subject_template: 'Order received: {{reportTitle}}',
    body_html_template:
      '<p>Namaste {{userName}},</p><p>Your {{traditionLabel}} consultation <strong>{{reportTitle}}</strong> for <strong>{{profileName}}</strong> is queued and underway.</p><p>Order reference: {{orderId}}</p>',
    body_text_template:
      'Namaste {{userName}}, your {{traditionLabel}} consultation {{reportTitle}} for {{profileName}} is queued. Order reference: {{orderId}}',
    allowed_variables: [
      'userName',
      'reportTitle',
      'profileName',
      'traditionLabel',
      'orderId',
      'amountFormatted',
      'appUrl',
    ],
    cta_label: 'Track Order',
    cta_route_template: '/app/reports/{{orderId}}',
    sender_name_override: null,
    sender_email_override: null,
    reply_to_override: null,
    is_enabled: true,
    email_enabled: false,
    inbox_enabled: true,
    moment_enabled: false,
    version: 1,
  },
  'consultation.published': {
    event_key: 'consultation.published',
    display_name: 'Consultation Published',
    category: 'consultation',
    description: 'Sent when an Instant Clarity consultation is permanently published.',
    subject_template: 'Your consultation is ready: {{reportTitle}}',
    body_html_template:
      '<p>Namaste {{userName}},</p><p>Your <strong>{{traditionLabel}}</strong> consultation <strong>{{reportTitle}}</strong> for <strong>{{profileName}}</strong> is published and permanently saved in your library.</p><p>Your reading, printable PDF dossier, and linked follow-up conversation are ready whenever you wish to revisit them.</p>',
    body_text_template:
      'Namaste {{userName}}, your {{traditionLabel}} consultation {{reportTitle}} for {{profileName}} is published and ready at {{appUrl}}/app/reports/{{orderId}}.',
    allowed_variables: [
      'userName',
      'reportTitle',
      'profileName',
      'traditionLabel',
      'category',
      'orderId',
      'appUrl',
    ],
    cta_label: 'Open Your Consultation',
    cta_route_template: '/app/reports/{{orderId}}',
    sender_name_override: null,
    sender_email_override: null,
    reply_to_override: null,
    is_enabled: true,
    email_enabled: true,
    inbox_enabled: true,
    moment_enabled: true,
    version: 1,
  },
  'consultation.extended': {
    event_key: 'consultation.extended',
    display_name: 'Consultation Extended',
    category: 'consultation',
    description: 'Fired when a published consultation receives an additive extension or translation edition.',
    subject_template: 'New edition added: {{reportTitle}}',
    body_html_template:
      '<p>Namaste {{userName}},</p><p>A new edition has been added to your published consultation <strong>{{reportTitle}}</strong> for <strong>{{profileName}}</strong>.</p>',
    body_text_template:
      'Namaste {{userName}}, a new edition has been added to your consultation {{reportTitle}} for {{profileName}}.',
    allowed_variables: ['userName', 'reportTitle', 'profileName', 'traditionLabel', 'orderId', 'appUrl'],
    cta_label: 'Open Consultation',
    cta_route_template: '/app/reports/{{orderId}}',
    sender_name_override: null,
    sender_email_override: null,
    reply_to_override: null,
    is_enabled: true,
    email_enabled: false,
    inbox_enabled: true,
    moment_enabled: false,
    version: 1,
  },
  'consultation.failed': {
    event_key: 'consultation.failed',
    display_name: 'Consultation Failed',
    category: 'consultation',
    description: 'Sent when a consultation cannot be completed. Only mentions refund when confirmed.',
    subject_template: 'Update on your consultation: {{reportTitle}}',
    body_html_template:
      '<p>Namaste {{userName}},</p><p>We were unable to complete your <strong>{{traditionLabel}}</strong> consultation <strong>{{reportTitle}}</strong> for <strong>{{profileName}}</strong>.</p><p><strong>Balance status:</strong> {{refundStatusText}}</p><p>Reference: {{orderId}}</p>',
    body_text_template:
      'Namaste {{userName}}, we could not complete your {{traditionLabel}} consultation {{reportTitle}} for {{profileName}}. Balance status: {{refundStatusText}}. Order reference: {{orderId}}.',
    allowed_variables: [
      'userName',
      'reportTitle',
      'profileName',
      'traditionLabel',
      'orderId',
      'refundStatusText',
      'amountFormatted',
      'reason',
      'appUrl',
    ],
    cta_label: 'View Order Details',
    cta_route_template: '/app/reports/{{orderId}}',
    sender_name_override: null,
    sender_email_override: null,
    reply_to_override: null,
    is_enabled: true,
    email_enabled: true,
    inbox_enabled: true,
    moment_enabled: false,
    version: 1,
  },
  'refund.completed': {
    event_key: 'refund.completed',
    display_name: 'Refund Completed',
    category: 'wallet',
    description: 'Sent only after an atomic database refund has been confirmed.',
    subject_template: 'Refund confirmed: {{amountFormatted}}',
    body_html_template:
      '<p>Namaste {{userName}},</p><p>A refund of <strong>{{amountFormatted}}</strong> has been returned to your CosmicCouncil wallet balance.</p><p>Reason: {{reason}}<br/>Reference: {{referenceId}}</p>',
    body_text_template:
      'Namaste {{userName}}, a refund of {{amountFormatted}} has been returned to your CosmicCouncil wallet. Reason: {{reason}}. Reference: {{referenceId}}.',
    allowed_variables: [
      'userName',
      'amountFormatted',
      'creditsAmount',
      'reason',
      'referenceId',
      'appUrl',
    ],
    cta_label: 'View Wallet Ledger',
    cta_route_template: '/app/billing',
    sender_name_override: null,
    sender_email_override: null,
    reply_to_override: null,
    is_enabled: true,
    email_enabled: true,
    inbox_enabled: true,
    moment_enabled: false,
    version: 1,
  },
  'wallet.topup.online': {
    event_key: 'wallet.topup.online',
    display_name: 'Online Wallet Top-Up',
    category: 'wallet',
    description: 'Confirmation receipt when an online payment adds wallet balance.',
    subject_template: 'Receipt: {{amountFormatted}} added to your wallet',
    body_html_template:
      '<p>Namaste {{userName}},</p><p>Thank you for adding funds to CosmicCouncil. Your balance has been updated immediately.</p><p><strong>Item:</strong> {{packageLabel}}<br/><strong>Added:</strong> {{amountFormatted}}<br/><strong>Paid:</strong> {{currency}} {{amountPaid}}<br/><strong>Reference:</strong> {{orderId}}</p>',
    body_text_template:
      'Namaste {{userName}}, thank you. {{amountFormatted}} has been added to your CosmicCouncil wallet ({{packageLabel}}, ref {{orderId}}).',
    allowed_variables: [
      'userName',
      'packageLabel',
      'amountFormatted',
      'creditsAmount',
      'currency',
      'amountPaid',
      'orderId',
      'appUrl',
    ],
    cta_label: 'View Wallet Ledger',
    cta_route_template: '/app/billing',
    sender_name_override: null,
    sender_email_override: null,
    reply_to_override: null,
    is_enabled: true,
    email_enabled: true,
    inbox_enabled: true,
    moment_enabled: false,
    version: 1,
  },
  'wallet.topup.manual': {
    event_key: 'wallet.topup.manual',
    display_name: 'Manual Wallet Top-Up',
    category: 'wallet',
    description: 'Confirmation when an operator applies an approved manual credit top-up.',
    subject_template: 'Wallet updated: {{amountFormatted}} added',
    body_html_template:
      '<p>Namaste {{userName}},</p><p><strong>{{amountFormatted}}</strong> has been added to your CosmicCouncil wallet by our team.</p><p>Note: {{reason}}<br/>Reference: {{referenceId}}</p>',
    body_text_template:
      'Namaste {{userName}}, {{amountFormatted}} has been added to your CosmicCouncil wallet. Note: {{reason}}. Ref: {{referenceId}}.',
    allowed_variables: [
      'userName',
      'amountFormatted',
      'creditsAmount',
      'reason',
      'referenceId',
      'appUrl',
    ],
    cta_label: 'View Wallet Ledger',
    cta_route_template: '/app/billing',
    sender_name_override: null,
    sender_email_override: null,
    reply_to_override: null,
    is_enabled: true,
    email_enabled: true,
    inbox_enabled: true,
    moment_enabled: false,
    version: 1,
  },
  'wallet.bonus.granted': {
    event_key: 'wallet.bonus.granted',
    display_name: 'Wallet Bonus Granted',
    category: 'wallet',
    description: 'Notification when a welcome or promotional credit bonus is granted.',
    subject_template: 'Welcome balance added: {{amountFormatted}}',
    body_html_template:
      '<p>Namaste {{userName}},</p><p><strong>{{amountFormatted}}</strong> in bonus balance has been added to your CosmicCouncil wallet.</p><p>{{reason}}</p>',
    body_text_template:
      'Namaste {{userName}}, {{amountFormatted}} in bonus balance has been added to your CosmicCouncil wallet. {{reason}}',
    allowed_variables: [
      'userName',
      'amountFormatted',
      'creditsAmount',
      'reason',
      'referenceId',
      'appUrl',
    ],
    cta_label: 'View Wallet',
    cta_route_template: '/app/billing',
    sender_name_override: null,
    sender_email_override: null,
    reply_to_override: null,
    is_enabled: true,
    email_enabled: false,
    inbox_enabled: true,
    moment_enabled: true,
    version: 1,
  },
  'referral.reward.granted': {
    event_key: 'referral.reward.granted',
    display_name: 'Referral Reward Granted',
    category: 'wallet',
    description: 'Disabled by default until referral rewards are explicitly enabled in Admin.',
    subject_template: 'You earned a referral credit: {{amountFormatted}}',
    body_html_template:
      '<p>Namaste {{userName}},</p><p>A friend you invited completed their first qualifying paid action. <strong>{{amountFormatted}}</strong> has been added to your wallet balance.</p>',
    body_text_template:
      'Namaste {{userName}}, a friend you invited completed their first qualifying paid action. {{amountFormatted}} has been added to your wallet.',
    allowed_variables: ['userName', 'amountFormatted', 'creditsAmount', 'referenceId', 'appUrl'],
    cta_label: 'View Wallet',
    cta_route_template: '/app/billing',
    sender_name_override: null,
    sender_email_override: null,
    reply_to_override: null,
    is_enabled: false,
    email_enabled: false,
    inbox_enabled: false,
    moment_enabled: false,
    version: 1,
  },
  'account.deletion.requested': {
    event_key: 'account.deletion.requested',
    display_name: 'Account Deletion Requested',
    category: 'account',
    description: 'Confirmation when a member submits an account deletion request.',
    subject_template: 'Account deletion request received',
    body_html_template:
      '<p>Namaste {{userName}},</p><p>We have received your request to delete your CosmicCouncil account. If you did not make this request, please contact support immediately at {{supportEmail}}.</p>',
    body_text_template:
      'Namaste {{userName}}, we received your request to delete your CosmicCouncil account. Contact {{supportEmail}} if you did not request this.',
    allowed_variables: ['userName', 'supportEmail', 'appUrl'],
    cta_label: 'Contact Support',
    cta_route_template: '/app/support',
    sender_name_override: null,
    sender_email_override: null,
    reply_to_override: null,
    is_enabled: true,
    email_enabled: true,
    inbox_enabled: true,
    moment_enabled: false,
    version: 1,
  },
  'account.deletion.completed': {
    event_key: 'account.deletion.completed',
    display_name: 'Account Deletion Completed',
    category: 'account',
    description: 'Final confirmation after account deletion finishes.',
    subject_template: 'Your CosmicCouncil account has been deleted',
    body_html_template:
      '<p>Namaste {{userName}},</p><p>Your CosmicCouncil account and personal workspace data have been deleted as requested. Thank you for spending time with us.</p>',
    body_text_template:
      'Namaste {{userName}}, your CosmicCouncil account has been deleted as requested.',
    allowed_variables: ['userName', 'supportEmail'],
    cta_label: null,
    cta_route_template: null,
    sender_name_override: null,
    sender_email_override: null,
    reply_to_override: null,
    is_enabled: true,
    email_enabled: true,
    inbox_enabled: false,
    moment_enabled: false,
    version: 1,
  },
};

export function isLifecycleEventKey(raw: string): raw is LifecycleEventKey {
  return (LIFECYCLE_EVENT_KEYS as readonly string[]).includes(raw);
}

/**
 * Escapes HTML special characters for EVERY dynamic value inserted into email HTML.
 */
export function escapeHtml(input: unknown): string {
  const s = input === null || input === undefined ? '' : String(input);
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Sanitizes action routes / URLs so `javascript:`, `data:`, `vbscript:` cannot slip into links.
 */
export function sanitizeActionUrl(rawUrl: string | null | undefined, appOrigin?: string): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  // Reject dangerous schemes immediately
  if (/^\s*(javascript|data|vbscript|file):/i.test(trimmed)) {
    return null;
  }

  if (trimmed.startsWith('/')) {
    if (trimmed.startsWith('//')) return null;
    if (appOrigin) {
      try {
        const cleanOrigin = appOrigin.replace(/\/+$/, '');
        const parsed = new URL(trimmed, cleanOrigin);
        if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
          return parsed.toString();
        }
        return null;
      } catch {
        return trimmed;
      }
    }
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Masks an email address for delivery logs so PII is never exposed unnecessarily.
 * Example: `maya.rao@example.com` -> `m***o@example.com`
 */
export function maskEmail(email: string | null | undefined): string {
  const clean = String(email || '').trim().toLowerCase();
  const atIdx = clean.indexOf('@');
  if (atIdx <= 0) return '***';
  const local = clean.slice(0, atIdx);
  const domain = clean.slice(atIdx + 1);
  if (!domain) return '***';
  if (local.length <= 2) {
    return `${local[0] || '*'}***@${domain}`;
  }
  return `${local[0]}***${local[local.length - 1]}@${domain}`;
}

/**
 * Extracts all `{{variable}}` placeholder names from a template string.
 */
export function extractTemplateVariables(template: string): string[] {
  const found = new Set<string>();
  const re = /\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(template)) !== null) {
    if (match[1]) found.add(match[1]);
  }
  return Array.from(found);
}

/**
 * Validates that a template string only uses variables from the event's whitelist.
 */
export function findDisallowedTemplateVariables(
  templates: Array<string | null | undefined>,
  allowedVariables: string[]
): string[] {
  const allowed = new Set(allowedVariables);
  const invalid = new Set<string>();
  for (const tpl of templates) {
    if (!tpl) continue;
    for (const v of extractTemplateVariables(tpl)) {
      if (!allowed.has(v)) invalid.add(v);
    }
  }
  return Array.from(invalid);
}

/**
 * Replaces `{{key}}` placeholders with values from `vars`.
 * When `mode === 'html'`, EVERY variable value is HTML-escaped to prevent XSS/injection.
 */
export function renderTemplateString(
  template: string,
  vars: Record<string, string | number | boolean | null | undefined>,
  mode: 'html' | 'text' | 'route',
  allowedVariables?: string[]
): string {
  const allowedSet = allowedVariables ? new Set(allowedVariables) : null;
  return template.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_full, key: string) => {
    if (allowedSet && !allowedSet.has(key)) return '';
    const raw = vars[key];
    if (raw === null || raw === undefined) return '';
    const str = String(raw);
    if (mode === 'html') return escapeHtml(str);
    if (mode === 'route') return encodeURIComponent(str);
    // Strip CR/LF from text subjects/headers where appropriate? Keep newlines in body text.
    return str;
  });
}

/**
 * Formats a subject line safely (strips CR/LF to prevent header injection).
 */
export function renderSubjectLine(
  template: string,
  vars: Record<string, string | number | boolean | null | undefined>,
  allowedVariables?: string[]
): string {
  return renderTemplateString(template, vars, 'text', allowedVariables)
    .replace(/[\r\n]+/g, ' ')
    .trim()
    .slice(0, 180);
}

/**
 * Resolves a human-accurate tradition label without ever hardcoding "Vedic Deep Research Report".
 */
export function resolveConsultationTraditionLabel(input: {
  astrologyMode?: string | null;
  traditionLabel?: string | null;
  category?: string | null;
}): string {
  if (typeof input.traditionLabel === 'string' && input.traditionLabel.trim()) {
    return input.traditionLabel.trim();
  }
  const mode = String(input.astrologyMode || '').trim().toLowerCase();
  if (mode === 'western') return 'Western Astrology';
  if (mode === 'hellenistic') return 'Hellenistic Astrology';
  if (mode === 'tarot') return 'Tarot';
  if (mode === 'numerology') return 'Numerology';
  if (mode === 'clarity') return 'Clarity';
  if (mode === 'vedic') return 'Vedic Astrology';
  if (typeof input.category === 'string' && input.category.trim()) {
    return input.category.trim();
  }
  return 'CosmicCouncil';
}
