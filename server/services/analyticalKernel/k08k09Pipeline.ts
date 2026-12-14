/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — Unified DEV07 (K08–K09) Pipeline
 *
 * Implements Phase 4 Unified Staged Orchestration & Split Natal/Temporal Caching:
 *  - Stage 1 (Natal Cache Scope): K08 Core Deliverability -> K08 Matrix, NDS (12), 20 Products & 3-Tier Outputs
 *    * Strictly keyed by `natalCacheIdentityHash` (invariant across referenceDateIso / targetUtcIso / contextMetadata)
 *    * Supports optional `cachedK08Result` reuse so shifting dates skips redundant natal recomputation
 *  - Stage 2 (Temporal Cache Scope): K09 Chronology & Activation -> K09 Transit, Convergence, ATW & Overlay
 *    * Keyed by `temporalCacheIdentityHash` (`natalCacheIdentityHash` + target instant + convention + transit snapshot)
 *    * Strictly read-only over K08 and upstream K01–K07 / Q01–Q08 (verified via pre/post SHA-256)
 *  - 4 Downstream Consumer Product Bridges:
 *    * `CHART_INTELLIGENCE_3_0`
 *    * `TIMING_INTELLIGENCE_3_0`
 *    * `ASTROLOGER_METHODOLOGY_GROUNDING`
 *    * `ANALYTICAL_REPORTS_ENGINE`
 *
 * Pure TypeScript / Web-standard implementation (ZERO `node:*` built-ins; Cloudflare Workers safe).
 * ZERO LLM calls, ZERO live/paid API calls, ZERO database writes, ZERO mutation of K01–K07 or Q01–Q08.
 */

import type { AnalyticalKernelK01ToK07Bundle } from './k05k07Pipeline';
import { evaluateK08CoreDeliverability } from './k08CoreDeliverability';
import { evaluateK08Complete } from './k08MatrixAndSignature';
import {
  K08_BACKEND_PRODUCT_IDS,
  K08_DOMAIN_IDS,
  K08_GOVERNING_LAWS_CATALOG,
  type K08CompleteDeliverabilityResult,
} from './k08Types';
import { evaluateK09ChronologyAndActivation } from './k09ChronologyAndActivation';
import {
  evaluateK09Complete,
  type ExternalTransitPlanetSnapshot,
  type ProspectivePredictionInput,
} from './k09TransitAndOverlayEngine';
import {
  K09_BACKEND_PRODUCT_IDS,
  K09_GOVERNING_LAWS_CATALOG,
  type HistoricalEventAnchorInput,
  type K09CompleteTemporalResult,
} from './k09Types';
import { sha256Hex } from './lineage';
import type { Q07Q08CombinedPackageResult } from './q07q08Pipeline';
import { getR05RegistrySnapshot } from './r05DeliverabilityRegistry';
import { getR06RegistrySnapshot } from './r06TemporalRegistry';
import type { EmpiricalValidationStatus, PlanetaryStateSubjectName } from './types';

export const K08_K09_PIPELINE_VERSION = 'k08_k09.pipeline.1.0' as const;
export const K08_K09_SCHEMA_VERSION = 'dev07.k08_k09.1.0' as const;

export const DEV07_PRODUCT_BRIDGE_IDS = [
  'CHART_INTELLIGENCE_3_0',
  'TIMING_INTELLIGENCE_3_0',
  'ASTROLOGER_METHODOLOGY_GROUNDING',
  'ANALYTICAL_REPORTS_ENGINE',
] as const;

export type Dev07ProductBridgeId = (typeof DEV07_PRODUCT_BRIDGE_IDS)[number];

export interface EvaluateDev07K08K09Options {
  referenceDateIso?: string;
  targetUtcIso?: string;
  dashaYearConventionDays?: number;
  transitSnapshot?: Partial<Record<PlanetaryStateSubjectName, ExternalTransitPlanetSnapshot>> | null;
  historicalAnchors?: readonly HistoricalEventAnchorInput[];
  prospectiveRecords?: readonly ProspectivePredictionInput[];
  scenarioTimeOffsetsMinutes?: readonly number[];
  contextMetadata?: Readonly<Record<string, unknown>> | null;
  /** Optional split-cache reuse: provide previously cached K08 output matching natalCacheIdentityHash */
  cachedK08Result?: K08CompleteDeliverabilityResult | null;
  productionLean?: boolean;
  laboratoryActive?: boolean;
}

export interface EvaluateDev07K08K09Input {
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle;
  q07q08Output: Q07Q08CombinedPackageResult;
  options?: EvaluateDev07K08K09Options;
}

export interface Dev07ProductBridgeView {
  bridgeId: Dev07ProductBridgeId;
  readOnly: true;
  schemaVersion: typeof K08_K09_SCHEMA_VERSION;
  chartVersion: string;
  natalCacheIdentityHash: string;
  temporalCacheIdentityHash: string;
  canonicalUniversalDeliverabilityScore: null;
  canonicalUniversalActivationScore: null;
  compositeAuthorized: false;
  empiricalStatus: EmpiricalValidationStatus;
  guidance: string;
  payload: Record<string, unknown>;
}

export interface K08K09CombinedPackageResult {
  schemaVersion: typeof K08_K09_SCHEMA_VERSION;
  pipelineVersion: typeof K08_K09_PIPELINE_VERSION;
  chartVersion: string;
  sourceInputFingerprint: string;
  referenceDateIso: string;
  targetUtcIso: string;

  /** Strict split cache keys */
  natalCacheIdentityHash: string;
  temporalCacheIdentityHash: string;
  natalReusedFromCache: boolean;

  /** Authoritative epistemic locks */
  canonicalUniversalDeliverabilityScore: null;
  canonicalUniversalActivationScore: null;
  compositeAuthorized: false;
  empiricalStatus: EmpiricalValidationStatus;

  /** Core K08 & K09 results */
  k08Deliverability: K08CompleteDeliverabilityResult;
  k09TemporalIntelligence: K09CompleteTemporalResult;

  /** Downstream 4 product contracts */
  productBridges: Record<Dev07ProductBridgeId, Dev07ProductBridgeView>;

  /** Split stage telemetry */
  stageTelemetry: {
    k08CoreMs: number;
    k08CompleteMs: number;
    k09ChronologyMs: number;
    k09CompleteMs: number;
    totalDurationMs: number;
  };

  /** Unified governance & immutability metadata */
  sharedMetadata: {
    natalImmutabilityVerified: true;
    upstreamImmutabilityVerified: true;
    k08PreHash: string;
    k08PostHash: string;
    upstreamPreHash: string;
    upstreamPostHash: string;
    zeroNodeBuiltins: true;
    zeroLlmCalls: true;
    zeroLiveApiCalls: true;
    zeroDatabaseWrites: true;
    r05RulesCount: number;
    r06RulesCount: number;
    k08LawsCount: number;
    k09LawsCount: number;
    k08ProductsCount: number;
    k09ProductsCount: number;
    k08ThreeTierByteSizes: K08CompleteDeliverabilityResult['threeTierOutputs']['byteSizes'];
    k09ThreeTierByteSizes: K09CompleteTemporalResult['threeTierOutputs']['byteSizes'];
    ephemerisCapabilityDisclosureTags: string[];
  };
}

function nowMs(): number {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();
}

export function computeDev07SplitCacheKeys(params: {
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle;
  q07q08Output: Q07Q08CombinedPackageResult;
  referenceDateIso: string;
  targetUtcIso: string;
  dashaYearConventionDays: number;
  transitSnapshot?: Partial<Record<PlanetaryStateSubjectName, ExternalTransitPlanetSnapshot>> | null;
}): {
  natalCacheIdentityHash: string;
  temporalCacheIdentityHash: string;
} {
  const natalCacheIdentityHash = sha256Hex(
    JSON.stringify({
      pipelineVersion: K08_K09_PIPELINE_VERSION,
      sourceInputFingerprint: params.k01ToK07Bundle.sourceInputFingerprint,
      q07q08CacheHash: params.q07q08Output.cacheIdentityHash,
      natalEvidenceCount: params.k01ToK07Bundle.k01Repository.natalEvidence.length,
    })
  );

  const temporalCacheIdentityHash = sha256Hex(
    JSON.stringify({
      natalCacheIdentityHash,
      referenceDateIso: params.referenceDateIso,
      targetUtcIso: params.targetUtcIso,
      dashaYearConventionDays: params.dashaYearConventionDays,
      transitSnapshot: params.transitSnapshot ?? null,
    })
  );

  return {
    natalCacheIdentityHash,
    temporalCacheIdentityHash,
  };
}

export function resolveDev07ProductBridge(
  bridgeId: Dev07ProductBridgeId,
  pkg: Omit<K08K09CombinedPackageResult, 'productBridges'>
): Dev07ProductBridgeView {
  const { k08Deliverability: k08, k09TemporalIntelligence: k09 } = pkg;

  if (bridgeId === 'CHART_INTELLIGENCE_3_0') {
    return {
      bridgeId,
      readOnly: true,
      schemaVersion: K08_K09_SCHEMA_VERSION,
      chartVersion: pkg.chartVersion,
      natalCacheIdentityHash: pkg.natalCacheIdentityHash,
      temporalCacheIdentityHash: pkg.temporalCacheIdentityHash,
      canonicalUniversalDeliverabilityScore: null,
      canonicalUniversalActivationScore: null,
      compositeAuthorized: false,
      empiricalStatus: 'not_validated',
      guidance:
        'Charts 3.0 consumes Natal Deliverability Signature (12 collections), 9-Domain & Domain-Planet Matrices, Potential-Deliverability Matrix, FEG, and 20 K08 products strictly without temporal mutation.',
      payload: {
        baselineChartHash: k08.baselineChartHash,
        k08CompleteHash: k08.k08CompleteHash,
        activeFingerprints: k08.natalDeliverabilitySignature.fingerprints
          .filter((f) => f.active)
          .map((f) => f.fingerprintId),
        domainStatuses: Object.fromEntries(
          K08_DOMAIN_IDS.map((d) => [d, k08.domainDeliverability[d].functionalDeliverabilitySummary])
        ),
        competingAxesCount: k08.natalDeliverabilitySignature.competingAxesPreserved.filter(
          (c) => c.simultaneousCompetingForces
        ).length,
        bottlenecksCount: k08.bottlenecks.length,
        backendProductIds: K08_BACKEND_PRODUCT_IDS,
        tier1Summary: k08.threeTierOutputs.tier1_focused,
        tierByteSizes: k08.threeTierOutputs.byteSizes,
      },
    };
  }

  if (bridgeId === 'TIMING_INTELLIGENCE_3_0') {
    return {
      bridgeId,
      readOnly: true,
      schemaVersion: K08_K09_SCHEMA_VERSION,
      chartVersion: pkg.chartVersion,
      natalCacheIdentityHash: pkg.natalCacheIdentityHash,
      temporalCacheIdentityHash: pkg.temporalCacheIdentityHash,
      canonicalUniversalDeliverabilityScore: null,
      canonicalUniversalActivationScore: null,
      compositeAuthorized: false,
      empiricalStatus: 'not_validated',
      guidance:
        'Timing 3.0 consumes Dynamic Temporal Structural Signature (16 collections), 5-level Vimshottari chronology, Co-Period & NAG activations, Transit alignments, dual-channel ATWs F(t), and Dynamic Domain Matrix.',
      payload: {
        referenceDateIso: k09.referenceDateIso,
        targetUtcIso: k09.targetUtcIso,
        k09TemporalHash: k09.k09TemporalHash,
        activeStack: k09.activeStack,
        activeFingerprints: k09.fingerprints
          .filter((f) => f.active)
          .map((f) => f.fingerprintId),
        domainTemporalQualifications: Object.fromEntries(
          K08_DOMAIN_IDS.map((d) => [d, k09.domainTemporalMatrix.domains[d].dynamicTemporalQualification])
        ),
        sensitivityCoreWCore: k09.sensitivityReport.robustCoreTargetsWCore,
        sensitivityEnvelopeCount: k09.sensitivityReport.plausibleEnvelopeTargetsWEnvelope.length,
        ephemerisCapabilities: k09.ephemerisCapabilities,
        backendProductIds: K09_BACKEND_PRODUCT_IDS,
        tier1Summary: k09.threeTierOutputs.tier1_focused,
        tierByteSizes: k09.threeTierOutputs.byteSizes,
      },
    };
  }

  if (bridgeId === 'ASTROLOGER_METHODOLOGY_GROUNDING') {
    return {
      bridgeId,
      readOnly: true,
      schemaVersion: K08_K09_SCHEMA_VERSION,
      chartVersion: pkg.chartVersion,
      natalCacheIdentityHash: pkg.natalCacheIdentityHash,
      temporalCacheIdentityHash: pkg.temporalCacheIdentityHash,
      canonicalUniversalDeliverabilityScore: null,
      canonicalUniversalActivationScore: null,
      compositeAuthorized: false,
      empiricalStatus: 'not_validated',
      guidance:
        'Conversational AI Astrologers consume Tier-1/Tier-2 structural summaries, prerequisite blockers, dual-channel competing factors, and epistemic disclaimers without generating scalar guarantees.',
      payload: {
        natalTier1: k08.threeTierOutputs.tier1_focused,
        temporalTier1: k09.threeTierOutputs.tier1_focused,
        activePeriodLordDossiers: k09.periodLordDossiers.map((p) => ({
          planet: p.planet,
          levels: p.activeAtLevels,
          linkedResponsibilitiesCount: p.linkedK08ResponsibilityIds.length,
          residualConstraints: p.residualConstraints.slice(0, 3),
        })),
        activeConflictsCount: k09.conflictReconciliationLedger.totalConflicts,
        unresolvedPrerequisitesCount:
          k08.prerequisiteLedger.hardBlockedTargetRefs.length +
          k08.prerequisiteLedger.conditionalUnlockableTargetRefs.length,
        epistemicSafeguards: [
          'Empirical validation status is strictly not_validated.',
          'All timing outputs represent structural activation corridors rather than guaranteed events.',
          ...k09.ephemerisCapabilities.capabilityDisclosureTags,
        ],
      },
    };
  }

  // ANALYTICAL_REPORTS_ENGINE
  return {
    bridgeId,
    readOnly: true,
    schemaVersion: K08_K09_SCHEMA_VERSION,
    chartVersion: pkg.chartVersion,
    natalCacheIdentityHash: pkg.natalCacheIdentityHash,
    temporalCacheIdentityHash: pkg.temporalCacheIdentityHash,
    canonicalUniversalDeliverabilityScore: null,
    canonicalUniversalActivationScore: null,
    compositeAuthorized: false,
    empiricalStatus: 'not_validated',
    guidance:
      'Reports Engine consumes full 12-collection NDS + 16-collection DTSS signatures, Potential-Deliverability gaps, Historical Correspondence Safeguards, Prospective Prediction contracts, and R05/R06 provenance.',
    payload: {
      natalSignatureCollectionsCount: 12,
      temporalSignatureCollectionsCount: 16,
      r05RulesExecuted: k08.r05RulesExecuted,
      r06RulesExecuted: k09.r06RulesExecuted,
      k08LawsEnforcedCount: k08.lawsEnforced.length,
      k09LawsEnforcedCount: k09.lawsEnforced.length,
      historicalCorrespondencesCount: k09.historicalCorrespondences.length,
      prospectiveInvestigationsCount: k09.prospectiveInvestigations.length,
      prospectiveLocksVerified: k09.prospectiveInvestigations.every((p) => p.immutableRecordLocked),
      analyticalTemporalWindowsCount: k09.analyticalTemporalWindows.length,
    },
  };
}

export function evaluateDev07K08K09Pipeline(
  input: EvaluateDev07K08K09Input
): K08K09CombinedPackageResult {
  const totalStart = nowMs();
  const { k01ToK07Bundle, q07q08Output, options = {} } = input;

  const referenceDateIso =
    options.referenceDateIso ??
    k01ToK07Bundle.k01Repository.temporalEvidence.find((e) => e.referenceDateIso)?.referenceDateIso ??
    '2026-11-27';
  const targetUtcIso =
    options.targetUtcIso ??
    (referenceDateIso.includes('T')
      ? referenceDateIso
      : `${referenceDateIso.slice(0, 10)}T12:00:00.000Z`);
  const dashaYearConventionDays = options.dashaYearConventionDays ?? 365.24219;

  const { natalCacheIdentityHash, temporalCacheIdentityHash } = computeDev07SplitCacheKeys({
    k01ToK07Bundle,
    q07q08Output,
    referenceDateIso,
    targetUtcIso,
    dashaYearConventionDays,
    transitSnapshot: options.transitSnapshot,
  });

  // Stage 1: K08 Natal Deliverability (Cache-reusable across referenceDateIso changes)
  let k08CoreMs = 0;
  let k08CompleteMs = 0;
  let natalReusedFromCache = false;
  let k08Deliverability: K08CompleteDeliverabilityResult;

  if (
    options.cachedK08Result &&
    options.cachedK08Result.sourceInputFingerprint === k01ToK07Bundle.sourceInputFingerprint
  ) {
    k08Deliverability = options.cachedK08Result;
    natalReusedFromCache = true;
  } else {
    const t0 = nowMs();
    const core = evaluateK08CoreDeliverability({
      k01ToK07: k01ToK07Bundle,
      q07q08: q07q08Output,
    });
    k08CoreMs = Number((nowMs() - t0).toFixed(3));

    const t1 = nowMs();
    k08Deliverability = evaluateK08Complete({
      k01ToK07: k01ToK07Bundle,
      q07q08: q07q08Output,
      coreResult: core,
      contextMetadata: options.contextMetadata ?? null,
      productionLean: options.productionLean,
      laboratoryActive: options.laboratoryActive,
    });
    k08CompleteMs = Number((nowMs() - t1).toFixed(3));
  }

  // Stage 2: K09 Temporal Intelligence (Dynamic for referenceDateIso & targetUtcIso)
  const t2 = nowMs();
  const chronologyResult = evaluateK09ChronologyAndActivation({
    k01ToK07: k01ToK07Bundle,
    q07q08: q07q08Output,
    k08Complete: k08Deliverability,
    referenceDateIso,
    targetUtcIso,
    dashaYearConventionDays,
  });
  const k09ChronologyMs = Number((nowMs() - t2).toFixed(3));

  const t3 = nowMs();
  const k09TemporalIntelligence = evaluateK09Complete({
    k01ToK07: k01ToK07Bundle,
    q07q08: q07q08Output,
    k08Complete: k08Deliverability,
    referenceDateIso,
    targetUtcIso,
    dashaYearConventionDays,
    chronologyResult,
    transitSnapshot: options.transitSnapshot ?? null,
    historicalAnchors: options.historicalAnchors,
    prospectiveRecords: options.prospectiveRecords,
    scenarioTimeOffsetsMinutes: options.scenarioTimeOffsetsMinutes,
    contextMetadata: options.contextMetadata ?? null,
    productionLean: options.productionLean,
    laboratoryActive: options.laboratoryActive,
  });
  const k09CompleteMs = Number((nowMs() - t3).toFixed(3));
  const totalDurationMs = Number((nowMs() - totalStart).toFixed(3));

  const r05Snap = getR05RegistrySnapshot();
  const r06Snap = getR06RegistrySnapshot();

  const partialPkg: Omit<K08K09CombinedPackageResult, 'productBridges'> = {
    schemaVersion: K08_K09_SCHEMA_VERSION,
    pipelineVersion: K08_K09_PIPELINE_VERSION,
    chartVersion: k08Deliverability.chartVersion,
    sourceInputFingerprint: k01ToK07Bundle.sourceInputFingerprint,
    referenceDateIso: k09TemporalIntelligence.referenceDateIso,
    targetUtcIso: k09TemporalIntelligence.targetUtcIso,
    natalCacheIdentityHash,
    temporalCacheIdentityHash,
    natalReusedFromCache,
    canonicalUniversalDeliverabilityScore: null,
    canonicalUniversalActivationScore: null,
    compositeAuthorized: false,
    empiricalStatus: 'not_validated',
    k08Deliverability,
    k09TemporalIntelligence,
    stageTelemetry: {
      k08CoreMs,
      k08CompleteMs,
      k09ChronologyMs,
      k09CompleteMs,
      totalDurationMs,
    },
    sharedMetadata: {
      natalImmutabilityVerified: k09TemporalIntelligence.natalImmutabilityVerified,
      upstreamImmutabilityVerified: k09TemporalIntelligence.upstreamImmutabilityVerified,
      k08PreHash: k09TemporalIntelligence.k08PreHash,
      k08PostHash: k09TemporalIntelligence.k08PostHash,
      upstreamPreHash: k09TemporalIntelligence.upstreamPreHash,
      upstreamPostHash: k09TemporalIntelligence.upstreamPostHash,
      zeroNodeBuiltins: true,
      zeroLlmCalls: true,
      zeroLiveApiCalls: true,
      zeroDatabaseWrites: true,
      r05RulesCount: r05Snap.totalRules,
      r06RulesCount: r06Snap.totalRules,
      k08LawsCount: Object.keys(K08_GOVERNING_LAWS_CATALOG).length,
      k09LawsCount: Object.keys(K09_GOVERNING_LAWS_CATALOG).length,
      k08ProductsCount: K08_BACKEND_PRODUCT_IDS.length,
      k09ProductsCount: K09_BACKEND_PRODUCT_IDS.length,
      k08ThreeTierByteSizes: k08Deliverability.threeTierOutputs.byteSizes,
      k09ThreeTierByteSizes: k09TemporalIntelligence.threeTierOutputs.byteSizes,
      ephemerisCapabilityDisclosureTags:
        k09TemporalIntelligence.ephemerisCapabilities.capabilityDisclosureTags,
    },
  };

  const productBridges = {
    CHART_INTELLIGENCE_3_0: resolveDev07ProductBridge('CHART_INTELLIGENCE_3_0', partialPkg),
    TIMING_INTELLIGENCE_3_0: resolveDev07ProductBridge('TIMING_INTELLIGENCE_3_0', partialPkg),
    ASTROLOGER_METHODOLOGY_GROUNDING: resolveDev07ProductBridge(
      'ASTROLOGER_METHODOLOGY_GROUNDING',
      partialPkg
    ),
    ANALYTICAL_REPORTS_ENGINE: resolveDev07ProductBridge('ANALYTICAL_REPORTS_ENGINE', partialPkg),
  } satisfies Record<Dev07ProductBridgeId, Dev07ProductBridgeView>;

  return {
    ...partialPkg,
    productBridges,
  };
}
