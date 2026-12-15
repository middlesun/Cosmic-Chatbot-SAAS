/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — Unified 8-Stage K01–K07 Pipeline
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 * Zero LLM calls, zero live API calls, zero DB writes, zero upstream mutation.
 *
 * Strictly Non-Circular 8-Stage Execution Order:
 *   Stage 1: Canonical Evidence Repository (`K01` — `buildAnalyticalEvidenceRepository`)
 *   Stage 2: Planetary State Intelligence (`K02` — `evaluateK02FromRepository`)
 *   Stage 3: Contextual Authority Pass 1 (`K03` — no relational context)
 *   Stage 4: Relational Intelligence (`K04` — NIG + Tarjan Dispositor/DCI + P08 Footprint)
 *   Stage 5: Contextual Authority Pass 2 (`K03` — bounded dispositor enrichment)
 *   Stage 6: Interaction Intelligence (`K05` — I01–I14, PML, configurations, Tarjan cycles)
 *   Stage 7: Structural Intelligence (`K06` — 5 projections, S01–S16, 12-part NSS)
 *   Stage 8: Conflict Intelligence (`K07` — CF01–CF14, 10-axis alignment, CR01–CR09, RM01–RM08, Matrix, RER, CDG, 10 NCS, 7 Sensitivity/Stability, 4 Status Axes)
 *
 * Three Representation Tiers:
 *   1. `expanded_diagnostic`  — Full forensic payload across K01–K07
 *   2. `normalized_canonical` — Single-copy ID/reference-linked canonical records (Pass1->Pass2 diff, no redundant maps/mirrors)
 *   3. `focused_consumption`  — Compact ID-backed operational summary across K01–K07
 */

import type { LayerCAnalyticalInput } from '../v2Engine/layerCContract';
import type {
  CompiledV2FoundationalChartResult,
  LayerBMasterChartRecord,
} from '../v2Engine/types';
import {
  buildAnalyticalKernelK03K04Bundle,
  buildFocusedK03K04ConsumptionView,
  K01_TO_K04_STAGE_ORDER,
  K03_K04_PIPELINE_VERSION,
  type AnalyticalKernelK03K04Bundle,
  type AnalyticalKernelK03K04Manifest,
  type BuildK03K04BundleOptions,
  type FocusedK03K04ConsumptionView,
  type K04RelationalIntelligenceResult,
  type UnifiedK03K04EnrichmentProjection,
} from './k03k04Pipeline';
import { evaluateK05InteractionIntelligence } from './k05Engine';
import { evaluateK06StructuralIntelligence } from './k06Engine';
import { evaluateK07ConflictIntelligence } from './k07ReconciliationEngine';
import { isKernelInvariantChecksEnabled } from './lineage';
import type { AnalyticalKernelK03AuthorityResult, K03RelationalContextInput } from './k03Types';
import type {
  AnalyticalKernelK05InteractionResult,
  EvaluateK05InteractionOptions,
  K05FocusedConsumptionView,
} from './k05Types';
import type {
  AnalyticalKernelK06StructuralResult,
  EvaluateK06StructuralOptions,
  K06FocusedConsumptionView,
} from './k06Types';
import type {
  AnalyticalKernelK07ConflictResult,
  EvaluateK07ReconciliationOptions,
  K07FocusedConsumptionView,
} from './k07Types';
import type {
  AnalyticalEvidenceRepository,
  AnalyticalKernelK02StateResult,
} from './types';

export const K05_K07_PIPELINE_VERSION = 'k05_k07.pipeline.1.0' as const;

export const K01_TO_K07_STAGE_ORDER = Object.freeze([
  ...K01_TO_K04_STAGE_ORDER,
  'stage6_k05_interaction_intelligence',
  'stage7_k06_structural_intelligence',
  'stage8_k07_conflict_intelligence',
] as const);

export type K01ToK07StageId = (typeof K01_TO_K07_STAGE_ORDER)[number];

export interface K01ToK07StageTelemetry {
  stageNumber: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  stageId: K01ToK07StageId;
  durationMs: number;
  summaryCounts: Record<string, number | string | boolean | null>;
}

export interface BuildK05ToK07BundleOptions extends BuildK03K04BundleOptions {
  k05Options?: EvaluateK05InteractionOptions;
  k06Options?: EvaluateK06StructuralOptions;
  k07Options?: EvaluateK07ReconciliationOptions;
}

export interface AnalyticalKernelK01ToK07Manifest {
  pipelineVersion: typeof K05_K07_PIPELINE_VERSION;
  k01ToK04PipelineVersion: typeof K03_K04_PIPELINE_VERSION;
  generatedAtUtc: string;
  sourceInputFingerprint: string;
  representationTier: 'expanded_diagnostic';
  stageOrder: readonly K01ToK07StageId[];
  totalDurationMs: number;
  stages: K01ToK07StageTelemetry[];
  summaryCounts: {
    natalEvidenceCount: number;
    temporalEvidenceCount: number;
    k02RuleEvaluationsCount: number;
    k03Pass1CearCount: number;
    k03Pass2CearCount: number;
    nigNodeCount: number;
    nigEdgeCount: number;
    d1Dci: number | null;
    k05PmlEntriesCount: number;
    k05I01TrueCount: number;
    k05I01FalseCount: number;
    k05I01IndeterminateCount: number;
    k05ConfigurationsEvaluated: number;
    k05CyclicSafeguardsApplied: number;
    k05UnresolvedRequirementsCount: number;
    k06StructuralFindingsCount: number;
    k06CollectiveCoresCount: number;
    k06CriticalDependenciesCount: number;
    k06BottlenecksCount: number;
    k06ActiveEmergentPatternsCount: number;
    k06HimNonZeroEdgesCount: number;
    k07TotalCirs: number;
    k07TotalRers: number;
    k07FamiliesRepresented: number;
    k07RelationshipClassesRepresented: number;
    k07MechanismsRepresented: number;
    k07UnreconcilableComputationalCount: number;
    k07DependencyLinksCount: number;
    k07ClustersCount: number;
    k07IssueRegisterCirsCount: number;
    k07ActiveNcsFingerprintsCount: number;
  };
  compatibilityGuarantees: {
    k01BackwardCompatible: true;
    k02BackwardCompatible: true;
    k01ToK04BackwardCompatible: true;
    mutatedUpstreamLayers: false;
    nonCircularStageOrder: true;
    zeroNodeBuiltins: true;
    zeroLlmCalls: true;
    zeroLiveApiCalls: true;
    zeroDatabaseWrites: true;
    empiricalStatus: 'not_validated';
  };
  deferredCapabilities: readonly string[];
}

export interface AnalyticalKernelK01ToK07Bundle {
  pipelineVersion: typeof K05_K07_PIPELINE_VERSION;
  representationTier: 'expanded_diagnostic';
  generatedAtUtc: string;
  sourceInputFingerprint: string;
  k01Repository: AnalyticalEvidenceRepository;
  k02State: AnalyticalKernelK02StateResult;
  k03Pass1Authority: AnalyticalKernelK03AuthorityResult;
  k04Relational: K04RelationalIntelligenceResult;
  k03RelationalContextBridge: K03RelationalContextInput;
  k03Authority: AnalyticalKernelK03AuthorityResult;
  enrichmentProjection: UnifiedK03K04EnrichmentProjection;
  k04BundleManifest: AnalyticalKernelK03K04Manifest;
  k05Interaction: AnalyticalKernelK05InteractionResult;
  k06Structural: AnalyticalKernelK06StructuralResult;
  k07Conflict: AnalyticalKernelK07ConflictResult;
  manifest: AnalyticalKernelK01ToK07Manifest;
}

export interface NormalizedK01ToK07CanonicalBundle {
  schemaVersion: typeof K05_K07_PIPELINE_VERSION;
  representationTier: 'normalized_canonical';
  generatedAtUtc: string;
  sourceInputFingerprint: string;
  k01Canonical: {
    schemaVersion: AnalyticalEvidenceRepository['schemaVersion'];
    sourceChart: AnalyticalEvidenceRepository['sourceChart'];
    natalEvidence: AnalyticalEvidenceRepository['natalEvidence'];
    temporalEvidence: AnalyticalEvidenceRepository['temporalEvidence'];
    rejectedOrBlockedFrames: AnalyticalEvidenceRepository['rejectedOrBlockedFrames'];
    overlapRelations: AnalyticalEvidenceRepository['lineageGraph']['overlapRelations'];
  };
  k02Canonical: {
    engineVersion: AnalyticalKernelK02StateResult['engineVersion'];
    subjectTrustSummary: Record<
      string,
      { overallTrust: string; confidenceCeiling: string; modifiers: number; conflicts: number }
    >;
    ruleExecutions: AnalyticalKernelK02StateResult['ruleExecutionSummary']['records'];
    impactContracts: AnalyticalKernelK02StateResult['impactContracts'];
  };
  k03Canonical: {
    pass1ToPass2DeltaRecordIds: string[];
    cearCompactRecords: Array<{
      authorityRecordId: string;
      evidenceId: string;
      objectiveId: string;
      subjectId: string;
      authorityClassification: string;
      trustCeiling: string;
    }>;
    functionalOrientationSummary: Record<
      string,
      { role: string; lagnaSign: string | null; conditionalMaraka: boolean | null; ruledHouses: number[] }
    >;
  };
  k04Canonical: {
    nigNodesCount: number;
    nigEdgesCount: number;
    nigNodeIds: string[];
    nigEdgeTriples: Array<{ id: string; source: string; target: string; type: string }>;
    dispositorD1Summary: {
      dci: number | null;
      isComplete: boolean;
      terminalBasinsCount: number;
      singleFinalDispositorEntityId: string | null;
    } | null;
    p08SubjectSemanticCounts: Record<
      string,
      AnalyticalKernelK03K04Bundle['k04Relational']['p08InfluenceFootprint']['subjectFootprints'][keyof AnalyticalKernelK03K04Bundle['k04Relational']['p08InfluenceFootprint']['subjectFootprints']]['semanticCountBreakdown']
    >;
  };
  k05Canonical: {
    targetProfiles: AnalyticalKernelK05InteractionResult['targetProfiles']['list'];
    pmlEntries: AnalyticalKernelK05InteractionResult['pml']['entries'];
    qualificationEvaluations: AnalyticalKernelK05InteractionResult['qualificationRecords']['evaluations'];
    neechaBhangaAudit: AnalyticalKernelK05InteractionResult['neechaBhangaAudit'];
    configurationIntegrityRecords: AnalyticalKernelK05InteractionResult['configurationIntegrityRecords'];
    cyclicDispositorSafeguards: AnalyticalKernelK05InteractionResult['dependencyTransmissionRecords']['cyclicDispositorSafeguards'];
    unresolvedRequirements: AnalyticalKernelK05InteractionResult['unresolvedRequirements'];
  };
  k06Canonical: {
    findings: AnalyticalKernelK06StructuralResult['findings'];
    collectivePlanetaryCores: AnalyticalKernelK06StructuralResult['natalStructuralSignature']['dependencyArchitecture']['collectivePlanetaryCores'];
    criticalDependencies: AnalyticalKernelK06StructuralResult['natalStructuralSignature']['criticalityProfile'];
    bottlenecks: AnalyticalKernelK06StructuralResult['natalStructuralSignature']['vulnerabilityProfile']['bottlenecks'];
    emergentPatterns: AnalyticalKernelK06StructuralResult['natalStructuralSignature']['robustnessProfile']['emergentPatterns'];
    sensitivityScenarios: AnalyticalKernelK06StructuralResult['natalStructuralSignature']['robustnessProfile']['sensitivity']['scenarios'];
  };
  k07Canonical: {
    cirRecords: AnalyticalKernelK07ConflictResult['cirRecords'];
    reconciliationExecutionRecords: AnalyticalKernelK07ConflictResult['reconciliationExecutionRecords'];
    conflictResolutionMatrix: AnalyticalKernelK07ConflictResult['conflictResolutionMatrix'];
    conflictDependencyGraph: AnalyticalKernelK07ConflictResult['conflictDependencyGraph'];
    natalConflictSignature: AnalyticalKernelK07ConflictResult['natalConflictSignature'];
    conflictStabilityMatrix: AnalyticalKernelK07ConflictResult['conflictStabilityMatrix'];
    fourAxisStatusDistribution: AnalyticalKernelK07ConflictResult['fourAxisStatusDistribution'];
  };
  manifestSummary: {
    pipelineVersion: typeof K05_K07_PIPELINE_VERSION;
    stageOrder: readonly K01ToK07StageId[];
    summaryCounts: AnalyticalKernelK01ToK07Manifest['summaryCounts'];
    compatibilityGuarantees: AnalyticalKernelK01ToK07Manifest['compatibilityGuarantees'];
    deferredCapabilities: readonly string[];
  };
}

export interface FocusedK01ToK07ConsumptionView {
  schemaVersion: typeof K05_K07_PIPELINE_VERSION;
  representationTier: 'focused_consumption';
  generatedAtUtc: string;
  sourceInputFingerprint: string;
  manifestSummary: {
    pipelineVersion: typeof K05_K07_PIPELINE_VERSION;
    stageOrder: readonly K01ToK07StageId[];
    summaryCounts: AnalyticalKernelK01ToK07Manifest['summaryCounts'];
    compatibilityGuarantees: AnalyticalKernelK01ToK07Manifest['compatibilityGuarantees'];
    deferredCapabilities: readonly string[];
  };
  k03K04Focused: FocusedK03K04ConsumptionView;
  k05Focused: K05FocusedConsumptionView;
  k06Focused: K06FocusedConsumptionView;
  k07Focused: K07FocusedConsumptionView;
  empiricalStatus: 'not_validated';
}

export interface K01ToK07RepresentationEfficiencyProfile {
  measuredAtUtc: string;
  normalizedVolatileFields: boolean;
  expandedBytes: number;
  normalizedBytes: number;
  focusedBytes: number;
  normalizedToExpandedPercent: number;
  focusedToExpandedPercent: number;
  focusedToNormalizedPercent: number;
  orderedSizeInvariantHolds: boolean;
  sectionBytes: {
    k01RepositoryBytes: number;
    k02StateBytes: number;
    k03Pass1AndPass2Bytes: number;
    k04RelationalBytes: number;
    k05InteractionBytes: number;
    k06StructuralBytes: number;
    k07ConflictBytes: number;
    manifestBytes: number;
  };
}

const UTF8_ENCODER = new TextEncoder();

function measureBytes(value: unknown, normalizeVolatile = false): number {
  const json = normalizeVolatile
    ? JSON.stringify(value, (key, val) => {
        if (key === 'generatedAtUtc' || key === 'preparedAtUtc' || key === 'measuredAtUtc') {
          return 'FIXED_TS';
        }
        if (key === 'durationMs' || key === 'totalDurationMs') return 0;
        return val;
      })
    : JSON.stringify(value);
  return UTF8_ENCODER.encode(json).length;
}

/**
 * Evaluates Stages 6–8 (`K05` -> `K06` -> `K07`) directly on top of a precomputed K01–K04 bundle
 * without mutating any K01–K06 upstream artifact.
 */
export function evaluateK05ToK07FromK04Bundle(
  k04Bundle: AnalyticalKernelK03K04Bundle,
  options: BuildK05ToK07BundleOptions = {}
): AnalyticalKernelK01ToK07Bundle {
  // Stage 6: K05 Interaction Intelligence
  const s6Start = Date.now();
  const k05Interaction = evaluateK05InteractionIntelligence(
    k04Bundle.k01Repository,
    k04Bundle.k02State,
    k04Bundle.k03Authority,
    k04Bundle.k04Relational,
    options.k05Options
  );
  const s6Dur = Math.max(0, Date.now() - s6Start);

  // Stage 7: K06 Structural Intelligence
  const s7Start = Date.now();
  const k06Structural = evaluateK06StructuralIntelligence(
    k04Bundle.k01Repository,
    k04Bundle.k02State,
    k04Bundle.k03Authority,
    k04Bundle.k04Relational,
    k05Interaction,
    options.k06Options
  );
  const s7Dur = Math.max(0, Date.now() - s7Start);

  // Stage 8: K07 Conflict Intelligence (Phase 6 detection/alignment/classification + Phase 7 reconciliation/matrix/NCS/stability)
  const s8Start = Date.now();
  const k07Conflict = evaluateK07ConflictIntelligence(
    k04Bundle.k01Repository,
    k04Bundle.k02State,
    k04Bundle.k03Authority,
    k04Bundle.k04Relational,
    k05Interaction,
    k06Structural,
    options.k07Options
  );
  const s8Dur = Math.max(0, Date.now() - s8Start);

  const stage6Telemetry: K01ToK07StageTelemetry = {
    stageNumber: 6,
    stageId: 'stage6_k05_interaction_intelligence',
    durationMs: s6Dur,
    summaryCounts: {
      pmlEntries: k05Interaction.pml.entries.length,
      i01True: k05Interaction.qualificationRecords.countsByResult.true,
      i01False: k05Interaction.qualificationRecords.countsByResult.false,
      i01Indeterminate: k05Interaction.qualificationRecords.countsByResult.indeterminate,
      configurationsEvaluated: k05Interaction.configurationIntegrityRecords.length,
      cyclicSafeguardsApplied:
        k05Interaction.dependencyTransmissionRecords.cyclicDispositorSafeguards.length,
      unresolvedRequirements: k05Interaction.unresolvedRequirements.length,
    },
  };

  const stage7Telemetry: K01ToK07StageTelemetry = {
    stageNumber: 7,
    stageId: 'stage7_k06_structural_intelligence',
    durationMs: s7Dur,
    summaryCounts: {
      findings: k06Structural.countsSummary.totalFindings,
      projections: k06Structural.countsSummary.totalProjections,
      collectiveCores: k06Structural.countsSummary.collectiveCores,
      criticalDependencies: k06Structural.countsSummary.criticalDependencies,
      bottlenecks: k06Structural.countsSummary.bottlenecks,
      activeEmergentPatterns: k06Structural.countsSummary.activeEmergentPatterns,
      himNonZeroEdges:
        k06Structural.natalStructuralSignature.houseArchitecture.houseInterconnectionMatrix
          .nonZeroEdgeCount,
    },
  };

  const stage8Telemetry: K01ToK07StageTelemetry = {
    stageNumber: 8,
    stageId: 'stage8_k07_conflict_intelligence',
    durationMs: s8Dur,
    summaryCounts: {
      totalCirs: k07Conflict.countsSummary.totalCirs,
      totalRers: k07Conflict.countsSummary.totalRers,
      familiesRepresented: k07Conflict.countsSummary.familiesRepresented,
      relationshipClassesRepresented: k07Conflict.countsSummary.relationshipClassesRepresented,
      mechanismsRepresented: k07Conflict.countsSummary.mechanismsRepresented,
      unreconcilableComputationalCount:
        k07Conflict.countsSummary.unreconcilableComputationalCount,
      dependencyLinksCount: k07Conflict.countsSummary.dependencyLinksCount,
      clustersCount: k07Conflict.countsSummary.clustersCount,
      issueRegisterCirsCount: k07Conflict.countsSummary.issueRegisterCirsCount,
      activeNcsFingerprints: k07Conflict.natalConflictSignature.activeFingerprintIds.length,
    },
  };

  const stages: K01ToK07StageTelemetry[] = [
    ...k04Bundle.manifest.stages.map((st) => ({
      stageNumber: st.stageNumber,
      stageId: st.stageId,
      durationMs: st.durationMs,
      summaryCounts: { ...st.summaryCounts },
    })),
    stage6Telemetry,
    stage7Telemetry,
    stage8Telemetry,
  ];

  const totalDurationMs = k04Bundle.manifest.totalDurationMs + s6Dur + s7Dur + s8Dur;
  const generatedAtUtc = new Date().toISOString();

  const manifest: AnalyticalKernelK01ToK07Manifest = {
    pipelineVersion: K05_K07_PIPELINE_VERSION,
    k01ToK04PipelineVersion: k04Bundle.pipelineVersion,
    generatedAtUtc,
    sourceInputFingerprint: k04Bundle.sourceInputFingerprint,
    representationTier: 'expanded_diagnostic',
    stageOrder: K01_TO_K07_STAGE_ORDER,
    totalDurationMs,
    stages,
    summaryCounts: {
      natalEvidenceCount: k04Bundle.k01Repository.natalEvidence.length,
      temporalEvidenceCount: k04Bundle.k01Repository.temporalEvidence.length,
      k02RuleEvaluationsCount: k04Bundle.k02State.ruleExecutionSummary.totalEvaluations,
      k03Pass1CearCount: k04Bundle.k03Pass1Authority.cearRecords.length,
      k03Pass2CearCount: k04Bundle.k03Authority.cearRecords.length,
      nigNodeCount: k04Bundle.k04Relational.nig.verificationStats.totalNodes,
      nigEdgeCount: k04Bundle.k04Relational.nig.verificationStats.totalEdges,
      d1Dci: k04Bundle.k04Relational.dispositorAnalysis.primaryD1Frame?.dci.dci ?? null,
      k05PmlEntriesCount: k05Interaction.pml.entries.length,
      k05I01TrueCount: k05Interaction.qualificationRecords.countsByResult.true,
      k05I01FalseCount: k05Interaction.qualificationRecords.countsByResult.false,
      k05I01IndeterminateCount: k05Interaction.qualificationRecords.countsByResult.indeterminate,
      k05ConfigurationsEvaluated: k05Interaction.configurationIntegrityRecords.length,
      k05CyclicSafeguardsApplied:
        k05Interaction.dependencyTransmissionRecords.cyclicDispositorSafeguards.length,
      k05UnresolvedRequirementsCount: k05Interaction.unresolvedRequirements.length,
      k06StructuralFindingsCount: k06Structural.countsSummary.totalFindings,
      k06CollectiveCoresCount: k06Structural.countsSummary.collectiveCores,
      k06CriticalDependenciesCount: k06Structural.countsSummary.criticalDependencies,
      k06BottlenecksCount: k06Structural.countsSummary.bottlenecks,
      k06ActiveEmergentPatternsCount: k06Structural.countsSummary.activeEmergentPatterns,
      k06HimNonZeroEdgesCount:
        k06Structural.natalStructuralSignature.houseArchitecture.houseInterconnectionMatrix
          .nonZeroEdgeCount,
      k07TotalCirs: k07Conflict.countsSummary.totalCirs,
      k07TotalRers: k07Conflict.countsSummary.totalRers,
      k07FamiliesRepresented: k07Conflict.countsSummary.familiesRepresented,
      k07RelationshipClassesRepresented: k07Conflict.countsSummary.relationshipClassesRepresented,
      k07MechanismsRepresented: k07Conflict.countsSummary.mechanismsRepresented,
      k07UnreconcilableComputationalCount:
        k07Conflict.countsSummary.unreconcilableComputationalCount,
      k07DependencyLinksCount: k07Conflict.countsSummary.dependencyLinksCount,
      k07ClustersCount: k07Conflict.countsSummary.clustersCount,
      k07IssueRegisterCirsCount: k07Conflict.countsSummary.issueRegisterCirsCount,
      k07ActiveNcsFingerprintsCount:
        k07Conflict.natalConflictSignature.activeFingerprintIds.length,
    },
    compatibilityGuarantees: {
      k01BackwardCompatible: true,
      k02BackwardCompatible: true,
      k01ToK04BackwardCompatible: true,
      mutatedUpstreamLayers: false,
      nonCircularStageOrder: true,
      zeroNodeBuiltins: true,
      zeroLlmCalls: true,
      zeroLiveApiCalls: true,
      zeroDatabaseWrites: true,
      empiricalStatus: 'not_validated',
    },
    deferredCapabilities: [
      'CanonicalStrengthEngine External JHora/PyJHora Empirical Validation (internal S01-S09 active; empirical_status=not_validated)',
      'K08 — Deliverability Intelligence (Package 06)',
      'K09 — Temporal Intelligence (Package 06)',
      'K10 — Adjudication Intelligence (Package 06)',
      'R05 — Deliverability Rules Registry (Package 06)',
      'R06 — Temporal Rules Registry (Package 06)',
      'PHI / AHI / BHSI / BVI / YSI / DSI / CSI Quantitative Composite Indices (Package 06)',
    ],
  };

  const isProductionPruned =
    Boolean(options.productionLean) &&
    !options.laboratoryActive &&
    !isKernelInvariantChecksEnabled();
  const k03Pass1Authority = isProductionPruned
    ? ({
        ...k04Bundle.k03Pass1Authority,
        cearRecords: [],
        exclusionAndLimitationRecords: [],
        ruleExecutionTraces: [],
        r04RegistrySnapshot: { totalRules: 0, rules: [] },
      } as unknown as typeof k04Bundle.k03Pass1Authority)
    : k04Bundle.k03Pass1Authority;

  return {
    pipelineVersion: K05_K07_PIPELINE_VERSION,
    representationTier: 'expanded_diagnostic',
    generatedAtUtc,
    sourceInputFingerprint: k04Bundle.sourceInputFingerprint,
    k01Repository: k04Bundle.k01Repository,
    k02State: k04Bundle.k02State,
    k03Pass1Authority,
    k04Relational: k04Bundle.k04Relational,
    k03RelationalContextBridge: k04Bundle.k03RelationalContextBridge,
    k03Authority: k04Bundle.k03Authority,
    enrichmentProjection: k04Bundle.enrichmentProjection,
    k04BundleManifest: k04Bundle.manifest,
    k05Interaction,
    k06Structural,
    k07Conflict,
    manifest,
  };
}

/**
 * Primary non-circular 8-stage K01 -> K02 -> K03(Pass1) -> K04 -> K03(Pass2) -> K05 -> K06 -> K07 orchestrator.
 */
export function buildAnalyticalKernelK01ToK07Bundle(
  source: CompiledV2FoundationalChartResult | LayerBMasterChartRecord | LayerCAnalyticalInput,
  options: BuildK05ToK07BundleOptions = {}
): AnalyticalKernelK01ToK07Bundle {
  const k04Bundle = buildAnalyticalKernelK03K04Bundle(source, options);
  return evaluateK05ToK07FromK04Bundle(k04Bundle, options);
}

/**
 * Builds the `normalized_canonical` representation tier from the full `expanded_diagnostic` K01–K07 bundle.
 * Eliminates duplicate Pass-1 CEAR clone, pre-indexed lookup maps (`nodesById`, `edgesById`, `cirsBy*`),
 * K02 backward-compatibility mirrors, and redundant focused/enrichment clones.
 */
export function buildNormalizedK01ToK07CanonicalBundle(
  bundle: AnalyticalKernelK01ToK07Bundle
): NormalizedK01ToK07CanonicalBundle {
  const pass1ById = new Map(
    bundle.k03Pass1Authority.cearRecords.map((c) => [c.authorityRecordId, c.authorityClassification])
  );
  const pass1ToPass2DeltaRecordIds = bundle.k03Authority.cearRecords
    .filter((c) => pass1ById.get(c.authorityRecordId) !== c.authorityClassification)
    .map((c) => c.authorityRecordId);

  const subjectTrustSummary: NormalizedK01ToK07CanonicalBundle['k02Canonical']['subjectTrustSummary'] =
    {};
  for (const [subj, st] of Object.entries(bundle.k02State.subjectStates)) {
    subjectTrustSummary[subj] = {
      overallTrust: st.overlays.reliability.overallTrust,
      confidenceCeiling: st.overlays.reliability.confidenceCeiling,
      modifiers: st.overlays.modification.modifiers.length,
      conflicts: st.overlays.conflict.conflicts.length,
    };
  }

  const functionalOrientationSummary: NormalizedK01ToK07CanonicalBundle['k03Canonical']['functionalOrientationSummary'] =
    {};
  for (const [subj, prof] of Object.entries(bundle.k03Authority.functionalOrientationProfiles)) {
    functionalOrientationSummary[subj] = {
      role: prof.role,
      lagnaSign: prof.lagnaSign,
      conditionalMaraka: prof.conditionalMaraka,
      ruledHouses: [...prof.directHouseLordships.ruledHouses],
    };
  }

  const p08SubjectSemanticCounts = {} as NormalizedK01ToK07CanonicalBundle['k04Canonical']['p08SubjectSemanticCounts'];
  for (const [subj, fp] of Object.entries(
    bundle.k04Relational.p08InfluenceFootprint.subjectFootprints
  )) {
    p08SubjectSemanticCounts[subj] = fp.semanticCountBreakdown;
  }

  const d1 = bundle.k04Relational.dispositorAnalysis.primaryD1Frame;

  return {
    schemaVersion: K05_K07_PIPELINE_VERSION,
    representationTier: 'normalized_canonical',
    generatedAtUtc: bundle.generatedAtUtc,
    sourceInputFingerprint: bundle.sourceInputFingerprint,
    k01Canonical: {
      schemaVersion: bundle.k01Repository.schemaVersion,
      sourceChart: bundle.k01Repository.sourceChart,
      natalEvidence: bundle.k01Repository.natalEvidence,
      temporalEvidence: bundle.k01Repository.temporalEvidence,
      rejectedOrBlockedFrames: bundle.k01Repository.rejectedOrBlockedFrames,
      overlapRelations: bundle.k01Repository.lineageGraph.overlapRelations,
    },
    k02Canonical: {
      engineVersion: bundle.k02State.engineVersion,
      subjectTrustSummary,
      ruleExecutions: bundle.k02State.ruleExecutionSummary.records,
      impactContracts: bundle.k02State.impactContracts,
    },
    k03Canonical: {
      pass1ToPass2DeltaRecordIds,
      cearCompactRecords: bundle.k03Authority.cearRecords.map((c) => ({
        authorityRecordId: c.authorityRecordId,
        evidenceId: c.evidenceId,
        objectiveId: c.objectiveId,
        subjectId: c.subject.id,
        authorityClassification: c.authorityClassification,
        trustCeiling: c.verificationStatus.propagatedTrust,
      })),
      functionalOrientationSummary,
    },
    k04Canonical: {
      nigNodesCount: bundle.k04Relational.nig.nodes.length,
      nigEdgesCount: bundle.k04Relational.nig.edges.length,
      nigNodeIds: bundle.k04Relational.nig.nodes.map((n) => n.entityId),
      nigEdgeTriples: bundle.k04Relational.nig.edges.map((e) => ({
        id: e.relationshipId,
        source: e.sourceEntityId,
        target: e.targetEntityId,
        type: e.relationshipType,
      })),
      dispositorD1Summary: d1
        ? {
            dci: d1.dci.dci,
            isComplete: d1.dci.isComplete,
            terminalBasinsCount: d1.terminalBasins.length,
            singleFinalDispositorEntityId: d1.singleFinalDispositorEntityId,
          }
        : null,
      p08SubjectSemanticCounts,
    },
    k05Canonical: {
      targetProfiles: bundle.k05Interaction.targetProfiles.list,
      pmlEntries: bundle.k05Interaction.pml.entries,
      qualificationEvaluations: bundle.k05Interaction.qualificationRecords.evaluations,
      neechaBhangaAudit: bundle.k05Interaction.neechaBhangaAudit,
      configurationIntegrityRecords: bundle.k05Interaction.configurationIntegrityRecords,
      cyclicDispositorSafeguards:
        bundle.k05Interaction.dependencyTransmissionRecords.cyclicDispositorSafeguards,
      unresolvedRequirements: bundle.k05Interaction.unresolvedRequirements,
    },
    k06Canonical: {
      findings: bundle.k06Structural.findings,
      collectivePlanetaryCores:
        bundle.k06Structural.natalStructuralSignature.dependencyArchitecture
          .collectivePlanetaryCores,
      criticalDependencies:
        bundle.k06Structural.natalStructuralSignature.criticalityProfile,
      bottlenecks:
        bundle.k06Structural.natalStructuralSignature.vulnerabilityProfile.bottlenecks,
      emergentPatterns:
        bundle.k06Structural.natalStructuralSignature.robustnessProfile.emergentPatterns,
      sensitivityScenarios:
        bundle.k06Structural.natalStructuralSignature.robustnessProfile.sensitivity.scenarios,
    },
    k07Canonical: {
      cirRecords: bundle.k07Conflict.cirRecords,
      reconciliationExecutionRecords: bundle.k07Conflict.reconciliationExecutionRecords,
      conflictResolutionMatrix: bundle.k07Conflict.conflictResolutionMatrix,
      conflictDependencyGraph: bundle.k07Conflict.conflictDependencyGraph,
      natalConflictSignature: bundle.k07Conflict.natalConflictSignature,
      conflictStabilityMatrix: bundle.k07Conflict.conflictStabilityMatrix,
      fourAxisStatusDistribution: bundle.k07Conflict.fourAxisStatusDistribution,
    },
    manifestSummary: {
      pipelineVersion: bundle.manifest.pipelineVersion,
      stageOrder: bundle.manifest.stageOrder,
      summaryCounts: bundle.manifest.summaryCounts,
      compatibilityGuarantees: bundle.manifest.compatibilityGuarantees,
      deferredCapabilities: bundle.manifest.deferredCapabilities,
    },
  };
}

/**
 * Builds the lightweight `focused_consumption` projection across the entire K01–K07 pipeline.
 */
export function buildFocusedK01ToK07ConsumptionView(
  bundle: AnalyticalKernelK01ToK07Bundle
): FocusedK01ToK07ConsumptionView {
  const k04CompatibleBundle: AnalyticalKernelK03K04Bundle = {
    pipelineVersion: K03_K04_PIPELINE_VERSION,
    generatedAtUtc: bundle.generatedAtUtc,
    sourceInputFingerprint: bundle.sourceInputFingerprint,
    k01Repository: bundle.k01Repository,
    k02State: bundle.k02State,
    k03Pass1Authority: bundle.k03Pass1Authority,
    k04Relational: bundle.k04Relational,
    k03RelationalContextBridge: bundle.k03RelationalContextBridge,
    k03Authority: bundle.k03Authority,
    enrichmentProjection: bundle.enrichmentProjection,
    manifest: bundle.k04BundleManifest,
  };

  return {
    schemaVersion: K05_K07_PIPELINE_VERSION,
    representationTier: 'focused_consumption',
    generatedAtUtc: bundle.generatedAtUtc,
    sourceInputFingerprint: bundle.sourceInputFingerprint,
    manifestSummary: {
      pipelineVersion: bundle.manifest.pipelineVersion,
      stageOrder: bundle.manifest.stageOrder,
      summaryCounts: bundle.manifest.summaryCounts,
      compatibilityGuarantees: bundle.manifest.compatibilityGuarantees,
      deferredCapabilities: bundle.manifest.deferredCapabilities,
    },
    k03K04Focused: buildFocusedK03K04ConsumptionView(k04CompatibleBundle),
    k05Focused: bundle.k05Interaction.focusedConsumption,
    k06Focused: bundle.k06Structural.focusedConsumption,
    k07Focused: bundle.k07Conflict.focusedConsumption,
    empiricalStatus: 'not_validated',
  };
}

/**
 * Audits UTF-8 byte efficiency across all three representation tiers:
 * `focusedBytes < normalizedBytes < expandedBytes`.
 */
export function analyzeK01ToK07RepresentationEfficiency(
  bundle: AnalyticalKernelK01ToK07Bundle,
  options: { normalizeVolatileFields?: boolean } = {}
): K01ToK07RepresentationEfficiencyProfile {
  const norm = Boolean(options.normalizeVolatileFields);
  const expandedBytes = measureBytes(bundle, norm);
  const normalizedBytes = measureBytes(buildNormalizedK01ToK07CanonicalBundle(bundle), norm);
  const focusedBytes = measureBytes(buildFocusedK01ToK07ConsumptionView(bundle), norm);

  return {
    measuredAtUtc: norm ? 'FIXED_TS' : new Date().toISOString(),
    normalizedVolatileFields: norm,
    expandedBytes,
    normalizedBytes,
    focusedBytes,
    normalizedToExpandedPercent:
      expandedBytes > 0 ? Number(((normalizedBytes / expandedBytes) * 100).toFixed(2)) : 0,
    focusedToExpandedPercent:
      expandedBytes > 0 ? Number(((focusedBytes / expandedBytes) * 100).toFixed(2)) : 0,
    focusedToNormalizedPercent:
      normalizedBytes > 0 ? Number(((focusedBytes / normalizedBytes) * 100).toFixed(2)) : 0,
    orderedSizeInvariantHolds:
      focusedBytes < normalizedBytes && normalizedBytes < expandedBytes,
    sectionBytes: {
      k01RepositoryBytes: measureBytes(bundle.k01Repository, norm),
      k02StateBytes: measureBytes(bundle.k02State, norm),
      k03Pass1AndPass2Bytes:
        measureBytes(bundle.k03Pass1Authority, norm) + measureBytes(bundle.k03Authority, norm),
      k04RelationalBytes: measureBytes(bundle.k04Relational, norm),
      k05InteractionBytes: measureBytes(bundle.k05Interaction, norm),
      k06StructuralBytes: measureBytes(bundle.k06Structural, norm),
      k07ConflictBytes: measureBytes(bundle.k07Conflict, norm),
      manifestBytes: measureBytes(bundle.manifest, norm),
    },
  };
}
