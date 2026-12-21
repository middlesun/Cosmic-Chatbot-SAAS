/**
 * Chart Intelligence — Shared Deterministic T01–T08 Pipeline Resolver
 *
 * Single source of truth for T01 Temporal Foundation, T02 Period Intelligence,
 * T03 Transit & Retrograde Contacts, T04 Three-Valued Activation, T05 Dynamic Domains
 * & Persistent Life Phases, T06 Multi-Method Convergence, T07 Candidate Windows &
 * Pursuit Calendar, and T08 Temporal Adjudication across:
 *   - Chart Intelligence Slices (`temporal`, `domains`)
 *   - Analytical Toolkit Gateway (`AT06`, `AT08`)
 *   - Timing Radar (`server/services/timingRadar.ts`)
 *   - Shared Reports Dossier (`DEV20`)
 *
 * Pure TypeScript / Web-standard module (ZERO `node:*` imports; Cloudflare Workers safe).
 * ZERO LLM calls. ZERO live/paid API calls inside resolver. ZERO mutation of K01–K08 / Q01–Q08.
 */

import {
  evaluateT01TemporalFoundation,
  evaluateT02PeriodIntelligence,
  evaluateT03TransitEngine,
  evaluateT04ActivationEngine,
  evaluateT05DynamicDomainsAndPhases,
  evaluateT06ConvergenceEngine,
  evaluateT07WindowsAndPursuit,
  evaluateT08TemporalAdjudication,
  buildLocalFallbackTransitEphemerisSeries,
  normalizeTransitEphemerisSeriesStub,
  type AnalyticalKernelK01ToK07Bundle,
  type DashaYearConventionId,
  type K08CompleteDeliverabilityResult,
  type K08DomainId,
  type K09CompleteTemporalResult,
  type K10InvestigationFinding,
  type NormalizedTransitEphemerisSeries,
  type Q07Q08CombinedPackageResult,
  type T01TemporalFoundationResult,
  type T02PeriodIntelligenceResult,
  type T03TransitEngineResult,
  type T04ActivationEngineResult,
  type T05DynamicDomainsAndPhasesResult,
  type T06ConvergenceEngineResult,
  type T06MethodologicalWindowInput,
  type T07PathwayPrerequisiteInput,
  type T07PracticalConstraintsInput,
  type T07WindowsAndPursuitResult,
  type T08BitemporalEvaluationMode,
  type T08TemporalAdjudicationResult,
  type HistoricalLifeAnchor,
  type TemporalAnalyticalMemoryEntry,
  type PlanetaryStateSubjectName,
} from '../analyticalKernel';
import {
  FROZEN_T01_CONTRACT_VERSION,
  type T01TransitEphemerisSeriesStub,
} from '../analyticalToolkit/types';
import type { PlanetPosition } from '../jyotishMath';

export interface T01ToT08ProvenanceDisclosure {
  ephemerisProvenance: NormalizedTransitEphemerisSeries['provenance'];
  precisionClass: NormalizedTransitEphemerisSeries['precisionClass'];
  providerSource: string;
  inputLimited: boolean;
  inputLimitedReasons: string[];
  empiricalStatus: 'not_validated';
  canonicalEventProbability: null;
  compositeAuthorized: false;
  nonPredictiveNote: string;
}

export interface T01ToT08ResolvedBundle {
  t01: T01TemporalFoundationResult;
  t02: T02PeriodIntelligenceResult;
  t03: T03TransitEngineResult;
  t04: T04ActivationEngineResult;
  t05: T05DynamicDomainsAndPhasesResult;
  t06: T06ConvergenceEngineResult;
  t07: T07WindowsAndPursuitResult;
  t08: T08TemporalAdjudicationResult;
  ephemerisSeries: NormalizedTransitEphemerisSeries;
  provenance: T01ToT08ProvenanceDisclosure;
}

const VALID_PLANETS = new Set<PlanetaryStateSubjectName>([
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

export function buildTransitEphemerisSeriesForChartEngine(params: {
  targetUtcIso: string;
  latitude?: number;
  longitude?: number;
  nodeConvention?: 'mean' | 'true';
  ephemerisSeriesStub?: T01TransitEphemerisSeriesStub | null;
  suppliedDailyPlanets?: readonly PlanetPosition[] | null;
  suppliedProviderSource?: string | null;
  suppliedTransitSource?: 'provider_api' | 'deterministic_fallback' | null;
  suppliedReferenceUtcIso?: string | null;
}): NormalizedTransitEphemerisSeries {
  if (params.ephemerisSeriesStub) {
    return normalizeTransitEphemerisSeriesStub(params.ephemerisSeriesStub, {
      provenance: params.ephemerisSeriesStub.provenance,
      deriveAdjacentVelocitiesWhenMissing: false,
    });
  }

  if (params.suppliedDailyPlanets && params.suppliedDailyPlanets.length > 0) {
    const isFallbackSource = params.suppliedTransitSource === 'deterministic_fallback';
    const refParsed = params.suppliedReferenceUtcIso
      ? Date.parse(params.suppliedReferenceUtcIso)
      : NaN;
    const targetParsed = Date.parse(params.targetUtcIso);
    const targetMs = Number.isFinite(refParsed)
      ? refParsed
      : Number.isFinite(targetParsed)
        ? targetParsed
        : Date.now();
    const iso = new Date(targetMs).toISOString();
    const bodyPrecisionClass = isFallbackSource
      ? 'simplified_local_fallback'
      : 'provider_series_exact';
    const bodies: T01TransitEphemerisSeriesStub['instants'][number]['bodies'] = {};
    for (const p of params.suppliedDailyPlanets) {
      const subj = p.name as PlanetaryStateSubjectName;
      if (!VALID_PLANETS.has(subj) || !Number.isFinite(p.longitude)) continue;
      bodies[subj] = {
        longitudeDeg: p.longitude,
        speedDegPerDay: null, // Single-instant daily_transits snapshot does not expose exact instantaneous velocity
        isRetrograde: Boolean(p.isRetrograde),
        ayanamsa: 'lahiri',
        nodeConvention: params.nodeConvention ?? 'mean',
        precisionClass: bodyPrecisionClass,
      };
    }
    return normalizeTransitEphemerisSeriesStub(
      {
        contractVersion: FROZEN_T01_CONTRACT_VERSION,
        seriesId: isFallbackSource
          ? `local_fallback_${iso.slice(0, 10)}`
          : `daily_transits_${iso.slice(0, 10)}`,
        providerSource:
          params.suppliedProviderSource ||
          (isFallbackSource ? 'deterministic_ephemeris_fallback' : 'daily_transits_api'),
        ayanamsa: 'lahiri',
        nodeConvention: params.nodeConvention ?? 'mean',
        precisionClass: bodyPrecisionClass,
        cadence: 'single_instant',
        rangeStartUtcIso: iso,
        rangeEndUtcExclusiveIso: new Date(targetMs + 86_400_000).toISOString(),
        instants: [{ instantUtcIso: iso, bodies }],
        limitations: [
          isFallbackSource
            ? 'Deterministic local sidereal fallback snapshot (live provider unavailable); velocities unavailable and station boundaries cannot be inferred.'
            : 'Live single-instant Gochar snapshot; provider payload omits exact instantaneous velocity and multi-instant retrograde station boundaries require a multi-day ephemeris series.',
        ],
      },
      {
        provenance: isFallbackSource ? 'fixture_verified' : 'live_ephemeris',
        deriveAdjacentVelocitiesWhenMissing: false,
      }
    );
  }

  return buildLocalFallbackTransitEphemerisSeries({
    targetUtcIso: params.targetUtcIso,
    latitude: params.latitude,
    longitude: params.longitude,
    nodeConvention: params.nodeConvention ?? 'mean',
    includeSimplifiedOuterFallback: true,
  });
}

export function deriveT01ToT08ProvenanceDisclosure(
  ephemSeries: NormalizedTransitEphemerisSeries,
  t07: T07WindowsAndPursuitResult,
  t08: T08TemporalAdjudicationResult
): T01ToT08ProvenanceDisclosure {
  const reasons: string[] = [];
  if (ephemSeries.precisionClass === 'simplified_local_fallback') {
    reasons.push('Using deterministic local sidereal ephemeris fallback (daily live/verified multi-day ephemeris unavailable).');
  } else if (ephemSeries.precisionClass === 'unavailable') {
    reasons.push('Transit ephemeris unavailable; planetary contact coordinates withheld without invention.');
  }
  if (!ephemSeries.velocitiesAvailableForOuterPlanets) {
    reasons.push('Outer-planet velocities unavailable on single-instant snapshot; station boundaries marked input_limited.');
  }
  if (ephemSeries.instants.length < 2) {
    reasons.push('Single-instant ephemeris limits multi-pass retrograde/station segmentation & sub-daily Muhurta.');
  }
  if (t07.muhurtaAssessment.status === 'input_limited' || t07.muhurtaAssessment.status === 'unavailable') {
    reasons.push(t07.muhurtaAssessment.ephemerisPrecisionDisclosure);
  }
  if (t08.precisionCeiling !== 'daily_intraday') {
    reasons.push(
      `Supported timing resolution is currently ${t08.precisionCeiling}-level based on available ephemeris cadence and birth-time sensitivity; exact day-level event claims are not supported.`
    );
  }

  return {
    ephemerisProvenance: ephemSeries.provenance,
    precisionClass: ephemSeries.precisionClass,
    providerSource: ephemSeries.providerSource,
    inputLimited: reasons.length > 0,
    inputLimitedReasons: reasons,
    empiricalStatus: 'not_validated',
    canonicalEventProbability: null,
    compositeAuthorized: false,
    nonPredictiveNote:
      'Deterministic multi-clock temporal structure (non-predictive, uncalibrated; zero guaranteed event probabilities).',
  };
}

export interface ResolveT01ToT08PipelineParams {
  k01ToK07: AnalyticalKernelK01ToK07Bundle;
  q07q08: Q07Q08CombinedPackageResult;
  k08: K08CompleteDeliverabilityResult;
  k09: K09CompleteTemporalResult;
  referenceDateIso: string;
  targetUtcIso: string;
  ianaTimezone?: string;
  dashaYearConventionId?: DashaYearConventionId;
  dashaYearConventionDays?: number;
  horizonStartUtcIso?: string;
  horizonEndUtcExclusiveIso?: string;
  ephemerisSeriesStub?: T01TransitEphemerisSeriesStub | null;
  suppliedDailyPlanets?: readonly PlanetPosition[] | null;
  suppliedProviderSource?: string | null;
  suppliedTransitSource?: 'provider_api' | 'deterministic_fallback' | null;
  suppliedReferenceUtcIso?: string | null;
  domainId?: K08DomainId;
  propositionRef?: string;
  customMethodWindows?: readonly T06MethodologicalWindowInput[];
  strictCustomWindowsOnly?: boolean;
  practicalConstraints?: T07PracticalConstraintsInput;
  customPathwaySpecs?: readonly T07PathwayPrerequisiteInput[];
  compareWindowIds?: readonly string[];
  hypothesisClaim?: string;
  asOfEvaluationDateIso?: string;
  evaluationMode?: T08BitemporalEvaluationMode;
  historicalAnchors?: readonly HistoricalLifeAnchor[];
  holdoutTargetAnchorIds?: readonly string[];
  priorMemoryEntries?: readonly TemporalAnalyticalMemoryEntry[];
  astrologerRef?: string | null;
  externalFindings?: readonly K10InvestigationFinding[];
}

export function resolveT01ToT08Pipeline(params: ResolveT01ToT08PipelineParams): T01ToT08ResolvedBundle {
  const { k01ToK07, q07q08, k08, k09 } = params;
  const birthInput = k01ToK07.k01Repository.sourceChart.canonicalBirthInstant.input;
  const ephemerisSeries = buildTransitEphemerisSeriesForChartEngine({
    targetUtcIso: params.targetUtcIso,
    latitude: birthInput.latitude,
    longitude: birthInput.longitude,
    nodeConvention: birthInput.nodeConvention === 'true' ? 'true' : 'mean',
    ephemerisSeriesStub: params.ephemerisSeriesStub,
    suppliedDailyPlanets: params.suppliedDailyPlanets,
    suppliedProviderSource: params.suppliedProviderSource,
    suppliedTransitSource: params.suppliedTransitSource,
    suppliedReferenceUtcIso: params.suppliedReferenceUtcIso,
  });

  const t01 = evaluateT01TemporalFoundation({
    k01ToK07,
    k08Complete: k08,
    k09Chronology: k09,
    referenceDateIso: params.referenceDateIso,
    targetUtcIso: params.targetUtcIso,
    ianaTimezone: params.ianaTimezone ?? 'UTC',
    conventionId: params.dashaYearConventionId,
    dashaYearConventionDays: params.dashaYearConventionDays ?? k09.dashaYearConventionDays,
    horizonStartUtcIso: params.horizonStartUtcIso,
    horizonEndUtcExclusiveIso: params.horizonEndUtcExclusiveIso,
    ephemerisSeries,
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
    ephemerisSeries,
  });

  const t04 = evaluateT04ActivationEngine({
    k01ToK07,
    k08Complete: k08,
    t01Foundation: t01,
    t02Period: t02,
    t03Transit: t03,
  });

  const t05 = evaluateT05DynamicDomainsAndPhases({
    k01ToK07,
    q07q08,
    k08Complete: k08,
    t01Foundation: t01,
    t02Period: t02,
    t03Transit: t03,
    t04Activation: t04,
    horizonStartUtcIso: params.horizonStartUtcIso,
    horizonEndUtcExclusiveIso: params.horizonEndUtcExclusiveIso,
  });

  const domainId: K08DomainId = params.domainId ?? 'career';
  const propositionRef = params.propositionRef ?? `domain:${domainId}`;

  const t06 = evaluateT06ConvergenceEngine({
    k01ToK07,
    k08Complete: k08,
    k09Chronology: k09,
    t01Foundation: t01,
    t02Period: t02,
    t03Transit: t03,
    t04Activation: t04,
    t05Dynamic: t05,
    domainId,
    propositionRef,
    customMethodWindows: params.customMethodWindows,
    strictCustomWindowsOnly: params.strictCustomWindowsOnly,
  });

  const t07 = evaluateT07WindowsAndPursuit({
    k01ToK07,
    k08Complete: k08,
    t01Foundation: t01,
    t02Period: t02,
    t03Transit: t03,
    t04Activation: t04,
    t05Dynamic: t05,
    t06Convergence: t06,
    domainId,
    propositionRef,
    practicalConstraints: params.practicalConstraints,
    customPathwaySpecs: params.customPathwaySpecs,
    compareWindowIds: params.compareWindowIds,
  });

  const t08 = evaluateT08TemporalAdjudication({
    k01ToK07,
    q07q08,
    k08Complete: k08,
    k09Chronology: k09,
    t01Foundation: t01,
    t02Period: t02,
    t03Transit: t03,
    t04Activation: t04,
    t05Dynamic: t05,
    t06Convergence: t06,
    t07Windows: t07,
    domainId,
    propositionRef: params.propositionRef ?? `prop_temporal:${domainId}`,
    hypothesisClaim: params.hypothesisClaim,
    asOfEvaluationDateIso: params.asOfEvaluationDateIso ?? params.referenceDateIso,
    evaluationMode: params.evaluationMode ?? 'blind_predictive',
    historicalAnchors: params.historicalAnchors ?? [],
    holdoutTargetAnchorIds: params.holdoutTargetAnchorIds ?? [],
    priorMemoryEntries: params.priorMemoryEntries ?? [],
    astrologerRef: params.astrologerRef ?? null,
    externalFindings: params.externalFindings,
  });

  const provenance = deriveT01ToT08ProvenanceDisclosure(ephemerisSeries, t07, t08);

  return {
    t01,
    t02,
    t03,
    t04,
    t05,
    t06,
    t07,
    t08,
    ephemerisSeries,
    provenance,
  };
}
