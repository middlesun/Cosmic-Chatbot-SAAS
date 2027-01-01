/**
 * CosmicCouncil — Phase 07 Commercial Ledger Classification Contract
 *
 * Web-pure shared contract mapping internal `credit_transactions.tx_type`
 * values to honest, plain-English customer labels and revenue buckets.
 *
 * Crucial invariants:
 *   - Historical `admin_adjustment` rows are ALWAYS labeled `Account adjustment`
 *     and counted in `adjustment`, never falsely reclassified as PayPal / revenue.
 *   - External payments (`purchase`, `subscription_grant`, `manual_topup`) are
 *     strictly separated from complimentary grants (`welcome_bonus`, `signup_bonus`,
 *     `referral_bonus`, `admin_bonus`, `promo_bonus`), refunds (`refund`), and
 *     adjustments (`admin_adjustment`, `account_adjustment`).
 */

export const ADMIN_CREDIT_CLASSIFICATIONS = [
  'manual_topup',
  'admin_bonus',
  'account_adjustment',
] as const;

export type AdminCreditClassification = (typeof ADMIN_CREDIT_CLASSIFICATIONS)[number];

export const MANUAL_PAYMENT_METHODS = [
  'PayPal',
  'Bank transfer',
  'Other',
] as const;

export type ManualPaymentMethod = (typeof MANUAL_PAYMENT_METHODS)[number];

export type LedgerRevenueBucket =
  | 'external_revenue'
  | 'complimentary'
  | 'refund'
  | 'adjustment'
  | 'spend';

export const ADMIN_CREDIT_CLASSIFICATION_OPTIONS: Array<{
  value: AdminCreditClassification;
  label: string;
  hint: string;
}> = [
  {
    value: 'manual_topup',
    label: 'Manual top-up',
    hint: 'Paid externally (PayPal, bank transfer, or other). Counts as external payment.',
  },
  {
    value: 'admin_bonus',
    label: 'Bonus',
    hint: 'Complimentary credit grant. Never counted as paid revenue.',
  },
  {
    value: 'account_adjustment',
    label: 'Account adjustment',
    hint: 'Correction or reconciliation entry. Excluded from paid revenue.',
  },
];

export const MANUAL_PAYMENT_METHOD_OPTIONS: Array<{
  value: ManualPaymentMethod;
  label: string;
}> = MANUAL_PAYMENT_METHODS.map((m) => ({ value: m, label: m }));

export function isAdminCreditClassification(raw: unknown): raw is AdminCreditClassification {
  return (
    typeof raw === 'string' &&
    (ADMIN_CREDIT_CLASSIFICATIONS as readonly string[]).includes(raw.trim())
  );
}

export function isManualPaymentMethod(raw: unknown): raw is ManualPaymentMethod {
  return (
    typeof raw === 'string' &&
    (MANUAL_PAYMENT_METHODS as readonly string[]).includes(raw.trim())
  );
}

/**
 * Extracts a normalized payment method tag from a `manual_topup` description.
 * Format emitted by `buildManualTopupDescription`: `Manual top-up · PayPal [ref: ...] — ...`
 */
export function extractManualPaymentMethod(
  description?: string | null
): ManualPaymentMethod | null {
  if (!description || typeof description !== 'string') return null;
  const text = description.trim();
  const tagged = text.match(/manual\s+top-?up\s*[·\-–|:]\s*(paypal|bank\s+transfer|other)\b/i);
  if (tagged && tagged[1]) {
    const normalized = tagged[1].toLowerCase().replace(/\s+/g, ' ');
    if (normalized === 'paypal') return 'PayPal';
    if (normalized === 'bank transfer') return 'Bank transfer';
    if (normalized === 'other') return 'Other';
  }
  if (/\bpaypal\b/i.test(text)) return 'PayPal';
  if (/\bbank\s+transfer\b/i.test(text)) return 'Bank transfer';
  return null;
}

/**
 * Formats an exact, auditable description for an Admin-entered manual top-up.
 */
export function buildManualTopupDescription(params: {
  paymentMethod: ManualPaymentMethod;
  referenceNote?: string | null;
  note?: string | null;
  adminEmail?: string | null;
}): string {
  const parts: string[] = [`Manual top-up · ${params.paymentMethod}`];
  const ref = typeof params.referenceNote === 'string' ? params.referenceNote.trim().slice(0, 80) : '';
  if (ref) {
    parts.push(`Ref: ${ref}`);
  }
  const cleanNote = typeof params.note === 'string' ? params.note.trim().slice(0, 200) : '';
  if (cleanNote) {
    parts.push(cleanNote);
  } else if (params.adminEmail) {
    parts.push(`Recorded by ${params.adminEmail}`);
  }
  return parts.join(' — ');
}

/**
 * Maps internal `tx_type` (+ optional description) to the canonical customer-facing label.
 */
export function formatLedgerTxLabel(txType: string, description?: string | null): string {
  const t = String(txType || '').trim().toLowerCase();
  if (t === 'purchase') return 'Online top-up';
  if (t === 'subscription_grant') return 'Plan balance';
  if (t === 'manual_topup') {
    const method = extractManualPaymentMethod(description);
    return method ? `Manual top-up · ${method}` : 'Manual top-up';
  }
  if (t === 'welcome_bonus' || t === 'signup_bonus') return 'Welcome bonus';
  if (t === 'referral_bonus') return 'Referral bonus';
  if (t === 'admin_bonus') return 'Bonus';
  if (t === 'promo_bonus') return 'Promotional bonus';
  if (t === 'refund') return 'Refund';
  if (t === 'admin_adjustment' || t === 'account_adjustment') {
    const desc = String(description || '').trim();
    if (/\b(partial|full|payment)\s+(payment\s+)?refund\b/i.test(desc)) {
      return 'Payment Refund';
    }
    if (/\bchargeback\b|\bdispute\s+(lost|expired|reversal)\b/i.test(desc)) {
      return 'Dispute Reversal';
    }
    return 'Account adjustment';
  }
  if (t === 'profile_activation') return 'Chart activation';
  if (t === 'report_order' || t === 'consultation') return 'Consultation';
  if (t === 'chat_usage') return 'AI consultation';
  if (t === 'life_portrait' || t === 'life_portrait_unlock') return 'Life Portrait chapter';
  if (t === 'chart_intelligence_unlock') return 'Chart Intelligence unlock';
  if (t === 'portable_export' || t === 'portable_md_pack') return 'Portable AI Chart Pack';
  if (t === 'portable_md_temporal') return 'Portable timing refresh';
  return t ? t.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) : 'Transaction';
}

/**
 * Returns true when a payment order was created in sandbox/test gateway mode.
 */
export function isPaymentOrderSandbox(metadata?: Record<string, unknown> | null): boolean {
  if (!metadata || typeof metadata !== 'object') return false;
  const env = typeof metadata.environment === 'string' ? metadata.environment.trim().toLowerCase() : '';
  return env === 'test' || env === 'sandbox';
}

/**
 * Human-readable status label for payment_orders rows across Account Centre and Admin.
 */
export function formatPaymentOrderStatusLabel(status?: string | null): string {
  const s = String(status || '').trim().toLowerCase();
  if (s === 'succeeded') return 'Completed';
  if (s === 'failed') return 'Failed · Not charged';
  if (s === 'partially_refunded') return 'Partially refunded';
  if (s === 'refunded') return 'Refunded';
  if (s === 'disputed') return 'Disputed';
  if (s === 'cancelled' || s === 'canceled') return 'Cancelled';
  if (s === 'pending') return 'Pending';
  return s ? s.replace(/_/g, ' ') : 'Recorded';
}

/**
 * Maps internal `tx_type` to a commercial revenue bucket for accurate ledger accounting.
 */
export function classifyLedgerRevenueBucket(txType: string): LedgerRevenueBucket {
  const t = String(txType || '').trim().toLowerCase();
  if (t === 'purchase' || t === 'subscription_grant' || t === 'manual_topup') {
    return 'external_revenue';
  }
  if (
    t === 'welcome_bonus' ||
    t === 'signup_bonus' ||
    t === 'referral_bonus' ||
    t === 'admin_bonus' ||
    t === 'promo_bonus'
  ) {
    return 'complimentary';
  }
  if (t === 'refund') {
    return 'refund';
  }
  if (t === 'admin_adjustment' || t === 'account_adjustment') {
    return 'adjustment';
  }
  return 'spend';
}
