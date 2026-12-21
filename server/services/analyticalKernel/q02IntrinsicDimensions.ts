/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — Q02 Phase 1
 * Intrinsic Dimensions Evaluator:
 *   - PH-D01 Intrinsic Quantitative Capacity (PH-F01, PH-F02)
 *   - PH-D02 Positional Integrity & Coordinate Preservation (PH-F03)
 *   - PH-D03 Operating Condition, Combustion Margins & Kinematics (PH-F04)
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 * Zero LLM calls, zero live API calls, zero DB writes, zero mutation of K01–K07 / Q01 objects.
 * All outputs retain `empiricalStatus: 'not_validated'`.
 */

import type { AnalyticalKernelK01ToK07Bundle } from './k05k07Pipeline';
import type {
  K05BoundarySensitivityRecord,
  K05ExaltationDebilitationDistanceRecord,
  K05KinematicAndLunarPhaseRecord,
  K05NakshatraBoundaryProximityRecord,
} from './k05Types';
import { BPHS_CLASSICAL_MIN_RUPAS, MODERN_SOFTWARE_MIN_RUPAS } from '../v2Engine/canonicalStrength/associated/minimumStrength';
import {
  evaluateQ01EligibilityGates,
  evaluateQ01EvidenceIndependence,
} from './q01EligibilityAndIndependence';
import { buildQuantitativeIndicatorRecord } from './q01Normalization';
import type {
  Q01EligibilityCandidate,
  Q01GatingAuditRecord,
  Q01IndependenceAuditRecord,
  Q01IndicatorSpec,
  Q01MeasurementState,
  Q01UsagePolicyTier,
  QuantitativeDimensionRecord,
  QuantitativeIndicatorRecord,
} from './q01Types';
import { aggregateQ01Dimension } from './q01WeightingAndAggregation';
import {
  ensureQ02RegistryRegistered,
  getQ02IndicatorCatalogEntry,
  isQ02IndicatorApplicableToSubject,
  Q02_CLASSICAL_PHI_IMD,
} from './q02Registry';
import {
  Q02_CLASSICAL_PLANETS,
  Q02_DIMENSION_TO_Q01_DIM_ID,
  Q02_ENGINE_VERSION,
  Q02_EXCLUDED_NON_CLASSICAL_SHADBALA_BAV,
  Q02_PHI_IMD_ID,
  Q02_TARA_GRAHAS,
  type Q02ClassicalPlanet,
  type Q02CombustionThresholdMarginRecord,
  type Q02DimensionRecordMap,
  type Q02IndicatorCatalogEntry,
  type Q02IntrinsicCapacityDimensionProfile,
  type Q02IntrinsicDimensionsEvaluationResult,
  type Q02OperatingConditionDimensionProfile,
  type Q02PositionalIntegrityDimensionProfile,
  type Q02ShadbalaFamilyBreakdownItem,
  type Q02ShadbalaSubcomponentBucketItem,
  type Q02UncappedRatioRecord,
} from './q02Types';
import type {
  CanonicalEvidenceObject,
  EvidenceEntityRef,
  PropagatedTrustLevel,
} from './types';

// ============================================================================
// 1. Helpers (Read-Only Extraction & Normalization Utilities)
// ============================================================================

function getNum(ev: CanonicalEvidenceObject | undefined, metric: string): number | null {
  if (!ev) return null;
  const hit = ev.measurements.find((m) => m.metric === metric);
  if (!hit || typeof hit.value !== 'number' || !Number.isFinite(hit.value)) return null;
  return hit.value;
}

function getStr(ev: CanonicalEvidenceObject | undefined, metric: string): string | null {
  if (!ev) return null;
  const hit = ev.measurements.find((m) => m.metric === metric);
  if (!hit || typeof hit.value !== 'string') return null;
  const trimmed = hit.value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function getBool(ev: CanonicalEvidenceObject | undefined, metric: string): boolean | null {
  if (!ev) return null;
  const hit = ev.measurements.find((m) => m.metric === metric);
  if (!hit || typeof hit.value !== 'boolean') return null;
  return hit.value;
}

function round6(val: number): number {
  const r = Math.round(val * 1_000_000) / 1_000_000;
  return Object.is(r, -0) ? 0 : r;
}

function circularArcDeg(aDeg: number, bDeg: number): number {
  const diff = Math.abs(((aDeg - bDeg) % 360 + 360) % 360);
  return diff > 180 ? 360 - diff : diff;
}

function trustRank(trust: PropagatedTrustLevel): number {
  return trust === 'usable' ? 3 : trust === 'provisional' ? 2 : 1;
}

function pickBestEvidence(items: CanonicalEvidenceObject[]): CanonicalEvidenceObject | undefined {
  if (items.length === 0) return undefined;
  return [...items].sort((a, b) => {
    const tDiff = trustRank(b.verification.propagatedTrust) - trustRank(a.verification.propagatedTrust);
    if (tDiff !== 0) return tDiff;
    const roleA = getStr(a, 'selection_source_role') === 'selected_analytical_input' ? 1 : 0;
    const roleB = getStr(b, 'selection_source_role') === 'selected_analytical_input' ? 1 : 0;
    if (roleB !== roleA) return roleB - roleA;
    return a.evidenceId.localeCompare(b.evidenceId);
  })[0];
}

const VIMSHOPAKA_SCHEME_PRIORITY: Readonly<Record<string, number>> = Object.freeze({
  shodashvarga: 4,
  dashavarga: 3,
  saptavarga: 2,
  shadvarga: 1,
});

function vimshopakaSchemeRank(ev: CanonicalEvidenceObject): number {
  const s = (getStr(ev, 'scheme') ?? '').toLowerCase();
  for (const [k, v] of Object.entries(VIMSHOPAKA_SCHEME_PRIORITY)) {
    if (s.includes(k)) return v;
  }
  return 0;
}

const D1_DIGNITY_ORDINAL_MAP: Readonly<Record<string, number>> = Object.freeze({
  debilitated: 1,
  neecha: 1,
  adhi_shatru: 2,
  ati_shatru: 2,
  great_enemy: 2,
  bitter_enemy: 2,
  shatru: 3,
  enemy: 3,
  sama: 4,
  neutral: 4,
  mitra: 5,
  friend: 5,
  adhi_mitra: 6,
  ati_mitra: 6,
  great_friend: 6,
  best_friend: 6,
  own: 7,
  own_sign: 7,
  swakshetra: 7,
  self: 7,
  moolatrikona: 8,
  mooltrikona: 8,
  exalted: 9,
  uchcha: 9,
});

function resolveD1DignityRank(label: string | null): number | null {
  if (!label) return null;
  const key = label.toLowerCase().trim().replace(/[\s-]+/g, '_');
  return D1_DIGNITY_ORDINAL_MAP[key] ?? null;
}

const BALADI_AVASTHA_ORDINAL_MAP: Readonly<Record<string, number>> = Object.freeze({
  mrita: 1,
  vriddha: 2,
  baala: 3,
  bala: 3,
  kumara: 4,
  yuva: 5,
});

function resolveBaladiRank(label: string | null): number | null {
  if (!label) return null;
  const key = label.toLowerCase().trim().replace(/[\s-]+/g, '_');
  return BALADI_AVASTHA_ORDINAL_MAP[key] ?? null;
}

function computeChalitShiftDirection(
  rashiHouse: number | null,
  chalitHouse: number | null
): 'forward' | 'backward' | 'none' | 'unavailable' {
  if (rashiHouse === null || chalitHouse === null) return 'unavailable';
  const diff = ((chalitHouse - rashiHouse) % 12 + 12) % 12;
  if (diff === 0) return 'none';
  return diff <= 6 ? 'forward' : 'backward';
}

function getCombustionThresholdSpec(
  planet: Q02ClassicalPlanet,
  isRetrograde: boolean
): {
  applicabilityStatus: Q02CombustionThresholdMarginRecord['applicabilityStatus'];
  directThresholdDeg: number | null;
  retrogradeThresholdDeg: number | null;
  applicableThresholdDeg: number | null;
  usedRetrogradeThreshold: boolean;
} {
  switch (planet) {
    case 'Sun':
      return {
        applicabilityStatus: 'excluded_luminary_source',
        directThresholdDeg: null,
        retrogradeThresholdDeg: null,
        applicableThresholdDeg: null,
        usedRetrogradeThreshold: false,
      };
    case 'Moon':
      return {
        applicabilityStatus: 'lunar_phase_not_tara_combustion',
        directThresholdDeg: 12,
        retrogradeThresholdDeg: null,
        applicableThresholdDeg: 12,
        usedRetrogradeThreshold: false,
      };
    case 'Mars':
      return {
        applicabilityStatus: 'applicable',
        directThresholdDeg: 17,
        retrogradeThresholdDeg: null,
        applicableThresholdDeg: 17,
        usedRetrogradeThreshold: false,
      };
    case 'Mercury':
      return {
        applicabilityStatus: 'applicable',
        directThresholdDeg: 14,
        retrogradeThresholdDeg: 12,
        applicableThresholdDeg: isRetrograde ? 12 : 14,
        usedRetrogradeThreshold: isRetrograde,
      };
    case 'Jupiter':
      return {
        applicabilityStatus: 'applicable',
        directThresholdDeg: 11,
        retrogradeThresholdDeg: null,
        applicableThresholdDeg: 11,
        usedRetrogradeThreshold: false,
      };
    case 'Venus':
      return {
        applicabilityStatus: 'applicable',
        directThresholdDeg: 10,
        retrogradeThresholdDeg: 8,
        applicableThresholdDeg: isRetrograde ? 8 : 10,
        usedRetrogradeThreshold: isRetrograde,
      };
    case 'Saturn':
      return {
        applicabilityStatus: 'applicable',
        directThresholdDeg: 15,
        retrogradeThresholdDeg: null,
        applicableThresholdDeg: 15,
        usedRetrogradeThreshold: false,
      };
  }
}

function catalogToQ01Spec(
  entry: Q02IndicatorCatalogEntry
): Parameters<typeof buildQuantitativeIndicatorRecord>[0]['spec'] {
  return {
    indicatorKey: entry.indicatorKey,
    property: entry.property,
    scale: entry.scale,
    normalizationMethodId: entry.normalizationMethodId,
  };
}

function buildGateCandidate(params: {
  catalogEntry: Q02IndicatorCatalogEntry;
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
    indexId: Q02_PHI_IMD_ID,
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
    modelClass: Q02_CLASSICAL_PHI_IMD.modelClass,
    normalizationMethodId: catalogEntry.normalizationMethodId,
    aggregationMethodId: 'A08',
    evidenceIds,
    rawNumericPresent,
    domainKind: catalogEntry.domainKind,
  };
}

function annotateDescriptiveIfCatalogFlagged(
  qir: QuantitativeIndicatorRecord,
  entry: Q02IndicatorCatalogEntry
): QuantitativeIndicatorRecord {
  if (!entry.isDescriptiveOnly || qir.isDescriptiveOnly === true) return qir;
  return {
    ...qir,
    isDescriptiveOnly: true,
  };
}

function applySubjectExclusionNotApplicable(
  qir: QuantitativeIndicatorRecord,
  reasonNote: string
): QuantitativeIndicatorRecord {
  return {
    ...qir,
    measurementState: 'not_applicable',
    normalizedValue: null,
    rawValue: null,
    sourceEvidenceIds: [],
    limitations: Array.from(new Set([...qir.limitations, 'entity_not_applicable', reasonNote])),
    formulaTrace: `not_applicable:${reasonNote}`,
  };
}

function computeNonClassicalExclusions(
  bundle: AnalyticalKernelK01ToK07Bundle,
  usagePolicyTier: Q01UsagePolicyTier,
  strictNonProvisional: boolean
): Q02IntrinsicCapacityDimensionProfile['nonClassicalExclusionsAudit'] {
  const sbEntry = getQ02IndicatorCatalogEntry('shadbala_requirement_ratio_canonical')!;
  const bavEntry = getQ02IndicatorCatalogEntry('bav_natal_sign_bindus')!;

  return Q02_EXCLUDED_NON_CLASSICAL_SHADBALA_BAV.map((entityId) => {
    const entityRef: EvidenceEntityRef =
      entityId === 'Ascendant'
        ? { type: 'ascendant', id: 'Ascendant', name: 'Ascendant' }
        : { type: 'planet', id: entityId, name: entityId };
    const matchingEvidence = bundle.k01Repository.natalEvidence
      .filter(
        (e) =>
          e.subject.id === entityId &&
          e.frame === 'vedic_lahiri' &&
          (e.observation.code === 'CANONICAL_SHADBALA_STRENGTH' ||
            e.observation.code === 'SHADBALA_MAJOR_SIX_BALA' ||
            e.observation.code === 'ASHTAKAVARGA_BHINNA_BAV')
      )
      .map((e) => e.evidenceId);

    const sbGate = evaluateQ01EligibilityGates({
      k01Repo: bundle.k01Repository,
      k03Authority: bundle.k03Authority,
      k05Interaction: bundle.k05Interaction,
      candidate: buildGateCandidate({
        catalogEntry: sbEntry,
        entityRef,
        evidenceIds: matchingEvidence,
        rawNumericPresent: false,
        strictNonProvisional,
        usagePolicyTier,
      }),
      throwOnUnregistered: false,
      throwOnInvariantViolation: false,
    }).audit;

    const bavGate = evaluateQ01EligibilityGates({
      k01Repo: bundle.k01Repository,
      k03Authority: bundle.k03Authority,
      k05Interaction: bundle.k05Interaction,
      candidate: buildGateCandidate({
        catalogEntry: bavEntry,
        entityRef,
        evidenceIds: matchingEvidence,
        rawNumericPresent: false,
        strictNonProvisional,
        usagePolicyTier,
      }),
      throwOnUnregistered: false,
      throwOnInvariantViolation: false,
    }).audit;

    const state: Q01MeasurementState =
      sbGate.resultingMeasurementState === 'not_applicable' ||
      bavGate.resultingMeasurementState === 'not_applicable'
        ? 'not_applicable'
        : sbGate.resultingMeasurementState;

    return {
      entityId,
      gatingState: state,
      excludedObservationCodes: [
        'CANONICAL_SHADBALA_STRENGTH',
        'SHADBALA_MAJOR_SIX_BALA',
        'ASHTAKAVARGA_BHINNA_BAV',
      ],
      reason: `${entityId} is excluded from classical PH-F01 Shadbala and PH-F02 Ashtakavarga BAV via G03 (${sbGate.auditId}, ${bavGate.auditId}).`,
    };
  });
}

// ============================================================================
// 2. Main Phase 1 Evaluator (PH-D01, PH-D02, PH-D03 across Sun..Saturn)
// ============================================================================

export interface EvaluateQ02IntrinsicDimensionsParams {
  bundle: AnalyticalKernelK01ToK07Bundle;
  usagePolicyTier?: Q01UsagePolicyTier;
  strictNonProvisional?: boolean;
  includePairClassifications?: boolean;
}

export function evaluateQ02IntrinsicDimensions(
  params: EvaluateQ02IntrinsicDimensionsParams
): Q02IntrinsicDimensionsEvaluationResult {
  ensureQ02RegistryRegistered();

  const {
    bundle,
    usagePolicyTier = 'analytical',
    strictNonProvisional = false,
    includePairClassifications = true,
  } = params;
  const k01Repo = bundle.k01Repository;
  const vedicEvidence = k01Repo.natalEvidence.filter((e) => e.frame === 'vedic_lahiri');

  const nonClassicalExclusions = computeNonClassicalExclusions(
    bundle,
    usagePolicyTier,
    strictNonProvisional
  );

  // Lookup Sun longitude once for circular combustion arc fallback if operating cond lacks sun_separation_deg
  const sunLonEv = pickBestEvidence(
    vedicEvidence.filter(
      (e) => e.subject.id === 'Sun' && e.observation.code === 'VEDIC_D1_PLANET_LONGITUDE'
    )
  );
  const sunLongitudeDeg = getNum(sunLonEv, 'longitude_deg');

  // Lookup Moon Phase K05 record
  const moonKinematicRec = bundle.k05Interaction.degreeSensitivityRecords.kinematicSpeedProfiles.find(
    (k) => k.subject === 'Moon'
  );

  const sbCanonicalEntry = getQ02IndicatorCatalogEntry('shadbala_requirement_ratio_canonical')!;
  const sbSunModernEntry = getQ02IndicatorCatalogEntry('shadbala_modern_5_0_ratio_sun')!;
  const bavEntry = getQ02IndicatorCatalogEntry('bav_natal_sign_bindus')!;
  const vimEntry = getQ02IndicatorCatalogEntry('vimshopaka_highest_scheme_ratio')!;
  const ikEntry = getQ02IndicatorCatalogEntry('ishta_kashta_net_balance')!;

  const d1DigEntry = getQ02IndicatorCatalogEntry('d1_rashi_dignity_ordinal')!;
  const exProxEntry = getQ02IndicatorCatalogEntry('d1_exaltation_circular_proximity')!;
  const debProxEntry = getQ02IndicatorCatalogEntry('d1_debilitation_circular_proximity')!;
  const nakProxEntry = getQ02IndicatorCatalogEntry('d1_nakshatra_boundary_proximity')!;
  const gandantaEntry = getQ02IndicatorCatalogEntry('d1_gandanta_sandhi_junction')!;

  const combMarginEntry = getQ02IndicatorCatalogEntry('combustion_threshold_margin_descriptive')!;
  const combQualEntry = getQ02IndicatorCatalogEntry('combustion_qualification_state')!;
  const retroEntry = getQ02IndicatorCatalogEntry('retrogression_motion_state')!;
  const yuddhaEntry = getQ02IndicatorCatalogEntry('graha_yuddha_tara_state')!;
  const avasthaEntry = getQ02IndicatorCatalogEntry('avastha_operating_category')!;

  const byPlanet = {} as Q02IntrinsicDimensionsEvaluationResult['byPlanet'];

  for (const planet of Q02_CLASSICAL_PLANETS) {
    const planetRef: EvidenceEntityRef = { type: 'planet', id: planet, name: planet };
    const pEvidence = vedicEvidence.filter((e) => e.subject.id === planet);

    const byCode = (code: string) => pEvidence.filter((e) => e.observation.code === code);

    // ========================================================================
    // A. PH-D01: Intrinsic Quantitative Capacity (PH-F01, PH-F02)
    // ========================================================================
    const canonicalSbEv = pickBestEvidence(byCode('CANONICAL_SHADBALA_STRENGTH'));
    const providerSbEv = pickBestEvidence(byCode('SHADBALA_MAJOR_SIX_BALA'));
    const primarySbEv = canonicalSbEv ?? providerSbEv;

    const familyEvs = byCode('CANONICAL_SHADBALA_FAMILY');
    const bucketEvs = byCode('SHADBALA_SUBCOMPONENT_BUCKET');

    const canonicalIkEv = pickBestEvidence(byCode('CANONICAL_ISHTA_KASHTA_PHALA'));
    const providerIkEv = pickBestEvidence(byCode('ISHTA_KASHTA_PHALA'));
    const primaryIkEv = canonicalIkEv ?? providerIkEv;

    const bavEv = pickBestEvidence(byCode('ASHTAKAVARGA_BHINNA_BAV'));
    const prastaraEvs = byCode('ASHTAKAVARGA_PRASTARA');
    const shodhanaEvs = byCode('ASHTAKAVARGA_SHODHANA_PINDA');

    const vimEvs = byCode('VIMSHOPAKA_BALA_SCHEME').sort(
      (a, b) => vimshopakaSchemeRank(b) - vimshopakaSchemeRank(a) || a.evidenceId.localeCompare(b.evidenceId)
    );
    const chosenVimEv = vimEvs[0];

    // All candidate PH-D01 quantitative evidence IDs for QI06 5-class independence audit
    const phD01AllCandidateIds = Array.from(
      new Set([
        ...byCode('CANONICAL_SHADBALA_STRENGTH').map((e) => e.evidenceId),
        ...byCode('SHADBALA_MAJOR_SIX_BALA').map((e) => e.evidenceId),
        ...familyEvs.map((e) => e.evidenceId),
        ...bucketEvs.map((e) => e.evidenceId),
        ...byCode('CANONICAL_ISHTA_KASHTA_PHALA').map((e) => e.evidenceId),
        ...byCode('ISHTA_KASHTA_PHALA').map((e) => e.evidenceId),
        ...(bavEv ? [bavEv.evidenceId] : []),
        ...prastaraEvs.map((e) => e.evidenceId),
        ...shodhanaEvs.map((e) => e.evidenceId),
        ...vimEvs.map((e) => e.evidenceId),
      ])
    );

    const phD01IndependenceAudit: Q01IndependenceAuditRecord = evaluateQ01EvidenceIndependence({
      k01Repo,
      evidenceIds: phD01AllCandidateIds,
      entityId: planet,
      indexId: Q02_PHI_IMD_ID,
      dimensionId: Q02_DIMENSION_TO_Q01_DIM_ID['PH-D01'],
      includePairClassifications,
    });

    const excludedOverlapSet = new Set(phD01IndependenceAudit.excludedDoubleCountIds);
    const phD01GatingAudits: Q01GatingAuditRecord[] = [];
    const phD01AllQirs: QuantitativeIndicatorRecord[] = [];

    // 1. Canonical Shadbala Uncapped Ratio (N01 with clampBounds: null)
    const sbVirupas = getNum(primarySbEv, 'total_virupas');
    const sbRupasFromEv = getNum(primarySbEv, 'total_rupas');
    const totalRupas =
      sbRupasFromEv !== null ? sbRupasFromEv : sbVirupas !== null ? round6(sbVirupas / 60) : null;
    const totalVirupas =
      sbVirupas !== null ? sbVirupas : totalRupas !== null ? round6(totalRupas * 60) : null;
    const requiredRupas =
      getNum(primarySbEv, 'required_rupas') ?? BPHS_CLASSICAL_MIN_RUPAS[planet];
    const requiredVirupas = round6(requiredRupas * 60);

    const sbGate = evaluateQ01EligibilityGates({
      k01Repo,
      k03Authority: bundle.k03Authority,
      k05Interaction: bundle.k05Interaction,
      candidate: buildGateCandidate({
        catalogEntry: sbCanonicalEntry,
        entityRef: planetRef,
        evidenceIds: primarySbEv ? [primarySbEv.evidenceId] : [],
        rawNumericPresent: totalRupas !== null,
        strictNonProvisional,
        usagePolicyTier,
      }),
      throwOnUnregistered: false,
      throwOnInvariantViolation: false,
    }).audit;
    phD01GatingAudits.push(sbGate);

    const sbQir = buildQuantitativeIndicatorRecord({
      indexId: Q02_PHI_IMD_ID,
      dimensionId: Q02_DIMENSION_TO_Q01_DIM_ID['PH-D01'],
      spec: catalogToQ01Spec(sbCanonicalEntry),
      entityRef: planetRef,
      gatingAudit: sbGate,
      independenceAuditId: phD01IndependenceAudit.auditId,
      rawValue: totalRupas,
      normalizationContext: {
        threshold: requiredRupas,
        minValue: 0,
        clampBounds: null,
        provenanceNote:
          'Q02 PH-D01 canonical capacity ratio strictly uncapped (clampBounds: null) per Spec §8 / PH-A06.',
      },
      limitations: [
        'empirical_status_not_validated',
        ...(planet === 'Moon' ? ['issue_3_moon_cheshta_provisional_caveat'] : []),
        ...(planet === 'Sun' ? ['issue_5_sun_min_5_0_vs_6_5_tracked'] : []),
      ],
    });
    phD01AllQirs.push(sbQir);

    const bphsUncappedVal =
      sbQir.normalizedValue !== null
        ? sbQir.normalizedValue
        : totalRupas !== null && !sbGate.overallEligible
        ? null
        : null;
    const bphsEvalRecord: Q02UncappedRatioRecord = {
      planet,
      conventionId: 'MIN_STRENGTH_BPHS_6_5_SUN',
      totalVirupas,
      totalRupas,
      requiredVirupas,
      requiredRupas,
      differenceVirupas: totalVirupas !== null ? round6(totalVirupas - requiredVirupas) : null,
      differenceRupas: totalRupas !== null ? round6(totalRupas - requiredRupas) : null,
      canonicalUncappedRatio: bphsUncappedVal,
      auxiliaryClampedView_0_3:
        bphsUncappedVal !== null ? round6(Math.min(3.0, Math.max(0, bphsUncappedVal))) : null,
      auxiliaryViewWasClamped:
        bphsUncappedVal !== null ? bphsUncappedVal > 3.0 || bphsUncappedVal < 0 : false,
      meetsThreshold: bphsUncappedVal !== null ? bphsUncappedVal >= 1.0 : null,
      measurementState: sbQir.measurementState,
      sourceEvidenceIds: sbQir.sourceEvidenceIds,
      empiricalStatus: 'not_validated',
    };

    // Sun Issue #5: Modern 5.0R (300V) comparison & flip tracking
    let modern5EvalRecord: Q02UncappedRatioRecord | null = null;
    let sunIssue5FlipsPassFail = false;
    if (planet === 'Sun') {
      const modReqRupas = MODERN_SOFTWARE_MIN_RUPAS.Sun; // 5.0
      const modReqVirupas = round6(modReqRupas * 60);
      const sunModGate = evaluateQ01EligibilityGates({
        k01Repo,
        k03Authority: bundle.k03Authority,
        k05Interaction: bundle.k05Interaction,
        candidate: buildGateCandidate({
          catalogEntry: sbSunModernEntry,
          entityRef: planetRef,
          evidenceIds: primarySbEv ? [primarySbEv.evidenceId] : [],
          rawNumericPresent: totalRupas !== null,
          strictNonProvisional,
          usagePolicyTier,
        }),
        throwOnUnregistered: false,
        throwOnInvariantViolation: false,
      }).audit;
      phD01GatingAudits.push(sunModGate);

      const sunModQir = annotateDescriptiveIfCatalogFlagged(
        buildQuantitativeIndicatorRecord({
          indexId: Q02_PHI_IMD_ID,
          dimensionId: Q02_DIMENSION_TO_Q01_DIM_ID['PH-D01'],
          spec: catalogToQ01Spec(sbSunModernEntry),
          entityRef: planetRef,
          gatingAudit: sunModGate,
          independenceAuditId: phD01IndependenceAudit.auditId,
          rawValue: totalRupas,
          normalizationContext: {
            threshold: modReqRupas,
            minValue: 0,
            clampBounds: null,
            provenanceNote:
              'Sun Issue #5 Modern software 5.0R threshold comparison (strictly descriptive alongside canonical BPHS 6.5R).',
          },
        }),
        sbSunModernEntry
      );
      const modRatio = sunModQir.normalizedValue;
      modern5EvalRecord = {
        planet: 'Sun',
        conventionId: 'MIN_STRENGTH_MODERN_5_0_SUN',
        totalVirupas,
        totalRupas,
        requiredVirupas: modReqVirupas,
        requiredRupas: modReqRupas,
        differenceVirupas: totalVirupas !== null ? round6(totalVirupas - modReqVirupas) : null,
        differenceRupas: totalRupas !== null ? round6(totalRupas - modReqRupas) : null,
        canonicalUncappedRatio: modRatio,
        auxiliaryClampedView_0_3:
          modRatio !== null ? round6(Math.min(3.0, Math.max(0, modRatio))) : null,
        auxiliaryViewWasClamped: modRatio !== null ? modRatio > 3.0 || modRatio < 0 : false,
        meetsThreshold: modRatio !== null ? modRatio >= 1.0 : null,
        measurementState: sunModQir.measurementState,
        sourceEvidenceIds: sunModQir.sourceEvidenceIds,
        empiricalStatus: 'not_validated',
      };
      sunIssue5FlipsPassFail =
        bphsEvalRecord.meetsThreshold !== null &&
        modern5EvalRecord.meetsThreshold !== null &&
        bphsEvalRecord.meetsThreshold !== modern5EvalRecord.meetsThreshold;
    }

    // Expose 6 Shadbala families + subcomponents strictly as non-aggregatable overlap lineage records
    const familyKeys: Q02ShadbalaFamilyBreakdownItem['familyKey'][] = [
      'sthana',
      'dig',
      'kala',
      'cheshta',
      'naisargika',
      'drik',
    ];
    const familyLabelMap: Record<Q02ShadbalaFamilyBreakdownItem['familyKey'], string> = {
      sthana: 'Sthana Bala',
      dig: 'Dig Bala',
      kala: 'Kala Bala',
      cheshta: 'Cheshta Bala',
      naisargika: 'Naisargika Bala',
      drik: 'Drik Bala',
    };
    const metricFallbackMap: Record<Q02ShadbalaFamilyBreakdownItem['familyKey'], string> = {
      sthana: 'sthana_bala',
      dig: 'dig_bala',
      kala: 'kala_bala',
      cheshta: 'cheshta_bala',
      naisargika: 'naisargika_bala',
      drik: 'drik_bala',
    };

    const sixFamilies: Q02ShadbalaFamilyBreakdownItem[] = familyKeys.map((fk) => {
      const famEv = familyEvs.find((e) => (getStr(e, 'family') ?? '').toLowerCase() === fk);
      const famVirupas = getNum(famEv, 'virupas') ?? getNum(primarySbEv, metricFallbackMap[fk]);
      return {
        familyKey: fk,
        label: familyLabelMap[fk],
        virupas: famVirupas,
        rupas: famVirupas !== null ? round6(famVirupas / 60) : null,
        trustCeiling: famEv?.verification.propagatedTrust ?? primarySbEv?.verification.propagatedTrust ?? 'blocked',
        sourceEvidenceId: famEv?.evidenceId ?? null,
        overlapRole: 'subcomponent_of_canonical_shadbala',
        includedInAggregateScalar: false,
      };
    });

    const subcomponentBuckets: Q02ShadbalaSubcomponentBucketItem[] = bucketEvs.map((ev) => {
      const tagHint = ev.secondaryTags.join(' ').toLowerCase();
      const labelHint = `${ev.observation.label} ${ev.observation.classification} ${ev.naturalKey}`.toLowerCase();
      const combinedHint = `${tagHint} ${labelHint}`;
      const parentFamily: Q02ShadbalaSubcomponentBucketItem['parentFamily'] = combinedHint.includes('sthana')
        ? 'sthana'
        : combinedHint.includes('kala')
        ? 'kala'
        : 'other';
      const firstNumeric = ev.measurements.find(
        (m) => typeof m.value === 'number' && Number.isFinite(m.value) && m.unit === 'virupas'
      );
      const bucketTag =
        ev.secondaryTags.find((t) => t.startsWith('shadbala:'))?.replace('shadbala:', '') ??
        ev.observation.classification ??
        ev.evidenceId;
      return {
        bucketKey: bucketTag,
        parentFamily,
        label: ev.observation.label,
        virupas: typeof firstNumeric?.value === 'number' ? firstNumeric.value : null,
        sourceEvidenceId: ev.evidenceId,
        overlapRole: 'subcomponent_of_canonical_shadbala',
        includedInAggregateScalar: false,
      };
    });

    const cheshtaFamilyItem = sixFamilies.find((f) => f.familyKey === 'cheshta');
    const cheshtaProvisionalNote =
      planet === 'Moon' || cheshtaFamilyItem?.trustCeiling === 'provisional'
        ? 'Issue #3 provisional caveat: classical luminary/Cheshta conventions carry propagated provisional status without altering raw magnitude.'
        : null;

    // 2. BAV Natal Sign Bindus (PH-F02, N02 centered at 4, halfSpan 4 -> [-1, +1]; 0 bindus valid!)
    const d1PlacementEv = pickBestEvidence(byCode('VEDIC_D1_SIGN_HOUSE_PLACEMENT'));
    const d1LonEv = pickBestEvidence(byCode('VEDIC_D1_PLANET_LONGITUDE'));
    const natalSign = getStr(d1PlacementEv, 'sign') ?? getStr(d1LonEv, 'sign');
    const natalSignBindus =
      bavEv && natalSign ? getNum(bavEv, `bav_${natalSign.toLowerCase()}`) : null;
    const bavTotalBindus = getNum(bavEv, 'total_bindus');
    const bavAvgBindus = bavTotalBindus !== null ? round6(bavTotalBindus / 12) : null;

    const bavGate = evaluateQ01EligibilityGates({
      k01Repo,
      k03Authority: bundle.k03Authority,
      k05Interaction: bundle.k05Interaction,
      candidate: buildGateCandidate({
        catalogEntry: bavEntry,
        entityRef: planetRef,
        evidenceIds: bavEv ? [bavEv.evidenceId] : [],
        rawNumericPresent: natalSignBindus !== null,
        strictNonProvisional,
        usagePolicyTier,
      }),
      throwOnUnregistered: false,
      throwOnInvariantViolation: false,
    }).audit;
    phD01GatingAudits.push(bavGate);

    const bavQir = buildQuantitativeIndicatorRecord({
      indexId: Q02_PHI_IMD_ID,
      dimensionId: Q02_DIMENSION_TO_Q01_DIM_ID['PH-D01'],
      spec: catalogToQ01Spec(bavEntry),
      entityRef: planetRef,
      gatingAudit: bavGate,
      independenceAuditId: phD01IndependenceAudit.auditId,
      rawValue: natalSignBindus,
      normalizationContext: {
        midpoint: 4,
        halfSpan: 4,
        provenanceNote:
          'BAV natal sign bindus (0..8) normalized via N02 (x-4)/4; 0 bindus is strictly valid (-1.0) while missing stays null.',
      },
      limitations: ['empirical_status_not_validated'],
    });
    phD01AllQirs.push(bavQir);

    // 3. Vimshopaka Highest-Order Scheme Ratio (PH-F02, N01 / 20)
    // Prefer an un-excluded scheme from independence audit if multiple schemes present
    const nonExcludedVimEv =
      vimEvs.find((ev) => !excludedOverlapSet.has(ev.evidenceId)) ?? chosenVimEv;
    const vimScore20 = getNum(nonExcludedVimEv, 'score_out_of_20');
    const vimSchemeName = getStr(nonExcludedVimEv, 'scheme');
    const vimTier = getStr(nonExcludedVimEv, 'strength_tier');

    // Deterministic numeric argmax across all Vimshopaka schemes with finite scores (AUD-04)
    let highestVimScore: number | null = null;
    const highestVimTies: string[] = [];
    for (const ev of vimEvs) {
      const sc = getNum(ev, 'score_out_of_20');
      const scheme = getStr(ev, 'scheme');
      if (sc === null || !scheme) continue;
      if (highestVimScore === null || sc > highestVimScore + 1e-9) {
        highestVimScore = sc;
        highestVimTies.length = 0;
        highestVimTies.push(scheme);
      } else if (Math.abs(sc - highestVimScore) <= 1e-9 && !highestVimTies.includes(scheme)) {
        highestVimTies.push(scheme);
      }
    }
    highestVimTies.sort((a, b) => a.localeCompare(b));
    const highestVimSchemeName = highestVimTies.length > 0 ? highestVimTies[0] : null;

    const vimGate = evaluateQ01EligibilityGates({
      k01Repo,
      k03Authority: bundle.k03Authority,
      k05Interaction: bundle.k05Interaction,
      candidate: buildGateCandidate({
        catalogEntry: vimEntry,
        entityRef: planetRef,
        evidenceIds: nonExcludedVimEv ? [nonExcludedVimEv.evidenceId] : [],
        rawNumericPresent: vimScore20 !== null,
        strictNonProvisional,
        usagePolicyTier,
      }),
      throwOnUnregistered: false,
      throwOnInvariantViolation: false,
    }).audit;
    phD01GatingAudits.push(vimGate);

    const vimQir = buildQuantitativeIndicatorRecord({
      indexId: Q02_PHI_IMD_ID,
      dimensionId: Q02_DIMENSION_TO_Q01_DIM_ID['PH-D01'],
      spec: catalogToQ01Spec(vimEntry),
      entityRef: planetRef,
      gatingAudit: vimGate,
      independenceAuditId: phD01IndependenceAudit.auditId,
      rawValue: vimScore20,
      normalizationContext: {
        threshold: 20,
        minValue: 0,
        clampBounds: { min: 0, max: 1 },
        provenanceNote: vimSchemeName
          ? `Highest-order Vimshopaka scheme "${vimSchemeName}" normalized over 20 without cross-scheme double counting.`
          : 'Vimshopaka unavailable.',
      },
      limitations: ['empirical_status_not_validated', 'cross_varga_vimshopaka_overlap_tracked'],
    });
    phD01AllQirs.push(vimQir);

    // 4. Ishta & Kashta Phala Balance (PH-F02, N02 (ishta - kashta)/60; keeps 0 valid & overlap lineage)
    const ishtaPhala = getNum(primaryIkEv, 'ishta_phala');
    const kashtaPhala = getNum(primaryIkEv, 'kashta_phala');
    const ikNet =
      getNum(primaryIkEv, 'net_ishta_minus_kashta') ??
      (ishtaPhala !== null && kashtaPhala !== null ? round6(ishtaPhala - kashtaPhala) : null);

    const ikGate = evaluateQ01EligibilityGates({
      k01Repo,
      k03Authority: bundle.k03Authority,
      k05Interaction: bundle.k05Interaction,
      candidate: buildGateCandidate({
        catalogEntry: ikEntry,
        entityRef: planetRef,
        evidenceIds: primaryIkEv ? [primaryIkEv.evidenceId] : [],
        rawNumericPresent: ikNet !== null,
        strictNonProvisional,
        usagePolicyTier,
      }),
      throwOnUnregistered: false,
      throwOnInvariantViolation: false,
    }).audit;
    phD01GatingAudits.push(ikGate);

    const ikQir = annotateDescriptiveIfCatalogFlagged(
      buildQuantitativeIndicatorRecord({
        indexId: Q02_PHI_IMD_ID,
        dimensionId: Q02_DIMENSION_TO_Q01_DIM_ID['PH-D01'],
        spec: catalogToQ01Spec(ikEntry),
        entityRef: planetRef,
        gatingAudit: ikGate,
        independenceAuditId: phD01IndependenceAudit.auditId,
        rawValue: ikNet,
        normalizationContext: {
          midpoint: 0,
          halfSpan: 60,
          provenanceNote:
            'Ishta - Kashta signed net balance over 60 Virupas; 0 equality preserved as balanced (not missing). Shares Uchcha/Cheshta lineage with aggregate Shadbala.',
        },
        limitations: [
          'empirical_status_not_validated',
          'shares_uchcha_cheshta_lineage_with_shadbala',
        ],
      }),
      ikEntry
    );
    phD01AllQirs.push(ikQir);

    // Filter non-overlapping primary QIRs for A08 aggregation (honoring QI06 strict check)
    const phD01AggregateQirs = phD01AllQirs.filter(
      (qir) => !qir.sourceEvidenceIds.some((id) => excludedOverlapSet.has(id))
    );
    const phD01DimRecord: QuantitativeDimensionRecord = aggregateQ01Dimension({
      indexId: Q02_PHI_IMD_ID,
      dimensionId: Q02_DIMENSION_TO_Q01_DIM_ID['PH-D01'],
      entityId: planet,
      property: 'capacity',
      dimensionType: 'non_aggregatable',
      aggregationMethodId: 'A08',
      indicators:
        phD01AggregateQirs.length > 0 ? phD01AggregateQirs : [sbQir, bavQir, vimQir],
      usagePolicyTier,
      independenceAudit: phD01IndependenceAudit,
      nonAggregatableReason:
        'PH-D01 preserves uncapped Shadbala ratio, BAV bindus, and Vimshopaka separately as an A08 vector without arbitrary scalar blending (PHL21).',
    });

    const phD01Profile: Q02IntrinsicCapacityDimensionProfile = {
      dimensionId: 'PH-D01',
      dimensionKey: 'intrinsic_capacity',
      q01DimensionId: 'ph_d01_intrinsic_capacity',
      planet,
      dimensionRecord: phD01DimRecord,
      indicatorRecords: phD01AllQirs,
      gatingAudits: phD01GatingAudits,
      independenceAudit: phD01IndependenceAudit,
      shadbala: {
        primaryUncappedRatio: bphsEvalRecord,
        bphs6_5Evaluation: bphsEvalRecord,
        modern5_0Evaluation: modern5EvalRecord,
        sunIssue5FlipsPassFail,
        sixFamilies,
        subcomponentBuckets,
        cheshtaProvisionalNote,
        calculationId: getStr(primarySbEv, 'calculation_id'),
        conventionId: getStr(primarySbEv, 'convention_id'),
        methodologicalVerification: getStr(primarySbEv, 'methodological_verification'),
        selectionSourceRole: getStr(primarySbEv, 'selection_source_role'),
      },
      ashtakavargaBav: {
        natalSign,
        natalSignBindus,
        totalBindus: bavTotalBindus,
        avgBindusPerSign: bavAvgBindus,
        indicatorRecord: bavQir,
        prastaraAndShodhanaExcludedIds: [
          ...prastaraEvs.map((e) => e.evidenceId),
          ...shodhanaEvs.map((e) => e.evidenceId),
        ].filter((id) => excludedOverlapSet.has(id)),
        zeroBindusPreservedAsValid: natalSignBindus === 0 && bavQir.measurementState === 'measured',
      },
      vimshopaka: {
        selectedScheme: vimSchemeName,
        highestScheme: highestVimSchemeName,
        highestScoreOutOf20: highestVimScore,
        highestSchemeTiedSchemes: highestVimTies,
        scoreOutOf20: vimScore20,
        normalizedRatio: vimQir.normalizedValue,
        strengthTier: vimTier,
        indicatorRecord: vimQir,
        excludedAlternativeSchemeIds: vimEvs
          .map((e) => e.evidenceId)
          .filter((id) => id !== nonExcludedVimEv?.evidenceId),
      },
      ishtaKashta: {
        ishtaPhala,
        kashtaPhala,
        netDifference: ikNet,
        indicatorRecord: ikQir,
        zeroPreservedAsValid:
          (ishtaPhala === 0 || kashtaPhala === 0 || ikNet === 0) &&
          ikQir.measurementState === 'measured',
        shadbalaOverlapExcludedIds: [
          ...byCode('CANONICAL_ISHTA_KASHTA_PHALA').map((e) => e.evidenceId),
          ...byCode('ISHTA_KASHTA_PHALA').map((e) => e.evidenceId),
        ].filter((id) => excludedOverlapSet.has(id)),
        overlapLineageNotes: [
          'Ishta and Kashta Phala share Uchcha (Sthana) & Cheshta Bala mathematical lineage with aggregate Shadbala and are tracked distinctly without scalar double-counting (PHL09).',
        ],
      },
      overlapDeduplicationSummary: {
        acceptedPrimaryIds: phD01IndependenceAudit.acceptedEvidenceIds,
        excludedSiblingIds: phD01IndependenceAudit.excludedDoubleCountIds,
        overlapGroups: phD01IndependenceAudit.overlapGroups,
        zeroDoubleCountingVerified: phD01AggregateQirs.every((q) =>
          q.sourceEvidenceIds.every((id) => !excludedOverlapSet.has(id))
        ),
      },
      nonClassicalExclusionsAudit: nonClassicalExclusions,
      empiricalStatus: 'not_validated',
    };

    // ========================================================================
    // B. PH-D02: Positional Integrity & Multi-Frame Coordinate Preservation (PH-F03)
    // ========================================================================
    const phD02GatingAudits: Q01GatingAuditRecord[] = [];
    const phD02Qirs: QuantitativeIndicatorRecord[] = [];

    const digEv = pickBestEvidence(byCode('VEDIC_D1_DIGNITY'));
    const dignityLabel = getStr(digEv, 'dignity');
    const dignityRank = resolveD1DignityRank(dignityLabel);

    const digGate = evaluateQ01EligibilityGates({
      k01Repo,
      k03Authority: bundle.k03Authority,
      k05Interaction: bundle.k05Interaction,
      candidate: buildGateCandidate({
        catalogEntry: d1DigEntry,
        entityRef: planetRef,
        evidenceIds: digEv ? [digEv.evidenceId] : [],
        rawNumericPresent: dignityRank !== null,
        strictNonProvisional,
        usagePolicyTier,
      }),
      throwOnUnregistered: false,
      throwOnInvariantViolation: false,
    }).audit;
    phD02GatingAudits.push(digGate);

    const d1DigQir = buildQuantitativeIndicatorRecord({
      indexId: Q02_PHI_IMD_ID,
      dimensionId: Q02_DIMENSION_TO_Q01_DIM_ID['PH-D02'],
      spec: catalogToQ01Spec(d1DigEntry),
      entityRef: planetRef,
      gatingAudit: digGate,
      rawValue: dignityRank !== null ? dignityLabel : null,
      normalizationContext:
        dignityRank !== null
          ? {
              ordinalRank: dignityRank,
              totalLevels: 9,
              categoryLabel: dignityLabel,
            }
          : undefined,
      limitations: ['ordinal_non_cardinal_preserved', 'empirical_status_not_validated'],
    });
    phD02Qirs.push(d1DigQir);

    // Coordinate frames (Whole-Sign D1 vs Bhava Chalit vs KP Placidus)
    const byFrameAndCode = (frame: 'bhava_chalit' | 'kp_placidus', code: string) => {
      const exactFrame = k01Repo.natalEvidence.filter(
        (e) => e.subject.id === planet && e.frame === frame && e.observation.code === code
      );
      return exactFrame.length > 0 ? exactFrame : byCode(code);
    };
    const chalitEv = pickBestEvidence(byFrameAndCode('bhava_chalit', 'BHAVA_CHALIT_HOUSE_PLACEMENT'));
    const kpHouseEv = pickBestEvidence(byFrameAndCode('kp_placidus', 'KP_PLACIDUS_HOUSE_PLACEMENT'));
    const kpSubEv = pickBestEvidence(byFrameAndCode('kp_placidus', 'KP_PLANET_SUB_LORDS'));
    const nakEv = pickBestEvidence(byCode('VEDIC_NAKSHATRA_PADA'));
    const gandantaEv = pickBestEvidence(byCode('MODIFIER_GANDANTA_JUNCTION'));

    const d1SignIdx = getNum(d1PlacementEv, 'sign_index');
    const d1House = getNum(d1PlacementEv, 'house');
    const planetLonDeg = getNum(d1LonEv, 'longitude_deg');
    const planetDegInSign = getNum(d1LonEv, 'degree_in_sign');

    const chalitHouse = getNum(chalitEv, 'chalit_house');
    const chalitRashiHouse = getNum(chalitEv, 'rashi_house') ?? d1House;
    const shiftedFromRashi =
      getBool(chalitEv, 'shifted_from_rashi') ??
      (chalitHouse !== null && chalitRashiHouse !== null ? chalitHouse !== chalitRashiHouse : false);

    // Degree geometry from K05 mechanism records + K01 Nakshatra/Gandanta
    const exDebRec: K05ExaltationDebilitationDistanceRecord | undefined =
      bundle.k05Interaction.degreeSensitivityRecords.exaltationDebilitationDistances.find(
        (r) => r.subject === planet
      );
    const nakProxRec: K05NakshatraBoundaryProximityRecord | undefined =
      bundle.k05Interaction.degreeSensitivityRecords.nakshatraBoundaryProximities.find(
        (r) => r.subject === planet
      );
    const boundaryRiskRec: K05BoundarySensitivityRecord | undefined =
      bundle.k05Interaction.degreeSensitivityRecords.boundaryRisks.find((r) => r.entity.id === planet);

    // N03 Circular Exaltation Arc Proximity (descriptive only)
    const exGate = evaluateQ01EligibilityGates({
      k01Repo,
      k03Authority: bundle.k03Authority,
      k05Interaction: bundle.k05Interaction,
      candidate: buildGateCandidate({
        catalogEntry: exProxEntry,
        entityRef: planetRef,
        evidenceIds: d1LonEv ? [d1LonEv.evidenceId] : [],
        rawNumericPresent: Boolean(d1LonEv && exDebRec),
        strictNonProvisional,
        usagePolicyTier,
      }),
      throwOnUnregistered: false,
      throwOnInvariantViolation: false,
    }).audit;
    phD02GatingAudits.push(exGate);

    const exProxQir = annotateDescriptiveIfCatalogFlagged(
      buildQuantitativeIndicatorRecord({
        indexId: Q02_PHI_IMD_ID,
        dimensionId: Q02_DIMENSION_TO_Q01_DIM_ID['PH-D02'],
        spec: catalogToQ01Spec(exProxEntry),
        entityRef: planetRef,
        gatingAudit: exGate,
        rawValue: exDebRec ? exDebRec.longitudeDeg : planetLonDeg,
        normalizationContext: exDebRec
          ? {
              angleA: exDebRec.longitudeDeg,
              angleB: exDebRec.exactExaltationDeg,
              orbLimit: 180,
              directed: false,
              provenanceNote: 'Descriptive circular proximity to Parama Uchcha (180 deg horizon).',
            }
          : undefined,
      }),
      exProxEntry
    );
    phD02Qirs.push(exProxQir);

    // N03 Circular Debilitation Arc Proximity (descriptive only)
    const debGate = evaluateQ01EligibilityGates({
      k01Repo,
      k03Authority: bundle.k03Authority,
      k05Interaction: bundle.k05Interaction,
      candidate: buildGateCandidate({
        catalogEntry: debProxEntry,
        entityRef: planetRef,
        evidenceIds: d1LonEv ? [d1LonEv.evidenceId] : [],
        rawNumericPresent: Boolean(d1LonEv && exDebRec),
        strictNonProvisional,
        usagePolicyTier,
      }),
      throwOnUnregistered: false,
      throwOnInvariantViolation: false,
    }).audit;
    phD02GatingAudits.push(debGate);

    const debProxQir = annotateDescriptiveIfCatalogFlagged(
      buildQuantitativeIndicatorRecord({
        indexId: Q02_PHI_IMD_ID,
        dimensionId: Q02_DIMENSION_TO_Q01_DIM_ID['PH-D02'],
        spec: catalogToQ01Spec(debProxEntry),
        entityRef: planetRef,
        gatingAudit: debGate,
        rawValue: exDebRec ? exDebRec.longitudeDeg : planetLonDeg,
        normalizationContext: exDebRec
          ? {
              angleA: exDebRec.longitudeDeg,
              angleB: exDebRec.exactDebilitationDeg,
              orbLimit: 180,
              directed: false,
              provenanceNote: 'Descriptive circular proximity to Parama Neecha (180 deg horizon).',
            }
          : undefined,
      }),
      debProxEntry
    );
    phD02Qirs.push(debProxQir);

    // N03 Nakshatra Boundary Proximity (descriptive only; half-span 6.666667 deg)
    const nakBoundarySpanDeg = 360 / 27 / 2;
    const nakGate = evaluateQ01EligibilityGates({
      k01Repo,
      k03Authority: bundle.k03Authority,
      k05Interaction: bundle.k05Interaction,
      candidate: buildGateCandidate({
        catalogEntry: nakProxEntry,
        entityRef: planetRef,
        evidenceIds: nakEv ? [nakEv.evidenceId] : d1LonEv ? [d1LonEv.evidenceId] : [],
        rawNumericPresent: Boolean(nakProxRec),
        strictNonProvisional,
        usagePolicyTier,
      }),
      throwOnUnregistered: false,
      throwOnInvariantViolation: false,
    }).audit;
    phD02GatingAudits.push(nakGate);

    const nakProxQir = annotateDescriptiveIfCatalogFlagged(
      buildQuantitativeIndicatorRecord({
        indexId: Q02_PHI_IMD_ID,
        dimensionId: Q02_DIMENSION_TO_Q01_DIM_ID['PH-D02'],
        spec: catalogToQ01Spec(nakProxEntry),
        entityRef: planetRef,
        gatingAudit: nakGate,
        rawValue: nakProxRec ? nakProxRec.nearestBoundaryDistanceDeg : null,
        normalizationContext: nakProxRec
          ? {
              angleA: nakProxRec.nearestBoundaryDistanceDeg,
              angleB: 0,
              orbLimit: nakBoundarySpanDeg,
              directed: false,
              provenanceNote: 'Descriptive proximity to nearest Nakshatra boundary (half-span 6.6667 deg).',
            }
          : undefined,
      }),
      nakProxEntry
    );
    phD02Qirs.push(nakProxQir);

    const condEv = pickBestEvidence(byCode('VEDIC_PLANET_OPERATING_CONDITIONS'));
    const isGandanta =
      Boolean(gandantaEv) ||
      getBool(condEv, 'is_gandanta') === true ||
      Boolean(boundaryRiskRec?.gandantaRisk);
    const signBoundaryRisk =
      Boolean(boundaryRiskRec?.signBoundaryRisk) ||
      (planetDegInSign !== null && (planetDegInSign < 1.0 || planetDegInSign > 29.0));
    const divisionalBoundarySensitivity = Boolean(boundaryRiskRec?.divisionalBoundarySensitivity);

    // Gandanta / Sandhi three-valued qualification
    const gandantaGate = evaluateQ01EligibilityGates({
      k01Repo,
      k03Authority: bundle.k03Authority,
      k05Interaction: bundle.k05Interaction,
      candidate: buildGateCandidate({
        catalogEntry: gandantaEntry,
        entityRef: planetRef,
        evidenceIds: [
          ...(gandantaEv ? [gandantaEv.evidenceId] : []),
          ...(condEv ? [condEv.evidenceId] : []),
          ...(d1LonEv ? [d1LonEv.evidenceId] : []),
        ],
        rawNumericPresent: Boolean(condEv || d1LonEv),
        strictNonProvisional,
        usagePolicyTier,
      }),
      throwOnUnregistered: false,
      throwOnInvariantViolation: false,
    }).audit;
    phD02GatingAudits.push(gandantaGate);

    const gandantaQir = annotateDescriptiveIfCatalogFlagged(
      buildQuantitativeIndicatorRecord({
        indexId: Q02_PHI_IMD_ID,
        dimensionId: Q02_DIMENSION_TO_Q01_DIM_ID['PH-D02'],
        spec: catalogToQ01Spec(gandantaEntry),
        entityRef: planetRef,
        gatingAudit: gandantaGate,
        rawValue: condEv || d1LonEv ? isGandanta || signBoundaryRisk : 'indeterminate',
      }),
      gandantaEntry
    );

    const phD02DimRecord = aggregateQ01Dimension({
      indexId: Q02_PHI_IMD_ID,
      dimensionId: Q02_DIMENSION_TO_Q01_DIM_ID['PH-D02'],
      entityId: planet,
      property: 'integrity',
      dimensionType: 'non_aggregatable',
      aggregationMethodId: 'A08',
      indicators: phD02Qirs,
      usagePolicyTier,
      nonAggregatableReason:
        'PH-D02 preserves non-cardinal ordinal D1 dignity, separated coordinate frames, and descriptive degree proximities without scalar averaging.',
    });

    const phD02Profile: Q02PositionalIntegrityDimensionProfile = {
      dimensionId: 'PH-D02',
      dimensionKey: 'positional_integrity',
      q01DimensionId: 'ph_d02_positional_integrity',
      planet,
      dimensionRecord: phD02DimRecord,
      indicatorRecords: [...phD02Qirs, gandantaQir],
      gatingAudits: phD02GatingAudits,
      d1Dignity: {
        label: dignityLabel,
        ordinalRank: dignityRank,
        totalLevels: 9,
        isCardinalized: false,
        normalizedValue: null,
        indicatorRecord: d1DigQir,
      },
      coordinateFrames: {
        wholeSignD1: {
          sign: natalSign,
          signIndex: d1SignIdx,
          house: d1House,
          degreeInSign: planetDegInSign,
          longitudeDeg: planetLonDeg,
        },
        bhavaChalit: {
          house: chalitHouse,
          rashiHouse: chalitRashiHouse,
          shiftedFromRashi,
          shiftDirection: computeChalitShiftDirection(chalitRashiHouse, chalitHouse),
        },
        kpPlacidus: {
          kpHouse: getNum(kpHouseEv, 'kp_house'),
          sign: getStr(kpHouseEv, 'sign'),
          starLord: getStr(kpSubEv, 'star_lord'),
          subLord: getStr(kpSubEv, 'sub_lord'),
          subSubLord: getStr(kpSubEv, 'sub_sub_lord'),
        },
        framesPreservedStrictlySeparate: true,
        sourceEvidenceIds: [
          ...(d1PlacementEv ? [d1PlacementEv.evidenceId] : []),
          ...(d1LonEv ? [d1LonEv.evidenceId] : []),
          ...(chalitEv ? [chalitEv.evidenceId] : []),
          ...(kpHouseEv ? [kpHouseEv.evidenceId] : []),
          ...(kpSubEv ? [kpSubEv.evidenceId] : []),
        ],
      },
      degreeGeometry: {
        nakshatra: getStr(nakEv, 'nakshatra') ?? nakProxRec?.nakshatraName ?? null,
        pada: getNum(nakEv, 'pada') ?? nakProxRec?.pada ?? null,
        nakshatraLord: getStr(nakEv, 'nakshatra_lord'),
        exactExaltationDeg: exDebRec?.exactExaltationDeg ?? null,
        distanceFromExaltationDeg: exDebRec?.distanceFromExaltationDeg ?? null,
        exaltationProximityIndicator: exProxQir,
        exactDebilitationDeg: exDebRec?.exactDebilitationDeg ?? null,
        distanceFromDebilitationDeg: exDebRec?.distanceFromDebilitationDeg ?? null,
        debilitationProximityIndicator: debProxQir,
        nearestNakshatraBoundaryDeg: nakProxRec?.nearestBoundaryDistanceDeg ?? null,
        nearNakshatraJunction: Boolean(nakProxRec?.nearNakshatraJunction),
        isGandanta,
        signBoundaryRisk,
        divisionalBoundarySensitivity,
        boundarySensitivityNote:
          boundaryRiskRec && boundaryRiskRec.reasons.length > 0
            ? boundaryRiskRec.reasons.join('; ')
            : isGandanta
            ? 'Planet lies inside a Water-Fire Gandanta junction.'
            : signBoundaryRisk
            ? 'Planet lies near a sign cusp (<1° or >29°).'
            : null,
      },
      empiricalStatus: 'not_validated',
    };

    // ========================================================================
    // C. PH-D03: Operating Condition, Combustion Margins & Kinematics (PH-F04)
    // ========================================================================
    const phD03GatingAudits: Q01GatingAuditRecord[] = [];
    const phD03AllQirs: QuantitativeIndicatorRecord[] = [];

    const combEv = pickBestEvidence(byCode('MODIFIER_COMBUSTION_ASTA'));
    const telemetryEv = pickBestEvidence(byCode('ASTRONOMICAL_BODY_TELEMETRY'));
    const k05Kin = bundle.k05Interaction.degreeSensitivityRecords.kinematicSpeedProfiles.find(
      (k) => k.subject === planet
    );
    const isRetrograde =
      planet === 'Sun' || planet === 'Moon'
        ? false
        : getBool(condEv, 'is_retrograde') ?? k05Kin?.isRetrograde ?? null;

    const combSpec = getCombustionThresholdSpec(planet, Boolean(isRetrograde));
    const solarArcDeg =
      planet === 'Sun'
        ? null
        : getNum(combEv, 'sun_separation_deg') ??
          getNum(condEv, 'sun_separation_deg') ??
          (planetLonDeg !== null && sunLongitudeDeg !== null
            ? round6(circularArcDeg(planetLonDeg, sunLongitudeDeg))
            : null);

    const activeCombThreshold =
      combSpec.applicableThresholdDeg ?? getNum(combEv, 'combustion_orb_deg') ?? getNum(condEv, 'combustion_orb_deg');
    const marginDeg =
      combSpec.applicabilityStatus !== 'excluded_luminary_source' &&
      activeCombThreshold !== null &&
      solarArcDeg !== null
        ? round6(activeCombThreshold - solarArcDeg)
        : null;

    const isCombustRaw =
      planet === 'Sun'
        ? null
        : getBool(condEv, 'is_combust') ??
          (combEv ? true : marginDeg !== null ? marginDeg >= 0 : null);

    const lunarPhaseContext =
      planet === 'Moon'
        ? {
            tithiName: null,
            paksha: moonKinematicRec?.moonPhaseInfo?.paksha ?? null,
            lunarIlluminationState:
              solarArcDeg !== null
                ? solarArcDeg <= 12
                  ? 'Amavasya_New_Moon_Zone'
                  : moonKinematicRec?.moonPhaseInfo?.paksha === 'Shukla'
                  ? 'Waxing_Shukla'
                  : 'Waning_Krishna'
                : null,
            elongationDeg: moonKinematicRec?.moonPhaseInfo?.sunMoonElongationDeg ?? solarArcDeg,
          }
        : null;

    const combustionRecord: Q02CombustionThresholdMarginRecord = {
      planet,
      applicabilityStatus: combSpec.applicabilityStatus,
      solarArcDeg,
      applicableThresholdDeg: activeCombThreshold,
      directThresholdDeg: combSpec.directThresholdDeg,
      retrogradeThresholdDeg: combSpec.retrogradeThresholdDeg,
      usedRetrogradeThreshold: combSpec.usedRetrogradeThreshold,
      marginDeg,
      isCombust: isCombustRaw,
      qualificationState:
        planet === 'Sun'
          ? 'not_applicable'
          : isCombustRaw === true
          ? 'true'
          : isCombustRaw === false
          ? 'false'
          : 'indeterminate',
      lunarPhaseContext,
      descriptiveNote:
        planet === 'Sun'
          ? 'Sun is the combusting luminary and is strictly excluded from solar combustion (PHL16).'
          : planet === 'Moon'
          ? `Moon proximity M = T - d (${marginDeg ?? 'N/A'}°) is evaluated strictly alongside Lunar Phase / Paksha rather than Tara-Graha combustion.`
          : `Descriptive Surya Siddhanta threshold margin M = T - d (${activeCombThreshold ?? '?'}° - ${solarArcDeg ?? '?'}° = ${marginDeg ?? 'N/A'}°; NOT a linear severity score).`,
      sourceEvidenceIds: [
        ...(combEv ? [combEv.evidenceId] : []),
        ...(condEv ? [condEv.evidenceId] : []),
      ],
      empiricalStatus: 'not_validated',
    };

    // Combustion descriptive threshold margin QIR
    const combMarginGate = evaluateQ01EligibilityGates({
      k01Repo,
      k03Authority: bundle.k03Authority,
      k05Interaction: bundle.k05Interaction,
      candidate: buildGateCandidate({
        catalogEntry: combMarginEntry,
        entityRef: planetRef,
        evidenceIds:
          combustionRecord.sourceEvidenceIds.length > 0
            ? combustionRecord.sourceEvidenceIds
            : d1LonEv
            ? [d1LonEv.evidenceId]
            : [],
        rawNumericPresent:
          isQ02IndicatorApplicableToSubject(combMarginEntry.indicatorKey, planet) &&
          marginDeg !== null &&
          activeCombThreshold !== null,
        strictNonProvisional,
        usagePolicyTier,
      }),
      throwOnUnregistered: false,
      throwOnInvariantViolation: false,
    }).audit;
    phD03GatingAudits.push(combMarginGate);

    let combMarginQir = annotateDescriptiveIfCatalogFlagged(
      buildQuantitativeIndicatorRecord({
        indexId: Q02_PHI_IMD_ID,
        dimensionId: Q02_DIMENSION_TO_Q01_DIM_ID['PH-D03'],
        spec: catalogToQ01Spec(combMarginEntry),
        entityRef: planetRef,
        gatingAudit: combMarginGate,
        rawValue:
          isQ02IndicatorApplicableToSubject(combMarginEntry.indicatorKey, planet)
            ? marginDeg
            : null,
        normalizationContext:
          activeCombThreshold !== null && activeCombThreshold > 0
            ? {
                midpoint: 0,
                halfSpan: activeCombThreshold,
                provenanceNote: combustionRecord.descriptiveNote,
              }
            : undefined,
      }),
      combMarginEntry
    );
    if (!isQ02IndicatorApplicableToSubject(combMarginEntry.indicatorKey, planet)) {
      combMarginQir = applySubjectExclusionNotApplicable(
        combMarginQir,
        'Sun excluded as combusting luminary (PHL16)'
      );
    }
    phD03AllQirs.push(combMarginQir);

    // Combustion three-valued qualification QIR
    const combQualGate = evaluateQ01EligibilityGates({
      k01Repo,
      k03Authority: bundle.k03Authority,
      k05Interaction: bundle.k05Interaction,
      candidate: buildGateCandidate({
        catalogEntry: combQualEntry,
        entityRef: planetRef,
        evidenceIds: combustionRecord.sourceEvidenceIds,
        rawNumericPresent:
          isQ02IndicatorApplicableToSubject(combQualEntry.indicatorKey, planet) &&
          isCombustRaw !== null,
        strictNonProvisional,
        usagePolicyTier,
      }),
      throwOnUnregistered: false,
      throwOnInvariantViolation: false,
    }).audit;
    phD03GatingAudits.push(combQualGate);

    let combQualQir = annotateDescriptiveIfCatalogFlagged(
      buildQuantitativeIndicatorRecord({
        indexId: Q02_PHI_IMD_ID,
        dimensionId: Q02_DIMENSION_TO_Q01_DIM_ID['PH-D03'],
        spec: catalogToQ01Spec(combQualEntry),
        entityRef: planetRef,
        gatingAudit: combQualGate,
        rawValue:
          planet === 'Sun'
            ? null
            : isCombustRaw === null
            ? 'indeterminate'
            : isCombustRaw,
      }),
      combQualEntry
    );
    if (planet === 'Sun') {
      combQualQir = applySubjectExclusionNotApplicable(
        combQualQir,
        'Sun excluded from combustion qualification'
      );
    }
    phD03AllQirs.push(combQualQir);

    // Kinematic motion & Retrogression (non-scalar; Sun/Moon excluded from retrogression)
    const retroApplicable = (Q02_TARA_GRAHAS as readonly string[]).includes(planet);
    const speedDegPerDay = getNum(telemetryEv, 'speed_deg_per_day') ?? k05Kin?.speedDegPerDay ?? null;
    const motionState =
      getStr(telemetryEv, 'motion_state') ??
      (isRetrograde === true
        ? 'retrograde'
        : k05Kin?.isStationaryCandidate
        ? 'stationary'
        : isRetrograde === false
        ? 'direct'
        : null);

    const retroGate = evaluateQ01EligibilityGates({
      k01Repo,
      k03Authority: bundle.k03Authority,
      k05Interaction: bundle.k05Interaction,
      candidate: buildGateCandidate({
        catalogEntry: retroEntry,
        entityRef: planetRef,
        evidenceIds: [
          ...(condEv ? [condEv.evidenceId] : []),
          ...(telemetryEv ? [telemetryEv.evidenceId] : []),
        ],
        rawNumericPresent: retroApplicable && isRetrograde !== null,
        strictNonProvisional,
        usagePolicyTier,
      }),
      throwOnUnregistered: false,
      throwOnInvariantViolation: false,
    }).audit;
    phD03GatingAudits.push(retroGate);

    let retroQir = annotateDescriptiveIfCatalogFlagged(
      buildQuantitativeIndicatorRecord({
        indexId: Q02_PHI_IMD_ID,
        dimensionId: Q02_DIMENSION_TO_Q01_DIM_ID['PH-D03'],
        spec: catalogToQ01Spec(retroEntry),
        entityRef: planetRef,
        gatingAudit: retroGate,
        rawValue: !retroApplicable
          ? null
          : isRetrograde === null
          ? 'indeterminate'
          : isRetrograde,
      }),
      retroEntry
    );
    if (!retroApplicable) {
      retroQir = applySubjectExclusionNotApplicable(
        retroQir,
        `${planet} is a luminary and never enters retrogression`
      );
    }
    phD03AllQirs.push(retroQir);

    // Graha Yuddha (strictly Tara Grahas; non-duplication note against Kala Yuddha Bala)
    const isTaraGraha = (Q02_TARA_GRAHAS as readonly string[]).includes(planet);
    const yuddhaModEvs = vedicEvidence.filter(
      (e) =>
        e.observation.code === 'MODIFIER_GRAHA_YUDDHA' &&
        (e.subject.id === planet || e.relatedEntities.some((rel) => rel.id === planet))
    );
    const primaryYuddhaMod = pickBestEvidence(yuddhaModEvs);
    const inGrahaYuddha = isTaraGraha
      ? Boolean(primaryYuddhaMod) || getBool(condEv, 'in_graha_yuddha') === true
      : null;

    let yuddhaRole: 'winner' | 'loser' | 'undetermined' | null = null;
    let yuddhaOpponent: string | null = null;
    if (isTaraGraha && inGrahaYuddha) {
      const roleStr = getStr(condEv, 'graha_yuddha_role');
      if (roleStr === 'winner' || roleStr === 'loser' || roleStr === 'undetermined') {
        yuddhaRole = roleStr;
      } else if (primaryYuddhaMod) {
        const w = getStr(primaryYuddhaMod, 'winner');
        const l = getStr(primaryYuddhaMod, 'loser');
        yuddhaRole = w === planet ? 'winner' : l === planet ? 'loser' : 'undetermined';
      }
      if (primaryYuddhaMod) {
        yuddhaOpponent =
          primaryYuddhaMod.subject.id === planet
            ? primaryYuddhaMod.relatedEntities[0]?.id ?? null
            : primaryYuddhaMod.subject.id;
      }
    }

    const kalaYuddhaBalaInShadbala = Boolean(
      isTaraGraha &&
        (bundle.k01Repository.natalEvidence.some(
          (e) =>
            e.subject.id === planet &&
            e.observation.code === 'SHADBALA_SUBCOMPONENT_BUCKET' &&
            e.measurements.some((m) => m.metric.toLowerCase().includes('yuddha'))
        ) ||
          primarySbEv?.observation.code === 'CANONICAL_SHADBALA_STRENGTH')
    );

    const yuddhaGate = evaluateQ01EligibilityGates({
      k01Repo,
      k03Authority: bundle.k03Authority,
      k05Interaction: bundle.k05Interaction,
      candidate: buildGateCandidate({
        catalogEntry: yuddhaEntry,
        entityRef: planetRef,
        evidenceIds: [
          ...(primaryYuddhaMod ? [primaryYuddhaMod.evidenceId] : []),
          ...(condEv ? [condEv.evidenceId] : []),
        ],
        rawNumericPresent: isTaraGraha && inGrahaYuddha !== null,
        strictNonProvisional,
        usagePolicyTier,
      }),
      throwOnUnregistered: false,
      throwOnInvariantViolation: false,
    }).audit;
    phD03GatingAudits.push(yuddhaGate);

    let yuddhaQir = annotateDescriptiveIfCatalogFlagged(
      buildQuantitativeIndicatorRecord({
        indexId: Q02_PHI_IMD_ID,
        dimensionId: Q02_DIMENSION_TO_Q01_DIM_ID['PH-D03'],
        spec: catalogToQ01Spec(yuddhaEntry),
        entityRef: planetRef,
        gatingAudit: yuddhaGate,
        rawValue: !isTaraGraha
          ? null
          : inGrahaYuddha === null
          ? 'indeterminate'
          : inGrahaYuddha,
      }),
      yuddhaEntry
    );
    if (!isTaraGraha) {
      yuddhaQir = applySubjectExclusionNotApplicable(
        yuddhaQir,
        `${planet} is exempt from Tara-Graha Graha Yuddha`
      );
    }
    phD03AllQirs.push(yuddhaQir);

    // Advanced Avasthas (strictly categorical & provisional, zero invented numeric scores)
    const avasthaEv = pickBestEvidence(byCode('VEDIC_ADVANCED_AVASTHAS'));
    const baladi = getStr(avasthaEv, 'baladi_avastha');
    const baladiRank = resolveBaladiRank(baladi);
    const avasthaGate = evaluateQ01EligibilityGates({
      k01Repo,
      k03Authority: bundle.k03Authority,
      k05Interaction: bundle.k05Interaction,
      candidate: buildGateCandidate({
        catalogEntry: avasthaEntry,
        entityRef: planetRef,
        evidenceIds: avasthaEv ? [avasthaEv.evidenceId] : [],
        rawNumericPresent: baladiRank !== null,
        strictNonProvisional,
        usagePolicyTier,
      }),
      throwOnUnregistered: false,
      throwOnInvariantViolation: false,
    }).audit;
    phD03GatingAudits.push(avasthaGate);

    const avasthaQir = annotateDescriptiveIfCatalogFlagged(
      buildQuantitativeIndicatorRecord({
        indexId: Q02_PHI_IMD_ID,
        dimensionId: Q02_DIMENSION_TO_Q01_DIM_ID['PH-D03'],
        spec: catalogToQ01Spec(avasthaEntry),
        entityRef: planetRef,
        gatingAudit: avasthaGate,
        rawValue: baladiRank !== null ? baladi : null,
        normalizationContext:
          baladiRank !== null
            ? {
                ordinalRank: baladiRank,
                totalLevels: 5,
                categoryLabel: baladi,
              }
            : undefined,
        limitations: ['provisional_avastha_convention', 'categorical_only_no_invented_multiplier'],
      }),
      avasthaEntry
    );
    phD03AllQirs.push(avasthaQir);

    const phD03DimRecord = aggregateQ01Dimension({
      indexId: Q02_PHI_IMD_ID,
      dimensionId: Q02_DIMENSION_TO_Q01_DIM_ID['PH-D03'],
      entityId: planet,
      property: 'stability',
      dimensionType: 'non_aggregatable',
      aggregationMethodId: 'A08',
      indicators: [combMarginQir, avasthaQir],
      usagePolicyTier,
      nonAggregatableReason:
        'PH-D03 preserves descriptive combustion margin (M = T - d), non-scalar retrogression, Tara-Graha Graha Yuddha, and provisional Avasthas without invented penalties.',
    });

    const phD03Profile: Q02OperatingConditionDimensionProfile = {
      dimensionId: 'PH-D03',
      dimensionKey: 'operating_condition',
      q01DimensionId: 'ph_d03_operating_condition',
      planet,
      dimensionRecord: phD03DimRecord,
      indicatorRecords: phD03AllQirs,
      gatingAudits: phD03GatingAudits,
      combustion: combustionRecord,
      kinematics: {
        motionState,
        isRetrograde,
        retrogradeApplicable: retroApplicable,
        isStationaryCandidate: Boolean(k05Kin?.isStationaryCandidate),
        speedDegPerDay,
        eclipticLatitudeDeg: getNum(telemetryEv, 'ecliptic_latitude_deg'),
        distanceAu: getNum(telemetryEv, 'distance_au'),
        forbidsUniversalRetrogradeBonus: true,
        forbidsUniversalRetrogradePenalty: true,
        cheshtaBalaOverlapNote:
          'Retrograde motion directly affects Cheshta Bala in PH-D01; operating condition preserves motion non-scalarly without duplicating Cheshta points (PHL09).',
        indicatorRecord: retroQir,
      },
      grahaYuddha: {
        applicableToPlanet: isTaraGraha,
        isTaraGraha,
        inGrahaYuddha,
        role: yuddhaRole,
        opponentPlanet: yuddhaOpponent,
        separationDeg: getNum(primaryYuddhaMod, 'separation_deg'),
        determinationBasis: getStr(primaryYuddhaMod, 'determination_basis'),
        kalaYuddhaBalaAlreadyInShadbala: kalaYuddhaBalaInShadbala,
        kalaYuddhaNonDuplicationNote:
          'Graha Yuddha in PH-D03 records planetary war operating status strictly categorically without re-applying Shadbala Kala Yuddha Bala adjustment (PH-A07 / §17).',
        indicatorRecord: yuddhaQir,
      },
      avasthas: {
        available: Boolean(avasthaEv),
        baladiAvastha: baladi,
        baladiStrengthPercent: getNum(avasthaEv, 'baladi_strength_percent'),
        jagradadiAvastha: getStr(avasthaEv, 'jagradadi_avastha'),
        deeptadiAvastha: getStr(avasthaEv, 'deeptadi_avastha'),
        trustCeiling: avasthaEv?.verification.propagatedTrust ?? 'blocked',
        categoricalOnlyZeroInventedScores: true,
        sourceEvidenceIds: avasthaEv ? [avasthaEv.evidenceId] : [],
      },
      empiricalStatus: 'not_validated',
    };

    const dimensionRecordMap: Q02DimensionRecordMap = {
      indexId: Q02_PHI_IMD_ID,
      entityId: planet,
      dimensionRecords: {
        [Q02_DIMENSION_TO_Q01_DIM_ID['PH-D01']]: phD01DimRecord,
        [Q02_DIMENSION_TO_Q01_DIM_ID['PH-D02']]: phD02DimRecord,
        [Q02_DIMENSION_TO_Q01_DIM_ID['PH-D03']]: phD03DimRecord,
      },
      topLevelAggregationMethodId: 'A08',
      compositeValue: null,
      compositeAuthorized: false,
      nonCompositeReason: Q02_CLASSICAL_PHI_IMD.nonCompositeReason,
      empiricalStatus: 'not_validated',
    };

    byPlanet[planet] = {
      planet,
      intrinsicCapacity: phD01Profile,
      positionalIntegrity: phD02Profile,
      operatingCondition: phD03Profile,
      dimensionRecordMap,
      allIndicators: [...phD01AllQirs, ...phD02Profile.indicatorRecords, ...phD03AllQirs],
    };
  }

  return {
    engineVersion: Q02_ENGINE_VERSION,
    indexId: Q02_PHI_IMD_ID,
    usagePolicyTier,
    strictNonProvisional,
    canonicalCompositePhi: null,
    compositeAuthorized: false,
    byPlanet,
    nonClassicalExclusions,
    empiricalStatus: 'not_validated',
  };
}

