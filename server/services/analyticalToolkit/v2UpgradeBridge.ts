/**
 * CosmicCouncil Analytical Toolkit Gateway (DEV10 / Phase P2) — Lazy Non-Destructive V2 Bridge
 *
 * Ensures profiles resolve cleanly into a V2 + Canonical Strength + K01–K09 + Q01–Q08
 * SnapshotBundle WITHOUT:
 *  - Mutating original birth data (`birth_date`, `birth_time`, `coordinates`, `profiles.chart_json`)
 *  - Calling live paid APIs when saved `chart_json` is already present
 *  - Deducting user credits (`creditsMutated: 0` guaranteed)
 *  - Concealing missing/partial inputs (`bridgeStatus` + `bridgeDisclosures` surfaced explicitly)
 *  - Running synchronous `runChartIntelligenceNatalPipeline()` on cold Cloudflare Worker isolates
 *    (OPS-008: reads persistent Supabase snapshots first and raises typed `SnapshotPendingError`
 *    when un-snapshotted on `CLOUDFLARE_WORKER=1`).
 *
 * Pure TypeScript / Web-standard module (ZERO `node:*` imports; Cloudflare Workers safe).
 */

import {
  buildDeterministicTransitSnapshotForDate,
  CHART_INTELLIGENCE_BUNDLE_VERSION,
  normalizeTargetDateIso,
  runChartIntelligenceNatalPipeline,
  runChartIntelligenceTemporalStage,
  type ChartIntelligenceNatalBundle,
} from '../chartIntelligence/pipelineRunner';
import {
  computeProfileAnalyticalRevisions,
  resolveProfileAnalyticalUpdatedAt,
  type SavedProfileBridgeInput,
} from '../chartIntelligence/profileBridge';
import {
  getCachedNatalBundle,
  getCachedTemporalResult,
  setCachedNatalBundle,
  setCachedTemporalResult,
} from './cacheManager';
import type {
  AuthorizedProfileRecord,
  SnapshotBundle,
  ToolkitProfileRepository,
  V2BridgeExecutionResult,
} from './types';

export class SnapshotPendingError extends Error {
  readonly code = 'SNAPSHOT_PENDING' as const;
  readonly profileId: string;
  readonly enqueued: boolean;

  constructor(profileId: string, enqueued = false, message?: string) {
    super(
      message ||
        `Analytical snapshot for profile "${profileId}" is being prepared asynchronously.`
    );
    this.name = 'SnapshotPendingError';
    this.profileId = profileId;
    this.enqueued = enqueued;
  }
}

export function isSnapshotPendingError(err: unknown): err is SnapshotPendingError {
  return (
    err instanceof SnapshotPendingError ||
    (Boolean(err) &&
      typeof err === 'object' &&
      (err as { code?: unknown }).code === 'SNAPSHOT_PENDING')
  );
}

function isCloudflareWorkerEnv(): boolean {
  try {
    return typeof process !== 'undefined' && process.env?.CLOUDFLARE_WORKER === '1';
  } catch {
    return false;
  }
}

export function deriveStableChartVersion(
  natalBundle: ChartIntelligenceNatalBundle,
  profile: SavedProfileBridgeInput
): string {
  const hashPrefix = natalBundle.natalCacheIdentityHash.slice(0, 16);
  const rev =
    String(
      natalBundle.profileUpdatedAt || resolveProfileAnalyticalUpdatedAt(profile) || 'v0'
    ).trim() || 'v0';
  return `${CHART_INTELLIGENCE_BUNDLE_VERSION}:${hashPrefix}:${rev}`;
}

/**
 * Lazy, credit-free V2 bridge + snapshot assembly over an authorized profile record.
 * Order of resolution:
 *   1. Warm per-isolate memory cache (`getCachedNatalBundle`)
 *   2. Persistent Supabase snapshot store (`repository.loadPersistedNatalBundle`)
 *   3. On Cloudflare Workers Free (`CLOUDFLARE_WORKER=1`): best-effort enqueue + `SnapshotPendingError`
 *      (never blocks the 10 ms CPU cap with full synchronous natal pipeline execution)
 *   4. On Node.js / worker runtimes: deterministic `runChartIntelligenceNatalPipeline` + optional save
 */
export async function resolveOrBridgeSnapshotBundle(params: {
  authorized: AuthorizedProfileRecord;
  referenceDateIso?: string;
  allowLazyV2Bridge?: boolean;
  allowCoreRehydration?: boolean;
  repository?: ToolkitProfileRepository;
  forceRecompute?: boolean;
}): Promise<V2BridgeExecutionResult> {
  const { authorized, repository } = params;
  const profile = authorized.profile;
  const referenceDateIso = normalizeTargetDateIso(params.referenceDateIso);
  const profileUpdatedAt = resolveProfileAnalyticalUpdatedAt(profile);
  const revisions = computeProfileAnalyticalRevisions(profile);
  const allowBridge = params.allowLazyV2Bridge !== false;
  const cfRuntime = isCloudflareWorkerEnv();
  const canAcceptCoreRehydration = cfRuntime || params.allowCoreRehydration === true;

  const cachedNatal = params.forceRecompute
    ? null
    : getCachedNatalBundle(
        profile.id,
        profileUpdatedAt,
        CHART_INTELLIGENCE_BUNDLE_VERSION,
        revisions
      );

  let natalBundle: ChartIntelligenceNatalBundle | null =
    cachedNatal && (!cachedNatal.isCoreRehydrated || canAcceptCoreRehydration)
      ? cachedNatal
      : null;

  let lazyV2BridgeInvoked = false;
  let persistedSnapshotUsed = false;
  let persistedCoreRehydrated = Boolean(natalBundle?.isCoreRehydrated);

  if (!natalBundle && !params.forceRecompute && repository?.loadPersistedNatalBundle) {
    try {
      const persisted = await repository.loadPersistedNatalBundle({
        profileId: profile.id,
        userId: authorized.userId,
        profileUpdatedAt,
        bundleVersion: CHART_INTELLIGENCE_BUNDLE_VERSION,
        birthInputRevision: revisions.birthInputRevision,
        chartInputRevision: revisions.chartInputRevision,
      });
      if (persisted) {
        if (!persisted.isPartialCoreRehydration || canAcceptCoreRehydration) {
          natalBundle = persisted.natalBundle;
          persistedSnapshotUsed = true;
          persistedCoreRehydrated = persisted.isPartialCoreRehydration;
          // Only cache full bundles in shared natalBundleCache when on Node so we never shadow a full bundle
          if (!persisted.isPartialCoreRehydration || cfRuntime) {
            setCachedNatalBundle(natalBundle);
          }
        }
      }
    } catch {
      // Non-fatal persistent lookup failure; fall through to runtime-gated handling below
    }
  }

  if (!natalBundle) {
    if (cfRuntime) {
      let enqueued = false;
      if (repository?.enqueuePreparationIfMissing) {
        try {
          enqueued = await repository.enqueuePreparationIfMissing({
            profileId: profile.id,
            userId: authorized.userId,
            profileUpdatedAt,
            bundleVersion: CHART_INTELLIGENCE_BUNDLE_VERSION,
          });
        } catch {
          enqueued = false;
        }
      }
      throw new SnapshotPendingError(profile.id, enqueued);
    }

    if (!allowBridge && !authorized.hasExistingSnapshot) {
      throw new Error(
        `No cached V2 analytical snapshot exists for profile "${profile.id}" and lazy V2 bridge was disabled.`
      );
    }
    natalBundle = runChartIntelligenceNatalPipeline(profile);
    setCachedNatalBundle(natalBundle);
    lazyV2BridgeInvoked = true;
  }

  const temporalVariantKey = persistedCoreRehydrated
    ? 'deterministic_local_core'
    : 'deterministic_local';

  let engineResult = params.forceRecompute
    ? null
    : getCachedTemporalResult(
        natalBundle.natalCacheIdentityHash,
        referenceDateIso,
        temporalVariantKey
      );

  if (!engineResult) {
    const transitSnapshot = buildDeterministicTransitSnapshotForDate(referenceDateIso);
    engineResult = runChartIntelligenceTemporalStage(natalBundle, {
      targetDateIso: referenceDateIso,
      transitSnapshot,
    });
    setCachedTemporalResult(engineResult, temporalVariantKey);
  }

  const bridgeReport = engineResult.bridge.bridgeReport;
  const bridgeStatus = bridgeReport.bridgeStatus;
  const fallbackUsed = bridgeStatus !== 'full_canonical' || persistedCoreRehydrated;

  const bridgeDisclosures: string[] = [];
  if (persistedSnapshotUsed) {
    bridgeDisclosures.push(
      persistedCoreRehydrated
        ? 'Resolved from persisted NatalTemporalCore snapshot on cold isolate (0 natal pipeline recomputations; deep Q01/Q02/Q04/Q05–Q06 kernel diagnostics unavailable in slim core mode).'
        : 'Resolved from persisted analytical snapshot (0 natal pipeline recomputations).'
    );
  }
  if (lazyV2BridgeInvoked) {
    bridgeDisclosures.push(
      'Snapshot generated lazily and non-destructively from saved profile data (0 credits charged; original birth data unchanged).'
    );
  }
  if (bridgeStatus === 'partial_bridged') {
    bridgeDisclosures.push(
      `Profile bridged in partial_bridged mode (missing: ${bridgeReport.missingInputs.join(', ') || 'optional frames'}). Legacy approximate Shadbala remains excluded.`
    );
  } else if (bridgeStatus === 'insufficient_inputs') {
    bridgeDisclosures.push(
      `Profile has insufficient foundational inputs (${bridgeReport.missingInputs.join(', ')}) for full V2 evaluation; degraded gracefully.`
    );
  }

  const snapshot: SnapshotBundle = {
    profileId: profile.id,
    ownerUserId: authorized.userId,
    chartVersion: deriveStableChartVersion(natalBundle, profile),
    referenceDateIso,
    natalBundle,
    engineResult,
    bridgeStatus,
    bridgeReport,
    lazyV2BridgeInvoked,
    fallbackUsed,
    bridgeDisclosures,
    persistedSnapshotUsed,
  };

  let persistedSnapshotRequested = false;
  if (lazyV2BridgeInvoked && repository?.saveGeneratedSnapshotNonDestructive) {
    persistedSnapshotRequested = true;
    // Best-effort non-destructive snapshot write; never throws into read path or deducts credits
    try {
      await repository.saveGeneratedSnapshotNonDestructive(snapshot);
    } catch {
      // Non-fatal persistence hook failure
    }
  }

  return {
    snapshot,
    persistedSnapshotRequested,
    creditsMutated: 0,
    originalBirthDataPreserved: true,
  };
}
