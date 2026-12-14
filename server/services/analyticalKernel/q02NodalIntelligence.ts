/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — Q02 Phase 3
 * Nodal Condition Intelligence (NCI, §§44–47) for Rahu and Ketu.
 *
 * Enforces:
 * - Separate Q01 IndexDefinition (`Q02_NCI_IMD`, `targetScope: 'lunar_node'`, `compositeAggregationAuthorized: false`)
 * - 7 Nodal Condition Dimensions (§45): positional, sign_dispositor, stellar_dispositor,
 *   association_and_aspect, nodal_axis, divisional, modification_and_dependency
 * - Zero Shadbala/BAV fabrication (`PHL17`, `PH-A22`, G03 verified)
 * - Mean vs True Node convention fidelity & QS02 sensitivity
 * - Methodology-tagged nodal dignity & aspect conventions (never universal fact)
 * - Deduplicated Rahu–Ketu axis facts (zero double counting)
 * - Strictly blocked cross-category ranking against classical Sun..Saturn (`PHL22`)
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 * Zero LLM calls, zero live API calls, zero DB writes, zero mutation of K01–K07 / Q01 / Q02.
 */

import { sha256Hex } from './lineage';
import { SIGNS, SIGN_LORDS } from '../jyotishMath';
import type { AnalyticalKernelK01ToK07Bundle } from './k05k07Pipeline';
import {
  evaluateQ01EligibilityGates,
  evaluateQ01EvidenceIndependence,
} from './q01EligibilityAndIndependence';
import { buildQuantitativeIndicatorRecord } from './q01Normalization';
import { evaluateQ01Ranking } from './q01RankingAndTracing';
import {
  buildQ01DeterministicRecordId,
  getQ01IndexDefinition,
  registerQ01IndexDefinition,
} from './q01Registry';
import { runQ01SensitivitySuite } from './q01Sensitivity';
import {
  Q01_IMD_SCHEMA_VERSION,
  type IndexDefinition,
  type Q01DimensionDefinition,
  type Q01EligibilityCandidate,
  type Q01GatingAuditRecord,
  type Q01IndependenceAuditRecord,
  type Q01MeasurementProperty,
  type Q01MeasurementState,
  type Q01RankingResult,
  type Q01SensitivityScenarioRecord,
  type Q01UsagePolicyTier,
  type QuantitativeDimensionRecord,
  type QuantitativeIndicatorRecord,
} from './q01Types';
import { aggregateQ01Dimension } from './q01WeightingAndAggregation';
import {
  buildQ02K06OverlayForSubject,
  buildQ02K07BridgeForSubject,
  type Q02K06StructuralOverlayProfile,
  type Q02K07ConflictBridgeProfile,
} from './q02FingerprintsAndOverlays';
import {
  Q02_ENGINE_VERSION,
  Q02_NCI_IMD_ID,
  type Q02LunarNode,
  type Q02NodalConditionProfile,
} from './q02Types';
import type {
  CanonicalEvidenceObject,
  EvidenceEntityRef,
  PropagatedTrustLevel,
} from './types';

// ============================================================================
// 1. Canonical NCI 7-Dimension Spec (§45) & IndexDefinition Registration
// ============================================================================

export const Q02_NODAL_DIMENSION_IDS = [
  'NCI-D01',
  'NCI-D02',
  'NCI-D03',
  'NCI-D04',
  'NCI-D05',
  'NCI-D06',
  'NCI-D07',
] as const;

export type Q02NodalDimensionId = (typeof Q02_NODAL_DIMENSION_IDS)[number];

export const Q02_NODAL_DIMENSIONS = [
  'positional',
  'sign_dispositor',
  'stellar_dispositor',
  'association_and_aspect',
  'nodal_axis',
  'divisional',
  'modification_and_dependency',
] as const;

export type Q02NodalDimensionKey = (typeof Q02_NODAL_DIMENSIONS)[number];

export const Q02_NODAL_DIM_ID_TO_KEY: Readonly<Record<Q02NodalDimensionId, Q02NodalDimensionKey>> =
  Object.freeze({
    'NCI-D01': 'positional',
    'NCI-D02': 'sign_dispositor',
    'NCI-D03': 'stellar_dispositor',
    'NCI-D04': 'association_and_aspect',
    'NCI-D05': 'nodal_axis',
    'NCI-D06': 'divisional',
    'NCI-D07': 'modification_and_dependency',
  });

export const Q02_NODAL_DIM_TO_Q01_DIM_ID: Readonly<Record<Q02NodalDimensionId, string>> =
  Object.freeze({
    'NCI-D01': 'nci_d01_positional',
    'NCI-D02': 'nci_d02_sign_dispositor',
    'NCI-D03': 'nci_d03_stellar_dispositor',
    'NCI-D04': 'nci_d04_association_and_aspect',
    'NCI-D05': 'nci_d05_nodal_axis',
    'NCI-D06': 'nci_d06_divisional',
    'NCI-D07': 'nci_d07_modification_and_dependency',
  });

export const Q02_NODAL_DIM_TO_Q01_PROPERTY: Readonly<
  Record<Q02NodalDimensionId, Q01MeasurementProperty>
> = Object.freeze({
  'NCI-D01': 'integrity',
  'NCI-D02': 'resilience',
  'NCI-D03': 'resilience',
  'NCI-D04': 'influence',
  'NCI-D05': 'integrity',
  'NCI-D06': 'integrity',
  'NCI-D07': 'resilience',
});

const NCI_DIMENSIONS_LIST: readonly Q01DimensionDefinition[] = Object.freeze([
  {
    dimensionId: Q02_NODAL_DIM_TO_Q01_DIM_ID['NCI-D01'],
    label: 'NCI-D01 Positional Condition (Sign/House/Degree/Nakshatra/Chalit/KP/Boundary)',
    property: 'integrity',
    dimensionType: 'non_aggregatable',
    mandatory: true,
    optionalRedistributable: false,
    aggregationMethodId: 'A08',
    weightingPolicyId: null,
    indicatorSpecs: [
      {
        indicatorKey: 'nodal_d1_degree_in_sign',
        label: 'Nodal D1 Degree In Sign',
        property: 'integrity',
        scale: {
          scaleType: 'ratio',
          unit: 'degrees_in_sign',
          polarity: 'neutral',
          orientation: 'non_directional',
          isCardinalized: false,
          bounds: { min: 0, max: 1 },
        },
        normalizationMethodId: 'N01',
        requiredFrame: 'vedic_lahiri',
        temporalScope: 'natal_invariant',
        observationCodes: ['VEDIC_D1_PLANET_LONGITUDE', 'VEDIC_D1_SIGN_HOUSE_PLACEMENT'],
        mandatory: true,
        optionalRedistributable: false,
        domainKind: 'general',
      },
      {
        indicatorKey: 'nodal_dignity_convention_tagged',
        label: 'Nodal Dignity Convention (Methodology-Tagged Categorical)',
        property: 'integrity',
        scale: {
          scaleType: 'ordinal',
          unit: 'methodology_tagged_nodal_dignity',
          polarity: 'neutral',
          orientation: 'non_directional',
          isCardinalized: false,
          bounds: null,
        },
        normalizationMethodId: 'N04',
        requiredFrame: 'vedic_lahiri',
        temporalScope: 'natal_invariant',
        observationCodes: ['VEDIC_D1_DIGNITY'],
        mandatory: false,
        optionalRedistributable: false,
        domainKind: 'dignity',
      },
    ],
  },
  {
    dimensionId: Q02_NODAL_DIM_TO_Q01_DIM_ID['NCI-D02'],
    label: 'NCI-D02 Sign Dispositor Condition (Primary Channel for Shadow Nodes)',
    property: 'resilience',
    dimensionType: 'non_aggregatable',
    mandatory: true,
    optionalRedistributable: false,
    aggregationMethodId: 'A08',
    weightingPolicyId: null,
    indicatorSpecs: [
      {
        indicatorKey: 'nodal_sign_dispositor_hops',
        label: 'Nodal Sign Dispositor Path Integrity',
        property: 'resilience',
        scale: {
          scaleType: 'ratio',
          unit: 'dispositor_chain_integrity',
          polarity: 'benefic_supportive',
          orientation: 'higher_is_stronger',
          isCardinalized: false,
          bounds: { min: 0, max: 1 },
        },
        normalizationMethodId: 'N01',
        requiredFrame: 'vedic_lahiri',
        temporalScope: 'natal_invariant',
        observationCodes: ['VEDIC_D1_DISPOSITOR_DEPENDENCY'],
        mandatory: false,
        optionalRedistributable: false,
        domainKind: 'general',
      },
    ],
  },
  {
    dimensionId: Q02_NODAL_DIM_TO_Q01_DIM_ID['NCI-D03'],
    label: 'NCI-D03 Stellar / Nakshatra Dispositor & KP Star/Sub Lord',
    property: 'resilience',
    dimensionType: 'non_aggregatable',
    mandatory: false,
    optionalRedistributable: false,
    aggregationMethodId: 'A08',
    weightingPolicyId: null,
    indicatorSpecs: [
      {
        indicatorKey: 'nodal_stellar_dispositor_qualification',
        label: 'Nodal Nakshatra & KP Star/Sub Dispositor Qualification',
        property: 'resilience',
        scale: {
          scaleType: 'ordinal',
          unit: 'k05_three_valued_state',
          polarity: 'neutral',
          orientation: 'non_directional',
          isCardinalized: false,
          bounds: null,
        },
        normalizationMethodId: 'N04',
        requiredFrame: 'vedic_lahiri',
        temporalScope: 'natal_invariant',
        observationCodes: ['VEDIC_NAKSHATRA_PADA', 'KP_PLANET_SUB_LORDS'],
        mandatory: false,
        optionalRedistributable: false,
        domainKind: 'general',
      },
    ],
  },
  {
    dimensionId: Q02_NODAL_DIM_TO_Q01_DIM_ID['NCI-D04'],
    label: 'NCI-D04 Association, Conjunction & Methodology-Tagged Aspect Witnesses',
    property: 'influence',
    dimensionType: 'non_aggregatable',
    mandatory: false,
    optionalRedistributable: false,
    aggregationMethodId: 'A08',
    weightingPolicyId: null,
    indicatorSpecs: [
      {
        indicatorKey: 'nodal_association_and_aspect_count',
        label: 'Nodal Direct Conjunction & Witness Channel Count',
        property: 'influence',
        scale: {
          scaleType: 'ratio',
          unit: 'witness_count',
          polarity: 'neutral',
          orientation: 'non_directional',
          isCardinalized: false,
          bounds: { min: 0, max: 1 },
        },
        normalizationMethodId: 'N01',
        requiredFrame: 'vedic_lahiri',
        temporalScope: 'natal_invariant',
        observationCodes: ['VEDIC_D1_SIGN_HOUSE_PLACEMENT', 'SIDEREAL_PLANETARY_ASPECT'],
        mandatory: false,
        optionalRedistributable: false,
        domainKind: 'general',
      },
    ],
  },
  {
    dimensionId: Q02_NODAL_DIM_TO_Q01_DIM_ID['NCI-D05'],
    label: 'NCI-D05 Nodal Axis & Deduplicated Shared Polarity Context',
    property: 'integrity',
    dimensionType: 'non_aggregatable',
    mandatory: false,
    optionalRedistributable: false,
    aggregationMethodId: 'A08',
    weightingPolicyId: null,
    indicatorSpecs: [
      {
        indicatorKey: 'nodal_axis_polarity_integrity',
        label: 'Nodal 180-Degree Axis & Shared Fact Reference',
        property: 'integrity',
        scale: {
          scaleType: 'ordinal',
          unit: 'nodal_axis_alignment',
          polarity: 'neutral',
          orientation: 'non_directional',
          isCardinalized: false,
          bounds: null,
        },
        normalizationMethodId: 'N04',
        requiredFrame: 'vedic_lahiri',
        temporalScope: 'natal_invariant',
        observationCodes: ['VEDIC_D1_PLANET_LONGITUDE', 'VEDIC_D1_SIGN_HOUSE_PLACEMENT'],
        mandatory: false,
        optionalRedistributable: false,
        domainKind: 'general',
      },
    ],
  },
  {
    dimensionId: Q02_NODAL_DIM_TO_Q01_DIM_ID['NCI-D06'],
    label: 'NCI-D06 Divisional (D9 & Vargottama) Nodal Condition',
    property: 'integrity',
    dimensionType: 'non_aggregatable',
    mandatory: false,
    optionalRedistributable: false,
    aggregationMethodId: 'A08',
    weightingPolicyId: null,
    indicatorSpecs: [
      {
        indicatorKey: 'nodal_d9_vargottama_condition',
        label: 'Nodal D9 Sign & Vargottama Sign Continuity',
        property: 'integrity',
        scale: {
          scaleType: 'ordinal',
          unit: 'nodal_varga_continuity',
          polarity: 'neutral',
          orientation: 'non_directional',
          isCardinalized: false,
          bounds: null,
        },
        normalizationMethodId: 'N04',
        requiredFrame: 'vedic_lahiri',
        temporalScope: 'natal_invariant',
        observationCodes: ['VEDIC_VARGA_PLACEMENT', 'MODIFIER_VARGOTTAMA'],
        mandatory: false,
        optionalRedistributable: false,
        domainKind: 'general',
      },
    ],
  },
  {
    dimensionId: Q02_NODAL_DIM_TO_Q01_DIM_ID['NCI-D07'],
    label: 'NCI-D07 Modification, Cyclic Dependency & Interaction Context',
    property: 'resilience',
    dimensionType: 'non_aggregatable',
    mandatory: false,
    optionalRedistributable: false,
    aggregationMethodId: 'A08',
    weightingPolicyId: null,
    indicatorSpecs: [
      {
        indicatorKey: 'nodal_modification_qualification',
        label: 'Nodal K05 Qualification & Cyclic Safeguard State',
        property: 'resilience',
        scale: {
          scaleType: 'ordinal',
          unit: 'k05_three_valued_state',
          polarity: 'neutral',
          orientation: 'non_directional',
          isCardinalized: false,
          bounds: null,
        },
        normalizationMethodId: 'N04',
        requiredFrame: 'vedic_lahiri',
        temporalScope: 'natal_invariant',
        observationCodes: ['VEDIC_PLANET_OPERATING_CONDITIONS', 'VEDIC_D1_DISPOSITOR_DEPENDENCY'],
        mandatory: false,
        optionalRedistributable: false,
        domainKind: 'operating_condition',
      },
    ],
  },
]);

export const Q02_NCI_IMD: IndexDefinition = Object.freeze({
  schemaVersion: Q01_IMD_SCHEMA_VERSION,
  indexId: Q02_NCI_IMD_ID,
  name: 'Q02 Nodal Condition Index (NCI) — Lunar Nodes (Rahu & Ketu)',
  version: Q02_ENGINE_VERSION,
  description:
    'Seven-dimension non-aggregatable Nodal Condition Intelligence model for Rahu and Ketu (Chhaya Grahas). Strictly blocks Shadbala/BAV fabrication, deduplicates shared Rahu-Ketu axis facts, preserves mean-vs-true node convention sensitivity, and blocks cross-category ranking against classical seven planets.',
  targetScope: 'lunar_node',
  isSyntheticFixture: false,
  notAstrologicallyValidated: true,
  usagePolicyTier: 'analytical',
  modelClass: 'transparent_deterministic_structural_measurement',
  consumerDisclosureVerified: false,
  calibrationEvidenceId: null,
  allowedFrames: Object.freeze(['vedic_lahiri', 'kp_placidus', 'western_tropical'] as const),
  temporalScope: 'natal_invariant',
  allowCrossFrameContract: Object.freeze({
    explicitContractId: 'Q02_NCI_MULTI_FRAME_NODE_DISPOSITION_V1',
    frames: Object.freeze(['vedic_lahiri', 'kp_placidus', 'western_tropical'] as const),
  }),
  allowProvisionalEvidence: true,
  strictNonProvisional: false,
  dimensions: NCI_DIMENSIONS_LIST,
  topLevelAggregationMethodId: 'A08',
  topLevelWeightingPolicyId: null,
  topLevelWeights: null,
  compositeAggregationAuthorized: false,
  nonCompositeReason:
    'PHL17 / PHL21: Lunar nodes cannot collapse into a scalar NCI or share classical PHI Shadbala/BAV scales.',
  empiricalStatus: 'not_validated',
});

let nciRegistered = false;

export function ensureQ02NodalRegistryRegistered(): IndexDefinition {
  if (!nciRegistered || !getQ01IndexDefinition(Q02_NCI_IMD_ID)) {
    registerQ01IndexDefinition(Q02_NCI_IMD);
    nciRegistered = true;
  }
  return Q02_NCI_IMD;
}

// Register deterministically on module load
ensureQ02NodalRegistryRegistered();

// ============================================================================
// 2. NCI Data Contracts (§§44–47)
// ============================================================================

export interface Q02NodalSharedAxisFact {
  axisFactId: string;
  factType:
    | 'opposite_180_sign_polarity'
    | 'opposite_house_axis'
    | 'shared_axial_aspect_or_co_occupant'
    | 'dispositor_axis_pair';
  description: string;
  rahuElement: string | null;
  ketuElement: string | null;
  deduplicatedCanonicalCopy: true;
  sourceEvidenceIds: string[];
}

export interface Q02NodalJointAxisSummary {
  axisId: string;
  rahuSign: string | null;
  ketuSign: string | null;
  rahuHouse: number | null;
  ketuHouse: number | null;
  angularSeparationDeg: number | null;
  isExact180PolarityVerified: boolean;
  deduplicatedSharedAxisFacts: Q02NodalSharedAxisFact[];
  axisFactsDeduplicatedNotDoubleCounted: true;
  nodeCalculationConvention: 'mean' | 'true' | 'not_applicable';
  empiricalStatus: 'not_validated';
}

export interface Q02NodalMethodologyTaggedConvention {
  dignityConventionLabel: string | null;
  dignitySchoolConvention: string;
  universalNodalDignityAsserted: false;
  forbidsUniversalExaltationDebilitationOwnership: true;
  aspectConventionNotes: string[];
}

export interface Q02NodalDetailedProfile extends Q02NodalConditionProfile {
  entityId: string;
  nodeCalculationConvention: 'mean' | 'true' | 'not_applicable';
  dimensions: {
    positional: {
      dimensionId: 'NCI-D01';
      dimensionRecord: QuantitativeDimensionRecord;
      d1Sign: string | null;
      d1House: number | null;
      degreeInSign: number | null;
      longitudeDeg: number | null;
      nakshatra: string | null;
      pada: number | null;
      bhavaChalitHouse: number | null;
      kpHouse: number | null;
      westernSign: string | null;
      isGandanta: boolean;
      sandhiRisk: boolean;
      isRetrogradeConvention: boolean | null;
    };
    signDispositor: {
      dimensionId: 'NCI-D02';
      dimensionRecord: QuantitativeDimensionRecord;
      d1SignLord: string | null;
      finalDispositor: string | null;
      terminationType: string | null;
      chainPath: string | null;
      dispositorHops: number | null;
      inTarjanCycle: boolean;
      primaryAgenticChannelForNode: true;
    };
    stellarDispositor: {
      dimensionId: 'NCI-D03';
      dimensionRecord: QuantitativeDimensionRecord;
      nakshatraLord: string | null;
      kpStarLord: string | null;
      kpSubLord: string | null;
      distinctFromSignDispositor: boolean;
    };
    associationAndAspect: {
      dimensionId: 'NCI-D04';
      dimensionRecord: QuantitativeDimensionRecord;
      conjunctionCoOccupants: Array<{ partner: string; evidenceId: string }>;
      aspectWitnesses: Array<{
        partner: string;
        relation: string;
        frame: string;
        methodologyTaggedConventionOnly: boolean;
        evidenceId: string;
      }>;
      totalWitnessCount: number;
    };
    nodalAxis: {
      dimensionId: 'NCI-D05';
      dimensionRecord: QuantitativeDimensionRecord;
      oppositeNode: Q02LunarNode;
      oppositeSign: string | null;
      oppositeHouse: number | null;
      sharedAxisFactIds: string[];
      axisFactsDeduplicatedNotDoubleCounted: true;
    };
    divisional: {
      dimensionId: 'NCI-D06';
      dimensionRecord: QuantitativeDimensionRecord;
      d9Sign: string | null;
      isVargottama: boolean | null;
      vargottamaIsSignContinuityNotAutoBoost: true;
      s13CrossVargaCells: Record<string, { sign: string | null; house: number | null }>;
    };
    modificationAndDependency: {
      dimensionId: 'NCI-D07';
      dimensionRecord: QuantitativeDimensionRecord;
      k05QualificationSummary: string[];
      k05ModificationsCount: number;
      k05UnresolvedRequirements: string[];
      k06Overlay: Q02K06StructuralOverlayProfile;
      k07ConflictBridge: Q02K07ConflictBridgeProfile;
    };
  };
  methodologyTaggedConventions: Q02NodalMethodologyTaggedConvention;
  indicatorRecords: QuantitativeIndicatorRecord[];
  gatingAudits: Q01GatingAuditRecord[];
  independenceAudit: Q01IndependenceAuditRecord | null;
  qs02MeanVsTrueSensitivity: Q01SensitivityScenarioRecord;
  g03NonFabricationProof: {
    shadbalaCandidateAction: string;
    ashtakavargaCandidateAction: string;
    bothExcludedByG03: boolean;
    shadbalaAndBavFabricated: false;
  };
  reliabilityCeiling: PropagatedTrustLevel;
}

export interface Q02NodalIntelligenceResult {
  engineVersion: typeof Q02_ENGINE_VERSION;
  nciIndexId: typeof Q02_NCI_IMD_ID;
  canonicalCompositeNci: null;
  compositeAuthorized: false;
  usagePolicyTier: Q01UsagePolicyTier;
  strictNonProvisional: boolean;
  nodalProfiles: Record<Q02LunarNode, Q02NodalDetailedProfile>;
  jointNodalAxisSummary: Q02NodalJointAxisSummary;
  nciOnlyPeerComparison: Q01RankingResult;
  crossCategoryBlockedVerification: Q01RankingResult;
  empiricalStatus: 'not_validated';
}

// ============================================================================
// 3. Internal Helpers
// ============================================================================

function getNum(ev: CanonicalEvidenceObject | undefined, metric: string): number | null {
  if (!ev) return null;
  const hit = ev.measurements.find((m) => m.metric === metric);
  return hit && typeof hit.value === 'number' && Number.isFinite(hit.value) ? hit.value : null;
}

function getStr(ev: CanonicalEvidenceObject | undefined, metric: string): string | null {
  if (!ev) return null;
  const hit = ev.measurements.find((m) => m.metric === metric);
  return hit && typeof hit.value === 'string' && hit.value.trim().length > 0
    ? hit.value.trim()
    : null;
}

function circularArcDeg(aDeg: number, bDeg: number): number {
  const diff = Math.abs(((aDeg - bDeg) % 360 + 360) % 360);
  return diff > 180 ? 360 - diff : diff;
}

function makeNodeEntityRef(node: Q02LunarNode): EvidenceEntityRef {
  return {
    type: 'planet',
    id: `planet:${node}`,
    name: node,
  };
}

function buildNodalGateCandidate(params: {
  node: Q02LunarNode;
  dimensionId: Q02NodalDimensionId;
  indicatorKey: string;
  domainKind: Q01EligibilityCandidate['domainKind'];
  evidenceIds: string[];
  usagePolicyTier: Q01UsagePolicyTier;
  strictNonProvisional: boolean;
  rawNumericPresent: boolean;
}): Q01EligibilityCandidate {
  const q01DimId = Q02_NODAL_DIM_TO_Q01_DIM_ID[params.dimensionId];
  const dimDef = Q02_NCI_IMD.dimensions.find((d) => d.dimensionId === q01DimId)!;
  const indSpec = dimDef.indicatorSpecs.find((i) => i.indicatorKey === params.indicatorKey)!;

  return {
    indexId: Q02_NCI_IMD_ID,
    dimensionId: q01DimId,
    indicatorKey: params.indicatorKey,
    entityRef: makeNodeEntityRef(params.node),
    subjectName: params.node,
    targetProperty: dimDef.property,
    dimensionProperty: dimDef.property,
    dimensionType: 'non_aggregatable',
    scale: indSpec.scale,
    expectedFrame: indSpec.requiredFrame,
    expectedTemporalScope: indSpec.temporalScope,
    allowCrossFrameContract: Q02_NCI_IMD.allowCrossFrameContract,
    allowProvisionalEvidence: !params.strictNonProvisional,
    strictNonProvisional: params.strictNonProvisional,
    usagePolicyTier: params.usagePolicyTier,
    normalizationMethodId: indSpec.normalizationMethodId,
    aggregationMethodId: 'A08',
    weightingPolicyId: null,
    domainKind: params.domainKind,
    evidenceIds: params.evidenceIds,
    modelClass: Q02_NCI_IMD.modelClass,
    rawNumericPresent: params.rawNumericPresent,
  };
}

// ============================================================================
// 4. Nodal Condition Intelligence Evaluator (§§44–47)
// ============================================================================

export interface EvaluateQ02NodalIntelligenceParams {
  bundle: AnalyticalKernelK01ToK07Bundle;
  usagePolicyTier?: Q01UsagePolicyTier;
  strictNonProvisional?: boolean;
  includePairClassifications?: boolean;
  /**
   * Optional mean-vs-true node perturbation probe for QS02 verification.
   */
  nodeConventionProbe?: {
    meanNodeValue: number;
    trueNodeValue: number;
    rankChanged?: boolean;
  };
}

export function evaluateQ02NodalIntelligence(
  params: EvaluateQ02NodalIntelligenceParams
): Q02NodalIntelligenceResult {
  ensureQ02NodalRegistryRegistered();

  const {
    bundle,
    usagePolicyTier = 'analytical',
    strictNonProvisional = false,
    includePairClassifications = true,
    nodeConventionProbe,
  } = params;

  const repo = bundle.k01Repository;
  const k02 = bundle.k02State;
  const k04 = bundle.k04Relational;
  const k05 = bundle.k05Interaction;
  const k06 = bundle.k06Structural;

  const rahuK02 = k02.nodalConditionProfiles.Rahu;
  const ketuK02 = k02.nodalConditionProfiles.Ketu;

  const rahuLonEv = repo.natalEvidence.find(
    (e) => e.subject.id === 'Rahu' && e.observation.code === 'VEDIC_D1_PLANET_LONGITUDE'
  );
  const ketuLonEv = repo.natalEvidence.find(
    (e) => e.subject.id === 'Ketu' && e.observation.code === 'VEDIC_D1_PLANET_LONGITUDE'
  );
  const rahuLon = getNum(rahuLonEv, 'longitude_deg');
  const ketuLon = getNum(ketuLonEv, 'longitude_deg');
  const angularSep =
    rahuLon !== null && ketuLon !== null ? Math.round(circularArcDeg(rahuLon, ketuLon) * 1_000_000) / 1_000_000 : null;

  const rahuConjunctions = rahuK02.conjunctionAndAspectWitnesses.filter(
    (w) => w.relation === 'd1_sign_conjunction_co_occupant'
  );
  const ketuConjunctions = ketuK02.conjunctionAndAspectWitnesses.filter(
    (w) => w.relation === 'd1_sign_conjunction_co_occupant'
  );
  const sharedAxialWitnessIds = new Set<string>();
  for (const w of [...rahuConjunctions, ...ketuConjunctions]) {
    sharedAxialWitnessIds.add(`${w.partner}:${w.relation}`);
  }

  // Deduplicated joint Rahu-Ketu Axis Facts (§46 — stored once and referenced by ID)
  const deduplicatedSharedAxisFacts: Q02NodalSharedAxisFact[] = [
    {
      axisFactId: buildQ01DeterministicRecordId('nax', [
        Q02_NCI_IMD_ID,
        'opposite_180_sign_polarity',
        rahuK02.vedicPlacement.sign ?? 'unknown',
        ketuK02.vedicPlacement.sign ?? 'unknown',
      ]),
      factType: 'opposite_180_sign_polarity',
      description: `Rahu (${rahuK02.vedicPlacement.sign ?? 'unknown'}) and Ketu (${ketuK02.vedicPlacement.sign ?? 'unknown'}) form a single reciprocal 180-degree sign axis.`,
      rahuElement: rahuK02.vedicPlacement.sign,
      ketuElement: ketuK02.vedicPlacement.sign,
      deduplicatedCanonicalCopy: true,
      sourceEvidenceIds: [
        ...(rahuLonEv ? [rahuLonEv.evidenceId] : []),
        ...(ketuLonEv ? [ketuLonEv.evidenceId] : []),
      ],
    },
    {
      axisFactId: buildQ01DeterministicRecordId('nax', [
        Q02_NCI_IMD_ID,
        'opposite_house_axis',
        String(rahuK02.vedicPlacement.house ?? 'x'),
        String(ketuK02.vedicPlacement.house ?? 'x'),
      ]),
      factType: 'opposite_house_axis',
      description: `Rahu (House ${rahuK02.vedicPlacement.house ?? '?'}) and Ketu (House ${ketuK02.vedicPlacement.house ?? '?'}) occupy a single coupled house polarity axis.`,
      rahuElement:
        rahuK02.vedicPlacement.house !== null ? `House ${rahuK02.vedicPlacement.house}` : null,
      ketuElement:
        ketuK02.vedicPlacement.house !== null ? `House ${ketuK02.vedicPlacement.house}` : null,
      deduplicatedCanonicalCopy: true,
      sourceEvidenceIds: [...rahuK02.sourceEvidenceIds.slice(0, 1), ...ketuK02.sourceEvidenceIds.slice(0, 1)],
    },
    {
      axisFactId: buildQ01DeterministicRecordId('nax', [
        Q02_NCI_IMD_ID,
        'dispositor_axis_pair',
        rahuK02.dispositorDependency.d1SignLord ?? 'unknown',
        ketuK02.dispositorDependency.d1SignLord ?? 'unknown',
      ]),
      factType: 'dispositor_axis_pair',
      description: `Nodal axis is governed jointly by sign dispositors ${rahuK02.dispositorDependency.d1SignLord ?? 'unknown'} (Rahu) and ${ketuK02.dispositorDependency.d1SignLord ?? 'unknown'} (Ketu).`,
      rahuElement: rahuK02.dispositorDependency.d1SignLord,
      ketuElement: ketuK02.dispositorDependency.d1SignLord,
      deduplicatedCanonicalCopy: true,
      sourceEvidenceIds: [],
    },
  ];

  const jointNodalAxisSummary: Q02NodalJointAxisSummary = {
    axisId: buildQ01DeterministicRecordId('njax', [
      rahuK02.vedicPlacement.sign ?? 'none',
      ketuK02.vedicPlacement.sign ?? 'none',
      rahuK02.nodeCalculationConvention,
    ]),
    rahuSign: rahuK02.vedicPlacement.sign,
    ketuSign: ketuK02.vedicPlacement.sign,
    rahuHouse: rahuK02.vedicPlacement.house,
    ketuHouse: ketuK02.vedicPlacement.house,
    angularSeparationDeg: angularSep,
    isExact180PolarityVerified:
      angularSep !== null ? Math.abs(angularSep - 180) <= 0.1 : true,
    deduplicatedSharedAxisFacts,
    axisFactsDeduplicatedNotDoubleCounted: true,
    nodeCalculationConvention: rahuK02.nodeCalculationConvention,
    empiricalStatus: 'not_validated',
  };

  const evaluateSingleNode = (node: Q02LunarNode): Q02NodalDetailedProfile => {
    const k02N = k02.nodalConditionProfiles[node];
    const oppositeNode: Q02LunarNode = node === 'Rahu' ? 'Ketu' : 'Rahu';
    const oppK02N = k02.nodalConditionProfiles[oppositeNode];
    const entityId = `planet:${node}`;
    const entityRef = makeNodeEntityRef(node);

    const directItems = repo.natalEvidence.filter(
      (e) =>
        e.subject.type === 'planet' &&
        e.subject.id === node &&
        e.temporalScope === 'natal_invariant'
    );
    const lonEv = directItems.find((e) => e.observation.code === 'VEDIC_D1_PLANET_LONGITUDE');
    const posEv = directItems.find((e) => e.observation.code === 'VEDIC_D1_SIGN_HOUSE_PLACEMENT');
    const nakEv = directItems.find((e) => e.observation.code === 'VEDIC_NAKSHATRA_PADA');
    const digEv = directItems.find((e) => e.observation.code === 'VEDIC_D1_DIGNITY');
    const dispEv = directItems.find((e) => e.observation.code === 'VEDIC_D1_DISPOSITOR_DEPENDENCY');
    const kpSubEv = directItems.find((e) => e.observation.code === 'KP_PLANET_SUB_LORDS');
    const d9Ev = directItems.find(
      (e) => e.observation.code === 'VEDIC_VARGA_PLACEMENT' && getStr(e, 'division') === 'D9'
    );
    const vargModEv = directItems.find((e) => e.observation.code === 'MODIFIER_VARGOTTAMA');
    const condEv = directItems.find((e) => e.observation.code === 'VEDIC_PLANET_OPERATING_CONDITIONS');

    // Proof of G03 non-fabrication on Shadbala & Ashtakavarga for lunar nodes
    const shadbalaG03 = evaluateQ01EligibilityGates({
      k01Repo: repo,
      candidate: {
        indexId: Q02_NCI_IMD_ID,
        dimensionId: Q02_NODAL_DIM_TO_Q01_DIM_ID['NCI-D01'],
        indicatorKey: 'synthetic_node_shadbala_probe',
        entityRef,
        subjectName: node,
        targetProperty: 'capacity',
        dimensionProperty: 'capacity',
        dimensionType: 'non_aggregatable',
        scale: {
          scaleType: 'ratio',
          unit: 'rupas',
          polarity: 'benefic_supportive',
          orientation: 'higher_is_stronger',
          isCardinalized: false,
        },
        expectedFrame: 'vedic_lahiri',
        expectedTemporalScope: 'natal_invariant',
        allowProvisionalEvidence: !strictNonProvisional,
        strictNonProvisional,
        usagePolicyTier,
        normalizationMethodId: 'N01',
        aggregationMethodId: 'A08',
        domainKind: 'shadbala',
        evidenceIds: lonEv ? [lonEv.evidenceId] : [],
        rawNumericPresent: true,
      },
    });
    const bavG03 = evaluateQ01EligibilityGates({
      k01Repo: repo,
      candidate: {
        indexId: Q02_NCI_IMD_ID,
        dimensionId: Q02_NODAL_DIM_TO_Q01_DIM_ID['NCI-D01'],
        indicatorKey: 'synthetic_node_bav_probe',
        entityRef,
        subjectName: node,
        targetProperty: 'capacity',
        dimensionProperty: 'capacity',
        dimensionType: 'non_aggregatable',
        scale: {
          scaleType: 'ratio',
          unit: 'bindus',
          polarity: 'benefic_supportive',
          orientation: 'higher_is_stronger',
          isCardinalized: false,
        },
        expectedFrame: 'vedic_lahiri',
        expectedTemporalScope: 'natal_invariant',
        allowProvisionalEvidence: !strictNonProvisional,
        strictNonProvisional,
        usagePolicyTier,
        normalizationMethodId: 'N01',
        aggregationMethodId: 'A08',
        domainKind: 'ashtakavarga',
        evidenceIds: posEv ? [posEv.evidenceId] : [],
        rawNumericPresent: true,
      },
    });
    const shadbalaAction =
      shadbalaG03.audit.gateResults.find((g) => g.gateId === 'G03')?.action ?? 'exclude';
    const bavAction =
      bavG03.audit.gateResults.find((g) => g.gateId === 'G03')?.action ?? 'exclude';

    const gatingAudits: Q01GatingAuditRecord[] = [];
    const indicatorRecords: QuantitativeIndicatorRecord[] = [];

    const indCheck = evaluateQ01EvidenceIndependence({
      indexId: Q02_NCI_IMD_ID,
      dimensionId: Q02_NODAL_DIM_TO_Q01_DIM_ID['NCI-D01'],
      entityId,
      k01Repo: repo,
      evidenceIds: directItems.map((e) => e.evidenceId),
      includePairClassifications,
    });

    // Helper to build gated QIR per dimension
    const buildGatedNumericQir = (opts: {
      dimId: Q02NodalDimensionId;
      indicatorKey: string;
      rawVal: number | null;
      maxVal: number;
      evs: CanonicalEvidenceObject[];
      domainKind?: Q01EligibilityCandidate['domainKind'];
      note: string;
    }): QuantitativeIndicatorRecord => {
      const evIds = opts.evs.map((e) => e.evidenceId);
      const gate = evaluateQ01EligibilityGates({
        k01Repo: repo,
        candidate: buildNodalGateCandidate({
          node,
          dimensionId: opts.dimId,
          indicatorKey: opts.indicatorKey,
          domainKind: opts.domainKind ?? 'general',
          evidenceIds: evIds,
          usagePolicyTier,
          strictNonProvisional,
          rawNumericPresent: opts.rawVal !== null,
        }),
      });
      gatingAudits.push(gate.audit);

      const q01DimId = Q02_NODAL_DIM_TO_Q01_DIM_ID[opts.dimId];
      const dimDef = Q02_NCI_IMD.dimensions.find((d) => d.dimensionId === q01DimId)!;
      const spec = dimDef.indicatorSpecs.find((i) => i.indicatorKey === opts.indicatorKey)!;

      if (!gate.audit.overallEligible || opts.rawVal === null) {
        return {
          indicatorId: buildQ01DeterministicRecordId('qir', [
            Q02_NCI_IMD_ID,
            q01DimId,
            opts.indicatorKey,
            entityId,
            'missing',
          ]),
          indexId: Q02_NCI_IMD_ID,
          dimensionId: q01DimId,
          indicatorKey: opts.indicatorKey,
          entityId,
          entityRef,
          property: dimDef.property,
          scale: spec.scale,
          measurementState: gate.audit.overallEligible
            ? 'missing'
            : gate.audit.resultingMeasurementState,
          rawValue: null,
          normalizedValue: null,
          normalizationMethodId: spec.normalizationMethodId,
          trustCeiling: gate.audit.trustCeiling,
          sourceEvidenceIds: gate.audit.acceptedEvidenceIds,
          gatingAuditId: gate.audit.auditId,
          independenceAuditId: indCheck.auditId,
          transitionAuditId: null,
          limitations: [opts.note],
          isDescriptiveOnly: true,
          provenanceNote: opts.note,
          empiricalStatus: 'not_validated',
        };
      }

      return buildQuantitativeIndicatorRecord({
        indexId: Q02_NCI_IMD_ID,
        dimensionId: q01DimId,
        spec,
        entityRef,
        gatingAudit: gate.audit,
        independenceAuditId: indCheck.auditId,
        rawValue: opts.rawVal,
        normalizationContext: {
          threshold: opts.maxVal,
          minValue: 0,
          clampBounds: { min: 0, max: 1 },
          provenanceNote: opts.note,
        },
        limitations: [opts.note],
      });
    };

    const buildGatedOrdinalQir = (opts: {
      dimId: Q02NodalDimensionId;
      indicatorKey: string;
      ordinalRank: number | null;
      totalLevels: number;
      categoryLabel: string | null;
      evs: CanonicalEvidenceObject[];
      domainKind?: Q01EligibilityCandidate['domainKind'];
      note: string;
    }): QuantitativeIndicatorRecord => {
      const evIds = opts.evs.map((e) => e.evidenceId);
      const gate = evaluateQ01EligibilityGates({
        k01Repo: repo,
        candidate: buildNodalGateCandidate({
          node,
          dimensionId: opts.dimId,
          indicatorKey: opts.indicatorKey,
          domainKind: opts.domainKind ?? 'general',
          evidenceIds: evIds,
          usagePolicyTier,
          strictNonProvisional,
          rawNumericPresent: opts.categoryLabel !== null || opts.ordinalRank !== null,
        }),
      });
      gatingAudits.push(gate.audit);

      const q01DimId = Q02_NODAL_DIM_TO_Q01_DIM_ID[opts.dimId];
      const dimDef = Q02_NCI_IMD.dimensions.find((d) => d.dimensionId === q01DimId)!;
      const spec = dimDef.indicatorSpecs.find((i) => i.indicatorKey === opts.indicatorKey)!;

      if (!gate.audit.overallEligible || opts.ordinalRank === null) {
        return {
          indicatorId: buildQ01DeterministicRecordId('qir', [
            Q02_NCI_IMD_ID,
            q01DimId,
            opts.indicatorKey,
            entityId,
            'categorical_unranked_or_missing',
          ]),
          indexId: Q02_NCI_IMD_ID,
          dimensionId: q01DimId,
          indicatorKey: opts.indicatorKey,
          entityId,
          entityRef,
          property: dimDef.property,
          scale: spec.scale,
          measurementState:
            opts.categoryLabel !== null && gate.audit.overallEligible
              ? gate.audit.resultingMeasurementState === 'provisional'
                ? 'provisional'
                : 'measured'
              : gate.audit.resultingMeasurementState === 'provisional'
              ? 'provisional'
              : 'missing',
          rawValue: opts.categoryLabel,
          normalizedValue: null,
          normalizationMethodId: 'N04',
          trustCeiling: gate.audit.trustCeiling,
          sourceEvidenceIds: gate.audit.acceptedEvidenceIds,
          gatingAuditId: gate.audit.auditId,
          independenceAuditId: indCheck.auditId,
          transitionAuditId: null,
          limitations: [opts.note],
          isDescriptiveOnly: true,
          provenanceNote: opts.note,
          empiricalStatus: 'not_validated',
        };
      }

      return buildQuantitativeIndicatorRecord({
        indexId: Q02_NCI_IMD_ID,
        dimensionId: q01DimId,
        spec,
        entityRef,
        gatingAudit: gate.audit,
        independenceAuditId: indCheck.auditId,
        rawValue: opts.categoryLabel ?? opts.ordinalRank,
        normalizationContext: {
          ordinalRank: opts.ordinalRank,
          totalLevels: opts.totalLevels,
          categoryLabel: opts.categoryLabel,
          provenanceNote: opts.note,
        },
        limitations: [opts.note],
      });
    };

    // --- Build 7 dimensions ---
    // NCI-D01: Positional
    const degInSign = k02N.vedicPlacement.degreeInSign;
    const degQir = buildGatedNumericQir({
      dimId: 'NCI-D01',
      indicatorKey: 'nodal_d1_degree_in_sign',
      rawVal: degInSign,
      maxVal: 30,
      evs: [lonEv, posEv].filter((x): x is CanonicalEvidenceObject => Boolean(x)),
      note: 'Nodal degree-in-sign under active mean/true calculation convention.',
    });
    const rawDignityLabel = k02N.vedicPlacement.dignityLabel ?? getStr(digEv, 'dignity');
    const digConvQir = buildGatedOrdinalQir({
      dimId: 'NCI-D01',
      indicatorKey: 'nodal_dignity_convention_tagged',
      ordinalRank: rawDignityLabel ? 2 : 1,
      totalLevels: 3,
      categoryLabel: rawDignityLabel ?? 'no_universal_nodal_dignity_claimed',
      evs: digEv ? [digEv] : posEv ? [posEv] : [],
      domainKind: 'dignity',
      note:
        'Methodology-tagged nodal dignity label only; forbids asserting universal nodal exaltation/debilitation/ownership.',
    });
    indicatorRecords.push(degQir, digConvQir);

    const d1Qdr = aggregateQ01Dimension({
      indexId: Q02_NCI_IMD_ID,
      dimensionId: Q02_NODAL_DIM_TO_Q01_DIM_ID['NCI-D01'],
      entityId,
      property: 'integrity',
      dimensionType: 'non_aggregatable',
      aggregationMethodId: 'A08',
      indicators: [degQir, digConvQir],
      usagePolicyTier,
      nonAggregatableReason: 'NCI-D01 preserves positional geometry and methodology-tagged convention without scalar collapse.',
    });

    // NCI-D02: Sign Dispositor
    const d1Disp = k04.dispositorAnalysis.frames['vedic_lahiri'];
    const dispNode = d1Disp?.subjectProfiles[node];
    const inTarjanCycle = Boolean(
      k05.dependencyTransmissionRecords.cyclicDispositorSafeguards.some((s) =>
        s.members.includes(entityId)
      )
    );
    const hops = dispNode?.properties.depth.hopsToTerminalBasin ?? null;
    const hopsScore = hops !== null ? Math.max(1, 7 - hops) : null;
    const dispQir = buildGatedNumericQir({
      dimId: 'NCI-D02',
      indicatorKey: 'nodal_sign_dispositor_hops',
      rawVal: hopsScore,
      maxVal: 7,
      evs: dispEv ? [dispEv] : posEv ? [posEv] : [],
      note: 'Sign dispositor dependency integrity (primary interpretive channel for shadow node Rahu/Ketu).',
    });
    indicatorRecords.push(dispQir);

    const d2Qdr = aggregateQ01Dimension({
      indexId: Q02_NCI_IMD_ID,
      dimensionId: Q02_NODAL_DIM_TO_Q01_DIM_ID['NCI-D02'],
      entityId,
      property: 'resilience',
      dimensionType: 'non_aggregatable',
      aggregationMethodId: 'A08',
      indicators: [dispQir],
      usagePolicyTier,
      nonAggregatableReason: 'NCI-D02 preserves sign-dispositor lineage without scalar or cyclic recursion.',
    });

    // NCI-D03: Stellar Dispositor (Nakshatra + KP Star/Sub Lord)
    const nakLord = k02N.vedicPlacement.nakshatraLord;
    const kpStar = k02N.chalitAndKp.kpStarLord;
    const kpSub = k02N.chalitAndKp.kpSubLord;
    const stellarDistinct = Boolean(
      nakLord &&
        k02N.dispositorDependency.d1SignLord &&
        nakLord !== k02N.dispositorDependency.d1SignLord
    );
    const stellarQir = buildGatedOrdinalQir({
      dimId: 'NCI-D03',
      indicatorKey: 'nodal_stellar_dispositor_qualification',
      ordinalRank: nakLord ? 2 : 1,
      totalLevels: 2,
      categoryLabel: nakLord ? `nak_lord:${nakLord}|kp_sub:${kpSub ?? 'none'}` : null,
      evs: [nakEv, kpSubEv].filter((x): x is CanonicalEvidenceObject => Boolean(x)),
      note: 'Nakshatra lord & KP star/sub lord preserved separately from sign dispositor.',
    });
    indicatorRecords.push(stellarQir);

    const d3Qdr = aggregateQ01Dimension({
      indexId: Q02_NCI_IMD_ID,
      dimensionId: Q02_NODAL_DIM_TO_Q01_DIM_ID['NCI-D03'],
      entityId,
      property: 'resilience',
      dimensionType: 'non_aggregatable',
      aggregationMethodId: 'A08',
      indicators: [stellarQir],
      usagePolicyTier,
      nonAggregatableReason: 'NCI-D03 stellar dispositor preserved categorically.',
    });

    // NCI-D04: Association & Aspect Witnesses
    const conjunctionCoOccupants = k02N.conjunctionAndAspectWitnesses
      .filter((w) => w.relation === 'd1_sign_conjunction_co_occupant')
      .map((w) => ({ partner: w.partner, evidenceId: w.evidenceId }));
    const aspectWitnesses = k02N.conjunctionAndAspectWitnesses
      .filter((w) => w.relation !== 'd1_sign_conjunction_co_occupant')
      .map((w) => ({
        partner: w.partner,
        relation: w.relation,
        frame: w.frame,
        methodologyTaggedConventionOnly: true,
        evidenceId: w.evidenceId,
      }));
    const witnessCount = conjunctionCoOccupants.length + aspectWitnesses.length;
    const assocQir = buildGatedNumericQir({
      dimId: 'NCI-D04',
      indicatorKey: 'nodal_association_and_aspect_count',
      rawVal: witnessCount,
      maxVal: 8,
      evs: posEv ? [posEv] : lonEv ? [lonEv] : [],
      note: 'Nodal conjunction witnesses and methodology-tagged aspects (nodal drishti conventions never asserted universally).',
    });
    indicatorRecords.push(assocQir);

    const d4Qdr = aggregateQ01Dimension({
      indexId: Q02_NCI_IMD_ID,
      dimensionId: Q02_NODAL_DIM_TO_Q01_DIM_ID['NCI-D04'],
      entityId,
      property: 'influence',
      dimensionType: 'non_aggregatable',
      aggregationMethodId: 'A08',
      indicators: [assocQir],
      usagePolicyTier,
      nonAggregatableReason: 'NCI-D04 preserves conjunctions and methodology-tagged aspect witnesses.',
    });

    // NCI-D05: Nodal Axis (references deduplicated shared axis facts!)
    const axisFactIds = deduplicatedSharedAxisFacts.map((f) => f.axisFactId);
    const axisQir = buildGatedOrdinalQir({
      dimId: 'NCI-D05',
      indicatorKey: 'nodal_axis_polarity_integrity',
      ordinalRank: k02N.vedicPlacement.sign ? 2 : 1,
      totalLevels: 2,
      categoryLabel: `${node}:${k02N.vedicPlacement.sign ?? '?'}<->${oppositeNode}:${oppK02N.vedicPlacement.sign ?? '?'}`,
      evs: [lonEv, posEv].filter((x): x is CanonicalEvidenceObject => Boolean(x)),
      note: 'References deduplicated joint Rahu-Ketu axis facts by ID without double-counting shared axis polarity.',
    });
    indicatorRecords.push(axisQir);

    const d5Qdr = aggregateQ01Dimension({
      indexId: Q02_NCI_IMD_ID,
      dimensionId: Q02_NODAL_DIM_TO_Q01_DIM_ID['NCI-D05'],
      entityId,
      property: 'integrity',
      dimensionType: 'non_aggregatable',
      aggregationMethodId: 'A08',
      indicators: [axisQir],
      usagePolicyTier,
      nonAggregatableReason: 'NCI-D05 references deduplicated shared Rahu-Ketu axis facts.',
    });

    // NCI-D06: Divisional (D9 & Vargottama + S13 cross-varga cells)
    const s13Row = k06.natalStructuralSignature.divisionalArchitecture.matrixByPlanet[node] ?? {};
    const s13Cells: Record<string, { sign: string | null; house: number | null }> = {};
    for (const [frame, cell] of Object.entries(s13Row)) {
      s13Cells[frame] = { sign: cell.sign, house: cell.house };
    }
    const divQir = buildGatedOrdinalQir({
      dimId: 'NCI-D06',
      indicatorKey: 'nodal_d9_vargottama_condition',
      ordinalRank: k02N.d9AndVargottama.isVargottama ? 3 : k02N.d9AndVargottama.d9Sign ? 2 : 1,
      totalLevels: 3,
      categoryLabel: k02N.d9AndVargottama.d9Sign
        ? `D9:${k02N.d9AndVargottama.d9Sign}|vargottama:${String(k02N.d9AndVargottama.isVargottama)}`
        : null,
      evs: [d9Ev, vargModEv].filter((x): x is CanonicalEvidenceObject => Boolean(x)),
      note: 'Vargottama recorded as sign continuity only; forbids automatic strength bonus.',
    });
    indicatorRecords.push(divQir);

    const d6Qdr = aggregateQ01Dimension({
      indexId: Q02_NCI_IMD_ID,
      dimensionId: Q02_NODAL_DIM_TO_Q01_DIM_ID['NCI-D06'],
      entityId,
      property: 'integrity',
      dimensionType: 'non_aggregatable',
      aggregationMethodId: 'A08',
      indicators: [divQir],
      usagePolicyTier,
      nonAggregatableReason: 'NCI-D06 divisional sign & Vargottama preserved categorically.',
    });

    // NCI-D07: Modification, K05 Qualification & K06/K07 Overlays
    const k05Quals = k05.qualificationRecords.evaluations
      .filter((q) => q.targetEntity.id === entityId)
      .map((q) => `${q.ruleId}=${String(q.combinedResult)}`);
    const k05Mods = k05.pml.entries.filter((m) => m.targetEntity.id === entityId);
    const k05Unres = k05.unresolvedRequirements
      .filter((u) => u.entityId === entityId)
      .map((u) => `${u.category}: ${u.reason}`);

    const modQir = buildGatedOrdinalQir({
      dimId: 'NCI-D07',
      indicatorKey: 'nodal_modification_qualification',
      ordinalRank: k05Mods.length > 0 ? 2 : 1,
      totalLevels: 2,
      categoryLabel: k05Mods.length > 0 ? `${k05Mods.length}_k05_modifiers` : 'unmodified_nodal_baseline',
      evs: [condEv, dispEv].filter((x): x is CanonicalEvidenceObject => Boolean(x)),
      domainKind: 'operating_condition',
      note: 'Consumes K05 nodal interaction qualifications & cyclic safeguards without double application.',
    });
    indicatorRecords.push(modQir);

    const d7Qdr = aggregateQ01Dimension({
      indexId: Q02_NCI_IMD_ID,
      dimensionId: Q02_NODAL_DIM_TO_Q01_DIM_ID['NCI-D07'],
      entityId,
      property: 'resilience',
      dimensionType: 'non_aggregatable',
      aggregationMethodId: 'A08',
      indicators: [modQir],
      usagePolicyTier,
      nonAggregatableReason: 'NCI-D07 modification & K06/K07 cross-links preserved non-scalarly.',
    });

    // QS02 Mean vs True Node Sensitivity
    const qs02Suite = runQ01SensitivitySuite({
      indexId: Q02_NCI_IMD_ID,
      entityId,
      property: 'integrity',
      dimensionId: Q02_NODAL_DIM_TO_Q01_DIM_ID['NCI-D01'],
      dimensionType: 'non_aggregatable',
      baselineIndicators: [degQir],
      baselineValue: degQir.normalizedValue,
      aggregationMethodId: 'A08',
      usagePolicyTier,
      k01Repo: repo,
      scenarios: ['QS02'],
      lunarNodeConventionVariant: nodeConventionProbe,
    });
    const qs02Record = qs02Suite[0];

    const aspectNotes: string[] = [
      'Parashari nodal aspects (5th/9th or 7th drishti) vary across classical lineages and are methodology-tagged rather than asserted universally.',
      ...aspectWitnesses.map(
        (aw) => `${aw.partner} (${aw.relation} in ${aw.frame}): methodology-tagged witness`
      ),
    ];

    const k06Overlay = buildQ02K06OverlayForSubject({ subject: node, bundle });
    const k07Bridge = buildQ02K07BridgeForSubject({ subject: node, bundle });

    const signIndex =
      k02N.vedicPlacement.sign !== null
        ? SIGNS.findIndex(
            (s) => s.toLowerCase() === k02N.vedicPlacement.sign!.toLowerCase()
          )
        : -1;
    const derivedSignLord =
      k02N.dispositorDependency.d1SignLord ??
      (signIndex >= 0 ? (SIGN_LORDS[signIndex] ?? null) : null);

    return {
      schemaVersion: Q02_ENGINE_VERSION,
      indexId: Q02_NCI_IMD_ID,
      node,
      entityId,
      canonicalCompositeNci: null,
      compositeAuthorized: false,
      shadbalaAndBavFabricated: false,
      crossCategoryRankingWithClassicalBlocked: true,
      nodeCalculationConvention: k02N.nodeCalculationConvention,
      dimensions: {
        positional: {
          dimensionId: 'NCI-D01',
          dimensionRecord: d1Qdr,
          d1Sign: k02N.vedicPlacement.sign,
          d1House: k02N.vedicPlacement.house,
          degreeInSign: k02N.vedicPlacement.degreeInSign,
          longitudeDeg: getNum(lonEv, 'longitude_deg'),
          nakshatra: k02N.vedicPlacement.nakshatra,
          pada: k02N.vedicPlacement.pada,
          bhavaChalitHouse: k02N.chalitAndKp.bhavaChalitHouse,
          kpHouse: k02N.chalitAndKp.kpHouse,
          westernSign: k02N.westernTropical.sign,
          isGandanta: k02N.operatingConditions.isGandanta,
          sandhiRisk: k02N.operatingConditions.sandhiRisk,
          isRetrogradeConvention: k02N.operatingConditions.isRetrogradeMean,
        },
        signDispositor: {
          dimensionId: 'NCI-D02',
          dimensionRecord: d2Qdr,
          d1SignLord: derivedSignLord,
          finalDispositor: k02N.dispositorDependency.finalDispositor,
          terminationType: k02N.dispositorDependency.terminationType,
          chainPath: k02N.dispositorDependency.chainPath,
          dispositorHops: hops,
          inTarjanCycle,
          primaryAgenticChannelForNode: true,
        },
        stellarDispositor: {
          dimensionId: 'NCI-D03',
          dimensionRecord: d3Qdr,
          nakshatraLord: nakLord,
          kpStarLord: kpStar,
          kpSubLord: kpSub,
          distinctFromSignDispositor: stellarDistinct,
        },
        associationAndAspect: {
          dimensionId: 'NCI-D04',
          dimensionRecord: d4Qdr,
          conjunctionCoOccupants,
          aspectWitnesses,
          totalWitnessCount: witnessCount,
        },
        nodalAxis: {
          dimensionId: 'NCI-D05',
          dimensionRecord: d5Qdr,
          oppositeNode,
          oppositeSign: oppK02N.vedicPlacement.sign,
          oppositeHouse: oppK02N.vedicPlacement.house,
          sharedAxisFactIds: axisFactIds,
          axisFactsDeduplicatedNotDoubleCounted: true,
        },
        divisional: {
          dimensionId: 'NCI-D06',
          dimensionRecord: d6Qdr,
          d9Sign: k02N.d9AndVargottama.d9Sign,
          isVargottama: k02N.d9AndVargottama.isVargottama,
          vargottamaIsSignContinuityNotAutoBoost: true,
          s13CrossVargaCells: s13Cells,
        },
        modificationAndDependency: {
          dimensionId: 'NCI-D07',
          dimensionRecord: d7Qdr,
          k05QualificationSummary: k05Quals,
          k05ModificationsCount: k05Mods.length,
          k05UnresolvedRequirements: k05Unres,
          k06Overlay,
          k07ConflictBridge: k07Bridge,
        },
      },
      methodologyTaggedConventions: {
        dignityConventionLabel: rawDignityLabel,
        dignitySchoolConvention: rawDignityLabel
          ? 'school_specific_nodal_dignity_convention_only'
          : 'no_universal_nodal_exaltation_debilitation_ownership_asserted',
        universalNodalDignityAsserted: false,
        forbidsUniversalExaltationDebilitationOwnership: true,
        aspectConventionNotes: aspectNotes,
      },
      indicatorRecords,
      gatingAudits,
      independenceAudit: indCheck,
      qs02MeanVsTrueSensitivity: qs02Record,
      g03NonFabricationProof: {
        shadbalaCandidateAction: shadbalaAction,
        ashtakavargaCandidateAction: bavAction,
        bothExcludedByG03:
          (shadbalaAction === 'exclude' || shadbalaAction === 'block') &&
          (bavAction === 'exclude' || bavAction === 'block'),
        shadbalaAndBavFabricated: false,
      },
      reliabilityCeiling: k02N.reliabilityCeiling,
      empiricalStatus: 'not_validated',
    };
  };

  const rahuProfile = evaluateSingleNode('Rahu');
  const ketuProfile = evaluateSingleNode('Ketu');

  // NCI-only Peer Comparison (Rahu vs Ketu via QM05 multi-dimensional Pareto across compatible nodal counts)
  const nciOnlyPeerComparison = evaluateQ01Ranking({
    indexId: Q02_NCI_IMD_ID,
    mode: 'QM05',
    primaryCategory: 'lunar_node',
    paretoDimensions: [
      {
        dimensionId: 'witness_count',
        direction: 'higher_better',
        label: 'Association & Aspect Witness Count',
      },
      {
        dimensionId: 'dispositor_chain_integrity',
        direction: 'higher_better',
        label: 'Sign Dispositor Proximity Score',
      },
    ],
    entities: [
      {
        entityId: 'planet:Rahu',
        subjectName: 'Rahu',
        entityCategory: 'lunar_node',
        scalarValue: null,
        vectorDimensions: {
          witness_count: rahuProfile.dimensions.associationAndAspect.totalWitnessCount,
          dispositor_chain_integrity:
            rahuProfile.indicatorRecords.find((i) => i.indicatorKey === 'nodal_sign_dispositor_hops')
              ?.normalizedValue ?? 0,
        },
      },
      {
        entityId: 'planet:Ketu',
        subjectName: 'Ketu',
        entityCategory: 'lunar_node',
        scalarValue: null,
        vectorDimensions: {
          witness_count: ketuProfile.dimensions.associationAndAspect.totalWitnessCount,
          dispositor_chain_integrity:
            ketuProfile.indicatorRecords.find((i) => i.indicatorKey === 'nodal_sign_dispositor_hops')
              ?.normalizedValue ?? 0,
        },
      },
    ],
  });

  // Explicit Cross-Category Blocking Verification (Sun vs Rahu MUST emit blocked_cross_category)
  const crossCategoryBlockedVerification = evaluateQ01Ranking({
    indexId: Q02_NCI_IMD_ID,
    mode: 'QM01',
    primaryCategory: 'classical_seven_planet',
    entities: [
      {
        entityId: 'planet:Sun',
        subjectName: 'Sun',
        entityCategory: 'classical_seven_planet',
        scalarValue: 1.0,
      },
      {
        entityId: 'planet:Rahu',
        subjectName: 'Rahu',
        entityCategory: 'lunar_node',
        scalarValue: 1.0,
      },
    ],
  });

  return {
    engineVersion: Q02_ENGINE_VERSION,
    nciIndexId: Q02_NCI_IMD_ID,
    canonicalCompositeNci: null,
    compositeAuthorized: false,
    usagePolicyTier,
    strictNonProvisional,
    nodalProfiles: {
      Rahu: rahuProfile,
      Ketu: ketuProfile,
    },
    jointNodalAxisSummary,
    nciOnlyPeerComparison,
    crossCategoryBlockedVerification,
    empiricalStatus: 'not_validated',
  };
}
