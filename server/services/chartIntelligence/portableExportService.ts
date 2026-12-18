/**
 * CosmicCouncil — Portable Chart Intelligence `.md` Entitlement & Delivery Service (Phase 4)
 *
 * Pure Web-standard TypeScript module (ZERO `node:*` imports; Cloudflare Workers safe).
 * Reuses existing CosmicCouncil credit ledger (`credit_transactions`, `deduct_user_credits`,
 * `grant_user_credits(tx_type='refund')`) — ZERO parallel billing systems.
 *
 * Guarantees:
 *   - Strict profile ownership enforcement (`403 PROFILE_FORBIDDEN`, `404 PROFILE_NOT_FOUND`).
 *   - Atomic `deduct_user_credits` before unlock/generation starts.
 *   - Single-execution automatic refund (`0` credits retained) if generation fails.
 *   - Zero duplicate charges on re-downloading an already unlocked Lifetime Natal `.md`
 *     or already unlocked Temporal Refresh window.
 *   - Reuses `profile_temporal_snapshots` + `daily_transits` so Natal is NEVER recomputed.
 */

import type { NatalDedupDocument, TemporalDedupDocument } from './dedupTypes';
import {
  assemblePortableFullMarkdown,
  assemblePortableTemporalRefreshMarkdown,
  buildNatalPackRefId,
  buildRefundRefId,
  buildTemporalRefreshRefId,
  PORTABLE_MD_EXPORT_VERSION,
  PORTABLE_MD_PACK_PRICE_CREDITS,
  PORTABLE_MD_PACK_PRICE_USD,
  PORTABLE_MD_TEMPORAL_REFRESH_CREDITS,
  PORTABLE_MD_TX_TYPE_NATAL_PACK,
  PORTABLE_MD_TX_TYPE_TEMPORAL,
  validateTargetDateIso,
  type PortableMarkdownAssemblyOutput,
} from './portableExportBuilder';

export class PortableExportHttpError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: Record<string, unknown>;
  constructor(
    status: number,
    message: string,
    code = 'PORTABLE_EXPORT_ERROR',
    details?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'PortableExportHttpError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export interface PortableExportProfileHeader {
  id: string;
  user_id: string;
  name: string;
  short_name?: string | null;
  is_activated: boolean;
  updated_at?: string | null;
  analytical_updated_at?: string | null;
}

export interface PortableExportPricingConfig {
  packCredits: number;
  packUsdSuggested: number;
  temporalRefreshCredits: number;
}

export const DEFAULT_PORTABLE_EXPORT_PRICING: PortableExportPricingConfig = {
  packCredits: PORTABLE_MD_PACK_PRICE_CREDITS,
  packUsdSuggested: PORTABLE_MD_PACK_PRICE_USD,
  temporalRefreshCredits: PORTABLE_MD_TEMPORAL_REFRESH_CREDITS,
};

export interface PortableExportPersistenceAdapter {
  getProfile(profileId: string): Promise<PortableExportProfileHeader | null>;
  getUserCreditsBalance(userId: string): Promise<number>;
  hasEntitlement(params: {
    userId: string;
    txType: string;
    referenceId: string;
  }): Promise<boolean>;
  listUnlockedTemporalDates(params: {
    userId: string;
    profileId: string;
  }): Promise<string[]>;
  deductCredits(params: {
    userId: string;
    amount: number;
    txType: string;
    referenceId: string;
    description: string;
  }): Promise<{ ok: true } | { ok: false; message: string }>;
  refundCredits(params: {
    userId: string;
    amount: number;
    referenceId: string;
    description: string;
  }): Promise<void>;
  loadNatalDedup(profile: PortableExportProfileHeader): Promise<{
    dedup: NatalDedupDocument;
    natalCacheIdentityHash: string;
  } | null>;
  loadCachedTemporalDedup(params: {
    profile: PortableExportProfileHeader;
    natalCacheIdentityHash: string;
    targetDateIso: string;
  }): Promise<TemporalDedupDocument | null>;
  generateTemporalForDate(params: {
    profile: PortableExportProfileHeader;
    natalCacheIdentityHash: string;
    targetDateIso: string;
  }): Promise<TemporalDedupDocument | null>;
}

export interface PortableExportStatusResponse {
  profileId: string;
  profileLabel: string;
  packVersion: typeof PORTABLE_MD_EXPORT_VERSION;
  pricing: PortableExportPricingConfig;
  isNatalUnlocked: boolean;
  unlockedTemporalDates: string[];
  snapshotReady: boolean;
  hasTemporalForToday: boolean;
  todayIso: string;
  userCreditsBalance: number;
  defaultIncludeCoordinates: false;
  sectionsSummary: Array<{ id: string; title: string; detail: string }>;
}

export interface PortableExportDeliveryResponse extends PortableMarkdownAssemblyOutput {
  ok: true;
  creditsCharged: number;
  idempotentRedownload: boolean;
  cacheReused: boolean;
}

const SECTIONS_SUMMARY: PortableExportStatusResponse['sectionsSummary'] = [
  {
    id: '§0',
    title: 'Conventions & Birth Foundation',
    detail: 'Ayanamsa, True/Mean node convention, house frames, and birth-time precision.',
  },
  {
    id: '§1',
    title: 'Chart Bedrock',
    detail: 'Planets, dignities, Vargas, Shadbala (null for nodes), Ashtakavarga, houses, KP, and Dashas.',
  },
  {
    id: '§2',
    title: 'Yogas, Doshas & Reconciliations',
    detail: 'Relational structure, configuration modifiers, conflict checks, and interned dictionary.',
  },
  {
    id: '§3',
    title: 'Domain Deliverability & K10 Verdicts',
    detail: 'Pre-adjudicated 9-domain evidence with non-composite epistemic rules.',
  },
  {
    id: '§4',
    title: 'Temporal Layer (T01–T08 + K09)',
    detail: 'Active Dashas, Gochar transits, multi-clock convergence, and refreshable target dates.',
  },
];

function resolveProfileLabel(profile: PortableExportProfileHeader): string {
  return (profile.short_name || profile.name || 'Profile').trim() || 'Profile';
}

function assertAuthorizedProfile(
  profile: PortableExportProfileHeader | null,
  actorUserId: string,
  actorIsAdmin: boolean
): PortableExportProfileHeader {
  if (!profile) {
    throw new PortableExportHttpError(404, 'Birth profile not found.', 'PROFILE_NOT_FOUND');
  }
  if (profile.user_id !== actorUserId && !actorIsAdmin) {
    throw new PortableExportHttpError(
      403,
      'You do not have permission to export this profile.',
      'PROFILE_FORBIDDEN'
    );
  }
  return profile;
}

export async function getPortableExportStatus(
  deps: PortableExportPersistenceAdapter,
  params: {
    profileId: string;
    actorUserId: string;
    actorIsAdmin?: boolean;
    todayIso?: string;
    pricing?: PortableExportPricingConfig;
  }
): Promise<PortableExportStatusResponse> {
  const profile = assertAuthorizedProfile(
    await deps.getProfile(params.profileId),
    params.actorUserId,
    Boolean(params.actorIsAdmin)
  );
  const pricing = params.pricing ?? DEFAULT_PORTABLE_EXPORT_PRICING;
  const todayIso = validateTargetDateIso(params.todayIso) ?? new Date().toISOString().slice(0, 10);

  const [isNatalUnlocked, unlockedTemporalDates, userCreditsBalance, natalLoaded] =
    await Promise.all([
      deps.hasEntitlement({
        userId: profile.user_id,
        txType: PORTABLE_MD_TX_TYPE_NATAL_PACK,
        referenceId: buildNatalPackRefId(profile.id),
      }),
      deps.listUnlockedTemporalDates({
        userId: profile.user_id,
        profileId: profile.id,
      }),
      deps.getUserCreditsBalance(params.actorUserId),
      deps.loadNatalDedup(profile),
    ]);

  let hasTemporalForToday = false;
  if (natalLoaded) {
    const cachedToday = await deps.loadCachedTemporalDedup({
      profile,
      natalCacheIdentityHash: natalLoaded.natalCacheIdentityHash,
      targetDateIso: todayIso,
    });
    hasTemporalForToday = Boolean(cachedToday);
  }

  return {
    profileId: profile.id,
    profileLabel: resolveProfileLabel(profile),
    packVersion: PORTABLE_MD_EXPORT_VERSION,
    pricing,
    isNatalUnlocked,
    unlockedTemporalDates,
    snapshotReady: Boolean(natalLoaded),
    hasTemporalForToday,
    todayIso,
    userCreditsBalance,
    defaultIncludeCoordinates: false,
    sectionsSummary: SECTIONS_SUMMARY,
  };
}

/**
 * Unlocks (if not already entitled) and delivers the Full Portable Natal + Temporal `.md`.
 * - Re-downloading an already unlocked profile charges **0 credits**.
 * - If generation or snapshot assembly fails after deduction, atomically refunds **100%**.
 */
// In-process single-flight lock per `${actorUserId}:${refId}`.
// Serializes concurrent requests within a single Node/Worker isolate so the
// second caller re-checks `hasEntitlement()` after the first finishes, preventing
// duplicate deductions while preserving per-request options (e.g. includeCoordinates).
// Note: Cross-isolate atomic uniqueness on `credit_transactions` requires an
// additive DB migration (out of scope for Phase 2).
const inFlightPortableExportLocks = new Map<string, Promise<unknown>>();

async function runWithPortableExportLock<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const prev = inFlightPortableExportLocks.get(key) ?? Promise.resolve();
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const tail = prev.catch(() => undefined).then(() => gate);
  inFlightPortableExportLocks.set(key, tail);

  try {
    await prev.catch(() => undefined);
    return await fn();
  } finally {
    release();
    if (inFlightPortableExportLocks.get(key) === tail) {
      inFlightPortableExportLocks.delete(key);
    }
  }
}

export async function exportPortableNatalPack(
  deps: PortableExportPersistenceAdapter,
  params: {
    profileId: string;
    actorUserId: string;
    actorIsAdmin?: boolean;
    includeCoordinates?: boolean;
    targetDateIso?: string | null;
    pricing?: PortableExportPricingConfig;
  }
): Promise<PortableExportDeliveryResponse> {
  const profile = assertAuthorizedProfile(
    await deps.getProfile(params.profileId),
    params.actorUserId,
    Boolean(params.actorIsAdmin)
  );
  const pricing = params.pricing ?? DEFAULT_PORTABLE_EXPORT_PRICING;
  const profileLabel = resolveProfileLabel(profile);
  const targetDateIso =
    params.targetDateIso !== undefined && params.targetDateIso !== null
      ? validateTargetDateIso(params.targetDateIso)
      : new Date().toISOString().slice(0, 10);

  if (params.targetDateIso && !targetDateIso) {
    throw new PortableExportHttpError(
      400,
      'Invalid targetDateIso. Expected YYYY-MM-DD between 1900 and 2100.',
      'INVALID_TARGET_DATE'
    );
  }

  const refId = buildNatalPackRefId(profile.id);
  const lockKey = `${params.actorUserId}:${refId}`;

  return runWithPortableExportLock(lockKey, async () => {
    const alreadyUnlocked = await deps.hasEntitlement({
      userId: profile.user_id,
      txType: PORTABLE_MD_TX_TYPE_NATAL_PACK,
      referenceId: refId,
    });

    // Check snapshot availability BEFORE charging when unlocking for the first time
    const natalLoaded = await deps.loadNatalDedup(profile);
    if (!natalLoaded) {
      throw new PortableExportHttpError(
        409,
        'Analytical snapshot for this profile is still preparing. No credits were charged.',
        'SNAPSHOT_PENDING'
      );
    }

    let creditsCharged = 0;
    let deductedThisCall = false;
    let refundedThisCall = false;

    const refundOnceIfNeeded = async () => {
      if (!deductedThisCall || refundedThisCall || creditsCharged <= 0) return;
      refundedThisCall = true;
      await deps.refundCredits({
        userId: params.actorUserId,
        amount: creditsCharged,
        referenceId: buildRefundRefId(refId),
        description: `Automatic refund: Portable AI Chart (.md) export failed for ${profileLabel}`,
      });
    };

    if (!alreadyUnlocked && pricing.packCredits > 0) {
      const deductRes = await deps.deductCredits({
        userId: params.actorUserId,
        amount: pricing.packCredits,
        txType: PORTABLE_MD_TX_TYPE_NATAL_PACK,
        referenceId: refId,
        description: `Lifetime Portable AI Chart Pack (.md) for ${profileLabel}`,
      });
      if (deductRes.ok === false) {
        const availableCredits = await deps.getUserCreditsBalance(params.actorUserId);
        throw new PortableExportHttpError(
          402,
          deductRes.message || 'Insufficient credits to unlock this Portable AI Chart Pack.',
          'INSUFFICIENT_CREDITS',
          {
            requiredCredits: pricing.packCredits,
            availableCredits,
          }
        );
      }
      creditsCharged = pricing.packCredits;
      deductedThisCall = true;
    }

    try {
      let temporalDedup: TemporalDedupDocument | null = null;
      let cacheReused = true;

      if (targetDateIso) {
        temporalDedup = await deps.loadCachedTemporalDedup({
          profile,
          natalCacheIdentityHash: natalLoaded.natalCacheIdentityHash,
          targetDateIso,
        });
        if (!temporalDedup) {
          cacheReused = false;
          temporalDedup = await deps.generateTemporalForDate({
            profile,
            natalCacheIdentityHash: natalLoaded.natalCacheIdentityHash,
            targetDateIso,
          });
        }
      }

      const assembled = assemblePortableFullMarkdown({
        natalDedup: natalLoaded.dedup,
        temporalDedup,
        profileId: profile.id,
        profileLabel,
        includeCoordinates: Boolean(params.includeCoordinates),
        targetDateIso,
      });

      if (!assembled.markdown || assembled.markdown.trim().length < 80) {
        throw new Error('Generated portable markdown export was unexpectedly empty.');
      }

      return {
        ok: true,
        ...assembled,
        creditsCharged,
        idempotentRedownload: alreadyUnlocked,
        cacheReused,
      };
    } catch (err) {
      await refundOnceIfNeeded();
      if (err instanceof PortableExportHttpError) {
        throw err;
      }
      throw new PortableExportHttpError(
        500,
        'Failed to assemble Portable AI Chart (.md). Any deducted credits have been refunded.',
        'PORTABLE_EXPORT_FAILED',
        { refunded: refundedThisCall }
      );
    }
  });
}

/**
 * Generates or idempotently re-downloads a **Future-Date / Target-Date Temporal Refresh `.md`**
 * linked to the profile's existing Natal snapshot (`0` Natal recomputations).
 * - Reuses `profile_temporal_snapshots` + `daily_transits` caching.
 * - Re-downloading an already unlocked date charges **0 credits**.
 * - Atomically refunds **100%** of deducted credits if temporal generation fails.
 */
export async function exportPortableTemporalRefresh(
  deps: PortableExportPersistenceAdapter,
  params: {
    profileId: string;
    actorUserId: string;
    actorIsAdmin?: boolean;
    targetDateIso: string;
    includeCoordinates?: boolean;
    pricing?: PortableExportPricingConfig;
  }
): Promise<PortableExportDeliveryResponse> {
  const profile = assertAuthorizedProfile(
    await deps.getProfile(params.profileId),
    params.actorUserId,
    Boolean(params.actorIsAdmin)
  );
  const pricing = params.pricing ?? DEFAULT_PORTABLE_EXPORT_PRICING;
  const profileLabel = resolveProfileLabel(profile);

  const targetDateIso = validateTargetDateIso(params.targetDateIso);
  if (!targetDateIso) {
    throw new PortableExportHttpError(
      400,
      'Please choose a valid target date (YYYY-MM-DD between 1900 and 2100).',
      'INVALID_TARGET_DATE'
    );
  }

  const refId = buildTemporalRefreshRefId(profile.id, targetDateIso);
  const lockKey = `${params.actorUserId}:${refId}`;

  return runWithPortableExportLock(lockKey, async () => {
    const natalLoaded = await deps.loadNatalDedup(profile);
    if (!natalLoaded) {
      throw new PortableExportHttpError(
        409,
        'Analytical snapshot for this profile is still preparing. No credits were charged.',
        'SNAPSHOT_PENDING'
      );
    }

    const alreadyUnlocked = await deps.hasEntitlement({
      userId: profile.user_id,
      txType: PORTABLE_MD_TX_TYPE_TEMPORAL,
      referenceId: refId,
    });

    let creditsCharged = 0;
    let deductedThisCall = false;
    let refundedThisCall = false;

    const refundOnceIfNeeded = async () => {
      if (!deductedThisCall || refundedThisCall || creditsCharged <= 0) return;
      refundedThisCall = true;
      await deps.refundCredits({
        userId: params.actorUserId,
        amount: creditsCharged,
        referenceId: buildRefundRefId(refId),
        description: `Automatic refund: Temporal Refresh (.md) failed for ${profileLabel} (${targetDateIso})`,
      });
    };

    if (!alreadyUnlocked && pricing.temporalRefreshCredits > 0) {
      const deductRes = await deps.deductCredits({
        userId: params.actorUserId,
        amount: pricing.temporalRefreshCredits,
        txType: PORTABLE_MD_TX_TYPE_TEMPORAL,
        referenceId: refId,
        description: `Temporal Refresh (.md) for ${profileLabel} (${targetDateIso})`,
      });
      if (deductRes.ok === false) {
        const availableCredits = await deps.getUserCreditsBalance(params.actorUserId);
        throw new PortableExportHttpError(
          402,
          deductRes.message || 'Insufficient credits for this Temporal Refresh (.md).',
          'INSUFFICIENT_CREDITS',
          {
            requiredCredits: pricing.temporalRefreshCredits,
            availableCredits,
          }
        );
      }
      creditsCharged = pricing.temporalRefreshCredits;
      deductedThisCall = true;
    }

    try {
      let cacheReused = true;
      let temporalDedup = await deps.loadCachedTemporalDedup({
        profile,
        natalCacheIdentityHash: natalLoaded.natalCacheIdentityHash,
        targetDateIso,
      });
      if (!temporalDedup) {
        cacheReused = false;
        temporalDedup = await deps.generateTemporalForDate({
          profile,
          natalCacheIdentityHash: natalLoaded.natalCacheIdentityHash,
          targetDateIso,
        });
      }
      if (!temporalDedup) {
        throw new Error(`Temporal snapshot could not be generated for ${targetDateIso}.`);
      }

      const assembled = assemblePortableTemporalRefreshMarkdown({
        natalDedup: natalLoaded.dedup,
        temporalDedup,
        profileId: profile.id,
        profileLabel,
        includeCoordinates: Boolean(params.includeCoordinates),
        targetDateIso,
      });

      return {
        ok: true,
        ...assembled,
        creditsCharged,
        idempotentRedownload: alreadyUnlocked,
        cacheReused,
      };
    } catch (err) {
      await refundOnceIfNeeded();
      if (err instanceof PortableExportHttpError) {
        throw err;
      }
      throw new PortableExportHttpError(
        500,
        `Failed to generate Temporal Refresh (.md) for ${targetDateIso}. Any deducted credits have been refunded.`,
        'TEMPORAL_REFRESH_FAILED',
        { refunded: refundedThisCall }
      );
    }
  });
}
