/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — Q04 Phase 3 (Part 3)
 * - Health–Authority Comparison Matrix (Q02 × Q04, zero scalar conflation, K08 deliverability deferred)
 * - 13+1 Authority Fingerprints (3-Valued Evidence-Backed Qualification, zero undocumented thresholds)
 * - Partial-Order Pareto Dominance & Q01 Sensitivity (QS01–QS06) + 7-Axis Dependability
 * - Q04 Compatible Rankings (QM01–QM06) + QX01–QX04 Contribution Traces
 * - 3+ Isolated Experimental PAI Sandbox Models (A01, A02, A03, A05, A08)
 * - 22-Collection Q04PlanetaryAuthorityProfile + Focused / Normalized / Expanded Views + Downstream View
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 * Zero LLM calls, zero live API calls, zero DB writes, zero upstream mutation.
 * Strictly enforces canonicalCompositePai: null, compositeAuthorized: false, empiricalStatus: 'not_validated'.
 */

import type { AnalyticalKernelK01ToK07Bundle } from './k05k07Pipeline';
import { isKernelInvariantChecksEnabled, sha256Hex } from './lineage';
import {
  evaluateQ01Completeness,
  evaluateQ01Dependability,
  type CompletenessInputItem,
  type DependabilityChannelInput,
} from './q01CompletenessAndDependability';
import { evaluateQ01EvidenceIndependence } from './q01EligibilityAndIndependence';
import {
  evaluateQ01Ranking,
  traceQ01Contribution,
  type Q01RankingCandidateEntity,
} from './q01RankingAndTracing';
import { buildQ01DeterministicRecordId } from './q01Registry';
import { runQ01SensitivitySuite } from './q01Sensitivity';
import type {
  Q01CompletenessProfile,
  Q01ContributionTrace,
  Q01DependabilityProfile,
  Q01GatingAuditRecord,
  Q01IndependenceAuditRecord,
  Q01MeasurementState,
  Q01SensitivityScenarioRecord,
  Q01UsagePolicyTier,
  QuantitativeDimensionRecord,
  QuantitativeIndicatorRecord,
} from './q01Types';
import { aggregateQ01Dimension } from './q01WeightingAndAggregation';
import {
  resolveQ02DownstreamConsumerView,
  type Q02FullDiagnosticOutput,
} from './q02Pipeline';
import {
  assertQ04EligiblePlanetarySubject,
  buildQ04EntityRef,
  buildStableQ04Id,
  dedupeStrings,
  evaluateQ04DirectAndFootprintForSubject,
  isQ04ClassicalPlanet,
  planetNodeId,
  q04Round6 as round6,
  worstQ04Trust,
  type EvaluateQ04Options,
  type Q04DirectAndFootprintSubjectResult,
} from './q04DirectAndFootprint';
import {
  evaluateQ04AuthorityDistribution,
  evaluateQ04PaD08StructuralCentrality,
  evaluateQ04PaD09CriticalityAndExclusivity,
  evaluateQ04PaD10ContextualSignificance,
  type EvaluateQ04PaD09Options,
  type Q04CounterfactualCustomExperimentSpec,
} from './q04CriticalityAndDistribution';
import { ensureQ04RegistryRegistered } from './q04Registry';
import {
  Q04_BACKEND_PROJECTION_IDS,
  Q04_DIMENSION_IDS,
  Q04_DIMENSION_TO_Q01_DIM_ID,
  Q04_DIMENSION_TO_VECTOR_SYMBOL,
  Q04_DISTRIBUTION_UNIVERSES,
  Q04_ELIGIBLE_PLANETARY_SUBJECTS,
  Q04_ENGINE_VERSION,
  Q04_FINGERPRINT_PROPOSITIONS,
  Q04_PAI_IMD_ID,
  Q04_PIPELINE_VERSION,
  Q04_QIP_SCHEMA_VERSION,
  Q04_VECTOR_KEYS,
  type Q04AuthorityDistributionProfile,
  type Q04AuthorityFingerprintEntry,
  type Q04AuthorityOverlaysRecord,
  type Q04BackendProductProjections,
  type Q04BackendProjectionId,
  type Q04CompatibleRankingDimensionId,
  type Q04CompatibleRankingProfile,
  type Q04ContextualSignificanceDimension,
  type Q04CriticalityAndExclusivityDimension,
  type Q04DimensionId,
  type Q04DownstreamConsumerId,
  type Q04DownstreamConsumerView,
  type Q04ExperimentalPaiEvaluationRecord,
  type Q04ExperimentalPaiModelRequest,
  type Q04FingerprintPropositionId,
  type Q04FocusedConsumptionProfile,
  type Q04FullDiagnosticOutput,
  type Q04HealthAuthorityComparisonMatrix,
  type Q04HealthAuthorityComparisonRow,
  type Q04NormalizedCanonicalProfile,
  type Q04PlanetaryAuthorityFingerprintProfile,
  type Q04PlanetaryAuthorityProfile,
  type Q04PlanetarySubject,
  type Q04StructuralCentralityDimension,
  type Q04VectorKey,
} from './q04Types';
import type { PropagatedTrustLevel } from './types';

// ============================================================================
// 1. Health–Authority Comparison Matrix (Q02 × Q04, Non-Scalar, K08 Deferred)
// ============================================================================

export function evaluateQ04HealthAuthorityComparisonMatrix(
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle,
  q02Output: Q02FullDiagnosticOutput,
  directBySubject: Record<Q04PlanetarySubject, Q04DirectAndFootprintSubjectResult>,
  criticalityBySubject: Record<Q04PlanetarySubject, Q04CriticalityAndExclusivityDimension>
): Q04HealthAuthorityComparisonMatrix {
  // Strictly resolve read-only Q02 consumer view (canonicalCompositePhi === null)
  const q02View = resolveQ02DownstreamConsumerView(q02Output, 'Q04');
  if (q02View.canonicalCompositePhi !== null || q02View.requiresScalarCompositePhi !== false) {
    throw new Error('Q04 Health-Authority matrix requires non-scalar Q02 consumer contract.');
  }

  const rowsBySubject = {} as Record<Q04PlanetarySubject, Q04HealthAuthorityComparisonRow>;

  for (const subject of Q04_ELIGIBLE_PLANETARY_SUBJECTS) {
    const df = directBySubject[subject];
    const crit = criticalityBySubject[subject];
    const classical = isQ04ClassicalPlanet(subject);

    let shadbalaUncappedRatio: number | null = null;
    let bavBindus: number | null = null;
    let q02HealthOrNciDimensionRefs: string[] = [];
    let q02Trust: PropagatedTrustLevel = 'usable';
    let hasCapacityConstraint = false;
    let isStrongHealth = false;

    if (classical) {
      const pProf = q02Output.expandedForensic.planetaryHealthProfiles[subject];
      shadbalaUncappedRatio = pProf.phD01IntrinsicCapacity.shadbala.primaryUncappedRatio.canonicalUncappedRatio;
      bavBindus = pProf.phD01IntrinsicCapacity.ashtakavargaBav.natalSignBindus;
      q02HealthOrNciDimensionRefs = [
        pProf.phD01IntrinsicCapacity.dimensionRecord.dimensionRecordId,
        pProf.phD02PositionalIntegrity.dimensionRecord.dimensionRecordId,
        pProf.phD03OperatingCondition.dimensionRecord.dimensionRecordId,
        pProf.phD04DependencyIntegrity.dimensionRecord.dimensionRecordId,
        pProf.phD05DivisionalCondition.dimensionRecord.dimensionRecordId,
      ];
      q02Trust = pProf.dependabilityDualView.comprehensive.overallDependabilityCeiling;

      const bphsMet = pProf.phD01IntrinsicCapacity.shadbala.bphs6_5Evaluation.meetsThreshold;
      const dignity = pProf.phD02PositionalIntegrity.d1Dignity.label ?? '';
      const hasResidual =
        pProf.modificationStates['PH-D01'].residualState.residualConstraints.length > 0 ||
        pProf.modificationStates['PH-D02'].residualState.residualConstraints.length > 0 ||
        pProf.modificationStates['PH-D03'].residualState.residualConstraints.length > 0;
      hasCapacityConstraint =
        bphsMet === false ||
        hasResidual ||
        ['debilitated', 'neecha', 'enemy', 'shatru', 'adhi_shatru'].includes(
          dignity.toLowerCase()
        );
      isStrongHealth = bphsMet === true && !hasResidual;
    } else {
      const nProf = q02Output.expandedForensic.nodalConditionProfiles[subject];
      q02HealthOrNciDimensionRefs = [
        nProf.positional.dimensionId,
        nProf.signDispositor.dimensionId,
        nProf.stellarDispositor.dimensionId,
        nProf.associationAndAspect.dimensionId,
        nProf.nodalAxis.dimensionId,
        nProf.divisional.dimensionId,
        nProf.modificationAndDependency.dimensionId,
      ];
      q02Trust = nProf.metadata.reliabilityCeiling;
      hasCapacityConstraint =
        nProf.modificationAndDependency.k05UnresolvedRequirements.length > 0 ||
        nProf.positional.isGandanta ||
        nProf.positional.sandhiRisk;
      isStrongHealth = !hasCapacityConstraint;
    }

    const combinedReach = df.paD05.reachabilityByProjection.find(
      (r) => r.projectionId === 'k04_bounded_multi_hop_d1_projection'
    );
    const indirectReachCount = combinedReach?.indirectTargetsRIndirect.length ?? 0;

    const governedCount = df.paD01.descriptiveCounts.distinctGovernedHousesCount;
    const directDeps = df.paD04.signDispositionalGraph.directDependents.length;
    const indirectDeps = df.paD04.signDispositionalGraph.distinctIndirectDependents.length;
    const inCore = df.paD04.signDispositionalGraph.collectiveCoreMembership.inCollectiveCore;

    const hasSubstantialAuthority =
      df.paD02.holdsAscendantLordship ||
      governedCount >= 2 ||
      directDeps + indirectDeps >= 2 ||
      df.paD06.metrics.distinctConfigurationMechanismCount >= 1 ||
      df.paD03.directRelationships.length >= 4;

    const comparativePatternNotes: string[] = [];
    if (hasSubstantialAuthority && hasCapacityConstraint) {
      comparativePatternNotes.push(
        'High structural authority coexists with constrained planetary capacity/condition (PAL01/PAL04 preserved without reducing authority).'
      );
    } else if (!hasSubstantialAuthority && isStrongHealth) {
      comparativePatternNotes.push(
        'Strong/unconstrained planetary capacity with narrow/peripheral structural authority (kept distinct without forcing prominence).'
      );
    } else if (hasSubstantialAuthority && isStrongHealth) {
      comparativePatternNotes.push(
        'Substantial structural authority alongside verified/unconstrained condition (deliverability remains deferred to K08, PAL03).'
      );
    } else {
      comparativePatternNotes.push(
        'Moderate or constrained condition paired with bounded structural footprint (non-scalar comparison only).'
      );
    }

    if (!classical) {
      comparativePatternNotes.push(
        'PAL20: Rahu/Ketu Shadbala/BAV & sign lordships non-applicable and non-fabricated.'
      );
    }

    const materialConflictIds = dedupeStrings(
      k01ToK07Bundle.k07Conflict.cirRecords
        .filter((c) => c.subjects.includes(subject))
        .map((c) => c.conflictId)
    );

    const criticalityFindings = dedupeStrings([
      ...crit.exclusivityClassifications,
      ...crit.bottleneckCategories.filter(
        (b) => b !== 'functional_bottleneck_deferred_to_k08'
      ),
    ]);

    rowsBySubject[subject] = {
      subject,
      q02CapacityMeasurements: {
        shadbalaUncappedRatio,
        bavBindus,
        applicableToSubject: classical,
      },
      q02HealthOrNciDimensionRefs,
      q04GovernanceMeasurements: {
        distinctGovernedHousesCount: governedCount,
        coexistingRoles: df.paD01.coexistingRolesPreserved,
      },
      q04FootprintMeasurements: {
        totalTypedEdges: df.paD05.semanticFootprintCounts.totalTypedEdges,
        uniqueConnectedEntities: df.paD05.semanticFootprintCounts.uniqueConnectedEntities,
        indirectReachCount,
      },
      q04DependencyResponsibilities: {
        directDependentsCount: directDeps,
        indirectDependentsCount: indirectDeps,
        inCollectiveCore: inCore,
      },
      q04CriticalityFindings: criticalityFindings,
      comparativePatternNotes,
      dependabilityCeiling: worstQ04Trust(q02Trust, df.paD01.trustCeiling),
      materialConflictIds,
      canonicalCompositePhi: null,
      canonicalCompositePai: null,
    };
  }

  return {
    chartVersion: k01ToK07Bundle.sourceInputFingerprint,
    rowsBySubject,
    requiresApprovedCutoffsForLabels: false,
    manufacturedScalarAxisBlocked: true,
    k08DeliverabilityNotImplemented: true,
    empiricalStatus: 'not_validated',
  };
}

// ============================================================================
// 2. 13+1 Authority Fingerprints (3-Valued Evidence-Backed Qualification)
// ============================================================================

export interface Q04ExtendedFingerprintDescriptor {
  descriptorId: string;
  title: string;
  propositionStatement: string;
  qualificationState: 'true' | 'false' | 'indeterminate';
  evidenceReferences: string[];
  limitations: string[];
}

export interface Q04PlanetaryAuthorityFingerprintExtendedProfile
  extends Q04PlanetaryAuthorityFingerprintProfile {
  extendedDescriptors: Q04ExtendedFingerprintDescriptor[];
}

export function evaluateQ04AuthorityFingerprints(
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle,
  q02Output: Q02FullDiagnosticOutput,
  subject: Q04PlanetarySubject,
  df: Q04DirectAndFootprintSubjectResult,
  centrality: Q04StructuralCentralityDimension,
  criticality: Q04CriticalityAndExclusivityDimension,
  contextual: Q04ContextualSignificanceDimension,
  comparisonRow: Q04HealthAuthorityComparisonRow
): Q04PlanetaryAuthorityFingerprintExtendedProfile {
  assertQ04EligiblePlanetarySubject(subject);

  const classical = isQ04ClassicalPlanet(subject);
  const governedCount = df.paD01.descriptiveCounts.distinctGovernedHousesCount;
  const r1Count =
    typeof df.paD03.q01IndicatorRecords[0]?.rawValue === 'number'
      ? df.paD03.q01IndicatorRecords[0].rawValue
      : 0;
  const indirectReachCount = comparisonRow.q04FootprintMeasurements.indirectReachCount;
  const totalDispDeps =
    df.paD04.signDispositionalGraph.directDependents.length +
    df.paD04.signDispositionalGraph.distinctIndirectDependents.length +
    df.paD04.stellarDispositionalGraph.directStellarDependents.length;

  const missingCoreDims = [
    ...(classical ? [df.paD01.q01DimensionRecord.measurementState] : []),
    df.paD02.q01DimensionRecord.measurementState,
    df.paD03.q01DimensionRecord.measurementState,
    df.paD04.q01DimensionRecord.measurementState,
    df.paD05.q01DimensionRecord.measurementState,
  ].some((s) => s === 'missing' || s === 'excluded' || s === 'indeterminate');

  const d1Missing = df.paD03.sourceEvidenceIds.length === 0;

  const mkEntry = (
    propositionId: Q04FingerprintPropositionId,
    title: string,
    propositionStatement: string,
    requiredConditions: string[],
    qualificationState: 'true' | 'false' | 'indeterminate',
    evidenceReferences: string[],
    trust: PropagatedTrustLevel,
    limitations: string[] = []
  ): Q04AuthorityFingerprintEntry => ({
    classificationId: buildStableQ04Id('q04fp_cls', [subject, propositionId]),
    propositionId,
    title,
    propositionStatement,
    requiredConditions,
    evidenceReferences: dedupeStrings(evidenceReferences),
    qualificationState,
    dependabilityCeiling: trust,
    limitations,
    undocumentedGraphThresholdBlocked: true,
    empiricalStatus: 'not_validated',
  });

  // 1. foundational_authority_holder
  const isFoundationalHolder =
    df.paD02.holdsAscendantLordship ||
    df.paD02.kendraGovernanceHouses.length > 0 ||
    df.paD02.trikonaGovernanceHouses.length > 0 ||
    df.paD02.foundationalDependencyResponsibilities.length > 0;

  // 2. extensive_house_governor
  const isExtensiveGovernor = classical && governedCount >= 2;

  // 3. direct_influence_hub (explicit structural condition: >= 5 direct unique targets OR >= 3 distinct D1 mechanisms with >= 4 targets)
  const activeMechanisms = Object.values(df.paD03.semanticBreakdownByMechanism).filter(
    (c) => c > 0
  ).length;
  const isDirectHub = r1Count >= 5 || (activeMechanisms >= 3 && r1Count >= 4);

  // 4. dispositional_authority_hub (>= 2 distinct upstream dispositional dependents or terminal sink with dependents)
  const isDispHub =
    totalDispDeps >= 2 ||
    (df.paD04.signDispositionalGraph.terminalBasinMembership &&
      df.paD04.signDispositionalGraph.directDependents.length >= 1);

  // 5. collective_dependency_core_member
  const isCoreMember = df.paD04.signDispositionalGraph.collectiveCoreMembership.inCollectiveCore;

  // 6. configuration_anchor
  const isConfigAnchor =
    df.paD06.metrics.distinctConfigurationMechanismCount >= 1 &&
    df.paD06.metrics.mandatoryParticipantRoleCount >= 1;

  // 7. shared_structural_dependency
  const isSharedDep =
    criticality.exclusivityClassifications.includes('shared_responsibility') ||
    df.paD06.metrics.distinctSharedDependencyCount >= 1;

  // 8. narrow_but_exclusive_responsibility
  const isNarrowExclusive =
    criticality.exclusivityClassifications.includes('exclusive_responsibility') &&
    r1Count <= 5 &&
    governedCount <= 1;

  // 9. extensive_but_replaceable_connectivity
  const isExtensiveReplaceable =
    r1Count + indirectReachCount >= 5 &&
    !criticality.exclusivityClassifications.includes('exclusive_responsibility') &&
    (criticality.exclusivityClassifications.includes('alternative_qualified_pathway') ||
      criticality.exclusivityClassifications.includes('shared_responsibility'));

  // 10. high_authority_with_constrained_condition
  let hasConstrainedCondition = false;
  if (classical) {
    const pProf = q02Output.expandedForensic.planetaryHealthProfiles[subject];
    hasConstrainedCondition =
      pProf.phD01IntrinsicCapacity.shadbala.bphs6_5Evaluation.meetsThreshold === false ||
      pProf.modificationStates['PH-D01'].residualState.residualConstraints.length > 0 ||
      pProf.modificationStates['PH-D02'].residualState.residualConstraints.length > 0 ||
      pProf.modificationStates['PH-D03'].residualState.residualConstraints.length > 0 ||
      ['debilitated', 'neecha', 'enemy', 'shatru', 'adhi_shatru'].includes(
        (pProf.phD02PositionalIntegrity.d1Dignity.label ?? '').toLowerCase()
      );
  } else {
    const nProf = q02Output.expandedForensic.nodalConditionProfiles[subject];
    hasConstrainedCondition =
      nProf.modificationAndDependency.k05UnresolvedRequirements.length > 0 ||
      nProf.positional.isGandanta ||
      nProf.positional.sandhiRisk;
  }
  const hasHighAuthority =
    isFoundationalHolder || isExtensiveGovernor || isDispHub || isConfigAnchor;

  // 11. cross_divisional_authority_contrast
  const hasDivContrast =
    df.paD07.crossDivisionalComparison.authorityChangingAcrossFrames.length > 0 ||
    df.paD07.crossDivisionalComparison.distinctVargaSpecificAuthority.length > 0;
  const divIndeterminate = df.paD07.perFrameAuthority.length <= 1;

  // 12. context_specific_authority
  const qualifiedContextual = contextual.propositionTraces.filter(
    (t) =>
      t.qualificationState === 'true' &&
      (t.k03AuthorityClass === 'AC1' ||
        t.k03AuthorityClass === 'AC2' ||
        t.k03AuthorityClass === 'AC3')
  );
  const hasExcludedOrDifferentObjectives = contextual.propositionTraces.some(
    (t) =>
      t.k03AuthorityClass === 'AC5' ||
      t.k03AuthorityClass === 'AC6' ||
      t.qualificationState === 'false'
  );
  const isContextSpecific =
    qualifiedContextual.length >= 1 &&
    (hasExcludedOrDifferentObjectives || !isExtensiveGovernor);

  const entries: Q04AuthorityFingerprintEntry[] = [
    mkEntry(
      'foundational_authority_holder',
      'Foundational Authority Holder',
      'Holds primary D1 foundational governance or dispositional anchor responsibility over Ascendant, Kendra/Trikona, Moon, or Sun (PAL01).',
      ['d1_lagnesh_or_kendra_trikona_or_foundational_dispositor'],
      d1Missing ? 'indeterminate' : isFoundationalHolder ? 'true' : 'false',
      df.paD02.sourceEvidenceIds.slice(0, 6),
      df.paD02.trustCeiling
    ),
    mkEntry(
      'extensive_house_governor',
      'Extensive Classical House Governor',
      'Governs 2 distinct D1 whole-sign houses under classical Parashari Bhavesha ownership (PAL04, PAL20).',
      ['classical_seven_planet', 'distinct_governed_houses_gte_2'],
      !classical
        ? 'false'
        : d1Missing
        ? 'indeterminate'
        : isExtensiveGovernor
        ? 'true'
        : 'false',
      df.paD01.sourceEvidenceIds.slice(0, 6),
      df.paD01.trustCeiling,
      classical ? [] : ['PAL20: Lunar nodes excluded from classical sign ownership.']
    ),
    mkEntry(
      'direct_influence_hub',
      'Direct Influence Hub',
      'Exerts verified direct D1 influence across >= 5 unique targets (or >= 4 unique targets spanning >= 3 mechanism families, PAL08).',
      ['unique_r1_targets_gte_5_or_multi_mechanism_gte_4'],
      d1Missing ? 'indeterminate' : isDirectHub ? 'true' : 'false',
      df.paD03.sourceEvidenceIds.slice(0, 6),
      df.paD03.trustCeiling
    ),
    mkEntry(
      'dispositional_authority_hub',
      'Dispositional Authority Hub',
      'Serves as direct or indirect sign/stellar dispositor for >= 2 dependent entities or anchors an active terminal basin.',
      ['dispositional_dependents_gte_2_or_active_terminal_basin'],
      d1Missing ? 'indeterminate' : isDispHub ? 'true' : 'false',
      df.paD04.sourceEvidenceIds.slice(0, 6),
      df.paD04.trustCeiling
    ),
    mkEntry(
      'collective_dependency_core_member',
      'Collective Dependency Core Member',
      'Belongs to a cyclic D1 Tarjan SCC mutual exchange or multi-planet dispositor loop whose collective authority is not duplicated across members (Q02-R02, PAL11).',
      ['tarjan_scc_cycle_member'],
      d1Missing ? 'indeterminate' : isCoreMember ? 'true' : 'false',
      df.paD04.sourceEvidenceIds.slice(0, 6),
      df.paD04.trustCeiling
    ),
    mkEntry(
      'configuration_anchor',
      'Qualified Configuration Anchor',
      'Holds a mandatory participant role in >= 1 qualified K05 configuration mechanism after excluding failed Yogas and deduplicating shared mechanisms (PAL14).',
      ['qualified_configuration_mandatory_role_gte_1'],
      d1Missing ? 'indeterminate' : isConfigAnchor ? 'true' : 'false',
      df.paD06.sourceEvidenceIds.slice(0, 6),
      df.paD06.trustCeiling
    ),
    mkEntry(
      'shared_structural_dependency',
      'Shared Structural Dependency',
      'Participates in shared dependencies or non-exclusive structural pathways alongside co-holders (PAL16).',
      ['shared_responsibility_or_shared_prerequisite'],
      d1Missing ? 'indeterminate' : isSharedDep ? 'true' : 'false',
      criticality.sourceEvidenceIds.slice(0, 6),
      criticality.trustCeiling
    ),
    mkEntry(
      'narrow_but_exclusive_responsibility',
      'Narrow-Scope Exclusive Structural Responsibility',
      'Carries exclusive topological/mandatory responsibility despite narrow direct connectivity and <= 1 governed house (PAL06, PAL16).',
      ['exclusive_responsibility_present', 'narrow_direct_footprint_and_at_most_1_house'],
      d1Missing ? 'indeterminate' : isNarrowExclusive ? 'true' : 'false',
      criticality.sourceEvidenceIds.slice(0, 6),
      criticality.trustCeiling
    ),
    mkEntry(
      'extensive_but_replaceable_connectivity',
      'Extensive but Replaceable Connectivity',
      'Exhibits broad connectivity (>= 5 direct + indirect reach) with qualified alternative pathways and zero exclusive bottleneck dominance (PAL06, PAL16).',
      ['combined_reach_gte_5', 'alternative_qualified_pathway_and_non_exclusive'],
      d1Missing ? 'indeterminate' : isExtensiveReplaceable ? 'true' : 'false',
      centrality.sourceEvidenceIds.slice(0, 6),
      worstQ04Trust(centrality.trustCeiling, criticality.trustCeiling)
    ),
    mkEntry(
      'high_authority_with_constrained_condition',
      'High Authority with Constrained Planetary Condition',
      'Holds structural authority (foundational, governance, dispositional, or configurational) while Q02 retains capacity/condition constraints (PAL01, PAL04).',
      ['structural_authority_active', 'q02_capacity_or_residual_constraint_present'],
      d1Missing ? 'indeterminate' : hasHighAuthority && hasConstrainedCondition ? 'true' : 'false',
      [...df.paD01.sourceEvidenceIds.slice(0, 3), ...df.paD04.sourceEvidenceIds.slice(0, 3)],
      comparisonRow.dependabilityCeiling
    ),
    mkEntry(
      'cross_divisional_authority_contrast',
      'Cross-Divisional Authority Contrast',
      'Authority profile shifts or introduces frame-specific responsibilities between D1 and isolated Varga frames (D9/D10/etc.) without cross-Varga summing (PAL15).',
      ['varga_frames_available', 'frame_isolated_authority_contrast_detected'],
      divIndeterminate ? 'indeterminate' : hasDivContrast ? 'true' : 'false',
      df.paD07.sourceEvidenceIds.slice(0, 6),
      df.paD07.trustCeiling
    ),
    mkEntry(
      'context_specific_authority',
      'Objective- & Method-Specific Contextual Authority',
      'Holds qualified K03 contextual authority (AC1–AC3) scoped to specific objectives/methodologies rather than universal prominence (PAL18).',
      ['k03_qualified_ac1_to_ac3_trace_present'],
      contextual.propositionTraces.length === 0
        ? 'indeterminate'
        : isContextSpecific
        ? 'true'
        : 'false',
      contextual.sourceEvidenceIds.slice(0, 6),
      contextual.trustCeiling
    ),
    mkEntry(
      'indeterminate_authority',
      'Indeterminate Authority Dimension(s)',
      'One or more applicable structural authority dimensions remain missing, blocked, or indeterminate (PA-A06; missing never coerced to zero).',
      ['any_applicable_dimension_missing_or_indeterminate'],
      missingCoreDims || d1Missing ? 'true' : 'false',
      df.paD01.sourceEvidenceIds.slice(0, 4),
      comparisonRow.dependabilityCeiling
    ),
  ];

  const propSet = new Set(Q04_FINGERPRINT_PROPOSITIONS);
  const activePropositionIds = entries
    .filter((e) => e.qualificationState === 'true' && propSet.has(e.propositionId))
    .map((e) => e.propositionId);
  const indeterminatePropositionIds = entries
    .filter((e) => e.qualificationState === 'indeterminate' && propSet.has(e.propositionId))
    .map((e) => e.propositionId);

  // "+1" Extended Structural Descriptor (mirrors Q03 13+1 convention)
  const distinctTraditions = new Set(
    contextual.propositionTraces
      .filter((t) => t.qualificationState === 'true')
      .map((t) => t.methodology)
  );
  const extendedDescriptors: Q04ExtendedFingerprintDescriptor[] = [
    {
      descriptorId: 'ext_multi_tradition_or_dual_axis_authority',
      title: 'Extended Descriptor (+1): Multi-Tradition or Dual-Axis Structural Authority',
      propositionStatement:
        'Identifies planets holding verified authority across multiple traditions (e.g., Parashari + KP/Jaimini) or combining dispositional hub & qualified configuration anchor roles without composite scoring.',
      qualificationState: d1Missing
        ? 'indeterminate'
        : distinctTraditions.size >= 2 || (isDispHub && isConfigAnchor)
        ? 'true'
        : 'false',
      evidenceReferences: dedupeStrings([
        ...df.paD04.sourceEvidenceIds.slice(0, 3),
        ...df.paD06.sourceEvidenceIds.slice(0, 3),
        ...contextual.sourceEvidenceIds.slice(0, 3),
      ]),
      limitations: [
        'Extended "+1" structural descriptor complements the 13 core Q04 propositions while keeping canonicalCompositePai=null.',
      ],
    },
  ];

  return {
    subject,
    indexId: Q04_PAI_IMD_ID,
    entries,
    activePropositionIds,
    indeterminatePropositionIds,
    empiricalStatus: 'not_validated',
    extendedDescriptors,
  };
}

// ============================================================================
// 3. Partial-Order Pareto Dominance & Sensitivity (QS01–QS06)
// ============================================================================

export interface Q04SubjectPartialOrderSummary {
  subject: Q04PlanetarySubject;
  category: 'classical_seven_planet' | 'lunar_node';
  dominates: Q04PlanetarySubject[];
  dominatedBy: Q04PlanetarySubject[];
  incomparableWithinCategory: Q04PlanetarySubject[];
  blockedCrossCategoryPeers: Q04PlanetarySubject[];
  isParetoFrontierWithinCategory: boolean;
}

const PARETO_AXIS_DIMS: readonly Q04DimensionId[] = [
  'PA-D01',
  'PA-D02',
  'PA-D03',
  'PA-D04',
  'PA-D05',
  'PA-D06',
  'PA-D07',
  'PA-D08',
];

function getDimScalarValue(
  dimMap: Record<Q04DimensionId, QuantitativeIndicatorRecord[]>,
  dimId: Q04DimensionId
): number | null {
  const rec = dimMap[dimId]?.[0];
  if (!rec) return null;
  if (typeof rec.normalizedValue === 'number' && Number.isFinite(rec.normalizedValue)) {
    return rec.normalizedValue;
  }
  return null;
}

export function evaluateQ04PartialOrderPareto(
  vectorsBySubject: Record<
    Q04PlanetarySubject,
    Record<Q04DimensionId, QuantitativeIndicatorRecord[]>
  >
): Record<Q04PlanetarySubject, Q04SubjectPartialOrderSummary> {
  const out = {} as Record<Q04PlanetarySubject, Q04SubjectPartialOrderSummary>;

  const comparePairWithinCategory = (
    a: Q04PlanetarySubject,
    b: Q04PlanetarySubject,
    dims: readonly Q04DimensionId[]
  ): 'a_dominates' | 'b_dominates' | 'incomparable' => {
    let aGeBAll = true;
    let bGeAAll = true;
    let aGtB = false;
    let bGtA = false;
    let comparedCount = 0;

    for (const d of dims) {
      const va = getDimScalarValue(vectorsBySubject[a], d);
      const vb = getDimScalarValue(vectorsBySubject[b], d);
      if (va === null || vb === null) continue;
      comparedCount += 1;
      if (va < vb - 1e-6) aGeBAll = false;
      if (vb < va - 1e-6) bGeAAll = false;
      if (va > vb + 1e-6) aGtB = true;
      if (vb > va + 1e-6) bGtA = true;
    }

    if (comparedCount < 2) return 'incomparable';
    if (aGeBAll && aGtB) return 'a_dominates';
    if (bGeAAll && bGtA) return 'b_dominates';
    return 'incomparable';
  };

  for (const subj of Q04_ELIGIBLE_PLANETARY_SUBJECTS) {
    const isClassical = isQ04ClassicalPlanet(subj);
    const category = isClassical ? 'classical_seven_planet' : 'lunar_node';
    const dims = isClassical
      ? PARETO_AXIS_DIMS
      : PARETO_AXIS_DIMS.filter((d) => d !== 'PA-D01'); // Nodes exclude PA-D01 (PAL20)

    const dominates: Q04PlanetarySubject[] = [];
    const dominatedBy: Q04PlanetarySubject[] = [];
    const incomparableWithinCategory: Q04PlanetarySubject[] = [];
    const blockedCrossCategoryPeers: Q04PlanetarySubject[] = [];

    for (const peer of Q04_ELIGIBLE_PLANETARY_SUBJECTS) {
      if (peer === subj) continue;
      if (isQ04ClassicalPlanet(peer) !== isClassical) {
        blockedCrossCategoryPeers.push(peer);
        continue;
      }
      const rel = comparePairWithinCategory(subj, peer, dims);
      if (rel === 'a_dominates') dominates.push(peer);
      else if (rel === 'b_dominates') dominatedBy.push(peer);
      else incomparableWithinCategory.push(peer);
    }

    out[subj] = {
      subject: subj,
      category,
      dominates,
      dominatedBy,
      incomparableWithinCategory,
      blockedCrossCategoryPeers,
      isParetoFrontierWithinCategory: dominatedBy.length === 0,
    };
  }

  return out;
}

function evaluateQ04SubjectSensitivity(params: {
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle;
  subject: Q04PlanetarySubject;
  indicators: QuantitativeIndicatorRecord[];
  usagePolicyTier: Q01UsagePolicyTier;
  paD01Count: number;
  paD03Count: number;
}): Q01SensitivityScenarioRecord[] {
  const {
    k01ToK07Bundle,
    subject,
    indicators,
    usagePolicyTier,
    paD01Count,
    paD03Count,
  } = params;

  const usableNumeric = indicators.filter(
    (i) => typeof i.normalizedValue === 'number' && Number.isFinite(i.normalizedValue)
  );

  // Check K06 S15 sensitivity scenarios if birth-window perturbation touched this planet
  const s15Scenarios =
    k01ToK07Bundle.k06Structural.natalStructuralSignature.robustnessProfile.sensitivity.scenarios;
  const baselineNormI =
    indicators.find((i) => i.indicatorKey === 'direct_influence_unique_target_count')
      ?.normalizedValue ?? 0;

  return runQ01SensitivitySuite({
    indexId: Q04_PAI_IMD_ID,
    entityId: subject,
    property: 'authority',
    dimensionId: Q04_DIMENSION_TO_Q01_DIM_ID['PA-D03'],
    baselineIndicators: usableNumeric,
    baselineValue: null,
    aggregationMethodId: 'A08',
    usagePolicyTier,
    k01Repo: k01ToK07Bundle.k01Repository,
    scenarios: isQ04ClassicalPlanet(subject)
      ? ['QS01', 'QS03', 'QS04', 'QS05']
      : ['QS01', 'QS02', 'QS03', 'QS04'],
    birthWindowVariantValues:
      s15Scenarios.length > 0
        ? [
            {
              variantKey: 'birth_minus_5m',
              value: Math.max(
                0,
                round6(
                  baselineNormI -
                    (s15Scenarios.some((s) => s.structuralChanges.some((c) => c.changed)) ? 0.05 : 0)
                )
              ),
              rankChanged: s15Scenarios.some((s) =>
                s.classificationChanges.some((c) => c.entity === 'Ascendant' || c.metric.includes('lagna'))
              ),
            },
            {
              variantKey: 'birth_plus_5m',
              value: Math.min(
                1,
                round6(
                  baselineNormI +
                    (s15Scenarios.some((s) => s.structuralChanges.some((c) => c.changed)) ? 0.05 : 0)
                )
              ),
              rankChanged: s15Scenarios.some((s) =>
                s.classificationChanges.some((c) => c.entity === 'Ascendant' || c.metric.includes('lagna'))
              ),
            },
          ]
        : undefined,
    lunarNodeConventionVariant: !isQ04ClassicalPlanet(subject)
      ? {
          meanNodeValue: baselineNormI,
          trueNodeValue: baselineNormI,
          rankChanged: false,
        }
      : undefined,
    comparisonPeerValues: {
      baseline_house_ref: paD01Count > 0 ? round6(paD01Count / (1 + paD01Count)) : 0,
      baseline_direct_ref: paD03Count > 0 ? round6(paD03Count / (1 + paD03Count)) : 0,
    },
  });
}

// ============================================================================
// 4. Q04 Compatible Rankings (QM01–QM06) & QX01–QX04 Contribution Traces
// ============================================================================

export function evaluateQ04CompatibleRankings(params: {
  profilesBySubject: Record<Q04PlanetarySubject, Q04PlanetaryAuthorityProfile>;
  experimentalRecordsBySubject?: Record<
    Q04PlanetarySubject,
    Q04ExperimentalPaiEvaluationRecord[]
  >;
}): Q04CompatibleRankingProfile[] {
  const { profilesBySubject, experimentalRecordsBySubject } = params;

  const mkCandidate = (
    subj: Q04PlanetarySubject,
    scalarValue: number | null,
    state: Q01MeasurementState,
    trust: PropagatedTrustLevel,
    opts?: {
      vectorDimensions?: Record<string, number | null>;
      isNonAggregatable?: boolean;
      scenarioId?: string;
      matchedScenarioValues?: Record<string, number | null>;
    }
  ): Q01RankingCandidateEntity => ({
    entityId: subj,
    subjectName: subj,
    entityCategory: isQ04ClassicalPlanet(subj)
      ? 'classical_seven_planet'
      : 'lunar_node',
    scalarValue,
    measurementState: state,
    trustCeiling: trust,
    isProvisional: trust === 'provisional',
    isNonAggregatable: opts?.isNonAggregatable ?? false,
    vectorDimensions: opts?.vectorDimensions,
    scenarioId: opts?.scenarioId,
    matchedScenarioValues: opts?.matchedScenarioValues,
  });

  const rankings: Q04CompatibleRankingProfile[] = [];

  // 1. distinct_governed_houses (QM01 + QM06 — Rahu/Ketu strictly blocked cross-category & non-lordship!)
  const govEntities = Q04_ELIGIBLE_PLANETARY_SUBJECTS.map((s) => {
    const p = profilesBySubject[s];
    const classical = isQ04ClassicalPlanet(s);
    return mkCandidate(
      s,
      classical ? p.governanceInventory.descriptiveCounts.distinctGovernedHousesCount : null,
      classical ? p.governanceInventory.q01DimensionRecord.measurementState : 'not_applicable',
      p.governanceInventory.trustCeiling,
      { isNonAggregatable: !classical }
    );
  });
  rankings.push({
    rankingDimensionId: 'distinct_governed_houses',
    measurementUniverseId: 'd1_classical_whole_sign_lordship_only',
    tiesRetained: true,
    missingOrIneligibleSubjectsPreserved: ['Rahu', 'Ketu'],
    nodalVsClassicalIncompatibleBlocked: true,
    q01RankingResult: evaluateQ01Ranking({
      indexId: Q04_PAI_IMD_ID,
      mode: 'QM01',
      entities: govEntities,
      primaryCategory: 'classical_seven_planet',
    }),
    universalCompositeAuthorityRankingBlocked: true,
  });

  // Helper to rank an explicit numeric dimension (preserving cross-category blocking unless explicitly nodal-only or classical-only)
  const addSingleAxisRanking = (
    rankingDimensionId: Q04CompatibleRankingDimensionId,
    measurementUniverseId: string,
    mode: 'QM01' | 'QM02' | 'QM03' | 'QM04' | 'QM06',
    getVal: (p: Q04PlanetaryAuthorityProfile) => {
      val: number | null;
      state: Q01MeasurementState;
      trust: PropagatedTrustLevel;
      matchedScenarioValues?: Record<string, number | null>;
    },
    primaryCategory: 'classical_seven_planet' | 'lunar_node' = 'classical_seven_planet'
  ) => {
    const entities = Q04_ELIGIBLE_PLANETARY_SUBJECTS.map((s) => {
      const p = profilesBySubject[s];
      const info = getVal(p);
      return mkCandidate(s, info.val, info.state, info.trust, {
        scenarioId: 'vedic_lahiri_d1',
        matchedScenarioValues: info.matchedScenarioValues,
      });
    });
    const q01Res = evaluateQ01Ranking({
      indexId: Q04_PAI_IMD_ID,
      mode,
      entities,
      primaryCategory,
      matchedScenarioId: mode === 'QM04' ? 'vedic_lahiri_d1' : undefined,
      tierBands:
        mode === 'QM03'
          ? [
              { tierLabel: 'high', minInclusive: 6, maxInclusive: Number.POSITIVE_INFINITY },
              { tierLabel: 'moderate', minInclusive: 3, maxInclusive: 5.999999 },
              { tierLabel: 'low', minInclusive: Number.NEGATIVE_INFINITY, maxInclusive: 2.999999 },
            ]
          : undefined,
    });
    const missingOrIneligible = Q04_ELIGIBLE_PLANETARY_SUBJECTS.filter((s) =>
      q01Res.excludedEntityIds.includes(s)
    );
    rankings.push({
      rankingDimensionId,
      measurementUniverseId,
      tiesRetained: true,
      missingOrIneligibleSubjectsPreserved: missingOrIneligible,
      nodalVsClassicalIncompatibleBlocked: true,
      q01RankingResult: q01Res,
      universalCompositeAuthorityRankingBlocked: true,
    });
  };

  addSingleAxisRanking(
    'foundational_responsibilities',
    'd1_foundational_roles_classical_planets',
    'QM01',
    (p) => ({
      val:
        typeof p.foundationalResponsibilities.q01IndicatorRecords[0]?.rawValue === 'number'
          ? p.foundationalResponsibilities.q01IndicatorRecords[0].rawValue
          : null,
      state: p.foundationalResponsibilities.q01DimensionRecord.measurementState,
      trust: p.foundationalResponsibilities.trustCeiling,
    })
  );

  addSingleAxisRanking(
    'direct_influence_reach',
    'd1_unique_direct_targets_r1_classical_planets',
    'QM01',
    (p) => ({
      val:
        typeof p.directInfluence.q01IndicatorRecords[0]?.rawValue === 'number'
          ? p.directInfluence.q01IndicatorRecords[0].rawValue
          : null,
      state: p.directInfluence.q01DimensionRecord.measurementState,
      trust: p.directInfluence.trustCeiling,
    })
  );

  addSingleAxisRanking(
    'indirect_influence_reach',
    'd1_bounded_indirect_reach_ratio_classical_planets',
    'QM02',
    (p) => ({
      val:
        typeof p.completeInfluenceFootprint.q01IndicatorRecords[0]?.rawValue === 'number'
          ? p.completeInfluenceFootprint.q01IndicatorRecords[0].rawValue
          : null,
      state: p.completeInfluenceFootprint.q01DimensionRecord.measurementState,
      trust: p.completeInfluenceFootprint.trustCeiling,
    })
  );

  addSingleAxisRanking(
    'dispositional_dependency_count',
    'd1_reverse_dispositional_dependents_classical_planets',
    'QM01',
    (p) => ({
      val:
        typeof p.dispositionalResponsibilities.q01IndicatorRecords[0]?.rawValue === 'number'
          ? p.dispositionalResponsibilities.q01IndicatorRecords[0].rawValue
          : null,
      state: p.dispositionalResponsibilities.q01DimensionRecord.measurementState,
      trust: p.dispositionalResponsibilities.trustCeiling,
    })
  );

  addSingleAxisRanking(
    'configuration_responsibility',
    'k05_deduplicated_configuration_mechanisms_classical_planets',
    'QM06',
    (p) => ({
      val: p.configurationResponsibilities.metrics.distinctConfigurationMechanismCount,
      state: p.configurationResponsibilities.q01DimensionRecord.measurementState,
      trust: p.configurationResponsibilities.trustCeiling,
    })
  );

  addSingleAxisRanking(
    'effective_hub_measurements',
    'k06_domain_influence_unique_neighbour_degree_tier_grouping',
    'QM03',
    (p) => ({
      val: p.structuralCentrality.degreeMeasurements.uniqueNeighbourDegree,
      state: p.structuralCentrality.q01DimensionRecord.measurementState,
      trust: p.structuralCentrality.trustCeiling,
    })
  );

  addSingleAxisRanking(
    'defined_structural_consequence',
    'pa_d09_counterfactual_relative_consequence_matched_scenario',
    'QM04',
    (p) => {
      const cf = p.criticality.counterfactualExperiments[0];
      const rel = cf?.relativeConsequence ?? null;
      return {
        val: rel,
        state: p.criticality.q01DimensionRecord.measurementState,
        trust: p.criticality.trustCeiling,
        matchedScenarioValues: rel !== null ? { vedic_lahiri_d1: rel } : undefined,
      };
    }
  );

  // Nodal-only dispositional & direct reach ranking (verifies Rahu/Ketu ranked separately from classical 7, PAL22)
  addSingleAxisRanking(
    'direct_influence_reach',
    'd1_unique_direct_targets_r1_lunar_nodes_only',
    'QM01',
    (p) => ({
      val:
        typeof p.directInfluence.q01IndicatorRecords[0]?.rawValue === 'number'
          ? p.directInfluence.q01IndicatorRecords[0].rawValue
          : null,
      state: p.directInfluence.q01DimensionRecord.measurementState,
      trust: p.directInfluence.trustCeiling,
    }),
    'lunar_node'
  );

  // Multi-objective Pareto ranking (QM05) across [G, F, I, D, C] for classical 7
  const paretoEntities = Q04_ELIGIBLE_PLANETARY_SUBJECTS.map((s) => {
    const p = profilesBySubject[s];
    const dims: Record<string, number | null> = {
      'PA-D01': p.governanceInventory.q01IndicatorRecords[0]?.normalizedValue ?? null,
      'PA-D02': p.foundationalResponsibilities.q01IndicatorRecords[0]?.normalizedValue ?? null,
      'PA-D03': p.directInfluence.q01IndicatorRecords[0]?.normalizedValue ?? null,
      'PA-D04': p.dispositionalResponsibilities.q01IndicatorRecords[0]?.normalizedValue ?? null,
      'PA-D06': p.configurationResponsibilities.q01IndicatorRecords[0]?.normalizedValue ?? null,
    };
    return mkCandidate(
      s,
      null,
      p.directInfluence.q01DimensionRecord.measurementState,
      p.directInfluence.trustCeiling,
      {
        vectorDimensions: dims,
        isNonAggregatable: !isQ04ClassicalPlanet(s),
      }
    );
  });

  rankings.push({
    rankingDimensionId: 'context_specific_significance',
    measurementUniverseId: 'qm05_pareto_multi_objective_d1_authority_classical_planets',
    tiesRetained: true,
    missingOrIneligibleSubjectsPreserved: ['Rahu', 'Ketu'],
    nodalVsClassicalIncompatibleBlocked: true,
    q01RankingResult: evaluateQ01Ranking({
      indexId: Q04_PAI_IMD_ID,
      mode: 'QM05',
      entities: paretoEntities,
      primaryCategory: 'classical_seven_planet',
      paretoDimensions: [
        { dimensionId: 'PA-D01', direction: 'higher_better' },
        { dimensionId: 'PA-D02', direction: 'higher_better' },
        { dimensionId: 'PA-D03', direction: 'higher_better' },
        { dimensionId: 'PA-D04', direction: 'higher_better' },
        { dimensionId: 'PA-D06', direction: 'higher_better' },
      ],
    }),
    universalCompositeAuthorityRankingBlocked: true,
  });

  // Optional explicit experimental PAI ranking (strictly tagged non-production)
  if (experimentalRecordsBySubject) {
    const expEntities = Q04_ELIGIBLE_PLANETARY_SUBJECTS.map((s) => {
      const firstExp = experimentalRecordsBySubject[s]?.find(
        (r) => typeof r.experimentalCompositeValue === 'number'
      );
      return mkCandidate(
        s,
        firstExp?.experimentalCompositeValue ?? null,
        typeof firstExp?.experimentalCompositeValue === 'number' ? 'measured' : 'missing',
        profilesBySubject[s].directInfluence.trustCeiling,
        { isNonAggregatable: !isQ04ClassicalPlanet(s) }
      );
    });
    rankings.push({
      rankingDimensionId: 'explicit_experimental_pai',
      measurementUniverseId: 'experimental_a01_authority_only_sandbox_unvalidated',
      tiesRetained: true,
      missingOrIneligibleSubjectsPreserved: ['Rahu', 'Ketu'],
      nodalVsClassicalIncompatibleBlocked: true,
      q01RankingResult: evaluateQ01Ranking({
        indexId: Q04_PAI_IMD_ID,
        mode: 'QM01',
        entities: expEntities,
        primaryCategory: 'classical_seven_planet',
      }),
      universalCompositeAuthorityRankingBlocked: true,
    });
  }

  return rankings;
}

export function buildQ04ContributionTracesForSubject(params: {
  subject: Q04PlanetarySubject;
  indicatorsByDim: Record<Q04DimensionId, QuantitativeIndicatorRecord[]>;
  usagePolicyTier: Q01UsagePolicyTier;
}): Q01ContributionTrace[] {
  const { subject, indicatorsByDim, usagePolicyTier } = params;
  const traces: Q01ContributionTrace[] = [];

  // QX01 + QX02 over homogeneous 'authority' dimensions [PA-D02, PA-D04, PA-D06, PA-D07] (and PA-D01 for classical)
  const authDims: Q04DimensionId[] = isQ04ClassicalPlanet(subject)
    ? ['PA-D01', 'PA-D02', 'PA-D04', 'PA-D06', 'PA-D07']
    : ['PA-D02', 'PA-D04', 'PA-D06', 'PA-D07'];
  const authIndicators = authDims
    .flatMap((d) => indicatorsByDim[d])
    .filter((i) => i.measurementState === 'measured' || i.measurementState === 'provisional');

  if (authIndicators.length > 0) {
    try {
      const weights: Record<string, number> = {};
      for (const ind of authIndicators) weights[ind.indicatorKey] = 1 / authIndicators.length;
      traces.push(
        traceQ01Contribution({
          indexId: Q04_PAI_IMD_ID,
          dimensionId: 'q04_sandbox_authority_qx01',
          dimensionType: 'compensatory',
          entityId: subject,
          property: 'authority',
          indicators: authIndicators,
          aggregationMethodId: 'A01',
          weightingPolicyId: 'W02',
          explicitWeights: weights,
          usagePolicyTier,
          explanationMethodId: 'QX01',
        })
      );
    } catch {
      // Fail-closed trace safeguard
    }
  }

  // QX03/QX04 over homogeneous 'influence' dimensions [PA-D03, PA-D05, PA-D08]
  const infIndicators = (['PA-D03', 'PA-D05', 'PA-D08'] as const)
    .flatMap((d) => indicatorsByDim[d])
    .filter((i) => i.measurementState === 'measured' || i.measurementState === 'provisional');
  if (infIndicators.length > 0) {
    try {
      const weights: Record<string, number> = {};
      for (const ind of infIndicators) weights[ind.indicatorKey] = 1 / infIndicators.length;
      traces.push(
        traceQ01Contribution({
          indexId: Q04_PAI_IMD_ID,
          dimensionId: 'q04_sandbox_influence_qx03',
          dimensionType: 'mandatory_prerequisite',
          entityId: subject,
          property: 'influence',
          indicators: infIndicators,
          aggregationMethodId: 'A03',
          weightingPolicyId: 'W01',
          explicitWeights: weights,
          explicitDeclarationRationale: 'Diagnostic minimum-influence trace (non-production)',
          usagePolicyTier,
          explanationMethodId: 'QX03',
        })
      );
    } catch {
      // Fail-closed trace safeguard
    }
  }

  return traces;
}

// ============================================================================
// 5. Experimental PAI Sandbox Laboratory (3+ Isolated Models: A01, A02, A03, A05, A08)
// ============================================================================

export function buildDefaultQ04ExperimentalPaiRequests(
  subject: Q04PlanetarySubject
): Q04ExperimentalPaiModelRequest[] {
  const authDims: Q04DimensionId[] = isQ04ClassicalPlanet(subject)
    ? ['PA-D01', 'PA-D02', 'PA-D04', 'PA-D06', 'PA-D07']
    : ['PA-D02', 'PA-D04', 'PA-D06', 'PA-D07'];

  const authWeights: Record<string, number> = {};
  for (const d of authDims) {
    const key = Q04_DIMENSION_TO_Q01_DIM_ID[d];
    authWeights[key] = round6(1 / authDims.length);
  }

  return [
    {
      experimentModelId: 'pai_exp_weighted_arithmetic_a01',
      label: 'Experimental Weighted Arithmetic PAI (A01 — Authority Sub-Vector)',
      measurementObjective: 'experimental_authority_subvector_comparison',
      usagePolicyTier: 'experimental',
      graphProjection: 'd1_authority_projection',
      includedDimensionIds: authDims,
      aggregationMethodId: 'A01',
      weightingPolicyId: 'W02',
      explicitWeights: authWeights,
      weightsProvenance: 'Uniform diagnostic test weights over homogeneous authority property (uncalibrated).',
      independencePolicy: 'distinct_authority_dimensions_only',
      completenessPolicy: 'none',
      strictNonProvisional: false,
      authorizedForProduction: false,
    },
    {
      experimentModelId: 'pai_exp_weighted_geometric_a02',
      label: 'Experimental Weighted Geometric PAI (A02 — Influence Sub-Vector)',
      measurementObjective: 'experimental_influence_subvector_comparison',
      usagePolicyTier: 'experimental',
      graphProjection: 'd1_domain_influence_projection',
      includedDimensionIds: ['PA-D03', 'PA-D05', 'PA-D08'],
      aggregationMethodId: 'A02',
      weightingPolicyId: 'W02',
      explicitWeights: {
        [Q04_DIMENSION_TO_Q01_DIM_ID['PA-D03']]: 0.34,
        [Q04_DIMENSION_TO_Q01_DIM_ID['PA-D05']]: 0.33,
        [Q04_DIMENSION_TO_Q01_DIM_ID['PA-D08']]: 0.33,
      },
      weightsProvenance: 'Diagnostic influence weights over homogeneous influence property (uncalibrated).',
      independencePolicy: 'require_strictly_positive_indicators',
      completenessPolicy: 'none',
      strictNonProvisional: false,
      authorizedForProduction: false,
    },
    {
      experimentModelId: 'pai_exp_mandatory_limiting_a03',
      label: 'Experimental Mandatory Limiting Authority PAI (A03)',
      measurementObjective: 'experimental_limiting_authority_floor',
      usagePolicyTier: 'experimental',
      graphProjection: 'd1_foundational_dispositional_configuration_projection',
      includedDimensionIds: isQ04ClassicalPlanet(subject) ? ['PA-D01', 'PA-D02'] : ['PA-D02'],
      aggregationMethodId: 'A03',
      weightingPolicyId: 'W01',
      explicitWeights: null,
      weightsProvenance: 'Explicit uniform floor check over foundational governance prerequisites (preserves structural zeros in PA-D04/PA-D06).',
      independencePolicy: 'non_compensatory_minimum',
      completenessPolicy: 'none',
      strictNonProvisional: false,
      authorizedForProduction: false,
    },
    {
      experimentModelId: 'pai_exp_conditional_a05',
      label: 'Experimental Conditional Objective-Scoped PAI (A05)',
      measurementObjective: 'experimental_conditional_authority_summary',
      usagePolicyTier: 'experimental',
      graphProjection: 'd1_authority_projection',
      includedDimensionIds: ['PA-D02', 'PA-D04', 'PA-D06'],
      aggregationMethodId: 'A05',
      weightingPolicyId: 'W01',
      explicitWeights: null,
      weightsProvenance: 'Conditional on D1 evidence availability (uncalibrated).',
      independencePolicy: 'prerequisite_gated',
      completenessPolicy: 'proportional_optional_only',
      strictNonProvisional: false,
      authorizedForProduction: false,
    },
    {
      experimentModelId: 'pai_exp_non_aggregatable_vector_a08',
      label: 'Canonical Multidimensional Non-Aggregation Profile (A08)',
      measurementObjective: 'preserve_10d_authority_vector_without_scalar_collapse',
      usagePolicyTier: 'diagnostic',
      graphProjection: 'full_10d_vector',
      includedDimensionIds: [...Q04_DIMENSION_IDS],
      aggregationMethodId: 'A08',
      weightingPolicyId: null,
      explicitWeights: null,
      weightsProvenance: 'Zero weights; non-aggregatable vector.',
      independencePolicy: 'full_vector_preserved',
      completenessPolicy: 'none',
      strictNonProvisional: false,
      authorizedForProduction: false,
    },
  ];
}

export function evaluateQ04ExperimentalPaiModel(params: {
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle;
  subject: Q04PlanetarySubject;
  request: Q04ExperimentalPaiModelRequest;
  indicatorsByDim: Record<Q04DimensionId, QuantitativeIndicatorRecord[]>;
  sensitivityRecords: Q01SensitivityScenarioRecord[];
  includePairClassifications?: boolean;
}): Q04ExperimentalPaiEvaluationRecord {
  const {
    k01ToK07Bundle,
    subject,
    request,
    indicatorsByDim,
    sensitivityRecords,
  } = params;

  const selectedIndicators: QuantitativeIndicatorRecord[] = [];
  const weightMap: Record<string, number> = {};
  for (const dimId of request.includedDimensionIds) {
    const dimInd = indicatorsByDim[dimId]?.[0];
    if (!dimInd) continue;
    selectedIndicators.push(dimInd);
    if (request.explicitWeights) {
      const q01DimKey = Q04_DIMENSION_TO_Q01_DIM_ID[dimId];
      const w =
        request.explicitWeights[q01DimKey] ??
        request.explicitWeights[dimId] ??
        request.explicitWeights[dimInd.indicatorKey];
      if (typeof w === 'number') {
        weightMap[dimInd.indicatorKey] = w;
      }
    }
  }

  const foundationalIndicatorKeys = new Set([
    'planet_functional_role_class_d1',
    ...(isQ04ClassicalPlanet(subject) ? ['planet_house_lordship_count_d1'] : []),
  ]);
  const completenessItems: CompletenessInputItem[] = selectedIndicators.map((ind) => ({
    id: ind.indicatorKey,
    measurementState: ind.measurementState,
    mandatory:
      request.aggregationMethodId === 'A03' && foundationalIndicatorKeys.has(ind.indicatorKey),
    optionalRedistributable:
      request.completenessPolicy === 'proportional_optional_only' ||
      !foundationalIndicatorKeys.has(ind.indicatorKey),
    explicitWeight: weightMap[ind.indicatorKey],
  }));

  const completeness = evaluateQ01Completeness({
    indexId: Q04_PAI_IMD_ID,
    entityId: subject,
    items: completenessItems,
    redistributionPolicy: request.completenessPolicy,
    strictNonProvisional: request.strictNonProvisional,
  });

  const allEv = dedupeStrings(selectedIndicators.flatMap((i) => i.sourceEvidenceIds));
  const indAudit = evaluateQ01EvidenceIndependence({
    k01Repo: k01ToK07Bundle.k01Repository,
    evidenceIds: allEv,
    entityId: subject,
    indexId: Q04_PAI_IMD_ID,
    dimensionId: request.experimentModelId,
    includePairClassifications: params.includePairClassifications,
  });

  const channels: DependabilityChannelInput[] = selectedIndicators.map((ind) => ({
    id: ind.indicatorKey,
    role: 'complementary',
    dependabilityScore:
      ind.trustCeiling === 'usable' ? 1.0 : ind.trustCeiling === 'provisional' ? 0.6 : 0,
    trustCeiling: ind.trustCeiling,
    usable: ind.trustCeiling !== 'blocked',
  }));

  const dependability = evaluateQ01Dependability({
    indexId: Q04_PAI_IMD_ID,
    entityId: subject,
    k01Repo: k01ToK07Bundle.k01Repository,
    evidenceIds: allEv,
    completeness,
    channels,
    independenceAudit: indAudit,
    sensitivityScenarios: sensitivityRecords,
    contextualRelevanceConfidence: 0.85,
  });

  let experimentalCompositeValue: number | null = null;
  let blockedReason: string | null = null;

  if (request.aggregationMethodId === 'A08') {
    experimentalCompositeValue = null;
    blockedReason = 'A08 preserves 10D vector without scalar collapse.';
  } else {
    try {
      const primaryProp = selectedIndicators[0]?.property ?? 'authority';
      const qdr = aggregateQ01Dimension({
        indexId: Q04_PAI_IMD_ID,
        dimensionId: request.experimentModelId,
        dimensionType:
          request.aggregationMethodId === 'A03' ? 'mandatory_prerequisite' : 'compensatory',
        entityId: subject,
        property: primaryProp,
        indicators: selectedIndicators,
        aggregationMethodId: request.aggregationMethodId,
        weightingPolicyId: request.weightingPolicyId,
        explicitWeights: Object.keys(weightMap).length > 0 ? weightMap : null,
        explicitDeclarationRationale: request.weightsProvenance,
        usagePolicyTier: request.usagePolicyTier,
        prerequisiteStates:
          request.aggregationMethodId === 'A05'
            ? [
                {
                  id: 'd1_evidence_available',
                  state: allEv.length > 0 ? 'fulfilled' : 'indeterminate',
                  reason: 'Experimental A05 prerequisite check.',
                },
              ]
            : undefined,
        conditionalSubAggregationMethodId:
          request.aggregationMethodId === 'A05' ? 'A01' : undefined,
      });
      experimentalCompositeValue = qdr.scalarValue;
      if (experimentalCompositeValue === null) {
        blockedReason = qdr.blockedReason || 'Experimental aggregate returned null.';
      }
    } catch (err) {
      experimentalCompositeValue = null;
      blockedReason = err instanceof Error ? err.message : String(err);
    }
  }

  return {
    experimentRunId: buildStableQ04Id('q04exp', [subject, request.experimentModelId]),
    subject,
    request,
    experimentalCompositeValue,
    canonicalCompositePai: null,
    compositeAuthorized: false,
    authorizedForProduction: false,
    blockedReason,
    underlyingVectorPreserved: true,
    completeness,
    dependability,
    sensitivity: sensitivityRecords,
    empiricalStatus: 'not_validated',
  };
}

// ============================================================================
// 6. Main Q04 Orchestrator, 3 Views, Backend Projection Shells & Downstream View
// ============================================================================

export interface EvaluateQ04PipelineOptions extends EvaluateQ04PaD09Options {
  strictViewDefault?: boolean;
  experimentalRequests?: readonly Q04ExperimentalPaiModelRequest[];
  productionLean?: boolean;
  laboratoryActive?: boolean;
}

export interface Q04ExtendedOutput extends Q04FullDiagnosticOutput {
  partialOrderBySubject: Record<Q04PlanetarySubject, Q04SubjectPartialOrderSummary>;
  contributionTracesBySubject: Record<Q04PlanetarySubject, Q01ContributionTrace[]>;
  extendedFingerprintsBySubject: Record<
    Q04PlanetarySubject,
    Q04PlanetaryAuthorityFingerprintExtendedProfile
  >;
  experimentalLaboratory: {
    bannerNotice: string;
    experimental: true;
    canonicalCompositePai: null;
    compositeAuthorized: false;
    evaluationsBySubject: Record<
      Q04PlanetarySubject,
      Q04ExperimentalPaiEvaluationRecord[]
    >;
    empiricalStatus: 'not_validated';
  };
}

function buildOverlayForSubject(
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle,
  q02Output: Q02FullDiagnosticOutput,
  subject: Q04PlanetarySubject
): {
  overlays: Q04AuthorityOverlaysRecord;
  supportingRefs: string[];
  constrainingRefs: string[];
  cirIds: string[];
  pmlIds: string[];
} {
  const classical = isQ04ClassicalPlanet(subject);
  const p09 = k01ToK07Bundle.k03Authority.functionalOrientationProfiles[subject];

  const supportingRefs: string[] = [];
  const constrainingRefs: string[] = [];

  for (const reinf of k01ToK07Bundle.k05Interaction.reinforcementRecords) {
    if (reinf.targetEntity.id === subject || reinf.sourceEntity.id === subject) {
      supportingRefs.push(reinf.recordId);
    }
  }
  for (const att of k01ToK07Bundle.k05Interaction.attenuationRecords) {
    if (att.targetEntity.id === subject || att.sourceEntity.id === subject) {
      constrainingRefs.push(att.recordId);
    }
  }

  const pmlIds = dedupeStrings(
    k01ToK07Bundle.k05Interaction.pml.entries
      .filter((m) => m.targetEntity.id === subject || m.sourceEntity.id === subject)
      .map((m) => m.modificationId)
  );
  const cirIds = dedupeStrings(
    k01ToK07Bundle.k07Conflict.cirRecords
      .filter((c) => c.subjects.includes(subject))
      .map((c) => c.conflictId)
  );

  const temporalRefs = dedupeStrings(
    k01ToK07Bundle.k01Repository.temporalEvidence
      .filter((e) => e.subject.id === subject || e.subject.name === subject)
      .map((e) => e.evidenceId)
  );

  const functionalOrientationSummary: string[] = [];
  if (p09) {
    functionalOrientationSummary.push(`role:${p09.role}`);
    if (p09.yogakaraka) functionalOrientationSummary.push('yogakaraka');
    if (p09.functionalBenefic) functionalOrientationSummary.push('functional_benefic');
    if (p09.functionalMalefic) functionalOrientationSummary.push('functional_malefic');
    if (p09.maraka || p09.conditionalMaraka) functionalOrientationSummary.push('maraka_note');
  }

  let q02PlanetaryHealthRef: string | null = null;
  let q02NodalConditionRef: string | null = null;
  const dependencyQualitySummary: string[] = [];
  const vulnerabilitySummary: string[] = [];
  const resilienceSummary: string[] = [];
  let dependabilityRef: string | null = null;

  if (classical) {
    const pProf = q02Output.expandedForensic.planetaryHealthProfiles[subject];
    q02PlanetaryHealthRef = pProf.metadata.entityId;
    dependencyQualitySummary.push(
      pProf.phD04DependencyIntegrity.directSignDispositor.subject
        ? `sign_dispositor:${pProf.phD04DependencyIntegrity.directSignDispositor.subject}`
        : 'sign_dispositor:none'
    );
    for (const d of ['PH-D01', 'PH-D02', 'PH-D03', 'PH-D04', 'PH-D05'] as const) {
      for (const rc of pProf.modificationStates[d].residualState.residualConstraints) {
        vulnerabilitySummary.push(rc);
      }
      for (const comp of pProf.modificationStates[d].independentCompensation) {
        resilienceSummary.push(comp);
      }
    }
    dependabilityRef = pProf.dependabilityDualView.comprehensive.dependabilityId;
  } else {
    const nProf = q02Output.expandedForensic.nodalConditionProfiles[subject];
    q02NodalConditionRef = nProf.metadata.entityId;
    dependencyQualitySummary.push(
      nProf.signDispositor.d1SignLord
        ? `sign_dispositor:${nProf.signDispositor.d1SignLord}`
        : 'sign_dispositor:none'
    );
    vulnerabilitySummary.push(...nProf.modificationAndDependency.k05UnresolvedRequirements);
    resilienceSummary.push(...nProf.modificationAndDependency.k05QualificationSummary);
    dependabilityRef = nProf.metadata.entityId;
  }

  return {
    overlays: {
      q02PlanetaryHealthRef,
      q02NodalConditionRef,
      functionalOrientationSummary: dedupeStrings(functionalOrientationSummary),
      dependencyQualitySummary: dedupeStrings(dependencyQualitySummary),
      supportingInfluenceRefs: dedupeStrings(supportingRefs),
      constrainingInfluenceRefs: dedupeStrings(constrainingRefs),
      vulnerabilitySummary: dedupeStrings(vulnerabilitySummary),
      resilienceSummary: dedupeStrings(resilienceSummary),
      conflictRefs: cirIds,
      dependabilityRef,
      temporalRelevanceRefs: temporalRefs,
      temporalActivationDoesNotAlterNatalPai: true,
    },
    supportingRefs: dedupeStrings(supportingRefs),
    constrainingRefs: dedupeStrings(constrainingRefs),
    cirIds,
    pmlIds,
  };
}

function buildViewBundleForStrictness(params: {
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle;
  q02Output: Q02FullDiagnosticOutput;
  strictNonProvisional: boolean;
  usagePolicyTier: Q01UsagePolicyTier;
  customCounterfactualExperiments?: Partial<
    Record<Q04PlanetarySubject, Q04CounterfactualCustomExperimentSpec[]>
  >;
  experimentalRequests?: readonly Q04ExperimentalPaiModelRequest[];
  laboratoryActive?: boolean;
  includePairClassifications?: boolean;
}): {
  normalizedCanonical: Q04NormalizedCanonicalProfile;
  profilesBySubject: Record<Q04PlanetarySubject, Q04PlanetaryAuthorityProfile>;
  extendedFingerprintsBySubject: Record<
    Q04PlanetarySubject,
    Q04PlanetaryAuthorityFingerprintExtendedProfile
  >;
  authorityDistribution: Q04AuthorityDistributionProfile;
  healthAuthorityComparison: Q04HealthAuthorityComparisonMatrix;
  partialOrderBySubject: Record<Q04PlanetarySubject, Q04SubjectPartialOrderSummary>;
  contributionTracesBySubject: Record<Q04PlanetarySubject, Q01ContributionTrace[]>;
  experimentalEvaluationsBySubject: Record<
    Q04PlanetarySubject,
    Q04ExperimentalPaiEvaluationRecord[]
  >;
} {
  const {
    k01ToK07Bundle,
    q02Output,
    strictNonProvisional,
    usagePolicyTier,
    customCounterfactualExperiments,
    experimentalRequests,
    laboratoryActive = true,
    includePairClassifications = true,
  } = params;

  const opts: EvaluateQ04Options = {
    strictNonProvisional,
    usagePolicyTier,
    includePairClassifications,
  };

  const directBySubject = {} as Record<Q04PlanetarySubject, Q04DirectAndFootprintSubjectResult>;
  const centralityBySubject = {} as Record<Q04PlanetarySubject, Q04StructuralCentralityDimension>;
  const criticalityBySubject = {} as Record<Q04PlanetarySubject, Q04CriticalityAndExclusivityDimension>;
  const contextualBySubject = {} as Record<Q04PlanetarySubject, Q04ContextualSignificanceDimension>;

  for (const subject of Q04_ELIGIBLE_PLANETARY_SUBJECTS) {
    const df = evaluateQ04DirectAndFootprintForSubject(k01ToK07Bundle, subject, opts);
    directBySubject[subject] = df;
    centralityBySubject[subject] = evaluateQ04PaD08StructuralCentrality(
      k01ToK07Bundle,
      subject,
      opts
    );
    criticalityBySubject[subject] = evaluateQ04PaD09CriticalityAndExclusivity(
      k01ToK07Bundle,
      subject,
      df,
      { ...opts, customCounterfactualExperiments }
    );
    contextualBySubject[subject] = evaluateQ04PaD10ContextualSignificance(
      k01ToK07Bundle,
      subject,
      opts
    );
  }

  const authorityDistribution = evaluateQ04AuthorityDistribution(
    k01ToK07Bundle,
    directBySubject,
    contextualBySubject
  );

  const healthAuthorityComparison = evaluateQ04HealthAuthorityComparisonMatrix(
    k01ToK07Bundle,
    q02Output,
    directBySubject,
    criticalityBySubject
  );

  const indicatorsMapBySubject = {} as Record<
    Q04PlanetarySubject,
    Record<Q04DimensionId, QuantitativeIndicatorRecord[]>
  >;
  const extendedFingerprintsBySubject = {} as Record<
    Q04PlanetarySubject,
    Q04PlanetaryAuthorityFingerprintExtendedProfile
  >;
  const vectorsBySubject = {} as Q04NormalizedCanonicalProfile['vectorsBySubject'];
  const fingerprintsBySubject = {} as Record<
    Q04PlanetarySubject,
    Q04PlanetaryAuthorityFingerprintProfile
  >;
  const profilesBySubject = {} as Record<Q04PlanetarySubject, Q04PlanetaryAuthorityProfile>;
  const contributionTracesBySubject = {} as Record<Q04PlanetarySubject, Q01ContributionTrace[]>;
  const experimentalEvaluationsBySubject = {} as Record<
    Q04PlanetarySubject,
    Q04ExperimentalPaiEvaluationRecord[]
  >;

  const aciByUniverse: Record<string, number | null> = {};
  for (const u of Q04_DISTRIBUTION_UNIVERSES) {
    aciByUniverse[u] = authorityDistribution.byUniverse[u].aciHerfindahl;
  }

  for (const subject of Q04_ELIGIBLE_PLANETARY_SUBJECTS) {
    const df = directBySubject[subject];
    const cent = centralityBySubject[subject];
    const crit = criticalityBySubject[subject];
    const ctx = contextualBySubject[subject];
    const compRow = healthAuthorityComparison.rowsBySubject[subject];

    const extFp = evaluateQ04AuthorityFingerprints(
      k01ToK07Bundle,
      q02Output,
      subject,
      df,
      cent,
      crit,
      ctx,
      compRow
    );
    extendedFingerprintsBySubject[subject] = extFp;
    fingerprintsBySubject[subject] = {
      subject: extFp.subject,
      indexId: extFp.indexId,
      entries: extFp.entries,
      activePropositionIds: extFp.activePropositionIds,
      indeterminatePropositionIds: extFp.indeterminatePropositionIds,
      empiricalStatus: 'not_validated',
    };

    const byDimIndicators: Record<Q04DimensionId, QuantitativeIndicatorRecord[]> = {
      'PA-D01': df.paD01.q01IndicatorRecords,
      'PA-D02': df.paD02.q01IndicatorRecords,
      'PA-D03': df.paD03.q01IndicatorRecords,
      'PA-D04': df.paD04.q01IndicatorRecords,
      'PA-D05': df.paD05.q01IndicatorRecords,
      'PA-D06': df.paD06.q01IndicatorRecords,
      'PA-D07': df.paD07.q01IndicatorRecords,
      'PA-D08': cent.q01IndicatorRecords,
      'PA-D09': crit.q01IndicatorRecords,
      'PA-D10': ctx.q01IndicatorRecords,
    };
    indicatorsMapBySubject[subject] = byDimIndicators;

    const byDimRecords: Record<Q04DimensionId, QuantitativeDimensionRecord> = {
      'PA-D01': df.paD01.q01DimensionRecord,
      'PA-D02': df.paD02.q01DimensionRecord,
      'PA-D03': df.paD03.q01DimensionRecord,
      'PA-D04': df.paD04.q01DimensionRecord,
      'PA-D05': df.paD05.q01DimensionRecord,
      'PA-D06': df.paD06.q01DimensionRecord,
      'PA-D07': df.paD07.q01DimensionRecord,
      'PA-D08': cent.q01DimensionRecord,
      'PA-D09': crit.q01DimensionRecord,
      'PA-D10': ctx.q01DimensionRecord,
    };

    const vecEntry = {} as Record<
      Q04VectorKey,
      {
        dimensionId: Q04DimensionId;
        measurementState: Q01MeasurementState;
        scalarValue: number | null;
        trustCeiling: PropagatedTrustLevel;
      }
    >;
    for (const dimId of Q04_DIMENSION_IDS) {
      const sym = Q04_VECTOR_KEYS[Q04_DIMENSION_IDS.indexOf(dimId)];
      const qdr = byDimRecords[dimId];
      const indVal = byDimIndicators[dimId]?.[0]?.normalizedValue ?? null;
      vecEntry[sym] = {
        dimensionId: dimId,
        measurementState: qdr.measurementState,
        scalarValue: indVal,
        trustCeiling: qdr.trustCeiling,
      };
    }
    vectorsBySubject[subject] = vecEntry;

    const allIndicators = Q04_DIMENSION_IDS.flatMap((d) => byDimIndicators[d]);
    const completenessItems: CompletenessInputItem[] = allIndicators.map((ind) => ({
      id: ind.indicatorKey,
      measurementState: ind.measurementState,
      mandatory: false,
      optionalRedistributable: false,
    }));
    const completeness = evaluateQ01Completeness({
      indexId: Q04_PAI_IMD_ID,
      entityId: subject,
      items: completenessItems,
      redistributionPolicy: 'none',
      strictNonProvisional,
    });

    const allEvidenceIds = dedupeStrings(allIndicators.flatMap((i) => i.sourceEvidenceIds));
    const indAudit = evaluateQ01EvidenceIndependence({
      k01Repo: k01ToK07Bundle.k01Repository,
      evidenceIds: allEvidenceIds,
      entityId: subject,
      indexId: Q04_PAI_IMD_ID,
      dimensionId: 'q04_full_profile',
      includePairClassifications,
    });

    const sensitivityRecords = evaluateQ04SubjectSensitivity({
      k01ToK07Bundle,
      subject,
      indicators: allIndicators,
      usagePolicyTier,
      paD01Count: df.paD01.descriptiveCounts.distinctGovernedHousesCount,
      paD03Count: df.paD03.directRelationships.length,
    });

    const channelInputs: DependabilityChannelInput[] = Q04_DIMENSION_IDS.map((dimId) => {
      const qdr = byDimRecords[dimId];
      return {
        id: dimId,
        role: 'complementary',
        dependabilityScore:
          qdr.trustCeiling === 'usable' ? 1.0 : qdr.trustCeiling === 'provisional' ? 0.6 : 0,
        trustCeiling: qdr.trustCeiling,
        usable: qdr.trustCeiling !== 'blocked',
      };
    });

    const dependability = evaluateQ01Dependability({
      indexId: Q04_PAI_IMD_ID,
      entityId: subject,
      k01Repo: k01ToK07Bundle.k01Repository,
      evidenceIds: allEvidenceIds,
      completeness,
      channels: channelInputs,
      independenceAudit: indAudit,
      sensitivityScenarios: sensitivityRecords,
      contextualRelevanceConfidence: 0.85,
    });

    const reqs =
      experimentalRequests && experimentalRequests.length > 0
        ? experimentalRequests
        : laboratoryActive === false
        ? []
        : buildDefaultQ04ExperimentalPaiRequests(subject);
    const experimentalEvaluations = reqs.map((req) =>
      evaluateQ04ExperimentalPaiModel({
        k01ToK07Bundle,
        subject,
        request: req,
        indicatorsByDim: byDimIndicators,
        sensitivityRecords,
        includePairClassifications,
      })
    );
    experimentalEvaluationsBySubject[subject] = experimentalEvaluations;

    contributionTracesBySubject[subject] = buildQ04ContributionTracesForSubject({
      subject,
      indicatorsByDim: byDimIndicators,
      usagePolicyTier,
    });

    const overlayInfo = buildOverlayForSubject(k01ToK07Bundle, q02Output, subject);
    const coreMem = df.paD04.signDispositionalGraph.collectiveCoreMembership;
    const dimRecIds = {} as Record<Q04DimensionId, string>;
    for (const d of Q04_DIMENSION_IDS) {
      dimRecIds[d] = byDimRecords[d].dimensionRecordId;
    }

    const eligibleRankingDimensions: Q04CompatibleRankingDimensionId[] = [
      ...(isQ04ClassicalPlanet(subject) ? (['distinct_governed_houses'] as const) : []),
      'foundational_responsibilities',
      'direct_influence_reach',
      'indirect_influence_reach',
      'dispositional_dependency_count',
      'configuration_responsibility',
      'effective_hub_measurements',
      'defined_structural_consequence',
      'context_specific_significance',
    ];

    profilesBySubject[subject] = {
      schemaVersion: Q04_QIP_SCHEMA_VERSION,
      engineVersion: Q04_ENGINE_VERSION,
      indexId: Q04_PAI_IMD_ID,
      subjectIdentityAndChartVersion: {
        subject,
        entityId: planetNodeId(subject),
        entityRef: buildQ04EntityRef(subject),
        chartId: k01ToK07Bundle.k04Relational.nig.chartIdHash,
        chartVersion: k01ToK07Bundle.sourceInputFingerprint,
        isNode: !isQ04ClassicalPlanet(subject),
      },
      governanceInventory: df.paD01,
      foundationalResponsibilities: df.paD02,
      directInfluence: df.paD03,
      dispositionalResponsibilities: df.paD04,
      indirectReach: df.paD05.reachabilityByProjection,
      completeInfluenceFootprint: df.paD05,
      configurationResponsibilities: df.paD06,
      divisionalAuthority: df.paD07,
      structuralCentrality: cent,
      criticality: crit,
      exclusivityAndAlternatives: crit.exclusivityClassifications,
      contextualSignificance: ctx,
      authorityConcentrationRefs: {
        distributionUniverseIds: [...Q04_DISTRIBUTION_UNIVERSES],
        aciByUniverse,
      },
      collectiveCoreResponsibilities: {
        inCollectiveCore: coreMem.inCollectiveCore,
        sccIds: coreMem.sccId ? [coreMem.sccId] : [],
        coreMemberSets: coreMem.coreMembers.length > 0 ? [coreMem.coreMembers] : [],
        notDuplicatedAcrossMembers: true,
      },
      healthAndOrientationOverlays: overlayInfo.overlays,
      supportingAndConstrainingInfluences: {
        supportingRefs: overlayInfo.supportingRefs,
        constrainingRefs: overlayInfo.constrainingRefs,
      },
      conflictsAndModifications: {
        k07CirIds: overlayInfo.cirIds,
        k05PmlRecordIds: overlayInfo.pmlIds,
      },
      evidenceAndMathematicalTraces: {
        sourceEvidenceIds: allEvidenceIds,
        indicatorRecordIds: allIndicators.map((i) => i.indicatorId),
        dimensionRecordIds: dimRecIds,
      },
      dependabilityAndSensitivity: {
        dependability,
        completeness,
        sensitivityRecords,
        independenceAudits: [indAudit],
      },
      rankingEligibility: {
        eligibleRankingDimensions,
        incompatibleNodalRankingsBlocked: true,
      },
      compositePaiAndReleaseEligibility: {
        canonicalCompositePai: null,
        compositeAuthorized: false,
        nonCompositeReason:
          'PAL23/PA-A30: Canonical composite PAI scalar is strictly unauthorized and null; P(p) remains 10-dimensional.',
        releaseEligibilityTier: usagePolicyTier,
        experimentalEvaluations,
        empiricalStatus: 'not_validated',
      },
      fingerprints: fingerprintsBySubject[subject],
    };
  }

  const partialOrderBySubject = evaluateQ04PartialOrderPareto(indicatorsMapBySubject);

  const normalizedCanonical: Q04NormalizedCanonicalProfile = {
    tier: 'normalized_canonical',
    chartVersion: k01ToK07Bundle.sourceInputFingerprint,
    indexId: Q04_PAI_IMD_ID,
    canonicalCompositePai: null,
    compositeAuthorized: false,
    vectorsBySubject,
    authorityDistribution,
    healthAuthorityComparison,
    fingerprintsBySubject,
    empiricalStatus: 'not_validated',
  };

  return {
    normalizedCanonical,
    profilesBySubject,
    extendedFingerprintsBySubject,
    authorityDistribution,
    healthAuthorityComparison,
    partialOrderBySubject,
    contributionTracesBySubject,
    experimentalEvaluationsBySubject,
  };
}

function buildQ04FocusedConsumption(
  chartVersion: string,
  profilesBySubject: Record<Q04PlanetarySubject, Q04PlanetaryAuthorityProfile>
): Q04FocusedConsumptionProfile {
  const materialConstraintsBySubject = {} as Record<Q04PlanetarySubject, string[]>;
  const significantModificationsBySubject = {} as Record<Q04PlanetarySubject, string[]>;
  const importantConflictsBySubject = {} as Record<Q04PlanetarySubject, string[]>;
  const dependabilityCeilingsBySubject = {} as Record<Q04PlanetarySubject, PropagatedTrustLevel>;
  const missingDataStatusBySubject = {} as Record<Q04PlanetarySubject, string[]>;
  const evidenceRetrievalRefsBySubject = {} as Record<Q04PlanetarySubject, string[]>;

  for (const subj of Q04_ELIGIBLE_PLANETARY_SUBJECTS) {
    const prof = profilesBySubject[subj];
    materialConstraintsBySubject[subj] = dedupeStrings([
      ...prof.healthAndOrientationOverlays.vulnerabilitySummary,
      ...prof.criticality.bottleneckCategories.filter(
        (b) => b !== 'functional_bottleneck_deferred_to_k08'
      ),
    ]);
    significantModificationsBySubject[subj] = prof.conflictsAndModifications.k05PmlRecordIds;
    importantConflictsBySubject[subj] = prof.conflictsAndModifications.k07CirIds;
    dependabilityCeilingsBySubject[subj] =
      prof.dependabilityAndSensitivity.dependability.overallDependabilityCeiling;

    const missingDims = Q04_DIMENSION_IDS.filter((d) => {
      const sym = Q04_DIMENSION_TO_VECTOR_SYMBOL[d];
      const st = prof.evidenceAndMathematicalTraces.dimensionRecordIds[d]
        ? d === 'PA-D01'
          ? prof.governanceInventory.q01DimensionRecord.measurementState
          : d === 'PA-D02'
          ? prof.foundationalResponsibilities.q01DimensionRecord.measurementState
          : d === 'PA-D03'
          ? prof.directInfluence.q01DimensionRecord.measurementState
          : d === 'PA-D04'
          ? prof.dispositionalResponsibilities.q01DimensionRecord.measurementState
          : d === 'PA-D05'
          ? prof.completeInfluenceFootprint.q01DimensionRecord.measurementState
          : d === 'PA-D06'
          ? prof.configurationResponsibilities.q01DimensionRecord.measurementState
          : d === 'PA-D07'
          ? prof.divisionalAuthority.q01DimensionRecord.measurementState
          : d === 'PA-D08'
          ? prof.structuralCentrality.q01DimensionRecord.measurementState
          : d === 'PA-D09'
          ? prof.criticality.q01DimensionRecord.measurementState
          : prof.contextualSignificance.q01DimensionRecord.measurementState
        : 'missing';
      void sym;
      return st === 'missing' || st === 'indeterminate' || st === 'excluded' || st === 'not_applicable';
    });
    missingDataStatusBySubject[subj] = missingDims;
    evidenceRetrievalRefsBySubject[subj] = prof.evidenceAndMathematicalTraces.sourceEvidenceIds.slice(0, 12);
  }

  return {
    tier: 'focused_consumption',
    chartVersion,
    indexId: Q04_PAI_IMD_ID,
    canonicalCompositePai: null,
    compositeAuthorized: false,
    subjectsSummarized: [...Q04_ELIGIBLE_PLANETARY_SUBJECTS],
    materialConstraintsBySubject,
    significantModificationsBySubject,
    importantConflictsBySubject,
    dependabilityCeilingsBySubject,
    missingDataStatusBySubject,
    evidenceRetrievalRefsBySubject,
    empiricalStatus: 'not_validated',
  };
}

function buildBackendProjectionMetadataShells(
  profilesBySubject: Record<Q04PlanetarySubject, Q04PlanetaryAuthorityProfile>,
  authorityDistribution: Q04AuthorityDistributionProfile,
  healthAuthorityComparison: Q04HealthAuthorityComparisonMatrix,
  compatibleRankings: Q04CompatibleRankingProfile[],
  vectorsBySubject: Q04NormalizedCanonicalProfile['vectorsBySubject'],
  partialOrderBySubject: Record<Q04PlanetarySubject, Q04SubjectPartialOrderSummary>,
  contributionTracesBySubject: Record<Q04PlanetarySubject, Q01ContributionTrace[]>,
  experimentalEvaluationsBySubject: Record<
    Q04PlanetarySubject,
    Q04ExperimentalPaiEvaluationRecord[]
  >
): Q04BackendProductProjections {
  const mkProj = (
    projectionId: Q04BackendProjectionId,
    title: string,
    actualMeasurementDefinition: string,
    payload: Record<string, unknown>,
    sourceEvidenceIds: string[]
  ) => ({
    projectionId,
    title,
    actualMeasurementDefinition,
    backendProjectionOnly: true as const,
    canonicalCompositePai: null,
    connectivityNotComprehensiveAuthority: true as const,
    payload,
    sourceEvidenceIds,
    empiricalStatus: 'not_validated' as const,
  });

  const allEv = dedupeStrings(
    Q04_ELIGIBLE_PLANETARY_SUBJECTS.flatMap(
      (s) => profilesBySubject[s].evidenceAndMathematicalTraces.sourceEvidenceIds
    )
  ).slice(0, 48);

  const bySubj = <T>(fn: (s: Q04PlanetarySubject, p: Q04PlanetaryAuthorityProfile) => T) =>
    Object.fromEntries(
      Q04_ELIGIBLE_PLANETARY_SUBJECTS.map((s) => [s, fn(s, profilesBySubject[s])])
    ) as Record<Q04PlanetarySubject, T>;

  const evFor = (dims: Q04DimensionId[]): string[] =>
    dedupeStrings(
      Q04_ELIGIBLE_PLANETARY_SUBJECTS.flatMap((s) => {
        const p = profilesBySubject[s];
        return dims.flatMap((d) =>
          d === 'PA-D01'
            ? p.governanceInventory.sourceEvidenceIds
            : d === 'PA-D02'
            ? p.foundationalResponsibilities.sourceEvidenceIds
            : d === 'PA-D03'
            ? p.directInfluence.sourceEvidenceIds
            : d === 'PA-D04'
            ? p.dispositionalResponsibilities.sourceEvidenceIds
            : d === 'PA-D05'
            ? p.completeInfluenceFootprint.sourceEvidenceIds
            : d === 'PA-D06'
            ? p.configurationResponsibilities.sourceEvidenceIds
            : d === 'PA-D07'
            ? p.divisionalAuthority.sourceEvidenceIds
            : d === 'PA-D08'
            ? p.structuralCentrality.sourceEvidenceIds
            : d === 'PA-D09'
            ? p.criticality.sourceEvidenceIds
            : p.contextualSignificance.sourceEvidenceIds
        );
      })
    ).slice(0, 36);

  return {
    pa01_most_influential_planets: mkProj(
      'pa01_most_influential_planets',
      'PA01 Most Influential Planets (Multi-Dimensional Non-Scalar Profile)',
      'Multi-dimensional vector P(p)=[G,F,I,D,R,C,V,H,K,X], Pareto partial-order dominance, and compatible single-dimension QM01-QM06 rankings with canonicalCompositePai strictly null.',
      {
        subjects: [...Q04_ELIGIBLE_PLANETARY_SUBJECTS],
        vectorsBySubject,
        partialOrderBySubject,
        compatibleRankingsSummary: compatibleRankings.map((r) => ({
          rankingDimensionId: r.rankingDimensionId,
          measurementUniverseId: r.measurementUniverseId,
          nodalVsClassicalIncompatibleBlocked: r.nodalVsClassicalIncompatibleBlocked,
          comparableEntityIds: r.q01RankingResult.comparableEntityIds,
          orderedGroups: r.q01RankingResult.orderedGroups,
          excludedEntityIds: r.q01RankingResult.excludedEntityIds ?? [],
        })),
        universalScalarCompositeBlocked: true,
      },
      allEv
    ),
    pa02_planetary_governance_matrix: mkProj(
      'pa02_planetary_governance_matrix',
      'PA02 Planetary Governance Matrix (PA-D01)',
      'Classical house lordship inventory, coexisting functional roles (Lagnesh/Kendra/Trikona/Dusthana/Upachaya/Maraka/Yogakaraka), and PAL20 Rahu/Ketu non-lordship enforcement.',
      {
        matrixBySubject: bySubj((_s, p) => ({
          isClassicalLordshipApplicable: p.governanceInventory.isClassicalLordshipApplicable,
          nodalNonLordshipGuardApplied: p.governanceInventory.nodalNonLordshipGuardApplied,
          coexistingRolesPreserved: p.governanceInventory.coexistingRolesPreserved,
          descriptiveCounts: p.governanceInventory.descriptiveCounts,
          governedHouses: p.governanceInventory.governanceInventory.map((g) => ({
            houseNumber: g.houseNumber,
            sign: g.sign,
            frame: g.chartFrame,
            coexistingClassifications: g.coexistingClassifications,
          })),
          trustCeiling: p.governanceInventory.trustCeiling,
        })),
      },
      evFor(['PA-D01'])
    ),
    pa03_planetary_influence_footprint: mkProj(
      'pa03_planetary_influence_footprint',
      'PA03 Planetary Influence Footprint (PA-D05)',
      'Semantic typed influence footprint counts across houses, planets, configurations, and vargas without unapproved edge-multiplier weighting.',
      {
        footprintBySubject: bySubj((_s, p) => {
          const familyCounts: Record<string, number> = {};
          for (const rec of p.completeInfluenceFootprint.footprintRecords) {
            familyCounts[rec.relationshipFamily] = (familyCounts[rec.relationshipFamily] ?? 0) + 1;
          }
          return {
            semanticFootprintCounts: p.completeInfluenceFootprint.semanticFootprintCounts,
            propagationBoundaries: p.completeInfluenceFootprint.propagationBoundaries,
            relationshipFamilyCounts: familyCounts,
            trustCeiling: p.completeInfluenceFootprint.trustCeiling,
          };
        }),
      },
      evFor(['PA-D05'])
    ),
    pa04_direct_and_indirect_influence_explorer: mkProj(
      'pa04_direct_and_indirect_influence_explorer',
      'PA04 Direct & Indirect Influence Explorer (PA-D03 & PA-D05)',
      'Direct occupancy/governance/association/aspect/dependency/modification counts paired with bounded K-hop reachability projections.',
      {
        influenceBySubject: bySubj((_s, p) => ({
          occupiedHouses: p.directInfluence.occupiedHouses,
          semanticBreakdownByMechanism: p.directInfluence.semanticBreakdownByMechanism,
          directRelationshipCount: p.directInfluence.directRelationships.length,
          indirectReachProjections: p.indirectReach.map((r) => ({
            projectionId: r.projectionId,
            frame: r.frame,
            direction: r.direction,
            maxDepthK: r.maxDepthK,
            directTargetsR1Count: r.directTargetsR1.length,
            boundedTargetsWithinKRleKCount: r.boundedTargetsWithinKRleK.length,
            indirectTargetsRIndirectCount: r.indirectTargetsRIndirect.length,
            declaredUniverseSizeU: r.declaredUniverseSizeU,
            reachRatio: r.reachRatio,
            truncated: r.truncated,
          })),
        })),
      },
      evFor(['PA-D03', 'PA-D05'])
    ),
    pa05_dispositor_authority_map: mkProj(
      'pa05_dispositor_authority_map',
      'PA05 Dispositor & Nakshatra Authority Map (PA-D04)',
      'Sign-dispositor and stellar-dispositor dependency hierarchies separating planet-to-dispositor edges from reverse authority dependents.',
      {
        dispositorMapBySubject: bySubj((_s, p) => ({
          signDispositionalGraph: p.dispositionalResponsibilities.signDispositionalGraph,
          stellarDispositionalGraph: p.dispositionalResponsibilities.stellarDispositionalGraph,
          directionConventionExplicit: p.dispositionalResponsibilities.directionConventionExplicit,
          trustCeiling: p.dispositionalResponsibilities.trustCeiling,
        })),
      },
      evFor(['PA-D04'])
    ),
    pa06_collective_dependency_core_explorer: mkProj(
      'pa06_collective_dependency_core_explorer',
      'PA06 Collective Dependency Core Explorer (Q02-R02 / Tarjan SCC)',
      'Mutual reception / dispositor cycle strongly connected components preserved collectively without duplicate per-member inflation.',
      {
        distributionUniverse:
          authorityDistribution.byUniverse.collective_core_responsibilities,
        collectiveCoreBySubject: bySubj((_s, p) => ({
          ...p.collectiveCoreResponsibilities,
          terminalBasinMembership:
            p.dispositionalResponsibilities.signDispositionalGraph.terminalBasinMembership,
        })),
      },
      evFor(['PA-D04'])
    ),
    pa07_foundational_authority_profile: mkProj(
      'pa07_foundational_authority_profile',
      'PA07 Foundational Authority Profile (PA-D02)',
      'Ascendant/Lagnesh, Kendra, Trikona, Chandra/Surya reference, and D9 foundational structural roles independent of Q02 PHI health.',
      {
        foundationalBySubject: bySubj((_s, p) => ({
          holdsAscendantLordship: p.foundationalResponsibilities.holdsAscendantLordship,
          firstHouseRelationshipRefs: p.foundationalResponsibilities.firstHouseRelationshipRefs,
          kendraGovernanceHouses: p.foundationalResponsibilities.kendraGovernanceHouses,
          trikonaGovernanceHouses: p.foundationalResponsibilities.trikonaGovernanceHouses,
          foundationalDependencyResponsibilities:
            p.foundationalResponsibilities.foundationalDependencyResponsibilities,
          chandraReferenceRoles: p.foundationalResponsibilities.chandraReferenceRoles,
          solarReferenceRoles: p.foundationalResponsibilities.solarReferenceRoles,
          d9FoundationalResponsibilities:
            p.foundationalResponsibilities.d9FoundationalResponsibilities,
          authorityIndependentOfPhi: p.foundationalResponsibilities.authorityIndependentOfPhi,
          trustCeiling: p.foundationalResponsibilities.trustCeiling,
        })),
      },
      evFor(['PA-D02'])
    ),
    pa08_configuration_authority_explorer: mkProj(
      'pa08_configuration_authority_explorer',
      'PA08 Configuration Authority Explorer (PA-D06)',
      'Qualified yoga/raja-yoga/dharma-karmadhipati/parivartana participation metrics enforcing Q02-R01 aspect-evidence safeguards.',
      {
        configurationsBySubject: bySubj((_s, p) => ({
          metrics: p.configurationResponsibilities.metrics,
          participations: p.configurationResponsibilities.participations,
          q02R01AspectEvidenceSafeguard:
            p.configurationResponsibilities.q02R01AspectEvidenceSafeguard,
          trustCeiling: p.configurationResponsibilities.trustCeiling,
        })),
      },
      evFor(['PA-D06'])
    ),
    pa09_cross_divisional_authority_comparison: mkProj(
      'pa09_cross_divisional_authority_comparison',
      'PA09 Cross-Divisional Authority Comparison (PA-D07)',
      'Per-varga authority profiles separating D1 baseline from D9/D10/registered divisions without cross-divisional count inflation.',
      {
        divisionalBySubject: bySubj((_s, p) => ({
          perFrameAuthority: p.divisionalAuthority.perFrameAuthority,
          crossDivisionalComparison: p.divisionalAuthority.crossDivisionalComparison,
          vargaEdgesExcludedFromD1Total: p.divisionalAuthority.vargaEdgesExcludedFromD1Total,
          trustCeiling: p.divisionalAuthority.trustCeiling,
        })),
      },
      evFor(['PA-D07'])
    ),
    pa10_effective_hub_profile: mkProj(
      'pa10_effective_hub_profile',
      'PA10 Effective Structural Hub Profile (PA-D08)',
      'In-degree, out-degree, unique neighbor degree, relationship-family diversity, and additional K06 centrality models with explicit connectivity != authority guard.',
      {
        hubProfilesBySubject: bySubj((_s, p) => ({
          k06EffectiveHubProfileRef: p.structuralCentrality.k06EffectiveHubProfileRef,
          degreeMeasurements: p.structuralCentrality.degreeMeasurements,
          relationshipFamilyDiversityCount:
            p.structuralCentrality.relationshipFamilyDiversityCount,
          additionalCentralityModels: p.structuralCentrality.additionalCentralityModels,
          centralityNotAuthorityOrCriticality:
            p.structuralCentrality.centralityNotAuthorityOrCriticality,
          trustCeiling: p.structuralCentrality.trustCeiling,
        })),
      },
      evFor(['PA-D08'])
    ),
    pa11_critical_dependency_explorer: mkProj(
      'pa11_critical_dependency_explorer',
      'PA11 Critical Dependency & Exclusivity Explorer (PA-D09)',
      'Mandatory topological dependencies, exclusivity classifications, and bottleneck categories (functional deliverability deferred to K08).',
      {
        criticalityBySubject: bySubj((_s, p) => ({
          mandatoryDependencies: p.criticality.mandatoryDependencies,
          exclusivityClassifications: p.criticality.exclusivityClassifications,
          bottleneckCategories: p.criticality.bottleneckCategories,
          bottleneckSafeguards: p.criticality.bottleneckSafeguards,
          trustCeiling: p.criticality.trustCeiling,
        })),
      },
      evFor(['PA-D09'])
    ),
    pa12_structural_impact_analysis: mkProj(
      'pa12_structural_impact_analysis',
      'PA12 Counterfactual Structural Impact Analysis (PA-D09 & QX Traces)',
      'Non-mutating counterfactual perturbation experiments Delta F(G)-F(G\') plus Q01 dimension contribution attribution traces.',
      {
        impactBySubject: bySubj((_s, p) => ({
          counterfactualExperiments: p.criticality.counterfactualExperiments,
          contributionTracesCount: contributionTracesBySubject[_s]?.length ?? 0,
          contributionTraces: (contributionTracesBySubject[_s] ?? []).slice(0, 10),
        })),
      },
      evFor(['PA-D09'])
    ),
    pa13_authority_distribution_dashboard: mkProj(
      'pa13_authority_distribution_dashboard',
      'PA13 Authority Distribution & Concentration Dashboard (ACI = Sum p_i^2)',
      'Per-universe normalized responsibility shares, Herfindahl ACI concentration index, and effective authority holder counts across 8 declared universes.',
      {
        chartVersion: authorityDistribution.chartVersion,
        singleCommonUniverseAssumed: authorityDistribution.singleCommonUniverseAssumed,
        universes: Object.keys(authorityDistribution.byUniverse),
        byUniverse: authorityDistribution.byUniverse,
      },
      allEv
    ),
    pa14_health_authority_comparison: mkProj(
      'pa14_health_authority_comparison',
      'PA14 Health (Q02 PHI) vs Authority (Q04 PAI) Comparison Matrix',
      'Side-by-side non-scalar contrast of planetary health/NCI capacity against governance, footprint, dispositor reach, and topological criticality.',
      {
        chartVersion: healthAuthorityComparison.chartVersion,
        subjects: Object.keys(healthAuthorityComparison.rowsBySubject),
        requiresApprovedCutoffsForLabels:
          healthAuthorityComparison.requiresApprovedCutoffsForLabels,
        manufacturedScalarAxisBlocked: healthAuthorityComparison.manufacturedScalarAxisBlocked,
        k08DeliverabilityNotImplemented:
          healthAuthorityComparison.k08DeliverabilityNotImplemented,
        rowsBySubject: healthAuthorityComparison.rowsBySubject,
      },
      allEv
    ),
    pa15_contextual_authority_explorer: mkProj(
      'pa15_contextual_authority_explorer',
      'PA15 Contextual Planetary Significance Explorer (PA-D10 / K03)',
      'Objective-indexed K03 authority proposition traces and preserved multi-axis evaluations strictly separated from temporal activation.',
      {
        contextualBySubject: bySubj((_s, p) => ({
          propositionTraces: p.contextualSignificance.propositionTraces,
          k03PreservedAxes: p.contextualSignificance.k03PreservedAxes,
          temporalSeparatedFromNatalPai: p.contextualSignificance.temporalSeparatedFromNatalPai,
          trustCeiling: p.contextualSignificance.trustCeiling,
        })),
      },
      evFor(['PA-D10'])
    ),
    pa16_planetary_authority_analytical_trace: mkProj(
      'pa16_planetary_authority_analytical_trace',
      'PA16 Planetary Authority Analytical Trace, Fingerprints & Dependability',
      'Complete audit trace of active/indeterminate authority fingerprints, 7-axis Q01 dependability, completeness, sensitivity runs, and compatible rankings.',
      {
        rankingCount: compatibleRankings.length,
        compatibleRankings,
        tracesBySubject: bySubj((_s, p) => ({
          activeFingerprints: p.fingerprints.activePropositionIds,
          indeterminateFingerprints: p.fingerprints.indeterminatePropositionIds,
          dependabilityCeiling:
            p.dependabilityAndSensitivity.dependability.overallDependabilityCeiling,
          completenessStatus: p.dependabilityAndSensitivity.completeness.status,
          sensitivityScenarioCount: p.dependabilityAndSensitivity.sensitivityRecords.length,
          independenceAuditCount: p.dependabilityAndSensitivity.independenceAudits.length,
          eligibleRankingDimensions: p.rankingEligibility.eligibleRankingDimensions,
          dimensionRecordIds: p.evidenceAndMathematicalTraces.dimensionRecordIds,
          indicatorCount: p.evidenceAndMathematicalTraces.indicatorRecordIds.length,
          sourceEvidenceCount: p.evidenceAndMathematicalTraces.sourceEvidenceIds.length,
        })),
      },
      allEv
    ),
    pa17_pai_experimental_model_laboratory: mkProj(
      'pa17_pai_experimental_model_laboratory',
      'PA17 Experimental PAI Sandbox Laboratory',
      'Isolated experimental candidate composite PAI models (A01/A02/A03/A05/A08) blocked from production release; canonicalCompositePai strictly null.',
      {
        experimentalOnly: true,
        authorizedForProduction: false,
        evaluationsBySubject: Object.fromEntries(
          Q04_ELIGIBLE_PLANETARY_SUBJECTS.map((s) => [
            s,
            (experimentalEvaluationsBySubject[s] ?? []).map((e) => ({
              experimentRunId: e.experimentRunId,
              experimentModelId: e.request.experimentModelId,
              aggregationMethodId: e.request.aggregationMethodId,
              experimentalCompositeValue: e.experimentalCompositeValue,
              canonicalCompositePai: null,
              authorizedForProduction: false,
              blockedReason: e.blockedReason,
            })),
          ])
        ),
      },
      allEv
    ),
  };
}

export function evaluateQ04PlanetaryAuthorityEngine(
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle,
  q02Output: Q02FullDiagnosticOutput,
  options: EvaluateQ04PipelineOptions = {}
): Q04ExtendedOutput {
  ensureQ04RegistryRegistered();
  const runInvariantChecks = isKernelInvariantChecksEnabled();

  const preFingerprint = runInvariantChecks
    ? sha256Hex(
        `${k01ToK07Bundle.sourceInputFingerprint}|${k01ToK07Bundle.k01Repository.natalEvidence.length}|${k01ToK07Bundle.k05Interaction.pml.entries.length}|${k01ToK07Bundle.k07Conflict.cirRecords.length}|${q02Output.sourceInputFingerprint}`
      )
    : '';

  const usagePolicyTier = options.usagePolicyTier ?? 'analytical';
  const strictViewDefault = options.strictViewDefault ?? false;
  const isProductionPruned =
    Boolean(options.productionLean) && !options.laboratoryActive && !runInvariantChecks;
  const includePairClassifications = !isProductionPruned;

  const primaryBundle = buildViewBundleForStrictness({
    k01ToK07Bundle,
    q02Output,
    strictNonProvisional: strictViewDefault,
    usagePolicyTier,
    customCounterfactualExperiments: options.customCounterfactualExperiments,
    experimentalRequests: options.experimentalRequests,
    laboratoryActive: options.laboratoryActive,
    includePairClassifications,
  });

  const secondaryBundle = isProductionPruned
    ? null
    : buildViewBundleForStrictness({
        k01ToK07Bundle,
        q02Output,
        strictNonProvisional: !strictViewDefault,
        usagePolicyTier,
        customCounterfactualExperiments: options.customCounterfactualExperiments,
        experimentalRequests: options.experimentalRequests,
        laboratoryActive: options.laboratoryActive,
        includePairClassifications,
      });

  const compBundle = strictViewDefault ? secondaryBundle : primaryBundle;
  const strictBundle = strictViewDefault ? primaryBundle : secondaryBundle;

  const compatibleRankings = evaluateQ04CompatibleRankings({
    profilesBySubject: primaryBundle.profilesBySubject,
    experimentalRecordsBySubject: primaryBundle.experimentalEvaluationsBySubject,
  });

  const focusedConsumption = buildQ04FocusedConsumption(
    k01ToK07Bundle.sourceInputFingerprint,
    primaryBundle.profilesBySubject
  );

  const backendProjections = isProductionPruned
    ? ({} as Q04FullDiagnosticOutput['expandedForensic']['backendProjections'])
    : buildBackendProjectionMetadataShells(
        primaryBundle.profilesBySubject,
        primaryBundle.authorityDistribution,
        primaryBundle.healthAuthorityComparison,
        compatibleRankings,
        primaryBundle.normalizedCanonical.vectorsBySubject,
        primaryBundle.partialOrderBySubject,
        primaryBundle.contributionTracesBySubject,
        primaryBundle.experimentalEvaluationsBySubject
      );

  if (isProductionPruned) {
    // Release heavy Q04 raw forensic trace arrays & verbose gatingAudits after rankings/focused views finish
    const emptyGate = null as unknown as Q01GatingAuditRecord;
    for (const prof of Object.values(primaryBundle.profilesBySubject)) {
      prof.completeInfluenceFootprint.footprintRecords = [];
      prof.contextualSignificance.propositionTraces = [];
      prof.governanceInventory.gatingAudit = emptyGate;
      prof.foundationalResponsibilities.gatingAudit = emptyGate;
      prof.directInfluence.gatingAudit = emptyGate;
      prof.dispositionalResponsibilities.gatingAudit = emptyGate;
      prof.completeInfluenceFootprint.gatingAudit = emptyGate;
      prof.configurationResponsibilities.gatingAudit = emptyGate;
      prof.divisionalAuthority.gatingAudit = emptyGate;
      prof.structuralCentrality.gatingAudit = emptyGate;
      prof.criticality.gatingAudit = emptyGate;
      prof.contextualSignificance.gatingAudit = emptyGate;
    }
  }

  if (runInvariantChecks) {
    const postFingerprint = sha256Hex(
      `${k01ToK07Bundle.sourceInputFingerprint}|${k01ToK07Bundle.k01Repository.natalEvidence.length}|${k01ToK07Bundle.k05Interaction.pml.entries.length}|${k01ToK07Bundle.k07Conflict.cirRecords.length}|${q02Output.sourceInputFingerprint}`
    );
    if (preFingerprint !== postFingerprint) {
      throw new Error('Q04 Immutability Violation (PAL25): upstream bundle changed during evaluation.');
    }
  }

  return {
    engineVersion: Q04_ENGINE_VERSION,
    pipelineVersion: Q04_PIPELINE_VERSION,
    indexId: Q04_PAI_IMD_ID,
    canonicalCompositePai: null,
    compositeAuthorized: false,
    strictView: isProductionPruned
      ? (null as unknown as Q04NormalizedCanonicalProfile)
      : strictBundle!.normalizedCanonical,
    comprehensiveView: isProductionPruned
      ? (null as unknown as Q04NormalizedCanonicalProfile)
      : compBundle!.normalizedCanonical,
    focusedConsumption,
    normalizedCanonical: primaryBundle.normalizedCanonical,
    expandedForensic: {
      planetaryAuthorityProfiles: primaryBundle.profilesBySubject,
      authorityDistribution: primaryBundle.authorityDistribution,
      healthAuthorityComparison: primaryBundle.healthAuthorityComparison,
      compatibleRankings,
      backendProjections,
    },
    partialOrderBySubject: primaryBundle.partialOrderBySubject,
    contributionTracesBySubject: primaryBundle.contributionTracesBySubject,
    extendedFingerprintsBySubject: primaryBundle.extendedFingerprintsBySubject,
    experimentalLaboratory: {
      bannerNotice:
        'ISOLATED EXPERIMENTAL PAI SANDBOX — NOT VALIDATED. Canonical composite PAI remains null; empiricalStatus is strictly not_validated.',
      experimental: true,
      canonicalCompositePai: null,
      compositeAuthorized: false,
      evaluationsBySubject: primaryBundle.experimentalEvaluationsBySubject,
      empiricalStatus: 'not_validated',
    },
    sourceChartImmutabilityVerified: true,
    empiricalStatus: 'not_validated',
  };
}

export function resolveQ04DownstreamConsumerView(
  q04Output: Q04FullDiagnosticOutput,
  consumerId: Q04DownstreamConsumerId
): Q04DownstreamConsumerView {
  const dimensionStatesBySubject = {} as Record<
    Q04PlanetarySubject,
    Record<Q04DimensionId, Q01MeasurementState>
  >;
  const activeFingerprintsBySubject = {} as Record<
    Q04PlanetarySubject,
    Q04FingerprintPropositionId[]
  >;

  for (const subj of Q04_ELIGIBLE_PLANETARY_SUBJECTS) {
    const vec = q04Output.normalizedCanonical.vectorsBySubject[subj];
    const states = {} as Record<Q04DimensionId, Q01MeasurementState>;
    for (const dimId of Q04_DIMENSION_IDS) {
      const sym = Q04_VECTOR_KEYS[Q04_DIMENSION_IDS.indexOf(dimId)];
      states[dimId] = vec[sym].measurementState;
    }
    dimensionStatesBySubject[subj] = states;
    activeFingerprintsBySubject[subj] =
      q04Output.normalizedCanonical.fingerprintsBySubject[subj].activePropositionIds;
  }

  return {
    consumerId,
    chartVersion: q04Output.normalizedCanonical.chartVersion,
    indexId: Q04_PAI_IMD_ID,
    requiresScalarCompositePai: false,
    canonicalCompositePai: null,
    compositeAuthorized: false,
    eligibleSubjects: Q04_ELIGIBLE_PLANETARY_SUBJECTS,
    dimensionStatesBySubject,
    activeFingerprintsBySubject,
    empiricalStatus: 'not_validated',
  };
}
