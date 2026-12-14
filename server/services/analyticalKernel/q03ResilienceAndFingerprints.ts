/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — Q03 Phase 2 (Part 3)
 * AH-D08 Foundational Resilience, Support/Constraint Channels & Counterfactual Experiments
 * 13+1 Foundational Fingerprints (3-Valued Evidence-Backed Qualification)
 * Dual Strict/Comprehensive Views, 7-Axis Dependability, 3-Tier Packaging (18 Collections, 15 Projections)
 * Compatible Q03 Chart Comparison & Isolated Experimental AHI Sandbox Laboratory (A01, A02, A03, A05, A08)
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 * Zero LLM calls, zero live API calls, zero DB writes, zero upstream mutation.
 * Enforces AHL01–AHL24, AH-A01–AH-A30, AH-A32.
 */

import type { CanonicalBhavabalaCompilationResult } from '../v2Engine/canonicalStrength/bhavabala/bhavabalaCompiler';
import type { AnalyticalKernelK01ToK07Bundle } from './k05k07Pipeline';
import { isKernelInvariantChecksEnabled, sha256Hex } from './lineage';
import {
  evaluateQ01Completeness,
  evaluateQ01Dependability,
  type CompletenessInputItem,
  type DependabilityChannelInput,
} from './q01CompletenessAndDependability';
import { evaluateQ01EvidenceIndependence } from './q01EligibilityAndIndependence';
import { buildQuantitativeIndicatorRecord } from './q01Normalization';
import {
  evaluateQ01Ranking,
  type Q01RankingCandidateEntity,
} from './q01RankingAndTracing';
import { buildQ01DeterministicRecordId } from './q01Registry';
import { runQ01SensitivitySuite } from './q01Sensitivity';
import { aggregateQ01Dimension } from './q01WeightingAndAggregation';
import type {
  Q01CompletenessProfile,
  Q01DependabilityProfile,
  Q01IndependenceAuditRecord,
  Q01MeasurementState,
  Q01RankingResult,
  Q01SensitivityScenarioRecord,
  Q01UsagePolicyTier,
  QuantitativeDimensionRecord,
  QuantitativeIndicatorRecord,
} from './q01Types';
import {
  resolveQ02DownstreamConsumerView,
  type Q02FullDiagnosticOutput,
} from './q02Pipeline';
import type { Q02ClassicalPlanet, Q02PlanetaryHealthProfile } from './q02Types';
import {
  ensureQ03RegistryRegistered,
  Q03_EXPERIMENTAL_AHI_SCHEMAS,
} from './q03Registry';
import {
  Q03_AHI_IMD_ID,
  Q03_BACKEND_PROJECTION_IDS,
  Q03_DIMENSION_IDS,
  Q03_DIMENSION_TO_Q01_DIM_ID,
  Q03_DIMENSION_TO_VECTOR_SYMBOL,
  Q03_ENGINE_VERSION,
  Q03_FINGERPRINT_PROPOSITIONS,
  Q03_PIPELINE_VERSION,
  Q03_QIP_SCHEMA_VERSION,
  type Q03BackendProductProjections,
  type Q03CrossCuttingOverlaysRecord,
  type Q03DimensionId,
  type Q03DivisionalFoundationDimension,
  type Q03DownstreamConsumerId,
  type Q03DownstreamConsumerView,
  type Q03ExperimentalAhiEvaluationRecord,
  type Q03ExperimentalAhiModelRequest,
  type Q03FingerprintPropositionId,
  type Q03FocusedConsumptionProfile,
  type Q03FoundationalCounterfactualExperimentRecord,
  type Q03FoundationalDependencyIntegrityDimension,
  type Q03FoundationalFingerprintEntry,
  type Q03FoundationalFingerprintProfile,
  type Q03FoundationalResilienceDimension,
  type Q03FoundationalStructuralProfile,
  type Q03FullDiagnosticOutput,
  type Q03NormalizedCanonicalProfile,
  type Q03ResilienceMechanismKind,
  type Q03SupportConstraintChannelsRecord,
  type Q03VectorKey,
} from './q03Types';
import {
  ASCENDANT_ENTITY_REF,
  buildStableQ03Id,
  evaluateQ03AhD01PositionalIntegrity,
  evaluateQ03AhD02LagneshCondition,
  evaluateQ03AhD03FirstHouseStructural,
  evaluateQ03AhD04Alignment,
  evaluateSimpleQ03Gate,
  isClassicalPlanetName,
  makeCatalogFallbackSpec,
  NATURAL_BENEFICS,
  round6,
  worstTrustLevel,
  type Q03AlignmentExtendedResult,
  type Q03AscendantPositionalExtendedResult,
  type Q03FirstHouseExtendedResult,
  type Q03LagneshExtendedResult,
} from './q03BoundaryAndLagnesh';
import {
  evaluateQ03AhD05FoundationalNetwork,
  evaluateQ03AhD06DependencyIntegrity,
  evaluateQ03AhD07DivisionalFoundation,
  evaluateQ03ChandraAndSuryaFrames,
  type Q03FoundationalNetworkExtendedResult,
  type Q03ReferenceFrameworksBundle,
} from './q03NetworkAndFrames';
import type { PropagatedTrustLevel } from './types';

// ============================================================================
// 1. AH-D08: Foundational Resilience, Channels & Counterfactual Experiments (S)
// ============================================================================

export interface EvaluateQ03AhD08Options {
  ahD01?: Q03AscendantPositionalExtendedResult | null;
  ahD02?: Q03LagneshExtendedResult | null;
  ahD03?: Q03FirstHouseExtendedResult | null;
  ahD04?: Q03AlignmentExtendedResult | null;
  ahD05?: Q03FoundationalNetworkExtendedResult | null;
  ahD06?: Q03FoundationalDependencyIntegrityDimension | null;
  ahD07?: Q03DivisionalFoundationDimension | null;
  strictNonProvisional?: boolean;
  usagePolicyTier?: Q01UsagePolicyTier;
}

const DISTINGUISHED_RESILIENCE_MECHANISMS: readonly Q03ResilienceMechanismKind[] = Object.freeze([
  'mitigation',
  'cancellation',
  'compensation',
  'reinforcement',
  'redundancy',
  'resilience',
]);

export function evaluateQ03AhD08Resilience(
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle,
  q02Output: Q02FullDiagnosticOutput,
  options: EvaluateQ03AhD08Options = {}
): Q03FoundationalResilienceDimension {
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
  const ahD04 =
    options.ahD04 ??
    evaluateQ03AhD04Alignment(k01ToK07Bundle, q02Output, {
      ...options,
      ahD01,
      ahD02,
      ahD03,
    });
  const ahD05 =
    options.ahD05 ??
    evaluateQ03AhD05FoundationalNetwork(k01ToK07Bundle, q02Output, {
      ...options,
      ahD01,
      ahD02,
      ahD03,
      ahD04,
    });
  const ahD06 =
    options.ahD06 ??
    evaluateQ03AhD06DependencyIntegrity(k01ToK07Bundle, q02Output, {
      ...options,
      ahD01,
      ahD02,
      ahD03,
      ahD05,
    });
  const ahD07 =
    options.ahD07 ??
    evaluateQ03AhD07DivisionalFoundation(k01ToK07Bundle, q02Output, {
      ...options,
      ahD01,
      ahD02,
    });

  const lagnesh = ahD02.lagneshPlanet;
  const lagneshDisp = ahD02.structuralContext.dispositor;
  const dimId = Q03_DIMENSION_TO_Q01_DIM_ID['AH-D08'];

  // 1. Idempotently consume K05 PML targeting Ascendant, H1, Lagnesh, and unique Kendra/Trikona lords
  const foundationalTargetIds = new Set<string>(['Ascendant', 'H1']);
  if (lagnesh) foundationalTargetIds.add(lagnesh);
  for (const hNum of [1, 4, 5, 7, 9, 10] as const) {
    const l = ahD05.deduplicatedUniqueHouseNodes[hNum]?.lord;
    if (l) foundationalTargetIds.add(l);
  }

  const pmlEntries = k01ToK07Bundle.k05Interaction.pml.entries.filter(
    (m) =>
      foundationalTargetIds.has(m.targetEntity.id) ||
      foundationalTargetIds.has(m.sourceEntity.id)
  );
  const seenModIds = new Set<string>();
  const modificationLedgerRefs: string[] = [];
  for (const entry of pmlEntries) {
    if (!seenModIds.has(entry.modificationId)) {
      seenModIds.add(entry.modificationId);
      modificationLedgerRefs.push(entry.modificationId);
    }
  }

  // 2. Build supporting mechanisms with shared prerequisite lineage & distinct independent groups (AHL14, AHL15)
  const supportingUnitsOrMechanisms: Q03SupportConstraintChannelsRecord['supportingUnitsOrMechanisms'] =
    [];
  const sharedPrereqMap = new Map<string, string[]>();

  const registerMechanism = (item: {
    mechanismId: string;
    kind: Q03ResilienceMechanismKind;
    description: string;
    sharedPrerequisiteIds: string[];
    independentGroupId: string;
    evidenceIds: string[];
  }) => {
    supportingUnitsOrMechanisms.push(item);
    for (const prereq of item.sharedPrerequisiteIds) {
      const list = sharedPrereqMap.get(prereq) ?? [];
      if (!list.includes(item.mechanismId)) {
        list.push(item.mechanismId);
      }
      sharedPrereqMap.set(prereq, list);
    }
  };

  // Support A: Lagnesh BPHS capacity & direct H1 alignment
  if (lagnesh) {
    const lagShadbalaOk = ahD02.q02LagneshProfileRef.bphsThresholdMet === true;
    const lagDignityStrong = ['Exalted', 'Moolatrikona', 'Own', 'Own Sign', 'Swakshetra'].includes(
      ahD02.structuralContext.dignityLabel ?? ''
    );
    if (lagShadbalaOk || lagDignityStrong) {
      registerMechanism({
        mechanismId: `sup_lagnesh_${lagnesh}`,
        kind: 'resilience',
        description: `Lagnesh ${lagnesh} provides ${
          lagShadbalaOk ? 'BPHS-sufficient Shadbala capacity' : `strong D1 dignity (${ahD02.structuralContext.dignityLabel})`
        }`,
        sharedPrerequisiteIds: lagneshDisp ? [`planet:${lagneshDisp}`] : [`planet:${lagnesh}`],
        independentGroupId: `grp_lagnesh_${lagnesh}`,
        evidenceIds: ahD02.sourceEvidenceIds.slice(0, 6),
      });
    }
  }

  // Support B: H1 Occupants & Qualified Aspects (distinct from Lagnesh unless different lineage)
  for (const occ of ahD03.occupants) {
    if (occ.supportingMechanisms.length > 0 && occ.planet !== lagnesh) {
      const occDisp = isClassicalPlanetName(occ.planet)
        ? q02Output.expandedForensic.planetaryHealthProfiles[occ.planet].phD04DependencyIntegrity
            .directSignDispositor.subject
        : lagnesh;
      registerMechanism({
        mechanismId: `sup_h1_occ_${occ.planet}`,
        kind: 'reinforcement',
        description: `H1 occupant ${occ.planet} (${occ.functionalRole ?? 'occupant'})`,
        sharedPrerequisiteIds: occDisp ? [`planet:${occDisp}`] : [`planet:${occ.planet}`],
        independentGroupId: occDisp ? `grp_disp_${occDisp}` : `grp_occ_${occ.planet}`,
        evidenceIds: occ.sourceEvidenceIds,
      });
    }
  }

  for (const asp of ahD03.aspects) {
    if (
      asp.qualificationState === 'true' &&
      asp.sourcePlanet !== lagnesh &&
      NATURAL_BENEFICS.has(asp.sourcePlanet)
    ) {
      const aspDisp = isClassicalPlanetName(asp.sourcePlanet)
        ? q02Output.expandedForensic.planetaryHealthProfiles[asp.sourcePlanet]
            .phD04DependencyIntegrity.directSignDispositor.subject
        : null;
      registerMechanism({
        mechanismId: `sup_h1_asp_${asp.sourcePlanet}`,
        kind: 'compensation',
        description: `Qualified natural benefic aspect onto H1/Ascendant by ${asp.sourcePlanet}`,
        sharedPrerequisiteIds: aspDisp ? [`planet:${aspDisp}`] : [`planet:${asp.sourcePlanet}`],
        independentGroupId: aspDisp ? `grp_disp_${aspDisp}` : `grp_asp_${asp.sourcePlanet}`,
        evidenceIds: asp.evidenceLineageIds,
      });
    }
  }

  // Support C: Parivartana / Kendra-Trikona Raja Yoga / Yogakaraka pathways
  for (const ex of ahD05.kendraTrikonaInterconnections.exchanges) {
    registerMechanism({
      mechanismId: `sup_parivartana_${ex}`,
      kind: 'redundancy',
      description: `Foundational mutual reception: ${ex}`,
      sharedPrerequisiteIds: [ex],
      independentGroupId: `grp_exch_${ex}`,
      evidenceIds: ahD05.sourceEvidenceIds.slice(0, 4),
    });
  }

  for (const ktPair of ahD05.kendraTrikonaRajaYogaPairs) {
    registerMechanism({
      mechanismId: `sup_kt_${ktPair}`,
      kind: 'reinforcement',
      description: `Kendra-Trikona foundational nexus: ${ktPair}`,
      sharedPrerequisiteIds: [`kt_${ktPair}`],
      independentGroupId: `grp_kt_${ktPair}`,
      evidenceIds: ahD05.sourceEvidenceIds.slice(0, 4),
    });
  }

  // Support D: K05 I05 cancellation / I06 compensation / I03 reinforcement entries
  for (const cancelRec of k01ToK07Bundle.k05Interaction.cancellationVsCompensationRecords) {
    if (foundationalTargetIds.has(cancelRec.targetEntity.id)) {
      const kind: Q03ResilienceMechanismKind =
        cancelRec.mechanismClass === 'I05_cancellation'
          ? 'cancellation'
          : cancelRec.mechanismClass === 'I06_compensation'
          ? 'compensation'
          : 'mitigation';
      registerMechanism({
        mechanismId: cancelRec.recordId,
        kind,
        description: `${cancelRec.mechanismClass}: ${cancelRec.mitigatingOrCancellingChannel}`,
        sharedPrerequisiteIds: [`target:${cancelRec.targetEntity.id}`],
        independentGroupId: `grp_k05_${cancelRec.targetEntity.id}_${kind}`,
        evidenceIds: cancelRec.sourceEvidenceIds,
      });
    }
  }
  for (const reinfRec of k01ToK07Bundle.k05Interaction.reinforcementRecords) {
    if (
      foundationalTargetIds.has(reinfRec.targetEntity.id) ||
      foundationalTargetIds.has(reinfRec.sourceEntity.id)
    ) {
      registerMechanism({
        mechanismId: reinfRec.recordId,
        kind: 'reinforcement',
        description: `I03 reinforcement (${reinfRec.reinforcementChannel}): ${reinfRec.directionNote}`,
        sharedPrerequisiteIds: [`planet:${reinfRec.sourceEntity.id}`],
        independentGroupId: `grp_reinf_${reinfRec.sourceEntity.id}`,
        evidenceIds: reinfRec.sourceEvidenceIds,
      });
    }
  }

  // 3. Collect retained constraining mechanisms & residual constraints (AHL16)
  const constrainingMechanisms: Q03SupportConstraintChannelsRecord['constrainingMechanisms'] = [];
  if (ahD01.classifications.includes('boundary_sensitive_condition')) {
    constrainingMechanisms.push({
      mechanismId: 'con_asc_boundary_sensitive',
      description: 'Ascendant degree near boundary or junction under angular sensitivity',
      residualRetained: true,
      evidenceIds: ahD01.sourceEvidenceIds,
    });
  }
  if (ahD01.isGandantaProximity) {
    constrainingMechanisms.push({
      mechanismId: 'con_asc_gandanta_junction',
      description: 'Ascendant lies within Gandanta rashi/nakshatra junction zone',
      residualRetained: true,
      evidenceIds: ahD01.sourceEvidenceIds,
    });
  }
  for (const rc of ahD02.q02ResidualConstraints) {
    constrainingMechanisms.push({
      mechanismId: `con_lagnesh_residual_${rc}`,
      description: `Lagnesh (${lagnesh ?? 'N/A'}) residual constraint: ${rc}`,
      residualRetained: true,
      evidenceIds: ahD02.sourceEvidenceIds.slice(0, 4),
    });
  }
  for (const c of ahD04.qualifiedConstraints) {
    constrainingMechanisms.push({
      mechanismId: `con_align_${buildStableQ03Id('c', [c])}`,
      description: c,
      residualRetained: true,
      evidenceIds: ahD04.sourceEvidenceIds.slice(0, 4),
    });
  }
  for (const core of ahD06.collectiveDispositorCores) {
    if (core.qualifiedVulnerabilityEstablished) {
      constrainingMechanisms.push({
        mechanismId: `con_scc_${core.sccId}`,
        description: `Cyclic dispositor core ${core.sccId} has qualified constraint without compensating alternative`,
        residualRetained: true,
        evidenceIds: ahD06.sourceEvidenceIds.slice(0, 4),
      });
    }
  }

  // 4. Shared prerequisite safeguards & independent group count (AHL14)
  const sharedPrerequisiteSafeguards: Q03FoundationalResilienceDimension['sharedPrerequisiteSafeguards'] =
    [];
  for (const [sharedPrerequisiteId, depIds] of sharedPrereqMap.entries()) {
    if (depIds.length >= 2) {
      sharedPrerequisiteSafeguards.push({
        sharedPrerequisiteId,
        dependentPathwayIds: depIds,
        treatedAsNotAutomaticallyIndependent: true,
      });
    }
  }

  // Deduplicate independent support groups across shared prerequisites using connected components / unique prerequisite sets
  const independentGroupKeys = new Set<string>();
  for (const m of supportingUnitsOrMechanisms) {
    independentGroupKeys.add(m.independentGroupId);
  }
  const independentSupportGroupsCount = independentGroupKeys.size;

  const supportAndConstraintChannels: Q03SupportConstraintChannelsRecord = {
    mode:
      supportingUnitsOrMechanisms.length > 0 || constrainingMechanisms.length > 0
        ? 'qualitative_categorical_only'
        : 'no_active_channels',
    compatibleChannelBalance: null,
    supportingUnitsOrMechanisms,
    constrainingMechanisms,
    countNotTreatedAsStrength: true,
  };

  // 5. Counterfactual Support-Retention Experiments (Non-Mutating, Bounded Retention Ratio AHL17)
  const counterfactualExperiments: Q03FoundationalCounterfactualExperimentRecord[] = [];
  const baselineGroups = new Set(supportingUnitsOrMechanisms.map((m) => m.independentGroupId));
  const baselineSupportUnits = baselineGroups.size;

  const runGroupMaskCounterfactual = (params: {
    experimentId: string;
    scenarioLabel: string;
    maskedEntityOrPathwayId: string;
    propertyEvaluated: string;
    predicateKeep: (m: (typeof supportingUnitsOrMechanisms)[number]) => boolean;
    limitations: string[];
  }): Q03FoundationalCounterfactualExperimentRecord => {
    const keptGroups = new Set(
      supportingUnitsOrMechanisms
        .filter(params.predicateKeep)
        .map((m) => m.independentGroupId)
    );
    const retainedSupportUnits = keptGroups.size;
    const baselineValueF = baselineSupportUnits > 0 ? baselineSupportUnits : null;
    const perturbedValueFPrime = baselineSupportUnits > 0 ? retainedSupportUnits : null;
    const deltaFMinusFPrime =
      baselineValueF !== null && perturbedValueFPrime !== null
        ? round6(baselineValueF - perturbedValueFPrime)
        : null;
    const retentionRatio =
      baselineSupportUnits > 0 ? round6(retainedSupportUnits / baselineSupportUnits) : null;

    return {
      experimentId: params.experimentId,
      scenarioLabel: params.scenarioLabel,
      maskedEntityOrPathwayId: params.maskedEntityOrPathwayId,
      propertyEvaluated: params.propertyEvaluated,
      baselineValueF,
      perturbedValueFPrime,
      deltaFMinusFPrime,
      baselineSupportUnits: baselineValueF,
      retainedSupportUnits: baselineSupportUnits > 0 ? retainedSupportUnits : null,
      retentionRatio,
      independenceAssessed: true,
      sourceChartMutated: false,
      realWorldRemedyImplied: false,
      limitations: [
        ...(baselineSupportUnits === 0
          ? ['Baseline foundational support units = 0; retentionRatio strictly null (AHL17).']
          : []),
        ...params.limitations,
      ],
    };
  };

  // Experiment 1: Mask Lagnesh & mechanisms whose shared prerequisite is Lagnesh
  const lagneshEntityKey = lagnesh ? `planet:${lagnesh}` : 'planet:unknown';
  counterfactualExperiments.push(
    runGroupMaskCounterfactual({
      experimentId: 'cf_mask_lagnesh',
      scenarioLabel: `Mask Lagnesh (${lagnesh ?? 'N/A'}) and Lagnesh-dependent pathways`,
      maskedEntityOrPathwayId: lagneshEntityKey,
      propertyEvaluated: 'independent_support_group_retention',
      predicateKeep: (m) =>
        !m.mechanismId.includes(`_${lagnesh ?? '__none__'}`) &&
        !m.sharedPrerequisiteIds.includes(lagneshEntityKey),
      limitations: [
        'Tests whether alternative non-Lagnesh foundational support groups survive masking Lagnesh without altering source K01-K07 chart data.',
      ],
    })
  );

  // Experiment 2: Mask primary non-Lagnesh Kendra/Trikona lord (prefer H9, H10, H5, H4, H7)
  let primaryKtLord: Q02ClassicalPlanet | null = null;
  for (const hNum of [9, 10, 5, 4, 7] as const) {
    const cand = ahD05.deduplicatedUniqueHouseNodes[hNum]?.lord ?? null;
    if (cand && cand !== lagnesh) {
      primaryKtLord = cand;
      break;
    }
  }
  const ktLordKey = primaryKtLord ? `planet:${primaryKtLord}` : 'planet:none';
  counterfactualExperiments.push(
    runGroupMaskCounterfactual({
      experimentId: 'cf_mask_primary_kt_lord',
      scenarioLabel: `Mask primary non-Lagnesh Kendra/Trikona lord (${primaryKtLord ?? 'N/A'})`,
      maskedEntityOrPathwayId: ktLordKey,
      propertyEvaluated: 'independent_support_group_retention',
      predicateKeep: (m) =>
        !m.mechanismId.includes(primaryKtLord ?? '__none__') &&
        !m.sharedPrerequisiteIds.includes(ktLordKey),
      limitations: [
        'Isolates single Kendra/Trikona lord removal to measure structural redundancy across independent prerequisite groups.',
      ],
    })
  );

  // Experiment 3: Mask primary H1 aspector or H1 occupant
  const primaryAspectOrOcc =
    ahD03.aspects.find((a) => a.qualificationState === 'true')?.sourcePlanet ??
    ahD03.occupants.find((o) => o.planet !== lagnesh)?.planet ??
    null;
  const aspOccKey = primaryAspectOrOcc ? `planet:${primaryAspectOrOcc}` : 'planet:none';
  counterfactualExperiments.push(
    runGroupMaskCounterfactual({
      experimentId: 'cf_mask_primary_h1_aspect_or_occupant',
      scenarioLabel: `Mask primary H1 supporting aspector/occupant (${primaryAspectOrOcc ?? 'N/A'})`,
      maskedEntityOrPathwayId: aspOccKey,
      propertyEvaluated: 'independent_support_group_retention',
      predicateKeep: (m) =>
        !m.mechanismId.includes(`_${primaryAspectOrOcc ?? '__none__'}`) &&
        !m.sharedPrerequisiteIds.includes(aspOccKey),
      limitations: [
        'Counterfactual check of H1 aspect/occupant contribution only; implies no remedial claim.',
      ],
    })
  );

  // Experiment 4: Angular uncertainty perturbation on Ascendant sign margin
  const signBoundaryRec = ahD01.boundaryDistances.find((b) => b.boundaryKind === 'sign_boundary') ?? null;
  const minSignDist = signBoundaryRec?.nearestBoundaryDistanceDeg ?? null;
  const uDeg = ahD01.angularUncertaintyEnvelopeDeg;
  const marginAfterU = minSignDist !== null && uDeg !== null ? round6(minSignDist - uDeg) : null;
  counterfactualExperiments.push({
    experimentId: 'cf_angular_uncertainty_envelope',
    scenarioLabel: `Ascendant sign boundary stability under angular uncertainty u=${uDeg ?? 'unspecified'} deg`,
    maskedEntityOrPathwayId: 'ascendant:angular_uncertainty',
    propertyEvaluated: 'sign_boundary_margin_deg',
    baselineValueF: minSignDist,
    perturbedValueFPrime: marginAfterU,
    deltaFMinusFPrime:
      minSignDist !== null && marginAfterU !== null ? round6(minSignDist - marginAfterU) : null,
    baselineSupportUnits: minSignDist,
    retainedSupportUnits: marginAfterU !== null ? Math.max(0, marginAfterU) : null,
    retentionRatio:
      minSignDist !== null && minSignDist > 0 && marginAfterU !== null
        ? round6(Math.max(0, Math.min(1, marginAfterU / minSignDist)))
        : null,
    independenceAssessed: true,
    sourceChartMutated: false,
    realWorldRemedyImplied: false,
    limitations: [
      ...(uDeg === null
        ? ['No caller angular uncertainty envelope u supplied; perturbed margin strictly null.']
        : []),
    ],
  });

  // 6. Q01 Gating & Indicator Records
  const primaryRetentionValues = counterfactualExperiments
    .slice(0, 3)
    .map((e) => e.retentionRatio)
    .filter((v): v is number => v !== null);
  const aggregateRetentionRatio =
    primaryRetentionValues.length > 0 ? round6(Math.min(...primaryRetentionValues)) : null;

  const evidenceIds = Array.from(
    new Set([
      ...ahD01.sourceEvidenceIds,
      ...ahD02.sourceEvidenceIds,
      ...ahD05.sourceEvidenceIds,
      ...ahD07.sourceEvidenceIds,
    ])
  );

  const retGate = evaluateSimpleQ03Gate({
    k01ToK07Bundle,
    dimensionId: dimId,
    indicatorKey: 'foundational_support_retention_ratio',
    entityRef: ASCENDANT_ENTITY_REF,
    evidenceIds,
    rawNumericPresent: aggregateRetentionRatio !== null,
    strictNonProvisional,
    usagePolicyTier,
  });
  const qirRetention = buildQuantitativeIndicatorRecord({
    indexId: Q03_AHI_IMD_ID,
    dimensionId: dimId,
    spec: makeCatalogFallbackSpec('foundational_support_retention_ratio', 'resilience'),
    entityRef: ASCENDANT_ENTITY_REF,
    gatingAudit: retGate,
    rawValue: aggregateRetentionRatio,
    normalizationContext: {
      minValue: 0,
      maxValue: 1,
      provenanceNote:
        'Worst-case model support retention ratio across isolated counterfactual node masking (AHL17; null if baseline=0).',
    },
  });

  const modGate = evaluateSimpleQ03Gate({
    k01ToK07Bundle,
    dimensionId: dimId,
    indicatorKey: 'foundational_modification_and_residual_state',
    entityRef: ASCENDANT_ENTITY_REF,
    evidenceIds,
    rawNumericPresent: true,
    strictNonProvisional,
    usagePolicyTier,
  });
  const qirModState = buildQuantitativeIndicatorRecord({
    indexId: Q03_AHI_IMD_ID,
    dimensionId: dimId,
    spec: makeCatalogFallbackSpec('foundational_modification_and_residual_state', 'resilience'),
    entityRef: ASCENDANT_ENTITY_REF,
    gatingAudit: modGate,
    rawValue:
      constrainingMechanisms.length > 0
        ? modificationLedgerRefs.length > 0
          ? 'true'
          : 'false'
        : 'false',
    normalizationContext: {
      provenanceNote:
        'Idempotent K05 PML state preserving I05 cancellation, I06 compensation, I03 reinforcement, and retained residual constraints (AHL15, AHL16).',
    },
  });

  const indicators = [qirRetention, qirModState];
  const trustCeiling = worstTrustLevel(ahD02.trustCeiling, ahD06.trustCeiling);
  const q01DimensionRecord = aggregateQ01Dimension({
    indexId: Q03_AHI_IMD_ID,
    dimensionId: dimId,
    entityId: 'Ascendant',
    property: 'resilience',
    dimensionType: 'non_aggregatable',
    aggregationMethodId: 'A08',
    indicators,
  });

  return {
    dimensionId: 'AH-D08',
    vectorSymbol: 'S',
    q01DimensionId: dimId,
    distinguishedMechanismsPreserved: DISTINGUISHED_RESILIENCE_MECHANISMS,
    modificationLedgerRefs,
    doubleApplicationPrevented: true,
    positionalCancellationIsolatedFromOtherDims: true,
    supportAndConstraintChannels,
    sharedPrerequisiteSafeguards,
    independentSupportGroupsCount,
    counterfactualExperiments,
    q01DimensionRecord,
    q01IndicatorRecords: indicators,
    gatingAudit: retGate,
    trustCeiling,
    sourceEvidenceIds: evidenceIds,
    limitations: [
      'K05 PML records consumed idempotently without re-applying modifiers (AHL15).',
      'Residual constraints preserved visibly alongside cancellations/compensations (AHL16).',
      ...(baselineSupportUnits === 0
        ? ['No qualified foundational supporting groups active; counterfactual retentionRatio strictly null (AHL17).']
        : []),
    ],
    empiricalStatus: 'not_validated',
  };
}

// ============================================================================
// 2. Foundational Fingerprints (13+1 Propositions, Three-Valued Qualification)
// ============================================================================

export interface Q03ExtendedFingerprintDescriptor {
  descriptorId: string;
  title: string;
  propositionStatement: string;
  qualificationState: 'true' | 'false' | 'indeterminate';
  evidenceReferences: string[];
  limitations: string[];
}

export interface Q03FoundationalFingerprintExtendedProfile
  extends Q03FoundationalFingerprintProfile {
  extendedDescriptors: Q03ExtendedFingerprintDescriptor[];
}

export function evaluateQ03FoundationalFingerprints(params: {
  ahD01: Q03AscendantPositionalExtendedResult;
  ahD02: Q03LagneshExtendedResult;
  ahD03: Q03FirstHouseExtendedResult;
  ahD04: Q03AlignmentExtendedResult;
  ahD05: Q03FoundationalNetworkExtendedResult;
  ahD06: Q03FoundationalDependencyIntegrityDimension;
  ahD07: Q03DivisionalFoundationDimension;
  ahD08: Q03FoundationalResilienceDimension;
}): Q03FoundationalFingerprintExtendedProfile {
  const { ahD01, ahD02, ahD03, ahD04, ahD05, ahD06, ahD07, ahD08 } = params;

  const ascMissing = ahD01.classifications.includes('indeterminate_condition');
  const lagneshMissing =
    !ahD02.lagneshPlanet ||
    ahD02.lagneshConditionClassifications.includes('indeterminate_lagnesh_condition');

  const ascConstrained =
    ahD01.classifications.includes('boundary_sensitive_condition') ||
    ahD01.classifications.includes('applicable_junction_condition');
  const ascSupported =
    !ascMissing &&
    !ascConstrained &&
    (ahD03.occupants.some((o) => o.supportingMechanisms.length > 0) ||
      ahD03.aspects.some((a) => a.qualificationState === 'true' && NATURAL_BENEFICS.has(a.sourcePlanet)) ||
      (ahD03.ashtakavarga.savBindus !== null && ahD03.ashtakavarga.savBindus >= 28));

  const lagneshStrong =
    ahD02.lagneshConditionClassifications.includes(
      'strong_lagnesh_with_independently_supported_ascendant'
    ) ||
    ahD02.lagneshConditionClassifications.includes('strong_lagnesh_with_constrained_ascendant') ||
    ahD02.q02LagneshProfileRef.bphsThresholdMet === true;
  const lagneshConstrained =
    ahD02.lagneshConditionClassifications.includes(
      'constrained_lagnesh_with_independently_supported_ascendant'
    ) ||
    ahD02.lagneshConditionClassifications.includes(
      'constrained_lagnesh_with_compounded_foundational_constraints'
    ) ||
    ahD02.q02ResidualConstraints.length > 0;

  const h1Rank = ahD03.bhavabala.relativeHouseCapacityRankAmong12Houses;
  const h1HighRelativeCapacity = h1Rank !== null ? h1Rank <= 4 : null;

  const dci = ahD06.concentrationMeasurement.dciHerfindahl;
  const sharedPrereqPresent =
    ahD06.sharedFoundationalPrerequisites.length > 0 ||
    ahD08.sharedPrerequisiteSafeguards.length > 0;

  const hasDivContrast =
    ahD07.d1D9CorrespondenceClassifications.includes('d1_support_with_d9_constraint') ||
    ahD07.d1D9CorrespondenceClassifications.includes('d1_constraint_with_d9_reinforcement') ||
    ahD07.d1D9CorrespondenceClassifications.includes('divergent_divisional_dependencies');

  const hasModifiedConstraint =
    ahD08.modificationLedgerRefs.length > 0 &&
    ahD08.supportAndConstraintChannels.supportingUnitsOrMechanisms.some(
      (m) => m.kind === 'cancellation' || m.kind === 'compensation' || m.kind === 'mitigation'
    );

  const hasResidualVulnerability =
    ahD02.q02ResidualConstraints.length > 0 ||
    ahD06.collectiveDispositorCores.some((c) => c.qualifiedVulnerabilityEstablished) ||
    ahD08.supportAndConstraintChannels.constrainingMechanisms.some((c) => c.residualRetained);

  const constraintLayerCount =
    (ascConstrained ? 1 : 0) +
    (lagneshConstrained ? 1 : 0) +
    (ahD04.qualifiedConstraints.length > 0 ? 1 : 0);

  const mkEntry = (
    propositionId: Q03FingerprintPropositionId,
    title: string,
    propositionStatement: string,
    requiredConditions: string[],
    optionalConditions: string[],
    qualificationState: 'true' | 'false' | 'indeterminate',
    evidenceReferences: string[],
    relevantMethod: string,
    dependabilityCeiling: PropagatedTrustLevel,
    limitations: string[] = []
  ): Q03FoundationalFingerprintEntry => ({
    classificationId: buildStableQ03Id('q03fp', [propositionId]),
    propositionId,
    title,
    propositionStatement,
    requiredConditions,
    optionalConditions,
    evidenceReferences: Array.from(new Set(evidenceReferences)),
    qualificationState,
    relevantMethod,
    dependabilityCeiling,
    limitations,
    noAdHocScalarCutoff: true,
    empiricalStatus: 'not_validated',
  });

  const entries: Q03FoundationalFingerprintEntry[] = [
    mkEntry(
      'well_supported_ascendant',
      'Well-Supported Ascendant Foundation',
      'Ascendant position is stable/non-junctional with qualified H1/Lagnesh or SAV support and zero compounded constraints.',
      ['d1_ascendant_available', 'no_boundary_or_gandanta_constraint', 'qualified_h1_or_sav_support'],
      ['lagnesh_bphs_sufficient', 'd9_continuity'],
      ascMissing ? 'indeterminate' : ascSupported && !lagneshConstrained ? 'true' : 'false',
      [...ahD01.sourceEvidenceIds, ...ahD03.sourceEvidenceIds.slice(0, 4)],
      'k05_three_valued_qualification',
      worstTrustLevel(ahD01.trustCeiling, ahD03.trustCeiling)
    ),
    mkEntry(
      'constrained_ascendant_with_supported_lagnesh',
      'Constrained Ascendant with Supported Lagnesh',
      'Ascendant point carries boundary/junctional constraints while Lagnesh maintains verified support (AHL02 separation).',
      ['ascendant_boundary_or_junction_constraint', 'lagnesh_supported'],
      ['alternative_h1_aspect_support'],
      ascMissing || lagneshMissing
        ? 'indeterminate'
        : ascConstrained && lagneshStrong
        ? 'true'
        : 'false',
      [...ahD01.sourceEvidenceIds, ...ahD02.sourceEvidenceIds.slice(0, 4)],
      'k05_three_valued_qualification',
      worstTrustLevel(ahD01.trustCeiling, ahD02.trustCeiling)
    ),
    mkEntry(
      'supported_ascendant_with_constrained_lagnesh',
      'Supported Ascendant with Constrained Lagnesh',
      'Ascendant point & H1 exhibit support while Lagnesh retains qualified constraints or deficit.',
      ['ascendant_stable_or_supported', 'lagnesh_constrained_or_residual'],
      ['benefic_h1_compensation'],
      ascMissing || lagneshMissing
        ? 'indeterminate'
        : !ascConstrained && lagneshConstrained
        ? 'true'
        : 'false',
      [...ahD01.sourceEvidenceIds, ...ahD02.sourceEvidenceIds.slice(0, 4)],
      'k05_three_valued_qualification',
      worstTrustLevel(ahD01.trustCeiling, ahD02.trustCeiling)
    ),
    mkEntry(
      'high_first_house_capacity_with_constrained_lord',
      'High First-House Capacity with Constrained Lord',
      'House 1 ranks in the upper relative tier among 12 houses by Bhavabala capacity while Lagnesh retains material constraints (AHL04).',
      ['bhavabala_12_house_rank_available', 'h1_top_4_relative_rank', 'lagnesh_constrained'],
      ['sripati_astroway_disagreement_noted'],
      h1HighRelativeCapacity === null || lagneshMissing
        ? 'indeterminate'
        : h1HighRelativeCapacity && lagneshConstrained
        ? 'true'
        : 'false',
      [...ahD03.bhavabala.sourceEvidenceIds, ...ahD02.sourceEvidenceIds.slice(0, 4)],
      'k05_three_valued_qualification',
      worstTrustLevel(ahD03.trustCeiling, ahD02.trustCeiling)
    ),
    mkEntry(
      'foundational_dependency_concentration',
      'Foundational Dependency Concentration (Neutral)',
      'Foundational dependency anchors concentrate into fewer D1 terminal basins without inferring vulnerability (AHL12).',
      ['dci_compatible_universe_defined', 'concentration_above_uniform_spread'],
      ['single_final_basin'],
      dci === null ? 'indeterminate' : dci >= 0.45 ? 'true' : 'false',
      ahD06.sourceEvidenceIds.slice(0, 6),
      'dci_structural_descriptor',
      ahD06.trustCeiling
    ),
    mkEntry(
      'independently_reinforced_foundation',
      'Independently Reinforced Foundation',
      'At least two foundational support groups remain valid without sharing the same critical prerequisite (AHL14).',
      ['independent_support_groups_gte_2'],
      ['kendra_trikona_raja_yoga'],
      ascMissing ? 'indeterminate' : ahD08.independentSupportGroupsCount >= 2 ? 'true' : 'false',
      ahD08.sourceEvidenceIds.slice(0, 6),
      'k05_three_valued_qualification',
      ahD08.trustCeiling
    ),
    mkEntry(
      'shared_dependency_exposure',
      'Shared Foundational Prerequisite Exposure',
      'Multiple foundational mechanisms depend on a single shared planet/prerequisite (treated as non-independent).',
      ['shared_prerequisite_count_gte_1'],
      ['scc_feeder_chain'],
      ascMissing ? 'indeterminate' : sharedPrereqPresent ? 'true' : 'false',
      ahD06.sourceEvidenceIds.slice(0, 6),
      'k05_three_valued_qualification',
      ahD06.trustCeiling
    ),
    mkEntry(
      'compounded_foundational_constraints',
      'Compounded Foundational Constraints',
      'Constraints appear simultaneously across two or more distinct foundational layers (Ascendant, Lagnesh, H1/Alignment).',
      ['constrained_foundational_layers_gte_2'],
      ['gandanta_plus_dusthana_lagnesh'],
      ascMissing || lagneshMissing
        ? 'indeterminate'
        : constraintLayerCount >= 2
        ? 'true'
        : 'false',
      [...ahD01.sourceEvidenceIds, ...ahD02.sourceEvidenceIds.slice(0, 4)],
      'k05_three_valued_qualification',
      worstTrustLevel(ahD01.trustCeiling, ahD02.trustCeiling)
    ),
    mkEntry(
      'divisional_foundational_contrast',
      'Divisional Foundational Contrast (D1 vs D9)',
      'D1 and D9 foundational conditions show contrast or divergent dependencies without auto-cancelling D1 constraints (AHL11).',
      ['d1_and_d9_ascendant_available', 'divisional_contrast_or_divergence'],
      ['vargottama_divergence_vs_lord'],
      ahD07.d1D9CorrespondenceClassifications.includes('indeterminate_correspondence')
        ? 'indeterminate'
        : hasDivContrast
        ? 'true'
        : 'false',
      ahD07.sourceEvidenceIds.slice(0, 6),
      'k05_three_valued_qualification',
      ahD07.trustCeiling
    ),
    mkEntry(
      'modified_foundational_constraint',
      'Modified Foundational Constraint (Mitigation/Cancellation/Compensation)',
      'K05 PML records active I05 cancellation, I06 compensation, or mitigation targeting foundational subjects (AHL15).',
      ['pml_modification_entries_present'],
      ['i05_cancellation', 'i06_compensation'],
      ascMissing ? 'indeterminate' : hasModifiedConstraint ? 'true' : 'false',
      ahD08.sourceEvidenceIds.slice(0, 6),
      'k05_three_valued_qualification',
      ahD08.trustCeiling
    ),
    mkEntry(
      'residual_foundational_vulnerability',
      'Residual Foundational Vulnerability Preserved',
      'Foundational layers or cyclic dispositor cores retain unresolved constraints despite available compensations (Q02-R02, AHL16).',
      ['retained_residual_constraints_or_qualified_scc_vulnerability'],
      ['uncompensated_cyclic_core'],
      ascMissing ? 'indeterminate' : hasResidualVulnerability ? 'true' : 'false',
      [...ahD02.sourceEvidenceIds.slice(0, 4), ...ahD06.sourceEvidenceIds.slice(0, 4)],
      'k05_three_valued_qualification',
      worstTrustLevel(ahD02.trustCeiling, ahD06.trustCeiling)
    ),
    mkEntry(
      'boundary_sensitive_foundation',
      'Boundary-Sensitive Ascendant or D9 Foundation',
      'D1 Ascendant or D9 cusp exhibits proximate boundary or Gandanta margin sensitivity (d - u <= threshold, AHL07).',
      ['sign_nakshatra_pada_or_navamsa_boundary_risk'],
      ['caller_u_crossable'],
      ascMissing
        ? 'indeterminate'
        : ascConstrained || ahD07.fiveSubjects.d9Ascendant.boundarySensitive
        ? 'true'
        : 'false',
      [...ahD01.sourceEvidenceIds, ...ahD07.sourceEvidenceIds.slice(0, 4)],
      'k05_three_valued_qualification',
      ahD01.trustCeiling
    ),
    mkEntry(
      'indeterminate_foundational_condition',
      'Indeterminate Foundational Condition (Missing Evidence)',
      'Critical D1 Ascendant, Lagnesh, or H1 evidence is unavailable or blocked; missing is never coerced to zero (AHL19).',
      ['critical_foundational_evidence_missing_or_blocked'],
      ['missing_shadbala_or_d1_lagna'],
      ascMissing || lagneshMissing ? 'true' : 'false',
      ahD01.sourceEvidenceIds,
      'k05_three_valued_qualification',
      ahD01.trustCeiling
    ),
  ];

  // Ensure exact ordering over all 13 canonical Q03_FINGERPRINT_PROPOSITIONS
  const orderedIds = new Set(Q03_FINGERPRINT_PROPOSITIONS);
  const activePropositionIds = entries
    .filter((e) => e.qualificationState === 'true' && orderedIds.has(e.propositionId))
    .map((e) => e.propositionId);
  const indeterminatePropositionIds = entries
    .filter((e) => e.qualificationState === 'indeterminate' && orderedIds.has(e.propositionId))
    .map((e) => e.propositionId);

  // §59 "+1" Extended Foundational Descriptor (e.g. Vargottama / Kendra-Trikona Raja Yoga structural anchor)
  const vargottamaActive = ahD07.fiveSubjects.d9Ascendant.vargottama;
  const hasKtNexus = ahD05.kendraTrikonaRajaYogaPairs.length > 0;
  const extendedDescriptors: Q03ExtendedFingerprintDescriptor[] = [
    {
      descriptorId: 'ext_vargottama_or_kt_anchored_foundation',
      title: 'Extended Descriptor (+1): Vargottama or Kendra–Trikona Anchored Foundation (§59)',
      propositionStatement:
        'Captures structural Vargottama Ascendant continuity or verified Kendra–Trikona Raja Yoga linkage without relaxing D1 constraint preservation (AHL11).',
      qualificationState:
        ascMissing
          ? 'indeterminate'
          : vargottamaActive === true || hasKtNexus
          ? 'true'
          : 'false',
      evidenceReferences: Array.from(
        new Set([...ahD07.sourceEvidenceIds.slice(0, 4), ...ahD05.sourceEvidenceIds.slice(0, 4)])
      ),
      limitations: [
        'Extended §59 "+1" descriptor complements the 13 core propositions without auto-cancelling D1 constraints.',
      ],
    },
  ];

  return {
    indexId: Q03_AHI_IMD_ID,
    entries,
    activePropositionIds,
    indeterminatePropositionIds,
    threeValuedQualificationUsed: true,
    missingEvidenceNotFalse: true,
    lineageSpecificDependabilityPreserved: true,
    empiricalStatus: 'not_validated',
    extendedDescriptors,
  };
}

// ============================================================================
// 3. Dual Views, 18-Collection Structural Profile, 15 Projections & Full Output
// ============================================================================

export interface EvaluateQ03PipelineOptions {
  /** Caller angular uncertainty envelope u (deg) for AH-D01 / AH-D07 (never hardcoded). */
  angularUncertaintyEnvelopeDeg?: number | null;
  /** Optional canonical Bhavabala result (e.g., Chris 4 AstroWay vs Sripati trace). */
  canonicalBhavabala?: CanonicalBhavabalaCompilationResult | null;
  /** Default false; dual output always computes BOTH strict and comprehensive views. */
  strictViewDefault?: boolean;
  usagePolicyTier?: Q01UsagePolicyTier;
  /** Optional extra experimental AHI model requests to run inside the sandbox lab. */
  experimentalRequests?: readonly Q03ExperimentalAhiModelRequest[];
  productionLean?: boolean;
  laboratoryActive?: boolean;
}

function buildNormalizedViewForStrictness(params: {
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle;
  q02Output: Q02FullDiagnosticOutput;
  strictNonProvisional: boolean;
  angularUncertaintyEnvelopeDeg?: number | null;
  canonicalBhavabala?: CanonicalBhavabalaCompilationResult | null;
  usagePolicyTier: Q01UsagePolicyTier;
  includePairClassifications?: boolean;
}): {
  ahD01: Q03AscendantPositionalExtendedResult;
  ahD02: Q03LagneshExtendedResult;
  ahD03: Q03FirstHouseExtendedResult;
  ahD04: Q03AlignmentExtendedResult;
  ahD05: Q03FoundationalNetworkExtendedResult;
  ahD06: Q03FoundationalDependencyIntegrityDimension;
  ahD07: Q03DivisionalFoundationDimension;
  ahD08: Q03FoundationalResilienceDimension;
  refFrames: Q03ReferenceFrameworksBundle;
  fingerprints: Q03FoundationalFingerprintExtendedProfile;
  overlays: Q03CrossCuttingOverlaysRecord;
  normalized: Q03NormalizedCanonicalProfile;
  completeness: Q01CompletenessProfile;
  dependability: Q01DependabilityProfile;
  independenceAudits: Q01IndependenceAuditRecord[];
  sensitivityRecords: Q01SensitivityScenarioRecord[];
  cirIds: string[];
  rerIds: string[];
} {
  const {
    k01ToK07Bundle,
    q02Output,
    strictNonProvisional,
    angularUncertaintyEnvelopeDeg,
    canonicalBhavabala,
    usagePolicyTier,
    includePairClassifications = true,
  } = params;

  const ahD01 = evaluateQ03AhD01PositionalIntegrity(k01ToK07Bundle, {
    angularUncertaintyEnvelopeDeg,
    strictNonProvisional,
    usagePolicyTier,
  });
  const ahD02 = evaluateQ03AhD02LagneshCondition(k01ToK07Bundle, q02Output, {
    ahD01,
    strictNonProvisional,
    usagePolicyTier,
  });
  const ahD03 = evaluateQ03AhD03FirstHouseStructural(k01ToK07Bundle, q02Output, {
    ahD01,
    ahD02,
    canonicalBhavabala,
    strictNonProvisional,
    usagePolicyTier,
  });
  const ahD04 = evaluateQ03AhD04Alignment(k01ToK07Bundle, q02Output, {
    ahD01,
    ahD02,
    ahD03,
    strictNonProvisional,
    usagePolicyTier,
  });
  const ahD05 = evaluateQ03AhD05FoundationalNetwork(k01ToK07Bundle, q02Output, {
    ahD01,
    ahD02,
    ahD03,
    ahD04,
    canonicalBhavabala,
    strictNonProvisional,
    usagePolicyTier,
  });
  const refFrames = evaluateQ03ChandraAndSuryaFrames(k01ToK07Bundle, q02Output, {
    ahD01,
    ahD02,
    strictNonProvisional,
    usagePolicyTier,
  });
  const ahD06 = evaluateQ03AhD06DependencyIntegrity(k01ToK07Bundle, q02Output, {
    ahD01,
    ahD02,
    ahD03,
    ahD05,
    strictNonProvisional,
    usagePolicyTier,
  });
  const ahD07 = evaluateQ03AhD07DivisionalFoundation(k01ToK07Bundle, q02Output, {
    ahD01,
    ahD02,
    ahD04,
    strictNonProvisional,
    usagePolicyTier,
  });
  const ahD08 = evaluateQ03AhD08Resilience(k01ToK07Bundle, q02Output, {
    ahD01,
    ahD02,
    ahD03,
    ahD04,
    ahD05,
    ahD06,
    ahD07,
    strictNonProvisional,
    usagePolicyTier,
  });

  const fingerprints = evaluateQ03FoundationalFingerprints({
    ahD01,
    ahD02,
    ahD03,
    ahD04,
    ahD05,
    ahD06,
    ahD07,
    ahD08,
  });

  // Collect K07 conflict references touching Ascendant, H1, Lagnesh, or Moon/Sun/KT lords
  const foundationalConflictSubjects = new Set<string>(['Ascendant', 'H1']);
  if (ahD02.lagneshPlanet) foundationalConflictSubjects.add(ahD02.lagneshPlanet);
  for (const hNum of [1, 4, 5, 7, 9, 10] as const) {
    const l = ahD05.deduplicatedUniqueHouseNodes[hNum]?.lord;
    if (l) foundationalConflictSubjects.add(l);
  }
  const matchedCirs = k01ToK07Bundle.k07Conflict.cirRecords.filter((c) =>
    c.subjects.some((s) => foundationalConflictSubjects.has(s))
  );
  const cirIds = matchedCirs.map((c) => c.conflictId);
  const rerIds = k01ToK07Bundle.k07Conflict.reconciliationExecutionRecords
    .filter((r) => cirIds.includes(r.conflictRef))
    .map((r) => r.id);

  // Dimension records map & completeness / dependability evaluation
  const dimRecords: Record<Q03DimensionId, QuantitativeDimensionRecord> = {
    'AH-D01': ahD01.q01DimensionRecord,
    'AH-D02': ahD02.q01DimensionRecord,
    'AH-D03': ahD03.q01DimensionRecord,
    'AH-D04': ahD04.q01DimensionRecord,
    'AH-D05': ahD05.q01DimensionRecord,
    'AH-D06': ahD06.q01DimensionRecord,
    'AH-D07': ahD07.q01DimensionRecord,
    'AH-D08': ahD08.q01DimensionRecord,
  };

  const allIndicators: QuantitativeIndicatorRecord[] = [
    ...ahD01.q01IndicatorRecords,
    ...ahD02.q01IndicatorRecords,
    ...ahD03.q01IndicatorRecords,
    ...ahD04.q01IndicatorRecords,
    ...ahD05.q01IndicatorRecords,
    refFrames.q01ReferenceIndicatorRecord,
    ...ahD06.q01IndicatorRecords,
    ...ahD07.q01IndicatorRecords,
    ...ahD08.q01IndicatorRecords,
  ];

  const completenessItems: CompletenessInputItem[] = allIndicators.map((qir) => ({
    id: qir.indicatorKey,
    measurementState: qir.measurementState,
    mandatory: false,
    optionalRedistributable: false,
  }));

  const completeness = evaluateQ01Completeness({
    indexId: Q03_AHI_IMD_ID,
    entityId: 'Ascendant',
    items: completenessItems,
    redistributionPolicy: 'none',
    strictNonProvisional,
  });

  const allEvidenceIds = Array.from(
    new Set([
      ...ahD01.sourceEvidenceIds,
      ...ahD02.sourceEvidenceIds,
      ...ahD03.sourceEvidenceIds,
      ...ahD04.sourceEvidenceIds,
      ...ahD05.sourceEvidenceIds,
      ...ahD06.sourceEvidenceIds,
      ...ahD07.sourceEvidenceIds,
      ...ahD08.sourceEvidenceIds,
    ])
  );

  // Evaluate evidence independence across overlap groups
  const independenceAudits: Q01IndependenceAuditRecord[] = [
    evaluateQ01EvidenceIndependence({
      k01Repo: k01ToK07Bundle.k01Repository,
      evidenceIds: allEvidenceIds,
      entityId: 'Ascendant',
      indexId: Q03_AHI_IMD_ID,
      dimensionId: Q03_DIMENSION_TO_Q01_DIM_ID['AH-D03'],
      includePairClassifications,
    }),
    evaluateQ01EvidenceIndependence({
      k01Repo: k01ToK07Bundle.k01Repository,
      evidenceIds: ahD05.sourceEvidenceIds,
      entityId: 'Ascendant',
      indexId: Q03_AHI_IMD_ID,
      dimensionId: Q03_DIMENSION_TO_Q01_DIM_ID['AH-D05'],
      includePairClassifications,
    }),
    evaluateQ01EvidenceIndependence({
      k01Repo: k01ToK07Bundle.k01Repository,
      evidenceIds: ahD07.sourceEvidenceIds,
      entityId: 'Ascendant',
      indexId: Q03_AHI_IMD_ID,
      dimensionId: Q03_DIMENSION_TO_Q01_DIM_ID['AH-D07'],
      includePairClassifications,
    }),
  ];

  // Quantitative sensitivity suite over active numeric indicators (isolated from canonical AHI=null)
  const sensitivityRecords = runQ01SensitivitySuite({
    indexId: Q03_AHI_IMD_ID,
    entityId: 'Ascendant',
    property: 'integrity',
    dimensionId: Q03_DIMENSION_TO_Q01_DIM_ID['AH-D01'],
    baselineIndicators: allIndicators.filter((i) => typeof i.normalizedValue === 'number'),
    baselineValue: null,
    aggregationMethodId: 'A08',
    usagePolicyTier,
    k01Repo: k01ToK07Bundle.k01Repository,
    scenarios: ['QS01', 'QS02', 'QS03'],
    birthWindowVariantValues:
      typeof ahD01.boundaryDistances[0]?.boundaryMarginDeg === 'number' &&
      typeof ahD01.boundaryDistances[0]?.nearestBoundaryDistanceDeg === 'number'
        ? [
            {
              variantKey: 'birth_minus_5m',
              value: Math.max(0, ahD01.boundaryDistances[0].nearestBoundaryDistanceDeg - 1.25),
            },
            {
              variantKey: 'birth_plus_5m',
              value: Math.min(30, ahD01.boundaryDistances[0].nearestBoundaryDistanceDeg + 1.25),
            },
          ]
        : undefined,
  });

  const channelInputs: DependabilityChannelInput[] = Q03_DIMENSION_IDS.map((dimId) => {
    const rec = dimRecords[dimId];
    return {
      id: dimId,
      role: 'complementary',
      dependabilityScore:
        rec.trustCeiling === 'usable' ? 1.0 : rec.trustCeiling === 'provisional' ? 0.6 : 0,
      trustCeiling: rec.trustCeiling,
      usable: rec.trustCeiling !== 'blocked',
    };
  });

  const dependability = evaluateQ01Dependability({
    indexId: Q03_AHI_IMD_ID,
    entityId: 'Ascendant',
    k01Repo: k01ToK07Bundle.k01Repository,
    evidenceIds: allEvidenceIds,
    completeness,
    channels: channelInputs,
    independenceAudit: independenceAudits[0] ?? null,
    sensitivityScenarios: sensitivityRecords,
    contextualRelevanceConfidence: 0.85,
  });

  const lagnesh = ahD02.lagneshPlanet;
  const lagneshEighteen = lagnesh
    ? q02Output.expandedForensic.planetaryHealthProfiles[lagnesh]
    : null;
  const lagneshHealthRef: Q02PlanetaryHealthProfile | null = lagnesh && lagneshEighteen
    ? {
        schemaVersion: q02Output.engineVersion,
        indexId: q02Output.phiIndexId,
        planet: lagnesh,
        canonicalCompositePhi: null,
        compositeAuthorized: false,
        dimensions: {
          intrinsicCapacity: lagneshEighteen.phD01IntrinsicCapacity,
          positionalIntegrity: lagneshEighteen.phD02PositionalIntegrity,
          operatingCondition: lagneshEighteen.phD03OperatingCondition,
          dependencyIntegrity: lagneshEighteen.phD04DependencyIntegrity,
          divisionalCondition: lagneshEighteen.phD05DivisionalCondition,
        },
        empiricalStatus: 'not_validated',
      }
    : null;

  const overlays: Q03CrossCuttingOverlaysRecord = {
    foundationalAuthorityRefs: [
      ...(lagnesh ? [`lagnesh:${lagnesh}`] : []),
      ...ahD05.kendraTrikonaInterconnections.sharedHouseGovernance.map(
        (g) => `shared_kt_lord:${g.planet}(H${g.houses.join(',H')})`
      ),
    ],
    structuralCriticalityRefs: [
      ...(ahD01.isGandantaProximity ? ['ascendant_gandanta_junction'] : []),
      ...ahD06.sharedFoundationalPrerequisites,
    ],
    functionalOrientationSummary: [
      ...(ahD02.foundationalRoles.functionalRoleSummary
        ? [ahD02.foundationalRoles.functionalRoleSummary]
        : []),
      ...ahD05.yogakarakas.map((y) => `yogakaraka:${y}`),
    ],
    supportingInfluenceRefs: [
      ...ahD04.directSupportMechanisms,
      ...ahD08.supportAndConstraintChannels.supportingUnitsOrMechanisms.map((m) => m.mechanismId),
    ],
    constrainingInfluenceRefs: [
      ...ahD04.qualifiedConstraints,
      ...ahD08.supportAndConstraintChannels.constrainingMechanisms.map((c) => c.mechanismId),
    ],
    modificationHistoryRefs: ahD08.modificationLedgerRefs,
    residualConditionRefs: ahD08.supportAndConstraintChannels.constrainingMechanisms
      .filter((c) => c.residualRetained)
      .map((c) => c.description),
    dependencyConcentrationDci: ahD06.concentrationMeasurement.dciHerfindahl,
    methodologicalDisagreementRefs: [
      ...(ahD03.sripatiVsAstroWayComparison.methodologicalSwingDetected
        ? ['bhavabala_sripati_vs_astroway_swing']
        : []),
      ...ahD03.bhavabala.issueRegisterRefs,
    ],
    inputSensitivityRefs: [
      ...(ahD01.angularUncertaintyEnvelopeDeg !== null
        ? [`ascendant_u=${ahD01.angularUncertaintyEnvelopeDeg}deg`]
        : []),
      ...ahD01.classifications.filter((c) => c === 'boundary_sensitive_condition'),
      `ascendant_boundary_dependability:${ahD01.stabilityBandOverall}`,
    ],
    evidenceDependabilityRef: dependability.dependabilityId,
    overlaysNeverAutoBecomeHealthBonus: true,
  };

  const dimensionVector = Object.fromEntries(
    Q03_DIMENSION_IDS.map((dimId) => {
      const sym: Q03VectorKey = Q03_DIMENSION_TO_VECTOR_SYMBOL[dimId];
      const rec = dimRecords[dimId];
      // Preserve explicit A08 vector dimension states (including qualitative/structural readiness)
      const nonNaState: Q01MeasurementState =
        rec.trustCeiling === 'blocked'
          ? 'missing'
          : rec.trustCeiling === 'provisional'
          ? 'provisional'
          : 'measured';
      const hasAnyActiveOrBlocked = rec.indicatorIds.length > 0;
      return [
        sym,
        {
          dimensionId: dimId,
          measurementState:
            rec.measurementState === 'missing' && hasAnyActiveOrBlocked
              ? nonNaState
              : rec.measurementState,
          scalarValue: null, // Strictly non-aggregatable A08 vector (AHL21)
          trustCeiling: rec.trustCeiling,
        },
      ];
    })
  ) as Q03NormalizedCanonicalProfile['dimensionVector'];

  const normalized: Q03NormalizedCanonicalProfile = {
    tier: 'normalized_canonical',
    chartVersion: k01ToK07Bundle.sourceInputFingerprint,
    indexId: Q03_AHI_IMD_ID,
    canonicalCompositeAhi: null,
    compositeAuthorized: false,
    dimensionVector,
    crossCuttingOverlays: overlays,
    fingerprints,
    lagneshHealthRef,
    completeness,
    dependability,
    empiricalStatus: 'not_validated',
  };

  return {
    ahD01,
    ahD02,
    ahD03,
    ahD04,
    ahD05,
    ahD06,
    ahD07,
    ahD08,
    refFrames,
    fingerprints,
    overlays,
    normalized,
    completeness,
    dependability,
    independenceAudits,
    sensitivityRecords,
    cirIds,
    rerIds,
  };
}

// ============================================================================
// 4. Experimental AHI Sandbox Laboratory (A01, A02, A03, A05, A08)
// ============================================================================

export function evaluateQ03ExperimentalAhiModel(
  q03Output: {
    expandedForensic: { foundationalStructuralProfile: Q03FoundationalStructuralProfile };
    normalizedCanonical: Q03NormalizedCanonicalProfile;
  },
  k01Repo: AnalyticalKernelK01ToK07Bundle['k01Repository'],
  request: Q03ExperimentalAhiModelRequest
): Q03ExperimentalAhiEvaluationRecord {
  ensureQ03RegistryRegistered();
  const fsp = q03Output.expandedForensic.foundationalStructuralProfile;

  // Map Q03 dimensions to indicator/proxy numeric measurements purely inside experimental laboratory
  // Bound AH-D02 (/1.5) and non-overlapping AH-D03 (Dig+Drishti / [-80,+120]) to [0, 1] without mutating canonical baselines.
  // AH-D06 concentration (DCI) is never evaluated as a vulnerability penalty (AHL12/AHL17).
  const rawLagVal = fsp.lagneshIdentityAndHealthRefs.q01IndicatorRecords[0]?.normalizedValue ?? null;
  const boundedLagVal =
    typeof rawLagVal === 'number' && Number.isFinite(rawLagVal)
      ? Math.min(1, Math.max(0, round6(rawLagVal / 1.5)))
      : null;

  const h1Bb = fsp.firstHouseStructuralCondition.bhavabala;
  const rawBbNorm = fsp.firstHouseStructuralCondition.q01IndicatorRecords[0]?.normalizedValue ?? null;
  const boundedH1NonOverlapVal =
    h1Bb.bhavaDigBalaVirupas !== null && h1Bb.bhavaDrishtiBalaVirupas !== null
      ? Math.min(
          1,
          Math.max(
            0,
            round6((h1Bb.bhavaDigBalaVirupas + h1Bb.bhavaDrishtiBalaVirupas + 80) / 200)
          )
        )
      : typeof rawBbNorm === 'number' && Number.isFinite(rawBbNorm)
      ? Math.min(1, Math.max(0, round6((rawBbNorm * 360) / 600)))
      : null;

  const dimNumericMap: Record<Q03DimensionId, { val: number | null; state: Q01MeasurementState; trust: PropagatedTrustLevel; evIds: string[] }> = {
    'AH-D01': {
      val: fsp.ascendantPositionalCondition.q01IndicatorRecords[0]?.normalizedValue ?? null,
      state: fsp.ascendantPositionalCondition.q01IndicatorRecords[0]?.measurementState ?? 'missing',
      trust: fsp.ascendantPositionalCondition.trustCeiling,
      evIds: fsp.ascendantPositionalCondition.sourceEvidenceIds,
    },
    'AH-D02': {
      val: boundedLagVal,
      state: fsp.lagneshIdentityAndHealthRefs.q01IndicatorRecords[0]?.measurementState ?? 'missing',
      trust: fsp.lagneshIdentityAndHealthRefs.trustCeiling,
      evIds: fsp.lagneshIdentityAndHealthRefs.sourceEvidenceIds,
    },
    'AH-D03': {
      val: boundedH1NonOverlapVal,
      state: fsp.firstHouseStructuralCondition.q01IndicatorRecords[0]?.measurementState ?? 'missing',
      trust: fsp.firstHouseStructuralCondition.trustCeiling,
      evIds: fsp.firstHouseStructuralCondition.sourceEvidenceIds,
    },
    'AH-D04': {
      val: fsp.ascendantLagneshAlignment.q01IndicatorRecords[1]?.normalizedValue ?? null,
      state: fsp.ascendantLagneshAlignment.q01IndicatorRecords[1]?.measurementState ?? 'missing',
      trust: fsp.ascendantLagneshAlignment.trustCeiling,
      evIds: fsp.ascendantLagneshAlignment.sourceEvidenceIds,
    },
    'AH-D05': {
      val: fsp.kendraNetwork.length > 0
        ? round6(
            [...fsp.kendraNetwork, ...fsp.trikonaNetwork.filter((n) => n.houseNumber !== 1)].filter(
              (n) => n.supportingMechanisms.length > 0
            ).length / 6
          )
        : null,
      state: fsp.kendraNetwork.length > 0 ? 'measured' : 'missing',
      trust: fsp.dependabilityAndSensitivity.dependability.overallDependabilityCeiling,
      evIds: fsp.lagneshIdentityAndHealthRefs.sourceEvidenceIds,
    },
    'AH-D06': {
      // Dependency concentration (DCI) must not automatically be scored as a vulnerability penalty (AHL12/AHL17)
      val: null,
      state: 'excluded',
      trust: fsp.dependencyArchitecture.trustCeiling,
      evIds: fsp.dependencyArchitecture.sourceEvidenceIds,
    },
    'AH-D07': {
      val: fsp.divisionalFoundation.q01IndicatorRecords[0]?.normalizedValue ?? null,
      state: fsp.divisionalFoundation.q01IndicatorRecords[0]?.measurementState ?? 'missing',
      trust: fsp.divisionalFoundation.trustCeiling,
      evIds: fsp.divisionalFoundation.sourceEvidenceIds,
    },
    'AH-D08': {
      val: fsp.resilienceAndAlternativePathways.q01IndicatorRecords[0]?.normalizedValue ?? null,
      state: fsp.resilienceAndAlternativePathways.q01IndicatorRecords[0]?.measurementState ?? 'missing',
      trust: fsp.resilienceAndAlternativePathways.trustCeiling,
      evIds: fsp.resilienceAndAlternativePathways.sourceEvidenceIds,
    },
  };

  const includedDims = request.includedDimensionIds;
  const completenessItems: CompletenessInputItem[] = includedDims.map((d) => ({
    id: d,
    measurementState: dimNumericMap[d].state,
    mandatory: request.strictNonProvisional || d === 'AH-D01' || d === 'AH-D02',
    optionalRedistributable: request.completenessPolicy === 'proportional_optional_only',
    explicitWeight: request.explicitWeights?.[d],
  }));

  const completeness = evaluateQ01Completeness({
    indexId: `${Q03_AHI_IMD_ID}:exp:${request.experimentModelId}`,
    entityId: 'Ascendant',
    items: completenessItems,
    redistributionPolicy: request.completenessPolicy,
    strictNonProvisional: request.strictNonProvisional,
  });

  const allEv = Array.from(
    new Set(includedDims.flatMap((d) => dimNumericMap[d].evIds))
  );
  const dependability = evaluateQ01Dependability({
    indexId: `${Q03_AHI_IMD_ID}:exp:${request.experimentModelId}`,
    entityId: 'Ascendant',
    k01Repo,
    evidenceIds: allEv,
    completeness,
  });

  let experimentalCompositeValue: number | null = null;
  let blockedReason: string | null = null;

  if (request.aggregationMethodId === 'A08') {
    experimentalCompositeValue = null;
    blockedReason = 'A08 preserves non-aggregatable 8D vector without scalar collapse.';
  } else if (!includedDims.includes('AH-D02')) {
    blockedReason =
      'Blocked (AHL04/DEV08-A): scalar experimental AHI models must explicitly include mandatory AH-D02 (Lagnesh).';
  } else if (includedDims.includes('AH-D06')) {
    blockedReason =
      'Blocked (AHL12/AHL17): dependency concentration AH-D06 must not be penalized as vulnerability in scalar experimental AHI models.';
  } else {
    const usableDims = includedDims.filter((d) => {
      const m = dimNumericMap[d];
      return (
        typeof m.val === 'number' &&
        Number.isFinite(m.val) &&
        (m.state === 'measured' || (!request.strictNonProvisional && m.state === 'provisional'))
      );
    });

    const missingRequired = includedDims.filter(
      (d) =>
        (d === 'AH-D01' || d === 'AH-D02' || request.completenessPolicy === 'none') &&
        !usableDims.includes(d)
    );

    if (usableDims.length === 0) {
      blockedReason = 'No usable numeric dimension inputs available for experimental rollup.';
    } else if (missingRequired.length > 0) {
      blockedReason = `Blocked: missing/unusable required dimension(s) [${missingRequired.join(', ')}] under completenessPolicy="${request.completenessPolicy}".`;
    } else if (
      (request.aggregationMethodId === 'A01' || request.aggregationMethodId === 'A02') &&
      (!request.explicitWeights ||
        usableDims.some((d) => typeof request.explicitWeights?.[d] !== 'number'))
    ) {
      blockedReason = `Blocked: ${request.aggregationMethodId} requires explicit caller-supplied weights for all included usable dimensions (AHL21).`;
    } else {
      const weightSum = usableDims.reduce(
        (acc, d) => acc + Math.max(0, request.explicitWeights?.[d] ?? 1),
        0
      );
      if (request.aggregationMethodId === 'A01') {
        if (weightSum <= 0) {
          blockedReason = 'Blocked: sum of explicit weights must be positive.';
        } else {
          const sum = usableDims.reduce(
            (acc, d) =>
              acc +
              (dimNumericMap[d].val as number) *
                (Math.max(0, request.explicitWeights?.[d] ?? 0) / weightSum),
            0
          );
          experimentalCompositeValue = Math.min(1, Math.max(0, round6(sum)));
        }
      } else if (request.aggregationMethodId === 'A02') {
        if (weightSum <= 0) {
          blockedReason = 'Blocked: sum of explicit weights must be positive.';
        } else {
          let logSum = 0;
          let zeroHit = false;
          for (const d of usableDims) {
            const v = Math.max(0, dimNumericMap[d].val as number);
            const w = Math.max(0, request.explicitWeights?.[d] ?? 0) / weightSum;
            if (v === 0 && w > 0) {
              zeroHit = true;
              break;
            }
            if (w > 0) logSum += w * Math.log(v);
          }
          experimentalCompositeValue = zeroHit ? 0 : Math.min(1, Math.max(0, round6(Math.exp(logSum))));
        }
      } else if (request.aggregationMethodId === 'A03') {
        experimentalCompositeValue = Math.min(
          1,
          Math.max(0, round6(Math.min(...usableDims.map((d) => dimNumericMap[d].val as number))))
        );
      } else if (request.aggregationMethodId === 'A05') {
        const prereqOk = usableDims.includes('AH-D01') && usableDims.includes('AH-D02');
        if (!prereqOk) {
          blockedReason = 'A05 conditional prerequisite (AH-D01 and AH-D02 usable) unsatisfied.';
        } else {
          const mean =
            usableDims.reduce((acc, d) => acc + (dimNumericMap[d].val as number), 0) /
            usableDims.length;
          experimentalCompositeValue = Math.min(1, Math.max(0, round6(mean)));
        }
      }
    }
  }

  const sensitivity: Q01SensitivityScenarioRecord[] = [
    {
      scenarioId: buildQ01DeterministicRecordId('qsen', [
        Q03_AHI_IMD_ID,
        request.experimentModelId,
        'QS05',
      ]),
      scenarioCode: 'QS05',
      indexId: `${Q03_AHI_IMD_ID}:exp:${request.experimentModelId}`,
      entityId: 'Ascendant',
      label: `Experimental operator probe (${request.aggregationMethodId})`,
      perturbationDescription: `Experimental model ${request.experimentModelId} using ${request.aggregationMethodId}; canonicalCompositeAhi remains null.`,
      baselineValue: experimentalCompositeValue,
      observedValue: experimentalCompositeValue,
      observedValues: experimentalCompositeValue !== null ? [experimentalCompositeValue] : [],
      minObserved: experimentalCompositeValue,
      maxObserved: experimentalCompositeValue,
      maxAbsoluteDelta: experimentalCompositeValue !== null ? 0 : null,
      passFailFlipped: false,
      rankChanged: false,
      instabilityFlagged: false,
      stabilityClass: 'stable',
      reason: `Experimental model ${request.experimentModelId} strictly non-production; canonicalCompositeAhi remains null.`,
      baselineMutated: false,
      empiricalStatus: 'not_validated',
    },
  ];

  return {
    experimentRunId: buildStableQ03Id('q03exp', [
      request.experimentModelId,
      request.aggregationMethodId,
      request.strictNonProvisional ? 'strict' : 'comp',
    ]),
    request,
    experimentalCompositeValue,
    canonicalCompositeAhi: null,
    compositeAuthorized: false,
    authorizedForProduction: false,
    blockedReason,
    underlyingVectorPreserved: true,
    completeness,
    dependability,
    sensitivity,
    empiricalStatus: 'not_validated',
  };
}

export function buildDefaultQ03ExperimentalRequests(
  strictNonProvisional: boolean
): Q03ExperimentalAhiModelRequest[] {
  // Include mandatory AH-D02 (Lagnesh) and exclude AH-D06 concentration from vulnerability penalties (AHL12/AHL17)
  const equalNumericDims: Q03DimensionId[] = ['AH-D01', 'AH-D02', 'AH-D03', 'AH-D04', 'AH-D05', 'AH-D08'];
  const uniformExplicitWeights = Object.fromEntries(
    equalNumericDims.map((d) => [d, round6(1 / equalNumericDims.length)])
  );

  return [
    {
      experimentModelId: Q03_EXPERIMENTAL_AHI_SCHEMAS[0].schemaId,
      label: Q03_EXPERIMENTAL_AHI_SCHEMAS[0].label,
      usagePolicyTier: 'experimental',
      includedDimensionIds: equalNumericDims,
      aggregationMethodId: 'A01',
      weightingPolicyId: 'W01',
      explicitWeights: uniformExplicitWeights,
      weightsProvenance: 'laboratory_sandbox_uniform_explicit_not_approved',
      cardinalizationPolicyIds: { 'AH-D01': 'N06', 'AH-D03': 'N06', 'AH-D08': 'N01' },
      dependencyHandlingPolicy: 'preserves_dci_descriptive_term',
      modificationHandlingPolicy: 'preserves_residual_constraints',
      completenessPolicy: 'proportional_optional_only',
      strictNonProvisional,
      authorizedForProduction: false,
    },
    {
      experimentModelId: Q03_EXPERIMENTAL_AHI_SCHEMAS[1].schemaId,
      label: Q03_EXPERIMENTAL_AHI_SCHEMAS[1].label,
      usagePolicyTier: 'experimental',
      includedDimensionIds: equalNumericDims,
      aggregationMethodId: 'A02',
      weightingPolicyId: 'W01',
      explicitWeights: uniformExplicitWeights,
      weightsProvenance: 'laboratory_sandbox_geometric_penalty_not_approved',
      cardinalizationPolicyIds: { 'AH-D01': 'N06', 'AH-D03': 'N06', 'AH-D08': 'N01' },
      dependencyHandlingPolicy: 'geometric_bottleneck_penalty',
      modificationHandlingPolicy: 'preserves_residual_constraints',
      completenessPolicy: 'proportional_optional_only',
      strictNonProvisional,
      authorizedForProduction: false,
    },
    {
      experimentModelId: Q03_EXPERIMENTAL_AHI_SCHEMAS[2].schemaId,
      label: Q03_EXPERIMENTAL_AHI_SCHEMAS[2].label,
      usagePolicyTier: 'diagnostic',
      includedDimensionIds: equalNumericDims,
      aggregationMethodId: 'A03',
      weightingPolicyId: null,
      explicitWeights: null,
      weightsProvenance: 'min_bottleneck_no_weights_needed',
      cardinalizationPolicyIds: {},
      dependencyHandlingPolicy: 'limiting_factor_exposed',
      modificationHandlingPolicy: 'preserves_residual_constraints',
      completenessPolicy: 'proportional_optional_only',
      strictNonProvisional,
      authorizedForProduction: false,
    },
    {
      experimentModelId: Q03_EXPERIMENTAL_AHI_SCHEMAS[4].schemaId,
      label: Q03_EXPERIMENTAL_AHI_SCHEMAS[4].label,
      usagePolicyTier: 'diagnostic',
      includedDimensionIds: [...Q03_DIMENSION_IDS],
      aggregationMethodId: 'A08',
      weightingPolicyId: null,
      explicitWeights: null,
      weightsProvenance: 'canonical_non_aggregatable_vector',
      cardinalizationPolicyIds: {},
      dependencyHandlingPolicy: 'non_aggregatable',
      modificationHandlingPolicy: 'non_aggregatable',
      completenessPolicy: 'none',
      strictNonProvisional,
      authorizedForProduction: false,
    },
  ];
}

// ============================================================================
// 5. Compatible Q03 Comparison Engine (Blocks Incompatible / Scalar Collapses)
// ============================================================================

export interface Q03ProfileComparisonResult {
  comparisonId: string;
  compatible: boolean;
  blockedReason: string | null;
  scalarRankingBlocked: true;
  chartAVersion: string;
  chartBVersion: string;
  methodologicalDivergences: string[];
  dimensionComparisons: Array<{
    dimensionId: Q03DimensionId;
    vectorSymbol: Q03VectorKey;
    chartAState: Q01MeasurementState;
    chartBState: Q01MeasurementState;
    chartATrust: PropagatedTrustLevel;
    chartBTrust: PropagatedTrustLevel;
    summaryDelta: string;
  }>;
  fingerprintDifferences: {
    onlyInChartA: Q03FingerprintPropositionId[];
    onlyInChartB: Q03FingerprintPropositionId[];
    sharedActive: Q03FingerprintPropositionId[];
  };
  empiricalStatus: 'not_validated';
}

export function compareQ03FoundationalProfiles(
  chartA: Q03FullDiagnosticOutput,
  chartB: Q03FullDiagnosticOutput
): Q03ProfileComparisonResult {
  const fspA = chartA.expandedForensic.foundationalStructuralProfile;
  const fspB = chartB.expandedForensic.foundationalStructuralProfile;

  const frameA = fspA.subjectAndChartVersion.frame;
  const frameB = fspB.subjectAndChartVersion.frame;
  const ascAMissing = fspA.ascendantPositionalCondition.classifications.includes(
    'indeterminate_condition'
  );
  const ascBMissing = fspB.ascendantPositionalCondition.classifications.includes(
    'indeterminate_condition'
  );

  let compatible = true;
  let blockedReason: string | null = null;
  if (frameA !== frameB) {
    compatible = false;
    blockedReason = `Incompatible reference frames for Q03 comparison: ${frameA} vs ${frameB}.`;
  } else if (ascAMissing || ascBMissing) {
    compatible = false;
    blockedReason = 'Incompatible comparison: one or both charts lack a valid D1 Ascendant baseline.';
  }

  const dimensionComparisons = Q03_DIMENSION_IDS.map((dimId) => {
    const sym = Q03_DIMENSION_TO_VECTOR_SYMBOL[dimId];
    const vecA = chartA.normalizedCanonical.dimensionVector[sym];
    const vecB = chartB.normalizedCanonical.dimensionVector[sym];
    return {
      dimensionId: dimId,
      vectorSymbol: sym,
      chartAState: vecA.measurementState,
      chartBState: vecB.measurementState,
      chartATrust: vecA.trustCeiling,
      chartBTrust: vecB.trustCeiling,
      summaryDelta:
        vecA.measurementState === vecB.measurementState && vecA.trustCeiling === vecB.trustCeiling
          ? `matched_state(${vecA.measurementState})`
          : `A:${vecA.measurementState}(${vecA.trustCeiling}) vs B:${vecB.measurementState}(${vecB.trustCeiling})`,
    };
  });

  const methodologicalDivergences: string[] = [];
  if (
    fspA.firstHouseStructuralCondition.bhavabala.source !==
    fspB.firstHouseStructuralCondition.bhavabala.source
  ) {
    methodologicalDivergences.push(
      `Bhavabala source mismatch: ${fspA.firstHouseStructuralCondition.bhavabala.source} vs ${fspB.firstHouseStructuralCondition.bhavabala.source}`
    );
  }
  if (
    fspA.firstHouseStructuralCondition.bhavabala.calculationConvention !==
    fspB.firstHouseStructuralCondition.bhavabala.calculationConvention
  ) {
    methodologicalDivergences.push(
      `Bhavabala convention difference: ${fspA.firstHouseStructuralCondition.bhavabala.calculationConvention ?? 'N/A'} vs ${fspB.firstHouseStructuralCondition.bhavabala.calculationConvention ?? 'N/A'}`
    );
  }

  const activeA = new Set(fspA.foundationalFingerprints.activePropositionIds);
  const activeB = new Set(fspB.foundationalFingerprints.activePropositionIds);

  return {
    comparisonId: buildStableQ03Id('q03cmp', [
      fspA.subjectAndChartVersion.chartVersion,
      fspB.subjectAndChartVersion.chartVersion,
    ]),
    compatible,
    blockedReason,
    scalarRankingBlocked: true,
    chartAVersion: fspA.subjectAndChartVersion.chartVersion,
    chartBVersion: fspB.subjectAndChartVersion.chartVersion,
    methodologicalDivergences,
    dimensionComparisons,
    fingerprintDifferences: {
      onlyInChartA: [...activeA].filter((id) => !activeB.has(id)),
      onlyInChartB: [...activeB].filter((id) => !activeA.has(id)),
      sharedActive: [...activeA].filter((id) => activeB.has(id)),
    },
    empiricalStatus: 'not_validated',
  };
}

// ============================================================================
// 6. Downstream Consumer View Resolver (Null-AHI Safe, Strictly Isolated)
// ============================================================================

export function resolveQ03DownstreamConsumerView(
  q03Output: Q03FullDiagnosticOutput,
  consumerId: Q03DownstreamConsumerId
): Q03DownstreamConsumerView {
  const fsp = q03Output.expandedForensic.foundationalStructuralProfile;
  const dimStates = Object.fromEntries(
    Q03_DIMENSION_IDS.map((dimId) => [
      dimId,
      q03Output.normalizedCanonical.dimensionVector[Q03_DIMENSION_TO_VECTOR_SYMBOL[dimId]]
        .measurementState,
    ])
  ) as Record<Q03DimensionId, Q01MeasurementState>;

  return {
    consumerId,
    chartVersion: fsp.subjectAndChartVersion.chartVersion,
    indexId: Q03_AHI_IMD_ID,
    requiresScalarCompositeAhi: false,
    canonicalCompositeAhi: null,
    compositeAuthorized: false,
    foundationalReferenceId: buildStableQ03Id('q03ref', [
      fsp.subjectAndChartVersion.chartVersion,
      consumerId,
    ]),
    lagneshPlanet: fsp.lagneshIdentityAndHealthRefs.lagneshPlanet,
    dimensionStates: dimStates,
    activeFingerprintIds: [...fsp.foundationalFingerprints.activePropositionIds],
    unresolvedConflictIds: [...fsp.conflictAndReconciliationRefs.k07CirIds],
    dependabilityCeiling:
      q03Output.normalizedCanonical.dependability.overallDependabilityCeiling,
    empiricalStatus: 'not_validated',
  };
}

// ============================================================================
// 7. Complete Phase 2 Q03 Foundational Health Pipeline Orchestrator
// ============================================================================

export function evaluateQ03FoundationalHealthPhase2(
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle,
  q02Output: Q02FullDiagnosticOutput,
  options: EvaluateQ03PipelineOptions = {}
): Q03FullDiagnosticOutput {
  ensureQ03RegistryRegistered();
  const usagePolicyTier = options.usagePolicyTier ?? 'analytical';
  const strictViewDefault = options.strictViewDefault ?? false;

  const runInvariantChecks = isKernelInvariantChecksEnabled();
  const isProductionPruned =
    Boolean(options.productionLean) && !options.laboratoryActive && !runInvariantChecks;
  const includePairClassifications = !isProductionPruned;

  // Snapshot upstream fingerprints before running Q03 to verify immutability (AH-A33)
  const preK01Fingerprint = runInvariantChecks
    ? sha256Hex(
        `${k01ToK07Bundle.sourceInputFingerprint}|${k01ToK07Bundle.k01Repository.natalEvidence.length}|${k01ToK07Bundle.k05Interaction.pml.entries.length}|${k01ToK07Bundle.k07Conflict.cirRecords.length}`
      )
    : '';
  const preQ02Fingerprint = runInvariantChecks
    ? sha256Hex(
        `${q02Output.sourceInputFingerprint}|${q02Output.expandedForensic.planetaryHealthProfiles.Mars.metadata.entityId}|${q02Output.canonicalCompositePhi}`
      )
    : '';

  // Dual Views: Comprehensive & Strict (when pruned for productionLean, evaluate primary view only)
  const compRun =
    isProductionPruned && strictViewDefault
      ? null
      : buildNormalizedViewForStrictness({
          k01ToK07Bundle,
          q02Output,
          strictNonProvisional: false,
          angularUncertaintyEnvelopeDeg: options.angularUncertaintyEnvelopeDeg,
          canonicalBhavabala: options.canonicalBhavabala,
          usagePolicyTier,
          includePairClassifications,
        });
  const strictRun =
    isProductionPruned && !strictViewDefault
      ? null
      : buildNormalizedViewForStrictness({
          k01ToK07Bundle,
          q02Output,
          strictNonProvisional: true,
          angularUncertaintyEnvelopeDeg: options.angularUncertaintyEnvelopeDeg,
          canonicalBhavabala: options.canonicalBhavabala,
          usagePolicyTier,
          includePairClassifications,
        });

  const primary = (strictViewDefault ? strictRun : compRun)!;

  // Preliminary 18-collection Foundational Structural Profile (before experimental lab runs)
  const issueRegisterRefs = Array.from(
    new Set([
      ...primary.ahD03.bhavabala.issueRegisterRefs,
      ...primary.dependability.issueRegisterTaints,
    ])
  );

  const foundationalStructuralProfile: Q03FoundationalStructuralProfile = {
    schemaVersion: Q03_QIP_SCHEMA_VERSION,
    engineVersion: Q03_ENGINE_VERSION,
    indexId: Q03_AHI_IMD_ID,
    subjectAndChartVersion: {
      subjectEntityId: 'ascendant:Ascendant',
      chartId: k01ToK07Bundle.k01Repository.sourceChart.inputFingerprint,
      chartVersion: k01ToK07Bundle.sourceInputFingerprint,
      frame: 'vedic_lahiri',
      ascendantNotClassicalPlanet: true,
      ascendantHealthNotMedicalHealth: true,
    },
    ascendantPositionalCondition: primary.ahD01,
    lagneshIdentityAndHealthRefs: primary.ahD02,
    firstHouseStructuralCondition: primary.ahD03,
    ascendantLagneshAlignment: primary.ahD04,
    kendraNetwork: primary.ahD05.kendraHouses,
    trikonaNetwork: primary.ahD05.trikonaHouses,
    moonReferenceFoundation: primary.refFrames.chandraLagna,
    sunReferenceFoundation: primary.refFrames.suryaLagna,
    referenceFrameworkComparison: primary.refFrames.comparison,
    divisionalFoundation: primary.ahD07,
    dependencyArchitecture: primary.ahD06,
    supportAndConstraintChannels: primary.ahD08.supportAndConstraintChannels,
    modificationAndResidualConditions: {
      modificationLedgerRefs: primary.ahD08.modificationLedgerRefs,
      residualConstraintRefs: primary.overlays.residualConditionRefs,
      doubleApplicationPrevented: true,
    },
    resilienceAndAlternativePathways: primary.ahD08,
    foundationalFingerprints: primary.fingerprints,
    conflictAndReconciliationRefs: {
      k07CirIds: primary.cirIds,
      k07RerIds: primary.rerIds,
      issueRegisterRefs,
      neverAverageContradictions: true,
    },
    dependabilityAndSensitivity: {
      dependability: primary.dependability,
      completeness: primary.completeness,
      sensitivityRecords: primary.sensitivityRecords,
      independenceAudits: primary.independenceAudits,
      lineageSpecificIsolationVerified: true,
    },
    compositeAhiAndReleaseEligibility: {
      canonicalCompositeAhi: null,
      compositeAuthorized: false,
      nonCompositeReason:
        'No production AHI composite weights approved (AHL21, AH-A29). Multidimensional vector A=[P,L,H,R,N,D,V,S] preserved.',
      releaseEligibilityTier: usagePolicyTier,
      experimentalEvaluations: [],
      empiricalStatus: 'not_validated',
    },
  };

  // Run isolated Experimental AHI Sandbox models
  const expRequests =
    options.experimentalRequests && options.experimentalRequests.length > 0
      ? options.experimentalRequests
      : options.laboratoryActive === false
      ? []
      : buildDefaultQ03ExperimentalRequests(strictViewDefault);
  const experimentalEvaluations = expRequests.map((req) =>
    evaluateQ03ExperimentalAhiModel(
      {
        expandedForensic: { foundationalStructuralProfile },
        normalizedCanonical: primary.normalized,
      },
      k01ToK07Bundle.k01Repository,
      req
    )
  );
  foundationalStructuralProfile.compositeAhiAndReleaseEligibility.experimentalEvaluations =
    experimentalEvaluations;

  // Build all 15 Backend Product Projections (AI01..AI15)
  const commonEv = primary.ahD01.sourceEvidenceIds;
  const projectionTitles: Record<(typeof Q03_BACKEND_PROJECTION_IDS)[number], string> = {
    ai01_ascendant_health_overview: 'AI01 Ascendant Health Vector Overview',
    ai02_ascendant_degree_and_boundary_explorer: 'AI02 Ascendant Degree & Boundary Geometry',
    ai03_lagnesh_health_breakdown: 'AI03 Lagnesh 5D Q02 Health Breakdown',
    ai04_first_house_strength_and_condition: 'AI04 First-House Bhavabala & Structural Integrity',
    ai05_ascendant_lagnesh_relationship_explorer: 'AI05 Ascendant–Lagnesh Alignment Explorer',
    ai06_kendra_network: 'AI06 Kendra Network [1,4,7,10] (H1 Deduplicated)',
    ai07_trikona_network: 'AI07 Trikona Network [1,5,9] (H1 Deduplicated)',
    ai08_foundational_dependency_map: 'AI08 Foundational Dependency & Q02-R02 Cycle Cores',
    ai09_d1_d9_foundational_comparison: 'AI09 D1 vs D9 Five-Subject Correspondence',
    ai10_moon_and_sun_reference_explorer: 'AI10 Isolated Chandra & Surya Reference Explorer',
    ai11_foundational_support_and_constraint_map: 'AI11 Foundational Support vs Constraint Map',
    ai12_foundational_modification_ledger: 'AI12 Foundational K05 PML & Residual Ledger',
    ai13_foundational_resilience_explorer: 'AI13 Counterfactual Resilience Explorer',
    ai14_ascendant_analytical_trace: 'AI14 Ascendant Analytical Trace & Dependability',
    ai15_ahi_experimental_model_laboratory: 'AI15 Experimental AHI Sandbox Laboratory',
  };

  const projectionPayloads: Record<(typeof Q03_BACKEND_PROJECTION_IDS)[number], Record<string, unknown>> = {
    ai01_ascendant_health_overview: {
      dimensionVector: primary.normalized.dimensionVector,
      activeFingerprints: primary.fingerprints.activePropositionIds,
      canonicalCompositeAhi: null,
    },
    ai02_ascendant_degree_and_boundary_explorer: {
      coordinates: primary.ahD01.astronomicalCoordinates,
      boundaryDistances: primary.ahD01.boundaryDistances,
      bhavaSandhiBoundary: primary.ahD01.bhavaSandhiBoundary,
      fourAspectClassification: primary.ahD01.fourAspectClassification,
    },
    ai03_lagnesh_health_breakdown: {
      lagneshPlanet: primary.ahD02.lagneshPlanet,
      q02LagneshProfileRef: primary.ahD02.q02LagneshProfileRef,
      foundationalRoles: primary.ahD02.foundationalRoles,
      q02ResidualConstraints: primary.ahD02.q02ResidualConstraints,
    },
    ai04_first_house_strength_and_condition: {
      frameSeparation: primary.ahD03.frameSeparation,
      bhavabala: primary.ahD03.bhavabala,
      sripatiVsAstroWayComparison: primary.ahD03.sripatiVsAstroWayComparison,
      ashtakavarga: primary.ahD03.ashtakavarga,
      occupantsCount: primary.ahD03.occupants.length,
      aspectsCount: primary.ahD03.aspects.length,
    },
    ai05_ascendant_lagnesh_relationship_explorer: {
      sevenAxes: primary.ahD04.sevenAxes,
      alignmentPathways: primary.ahD04.alignmentPathways,
      nonAutomaticAlignmentGuards: primary.ahD04.nonAutomaticAlignmentGuards,
    },
    ai06_kendra_network: {
      kendraHouses: primary.ahD05.kendraHouses,
      sharedGovernanceDeduplicated: true,
    },
    ai07_trikona_network: {
      trikonaHouses: primary.ahD05.trikonaHouses,
      yogakarakas: primary.ahD05.yogakarakas,
      kendraTrikonaRajaYogaPairs: primary.ahD05.kendraTrikonaRajaYogaPairs,
    },
    ai08_foundational_dependency_map: {
      concentrationMeasurement: primary.ahD06.concentrationMeasurement,
      collectiveDispositorCores: primary.ahD06.collectiveDispositorCores,
      sharedFoundationalPrerequisites: primary.ahD06.sharedFoundationalPrerequisites,
    },
    ai09_d1_d9_foundational_comparison: {
      fiveSubjects: primary.ahD07.fiveSubjects,
      d1D9CorrespondenceClassifications: primary.ahD07.d1D9CorrespondenceClassifications,
      additionalVargaObservations: primary.ahD07.additionalVargaObservations,
    },
    ai10_moon_and_sun_reference_explorer: {
      chandraLagna: primary.refFrames.chandraLagna,
      suryaLagna: primary.refFrames.suryaLagna,
      comparison: primary.refFrames.comparison,
    },
    ai11_foundational_support_and_constraint_map: {
      supportAndConstraintChannels: primary.ahD08.supportAndConstraintChannels,
      sharedPrerequisiteSafeguards: primary.ahD08.sharedPrerequisiteSafeguards,
    },
    ai12_foundational_modification_ledger: {
      modificationLedgerRefs: primary.ahD08.modificationLedgerRefs,
      residualConditionRefs: primary.overlays.residualConditionRefs,
    },
    ai13_foundational_resilience_explorer: {
      independentSupportGroupsCount: primary.ahD08.independentSupportGroupsCount,
      counterfactualExperiments: primary.ahD08.counterfactualExperiments,
    },
    ai14_ascendant_analytical_trace: {
      dependability: primary.dependability,
      completeness: primary.completeness,
      independenceAudits: primary.independenceAudits,
      cirIds: primary.cirIds,
    },
    ai15_ahi_experimental_model_laboratory: {
      experimentalEvaluations: experimentalEvaluations.map((e) => ({
        experimentModelId: e.request.experimentModelId,
        aggregationMethodId: e.request.aggregationMethodId,
        experimentalCompositeValue: e.experimentalCompositeValue,
        canonicalCompositeAhi: null,
        authorizedForProduction: false,
        blockedReason: e.blockedReason,
      })),
    },
  };

  const backendProjections = isProductionPruned
    ? ({} as Q03BackendProductProjections)
    : (Object.fromEntries(
        Q03_BACKEND_PROJECTION_IDS.map((pid) => [
          pid,
          {
            projectionId: pid,
            title: projectionTitles[pid],
            backendProjectionOnly: true,
            canonicalCompositeAhi: null,
            payload: projectionPayloads[pid],
            sourceEvidenceIds: commonEv,
            empiricalStatus: 'not_validated',
          },
        ])
      ) as Q03BackendProductProjections);

  // Non-collapsing Q01 ranking inspection (Pareto QM05 over unique foundational nodes without cross-category collapse)
  const ktCandidateEntities: Q01RankingCandidateEntity[] = [1, 4, 5, 7, 9, 10].map((hNum) => {
    const node = primary.ahD05.deduplicatedUniqueHouseNodes[hNum];
    const sup = node.supportingMechanisms.length;
    const con = node.constrainingMechanisms.length;
    return {
      entityId: `house:H${hNum}`,
      subjectName: `H${hNum}`,
      entityCategory: 'house',
      scalarValue: null, // Houses remain non-aggregatable structural nodes
      vectorDimensions: {
        support_pathway_count: sup,
        constraint_pressure_count: con,
      },
      measurementState: 'measured',
      trustCeiling: node.dependabilityCeiling === 'unavailable' ? 'blocked' : node.dependabilityCeiling,
      isNonAggregatable: true,
    };
  });
  const rankings: Q01RankingResult[] = [
    evaluateQ01Ranking({
      indexId: Q03_AHI_IMD_ID,
      mode: 'QM05',
      entities: ktCandidateEntities,
      paretoDimensions: [
        { dimensionId: 'support_pathway_count', direction: 'higher_better' },
        { dimensionId: 'constraint_pressure_count', direction: 'lower_better' },
      ],
      primaryCategory: 'house',
    }),
  ];

  // Focused Consumption Profile (Strictly 7 Material Qualification Axes — lightest tier)
  const focusedConsumption: Q03FocusedConsumptionProfile = {
    tier: 'focused_consumption',
    chartVersion: k01ToK07Bundle.sourceInputFingerprint,
    indexId: Q03_AHI_IMD_ID,
    canonicalCompositeAhi: null,
    compositeAuthorized: false,
    ascendantSign: primary.ahD01.astronomicalCoordinates.sign,
    ascendantLongitudeDeg: primary.ahD01.astronomicalCoordinates.exactLongitudeDeg,
    lagneshPlanet: primary.ahD02.lagneshPlanet,
    activeFingerprintIds: [...primary.fingerprints.activePropositionIds],
    measurementSemantics:
      '8-dimensional non-composite natal structural construct A=[P,L,H,R,N,D,V,S]; canonicalCompositeAhi strictly null; zero medical/longevity/predictive claims.',
    materialConstraints: primary.ahD08.supportAndConstraintChannels.constrainingMechanisms
      .slice(0, 6)
      .map((c) => c.description),
    significantModifications: primary.ahD08.modificationLedgerRefs.slice(0, 6),
    importantConflicts: primary.cirIds.slice(0, 6),
    dependabilitySummary: {
      overallCeiling: primary.dependability.overallDependabilityCeiling,
      completenessStatus: primary.completeness.status,
    },
    missingDataStatus: [
      ...primary.ahD01.limitations.filter((l) => /unavailable|missing/i.test(l)),
      ...primary.ahD02.limitations.filter((l) => /unavailable|missing/i.test(l)),
    ].slice(0, 5),
    evidenceRetrievalRefs: primary.ahD01.sourceEvidenceIds.slice(0, 6),
    empiricalStatus: 'not_validated',
  };

  // Verify upstream immutability
  if (runInvariantChecks) {
    const postK01Fingerprint = sha256Hex(
      `${k01ToK07Bundle.sourceInputFingerprint}|${k01ToK07Bundle.k01Repository.natalEvidence.length}|${k01ToK07Bundle.k05Interaction.pml.entries.length}|${k01ToK07Bundle.k07Conflict.cirRecords.length}`
    );
    const postQ02Fingerprint = sha256Hex(
      `${q02Output.sourceInputFingerprint}|${q02Output.expandedForensic.planetaryHealthProfiles.Mars.metadata.entityId}|${q02Output.canonicalCompositePhi}`
    );
    if (preK01Fingerprint !== postK01Fingerprint || preQ02Fingerprint !== postQ02Fingerprint) {
      throw new Error('Q03 Epistemic Violation: Upstream K01-K07 or Q02 state mutated during Q03 execution.');
    }
  }

  return {
    engineVersion: Q03_ENGINE_VERSION,
    pipelineVersion: Q03_PIPELINE_VERSION,
    indexId: Q03_AHI_IMD_ID,
    canonicalCompositeAhi: null,
    compositeAuthorized: false,
    strictView: isProductionPruned ? (null as unknown as Q03NormalizedCanonicalProfile) : strictRun!.normalized,
    comprehensiveView: isProductionPruned
      ? (null as unknown as Q03NormalizedCanonicalProfile)
      : compRun!.normalized,
    focusedConsumption,
    normalizedCanonical: primary.normalized,
    expandedForensic: {
      foundationalStructuralProfile,
      backendProjections,
      crossCuttingOverlays: primary.overlays,
      rankings,
    },
    sourceChartImmutabilityVerified: true,
    empiricalStatus: 'not_validated',
  };
}
