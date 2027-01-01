/**
 * CosmicCouncil — Phase 07 Account Centre API
 *
 * Reuses existing `users`, `credit_transactions`, `payment_orders`, `profiles`,
 * `conversations`, `report_orders`, and `referrals` tables — ZERO duplicate wallet tables.
 *
 * Endpoints:
 *   GET  /api/account/summary             — Unified metrics, charts, purchases, funds, referrals
 *   GET  /api/account/receipts/:kind/:id  — Downloadable Purchase Receipt / Transaction Summary (PDF or HTML)
 *   POST /api/account/delete              — Secure self-serve Account Deletion (anonymize + preserve ledger)
 */

import { Router, type Response } from 'express';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { formatBalanceUsd, formatFixedUsd, unitsToUsd } from '../../lib/currency';
import {
  classifyLedgerRevenueBucket,
  formatLedgerTxLabel,
  formatPaymentOrderStatusLabel,
  isPaymentOrderSandbox,
} from '../../lib/ledgerClassification';
import { escapeHtml } from '../../lib/notifications';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth';
import { getSupabaseAdmin } from '../lib/supabaseAdmin';
import { DEFAULT_MAX_PROFILES_PER_ACCOUNT, getPricingConfig } from '../services/platformSettings';
import { emitLifecycleEvent } from '../services/notifications';
import {
  buildCustomerLifecycleView,
  resolveConsultationRef,
} from '../../lib/instantClarityLifecycle';
import { logger } from '../lib/logger';

export const ACTIVE_CONSULTATION_STATUSES = [
  'queued',
  'processing',
  'running',
  'pending',
] as const;

export const DELETE_CONFIRMATION_PHRASE = 'DELETE MY ACCOUNT';

export interface PurchaseReceiptData {
  kind: 'order' | 'tx' | 'payment';
  receiptNumber: string;
  issuedAt: string;
  transactionDate: string;
  itemTitle: string;
  customerLabel: string;
  status: string;
  referenceId: string;
  accountEmail: string;
  accountName: string;
  amountDisplay: string;
  amountSubline?: string | null;
  description?: string | null;
  paymentMethodNote?: string | null;
}

function safePdfText(input: unknown): string {
  // pdf-lib StandardFonts (WinAnsi) only support Latin-1 characters reliably.
  return String(input ?? '')
    .replace(/₹/g, 'INR ')
    .replace(/€/g, 'EUR ')
    .replace(/·/g, '-')
    .replace(/—/g, '-')
    .replace(/–/g, '-')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function formatReceiptDate(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
}

/**
 * Generates a clean PDF **Purchase Receipt / Transaction Summary** using `pdf-lib`.
 * Strictly NEVER titled "Tax Invoice".
 */
export async function buildPurchaseReceiptPdfBytes(
  receipt: PurchaseReceiptData
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const page = doc.addPage([595.28, 841.89]); // A4 portrait
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);

  const ivory = rgb(0.98, 0.969, 0.949);
  const umber = rgb(0.239, 0.22, 0.188);
  const earth = rgb(0.361, 0.329, 0.286);
  const muted = rgb(0.545, 0.51, 0.459);
  const brass = rgb(0.722, 0.588, 0.353);
  const hairline = rgb(0.84, 0.81, 0.76);
  const obsidian = rgb(0.145, 0.133, 0.118);

  // Warm Ivory canvas background
  page.drawRectangle({ x: 0, y: 0, width: 595.28, height: 841.89, color: ivory });

  // Header band (Warm Obsidian)
  page.drawRectangle({ x: 0, y: 716, width: 595.28, height: 125.89, color: obsidian });
  page.drawText('COSMICCOUNCIL', {
    x: 48,
    y: 794,
    size: 11,
    font: bold,
    color: brass,
  });
  page.drawText('Purchase Receipt', {
    x: 48,
    y: 758,
    size: 26,
    font: bold,
    color: ivory,
  });
  page.drawText('Transaction Summary', {
    x: 48,
    y: 737,
    size: 11,
    font: regular,
    color: rgb(0.784, 0.753, 0.706),
  });
  page.drawText(safePdfText(`Receipt # ${receipt.receiptNumber}`), {
    x: 360,
    y: 758,
    size: 10,
    font: bold,
    color: ivory,
  });
  page.drawText(safePdfText(`Issued: ${formatReceiptDate(receipt.issuedAt)}`), {
    x: 360,
    y: 740,
    size: 9,
    font: regular,
    color: rgb(0.784, 0.753, 0.706),
  });

  // Summary block
  let y = 668;
  page.drawText('ACCOUNT HOLDER', { x: 48, y, size: 8.5, font: bold, color: muted });
  page.drawText('TRANSACTION DATE', { x: 320, y, size: 8.5, font: bold, color: muted });
  y -= 17;
  page.drawText(safePdfText(receipt.accountName || 'CosmicCouncil Member'), {
    x: 48,
    y,
    size: 11,
    font: bold,
    color: umber,
  });
  page.drawText(safePdfText(formatReceiptDate(receipt.transactionDate)), {
    x: 320,
    y,
    size: 11,
    font: regular,
    color: umber,
  });
  y -= 15;
  page.drawText(safePdfText(receipt.accountEmail), {
    x: 48,
    y,
    size: 9.5,
    font: regular,
    color: earth,
  });
  page.drawText(safePdfText(`Status: ${receipt.status}`), {
    x: 320,
    y,
    size: 9.5,
    font: bold,
    color: umber,
  });

  y -= 32;
  page.drawLine({ start: { x: 48, y }, end: { x: 547, y }, thickness: 0.8, color: hairline });

  // Line Item
  y -= 28;
  page.drawText('DESCRIPTION', { x: 48, y, size: 8.5, font: bold, color: muted });
  page.drawText('AMOUNT', { x: 470, y, size: 8.5, font: bold, color: muted });

  y -= 24;
  page.drawText(safePdfText(receipt.itemTitle), {
    x: 48,
    y,
    size: 13,
    font: bold,
    color: umber,
  });
  page.drawText(safePdfText(receipt.amountDisplay), {
    x: 430,
    y,
    size: 14,
    font: bold,
    color: umber,
  });

  y -= 18;
  page.drawText(safePdfText(`Type: ${receipt.customerLabel}`), {
    x: 48,
    y,
    size: 10,
    font: regular,
    color: earth,
  });
  if (receipt.amountSubline) {
    page.drawText(safePdfText(receipt.amountSubline), {
      x: 430,
      y,
      size: 9,
      font: regular,
      color: muted,
    });
  }

  if (receipt.description) {
    y -= 20;
    const desc = safePdfText(receipt.description).slice(0, 140);
    page.drawText(desc, { x: 48, y, size: 9.5, font: regular, color: earth });
  }

  if (receipt.paymentMethodNote) {
    y -= 18;
    page.drawText(safePdfText(receipt.paymentMethodNote), {
      x: 48,
      y,
      size: 9.5,
      font: regular,
      color: earth,
    });
  }

  y -= 26;
  page.drawLine({ start: { x: 48, y }, end: { x: 547, y }, thickness: 0.8, color: hairline });

  // Reference metadata box
  y -= 48;
  page.drawRectangle({
    x: 48,
    y: y - 10,
    width: 499,
    height: 46,
    color: rgb(0.945, 0.925, 0.89),
    borderColor: hairline,
    borderWidth: 0.6,
  });
  page.drawText('REFERENCE ID', { x: 64, y: y + 18, size: 8, font: bold, color: muted });
  page.drawText(safePdfText(receipt.referenceId), {
    x: 64,
    y: y + 3,
    size: 9.5,
    font: regular,
    color: umber,
  });

  // Honest non-tax disclaimer
  page.drawLine({ start: { x: 48, y: 112 }, end: { x: 547, y: 112 }, thickness: 0.6, color: hairline });
  page.drawText(
    'This document is a Purchase Receipt and Transaction Summary for your records.',
    { x: 48, y: 92, size: 8.5, font: bold, color: earth }
  );
  page.drawText(
    'It is not a VAT/GST tax invoice. Support: support@cosmiccouncil.chat',
    { x: 48, y: 78, size: 8.5, font: regular, color: muted }
  );
  page.drawText(
    'CosmicCouncil - Ancient Wisdom. Modern Intelligence.',
    { x: 48, y: 58, size: 8.5, font: regular, color: brass }
  );

  doc.setTitle(`CosmicCouncil Purchase Receipt ${receipt.receiptNumber}`);
  doc.setAuthor('CosmicCouncil');
  doc.setSubject('Purchase Receipt / Transaction Summary');
  return doc.save();
}

/**
 * Generates a print-safe HTML **Purchase Receipt / Transaction Summary**.
 * Escapes EVERY dynamic value via `escapeHtml`. Never titled "Tax Invoice".
 */
export function buildPurchaseReceiptHtml(receipt: PurchaseReceiptData): string {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Purchase Receipt — ${escapeHtml(receipt.receiptNumber)}</title>
  <style>
    body { margin: 0; background: #FAF7F2; color: #3D3830; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 32px 16px; }
    .card { max-width: 680px; margin: 0 auto; background: #FFFFFF; border: 1px solid rgba(61,56,48,0.12); border-radius: 20px; overflow: hidden; box-shadow: 0 10px 30px rgba(61,56,48,0.06); }
    .hero { background: linear-gradient(135deg, #25221E, #2F2B26); color: #F4EFE6; padding: 28px 32px; display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; flex-wrap: wrap; }
    .brand { font-size: 11px; letter-spacing: 0.16em; text-transform: uppercase; color: #B8965A; font-weight: 700; margin: 0 0 8px; }
    h1 { margin: 0; font-size: 26px; font-weight: 700; letter-spacing: -0.02em; }
    .sub { margin: 4px 0 0; font-size: 13px; color: #C8C0B4; }
    .meta { text-align: right; font-size: 12px; color: #C8C0B4; }
    .meta strong { color: #F4EFE6; display: block; font-size: 13px; margin-bottom: 4px; }
    .body { padding: 28px 32px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 20px; padding-bottom: 22px; border-bottom: 1px solid rgba(61,56,48,0.1); }
    .label { font-size: 10px; text-transform: uppercase; letter-spacing: 0.12em; color: #6E665B; font-weight: 700; margin: 0 0 6px; }
    .val { font-size: 14px; font-weight: 600; margin: 0; color: #3D3830; }
    .muted { font-size: 12px; color: #5C5449; margin: 3px 0 0; }
    .item { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; padding: 24px 0; border-bottom: 1px solid rgba(61,56,48,0.1); }
    .amount { font-size: 22px; font-weight: 700; font-variant-numeric: tabular-nums; white-space: nowrap; }
    .ref { margin-top: 20px; padding: 14px 16px; background: #EFEAE0; border-radius: 12px; font-size: 12px; color: #5C5449; }
    .ref strong { color: #3D3830; display: block; font-size: 10px; letter-spacing: 0.1em; text-transform: uppercase; margin-bottom: 4px; }
    .foot { padding: 18px 32px 24px; background: #FAF7F2; font-size: 11px; color: #6E665B; border-top: 1px solid rgba(61,56,48,0.08); }
    .actions { max-width: 680px; margin: 0 auto 14px; text-align: right; }
    .btn { background: #4A453D; color: #FAF7F2; border: 0; padding: 8px 16px; border-radius: 999px; font-size: 12px; font-weight: 600; cursor: pointer; }
    @media print { .actions { display: none; } body { background: #fff; padding: 0; } .card { box-shadow: none; border-radius: 0; } }
  </style>
</head>
<body>
  <div class="actions">
    <button class="btn" onclick="window.print()">Print / Save PDF</button>
  </div>
  <main class="card">
    <header class="hero">
      <div>
        <p class="brand">CosmicCouncil</p>
        <h1>Purchase Receipt</h1>
        <p class="sub">Transaction Summary</p>
      </div>
      <div class="meta">
        <strong>Receipt # ${escapeHtml(receipt.receiptNumber)}</strong>
        <span>Issued ${escapeHtml(formatReceiptDate(receipt.issuedAt))}</span>
      </div>
    </header>
    <section class="body">
      <div class="grid">
        <div>
          <p class="label">Account Holder</p>
          <p class="val">${escapeHtml(receipt.accountName || 'CosmicCouncil Member')}</p>
          <p class="muted">${escapeHtml(receipt.accountEmail)}</p>
        </div>
        <div>
          <p class="label">Transaction Date &amp; Status</p>
          <p class="val">${escapeHtml(formatReceiptDate(receipt.transactionDate))}</p>
          <p class="muted">Status: ${escapeHtml(receipt.status)}</p>
        </div>
      </div>
      <div class="item">
        <div>
          <p class="val" style="font-size:16px">${escapeHtml(receipt.itemTitle)}</p>
          <p class="muted">Type: ${escapeHtml(receipt.customerLabel)}</p>
          ${receipt.description ? `<p class="muted" style="margin-top:8px">${escapeHtml(receipt.description)}</p>` : ''}
          ${receipt.paymentMethodNote ? `<p class="muted">${escapeHtml(receipt.paymentMethodNote)}</p>` : ''}
        </div>
        <div style="text-align:right">
          <p class="amount">${escapeHtml(receipt.amountDisplay)}</p>
          ${receipt.amountSubline ? `<p class="muted">${escapeHtml(receipt.amountSubline)}</p>` : ''}
        </div>
      </div>
      <div class="ref">
        <strong>Reference ID</strong>
        <span>${escapeHtml(receipt.referenceId)}</span>
      </div>
    </section>
    <footer class="foot">
      <strong>This is a Purchase Receipt and Transaction Summary for your records. It is not a VAT/GST tax invoice.</strong><br/>
      Questions? Contact support@cosmiccouncil.chat · CosmicCouncil Observatory
    </footer>
  </main>
</body>
</html>`;
}

export interface AccountDeleteRequestBody {
  confirmationText?: unknown;
  confirmEmail?: unknown;
  acknowledgeBalance?: unknown;
}

export function validateAccountDeletionInput(params: {
  body: AccountDeleteRequestBody;
  userEmail: string;
  creditsBalance: number;
}): { ok: true } | { ok: false; status: number; code: string; error: string } {
  const phrase =
    typeof params.body?.confirmationText === 'string'
      ? params.body.confirmationText.trim()
      : '';
  if (phrase !== DELETE_CONFIRMATION_PHRASE) {
    return {
      ok: false,
      status: 400,
      code: 'CONFIRMATION_PHRASE_REQUIRED',
      error: `Please type "${DELETE_CONFIRMATION_PHRASE}" exactly to confirm account deletion.`,
    };
  }

  const emailInput =
    typeof params.body?.confirmEmail === 'string'
      ? params.body.confirmEmail.trim().toLowerCase()
      : '';
  if (!emailInput || emailInput !== String(params.userEmail || '').trim().toLowerCase()) {
    return {
      ok: false,
      status: 400,
      code: 'EMAIL_MISMATCH',
      error: 'Confirmation email must match your signed-in account email address.',
    };
  }

  if (Number(params.creditsBalance || 0) > 0 && params.body?.acknowledgeBalance !== true) {
    return {
      ok: false,
      status: 400,
      code: 'BALANCE_ACK_REQUIRED',
      error:
        'Please acknowledge that your remaining wallet balance will be forfeited upon permanent deletion.',
    };
  }

  return { ok: true };
}

export interface AccountRouterDeps {
  getAdminClient?: typeof getSupabaseAdmin;
  getPricing?: typeof getPricingConfig;
  emitEvent?: typeof emitLifecycleEvent;
  isDodoConfigured?: () => boolean;
}

function formatPaymentAmount(currency: string | null | undefined, amount: number | null | undefined): string {
  const code = String(currency || 'USD').toUpperCase();
  const num = Number(amount || 0);
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: code,
      maximumFractionDigits: 2,
    }).format(num);
  } catch {
    return `${code} ${num.toFixed(2)}`;
  }
}

export function createAccountRouter(deps: AccountRouterDeps = {}): Router {
  const router = Router();
  const resolveAdmin = deps.getAdminClient || getSupabaseAdmin;
  const resolvePricing = deps.getPricing || getPricingConfig;
  const resolveEmit = deps.emitEvent || emitLifecycleEvent;
  const resolveDodo = deps.isDodoConfigured || (() => Boolean(process.env.DODO_API_KEY));

  router.use(requireAuth);

  // -------------------------------------------------------------------------
  // GET /api/account/summary
  // Lightweight unified Account Centre read model (reuses existing tables)
  // -------------------------------------------------------------------------
  router.get('/summary', async (req: AuthenticatedRequest, res: Response) => {
    const supabaseAdmin = resolveAdmin();
    if (!supabaseAdmin || !req.appUser) {
      res.status(503).json({ error: 'Backend unavailable' });
      return;
    }

    const userId = req.appUser.id;
    const pricing = await resolvePricing();
    const maxSavedCharts = Math.max(
      1,
      Math.round(Number(pricing.max_profiles_per_account) || DEFAULT_MAX_PROFILES_PER_ACCOUNT)
    );
    const referralRewardCredits = Number(pricing.referral_reward_credits || 0);

    const [
      profilesRes,
      convCountRes,
      reportsRes,
      txRes,
      paymentOrdersRes,
      referralsRes,
      pendingPrepRes,
    ] = await Promise.all([
      supabaseAdmin
        .from('profiles')
        .select(
          'id, name, short_name, is_default, is_activated, birth_date, birth_city, birth_country, created_at'
        )
        .eq('user_id', userId)
        .order('is_default', { ascending: false })
        .order('created_at', { ascending: false }),
      supabaseAdmin
        .from('conversations')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', userId),
      supabaseAdmin
        .from('report_orders')
        .select(
          'id, consultation_ref, profile_id, report_slug, status, credits_charged, refunded_at, cancelled_at, recovery_hold, lease_expires_at, created_at, completed_at'
        )
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(100),
      supabaseAdmin
        .from('credit_transactions')
        .select('id, amount, balance_after, tx_type, reference_id, description, created_at')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(200),
      supabaseAdmin
        .from('payment_orders')
        .select(
          'id, dodo_payment_id, order_type, package_slug, amount_paid, currency, credits_granted, base_amount_minor, tax_amount_minor, refunded_amount_minor, failure_reason, status, metadata, created_at'
        )
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(100),
      supabaseAdmin
        .from('referrals')
        .select('id, status, reward_credits, created_at')
        .eq('referrer_id', userId)
        .order('created_at', { ascending: false })
        .limit(100),
      supabaseAdmin
        .from('profile_preparation_queue')
        .select('profile_id, status')
        .eq('user_id', userId)
        .in('status', ['queued', 'processing', 'pending', 'running']),
    ]);

    const profileRows = (profilesRes.data || []) as Array<{
      id: string;
      name: string;
      short_name?: string | null;
      is_default?: boolean;
      is_activated?: boolean;
      birth_date?: string | null;
      birth_city?: string | null;
      birth_country?: string | null;
      created_at: string;
    }>;

    const preparingProfileIds = new Set<string>();
    if (!pendingPrepRes.error && Array.isArray(pendingPrepRes.data)) {
      for (const row of pendingPrepRes.data as Array<{ profile_id?: string | null }>) {
        if (row.profile_id) preparingProfileIds.add(String(row.profile_id));
      }
    }

    const charts = profileRows.map((p) => ({
      id: p.id,
      name: p.name,
      short_name: p.short_name || null,
      is_default: Boolean(p.is_default),
      is_activated: Boolean(p.is_activated),
      is_preparing: preparingProfileIds.has(p.id),
      birth_date: p.birth_date || null,
      birth_city: p.birth_city || null,
      birth_country: p.birth_country || null,
      created_at: p.created_at,
    }));

    const activatedChartsCount = charts.filter((c) => c.is_activated).length;
    const preparingChartsCount = charts.filter((c) => c.is_preparing).length;

    let reportRows: Array<{
      id: string;
      consultation_ref?: string | null;
      profile_id?: string | null;
      report_slug?: string | null;
      status: string;
      credits_charged?: number | null;
      refunded_at?: string | null;
      cancelled_at?: string | null;
      recovery_hold?: boolean | null;
      lease_expires_at?: string | null;
      created_at: string;
      completed_at?: string | null;
    }> = [];

    if (reportsRes.error) {
      // Pre-057 / legacy schema fallback so Account Centre never fails to load
      const fallbackReports = await supabaseAdmin
        .from('report_orders')
        .select('id, profile_id, report_slug, status, credits_charged, refunded_at, recovery_hold, created_at, completed_at')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(100);
      if (!fallbackReports.error) {
        reportRows = (fallbackReports.data || []) as unknown as typeof reportRows;
      } else {
        const legacyReports = await supabaseAdmin
          .from('report_orders')
          .select('id, profile_id, report_slug, status, credits_charged, created_at, completed_at')
          .eq('user_id', userId)
          .order('created_at', { ascending: false })
          .limit(100);
        reportRows = (legacyReports.data || []) as unknown as typeof reportRows;
      }
    } else {
      reportRows = (reportsRes.data || []) as unknown as typeof reportRows;
    }

    const activeConsultationsCount = reportRows.filter((r) => {
      if (r.refunded_at || r.cancelled_at || r.recovery_hold === true) return false;
      return (ACTIVE_CONSULTATION_STATUSES as readonly string[]).includes(
        String(r.status || '').toLowerCase()
      );
    }).length;

    const txRows = (txRes.data || []) as Array<{
      id: string;
      amount: number;
      balance_after: number;
      tx_type: string;
      reference_id?: string | null;
      description?: string | null;
      created_at: string;
    }>;

    const rawPaymentOrders = (paymentOrdersRes.data || []) as Array<{
      id: string;
      dodo_payment_id?: string | null;
      order_type?: string | null;
      package_slug?: string | null;
      amount_paid?: number | null;
      currency?: string | null;
      credits_granted?: number | null;
      base_amount_minor?: number | null;
      tax_amount_minor?: number | null;
      refunded_amount_minor?: number | null;
      failure_reason?: string | null;
      status?: string | null;
      metadata?: Record<string, unknown> | null;
      created_at: string;
    }>;

    const sandboxPaymentRefs = new Set<string>();
    const paymentOrders = rawPaymentOrders.map((po) => {
      const isSandbox = isPaymentOrderSandbox(po.metadata);
      if (isSandbox && po.dodo_payment_id) {
        sandboxPaymentRefs.add(po.dodo_payment_id);
      }
      const normalizedStatus = String(po.status || '').trim().toLowerCase();
      const actuallyGranted =
        normalizedStatus === 'succeeded' ||
        normalizedStatus === 'partially_refunded' ||
        normalizedStatus === 'refunded' ||
        normalizedStatus === 'disputed'
          ? Math.max(0, Math.round(Number(po.credits_granted || 0)))
          : 0;
      return {
        id: po.id,
        dodo_payment_id: po.dodo_payment_id || null,
        order_type: po.order_type || 'credit_pack',
        package_slug: po.package_slug || null,
        amount_paid: Number(po.amount_paid || 0),
        currency: po.currency || 'USD',
        credits_granted: actuallyGranted,
        intended_credits: Math.max(0, Math.round(Number(po.credits_granted || 0))),
        base_amount_minor:
          typeof po.base_amount_minor === 'number' ? po.base_amount_minor : null,
        tax_amount_minor:
          typeof po.tax_amount_minor === 'number' ? po.tax_amount_minor : 0,
        refunded_amount_minor:
          typeof po.refunded_amount_minor === 'number' ? po.refunded_amount_minor : 0,
        failure_reason: po.failure_reason || null,
        status: po.status || 'pending',
        status_label: formatPaymentOrderStatusLabel(po.status),
        is_sandbox: isSandbox,
        created_at: po.created_at,
      };
    });

    const sandboxRefList = Array.from(sandboxPaymentRefs);
    const isTxSandbox = (tx: { reference_id?: string | null; description?: string | null }): boolean => {
      const refId = String(tx.reference_id || '');
      const desc = String(tx.description || '');
      if (refId && sandboxPaymentRefs.has(refId)) return true;
      if (refId.startsWith('sandbox_cleanup:')) return true;
      if (sandboxRefList.length > 0 && sandboxRefList.some((r) => desc.includes(r))) return true;
      return false;
    };

    let externalPaymentsTotal = 0;
    let sandboxPaymentsCreditsTotal = 0;
    let complimentaryTotal = 0;
    let refundsTotal = 0;
    let adjustmentsNetTotal = 0;
    let spentTotal = 0;

    const transactions = txRows.map((tx) => {
      const amt = Number(tx.amount || 0);
      const bucket = classifyLedgerRevenueBucket(tx.tx_type);
      const customerLabel = formatLedgerTxLabel(tx.tx_type, tx.description);
      const isSandbox = isTxSandbox(tx);
      if (bucket === 'external_revenue' && amt > 0) {
        if (isSandbox) sandboxPaymentsCreditsTotal += amt;
        else externalPaymentsTotal += amt;
      } else if (bucket === 'complimentary' && amt > 0) complimentaryTotal += amt;
      else if (bucket === 'refund' && amt > 0) refundsTotal += amt;
      else if (bucket === 'adjustment') {
        if (!isSandbox) adjustmentsNetTotal += amt;
      } else if (bucket === 'spend' && amt < 0) spentTotal += Math.abs(amt);

      return {
        ...tx,
        amount: amt,
        balance_after: Number(tx.balance_after || 0),
        customer_label: customerLabel,
        revenue_bucket: bucket,
        is_sandbox: isSandbox,
      };
    });

    // Unified Purchases & Receipts list (online top-ups + consultations + chart activations + unlocks + portable packs)
    // Note: `credit_transactions` rows of type `purchase` are intentionally NOT added here to avoid double-counting `payment_orders`.
    const chartNameMap = new Map(charts.map((c) => [c.id, c.name]));
    const purchases: Array<{
      id: string;
      consultation_ref?: string;
      kind: 'order' | 'tx' | 'payment';
      category: 'wallet_topup' | 'consultation' | 'chart_activation' | 'portable_pack' | 'other';
      title: string;
      subtitle: string;
      status: string;
      status_label?: string;
      amount_credits: number;
      amount_display?: string;
      amount_note?: string | null;
      is_sandbox?: boolean;
      created_at: string;
      href: string | null;
      receipt_url: string;
    }> = [];

    for (const po of paymentOrders) {
      const st = String(po.status || '').toLowerCase();
      const packageLabel = po.package_slug
        ? po.package_slug.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
        : 'Wallet Top-Up';
      const paidFormatted = formatPaymentAmount(po.currency, po.amount_paid);
      const refundMinor = Math.max(0, Math.round(Number(po.refunded_amount_minor || 0)));
      const taxMinor = Math.max(0, Math.round(Number(po.tax_amount_minor || 0)));
      const subtitleParts: string[] = [
        po.order_type === 'subscription' ? packageLabel : 'Online wallet top-up',
      ];
      if (taxMinor > 0 && st !== 'failed' && st !== 'cancelled') {
        const subtotalMinor = Math.max(0, Math.round(po.amount_paid * 100) - taxMinor);
        subtitleParts.push(
          `Incl. ${formatPaymentAmount(po.currency, taxMinor / 100)} tax (${formatPaymentAmount(po.currency, subtotalMinor / 100)} subtotal)`
        );
      }
      if (po.dodo_payment_id) {
        subtitleParts.push(po.dodo_payment_id);
      }

      let amountDisplay = paidFormatted;
      let amountNote: string | null = null;
      if (st === 'failed' || st === 'cancelled') {
        amountDisplay = 'Not charged';
        amountNote = po.intended_credits > 0
          ? `Attempted ${formatFixedUsd(po.intended_credits)} top-up · $0.00 granted`
          : '$0.00 granted';
      } else if (st === 'pending') {
        amountNote = 'Awaiting confirmation';
      } else if (st === 'partially_refunded' && refundMinor > 0) {
        amountNote = `Refunded ${formatPaymentAmount(po.currency, refundMinor / 100)}`;
      } else if (st === 'refunded') {
        amountNote = `Fully refunded (${formatPaymentAmount(po.currency, refundMinor > 0 ? refundMinor / 100 : po.amount_paid)})`;
      } else if (st === 'succeeded' && po.credits_granted > 0) {
        amountNote = `${formatFixedUsd(po.credits_granted)} wallet value`;
      }

      purchases.push({
        id: po.id,
        kind: 'payment',
        category: 'wallet_topup',
        title:
          po.order_type === 'subscription'
            ? packageLabel
            : `Wallet Top-Up (${formatFixedUsd(po.intended_credits || Math.round(po.amount_paid * 1000))})`,
        subtitle: subtitleParts.join(' · '),
        status: po.status,
        status_label: po.status_label,
        amount_credits: po.credits_granted,
        amount_display: amountDisplay,
        amount_note: amountNote,
        is_sandbox: po.is_sandbox,
        created_at: po.created_at,
        href: null,
        receipt_url: `/api/account/receipts/payment/${po.id}`,
      });
    }

    for (const r of reportRows) {
      const profileName = r.profile_id ? chartNameMap.get(r.profile_id) || 'Saved chart' : 'Account';
      const title = r.report_slug
        ? r.report_slug
            .replace(/[-_]+/g, ' ')
            .replace(/\b\w/g, (c) => c.toUpperCase())
        : 'Consultation';
      const ref = resolveConsultationRef(r);
      const view = buildCustomerLifecycleView({
        status: r.status,
        recovery_hold: r.recovery_hold === true,
        lease_expires_at: r.lease_expires_at ?? null,
        refunded_at: r.refunded_at ?? null,
        cancelled_at: r.cancelled_at ?? null,
        created_at: r.created_at,
      });
      const derivedStatus =
        view.phase === 'refunded'
          ? 'refunded'
          : view.phase === 'cancelled'
            ? 'cancelled'
            : view.phase === 'interrupted_or_stalled'
              ? 'paused'
              : r.status || 'completed';
      purchases.push({
        id: r.id,
        consultation_ref: ref,
        kind: 'order',
        category: 'consultation',
        title,
        subtitle: profileName,
        status: derivedStatus,
        status_label: view.shortLabel,
        amount_credits: Math.abs(Number(r.credits_charged || 0)),
        created_at: r.created_at,
        href: `/app/reports/${r.id}`,
        receipt_url: `/api/account/receipts/order/${r.id}`,
      });
    }

    for (const tx of transactions) {
      if (tx.tx_type === 'profile_activation' && tx.amount < 0) {
        purchases.push({
          id: tx.id,
          kind: 'tx',
          category: 'chart_activation',
          title: 'Chart Intelligence Activation',
          subtitle: tx.description || 'One-time permanent activation',
          status: 'completed',
          amount_credits: Math.abs(tx.amount),
          created_at: tx.created_at,
          href: '/app/profiles',
          receipt_url: `/api/account/receipts/tx/${tx.id}`,
        });
      } else if (
        (tx.tx_type === 'portable_export' ||
          tx.tx_type === 'portable_md_pack' ||
          tx.tx_type === 'portable_md_temporal') &&
        tx.amount < 0
      ) {
        purchases.push({
          id: tx.id,
          kind: 'tx',
          category: 'portable_pack',
          title:
            tx.tx_type === 'portable_md_temporal'
              ? 'Portable Chart Timing Refresh'
              : 'Portable AI Chart Pack',
          subtitle: tx.description || 'Digital chart export',
          status: 'completed',
          amount_credits: Math.abs(tx.amount),
          created_at: tx.created_at,
          href: '/app/store',
          receipt_url: `/api/account/receipts/tx/${tx.id}`,
        });
      } else if (
        (tx.tx_type === 'life_portrait' || tx.tx_type === 'life_portrait_unlock') &&
        tx.amount < 0
      ) {
        purchases.push({
          id: tx.id,
          kind: 'tx',
          category: 'other',
          title: 'Life Portrait Chapter',
          subtitle: tx.description || 'Life Portrait reading',
          status: 'completed',
          amount_credits: Math.abs(tx.amount),
          created_at: tx.created_at,
          href: '/app/life-portrait',
          receipt_url: `/api/account/receipts/tx/${tx.id}`,
        });
      } else if (tx.tx_type === 'chart_intelligence_unlock' && tx.amount < 0) {
        purchases.push({
          id: tx.id,
          kind: 'tx',
          category: 'other',
          title: 'Chart Intelligence Dashboard',
          subtitle: tx.description || 'Permanent per-profile analytical unlock',
          status: 'completed',
          amount_credits: Math.abs(tx.amount),
          created_at: tx.created_at,
          href: '/app/intelligence',
          receipt_url: `/api/account/receipts/tx/${tx.id}`,
        });
      }
    }

    purchases.sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));

    const referralRows = (referralsRes.data || []) as Array<{
      id: string;
      status: string;
      reward_credits: number;
      created_at: string;
    }>;

    res.setHeader('Cache-Control', 'no-store');
    res.json({
      balance: {
        credits: Number(req.appUser.credits_balance || 0),
        usd_formatted: formatBalanceUsd(Number(req.appUser.credits_balance || 0)),
      },
      subscriptionsEnabled: Boolean(pricing.subscriptions_enabled),
      metrics: {
        savedCharts: charts.length,
        maxSavedCharts,
        activatedCharts: activatedChartsCount,
        preparingCharts: preparingChartsCount,
        consultations: reportRows.length,
        conversations: Number(convCountRes.count || 0),
      },
      charts,
      purchases,
      funds: {
        transactions,
        paymentOrders,
        totals: {
          externalPaymentsCredits: externalPaymentsTotal,
          sandboxPaymentsCredits: sandboxPaymentsCreditsTotal,
          complimentaryCredits: complimentaryTotal,
          refundsCredits: refundsTotal,
          adjustmentsNetCredits: adjustmentsNetTotal,
          spentCredits: spentTotal,
        },
      },
      referrals: {
        referralCode: req.appUser.referral_code || null,
        referralRewardCredits,
        rewardsEnabled: referralRewardCredits > 0,
        items: referralRows,
      },
      activeConsultationsCount,
      dodoConfigured: resolveDodo(),
    });
  });

  // -------------------------------------------------------------------------
  // GET /api/account/receipts/:kind/:id?format=pdf|html
  // Strictly owner-only Purchase Receipt / Transaction Summary
  // -------------------------------------------------------------------------
  router.get('/receipts/:kind/:id', async (req: AuthenticatedRequest, res: Response) => {
    const supabaseAdmin = resolveAdmin();
    if (!supabaseAdmin || !req.appUser) {
      res.status(503).json({ error: 'Backend unavailable' });
      return;
    }

    const kind = String(req.params.kind || '').toLowerCase();
    const recordId = String(req.params.id || '').trim();
    const format = String(req.query.format || 'pdf').toLowerCase() === 'html' ? 'html' : 'pdf';

    if (!recordId || (kind !== 'order' && kind !== 'tx' && kind !== 'payment')) {
      res.status(400).json({ error: 'Invalid receipt identifier.' });
      return;
    }

    let receipt: PurchaseReceiptData | null = null;
    const nowIso = new Date().toISOString();
    const shortId = recordId.replace(/[^a-zA-Z0-9]/g, '').slice(0, 10).toUpperCase() || 'REC';

    if (kind === 'tx') {
      const { data, error } = await supabaseAdmin
        .from('credit_transactions')
        .select('id, user_id, amount, tx_type, reference_id, description, created_at')
        .eq('id', recordId)
        .eq('user_id', req.appUser.id)
        .maybeSingle();

      if (error || !data) {
        res.status(404).json({ error: 'Transaction receipt not found.' });
        return;
      }

      const row = data as {
        id: string;
        amount: number;
        tx_type: string;
        reference_id?: string | null;
        description?: string | null;
        created_at: string;
      };
      const label = formatLedgerTxLabel(row.tx_type, row.description);
      const usdVal = Math.abs(unitsToUsd(Number(row.amount || 0)));
      const prefix = Number(row.amount || 0) >= 0 ? '+' : '-';

      receipt = {
        kind: 'tx',
        receiptNumber: `CC-TX-${shortId}`,
        issuedAt: nowIso,
        transactionDate: row.created_at,
        itemTitle: label,
        customerLabel: label,
        status: 'Recorded',
        referenceId: row.reference_id || row.id,
        accountEmail: req.appUser.email,
        accountName: req.appUser.full_name || 'CosmicCouncil Member',
        amountDisplay: `${prefix}${formatFixedUsd(usdVal)}`,
        amountSubline: 'Wallet balance entry',
        description: row.description || null,
        paymentMethodNote: null,
      };
    } else if (kind === 'payment') {
      const { data, error } = await supabaseAdmin
        .from('payment_orders')
        .select(
          'id, user_id, dodo_payment_id, order_type, package_slug, amount_paid, currency, credits_granted, base_amount_minor, tax_amount_minor, refunded_amount_minor, status, metadata, created_at'
        )
        .eq('id', recordId)
        .eq('user_id', req.appUser.id)
        .maybeSingle();

      if (error || !data) {
        res.status(404).json({ error: 'Payment receipt not found.' });
        return;
      }

      const row = data as {
        id: string;
        dodo_payment_id?: string | null;
        order_type?: string | null;
        package_slug?: string | null;
        amount_paid?: number | null;
        currency?: string | null;
        credits_granted?: number | null;
        base_amount_minor?: number | null;
        tax_amount_minor?: number | null;
        refunded_amount_minor?: number | null;
        status?: string | null;
        metadata?: Record<string, unknown> | null;
        created_at: string;
      };
      const isSandbox = isPaymentOrderSandbox(row.metadata);
      const st = String(row.status || '').trim().toLowerCase();
      const amountMajor = Number(row.amount_paid || 0);
      const intendedCredits = Math.max(0, Math.round(Number(row.credits_granted || 0)));
      const balanceUsd = formatFixedUsd(intendedCredits);
      const refundMinor = Math.max(0, Math.round(Number(row.refunded_amount_minor || 0)));
      const taxMinor = Math.max(0, Math.round(Number(row.tax_amount_minor || 0)));
      const title =
        row.order_type === 'subscription' && row.package_slug
          ? row.package_slug.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
          : `Wallet Top-Up (${balanceUsd})`;

      let amountDisplay = formatPaymentAmount(row.currency, amountMajor);
      let amountSubline: string | null = null;
      if (st === 'failed' || st === 'cancelled') {
        amountDisplay = 'Not charged ($0.00)';
        amountSubline = 'No wallet balance granted (payment did not complete)';
      } else if (st === 'pending') {
        amountSubline = 'Awaiting payment confirmation';
      } else if (st === 'partially_refunded') {
        amountSubline = `${balanceUsd} wallet balance · Refunded ${formatPaymentAmount(row.currency, refundMinor / 100)}`;
      } else if (st === 'refunded') {
        amountSubline = `${balanceUsd} wallet balance · Fully refunded`;
      } else if (intendedCredits > 0) {
        amountSubline = `${balanceUsd} wallet balance`;
      }

      const descParts: string[] = [];
      if (isSandbox) {
        descParts.push('Sandbox test transaction (not a real charge or tax invoice).');
      }
      if (taxMinor > 0 && st !== 'failed' && st !== 'cancelled') {
        const subtotalMinor = Math.max(0, Math.round(amountMajor * 100) - taxMinor);
        descParts.push(
          `Tax-inclusive total: ${formatPaymentAmount(row.currency, amountMajor)} (${formatPaymentAmount(row.currency, subtotalMinor / 100)} subtotal + ${formatPaymentAmount(row.currency, taxMinor / 100)} tax)`
        );
      } else if (row.order_type) {
        descParts.push(`Order type: ${row.order_type.replace(/_/g, ' ')}`);
      }

      receipt = {
        kind: 'payment',
        receiptNumber: `CC-PAY-${shortId}`,
        issuedAt: nowIso,
        transactionDate: row.created_at,
        itemTitle: isSandbox ? `[SANDBOX TEST] ${title}` : title,
        customerLabel: isSandbox ? 'Online top-up (Sandbox Test)' : 'Online top-up',
        status: formatPaymentOrderStatusLabel(row.status),
        referenceId: row.dodo_payment_id || row.id,
        accountEmail: req.appUser.email,
        accountName: req.appUser.full_name || 'CosmicCouncil Member',
        amountDisplay,
        amountSubline,
        description: descParts.join(' · ') || null,
        paymentMethodNote: isSandbox ? 'Online checkout (Test Mode)' : 'Online checkout',
      };
    } else {
      let orderRes = await supabaseAdmin
        .from('report_orders')
        .select(
          'id, consultation_ref, user_id, report_slug, status, credits_charged, refunded_at, cancelled_at, recovery_hold, created_at, completed_at'
        )
        .eq('id', recordId)
        .eq('user_id', req.appUser.id)
        .maybeSingle();

      if (orderRes.error) {
        orderRes = await supabaseAdmin
          .from('report_orders')
          .select('id, user_id, report_slug, status, credits_charged, created_at, completed_at')
          .eq('id', recordId)
          .eq('user_id', req.appUser.id)
          .maybeSingle();
      }

      const { data, error } = orderRes;

      if (error || !data) {
        res.status(404).json({ error: 'Consultation receipt not found.' });
        return;
      }

      const row = data as {
        id: string;
        consultation_ref?: string | null;
        report_slug?: string | null;
        status?: string | null;
        credits_charged?: number | null;
        refunded_at?: string | null;
        cancelled_at?: string | null;
        recovery_hold?: boolean | null;
        created_at: string;
        completed_at?: string | null;
      };
      const title = row.report_slug
        ? row.report_slug.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
        : 'Consultation';
      const usdVal = Math.abs(unitsToUsd(Number(row.credits_charged || 0)));
      const ref = resolveConsultationRef(row);
      const view = buildCustomerLifecycleView({
        status: row.status,
        recovery_hold: row.recovery_hold === true,
        refunded_at: row.refunded_at ?? null,
        cancelled_at: row.cancelled_at ?? null,
        created_at: row.created_at,
      });

      receipt = {
        kind: 'order',
        receiptNumber: ref,
        issuedAt: nowIso,
        transactionDate: row.created_at,
        itemTitle: title,
        customerLabel: 'Consultation',
        status: view.shortLabel || (row.status ? row.status.replace(/_/g, ' ') : 'Recorded'),
        referenceId: ref,
        accountEmail: req.appUser.email,
        accountName: req.appUser.full_name || 'CosmicCouncil Member',
        amountDisplay: formatFixedUsd(usdVal),
        amountSubline:
          view.phase === 'refunded'
            ? 'Refunded to wallet balance'
            : 'Paid from wallet balance',
        description: `Instant Clarity consultation (${ref})`,
        paymentMethodNote: null,
      };
    }

    if (format === 'html') {
      const html = buildPurchaseReceiptHtml(receipt);
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.send(html);
      return;
    }

    try {
      const pdfBytes = await buildPurchaseReceiptPdfBytes(receipt);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="cosmiccouncil-purchase-receipt-${receipt.receiptNumber}.pdf"`
      );
      res.setHeader('Cache-Control', 'no-store');
      res.send(Buffer.from(pdfBytes));
    } catch (err) {
      logger.error('[account/receipts] PDF generation failed', { error: err, kind, recordId });
      res.status(500).json({ error: 'Unable to generate purchase receipt PDF.' });
    }
  });

  // -------------------------------------------------------------------------
  // POST /api/account/delete
  // Compliant self-serve deletion: blocks active consultations, deletes
  // personal workspace rows, anonymizes `users`, preserves anonymized ledger.
  // -------------------------------------------------------------------------
  router.post('/delete', async (req: AuthenticatedRequest, res: Response) => {
    const supabaseAdmin = resolveAdmin();
    if (!supabaseAdmin || !req.appUser) {
      res.status(503).json({ error: 'Backend unavailable' });
      return;
    }

    const userId = req.appUser.id;
    const originalEmail = req.appUser.email;
    const originalName = req.appUser.full_name || 'Member';
    const currentBalance = Number(req.appUser.credits_balance || 0);

    const validation = validateAccountDeletionInput({
      body: (req.body || {}) as AccountDeleteRequestBody,
      userEmail: originalEmail,
      creditsBalance: currentBalance,
    });
    if (validation.ok === false) {
      res.status(validation.status).json({
        code: validation.code,
        error: validation.error,
      });
      return;
    }

    // Safety guard: block deletion while any consultation is actively processing
    const { data: activeOrders, error: activeErr } = await supabaseAdmin
      .from('report_orders')
      .select('id, status')
      .eq('user_id', userId)
      .in('status', [...ACTIVE_CONSULTATION_STATUSES]);

    if (activeErr) {
      res.status(500).json({ error: 'Unable to verify active consultations before deletion.' });
      return;
    }
    const activeCount = Array.isArray(activeOrders) ? activeOrders.length : 0;
    if (activeCount > 0) {
      res.status(409).json({
        code: 'ACTIVE_CONSULTATIONS',
        activeCount,
        error: `You have ${activeCount} active consultation${activeCount === 1 ? '' : 's'} still in progress. Please wait for completion before deleting your account.`,
      });
      return;
    }

    // 1. Emit `account.deletion.requested` before anonymizing user email
    await resolveEmit({
      eventKey: 'account.deletion.requested',
      userId,
      recipientEmail: originalEmail,
      dedupeKey: `account.deletion.requested:${userId}`,
      vars: { userName: originalName },
      createInboxItem: false,
      metadata: { balanceAtDeletionCredits: currentBalance },
    });

    // 2. Delete personal workspace rows (never delete `credit_transactions` or `payment_orders`)
    const { data: convRows } = await supabaseAdmin
      .from('conversations')
      .select('id')
      .eq('user_id', userId);
    const convIds = Array.isArray(convRows)
      ? (convRows as Array<{ id: string }>).map((c) => c.id).filter(Boolean)
      : [];

    if (convIds.length > 0) {
      await supabaseAdmin.from('messages').delete().in('conversation_id', convIds);
    }

    await Promise.all([
      supabaseAdmin.from('conversations').delete().eq('user_id', userId),
      supabaseAdmin.from('custom_prompts').delete().eq('user_id', userId),
      supabaseAdmin.from('user_notifications').delete().eq('user_id', userId),
      supabaseAdmin.from('profiles').delete().eq('user_id', userId),
    ]);

    // 3. Anonymize `public.users` row (preserving ID for ledger FK integrity)
    const anonymizedEmail = `deleted+${userId}@deleted.cosmiccouncil.invalid`;
    const { error: anonErr } = await supabaseAdmin
      .from('users')
      .update({
        email: anonymizedEmail,
        full_name: 'Deleted Account',
        preferred_call_name: null,
        account_status: 'suspended',
        is_admin: false,
        credits_balance: 0,
        referral_code: null,
        referred_by: null,
        user_context_preferences: null,
        timezone: null,
        proactive_opt_in: false,
        location_country: null,
        location_city: null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', userId);

    if (anonErr) {
      logger.error('[account/delete] Failed to anonymize user row', {
        userId,
        error: anonErr.message,
      });
      res.status(500).json({ error: 'Account anonymization failed. Please contact support.' });
      return;
    }

    // 4. Best-effort Supabase Auth deletion
    let authDeleted = false;
    try {
      const authRes = await supabaseAdmin.auth.admin.deleteUser(userId);
      authDeleted = !authRes.error;
    } catch {
      authDeleted = false;
    }

    // 5. Emit `account.deletion.completed` to original email (no inbox item)
    await resolveEmit({
      eventKey: 'account.deletion.completed',
      userId,
      recipientEmail: originalEmail,
      dedupeKey: `account.deletion.completed:${userId}`,
      vars: { userName: originalName },
      createInboxItem: false,
      metadata: {
        ledgerPreservedAnonymized: true,
        authDeleted,
      },
    });

    res.json({
      deleted: true,
      anonymized: true,
      ledgerPreserved: true,
      authDeleted,
      message:
        'Your account and personal workspace data have been deleted. Anonymized financial ledger entries are retained strictly for accounting compliance.',
    });
  });

  return router;
}

export default createAccountRouter();
