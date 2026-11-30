/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — Q02 Phase 3
 * Planetary Health Fingerprints (§41), K06 Structural Overlays (§42),
 * and K07 Conflict & Reconciliation Bridge (§43).
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 * Zero LLM calls, zero live API calls, zero DB writes, zero mutation of K01–K07 / Q01 / Q02.
 * All outputs strictly maintain `empiricalStatus: 'not_validated'`.
 */

import { sha256Hex } from './lineage';
import type { AnalyticalKernelK01ToK07Bundle } from './k05k07Pipeline';
import type {
  CriticalDependencyRecord,
  PlanetaryDominanceProfile,
  RedundancyPathwayRecord,
  StructuralBottleneckRecord,
  StructuralConstraintRecord,
  StructuralFinding,
  StructuralReinforcementRecord,
} from './k06Types';
import type {
  ConflictIntelligenceRecord,
  K07ConflictStabilityMatrixRow,
  ReconciliationExecutionRecord,
} from './k07Types';
import type { Q02NodalIntelligenceResult } from './q02NodalIntelligence';
import {
  Q02_CLASSICAL_PLANETS,
  Q02_DIMENSION_IDS,
  Q02_ENGINE_VERSION,
  Q02_PHI_IMD_ID,
  type Q02ClassicalPlanet,
  type Q02DimensionId,
  type Q02IntrinsicDimensionsEvaluationResult,
  type Q02LunarNode,
  type Q02Phase2RelationalAndModificationResult,
} from './q02Types';
import type { PlanetaryStateSubjectName, PropagatedTrustLevel } from './types';

// ============================================================================
// 1. Canonical Constants & Types — Fingerprints (§41), K06 (§42), K07 (§43)
// ============================================================================

export const Q02_FINGERPRINT_PROPOSITIONS = [
  'high_capacity_with_operating_constraints',
  'high_capacity_with_positional_constraints',
  'favourable_dignity_with_insufficient_quantitative_capacity',
  'reinforced_intrinsic_condition',
  'supported_weakness',
  'exposed_strength',
  'compounded_constraints',
  'divisional_contrast',
  'dependency_supported_condition',
  'dependency_vulnerability',
  'modified_constraint',
  'residual_affliction',
  'unresolved_mixed_condition',
  'indeterminate',
] as const;

export type Q02FingerprintPropositionId = (typeof Q02_FINGERPRINT_PROPOSITIONS)[number];

export interface Q02FingerprintClassificationEntry {
  classificationId: string;
  propositionId: Q02FingerprintPropositionId;
  title: string;
  propositionStatement: string;
  applicable: true;
  dimensionRefs: readonly Q02DimensionId[];
  triggeringConditions: readonly string[];
  supportingEvidenceIds: readonly string[];
  trustCeiling: PropagatedTrustLevel;
  noAdHocScalarCutoff: true;
  empiricalStatus: 'not_validated';
}

export interface Q02PlanetaryHealthFingerprintProfile {
  planet: Q02ClassicalPlanet;
  indexId: typeof Q02_PHI_IMD_ID;
  applicableClassifications: Q02FingerprintClassificationEntry[];
  classificationIds: Q02FingerprintPropositionId[];
  isIndeterminateFallback: boolean;
  indeterminateReason: string | null;
  underlyingDimensionsPreserved: readonly Q02DimensionId[];
  preservesUnderlyingVectorProfile: true;
  noAdHocScalarCutoff: true;
  trustCeiling: PropagatedTrustLevel;
  empiricalStatus: 'not_validated';
}

export interface Q02FingerprintEvaluationSnapshot {
  planet: Q02ClassicalPlanet;
  shadbalaMeetsRequirement: boolean | null;
  shadbalaRatio: number | null;
  bavBindus: number | null;
  vimshopakaRatio: number | null;
  d1DignityQual: 'favourable' | 'neutral' | 'constrained' | 'unavailable';
  d1DignityLabel: string | null;
  hasOperatingConstraint: boolean;
  operatingConstraintReasons: readonly string[];
  hasPositionalConstraint: boolean;
  positionalConstraintReasons: readonly string[];
  d9Classification:
    | 'reinforced_favourable_dignity'
    | 'reinforced_constrained_dignity'
    | 'd1_strength_with_d9_constraint'
    | 'd1_constraint_with_d9_reinforcement'
    | 'mixed_or_neutral_condition'
    | 'indeterminate_divisional_condition';
  isVargottama: boolean | null;
  hasDependencySupport: boolean;
  dependencySupportReasons: readonly string[];
  hasDependencyVulnerability: boolean;
  dependencyVulnerabilityReasons: readonly string[];
  hasModifiedConstraint: boolean;
  modifiedConstraintReasons: readonly string[];
  hasResidualAffliction: boolean;
  residualAfflictionReasons: readonly string[];
  hasSimultaneousTension: boolean;
  supportingChannelCount: number;
  constrainingChannelCount: number;
  hasMeasuredEvidence: boolean;
  evidenceIdsByDimension: Partial<Record<Q02DimensionId, readonly string[]>>;
  trustCeiling: PropagatedTrustLevel;
}

// --- K06 Structural Overlay Tags (§42) ---
export const Q02_K06_OVERLAY_TAGS = [
  'healthy_but_peripheral',
  'structural_anchor',
  'critical_dependency',
  'high_authority_with_constrained_condition',
  'concentrated_dependency_exposure',
  'alternative_support_pathways',
] as const;

export type Q02K06OverlayTag = (typeof Q02_K06_OVERLAY_TAGS)[number];

export interface Q02K06OverlayTagRecord {
  tag: Q02K06OverlayTag;
  active: boolean;
  rationale: string;
  k06RecordRefs: readonly string[];
  k03AuthorityRefs: readonly string[];
}

export interface Q02K06StructuralOverlayProfile {
  subject: PlanetaryStateSubjectName;
  entityId: string;
  activeTags: Q02K06OverlayTag[];
  tagDetails: Record<Q02K06OverlayTag, Q02K06OverlayTagRecord>;
  dominanceAxesSummary: {
    activeDominanceAxesCount: number;
    peripheralHighHealthFlag: boolean;
    weakCentralHubFlag: boolean;
  } | null;
  criticalDependenciesAsTarget: Array<{
    recordId: string;
    dependentSubjectEntityId: string;
    dependencyClass: string;
    counterfactualReachabilityDrop: number;
    isMandatoryDominator: boolean;
  }>;
  bottlenecksAsTargetOrLimiter: Array<{
    bottleneckId: string;
    bottleneckType: string;
    role: 'target' | 'limiting_node';
    limitingFactor: string;
  }>;
  structuralConstraints: Array<{
    constraintId: string;
    scope: string;
    sourceLimitation: string;
    exposureMechanism: string;
  }>;
  structuralReinforcements: Array<{
    reinforcementId: string;
    category: string;
    propositionScope: string;
  }>;
  redundancyPathways: Array<{
    sourceEntityId: string;
    targetEntityId: string;
    classification: string;
    vertexDisjointPathCount: number;
    edgeDisjointPathCount: number;
  }>;
  s15SensitivityChangesForSubject: number;
  k03AuthoritySnapshot: {
    functionalRole: string;
    yogakaraka: boolean | null;
    lagnesha: boolean | null;
    ruledHouses: number[];
    overallDiagnosticClassification: string | null;
  } | null;
  structuralFindingsRefs: string[];
  structuralImportanceDoesNotMutatePhi: true;
  authorityWeightMultiplierBlocked: true;
  readOnlyCrossProduct: true;
  empiricalStatus: 'not_validated';
}

// --- K07 Conflict & Reconciliation Bridge (§43) ---
export const Q02_K07_BRIDGE_CATEGORIES = [
  'positional_quantitative_contrasts',
  'intrinsic_relational_contrasts',
  'cross_divisional_contrasts',
  'modification_conflicts',
  'dependency_conflicts',
  'methodological_disagreements',
  'computational_discrepancies',
  'other_contextual_or_dimensional',
] as const;

export type Q02K07BridgeCategory = (typeof Q02_K07_BRIDGE_CATEGORIES)[number];

export interface Q02K07LinkedConflictEntry {
  conflictId: string;
  bridgeCategory: Q02K07BridgeCategory;
  primaryConflictFamily: string;
  conflictFamilies: readonly string[];
  relationshipClass: string;
  classificationSummary: string;
  propositionRef: string;
  analyticalScope: string;
  detectionStatus: string;
  reconciliationStatus: string;
  robustnessStatus: string;
  nonAstrologicallyReconcilable: boolean;
  quarantinedAsComputationalBug: boolean;
  mechanismId: string | null;
  mechanismName: string | null;
  reconciliationExecutionId: string | null;
  intentionalNonResolution: boolean | null;
  reconciliationRationale: string | null;
  stabilityRow: {
    robustnessStatus: string;
    sensitivityClasses: readonly string[];
    base: string;
    minus5Min: string;
    plus5Min: string;
    altRule: string;
  } | null;
  activeNcsFingerprintIds: readonly string[];
  supportingEvidenceIds: readonly string[];
  constrainingEvidenceIds: readonly string[];
  issueRegisterRefs: readonly string[];
}

export interface Q02K07ConflictBridgeProfile {
  subject: PlanetaryStateSubjectName;
  entityId: string;
  totalLinkedCirs: number;
  byCategory: Record<Q02K07BridgeCategory, Q02K07LinkedConflictEntry[]>;
  quarantinedComputationalIssues: Q02K07LinkedConflictEntry[];
  activeNcsFingerprintsTouchingSubject: string[];
  openIssueRegisterRefs: string[];
  neverAverageContradictions: true;
  neverAstroResolveComputationalBugs: true;
  empiricalStatus: 'not_validated';
}

export interface Q02FingerprintsAndOverlaysResult {
  engineVersion: typeof Q02_ENGINE_VERSION;
  phiIndexId: typeof Q02_PHI_IMD_ID;
  fingerprintsByPlanet: Record<Q02ClassicalPlanet, Q02PlanetaryHealthFingerprintProfile>;
  k06OverlaysBySubject: Record<
    Q02ClassicalPlanet | Q02LunarNode,
    Q02K06StructuralOverlayProfile
  >;
  k07ConflictBridgeBySubject: Record<
    Q02ClassicalPlanet | Q02LunarNode,
    Q02K07ConflictBridgeProfile
  >;
  structuralImportanceDoesNotMutatePhi: true;
  neverAverageContradictions: true;
  neverAstroResolveComputationalBugs: true;
  empiricalStatus: 'not_validated';
}

// ============================================================================
// 2. Internal Helpers
// ============================================================================

function worstTrust(a: PropagatedTrustLevel, b: PropagatedTrustLevel): PropagatedTrustLevel {
  if (a === 'blocked' || b === 'blocked') return 'blocked';
  if (a === 'provisional' || b === 'provisional') return 'provisional';
  return 'usable';
}

function dedupeStrings(items: ReadonlyArray<string | null | undefined>): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of items) {
    if (typeof item === 'string' && item.length > 0 && !seen.has(item)) {
      seen.add(item);
      out.push(item);
    }
  }
  return out;
}

function matchesSubject(candidate: string, subject: PlanetaryStateSubjectName): boolean {
  return (
    candidate === subject ||
    candidate === `planet:${subject}` ||
    (subject === 'Ascendant' && candidate === 'ascendant:Ascendant')
  );
}

const FINGERPRINT_TITLES: Readonly<Record<Q02FingerprintPropositionId, string>> = Object.freeze({
  high_capacity_with_operating_constraints: 'High Capacity with Operating Constraints',
  high_capacity_with_positional_constraints: 'High Capacity with Positional Constraints',
  favourable_dignity_with_insufficient_quantitative_capacity:
    'Favourable Dignity with Insufficient Quantitative Capacity',
  reinforced_intrinsic_condition: 'Reinforced Intrinsic Condition',
  supported_weakness: 'Supported Weakness',
  exposed_strength: 'Exposed Strength',
  compounded_constraints: 'Compounded Constraints',
  divisional_contrast: 'Divisional Contrast',
  dependency_supported_condition: 'Dependency-Supported Condition',
  dependency_vulnerability: 'Dependency Vulnerability',
  modified_constraint: 'Modified Constraint',
  residual_affliction: 'Residual Affliction',
  unresolved_mixed_condition: 'Unresolved Mixed Condition',
  indeterminate: 'Indeterminate Condition',
});

// ============================================================================
// 3. Snapshot Extractor & §41 Proposition-Based Fingerprint Engine
// ============================================================================

export function buildQ02FingerprintSnapshot(params: {
  planet: Q02ClassicalPlanet;
  q02Intrinsic: Q02IntrinsicDimensionsEvaluationResult;
  q02Phase2: Q02Phase2RelationalAndModificationResult;
}): Q02FingerprintEvaluationSnapshot {
  const { planet, q02Intrinsic, q02Phase2 } = params;
  const pInt = q02Intrinsic.byPlanet[planet];
  const d1 = pInt.intrinsicCapacity;
  const d2 = pInt.positionalIntegrity;
  const d3 = pInt.operatingCondition;
  const d4 = q02Phase2.phD04ByPlanet[planet];
  const d5 = q02Phase2.phD05ByPlanet[planet];
  const mods = q02Phase2.modificationStatesByPlanetAndDim[planet];
  const channels = q02Phase2.competingInfluencesByPlanet[planet];

  const shadbalaMeets = d1.shadbala.bphs6_5Evaluation.meetsThreshold;
  const shadbalaRatio = d1.shadbala.bphs6_5Evaluation.canonicalUncappedRatio;
  const bavBindus = d1.ashtakavargaBav.natalSignBindus;
  const vimshopakaRatio = d1.vimshopaka.normalizedRatio;

  const d1DignityLabel = d2.d1Dignity.label;
  const d1DignityQual = d5.d1Summary.qualitativeClass;

  const operatingConstraintReasons: string[] = [];
  if (d3.combustion.isCombust === true) {
    operatingConstraintReasons.push(
      `Combust (solarArc=${d3.combustion.solarArcDeg} deg <= threshold ${d3.combustion.applicableThresholdDeg} deg)`
    );
  }
  if (d3.grahaYuddha.inGrahaYuddha === true && d3.grahaYuddha.role === 'loser') {
    operatingConstraintReasons.push(
      `Graha Yuddha loser against ${d3.grahaYuddha.opponentPlanet ?? 'opponent'}`
    );
  }
  if (
    d3.avasthas.available &&
    d3.avasthas.baladiAvastha &&
    /mrita|vriddha/i.test(d3.avasthas.baladiAvastha)
  ) {
    operatingConstraintReasons.push(`Baladi Avastha in low state (${d3.avasthas.baladiAvastha})`);
  }
  if (
    d3.avasthas.available &&
    d3.avasthas.jagradadiAvastha &&
    /sushupta/i.test(d3.avasthas.jagradadiAvastha)
  ) {
    operatingConstraintReasons.push(`Jagradadi Avastha in Sushupta`);
  }

  const positionalConstraintReasons: string[] = [];
  if (d1DignityQual === 'constrained') {
    positionalConstraintReasons.push(`D1 dignity constrained (${d1DignityLabel ?? 'enemy/debilitated'})`);
  }
  if (d2.degreeGeometry.isGandanta) {
    positionalConstraintReasons.push('Gandanta junction boundary risk');
  }
  if (d2.degreeGeometry.signBoundaryRisk || d2.degreeGeometry.nearNakshatraJunction) {
    positionalConstraintReasons.push('Sign/Nakshatra boundary sandhi sensitivity');
  }
  if (
    d2.degreeGeometry.distanceFromDebilitationDeg !== null &&
    d2.degreeGeometry.distanceFromDebilitationDeg <= 5
  ) {
    positionalConstraintReasons.push(
      `Near exact debilitation (${d2.degreeGeometry.distanceFromDebilitationDeg} deg)`
    );
  }

  const inspectClassicalMemberCondition = (
    targetPlanet: Q02ClassicalPlanet
  ): {
    planet: Q02ClassicalPlanet;
    conditionKnown: boolean;
    isMateriallyConstrained: boolean;
    constraintReasons: string[];
  } => {
    const tInt = q02Intrinsic.byPlanet[targetPlanet];
    const tD1 = tInt.intrinsicCapacity;
    const tD2 = tInt.positionalIntegrity;
    const tD3 = tInt.operatingCondition;
    const tD5 = q02Phase2.phD05ByPlanet[targetPlanet];
    const reasons: string[] = [];

    const tShadbalaMeets = tD1.shadbala.bphs6_5Evaluation.meetsThreshold;
    if (tShadbalaMeets === false) {
      reasons.push('shadbala_below_bphs_requirement');
    }
    const tDigQual = tD5.d1Summary.qualitativeClass;
    if (tDigQual === 'constrained') {
      reasons.push(`d1_dignity_constrained(${tD2.d1Dignity.label ?? 'constrained'})`);
    }
    if (tD3.combustion.isCombust === true) {
      reasons.push('combust');
    }
    if (tD3.grahaYuddha.inGrahaYuddha === true && tD3.grahaYuddha.role === 'loser') {
      reasons.push('graha_yuddha_loser');
    }
    if (
      tD3.avasthas.available &&
      tD3.avasthas.baladiAvastha &&
      /mrita|vriddha/i.test(tD3.avasthas.baladiAvastha)
    ) {
      reasons.push(`low_baladi_avastha(${tD3.avasthas.baladiAvastha})`);
    }
    if (
      tD3.avasthas.available &&
      tD3.avasthas.jagradadiAvastha &&
      /sushupta/i.test(tD3.avasthas.jagradadiAvastha)
    ) {
      reasons.push('jagradadi_sushupta');
    }
    if (tD2.degreeGeometry.isGandanta) {
      reasons.push('gandanta');
    }

    const conditionKnown =
      tShadbalaMeets !== null ||
      tDigQual !== 'unavailable' ||
      tD3.combustion.isCombust !== null ||
      tD3.avasthas.available === true;

    return {
      planet: targetPlanet,
      conditionKnown,
      isMateriallyConstrained: reasons.length > 0,
      constraintReasons: reasons,
    };
  };

  const hasQualifiedAlternativePathway =
    d4.parivartanaPartners.length > 0 ||
    d4.transmissions.some(
      (t) =>
        t.qualificationState === 'true' &&
        (t.dependencyRole === 'reinforcing' || t.dependencyRole === 'compensating')
    );

  const dependencySupportReasons: string[] = [];
  const dependencyVulnerabilityReasons: string[] = [];

  if (d4.parivartanaPartners.length > 0) {
    dependencySupportReasons.push(`Parivartana exchange with ${d4.parivartanaPartners.join(', ')}`);
  }
  if (
    d4.directSignDispositor.maitriSignedValue !== null &&
    d4.directSignDispositor.maitriSignedValue >= 0.5
  ) {
    dependencySupportReasons.push(
      `Friendly sign dispositor (${d4.directSignDispositor.subject ?? 'dispositor'}: ${d4.directSignDispositor.maitriLabel})`
    );
  }
  for (const t of d4.transmissions) {
    if (
      t.qualificationState === 'true' &&
      (t.dependencyRole === 'reinforcing' || t.dependencyRole === 'compensating')
    ) {
      dependencySupportReasons.push(`${t.relationshipType} (${t.dependencyRole})`);
    }
    if (
      (t.qualificationState === 'true' || t.qualificationState === 'unresolved_cyclic') &&
      t.dependencyRole === 'mandatory'
    ) {
      const srcName = t.sourceEntity.name as Q02ClassicalPlanet;
      const isClassicalSrc = (Q02_CLASSICAL_PLANETS as readonly string[]).includes(srcName);
      const srcCondition = isClassicalSrc
        ? inspectClassicalMemberCondition(srcName)
        : null;
      const matchesStatusHint =
        /constraint|debil|combust|enemy|weak/i.test(
          `${t.sourceCondition.status} ${t.sourceCondition.dignityClass ?? ''}`
        );
      if (matchesStatusHint || srcCondition?.isMateriallyConstrained) {
        const detail = srcCondition?.isMateriallyConstrained
          ? srcCondition.constraintReasons.join(', ')
          : t.sourceCondition.status;
        dependencyVulnerabilityReasons.push(
          `Mandatory dependency ${t.sourceEntity.name} has constrained condition (${detail})`
        );
      }
    }
  }
  if (
    d4.directSignDispositor.maitriSignedValue !== null &&
    d4.directSignDispositor.maitriSignedValue <= -0.5
  ) {
    dependencyVulnerabilityReasons.push(
      `Inimical dispositor Maitri (${d4.directSignDispositor.subject ?? 'dispositor'}: ${d4.directSignDispositor.maitriLabel})`
    );
  }
  // Q02-R02 (§40–§41): Closed Tarjan dispositor cycle membership establishes collective
  // topology only; vulnerability requires qualified constraint evidence on the collective
  // core without a compensating/reinforcing alternative pathway.
  if (d4.inTarjanCycle && d4.cyclicGroup) {
    const coreAssessments = d4.cyclicGroup.members
      .map((m) => (m.startsWith('planet:') ? m.slice('planet:'.length) : m))
      .filter((name): name is Q02ClassicalPlanet =>
        (Q02_CLASSICAL_PLANETS as readonly string[]).includes(name)
      )
      .map((p) => inspectClassicalMemberCondition(p));
    const constrainedCoreMembers = coreAssessments.filter((a) => a.isMateriallyConstrained);
    if (constrainedCoreMembers.length > 0 && !hasQualifiedAlternativePathway) {
      dependencyVulnerabilityReasons.push(
        `Constrained collective dispositor core (${d4.cyclicGroup.sccType}: ${d4.cyclicGroup.members.join(' <-> ')}; constrained: ${constrainedCoreMembers
          .map((m) => `${m.planet}[${m.constraintReasons.join('+')}]`)
          .join(', ')})`
      );
    }
  }

  const modifiedConstraintReasons: string[] = [];
  const residualAfflictionReasons: string[] = [];

  for (const dimId of Q02_DIMENSION_IDS) {
    const st = mods[dimId];
    if (
      st.separationFlags.isI05Cancellation ||
      st.separationFlags.isI06Compensation ||
      st.separationFlags.hasI04Attenuation
    ) {
      modifiedConstraintReasons.push(
        `${dimId}: ${st.separationFlags.separationFlag} (${st.appliedModifiers.map((m) => m.ruleId).join(', ') || 'qualified modifier'})`
      );
    }
    if (st.neechaBhangaSeparationSummary?.neechaBhangaQualifies) {
      modifiedConstraintReasons.push(`${dimId}: Neecha Bhanga constraint cancellation qualified`);
    }
    if (
      st.residualState.residualConstraints.length > 0 &&
      (st.residualState.status === 'retained' ||
        st.residualState.status === 'mitigated_partial' ||
        st.residualState.status === 'unmitigated')
    ) {
      residualAfflictionReasons.push(
        `${dimId}: residual (${st.residualState.status}) [${st.residualState.residualConstraints.join('; ')}]`
      );
    }
  }

  const evByDim: Partial<Record<Q02DimensionId, string[]>> = {
    'PH-D01': dedupeStrings(d1.indicatorRecords.flatMap((i) => i.sourceEvidenceIds)),
    'PH-D02': dedupeStrings([
      ...d2.indicatorRecords.flatMap((i) => i.sourceEvidenceIds),
      ...d2.coordinateFrames.sourceEvidenceIds,
    ]),
    'PH-D03': dedupeStrings([
      ...d3.indicatorRecords.flatMap((i) => i.sourceEvidenceIds),
      ...d3.combustion.sourceEvidenceIds,
      ...d3.avasthas.sourceEvidenceIds,
    ]),
    'PH-D04': dedupeStrings([
      ...d4.indicatorRecords.flatMap((i) => i.sourceEvidenceIds),
      ...d4.transmissions.flatMap((t) => t.evidenceIds),
    ]),
    'PH-D05': dedupeStrings([
      ...d5.indicatorRecords.flatMap((i) => i.sourceEvidenceIds),
      ...d5.crossVargaDeduplication.acceptedEvidenceIds,
    ]),
  };

  const measuredCount = pInt.allIndicators.filter(
    (i) => i.measurementState === 'measured' || i.measurementState === 'provisional'
  ).length;

  let trustCeiling: PropagatedTrustLevel = d1.dimensionRecord.trustCeiling;
  trustCeiling = worstTrust(trustCeiling, d2.dimensionRecord.trustCeiling);
  trustCeiling = worstTrust(trustCeiling, d3.dimensionRecord.trustCeiling);
  trustCeiling = worstTrust(trustCeiling, d4.dimensionRecord.trustCeiling);
  trustCeiling = worstTrust(trustCeiling, d5.dimensionRecord.trustCeiling);

  return {
    planet,
    shadbalaMeetsRequirement: shadbalaMeets,
    shadbalaRatio,
    bavBindus,
    vimshopakaRatio,
    d1DignityQual,
    d1DignityLabel,
    hasOperatingConstraint: operatingConstraintReasons.length > 0,
    operatingConstraintReasons,
    hasPositionalConstraint: positionalConstraintReasons.length > 0,
    positionalConstraintReasons,
    d9Classification: d5.classification,
    isVargottama: d5.isVargottama,
    hasDependencySupport: dependencySupportReasons.length > 0,
    dependencySupportReasons,
    hasDependencyVulnerability: dependencyVulnerabilityReasons.length > 0,
    dependencyVulnerabilityReasons,
    hasModifiedConstraint: modifiedConstraintReasons.length > 0,
    modifiedConstraintReasons,
    hasResidualAffliction: residualAfflictionReasons.length > 0,
    residualAfflictionReasons,
    hasSimultaneousTension: channels.hasSimultaneousTension,
    supportingChannelCount: channels.supportingChannels.length,
    constrainingChannelCount: channels.constrainingChannels.length,
    hasMeasuredEvidence: measuredCount > 0,
    evidenceIdsByDimension: evByDim,
    trustCeiling,
  };
}

/**
 * Evaluates all 13 §41 Fingerprint Propositions + 'indeterminate' fallback strictly from
 * registered proposition states (never ad-hoc scalar cutoffs).
 */
export function evaluateQ02FingerprintsFromSnapshot(
  snap: Q02FingerprintEvaluationSnapshot
): Q02PlanetaryHealthFingerprintProfile {
  const entries: Q02FingerprintClassificationEntry[] = [];

  const evFor = (dims: readonly Q02DimensionId[]): string[] =>
    dedupeStrings(dims.flatMap((d) => snap.evidenceIdsByDimension[d] ?? []));

  const pushEntry = (
    propositionId: Q02FingerprintPropositionId,
    propositionStatement: string,
    dimensionRefs: readonly Q02DimensionId[],
    triggeringConditions: readonly string[]
  ) => {
    const supportingEvidenceIds = evFor(dimensionRefs);
    entries.push({
      classificationId: `qfp_${sha256Hex(`${Q02_PHI_IMD_ID}|${snap.planet}|${propositionId}`).slice(0, 20)}`,
      propositionId,
      title: FINGERPRINT_TITLES[propositionId],
      propositionStatement,
      applicable: true,
      dimensionRefs,
      triggeringConditions: [...triggeringConditions],
      supportingEvidenceIds,
      trustCeiling: snap.trustCeiling,
      noAdHocScalarCutoff: true,
      empiricalStatus: 'not_validated',
    });
  };

  // Strictly enforce registered proposition states only (no ad-hoc scalar cutoffs
  // on BAV bindus or cross-Varga Vimshopaka, which cannot substitute for missing
  // or insufficient canonical Shadbala intrinsic capacity).
  const hasHighQuantitativeCapacity = snap.shadbalaMeetsRequirement === true;

  const hasInsufficientQuantitativeCapacity = snap.shadbalaMeetsRequirement === false;

  const hasIntrinsicStrength =
    hasHighQuantitativeCapacity || snap.d1DignityQual === 'favourable';

  const hasIntrinsicWeakness =
    hasInsufficientQuantitativeCapacity || snap.d1DignityQual === 'constrained';

  // 1. high_capacity_with_operating_constraints
  if (hasHighQuantitativeCapacity && snap.hasOperatingConstraint) {
    pushEntry(
      'high_capacity_with_operating_constraints',
      `${snap.planet} meets quantitative capacity expectations while simultaneously exhibiting operating-condition constraints.`,
      ['PH-D01', 'PH-D03'],
      [
        `Shadbala meets BPHS minimum (ratio=${snap.shadbalaRatio ?? 'present'})`,
        ...snap.operatingConstraintReasons,
      ]
    );
  }

  // 2. high_capacity_with_positional_constraints
  if (hasHighQuantitativeCapacity && snap.hasPositionalConstraint) {
    pushEntry(
      'high_capacity_with_positional_constraints',
      `${snap.planet} carries quantitative strength despite constrained D1/boundary positional integrity.`,
      ['PH-D01', 'PH-D02'],
      [
        `Shadbala meets BPHS minimum (ratio=${snap.shadbalaRatio ?? 'present'})`,
        ...snap.positionalConstraintReasons,
      ]
    );
  }

  // 3. favourable_dignity_with_insufficient_quantitative_capacity
  if (snap.d1DignityQual === 'favourable' && snap.shadbalaMeetsRequirement === false) {
    pushEntry(
      'favourable_dignity_with_insufficient_quantitative_capacity',
      `${snap.planet} holds favourable D1 dignity (${snap.d1DignityLabel ?? 'favourable'}) while falling short of BPHS quantitative Shadbala requirements.`,
      ['PH-D01', 'PH-D02'],
      [
        `D1 dignity=${snap.d1DignityLabel ?? 'favourable'}`,
        `Shadbala below BPHS minimum requirement (ratio=${snap.shadbalaRatio ?? 'below_1.0'})`,
      ]
    );
  }

  // 4. reinforced_intrinsic_condition
  if (
    hasHighQuantitativeCapacity &&
    snap.d1DignityQual === 'favourable' &&
    (snap.d9Classification === 'reinforced_favourable_dignity' || snap.isVargottama === true)
  ) {
    pushEntry(
      'reinforced_intrinsic_condition',
      `${snap.planet} demonstrates coherent intrinsic strength across quantitative capacity, D1 dignity, and D9/Vargottama reinforcement.`,
      ['PH-D01', 'PH-D02', 'PH-D05'],
      [
        `D1 dignity=${snap.d1DignityLabel ?? 'favourable'}`,
        `D9 classification=${snap.d9Classification}`,
        ...(snap.isVargottama ? ['Vargottama sign continuity observed'] : []),
      ]
    );
  }

  // 5. supported_weakness
  if (
    hasIntrinsicWeakness &&
    (snap.hasDependencySupport ||
      snap.hasModifiedConstraint ||
      snap.d9Classification === 'd1_constraint_with_d9_reinforcement' ||
      snap.supportingChannelCount > 0)
  ) {
    pushEntry(
      'supported_weakness',
      `${snap.planet} carries an intrinsic/positional weakness alongside active relational, divisional, or modification-based support.`,
      ['PH-D01', 'PH-D02', 'PH-D04', 'PH-D05'],
      [
        ...(snap.shadbalaMeetsRequirement === false
          ? ['Shadbala below BPHS minimum requirement']
          : []),
        ...snap.positionalConstraintReasons,
        ...snap.dependencySupportReasons,
        ...snap.modifiedConstraintReasons,
        ...(snap.d9Classification === 'd1_constraint_with_d9_reinforcement'
          ? ['D1 constraint paired with D9 reinforcement']
          : []),
      ]
    );
  }

  // 6. exposed_strength
  if (
    hasIntrinsicStrength &&
    (snap.hasDependencyVulnerability ||
      snap.d9Classification === 'd1_strength_with_d9_constraint' ||
      snap.hasOperatingConstraint)
  ) {
    pushEntry(
      'exposed_strength',
      `${snap.planet} holds intrinsic capacity or dignity that faces external dependency exposure, operating strain, or D9 constraint.`,
      ['PH-D01', 'PH-D03', 'PH-D04', 'PH-D05'],
      [
        ...snap.dependencyVulnerabilityReasons,
        ...snap.operatingConstraintReasons,
        ...(snap.d9Classification === 'd1_strength_with_d9_constraint'
          ? ['D1 strength contrasted with D9 constraint']
          : []),
      ]
    );
  }

  // 7. compounded_constraints
  const activeConstraintDomains = [
    hasInsufficientQuantitativeCapacity,
    snap.hasPositionalConstraint,
    snap.hasOperatingConstraint,
    snap.hasDependencyVulnerability,
    snap.d9Classification === 'reinforced_constrained_dignity',
  ].filter(Boolean).length;
  if (activeConstraintDomains >= 2) {
    pushEntry(
      'compounded_constraints',
      `${snap.planet} shows constraints across multiple independent health dimensions simultaneously (${activeConstraintDomains} dimensions).`,
      ['PH-D01', 'PH-D02', 'PH-D03', 'PH-D04', 'PH-D05'],
      [
        ...(hasInsufficientQuantitativeCapacity ? ['Insufficient quantitative capacity'] : []),
        ...snap.positionalConstraintReasons,
        ...snap.operatingConstraintReasons,
        ...snap.dependencyVulnerabilityReasons,
        ...(snap.d9Classification === 'reinforced_constrained_dignity'
          ? ['Reinforced D1+D9 constrained dignity']
          : []),
      ]
    );
  }

  // 8. divisional_contrast
  if (
    snap.d9Classification === 'd1_strength_with_d9_constraint' ||
    snap.d9Classification === 'd1_constraint_with_d9_reinforcement'
  ) {
    pushEntry(
      'divisional_contrast',
      `${snap.planet} displays an explicit D1-vs-D9 divisional contrast (${snap.d9Classification}) preserved without auto-cancellation.`,
      ['PH-D02', 'PH-D05'],
      [`D9 classification=${snap.d9Classification}`]
    );
  }

  // 9. dependency_supported_condition
  if (snap.hasDependencySupport) {
    pushEntry(
      'dependency_supported_condition',
      `${snap.planet} receives qualified relational or dispositor support in PH-D04.`,
      ['PH-D04'],
      snap.dependencySupportReasons
    );
  }

  // 10. dependency_vulnerability
  if (snap.hasDependencyVulnerability) {
    pushEntry(
      'dependency_vulnerability',
      `${snap.planet} faces structural dependency vulnerability backed by qualified constraint evidence (constrained mandatory dispositor, inimical Maitri, or constrained collective core without viable compensating alternative).`,
      ['PH-D04'],
      snap.dependencyVulnerabilityReasons
    );
  }

  // 11. modified_constraint
  if (snap.hasModifiedConstraint) {
    pushEntry(
      'modified_constraint',
      `${snap.planet} has one or more qualified K05 constraint modifications (I05 cancellation, I06 compensation, or I04 attenuation).`,
      ['PH-D02', 'PH-D03', 'PH-D05'],
      snap.modifiedConstraintReasons
    );
  }

  // 12. residual_affliction
  if (snap.hasResidualAffliction) {
    pushEntry(
      'residual_affliction',
      `${snap.planet} retains explicit non-erased residual constraints after interaction evaluation.`,
      ['PH-D02', 'PH-D03', 'PH-D04', 'PH-D05'],
      snap.residualAfflictionReasons
    );
  }

  // 13. unresolved_mixed_condition
  if (
    snap.hasSimultaneousTension ||
    (snap.supportingChannelCount > 0 && snap.constrainingChannelCount > 0) ||
    (hasIntrinsicStrength && (hasIntrinsicWeakness || snap.hasOperatingConstraint || snap.hasResidualAffliction))
  ) {
    pushEntry(
      'unresolved_mixed_condition',
      `${snap.planet} sustains simultaneous supporting and constraining influences without collapsing into a net scalar.`,
      ['PH-D01', 'PH-D02', 'PH-D03', 'PH-D04', 'PH-D05'],
      [
        ...(snap.hasSimultaneousTension
          ? [`Simultaneous competing channels (S=${snap.supportingChannelCount}, C=${snap.constrainingChannelCount})`]
          : []),
        ...(hasIntrinsicStrength && snap.hasOperatingConstraint
          ? ['Intrinsic strength coexists with operating constraint']
          : []),
        ...(hasIntrinsicStrength && snap.hasResidualAffliction
          ? ['Strength coexists with retained residual constraint']
          : []),
      ]
    );
  }

  // 14. indeterminate fallback strictly when evidence is insufficient
  const isIndeterminateFallback = entries.length === 0 || !snap.hasMeasuredEvidence;
  let indeterminateReason: string | null = null;
  if (entries.length === 0) {
    indeterminateReason = !snap.hasMeasuredEvidence
      ? `Insufficient measured/provisional indicators for ${snap.planet}; classified indeterminate without cutoff fabrication.`
      : `No qualifying §41 proposition conditions triggered for ${snap.planet}; classified indeterminate.`;
    pushEntry(
      'indeterminate',
      indeterminateReason,
      Q02_DIMENSION_IDS,
      [indeterminateReason]
    );
  }

  return {
    planet: snap.planet,
    indexId: Q02_PHI_IMD_ID,
    applicableClassifications: entries,
    classificationIds: entries.map((e) => e.propositionId),
    isIndeterminateFallback,
    indeterminateReason,
    underlyingDimensionsPreserved: Q02_DIMENSION_IDS,
    preservesUnderlyingVectorProfile: true,
    noAdHocScalarCutoff: true,
    trustCeiling: snap.trustCeiling,
    empiricalStatus: 'not_validated',
  };
}

// ============================================================================
// 4. §42 K06 Structural Overlay Linker (Strict Read-Only Cross-Product)
// ============================================================================

export function buildQ02K06OverlayForSubject(params: {
  subject: Q02ClassicalPlanet | Q02LunarNode;
  bundle: AnalyticalKernelK01ToK07Bundle;
  q02Intrinsic?: Q02IntrinsicDimensionsEvaluationResult;
  q02Phase2?: Q02Phase2RelationalAndModificationResult;
}): Q02K06StructuralOverlayProfile {
  const { subject, bundle, q02Intrinsic, q02Phase2 } = params;
  const entityId = `planet:${subject}`;
  const nss = bundle.k06Structural.natalStructuralSignature;

  const domProfile: PlanetaryDominanceProfile | undefined = nss.dominanceProfile.find(
    (d) => d.subject === subject || d.entityId === entityId
  );

  const criticalAsTarget: CriticalDependencyRecord[] = nss.criticalityProfile.filter(
    (c) => c.criticalTargetEntityId === entityId
  );
  const criticalAsSubject: CriticalDependencyRecord[] = nss.criticalityProfile.filter(
    (c) => c.subjectEntityId === entityId
  );

  const bottlenecksAsTarget: StructuralBottleneckRecord[] = nss.vulnerabilityProfile.bottlenecks.filter(
    (b) => b.targetEntityId === entityId
  );
  const bottlenecksAsLimiter: StructuralBottleneckRecord[] = nss.vulnerabilityProfile.bottlenecks.filter(
    (b) => b.limitingNodeEntityId === entityId
  );

  const constraints: StructuralConstraintRecord[] = nss.vulnerabilityProfile.constraints.filter(
    (c) => c.targetEntityId === entityId
  );
  const reinforcements: StructuralReinforcementRecord[] = nss.robustnessProfile.reinforcementRecords.filter(
    (r) => r.targetEntityId === entityId
  );
  const redundancies: RedundancyPathwayRecord[] = nss.resilienceProfile.redundancyPathways.filter(
    (p) => p.sourceEntityId === entityId || p.targetEntityId === entityId
  );

  const structuralFindings: StructuralFinding[] = bundle.k06Structural.findings.filter(
    (f) =>
      f.primaryEntities.some((e) => matchesSubject(e, subject)) ||
      f.relatedEntities.some((e) => matchesSubject(e, subject))
  );

  const s15Changes = nss.robustnessProfile.sensitivity.scenarios.reduce((acc, sc) => {
    const hits = sc.classificationChanges.filter((c) => matchesSubject(c.entity, subject)).length;
    return acc + hits;
  }, 0);

  const k03Func = bundle.k03Authority.functionalOrientationProfiles[subject];
  const k03Enrich = bundle.k03Authority.planetaryAuthorityEnrichment[subject];
  const k03CearIds = k03Func?.cearRecordIds ?? [];

  // Condition signals (only from classical planets when available)
  const isClassical = (Q02_CLASSICAL_PLANETS as readonly string[]).includes(subject);
  const cPlanet = isClassical ? (subject as Q02ClassicalPlanet) : null;
  const pInt = cPlanet && q02Intrinsic ? q02Intrinsic.byPlanet[cPlanet] : null;
  const d4 = cPlanet && q02Phase2 ? q02Phase2.phD04ByPlanet[cPlanet] : null;
  const d5 = cPlanet && q02Phase2 ? q02Phase2.phD05ByPlanet[cPlanet] : null;
  const ch = cPlanet && q02Phase2 ? q02Phase2.competingInfluencesByPlanet[cPlanet] : null;

  const hasStrongHealth = Boolean(
    pInt &&
      (pInt.intrinsicCapacity.shadbala.bphs6_5Evaluation.meetsThreshold === true ||
        d5?.d1Summary.qualitativeClass === 'favourable')
  );
  const hasConstrainedHealth = Boolean(
    pInt &&
      (pInt.intrinsicCapacity.shadbala.bphs6_5Evaluation.meetsThreshold === false ||
        pInt.operatingCondition.combustion.isCombust === true ||
        d5?.d1Summary.qualitativeClass === 'constrained' ||
        (ch && ch.constrainingChannels.length > ch.supportingChannels.length))
  );

  const topDispositionalHubs = new Set(
    nss.authorityDistribution.flatMap((a) => a.topHubEntityIds)
  );
  const inLagneshaOrAnchor =
    Boolean(k03Func?.lagnesha) ||
    nss.foundationalProfile.components.lagnesh.entities.some((e) => matchesSubject(e, subject));

  // Derive the 6 §42 overlay tags
  const healthyButPeripheralActive =
    Boolean(domProfile?.peripheralHighHealthFlag) ||
    (hasStrongHealth && (domProfile?.activeDominanceAxesCount ?? 0) <= 1 && !inLagneshaOrAnchor);

  const structuralAnchorActive =
    inLagneshaOrAnchor ||
    (domProfile?.activeDominanceAxesCount ?? 0) >= 2 ||
    topDispositionalHubs.has(entityId) ||
    criticalAsTarget.some((c) => c.counterfactualReachabilityDrop > 0 || c.isMandatoryDominator);

  const criticalDependencyActive =
    criticalAsTarget.length > 0 || bottlenecksAsLimiter.length > 0;

  const hasHighAuthority = Boolean(
    k03Func?.lagnesha ||
      k03Func?.yogakaraka ||
      k03Func?.functionalBenefic ||
      (k03Func?.directHouseLordships.ruledHouses.length ?? 0) > 0 &&
        (k03Func.authorityClassification === 'AC1' || k03Func.authorityClassification === 'AC2')
  );
  const highAuthConstrainedActive = hasHighAuthority && hasConstrainedHealth;

  const concentratedExposureActive =
    criticalAsSubject.some((c) => c.dependencyClass === 'unique' || c.alternativeDisjointPaths <= 1) ||
    bottlenecksAsTarget.some((b) => b.alternativePathways.length === 0) ||
    constraints.some((c) => c.scope === 'dependency') ||
    redundancies.some((r) => r.classification === 'single_mandatory_route');

  const alternativeSupportActive =
    redundancies.some((r) => r.classification === 'independent_redundant_routes' || r.vertexDisjointPathCount >= 2) ||
    reinforcements.length > 0 ||
    (d4?.parivartanaPartners.length ?? 0) > 0 ||
    nss.resilienceProfile.domainResilience.some(
      (dr) =>
        dr.resilienceAssessment === 'multi_channel_resilient' &&
        dr.supportingPathways.some((sp) => matchesSubject(sp, subject))
    );

  const tagDetails: Record<Q02K06OverlayTag, Q02K06OverlayTagRecord> = {
    healthy_but_peripheral: {
      tag: 'healthy_but_peripheral',
      active: healthyButPeripheralActive,
      rationale: healthyButPeripheralActive
        ? `${subject} shows healthy intrinsic condition with peripheral structural dominance (activeAxes=${domProfile?.activeDominanceAxesCount ?? 0}).`
        : `${subject} is not classified as healthy-but-peripheral.`,
      k06RecordRefs: domProfile ? [domProfile.entityId] : [],
      k03AuthorityRefs: [],
    },
    structural_anchor: {
      tag: 'structural_anchor',
      active: structuralAnchorActive,
      rationale: structuralAnchorActive
        ? `${subject} acts as a chart structural anchor (Lagnesha/top hub/multi-axis dominance/critical target).`
        : `${subject} is not a primary structural anchor.`,
      k06RecordRefs: dedupeStrings([
        ...criticalAsTarget.map((c) => c.recordId),
        ...structuralFindings.map((f) => f.id),
      ]),
      k03AuthorityRefs: k03CearIds,
    },
    critical_dependency: {
      tag: 'critical_dependency',
      active: criticalDependencyActive,
      rationale: criticalDependencyActive
        ? `${subject} is a critical structural dependency or limiting node for downstream entities (${criticalAsTarget.length} critical targets, ${bottlenecksAsLimiter.length} bottleneck limiters).`
        : `${subject} has no downstream critical-dependency target records.`,
      k06RecordRefs: dedupeStrings([
        ...criticalAsTarget.map((c) => c.recordId),
        ...bottlenecksAsLimiter.map((b) => b.bottleneckId),
      ]),
      k03AuthorityRefs: [],
    },
    high_authority_with_constrained_condition: {
      tag: 'high_authority_with_constrained_condition',
      active: highAuthConstrainedActive,
      rationale: highAuthConstrainedActive
        ? `${subject} holds contextual K03 functional authority (${k03Func?.role ?? 'authority'}) while its health profile exhibits constraint; authority never boosts PHI.`
        : `${subject} does not pair high contextual K03 authority with a constrained PHI condition.`,
      k06RecordRefs: domProfile ? [domProfile.entityId] : [],
      k03AuthorityRefs: k03CearIds,
    },
    concentrated_dependency_exposure: {
      tag: 'concentrated_dependency_exposure',
      active: concentratedExposureActive,
      rationale: concentratedExposureActive
        ? `${subject} exhibits concentrated dependency exposure (unique/mandatory route or unbuffered structural bottleneck).`
        : `${subject} does not show concentrated dependency exposure.`,
      k06RecordRefs: dedupeStrings([
        ...criticalAsSubject.map((c) => c.recordId),
        ...bottlenecksAsTarget.map((b) => b.bottleneckId),
        ...constraints.map((c) => c.constraintId),
      ]),
      k03AuthorityRefs: [],
    },
    alternative_support_pathways: {
      tag: 'alternative_support_pathways',
      active: alternativeSupportActive,
      rationale: alternativeSupportActive
        ? `${subject} benefits from alternative or reinforcing pathways (disjoint redundancy, Parivartana, or K06 reinforcement).`
        : `${subject} has no alternative/redundant support pathways detected.`,
      k06RecordRefs: dedupeStrings([
        ...reinforcements.map((r) => r.reinforcementId),
        ...redundancies.map((r) => `${r.sourceEntityId}->${r.targetEntityId}`),
      ]),
      k03AuthorityRefs: [],
    },
  };

  const activeTags = Q02_K06_OVERLAY_TAGS.filter((t) => tagDetails[t].active);

  return {
    subject,
    entityId,
    activeTags,
    tagDetails,
    dominanceAxesSummary: domProfile
      ? {
          activeDominanceAxesCount: domProfile.activeDominanceAxesCount,
          peripheralHighHealthFlag: domProfile.peripheralHighHealthFlag,
          weakCentralHubFlag: domProfile.weakCentralHubFlag,
        }
      : null,
    criticalDependenciesAsTarget: criticalAsTarget.map((c) => ({
      recordId: c.recordId,
      dependentSubjectEntityId: c.subjectEntityId,
      dependencyClass: c.dependencyClass,
      counterfactualReachabilityDrop: c.counterfactualReachabilityDrop,
      isMandatoryDominator: c.isMandatoryDominator,
    })),
    bottlenecksAsTargetOrLimiter: [
      ...bottlenecksAsTarget.map((b) => ({
        bottleneckId: b.bottleneckId,
        bottleneckType: b.bottleneckType,
        role: 'target' as const,
        limitingFactor: b.limitingFactor,
      })),
      ...bottlenecksAsLimiter.map((b) => ({
        bottleneckId: b.bottleneckId,
        bottleneckType: b.bottleneckType,
        role: 'limiting_node' as const,
        limitingFactor: b.limitingFactor,
      })),
    ],
    structuralConstraints: constraints.map((c) => ({
      constraintId: c.constraintId,
      scope: c.scope,
      sourceLimitation: c.sourceLimitation,
      exposureMechanism: c.exposureMechanism,
    })),
    structuralReinforcements: reinforcements.map((r) => ({
      reinforcementId: r.reinforcementId,
      category: r.category,
      propositionScope: r.propositionScope,
    })),
    redundancyPathways: redundancies.map((r) => ({
      sourceEntityId: r.sourceEntityId,
      targetEntityId: r.targetEntityId,
      classification: r.classification,
      vertexDisjointPathCount: r.vertexDisjointPathCount,
      edgeDisjointPathCount: r.edgeDisjointPathCount,
    })),
    s15SensitivityChangesForSubject: s15Changes,
    k03AuthoritySnapshot: k03Func
      ? {
          functionalRole: k03Func.role,
          yogakaraka: k03Func.yogakaraka,
          lagnesha: k03Func.lagnesha,
          ruledHouses: [...k03Func.directHouseLordships.ruledHouses],
          overallDiagnosticClassification:
            k03Enrich?.overallHighestClassification ?? null,
        }
      : null,
    structuralFindingsRefs: structuralFindings.map((f) => f.id),
    structuralImportanceDoesNotMutatePhi: true,
    authorityWeightMultiplierBlocked: true,
    readOnlyCrossProduct: true,
    empiricalStatus: 'not_validated',
  };
}

// ============================================================================
// 5. §43 K07 Conflict & Reconciliation Bridge
// ============================================================================

export function classifyCirToQ02BridgeCategory(
  cir: ConflictIntelligenceRecord
): Q02K07BridgeCategory {
  const fams = new Set<string>([cir.primaryConflictFamily, ...cir.conflictFamilies]);
  const textHint = `${cir.propositionRef} ${cir.analyticalScope}`.toLowerCase();

  if (
    cir.nonAstrologicallyReconcilable ||
    fams.has('CF13') ||
    cir.relationshipClass === 'CR09'
  ) {
    return 'computational_discrepancies';
  }
  if (fams.has('CF11') || cir.relationshipClass === 'CR07') {
    return 'methodological_disagreements';
  }
  if (fams.has('CF05') || /divisional|d1.*d9|varga/.test(textHint)) {
    return 'cross_divisional_contrasts';
  }
  if (fams.has('CF08') || /modification|neecha_bhanga|cancellation|compensation/.test(textHint)) {
    return 'modification_conflicts';
  }
  if (fams.has('CF09') || /dependency|dispositor|cyclic/.test(textHint)) {
    return 'dependency_conflicts';
  }
  if (fams.has('CF03') || /intrinsic.*relational|relational.*contrast/.test(textHint)) {
    return 'intrinsic_relational_contrasts';
  }
  if (fams.has('CF02') || /positional.*quant|capacity.*integrity|dignity.*shadbala/.test(textHint)) {
    return 'positional_quantitative_contrasts';
  }
  return 'other_contextual_or_dimensional';
}

export function buildQ02K07BridgeForSubject(params: {
  subject: Q02ClassicalPlanet | Q02LunarNode;
  bundle: AnalyticalKernelK01ToK07Bundle;
}): Q02K07ConflictBridgeProfile {
  const { subject, bundle } = params;
  const k07 = bundle.k07Conflict;
  const rerByConflict = new Map<string, ReconciliationExecutionRecord>();
  for (const rer of k07.reconciliationExecutionRecords) {
    rerByConflict.set(rer.conflictRef, rer);
  }
  const stabilityByConflict = new Map<string, K07ConflictStabilityMatrixRow>();
  for (const row of k07.conflictStabilityMatrix.rows) {
    stabilityByConflict.set(row.conflictId, row);
  }

  const byCategory: Record<Q02K07BridgeCategory, Q02K07LinkedConflictEntry[]> = {
    positional_quantitative_contrasts: [],
    intrinsic_relational_contrasts: [],
    cross_divisional_contrasts: [],
    modification_conflicts: [],
    dependency_conflicts: [],
    methodological_disagreements: [],
    computational_discrepancies: [],
    other_contextual_or_dimensional: [],
  };
  const quarantinedComputationalIssues: Q02K07LinkedConflictEntry[] = [];
  const openIssues = new Set<string>();
  const activeNcsIds = new Set<string>();

  const matchingCirs = k07.cirRecords.filter((cir) =>
    cir.subjects.some((s) => matchesSubject(s, subject))
  );

  for (const cir of matchingCirs) {
    const cat = classifyCirToQ02BridgeCategory(cir);
    const rer = rerByConflict.get(cir.conflictId) ?? null;
    const stabRow = stabilityByConflict.get(cir.conflictId) ?? null;
    const ncsHits = k07.natalConflictSignature.activeFingerprintIds.filter((fpId) =>
      k07.natalConflictSignature.fingerprints[fpId].supportingConflictIds.includes(cir.conflictId)
    );
    for (const fp of ncsHits) activeNcsIds.add(fp);
    for (const ir of cir.issueRegisterRefs) openIssues.add(ir);

    const quarantined =
      cat === 'computational_discrepancies' || cir.nonAstrologicallyReconcilable;

    const entry: Q02K07LinkedConflictEntry = {
      conflictId: cir.conflictId,
      bridgeCategory: cat,
      primaryConflictFamily: cir.primaryConflictFamily,
      conflictFamilies: [...cir.conflictFamilies],
      relationshipClass: cir.relationshipClass,
      classificationSummary: cir.classificationSummary,
      propositionRef: cir.propositionRef,
      analyticalScope: cir.analyticalScope,
      detectionStatus: cir.detectionStatus,
      reconciliationStatus: cir.reconciliationStatus,
      robustnessStatus: cir.robustnessStatus,
      nonAstrologicallyReconcilable: cir.nonAstrologicallyReconcilable,
      quarantinedAsComputationalBug: quarantined,
      mechanismId: rer?.mechanismId ?? null,
      mechanismName: rer?.mechanismName ?? null,
      reconciliationExecutionId: rer?.id ?? null,
      intentionalNonResolution: rer?.intentionalNonResolution ?? null,
      reconciliationRationale: rer?.rationale ?? null,
      stabilityRow: stabRow
        ? {
            robustnessStatus: stabRow.robustnessStatus,
            sensitivityClasses: [...stabRow.sensitivityClasses],
            base: stabRow.base,
            minus5Min: stabRow.minus5Min,
            plus5Min: stabRow.plus5Min,
            altRule: stabRow.altRule,
          }
        : null,
      activeNcsFingerprintIds: ncsHits,
      supportingEvidenceIds: [...cir.supportingEvidenceIds],
      constrainingEvidenceIds: [...cir.constrainingEvidenceIds],
      issueRegisterRefs: [...cir.issueRegisterRefs],
    };

    byCategory[cat].push(entry);
    if (quarantined) {
      quarantinedComputationalIssues.push(entry);
    }
  }

  for (const fpId of k07.natalConflictSignature.activeFingerprintIds) {
    const fp = k07.natalConflictSignature.fingerprints[fpId];
    if (fp.primarySubjects.some((s) => matchesSubject(s, subject))) {
      activeNcsIds.add(fpId);
    }
  }

  return {
    subject,
    entityId: `planet:${subject}`,
    totalLinkedCirs: matchingCirs.length,
    byCategory,
    quarantinedComputationalIssues,
    activeNcsFingerprintsTouchingSubject: Array.from(activeNcsIds),
    openIssueRegisterRefs: Array.from(openIssues),
    neverAverageContradictions: true,
    neverAstroResolveComputationalBugs: true,
    empiricalStatus: 'not_validated',
  };
}

// ============================================================================
// 6. Unified Phase 3 §41–§43 Evaluator
// ============================================================================

export interface EvaluateQ02FingerprintsAndOverlaysParams {
  bundle: AnalyticalKernelK01ToK07Bundle;
  q02Intrinsic: Q02IntrinsicDimensionsEvaluationResult;
  q02Phase2: Q02Phase2RelationalAndModificationResult;
  nodalResult?: Q02NodalIntelligenceResult;
}

export function evaluateQ02FingerprintsAndOverlays(
  params: EvaluateQ02FingerprintsAndOverlaysParams
): Q02FingerprintsAndOverlaysResult {
  const { bundle, q02Intrinsic, q02Phase2 } = params;

  const fingerprintsByPlanet = {} as Record<
    Q02ClassicalPlanet,
    Q02PlanetaryHealthFingerprintProfile
  >;
  const k06OverlaysBySubject = {} as Record<
    Q02ClassicalPlanet | Q02LunarNode,
    Q02K06StructuralOverlayProfile
  >;
  const k07ConflictBridgeBySubject = {} as Record<
    Q02ClassicalPlanet | Q02LunarNode,
    Q02K07ConflictBridgeProfile
  >;

  for (const planet of Q02_CLASSICAL_PLANETS) {
    const snap = buildQ02FingerprintSnapshot({
      planet,
      q02Intrinsic,
      q02Phase2,
    });
    fingerprintsByPlanet[planet] = evaluateQ02FingerprintsFromSnapshot(snap);
    k06OverlaysBySubject[planet] = buildQ02K06OverlayForSubject({
      subject: planet,
      bundle,
      q02Intrinsic,
      q02Phase2,
    });
    k07ConflictBridgeBySubject[planet] = buildQ02K07BridgeForSubject({
      subject: planet,
      bundle,
    });
  }

  for (const node of ['Rahu', 'Ketu'] as const) {
    k06OverlaysBySubject[node] = buildQ02K06OverlayForSubject({
      subject: node,
      bundle,
    });
    k07ConflictBridgeBySubject[node] = buildQ02K07BridgeForSubject({
      subject: node,
      bundle,
    });
  }

  return {
    engineVersion: Q02_ENGINE_VERSION,
    phiIndexId: Q02_PHI_IMD_ID,
    fingerprintsByPlanet,
    k06OverlaysBySubject,
    k07ConflictBridgeBySubject,
    structuralImportanceDoesNotMutatePhi: true,
    neverAverageContradictions: true,
    neverAstroResolveComputationalBugs: true,
    empiricalStatus: 'not_validated',
  };
}
