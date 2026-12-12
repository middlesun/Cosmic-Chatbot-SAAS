/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — Q03 Phase 2 (Part 1)
 * AH-D01 Ascendant Positional Integrity (P)
 * AH-D02 Lagnesh Condition Intelligence (L)
 * AH-D03 First-House Structural Condition & Bhavabala (H)
 * AH-D04 Ascendant–Lagnesh Alignment & Structural Pathways (R)
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 * Zero LLM calls, zero live API calls, zero DB writes, zero upstream mutation.
 * Enforces AHL01–AHL08, AHL18–AHL24, AH-A03–AH-A14.
 */

import {
  getNakshatraAndSubs,
  normalizeDeg,
  SIGN_LORDS,
  SIGNS,
} from '../jyotishMath';
import type { CanonicalBhavabalaCompilationResult } from '../v2Engine/canonicalStrength/bhavabala/bhavabalaCompiler';
import type { AnalyticalKernelK01ToK07Bundle } from './k05k07Pipeline';
import type { VedicRashiSign } from './k03Types';
import { getR04LagnaFunctionalRule } from './r04AuthorityRegistry';
import type { HouseStructuralRecord } from './k06Types';
import {
  evaluateQ01EligibilityGates,
  evaluateQ01EvidenceIndependence,
} from './q01EligibilityAndIndependence';
import { buildQuantitativeIndicatorRecord } from './q01Normalization';
import { aggregateQ01Dimension } from './q01WeightingAndAggregation';
import type {
  Q01EligibilityCandidate,
  Q01GatingAuditRecord,
  Q01IndependenceAuditRecord,
  Q01MeasurementState,
  Q01ScaleContract,
  Q01UsagePolicyTier,
  QuantitativeDimensionRecord,
  QuantitativeIndicatorRecord,
} from './q01Types';
import {
  resolveQ02DownstreamConsumerView,
  type Q02EighteenCollectionPlanetProfile,
  type Q02FullDiagnosticOutput,
} from './q02Pipeline';
import {
  Q02_CLASSICAL_PLANETS,
  Q02_DIMENSION_IDS,
  type Q02ClassicalPlanet,
  type Q02DimensionId,
} from './q02Types';
import {
  ensureQ03RegistryRegistered,
  getQ03IndicatorCatalogEntry,
} from './q03Registry';
import {
  Q03_AHI_IMD_ID,
  Q03_DIMENSION_TO_Q01_DIM_ID,
  type Q03AscendantBoundaryDistanceRecord,
  type Q03AscendantConditionClassification,
  type Q03AscendantPositionalIntegrityDimension,
  type Q03FirstHouseAspectRecord,
  type Q03FirstHouseAshtakavargaRecord,
  type Q03FirstHouseBhavabalaContract,
  type Q03FirstHouseOccupantRecord,
  type Q03FirstHouseStructuralDimension,
  type Q03FoundationalPathwayRecord,
  type Q03AscendantLagneshAlignmentDimension,
  type Q03LagneshConditionDimension,
  type Q03LagneshConditionRelationClass,
} from './q03Types';
import { fastIdHex } from './lineage';
import type {
  CanonicalEvidenceObject,
  EvidenceEntityRef,
  PlanetaryStateSubjectName,
  PropagatedTrustLevel,
} from './types';

// ============================================================================
// 1. Shared Deterministic Read-Only Evidence Helpers
// ============================================================================

const NAKSHATRA_SPAN_DEG = 360 / 27; // 13°20' = 13.333333...°
const PADA_SPAN_DEG = 360 / 108; // 3°20' = 3.333333...°
const GANDANTA_JUNCTIONS_DEG = [0, 120, 240] as const;
export const ASCENDANT_ENTITY_REF: EvidenceEntityRef = {
  type: 'ascendant',
  id: 'Ascendant',
  name: 'Ascendant (Lagna)',
};

export function round6(val: number): number {
  const r = Math.round(val * 1_000_000) / 1_000_000;
  return Object.is(r, -0) ? 0 : r;
}

/**
 * Exact circular distance d(a, b) = min(|a - b|, 360 - |a - b|) on S^1 [0, 360).
 */
export function circularDistanceDeg(aDeg: number, bDeg: number): number {
  const a = normalizeDeg(aDeg);
  const b = normalizeDeg(bDeg);
  const raw = Math.abs(a - b);
  return round6(Math.min(raw, 360 - raw));
}

export function getNumMetric(
  ev: CanonicalEvidenceObject | undefined,
  metric: string
): number | null {
  if (!ev) return null;
  const hit = ev.measurements.find((m) => m.metric === metric);
  return hit && typeof hit.value === 'number' && Number.isFinite(hit.value)
    ? hit.value
    : null;
}

export function getStrMetric(
  ev: CanonicalEvidenceObject | undefined,
  metric: string
): string | null {
  if (!ev) return null;
  const hit = ev.measurements.find((m) => m.metric === metric);
  if (!hit || typeof hit.value !== 'string') return null;
  const t = hit.value.trim();
  return t.length > 0 ? t : null;
}

export function getBoolMetric(
  ev: CanonicalEvidenceObject | undefined,
  metric: string
): boolean | null {
  if (!ev) return null;
  const hit = ev.measurements.find((m) => m.metric === metric);
  return hit && typeof hit.value === 'boolean' ? hit.value : null;
}

export function signIndexFromName(sign: string | null | undefined): number {
  if (!sign) return -1;
  const target = sign.trim().toLowerCase();
  return (SIGNS as readonly string[]).findIndex((s) => s.toLowerCase() === target);
}

export function isVedicSignName(sign: string | null | undefined): sign is VedicRashiSign {
  return signIndexFromName(sign) >= 0;
}

export function worstTrustLevel(
  a: PropagatedTrustLevel,
  b: PropagatedTrustLevel
): PropagatedTrustLevel {
  if (a === 'blocked' || b === 'blocked') return 'blocked';
  if (a === 'provisional' || b === 'provisional') return 'provisional';
  return 'usable';
}

export function trustRank(trust: PropagatedTrustLevel): number {
  return trust === 'usable' ? 3 : trust === 'provisional' ? 2 : 1;
}

export function pickBestEvidence(
  list: CanonicalEvidenceObject[]
): CanonicalEvidenceObject | undefined {
  if (list.length === 0) return undefined;
  return [...list].sort((a, b) => {
    const td = trustRank(b.verification.propagatedTrust) - trustRank(a.verification.propagatedTrust);
    if (td !== 0) return td;
    const ra = getStrMetric(a, 'selection_source_role') === 'selected_analytical_input' ? 1 : 0;
    const rb = getStrMetric(b, 'selection_source_role') === 'selected_analytical_input' ? 1 : 0;
    if (rb !== ra) return rb - ra;
    return a.evidenceId.localeCompare(b.evidenceId);
  })[0];
}

export function isClassicalPlanetName(
  val: string | null | undefined
): val is Q02ClassicalPlanet {
  return (
    typeof val === 'string' &&
    (Q02_CLASSICAL_PLANETS as readonly string[]).includes(val)
  );
}

export function buildStableQ03Id(prefix: string, parts: Array<string | number>): string {
  return `${prefix}_${fastIdHex(parts.map((p) => String(p)).join('|')).slice(0, 16)}`;
}

function toQ03N06CompatibleScale(scale: Q01ScaleContract): Q01ScaleContract {
  if (scale.scaleType === 'structural_density') {
    return {
      ...scale,
      scaleType: 'ratio',
    };
  }
  return scale;
}

export function makeCatalogFallbackSpec(
  indicatorKey: string,
  property: 'integrity' | 'capacity' | 'influence' | 'resilience'
) {
  const cat = getQ03IndicatorCatalogEntry(indicatorKey);
  if (cat) {
    return {
      indicatorKey: cat.indicatorKey,
      property: cat.property,
      scale: cat.normalizationMethodId === 'N06' ? toQ03N06CompatibleScale(cat.scale) : cat.scale,
      normalizationMethodId: cat.normalizationMethodId,
    };
  }
  return {
    indicatorKey,
    property,
    scale: {
      scaleType: 'binary' as const,
      unit: 'three_valued_logic_non_cardinal',
      polarity: 'neutral' as const,
      orientation: 'non_directional' as const,
      isCardinalized: false as const,
    },
    normalizationMethodId: 'k05_three_valued_qualification' as const,
  };
}

export function evaluateSimpleQ03Gate(params: {
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle;
  dimensionId: string;
  indicatorKey: string;
  entityRef: EvidenceEntityRef;
  evidenceIds: string[];
  rawNumericPresent: boolean;
  strictNonProvisional: boolean;
  usagePolicyTier: Q01UsagePolicyTier;
  allowProvisionalEvidence?: boolean;
  independenceGroupKey?: string | null;
}): Q01GatingAuditRecord {
  const cat = getQ03IndicatorCatalogEntry(params.indicatorKey);
  const normId = cat?.normalizationMethodId ?? 'k05_three_valued_qualification';
  const prop = cat?.property ?? 'integrity';
  const rawScale = cat?.scale ?? {
    scaleType: 'binary',
    unit: 'three_valued_logic_non_cardinal',
    polarity: 'neutral',
    orientation: 'non_directional',
    isCardinalized: false,
  };
  const scale = normId === 'N06' ? toQ03N06CompatibleScale(rawScale) : rawScale;

  const candidate: Q01EligibilityCandidate = {
    indexId: Q03_AHI_IMD_ID,
    dimensionId: params.dimensionId,
    indicatorKey: params.indicatorKey,
    entityRef: params.entityRef,
    subjectName: params.entityRef.name,
    targetProperty: prop,
    scale,
    normalizationMethodId: normId,
    aggregationMethodId: 'A08',
    weightingPolicyId: null,
    usagePolicyTier: params.usagePolicyTier,
    expectedFrame: 'vedic_lahiri',
    expectedTemporalScope: 'natal_invariant',
    evidenceIds: params.evidenceIds,
    rawNumericPresent: params.rawNumericPresent,
    strictNonProvisional: params.strictNonProvisional,
    allowProvisionalEvidence: params.allowProvisionalEvidence ?? !params.strictNonProvisional,
  };

  return evaluateQ01EligibilityGates({
    k01Repo: params.k01ToK07Bundle.k01Repository,
    candidate,
    k03Authority: params.k01ToK07Bundle.k03Authority,
    k05Interaction: params.k01ToK07Bundle.k05Interaction,
    throwOnUnregistered: true,
  }).audit;
}

// ============================================================================
// 2. AH-D01: Ascendant Positional Integrity (P)
// ============================================================================

export type Q03BoundaryStabilityBand =
  | 'stable_interior'
  | 'proximate_boundary'
  | 'crossable_under_uncertainty'
  | 'unspecified';

export interface Q03BhavaSandhiDistanceRecord {
  available: boolean;
  sripatiMadhyaDeg: number | null;
  sripatiStartDeg: number | null;
  sripatiEndDeg: number | null;
  distanceToStartDeg: number | null;
  distanceToEndDeg: number | null;
  nearestSandhiDistanceDeg: number | null;
  angularUncertaintyEnvelopeDeg: number | null;
  boundaryMarginDeg: number | null;
  stabilityBand: Q03BoundaryStabilityBand;
  sourceEvidenceIds: string[];
}

export interface Q03AhD01FourAspectClassification {
  degree_clarity: 'clear_interior' | 'proximate_cusp' | 'boundary_crossable' | 'unavailable';
  junction_sensitivity: 'none_detected' | 'sandhi_or_nakshatra_junction' | 'gandanta_junction_zone' | 'unavailable';
  lagna_special_conditions: string[];
  epistemic_dependability: PropagatedTrustLevel | 'unavailable';
}

export interface Q03AscendantNonApplicableMetricsGuard {
  shadbala: 'not_applicable';
  combustion: 'not_applicable';
  retrogression: 'not_applicable';
  planetary_war: 'not_applicable';
  baladi_avastha: 'not_applicable';
  naisargika_bala: 'not_applicable';
  fabricated_planetary_dignity: 'not_applicable';
}

export interface Q03AscendantPositionalExtendedResult
  extends Q03AscendantPositionalIntegrityDimension {
  stabilityBandOverall: Q03BoundaryStabilityBand;
  angularUncertaintyEnvelopeDeg: number | null;
  bhavaSandhiBoundary: Q03BhavaSandhiDistanceRecord;
  fourAspectClassification: Q03AhD01FourAspectClassification;
  nonApplicableClassicalPlanetMetrics: Q03AscendantNonApplicableMetricsGuard;
  isGandantaProximity: boolean;
  isSignBoundarySensitive: boolean;
  isNakshatraBoundarySensitive: boolean;
  isPadaBoundarySensitive: boolean;
}

export interface EvaluateQ03AhD01Options {
  /**
   * Caller-supplied sensitivity angular uncertainty envelope u in degrees (>= 0).
   * Never hardcodes birth-time-to-degree conversion inside Q03 (§12, AHL07).
   */
  angularUncertaintyEnvelopeDeg?: number | null;
  strictNonProvisional?: boolean;
  usagePolicyTier?: Q01UsagePolicyTier;
}

function classifyBoundaryMargin(
  nearestDistanceDeg: number,
  uDeg: number | null,
  proximateSpanDeg: number
): {
  marginDeg: number | null;
  band: Q03BoundaryStabilityBand;
  assessment: Q03AscendantBoundaryDistanceRecord['stabilityAssessment'];
} {
  if (uDeg !== null) {
    const margin = round6(nearestDistanceDeg - uDeg);
    if (margin <= 0) {
      return {
        marginDeg: margin,
        band: 'crossable_under_uncertainty',
        assessment: 'non_positive_margin_possible_boundary_exposure',
      };
    }
    if (margin <= proximateSpanDeg || nearestDistanceDeg <= proximateSpanDeg) {
      return {
        marginDeg: margin,
        band: 'proximate_boundary',
        assessment: 'positive_margin_stable_against_envelope',
      };
    }
    return {
      marginDeg: margin,
      band: 'stable_interior',
      assessment: 'positive_margin_stable_against_envelope',
    };
  }
  return {
    marginDeg: null,
    band: nearestDistanceDeg <= proximateSpanDeg ? 'proximate_boundary' : 'stable_interior',
    assessment: 'no_uncertainty_envelope_supplied',
  };
}

export function evaluateAscendantBoundaryDistances(params: {
  ascendantLongitudeDeg: number;
  angularUncertaintyEnvelopeDeg?: number | null;
  sourceEvidenceIds?: string[];
}): {
  records: Q03AscendantBoundaryDistanceRecord[];
  overallBand: Q03BoundaryStabilityBand;
  isGandantaProximity: boolean;
  isSignBoundarySensitive: boolean;
  isNakshatraBoundarySensitive: boolean;
  isPadaBoundarySensitive: boolean;
} {
  const lon = normalizeDeg(params.ascendantLongitudeDeg);
  const rawU = params.angularUncertaintyEnvelopeDeg;
  const uDeg =
    typeof rawU === 'number' && Number.isFinite(rawU) && rawU >= 0 ? round6(rawU) : null;
  const evIds = params.sourceEvidenceIds ? [...params.sourceEvidenceIds] : [];

  // 1. Sign Boundary (30°)
  const signStart = Math.floor(lon / 30) * 30;
  const signEnd = (signStart + 30) % 360;
  const distPrevSign = circularDistanceDeg(lon, signStart);
  const distNextSign = circularDistanceDeg(lon, signEnd);
  const nearestSignDeg = distPrevSign <= distNextSign ? signStart : signEnd;
  const nearestSignDist = round6(Math.min(distPrevSign, distNextSign));
  const signCls = classifyBoundaryMargin(nearestSignDist, uDeg, 1.5);

  // 2. Nakshatra Boundary (13°20')
  const nakIdx = Math.floor(lon / NAKSHATRA_SPAN_DEG) % 27;
  const nakStart = round6(nakIdx * NAKSHATRA_SPAN_DEG);
  const nakEnd = round6(((nakIdx + 1) * NAKSHATRA_SPAN_DEG) % 360);
  const distPrevNak = circularDistanceDeg(lon, nakStart);
  const distNextNak = circularDistanceDeg(lon, nakEnd);
  const nearestNakDeg = distPrevNak <= distNextNak ? nakStart : nakEnd;
  const nearestNakDist = round6(Math.min(distPrevNak, distNextNak));
  const nakCls = classifyBoundaryMargin(nearestNakDist, uDeg, 1.0);

  // 3. Pada Boundary (3°20')
  const padaIdx = Math.floor(lon / PADA_SPAN_DEG) % 108;
  const padaStart = round6(padaIdx * PADA_SPAN_DEG);
  const padaEnd = round6(((padaIdx + 1) * PADA_SPAN_DEG) % 360);
  const distPrevPada = circularDistanceDeg(lon, padaStart);
  const distNextPada = circularDistanceDeg(lon, padaEnd);
  const nearestPadaDeg = distPrevPada <= distNextPada ? padaStart : padaEnd;
  const nearestPadaDist = round6(Math.min(distPrevPada, distNextPada));
  const padaCls = classifyBoundaryMargin(nearestPadaDist, uDeg, 0.5);

  // 4. Gandanta Junctions (0°/360° Meena-Mesha, 120° Karka-Simha, 240° Vrishchika-Dhanu)
  const gandantaSorted = [...GANDANTA_JUNCTIONS_DEG]
    .map((j) => ({ j, d: circularDistanceDeg(lon, j) }))
    .sort((a, b) => a.d - b.d);
  const prevGandanta = [...GANDANTA_JUNCTIONS_DEG].reverse().find((j) => j <= lon) ?? 240;
  const nextGandanta = GANDANTA_JUNCTIONS_DEG.find((j) => j > lon) ?? 0;
  const distPrevGand = circularDistanceDeg(lon, prevGandanta);
  const distNextGand = circularDistanceDeg(lon, nextGandanta);
  const nearestGand = gandantaSorted[0];
  const gandCls = classifyBoundaryMargin(nearestGand.d, uDeg, PADA_SPAN_DEG);

  const records: Q03AscendantBoundaryDistanceRecord[] = [
    {
      boundaryKind: 'sign_boundary',
      ruleConvention: 'sidereal_lahiri_30deg_rashi_cusp',
      ascendantLongitudeDeg: round6(lon),
      previousBoundaryDeg: signStart,
      nextBoundaryDeg: signEnd,
      distanceToPreviousDeg: distPrevSign,
      distanceToNextDeg: distNextSign,
      nearestBoundaryDeg: nearestSignDeg,
      nearestBoundaryDistanceDeg: nearestSignDist,
      angularUncertaintyEnvelopeDeg: uDeg,
      boundaryMarginDeg: signCls.marginDeg,
      stabilityAssessment: signCls.assessment,
      arbitraryCutoffBlocked: true,
      sourceEvidenceIds: evIds,
    },
    {
      boundaryKind: 'nakshatra_boundary',
      ruleConvention: '27_nakshatra_13deg20min_arc',
      ascendantLongitudeDeg: round6(lon),
      previousBoundaryDeg: nakStart,
      nextBoundaryDeg: nakEnd,
      distanceToPreviousDeg: distPrevNak,
      distanceToNextDeg: distNextNak,
      nearestBoundaryDeg: nearestNakDeg,
      nearestBoundaryDistanceDeg: nearestNakDist,
      angularUncertaintyEnvelopeDeg: uDeg,
      boundaryMarginDeg: nakCls.marginDeg,
      stabilityAssessment: nakCls.assessment,
      arbitraryCutoffBlocked: true,
      sourceEvidenceIds: evIds,
    },
    {
      boundaryKind: 'pada_boundary',
      ruleConvention: '108_pada_3deg20min_navamsa_arc',
      ascendantLongitudeDeg: round6(lon),
      previousBoundaryDeg: padaStart,
      nextBoundaryDeg: padaEnd,
      distanceToPreviousDeg: distPrevPada,
      distanceToNextDeg: distNextPada,
      nearestBoundaryDeg: nearestPadaDeg,
      nearestBoundaryDistanceDeg: nearestPadaDist,
      angularUncertaintyEnvelopeDeg: uDeg,
      boundaryMarginDeg: padaCls.marginDeg,
      stabilityAssessment: padaCls.assessment,
      arbitraryCutoffBlocked: true,
      sourceEvidenceIds: evIds,
    },
    {
      boundaryKind: 'gandanta_junction',
      ruleConvention: 'water_fire_junction_0_120_240_3deg20min',
      ascendantLongitudeDeg: round6(lon),
      previousBoundaryDeg: prevGandanta,
      nextBoundaryDeg: nextGandanta,
      distanceToPreviousDeg: distPrevGand,
      distanceToNextDeg: distNextGand,
      nearestBoundaryDeg: nearestGand.j,
      nearestBoundaryDistanceDeg: nearestGand.d,
      angularUncertaintyEnvelopeDeg: uDeg,
      boundaryMarginDeg: gandCls.marginDeg,
      stabilityAssessment: gandCls.assessment,
      arbitraryCutoffBlocked: true,
      sourceEvidenceIds: evIds,
    },
  ];

  const isSignBoundarySensitive =
    signCls.band === 'crossable_under_uncertainty' || nearestSignDist <= 1.5;
  const isNakshatraBoundarySensitive =
    nakCls.band === 'crossable_under_uncertainty' || nearestNakDist <= 1.0;
  const isPadaBoundarySensitive =
    padaCls.band === 'crossable_under_uncertainty' || nearestPadaDist <= 0.5;
  const isGandantaProximity = nearestGand.d <= PADA_SPAN_DEG;

  const overallBand: Q03BoundaryStabilityBand =
    signCls.band === 'crossable_under_uncertainty' ||
    nakCls.band === 'crossable_under_uncertainty' ||
    padaCls.band === 'crossable_under_uncertainty'
      ? 'crossable_under_uncertainty'
      : isSignBoundarySensitive || isNakshatraBoundarySensitive || isPadaBoundarySensitive
      ? 'proximate_boundary'
      : 'stable_interior';

  return {
    records,
    overallBand,
    isGandantaProximity,
    isSignBoundarySensitive,
    isNakshatraBoundarySensitive,
    isPadaBoundarySensitive,
  };
}

export function evaluateQ03AhD01PositionalIntegrity(
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle,
  options: EvaluateQ03AhD01Options = {}
): Q03AscendantPositionalExtendedResult {
  ensureQ03RegistryRegistered();
  const strictNonProvisional = options.strictNonProvisional ?? false;
  const usagePolicyTier = options.usagePolicyTier ?? 'analytical';
  const uDeg =
    typeof options.angularUncertaintyEnvelopeDeg === 'number' &&
    Number.isFinite(options.angularUncertaintyEnvelopeDeg) &&
    options.angularUncertaintyEnvelopeDeg >= 0
      ? round6(options.angularUncertaintyEnvelopeDeg)
      : null;

  const repo = k01ToK07Bundle.k01Repository;
  const natalEv = repo.natalEvidence;

  const ascLonEv = pickBestEvidence(
    natalEv.filter(
      (e) =>
        e.frame === 'vedic_lahiri' &&
        e.subject.id === 'Ascendant' &&
        (e.observation.code === 'VEDIC_D1_ASCENDANT_LONGITUDE' ||
          e.observation.code === 'VEDIC_LAGNA_POSITION')
    )
  );
  const ascSignEv = pickBestEvidence(
    natalEv.filter(
      (e) =>
        e.frame === 'vedic_lahiri' &&
        e.subject.id === 'Ascendant' &&
        e.observation.code === 'VEDIC_D1_ASCENDANT_SIGN'
    )
  );
  const ascNakEv = pickBestEvidence(
    natalEv.filter(
      (e) =>
        e.frame === 'vedic_lahiri' &&
        e.subject.id === 'Ascendant' &&
        e.observation.code === 'VEDIC_NAKSHATRA_PADA'
    )
  );
  const kpCusp1Ev = pickBestEvidence(
    natalEv.filter(
      (e) =>
        e.frame === 'kp_placidus' &&
        e.observation.code === 'KP_CUSPAL_SUB_LORDS' &&
        (e.subject.id === 'KP_Cusp_1' || getNumMetric(e, 'house') === 1)
    )
  );
  const sripatiH1Ev = pickBestEvidence(
    natalEv.filter(
      (e) =>
        e.frame === 'bhava_chalit' &&
        e.observation.code === 'SRIPATI_BHAVA_MADHYA_SANDHI' &&
        getNumMetric(e, 'house') === 1
    )
  );
  const gandantaEv = pickBestEvidence(
    natalEv.filter(
      (e) =>
        e.subject.id === 'Ascendant' &&
        e.observation.code === 'MODIFIER_GANDANTA_JUNCTION'
    )
  );

  const exactLonRaw = getNumMetric(ascLonEv, 'longitude_deg');
  const exactLongitudeDeg = exactLonRaw !== null ? round6(normalizeDeg(exactLonRaw)) : null;
  const signFromEv = getStrMetric(ascLonEv, 'sign') ?? getStrMetric(ascSignEv, 'sign');
  const signIdx =
    signFromEv !== null
      ? signIndexFromName(signFromEv)
      : exactLongitudeDeg !== null
      ? Math.floor(exactLongitudeDeg / 30) % 12
      : -1;
  const sign = signIdx >= 0 ? SIGNS[signIdx] : signFromEv;
  const signRelativeDegree =
    getNumMetric(ascLonEv, 'degree_in_sign') ??
    (exactLongitudeDeg !== null ? round6(exactLongitudeDeg % 30) : null);

  const nakFromLon = exactLongitudeDeg !== null ? getNakshatraAndSubs(exactLongitudeDeg) : null;
  const nakshatra = getStrMetric(ascNakEv, 'nakshatra') ?? nakFromLon?.nakshatra ?? null;
  const pada = getNumMetric(ascNakEv, 'pada') ?? nakFromLon?.pada ?? null;
  const signLord =
    signIdx >= 0 ? (SIGN_LORDS[signIdx] as Q02ClassicalPlanet) : null;
  const nakshatraLord =
    (getStrMetric(ascNakEv, 'nakshatra_lord') as PlanetaryStateSubjectName | null) ??
    (nakFromLon?.nakshatraLord as PlanetaryStateSubjectName | null) ??
    null;
  const kpSubLord =
    (getStrMetric(kpCusp1Ev, 'sub_lord') as PlanetaryStateSubjectName | null) ??
    (nakFromLon?.subLord as PlanetaryStateSubjectName | null) ??
    null;

  const sourceEvidenceIds = Array.from(
    new Set(
      [ascLonEv, ascSignEv, ascNakEv, kpCusp1Ev, sripatiH1Ev, gandantaEv]
        .filter((e): e is CanonicalEvidenceObject => Boolean(e))
        .map((e) => e.evidenceId)
    )
  );

  const boundaries =
    exactLongitudeDeg !== null
      ? evaluateAscendantBoundaryDistances({
          ascendantLongitudeDeg: exactLongitudeDeg,
          angularUncertaintyEnvelopeDeg: uDeg,
          sourceEvidenceIds,
        })
      : {
          records: [],
          overallBand: 'unspecified' as Q03BoundaryStabilityBand,
          isGandantaProximity: false,
          isSignBoundarySensitive: false,
          isNakshatraBoundarySensitive: false,
          isPadaBoundarySensitive: false,
        };

  // Optional Sripati Bhava Sandhi distances
  const sripatiMadhyaDeg = getNumMetric(sripatiH1Ev, 'bhava_madhya_deg');
  const sripatiStartDeg = getNumMetric(sripatiH1Ev, 'bhava_sandhi_start_deg');
  const sripatiEndDeg = getNumMetric(sripatiH1Ev, 'bhava_sandhi_end_deg');
  let bhavaSandhiBoundary: Q03BhavaSandhiDistanceRecord = {
    available: false,
    sripatiMadhyaDeg,
    sripatiStartDeg,
    sripatiEndDeg,
    distanceToStartDeg: null,
    distanceToEndDeg: null,
    nearestSandhiDistanceDeg: null,
    angularUncertaintyEnvelopeDeg: uDeg,
    boundaryMarginDeg: null,
    stabilityBand: 'unspecified',
    sourceEvidenceIds: sripatiH1Ev ? [sripatiH1Ev.evidenceId] : [],
  };
  if (exactLongitudeDeg !== null && sripatiStartDeg !== null && sripatiEndDeg !== null) {
    const dStart = circularDistanceDeg(exactLongitudeDeg, sripatiStartDeg);
    const dEnd = circularDistanceDeg(exactLongitudeDeg, sripatiEndDeg);
    const nearestSandhi = round6(Math.min(dStart, dEnd));
    const sandhiCls = classifyBoundaryMargin(nearestSandhi, uDeg, 1.5);
    bhavaSandhiBoundary = {
      available: true,
      sripatiMadhyaDeg,
      sripatiStartDeg,
      sripatiEndDeg,
      distanceToStartDeg: dStart,
      distanceToEndDeg: dEnd,
      nearestSandhiDistanceDeg: nearestSandhi,
      angularUncertaintyEnvelopeDeg: uDeg,
      boundaryMarginDeg: sandhiCls.marginDeg,
      stabilityBand: sandhiCls.band,
      sourceEvidenceIds: sripatiH1Ev ? [sripatiH1Ev.evidenceId] : [],
    };
  }

  // Method disagreement check across Vedic Lahiri vs KP Placidus Cusp 1 sign
  const kpCusp1Sign = getStrMetric(kpCusp1Ev, 'sign');
  const hasCuspSignMethodDifference =
    Boolean(sign && kpCusp1Sign && sign.toLowerCase() !== kpCusp1Sign.toLowerCase());

  const classifications: Q03AscendantConditionClassification[] = [];
  if (exactLongitudeDeg === null || !sign) {
    classifications.push('indeterminate_condition');
  } else {
    if (
      boundaries.overallBand === 'crossable_under_uncertainty' ||
      boundaries.isSignBoundarySensitive ||
      boundaries.isNakshatraBoundarySensitive
    ) {
      classifications.push('boundary_sensitive_condition');
    } else {
      classifications.push('stable_positional_condition');
    }
    if (boundaries.isGandantaProximity || Boolean(gandantaEv)) {
      classifications.push('applicable_junction_condition');
    }
    if (hasCuspSignMethodDifference) {
      classifications.push('method_dependent_condition');
    }
    if (
      classifications.includes('boundary_sensitive_condition') &&
      (classifications.includes('applicable_junction_condition') ||
        classifications.includes('method_dependent_condition'))
    ) {
      classifications.push('mixed_positional_influences');
    }
  }

  // Q01 Gating & Indicators
  const dimId = Q03_DIMENSION_TO_Q01_DIM_ID['AH-D01'];
  const minNearestDist =
    boundaries.records.length > 0
      ? Math.min(
          ...boundaries.records
            .filter((r) => r.boundaryKind !== 'gandanta_junction')
            .map((r) => r.nearestBoundaryDistanceDeg)
        )
      : null;

  const boundaryEvIds = ascLonEv ? [ascLonEv.evidenceId] : sourceEvidenceIds;
  const boundaryGate = evaluateSimpleQ03Gate({
    k01ToK07Bundle,
    dimensionId: dimId,
    indicatorKey: 'ascendant_boundary_margin_deg',
    entityRef: ASCENDANT_ENTITY_REF,
    evidenceIds: boundaryEvIds,
    rawNumericPresent: minNearestDist !== null,
    strictNonProvisional,
    usagePolicyTier,
  });

  const signBoundaryRec = boundaries.records.find((r) => r.boundaryKind === 'sign_boundary');
  const qirBoundary = {
    ...buildQuantitativeIndicatorRecord({
      indexId: Q03_AHI_IMD_ID,
      dimensionId: dimId,
      spec: makeCatalogFallbackSpec('ascendant_boundary_margin_deg', 'integrity'),
      entityRef: ASCENDANT_ENTITY_REF,
      gatingAudit: boundaryGate,
      rawValue: signBoundaryRec?.nearestBoundaryDistanceDeg ?? null,
      normalizationContext: {
        threshold: 15,
        minValue: 0,
        clampBounds: { min: 0, max: 1 },
        provenanceNote:
          uDeg !== null
            ? `Boundary safety margin ratio min(1, d/15) from sign cusp with envelope u=${uDeg}° (margin=${signBoundaryRec?.boundaryMarginDeg ?? 'N/A'}°); coordinate dependability only (AHL07), not Ascendant health.`
            : 'Boundary safety margin ratio min(1, d/15) from nearest D1 sign boundary (no uncertainty envelope u supplied); coordinate dependability only (AHL07), not Ascendant health.',
      },
      limitations:
        exactLongitudeDeg === null
          ? ['Ascendant D1 longitude missing; boundary margin preserved as missing (AHL19).']
          : uDeg === null
          ? [
              'No caller uncertainty envelope u supplied; margin d - u omitted cleanly.',
              'Boundary safety ratio reflects coordinate dependability (AHL07), not Ascendant health.',
            ]
          : ['Boundary safety ratio reflects coordinate dependability (AHL07), not Ascendant health.'],
    }),
    isDescriptiveOnly: true,
  };

  const primaryClass = classifications[0] ?? 'indeterminate_condition';
  const ordinalRankByClass: Record<Q03AscendantConditionClassification, number> = {
    stable_positional_condition: 5,
    method_dependent_condition: 4,
    mixed_positional_influences: 3,
    boundary_sensitive_condition: 2,
    applicable_junction_condition: 2,
    indeterminate_condition: 1,
  };
  const classGate = evaluateSimpleQ03Gate({
    k01ToK07Bundle,
    dimensionId: dimId,
    indicatorKey: 'ascendant_positional_condition_class',
    entityRef: ASCENDANT_ENTITY_REF,
    evidenceIds: sourceEvidenceIds,
    rawNumericPresent: exactLongitudeDeg !== null,
    strictNonProvisional,
    usagePolicyTier,
  });

  const qirClass = buildQuantitativeIndicatorRecord({
    indexId: Q03_AHI_IMD_ID,
    dimensionId: dimId,
    spec: makeCatalogFallbackSpec('ascendant_positional_condition_class', 'integrity'),
    entityRef: ASCENDANT_ENTITY_REF,
    gatingAudit: classGate,
    rawValue: primaryClass,
    normalizationContext: {
      ordinalRank: ordinalRankByClass[primaryClass],
      totalLevels: 5,
      categoryLabel: primaryClass,
      provenanceNote:
        'Non-cardinal ascendant positional classification keeping astronomical arc distinct from interpretive labels.',
    },
  });

  const indicators = [qirBoundary, qirClass];
  const trustCeiling: PropagatedTrustLevel =
    exactLongitudeDeg === null
      ? 'blocked'
      : ascLonEv?.verification.propagatedTrust ?? boundaryGate.trustCeiling;

  const q01DimensionRecord: QuantitativeDimensionRecord = aggregateQ01Dimension({
    indexId: Q03_AHI_IMD_ID,
    dimensionId: dimId,
    entityId: 'Ascendant',
    property: 'integrity',
    dimensionType: 'non_aggregatable',
    aggregationMethodId: 'A08',
    indicators,
  });

  const lagnaSpecialConditions: string[] = [];
  if (boundaries.isGandantaProximity || gandantaEv) {
    lagnaSpecialConditions.push('gandanta_junction_proximity');
  }
  if (boundaries.isSignBoundarySensitive) {
    lagnaSpecialConditions.push('rashi_sandhi_proximity');
  }
  if (boundaries.isNakshatraBoundarySensitive) {
    lagnaSpecialConditions.push('nakshatra_junction_proximity');
  }
  if (hasCuspSignMethodDifference) {
    lagnaSpecialConditions.push(`kp_cusp1_sign_differs(${kpCusp1Sign})`);
  }

  const fourAspectClassification: Q03AhD01FourAspectClassification = {
    degree_clarity:
      exactLongitudeDeg === null
        ? 'unavailable'
        : boundaries.overallBand === 'crossable_under_uncertainty'
        ? 'boundary_crossable'
        : boundaries.overallBand === 'proximate_boundary'
        ? 'proximate_cusp'
        : 'clear_interior',
    junction_sensitivity:
      exactLongitudeDeg === null
        ? 'unavailable'
        : boundaries.isGandantaProximity || Boolean(gandantaEv)
        ? 'gandanta_junction_zone'
        : boundaries.isSignBoundarySensitive || boundaries.isNakshatraBoundarySensitive
        ? 'sandhi_or_nakshatra_junction'
        : 'none_detected',
    lagna_special_conditions: lagnaSpecialConditions,
    epistemic_dependability: exactLongitudeDeg === null ? 'unavailable' : trustCeiling,
  };

  const limitations: string[] = [];
  if (exactLongitudeDeg === null) {
    limitations.push('D1 Ascendant longitude missing in vedic_lahiri frame (AHL19).');
  }
  if (uDeg === null) {
    limitations.push('No angular uncertainty envelope u provided; margin d - u is null.');
  }
  if (hasCuspSignMethodDifference) {
    limitations.push(
      `Methodological convention difference: Vedic Lahiri D1 Lagna is ${sign} while KP Placidus Cusp 1 falls in ${kpCusp1Sign}.`
    );
  }

  return {
    dimensionId: 'AH-D01',
    vectorSymbol: 'P',
    q01DimensionId: dimId,
    frame: 'vedic_lahiri',
    astronomicalCoordinates: {
      exactLongitudeDeg,
      sign,
      signRelativeDegree,
      nakshatra,
      pada,
      signLord,
      nakshatraLord,
      kpSubLord,
    },
    boundaryDistances: boundaries.records,
    classifications,
    ascendantNonPlanetGuards: {
      shadbalaAssigned: false,
      combustionAssigned: false,
      retrogressionAssigned: false,
      planetaryWarAssigned: false,
      fabricatedDignityScoreAssigned: false,
      artificialNaisargikaBalaAssigned: false,
    },
    q01DimensionRecord,
    q01IndicatorRecords: indicators,
    gatingAudit: boundaryGate,
    trustCeiling,
    sourceEvidenceIds,
    limitations,
    empiricalStatus: 'not_validated',
    stabilityBandOverall: boundaries.overallBand,
    angularUncertaintyEnvelopeDeg: uDeg,
    bhavaSandhiBoundary,
    fourAspectClassification,
    nonApplicableClassicalPlanetMetrics: {
      shadbala: 'not_applicable',
      combustion: 'not_applicable',
      retrogression: 'not_applicable',
      planetary_war: 'not_applicable',
      baladi_avastha: 'not_applicable',
      naisargika_bala: 'not_applicable',
      fabricated_planetary_dignity: 'not_applicable',
    },
    isGandantaProximity: boundaries.isGandantaProximity,
    isSignBoundarySensitive: boundaries.isSignBoundarySensitive,
    isNakshatraBoundarySensitive: boundaries.isNakshatraBoundarySensitive,
    isPadaBoundarySensitive: boundaries.isPadaBoundarySensitive,
  };
}

// ============================================================================
// 3. AH-D02: Lagnesh Condition Intelligence (L)
// ============================================================================

export interface Q03LagneshExtendedResult extends Q03LagneshConditionDimension {
  foundationalRoles: {
    isInKendra: boolean | null;
    isInTrikona: boolean | null;
    isInDusthana: boolean | null;
    isInFirstHouse: boolean | null;
    kendraTrikonaOwnerships: number[];
    dusthanaOwnerships: number[];
    functionalRoleSummary: string | null;
    foundationalDependencies: string[];
  };
  q02FiveDimensionsSummary: Record<
    Q02DimensionId,
    {
      dimensionId: Q02DimensionId;
      measurementState: Q01MeasurementState;
      trustCeiling: PropagatedTrustLevel;
      residualConstraintsCount: number;
    }
  > | null;
  q02ModificationsCount: number;
  q02ResidualConstraints: string[];
  q02ConflictIds: string[];
  q02Fingerprints: string[];
  ascendantAndLagneshKeptDistinct: true;
}

export interface EvaluateQ03AhD02Options {
  ahD01?: Q03AscendantPositionalExtendedResult | null;
  strictNonProvisional?: boolean;
  usagePolicyTier?: Q01UsagePolicyTier;
}

export function evaluateQ03AhD02LagneshCondition(
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle,
  q02Output: Q02FullDiagnosticOutput,
  options: EvaluateQ03AhD02Options = {}
): Q03LagneshExtendedResult {
  ensureQ03RegistryRegistered();
  const strictNonProvisional = options.strictNonProvisional ?? false;
  const usagePolicyTier = options.usagePolicyTier ?? 'analytical';
  const ahD01 = options.ahD01 ?? evaluateQ03AhD01PositionalIntegrity(k01ToK07Bundle, options);

  // Consume Q02 via official downstream interface (requiresScalarCompositePhi === false, AHL20)
  const q02View = resolveQ02DownstreamConsumerView(q02Output, 'Q03');
  if (q02View.canonicalCompositePhi !== null || q02View.requiresScalarCompositePhi !== false) {
    throw new Error('Q03 AH-D02 invariant violation: Q02 consumer view must keep canonicalCompositePhi null.');
  }

  const ascSign = ahD01.astronomicalCoordinates.sign;
  const ascIdx = signIndexFromName(ascSign);
  const lagneshPlanet: Q02ClassicalPlanet | null =
    ascIdx >= 0 ? (SIGN_LORDS[ascIdx] as Q02ClassicalPlanet) : null;

  const alternativeRulershipConventions: string[] = [];
  if (ascSign === 'Scorpio') {
    alternativeRulershipConventions.push(
      'Traditional co-lord Ketu noted as non-primary context; canonical BPHS whole-sign Lagnesh strictly Mars.'
    );
  } else if (ascSign === 'Aquarius') {
    alternativeRulershipConventions.push(
      'Traditional co-lord Rahu noted as non-primary context; canonical BPHS whole-sign Lagnesh strictly Saturn.'
    );
  }

  const lagneshProfile: Q02EighteenCollectionPlanetProfile | null = lagneshPlanet
    ? q02Output.expandedForensic.planetaryHealthProfiles[lagneshPlanet]
    : null;
  const lagneshFocused = lagneshPlanet
    ? q02View.focusedSummary.classicalPlanets[lagneshPlanet]
    : null;

  const dimId = Q03_DIMENSION_TO_Q01_DIM_ID['AH-D02'];
  const entityRef: EvidenceEntityRef = lagneshPlanet
    ? { type: 'planet', id: lagneshPlanet, name: lagneshPlanet }
    : ASCENDANT_ENTITY_REF;

  const shadbalaEval = lagneshProfile?.phD01IntrinsicCapacity.shadbala.bphs6_5Evaluation ?? null;
  const capacityUncappedRatio = shadbalaEval?.canonicalUncappedRatio ?? null;
  const bphsThresholdMet = shadbalaEval?.meetsThreshold ?? null;
  const surplusOrDeficitRupas = shadbalaEval?.differenceRupas ?? null;

  const wholeSignHouse = lagneshProfile?.phD02PositionalIntegrity.coordinateFrames.wholeSignD1.house ?? null;
  const bhavaChalitHouse = lagneshProfile?.phD02PositionalIntegrity.coordinateFrames.bhavaChalit.house ?? null;
  const lagneshSign = lagneshProfile?.phD02PositionalIntegrity.coordinateFrames.wholeSignD1.sign ?? null;
  const dignityLabel = lagneshProfile?.phD02PositionalIntegrity.d1Dignity.label ?? null;
  const dispositorRaw = lagneshProfile?.phD04DependencyIntegrity.directSignDispositor.subject ?? null;
  const dispositor = isClassicalPlanetName(dispositorRaw) ? dispositorRaw : null;

  // Determine governed houses from D1 Lagna (exact whole-sign lordship)
  const governedHouses: number[] = [];
  if (ascIdx >= 0 && lagneshPlanet) {
    for (let h = 1; h <= 12; h++) {
      const hSignIdx = (ascIdx + h - 1) % 12;
      if (SIGN_LORDS[hSignIdx] === lagneshPlanet) {
        governedHouses.push(h);
      }
    }
  }
  const otherGovernedHouses = governedHouses.filter((h) => h !== 1);
  const kendraTrikonaOwnerships = governedHouses.filter((h) => [1, 4, 5, 7, 9, 10].includes(h));
  const dusthanaOwnerships = governedHouses.filter((h) => [6, 8, 12].includes(h));

  // Source evidence IDs from Q02 Lagnesh profile (deduplicated)
  const lagneshEvIds = lagneshProfile
    ? Array.from(new Set(lagneshProfile.evidenceLineage.sourceEvidenceIds))
    : [];

  const ratioEvIds = lagneshProfile
    ? lagneshProfile.phD01IntrinsicCapacity.indicatorRecords
        .filter((i) => i.indicatorKey.includes('shadbala'))
        .flatMap((i) => i.sourceEvidenceIds)
    : [];
  const effectiveRatioEvIds =
    ratioEvIds.length > 0 ? Array.from(new Set(ratioEvIds)) : lagneshEvIds;

  // Gating & Indicator for Lagnesh Shadbala Ratio (never fabricated from BAV/Vimshopaka — AHL05)
  const ratioGate = evaluateSimpleQ03Gate({
    k01ToK07Bundle,
    dimensionId: dimId,
    indicatorKey: 'lagnesh_shadbala_requirement_ratio',
    entityRef,
    evidenceIds: effectiveRatioEvIds,
    rawNumericPresent: capacityUncappedRatio !== null,
    strictNonProvisional,
    usagePolicyTier,
    independenceGroupKey: 'IG_BHAVABALA_LAGNESH_OVERLAP',
  });

  const qirRatio = buildQuantitativeIndicatorRecord({
    indexId: Q03_AHI_IMD_ID,
    dimensionId: dimId,
    spec: makeCatalogFallbackSpec('lagnesh_shadbala_requirement_ratio', 'capacity'),
    entityRef,
    gatingAudit: ratioGate,
    rawValue: capacityUncappedRatio,
    normalizationContext: {
      threshold: 1.0,
      provenanceNote:
        capacityUncappedRatio !== null
          ? `Consumed from Q02 PH-D01 canonical/provider Shadbala uncapped ratio (total/required); IG_BHAVABALA_LAGNESH_OVERLAP tracked.`
          : 'Lagnesh Shadbala unavailable; missing preserved as null without BAV/Vimshopaka substitution (AHL05).',
    },
    limitations:
      capacityUncappedRatio === null
        ? ['Lagnesh Shadbala missing; preserved strictly as null (AHL05, AHL19).']
        : [],
  });

  // Reference indicator linking non-scalar Q02 5D vector
  const q02LinkGate = evaluateSimpleQ03Gate({
    k01ToK07Bundle,
    dimensionId: dimId,
    indicatorKey: 'lagnesh_q02_vector_profile_link',
    entityRef,
    evidenceIds: lagneshEvIds,
    rawNumericPresent: lagneshProfile !== null,
    strictNonProvisional,
    usagePolicyTier,
    independenceGroupKey: 'IG_BHAVABALA_LAGNESH_OVERLAP',
  });

  const qirLink = buildQuantitativeIndicatorRecord({
    indexId: Q03_AHI_IMD_ID,
    dimensionId: dimId,
    spec: makeCatalogFallbackSpec('lagnesh_q02_vector_profile_link', 'capacity'),
    entityRef,
    gatingAudit: q02LinkGate,
    rawValue: lagneshProfile !== null ? true : 'indeterminate',
    normalizationContext: {
      provenanceNote:
        'References Q02 5D Planetary Health Vector (PH-D01..PH-D05) with canonicalCompositePhi=null (AHL20).',
    },
  });

  const indicators = [qirRatio, qirLink];

  const verificationStatus: PropagatedTrustLevel | 'unavailable' = !lagneshProfile
    ? 'unavailable'
    : strictNonProvisional
    ? lagneshProfile.dependabilityDualView.strict.overallDependabilityCeiling
    : lagneshProfile.dependabilityDualView.comprehensive.overallDependabilityCeiling;

  const trustCeiling: PropagatedTrustLevel =
    verificationStatus === 'unavailable' ? 'blocked' : verificationStatus;

  const dimensionRefs: Record<Q02DimensionId, string | null> = lagneshProfile
    ? {
        'PH-D01': lagneshProfile.phD01IntrinsicCapacity.dimensionRecord.dimensionRecordId,
        'PH-D02': lagneshProfile.phD02PositionalIntegrity.dimensionRecord.dimensionRecordId,
        'PH-D03': lagneshProfile.phD03OperatingCondition.dimensionRecord.dimensionRecordId,
        'PH-D04': lagneshProfile.phD04DependencyIntegrity.dimensionRecord.dimensionRecordId,
        'PH-D05': lagneshProfile.phD05DivisionalCondition.dimensionRecord.dimensionRecordId,
      }
    : {
        'PH-D01': null,
        'PH-D02': null,
        'PH-D03': null,
        'PH-D04': null,
        'PH-D05': null,
      };

  const q02FiveDimensionsSummary = lagneshProfile
    ? {
        'PH-D01': {
          dimensionId: 'PH-D01' as const,
          measurementState: lagneshProfile.phD01IntrinsicCapacity.dimensionRecord.measurementState,
          trustCeiling: lagneshProfile.phD01IntrinsicCapacity.dimensionRecord.trustCeiling,
          residualConstraintsCount:
            lagneshProfile.modificationStates['PH-D01'].residualState.residualConstraints.length,
        },
        'PH-D02': {
          dimensionId: 'PH-D02' as const,
          measurementState: lagneshProfile.phD02PositionalIntegrity.dimensionRecord.measurementState,
          trustCeiling: lagneshProfile.phD02PositionalIntegrity.dimensionRecord.trustCeiling,
          residualConstraintsCount:
            lagneshProfile.modificationStates['PH-D02'].residualState.residualConstraints.length,
        },
        'PH-D03': {
          dimensionId: 'PH-D03' as const,
          measurementState: lagneshProfile.phD03OperatingCondition.dimensionRecord.measurementState,
          trustCeiling: lagneshProfile.phD03OperatingCondition.dimensionRecord.trustCeiling,
          residualConstraintsCount:
            lagneshProfile.modificationStates['PH-D03'].residualState.residualConstraints.length,
        },
        'PH-D04': {
          dimensionId: 'PH-D04' as const,
          measurementState: lagneshProfile.phD04DependencyIntegrity.dimensionRecord.measurementState,
          trustCeiling: lagneshProfile.phD04DependencyIntegrity.dimensionRecord.trustCeiling,
          residualConstraintsCount:
            lagneshProfile.modificationStates['PH-D04'].residualState.residualConstraints.length,
        },
        'PH-D05': {
          dimensionId: 'PH-D05' as const,
          measurementState: lagneshProfile.phD05DivisionalCondition.dimensionRecord.measurementState,
          trustCeiling: lagneshProfile.phD05DivisionalCondition.dimensionRecord.trustCeiling,
          residualConstraintsCount:
            lagneshProfile.modificationStates['PH-D05'].residualState.residualConstraints.length,
        },
      }
    : null;

  const q02ResidualConstraints = lagneshProfile
    ? Array.from(
        new Set(
          Q02_DIMENSION_IDS.flatMap(
            (d) => lagneshProfile.modificationStates[d].residualState.residualConstraints
          )
        )
      )
    : [];

  const q02ModificationsCount = lagneshProfile
    ? Q02_DIMENSION_IDS.reduce(
        (acc, d) => acc + lagneshProfile.modificationStates[d].appliedModifiers.length,
        0
      )
    : 0;

  const q02ConflictIds = lagneshProfile
    ? [...lagneshProfile.evidenceLineage.sourceEvidenceIds.slice(0, 0), ...(lagneshFocused?.evidenceRetrievalRefs.cirIds ?? [])]
    : [];

  const q02Fingerprints = lagneshProfile ? [...lagneshProfile.fingerprints.classificationIds] : [];

  // Classify Lagnesh condition relative to Ascendant without scalar PHI (AHL02, AHL20)
  const lagneshHasStrengthSignal =
    bphsThresholdMet === true ||
    q02Fingerprints.includes('reinforced_intrinsic_condition') ||
    ['Exalted', 'Moolatrikona', 'Own', 'Own Sign', 'Swakshetra'].includes(dignityLabel ?? '');
  const lagneshHasConstraintSignal =
    bphsThresholdMet === false ||
    q02ResidualConstraints.length > 0 ||
    (lagneshFocused?.materialConstraints.flags.length ?? 0) > 0 ||
    ['Debilitated', 'Neecha', 'Enemy', 'Shatru', 'Adhi Shatru', 'Bitter Enemy'].includes(
      dignityLabel ?? ''
    );
  const ascIsConstrained =
    ahD01.classifications.includes('boundary_sensitive_condition') ||
    ahD01.classifications.includes('applicable_junction_condition');
  const ascIsIndeterminate = ahD01.classifications.includes('indeterminate_condition');

  const lagneshConditionClassifications: Q03LagneshConditionRelationClass[] = [];
  if (!lagneshProfile || ascIsIndeterminate) {
    lagneshConditionClassifications.push('indeterminate_lagnesh_condition');
  } else if (lagneshHasStrengthSignal && lagneshHasConstraintSignal) {
    lagneshConditionClassifications.push('mixed_lagnesh_condition');
  } else if (lagneshHasStrengthSignal && !ascIsConstrained) {
    lagneshConditionClassifications.push('strong_lagnesh_with_independently_supported_ascendant');
  } else if (lagneshHasStrengthSignal && ascIsConstrained) {
    lagneshConditionClassifications.push('strong_lagnesh_with_constrained_ascendant');
  } else if (lagneshHasConstraintSignal && !ascIsConstrained) {
    lagneshConditionClassifications.push('constrained_lagnesh_with_independently_supported_ascendant');
  } else if (lagneshHasConstraintSignal && ascIsConstrained) {
    lagneshConditionClassifications.push('constrained_lagnesh_with_compounded_foundational_constraints');
  } else {
    lagneshConditionClassifications.push('mixed_lagnesh_condition');
  }

  // K03 Functional orientation for Lagnesh
  const functionalRule = isVedicSignName(ascSign) ? getR04LagnaFunctionalRule(ascSign) : null;
  let functionalRoleSummary: string | null = null;
  if (functionalRule?.lagnaFunctionalSpec && lagneshPlanet) {
    const spec = functionalRule.lagnaFunctionalSpec;
    if (spec.functionalBenefics.includes(lagneshPlanet)) {
      functionalRoleSummary = `functional_benefic (Lagnesh for ${ascSign})`;
    } else if (spec.functionalMalefics.includes(lagneshPlanet)) {
      functionalRoleSummary = `functional_malefic_or_mixed (Lagnesh for ${ascSign})`;
    } else {
      functionalRoleSummary = `lagna_lord (${ascSign})`;
    }
  }

  const foundationalDependencies: string[] = [];
  if (dispositor) {
    foundationalDependencies.push(`sign_dispositor:${dispositor}`);
  }
  if (lagneshProfile?.phD04DependencyIntegrity.nakshatraDispositor.subject) {
    foundationalDependencies.push(
      `nakshatra_lord:${lagneshProfile.phD04DependencyIntegrity.nakshatraDispositor.subject}`
    );
  }

  const q01DimensionRecord = aggregateQ01Dimension({
    indexId: Q03_AHI_IMD_ID,
    dimensionId: dimId,
    entityId: lagneshPlanet ?? 'Ascendant',
    property: 'capacity',
    dimensionType: 'non_aggregatable',
    aggregationMethodId: 'A08',
    indicators,
  });

  const limitations: string[] = [];
  if (!lagneshPlanet) {
    limitations.push('Unable to determine D1 whole-sign Lagnesh because Ascendant sign is unavailable.');
  }
  if (capacityUncappedRatio === null && lagneshPlanet) {
    limitations.push(
      `${lagneshPlanet} Shadbala requirement ratio unavailable; missing preserved without BAV/Vimshopaka substitution (AHL05).`
    );
  }
  if (q02ResidualConstraints.length > 0) {
    limitations.push(
      `Lagnesh retains ${q02ResidualConstraints.length} Q02 residual constraint(s) preserved visibly (AHL16).`
    );
  }

  return {
    dimensionId: 'AH-D02',
    vectorSymbol: 'L',
    q01DimensionId: dimId,
    ascendantSign: ascSign ?? null,
    lagneshPlanet,
    governanceRuleConvention: 'bphs_canonical_whole_sign_lordship',
    chartFrame: 'vedic_lahiri',
    alternativeRulershipConventions,
    q02LagneshProfileRef: {
      planet: lagneshPlanet,
      q02IndexId: q02Output.phiIndexId,
      canonicalCompositePhi: null,
      dimensionRefs,
      capacityUncappedRatio,
      bphsThresholdMet,
      surplusOrDeficitRupas,
      verificationStatus,
      missingShadbalaNotSubstituted: true,
    },
    structuralContext: {
      wholeSignHouse,
      bhavaChalitHouse,
      sign: lagneshSign,
      dignityLabel,
      dispositor,
      otherGovernedHouses,
      additionalGovernanceAsAuthorityContextOnly: true,
    },
    lagneshConditionClassifications,
    q01DimensionRecord,
    q01IndicatorRecords: indicators,
    gatingAudit: ratioGate,
    trustCeiling,
    sourceEvidenceIds: lagneshEvIds,
    limitations,
    empiricalStatus: 'not_validated',
    foundationalRoles: {
      isInKendra: wholeSignHouse !== null ? [1, 4, 7, 10].includes(wholeSignHouse) : null,
      isInTrikona: wholeSignHouse !== null ? [1, 5, 9].includes(wholeSignHouse) : null,
      isInDusthana: wholeSignHouse !== null ? [6, 8, 12].includes(wholeSignHouse) : null,
      isInFirstHouse: wholeSignHouse !== null ? wholeSignHouse === 1 : null,
      kendraTrikonaOwnerships,
      dusthanaOwnerships,
      functionalRoleSummary,
      foundationalDependencies,
    },
    q02FiveDimensionsSummary,
    q02ModificationsCount,
    q02ResidualConstraints,
    q02ConflictIds,
    q02Fingerprints,
    ascendantAndLagneshKeptDistinct: true,
  };
}

// ============================================================================
// 4. AH-D03: First-House Structural Condition & Bhavabala (H)
// ============================================================================

export interface Q03SripatiVsAstroWayBhavabalaComparison {
  available: boolean;
  canonicalHouseSystem: string | null;
  canonicalSripatiLord: string | null;
  canonicalSripatiTotalVirupas: number | null;
  canonicalSripatiBhavadhipatiVirupas: number | null;
  astroWayOrPlacidusLord: string | null;
  astroWayOrPlacidusTotalVirupas: number | null;
  astroWayOrPlacidusBhavadhipatiVirupas: number | null;
  bhavadhipatiDeltaVirupas: number | null;
  totalDeltaVirupas: number | null;
  methodologicalSwingDetected: boolean;
  issueRefs: string[];
  note: string;
}

export interface Q03FirstHouseExtendedResult extends Q03FirstHouseStructuralDimension {
  sripatiVsAstroWayComparison: Q03SripatiVsAstroWayBhavabalaComparison;
  occupantsCountSummary: {
    wholeSignCount: number;
    bhavaChalitCount: number;
    kpPlacidusCount: number;
  };
  k06House1FacetsSummary: Record<string, string> | null;
}

export interface EvaluateQ03AhD03Options {
  ahD01?: Q03AscendantPositionalExtendedResult | null;
  ahD02?: Q03LagneshExtendedResult | null;
  canonicalBhavabala?: CanonicalBhavabalaCompilationResult | null;
  strictNonProvisional?: boolean;
  usagePolicyTier?: Q01UsagePolicyTier;
}

export const NATURAL_BENEFICS = new Set<PlanetaryStateSubjectName>(['Jupiter', 'Venus', 'Moon', 'Mercury']);

export function resolveFunctionalRoleForLagna(
  planet: PlanetaryStateSubjectName,
  lagnaSign: string | null
): { functionalRole: string; governedHouses: number[] } {
  if (!isVedicSignName(lagnaSign)) {
    return { functionalRole: 'unspecified_lagna', governedHouses: [] };
  }
  const spec = getR04LagnaFunctionalRule(lagnaSign).lagnaFunctionalSpec;
  if (!spec) {
    return { functionalRole: 'unspecified_lagna', governedHouses: [] };
  }
  const governedHouses: number[] = [];
  for (const [hStr, lord] of Object.entries(spec.houseLordships)) {
    if (lord === planet) governedHouses.push(Number(hStr));
  }
  if (planet === 'Rahu' || planet === 'Ketu') {
    return { functionalRole: 'contingent_nodal_agent', governedHouses: [] };
  }
  if (spec.yogakarakas.includes(planet as Q02ClassicalPlanet)) {
    return { functionalRole: 'yogakaraka', governedHouses };
  }
  if (spec.functionalBenefics.includes(planet as Q02ClassicalPlanet)) {
    return { functionalRole: 'functional_benefic', governedHouses };
  }
  if (spec.functionalMalefics.includes(planet as Q02ClassicalPlanet)) {
    return { functionalRole: 'functional_malefic', governedHouses };
  }
  return { functionalRole: 'neutral_or_mixed', governedHouses };
}

export function evaluateQ03AhD03FirstHouseStructural(
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle,
  q02Output: Q02FullDiagnosticOutput,
  options: EvaluateQ03AhD03Options = {}
): Q03FirstHouseExtendedResult {
  ensureQ03RegistryRegistered();
  const strictNonProvisional = options.strictNonProvisional ?? false;
  const usagePolicyTier = options.usagePolicyTier ?? 'analytical';
  const ahD01 = options.ahD01 ?? evaluateQ03AhD01PositionalIntegrity(k01ToK07Bundle, options);
  const ahD02 = options.ahD02 ?? evaluateQ03AhD02LagneshCondition(k01ToK07Bundle, q02Output, { ...options, ahD01 });

  const repo = k01ToK07Bundle.k01Repository;
  const natalEv = repo.natalEvidence;
  const ascSign = ahD01.astronomicalCoordinates.sign;
  const lagnesh = ahD02.lagneshPlanet;
  const dimId = Q03_DIMENSION_TO_Q01_DIM_ID['AH-D03'];

  // 1. Reuse K06 S08 House 1 Structural Record
  const h1Record: HouseStructuralRecord | undefined =
    k01ToK07Bundle.k06Structural.natalStructuralSignature.houseArchitecture.houseRecords.find(
      (h) => h.houseNumber === 1
    );

  // 2. Frame Separation (Whole Sign vs Bhava Chalit vs Sripati vs KP Placidus) — AHL06
  const wholeSignOccupants = natalEv
    .filter(
      (e) =>
        e.frame === 'vedic_lahiri' &&
        e.observation.code === 'VEDIC_D1_SIGN_HOUSE_PLACEMENT' &&
        getNumMetric(e, 'house') === 1 &&
        e.subject.type === 'planet'
    )
    .map((e) => e.subject.id as PlanetaryStateSubjectName);

  const bhavaChalitOccupants = natalEv
    .filter(
      (e) =>
        e.frame === 'bhava_chalit' &&
        e.observation.code === 'BHAVA_CHALIT_HOUSE_PLACEMENT' &&
        getNumMetric(e, 'chalit_house') === 1 &&
        e.subject.type === 'planet'
    )
    .map((e) => e.subject.id as PlanetaryStateSubjectName);

  const kpPlacidusOccupants = natalEv
    .filter(
      (e) =>
        e.frame === 'kp_placidus' &&
        e.observation.code === 'KP_PLACIDUS_HOUSE_PLACEMENT' &&
        getNumMetric(e, 'kp_house') === 1 &&
        e.subject.type === 'planet'
    )
    .map((e) => e.subject.id as PlanetaryStateSubjectName);

  const sripatiH1Ev = pickBestEvidence(
    natalEv.filter(
      (e) =>
        e.frame === 'bhava_chalit' &&
        e.observation.code === 'SRIPATI_BHAVA_MADHYA_SANDHI' &&
        getNumMetric(e, 'house') === 1
    )
  );
  const kpCusp1Ev = pickBestEvidence(
    natalEv.filter(
      (e) =>
        e.frame === 'kp_placidus' &&
        e.observation.code === 'KP_PLACIDUS_CUSP_LONGITUDE' &&
        getNumMetric(e, 'house') === 1
    )
  );
  const kpCusp2Ev = pickBestEvidence(
    natalEv.filter(
      (e) =>
        e.frame === 'kp_placidus' &&
        e.observation.code === 'KP_PLACIDUS_CUSP_LONGITUDE' &&
        getNumMetric(e, 'house') === 2
    )
  );

  const frameSeparation: Q03FirstHouseStructuralDimension['frameSeparation'] = {
    wholeSignLord: lagnesh,
    wholeSignOccupants: Array.from(new Set(wholeSignOccupants)),
    bhavaChalitOccupants: Array.from(new Set(bhavaChalitOccupants)),
    sripatiHouse1Range: {
      startDeg: getNumMetric(sripatiH1Ev, 'bhava_sandhi_start_deg'),
      madhyaDeg: getNumMetric(sripatiH1Ev, 'bhava_madhya_deg'),
      endDeg: getNumMetric(sripatiH1Ev, 'bhava_sandhi_end_deg'),
    },
    kpPlacidusHouse1Range: {
      cusp1Deg: getNumMetric(kpCusp1Ev, 'longitude_deg'),
      cusp2Deg: getNumMetric(kpCusp2Ev, 'longitude_deg'),
    },
    kpPlacidusOccupants: Array.from(new Set(kpPlacidusOccupants)),
  };

  // 3. Bhavabala (Canonical Sripati vs Provider AstroWay + Issue #1 / #6 + Relative Rank)
  const canonH1Ev = pickBestEvidence(
    natalEv.filter(
      (e) =>
        e.frame === 'vedic_lahiri' &&
        e.observation.code === 'CANONICAL_BHAVABALA_STRENGTH' &&
        (e.subject.id === 'H1' || getNumMetric(e, 'house') === 1)
    )
  );
  const provH1Ev = pickBestEvidence(
    natalEv.filter(
      (e) =>
        e.frame === 'vedic_lahiri' &&
        e.observation.code === 'BHAVABALA_HOUSE_STRENGTH' &&
        (e.subject.id === 'H1' || getNumMetric(e, 'house') === 1)
    )
  );

  const bbComp = options.canonicalBhavabala ?? null;
  const bbCanonH1FromArg = bbComp?.canonical.byHouse[1] ?? null;

  const canonTotalVirupas =
    getNumMetric(canonH1Ev, 'total_virupas') ?? bbCanonH1FromArg?.totalVirupas ?? null;
  const canonBabVirupas =
    getNumMetric(canonH1Ev, 'bhavadhipati_bala') ??
    bbCanonH1FromArg?.components.bhavadhipatiVirupas ??
    null;
  const canonBdbVirupas =
    getNumMetric(canonH1Ev, 'bhava_dig_bala') ??
    bbCanonH1FromArg?.components.bhavaDigVirupas ??
    null;
  const canonBdrbVirupas =
    getNumMetric(canonH1Ev, 'bhava_drishti_bala') ??
    bbCanonH1FromArg?.components.bhavaDrishtiVirupas ??
    null;

  const provTotalVirupas = getNumMetric(provH1Ev, 'total_virupas');
  const provBabVirupas = getNumMetric(provH1Ev, 'bhavadhipati_bala');
  const provBdbVirupas = getNumMetric(provH1Ev, 'bhava_dig_bala');
  const provBdrbVirupas = getNumMetric(provH1Ev, 'bhava_drishti_bala');

  const hasCanonBb =
    canonTotalVirupas !== null ||
    canonBabVirupas !== null ||
    canonBdbVirupas !== null ||
    canonBdrbVirupas !== null;
  const hasProvBb =
    provTotalVirupas !== null ||
    provBabVirupas !== null ||
    provBdbVirupas !== null ||
    provBdrbVirupas !== null;

  const primaryBbSource: Q03FirstHouseBhavabalaContract['source'] = hasCanonBb
    ? 'canonical_strength_engine'
    : hasProvBb
    ? 'provider_observation'
    : 'unavailable';

  const totalVirupas = hasCanonBb ? canonTotalVirupas : provTotalVirupas;
  const bhavadhipatiBalaVirupas = hasCanonBb ? canonBabVirupas : provBabVirupas;
  const bhavaDigBalaVirupas = hasCanonBb ? canonBdbVirupas : provBdbVirupas;
  const bhavaDrishtiBalaVirupas = hasCanonBb ? canonBdrbVirupas : provBdrbVirupas;

  const missingComponentsRaw = getStrMetric(canonH1Ev, 'missing_or_blocked_components');
  const missingComponents =
    missingComponentsRaw && missingComponentsRaw !== 'none'
      ? missingComponentsRaw.split(',').map((s) => s.trim()).filter(Boolean)
      : bbCanonH1FromArg?.missingOrBlockedComponents ?? [];
  if (primaryBbSource === 'unavailable') {
    missingComponents.push('bhavadhipati_bala', 'bhava_dig_bala', 'bhava_drishti_bala');
  }

  // Relative rank among 12 houses from canonical (or provider) Bhavabala
  let relativeHouseCapacityRankAmong12Houses: number | null = null;
  const houseTotals: Array<{ house: number; virupas: number }> = [];
  if (hasCanonBb) {
    for (let h = 1; h <= 12; h++) {
      const ev = pickBestEvidence(
        natalEv.filter(
          (e) =>
            e.observation.code === 'CANONICAL_BHAVABALA_STRENGTH' &&
            (e.subject.id === `H${h}` || getNumMetric(e, 'house') === h)
        )
      );
      const tv =
        getNumMetric(ev, 'total_virupas') ??
        bbComp?.canonical.byHouse[h as 1]?.totalVirupas ??
        null;
      if (tv !== null) houseTotals.push({ house: h, virupas: tv });
    }
  } else if (hasProvBb) {
    for (let h = 1; h <= 12; h++) {
      const ev = pickBestEvidence(
        natalEv.filter(
          (e) =>
            e.observation.code === 'BHAVABALA_HOUSE_STRENGTH' &&
            (e.subject.id === `H${h}` || getNumMetric(e, 'house') === h)
        )
      );
      const tv = getNumMetric(ev, 'total_virupas');
      if (tv !== null) houseTotals.push({ house: h, virupas: tv });
    }
  }
  if (houseTotals.length === 12 && totalVirupas !== null) {
    houseTotals.sort((a, b) => b.virupas - a.virupas || a.house - b.house);
    const idx = houseTotals.findIndex((x) => x.house === 1);
    relativeHouseCapacityRankAmong12Houses = idx >= 0 ? idx + 1 : null;
  }

  // Sripati vs AstroWay Placidus comparison
  const swingArg = bbComp?.sripatiVsAstroWayHouse1Swing ?? null;
  const awPlacidusFromArg = bbComp?.astroWayPlacidusMidpointComparison?.byHouse[1] ?? null;
  const awTotal = awPlacidusFromArg?.totalVirupas ?? provTotalVirupas;
  const awBab =
    swingArg?.astroWayBhavadhipatiVirupas ??
    awPlacidusFromArg?.components.bhavadhipatiVirupas ??
    provBabVirupas;
  const awLord =
    swingArg?.astroWayBhavadhipatiLord ??
    awPlacidusFromArg?.houseLord ??
    (provH1Ev ? getStrMetric(provH1Ev, 'house_lord') : null);
  const canonLord =
    swingArg?.sripatiBhavadhipatiLord ??
    getStrMetric(canonH1Ev, 'house_lord') ??
    bbCanonH1FromArg?.houseLord ??
    lagnesh;

  const babDelta =
    swingArg?.bhavadhipatiSwingVirupas ??
    (canonBabVirupas !== null && awBab !== null
      ? round6(Math.abs(canonBabVirupas - awBab))
      : null);
  const totDelta =
    swingArg?.totalSwingVirupas ??
    (canonTotalVirupas !== null && awTotal !== null
      ? round6(Math.abs(canonTotalVirupas - awTotal))
      : null);

  const providerDisagreementDetected = Boolean(
    (canonLord && awLord && canonLord !== awLord) ||
      (babDelta !== null && babDelta > 1.0) ||
      (totDelta !== null && totDelta > 1.0)
  );

  const bbIssueRefs: string[] = [];
  if (hasCanonBb || hasProvBb) {
    bbIssueRefs.push('ISSUE_01_SHADBALA_UPSTREAM_DEPENDENCY_IN_BAB');
    if (providerDisagreementDetected || awPlacidusFromArg || provH1Ev) {
      bbIssueRefs.push('ISSUE_06_SRIPATI_VS_ASTROWAY_PLACIDUS_CUSP_SWING');
    }
  }

  const sripatiVsAstroWayComparison: Q03SripatiVsAstroWayBhavabalaComparison = {
    available: Boolean(swingArg || (hasCanonBb && hasProvBb)),
    canonicalHouseSystem:
      getStrMetric(canonH1Ev, 'house_system') ?? bbComp?.canonicalHouseSystem ?? null,
    canonicalSripatiLord: canonLord,
    canonicalSripatiTotalVirupas: canonTotalVirupas,
    canonicalSripatiBhavadhipatiVirupas: canonBabVirupas,
    astroWayOrPlacidusLord: awLord,
    astroWayOrPlacidusTotalVirupas: awTotal,
    astroWayOrPlacidusBhavadhipatiVirupas: awBab,
    bhavadhipatiDeltaVirupas: babDelta,
    totalDeltaVirupas: totDelta,
    methodologicalSwingDetected: providerDisagreementDetected,
    issueRefs: bbIssueRefs,
    note:
      swingArg?.note ??
      (providerDisagreementDetected
        ? `Methodological convention swing between Sripati Madhya (${canonLord ?? 'N/A'}) and Placidus midpoint/provider (${awLord ?? 'N/A'}): BAB delta=${babDelta ?? 'N/A'}V, Total delta=${totDelta ?? 'N/A'}V.`
        : 'No Sripati vs AstroWay Placidus midpoint disagreement recorded or Bhavabala unavailable.'),
  };

  const bbEvIds = Array.from(
    new Set(
      [canonH1Ev, provH1Ev]
        .filter((e): e is CanonicalEvidenceObject => Boolean(e))
        .map((e) => e.evidenceId)
    )
  );
  const componentVerification: PropagatedTrustLevel | 'unavailable' =
    primaryBbSource === 'unavailable'
      ? 'unavailable'
      : hasCanonBb && canonH1Ev
      ? canonH1Ev.verification.propagatedTrust
      : hasCanonBb && bbCanonH1FromArg
      ? bbCanonH1FromArg.applicabilityStatus === 'COMPLETE'
        ? 'usable'
        : 'provisional'
      : provH1Ev
      ? provH1Ev.verification.propagatedTrust
      : 'provisional';

  const bhavabala: Q03FirstHouseBhavabalaContract = {
    available: primaryBbSource !== 'unavailable' && totalVirupas !== null,
    totalVirupas,
    bhavadhipatiBalaVirupas,
    bhavaDigBalaVirupas,
    bhavaDrishtiBalaVirupas,
    source: primaryBbSource,
    calculationConvention:
      getStrMetric(canonH1Ev, 'convention_id') ??
      getStrMetric(canonH1Ev, 'house_system') ??
      (hasProvBb ? 'provider_bhavabala' : null),
    componentVerification,
    providerDisagreementDetected,
    missingComponents: Array.from(new Set(missingComponents)),
    issueRegisterRefs: bbIssueRefs,
    relativeHouseCapacityRankAmong12Houses,
    isRelativeCapacityNotAbsoluteHealth: true,
    arbitraryThresholdOr0To100Blocked: true,
    lagneshOverlapGroupId: 'IG_BHAVABALA_LAGNESH_OVERLAP',
    lagneshOverlapDeduplicated: true,
    sourceEvidenceIds: bbEvIds,
  };

  // 4. First-House Occupants (Whole Sign, Bhava Chalit, KP Placidus union without collapsing frames)
  const allH1Planets = Array.from(
    new Set<PlanetaryStateSubjectName>([
      ...frameSeparation.wholeSignOccupants,
      ...frameSeparation.bhavaChalitOccupants,
      ...frameSeparation.kpPlacidusOccupants,
    ])
  ).sort((a, b) => a.localeCompare(b));

  const lagneshMaitriByPlanet = new Map<string, string>();
  if (lagnesh) {
    for (const ev of natalEv) {
      if (ev.observation.code === 'PANCHADHA_MAITRI') {
        const pA = ev.subject.id;
        const pB = ev.relatedEntities.find((r) => r.type === 'planet')?.id;
        const rel = getStrMetric(ev, 'compound_relation');
        if (pA === lagnesh && pB && rel) lagneshMaitriByPlanet.set(pB, rel);
        if (pB === lagnesh && pA && rel) lagneshMaitriByPlanet.set(pA, rel);
      }
    }
  }

  const occupants: Q03FirstHouseOccupantRecord[] = allH1Planets.map((planet) => {
    const lonEv = pickBestEvidence(
      natalEv.filter(
        (e) =>
          e.frame === 'vedic_lahiri' &&
          e.observation.code === 'VEDIC_D1_PLANET_LONGITUDE' &&
          e.subject.id === planet
      )
    );
    const posEv = pickBestEvidence(
      natalEv.filter(
        (e) =>
          e.frame === 'vedic_lahiri' &&
          e.observation.code === 'VEDIC_D1_SIGN_HOUSE_PLACEMENT' &&
          e.subject.id === planet
      )
    );
    const { functionalRole, governedHouses } = resolveFunctionalRoleForLagna(planet, ascSign);
    const isNaturalBenefic = NATURAL_BENEFICS.has(planet);
    const planetProfile = isClassicalPlanetName(planet)
      ? q02Output.expandedForensic.planetaryHealthProfiles[planet]
      : null;

    const supportingMechanisms: string[] = [];
    const constrainingMechanisms: string[] = [];
    if (isNaturalBenefic) supportingMechanisms.push('natural_benefic_signification');
    if (functionalRole === 'yogakaraka' || functionalRole === 'functional_benefic') {
      supportingMechanisms.push(`${functionalRole}_for_${ascSign ?? 'lagna'}`);
    } else if (functionalRole === 'functional_malefic') {
      constrainingMechanisms.push(`functional_malefic_for_${ascSign ?? 'lagna'}`);
    }
    if (planetProfile) {
      for (const ch of planetProfile.competingInfluences.supportingChannels.slice(0, 3)) {
        supportingMechanisms.push(`q02:${ch.sourceMechanism}`);
      }
      for (const ch of planetProfile.competingInfluences.constrainingChannels.slice(0, 3)) {
        constrainingMechanisms.push(`q02:${ch.sourceMechanism}`);
      }
    }

    const pmlRefs = k01ToK07Bundle.k05Interaction.pml.entries
      .filter((m) => m.targetEntity.id === planet)
      .map((m) => m.modificationId);

    return {
      planet,
      exactLongitudeDeg: getNumMetric(lonEv, 'longitude_deg'),
      sign: getStrMetric(lonEv, 'sign') ?? getStrMetric(posEv, 'sign'),
      wholeSignOccupied: frameSeparation.wholeSignOccupants.includes(planet),
      bhavaChalitOccupied: frameSeparation.bhavaChalitOccupants.includes(planet),
      kpPlacidusOccupied: frameSeparation.kpPlacidusOccupants.includes(planet),
      functionalRole: `${functionalRole}${governedHouses.length > 0 ? ` (lords H${governedHouses.join(',H')})` : ''}`,
      relationshipToLagnesh:
        planet === lagnesh
          ? 'self_lagnesh'
          : lagneshMaitriByPlanet.get(planet) ?? 'unspecified',
      supportingMechanisms: Array.from(new Set(supportingMechanisms)),
      constrainingMechanisms: Array.from(new Set(constrainingMechanisms)),
      modificationHistoryRefs: pmlRefs,
      phiNotAutoPositiveAhi: true,
      sourceEvidenceIds: [lonEv?.evidenceId, posEv?.evidenceId].filter(
        (id): id is string => Boolean(id)
      ),
    };
  });

  // 5. Incoming Parashari Aspects onto H1 / Ascendant (AHL08 — qualified without polarity auto-bonus)
  const nig = k01ToK07Bundle.k04Relational.nig;
  const d1Edges = (nig.edgeIdsByFrame['vedic_lahiri'] ?? [])
    .map((id) => nig.edgesById[id])
    .filter((e): e is NonNullable<typeof e> => Boolean(e));

  const h1AspectEdges = d1Edges.filter(
    (e) =>
      (e.relationshipType === 'parashari_house_drishti' ||
        e.relationshipType === 'parashari_graha_drishti') &&
      (e.targetEntityId === 'house:vedic_lahiri:H1' ||
        e.targetEntityId === 'ascendant:Ascendant')
  );

  const aspects: Q03FirstHouseAspectRecord[] = [];
  const seenAspectKeys = new Set<string>();
  for (const edge of h1AspectEdges) {
    const srcNode = nig.nodesById[edge.sourceEntityId];
    const sourcePlanet = (srcNode?.subjectRef ??
      edge.sourceEntityId.replace(/^planet:/, '')) as PlanetaryStateSubjectName;
    const target: 'Ascendant' | 'House_1' =
      edge.targetEntityId === 'ascendant:Ascendant' ? 'Ascendant' : 'House_1';
    const aspectKind =
      String(edge.attributes?.aspectType ?? edge.attributes?.aspectHouseOffset ?? 'parashari_drishti');
    const dedupKey = `${sourcePlanet}|${target}|${aspectKind}`;
    if (seenAspectKeys.has(dedupKey)) continue;
    seenAspectKeys.add(dedupKey);

    const { functionalRole, governedHouses } = resolveFunctionalRoleForLagna(sourcePlanet, ascSign);
    const pProfile = isClassicalPlanetName(sourcePlanet)
      ? q02Output.expandedForensic.planetaryHealthProfiles[sourcePlanet]
      : null;
    const digLabel = pProfile?.phD02PositionalIntegrity.d1Dignity.label ?? null;
    const isSrcBlocked = edge.qualificationStatus === 'blocked';

    const planetLon = pProfile?.phD02PositionalIntegrity.coordinateFrames.wholeSignD1.longitudeDeg ?? null;
    const ascLon = ahD01.astronomicalCoordinates.exactLongitudeDeg;
    const sep =
      planetLon !== null && ascLon !== null ? circularDistanceDeg(planetLon, ascLon) : null;

    const pmlRefs = k01ToK07Bundle.k05Interaction.pml.entries
      .filter((m) => m.targetEntity.id === sourcePlanet || m.targetEntity.id === 'H1')
      .map((m) => m.modificationId);

    aspects.push({
      sourcePlanet,
      target,
      aspectType: aspectKind,
      methodology: edge.methodology,
      exactAngularSeparationDeg: sep,
      qualificationState: isSrcBlocked
        ? 'false'
        : edge.qualificationStatus === 'provisional'
        ? 'indeterminate'
        : 'true',
      direction: target === 'Ascendant' ? 'planet_to_ascendant' : 'planet_to_h1',
      targetProperty:
        target === 'Ascendant'
          ? 'ascendant_positional_and_foundational_condition'
          : 'first_house_structural_integrity',
      sourceConditionSummary: `${sourcePlanet} [${functionalRole}${
        governedHouses.length > 0 ? `, lords H${governedHouses.join(',H')}` : ''
      }, dignity=${digLabel ?? 'N/A'}, natural=${
        NATURAL_BENEFICS.has(sourcePlanet) ? 'benefic' : 'malefic_or_node'
      }]`,
      applicableModificationRefs: pmlRefs,
      evidenceLineageIds: [...edge.originalEvidenceIds],
    });
  }

  // Fallback check if K06 H1 recorded aspectingPlanets not captured via edge metadata
  if (aspects.length === 0 && h1Record && h1Record.aspectingPlanets.length > 0) {
    for (const srcEnt of h1Record.aspectingPlanets) {
      const sourcePlanet = srcEnt.replace(/^planet:/, '') as PlanetaryStateSubjectName;
      const { functionalRole, governedHouses } = resolveFunctionalRoleForLagna(sourcePlanet, ascSign);
      aspects.push({
        sourcePlanet,
        target: 'House_1',
        aspectType: 'parashari_house_drishti',
        methodology: 'vedic_parashari',
        exactAngularSeparationDeg: null,
        qualificationState: 'true',
        direction: 'planet_to_h1',
        targetProperty: 'first_house_structural_integrity',
        sourceConditionSummary: `${sourcePlanet} [${functionalRole}${
          governedHouses.length > 0 ? `, lords H${governedHouses.join(',H')}` : ''
        }]`,
        applicableModificationRefs: [],
        evidenceLineageIds: [...h1Record.facets.integrity.evidenceRefs],
      });
    }
  }

  // 6. Ashtakavarga H1 SAV & Lagnesh BAV in Ascendant Sign (IG_BAV_SAV_OVERLAP)
  const savH1Ev = pickBestEvidence(
    natalEv.filter(
      (e) =>
        e.frame === 'vedic_lahiri' &&
        e.observation.code === 'ASHTAKAVARGA_SARVA_SAV_SIGN' &&
        (e.subject.id === 'H1' || getNumMetric(e, 'house') === 1)
    )
  );
  const lagneshBavEv = lagnesh
    ? pickBestEvidence(
        natalEv.filter(
          (e) =>
            e.frame === 'vedic_lahiri' &&
            e.observation.code === 'ASHTAKAVARGA_BHINNA_BAV' &&
            e.subject.id === lagnesh
        )
      )
    : undefined;

  const savBindus = getNumMetric(savH1Ev, 'sav_bindus');
  const lagneshBavBindus =
    ascSign && lagneshBavEv
      ? getNumMetric(lagneshBavEv, `bav_${ascSign.toLowerCase()}`)
      : null;

  const avEvIds = Array.from(
    new Set(
      [savH1Ev, lagneshBavEv]
        .filter((e): e is CanonicalEvidenceObject => Boolean(e))
        .map((e) => e.evidenceId)
    )
  );

  const ashtakavarga: Q03FirstHouseAshtakavargaRecord = {
    savBindus,
    lagneshBavBindus,
    ascendantContributionIncluded: lagneshBavEv
      ? true
      : savH1Ev
      ? null
      : null,
    signMapped: ascSign ?? null,
    reductionConvention: 'raw_unreduced_bindus',
    bavSavOverlapGroupId: 'IG_BAV_SAV_OVERLAP',
    bavSavDeduplicated: true,
    sourceVerification: savH1Ev
      ? savH1Ev.verification.propagatedTrust
      : lagneshBavEv
      ? lagneshBavEv.verification.propagatedTrust
      : 'unavailable',
    sourceEvidenceIds: avEvIds,
  };

  // 7. Q01 Gating & Indicator Records (with IG_BHAVABALA_LAGNESH_OVERLAP & IG_BAV_SAV_OVERLAP)
  const h1EntityRef: EvidenceEntityRef = { type: 'house', id: 'H1', name: 'House 1' };

  const bbGate = evaluateSimpleQ03Gate({
    k01ToK07Bundle,
    dimensionId: dimId,
    indicatorKey: 'first_house_bhavabala_virupas_lineage',
    entityRef: h1EntityRef,
    evidenceIds: bbEvIds,
    rawNumericPresent: totalVirupas !== null,
    strictNonProvisional,
    usagePolicyTier,
    independenceGroupKey: 'IG_BHAVABALA_LAGNESH_OVERLAP',
  });
  const qirBb = buildQuantitativeIndicatorRecord({
    indexId: Q03_AHI_IMD_ID,
    dimensionId: dimId,
    spec: makeCatalogFallbackSpec('first_house_bhavabala_virupas_lineage', 'integrity'),
    entityRef: h1EntityRef,
    gatingAudit: bbGate,
    rawValue: totalVirupas,
    normalizationContext: {
      threshold: 360,
      provenanceNote:
        totalVirupas !== null
          ? `H1 Bhavabala=${totalVirupas}V (source=${primaryBbSource}); tagged IG_BHAVABALA_LAGNESH_OVERLAP and strictly separated from health (AHL04).`
          : 'H1 Bhavabala unavailable; preserved as missing (null).',
    },
  });

  const savGate = evaluateSimpleQ03Gate({
    k01ToK07Bundle,
    dimensionId: dimId,
    indicatorKey: 'first_house_ashtakavarga_sav_bindus',
    entityRef: h1EntityRef,
    evidenceIds: savH1Ev ? [savH1Ev.evidenceId] : [],
    rawNumericPresent: savBindus !== null,
    strictNonProvisional,
    usagePolicyTier,
    independenceGroupKey: 'IG_BAV_SAV_OVERLAP',
  });
  const qirSav = buildQuantitativeIndicatorRecord({
    indexId: Q03_AHI_IMD_ID,
    dimensionId: dimId,
    spec: makeCatalogFallbackSpec('first_house_ashtakavarga_sav_bindus', 'integrity'),
    entityRef: h1EntityRef,
    gatingAudit: savGate,
    rawValue: savBindus !== null ? round6(savBindus - 28) : null,
    normalizationContext: {
      midpoint: 0,
      halfSpan: 28,
      provenanceNote:
        savBindus !== null
          ? `H1 SAV=${savBindus} bindus (centered deviation=${savBindus - 28} relative to 28); IG_BAV_SAV_OVERLAP guarded.`
          : 'H1 SAV unavailable; preserved as missing (null).',
    },
  });

  const occAspectEvIds = Array.from(
    new Set([
      ...(h1Record?.facets.integrity.evidenceRefs ?? []),
      ...occupants.flatMap((o) => o.sourceEvidenceIds),
      ...aspects.flatMap((a) => a.evidenceLineageIds),
    ])
  );
  const occGate = evaluateSimpleQ03Gate({
    k01ToK07Bundle,
    dimensionId: dimId,
    indicatorKey: 'first_house_occupancy_and_aspect_qualification',
    entityRef: h1EntityRef,
    evidenceIds: occAspectEvIds.length > 0 ? occAspectEvIds : ahD01.sourceEvidenceIds,
    rawNumericPresent: Boolean(h1Record || ascSign),
    strictNonProvisional,
    usagePolicyTier,
  });
  const qirOccAspect = buildQuantitativeIndicatorRecord({
    indexId: Q03_AHI_IMD_ID,
    dimensionId: dimId,
    spec: makeCatalogFallbackSpec('first_house_occupancy_and_aspect_qualification', 'integrity'),
    entityRef: h1EntityRef,
    gatingAudit: occGate,
    rawValue: h1Record || ascSign ? true : 'indeterminate',
    normalizationContext: {
      provenanceNote:
        'Qualified H1 occupancy across Whole-Sign/Chalit/KP frames and Parashari aspects without automatic polarity bonus (AHL06, AHL08).',
    },
  });

  const indicators = [qirBb, qirSav, qirOccAspect];
  const sourceEvidenceIds = Array.from(
    new Set([...bbEvIds, ...avEvIds, ...occAspectEvIds])
  );

  const trustCandidates: PropagatedTrustLevel[] = [];
  if (componentVerification !== 'unavailable') trustCandidates.push(componentVerification);
  if (ashtakavarga.sourceVerification !== 'unavailable') {
    trustCandidates.push(ashtakavarga.sourceVerification);
  }
  if (occGate.overallEligible) trustCandidates.push(occGate.trustCeiling);
  const trustCeiling: PropagatedTrustLevel =
    trustCandidates.length > 0
      ? trustCandidates.reduce((acc, t) => worstTrustLevel(acc, t), 'usable' as PropagatedTrustLevel)
      : 'blocked';

  const q01DimensionRecord = aggregateQ01Dimension({
    indexId: Q03_AHI_IMD_ID,
    dimensionId: dimId,
    entityId: 'H1',
    property: 'integrity',
    dimensionType: 'non_aggregatable',
    aggregationMethodId: 'A08',
    indicators,
  });

  const limitations: string[] = [];
  if (!bhavabala.available) {
    limitations.push('H1 Bhavabala unavailable in current chart dataset; preserved as null (AHL19).');
  }
  if (providerDisagreementDetected) {
    limitations.push(sripatiVsAstroWayComparison.note);
  }
  if (savBindus === null) {
    limitations.push('H1 Sarvashtakavarga bindus unavailable (null).');
  }

  const k06House1FacetsSummary = h1Record
    ? Object.fromEntries(
        Object.entries(h1Record.facets).map(([k, v]) => [k, `${v.status}: ${v.summary}`])
      )
    : null;

  return {
    dimensionId: 'AH-D03',
    vectorSymbol: 'H',
    q01DimensionId: dimId,
    k06HouseStructuralRecordRef: h1Record?.houseEntityId ?? null,
    frameSeparation,
    bhavabala,
    occupants,
    aspects,
    ashtakavarga,
    q01DimensionRecord,
    q01IndicatorRecords: indicators,
    gatingAudit: occGate,
    trustCeiling,
    sourceEvidenceIds,
    limitations,
    empiricalStatus: 'not_validated',
    sripatiVsAstroWayComparison,
    occupantsCountSummary: {
      wholeSignCount: frameSeparation.wholeSignOccupants.length,
      bhavaChalitCount: frameSeparation.bhavaChalitOccupants.length,
      kpPlacidusCount: frameSeparation.kpPlacidusOccupants.length,
    },
    k06House1FacetsSummary,
  };
}

// ============================================================================
// 5. AH-D04: Ascendant–Lagnesh Alignment & Structural Pathways (R)
// ============================================================================

export type Q03SevenAlignmentAxisId =
  | 'mutual_visibility'
  | 'coherence_vs_tension'
  | 'lagna_degree_vs_lagnesh_strength'
  | 'navamsa_correspondence'
  | 'framework_convergence'
  | 'dependency_coherence'
  | 'cancellation_vs_residual_tension';

export interface Q03AlignmentSevenAxesAssessment {
  mutual_visibility: 'direct_occupation_or_aspect' | 'indirect_dispositor_or_exchange' | 'unlinked_6_8_or_2_12' | 'indeterminate';
  coherence_vs_tension: 'coherent_reinforcement' | 'coexisting_support_and_constraint' | 'constraint_dominant' | 'indeterminate';
  lagna_degree_vs_lagnesh_strength: string;
  navamsa_correspondence: string;
  framework_convergence: string;
  dependency_coherence: string;
  cancellation_vs_residual_tension: string;
}

export interface Q03AlignmentExtendedResult extends Q03AscendantLagneshAlignmentDimension {
  sevenAxes: Q03AlignmentSevenAxesAssessment;
  structuralReinforcementVsPatternSimilarityNote: string;
}

export interface EvaluateQ03AhD04Options {
  ahD01?: Q03AscendantPositionalExtendedResult | null;
  ahD02?: Q03LagneshExtendedResult | null;
  ahD03?: Q03FirstHouseExtendedResult | null;
  strictNonProvisional?: boolean;
  usagePolicyTier?: Q01UsagePolicyTier;
}

export function evaluateQ03AhD04Alignment(
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle,
  q02Output: Q02FullDiagnosticOutput,
  options: EvaluateQ03AhD04Options = {}
): Q03AlignmentExtendedResult {
  ensureQ03RegistryRegistered();
  const strictNonProvisional = options.strictNonProvisional ?? false;
  const usagePolicyTier = options.usagePolicyTier ?? 'analytical';

  const ahD01 = options.ahD01 ?? evaluateQ03AhD01PositionalIntegrity(k01ToK07Bundle, options);
  const ahD02 =
    options.ahD02 ??
    evaluateQ03AhD02LagneshCondition(k01ToK07Bundle, q02Output, { ...options, ahD01 });
  const ahD03 =
    options.ahD03 ??
    evaluateQ03AhD03FirstHouseStructural(k01ToK07Bundle, q02Output, {
      ...options,
      ahD01,
      ahD02,
    });

  const lagnesh = ahD02.lagneshPlanet;
  const ascSign = ahD01.astronomicalCoordinates.sign;
  const lagneshHouse = ahD02.structuralContext.wholeSignHouse;
  const lagneshChalitHouse = ahD02.structuralContext.bhavaChalitHouse;
  const lagneshDispositor = ahD02.structuralContext.dispositor;
  const dimId = Q03_DIMENSION_TO_Q01_DIM_ID['AH-D04'];

  const lagneshOccupiesFirstHouseWholeSign =
    lagneshHouse !== null ? lagneshHouse === 1 : null;
  const lagneshOccupiesFirstHouseChalit =
    lagneshChalitHouse !== null ? lagneshChalitHouse === 1 : null;

  // Check if Lagnesh aspects H1 or Ascendant
  const lagneshAspectsRecord = lagnesh
    ? ahD03.aspects.find((a) => a.sourcePlanet === lagnesh)
    : undefined;
  const lagneshAspectsFirstHouseOrAscendant: 'true' | 'false' | 'indeterminate' = !lagnesh
    ? 'indeterminate'
    : lagneshAspectsRecord
    ? lagneshAspectsRecord.qualificationState
    : lagneshHouse !== null
    ? 'false'
    : 'indeterminate';

  // Check Parivartana (mutual exchange) involving Lagnesh
  const d1DispFrame = k01ToK07Bundle.k04Relational.dispositorAnalysis.frames['vedic_lahiri'];
  const nig = k01ToK07Bundle.k04Relational.nig;
  const d1Edges = (nig.edgeIdsByFrame['vedic_lahiri'] ?? [])
    .map((id) => nig.edgesById[id])
    .filter((e): e is NonNullable<typeof e> => Boolean(e));

  const lagneshProfile = lagnesh
    ? q02Output.expandedForensic.planetaryHealthProfiles[lagnesh]
    : null;
  const parivartanaPartners = lagneshProfile?.phD04DependencyIntegrity.parivartanaPartners ?? [];
  const parivartanaExchangeDetected = parivartanaPartners.length > 0;

  // Shared dispositor chains (between Ascendant Nakshatra lord, Lagnesh, and Lagnesh's dispositor)
  const sharedDispositorChainRefs: string[] = [];
  if (lagnesh && lagneshDispositor) {
    sharedDispositorChainRefs.push(`lagnesh:${lagnesh}->dispositor:${lagneshDispositor}`);
  }
  const ascNakLord = ahD01.astronomicalCoordinates.nakshatraLord;
  if (ascNakLord) {
    sharedDispositorChainRefs.push(`ascendant_nak_lord:${ascNakLord}`);
    if (lagneshDispositor && ascNakLord === lagneshDispositor) {
      sharedDispositorChainRefs.push(`shared_link:${ascNakLord}`);
    }
  }
  if (d1DispFrame?.subjectProfiles && lagnesh) {
    const subjProf = d1DispFrame.subjectProfiles[lagnesh];
    const terminalBasinId = subjProf?.properties.concentration.terminalBasinId;
    if (terminalBasinId) {
      sharedDispositorChainRefs.push(`terminal_basin:${terminalBasinId}`);
    }
  }

  // Build explicit traceable Q03FoundationalPathwayRecord[]
  const alignmentPathways: Q03FoundationalPathwayRecord[] = [];
  const directSupportMechanisms: string[] = [];
  const indirectSupportMechanisms: string[] = [];
  const qualifiedConstraints: string[] = [];

  if (lagnesh) {
    // Pathway 1: Lagnesh-mediated whole-sign anchor
    const lagneshPmlRefs = k01ToK07Bundle.k05Interaction.pml.entries
      .filter((m) => m.targetEntity.id === lagnesh || m.targetEntity.id === 'Ascendant')
      .map((m) => m.modificationId);

    const lagneshResidualConstraints = [...ahD02.q02ResidualConstraints];
    if (lagneshHouse !== null && [6, 8, 12].includes(lagneshHouse)) {
      qualifiedConstraints.push(
        `lagnesh_placed_in_dusthana_H${lagneshHouse} (requires qualified constraint inspection, not automatic AHI failure)`
      );
    }

    alignmentPathways.push({
      pathwayId: buildStableQ03Id('q03path', ['lagnesh_mediated', ascSign ?? '', lagnesh]),
      originEntityId: `planet:${lagnesh}`,
      targetFoundationalProperty: 'ascendant_foundational_governance',
      intermediateEntityIds: lagneshDispositor ? [`planet:${lagneshDispositor}`] : [],
      relationshipTypes: ['lagna_depends_on_lagnesh', 'disposited_by_sign_lord'],
      requiredConditions: [`lagna_sign=${ascSign ?? 'unknown'}`, `lagnesh=${lagnesh}`],
      supportingEvidenceIds: Array.from(new Set([...ahD01.sourceEvidenceIds, ...ahD02.sourceEvidenceIds])),
      modifyingInteractionRefs: lagneshPmlRefs,
      sharedDependencyIds: lagneshDispositor ? [`planet:${lagneshDispositor}`] : [],
      residualConstraints: lagneshResidualConstraints,
      qualificationState: 'true',
    });

    if (lagneshOccupiesFirstHouseWholeSign) {
      directSupportMechanisms.push(`lagnesh_occupies_h1_whole_sign:${lagnesh}`);
    }
    if (lagneshAspectsFirstHouseOrAscendant === 'true') {
      directSupportMechanisms.push(
        `lagnesh_aspects_h1:${lagnesh} (${lagneshAspectsRecord?.aspectType ?? 'drishti'})`
      );
      alignmentPathways.push({
        pathwayId: buildStableQ03Id('q03path', ['lagnesh_aspect', lagnesh, 'H1']),
        originEntityId: `planet:${lagnesh}`,
        targetFoundationalProperty: 'first_house_structural_integrity',
        intermediateEntityIds: [],
        relationshipTypes: ['parashari_house_drishti'],
        requiredConditions: ['qualified_parashari_aspect'],
        supportingEvidenceIds: [...(lagneshAspectsRecord?.evidenceLineageIds ?? [])],
        modifyingInteractionRefs: lagneshAspectsRecord?.applicableModificationRefs ?? [],
        sharedDependencyIds: [],
        residualConstraints: lagneshResidualConstraints,
        qualificationState: 'true',
      });
    }

    // Pathway 2: Dispositor transmission pathway
    if (lagneshDispositor && lagneshDispositor !== lagnesh) {
      const dispProfile = q02Output.expandedForensic.planetaryHealthProfiles[lagneshDispositor];
      const dispResid = Q02_DIMENSION_IDS.flatMap(
        (d) => dispProfile.modificationStates[d].residualState.residualConstraints
      );
      indirectSupportMechanisms.push(`lagnesh_sign_dispositor:${lagneshDispositor}`);
      alignmentPathways.push({
        pathwayId: buildStableQ03Id('q03path', ['dispositor', lagnesh, lagneshDispositor]),
        originEntityId: `planet:${lagneshDispositor}`,
        targetFoundationalProperty: 'lagnesh_dependency_integrity',
        intermediateEntityIds: [`planet:${lagnesh}`],
        relationshipTypes: ['disposited_by_sign_lord', 'lagna_depends_on_lagnesh'],
        requiredConditions: ['qualified_d1_sign_dispositor'],
        supportingEvidenceIds: [...dispProfile.evidenceLineage.sourceEvidenceIds.slice(0, 6)],
        modifyingInteractionRefs: [],
        sharedDependencyIds: [`planet:${lagneshDispositor}`],
        residualConstraints: Array.from(new Set(dispResid)),
        qualificationState: 'true',
      });
      if (dispResid.length > 0) {
        qualifiedConstraints.push(
          `lagnesh_dispositor_${lagneshDispositor}_carries_${dispResid.length}_residual_constraints`
        );
      }
    }

    // Pathway 3: Mutual reception (Parivartana)
    if (parivartanaExchangeDetected) {
      indirectSupportMechanisms.push(
        `parivartana_exchange_with:${parivartanaPartners.join(',')}`
      );
      alignmentPathways.push({
        pathwayId: buildStableQ03Id('q03path', ['parivartana', lagnesh, ...parivartanaPartners]),
        originEntityId: `planet:${parivartanaPartners[0]}`,
        targetFoundationalProperty: 'ascendant_lagnesh_mutual_reception',
        intermediateEntityIds: [`planet:${lagnesh}`],
        relationshipTypes: ['parivartana_exchange'],
        requiredConditions: ['mutual_rashi_sign_reception'],
        supportingEvidenceIds: ahD02.sourceEvidenceIds.slice(0, 6),
        modifyingInteractionRefs: [],
        sharedDependencyIds: parivartanaPartners.map((p) => `planet:${p}`),
        residualConstraints: [],
        qualificationState: 'true',
      });
    }
  }

  // Pathway 4: H1 Occupants & Aspects
  for (const occ of ahD03.occupants) {
    if (occ.planet !== lagnesh) {
      if (occ.supportingMechanisms.length > 0) {
        directSupportMechanisms.push(`h1_occupant:${occ.planet}`);
      }
      if (occ.constrainingMechanisms.length > 0) {
        qualifiedConstraints.push(`h1_occupant_constraint:${occ.planet}`);
      }
      alignmentPathways.push({
        pathwayId: buildStableQ03Id('q03path', ['h1_occupant', occ.planet]),
        originEntityId: `planet:${occ.planet}`,
        targetFoundationalProperty: 'first_house_structural_integrity',
        intermediateEntityIds: [],
        relationshipTypes: ['occupies_whole_sign_house'],
        requiredConditions: ['first_house_occupancy_verified'],
        supportingEvidenceIds: [...occ.sourceEvidenceIds],
        modifyingInteractionRefs: [...occ.modificationHistoryRefs],
        sharedDependencyIds: [],
        residualConstraints: [...occ.constrainingMechanisms],
        qualificationState: 'true',
      });
    }
  }

  for (const asp of ahD03.aspects) {
    if (asp.sourcePlanet !== lagnesh && asp.qualificationState === 'true') {
      const aspProf = isClassicalPlanetName(asp.sourcePlanet)
        ? q02Output.expandedForensic.planetaryHealthProfiles[asp.sourcePlanet]
        : null;
      const aspDignity = aspProf?.phD02PositionalIntegrity.d1Dignity.label ?? null;
      const isDebilOrWeak = ['Debilitated', 'Neecha'].includes(aspDignity ?? '');
      if (!isDebilOrWeak && NATURAL_BENEFICS.has(asp.sourcePlanet)) {
        directSupportMechanisms.push(`h1_aspect:${asp.sourcePlanet}`);
      } else {
        qualifiedConstraints.push(
          `h1_aspect_requires_qualification:${asp.sourcePlanet}(${aspDignity ?? 'unspecified'})`
        );
      }
      alignmentPathways.push({
        pathwayId: buildStableQ03Id('q03path', ['h1_aspect', asp.sourcePlanet, asp.target]),
        originEntityId: `planet:${asp.sourcePlanet}`,
        targetFoundationalProperty: asp.targetProperty,
        intermediateEntityIds: [],
        relationshipTypes: ['parashari_house_drishti'],
        requiredConditions: ['qualified_parashari_aspect'],
        supportingEvidenceIds: [...asp.evidenceLineageIds],
        modifyingInteractionRefs: [...asp.applicableModificationRefs],
        sharedDependencyIds: [],
        residualConstraints: isDebilOrWeak ? [`aspecting_planet_d1_${aspDignity}`] : [],
        qualificationState: asp.qualificationState,
      });
    }
  }

  // Pathway 5: Qualified Configurations involving Lagnesh or H1
  for (const cfg of k01ToK07Bundle.k05Interaction.configurationIntegrityRecords) {
    if (cfg.qualification.result !== true) continue;
    const participantNames = cfg.participantCondition.participants.map((p) => p.name);
    const participantEntityIds = cfg.participantCondition.participants.map((p) => p.entityId);
    const touchesFoundation =
      (lagnesh &&
        (participantNames.includes(lagnesh) || participantEntityIds.includes(`planet:${lagnesh}`))) ||
      participantNames.includes('Ascendant') ||
      participantNames.includes('H1') ||
      participantEntityIds.includes('ascendant:Ascendant') ||
      participantEntityIds.includes('house:H1');
    if (touchesFoundation) {
      const emergentRef = k01ToK07Bundle.k05Interaction.emergentConfigurations.find(
        (ec) => ec.label === cfg.name
      );
      const cfgEvIds = emergentRef?.sourceEvidenceIds.length
        ? [...emergentRef.sourceEvidenceIds]
        : [...ahD02.sourceEvidenceIds.slice(0, 4)];
      indirectSupportMechanisms.push(`qualified_config:${cfg.name}`);
      alignmentPathways.push({
        pathwayId: buildStableQ03Id('q03path', ['config', cfg.configurationEntityId]),
        originEntityId: cfg.configurationEntityId,
        targetFoundationalProperty: 'foundational_configuration_support',
        intermediateEntityIds: [...participantEntityIds],
        relationshipTypes: ['participates_in_configuration'],
        requiredConditions: ['i01_configuration_qualified_true'],
        supportingEvidenceIds: cfgEvIds,
        modifyingInteractionRefs: [...cfg.applicableModifications],
        sharedDependencyIds: [...participantEntityIds],
        residualConstraints: [],
        qualificationState: 'true',
      });
    }
  }

  // Check Ascendant Nakshatra Lord pathway
  if (ascNakLord) {
    indirectSupportMechanisms.push(`ascendant_nakshatra_lord:${ascNakLord}`);
  }

  // Check D1 vs D9 Vargottama / Divisional Continuity signal for Ascendant
  const ascVargaD9Ev = pickBestEvidence(
    k01ToK07Bundle.k01Repository.natalEvidence.filter(
      (e) =>
        e.frame === 'vedic_lahiri' &&
        e.subject.id === 'Ascendant' &&
        e.observation.code === 'VEDIC_VARGA_PLACEMENT' &&
        getStrMetric(e, 'division') === 'D9'
    )
  );
  const d9AscSign = getStrMetric(ascVargaD9Ev, 'sign');
  const ascIsVargottama =
    ascSign && d9AscSign ? ascSign.toLowerCase() === d9AscSign.toLowerCase() : null;

  // Seven alignment axes summary
  const hasDirectLink =
    lagneshOccupiesFirstHouseWholeSign === true ||
    lagneshAspectsFirstHouseOrAscendant === 'true' ||
    parivartanaExchangeDetected;
  const sevenAxes: Q03AlignmentSevenAxesAssessment = {
    mutual_visibility: !lagnesh
      ? 'indeterminate'
      : lagneshOccupiesFirstHouseWholeSign || lagneshAspectsFirstHouseOrAscendant === 'true'
      ? 'direct_occupation_or_aspect'
      : parivartanaExchangeDetected || (lagneshHouse !== null && ![6, 8, 12, 2].includes(lagneshHouse))
      ? 'indirect_dispositor_or_exchange'
      : 'unlinked_6_8_or_2_12',
    coherence_vs_tension: !lagnesh
      ? 'indeterminate'
      : directSupportMechanisms.length > 0 && qualifiedConstraints.length > 0
      ? 'coexisting_support_and_constraint'
      : directSupportMechanisms.length > 0
      ? 'coherent_reinforcement'
      : 'constraint_dominant',
    lagna_degree_vs_lagnesh_strength: `${ahD01.fourAspectClassification.degree_clarity} vs lagnesh_ratio=${ahD02.q02LagneshProfileRef.capacityUncappedRatio ?? 'missing'}`,
    navamsa_correspondence:
      ascIsVargottama === true
        ? `ascendant_vargottama_in_${d9AscSign}`
        : d9AscSign
        ? `d1_${ascSign ?? 'N/A'}_vs_d9_${d9AscSign}`
        : 'd9_ascendant_unavailable',
    framework_convergence: ahD03.sripatiVsAstroWayComparison.methodologicalSwingDetected
      ? 'method_dependent_house_cusp_swing'
      : 'frame_consistent_or_single_frame',
    dependency_coherence:
      lagneshDispositor && d1Edges.some((e) => e.sourceEntityId === `planet:${lagnesh}`)
        ? `dispositor_chain_via_${lagneshDispositor}`
        : 'unresolved_dispositor_chain',
    cancellation_vs_residual_tension:
      ahD02.q02ResidualConstraints.length > 0
        ? `retains_${ahD02.q02ResidualConstraints.length}_lagnesh_residual_constraints`
        : 'no_retained_lagnesh_residual_constraints',
  };

  // Q01 Gating & Indicator Records
  const qualifiedPathwayCount = alignmentPathways.filter(
    (p) => p.qualificationState === 'true'
  ).length;
  const pathwayEvIds = Array.from(
    new Set(alignmentPathways.flatMap((p) => p.supportingEvidenceIds))
  );
  const pathGate = evaluateSimpleQ03Gate({
    k01ToK07Bundle,
    dimensionId: dimId,
    indicatorKey: 'ascendant_lagnesh_alignment_pathways',
    entityRef: ASCENDANT_ENTITY_REF,
    evidenceIds: pathwayEvIds.length > 0 ? pathwayEvIds : ahD01.sourceEvidenceIds,
    rawNumericPresent: lagnesh !== null,
    strictNonProvisional,
    usagePolicyTier,
  });
  const qirPath = buildQuantitativeIndicatorRecord({
    indexId: Q03_AHI_IMD_ID,
    dimensionId: dimId,
    spec: makeCatalogFallbackSpec('ascendant_lagnesh_alignment_pathways', 'influence'),
    entityRef: ASCENDANT_ENTITY_REF,
    gatingAudit: pathGate,
    rawValue: lagnesh !== null ? hasDirectLink || qualifiedPathwayCount > 0 : 'indeterminate',
    normalizationContext: {
      provenanceNote:
        'Qualified Ascendant-Lagnesh alignment pathways preserving structural reinforcement distinct from mere pattern similarity.',
    },
  });

  const countGate = evaluateSimpleQ03Gate({
    k01ToK07Bundle,
    dimensionId: dimId,
    indicatorKey: 'ascendant_lagnesh_direct_linkage_count',
    entityRef: ASCENDANT_ENTITY_REF,
    evidenceIds: pathwayEvIds.length > 0 ? pathwayEvIds : ahD01.sourceEvidenceIds,
    rawNumericPresent: lagnesh !== null,
    strictNonProvisional,
    usagePolicyTier,
  });
  const qirCount = buildQuantitativeIndicatorRecord({
    indexId: Q03_AHI_IMD_ID,
    dimensionId: dimId,
    spec: makeCatalogFallbackSpec('ascendant_lagnesh_direct_linkage_count', 'influence'),
    entityRef: ASCENDANT_ENTITY_REF,
    gatingAudit: countGate,
    rawValue: lagnesh !== null ? qualifiedPathwayCount : null,
    normalizationContext: {
      minValue: 0,
      maxValue: 12,
      saturationModelId: 'hyperbolic_saturation',
      saturationRateK: 1,
      asymptoteL: 1,
      provenanceNote:
        'Descriptive count of distinct qualified pathways linking Ascendant and Lagnesh; count never equated with strength.',
    },
  });

  const indicators = [qirPath, qirCount];
  const trustCeiling = worstTrustLevel(ahD01.trustCeiling, ahD02.trustCeiling);
  const q01DimensionRecord = aggregateQ01Dimension({
    indexId: Q03_AHI_IMD_ID,
    dimensionId: dimId,
    entityId: 'Ascendant',
    property: 'influence',
    dimensionType: 'non_aggregatable',
    aggregationMethodId: 'A08',
    indicators,
  });

  return {
    dimensionId: 'AH-D04',
    vectorSymbol: 'R',
    q01DimensionId: dimId,
    lagneshOccupiesFirstHouseWholeSign,
    lagneshOccupiesFirstHouseChalit,
    lagneshAspectsFirstHouseOrAscendant,
    parivartanaExchangeDetected,
    sharedDispositorChainRefs: Array.from(new Set(sharedDispositorChainRefs)),
    alignmentPathways,
    directSupportMechanisms: Array.from(new Set(directSupportMechanisms)),
    indirectSupportMechanisms: Array.from(new Set(indirectSupportMechanisms)),
    qualifiedConstraints: Array.from(new Set(qualifiedConstraints)),
    nonAutomaticAlignmentGuards: {
      h1LagneshNotAutoMaxAhi: true,
      aspectNotAutoClearConstraints: true,
      dusthanaNotAutoDestroyAhi: true,
      k08DeliverabilityDeferred: true,
    },
    q01DimensionRecord,
    q01IndicatorRecords: indicators,
    gatingAudit: pathGate,
    trustCeiling,
    sourceEvidenceIds: pathwayEvIds,
    limitations: [
      ...(lagnesh === null ? ['Lagnesh unknown; alignment pathways indeterminate.'] : []),
      'K08 deliverability & execution synthesis strictly deferred (nonAutomaticAlignmentGuards.k08DeliverabilityDeferred=true).',
    ],
    empiricalStatus: 'not_validated',
    sevenAxes,
    structuralReinforcementVsPatternSimilarityNote:
      'Structural reinforcement requires verified causal/graph linkages (occupation, Parashari drishti, Parivartana, dispositor transmission, or I01-qualified Yoga); mere pattern similarity (such as shared elemental or divisional resemblance) is never promoted to a structural pathway.',
  };
}
