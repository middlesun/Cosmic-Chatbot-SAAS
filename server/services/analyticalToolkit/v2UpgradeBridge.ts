/**
 * CosmicCouncil Analytical Toolkit Gateway (DEV10 / Phase P2) — Lazy Non-Destructive V2 Bridge
 *
 * Ensures legacy or un-snapshotted profiles resolve cleanly into a V2 + Canonical Strength +
 * K01–K09 + Q01–Q08 SnapshotBundle on demand WITHOUT:
 *  - Mutating original birth data (`birth_date`, `birth_time`, `coordinates`, `profiles.chart_json`)
 *  - Calling live paid APIs when saved `chart_json` is already present
 *  - Deducting user credits (`creditsMutated: 0` guaranteed)
 *  - Concealing missing/partial inputs (`bridgeStatus` + `bridgeDisclosures` surfaced explicitly)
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
import type { SavedProfileBridgeInput } from '../chartIntelligence/profileBridge';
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

export function deriveStableChartVersion(
  natalBundle: ChartIntelligenceNatalBundle,
  profile: SavedProfileBridgeInput
): string {
  const hashPrefix = natalBundle.natalCacheIdentityHash.slice(0, 16);
  const rev = String(profile.updated_at || 'v0').trim() || 'v0';
  return `${CHART_INTELLIGENCE_BUNDLE_VERSION}:${hashPrefix}:${rev}`;
}

/**
 * Lazy, credit-free V2 bridge + snapshot assembly over an authorized profile record.
 * Reuses C1/C2/C3 memory caches when warm and performs optional non-destructive persistence
 * only when a snapshot was freshly generated.
 */
export async function resolveOrBridgeSnapshotBundle(params: {
  authorized: AuthorizedProfileRecord;
  referenceDateIso?: string;
  allowLazyV2Bridge?: boolean;
  repository?: ToolkitProfileRepository;
  forceRecompute?: boolean;
}): Promise<V2BridgeExecutionResult> {
  const { authorized, repository } = params;
  const profile = authorized.profile;
  const referenceDateIso = normalizeTargetDateIso(params.referenceDateIso);
  const profileUpdatedAt = String(profile.updated_at || '');
  const allowBridge = params.allowLazyV2Bridge !== false;

  let natalBundle: ChartIntelligenceNatalBundle | null = params.forceRecompute
    ? null
    : getCachedNatalBundle(profile.id, profileUpdatedAt, CHART_INTELLIGENCE_BUNDLE_VERSION);

  let lazyV2BridgeInvoked = false;

  if (!natalBundle) {
    if (!allowBridge && !authorized.hasExistingSnapshot) {
      throw new Error(
        `No cached V2 analytical snapshot exists for profile "${profile.id}" and lazy V2 bridge was disabled.`
      );
    }
    natalBundle = runChartIntelligenceNatalPipeline(profile);
    setCachedNatalBundle(natalBundle);
    lazyV2BridgeInvoked = true;
  }

  let engineResult = params.forceRecompute
    ? null
    : getCachedTemporalResult(
        natalBundle.natalCacheIdentityHash,
        referenceDateIso,
        'deterministic_local'
      );

  if (!engineResult) {
    const transitSnapshot = buildDeterministicTransitSnapshotForDate(referenceDateIso);
    engineResult = runChartIntelligenceTemporalStage(natalBundle, {
      targetDateIso: referenceDateIso,
      transitSnapshot,
    });
    setCachedTemporalResult(engineResult, 'deterministic_local');
  }

  const bridgeReport = engineResult.bridge.bridgeReport;
  const bridgeStatus = bridgeReport.bridgeStatus;
  const fallbackUsed = bridgeStatus !== 'full_canonical';

  const bridgeDisclosures: string[] = [];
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
