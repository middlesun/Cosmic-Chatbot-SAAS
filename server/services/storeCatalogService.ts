import { getSupabaseAdmin } from '../lib/supabaseAdmin';
import {
  PORTABLE_MD_EXPORT_VERSION,
  PORTABLE_MD_PACK_PRICE_CREDITS,
  PORTABLE_MD_PACK_PRICE_USD,
  PORTABLE_MD_TEMPORAL_REFRESH_CREDITS,
  PORTABLE_MD_TX_TYPE_NATAL_PACK,
  PORTABLE_MD_TX_TYPE_TEMPORAL,
  buildNatalPackRefId,
  buildRefundRefId,
} from './chartIntelligence/portableExportBuilder';
import {
  getPricingConfig,
  getStoreCatalogConfigCache,
  invalidateStoreCatalogConfigCache,
  readPlatformSettingJson,
  savePlatformSetting,
  setStoreCatalogConfigCache,
  type PricingConfig,
} from './platformSettings';

export type CurrencyCode = 'INR' | 'USD' | 'AED' | 'EUR';

export type StoreCategory = 'reports' | 'downloads' | 'upgrades' | 'credits' | 'plans';

export type StoreActionKind =
  | 'route'
  | 'portable_export'
  | 'billing_pack'
  | 'billing_plan'
  | 'report_catalog';

export interface StoreItemConfig {
  id: string;
  skuRef: string;
  category: StoreCategory;
  title: string;
  shortDescription: string;
  coverImageUrl?: string | null;
  priceLabel?: string | null;
  creditCost?: number | null;
  enabled: boolean;
  featured: boolean;
  sortOrder: number;
  targetRoute: string;
  actionKind: StoreActionKind;
  sourceKey?: string;
  isCustom?: boolean;
}

export interface StoreCatalogConfig {
  version: number;
  updatedAt?: string;
  items: StoreItemConfig[];
}

export interface StoreOwnershipState {
  owned?: boolean;
  status?: string | null;
  orderId?: string | null;
  isCurrentPlan?: boolean;
  profileId?: string | null;
  temporalRefreshCredits?: number;
  lastTemporalDate?: string | null;
}

export interface EnrichedStoreItem extends StoreItemConfig {
  ownership?: StoreOwnershipState;
  /** Live source price metadata for currency formatting on client */
  sourcePrices?: Partial<Record<CurrencyCode, number>>;
  sourceCreditsGranted?: number;
  temporalRefreshCredits?: number;
  reportCatalogId?: string;
}

export interface StoreSourceReportRow {
  id: string;
  slug: string;
  name: string;
  category: string;
  short_description: string | null;
  price_credits: number;
  is_active: boolean;
  sort_order?: number | null;
}

const STORE_CONFIG_VERSION = 1;

const VALID_CATEGORIES = new Set<StoreCategory>([
  'reports',
  'downloads',
  'upgrades',
  'credits',
  'plans',
]);

const VALID_ACTION_KINDS = new Set<StoreActionKind>([
  'route',
  'portable_export',
  'billing_pack',
  'billing_plan',
  'report_catalog',
]);

function formatCurrencyPrice(
  prices: Partial<Record<CurrencyCode, number>> | undefined,
  preferredCurrency: CurrencyCode = 'USD'
): string | null {
  if (!prices) return null;
  const amount =
    typeof prices[preferredCurrency] === 'number'
      ? prices[preferredCurrency]
      : typeof prices.USD === 'number'
      ? prices.USD
      : typeof prices.INR === 'number'
      ? prices.INR
      : null;
  if (amount === null) return null;
  const curr =
    typeof prices[preferredCurrency] === 'number'
      ? preferredCurrency
      : typeof prices.USD === 'number'
      ? 'USD'
      : 'INR';
  if (amount === 0) return 'Free';
  const sym = curr === 'INR' ? '₹' : curr === 'EUR' ? '€' : curr === 'AED' ? 'AED ' : '$';
  return `${sym}${amount.toLocaleString()}`;
}

/**
 * Pure helper: derives live canonical Store items from real Reports, Portable CI Pack,
 * Credit Packs, and Subscription Plans. Merges cleanly with stored Admin overrides so
 * newly created items appear automatically without clobbering existing enable/disable,
 * featured, order, title, description, or coverImageUrl edits.
 */
export function buildInitialAndMergedStoreItems(params: {
  storedItems: StoreItemConfig[] | null | undefined;
  reports: StoreSourceReportRow[];
  pricing: PricingConfig;
  currency?: CurrencyCode;
}): StoreItemConfig[] {
  const currency = params.currency || 'USD';
  const autoItems: StoreItemConfig[] = [];
  let cursor = 10;

  const packCredits = Math.max(
    0,
    Math.round(Number(params.pricing.portable_md_pack_credits ?? PORTABLE_MD_PACK_PRICE_CREDITS))
  );
  const packUsd = packCredits / 1000;
  const formattedPackUsd = `$${packUsd.toFixed(2)}`;

  // 1. Portable AI Chart Pack (existing real product)
  autoItems.push({
    id: `portable_export:${PORTABLE_MD_EXPORT_VERSION}`,
    skuRef: PORTABLE_MD_EXPORT_VERSION,
    category: 'downloads',
    title: 'Portable AI Chart Pack (.md)',
    shortDescription:
      'Download your deterministic Vedic natal chart as a structured Markdown dossier for any AI assistant. Includes optional live timing refreshes.',
    coverImageUrl: null,
    priceLabel: formattedPackUsd,
    creditCost: packCredits,
    enabled: true,
    featured: true,
    sortOrder: cursor,
    targetRoute: '/app/intelligence',
    actionKind: 'portable_export',
    sourceKey: `portable_export:${PORTABLE_MD_EXPORT_VERSION}`,
    isCustom: false,
  });
  cursor += 10;

  // 1b. Upgrades: Life Portrait, Chart Intelligence Dashboard, Additional Chart Activation
  const ciCredits = Math.max(0, Math.round(Number(params.pricing.chart_intelligence_unlock_credits ?? 20000)));
  const activationCredits = Math.max(0, Math.round(Number(params.pricing.chart_activation_credits ?? 5000)));

  autoItems.push({
    id: 'upgrade:life_portrait',
    skuRef: 'life_portrait',
    category: 'upgrades',
    title: 'Life Portrait',
    shortDescription:
      'Deep chapter-by-chapter editorial synthesis across life, relationships, career, wealth, wellbeing, and evolution. First Life chapter complimentary per account.',
    coverImageUrl: null,
    priceLabel: 'From Free',
    creditCost: 0,
    enabled: true,
    featured: true,
    sortOrder: cursor,
    targetRoute: '/app/life-portrait',
    actionKind: 'route',
    sourceKey: 'upgrade:life_portrait',
    isCustom: false,
  });
  cursor += 10;

  if (params.pricing.chart_intelligence_paywall_enabled !== false) {
    autoItems.push({
      id: 'upgrade:chart_intelligence',
      skuRef: 'chart_intelligence',
      category: 'upgrades',
      title: 'Chart Intelligence Dashboard',
      shortDescription:
        'One-time permanent unlock per activated profile covering Foundations, Planets, Houses, Yogas & Doshas, Structure, Divisional, Potential, Domains, Timing, Reliability, and Analytical Tools.',
      coverImageUrl: null,
      priceLabel: ciCredits > 0 ? `$${(ciCredits / 1000).toFixed(2)}` : 'Included',
      creditCost: ciCredits,
      enabled: true,
      featured: true,
      sortOrder: cursor,
      targetRoute: '/app/intelligence',
      actionKind: 'route',
      sourceKey: 'upgrade:chart_intelligence',
      isCustom: false,
    });
    cursor += 10;
  }

  autoItems.push({
    id: 'upgrade:chart_activation',
    skuRef: 'chart_activation',
    category: 'upgrades',
    title: 'Additional Chart Activation',
    shortDescription:
      'One-time permanent activation for any saved birth chart profile. Unlocks Overview, Basic Birth Chart, Life Portrait eligibility, and Chart Intelligence.',
    coverImageUrl: null,
    priceLabel: activationCredits > 0 ? `$${(activationCredits / 1000).toFixed(2)}` : 'Free',
    creditCost: activationCredits,
    enabled: true,
    featured: false,
    sortOrder: cursor,
    targetRoute: '/app/profiles',
    actionKind: 'route',
    sourceKey: 'upgrade:chart_activation',
    isCustom: false,
  });
  cursor += 10;

  // 1c. Custom Consultation (Instant Clarity)
  const customSingleCredits = Math.max(
    0,
    Math.round(Number(params.pricing.custom_single_chart_credits ?? 5000))
  );
  autoItems.push({
    id: 'report:custom_consultation',
    skuRef: 'custom_consultation',
    category: 'reports',
    title: 'Custom Consultation',
    shortDescription:
      'Submit your own specific single-chart or dual-chart question for a structured, chart-grounded Vedic consultation.',
    coverImageUrl: null,
    priceLabel: `From $${(customSingleCredits / 1000).toFixed(2)}`,
    creditCost: customSingleCredits,
    enabled: true,
    featured: false,
    sortOrder: cursor,
    targetRoute: '/app/reports?tab=custom',
    actionKind: 'route',
    sourceKey: 'report:custom_consultation',
    isCustom: false,
  });
  cursor += 10;

  // 2. Active Reports catalog entries
  const sortedReports = [...params.reports]
    .filter((r) => r.is_active !== false)
    .sort((a, b) => (a.sort_order ?? 100) - (b.sort_order ?? 100) || a.name.localeCompare(b.name));

  for (const rep of sortedReports) {
    autoItems.push({
      id: `report:${rep.slug || rep.id}`,
      skuRef: rep.id,
      category: 'reports',
      title: rep.name,
      shortDescription:
        (rep.short_description || '').trim() ||
        `${rep.category || 'Deep Research'} multi-pass analytical report grounded in your chart.`,
      coverImageUrl: null,
      priceLabel: `${Number(rep.price_credits || 0).toLocaleString()} credits`,
      creditCost: Number(rep.price_credits || 0),
      enabled: true,
      featured: autoItems.length < 3,
      sortOrder: cursor,
      targetRoute: `/app/reports`,
      actionKind: 'report_catalog',
      sourceKey: `report:${rep.slug || rep.id}`,
      isCustom: false,
    });
    cursor += 10;
  }

  // 3. Active Credit Packs (Dodo Payments via /app/billing)
  for (const pack of params.pricing.credit_packs || []) {
    if (pack.is_active === false) continue;
    const priceLabel = formatCurrencyPrice(pack.prices, currency);
    autoItems.push({
      id: `credit_pack:${pack.slug}`,
      skuRef: pack.slug,
      category: 'credits',
      title: pack.name,
      shortDescription:
        (pack.subtitle || '').trim() ||
        `Add ${Number(pack.credits || 0).toLocaleString()} credits for consultations, reports, and chart downloads.`,
      coverImageUrl: null,
      priceLabel: priceLabel || `${Number(pack.credits || 0).toLocaleString()} credits`,
      creditCost: null,
      enabled: true,
      featured: Boolean(pack.highlight),
      sortOrder: cursor,
      targetRoute: `/app/billing?pack=${encodeURIComponent(pack.slug)}`,
      actionKind: 'billing_pack',
      sourceKey: `credit_pack:${pack.slug}`,
      isCustom: false,
    });
    cursor += 10;
  }

  // 4. Subscription Plans (hidden when subscriptions_enabled is false for credit-only launch)
  if (params.pricing.subscriptions_enabled) {
    for (const tier of params.pricing.membership_tiers || []) {
      const priceLabel = formatCurrencyPrice(tier.prices, currency);
      const monthlyText =
        tier.prices && (tier.prices[currency] ?? tier.prices.USD ?? 0) > 0 && priceLabel
          ? `${priceLabel}/mo`
          : priceLabel || 'Free';
      autoItems.push({
        id: `plan:${tier.slug}`,
        skuRef: tier.slug,
        category: 'plans',
        title: `${tier.name} Plan`,
        shortDescription:
          (Array.isArray(tier.features) && tier.features.length > 0
            ? tier.features.slice(0, 2).join(' · ')
            : `Up to ${params.pricing.max_profiles_per_account} saved profiles with ${Number(
                tier.includedMonthlyCredits || 0
              ).toLocaleString()} monthly credits.`),
        coverImageUrl: null,
        priceLabel: monthlyText,
        creditCost: null,
        enabled: true,
        featured: false,
        sortOrder: cursor,
        targetRoute: `/app/billing?plan=${encodeURIComponent(tier.slug)}`,
        actionKind: 'billing_plan',
        sourceKey: `plan:${tier.slug}`,
        isCustom: false,
      });
      cursor += 10;
    }
  }

  const storedList = Array.isArray(params.storedItems) ? params.storedItems : [];
  if (storedList.length === 0) {
    return autoItems;
  }

  // Index live auto items by sourceKey/id to refresh live price/skuRef without clobbering Admin edits
  const autoByKey = new Map<string, StoreItemConfig>();
  for (const item of autoItems) {
    autoByKey.set(item.sourceKey || item.id, item);
  }

  const merged: StoreItemConfig[] = [];
  const seenKeys = new Set<string>();
  let maxSortOrder = 0;

  for (const raw of storedList) {
    if (!raw || typeof raw !== 'object' || !raw.id) continue;
    const key = raw.sourceKey || raw.id;
    seenKeys.add(key);
    if (typeof raw.sortOrder === 'number' && raw.sortOrder > maxSortOrder) {
      maxSortOrder = raw.sortOrder;
    }
    const live = autoByKey.get(key);
    if (live) {
      // Preserve Admin merchandising overrides; keep authoritative skuRef/price/target fresh
      merged.push({
        id: raw.id,
        skuRef: live.skuRef,
        category: VALID_CATEGORIES.has(raw.category) ? raw.category : live.category,
        title: typeof raw.title === 'string' && raw.title.trim() ? raw.title.trim() : live.title,
        shortDescription:
          typeof raw.shortDescription === 'string' && raw.shortDescription.trim()
            ? raw.shortDescription.trim()
            : live.shortDescription,
        coverImageUrl:
          typeof raw.coverImageUrl === 'string' && raw.coverImageUrl.trim()
            ? raw.coverImageUrl.trim()
            : null,
        priceLabel: live.priceLabel,
        creditCost: live.creditCost,
        enabled: typeof raw.enabled === 'boolean' ? raw.enabled : true,
        featured: typeof raw.featured === 'boolean' ? raw.featured : false,
        sortOrder: typeof raw.sortOrder === 'number' ? raw.sortOrder : live.sortOrder,
        targetRoute: live.targetRoute,
        actionKind: live.actionKind,
        sourceKey: live.sourceKey,
        isCustom: false,
      });
    } else if (raw.isCustom) {
      merged.push({
        ...raw,
        enabled: typeof raw.enabled === 'boolean' ? raw.enabled : true,
        featured: typeof raw.featured === 'boolean' ? raw.featured : false,
        sortOrder: typeof raw.sortOrder === 'number' ? raw.sortOrder : maxSortOrder + 10,
      });
    }
    // Note: if a non-custom source product was deleted/deactivated upstream, omit it cleanly.
  }

  // Append any newly added live products that aren't in stored config yet
  let appendOrder = maxSortOrder + 10;
  for (const auto of autoItems) {
    const key = auto.sourceKey || auto.id;
    if (!seenKeys.has(key)) {
      merged.push({
        ...auto,
        sortOrder: appendOrder,
      });
      appendOrder += 10;
    }
  }

  return merged.sort((a, b) => a.sortOrder - b.sortOrder || a.title.localeCompare(b.title));
}

export function sanitizeStoreItemInput(raw: unknown, fallbackOrder: number): StoreItemConfig | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const id = typeof obj.id === 'string' ? obj.id.trim().slice(0, 120) : '';
  const title = typeof obj.title === 'string' ? obj.title.trim().slice(0, 140) : '';
  if (!id || !title) return null;

  const category = VALID_CATEGORIES.has(obj.category as StoreCategory)
    ? (obj.category as StoreCategory)
    : 'upgrades';
  const actionKind = VALID_ACTION_KINDS.has(obj.actionKind as StoreActionKind)
    ? (obj.actionKind as StoreActionKind)
    : 'route';
  const coverRaw =
    typeof obj.coverImageUrl === 'string' ? obj.coverImageUrl.trim().slice(0, 1000) : '';
  const safeCover =
    coverRaw && (/^https?:\/\//i.test(coverRaw) || coverRaw.startsWith('/')) ? coverRaw : null;
  const targetRaw =
    typeof obj.targetRoute === 'string' ? obj.targetRoute.trim().slice(0, 300) : '/app/store';
  const safeTarget = targetRaw.startsWith('/') ? targetRaw : '/app/store';

  return {
    id,
    skuRef: typeof obj.skuRef === 'string' ? obj.skuRef.trim().slice(0, 120) : id,
    category,
    title,
    shortDescription:
      typeof obj.shortDescription === 'string' ? obj.shortDescription.trim().slice(0, 500) : '',
    coverImageUrl: safeCover,
    priceLabel: typeof obj.priceLabel === 'string' ? obj.priceLabel.trim().slice(0, 80) : null,
    creditCost:
      typeof obj.creditCost === 'number' && Number.isFinite(obj.creditCost) && obj.creditCost >= 0
        ? Math.round(obj.creditCost)
        : null,
    enabled: typeof obj.enabled === 'boolean' ? obj.enabled : true,
    featured: typeof obj.featured === 'boolean' ? obj.featured : false,
    sortOrder:
      typeof obj.sortOrder === 'number' && Number.isFinite(obj.sortOrder)
        ? Math.round(obj.sortOrder)
        : fallbackOrder,
    targetRoute: safeTarget,
    actionKind,
    sourceKey: typeof obj.sourceKey === 'string' ? obj.sourceKey.trim().slice(0, 120) : id,
    isCustom: Boolean(obj.isCustom),
  };
}

async function readStoredStoreConfig(): Promise<StoreCatalogConfig | null> {
  const cached = getStoreCatalogConfigCache();
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value as StoreCatalogConfig | null;
  }
  const stored = await readPlatformSettingJson<StoreCatalogConfig>('store_catalog_config');
  const normalized: StoreCatalogConfig | null =
    stored && Array.isArray(stored.items)
      ? {
          version: typeof stored.version === 'number' ? stored.version : STORE_CONFIG_VERSION,
          updatedAt: typeof stored.updatedAt === 'string' ? stored.updatedAt : undefined,
          items: stored.items
            .map((item, idx) => sanitizeStoreItemInput(item, (idx + 1) * 10))
            .filter((x): x is StoreItemConfig => Boolean(x)),
        }
      : null;
  setStoreCatalogConfigCache(normalized);
  return normalized;
}

async function loadLightweightReportCatalogRows(): Promise<StoreSourceReportRow[]> {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) return [];
  const { data, error } = await supabaseAdmin
    .from('report_catalog')
    .select('id, slug, name, category, short_description, price_credits, is_active, sort_order')
    .eq('is_active', true)
    .order('sort_order', { ascending: true });
  if (error || !Array.isArray(data)) return [];
  return data as StoreSourceReportRow[];
}

export async function resolveStoreCatalog(options?: {
  includeDisabled?: boolean;
  userId?: string | null;
  userTier?: string | null;
  currency?: CurrencyCode;
  activeProfileId?: string | null;
}): Promise<{
  items: EnrichedStoreItem[];
  updatedAt?: string;
  sourceStats: { reports: number; credits: number; plans: number; downloads: number; total: number };
}> {
  const currency = options?.currency || 'USD';
  const [stored, reports, pricing] = await Promise.all([
    readStoredStoreConfig(),
    loadLightweightReportCatalogRows(),
    getPricingConfig(),
  ]);

  const merged = buildInitialAndMergedStoreItems({
    storedItems: stored?.items,
    reports,
    pricing,
    currency,
  });

  const filtered = (options?.includeDisabled ? merged : merged.filter((i) => i.enabled)).filter(
    (i) => pricing.subscriptions_enabled || i.actionKind !== 'billing_plan'
  );

  // Build quick lookup maps for live price/credits metadata
  const packBySlug = new Map(pricing.credit_packs.map((p) => [p.slug, p]));
  const tierBySlug = new Map<string, PricingConfig['membership_tiers'][number]>(
    pricing.membership_tiers.map((t) => [t.slug, t])
  );

  // Lightweight ownership lookup ONLY when userId is provided
  const reportOrderByCatalogId = new Map<
    string,
    { orderId: string; status: string }
  >();
  let portableOwnedForActiveProfile = false;
  let lastTemporalDateForActiveProfile: string | null = null;

  const supabaseAdmin = getSupabaseAdmin();
  if (options?.userId && supabaseAdmin) {
    const ownedTasks: Promise<void>[] = [
      (async () => {
        const { data } = await supabaseAdmin
          .from('report_orders')
          .select('id, report_catalog_id, status, created_at')
          .eq('user_id', options.userId!)
          .in('status', ['completed', 'generating_pdf', 'processing', 'queued'])
          .order('created_at', { ascending: false })
          .limit(100);
        if (Array.isArray(data)) {
          for (const row of data) {
            const catId = String(row.report_catalog_id || '');
            if (!catId) continue;
            const existing = reportOrderByCatalogId.get(catId);
            // Prefer 'completed' order over in-progress if both exist
            if (!existing || (existing.status !== 'completed' && row.status === 'completed')) {
              reportOrderByCatalogId.set(catId, {
                orderId: String(row.id),
                status: String(row.status),
              });
            }
          }
        }
      })(),
    ];

    if (options.activeProfileId) {
      ownedTasks.push(
        (async () => {
          const natalRef = buildNatalPackRefId(options.activeProfileId!);
          const refundRef = buildRefundRefId(natalRef);
          const tempPrefix = `portable_md_temp:${options.activeProfileId!}:`;
          const [natalRes, tempRes] = await Promise.all([
            supabaseAdmin
              .from('credit_transactions')
              .select('tx_type, reference_id')
              .eq('user_id', options.userId!)
              .in('reference_id', [natalRef, refundRef])
              .limit(10),
            supabaseAdmin
              .from('credit_transactions')
              .select('tx_type, reference_id, created_at')
              .eq('user_id', options.userId!)
              .eq('tx_type', PORTABLE_MD_TX_TYPE_TEMPORAL)
              .like('reference_id', `${tempPrefix}%`)
              .order('created_at', { ascending: false })
              .limit(1),
          ]);
          if (!natalRes.error && Array.isArray(natalRes.data)) {
            const charges = natalRes.data.filter(
              (r) =>
                String(r.tx_type) === PORTABLE_MD_TX_TYPE_NATAL_PACK &&
                String(r.reference_id) === natalRef
            ).length;
            const refunds = natalRes.data.filter(
              (r) => String(r.tx_type) === 'refund' && String(r.reference_id) === refundRef
            ).length;
            portableOwnedForActiveProfile = charges > refunds;
          }
          if (!tempRes.error && Array.isArray(tempRes.data) && tempRes.data.length > 0) {
            const ref = String(tempRes.data[0].reference_id || '');
            const datePart = ref.slice(tempPrefix.length).split(':')[0] || null;
            lastTemporalDateForActiveProfile = datePart;
          }
        })()
      );
    }

    await Promise.all(ownedTasks);
  }

  const enriched: EnrichedStoreItem[] = filtered.map((item) => {
    const out: EnrichedStoreItem = { ...item };

    if (item.actionKind === 'report_catalog') {
      out.reportCatalogId = item.skuRef;
      const owned = reportOrderByCatalogId.get(item.skuRef);
      if (owned) {
        out.ownership = {
          owned: true,
          status: owned.status,
          orderId: owned.orderId,
        };
      }
    } else if (item.actionKind === 'portable_export') {
      const liveRefreshCredits = Math.max(
        0,
        Math.round(
          Number(pricing.portable_md_temporal_refresh_credits ?? PORTABLE_MD_TEMPORAL_REFRESH_CREDITS)
        )
      );
      const livePackCredits = Math.max(
        0,
        Math.round(Number(pricing.portable_md_pack_credits ?? PORTABLE_MD_PACK_PRICE_CREDITS))
      );
      out.creditCost = livePackCredits;
      out.priceLabel = `$${(livePackCredits / 1000).toFixed(2)}`;
      out.temporalRefreshCredits = liveRefreshCredits;
      out.ownership = {
        owned: portableOwnedForActiveProfile,
        profileId: options?.activeProfileId || null,
        temporalRefreshCredits: liveRefreshCredits,
        lastTemporalDate: lastTemporalDateForActiveProfile,
      };
    } else if (item.actionKind === 'billing_pack') {
      const pack = packBySlug.get(item.skuRef);
      if (pack) {
        out.sourcePrices = pack.prices;
        out.sourceCreditsGranted = pack.credits;
        out.priceLabel = formatCurrencyPrice(pack.prices, currency) || item.priceLabel;
      }
    } else if (item.actionKind === 'billing_plan') {
      const tier = tierBySlug.get(item.skuRef);
      if (tier) {
        out.sourcePrices = tier.prices;
        const formatted = formatCurrencyPrice(tier.prices, currency);
        out.priceLabel =
          formatted && (tier.prices[currency] ?? tier.prices.USD ?? 0) > 0
            ? `${formatted}/mo`
            : formatted || item.priceLabel;
      }
      if (options?.userTier && options.userTier.toLowerCase() === item.skuRef.toLowerCase()) {
        out.ownership = {
          owned: true,
          isCurrentPlan: true,
        };
      }
    }

    return out;
  });

  const sourceStats = {
    reports: merged.filter((i) => i.category === 'reports').length,
    downloads: merged.filter((i) => i.category === 'downloads').length,
    credits: merged.filter((i) => i.category === 'credits').length,
    plans: merged.filter((i) => i.category === 'plans').length,
    total: merged.length,
  };

  return {
    items: enriched,
    updatedAt: stored?.updatedAt,
    sourceStats,
  };
}

export async function saveStoreCatalogConfig(
  rawItems: unknown[],
  adminUserId?: string | null
): Promise<{ ok: boolean; error?: string; items?: StoreItemConfig[] }> {
  const sanitized: StoreItemConfig[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < rawItems.length; i++) {
    const item = sanitizeStoreItemInput(rawItems[i], (i + 1) * 10);
    if (!item || seen.has(item.id)) continue;
    seen.add(item.id);
    sanitized.push({ ...item, sortOrder: (sanitized.length + 1) * 10 });
  }

  const payload: StoreCatalogConfig = {
    version: STORE_CONFIG_VERSION,
    updatedAt: new Date().toISOString(),
    items: sanitized,
  };

  const res = await savePlatformSetting('store_catalog_config', payload, adminUserId);
  if (!res.ok) return { ok: false, error: res.error };
  invalidateStoreCatalogConfigCache();
  return { ok: true, items: sanitized };
}

export async function reseedStoreCatalogConfig(
  adminUserId?: string | null
): Promise<{ ok: boolean; error?: string; items?: StoreItemConfig[] }> {
  const [stored, reports, pricing] = await Promise.all([
    readStoredStoreConfig(),
    loadLightweightReportCatalogRows(),
    getPricingConfig(),
  ]);

  const merged = buildInitialAndMergedStoreItems({
    storedItems: stored?.items,
    reports,
    pricing,
    currency: 'USD',
  });

  return saveStoreCatalogConfig(merged, adminUserId);
}

/**
 * Lightweight "My Library" ownership summary for SettingsPage.
 * NEVER selects heavy JSON/text columns (`final_markdown`, `step_outputs_json`, `chart_json`).
 */
export async function getUserLibrarySummary(params: {
  userId: string;
  userTier: string;
  creditsBalance: number;
  currencyPref: CurrencyCode;
}): Promise<{
  plan: {
    tier: string;
    name: string;
    creditsBalance: number;
    includedMonthlyCredits: number;
    profileLimit: number;
    subscriptionsEnabled: boolean;
  };
  reports: Array<{
    orderId: string;
    reportTitle: string;
    reportCategory: string;
    profileName: string;
    status: string;
    creditsCharged: number;
    createdAt: string;
    completedAt: string | null;
  }>;
  portablePacks: Array<{
    profileId: string;
    profileName: string;
    packVersion: string;
    lastTemporalDate: string | null;
    temporalRefreshCredits: number;
    unlockedAt: string | null;
  }>;
}> {
  const supabaseAdmin = getSupabaseAdmin();
  const pricing = await getPricingConfig();
  const matchedTier =
    pricing.membership_tiers.find((t) => t.slug.toLowerCase() === params.userTier.toLowerCase()) ||
    pricing.membership_tiers[0];

  const basePlan = {
    tier: params.userTier,
    name: matchedTier?.name || params.userTier,
    creditsBalance: params.creditsBalance,
    includedMonthlyCredits: matchedTier?.includedMonthlyCredits ?? 0,
    profileLimit: pricing.max_profiles_per_account,
    subscriptionsEnabled: Boolean(pricing.subscriptions_enabled),
  };

  if (!supabaseAdmin) {
    return { plan: basePlan, reports: [], portablePacks: [] };
  }

  const [ordersRes, profilesRes, txRes] = await Promise.all([
    supabaseAdmin
      .from('report_orders')
      .select('id, report_catalog_id, profile_id, status, credits_charged, created_at, completed_at')
      .eq('user_id', params.userId)
      .order('created_at', { ascending: false })
      .limit(50),
    supabaseAdmin
      .from('profiles')
      .select('id, name, short_name')
      .eq('user_id', params.userId)
      .limit(50),
    supabaseAdmin
      .from('credit_transactions')
      .select('tx_type, reference_id, created_at')
      .eq('user_id', params.userId)
      .in('tx_type', [PORTABLE_MD_TX_TYPE_NATAL_PACK, PORTABLE_MD_TX_TYPE_TEMPORAL, 'refund'])
      .order('created_at', { ascending: false })
      .limit(200),
  ]);

  const profileMap = new Map<string, string>();
  if (!profilesRes.error && Array.isArray(profilesRes.data)) {
    for (const p of profilesRes.data) {
      profileMap.set(String(p.id), String(p.short_name || p.name || 'Profile'));
    }
  }

  // Load lightweight report catalog names only for ordered report_catalog_ids
  const catalogIds = Array.from(
    new Set(
      (!ordersRes.error && Array.isArray(ordersRes.data) ? ordersRes.data : [])
        .map((o) => String(o.report_catalog_id || ''))
        .filter(Boolean)
    )
  );
  const catalogMap = new Map<string, { name: string; category: string }>();
  if (catalogIds.length > 0) {
    const { data: cats } = await supabaseAdmin
      .from('report_catalog')
      .select('id, name, category')
      .in('id', catalogIds);
    if (Array.isArray(cats)) {
      for (const c of cats) {
        catalogMap.set(String(c.id), {
          name: String(c.name || 'Report'),
          category: String(c.category || 'Report'),
        });
      }
    }
  }

  const reports = (!ordersRes.error && Array.isArray(ordersRes.data) ? ordersRes.data : []).map(
    (o) => {
      const cat = catalogMap.get(String(o.report_catalog_id || ''));
      return {
        orderId: String(o.id),
        reportTitle: cat?.name || 'Deep Research Report',
        reportCategory: cat?.category || 'Report',
        profileName: profileMap.get(String(o.profile_id || '')) || 'Profile',
        status: String(o.status || 'queued'),
        creditsCharged: Number(o.credits_charged || 0),
        createdAt: String(o.created_at),
        completedAt: o.completed_at ? String(o.completed_at) : null,
      };
    }
  );

  // Compute owned Portable CI `.md` packs net of refunds
  const natalCounts = new Map<string, { net: number; unlockedAt: string | null }>();
  const latestTemporalByProfile = new Map<string, string>();
  if (!txRes.error && Array.isArray(txRes.data)) {
    for (const tx of txRes.data) {
      const txType = String(tx.tx_type || '');
      const ref = String(tx.reference_id || '');
      if (txType === PORTABLE_MD_TX_TYPE_NATAL_PACK && ref.startsWith('portable_md:')) {
        const pid = ref.slice('portable_md:'.length);
        const cur = natalCounts.get(pid) || { net: 0, unlockedAt: null };
        cur.net += 1;
        if (!cur.unlockedAt && tx.created_at) cur.unlockedAt = String(tx.created_at);
        natalCounts.set(pid, cur);
      } else if (txType === 'refund' && ref.startsWith('refund:portable_md:')) {
        const pid = ref.slice('refund:portable_md:'.length);
        const cur = natalCounts.get(pid) || { net: 0, unlockedAt: null };
        cur.net -= 1;
        natalCounts.set(pid, cur);
      } else if (txType === PORTABLE_MD_TX_TYPE_TEMPORAL && ref.startsWith('portable_md_temp:')) {
        const rest = ref.slice('portable_md_temp:'.length);
        const [pid, datePart] = rest.split(':');
        if (pid && datePart) {
          const prev = latestTemporalByProfile.get(pid);
          if (!prev || datePart > prev) {
            latestTemporalByProfile.set(pid, datePart);
          }
        }
      }
    }
  }

  const portablePacks = Array.from(natalCounts.entries())
    .filter(([, meta]) => meta.net > 0)
    .map(([profileId, meta]) => ({
      profileId,
      profileName: profileMap.get(profileId) || 'Saved Profile',
      packVersion: PORTABLE_MD_EXPORT_VERSION,
      lastTemporalDate: latestTemporalByProfile.get(profileId) || null,
      temporalRefreshCredits: PORTABLE_MD_TEMPORAL_REFRESH_CREDITS,
      unlockedAt: meta.unlockedAt,
    }));

  return {
    plan: basePlan,
    reports,
    portablePacks,
  };
}
