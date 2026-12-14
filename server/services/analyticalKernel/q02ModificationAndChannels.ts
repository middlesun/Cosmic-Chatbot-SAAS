/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — Q02 Phase 2
 * Interaction-Aware Modification Lineage, Gated Residual Attenuation,
 * and Competing Influence Channel Isolation (PH-F08).
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 * Zero LLM calls, zero live API calls, zero DB writes, zero mutation of K01–K07 / Q01 objects.
 * All outputs retain `empiricalStatus: 'not_validated'`.
 */

import { SIGN_LORDS, SIGNS } from '../jyotishMath';
import type { AnalyticalKernelK01ToK07Bundle } from './k05k07Pipeline';
import type { InteractionTargetProperty, K05MechanismId } from './k05Types';
import { adaptK05TransitionsForQ01 } from './q01EligibilityAndIndependence';
import type {
  Q01AppliedModifierTrace,
  Q01ChannelBalanceRecord,
  Q01MeasurementProperty,
  Q01TransitionAuditRecord,
  Q01TransitionSeparationFlag,
  Q01UsagePolicyTier,
} from './q01Types';
import { evaluateQ01CompetingChannels } from './q01WeightingAndAggregation';
import {
  ensureQ02RegistryRegistered,
  getQ02RegisteredAttenuationModel,
  listQ02RegisteredAttenuationModels,
} from './q02Registry';
import {
  Q02_CLASSICAL_PLANETS,
  Q02_DIMENSION_IDS,
  Q02_DIMENSION_TO_Q01_PROPERTY,
  Q02_ENGINE_VERSION,
  Q02_PHI_IMD_ID,
  type Q02ClassicalPlanet,
  type Q02CompetingChannelItem,
  type Q02CompetingInfluenceSummary,
  type Q02DimensionId,
  type Q02ModificationAwareDimensionState,
  type Q02Phase2RelationalAndModificationResult,
  type Q02ResidualAttenuationEvaluation,
} from './q02Types';
import {
  evaluateQ02DependencyIntegrityDimension,
  evaluateQ02DivisionalConditionDimension,
  evaluateQ02PlanetPolicies,
  type Q02DependencyAggregationProbeInput,
} from './q02PlanetPoliciesAndRelational';
import { evaluateRuleMathModel } from './ruleRegistry';
import type { PropagatedTrustLevel } from './types';

// ============================================================================
// 1. Property -> Q02 Dimension Mapping (Quarantines Authority / Domain / Temporal)
// ============================================================================

const Q02_DIMENSION_TARGET_PROPERTIES: Readonly<
  Record<Q02DimensionId, readonly InteractionTargetProperty[]>
> = Object.freeze({
  'PH-D01': Object.freeze(['planetary_capacity'] as const),
  'PH-D02': Object.freeze(['positional_integrity', 'vulnerability'] as const),
  'PH-D03': Object.freeze(['operating_condition', 'stability'] as const),
  'PH-D04': Object.freeze(['dependency_condition', 'resilience', 'autonomy'] as const),
  'PH-D05': Object.freeze(['divisional_condition'] as const),
});

function trustRank(trust: PropagatedTrustLevel): number {
  return trust === 'usable' ? 3 : trust === 'provisional' ? 2 : 1;
}

function worstTrust(a: PropagatedTrustLevel, b: PropagatedTrustLevel): PropagatedTrustLevel {
  return trustRank(a) <= trustRank(b) ? a : b;
}

function combineSeparationFlags(
  mechanisms: K05MechanismId[],
  hasI06Comp: boolean
): {
  separationFlag: Q01TransitionSeparationFlag;
  isI05Cancellation: boolean;
  isI06Compensation: boolean;
  hasI03Reinforcement: boolean;
  hasI04Attenuation: boolean;
  hasI08LimitationCap: boolean;
} {
  const isI05Cancellation = mechanisms.includes('I05');
  const isI06Compensation = mechanisms.includes('I06') || hasI06Comp;
  const hasI03Reinforcement = mechanisms.includes('I03');
  const hasI04Attenuation = mechanisms.includes('I04');
  const hasI08LimitationCap = mechanisms.includes('I08');
  const hasI07 = mechanisms.includes('I07');

  const flags: Q01TransitionSeparationFlag[] = [];
  if (isI05Cancellation) flags.push('I05_cancellation');
  if (isI06Compensation) flags.push('I06_independent_compensation');
  if (hasI04Attenuation) flags.push('I04_attenuation');
  if (hasI08LimitationCap) flags.push('I08_limitation_cap');
  if (hasI03Reinforcement) flags.push('I03_reinforcement');
  if (hasI07) flags.push('I07_transformation');

  const separationFlag: Q01TransitionSeparationFlag =
    flags.length === 0
      ? 'unmodified'
      : flags.length === 1
      ? flags[0]
      : 'mixed_mechanisms';

  return {
    separationFlag,
    isI05Cancellation,
    isI06Compensation,
    hasI03Reinforcement,
    hasI04Attenuation,
    hasI08LimitationCap,
  };
}

const EXALTATION_SIGN_BY_PLANET: Readonly<Record<Q02ClassicalPlanet, string>> = Object.freeze({
  Sun: 'Aries',
  Moon: 'Taurus',
  Mars: 'Capricorn',
  Mercury: 'Virgo',
  Jupiter: 'Cancer',
  Venus: 'Pisces',
  Saturn: 'Libra',
});

const KENDRA_HOUSES = new Set([1, 4, 7, 10]);
const KENDRA_TRIKONA_HOUSES = new Set([1, 4, 5, 7, 9, 10]);

interface ResolvedNeechaBhangaAudit {
  evaluated: true;
  neechaBhangaQualifies: boolean;
  neechaBhangaRajaYogaQualifies: boolean;
  originalD1DebilitationPreserved: boolean;
  k05AuditId: string | null;
  k05NbRuleId: string | null;
  k05NbRajaYogaRuleId: string | null;
  satisfiedNbRuleCodes: string[];
  combinationPolicy: string | null;
  modificationTargetProperty: 'positional_integrity';
  rajaYogaTargetProperty: 'configuration_integrity';
  residualConstraints: string[];
}

function getEvStr(
  ev: { measurements: ReadonlyArray<{ metric: string; value: unknown }> } | undefined,
  metric: string
): string | null {
  if (!ev) return null;
  const hit = ev.measurements.find((m) => m.metric === metric);
  return typeof hit?.value === 'string' && hit.value.trim().length > 0 ? hit.value.trim() : null;
}

function getEvNum(
  ev: { measurements: ReadonlyArray<{ metric: string; value: unknown }> } | undefined,
  metric: string
): number | null {
  if (!ev) return null;
  const hit = ev.measurements.find((m) => m.metric === metric);
  return typeof hit?.value === 'number' && Number.isFinite(hit.value) ? hit.value : null;
}

function resolveNeechaBhangaForPlanet(
  bundle: AnalyticalKernelK01ToK07Bundle,
  planet: Q02ClassicalPlanet
): ResolvedNeechaBhangaAudit | null {
  const existing = bundle.k05Interaction.neechaBhangaAudit.find((nb) => nb.subject === planet);
  if (existing) {
    return {
      evaluated: true,
      neechaBhangaQualifies: existing.neechaBhangaQualifies,
      neechaBhangaRajaYogaQualifies: existing.neechaBhangaRajaYogaQualifies,
      originalD1DebilitationPreserved: existing.originalD1DebilitationPreserved,
      k05AuditId: existing.auditId,
      k05NbRuleId: existing.ruleId,
      k05NbRajaYogaRuleId: existing.rajaYogaRuleId,
      satisfiedNbRuleCodes: existing.ruleEvaluations
        .filter((r) => r.satisfied === true)
        .map((r) => r.ruleCode),
      combinationPolicy: existing.combinationPolicy,
      modificationTargetProperty: 'positional_integrity',
      rajaYogaTargetProperty: 'configuration_integrity',
      residualConstraints: [
        'Original D1 debilitation remains recorded in originalState; equivalence to exaltation explicitly blocked.',
        ...(existing.neechaBhangaRajaYogaQualifies
          ? ['Qualifies separately under R03_INT_NEECHA_BHANGA_RAJA_YOGA (distinct configuration tier).']
          : []),
      ],
    };
  }

  // Fallback when K01 reports Title-Case 'Debilitated' / 'Exalted' that K05's exact lowercase check bypassed
  const natal = bundle.k01Repository.natalEvidence;
  const digEv = natal.find(
    (e) =>
      e.subject.id === planet &&
      e.observation.code === 'VEDIC_D1_DIGNITY' &&
      e.verification.propagatedTrust !== 'blocked'
  );
  const digLabel = getEvStr(digEv, 'dignity')?.toLowerCase().trim() ?? null;
  if (digLabel !== 'debilitated') return null;

  const getD1SignHouse = (subj: string): { sign: string | null; house: number | null } => {
    const ev = natal.find(
      (e) =>
        e.subject.id === subj &&
        e.frame === 'vedic_lahiri' &&
        e.observation.code === 'VEDIC_D1_SIGN_HOUSE_PLACEMENT' &&
        e.verification.propagatedTrust !== 'blocked'
    );
    return {
      sign: getEvStr(ev, 'sign'),
      house: getEvNum(ev, 'house'),
    };
  };

  const subjD1 = getD1SignHouse(planet);
  if (!subjD1.sign) return null;
  const d1SignIdx = (SIGNS as readonly string[]).indexOf(subjD1.sign);
  if (d1SignIdx < 0) return null;

  const moonD1 = getD1SignHouse('Moon');
  const moonSignIdx = moonD1.sign ? (SIGNS as readonly string[]).indexOf(moonD1.sign) : -1;

  const inKendraFromLagnaOrMoon = (subj: string): boolean => {
    const info = getD1SignHouse(subj);
    if (info.house !== null && KENDRA_HOUSES.has(info.house)) return true;
    if (info.sign && moonSignIdx >= 0) {
      const sIdx = (SIGNS as readonly string[]).indexOf(info.sign);
      if (sIdx >= 0) {
        const hFromMoon = ((sIdx - moonSignIdx + 12) % 12) + 1;
        if (KENDRA_HOUSES.has(hFromMoon)) return true;
      }
    }
    return false;
  };

  const debLord = SIGN_LORDS[d1SignIdx];
  const exaltLordOfDebSign =
    Q02_CLASSICAL_PLANETS.find((p) => EXALTATION_SIGN_BY_PLANET[p] === subjD1.sign) ?? null;

  // NB1: Dispositor of debilitation sign in Kendra from Lagna or Moon
  const nb1 = debLord ? inKendraFromLagnaOrMoon(debLord) : false;
  // NB2: Planet exalted in debilitation sign in Kendra from Lagna or Moon
  const nb2 = exaltLordOfDebSign ? inKendraFromLagnaOrMoon(exaltLordOfDebSign) : false;
  // NB3: Parivartana or sidereal aspect from debilitation-sign lord / exaltation lord
  const nb3 = natal.some(
    (e) =>
      e.verification.propagatedTrust !== 'blocked' &&
      ((e.observation.code === 'MODIFIER_PARIVARTANA_EXCHANGE' &&
        ((e.subject.id === planet && e.relatedEntities.some((r) => r.id === debLord)) ||
          (e.subject.id === debLord && e.relatedEntities.some((r) => r.id === planet)))) ||
        (e.observation.code === 'SIDEREAL_PLANETARY_ASPECT' &&
          (e.subject.id === debLord || (exaltLordOfDebSign && e.subject.id === exaltLordOfDebSign)) &&
          e.relatedEntities.some((r) => r.id === planet)))
  );
  // NB4: Vargottama or D9 exaltation/own-sign reinforcement
  const vargEv = natal.find(
    (e) =>
      e.subject.id === planet &&
      e.observation.code === 'MODIFIER_VARGOTTAMA' &&
      e.verification.propagatedTrust !== 'blocked'
  );
  const d9Ev = natal.find(
    (e) =>
      e.subject.id === planet &&
      e.observation.code === 'VEDIC_VARGA_PLACEMENT' &&
      e.measurements.some((m) => m.metric === 'division' && m.value === 'D9') &&
      e.verification.propagatedTrust !== 'blocked'
  );
  const d9Dig = getEvStr(d9Ev, 'dignity')?.toLowerCase().replace(/[\s-]+/g, '_') ?? null;
  const d9Sign = getEvStr(d9Ev, 'sign');
  const nb4 =
    Boolean(vargEv && vargEv.measurements.some((m) => m.metric === 'is_vargottama' && m.value === true)) ||
    d9Dig === 'exalted' ||
    d9Dig === 'own_sign' ||
    d9Dig === 'own' ||
    d9Dig === 'swakshetra' ||
    (d9Sign !== null && EXALTATION_SIGN_BY_PLANET[planet] === d9Sign);

  const neechaBhangaQualifies = nb1 || nb2 || nb3 || nb4;
  const debLordD1 = debLord ? getD1SignHouse(debLord) : { sign: null, house: null };
  const inKendraTrikona = subjD1.house !== null && KENDRA_TRIKONA_HOUSES.has(subjD1.house);
  const lordKendraTrikona = debLordD1.house !== null && KENDRA_TRIKONA_HOUSES.has(debLordD1.house);
  const neechaBhangaRajaYogaQualifies = neechaBhangaQualifies && (inKendraTrikona || lordKendraTrikona);

  const residualConstraints = neechaBhangaQualifies
    ? [
        'Original D1 debilitation remains recorded in originalState; equivalence to exaltation explicitly blocked.',
        ...(neechaBhangaRajaYogaQualifies
          ? ['Qualifies separately under R03_INT_NEECHA_BHANGA_RAJA_YOGA (distinct configuration tier).']
          : []),
      ]
    : [];

  const satisfiedCodes: string[] = [];
  if (nb1) satisfiedCodes.push('NB1_DEBILITATION_LORD_IN_KENDRA');
  if (nb2) satisfiedCodes.push('NB2_EXALTATION_LORD_OF_SIGN_IN_KENDRA');
  if (nb3) satisfiedCodes.push('NB3_DISPOSITOR_ASPECT_OR_PARIVARTANA');
  if (nb4) satisfiedCodes.push('NB4_VARGOTTAMA_OR_D9_DIGNITY_SUPPORT');

  return {
    evaluated: true,
    neechaBhangaQualifies,
    neechaBhangaRajaYogaQualifies,
    originalD1DebilitationPreserved: true,
    k05AuditId: null,
    k05NbRuleId: 'R03_INT_NEECHA_BHANGA_RULE_EVAL',
    k05NbRajaYogaRuleId: 'R03_INT_NEECHA_BHANGA_RAJA_YOGA',
    satisfiedNbRuleCodes: satisfiedCodes,
    combinationPolicy: 'alternative_qualification',
    modificationTargetProperty: 'positional_integrity',
    rajaYogaTargetProperty: 'configuration_integrity',
    residualConstraints,
  };
}

// ============================================================================
// 2. Gated Residual Attenuation Evaluator (Residual = Original * (1 - m))
// ============================================================================

export interface EvaluateRegisteredResidualAttenuationParams {
  original: number | null;
  attenuationModelId: string;
  m: number | null | undefined;
  compatibleScale: boolean;
  dimensionProperty?: Q01MeasurementProperty;
  expectedProperty?: Q01MeasurementProperty;
  alreadyAppliedOrderKeys?: readonly string[];
  candidateOrderKey?: string | null;
}

export function evaluateRegisteredResidualAttenuation(
  params: EvaluateRegisteredResidualAttenuationParams
): Q02ResidualAttenuationEvaluation {
  const {
    original,
    attenuationModelId,
    m,
    compatibleScale,
    dimensionProperty,
    expectedProperty,
    alreadyAppliedOrderKeys = [],
    candidateOrderKey = null,
  } = params;

  if (candidateOrderKey && alreadyAppliedOrderKeys.includes(candidateOrderKey)) {
    return {
      status: 'rejected_double_application',
      original,
      attenuationModelId,
      m: typeof m === 'number' && Number.isFinite(m) ? m : null,
      residual: null,
      categoricalPreserved: true,
      reason: `QI06/PHL10 block: candidate order key "${candidateOrderKey}" was already resolved in K05 PML and cannot be re-applied.`,
      formulaTrace: 'rejected_double_application',
      empiricalStatus: 'not_validated',
    };
  }

  if (dimensionProperty && expectedProperty && dimensionProperty !== expectedProperty) {
    return {
      status: 'rejected_property_mismatch',
      original,
      attenuationModelId,
      m: typeof m === 'number' && Number.isFinite(m) ? m : null,
      residual: null,
      categoricalPreserved: true,
      reason: `QI01 block: expected property "${expectedProperty}", received "${dimensionProperty}".`,
      formulaTrace: 'rejected_property_mismatch',
      empiricalStatus: 'not_validated',
    };
  }

  if (!compatibleScale) {
    return {
      status: 'rejected_incompatible_scale',
      original,
      attenuationModelId,
      m: typeof m === 'number' && Number.isFinite(m) ? m : null,
      residual: null,
      categoricalPreserved: true,
      reason: 'QI03/PHL08 block: incompatible or non-cardinal scale cannot undergo linear residual attenuation; categorical state preserved.',
      formulaTrace: 'rejected_incompatible_scale -> categorical_preserved',
      empiricalStatus: 'not_validated',
    };
  }

  const spec = getQ02RegisteredAttenuationModel(attenuationModelId);
  if (!spec) {
    return {
      status: 'rejected_unregistered_model',
      original,
      attenuationModelId,
      m: typeof m === 'number' && Number.isFinite(m) ? m : null,
      residual: null,
      categoricalPreserved: true,
      reason: `PH-F08 fail-closed: attenuationModelId "${attenuationModelId}" is not registered.`,
      formulaTrace: 'rejected_unregistered_model',
      empiricalStatus: 'not_validated',
    };
  }

  if (
    m === null ||
    m === undefined ||
    typeof m !== 'number' ||
    !Number.isFinite(m) ||
    m < spec.validMRange.min ||
    m > spec.validMRange.max
  ) {
    return {
      status: 'rejected_unapproved_or_missing_m',
      original,
      attenuationModelId,
      m: null,
      residual: null,
      categoricalPreserved: true,
      reason: `PH-F08/PHL21 fail-closed: "${attenuationModelId}" requires explicit approved m in [${spec.validMRange.min}, ${spec.validMRange.max}]; omitted/unapproved m never invents a default.`,
      formulaTrace: 'rejected_unapproved_or_missing_m -> categorical_preserved',
      empiricalStatus: 'not_validated',
    };
  }

  if (original === null || !Number.isFinite(original)) {
    return {
      status: 'rejected_incompatible_scale',
      original: null,
      attenuationModelId,
      m,
      residual: null,
      categoricalPreserved: true,
      reason: 'PHL19 non-fabrication: original baseline numeric value is missing/null.',
      formulaTrace: 'missing_original -> null',
      empiricalStatus: 'not_validated',
    };
  }

  const r07Res = evaluateRuleMathModel('candidate_attenuation_factor', original, {
    attenuationM: m,
  });

  if (!r07Res.valid || r07Res.normalizedValue === null) {
    return {
      status: 'rejected_incompatible_scale',
      original,
      attenuationModelId,
      m,
      residual: null,
      categoricalPreserved: true,
      reason: r07Res.reason,
      formulaTrace: r07Res.formulaTrace,
      empiricalStatus: 'not_validated',
    };
  }

  return {
    status: 'evaluated',
    original,
    attenuationModelId,
    m,
    residual: r07Res.normalizedValue,
    categoricalPreserved: true,
    reason: `Evaluated ${attenuationModelId}: Residual = ${original} * (1 - ${m}) = ${r07Res.normalizedValue}.`,
    formulaTrace: r07Res.formulaTrace,
    empiricalStatus: 'not_validated',
  };
}

// ============================================================================
// 3. PH-F08 Modification Lineage & Competing Influence Channels Evaluator
// ============================================================================

export interface Q02ExternalModifierCandidateProbe {
  modificationId?: string;
  targetEntityId: string;
  targetProperty: InteractionTargetProperty;
  ruleId: string;
  executionOrder: number;
}

export interface Q02AttenuationProbeInput extends EvaluateRegisteredResidualAttenuationParams {
  planet: Q02ClassicalPlanet;
  dimensionId: Q02DimensionId;
}

export interface Q02CompatibleNumericChannelProbe {
  unit: string;
  property?: Q01MeasurementProperty;
  supportingChannels: ReadonlyArray<{ key: string; value: number; unit: string; description?: string }>;
  constrainingChannels: ReadonlyArray<{ key: string; value: number; unit: string; description?: string }>;
  highCoexistenceThreshold?: number;
}

export interface EvaluateQ02ModificationAndChannelsParams {
  bundle: AnalyticalKernelK01ToK07Bundle;
  externalModifierCandidates?: readonly Q02ExternalModifierCandidateProbe[];
  attenuationProbes?: readonly Q02AttenuationProbeInput[];
  compatibleNumericCompetingProbes?: Partial<Record<Q02ClassicalPlanet, Q02CompatibleNumericChannelProbe>>;
}

export function evaluateQ02ModificationStatesAndChannels(
  params: EvaluateQ02ModificationAndChannelsParams
): {
  modificationStatesByPlanetAndDim: Record<
    Q02ClassicalPlanet,
    Record<Q02DimensionId, Q02ModificationAwareDimensionState>
  >;
  competingInfluencesByPlanet: Record<Q02ClassicalPlanet, Q02CompetingInfluenceSummary>;
} {
  ensureQ02RegistryRegistered();
  const {
    bundle,
    externalModifierCandidates = [],
    attenuationProbes = [],
    compatibleNumericCompetingProbes = {},
  } = params;

  const k05 = bundle.k05Interaction;
  const allTransitions = adaptK05TransitionsForQ01({
    k05Interaction: k05,
    externalModifierCandidates: [...externalModifierCandidates],
  });

  const modificationStatesByPlanetAndDim = {} as Record<
    Q02ClassicalPlanet,
    Record<Q02DimensionId, Q02ModificationAwareDimensionState>
  >;
  const competingInfluencesByPlanet = {} as Record<Q02ClassicalPlanet, Q02CompetingInfluenceSummary>;

  for (const planet of Q02_CLASSICAL_PLANETS) {
    const entityId = `planet:${planet}`;
    const entTransition = k05.stateTransitions.byEntityId[entityId];
    const entityTransitions = allTransitions.filter((t) => t.entityId === entityId);
    const nbAudit = resolveNeechaBhangaForPlanet(bundle, planet);

    const dimMap = {} as Record<Q02DimensionId, Q02ModificationAwareDimensionState>;

    for (const dimId of Q02_DIMENSION_IDS) {
      const targetProperties = Q02_DIMENSION_TARGET_PROPERTIES[dimId];
      const matchingTransitions: Q01TransitionAuditRecord[] = entityTransitions.filter((t) =>
        targetProperties.includes(t.targetProperty)
      );

      // Pull original & modified baseline snapshot from primary target property when available
      const primaryProp = targetProperties[0];
      const baseSnap = entTransition?.originalState.properties[primaryProp];
      const resSnap = entTransition?.resultingState[primaryProp];

      const appliedModifiers: Q01AppliedModifierTrace[] = matchingTransitions.flatMap(
        (t) => t.appliedModifiers
      );
      const alreadyAppliedK05OrderKeys = Array.from(
        new Set(matchingTransitions.flatMap((t) => t.alreadyAppliedK05OrderKeys))
      );
      const doubleApplicationPreventedCount = matchingTransitions.reduce(
        (acc, t) => acc + t.doubleApplicationPreventedCount,
        0
      );

      const pmlMechanisms = appliedModifiers.map((m) => m.mechanism);
      // Also check I05/I06/I03 records targeting this entity and dimension properties
      const i05I06Recs = k05.cancellationVsCompensationRecords.filter(
        (r) => r.targetEntity.id === entityId && targetProperties.includes(r.targetProperty)
      );
      const i03Recs = k05.reinforcementRecords.filter(
        (r) => r.targetEntity.id === entityId && targetProperties.includes(r.targetProperty)
      );
      const i04Recs = k05.attenuationRecords.filter(
        (r) => r.targetEntity.id === entityId && targetProperties.includes(r.targetProperty)
      );
      const i08Recs = k05.limitationRecords.filter(
        (r) => r.targetEntity.id === entityId && targetProperties.includes(r.targetProperty)
      );

      const nbAppliesToDim = Boolean(nbAudit?.neechaBhangaQualifies && dimId === 'PH-D02');

      const allMechs: K05MechanismId[] = [...pmlMechanisms];
      for (const r of i05I06Recs) {
        if (r.mechanismClass === 'I05_cancellation' && !allMechs.includes('I05')) allMechs.push('I05');
        if (r.mechanismClass === 'I06_compensation' && !allMechs.includes('I06')) allMechs.push('I06');
      }
      if (nbAppliesToDim && !allMechs.includes('I05')) allMechs.push('I05');
      if (i03Recs.length > 0 && !allMechs.includes('I03')) allMechs.push('I03');
      if (i04Recs.length > 0 && !allMechs.includes('I04')) allMechs.push('I04');
      if (i08Recs.length > 0 && !allMechs.includes('I08')) allMechs.push('I08');

      const independentCompensation = Array.from(
        new Set([
          ...matchingTransitions.flatMap((t) => t.independentCompensation),
          ...i05I06Recs
            .filter((r) => r.mechanismClass === 'I06_compensation')
            .map((r) => `${r.ruleId}: ${r.mitigatingOrCancellingChannel}`),
        ])
      );

      const residualConstraints = Array.from(
        new Set([
          ...matchingTransitions.flatMap((t) => t.residualConstraints),
          ...i05I06Recs.flatMap((r) => r.residualConstraints),
          ...(entTransition?.residualConstraints
            .filter((rc) => targetProperties.includes(rc.targetProperty))
            .map((rc) => rc.description) ?? []),
          ...(nbAppliesToDim && nbAudit ? nbAudit.residualConstraints : []),
        ])
      );

      const unresolvedConstraints = Array.from(
        new Set(
          k05.unresolvedRequirements
            .filter((u) => u.entityId === entityId)
            .map((u) => `${u.category}: ${u.reason}`)
        )
      );

      const sepFlags = combineSeparationFlags(allMechs, independentCompensation.length > 0);

      let trustCeiling: PropagatedTrustLevel = baseSnap?.trustCeiling ?? 'usable';
      for (const t of matchingTransitions) {
        trustCeiling = worstTrust(trustCeiling, t.trustCeiling);
      }

      const rawTransitionResidualStatus =
        matchingTransitions.length > 0
          ? matchingTransitions[matchingTransitions.length - 1].residualStatus
          : null;
      const residualStatus: Q02ModificationAwareDimensionState['residualState']['status'] =
        residualConstraints.length > 0 &&
        (!rawTransitionResidualStatus || rawTransitionResidualStatus === 'unmitigated' || rawTransitionResidualStatus === 'none')
          ? 'retained'
          : rawTransitionResidualStatus ?? (residualConstraints.length > 0 ? 'retained' : 'none');

      // Evaluate any gated residual attenuation probes targeting this planet & dimension
      const matchingProbes = attenuationProbes.filter(
        (p) => p.planet === planet && p.dimensionId === dimId
      );
      const dimExpectedProp = Q02_DIMENSION_TO_Q01_PROPERTY[dimId];
      const residualAttenuationEvaluations: Q02ResidualAttenuationEvaluation[] = matchingProbes.map(
        (p) =>
          evaluateRegisteredResidualAttenuation({
            ...p,
            expectedProperty: p.expectedProperty ?? dimExpectedProp,
            alreadyAppliedOrderKeys: [
              ...alreadyAppliedK05OrderKeys,
              ...(p.alreadyAppliedOrderKeys ?? []),
            ],
          })
      );

      const evaluatedAtten = residualAttenuationEvaluations.find((e) => e.status === 'evaluated');

      // Neecha Bhanga separation explicitly attached to its target dimension PH-D02 (positional_integrity)
      const neechaBhangaSeparationSummary =
        nbAudit && dimId === 'PH-D02'
          ? {
              evaluated: true,
              neechaBhangaQualifies: nbAudit.neechaBhangaQualifies,
              neechaBhangaRajaYogaQualifies: nbAudit.neechaBhangaRajaYogaQualifies,
              originalD1DebilitationPreserved: nbAudit.originalD1DebilitationPreserved,
              cancelsSpecificallyDebilitationOnly: true,
              distinctFromDignityCombustionShadbalaAndRajaYoga: true as const,
              k05AuditId: nbAudit.k05AuditId,
              k05NbRuleId: nbAudit.k05NbRuleId,
              k05NbRajaYogaRuleId: nbAudit.k05NbRajaYogaRuleId,
              satisfiedNbRuleCodes: nbAudit.satisfiedNbRuleCodes,
              combinationPolicy: nbAudit.combinationPolicy,
              modificationTargetProperty: nbAudit.modificationTargetProperty,
              rajaYogaTargetProperty: nbAudit.rajaYogaTargetProperty,
              residualConstraints: [...residualConstraints],
            }
          : null;

      dimMap[dimId] = {
        planet,
        dimensionId: dimId,
        targetProperties,
        originalState: {
          numericValue: matchingTransitions[0]?.originalValue ?? baseSnap?.numericValue ?? null,
          status: matchingTransitions[0]?.originalStatus ?? baseSnap?.status ?? 'observed',
          qualitativeClass:
            matchingTransitions[0]?.originalQualitativeClass ?? baseSnap?.qualitativeClass ?? null,
        },
        appliedModifiers,
        modifiedState: {
          numericValue:
            matchingTransitions[matchingTransitions.length - 1]?.modifiedValue ??
            resSnap?.numericValue ??
            null,
          status:
            matchingTransitions[matchingTransitions.length - 1]?.modifiedStatus ??
            resSnap?.status ??
            'observed',
          qualitativeClass:
            matchingTransitions[matchingTransitions.length - 1]?.modifiedQualitativeClass ??
            resSnap?.qualitativeClass ??
            null,
        },
        residualState: {
          numericValue: evaluatedAtten ? evaluatedAtten.residual : null,
          status: residualStatus,
          residualConstraints,
        },
        independentCompensation,
        unresolvedConstraints,
        separationFlags: sepFlags,
        alreadyAppliedK05OrderKeys,
        doubleApplicationPreventedCount,
        sourceTransitionAuditIds: matchingTransitions.map((t) => t.transitionId),
        neechaBhangaSeparationSummary,
        residualAttenuationEvaluations,
        trustCeiling,
        empiricalStatus: 'not_validated',
      };
    }

    modificationStatesByPlanetAndDim[planet] = dimMap;

    // ------------------------------------------------------------------------
    // Competing Influence Channels (S, C, S - C, S + C, min(S, C))
    // ------------------------------------------------------------------------
    const k05Comp = k05.competitionProfiles.find((c) => c.targetEntity.id === entityId);
    const customProbe = compatibleNumericCompetingProbes[planet];

    if (customProbe) {
      const suppItems: Q02CompetingChannelItem[] = customProbe.supportingChannels.map((ch) => ({
        channelId: `qch_supp_${ch.key}`,
        polarity: 'supporting',
        sourceMechanism: 'I13',
        ruleId: 'R03_INT_COMPETITION_I13',
        description: ch.description ?? ch.key,
        unit: ch.unit,
        numericValueIfCompatible: ch.value,
        trustCeiling: 'usable',
        sourceEvidenceIds: [],
      }));
      const consItems: Q02CompetingChannelItem[] = customProbe.constrainingChannels.map((ch) => ({
        channelId: `qch_cons_${ch.key}`,
        polarity: 'constraining',
        sourceMechanism: 'I13',
        ruleId: 'R03_INT_COMPETITION_I13',
        description: ch.description ?? ch.key,
        unit: ch.unit,
        numericValueIfCompatible: ch.value,
        trustCeiling: 'usable',
        sourceEvidenceIds: [],
      }));

      const balance: Q01ChannelBalanceRecord = evaluateQ01CompetingChannels({
        indexId: Q02_PHI_IMD_ID,
        entityId,
        property: customProbe.property ?? 'resilience',
        unit: customProbe.unit,
        supportiveChannels: customProbe.supportingChannels,
        constrainingChannels: customProbe.constrainingChannels,
        highCoexistenceThreshold: customProbe.highCoexistenceThreshold,
      });

      competingInfluencesByPlanet[planet] = {
        planet,
        scope: 'planetary_health_all_channels',
        mode: 'compatible_numeric_triple',
        compatibleChannelBalance: balance,
        supportingChannels: suppItems,
        constrainingChannels: consItems,
        hasSimultaneousTension:
          customProbe.supportingChannels.length > 0 && customProbe.constrainingChannels.length > 0,
        forbidsCountAsStrengthCoercion: true,
        empiricalStatus: 'not_validated',
      };
      continue;
    }

    const suppFromK05: Q02CompetingChannelItem[] = (k05Comp?.supportingChannels ?? []).map((c) => ({
      channelId: c.channelId,
      polarity: 'supporting',
      sourceMechanism: c.sourceMechanism,
      ruleId: c.ruleId,
      description: c.description,
      unit: c.unit,
      numericValueIfCompatible: c.numericValueIfCompatible,
      trustCeiling: c.trustCeiling,
      sourceEvidenceIds: [...c.sourceEvidenceIds],
    }));
    const consFromK05: Q02CompetingChannelItem[] = (k05Comp?.constrainingChannels ?? []).map((c) => ({
      channelId: c.channelId,
      polarity: 'constraining',
      sourceMechanism: c.sourceMechanism,
      ruleId: c.ruleId,
      description: c.description,
      unit: c.unit,
      numericValueIfCompatible: c.numericValueIfCompatible,
      trustCeiling: c.trustCeiling,
      sourceEvidenceIds: [...c.sourceEvidenceIds],
    }));

    const allK05Channels = [...suppFromK05, ...consFromK05];
    if (allK05Channels.length === 0) {
      competingInfluencesByPlanet[planet] = {
        planet,
        scope: 'planetary_health_all_channels',
        mode: 'no_competing_channels',
        compatibleChannelBalance: null,
        supportingChannels: [],
        constrainingChannels: [],
        hasSimultaneousTension: false,
        forbidsCountAsStrengthCoercion: true,
        empiricalStatus: 'not_validated',
      };
      continue;
    }

    const allHaveCompatNumeric = allK05Channels.every(
      (c) =>
        typeof c.numericValueIfCompatible === 'number' &&
        Number.isFinite(c.numericValueIfCompatible) &&
        c.numericValueIfCompatible >= 0 &&
        typeof c.unit === 'string' &&
        c.unit.length > 0
    );
    const units = Array.from(new Set(allK05Channels.map((c) => c.unit).filter(Boolean))) as string[];

    if (allHaveCompatNumeric && units.length === 1) {
      const unit = units[0];
      const balance = evaluateQ01CompetingChannels({
        indexId: Q02_PHI_IMD_ID,
        entityId,
        property: 'resilience',
        unit,
        supportiveChannels: suppFromK05.map((c) => ({
          key: c.channelId,
          value: c.numericValueIfCompatible!,
          unit,
        })),
        constrainingChannels: consFromK05.map((c) => ({
          key: c.channelId,
          value: c.numericValueIfCompatible!,
          unit,
        })),
      });
      competingInfluencesByPlanet[planet] = {
        planet,
        scope: 'planetary_health_all_channels',
        mode: 'compatible_numeric_triple',
        compatibleChannelBalance: balance,
        supportingChannels: suppFromK05,
        constrainingChannels: consFromK05,
        hasSimultaneousTension: Boolean(k05Comp?.hasSimultaneousTension) || (suppFromK05.length > 0 && consFromK05.length > 0),
        forbidsCountAsStrengthCoercion: true,
        empiricalStatus: 'not_validated',
      };
    } else {
      competingInfluencesByPlanet[planet] = {
        planet,
        scope: 'planetary_health_all_channels',
        mode: 'qualitative_categorical_only',
        compatibleChannelBalance: null,
        supportingChannels: suppFromK05,
        constrainingChannels: consFromK05,
        hasSimultaneousTension: Boolean(k05Comp?.hasSimultaneousTension) || (suppFromK05.length > 0 && consFromK05.length > 0),
        forbidsCountAsStrengthCoercion: true,
        empiricalStatus: 'not_validated',
      };
    }
  }

  return {
    modificationStatesByPlanetAndDim,
    competingInfluencesByPlanet,
  };
}

// ============================================================================
// 4. Unified Phase 2 Orchestrator (PH-F07, PH-D04, PH-D05, PH-F08)
// ============================================================================

export interface EvaluateQ02Phase2Params {
  bundle: AnalyticalKernelK01ToK07Bundle;
  usagePolicyTier?: Q01UsagePolicyTier;
  strictNonProvisional?: boolean;
  includePairClassifications?: boolean;
  optionalChannelProbeByPlanet?: Partial<Record<Q02ClassicalPlanet, Q02DependencyAggregationProbeInput[]>>;
  externalModifierCandidates?: readonly Q02ExternalModifierCandidateProbe[];
  attenuationProbes?: readonly Q02AttenuationProbeInput[];
  compatibleNumericCompetingProbes?: Partial<Record<Q02ClassicalPlanet, Q02CompatibleNumericChannelProbe>>;
}

export function evaluateQ02Phase2RelationalAndModification(
  params: EvaluateQ02Phase2Params
): Q02Phase2RelationalAndModificationResult {
  ensureQ02RegistryRegistered();
  const {
    bundle,
    usagePolicyTier = 'analytical',
    strictNonProvisional = false,
    includePairClassifications = true,
    optionalChannelProbeByPlanet,
    externalModifierCandidates,
    attenuationProbes,
    compatibleNumericCompetingProbes,
  } = params;

  const planetPolicies = evaluateQ02PlanetPolicies({
    bundle,
    strictNonProvisional,
  });

  const { phD04ByPlanet, cyclicDependencyGroups } = evaluateQ02DependencyIntegrityDimension({
    bundle,
    usagePolicyTier,
    strictNonProvisional,
    optionalChannelProbeByPlanet,
    includePairClassifications,
  });

  const phD05ByPlanet = evaluateQ02DivisionalConditionDimension({
    bundle,
    usagePolicyTier,
    strictNonProvisional,
    includePairClassifications,
  });

  const { modificationStatesByPlanetAndDim, competingInfluencesByPlanet } =
    evaluateQ02ModificationStatesAndChannels({
      bundle,
      externalModifierCandidates,
      attenuationProbes,
      compatibleNumericCompetingProbes,
    });

  return {
    engineVersion: Q02_ENGINE_VERSION,
    indexId: Q02_PHI_IMD_ID,
    usagePolicyTier,
    strictNonProvisional,
    canonicalCompositePhi: null,
    compositeAuthorized: false,
    planetPolicies,
    phD04ByPlanet,
    phD05ByPlanet,
    cyclicDependencyGroups,
    modificationStatesByPlanetAndDim,
    competingInfluencesByPlanet,
    registeredAttenuationModels: listQ02RegisteredAttenuationModels(),
    empiricalStatus: 'not_validated',
  };
}
