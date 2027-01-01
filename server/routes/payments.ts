import crypto from 'crypto';
import express, { Router, type Request, type Response } from 'express';
import { getSupabaseAdmin } from '../lib/supabaseAdmin';
import { requireAuth, isPrimaryAdminEmail, type AuthenticatedRequest } from '../middleware/auth';
import { rewardReferralIfEligible } from '../services/referralReward';
import { formatFixedUsd, getFundingPackSavings } from '../../lib/currency';
import { getPricingConfig, type PricingConfig } from '../services/platformSettings';
import { checkRateLimit } from '../services/abuseGuard';
import { logger } from '../lib/logger';
import { isPaymentOrderSandbox } from '../../lib/ledgerClassification';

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
      '$5.00 welcome balance on signup',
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

export function getDodoEnvironment(): 'live' | 'test' | null {
  const raw = String(process.env.DODO_ENVIRONMENT || '')
    .trim()
    .replace(/^['"]+|['"]+$/g, '')
    .trim()
    .toLowerCase();
  if (raw === 'live') return 'live';
  if (raw === 'test') return 'test';
  return null;
}

function getDodoBaseUrl(): string | null {
  const env = getDodoEnvironment();
  if (env === 'live') return 'https://live.dodopayments.com';
  if (env === 'test') return 'https://test.dodopayments.com';
  return null;
}

export function isDodoConfigured(pricingConfig?: Pick<PricingConfig, 'dodo_credits_product_id'>): boolean {
  const hasKey = Boolean((process.env.DODO_API_KEY || '').trim());
  const hasSecret = Boolean((process.env.DODO_WEBHOOK_SECRET || '').trim());
  const hasEnv = getDodoEnvironment() !== null;
  const hasProduct = Boolean(
    pricingConfig?.dodo_credits_product_id?.trim() ||
      (process.env.DODO_CREDITS_PRODUCT_ID || '').trim()
  );
  return hasKey && hasSecret && hasEnv && hasProduct;
}

export function resolveSafeAppOrigin(req: Request): string | null {
  const configured = (process.env.APP_URL || process.env.VITE_APP_URL || '').trim();
  if (configured) {
    try {
      const parsed = new URL(configured);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.origin;
      }
    } catch {
      return null;
    }
  }
  // Allow request origin only outside live production mode
  if (getDodoEnvironment() !== 'live') {
    const host = req.get('host');
    if (host) {
      return `${req.protocol}://${host}`;
    }
  }
  return null;
}

export function getSmallestUnitAmount(amount: number): number {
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
      .select('id, amount, balance_after, tx_type, reference_id, description, created_at')
      .eq('user_id', req.appUser.id)
      .order('created_at', { ascending: false })
      .limit(40),
    supabaseAdmin
      .from('payment_orders')
      .select(
        'id, dodo_payment_id, order_type, package_slug, amount_paid, currency, credits_granted, refunded_amount_minor, tax_amount_minor, status, metadata, created_at'
      )
      .eq('user_id', req.appUser.id)
      .order('created_at', { ascending: false })
      .limit(20),
    supabaseAdmin
      .from('referrals')
      .select('id, status, reward_credits, created_at, rewarded_at')
      .eq('referrer_id', req.appUser.id)
      .order('created_at', { ascending: false }),
  ]);

  const sandboxOrderRefs = new Set<string>();
  const annotatedOrders = (orders || []).map((po) => {
    const row = po as Record<string, unknown>;
    const isSandbox = isPaymentOrderSandbox(
      row.metadata as Record<string, unknown> | null | undefined
    );
    if (isSandbox && typeof row.dodo_payment_id === 'string' && row.dodo_payment_id) {
      sandboxOrderRefs.add(row.dodo_payment_id);
    }
    return {
      ...row,
      is_sandbox: isSandbox,
    };
  });

  const annotatedTransactions = (transactions || []).map((tx) => {
    const row = tx as Record<string, unknown>;
    const refId = typeof row.reference_id === 'string' ? row.reference_id : '';
    const desc = typeof row.description === 'string' ? row.description : '';
    const isSandbox =
      (refId && sandboxOrderRefs.has(refId)) ||
      (refId.startsWith('sandbox_cleanup:')) ||
      Array.from(sandboxOrderRefs).some((r) => desc.includes(r));
    return {
      ...row,
      is_sandbox: isSandbox,
    };
  });

  const enrichedPacks = pricingConfig.credit_packs
    .filter((p) => p.is_active !== false)
    .map((pack) => {
      const usdPrice = Number(pack.prices?.USD ?? 0);
      const savings = getFundingPackSavings(pack.credits, usdPrice);
      return {
        slug: pack.slug,
        name: pack.name,
        subtitle: pack.subtitle,
        credits: pack.credits,
        highlight: pack.highlight,
        prices: pack.prices,
        is_active: pack.is_active,
        balanceValueUsd: savings.balanceValueUsd,
        savingsUsd: savings.savingsUsd,
        bonusLabel: savings.savingsLabel,
      };
    });

  const dodoReady = isDodoConfigured(pricingConfig);
  const dodoEnv = getDodoEnvironment();
  const isEffectiveAdmin =
    Boolean(req.appUser.is_admin) || isPrimaryAdminEmail(req.appUser.email);
  const sandboxAdminAllowed =
    !pricingConfig.dodo_enabled && dodoEnv === 'test' && isEffectiveAdmin;
  const canCheckout = dodoReady && (pricingConfig.dodo_enabled || sandboxAdminAllowed);

  res.setHeader('Cache-Control', 'no-store');
  res.json({
    creditPacks: enrichedPacks,
    tiers: pricingConfig.subscriptions_enabled ? pricingConfig.membership_tiers : [],
    subscriptionsEnabled: pricingConfig.subscriptions_enabled,
    dodoEnabled: pricingConfig.dodo_enabled || sandboxAdminAllowed,
    globalDodoEnabled: pricingConfig.dodo_enabled,
    sandboxAdminOverride: sandboxAdminAllowed,
    canCheckout,
    dodoReady,
    viewerIsAdmin: isEffectiveAdmin,
    minTopupUsd: pricingConfig.min_topup_usd,
    signupWelcomeCredits: pricingConfig.signup_welcome_credits,
    referralRewardCredits: pricingConfig.referral_reward_credits,
    dodoConfigured: canCheckout,
    dodoEnvironment: dodoEnv,
    checkoutCurrency: 'USD',
    transactions: annotatedTransactions,
    orders: annotatedOrders,
    referrals: referrals || [],
  });
});

// 1b. Poll payment order status for return-page confirmation
router.get('/orders/:ref/status', requireAuth, async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin || !req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const ref = String(req.params.ref || '').trim();
  if (!ref) {
    res.status(400).json({ error: 'Missing order reference.' });
    return;
  }

  const { data: order } = await supabaseAdmin
    .from('payment_orders')
    .select('id, dodo_payment_id, status, amount_paid, currency, credits_granted, package_slug, created_at')
    .eq('user_id', req.appUser.id)
    .eq('dodo_payment_id', ref)
    .maybeSingle();

  if (!order) {
    res.status(404).json({ error: 'Payment order not found.' });
    return;
  }

  const { data: userRow } = await supabaseAdmin
    .from('users')
    .select('credits_balance')
    .eq('id', req.appUser.id)
    .maybeSingle();

  res.setHeader('Cache-Control', 'no-store');
  res.json({
    order,
    creditsBalance: Number(userRow?.credits_balance ?? req.appUser.credits_balance ?? 0),
  });
});

// 2. Initiate Dodo Payments Checkout Session (Single PWYW product + server-authoritative amount)
router.post('/checkout', requireAuth, async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin || !req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  // Rate limit checkout session creation per user (prevent spam/abuse)
  if (!req.appUser.is_admin) {
    const rate = checkRateLimit(`payments_checkout:${req.appUser.id}`, 12, 10 * 60 * 1000);
    if (!rate.allowed) {
      res.status(429).json({
        error: 'Too many checkout attempts. Please wait a few minutes and try again.',
        code: 'RATE_LIMITED',
      });
      return;
    }
  }

  const pricingConfig = await getPricingConfig();
  const isEffectiveAdmin =
    Boolean(req.appUser.is_admin) || isPrimaryAdminEmail(req.appUser.email);
  const sandboxAdminAllowed =
    !pricingConfig.dodo_enabled &&
    getDodoEnvironment() === 'test' &&
    isEffectiveAdmin;
  if (!pricingConfig.dodo_enabled && !sandboxAdminAllowed) {
    res.status(503).json({
      error: 'Payments are temporarily paused by administrator settings.',
      code: 'PAYMENTS_DISABLED',
    });
    return;
  }

  const dodoKey = (process.env.DODO_API_KEY || '').trim();
  const dodoBaseUrl = getDodoBaseUrl();
  if (!dodoKey || !dodoBaseUrl) {
    res.status(503).json({
      error: 'Dodo Payments is not fully configured (requires DODO_API_KEY and DODO_ENVIRONMENT=test|live).',
      code: 'DODO_NOT_CONFIGURED',
    });
    return;
  }

  const { orderType, slug, currency } = req.body || {};

  // Gate subscriptions behind Admin flag (credit-only launch)
  if (orderType === 'subscription' && !pricingConfig.subscriptions_enabled) {
    res.status(403).json({
      error: 'Subscriptions are currently unavailable. CosmicCouncil operates on a credit-based wallet model.',
      code: 'SUBSCRIPTIONS_DISABLED',
    });
    return;
  }

  // Prefer USD so checkout matches the canonical 1,000 units = $1.00 USD wallet 1:1
  const selectedCurrency: SupportedCurrency =
    orderType === 'subscription'
      ? ['INR', 'USD', 'AED', 'EUR'].includes(currency)
        ? currency
        : req.appUser.currency_pref || 'USD'
      : 'USD';

  let itemName = '';
  let priceMajor = 0;
  let creditsToGrant = 0;
  let targetTier: 'personal' | 'pro' | 'guru' | null = null;
  let normalizedType: 'credit_pack' | 'subscription' = 'credit_pack';
  let packProductOverride: string | undefined;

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
    packProductOverride = tier.dodo_product_id?.trim() || undefined;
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
    packProductOverride = pack.dodo_product_id?.trim() || undefined;
  }

  const effectiveMinUsd = Math.max(2, Number(pricingConfig.min_topup_usd) || 5);
  if (
    !Number.isFinite(priceMajor) ||
    priceMajor <= 0 ||
    (normalizedType === 'credit_pack' && priceMajor < effectiveMinUsd) ||
    !Number.isFinite(creditsToGrant) ||
    creditsToGrant <= 0
  ) {
    res.status(400).json({
      error:
        normalizedType === 'credit_pack' && priceMajor > 0 && priceMajor < effectiveMinUsd
          ? `Minimum wallet top-up is $${effectiveMinUsd.toFixed(2)}.`
          : 'Selected wallet funding option is not configured for checkout.',
      code: 'INVALID_TOPUP_AMOUNT',
    });
    return;
  }

  const safeOrigin = resolveSafeAppOrigin(req);
  if (!safeOrigin) {
    res.status(503).json({
      error: 'APP_URL must be configured for secure payment return redirects in live mode.',
      code: 'APP_URL_NOT_CONFIGURED',
    });
    return;
  }
  const returnUrl = `${safeOrigin}/app/billing?payment=returned`;

  // Single PWYW product ID preferred for all credit packs (Admin Pricing or DODO_CREDITS_PRODUCT_ID).
  // Per-pack/tier overrides remain supported strictly for backward compatibility / subscriptions.
  const singlePwywProductId =
    normalizedType === 'credit_pack'
      ? (pricingConfig.dodo_credits_product_id || process.env.DODO_CREDITS_PRODUCT_ID || '').trim()
      : '';
  const dodoProductEnvKey = `DODO_PRODUCT_${String(slug).toUpperCase()}`;
  const configuredProductId =
    singlePwywProductId || packProductOverride || (process.env[dodoProductEnvKey] || '').trim();

  if (!configuredProductId) {
    res.status(503).json({
      error: `Checkout is not configured. Set DODO_CREDITS_PRODUCT_ID (single PWYW product) in environment variables or Admin Pricing.`,
      code: 'DODO_PRODUCT_NOT_CONFIGURED',
    });
    return;
  }

  const amountMinor = getSmallestUnitAmount(priceMajor);
  const usingSinglePwyw = Boolean(singlePwywProductId && normalizedType === 'credit_pack');

  try {
    const cartItem: Record<string, unknown> = {
      product_id: configuredProductId,
      quantity: 1,
    };
    if (usingSinglePwyw) {
      // Dodo PWYW dynamic amount in minor currency units (cents); locked when session is created
      cartItem.amount = amountMinor;
    }

    const payload: Record<string, unknown> = {
      customer: {
        email: req.appUser.email,
        name: req.appUser.full_name || req.appUser.email,
      },
      billing_currency: selectedCurrency,
      return_url: returnUrl,
      product_cart: [cartItem],
      ...(normalizedType === 'credit_pack'
        ? {
            // Keep Adaptive / non-USD currency switching disabled for CosmicCouncil
            // without affecting other products under the same Dodo account.
            feature_flags: {
              allow_currency_selection: false,
            },
          }
        : {}),
      metadata: {
        user_id: req.appUser.id,
        order_type: normalizedType,
        package_slug: String(slug),
        credits_to_grant: String(creditsToGrant),
        target_tier: targetTier || '',
        currency: selectedCurrency,
        amount_major: String(priceMajor),
        amount_minor: String(amountMinor),
      },
    };

    const dodoRes = await fetch(`${dodoBaseUrl}/checkouts`, {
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

    const bonusCredits = Math.max(0, creditsToGrant - Math.round(priceMajor * 1000));
    const { error: orderInsertErr } = await supabaseAdmin.from('payment_orders').insert({
      user_id: req.appUser.id,
      provider: 'dodo',
      dodo_payment_id: dodoRefId,
      provider_session_id: dodoData.session_id || null,
      order_type: normalizedType,
      package_slug: String(slug),
      amount_paid: priceMajor,
      base_amount_minor: amountMinor,
      bonus_credits: bonusCredits,
      currency: selectedCurrency,
      credits_granted: creditsToGrant,
      status: 'pending',
      metadata: {
        target_tier: targetTier,
        item_name: itemName,
        session_id: dodoData.session_id || null,
        dodo_product_id: configuredProductId,
        pwyw: usingSinglePwyw,
        environment: getDodoEnvironment(),
        tax_inclusive: true,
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
      sessionId: dodoData.session_id || null,
    });
  } catch (err) {
    logger.error('[payments] checkout session creation failed', { error: err });
    res.status(502).json({
      error: 'Unable to start payment session. Please try again.',
    });
  }
});

const PAYMENT_ORDER_WEBHOOK_COLUMNS =
  'id, user_id, dodo_payment_id, provider_session_id, order_type, package_slug, amount_paid, currency, credits_granted, refunded_amount_minor, status, metadata';

export interface ReconcilablePaymentOrder {
  id: string;
  user_id: string;
  dodo_payment_id: string;
  provider_session_id?: string | null;
  order_type: 'credit_pack' | 'subscription';
  package_slug: string | null;
  amount_paid: number | string;
  currency: string;
  credits_granted: number;
  refunded_amount_minor?: number | null;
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
  taxAmountMinor?: number;
  settlementAmountMinor?: number | null;
  settlementCurrency?: string | null;
}

/**
 * Pure reconciliation guard: verifies webhook event claims strictly against the
 * authoritative server-created payment_orders row before any wallet mutation.
 * Supports tax-inclusive pricing (default true: validates gross total_amount >= order price)
 * and fails closed when amount, currency, tax sanity, or environment checks fail.
 */
export function evaluateDodoWebhookReconciliation(params: {
  order: ReconcilablePaymentOrder | null;
  webhookUserId?: string;
  webhookOrderType?: string;
  webhookCurrency?: string;
  webhookTotalAmountMinor?: number | null;
  webhookTaxAmountMinor?: number | null;
  webhookSettlementAmountMinor?: number | null;
  webhookSettlementCurrency?: string | null;
  webhookStatus?: string | null;
  taxInclusive?: boolean;
  activeEnvironment?: 'test' | 'live' | null;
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

  const orderMetaEnv =
    typeof order.metadata?.environment === 'string'
      ? order.metadata.environment.trim().toLowerCase()
      : null;
  if (
    params.activeEnvironment &&
    orderMetaEnv &&
    orderMetaEnv !== params.activeEnvironment
  ) {
    return {
      action: 'reject',
      httpStatus: 409,
      reason: 'environment_mismatch',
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
  const receivedCurrency = String(params.webhookCurrency || '').trim().toUpperCase();
  const settlementCurrency = String(params.webhookSettlementCurrency || '').trim().toUpperCase();
  const expectedAmountMajor = Number(order.amount_paid);

  if (!expectedCurrency || !Number.isFinite(expectedAmountMajor) || expectedAmountMajor <= 0) {
    return { action: 'reject', httpStatus: 409, reason: 'invalid_expected_amount' };
  }

  const expectedMinor = getSmallestUnitAmount(expectedAmountMajor);
  const hasRawTax =
    typeof params.webhookTaxAmountMinor === 'number' &&
    Number.isFinite(params.webhookTaxAmountMinor);
  if (hasRawTax && params.webhookTaxAmountMinor! < 0) {
    return { action: 'reject', httpStatus: 409, reason: 'invalid_tax_amount' };
  }
  const taxMinor = hasRawTax ? Math.round(params.webhookTaxAmountMinor!) : 0;

  // Fail closed when both total_amount and settlement_amount are missing
  const hasTotalAmount =
    typeof params.webhookTotalAmountMinor === 'number' &&
    Number.isFinite(params.webhookTotalAmountMinor);
  const hasSettlementAmount =
    typeof params.webhookSettlementAmountMinor === 'number' &&
    Number.isFinite(params.webhookSettlementAmountMinor);

  if (!hasTotalAmount && !hasSettlementAmount) {
    return { action: 'reject', httpStatus: 409, reason: 'missing_payment_amount' };
  }

  const taxInclusive = params.taxInclusive !== false;

  if (receivedCurrency && receivedCurrency === expectedCurrency && hasTotalAmount) {
    const grossMinor = Math.round(params.webhookTotalAmountMinor!);
    if (taxMinor > grossMinor) {
      return { action: 'reject', httpStatus: 409, reason: 'invalid_tax_amount' };
    }
    // Tax-inclusive (default): customer pays displayed gross amount with tax embedded.
    // Tax-exclusive (opt-in): compare pre-tax base (gross - tax) against expectedMinor.
    const comparableMinor = taxInclusive ? grossMinor : grossMinor - taxMinor;
    if (comparableMinor < expectedMinor) {
      return { action: 'reject', httpStatus: 409, reason: 'amount_underpaid' };
    }
  } else if (settlementCurrency && settlementCurrency === expectedCurrency && hasSettlementAmount) {
    // Adaptive Currency checkout: buyer paid in local FX; validate settlement amount directly
    // in the order's settlement currency (never subtract buyer-currency tax from USD settlement).
    const settlementMinor = Math.round(params.webhookSettlementAmountMinor!);
    if (settlementMinor < expectedMinor) {
      return { action: 'reject', httpStatus: 409, reason: 'settlement_amount_underpaid' };
    }
  } else {
    return { action: 'reject', httpStatus: 409, reason: 'currency_mismatch' };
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
    taxAmountMinor: taxMinor,
    settlementAmountMinor: hasSettlementAmount ? Math.round(params.webhookSettlementAmountMinor!) : null,
    settlementCurrency: settlementCurrency || null,
  };
}

export const WEBHOOK_TIMESTAMP_TOLERANCE_SECONDS = 300; // ±5 min replay window

// Verify Standard Webhooks / Dodo Payments HMAC-SHA256 signature + ±300s timestamp replay window
export function verifyDodoWebhookSignature(
  rawBody: Buffer,
  headers: Request['headers'],
  secret: string,
  nowUnixSeconds: number = Math.floor(Date.now() / 1000)
): boolean {
  const sigHeader = String(headers['webhook-signature'] || '');
  const msgId = String(headers['webhook-id'] || '');
  const msgTimestamp = String(headers['webhook-timestamp'] || '');

  if (!sigHeader || !msgId || !msgTimestamp) {
    return false;
  }

  const tsNum = Number(msgTimestamp);
  if (!Number.isFinite(tsNum) || Math.abs(nowUnixSeconds - tsNum) > WEBHOOK_TIMESTAMP_TOLERANCE_SECONDS) {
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

// 3. Dodo Payments Webhook Handler (Single route: /api/payments/webhook; raw body required)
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
    res.status(401).json({ error: 'Invalid or expired webhook signature' });
    return;
  }

  const webhookEventId = String(req.headers['webhook-id'] || '').trim() || null;

  let event: {
    type?: string;
    data?: {
      payment_id?: string;
      refund_id?: string;
      dispute_id?: string;
      subscription_id?: string;
      checkout_session_id?: string;
      status?: string;
      amount?: number;
      total_amount?: number;
      tax?: number;
      settlement_amount?: number;
      settlement_currency?: string;
      currency?: string;
      error_message?: string;
      reason?: string;
      metadata?: Record<string, string>;
    };
  };

  try {
    event = JSON.parse(rawBuffer.toString('utf8'));
  } catch {
    res.status(400).json({ error: 'Malformed JSON webhook body' });
    return;
  }

  const eventType = String(event.type || '').trim();
  const data = event.data || {};
  const meta = data.metadata || {};

  const SUPPORTED_EVENTS = new Set([
    'payment.succeeded',
    'payment.failed',
    'refund.succeeded',
    'refund.failed',
    'dispute.opened',
    'dispute.won',
    'dispute.lost',
    'dispute.expired',
    'dispute.cancelled',
    'subscription.active',
    'subscription.renewed',
  ]);

  if (!SUPPORTED_EVENTS.has(eventType)) {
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
        const { data: byCol } = await supabaseAdmin
          .from('payment_orders')
          .select(PAYMENT_ORDER_WEBHOOK_COLUMNS)
          .eq('provider_session_id', checkoutSessionId)
          .maybeSingle();
        if (byCol) return byCol as unknown as ReconcilablePaymentOrder;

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

    // Handle non-success lifecycle events atomically via reverse_payment_order_atomic
    if (
      eventType === 'payment.failed' ||
      eventType === 'refund.succeeded' ||
      eventType === 'refund.failed' ||
      eventType.startsWith('dispute.')
    ) {
      if (!existingOrder) {
        res.status(409).json({
          received: true,
          error: 'Payment order not found for lifecycle event.',
          code: 'unmatched_payment_order',
        });
        return;
      }

      // Defense-in-depth: block cross-environment lifecycle events (test vs live)
      const activeEnv = getDodoEnvironment();
      const orderMetaEnv =
        typeof existingOrder.metadata?.environment === 'string'
          ? existingOrder.metadata.environment.trim().toLowerCase()
          : null;
      if (activeEnv && orderMetaEnv && orderMetaEnv !== activeEnv) {
        res.status(409).json({
          received: true,
          error: 'Payment order environment does not match active gateway mode.',
          code: 'environment_mismatch',
        });
        return;
      }

      let newStatus = existingOrder.status;
      let clawbackCredits = 0;
      let refundAmountMinor = 0;
      let disputeStatus: string | null = null;
      let failureReason: string | null = null;
      let description = `Dodo event ${eventType}`;

      if (eventType === 'payment.failed') {
        if (existingOrder.status !== 'pending') {
          res.json({ received: true, idempotent: true });
          return;
        }
        newStatus = 'failed';
        failureReason = String(data.error_message || data.reason || 'payment_failed').slice(0, 240);
      } else if (eventType === 'refund.succeeded') {
        const expectedMinor = Math.max(1, getSmallestUnitAmount(Number(existingOrder.amount_paid)));
        const prevRefundedMinor = Math.max(0, Math.round(Number(existingOrder.refunded_amount_minor || 0)));
        const totalCredits = Math.max(0, Math.round(Number(existingOrder.credits_granted || 0)));
        const prevClawedCredits = Math.min(
          totalCredits,
          Math.round((totalCredits * prevRefundedMinor) / expectedMinor)
        );
        const remainingMinor = Math.max(0, expectedMinor - prevRefundedMinor);
        const thisRefundMinor =
          typeof data.amount === 'number' && Number.isFinite(data.amount) && data.amount > 0
            ? Math.round(data.amount)
            : remainingMinor;
        const cumulativeRefundMinor = Math.min(expectedMinor, prevRefundedMinor + thisRefundMinor);
        const isPartial = cumulativeRefundMinor < expectedMinor;
        refundAmountMinor = cumulativeRefundMinor;
        newStatus = isPartial ? 'partially_refunded' : 'refunded';
        const remainingCredits = Math.max(0, totalCredits - prevClawedCredits);
        clawbackCredits = isPartial
          ? Math.min(remainingCredits, Math.round((totalCredits * thisRefundMinor) / expectedMinor))
          : remainingCredits;
        description = isPartial
          ? `Partial payment refund (${data.refund_id || primaryRef})`
          : `Full payment refund (${data.refund_id || primaryRef})`;
      } else if (eventType === 'refund.failed') {
        // Keep order status unchanged; record event idempotently
        res.json({ received: true, recorded: true, eventType });
        return;
      } else if (eventType === 'dispute.opened') {
        newStatus = 'disputed';
        disputeStatus = 'opened';
      } else if (eventType === 'dispute.won' || eventType === 'dispute.cancelled') {
        newStatus = 'succeeded';
        disputeStatus = eventType === 'dispute.won' ? 'won' : 'cancelled';
      } else if (eventType === 'dispute.lost' || eventType === 'dispute.expired') {
        newStatus = 'refunded';
        disputeStatus = eventType === 'dispute.lost' ? 'lost' : 'expired';
        const expectedMinor = Math.max(1, getSmallestUnitAmount(Number(existingOrder.amount_paid)));
        const prevRefundedMinor = Math.max(0, Math.round(Number(existingOrder.refunded_amount_minor || 0)));
        const totalCredits = Math.max(0, Math.round(Number(existingOrder.credits_granted || 0)));
        const prevClawedCredits = Math.min(
          totalCredits,
          Math.round((totalCredits * prevRefundedMinor) / expectedMinor)
        );
        clawbackCredits = Math.max(0, totalCredits - prevClawedCredits);
        refundAmountMinor = expectedMinor;
        description = `Dispute reversal (${data.dispute_id || primaryRef})`;
      }

      const revRef = data.refund_id || data.dispute_id || `${primaryRef}:${eventType}`;
      const { data: revRes, error: revErr } = await supabaseAdmin.rpc('reverse_payment_order_atomic', {
        p_order_id: existingOrder.id,
        p_event_type: eventType,
        p_new_status: newStatus,
        p_refund_amount_minor: refundAmountMinor,
        p_clawback_credits: clawbackCredits,
        p_reference_id: revRef,
        p_description: description,
        p_event_id: webhookEventId,
        p_provider: 'dodo',
        p_dispute_status: disputeStatus,
        p_failure_reason: failureReason,
      });

      if (revErr) {
        res.status(503).json({
          error: 'Payment reversal RPC unavailable or failed.',
          code: 'REVERSAL_RPC_FAILED',
        });
        return;
      }

      res.json({ received: true, processed: true, eventType, result: revRes });
      return;
    }

    // Success events (payment.succeeded / subscription.active / subscription.renewed)
    const reconciliation = evaluateDodoWebhookReconciliation({
      order: existingOrder,
      webhookUserId: typeof meta.user_id === 'string' ? meta.user_id.trim() : undefined,
      webhookOrderType: typeof meta.order_type === 'string' ? meta.order_type.trim() : undefined,
      webhookCurrency: typeof data.currency === 'string' ? data.currency : meta.currency,
      webhookTotalAmountMinor:
        typeof data.total_amount === 'number' ? data.total_amount : null,
      webhookTaxAmountMinor:
        typeof data.tax === 'number' ? data.tax : null,
      webhookSettlementAmountMinor:
        typeof data.settlement_amount === 'number' ? data.settlement_amount : null,
      webhookSettlementCurrency:
        typeof data.settlement_currency === 'string' ? data.settlement_currency : null,
      webhookStatus: data.status || null,
      taxInclusive: true,
      activeEnvironment: getDodoEnvironment(),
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
    const txType = orderType === 'subscription' ? 'subscription_grant' : 'purchase';

    // Single-transaction atomic settlement + wallet grant + webhook deduplication
    const { data: settleRes, error: settleErr } = await supabaseAdmin.rpc('settle_payment_order_atomic', {
      p_order_id: existingOrder.id,
      p_provider_payment_id: grantReferenceId,
      p_tx_type: txType,
      p_description:
        orderType === 'subscription'
          ? `Membership (${packageSlug})`
          : `Wallet Balance Top-Up (${formatFixedUsd(creditsToGrant)})`,
      p_event_id: webhookEventId,
      p_provider: 'dodo',
      p_tax_amount_minor: reconciliation.taxAmountMinor || 0,
      p_settlement_amount_minor: reconciliation.settlementAmountMinor ?? null,
      p_settlement_currency: reconciliation.settlementCurrency ?? null,
      p_target_tier: targetTier,
    });

    if (settleErr) {
      res.status(503).json({
        error: 'Atomic payment settlement RPC unavailable. Apply migration 061 before enabling live payments.',
        code: 'SETTLEMENT_RPC_FAILED',
      });
      return;
    }

    const settlePayload = (settleRes || {}) as { ok?: boolean; idempotent?: boolean; error?: string };
    if (settlePayload.ok === false) {
      res.status(409).json({
        received: true,
        error: 'Payment settlement rejected.',
        code: settlePayload.error || 'settlement_rejected',
      });
      return;
    }

    if (settlePayload.idempotent) {
      res.json({ received: true, idempotent: true });
      return;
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
    logger.error('[payments] webhook processing failed', { error: err });
    res.status(500).json({
      error: 'Webhook processing failed',
    });
  }
};

export const dodoWebhookMiddleware = [
  express.raw({ type: 'application/json' }),
  dodoWebhookHandler,
];

export default router;
