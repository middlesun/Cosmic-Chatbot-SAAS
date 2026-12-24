import crypto from 'crypto';
import express, { Router, type Request, type Response } from 'express';
import { getSupabaseAdmin } from '../lib/supabaseAdmin';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth';
import { rewardReferralIfEligible } from '../services/referralReward';
import { formatFixedUsd, getFundingPackSavings } from '../../lib/currency';
import { getPricingConfig } from '../services/platformSettings';

const router = Router();

export type SupportedCurrency = 'INR' | 'USD' | 'AED' | 'EUR';

export interface CreditPackItem {
  slug: string;
  name: string;
  subtitle: string;
  credits: number;
  highlight?: string;
  prices: Record<SupportedCurrency, number>;
}

export interface MembershipTierItem {
  slug: 'personal' | 'pro' | 'guru';
  name: string;
  profileLimit: number;
  activationCostCredits: number;
  includedMonthlyCredits: number;
  prices: Record<SupportedCurrency, number>;
  features: string[];
}

export const CREDIT_PACKS: CreditPackItem[] = [
  {
    slug: 'wallet_10',
    name: 'Wallet Top-Up',
    subtitle: 'Receive $10.00 balance across consultations, packages, and follow-up chat.',
    credits: 10000,
    prices: { USD: 10, INR: 10, AED: 10, EUR: 10 },
  },
  {
    slug: 'wallet_20',
    name: 'Wallet Top-Up',
    subtitle: 'Receive $20.00 balance for ongoing guidance and deeper explorations.',
    credits: 20000,
    prices: { USD: 20, INR: 20, AED: 20, EUR: 20 },
  },
  {
    slug: 'wallet_50',
    name: 'Wallet Top-Up',
    subtitle: 'Receive $50.00 full wallet value while paying $45.00.',
    credits: 50000,
    highlight: 'Save $5',
    prices: { USD: 45, INR: 45, AED: 45, EUR: 45 },
  },
  {
    slug: 'wallet_100',
    name: 'Wallet Top-Up',
    subtitle: 'Receive $100.00 full wallet value while paying $85.00.',
    credits: 100000,
    highlight: 'Save $15',
    prices: { USD: 85, INR: 85, AED: 85, EUR: 85 },
  },
  {
    slug: 'wallet_150',
    name: 'Wallet Top-Up',
    subtitle: 'Receive $150.00 full wallet value while paying $125.00.',
    credits: 150000,
    highlight: 'Save $25',
    prices: { USD: 125, INR: 125, AED: 125, EUR: 125 },
  },
  {
    slug: 'wallet_200',
    name: 'Wallet Top-Up',
    subtitle: 'Receive $200.00 full wallet value while paying $150.00.',
    credits: 200000,
    highlight: 'Save $50',
    prices: { USD: 150, INR: 150, AED: 150, EUR: 150 },
  },
];

export const MEMBERSHIP_TIERS: MembershipTierItem[] = [
  {
    slug: 'personal',
    name: 'Personal Plan',
    profileLimit: 20,
    activationCostCredits: 5000,
    includedMonthlyCredits: 0,
    prices: { INR: 0, USD: 0, AED: 0, EUR: 0 },
    features: [
      'Up to 20 saved birth charts (free)',
      '$0.50 welcome balance on signup',
      '$5.00 one-time activation per chart',
      'Full Chart Intelligence unlocked per activated chart',
    ],
  },
  {
    slug: 'pro',
    name: 'Professional Plan',
    profileLimit: 20,
    activationCostCredits: 5000,
    includedMonthlyCredits: 25000,
    prices: { INR: 1599, USD: 19, AED: 70, EUR: 18 },
    features: [
      'Up to 20 saved birth charts (free)',
      '$25.00 monthly wallet value included',
      '$5.00 one-time activation per chart',
      'Paid consultations & reports billed from wallet',
    ],
  },
  {
    slug: 'guru',
    name: 'Guru Plan',
    profileLimit: 20,
    activationCostCredits: 5000,
    includedMonthlyCredits: 80000,
    prices: { INR: 6999, USD: 79, AED: 290, EUR: 74 },
    features: [
      'Up to 20 saved birth charts (free)',
      '$80.00 monthly wallet value included',
      '$5.00 one-time activation per chart',
      'Built for practicing astrologers & family archives',
    ],
  },
];

function getDodoBaseUrl(): string {
  return process.env.DODO_ENVIRONMENT === 'live'
    ? 'https://live.dodopayments.com'
    : 'https://test.dodopayments.com';
}

export function isDodoConfigured(): boolean {
  return Boolean(process.env.DODO_API_KEY);
}

function getSmallestUnitAmount(amount: number): number {
  // Dodo Payments expects minor currency units (paise/cents/fils)
  return Math.round(amount * 100);
}

// 1. Catalog + User Ledger + Payment Orders + Referral Summary
router.get('/catalog', requireAuth, async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin || !req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const [pricingConfig, { data: transactions }, { data: orders }, { data: referrals }] = await Promise.all([
    getPricingConfig(),
    supabaseAdmin
      .from('credit_transactions')
      .select('id, amount, balance_after, tx_type, description, created_at')
      .eq('user_id', req.appUser.id)
      .order('created_at', { ascending: false })
      .limit(40),
    supabaseAdmin
      .from('payment_orders')
      .select('id, dodo_payment_id, order_type, package_slug, amount_paid, currency, credits_granted, status, created_at')
      .eq('user_id', req.appUser.id)
      .order('created_at', { ascending: false })
      .limit(20),
    supabaseAdmin
      .from('referrals')
      .select('id, status, reward_credits, created_at, rewarded_at')
      .eq('referrer_id', req.appUser.id)
      .order('created_at', { ascending: false }),
  ]);

  const enrichedPacks = pricingConfig.credit_packs
    .filter((p) => p.is_active !== false)
    .map((pack) => {
      const usdPrice = Number(pack.prices?.USD ?? 0);
      const savings = getFundingPackSavings(pack.credits, usdPrice);
      return {
        ...pack,
        balanceValueUsd: savings.balanceValueUsd,
        savingsUsd: savings.savingsUsd,
        bonusLabel: savings.savingsLabel,
      };
    });

  res.json({
    creditPacks: enrichedPacks,
    tiers: pricingConfig.membership_tiers,
    signupWelcomeCredits: pricingConfig.signup_welcome_credits,
    referralRewardCredits: pricingConfig.referral_reward_credits,
    dodoConfigured: isDodoConfigured(),
    checkoutCurrency: 'USD',
    transactions: transactions || [],
    orders: orders || [],
    referrals: referrals || [],
  });
});

// 2. Initiate Dodo Payments Checkout Session
router.post('/checkout', requireAuth, async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin || !req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const dodoKey = process.env.DODO_API_KEY;
  if (!dodoKey) {
    res.status(503).json({
      error: 'DODO_API_KEY is not configured yet. Add your Dodo Payments key in environment secrets to accept live/test payments.',
      code: 'DODO_NOT_CONFIGURED',
    });
    return;
  }

  const { orderType, slug, currency } = req.body || {};
  // Prefer USD so checkout matches the canonical 1,000 units = $1.00 USD wallet 1:1
  const selectedCurrency: SupportedCurrency =
    orderType === 'subscription'
      ? ['INR', 'USD', 'AED', 'EUR'].includes(currency)
        ? currency
        : req.appUser.currency_pref || 'USD'
      : 'USD';

  const pricingConfig = await getPricingConfig();
  let itemName = '';
  let priceMajor = 0;
  let creditsToGrant = 0;
  let targetTier: 'personal' | 'pro' | 'guru' | null = null;
  let normalizedType: 'credit_pack' | 'subscription' = 'credit_pack';
  let customDodoProductId: string | undefined;

  if (orderType === 'subscription') {
    const tier = pricingConfig.membership_tiers.find((t) => t.slug === slug && t.slug !== 'personal');
    if (!tier) {
      res.status(400).json({ error: 'Invalid membership tier selected.' });
      return;
    }
    normalizedType = 'subscription';
    itemName = `Cosmic Council ${tier.name}`;
    priceMajor = Number(tier.prices[selectedCurrency] ?? 0);
    creditsToGrant = Math.max(0, Math.round(Number(tier.includedMonthlyCredits) || 0));
    targetTier = tier.slug;
    customDodoProductId = tier.dodo_product_id?.trim() || undefined;
  } else {
    const pack = pricingConfig.credit_packs.find((p) => p.slug === slug && p.is_active !== false);
    if (!pack) {
      res.status(400).json({ error: 'Invalid wallet funding option selected.' });
      return;
    }
    normalizedType = 'credit_pack';
    // Strictly server-authoritative amount & granted wallet balance (never trust client amounts/grants)
    creditsToGrant = Math.max(0, Math.round(Number(pack.credits) || 0));
    priceMajor = Number(pack.prices.USD ?? 0);
    itemName = `CosmicCouncil Wallet Balance (${formatFixedUsd(creditsToGrant)})`;
    customDodoProductId = pack.dodo_product_id?.trim() || undefined;
  }

  if (!Number.isFinite(priceMajor) || priceMajor <= 0 || !Number.isFinite(creditsToGrant) || creditsToGrant <= 0) {
    res.status(400).json({ error: 'Selected wallet funding option is not configured for checkout.' });
    return;
  }

  const origin = `${req.protocol}://${req.get('host')}`;
  const returnUrl = `${origin}/app/billing?payment=returned`;

  // Optional mapping to pre-created Dodo Product IDs in Admin Pricing or env.
  // Dodo Payments POST /checkouts requires a valid product_id on every product_cart item.
  const dodoProductEnvKey = `DODO_PRODUCT_${String(slug).toUpperCase()}`;
  const configuredProductId = customDodoProductId || process.env[dodoProductEnvKey]?.trim() || '';

  if (!configuredProductId) {
    res.status(503).json({
      error: `Checkout is not configured for "${slug}". Set a Dodo Product ID in Admin Pricing or configure ${dodoProductEnvKey}.`,
      code: 'DODO_PRODUCT_NOT_CONFIGURED',
    });
    return;
  }

  try {
    const payload: Record<string, unknown> = {
      customer: {
        email: req.appUser.email,
        name: req.appUser.full_name || req.appUser.email,
      },
      billing_currency: selectedCurrency,
      return_url: returnUrl,
      product_cart: [{ product_id: configuredProductId, quantity: 1 }],
      metadata: {
        user_id: req.appUser.id,
        order_type: normalizedType,
        package_slug: slug,
        credits_to_grant: String(creditsToGrant),
        target_tier: targetTier || '',
        currency: selectedCurrency,
        amount_major: String(priceMajor),
      },
    };

    const dodoRes = await fetch(`${getDodoBaseUrl()}/checkouts`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${dodoKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const dodoData = (await dodoRes.json().catch(() => ({}))) as {
      session_id?: string;
      payment_id?: string;
      checkout_url?: string;
      message?: string;
      error?: string;
    };

    if (!dodoRes.ok || !dodoData.checkout_url) {
      throw new Error(
        dodoData.message || dodoData.error || `Dodo checkout creation failed (${dodoRes.status})`
      );
    }

    const dodoRefId = dodoData.payment_id || dodoData.session_id || '';
    if (!dodoRefId) {
      throw new Error('Dodo checkout did not return a payment or session reference.');
    }

    const { error: orderInsertErr } = await supabaseAdmin.from('payment_orders').insert({
      user_id: req.appUser.id,
      dodo_payment_id: dodoRefId,
      order_type: normalizedType,
      package_slug: String(slug),
      amount_paid: priceMajor,
      currency: selectedCurrency,
      credits_granted: creditsToGrant,
      status: 'pending',
      metadata: {
        target_tier: targetTier,
        item_name: itemName,
        session_id: dodoData.session_id || null,
        dodo_product_id: configuredProductId,
      },
    });

    if (orderInsertErr) {
      res.status(500).json({
        error: 'Unable to record pending payment order. Please try again.',
        code: 'PAYMENT_ORDER_RECORD_FAILED',
      });
      return;
    }

    res.json({
      checkoutUrl: dodoData.checkout_url,
      dodoReferenceId: dodoRefId,
    });
  } catch (err) {
    res.status(502).json({
      error: err instanceof Error ? err.message : 'Unable to start payment session',
    });
  }
});

const PAYMENT_ORDER_WEBHOOK_COLUMNS =
  'id, user_id, dodo_payment_id, order_type, package_slug, amount_paid, currency, credits_granted, status, metadata';

export interface ReconcilablePaymentOrder {
  id: string;
  user_id: string;
  dodo_payment_id: string;
  order_type: 'credit_pack' | 'subscription';
  package_slug: string | null;
  amount_paid: number | string;
  currency: string;
  credits_granted: number;
  status: string;
  metadata?: Record<string, unknown> | null;
}

export interface DodoWebhookReconciliationResult {
  action: 'grant' | 'idempotent' | 'reject';
  httpStatus: number;
  reason?: string;
  creditsToGrant?: number;
  amountPaid?: number;
  currency?: string;
  orderType?: 'credit_pack' | 'subscription';
  packageSlug?: string;
  targetTier?: 'personal' | 'pro' | 'guru' | null;
  userId?: string;
}

/**
 * Pure reconciliation guard: verifies webhook event claims strictly against the
 * authoritative server-created payment_orders row before any wallet mutation.
 */
export function evaluateDodoWebhookReconciliation(params: {
  order: ReconcilablePaymentOrder | null;
  webhookUserId?: string;
  webhookOrderType?: string;
  webhookCurrency?: string;
  webhookTotalAmountMinor?: number | null;
  webhookStatus?: string | null;
}): DodoWebhookReconciliationResult {
  const { order } = params;
  if (!order) {
    return {
      action: 'reject',
      httpStatus: 409,
      reason: 'unmatched_payment_order',
    };
  }

  if (order.status === 'succeeded') {
    return { action: 'idempotent', httpStatus: 200 };
  }

  if (order.status !== 'pending') {
    return {
      action: 'reject',
      httpStatus: 409,
      reason: `order_not_pending_${order.status}`,
    };
  }

  const normalizedWebhookStatus = String(params.webhookStatus || '').trim().toLowerCase();
  if (
    normalizedWebhookStatus &&
    ['failed', 'cancelled', 'canceled', 'refunded', 'disputed'].includes(normalizedWebhookStatus)
  ) {
    return {
      action: 'reject',
      httpStatus: 409,
      reason: `webhook_status_${normalizedWebhookStatus}`,
    };
  }

  if (params.webhookUserId && params.webhookUserId !== order.user_id) {
    return { action: 'reject', httpStatus: 409, reason: 'user_mismatch' };
  }

  if (
    params.webhookOrderType &&
    params.webhookOrderType !== order.order_type
  ) {
    return { action: 'reject', httpStatus: 409, reason: 'order_type_mismatch' };
  }

  const expectedCurrency = String(order.currency || '').trim().toUpperCase();
  const receivedCurrency = String(params.webhookCurrency || expectedCurrency).trim().toUpperCase();
  if (!expectedCurrency || receivedCurrency !== expectedCurrency) {
    return { action: 'reject', httpStatus: 409, reason: 'currency_mismatch' };
  }

  const expectedAmountMajor = Number(order.amount_paid);
  if (!Number.isFinite(expectedAmountMajor) || expectedAmountMajor <= 0) {
    return { action: 'reject', httpStatus: 409, reason: 'invalid_expected_amount' };
  }

  if (
    typeof params.webhookTotalAmountMinor === 'number' &&
    Number.isFinite(params.webhookTotalAmountMinor)
  ) {
    const expectedMinor = getSmallestUnitAmount(expectedAmountMajor);
    if (params.webhookTotalAmountMinor < expectedMinor) {
      return { action: 'reject', httpStatus: 409, reason: 'amount_underpaid' };
    }
  }

  const authoritativeCredits = Math.round(Number(order.credits_granted));
  if (!Number.isFinite(authoritativeCredits) || authoritativeCredits <= 0) {
    return { action: 'reject', httpStatus: 409, reason: 'invalid_wallet_entitlement' };
  }

  const orderMeta = (order.metadata || {}) as Record<string, unknown>;
  const rawTargetTier = typeof orderMeta.target_tier === 'string' ? orderMeta.target_tier : null;
  const targetTier: 'personal' | 'pro' | 'guru' | null =
    rawTargetTier === 'pro' || rawTargetTier === 'guru' || rawTargetTier === 'personal'
      ? rawTargetTier
      : null;

  return {
    action: 'grant',
    httpStatus: 200,
    creditsToGrant: authoritativeCredits,
    amountPaid: expectedAmountMajor,
    currency: expectedCurrency,
    orderType: order.order_type,
    packageSlug: order.package_slug || 'wallet_10',
    targetTier,
    userId: order.user_id,
  };
}

// Verify Standard Webhooks / Dodo Payments HMAC-SHA256 signature cleanly
function verifyDodoWebhookSignature(
  rawBody: Buffer,
  headers: Request['headers'],
  secret: string
): boolean {
  const sigHeader = String(headers['webhook-signature'] || '');
  const msgId = String(headers['webhook-id'] || '');
  const msgTimestamp = String(headers['webhook-timestamp'] || '');

  if (!sigHeader || !msgId || !msgTimestamp) {
    return false;
  }

  // Standard Webhooks secret starts with whsec_<base64> or raw string
  const secretKey = secret.startsWith('whsec_')
    ? Buffer.from(secret.slice(6), 'base64')
    : Buffer.from(secret, 'utf8');

  const signedContent = `${msgId}.${msgTimestamp}.${rawBody.toString('utf8')}`;
  const expectedSig = crypto
    .createHmac('sha256', secretKey)
    .update(signedContent)
    .digest('base64');

  const candidates = sigHeader.split(' ').map((part) => {
    const [, val] = part.split(',');
    return val || part;
  });

  return candidates.some((candidate) => {
    try {
      const a = Buffer.from(candidate);
      const b = Buffer.from(expectedSig);
      return a.length === b.length && crypto.timingSafeEqual(a, b);
    } catch {
      return false;
    }
  });
}

// 3. Dodo Payments Webhook Handler (Raw body required for HMAC signature verification)
export const dodoWebhookHandler = async (req: Request, res: Response): Promise<void> => {
    const supabaseAdmin = getSupabaseAdmin();
    if (!supabaseAdmin) {
      res.status(503).json({ error: 'Backend unavailable' });
      return;
    }

    // Fail closed: never process webhooks without a configured verification secret
    const webhookSecret = (process.env.DODO_WEBHOOK_SECRET || '').trim();
    if (!webhookSecret) {
      res.status(503).json({ error: 'Webhook verification secret is not configured.' });
      return;
    }

    const rawBuffer = Buffer.isBuffer(req.body)
      ? req.body
      : Buffer.from(JSON.stringify(req.body || {}));

    const valid = verifyDodoWebhookSignature(rawBuffer, req.headers, webhookSecret);
    if (!valid) {
      res.status(401).json({ error: 'Invalid webhook signature' });
      return;
    }

    let event: {
      type?: string;
      data?: {
        payment_id?: string;
        subscription_id?: string;
        checkout_session_id?: string;
        status?: string;
        total_amount?: number;
        currency?: string;
        metadata?: Record<string, string>;
      };
    };

    try {
      event = JSON.parse(rawBuffer.toString('utf8'));
    } catch {
      res.status(400).json({ error: 'Malformed JSON webhook body' });
      return;
    }

    const eventType = event.type || '';
    const data = event.data || {};
    const meta = data.metadata || {};

    // Process only successful payment or subscription activation events
    if (
      eventType !== 'payment.succeeded' &&
      eventType !== 'subscription.active' &&
      eventType !== 'subscription.renewed'
    ) {
      res.json({ received: true, ignored: eventType });
      return;
    }

    const paymentId = typeof data.payment_id === 'string' ? data.payment_id.trim() : '';
    const checkoutSessionId =
      typeof data.checkout_session_id === 'string' ? data.checkout_session_id.trim() : '';
    const subscriptionId =
      typeof data.subscription_id === 'string' ? data.subscription_id.trim() : '';
    const primaryRef = paymentId || checkoutSessionId || subscriptionId;

    if (!primaryRef) {
      res.status(400).json({ error: 'Missing payment reference' });
      return;
    }

    try {
      // Look up authoritative server-created payment_orders row (by payment_id, then session_id)
      const findOrder = async (): Promise<ReconcilablePaymentOrder | null> => {
        const refCandidates = Array.from(
          new Set([primaryRef, checkoutSessionId, subscriptionId].filter(Boolean))
        );
        for (const ref of refCandidates) {
          const { data: row } = await supabaseAdmin
            .from('payment_orders')
            .select(PAYMENT_ORDER_WEBHOOK_COLUMNS)
            .eq('dodo_payment_id', ref)
            .maybeSingle();
          if (row) return row as unknown as ReconcilablePaymentOrder;
        }
        if (checkoutSessionId) {
          const { data: bySessionMeta } = await supabaseAdmin
            .from('payment_orders')
            .select(PAYMENT_ORDER_WEBHOOK_COLUMNS)
            .eq('metadata->>session_id', checkoutSessionId)
            .maybeSingle();
          if (bySessionMeta) return bySessionMeta as unknown as ReconcilablePaymentOrder;
        }
        return null;
      };

      const existingOrder = await findOrder();
      const reconciliation = evaluateDodoWebhookReconciliation({
        order: existingOrder,
        webhookUserId: typeof meta.user_id === 'string' ? meta.user_id.trim() : undefined,
        webhookOrderType: typeof meta.order_type === 'string' ? meta.order_type.trim() : undefined,
        webhookCurrency: typeof data.currency === 'string' ? data.currency : meta.currency,
        webhookTotalAmountMinor:
          typeof data.total_amount === 'number' ? data.total_amount : null,
        webhookStatus: data.status || null,
      });

      if (reconciliation.action === 'idempotent') {
        res.json({ received: true, idempotent: true });
        return;
      }

      if (reconciliation.action === 'reject' || !existingOrder) {
        res.status(reconciliation.httpStatus).json({
          received: true,
          error: 'Payment order could not be reconciled for wallet grant.',
          code: reconciliation.reason || 'reconciliation_rejected',
        });
        return;
      }

      const userId = reconciliation.userId!;
      const creditsToGrant = reconciliation.creditsToGrant!;
      const amountPaid = reconciliation.amountPaid!;
      const currency = reconciliation.currency!;
      const orderType = reconciliation.orderType!;
      const packageSlug = reconciliation.packageSlug!;
      const targetTier = reconciliation.targetTier;
      const grantReferenceId = paymentId || existingOrder.dodo_payment_id;

      // Atomically transition pending -> succeeded so concurrent webhooks cannot double-grant
      const { data: locked, error: lockErr } = await supabaseAdmin
        .from('payment_orders')
        .update({
          status: 'succeeded',
          ...(paymentId && existingOrder.dodo_payment_id !== paymentId
            ? { dodo_payment_id: paymentId }
            : {}),
        })
        .eq('id', existingOrder.id)
        .eq('status', 'pending')
        .select('id')
        .maybeSingle();

      if (lockErr || !locked) {
        res.json({ received: true, idempotent: true });
        return;
      }

      // Grant wallet balance atomically using strictly server-reconciled credits_granted
      const { error: grantErr } = await supabaseAdmin.rpc('grant_user_credits', {
        p_user_id: userId,
        p_amount: creditsToGrant,
        p_tx_type: orderType === 'subscription' ? 'subscription_grant' : 'purchase',
        p_reference_id: grantReferenceId,
        p_description:
          orderType === 'subscription'
            ? `Membership (${packageSlug})`
            : `Wallet Balance Top-Up (${formatFixedUsd(creditsToGrant)})`,
      });

      if (grantErr) {
        // Revert order to pending so webhook retry can safely complete the grant
        await supabaseAdmin
          .from('payment_orders')
          .update({ status: 'pending' })
          .eq('id', existingOrder.id)
          .eq('status', 'succeeded');
        throw new Error(grantErr.message || 'Failed to grant wallet balance');
      }

      // Upgrade membership tier if subscription checkout
      if (targetTier && ['pro', 'guru'].includes(targetTier)) {
        await supabaseAdmin
          .from('users')
          .update({ tier: targetTier, updated_at: new Date().toISOString() })
          .eq('id', userId);
      }

      // Trigger payment-gated referral reward only if enabled in Admin settings
      await rewardReferralIfEligible(userId);

      // Emit lifecycle event for online top-up (inbox + Resend email receipt, error-isolated)
      const { data: userRow } = await supabaseAdmin
        .from('users')
        .select('email, full_name')
        .eq('id', userId)
        .maybeSingle();

      const { emitLifecycleEvent } = await import('../services/notifications');
      void emitLifecycleEvent({
        eventKey: 'wallet.topup.online',
        userId,
        recipientEmail: userRow?.email || null,
        dedupeKey: `wallet.topup.online:${grantReferenceId}`,
        actionUrl: '/app/billing',
        vars: {
          userName: userRow?.full_name || 'Seeker',
          packageLabel: packageSlug,
          amountFormatted: `$${(creditsToGrant / 1000).toFixed(2)}`,
          creditsAmount: creditsToGrant.toLocaleString(),
          currency,
          amountPaid: Number(amountPaid || 0).toLocaleString(),
          orderId: grantReferenceId,
        },
        metadata: { grantReferenceId, packageSlug, creditsToGrant },
      });

      res.json({ received: true, processed: true });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Webhook processing failed',
      });
    }
  };

export const dodoWebhookMiddleware = [
  express.raw({ type: 'application/json' }),
  dodoWebhookHandler,
];

export default router;
