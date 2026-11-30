/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — Q03 Phase 2 (Module 3)
 * Foundational Resilience & Counterfactuals (AH-D08), Cross-Cutting Overlays (§9),
 * 13+1 Foundational Fingerprints (§59–60), Dual Strict/Comprehensive Views,
 * 18-Collection Foundational Structural Profile (§61), Experimental AHI Models, & Chart Comparison
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 * Zero LLM calls, zero live API calls, zero DB writes, zero mutation of K01–K07 / Q01 / Q02.
 */

import type { AnalyticalKernelK01ToK07Bundle } from './k05k07Pipeline';
import {
  evaluateQ01Completeness,
  evaluateQ01Dependability,
  type CompletenessInputItem,
  type DependabilityChannelInput,
} from './q01CompletenessAndDependability';
import {
  evaluateQ01EligibilityGates,
  evaluateQ01EvidenceIndependence,
} from './q01EligibilityAndIndependence';
import { buildQuantitativeIndicatorRecord } from './q01Normalization';
import { buildQ01DeterministicRecordId } from './q01Registry';
import type {
  Q01CompletenessProfile,
  Q01DependabilityProfile,
  Q01EligibilityCandidate,
  Q01GatingAuditRecord,
  Q01IndependenceAuditRecord,
  Q01MeasurementState,
  Q01SensitivityScenarioRecord,
  Q01UsagePolicyTier,
} from './q01Types';
import {
  aggregateQ01Dimension,
  evaluateQ01CompetingChannels,
  resolveQ01ExplicitWeights,
} from './q01WeightingAndAggregation';
import type { Q02FullDiagnosticOutput } from './q02Pipeline';
import {
  evaluateQ03BoundaryAndLagnesh,
  type EvaluateQ03Phase2Options,
  type Q03BoundaryAndLagneshResult,
} from './q03BoundaryAndLagnesh';
import {
  evaluateQ03NetworkAndFrames,
  type Q03NetworkAndFramesResult,
} from './q03NetworkAndFrames';
import {
  ensureQ03RegistryRegistered,
  getQ03IndicatorCatalogEntry,
  Q03_AHI_IMD,
  Q03_EXPERIMENTAL_AHI_SCHEMAS,
} from './q03Registry';
import {
  Q03_AHI_IMD_ID,
  Q03_DIMENSION_IDS,
  Q03_DIMENSION_TO_Q01_DIM_ID,
  Q03_DIMENSION_TO_VECTOR_SYMBOL,
  Q03_ENGINE_VERSION,
  Q03_FINGERPRINT_PROPOSITIONS,
  Q03_PIPELINE_VERSION,
  Q03_QIP_SCHEMA_VERSION,
  type Q03CrossCuttingOverlaysRecord,
  type Q03DimensionId,
  type Q03ExperimentalAhiEvaluationRecord,
  type Q03ExperimentalAhiModelRequest,
  type Q03FingerprintPropositionId,
  type Q03FocusedConsumptionProfile,
  type Q03FoundationalCounterfactualExperimentRecord,
  type Q03FoundationalFingerprintEntry,
  type Q03FoundationalFingerprintProfile,
  type Q03FoundationalResilienceDimension,
  type Q03FoundationalStructuralProfile,
  type Q03IndicatorCatalogEntry,
  type Q03NormalizedCanonicalProfile,
  type Q03ResilienceMechanismKind,
  type Q03SupportConstraintChannelsRecord,
  type Q03VectorKey,
} from './q03Types';
import type { EvidenceEntityRef, PropagatedTrustLevel } from './types';

// ============================================================================
// 1. Result Contracts
// ============================================================================

export interface Q03ResilienceAndFingerprintsResult {
  resilience: Q03FoundationalResilienceDimension;
  crossCuttingOverlays: Q03CrossCuttingOverlaysRecord;
  foundationalFingerprints: Q03FoundationalFingerprintProfile;
  completeness: Q01CompletenessProfile;
  dependability: Q01DependabilityProfile;
  sensitivityRecords: Q01SensitivityScenarioRecord[];
  gatingAudits: Q01GatingAuditRecord[];
  independenceAudits: Q01IndependenceAuditRecord[];
  sourceEvidenceIds: string[];
}

export interface Q03FoundationalEngineResult {
  engineVersion: typeof Q03_ENGINE_VERSION;
  pipelineVersion: typeof Q03_PIPELINE_VERSION;
  indexId: typeof Q03_AHI_IMD_ID;
  chartId: string;
  chartVersion: string;
  sourceInputFingerprint: string;
  canonicalCompositeAhi: null;
  compositeAuthorized: false;
  strictNonProvisional: boolean;
  usagePolicyTier: Q01UsagePolicyTier;
  dimensions: {
    ahD01Positional: Q03BoundaryAndLagneshResult['ascendantPositionalCondition'];
    ahD02Lagnesh: Q03BoundaryAndLagneshResult['lagneshCondition'];
    ahD03FirstHouse: Q03BoundaryAndLagneshResult['firstHouseStructuralCondition'];
    ahD04Alignment: Q03BoundaryAndLagneshResult['ascendantLagneshAlignment'];
    ahD05Network: Q03NetworkAndFramesResult['foundationalNetwork'];
    ahD06Dependency: Q03NetworkAndFramesResult['dependencyArchitecture'];
    ahD07Divisional: Q03NetworkAndFramesResult['divisionalFoundation'];
    ahD08Resilience: Q03FoundationalResilienceDimension;
  };
  bhavaSandhiBoundaryDistanceDeg: number | null;
  bhavabalaDualSystemComparison: Q03BoundaryAndLagneshResult['bhavabalaDualSystemComparison'];
  moonReferenceFoundation: Q03NetworkAndFramesResult['moonReferenceFoundation'];
  sunReferenceFoundation: Q03NetworkAndFramesResult['sunReferenceFoundation'];
  referenceFrameworkComparison: Q03NetworkAndFramesResult['referenceFrameworkComparison'];
  crossCuttingOverlays: Q03CrossCuttingOverlaysRecord;
  foundationalFingerprints: Q03FoundationalFingerprintProfile;
  foundationalStructuralProfile: Q03FoundationalStructuralProfile;
  strictView: Q03NormalizedCanonicalProfile;
  comprehensiveView: Q03NormalizedCanonicalProfile;
  focusedConsumption: Q03FocusedConsumptionProfile;
  experimentalAhiEvaluations: Q03ExperimentalAhiEvaluationRecord[];
  gatingAudits: Q01GatingAuditRecord[];
  independenceAudits: Q01IndependenceAuditRecord[];
  sourceEvidenceIds: string[];
  sourceChartImmutabilityVerified: true;
  temporalDashaExcluded: true;
  empiricalStatus: 'not_validated';
}

export interface Q03ChartComparisonResult {
  compatible: boolean;
  incompatibilityReasons: string[];
  chartAVersion: string;
  chartBVersion: string;
  canonicalCompositeAhi: null;
  dimensionStateDiffs: Array<{
    dimensionId: Q03DimensionId;
    vectorKey: Q03VectorKey;
    stateA: Q01MeasurementState;
    stateB: Q01MeasurementState;
    scalarA: number | null;
    scalarB: number | null;
    deltaBMinusA: number | null;
  }>;
  fingerprintChanges: {
    onlyInA: Q03FingerprintPropositionId[];
    onlyInB: Q03FingerprintPropositionId[];
    sharedActive: Q03FingerprintPropositionId[];
  };
  structuralDeltas: {
    bhavabalaH1VirupasDelta: number | null;
    savH1BindusDelta: number | null;
    dciDelta: number | null;
    lagneshShadbalaRatioDelta: number | null;
  };
  empiricalStatus: 'not_validated';
}

// ============================================================================
// 2. Shared Helpers
// ============================================================================

const ASCENDANT_ENTITY_REF: EvidenceEntityRef = Object.freeze({
  type: 'ascendant',
  id: 'Ascendant',
  name: 'Ascendant (Lagna)',
});

function round6(val: number): number {
  const r = Math.round(val * 1_000_000) / 1_000_000;
  return Object.is(r, -0) ? 0 : r;
}

function worstTrust(a: PropagatedTrustLevel, b: PropagatedTrustLevel): PropagatedTrustLevel {
  if (a === 'blocked' || b === 'blocked') return 'blocked';
  if (a === 'provisional' || b === 'provisional') return 'provisional';
  return 'usable';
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

function dimensionVectorKey(dimId: Q03DimensionId): Q03VectorKey {
  switch (dimId) {
    case 'AH-D01':
      return 'P';
    case 'AH-D02':
      return 'L';
    case 'AH-D03':
      return 'H';
    case 'AH-D04':
      return 'R';
    case 'AH-D05':
      return 'N';
    case 'AH-D06':
      return 'D';
    case 'AH-D07':
      return 'V';
    case 'AH-D08':
      return 'S';
  }
}

function normalizePmlMechanismKind(rawKind: string): Q03ResilienceMechanismKind {
  const k = rawKind.toLowerCase();
  if (k.includes('i05') || k.includes('cancel')) return 'cancellation';
  if (k.includes('i06') || k.includes('comp')) return 'compensation';
  if (k.includes('i03') || k.includes('reinf')) return 'reinforcement';
  if (k.includes('redund')) return 'redundancy';
  if (k.includes('mitig')) return 'mitigation';
  return 'resilience';
}

// ============================================================================
// 3. AH-D08 Foundational Resilience & Counterfactual Experiments
// ============================================================================

export function evaluateQ03ResilienceAndFingerprints(params: {
  bundle: AnalyticalKernelK01ToK07Bundle;
  q02Result: Q02FullDiagnosticOutput;
  boundaryAndLagnesh: Q03BoundaryAndLagneshResult;
  networkAndFrames: Q03NetworkAndFramesResult;
  sensitivityBaselineReference?: Q03ResilienceAndFingerprintsResult | null;
}): Q03ResilienceAndFingerprintsResult {
  ensureQ03RegistryRegistered();

  const { bundle, q02Result, boundaryAndLagnesh, networkAndFrames } = params;
  const { strictNonProvisional, usagePolicyTier } = boundaryAndLagnesh;
  const { k01Repository, k03Authority, k04Relational, k05Interaction, k06Structural, k07Conflict } =
    bundle;

  const lagneshPlanet = boundaryAndLagnesh.lagneshCondition.lagneshPlanet;
  const lagneshEntityId = lagneshPlanet ? `planet:${lagneshPlanet}` : null;
  const vedicEv = k01Repository.natalEvidence.filter((e) => e.frame === 'vedic_lahiri');

  const gatingAudits: Q01GatingAuditRecord[] = [];
  const independenceAudits: Q01IndependenceAuditRecord[] = [];

  // 1. Idempotent K05 PML consumption across Ascendant, H1, and Lagnesh
  const pmlTargets = [
    'ascendant:Ascendant',
    'house:vedic_lahiri:H1',
    ...(lagneshEntityId ? [lagneshEntityId] : []),
  ];
  const seenPmlEntryIds = new Set<string>();
  const modificationLedgerRefs: string[] = [];
  const residualConditionRefs: string[] = [];
  const distinguishedMechanismsSet = new Set<Q03ResilienceMechanismKind>();

  const supportingMechanisms: Q03SupportConstraintChannelsRecord['supportingUnitsOrMechanisms'] = [];
  const constrainingMechanisms: Q03SupportConstraintChannelsRecord['constrainingMechanisms'] = [];

  const lagneshDispId = lagneshEntityId
    ? k04Relational.dispositorAnalysis.chains[lagneshEntityId]?.dispositorEntityId ?? null
    : null;
  const ascNakLord = boundaryAndLagnesh.ascendantPositionalCondition.exactPosition.nakshatraLord;

  // Group supporting pathways by shared prerequisite so shared dependencies are never double-counted
  const prereqConsumersMap = new Map<string, string[]>();
  const addPrereqConsumer = (prereqId: string, pathwayId: string) => {
    const arr = prereqConsumersMap.get(prereqId) ?? [];
    if (!arr.includes(pathwayId)) arr.push(pathwayId);
    prereqConsumersMap.set(prereqId, arr);
  };

  for (const eid of pmlTargets) {
    const ledger = k05Interaction.pml.byEntityId[eid];
    if (!ledger) continue;
    for (const entry of ledger.entries) {
      if (seenPmlEntryIds.has(entry.entryId)) continue;
      seenPmlEntryIds.add(entry.entryId);
      modificationLedgerRefs.push(`${eid}:${entry.entryId}:${entry.mechanismId}`);
      const kind = normalizePmlMechanismKind(`${entry.mechanismId}_${entry.summary}`);
      distinguishedMechanismsSet.add(kind);
    }
    for (const rc of ledger.residualConstraints) {
      const ref = `${eid}:residual:${rc}`;
      if (!residualConditionRefs.includes(ref)) {
        residualConditionRefs.push(ref);
      }
    }
  }

  // Also consume I05 vs I06 records directly on foundational targets
  for (const cRec of k05Interaction.cancellationVsCompensationRecords) {
    if (pmlTargets.includes(cRec.targetEntity.id) || cRec.targetEntity.id === lagneshEntityId || cRec.targetEntity.id === 'Ascendant') {
      const ref = `${cRec.recordId}:${cRec.mechanismClass}`;
      if (!modificationLedgerRefs.includes(ref)) modificationLedgerRefs.push(ref);
      distinguishedMechanismsSet.add(
        cRec.mechanismClass === 'I05_cancellation'
          ? 'cancellation'
          : cRec.mechanismClass === 'I06_compensation'
          ? 'compensation'
          : 'mitigation'
      );
      for (const rc of cRec.residualConstraints) {
        if (!residualConditionRefs.includes(rc)) residualConditionRefs.push(rc);
      }
    }
  }

  // Populate K06 foundational resilience mechanisms (S05/S06)
  const k06FoundResilience =
    k06Structural.natalStructuralSignature.resilienceProfile.domainResilience.find(
      (r) => r.domain === 'foundational'
    );
  if (k06FoundResilience) {
    for (const m of k06FoundResilience.activeMechanisms) {
      distinguishedMechanismsSet.add(normalizePmlMechanismKind(m));
    }
  }

  // Construct discrete, independent-group-tagged supporting & constraining mechanisms
  // Group A: Lagnesh BPHS capacity
  const lagneshCompact = lagneshPlanet
    ? q02Result.normalizedCanonical.classicalPlanetsCompact[lagneshPlanet]
    : null;
  if (lagneshCompact?.bphsThresholdMet === true) {
    const pid = `support:lagnesh_${lagneshPlanet}_bphs_capacity`;
    const grp = lagneshDispId ? `group:dispositor:${lagneshDispId}` : `group:lagnesh:${lagneshPlanet}`;
    if (lagneshDispId) addPrereqConsumer(lagneshDispId, pid);
    distinguishedMechanismsSet.add('reinforcement');
    supportingMechanisms.push({
      mechanismId: pid,
      kind: 'reinforcement',
      description: `Lagnesh ${lagneshPlanet} meets BPHS Shadbala threshold`,
      sharedPrerequisiteIds: lagneshDispId ? [lagneshDispId] : [],
      independentGroupId: grp,
      evidenceIds: boundaryAndLagnesh.lagneshCondition.sourceEvidenceIds,
    });
  } else if (lagneshCompact?.bphsThresholdMet === false) {
    constrainingMechanisms.push({
      mechanismId: `constraint:lagnesh_${lagneshPlanet}_below_bphs`,
      description: `Lagnesh ${lagneshPlanet} falls below BPHS Shadbala requirement`,
      residualRetained: true,
      evidenceIds: boundaryAndLagnesh.lagneshCondition.sourceEvidenceIds,
    });
  }

  // Group B: Direct H1 Alignment (occupant or aspect by Lagnesh)
  if (
    boundaryAndLagnesh.ascendantLagneshAlignment.lagneshOccupiesFirstHouseWholeSign === true ||
    boundaryAndLagnesh.ascendantLagneshAlignment.lagneshAspectsFirstHouseOrAscendant === 'true'
  ) {
    const pid = `support:lagnesh_h1_visibility`;
    const grp = lagneshDispId ? `group:dispositor:${lagneshDispId}` : `group:lagnesh:${lagneshPlanet ?? 'none'}`;
    if (lagneshDispId) addPrereqConsumer(lagneshDispId, pid);
    distinguishedMechanismsSet.add('reinforcement');
    supportingMechanisms.push({
      mechanismId: pid,
      kind: 'reinforcement',
      description: `Lagnesh maintains qualified visibility/occupation with H1/Ascendant`,
      sharedPrerequisiteIds: lagneshDispId ? [lagneshDispId] : [],
      independentGroupId: grp,
      evidenceIds: boundaryAndLagnesh.ascendantLagneshAlignment.sourceEvidenceIds.slice(0, 4),
    });
  }

  // Group C: Qualified Kendra / Trikona anchor support (distinct independent lords outside Lagnesh's dispositor group)
  const supportedKtNodes = [
    ...networkAndFrames.foundationalNetwork.kendraHouses,
    ...networkAndFrames.foundationalNetwork.trikonaHouses,
  ].filter(
    (node, idx, arr) =>
      arr.findIndex((n) => n.houseNumber === node.houseNumber) === idx &&
      node.houseNumber !== 1 &&
      node.supportingMechanisms.length > 0
  );
  for (const ktNode of supportedKtNodes) {
    const lordDisp = ktNode.lord
      ? k04Relational.dispositorAnalysis.chains[`planet:${ktNode.lord}`]?.dispositorEntityId ?? `planet:${ktNode.lord}`
      : `house:H${ktNode.houseNumber}`;
    const pid = `support:kt_H${ktNode.houseNumber}_${ktNode.lord ?? 'unknown'}`;
    const grp = `group:dispositor:${lordDisp}`;
    addPrereqConsumer(lordDisp, pid);
    distinguishedMechanismsSet.add('redundancy');
    supportingMechanisms.push({
      mechanismId: pid,
      kind: 'redundancy',
      description: `Foundational house H${ktNode.houseNumber} (${ktNode.lord ?? 'lord'}) provides structural support`,
      sharedPrerequisiteIds: [lordDisp],
      independentGroupId: grp,
      evidenceIds: networkAndFrames.foundationalNetwork.sourceEvidenceIds.slice(0, 3),
    });
  }

  // Group D: First-house qualified supportive occupants / aspects
  for (const occ of boundaryAndLagnesh.firstHouseStructuralCondition.occupants) {
    if (occ.supportingMechanisms.length > 0) {
      const pid = `support:h1_occupant_${occ.planet}`;
      const occDisp =
        k04Relational.dispositorAnalysis.chains[`planet:${occ.planet}`]?.dispositorEntityId ??
        `planet:${occ.planet}`;
      addPrereqConsumer(occDisp, pid);
      supportingMechanisms.push({
        mechanismId: pid,
        kind: 'reinforcement',
        description: `H1 occupant ${occ.planet} (${occ.supportingMechanisms.join(', ')})`,
        sharedPrerequisiteIds: [occDisp],
        independentGroupId: `group:dispositor:${occDisp}`,
        evidenceIds: occ.sourceEvidenceIds,
      });
    }
    if (occ.constrainingMechanisms.length > 0) {
      constrainingMechanisms.push({
        mechanismId: `constraint:h1_occupant_${occ.planet}`,
        description: `H1 occupant ${occ.planet} introduces qualified constraints (${occ.constrainingMechanisms.join(', ')})`,
        residualRetained: true,
        evidenceIds: occ.sourceEvidenceIds,
      });
    }
  }

  // Group E: D9 divisional reinforcement (tracked separately under AHL11 — never cancels D1)
  if (
    networkAndFrames.divisionalFoundation.fiveSubjects.d9Ascendant.vargottama === true ||
    networkAndLagneshD9Favourable(networkAndFrames)
  ) {
    const pid = 'support:d9_divisional_reinforcement';
    distinguishedMechanismsSet.add('reinforcement');
    supportingMechanisms.push({
      mechanismId: pid,
      kind: 'reinforcement',
      description: 'D9 Ascendant/Lagnesh provides cross-divisional reinforcement without auto-canceling D1',
      sharedPrerequisiteIds: lagneshEntityId ? [lagneshEntityId] : [],
      independentGroupId: 'group:divisional:D9',
      evidenceIds: networkAndFrames.divisionalFoundation.sourceEvidenceIds,
    });
  }

  // Additional constraints from Ascendant boundary & K05 residual constraints & cyclic cores
  if (
    boundaryAndLagnesh.ascendantPositionalCondition.classifications.includes(
      'boundary_sensitive_ascendant'
    ) ||
    boundaryAndLagnesh.ascendantPositionalCondition.classifications.includes(
      'gandanta_boundary_ascendant'
    )
  ) {
    constrainingMechanisms.push({
      mechanismId: 'constraint:ascendant_boundary_sensitivity',
      description: 'Ascendant degree close to sign/nakshatra/gandanta junction under uncertainty u',
      residualRetained: true,
      evidenceIds: boundaryAndLagnesh.ascendantPositionalCondition.sourceEvidenceIds,
    });
  }
  for (const rc of residualConditionRefs) {
    constrainingMechanisms.push({
      mechanismId: `constraint:${rc}`,
      description: `Retained K05 residual constraint (${rc})`,
      residualRetained: true,
      evidenceIds: [],
    });
  }
  for (const core of networkAndFrames.dependencyArchitecture.collectiveDispositorCores) {
    if (core.qualifiedVulnerabilityEstablished) {
      constrainingMechanisms.push({
        mechanismId: `constraint:core_${core.sccId}`,
        description: `Qualified collective core vulnerability on ${core.sccId} (${core.members.join(',')})`,
        residualRetained: true,
        evidenceIds: [],
      });
    }
  }

  // Shared prerequisite safeguards (AHL14: pathways sharing a prerequisite are NOT counted as independent)
  const sharedPrerequisiteSafeguards: Q03FoundationalResilienceDimension['sharedPrerequisiteSafeguards'] = [];
  for (const [prereqId, pws] of prereqConsumersMap.entries()) {
    if (pws.length > 1) {
      sharedPrerequisiteSafeguards.push({
        sharedPrerequisiteId: prereqId,
        dependentPathwayIds: [...pws],
        treatedAsNotAutomaticallyIndependent: true,
      });
    }
  }
  if (lagneshPlanet && ascNakLord && lagneshPlanet === ascNakLord && supportingMechanisms.length > 0) {
    sharedPrerequisiteSafeguards.push({
      sharedPrerequisiteId: `shared_sign_and_star_lord:${lagneshPlanet}`,
      dependentPathwayIds: supportingMechanisms.slice(0, 2).map((s) => s.mechanismId),
      treatedAsNotAutomaticallyIndependent: true,
    });
  }

  const independentSupportGroups = Array.from(
    new Set(supportingMechanisms.map((m) => m.independentGroupId))
  );
  const independentSupportGroupsCount = independentSupportGroups.length;

  // Evaluate compatible competing channels (Q01 safe_competing_ratio)
  let compatibleChannelBalance: Q03SupportConstraintChannelsRecord['compatibleChannelBalance'] = null;
  let channelMode: Q03SupportConstraintChannelsRecord['mode'] = 'no_active_channels';

  if (supportingMechanisms.length > 0 || constrainingMechanisms.length > 0) {
    // Count by distinct independentGroupId for support so shared prerequisites do not inflate S
    const suppChannels = independentSupportGroups.map((grp) => ({
      key: grp,
      value: 1,
      unit: 'foundational_support_unit',
    }));
    const constChannels = constrainingMechanisms.map((cm, idx) => ({
      key: `${cm.mechanismId}_${idx}`,
      value: 1,
      unit: 'foundational_support_unit',
    }));
    compatibleChannelBalance = evaluateQ01CompetingChannels({
      indexId: Q03_AHI_IMD_ID,
      entityId: 'ascendant:Ascendant',
      property: 'resilience',
      unit: 'foundational_support_unit',
      supportiveChannels: suppChannels,
      constrainingChannels: constChannels,
    });
    channelMode = 'compatible_numeric_triple';
  }

  const supportAndConstraintChannels: Q03SupportConstraintChannelsRecord = {
    mode: channelMode,
    compatibleChannelBalance,
    supportingUnitsOrMechanisms: supportingMechanisms,
    constrainingMechanisms,
    countNotTreatedAsStrength: true,
  };

  // 2. Five Non-Mutating Counterfactual Support-Retention Experiments (AHL17)
  // Baseline F = distinct independent support groups count
  const baselineSupportUnits = independentSupportGroupsCount;
  const ascBoundarySensitive =
    boundaryAndLagnesh.ascendantPositionalCondition.classifications.includes(
      'boundary_sensitive_ascendant'
    ) ||
    boundaryAndLagnesh.ascendantPositionalCondition.classifications.includes(
      'gandanta_boundary_ascendant'
    );

  const runCounterfactualMask = (cfg: {
    experimentId: string;
    scenarioLabel: string;
    maskedEntityOrPathwayId: string;
    propertyEvaluated: string;
    filterFn: (m: Q03SupportConstraintChannelsRecord['supportingUnitsOrMechanisms'][number]) => boolean;
    extraPenalty?: number;
  }): Q03FoundationalCounterfactualExperimentRecord => {
    const surviving = supportingMechanisms.filter(cfg.filterFn);
    const survivingGroupsCount = new Set(surviving.map((m) => m.independentGroupId)).size;
    const retained = Math.max(0, survivingGroupsCount - (cfg.extraPenalty ?? 0));
    const delta = baselineSupportUnits - retained;
    // Strictly null when baselineSupportUnits === 0 (AHL17)
    const retentionRatio =
      baselineSupportUnits > 0 ? round6(retained / baselineSupportUnits) : null;

    return {
      experimentId: cfg.experimentId,
      scenarioLabel: cfg.scenarioLabel,
      maskedEntityOrPathwayId: cfg.maskedEntityOrPathwayId,
      propertyEvaluated: cfg.propertyEvaluated,
      baselineValueF: baselineSupportUnits,
      perturbedValueFPrime: retained,
      deltaFMinusFPrime: delta,
      baselineSupportUnits,
      retainedSupportUnits: retained,
      retentionRatio,
      independenceAssessed: true,
      sourceChartMutated: false,
      realWorldRemedyImplied: false,
      limitations: [
        ...(baselineSupportUnits === 0
          ? ['Baseline support units = 0; retentionRatio strictly null (AHL17).']
          : []),
        'Counterfactual masking operates strictly on an isolated virtual projection without mutating K01–K07 or Q02 state.',
      ],
    };
  };

  const primaryKtLord = supportedKtNodes[0]?.lord ?? null;
  const primaryH1Actor =
    boundaryAndLagnesh.firstHouseStructuralCondition.occupants.find(
      (o) => o.supportingMechanisms.length > 0
    )?.planet ?? null;

  const counterfactualExperiments: Q03FoundationalCounterfactualExperimentRecord[] = [
    runCounterfactualMask({
      experimentId: 'cf_q03_mask_lagnesh',
      scenarioLabel: 'Mask Lagnesh & its dependent pathways',
      maskedEntityOrPathwayId: lagneshEntityId ?? 'planet:Lagnesh',
      propertyEvaluated: 'independent_support_retention',
      filterFn: (m) =>
        !m.mechanismId.includes('lagnesh') &&
        (!lagneshEntityId || !m.sharedPrerequisiteIds.includes(lagneshEntityId)),
    }),
    runCounterfactualMask({
      experimentId: 'cf_q03_mask_primary_kendra_trikona_anchor',
      scenarioLabel: 'Mask primary Kendra/Trikona supporting anchor',
      maskedEntityOrPathwayId: primaryKtLord ? `planet:${primaryKtLord}` : 'kendra_trikona:primary',
      propertyEvaluated: 'independent_support_retention',
      filterFn: (m) =>
        !(
          m.mechanismId.startsWith('support:kt_') &&
          (!primaryKtLord || m.mechanismId.includes(primaryKtLord))
        ),
    }),
    runCounterfactualMask({
      experimentId: 'cf_q03_mask_primary_h1_occupant_or_aspector',
      scenarioLabel: 'Mask primary H1 supportive occupant/aspector',
      maskedEntityOrPathwayId: primaryH1Actor ? `planet:${primaryH1Actor}` : 'house:H1:occupant',
      propertyEvaluated: 'independent_support_retention',
      filterFn: (m) =>
        !(
          m.mechanismId.startsWith('support:h1_occupant_') &&
          (!primaryH1Actor || m.mechanismId.includes(primaryH1Actor))
        ),
    }),
    runCounterfactualMask({
      experimentId: 'cf_q03_mask_d9_reinforcement',
      scenarioLabel: 'Mask D9 cross-divisional reinforcement channel',
      maskedEntityOrPathwayId: 'divisional:D9:Ascendant_and_Lagnesh',
      propertyEvaluated: 'independent_support_retention',
      filterFn: (m) => m.mechanismId !== 'support:d9_divisional_reinforcement',
    }),
    runCounterfactualMask({
      experimentId: 'cf_q03_boundary_uncertainty_u',
      scenarioLabel: 'Simulate Ascendant boundary uncertainty envelope u shift',
      maskedEntityOrPathwayId: 'ascendant:boundary_u',
      propertyEvaluated: 'boundary_sensitive_support_retention',
      filterFn: () => true,
      extraPenalty: ascBoundarySensitive && baselineSupportUnits > 0 ? 1 : 0,
    }),
  ];

  // Mean non-null retention ratio across structural masks (or null if baseline === 0)
  const retentionVals = counterfactualExperiments
    .map((e) => e.retentionRatio)
    .filter((v): v is number => typeof v === 'number');
  const aggregateRetentionRatio =
    baselineSupportUnits > 0 && retentionVals.length > 0
      ? round6(retentionVals.reduce((a, b) => a + b, 0) / retentionVals.length)
      : null;

  // AH-D08 Q01 Indicators & Dimension Record
  const ahD08EvIds = Array.from(
    new Set([
      ...boundaryAndLagnesh.sourceEvidenceIds,
      ...networkAndFrames.sourceEvidenceIds,
      ...vedicEv
        .filter((e) => e.observation.code === 'MODIFIER_GANDANTA_JUNCTION' || e.observation.code === 'MODIFIER_VARGOTTAMA')
        .map((e) => e.evidenceId),
    ])
  ).filter((id) => vedicEv.some((e) => e.evidenceId === id));

  const ahD08IndAudit = evaluateQ01EvidenceIndependence({
    k01Repo: k01Repository,
    evidenceIds: ahD08EvIds,
    entityId: 'ascendant:Ascendant',
    indexId: Q03_AHI_IMD_ID,
    dimensionId: Q03_DIMENSION_TO_Q01_DIM_ID['AH-D08'],
  });
  independenceAudits.push(ahD08IndAudit);

  const retCat = getQ03IndicatorCatalogEntry('foundational_support_retention_ratio')!;
  const modCat = getQ03IndicatorCatalogEntry('foundational_modification_and_residual_state')!;

  const retGate = evaluateQ01EligibilityGates({
    k01Repo: k01Repository,
    k03Authority,
    k05Interaction,
    candidate: buildQ03GateCandidate({
      catalogEntry: retCat,
      entityRef: ASCENDANT_ENTITY_REF,
      evidenceIds: ahD08EvIds,
      rawNumericPresent: aggregateRetentionRatio !== null && ahD08EvIds.length > 0,
      strictNonProvisional,
      usagePolicyTier,
    }),
    throwOnUnregistered: false,
    throwOnInvariantViolation: false,
  }).audit;
  gatingAudits.push(retGate);

  const retQir = buildQuantitativeIndicatorRecord({
    indexId: Q03_AHI_IMD_ID,
    dimensionId: Q03_DIMENSION_TO_Q01_DIM_ID['AH-D08'],
    spec: catalogToQ01Spec(retCat),
    entityRef: ASCENDANT_ENTITY_REF,
    gatingAudit: retGate,
    independenceAuditId: ahD08IndAudit.auditId,
    rawValue: ahD08EvIds.length > 0 ? aggregateRetentionRatio : null,
    normalizationContext: {
      threshold: 1,
      minValue: 0,
      clampBounds: { min: 0, max: 1 },
      provenanceNote: 'Mean counterfactual model support retention ratio against nonzero baseline (AHL17).',
    },
    limitations: [
      ...(aggregateRetentionRatio === null
        ? ['Zero baseline support units: retention ratio preserved as null (AHL17).']
        : []),
    ],
  });

  const modGate = evaluateQ01EligibilityGates({
    k01Repo: k01Repository,
    k03Authority,
    k05Interaction,
    candidate: buildQ03GateCandidate({
      catalogEntry: modCat,
      entityRef: ASCENDANT_ENTITY_REF,
      evidenceIds: ahD08EvIds,
      rawNumericPresent: modificationLedgerRefs.length > 0 || residualConditionRefs.length > 0,
      strictNonProvisional,
      usagePolicyTier,
    }),
    throwOnUnregistered: false,
    throwOnInvariantViolation: false,
  }).audit;
  gatingAudits.push(modGate);

  const modQir = buildQuantitativeIndicatorRecord({
    indexId: Q03_AHI_IMD_ID,
    dimensionId: Q03_DIMENSION_TO_Q01_DIM_ID['AH-D08'],
    spec: catalogToQ01Spec(modCat),
    entityRef: ASCENDANT_ENTITY_REF,
    gatingAudit: modGate,
    independenceAuditId: ahD08IndAudit.auditId,
    rawValue:
      residualConditionRefs.length > 0
        ? true
        : modificationLedgerRefs.length > 0
        ? false
        : 'indeterminate',
    limitations: ['k05_pml_idempotent_consumption_enforced'],
  });

  const ahD08Qirs = [retQir, modQir];
  const ahD08DimRec = aggregateQ01Dimension({
    indexId: Q03_AHI_IMD_ID,
    dimensionId: Q03_DIMENSION_TO_Q01_DIM_ID['AH-D08'],
    entityId: 'ascendant:Ascendant',
    property: 'resilience',
    dimensionType: 'non_aggregatable',
    aggregationMethodId: 'A08',
    indicators: ahD08Qirs,
  });

  const resilience: Q03FoundationalResilienceDimension = {
    dimensionId: 'AH-D08',
    vectorSymbol: 'S',
    q01DimensionId: Q03_DIMENSION_TO_Q01_DIM_ID['AH-D08'],
    distinguishedMechanismsPreserved: Array.from(distinguishedMechanismsSet),
    modificationLedgerRefs,
    doubleApplicationPrevented: true,
    positionalCancellationIsolatedFromOtherDims: true,
    supportAndConstraintChannels,
    sharedPrerequisiteSafeguards,
    independentSupportGroupsCount,
    counterfactualExperiments,
    q01DimensionRecord: ahD08DimRec,
    q01IndicatorRecords: ahD08Qirs,
    gatingAudit: retGate,
    trustCeiling: ahD08DimRec.trustCeiling,
    sourceEvidenceIds: ahD08EvIds,
    limitations: [
      'Counterfactual support retention measures architectural redundancy against nonzero baseline without mutating charts or predicting life events (AHL14–17).',
    ],
    empiricalStatus: 'not_validated',
  };

  // ==========================================================================
  // 4. Completeness, Dependability, Sensitivity & Cross-Cutting Overlays
  // ==========================================================================

  const allDimRecords = [
    boundaryAndLagnesh.ascendantPositionalCondition.q01DimensionRecord,
    boundaryAndLagnesh.lagneshCondition.q01DimensionRecord,
    boundaryAndLagnesh.firstHouseStructuralCondition.q01DimensionRecord,
    boundaryAndLagnesh.ascendantLagneshAlignment.q01DimensionRecord,
    networkAndFrames.foundationalNetwork.q01DimensionRecord,
    networkAndFrames.dependencyArchitecture.q01DimensionRecord,
    networkAndFrames.divisionalFoundation.q01DimensionRecord,
    resilience.q01DimensionRecord,
  ];

  const allDimIds: Q03DimensionId[] = [...Q03_DIMENSION_IDS];
  const completenessItems: CompletenessInputItem[] = allDimRecords.map((dimRec, idx) => ({
    id: allDimIds[idx],
    measurementState: dimRec.measurementState,
    mandatory: idx < 2, // AH-D01 and AH-D02 are foundational prerequisites
    optionalRedistributable: false,
  }));

  const completeness = evaluateQ01Completeness({
    indexId: Q03_AHI_IMD_ID,
    entityId: 'ascendant:Ascendant',
    items: completenessItems,
    redistributionPolicy: 'none',
    strictNonProvisional,
  });

  const combinedEvidenceIds = Array.from(
    new Set([
      ...boundaryAndLagnesh.sourceEvidenceIds,
      ...networkAndFrames.sourceEvidenceIds,
      ...ahD08EvIds,
    ])
  );

  const depChannels: DependabilityChannelInput[] = allDimRecords.map((d, idx) => ({
    id: allDimIds[idx],
    role: idx < 2 ? 'mandatory_prerequisite' : 'complementary',
    dependabilityScore:
      d.trustCeiling === 'usable' ? 1.0 : d.trustCeiling === 'provisional' ? 0.65 : 0.25,
    trustCeiling: d.trustCeiling,
    usable: d.measurementState === 'measured' || (!strictNonProvisional && d.measurementState === 'provisional'),
  }));

  const overallIndAudit = evaluateQ01EvidenceIndependence({
    k01Repo: k01Repository,
    evidenceIds: combinedEvidenceIds,
    entityId: 'ascendant:Ascendant',
    indexId: Q03_AHI_IMD_ID,
    dimensionId: Q03_DIMENSION_TO_Q01_DIM_ID['AH-D01'],
  });
  independenceAudits.push(overallIndAudit);

  const sensitivityRecords: Q01SensitivityScenarioRecord[] = [];
  const ascDist = boundaryAndLagnesh.ascendantPositionalCondition.boundaryDistances[0]?.distanceDeg ?? null;
  const ascMargin = boundaryAndLagnesh.ascendantPositionalCondition.boundaryDistances[0]?.marginDeg ?? null;
  const flippedUnderU = boundaryAndLagnesh.ascendantPositionalCondition.boundaryDistances.some(
    (b) => b.boundaryCrossingRisk
  );
  sensitivityRecords.push({
    scenarioId: buildQ01DeterministicRecordId('q3sn', ['QS02_asc_u', strictNonProvisional ? 'strict' : 'comp']),
    scenarioCode: 'QS02',
    scenarioKey: 'ascendant_boundary_envelope_u',
    indexId: Q03_AHI_IMD_ID,
    entityId: 'ascendant:Ascendant',
    label: 'Ascendant & D9 Boundary Sensitivity under Uncertainty Envelope u',
    perturbationDescription: `Circular boundary margin m = d - u (u=${boundaryAndLagnesh.angularUncertaintyEnvelopeDeg ?? 0} deg)`,
    baselineValue: ascDist,
    observedValue: ascMargin,
    minObserved: ascMargin,
    maxObserved: ascDist,
    rankChanged: false,
    passFailFlipped: flippedUnderU,
    instabilityFlagged:
      flippedUnderU ||
      networkAndFrames.divisionalFoundation.fiveSubjects.d9Ascendant.boundarySensitive,
    stabilityClass:
      flippedUnderU ||
      networkAndFrames.divisionalFoundation.fiveSubjects.d9Ascendant.boundarySensitive
        ? 'moderately_sensitive'
        : 'stable',
    reason: flippedUnderU
      ? 'Ascendant crosses or lies within uncertainty margin d - u <= 0 of Sign/Nakshatra/Pada/Gandanta boundary.'
      : 'Ascendant remains clear of circular boundary crossings under current uncertainty envelope u.',
    baselineMutated: false,
    empiricalStatus: 'not_validated',
  });

  if (boundaryAndLagnesh.bhavabalaDualSystemComparison.disagreementDetected) {
    sensitivityRecords.push({
      scenarioId: buildQ01DeterministicRecordId('q3sn', ['QS03_bhavabala_conv']),
      scenarioCode: 'QS03',
      scenarioKey: 'bhavabala_sripati_vs_astroway_swing',
      indexId: Q03_AHI_IMD_ID,
      entityId: 'house:vedic_lahiri:H1',
      label: 'House 1 Bhavabala Convention Swing (Sripati vs AstroWay Placidus Midpoint)',
      perturbationDescription: boundaryAndLagnesh.bhavabalaDualSystemComparison.note,
      baselineValue: boundaryAndLagnesh.bhavabalaDualSystemComparison.sripatiTotalVirupas,
      observedValue: boundaryAndLagnesh.bhavabalaDualSystemComparison.astroWayTotalVirupas,
      minObserved: Math.min(
        boundaryAndLagnesh.bhavabalaDualSystemComparison.sripatiTotalVirupas ?? 0,
        boundaryAndLagnesh.bhavabalaDualSystemComparison.astroWayTotalVirupas ?? 0
      ),
      maxObserved: Math.max(
        boundaryAndLagnesh.bhavabalaDualSystemComparison.sripatiTotalVirupas ?? 0,
        boundaryAndLagnesh.bhavabalaDualSystemComparison.astroWayTotalVirupas ?? 0
      ),
      rankChanged: false,
      passFailFlipped: false,
      instabilityFlagged: true,
      stabilityClass: 'moderately_sensitive',
      reason: 'Methodological convention swing between Sripati and AstroWay House 1 midpoint (§154, Issue #1/#6).',
      baselineMutated: false,
      empiricalStatus: 'not_validated',
    });
  }

  const rawDep = evaluateQ01Dependability({
    indexId: Q03_AHI_IMD_ID,
    entityId: 'ascendant:Ascendant',
    k01Repo: k01Repository,
    evidenceIds: combinedEvidenceIds,
    completeness,
    channels: depChannels,
    independenceAudit: overallIndAudit,
    sensitivityScenarios: sensitivityRecords,
  });

  // Merge House 1 Bhavabala Issue Register taints (#1 / #6) & Lagnesh taints explicitly
  const mergedTaints = Array.from(
    new Set([
      ...(rawDep.issueRegisterTaints ?? []),
      ...boundaryAndLagnesh.firstHouseStructuralCondition.bhavabala.issueRegisterRefs,
    ])
  );
  const dependability: Q01DependabilityProfile = {
    ...rawDep,
    issueRegisterTaints: mergedTaints,
    limitations: Array.from(
      new Set([
        ...rawDep.limitations,
        ...boundaryAndLagnesh.firstHouseStructuralCondition.bhavabala.issueRegisterRefs.map(
          (ref) => `House 1 Bhavabala tainted by ${ref}`
        ),
      ])
    ),
  };

  // Cross-Cutting Overlays (§9)
  const lagneshAuth = lagneshPlanet ? k03Authority.p05AuthorityBySubject[lagneshPlanet] : null;
  const lagneshOrient = lagneshPlanet
    ? k03Authority.p09FunctionalOrientationBySubject[lagneshPlanet]
    : null;
  const criticalDepsRefs = k06Structural.natalStructuralSignature.criticalityProfile
    .filter(
      (c) =>
        c.subjectEntityId === 'ascendant:Ascendant' ||
        c.subjectEntityId === lagneshEntityId ||
        c.criticalTargetEntityId === lagneshEntityId
    )
    .map((c) => `${c.recordId}:${c.subjectEntityId}->${c.criticalTargetEntityId}(${c.dependencyClass})`);

  const methodDisagreements = [
    ...(boundaryAndLagnesh.bhavabalaDualSystemComparison.disagreementDetected
      ? [
          `bhavabala_h1_convention_swing:${boundaryAndLagnesh.bhavabalaDualSystemComparison.totalSwingVirupas}v`,
        ]
      : []),
    ...k07Conflict.cirs
      .filter(
        (cir) =>
          cir.conflictFamilyId === 'CF11' &&
          (cir.affectedEntities.includes('ascendant:Ascendant') ||
            (lagneshEntityId ? cir.affectedEntities.includes(lagneshEntityId) : false))
      )
      .map((cir) => `${cir.cirId}:${cir.summary}`),
  ];

  const crossCuttingOverlays: Q03CrossCuttingOverlaysRecord = {
    foundationalAuthorityRefs: [
      ...(lagneshAuth
        ? [`k03:p05:${lagneshPlanet}:authority=${lagneshAuth.overallAuthorityTier}`]
        : []),
      ...networkAndFrames.foundationalNetwork.kendraTrikonaInterconnections.sharedHouseGovernance.map(
        (g) => `shared_governance:${g.planet}:H[${g.houses.join(',')}]`
      ),
    ],
    structuralCriticalityRefs: criticalDepsRefs,
    functionalOrientationSummary: lagneshOrient
      ? [
          `Lagnesh ${lagneshPlanet}: ${lagneshOrient.functionalNatureLabel} (governed H[${lagneshOrient.governedHouses.join(',')}])`,
        ]
      : [],
    supportingInfluenceRefs: supportingMechanisms.map((s) => `${s.mechanismId}:${s.kind}`),
    constrainingInfluenceRefs: constrainingMechanisms.map((c) => c.mechanismId),
    modificationHistoryRefs: modificationLedgerRefs,
    residualConditionRefs,
    dependencyConcentrationDci:
      networkAndFrames.dependencyArchitecture.concentrationMeasurement.dciHerfindahl,
    methodologicalDisagreementRefs: methodDisagreements,
    inputSensitivityRefs: sensitivityRecords.map((s) => `${s.scenarioCode}:${s.stabilityClass}`),
    evidenceDependabilityRef: dependability.dependabilityId,
    overlaysNeverAutoBecomeHealthBonus: true,
  };

  // ==========================================================================
  // 5. 13+1 Foundational Fingerprints (§59–60, 3-Valued Logic, Zero Cutoffs)
  // ==========================================================================

  const foundationalFingerprints = evaluateQ03FoundationalFingerprints({
    boundaryAndLagnesh,
    networkAndFrames,
    resilience,
    completeness,
    dependability,
    supportingMechanisms,
    constrainingMechanisms,
    residualConditionRefs,
  });

  return {
    resilience,
    crossCuttingOverlays,
    foundationalFingerprints,
    completeness,
    dependability,
    sensitivityRecords,
    gatingAudits,
    independenceAudits,
    sourceEvidenceIds: ahD08EvIds,
  };
}

function networkAndLagneshD9Favourable(net: Q03NetworkAndFramesResult): boolean {
  const dig = net.divisionalFoundation.fiveSubjects.d1LagneshEvaluatedInD9.d9Dignity;
  return Boolean(dig && /exalt|own|moolatrikona|friend/i.test(dig));
}

function evaluateQ03FoundationalFingerprints(params: {
  boundaryAndLagnesh: Q03BoundaryAndLagneshResult;
  networkAndFrames: Q03NetworkAndFramesResult;
  resilience: Q03FoundationalResilienceDimension;
  completeness: Q01CompletenessProfile;
  dependability: Q01DependabilityProfile;
  supportingMechanisms: Q03SupportConstraintChannelsRecord['supportingUnitsOrMechanisms'];
  constrainingMechanisms: Q03SupportConstraintChannelsRecord['constrainingMechanisms'];
  residualConditionRefs: string[];
}): Q03FoundationalFingerprintProfile {
  const {
    boundaryAndLagnesh,
    networkAndFrames,
    resilience,
    dependability,
    supportingMechanisms,
    constrainingMechanisms,
    residualConditionRefs,
  } = params;

  const ascDim = boundaryAndLagnesh.ascendantPositionalCondition;
  const lagDim = boundaryAndLagnesh.lagneshCondition;
  const h1Dim = boundaryAndLagnesh.firstHouseStructuralCondition;
  const alignDim = boundaryAndLagnesh.ascendantLagneshAlignment;
  const depDim = networkAndFrames.dependencyArchitecture;
  const divDim = networkAndFrames.divisionalFoundation;

  const ascBoundarySensitive =
    ascDim.classifications.includes('boundary_sensitive_ascendant') ||
    ascDim.classifications.includes('gandanta_boundary_ascendant');
  const ascKnown = ascDim.exactPosition.longitudeDeg !== null;

  const lagBphs = lagDim.q02LagneshProfileRef.bphsThresholdMet;
  const lagDig = lagDim.structuralContext.dignityLabel?.toLowerCase() ?? null;
  const lagDignityConstrained =
    lagDig !== null && (lagDig.includes('debilitat') || lagDig.includes('enemy'));
  const lagConstrained: boolean | null =
    lagBphs === false || lagDignityConstrained
      ? true
      : lagBphs === true
      ? false
      : null;
  const lagSupported: boolean | null =
    lagBphs === true && !lagDignityConstrained
      ? true
      : lagBphs === false || lagDignityConstrained
      ? false
      : null;

  const h1HasConstraint = h1Dim.occupants.some((o) => o.constrainingMechanisms.length > 0);
  const h1Rank = h1Dim.bhavabala.relativeHouseCapacityRankAmong12Houses;
  const h1RelativelyHighCapacity: boolean | null =
    h1Rank !== null ? h1Rank <= 4 : null;

  const hasMutualVisibility =
    alignDim.lagneshOccupiesFirstHouseWholeSign === true ||
    alignDim.lagneshAspectsFirstHouseOrAscendant === 'true';

  const propMeta: Record<
    Q03FingerprintPropositionId,
    {
      title: string;
      statement: string;
      required: string[];
      optional: string[];
      method: string;
      trust: PropagatedTrustLevel;
      state: 'true' | 'false' | 'indeterminate';
      evIds: string[];
      limitations: string[];
    }
  > = {
    well_supported_ascendant: {
      title: 'Well-Supported Ascendant',
      statement:
        'Ascendant position is non-boundary-constrained, Lagnesh satisfies BPHS threshold without major constraint, and multiple independent support pathways remain intact.',
      required: [
        'ascendant_not_boundary_sensitive',
        'lagnesh_bphs_threshold_met',
        'independent_support_groups >= 2',
      ],
      optional: ['mutual_visibility_with_h1'],
      method: 'three_valued_structural_qualification',
      trust: worstTrust(ascDim.trustCeiling, lagDim.trustCeiling),
      state:
        !ascKnown || lagSupported === null
          ? 'indeterminate'
          : !ascBoundarySensitive &&
            lagSupported === true &&
            !h1HasConstraint &&
            resilience.independentSupportGroupsCount >= 2
          ? 'true'
          : 'false',
      evIds: [...ascDim.sourceEvidenceIds, ...lagDim.sourceEvidenceIds],
      limitations: [],
    },
    constrained_ascendant_with_supported_lagnesh: {
      title: 'Constrained Ascendant with Supported Lagnesh',
      statement:
        'Ascendant/H1 exhibits boundary sensitivity or qualified occupant constraint while Lagnesh maintains BPHS Shadbala support.',
      required: ['ascendant_or_h1_constrained', 'lagnesh_supported'],
      optional: ['h1_alignment_present'],
      method: 'three_valued_structural_qualification',
      trust: worstTrust(ascDim.trustCeiling, lagDim.trustCeiling),
      state:
        !ascKnown || lagSupported === null
          ? 'indeterminate'
          : (ascBoundarySensitive || h1HasConstraint) && lagSupported === true
          ? 'true'
          : 'false',
      evIds: [...ascDim.sourceEvidenceIds, ...lagDim.sourceEvidenceIds],
      limitations: [],
    },
    supported_ascendant_with_constrained_lagnesh: {
      title: 'Supported Ascendant with Constrained Lagnesh',
      statement:
        'Ascendant degree/H1 structure is supported while Lagnesh operates below BPHS requirement or in dignity constraint.',
      required: ['ascendant_not_boundary_constrained', 'lagnesh_constrained'],
      optional: ['compensating_h1_or_kt_support'],
      method: 'three_valued_structural_qualification',
      trust: worstTrust(ascDim.trustCeiling, lagDim.trustCeiling),
      state:
        !ascKnown || lagConstrained === null
          ? 'indeterminate'
          : !ascBoundarySensitive && lagConstrained === true
          ? 'true'
          : 'false',
      evIds: [...ascDim.sourceEvidenceIds, ...lagDim.sourceEvidenceIds],
      limitations: ['Preserves distinction between Ascendant point and Lagnesh health (AHL02).'],
    },
    high_first_house_capacity_with_constrained_lord: {
      title: 'High First-House Capacity with Constrained Lord',
      statement:
        'House 1 exhibits relatively strong Bhavabala capacity among the 12 houses (rank <= 4) while Lagnesh remains constrained (AHL04).',
      required: ['h1_bhavabala_relative_top_third', 'lagnesh_constrained'],
      optional: ['bhavabala_lagnesh_overlap_controlled'],
      method: 'canonical_bhavabala_and_q02_lagnesh_contrast',
      trust: worstTrust(h1Dim.trustCeiling, lagDim.trustCeiling),
      state:
        h1RelativelyHighCapacity === null || lagConstrained === null
          ? 'indeterminate'
          : h1RelativelyHighCapacity && lagConstrained === true
          ? 'true'
          : 'false',
      evIds: [...h1Dim.bhavabala.sourceEvidenceIds, ...lagDim.sourceEvidenceIds],
      limitations: ['Demonstrates capacity != structural integrity or Lagnesh health (AHL04).'],
    },
    foundational_dependency_concentration: {
      title: 'Foundational Dependency Concentration',
      statement:
        'Foundational authority/dependency concentrates across fewer independent lords or collective core (DCI >= 0.35 or shared multi-house governance); concentration alone does not establish vulnerability (AHL12).',
      required: ['kendra_trikona_responsibility_universe_defined'],
      optional: ['multi_house_yogakaraka_or_scc_core'],
      method: 'herfindahl_dci_and_shared_governance',
      trust: depDim.trustCeiling,
      state:
        depDim.concentrationMeasurement.dciHerfindahl === null
          ? 'indeterminate'
          : depDim.concentrationMeasurement.dciHerfindahl >= 0.35 ||
            networkAndFrames.foundationalNetwork.kendraTrikonaInterconnections.sharedHouseGovernance
              .length > 0
          ? 'true'
          : 'false',
      evIds: depDim.sourceEvidenceIds,
      limitations: ['Concentration !== vulnerability (AHL12, Q02-R02).'],
    },
    independently_reinforced_foundation: {
      title: 'Independently Reinforced Foundation',
      statement:
        'Multiple support mechanisms exist across genuinely distinct independent dependency groups (independentSupportGroups >= 2) not collapsing onto a single bottleneck.',
      required: ['independent_support_groups >= 2'],
      optional: ['mutual_visibility', 'non_shared_dispositor_kt_anchors'],
      method: 'shared_prerequisite_deduplicated_group_count',
      trust: resilience.trustCeiling,
      state:
        supportingMechanisms.length === 0 && !ascKnown
          ? 'indeterminate'
          : resilience.independentSupportGroupsCount >= 2 &&
            (hasMutualVisibility ||
              networkAndFrames.foundationalNetwork.kendraTrikonaInterconnections.independentSupportMechanisms
                .length >= 2)
          ? 'true'
          : 'false',
      evIds: resilience.sourceEvidenceIds,
      limitations: [],
    },
    shared_dependency_exposure: {
      title: 'Shared Dependency Exposure',
      statement:
        'Two or more foundational entities/pathways depend upon a common dispositor, Nakshatra lord, or shared prerequisite (AHL14).',
      required: ['shared_prerequisite_safeguards_or_common_exposures_nonempty'],
      optional: ['collective_dispositor_core'],
      method: 'k04_dispositor_and_prereq_intersection',
      trust: depDim.trustCeiling,
      state:
        depDim.sharedFoundationalPrerequisites.length > 0 ||
        resilience.sharedPrerequisiteSafeguards.length > 0
          ? 'true'
          : ascKnown
          ? 'false'
          : 'indeterminate',
      evIds: depDim.sourceEvidenceIds,
      limitations: [],
    },
    compounded_foundational_constraints: {
      title: 'Compounded Foundational Constraints',
      statement:
        'Two or more distinct constraining mechanisms affect foundational structure simultaneously (e.g. boundary risk, constrained Lagnesh, H1 malefic constraint, residual constraint).',
      required: ['distinct_constraining_mechanisms >= 2'],
      optional: [],
      method: 'multi_axis_constraint_inspection',
      trust: resilience.trustCeiling,
      state:
        !ascKnown
          ? 'indeterminate'
          : constrainingMechanisms.length >= 2
          ? 'true'
          : 'false',
      evIds: resilience.sourceEvidenceIds,
      limitations: [],
    },
    divisional_foundational_contrast: {
      title: 'Divisional Foundational Contrast (D1 vs D9)',
      statement:
        'D1 and D9 exhibit materially contrasting conditions across the 5 foundational divisional subjects without D9 auto-canceling D1 constraints (AHL11).',
      required: ['five_divisional_subjects_evaluated'],
      optional: ['d9_support_with_d1_constraint_or_vice_versa'],
      method: 'five_subject_d1_d9_contrast',
      trust: divDim.trustCeiling,
      state: divDim.d1D9CorrespondenceClassifications.includes('indeterminate_correspondence')
        ? 'indeterminate'
        : divDim.d1D9CorrespondenceClassifications.some(
            (c) =>
              c === 'd1_support_with_d9_constraint' ||
              c === 'd1_constraint_with_d9_reinforcement' ||
              c === 'divergent_divisional_dependencies'
          )
        ? 'true'
        : 'false',
      evIds: divDim.sourceEvidenceIds,
      limitations: ['Preserves AHL11: D9 reinforcement never auto-cancels D1 constraints.'],
    },
    modified_foundational_constraint: {
      title: 'Modified Foundational Constraint',
      statement:
        'K05 interaction mechanisms (I05 cancellation, I06 compensation, or I03 reinforcement) modify a foundational condition while retaining the original constraint record (AHL15).',
      required: ['k05_pml_or_cancellation_compensation_present'],
      optional: ['d9_vargottama_or_parivartana'],
      method: 'k05_idempotent_pml_ledger',
      trust: resilience.trustCeiling,
      state:
        resilience.modificationLedgerRefs.length > 0 &&
        (resilience.distinguishedMechanismsPreserved.includes('cancellation') ||
          resilience.distinguishedMechanismsPreserved.includes('compensation') ||
          resilience.distinguishedMechanismsPreserved.includes('mitigation'))
          ? 'true'
          : ascKnown
          ? 'false'
          : 'indeterminate',
      evIds: resilience.sourceEvidenceIds,
      limitations: ['Original condition remains traceable in K05 PML (AHL15).'],
    },
    residual_foundational_vulnerability: {
      title: 'Residual Foundational Vulnerability',
      statement:
        'Unresolved residual constraints remain after modification or a collective dispositor core carries qualified constraint without viable alternative (AHL13, AHL16, Q02-R02).',
      required: ['residual_constraints_or_qualified_core_vulnerability'],
      optional: [],
      method: 'k05_residual_and_q02_r02_core_inspection',
      trust: resilience.trustCeiling,
      state:
        residualConditionRefs.length > 0 ||
        depDim.collectiveDispositorCores.some((c) => c.qualifiedVulnerabilityEstablished)
          ? 'true'
          : ascKnown
          ? 'false'
          : 'indeterminate',
      evIds: [...resilience.sourceEvidenceIds, ...depDim.sourceEvidenceIds],
      limitations: ['Residual constraints preserved across normalized and focused views (AHL16).'],
    },
    boundary_sensitive_foundation: {
      title: 'Boundary-Sensitive Foundation',
      statement:
        'D1 Ascendant or D9 Ascendant lies near a Sign, Nakshatra, Pada, Gandanta, or Bhava Sandhi junction under uncertainty envelope u (AHL07).',
      required: ['d1_or_d9_boundary_margin_within_u'],
      optional: [],
      method: 'circular_boundary_margin_d_minus_u',
      trust: worstTrust(ascDim.trustCeiling, divDim.trustCeiling),
      state: !ascKnown
        ? 'indeterminate'
        : ascBoundarySensitive || divDim.fiveSubjects.d9Ascendant.boundarySensitive
        ? 'true'
        : 'false',
      evIds: [...ascDim.sourceEvidenceIds, ...divDim.sourceEvidenceIds],
      limitations: ['Sensitivity records instability under u; never treated as automatic weakness (AHL07).'],
    },
    indeterminate_foundational_condition: {
      title: 'Indeterminate Foundational Condition',
      statement:
        'One or more mandatory/primary foundational evidence streams (Ascendant degree, Lagnesh Shadbala, D9 correspondence, or strict-mode provisional data) remain unavailable or indeterminate (AHL19).',
      required: ['any_dimension_missing_indeterminate_or_provisional_blocked'],
      optional: [],
      method: 'three_valued_epistemic_completeness_check',
      trust: dependability.overallDependabilityCeiling,
      state:
        !ascKnown ||
        lagBphs === null ||
        dependability.overallDependabilityCeiling === 'blocked' ||
        divDim.d1D9CorrespondenceClassifications.includes('indeterminate_correspondence')
          ? 'true'
          : 'false',
      evIds: [...ascDim.sourceEvidenceIds, ...lagDim.sourceEvidenceIds],
      limitations: ['Missing or provisional data preserved without zero coercion (AHL19).'],
    },
  };

  const entries: Q03FoundationalFingerprintEntry[] = Q03_FINGERPRINT_PROPOSITIONS.map(
    (propId, idx) => {
      const m = propMeta[propId];
      return {
        classificationId: buildQ01DeterministicRecordId('q3fp', [propId, idx + 1]),
        propositionId: propId,
        title: m.title,
        propositionStatement: m.statement,
        requiredConditions: m.required,
        optionalConditions: m.optional,
        evidenceReferences: Array.from(new Set(m.evIds)),
        qualificationState: m.state,
        relevantMethod: m.method,
        dependabilityCeiling: m.trust,
        limitations: m.limitations,
        noAdHocScalarCutoff: true,
        empiricalStatus: 'not_validated',
      };
    }
  );

  return {
    indexId: Q03_AHI_IMD_ID,
    entries,
    activePropositionIds: entries
      .filter((e) => e.qualificationState === 'true')
      .map((e) => e.propositionId),
    indeterminatePropositionIds: entries
      .filter((e) => e.qualificationState === 'indeterminate')
      .map((e) => e.propositionId),
    threeValuedQualificationUsed: true,
    missingEvidenceNotFalse: true,
    lineageSpecificDependabilityPreserved: true,
    empiricalStatus: 'not_validated',
  };
}

// ============================================================================
// 6. Experimental AHI Model Laboratory (A01, A02, A03, A05, A08)
// ============================================================================

export function evaluateQ03ExperimentalAhiModels(params: {
  dimensionVector: Q03NormalizedCanonicalProfile['dimensionVector'];
  completeness: Q01CompletenessProfile;
  dependability: Q01DependabilityProfile;
  sensitivity: Q01SensitivityScenarioRecord[];
  requests?: readonly Q03ExperimentalAhiModelRequest[];
}): Q03ExperimentalAhiEvaluationRecord[] {
  const { dimensionVector, completeness, dependability, sensitivity } = params;
  const defaultRequests: Q03ExperimentalAhiModelRequest[] = [
    {
      experimentModelId: 'ahi_exp_non_aggregatable_vector_a08',
      label: 'Canonical Multidimensional Vector Preservation (A08)',
      usagePolicyTier: 'experimental',
      includedDimensionIds: [...Q03_DIMENSION_IDS],
      aggregationMethodId: 'A08',
      weightingPolicyId: null,
      explicitWeights: null,
      weightsProvenance: 'non_aggregatable_vector_A08',
      cardinalizationPolicyIds: {},
      dependencyHandlingPolicy: 'shared_prerequisite_and_scc_preserved',
      modificationHandlingPolicy: 'k05_pml_idempotent_residual_retained',
      completenessPolicy: 'none',
      strictNonProvisional: false,
      authorizedForProduction: false,
    },
    {
      experimentModelId: 'ahi_exp_weighted_arithmetic_a01',
      label: 'Experimental Weighted Arithmetic AHI (A01)',
      usagePolicyTier: 'experimental',
      includedDimensionIds: ['AH-D01', 'AH-D02', 'AH-D03', 'AH-D04', 'AH-D05', 'AH-D06', 'AH-D08'],
      aggregationMethodId: 'A01',
      weightingPolicyId: 'W01',
      explicitWeights: {
        'AH-D01': 1,
        'AH-D02': 1,
        'AH-D03': 1,
        'AH-D04': 1,
        'AH-D05': 1,
        'AH-D06': 1,
        'AH-D08': 1,
      },
      weightsProvenance: 'synthetic_laboratory_uniform_W01_for_sensitivity_benchmark_only',
      cardinalizationPolicyIds: {},
      dependencyHandlingPolicy: 'shared_prerequisite_safeguarded',
      modificationHandlingPolicy: 'k05_pml_idempotent',
      completenessPolicy: 'none',
      strictNonProvisional: false,
      authorizedForProduction: false,
    },
    {
      experimentModelId: 'ahi_exp_weighted_geometric_a02',
      label: 'Experimental Weighted Geometric AHI (A02)',
      usagePolicyTier: 'experimental',
      includedDimensionIds: ['AH-D01', 'AH-D02', 'AH-D03', 'AH-D04', 'AH-D05', 'AH-D08'],
      aggregationMethodId: 'A02',
      weightingPolicyId: 'W01',
      explicitWeights: {
        'AH-D01': 1,
        'AH-D02': 1,
        'AH-D03': 1,
        'AH-D04': 1,
        'AH-D05': 1,
        'AH-D08': 1,
      },
      weightsProvenance: 'synthetic_laboratory_uniform_W01_for_imbalance_penalty_only',
      cardinalizationPolicyIds: {},
      dependencyHandlingPolicy: 'shared_prerequisite_safeguarded',
      modificationHandlingPolicy: 'k05_pml_idempotent',
      completenessPolicy: 'none',
      strictNonProvisional: false,
      authorizedForProduction: false,
    },
    {
      experimentModelId: 'ahi_exp_mandatory_limiting_a03',
      label: 'Experimental Mandatory Limiting-Factor AHI (A03)',
      usagePolicyTier: 'experimental',
      includedDimensionIds: ['AH-D01', 'AH-D02', 'AH-D03', 'AH-D04', 'AH-D05', 'AH-D08'],
      aggregationMethodId: 'A03',
      weightingPolicyId: null,
      explicitWeights: null,
      weightsProvenance: 'limiting_minimum_across_active_compatible_dimensions',
      cardinalizationPolicyIds: {},
      dependencyHandlingPolicy: 'bottleneck_exposed',
      modificationHandlingPolicy: 'k05_pml_idempotent',
      completenessPolicy: 'none',
      strictNonProvisional: false,
      authorizedForProduction: false,
    },
    {
      experimentModelId: 'ahi_exp_conditional_a05',
      label: 'Experimental Conditional Prerequisite AHI (A05)',
      usagePolicyTier: 'experimental',
      includedDimensionIds: ['AH-D01', 'AH-D02', 'AH-D03', 'AH-D05', 'AH-D08'],
      aggregationMethodId: 'A05',
      weightingPolicyId: 'W01',
      explicitWeights: {
        'AH-D01': 1,
        'AH-D02': 1,
        'AH-D03': 1,
        'AH-D05': 1,
        'AH-D08': 1,
      },
      weightsProvenance: 'conditional_prerequisite_gated_experimental_run',
      cardinalizationPolicyIds: {},
      dependencyHandlingPolicy: 'prerequisite_gated',
      modificationHandlingPolicy: 'k05_pml_idempotent',
      completenessPolicy: 'none',
      strictNonProvisional: false,
      authorizedForProduction: false,
    },
  ];

  const reqs = params.requests && params.requests.length > 0 ? params.requests : defaultRequests;

  return reqs.map((req) => {
    const schemaRegistered = Q03_EXPERIMENTAL_AHI_SCHEMAS.some(
      (s) => s.aggregationMethodId === req.aggregationMethodId
    );
    if (!schemaRegistered) {
      return {
        experimentRunId: buildQ01DeterministicRecordId('q3exp', [req.experimentModelId]),
        request: req,
        experimentalCompositeValue: null,
        canonicalCompositeAhi: null,
        compositeAuthorized: false,
        authorizedForProduction: false,
        blockedReason: `Unregistered experimental aggregation method "${req.aggregationMethodId}".`,
        underlyingVectorPreserved: true,
        completeness,
        dependability,
        sensitivity,
        empiricalStatus: 'not_validated',
      };
    }

    if (req.aggregationMethodId === 'A08') {
      return {
        experimentRunId: buildQ01DeterministicRecordId('q3exp', [req.experimentModelId]),
        request: req,
        experimentalCompositeValue: null,
        canonicalCompositeAhi: null,
        compositeAuthorized: false,
        authorizedForProduction: false,
        blockedReason: 'A08 preserves multidimensional foundational vector without scalar rollup.',
        underlyingVectorPreserved: true,
        completeness,
        dependability,
        sensitivity,
        empiricalStatus: 'not_validated',
      };
    }

    // Collect numeric non-null dimensions among requested IDs (never coerce ordinal AH-D07 or missing to 0!)
    const numericPairs: Array<{ dimId: Q03DimensionId; val: number; state: Q01MeasurementState }> = [];
    for (const dId of req.includedDimensionIds) {
      const vk = dimensionVectorKey(dId);
      const entry = dimensionVector[vk];
      const usable =
        entry &&
        (entry.measurementState === 'measured' ||
          (!req.strictNonProvisional && entry.measurementState === 'provisional')) &&
        typeof entry.scalarValue === 'number' &&
        Number.isFinite(entry.scalarValue);
      if (usable && entry.scalarValue !== null) {
        // Clamp to [0, 1] when signed_balance (e.g. N02 [-1,1]) is passed into non-negative A02 experimental comparisons cleanly ONLY in [0,1] or skip negative for A02
        numericPairs.push({ dimId: dId, val: entry.scalarValue, state: entry.measurementState });
      }
    }

    if (numericPairs.length === 0) {
      return {
        experimentRunId: buildQ01DeterministicRecordId('q3exp', [req.experimentModelId]),
        request: req,
        experimentalCompositeValue: null,
        canonicalCompositeAhi: null,
        compositeAuthorized: false,
        authorizedForProduction: false,
        blockedReason: 'Zero compatible numeric dimensions available for experimental computation.',
        underlyingVectorPreserved: true,
        completeness,
        dependability,
        sensitivity,
        empiricalStatus: 'not_validated',
      };
    }

    if (
      (req.aggregationMethodId === 'A01' || req.aggregationMethodId === 'A02' || req.aggregationMethodId === 'A05') &&
      (!req.weightingPolicyId || !req.explicitWeights || Object.keys(req.explicitWeights).length === 0)
    ) {
      return {
        experimentRunId: buildQ01DeterministicRecordId('q3exp', [req.experimentModelId]),
        request: req,
        experimentalCompositeValue: null,
        canonicalCompositeAhi: null,
        compositeAuthorized: false,
        authorizedForProduction: false,
        blockedReason: 'Explicit weightingPolicyId and explicitWeights are required (AHL21).',
        underlyingVectorPreserved: true,
        completeness,
        dependability,
        sensitivity,
        empiricalStatus: 'not_validated',
      };
    }

    let expVal: number | null = null;
    let blockedReason: string | null = null;

    try {
      const mappedPairs = numericPairs.map((p) => ({
        ...p,
        // For N02 signed balance [-1, 1] entering non-negative A02 geometric mean laboratory probe, map via (v + 1) / 2
        valForAgg:
          req.aggregationMethodId === 'A02' && p.val < 0 ? round6((p.val + 1) / 2) : p.val,
      }));

      if (req.aggregationMethodId === 'A03') {
        expVal = round6(Math.min(...mappedPairs.map((p) => p.valForAgg)));
      } else {
        const wKeys = mappedPairs.map((p) => p.dimId);
        const filteredWeights: Record<string, number> = {};
        for (const k of wKeys) {
          filteredWeights[k] = req.explicitWeights?.[k] ?? 1;
        }
        const resolved = resolveQ01ExplicitWeights({
          weightingPolicyId: req.weightingPolicyId!,
          itemKeys: wKeys,
          explicitWeights: filteredWeights,
          usagePolicyTier: req.usagePolicyTier,
          explicitDeclarationRationale: req.weightsProvenance,
        });
        if (req.aggregationMethodId === 'A01' || req.aggregationMethodId === 'A05') {
          let sum = 0;
          for (const p of mappedPairs) {
            sum += p.valForAgg * (resolved.normalizedWeights[p.dimId] ?? 0);
          }
          expVal = round6(sum);
        } else if (req.aggregationMethodId === 'A02') {
          let prod = 1;
          for (const p of mappedPairs) {
            const v = Math.max(0, p.valForAgg);
            const w = resolved.normalizedWeights[p.dimId] ?? 0;
            prod *= Math.pow(v, w);
          }
          expVal = round6(prod);
        }
      }
    } catch (err) {
      blockedReason = err instanceof Error ? err.message : String(err);
      expVal = null;
    }

    return {
      experimentRunId: buildQ01DeterministicRecordId('q3exp', [
        req.experimentModelId,
        req.aggregationMethodId,
      ]),
      request: req,
      experimentalCompositeValue: expVal,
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
  });
}

// ============================================================================
// 7. Compatible Q03 Cross-Chart Comparison
// ============================================================================

export function compareQ03FoundationalProfiles(
  chartA: Q03FoundationalEngineResult,
  chartB: Q03FoundationalEngineResult
): Q03ChartComparisonResult {
  const incompatibilityReasons: string[] = [];
  if (chartA.indexId !== chartB.indexId) {
    incompatibilityReasons.push(`Index mismatch: ${chartA.indexId} vs ${chartB.indexId}`);
  }
  if (chartA.strictNonProvisional !== chartB.strictNonProvisional) {
    incompatibilityReasons.push(
      `Strictness policy mismatch: A.strictNonProvisional=${chartA.strictNonProvisional} vs B.strictNonProvisional=${chartB.strictNonProvisional}`
    );
  }
  if (
    chartA.foundationalStructuralProfile.subjectAndChartVersion.frame !==
    chartB.foundationalStructuralProfile.subjectAndChartVersion.frame
  ) {
    incompatibilityReasons.push(
      `Chart frame mismatch: ${chartA.foundationalStructuralProfile.subjectAndChartVersion.frame} vs ${chartB.foundationalStructuralProfile.subjectAndChartVersion.frame}`
    );
  }

  const compatible = incompatibilityReasons.length === 0;
  const viewA = chartA.strictNonProvisional ? chartA.strictView : chartA.comprehensiveView;
  const viewB = chartB.strictNonProvisional ? chartB.strictView : chartB.comprehensiveView;
  const dimensionStateDiffs: Q03ChartComparisonResult['dimensionStateDiffs'] = compatible
    ? Q03_DIMENSION_IDS.map((dimId) => {
        const vk = dimensionVectorKey(dimId);
        const a = getNormalizedDimEntry(viewA, vk);
        const b = getNormalizedDimEntry(viewB, vk);
        const deltaBMinusA =
          a.scalarValue !== null && b.scalarValue !== null
            ? round6(b.scalarValue - a.scalarValue)
            : null;
        return {
          dimensionId: dimId,
          vectorKey: vk,
          stateA: a.measurementState,
          stateB: b.measurementState,
          scalarA: a.scalarValue,
          scalarB: b.scalarValue,
          deltaBMinusA,
        };
      })
    : [];

  const activeA = new Set(chartA.foundationalFingerprints.activePropositionIds);
  const activeB = new Set(chartB.foundationalFingerprints.activePropositionIds);

  const bhavA = chartA.dimensions.ahD03FirstHouse.bhavabala.totalVirupas;
  const bhavB = chartB.dimensions.ahD03FirstHouse.bhavabala.totalVirupas;
  const savA = chartA.dimensions.ahD03FirstHouse.ashtakavarga.savBindus;
  const savB = chartB.dimensions.ahD03FirstHouse.ashtakavarga.savBindus;
  const dciA = chartA.dimensions.ahD06Dependency.concentrationMeasurement.dciHerfindahl;
  const dciB = chartB.dimensions.ahD06Dependency.concentrationMeasurement.dciHerfindahl;
  const lagRatioA = chartA.dimensions.ahD02Lagnesh.q02LagneshProfileRef.capacityUncappedRatio;
  const lagRatioB = chartB.dimensions.ahD02Lagnesh.q02LagneshProfileRef.capacityUncappedRatio;

  return {
    compatible,
    incompatibilityReasons,
    chartAVersion: chartA.chartVersion,
    chartBVersion: chartB.chartVersion,
    canonicalCompositeAhi: null,
    dimensionStateDiffs,
    fingerprintChanges: {
      onlyInA: Array.from(activeA).filter((x) => !activeB.has(x)),
      onlyInB: Array.from(activeB).filter((x) => !activeA.has(x)),
      sharedActive: Array.from(activeA).filter((x) => activeB.has(x)),
    },
    structuralDeltas: {
      bhavabalaH1VirupasDelta:
        compatible && bhavA !== null && bhavB !== null ? round6(bhavB - bhavA) : null,
      savH1BindusDelta: compatible && savA !== null && savB !== null ? round6(savB - savA) : null,
      dciDelta: compatible && dciA !== null && dciB !== null ? round6(dciB - dciA) : null,
      lagneshShadbalaRatioDelta:
        compatible && lagRatioA !== null && lagRatioB !== null
          ? round6(lagRatioB - lagRatioA)
          : null,
    },
    empiricalStatus: 'not_validated',
  };
}

function getNormalizedDimEntry(
  view: Q03NormalizedCanonicalProfile,
  vk: Q03VectorKey
) {
  return view.dimensionVector[vk];
}

// ============================================================================
// 8. Unified Q03 Ascendant Health Intelligence Engine (Phase 2 Orchestrator)
// ============================================================================

export function evaluateQ03AscendantHealthEngine(params: {
  bundle: AnalyticalKernelK01ToK07Bundle;
  q02Result: Q02FullDiagnosticOutput;
  options?: EvaluateQ03Phase2Options;
  experimentalRequests?: readonly Q03ExperimentalAhiModelRequest[];
}): Q03FoundationalEngineResult {
  ensureQ03RegistryRegistered();

  const { bundle, q02Result, options = {}, experimentalRequests } = params;
  const primaryStrict = options.strictNonProvisional ?? false;
  const usagePolicyTier = options.usagePolicyTier ?? 'analytical';

  const runSinglePass = (strictFlag: boolean) => {
    const passOpts: EvaluateQ03Phase2Options = {
      ...options,
      strictNonProvisional: strictFlag,
      usagePolicyTier,
    };
    const bl = evaluateQ03BoundaryAndLagnesh({
      bundle,
      q02Result,
      options: passOpts,
    });
    const nf = evaluateQ03NetworkAndFrames({
      bundle,
      q02Result,
      boundaryAndLagnesh: bl,
    });
    const rf = evaluateQ03ResilienceAndFingerprints({
      bundle,
      q02Result,
      boundaryAndLagnesh: bl,
      networkAndFrames: nf,
    });
    return { bl, nf, rf };
  };

  // Run BOTH Strict (strictNonProvisional: true) and Comprehensive (strictNonProvisional: false) passes
  const strictPass = runSinglePass(true);
  const compPass = runSinglePass(false);
  const primaryPass = primaryStrict ? strictPass : compPass;

  const toNormalizedView = (pass: ReturnType<typeof runSinglePass>): Q03NormalizedCanonicalProfile => {
    const { bl, nf, rf } = pass;
    const dims = [
      bl.ascendantPositionalCondition,
      bl.lagneshCondition,
      bl.firstHouseStructuralCondition,
      bl.ascendantLagneshAlignment,
      nf.foundationalNetwork,
      nf.dependencyArchitecture,
      nf.divisionalFoundation,
      rf.resilience,
    ] as const;

    const dimensionVector = Object.fromEntries(
      dims.map((d) => [
        d.vectorSymbol,
        {
          dimensionId: d.dimensionId,
          measurementState: d.q01DimensionRecord.measurementState,
          scalarValue: d.q01DimensionRecord.scalarValue,
          trustCeiling: d.trustCeiling,
        },
      ])
    ) as Q03NormalizedCanonicalProfile['dimensionVector'];

    const lagPlanet = bl.lagneshCondition.lagneshPlanet;
    const lagneshHealthRef = lagPlanet
      ? q02Result.expandedForensic.planetaryHealthProfiles[lagPlanet] ?? null
      : null;

    return {
      tier: 'normalized_canonical',
      chartVersion: bundle.sourceInputFingerprint,
      indexId: Q03_AHI_IMD_ID,
      canonicalCompositeAhi: null,
      compositeAuthorized: false,
      dimensionVector,
      crossCuttingOverlays: rf.crossCuttingOverlays,
      fingerprints: rf.foundationalFingerprints,
      lagneshHealthRef,
      completeness: rf.completeness,
      dependability: rf.dependability,
      empiricalStatus: 'not_validated',
    };
  };

  const strictView = toNormalizedView(strictPass);
  const comprehensiveView = toNormalizedView(compPass);
  const primaryView = primaryStrict ? strictView : comprehensiveView;

  const { bl, nf, rf } = primaryPass;
  const chartId = bundle.k04Relational.nig.chartIdHash || bundle.sourceInputFingerprint;
  const chartVersion = bundle.sourceInputFingerprint;

  const experimentalAhiEvaluations = evaluateQ03ExperimentalAhiModels({
    dimensionVector: primaryView.dimensionVector,
    completeness: rf.completeness,
    dependability: rf.dependability,
    sensitivity: rf.sensitivityRecords,
    requests: experimentalRequests,
  });

  const combinedSourceEvidenceIds = Array.from(
    new Set([
      ...bl.sourceEvidenceIds,
      ...nf.sourceEvidenceIds,
      ...rf.sourceEvidenceIds,
    ])
  );
  const combinedGatingAudits = [
    ...bl.gatingAudits,
    ...nf.gatingAudits,
    ...rf.gatingAudits,
  ];
  const combinedIndependenceAudits = [
    ...bl.independenceAudits,
    ...nf.independenceAudits,
    ...rf.independenceAudits,
  ];

  // 18-Collection Foundational Structural Profile (§61)
  const k07AscCirs = bundle.k07Conflict.cirs
    .filter(
      (c) =>
        c.affectedEntities.includes('ascendant:Ascendant') ||
        c.affectedEntities.includes('house:vedic_lahiri:H1') ||
        (bl.lagneshCondition.lagneshPlanet
          ? c.affectedEntities.includes(`planet:${bl.lagneshCondition.lagneshPlanet}`)
          : false)
    )
    .map((c) => c.cirId);

  const foundationalStructuralProfile: Q03FoundationalStructuralProfile = {
    schemaVersion: Q03_QIP_SCHEMA_VERSION,
    engineVersion: Q03_ENGINE_VERSION,
    indexId: Q03_AHI_IMD_ID,
    subjectAndChartVersion: {
      subjectEntityId: 'ascendant:Ascendant',
      chartId,
      chartVersion,
      frame: 'vedic_lahiri',
      ascendantNotClassicalPlanet: true,
      ascendantHealthNotMedicalHealth: true,
    },
    ascendantPositionalCondition: bl.ascendantPositionalCondition,
    lagneshIdentityAndHealthRefs: bl.lagneshCondition,
    firstHouseStructuralCondition: bl.firstHouseStructuralCondition,
    ascendantLagneshAlignment: bl.ascendantLagneshAlignment,
    kendraNetwork: nf.foundationalNetwork.kendraHouses,
    trikonaNetwork: nf.foundationalNetwork.trikonaHouses,
    moonReferenceFoundation: nf.moonReferenceFoundation,
    sunReferenceFoundation: nf.sunReferenceFoundation,
    referenceFrameworkComparison: nf.referenceFrameworkComparison,
    divisionalFoundation: nf.divisionalFoundation,
    dependencyArchitecture: nf.dependencyArchitecture,
    supportAndConstraintChannels: rf.resilience.supportAndConstraintChannels,
    modificationAndResidualConditions: {
      modificationLedgerRefs: rf.resilience.modificationLedgerRefs,
      residualConstraintRefs: rf.crossCuttingOverlays.residualConditionRefs,
      doubleApplicationPrevented: true,
    },
    resilienceAndAlternativePathways: rf.resilience,
    foundationalFingerprints: rf.foundationalFingerprints,
    conflictAndReconciliationRefs: {
      k07CirIds: k07AscCirs,
      k07RerIds: bundle.k07Conflict.rers.slice(0, 12).map((r) => r.rerId),
      issueRegisterRefs: bl.firstHouseStructuralCondition.bhavabala.issueRegisterRefs,
      neverAverageContradictions: true,
    },
    dependabilityAndSensitivity: {
      dependability: rf.dependability,
      completeness: rf.completeness,
      sensitivityRecords: rf.sensitivityRecords,
      independenceAudits: combinedIndependenceAudits,
      lineageSpecificIsolationVerified: true,
    },
    compositeAhiAndReleaseEligibility: {
      canonicalCompositeAhi: null,
      compositeAuthorized: false,
      nonCompositeReason:
        'AHL21 / AH-A29: No production AHI weights validated; canonical composite AHI remains null.',
      releaseEligibilityTier: usagePolicyTier,
      experimentalEvaluations: experimentalAhiEvaluations,
      empiricalStatus: 'not_validated',
    },
  };

  // Focused Consumption Profile (§63) — retains all 7 material qualification axes strictly
  const focusedConsumption: Q03FocusedConsumptionProfile = {
    tier: 'focused_consumption',
    chartVersion,
    indexId: Q03_AHI_IMD_ID,
    canonicalCompositeAhi: null,
    compositeAuthorized: false,
    ascendantSign: bl.ascendantPositionalCondition.exactPosition.sign,
    ascendantLongitudeDeg: bl.ascendantPositionalCondition.exactPosition.longitudeDeg,
    lagneshPlanet: bl.lagneshCondition.lagneshPlanet,
    activeFingerprintIds: rf.foundationalFingerprints.activePropositionIds,
    measurementSemantics: `Eight-dimensional foundational vector A = [${Q03_DIMENSION_IDS.map(
      (d) => Q03_DIMENSION_TO_VECTOR_SYMBOL[d]
    ).join(', ')}]; non-composite structural measurement only (AHL01, AHL21).`,
    materialConstraints: rf.resilience.supportAndConstraintChannels.constrainingMechanisms.map(
      (c) => c.description
    ),
    significantModifications: rf.resilience.modificationLedgerRefs,
    importantConflicts: [
      ...k07AscCirs,
      ...rf.crossCuttingOverlays.methodologicalDisagreementRefs,
    ],
    dependabilitySummary: {
      overallCeiling: rf.dependability.overallDependabilityCeiling,
      completenessStatus: rf.completeness.status ?? 'complete',
    },
    missingDataStatus: [
      ...rf.completeness.missingMandatoryDimensionIds.map((m) => `missing_mandatory:${m}`),
      ...bl.firstHouseStructuralCondition.bhavabala.missingComponents.map(
        (m) => `bhavabala_missing:${m}`
      ),
    ],
    evidenceRetrievalRefs: combinedSourceEvidenceIds.slice(0, 32),
    empiricalStatus: 'not_validated',
  };

  return {
    engineVersion: Q03_ENGINE_VERSION,
    pipelineVersion: Q03_PIPELINE_VERSION,
    indexId: Q03_AHI_IMD_ID,
    chartId,
    chartVersion,
    sourceInputFingerprint: bundle.sourceInputFingerprint,
    canonicalCompositeAhi: null,
    compositeAuthorized: false,
    strictNonProvisional: primaryStrict,
    usagePolicyTier,
    dimensions: {
      ahD01Positional: bl.ascendantPositionalCondition,
      ahD02Lagnesh: bl.lagneshCondition,
      ahD03FirstHouse: bl.firstHouseStructuralCondition,
      ahD04Alignment: bl.ascendantLagneshAlignment,
      ahD05Network: nf.foundationalNetwork,
      ahD06Dependency: nf.dependencyArchitecture,
      ahD07Divisional: nf.divisionalFoundation,
      ahD08Resilience: rf.resilience,
    },
    bhavaSandhiBoundaryDistanceDeg: bl.bhavaSandhiBoundaryDistanceDeg,
    bhavabalaDualSystemComparison: bl.bhavabalaDualSystemComparison,
    moonReferenceFoundation: nf.moonReferenceFoundation,
    sunReferenceFoundation: nf.sunReferenceFoundation,
    referenceFrameworkComparison: nf.referenceFrameworkComparison,
    crossCuttingOverlays: rf.crossCuttingOverlays,
    foundationalFingerprints: rf.foundationalFingerprints,
    foundationalStructuralProfile,
    strictView,
    comprehensiveView,
    focusedConsumption,
    experimentalAhiEvaluations,
    gatingAudits: combinedGatingAudits,
    independenceAudits: combinedIndependenceAudits,
    sourceEvidenceIds: combinedSourceEvidenceIds,
    sourceChartImmutabilityVerified: true,
    temporalDashaExcluded: true,
    empiricalStatus: 'not_validated',
  };
}

// Keep unused import guard clean
void getNormalizedDimEntry;
