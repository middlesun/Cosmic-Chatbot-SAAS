/**
 * CosmicCouncil Analytical Toolkit Gateway (DEV10 / Phase P2) — R0–R3 Adapters (82 Interfaces)
 *
 * Implements thin, deterministic adapters across all 8 families (`AT01–AT08`, 82 interfaces)
 * backed by `K01–K10`, `Q01–Q08`, `LayerBMasterChartRecord`, `sliceProjector`, and
 * `lineageResolver` WITHOUT duplicating domain math, running LLM calls, or fabricating missing data.
 *
 * Enforces:
 *  - Progressive Retrieval (`R0` -> `R1` -> `R2` -> `R3`) with cumulative depth layering
 *  - Explicit Ranking Dimension Guard on `rankPlanets` (classical 7 only, ties preserved)
 *  - Separate frame isolation (`vedic_lahiri`, `bhava_chalit`, `kp_placidus`, `western_tropical`)
 *  - Canonical composites strictly `null` (`canonicalCompositesAuthorized: false`)
 *  - Provisional status preservation (`shadbala_major_6`, `bhavabala`, Luminary Cheshta)
 *  - Frozen `EntityRef` (`P4`/`P8`) and `T01TemporalProjectionStub` (`P5`–`P7`) contracts
 *  - Pure TypeScript / Web-standard module (ZERO `node:*` imports; Cloudflare Workers safe)
 */

import {
  buildLocalFallbackTransitEphemerisSeries,
  evaluateK10Adjudication,
  evaluateT01TemporalFoundation,
  evaluateT02PeriodIntelligence,
  evaluateT03TransitEngine,
  evaluateT04ActivationEngine,
  evaluateT05DynamicDomainsAndPhases,
  evaluateT06ConvergenceEngine,
  evaluateT07WindowsAndPursuit,
  evaluateT08TemporalAdjudication,
  K08_DOMAIN_IDS,
  maskHistoricalAnchorsForBlindMode,
  normalizeTransitEphemerisSeriesStub,
  Q02_CLASSICAL_PLANETS,
  Q02_LUNAR_NODES,
  Q03_DIMENSION_IDS,
  Q04_ELIGIBLE_PLANETARY_SUBJECTS,
  Q05_DIMENSION_IDS,
  Q06_DIMENSION_IDS,
  T03_DEFERRED_MECHANISMS_REGISTRY,
  type K08DomainId,
  type K10AdjudicationBundle,
  type K10InvestigationFinding,
  type K10Proposition,
  type PlanetaryStateSubjectName,
  type PropagatedTrustLevel,
  type Q02ClassicalPlanet,
  type Q02LunarNode,
  type Q04PlanetarySubject,
  type T05DynamicDomainsAndPhasesResult,
  type T06ConvergenceEngineResult,
  type T06MethodologicalWindowInput,
  type T07PathwayPrerequisiteInput,
  type T07PracticalConstraintsInput,
  type T07WindowsAndPursuitResult,
  type T08TemporalAdjudicationResult,
} from '../analyticalKernel';
import {
  classifyChartIntelligenceOutput,
  type ChartIntelligenceOutputCategory,
} from '../analyticalKernel/dev08aGovernanceRegistry';
import { sha256Hex } from '../analyticalKernel/lineage';
import {
  buildLineageIndex,
  resolveLineageEntity,
} from '../chartIntelligence/lineageResolver';
import { projectChartIntelligenceSlice } from '../chartIntelligence/sliceProjector';
import type { ChartIntelligenceHouseFrame } from '../chartIntelligence/types';
import {
  getCachedK10Adjudication,
  getCachedT01ToT04Bundle,
  setCachedK10Adjudication,
  setCachedT01ToT04Bundle,
  type CachedT01ToT04DynamicBundle,
} from './cacheManager';
import {
  buildFrozenEntityRef,
  FROZEN_T01_CONTRACT_VERSION,
  type AnalyticalFinding,
  type AnalyticalToolCapabilitySpec,
  type AnalyticalToolRequest,
  type AnalyticalToolResponseStatus,
  type AvailableFollowUpHint,
  type EntityRef,
  type EntityRefKind,
  type ExplicitRankingDimension,
  type ExplorerPillarId,
  type RetrievalDepth,
  type SnapshotBundle,
  type T01TemporalProjectionStub,
  type VerificationMetadata,
} from './types';

export const EXPLICIT_RANKING_DIMENSIONS: readonly ExplicitRankingDimension[] = Object.freeze([
  'shadbala_bphs_ratio',
  'shadbala_total_rupas',
  'bav_natal_bindus',
  'vimshopaka_ratio',
  'pai_direct_influence_count',
  'pai_indirect_reach_count',
  'q02_ph_d01_intrinsic_capacity',
  'q02_ph_d02_positional_integrity',
  'q02_ph_d03_operating_condition',
  'q02_ph_d04_dependency_integrity',
  'q02_ph_d05_divisional_condition',
]);

const EXPLICIT_DIMENSION_SET = new Set<string>(EXPLICIT_RANKING_DIMENSIONS);

const DEPTH_ORDER: Readonly<Record<RetrievalDepth, number>> = {
  R0: 0,
  R1: 1,
  R2: 2,
  R3: 3,
};

export interface AdapterExecutionOutput {
  status: AnalyticalToolResponseStatus;
  data: Record<string, unknown> | null;
  findings: AnalyticalFinding[];
  entityRefs: EntityRef[];
  availableFollowUps: AvailableFollowUpHint[];
  limitations: string[];
  verification: VerificationMetadata;
  evidenceRefsCount: number;
  ruleRefsCount: number;
}

export function normalizeRetrievalDepth(raw?: string | null): RetrievalDepth {
  if (raw === 'R0' || raw === 'R1' || raw === 'R2' || raw === 'R3') {
    return raw;
  }
  return 'R1';
}

export function normalizeHouseFrame(raw?: string | null): ChartIntelligenceHouseFrame {
  if (raw === 'whole_sign' || raw === 'sripati' || raw === 'placidus') {
    return raw;
  }
  if (raw === 'bhava_chalit') return 'sripati';
  if (raw === 'kp_placidus') return 'placidus';
  return 'whole_sign';
}

export function isValidExplicitRankingDimension(raw?: string | null): raw is ExplicitRankingDimension {
  return Boolean(raw && EXPLICIT_DIMENSION_SET.has(raw));
}

function includesDepth(depth: RetrievalDepth, minDepth: RetrievalDepth): boolean {
  return DEPTH_ORDER[depth] >= DEPTH_ORDER[minDepth];
}

function shapeByDepth(
  depth: RetrievalDepth,
  layers: {
    r0: Record<string, unknown>;
    r1?: Record<string, unknown>;
    r2?: Record<string, unknown>;
    r3?: Record<string, unknown>;
  }
): Record<string, unknown> {
  const out: Record<string, unknown> = {
    retrievalDepth: depth,
    ...layers.r0,
  };
  if (includesDepth(depth, 'R1') && layers.r1) {
    Object.assign(out, layers.r1);
  }
  if (includesDepth(depth, 'R2') && layers.r2) {
    Object.assign(out, layers.r2);
  }
  if (includesDepth(depth, 'R3') && layers.r3) {
    Object.assign(out, layers.r3);
  }
  return out;
}

function asObj(val: unknown): Record<string, unknown> | null {
  return val && typeof val === 'object' && !Array.isArray(val)
    ? (val as Record<string, unknown>)
    : null;
}

function uniqueStrings(items: Iterable<string>): string[] {
  return Array.from(new Set(Array.from(items).map((s) => s.trim()).filter(Boolean)));
}

function normalizeSubjectName(raw?: string | null): PlanetaryStateSubjectName | null {
  if (!raw) return null;
  const trimmed = raw.trim().toLowerCase();
  const map: Record<string, PlanetaryStateSubjectName> = {
    sun: 'Sun',
    moon: 'Moon',
    mars: 'Mars',
    mercury: 'Mercury',
    jupiter: 'Jupiter',
    venus: 'Venus',
    saturn: 'Saturn',
    rahu: 'Rahu',
    ketu: 'Ketu',
    ascendant: 'Ascendant',
    lagna: 'Ascendant',
  };
  return map[trimmed] ?? null;
}

function normalizeDomainId(raw?: string | null): K08DomainId | null {
  if (!raw) return null;
  const lower = raw.trim().toLowerCase() as K08DomainId;
  return (K08_DOMAIN_IDS as readonly string[]).includes(lower) ? lower : null;
}

function normalizeHouseNumber(raw?: number | string | null): number | null {
  if (raw === null || raw === undefined || raw === '') return null;
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 1 || n > 12) return null;
  return n;
}

function makeEntityRef(
  snapshot: SnapshotBundle,
  params: {
    kind: EntityRefKind;
    entityId: string;
    pillarId: ExplorerPillarId;
    viewId: string;
    sliceKey: SnapshotBundle['engineResult'] extends never ? never : AnalyticalToolCapabilitySpec['targetSliceKey'];
    displayLabel?: string;
    presetLens?: string;
  }
): EntityRef {
  return buildFrozenEntityRef({
    kind: params.kind,
    entityId: params.entityId,
    profileId: snapshot.profileId,
    chartVersion: snapshot.chartVersion,
    pillarId: params.pillarId,
    viewId: params.viewId,
    sliceKey: params.sliceKey,
    referenceDateIso: snapshot.referenceDateIso,
    presetLens: params.presetLens,
    displayLabel: params.displayLabel,
  });
}

function makeVerification(
  snapshot: SnapshotBundle,
  spec: AnalyticalToolCapabilitySpec,
  options?: {
    provisionalTags?: string[];
    evidenceIds?: string[];
    ruleRefs?: string[];
    epistemicNotices?: string[];
    trustCeiling?: PropagatedTrustLevel | 'unavailable';
    isMultidimensionalVector?: boolean;
    isClassicalCalculation?: boolean;
    hasMethodologicalCaveat?: boolean;
  }
): VerificationMetadata {
  const provisionalTags = uniqueStrings([
    ...(spec.inputDataDependency === 'provisional'
      ? ['shadbala_major_6:provisional', 'bhavabala:provisional']
      : []),
    ...(options?.provisionalTags ?? []),
  ]);
  const trustCeiling: PropagatedTrustLevel | 'unavailable' =
    options?.trustCeiling ??
    (snapshot.bridgeStatus === 'insufficient_inputs'
      ? 'blocked'
      : provisionalTags.length > 0
      ? 'provisional'
      : 'usable');

  const classified = classifyChartIntelligenceOutput({
    measurementState: trustCeiling === 'blocked' ? 'blocked' : 'measured',
    trustCeiling: trustCeiling === 'unavailable' ? 'unavailable' : trustCeiling,
    isMultidimensionalVector: options?.isMultidimensionalVector ?? true,
    isClassicalCalculation: options?.isClassicalCalculation,
    hasMethodologicalCaveat:
      Boolean(options?.hasMethodologicalCaveat) || provisionalTags.length > 0,
  });

  const epistemicNotices = uniqueStrings([
    'Canonical scalar composites remain unauthorized (compositeAuthorized: false; empiricalStatus: not_validated).',
    ...(spec.limitationNote ? [spec.limitationNote] : []),
    ...snapshot.bridgeDisclosures,
    ...(options?.epistemicNotices ?? []),
  ]);

  return {
    outputCategory: classified.category,
    outputCategoryLabel: classified.spec.displayLabel,
    consumerAllowed: classified.spec.consumerAllowed,
    trustCeiling,
    provisional: provisionalTags.length > 0 || trustCeiling === 'provisional',
    provisionalTags,
    canonicalCompositesAuthorized: false,
    empiricalStatus: 'not_validated',
    bridgeStatus: snapshot.bridgeStatus,
    evidenceIds: uniqueStrings(options?.evidenceIds ?? []).slice(0, 80),
    ruleRefs: uniqueStrings(options?.ruleRefs ?? []).slice(0, 80),
    epistemicNotices,
  };
}

function buildFollowUps(spec: AnalyticalToolCapabilitySpec, request: AnalyticalToolRequest): AvailableFollowUpHint[] {
  const out: AvailableFollowUpHint[] = [];
  const subj = request.subject ?? 'Jupiter';
  for (const axis of spec.defaultExpansionAxes) {
    if (axis === 'vertical') {
      out.push({
        axis: 'vertical',
        recommendedToolId: 'getEvidenceLineage',
        recommendedDepth: 'R2',
        reason: 'Inspect raw K01 evidence lineage, modifying rules, and trust ceilings.',
        params: { subject: subj },
      });
    } else if (axis === 'relational') {
      out.push({
        axis: 'relational',
        recommendedToolId: 'getDispositorNetwork',
        recommendedDepth: 'R2',
        reason: 'Trace dispositor chains, Tarjan SCC basins, and NIG aspect connections.',
        params: { subject: subj },
      });
    } else if (axis === 'functional') {
      out.push({
        axis: 'functional',
        recommendedToolId: 'getDomainIntelligence',
        recommendedDepth: 'R2',
        reason: 'Check K08 prerequisite-gated deliverability across life domains.',
        params: { domainId: request.domainId ?? 'career' },
      });
    } else if (axis === 'comparative') {
      out.push({
        axis: 'comparative',
        recommendedToolId: 'getConflictIntelligence',
        recommendedDepth: 'R2',
        reason: 'Inspect preserved K07 conflict poles and K10 contradictions without scalar collapse.',
      });
    } else if (axis === 'temporal') {
      out.push({
        axis: 'temporal',
        recommendedToolId: 'getCurrentPeriods',
        recommendedDepth: 'R1',
        reason: 'Check active Vimshottari period stack and snapshot K09 activation context.',
      });
    }
  }
  return out;
}

function buildFinding(
  params: Omit<AnalyticalFinding, 'trustCeiling' | 'outputCategory' | 'isProvisional'> & {
    trustCeiling?: PropagatedTrustLevel;
    outputCategory?: ChartIntelligenceOutputCategory;
    isProvisional?: boolean;
  }
): AnalyticalFinding {
  const isProv = Boolean(params.isProvisional);
  const trust: PropagatedTrustLevel = params.trustCeiling ?? (isProv ? 'provisional' : 'usable');
  return {
    id: params.id,
    propositionRef: params.propositionRef,
    methodologyRef: params.methodologyRef,
    chartFrame: params.chartFrame,
    observation: params.observation,
    analyticalClaim: params.analyticalClaim,
    direction: params.direction,
    qualificationStatus: params.qualificationStatus,
    evidenceRefs: uniqueStrings(params.evidenceRefs),
    ruleRefs: uniqueStrings(params.ruleRefs),
    prerequisiteRefs: uniqueStrings(params.prerequisiteRefs),
    contradictionRefs: uniqueStrings(params.contradictionRefs),
    limitations: uniqueStrings(params.limitations),
    followUpQuestions: uniqueStrings(params.followUpQuestions),
    trustCeiling: trust,
    outputCategory:
      params.outputCategory ??
      (isProv ? 'provisional_methodological_finding' : 'multidimensional_analytical_profile'),
    isProvisional: isProv,
  };
}

function getOrComputeK10Bundle(
  snapshot: SnapshotBundle,
  request: AnalyticalToolRequest
): K10AdjudicationBundle {
  const { engineResult } = snapshot;
  const k01ToK07 = engineResult.k01ToK07!;
  const q07q08 = engineResult.q07q08!;
  const k08 = engineResult.k08!;

  const hasCustomInput = Boolean(
    request.propositionRef ||
      request.hypothesisClaim ||
      (request.externalFindings && request.externalFindings.length > 0)
  );

  if (!hasCustomInput) {
    const cacheKey = `k10_${snapshot.natalBundle.natalCacheIdentityHash}`;
    const cached = getCachedK10Adjudication(cacheKey);
    if (cached) return cached;

    const computed = evaluateK10Adjudication({
      k01ToK07,
      q07q08,
      k08Deliverability: k08,
    });
    setCachedK10Adjudication(cacheKey, snapshot.profileId, computed);
    return computed;
  }

  const targetSubject = normalizeSubjectName(request.subject) ?? 'Jupiter';
  const targetHouse = normalizeHouseNumber(request.targetHouse);
  const targetDomain = normalizeDomainId(request.domainId) ?? 'general';
  const customProp: K10Proposition = {
    propositionId: request.propositionRef || `prop_custom_${sha256Hex(String(request.hypothesisClaim || targetSubject)).slice(0, 12)}`,
    title: request.hypothesisClaim || `Custom Investigation: ${targetSubject}`,
    statement:
      request.hypothesisClaim ||
      `Evaluate natal deliverability and evidence sufficiency for ${targetSubject} in ${targetDomain}.`,
    propositionKind: targetDomain !== 'general' ? 'domain_deliverability' : 'planetary_function_delivery',
    domain: targetDomain,
    targetSubjects: [targetSubject],
    targetHouses: targetHouse ? [targetHouse] : [],
    targetFunctionRefs: [],
    targetConfigurationIds: request.configurationId ? [request.configurationId] : [],
    methodologyScope: ['vedic_parashari', 'cross_tradition'],
    initialProposedVerdict: 'established',
    temporalExtensionSlot: null,
  };

  return evaluateK10Adjudication({
    k01ToK07,
    q07q08,
    k08Deliverability: k08,
    propositions: [customProp],
    externalFindings: request.externalFindings as K10InvestigationFinding[] | undefined,
  });
}

function resolveT01ToT04DynamicBundle(
  request: AnalyticalToolRequest,
  snapshot: SnapshotBundle
): CachedT01ToT04DynamicBundle | null {
  const { engineResult } = snapshot;
  const k01ToK07 = engineResult.k01ToK07;
  const q07q08 = engineResult.q07q08;
  const k08 = engineResult.k08;
  const k09 = engineResult.k09;
  if (!k01ToK07 || !q07q08 || !k08 || !k09) return null;

  const tIn = request.temporalInput;
  const targetUtcIso = tIn?.targetUtcIso ?? engineResult.targetUtcIso;
  const ianaTimezone = tIn?.ianaTimezone ?? 'UTC';
  const conventionId = tIn?.dashaYearConventionId;
  const conventionDays = tIn?.dashaYearConventionDays ?? k09.dashaYearConventionDays;
  const horizonStart = tIn?.horizon?.startUtcIso;
  const horizonEnd = tIn?.horizon?.endUtcExclusiveIso;

  const matchesDefaultEngineTemporal =
    !tIn?.ephemerisSeries &&
    !conventionId &&
    Math.abs(conventionDays - k09.dashaYearConventionDays) < 1e-6 &&
    !horizonStart &&
    !horizonEnd &&
    targetUtcIso === engineResult.targetUtcIso &&
    ianaTimezone === 'UTC' &&
    Boolean(engineResult.t01 && engineResult.t02 && engineResult.t03 && engineResult.t04);

  if (matchesDefaultEngineTemporal && engineResult.t01 && engineResult.t02 && engineResult.t03 && engineResult.t04) {
    const defaultKey = `c3_engine_${engineResult.temporalCacheIdentityHash.slice(0, 28)}`;
    const existing = getCachedT01ToT04Bundle(defaultKey);
    if (existing) return existing;

    const bundle: CachedT01ToT04DynamicBundle = {
      cacheKey: defaultKey,
      t01: engineResult.t01,
      t02: engineResult.t02,
      t03: engineResult.t03,
      t04: engineResult.t04,
      t05: engineResult.t05 ?? undefined,
      t06ByScope: new Map(),
      t07ByScope: new Map(),
      t08ByScope: new Map(),
    };
    setCachedT01ToT04Bundle(defaultKey, snapshot.profileId, bundle);
    return bundle;
  }

  const ephemSeries = tIn?.ephemerisSeries
    ? normalizeTransitEphemerisSeriesStub(tIn.ephemerisSeries, {
        provenance: tIn.ephemerisSeries.provenance,
        deriveAdjacentVelocitiesWhenMissing: false,
      })
    : buildLocalFallbackTransitEphemerisSeries({
        targetUtcIso,
        latitude: k01ToK07.k01Repository.sourceChart.canonicalBirthInstant.input.latitude,
        longitude: k01ToK07.k01Repository.sourceChart.canonicalBirthInstant.input.longitude,
        nodeConvention:
          k01ToK07.k01Repository.sourceChart.canonicalBirthInstant.input.nodeConvention === 'true'
            ? 'true'
            : 'mean',
        includeSimplifiedOuterFallback: true,
      });

  const c3Key = `c3_${sha256Hex(
    JSON.stringify({
      natalHash: k08.baselineChartHash,
      referenceDateIso: snapshot.referenceDateIso,
      targetUtcIso,
      ianaTimezone,
      conventionId: conventionId ?? null,
      conventionDays,
      horizonStart: horizonStart ?? null,
      horizonEnd: horizonEnd ?? null,
      seriesHash: ephemSeries.seriesHash,
    })
  ).slice(0, 32)}`;

  const cached = getCachedT01ToT04Bundle(c3Key);
  if (cached) return cached;

  const t01 = evaluateT01TemporalFoundation({
    k01ToK07,
    k08Complete: k08,
    k09Chronology: k09,
    referenceDateIso: snapshot.referenceDateIso,
    targetUtcIso,
    ianaTimezone,
    conventionId,
    dashaYearConventionDays: conventionDays,
    horizonStartUtcIso: horizonStart,
    horizonEndUtcExclusiveIso: horizonEnd,
    ephemerisSeries: ephemSeries,
  });

  const t02 = evaluateT02PeriodIntelligence({
    k01ToK07,
    q07q08,
    k08Complete: k08,
    t01Foundation: t01,
    k09Chronology: k09,
  });

  const t03 = evaluateT03TransitEngine({
    k01ToK07,
    k08Complete: k08,
    t01Foundation: t01,
    t02Period: t02,
    ephemerisSeries: ephemSeries,
  });

  const t04 = evaluateT04ActivationEngine({
    k01ToK07,
    k08Complete: k08,
    t01Foundation: t01,
    t02Period: t02,
    t03Transit: t03,
  });

  const bundle: CachedT01ToT04DynamicBundle = {
    cacheKey: c3Key,
    t01,
    t02,
    t03,
    t04,
    t06ByScope: new Map(),
    t07ByScope: new Map(),
  };
  setCachedT01ToT04Bundle(c3Key, snapshot.profileId, bundle);
  return bundle;
}

function resolveT05DynamicForBundle(
  request: AnalyticalToolRequest,
  snapshot: SnapshotBundle,
  dyn: CachedT01ToT04DynamicBundle
): T05DynamicDomainsAndPhasesResult {
  if (dyn.t05) return dyn.t05;
  const { engineResult } = snapshot;
  const t05 = evaluateT05DynamicDomainsAndPhases({
    k01ToK07: engineResult.k01ToK07!,
    q07q08: engineResult.q07q08!,
    k08Complete: engineResult.k08!,
    t01Foundation: dyn.t01,
    t02Period: dyn.t02,
    t03Transit: dyn.t03,
    t04Activation: dyn.t04,
    horizonStartUtcIso: request.temporalInput?.horizon?.startUtcIso,
    horizonEndUtcExclusiveIso: request.temporalInput?.horizon?.endUtcExclusiveIso,
  });
  dyn.t05 = t05;
  return t05;
}

function resolveT06ConvergenceForBundle(
  request: AnalyticalToolRequest,
  snapshot: SnapshotBundle,
  dyn: CachedT01ToT04DynamicBundle
): T06ConvergenceEngineResult {
  const t05 = resolveT05DynamicForBundle(request, snapshot, dyn);
  const domainId = normalizeDomainId(request.domainId) ?? 'career';
  const propositionRef = request.propositionRef ?? `domain:${domainId}`;
  const customMethodWindows = Array.isArray(request.params?.customMethodWindows)
    ? (request.params!.customMethodWindows as T06MethodologicalWindowInput[])
    : undefined;
  const strictCustomWindowsOnly = Boolean(request.params?.strictCustomWindowsOnly);
  const scopeKey = sha256Hex(
    JSON.stringify({ domainId, propositionRef, customMethodWindows: customMethodWindows ?? null, strictCustomWindowsOnly })
  ).slice(0, 24);
  if (!dyn.t06ByScope) dyn.t06ByScope = new Map();
  const cached = dyn.t06ByScope.get(scopeKey);
  if (cached) return cached;

  const t06 = evaluateT06ConvergenceEngine({
    k01ToK07: snapshot.engineResult.k01ToK07!,
    k08Complete: snapshot.engineResult.k08!,
    k09Chronology: snapshot.engineResult.k09 ?? undefined,
    t01Foundation: dyn.t01,
    t02Period: dyn.t02,
    t03Transit: dyn.t03,
    t04Activation: dyn.t04,
    t05Dynamic: t05,
    domainId,
    propositionRef,
    customMethodWindows,
    strictCustomWindowsOnly,
  });
  dyn.t06ByScope.set(scopeKey, t06);
  return t06;
}

function resolveT07WindowsForBundle(
  request: AnalyticalToolRequest,
  snapshot: SnapshotBundle,
  dyn: CachedT01ToT04DynamicBundle
): T07WindowsAndPursuitResult {
  const t05 = resolveT05DynamicForBundle(request, snapshot, dyn);
  const t06 = resolveT06ConvergenceForBundle(request, snapshot, dyn);
  const domainId = normalizeDomainId(request.domainId) ?? 'career';
  const propositionRef = request.propositionRef ?? `domain:${domainId}`;
  const practicalConstraints = asObj(request.params?.practicalConstraints) as T07PracticalConstraintsInput | null;
  const customPathwaySpecs = Array.isArray(request.params?.customPathwaySpecs)
    ? (request.params!.customPathwaySpecs as T07PathwayPrerequisiteInput[])
    : undefined;
  const compareWindowIds = Array.isArray(request.params?.compareWindowIds)
    ? (request.params!.compareWindowIds as string[])
    : undefined;

  const scopeKey = sha256Hex(
    JSON.stringify({
      domainId,
      propositionRef,
      practicalConstraints: practicalConstraints ?? null,
      customPathwaySpecs: customPathwaySpecs ?? null,
      compareWindowIds: compareWindowIds ?? null,
    })
  ).slice(0, 24);
  if (!dyn.t07ByScope) dyn.t07ByScope = new Map();
  const cached = dyn.t07ByScope.get(scopeKey);
  if (cached) return cached;

  const t07 = evaluateT07WindowsAndPursuit({
    k01ToK07: snapshot.engineResult.k01ToK07!,
    k08Complete: snapshot.engineResult.k08!,
    t01Foundation: dyn.t01,
    t02Period: dyn.t02,
    t03Transit: dyn.t03,
    t04Activation: dyn.t04,
    t05Dynamic: t05,
    t06Convergence: t06,
    domainId,
    propositionRef,
    practicalConstraints: practicalConstraints ?? undefined,
    customPathwaySpecs,
    compareWindowIds,
  });
  dyn.t07ByScope.set(scopeKey, t07);
  return t07;
}

function resolveT08TemporalAdjudicationForBundle(
  request: AnalyticalToolRequest,
  snapshot: SnapshotBundle,
  dyn: CachedT01ToT04DynamicBundle
): T08TemporalAdjudicationResult {
  const t05 = resolveT05DynamicForBundle(request, snapshot, dyn);
  const t06 = resolveT06ConvergenceForBundle(request, snapshot, dyn);
  const t07 = resolveT07WindowsForBundle(request, snapshot, dyn);
  const domainId = normalizeDomainId(request.domainId) ?? 'career';
  const propositionRef = request.propositionRef ?? `prop_temporal:${domainId}`;
  const evalIn = request.temporalEvaluationInput;
  const asOfEvaluationDateIso =
    evalIn?.asOfEvaluationDateIso ?? snapshot.referenceDateIso;
  const evaluationMode = evalIn?.evaluationMode ?? 'blind_predictive';
  const historicalAnchors = evalIn?.historicalAnchors ?? [];
  const holdoutTargetAnchorIds = evalIn?.holdoutTargetAnchorIds ?? [];
  const priorMemoryEntries = evalIn?.priorMemoryEntries ?? [];

  const scopeKey = sha256Hex(
    JSON.stringify({
      domainId,
      propositionRef,
      hypothesisClaim: request.hypothesisClaim ?? null,
      asOfEvaluationDateIso,
      evaluationMode,
      anchorDigest: historicalAnchors.map((a) => `${a.anchorId}:${a.occurredOnIso}:${a.eventKind}`),
      holdoutTargetAnchorIds,
      memoryDigest: priorMemoryEntries.map((m) => m.memoryId),
      astrologerRef: request.astrologerRef ?? null,
    })
  ).slice(0, 24);

  if (!dyn.t08ByScope) dyn.t08ByScope = new Map();
  const cached = dyn.t08ByScope.get(scopeKey);
  if (cached) return cached;

  const t08 = evaluateT08TemporalAdjudication({
    k01ToK07: snapshot.engineResult.k01ToK07!,
    q07q08: snapshot.engineResult.q07q08!,
    k08Complete: snapshot.engineResult.k08!,
    k09Chronology: snapshot.engineResult.k09 ?? null,
    t01Foundation: dyn.t01,
    t02Period: dyn.t02,
    t03Transit: dyn.t03,
    t04Activation: dyn.t04,
    t05Dynamic: t05,
    t06Convergence: t06,
    t07Windows: t07,
    domainId,
    propositionRef,
    hypothesisClaim: request.hypothesisClaim,
    asOfEvaluationDateIso,
    evaluationMode,
    historicalAnchors,
    holdoutTargetAnchorIds,
    priorMemoryEntries,
    astrologerRef: request.astrologerRef ?? null,
    externalFindings: request.externalFindings,
  });
  dyn.t08ByScope.set(scopeKey, t08);
  return t08;
}

function resolveEphemerisToolRuntimeStatus(
  bundle: CachedT01ToT04DynamicBundle,
  toolId: string
): {
  status: AnalyticalToolResponseStatus;
  inputLimitedNotes: string[];
} {
  const ser = bundle.t03.ephemerisSeries;
  const notes: string[] = [];
  if (ser.provenance === 'unavailable' || ser.precisionClass === 'unavailable' || ser.instants.length === 0) {
    notes.push('TransitEphemerisSeries unavailable: zero invented coordinates or retrograde stations.');
    return { status: 'unavailable', inputLimitedNotes: notes };
  }
  if (ser.precisionClass === 'simplified_local_fallback') {
    notes.push('Using simplified local ephemeris fallback; pass verified/live TransitEphemerisSeries for full multi-instant precision.');
  }
  if (!ser.velocitiesAvailableForOuterPlanets) {
    notes.push('Outer-planet velocities missing (velocity_unavailable); contact phase and retrograde stations remain undisclosed.');
  }
  if (toolId === 'getTransitEpisodes' && ser.instants.length < 2) {
    notes.push('Single-instant ephemeris snapshot limits multi-pass retrograde/station segmentation.');
  }
  const isPartial =
    ser.precisionClass === 'simplified_local_fallback' ||
    !ser.outerPlanetsSupported ||
    !ser.velocitiesAvailableForOuterPlanets ||
    (toolId === 'getTransitEpisodes' && ser.instants.length < 2);
  return {
    status: isPartial ? 'partial' : 'complete',
    inputLimitedNotes: notes,
  };
}

function buildT01TemporalProjectionStub(
  snapshot: SnapshotBundle,
  t01Bundle?: CachedT01ToT04DynamicBundle | null
): T01TemporalProjectionStub {
  const { engineResult } = snapshot;
  const k09 = engineResult.k09;
  const stack = t01Bundle?.t02.activeStack ?? k09?.activeStack ?? null;
  const activeMd = (t01Bundle?.t02.activeIntervals ?? k09?.activeIntervals ?? []).find(
    (i) => i.hierarchyLevel === 'mahadasha'
  );

  return {
    contractVersion: FROZEN_T01_CONTRACT_VERSION,
    targetDateIso: snapshot.referenceDateIso,
    targetUtcIso: t01Bundle?.t01.timebase.targetUtcIso ?? engineResult.targetUtcIso,
    temporalScope: t01Bundle ? 't01_full_temporal_series' : 'snapshot_k09_only',
    interval: t01Bundle?.t01.timebase.horizonContract ?? {
      contractVersion: FROZEN_T01_CONTRACT_VERSION,
      startUtcIso: activeMd?.startUtc ?? `${snapshot.referenceDateIso}T00:00:00.000Z`,
      endUtcExclusiveIso:
        activeMd?.endUtcExclusive ?? `${snapshot.referenceDateIso}T23:59:59.999Z`,
      halfOpenBoundary: true,
      yearLengthBasisDays: k09?.dashaYearConventionDays ?? 365.2425,
    },
    activeDashaStack: stack
      ? {
          mahadasha: stack.mahadasha ?? null,
          antardasha: stack.antardasha ?? null,
          pratyantardasha: stack.pratyantardasha ?? null,
          sookshma: stack.sookshma ?? null,
          prana: stack.prana ?? null,
        }
      : null,
    ephemerisSeriesStatus:
      t01Bundle?.t03.ephemerisSeries.precisionClass ??
      (k09?.ephemerisCapabilities.offlineOuterPlanetsAvailable
        ? 'daily_sampled_interpolated'
        : 'simplified_local_fallback'),
    natalImmutabilityVerified: true,
    limitations: t01Bundle
      ? [...t01Bundle.t01.limitations]
      : ['Frozen T01 boundary stub reflects K09 snapshot only.'],
  };
}

// ============================================================================
// AT01 — Chart & Evidence Retrieval Tools (10)
// ============================================================================

function executeAt01Tool(
  spec: AnalyticalToolCapabilitySpec,
  request: AnalyticalToolRequest,
  snapshot: SnapshotBundle,
  depth: RetrievalDepth,
  houseFrame: ChartIntelligenceHouseFrame
): AdapterExecutionOutput {
  const { engineResult } = snapshot;
  const layerBMaster = engineResult.compiledChart?.layerBMaster;
  const k01 = engineResult.k01ToK07?.k01Repository;
  const evidenceIds: string[] = [];
  const entityRefs: EntityRef[] = [];
  const limitations: string[] = [...snapshot.bridgeDisclosures];

  if (!layerBMaster || !k01) {
    return {
      status: 'unavailable',
      data: null,
      findings: [],
      entityRefs: [],
      availableFollowUps: buildFollowUps(spec, request),
      limitations: [...limitations, 'Insufficient foundational Layer B / K01 repository data.'],
      verification: makeVerification(snapshot, spec, { trustCeiling: 'blocked' }),
      evidenceRefsCount: 0,
      ruleRefsCount: 0,
    };
  }

  const vedic = layerBMaster.frames.vedicLahiri.data;
  const kp = layerBMaster.frames.kpPlacidus.data;
  const chalit = layerBMaster.frames.bhavaChalit.data;
  const western = layerBMaster.frames.westernTropical.data;
  const subjectFilter = normalizeSubjectName(request.subject);

  switch (spec.toolId) {
    case 'getChartOverview': {
      const overviewSlice = projectChartIntelligenceSlice(engineResult, 'overview', {
        houseFrame,
        laboratoryActive: Boolean(request.actorIsAdmin),
      });
      const asc = vedic?.ascendant ?? null;
      const sun = vedic?.planets.find((p) => String(p.name) === 'Sun');
      const moon = vedic?.planets.find((p) => String(p.name) === 'Moon');

      entityRefs.push(
        makeEntityRef(snapshot, {
          kind: 'ascendant',
          entityId: 'Ascendant',
          pillarId: 'ascendant',
          viewId: 'ascendant',
          sliceKey: 'ascendant',
          displayLabel: `Ascendant (${String(asObj(asc)?.sign ?? 'Unknown')})`,
        })
      );

      const data = shapeByDepth(depth, {
        r0: {
          profileId: snapshot.profileId,
          bridgeStatus: snapshot.bridgeStatus,
          ascendantSign: asObj(asc)?.sign ?? null,
          sunSign: sun?.sign ?? null,
          moonSign: moon?.sign ?? null,
          moonNakshatra: moon?.nakshatra ?? null,
        },
        r1: {
          headlineAnchors: overviewSlice.data.headlineAnchors ?? null,
          keyDiscoveries: overviewSlice.data.keyDiscoveries ?? [],
        },
        r2: {
          elementalAndModality: overviewSlice.data.elementalAndModality ?? null,
          conventions: layerBMaster.calculationConventions ?? null,
          activeDashaStack: engineResult.k09?.activeStack ?? null,
        },
        r3: {
          overviewProjection: overviewSlice.data,
          datasetManifestSummary: engineResult.compiledChart?.manifest.countsByStatus ?? null,
        },
      });

      return {
        status: 'complete',
        data,
        findings: [],
        entityRefs,
        availableFollowUps: buildFollowUps(spec, request),
        limitations,
        verification: makeVerification(snapshot, spec),
        evidenceRefsCount: k01.natalEvidence.length,
        ruleRefsCount: 0,
      };
    }

    case 'getPlanetaryPositions': {
      const planetsSlice = projectChartIntelligenceSlice(engineResult, 'planets', {
        houseFrame,
        laboratoryActive: Boolean(request.actorIsAdmin),
      });
      const vPlanets = (vedic?.planets ?? []).filter(
        (p) => !subjectFilter || String(p.name) === subjectFilter
      );
      for (const p of vPlanets) {
        const pname = String(p.name || '');
        if (pname) {
          entityRefs.push(
            makeEntityRef(snapshot, {
              kind: 'planet',
              entityId: pname,
              pillarId: 'planets',
              viewId: 'planets',
              sliceKey: 'planets',
              displayLabel: pname,
            })
          );
        }
      }

      const data = shapeByDepth(depth, {
        r0: {
          houseFrame,
          nodeConvention: layerBMaster.calculationConventions?.nodeConvention ?? null,
          ayanamsa: layerBMaster.calculationConventions?.ayanamsa ?? null,
          planetsCompact: vPlanets.map((p) => ({
            name: p.name,
            sign: p.sign,
            house: p.house,
            degreeInSign: p.degreeInSign ?? p.degree,
            nakshatra: p.nakshatra,
            pada: p.pada,
            isRetrograde: p.isRetrograde,
          })),
        },
        r1: {
          bhavaChalitComparison: (chalit?.planets ?? [])
            .filter((p) => !subjectFilter || String(p.name) === subjectFilter)
            .map((p) => ({ name: p.name, chalitHouse: p.house })),
        },
        r2: {
          kpPlacidusComparison: (kp?.planets ?? [])
            .filter((p) => !subjectFilter || String(p.name) === subjectFilter)
            .map((p) => ({
              name: p.name,
              kpHouse: p.house,
              starLord: p.starLord ?? p.nakshatraLord,
              subLord: p.subLord,
            })),
          westernTropicalComparison: (western?.planets ?? [])
            .filter((p) => !subjectFilter || String(p.name) === subjectFilter)
            .map((p) => ({ name: p.name, sign: p.sign, house: p.house })),
        },
        r3: {
          rawPlanetsSlice: planetsSlice.data,
        },
      });

      return {
        status: 'complete',
        data,
        findings: [],
        entityRefs,
        availableFollowUps: buildFollowUps(spec, request),
        limitations: [...limitations, ...(spec.limitationNote ? [spec.limitationNote] : [])],
        verification: makeVerification(snapshot, spec, {
          provisionalTags: ['node_convention:disclosed'],
          isMultidimensionalVector: false,
        }),
        evidenceRefsCount: vPlanets.length,
        ruleRefsCount: 0,
      };
    }

    case 'getHousePositions': {
      const targetHouse = normalizeHouseNumber(request.targetHouse);
      const housesSlice = projectChartIntelligenceSlice(engineResult, 'houses', {
        houseFrame,
        laboratoryActive: Boolean(request.actorIsAdmin),
      });
      const rashiHouses = (vedic?.houses ?? []).filter(
        (h) => !targetHouse || Number(h.house ?? h.houseNumber) === targetHouse
      );
      for (const h of rashiHouses) {
        const hn = Number(h.house ?? h.houseNumber);
        if (hn >= 1 && hn <= 12) {
          entityRefs.push(
            makeEntityRef(snapshot, {
              kind: 'house',
              entityId: String(hn),
              pillarId: 'houses',
              viewId: 'houses',
              sliceKey: 'houses',
              displayLabel: `House ${hn}`,
            })
          );
        }
      }

      const data = shapeByDepth(depth, {
        r0: {
          requestedHouseFrame: houseFrame,
          wholeSignHousesCount: vedic?.houses?.length ?? 0,
          bhavaChalitAvailable: Boolean(chalit?.houses?.length),
          kpPlacidusAvailable: Boolean(kp?.cusps?.length),
          rashiHouses: rashiHouses.map((h) => ({
            house: h.house ?? h.houseNumber,
            sign: h.sign,
            lord: h.lord,
          })),
        },
        r1: {
          bhavaChalitHouses: (chalit?.houses ?? []).filter(
            (h) => !targetHouse || Number(h.house ?? h.houseNumber) === targetHouse
          ),
        },
        r2: {
          kpPlacidusCusps: (kp?.cusps ?? []).filter(
            (c) => !targetHouse || Number(c.house ?? c.cusp) === targetHouse
          ),
          bhavaChalitMethodologyAudit: chalit?.methodologyAudit ?? null,
        },
        r3: {
          housesSlice: housesSlice.data,
        },
      });

      return {
        status: 'complete',
        data,
        findings: [],
        entityRefs,
        availableFollowUps: buildFollowUps(spec, request),
        limitations: [...limitations, ...(spec.limitationNote ? [spec.limitationNote] : [])],
        verification: makeVerification(snapshot, spec, { isMultidimensionalVector: false }),
        evidenceRefsCount: rashiHouses.length,
        ruleRefsCount: 0,
      };
    }

    case 'getDivisionalChart': {
      const division = (request.division || 'D9').toUpperCase();
      const vargasSlice = projectChartIntelligenceSlice(engineResult, 'vargas', {
        houseFrame,
        laboratoryActive: Boolean(request.actorIsAdmin),
      });
      const chartsByDiv = vedic?.vargas?.chartsByDivision ?? {};
      const selectedDiv = chartsByDiv[division] ?? null;

      entityRefs.push(
        makeEntityRef(snapshot, {
          kind: 'varga',
          entityId: division,
          pillarId: 'divisional',
          viewId: 'divisional',
          sliceKey: 'vargas',
          displayLabel: `${division} Divisional Chart`,
        })
      );

      const data = shapeByDepth(depth, {
        r0: {
          requestedDivision: division,
          divisionsAvailable: vedic?.vargas?.divisionsReturned ?? [],
          divisionAvailable: Boolean(selectedDiv),
        },
        r1: {
          selectedDivisionChart: selectedDiv,
        },
        r2: {
          vargottamaPlanets: Q02_CLASSICAL_PLANETS.filter(
            (p) =>
              engineResult.q02?.normalizedCanonical.classicalPlanetsCompact[p]
                ?.positionalAndDivisionalCompact.isVargottama
          ),
          d1VsD9Summary: Object.fromEntries(
            Q02_CLASSICAL_PLANETS.map((p) => {
              const comp =
                engineResult.q02?.normalizedCanonical.classicalPlanetsCompact[p]
                  ?.positionalAndDivisionalCompact;
              return [
                p,
                comp
                  ? {
                      d1Sign: comp.d1Sign,
                      d9Sign: comp.d9Sign,
                      d9Dignity: comp.d9DignityLabel,
                      isVargottama: comp.isVargottama,
                    }
                  : null,
              ];
            })
          ),
        },
        r3: {
          allDivisions: chartsByDiv,
          vargasSlice: vargasSlice.data,
        },
      });

      return {
        status: selectedDiv ? 'complete' : 'partial',
        data,
        findings: [],
        entityRefs,
        availableFollowUps: buildFollowUps(spec, request),
        limitations: selectedDiv
          ? limitations
          : [...limitations, `Requested division ${division} is not populated in saved chart.`],
        verification: makeVerification(snapshot, spec, { isMultidimensionalVector: false }),
        evidenceRefsCount: vedic?.vargas?.divisionsReturned?.length ?? 0,
        ruleRefsCount: 0,
      };
    }

    case 'getClassicalCalculations': {
      const strengthBundle = layerBMaster.canonicalStrength;
      const av = vedic?.ashtakavarga ?? null;
      const shadbalaRows = Q02_CLASSICAL_PLANETS.map((p) => {
        const comp = engineResult.q02?.normalizedCanonical.classicalPlanetsCompact[p];
        return {
          planet: p,
          totalRupas: comp?.shadbalaBphsVsModern.totalRupas ?? null,
          bphsMinRupas: comp?.shadbalaBphsVsModern.bphsMinRupas ?? null,
          bphsUncappedRatio: comp?.shadbalaBphsVsModern.bphsUncappedRatio ?? null,
          modernUncappedRatio: comp?.shadbalaBphsVsModern.modernUncappedRatio ?? null,
          bavBindus: comp?.bavAndVimshopaka.bavNatalSignBindus ?? null,
          vimshopakaRatio: comp?.bavAndVimshopaka.vimshopakaRatio ?? null,
        };
      });

      for (const p of Q02_CLASSICAL_PLANETS) {
        entityRefs.push(
          makeEntityRef(snapshot, {
            kind: 'planet',
            entityId: p,
            pillarId: 'planets',
            viewId: 'planets',
            sliceKey: 'planets',
            displayLabel: p,
          })
        );
      }

      const data = shapeByDepth(depth, {
        r0: {
          canonicalStrengthStatus: snapshot.bridgeReport.canonicalStrengthStatus,
          provisionalTags: ['shadbala_major_6', 'bhavabala'],
          savTotalPoints: av?.totalPoints ?? null,
        },
        r1: {
          classicalPlanetsStrength: shadbalaRows,
        },
        r2: {
          sarvashtakavargaBySign: av?.sarvashtakavarga ?? [],
          bhinnashtakavarga: av?.bhinnashtakavarga ?? null,
          shadbalaReconciliationSummary:
            layerBMaster.shadbalaReconciliation.data?.sunThresholdInvestigation ?? null,
        },
        r3: {
          canonicalStrengthFocused: strengthBundle?.focused_consumption ?? null,
          shadbalaReconciliationFull: layerBMaster.shadbalaReconciliation.data ?? null,
        },
      });

      return {
        status: 'complete',
        data,
        findings: [],
        entityRefs,
        availableFollowUps: buildFollowUps(spec, request),
        limitations: [...limitations, ...(spec.limitationNote ? [spec.limitationNote] : [])],
        verification: makeVerification(snapshot, spec, {
          provisionalTags: ['shadbala_major_6', 'bhavabala'],
          isClassicalCalculation: true,
          isMultidimensionalVector: false,
        }),
        evidenceRefsCount: shadbalaRows.length,
        ruleRefsCount: 0,
      };
    }

    case 'getStellarData': {
      const planets = (vedic?.planets ?? []).filter(
        (p) => !subjectFilter || String(p.name) === subjectFilter
      );
      const asc = vedic?.ascendant;
      const kpMap = new Map((kp?.planets ?? []).map((p) => [String(p.name), p]));

      const stellarRows = planets.map((p) => {
        const kpMatch = kpMap.get(String(p.name));
        return {
          planet: p.name,
          nakshatra: p.nakshatra ?? null,
          pada: p.pada ?? null,
          nakshatraLord: p.nakshatraLord ?? p.nakshatra_lord ?? null,
          kpStarLord: kpMatch?.starLord ?? null,
          kpSubLord: kpMatch?.subLord ?? null,
        };
      });

      const data = shapeByDepth(depth, {
        r0: {
          ascendantNakshatra: asObj(asc)?.nakshatra ?? null,
          ascendantPada: asObj(asc)?.pada ?? null,
          stellarCount: stellarRows.length,
        },
        r1: {
          stellarPositions: stellarRows,
        },
        r2: {
          nodeConvention: layerBMaster.calculationConventions?.nodeConvention ?? null,
          nodalStellarSummary: Q02_LUNAR_NODES.map((n) => ({
            node: n,
            vedicPlacement:
              engineResult.k01ToK07?.k02State.nodalConditionProfiles[n]?.vedicPlacement ?? null,
            chalitAndKp:
              engineResult.k01ToK07?.k02State.nodalConditionProfiles[n]?.chalitAndKp ?? null,
          })),
        },
        r3: {
          stellarEvidenceObjects: k01.natalEvidence
            .filter((ev) => ev.observation.code.toLowerCase().includes('nakshatra'))
            .slice(0, 30),
        },
      });

      return {
        status: 'complete',
        data,
        findings: [],
        entityRefs,
        availableFollowUps: buildFollowUps(spec, request),
        limitations,
        verification: makeVerification(snapshot, spec, { isClassicalCalculation: true }),
        evidenceRefsCount: stellarRows.length,
        ruleRefsCount: 0,
      };
    }

    case 'getKPData': {
      const kpAvailable = Boolean(kp && kp.cusps && kp.cusps.length > 0);
      if (!kpAvailable) {
        return {
          status: 'partial',
          data: shapeByDepth(depth, {
            r0: { kpAvailable: false },
            r1: {
              reason: 'KP Placidus cusps are absent from this legacy/saved profile.',
            },
          }),
          findings: [],
          entityRefs,
          availableFollowUps: buildFollowUps(spec, request),
          limitations: [...limitations, 'KP Placidus cusps and 4-level significators unavailable.'],
          verification: makeVerification(snapshot, spec, { trustCeiling: 'provisional' }),
          evidenceRefsCount: 0,
          ruleRefsCount: 0,
        };
      }

      const data = shapeByDepth(depth, {
        r0: {
          kpAvailable: true,
          ayanamsa: kp?.ayanamsha ?? null,
          cuspsCount: kp?.cusps.length ?? 0,
        },
        r1: {
          cuspalSubLordTable: kp?.cuspalSubLordTable ?? [],
          rulingPlanets: kp?.rulingPlanets ?? null,
        },
        r2: {
          planetSignificators: (kp?.planetSignificators ?? []).filter(
            (s) => !subjectFilter || String(s.planet ?? s.name) === subjectFilter
          ),
          houseSignificators: kp?.houseSignificators ?? [],
        },
        r3: {
          kpPlanets: kp?.planets ?? [],
          kpCusps: kp?.cusps ?? [],
          kpMetadata: kp?.metadata ?? null,
        },
      });

      return {
        status: 'complete',
        data,
        findings: [],
        entityRefs,
        availableFollowUps: buildFollowUps(spec, request),
        limitations,
        verification: makeVerification(snapshot, spec, { isClassicalCalculation: true }),
        evidenceRefsCount: kp?.cusps.length ?? 0,
        ruleRefsCount: 0,
      };
    }

    case 'getEvidence': {
      const rawFilterFrame = typeof request.params?.frame === 'string' ? request.params.frame : null;
      const rawFilterCode = typeof request.params?.code === 'string' ? request.params.code : null;
      const filtered = k01.natalEvidence.filter((ev) => {
        if (subjectFilter) {
          const idLower = subjectFilter.toLowerCase();
          const candidateRefs = [
            ev.subject,
            ...(Array.isArray(ev.relatedEntities) ? ev.relatedEntities : []),
          ].filter(Boolean);
          const hasSubj = candidateRefs.some(
            (s) =>
              (s.name && s.name.toLowerCase() === idLower) ||
              (s.id && s.id.toLowerCase().includes(idLower))
          );
          if (!hasSubj) return false;
        }
        if (rawFilterFrame && ev.frame !== rawFilterFrame) return false;
        if (rawFilterCode && !ev.observation.code.toLowerCase().includes(rawFilterCode.toLowerCase())) {
          return false;
        }
        return true;
      });

      for (const ev of filtered.slice(0, 25)) evidenceIds.push(ev.evidenceId);

      const data = shapeByDepth(depth, {
        r0: {
          totalEvidenceMatched: filtered.length,
          totalNatalRepositorySize: k01.natalEvidence.length,
          framesRepresented: uniqueStrings(filtered.map((e) => e.frame)),
        },
        r1: {
          evidenceCompact: filtered.slice(0, 20).map((ev) => ({
            evidenceId: ev.evidenceId,
            code: ev.observation.code,
            frame: ev.frame,
            summary: ev.observation.summary,
            trust: ev.verification.propagatedTrust,
          })),
        },
        r2: {
          evidenceExtended: filtered.slice(0, 50).map((ev) => ({
            evidenceId: ev.evidenceId,
            code: ev.observation.code,
            frame: ev.frame,
            label: ev.observation.label,
            summary: ev.observation.summary,
            measurements: ev.measurements,
            trust: ev.verification.propagatedTrust,
            sourceDatasets: ev.sourceDatasets,
          })),
        },
        r3: {
          rawCanonicalEvidenceObjects: filtered.slice(0, 100),
          rejectedOrBlockedFrames: k01.rejectedOrBlockedFrames,
        },
      });

      return {
        status: 'complete',
        data,
        findings: [],
        entityRefs,
        availableFollowUps: buildFollowUps(spec, request),
        limitations,
        verification: makeVerification(snapshot, spec, { evidenceIds }),
        evidenceRefsCount: filtered.length,
        ruleRefsCount: 0,
      };
    }

    case 'getEvidenceLineage': {
      const lineageIdx = buildLineageIndex(engineResult, {
        laboratoryActive: Boolean(request.actorIsAdmin),
      });
      const defaultRef = subjectFilter
        ? subjectFilter === 'Ascendant'
          ? 'ascendant:Ascendant'
          : `planet:${subjectFilter}`
        : request.targetHouse
        ? `house:${request.targetHouse}`
        : request.domainId
        ? `domain:${request.domainId}`
        : request.configurationId
        ? `config:${request.configurationId}`
        : 'planet:Jupiter';

      const requestedUri =
        typeof request.params?.entityRef === 'string' ? request.params.entityRef : defaultRef;
      const resolved = resolveLineageEntity(lineageIdx, requestedUri, {
        laboratoryActive: Boolean(request.actorIsAdmin),
      });

      if (!resolved) {
        return {
          status: 'partial',
          data: shapeByDepth(depth, {
            r0: { requestedUri, found: false },
            r1: { availableKeysSample: Object.keys(lineageIdx).slice(0, 25) },
          }),
          findings: [],
          entityRefs,
          availableFollowUps: buildFollowUps(spec, request),
          limitations: [...limitations, `No lineage entry found for "${requestedUri}".`],
          verification: makeVerification(snapshot, spec),
          evidenceRefsCount: 0,
          ruleRefsCount: 0,
        };
      }

      for (const ev of resolved.evidenceObservations) {
        evidenceIds.push(ev.evidenceId);
      }

      const data = shapeByDepth(depth, {
        r0: {
          entityRef: resolved.entityRef,
          target: resolved.target,
          trustCeiling: resolved.metricDefinition.trustCeiling,
        },
        r1: {
          metricDefinition: resolved.metricDefinition,
          supportingVsConstraining: resolved.supportingVsConstraining,
        },
        r2: {
          evidenceObservations: resolved.evidenceObservations,
          modificationTrail: resolved.modificationTrail,
          dependabilityAndCaveats: resolved.dependabilityAndCaveats,
        },
        r3: {
          mathematicalScaleRules: resolved.mathematicalScaleRules,
          crossLinks: resolved.crossLinks,
        },
      });

      return {
        status: 'complete',
        data,
        findings: [],
        entityRefs,
        availableFollowUps: buildFollowUps(spec, request),
        limitations,
        verification: makeVerification(snapshot, spec, { evidenceIds }),
        evidenceRefsCount: resolved.evidenceObservations.length,
        ruleRefsCount: resolved.modificationTrail.length,
      };
    }

    case 'getChartReliability': {
      const depSlice = projectChartIntelligenceSlice(engineResult, 'dependability', {
        houseFrame,
        laboratoryActive: Boolean(request.actorIsAdmin),
      });
      const q08 = engineResult.q07q08?.q08DependabilityAndScenarios;

      const data = shapeByDepth(depth, {
        r0: {
          bridgeStatus: snapshot.bridgeStatus,
          minimumChartReady: engineResult.compiledChart?.manifest.minimumChartReadiness.ready ?? false,
          birthDataIntegrity: q08?.birthDataIntegrityProfile ?? null,
          robustCoreCount: q08 ? Object.keys(q08.robustNatalCore.allPropositionsById).length : 0,
        },
        r1: {
          methodologicalVsComputational: q08?.methodologicalVsComputational ?? null,
          missingInputs: snapshot.bridgeReport.missingInputs,
          canonicalStrengthStatus: snapshot.bridgeReport.canonicalStrengthStatus,
        },
        r2: {
          boundarySensitivityMap: q08?.boundarySensitivityMap ?? null,
          datasetManifestCounts: engineResult.compiledChart?.manifest.countsByStatus ?? null,
        },
        r3: {
          dependabilitySlice: depSlice.data,
          fullManifestEntries: engineResult.compiledChart?.manifest.entries ?? [],
        },
      });

      return {
        status: 'complete',
        data,
        findings: [],
        entityRefs,
        availableFollowUps: buildFollowUps(spec, request),
        limitations,
        verification: makeVerification(snapshot, spec),
        evidenceRefsCount: k01.natalEvidence.length,
        ruleRefsCount: 0,
      };
    }

    default:
      throw new Error(`Unhandled AT01 toolId: ${spec.toolId}`);
  }
}

// ============================================================================
// AT02 — Planetary & House Intelligence Tools (10)
// ============================================================================

function computePlanetScoreForRanking(
  snapshot: SnapshotBundle,
  planet: Q02ClassicalPlanet,
  dimension: ExplicitRankingDimension
): { value: number | null; unit: string; provisional: boolean; sourceEvidenceIds: string[] } {
  const q02Prof = snapshot.engineResult.q02?.expandedForensic.planetaryHealthProfiles[planet];
  const q02Comp = snapshot.engineResult.q02?.normalizedCanonical.classicalPlanetsCompact[planet];
  const p08 = snapshot.engineResult.k01ToK07?.k04Relational.p08InfluenceFootprint.subjectFootprints[planet];
  const evidenceIds = q02Comp?.evidenceIds ?? [];

  switch (dimension) {
    case 'shadbala_bphs_ratio':
      return {
        value: q02Comp?.shadbalaBphsVsModern.bphsUncappedRatio ?? null,
        unit: 'ratio',
        provisional: true,
        sourceEvidenceIds: evidenceIds,
      };
    case 'shadbala_total_rupas':
      return {
        value: q02Comp?.shadbalaBphsVsModern.totalRupas ?? null,
        unit: 'rupas',
        provisional: true,
        sourceEvidenceIds: evidenceIds,
      };
    case 'bav_natal_bindus':
      return {
        value: q02Comp?.bavAndVimshopaka.bavNatalSignBindus ?? null,
        unit: 'bindus',
        provisional: false,
        sourceEvidenceIds: evidenceIds,
      };
    case 'vimshopaka_ratio':
      return {
        value: q02Comp?.bavAndVimshopaka.vimshopakaRatio ?? null,
        unit: 'ratio',
        provisional: false,
        sourceEvidenceIds: evidenceIds,
      };
    case 'pai_direct_influence_count':
      return {
        value: p08?.semanticCountBreakdown.d1Lahiri.uniqueConnectedEntityCount ?? null,
        unit: 'count',
        provisional: false,
        sourceEvidenceIds: evidenceIds,
      };
    case 'pai_indirect_reach_count':
      return {
        value: p08?.qualifiedIndirectRelationships.uniqueReachableEntityCountD1 ?? null,
        unit: 'count',
        provisional: false,
        sourceEvidenceIds: evidenceIds,
      };
    case 'q02_ph_d01_intrinsic_capacity':
    case 'q02_ph_d02_positional_integrity':
    case 'q02_ph_d03_operating_condition':
    case 'q02_ph_d04_dependency_integrity':
    case 'q02_ph_d05_divisional_condition': {
      const dimCodeMap: Record<string, string> = {
        q02_ph_d01_intrinsic_capacity: 'PH-D01',
        q02_ph_d02_positional_integrity: 'PH-D02',
        q02_ph_d03_operating_condition: 'PH-D03',
        q02_ph_d04_dependency_integrity: 'PH-D04',
        q02_ph_d05_divisional_condition: 'PH-D05',
      };
      const dimId = dimCodeMap[dimension];
      const dimRec = q02Comp?.dimensionRecordsCompact.find((d) => d.dimensionId === dimId);
      const avg =
        dimRec && dimRec.indicatorSummaries.length > 0
          ? (() => {
              const vals = dimRec.indicatorSummaries
                .map((i) => i.normalizedValue)
                .filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
              return vals.length > 0
                ? Number((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(4))
                : null;
            })()
          : null;
      return {
        value: avg,
        unit: 'normalized_dimension_summary',
        provisional: dimId === 'PH-D01' || Boolean(q02Prof?.evidenceLineage.strictTrustCeiling === 'provisional'),
        sourceEvidenceIds: evidenceIds,
      };
    }
  }
}

function executeAt02Tool(
  spec: AnalyticalToolCapabilitySpec,
  request: AnalyticalToolRequest,
  snapshot: SnapshotBundle,
  depth: RetrievalDepth,
  houseFrame: ChartIntelligenceHouseFrame
): AdapterExecutionOutput {
  const { engineResult } = snapshot;
  const k01ToK07 = engineResult.k01ToK07;
  const q02 = engineResult.q02;
  const q03 = engineResult.q03;
  const q04 = engineResult.q04;
  const k08 = engineResult.k08;

  if (!k01ToK07 || !q02 || !q03 || !q04 || !k08) {
    return {
      status: 'unavailable',
      data: null,
      findings: [],
      entityRefs: [],
      availableFollowUps: buildFollowUps(spec, request),
      limitations: [...snapshot.bridgeDisclosures, 'K01–K08 / Q02–Q04 bundles unavailable.'],
      verification: makeVerification(snapshot, spec, { trustCeiling: 'blocked' }),
      evidenceRefsCount: 0,
      ruleRefsCount: 0,
    };
  }

  const subject = normalizeSubjectName(request.subject) ?? 'Jupiter';
  const targetHouse = normalizeHouseNumber(request.targetHouse) ?? 10;
  const limitations = [...snapshot.bridgeDisclosures];

  switch (spec.toolId) {
    case 'getPlanetaryState': {
      const st = k01ToK07.k02State.subjectStates[subject];
      const entityRef = makeEntityRef(snapshot, {
        kind: subject === 'Ascendant' ? 'ascendant' : 'planet',
        entityId: subject,
        pillarId: subject === 'Ascendant' ? 'ascendant' : 'planets',
        viewId: subject === 'Ascendant' ? 'ascendant' : 'planets',
        sliceKey: subject === 'Ascendant' ? 'ascendant' : 'planets',
        displayLabel: subject,
      });

      const data = shapeByDepth(depth, {
        r0: {
          subject,
          subjectCategory: st.subjectCategory,
          overallTrust: st.overlays.reliability.overallTrust,
          confidenceCeiling: st.overlays.reliability.confidenceCeiling,
          activeModifiersCount: st.overlays.modification.activeModifierCount,
          conflictCount: st.overlays.conflict.conflictCount,
        },
        r1: {
          dimensionsSummary: Object.fromEntries(
            Object.entries(st.dimensions).map(([dim, val]) => [
              dim,
              {
                status: val.status,
                summary: val.summary,
                signalsCount: val.signals.length,
              },
            ])
          ),
        },
        r2: {
          modificationsOverlay: st.overlays.modification,
          conflictsOverlay: st.overlays.conflict,
        },
        r3: {
          fullDimensions: st.dimensions,
          reliabilityOverlay: st.overlays.reliability,
          ruleExecutions: st.ruleExecutions,
        },
      });

      return {
        status: 'complete',
        data,
        findings: [],
        entityRefs: [entityRef],
        availableFollowUps: buildFollowUps(spec, request),
        limitations,
        verification: makeVerification(snapshot, spec, {
          evidenceIds: st.overlays.reliability.provisionalEvidenceIds,
          ruleRefs: st.ruleExecutions.map((r) => r.ruleId),
        }),
        evidenceRefsCount: st.overlays.reliability.usableEvidenceCount,
        ruleRefsCount: st.ruleExecutions.length,
      };
    }

    case 'getPlanetaryHealth': {
      const targetPlanets = (request.subjects?.length
        ? request.subjects.map(normalizeSubjectName).filter(Boolean)
        : [subject]
      ).filter((p): p is Q02ClassicalPlanet =>
        (Q02_CLASSICAL_PLANETS as readonly string[]).includes(String(p))
      );
      const selected: Q02ClassicalPlanet[] =
        targetPlanets.length > 0 ? targetPlanets : ['Jupiter'];

      const items = selected.map((planet) => {
        const focused = q02.focusedConsumption.classicalPlanets[planet];
        const compact = q02.normalizedCanonical.classicalPlanetsCompact[planet];
        const expanded = q02.expandedForensic.planetaryHealthProfiles[planet];
        const dual = q02.expandedForensic.dualViewsAndDependability.byPlanet[planet];
        return {
          planet,
          entityRef: makeEntityRef(snapshot, {
            kind: 'planet',
            entityId: planet,
            pillarId: 'planets',
            viewId: 'planets',
            sliceKey: 'planets',
            displayLabel: planet,
          }),
          payload: shapeByDepth(depth, {
            r0: {
              planet,
              canonicalCompositePhi: null,
              compositeAuthorized: false,
              fingerprints: focused.fingerprints,
              strictCeiling: focused.dependability.strictCeiling,
            },
            r1: {
              keyMetrics: focused.keyMetrics,
              dimensionStates: focused.missingDataStatus.dimensionStates,
              materialConstraints: focused.materialConstraints,
            },
            r2: {
              dimensionRecordsCompact: compact.dimensionRecordsCompact,
              modificationsAndChannels: compact.modificationsAndChannelsCompact,
              dualStrictVsComprehensive: dual,
            },
            r3: {
              contributionTraces: expanded.contributionTraces,
              evidenceLineage: expanded.evidenceLineage,
            },
          }),
        };
      });

      return {
        status: 'complete',
        data: {
          canonicalCompositePhi: null,
          compositeAuthorized: false,
          planetaryHealthProfiles: items.map((i) => i.payload),
        },
        findings: [],
        entityRefs: items.map((i) => i.entityRef),
        availableFollowUps: buildFollowUps(spec, request),
        limitations: [...limitations, ...(spec.limitationNote ? [spec.limitationNote] : [])],
        verification: makeVerification(snapshot, spec, {
          provisionalTags: ['shadbala_major_6'],
          isMultidimensionalVector: true,
        }),
        evidenceRefsCount: items.length * 5,
        ruleRefsCount: 0,
      };
    }

    case 'comparePlanetaryStates': {
      const requested = (request.subjects?.length
        ? request.subjects.map(normalizeSubjectName).filter(Boolean)
        : [...Q02_CLASSICAL_PLANETS]
      ) as PlanetaryStateSubjectName[];

      const excludedNodes = requested.filter((s) => s === 'Rahu' || s === 'Ketu' || s === 'Ascendant');
      const classical = requested.filter((s): s is Q02ClassicalPlanet =>
        (Q02_CLASSICAL_PLANETS as readonly string[]).includes(s)
      );

      const rows = classical.map((p) => {
        const comp = q02.normalizedCanonical.classicalPlanetsCompact[p];
        return {
          planet: p,
          bphsUncappedRatio: comp.shadbalaBphsVsModern.bphsUncappedRatio,
          bavBindus: comp.bavAndVimshopaka.bavNatalSignBindus,
          vimshopakaRatio: comp.bavAndVimshopaka.vimshopakaRatio,
          d1Sign: comp.positionalAndDivisionalCompact.d1Sign,
          d1Dignity: comp.positionalAndDivisionalCompact.d1DignityLabel,
          d9Dignity: comp.positionalAndDivisionalCompact.d9DignityLabel,
          isVargottama: comp.positionalAndDivisionalCompact.isVargottama,
          isCombust: comp.operatingCompact.isCombust,
          isRetrograde: comp.operatingCompact.isRetrograde,
          trustCeiling: comp.trustCeiling,
        };
      });

      if (excludedNodes.length > 0) {
        limitations.push(
          `Excluded from classical 7-planet comparison: ${excludedNodes.join(', ')} (use getNodalCondition or getAscendantHealth).`
        );
      }

      const data = shapeByDepth(depth, {
        r0: {
          comparedClassicalPlanets: classical,
          excludedNonClassical: excludedNodes,
          canonicalScalarCollapseBlocked: true,
        },
        r1: {
          comparisonRows: rows,
        },
        r2: {
          q07MixedConditionProfiles: classical.map((p) => ({
            planet: p,
            profile:
              engineResult.q07q08?.q07ComparativeAndComposite.mixedConditionResolution.bySubject?.[p] ??
              null,
          })),
        },
        r3: {
          paretoFrontierIds: q02.focusedConsumption.rankingHighlights.paretoFrontierIds,
          comparativeRankingsCompact: q02.normalizedCanonical.comparativeRankingsCompact,
        },
      });

      return {
        status: 'complete',
        data,
        findings: [],
        entityRefs: classical.map((p) =>
          makeEntityRef(snapshot, {
            kind: 'planet',
            entityId: p,
            pillarId: 'planets',
            viewId: 'planets',
            sliceKey: 'planets',
            displayLabel: p,
          })
        ),
        availableFollowUps: buildFollowUps(spec, request),
        limitations,
        verification: makeVerification(snapshot, spec, {
          provisionalTags: ['shadbala_major_6'],
        }),
        evidenceRefsCount: classical.length,
        ruleRefsCount: 0,
      };
    }

    case 'rankPlanets': {
      // Gateway enforces explicit dimension guard prior to execution; guard defensively here too
      const dimension = request.dimension as ExplicitRankingDimension;
      const scored = Q02_CLASSICAL_PLANETS.map((planet) => {
        const res = computePlanetScoreForRanking(snapshot, planet, dimension);
        return { planet, ...res };
      });

      const eligible = scored.filter((s) => s.value !== null) as Array<{
        planet: Q02ClassicalPlanet;
        value: number;
        unit: string;
        provisional: boolean;
        sourceEvidenceIds: string[];
      }>;
      const missing = scored.filter((s) => s.value === null).map((s) => s.planet);

      eligible.sort((a, b) => b.value - a.value);

      // Build tie-preserving groups (`epsilon = 1e-6`)
      const tieGroups: Array<{ rank: number; value: number; planets: Q02ClassicalPlanet[] }> = [];
      for (const item of eligible) {
        const last = tieGroups[tieGroups.length - 1];
        if (last && Math.abs(last.value - item.value) < 1e-6) {
          last.planets.push(item.planet);
        } else {
          tieGroups.push({
            rank: tieGroups.length + 1,
            value: item.value,
            planets: [item.planet],
          });
        }
      }

      const isProvisional = eligible.some((e) => e.provisional);
      const data = shapeByDepth(depth, {
        r0: {
          dimension,
          eligibleScope: 'classical_7_planets_only',
          excludedSubjects: ['Rahu', 'Ketu', 'Ascendant'],
          topGroup: tieGroups[0] ?? null,
          tiesPreserved: true,
        },
        r1: {
          rankedTieGroups: tieGroups,
          missingSubjects: missing,
        },
        r2: {
          perPlanetValues: eligible.map((e) => ({
            planet: e.planet,
            value: e.value,
            unit: e.unit,
            provisional: e.provisional,
          })),
        },
        r3: {
          sourceEvidenceIdsByPlanet: Object.fromEntries(
            eligible.map((e) => [e.planet, e.sourceEvidenceIds])
          ),
        },
      });

      return {
        status: eligible.length > 0 ? 'complete' : 'partial',
        data,
        findings: [],
        entityRefs: eligible.map((e) =>
          makeEntityRef(snapshot, {
            kind: 'planet',
            entityId: e.planet,
            pillarId: 'planets',
            viewId: 'planets',
            sliceKey: 'planets',
            displayLabel: e.planet,
          })
        ),
        availableFollowUps: buildFollowUps(spec, request),
        limitations: [
          ...limitations,
          'Rahu, Ketu, and Ascendant are strictly excluded from classical 7-planet scale ranking.',
          ...(isProvisional ? ['Selected dimension depends on provisional Shadbala calculations.'] : []),
        ],
        verification: makeVerification(snapshot, spec, {
          provisionalTags: isProvisional ? ['shadbala_major_6'] : [],
        }),
        evidenceRefsCount: eligible.length,
        ruleRefsCount: 0,
      };
    }

    case 'getPlanetaryAuthority': {
      const targetSubj: Q04PlanetarySubject =
        (Q04_ELIGIBLE_PLANETARY_SUBJECTS as readonly string[]).includes(subject)
          ? (subject as Q04PlanetarySubject)
          : 'Jupiter';
      const p05 = k01ToK07.k03Authority.planetaryAuthorityEnrichment[targetSubj];
      const p09 = k01ToK07.k03Authority.functionalOrientationProfiles[targetSubj];
      const paiProf = q04.expandedForensic.planetaryAuthorityProfiles[targetSubj];

      const data = shapeByDepth(depth, {
        r0: {
          subject: targetSubj,
          canonicalCompositePai: null,
          compositeAuthorized: false,
          functionalRole: p09.role,
          ruledHouses: p09.directHouseLordships.ruledHouses,
        },
        r1: {
          objectiveAuthorities: Object.values(p05.objectiveAuthorities).map((o) => ({
            objectiveId: o.objectiveId,
            highestClassification: o.highestClassification,
            qualifiedRecordCount: o.qualifiedRecordCount,
          })),
          paiFocused: q04.focusedConsumption,
        },
        r2: {
          functionalOrientationDetail: p09,
          paiNormalized: paiProf,
        },
        r3: {
          cearRecordIds: p05.cearRecordIds,
          cearRecords: k01ToK07.k03Authority.cearRecords.filter((c) => c.subject.id === targetSubj),
        },
      });

      return {
        status: 'complete',
        data,
        findings: [],
        entityRefs: [
          makeEntityRef(snapshot, {
            kind: 'planet',
            entityId: targetSubj,
            pillarId: 'planets',
            viewId: 'planets',
            sliceKey: 'planets',
            displayLabel: targetSubj,
          }),
        ],
        availableFollowUps: buildFollowUps(spec, request),
        limitations,
        verification: makeVerification(snapshot, spec, {
          evidenceIds: p05.cearRecordIds,
          isMultidimensionalVector: true,
        }),
        evidenceRefsCount: p05.cearRecordIds.length,
        ruleRefsCount: 0,
      };
    }

    case 'getAscendantHealth': {
      const ascSlice = projectChartIntelligenceSlice(engineResult, 'ascendant', {
        houseFrame,
        laboratoryActive: Boolean(request.actorIsAdmin),
      });
      const lagnaProf = k01ToK07.k02State.ascendantConditionProfile;
      const ahiProfile = q03.expandedForensic.foundationalStructuralProfile;

      const data = shapeByDepth(depth, {
        r0: {
          canonicalCompositeAhi: null,
          compositeAuthorized: false,
          ascendantSign: lagnaProf.vedicD1.sign,
          signLord: lagnaProf.vedicD1.signLord,
          degreeInSign: lagnaProf.vedicD1.degreeInSign,
          sandhiOrBoundaryRisk: lagnaProf.sandhiAndTimeSensitivity.sandhiOrBoundaryRisk,
        },
        r1: {
          ahiDimensionsSummary: Object.fromEntries(
            Q03_DIMENSION_IDS.map((dim) => [
              dim,
              Object.values(q03.normalizedCanonical.dimensionVector).find(
                (d) => d.dimensionId === dim
              ) ?? null,
            ])
          ),
          lagnaLordReference: lagnaProf.lagnaLordReference,
        },
        r2: {
          sandhiAndTimeSensitivity: lagnaProf.sandhiAndTimeSensitivity,
          crossFrameAscendant: {
            vedicD1: lagnaProf.vedicD1,
            d9Navamsa: lagnaProf.d9Navamsa,
            kpCusp1: lagnaProf.kpCusp1,
            westernAscendant: lagnaProf.westernAscendant,
          },
        },
        r3: {
          foundationalStructuralProfile: ahiProfile,
          ascendantSlice: ascSlice.data,
        },
      });

      return {
        status: 'complete',
        data,
        findings: [],
        entityRefs: [
          makeEntityRef(snapshot, {
            kind: 'ascendant',
            entityId: 'Ascendant',
            pillarId: 'ascendant',
            viewId: 'ascendant',
            sliceKey: 'ascendant',
            displayLabel: `Ascendant (${lagnaProf.vedicD1.sign ?? 'Unknown'})`,
          }),
        ],
        availableFollowUps: buildFollowUps(spec, request),
        limitations: [...limitations, ...(spec.limitationNote ? [spec.limitationNote] : [])],
        verification: makeVerification(snapshot, spec, {
          evidenceIds: lagnaProf.sourceEvidenceIds,
          isMultidimensionalVector: true,
        }),
        evidenceRefsCount: lagnaProf.sourceEvidenceIds.length,
        ruleRefsCount: 0,
      };
    }

    case 'getNodalCondition': {
      const requestedNodes = (request.subjects?.length
        ? request.subjects
            .map(normalizeSubjectName)
            .filter((s): s is Q02LunarNode => s === 'Rahu' || s === 'Ketu')
        : subject === 'Rahu' || subject === 'Ketu'
        ? [subject]
        : [...Q02_LUNAR_NODES]) as Q02LunarNode[];

      const nodesData = requestedNodes.map((node) => {
        const k02Node = k01ToK07.k02State.nodalConditionProfiles[node];
        const q02FocusedNode = q02.focusedConsumption.nodalSubjects[node];
        const q02ExpandedNode = q02.expandedForensic.nodalConditionProfiles[node];
        return {
          node,
          entityRef: makeEntityRef(snapshot, {
            kind: 'planet',
            entityId: node,
            pillarId: 'planets',
            viewId: 'planets',
            sliceKey: 'planets',
            displayLabel: node,
          }),
          payload: shapeByDepth(depth, {
            r0: {
              node,
              canonicalCompositeNci: null,
              shadbalaAndBavFabricated: false,
              vedicPlacement: k02Node.vedicPlacement,
              nodeCalculationConvention: k02Node.nodeCalculationConvention,
            },
            r1: {
              dispositorDependency: k02Node.dispositorDependency,
              operatingConditions: k02Node.operatingConditions,
              focusedAxis: q02FocusedNode,
            },
            r2: {
              conjunctionAndAspectWitnesses: k02Node.conjunctionAndAspectWitnesses,
              chalitAndKp: k02Node.chalitAndKp,
              qs02MeanVsTrueSensitivity: q02ExpandedNode.qs02MeanVsTrueSensitivity,
            },
            r3: {
              fullThirteenFacetProfile: q02ExpandedNode,
            },
          }),
        };
      });

      return {
        status: 'complete',
        data: {
          canonicalCompositeNci: null,
          shadbalaAndBavFabricated: false,
          jointNodalAxisSummary: q02.expandedForensic.jointNodalAxisSummary,
          nodes: nodesData.map((n) => n.payload),
        },
        findings: [],
        entityRefs: nodesData.map((n) => n.entityRef),
        availableFollowUps: buildFollowUps(spec, request),
        limitations: [...limitations, ...(spec.limitationNote ? [spec.limitationNote] : [])],
        verification: makeVerification(snapshot, spec, {
          provisionalTags: ['node_convention:disclosed'],
          isMultidimensionalVector: true,
        }),
        evidenceRefsCount: requestedNodes.length * 4,
        ruleRefsCount: 0,
      };
    }

    case 'getHouseIntelligence': {
      const k08House = k08.houseDeliverabilityProfiles[targetHouse];
      const q07House =
        engineResult.q07q08?.q07ComparativeAndComposite.houseProfiles.byHouse?.[
          targetHouse as 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12
        ];
      const housesSlice = projectChartIntelligenceSlice(engineResult, 'houses', {
        houseFrame,
        laboratoryActive: Boolean(request.actorIsAdmin),
      });

      const data = shapeByDepth(depth, {
        r0: {
          houseNumber: targetHouse,
          requestedHouseFrame: houseFrame,
          deliverabilityStatus: k08House?.deliverabilityStatus ?? null,
          sign: k08House?.wholeSignName ?? null,
          lord: k08House?.bhaveshaSubject ?? null,
        },
        r1: {
          k08HouseDeliverability: k08House ?? null,
          q07HouseSummary: q07House ?? null,
        },
        r2: {
          bhavabalaAndSavComparison:
            engineResult.q07q08?.q07ComparativeAndComposite.houseProfiles.envelopes ?? null,
        },
        r3: {
          housesSlice: housesSlice.data,
        },
      });

      return {
        status: k08House ? 'complete' : 'partial',
        data,
        findings: [],
        entityRefs: [
          makeEntityRef(snapshot, {
            kind: 'house',
            entityId: String(targetHouse),
            pillarId: 'houses',
            viewId: 'houses',
            sliceKey: 'houses',
            displayLabel: `House ${targetHouse}`,
          }),
        ],
        availableFollowUps: buildFollowUps(spec, request),
        limitations: [...limitations, ...(spec.limitationNote ? [spec.limitationNote] : [])],
        verification: makeVerification(snapshot, spec, {
          provisionalTags: ['bhavabala'],
          isMultidimensionalVector: true,
        }),
        evidenceRefsCount: 1,
        ruleRefsCount: 0,
      };
    }

    case 'compareHouses': {
      const houses = (request.targetHouses?.length
        ? request.targetHouses.map(normalizeHouseNumber).filter((h): h is number => h !== null)
        : Array.from({ length: 12 }, (_, i) => i + 1)
      );
      const comparisonRows = houses.map((hn) => {
        const hProf = k08.houseDeliverabilityProfiles[hn];
        return {
          house: hn,
          sign: hProf?.wholeSignName ?? null,
          lord: hProf?.bhaveshaSubject ?? null,
          deliverabilityStatus: hProf?.deliverabilityStatus ?? null,
          supportingCount: hProf?.supportingChannels.length ?? 0,
          constrainingCount: hProf?.constrainingChannels.length ?? 0,
          savBindus:
            engineResult.compiledChart?.layerBMaster.frames.vedicLahiri.data?.ashtakavarga
              ?.sarvashtakavarga?.[
              ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'].indexOf(
                String(hProf?.wholeSignName || '')
              )
            ] ?? null,
        };
      });

      const data = shapeByDepth(depth, {
        r0: {
          comparedHouses: houses,
          canonicalScalarCollapseBlocked: true,
        },
        r1: {
          houseComparisonRows: comparisonRows,
        },
        r2: {
          q07HouseComparisons:
            engineResult.q07q08?.q07ComparativeAndComposite.houseProfiles.envelopes ?? null,
        },
        r3: {
          houseInterconnectionMatrix:
            k01ToK07.k06Structural.natalStructuralSignature.houseArchitecture
              .houseInterconnectionMatrix,
        },
      });

      return {
        status: 'complete',
        data,
        findings: [],
        entityRefs: houses.slice(0, 6).map((hn) =>
          makeEntityRef(snapshot, {
            kind: 'house',
            entityId: String(hn),
            pillarId: 'houses',
            viewId: 'houses',
            sliceKey: 'houses',
            displayLabel: `House ${hn}`,
          })
        ),
        availableFollowUps: buildFollowUps(spec, request),
        limitations: [...limitations, ...(spec.limitationNote ? [spec.limitationNote] : [])],
        verification: makeVerification(snapshot, spec, {
          provisionalTags: ['bhavabala'],
          isMultidimensionalVector: true,
        }),
        evidenceRefsCount: houses.length,
        ruleRefsCount: 0,
      };
    }

    case 'getHouseLordDeliverability': {
      const targetPlanets = (request.subjects?.length
        ? request.subjects
        : request.subject
        ? [request.subject]
        : [...Q02_CLASSICAL_PLANETS]
      )
        .map(normalizeSubjectName)
        .filter((s): s is PlanetaryStateSubjectName => Boolean(s));

      const records = targetPlanets.flatMap(
        (p) => k08.responsibilityProfilesByPlanet[p] ?? []
      );
      const filteredByHouse = request.targetHouse
        ? records.filter((r) => r.governedHouseNumber === request.targetHouse)
        : records;

      const data = shapeByDepth(depth, {
        r0: {
          dualLordshipIsolationEnforced: true,
          profilesCount: filteredByHouse.length,
          planetsIncluded: uniqueStrings(filteredByHouse.map((r) => r.subject)),
        },
        r1: {
          responsibilitySummaries: filteredByHouse.map((r) => ({
            responsibilityId: r.responsibilityId,
            planet: r.subject,
            governedHouse: r.governedHouseNumber,
            responsibilityKind: r.responsibilityKind,
            targetFunctionRef: r.targetFunctionRef,
            deliverabilityStatus: r.deliverabilityStatus,
            residualConstraints: r.operatingConstraints.residualConstraints,
          })),
        },
        r2: {
          detailedProfiles: filteredByHouse,
        },
        r3: {
          periodLordNatalDossiers: targetPlanets.map(
            (p) => k08.periodLordNatalDossiers[p] ?? null
          ),
        },
      });

      return {
        status: 'complete',
        data,
        findings: [],
        entityRefs: targetPlanets.slice(0, 5).map((p) =>
          makeEntityRef(snapshot, {
            kind: 'planet',
            entityId: p,
            pillarId: 'domains',
            viewId: 'domains',
            sliceKey: 'deliverability',
            displayLabel: p,
          })
        ),
        availableFollowUps: buildFollowUps(spec, request),
        limitations,
        verification: makeVerification(snapshot, spec, { isMultidimensionalVector: true }),
        evidenceRefsCount: filteredByHouse.length,
        ruleRefsCount: 0,
      };
    }

    default:
      throw new Error(`Unhandled AT02 toolId: ${spec.toolId}`);
  }
}

// ============================================================================
// AT03 — Yoga, Dosha & Configuration Tools (10)
// ============================================================================

function executeAt03Tool(
  spec: AnalyticalToolCapabilitySpec,
  request: AnalyticalToolRequest,
  snapshot: SnapshotBundle,
  depth: RetrievalDepth,
  houseFrame: ChartIntelligenceHouseFrame
): AdapterExecutionOutput {
  const { engineResult } = snapshot;
  const k05 = engineResult.k01ToK07?.k05Interaction;
  const q05q06 = engineResult.q05q06;
  const k08 = engineResult.k08;
  const k09 = engineResult.k09;

  if (!k05 || !q05q06 || !k08) {
    return {
      status: 'unavailable',
      data: null,
      findings: [],
      entityRefs: [],
      availableFollowUps: buildFollowUps(spec, request),
      limitations: [...snapshot.bridgeDisclosures, 'K05/Q05–Q06/K08 configuration bundles unavailable.'],
      verification: makeVerification(snapshot, spec, { trustCeiling: 'blocked' }),
      evidenceRefsCount: 0,
      ruleRefsCount: 0,
    };
  }

  const limitations = [...snapshot.bridgeDisclosures];
  const cfgFilter = request.configurationId?.trim() || null;
  const yogaProfiles = Object.values(q05q06.q05YogaStrength.profiles);
  const doshaProfiles = Object.values(q05q06.q06DoshaStrength.profiles);

  const cfgFoundationMap = new Map(
    q05q06.foundation.configurations.map((c) => [c.configurationId, c])
  );

  switch (spec.toolId) {
    case 'getYogaInventory': {
      const items = yogaProfiles.filter((y) => !cfgFilter || y.configurationId === cfgFilter);
      const data = shapeByDepth(depth, {
        r0: {
          totalYogasEvaluated: items.length,
          qualifiedCount: items.filter((y) => y.qualificationState === 'qualified').length,
          conditionalCount: items.filter((y) => y.qualificationState === 'conditionally_qualified').length,
          indeterminateCount: items.filter((y) => y.qualificationState === 'indeterminate').length,
        },
        r1: {
          yogaItems: items.map((y) => {
            const parts = cfgFoundationMap.get(y.configurationId)?.participants ?? [];
            return {
              configurationId: y.configurationId,
              title: y.name,
              qualificationState: y.qualificationState,
              threeValuedFormation: y.threeValuedResult,
              participants: parts.map((p) => `${p.subject ?? p.name}:${p.primaryRole}`),
            };
          }),
        },
        r2: {
          yogaProfiles: items,
        },
        r3: {
          yogasDoshasSlice: projectChartIntelligenceSlice(engineResult, 'yogas_doshas', {
            houseFrame,
            laboratoryActive: Boolean(request.actorIsAdmin),
          }).data,
        },
      });

      return {
        status: 'complete',
        data,
        findings: [],
        entityRefs: items.slice(0, 8).map((y) =>
          makeEntityRef(snapshot, {
            kind: 'yoga',
            entityId: y.configurationId,
            pillarId: 'yogas',
            viewId: 'yogas_doshas',
            sliceKey: 'yogas_doshas',
            displayLabel: y.name,
          })
        ),
        availableFollowUps: buildFollowUps(spec, request),
        limitations,
        verification: makeVerification(snapshot, spec, { isClassicalCalculation: true }),
        evidenceRefsCount: items.length,
        ruleRefsCount: 0,
      };
    }

    case 'getYogaIntelligence': {
      const items = yogaProfiles.filter((y) => !cfgFilter || y.configurationId === cfgFilter);
      const data = shapeByDepth(depth, {
        r0: {
          canonicalCompositeYsi: null,
          compositeAuthorized: false,
          dimensionsEvaluated: Q05_DIMENSION_IDS,
          count: items.length,
        },
        r1: {
          ysiSummaries: items.map((y) => ({
            configurationId: y.configurationId,
            title: y.name,
            qualificationState: y.qualificationState,
            canonicalCompositeYsi: null,
            fingerprints: q05q06.q05YogaStrength.fingerprints[y.configurationId] ?? null,
          })),
        },
        r2: {
          fullYsiDimensions: items.map((y) => ({
            configurationId: y.configurationId,
            dimensions: y.dimensions,
            trustCeiling: y.dependability.overallDependabilityCeiling,
          })),
        },
        r3: {
          q05Projections: q05q06.projections,
        },
      });

      return {
        status: 'complete',
        data,
        findings: [],
        entityRefs: items.slice(0, 6).map((y) =>
          makeEntityRef(snapshot, {
            kind: 'yoga',
            entityId: y.configurationId,
            pillarId: 'yogas',
            viewId: 'yogas_doshas',
            sliceKey: 'yogas_doshas',
            displayLabel: y.name,
          })
        ),
        availableFollowUps: buildFollowUps(spec, request),
        limitations: [...limitations, ...(spec.limitationNote ? [spec.limitationNote] : [])],
        verification: makeVerification(snapshot, spec, { isMultidimensionalVector: true }),
        evidenceRefsCount: items.length,
        ruleRefsCount: 0,
      };
    }

    case 'getDoshaInventory': {
      const items = doshaProfiles.filter((d) => !cfgFilter || d.configurationId === cfgFilter);
      const data = shapeByDepth(depth, {
        r0: {
          totalDoshasEvaluated: items.length,
          qualifiedCount: items.filter((d) => d.qualificationState === 'qualified').length,
          baselinePreservedWithMitigation: true,
        },
        r1: {
          doshaItems: items.map((d) => ({
            configurationId: d.configurationId,
            title: d.name,
            qualificationState: d.qualificationState,
            threeValuedFormation: d.threeValuedResult,
            cancellationPresent: d.mitigationCancellationTransformation.qualifiedCancellationApplied,
            compensationPresent: d.independentCompensation.hasIndependentCompensation,
          })),
        },
        r2: {
          doshaProfiles: items,
        },
        r3: {
          cancellationVsCompensationRecords: k05.cancellationVsCompensationRecords,
        },
      });

      return {
        status: 'complete',
        data,
        findings: [],
        entityRefs: items.slice(0, 8).map((d) =>
          makeEntityRef(snapshot, {
            kind: 'dosha',
            entityId: d.configurationId,
            pillarId: 'doshas',
            viewId: 'yogas_doshas',
            sliceKey: 'yogas_doshas',
            displayLabel: d.name,
          })
        ),
        availableFollowUps: buildFollowUps(spec, request),
        limitations: [...limitations, ...(spec.limitationNote ? [spec.limitationNote] : [])],
        verification: makeVerification(snapshot, spec, { isClassicalCalculation: true }),
        evidenceRefsCount: items.length,
        ruleRefsCount: 0,
      };
    }

    case 'getDoshaIntelligence': {
      const items = doshaProfiles.filter((d) => !cfgFilter || d.configurationId === cfgFilter);
      const data = shapeByDepth(depth, {
        r0: {
          canonicalCompositeDsi: null,
          compositeAuthorized: false,
          dimensionsEvaluated: Q06_DIMENSION_IDS,
          count: items.length,
        },
        r1: {
          dsiSummaries: items.map((d) => ({
            configurationId: d.configurationId,
            title: d.name,
            qualificationState: d.qualificationState,
            canonicalCompositeDsi: null,
            mitigationCancellation: d.mitigationCancellationTransformation,
            residualCondition: d.residualCondition,
            independentCompensation: d.independentCompensation,
            fingerprints: q05q06.q06DoshaStrength.fingerprints[d.configurationId] ?? null,
          })),
        },
        r2: {
          fullDsiDimensions: items,
        },
        r3: {
          k05NeechaBhangaAudit: k05.neechaBhangaAudit,
          q06Focused: q05q06.focusedConsumption,
        },
      });

      return {
        status: 'complete',
        data,
        findings: [],
        entityRefs: items.slice(0, 6).map((d) =>
          makeEntityRef(snapshot, {
            kind: 'dosha',
            entityId: d.configurationId,
            pillarId: 'doshas',
            viewId: 'yogas_doshas',
            sliceKey: 'yogas_doshas',
            displayLabel: d.name,
          })
        ),
        availableFollowUps: buildFollowUps(spec, request),
        limitations: [...limitations, ...(spec.limitationNote ? [spec.limitationNote] : [])],
        verification: makeVerification(snapshot, spec, { isMultidimensionalVector: true }),
        evidenceRefsCount: items.length,
        ruleRefsCount: 0,
      };
    }

    case 'rankConfigurations': {
      const data = shapeByDepth(depth, {
        r0: {
          crossPolarCollapseBlocked: true,
          yogaRankingsCount: q05q06.q05YogaStrength.rankings.length,
          doshaRankingsCount: q05q06.q06DoshaStrength.rankings.length,
        },
        r1: {
          yogaRankings: q05q06.q05YogaStrength.rankings,
          doshaRankings: q05q06.q06DoshaStrength.rankings,
        },
        r2: {
          dimensionsAndComparison: q05q06.dimensionsAndComparison,
        },
        r3: {
          contextualChartReferences: q05q06.contextualChartReferences,
        },
      });
      return {
        status: 'complete',
        data,
        findings: [],
        entityRefs: [],
        availableFollowUps: buildFollowUps(spec, request),
        limitations,
        verification: makeVerification(snapshot, spec, { isMultidimensionalVector: true }),
        evidenceRefsCount: yogaProfiles.length + doshaProfiles.length,
        ruleRefsCount: 0,
      };
    }

    case 'getConfigurationParticipants': {
      const allConfigs = [...yogaProfiles, ...doshaProfiles].filter(
        (c) => !cfgFilter || c.configurationId === cfgFilter
      );
      const data = shapeByDepth(depth, {
        r0: {
          configurationsCount: allConfigs.length,
        },
        r1: {
          participantRoles: allConfigs.map((c) => ({
            configurationId: c.configurationId,
            title: c.name,
            participants: cfgFoundationMap.get(c.configurationId)?.participants ?? [],
          })),
        },
        r2: {
          participantWithQ02Health: allConfigs.map((c) => {
            const parts = cfgFoundationMap.get(c.configurationId)?.participants ?? [];
            return {
              configurationId: c.configurationId,
              participants: parts.map((p) => ({
                ...p,
                q02Snapshot:
                  p.subject &&
                  (Q02_CLASSICAL_PLANETS as readonly string[]).includes(p.subject)
                    ? engineResult.q02?.focusedConsumption.classicalPlanets[
                        p.subject as Q02ClassicalPlanet
                      ]?.keyMetrics ?? null
                    : null,
              })),
            };
          }),
        },
        r3: {
          k05IntegrityRecords: k05.configurationIntegrityRecords,
        },
      });
      return {
        status: 'complete',
        data,
        findings: [],
        entityRefs: [],
        availableFollowUps: buildFollowUps(spec, request),
        limitations,
        verification: makeVerification(snapshot, spec),
        evidenceRefsCount: allConfigs.length,
        ruleRefsCount: 0,
      };
    }

    case 'getConfigurationModifications': {
      const modSlice = projectChartIntelligenceSlice(engineResult, 'modifications', {
        houseFrame,
        laboratoryActive: Boolean(request.actorIsAdmin),
      });
      const data = shapeByDepth(depth, {
        r0: {
          pmlEntriesCount: k05.pml.entries.length,
          i05VsI06RecordsCount: k05.cancellationVsCompensationRecords.length,
        },
        r1: {
          cancellationVsCompensation: k05.cancellationVsCompensationRecords,
          neechaBhangaAudit: k05.neechaBhangaAudit,
        },
        r2: {
          pmlEntries: k05.pml.entries,
        },
        r3: {
          modificationsSlice: modSlice.data,
        },
      });
      return {
        status: 'complete',
        data,
        findings: [],
        entityRefs: [],
        availableFollowUps: buildFollowUps(spec, request),
        limitations,
        verification: makeVerification(snapshot, spec),
        evidenceRefsCount: k05.pml.entries.length,
        ruleRefsCount: k05.pml.entries.length,
      };
    }

    case 'getConfigurationClusters': {
      const clusters = q05q06.foundation.clusters;
      const data = shapeByDepth(depth, {
        r0: {
          clustersCount: clusters.length,
          yogaInflationGuarded: true,
        },
        r1: {
          clusters,
        },
        r2: {
          configurationIntegrityRecords: k05.configurationIntegrityRecords,
        },
        r3: {
          emergentConfigurations: k05.emergentConfigurations,
        },
      });
      return {
        status: 'complete',
        data,
        findings: [],
        entityRefs: clusters.slice(0, 6).map((cl) =>
          makeEntityRef(snapshot, {
            kind: 'cluster',
            entityId: cl.clusterId,
            pillarId: 'yogas',
            viewId: 'yogas_doshas',
            sliceKey: 'yogas_doshas',
            displayLabel: cl.clusterId,
          })
        ),
        availableFollowUps: buildFollowUps(spec, request),
        limitations,
        verification: makeVerification(snapshot, spec),
        evidenceRefsCount: clusters.length,
        ruleRefsCount: 0,
      };
    }

    case 'getConfigurationDeliverability': {
      const cdrs = k08.configurationDeliverabilityRecords.filter(
        (c) => !cfgFilter || c.configurationEntityId === cfgFilter
      );
      const isSupportedStatus = (s: string) => s === 'established' || s === 'supported';
      const data = shapeByDepth(depth, {
        r0: {
          totalRecords: cdrs.length,
          deliverableCount: cdrs.filter((c) => isSupportedStatus(c.deliverabilityStatus)).length,
          conditionalOrBlockedCount: cdrs.filter(
            (c) => !isSupportedStatus(c.deliverabilityStatus)
          ).length,
        },
        r1: {
          configurationDeliverabilitySummaries: cdrs.map((c) => ({
            configurationId: c.configurationEntityId,
            title: c.name,
            formationStatus: c.formationValidity,
            deliverabilityStatus: c.deliverabilityStatus,
            prerequisiteRefs: c.prerequisiteRefs,
            residualConstraints: c.modificationsAndConflicts.residualConstraints,
          })),
        },
        r2: {
          fullConfigurationDeliverabilityRecords: cdrs,
        },
        r3: {
          k08ConfigurationProjections: {
            yoga: k08.backendProjections?.yoga_deliverability_index ?? null,
            dosha: k08.backendProjections?.dosha_deliverability_index ?? null,
          },
        },
      });
      return {
        status: 'complete',
        data,
        findings: [],
        entityRefs: [],
        availableFollowUps: buildFollowUps(spec, request),
        limitations,
        verification: makeVerification(snapshot, spec),
        evidenceRefsCount: cdrs.length,
        ruleRefsCount: 0,
      };
    }

    case 'getConfigurationActivation': {
      const dyn = resolveT01ToT04DynamicBundle(request, snapshot);
      const cars = (k09?.configurationActivations ?? []).filter(
        (c) => !cfgFilter || c.configurationEntityId === cfgFilter
      );
      const ytap = (dyn?.t04.yogaTemporalProfilesYTAP ?? []).filter(
        (c) => !cfgFilter || c.configurationEntityId === cfgFilter
      );
      const dtap = (dyn?.t04.doshaTemporalProfilesDTAP ?? []).filter(
        (c) => !cfgFilter || c.configurationEntityId === cfgFilter
      );
      const ephemStatus = dyn
        ? resolveEphemerisToolRuntimeStatus(dyn, spec.toolId)
        : { status: 'partial' as AnalyticalToolResponseStatus, inputLimitedNotes: ['Fallback snapshot only.'] };

      const data = shapeByDepth(depth, {
        r0: {
          referenceDateIso: snapshot.referenceDateIso,
          targetUtcIso: dyn?.t01.timebase.targetUtcIso ?? engineResult.targetUtcIso,
          qualifiedYogasCount: ytap.filter((y) => y.activationStatus === 'qualified').length,
          conditionalYogasCount: ytap.filter((y) => y.activationStatus === 'conditional').length,
          qualifiedDoshasCount: dtap.filter((d) => d.activationStatus === 'qualified').length,
          blockedByNatalPrerequisiteCount: [...ytap, ...dtap].filter(
            (x) => x.activationStatus === 'blocked_by_natal_prerequisite'
          ).length,
          totalRecords: ytap.length + dtap.length || cars.length,
        },
        r1: {
          yogaTemporalProfilesYTAP: ytap,
          doshaTemporalProfilesDTAP: dtap,
          configurationActivations: cars,
          t01TemporalStub: buildT01TemporalProjectionStub(snapshot, dyn),
        },
        r2: {
          activeStack: dyn?.t02.activeStack ?? k09?.activeStack ?? null,
          orderedModifications: dyn?.t04.orderedInteractionsAndModifications.filter((m) => m.stage === 4) ?? [],
        },
        r3: {
          r01RulesReferenced: dyn?.t04.r01RulesReferenced ?? [],
          r03RulesReferenced: dyn?.t04.r03RulesReferenced ?? [],
          r05RulesReferenced: dyn?.t04.r05RulesReferenced ?? [],
          r06RulesReferenced: dyn?.t04.r06RulesReferenced ?? [],
          k09ConfigurationActivationProjection:
            k09?.backendProjections.configuration_activation_index ?? null,
        },
      });
      return {
        status: ephemStatus.status,
        data,
        findings: [],
        entityRefs: [...ytap, ...dtap].slice(0, 8).map((cfg) =>
          makeEntityRef(snapshot, {
            kind: cfg.kind === 'DTAP' ? 'dosha' : 'yoga',
            entityId: cfg.configurationEntityId,
            pillarId: 'yogas',
            viewId: 'temporal',
            sliceKey: 'temporal',
            displayLabel: cfg.name,
          })
        ),
        availableFollowUps: buildFollowUps(spec, request),
        limitations: [...limitations, ...ephemStatus.inputLimitedNotes],
        verification: makeVerification(snapshot, spec, {
          hasMethodologicalCaveat: ephemStatus.status !== 'complete',
          epistemicNotices: ephemStatus.inputLimitedNotes,
        }),
        evidenceRefsCount: ytap.length + dtap.length || cars.length,
        ruleRefsCount: (dyn?.t04.r01RulesReferenced.length ?? 0) + (dyn?.t04.r05RulesReferenced.length ?? 0) + (dyn?.t04.r06RulesReferenced.length ?? 0),
      };
    }

    default:
      throw new Error(`Unhandled AT03 toolId: ${spec.toolId}`);
  }
}

// ============================================================================
// AT04 — Relational, Dependency & Conflict Tools (10)
// ============================================================================

function executeAt04Tool(
  spec: AnalyticalToolCapabilitySpec,
  request: AnalyticalToolRequest,
  snapshot: SnapshotBundle,
  depth: RetrievalDepth,
  houseFrame: ChartIntelligenceHouseFrame
): AdapterExecutionOutput {
  const { engineResult } = snapshot;
  const k01ToK07 = engineResult.k01ToK07;
  const k08 = engineResult.k08;
  if (!k01ToK07 || !k08) {
    return {
      status: 'unavailable',
      data: null,
      findings: [],
      entityRefs: [],
      availableFollowUps: buildFollowUps(spec, request),
      limitations: [...snapshot.bridgeDisclosures, 'K04–K08 structural bundles unavailable.'],
      verification: makeVerification(snapshot, spec, { trustCeiling: 'blocked' }),
      evidenceRefsCount: 0,
      ruleRefsCount: 0,
    };
  }

  const subject = normalizeSubjectName(request.subject);
  const k04 = k01ToK07.k04Relational;
  const k05 = k01ToK07.k05Interaction;
  const k06 = k01ToK07.k06Structural;
  const k07 = k01ToK07.k07Conflict;
  const limitations = [...snapshot.bridgeDisclosures];

  switch (spec.toolId) {
    case 'getPlanetaryRelationships': {
      const edges = k04.nig.edges.filter(
        (e) =>
          !subject ||
          e.sourceEntityId.includes(subject) ||
          e.targetEntityId.includes(subject)
      );
      const data = shapeByDepth(depth, {
        r0: {
          totalEdgesMatched: edges.length,
          totalNigNodes: k04.nig.nodes.length,
        },
        r1: {
          edgesCompact: edges.slice(0, 40).map((e) => ({
            id: e.relationshipId,
            source: e.sourceEntityId,
            target: e.targetEntityId,
            type: e.relationshipType,
            frame: e.chartFrame,
            qualification: e.qualificationStatus,
          })),
        },
        r2: {
          fullMatchedEdges: edges.slice(0, 120),
        },
        r3: {
          nigVerificationStats: k04.nig.verificationStats,
          allEdges: k04.nig.edges,
        },
      });
      return {
        status: 'complete',
        data,
        findings: [],
        entityRefs: [],
        availableFollowUps: buildFollowUps(spec, request),
        limitations,
        verification: makeVerification(snapshot, spec),
        evidenceRefsCount: edges.length,
        ruleRefsCount: 0,
      };
    }

    case 'getDispositorNetwork': {
      const d1 = k04.dispositorAnalysis.primaryD1Frame;
      const dispSlice = projectChartIntelligenceSlice(engineResult, 'dispositors', {
        houseFrame,
        laboratoryActive: Boolean(request.actorIsAdmin),
      });
      const data = shapeByDepth(depth, {
        r0: {
          analyzedFrames: k04.dispositorAnalysis.analyzedFrames,
          d1Dci: d1?.dci.dci ?? null,
          terminalBasinsCount: d1?.terminalBasins.length ?? 0,
          hasSingleFinalDispositor: d1?.hasSingleFinalDispositor ?? false,
          singleFinalDispositor: d1?.singleFinalDispositorEntityId ?? null,
        },
        r1: {
          terminalBasins: d1?.terminalBasins ?? [],
          mutualDispositorPairs: d1?.mutualDispositorPairs ?? [],
          cyclicDispositorSafeguards: k05.dependencyTransmissionRecords.cyclicDispositorSafeguards,
        },
        r2: {
          subjectProfiles: d1?.subjectProfiles ?? null,
          allAnalyzedFrames: k04.dispositorAnalysis.frames,
        },
        r3: {
          dispositorsSlice: dispSlice.data,
        },
      });
      return {
        status: 'complete',
        data,
        findings: [],
        entityRefs: (d1?.terminalBasins ?? []).map((b) =>
          makeEntityRef(snapshot, {
            kind: 'scc',
            entityId: b.basinId,
            pillarId: 'relational',
            viewId: 'dispositors',
            sliceKey: 'dispositors',
            displayLabel: b.sinkMembers.join(' ↔ '),
          })
        ),
        availableFollowUps: buildFollowUps(spec, request),
        limitations,
        verification: makeVerification(snapshot, spec),
        evidenceRefsCount: d1?.terminalBasins.length ?? 0,
        ruleRefsCount: 0,
      };
    }

    case 'getDependencyPath': {
      const targetKey = subject ?? 'Jupiter';
      const d1Profile = k04.dispositorAnalysis.primaryD1Frame?.subjectProfiles[targetKey] ?? null;
      const feps = k08.functionalExpressionPathways.filter(
        (f) => f.participantRefs.some((p) => p.includes(targetKey)) || f.mandatoryComponentRefs.some((p) => p.includes(targetKey))
      );
      const data = shapeByDepth(depth, {
        r0: {
          subject: targetKey,
          directDispositor: d1Profile?.directDispositorSubject ?? null,
          hopsToTerminalBasin: d1Profile?.properties.depth.hopsToTerminalBasin ?? null,
          inCycle: d1Profile?.properties.depth.isInCycle ?? false,
          matchingPathwaysCount: feps.length,
        },
        r1: {
          dispositorProperties: d1Profile?.properties ?? null,
          pathwaySummaries: feps.slice(0, 10).map((f) => ({
            pathwayId: f.id,
            kind: f.architectureKind,
            orientation: f.orientation,
            status: f.deliverabilityStatus,
            nodes: f.participantRefs,
          })),
        },
        r2: {
          fullMatchedPathways: feps.slice(0, 25),
        },
        r3: {
          functionalExpressionGraph: k08.functionalExpressionGraph ?? null,
        },
      });
      return {
        status: 'complete',
        data,
        findings: [],
        entityRefs: feps.slice(0, 5).map((f) =>
          makeEntityRef(snapshot, {
            kind: 'pathway',
            entityId: f.id,
            pillarId: 'domains',
            viewId: 'deliverability',
            sliceKey: 'deliverability',
            displayLabel: f.id,
          })
        ),
        availableFollowUps: buildFollowUps(spec, request),
        limitations,
        verification: makeVerification(snapshot, spec),
        evidenceRefsCount: feps.length,
        ruleRefsCount: 0,
      };
    }

    case 'getStructuralDominance': {
      const depArch = k06.natalStructuralSignature.dependencyArchitecture;
      const authDist = k06.natalStructuralSignature.authorityDistribution;
      const q04Dist = engineResult.q04?.expandedForensic.authorityDistribution ?? null;
      const data = shapeByDepth(depth, {
        r0: {
          collectiveCoresCount: depArch.collectivePlanetaryCores.length,
          authorityConcentration: authDist,
        },
        r1: {
          collectivePlanetaryCores: depArch.collectivePlanetaryCores,
          q04AuthorityDistribution: q04Dist,
        },
        r2: {
          structuralFindings: k06.findings.slice(0, 20),
        },
        r3: {
          k06Projections: k06.projections,
        },
      });
      return {
        status: 'complete',
        data,
        findings: [],
        entityRefs: [],
        availableFollowUps: buildFollowUps(spec, request),
        limitations,
        verification: makeVerification(snapshot, spec),
        evidenceRefsCount: depArch.collectivePlanetaryCores.length,
        ruleRefsCount: 0,
      };
    }

    case 'getInfluenceFootprint': {
      const fps = subject
        ? { [subject]: k04.p08InfluenceFootprint.subjectFootprints[subject] }
        : k04.p08InfluenceFootprint.subjectFootprints;
      const data = shapeByDepth(depth, {
        r0: {
          subjectsIncluded: Object.keys(fps),
          semanticCounts: Object.fromEntries(
            Object.entries(fps).map(([k, v]) => [k, v?.semanticCountBreakdown ?? null])
          ),
        },
        r1: {
          subjectFootprintsCompact: Object.fromEntries(
            Object.entries(fps).map(([k, v]) => [
              k,
              {
                semanticCountBreakdown: v?.semanticCountBreakdown ?? null,
                directFootprintCount:
                  v?.semanticCountBreakdown.d1Lahiri.uniqueOccupiedHouseCount ??
                  v?.directOccupancy.length ??
                  0,
              },
            ])
          ),
        },
        r2: {
          detailedFootprints: fps,
        },
        r3: {
          fullP08InfluenceFootprint: k04.p08InfluenceFootprint,
        },
      });
      return {
        status: 'complete',
        data,
        findings: [],
        entityRefs: [],
        availableFollowUps: buildFollowUps(spec, request),
        limitations,
        verification: makeVerification(snapshot, spec),
        evidenceRefsCount: Object.keys(fps).length,
        ruleRefsCount: 0,
      };
    }

    case 'getStructuralBottlenecks': {
      const k06Bottlenecks = k06.natalStructuralSignature.vulnerabilityProfile.bottlenecks;
      const k08Bottlenecks = k08.bottlenecks;
      const data = shapeByDepth(depth, {
        r0: {
          k06BottlenecksCount: k06Bottlenecks.length,
          k08FunctionalBottlenecksCount: k08Bottlenecks.length,
        },
        r1: {
          k06Bottlenecks: k06Bottlenecks.slice(0, 12),
          k08Bottlenecks: k08Bottlenecks.slice(0, 12),
        },
        r2: {
          dependencyConcentrations: k08.dependencyConcentrations,
        },
        r3: {
          criticalityProfile: k06.natalStructuralSignature.criticalityProfile,
          prerequisiteLedger: k08.prerequisiteLedger,
        },
      });
      return {
        status: 'complete',
        data,
        findings: [],
        entityRefs: k08Bottlenecks.slice(0, 6).map((b) =>
          makeEntityRef(snapshot, {
            kind: 'bottleneck',
            entityId: b.bottleneckId,
            pillarId: 'structural',
            viewId: 'structural',
            sliceKey: 'structural',
            displayLabel: b.limitingComponentRef,
          })
        ),
        availableFollowUps: buildFollowUps(spec, request),
        limitations,
        verification: makeVerification(snapshot, spec),
        evidenceRefsCount: k06Bottlenecks.length + k08Bottlenecks.length,
        ruleRefsCount: 0,
      };
    }

    case 'getStructuralResilience': {
      const resProfile = k06.natalStructuralSignature.resilienceProfile;
      const emerg = k06.natalStructuralSignature.robustnessProfile.emergentPatterns;
      const altPairs = (k08.pathwayOverlaps ?? []).filter((p) => p.independentRedundancyContributed);
      const data = shapeByDepth(depth, {
        r0: {
          emergentPatternsCount: emerg.length,
          independentRedundantPairsCount: altPairs.length,
        },
        r1: {
          resilienceProfile: resProfile,
          emergentPatterns: emerg,
        },
        r2: {
          independentAlternativePathwayPairs: altPairs.slice(0, 20),
          k08FunctionalResilience: k08.backendProjections?.functional_resilience_profile ?? null,
        },
        r3: {
          sensitivityScenarios: k08.stressTestScenarios ?? [],
        },
      });
      return {
        status: 'complete',
        data,
        findings: [],
        entityRefs: [],
        availableFollowUps: buildFollowUps(spec, request),
        limitations,
        verification: makeVerification(snapshot, spec),
        evidenceRefsCount: altPairs.length,
        ruleRefsCount: 0,
      };
    }

    case 'getInteractionLedger': {
      const pmlEntries = subject
        ? k05.pml.entries.filter((e) => e.targetEntity.id.includes(subject))
        : k05.pml.entries;
      const data = shapeByDepth(depth, {
        r0: {
          pmlEntriesCount: pmlEntries.length,
          baselinePreservedImmutable: k05.baselineClonesImmutable,
        },
        r1: {
          pmlSummary: pmlEntries.slice(0, 25).map((e) => ({
            entryId: e.modificationId,
            target: e.targetEntity.id,
            mechanism: e.mechanism,
            original: e.originalState.qualitativeClass ?? e.originalState.status,
            residual: e.residualState.residualStatus,
            summary: e.appliedModification.summary,
          })),
        },
        r2: {
          fullPmlEntries: pmlEntries.slice(0, 60),
          orderingAudit: k05.orderingAudit,
        },
        r3: {
          stateTransitions: k05.stateTransitions,
          unresolvedRequirements: k05.unresolvedRequirements,
        },
      });
      return {
        status: 'complete',
        data,
        findings: [],
        entityRefs: [],
        availableFollowUps: buildFollowUps(spec, request),
        limitations,
        verification: makeVerification(snapshot, spec),
        evidenceRefsCount: pmlEntries.length,
        ruleRefsCount: pmlEntries.length,
      };
    }

    case 'getConflictIntelligence': {
      const cirs = subject
        ? k07.cirRecords.filter((c) => c.subjects.some((s) => s.includes(subject)))
        : k07.cirRecords;
      const data = shapeByDepth(depth, {
        r0: {
          totalCirsMatched: cirs.length,
          totalChartCirs: k07.countsSummary.totalCirs,
          totalRers: k07.countsSummary.totalRers,
          unreconcilableComputationalCount: k07.countsSummary.unreconcilableComputationalCount,
        },
        r1: {
          cirsCompact: cirs.slice(0, 25).map((c) => ({
            conflictId: c.conflictId,
            family: c.primaryConflictFamily,
            relationshipClass: c.relationshipClass,
            propositionRef: c.propositionRef,
            sideA: c.structuredRationale.sideASummary,
            sideB: c.structuredRationale.sideBSummary,
            reconciliationStatus: c.reconciliationStatus,
          })),
        },
        r2: {
          fourAxisStatusDistribution: k07.fourAxisStatusDistribution,
          natalConflictSignature: k07.natalConflictSignature,
        },
        r3: {
          fullCirRecords: cirs,
          reconciliationExecutionRecords: k07.reconciliationExecutionRecords,
          conflictSlice: projectChartIntelligenceSlice(engineResult, 'conflicts', {
            houseFrame,
            laboratoryActive: Boolean(request.actorIsAdmin),
          }).data,
        },
      });
      return {
        status: 'complete',
        data,
        findings: [],
        entityRefs: cirs.slice(0, 6).map((c) =>
          makeEntityRef(snapshot, {
            kind: 'conflict',
            entityId: c.conflictId,
            pillarId: 'structural',
            viewId: 'conflicts',
            sliceKey: 'conflicts',
            displayLabel: c.conflictId,
          })
        ),
        availableFollowUps: buildFollowUps(spec, request),
        limitations,
        verification: makeVerification(snapshot, spec),
        evidenceRefsCount: cirs.length,
        ruleRefsCount: k07.countsSummary.totalRers,
      };
    }

    case 'getNatalStructuralSignature': {
      const data = shapeByDepth(depth, {
        r0: {
          k06NssSchemaVersion: k06.nssSchemaVersion,
          k07NcsFingerprints: k07.natalConflictSignature.activeFingerprintIds,
          k08NdsFingerprints: k08.natalDeliverabilitySignature.fingerprints
            .filter((f) => f.active)
            .map((f) => f.fingerprintId),
        },
        r1: {
          k06StructuralSummary: k06.focusedConsumption,
          k08DeliverabilitySummary: k08.natalDeliverabilitySignature.competingAxesPreserved,
        },
        r2: {
          natalStructuralSignature: k06.natalStructuralSignature,
          natalConflictSignature: k07.natalConflictSignature,
        },
        r3: {
          natalDeliverabilitySignature: k08.natalDeliverabilitySignature,
        },
      });
      return {
        status: 'complete',
        data,
        findings: [],
        entityRefs: [],
        availableFollowUps: buildFollowUps(spec, request),
        limitations,
        verification: makeVerification(snapshot, spec),
        evidenceRefsCount: k06.findings.length,
        ruleRefsCount: 0,
      };
    }

    default:
      throw new Error(`Unhandled AT04 toolId: ${spec.toolId}`);
  }
}

// ============================================================================
// AT05 — Functional Deliverability & Life-Domain Tools (9)
// ============================================================================

function executeAt05Tool(
  spec: AnalyticalToolCapabilitySpec,
  request: AnalyticalToolRequest,
  snapshot: SnapshotBundle,
  depth: RetrievalDepth
): AdapterExecutionOutput {
  const { engineResult } = snapshot;
  const k08 = engineResult.k08;
  if (!k08) {
    return {
      status: 'unavailable',
      data: null,
      findings: [],
      entityRefs: [],
      availableFollowUps: buildFollowUps(spec, request),
      limitations: [...snapshot.bridgeDisclosures, 'K08 deliverability engine unavailable.'],
      verification: makeVerification(snapshot, spec, { trustCeiling: 'blocked' }),
      evidenceRefsCount: 0,
      ruleRefsCount: 0,
    };
  }

  const domainId = normalizeDomainId(request.domainId);
  const selectedDomains: K08DomainId[] = domainId ? [domainId] : [...K08_DOMAIN_IDS];
  const limitations = [...snapshot.bridgeDisclosures];

  switch (spec.toolId) {
    case 'getDomainIntelligence': {
      const profiles = selectedDomains.map((d) => k08.domainDeliverability[d]);
      const data = shapeByDepth(depth, {
        r0: {
          domainsEvaluated: selectedDomains,
          domainSummaries: profiles.map((p) => ({
            domain: p.domain,
            deliverabilityStatus: p.functionalDeliverabilitySummary,
            subfunctionsCount: p.subfunctions.length,
          })),
        },
        r1: {
          subfunctionSnapshots: profiles.map((p) => ({
            domain: p.domain,
            subfunctions: p.subfunctions.map((sf) => ({
              subfunctionId: sf.subfunctionId,
              label: sf.label,
              deliverabilityStatus: sf.deliverabilityStatus,
              supportChannelSummary: sf.supportChannelSummary,
              constraintChannelSummary: sf.constraintChannelSummary,
            })),
          })),
        },
        r2: {
          fullDomainDeliverabilityProfiles: profiles,
        },
        r3: {
          potentialVsDeliverabilityMatrix: k08.potentialDeliverabilityMatrix ?? [],
        },
      });
      return {
        status: 'complete',
        data,
        findings: [],
        entityRefs: selectedDomains.map((d) =>
          makeEntityRef(snapshot, {
            kind: 'domain',
            entityId: d,
            pillarId: 'domains',
            viewId: 'domains',
            sliceKey: 'domains',
            displayLabel: d,
          })
        ),
        availableFollowUps: buildFollowUps(spec, request),
        limitations: [...limitations, ...(spec.limitationNote ? [spec.limitationNote] : [])],
        verification: makeVerification(snapshot, spec),
        evidenceRefsCount: profiles.length,
        ruleRefsCount: 0,
      };
    }

    case 'getFunctionalPathways': {
      const subj = normalizeSubjectName(request.subject);
      const feps = k08.functionalExpressionPathways.filter((f) => {
        if (domainId && !f.targetFunctionRef.includes(domainId)) {
          // fallback filter on participants if targetFunctionRef is planet/house scoped
          const domProfs = k08.domainDeliverability[domainId].subfunctions;
          const refs = new Set(
            domProfs.flatMap((sf) => [...sf.supportingPathwayRefs, ...sf.constrainingPathwayRefs])
          );
          if (!refs.has(f.id)) return false;
        }
        if (subj && !f.participantRefs.some((p) => p.includes(subj))) return false;
        return true;
      });

      const data = shapeByDepth(depth, {
        r0: {
          pathwaysMatchedCount: feps.length,
          totalPathwaysCount: k08.functionalExpressionPathways.length,
        },
        r1: {
          pathwaySummaries: feps.slice(0, 20).map((f) => ({
            pathwayId: f.id,
            kind: f.architectureKind,
            orientation: f.orientation,
            status: f.deliverabilityStatus,
            drivers: f.mandatoryComponentRefs,
          })),
        },
        r2: {
          fullPathways: feps.slice(0, 50),
        },
        r3: {
          functionalExpressionGraph: k08.functionalExpressionGraph ?? null,
        },
      });
      return {
        status: 'complete',
        data,
        findings: [],
        entityRefs: [],
        availableFollowUps: buildFollowUps(spec, request),
        limitations,
        verification: makeVerification(snapshot, spec),
        evidenceRefsCount: feps.length,
        ruleRefsCount: 0,
      };
    }

    case 'getFunctionalDeliverability': {
      const subj = normalizeSubjectName(request.subject);
      const fdrs = (k08.functionalDeliverabilityRecords ?? []).filter(
        (r) => !subj || r.subjectRefs.some((s) => s.includes(subj))
      );
      const data = shapeByDepth(depth, {
        r0: {
          recordsCount: fdrs.length,
          independentFromTemporalDasha: k08.independentFromTemporalDasha,
        },
        r1: {
          deliverabilitySummaries: fdrs.slice(0, 20).map((r) => ({
            id: r.id,
            functionRef: r.functionRef,
            deliverabilityStatus: r.deliverabilityStatus,
            qualificationStatus: r.qualificationStatus,
            robustnessStatus: r.robustnessStatus,
          })),
        },
        r2: {
          fullRecords: fdrs.slice(0, 50),
          prerequisiteLedger: k08.prerequisiteLedger,
        },
        r3: {
          threeTierDeliverabilityOutputs: k08.threeTierOutputs,
        },
      });
      return {
        status: 'complete',
        data,
        findings: [],
        entityRefs: [],
        availableFollowUps: buildFollowUps(spec, request),
        limitations,
        verification: makeVerification(snapshot, spec),
        evidenceRefsCount: fdrs.length,
        ruleRefsCount: (k08.r05RulesExecuted ?? []).length,
      };
    }

    case 'getDomainSupport': {
      const supportProfiles = selectedDomains.map((d) => {
        const prof = k08.domainDeliverability[d];
        return {
          domain: d,
          supportingArchitectureRefs: prof.supportingArchitectureRefs,
          subfunctionSupportChannels: prof.subfunctions.map((sf) => ({
            subfunctionId: sf.subfunctionId,
            label: sf.label,
            supportingPathwayRefs: sf.supportingPathwayRefs,
            supportChannelSummary: sf.supportChannelSummary,
          })),
        };
      });
      const data = shapeByDepth(depth, {
        r0: {
          domainsCount: supportProfiles.length,
          channelIsolationPreserved: 'D_S_separated_from_D_C',
        },
        r1: {
          supportChannels: supportProfiles,
        },
        r2: {
          potentialMechanismsByDomain: Object.fromEntries(
            selectedDomains.map((d) => [d, k08.domainDeliverability[d].potentialMechanisms])
          ),
        },
        r3: {
          supportingPathwaysDetail: k08.functionalExpressionPathways.filter(
            (p) => p.orientation === 'supporting'
          ),
        },
      });
      return {
        status: 'complete',
        data,
        findings: [],
        entityRefs: [],
        availableFollowUps: buildFollowUps(spec, request),
        limitations,
        verification: makeVerification(snapshot, spec),
        evidenceRefsCount: supportProfiles.length,
        ruleRefsCount: 0,
      };
    }

    case 'getDomainConstraints': {
      const constraintProfiles = selectedDomains.map((d) => {
        const prof = k08.domainDeliverability[d];
        return {
          domain: d,
          constrainingArchitectureRefs: prof.constrainingArchitectureRefs,
          criticalDependencyRefs: prof.criticalDependencyRefs,
          subfunctionConstraintChannels: prof.subfunctions.map((sf) => ({
            subfunctionId: sf.subfunctionId,
            label: sf.label,
            constrainingPathwayRefs: sf.constrainingPathwayRefs,
            prerequisiteRefs: sf.prerequisiteRefs,
            constraintChannelSummary: sf.constraintChannelSummary,
          })),
        };
      });
      const data = shapeByDepth(depth, {
        r0: {
          domainsCount: constraintProfiles.length,
          channelIsolationPreserved: 'D_C_separated_from_D_S',
        },
        r1: {
          constraintChannels: constraintProfiles,
        },
        r2: {
          bottlenecks: k08.bottlenecks,
        },
        r3: {
          residualConstraintExplorer: k08.backendProjections?.residual_constraint_explorer ?? null,
        },
      });
      return {
        status: 'complete',
        data,
        findings: [],
        entityRefs: [],
        availableFollowUps: buildFollowUps(spec, request),
        limitations,
        verification: makeVerification(snapshot, spec),
        evidenceRefsCount: constraintProfiles.length,
        ruleRefsCount: 0,
      };
    }

    case 'getAlternativePathways': {
      const allOverlaps = k08.pathwayOverlaps ?? [];
      const disjoint = allOverlaps.filter((p) => p.independentRedundancyContributed);
      const data = shapeByDepth(depth, {
        r0: {
          totalOverlapPairsEvaluated: allOverlaps.length,
          independentAlternativePairsCount: disjoint.length,
        },
        r1: {
          disjointAlternativePairs: disjoint.slice(0, 20),
        },
        r2: {
          allPathwayOverlaps: allOverlaps.slice(0, 50),
        },
        r3: {
          alternativePathwayExplorer: k08.backendProjections?.alternative_pathway_explorer ?? null,
        },
      });
      return {
        status: 'complete',
        data,
        findings: [],
        entityRefs: [],
        availableFollowUps: buildFollowUps(spec, request),
        limitations,
        verification: makeVerification(snapshot, spec),
        evidenceRefsCount: disjoint.length,
        ruleRefsCount: 0,
      };
    }

    case 'compareDomains': {
      const requestedDomains = (request.params?.domains && Array.isArray(request.params.domains)
        ? (request.params.domains as string[]).map(normalizeDomainId).filter((d): d is K08DomainId => Boolean(d))
        : selectedDomains
      );
      const rows = requestedDomains.map((d) => {
        const p = k08.domainDeliverability[d];
        return {
          domain: d,
          deliverabilityStatus: p.functionalDeliverabilitySummary,
          supportingCount: p.supportingArchitectureRefs.length,
          constrainingCount: p.constrainingArchitectureRefs.length,
          criticalDependenciesCount: p.criticalDependencyRefs.length,
          structuralResilienceNote: p.structuralResilienceNote,
        };
      });
      const data = shapeByDepth(depth, {
        r0: {
          comparedDomains: requestedDomains,
          canonicalScalarDomainRankingBlocked: true,
        },
        r1: {
          domainComparisonRows: rows,
        },
        r2: {
          potentialDeliverabilityMatrix: (k08.potentialDeliverabilityMatrix ?? []).filter((m) =>
            requestedDomains.some((d) => m.targetRef.includes(d))
          ),
        },
        r3: {
          domainDeliverabilityMatrices: k08.backendProjections?.domain_deliverability_matrices ?? null,
        },
      });
      return {
        status: 'complete',
        data,
        findings: [],
        entityRefs: [],
        availableFollowUps: buildFollowUps(spec, request),
        limitations,
        verification: makeVerification(snapshot, spec),
        evidenceRefsCount: rows.length,
        ruleRefsCount: 0,
      };
    }

    case 'getCrossDomainRelationships': {
      const data = shapeByDepth(depth, {
        r0: {
          sharedDependencyConcentrationsCount: k08.dependencyConcentrations.length,
        },
        r1: {
          dependencyConcentrations: k08.dependencyConcentrations,
        },
        r2: {
          k06CrossDomainOverlaps: Object.fromEntries(
            K08_DOMAIN_IDS.map((d) => [d, k08.domainDeliverability[d].k06OverlapDomains])
          ),
        },
        r3: {
          dependencyConcentrationProjection:
            k08.backendProjections?.dependency_concentration_profile ?? null,
        },
      });
      return {
        status: 'complete',
        data,
        findings: [],
        entityRefs: [],
        availableFollowUps: buildFollowUps(spec, request),
        limitations,
        verification: makeVerification(snapshot, spec),
        evidenceRefsCount: k08.dependencyConcentrations.length,
        ruleRefsCount: 0,
      };
    }

    case 'getDomainMatrix': {
      const cells = domainId
        ? k08.domainPlanetMatrix.filter((c) => c.domain === domainId)
        : k08.domainPlanetMatrix;
      const data = shapeByDepth(depth, {
        r0: {
          matrixCellsCount: cells.length,
          domainsCount: domainId ? 1 : K08_DOMAIN_IDS.length,
        },
        r1: {
          matrixCellsCompact: cells.map((c) => ({
            domain: c.domain,
            planet: c.planet,
            orientationTag: c.orientationTag,
            deliverabilityStatus: c.deliverabilityStatus,
          })),
        },
        r2: {
          fullMatrixCells: cells,
        },
        r3: {
          domainPlanetProjection: k08.backendProjections?.domain_planet_matrix ?? null,
        },
      });
      return {
        status: 'complete',
        data,
        findings: [],
        entityRefs: [],
        availableFollowUps: buildFollowUps(spec, request),
        limitations,
        verification: makeVerification(snapshot, spec),
        evidenceRefsCount: cells.length,
        ruleRefsCount: 0,
      };
    }

    default:
      throw new Error(`Unhandled AT05 toolId: ${spec.toolId}`);
  }
}

// ============================================================================
// AT06 — Timing, Period, Transit & Activation Tools (14: 6 P5 complete/ephemeris-aware, 1 partial, 7 P6 unavailable)
// ============================================================================

function executeAt06Tool(
  spec: AnalyticalToolCapabilitySpec,
  request: AnalyticalToolRequest,
  snapshot: SnapshotBundle,
  depth: RetrievalDepth
): AdapterExecutionOutput {
  const { engineResult } = snapshot;
  const k09 = engineResult.k09;
  const dyn = resolveT01ToT04DynamicBundle(request, snapshot);
  const t01Stub = buildT01TemporalProjectionStub(snapshot, dyn);
  const limitations = [
    ...snapshot.bridgeDisclosures,
    ...(spec.limitationNote ? [spec.limitationNote] : []),
  ];

  // Note: P6 unavailable AT06 tools are intercepted at gateway / here cleanly with zero fabricated timing
  if (spec.status === 'unavailable' || !k09 || !dyn) {
    return {
      status: 'unavailable',
      data: null,
      findings: [],
      entityRefs: [],
      availableFollowUps: [
        {
          axis: 'temporal',
          recommendedToolId: 'getCurrentPeriods',
          recommendedDepth: 'R1',
          reason: 'Inspect active T01/T02 5-level periods and T03/T04 temporal activation.',
        },
      ],
      limitations,
      verification: makeVerification(snapshot, spec, {
        trustCeiling: spec.status === 'unavailable' ? 'unavailable' : 'blocked',
        hasMethodologicalCaveat: true,
      }),
      evidenceRefsCount: 0,
      ruleRefsCount: 0,
    };
  }

  switch (spec.toolId) {
    case 'getCurrentPeriods': {
      const data = shapeByDepth(depth, {
        r0: {
          temporalScope: 't01_t02_dynamic_periods',
          referenceDateIso: dyn.t01.timebase.referenceDateIso,
          targetUtcIso: dyn.t01.timebase.targetUtcIso,
          julianDayUt: dyn.t01.timebase.julianDayUt,
          ianaTimezone: dyn.t01.timebase.ianaTimezone,
          convention: dyn.t01.timebase.convention,
          activeStack: dyn.t02.activeStack,
          hierarchyWeightsAuthorized: false,
          canonicalCompositePeriodScore: null,
        },
        r1: {
          activeIntervals: dyn.t02.activeIntervals,
          upcomingTransitions: k09.transitions,
          structuralTurnover: dyn.t02.structuralTurnover,
          t01TemporalStub: t01Stub,
        },
        r2: {
          conventionComparisonShiftsDays: dyn.t01.timebase.conventionComparisonShiftsDays,
          boundaryEvents: dyn.t01.boundaryEvents,
          atigSummary: {
            atigId: dyn.t01.atig.atigId,
            natalImmutabilityVerified: dyn.t01.atig.natalImmutabilityVerified,
            nodeCountByLayer: dyn.t01.atig.nodeCountByLayer,
            edgeCountByLayer: dyn.t01.atig.edgeCountByLayer,
            deduplicatedAliasCount: dyn.t01.atig.deduplicatedAliasCount,
          },
          invalidationKeys: dyn.t01.invalidationKeys,
        },
        r3: {
          atigNodes: dyn.t01.atig.nodes,
          atigEdges: dyn.t01.atig.edges,
          dossierCollectionIndexPP01ToPP20: dyn.t02.dossierCollectionIndexPP01ToPP20,
          vimshottariChronologyProjection: k09.backendProjections.vimshottari_chronology_tree,
        },
      });
      return {
        status: 'complete',
        data,
        findings: [],
        entityRefs: [
          makeEntityRef(snapshot, {
            kind: 'period',
            entityId: `${dyn.t02.activeStack.mahadasha ?? 'Unknown'}-${dyn.t02.activeStack.antardasha ?? 'Unknown'}`,
            pillarId: 'timing',
            viewId: 'temporal',
            sliceKey: 'temporal',
            displayLabel: `${dyn.t02.activeStack.mahadasha ?? ''}/${dyn.t02.activeStack.antardasha ?? ''}`,
          }),
        ],
        availableFollowUps: buildFollowUps(spec, request),
        limitations: [...limitations, ...dyn.t01.limitations],
        verification: makeVerification(snapshot, spec),
        evidenceRefsCount: dyn.t02.activeIntervals.length,
        ruleRefsCount: k09.r06RulesExecuted.length,
      };
    }

    case 'getPeriodLordIntelligence': {
      const subj = normalizeSubjectName(request.subject);
      const tpapProfiles = subj
        ? dyn.t02.tpapProfiles.filter((d) => d.planet === subj)
        : dyn.t02.tpapProfiles;
      const authorities = subj
        ? k09.temporalAuthorityProfiles.filter((a) => a.lord === subj)
        : k09.temporalAuthorityProfiles;

      const data = shapeByDepth(depth, {
        r0: {
          temporalScope: 't02_tpap_period_lord_intelligence',
          activeStack: dyn.t02.activeStack,
          tpapCount: tpapProfiles.length,
          periodAuthorityConcentrationPac: dyn.t02.periodAuthorityConcentrationPac,
          hierarchyWeightsAuthorized: false,
          canonicalCompositePeriodScore: null,
        },
        r1: {
          tpapProfiles,
          deduplicationAudit: dyn.t02.deduplicationAudit,
          preservedResidualConstraints: dyn.t02.preservedResidualConstraints,
          t01TemporalStub: t01Stub,
        },
        r2: {
          temporalAuthorityProfiles: authorities,
          k08NatalDeliverabilityDossiers: Object.values(
            engineResult.k08?.periodLordNatalDossiers ?? {}
          ),
        },
        r3: {
          dossierCollectionIndexPP01ToPP20: dyn.t02.dossierCollectionIndexPP01ToPP20,
          periodLordProjection: k09.backendProjections.period_lord_intelligence_dossiers,
        },
      });
      return {
        status: 'complete',
        data,
        findings: [],
        entityRefs: tpapProfiles.map((tp) =>
          makeEntityRef(snapshot, {
            kind: 'planet',
            entityId: tp.planet,
            pillarId: 'timing',
            viewId: 'temporal',
            sliceKey: 'temporal',
            displayLabel: `${tp.planet} (${tp.activeLevels.join('+')})`,
          })
        ),
        availableFollowUps: buildFollowUps(spec, request),
        limitations: [...limitations, ...dyn.t02.limitations],
        verification: makeVerification(snapshot, spec),
        evidenceRefsCount: tpapProfiles.length,
        ruleRefsCount: k09.r06RulesExecuted.length,
      };
    }

    case 'getPeriodInteractions': {
      const data = shapeByDepth(depth, {
        r0: {
          temporalScope: 't02_deduplicated_co_period_interactions',
          activeStack: dyn.t02.activeStack,
          pairsCount: dyn.t02.coPeriodInteractions.length,
          activeSignaturesCount: dyn.t02.structuralSignatures.filter((s) => s.active).length,
          repeatedLordsDetected: dyn.t02.deduplicationAudit.repeatedLordsDetected,
        },
        r1: {
          coPeriodInteractions: dyn.t02.coPeriodInteractions,
          structuralSignatures: dyn.t02.structuralSignatures,
          structuralTurnover: dyn.t02.structuralTurnover,
          t01TemporalStub: t01Stub,
        },
        r2: {
          deduplicationAudit: dyn.t02.deduplicationAudit,
          conflictReconciliationLedger: k09.conflictReconciliationLedger,
        },
        r3: {
          coPeriodProjection: k09.backendProjections.co_period_interaction_matrix,
        },
      });
      return {
        status: 'complete',
        data,
        findings: [],
        entityRefs: [],
        availableFollowUps: buildFollowUps(spec, request),
        limitations: [...limitations, ...dyn.t02.limitations],
        verification: makeVerification(snapshot, spec),
        evidenceRefsCount: dyn.t02.coPeriodInteractions.length,
        ruleRefsCount: k09.r06RulesExecuted.length,
      };
    }

    case 'getTransitIntelligence': {
      const subj = normalizeSubjectName(request.subject);
      const bodies = subj
        ? dyn.t03.transitBodiesAtTarget.filter((t) => t.planet === subj)
        : dyn.t03.transitBodiesAtTarget;
      const contacts = subj
        ? dyn.t03.contacts.filter(
            (i) => i.transitingPlanet === subj || i.natalTargetRef === `natal:${subj}`
          )
        : dyn.t03.contacts;
      const ephemStatus = resolveEphemerisToolRuntimeStatus(dyn, spec.toolId);

      if (ephemStatus.status === 'unavailable') {
        return {
          status: 'unavailable',
          data: null,
          findings: [],
          entityRefs: [],
          availableFollowUps: buildFollowUps(spec, request),
          limitations: [...limitations, ...ephemStatus.inputLimitedNotes],
          verification: makeVerification(snapshot, spec, {
            trustCeiling: 'unavailable',
            hasMethodologicalCaveat: true,
          }),
          evidenceRefsCount: 0,
          ruleRefsCount: 0,
        };
      }

      const data = shapeByDepth(depth, {
        r0: {
          temporalScope: 't03_dynamic_transit_intelligence',
          referenceDateIso: dyn.t01.timebase.referenceDateIso,
          targetUtcIso: dyn.t01.timebase.targetUtcIso,
          provenance: dyn.t03.ephemerisSeries.provenance,
          precisionClass: dyn.t03.ephemerisSeries.precisionClass,
          outerPlanetsSupported: dyn.t03.ephemerisSeries.outerPlanetsSupported,
          velocitiesAvailableForOuterPlanets: dyn.t03.ephemerisSeries.velocitiesAvailableForOuterPlanets,
          compositeTransitScoreAuthorized: false,
          contactsCount: contacts.length,
        },
        r1: {
          transitBodiesAtTarget: bodies,
          contacts: contacts.slice(0, 24),
          ashtakavargaBindings: dyn.t03.ashtakavargaBindings,
          t01TemporalStub: t01Stub,
        },
        r2: {
          allContacts: contacts,
          natalSusceptibilities: dyn.t03.natalSusceptibilities,
          periodAlignments: dyn.t03.periodAlignments,
        },
        r3: {
          deferredMechanisms: T03_DEFERRED_MECHANISMS_REGISTRY,
          transitProjection: k09.backendProjections.transit_natal_interaction_matrix,
        },
      });
      return {
        status: ephemStatus.status,
        data,
        findings: [],
        entityRefs: bodies
          .filter((b) => b.longitudeDeg !== null)
          .slice(0, 6)
          .map((t) =>
            makeEntityRef(snapshot, {
              kind: 'transit',
              entityId: t.planet,
              pillarId: 'timing',
              viewId: 'temporal',
              sliceKey: 'temporal',
              displayLabel: `Transit ${t.planet} (${t.signName ?? 'n/a'})`,
            })
          ),
        availableFollowUps: buildFollowUps(spec, request),
        limitations: [...limitations, ...dyn.t03.limitations, ...ephemStatus.inputLimitedNotes],
        verification: makeVerification(snapshot, spec, {
          hasMethodologicalCaveat: ephemStatus.status !== 'complete',
          epistemicNotices: ephemStatus.inputLimitedNotes,
        }),
        evidenceRefsCount: bodies.length + contacts.length,
        ruleRefsCount: k09.r06RulesExecuted.length,
      };
    }

    case 'getTransitEpisodes': {
      const subj = normalizeSubjectName(request.subject);
      const episodes = subj
        ? dyn.t03.retrogradeEpisodes.filter((e) => e.planet === subj)
        : dyn.t03.retrogradeEpisodes;
      const multiPassContacts = (subj
        ? dyn.t03.contacts.filter((c) => c.transitingPlanet === subj)
        : dyn.t03.contacts
      ).map((c) => ({
        contactId: c.contactId,
        parentEpisodeId: c.parentEpisodeId,
        transitingPlanet: c.transitingPlanet,
        natalTargetRef: c.natalTargetRef,
        interactionCode: c.interactionCode,
        phaseAtTarget: c.phaseAtTarget,
        velocityStatus: c.velocityStatus,
        multiPassRecurrenceCount: c.multiPassRecurrenceCount,
        deduplicatedFromParentEpisode: c.deduplicatedFromParentEpisode,
        passes: c.passes,
        persistence: c.persistence,
      }));

      const ephemStatus = resolveEphemerisToolRuntimeStatus(dyn, spec.toolId);
      if (ephemStatus.status === 'unavailable') {
        return {
          status: 'unavailable',
          data: null,
          findings: [],
          entityRefs: [],
          availableFollowUps: buildFollowUps(spec, request),
          limitations: [...limitations, ...ephemStatus.inputLimitedNotes],
          verification: makeVerification(snapshot, spec, {
            trustCeiling: 'unavailable',
            hasMethodologicalCaveat: true,
          }),
          evidenceRefsCount: 0,
          ruleRefsCount: 0,
        };
      }

      const data = shapeByDepth(depth, {
        r0: {
          temporalScope: 't03_retrograde_and_multipass_episodes',
          provenance: dyn.t03.ephemerisSeries.provenance,
          precisionClass: dyn.t03.ephemerisSeries.precisionClass,
          instantsCount: dyn.t03.ephemerisSeries.instants.length,
          retrogradeEpisodesCount: episodes.length,
          multiPassContactsCount: multiPassContacts.filter((m) => m.multiPassRecurrenceCount > 1).length,
        },
        r1: {
          retrogradeEpisodes: episodes,
          contactEpisodes: multiPassContacts.slice(0, 24),
          t01TemporalStub: t01Stub,
        },
        r2: {
          allContactEpisodes: multiPassContacts,
        },
        r3: {
          deferredMechanisms: T03_DEFERRED_MECHANISMS_REGISTRY,
          seriesHash: dyn.t03.ephemerisSeries.seriesHash,
        },
      });
      return {
        status: ephemStatus.status,
        data,
        findings: [],
        entityRefs: episodes.map((ep) =>
          makeEntityRef(snapshot, {
            kind: 'transit',
            entityId: ep.planet,
            pillarId: 'timing',
            viewId: 'temporal',
            sliceKey: 'temporal',
            displayLabel: `${ep.planet} Rx Episode (${ep.phaseAtTargetInstant})`,
          })
        ),
        availableFollowUps: buildFollowUps(spec, request),
        limitations: [...limitations, ...dyn.t03.limitations, ...ephemStatus.inputLimitedNotes],
        verification: makeVerification(snapshot, spec, {
          hasMethodologicalCaveat: ephemStatus.status !== 'complete',
          epistemicNotices: ephemStatus.inputLimitedNotes,
        }),
        evidenceRefsCount: episodes.length + multiPassContacts.length,
        ruleRefsCount: k09.r06RulesExecuted.length,
      };
    }

    case 'getTemporalActivation': {
      const subj = normalizeSubjectName(request.subject);
      const records = subj
        ? dyn.t04.activationRecords.filter((r) => r.subjectRef.toLowerCase().includes(subj.toLowerCase()))
        : dyn.t04.activationRecords;
      const ephemStatus = resolveEphemerisToolRuntimeStatus(dyn, spec.toolId);

      const data = shapeByDepth(depth, {
        r0: {
          temporalScope: 't04_three_valued_activation',
          referenceDateIso: dyn.t04.referenceDateIso,
          targetUtcIso: dyn.t04.targetUtcIso,
          k08BaselineChartHash: dyn.t04.k08BaselineChartHash,
          k08ImmutabilityVerified: dyn.t04.k08ImmutabilityVerified,
          qualifiedCount: records.filter((r) => r.activationStatus === 'qualified').length,
          conditionalCount: records.filter((r) => r.activationStatus === 'conditional').length,
          blockedNaiveContactCount: records.filter((r) => r.blockedNaiveContactOnly).length,
          blockedPeriodOnlyCount: records.filter((r) => r.blockedPeriodOwnershipOnly).length,
          canonicalUniversalActivationScore: null,
          compositeAuthorized: false,
        },
        r1: {
          activationRecords: records.slice(0, 24),
          activationDependencyGraph: dyn.t04.activationDependencyGraph,
          emergentStructuresES: dyn.t04.emergentStructuresES,
          t01TemporalStub: t01Stub,
        },
        r2: {
          allActivationRecords: records,
          orderedInteractionsAndModifications: dyn.t04.orderedInteractionsAndModifications,
          temporalFunctionalPathwaysTFEP: dyn.t04.temporalFunctionalPathwaysTFEP,
          residualRecordsTR: dyn.t04.residualRecordsTR,
        },
        r3: {
          stageOrderExecuted: dyn.t04.stageOrderExecuted,
          r01RulesReferenced: dyn.t04.r01RulesReferenced,
          r03RulesReferenced: dyn.t04.r03RulesReferenced,
          r05RulesReferenced: dyn.t04.r05RulesReferenced,
          r06RulesReferenced: dyn.t04.r06RulesReferenced,
          atigSummary: {
            atigId: dyn.t01.atig.atigId,
            nodeCountByLayer: dyn.t01.atig.nodeCountByLayer,
            edgeCountByLayer: dyn.t01.atig.edgeCountByLayer,
          },
        },
      });
      return {
        status: ephemStatus.status === 'unavailable' ? 'partial' : ephemStatus.status,
        data,
        findings: [],
        entityRefs: [],
        availableFollowUps: buildFollowUps(spec, request),
        limitations: [...limitations, ...dyn.t04.limitations, ...ephemStatus.inputLimitedNotes],
        verification: makeVerification(snapshot, spec, {
          hasMethodologicalCaveat: ephemStatus.status !== 'complete',
          epistemicNotices: ephemStatus.inputLimitedNotes,
        }),
        evidenceRefsCount: records.length,
        ruleRefsCount:
          dyn.t04.r01RulesReferenced.length +
          dyn.t04.r03RulesReferenced.length +
          dyn.t04.r05RulesReferenced.length +
          dyn.t04.r06RulesReferenced.length,
      };
    }

    case 'getDynamicDomainProfile': {
      const t05 = resolveT05DynamicForBundle(request, snapshot, dyn);
      const reqDomain = normalizeDomainId(request.domainId);
      const selectedProfiles = reqDomain ? [t05.domainProfiles[reqDomain]] : t05.domainProfilesList;
      const ephemStatus = resolveEphemerisToolRuntimeStatus(dyn, spec.toolId);

      const data = shapeByDepth(depth, {
        r0: {
          temporalScope: 't05_dynamic_domain_profile',
          referenceDateIso: t05.referenceDateIso,
          targetUtcIso: t05.targetUtcIso,
          k08BaselineChartHash: t05.k08BaselineChartHash,
          k08ImmutabilityVerified: t05.k08ImmutabilityVerified,
          domainCount: selectedProfiles.length,
          canonicalUniversalDomainScore: null,
          pdaProductCollapseAuthorized: false,
          compositeAuthorized: false,
          domainsSummary: selectedProfiles.map((p) => ({
            domain: p.domain,
            natalBaselineStatus: p.natalDomainBaselineStatus,
            activelySupportedCount: p.temporalSupportArchitecture.activelySupportedSubfunctionsCount,
            constrainedOrBlockedCount: p.temporalConstraintArchitecture.constrainedOrBlockedSubfunctionsCount,
            salienceBand: p.emphasisProfile.salienceBand,
            activationDensityClass: p.intensityProfile.activationDensityClass,
            trajectoryDirectionTag: p.momentumProfile.trajectoryDirectionTag,
            resilienceClass: p.resilienceProfile.resilienceClass,
          })),
        },
        r1: {
          domainProfiles: selectedProfiles,
          dynamicStructuralSignatureDTSS: t05.dynamicStructuralSignatureDTSS,
          t01TemporalStub: t01Stub,
        },
        r2: {
          crossDomainInteractions: reqDomain
            ? t05.crossDomainInteractions.filter((c) => c.domainA === reqDomain || c.domainB === reqDomain)
            : t05.crossDomainInteractions,
          functionalSegments: reqDomain
            ? t05.functionalSegments.filter((f) => f.domain === reqDomain)
            : t05.functionalSegments,
        },
        r3: {
          allDomainProfiles: t05.domainProfiles,
          r06RulesReferenced: t05.r06RulesReferenced,
        },
      });
      return {
        status: ephemStatus.status === 'unavailable' ? 'partial' : ephemStatus.status,
        data,
        findings: [],
        entityRefs: selectedProfiles.map((p) =>
          makeEntityRef(snapshot, {
            kind: 'domain',
            entityId: p.domain,
            pillarId: 'domains',
            viewId: 'domains',
            sliceKey: 'domains',
            displayLabel: `Dynamic ${p.domain}`,
          })
        ),
        availableFollowUps: buildFollowUps(spec, request),
        limitations: [...limitations, ...t05.limitations, ...ephemStatus.inputLimitedNotes],
        verification: makeVerification(snapshot, spec, {
          hasMethodologicalCaveat: ephemStatus.status !== 'complete',
          epistemicNotices: ephemStatus.inputLimitedNotes,
          isMultidimensionalVector: true,
        }),
        evidenceRefsCount: selectedProfiles.reduce((s, p) => s + p.dynamicFunctionalRecords.length, 0),
        ruleRefsCount: t05.r06RulesReferenced.length,
      };
    }

    case 'getLifePhases': {
      const t05 = resolveT05DynamicForBundle(request, snapshot, dyn);
      const ephemStatus = resolveEphemerisToolRuntimeStatus(dyn, spec.toolId);

      const data = shapeByDepth(depth, {
        r0: {
          temporalScope: 't05_persistent_life_phases',
          horizonStartUtcIso: t05.horizonStartUtcIso,
          horizonEndUtcExclusiveIso: t05.horizonEndUtcExclusiveIso,
          emergentPhasesCount: t05.emergentPhasesELPR.length,
          phasesEqualRawDashaBoundaries: t05.phasesEqualRawDashaBoundaries,
          spansAcrossDashaBoundariesCount: t05.spansAcrossDashaBoundariesCount,
          splitsWithinSingleDashaCount: t05.splitsWithinSingleDashaCount,
          activePhaseAtTarget: t05.dynamicStructuralSignatureDTSS.phase.activePhaseArchetypeAtTarget,
        },
        r1: {
          emergentPhasesELPR: t05.emergentPhasesELPR,
          phaseTransitions: t05.phaseTransitions,
          t01TemporalStub: t01Stub,
        },
        r2: {
          functionalSegments: t05.functionalSegments,
          dynamicStructuralSignatureDTSS: t05.dynamicStructuralSignatureDTSS,
        },
        r3: {
          atomicSegments: t05.atomicSegments,
          r06RulesReferenced: t05.r06RulesReferenced,
        },
      });
      return {
        status: ephemStatus.status === 'unavailable' ? 'partial' : ephemStatus.status,
        data,
        findings: [],
        entityRefs: t05.emergentPhasesELPR.slice(0, 6).map((ph) =>
          makeEntityRef(snapshot, {
            kind: 'period',
            entityId: ph.phaseId,
            pillarId: 'timing',
            viewId: 'temporal',
            sliceKey: 'temporal',
            displayLabel: ph.label,
          })
        ),
        availableFollowUps: buildFollowUps(spec, request),
        limitations: [...limitations, ...t05.limitations, ...ephemStatus.inputLimitedNotes],
        verification: makeVerification(snapshot, spec, {
          hasMethodologicalCaveat: ephemStatus.status !== 'complete',
          epistemicNotices: ephemStatus.inputLimitedNotes,
        }),
        evidenceRefsCount: t05.emergentPhasesELPR.length + t05.atomicSegments.length,
        ruleRefsCount: t05.r06RulesReferenced.length,
      };
    }

    case 'getTimingConvergence': {
      const t06 = resolveT06ConvergenceForBundle(request, snapshot, dyn);
      const ephemStatus = resolveEphemerisToolRuntimeStatus(dyn, spec.toolId);
      const strictCustom = Boolean(request.params?.strictCustomWindowsOnly);

      const data = shapeByDepth(depth, {
        r0: {
          temporalScope: 't06_multi_clock_convergence',
          propositionRef: t06.multiClockDossierMCCD.propositionRef,
          verdict: t06.multiClockDossierMCCD.verdict,
          rawSupportingMethodCount: t06.multiClockDossierMCCD.rawSupportingMethodCount,
          uniqueSupportingClockCount: t06.multiClockDossierMCCD.uniqueSupportingClockCount,
          uniqueSupportingLineageCount: t06.multiClockDossierMCCD.uniqueSupportingLineageCount,
          independentConfirmationAchieved: t06.multiClockDossierMCCD.independentConfirmationAchieved,
          inflatedSharedLineageDetected: t06.multiClockDossierMCCD.inflatedSharedLineageDetected,
          contradictionCount: t06.multiClockDossierMCCD.contradictionCount,
          mandatoryExclusionPresent: t06.multiClockDossierMCCD.mandatoryExclusionPresent,
          canonicalConvergenceScore: null,
          compositeAuthorized: false,
        },
        r1: {
          multiClockDossierMCCD: t06.multiClockDossierMCCD,
          divergences: t06.divergences,
          evaluatedWindows: t06.evaluatedWindows,
          t01TemporalStub: t01Stub,
        },
        r2: {
          pairwiseAssessments: t06.pairwiseAssessments,
          leaveOneMethodOutLOMO: t06.leaveOneMethodOutLOMO,
          leaveOneClockOrClusterOutLOCO: t06.leaveOneClockOrClusterOutLOCO,
        },
        r3: {
          methodRegistry: t06.methodRegistry,
          r06RulesReferenced: t06.r06RulesReferenced,
        },
      });
      return {
        status: strictCustom ? 'complete' : ephemStatus.status === 'unavailable' ? 'partial' : ephemStatus.status,
        data,
        findings: [],
        entityRefs: [],
        availableFollowUps: buildFollowUps(spec, request),
        limitations: [...limitations, ...t06.limitations, ...ephemStatus.inputLimitedNotes],
        verification: makeVerification(snapshot, spec, {
          hasMethodologicalCaveat: !strictCustom && ephemStatus.status !== 'complete',
          epistemicNotices: ephemStatus.inputLimitedNotes,
        }),
        evidenceRefsCount: t06.evaluatedWindows.length + t06.pairwiseAssessments.length,
        ruleRefsCount: t06.r06RulesReferenced.length,
      };
    }

    case 'findCandidateWindows': {
      const t07 = resolveT07WindowsForBundle(request, snapshot, dyn);
      const ephemStatus = resolveEphemerisToolRuntimeStatus(dyn, spec.toolId);
      const hasCustomSpecs = Array.isArray(request.params?.customPathwaySpecs) && (request.params!.customPathwaySpecs as unknown[]).length > 0;

      const data = shapeByDepth(depth, {
        r0: {
          temporalScope: 't07_candidate_timing_windows',
          propositionRef: t07.eventPropositionEPR.propositionRef,
          domain: t07.eventPropositionEPR.domain,
          ladderLevel: t07.eventPropositionEPR.ladderLevel,
          mandatoryPrerequisitesSatisfied: t07.eventPropositionEPR.mandatoryPrerequisitesSatisfied,
          validCandidateWindowsCount: t07.candidateWindows.length,
          blockedPathwaysCount: t07.blockedPathways.length,
          canonicalEventProbability: null,
          probabilityAuthorized: false,
        },
        r1: {
          eventPropositionEPR: t07.eventPropositionEPR,
          actionPropositionAPR: t07.actionPropositionAPR,
          candidateWindows: t07.candidateWindows,
          blockedPathways: t07.blockedPathways,
          t01TemporalStub: t01Stub,
        },
        r2: {
          windowComparisons: t07.windowComparisons,
          pursuitCalendar: t07.pursuitAlignmentPAIT.pursuitCalendar,
        },
        r3: {
          eatdDossierCodesPopulated: t07.eatdDossierCodesPopulated,
          r06RulesReferenced: t07.r06RulesReferenced,
        },
      });
      return {
        status: hasCustomSpecs ? 'complete' : ephemStatus.status === 'unavailable' ? 'partial' : ephemStatus.status,
        data,
        findings: [],
        entityRefs: t07.candidateWindows.slice(0, 6).map((w) =>
          makeEntityRef(snapshot, {
            kind: 'window',
            entityId: w.windowId,
            pillarId: 'timing',
            viewId: 'temporal',
            sliceKey: 'temporal',
            displayLabel: `${w.pathwayLabel} (${w.horizonScale})`,
          })
        ),
        availableFollowUps: buildFollowUps(spec, request),
        limitations: [...limitations, ...t07.limitations, ...ephemStatus.inputLimitedNotes],
        verification: makeVerification(snapshot, spec, {
          hasMethodologicalCaveat: !hasCustomSpecs && ephemStatus.status !== 'complete',
          epistemicNotices: ephemStatus.inputLimitedNotes,
        }),
        evidenceRefsCount: t07.candidateWindows.length + t07.blockedPathways.length,
        ruleRefsCount: t07.r06RulesReferenced.length,
      };
    }

    case 'compareTimingWindows': {
      const t07 = resolveT07WindowsForBundle(request, snapshot, dyn);
      const ephemStatus = resolveEphemerisToolRuntimeStatus(dyn, spec.toolId);

      const data = shapeByDepth(depth, {
        r0: {
          temporalScope: 't07_pareto_window_comparison',
          propositionRef: t07.eventPropositionEPR.propositionRef,
          comparedWindowsCount: t07.candidateWindows.length,
          comparisonPairsCount: t07.windowComparisons.length,
          scalarWeightsAuthorized: false,
          canonicalEventProbability: null,
        },
        r1: {
          windowComparisons: t07.windowComparisons,
          candidateWindows: t07.candidateWindows,
          t01TemporalStub: t01Stub,
        },
        r2: {
          blockedPathways: t07.blockedPathways,
          strategicCount: t07.pursuitAlignmentPAIT.strategicWindows.length,
          tacticalCount: t07.pursuitAlignmentPAIT.tacticalWindows.length,
        },
        r3: {
          eatdDossierCodesPopulated: t07.eatdDossierCodesPopulated,
          r06RulesReferenced: t07.r06RulesReferenced,
        },
      });
      return {
        status: ephemStatus.status === 'unavailable' ? 'partial' : ephemStatus.status,
        data,
        findings: [],
        entityRefs: [],
        availableFollowUps: buildFollowUps(spec, request),
        limitations: [...limitations, ...t07.limitations, ...ephemStatus.inputLimitedNotes],
        verification: makeVerification(snapshot, spec, {
          hasMethodologicalCaveat: ephemStatus.status !== 'complete',
          epistemicNotices: ephemStatus.inputLimitedNotes,
        }),
        evidenceRefsCount: t07.windowComparisons.length,
        ruleRefsCount: t07.r06RulesReferenced.length,
      };
    }

    case 'getPursuitAlignment': {
      const t07 = resolveT07WindowsForBundle(request, snapshot, dyn);
      const ephemStatus = resolveEphemerisToolRuntimeStatus(dyn, spec.toolId);

      const data = shapeByDepth(depth, {
        r0: {
          temporalScope: 't07_pursuit_alignment_pait',
          propositionRef: t07.pursuitAlignmentPAIT.propositionRef,
          domain: t07.pursuitAlignmentPAIT.domain,
          actionMode: t07.actionPropositionAPR.actionMode,
          astrologicalReadinessTag: t07.actionPropositionAPR.astrologicalReadinessTag,
          practicalReadinessTag: t07.actionPropositionAPR.practicalReadinessTag,
          strategicWindowsCount: t07.pursuitAlignmentPAIT.strategicWindows.length,
          tacticalWindowsCount: t07.pursuitAlignmentPAIT.tacticalWindows.length,
          canonicalEventProbability: null,
        },
        r1: {
          pursuitAlignmentPAIT: t07.pursuitAlignmentPAIT,
          actionPropositionAPR: t07.actionPropositionAPR,
          t01TemporalStub: t01Stub,
        },
        r2: {
          eventPropositionEPR: t07.eventPropositionEPR,
          blockedPathways: t07.blockedPathways,
        },
        r3: {
          eatdDossierCodesPopulated: t07.eatdDossierCodesPopulated,
          r06RulesReferenced: t07.r06RulesReferenced,
        },
      });
      return {
        status: ephemStatus.status === 'unavailable' ? 'partial' : ephemStatus.status,
        data,
        findings: [],
        entityRefs: [],
        availableFollowUps: buildFollowUps(spec, request),
        limitations: [...limitations, ...t07.limitations, ...ephemStatus.inputLimitedNotes],
        verification: makeVerification(snapshot, spec, {
          hasMethodologicalCaveat: ephemStatus.status !== 'complete',
          epistemicNotices: ephemStatus.inputLimitedNotes,
        }),
        evidenceRefsCount: t07.pursuitAlignmentPAIT.pursuitCalendar.length,
        ruleRefsCount: t07.r06RulesReferenced.length,
      };
    }

    case 'findPersonalisedMuhurta': {
      const t07 = resolveT07WindowsForBundle(request, snapshot, dyn);
      const muh = t07.muhurtaAssessment;

      if (muh.status === 'unavailable') {
        return {
          status: 'unavailable',
          data: null,
          findings: [],
          entityRefs: [],
          availableFollowUps: buildFollowUps(spec, request),
          limitations: [...limitations, ...muh.limitations],
          verification: makeVerification(snapshot, spec, {
            trustCeiling: 'unavailable',
            hasMethodologicalCaveat: true,
            epistemicNotices: muh.limitations,
          }),
          evidenceRefsCount: 0,
          ruleRefsCount: t07.r06RulesReferenced.length,
        };
      }

      const data = shapeByDepth(depth, {
        r0: {
          temporalScope: 't07_personalised_muhurta',
          propositionRef: muh.propositionRef,
          muhurtaStatus: muh.status,
          inputLimited: muh.status === 'input_limited',
          practicalSafetyOverrideApplied: muh.practicalSafetyOverrideApplied,
          fineResolutionEphemerisVerified: muh.fineResolutionEphemerisVerified,
          candidateSlotsCount: muh.candidateSlots.length,
          canonicalEventProbability: null,
        },
        r1: {
          muhurtaAssessment: muh,
          actionPropositionAPR: t07.actionPropositionAPR,
          t01TemporalStub: t01Stub,
        },
        r2: {
          pursuitAlignmentPAIT: t07.pursuitAlignmentPAIT,
          candidateWindows: t07.candidateWindows,
        },
        r3: {
          eatdDossierCodesPopulated: t07.eatdDossierCodesPopulated,
          r06RulesReferenced: t07.r06RulesReferenced,
        },
      });

      const respStatus: AnalyticalToolResponseStatus =
        muh.status === 'input_limited' ? 'partial' : 'complete';

      return {
        status: respStatus,
        data,
        findings: [],
        entityRefs: [],
        availableFollowUps: buildFollowUps(spec, request),
        limitations: [...limitations, ...muh.limitations],
        verification: makeVerification(snapshot, spec, {
          hasMethodologicalCaveat: respStatus !== 'complete',
          epistemicNotices: muh.limitations,
        }),
        evidenceRefsCount: muh.candidateSlots.length,
        ruleRefsCount: t07.r06RulesReferenced.length,
      };
    }

    case 'getTemporalRobustness': {
      const t06 = resolveT06ConvergenceForBundle(request, snapshot, dyn);
      const data = shapeByDepth(depth, {
        r0: {
          temporalScope: 't06_lomo_loco_and_k09_robustness',
          verdict: t06.multiClockDossierMCCD.verdict,
          uniqueSupportingLineageCount: t06.multiClockDossierMCCD.uniqueSupportingLineageCount,
          inflatedSharedLineageDetected: t06.multiClockDossierMCCD.inflatedSharedLineageDetected,
          robustCoreTargetsCount: k09.sensitivityReport.robustCoreTargetsWCore.length,
          plausibleEnvelopeCount: k09.sensitivityReport.plausibleEnvelopeTargetsWEnvelope.length,
          boundarySensitiveLevels: k09.sensitivityReport.boundarySensitiveLevels,
          lomoTestsCount: t06.leaveOneMethodOutLOMO.length,
          locoTestsCount: t06.leaveOneClockOrClusterOutLOCO.length,
        },
        r1: {
          multiClockDossierMCCD: t06.multiClockDossierMCCD,
          leaveOneMethodOutLOMO: t06.leaveOneMethodOutLOMO,
          leaveOneClockOrClusterOutLOCO: t06.leaveOneClockOrClusterOutLOCO,
          sensitivityReport: k09.sensitivityReport,
          t01TemporalStub: t01Stub,
        },
        r2: {
          divergences: t06.divergences,
          activeTemporalFingerprints: k09.fingerprints.filter((f) => f.active),
        },
        r3: {
          temporalSensitivityProjection: k09.backendProjections.temporal_sensitivity_envelope,
          r06RulesReferenced: t06.r06RulesReferenced,
        },
      });
      return {
        status: 'complete',
        data,
        findings: [],
        entityRefs: [],
        availableFollowUps: buildFollowUps(spec, request),
        limitations: [...limitations, ...t06.limitations],
        verification: makeVerification(snapshot, spec, {
          hasMethodologicalCaveat: t06.multiClockDossierMCCD.inflatedSharedLineageDetected,
          epistemicNotices: [t06.multiClockDossierMCCD.locoSummary],
        }),
        evidenceRefsCount:
          k09.sensitivityReport.scenarios.length +
          t06.leaveOneMethodOutLOMO.length +
          t06.leaveOneClockOrClusterOutLOCO.length,
        ruleRefsCount: t06.r06RulesReferenced.length,
      };
    }

    default:
      throw new Error(`Unhandled AT06 toolId: ${spec.toolId}`);
  }
}

// ============================================================================
// AT07 — Methodological Investigation Tools (9)
// ============================================================================

function computeJaiminiCharaKarakas(
  planets: Array<Record<string, unknown>>
): Array<{ karaka: string; planet: string; sign: string | null; degreeInSign: number }> {
  const karakaOrder = ['AK', 'AmK', 'BK', 'MK', 'PK', 'GK', 'DK'];
  const eligible = planets
    .filter((p) =>
      ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'].includes(String(p.name))
    )
    .map((p) => ({
      planet: String(p.name),
      sign: typeof p.sign === 'string' ? p.sign : null,
      degreeInSign: Number(
        typeof p.degreeInSign === 'number'
          ? p.degreeInSign
          : typeof p.degree === 'number'
          ? p.degree % 30
          : (Number(p.longitude ?? 0) % 30 + 30) % 30
      ),
    }))
    .sort((a, b) => b.degreeInSign - a.degreeInSign);

  return eligible.map((item, idx) => ({
    karaka: karakaOrder[idx] ?? `K${idx + 1}`,
    ...item,
  }));
}

function executeAt07Tool(
  spec: AnalyticalToolCapabilitySpec,
  request: AnalyticalToolRequest,
  snapshot: SnapshotBundle,
  depth: RetrievalDepth,
  houseFrame: ChartIntelligenceHouseFrame
): AdapterExecutionOutput {
  const { engineResult } = snapshot;
  const k01ToK07 = engineResult.k01ToK07;
  const q02 = engineResult.q02;
  const k08 = engineResult.k08;
  const layerBMaster = engineResult.compiledChart?.layerBMaster;

  if (!k01ToK07 || !q02 || !k08 || !layerBMaster) {
    return {
      status: 'unavailable',
      data: null,
      findings: [],
      entityRefs: [],
      availableFollowUps: buildFollowUps(spec, request),
      limitations: [...snapshot.bridgeDisclosures, 'Analytical kernel unavailable for investigation.'],
      verification: makeVerification(snapshot, spec, { trustCeiling: 'blocked' }),
      evidenceRefsCount: 0,
      ruleRefsCount: 0,
    };
  }

  const subject = normalizeSubjectName(request.subject);
  const targetHouse = normalizeHouseNumber(request.targetHouse);
  const vedic = layerBMaster.frames.vedicLahiri.data;
  const kp = layerBMaster.frames.kpPlacidus.data;
  const limitations = [...snapshot.bridgeDisclosures];

  const aiLensSlot = {
    specialistLensHandoffReady: true,
    targetPhase: 'P3–P4',
    llmCallsExecuted: 0,
  };

  switch (spec.toolId) {
    case 'investigateParashari': {
      const targetPlanets: Q02ClassicalPlanet[] =
        subject && (Q02_CLASSICAL_PLANETS as readonly string[]).includes(subject)
          ? [subject as Q02ClassicalPlanet]
          : [...Q02_CLASSICAL_PLANETS];

      const findings: AnalyticalFinding[] = targetPlanets.map((p) => {
        const comp = q02.normalizedCanonical.classicalPlanetsCompact[p];
        const p09 = k01ToK07.k03Authority.functionalOrientationProfiles[p];
        return buildFinding({
          id: `at07_parashari_${p}`,
          propositionRef: `prop_parashari_${p}`,
          methodologyRef: 'vedic_parashari',
          chartFrame: 'vedic_lahiri',
          observation: `${p} in ${comp.positionalAndDivisionalCompact.d1Sign ?? 'Unknown'} (House ${comp.positionalAndDivisionalCompact.d1House ?? '?'}), dignity ${comp.positionalAndDivisionalCompact.d1DignityLabel ?? 'neutral'}, role ${p09.role}.`,
          analyticalClaim: `Parashari capacity ratio=${comp.shadbalaBphsVsModern.bphsUncappedRatio ?? 'unavailable'}, D9=${comp.positionalAndDivisionalCompact.d9Sign ?? 'Unknown'}.`,
          direction:
            comp.modificationsAndChannelsCompact.constrainingCount >
            comp.modificationsAndChannelsCompact.supportingCount
              ? 'constraining'
              : 'supporting',
          qualificationStatus:
            comp.shadbalaBphsVsModern.bphsUncappedRatio === null ? 'provisional_only' : 'qualified_with_caveats',
          evidenceRefs: comp.evidenceIds.slice(0, 8),
          ruleRefs: [],
          prerequisiteRefs: [],
          contradictionRefs: [],
          limitations: comp.modificationsAndChannelsCompact.unresolvedConstraints,
          followUpQuestions: [`Inspect ${p} functional deliverability in K08`],
          isProvisional: true,
        });
      });

      const data = shapeByDepth(depth, {
        r0: {
          methodology: 'vedic_parashari',
          frame: 'vedic_lahiri',
          ascendantSign: vedic?.ascendant ? asObj(vedic.ascendant)?.sign : null,
          findingsCount: findings.length,
          aiLensSlot,
        },
        r1: {
          planetaryOverviews: targetPlanets.map((p) => q02.focusedConsumption.classicalPlanets[p].keyMetrics),
        },
        r2: {
          functionalOrientations: targetPlanets.map(
            (p) => k01ToK07.k03Authority.functionalOrientationProfiles[p]
          ),
        },
        r3: {
          parashariYogas: Object.values(engineResult.q05q06?.q05YogaStrength.profiles ?? {}),
        },
      });

      return {
        status: 'complete',
        data,
        findings,
        entityRefs: [],
        availableFollowUps: buildFollowUps(spec, request),
        limitations,
        verification: makeVerification(snapshot, spec, { provisionalTags: ['shadbala_major_6'] }),
        evidenceRefsCount: findings.reduce((acc, f) => acc + f.evidenceRefs.length, 0),
        ruleRefsCount: 0,
      };
    }

    case 'investigateDivisional': {
      const targetPlanets: Q02ClassicalPlanet[] =
        subject && (Q02_CLASSICAL_PLANETS as readonly string[]).includes(subject)
          ? [subject as Q02ClassicalPlanet]
          : [...Q02_CLASSICAL_PLANETS];
      const findings = targetPlanets.map((p) => {
        const comp = q02.normalizedCanonical.classicalPlanetsCompact[p].positionalAndDivisionalCompact;
        return buildFinding({
          id: `at07_divisional_${p}`,
          propositionRef: `prop_divisional_${p}`,
          methodologyRef: 'divisional',
          chartFrame: 'varga_harmonic',
          observation: `${p}: D1=${comp.d1Sign} -> D9=${comp.d9Sign} (${comp.d9DignityLabel ?? 'neutral'}), class=${comp.divisionalClassification}.`,
          analyticalClaim: comp.isVargottama
            ? `${p} achieves Vargottama alignment reinforcing D1 intent.`
            : `${p} shows divisional classification ${comp.divisionalClassification}.`,
          direction: comp.isVargottama ? 'supporting' : 'neutral',
          qualificationStatus: comp.d9Sign ? 'qualified' : 'indeterminate',
          evidenceRefs: [],
          ruleRefs: [],
          prerequisiteRefs: [],
          contradictionRefs: [],
          limitations: [],
          followUpQuestions: [],
        });
      });

      const data = shapeByDepth(depth, {
        r0: {
          methodology: 'divisional',
          divisionsAvailable: vedic?.vargas?.divisionsReturned ?? [],
          aiLensSlot,
        },
        r1: {
          d1VsD9Contrast: targetPlanets.map((p) => ({
            planet: p,
            ...q02.normalizedCanonical.classicalPlanetsCompact[p].positionalAndDivisionalCompact,
          })),
        },
        r2: {
          d9AndD10Charts: {
            D9: vedic?.vargas?.chartsByDivision?.D9 ?? null,
            D10: vedic?.vargas?.chartsByDivision?.D10 ?? null,
          },
        },
        r3: {
          allDivisions: vedic?.vargas?.chartsByDivision ?? {},
        },
      });
      return {
        status: 'complete',
        data,
        findings,
        entityRefs: [],
        availableFollowUps: buildFollowUps(spec, request),
        limitations,
        verification: makeVerification(snapshot, spec),
        evidenceRefsCount: findings.length,
        ruleRefsCount: 0,
      };
    }

    case 'investigateNakshatra': {
      const planets = (vedic?.planets ?? []).filter(
        (p) => !subject || String(p.name) === subject
      );
      const findings = planets.map((p) =>
        buildFinding({
          id: `at07_nakshatra_${String(p.name)}`,
          propositionRef: `prop_nakshatra_${String(p.name)}`,
          methodologyRef: 'nakshatra',
          chartFrame: 'vedic_lahiri',
          observation: `${String(p.name)} occupies ${String(p.nakshatra ?? 'Unknown')} Pada ${String(p.pada ?? '?')} (lord ${String(p.nakshatraLord ?? p.nakshatra_lord ?? '?')}).`,
          analyticalClaim: `Stellar carrier channels planetary manifestation through Nakshatra lordship.`,
          direction: 'neutral',
          qualificationStatus: p.nakshatra ? 'qualified' : 'indeterminate',
          evidenceRefs: [],
          ruleRefs: [],
          prerequisiteRefs: [],
          contradictionRefs: [],
          limitations:
            p.name === 'Rahu' || p.name === 'Ketu'
              ? ['Nodal Nakshatra lord sensitive to Mean vs True Node convention.']
              : [],
          followUpQuestions: [],
        })
      );

      const data = shapeByDepth(depth, {
        r0: {
          methodology: 'nakshatra',
          moonNakshatra:
            vedic?.planets.find((p) => String(p.name) === 'Moon')?.nakshatra ?? null,
          aiLensSlot,
        },
        r1: {
          stellarMap: planets.map((p) => ({
            planet: p.name,
            nakshatra: p.nakshatra,
            pada: p.pada,
            nakshatraLord: p.nakshatraLord ?? p.nakshatra_lord ?? null,
          })),
        },
        r2: {
          nodalStellarSensitivity: Q02_LUNAR_NODES.map((n) => ({
            node: n,
            vedicPlacement: k01ToK07.k02State.nodalConditionProfiles[n].vedicPlacement,
            stellarDispositor:
              q02.expandedForensic.nodalConditionProfiles[n].stellarDispositor,
          })),
        },
        r3: {
          stellarEvidence: k01ToK07.k01Repository.natalEvidence.filter((e) =>
            e.observation.code.toLowerCase().includes('nakshatra')
          ),
        },
      });
      return {
        status: 'complete',
        data,
        findings,
        entityRefs: [],
        availableFollowUps: buildFollowUps(spec, request),
        limitations,
        verification: makeVerification(snapshot, spec),
        evidenceRefsCount: planets.length,
        ruleRefsCount: 0,
      };
    }

    case 'investigateKP': {
      const kpReady = Boolean(kp && kp.cusps && kp.cusps.length > 0);
      if (!kpReady) {
        return {
          status: 'partial',
          data: shapeByDepth(depth, {
            r0: { methodology: 'kp', kpAvailable: false, aiLensSlot },
            r1: { reason: 'KP Placidus cusps missing on this profile.' },
          }),
          findings: [],
          entityRefs: [],
          availableFollowUps: buildFollowUps(spec, request),
          limitations: [...limitations, 'KP Placidus cusps and sub-lords unavailable.'],
          verification: makeVerification(snapshot, spec, { trustCeiling: 'provisional' }),
          evidenceRefsCount: 0,
          ruleRefsCount: 0,
        };
      }

      const cusps = targetHouse
        ? (kp?.cuspalSubLordTable ?? []).filter((c) => Number(c.house ?? c.cusp) === targetHouse)
        : kp?.cuspalSubLordTable ?? [];

      const findings = cusps.slice(0, 12).map((c, idx) =>
        buildFinding({
          id: `at07_kp_cusp_${idx + 1}`,
          propositionRef: `prop_kp_house_${String(c.house ?? idx + 1)}`,
          methodologyRef: 'kp',
          chartFrame: 'kp_placidus',
          observation: `KP Cusp ${String(c.house ?? idx + 1)} in ${String(c.sign ?? '?')} star=${String(c.starLord ?? '?')} sub=${String(c.subLord ?? '?')}.`,
          analyticalClaim: `KP Placidus cuspal sub-lord governs house promise independently of Rashi/Chalit.`,
          direction: 'neutral',
          qualificationStatus: 'qualified',
          evidenceRefs: [],
          ruleRefs: [],
          prerequisiteRefs: [],
          contradictionRefs: [],
          limitations: ['Sensitive to birth-time precision near sub-lord boundaries.'],
          followUpQuestions: [],
        })
      );

      const data = shapeByDepth(depth, {
        r0: {
          methodology: 'kp',
          kpAvailable: true,
          ayanamsa: kp?.ayanamsha ?? null,
          aiLensSlot,
        },
        r1: {
          cuspalSubLordTable: cusps,
        },
        r2: {
          planetSignificators: kp?.planetSignificators ?? [],
          houseSignificators: kp?.houseSignificators ?? [],
        },
        r3: {
          rulingPlanets: kp?.rulingPlanets ?? null,
          kpCuspsRaw: kp?.cusps ?? [],
        },
      });
      return {
        status: 'complete',
        data,
        findings,
        entityRefs: [],
        availableFollowUps: buildFollowUps(spec, request),
        limitations,
        verification: makeVerification(snapshot, spec),
        evidenceRefsCount: cusps.length,
        ruleRefsCount: 0,
      };
    }

    case 'investigateJaimini': {
      const charaKarakas = computeJaiminiCharaKarakas(vedic?.planets ?? []);
      const ak = charaKarakas[0] ?? null;
      const d9Map = asObj(asObj(vedic?.vargas?.chartsByDivision?.D9)?.planets) ?? null;

      const findings = charaKarakas.map((ck) =>
        buildFinding({
          id: `at07_jaimini_${ck.karaka}`,
          propositionRef: `prop_jaimini_${ck.karaka}`,
          methodologyRef: 'jaimini',
          chartFrame: 'vedic_lahiri',
          observation: `${ck.karaka} = ${ck.planet} (${ck.sign ?? '?'} ${ck.degreeInSign.toFixed(2)}°).`,
          analyticalClaim: `7-karaka Chara Karaka ranking assigns ${ck.karaka} responsibility to ${ck.planet}.`,
          direction: 'neutral',
          qualificationStatus: 'qualified',
          evidenceRefs: [],
          ruleRefs: [],
          prerequisiteRefs: [],
          contradictionRefs: [],
          limitations: [],
          followUpQuestions: [],
        })
      );

      const data = shapeByDepth(depth, {
        r0: {
          methodology: 'jaimini',
          atmakaraka: ak,
          karakaScheme: '7_classical_chara_karakas',
          aiLensSlot,
        },
        r1: {
          charaKarakas,
        },
        r2: {
          jaiminiYogas: Object.values(engineResult.q05q06?.q05YogaStrength.profiles ?? {}).filter(
            (y) =>
              y.configurationKind === 'jaimini_yoga' ||
              y.configurationFamily.toLowerCase().includes('jaimini')
          ),
          d9Reference: d9Map,
        },
        r3: {
          extendedJaiminiDataset:
            layerBMaster.providerExtendedDatasets?.jaimini ?? null,
        },
      });
      return {
        status: 'complete',
        data,
        findings,
        entityRefs: [],
        availableFollowUps: buildFollowUps(spec, request),
        limitations,
        verification: makeVerification(snapshot, spec),
        evidenceRefsCount: charaKarakas.length,
        ruleRefsCount: 0,
      };
    }

    case 'investigateAshtakavarga': {
      const av = vedic?.ashtakavarga;
      const bavEntries = Object.entries(av?.bhinnashtakavarga ?? {});
      const findings = bavEntries.map(([planet, arr]) => {
        const sum = Array.isArray(arr) ? arr.reduce((a, b) => a + Number(b || 0), 0) : 0;
        return buildFinding({
          id: `at07_av_${planet}`,
          propositionRef: `prop_av_${planet}`,
          methodologyRef: 'ashtakavarga',
          chartFrame: 'vedic_lahiri',
          observation: `${planet} BAV total = ${sum} bindus across 12 signs.`,
          analyticalClaim: `BAV bindus quantify classical 8-fold transit/house support neutrally.`,
          direction: 'neutral',
          qualificationStatus: av ? 'qualified' : 'indeterminate',
          evidenceRefs: [],
          ruleRefs: [],
          prerequisiteRefs: [],
          contradictionRefs: [],
          limitations: [],
          followUpQuestions: [],
        });
      });

      const data = shapeByDepth(depth, {
        r0: {
          methodology: 'ashtakavarga',
          savTotalPoints: av?.totalPoints ?? null,
          bavPlanetsCount: bavEntries.length,
          aiLensSlot,
        },
        r1: {
          sarvashtakavarga: av?.sarvashtakavarga ?? [],
          bavTotalsByPlanet: Object.fromEntries(
            bavEntries.map(([p, arr]) => [p, arr.reduce((a, b) => a + b, 0)])
          ),
        },
        r2: {
          bhinnashtakavarga: av?.bhinnashtakavarga ?? null,
          localReductions: layerBMaster.localModules?.ashtakavargaReductions?.data ?? null,
        },
        r3: {
          prastharashtakavarga: av?.prastharashtakavarga ?? null,
        },
      });
      return {
        status: av ? 'complete' : 'partial',
        data,
        findings,
        entityRefs: [],
        availableFollowUps: buildFollowUps(spec, request),
        limitations,
        verification: makeVerification(snapshot, spec),
        evidenceRefsCount: bavEntries.length,
        ruleRefsCount: 0,
      };
    }

    case 'investigateClassicalRules': {
      const ruleRecords = k01ToK07.k02State.ruleExecutionSummary.records;
      const qualEvals = k01ToK07.k05Interaction.qualificationRecords.evaluations;
      const r05Rules = k08.r05RulesExecuted;

      const findings = qualEvals.slice(0, 12).map((q) =>
        buildFinding({
          id: `at07_rule_${q.qualificationId}`,
          propositionRef: q.targetEntity.id,
          methodologyRef: 'classical_rules',
          chartFrame: 'vedic_lahiri',
          observation: `${q.ruleId} evaluated on ${q.targetEntity.name || q.targetEntity.id} (${q.targetProperty}): ${String(q.combinedResult)}.`,
          analyticalClaim:
            q.mandatoryResults.map((m) => m.reason).filter(Boolean).join('; ') ||
            q.limitations.join('; ') ||
            `Combined result=${String(q.combinedResult)}`,
          direction:
            q.combinedResult === true
              ? 'supporting'
              : q.combinedResult === false
              ? 'constraining'
              : 'unresolved',
          qualificationStatus:
            q.combinedResult === 'indeterminate' ? 'indeterminate' : 'qualified',
          evidenceRefs: q.sourceEvidenceIds ?? [],
          ruleRefs: [q.ruleId],
          prerequisiteRefs: [],
          contradictionRefs: [],
          limitations: q.limitations ?? [],
          followUpQuestions: [],
        })
      );

      const data = shapeByDepth(depth, {
        r0: {
          methodology: 'classical_rules',
          k02RuleEvaluationsCount: k01ToK07.k02State.ruleExecutionSummary.totalEvaluations,
          k05QualificationEvaluationsCount: qualEvals.length,
          k08R05RulesCount: r05Rules.length,
          aiLensSlot,
        },
        r1: {
          qualificationCounts: k01ToK07.k05Interaction.qualificationRecords.countsByResult,
          sampleEvaluations: qualEvals.slice(0, 20),
        },
        r2: {
          k02RuleRecords: ruleRecords.slice(0, 40),
          k08R05RulesExecuted: r05Rules,
        },
        r3: {
          allQualificationEvaluations: qualEvals,
        },
      });
      return {
        status: 'complete',
        data,
        findings,
        entityRefs: [],
        availableFollowUps: buildFollowUps(spec, request),
        limitations,
        verification: makeVerification(snapshot, spec, { ruleRefs: r05Rules }),
        evidenceRefsCount: qualEvals.length,
        ruleRefsCount: ruleRecords.length + r05Rules.length,
      };
    }

    case 'investigateStructural': {
      const k06 = k01ToK07.k06Structural;
      const findings = k06.findings.slice(0, 12).map((f) =>
        buildFinding({
          id: `at07_struct_${f.id}`,
          propositionRef: f.primaryEntities[0] ?? 'chart_structure',
          methodologyRef: 'structural',
          chartFrame: 'vedic_lahiri',
          observation: `${f.structuralDimension}: ${f.findingType}`,
          analyticalClaim: f.rationale,
          direction:
            f.constrainingPathways.length > f.supportingPathways.length
              ? 'constraining'
              : 'supporting',
          qualificationStatus: 'qualified',
          evidenceRefs: f.evidenceRefs,
          ruleRefs: [],
          prerequisiteRefs: [],
          contradictionRefs: [],
          limitations: f.unresolvedConditions,
          followUpQuestions: [],
        })
      );

      const data = shapeByDepth(depth, {
        r0: {
          methodology: 'structural',
          d1Dci: k01ToK07.k04Relational.dispositorAnalysis.primaryD1Frame?.dci.dci ?? null,
          collectiveCoresCount: k06.countsSummary.collectiveCores,
          bottlenecksCount: k06.countsSummary.bottlenecks,
          aiLensSlot,
        },
        r1: {
          structuralFindings: k06.findings.slice(0, 20),
          deliverabilityFingerprints: k08.natalDeliverabilitySignature.fingerprints.filter(
            (f) => f.active
          ),
        },
        r2: {
          natalStructuralSignature: k06.natalStructuralSignature,
        },
        r3: {
          structuralSlice: projectChartIntelligenceSlice(engineResult, 'structural', {
            houseFrame,
            laboratoryActive: Boolean(request.actorIsAdmin),
          }).data,
        },
      });
      return {
        status: 'complete',
        data,
        findings,
        entityRefs: [],
        availableFollowUps: buildFollowUps(spec, request),
        limitations,
        verification: makeVerification(snapshot, spec),
        evidenceRefsCount: k06.findings.length,
        ruleRefsCount: 0,
      };
    }

    case 'investigateMultiMethod': {
      const parashari = executeAt07Tool(
        { ...spec, toolId: 'investigateParashari' },
        request,
        snapshot,
        'R0',
        houseFrame
      );
      const divisional = executeAt07Tool(
        { ...spec, toolId: 'investigateDivisional' },
        request,
        snapshot,
        'R0',
        houseFrame
      );
      const kpRes = executeAt07Tool(
        { ...spec, toolId: 'investigateKP' },
        request,
        snapshot,
        'R0',
        houseFrame
      );
      const jaimini = executeAt07Tool(
        { ...spec, toolId: 'investigateJaimini' },
        request,
        snapshot,
        'R0',
        houseFrame
      );
      const av = executeAt07Tool(
        { ...spec, toolId: 'investigateAshtakavarga' },
        request,
        snapshot,
        'R0',
        houseFrame
      );
      const structural = executeAt07Tool(
        { ...spec, toolId: 'investigateStructural' },
        request,
        snapshot,
        'R0',
        houseFrame
      );

      const findings = [
        ...parashari.findings.slice(0, 2),
        ...divisional.findings.slice(0, 2),
        ...kpRes.findings.slice(0, 2),
        ...jaimini.findings.slice(0, 2),
      ];

      const data = shapeByDepth(depth, {
        r0: {
          methodology: 'cross_tradition',
          traditionsEvaluated: ['vedic_parashari', 'divisional', 'kp', 'jaimini', 'ashtakavarga', 'structural'],
          kpStatus: kpRes.status,
          crossTraditionCollapseBlocked: true,
          aiLensSlot,
        },
        r1: {
          traditionSummaries: {
            parashari: parashari.data,
            divisional: divisional.data,
            kp: kpRes.data,
            jaimini: jaimini.data,
            ashtakavarga: av.data,
            structural: structural.data,
          },
        },
        r2: {
          k07CrossFrameCirs: k01ToK07.k07Conflict.cirRecords.slice(0, 20),
        },
        r3: {
          q07ComparativeOverview:
            engineResult.q07q08?.q07ComparativeAndComposite.sharedComparativeFoundation ?? null,
        },
      });
      return {
        status: 'complete',
        data,
        findings,
        entityRefs: [],
        availableFollowUps: buildFollowUps(spec, request),
        limitations,
        verification: makeVerification(snapshot, spec, { provisionalTags: ['shadbala_major_6'] }),
        evidenceRefsCount: findings.length,
        ruleRefsCount: 0,
      };
    }

    default:
      throw new Error(`Unhandled AT07 toolId: ${spec.toolId}`);
  }
}

// ============================================================================
// AT08 — Adjudication, Reflection, Sensitivity & Historical Tools (10/10 impl)
// ============================================================================

function executeAt08Tool(
  spec: AnalyticalToolCapabilitySpec,
  request: AnalyticalToolRequest,
  snapshot: SnapshotBundle,
  depth: RetrievalDepth
): AdapterExecutionOutput {
  const { engineResult } = snapshot;
  const k01ToK07 = engineResult.k01ToK07;
  const q07q08 = engineResult.q07q08;
  const k08 = engineResult.k08;
  const k09 = engineResult.k09;

  const limitations = [
    ...snapshot.bridgeDisclosures,
    ...(spec.limitationNote ? [spec.limitationNote] : []),
  ];

  if (!k01ToK07 || !q07q08 || !k08) {
    return {
      status: 'unavailable',
      data: null,
      findings: [],
      entityRefs: [],
      availableFollowUps: buildFollowUps(spec, request),
      limitations: [...limitations, 'K01–K08 / Q07–Q08 required for K10 adjudication.'],
      verification: makeVerification(snapshot, spec, { trustCeiling: 'blocked' }),
      evidenceRefsCount: 0,
      ruleRefsCount: 0,
    };
  }

  const k10 = getOrComputeK10Bundle(snapshot, request);
  const targetProp = request.propositionRef
    ? k10.propositionResults.find((p) => p.proposition.propositionId === request.propositionRef) ??
      k10.propositionResults[0]
    : k10.propositionResults[0];

  switch (spec.toolId) {
    case 'auditEvidence': {
      const ledgers = k10.propositionResults.map((p) => ({
        propositionId: p.proposition.propositionId,
        sufficiencyLedger: p.sufficiencyLedger,
        lineageDedupAudit: p.lineageDedupAudit,
      }));
      const data = shapeByDepth(depth, {
        r0: {
          k10Hash: k10.k10Hash,
          canonicalAdjudicationConfidenceScore: null,
          compositeAuthorized: false,
          propositionsAudited: ledgers.length,
          summaryCounts: k10.summaryCounts,
        },
        r1: {
          sufficiencySummary: ledgers.map((l) => ({
            propositionId: l.propositionId,
            overallStatus: l.sufficiencyLedger.overallSufficiencyTier,
            independentSupportingUnits: l.lineageDedupAudit.independentSupportingUnitCount,
            collapsedDuplicates: l.lineageDedupAudit.collapsedDuplicateCount,
            preservedDistinct: l.lineageDedupAudit.preservedDistinctMechanismCount,
          })),
        },
        r2: {
          detailedLedgers: ledgers,
        },
        r3: {
          rawFindings: k10.propositionResults.flatMap((p) => p.rawFindings).slice(0, 60),
        },
      });
      return {
        status: 'complete',
        data,
        findings: (targetProp?.rawFindings ?? []).slice(0, 10) as unknown as AnalyticalFinding[],
        entityRefs: [],
        availableFollowUps: buildFollowUps(spec, request),
        limitations,
        verification: makeVerification(snapshot, spec, {
          ruleRefs: k10.r09RulesExecuted,
        }),
        evidenceRefsCount: k10.summaryCounts.totalRawFindings,
        ruleRefsCount: k10.r09RulesExecuted.length,
      };
    }

    case 'compareHypotheses': {
      const items = k10.propositionResults.map((p) => ({
        propositionId: p.proposition.propositionId,
        title: p.proposition.title,
        hypotheses: p.hypotheses,
        prerequisiteNodes: p.prerequisiteNodes,
        verdict: p.verdict.adjudicatedVerdict,
      }));
      const data = shapeByDepth(depth, {
        r0: {
          propositionsCompared: items.length,
          totalHypotheses: items.reduce((a, b) => a + b.hypotheses.length, 0),
        },
        r1: {
          hypothesisMatrix: items.map((i) => ({
            propositionId: i.propositionId,
            title: i.title,
            verdict: i.verdict,
            stances: i.hypotheses.map((h) => ({
              stance: h.stance,
              label: h.label,
              initialStrength: h.initialStrengthAssessment,
            })),
          })),
        },
        r2: {
          fullHypothesesAndPrerequisites: items,
        },
        r3: {
          authorityReassessment: k10.propositionResults.map((p) => ({
            propositionId: p.proposition.propositionId,
            contradictions: p.contradictions,
          })),
        },
      });
      return {
        status: 'complete',
        data,
        findings: [],
        entityRefs: [],
        availableFollowUps: buildFollowUps(spec, request),
        limitations,
        verification: makeVerification(snapshot, spec, { ruleRefs: k10.r09RulesExecuted }),
        evidenceRefsCount: items.length,
        ruleRefsCount: k10.r09RulesExecuted.length,
      };
    }

    case 'challengeConclusion': {
      const challengeEntries = k10.propositionResults.flatMap((p) =>
        p.counterAnalysisChallenges.map((c) => ({
          propositionId: p.proposition.propositionId,
          challenge: c,
        }))
      );
      const data = shapeByDepth(depth, {
        r0: {
          totalChallengesGenerated: challengeEntries.length,
          overturnedPropositionsCount: k10.summaryCounts.verdictsOverturnedUnsupported,
          weakenedPropositionsCount: k10.summaryCounts.verdictsConstrainedOrConditional,
        },
        r1: {
          challengesCompact: challengeEntries.map(({ propositionId, challenge: c }) => ({
            challengeId: c.challengeId,
            propositionId,
            targetClaimOrFindingId: c.targetClaimOrFindingId,
            category: c.category,
            severity: c.severity,
            summary: c.disconfirmingHypothesis,
            impactOnVerdict: c.challengeOutcome,
            impactedVerdictFloor: c.impactedVerdictFloor,
          })),
        },
        r2: {
          fullCounterAnalysisChallenges: challengeEntries.map((e) => e.challenge),
        },
        r3: {
          refineVerdicts: k10.propositionResults.map((p) => p.verdict),
        },
      });
      return {
        status: 'complete',
        data,
        findings: [],
        entityRefs: [],
        availableFollowUps: buildFollowUps(spec, request),
        limitations,
        verification: makeVerification(snapshot, spec, { ruleRefs: k10.r09RulesExecuted }),
        evidenceRefsCount: challengeEntries.length,
        ruleRefsCount: k10.r09RulesExecuted.length,
      };
    }

    case 'getContradictoryEvidence': {
      const contradictions = k10.propositionResults.flatMap((p) => p.contradictions);
      const constrainingFindings = k10.propositionResults
        .flatMap((p) => p.rawFindings)
        .filter((f) => f.direction === 'constraining');
      const data = shapeByDepth(depth, {
        r0: {
          k10ContradictionsCount: contradictions.length,
          constrainingFindingsCount: constrainingFindings.length,
          k07TotalCirs: k01ToK07.k07Conflict.countsSummary.totalCirs,
        },
        r1: {
          contradictionOutcomes: contradictions,
          constrainingFindingsCompact: constrainingFindings.slice(0, 15),
        },
        r2: {
          k07CirRecords: k01ToK07.k07Conflict.cirRecords.slice(0, 25),
        },
        r3: {
          reconciliationExecutionRecords: k01ToK07.k07Conflict.reconciliationExecutionRecords,
        },
      });
      return {
        status: 'complete',
        data,
        findings: constrainingFindings.slice(0, 12) as unknown as AnalyticalFinding[],
        entityRefs: [],
        availableFollowUps: buildFollowUps(spec, request),
        limitations,
        verification: makeVerification(snapshot, spec, { ruleRefs: k10.r09RulesExecuted }),
        evidenceRefsCount: contradictions.length + constrainingFindings.length,
        ruleRefsCount: k10.r09RulesExecuted.length,
      };
    }

    case 'testSensitivity': {
      const q08 = q07q08.q08DependabilityAndScenarios;
      const scenarios = q08.scenarioGeneration.scenarios;
      const data = shapeByDepth(depth, {
        r0: {
          scenariosTestedCount: scenarios.length,
          robustCoreCount: Object.keys(q08.robustNatalCore.allPropositionsById).length,
          bucketACount: q08.robustNatalCore.countsByBucket.A_robust_core,
          birthDataIntegrity: q08.birthDataIntegrityProfile,
          temporalRobustCoreCount: k09?.sensitivityReport.robustCoreTargetsWCore.length ?? 0,
        },
        r1: {
          boundarySensitivityMap: q08.boundarySensitivityMap,
          temporalSensitivitySummary: k09?.sensitivityReport ?? null,
        },
        r2: {
          scenarioOutcomes: scenarios.slice(0, 24),
          robustNatalCore: q08.robustNatalCore,
        },
        r3: {
          stressTesting: q08.stressTesting,
          dependencyReliability: q08.dependencyReliability,
        },
      });
      return {
        status: 'complete',
        data,
        findings: [],
        entityRefs: [],
        availableFollowUps: buildFollowUps(spec, request),
        limitations,
        verification: makeVerification(snapshot, spec, { provisionalTags: ['shadbala_major_6'] }),
        evidenceRefsCount: scenarios.length,
        ruleRefsCount: 0,
      };
    }

    case 'reconstructHistoricalState': {
      const dyn = resolveT01ToT04DynamicBundle(request, snapshot);
      if (!dyn) {
        return {
          status: 'unavailable',
          data: null,
          findings: [],
          entityRefs: [],
          availableFollowUps: buildFollowUps(spec, request),
          limitations: [...limitations, 'T01–T04 temporal bundle required for bitemporal historical state reconstruction.'],
          verification: makeVerification(snapshot, spec, { trustCeiling: 'unavailable' }),
          evidenceRefsCount: 0,
          ruleRefsCount: 0,
        };
      }
      const t08 = resolveT08TemporalAdjudicationForBundle(request, snapshot, dyn);
      const ephemStatus = resolveEphemerisToolRuntimeStatus(dyn, spec.toolId);
      const isPartial = ephemStatus.status !== 'complete';
      const data = shapeByDepth(depth, {
        r0: {
          t08Hash: t08.t08Hash,
          evaluationMode: t08.evaluationMode,
          asOfEvaluationDateIso: t08.asOfEvaluationDateIso,
          eligibleForPredictiveAccuracyPool: t08.eligibleForPredictiveAccuracyPool,
          zeroAnchorLeakageVerified: t08.blindMasking.zeroAnchorLeakageVerified,
          maskedAnchorsCount: t08.blindMasking.maskedAnchorsCount,
          precisionCeiling: t08.precisionCeiling,
          conclusionClass: t08.conclusionClass,
          canonicalEventProbability: null,
          empiricalStatus: t08.empiricalStatus,
        },
        r1: {
          blindMasking: t08.blindMasking,
          uncertainty8D: t08.uncertainty8D,
          activeDashaChain: t08.atidDossier.AT05_chronologyAndPeriodArchitecture,
        },
        r2: {
          threeRobustCores: t08.threeRobustCores,
          sensitivityFamilies: t08.sensitivityFamilies,
          prospectiveRegistrationPayload: t08.prospectiveRegistrationPayload,
        },
        r3: {
          atidDossier: t08.atidDossier,
        },
      });
      return {
        status: isPartial ? 'partial' : 'complete',
        data,
        findings: (t08.k10Bundle.propositionResults[0]?.rawFindings ?? []).slice(0, 10) as unknown as AnalyticalFinding[],
        entityRefs: [],
        availableFollowUps: buildFollowUps(spec, request),
        limitations: [...limitations, ...ephemStatus.inputLimitedNotes, ...t08.epistemicNotices],
        verification: makeVerification(snapshot, spec, {
          trustCeiling: isPartial ? 'provisional' : 'usable',
          provisionalTags: isPartial ? ['ephemeris_input_limited'] : [],
          hasMethodologicalCaveat: isPartial,
          ruleRefs: t08.k10Bundle.r09RulesExecuted,
        }),
        evidenceRefsCount: t08.k10Bundle.summaryCounts.totalRawFindings,
        ruleRefsCount: t08.tmr16Operations.length,
      };
    }

    case 'getHistoricalAnchors': {
      const evalIn = request.temporalEvaluationInput;
      const asOfIso = evalIn?.asOfEvaluationDateIso ?? snapshot.referenceDateIso;
      const mode = evalIn?.evaluationMode ?? 'blind_predictive';
      const masking = maskHistoricalAnchorsForBlindMode(
        evalIn?.historicalAnchors ?? [],
        asOfIso,
        mode,
        evalIn?.holdoutTargetAnchorIds ?? []
      );
      const visibleEvents = masking.visibleAnchors.filter((a) => a.eventKind === 'event');
      const visibleNonEvents = masking.visibleAnchors.filter((a) => a.eventKind === 'non_event');
      const hasSuppliedAnchors = Boolean(evalIn?.historicalAnchors && evalIn.historicalAnchors.length > 0);
      const data = shapeByDepth(depth, {
        r0: {
          evaluationMode: masking.evaluationMode,
          asOfEvaluationDateIso: masking.asOfEvaluationDateIso,
          eligibleForPredictiveAccuracyPool: masking.eligibleForPredictiveAccuracyPool,
          zeroAnchorLeakageVerified: masking.zeroAnchorLeakageVerified,
          visibleAnchorsCount: masking.visibleAnchors.length,
          visibleEventsCount: visibleEvents.length,
          visibleNonEventsCount: visibleNonEvents.length,
          maskedAnchorsCount: masking.maskedAnchorsCount,
        },
        r1: {
          blindInputDigest: masking.blindInputDigest,
          visibleAnchorsCompact: masking.visibleAnchors.map((a) => ({
            anchorId: a.anchorId,
            eventKind: a.eventKind,
            domain: a.domain,
            occurredOnIso: a.occurredOnIso,
            datePrecision: a.datePrecision,
            reliability: a.reliability,
          })),
        },
        r2: {
          visibleAnchors: masking.visibleAnchors,
        },
        r3: {
          maskedAnchorIds: masking.maskedAnchorIds,
          maskedAnchorTitlesRedacted: masking.maskedAnchorTitlesRedacted,
        },
      });
      return {
        status: hasSuppliedAnchors ? 'complete' : 'partial',
        data,
        findings: [],
        entityRefs: [],
        availableFollowUps: buildFollowUps(spec, request),
        limitations: hasSuppliedAnchors
          ? limitations
          : [...limitations, 'No consented historical_life_anchors supplied in request context; returning zero visible anchors cleanly.'],
        verification: makeVerification(snapshot, spec, {
          trustCeiling: hasSuppliedAnchors ? 'usable' : 'provisional',
          hasMethodologicalCaveat: !hasSuppliedAnchors,
        }),
        evidenceRefsCount: masking.visibleAnchors.length,
        ruleRefsCount: 1,
      };
    }

    case 'compareHistoricalPatterns': {
      const dyn = resolveT01ToT04DynamicBundle(request, snapshot);
      if (!dyn) {
        return {
          status: 'unavailable',
          data: null,
          findings: [],
          entityRefs: [],
          availableFollowUps: buildFollowUps(spec, request),
          limitations: [...limitations, 'Temporal bundle required for pattern comparison.'],
          verification: makeVerification(snapshot, spec, { trustCeiling: 'unavailable' }),
          evidenceRefsCount: 0,
          ruleRefsCount: 0,
        };
      }
      const t08 = resolveT08TemporalAdjudicationForBundle(request, snapshot, dyn);
      const ephemStatus = resolveEphemerisToolRuntimeStatus(dyn, spec.toolId);
      const hasAnchors = t08.blindMasking.visibleAnchors.length > 0;
      const isPartial = ephemStatus.status !== 'complete' || !hasAnchors;
      const data = shapeByDepth(depth, {
        r0: {
          t08Hash: t08.t08Hash,
          evaluationMode: t08.evaluationMode,
          recurrenceFamiliesCompared: t08.recurrenceComparisons.length,
          highestJaccardSimilarity:
            t08.recurrenceComparisons.reduce((m, c) => Math.max(m, c.jaccardSimilarity), 0),
          confirmedNonEventsCount: t08.nonEventAssessment.confirmedNonEventAnchorsCount,
          canonicalEventProbability: null,
          empiricalStatus: t08.empiricalStatus,
        },
        r1: {
          recurrenceComparisons: t08.recurrenceComparisons,
          nonEventAssessment: t08.nonEventAssessment,
        },
        r2: {
          baselineComparisonSummary: {
            chronologicalSharpnessST: t08.baselineAndAblation.chronologicalSharpnessST,
            eventRecallRE: t08.baselineAndAblation.eventRecallRE,
            nonEventDiscriminationRD: t08.baselineAndAblation.nonEventDiscriminationRD,
            lomoSurvived: t08.baselineAndAblation.lomoSurvived,
            locoSurvived: t08.baselineAndAblation.locoSurvived,
            baselines: t08.baselineAndAblation.baselines,
          },
        },
        r3: {
          fullBaselineAndAblation: t08.baselineAndAblation,
          anchorMetrics: t08.baselineAndAblation.anchorMetrics,
        },
      });
      return {
        status: isPartial ? 'partial' : 'complete',
        data,
        findings: [],
        entityRefs: [],
        availableFollowUps: buildFollowUps(spec, request),
        limitations: [
          ...limitations,
          ...ephemStatus.inputLimitedNotes,
          ...(hasAnchors
            ? []
            : ['No pre-cutoff historical anchors supplied; J(A,B) similarity reflects active structural & period signatures without historical event anchors.']),
        ],
        verification: makeVerification(snapshot, spec, {
          trustCeiling: isPartial ? 'provisional' : 'usable',
          hasMethodologicalCaveat: isPartial,
          ruleRefs: ['R06_TM09_CONVERGENCE_AND_DIVERGENCE'],
        }),
        evidenceRefsCount: t08.recurrenceComparisons.length,
        ruleRefsCount: t08.tmr16Operations.length,
      };
    }

    case 'getPreviousInvestigations': {
      const priorMemory = (request.temporalEvaluationInput?.priorMemoryEntries ?? []).filter(
        (m) =>
          !request.astrologerRef ||
          !m.astrologerRef ||
          m.astrologerRef === request.astrologerRef
      );
      const hasMemory = priorMemory.length > 0;
      const data = shapeByDepth(depth, {
        r0: {
          profileId: snapshot.profileId,
          astrologerRefScoped: request.astrologerRef ?? null,
          priorInvestigationsCount: priorMemory.length,
          currentNatalK10Hash: k10.k10Hash,
        },
        r1: {
          priorInvestigationsCompact: priorMemory.map((m) => ({
            memoryId: m.memoryId,
            layer: m.layer,
            domain: m.domain,
            referenceDateIso: m.referenceDateIso,
            t08ConclusionClass: m.t08ConclusionClass,
            adjudicatedVerdict: m.adjudicatedVerdict,
          })),
        },
        r2: {
          priorInvestigationsFull: priorMemory,
        },
        r3: {
          natalAdjudicatedVerdictsSnapshot: k10.propositionResults.map((p) => ({
            propositionId: p.proposition.propositionId,
            verdict: p.verdict.adjudicatedVerdict,
            k10Hash: k10.k10Hash,
          })),
        },
      });
      return {
        status: hasMemory ? 'complete' : 'partial',
        data,
        findings: [],
        entityRefs: [],
        availableFollowUps: buildFollowUps(spec, request),
        limitations: hasMemory
          ? limitations
          : [...limitations, 'No saved prior temporal analytical memory entries supplied for this profile/astrologer.'],
        verification: makeVerification(snapshot, spec, {
          trustCeiling: hasMemory ? 'usable' : 'provisional',
          hasMethodologicalCaveat: !hasMemory,
        }),
        evidenceRefsCount: priorMemory.length,
        ruleRefsCount: k10.r09RulesExecuted.length,
      };
    }

    case 'refineInvestigation': {
      const dyn =
        request.temporalInput || request.temporalEvaluationInput
          ? resolveT01ToT04DynamicBundle(request, snapshot)
          : null;
      const t08 = dyn ? resolveT08TemporalAdjudicationForBundle(request, snapshot, dyn) : null;
      const activeK10 = t08 ? t08.k10Bundle : k10;
      const data = shapeByDepth(depth, {
        r0: {
          k10Hash: activeK10.k10Hash,
          t08Hash: t08?.t08Hash ?? null,
          temporalAdjudicationAttached: Boolean(t08),
          canonicalAdjudicationConfidenceScore: null,
          compositeAuthorized: false,
          summaryCounts: activeK10.summaryCounts,
          verdictsSummary: activeK10.propositionResults.map((p) => ({
            propositionId: p.proposition.propositionId,
            initialVerdict: p.verdict.initialProposedVerdict,
            finalVerdict: p.verdict.adjudicatedVerdict,
            verdictTransition: p.verdict.verdictChangeDirection,
            overturned: p.verdict.verdictChangeDirection === 'overturned_unsupported',
            weakened: p.verdict.verdictChangeDirection === 'weakened_or_constrained',
            overturnedFindingRefs: p.verdict.overturnedFindingRefs,
            weakenedFindingRefs: p.verdict.weakenedFindingRefs,
          })),
          ...(t08
            ? {
                t08ConclusionClass: t08.conclusionClass,
                t08PrecisionCeiling: t08.precisionCeiling,
              }
            : {}),
        },
        r1: {
          adjudicatedVerdicts: activeK10.propositionResults.map((p) => p.verdict),
          followUpGaps: activeK10.propositionResults.flatMap((p) => p.verdict.followUpGapRequests),
          ...(t08
            ? {
                t08Uncertainty8D: t08.uncertainty8D,
                t08ThreeRobustCores: t08.threeRobustCores,
              }
            : {}),
        },
        r2: {
          refineAuditTrails: activeK10.propositionResults.map((p) => ({
            propositionId: p.proposition.propositionId,
            operations: p.refineAuditTrail,
            lineageDedupAudit: p.lineageDedupAudit,
            sufficiencyLedger: p.sufficiencyLedger,
          })),
          ...(t08
            ? {
                tmr16Operations: t08.tmr16Operations,
                sensitivityFamilies: t08.sensitivityFamilies,
              }
            : {}),
        },
        r3: {
          fullK10AdjudicationBundle: activeK10,
          ...(t08 ? { fullT08AtidDossier: t08.atidDossier } : {}),
        },
      });
      return {
        status: 'complete',
        data,
        findings: (activeK10.propositionResults[0]?.rawFindings ?? []).slice(0, 12) as unknown as AnalyticalFinding[],
        entityRefs: [],
        availableFollowUps: buildFollowUps(spec, request),
        limitations: t08 ? [...limitations, ...t08.epistemicNotices] : limitations,
        verification: makeVerification(snapshot, spec, { ruleRefs: activeK10.r09RulesExecuted }),
        evidenceRefsCount: activeK10.summaryCounts.totalRawFindings,
        ruleRefsCount: t08 ? t08.tmr16Operations.length : activeK10.r09RulesExecuted.length,
      };
    }

    default:
      throw new Error(`Unhandled AT08 toolId: ${spec.toolId}`);
  }
}

// ============================================================================
// Unified Adapter Dispatcher
// ============================================================================

export function executeAnalyticalToolAdapter(params: {
  spec: AnalyticalToolCapabilitySpec;
  request: AnalyticalToolRequest;
  snapshot: SnapshotBundle;
  depth: RetrievalDepth;
  houseFrame: ChartIntelligenceHouseFrame;
}): AdapterExecutionOutput {
  const { spec, request, snapshot, depth, houseFrame } = params;

  switch (spec.family) {
    case 'AT01':
      return executeAt01Tool(spec, request, snapshot, depth, houseFrame);
    case 'AT02':
      return executeAt02Tool(spec, request, snapshot, depth, houseFrame);
    case 'AT03':
      return executeAt03Tool(spec, request, snapshot, depth, houseFrame);
    case 'AT04':
      return executeAt04Tool(spec, request, snapshot, depth, houseFrame);
    case 'AT05':
      return executeAt05Tool(spec, request, snapshot, depth);
    case 'AT06':
      return executeAt06Tool(spec, request, snapshot, depth);
    case 'AT07':
      return executeAt07Tool(spec, request, snapshot, depth, houseFrame);
    case 'AT08':
      return executeAt08Tool(spec, request, snapshot, depth);
  }
}
