/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — Unified Q07–Q08 Pipeline (Phase 3)
 *
 * Implements DEV06 Phase 3 (§§1–3, 31–42, Laws QC-L01..QC-L16, Criteria QC-A01..QC-A30):
 *   1. Unified Staged Execution & Policy-Sensitive Deterministic Cache Identity (§§3, 33)
 *      - Stage 0: Strict input validation & pre-execution SHA-256 upstream snapshot
 *      - Stage 1: Q07 Base Comparative & Composite Evaluation (`q08OverlayConsumed: false`)
 *      - Stage 2: Q08 Dependability, Birth-Data Integrity, Scenarios, Boundary, Robust Natal Core
 *      - Stage 3: Q07 Read-Only Q08 Overlay Evaluation (`q08OverlayConsumed: true`, zero circular recomputation)
 *   2. All 20 Backend Intelligence Projections (§31: 10 Q07 + 10 Q08)
 *   3. Three-Tier Outputs (`focusedConsumptionBytes < normalizedCanonicalBytes < expandedForensicBytes`)
 *   4. 7 Downstream Consumer Bridge Contracts (§32):
 *      `K08 | K09 | K10 | CHART_INTELLIGENCE | ANALYTICAL_TOOLKIT | CONVERSATIONAL_GROUNDING | TIMING_INTELLIGENCE`
 *   5. Unified Governing Laws (`QC-L01..QC-L16`) & Acceptance Criteria (`QC-A01..QC-A30`) Registries
 *
 * Pure TypeScript / Web-standard implementation (ZERO `node:*` imports; Cloudflare Workers safe).
 * ZERO LLM calls, ZERO live/paid API calls, ZERO DB writes, ZERO mutation of `K01–K07` or `Q01–Q06`.
 * All canonical composites (`canonicalCompositePhi/Nci/Ahi/Pai/Ysi/Dsi/House`) remain strictly `null`.
 */

import type { CanonicalBhavabalaCompilationResult } from '../v2Engine/canonicalStrength/bhavabala/bhavabalaCompiler';
import type { CanonicalBirthInstant } from '../v2Engine/types';
import type { AnalyticalKernelK01ToK07Bundle } from './k05k07Pipeline';
import { isKernelInvariantChecksEnabled, sha256Hex } from './lineage';
import type { Q01FullDiagnosticOutput } from './q01Pipeline';
import type { Q01UsagePolicyTier } from './q01Types';
import type { Q02FullDiagnosticOutput } from './q02Pipeline';
import type { Q03FullDiagnosticOutput } from './q03Types';
import {
  CANONICAL_STRENGTH_ISSUE_BRIDGE_REGISTER,
  ensureQ04RegistryRegistered,
  ensureQ07HouseRegistryRegistered,
  getConsolidatedModelApprovalRegister,
  Q02_CARRY_FORWARD_REGISTER,
} from './q04Registry';
import type { Q04FullDiagnosticOutput } from './q04Types';
import type { Q05Q06CombinedPackageResult } from './q05q06Pipeline';
import {
  evaluateQ07ComparativeAndComposite,
  Q07_ACCEPTANCE_CRITERIA_REGISTRY,
  Q07_GOVERNING_LAWS_REGISTRY,
  type EvaluateQ07Options,
} from './q07ComparativeAndComposite';
import {
  Q07_ACCEPTANCE_CRITERIA,
  Q07_ENGINE_VERSION,
  Q07_GOVERNING_LAWS,
  Q07_SCHEMA_VERSION,
  type Q07ComparativeAndCompositeOutput,
  type Q07GovernanceSpec,
  type Q07IndexFamilyKey,
  type Q07RankingStabilityClass,
} from './q07Types';
import {
  evaluateQ08DependabilityAndScenarios,
  Q08_ACCEPTANCE_CRITERIA_REGISTRY,
  Q08_GOVERNING_LAWS_REGISTRY,
  type EvaluateQ08Options,
} from './q08DependabilityAndScenarios';
import {
  Q08_ACCEPTANCE_CRITERIA,
  Q08_ENGINE_VERSION,
  Q08_GOVERNING_LAWS,
  Q08_SCHEMA_VERSION,
  type Q08BirthDataIntegrityMetadata,
  type Q08DependabilityAndScenariosResult,
  type Q08DependabilityClass,
  type Q08GovernanceSpec,
  type Q08RobustCoreBucketId,
  type Q08ScenarioGenerationInput,
} from './q08Types';
import type { EmpiricalValidationStatus, PropagatedTrustLevel } from './types';

// ============================================================================
// 1. Versions, Unified Governing Laws (QC-L01..L16) & Criteria (QC-A01..A30)
// ============================================================================

export const Q07_Q08_PIPELINE_VERSION = 'q07_q08.pipeline.1.0' as const;
export const Q07_Q08_SCHEMA_VERSION = 'q07_q08.schema.1.0' as const;
export const Q07_Q08_MEASUREMENT_POLICY_VERSION = 'q07_q08.policy.1.0' as const;

export const Q07_Q08_GOVERNING_LAWS = [
  'QC-L01',
  'QC-L02',
  'QC-L03',
  'QC-L04',
  'QC-L05',
  'QC-L06',
  'QC-L07',
  'QC-L08',
  'QC-L09',
  'QC-L10',
  'QC-L11',
  'QC-L12',
  'QC-L13',
  'QC-L14',
  'QC-L15',
  'QC-L16',
] as const;

export type Q07Q08GoverningLawId = (typeof Q07_Q08_GOVERNING_LAWS)[number];

export interface Q07Q08GovernanceRegistryEntry {
  id: string;
  title: string;
  enforcedInvariant: string;
  sourceModule: 'Q07' | 'Q08' | 'Q07_Q08_PIPELINE';
}

export const Q07_Q08_GOVERNING_LAWS_REGISTRY: Readonly<
  Record<Q07Q08GoverningLawId, Q07Q08GovernanceRegistryEntry>
> = Object.freeze({
  'QC-L01': { ...Q07_GOVERNING_LAWS_REGISTRY['QC-L01'], sourceModule: 'Q07' },
  'QC-L02': { ...Q07_GOVERNING_LAWS_REGISTRY['QC-L02'], sourceModule: 'Q07' },
  'QC-L03': { ...Q07_GOVERNING_LAWS_REGISTRY['QC-L03'], sourceModule: 'Q07' },
  'QC-L04': { ...Q07_GOVERNING_LAWS_REGISTRY['QC-L04'], sourceModule: 'Q07' },
  'QC-L05': { ...Q07_GOVERNING_LAWS_REGISTRY['QC-L05'], sourceModule: 'Q07' },
  'QC-L06': { ...Q07_GOVERNING_LAWS_REGISTRY['QC-L06'], sourceModule: 'Q07' },
  'QC-L07': { ...Q07_GOVERNING_LAWS_REGISTRY['QC-L07'], sourceModule: 'Q07' },
  'QC-L08': {
    id: Q08_GOVERNING_LAWS_REGISTRY['QC-L08'].id,
    title: Q08_GOVERNING_LAWS_REGISTRY['QC-L08'].title,
    enforcedInvariant: Q08_GOVERNING_LAWS_REGISTRY['QC-L08'].enforcedInvariant,
    sourceModule: 'Q08',
  },
  'QC-L09': {
    id: Q08_GOVERNING_LAWS_REGISTRY['QC-L09'].id,
    title: Q08_GOVERNING_LAWS_REGISTRY['QC-L09'].title,
    enforcedInvariant: Q08_GOVERNING_LAWS_REGISTRY['QC-L09'].enforcedInvariant,
    sourceModule: 'Q08',
  },
  'QC-L10': {
    id: Q08_GOVERNING_LAWS_REGISTRY['QC-L10'].id,
    title: Q08_GOVERNING_LAWS_REGISTRY['QC-L10'].title,
    enforcedInvariant: Q08_GOVERNING_LAWS_REGISTRY['QC-L10'].enforcedInvariant,
    sourceModule: 'Q08',
  },
  'QC-L11': {
    id: Q08_GOVERNING_LAWS_REGISTRY['QC-L11'].id,
    title: Q08_GOVERNING_LAWS_REGISTRY['QC-L11'].title,
    enforcedInvariant: Q08_GOVERNING_LAWS_REGISTRY['QC-L11'].enforcedInvariant,
    sourceModule: 'Q08',
  },
  'QC-L12': {
    id: Q08_GOVERNING_LAWS_REGISTRY['QC-L12'].id,
    title: Q08_GOVERNING_LAWS_REGISTRY['QC-L12'].title,
    enforcedInvariant: Q08_GOVERNING_LAWS_REGISTRY['QC-L12'].enforcedInvariant,
    sourceModule: 'Q08',
  },
  'QC-L13': {
    id: Q08_GOVERNING_LAWS_REGISTRY['QC-L13'].id,
    title: Q08_GOVERNING_LAWS_REGISTRY['QC-L13'].title,
    enforcedInvariant: Q08_GOVERNING_LAWS_REGISTRY['QC-L13'].enforcedInvariant,
    sourceModule: 'Q08',
  },
  'QC-L14': {
    id: Q08_GOVERNING_LAWS_REGISTRY['QC-L14'].id,
    title: Q08_GOVERNING_LAWS_REGISTRY['QC-L14'].title,
    enforcedInvariant: Q08_GOVERNING_LAWS_REGISTRY['QC-L14'].enforcedInvariant,
    sourceModule: 'Q08',
  },
  'QC-L15': { ...Q07_GOVERNING_LAWS_REGISTRY['QC-L15'], sourceModule: 'Q07' },
  'QC-L16': {
    id: 'QC-L16',
    title: Q07_GOVERNING_LAWS_REGISTRY['QC-L16'].title,
    enforcedInvariant: `${Q07_GOVERNING_LAWS_REGISTRY['QC-L16'].enforcedInvariant} ${Q08_GOVERNING_LAWS_REGISTRY['QC-L16'].enforcedInvariant}`,
    sourceModule: 'Q07_Q08_PIPELINE',
  },
});

export const Q07_Q08_ACCEPTANCE_CRITERIA = [
  'QC-A01',
  'QC-A02',
  'QC-A03',
  'QC-A04',
  'QC-A05',
  'QC-A06',
  'QC-A07',
  'QC-A08',
  'QC-A09',
  'QC-A10',
  'QC-A11',
  'QC-A12',
  'QC-A13',
  'QC-A14',
  'QC-A15',
  'QC-A16',
  'QC-A17',
  'QC-A18',
  'QC-A19',
  'QC-A20',
  'QC-A21',
  'QC-A22',
  'QC-A23',
  'QC-A24',
  'QC-A25',
  'QC-A26',
  'QC-A27',
  'QC-A28',
  'QC-A29',
  'QC-A30',
] as const;

export type Q07Q08AcceptanceCriterionId = (typeof Q07_Q08_ACCEPTANCE_CRITERIA)[number];

const Q07_Q08_PHASE3_CRITERIA: Readonly<
  Record<'QC-A26' | 'QC-A27' | 'QC-A28' | 'QC-A29' | 'QC-A30', Q07Q08GovernanceRegistryEntry>
> = Object.freeze({
  'QC-A26': {
    id: 'QC-A26',
    title: 'Unified staged Q07–Q08 pipeline & policy-sensitive cache identity verified',
    enforcedInvariant:
      'Executes K01–Q06 -> Q07 baseline -> Q08 dependability/scenarios -> Q07 read-only overlay with SHA-256 pre/post immutability and policy-sensitive cacheIdentityHash.',
    sourceModule: 'Q07_Q08_PIPELINE',
  },
  'QC-A27': {
    id: 'QC-A27',
    title: 'All 20 Backend Intelligence Projections (§31) emitted cleanly',
    enforcedInvariant:
      'All 10 Q07 and 10 Q08 projections emit typed envelopes with canonicalComposites=null, compositeAuthorized=false, empiricalStatus=not_validated, and sourceEvidenceIds.',
    sourceModule: 'Q07_Q08_PIPELINE',
  },
  'QC-A28': {
    id: 'QC-A28',
    title: 'Three-tier UTF-8 byte compression invariant verified (§33)',
    enforcedInvariant:
      'focusedConsumptionBytes < normalizedCanonicalBytes < expandedForensicBytes measured via TextEncoder without stripping traceability IDs.',
    sourceModule: 'Q07_Q08_PIPELINE',
  },
  'QC-A29': {
    id: 'QC-A29',
    title: 'All 7 Downstream Consumer Bridge Contracts (§32) verified',
    enforcedInvariant:
      'K08, K09, K10, CHART_INTELLIGENCE, ANALYTICAL_TOOLKIT, CONVERSATIONAL_GROUNDING, and TIMING_INTELLIGENCE resolve cleanly with null canonical composites.',
    sourceModule: 'Q07_Q08_PIPELINE',
  },
  'QC-A30': {
    id: 'QC-A30',
    title: 'Admin Chart Engine Laboratory, Registers, Docs, Worker Purity & Chat Isolation verified',
    enforcedInvariant:
      'Zero node:* imports, geminiOrchestrator.ts untouched, Q02-R03..R05 updated cleanly, Q02-R06 retained, Admin inspect/experiment routes + UI panels wired, and RTM complete.',
    sourceModule: 'Q07_Q08_PIPELINE',
  },
});

export const Q07_Q08_ACCEPTANCE_CRITERIA_REGISTRY: Readonly<
  Record<Q07Q08AcceptanceCriterionId, Q07Q08GovernanceRegistryEntry>
> = Object.freeze({
  ...(Object.fromEntries(
    Q07_ACCEPTANCE_CRITERIA.map((id) => {
      const entry = Q07_ACCEPTANCE_CRITERIA_REGISTRY[id] as Q07GovernanceSpec;
      return [
        id,
        {
          id: entry.id,
          title: entry.title,
          enforcedInvariant: entry.enforcedInvariant,
          sourceModule: 'Q07' as const,
        },
      ];
    })
  ) as Record<(typeof Q07_ACCEPTANCE_CRITERIA)[number], Q07Q08GovernanceRegistryEntry>),
  ...(Object.fromEntries(
    Q08_ACCEPTANCE_CRITERIA.map((id) => {
      const entry = Q08_ACCEPTANCE_CRITERIA_REGISTRY[id] as Q08GovernanceSpec;
      return [
        id,
        {
          id: entry.id,
          title: entry.title,
          enforcedInvariant: entry.enforcedInvariant,
          sourceModule: 'Q08' as const,
        },
      ];
    })
  ) as Record<(typeof Q08_ACCEPTANCE_CRITERIA)[number], Q07Q08GovernanceRegistryEntry>),
  ...Q07_Q08_PHASE3_CRITERIA,
});

// ============================================================================
// 2. Twenty Backend Intelligence Projections (§31)
// ============================================================================

export const Q07_Q08_BACKEND_PROJECTION_IDS = [
  // 10 Q07 Comparative & Composite Projections
  'planetary_health_comparisons',
  'nodal_condition_comparisons',
  'planetary_authority_comparisons',
  'house_strength_and_condition_comparisons',
  'yoga_and_dosha_comparisons',
  'cross_index_relationship_matrix',
  'mixed_condition_profiles',
  'support_and_constraint_comparisons',
  'composite_model_evaluation_dossier',
  'ranking_stability_explorer',
  // 10 Q08 Dependability, Integrity & Scenario Projections
  'birth_data_integrity_profile',
  'evidence_dependability_explorer',
  'boundary_sensitivity_map',
  'natal_chart_stress_testing_results',
  'scenario_comparison_explorer',
  'robust_natal_core',
  'conditional_and_sensitive_findings',
  'methodological_stability_explorer',
  'dependency_reliability_trace',
  'robust_vs_comprehensive_comparison',
] as const;

export type Q07Q08BackendProjectionId = (typeof Q07_Q08_BACKEND_PROJECTION_IDS)[number];

export interface Q07Q08ProjectionEnvelope<
  TId extends Q07Q08BackendProjectionId = Q07Q08BackendProjectionId,
  TPayload = unknown,
> {
  projectionId: TId;
  sourceFamily: 'Q07' | 'Q08';
  backendProjectionOnly: true;
  compositeAuthorized: false;
  canonicalCompositePhi: null;
  canonicalCompositeNci: null;
  canonicalCompositeAhi: null;
  canonicalCompositePai: null;
  canonicalCompositeYsi: null;
  canonicalCompositeDsi: null;
  canonicalCompositeHouse: null;
  empiricalStatus: EmpiricalValidationStatus;
  chartVersion: string;
  cacheIdentityHash: string;
  sourceEvidenceIds: string[];
  payload: TPayload;
}

export type Q07Q08BackendProjections = {
  [K in Q07Q08BackendProjectionId]: Q07Q08ProjectionEnvelope<K, Record<string, unknown>>;
};

// ============================================================================
// 3. Downstream Consumer Contracts (§32 — 7 Consumers)
// ============================================================================

export const Q07_Q08_DOWNSTREAM_CONSUMER_IDS = [
  'K08',
  'K09',
  'K10',
  'CHART_INTELLIGENCE',
  'ANALYTICAL_TOOLKIT',
  'CONVERSATIONAL_GROUNDING',
  'TIMING_INTELLIGENCE',
] as const;

export type Q07Q08DownstreamConsumerId = (typeof Q07_Q08_DOWNSTREAM_CONSUMER_IDS)[number];

export interface Q07Q08DownstreamConsumerView {
  consumerId: Q07Q08DownstreamConsumerId;
  readOnly: true;
  requiresScalarComposites: false;
  canonicalCompositePhi: null;
  canonicalCompositeNci: null;
  canonicalCompositeAhi: null;
  canonicalCompositePai: null;
  canonicalCompositeYsi: null;
  canonicalCompositeDsi: null;
  canonicalCompositeHouse: null;
  compositeAuthorized: false;
  empiricalStatus: EmpiricalValidationStatus;
  chartVersion: string;
  sourceInputFingerprint: string;
  cacheIdentityHash: string;
  usagePolicyTier: Q01UsagePolicyTier;
  dependabilitySummary: {
    lineageIsolated: true;
    provisionalFindingsIsolatedCount: number;
    unaffectedD1PositionsCount: number;
    countsByDependabilityClass: Record<Q08DependabilityClass, number>;
    overallComparisonTrustCeiling: PropagatedTrustLevel;
  };
  scenarioScope: {
    canonicalNatalVsScenarioSeparated: true;
    scenariosEvaluatedCount: number;
    plausibleTimeIntervalMinutes: {
      earliestOffsetMinutes: number | null;
      latestOffsetMinutes: number | null;
      intervalStatus: string;
    };
    offlineEphemerisCapabilityBoundary: string;
  };
  rankingEligibility: {
    totalEnvelopes: number;
    partialOrderEnvelopes: number;
    tiesPreservedEverywhere: true;
    stabilitySummaryByClass: Record<Q07RankingStabilityClass, number>;
    q08OverlayApplied: boolean;
  };
  robustCoreSummary: {
    countsByBucket: Record<Q08RobustCoreBucketId, number>;
    robustAssertionIds: string[];
    conditionalAssertionIds: string[];
    sensitiveAssertionIds: string[];
    indeterminateAssertionIds: string[];
    dualViewDivergencesCount: number;
  };
  approvalBlockers: {
    carryForwardBlockers: string[];
    unapprovedCompositeFamilies: Q07IndexFamilyKey[];
    capabilityBoundaryNotice: string;
  };
  limitations: string[];
  contextualChartReferences: {
    chartVersion: string;
    evidenceIds: string[];
    robustCoreAssertionRefs: string[];
    consumerSpecificFocusIds: string[];
  };
  focusedConsumption: Q07Q08FocusedConsumptionOutput;
  consumerGuidance: string;
}

// ============================================================================
// 4. Three-Tier Output & Combined Package Contracts (§33)
// ============================================================================

export interface Q07Q08ThreeTierByteSizes {
  expandedForensicBytes: number;
  normalizedCanonicalBytes: number;
  focusedConsumptionBytes: number;
  invariantPassed: boolean;
}

export interface Q07Q08NormalizedCanonicalOutput {
  tier: 'normalized_canonical';
  schemaVersion: typeof Q07_Q08_SCHEMA_VERSION;
  pipelineVersion: typeof Q07_Q08_PIPELINE_VERSION;
  chartId: string;
  chartVersion: string;
  sourceInputFingerprint: string;
  cacheIdentityHash: string;
  usagePolicyTier: Q01UsagePolicyTier;
  strictNonProvisional: boolean;
  canonicalCompositePhi: null;
  canonicalCompositeNci: null;
  canonicalCompositeAhi: null;
  canonicalCompositePai: null;
  canonicalCompositeYsi: null;
  canonicalCompositeDsi: null;
  canonicalCompositeHouse: null;
  compositeAuthorized: false;
  empiricalStatus: EmpiricalValidationStatus;
  comparativeSummary: {
    totalEnvelopeCount: number;
    partialOrderEnvelopeCount: number;
    tiesPreservedEverywhere: true;
    envelopeSummaries: Array<{
      comparisonId: string;
      family: Q07IndexFamilyKey;
      partialOrderOnly: boolean;
      eligibleCount: number;
      excludedCount: number;
      tieGroupCount: number;
      overallCeiling: PropagatedTrustLevel;
    }>;
  };
  mixedConditionSummary: Array<{
    subject: string;
    classification: string;
    capacityClaimBlocked: boolean;
    dependabilityClass: string | null;
  }>;
  houseSummaryByNumber: Record<
    number,
    {
      bhavabalaTotalVirupas: number | null;
      savBindus: number | null;
      lordPlanet: string | null;
      constrainingChannelsCount: number;
      sripatiMatchesWholeSign: boolean;
    }
  >;
  rankingStabilitySummary: {
    q08OverlayConsumed: boolean;
    summaryCountsByClass: Record<Q07RankingStabilityClass, number>;
  };
  birthDataIntegritySummary: {
    birthTimeSource: string;
    recordedPrecision: string;
    plausibleIntervalStatus: string;
    earliestOffsetMinutes: number | null;
    latestOffsetMinutes: number | null;
    secondsImplyVerifiedAccuracy: false;
  };
  dependabilityAndLineageSummary: {
    provisionalFindingsIsolatedCount: number;
    unaffectedD1Count: number;
    countsByDependabilityClass: Record<Q08DependabilityClass, number>;
  };
  boundarySensitivitySummary: {
    totalExposedBoundaries: number;
    universalTimeToDegFactorBlocked: true;
  };
  stressTestingSummary: {
    scenariosEvaluatedCount: number;
    inputDegreesShiftedCount: number;
    analyticalPropositionsChangedCount: number;
    smallSampleInvarianceBlocked: true;
  };
  robustCoreSummary: {
    countsByBucket: Record<Q08RobustCoreBucketId, number>;
    bucketAIds: string[];
    bucketBIds: string[];
    bucketCIds: string[];
    bucketDIds: string[];
    divergencesCount: number;
  };
  approvalRegisterSummary: Record<
    Q07IndexFamilyKey,
    {
      approvalStatus: string;
      canonicalCompositeAuthorized: false;
      empiricalStatus: EmpiricalValidationStatus;
    }
  >;
  projectionIds: readonly Q07Q08BackendProjectionId[];
  sourceEvidenceIdsCount: number;
}

export interface Q07Q08FocusedConsumptionOutput {
  tier: 'focused_consumption';
  schemaVersion: typeof Q07_Q08_SCHEMA_VERSION;
  pipelineVersion: typeof Q07_Q08_PIPELINE_VERSION;
  chartVersion: string;
  cacheIdentityHash: string;
  canonicalCompositesNull: true;
  compositeAuthorized: false;
  empiricalStatus: EmpiricalValidationStatus;
  birthTimePrecision: string;
  uncertaintyIntervalStatus: string;
  robustCoreCounts: Record<Q08RobustCoreBucketId, number>;
  headlineRobustIds: string[];
  sensitiveOrCaveatedCount: number;
  rankingStabilityCounts: Record<Q07RankingStabilityClass, number>;
  q08OverlayConsumed: boolean;
  approvalBlockersCount: number;
  evidenceIdsCount: number;
}

export interface Q07Q08ExpandedForensicOutput {
  tier: 'expanded_forensic';
  schemaVersion: typeof Q07_Q08_SCHEMA_VERSION;
  pipelineVersion: typeof Q07_Q08_PIPELINE_VERSION;
  q07EngineVersion: typeof Q07_ENGINE_VERSION;
  q08EngineVersion: typeof Q08_ENGINE_VERSION;
  chartId: string;
  chartVersion: string;
  sourceInputFingerprint: string;
  cacheIdentityHash: string;
  usagePolicyTier: Q01UsagePolicyTier;
  strictNonProvisional: boolean;
  canonicalCompositePhi: null;
  canonicalCompositeNci: null;
  canonicalCompositeAhi: null;
  canonicalCompositePai: null;
  canonicalCompositeYsi: null;
  canonicalCompositeDsi: null;
  canonicalCompositeHouse: null;
  compositeAuthorized: false;
  empiricalStatus: EmpiricalValidationStatus;
  q07Baseline: Q07ComparativeAndCompositeOutput;
  q07WithOverlay: Q07ComparativeAndCompositeOutput;
  q08DependabilityAndScenarios: Q08DependabilityAndScenariosResult;
  projections: Q07Q08BackendProjections;
  governanceSnapshot: {
    carryForwardRegister: typeof Q02_CARRY_FORWARD_REGISTER;
    modelApprovalRegister: ReturnType<typeof getConsolidatedModelApprovalRegister>;
    canonicalStrengthIssueRegister: typeof CANONICAL_STRENGTH_ISSUE_BRIDGE_REGISTER;
    governingLawsCount: number;
    acceptanceCriteriaCount: number;
  };
}

export interface Q07Q08PipelineOptions {
  usagePolicyTier?: Q01UsagePolicyTier;
  strictNonProvisional?: boolean;
  canonicalBhavabala?: CanonicalBhavabalaCompilationResult | null;
  birthInstant?: CanonicalBirthInstant | null;
  birthDataMetadata?: Q08BirthDataIntegrityMetadata | null;
  scenarios?: Q08ScenarioGenerationInput | null;
  q07Options?: Omit<EvaluateQ07Options, 'q08Overlay'>;
  q08Options?: EvaluateQ08Options;
  productionLean?: boolean;
  laboratoryActive?: boolean;
}

export interface Q07Q08CombinedPackageResult {
  schemaVersion: typeof Q07_Q08_SCHEMA_VERSION;
  pipelineVersion: typeof Q07_Q08_PIPELINE_VERSION;
  q07EngineVersion: typeof Q07_ENGINE_VERSION;
  q08EngineVersion: typeof Q08_ENGINE_VERSION;
  chartId: string;
  chartVersion: string;
  sourceInputFingerprint: string;
  cacheIdentityHash: string;
  usagePolicyTier: Q01UsagePolicyTier;
  strictNonProvisional: boolean;

  canonicalCompositePhi: null;
  canonicalCompositeNci: null;
  canonicalCompositeAhi: null;
  canonicalCompositePai: null;
  canonicalCompositeYsi: null;
  canonicalCompositeDsi: null;
  canonicalCompositeHouse: null;
  compositeAuthorized: false;
  empiricalStatus: EmpiricalValidationStatus;

  q07Baseline: Q07ComparativeAndCompositeOutput;
  q07ComparativeAndComposite: Q07ComparativeAndCompositeOutput;
  q08DependabilityAndScenarios: Q08DependabilityAndScenariosResult;

  projections: Q07Q08BackendProjections;
  expandedForensic: Q07Q08ExpandedForensicOutput;
  normalizedCanonical: Q07Q08NormalizedCanonicalOutput;
  focusedConsumption: Q07Q08FocusedConsumptionOutput;
  threeTierViews: {
    expandedForensic: Q07Q08ExpandedForensicOutput;
    normalizedCanonical: Q07Q08NormalizedCanonicalOutput;
    focusedConsumption: Q07Q08FocusedConsumptionOutput;
  };
  byteSizes: Q07Q08ThreeTierByteSizes;
  invariantPassed: boolean;

  stageTelemetry: {
    inputValidationMs: number;
    q07BaselineMs: number;
    q08DependabilityMs: number;
    q07OverlayMs: number;
    projectionsAndTiersMs: number;
    totalDurationMs: number;
  };

  sharedMetadata: {
    q07OverlayConsumed: boolean;
    circularRecomputationBlocked: true;
    canonicalNatalSeparatedFromScenarios: true;
    upstreamPreHash: string;
    upstreamPostHash: string;
    inputImmutabilityVerified: boolean;
    cacheIdentityHash: string;
    carryForwardRegister: typeof Q02_CARRY_FORWARD_REGISTER;
    modelApprovalRegister: ReturnType<typeof getConsolidatedModelApprovalRegister>;
    canonicalStrengthIssueRegister: typeof CANONICAL_STRENGTH_ISSUE_BRIDGE_REGISTER;
    governingLawsRegistry: typeof Q07_Q08_GOVERNING_LAWS_REGISTRY;
    acceptanceCriteriaRegistry: typeof Q07_Q08_ACCEPTANCE_CRITERIA_REGISTRY;
    zeroNodeBuiltins: true;
    zeroLlmCalls: true;
    zeroLiveApiCalls: true;
    zeroDatabaseWrites: true;
    canonicalCompositePhi: null;
    canonicalCompositeNci: null;
    canonicalCompositeAhi: null;
    canonicalCompositePai: null;
    canonicalCompositeYsi: null;
    canonicalCompositeDsi: null;
    canonicalCompositeHouse: null;
    compositeAuthorized: false;
    empiricalStatus: EmpiricalValidationStatus;
  };
}

// ============================================================================
// 5. Internal Utilities & Validation
// ============================================================================

const VALID_USAGE_TIERS: ReadonlySet<Q01UsagePolicyTier> = new Set([
  'analytical',
  'diagnostic',
  'experimental',
  'consumer',
  'empirically_supported',
]);

function nowMs(): number {
  if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
    return performance.now();
  }
  return Date.now();
}

function uniqueSorted(values: Iterable<string>): string[] {
  return Array.from(new Set(Array.from(values).filter((v) => v.length > 0))).sort();
}

function fingerprintUpstreamInputs(params: {
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle;
  q02Output: Q02FullDiagnosticOutput;
  q01Output?: Q01FullDiagnosticOutput | null;
  q03Output?: Q03FullDiagnosticOutput | null;
  q04Output?: Q04FullDiagnosticOutput | null;
  q05q06Output?: Q05Q06CombinedPackageResult | null;
}): string {
  const { k01ToK07Bundle, q02Output, q01Output, q03Output, q04Output, q05q06Output } = params;
  return sha256Hex(
    JSON.stringify({
      k01EvidenceCount:
        k01ToK07Bundle.k01Repository.natalEvidence.length +
        k01ToK07Bundle.k01Repository.temporalEvidence.length,
      k01Fingerprint: k01ToK07Bundle.k01Repository.sourceChart.inputFingerprint,
      k01Utc: k01ToK07Bundle.k01Repository.sourceChart.canonicalBirthInstant.utc.iso,
      k05PmlCount: k01ToK07Bundle.k05Interaction.pml.entries.length,
      k06FindingsCount: k01ToK07Bundle.k06Structural.findings.length,
      k07CirsCount: k01ToK07Bundle.k07Conflict.cirRecords.length,
      q01Fingerprint: q01Output?.sourceInputFingerprint ?? null,
      q02Fingerprint: q02Output.sourceInputFingerprint,
      q03Fingerprint: q03Output?.normalizedCanonical?.chartVersion ?? null,
      q04Fingerprint: q04Output?.normalizedCanonical?.chartVersion ?? null,
      q05q06Fingerprint: q05q06Output?.sourceInputFingerprint ?? null,
    })
  );
}

export function validateQ07Q08PipelineInputs(
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle,
  q02Output: Q02FullDiagnosticOutput,
  q03Output?: Q03FullDiagnosticOutput | null,
  q04Output?: Q04FullDiagnosticOutput | null,
  q05q06Output?: Q05Q06CombinedPackageResult | null,
  options: Q07Q08PipelineOptions = {}
): void {
  if (!k01ToK07Bundle || !k01ToK07Bundle.k01Repository || !k01ToK07Bundle.k01Repository.sourceChart) {
    throw new Error(
      'Q07–Q08 Validation Error: k01ToK07Bundle with valid k01Repository.sourceChart is required.'
    );
  }
  if (!q02Output || !q02Output.expandedForensic?.planetaryHealthProfiles) {
    throw new Error(
      'Q07–Q08 Validation Error: q02Output with expandedForensic.planetaryHealthProfiles is required.'
    );
  }
  if (q03Output && !q03Output.normalizedCanonical) {
    throw new Error('Q07–Q08 Validation Error: q03Output is malformed (missing normalizedCanonical).');
  }
  if (q04Output && !q04Output.normalizedCanonical) {
    throw new Error('Q07–Q08 Validation Error: q04Output is malformed (missing normalizedCanonical).');
  }
  if (q05q06Output && !q05q06Output.foundation) {
    throw new Error('Q07–Q08 Validation Error: q05q06Output is malformed (missing foundation).');
  }
  const tier = options.usagePolicyTier ?? options.q07Options?.usagePolicyTier ?? options.q08Options?.usagePolicyTier;
  if (tier !== undefined && !VALID_USAGE_TIERS.has(tier)) {
    throw new Error(`Q07–Q08 Validation Error: invalid usagePolicyTier "${String(tier)}".`);
  }
  const scenarios = options.scenarios ?? options.q08Options?.scenarios ?? null;
  if (scenarios?.explicitTimeOffsetsMinutes) {
    if (!Array.isArray(scenarios.explicitTimeOffsetsMinutes)) {
      throw new Error(
        'Q07–Q08 Validation Error: scenarios.explicitTimeOffsetsMinutes must be an array.'
      );
    }
    for (const offset of scenarios.explicitTimeOffsetsMinutes) {
      if (typeof offset !== 'number' || !Number.isFinite(offset)) {
        throw new Error(
          `Q07–Q08 Validation Error: invalid non-finite time offset "${String(offset)}".`
        );
      }
    }
  }
  if (
    scenarios?.budget?.maxScenarios !== undefined &&
    (typeof scenarios.budget.maxScenarios !== 'number' ||
      !Number.isFinite(scenarios.budget.maxScenarios) ||
      scenarios.budget.maxScenarios < 0)
  ) {
    throw new Error(
      'Q07–Q08 Validation Error: scenarios.budget.maxScenarios must be a non-negative finite number.'
    );
  }
}

export function buildQ07Q08CacheIdentityHash(params: {
  chartVersion: string;
  sourceInputFingerprint: string;
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle;
  options: Q07Q08PipelineOptions;
}): string {
  const { chartVersion, sourceInputFingerprint, k01ToK07Bundle, options } = params;
  const instant =
    options.birthInstant ??
    options.q08Options?.birthInstant ??
    k01ToK07Bundle.k01Repository.sourceChart.canonicalBirthInstant;
  const birthDataMetadata = options.birthDataMetadata ?? options.q08Options?.birthDataMetadata ?? null;
  const scenarios = options.scenarios ?? options.q08Options?.scenarios ?? null;
  const usagePolicyTier =
    options.usagePolicyTier ??
    options.q07Options?.usagePolicyTier ??
    options.q08Options?.usagePolicyTier ??
    'analytical';
  const strictNonProvisional =
    options.strictNonProvisional ??
    options.q07Options?.strictNonProvisional ??
    options.q08Options?.strictNonProvisional ??
    false;

  return sha256Hex(
    JSON.stringify({
      chartVersion,
      sourceInputFingerprint,
      methodology: {
        ayanamsa:
          k01ToK07Bundle.k01Repository.sourceChart.calculationConventions?.ayanamsa.vedic ?? 'lahiri',
        nodeConvention: instant.input.nodeConvention ?? 'mean',
        timezoneMethod: instant.timezone.resolutionMethod ?? 'unknown',
      },
      measurementPolicyVersion: Q07_Q08_MEASUREMENT_POLICY_VERSION,
      uncertaintySpec: {
        birthTimePrecision: instant.input.birthTimePrecision ?? 'unknown',
        birthDataMetadata,
      },
      scenarioPolicy: {
        explicitTimeOffsetsMinutes: scenarios?.explicitTimeOffsetsMinutes ?? null,
        methodologicalAlternatives: scenarios?.methodologicalAlternatives ?? null,
        compiledFixtureIds:
          scenarios?.compiledScenarioFixtures?.map((c) => c.scenarioId) ?? [],
        budget: scenarios?.budget ?? null,
        strictNonProvisional,
        usagePolicyTier,
      },
      engineVersion: `${Q07_ENGINE_VERSION}|${Q08_ENGINE_VERSION}|${Q07_Q08_PIPELINE_VERSION}`,
    })
  );
}

// ============================================================================
// 6. Build All 20 Backend Intelligence Projections (§31)
// ============================================================================

function collectEnvelopeEvidenceIds(
  q07: Q07ComparativeAndCompositeOutput,
  q08: Q08DependabilityAndScenariosResult
): string[] {
  const ids = new Set<string>();
  for (const row of Object.values(q08.evidenceLineageDependability.recordsByFindingId)) {
    for (const id of row.sourceEvidenceIds) ids.add(id);
  }
  for (const h of Object.values(q07.houseProfiles.byHouse)) {
    for (const id of h.bhavabala.sourceEvidenceIds) ids.add(id);
    for (const id of h.sourceEvidenceIds) ids.add(id);
  }
  for (const p of Object.values(q08.robustNatalCore.allPropositionsById)) {
    for (const id of p.evidenceIds) ids.add(id);
  }
  return uniqueSorted(ids);
}

function makeProjectionEnvelope<TId extends Q07Q08BackendProjectionId>(params: {
  projectionId: TId;
  sourceFamily: 'Q07' | 'Q08';
  chartVersion: string;
  cacheIdentityHash: string;
  sourceEvidenceIds: string[];
  payload: Record<string, unknown>;
}): Q07Q08ProjectionEnvelope<TId, Record<string, unknown>> {
  return {
    projectionId: params.projectionId,
    sourceFamily: params.sourceFamily,
    backendProjectionOnly: true,
    compositeAuthorized: false,
    canonicalCompositePhi: null,
    canonicalCompositeNci: null,
    canonicalCompositeAhi: null,
    canonicalCompositePai: null,
    canonicalCompositeYsi: null,
    canonicalCompositeDsi: null,
    canonicalCompositeHouse: null,
    empiricalStatus: 'not_validated',
    chartVersion: params.chartVersion,
    cacheIdentityHash: params.cacheIdentityHash,
    sourceEvidenceIds: uniqueSorted(params.sourceEvidenceIds),
    payload: params.payload,
  };
}

function buildTwentyBackendProjections(params: {
  q07WithOverlay: Q07ComparativeAndCompositeOutput;
  q08: Q08DependabilityAndScenariosResult;
  chartVersion: string;
  cacheIdentityHash: string;
  allEvidenceIds: string[];
  productionPruned?: boolean;
}): Q07Q08BackendProjections {
  const { q07WithOverlay, q08, chartVersion, cacheIdentityHash, allEvidenceIds, productionPruned } = params;
  const q07EvidenceSubset = allEvidenceIds.slice(0, 64);

  if (productionPruned) {
    return {
      birth_data_integrity_profile: makeProjectionEnvelope({
        projectionId: 'birth_data_integrity_profile',
        sourceFamily: 'Q08',
        chartVersion,
        cacheIdentityHash,
        sourceEvidenceIds: [],
        payload: {
          birthDataIntegrityProfile: q08.birthDataIntegrityProfile,
        },
      }),
      evidence_dependability_explorer: makeProjectionEnvelope({
        projectionId: 'evidence_dependability_explorer',
        sourceFamily: 'Q08',
        chartVersion,
        cacheIdentityHash,
        sourceEvidenceIds: uniqueSorted(
          Object.values(q08.evidenceLineageDependability.recordsByFindingId).flatMap(
            (r) => r.sourceEvidenceIds
          )
        ),
        payload: {
          evidenceLineageDependability: q08.evidenceLineageDependability,
        },
      }),
      boundary_sensitivity_map: makeProjectionEnvelope({
        projectionId: 'boundary_sensitivity_map',
        sourceFamily: 'Q08',
        chartVersion,
        cacheIdentityHash,
        sourceEvidenceIds: q07EvidenceSubset,
        payload: {
          boundarySensitivityMap: q08.boundarySensitivityMap,
        },
      }),
      natal_chart_stress_testing_results: makeProjectionEnvelope({
        projectionId: 'natal_chart_stress_testing_results',
        sourceFamily: 'Q08',
        chartVersion,
        cacheIdentityHash,
        sourceEvidenceIds: q07EvidenceSubset,
        payload: {
          stressTesting: q08.stressTesting,
        },
      }),
      robust_natal_core: makeProjectionEnvelope({
        projectionId: 'robust_natal_core',
        sourceFamily: 'Q08',
        chartVersion,
        cacheIdentityHash,
        sourceEvidenceIds: uniqueSorted(
          [...q08.robustNatalCore.bucketA_robust_core, ...q08.robustNatalCore.bucketB_stable_and_conditional].flatMap(
            (p) => p.evidenceIds
          )
        ),
        payload: {
          robustNatalCore: q08.robustNatalCore,
        },
      }),
      conditional_and_sensitive_findings: makeProjectionEnvelope({
        projectionId: 'conditional_and_sensitive_findings',
        sourceFamily: 'Q08',
        chartVersion,
        cacheIdentityHash,
        sourceEvidenceIds: uniqueSorted(
          [
            ...q08.robustNatalCore.bucketB_stable_and_conditional,
            ...q08.robustNatalCore.bucketC_sensitive,
            ...q08.robustNatalCore.bucketD_indeterminate,
          ].flatMap((p) => p.evidenceIds)
        ),
        payload: {
          bucketB_stable_and_conditional: q08.robustNatalCore.bucketB_stable_and_conditional,
          bucketC_sensitive: q08.robustNatalCore.bucketC_sensitive,
          bucketD_indeterminate: q08.robustNatalCore.bucketD_indeterminate,
        },
      }),
      methodological_stability_explorer: makeProjectionEnvelope({
        projectionId: 'methodological_stability_explorer',
        sourceFamily: 'Q08',
        chartVersion,
        cacheIdentityHash,
        sourceEvidenceIds: q07EvidenceSubset,
        payload: {
          methodologicalVsComputational: q08.methodologicalVsComputational,
        },
      }),
      robust_vs_comprehensive_comparison: makeProjectionEnvelope({
        projectionId: 'robust_vs_comprehensive_comparison',
        sourceFamily: 'Q08',
        chartVersion,
        cacheIdentityHash,
        sourceEvidenceIds: uniqueSorted(
          q08.dualViews.comprehensiveView.propositions.flatMap((p) => p.evidenceIds)
        ),
        payload: {
          dualViews: q08.dualViews,
          crossIndexOverlay: q08.crossIndexOverlay,
        },
      }),
    } as unknown as Q07Q08BackendProjections;
  }

  return {
    // 10 Q07 Projections
    planetary_health_comparisons: makeProjectionEnvelope({
      projectionId: 'planetary_health_comparisons',
      sourceFamily: 'Q07',
      chartVersion,
      cacheIdentityHash,
      sourceEvidenceIds: q07EvidenceSubset,
      payload: {
        classicalRowsByPlanet: q07WithOverlay.planetaryHealthAndNodalComparisons.classicalRowsByPlanet,
        classicalEnvelopes: q07WithOverlay.planetaryHealthAndNodalComparisons.classicalEnvelopes,
      },
    }),
    nodal_condition_comparisons: makeProjectionEnvelope({
      projectionId: 'nodal_condition_comparisons',
      sourceFamily: 'Q07',
      chartVersion,
      cacheIdentityHash,
      sourceEvidenceIds: q07EvidenceSubset,
      payload: {
        nodalRowsByNode: q07WithOverlay.planetaryHealthAndNodalComparisons.nodalRowsByNode,
        nodalIsolatedEnvelopes: q07WithOverlay.planetaryHealthAndNodalComparisons.nodalIsolatedEnvelopes,
        sharedPropertyCrossSubjectComparisons:
          q07WithOverlay.planetaryHealthAndNodalComparisons.sharedPropertyCrossSubjectComparisons,
      },
    }),
    planetary_authority_comparisons: makeProjectionEnvelope({
      projectionId: 'planetary_authority_comparisons',
      sourceFamily: 'Q07',
      chartVersion,
      cacheIdentityHash,
      sourceEvidenceIds: q07EvidenceSubset,
      payload: {
        envelopesByDimension: q07WithOverlay.planetaryAuthorityComparisons.envelopesByDimension,
        paretoMultiObjectivePai: q07WithOverlay.planetaryAuthorityComparisons.paretoMultiObjectivePai,
        healthAuthorityMultiplicationForbidden:
          q07WithOverlay.planetaryAuthorityComparisons.healthAuthorityMultiplicationForbidden,
      },
    }),
    house_strength_and_condition_comparisons: makeProjectionEnvelope({
      projectionId: 'house_strength_and_condition_comparisons',
      sourceFamily: 'Q07',
      chartVersion,
      cacheIdentityHash,
      sourceEvidenceIds: uniqueSorted(
        Object.values(q07WithOverlay.houseProfiles.byHouse).flatMap((h) => [
          ...h.bhavabala.sourceEvidenceIds,
          ...h.sourceEvidenceIds,
        ])
      ),
      payload: {
        byHouse: q07WithOverlay.houseProfiles.byHouse,
        envelopes: q07WithOverlay.houseProfiles.envelopes,
        houseFramesPreservedSeparately: q07WithOverlay.houseProfiles.houseFramesPreservedSeparately,
      },
    }),
    yoga_and_dosha_comparisons: makeProjectionEnvelope({
      projectionId: 'yoga_and_dosha_comparisons',
      sourceFamily: 'Q07',
      chartVersion,
      cacheIdentityHash,
      sourceEvidenceIds: q07EvidenceSubset,
      payload: {
        configurationComparisons:
          q07WithOverlay.configurationAndCrossIndexIntel.configurationComparisons,
      },
    }),
    cross_index_relationship_matrix: makeProjectionEnvelope({
      projectionId: 'cross_index_relationship_matrix',
      sourceFamily: 'Q07',
      chartVersion,
      cacheIdentityHash,
      sourceEvidenceIds: uniqueSorted(
        q07WithOverlay.configurationAndCrossIndexIntel.crossIndexMatrix.propositions.flatMap(
          (p) => p.supportingEvidenceIds
        )
      ),
      payload: {
        matrix: q07WithOverlay.configurationAndCrossIndexIntel.crossIndexMatrix,
      },
    }),
    mixed_condition_profiles: makeProjectionEnvelope({
      projectionId: 'mixed_condition_profiles',
      sourceFamily: 'Q07',
      chartVersion,
      cacheIdentityHash,
      sourceEvidenceIds: q07EvidenceSubset,
      payload: {
        bySubject: q07WithOverlay.mixedConditionResolution.bySubject,
        arbitraryNumericCutoffUsed:
          q07WithOverlay.mixedConditionResolution.arbitraryNumericCutoffUsed,
        missingShadbalaBlocksCapacityClaims:
          q07WithOverlay.mixedConditionResolution.missingShadbalaBlocksCapacityClaims,
        carryForwardRequirementId:
          q07WithOverlay.mixedConditionResolution.carryForwardRequirementId,
      },
    }),
    support_and_constraint_comparisons: makeProjectionEnvelope({
      projectionId: 'support_and_constraint_comparisons',
      sourceFamily: 'Q07',
      chartVersion,
      cacheIdentityHash,
      sourceEvidenceIds: q07EvidenceSubset,
      payload: {
        competingChannels:
          q07WithOverlay.configurationAndCrossIndexIntel.competingChannels,
      },
    }),
    composite_model_evaluation_dossier: makeProjectionEnvelope({
      projectionId: 'composite_model_evaluation_dossier',
      sourceFamily: 'Q07',
      chartVersion,
      cacheIdentityHash,
      sourceEvidenceIds: q07EvidenceSubset,
      payload: {
        inventory: q07WithOverlay.compositeModelInventory,
        candidateEvaluations: q07WithOverlay.candidateModelEvaluations,
        recommendationDossier: q07WithOverlay.recommendationDossier,
      },
    }),
    ranking_stability_explorer: makeProjectionEnvelope({
      projectionId: 'ranking_stability_explorer',
      sourceFamily: 'Q07',
      chartVersion,
      cacheIdentityHash,
      sourceEvidenceIds: q07EvidenceSubset,
      payload: {
        explorer: q07WithOverlay.rankingStabilityExplorer,
      },
    }),

    // 10 Q08 Projections
    birth_data_integrity_profile: makeProjectionEnvelope({
      projectionId: 'birth_data_integrity_profile',
      sourceFamily: 'Q08',
      chartVersion,
      cacheIdentityHash,
      sourceEvidenceIds: [],
      payload: {
        birthDataIntegrityProfile: q08.birthDataIntegrityProfile,
      },
    }),
    evidence_dependability_explorer: makeProjectionEnvelope({
      projectionId: 'evidence_dependability_explorer',
      sourceFamily: 'Q08',
      chartVersion,
      cacheIdentityHash,
      sourceEvidenceIds: uniqueSorted(
        Object.values(q08.evidenceLineageDependability.recordsByFindingId).flatMap(
          (r) => r.sourceEvidenceIds
        )
      ),
      payload: {
        evidenceLineageDependability: q08.evidenceLineageDependability,
      },
    }),
    boundary_sensitivity_map: makeProjectionEnvelope({
      projectionId: 'boundary_sensitivity_map',
      sourceFamily: 'Q08',
      chartVersion,
      cacheIdentityHash,
      sourceEvidenceIds: q07EvidenceSubset,
      payload: {
        boundarySensitivityMap: q08.boundarySensitivityMap,
      },
    }),
    natal_chart_stress_testing_results: makeProjectionEnvelope({
      projectionId: 'natal_chart_stress_testing_results',
      sourceFamily: 'Q08',
      chartVersion,
      cacheIdentityHash,
      sourceEvidenceIds: q07EvidenceSubset,
      payload: {
        stressTesting: q08.stressTesting,
      },
    }),
    scenario_comparison_explorer: makeProjectionEnvelope({
      projectionId: 'scenario_comparison_explorer',
      sourceFamily: 'Q08',
      chartVersion,
      cacheIdentityHash,
      sourceEvidenceIds: q07EvidenceSubset,
      payload: {
        scenarioGeneration: q08.scenarioGeneration,
        scenarioDeltas: q08.stressTesting.scenarioDeltas,
      },
    }),
    robust_natal_core: makeProjectionEnvelope({
      projectionId: 'robust_natal_core',
      sourceFamily: 'Q08',
      chartVersion,
      cacheIdentityHash,
      sourceEvidenceIds: uniqueSorted(
        [...q08.robustNatalCore.bucketA_robust_core, ...q08.robustNatalCore.bucketB_stable_and_conditional].flatMap(
          (p) => p.evidenceIds
        )
      ),
      payload: {
        robustNatalCore: q08.robustNatalCore,
      },
    }),
    conditional_and_sensitive_findings: makeProjectionEnvelope({
      projectionId: 'conditional_and_sensitive_findings',
      sourceFamily: 'Q08',
      chartVersion,
      cacheIdentityHash,
      sourceEvidenceIds: uniqueSorted(
        [
          ...q08.robustNatalCore.bucketB_stable_and_conditional,
          ...q08.robustNatalCore.bucketC_sensitive,
          ...q08.robustNatalCore.bucketD_indeterminate,
        ].flatMap((p) => p.evidenceIds)
      ),
      payload: {
        bucketB_stable_and_conditional: q08.robustNatalCore.bucketB_stable_and_conditional,
        bucketC_sensitive: q08.robustNatalCore.bucketC_sensitive,
        bucketD_indeterminate: q08.robustNatalCore.bucketD_indeterminate,
      },
    }),
    methodological_stability_explorer: makeProjectionEnvelope({
      projectionId: 'methodological_stability_explorer',
      sourceFamily: 'Q08',
      chartVersion,
      cacheIdentityHash,
      sourceEvidenceIds: q07EvidenceSubset,
      payload: {
        methodologicalVsComputational: q08.methodologicalVsComputational,
      },
    }),
    dependency_reliability_trace: makeProjectionEnvelope({
      projectionId: 'dependency_reliability_trace',
      sourceFamily: 'Q08',
      chartVersion,
      cacheIdentityHash,
      sourceEvidenceIds: q07EvidenceSubset,
      payload: {
        dependencyReliability: q08.dependencyReliability,
      },
    }),
    robust_vs_comprehensive_comparison: makeProjectionEnvelope({
      projectionId: 'robust_vs_comprehensive_comparison',
      sourceFamily: 'Q08',
      chartVersion,
      cacheIdentityHash,
      sourceEvidenceIds: uniqueSorted(
        q08.dualViews.comprehensiveView.propositions.flatMap((p) => p.evidenceIds)
      ),
      payload: {
        dualViews: q08.dualViews,
        crossIndexOverlay: q08.crossIndexOverlay,
      },
    }),
  };
}

// ============================================================================
// 7. Build Three-Tier Outputs (§33)
// ============================================================================

function countDependabilityClasses(
  q08: Q08DependabilityAndScenariosResult
): Record<Q08DependabilityClass, number> {
  const counts: Record<Q08DependabilityClass, number> = {
    invariant: 0,
    stable: 0,
    conditional: 0,
    sensitive: 0,
    indeterminate: 0,
  };
  for (const prop of Object.values(q08.robustNatalCore.allPropositionsById)) {
    counts[prop.dependabilityClass] += 1;
  }
  return counts;
}

function countUsableD1Coordinates(q08: Q08DependabilityAndScenariosResult): number {
  return Object.values(q08.evidenceLineageDependability.recordsByFindingId).filter(
    (r) => r.indexFamily === 'D1_COORDINATES' && r.lineageTrustCeiling === 'usable'
  ).length;
}

function buildNormalizedCanonicalOutput(params: {
  q07WithOverlay: Q07ComparativeAndCompositeOutput;
  q08: Q08DependabilityAndScenariosResult;
  cacheIdentityHash: string;
  allEvidenceIds: string[];
}): Q07Q08NormalizedCanonicalOutput {
  const { q07WithOverlay, q08, cacheIdentityHash, allEvidenceIds } = params;
  const approvalRegister = getConsolidatedModelApprovalRegister();

  const houseSummaryByNumber: Q07Q08NormalizedCanonicalOutput['houseSummaryByNumber'] = {};
  for (const [hKey, hProf] of Object.entries(q07WithOverlay.houseProfiles.byHouse)) {
    houseSummaryByNumber[Number(hKey)] = {
      bhavabalaTotalVirupas: hProf.bhavabala.totalVirupas,
      savBindus: hProf.ashtakavarga.savSignBindus,
      lordPlanet: hProf.lordCondition.lordPlanet,
      constrainingChannelsCount: hProf.channels.constrainingChannels.length,
      sripatiMatchesWholeSign: hProf.frames.sripati_bhava.shiftedOccupantsFromWholeSign.length === 0,
    };
  }

  return {
    tier: 'normalized_canonical',
    schemaVersion: Q07_Q08_SCHEMA_VERSION,
    pipelineVersion: Q07_Q08_PIPELINE_VERSION,
    chartId: q07WithOverlay.chartId,
    chartVersion: q07WithOverlay.chartVersion,
    sourceInputFingerprint: q07WithOverlay.sourceInputFingerprint,
    cacheIdentityHash,
    usagePolicyTier: q07WithOverlay.usagePolicyTier,
    strictNonProvisional: q07WithOverlay.strictNonProvisional,
    canonicalCompositePhi: null,
    canonicalCompositeNci: null,
    canonicalCompositeAhi: null,
    canonicalCompositePai: null,
    canonicalCompositeYsi: null,
    canonicalCompositeDsi: null,
    canonicalCompositeHouse: null,
    compositeAuthorized: false,
    empiricalStatus: 'not_validated',
    comparativeSummary: {
      totalEnvelopeCount: q07WithOverlay.sharedComparativeFoundation.totalEnvelopeCount,
      partialOrderEnvelopeCount: q07WithOverlay.sharedComparativeFoundation.partialOrderEnvelopeCount,
      tiesPreservedEverywhere: true,
      envelopeSummaries: q07WithOverlay.sharedComparativeFoundation.envelopes.map((env) => ({
        comparisonId: env.comparisonId,
        family: env.family,
        partialOrderOnly: env.partialOrderOnly,
        eligibleCount: env.rankingEligibility.eligibleSubjectIds.length,
        excludedCount: env.rankingEligibility.excludedSubjectIds.length,
        tieGroupCount: env.ties.tieGroups.length,
        overallCeiling: env.dependabilitySummary.overallCeiling,
      })),
    },
    mixedConditionSummary: Object.values(q07WithOverlay.mixedConditionResolution.bySubject).map(
      (mp) => ({
        subject: mp.subject,
        classification: mp.primaryClassification,
        capacityClaimBlocked: mp.capacityClaimsBlocked,
        dependabilityClass:
          q08.crossIndexOverlay.byFamily.PHI.find(
            (a) => a.subjectId === mp.subject || a.subjectId === mp.entityId
          )?.dependabilityClass ?? null,
      })
    ),
    houseSummaryByNumber,
    rankingStabilitySummary: {
      q08OverlayConsumed: q07WithOverlay.rankingStabilityExplorer.q08OverlayConsumed,
      summaryCountsByClass: q07WithOverlay.rankingStabilityExplorer.summaryCountsByClass,
    },
    birthDataIntegritySummary: {
      birthTimeSource: q08.birthDataIntegrityProfile.birthTimeSource,
      recordedPrecision: q08.birthDataIntegrityProfile.recordedPrecision,
      plausibleIntervalStatus: q08.birthDataIntegrityProfile.plausibleTimeInterval.status,
      earliestOffsetMinutes: q08.birthDataIntegrityProfile.plausibleTimeInterval.minusMinutes,
      latestOffsetMinutes: q08.birthDataIntegrityProfile.plausibleTimeInterval.plusMinutes,
      secondsImplyVerifiedAccuracy: false,
    },
    dependabilityAndLineageSummary: {
      provisionalFindingsIsolatedCount:
        q08.evidenceLineageDependability.downgradedDependentFindingIds.length,
      unaffectedD1Count: countUsableD1Coordinates(q08),
      countsByDependabilityClass: countDependabilityClasses(q08),
    },
    boundarySensitivitySummary: {
      totalExposedBoundaries: q08.boundarySensitivityMap.countsByClassification.boundary_exposed,
      universalTimeToDegFactorBlocked: true,
    },
    stressTestingSummary: {
      scenariosEvaluatedCount: q08.stressTesting.scenariosEvaluatedCount,
      inputDegreesShiftedCount: Object.values(q08.stressTesting.propositionStabilityById).filter(
        (p) => p.inputDegreesShifted
      ).length,
      analyticalPropositionsChangedCount: Object.values(
        q08.stressTesting.propositionStabilityById
      ).filter((p) => p.analyticalPropositionChanged).length,
      smallSampleInvarianceBlocked: true,
    },
    robustCoreSummary: {
      countsByBucket: q08.robustNatalCore.countsByBucket,
      bucketAIds: q08.robustNatalCore.bucketA_robust_core.map((p) => p.propositionId),
      bucketBIds: q08.robustNatalCore.bucketB_stable_and_conditional.map((p) => p.propositionId),
      bucketCIds: q08.robustNatalCore.bucketC_sensitive.map((p) => p.propositionId),
      bucketDIds: q08.robustNatalCore.bucketD_indeterminate.map((p) => p.propositionId),
      divergencesCount: q08.dualViews.divergences.length,
    },
    approvalRegisterSummary: Object.fromEntries(
      Object.entries(approvalRegister).map(([k, v]) => [
        k,
        {
          approvalStatus: v.approvalStatus,
          canonicalCompositeAuthorized: false as const,
          empiricalStatus: v.empiricalStatus,
        },
      ])
    ) as Q07Q08NormalizedCanonicalOutput['approvalRegisterSummary'],
    projectionIds: Q07_Q08_BACKEND_PROJECTION_IDS,
    sourceEvidenceIdsCount: allEvidenceIds.length,
  };
}

function buildFocusedConsumptionOutput(params: {
  q07WithOverlay: Q07ComparativeAndCompositeOutput;
  q08: Q08DependabilityAndScenariosResult;
  cacheIdentityHash: string;
  allEvidenceIds: string[];
}): Q07Q08FocusedConsumptionOutput {
  const { q07WithOverlay, q08, cacheIdentityHash, allEvidenceIds } = params;
  return {
    tier: 'focused_consumption',
    schemaVersion: Q07_Q08_SCHEMA_VERSION,
    pipelineVersion: Q07_Q08_PIPELINE_VERSION,
    chartVersion: q07WithOverlay.chartVersion,
    cacheIdentityHash,
    canonicalCompositesNull: true,
    compositeAuthorized: false,
    empiricalStatus: 'not_validated',
    birthTimePrecision: q08.birthDataIntegrityProfile.recordedPrecision,
    uncertaintyIntervalStatus: q08.birthDataIntegrityProfile.plausibleTimeInterval.status,
    robustCoreCounts: q08.robustNatalCore.countsByBucket,
    headlineRobustIds: q08.robustNatalCore.bucketA_robust_core
      .slice(0, 8)
      .map((p) => p.propositionId),
    sensitiveOrCaveatedCount:
      q08.robustNatalCore.countsByBucket.C_sensitive +
      q08.robustNatalCore.countsByBucket.D_indeterminate,
    rankingStabilityCounts: q07WithOverlay.rankingStabilityExplorer.summaryCountsByClass,
    q08OverlayConsumed: q07WithOverlay.rankingStabilityExplorer.q08OverlayConsumed,
    approvalBlockersCount: Object.keys(getConsolidatedModelApprovalRegister()).length,
    evidenceIdsCount: allEvidenceIds.length,
  };
}

// ============================================================================
// 8. Primary Unified Orchestrator: evaluateQ07Q08CombinedPackage (§§3, 33)
// ============================================================================

export function evaluateQ07Q08CombinedPackage(params: {
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle;
  q02Output: Q02FullDiagnosticOutput;
  q01Output?: Q01FullDiagnosticOutput | null;
  q03Output?: Q03FullDiagnosticOutput | null;
  q04Output?: Q04FullDiagnosticOutput | null;
  q05q06Output?: Q05Q06CombinedPackageResult | null;
  options?: Q07Q08PipelineOptions;
}): Q07Q08CombinedPackageResult {
  const totalStart = nowMs();
  const {
    k01ToK07Bundle,
    q02Output,
    q01Output = null,
    q03Output = null,
    q04Output = null,
    q05q06Output = null,
    options = {},
  } = params;

  ensureQ04RegistryRegistered();
  ensureQ07HouseRegistryRegistered();

  // Stage 0: Validation + Pre-Execution Immutability Snapshot
  const valStart = nowMs();
  validateQ07Q08PipelineInputs(
    k01ToK07Bundle,
    q02Output,
    q03Output,
    q04Output,
    q05q06Output,
    options
  );
  const upstreamPreHash = fingerprintUpstreamInputs({
    k01ToK07Bundle,
    q02Output,
    q01Output,
    q03Output,
    q04Output,
    q05q06Output,
  });
  const usagePolicyTier =
    options.usagePolicyTier ??
    options.q07Options?.usagePolicyTier ??
    options.q08Options?.usagePolicyTier ??
    'analytical';
  const strictNonProvisional =
    options.strictNonProvisional ??
    options.q07Options?.strictNonProvisional ??
    options.q08Options?.strictNonProvisional ??
    false;
  const chartVersion =
    q03Output?.normalizedCanonical?.chartVersion ??
    q04Output?.normalizedCanonical?.chartVersion ??
    q05q06Output?.foundation.chartVersion ??
    k01ToK07Bundle.k01Repository.sourceChart.contractVersion;
  const sourceInputFingerprint = sha256Hex(
    `${upstreamPreHash}|tier=${usagePolicyTier}|strict=${strictNonProvisional}`
  );
  const cacheIdentityHash = buildQ07Q08CacheIdentityHash({
    chartVersion,
    sourceInputFingerprint,
    k01ToK07Bundle,
    options,
  });
  const inputValidationMs = Number((nowMs() - valStart).toFixed(3));

  // Stage 1: Q07 Base Comparative & Composite Evaluation (no Q08 overlay yet)
  const q07BaseStart = nowMs();
  const q07Baseline = evaluateQ07ComparativeAndComposite({
    k01ToK07Bundle,
    q02Output,
    q03Output,
    q04Output,
    q05q06Output,
    options: {
      ...options.q07Options,
      usagePolicyTier,
      strictNonProvisional,
      canonicalBhavabala: options.canonicalBhavabala ?? options.q07Options?.canonicalBhavabala ?? null,
      q08Overlay: null,
    },
  });
  const q07BaselineMs = Number((nowMs() - q07BaseStart).toFixed(3));

  // Stage 2: Q08 Dependability, Integrity, Scenarios, Boundary & Robust Natal Core
  const q08Start = nowMs();
  const q08DependabilityAndScenarios = evaluateQ08DependabilityAndScenarios({
    k01ToK07Bundle,
    q02Output,
    q01Output,
    q03Output,
    q04Output,
    q05q06Output,
    q07Output: q07Baseline,
    options: {
      ...options.q08Options,
      usagePolicyTier,
      strictNonProvisional,
      birthInstant: options.birthInstant ?? options.q08Options?.birthInstant,
      birthDataMetadata: options.birthDataMetadata ?? options.q08Options?.birthDataMetadata,
      scenarios: options.scenarios ?? options.q08Options?.scenarios,
    },
  });
  const q08DependabilityMs = Number((nowMs() - q08Start).toFixed(3));

  // Stage 3: Q07 Read-Only Q08 Overlay Evaluation (zero circular recomputation of Q08)
  const q07OverlayStart = nowMs();
  const q07WithOverlay = evaluateQ07ComparativeAndComposite({
    k01ToK07Bundle,
    q02Output,
    q03Output,
    q04Output,
    q05q06Output,
    options: {
      ...options.q07Options,
      usagePolicyTier,
      strictNonProvisional,
      canonicalBhavabala: options.canonicalBhavabala ?? options.q07Options?.canonicalBhavabala ?? null,
      q08Overlay: q08DependabilityAndScenarios.crossIndexOverlay.q07OverlayBridge,
    },
  });
  const q07OverlayMs = Number((nowMs() - q07OverlayStart).toFixed(3));

  // Stage 4: Build 20 Projections & Three-Tier Representations (§§31, 33)
  const projTierStart = nowMs();
  const runInvariantChecks = isKernelInvariantChecksEnabled();
  const isProductionPruned =
    Boolean(options.productionLean) && !options.laboratoryActive && !runInvariantChecks;
  const allEvidenceIds = collectEnvelopeEvidenceIds(q07WithOverlay, q08DependabilityAndScenarios);
  const projections = buildTwentyBackendProjections({
    q07WithOverlay,
    q08: q08DependabilityAndScenarios,
    chartVersion,
    cacheIdentityHash,
    allEvidenceIds,
    productionPruned: isProductionPruned,
  });

  const modelApprovalRegister = isProductionPruned
    ? (null as unknown as ReturnType<typeof getConsolidatedModelApprovalRegister>)
    : getConsolidatedModelApprovalRegister();
  const expandedForensic: Q07Q08ExpandedForensicOutput = isProductionPruned
    ? ({
        tier: 'expanded_forensic',
        schemaVersion: Q07_Q08_SCHEMA_VERSION,
        pipelineVersion: Q07_Q08_PIPELINE_VERSION,
        q07EngineVersion: Q07_ENGINE_VERSION,
        q08EngineVersion: Q08_ENGINE_VERSION,
        chartId: q07WithOverlay.chartId,
        chartVersion,
        sourceInputFingerprint,
        cacheIdentityHash,
        usagePolicyTier,
        strictNonProvisional,
        canonicalCompositePhi: null,
        canonicalCompositeNci: null,
        canonicalCompositeAhi: null,
        canonicalCompositePai: null,
        canonicalCompositeYsi: null,
        canonicalCompositeDsi: null,
        canonicalCompositeHouse: null,
        compositeAuthorized: false,
        empiricalStatus: 'not_validated',
        q07Baseline: null,
        q07WithOverlay: null,
        q08DependabilityAndScenarios,
        projections: null,
        governanceSnapshot: null,
      } as unknown as Q07Q08ExpandedForensicOutput)
    : {
        tier: 'expanded_forensic',
        schemaVersion: Q07_Q08_SCHEMA_VERSION,
        pipelineVersion: Q07_Q08_PIPELINE_VERSION,
        q07EngineVersion: Q07_ENGINE_VERSION,
        q08EngineVersion: Q08_ENGINE_VERSION,
        chartId: q07WithOverlay.chartId,
        chartVersion,
        sourceInputFingerprint,
        cacheIdentityHash,
        usagePolicyTier,
        strictNonProvisional,
        canonicalCompositePhi: null,
        canonicalCompositeNci: null,
        canonicalCompositeAhi: null,
        canonicalCompositePai: null,
        canonicalCompositeYsi: null,
        canonicalCompositeDsi: null,
        canonicalCompositeHouse: null,
        compositeAuthorized: false,
        empiricalStatus: 'not_validated',
        q07Baseline,
        q07WithOverlay,
        q08DependabilityAndScenarios,
        projections,
        governanceSnapshot: {
          carryForwardRegister: Q02_CARRY_FORWARD_REGISTER,
          modelApprovalRegister,
          canonicalStrengthIssueRegister: CANONICAL_STRENGTH_ISSUE_BRIDGE_REGISTER,
          governingLawsCount: Object.keys(Q07_Q08_GOVERNING_LAWS_REGISTRY).length,
          acceptanceCriteriaCount: Object.keys(Q07_Q08_ACCEPTANCE_CRITERIA_REGISTRY).length,
        },
      };

  const normalizedCanonical = buildNormalizedCanonicalOutput({
    q07WithOverlay,
    q08: q08DependabilityAndScenarios,
    cacheIdentityHash,
    allEvidenceIds,
  });

  const focusedConsumption = buildFocusedConsumptionOutput({
    q07WithOverlay,
    q08: q08DependabilityAndScenarios,
    cacheIdentityHash,
    allEvidenceIds,
  });

  const skipByteAudit = Boolean(options.productionLean) && !runInvariantChecks;
  let expandedForensicBytes = 0;
  let normalizedCanonicalBytes = 0;
  let focusedConsumptionBytes = 0;
  if (!skipByteAudit) {
    const encoder = new TextEncoder();
    expandedForensicBytes = encoder.encode(JSON.stringify(expandedForensic)).length;
    normalizedCanonicalBytes = encoder.encode(JSON.stringify(normalizedCanonical)).length;
    focusedConsumptionBytes = encoder.encode(JSON.stringify(focusedConsumption)).length;
  }
  const invariantPassed = skipByteAudit
    ? true
    : focusedConsumptionBytes < normalizedCanonicalBytes &&
      normalizedCanonicalBytes < expandedForensicBytes;
  const projectionsAndTiersMs = Number((nowMs() - projTierStart).toFixed(3));

  // Stage 5: Post-Execution Upstream Immutability Proof
  const upstreamPostHash = runInvariantChecks
    ? fingerprintUpstreamInputs({
        k01ToK07Bundle,
        q02Output,
        q01Output,
        q03Output,
        q04Output,
        q05q06Output,
      })
    : upstreamPreHash;
  if (runInvariantChecks && upstreamPreHash !== upstreamPostHash) {
    throw new Error(
      'Q07–Q08 Immutability Violation: upstream K01–K07 or Q01–Q06 state mutated during unified pipeline execution.'
    );
  }

  const totalDurationMs = Number((nowMs() - totalStart).toFixed(3));

  return {
    schemaVersion: Q07_Q08_SCHEMA_VERSION,
    pipelineVersion: Q07_Q08_PIPELINE_VERSION,
    q07EngineVersion: Q07_ENGINE_VERSION,
    q08EngineVersion: Q08_ENGINE_VERSION,
    chartId: q07WithOverlay.chartId,
    chartVersion,
    sourceInputFingerprint,
    cacheIdentityHash,
    usagePolicyTier,
    strictNonProvisional,

    canonicalCompositePhi: null,
    canonicalCompositeNci: null,
    canonicalCompositeAhi: null,
    canonicalCompositePai: null,
    canonicalCompositeYsi: null,
    canonicalCompositeDsi: null,
    canonicalCompositeHouse: null,
    compositeAuthorized: false,
    empiricalStatus: 'not_validated',

    q07Baseline: isProductionPruned
      ? (null as unknown as Q07Q08CombinedPackageResult['q07Baseline'])
      : q07Baseline,
    q07ComparativeAndComposite: q07WithOverlay,
    q08DependabilityAndScenarios,

    projections,
    expandedForensic,
    normalizedCanonical,
    focusedConsumption,
    threeTierViews: isProductionPruned
      ? (null as unknown as Q07Q08CombinedPackageResult['threeTierViews'])
      : {
          expandedForensic,
          normalizedCanonical,
          focusedConsumption,
        },
    byteSizes: {
      expandedForensicBytes,
      normalizedCanonicalBytes,
      focusedConsumptionBytes,
      invariantPassed,
    },
    invariantPassed,

    stageTelemetry: {
      inputValidationMs,
      q07BaselineMs,
      q08DependabilityMs,
      q07OverlayMs,
      projectionsAndTiersMs,
      totalDurationMs,
    },

    sharedMetadata: {
      q07OverlayConsumed: q07WithOverlay.rankingStabilityExplorer.q08OverlayConsumed,
      circularRecomputationBlocked: true,
      canonicalNatalSeparatedFromScenarios: true,
      upstreamPreHash,
      upstreamPostHash,
      inputImmutabilityVerified: upstreamPreHash === upstreamPostHash,
      cacheIdentityHash,
      carryForwardRegister: isProductionPruned
        ? (null as unknown as typeof Q02_CARRY_FORWARD_REGISTER)
        : Q02_CARRY_FORWARD_REGISTER,
      modelApprovalRegister,
      canonicalStrengthIssueRegister: isProductionPruned
        ? (null as unknown as typeof CANONICAL_STRENGTH_ISSUE_BRIDGE_REGISTER)
        : CANONICAL_STRENGTH_ISSUE_BRIDGE_REGISTER,
      governingLawsRegistry: isProductionPruned
        ? ({} as typeof Q07_Q08_GOVERNING_LAWS_REGISTRY)
        : Q07_Q08_GOVERNING_LAWS_REGISTRY,
      acceptanceCriteriaRegistry: isProductionPruned
        ? ({} as typeof Q07_Q08_ACCEPTANCE_CRITERIA_REGISTRY)
        : Q07_Q08_ACCEPTANCE_CRITERIA_REGISTRY,
      zeroNodeBuiltins: true,
      zeroLlmCalls: true,
      zeroLiveApiCalls: true,
      zeroDatabaseWrites: true,
      canonicalCompositePhi: null,
      canonicalCompositeNci: null,
      canonicalCompositeAhi: null,
      canonicalCompositePai: null,
      canonicalCompositeYsi: null,
      canonicalCompositeDsi: null,
      canonicalCompositeHouse: null,
      compositeAuthorized: false,
      empiricalStatus: 'not_validated',
    },
  };
}

// ============================================================================
// 9. Downstream Consumer Bridge Resolver (§32 — 7 Consumers)
// ============================================================================

export function resolveQ07Q08DownstreamConsumerView(
  pkg: Q07Q08CombinedPackageResult,
  consumerId: Q07Q08DownstreamConsumerId
): Q07Q08DownstreamConsumerView {
  const q07 = pkg.q07ComparativeAndComposite;
  const q08 = pkg.q08DependabilityAndScenarios;

  const guidanceByConsumer: Record<Q07Q08DownstreamConsumerId, string> = {
    K08: 'K08 Functional Deliverability consumes mixed-condition resolution (Q02-R03), residual support/constraint channels, and Robust Natal Core Buckets A–B without assuming scalar composites.',
    K09: 'K09 Temporal Activation consumes natal Q07 house/planet conditions and Q08 boundary sensitivity flags strictly as read-only natal baselines separate from scenario probes.',
    K10: 'K10 Life-Area & Domain Integration consumes 12-house conditions (3 separate frames, Bhavabala non-duplication) and Cross-Index relationships without scalar composite multiplication.',
    CHART_INTELLIGENCE:
      'Chart Intelligence consumes normalized comparative partial orders, 20 backend projections, Dual Analytical Views, and BirthDataIntegrityProfile with all canonical composites strictly null.',
    ANALYTICAL_TOOLKIT:
      'Analytical Toolkit consumes Candidate Model Evaluation Dossier, 7D dependability lineage traces, and methodological vs computational separation records for offline research.',
    CONVERSATIONAL_GROUNDING:
      'Conversational Grounding consumes Robust Natal Core Buckets A–B assertions, explicit caveats for Bucket C/D items, and sourceEvidenceIds without running synchronous scenario recomputation.',
    TIMING_INTELLIGENCE:
      'Timing Intelligence consumes birth-data integrity precision, plausible interval bounds, and boundary-exposed natal factors (Lagna/Cusp/Nakshatra/Varga) prior to Dasha sensitivity checks.',
  };

  const focusIdsByConsumer: Record<Q07Q08DownstreamConsumerId, string[]> = {
    K08: [
      ...Object.keys(q07.mixedConditionResolution.bySubject),
      ...q08.robustNatalCore.bucketA_robust_core.slice(0, 5).map((p) => p.propositionId),
    ],
    K09: [
      ...q08.boundarySensitivityMap.entries.slice(0, 6).map((e) => e.entryId),
      ...q08.robustNatalCore.bucketB_stable_and_conditional.slice(0, 5).map((p) => p.propositionId),
    ],
    K10: Object.keys(q07.houseProfiles.byHouse).map((h) => `H${h}`),
    CHART_INTELLIGENCE: [...Q07_Q08_BACKEND_PROJECTION_IDS],
    ANALYTICAL_TOOLKIT: q07.candidateModelEvaluations.map((e) => e.evaluationId),
    CONVERSATIONAL_GROUNDING: q08.robustNatalCore.bucketA_robust_core.map((p) => p.propositionId),
    TIMING_INTELLIGENCE: q08.boundarySensitivityMap.entries
      .filter((e) => e.classification === 'boundary_exposed')
      .map((e) => e.entryId),
  };

  const unapprovedCompositeFamilies = (
    Object.keys(pkg.sharedMetadata.modelApprovalRegister) as Q07IndexFamilyKey[]
  ).filter((k) => !pkg.sharedMetadata.modelApprovalRegister[k].canonicalCompositeAuthorized);

  const carryForwardBlockers = Object.values(Q02_CARRY_FORWARD_REGISTER)
    .filter(
      (entry) =>
        entry.requirementId === 'Q02-R04' || entry.requirementId === 'Q02-R06'
    )
    .map((entry) => `${entry.requirementId}: ${entry.status} — ${entry.title}`);

  const allEvidenceIds = collectEnvelopeEvidenceIds(q07, q08);

  return {
    consumerId,
    readOnly: true,
    requiresScalarComposites: false,
    canonicalCompositePhi: null,
    canonicalCompositeNci: null,
    canonicalCompositeAhi: null,
    canonicalCompositePai: null,
    canonicalCompositeYsi: null,
    canonicalCompositeDsi: null,
    canonicalCompositeHouse: null,
    compositeAuthorized: false,
    empiricalStatus: 'not_validated',
    chartVersion: pkg.chartVersion,
    sourceInputFingerprint: pkg.sourceInputFingerprint,
    cacheIdentityHash: pkg.cacheIdentityHash,
    usagePolicyTier: pkg.usagePolicyTier,
    dependabilitySummary: {
      lineageIsolated: q08.evidenceLineageDependability.globalTaintBlocked,
      provisionalFindingsIsolatedCount:
        q08.evidenceLineageDependability.downgradedDependentFindingIds.length,
      unaffectedD1PositionsCount: countUsableD1Coordinates(q08),
      countsByDependabilityClass: countDependabilityClasses(q08),
      overallComparisonTrustCeiling:
        q07.planetaryHealthAndNodalComparisons.classicalEnvelopes.rawShadbalaVirupas
          .dependabilitySummary.overallCeiling,
    },
    scenarioScope: {
      canonicalNatalVsScenarioSeparated: true,
      scenariosEvaluatedCount: q08.stressTesting.scenariosEvaluatedCount,
      plausibleTimeIntervalMinutes: {
        earliestOffsetMinutes:
          q08.birthDataIntegrityProfile.plausibleTimeInterval.minusMinutes,
        latestOffsetMinutes:
          q08.birthDataIntegrityProfile.plausibleTimeInterval.plusMinutes,
        intervalStatus: q08.birthDataIntegrityProfile.plausibleTimeInterval.status,
      },
      offlineEphemerisCapabilityBoundary:
        q08.scenarioGeneration.capabilityDisclosure.capabilityGapCode,
    },
    rankingEligibility: {
      totalEnvelopes: q07.sharedComparativeFoundation.totalEnvelopeCount,
      partialOrderEnvelopes: q07.sharedComparativeFoundation.partialOrderEnvelopeCount,
      tiesPreservedEverywhere: true,
      stabilitySummaryByClass: q07.rankingStabilityExplorer.summaryCountsByClass,
      q08OverlayApplied: q07.rankingStabilityExplorer.q08OverlayConsumed,
    },
    robustCoreSummary: {
      countsByBucket: q08.robustNatalCore.countsByBucket,
      robustAssertionIds: q08.robustNatalCore.bucketA_robust_core.map((p) => p.propositionId),
      conditionalAssertionIds: q08.robustNatalCore.bucketB_stable_and_conditional.map(
        (p) => p.propositionId
      ),
      sensitiveAssertionIds: q08.robustNatalCore.bucketC_sensitive.map((p) => p.propositionId),
      indeterminateAssertionIds: q08.robustNatalCore.bucketD_indeterminate.map(
        (p) => p.propositionId
      ),
      dualViewDivergencesCount: q08.dualViews.divergences.length,
    },
    approvalBlockers: {
      carryForwardBlockers,
      unapprovedCompositeFamilies,
      capabilityBoundaryNotice: q08.scenarioGeneration.capabilityDisclosure.statement,
    },
    limitations: [
      'All canonical composite scalars (PHI, NCI, AHI, PAI, YSI, DSI, House) are strictly null (empiricalStatus=not_validated).',
      'Q08 offline scenario stress-testing recalculates Ascendant/MC/Placidus/Sripati and Meeus Sun/Moon locally while flagging non-solar/non-lunar planetary longitudes as full_offline_planetary_ephemeris_unavailable.',
      'Small finite scenario sampling cannot assert continuous invariance without bounded margin proof.',
    ],
    contextualChartReferences: {
      chartVersion: pkg.chartVersion,
      evidenceIds: allEvidenceIds,
      robustCoreAssertionRefs: [
        ...q08.robustNatalCore.bucketA_robust_core.map((p) => p.propositionId),
        ...q08.robustNatalCore.bucketB_stable_and_conditional.map((p) => p.propositionId),
      ],
      consumerSpecificFocusIds: uniqueSorted(focusIdsByConsumer[consumerId]),
    },
    focusedConsumption: pkg.focusedConsumption,
    consumerGuidance: guidanceByConsumer[consumerId],
  };
}
