/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — Q02 Phase 2
 * Planet-Specific Governance Policies (PH-F07), Dependency & Relational Integrity (PH-D04 / PH-F05),
 * and Divisional Condition Intelligence (PH-D05 / PH-F06).
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 * Zero LLM calls, zero live API calls, zero DB writes, zero mutation of K01–K07 / Q01 objects.
 * All outputs retain `empiricalStatus: 'not_validated'`.
 */

import { sha256Hex } from './lineage';
import { getDignity, SIGNS } from '../jyotishMath';
import type { AnalyticalKernelK01ToK07Bundle } from './k05k07Pipeline';
import {
  evaluateQ01EligibilityGates,
  evaluateQ01EvidenceIndependence,
} from './q01EligibilityAndIndependence';
import { buildQuantitativeIndicatorRecord } from './q01Normalization';
import {
  Q01NonFabricationError,
  type Q01EligibilityCandidate,
  type Q01GatingAuditRecord,
  type Q01IndependenceAuditRecord,
  type Q01IndependenceClass,
  type Q01MeasurementState,
  type Q01OverlapGroupResolution,
  type Q01PrerequisiteState,
  type Q01UsagePolicyTier,
  type QuantitativeDimensionRecord,
  type QuantitativeIndicatorRecord,
} from './q01Types';
import { aggregateQ01Dimension } from './q01WeightingAndAggregation';
import {
  ensureQ02RegistryRegistered,
  getQ02IndicatorCatalogEntry,
  Q02_CLASSICAL_PHI_IMD,
} from './q02Registry';
import {
  Q02_CLASSICAL_PLANETS,
  Q02_DIMENSION_TO_Q01_DIM_ID,
  Q02_PHI_IMD_ID,
  type Q02ClassicalPlanet,
  type Q02CyclicDependencyGroupSummary,
  type Q02DependencyIntegrityDimensionProfile,
  type Q02DependencyRole,
  type Q02DependencyTransmissionMechanism,
  type Q02DependencyTransmissionRecord,
  type Q02DivisionalConditionClassification,
  type Q02DivisionalConditionDimensionProfile,
  type Q02IndicatorCatalogEntry,
  type Q02PlanetPolicyEvaluationRecord,
  type Q02PlanetSpecificPolicyEntry,
} from './q02Types';
import type {
  CanonicalEvidenceObject,
  EvidenceEntityRef,
  PlanetaryStateSubjectName,
  PropagatedTrustLevel,
} from './types';

// ============================================================================
// 1. Read-Only Helpers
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
  const t = hit.value.trim();
  return t.length > 0 ? t : null;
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

function trustRank(trust: PropagatedTrustLevel): number {
  return trust === 'usable' ? 3 : trust === 'provisional' ? 2 : 1;
}

function makeEntityRef(subject: PlanetaryStateSubjectName | string): EvidenceEntityRef {
  return {
    type: subject === 'Ascendant' ? 'ascendant' : 'planet',
    id: subject === 'Ascendant' ? 'ascendant:Ascendant' : `planet:${subject}`,
    name: subject,
  };
}

function parseSubjectFromEntityId(entityId: string | null | undefined): PlanetaryStateSubjectName | null {
  if (!entityId) return null;
  if (entityId.startsWith('planet:')) {
    return entityId.slice('planet:'.length) as PlanetaryStateSubjectName;
  }
  if (entityId === 'ascendant:Ascendant') return 'Ascendant';
  return null;
}

const DIGNITY_ORDINAL_MAP: Readonly<Record<string, number>> = Object.freeze({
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

function resolveDignityRank(label: string | null): number | null {
  if (!label) return null;
  const key = label.toLowerCase().trim().replace(/[\s-]+/g, '_');
  return DIGNITY_ORDINAL_MAP[key] ?? null;
}

function classifyDignityQual(label: string | null): 'favourable' | 'neutral' | 'constrained' | 'unavailable' {
  const rank = resolveDignityRank(label);
  if (rank === null) return 'unavailable';
  if (rank >= 5) return 'favourable';
  if (rank === 4) return 'neutral';
  return 'constrained';
}

const MAITRI_SCORE_MAP: Readonly<Record<string, { label: string; score: number }>> = Object.freeze({
  adhi_mitra: { label: 'Adhi Mitra', score: 1.0 },
  ati_mitra: { label: 'Adhi Mitra', score: 1.0 },
  great_friend: { label: 'Adhi Mitra', score: 1.0 },
  best_friend: { label: 'Adhi Mitra', score: 1.0 },
  mitra: { label: 'Mitra', score: 0.5 },
  friend: { label: 'Mitra', score: 0.5 },
  sama: { label: 'Sama', score: 0.0 },
  neutral: { label: 'Sama', score: 0.0 },
  shatru: { label: 'Shatru', score: -0.5 },
  enemy: { label: 'Shatru', score: -0.5 },
  adhi_shatru: { label: 'Adhi Shatru', score: -1.0 },
  ati_shatru: { label: 'Adhi Shatru', score: -1.0 },
  great_enemy: { label: 'Adhi Shatru', score: -1.0 },
  bitter_enemy: { label: 'Adhi Shatru', score: -1.0 },
});

function parseMaitriValue(raw: string | null): { label: string; score: number } | null {
  if (!raw) return null;
  const key = raw.toLowerCase().trim().replace(/[\s-]+/g, '_');
  return MAITRI_SCORE_MAP[key] ?? null;
}

function makeMissingQir(params: {
  catalog: Q02IndicatorCatalogEntry;
  entityId: string;
  entityRef: EvidenceEntityRef;
  gatingAudit: Q01GatingAuditRecord;
  independenceAuditId?: string | null;
  limitation: string;
}): QuantitativeIndicatorRecord {
  return {
    indicatorId: `qir_${sha256Hex(
      `${Q02_PHI_IMD_ID}|${params.catalog.dimensionId}|${params.catalog.indicatorKey}|${params.entityId}|missing`
    ).slice(0, 20)}`,
    indexId: Q02_PHI_IMD_ID,
    dimensionId: params.catalog.q01DimensionId,
    indicatorKey: params.catalog.indicatorKey,
    entityId: params.entityId,
    entityRef: params.entityRef,
    property: params.catalog.property,
    scale: params.catalog.scale,
    measurementState: params.gatingAudit.overallEligible ? 'missing' : params.gatingAudit.resultingMeasurementState,
    rawValue: null,
    normalizedValue: null,
    normalizationMethodId: params.catalog.normalizationMethodId,
    trustCeiling: params.gatingAudit.trustCeiling,
    sourceEvidenceIds: params.gatingAudit.acceptedEvidenceIds,
    gatingAuditId: params.gatingAudit.auditId,
    independenceAuditId: params.independenceAuditId ?? null,
    transitionAuditId: null,
    limitations: [params.limitation],
    isDescriptiveOnly: params.catalog.isDescriptiveOnly,
    provenanceNote: params.catalog.description,
    empiricalStatus: 'not_validated',
  };
}

function buildGateCandidate(params: {
  catalog: Q02IndicatorCatalogEntry;
  planet: Q02ClassicalPlanet;
  evidenceIds: string[];
  usagePolicyTier: Q01UsagePolicyTier;
  strictNonProvisional: boolean;
  rawNumericPresent: boolean;
}): Q01EligibilityCandidate {
  return {
    indexId: Q02_PHI_IMD_ID,
    dimensionId: params.catalog.q01DimensionId,
    indicatorKey: params.catalog.indicatorKey,
    entityRef: makeEntityRef(params.planet),
    subjectName: params.planet,
    targetProperty: params.catalog.property,
    dimensionProperty: params.catalog.property,
    dimensionType: 'non_aggregatable',
    scale: params.catalog.scale,
    expectedFrame: params.catalog.requiredFrame,
    expectedTemporalScope: params.catalog.temporalScope,
    allowProvisionalEvidence: !params.strictNonProvisional,
    strictNonProvisional: params.strictNonProvisional,
    usagePolicyTier: params.usagePolicyTier,
    normalizationMethodId: params.catalog.normalizationMethodId,
    aggregationMethodId: 'A08',
    weightingPolicyId: null,
    domainKind: params.catalog.domainKind,
    evidenceIds: params.evidenceIds,
    modelClass: Q02_CLASSICAL_PHI_IMD.modelClass,
    rawNumericPresent: params.rawNumericPresent,
  };
}

// ============================================================================
// 2. PH-F07: Planet-Specific Applicability & Measurement Policies (Spec §27–35)
// ============================================================================

export const Q02_PLANET_POLICY_REGISTRY: Readonly<
  Record<Q02ClassicalPlanet, Q02PlanetSpecificPolicyEntry>
> = Object.freeze({
  Sun: Object.freeze({
    rulePolicyId: 'Q02_PH_F07_POLICY_SUN',
    applicablePlanet: 'Sun',
    requiredEvidence: Object.freeze([
      'CANONICAL_SHADBALA_STRENGTH',
      'VEDIC_D1_DIGNITY',
      'VEDIC_D1_SIGN_HOUSE_PLACEMENT',
      'VEDIC_VARGA_PLACEMENT',
      'VEDIC_D1_DISPOSITOR_DEPENDENCY',
    ]),
    affectedDimension: Object.freeze(['PH-D01', 'PH-D02', 'PH-D03', 'PH-D04', 'PH-D05'] as const),
    methodology:
      'Luminary source policy: preserves BPHS 6.5R vs Modern 5.0R minimum threshold sensitivity (Issue #5) and isolates solar authority/K03 roles strictly outside PHI.',
    qualification:
      'G03 blocks solar combustion, retrogression, and Graha Yuddha for Sun; authority classifications AC1-AC6 cannot boost Sun health.',
    interactionType: 'K05 R03_SUBJ_LUMINARY_RULE + PHL01 authority non-propagation',
    mathematicalMaturity: 'established_classical_calculation + descriptive threshold conventions',
    verification: 'R08 verified_internal (empiricalStatus="not_validated")',
    independenceImplications:
      'Isolates Dig/Kala/Ayana sources inside canonical Shadbala without counting solar authority or combustion absence as bonus.',
    planetGuards: Object.freeze([
      'authority_non_bonus_enforced',
      'solar_combustion_excluded_luminary_source',
      'retrogression_inapplicable_to_luminary',
      'graha_yuddha_excluded_for_sun',
      'issue_5_bphs_6_5r_vs_modern_5_0r_tracked',
    ]),
    forbidsPlanetaryMultipliers: true,
    unifiedFiveDimensionalModel: true,
    empiricalStatus: 'not_validated',
  }),
  Moon: Object.freeze({
    rulePolicyId: 'Q02_PH_F07_POLICY_MOON',
    applicablePlanet: 'Moon',
    requiredEvidence: Object.freeze([
      'CANONICAL_SHADBALA_STRENGTH',
      'VEDIC_D1_DIGNITY',
      'VEDIC_LUNAR_PHASE_PAKSHA',
      'VEDIC_PLANET_OPERATING_CONDITIONS',
      'VEDIC_VARGA_PLACEMENT',
    ]),
    affectedDimension: Object.freeze(['PH-D01', 'PH-D02', 'PH-D03', 'PH-D04', 'PH-D05'] as const),
    methodology:
      'Luminary lunar-phase policy: tracks Paksha/Tithi/elongation context cleanly while treating Moon Cheshta Bala as provisional (Issue #3).',
    qualification:
      'Excludes retrogression and Tara-Graha Graha Yuddha; forbids universal waxing=good / waning=bad scalar scoring rules.',
    interactionType: 'K05 R03_SUBJ_LUMINARY_RULE + Issue #3 provisional Cheshta caveat',
    mathematicalMaturity: 'provisional_convention_for_cheshta + non_scalar_phase_context',
    verification: 'R08 verified_internal with provisional caveat (empiricalStatus="not_validated")',
    independenceImplications:
      'Prevents Paksha/Moon-phase context from double-counting Paksha Bala already embedded inside canonical Kala Bala.',
    planetGuards: Object.freeze([
      'lunar_phase_not_tara_combustion',
      'forbids_universal_waxing_waning_scalar_rule',
      'paksha_bala_non_duplication_enforced',
      'issue_3_moon_cheshta_provisional_caveat',
      'retrogression_and_graha_yuddha_excluded',
    ]),
    forbidsPlanetaryMultipliers: true,
    unifiedFiveDimensionalModel: true,
    empiricalStatus: 'not_validated',
  }),
  Mars: Object.freeze({
    rulePolicyId: 'Q02_PH_F07_POLICY_MARS',
    applicablePlanet: 'Mars',
    requiredEvidence: Object.freeze([
      'CANONICAL_SHADBALA_STRENGTH',
      'VEDIC_D1_DIGNITY',
      'VEDIC_PLANET_OPERATING_CONDITIONS',
      'VEDIC_VARGA_PLACEMENT',
    ]),
    affectedDimension: Object.freeze(['PH-D01', 'PH-D02', 'PH-D03', 'PH-D04', 'PH-D05'] as const),
    methodology:
      'Tara-Graha Kuja policy: evaluates 17 deg combustion threshold margin, kinematics, and planetary war while blocking natural-malefic health penalties.',
    qualification:
      'PHL02 forbids penalizing Mars PHI for natural maleficity; special 4th/8th Drishti and Mangal/Kuja Dosha governance remain separated from intrinsic health.',
    interactionType: 'K05 R03_SUBJ_TARA_GRAHA_MODIFICATION + PHL02 neutrality',
    mathematicalMaturity: 'established_classical_calculation + descriptive orb margins',
    verification: 'R08 verified_internal (empiricalStatus="not_validated")',
    independenceImplications:
      'Keeps Graha Yuddha categorical and non-duplicated with Kala Yuddha Bala inside Shadbala.',
    planetGuards: Object.freeze([
      'no_natural_malefic_health_penalty',
      'tara_graha_combustion_17deg_margin',
      'non_scalar_retrogression_policy',
      'graha_yuddha_kala_yuddha_non_duplication',
      'authority_and_dosha_isolated_from_phi',
    ]),
    forbidsPlanetaryMultipliers: true,
    unifiedFiveDimensionalModel: true,
    empiricalStatus: 'not_validated',
  }),
  Mercury: Object.freeze({
    rulePolicyId: 'Q02_PH_F07_POLICY_MERCURY',
    applicablePlanet: 'Mercury',
    requiredEvidence: Object.freeze([
      'CANONICAL_SHADBALA_STRENGTH',
      'VEDIC_D1_DIGNITY',
      'VEDIC_PLANET_OPERATING_CONDITIONS',
      'VEDIC_VARGA_PLACEMENT',
    ]),
    affectedDimension: Object.freeze(['PH-D01', 'PH-D02', 'PH-D03', 'PH-D04', 'PH-D05'] as const),
    methodology:
      'Tara-Graha Budha policy: applies motion-aware solar combustion orbs (14 deg direct / 12 deg retrograde) and degree-proximity association tracking without automatic conjunction heuristics.',
    qualification:
      'Separates neutral/conditional nature and close solar/Budhaditya proximity from arbitrary benefic/malefic scalar multipliers.',
    interactionType: 'K05 R03_SUBJ_TARA_GRAHA_MODIFICATION + retrograde orb sensitivity',
    mathematicalMaturity: 'established_classical_calculation + uncalibrated conjunction sensitivity',
    verification: 'R08 verified_internal (empiricalStatus="not_validated")',
    independenceImplications:
      'Preserves conjunction orbs separately from K05 Yogas and isolates Naisargika/Drik Bala inside Shadbala.',
    planetGuards: Object.freeze([
      'motion_aware_combustion_14deg_direct_12deg_retro',
      'association_context_non_presumed_malefic_or_benefic',
      'non_scalar_retrogression_policy',
      'graha_yuddha_kala_yuddha_non_duplication',
    ]),
    forbidsPlanetaryMultipliers: true,
    unifiedFiveDimensionalModel: true,
    empiricalStatus: 'not_validated',
  }),
  Jupiter: Object.freeze({
    rulePolicyId: 'Q02_PH_F07_POLICY_JUPITER',
    applicablePlanet: 'Jupiter',
    requiredEvidence: Object.freeze([
      'CANONICAL_SHADBALA_STRENGTH',
      'VEDIC_D1_DIGNITY',
      'VEDIC_VARGA_PLACEMENT',
      'VEDIC_D1_DISPOSITOR_DEPENDENCY',
    ]),
    affectedDimension: Object.freeze(['PH-D01', 'PH-D02', 'PH-D03', 'PH-D04', 'PH-D05'] as const),
    methodology:
      'Tara-Graha Guru policy: enforces strict non-bonus for natural benefic status (PHL02), keeping D1 debilitation, D9 exaltation, Shadbala, and Neecha Bhanga (I05) explicitly separated.',
    qualification:
      'PHL11/PHL15: Neecha Bhanga or D9 exaltation never erases raw D1 debilitation; Tara-Graha combustion (11 deg) and war rules apply.',
    interactionType: 'K05 R03_SUBJ_TARA_GRAHA_MODIFICATION + PHL02/PHL11/PHL15 separation',
    mathematicalMaturity: 'classical_qualification_rule (NB1-NB4) + uncalibrated interaction weights',
    verification: 'R08 verified_internal (empiricalStatus="not_validated")',
    independenceImplications:
      'Tracks D1/D9 contrast and NB1-NB4 independently from Varga Vimshopaka totals.',
    planetGuards: Object.freeze([
      'no_natural_benefic_auto_bonus',
      'd1_debilitation_d9_exaltation_neecha_bhanga_kept_distinct',
      'tara_graha_combustion_11deg_margin',
      'non_scalar_retrogression_policy',
    ]),
    forbidsPlanetaryMultipliers: true,
    unifiedFiveDimensionalModel: true,
    empiricalStatus: 'not_validated',
  }),
  Venus: Object.freeze({
    rulePolicyId: 'Q02_PH_F07_POLICY_VENUS',
    applicablePlanet: 'Venus',
    requiredEvidence: Object.freeze([
      'CANONICAL_SHADBALA_STRENGTH',
      'VEDIC_D1_DIGNITY',
      'VEDIC_PLANET_OPERATING_CONDITIONS',
      'VEDIC_VARGA_PLACEMENT',
    ]),
    affectedDimension: Object.freeze(['PH-D01', 'PH-D02', 'PH-D03', 'PH-D04', 'PH-D05'] as const),
    methodology:
      'Tara-Graha Shukra policy: enforces motion-aware combustion orbs (10 deg direct / 8 deg retrograde) and preserves classical directional/functional caveats without inventing exception multipliers.',
    qualification:
      'Forbids natural-benefic bonus (PHL02) and isolates functional/marriage/house lordship authority (PHL01/PHL03).',
    interactionType: 'K05 R03_SUBJ_TARA_GRAHA_MODIFICATION + motion-aware combustion',
    mathematicalMaturity: 'established_classical_calculation + descriptive orb thresholds',
    verification: 'R08 verified_internal (empiricalStatus="not_validated")',
    independenceImplications:
      'Avoids double-counting Venus brightness/Drik/Sthana aspects across Shadbala and relational transmissions.',
    planetGuards: Object.freeze([
      'motion_aware_combustion_10deg_direct_8deg_retro',
      'no_natural_benefic_auto_bonus',
      'conditional_thresholds_kept_non_cardinal',
      'non_scalar_retrogression_policy',
    ]),
    forbidsPlanetaryMultipliers: true,
    unifiedFiveDimensionalModel: true,
    empiricalStatus: 'not_validated',
  }),
  Saturn: Object.freeze({
    rulePolicyId: 'Q02_PH_F07_POLICY_SATURN',
    applicablePlanet: 'Saturn',
    requiredEvidence: Object.freeze([
      'CANONICAL_SHADBALA_STRENGTH',
      'VEDIC_D1_DIGNITY',
      'VEDIC_PLANET_OPERATING_CONDITIONS',
      'VEDIC_VARGA_PLACEMENT',
    ]),
    affectedDimension: Object.freeze(['PH-D01', 'PH-D02', 'PH-D03', 'PH-D04', 'PH-D05'] as const),
    methodology:
      'Tara-Graha Shani policy: strictly isolates structural indispensability, longevity/Dusthana lordship governance (K03/K06), and natural malefic labels from intrinsic planetary health.',
    qualification:
      'PHL01/PHL02/PHL03: Saturn house-governance authority or natural malefic status never reduces or amplifies PHI.',
    interactionType: 'K05 R03_SUBJ_TARA_GRAHA_MODIFICATION + PHL01 structural isolation',
    mathematicalMaturity: 'established_classical_calculation + categorical governance isolation',
    verification: 'R08 verified_internal (empiricalStatus="not_validated")',
    independenceImplications:
      'Separates K06 dependency centrality / Dusthana authority cleanly from PH-D01..PH-D05 health metrics.',
    planetGuards: Object.freeze([
      'structural_indispensability_and_house_governance_isolated_from_health',
      'no_natural_malefic_health_penalty',
      'tara_graha_combustion_15deg_margin',
      'non_scalar_retrogression_policy',
    ]),
    forbidsPlanetaryMultipliers: true,
    unifiedFiveDimensionalModel: true,
    empiricalStatus: 'not_validated',
  }),
});

export function evaluateQ02PlanetPolicies(params: {
  bundle: AnalyticalKernelK01ToK07Bundle;
  strictNonProvisional?: boolean;
}): Record<Q02ClassicalPlanet, Q02PlanetPolicyEvaluationRecord> {
  const { bundle, strictNonProvisional = false } = params;
  const out = {} as Record<Q02ClassicalPlanet, Q02PlanetPolicyEvaluationRecord>;

  for (const planet of Q02_CLASSICAL_PLANETS) {
    const policy = Q02_PLANET_POLICY_REGISTRY[planet];
    const entityId = `planet:${planet}`;
    const targetProfile = bundle.k05Interaction.targetProfiles.byEntityId[entityId];
    const opEv = bundle.k01Repository.natalEvidence.find(
      (e) =>
        e.subject.id === planet &&
        e.frame === 'vedic_lahiri' &&
        e.observation.code === 'VEDIC_PLANET_OPERATING_CONDITIONS'
    );
    const phaseEv = bundle.k01Repository.natalEvidence.find(
      (e) => e.subject.id === 'Moon' && e.observation.code === 'VEDIC_LUNAR_PHASE_PAKSHA'
    );
    const hasAuthorityContext = bundle.k03Authority.cearRecords.some(
      (c) => c.subject.id === entityId || c.subject.id === planet || c.subject.name === planet
    );
    const hasNbAudit =
      bundle.k05Interaction.neechaBhangaAudit.some((nb) => nb.subject === planet) ||
      bundle.k01Repository.natalEvidence.some(
        (e) =>
          e.subject.id === planet &&
          e.observation.code === 'VEDIC_D1_DIGNITY' &&
          e.verification.propagatedTrust !== 'blocked' &&
          e.measurements.some(
            (m) =>
              m.metric === 'dignity' &&
              typeof m.value === 'string' &&
              m.value.toLowerCase().trim() === 'debilitated'
          )
      );

    const enforcedGuards = [...policy.planetGuards];
    if (hasAuthorityContext) {
      enforcedGuards.push('k03_authority_ac1_ac6_isolated_non_multiplier');
    }
    if (hasNbAudit && planet === 'Jupiter') {
      enforcedGuards.push('neecha_bhanga_audit_inspected_separately');
    }

    const excludedRulesOrMetrics = [...(targetProfile?.excludedMetrics ?? [])];
    if (planet === 'Sun') {
      if (!excludedRulesOrMetrics.includes('solar_combustion')) excludedRulesOrMetrics.push('solar_combustion');
      if (!excludedRulesOrMetrics.includes('retrogression')) excludedRulesOrMetrics.push('retrogression');
      if (!excludedRulesOrMetrics.includes('graha_yuddha')) excludedRulesOrMetrics.push('graha_yuddha');
    } else if (planet === 'Moon') {
      if (!excludedRulesOrMetrics.includes('retrogression')) excludedRulesOrMetrics.push('retrogression');
      if (!excludedRulesOrMetrics.includes('graha_yuddha')) excludedRulesOrMetrics.push('graha_yuddha');
    }

    const provisionalCaveats = [...(targetProfile?.provisionalFlags ?? [])];
    if (planet === 'Moon' && strictNonProvisional) {
      provisionalCaveats.push('strict_non_provisional_flags_moon_cheshta_exposure');
    }

    const contextualFlags: string[] = [];
    if (getBool(opEv, 'is_retrograde') === true) contextualFlags.push('retrograde_vakra_observed');
    if (getBool(opEv, 'is_combust') === true && planet !== 'Sun') contextualFlags.push('combust_asta_observed');
    if (planet === 'Moon' && phaseEv) {
      const paksha = getStr(phaseEv, 'paksha');
      if (paksha) contextualFlags.push(`lunar_paksha:${paksha}`);
    }

    out[planet] = {
      planet,
      policy,
      enforcedGuards: Array.from(new Set(enforcedGuards)),
      excludedRulesOrMetrics: Array.from(new Set(excludedRulesOrMetrics)),
      provisionalCaveats: Array.from(new Set(provisionalCaveats)),
      contextualFlags,
      empiricalStatus: 'not_validated',
    };
  }

  return out;
}

// ============================================================================
// 3. PH-D04: Dependency & Relational Integrity (PH-F05, Tarjan SCC Safe)
// ============================================================================

export interface Q02DependencyAggregationProbeInput {
  mode: 'A03' | 'A04' | 'A05';
  planet: Q02ClassicalPlanet;
  channelValues: ReadonlyArray<{
    channelKey: string;
    value: number | null;
    mandatory?: boolean;
    provisional?: boolean;
    sufficientAlternative?: boolean;
  }>;
  prerequisiteStates?: readonly Q01PrerequisiteState[];
  conditionalSubAggregationMethodId?: 'A01' | 'A02' | 'A03' | 'A04';
  vetoThreshold?: number;
  sufficiencyThreshold?: number;
  explicitWeights?: Readonly<Record<string, number>> | null;
  usagePolicyTier?: Q01UsagePolicyTier;
}

export function evaluateQ02DependencyAggregationMode(
  input: Q02DependencyAggregationProbeInput
): QuantitativeDimensionRecord {
  ensureQ02RegistryRegistered();
  const cat = getQ02IndicatorCatalogEntry('dependency_channel_pathway_score')!;
  const entityId = `planet:${input.planet}`;
  const entityRef = makeEntityRef(input.planet);
  const usagePolicyTier = input.usagePolicyTier ?? 'analytical';

  const indicatorRecords: QuantitativeIndicatorRecord[] = input.channelValues.map((ch) => {
    if (ch.value !== null && (!Number.isFinite(ch.value) || ch.value < 0)) {
      throw new Q01NonFabricationError(
        `Dependency channel "${ch.channelKey}" value must be finite non-negative or null.`
      );
    }
    const measState: Q01MeasurementState =
      ch.value === null ? 'missing' : ch.provisional ? 'provisional' : 'measured';
    return {
      indicatorId: `qir_dep_${sha256Hex(`${input.planet}|${input.mode}|${ch.channelKey}`).slice(0, 16)}`,
      indexId: Q02_PHI_IMD_ID,
      dimensionId: cat.q01DimensionId,
      indicatorKey: ch.channelKey,
      entityId,
      entityRef,
      property: 'resilience',
      scale: cat.scale,
      measurementState: measState,
      rawValue: ch.value,
      normalizedValue: ch.value === null ? null : round6(ch.value),
      normalizationMethodId: 'N01',
      trustCeiling: ch.provisional ? 'provisional' : 'usable',
      sourceEvidenceIds: [`probe_dep:${input.planet}:${ch.channelKey}`],
      gatingAuditId: `qgate_dep_${input.planet}_${ch.channelKey}`,
      independenceAuditId: null,
      transitionAuditId: null,
      limitations: [],
      empiricalStatus: 'not_validated',
    };
  });

  const sufficientAlternativeKeys = input.channelValues
    .filter((c) => c.sufficientAlternative !== false)
    .map((c) => c.channelKey);
  const indicatorsForMode =
    input.mode === 'A03' && input.channelValues.some((c) => c.mandatory === true)
      ? indicatorRecords.filter((_, idx) => input.channelValues[idx]?.mandatory === true)
      : indicatorRecords;

  return aggregateQ01Dimension({
    indexId: Q02_PHI_IMD_ID,
    dimensionId: cat.q01DimensionId,
    entityId,
    property: 'resilience',
    dimensionType:
      input.mode === 'A03'
        ? 'mandatory_prerequisite'
        : input.mode === 'A04'
        ? 'alternative_sufficient'
        : 'complementary',
    aggregationMethodId: input.mode,
    weightingPolicyId:
      input.mode === 'A05' &&
      (input.conditionalSubAggregationMethodId === 'A01' ||
        input.conditionalSubAggregationMethodId === 'A02')
        ? 'W01'
        : null,
    explicitWeights: input.explicitWeights ?? null,
    explicitDeclarationRationale:
      input.explicitWeights ? 'Explicit dependency channel probe weights.' : undefined,
    indicators: indicatorsForMode,
    vetoThreshold: input.vetoThreshold,
    sufficientAlternativeKeys,
    sufficiencyThreshold: input.sufficiencyThreshold,
    prerequisiteStates: input.prerequisiteStates,
    conditionalSubAggregationMethodId: input.conditionalSubAggregationMethodId,
    usagePolicyTier,
  });
}

export function buildQ02CyclicDependencyGroups(
  bundle: AnalyticalKernelK01ToK07Bundle
): Q02CyclicDependencyGroupSummary[] {
  const safeguards = bundle.k05Interaction.dependencyTransmissionRecords.cyclicDispositorSafeguards;
  const d1Frame = bundle.k04Relational.dispositorAnalysis.frames['vedic_lahiri'];
  const groups: Q02CyclicDependencyGroupSummary[] = [];
  const seenSccIds = new Set<string>();

  for (const sg of safeguards) {
    seenSccIds.add(sg.sccId);
    groups.push({
      sccId: sg.sccId,
      sccType: sg.sccType,
      chartFrame: sg.chartFrame,
      members: [...sg.members],
      isTerminalSink: sg.isTerminalSink,
      directCycleEdges: sg.directCycleEdges.map((e) => ({ ...e })),
      upstreamFeedingEntities: [...sg.upstreamFeedingEntities],
      singleFinalDispositorInvented: false,
      recursivePhiProhibited: true,
      firstOrderOnly: true,
      collectiveCyclicTransmissionStatus: 'unresolved',
      reason: sg.reason,
      empiricalStatus: 'not_validated',
    });
  }

  if (d1Frame) {
    for (const scc of d1Frame.sccs) {
      if (!scc.isCycle || seenSccIds.has(scc.sccId)) continue;
      const memberSet = new Set(scc.members);
      const directCycleEdges: Array<{ fromEntityId: string; toEntityId: string }> = [];
      for (const m of scc.members) {
        const t = d1Frame.directDispositorByEntity[m];
        if (t && memberSet.has(t)) directCycleEdges.push({ fromEntityId: m, toEntityId: t });
      }
      const upstreamFeedingEntities = Object.values(d1Frame.subjectProfiles)
        .filter((p): p is NonNullable<typeof p> => Boolean(p))
        .filter((p) => !memberSet.has(p.entityId) && d1Frame.terminalBasins.some((b) => b.sinkSccId === scc.sccId && b.assignedEntities.includes(p.entityId)))
        .map((p) => p.entityId)
        .sort((a, b) => a.localeCompare(b));

      groups.push({
        sccId: scc.sccId,
        sccType: scc.sccType,
        chartFrame: d1Frame.chartFrame,
        members: [...scc.members].sort((a, b) => a.localeCompare(b)),
        isTerminalSink: scc.isTerminalSink,
        directCycleEdges,
        upstreamFeedingEntities,
        singleFinalDispositorInvented: false,
        recursivePhiProhibited: true,
        firstOrderOnly: true,
        collectiveCyclicTransmissionStatus: 'unresolved',
        reason: `Tarjan SCC ${scc.sccId} (${scc.members.join(' <-> ')}) preserved collectively without inventing a single final dispositor or recursive PHI.`,
        empiricalStatus: 'not_validated',
      });
    }
  }

  return groups.sort((a, b) => a.sccId.localeCompare(b.sccId));
}

export function evaluateQ02DependencyIntegrityDimension(params: {
  bundle: AnalyticalKernelK01ToK07Bundle;
  usagePolicyTier?: Q01UsagePolicyTier;
  strictNonProvisional?: boolean;
  optionalChannelProbeByPlanet?: Partial<Record<Q02ClassicalPlanet, Q02DependencyAggregationProbeInput[]>>;
  includePairClassifications?: boolean;
}): {
  phD04ByPlanet: Record<Q02ClassicalPlanet, Q02DependencyIntegrityDimensionProfile>;
  cyclicDependencyGroups: Q02CyclicDependencyGroupSummary[];
} {
  ensureQ02RegistryRegistered();
  const {
    bundle,
    usagePolicyTier = 'analytical',
    strictNonProvisional = false,
    optionalChannelProbeByPlanet,
    includePairClassifications = true,
  } = params;

  const cyclicDependencyGroups = buildQ02CyclicDependencyGroups(bundle);
  const d1Frame = bundle.k04Relational.dispositorAnalysis.frames['vedic_lahiri'];
  const nigEdges = bundle.k04Relational.nig.edges;
  const i10List = bundle.k05Interaction.dependencyTransmissionRecords.transmissions;
  const maitriCatalog = getQ02IndicatorCatalogEntry('relational_channel_support_vs_constraint')!;
  const chainCatalog = getQ02IndicatorCatalogEntry('dispositor_dependency_chain_integrity')!;

  const phD04ByPlanet = {} as Record<Q02ClassicalPlanet, Q02DependencyIntegrityDimensionProfile>;

  for (const planet of Q02_CLASSICAL_PLANETS) {
    const entityId = `planet:${planet}`;
    const entityRef = makeEntityRef(planet);
    const subjProfile = d1Frame?.subjectProfiles[planet];
    const directDispSubject = subjProfile?.directDispositorSubject ?? null;
    const directDispEntityId = subjProfile?.directDispositorEntityId ?? null;
    const sccId = subjProfile?.sccId ?? null;
    const inCycle = Boolean(subjProfile?.properties.depth.isInCycle);
    const cyclicGroup =
      cyclicDependencyGroups.find(
        (g) => g.members.includes(entityId) || (sccId !== null && g.sccId === sccId)
      ) ?? null;

    // 1. Panchadha Maitri between planet and its direct sign dispositor (G01-G10 gated, N02 normalized)
    const maitriEv = directDispSubject && directDispSubject !== planet
      ? bundle.k01Repository.natalEvidence.find((e) => {
          if (e.observation.code !== 'PANCHADHA_MAITRI_PAIR' || e.frame !== 'vedic_lahiri') return false;
          const pairMatches =
            (e.subject.id === planet && getStr(e, 'other_planet') === directDispSubject) ||
            (e.subject.id === planet && e.relatedEntities.some((r) => r.name === directDispSubject));
          return pairMatches;
        })
      : undefined;

    const rawMaitriLabel =
      getStr(maitriEv, 'compound_relationship') ??
      getStr(maitriEv, 'panchadha_maitri') ??
      getStr(maitriEv, 'relationship');
    const parsedMaitri = parseMaitriValue(rawMaitriLabel);

    const maitriEvidenceIds = maitriEv ? [maitriEv.evidenceId] : [];
    const maitriGate = evaluateQ01EligibilityGates({
      candidate: buildGateCandidate({
        catalog: maitriCatalog,
        planet,
        evidenceIds: maitriEvidenceIds,
        usagePolicyTier,
        strictNonProvisional,
        rawNumericPresent: parsedMaitri !== null,
      }),
      k01Repo: bundle.k01Repository,
      k03Authority: bundle.k03Authority,
      k05Interaction: bundle.k05Interaction,
      throwOnUnregistered: false,
      throwOnInvariantViolation: false,
    });

    const maitriQir: QuantitativeIndicatorRecord =
      maitriGate.audit.overallEligible && parsedMaitri !== null
        ? buildQuantitativeIndicatorRecord({
            indexId: Q02_PHI_IMD_ID,
            dimensionId: maitriCatalog.q01DimensionId,
            spec: {
              indicatorKey: maitriCatalog.indicatorKey,
              property: maitriCatalog.property,
              scale: maitriCatalog.scale,
              normalizationMethodId: 'N02',
            },
            entityRef,
            gatingAudit: maitriGate.audit,
            rawValue: parsedMaitri.score,
            normalizationContext: {
              midpoint: 0,
              halfSpan: 1,
              provenanceNote: `Panchadha Maitri (${parsedMaitri.label}) with sign dispositor ${directDispSubject ?? 'unknown'}.`,
            },
            limitations:
              directDispSubject === planet
                ? ['Self-disposited in own sign; Panchadha Maitri with external dispositor omitted cleanly.']
                : [],
          })
        : makeMissingQir({
            catalog: maitriCatalog,
            entityId,
            entityRef,
            gatingAudit: maitriGate.audit,
            limitation:
              directDispSubject === planet
                ? 'Planet is self-disposited in own sign; external dispositor Maitri not applicable.'
                : 'No external sign-dispositor Panchadha Maitri measurement available (PHL19 missing != 0).',
          });

    // 2. Qualified transmissions list (first-order sign dispositor, nakshatra, parivartana, aspects, conjunctions, cyclic)
    const transmissions: Q02DependencyTransmissionRecord[] = [];
    const dispK05I10 = i10List.find(
      (r) => r.dependentEntity.id === entityId && r.channel === 'd1_sign_dispositor'
    );
    const dispQualObs = subjProfile?.properties.quality.directDispositorObservation;

    if (directDispSubject && directDispEntityId) {
      transmissions.push({
        transmissionId: `qtx_${sha256Hex(`${entityId}|sign_disp|${directDispEntityId}`).slice(0, 18)}`,
        sourceEntity: makeEntityRef(directDispSubject),
        targetPlanet: planet,
        relationshipType: 'd1_sign_dispositor',
        relevantHealthProperty: 'resilience',
        transmissionMechanism: inCycle ? 'cyclic_collective_unresolved' : 'first_order_dispositor',
        dependencyRole: 'mandatory',
        qualificationState: inCycle ? 'unresolved_cyclic' : 'true',
        sourceCondition: {
          status: subjProfile?.properties.quality.qualitativeSummary ?? 'observed',
          dignityClass: dispQualObs?.dignityClass ?? null,
          shadbalaStatus: dispQualObs?.capacityStatus ?? null,
          trustCeiling: dispQualObs?.trustCeiling ?? 'unavailable',
          notes: dispK05I10
            ? [dispK05I10.dispositorQualitySummary]
            : ['First-order dispositor condition retained without intrinsic * dispositor scalar multiplication.'],
        },
        modificationHistoryRef: dispK05I10?.recordId ?? null,
        independence: 'independent',
        residualEffect: inCycle
          ? 'Tarjan SCC cyclic dispositor safeguard applied: first-order link recorded, recursive PHI and collective loop scoring strictly blocked.'
          : `First-order sign dispositor (${directDispSubject}) tracked without multiplying intrinsic health by dispositor health.`,
        evidenceIds: [...(subjProfile?.sourceEvidenceIds ?? [])],
        empiricalStatus: 'not_validated',
      });
    }

    // Nakshatra dispositor channel
    const nakLordId = subjProfile?.properties.redundancy.nakshatraLordEntityId ?? null;
    const nakLordSubj = parseSubjectFromEntityId(nakLordId);
    const nakEv = bundle.k01Repository.natalEvidence.find(
      (e) =>
        e.subject.id === planet &&
        e.frame === 'vedic_lahiri' &&
        e.observation.code === 'VEDIC_NAKSHATRA_PADA'
    );
    const nakDistinct = Boolean(nakLordId && nakLordId !== directDispEntityId);
    if (nakLordId && nakLordSubj) {
      const nakIndep: Q01IndependenceClass = nakDistinct
        ? 'independent'
        : 'shared_upstream_dependency';
      transmissions.push({
        transmissionId: `qtx_${sha256Hex(`${entityId}|nak_disp|${nakLordId}`).slice(0, 18)}`,
        sourceEntity: makeEntityRef(nakLordSubj),
        targetPlanet: planet,
        relationshipType: 'nakshatra_dispositor',
        relevantHealthProperty: 'integrity',
        transmissionMechanism: 'nakshatra_dispositor',
        dependencyRole: nakDistinct ? 'enabling' : 'contextual',
        qualificationState: 'true',
        sourceCondition: {
          status: nakDistinct ? 'distinct_stellar_channel' : 'coincident_with_sign_dispositor',
          dignityClass: null,
          shadbalaStatus: null,
          trustCeiling: nakEv?.verification.propagatedTrust ?? 'usable',
          notes: [
            nakDistinct
              ? `Nakshatra lord (${nakLordSubj}) provides an independent enabling/contextual channel distinct from sign dispositor.`
              : `Nakshatra lord (${nakLordSubj}) shares the same planet as sign dispositor (shared_upstream_dependency).`,
          ],
        },
        modificationHistoryRef: null,
        independence: nakIndep,
        residualEffect: nakDistinct
          ? 'Retained as distinct stellar dispositor context.'
          : 'Marked shared_upstream_dependency to block double-counting with sign dispositor.',
        evidenceIds: nakEv ? [nakEv.evidenceId] : [],
        empiricalStatus: 'not_validated',
      });
    }

    // Parivartana mutual exchange
    const parivartanaPartners = [...(subjProfile?.properties.redundancy.parivartanaPartnerEntityIds ?? [])];
    for (const partnerId of parivartanaPartners) {
      const partnerSubj = parseSubjectFromEntityId(partnerId) ?? partnerId;
      transmissions.push({
        transmissionId: `qtx_${sha256Hex(`${entityId}|parivartana|${partnerId}`).slice(0, 18)}`,
        sourceEntity: makeEntityRef(partnerSubj),
        targetPlanet: planet,
        relationshipType: 'parivartana_exchange',
        relevantHealthProperty: 'resilience',
        transmissionMechanism: 'parivartana_exchange',
        dependencyRole: 'compensating',
        qualificationState: 'true',
        sourceCondition: {
          status: 'mutual_exchange_detected',
          dignityClass: null,
          shadbalaStatus: null,
          trustCeiling: 'usable',
          notes: ['Mutual Parivartana exchange preserved at first-order level; Tarjan 2-node cycle safeguard prevents recursive PHI.'],
        },
        modificationHistoryRef: null,
        independence: 'distinct_analytical_significance',
        residualEffect: 'Independent compensation/exchange channel retained alongside any underlying sign constraints (PHL11/PHL14).',
        evidenceIds: [],
        empiricalStatus: 'not_validated',
      });
    }

    // Incoming Parashari aspects from NIG
    const incomingAspects = nigEdges.filter(
      (e) =>
        e.chartFrame === 'vedic_lahiri' &&
        (e.relationshipType === 'parashari_graha_drishti' ||
          e.relationshipType === 'sidereal_chart_aspect') &&
        e.targetEntityId === entityId
    );
    for (const asp of incomingAspects) {
      const srcSubj = parseSubjectFromEntityId(asp.sourceEntityId) ?? asp.sourceEntityId;
      transmissions.push({
        transmissionId: `qtx_${sha256Hex(`${entityId}|aspect|${asp.relationshipId}`).slice(0, 18)}`,
        sourceEntity: makeEntityRef(srcSubj),
        targetPlanet: planet,
        relationshipType: asp.relationshipType,
        relevantHealthProperty: 'stability',
        transmissionMechanism: 'aspect_drishti',
        dependencyRole: 'contextual',
        qualificationState:
          asp.qualificationStatus === 'blocked' || asp.qualificationStatus === 'deferred_to_k09'
            ? 'indeterminate'
            : 'true',
        sourceCondition: {
          status: asp.qualificationStatus,
          dignityClass: null,
          shadbalaStatus: null,
          trustCeiling: asp.verificationStatus.propagatedTrust,
          notes: [
            `Incoming ${asp.relationshipType} from ${srcSubj}; polarity and benefic/malefic bias not coerced into automatic health multiplier (PHL02).`,
          ],
        },
        modificationHistoryRef: null,
        independence: 'independent',
        residualEffect: 'Qualified aspectual pathway retained cleanly.',
        evidenceIds: [...asp.originalEvidenceIds],
        empiricalStatus: 'not_validated',
      });
    }

    // D1 same-sign conjunctions from K05 degreeSensitivityRecords
    const conjunctions = bundle.k05Interaction.degreeSensitivityRecords.pairInteractions.filter(
      (p) =>
        p.interactionKind === 'd1_same_sign_conjunction' &&
        (p.entityA.id === entityId || p.entityB.id === entityId)
    );
    for (const conj of conjunctions) {
      const peer = conj.entityA.id === entityId ? conj.entityB : conj.entityA;
      transmissions.push({
        transmissionId: `qtx_${sha256Hex(`${entityId}|conj|${peer.id}`).slice(0, 18)}`,
        sourceEntity: peer,
        targetPlanet: planet,
        relationshipType: 'd1_same_sign_conjunction',
        relevantHealthProperty: 'stability',
        transmissionMechanism: 'conjunction',
        dependencyRole: 'contextual',
        qualificationState: 'true',
        sourceCondition: {
          status: conj.proximityBand,
          dignityClass: null,
          shadbalaStatus: null,
          trustCeiling: conj.envelope.verification.computational === 'unavailable' ? 'blocked' : 'usable',
          notes: [`Same-sign conjunction with ${peer.name} (arc=${conj.shortestCircularArcDeg} deg, band=${conj.proximityBand}).`],
        },
        modificationHistoryRef: conj.pairId,
        independence: 'independent',
        residualEffect: 'Degree-aware conjunction context preserved without uncalibrated orb curve.',
        evidenceIds: [...conj.sourceEvidenceIds],
        empiricalStatus: 'not_validated',
      });
    }

    // Configuration participations & enclosure check
    const configParticipations = bundle.k05Interaction.configurationIntegrityRecords
      .filter((c) => c.participantCondition.participants.some((p) => p.entityId === entityId))
      .map((c) => `${c.name} (${c.qualification.result})`);
    const enclosureEv = bundle.k01Repository.natalEvidence.find(
      (e) =>
        e.subject.id === planet &&
        (e.observation.code.includes('ENCLOSURE') || e.observation.code.includes('KARTARI'))
    );
    const enclosureContext = enclosureEv
      ? getStr(enclosureEv, 'enclosure_type') ?? enclosureEv.observation.code
      : null;

    // 3. Independence audit over all evidence IDs touched by PH-D04
    const phD04EvIds = Array.from(
      new Set([
        ...maitriEvidenceIds,
        ...(subjProfile?.sourceEvidenceIds ?? []),
        ...(nakEv ? [nakEv.evidenceId] : []),
        ...incomingAspects.flatMap((a) => a.originalEvidenceIds),
        ...conjunctions.flatMap((c) => c.sourceEvidenceIds),
      ])
    );
    const independenceAudit: Q01IndependenceAuditRecord | null =
      phD04EvIds.length > 0
        ? evaluateQ01EvidenceIndependence({
            k01Repo: bundle.k01Repository,
            evidenceIds: phD04EvIds,
            entityId,
            indexId: Q02_PHI_IMD_ID,
            dimensionId: Q02_DIMENSION_TO_Q01_DIM_ID['PH-D04'],
            includePairClassifications,
          })
        : null;

    // Gating audit for descriptive chain integrity entry
    const chainGate = evaluateQ01EligibilityGates({
      candidate: buildGateCandidate({
        catalog: chainCatalog,
        planet,
        evidenceIds: subjProfile?.sourceEvidenceIds ?? [],
        usagePolicyTier,
        strictNonProvisional,
        rawNumericPresent: false,
      }),
      k01Repo: bundle.k01Repository,
      k03Authority: bundle.k03Authority,
      k05Interaction: bundle.k05Interaction,
      throwOnUnregistered: false,
      throwOnInvariantViolation: false,
    });

    // Default A08 vector dimension record
    const defaultVectorRecord = aggregateQ01Dimension({
      indexId: Q02_PHI_IMD_ID,
      dimensionId: Q02_DIMENSION_TO_Q01_DIM_ID['PH-D04'],
      entityId,
      property: 'resilience',
      dimensionType: 'non_aggregatable',
      aggregationMethodId: 'A08',
      indicators: [maitriQir],
      usagePolicyTier,
    });

    // Optional caller probes for A03 / A04 / A05 dependency modes
    const planetProbes = optionalChannelProbeByPlanet?.[planet] ?? [];
    let a03MandatoryGateRecord: QuantitativeDimensionRecord | null = null;
    let a04SufficientAlternativeRecord: QuantitativeDimensionRecord | null = null;
    let a05ConditionalDependencyRecord: QuantitativeDimensionRecord | null = null;

    for (const probe of planetProbes) {
      const rec = evaluateQ02DependencyAggregationMode({
        ...probe,
        usagePolicyTier: probe.usagePolicyTier ?? usagePolicyTier,
      });
      if (probe.mode === 'A03') a03MandatoryGateRecord = rec;
      if (probe.mode === 'A04') a04SufficientAlternativeRecord = rec;
      if (probe.mode === 'A05') a05ConditionalDependencyRecord = rec;
    }

    phD04ByPlanet[planet] = {
      dimensionId: 'PH-D04',
      dimensionKey: 'dependency_integrity',
      q01DimensionId: 'ph_d04_dependency_integrity',
      planet,
      dimensionRecord: defaultVectorRecord,
      indicatorRecords: [maitriQir],
      gatingAudits: [maitriGate.audit, chainGate.audit],
      independenceAudit,
      inTarjanCycle: inCycle,
      recursivePhiProhibited: true,
      directSignDispositor: {
        subject: directDispSubject,
        entityId: directDispEntityId,
        hopsToTerminalBasin: subjProfile?.properties.depth.hopsToTerminalBasin ?? null,
        terminalKind: subjProfile?.properties.depth.terminalKind ?? null,
        sccId,
        maitriLabel: parsedMaitri?.label ?? null,
        maitriSignedValue: parsedMaitri?.score ?? null,
        sourceConditionSummary: subjProfile?.properties.quality.qualitativeSummary ?? null,
      },
      nakshatraDispositor: {
        subject: nakLordSubj,
        entityId: nakLordId,
        distinctFromSignDispositor: nakDistinct,
        evidenceIds: nakEv ? [nakEv.evidenceId] : [],
      },
      parivartanaPartners,
      cyclicGroup,
      transmissions,
      relationalChannels: {
        aspectsReceivedCount: incomingAspects.length,
        conjunctionsCount: conjunctions.length,
        enclosureContext,
        configurationParticipations: configParticipations,
      },
      aggregationSupport: {
        defaultVectorRecord,
        a03MandatoryGateRecord,
        a04SufficientAlternativeRecord,
        a05ConditionalDependencyRecord,
      },
      dependencyFormulaGuards: {
        multipliesIntrinsicByDispositor: false,
        appliesUniversalDecay: false,
        treatsChainLengthAsAutoVulnerability: false,
        treatsConcentrationAsAutoBad: false,
        promotesK08Deliverability: false,
      },
      empiricalStatus: 'not_validated',
    };
  }

  return { phD04ByPlanet, cyclicDependencyGroups };
}

// ============================================================================
// 4. PH-D05: Divisional Condition Intelligence (PH-F06, 6 D1/D9 Classes)
// ============================================================================

export function classifyQ02D1D9DivisionalCondition(params: {
  d1Qualitative: 'favourable' | 'neutral' | 'constrained' | 'unavailable';
  d9Qualitative: 'favourable' | 'neutral' | 'constrained' | 'unavailable';
}): Q02DivisionalConditionClassification {
  const { d1Qualitative, d9Qualitative } = params;
  if (d1Qualitative === 'unavailable' || d9Qualitative === 'unavailable') {
    return 'indeterminate_divisional_condition';
  }
  if (d1Qualitative === 'favourable' && d9Qualitative === 'favourable') {
    return 'reinforced_favourable_dignity';
  }
  if (d1Qualitative === 'constrained' && d9Qualitative === 'constrained') {
    return 'reinforced_constrained_dignity';
  }
  if (d1Qualitative === 'favourable' && d9Qualitative === 'constrained') {
    return 'd1_strength_with_d9_constraint';
  }
  if (d1Qualitative === 'constrained' && d9Qualitative === 'favourable') {
    return 'd1_constraint_with_d9_reinforcement';
  }
  return 'mixed_or_neutral_condition';
}

export function evaluateQ02DivisionalConditionDimension(params: {
  bundle: AnalyticalKernelK01ToK07Bundle;
  usagePolicyTier?: Q01UsagePolicyTier;
  strictNonProvisional?: boolean;
  includePairClassifications?: boolean;
}): Record<Q02ClassicalPlanet, Q02DivisionalConditionDimensionProfile> {
  ensureQ02RegistryRegistered();
  const {
    bundle,
    usagePolicyTier = 'analytical',
    strictNonProvisional = false,
    includePairClassifications = true,
  } = params;

  const d9Catalog = getQ02IndicatorCatalogEntry('d9_navamsa_dignity_ordinal')!;
  const profileCatalog = getQ02IndicatorCatalogEntry('d1_d9_varga_condition_profile')!;
  const s13 = bundle.k06Structural.natalStructuralSignature.divisionalArchitecture;
  const d9FrameAnalysis = bundle.k04Relational.dispositorAnalysis.frames['vedic_lahiri:D9'];

  const out = {} as Record<Q02ClassicalPlanet, Q02DivisionalConditionDimensionProfile>;

  for (const planet of Q02_CLASSICAL_PLANETS) {
    const entityId = `planet:${planet}`;
    const entityRef = makeEntityRef(planet);

    // D1 state
    const d1DigEv = bundle.k01Repository.natalEvidence.find(
      (e) => e.subject.id === planet && e.frame === 'vedic_lahiri' && e.observation.code === 'VEDIC_D1_DIGNITY'
    );
    const d1SignEv = bundle.k01Repository.natalEvidence.find(
      (e) =>
        e.subject.id === planet &&
        e.frame === 'vedic_lahiri' &&
        e.observation.code === 'VEDIC_D1_SIGN_HOUSE_PLACEMENT'
    );
    const s13D1Cell = s13.matrixByPlanet[planet]?.['D1'];
    const d1Sign = getStr(d1SignEv, 'sign') ?? s13D1Cell?.sign ?? null;
    const d1House = getNum(d1SignEv, 'house') ?? s13D1Cell?.house ?? null;
    const d1Dignity = getStr(d1DigEv, 'dignity') ?? s13D1Cell?.dignityClass ?? null;
    const d1Ord = resolveDignityRank(d1Dignity);
    const d1Qual = classifyDignityQual(d1Dignity);

    // D9 state (prefer VEDIC_VARGA_PLACEMENT division=D9, fall back to S13 D9 cell)
    const d9Ev = bundle.k01Repository.natalEvidence.find(
      (e) =>
        e.subject.id === planet &&
        e.observation.code === 'VEDIC_VARGA_PLACEMENT' &&
        e.measurements.some((m) => m.metric === 'division' && m.value === 'D9')
    );
    const s13D9Cell = s13.matrixByPlanet[planet]?.['D9'];
    const d9Sign = getStr(d9Ev, 'sign') ?? s13D9Cell?.sign ?? null;
    const d9House = getNum(d9Ev, 'house') ?? s13D9Cell?.house ?? null;
    const d9SignIdx = d9Sign ? (SIGNS as readonly string[]).indexOf(d9Sign) : -1;
    const derivedD9Dignity = d9SignIdx >= 0 ? getDignity(planet, d9SignIdx) : null;
    const d9Dignity = getStr(d9Ev, 'dignity') ?? s13D9Cell?.dignityClass ?? derivedD9Dignity ?? null;
    const d9Ord = resolveDignityRank(d9Dignity);
    const d9Qual = classifyDignityQual(d9Dignity);
    const d9DispId =
      d9FrameAnalysis?.directDispositorByEntity[entityId] ??
      s13D9Cell?.dispositorEntityId ??
      null;

    // Vargottama check (sign continuity — never auto-boost)
    const vargEv = bundle.k01Repository.natalEvidence.find(
      (e) => e.subject.id === planet && e.observation.code === 'MODIFIER_VARGOTTAMA'
    );
    const vargFromEv = getBool(vargEv, 'is_vargottama');
    const isVargottama: boolean | null =
      vargFromEv !== null
        ? vargFromEv
        : d1Sign !== null && d9Sign !== null
        ? d1Sign.toLowerCase() === d9Sign.toLowerCase()
        : null;

    // Exact 6-class Spec §25 D1/D9 Classification
    const classification = classifyQ02D1D9DivisionalCondition({
      d1Qualitative: d1Qual,
      d9Qualitative: d9Qual,
    });

    // Gate & emit non-cardinal N04 QIR for D9 Navamsa Dignity
    const d9EvIds = d9Ev ? [d9Ev.evidenceId] : [];
    const d9Gate = evaluateQ01EligibilityGates({
      candidate: buildGateCandidate({
        catalog: d9Catalog,
        planet,
        evidenceIds: d9EvIds,
        usagePolicyTier,
        strictNonProvisional,
        rawNumericPresent: d9Ord !== null,
      }),
      k01Repo: bundle.k01Repository,
      k03Authority: bundle.k03Authority,
      k05Interaction: bundle.k05Interaction,
      throwOnUnregistered: false,
      throwOnInvariantViolation: false,
    });

    const d9Qir: QuantitativeIndicatorRecord =
      d9Gate.audit.overallEligible && d9Ord !== null
        ? buildQuantitativeIndicatorRecord({
            indexId: Q02_PHI_IMD_ID,
            dimensionId: d9Catalog.q01DimensionId,
            spec: {
              indicatorKey: d9Catalog.indicatorKey,
              property: d9Catalog.property,
              scale: d9Catalog.scale,
              normalizationMethodId: 'N04',
            },
            entityRef,
            gatingAudit: d9Gate.audit,
            rawValue: d9Dignity,
            normalizationContext: {
              ordinalRank: d9Ord,
              totalLevels: 9,
              categoryLabel: d9Dignity,
              provenanceNote: `D9 Navamsa condition (${d9Sign ?? '?'}, ${d9Dignity ?? '?'}) classified as "${classification}".`,
            },
            limitations: [
              'D9 ordinal rank retained non-cardinally (isCardinalized=false, normalizedValue=null).',
            ],
          })
        : makeMissingQir({
            catalog: d9Catalog,
            entityId,
            entityRef,
            gatingAudit: d9Gate.audit,
            limitation: 'D9 Navamsa placement/dignity unavailable for planet (PHL19 missing != 0).',
          });

    // Gate descriptive D1/D9 profile check
    const profileEvIds = [
      ...(d1DigEv ? [d1DigEv.evidenceId] : []),
      ...(d9Ev ? [d9Ev.evidenceId] : []),
      ...(vargEv ? [vargEv.evidenceId] : []),
    ];
    const profileGate = evaluateQ01EligibilityGates({
      candidate: buildGateCandidate({
        catalog: profileCatalog,
        planet,
        evidenceIds: profileEvIds,
        usagePolicyTier,
        strictNonProvisional,
        rawNumericPresent: false,
      }),
      k01Repo: bundle.k01Repository,
      k03Authority: bundle.k03Authority,
      k05Interaction: bundle.k05Interaction,
      throwOnUnregistered: false,
      throwOnInvariantViolation: false,
    });

    // Cross-Varga / Vimshopaka / Saptavargaja Overlap Deduplication (PHL09)
    const allVargaAndVimshEvs = bundle.k01Repository.natalEvidence.filter(
      (e) =>
        e.subject.id === planet &&
        (e.observation.code === 'VEDIC_VARGA_PLACEMENT' ||
          e.observation.code === 'VIMSHOPAKA_BALA_SCHEME' ||
          e.observation.code === 'MODIFIER_VARGOTTAMA' ||
          e.observation.code.includes('SAPTAVARGA'))
    );
    const candidateVargaIds = allVargaAndVimshEvs.map((e) => e.evidenceId);
    const q01Indep =
      candidateVargaIds.length > 0
        ? evaluateQ01EvidenceIndependence({
            k01Repo: bundle.k01Repository,
            evidenceIds: candidateVargaIds,
            entityId,
            indexId: Q02_PHI_IMD_ID,
            dimensionId: Q02_DIMENSION_TO_Q01_DIM_ID['PH-D05'],
            includePairClassifications,
          })
        : null;

    // Enforce PHL09 cross-Varga / Vimshopaka / Saptavargaja sibling suppression inside PH-D05
    const primaryVargaId = d9Ev?.evidenceId ?? candidateVargaIds[0] ?? null;
    const crossVargaOverlapExcluded = allVargaAndVimshEvs
      .filter((e) => {
        if (e.evidenceId === primaryVargaId) return false;
        // Vimshopaka already counted in PH-D01, sibling Vargas / Saptavargaja overlap with Varga placements
        return (
          e.observation.code === 'VIMSHOPAKA_BALA_SCHEME' ||
          e.observation.code.includes('SAPTAVARGA') ||
          (e.observation.code === 'VEDIC_VARGA_PLACEMENT' && primaryVargaId !== null)
        );
      })
      .map((e) => e.evidenceId);

    const excludedSiblingIds = Array.from(
      new Set([...(q01Indep?.excludedDoubleCountIds ?? []), ...crossVargaOverlapExcluded])
    ).sort((a, b) => a.localeCompare(b));

    const acceptedEvidenceIds = candidateVargaIds.filter((id) => !excludedSiblingIds.includes(id));

    const overlapGroups: Q01OverlapGroupResolution[] = [...(q01Indep?.overlapGroups ?? [])];
    if (primaryVargaId && crossVargaOverlapExcluded.length > 0) {
      overlapGroups.push({
        overlapGroupId: `qov_varga_${sha256Hex(`${entityId}|${primaryVargaId}|${crossVargaOverlapExcluded.join(',')}`).slice(0, 16)}`,
        category: 'other_partial_overlap',
        primaryEvidenceId: primaryVargaId,
        excludedSiblingEvidenceIds: crossVargaOverlapExcluded,
        rationale:
          'PHL09 cross-Varga / Vimshopaka / Saptavargaja deduplication: D9 condition retained in PH-D05 without double-counting Vimshopaka (PH-D01) or sibling Varga placements.',
      });
    }

    // S13 frame-isolated matrix summary
    const planetCells = s13.matrixByPlanet[planet] ?? {};
    const cellsByFrame: Q02DivisionalConditionDimensionProfile['s13CrossVargaSummary']['cellsByFrame'] = {};
    for (const [frameKey, cell] of Object.entries(planetCells)) {
      cellsByFrame[frameKey] = {
        sign: cell.sign,
        house: cell.house,
        dignityClass: cell.dignityClass,
        qualitativeClassification: cell.qualitativeClassification,
        dispositorEntityId: cell.dispositorEntityId,
      };
    }
    const divisionalContrasts = s13.divisionalContrasts
      .filter((c) => c.planet === planet)
      .map((c) => c.contrastNote);

    const dimensionRecord = aggregateQ01Dimension({
      indexId: Q02_PHI_IMD_ID,
      dimensionId: Q02_DIMENSION_TO_Q01_DIM_ID['PH-D05'],
      entityId,
      property: 'integrity',
      dimensionType: 'non_aggregatable',
      aggregationMethodId: 'A08',
      indicators: [d9Qir],
      usagePolicyTier,
    });

    out[planet] = {
      dimensionId: 'PH-D05',
      dimensionKey: 'divisional_condition',
      q01DimensionId: 'ph_d05_divisional_condition',
      planet,
      dimensionRecord,
      indicatorRecords: [d9Qir],
      gatingAudits: [d9Gate.audit, profileGate.audit],
      independenceAudit: q01Indep,
      classification,
      isVargottama,
      vargottamaIsSignContinuityNotAutoBoost: true,
      d1Summary: {
        sign: d1Sign,
        house: d1House,
        dignityClass: d1Dignity,
        qualitativeClass: d1Qual,
        ordinalRank: d1Ord,
        isDebilitated: d1Ord === 1,
        isExalted: d1Ord === 9,
      },
      d9Summary: {
        sign: d9Sign,
        house: d9House,
        dignityClass: d9Dignity,
        qualitativeClass: d9Qual,
        ordinalRank: d9Ord,
        dispositorEntityId: d9DispId,
        isExalted: d9Ord === 9,
        isDebilitated: d9Ord === 1,
        indicatorRecord: d9Qir,
      },
      s13CrossVargaSummary: {
        framesEvaluated: [...s13.framesEvaluated],
        cellsByFrame,
        divisionalContrasts,
        equalVargaVotingForbidden: true,
      },
      d9ExaltationDoesNotAutoCancelD1Debilitation: true,
      universalVargaWeightsApplied: false,
      crossVargaDeduplication: {
        acceptedEvidenceIds,
        excludedSiblingIds,
        overlapGroups,
        zeroDoubleCountingVerified: excludedSiblingIds.every((id) => !acceptedEvidenceIds.includes(id)),
      },
      empiricalStatus: 'not_validated',
    };
  }

  return out;
}
