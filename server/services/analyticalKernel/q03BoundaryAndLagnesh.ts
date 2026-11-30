/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — Q03 Phase 2 (Module 1)
 * Ascendant Boundary Geometry & Lagnesh / First-House Engine (AH-D01 through AH-D04)
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 * Zero LLM calls, zero live API calls, zero DB writes, zero mutation of K01–K07 / Q01 / Q02.
 */

import {
  getNakshatraAndSubs,
  normalizeDeg,
  SIGN_LORDS,
  SIGNS,
} from '../jyotishMath';
import {
  normalizeAngle360,
  shortestCircularArcDeg,
} from '../v2Engine/canonicalStrength/mathematicalPrimitives';
import type { CanonicalBhavabalaCompilationResult } from '../v2Engine/canonicalStrength/bhavabala/bhavabalaCompiler';
import type { AnalyticalKernelK01ToK07Bundle } from './k05k07Pipeline';
import { buildQ01DeterministicRecordId } from './q01Registry';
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
  Q01UsagePolicyTier,
  QuantitativeDimensionRecord,
  QuantitativeIndicatorRecord,
} from './q01Types';
import {
  resolveQ02DownstreamConsumerView,
  type Q02FullDiagnosticOutput,
} from './q02Pipeline';
import type { Q02ClassicalPlanet, Q02DimensionId } from './q02Types';
import {
  ensureQ03RegistryRegistered,
  getQ03IndicatorCatalogEntry,
  Q03_AHI_IMD,
} from './q03Registry';
import {
  Q03_AHI_IMD_ID,
  Q03_DIMENSION_TO_Q01_DIM_ID,
  type Q03AscendantBoundaryDistanceRecord,
  type Q03AscendantConditionClassification,
  type Q03AscendantLagneshAlignmentDimension,
  type Q03AscendantPositionalIntegrityDimension,
  type Q03FirstHouseAspectRecord,
  type Q03FirstHouseAshtakavargaRecord,
  type Q03FirstHouseBhavabalaContract,
  type Q03FirstHouseOccupantRecord,
  type Q03FirstHouseStructuralDimension,
  type Q03FoundationalPathwayRecord,
  type Q03IndicatorCatalogEntry,
  type Q03LagneshConditionDimension,
  type Q03LagneshConditionRelationClass,
} from './q03Types';
import {
  PLANETARY_STATE_SUBJECTS,
  type CanonicalEvidenceObject,
  type EvidenceEntityRef,
  type PlanetaryStateSubjectName,
  type PropagatedTrustLevel,
} from './types';

// ============================================================================
// 1. Options & Shared Helpers
// ============================================================================

export interface EvaluateQ03Phase2Options {
  strictNonProvisional?: boolean;
  usagePolicyTier?: Q01UsagePolicyTier;
  /**
   * Explicit angular uncertainty envelope u >= 0 in degrees (e.g., from birth-time tolerance).
   * Used exclusively for circular boundary margin m = d - u without arbitrary hard cutoffs (AHL07).
   */
  angularUncertaintyEnvelopeDeg?: number | null;
  /**
   * Optional precompiled Canonical Bhavabala result (with Sripati vs AstroWay Placidus midpoint swing).
   * When omitted, K01 CANONICAL_BHAVABALA_STRENGTH and BHAVABALA_HOUSE_STRENGTH are compared directly.
   */
  canonicalBhavabala?: CanonicalBhavabalaCompilationResult | null;
}

export interface Q03BhavabalaDualSystemComparison {
  sripatiTotalVirupas: number | null;
  sripatiBhavadhipatiLord: string | null;
  sripatiBhavadhipatiVirupas: number | null;
  astroWayTotalVirupas: number | null;
  astroWayBhavadhipatiLord: string | null;
  astroWayBhavadhipatiVirupas: number | null;
  bhavadhipatiSwingVirupas: number | null;
  totalSwingVirupas: number | null;
  disagreementDetected: boolean;
  note: string;
}

export interface Q03BoundaryAndLagneshResult {
  strictNonProvisional: boolean;
  usagePolicyTier: Q01UsagePolicyTier;
  angularUncertaintyEnvelopeDeg: number | null;
  ascendantPositionalCondition: Q03AscendantPositionalIntegrityDimension;
  bhavaSandhiBoundaryDistanceDeg: number | null;
  lagneshCondition: Q03LagneshConditionDimension;
  firstHouseStructuralCondition: Q03FirstHouseStructuralDimension;
  bhavabalaDualSystemComparison: Q03BhavabalaDualSystemComparison;
  ascendantLagneshAlignment: Q03AscendantLagneshAlignmentDimension;
  gatingAudits: Q01GatingAuditRecord[];
  independenceAudits: Q01IndependenceAuditRecord[];
  sourceEvidenceIds: string[];
}

const ASCENDANT_ENTITY_REF: EvidenceEntityRef = Object.freeze({
  type: 'ascendant',
  id: 'Ascendant',
  name: 'Ascendant (Lagna)',
});

function round6(val: number): number {
  const r = Math.round(val * 1_000_000) / 1_000_000;
  return Object.is(r, -0) ? 0 : r;
}

function getNum(ev: CanonicalEvidenceObject | undefined, metric: string): number | null {
  if (!ev) return null;
  const hit = ev.measurements.find((m) => m.metric === metric);
  return hit && typeof hit.value === 'number' && Number.isFinite(hit.value) ? hit.value : null;
}

function getStr(ev: CanonicalEvidenceObject | undefined, metric: string): string | null {
  if (!ev) return null;
  const hit = ev.measurements.find((m) => m.metric === metric);
  if (!hit || typeof hit.value !== 'string') return null;
  const trimmed = hit.value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function trustRank(t: PropagatedTrustLevel | 'unavailable'): number {
  if (t === 'usable') return 3;
  if (t === 'provisional') return 2;
  if (t === 'blocked') return 1;
  return 0;
}

function worstTrust(a: PropagatedTrustLevel, b: PropagatedTrustLevel): PropagatedTrustLevel {
  if (a === 'blocked' || b === 'blocked') return 'blocked';
  if (a === 'provisional' || b === 'provisional') return 'provisional';
  return 'usable';
}

function toSubjectName(s: string | null | undefined): PlanetaryStateSubjectName | null {
  if (!s) return null;
  const trimmed = s.trim();
  return (PLANETARY_STATE_SUBJECTS as readonly string[]).includes(trimmed)
    ? (trimmed as PlanetaryStateSubjectName)
    : null;
}

function isClassicalPlanet(name: string | null | undefined): name is Q02ClassicalPlanet {
  return (
    name === 'Sun' ||
    name === 'Moon' ||
    name === 'Mars' ||
    name === 'Mercury' ||
    name === 'Jupiter' ||
    name === 'Venus' ||
    name === 'Saturn'
  );
}

export function resolveSignIndex(sign: string | null | undefined): number {
  if (!sign) return -1;
  return (SIGNS as readonly string[]).findIndex(
    (s) => s.toLowerCase() === sign.trim().toLowerCase()
  );
}

export function resolveSignLord(sign: string | null | undefined): Q02ClassicalPlanet | null {
  const idx = resolveSignIndex(sign);
  if (idx < 0) return null;
  const lord = SIGN_LORDS[idx];
  return isClassicalPlanet(lord) ? lord : null;
}

function pickBestEvidence(items: CanonicalEvidenceObject[]): CanonicalEvidenceObject | undefined {
  if (items.length === 0) return undefined;
  return [...items].sort((a, b) => {
    const tDiff =
      trustRank(b.verification.propagatedTrust) - trustRank(a.verification.propagatedTrust);
    if (tDiff !== 0) return tDiff;
    const roleA = getStr(a, 'selection_source_role') === 'selected_analytical_input' ? 1 : 0;
    const roleB = getStr(b, 'selection_source_role') === 'selected_analytical_input' ? 1 : 0;
    if (roleB !== roleA) return roleB - roleA;
    return a.evidenceId.localeCompare(b.evidenceId);
  })[0];
}

function catalogToQ01Spec(
  entry: Q03IndicatorCatalogEntry
): Parameters<typeof buildQuantitativeIndicatorRecord>[0]['spec'] {
  return {
    indicatorKey: entry.indicatorKey,
    property: entry.property,
    scale: entry.scale,
    normalizationMethodId: entry.normalizationMethodId,
  };
}

function buildQ03GateCandidate(params: {
  catalogEntry: Q03IndicatorCatalogEntry;
  entityRef: EvidenceEntityRef;
  evidenceIds: string[];
  rawNumericPresent: boolean;
  strictNonProvisional: boolean;
  usagePolicyTier: Q01UsagePolicyTier;
}): Q01EligibilityCandidate {
  const {
    catalogEntry,
    entityRef,
    evidenceIds,
    rawNumericPresent,
    strictNonProvisional,
    usagePolicyTier,
  } = params;
  return {
    indexId: Q03_AHI_IMD_ID,
    dimensionId: catalogEntry.q01DimensionId,
    indicatorKey: catalogEntry.indicatorKey,
    entityRef,
    subjectName: entityRef.id as Q01EligibilityCandidate['subjectName'],
    targetProperty: catalogEntry.property,
    dimensionProperty: catalogEntry.property,
    dimensionType: 'non_aggregatable',
    scale: catalogEntry.scale,
    expectedFrame: catalogEntry.requiredFrame,
    expectedTemporalScope: catalogEntry.temporalScope,
    allowProvisionalEvidence: !strictNonProvisional,
    strictNonProvisional,
    usagePolicyTier,
    modelClass: Q03_AHI_IMD.modelClass,
    normalizationMethodId: catalogEntry.normalizationMethodId,
    aggregationMethodId: 'A08',
    evidenceIds,
    rawNumericPresent,
    domainKind: catalogEntry.domainKind,
  };
}

// ============================================================================
// 2. Circular Boundary Geometry & Margin Margin Formula (m = d - u)
// ============================================================================

const NAKSHATRA_SPAN_DEG = 360 / 27; // 13.333333...
const PADA_SPAN_DEG = 360 / 108; // 3.333333...
const GANDANTA_JUNCTION_DEGS = [0, 120, 240] as const;

export function computeCircularBoundaryDistance(params: {
  ascendantLongitudeDeg: number;
  boundaryKind: Q03AscendantBoundaryDistanceRecord['boundaryKind'];
  angularUncertaintyEnvelopeDeg: number | null;
  sourceEvidenceIds: string[];
}): Q03AscendantBoundaryDistanceRecord {
  const lon = normalizeAngle360(params.ascendantLongitudeDeg);
  const u =
    params.angularUncertaintyEnvelopeDeg !== null &&
    Number.isFinite(params.angularUncertaintyEnvelopeDeg) &&
    params.angularUncertaintyEnvelopeDeg >= 0
      ? params.angularUncertaintyEnvelopeDeg
      : null;

  let prevBoundary = 0;
  let nextBoundary = 30;
  let ruleConvention = '';

  if (params.boundaryKind === 'sign_boundary') {
    const idx = Math.floor(lon / 30) % 12;
    prevBoundary = normalizeAngle360(idx * 30);
    nextBoundary = normalizeAngle360((idx + 1) * 30);
    ruleConvention = 'sidereal_30deg_rashi_span';
  } else if (params.boundaryKind === 'nakshatra_boundary') {
    const idx = Math.floor(lon / NAKSHATRA_SPAN_DEG) % 27;
    prevBoundary = normalizeAngle360(idx * NAKSHATRA_SPAN_DEG);
    nextBoundary = normalizeAngle360((idx + 1) * NAKSHATRA_SPAN_DEG);
    ruleConvention = 'vimshottari_27_nakshatra_13deg20m_span';
  } else if (params.boundaryKind === 'pada_boundary') {
    const idx = Math.floor(lon / PADA_SPAN_DEG) % 108;
    prevBoundary = normalizeAngle360(idx * PADA_SPAN_DEG);
    nextBoundary = normalizeAngle360((idx + 1) * PADA_SPAN_DEG);
    ruleConvention = 'navamsa_108_pada_3deg20m_span';
  } else {
    // Gandanta water-fire junctions at 0/360° (Revati-Ashwini), 120° (Ashlesha-Magha), 240° (Jyeshtha-Moola)
    const idx = Math.floor(lon / 120) % 3;
    prevBoundary = GANDANTA_JUNCTION_DEGS[idx];
    nextBoundary = GANDANTA_JUNCTION_DEGS[(idx + 1) % 3];
    ruleConvention = 'parashari_water_fire_gandanta_junction_0_120_240';
  }

  const distPrev = round6(shortestCircularArcDeg(lon, prevBoundary));
  const distNext = round6(shortestCircularArcDeg(lon, nextBoundary));
  const nearestBoundaryDeg = distPrev <= distNext ? prevBoundary : nextBoundary;
  const nearestBoundaryDistanceDeg = round6(Math.min(distPrev, distNext));
  const boundaryMarginDeg = u !== null ? round6(nearestBoundaryDistanceDeg - u) : null;

  const stabilityAssessment: Q03AscendantBoundaryDistanceRecord['stabilityAssessment'] =
    boundaryMarginDeg === null
      ? 'no_uncertainty_envelope_supplied'
      : boundaryMarginDeg > 0
      ? 'positive_margin_stable_against_envelope'
      : 'non_positive_margin_possible_boundary_exposure';

  return {
    boundaryKind: params.boundaryKind,
    ruleConvention,
    ascendantLongitudeDeg: round6(lon),
    previousBoundaryDeg: round6(prevBoundary),
    nextBoundaryDeg: round6(nextBoundary),
    distanceToPreviousDeg: distPrev,
    distanceToNextDeg: distNext,
    nearestBoundaryDeg: round6(nearestBoundaryDeg),
    nearestBoundaryDistanceDeg,
    angularUncertaintyEnvelopeDeg: u !== null ? round6(u) : null,
    boundaryMarginDeg,
    stabilityAssessment,
    arbitraryCutoffBlocked: true,
    sourceEvidenceIds: [...params.sourceEvidenceIds],
  };
}

// ============================================================================
// 3. AH-D01 through AH-D04 Evaluator
// ============================================================================

export function evaluateQ03BoundaryAndLagnesh(params: {
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle;
  q02Result: Q02FullDiagnosticOutput;
  options?: EvaluateQ03Phase2Options;
}): Q03BoundaryAndLagneshResult {
  ensureQ03RegistryRegistered();
  const { k01ToK07Bundle, q02Result, options = {} } = params;
  const strictNonProvisional = options.strictNonProvisional ?? false;
  const usagePolicyTier: Q01UsagePolicyTier = options.usagePolicyTier ?? 'analytical';
  const angularUncertaintyEnvelopeDeg =
    typeof options.angularUncertaintyEnvelopeDeg === 'number' &&
    Number.isFinite(options.angularUncertaintyEnvelopeDeg) &&
    options.angularUncertaintyEnvelopeDeg >= 0
      ? options.angularUncertaintyEnvelopeDeg
      : null;

  const { k01Repository: k01Repo, k02State, k03Authority, k04Relational, k05Interaction, k06Structural } =
    k01ToK07Bundle;
  const natalEv = k01Repo.natalEvidence;
  const q02View = resolveQ02DownstreamConsumerView(q02Result, 'Q03');

  const gatingAudits: Q01GatingAuditRecord[] = [];
  const independenceAudits: Q01IndependenceAuditRecord[] = [];
  const allSourceEvidenceIds = new Set<string>();

  // --------------------------------------------------------------------------
  // AH-D01: Ascendant Positional Integrity (P)
  // --------------------------------------------------------------------------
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
  const ascGandantaEv = pickBestEvidence(
    natalEv.filter(
      (e) =>
        e.frame === 'vedic_lahiri' &&
        e.subject.id === 'Ascendant' &&
        e.observation.code === 'MODIFIER_GANDANTA_JUNCTION'
    )
  );
  const kpCusp1Ev = pickBestEvidence(
    natalEv.filter(
      (e) =>
        e.frame === 'kp_placidus' &&
        e.observation.code === 'KP_PLACIDUS_CUSP_LONGITUDE' &&
        (e.subject.id === 'KP_Cusp_1' || getNum(e, 'house') === 1)
    )
  );
  const sripatiH1Ev = pickBestEvidence(
    natalEv.filter(
      (e) =>
        e.frame === 'bhava_chalit' &&
        e.observation.code === 'SRIPATI_BHAVA_MADHYA_SANDHI' &&
        (e.subject.id === 'Chalit_H1' || getNum(e, 'house') === 1)
    )
  );

  const ascProfile = k02State.ascendantConditionProfile;
  const rawLon =
    getNum(ascLonEv, 'longitude_deg') ?? ascProfile.vedicD1.fullLongitudeDeg ?? null;
  const exactLongitudeDeg = rawLon !== null ? round6(normalizeDeg(rawLon)) : null;
  const signFromEv = getStr(ascLonEv, 'sign') ?? getStr(ascSignEv, 'sign') ?? ascProfile.vedicD1.sign;
  const ascSign =
    signFromEv ??
    (exactLongitudeDeg !== null ? SIGNS[Math.floor(exactLongitudeDeg / 30) % 12] ?? null : null);
  const signRelativeDegree =
    getNum(ascLonEv, 'degree_in_sign') ??
    ascProfile.vedicD1.degreeInSign ??
    (exactLongitudeDeg !== null ? round6(exactLongitudeDeg % 30) : null);

  const computedNak =
    exactLongitudeDeg !== null ? getNakshatraAndSubs(exactLongitudeDeg) : null;
  const nakshatra =
    getStr(ascNakEv, 'nakshatra') ?? ascProfile.vedicD1.nakshatra ?? computedNak?.nakshatra ?? null;
  const pada =
    getNum(ascNakEv, 'pada') ?? ascProfile.vedicD1.pada ?? computedNak?.pada ?? null;
  const nakshatraLord =
    (getStr(ascNakEv, 'nakshatra_lord') as PlanetaryStateSubjectName | null) ??
    ascProfile.vedicD1.nakshatraLord ??
    (computedNak?.nakshatraLord as PlanetaryStateSubjectName | undefined) ??
    null;
  const kpSubLord =
    ascProfile.kpCusp1.subLord ??
    (computedNak?.subLord as PlanetaryStateSubjectName | undefined) ??
    null;
  const ascSignLord = resolveSignLord(ascSign) ?? (isClassicalPlanet(ascProfile.vedicD1.signLord) ? ascProfile.vedicD1.signLord : null);

  const ahD01EvIds = Array.from(
    new Set(
      [
        ascLonEv?.evidenceId,
        ascSignEv?.evidenceId,
        ascNakEv?.evidenceId,
        ascGandantaEv?.evidenceId,
        ...ascProfile.sourceEvidenceIds,
      ].filter((id): id is string => Boolean(id))
    )
  );
  // Keep only vedic_lahiri natal evidence for Q01 frame-isolated gating on AH-D01
  const natalEvMap = new Map(natalEv.map((e) => [e.evidenceId, e]));
  const ahD01VedicEvIds = ahD01EvIds.filter(
    (id) => natalEvMap.get(id)?.frame === 'vedic_lahiri'
  );
  ahD01EvIds.forEach((id) => allSourceEvidenceIds.add(id));

  const boundaryDistances: Q03AscendantBoundaryDistanceRecord[] =
    exactLongitudeDeg !== null
      ? (['sign_boundary', 'nakshatra_boundary', 'pada_boundary', 'gandanta_junction'] as const).map(
          (boundaryKind) =>
            computeCircularBoundaryDistance({
              ascendantLongitudeDeg: exactLongitudeDeg,
              boundaryKind,
              angularUncertaintyEnvelopeDeg,
              sourceEvidenceIds: ahD01VedicEvIds,
            })
        )
      : [];

  let bhavaSandhiBoundaryDistanceDeg: number | null = null;
  if (exactLongitudeDeg !== null && sripatiH1Ev) {
    const startDeg = getNum(sripatiH1Ev, 'bhava_sandhi_start_deg');
    const endDeg = getNum(sripatiH1Ev, 'bhava_sandhi_end_deg');
    const sandhiDists = [startDeg, endDeg]
      .filter((d): d is number => d !== null)
      .map((d) => shortestCircularArcDeg(exactLongitudeDeg, d));
    if (sandhiDists.length > 0) {
      bhavaSandhiBoundaryDistanceDeg = round6(Math.min(...sandhiDists));
    }
  }

  const nearestStructuralBoundaryDist =
    boundaryDistances.length > 0
      ? round6(
          Math.min(
            ...boundaryDistances
              .filter((b) => b.boundaryKind !== 'gandanta_junction')
              .map((b) => b.nearestBoundaryDistanceDeg)
          )
        )
      : null;

  const anyCrossableUnderUncertainty = boundaryDistances.some(
    (b) =>
      b.boundaryKind !== 'gandanta_junction' &&
      b.stabilityAssessment === 'non_positive_margin_possible_boundary_exposure'
  );
  const gandantaDist =
    boundaryDistances.find((b) => b.boundaryKind === 'gandanta_junction')
      ?.nearestBoundaryDistanceDeg ?? null;
  const gandantaActive =
    Boolean(ascGandantaEv) ||
    ascProfile.sandhiAndTimeSensitivity.sandhiOrBoundaryRisk ||
    (gandantaDist !== null && gandantaDist <= 3.333333);

  const kpCusp1Sign = getStr(kpCusp1Ev, 'sign') ?? ascProfile.kpCusp1.sign ?? null;
  const frameSignSplit =
    Boolean(ascSign && kpCusp1Sign && ascSign.toLowerCase() !== kpCusp1Sign.toLowerCase());

  const ahD01Classifications: Q03AscendantConditionClassification[] = [];
  if (exactLongitudeDeg === null || !ascSign) {
    ahD01Classifications.push('indeterminate_condition');
  } else {
    if (anyCrossableUnderUncertainty || ascProfile.sandhiAndTimeSensitivity.sandhiOrBoundaryRisk) {
      ahD01Classifications.push('boundary_sensitive_condition');
    } else {
      ahD01Classifications.push('stable_positional_condition');
    }
    if (gandantaActive) {
      ahD01Classifications.push('applicable_junction_condition');
    }
    if (frameSignSplit || kpCusp1Sign !== null) {
      ahD01Classifications.push('method_dependent_condition');
    }
    if (
      ahD01Classifications.includes('boundary_sensitive_condition') &&
      ahD01Classifications.includes('applicable_junction_condition')
    ) {
      ahD01Classifications.push('mixed_positional_influences');
    }
  }

  const ahD01IndAudit = evaluateQ01EvidenceIndependence({
    k01Repo,
    evidenceIds: ahD01VedicEvIds,
    entityId: 'ascendant:Ascendant',
    indexId: Q03_AHI_IMD_ID,
    dimensionId: Q03_DIMENSION_TO_Q01_DIM_ID['AH-D01'],
  });
  independenceAudits.push(ahD01IndAudit);

  const marginCatalog = getQ03IndicatorCatalogEntry('ascendant_boundary_margin_deg')!;
  const classCatalog = getQ03IndicatorCatalogEntry('ascendant_positional_condition_class')!;

  const marginGate = evaluateQ01EligibilityGates({
    k01Repo,
    k03Authority,
    k05Interaction,
    candidate: buildQ03GateCandidate({
      catalogEntry: marginCatalog,
      entityRef: ASCENDANT_ENTITY_REF,
      evidenceIds: ahD01VedicEvIds,
      rawNumericPresent: nearestStructuralBoundaryDist !== null,
      strictNonProvisional,
      usagePolicyTier,
    }),
    throwOnUnregistered: false,
    throwOnInvariantViolation: false,
  }).audit;
  gatingAudits.push(marginGate);

  const ascNearestBoundary = boundaryDistances
    .filter((b) => b.boundaryKind !== 'gandanta_junction')
    .sort((a, b) => a.nearestBoundaryDistanceDeg - b.nearestBoundaryDistanceDeg)[0];

  const marginQir = buildQuantitativeIndicatorRecord({
    indexId: Q03_AHI_IMD_ID,
    dimensionId: Q03_DIMENSION_TO_Q01_DIM_ID['AH-D01'],
    spec: catalogToQ01Spec(marginCatalog),
    entityRef: ASCENDANT_ENTITY_REF,
    gatingAudit: marginGate,
    independenceAuditId: ahD01IndAudit.auditId,
    rawValue: nearestStructuralBoundaryDist,
    normalizationContext: {
      angleA: exactLongitudeDeg ?? undefined,
      angleB: ascNearestBoundary?.nearestBoundaryDeg ?? undefined,
      orbLimit: 15,
      provenanceNote:
        'Circular arc d(a,b) to nearest sign/nakshatra/pada boundary (AHL07: descriptive angular arc, not weakness).',
    },
    limitations: [
      'descriptive_angular_sensitivity_only_not_weakness',
      ...(angularUncertaintyEnvelopeDeg !== null
        ? [`uncertainty_envelope_u=${angularUncertaintyEnvelopeDeg}deg`]
        : ['no_explicit_uncertainty_envelope_supplied']),
    ],
  });

  const primaryClassOrdinal = ahD01Classifications.includes('indeterminate_condition')
    ? 1
    : ahD01Classifications.includes('boundary_sensitive_condition')
    ? 2
    : ahD01Classifications.includes('applicable_junction_condition')
    ? 3
    : 4;
  const classGate = evaluateQ01EligibilityGates({
    k01Repo,
    k03Authority,
    k05Interaction,
    candidate: buildQ03GateCandidate({
      catalogEntry: classCatalog,
      entityRef: ASCENDANT_ENTITY_REF,
      evidenceIds: ahD01VedicEvIds,
      rawNumericPresent: exactLongitudeDeg !== null,
      strictNonProvisional,
      usagePolicyTier,
    }),
    throwOnUnregistered: false,
    throwOnInvariantViolation: false,
  }).audit;
  gatingAudits.push(classGate);

  const classQir = buildQuantitativeIndicatorRecord({
    indexId: Q03_AHI_IMD_ID,
    dimensionId: Q03_DIMENSION_TO_Q01_DIM_ID['AH-D01'],
    spec: catalogToQ01Spec(classCatalog),
    entityRef: ASCENDANT_ENTITY_REF,
    gatingAudit: classGate,
    independenceAuditId: ahD01IndAudit.auditId,
    rawValue: ahD01Classifications[0] ?? 'indeterminate_condition',
    normalizationContext: {
      ordinalRank: primaryClassOrdinal,
      totalLevels: 4,
      categoryLabel: ahD01Classifications.join('|'),
    },
    limitations: ['non_cardinal_positional_classification_qi04'],
  });

  const ahD01Qirs = [marginQir, classQir];
  const ahD01DimRec: QuantitativeDimensionRecord = aggregateQ01Dimension({
    indexId: Q03_AHI_IMD_ID,
    dimensionId: Q03_DIMENSION_TO_Q01_DIM_ID['AH-D01'],
    entityId: 'ascendant:Ascendant',
    property: 'integrity',
    dimensionType: 'non_aggregatable',
    aggregationMethodId: 'A08',
    indicators: ahD01Qirs,
  });

  const ascendantPositionalCondition: Q03AscendantPositionalIntegrityDimension = {
    dimensionId: 'AH-D01',
    vectorSymbol: 'P',
    q01DimensionId: Q03_DIMENSION_TO_Q01_DIM_ID['AH-D01'],
    frame: 'vedic_lahiri',
    astronomicalCoordinates: {
      exactLongitudeDeg,
      sign: ascSign,
      signRelativeDegree,
      nakshatra,
      pada,
      signLord: ascSignLord,
      nakshatraLord: toSubjectName(nakshatraLord),
      kpSubLord: toSubjectName(kpSubLord),
    },
    boundaryDistances,
    classifications: ahD01Classifications,
    ascendantNonPlanetGuards: {
      shadbalaAssigned: false,
      combustionAssigned: false,
      retrogressionAssigned: false,
      planetaryWarAssigned: false,
      fabricatedDignityScoreAssigned: false,
      artificialNaisargikaBalaAssigned: false,
    },
    q01DimensionRecord: ahD01DimRec,
    q01IndicatorRecords: ahD01Qirs,
    gatingAudit: marginGate,
    trustCeiling: ahD01DimRec.trustCeiling,
    sourceEvidenceIds: ahD01VedicEvIds,
    limitations: [
      ...(exactLongitudeDeg === null ? ['Ascendant D1 longitude missing (AHL19 non-fabrication).'] : []),
      ...(frameSignSplit ? [`Vedic D1 Lagna (${ascSign}) differs from KP Cusp 1 (${kpCusp1Sign}).`] : []),
      ...(bhavaSandhiBoundaryDistanceDeg !== null
        ? [`Sripati Bhava 1 Sandhi circular distance=${bhavaSandhiBoundaryDistanceDeg}deg.`]
        : []),
      'Ascendant is a geometric anchor point, never a classical planet (AHL03).',
    ],
    empiricalStatus: 'not_validated',
  };

  // --------------------------------------------------------------------------
  // AH-D02: Lagnesh Condition (L) — consumes Q02 without scalar PHI (AHL02, AHL05, AHL20)
  // --------------------------------------------------------------------------
  const lagneshPlanet = ascSignLord;
  const lagneshCompact = lagneshPlanet
    ? q02View.classicalPlanetProfilesCompact[lagneshPlanet]
    : null;
  const lagneshFull = lagneshPlanet
    ? q02Result.expandedForensic.planetaryHealthProfiles[lagneshPlanet]
    : null;
  const lagneshEntityRef: EvidenceEntityRef = lagneshPlanet
    ? { type: 'planet', id: lagneshPlanet, name: lagneshPlanet }
    : ASCENDANT_ENTITY_REF;

  const compactDimRecord = (dimId: Q02DimensionId) =>
    lagneshCompact?.dimensionRecordsCompact.find((d) => d.dimensionId === dimId);

  const lagneshDimRefs: Record<Q02DimensionId, string | null> = {
    'PH-D01': compactDimRecord('PH-D01')
      ? `${lagneshPlanet}:PH-D01:${compactDimRecord('PH-D01')!.measurementState}`
      : null,
    'PH-D02': compactDimRecord('PH-D02')
      ? `${lagneshPlanet}:PH-D02:${compactDimRecord('PH-D02')!.measurementState}`
      : null,
    'PH-D03': compactDimRecord('PH-D03')
      ? `${lagneshPlanet}:PH-D03:${compactDimRecord('PH-D03')!.measurementState}`
      : null,
    'PH-D04': compactDimRecord('PH-D04')
      ? `${lagneshPlanet}:PH-D04:${compactDimRecord('PH-D04')!.measurementState}`
      : null,
    'PH-D05': compactDimRecord('PH-D05')
      ? `${lagneshPlanet}:PH-D05:${compactDimRecord('PH-D05')!.measurementState}`
      : null,
  };

  const bphsRatioRec = lagneshFull?.phD01IntrinsicCapacity.shadbala.bphs6_5Evaluation ?? null;
  const compactSbRatio = lagneshCompact?.shadbalaBphsVsModern.bphsUncappedRatio ?? null;
  const shadbalaMissing =
    compactDimRecord('PH-D01')?.measurementState === 'missing' ||
    bphsRatioRec?.measurementState === 'missing';
  const lagneshShadbalaRatio = shadbalaMissing
    ? null
    : bphsRatioRec?.canonicalUncappedRatio ?? compactSbRatio ?? null;
  const bphsThresholdMet: boolean | null = shadbalaMissing
    ? null
    : bphsRatioRec?.meetsThreshold ?? (compactSbRatio !== null ? compactSbRatio >= 1 : null);
  const surplusOrDeficitRupas = shadbalaMissing ? null : bphsRatioRec?.differenceRupas ?? null;

  const lagneshK01PlacementEv = lagneshPlanet
    ? pickBestEvidence(
        natalEv.filter(
          (e) =>
            e.frame === 'vedic_lahiri' &&
            e.subject.id === lagneshPlanet &&
            e.observation.code === 'VEDIC_D1_SIGN_HOUSE_PLACEMENT'
        )
      )
    : undefined;
  const lagneshK01DignityEv = lagneshPlanet
    ? pickBestEvidence(
        natalEv.filter(
          (e) =>
            e.frame === 'vedic_lahiri' &&
            e.subject.id === lagneshPlanet &&
            e.observation.code === 'VEDIC_D1_DIGNITY'
        )
      )
    : undefined;
  const lagneshK01ShadbalaEv = lagneshPlanet
    ? pickBestEvidence(
        natalEv.filter(
          (e) =>
            e.frame === 'vedic_lahiri' &&
            e.subject.id === lagneshPlanet &&
            (e.observation.code === 'CANONICAL_SHADBALA_STRENGTH' ||
              e.observation.code === 'SHADBALA_MAJOR_SIX_BALA')
        )
      )
    : undefined;

  const lagneshWholeSignHouse =
    lagneshFull?.phD02PositionalIntegrity.coordinateFrames.wholeSignD1.house ??
    getNum(lagneshK01PlacementEv, 'house') ??
    null;
  const lagneshChalitHouse =
    lagneshFull?.phD02PositionalIntegrity.coordinateFrames.bhavaChalit.house ?? null;
  const lagneshSign =
    lagneshFull?.phD02PositionalIntegrity.coordinateFrames.wholeSignD1.sign ??
    getStr(lagneshK01PlacementEv, 'sign') ??
    null;
  const lagneshDignityLabel =
    lagneshFull?.phD02PositionalIntegrity.d1Dignity.label ??
    getStr(lagneshK01DignityEv, 'dignity') ??
    null;
  const lagneshDispositorRaw =
    lagneshFull?.phD04DependencyIntegrity.directSignDispositor.subject ?? null;
  const lagneshDispositor = isClassicalPlanet(lagneshDispositorRaw) ? lagneshDispositorRaw : null;
  const lagneshP09 = lagneshPlanet ? k03Authority.functionalOrientationProfiles[lagneshPlanet] : undefined;
  const lagneshRuledHouses = lagneshP09?.directHouseLordships.ruledHouses ?? [];
  const otherGovernedHouses = lagneshRuledHouses.filter((h) => h !== 1);

  const ahD02EvIds = Array.from(
    new Set(
      [
        ...(lagneshCompact?.evidenceIds ?? []),
        lagneshK01PlacementEv?.evidenceId,
        lagneshK01DignityEv?.evidenceId,
        lagneshK01ShadbalaEv?.evidenceId,
      ]
        .filter((id): id is string => Boolean(id))
        .filter((id) => natalEvMap.get(id)?.frame === 'vedic_lahiri')
    )
  );
  ahD02EvIds.forEach((id) => allSourceEvidenceIds.add(id));

  const ahD02IndAudit = evaluateQ01EvidenceIndependence({
    k01Repo,
    evidenceIds: ahD02EvIds,
    entityId: lagneshPlanet ? `planet:${lagneshPlanet}` : 'ascendant:Ascendant',
    indexId: Q03_AHI_IMD_ID,
    dimensionId: Q03_DIMENSION_TO_Q01_DIM_ID['AH-D02'],
  });
  independenceAudits.push(ahD02IndAudit);

  const lagShadbalaCat = getQ03IndicatorCatalogEntry('lagnesh_shadbala_requirement_ratio')!;
  const lagLinkCat = getQ03IndicatorCatalogEntry('lagnesh_q02_vector_profile_link')!;

  const lagSbEvIds = lagneshK01ShadbalaEv ? [lagneshK01ShadbalaEv.evidenceId] : [];
  const lagSbGate = evaluateQ01EligibilityGates({
    k01Repo,
    k03Authority,
    k05Interaction,
    candidate: buildQ03GateCandidate({
      catalogEntry: lagShadbalaCat,
      entityRef: lagneshEntityRef,
      evidenceIds: lagSbEvIds,
      rawNumericPresent:
        !shadbalaMissing &&
        bphsRatioRec?.totalRupas !== null &&
        bphsRatioRec?.totalRupas !== undefined,
      strictNonProvisional,
      usagePolicyTier,
    }),
    throwOnUnregistered: false,
    throwOnInvariantViolation: false,
  }).audit;
  gatingAudits.push(lagSbGate);

  const lagSbQir = buildQuantitativeIndicatorRecord({
    indexId: Q03_AHI_IMD_ID,
    dimensionId: Q03_DIMENSION_TO_Q01_DIM_ID['AH-D02'],
    spec: catalogToQ01Spec(lagShadbalaCat),
    entityRef: lagneshEntityRef,
    gatingAudit: lagSbGate,
    independenceAuditId: ahD02IndAudit.auditId,
    rawValue: shadbalaMissing ? null : bphsRatioRec?.totalRupas ?? null,
    normalizationContext: {
      threshold: bphsRatioRec?.requiredRupas ?? 5.0,
      minValue: 0,
      clampBounds: null,
      provenanceNote:
        'Lagnesh Q02 canonical uncapped Shadbala ratio (AHL05: missing Shadbala never substituted by BAV/Vimshopaka).',
    },
    limitations: [
      'ig_bhavabala_lagnesh_overlap_tracked',
      ...(lagneshShadbalaRatio === null ? ['missing_lagnesh_shadbala_not_substituted_ahl05'] : []),
    ],
  });

  const lagPosEvIds = [lagneshK01PlacementEv?.evidenceId, lagneshK01DignityEv?.evidenceId].filter(
    (id): id is string => Boolean(id)
  );
  const lagLinkGate = evaluateQ01EligibilityGates({
    k01Repo,
    k03Authority,
    k05Interaction,
    candidate: buildQ03GateCandidate({
      catalogEntry: lagLinkCat,
      entityRef: lagneshEntityRef,
      evidenceIds: lagPosEvIds,
      rawNumericPresent: lagneshPlanet !== null,
      strictNonProvisional,
      usagePolicyTier,
    }),
    throwOnUnregistered: false,
    throwOnInvariantViolation: false,
  }).audit;
  gatingAudits.push(lagLinkGate);

  const lagLinkQir = buildQuantitativeIndicatorRecord({
    indexId: Q03_AHI_IMD_ID,
    dimensionId: Q03_DIMENSION_TO_Q01_DIM_ID['AH-D02'],
    spec: catalogToQ01Spec(lagLinkCat),
    entityRef: lagneshEntityRef,
    gatingAudit: lagLinkGate,
    independenceAuditId: ahD02IndAudit.auditId,
    rawValue: lagneshPlanet ? true : 'indeterminate',
    limitations: ['non_scalar_q02_vector_bridge_canonicalCompositePhi_null'],
  });

  const ahD02Qirs = [lagSbQir, lagLinkQir];
  const ahD02DimRec = aggregateQ01Dimension({
    indexId: Q03_AHI_IMD_ID,
    dimensionId: Q03_DIMENSION_TO_Q01_DIM_ID['AH-D02'],
    entityId: lagneshPlanet ? `planet:${lagneshPlanet}` : 'ascendant:Ascendant',
    property: 'capacity',
    dimensionType: 'non_aggregatable',
    aggregationMethodId: 'A08',
    indicators: ahD02Qirs,
  });

  const lagHasResidualConstraint =
    (lagneshCompact?.modificationsAndChannelsCompact.residualConstraints.length ?? 0) > 0 ||
    bphsThresholdMet === false ||
    lagneshDignityLabel?.toLowerCase().includes('debilitat') === true;
  const lagIsStrong = bphsThresholdMet === true && !lagHasResidualConstraint;
  const ascIsBoundaryConstrained =
    ahD01Classifications.includes('boundary_sensitive_condition') ||
    ahD01Classifications.includes('applicable_junction_condition');

  const lagneshClassifications: Q03LagneshConditionRelationClass[] = [];
  if (!lagneshPlanet) {
    lagneshClassifications.push('indeterminate_lagnesh_condition');
  } else if (lagIsStrong && !ascIsBoundaryConstrained) {
    lagneshClassifications.push('strong_lagnesh_with_independently_supported_ascendant');
  } else if (lagIsStrong && ascIsBoundaryConstrained) {
    lagneshClassifications.push('strong_lagnesh_with_constrained_ascendant');
  } else if (lagHasResidualConstraint && !ascIsBoundaryConstrained) {
    lagneshClassifications.push('constrained_lagnesh_with_independently_supported_ascendant');
  } else if (lagHasResidualConstraint && ascIsBoundaryConstrained) {
    lagneshClassifications.push('constrained_lagnesh_with_compounded_foundational_constraints');
  } else {
    lagneshClassifications.push('mixed_lagnesh_condition');
  }

  const lagVerificationStatus: PropagatedTrustLevel | 'unavailable' =
    lagneshCompact?.dependabilityCompact.strictCeiling && !strictNonProvisional
      ? lagneshCompact.dependabilityCompact.comprehensiveCeiling
      : lagneshCompact?.dependabilityCompact.strictCeiling ?? 'unavailable';

  const lagneshCondition: Q03LagneshConditionDimension = {
    dimensionId: 'AH-D02',
    vectorSymbol: 'L',
    q01DimensionId: Q03_DIMENSION_TO_Q01_DIM_ID['AH-D02'],
    ascendantSign: ascSign,
    lagneshPlanet,
    governanceRuleConvention: 'parashari_d1_whole_sign_bhavesha_canonical',
    chartFrame: 'vedic_lahiri',
    alternativeRulershipConventions: ['scorpio_ketu_co_lord_excluded_from_classical_7', 'aquarius_rahu_co_lord_excluded_from_classical_7'],
    q02LagneshProfileRef: {
      planet: lagneshPlanet,
      q02IndexId: 'q02_phi_v1',
      canonicalCompositePhi: null,
      dimensionRefs: lagneshDimRefs,
      capacityUncappedRatio: lagneshShadbalaRatio,
      bphsThresholdMet,
      surplusOrDeficitRupas: surplusOrDeficitRupas !== null ? round6(surplusOrDeficitRupas) : null,
      verificationStatus: lagVerificationStatus,
      missingShadbalaNotSubstituted: true,
    },
    structuralContext: {
      wholeSignHouse: lagneshWholeSignHouse,
      bhavaChalitHouse: lagneshChalitHouse,
      sign: lagneshSign,
      dignityLabel: lagneshDignityLabel,
      dispositor: lagneshDispositor,
      otherGovernedHouses,
      additionalGovernanceAsAuthorityContextOnly: true,
    },
    lagneshConditionClassifications: lagneshClassifications,
    q01DimensionRecord: ahD02DimRec,
    q01IndicatorRecords: ahD02Qirs,
    gatingAudit: lagSbGate,
    trustCeiling: ahD02DimRec.trustCeiling,
    sourceEvidenceIds: ahD02EvIds,
    limitations: [
      'Lagnesh health remains distinct from Ascendant point health (AHL02).',
      'Q02 consumed via PH-D01..PH-D05 vectors with canonicalCompositePhi=null (AHL20).',
      ...(otherGovernedHouses.length > 0
        ? [`Lagnesh also governs H${otherGovernedHouses.join(', H')} (authority context, not automatic bonus/penalty).`]
        : []),
    ],
    empiricalStatus: 'not_validated',
  };

  // --------------------------------------------------------------------------
  // AH-D03: First-House Structural Condition (H) — consumes K06 H1 + Bhavabala + SAV
  // --------------------------------------------------------------------------
  const h1Record = k06Structural.natalStructuralSignature.houseArchitecture.houseRecords.find(
    (r) => r.houseNumber === 1
  );

  // Frame-separated H1 occupants
  const wholeSignOccupants = natalEv
    .filter(
      (e) =>
        e.frame === 'vedic_lahiri' &&
        e.observation.code === 'VEDIC_D1_SIGN_HOUSE_PLACEMENT' &&
        e.subject.id !== 'Ascendant' &&
        getNum(e, 'house') === 1
    )
    .map((e) => e.subject.id as PlanetaryStateSubjectName)
    .filter((v, idx, arr) => arr.indexOf(v) === idx);

  const bhavaChalitOccupants = natalEv
    .filter(
      (e) =>
        e.frame === 'bhava_chalit' &&
        e.observation.code === 'BHAVA_CHALIT_HOUSE_PLACEMENT' &&
        e.subject.id !== 'Ascendant' &&
        getNum(e, 'chalit_house') === 1
    )
    .map((e) => e.subject.id as PlanetaryStateSubjectName)
    .filter((v, idx, arr) => arr.indexOf(v) === idx);

  const kpPlacidusOccupants = natalEv
    .filter(
      (e) =>
        e.frame === 'kp_placidus' &&
        e.observation.code === 'KP_PLACIDUS_HOUSE_PLACEMENT' &&
        e.subject.id !== 'Ascendant' &&
        getNum(e, 'kp_house') === 1
    )
    .map((e) => e.subject.id as PlanetaryStateSubjectName)
    .filter((v, idx, arr) => arr.indexOf(v) === idx);

  const kpCusp2Ev = pickBestEvidence(
    natalEv.filter(
      (e) =>
        e.frame === 'kp_placidus' &&
        e.observation.code === 'KP_PLACIDUS_CUSP_LONGITUDE' &&
        (e.subject.id === 'KP_Cusp_2' || getNum(e, 'house') === 2)
    )
  );

  // Bhavabala H1 (Canonical Sripati vs AstroWay Placidus Midpoint)
  const canBbH1Ev = pickBestEvidence(
    natalEv.filter(
      (e) =>
        e.frame === 'vedic_lahiri' &&
        e.observation.code === 'CANONICAL_BHAVABALA_STRENGTH' &&
        (e.subject.id === 'H1' || getNum(e, 'house') === 1)
    )
  );
  const provBbH1Ev = pickBestEvidence(
    natalEv.filter(
      (e) =>
        e.frame === 'vedic_lahiri' &&
        e.observation.code === 'BHAVABALA_HOUSE_STRENGTH' &&
        (e.subject.id === 'H1' || getNum(e, 'house') === 1)
    )
  );
  const primaryBbEv = canBbH1Ev ?? provBbH1Ev;

  const canBbH1Summary = options.canonicalBhavabala?.canonical.byHouse[1] ?? null;
  const awBbH1Summary =
    options.canonicalBhavabala?.astroWayPlacidusMidpointComparison?.byHouse[1] ?? null;
  const swingSpec = options.canonicalBhavabala?.sripatiVsAstroWayHouse1Swing ?? null;

  const bbTotalVirupas =
    canBbH1Summary?.totalVirupas ?? getNum(primaryBbEv, 'total_virupas') ?? null;
  const bbAdhipatiVirupas =
    canBbH1Summary?.components.bhavadhipatiVirupas ??
    getNum(primaryBbEv, 'bhavadhipati_bala') ??
    null;
  const bbDigVirupas =
    canBbH1Summary?.components.bhavaDigVirupas ?? getNum(primaryBbEv, 'bhava_dig_bala') ?? null;
  const bbDrishtiVirupas =
    canBbH1Summary?.components.bhavaDrishtiVirupas ??
    getNum(primaryBbEv, 'bhava_drishti_bala') ??
    null;

  const awTotalVirupas =
    awBbH1Summary?.totalVirupas ?? getNum(provBbH1Ev, 'total_virupas') ?? null;
  const awAdhipatiVirupas =
    awBbH1Summary?.components.bhavadhipatiVirupas ??
    getNum(provBbH1Ev, 'bhavadhipati_bala') ??
    null;

  const bhavadhipatiSwingVirupas =
    swingSpec?.bhavadhipatiSwingVirupas ??
    (bbAdhipatiVirupas !== null && awAdhipatiVirupas !== null
      ? round6(bbAdhipatiVirupas - awAdhipatiVirupas)
      : null);
  const totalSwingVirupas =
    swingSpec?.totalSwingVirupas ??
    (bbTotalVirupas !== null && awTotalVirupas !== null
      ? round6(bbTotalVirupas - awTotalVirupas)
      : null);

  const providerDisagreementDetected =
    Boolean(swingSpec && Math.abs(swingSpec.totalSwingVirupas ?? 0) > 1) ||
    Boolean(totalSwingVirupas !== null && Math.abs(totalSwingVirupas) > 1);

  const bhavabalaDualSystemComparison: Q03BhavabalaDualSystemComparison = {
    sripatiTotalVirupas: bbTotalVirupas,
    sripatiBhavadhipatiLord:
      swingSpec?.sripatiBhavadhipatiLord ??
      canBbH1Summary?.houseLord ??
      getStr(canBbH1Ev, 'house_lord') ??
      lagneshPlanet,
    sripatiBhavadhipatiVirupas: bbAdhipatiVirupas,
    astroWayTotalVirupas: awTotalVirupas,
    astroWayBhavadhipatiLord:
      swingSpec?.astroWayBhavadhipatiLord ?? awBbH1Summary?.houseLord ?? null,
    astroWayBhavadhipatiVirupas: awAdhipatiVirupas,
    bhavadhipatiSwingVirupas,
    totalSwingVirupas,
    disagreementDetected: providerDisagreementDetected,
    note:
      swingSpec?.note ??
      (providerDisagreementDetected
        ? `Sripati H1 Bhavabala (${bbTotalVirupas?.toFixed(2) ?? 'N/A'}V) differs from AstroWay Placidus midpoint (${awTotalVirupas?.toFixed(2) ?? 'N/A'}V); never averaged (Issue #1/#6).`
        : 'Sripati H1 Bhavabala tracked without averaging against alternative house systems.'),
  };

  // Rank H1 across all 12 houses using canonical or provider Bhavabala evidence
  const houseTotals: Array<{ house: number; virupas: number }> = [];
  for (let h = 1; h <= 12; h++) {
    const hVal =
      options.canonicalBhavabala?.canonical.byHouse[
        h as keyof typeof options.canonicalBhavabala.canonical.byHouse
      ]?.totalVirupas ??
      getNum(
        pickBestEvidence(
          natalEv.filter(
            (e) =>
              e.frame === 'vedic_lahiri' &&
              (e.observation.code === 'CANONICAL_BHAVABALA_STRENGTH' ||
                e.observation.code === 'BHAVABALA_HOUSE_STRENGTH') &&
              (e.subject.id === `H${h}` || getNum(e, 'house') === h)
          )
        ),
        'total_virupas'
      );
    if (hVal !== null) houseTotals.push({ house: h, virupas: hVal });
  }
  houseTotals.sort((a, b) => b.virupas - a.virupas || a.house - b.house);
  const h1RankIndex = houseTotals.findIndex((x) => x.house === 1);
  const relativeHouseCapacityRankAmong12Houses =
    houseTotals.length === 12 && h1RankIndex >= 0 ? h1RankIndex + 1 : null;

  const missingBbComponentsStr = getStr(canBbH1Ev, 'missing_or_blocked_components');
  const missingBbComponents =
    canBbH1Summary?.missingOrBlockedComponents ??
    (missingBbComponentsStr && missingBbComponentsStr !== 'none'
      ? missingBbComponentsStr.split(',')
      : []);

  const bhavabalaContract: Q03FirstHouseBhavabalaContract = {
    available: bbTotalVirupas !== null,
    totalVirupas: bbTotalVirupas,
    bhavadhipatiBalaVirupas: bbAdhipatiVirupas,
    bhavaDigBalaVirupas: bbDigVirupas,
    bhavaDrishtiBalaVirupas: bbDrishtiVirupas,
    source: canBbH1Ev || canBbH1Summary ? 'canonical_strength_engine' : provBbH1Ev ? 'provider_observation' : 'unavailable',
    calculationConvention:
      canBbH1Summary?.totalVirupasRecord.conventionId ??
      getStr(primaryBbEv, 'convention_id') ??
      (provBbH1Ev ? 'PROVIDER_BHAVABALA_PLACIDUS_MIDPOINT' : null),
    componentVerification: primaryBbEv?.verification.propagatedTrust ?? (canBbH1Summary ? 'provisional' : 'unavailable'),
    providerDisagreementDetected,
    missingComponents: missingBbComponents,
    issueRegisterRefs: ['Issue_#1', 'Issue_#6'],
    relativeHouseCapacityRankAmong12Houses,
    isRelativeCapacityNotAbsoluteHealth: true,
    arbitraryThresholdOr0To100Blocked: true,
    lagneshOverlapGroupId: 'IG_BHAVABALA_LAGNESH_OVERLAP',
    lagneshOverlapDeduplicated: true,
    sourceEvidenceIds: [canBbH1Ev?.evidenceId, provBbH1Ev?.evidenceId].filter((id): id is string =>
      Boolean(id)
    ),
  };

  // Occupants across Whole Sign, Bhava Chalit, KP Placidus (preserving polarity guards)
  const allH1OccupantNames = Array.from(
    new Set([...wholeSignOccupants, ...bhavaChalitOccupants, ...kpPlacidusOccupants])
  );
  const h1Occupants: Q03FirstHouseOccupantRecord[] = allH1OccupantNames.map((planet) => {
    const degEv = pickBestEvidence(
      natalEv.filter(
        (e) =>
          e.frame === 'vedic_lahiri' &&
          e.subject.id === planet &&
          e.observation.code === 'VEDIC_D1_PLANET_LONGITUDE'
      )
    );
    const posEv = pickBestEvidence(
      natalEv.filter(
        (e) =>
          e.frame === 'vedic_lahiri' &&
          e.subject.id === planet &&
          e.observation.code === 'VEDIC_D1_SIGN_HOUSE_PLACEMENT'
      )
    );
    const p09 = k03Authority.functionalOrientationProfiles[planet];
    const pml = k05Interaction.stateTransitions.byEntityId[`planet:${planet}`];
    const mods = pml?.modificationHistory ?? [];
    const supports: string[] = [];
    const constraints: string[] = [];

    if (p09?.yogakaraka) supports.push('k03_yogakaraka_functional_role');
    else if (p09?.functionalBenefic) supports.push('k03_functional_benefic_role');
    if (p09?.functionalMalefic) constraints.push('k03_functional_malefic_role');
    if (p09?.conditionalMaraka) constraints.push('k03_conditional_maraka_context');
    if (pml?.resultingState.operating_condition.qualitativeClass.includes('afflicted')) {
      constraints.push(`k05_operating_${pml.resultingState.operating_condition.qualitativeClass}`);
    }
    const q02P = isClassicalPlanet(planet) ? q02View.classicalPlanetProfilesCompact[planet] : null;
    if (q02P) {
      for (const rc of q02P.modificationsAndChannelsCompact.residualConstraints) {
        constraints.push(`q02_residual_${rc}`);
      }
    }

    const relDisp =
      lagneshPlanet && planet === lagneshPlanet
        ? 'self_lagnesh'
        : k04Relational.nig.edgesById
        ? (() => {
            const pNode = `planet:${planet}`;
            const lNode = lagneshPlanet ? `planet:${lagneshPlanet}` : '';
            if (!lNode) return null;
            const d1Edges = (k04Relational.nig.edgeIdsByFrame['vedic_lahiri'] ?? [])
              .map((id) => k04Relational.nig.edgesById[id])
              .filter(Boolean);
            const rels = d1Edges
              .filter(
                (e) =>
                  (e.sourceEntityId === pNode && e.targetEntityId === lNode) ||
                  (e.sourceEntityId === lNode && e.targetEntityId === pNode)
              )
              .map((e) => e.relationshipType);
            return rels.length > 0 ? rels.join(',') : 'co_present_or_distinct';
          })()
        : null;

    return {
      planet,
      exactLongitudeDeg: getNum(degEv, 'longitude_deg'),
      sign: getStr(degEv, 'sign') ?? getStr(posEv, 'sign'),
      wholeSignOccupied: wholeSignOccupants.includes(planet),
      bhavaChalitOccupied: bhavaChalitOccupants.includes(planet),
      kpPlacidusOccupied: kpPlacidusOccupants.includes(planet),
      functionalRole: p09?.role ?? null,
      relationshipToLagnesh: relDisp,
      supportingMechanisms: Array.from(new Set(supports)),
      constrainingMechanisms: Array.from(new Set(constraints)),
      modificationHistoryRefs: mods.map((m) => m.modificationId),
      phiNotAutoPositiveAhi: true,
      sourceEvidenceIds: [degEv?.evidenceId, posEv?.evidenceId].filter((x): x is string =>
        Boolean(x)
      ),
    };
  });

  // Aspects onto House 1 / Ascendant from NIG
  const d1Edges = (k04Relational.nig.edgeIdsByFrame['vedic_lahiri'] ?? [])
    .map((id) => k04Relational.nig.edgesById[id])
    .filter((e): e is NonNullable<typeof e> => Boolean(e));

  const h1Aspects: Q03FirstHouseAspectRecord[] = d1Edges
    .filter(
      (e) =>
        (e.relationshipType === 'parashari_house_drishti' &&
          e.targetEntityId === 'house:vedic_lahiri:H1') ||
        (e.relationshipType === 'parashari_graha_drishti' &&
          e.targetEntityId === 'ascendant:Ascendant')
    )
    .map((e) => {
      const srcPlanet = e.sourceEntityId.replace(/^planet:/, '') as PlanetaryStateSubjectName;
      const target = e.targetEntityId === 'ascendant:Ascendant' ? 'Ascendant' : 'House_1';
      const p09 = k03Authority.functionalOrientationProfiles[srcPlanet];
      const pml = k05Interaction.stateTransitions.byEntityId[e.sourceEntityId];
      const srcLonEv = pickBestEvidence(
        natalEv.filter(
          (ev) =>
            ev.frame === 'vedic_lahiri' &&
            ev.subject.id === srcPlanet &&
            ev.observation.code === 'VEDIC_D1_PLANET_LONGITUDE'
        )
      );
      const srcLon = getNum(srcLonEv, 'longitude_deg');
      const sepDeg =
        srcLon !== null && exactLongitudeDeg !== null
          ? round6(shortestCircularArcDeg(srcLon, exactLongitudeDeg))
          : null;
      const qualState: 'true' | 'false' | 'indeterminate' =
        e.qualificationStatus === 'blocked'
          ? 'false'
          : e.qualificationStatus === 'provisional'
          ? 'indeterminate'
          : 'true';

      return {
        sourcePlanet: srcPlanet,
        target,
        aspectType: String(e.attributes.aspectType ?? e.relationshipType),
        methodology: e.methodology,
        exactAngularSeparationDeg: sepDeg,
        qualificationState: qualState,
        direction: target === 'Ascendant' ? 'planet_to_ascendant' : 'planet_to_h1',
        targetProperty:
          p09?.functionalBenefic || p09?.yogakaraka
            ? 'functional_support_qualified'
            : p09?.functionalMalefic
            ? 'functional_constraint_qualified'
            : 'structural_influence_qualified',
        sourceConditionSummary: `${srcPlanet}: role=${p09?.role ?? 'unknown'}, state=${pml?.resultingState.operating_condition.qualitativeClass ?? 'observed'}`,
        applicableModificationRefs:
          pml?.modificationHistory.map((m) => m.modificationId) ?? [],
        evidenceLineageIds: [...e.originalEvidenceIds],
      };
    });

  // First-house Ashtakavarga (SAV on H1 + Lagnesh BAV in Ascendant Sign)
  const savH1Ev = pickBestEvidence(
    natalEv.filter(
      (e) =>
        e.frame === 'vedic_lahiri' &&
        e.observation.code === 'ASHTAKAVARGA_SARVA_SAV_SIGN' &&
        (e.subject.id === 'H1' || getNum(e, 'house') === 1)
    )
  );
  const lagneshBavEv = lagneshPlanet
    ? pickBestEvidence(
        natalEv.filter(
          (e) =>
            e.frame === 'vedic_lahiri' &&
            e.observation.code === 'ASHTAKAVARGA_BHINNA_BAV' &&
            e.subject.id === lagneshPlanet
        )
      )
    : undefined;
  const savBindus = getNum(savH1Ev, 'sav_bindus');
  const lagneshBavBindus =
    ascSign && lagneshBavEv ? getNum(lagneshBavEv, `bav_${ascSign.toLowerCase()}`) : null;

  const h1Ashtakavarga: Q03FirstHouseAshtakavargaRecord = {
    savBindus,
    lagneshBavBindus,
    ascendantContributionIncluded: null,
    signMapped: ascSign,
    reductionConvention: null,
    bavSavOverlapGroupId: 'IG_BAV_SAV_OVERLAP',
    bavSavDeduplicated: true,
    sourceVerification: savH1Ev?.verification.propagatedTrust ?? 'unavailable',
    sourceEvidenceIds: [savH1Ev?.evidenceId, lagneshBavEv?.evidenceId].filter(
      (id): id is string => Boolean(id)
    ),
  };

  const ahD03EvIds = Array.from(
    new Set(
      [
        ...(h1Record?.facets.capacity.evidenceRefs ?? []),
        ...bhavabalaContract.sourceEvidenceIds,
        ...h1Ashtakavarga.sourceEvidenceIds,
        ...h1Occupants.flatMap((o) => o.sourceEvidenceIds),
      ]
        .filter((id): id is string => Boolean(id))
        .filter((id) => natalEvMap.get(id)?.frame === 'vedic_lahiri')
    )
  );
  ahD03EvIds.forEach((id) => allSourceEvidenceIds.add(id));

  const ahD03IndAudit = evaluateQ01EvidenceIndependence({
    k01Repo,
    evidenceIds: ahD03EvIds,
    entityId: 'ascendant:Ascendant',
    indexId: Q03_AHI_IMD_ID,
    dimensionId: Q03_DIMENSION_TO_Q01_DIM_ID['AH-D03'],
  });
  independenceAudits.push(ahD03IndAudit);

  const bbCat = getQ03IndicatorCatalogEntry('first_house_bhavabala_virupas_lineage')!;
  const savCat = getQ03IndicatorCatalogEntry('first_house_ashtakavarga_sav_bindus')!;
  const occCat = getQ03IndicatorCatalogEntry('first_house_occupancy_and_aspect_qualification')!;

  const bbGate = evaluateQ01EligibilityGates({
    k01Repo,
    k03Authority,
    k05Interaction,
    candidate: buildQ03GateCandidate({
      catalogEntry: bbCat,
      entityRef: ASCENDANT_ENTITY_REF,
      evidenceIds: bhavabalaContract.sourceEvidenceIds,
      rawNumericPresent: bbTotalVirupas !== null,
      strictNonProvisional,
      usagePolicyTier,
    }),
    throwOnUnregistered: false,
    throwOnInvariantViolation: false,
  }).audit;
  gatingAudits.push(bbGate);

  const bbQir = buildQuantitativeIndicatorRecord({
    indexId: Q03_AHI_IMD_ID,
    dimensionId: Q03_DIMENSION_TO_Q01_DIM_ID['AH-D03'],
    spec: catalogToQ01Spec(bbCat),
    entityRef: ASCENDANT_ENTITY_REF,
    gatingAudit: bbGate,
    independenceAuditId: ahD03IndAudit.auditId,
    rawValue: bbTotalVirupas,
    normalizationContext: {
      threshold: 390,
      minValue: 0,
      clampBounds: null,
      provenanceNote: 'H1 Bhavabala Virupas divided by reference 390V (descriptive relative capacity, Issue #1/#6).',
    },
    limitations: [
      'is_relative_capacity_not_absolute_health_ahl04',
      'ig_bhavabala_lagnesh_overlap',
      ...(providerDisagreementDetected ? ['issue_1_sripati_vs_astroway_swing_detected'] : []),
    ],
  });

  const savGate = evaluateQ01EligibilityGates({
    k01Repo,
    k03Authority,
    k05Interaction,
    candidate: buildQ03GateCandidate({
      catalogEntry: savCat,
      entityRef: ASCENDANT_ENTITY_REF,
      evidenceIds: savH1Ev ? [savH1Ev.evidenceId] : [],
      rawNumericPresent: savBindus !== null,
      strictNonProvisional,
      usagePolicyTier,
    }),
    throwOnUnregistered: false,
    throwOnInvariantViolation: false,
  }).audit;
  gatingAudits.push(savGate);

  const savQir = buildQuantitativeIndicatorRecord({
    indexId: Q03_AHI_IMD_ID,
    dimensionId: Q03_DIMENSION_TO_Q01_DIM_ID['AH-D03'],
    spec: catalogToQ01Spec(savCat),
    entityRef: ASCENDANT_ENTITY_REF,
    gatingAudit: savGate,
    independenceAuditId: ahD03IndAudit.auditId,
    rawValue: savBindus,
    normalizationContext: {
      midpoint: 28,
      halfSpan: 14,
      provenanceNote: 'House 1 SAV bindus centered around classical 28-bindu neutral midpoint.',
    },
    limitations: ['ig_bav_sav_overlap'],
  });

  const occVedicEvIds = h1Occupants
    .flatMap((o) => o.sourceEvidenceIds)
    .filter((id) => natalEvMap.get(id)?.frame === 'vedic_lahiri');
  const occGate = evaluateQ01EligibilityGates({
    k01Repo,
    k03Authority,
    k05Interaction,
    candidate: buildQ03GateCandidate({
      catalogEntry: occCat,
      entityRef: ASCENDANT_ENTITY_REF,
      evidenceIds: occVedicEvIds.length > 0 ? occVedicEvIds : ahD01VedicEvIds,
      rawNumericPresent: h1Occupants.length > 0 || h1Aspects.length > 0 || ahD01VedicEvIds.length > 0,
      strictNonProvisional,
      usagePolicyTier,
    }),
    throwOnUnregistered: false,
    throwOnInvariantViolation: false,
  }).audit;
  gatingAudits.push(occGate);

  const occQir = buildQuantitativeIndicatorRecord({
    indexId: Q03_AHI_IMD_ID,
    dimensionId: Q03_DIMENSION_TO_Q01_DIM_ID['AH-D03'],
    spec: catalogToQ01Spec(occCat),
    entityRef: ASCENDANT_ENTITY_REF,
    gatingAudit: occGate,
    independenceAuditId: ahD03IndAudit.auditId,
    rawValue: h1Occupants.length > 0 || h1Aspects.length > 0 ? true : 'indeterminate',
    limitations: ['whole_sign_vs_chalit_vs_kp_frames_isolated_ahl06'],
  });

  const ahD03Qirs = [bbQir, savQir, occQir];
  const ahD03DimRec = aggregateQ01Dimension({
    indexId: Q03_AHI_IMD_ID,
    dimensionId: Q03_DIMENSION_TO_Q01_DIM_ID['AH-D03'],
    entityId: 'ascendant:Ascendant',
    property: 'integrity',
    dimensionType: 'non_aggregatable',
    aggregationMethodId: 'A08',
    indicators: ahD03Qirs,
  });

  const firstHouseStructuralCondition: Q03FirstHouseStructuralDimension = {
    dimensionId: 'AH-D03',
    vectorSymbol: 'H',
    q01DimensionId: Q03_DIMENSION_TO_Q01_DIM_ID['AH-D03'],
    k06HouseStructuralRecordRef: h1Record?.houseEntityId ?? 'house:vedic_lahiri:H1',
    frameSeparation: {
      wholeSignLord: lagneshPlanet,
      wholeSignOccupants,
      bhavaChalitOccupants,
      sripatiHouse1Range: {
        startDeg: getNum(sripatiH1Ev, 'bhava_sandhi_start_deg'),
        madhyaDeg: getNum(sripatiH1Ev, 'bhava_madhya_deg'),
        endDeg: getNum(sripatiH1Ev, 'bhava_sandhi_end_deg'),
      },
      kpPlacidusHouse1Range: {
        cusp1Deg: getNum(kpCusp1Ev, 'longitude_deg'),
        cusp2Deg: getNum(kpCusp2Ev, 'longitude_deg'),
      },
      kpPlacidusOccupants,
    },
    bhavabala: bhavabalaContract,
    occupants: h1Occupants,
    aspects: h1Aspects,
    ashtakavarga: h1Ashtakavarga,
    q01DimensionRecord: ahD03DimRec,
    q01IndicatorRecords: ahD03Qirs,
    gatingAudit: bbGate,
    trustCeiling: ahD03DimRec.trustCeiling,
    sourceEvidenceIds: ahD03EvIds,
    limitations: [
      ...(bhavabalaContract.available ? [] : ['H1 Bhavabala unavailable (AHL19).']),
      ...(savBindus === null ? ['H1 SAV bindus unavailable (AHL19).'] : []),
      ...(providerDisagreementDetected ? [bhavabalaDualSystemComparison.note] : []),
    ],
    empiricalStatus: 'not_validated',
  };

  // --------------------------------------------------------------------------
  // AH-D04: Ascendant-Lagnesh Alignment (R) — 7 alignment axes & pathway records
  // --------------------------------------------------------------------------
  const lagneshOccupiesFirstHouseWholeSign = lagneshPlanet
    ? lagneshWholeSignHouse !== null
      ? lagneshWholeSignHouse === 1
      : wholeSignOccupants.includes(lagneshPlanet)
    : null;
  const lagneshOccupiesFirstHouseChalit = lagneshPlanet
    ? bhavaChalitOccupants.length > 0 || sripatiH1Ev !== undefined
      ? bhavaChalitOccupants.includes(lagneshPlanet)
      : null
    : null;

  const lagneshAspectToH1 = lagneshPlanet
    ? h1Aspects.find((a) => a.sourcePlanet === lagneshPlanet) ?? null
    : null;
  const lagneshAspectsFirstHouseOrAscendant: 'true' | 'false' | 'indeterminate' = !lagneshPlanet
    ? 'indeterminate'
    : lagneshOccupiesFirstHouseWholeSign === true
    ? 'false'
    : lagneshAspectToH1
    ? lagneshAspectToH1.qualificationState
    : 'false';

  const parivartanaEv = lagneshPlanet
    ? natalEv.filter(
        (e) =>
          e.frame === 'vedic_lahiri' &&
          (e.observation.code === 'PARIVARTANA_MUTUAL_EXCHANGE' ||
            e.observation.code === 'MODIFIER_PARIVARTANA_EXCHANGE') &&
          (e.subject.id === lagneshPlanet ||
            e.relatedEntities.some((rel) => rel.id === lagneshPlanet))
      )
    : [];
  const parivartanaExchangeDetected =
    parivartanaEv.length > 0 ||
    k05Interaction.configurationIntegrityRecords.some(
      (c) =>
        c.configurationType === 'parivartana_exchange' &&
        c.qualification.result !== false &&
        lagneshPlanet !== null &&
        c.participantCondition.participants.some((p) => p.entityId === `planet:${lagneshPlanet}`)
    );

  const ascDispChain =
    k04Relational.dispositorAnalysis.frames['vedic_lahiri']?.subjectProfiles['Ascendant']
      ?.properties.depth.chainPathEntityIds ?? [];
  const sharedDispositorChainRefs = [...ascDispChain];

  const alignmentPathways: Q03FoundationalPathwayRecord[] = [];
  const directSupportMechanisms: string[] = [];
  const indirectSupportMechanisms: string[] = [];
  const qualifiedConstraints: string[] = [];

  const pushPathway = (p: Q03FoundationalPathwayRecord) => {
    alignmentPathways.push(p);
  };

  // 1. Mutual visibility (occupation or aspect)
  if (lagneshOccupiesFirstHouseWholeSign === true) {
    directSupportMechanisms.push(`lagnesh_${lagneshPlanet}_occupies_H1_whole_sign`);
    pushPathway({
      pathwayId: buildQ01DeterministicRecordId('q3pw', ['mutual_visibility_occ', lagneshPlanet ?? 'none']),
      originEntityId: `planet:${lagneshPlanet}`,
      targetFoundationalProperty: 'AH-D04:mutual_visibility',
      intermediateEntityIds: ['house:vedic_lahiri:H1'],
      relationshipTypes: ['lords_whole_sign_house_bhavesha', 'occupies_whole_sign_house'],
      requiredConditions: ['d1_whole_sign_placement_present'],
      supportingEvidenceIds: lagPosEvIds,
      modifyingInteractionRefs: [],
      sharedDependencyIds: [],
      residualConstraints: [],
      qualificationState: 'true',
    });
  } else if (lagneshAspectToH1) {
    directSupportMechanisms.push(`lagnesh_${lagneshPlanet}_aspects_${lagneshAspectToH1.target}`);
    pushPathway({
      pathwayId: buildQ01DeterministicRecordId('q3pw', ['mutual_visibility_asp', lagneshPlanet ?? 'none']),
      originEntityId: `planet:${lagneshPlanet}`,
      targetFoundationalProperty: 'AH-D04:mutual_visibility',
      intermediateEntityIds: ['house:vedic_lahiri:H1'],
      relationshipTypes: ['parashari_house_drishti'],
      requiredConditions: ['parashari_aspect_geometry_satisfied'],
      supportingEvidenceIds: lagneshAspectToH1.evidenceLineageIds,
      modifyingInteractionRefs: lagneshAspectToH1.applicableModificationRefs,
      sharedDependencyIds: [],
      residualConstraints: [],
      qualificationState: lagneshAspectToH1.qualificationState,
    });
  }

  // 2. Parivartana / House-Lord exchange coherence
  if (parivartanaExchangeDetected) {
    indirectSupportMechanisms.push(`lagnesh_${lagneshPlanet}_parivartana_exchange`);
    pushPathway({
      pathwayId: buildQ01DeterministicRecordId('q3pw', ['parivartana', lagneshPlanet ?? 'none']),
      originEntityId: `planet:${lagneshPlanet}`,
      targetFoundationalProperty: 'AH-D04:coherence_vs_tension',
      intermediateEntityIds: sharedDispositorChainRefs,
      relationshipTypes: ['parivartana_exchange'],
      requiredConditions: ['mutual_sign_lordship_exchange'],
      supportingEvidenceIds: parivartanaEv.map((e) => e.evidenceId),
      modifyingInteractionRefs: [],
      sharedDependencyIds: [],
      residualConstraints: [],
      qualificationState: 'true',
    });
  }

  // 3. Coherence vs tension (Dusthana / residual constraints vs support)
  if (lagneshWholeSignHouse !== null && [6, 8, 12].includes(lagneshWholeSignHouse)) {
    qualifiedConstraints.push(`lagnesh_placed_in_dusthana_H${lagneshWholeSignHouse}`);
    pushPathway({
      pathwayId: buildQ01DeterministicRecordId('q3pw', ['dusthana_tension', lagneshWholeSignHouse]),
      originEntityId: `planet:${lagneshPlanet ?? 'unknown'}`,
      targetFoundationalProperty: 'AH-D04:coherence_vs_tension',
      intermediateEntityIds: [`house:vedic_lahiri:H${lagneshWholeSignHouse}`],
      relationshipTypes: ['occupies_whole_sign_house'],
      requiredConditions: ['dusthana_placement_tracked_without_auto_destruction'],
      supportingEvidenceIds: lagPosEvIds,
      modifyingInteractionRefs: [],
      sharedDependencyIds: [],
      residualConstraints: [`dusthana_H${lagneshWholeSignHouse}_placement`],
      qualificationState: 'true',
    });
  } else if (lagneshWholeSignHouse !== null && [1, 4, 5, 7, 9, 10].includes(lagneshWholeSignHouse)) {
    indirectSupportMechanisms.push(`lagnesh_in_kendra_or_trikona_H${lagneshWholeSignHouse}`);
    pushPathway({
      pathwayId: buildQ01DeterministicRecordId('q3pw', ['kendra_trikona_coherence', lagneshWholeSignHouse]),
      originEntityId: `planet:${lagneshPlanet ?? 'unknown'}`,
      targetFoundationalProperty: 'AH-D04:coherence_vs_tension',
      intermediateEntityIds: [`house:vedic_lahiri:H${lagneshWholeSignHouse}`],
      relationshipTypes: ['occupies_whole_sign_house'],
      requiredConditions: ['kendra_or_trikona_placement_without_auto_max_ahi'],
      supportingEvidenceIds: lagPosEvIds,
      modifyingInteractionRefs: [],
      sharedDependencyIds: [],
      residualConstraints: [],
      qualificationState: 'true',
    });
  }

  // 4. Lagna degree stability vs Lagnesh capacity
  pushPathway({
    pathwayId: buildQ01DeterministicRecordId('q3pw', ['degree_vs_lagnesh', lagneshPlanet ?? 'none']),
    originEntityId: 'ascendant:Ascendant',
    targetFoundationalProperty: 'AH-D04:lagna_degree_vs_lagnesh_strength',
    intermediateEntityIds: lagneshPlanet ? [`planet:${lagneshPlanet}`] : [],
    relationshipTypes: ['lagna_depends_on_lagnesh'],
    requiredConditions: ['ascendant_boundary_margin_and_lagnesh_ratio_kept_distinct'],
    supportingEvidenceIds: [...ahD01VedicEvIds.slice(0, 2), ...lagSbEvIds],
    modifyingInteractionRefs: [],
    sharedDependencyIds: lagneshDispositor ? [`planet:${lagneshDispositor}`] : [],
    residualConstraints: ascIsBoundaryConstrained ? ['ascendant_boundary_sensitivity_active'] : [],
    qualificationState: exactLongitudeDeg !== null && lagneshPlanet ? 'true' : 'indeterminate',
  });

  // 5. Dependency coherence (Ascendant -> Lagnesh dispositor chain)
  if (sharedDispositorChainRefs.length > 0) {
    indirectSupportMechanisms.push(`dispositor_chain:${sharedDispositorChainRefs.join('->')}`);
    pushPathway({
      pathwayId: buildQ01DeterministicRecordId('q3pw', ['dependency_coherence', ...sharedDispositorChainRefs]),
      originEntityId: 'ascendant:Ascendant',
      targetFoundationalProperty: 'AH-D04:dependency_coherence',
      intermediateEntityIds: sharedDispositorChainRefs,
      relationshipTypes: ['lagna_depends_on_lagnesh', 'dispositor_chain'],
      requiredConditions: ['k04_dispositor_graph_projected'],
      supportingEvidenceIds: lagPosEvIds,
      modifyingInteractionRefs: [],
      sharedDependencyIds: lagneshDispositor ? [`planet:${lagneshDispositor}`] : [],
      residualConstraints: [],
      qualificationState: 'true',
    });
  }

  const alignPathCat = getQ03IndicatorCatalogEntry('ascendant_lagnesh_alignment_pathways')!;
  const alignCountCat = getQ03IndicatorCatalogEntry('ascendant_lagnesh_direct_linkage_count')!;

  const ahD04EvIds = Array.from(
    new Set([...ahD01VedicEvIds, ...lagPosEvIds, ...parivartanaEv.map((e) => e.evidenceId)])
  );
  const ahD04IndAudit = evaluateQ01EvidenceIndependence({
    k01Repo,
    evidenceIds: ahD04EvIds,
    entityId: 'ascendant:Ascendant',
    indexId: Q03_AHI_IMD_ID,
    dimensionId: Q03_DIMENSION_TO_Q01_DIM_ID['AH-D04'],
  });
  independenceAudits.push(ahD04IndAudit);

  const alignGate = evaluateQ01EligibilityGates({
    k01Repo,
    k03Authority,
    k05Interaction,
    candidate: buildQ03GateCandidate({
      catalogEntry: alignPathCat,
      entityRef: ASCENDANT_ENTITY_REF,
      evidenceIds: ahD04EvIds,
      rawNumericPresent: alignmentPathways.length > 0,
      strictNonProvisional,
      usagePolicyTier,
    }),
    throwOnUnregistered: false,
    throwOnInvariantViolation: false,
  }).audit;
  gatingAudits.push(alignGate);

  const alignPathQir = buildQuantitativeIndicatorRecord({
    indexId: Q03_AHI_IMD_ID,
    dimensionId: Q03_DIMENSION_TO_Q01_DIM_ID['AH-D04'],
    spec: catalogToQ01Spec(alignPathCat),
    entityRef: ASCENDANT_ENTITY_REF,
    gatingAudit: alignGate,
    independenceAuditId: ahD04IndAudit.auditId,
    rawValue: alignmentPathways.some((p) => p.qualificationState === 'true')
      ? true
      : 'indeterminate',
    limitations: ['pathway_alignment_non_automatic_guards_enforced'],
  });

  const qualifiedCount = alignmentPathways.filter((p) => p.qualificationState === 'true').length;
  const alignCountGate = evaluateQ01EligibilityGates({
    k01Repo,
    k03Authority,
    k05Interaction,
    candidate: buildQ03GateCandidate({
      catalogEntry: alignCountCat,
      entityRef: ASCENDANT_ENTITY_REF,
      evidenceIds: ahD04EvIds,
      rawNumericPresent: alignmentPathways.length > 0,
      strictNonProvisional,
      usagePolicyTier,
    }),
    throwOnUnregistered: false,
    throwOnInvariantViolation: false,
  }).audit;
  gatingAudits.push(alignCountGate);

  const alignCountQir = buildQuantitativeIndicatorRecord({
    indexId: Q03_AHI_IMD_ID,
    dimensionId: Q03_DIMENSION_TO_Q01_DIM_ID['AH-D04'],
    spec: catalogToQ01Spec(alignCountCat),
    entityRef: ASCENDANT_ENTITY_REF,
    gatingAudit: alignCountGate,
    independenceAuditId: ahD04IndAudit.auditId,
    rawValue: qualifiedCount,
    normalizationContext: {
      saturationModelId: 'hyperbolic_saturation',
      saturationRateK: 0.35,
      asymptoteL: 1,
      provenanceNote: 'Descriptive pathway density normalization (count !== strength).',
    },
    limitations: ['pathway_count_not_strength'],
  });

  const ahD04Qirs = [alignPathQir, alignCountQir];
  const ahD04DimRec = aggregateQ01Dimension({
    indexId: Q03_AHI_IMD_ID,
    dimensionId: Q03_DIMENSION_TO_Q01_DIM_ID['AH-D04'],
    entityId: 'ascendant:Ascendant',
    property: 'influence',
    dimensionType: 'non_aggregatable',
    aggregationMethodId: 'A08',
    indicators: ahD04Qirs,
  });

  const ascendantLagneshAlignment: Q03AscendantLagneshAlignmentDimension = {
    dimensionId: 'AH-D04',
    vectorSymbol: 'R',
    q01DimensionId: Q03_DIMENSION_TO_Q01_DIM_ID['AH-D04'],
    lagneshOccupiesFirstHouseWholeSign,
    lagneshOccupiesFirstHouseChalit,
    lagneshAspectsFirstHouseOrAscendant,
    parivartanaExchangeDetected,
    sharedDispositorChainRefs,
    alignmentPathways,
    directSupportMechanisms,
    indirectSupportMechanisms,
    qualifiedConstraints,
    nonAutomaticAlignmentGuards: {
      h1LagneshNotAutoMaxAhi: true,
      aspectNotAutoClearConstraints: true,
      dusthanaNotAutoDestroyAhi: true,
      k08DeliverabilityDeferred: true,
    },
    q01DimensionRecord: ahD04DimRec,
    q01IndicatorRecords: ahD04Qirs,
    gatingAudit: alignCountGate,
    trustCeiling: worstTrust(ahD04DimRec.trustCeiling, lagneshCondition.trustCeiling),
    sourceEvidenceIds: ahD04EvIds,
    limitations: [
      'Alignment records structural coherence/tension without claiming automatic outcome deliverability (K08).',
    ],
    empiricalStatus: 'not_validated',
  };

  return {
    strictNonProvisional,
    usagePolicyTier,
    angularUncertaintyEnvelopeDeg,
    ascendantPositionalCondition,
    bhavaSandhiBoundaryDistanceDeg,
    lagneshCondition,
    firstHouseStructuralCondition,
    bhavabalaDualSystemComparison,
    ascendantLagneshAlignment,
    gatingAudits,
    independenceAudits,
    sourceEvidenceIds: Array.from(allSourceEvidenceIds),
  };
}
