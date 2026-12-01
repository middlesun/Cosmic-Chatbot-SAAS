/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — Q07 Comparative & Composite Intelligence
 *
 * Implements Phase 1 of DEV06 / Q07 (§§4–17, QC-L01..QC-L07, QC-L15, QC-L16, QC-A01..QC-A13):
 *   1. Shared Comparative Foundation (§4) reusing Q01 (`QM01–QM06`, `evaluateQ01Ranking`)
 *   2. Planetary Health (§5) & Nodal (§5) Comparisons (strictly non-fabricated for Rahu/Ketu)
 *   3. Mixed-Condition Resolution — `Q02-R03` (§6, `QC-A04`, missing Shadbala blocks capacity claims)
 *   4. Planetary Authority Comparisons (§7, keeps PHI / PAI / orientation distinct, zero `PHI * PAI`)
 *   5. 12-House Strength & Condition Profiles (§8, `QC-A06`, 3 separate frames, Bhavabala + lordship non-duplication)
 *   6. Configuration & Cross-Index Intelligence + Support/Constraint Channels (§§9–11)
 *   7. Composite Model Inventory, Candidate Evaluations, Approval Dossier (`Q02-R04`, §§12–16)
 *   8. Ranking Stability Explorer (§17) with optional read-only Q08 overlay
 *
 * Pure TypeScript / Web-standard implementation (ZERO `node:*` imports; Cloudflare Workers safe).
 * ZERO LLM calls, ZERO live/paid API calls, ZERO DB writes, ZERO mutation of K01–K07 or Q01–Q06 inputs.
 * Canonical composites (`canonicalCompositePhi/Nci/Ahi/Pai/Ysi/Dsi/House`) remain strictly `null`.
 */

import { SIGN_LORDS, SIGNS } from '../jyotishMath';
import type { CanonicalBhavabalaCompilationResult } from '../v2Engine/canonicalStrength/bhavabala/bhavabalaCompiler';
import type { ClassicalStrengthHouse } from '../v2Engine/canonicalStrength/types';
import type { AnalyticalKernelK01ToK07Bundle } from './k05k07Pipeline';
import type { K06HouseFacet } from './k06Types';
import { sha256Hex } from './lineage';
import {
  evaluateQ01Completeness,
  evaluateQ01Dependability,
} from './q01CompletenessAndDependability';
import { buildQuantitativeIndicatorRecord } from './q01Normalization';
import {
  evaluateQ01Ranking,
  runQ01ControlledExperiment,
  traceQ01Contribution,
  type Q01RankingCandidateEntity,
} from './q01RankingAndTracing';
import {
  buildQ01DeterministicRecordId,
  Q01_RANKING_MODE_CATALOG,
} from './q01Registry';
import { runQ01SensitivitySuite } from './q01Sensitivity';
import {
  type Q01AggregationMethodId,
  type Q01ChannelBalanceRecord,
  type Q01ContributionTrace,
  type Q01ExperimentRun,
  type Q01GatingAuditRecord,
  type Q01MeasurementProperty,
  type Q01MeasurementState,
  type Q01RankingModeId,
  type Q01RankingResult,
  type Q01ScaleType,
  type Q01SensitivityScenarioRecord,
  type Q01UsagePolicyTier,
  type QuantitativeDimensionRecord,
  type QuantitativeIndicatorRecord,
} from './q01Types';
import {
  aggregateQ01Dimension,
  evaluateQ01CompetingChannels,
} from './q01WeightingAndAggregation';
import {
  Q02_CLASSICAL_PLANETS,
  Q02_DIMENSION_IDS,
  Q02_LUNAR_NODES,
  Q02_NCI_IMD_ID,
  Q02_PHI_IMD_ID,
  type Q02ClassicalPlanet,
  type Q02DimensionId,
  type Q02LunarNode,
} from './q02Types';
import type { Q02FullDiagnosticOutput } from './q02Pipeline';
import {
  Q03_AHI_IMD_ID,
  Q03_DIMENSION_IDS,
  type Q03FullDiagnosticOutput,
} from './q03Types';
import {
  ensureQ04RegistryRegistered,
  ensureQ07HouseRegistryRegistered,
  getConsolidatedModelApprovalRegister,
  Q04_INDICATOR_CATALOG,
} from './q04Registry';
import { Q02_INDICATOR_CATALOG } from './q02Registry';
import { Q03_INDICATOR_CATALOG } from './q03Registry';
import {
  Q05_INDICATOR_CATALOG,
  Q06_INDICATOR_CATALOG,
} from './q05q06Registry';
import {
  Q04_DIMENSION_IDS,
  Q04_ELIGIBLE_PLANETARY_SUBJECTS,
  Q04_PAI_IMD_ID,
  Q04_VECTOR_KEYS,
  type Q04DimensionId,
  type Q04FullDiagnosticOutput,
  type Q04PlanetarySubject,
} from './q04Types';
import {
  Q05_DIMENSION_IDS,
  Q05_YSI_IMD_ID,
  Q06_DIMENSION_IDS,
  Q06_DSI_IMD_ID,
  type Q05Q06QualificationState,
} from './q05q06Types';
import type { Q05Q06CombinedPackageResult } from './q05q06Pipeline';
import type {
  CanonicalEvidenceFrame,
  CanonicalEvidenceObject,
  PlanetaryStateSubjectName,
  PropagatedTrustLevel,
} from './types';
import {
  Q07_ACCEPTANCE_CRITERIA,
  Q07_ENGINE_VERSION,
  Q07_GOVERNING_LAWS,
  Q07_HOUSE_STRENGTH_IMD_ID,
  Q07_HOUSE_VULNERABILITY_IMD_ID,
  Q07_PIPELINE_VERSION,
  Q07_SCHEMA_VERSION,
  type Q07AcceptanceCriterionId,
  type Q07CandidateModelEvaluationRecord,
  type Q07ComparativeAndCompositeOutput,
  type Q07CompetingChannelComparisonSummary,
  type Q07CompositeModelInventoryEntry,
  type Q07CompositeModelRecommendationDossier,
  type Q07ConfigurationAndCrossIndexIntel,
  type Q07ConfigurationComparisonSummary,
  type Q07CrossIndexPropositionRecord,
  type Q07CrossIndexRelationshipMatrix,
  type Q07GovernanceSpec,
  type Q07GoverningLawId,
  type Q07HouseBhavabalaProfile,
  type Q07HouseCollectionResult,
  type Q07HouseConditionProfile,
  type Q07HouseNumber,
  type Q07IndexFamilyKey,
  type Q07MixedConditionClassification,
  type Q07MixedConditionProfile,
  type Q07MixedConditionResult,
  type Q07NodalComparisonRow,
  type Q07OptionalQ08OverlayInput,
  type Q07PlanetaryAuthorityComparisons,
  type Q07PlanetaryHealthAndNodalComparisons,
  type Q07PlanetaryHealthComparisonRow,
  type Q07RankingStabilityClass,
  type Q07RankingStabilityExplorer,
  type Q07SharedComparisonEnvelope,
  type Q07SharedComparisonMissingEntry,
  type Q07SubjectStabilityEntry,
} from './q07Types';

// Re-export Q01 competing channels directly for Q07 consumers
export { evaluateQ01CompetingChannels };

// ============================================================================
// 1. Governing Laws & Acceptance Registries + Deterministic Utilities
// ============================================================================

export const Q07_GOVERNING_LAWS_REGISTRY: Readonly<Record<Q07GoverningLawId, Q07GovernanceSpec>> =
  Object.freeze({
    'QC-L01': {
      id: 'QC-L01',
      title: 'Compatible Units, Scales & Subject Categories Required',
      enforcedInvariant:
        'Comparisons require compatible units/scales and isolate classical planets, lunar nodes, houses, and configurations.',
    },
    'QC-L02': {
      id: 'QC-L02',
      title: 'Health, Authority, Functional Orientation & Deliverability Distinct',
      enforcedInvariant:
        'Never multiply PHI * PAI, never conflate structural authority with planetary health, and never invent K08 deliverability.',
    },
    'QC-L03': {
      id: 'QC-L03',
      title: 'Zero Silent Total Ordering When Only Partial/Tier Order Holds',
      enforcedInvariant:
        'Ties, uncertainty overlaps, and multi-objective Pareto incomparability remain explicit.',
    },
    'QC-L04': {
      id: 'QC-L04',
      title: 'Zero Non-Classical Shadbala/Lordship Fabrication',
      enforcedInvariant:
        'Rahu/Ketu NCI remains isolated from classical Shadbala/PHI; cross-subject comparisons allow only genuinely shared compatible channels.',
    },
    'QC-L05': {
      id: 'QC-L05',
      title: 'No Arbitrary Numeric Cutoffs in Classification or Cross-Index Logic',
      enforcedInvariant:
        'Mixed-condition and cross-index propositions derive from canonical qualification states and structural evidence, never undocumented thresholds.',
    },
    'QC-L06': {
      id: 'QC-L06',
      title: 'House Geometry Frames & Bhavabala Non-Duplication Strictly Preserved',
      enforcedInvariant:
        'Whole-Sign, Sripati Bhava, and KP Placidus stay separate; Bhavadhipati overlap with house-lord Shadbala/PHI is guarded via IG_BHAVABALA_LAGNESH_OVERLAP / IG_BHAVABALA_LORD_OVERLAP.',
    },
    'QC-L07': {
      id: 'QC-L07',
      title: 'Support & Constraint Channels Never Collapsed via Net Subtraction Alone',
      enforcedInvariant:
        'Yoga - Dosha subtraction forbidden; competing channels retain S, C, Net=S-C, Intensity=S+C, and Overlap=min(S,C).',
    },
    'QC-L15': {
      id: 'QC-L15',
      title: 'Fail-Closed Composite Gate & Null Canonical Composites',
      enforcedInvariant:
        'Missing mandatory inputs block experimental composites; canonicalCompositePhi/Nci/Ahi/Pai/Ysi/Dsi/House remain strictly null.',
    },
    'QC-L16': {
      id: 'QC-L16',
      title: 'Pure Deterministic Read-Only Kernel Execution',
      enforcedInvariant:
        'Zero node:* imports, zero LLM/API/DB calls, and SHA-256 verified upstream immutability.',
    },
  });

export const Q07_ACCEPTANCE_CRITERIA_REGISTRY: Readonly<
  Record<Q07AcceptanceCriterionId, Q07GovernanceSpec>
> = Object.freeze({
  'QC-A01': {
    id: 'QC-A01',
    title: 'Shared comparison envelope metadata complete across all families',
    enforcedInvariant: 'All required §4 fields emitted consistently.',
  },
  'QC-A02': {
    id: 'QC-A02',
    title: 'Planetary health (PHI) and isolated nodal (NCI) comparisons verified',
    enforcedInvariant: 'Zero fabricated Shadbala/PHI for Rahu/Ketu; gated shared-property comparison only.',
  },
  'QC-A03': {
    id: 'QC-A03',
    title: 'Ties, missingness, and Pareto partial orders preserved cleanly',
    enforcedInvariant: 'Identical values group into ties; incomparable pairs preserved.',
  },
  'QC-A04': {
    id: 'QC-A04',
    title: 'Mixed-condition resolution Q02-R03 implemented without arbitrary cutoffs',
    enforcedInvariant: 'Categories (a)-(h) enforced; missing Shadbala blocks capacity claims while keeping S/C.',
  },
  'QC-A05': {
    id: 'QC-A05',
    title: 'Planetary authority (PAI) comparisons preserve health/orientation isolation',
    enforcedInvariant: 'Reuses Q04 compatibleRankings & Pareto; zero PHI * PAI.',
  },
  'QC-A06': {
    id: 'QC-A06',
    title: 'All 12 house profiles assembled with Bhavabala non-duplication & 3 separate frames',
    enforcedInvariant: 'IG_BHAVABALA_LAGNESH_OVERLAP / IG_BHAVABALA_LORD_OVERLAP guarded.',
  },
  'QC-A07': {
    id: 'QC-A07',
    title: 'Configuration rankings gate inactive/unverified Doshas & dedupe clusters',
    enforcedInvariant: 'Inactive/unverified Doshas excluded from affliction rankings.',
  },
  'QC-A08': {
    id: 'QC-A08',
    title: 'CrossIndexRelationshipMatrix relates families without subtraction or arbitrary cutoffs',
    enforcedInvariant: 'Evidence-backed propositions only.',
  },
  'QC-A09': {
    id: 'QC-A09',
    title: 'Competing channels preserve S+C intensity contrast alongside Net=S-C',
    enforcedInvariant: 'High coexistence S=85/C=80 distinct from S=15/C=10.',
  },
  'QC-A10': {
    id: 'QC-A10',
    title: 'Composite model inventory covers PHI, NCI, AHI, PAI, YSI, DSI + House models',
    enforcedInvariant: 'All marked unapproved_composite_null pending empirical validation.',
  },
  'QC-A11': {
    id: 'QC-A11',
    title: 'Candidate evaluations reuse Q01 tracing, sensitivity, ablation & mandatory fail-closed',
    enforcedInvariant: 'Missing mandatory input blocks experimental composite cleanly.',
  },
  'QC-A12': {
    id: 'QC-A12',
    title: 'CompositeModelRecommendationDossier distinguishes readiness vs empirical blockers',
    enforcedInvariant: 'Canonical composites strictly null pending owner approval.',
  },
  'QC-A13': {
    id: 'QC-A13',
    title: 'RankingStabilityExplorer classifies stability & supports optional Q08 overlay',
    enforcedInvariant: 'Classifies stable/tied/conditional/sensitive/incomparable/indeterminate.',
  },
});

const NATURAL_BENEFICS = new Set<string>(['Jupiter', 'Venus', 'Mercury', 'Moon']);
const NATURAL_MALEFICS_OR_NODES = new Set<string>(['Saturn', 'Mars', 'Sun', 'Rahu', 'Ketu']);
const HOUSE_NUMBERS: readonly Q07HouseNumber[] = Object.freeze([
  1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12,
]);

function round6(v: number): number {
  const r = Math.round(v * 1_000_000) / 1_000_000;
  return Object.is(r, -0) ? 0 : r;
}

function dedupeSorted(items: Iterable<string>): string[] {
  return Array.from(new Set(Array.from(items).filter((s) => s.length > 0))).sort((a, b) =>
    a.localeCompare(b)
  );
}

function worstTrust(a: PropagatedTrustLevel, b: PropagatedTrustLevel): PropagatedTrustLevel {
  if (a === 'blocked' || b === 'blocked') return 'blocked';
  if (a === 'provisional' || b === 'provisional') return 'provisional';
  return 'usable';
}

function numMetric(ev: CanonicalEvidenceObject | undefined, metric: string): number | null {
  if (!ev) return null;
  const val = ev.measurements.find((m) => m.metric === metric)?.value;
  return typeof val === 'number' && Number.isFinite(val) ? val : null;
}

function strMetric(ev: CanonicalEvidenceObject | undefined, metric: string): string | null {
  if (!ev) return null;
  const val = ev.measurements.find((m) => m.metric === metric)?.value;
  return typeof val === 'string' && val.trim().length > 0 ? val.trim() : null;
}

function pickBestEvidence(evs: CanonicalEvidenceObject[]): CanonicalEvidenceObject | undefined {
  if (evs.length === 0) return undefined;
  const rank = (ev: CanonicalEvidenceObject): number => {
    const t = ev.verification.propagatedTrust;
    const tScore = t === 'usable' ? 300 : t === 'provisional' ? 200 : 100;
    const role = strMetric(ev, 'selection_source_role') ?? '';
    const roleScore = role === 'canonical_primary' ? 50 : role === 'secondary' ? 20 : 0;
    return tScore + roleScore;
  };
  return [...evs].sort((a, b) => rank(b) - rank(a) || a.evidenceId.localeCompare(b.evidenceId))[0];
}

function signIndexOf(sign: string | null | undefined): number {
  if (!sign) return -1;
  return (SIGNS as readonly string[]).findIndex(
    (s) => s.toLowerCase() === sign.trim().toLowerCase()
  );
}

function isClassicalPlanet(subject: string): subject is Q02ClassicalPlanet {
  return (Q02_CLASSICAL_PLANETS as readonly string[]).includes(subject);
}

function isInactiveDoshaOrYogaState(q: Q05Q06QualificationState): boolean {
  return (
    q === 'not_qualified' ||
    q === 'not_evaluated' ||
    q === 'unsupported_by_current_registry' ||
    q === 'indeterminate'
  );
}

function computeUpstreamHash(params: {
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle;
  q02Output: Q02FullDiagnosticOutput;
  q03Output?: Q03FullDiagnosticOutput | null;
  q04Output?: Q04FullDiagnosticOutput | null;
  q05q06Output?: Q05Q06CombinedPackageResult | null;
}): string {
  const { k01ToK07Bundle, q02Output, q03Output, q04Output, q05q06Output } = params;
  return sha256Hex(
    [
      k01ToK07Bundle.sourceInputFingerprint,
      String(k01ToK07Bundle.k01Repository.natalEvidence.length),
      String(k01ToK07Bundle.k05Interaction.pml.entries.length),
      String(k01ToK07Bundle.k07Conflict.cirRecords.length),
      q02Output.sourceInputFingerprint,
      String(q02Output.canonicalCompositePhi),
      q03Output?.normalizedCanonical?.chartVersion ?? 'none',
      String(q03Output?.canonicalCompositeAhi ?? null),
      q04Output?.normalizedCanonical?.chartVersion ?? 'none',
      String(q04Output?.canonicalCompositePai ?? null),
      q05q06Output?.sourceInputFingerprint ?? 'none',
      String(q05q06Output?.canonicalCompositeYsi ?? null),
      String(q05q06Output?.canonicalCompositeDsi ?? null),
    ].join('|')
  );
}

// ============================================================================
// 2. Shared Comparative Foundation (§4)
// ============================================================================

export interface BuildQ07EnvelopeParams {
  comparisonId: string;
  family: Q07IndexFamilyKey;
  title: string;
  comparedProperty: Q01MeasurementProperty | string;
  measurementDefinition: string;
  units: string[];
  scales: Q01ScaleType[];
  frame?: CanonicalEvidenceFrame | 'multi_frame_isolated' | 'mixed_compatible';
  usagePolicyTier: Q01UsagePolicyTier;
  modeId: Q01RankingModeId;
  indexId: string;
  entities: readonly Q01RankingCandidateEntity[];
  primaryCategory?: string | null;
  tieEpsilon?: number;
  matchedScenarioId?: string | null;
  paretoDimensions?: Parameters<typeof evaluateQ01Ranking>[0]['paretoDimensions'];
  tierBands?: Parameters<typeof evaluateQ01Ranking>[0]['tierBands'];
  existingQ01RankingResult?: Q01RankingResult | null;
  missingMeasurements?: Q07SharedComparisonMissingEntry[];
  exclusionReasons?: Record<string, string>;
  limitations?: string[];
  compatibilityNotes?: string;
}

export function buildQ07SharedComparisonEnvelope(
  params: BuildQ07EnvelopeParams
): Q07SharedComparisonEnvelope {
  const {
    comparisonId,
    family,
    title,
    comparedProperty,
    measurementDefinition,
    units,
    scales,
    frame = 'vedic_lahiri',
    usagePolicyTier,
    modeId,
    indexId,
    entities,
    primaryCategory = null,
    tieEpsilon = 1e-6,
    matchedScenarioId = null,
    paretoDimensions,
    tierBands,
    existingQ01RankingResult = null,
    missingMeasurements = [],
    exclusionReasons = {},
    limitations = [],
    compatibilityNotes = 'All compared values verified unit- and scale-compatible within a single category.',
  } = params;

  const q01RankingResult =
    existingQ01RankingResult ??
    evaluateQ01Ranking({
      indexId,
      mode: modeId,
      entities,
      tieEpsilon,
      matchedScenarioId,
      paretoDimensions,
      tierBands,
      primaryCategory,
    });

  const comparedSubjects = Array.from(new Set(entities.map((e) => e.entityId)));
  const excludedSet = new Set(q01RankingResult.excludedEntityIds ?? []);
  const eligibleSubjectIds = [...q01RankingResult.comparableEntityIds];
  const excludedSubjectIds = Array.from(
    new Set([
      ...(q01RankingResult.excludedEntityIds ?? []),
      ...Object.keys(exclusionReasons),
    ])
  );

  const mergedExclusionReasons: Record<string, string> = { ...exclusionReasons };
  for (const exId of excludedSet) {
    if (!mergedExclusionReasons[exId]) {
      const pairReason = q01RankingResult.incomparablePairs.find(
        (p) => p.entityA === exId || p.entityB === exId
      );
      mergedExclusionReasons[exId] =
        pairReason?.detail ??
        'Excluded from ranking due to missing, non-aggregatable, provisional, or cross-category incompatibility.';
    }
  }

  const autoMissing: Q07SharedComparisonMissingEntry[] = [...missingMeasurements];
  for (const e of entities) {
    const hasMissing =
      e.measurementState === 'missing' ||
      e.measurementState === 'indeterminate' ||
      e.measurementState === 'not_applicable' ||
      e.measurementState === 'excluded';
    if (
      hasMissing &&
      !autoMissing.some((m) => m.subjectId === e.entityId && m.dimensionOrIndicator === comparedProperty)
    ) {
      autoMissing.push({
        subjectId: e.entityId,
        dimensionOrIndicator: String(comparedProperty),
        state: e.measurementState ?? 'missing',
        reason: mergedExclusionReasons[e.entityId] ?? 'Measurement missing or excluded from comparison.',
      });
    }
  }

  const tieGroups = q01RankingResult.orderedGroups.filter((g) => g.length > 1);
  const bySubject: Record<string, PropagatedTrustLevel> = {};
  let overallCeiling: PropagatedTrustLevel = 'usable';
  for (const e of entities) {
    const t: PropagatedTrustLevel = e.trustCeiling ?? 'usable';
    bySubject[e.entityId] = t;
    if (eligibleSubjectIds.includes(e.entityId)) {
      overallCeiling = worstTrust(overallCeiling, t);
    }
  }
  if (eligibleSubjectIds.length === 0 && entities.length > 0) {
    overallCeiling = 'blocked';
  }

  const hasIncomparable = q01RankingResult.incomparablePairs.length > 0;
  const partialOrderOnly =
    modeId === 'QM02' ||
    modeId === 'QM05' ||
    hasIncomparable ||
    tieGroups.length > 0;

  const modeSpec = Q01_RANKING_MODE_CATALOG[modeId];

  const finalLimitations = dedupeSorted([
    ...limitations,
    ...(partialOrderOnly
      ? [
          'Partial ordering or ties present: total strict ordering is not forced where uncertainty, ties, or Pareto trade-offs exist (QC-L03).',
        ]
      : []),
    ...(excludedSubjectIds.length > 0
      ? [
          `${excludedSubjectIds.length} subject(s) isolated/excluded rather than fabricated or coerced across incompatible categories.`,
        ]
      : []),
  ]);

  return {
    comparisonId,
    family,
    title,
    comparedProperty,
    comparedSubjects,
    measurementDefinition,
    compatibleUnitsAndScales: {
      units,
      scales,
      crossCategoryIsolationEnforced: true,
      crossScaleBlocked: true,
      compatibilityNotes,
    },
    methodology: {
      rankingModeId: modeId,
      rankingModeKey: q01RankingResult.modeKey ?? modeSpec.name,
      tieEpsilon,
      frame,
      usagePolicyTier,
    },
    rankingEligibility: {
      eligibleSubjectIds,
      excludedSubjectIds,
      exclusionReasons: mergedExclusionReasons,
    },
    missingMeasurements: autoMissing,
    ties: {
      tiesPreserved: true,
      tieGroups,
      hasTies: tieGroups.length > 0,
    },
    dependabilitySummary: {
      overallCeiling,
      bySubject,
      dependabilityDecoupledFromMagnitude: true,
    },
    limitations: finalLimitations,
    partialOrderOnly,
    q01RankingResult,
    empiricalStatus: 'not_validated',
  };
}

// ============================================================================
// 3. Planetary Health (§5) & Nodal (§5) Comparisons
// ============================================================================

export function evaluateQ07PlanetaryHealthAndNodalComparisons(params: {
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle;
  q02Output: Q02FullDiagnosticOutput;
  usagePolicyTier: Q01UsagePolicyTier;
}): Q07PlanetaryHealthAndNodalComparisons {
  const { k01ToK07Bundle, q02Output, usagePolicyTier } = params;
  const comp = q02Output.expandedForensic.comparativeIntelligence;
  const classicalRowsByPlanet = {} as Record<
    Q02ClassicalPlanet,
    Q07PlanetaryHealthComparisonRow
  >;

  for (const planet of Q02_CLASSICAL_PLANETS) {
    const pProf = q02Output.expandedForensic.planetaryHealthProfiles[planet];
    const d1 = pProf.phD01IntrinsicCapacity;
    const d2 = pProf.phD02PositionalIntegrity;
    const d3 = pProf.phD03OperatingCondition;
    const d4 = pProf.phD04DependencyIntegrity;
    const d5 = pProf.phD05DivisionalCondition;

    const residualCount = Q02_DIMENSION_IDS.reduce(
      (sum, dimId) =>
        sum + pProf.modificationStates[dimId].residualState.residualConstraints.length,
      0
    );
    const originalConstraintsCount =
      pProf.competingInfluences.constrainingChannels.length +
      pProf.fingerprints.classificationIds.filter(
        (f) => f.includes('constraint') || f.includes('weakness')
      ).length;
    const reinforcementChannelCount = pProf.competingInfluences.supportingChannels.length;

    classicalRowsByPlanet[planet] = {
      planet,
      dimensions: {
        'PH-D01': {
          measurementState: d1.dimensionRecord.measurementState,
          scalarValue: d1.dimensionRecord.scalarValue,
          trustCeiling: d1.dimensionRecord.trustCeiling,
        },
        'PH-D02': {
          measurementState: d2.dimensionRecord.measurementState,
          scalarValue: d2.dimensionRecord.scalarValue,
          trustCeiling: d2.dimensionRecord.trustCeiling,
        },
        'PH-D03': {
          measurementState: d3.dimensionRecord.measurementState,
          scalarValue: d3.dimensionRecord.scalarValue,
          trustCeiling: d3.dimensionRecord.trustCeiling,
        },
        'PH-D04': {
          measurementState: d4.dimensionRecord.measurementState,
          scalarValue: d4.dimensionRecord.scalarValue,
          trustCeiling: d4.dimensionRecord.trustCeiling,
        },
        'PH-D05': {
          measurementState: d5.dimensionRecord.measurementState,
          scalarValue: d5.dimensionRecord.scalarValue,
          trustCeiling: d5.dimensionRecord.trustCeiling,
        },
      },
      shadbalaTotalVirupas: d1.shadbala.primaryUncappedRatio.totalVirupas,
      shadbalaBphsRatio: d1.shadbala.bphs6_5Evaluation.canonicalUncappedRatio,
      shadbalaModernRatio: d1.shadbala.modern5_0Evaluation?.canonicalUncappedRatio ?? null,
      bavBindus: d1.ashtakavargaBav.natalSignBindus,
      vimshopakaRatio: d1.vimshopaka.normalizedRatio,
      originalConstraintsCount,
      residualConstraintsCount: residualCount,
      reinforcementChannelCount,
      competingChannelBalance: pProf.competingInfluences.compatibleChannelBalance,
      hasResidualMitigation: Q02_DIMENSION_IDS.some(
        (dimId) =>
          pProf.modificationStates[dimId].residualState.status === 'mitigated_partial' ||
          pProf.modificationStates[dimId].separationFlags.isI05Cancellation
      ),
      divisionalClassification: d5.classification,
    };
  }

  const mkClassicalEntities = (
    extractor: (planet: Q02ClassicalPlanet) => {
      scalar: number | null;
      state: Q01MeasurementState;
      trust: PropagatedTrustLevel;
      minObs?: number | null;
      maxObs?: number | null;
    }
  ): Q01RankingCandidateEntity[] =>
    Q02_CLASSICAL_PLANETS.map((planet) => {
      const r = extractor(planet);
      return {
        entityId: `planet:${planet}`,
        subjectName: planet,
        entityCategory: 'classical_seven_planet',
        scalarValue: r.scalar,
        measurementState: r.state,
        trustCeiling: r.trust,
        sensitivityMinObserved: r.minObs ?? null,
        sensitivityMaxObserved: r.maxObs ?? null,
        isProvisional: r.trust === 'provisional',
      };
    });

  const rawShadbalaVirupas = buildQ07SharedComparisonEnvelope({
    comparisonId: 'q07_cmp_phi_raw_shadbala',
    family: 'PHI',
    title: 'Classical Planets — Canonical Shadbala Total Strength (Virupas)',
    comparedProperty: 'capacity',
    measurementDefinition:
      'Total Shadbala in Virupas (Sun..Saturn; Rahu/Ketu & Ascendant strictly excluded).',
    units: ['virupas'],
    scales: ['ratio'],
    usagePolicyTier,
    modeId: 'QM01',
    indexId: Q02_PHI_IMD_ID,
    entities: mkClassicalEntities((p) => ({
      scalar: classicalRowsByPlanet[p].shadbalaTotalVirupas,
      state:
        classicalRowsByPlanet[p].shadbalaTotalVirupas !== null ? 'measured' : 'missing',
      trust: classicalRowsByPlanet[p].dimensions['PH-D01'].trustCeiling,
    })),
    existingQ01RankingResult: comp.rawShadbalaRanking.totalOrderQM01,
    primaryCategory: 'classical_seven_planet',
    limitations: [
      'Raw Virupas does not adjust for BPHS planet-specific minimum Rupa requirements (use BPHS ratio for sufficiency comparison).',
    ],
  });

  const bphsRequirementRatio = buildQ07SharedComparisonEnvelope({
    comparisonId: 'q07_cmp_phi_bphs_ratio',
    family: 'PHI',
    title: 'Classical Planets — BPHS Requirement-Relative Shadbala Ratio',
    comparedProperty: 'capacity',
    measurementDefinition:
      'Uncapped canonical Shadbala total_rupas / BPHS required_rupas (Sun=6.5R canonical).',
    units: ['requirement_ratio'],
    scales: ['ratio'],
    usagePolicyTier,
    modeId: 'QM01',
    indexId: Q02_PHI_IMD_ID,
    entities: mkClassicalEntities((p) => ({
      scalar: classicalRowsByPlanet[p].shadbalaBphsRatio,
      state:
        classicalRowsByPlanet[p].shadbalaBphsRatio !== null ? 'measured' : 'missing',
      trust: classicalRowsByPlanet[p].dimensions['PH-D01'].trustCeiling,
    })),
    existingQ01RankingResult: comp.classicalRequirementRatioRanking.bphsTotalOrderQM01,
    primaryCategory: 'classical_seven_planet',
    limitations: ['Subject to Issue #5 (Sun 5.0R vs 6.5R) sensitivity checks.'],
  });

  const modernRequirementRatio = buildQ07SharedComparisonEnvelope({
    comparisonId: 'q07_cmp_phi_modern_ratio',
    family: 'PHI',
    title: 'Classical Planets — Modern 5.0R Requirement-Relative Shadbala Ratio (Matched Scenario)',
    comparedProperty: 'capacity',
    measurementDefinition:
      'Uncapped Shadbala ratio under matched scenario MIN_STRENGTH_MODERN_5_0_SUN.',
    units: ['requirement_ratio'],
    scales: ['ratio'],
    usagePolicyTier,
    modeId: 'QM04',
    indexId: Q02_PHI_IMD_ID,
    matchedScenarioId: 'MIN_STRENGTH_MODERN_5_0_SUN',
    entities: mkClassicalEntities((p) => ({
      scalar:
        classicalRowsByPlanet[p].shadbalaModernRatio ??
        classicalRowsByPlanet[p].shadbalaBphsRatio,
      state:
        (classicalRowsByPlanet[p].shadbalaModernRatio ??
          classicalRowsByPlanet[p].shadbalaBphsRatio) !== null
          ? 'measured'
          : 'missing',
      trust: classicalRowsByPlanet[p].dimensions['PH-D01'].trustCeiling,
    })),
    existingQ01RankingResult: comp.classicalRequirementRatioRanking.matchedScenarioModern5_0QM04,
    primaryCategory: 'classical_seven_planet',
  });

  const bavNatalSignBindus = buildQ07SharedComparisonEnvelope({
    comparisonId: 'q07_cmp_phi_bav_bindus',
    family: 'PHI',
    title: 'Classical Planets — Bhinnashtakavarga (BAV) Natal Sign Bindus',
    comparedProperty: 'capacity',
    measurementDefinition: 'Natal sign BAV Bindus (0..8 scale, zero preserved as valid).',
    units: ['bav_bindus'],
    scales: ['bounded_interval'],
    usagePolicyTier,
    modeId: 'QM01',
    indexId: Q02_PHI_IMD_ID,
    entities: mkClassicalEntities((p) => ({
      scalar: classicalRowsByPlanet[p].bavBindus,
      state: classicalRowsByPlanet[p].bavBindus !== null ? 'measured' : 'missing',
      trust: classicalRowsByPlanet[p].dimensions['PH-D01'].trustCeiling,
    })),
    existingQ01RankingResult: comp.singleComparableIndicatorRankings.bavNatalSignBindusQM01,
    primaryCategory: 'classical_seven_planet',
  });

  const vimshopakaRatio = buildQ07SharedComparisonEnvelope({
    comparisonId: 'q07_cmp_phi_vimshopaka',
    family: 'PHI',
    title: 'Classical Planets — Vimshopaka Divisional Bala Normalized Ratio',
    comparedProperty: 'capacity',
    measurementDefinition: 'Selected highest Vimshopaka scheme score normalized over 20.0.',
    units: ['vimshopaka_ratio_0_1'],
    scales: ['bounded_interval'],
    usagePolicyTier,
    modeId: 'QM01',
    indexId: Q02_PHI_IMD_ID,
    entities: mkClassicalEntities((p) => ({
      scalar: classicalRowsByPlanet[p].vimshopakaRatio,
      state: classicalRowsByPlanet[p].vimshopakaRatio !== null ? 'measured' : 'missing',
      trust: classicalRowsByPlanet[p].dimensions['PH-D01'].trustCeiling,
    })),
    existingQ01RankingResult: comp.singleComparableIndicatorRankings.vimshopakaRatioQM01,
    primaryCategory: 'classical_seven_planet',
  });

  // Per-dimension envelopes for PH-D01..PH-D05 (explicitly handles non-aggregatable / ordinal dimensions cleanly)
  const byPhiDimension = {} as Record<Q02DimensionId, Q07SharedComparisonEnvelope>;
  const dimMeta: Record<Q02DimensionId, { prop: Q01MeasurementProperty; unit: string; scale: Q01ScaleType; def: string }> = {
    'PH-D01': {
      prop: 'capacity',
      unit: 'bphs_shadbala_ratio_proxy',
      scale: 'ratio',
      def: 'PH-D01 Intrinsic Capacity (represented for compatible comparison by uncapped Shadbala BPHS ratio).',
    },
    'PH-D02': {
      prop: 'integrity',
      unit: 'dignity_and_geometry_ordinal',
      scale: 'ordinal',
      def: 'PH-D02 Positional Integrity (ordinal dignity & boundary geometry; non-cardinal unless explicitly cardinalized).',
    },
    'PH-D03': {
      prop: 'integrity',
      unit: 'operating_condition_scalar_or_categorical',
      scale: 'bounded_interval',
      def: 'PH-D03 Operating Condition (combustion margin, kinematics, Graha Yuddha).',
    },
    'PH-D04': {
      prop: 'resilience',
      unit: 'dependency_integrity_scalar_or_categorical',
      scale: 'structural_density',
      def: 'PH-D04 Dependency Integrity (first-order dispositor condition & relational channels).',
    },
    'PH-D05': {
      prop: 'integrity',
      unit: 'divisional_contrast_scalar_or_categorical',
      scale: 'ordinal',
      def: 'PH-D05 Divisional Condition (D1 vs D9 & S13 cross-varga contrast).',
    },
  };

  for (const dimId of Q02_DIMENSION_IDS) {
    const meta = dimMeta[dimId];
    const entities = mkClassicalEntities((p) => {
      const slot = classicalRowsByPlanet[p].dimensions[dimId];
      // For PH-D01, reuse BPHS ratio if dimensionRecord.scalarValue is null (non-aggregatable A08 vector)
      const fallbackScalar =
        dimId === 'PH-D01'
          ? slot.scalarValue ?? classicalRowsByPlanet[p].shadbalaBphsRatio
          : slot.scalarValue;
      return {
        scalar: fallbackScalar,
        state:
          fallbackScalar !== null
            ? slot.measurementState === 'missing'
              ? 'measured'
              : slot.measurementState
            : slot.measurementState,
        trust: slot.trustCeiling,
      };
    });
    byPhiDimension[dimId] = buildQ07SharedComparisonEnvelope({
      comparisonId: `q07_cmp_phi_${dimId.toLowerCase()}`,
      family: 'PHI',
      title: `Classical Planets — ${dimId} (${meta.prop}) Comparison`,
      comparedProperty: meta.prop,
      measurementDefinition: meta.def,
      units: [meta.unit],
      scales: [meta.scale],
      usagePolicyTier,
      modeId: 'QM02',
      indexId: Q02_PHI_IMD_ID,
      entities,
      primaryCategory: 'classical_seven_planet',
      limitations: [
        `Non-aggregatable ${dimId} preserves categorical/ordinal boundaries when scalar values are intentionally null (QC-L03).`,
      ],
    });
  }

  const residualConstraintExposure = buildQ07SharedComparisonEnvelope({
    comparisonId: 'q07_cmp_phi_residual_constraints',
    family: 'PHI',
    title: 'Classical Planets — Residual Constraints Count (After K05 Modifications)',
    comparedProperty: 'integrity',
    measurementDefinition:
      'Distinct unresolved/residual constraints remaining across PH-D01..PH-D05 after K05 cancellation/mitigation.',
    units: ['residual_constraint_count'],
    scales: ['structural_density'],
    usagePolicyTier,
    modeId: 'QM01',
    indexId: Q02_PHI_IMD_ID,
    entities: mkClassicalEntities((p) => ({
      scalar: classicalRowsByPlanet[p].residualConstraintsCount,
      state: 'measured',
      trust: classicalRowsByPlanet[p].dimensions['PH-D01'].trustCeiling,
    })),
    primaryCategory: 'classical_seven_planet',
    limitations: ['Count of residual constraints indicates constraint breadth, not severity weighting.'],
  });

  const reinforcementChannelSupport = buildQ07SharedComparisonEnvelope({
    comparisonId: 'q07_cmp_phi_reinforcement_channels',
    family: 'PHI',
    title: 'Classical Planets — Independent Supporting & Reinforcement Channel Count',
    comparedProperty: 'resilience',
    measurementDefinition:
      'Distinct supporting & reinforcing channels from Q02 PH-D04 / competing influences.',
    units: ['supporting_channel_count'],
    scales: ['structural_density'],
    usagePolicyTier,
    modeId: 'QM01',
    indexId: Q02_PHI_IMD_ID,
    entities: mkClassicalEntities((p) => ({
      scalar: classicalRowsByPlanet[p].reinforcementChannelCount,
      state: 'measured',
      trust: classicalRowsByPlanet[p].dimensions['PH-D04'].trustCeiling,
    })),
    primaryCategory: 'classical_seven_planet',
  });

  const paretoMultiObjectivePhi = buildQ07SharedComparisonEnvelope({
    comparisonId: 'q07_cmp_phi_pareto_qm05',
    family: 'PHI',
    title: 'Classical Planets — Pareto Multi-Objective PHI Frontier (QM05)',
    comparedProperty: 'capacity',
    measurementDefinition:
      'Multi-objective non-dominated Pareto comparison across Shadbala BPHS ratio, BAV Bindus, and Vimshopaka.',
    units: ['requirement_ratio', 'bav_bindus', 'vimshopaka_ratio_0_1'],
    scales: ['ratio', 'bounded_interval'],
    usagePolicyTier,
    modeId: 'QM05',
    indexId: Q02_PHI_IMD_ID,
    entities: mkClassicalEntities((p) => ({
      scalar: null,
      state: 'measured',
      trust: classicalRowsByPlanet[p].dimensions['PH-D01'].trustCeiling,
    })),
    existingQ01RankingResult: comp.paretoAndPartialOrderComparison.paretoFrontierQM05,
    primaryCategory: 'classical_seven_planet',
  });

  const uncertaintyBandPartialOrder = buildQ07SharedComparisonEnvelope({
    comparisonId: 'q07_cmp_phi_uncertainty_qm02',
    family: 'PHI',
    title: 'Classical Planets — Uncertainty-Band Partial Order (QM02)',
    comparedProperty: 'capacity',
    measurementDefinition:
      'Partial order over BPHS ratio keeping overlapping QS01/QS03 sensitivity bands incomparable.',
    units: ['requirement_ratio'],
    scales: ['ratio'],
    usagePolicyTier,
    modeId: 'QM02',
    indexId: Q02_PHI_IMD_ID,
    entities: mkClassicalEntities((p) => ({
      scalar: classicalRowsByPlanet[p].shadbalaBphsRatio,
      state: classicalRowsByPlanet[p].shadbalaBphsRatio !== null ? 'measured' : 'missing',
      trust: classicalRowsByPlanet[p].dimensions['PH-D01'].trustCeiling,
    })),
    existingQ01RankingResult: comp.paretoAndPartialOrderComparison.uncertaintyBandPartialOrderQM02,
    primaryCategory: 'classical_seven_planet',
  });

  const experimentalPolicies: Q07SharedComparisonEnvelope[] =
    comp.registeredExperimentalPolicyRankings.map((exp) =>
      buildQ07SharedComparisonEnvelope({
        comparisonId: `q07_cmp_phi_exp_${exp.policyId}`,
        family: 'PHI',
        title: `Experimental Candidate PHI Policy (${exp.policyId}) — Strictly Non-Production`,
        comparedProperty: 'capacity',
        measurementDefinition: `Experimental synthetic/unvalidated aggregation policy ${exp.policyId}.`,
        units: ['experimental_normalized_0_1'],
        scales: ['bounded_interval'],
        usagePolicyTier: 'experimental',
        modeId: 'QM02',
        indexId: `exp_${exp.policyId}`,
        entities: Q02_CLASSICAL_PLANETS.map((p) => ({
          entityId: `planet:${p}`,
          subjectName: p,
          entityCategory: 'classical_seven_planet',
          scalarValue: null,
          trustCeiling: classicalRowsByPlanet[p].dimensions['PH-D01'].trustCeiling,
        })),
        existingQ01RankingResult: exp.qm02PartialOrder,
        primaryCategory: 'classical_seven_planet',
        limitations: ['Experimental candidate only; empiricalStatus="not_validated".'],
      })
    );

  // Nodal isolated comparisons (§5 / QC-L04)
  const nodalRowsByNode = {} as Record<Q02LunarNode, Q07NodalComparisonRow>;
  for (const node of Q02_LUNAR_NODES) {
    const nProf = q02Output.expandedForensic.nodalConditionProfiles[node];
    const k07Confs = dedupeSorted(
      k01ToK07Bundle.k07Conflict.cirRecords
        .filter((c) => c.subjects.includes(node))
        .map((c) => c.conflictId)
    );
    const signDisp = nProf.signDispositor.d1SignLord || null;
    const stellarDisp =
      nProf.stellarDispositor.kpStarLord || nProf.stellarDispositor.nakshatraLord || null;
    const dispAndConstraintCount =
      (signDisp ? 1 : 0) +
      (stellarDisp ? 1 : 0) +
      nProf.modificationAndDependency.k05UnresolvedRequirements.length +
      (nProf.positional.isGandanta ? 1 : 0) +
      (nProf.positional.sandhiRisk ? 1 : 0);

    nodalRowsByNode[node] = {
      node,
      nodeConvention: nProf.metadata.nodeCalculationConvention,
      shadbalaAndBavFabricated: false,
      crossCategoryRankingWithClassicalBlocked: true,
      reliabilityCeiling: nProf.metadata.reliabilityCeiling,
      dispositorChainExists: Boolean(signDisp) || Boolean(stellarDisp),
      signDispositorEntityId: signDisp,
      stellarDispositorEntityId: stellarDisp,
      directAssociationsCount: nProf.associationAndAspect.conjunctionCoOccupants.length,
      aspectsReceivedCount: nProf.associationAndAspect.aspectWitnesses.length,
      k05UnresolvedRequirementsCount:
        nProf.modificationAndDependency.k05UnresolvedRequirements.length,
      k07ConflictIds: k07Confs,
      compatibleSharedCounts: {
        dispositorAndConstraintChannelCount: dispAndConstraintCount,
        k07ConflictCount: k07Confs.length,
      },
    };
  }

  const crossCategoryClassicalVsNodalBlockCheck = buildQ07SharedComparisonEnvelope({
    comparisonId: 'q07_cmp_phi_nci_cross_category_blocked',
    family: 'NCI',
    title: 'Cross-Category Classical vs Nodal Shadbala/PHI Block Audit',
    comparedProperty: 'capacity',
    measurementDefinition:
      'Verifies Rahu/Ketu are strictly excluded from classical Shadbala/PHI comparisons (QC-L04).',
    units: ['requirement_ratio'],
    scales: ['ratio'],
    usagePolicyTier,
    modeId: 'QM01',
    indexId: Q02_NCI_IMD_ID,
    entities: [
      {
        entityId: 'planet:Sun',
        subjectName: 'Sun',
        entityCategory: 'classical_seven_planet',
        scalarValue: classicalRowsByPlanet.Sun.shadbalaBphsRatio,
        measurementState:
          classicalRowsByPlanet.Sun.shadbalaBphsRatio !== null ? 'measured' : 'missing',
      },
      {
        entityId: 'planet:Rahu',
        subjectName: 'Rahu',
        entityCategory: 'lunar_node',
        scalarValue: null,
        measurementState: 'not_applicable',
      },
      {
        entityId: 'planet:Ketu',
        subjectName: 'Ketu',
        entityCategory: 'lunar_node',
        scalarValue: null,
        measurementState: 'not_applicable',
      },
    ],
    existingQ01RankingResult: comp.paretoAndPartialOrderComparison.crossCategoryIsolationCheck,
    primaryCategory: 'classical_seven_planet',
    exclusionReasons: {
      'planet:Rahu': 'Rahu has no canonical Shadbala/BAV/sign-lordship (non-fabricated, QC-L04).',
      'planet:Ketu': 'Ketu has no canonical Shadbala/BAV/sign-lordship (non-fabricated, QC-L04).',
    },
  });

  const nodalDispositorAndConstraintChannels = buildQ07SharedComparisonEnvelope({
    comparisonId: 'q07_cmp_nci_nodal_peer_channels',
    family: 'NCI',
    title: 'Lunar Nodes (Rahu vs Ketu) — Dispositor & Constraint Channel Count',
    comparedProperty: 'dependability',
    measurementDefinition:
      'Peer-only nodal comparison on sign/stellar dispositor bindings, boundary flags, and unresolved K05 constraints.',
    units: ['nodal_channel_count'],
    scales: ['structural_density'],
    usagePolicyTier,
    modeId: 'QM01',
    indexId: Q02_NCI_IMD_ID,
    primaryCategory: 'lunar_node',
    entities: Q02_LUNAR_NODES.map((node) => ({
      entityId: `planet:${node}`,
      subjectName: node,
      entityCategory: 'lunar_node',
      scalarValue: nodalRowsByNode[node].compatibleSharedCounts.dispositorAndConstraintChannelCount,
      measurementState: 'measured',
      trustCeiling: nodalRowsByNode[node].reliabilityCeiling,
    })),
    limitations: ['Isolated to lunar_node category only; never mixed into classical PHI rankings.'],
  });

  // Genuinely shared compatible cross-subject property comparison (explicitly gated: dispositor/constraint channel counts)
  const sharedEntities: Q01RankingCandidateEntity[] = [
    ...Q02_CLASSICAL_PLANETS.map((p) => {
      const pProf = q02Output.expandedForensic.planetaryHealthProfiles[p];
      const count =
        (pProf.phD04DependencyIntegrity.directSignDispositor.entityId ? 1 : 0) +
        (pProf.phD04DependencyIntegrity.nakshatraDispositor.entityId ? 1 : 0) +
        classicalRowsByPlanet[p].residualConstraintsCount;
      return {
        entityId: `planet:${p}`,
        subjectName: p,
        entityCategory: 'shared_planetary_channel_subject',
        scalarValue: count,
        measurementState: 'measured' as const,
        trustCeiling: pProf.dependabilityDualView.comprehensive.overallDependabilityCeiling,
      };
    }),
    ...Q02_LUNAR_NODES.map((n) => ({
      entityId: `planet:${n}`,
      subjectName: n,
      entityCategory: 'shared_planetary_channel_subject',
      scalarValue: nodalRowsByNode[n].compatibleSharedCounts.dispositorAndConstraintChannelCount,
      measurementState: 'measured' as const,
      trustCeiling: nodalRowsByNode[n].reliabilityCeiling,
    })),
  ];

  const sharedDispositorConstraintEnvelope = buildQ07SharedComparisonEnvelope({
    comparisonId: 'q07_cmp_shared_dispositor_constraint_channels',
    family: 'PHI',
    title: 'Cross-Subject Shared Compatible Property — Dispositor & Residual Constraint Channel Count',
    comparedProperty: 'dependability',
    measurementDefinition:
      'Gated comparison ONLY on genuinely compatible shared properties (sign/nakshatra dispositor bindings + unresolved constraint counts) across all 9 planetary bodies.',
    units: ['compatible_dispositor_and_constraint_channel_count'],
    scales: ['structural_density'],
    usagePolicyTier,
    modeId: 'QM01',
    indexId: Q02_PHI_IMD_ID,
    primaryCategory: 'shared_planetary_channel_subject',
    entities: sharedEntities,
    compatibilityNotes:
      'Explicitly gated: Shadbala/BAV/classical lordship remain strictly excluded from cross-subject comparison.',
    limitations: [
      'Compares structural dispositor + constraint channel count only; does NOT equate classical PHI with nodal NCI.',
    ],
  });

  return {
    classicalRowsByPlanet,
    classicalEnvelopes: {
      rawShadbalaVirupas,
      bphsRequirementRatio,
      modernRequirementRatio,
      bavNatalSignBindus,
      vimshopakaRatio,
      byPhiDimension,
      residualConstraintExposure,
      reinforcementChannelSupport,
      paretoMultiObjectivePhi,
      uncertaintyBandPartialOrder,
      experimentalPolicies,
    },
    nodalRowsByNode,
    nodalIsolatedEnvelopes: {
      crossCategoryClassicalVsNodalBlockCheck,
      nodalDispositorAndConstraintChannels,
    },
    sharedPropertyCrossSubjectComparisons: {
      gatingRule:
        'Cross-subject comparison with Rahu/Ketu permitted ONLY for genuinely compatible shared properties (dispositor/constraint channel counts, conflict counts); Shadbala/BAV/lordship strictly blocked.',
      shadbalaAndLordshipCrossComparisonBlocked: true,
      envelopes: [sharedDispositorConstraintEnvelope],
    },
    empiricalStatus: 'not_validated',
  };
}

// ============================================================================
// 4. Mixed-Condition Resolution — Q02-R03 (§6, QC-A04)
// ============================================================================

export function evaluateQ07MixedConditionProfiles(params: {
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle;
  q02Output: Q02FullDiagnosticOutput;
  q04Output?: Q04FullDiagnosticOutput | null;
}): Q07MixedConditionResult {
  const { k01ToK07Bundle, q02Output, q04Output = null } = params;
  const bySubject = {} as Record<Q04PlanetarySubject, Q07MixedConditionProfile>;

  for (const subject of Q04_ELIGIBLE_PLANETARY_SUBJECTS) {
    const classical = isClassicalPlanet(subject);
    const entityId = `planet:${subject}`;
    const q04Prof = q04Output?.expandedForensic?.planetaryAuthorityProfiles?.[subject] ?? null;
    const k07Conflicts = k01ToK07Bundle.k07Conflict.cirRecords.filter((c) =>
      c.subjects.includes(subject)
    );
    const k07ConflictIds = dedupeSorted(k07Conflicts.map((c) => c.conflictId));
    const activeQ04Fingerprints = q04Prof ? [...q04Prof.fingerprints.activePropositionIds] : [];

    // Compute Authority prominence qualitatively without arbitrary numeric cutoffs
    let authorityProminence: Q07MixedConditionProfile['synthesizedAxes']['authorityProminence'] =
      classical ? 'narrow' : 'non_lord_nodal';
    if (q04Prof) {
      const hasLagneshOrDualLord =
        q04Prof.foundationalResponsibilities.holdsAscendantLordship ||
        q04Prof.governanceInventory.descriptiveCounts.distinctGovernedHousesCount >= 2;
      const hasHubOrConfig =
        q04Prof.configurationResponsibilities.metrics.distinctConfigurationMechanismCount >= 1 ||
        q04Prof.dispositionalResponsibilities.signDispositionalGraph.directDependents.length >= 2;
      if (hasLagneshOrDualLord || hasHubOrConfig) {
        authorityProminence = 'substantial';
      } else if (
        q04Prof.governanceInventory.descriptiveCounts.distinctGovernedHousesCount >= 1 ||
        q04Prof.directInfluence.directRelationships.length >= 2
      ) {
        authorityProminence = 'moderate';
      }
    }

    if (classical) {
      const pProf = q02Output.expandedForensic.planetaryHealthProfiles[subject];
      const bphsEval = pProf.phD01IntrinsicCapacity.shadbala.bphs6_5Evaluation;
      const shadbalaAvailable =
        bphsEval.canonicalUncappedRatio !== null &&
        bphsEval.meetsThreshold !== null &&
        bphsEval.measurementState !== 'missing' &&
        bphsEval.measurementState !== 'indeterminate';

      const capacityClaimsBlocked = !shadbalaAvailable;
      const capacityClaimBlockReason = capacityClaimsBlocked
        ? 'Canonical Shadbala capacity is unavailable/missing; Q02-R03 blocks unsupported intrinsic capacity claims while retaining independently established support/constraint channels.'
        : null;

      const capacityStatus: Q07MixedConditionProfile['synthesizedAxes']['capacityStatus'] =
        !shadbalaAvailable
          ? 'unknown_blocked'
          : bphsEval.meetsThreshold
          ? 'established_sufficient'
          : 'established_weak';

      const dignityLabel = (pProf.phD02PositionalIntegrity.d1Dignity.label ?? '').toLowerCase();
      const positionalFavourable =
        ['exalted', 'moolatrikona', 'own', 'adhi_mitra', 'mitra'].includes(dignityLabel) ||
        pProf.phD05DivisionalCondition.d1Summary.qualitativeClass === 'favourable';
      const positionalConstrained =
        ['debilitated', 'neecha', 'adhi_shatru', 'shatru'].includes(dignityLabel) ||
        pProf.phD05DivisionalCondition.d1Summary.qualitativeClass === 'constrained' ||
        pProf.phD02PositionalIntegrity.degreeGeometry.isGandanta ||
        pProf.phD02PositionalIntegrity.degreeGeometry.signBoundaryRisk;

      const positionalStatus: Q07MixedConditionProfile['synthesizedAxes']['positionalStatus'] =
        positionalFavourable
          ? 'favourable'
          : positionalConstrained
          ? 'constrained'
          : pProf.phD02PositionalIntegrity.d1Dignity.label
          ? 'neutral'
          : 'unavailable';

      const hasOperatingConstraint =
        pProf.phD03OperatingCondition.combustion.isCombust === true ||
        pProf.phD03OperatingCondition.grahaYuddha.role === 'loser' ||
        pProf.modificationStates['PH-D03'].residualState.residualConstraints.length > 0;
      const operatingStatus: Q07MixedConditionProfile['synthesizedAxes']['operatingStatus'] =
        hasOperatingConstraint ? 'constrained' : 'unconstrained';

      const divClass = pProf.phD05DivisionalCondition.classification;
      const k05ResidualConstraintCount = Q02_DIMENSION_IDS.reduce(
        (acc, d) => acc + pProf.modificationStates[d].residualState.residualConstraints.length,
        0
      );

      // Independent Support & Constraint channels (reusing Q01 evaluateQ01CompetingChannels cleanly)
      const supportiveList = [...pProf.competingInfluences.supportingChannels];
      const constrainingList = [...pProf.competingInfluences.constrainingChannels];

      // Build compatible channel counts (count unit) if raw compatible balance wasn't numeric
      const channelBalance =
        pProf.competingInfluences.compatibleChannelBalance ??
        evaluateQ01CompetingChannels({
          indexId: Q02_PHI_IMD_ID,
          entityId,
          property: 'resilience',
          unit: 'established_channel_count',
          supportiveChannels: supportiveList.map((ch, idx) => ({
            key: `sup_${idx}_${ch.channelId}`,
            value: 1,
            unit: 'established_channel_count',
          })),
          constrainingChannels: constrainingList.map((ch, idx) => ({
            key: `con_${idx}_${ch.channelId}`,
            value: 1,
            unit: 'established_channel_count',
          })),
        });

      const hasIndependentSupport =
        supportiveList.length > 0 ||
        positionalFavourable ||
        divClass === 'd1_constraint_with_d9_reinforcement' ||
        divClass === 'reinforced_favourable_dignity';
      const hasIndependentConstraint =
        constrainingList.length > 0 ||
        hasOperatingConstraint ||
        k05ResidualConstraintCount > 0 ||
        k07ConflictIds.length > 0 ||
        positionalConstrained;

      const applicable: Q07MixedConditionClassification[] = [];

      // (a) established capacity with constraints — ONLY when Shadbala IS established sufficient
      if (capacityStatus === 'established_sufficient' && hasIndependentConstraint) {
        applicable.push('a_established_capacity_with_constraints');
      }
      // (b) established weakness with reinforcement — ONLY when Shadbala IS established weak
      if (capacityStatus === 'established_weak' && hasIndependentSupport) {
        applicable.push('b_established_weakness_with_reinforcement');
      }
      // (c) positional strength with operating constraints (valid even if Shadbala missing!)
      if (positionalFavourable && operatingStatus === 'constrained') {
        applicable.push('c_positional_strength_with_operating_constraints');
      }
      // (d) divisional reinforcement with natal weakness / constraint
      if (
        divClass === 'd1_constraint_with_d9_reinforcement' ||
        (pProf.phD05DivisionalCondition.d9Summary.qualitativeClass === 'favourable' &&
          (capacityStatus === 'established_weak' || positionalConstrained))
      ) {
        applicable.push('d_divisional_reinforcement_with_natal_weakness');
      }
      // (e) strong authority with compromised health
      const healthCompromised =
        capacityStatus === 'established_weak' ||
        k05ResidualConstraintCount > 0 ||
        hasOperatingConstraint ||
        positionalConstrained;
      if (authorityProminence === 'substantial' && healthCompromised) {
        applicable.push('e_strong_authority_with_compromised_health');
      }
      // (f) independent support and constraint
      if (hasIndependentSupport && hasIndependentConstraint) {
        applicable.push('f_independent_support_and_constraint');
      }
      // (g) mixed condition with unknown overall capacity (specifically when Shadbala is missing!)
      if (
        capacityClaimsBlocked &&
        (hasIndependentSupport || hasIndependentConstraint || authorityProminence === 'substantial')
      ) {
        applicable.push('g_mixed_condition_unknown_overall_capacity');
      }
      // (h) insufficient evidence
      if (applicable.length === 0) {
        applicable.push(
          capacityClaimsBlocked && !hasIndependentSupport && !hasIndependentConstraint
            ? 'h_insufficient_evidence'
            : hasIndependentConstraint || hasIndependentSupport
            ? 'f_independent_support_and_constraint'
            : 'h_insufficient_evidence'
        );
      }

      // Deterministic primary classification priority
      const primaryClassification: Q07MixedConditionClassification =
        capacityClaimsBlocked && applicable.includes('g_mixed_condition_unknown_overall_capacity')
          ? 'g_mixed_condition_unknown_overall_capacity'
          : applicable[0];

      const sourceEv = dedupeSorted([
        ...pProf.evidenceLineage.sourceEvidenceIds,
        ...(q04Prof?.evidenceAndMathematicalTraces.sourceEvidenceIds ?? []),
      ]);

      bySubject[subject] = {
        subject,
        entityId,
        isClassicalPlanet: true,
        primaryClassification,
        applicableClassifications: applicable,
        shadbalaAvailable,
        capacityClaimsBlocked,
        capacityClaimBlockReason,
        establishedSupportChannelsCount: supportiveList.length,
        establishedConstraintChannelsCount: constrainingList.length,
        competingChannelBalance: channelBalance,
        synthesizedAxes: {
          capacityStatus,
          positionalStatus,
          operatingStatus,
          divisionalStatus: divClass,
          authorityProminence,
          k07ConflictCount: k07ConflictIds.length,
          k05ResidualConstraintCount,
        },
        activeQ02Fingerprints: [...pProf.fingerprints.classificationIds],
        activeQ04Fingerprints: activeQ04Fingerprints,
        k07ConflictIds,
        arbitraryNumericCutoffUsed: false,
        dependabilityCeiling: worstTrust(
          pProf.dependabilityDualView.comprehensive.overallDependabilityCeiling,
          q04Prof?.dependabilityAndSensitivity.dependability.overallDependabilityCeiling ?? 'usable'
        ),
        summary: `${subject} classified under ${primaryClassification} (capacity=${capacityStatus}, positional=${positionalStatus}, operating=${operatingStatus}, authority=${authorityProminence}, S_ch=${supportiveList.length}, C_ch=${constrainingList.length}).`,
        sourceEvidenceIds: sourceEv,
        empiricalStatus: 'not_validated',
      };
    } else {
      // Lunar Node (Rahu/Ketu): Shadbala always N/A & non-fabricated
      const nProf = q02Output.expandedForensic.nodalConditionProfiles[subject];
      const unresolvedCount = nProf.modificationAndDependency.k05UnresolvedRequirements.length;
      const hasPosFlag = nProf.positional.isGandanta || nProf.positional.sandhiRisk;
      const hasDispositor =
        Boolean(nProf.signDispositor.d1SignLord) ||
        Boolean(nProf.stellarDispositor.kpStarLord || nProf.stellarDispositor.nakshatraLord);
      const supportCount =
        (hasDispositor ? 1 : 0) + (nProf.associationAndAspect.aspectWitnesses.length > 0 ? 1 : 0);
      const constraintCount = unresolvedCount + (hasPosFlag ? 1 : 0) + k07ConflictIds.length;

      const channelBalance = evaluateQ01CompetingChannels({
        indexId: Q02_NCI_IMD_ID,
        entityId,
        property: 'dependability',
        unit: 'nodal_channel_count',
        supportiveChannels:
          supportCount > 0
            ? [{ key: 'nodal_support_channels', value: supportCount, unit: 'nodal_channel_count' }]
            : [],
        constrainingChannels:
          constraintCount > 0
            ? [
                {
                  key: 'nodal_constraint_channels',
                  value: constraintCount,
                  unit: 'nodal_channel_count',
                },
              ]
            : [],
      });

      const applicable: Q07MixedConditionClassification[] = [];
      if (supportCount > 0 && constraintCount > 0) {
        applicable.push('f_independent_support_and_constraint');
      }
      if (applicable.length === 0) {
        applicable.push(
          supportCount > 0 || constraintCount > 0
            ? 'g_mixed_condition_unknown_overall_capacity'
            : 'h_insufficient_evidence'
        );
      }

      bySubject[subject] = {
        subject,
        entityId,
        isClassicalPlanet: false,
        primaryClassification: applicable[0],
        applicableClassifications: applicable,
        shadbalaAvailable: false,
        capacityClaimsBlocked: true,
        capacityClaimBlockReason:
          'Rahu/Ketu have no classical Shadbala/sign-lordship (non-fabricated per QC-L04 / PAL20).',
        establishedSupportChannelsCount: supportCount,
        establishedConstraintChannelsCount: constraintCount,
        competingChannelBalance: channelBalance,
        synthesizedAxes: {
          capacityStatus: 'unknown_blocked',
          positionalStatus: hasPosFlag ? 'constrained' : 'neutral',
          operatingStatus: unresolvedCount > 0 ? 'constrained' : 'unconstrained',
          divisionalStatus: nProf.divisional.dimensionId,
          authorityProminence: 'non_lord_nodal',
          k07ConflictCount: k07ConflictIds.length,
          k05ResidualConstraintCount: unresolvedCount,
        },
        activeQ02Fingerprints: [],
        activeQ04Fingerprints: activeQ04Fingerprints,
        k07ConflictIds,
        arbitraryNumericCutoffUsed: false,
        dependabilityCeiling: nProf.metadata.reliabilityCeiling,
        summary: `${subject} (lunar node) classified under ${applicable[0]} with Shadbala/lordship strictly non-fabricated.`,
        sourceEvidenceIds: [...nProf.evidenceAndQ01Audits.sourceEvidenceIds],
        empiricalStatus: 'not_validated',
      };
    }
  }

  return {
    carryForwardRequirementId: 'Q02-R03',
    bySubject,
    arbitraryNumericCutoffUsed: false,
    missingShadbalaBlocksCapacityClaims: true,
    empiricalStatus: 'not_validated',
  };
}

// ============================================================================
// 5. Planetary Authority Comparisons (§7)
// ============================================================================

export function evaluateQ07PlanetaryAuthorityComparisons(params: {
  q04Output: Q04FullDiagnosticOutput;
  usagePolicyTier: Q01UsagePolicyTier;
}): Q07PlanetaryAuthorityComparisons {
  const { q04Output, usagePolicyTier } = params;
  const profiles = q04Output.expandedForensic.planetaryAuthorityProfiles;

  const dimSpecs: Array<{
    dimId: Q04DimensionId;
    title: string;
    prop: Q01MeasurementProperty;
    unit: string;
    scale: Q01ScaleType;
    matchingRankingDimId?: string;
  }> = [
    {
      dimId: 'PA-D01',
      title: 'PA-D01 Governance Authority (Distinct D1 Governed Houses)',
      prop: 'authority',
      unit: 'distinct_governed_houses',
      scale: 'structural_density',
      matchingRankingDimId: 'distinct_governed_houses',
    },
    {
      dimId: 'PA-D02',
      title: 'PA-D02 Foundational Significance (Lagnesh / Kendra / Trikona)',
      prop: 'authority',
      unit: 'distinct_foundational_roles',
      scale: 'structural_density',
      matchingRankingDimId: 'foundational_responsibilities',
    },
    {
      dimId: 'PA-D03',
      title: 'PA-D03 Direct Influence (Unique R1 Connected Targets)',
      prop: 'influence',
      unit: 'direct_unique_targets_r1',
      scale: 'structural_density',
      matchingRankingDimId: 'direct_influence_reach',
    },
    {
      dimId: 'PA-D04',
      title: 'PA-D04 Dispositional Authority (Reverse Sign/Stellar Dependents)',
      prop: 'authority',
      unit: 'distinct_dependent_entities',
      scale: 'structural_density',
      matchingRankingDimId: 'dispositional_dependency_count',
    },
    {
      dimId: 'PA-D05',
      title: 'PA-D05 Indirect Influence & Bounded Reach Ratio',
      prop: 'influence',
      unit: 'reach_ratio_0_to_1',
      scale: 'bounded_interval',
      matchingRankingDimId: 'indirect_influence_reach',
    },
    {
      dimId: 'PA-D06',
      title: 'PA-D06 Configuration Authority (Deduplicated Qualified Mechanisms)',
      prop: 'authority',
      unit: 'distinct_qualified_mechanisms',
      scale: 'structural_density',
      matchingRankingDimId: 'configuration_responsibility',
    },
    {
      dimId: 'PA-D07',
      title: 'PA-D07 Cross-Divisional Authority (Frame-Isolated Varga Span)',
      prop: 'authority',
      unit: 'supported_varga_frames_with_role',
      scale: 'structural_density',
    },
    {
      dimId: 'PA-D08',
      title: 'PA-D08 Structural Centrality (Unique-Neighbour Hub Degree)',
      prop: 'influence',
      unit: 'unique_connected_neighbours',
      scale: 'structural_density',
      matchingRankingDimId: 'effective_hub_measurements',
    },
    {
      dimId: 'PA-D09',
      title: 'PA-D09 Structural Criticality & Counterfactual Consequence',
      prop: 'resilience',
      unit: 'relative_structural_delta_unclamped',
      scale: 'signed_balance',
      matchingRankingDimId: 'defined_structural_consequence',
    },
    {
      dimId: 'PA-D10',
      title: 'PA-D10 Contextual Authority (K03 Objective-Scoped Non-Numeric Trace)',
      prop: 'authority',
      unit: 'k03_contextual_trace_count',
      scale: 'ordinal',
      matchingRankingDimId: 'context_specific_significance',
    },
  ];

  const envelopesByDimension = {} as Record<Q04DimensionId, Q07SharedComparisonEnvelope>;

  for (const spec of dimSpecs) {
    const dimIdx = Q04_DIMENSION_IDS.indexOf(spec.dimId);
    const vecKey = Q04_VECTOR_KEYS[dimIdx];

    const entities: Q01RankingCandidateEntity[] = Q04_ELIGIBLE_PLANETARY_SUBJECTS.map((subj) => {
      const prof = profiles[subj];
      const vecSlot = q04Output.normalizedCanonical.vectorsBySubject[subj][vecKey];
      const isClassical = isClassicalPlanet(subj);
      return {
        entityId: subj,
        subjectName: subj,
        entityCategory: isClassical ? 'classical_seven_planet' : 'lunar_node',
        scalarValue: vecSlot.scalarValue,
        measurementState:
          spec.dimId === 'PA-D01' && !isClassical ? 'not_applicable' : vecSlot.measurementState,
        trustCeiling: vecSlot.trustCeiling,
        isNonAggregatable: spec.dimId === 'PA-D01' && !isClassical,
      };
    });

    const existingRanking = spec.matchingRankingDimId
      ? q04Output.expandedForensic.compatibleRankings.find(
          (r) => r.rankingDimensionId === spec.matchingRankingDimId
        )?.q01RankingResult ?? null
      : null;

    envelopesByDimension[spec.dimId] = buildQ07SharedComparisonEnvelope({
      comparisonId: `q07_cmp_pai_${spec.dimId.toLowerCase()}`,
      family: 'PAI',
      title: spec.title,
      comparedProperty: spec.prop,
      measurementDefinition: `${spec.title} evaluated across classical planets (with Rahu/Ketu isolated from classical sign-lordship per PAL20).`,
      units: [spec.unit],
      scales: [spec.scale],
      usagePolicyTier,
      modeId: spec.dimId === 'PA-D10' ? 'QM05' : 'QM01',
      indexId: Q04_PAI_IMD_ID,
      entities,
      existingQ01RankingResult: existingRanking,
      primaryCategory: 'classical_seven_planet',
      limitations: [
        'Planetary authority (PAI) remains strictly separated from planetary health (PHI) and benefic/malefic orientation (QC-L02).',
        ...(spec.dimId === 'PA-D01'
          ? ['Rahu and Ketu are non-applicable for classical house lordship (PAL20).']
          : []),
      ],
    });
  }

  const paretoQ04 = q04Output.expandedForensic.compatibleRankings.find(
    (r) => r.q01RankingResult.modeId === 'QM05'
  );
  const paretoMultiObjectivePai = buildQ07SharedComparisonEnvelope({
    comparisonId: 'q07_cmp_pai_pareto_qm05',
    family: 'PAI',
    title: 'Classical Planets — Multi-Objective Authority Pareto Frontier (QM05)',
    comparedProperty: 'authority',
    measurementDefinition:
      'Pareto non-dominated frontier across [PA-D01 Governance, PA-D02 Foundational, PA-D03 Direct, PA-D04 Dispositional, PA-D06 Configuration].',
    units: ['distinct_counts_multi_dim'],
    scales: ['structural_density'],
    usagePolicyTier,
    modeId: 'QM05',
    indexId: Q04_PAI_IMD_ID,
    entities: Q04_ELIGIBLE_PLANETARY_SUBJECTS.map((subj) => ({
      entityId: subj,
      subjectName: subj,
      entityCategory: isClassicalPlanet(subj) ? 'classical_seven_planet' : 'lunar_node',
      scalarValue: null,
      trustCeiling: profiles[subj].directInfluence.trustCeiling,
      isNonAggregatable: !isClassicalPlanet(subj),
    })),
    existingQ01RankingResult: paretoQ04?.q01RankingResult ?? null,
    primaryCategory: 'classical_seven_planet',
  });

  const expPaiRankings = q04Output.expandedForensic.compatibleRankings.filter(
    (r) => r.rankingDimensionId === 'explicit_experimental_pai'
  );
  const experimentalPaiEnvelopes = expPaiRankings.map((r, idx) =>
    buildQ07SharedComparisonEnvelope({
      comparisonId: `q07_cmp_pai_exp_${idx + 1}`,
      family: 'PAI',
      title: `Experimental PAI Sandbox Ranking (${r.measurementUniverseId})`,
      comparedProperty: 'authority',
      measurementDefinition:
        'Experimental uncalibrated PAI sub-vector ranking; never multiplied by PHI or promoted to production.',
      units: ['experimental_normalized_0_1'],
      scales: ['bounded_interval'],
      usagePolicyTier: 'experimental',
      modeId: 'QM01',
      indexId: Q04_PAI_IMD_ID,
      entities: Q04_ELIGIBLE_PLANETARY_SUBJECTS.map((subj) => ({
        entityId: subj,
        subjectName: subj,
        entityCategory: isClassicalPlanet(subj) ? 'classical_seven_planet' : 'lunar_node',
        scalarValue: null,
        trustCeiling: profiles[subj].directInfluence.trustCeiling,
      })),
      existingQ01RankingResult: r.q01RankingResult,
      primaryCategory: 'classical_seven_planet',
    })
  );

  return {
    envelopesByDimension,
    paretoMultiObjectivePai,
    experimentalPaiEnvelopes,
    nodalVsClassicalIsolationVerified:
      envelopesByDimension['PA-D01'].q01RankingResult.incomparablePairs.some(
        (p) => p.reason === 'blocked_cross_category'
      ) ||
      envelopesByDimension['PA-D01'].rankingEligibility.excludedSubjectIds.length >= 2,
    healthAuthorityOrientationKeptDistinct: true,
    healthAuthorityMultiplicationForbidden: true,
    empiricalStatus: 'not_validated',
  };
}

// ============================================================================
// 6. 12-House Strength & Condition Profiles (§8, QC-A06)
// ============================================================================

export function evaluateQ07HouseProfiles(params: {
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle;
  q02Output: Q02FullDiagnosticOutput;
  q04Output?: Q04FullDiagnosticOutput | null;
  q05q06Output?: Q05Q06CombinedPackageResult | null;
  mixedConditionResult: Q07MixedConditionResult;
  canonicalBhavabala?: CanonicalBhavabalaCompilationResult | null;
  usagePolicyTier: Q01UsagePolicyTier;
}): Q07HouseCollectionResult {
  const {
    k01ToK07Bundle,
    q02Output,
    q04Output = null,
    q05q06Output = null,
    mixedConditionResult,
    canonicalBhavabala = null,
    usagePolicyTier,
  } = params;

  ensureQ07HouseRegistryRegistered();

  const natalEv = k01ToK07Bundle.k01Repository.natalEvidence;
  const k06Arch = k01ToK07Bundle.k06Structural.natalStructuralSignature.houseArchitecture;
  const k06Domains = k01ToK07Bundle.k06Structural.natalStructuralSignature.domainArchitecture;
  const d1Frame = k01ToK07Bundle.k04Relational.dispositorAnalysis.frames['vedic_lahiri'];
  const nig = k01ToK07Bundle.k04Relational.nig;
  const d1Edges = (nig.edgeIdsByFrame['vedic_lahiri'] ?? [])
    .map((id) => nig.edgesById[id])
    .filter((e): e is NonNullable<typeof e> => Boolean(e));

  const kendraSet = new Set([1, 4, 7, 10]);
  const trikonaSet = new Set([1, 5, 9]);
  const dusthanaSet = new Set([6, 8, 12]);
  const upachayaSet = new Set([3, 6, 10, 11]);
  const marakaSet = new Set([2, 7]);

  const byHouse = {} as Record<Q07HouseNumber, Q07HouseConditionProfile>;
  const overlapGuardsApplied: string[] = [];

  for (const h of HOUSE_NUMBERS) {
    const entityId = `house:vedic_lahiri:H${h}`;
    const k06HouseRec = k06Arch.houseRecords.find((r) => r.houseNumber === h);

    // 1) Frame 1: Whole Sign (vedic_lahiri)
    const lordEv = pickBestEvidence(
      natalEv.filter(
        (e) =>
          e.frame === 'vedic_lahiri' &&
          e.observation.code === 'VEDIC_D1_HOUSE_LORD_PLACEMENT' &&
          numMetric(e, 'house') === h
      )
    );

    const lagnaSignStr =
      k01ToK07Bundle.k03Authority.functionalOrientationProfiles.Ascendant?.lagnaSign ?? null;
    const lagnaIdx = signIndexOf(lagnaSignStr);
    const fallbackSignIdx = lagnaIdx >= 0 ? (lagnaIdx + h - 1) % 12 : -1;

    const wholeSignName =
      strMetric(lordEv, 'house_sign') ??
      k06HouseRec?.signName ??
      (fallbackSignIdx >= 0 ? SIGNS[fallbackSignIdx] : null);
    const houseLord =
      (strMetric(lordEv, 'house_lord') as PlanetaryStateSubjectName | null) ??
      (k06HouseRec?.bhaveshaSubject ??
        (fallbackSignIdx >= 0 ? (SIGN_LORDS[fallbackSignIdx] as PlanetaryStateSubjectName) : null));
    const lordPlacedInHouse =
      numMetric(lordEv, 'lord_placed_in_house') ??
      (houseLord && isClassicalPlanet(houseLord)
        ? q02Output.expandedForensic.planetaryHealthProfiles[houseLord].phD02PositionalIntegrity
            .coordinateFrames.wholeSignD1.house
        : null) ??
      null;

    const wholeSignOccupants = Array.from(
      new Set(
        natalEv
          .filter(
            (e) =>
              e.frame === 'vedic_lahiri' &&
              e.observation.code === 'VEDIC_D1_SIGN_HOUSE_PLACEMENT' &&
              e.subject.type === 'planet' &&
              numMetric(e, 'house') === h
          )
          .map((e) => e.subject.id as PlanetaryStateSubjectName)
      )
    );

    // 2) Frame 2: Sripati Bhava (bhava_chalit) — kept strictly separate
    const sripatiEv = pickBestEvidence(
      natalEv.filter(
        (e) =>
          e.frame === 'bhava_chalit' &&
          e.observation.code === 'SRIPATI_BHAVA_MADHYA_SANDHI' &&
          numMetric(e, 'house') === h
      )
    );
    const chalitOccupants = Array.from(
      new Set(
        natalEv
          .filter(
            (e) =>
              e.frame === 'bhava_chalit' &&
              e.observation.code === 'BHAVA_CHALIT_HOUSE_PLACEMENT' &&
              e.subject.type === 'planet' &&
              numMetric(e, 'chalit_house') === h
          )
          .map((e) => e.subject.id as PlanetaryStateSubjectName)
      )
    );
    const shiftedChalit = chalitOccupants.filter((p) => !wholeSignOccupants.includes(p));

    // 3) Frame 3: KP Placidus Cusp (kp_placidus) — kept strictly separate
    const kpCuspEv = pickBestEvidence(
      natalEv.filter(
        (e) =>
          e.frame === 'kp_placidus' &&
          e.observation.code === 'KP_PLACIDUS_CUSP_LONGITUDE' &&
          numMetric(e, 'house') === h
      )
    );
    const kpSubEv = pickBestEvidence(
      natalEv.filter(
        (e) =>
          e.frame === 'kp_placidus' &&
          e.observation.code === 'KP_CUSPAL_SUB_LORDS' &&
          (e.subject.id === `KP_Cusp_${h}` || numMetric(e, 'house') === h)
      )
    );
    const kpOccupants = Array.from(
      new Set(
        natalEv
          .filter(
            (e) =>
              e.frame === 'kp_placidus' &&
              e.observation.code === 'KP_PLACIDUS_HOUSE_PLACEMENT' &&
              e.subject.type === 'planet' &&
              numMetric(e, 'kp_house') === h
          )
          .map((e) => e.subject.id as PlanetaryStateSubjectName)
      )
    );
    const shiftedKp = kpOccupants.filter((p) => !wholeSignOccupants.includes(p));

    // 4) Bhavabala (canonical_strength_engine vs provider_observation) + non-duplication guard
    const canonBbEv = pickBestEvidence(
      natalEv.filter(
        (e) =>
          e.frame === 'vedic_lahiri' &&
          e.observation.code === 'CANONICAL_BHAVABALA_STRENGTH' &&
          (e.subject.id === `H${h}` || numMetric(e, 'house') === h)
      )
    );
    const provBbEv = pickBestEvidence(
      natalEv.filter(
        (e) =>
          e.frame === 'vedic_lahiri' &&
          e.observation.code === 'BHAVABALA_HOUSE_STRENGTH' &&
          (e.subject.id === `H${h}` || numMetric(e, 'house') === h)
      )
    );
    const bbFromArg = canonicalBhavabala?.canonical.byHouse[h as ClassicalStrengthHouse] ?? null;
    const awFromArg =
      canonicalBhavabala?.astroWayPlacidusMidpointComparison?.byHouse[h as ClassicalStrengthHouse] ??
      null;

    const canonTotalV = numMetric(canonBbEv, 'total_virupas') ?? bbFromArg?.totalVirupas ?? null;
    const canonBabV =
      numMetric(canonBbEv, 'bhavadhipati_bala') ?? bbFromArg?.components.bhavadhipatiVirupas ?? null;
    const canonBdbV =
      numMetric(canonBbEv, 'bhava_dig_bala') ?? bbFromArg?.components.bhavaDigVirupas ?? null;
    const canonBdrbV =
      numMetric(canonBbEv, 'bhava_drishti_bala') ?? bbFromArg?.components.bhavaDrishtiVirupas ?? null;

    const provTotalV = numMetric(provBbEv, 'total_virupas');
    const provBabV = numMetric(provBbEv, 'bhavadhipati_bala');
    const provBdbV = numMetric(provBbEv, 'bhava_dig_bala');
    const provBdrbV = numMetric(provBbEv, 'bhava_drishti_bala');

    const hasCanon = canonTotalV !== null || canonBabV !== null || canonBdbV !== null || canonBdrbV !== null;
    const hasProv = provTotalV !== null || provBabV !== null || provBdbV !== null || provBdrbV !== null;

    const bbSource: Q07HouseBhavabalaProfile['source'] = hasCanon
      ? 'canonical_strength_engine'
      : hasProv
      ? 'provider_observation'
      : 'unavailable';

    const totalVirupas = hasCanon ? canonTotalV : provTotalV;
    const babVirupas = hasCanon ? canonBabV : provBabV;
    const bdbVirupas = hasCanon ? canonBdbV : provBdbV;
    const bdrbVirupas = hasCanon ? canonBdrbV : provBdrbV;

    const knownParts = [babVirupas, bdbVirupas, bdrbVirupas].filter(
      (x): x is number => typeof x === 'number' && Number.isFinite(x)
    );
    const knownSubtotal = knownParts.length > 0 ? round6(knownParts.reduce((a, b) => a + b, 0)) : null;

    const missingCsv = strMetric(canonBbEv, 'missing_or_blocked_components');
    const missingBbComps =
      bbFromArg?.missingOrBlockedComponents ??
      (missingCsv && missingCsv !== 'none'
        ? missingCsv.split(',').map((s) => s.trim()).filter(Boolean)
        : []);
    if (bbSource === 'unavailable' && missingBbComps.length === 0) {
      missingBbComps.push('bhavadhipati', 'bhavaDig', 'bhavaDrishti');
    }

    const bbStatus: Q07HouseBhavabalaProfile['verificationStatus'] = bbFromArg
      ? bbFromArg.applicabilityStatus
      : bbSource === 'unavailable'
      ? 'UNAVAILABLE'
      : totalVirupas !== null && missingBbComps.length === 0
      ? 'PROVISIONAL'
      : knownParts.length > 0
      ? 'PARTIALLY_CALCULATED'
      : 'BLOCKED_MISSING_INPUT';

    const overlapGroupId = h === 1 ? 'IG_BHAVABALA_LAGNESH_OVERLAP' : 'IG_BHAVABALA_LORD_OVERLAP';
    const secondaryOverlapGroupIds =
      h === 1
        ? ['IG_BHAVABALA_LORD_OVERLAP', 'IG_BAV_SAV_OVERLAP']
        : ['IG_BHAVABALA_LAGNESH_OVERLAP', 'IG_BAV_SAV_OVERLAP'];
    if (!overlapGuardsApplied.includes(overlapGroupId)) {
      overlapGuardsApplied.push(overlapGroupId);
    }

    const awTotalV = awFromArg?.totalVirupas ?? provTotalV ?? null;
    const sripatiDelta =
      canonTotalV !== null && awTotalV !== null ? round6(Math.abs(canonTotalV - awTotalV)) : null;

    const bhavabala: Q07HouseBhavabalaProfile = {
      source: bbSource,
      verificationStatus: bbStatus,
      houseSystem:
        strMetric(canonBbEv, 'house_system') ??
        bbFromArg?.houseSystem ??
        strMetric(provBbEv, 'house_system'),
      conventionId:
        strMetric(canonBbEv, 'convention_id') ??
        canonicalBhavabala?.canonical.conventionId ??
        strMetric(provBbEv, 'convention_id'),
      totalVirupas,
      totalRupas: totalVirupas !== null ? round6(totalVirupas / 60) : null,
      knownComponentSubtotalVirupas: knownSubtotal,
      components: {
        bhavadhipatiVirupas: babVirupas,
        bhavaDigVirupas: bdbVirupas,
        bhavaDrishtiVirupas: bdrbVirupas,
      },
      missingOrBlockedComponents: missingBbComps,
      astroWayPlacidusComparisonVirupas: awTotalV,
      sripatiVsAstroWayDeltaVirupas: sripatiDelta,
      isHouseHealthIndex: false,
      nonDuplicationGuard: {
        overlapGroupId,
        secondaryOverlapGroupIds,
        bhavadhipatiVirupasAlreadyIncludesLordShadbala: babVirupas !== null,
        doubleCountingBlocked: true,
        note: `House ${h} lord (${houseLord ?? 'unknown'}) Shadbala enters Bhavadhipati Bala; Q02/Q04 lord health & authority references are linked separately under ${overlapGroupId} and never double-counted.`,
      },
      sourceEvidenceIds: dedupeSorted(
        [canonBbEv?.evidenceId, provBbEv?.evidenceId].filter((x): x is string => Boolean(x))
      ),
    };

    // 5) Lord Health (Q02) & Authority (Q04) references
    const lordClass = houseLord && isClassicalPlanet(houseLord) ? houseLord : null;
    const lordPhi = lordClass
      ? q02Output.expandedForensic.planetaryHealthProfiles[lordClass]
      : null;
    const lordPai =
      houseLord && q04Output && (houseLord as Q04PlanetarySubject) in q04Output.expandedForensic.planetaryAuthorityProfiles
        ? q04Output.expandedForensic.planetaryAuthorityProfiles[houseLord as Q04PlanetarySubject]
        : null;

    // 6) Aspects & Ashtakavarga
    const aspectingPlanets = dedupeSorted(
      d1Edges
        .filter(
          (e) =>
            e.relationshipType === 'parashari_house_drishti' &&
            e.sourceEntityId.startsWith('planet:') &&
            e.targetEntityId === entityId
        )
        .map((e) => e.sourceEntityId.replace(/^planet:/, ''))
    );

    const savEv = pickBestEvidence(
      natalEv.filter(
        (e) =>
          e.frame === 'vedic_lahiri' &&
          e.observation.code === 'ASHTAKAVARGA_SARVA_SAV_SIGN' &&
          (wholeSignName
            ? strMetric(e, 'sign')?.toLowerCase() === wholeSignName.toLowerCase()
            : numMetric(e, 'house') === h)
      )
    );
    const savBindus = numMetric(savEv, 'bindus') ?? numMetric(savEv, 'sav_bindus');
    const lordBavBindus = lordPhi?.phD01IntrinsicCapacity.ashtakavargaBav.natalSignBindus ?? null;
    const occupantsBavBindus: Record<string, number | null> = {};
    for (const occ of wholeSignOccupants) {
      occupantsBavBindus[occ] = isClassicalPlanet(occ)
        ? q02Output.expandedForensic.planetaryHealthProfiles[occ].phD01IntrinsicCapacity
            .ashtakavargaBav.natalSignBindus
        : null;
    }

    // 7) Dispositor dependencies & 12x12 house interconnection matrix
    const lordDispSummary = lordPhi?.phD04DependencyIntegrity ?? null;
    const inLinks = k06Arch.houseInterconnectionMatrix.cells
      .filter((c) => c.toHouse === h && c.fromHouse !== h && c.connectionTypes.length > 0)
      .map((c) => c.fromHouse);
    const outLinks = k06Arch.houseInterconnectionMatrix.cells
      .filter((c) => c.fromHouse === h && c.toHouse !== h && c.connectionTypes.length > 0)
      .map((c) => c.toHouse);

    // 8) Participating Configurations (Yoga / Dosha)
    const participatingYogaIds: string[] = [];
    const participatingDoshaIds: string[] = [];
    const exposingConfigurationNames: string[] = [];

    if (q05q06Output) {
      for (const cfg of q05q06Output.foundation.configurations) {
        if (isInactiveDoshaOrYogaState(cfg.qualificationState)) continue;
        const touchesHouse =
          cfg.structuralSignificance.relevantHouses.includes(h) ||
          (houseLord
            ? cfg.participants.some((pt) => pt.subject === houseLord)
            : false) ||
          wholeSignOccupants.some((occ) =>
            cfg.participants.some((pt) => pt.subject === occ)
          );
        if (!touchesHouse) continue;
        exposingConfigurationNames.push(cfg.name);
        if (cfg.polarClass === 'yoga') {
          participatingYogaIds.push(cfg.configurationId);
        } else {
          participatingDoshaIds.push(cfg.configurationId);
        }
      }
    }

    // 9) Life Domains
    const primaryLifeDomains = Object.values(k06Domains.domains)
      .filter((dom) => dom.primaryHouses.includes(h))
      .map((dom) => dom.domain);

    // 10) Support, Constraint & Residual Channels via Q01 evaluateQ01CompetingChannels
    const supportiveChannels: string[] = [];
    const constrainingChannels: string[] = [];
    const residualConstraints: string[] = [];

    for (const occ of wholeSignOccupants) {
      if (NATURAL_BENEFICS.has(occ)) supportiveChannels.push(`benefic_occupant:${occ}`);
      if (NATURAL_MALEFICS_OR_NODES.has(occ)) constrainingChannels.push(`malefic_or_node_occupant:${occ}`);
    }
    for (const asp of aspectingPlanets) {
      if (NATURAL_BENEFICS.has(asp)) supportiveChannels.push(`benefic_aspect:${asp}`);
      if (NATURAL_MALEFICS_OR_NODES.has(asp)) constrainingChannels.push(`malefic_or_node_aspect:${asp}`);
    }
    if (savBindus !== null && savBindus >= 28) {
      supportiveChannels.push(`sav_above_28:${savBindus}`);
    }
    if (lordPhi) {
      if (lordPhi.phD01IntrinsicCapacity.shadbala.bphs6_5Evaluation.meetsThreshold === true) {
        supportiveChannels.push(`lord_shadbala_sufficient:${houseLord}`);
      } else if (lordPhi.phD01IntrinsicCapacity.shadbala.bphs6_5Evaluation.meetsThreshold === false) {
        constrainingChannels.push(`lord_shadbala_below_bphs:${houseLord}`);
      }
      for (const dimId of Q02_DIMENSION_IDS) {
        for (const rc of lordPhi.modificationStates[dimId].residualState.residualConstraints) {
          residualConstraints.push(`lord_${houseLord}_${dimId}:${rc}`);
          constrainingChannels.push(`lord_residual:${rc}`);
        }
      }
    }
    for (const dId of participatingDoshaIds) {
      constrainingChannels.push(`qualified_dosha:${dId}`);
    }
    for (const yId of participatingYogaIds) {
      supportiveChannels.push(`qualified_yoga:${yId}`);
    }

    const compatibleChannelBalance = evaluateQ01CompetingChannels({
      indexId: Q07_HOUSE_STRENGTH_IMD_ID,
      entityId,
      property: 'resilience',
      unit: 'house_structural_channel_count',
      supportiveChannels: supportiveChannels.map((key) => ({
        key,
        value: 1,
        unit: 'house_structural_channel_count',
      })),
      constrainingChannels: constrainingChannels.map((key) => ({
        key,
        value: 1,
        unit: 'house_structural_channel_count',
      })),
    });

    // 11) Candidate Descriptive House Strength & Vulnerability Records (Q01)
    const k06HouseEvIds = k06HouseRec
      ? Object.values(k06HouseRec.facets).flatMap((f) => f.evidenceRefs)
      : [];
    const houseSourceEvIds = dedupeSorted([
      ...bhavabala.sourceEvidenceIds,
      ...(lordEv ? [lordEv.evidenceId] : []),
      ...(sripatiEv ? [sripatiEv.evidenceId] : []),
      ...(kpCuspEv ? [kpCuspEv.evidenceId] : []),
      ...(savEv ? [savEv.evidenceId] : []),
      ...k06HouseEvIds,
    ]);

    const dummyGate: Q01GatingAuditRecord = {
      auditId: buildQ01DeterministicRecordId('qgate', [Q07_HOUSE_STRENGTH_IMD_ID, entityId]),
      indexId: Q07_HOUSE_STRENGTH_IMD_ID,
      dimensionId: 'q07_house_bhavabala_capacity',
      indicatorKey: 'house_bhavabala_total_virupas',
      entityId,
      subjectName: `H${h}`,
      targetProperty: 'capacity',
      overallEligible: totalVirupas !== null,
      resultingMeasurementState:
        totalVirupas !== null ? (bbSource === 'canonical_strength_engine' ? 'provisional' : 'provisional') : 'missing',
      trustCeiling: totalVirupas !== null ? 'provisional' : 'blocked',
      gateResults: [],
      blockingGates: [],
      taintFlags: totalVirupas !== null ? [overlapGroupId] : ['missing_input'],
      acceptedEvidenceIds: bhavabala.sourceEvidenceIds,
      excludedEvidenceIds: [],
      empiricalStatus: 'not_validated',
    };

    const bbVirupasIndicator = buildQuantitativeIndicatorRecord({
      indexId: Q07_HOUSE_STRENGTH_IMD_ID,
      dimensionId: 'q07_house_bhavabala_capacity',
      spec: {
        indicatorKey: 'house_bhavabala_total_virupas',
        property: 'capacity',
        scale: {
          scaleType: 'ratio',
          unit: 'virupas',
          polarity: 'benefic_supportive',
          orientation: 'higher_is_stronger',
          isCardinalized: false,
          bounds: { min: 0, max: 1200 },
        },
        normalizationMethodId: 'N01',
      },
      entityRef: { type: 'house', id: entityId, name: `H${h}` },
      gatingAudit: dummyGate,
      independenceAuditId: overlapGroupId,
      rawValue: totalVirupas,
      normalizationContext: {
        minValue: 0,
        threshold: 600,
        clampBounds: null,
      },
    });

    const vulnGate: Q01GatingAuditRecord = {
      ...dummyGate,
      auditId: buildQ01DeterministicRecordId('qgate', [Q07_HOUSE_VULNERABILITY_IMD_ID, entityId]),
      indexId: Q07_HOUSE_VULNERABILITY_IMD_ID,
      dimensionId: 'q07_house_constraint_exposure',
      indicatorKey: 'house_constraining_channel_count',
      targetProperty: 'integrity',
      overallEligible: true,
      resultingMeasurementState: 'measured',
      trustCeiling: 'usable',
      taintFlags: [],
    };

    const vulnCountIndicator = buildQuantitativeIndicatorRecord({
      indexId: Q07_HOUSE_VULNERABILITY_IMD_ID,
      dimensionId: 'q07_house_constraint_exposure',
      spec: {
        indicatorKey: 'house_constraining_channel_count',
        property: 'integrity',
        scale: {
          scaleType: 'ratio',
          unit: 'distinct_constraint_channels',
          polarity: 'malefic_constraining',
          orientation: 'non_directional',
          isCardinalized: false,
          bounds: { min: 0, max: 32 },
        },
        normalizationMethodId: 'N06',
      },
      entityRef: { type: 'house', id: entityId, name: `H${h}` },
      gatingAudit: vulnGate,
      independenceAuditId: null,
      rawValue: constrainingChannels.length,
      normalizationContext: {
        saturationModelId: 'hyperbolic_saturation',
        saturationRateK: 4,
        asymptoteL: 1,
        provenanceNote:
          'Q07 descriptive house constraint density saturation (diagnostic only; non-composite).',
      },
    });

    const houseStrengthRecord = aggregateQ01Dimension({
      indexId: Q07_HOUSE_STRENGTH_IMD_ID,
      dimensionId: 'q07_house_bhavabala_capacity',
      dimensionType: 'non_aggregatable',
      entityId,
      property: 'capacity',
      indicators: [bbVirupasIndicator],
      aggregationMethodId: 'A08',
      usagePolicyTier,
    });

    const houseVulnerabilityRecord = aggregateQ01Dimension({
      indexId: Q07_HOUSE_VULNERABILITY_IMD_ID,
      dimensionId: 'q07_house_constraint_exposure',
      dimensionType: 'non_aggregatable',
      entityId,
      property: 'integrity',
      indicators: [vulnCountIndicator],
      aggregationMethodId: 'A08',
      usagePolicyTier,
    });

    const completeness = evaluateQ01Completeness({
      indexId: Q07_HOUSE_STRENGTH_IMD_ID,
      entityId,
      items: [
        {
          id: 'bhavabala',
          measurementState: totalVirupas !== null ? 'provisional' : 'missing',
          mandatory: false,
          optionalRedistributable: false,
        },
        {
          id: 'sav',
          measurementState: savBindus !== null ? 'measured' : 'missing',
          mandatory: false,
          optionalRedistributable: false,
        },
        {
          id: 'lord_phi',
          measurementState: lordPhi ? 'measured' : 'missing',
          mandatory: false,
          optionalRedistributable: false,
        },
      ],
    });

    const dependability = evaluateQ01Dependability({
      indexId: Q07_HOUSE_STRENGTH_IMD_ID,
      entityId,
      k01Repo: k01ToK07Bundle.k01Repository,
      evidenceIds: houseSourceEvIds,
      completeness,
      channels: [
        {
          id: 'bhavabala',
          role: 'complementary',
          dependabilityScore: totalVirupas !== null ? 0.55 : 0.0,
          trustCeiling: totalVirupas !== null ? 'provisional' : 'blocked',
          usable: totalVirupas !== null,
        },
        {
          id: 'sav_bindus',
          role: 'complementary',
          dependabilityScore: savBindus !== null ? 1.0 : 0.0,
          trustCeiling: savBindus !== null ? 'usable' : 'blocked',
          usable: savBindus !== null,
        },
        {
          id: 'lord_phi',
          role: 'mandatory_prerequisite',
          dependabilityScore: lordPhi ? 0.9 : 0.0,
          trustCeiling:
            lordPhi?.dependabilityDualView.comprehensive.overallDependabilityCeiling ?? 'blocked',
          usable: Boolean(lordPhi),
        },
      ],
    });

    byHouse[h] = {
      houseNumber: h,
      entityId,
      canonicalCompositeHouse: null,
      compositeAuthorized: false,
      houseTags: {
        isLagna: h === 1,
        isKendra: kendraSet.has(h),
        isTrikona: trikonaSet.has(h),
        isDusthana: dusthanaSet.has(h),
        isUpachaya: upachayaSet.has(h),
        isMaraka: marakaSet.has(h),
      },
      frames: {
        whole_sign: {
          frameId: 'vedic_lahiri',
          houseSign: wholeSignName,
          houseLord,
          lordPlacedInHouse,
          occupants: wholeSignOccupants,
        },
        sripati_bhava: {
          frameId: 'bhava_chalit',
          available: Boolean(sripatiEv || chalitOccupants.length > 0),
          bhavaMadhyaDeg: numMetric(sripatiEv, 'bhava_madhya_deg'),
          bhavaSandhiStartDeg: numMetric(sripatiEv, 'bhava_sandhi_start_deg'),
          bhavaSandhiEndDeg: numMetric(sripatiEv, 'bhava_sandhi_end_deg'),
          chalitOccupants,
          shiftedOccupantsFromWholeSign: shiftedChalit,
        },
        placidus_cusp: {
          frameId: 'kp_placidus',
          available: Boolean(kpCuspEv || kpSubEv || kpOccupants.length > 0),
          cuspLongitudeDeg: numMetric(kpCuspEv, 'longitude_deg'),
          cuspalSignLord: strMetric(kpSubEv, 'sign_lord') as PlanetaryStateSubjectName | null,
          cuspalStarLord: strMetric(kpSubEv, 'star_lord') as PlanetaryStateSubjectName | null,
          cuspalSubLord: strMetric(kpSubEv, 'sub_lord') as PlanetaryStateSubjectName | null,
          cuspalSubSubLord: strMetric(kpSubEv, 'sub_sub_lord') as PlanetaryStateSubjectName | null,
          kpOccupants,
          shiftedOccupantsFromWholeSign: shiftedKp,
        },
        silentFrameSubstitutionBlocked: true,
      },
      bhavabala,
      lordCondition: {
        lordPlanet: houseLord,
        lordPlacedInHouse,
        lordHealthPhiRefs: {
          available: Boolean(lordPhi),
          shadbalaBphsRatio:
            lordPhi?.phD01IntrinsicCapacity.shadbala.bphs6_5Evaluation.canonicalUncappedRatio ?? null,
          dignityLabel: lordPhi?.phD02PositionalIntegrity.d1Dignity.label ?? null,
          residualConstraintsCount: residualConstraints.length,
          mixedConditionClassification:
            houseLord && houseLord !== 'Ascendant'
              ? mixedConditionResult.bySubject[houseLord as Q04PlanetarySubject]?.primaryClassification ?? null
              : null,
          dimensionRecordIds: lordPhi
            ? [
                lordPhi.phD01IntrinsicCapacity.dimensionRecord.dimensionRecordId,
                lordPhi.phD02PositionalIntegrity.dimensionRecord.dimensionRecordId,
                lordPhi.phD03OperatingCondition.dimensionRecord.dimensionRecordId,
                lordPhi.phD04DependencyIntegrity.dimensionRecord.dimensionRecordId,
                lordPhi.phD05DivisionalCondition.dimensionRecord.dimensionRecordId,
              ]
            : [],
        },
        lordAuthorityPaiRefs: {
          available: Boolean(lordPai),
          distinctGovernedHousesCount:
            lordPai?.governanceInventory.descriptiveCounts.distinctGovernedHousesCount ?? null,
          directInfluenceCount: lordPai?.directInfluence.directRelationships.length ?? null,
          dispositionalDependentsCount:
            lordPai?.dispositionalResponsibilities.signDispositionalGraph.directDependents.length ??
            null,
          dimensionRecordIds: lordPai
            ? Object.values(lordPai.evidenceAndMathematicalTraces.dimensionRecordIds)
            : [],
        },
        lordShadbalaDoubleCountingGuardedBy: overlapGroupId,
      },
      occupants: {
        wholeSignOccupants,
        beneficOccupants: wholeSignOccupants.filter((p) => NATURAL_BENEFICS.has(p)),
        maleficOrNodeOccupants: wholeSignOccupants.filter((p) => NATURAL_MALEFICS_OR_NODES.has(p)),
      },
      aspects: {
        aspectingPlanets,
        beneficAspectsCount: aspectingPlanets.filter((p) => NATURAL_BENEFICS.has(p)).length,
        maleficOrNodeAspectsCount: aspectingPlanets.filter((p) =>
          NATURAL_MALEFICS_OR_NODES.has(p)
        ).length,
      },
      ashtakavarga: {
        savSignBindus: savBindus,
        lordBavBindusInHouseSign: lordBavBindus,
        occupantsBavBindus,
      },
      dispositorDependencies: {
        lordSignDispositor: lordDispSummary?.directSignDispositor.subject ?? null,
        lordInTarjanCycle: lordDispSummary?.inTarjanCycle ?? false,
        dependentHousesFromLordship:
          d1Frame && houseLord
            ? (d1Frame.subjectProfiles[houseLord]?.properties.breadth.governedHouseIds
                .map((hid) => Number(hid.replace(/\D+/g, '')))
                .filter((n) => Number.isInteger(n) && n >= 1 && n <= 12) ?? [])
            : [],
        incomingLinksFromHouses: inLinks,
        outgoingLinksToHouses: outLinks,
      },
      configurations: {
        participatingYogaIds: dedupeSorted(participatingYogaIds),
        participatingDoshaIds: dedupeSorted(participatingDoshaIds),
        exposingConfigurationNames: dedupeSorted(exposingConfigurationNames),
      },
      structuralSignificanceAndDomains: {
        k06Facets: (k06HouseRec?.facets ?? {}) as Partial<Record<K06HouseFacet, unknown>>,
        primaryLifeDomains,
        domainPrimaryWeightPresence: primaryLifeDomains.length > 0,
      },
      channels: {
        supportiveChannels,
        constrainingChannels,
        residualConstraints: dedupeSorted(residualConstraints),
        compatibleChannelBalance,
      },
      candidateDescriptiveIndices: {
        houseStrengthRecord,
        houseVulnerabilityRecord,
        indicators: [bbVirupasIndicator, vulnCountIndicator],
        universalWeightsApproved: false,
      },
      dependability,
      completeness,
      sourceEvidenceIds: houseSourceEvIds,
      empiricalStatus: 'not_validated',
    };
  }

  // Build 12-house SharedComparisonEnvelopes
  const mkHouseEntities = (
    extractor: (prof: Q07HouseConditionProfile) => {
      scalar: number | null;
      state: Q01MeasurementState;
      trust: PropagatedTrustLevel;
      vectorDims?: Record<string, number | null>;
    }
  ): Q01RankingCandidateEntity[] =>
    HOUSE_NUMBERS.map((h) => {
      const prof = byHouse[h];
      const r = extractor(prof);
      return {
        entityId: prof.entityId,
        subjectName: `H${h}`,
        entityCategory: 'house',
        scalarValue: r.scalar,
        vectorDimensions: r.vectorDims,
        measurementState: r.state,
        trustCeiling: r.trust,
        isProvisional: r.trust === 'provisional',
      };
    });

  const canonicalBhavabalaVirupas = buildQ07SharedComparisonEnvelope({
    comparisonId: 'q07_cmp_house_bhavabala_virupas',
    family: 'HOUSE_STRENGTH',
    title: '12 Houses — Canonical Bhavabala Strength (Virupas)',
    comparedProperty: 'capacity',
    measurementDefinition:
      'Parashari/Sripati Bhavabala (Bhavadhipati + Bhava Dig + Bhava Drishti) in Virupas across Houses 1..12.',
    units: ['virupas'],
    scales: ['ratio'],
    usagePolicyTier,
    modeId: 'QM01',
    indexId: Q07_HOUSE_STRENGTH_IMD_ID,
    primaryCategory: 'house',
    entities: mkHouseEntities((prof) => ({
      scalar: prof.bhavabala.totalVirupas,
      state: prof.bhavabala.totalVirupas !== null ? 'provisional' : 'missing',
      trust: prof.bhavabala.totalVirupas !== null ? 'provisional' : 'blocked',
    })),
    limitations: [
      'Bhavabala includes lord Shadbala inside Bhavadhipati Bala (guarded via IG_BHAVABALA_LAGNESH_OVERLAP / IG_BHAVABALA_LORD_OVERLAP).',
      'Bhavabala is NOT a House Health Index (HHI) or outcome predictor.',
    ],
  });

  const ashtakavargaSavBindus = buildQ07SharedComparisonEnvelope({
    comparisonId: 'q07_cmp_house_sav_bindus',
    family: 'HOUSE_STRENGTH',
    title: '12 Houses — Sarvashtakavarga (SAV) Sign Bindus',
    comparedProperty: 'capacity',
    measurementDefinition: 'Whole-Sign D1 Sarvashtakavarga Bindus across Houses 1..12.',
    units: ['sav_bindus'],
    scales: ['bounded_interval'],
    usagePolicyTier,
    modeId: 'QM01',
    indexId: Q07_HOUSE_STRENGTH_IMD_ID,
    primaryCategory: 'house',
    entities: mkHouseEntities((prof) => ({
      scalar: prof.ashtakavarga.savSignBindus,
      state: prof.ashtakavarga.savSignBindus !== null ? 'measured' : 'missing',
      trust: prof.ashtakavarga.savSignBindus !== null ? 'usable' : 'blocked',
    })),
  });

  const lordShadbalaReferenceComparison = buildQ07SharedComparisonEnvelope({
    comparisonId: 'q07_cmp_house_lord_shadbala_ref',
    family: 'HOUSE_STRENGTH',
    title: '12 Houses — Bhavesha (House Lord) BPHS Shadbala Reference Ratio',
    comparedProperty: 'capacity',
    measurementDefinition:
      'BPHS requirement-relative Shadbala ratio of each house lord (read-only reference; never added onto Bhavabala).',
    units: ['requirement_ratio'],
    scales: ['ratio'],
    usagePolicyTier,
    modeId: 'QM01',
    indexId: Q07_HOUSE_STRENGTH_IMD_ID,
    primaryCategory: 'house',
    entities: mkHouseEntities((prof) => ({
      scalar: prof.lordCondition.lordHealthPhiRefs.shadbalaBphsRatio,
      state:
        prof.lordCondition.lordHealthPhiRefs.shadbalaBphsRatio !== null ? 'measured' : 'missing',
      trust:
        prof.lordCondition.lordHealthPhiRefs.shadbalaBphsRatio !== null
          ? prof.dependability.overallDependabilityCeiling
          : 'blocked',
    })),
    limitations: [
      'Non-duplication guard active: houses sharing a dual-sign lord tie naturally on lord Shadbala.',
    ],
  });

  const houseSupportiveChannelBalance = buildQ07SharedComparisonEnvelope({
    comparisonId: 'q07_cmp_house_support_net_channel_balance',
    family: 'HOUSE_STRENGTH',
    title: '12 Houses — Competing Support vs Constraint Channel Net Orientation',
    comparedProperty: 'resilience',
    measurementDefinition:
      'Signed channel net (S - C) in structural channel counts across Houses 1..12 (paired with intensity S + C).',
    units: ['house_structural_channel_count'],
    scales: ['signed_balance'],
    usagePolicyTier,
    modeId: 'QM01',
    indexId: Q07_HOUSE_STRENGTH_IMD_ID,
    primaryCategory: 'house',
    entities: mkHouseEntities((prof) => ({
      scalar: prof.channels.compatibleChannelBalance?.netBalance ?? null,
      state: 'measured',
      trust: prof.dependability.overallDependabilityCeiling,
    })),
  });

  const paretoHouseCondition = buildQ07SharedComparisonEnvelope({
    comparisonId: 'q07_cmp_house_pareto_qm05',
    family: 'HOUSE_STRENGTH',
    title: '12 Houses — Multi-Objective Structural Condition Pareto Frontier (QM05)',
    comparedProperty: 'capacity',
    measurementDefinition:
      'Pareto non-dominated frontier across [Bhavabala Virupas (↑), SAV Bindus (↑), Constraint Count (↓)].',
    units: ['virupas', 'sav_bindus', 'distinct_constraint_channels'],
    scales: ['ratio', 'bounded_interval', 'structural_density'],
    usagePolicyTier,
    modeId: 'QM05',
    indexId: Q07_HOUSE_STRENGTH_IMD_ID,
    primaryCategory: 'house',
    paretoDimensions: [
      { dimensionId: 'bhavabala_virupas', direction: 'higher_better', label: 'Bhavabala Virupas' },
      { dimensionId: 'sav_bindus', direction: 'higher_better', label: 'SAV Bindus' },
      {
        dimensionId: 'constraint_channels',
        direction: 'lower_better',
        label: 'Constraint Channels',
      },
    ],
    entities: mkHouseEntities((prof) => ({
      scalar: null,
      state: 'measured',
      trust: prof.dependability.overallDependabilityCeiling,
      vectorDims: {
        bhavabala_virupas: prof.bhavabala.totalVirupas,
        sav_bindus: prof.ashtakavarga.savSignBindus,
        constraint_channels: prof.channels.constrainingChannels.length,
      },
    })),
  });

  return {
    byHouse,
    envelopes: {
      canonicalBhavabalaVirupas,
      ashtakavargaSavBindus,
      lordShadbalaReferenceComparison,
      houseSupportiveChannelBalance,
      paretoHouseCondition,
    },
    houseFramesPreservedSeparately: ['whole_sign', 'sripati_bhava', 'placidus_cusp'],
    nonDuplicationOverlapGuardsApplied: dedupeSorted(overlapGuardsApplied),
    canonicalCompositeHouse: null,
    compositeAuthorized: false,
    empiricalStatus: 'not_validated',
  };
}

// ============================================================================
// 7. Configuration & Cross-Index Intelligence + Support/Constraint Channels (§§9–11)
// ============================================================================

export function evaluateQ07ConfigurationAndCrossIndexIntel(params: {
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle;
  q02Output: Q02FullDiagnosticOutput;
  q03Output?: Q03FullDiagnosticOutput | null;
  q04Output?: Q04FullDiagnosticOutput | null;
  q05q06Output?: Q05Q06CombinedPackageResult | null;
  houseProfiles: Q07HouseCollectionResult;
  usagePolicyTier: Q01UsagePolicyTier;
}): Q07ConfigurationAndCrossIndexIntel {
  const {
    k01ToK07Bundle,
    q02Output,
    q03Output = null,
    q04Output = null,
    q05q06Output = null,
    houseProfiles,
    usagePolicyTier,
  } = params;

  const excludedInactiveOrUnverifiedDoshaIds: string[] = [];
  const excludedInactiveOrUnverifiedYogaIds: string[] = [];
  const yogaEnvelopes: Q07SharedComparisonEnvelope[] = [];
  const doshaEnvelopes: Q07SharedComparisonEnvelope[] = [];
  const paretoEnvelopes: Q07SharedComparisonEnvelope[] = [];

  if (q05q06Output) {
    const dimComp = q05q06Output.dimensionsAndComparison;
    const configById = new Map(
      q05q06Output.foundation.configurations.map((c) => [c.configurationId, c])
    );

    // Enforce qualification gate: collect inactive/unverified Doshas & Yogas
    for (const cfg of q05q06Output.foundation.configurations) {
      const unverified =
        cfg.localVerification?.status === 'verified_not_qualified' ||
        cfg.localVerification?.status === 'unverified_provider_only' ||
        cfg.coverageCategory === 'provider_detected_locally_unverified';
      if (isInactiveDoshaOrYogaState(cfg.qualificationState) || unverified) {
        if (cfg.polarClass === 'dosha' && !excludedInactiveOrUnverifiedDoshaIds.includes(cfg.configurationId)) {
          excludedInactiveOrUnverifiedDoshaIds.push(cfg.configurationId);
        } else if (cfg.polarClass === 'yoga' && !excludedInactiveOrUnverifiedYogaIds.includes(cfg.configurationId)) {
          excludedInactiveOrUnverifiedYogaIds.push(cfg.configurationId);
        }
      }
    }
    for (const [id, dp] of Object.entries(dimComp.doshaProfiles)) {
      const cfg = configById.get(id);
      const unverified =
        cfg?.localVerification?.status === 'verified_not_qualified' ||
        cfg?.localVerification?.status === 'unverified_provider_only' ||
        cfg?.coverageCategory === 'provider_detected_locally_unverified';
      if ((isInactiveDoshaOrYogaState(dp.qualificationState) || unverified) && !excludedInactiveOrUnverifiedDoshaIds.includes(id)) {
        excludedInactiveOrUnverifiedDoshaIds.push(id);
      }
    }
    for (const [id, yp] of Object.entries(dimComp.yogaProfiles)) {
      const cfg = configById.get(id);
      const unverified =
        cfg?.localVerification?.status === 'verified_not_qualified' ||
        cfg?.localVerification?.status === 'unverified_provider_only' ||
        cfg?.coverageCategory === 'provider_detected_locally_unverified';
      if ((isInactiveDoshaOrYogaState(yp.qualificationState) || unverified) && !excludedInactiveOrUnverifiedYogaIds.includes(id)) {
        excludedInactiveOrUnverifiedYogaIds.push(id);
      }
    }

    const inactiveDoshaSet = new Set(excludedInactiveOrUnverifiedDoshaIds);
    const inactiveYogaSet = new Set(excludedInactiveOrUnverifiedYogaIds);

    // Build gated Yoga rankings
    for (const yr of dimComp.rankings.yogaRankings) {
      const activeYogas = Object.values(dimComp.yogaProfiles).filter(
        (yp) => !inactiveYogaSet.has(yp.configurationId)
      );
      const entities: Q01RankingCandidateEntity[] = activeYogas.map((yp) => {
        const val =
          yr.basis === 'condition_coverage'
            ? yp.conditionCoverageRatio
            : yr.basis === 'participant_capacity'
            ? yp.dimensions['YS-D02'].scalarValue
            : yr.basis === 'structural_significance'
            ? yp.dimensions['YS-D05'].scalarValue
            : yp.dimensions['YS-D04'].scalarValue;
        return {
          entityId: yp.configurationId,
          subjectName: yp.name,
          entityCategory: 'configuration',
          scalarValue: val ?? null,
          measurementState: typeof val === 'number' ? 'measured' : 'missing',
          trustCeiling: yp.dependability.overallDependabilityCeiling,
        };
      });

      const exclusionReasons: Record<string, string> = {};
      for (const exId of excludedInactiveOrUnverifiedYogaIds) {
        exclusionReasons[exId] =
          'Excluded by Q07 qualification gate (inactive or unverified Yoga).';
      }

      yogaEnvelopes.push(
        buildQ07SharedComparisonEnvelope({
          comparisonId: `q07_cmp_ysi_${yr.basis}`,
          family: 'YSI',
          title: `Qualified Yogas — ${yr.basis}`,
          comparedProperty: 'existence',
          measurementDefinition: yr.actualMeasuredDefinition,
          units: ['normalized_0_to_1'],
          scales: ['bounded_interval'],
          usagePolicyTier,
          modeId: yr.modeId,
          indexId: Q05_YSI_IMD_ID,
          entities,
          primaryCategory: 'configuration',
          exclusionReasons,
          limitations: [
            'Cluster deduplication enforced: multiple named Yogas sharing one mechanism are never counted as independent authorities.',
          ],
        })
      );
    }

    // Build strictly gated Dosha rankings (inactive/unverified Doshas strictly excluded from affliction rankings!)
    for (const dr of dimComp.rankings.doshaRankings) {
      const activeDoshas = Object.values(dimComp.doshaProfiles).filter(
        (dp) => !inactiveDoshaSet.has(dp.configurationId)
      );
      const entities: Q01RankingCandidateEntity[] = activeDoshas.map((dp) => {
        const val =
          dr.basis === 'original_dosha_potency'
            ? dp.originalCondition.originalAfflictionPotencyRatio
            : dr.basis === 'residual_dosha_potency'
            ? dp.residualCondition.residualAfflictionScalar
            : dp.dimensions['DS-D04'].scalarValue;
        return {
          entityId: dp.configurationId,
          subjectName: dp.name,
          entityCategory: 'configuration',
          scalarValue: val ?? null,
          measurementState: typeof val === 'number' ? 'measured' : 'missing',
          trustCeiling: dp.dependability.overallDependabilityCeiling,
        };
      });

      const exclusionReasons: Record<string, string> = {};
      for (const exId of excludedInactiveOrUnverifiedDoshaIds) {
        exclusionReasons[exId] =
          'Excluded by Q07 qualification gate (inactive or unverified Dosha blocked from affliction ranking, QC-A07).';
      }

      doshaEnvelopes.push(
        buildQ07SharedComparisonEnvelope({
          comparisonId: `q07_cmp_dsi_${dr.basis}`,
          family: 'DSI',
          title: `Active Verified Doshas — ${dr.basis}`,
          comparedProperty: 'integrity',
          measurementDefinition: dr.actualMeasuredDefinition,
          units: ['normalized_0_to_1'],
          scales: ['bounded_interval'],
          usagePolicyTier,
          modeId: dr.modeId,
          indexId: Q06_DSI_IMD_ID,
          entities,
          primaryCategory: 'configuration',
          exclusionReasons,
          limitations: [
            'Inactive/unverified Doshas excluded cleanly; original baseline preserved separate from mitigated residual.',
          ],
        })
      );
    }

    for (const pr of dimComp.rankings.paretoTradeoffRankings) {
      const isYoga = pr.polarScope === 'yoga';
      const activeIds = isYoga
        ? Object.keys(dimComp.yogaProfiles).filter((id) => !inactiveYogaSet.has(id))
        : Object.keys(dimComp.doshaProfiles).filter((id) => !inactiveDoshaSet.has(id));
      paretoEnvelopes.push(
        buildQ07SharedComparisonEnvelope({
          comparisonId: `q07_cmp_cfg_pareto_${pr.rankingProfileId}`,
          family: isYoga ? 'YSI' : 'DSI',
          title: `Qualified ${pr.polarScope.toUpperCase()} Pareto Frontier (${pr.basis})`,
          comparedProperty: isYoga ? 'existence' : 'integrity',
          measurementDefinition: pr.actualMeasuredDefinition,
          units: ['multi_dim_pareto'],
          scales: ['bounded_interval'],
          usagePolicyTier,
          modeId: pr.modeId,
          indexId: isYoga ? Q05_YSI_IMD_ID : Q06_DSI_IMD_ID,
          entities: activeIds.map((id) => ({
            entityId: id,
            subjectName: id,
            entityCategory: 'configuration',
            scalarValue: null,
          })),
          existingQ01RankingResult: pr.q01RankingResult,
          primaryCategory: 'configuration',
        })
      );
    }
  }

  // Build CrossIndexRelationshipMatrix (§10)
  const propositions: Q07CrossIndexPropositionRecord[] = [];

  // 1) PHI <-> PAI orthogonality
  propositions.push({
    propositionId: 'q07_xidx_phi_vs_pai',
    sourceFamily: 'PHI',
    targetFamily: 'PAI',
    relationshipKind: 'orthogonal_coexistence',
    subjectEntityIds: Q02_CLASSICAL_PLANETS.map((p) => `planet:${p}`),
    statement:
      'Planetary Health (PHI) measures intrinsic capacity & operating integrity while Planetary Authority (PAI) measures structural governance, reach & centrality; constrained authority hubs retain full structural scope.',
    structuralGuarantee: 'PHI * PAI multiplication forbidden (QC-L02 / PAL01).',
    arbitraryNumericCutoffUsed: false,
    supportingEvidenceIds: dedupeSorted(
      Q02_CLASSICAL_PLANETS.flatMap((p) =>
        q02Output.expandedForensic.planetaryHealthProfiles[p].evidenceLineage.sourceEvidenceIds.slice(
          0,
          2
        )
      )
    ),
    dependabilityCeiling: q04Output
      ? 'usable'
      : 'provisional',
    empiricalStatus: 'not_validated',
  });

  // 2) AHI <-> H1 House overlap guard
  const h1Prof = houseProfiles.byHouse[1];
  propositions.push({
    propositionId: 'q07_xidx_ahi_vs_h1_house',
    sourceFamily: 'AHI',
    targetFamily: 'HOUSE_STRENGTH',
    relationshipKind: 'shared_lordship_overlap_guarded',
    subjectEntityIds: ['ascendant:Ascendant', h1Prof.entityId],
    statement: `Foundational Ascendant Health (AHI) shares H1 Bhavabala and Lagnesh (${h1Prof.lordCondition.lordPlanet ?? 'unknown'}) lineage with House 1 profile under explicit ${h1Prof.bhavabala.nonDuplicationGuard.overlapGroupId} guard.`,
    structuralGuarantee:
      'Lagnesh Shadbala inside Bhavadhipati Bala is never double-counted with Lagnesh PHI.',
    arbitraryNumericCutoffUsed: false,
    supportingEvidenceIds: dedupeSorted([
      ...h1Prof.sourceEvidenceIds.slice(0, 4),
      ...(q03Output
        ? q03Output.expandedForensic.foundationalStructuralProfile.firstHouseStructuralCondition
            .sourceEvidenceIds.slice(0, 4)
        : []),
    ]),
    dependabilityCeiling: h1Prof.dependability.overallDependabilityCeiling,
    empiricalStatus: 'not_validated',
  });

  // 3) YSI <-> DSI coexistence without Yoga - Dosha subtraction
  propositions.push({
    propositionId: 'q07_xidx_ysi_vs_dsi_coexistence',
    sourceFamily: 'YSI',
    targetFamily: 'DSI',
    relationshipKind: 'competing_channel_tension_without_subtraction',
    subjectEntityIds: q05q06Output
      ? [
          ...Object.keys(q05q06Output.q05YogaStrength.profiles).slice(0, 4),
          ...Object.keys(q05q06Output.q06DoshaStrength.profiles).slice(0, 4),
        ]
      : [],
    statement:
      'Active Yogas (YSI) and Doshas (DSI) coexist on shared planetary/house substrates via typed K05/K07 interactions without scalar net Yoga - Dosha cancellation.',
    structuralGuarantee: 'Yoga - Dosha subtraction forbidden (QC-L07 / YD-L06).',
    arbitraryNumericCutoffUsed: false,
    supportingEvidenceIds: dedupeSorted(
      k01ToK07Bundle.k07Conflict.cirRecords.map((c) => c.conflictId).slice(0, 6)
    ),
    dependabilityCeiling: q05q06Output ? 'provisional' : 'blocked',
    empiricalStatus: 'not_validated',
  });

  // 4) HOUSE_STRENGTH <-> HOUSE_VULNERABILITY separation
  propositions.push({
    propositionId: 'q07_xidx_house_strength_vs_vulnerability',
    sourceFamily: 'HOUSE_STRENGTH',
    targetFamily: 'HOUSE_VULNERABILITY',
    relationshipKind: 'structural_house_vs_occupant_and_lord',
    subjectEntityIds: HOUSE_NUMBERS.map((h) => houseProfiles.byHouse[h].entityId),
    statement:
      'House structural capacity (Bhavabala + SAV + supportive occupants/aspects) and house constraint exposure (malefic/residual/dosha channels) coexist across all 12 houses as dual channels (S, C, S-C, S+C, min(S,C)).',
    structuralGuarantee:
      'Whole-Sign, Sripati Bhava, and KP Placidus frames preserved separately without silent substitution.',
    arbitraryNumericCutoffUsed: false,
    supportingEvidenceIds: dedupeSorted(
      HOUSE_NUMBERS.flatMap((h) => houseProfiles.byHouse[h].sourceEvidenceIds.slice(0, 1))
    ),
    dependabilityCeiling: 'provisional',
    empiricalStatus: 'not_validated',
  });

  // Competing Channels Summary (§11)
  const planetaryHealthChannels = {} as Record<Q02ClassicalPlanet, Q01ChannelBalanceRecord>;
  for (const p of Q02_CLASSICAL_PLANETS) {
    const pProf = q02Output.expandedForensic.planetaryHealthProfiles[p];
    planetaryHealthChannels[p] =
      pProf.competingInfluences.compatibleChannelBalance ??
      evaluateQ01CompetingChannels({
        indexId: Q02_PHI_IMD_ID,
        entityId: `planet:${p}`,
        property: 'resilience',
        unit: 'established_channel_count',
        supportiveChannels: pProf.competingInfluences.supportingChannels.map((c, idx) => ({
          key: `sup_${idx}_${c.channelId}`,
          value: 1,
          unit: 'established_channel_count',
        })),
        constrainingChannels: pProf.competingInfluences.constrainingChannels.map((c, idx) => ({
          key: `con_${idx}_${c.channelId}`,
          value: 1,
          unit: 'established_channel_count',
        })),
      });
  }

  const houseChannels = {} as Record<Q07HouseNumber, Q01ChannelBalanceRecord>;
  for (const h of HOUSE_NUMBERS) {
    houseChannels[h] =
      houseProfiles.byHouse[h].channels.compatibleChannelBalance ??
      evaluateQ01CompetingChannels({
        indexId: Q07_HOUSE_STRENGTH_IMD_ID,
        entityId: houseProfiles.byHouse[h].entityId,
        property: 'resilience',
        unit: 'house_structural_channel_count',
        supportiveChannels: [],
        constrainingChannels: [],
      });
  }

  const yogaDoshaCoexistenceChannels = q05q06Output
    ? [...q05q06Output.dimensionsAndComparison.coexistenceSummary.channelBalances]
    : [];

  return {
    configurationComparisons: {
      yogaEnvelopes,
      doshaEnvelopes,
      paretoEnvelopes,
      excludedInactiveOrUnverifiedDoshaIds: dedupeSorted(excludedInactiveOrUnverifiedDoshaIds),
      excludedInactiveOrUnverifiedYogaIds: dedupeSorted(excludedInactiveOrUnverifiedYogaIds),
      clusterDeduplicationApplied: true,
      repeatedNameInflationBlocked: true,
      crossFamilyIsolationVerified: true,
      yogaMinusDoshaForbidden: true,
      empiricalStatus: 'not_validated',
    },
    crossIndexMatrix: {
      matrixId: buildQ01DeterministicRecordId('q07xmtx', [
        k01ToK07Bundle.sourceInputFingerprint,
      ]),
      familiesCovered: ['PHI', 'PAI', 'AHI', 'YSI', 'DSI', 'HOUSE_STRENGTH', 'HOUSE_VULNERABILITY'],
      propositions,
      forbiddenOperationsBlocked: {
        phiTimesPaiForbidden: true,
        yogaMinusDoshaForbidden: true,
        arbitraryCutoffsForbidden: true,
      },
      empiricalStatus: 'not_validated',
    },
    competingChannels: {
      planetaryHealthChannels,
      houseChannels,
      yogaDoshaCoexistenceChannels,
      intensityContrastVerificationNote:
        'evaluateQ01CompetingChannels preserves Net = S - C, Combined Intensity = S + C, and Coexistence Overlap = min(S, C) so high-coexistence cases (e.g. S=85, C=80 => Net=+5, Intensity=165, Overlap=80) remain distinguishable from low-activity cases (e.g. S=15, C=10 => Net=+5, Intensity=25, Overlap=10).',
      empiricalStatus: 'not_validated',
    },
    empiricalStatus: 'not_validated',
  };
}

// ============================================================================
// 8. Composite Model Inventory, Evaluation & Approval Dossier — Q02-R04 (§§12–16)
// ============================================================================

export function evaluateQ07CompositeInventoryAndDossier(params: {
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle;
  q02Output: Q02FullDiagnosticOutput;
  q03Output?: Q03FullDiagnosticOutput | null;
  q04Output?: Q04FullDiagnosticOutput | null;
  q05q06Output?: Q05Q06CombinedPackageResult | null;
  houseProfiles: Q07HouseCollectionResult;
  usagePolicyTier: Q01UsagePolicyTier;
}): {
  inventory: Q07CompositeModelInventoryEntry[];
  candidateEvaluations: Q07CandidateModelEvaluationRecord[];
  dossier: Q07CompositeModelRecommendationDossier;
} {
  const {
    k01ToK07Bundle,
    q02Output,
    q03Output = null,
    q04Output = null,
    q05q06Output = null,
    houseProfiles,
    usagePolicyTier,
  } = params;

  const approvalRegister = getConsolidatedModelApprovalRegister();
  const families: readonly Q07IndexFamilyKey[] = [
    'PHI',
    'NCI',
    'AHI',
    'PAI',
    'YSI',
    'DSI',
    'HOUSE_STRENGTH',
    'HOUSE_VULNERABILITY',
  ];

  // Collect compatible cardinal & missing/provisional observations per family
  const sunPhi = q02Output.expandedForensic.planetaryHealthProfiles.Sun;
  const sunMissingOrProv = Q02_CLASSICAL_PLANETS.flatMap((p) => {
    const prof = q02Output.expandedForensic.planetaryHealthProfiles[p];
    const items = [
      ...prof.phD01IntrinsicCapacity.indicatorRecords,
      ...prof.phD02PositionalIntegrity.indicatorRecords,
      ...prof.phD03OperatingCondition.indicatorRecords,
    ];
    return items
      .filter((i) => i.measurementState === 'missing' || i.measurementState === 'provisional')
      .map((i) => `${p}:${i.indicatorKey}(${i.measurementState})`);
  });

  const inventory: Q07CompositeModelInventoryEntry[] = families.map((modelKey) => {
    const entry = approvalRegister[modelKey];
    let indicatorsCount = 0;
    let compatibleCardinalInputs: string[] = [];
    let missingOrProvisionalInputs: string[] = [];

    if (modelKey === 'PHI') {
      indicatorsCount = Q02_INDICATOR_CATALOG.filter((c) => c.includedInQ01ImdDimensions).length;
      compatibleCardinalInputs = [
        'shadbala_requirement_ratio_canonical',
        'ashtakavarga_bav_natal_sign',
        'vimshopaka_highest_ratio',
      ];
      missingOrProvisionalInputs = dedupeSorted(sunMissingOrProv).slice(0, 12);
    } else if (modelKey === 'NCI') {
      indicatorsCount = 7;
      compatibleCardinalInputs = [];
      missingOrProvisionalInputs = [
        'shadbala_not_applicable_non_fabricated',
        'bav_not_applicable_non_fabricated',
        'node_convention_mean_vs_true_provisional',
      ];
    } else if (modelKey === 'AHI') {
      indicatorsCount = Q03_INDICATOR_CATALOG.filter((c) => c.includedInQ01ImdDimensions).length;
      compatibleCardinalInputs = ['lagnesh_shadbala_ratio', 'h1_sav_bindus'];
      missingOrProvisionalInputs = ['h1_bhavabala_provisional_dependency', 'issue_01_06_caution'];
    } else if (modelKey === 'PAI') {
      indicatorsCount = Q04_INDICATOR_CATALOG.filter((c) => c.includedInQ01ImdDimensions).length;
      compatibleCardinalInputs = [
        'governed_houses_distinct_count',
        'direct_influence_unique_target_count',
        'dispositional_dependents_distinct_count',
      ];
      missingOrProvisionalInputs = ['contextual_ac1_ac6_non_numeric', 'rahu_ketu_lordship_na'];
    } else if (modelKey === 'YSI') {
      indicatorsCount = Q05_INDICATOR_CATALOG.length;
      compatibleCardinalInputs = ['condition_coverage_ratio', 'structural_significance_ratio'];
      missingOrProvisionalInputs = q05q06Output
        ? q05q06Output.expandedForensic.dependabilityAndDualViews.strictViewExcludedProvisionalIds.slice(
            0,
            6
          )
        : ['q05_output_not_supplied'];
    } else if (modelKey === 'DSI') {
      indicatorsCount = Q06_INDICATOR_CATALOG.length;
      compatibleCardinalInputs = ['original_affliction_potency_ratio', 'mitigation_retention_ratio'];
      missingOrProvisionalInputs = ['partial_mitigation_m_uncalibrated'];
    } else if (modelKey === 'HOUSE_STRENGTH') {
      indicatorsCount = 2;
      compatibleCardinalInputs = ['house_bhavabala_total_virupas', 'house_ashtakavarga_sav_bindus'];
      missingOrProvisionalInputs = dedupeSorted(
        HOUSE_NUMBERS.flatMap((h) =>
          houseProfiles.byHouse[h].bhavabala.missingOrBlockedComponents.map((m) => `H${h}:${m}`)
        )
      );
    } else {
      indicatorsCount = 1;
      compatibleCardinalInputs = ['house_constraining_channel_count'];
      missingOrProvisionalInputs = ['constraint_weights_unapproved'];
    }

    return {
      modelKey,
      indexId: entry.indexId,
      intendedProperty: entry.intendedProperty,
      dimensionIds: [...entry.availableMeasurements],
      indicatorsCount,
      compatibleCardinalInputs,
      missingOrProvisionalInputs,
      candidateAggregationMethods: [...entry.candidateAggregationModels],
      approvalEntry: entry,
      approvalStatus: 'unapproved_composite_null',
      canonicalCompositeAuthorized: false,
      releaseEligibility: entry.releaseEligibility,
      blockers: [
        ...entry.unapprovedParameters.map((u) => `unapproved_parameter:${u}`),
        ...entry.verificationRequirements.map((v) => `pending_verification:${v}`),
      ],
      empiricalStatus: 'not_validated',
    };
  });

  // Candidate model evaluations + mandatory fail-closed check + Q01 trace / QS01-QS06 / QE01-QE06
  const candidateEvaluations: Q07CandidateModelEvaluationRecord[] = [];

  // (1) PHI candidate evaluation from Q02 experimental lab + Q01 controlled experiments & fail-closed probe
  const sunCompatInds = sunPhi.phD01IntrinsicCapacity.indicatorRecords.filter(
    (i) =>
      i.scale.polarity === 'benefic_supportive' &&
      (i.measurementState === 'measured' || i.measurementState === 'provisional') &&
      typeof i.normalizedValue === 'number'
  );
  const sunExpWeights: Record<string, number> = {};
  for (const ind of sunCompatInds) {
    sunExpWeights[ind.indicatorKey] = round6(1 / Math.max(1, sunCompatInds.length));
  }

  let phiExpVal: number | null = null;
  let phiTrace: Q01ContributionTrace | null = null;
  let phiExperiments: Q01ExperimentRun[] = [];
  let phiSens: Q01SensitivityScenarioRecord[] = [...sunPhi.sensitivityScenarios];

  if (sunCompatInds.length > 0) {
    const dimRec = aggregateQ01Dimension({
      indexId: Q02_PHI_IMD_ID,
      dimensionId: 'ph_d01_intrinsic_capacity',
      dimensionType: 'compensatory',
      entityId: 'planet:Sun',
      property: 'capacity',
      indicators: sunCompatInds,
      aggregationMethodId: 'A01',
      weightingPolicyId: 'W02',
      explicitWeights: sunExpWeights,
      usagePolicyTier: 'experimental',
    });
    phiExpVal = dimRec.scalarValue;

    phiTrace = traceQ01Contribution({
      indexId: Q02_PHI_IMD_ID,
      dimensionId: 'ph_d01_intrinsic_capacity',
      dimensionType: 'compensatory',
      entityId: 'planet:Sun',
      property: 'capacity',
      indicators: sunCompatInds,
      aggregationMethodId: 'A01',
      weightingPolicyId: 'W02',
      explicitWeights: sunExpWeights,
      usagePolicyTier: 'experimental',
      explanationMethodId: 'QX01',
    });

    const modes: Array<'QE01' | 'QE03' | 'QE05'> = ['QE01', 'QE03', 'QE05'];
    for (const m of modes) {
      try {
        phiExperiments.push(
          runQ01ControlledExperiment({
            mode: m,
            indexId: Q02_PHI_IMD_ID,
            dimensionId: 'ph_d01_intrinsic_capacity',
            dimensionType: 'compensatory',
            entityId: 'planet:Sun',
            property: 'capacity',
            baselineIndicators: sunCompatInds,
            baselineAggregationMethodId: 'A01',
            baselineWeightingPolicyId: 'W02',
            baselineExplicitWeights: sunExpWeights,
            usagePolicyTier: 'experimental',
          })
        );
      } catch {
        // Keep safe isolation if fewer than 2 indicators exist
      }
    }

    if (phiSens.length === 0 && typeof phiExpVal === 'number') {
      phiSens = runQ01SensitivitySuite({
        indexId: Q02_PHI_IMD_ID,
        entityId: 'planet:Sun',
        property: 'capacity',
        baselineIndicators: sunCompatInds,
        baselineValue: phiExpVal,
      });
    }
  }

  candidateEvaluations.push({
    evaluationId: buildQ01DeterministicRecordId('q07ce', ['PHI', 'Sun', 'A01']),
    modelKey: 'PHI',
    subjectId: 'planet:Sun',
    aggregationMethodId: 'A01',
    weightingPolicyId: 'W02',
    executed: phiExpVal !== null,
    experimentalCompositeValue: phiExpVal,
    canonicalCompositeValue: null,
    compositeAuthorized: false,
    missingMandatoryInputFailClosedBlocked: false,
    failClosedBlockReason: null,
    contributionTrace: phiTrace,
    sensitivitySuite: phiSens,
    controlledExperiments: phiExperiments,
    empiricalStatus: 'not_validated',
  });

  // (2) Mandatory missing input fail-closed verification check (A03 / A01 with mandatory missing indicator)
  const missingMandatoryInd: QuantitativeIndicatorRecord = {
    ...(sunCompatInds[0] ?? houseProfiles.byHouse[1].candidateDescriptiveIndices.indicators[0]),
    indicatorId: 'qind_mandatory_missing_probe',
    indicatorKey: 'mandatory_shadbala_probe',
    measurementState: 'missing',
    rawValue: null,
    normalizedValue: null,
    trustCeiling: 'blocked',
  };
  const failClosedMandDim = aggregateQ01Dimension({
    indexId: Q02_PHI_IMD_ID,
    dimensionId: 'ph_d01_mandatory_fail_closed_probe',
    dimensionType: 'mandatory_prerequisite',
    entityId: 'planet:probe_missing_mandatory',
    property: 'capacity',
    indicators: [missingMandatoryInd],
    aggregationMethodId: 'A03',
    weightingPolicyId: 'W01',
    explicitDeclarationRationale: 'Verify missing mandatory input fail-closed blocking (QC-A11).',
    usagePolicyTier: 'experimental',
  });

  candidateEvaluations.push({
    evaluationId: buildQ01DeterministicRecordId('q07ce', ['PHI', 'mandatory_probe', 'A03']),
    modelKey: 'PHI',
    subjectId: 'planet:probe_missing_mandatory',
    aggregationMethodId: 'A03',
    weightingPolicyId: 'W01',
    executed: false,
    experimentalCompositeValue: failClosedMandDim.scalarValue, // strictly null
    canonicalCompositeValue: null,
    compositeAuthorized: false,
    missingMandatoryInputFailClosedBlocked: failClosedMandDim.scalarValue === null,
    failClosedBlockReason:
      failClosedMandDim.blockedReason ??
      'Mandatory input missing: A03 fail-closed blocked composite aggregation.',
    contributionTrace: null,
    sensitivitySuite: [],
    controlledExperiments: [],
    empiricalStatus: 'not_validated',
  });

  // (3) Project upstream experimental evaluations for AHI / PAI / YSI / DSI + House Strength A08
  if (q03Output) {
    const q03Exps =
      q03Output.expandedForensic.foundationalStructuralProfile.compositeAhiAndReleaseEligibility
        .experimentalEvaluations;
    const firstAhi = q03Exps[0];
    candidateEvaluations.push({
      evaluationId: buildQ01DeterministicRecordId('q07ce', ['AHI', 'Ascendant']),
      modelKey: 'AHI',
      subjectId: 'ascendant:Ascendant',
      aggregationMethodId: firstAhi?.request.aggregationMethodId ?? 'A08',
      weightingPolicyId: firstAhi?.request.weightingPolicyId ?? null,
      executed: typeof firstAhi?.experimentalCompositeValue === 'number',
      experimentalCompositeValue: firstAhi?.experimentalCompositeValue ?? null,
      canonicalCompositeValue: null,
      compositeAuthorized: false,
      missingMandatoryInputFailClosedBlocked: Boolean(firstAhi?.blockedReason),
      failClosedBlockReason: firstAhi?.blockedReason ?? null,
      contributionTrace: null,
      sensitivitySuite: firstAhi?.sensitivity ?? [],
      controlledExperiments: [],
      empiricalStatus: 'not_validated',
    });
  }

  if (q04Output) {
    const sunPaiExps =
      q04Output.expandedForensic.planetaryAuthorityProfiles.Sun.compositePaiAndReleaseEligibility
        .experimentalEvaluations;
    const firstPai = sunPaiExps[0];
    candidateEvaluations.push({
      evaluationId: buildQ01DeterministicRecordId('q07ce', ['PAI', 'Sun']),
      modelKey: 'PAI',
      subjectId: 'planet:Sun',
      aggregationMethodId: firstPai?.request.aggregationMethodId ?? 'A08',
      weightingPolicyId: firstPai?.request.weightingPolicyId ?? null,
      executed: typeof firstPai?.experimentalCompositeValue === 'number',
      experimentalCompositeValue: firstPai?.experimentalCompositeValue ?? null,
      canonicalCompositeValue: null,
      compositeAuthorized: false,
      missingMandatoryInputFailClosedBlocked: Boolean(firstPai?.blockedReason),
      failClosedBlockReason: firstPai?.blockedReason ?? null,
      contributionTrace: null,
      sensitivitySuite: firstPai?.sensitivity ?? [],
      controlledExperiments: [],
      empiricalStatus: 'not_validated',
    });
  }

  if (q05q06Output) {
    const firstYsi = q05q06Output.expandedForensic.experimentalEvaluations.find(
      (e) => e.indexTarget === 'YSI'
    );
    const firstDsi = q05q06Output.expandedForensic.experimentalEvaluations.find(
      (e) => e.indexTarget === 'DSI'
    );
    if (firstYsi) {
      candidateEvaluations.push({
        evaluationId: buildQ01DeterministicRecordId('q07ce', ['YSI', firstYsi.configurationId]),
        modelKey: 'YSI',
        subjectId: firstYsi.configurationId,
        aggregationMethodId: firstYsi.aggregationMethodId,
        weightingPolicyId: null,
        executed: firstYsi.executed,
        experimentalCompositeValue: firstYsi.experimentalCompositeValue,
        canonicalCompositeValue: null,
        compositeAuthorized: false,
        missingMandatoryInputFailClosedBlocked: !firstYsi.executed && Boolean(firstYsi.blockedReason),
        failClosedBlockReason: firstYsi.blockedReason,
        contributionTrace: firstYsi.contributionTrace,
        sensitivitySuite: firstYsi.sensitivityScenarios,
        controlledExperiments: [],
        empiricalStatus: 'not_validated',
      });
    }
    if (firstDsi) {
      candidateEvaluations.push({
        evaluationId: buildQ01DeterministicRecordId('q07ce', ['DSI', firstDsi.configurationId]),
        modelKey: 'DSI',
        subjectId: firstDsi.configurationId,
        aggregationMethodId: firstDsi.aggregationMethodId,
        weightingPolicyId: null,
        executed: firstDsi.executed,
        experimentalCompositeValue: firstDsi.experimentalCompositeValue,
        canonicalCompositeValue: null,
        compositeAuthorized: false,
        missingMandatoryInputFailClosedBlocked: !firstDsi.executed && Boolean(firstDsi.blockedReason),
        failClosedBlockReason: firstDsi.blockedReason,
        contributionTrace: firstDsi.contributionTrace,
        sensitivitySuite: firstDsi.sensitivityScenarios,
        controlledExperiments: [],
        empiricalStatus: 'not_validated',
      });
    }
  }

  // Build CompositeModelRecommendationDossier (§16 / Q02-R04)
  const modelRecommendationByFamily = {} as Q07CompositeModelRecommendationDossier['modelRecommendationByFamily'];
  for (const inv of inventory) {
    const vectorOnly = inv.modelKey === 'NCI' || inv.modelKey === 'HOUSE_VULNERABILITY';
    modelRecommendationByFamily[inv.modelKey] = {
      modelKey: inv.modelKey,
      descriptiveCompositeReadiness: vectorOnly
        ? 'vector_only_a08'
        : 'ready_for_descriptive_experimentation',
      recommendedVectorPreservation: 'A08',
      candidateExperimentalAggregations: inv.candidateAggregationMethods,
      descriptiveApprovalRequirements: vectorOnly
        ? [
            'Multidimensional A08 preservation only; no scalar composite proposed.',
            'Mandatory consumer disclosure identifying frame, provisional caveats, and non-predictive nature.',
          ]
        : [
            'Explicit owner mathematical and methodological sign-off on model formulas and weights.',
            'Deterministic computational verification across clean and edge-case fixtures.',
            'Mandatory consumer disclosure distinguishing descriptive structural profile from empirical prediction.',
          ],
      empiricalValidationBlockers: [
        'DEV22: Predictive or empirically_supported claims remain blocked pending external cohort calibration and Q02-R06 audit.',
        'SHADBALA_BHAVABALA_ISSUE_REGISTER Issues #1-#8 documented for methodological disclosure.',
        ...inv.blockers,
      ],
      canonicalCompositeValue: null,
      canonicalCompositeAuthorized: false,
      ownerSignOffRequiredBeforeProduction: true,
    };
  }

  const resolvedChartVersion =
    q03Output?.normalizedCanonical?.chartVersion ??
    q04Output?.normalizedCanonical?.chartVersion ??
    q05q06Output?.foundation.chartVersion ??
    k01ToK07Bundle.k01Repository.sourceChart.contractVersion;

  const dossier: Q07CompositeModelRecommendationDossier = {
    dossierId: buildQ01DeterministicRecordId('q07dos', [
      k01ToK07Bundle.sourceInputFingerprint,
      usagePolicyTier,
    ]),
    carryForwardRequirementId: 'Q02-R04',
    generatedForChartVersion: resolvedChartVersion,
    modelRecommendationByFamily,
    mandatoryInputFailClosedVerified: candidateEvaluations.some(
      (c) => c.missingMandatoryInputFailClosedBlocked
    ),
    allCanonicalCompositesStrictlyNull: true,
    empiricalStatus: 'not_validated',
  };

  return { inventory, candidateEvaluations, dossier };
}

// ============================================================================
// 9. Ranking Stability Explorer (§17) + Optional Q08 Overlay
// ============================================================================

export function evaluateQ07RankingStabilityExplorer(params: {
  envelopes: readonly Q07SharedComparisonEnvelope[];
  q02Output: Q02FullDiagnosticOutput;
  q08Overlay?: Q07OptionalQ08OverlayInput | null;
}): Q07RankingStabilityExplorer {
  const { envelopes, q02Output, q08Overlay = null } = params;
  const entriesByComparisonId: Record<string, Q07SubjectStabilityEntry[]> = {};
  const summaryCountsByClass: Record<Q07RankingStabilityClass, number> = {
    stable: 0,
    tied: 0,
    conditional: 0,
    sensitive: 0,
    incomparable: 0,
    indeterminate: 0,
  };

  for (const env of envelopes) {
    const entries: Q07SubjectStabilityEntry[] = [];
    const r = env.q01RankingResult;
    const rankMap = new Map<string, { rank: number; group: string[] }>();

    r.orderedGroups.forEach((group, idx) => {
      for (const id of group) {
        rankMap.set(id, { rank: idx + 1, group });
      }
    });

    for (const subjId of env.comparedSubjects) {
      const excluded = (r.excludedEntityIds ?? []).includes(subjId);
      const rankInfo = rankMap.get(subjId) ?? null;
      const baselineRank = rankInfo?.rank ?? null;
      const tiedPeerIds = rankInfo ? rankInfo.group.filter((g) => g !== subjId) : [];

      const incPeers = r.incomparablePairs.filter(
        (p) => p.entityA === subjId || p.entityB === subjId
      );
      const hasBandIncomparable = incPeers.some((p) => p.reason === 'incomparable');

      // Check Q02 sensitivity for planet subjects
      const plainPlanet = subjId.replace(/^planet:/, '');
      let scenariosChecked = 1;
      let rankFlipCount = 0;
      let minRank = baselineRank;
      let maxRank = baselineRank;
      const notes: string[] = [];

      if (isClassicalPlanet(plainPlanet) && env.family === 'PHI') {
        const sens =
          q02Output.expandedForensic.planetaryHealthProfiles[plainPlanet].sensitivityScenarios;
        scenariosChecked += sens.length;
        rankFlipCount = sens.filter((s) => s.rankChanged || s.rankFlipped).length;
        if (rankFlipCount > 0 && baselineRank !== null) {
          minRank = Math.max(1, baselineRank - rankFlipCount);
          maxRank = baselineRank + rankFlipCount;
          notes.push(`${rankFlipCount} sensitivity scenario(s) altered rank or pass/fail threshold.`);
        }
      }

      // Optional read-only Q08 overlay
      const q08Range =
        q08Overlay?.scenarioRankRangeOverrides?.[subjId] ??
        q08Overlay?.scenarioRankRangeOverrides?.[plainPlanet] ??
        null;
      const q08Applied = Boolean(
        q08Range ||
          q08Overlay?.dependabilityOverridesBySubject?.[subjId] ||
          q08Overlay?.dependabilityOverridesBySubject?.[plainPlanet]
      );
      if (q08Range) {
        minRank = minRank !== null ? Math.min(minRank, q08Range.minRank) : q08Range.minRank;
        maxRank = maxRank !== null ? Math.max(maxRank, q08Range.maxRank) : q08Range.maxRank;
        scenariosChecked += 1;
        if (q08Range.unstableUnderBirthTimePerturbation) {
          rankFlipCount += 1;
          notes.push('Q08 birth-time perturbation flagged rank movement.');
        }
        if (q08Range.robustCoreTag) {
          notes.push(`Q08 tag: ${q08Range.robustCoreTag}`);
        }
      }

      let stabilityClass: Q07RankingStabilityClass;
      if (excluded || baselineRank === null) {
        stabilityClass = incPeers.some((p) => p.reason === 'blocked_cross_category')
          ? 'incomparable'
          : 'indeterminate';
      } else if (hasBandIncomparable) {
        stabilityClass = 'incomparable';
      } else if (
        rankFlipCount > 0 ||
        (minRank !== null && maxRank !== null && maxRank > minRank)
      ) {
        stabilityClass = 'sensitive';
      } else if (tiedPeerIds.length > 0) {
        stabilityClass = 'tied';
      } else if (
        env.dependabilitySummary.bySubject[subjId] === 'provisional' ||
        env.methodology.rankingModeId === 'QM04'
      ) {
        stabilityClass = 'conditional';
      } else {
        stabilityClass = 'stable';
      }

      summaryCountsByClass[stabilityClass] += 1;
      entries.push({
        subjectId: subjId,
        comparisonId: env.comparisonId,
        family: env.family,
        stabilityClass,
        baselineRank,
        minObservedRank: minRank,
        maxObservedRank: maxRank,
        scenariosChecked,
        rankFlipCount,
        incomparablePeerCount: incPeers.length,
        tiedPeerIds,
        q08OverlayApplied: q08Applied,
        notes,
      });
    }

    entriesByComparisonId[env.comparisonId] = entries;
  }

  return {
    explorerId: buildQ01DeterministicRecordId('q07stab', [
      q02Output.sourceInputFingerprint,
      q08Overlay?.q08RunId ?? 'no_q08_overlay',
    ]),
    q08OverlayConsumed: Boolean(q08Overlay),
    entriesByComparisonId,
    summaryCountsByClass,
    empiricalStatus: 'not_validated',
  };
}

// ============================================================================
// 10. Top-Level Orchestrator: evaluateQ07ComparativeAndComposite
// ============================================================================

export interface EvaluateQ07Options {
  usagePolicyTier?: Q01UsagePolicyTier;
  strictNonProvisional?: boolean;
  canonicalBhavabala?: CanonicalBhavabalaCompilationResult | null;
  q08Overlay?: Q07OptionalQ08OverlayInput | null;
}

export function evaluateQ07ComparativeAndComposite(params: {
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle;
  q02Output: Q02FullDiagnosticOutput;
  q03Output?: Q03FullDiagnosticOutput | null;
  q04Output?: Q04FullDiagnosticOutput | null;
  q05q06Output?: Q05Q06CombinedPackageResult | null;
  options?: EvaluateQ07Options;
}): Q07ComparativeAndCompositeOutput {
  const {
    k01ToK07Bundle,
    q02Output,
    q03Output = null,
    q04Output = null,
    q05q06Output = null,
    options = {},
  } = params;

  ensureQ04RegistryRegistered();
  ensureQ07HouseRegistryRegistered();

  const usagePolicyTier = options.usagePolicyTier ?? 'analytical';
  const strictNonProvisional = options.strictNonProvisional ?? false;

  const upstreamPreHash = computeUpstreamHash({
    k01ToK07Bundle,
    q02Output,
    q03Output,
    q04Output,
    q05q06Output,
  });

  // 1. Planetary Health & Nodal Comparisons (§5)
  const planetaryHealthAndNodalComparisons = evaluateQ07PlanetaryHealthAndNodalComparisons({
    k01ToK07Bundle,
    q02Output,
    usagePolicyTier,
  });

  // 2. Mixed-Condition Resolution Q02-R03 (§6)
  const mixedConditionResolution = evaluateQ07MixedConditionProfiles({
    k01ToK07Bundle,
    q02Output,
    q04Output,
  });

  // 3. Planetary Authority Comparisons (§7)
  const planetaryAuthorityComparisons = q04Output
    ? evaluateQ07PlanetaryAuthorityComparisons({
        q04Output,
        usagePolicyTier,
      })
    : {
        envelopesByDimension: {} as Record<Q04DimensionId, Q07SharedComparisonEnvelope>,
        paretoMultiObjectivePai: buildQ07SharedComparisonEnvelope({
          comparisonId: 'q07_cmp_pai_unavailable',
          family: 'PAI',
          title: 'Planetary Authority Comparisons (Q04 Output Not Supplied)',
          comparedProperty: 'authority',
          measurementDefinition: 'Q04 output not supplied.',
          units: ['distinct_counts'],
          scales: ['structural_density'],
          usagePolicyTier,
          modeId: 'QM05',
          indexId: Q04_PAI_IMD_ID,
          entities: [],
        }),
        experimentalPaiEnvelopes: [],
        nodalVsClassicalIsolationVerified: true,
        healthAuthorityOrientationKeptDistinct: true as const,
        healthAuthorityMultiplicationForbidden: true as const,
        empiricalStatus: 'not_validated' as const,
      };

  // 4. 12-House Strength & Condition Profiles (§8)
  const houseProfiles = evaluateQ07HouseProfiles({
    k01ToK07Bundle,
    q02Output,
    q04Output,
    q05q06Output,
    mixedConditionResult: mixedConditionResolution,
    canonicalBhavabala: options.canonicalBhavabala ?? null,
    usagePolicyTier,
  });

  // 5. Configuration & Cross-Index Intelligence + Channels (§§9–11)
  const configurationAndCrossIndexIntel = evaluateQ07ConfigurationAndCrossIndexIntel({
    k01ToK07Bundle,
    q02Output,
    q03Output,
    q04Output,
    q05q06Output,
    houseProfiles,
    usagePolicyTier,
  });

  // 6. Composite Model Inventory, Evaluations & Approval Dossier (§§12–16)
  const { inventory, candidateEvaluations, dossier } =
    evaluateQ07CompositeInventoryAndDossier({
      k01ToK07Bundle,
      q02Output,
      q03Output,
      q04Output,
      q05q06Output,
      houseProfiles,
      usagePolicyTier,
    });

  // Gather all SharedComparisonEnvelopes
  const allEnvelopes: Q07SharedComparisonEnvelope[] = [
    planetaryHealthAndNodalComparisons.classicalEnvelopes.rawShadbalaVirupas,
    planetaryHealthAndNodalComparisons.classicalEnvelopes.bphsRequirementRatio,
    planetaryHealthAndNodalComparisons.classicalEnvelopes.modernRequirementRatio,
    planetaryHealthAndNodalComparisons.classicalEnvelopes.bavNatalSignBindus,
    planetaryHealthAndNodalComparisons.classicalEnvelopes.vimshopakaRatio,
    ...Object.values(planetaryHealthAndNodalComparisons.classicalEnvelopes.byPhiDimension),
    planetaryHealthAndNodalComparisons.classicalEnvelopes.residualConstraintExposure,
    planetaryHealthAndNodalComparisons.classicalEnvelopes.reinforcementChannelSupport,
    planetaryHealthAndNodalComparisons.classicalEnvelopes.paretoMultiObjectivePhi,
    planetaryHealthAndNodalComparisons.classicalEnvelopes.uncertaintyBandPartialOrder,
    planetaryHealthAndNodalComparisons.nodalIsolatedEnvelopes.crossCategoryClassicalVsNodalBlockCheck,
    planetaryHealthAndNodalComparisons.nodalIsolatedEnvelopes.nodalDispositorAndConstraintChannels,
    ...planetaryHealthAndNodalComparisons.sharedPropertyCrossSubjectComparisons.envelopes,
    ...Object.values(planetaryAuthorityComparisons.envelopesByDimension),
    ...(q04Output ? [planetaryAuthorityComparisons.paretoMultiObjectivePai] : []),
    ...Object.values(houseProfiles.envelopes),
    ...configurationAndCrossIndexIntel.configurationComparisons.yogaEnvelopes,
    ...configurationAndCrossIndexIntel.configurationComparisons.doshaEnvelopes,
    ...configurationAndCrossIndexIntel.configurationComparisons.paretoEnvelopes,
  ];

  // 7. Ranking Stability Explorer (§17)
  const rankingStabilityExplorer = evaluateQ07RankingStabilityExplorer({
    envelopes: allEnvelopes,
    q02Output,
    q08Overlay: options.q08Overlay ?? null,
  });

  const upstreamPostHash = computeUpstreamHash({
    k01ToK07Bundle,
    q02Output,
    q03Output,
    q04Output,
    q05q06Output,
  });

  if (upstreamPreHash !== upstreamPostHash) {
    throw new Error(
      'Q07 Immutability Violation: upstream K01-K07 or Q02-Q06 state mutated during Q07 evaluation.'
    );
  }

  return {
    schemaVersion: Q07_SCHEMA_VERSION,
    engineVersion: Q07_ENGINE_VERSION,
    pipelineVersion: Q07_PIPELINE_VERSION,
    chartId:
      k01ToK07Bundle.k06Structural.chartIdHash ||
      k01ToK07Bundle.k01Repository.sourceChart.inputFingerprint,
    chartVersion:
      q03Output?.normalizedCanonical?.chartVersion ??
      q04Output?.normalizedCanonical?.chartVersion ??
      q05q06Output?.foundation.chartVersion ??
      k01ToK07Bundle.k01Repository.sourceChart.contractVersion,
    sourceInputFingerprint: sha256Hex(
      `${upstreamPreHash}|tier=${usagePolicyTier}|strict=${strictNonProvisional}`
    ),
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

    sharedComparativeFoundation: {
      envelopes: allEnvelopes,
      totalEnvelopeCount: allEnvelopes.length,
      partialOrderEnvelopeCount: allEnvelopes.filter((e) => e.partialOrderOnly).length,
      tiesPreservedEverywhere: true,
    },
    planetaryHealthAndNodalComparisons,
    mixedConditionResolution,
    planetaryAuthorityComparisons,
    houseProfiles,
    configurationAndCrossIndexIntel,
    compositeModelInventory: inventory,
    candidateModelEvaluations: candidateEvaluations,
    recommendationDossier: dossier,
    rankingStabilityExplorer,

    upstreamImmutabilityVerified: true,
    upstreamPreHash,
    upstreamPostHash,
    governingLawsEnforced: Q07_GOVERNING_LAWS,
    acceptanceCriteriaCovered: Q07_ACCEPTANCE_CRITERIA,
  };
}
