/**
 * Chart Intelligence (DEV08-B) — Deterministic Pipeline Orchestrator
 *
 * Executes the non-destructive V2 + Canonical Strength + K01–K09 + Q01–Q08 pipeline
 * over a bridged saved profile (`SavedProfileBridgeInput`), preserving split natal/temporal
 * caching so K08 natal deliverability never recomputes or mutates when `targetDateIso` changes.
 *
 * Pure TypeScript / Web-standard module (zero Node built-ins; Cloudflare Workers safe).
 */

import {
  buildAnalyticalKernelK03K04Bundle,
  evaluateDev07K08K09Pipeline,
  evaluateK05ToK07FromK04Bundle,
  evaluateQ01FromK07Bundle,
  evaluateQ02FromQ01AndK07,
  evaluateQ03Q04CombinedPackage,
  evaluateQ05Q06CombinedPackage,
  evaluateQ07Q08CombinedPackage,
  type AnalyticalKernelK01ToK07Bundle,
  type ExternalTransitPlanetSnapshot,
  type K08CompleteDeliverabilityResult,
  type K08K09CombinedPackageResult,
  type K09CompleteTemporalResult,
  type PlanetaryStateSubjectName,
  type Q01FullDiagnosticOutput,
  type Q02FullDiagnosticOutput,
  type Q03FullDiagnosticOutput,
  type Q04FullDiagnosticOutput,
  type Q05Q06CombinedPackageResult,
  type Q07Q08CombinedPackageResult,
  type T01TemporalFoundationResult,
  type T02PeriodIntelligenceResult,
  type T03TransitEngineResult,
  type T04ActivationEngineResult,
  type T05DynamicDomainsAndPhasesResult,
  type T06ConvergenceEngineResult,
  type T07WindowsAndPursuitResult,
  type T08TemporalAdjudicationResult,
} from '../analyticalKernel';
import { isKernelInvariantChecksEnabled, sha256Hex } from '../analyticalKernel/lineage';
import { buildSharedMultiInstantForwardEphemerisStub } from '../analyticalKernel/transitEphemerisSeries';
import { computeDeterministicSiderealPlanets, type PlanetPosition } from '../jyotishMath';
import { prepareLayerCAnalyticalInput, type LayerCAnalyticalInput } from '../v2Engine/layerCContract';
import type { CompiledV2FoundationalChartResult } from '../v2Engine/types';
import {
  bridgeSavedProfileToV2Chart,
  computeProfileAnalyticalRevisions,
  resolveProfileAnalyticalUpdatedAt,
  type ProfileBridgeResult,
  type SavedProfileBridgeInput,
} from './profileBridge';
import {
  resolveT01ToT08Pipeline,
  type T01ToT08ProvenanceDisclosure,
} from './temporalT01ToT08Resolver';
import type { NatalTemporalCore } from './types';

export const CHART_INTELLIGENCE_BUNDLE_VERSION = 'chart_intelligence.dev08b.1.3' as const;

export interface ChartIntelligenceNatalBundle {
  engineBundleVersion: typeof CHART_INTELLIGENCE_BUNDLE_VERSION;
  profileId: string;
  profileUpdatedAt: string;
  birthInputRevision?: string | null;
  chartInputRevision?: string | null;
  natalCacheIdentityHash: string;
  bridge: ProfileBridgeResult;
  compiledChart: CompiledV2FoundationalChartResult | null;
  layerCInput: LayerCAnalyticalInput | null;
  k01ToK07: AnalyticalKernelK01ToK07Bundle | null;
  q01: Q01FullDiagnosticOutput | null;
  q02: Q02FullDiagnosticOutput | null;
  q03: Q03FullDiagnosticOutput | null;
  q04: Q04FullDiagnosticOutput | null;
  q05q06: Q05Q06CombinedPackageResult | null;
  q07q08: Q07Q08CombinedPackageResult | null;
  k08: K08CompleteDeliverabilityResult | null;
  computedAtUtc: string;
  /** True when rehydrated from persisted `NatalTemporalCore` rather than full natal pipeline. */
  isCoreRehydrated?: boolean;
  /** True when verbose intermediate/debug structures were pruned under `productionLean`. */
  prunedForProductionLean?: boolean;
}

export type NatalPipelineObserver = (event: {
  profileId: string;
  engineBundleVersion: string;
  productionLean: boolean;
}) => void;

let natalPipelineObserver: NatalPipelineObserver | null = null;

/**
 * Registers an optional read-only observer invoked whenever `runChartIntelligenceNatalPipeline`
 * actually executes (used by offline budget & snapshot-isolation verification suites).
 */
export function setNatalPipelineObserverForTest(observer: NatalPipelineObserver | null): void {
  natalPipelineObserver = observer;
}

export interface ChartIntelligenceEngineResult extends ChartIntelligenceNatalBundle {
  k09: K09CompleteTemporalResult | null;
  k08k09: K08K09CombinedPackageResult | null;
  t01: T01TemporalFoundationResult | null;
  t02: T02PeriodIntelligenceResult | null;
  t03: T03TransitEngineResult | null;
  t04: T04ActivationEngineResult | null;
  t05: T05DynamicDomainsAndPhasesResult | null;
  t06: T06ConvergenceEngineResult | null;
  t07: T07WindowsAndPursuitResult | null;
  t08: T08TemporalAdjudicationResult | null;
  t01ToT08Provenance: T01ToT08ProvenanceDisclosure | null;
  temporalCacheIdentityHash: string;
  natalReusedFromCache: boolean;
  targetDateIso: string;
  targetUtcIso: string;
}

export function normalizeTargetDateIso(raw?: string | null): string {
  const trimmed = String(raw || '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return trimmed;
  }
  return new Date().toISOString().slice(0, 10);
}

/**
 * Builds a deterministic Sidereal Lahiri transit snapshot for `targetDateIso`
 * compatible with K09's `ExternalTransitPlanetSnapshot`. When daily transits
 * are supplied (e.g., from `getOrFetchDailyTransits` for today), preserves
 * their exact longitudes and infers 1-day motion deltas offline.
 */
export function buildDeterministicTransitSnapshotForDate(
  targetDateIso: string,
  suppliedPlanets?: readonly PlanetPosition[] | null
): Partial<Record<PlanetaryStateSubjectName, ExternalTransitPlanetSnapshot>> {
  const dateIso = normalizeTargetDateIso(targetDateIso);
  const hasSuppliedPlanets = Boolean(suppliedPlanets && suppliedPlanets.length > 0);
  const detBasePlanets = computeDeterministicSiderealPlanets(dateIso);
  const basePlanets = hasSuppliedPlanets ? suppliedPlanets! : detBasePlanets;
  const detBaseByName = new Map(detBasePlanets.map((p) => [p.name, p]));

  // Compute +1 day deterministic positions for daily speed / retrograde approximation
  // Always pair nextDayPlanets with detBasePlanets (same ephemeris source) to avoid
  // cross-provider offsets flipping retrograde/prograde signs on slow planets.
  const baseMs = Date.parse(`${dateIso}T12:00:00.000Z`);
  const nextDateIso = Number.isFinite(baseMs)
    ? new Date(baseMs + 86_400_000).toISOString().slice(0, 10)
    : dateIso;
  const nextDayPlanets = computeDeterministicSiderealPlanets(nextDateIso);
  const nextByName = new Map(nextDayPlanets.map((p) => [p.name, p]));

  const snapshot: Partial<Record<PlanetaryStateSubjectName, ExternalTransitPlanetSnapshot>> = {};
  const validSubjects = new Set<PlanetaryStateSubjectName>([
    'Sun',
    'Moon',
    'Mars',
    'Mercury',
    'Jupiter',
    'Venus',
    'Saturn',
    'Rahu',
    'Ketu',
  ]);

  for (const planet of basePlanets) {
    const name = planet.name as PlanetaryStateSubjectName;
    if (!validSubjects.has(name)) continue;

    const detBase = detBaseByName.get(planet.name);
    const nextPlanet = nextByName.get(planet.name);
    let dailyMotionDegPerDay: number | undefined;
    if (nextPlanet && detBase) {
      let diff = nextPlanet.longitude - detBase.longitude;
      if (diff > 180) diff -= 360;
      if (diff < -180) diff += 360;
      dailyMotionDegPerDay = Number(diff.toFixed(4));
    }

    snapshot[name] = {
      longitudeDeg: Number(planet.longitude),
      dailyMotionDegPerDay,
      isRetrograde: Boolean(planet.isRetrograde),
    };
  }

  return snapshot;
}

/**
 * Stage 1 (Natal Cache Scope): Bridges saved profile -> V2 + Canonical Strength
 * -> K01–K07 -> Q01–Q08 -> K08 Natal Deliverability.
 * Strictly invariant across `targetDateIso` changes.
 */
export function runChartIntelligenceNatalPipeline(
  profile: SavedProfileBridgeInput,
  options?: {
    productionLean?: boolean;
    laboratoryActive?: boolean;
  }
): ChartIntelligenceNatalBundle {
  const invariantChecks = isKernelInvariantChecksEnabled();
  const productionLean = options?.productionLean ?? !invariantChecks;
  const laboratoryActive = options?.laboratoryActive ?? invariantChecks;
  natalPipelineObserver?.({
    profileId: profile.id,
    engineBundleVersion: CHART_INTELLIGENCE_BUNDLE_VERSION,
    productionLean,
  });
  const computedAtUtc = new Date().toISOString();
  const revisions = computeProfileAnalyticalRevisions(profile);
  const bridge = bridgeSavedProfileToV2Chart(profile);
  const compiledChart = bridge.compiledFoundationalChart;

  if (!compiledChart) {
    const fallbackHash = sha256Hex(
      JSON.stringify({
        version: CHART_INTELLIGENCE_BUNDLE_VERSION,
        profileId: profile.id,
        birthInputRevision: revisions.birthInputRevision,
        chartInputRevision: revisions.chartInputRevision,
        status: bridge.bridgeReport.bridgeStatus,
        missingInputs: bridge.bridgeReport.missingInputs,
      })
    );
    return {
      engineBundleVersion: CHART_INTELLIGENCE_BUNDLE_VERSION,
      profileId: profile.id,
      profileUpdatedAt: resolveProfileAnalyticalUpdatedAt(profile),
      birthInputRevision: revisions.birthInputRevision,
      chartInputRevision: revisions.chartInputRevision,
      natalCacheIdentityHash: fallbackHash,
      bridge,
      compiledChart: null,
      layerCInput: null,
      k01ToK07: null,
      q01: null,
      q02: null,
      q03: null,
      q04: null,
      q05q06: null,
      q07q08: null,
      k08: null,
      computedAtUtc,
    };
  }

  const isProductionPruned = productionLean && !laboratoryActive && !invariantChecks;

  let layerCInput: LayerCAnalyticalInput | null = prepareLayerCAnalyticalInput(compiledChart);
  const baselineReferenceDateIso = layerCInput.referenceDateTiming?.referenceDateIso ?? '2026-01-01';
  let k01ToK04Bundle: ReturnType<typeof buildAnalyticalKernelK03K04Bundle> | null =
    buildAnalyticalKernelK03K04Bundle(layerCInput, {
      productionLean,
      laboratoryActive,
    });
  if (isProductionPruned) {
    // Release raw LayerC handoff immediately once K01-K04 & baseline reference date are captured
    layerCInput = null;
  }
  const k01ToK07 = evaluateK05ToK07FromK04Bundle(k01ToK04Bundle, {
    productionLean,
    laboratoryActive,
  });
  if (isProductionPruned) {
    // Release K01-K04 intermediate bundle immediately after K05-K07 completes
    k01ToK04Bundle = null;
  }
  let q01: Q01FullDiagnosticOutput | null = evaluateQ01FromK07Bundle(k01ToK07, {
    productionLean,
    laboratoryActive,
  });
  const q02 = evaluateQ02FromQ01AndK07({
    k01ToK07Bundle: k01ToK07,
    q01Output: q01,
    productionLean,
    laboratoryActive,
  });
  let combinedQ03Q04: ReturnType<typeof evaluateQ03Q04CombinedPackage> | null =
    evaluateQ03Q04CombinedPackage(k01ToK07, q02, {
      q03Options: { angularUncertaintyEnvelopeDeg: 0.1, productionLean, laboratoryActive },
      q04Options: { productionLean, laboratoryActive },
    });
  const q03 = combinedQ03Q04.q03.diagnostic;
  const q04 = combinedQ03Q04.q04.diagnostic;
  if (isProductionPruned) {
    // Release combined Q03/Q04 wrapper immediately after extracting q03 and q04 diagnostics
    combinedQ03Q04 = null;
  }

  const q05q06 = evaluateQ05Q06CombinedPackage(k01ToK07, q02, q03, q04, {
    productionLean,
    laboratoryActive,
  });
  const q07q08 = evaluateQ07Q08CombinedPackage({
    k01ToK07Bundle: k01ToK07,
    q02Output: q02,
    q01Output: q01,
    q03Output: q03,
    q04Output: q04,
    q05q06Output: q05q06,
    options: {
      birthInstant: bridge.instant,
      scenarios: {
        budget: { maxScenarios: 20 },
      },
      productionLean,
      laboratoryActive,
    },
  });

  if (isProductionPruned) {
    // Release q01 (0 post-Q08 readers) before K08 allocation begins
    q01 = null;
  }

  // Compute K08 once using a neutral baseline instant; K08 enforces independentFromTemporalDasha: true
  let baselineK08K09: K08K09CombinedPackageResult | null = evaluateDev07K08K09Pipeline({
    k01ToK07Bundle: k01ToK07,
    q07q08Output: q07q08,
    options: {
      referenceDateIso: baselineReferenceDateIso,
      productionLean,
      laboratoryActive,
    },
  });
  const k08 = baselineK08K09.k08Deliverability;
  const k08NatalHash = baselineK08K09.natalCacheIdentityHash;
  if (isProductionPruned) {
    // Release K08+stub wrapper immediately after extracting K08 deliverability
    baselineK08K09 = null;
  }

  const natalCacheIdentityHash = sha256Hex(
    JSON.stringify({
      version: CHART_INTELLIGENCE_BUNDLE_VERSION,
      k08NatalHash,
      q07q08Hash: q07q08.cacheIdentityHash,
      bridgeStatus: bridge.bridgeReport.bridgeStatus,
      canonicalStrengthStatus: bridge.bridgeReport.canonicalStrengthStatus,
    })
  );

  if (isProductionPruned) {
    // Prune verbose pre-K08 intermediates via lexical reference release
    pruneNatalBundleIntermediatesForProductionLean(k01ToK07, q07q08);
  }

  return {
    engineBundleVersion: CHART_INTELLIGENCE_BUNDLE_VERSION,
    profileId: profile.id,
    profileUpdatedAt: resolveProfileAnalyticalUpdatedAt(profile),
    birthInputRevision: revisions.birthInputRevision,
    chartInputRevision: revisions.chartInputRevision,
    natalCacheIdentityHash,
    bridge,
    compiledChart,
    layerCInput,
    k01ToK07,
    q01,
    q02,
    q03,
    q04,
    q05q06,
    q07q08,
    k08,
    computedAtUtc,
    prunedForProductionLean: isProductionPruned,
  };
}

function pruneNatalBundleIntermediatesForProductionLean(
  k01ToK07: AnalyticalKernelK01ToK07Bundle,
  q07q08: Q07Q08CombinedPackageResult
): void {
  const k01Mutable = k01ToK07 as unknown as Record<string, unknown>;
  k01Mutable.enrichmentProjection = null;
  k01Mutable.k03RelationalContextBridge = null;
  k01Mutable.k03Pass1Authority = {
    relationalContextApplied: false,
    cearRecords: [],
  };

  const k02State = k01ToK07.k02State as unknown as Record<string, unknown>;
  k02State.k02ImpactContracts = null;
  k02State.phiReadyProjection = null;
  k02State.nodalProfiles = {};
  k02State.ascendantProfile = null;
  k02State.ruleRegistrySnapshot = null;

  const k03Auth = k01ToK07.k03Authority;
  k03Auth.exclusionAndLimitationRecords = [];
  k03Auth.ruleExecutionTraces = [];
  (k03Auth as unknown as Record<string, unknown>).r04RegistrySnapshot = {
    totalRules: 0,
    rules: [],
  };
  k03Auth.cearRecords = k03Auth.cearRecords.map((rec) => ({
    authorityRecordId: rec.authorityRecordId,
    evidenceId: rec.evidenceId,
    objectiveId: rec.objectiveId,
    propositionRef: rec.propositionRef,
    applicableMethodology: rec.applicableMethodology,
    applicableChartFrame: rec.applicableChartFrame,
    authorityClassification: rec.authorityClassification,
    qualificationStatus: rec.qualificationStatus,
    subject: rec.subject,
    verificationStatus: rec.verificationStatus,
    limitingConditions: rec.limitingConditions,
    relatedEntities: rec.relatedEntities,
  })) as unknown as typeof k03Auth.cearRecords;

  const nigMutable = k01ToK07.k04Relational.nig as unknown as Record<string, unknown>;
  nigMutable.edgesById = {};
  nigMutable.incomingEdgeIdsByEntity = {};
  nigMutable.outgoingEdgeIdsByEntity = {};
  nigMutable.projections = {};
  nigMutable.projectionsByFrame = {};
  nigMutable.edgeIdsByFrame = {};
  nigMutable.edgeIdsByFamily = {};

  const q07q08Mutable = q07q08 as unknown as Record<string, unknown>;
  q07q08Mutable.q07Baseline = null;
  const q07q08Forensic = q07q08.expandedForensic as unknown as Record<string, unknown>;
  q07q08Forensic.q07Baseline = null;
  q07q08Forensic.q07WithOverlay = null;
  q07q08Forensic.projections = null;
  q07q08Forensic.governanceSnapshot = null;
  const sharedMeta = q07q08.sharedMetadata as unknown as Record<string, unknown>;
  sharedMeta.modelApprovalRegister = null;
  sharedMeta.carryForwardRegister = null;
  sharedMeta.canonicalStrengthIssueRegister = null;
  sharedMeta.governingLawsRegistry = {};
  sharedMeta.acceptanceCriteriaRegistry = {};

  const eldRecords =
    q07q08.q08DependabilityAndScenarios.evidenceLineageDependability?.recordsByFindingId;
  if (eldRecords && typeof eldRecords === 'object') {
    for (const [fid, rec] of Object.entries(eldRecords)) {
      if (!rec) continue;
      (eldRecords as Record<string, unknown>)[fid] = {
        indexFamily: rec.indexFamily,
        lineageTrustCeiling: rec.lineageTrustCeiling,
      };
    }
  }
}

/**
 * Stage 2 (Temporal Cache Scope): Runs K09 Chronology, Transits, Convergence & ATW overlay
 * reusing cached K08 (`cachedK08Result`) without mutating any natal layer.
 */
export function runChartIntelligenceTemporalStage(
  natalBundle: ChartIntelligenceNatalBundle,
  options?: {
    targetDateIso?: string;
    targetUtcIso?: string;
    ianaTimezone?: string;
    transitSnapshot?: Partial<Record<PlanetaryStateSubjectName, ExternalTransitPlanetSnapshot>> | null;
    suppliedDailyPlanets?: readonly PlanetPosition[] | null;
    suppliedProviderSource?: string | null;
    suppliedTransitSource?: 'provider_api' | 'deterministic_fallback' | null;
    suppliedReferenceUtcIso?: string | null;
    productionLean?: boolean;
    laboratoryActive?: boolean;
  }
): ChartIntelligenceEngineResult {
  const targetDateIso = normalizeTargetDateIso(options?.targetDateIso);
  const targetUtcIso = options?.targetUtcIso || `${targetDateIso}T12:00:00.000Z`;
  const invariantChecks = isKernelInvariantChecksEnabled();
  const productionLean =
    options?.productionLean ??
    (natalBundle.prunedForProductionLean !== undefined
      ? Boolean(natalBundle.prunedForProductionLean)
      : !invariantChecks);
  const laboratoryActive =
    options?.laboratoryActive ??
    (natalBundle.prunedForProductionLean !== undefined
      ? !natalBundle.prunedForProductionLean
      : invariantChecks);

  if (!natalBundle.k01ToK07 || !natalBundle.q07q08 || !natalBundle.k08) {
    const temporalCacheIdentityHash = sha256Hex(
      JSON.stringify({
        natalCacheIdentityHash: natalBundle.natalCacheIdentityHash,
        targetDateIso,
        targetUtcIso,
        insufficient: true,
      })
    );
    return {
      ...natalBundle,
      k09: null,
      k08k09: null,
      t01: null,
      t02: null,
      t03: null,
      t04: null,
      t05: null,
      t06: null,
      t07: null,
      t08: null,
      t01ToT08Provenance: null,
      temporalCacheIdentityHash,
      natalReusedFromCache: false,
      targetDateIso,
      targetUtcIso,
    };
  }

  let transitSnapshot:
    | Partial<Record<PlanetaryStateSubjectName, ExternalTransitPlanetSnapshot>>
    | null =
    options?.transitSnapshot ??
    buildDeterministicTransitSnapshotForDate(targetDateIso, options?.suppliedDailyPlanets);

  const k08k09 = evaluateDev07K08K09Pipeline({
    k01ToK07Bundle: natalBundle.k01ToK07,
    q07q08Output: natalBundle.q07q08,
    options: {
      referenceDateIso: targetDateIso,
      targetUtcIso,
      transitSnapshot,
      cachedK08Result: natalBundle.k08,
      productionLean,
      laboratoryActive,
    },
  });
  if (productionLean && !laboratoryActive && !invariantChecks) {
    transitSnapshot = null;
  }

  const birthNodeConv =
    natalBundle.k01ToK07.k01Repository.sourceChart.canonicalBirthInstant.input.nodeConvention === 'true'
      ? 'true'
      : 'mean';
  const sharedForwardStub = buildSharedMultiInstantForwardEphemerisStub(targetDateIso, {
    nodeConvention: birthNodeConv,
    suppliedDay0Planets: options?.suppliedDailyPlanets,
    suppliedProviderSource: options?.suppliedProviderSource,
  });

  const t01ToT08 = resolveT01ToT08Pipeline({
    k01ToK07: natalBundle.k01ToK07,
    q07q08: natalBundle.q07q08,
    k08: k08k09.k08Deliverability,
    k09: k08k09.k09TemporalIntelligence,
    referenceDateIso: targetDateIso,
    targetUtcIso,
    ianaTimezone: options?.ianaTimezone,
    ephemerisSeriesStub: sharedForwardStub,
    suppliedDailyPlanets: options?.suppliedDailyPlanets,
    suppliedProviderSource: options?.suppliedProviderSource,
    suppliedTransitSource: options?.suppliedTransitSource,
    suppliedReferenceUtcIso: options?.suppliedReferenceUtcIso,
    domainId: 'career',
  });

  return {
    ...natalBundle,
    k08: k08k09.k08Deliverability,
    k09: k08k09.k09TemporalIntelligence,
    k08k09,
    t01: t01ToT08.t01,
    t02: t01ToT08.t02,
    t03: t01ToT08.t03,
    t04: t01ToT08.t04,
    t05: t01ToT08.t05,
    t06: t01ToT08.t06,
    t07: t01ToT08.t07,
    t08: t01ToT08.t08,
    t01ToT08Provenance: t01ToT08.provenance,
    temporalCacheIdentityHash: k08k09.temporalCacheIdentityHash,
    natalReusedFromCache: k08k09.natalReusedFromCache,
    targetDateIso,
    targetUtcIso,
  };
}

const CORE_NATAL_EVIDENCE_CODES = new Set([
  'VIMSHOTTARI_NATAL_MAHADASHA',
  'VIMSHOTTARI_BIRTH_BALANCE',
  'ALTERNATIVE_DASHA_NATAL_TIMELINE',
  'VEDIC_D1_PLANET_LONGITUDE',
  'VEDIC_D1_ASCENDANT_LONGITUDE',
]);

const CORE_PLANET_LOWER = ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn', 'rahu', 'ketu'];

const CORE_SUBJECT_WHITELIST = new Set([
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
  'Rahu',
  'Ketu',
  'Ascendant',
]);

function padArrayToLength<T>(prefix: readonly T[], targetLength: number, sentinel: T): T[] {
  const len = Math.max(prefix.length, targetLength);
  const out = new Array<T>(len);
  for (let i = 0; i < prefix.length; i++) {
    out[i] = prefix[i];
  }
  for (let i = prefix.length; i < len; i++) {
    out[i] = sentinel;
  }
  return out;
}

/**
 * Extracts a compact (< 250 KB) `NatalTemporalCore` containing strictly the
 * deterministic natal fields needed by `K09`, `T01–T08`, `domains`/`temporal`
 * slice projection, and `TimingRadar` without storing `k01ToK07` (~27 MB) or
 * `q07q08` (~11 MB).
 */
export function extractNatalTemporalCore(
  natalBundle: ChartIntelligenceNatalBundle
): NatalTemporalCore | null {
  if (!natalBundle.k01ToK07 || !natalBundle.q07q08 || !natalBundle.k08) {
    return null;
  }

  const k01 = natalBundle.k01ToK07.k01Repository;
  const k02 = natalBundle.k01ToK07.k02State;
  const k03 = natalBundle.k01ToK07.k03Authority;
  const k04 = natalBundle.k01ToK07.k04Relational;
  const k05 = natalBundle.k01ToK07.k05Interaction;
  const k06 = natalBundle.k01ToK07.k06Structural;
  const k07 = natalBundle.k01ToK07.k07Conflict;
  const k08 = natalBundle.k08;
  const q08 = natalBundle.q07q08.q08DependabilityAndScenarios;

  const vedicPlanets =
    natalBundle.compiledChart?.layerBMaster.frames.vedicLahiri.data?.planets ?? [];
  const ascPlanet = vedicPlanets.find((p) => String(p.name) === 'Ascendant');
  const moonPlanet = vedicPlanets.find((p) => String(p.name) === 'Moon');
  const ascendantSign = String(
    ascPlanet?.sign || natalBundle.q03?.focusedConsumption.ascendantSign || 'Aries'
  );
  const moonSign = String(moonPlanet?.sign || 'Aries');

  const k01ById = new Map(k01.natalEvidence.map((e) => [e.evidenceId, e]));
  const parentsByChild = new Map<string, string[]>();
  for (const edge of k01.lineageGraph.edges) {
    const arr = parentsByChild.get(edge.childEvidenceId) ?? [];
    if (!arr.includes(edge.parentEvidenceId)) arr.push(edge.parentEvidenceId);
    parentsByChild.set(edge.childEvidenceId, arr);
  }

  // Collect all evidenceIds referenced by K10 findings (top-2 resps per planet + phi)
  const k10SeedEvidenceIds = new Set<string>();
  for (const list of Object.values(k08.responsibilityProfilesByPlanet)) {
    for (const r of (list ?? []).slice(0, 2)) {
      for (const id of r.sourceEvidenceIds ?? []) k10SeedEvidenceIds.add(id);
    }
  }
  for (const p of k02.phiReadyProjections) {
    for (const id of p.deduplicatedEvidenceIds ?? []) k10SeedEvidenceIds.add(id);
    for (const id of p.d9Reinforcement?.sourceEvidenceIds ?? []) k10SeedEvidenceIds.add(id);
  }

  const resolveDirectRootOrigins = (seedId: string): string[] => {
    const roots = new Set<string>();
    const visited = new Set<string>();
    const stack = [seedId];
    while (stack.length > 0) {
      const cur = stack.pop()!;
      if (visited.has(cur)) continue;
      visited.add(cur);
      const parents = parentsByChild.get(cur) ?? k01ById.get(cur)?.lineage?.parentEvidenceIds ?? [];
      const nonChartParents = parents.filter((pid) => {
        const p = k01ById.get(pid);
        return !p || (p.subject.type !== 'chart_instant' && p.observation.code !== 'CANONICAL_BIRTH_INSTANT');
      });
      if (nonChartParents.length === 0) {
        roots.add(cur);
      } else {
        for (const p of nonChartParents) stack.push(p);
      }
    }
    return Array.from(roots).sort();
  };

  const k10RootToChildren = new Map<string, string[]>();
  const k10RootIdsNeeded = new Set<string>();
  for (const seedId of k10SeedEvidenceIds) {
    const roots = resolveDirectRootOrigins(seedId);
    for (const rootId of roots) {
      k10RootIdsNeeded.add(rootId);
      if (rootId !== seedId) {
        const list = k10RootToChildren.get(rootId) ?? [];
        list.push(seedId);
        k10RootToChildren.set(rootId, list);
      }
    }
  }
  const k10LineageByRoot: Array<[string, string[]]> = Array.from(k10RootToChildren.entries());

  const partialOverlapSet = new Set<string>();
  for (const rel of k01.lineageGraph.overlapRelations) {
    if (rel.overlapType === 'partial_mathematical_overlap') {
      if (k10SeedEvidenceIds.has(rel.evidenceIdA)) partialOverlapSet.add(rel.evidenceIdA);
      if (k10SeedEvidenceIds.has(rel.evidenceIdB)) partialOverlapSet.add(rel.evidenceIdB);
    }
  }

  const natalEvidenceCore: Array<Record<string, unknown>> = [];
  const includedEvIds = new Set<string>();
  for (const e of k01.natalEvidence) {
    if (!CORE_NATAL_EVIDENCE_CODES.has(e.observation.code)) continue;
    includedEvIds.add(e.evidenceId);
    natalEvidenceCore.push({
      evidenceId: e.evidenceId,
      family: e.family,
      frame: e.frame,
      subject: { id: e.subject.id, name: e.subject.name, type: e.subject.type },
      observation: { code: e.observation.code },
      measurements: e.measurements,
      lineage: { parentEvidenceIds: [] },
    });
  }
  for (const rootId of k10RootIdsNeeded) {
    if (includedEvIds.has(rootId)) continue;
    const e = k01ById.get(rootId);
    if (!e) continue;
    includedEvIds.add(rootId);
    natalEvidenceCore.push({
      evidenceId: e.evidenceId,
      family: e.family,
      frame: e.frame,
      subject: { id: e.subject.id, name: e.subject.name, type: e.subject.type },
      observation: { code: e.observation.code },
      measurements: [],
      lineage: { parentEvidenceIds: [] },
    });
  }

  const subjectTrust: NatalTemporalCore['k02']['subjectTrust'] = {};
  for (const [subj, state] of Object.entries(k02.subjectStates)) {
    subjectTrust[subj] = state?.overlays?.reliability?.overallTrust ?? null;
  }

  const phiSlim = k02.phiReadyProjections.map((p) => ({
    planet: p.planet,
    d1Integrity: {
      dignityClass: p.d1Integrity.dignityClass,
      sign: p.d1Integrity.sign,
      house: p.d1Integrity.house,
    },
    motionAndConditions: {
      isCombust: p.motionAndConditions.isCombust,
      isRetrograde: p.motionAndConditions.isRetrograde,
      isGandanta: p.motionAndConditions.isGandanta,
    },
    reliabilityCeiling: p.reliabilityCeiling,
    conflictFlags: p.conflictFlags,
    shadbalaRupaRatio: p.shadbalaRupaRatio,
    d9Reinforcement: p.d9Reinforcement,
    deduplicatedEvidenceIds: p.deduplicatedEvidenceIds,
  }));

  const functionalOrientationProfiles: Record<string, Record<string, unknown>> = {};
  for (const [subj, fop] of Object.entries(k03.functionalOrientationProfiles)) {
    if (!fop) continue;
    functionalOrientationProfiles[subj] = {
      subject: fop.subject,
      role: fop.role,
      yogakaraka: fop.yogakaraka,
      conditionalMaraka: fop.conditionalMaraka,
      authorityClassification: fop.authorityClassification,
      directHouseLordships: {
        ruledHouses: fop.directHouseLordships?.ruledHouses ?? [],
      },
    };
  }

  const k04NonEvidenceNodeTuples: Array<[string, string, string, string]> = k04.nig.nodes
    .filter(
      (n) =>
        n.entityType !== 'evidence_object' &&
        (n.chartFrame === 'vedic_lahiri' ||
          n.chartFrame === 'multi_frame_subject' ||
          n.entityType === 'configuration')
    )
    .map((n) => [n.entityId, n.entityType, n.chartFrame, n.label]);
  const k04VedicEvidenceNodeCount = k04.nig.nodes.filter(
    (n) => n.entityType === 'evidence_object' && n.chartFrame === 'vedic_lahiri'
  ).length;

  const pairCounts = new Map<string, number>();
  const slimEdgeTuples: Array<[string, string, string, string, string]> = [];
  for (const e of k04.nig.edges) {
    const isVedicNeeded =
      e.chartFrame === 'vedic_lahiri' &&
      (e.relationshipType === 'conjunct_in_d1_rashi_sign' ||
        e.relationshipType === 'disposited_by_sign_lord' ||
        e.relationshipType.includes('aspect') ||
        e.relationshipType.includes('drishti'));

    const s = e.sourceEntityId.toLowerCase();
    const t = e.targetEntityId.toLowerCase();
    const ps = CORE_PLANET_LOWER.find((p) => s.includes(p));
    const pt = CORE_PLANET_LOWER.find((p) => t.includes(p));
    let keepForPair = false;
    if (ps && pt) {
      const pairKey = [ps, pt].sort().join('|');
      const cnt = pairCounts.get(pairKey) ?? 0;
      if (cnt < 2) {
        keepForPair = true;
        pairCounts.set(pairKey, cnt + 1);
      }
    }

    if (isVedicNeeded || keepForPair) {
      slimEdgeTuples.push([
        e.relationshipId,
        e.chartFrame,
        e.sourceEntityId,
        e.targetEntityId,
        e.relationshipType,
      ]);
    }
  }

  const targetProfilesList = k05.targetProfiles.list.map((tp) => ({
    entityId: tp.entityId,
    subject: tp.subject,
    d1Sign: tp.d1Sign,
    d1House: tp.d1House,
    d1LongitudeDeg: tp.d1LongitudeDeg,
    directDispositorSubject: tp.directDispositorSubject,
    trustCeiling: tp.trustCeiling,
  }));

  const qualificationEvaluations = k05.qualificationRecords.evaluations
    .filter((ev) => CORE_SUBJECT_WHITELIST.has(ev.targetEntity.id))
    .map((ev) => ({
      qualificationId: ev.qualificationId,
      targetEntity: ev.targetEntity,
      targetProperty: ev.targetProperty,
      combinedResult: ev.combinedResult,
      sourceEvidenceIds: ev.sourceEvidenceIds,
      limitations: ev.limitations,
      formulaKind: ev.formulaKind,
      trustCeiling: ev.trustCeiling,
    }));

  const responsibilityProfilesByPlanet: Record<string, Array<Record<string, unknown>>> = {};
  for (const [planetKey, list] of Object.entries(k08.responsibilityProfilesByPlanet)) {
    responsibilityProfilesByPlanet[planetKey] = (list ?? []).map((r, idx) => ({
      responsibilityId: r.responsibilityId,
      subject: r.subject,
      responsibilityKind: r.responsibilityKind,
      targetFunctionRef: r.targetFunctionRef,
      governedHouseNumber: r.governedHouseNumber,
      methodology: r.methodology,
      chartFrame: r.chartFrame,
      orientation: r.orientation,
      deliverabilityStatus: r.deliverabilityStatus,
      intrinsicCapacitySnapshot: {
        trustCeiling: r.intrinsicCapacitySnapshot?.trustCeiling ?? 'usable',
      },
      operatingConstraints: {
        residualConstraints: r.operatingConstraints?.residualConstraints ?? [],
      },
      dependencyProfile: {
        inTarjanSccCycle: Boolean(r.dependencyProfile?.inTarjanSccCycle),
      },
      divisionalCorroboration: {
        d9Status: r.divisionalCorroboration?.d9Status ?? null,
        d10Status: r.divisionalCorroboration?.d10Status ?? null,
      },
      supportingMechanismRefs: r.supportingMechanismRefs ?? [],
      ruleRefs: idx < 2 ? (r.ruleRefs ?? []) : [],
      sourceEvidenceIds: idx < 2 ? (r.sourceEvidenceIds ?? []) : [],
    }));
  }

  const houseDeliverabilityProfiles: Record<string, Record<string, unknown>> = {};
  for (const [hKey, hp] of Object.entries(k08.houseDeliverabilityProfiles)) {
    houseDeliverabilityProfiles[hKey] = {
      houseNumber: hp.houseNumber,
      houseEntityId: hp.houseEntityId,
      wholeSignName: hp.wholeSignName,
      bhaveshaSubject: hp.bhaveshaSubject,
      deliverabilityStatus: hp.deliverabilityStatus,
      orientation: hp.orientation,
      residualConstraints: hp.residualConstraints,
      sourceEvidenceIds: [],
    };
  }

  const domainDeliverability: Record<string, Record<string, unknown>> = {};
  for (const [dKey, dom] of Object.entries(k08.domainDeliverability)) {
    domainDeliverability[dKey] = {
      domain: dom.domain,
      subfunctions: dom.subfunctions,
      potentialMechanisms: dom.potentialMechanisms,
      supportingArchitectureRefs: dom.supportingArchitectureRefs,
      constrainingArchitectureRefs: dom.constrainingArchitectureRefs,
      functionalDeliverabilitySummary: dom.functionalDeliverabilitySummary,
      structuralResilienceNote: dom.structuralResilienceNote,
      criticalDependencyRefs: dom.criticalDependencyRefs,
      k06OverlapDomains: dom.k06OverlapDomains,
    };
  }

  const functionalExpressionPathways = (k08.functionalExpressionPathways ?? []).map((ep) => ({
    id: ep.id,
    targetFunctionRef: ep.targetFunctionRef,
    architectureKind: ep.architectureKind,
    deliverabilityStatus: ep.deliverabilityStatus,
    participantRefs: ep.participantRefs,
    mandatoryComponentRefs: ep.mandatoryComponentRefs,
    sharedDependencyRefs: ep.sharedDependencyRefs,
    supportingFindingRefs: ep.supportingFindingRefs,
    constrainingFindingRefs: ep.constrainingFindingRefs,
  }));

  const boundaryExposedEntries = q08.boundarySensitivityMap.entries
    .filter((e) => e.classification === 'boundary_exposed')
    .map((e) => ({
      subject: e.subject,
      classification: e.classification,
      boundaryDomain: e.boundaryDomain,
      boundaryMarginDeg: e.boundaryMarginDeg,
      sourceEvidenceIds: e.sourceEvidenceIds,
    }));

  return {
    schemaVersion: 'natal_temporal_core.1.0',
    engineBundleVersion: natalBundle.engineBundleVersion,
    profileId: natalBundle.profileId,
    profileUpdatedAt: natalBundle.profileUpdatedAt,
    birthInputRevision: natalBundle.birthInputRevision ?? null,
    chartInputRevision: natalBundle.chartInputRevision ?? null,
    natalCacheIdentityHash: natalBundle.natalCacheIdentityHash,
    computedAtUtc: natalBundle.computedAtUtc,
    bridgeReport: natalBundle.bridge.bridgeReport,
    ascendantSign,
    moonSign,
    counts: {
      natalEvidenceLength: k01.natalEvidence.length,
      k03CearLength: k03.cearRecords.length,
      k05PmlLength: k05.pml.entries.length,
      k06FindingsLength: k06.findings.length,
      k07CirLength: k07.cirRecords.length,
      q08ScenariosLength: q08.scenarioGeneration.scenarios.length,
      k08ResponsibilitiesLength: k08.planetaryResponsibilityProfiles.length,
    },
    k01: {
      sourceInputFingerprint: natalBundle.k01ToK07.sourceInputFingerprint,
      minimumChartReady: k01.sourceChart.minimumChartReady,
      canonicalBirthInstant: k01.sourceChart.canonicalBirthInstant as unknown as Record<string, unknown>,
      temporalEvidence: k01.temporalEvidence as unknown as Array<Record<string, unknown>>,
      natalEvidenceCore,
      lineageByRoot: k10LineageByRoot,
      partialOverlapEvidenceIds: Array.from(partialOverlapSet),
    },
    k02: {
      ascendantSignD1: k02.ascendantConditionProfile.vedicD1.sign ?? null,
      subjectTrust,
      phiSlim,
    },
    k03: {
      functionalOrientationProfiles,
    },
    k04: {
      chartIdHash: k04.nig.chartIdHash,
      nonEvidenceNodeTuples: k04NonEvidenceNodeTuples,
      vedicEvidenceNodeCount: k04VedicEvidenceNodeCount,
      edgeTuples: slimEdgeTuples,
      configurationParticipants: k04.nig.configurationParticipants as unknown as Array<Record<string, unknown>>,
    },
    k05: {
      targetProfilesList,
      qualificationEvaluations,
    },
    k06: {
      collectivePlanetaryCores: k06.natalStructuralSignature.dependencyArchitecture
        .collectivePlanetaryCores as unknown as Array<Record<string, unknown>>,
    },
    k08: {
      schemaVersion: k08.schemaVersion,
      engineVersion: k08.engineVersion,
      registryVersion: k08.registryVersion,
      chartVersion: k08.chartVersion,
      sourceInputFingerprint: k08.sourceInputFingerprint,
      baselineChartHash: k08.baselineChartHash,
      k08CoreHash: k08.k08CoreHash,
      k08CompleteHash: k08.k08CompleteHash,
      independentFromTemporalDasha: true,
      usagePolicyTier: k08.usagePolicyTier,
      empiricalStatus: k08.empiricalStatus,
      compositeAuthorized: false,
      responsibilityIdOrder: k08.planetaryResponsibilityProfiles.map((r) => r.responsibilityId),
      responsibilityProfilesByPlanet,
      configurationDeliverabilityRecords: k08.configurationDeliverabilityRecords.map((cdr) => ({
        ...cdr,
        sourceEvidenceIds: [],
      })),
      houseDeliverabilityProfiles,
      prerequisiteLedger: k08.prerequisiteLedger as unknown as Record<string, unknown>,
      bottlenecks: k08.bottlenecks as unknown as Array<Record<string, unknown>>,
      dependencyConcentrations: k08.dependencyConcentrations as unknown as Array<Record<string, unknown>>,
      periodLordNatalDossiers: k08.periodLordNatalDossiers as unknown as Record<string, Record<string, unknown>>,
      domainDeliverability,
      domainPlanetMatrix: k08.domainPlanetMatrix as unknown as Array<Record<string, unknown>>,
      functionalExpressionPathways,
      natalDeliverabilitySignature: {
        fingerprints: (k08.natalDeliverabilitySignature?.fingerprints ?? [])
          .filter((f) => f.active)
          .map((f) => ({ fingerprintId: f.fingerprintId, active: true })),
        competingAxesPreserved: (k08.natalDeliverabilitySignature?.competingAxesPreserved ?? [])
          .filter((c) => c.simultaneousCompetingForces)
          .map(() => ({ simultaneousCompetingForces: true })),
      },
      threeTierOutputs: {
        tier1_focused: k08.threeTierOutputs.tier1_focused as unknown as Record<string, unknown>,
        byteSizes: k08.threeTierOutputs.byteSizes,
      },
      lawsEnforced: [...k08.lawsEnforced],
      r05RulesExecuted: [...k08.r05RulesExecuted],
    },
    q07q08: {
      cacheIdentityHash: natalBundle.q07q08.cacheIdentityHash,
      chartVersion: natalBundle.q07q08.chartVersion,
      usagePolicyTier: natalBundle.q07q08.q07ComparativeAndComposite.usagePolicyTier,
      q08RunId: q08.q08RunId,
      bdiProfileId: q08.birthDataIntegrityProfile.profileId,
      plausibleTimeKnown: q08.birthDataIntegrityProfile.plausibleTimeInterval.known,
      boundaryExposedEntries,
      robustCoreProps: Object.values(q08.robustNatalCore?.allPropositionsById ?? {}).map((p) => ({
        subjectEntityId: p.subjectEntityId,
        dependabilityClass: p.dependabilityClass,
        bucket: p.bucket,
      })),
    },
  };
}

/**
 * Rehydrates a minimal in-memory `ChartIntelligenceNatalBundle` from a persisted
 * `NatalTemporalCore` so `K09`, `T01–T08`, `temporal`, `domains`, and `TimingRadar`
 * run identically without `k01ToK07` (27 MB) or `q07q08` (11 MB).
 */
export function rehydrateNatalBundleFromCore(
  core: NatalTemporalCore
): ChartIntelligenceNatalBundle {
  const stubEvidence = {
    evidenceId: '__core_stub__',
    frame: 'none',
    subject: { id: '', name: '', type: 'other' },
    observation: { code: '__CORE_STUB__', category: 'positional', label: '', summary: '' },
    measurements: [],
    sourceDatasets: [],
    verification: {
      computational: 'unverified',
      methodological: 'unverified',
      propagatedTrust: 'blocked',
    },
    lineage: { parentEvidenceIds: [] },
  };
  const stubCear = { evidenceId: '__core_stub__', authorityClassification: 'AC2' };
  const stubCir = {
    conflictId: '__core_stub__',
    propositionRef: '',
    subjects: [],
    primaryConflictFamily: 'CF01',
    relationshipClass: 'CR01',
    issueRegisterRefs: [],
    alignmentAssessment: {},
  };
  const emptyObj = {};

  const natalEvidence = padArrayToLength(
    core.k01.natalEvidenceCore as unknown[],
    core.counts.natalEvidenceLength,
    stubEvidence
  );

  const subjectStates: Record<string, unknown> = {};
  for (const [subj, overallTrust] of Object.entries(core.k02.subjectTrust)) {
    subjectStates[subj] = {
      overlays: {
        reliability: { overallTrust },
      },
    };
  }

  const respMap = core.k08.responsibilityProfilesByPlanet;
  const dedupedResps = new Map<string, Record<string, unknown>>();
  for (const arr of Object.values(respMap)) {
    for (const item of arr) {
      const id = String(item.responsibilityId || '');
      if (id && !dedupedResps.has(id)) {
        dedupedResps.set(id, item);
      }
    }
  }
  const orderedResps: Record<string, unknown>[] = [];
  const seenOrdered = new Set<string>();
  for (const id of core.k08.responsibilityIdOrder ?? []) {
    const item = dedupedResps.get(id);
    if (item) {
      orderedResps.push(item);
      seenOrdered.add(id);
    }
  }
  for (const [id, item] of dedupedResps.entries()) {
    if (!seenOrdered.has(id)) {
      orderedResps.push(item);
    }
  }
  const planetaryResponsibilityProfiles = padArrayToLength(
    orderedResps,
    core.counts.k08ResponsibilitiesLength,
    { responsibilityId: '__core_stub__' }
  );

  const rehydratedK04Nodes = [
    ...(core.k04.nonEvidenceNodeTuples ?? []).map(
      ([entityId, entityType, chartFrame, label]) => ({
        entityId,
        entityType,
        chartFrame,
        label,
      })
    ),
    ...Array.from({ length: core.k04.vedicEvidenceNodeCount ?? 0 }, (_, i) => ({
      entityId: `__core_ev_node_${i}`,
      entityType: 'evidence_object',
      chartFrame: 'vedic_lahiri',
      label: `__core_ev_node_${i}`,
    })),
  ];
  const rehydratedK04NodesById: Record<string, unknown> = {};
  for (const node of rehydratedK04Nodes) {
    rehydratedK04NodesById[node.entityId] = node;
  }

  const rehydratedLineageEdges: Array<{ childEvidenceId: string; parentEvidenceId: string }> = [];
  for (const [rootId, childIds] of core.k01.lineageByRoot ?? []) {
    for (const childId of childIds) {
      rehydratedLineageEdges.push({ childEvidenceId: childId, parentEvidenceId: rootId });
    }
  }

  const rehydratedK04Edges = (core.k04.edgeTuples ?? []).map(
    ([relationshipId, chartFrame, sourceEntityId, targetEntityId, relationshipType]) => ({
      relationshipId,
      chartFrame,
      sourceEntityId,
      targetEntityId,
      relationshipType,
    })
  );

  const k01ToK07 = {
    sourceInputFingerprint: core.k01.sourceInputFingerprint,
    k01Repository: {
      sourceChart: {
        canonicalBirthInstant: core.k01.canonicalBirthInstant,
        minimumChartReady: core.k01.minimumChartReady,
      },
      natalEvidence,
      temporalEvidence: core.k01.temporalEvidence,
      lineageGraph: {
        edges: rehydratedLineageEdges,
        overlapRelations: (core.k01.partialOverlapEvidenceIds ?? []).map((id) => ({
          evidenceIdA: id,
          evidenceIdB: id,
          overlapType: 'partial_mathematical_overlap',
        })),
      },
    },
    k02State: {
      ascendantConditionProfile: {
        vedicD1: { sign: core.k02.ascendantSignD1 },
      },
      subjectStates,
      phiReadyProjections: core.k02.phiSlim,
    },
    k03Authority: {
      functionalOrientationProfiles: core.k03.functionalOrientationProfiles,
      cearRecords: padArrayToLength([], core.counts.k03CearLength, stubCear),
      planetaryAuthorityEnrichment: {},
    },
    k04Relational: {
      nig: {
        chartIdHash: core.k04.chartIdHash,
        nodes: rehydratedK04Nodes,
        nodesById: rehydratedK04NodesById,
        edges: rehydratedK04Edges,
        configurationParticipants: core.k04.configurationParticipants,
      },
    },
    k05Interaction: {
      targetProfiles: {
        list: core.k05.targetProfilesList,
      },
      pml: {
        entries: padArrayToLength([], core.counts.k05PmlLength, emptyObj),
      },
      qualificationRecords: {
        evaluations: core.k05.qualificationEvaluations,
      },
    },
    k06Structural: {
      findings: padArrayToLength([], core.counts.k06FindingsLength, emptyObj),
      natalStructuralSignature: {
        dependencyArchitecture: {
          collectivePlanetaryCores: core.k06.collectivePlanetaryCores,
        },
      },
    },
    k07Conflict: {
      cirRecords: padArrayToLength([], core.counts.k07CirLength, stubCir),
      reconciliationExecutionRecords: [],
    },
  } as unknown as AnalyticalKernelK01ToK07Bundle;

  const q07q08 = {
    cacheIdentityHash: core.q07q08.cacheIdentityHash,
    chartVersion: core.q07q08.chartVersion,
    q07ComparativeAndComposite: {
      usagePolicyTier: core.q07q08.usagePolicyTier,
    },
    q08DependabilityAndScenarios: {
      q08RunId: core.q07q08.q08RunId,
      birthDataIntegrityProfile: {
        profileId: core.q07q08.bdiProfileId,
        plausibleTimeInterval: { known: core.q07q08.plausibleTimeKnown },
      },
      boundarySensitivityMap: {
        entries: core.q07q08.boundaryExposedEntries,
        exposedSubjects: core.q07q08.boundaryExposedEntries.map((e) => String(e.subject || '')),
      },
      scenarioGeneration: {
        scenarios: padArrayToLength([], core.counts.q08ScenariosLength, emptyObj),
      },
      robustNatalCore: {
        allPropositionsById: Object.fromEntries(
          (core.q07q08.robustCoreProps ?? []).map((p, idx) => [String(idx), p])
        ),
      },
    },
  } as unknown as Q07Q08CombinedPackageResult;

  const k08 = {
    ...core.k08,
    planetaryResponsibilityProfiles,
  } as unknown as K08CompleteDeliverabilityResult;

  const compiledChartStub = {
    layerBMaster: {
      frames: {
        vedicLahiri: {
          data: {
            planets: [
              { name: 'Ascendant', sign: core.ascendantSign },
              { name: 'Moon', sign: core.moonSign },
            ],
          },
        },
      },
    },
  } as unknown as CompiledV2FoundationalChartResult;

  const q03Stub = {
    focusedConsumption: {
      ascendantSign: core.ascendantSign,
    },
  } as unknown as Q03FullDiagnosticOutput;

  return {
    engineBundleVersion: CHART_INTELLIGENCE_BUNDLE_VERSION,
    profileId: core.profileId,
    profileUpdatedAt: core.profileUpdatedAt,
    birthInputRevision: core.birthInputRevision ?? null,
    chartInputRevision: core.chartInputRevision ?? null,
    natalCacheIdentityHash: core.natalCacheIdentityHash,
    bridge: {
      bridgeReport: core.bridgeReport,
      compiledFoundationalChart: null,
      instant: {} as ProfileBridgeResult['instant'],
    } as ProfileBridgeResult,
    compiledChart: compiledChartStub,
    layerCInput: null,
    k01ToK07,
    q01: null,
    q02: null,
    q03: q03Stub,
    q04: null,
    q05q06: null,
    q07q08,
    k08,
    computedAtUtc: core.computedAtUtc,
    isCoreRehydrated: true,
  };
}

export function runTemporalStageFromCore(
  core: NatalTemporalCore,
  options?: {
    targetDateIso?: string;
    targetUtcIso?: string;
    ianaTimezone?: string;
    transitSnapshot?: Partial<Record<PlanetaryStateSubjectName, ExternalTransitPlanetSnapshot>> | null;
    suppliedDailyPlanets?: readonly PlanetPosition[] | null;
    suppliedProviderSource?: string | null;
    suppliedTransitSource?: 'provider_api' | 'deterministic_fallback' | null;
    suppliedReferenceUtcIso?: string | null;
  }
): ChartIntelligenceEngineResult {
  const rehydrated = rehydrateNatalBundleFromCore(core);
  return runChartIntelligenceTemporalStage(rehydrated, options);
}
