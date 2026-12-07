/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — Q05 (YSI) & Q06 (DSI)
 * Dimensions, Fingerprints, Coexistence, Rankings, Dependability & Experimental Lab
 *
 * Implements Phase 2 (§§17–32):
 *  - YS-D01..YS-D07 (YSI 7-dimensional Yoga vector) reusing Q01 contracts + Q05_YSI_IMD
 *  - DS-D01..DS-D07 (DSI 7-dimensional Dosha vector) reusing Q01 contracts + Q06_DSI_IMD
 *    with strict Original -> Reinforcement -> Mitigation/Cancellation/Transformation -> Residual
 *    and separate I06 Independent Compensation
 *  - 14 Yoga Fingerprints (§20) & 13 Dosha Fingerprints (§26, enforcing I05 != I06 separation)
 *  - Yoga–Dosha Coexistence & Conflict Engine (§27) consuming K07 CIRs + Q01 Competing Channels
 *    (S, C, Net, Intensity, Overlap) while strictly blocking Chart = Yoga - Dosha
 *  - Compatible Rankings & Partial Comparisons (§31, QM01–QM06) with cross-family rejection
 *  - 7-Axis Evidence-Lineage Dependability & Dual Views (strictNonProvisional vs comprehensive, §32)
 *  - Experimental YSI/DSI Policy Evaluator (§30) with Q01 contribution trace + sensitivity
 *    while preserving canonicalCompositeYsi: null & canonicalCompositeDsi: null everywhere
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 * Zero LLM calls, zero live API calls, zero DB writes, zero upstream mutation.
 */

import { fastIdHex } from './lineage';
import type { AnalyticalKernelK01ToK07Bundle } from './k05k07Pipeline';
import type { ThreeValuedLogicValue } from './k05Types';
import type { K07ConflictFamilyId } from './k07Types';
import {
  Q01_RANKING_MODE_CATALOG,
  buildQ01DeterministicRecordId,
} from './q01Registry';
import { evaluateQ01EligibilityGates } from './q01EligibilityAndIndependence';
import { buildQuantitativeIndicatorRecord } from './q01Normalization';
import {
  aggregateQ01Dimension,
  evaluateQ01CompetingChannels,
  resolveQ01ExplicitWeights,
} from './q01WeightingAndAggregation';
import {
  evaluateQ01Completeness,
  evaluateQ01Dependability,
} from './q01CompletenessAndDependability';
import {
  evaluateQ01Ranking,
  traceQ01Contribution,
  type Q01RankingCandidateEntity,
} from './q01RankingAndTracing';
import type {
  Q01ChannelBalanceRecord,
  Q01DimensionType,
  Q01GatingAuditRecord,
  Q01MeasurementProperty,
  Q01MeasurementState,
  Q01RankingModeId,
  Q01SensitivityScenarioRecord,
  Q01UsagePolicyTier,
  Q01WeightingPolicyId,
  QuantitativeDimensionRecord,
  QuantitativeIndicatorRecord,
} from './q01Types';
import type { Q02FullDiagnosticOutput } from './q02Pipeline';
import type { Q03FullDiagnosticOutput } from './q03Types';
import type { Q04FullDiagnosticOutput } from './q04Types';
import {
  Q05_DIMENSION_IDS,
  Q05_DIMENSION_TO_Q01_DIM_ID,
  Q05_DIMENSION_TO_Q01_PROPERTY,
  Q05_Q06_SCHEMA_VERSION,
  Q05_YSI_IMD_ID,
  Q06_DIMENSION_IDS,
  Q06_DIMENSION_TO_Q01_DIM_ID,
  Q06_DIMENSION_TO_Q01_PROPERTY,
  Q06_DSI_IMD_ID,
  type Q05DimensionId,
  type Q05DimensionKey,
  type Q05YogaDimensionEntry,
  type Q05YogaDimensionProfile,
  type Q05YogaFingerprintEntry,
  type Q05YogaFingerprintEvaluation,
  type Q05YogaFingerprintId,
  type Q05Q06CoexistenceInteractionRecord,
  type Q05Q06CoexistenceMechanism,
  type Q05Q06CoexistenceSummary,
  type Q05Q06ComparativeRankingBundle,
  type Q05Q06ComparativeRankingProfile,
  type Q05Q06CompatibleRankingBasis,
  type Q05Q06ConfigurationDependabilityRecord,
  type Q05Q06ConfigurationFoundationProfile,
  type Q05Q06DependabilityAndDualViewSummary,
  type Q05Q06ExperimentalPolicyRequest,
  type Q05Q06ExperimentalPolicyResult,
  type Q05Q06IncompatibleComparisonRejection,
  type Q05Q06QualificationState,
  type Q05Q06SharedFoundationResult,
  type Q05Q06DimensionsAndComparisonResult,
  type Q06DimensionId,
  type Q06DimensionKey,
  type Q06DoshaDimensionEntry,
  type Q06DoshaDimensionProfile,
  type Q06DoshaFingerprintEntry,
  type Q06DoshaFingerprintEvaluation,
  type Q06DoshaFingerprintId,
  type Q06DoshaResidualCondition,
} from './q05q06Types';
import {
  Q05_INDICATOR_CATALOG,
  Q06_INDICATOR_CATALOG,
  Q05Q06_EXPERIMENTAL_POLICIES,
  Q05Q06_RESIDUAL_POLICIES,
  ensureQ05Q06RegistriesRegistered,
} from './q05q06Registry';
import type {
  AnalyticalEvidenceRepository,
  CanonicalEvidenceFrame,
  EvidenceEntityRef,
  PropagatedTrustLevel,
} from './types';

function nowMs(): number {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();
}

function round6(v: number): number {
  const r = Math.round(v * 1_000_000) / 1_000_000;
  return Object.is(r, -0) ? 0 : r;
}

function dedupeSorted(items: readonly string[]): string[] {
  return Array.from(new Set(items.filter((x) => x.length > 0))).sort((a, b) =>
    a.localeCompare(b)
  );
}

const Q05_DIMENSION_ID_TO_KEY: Readonly<Record<Q05DimensionId, Q05DimensionKey>> =
  Object.freeze({
    'YS-D01': 'qualification_and_defining_purity',
    'YS-D02': 'participant_and_mechanism_potency',
    'YS-D03': 'configuration_integrity',
    'YS-D04': 'dependency_and_divisional_support',
    'YS-D05': 'structural_significance',
    'YS-D06': 'reinforcement_and_modification',
    'YS-D07': 'residual_configuration_condition',
  });

const Q06_DIMENSION_ID_TO_KEY: Readonly<Record<Q06DimensionId, Q06DimensionKey>> =
  Object.freeze({
    'DS-D01': 'qualification_and_afflicting_mechanism',
    'DS-D02': 'original_affliction_potency',
    'DS-D03': 'mechanism_integrity_and_persistence',
    'DS-D04': 'dependency_and_structural_exposure',
    'DS-D05': 'reinforcement_and_compounding_constraints',
    'DS-D06': 'mitigation_cancellation_and_transformation',
    'DS-D07': 'residual_affliction_condition',
  });

function resolveCanonicalEvidenceFrame(
  frame: Q05Q06ConfigurationFoundationProfile['chartFrame']
): CanonicalEvidenceFrame {
  if (
    frame === 'vedic_lahiri' ||
    frame === 'kp_placidus' ||
    frame === 'western_tropical'
  ) {
    return frame;
  }
  return 'vedic_lahiri';
}

function buildMissingGatingFallback(params: {
  indexId: string;
  dimensionId: string;
  indicatorKey: string;
  targetProperty: Q01MeasurementProperty;
  entityRef: EvidenceEntityRef;
  trustCeiling: PropagatedTrustLevel;
  reason: string;
}): Q01GatingAuditRecord {
  const blocked = params.trustCeiling === 'blocked';
  return {
    auditId: buildQ01DeterministicRecordId('qgate', [
      params.indexId,
      params.dimensionId,
      params.indicatorKey,
      params.entityRef.id,
      params.reason,
    ]),
    indexId: params.indexId,
    dimensionId: params.dimensionId,
    indicatorKey: params.indicatorKey,
    entityId: params.entityRef.id,
    subjectName: params.entityRef.name,
    targetProperty: params.targetProperty,
    gateResults: [
      {
        gateId: 'G01',
        gateName: 'Evidence Trust & Non-Fabrication Check',
        passed: false,
        action: 'block',
        reasonCode: 'g01_no_matching_frame_evidence',
        message: params.reason,
        affectedEvidenceIds: [],
        taintFlags: [blocked ? 'blocked' : 'missing_input'],
      },
    ],
    overallEligible: false,
    resultingMeasurementState: blocked ? 'excluded' : 'missing',
    trustCeiling: blocked ? 'blocked' : params.trustCeiling,
    acceptedEvidenceIds: [],
    excludedEvidenceIds: [],
    blockingGates: ['G01'],
    taintFlags: [blocked ? 'blocked' : 'missing_input'],
    empiricalStatus: 'not_validated',
  };
}

interface MeasureConfigurationIndicatorParams {
  indexId: typeof Q05_YSI_IMD_ID | typeof Q06_DSI_IMD_ID;
  dimensionId: string;
  indicatorKey: string;
  config: Q05Q06ConfigurationFoundationProfile;
  k01Repo: AnalyticalEvidenceRepository;
  k03Authority: AnalyticalKernelK01ToK07Bundle['k03Authority'] | null;
  k05Interaction: AnalyticalKernelK01ToK07Bundle['k05Interaction'] | null;
  rawValue: number | string | null;
  ordinalRank?: number;
  totalLevels?: number;
  categoryLabel?: string | null;
  strictNonProvisional: boolean;
  extraLimitations?: string[];
  allowMissingBypassForCategorical?: boolean;
}

function measureConfigurationIndicator(
  params: MeasureConfigurationIndicatorParams
): {
  indicatorRecord: QuantitativeIndicatorRecord;
  dimensionRecord: QuantitativeDimensionRecord;
  gatingAudit: Q01GatingAuditRecord;
} {
  const {
    indexId,
    dimensionId,
    indicatorKey,
    config,
    k01Repo,
    k03Authority,
    k05Interaction,
    rawValue,
    ordinalRank,
    totalLevels,
    categoryLabel,
    strictNonProvisional,
    extraLimitations = [],
    allowMissingBypassForCategorical = false,
  } = params;

  const catalog = indexId === Q05_YSI_IMD_ID ? Q05_INDICATOR_CATALOG : Q06_INDICATOR_CATALOG;
  const spec = catalog.find((c) => c.indicatorKey === indicatorKey);
  if (!spec) {
    throw new Error(`Unknown ${indexId} indicatorKey "${indicatorKey}".`);
  }
  const q01DimId =
    indexId === Q05_YSI_IMD_ID
      ? Q05_DIMENSION_TO_Q01_DIM_ID[dimensionId as Q05DimensionId]
      : Q06_DIMENSION_TO_Q01_DIM_ID[dimensionId as Q06DimensionId];

  const entityRef: EvidenceEntityRef = {
    type: 'configuration',
    id: config.configurationId,
    name: config.name,
  };

  const configFrame = resolveCanonicalEvidenceFrame(config.chartFrame);
  const allEvMap = new Map(
    [...k01Repo.natalEvidence, ...k01Repo.temporalEvidence].map((e) => [e.evidenceId, e])
  );
  // Filter candidate evidence to the configuration's natal frame so G05 frame isolation works cleanly
  const matchedFrameEvIds = config.sourceEvidenceIds.filter((id) => {
    const ev = allEvMap.get(id);
    return ev !== undefined && ev.frame === configFrame;
  });
  // Preserve any temporal evidence IDs only if intentionally testing G04? Never: temporal stays quarantined in §33.
  const fallbackFrameEvIds =
    matchedFrameEvIds.length > 0
      ? matchedFrameEvIds
      : k01Repo.natalEvidence
          .filter(
            (e) =>
              e.frame === configFrame &&
              e.verification.propagatedTrust !== 'blocked'
          )
          .slice(0, 1)
          .map((e) => e.evidenceId);

  const hasEvidence = fallbackFrameEvIds.length > 0;
  const rawPresent =
    spec.normalizationMethodId === 'N04'
      ? typeof ordinalRank === 'number'
      : typeof rawValue === 'number' && Number.isFinite(rawValue);

  // When a local classical rule resolved this configuration's qualification (e.g. Mars in H12 -> Mangal Dosha qualified
  // despite provider reporting is_present=false), prevent K05's raw provider-presence R01 evaluation from spuriously blocking G08.
  const effectiveK05Interaction =
    k05Interaction &&
    config.localVerification.status !== 'unverified_provider_only' &&
    (config.qualificationState === 'qualified' ||
      config.qualificationState === 'conditionally_qualified' ||
      config.qualificationState === 'method_dependent')
      ? {
          ...k05Interaction,
          qualificationRecords: {
            ...k05Interaction.qualificationRecords,
            evaluations: k05Interaction.qualificationRecords.evaluations.filter(
              (q) =>
                !(
                  q.targetEntity.id === config.configurationId &&
                  q.ruleId === 'R01_QUAL_CONFIGURATION_YOGA_OR_DOSHA' &&
                  q.combinedResult !== true
                )
            ),
          },
        }
      : k05Interaction;

  let gatingAudit: Q01GatingAuditRecord;
  if (hasEvidence) {
    const gatingRes = evaluateQ01EligibilityGates({
      k01Repo,
      k03Authority,
      k05Interaction: effectiveK05Interaction,
      requireRegisteredIndex: true,
      candidate: {
        indexId,
        dimensionId: q01DimId,
        indicatorKey: spec.indicatorKey,
        entityRef,
        subjectName: config.name,
        targetProperty: spec.property,
        dimensionProperty: spec.property,
        dimensionType: 'non_aggregatable',
        scale: spec.scale,
        expectedFrame: configFrame,
        expectedTemporalScope: 'natal_invariant',
        allowProvisionalEvidence: !strictNonProvisional,
        strictNonProvisional,
        usagePolicyTier: 'analytical',
        normalizationMethodId: spec.normalizationMethodId,
        aggregationMethodId: 'A08',
        domainKind: 'general',
        evidenceIds: fallbackFrameEvIds,
        rawNumericPresent: allowMissingBypassForCategorical ? true : rawPresent,
      },
    });
    gatingAudit = gatingRes.audit;
  } else {
    gatingAudit = buildMissingGatingFallback({
      indexId,
      dimensionId: q01DimId,
      indicatorKey: spec.indicatorKey,
      targetProperty: spec.property,
      entityRef,
      trustCeiling: config.dependability.overallDependabilityCeiling,
      reason: `No natal K01 evidence bound for configuration "${config.configurationId}" in frame "${configFrame}".`,
    });
  }

  // If rawValue is legitimately missing (e.g. non-classical nodal Yoga has null Shadbala),
  // keep measurementState='missing' even when fallback evidence exists.
  const normalizationContext =
    spec.normalizationMethodId === 'N01'
      ? {
          referenceValue: 1,
          threshold: 1,
          minValue: 0,
          clampBounds: spec.scale.bounds ?? null,
          provenanceNote: 'Q05/Q06 configuration ratio indicator normalized cleanly under Q01 N01.',
        }
      : spec.normalizationMethodId === 'N04'
      ? {
          ordinalRank,
          totalLevels,
          categoryLabel,
          provenanceNote: 'Ordinal classification preserved without unapproved cardinalization (QI04 / YD-L02).',
        }
      : {
          saturationModelId: 'hyperbolic_saturation' as const,
          saturationRateK: 0.5,
          asymptoteL: 1,
          provenanceNote:
            'Explicit descriptive structural-count hyperbolic saturation projection (k=0.5, L=1.0; non-validated analytical proxy).',
        };

  let indicatorRecord = buildQuantitativeIndicatorRecord({
    indexId,
    dimensionId: q01DimId,
    spec: {
      indicatorKey: spec.indicatorKey,
      property: spec.property,
      scale: spec.scale,
      normalizationMethodId: spec.normalizationMethodId,
    },
    entityRef,
    gatingAudit,
    rawValue: spec.normalizationMethodId === 'N04' ? (categoryLabel ?? rawValue) : rawValue,
    normalizationContext,
    limitations: extraLimitations,
  });

  // For strictly non-provisional exclusion when config itself depends on provisional K01 evidence
  if (strictNonProvisional && config.dependability.provisionalEvidenceIds.length > 0) {
    indicatorRecord = {
      ...indicatorRecord,
      measurementState: 'excluded',
      normalizedValue: null,
      trustCeiling: 'blocked',
      limitations: dedupeSorted([
        ...indicatorRecord.limitations,
        'strictNonProvisional=true excluded configuration dependent on provisional K01 evidence.',
      ]),
    };
  }

  // Preserve legitimate categorical states for N04 or indeterminate qualification
  if (
    !rawPresent &&
    indicatorRecord.measurementState !== 'excluded'
  ) {
    indicatorRecord = {
      ...indicatorRecord,
      measurementState:
        config.qualificationState === 'indeterminate' ? 'indeterminate' : 'missing',
      normalizedValue: null,
    };
  } else if (
    config.qualificationState === 'indeterminate' &&
    (spec.property === 'existence' || dimensionId === 'YS-D07' || dimensionId === 'DS-D07')
  ) {
    indicatorRecord = {
      ...indicatorRecord,
      measurementState: 'indeterminate',
      normalizedValue: null,
      limitations: dedupeSorted([
        ...indicatorRecord.limitations,
        'Configuration qualification is indeterminate (YD-L05): missing evidence never coerced to 0.',
      ]),
    };
  }

  const dimensionRecord = aggregateQ01Dimension({
    indexId,
    dimensionId: q01DimId,
    dimensionType: 'non_aggregatable',
    entityId: config.configurationId,
    property: spec.property,
    indicators: [indicatorRecord],
    aggregationMethodId: 'A08',
    weightingPolicyId: null,
  });

  // If A08 kept dimensionState 'measured' despite missing/indeterminate/excluded/not_applicable status, preserve exact indicator state
  const normalizedDimensionRecord: QuantitativeDimensionRecord =
    indicatorRecord.measurementState === 'missing' ||
    indicatorRecord.measurementState === 'indeterminate' ||
    indicatorRecord.measurementState === 'excluded' ||
    indicatorRecord.measurementState === 'not_applicable'
      ? {
          ...dimensionRecord,
          measurementState: indicatorRecord.measurementState,
          scalarValue: null,
          blockedReason:
            dimensionRecord.blockedReason ??
            `Indicator "${spec.indicatorKey}" is ${indicatorRecord.measurementState}.`,
        }
      : dimensionRecord;

  return {
    indicatorRecord,
    dimensionRecord: normalizedDimensionRecord,
    gatingAudit,
  };
}

function mapYogaIntegrityOrdinal(
  config: Q05Q06ConfigurationFoundationProfile
): { rank: number; total: number; label: string } {
  const s = config.integrityProfile.status;
  if (s === 'intact') return { rank: 4, total: 4, label: 'intact' };
  if (s === 'partially_compromised_preserved') {
    return { rank: 3, total: 4, label: 'partially_compromised_preserved' };
  }
  if (s === 'failed_qualification') return { rank: 1, total: 4, label: 'failed_qualification' };
  return { rank: 2, total: 4, label: 'indeterminate' };
}

function mapDoshaIntegrityOrdinal(
  config: Q05Q06ConfigurationFoundationProfile
): { rank: number; total: number; label: string } {
  const s = config.integrityProfile.status;
  if (s === 'intact') return { rank: 4, total: 4, label: 'full_unmitigated_mechanism' };
  if (s === 'partially_compromised_preserved') {
    return { rank: 3, total: 4, label: 'partially_mitigated_or_modified_retained' };
  }
  if (s === 'failed_qualification') return { rank: 1, total: 4, label: 'disqualified_mechanism' };
  return { rank: 2, total: 4, label: 'indeterminate_persistence' };
}

function isInactiveConfigurationState(
  qualificationState: Q05Q06QualificationState
): boolean {
  return (
    qualificationState === 'not_qualified' ||
    qualificationState === 'not_evaluated' ||
    qualificationState === 'unsupported_by_current_registry'
  );
}

// ============================================================================
// 1. YSI 7-Dimensional Evaluator (§17–§19, YD-A12)
// ============================================================================

export interface EvaluateQ05YogaDimensionsParams {
  foundation: Q05Q06SharedFoundationResult;
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle;
  strictNonProvisional?: boolean;
}

export function evaluateQ05YogaDimensions(
  params: EvaluateQ05YogaDimensionsParams
): Record<string, Q05YogaDimensionProfile> {
  ensureQ05Q06RegistriesRegistered();
  const { foundation, k01ToK07Bundle, strictNonProvisional = foundation.strictNonProvisional } = params;
  const k01Repo = k01ToK07Bundle.k01Repository;
  const k03Authority = k01ToK07Bundle.k03Authority;
  const k05Interaction = k01ToK07Bundle.k05Interaction;

  const profiles: Record<string, Q05YogaDimensionProfile> = {};

  for (const config of foundation.configurations) {
    if (config.polarClass !== 'yoga' && config.polarClass !== 'neutral_or_mixed') {
      continue;
    }
    if (config.polarClass === 'neutral_or_mixed' && config.configurationKind === 'dosha') {
      continue;
    }

    const yogaInteg = mapYogaIntegrityOrdinal(config);
    const hasMandatoryFailed = config.mandatoryConditionsSatisfied === false;
    const hasMandatoryIndet = config.mandatoryConditionsSatisfied === 'indeterminate';
    const isInactive = isInactiveConfigurationState(config.qualificationState);

    // YS-D02: Mandatory participant minimum capacity preferred if available, else mean qualified ratio
    const ysD02Raw = isInactive
      ? null
      : config.potencyProfile.mandatoryParticipantMinShadbalaRatio ??
        config.potencyProfile.meanQualifiedParticipantShadbalaRatio ??
        null;

    // YS-D04: Divisional & dependency support count (D9/Vargottama + non-constraining supporting channels)
    const ysD04Raw = isInactive ? 0 : config.potencyProfile.divisionalContinuityCount;

    // YS-D05: Structural significance distinct houses touched (never multiplies potency by authority!)
    const ysD05Raw = isInactive ? 0 : config.structuralSignificance.relevantHouses.length;

    // YS-D06: Independent reinforcement channels (I03 / reinforcing participants)
    const reinforcementMods = isInactive
      ? []
      : config.applicableModifications.filter(
          (m) => m.operation === 'reinforcement' || m.operation === 'synergy'
        );
    const constraintMods = isInactive
      ? []
      : config.applicableModifications.filter(
          (m) => m.operation === 'attenuation' || m.operation === 'limitation' || m.operation === 'competition'
        );
    const reinforcingParticipants = isInactive
      ? []
      : config.participants.filter((p) => p.roles.includes('reinforcing'));
    const ysD06Raw = reinforcementMods.length + reinforcingParticipants.length;

    // YS-D07: Residual configuration retention ratio (distinct from YS-D01; never copied or invented)
    let residualStatus: Q05YogaDimensionProfile['residualSummary']['residualStatus'];
    let ysD07Raw: number | null;
    if (hasMandatoryFailed || config.qualificationState === 'not_qualified') {
      residualStatus = 'disqualified';
      ysD07Raw = 0;
    } else if (
      hasMandatoryIndet ||
      config.qualificationState === 'indeterminate' ||
      config.qualificationState === 'not_evaluated' ||
      config.qualificationState === 'unsupported_by_current_registry'
    ) {
      residualStatus = 'indeterminate';
      ysD07Raw = null;
    } else if (constraintMods.length > 0 || config.integrityProfile.internalConstraints.length > 0) {
      residualStatus =
        config.applicableModifications.length > 0 ? 'modified_retained' : 'constrained_preserved';
      // Preserve as unavailable (null) when residual strength cannot be computed from justified modification evidence
      ysD07Raw = null;
    } else {
      residualStatus = 'unconstrained';
      ysD07Raw = 1.0;
    }

    const ysD01Raw =
      config.qualificationState === 'indeterminate' ||
      config.qualificationState === 'not_evaluated' ||
      config.qualificationState === 'unsupported_by_current_registry'
        ? null
        : config.conditionCoverageRatio;

    const rawSpecs: Record<
      Q05DimensionId,
      {
        indicatorKey: string;
        rawValue: number | string | null;
        ordinalRank?: number;
        totalLevels?: number;
        categoryLabel?: string | null;
        extraLimitations?: string[];
      }
    > = {
      'YS-D01': {
        indicatorKey: 'yoga_defining_condition_coverage',
        rawValue: ysD01Raw,
        extraLimitations: hasMandatoryFailed
          ? ['Mandatory condition failed (YD-L07): optional coverage cannot override disqualification.']
          : [],
      },
      'YS-D02': {
        indicatorKey: 'yoga_participant_capacity_ratio',
        rawValue: ysD02Raw,
        extraLimitations:
          ysD02Raw === null
            ? ['No classical Shadbala participant ratio (e.g. Rahu/Ketu nodal configuration, unverified rule, or missing capacity).']
            : [],
      },
      'YS-D03': {
        indicatorKey: 'yoga_integrity_class_ordinal',
        rawValue: yogaInteg.label,
        ordinalRank: yogaInteg.rank,
        totalLevels: yogaInteg.total,
        categoryLabel: yogaInteg.label,
      },
      'YS-D04': {
        indicatorKey: 'yoga_divisional_support_count',
        rawValue: ysD04Raw,
        extraLimitations: ['D9 support never auto-cancels D1 constraint (YD-L09).'],
      },
      'YS-D05': {
        indicatorKey: 'yoga_structural_houses_governed_count',
        rawValue: ysD05Raw,
        extraLimitations: ['Structural reach exposed without multiplying potency by Q04 authority (YD-L04).'],
      },
      'YS-D06': {
        indicatorKey: 'yoga_reinforcement_channel_count',
        rawValue: ysD06Raw,
      },
      'YS-D07': {
        indicatorKey: 'yoga_residual_potency_state',
        rawValue: ysD07Raw,
        extraLimitations:
          ysD07Raw === null &&
          (residualStatus === 'modified_retained' || residualStatus === 'constrained_preserved')
            ? [
                'Residual Yoga strength unavailable: constrained/modified configuration lacks a justified modification retention coefficient (preserved as null rather than inventing retention or copying YS-D01 coverage).',
              ]
            : ['Distinct residual retention axis (never copies YS-D01 condition coverage).'],
      },
    };

    const dimensions = {} as Record<Q05DimensionId, Q05YogaDimensionEntry>;
    const indicatorRecords: QuantitativeIndicatorRecord[] = [];
    const dimensionRecords: QuantitativeDimensionRecord[] = [];

    for (const dimId of Q05_DIMENSION_IDS) {
      const specInput = rawSpecs[dimId];
      const measured = measureConfigurationIndicator({
        indexId: Q05_YSI_IMD_ID,
        dimensionId: dimId,
        indicatorKey: specInput.indicatorKey,
        config,
        k01Repo,
        k03Authority,
        k05Interaction,
        rawValue: specInput.rawValue,
        ordinalRank: specInput.ordinalRank,
        totalLevels: specInput.totalLevels,
        categoryLabel: specInput.categoryLabel,
        strictNonProvisional,
        extraLimitations: specInput.extraLimitations,
      });

      const isBlockedOrMissing =
        measured.indicatorRecord.measurementState === 'missing' ||
        measured.indicatorRecord.measurementState === 'indeterminate' ||
        measured.indicatorRecord.measurementState === 'excluded' ||
        measured.indicatorRecord.measurementState === 'not_applicable';

      const candidateScalar =
        dimId === 'YS-D01'
          ? ysD01Raw
          : dimId === 'YS-D02'
          ? ysD02Raw
          : dimId === 'YS-D03'
          ? null
          : dimId === 'YS-D04'
          ? ysD04Raw
          : dimId === 'YS-D05'
          ? ysD05Raw
          : dimId === 'YS-D06'
          ? ysD06Raw
          : ysD07Raw;

      const scalarValue = isBlockedOrMissing ? null : candidateScalar;

      dimensions[dimId] = {
        dimensionId: dimId,
        dimensionKey: Q05_DIMENSION_ID_TO_KEY[dimId],
        q01DimensionId: Q05_DIMENSION_TO_Q01_DIM_ID[dimId],
        property: Q05_DIMENSION_TO_Q01_PROPERTY[dimId],
        measurementState: measured.indicatorRecord.measurementState,
        scalarValue,
        categoryLabel:
          measured.indicatorRecord.ordinalDetails?.categoryLabel ??
          specInput.categoryLabel ??
          null,
        trustCeiling: measured.indicatorRecord.trustCeiling,
        q01IndicatorRecord: measured.indicatorRecord,
        q01DimensionRecord: measured.dimensionRecord,
        gatingAudit: measured.gatingAudit,
        limitations: measured.indicatorRecord.limitations,
      };

      indicatorRecords.push(measured.indicatorRecord);
      dimensionRecords.push(measured.dimensionRecord);
    }

    const completeness = evaluateQ01Completeness({
      indexId: Q05_YSI_IMD_ID,
      entityId: config.configurationId,
      items: Q05_DIMENSION_IDS.map((dimId) => ({
        id: Q05_DIMENSION_TO_Q01_DIM_ID[dimId],
        measurementState: dimensions[dimId].measurementState,
        mandatory: false,
        optionalRedistributable: false,
      })),
      redistributionPolicy: 'none',
      strictNonProvisional,
    });

    const dependability = evaluateQ01Dependability({
      indexId: Q05_YSI_IMD_ID,
      entityId: config.configurationId,
      k01Repo,
      evidenceIds: config.sourceEvidenceIds,
      completeness,
      channels: Q05_DIMENSION_IDS.map((dimId) => ({
        id: dimId,
        role: 'non_aggregatable' as Q01DimensionType,
        dependabilityScore:
          dimensions[dimId].trustCeiling === 'usable'
            ? 1.0
            : dimensions[dimId].trustCeiling === 'provisional'
            ? 0.6
            : 0,
        trustCeiling: dimensions[dimId].trustCeiling,
        usable:
          dimensions[dimId].measurementState === 'measured' ||
          (!strictNonProvisional && dimensions[dimId].measurementState === 'provisional'),
      })),
    });

    profiles[config.configurationId] = {
      configurationId: config.configurationId,
      canonicalKey: config.canonicalKey,
      name: config.name,
      configurationKind: config.configurationKind,
      configurationFamily: config.configurationFamily,
      chartFrame: config.chartFrame,
      indexId: Q05_YSI_IMD_ID,
      canonicalCompositeYsi: null,
      compositeAuthorized: false,
      nonCompositeReason:
        'Canonical composite YSI strictly null (YD-L19, §30): all seven dimensions YS-D01..YS-D07 preserved independently.',
      qualificationState:
        strictNonProvisional && config.dependability.provisionalEvidenceIds.length > 0
          ? 'indeterminate'
          : config.qualificationState,
      threeValuedResult:
        strictNonProvisional && config.dependability.provisionalEvidenceIds.length > 0
          ? 'indeterminate'
          : config.threeValuedResult,
      conditionCoverageRatio: config.conditionCoverageRatio,
      purityClass: config.purityClass,
      dimensions,
      indicatorRecords,
      dimensionRecords,
      completeness,
      dependability,
      reinforcementSummary: {
        divisionalSupportCount: ysD04Raw,
        reinforcementChannelCount: ysD06Raw,
        appliedModificationsCount: config.applicableModifications.length,
        constraintCount:
          config.integrityProfile.internalConstraints.length +
          config.integrityProfile.externalConstraints.length,
        d9SupportDoesNotAutoCancelD1Constraint: true,
      },
      residualSummary: {
        residualStatus,
        residualRetentionRatio: ysD07Raw,
        summary: config.residualConditionSummary,
      },
      sourceEvidenceIds: [...config.sourceEvidenceIds],
      empiricalStatus: 'not_validated',
    };
  }

  return profiles;
}

// ============================================================================
// 2. DSI 7-Dimensional Evaluator (§21–§25, YD-A13..A16)
// ============================================================================

export interface EvaluateQ06DoshaDimensionsParams {
  foundation: Q05Q06SharedFoundationResult;
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle;
  strictNonProvisional?: boolean;
  /**
   * Optional explicit calibrated partial-mitigation parameter overrides keyed by configurationId or '*'
   * ONLY used when proportional policy is explicitly requested in experimental/analytical runs (§25).
   */
  explicitPartialMitigationMByConfigId?: Readonly<Record<string, { policyId: string; m: number }>>;
}

export function evaluateQ06DoshaDimensions(
  params: EvaluateQ06DoshaDimensionsParams
): Record<string, Q06DoshaDimensionProfile> {
  ensureQ05Q06RegistriesRegistered();
  const {
    foundation,
    k01ToK07Bundle,
    strictNonProvisional = foundation.strictNonProvisional,
    explicitPartialMitigationMByConfigId = {},
  } = params;
  const k01Repo = k01ToK07Bundle.k01Repository;
  const k03Authority = k01ToK07Bundle.k03Authority;
  const k05Interaction = k01ToK07Bundle.k05Interaction;

  const profiles: Record<string, Q06DoshaDimensionProfile> = {};

  for (const config of foundation.configurations) {
    if (config.polarClass !== 'dosha') {
      continue;
    }

    const doshaInteg = mapDoshaIntegrityOrdinal(config);
    const isInactive = isInactiveConfigurationState(config.qualificationState);

    // §22 Original Condition preserved pre-mitigation (strictly null for disqualified / unverified configs)
    const originalAfflictionPotencyRatio = isInactive
      ? null
      : config.potencyProfile.mandatoryParticipantMinShadbalaRatio ??
        config.potencyProfile.meanQualifiedParticipantShadbalaRatio ??
        null;

    // §23 Compounding constraints
    const compoundingMods = isInactive
      ? []
      : config.applicableModifications.filter(
          (m) => m.operation === 'reinforcement' || m.operation === 'limitation' || m.operation === 'competition'
        );
    const compoundingReasons = isInactive
      ? []
      : dedupeSorted([
          ...config.integrityProfile.internalConstraints,
          ...config.integrityProfile.externalConstraints,
          ...compoundingMods.map((m) => `${m.ruleId}:${m.modifiedCondition}`),
        ]);
    const compoundingCount = isInactive
      ? 0
      : compoundingMods.length + config.integrityProfile.internalConstraints.length;

    // §24 Mitigation / Cancellation / Transformation separated cleanly from I06 Independent Compensation
    const cancellationMods = isInactive
      ? []
      : config.applicableModifications.filter((m) => m.operation === 'cancellation');
    const attenuationMods = isInactive
      ? []
      : config.applicableModifications.filter((m) => m.operation === 'attenuation');
    const transformationMods = isInactive
      ? []
      : config.applicableModifications.filter((m) => m.operation === 'transformation');
    const compensationMods = isInactive
      ? []
      : config.applicableModifications.filter((m) => m.operation === 'compensation');

    const conditionalMitigationDefining = isInactive
      ? []
      : config.definingConditions.filter(
          (c) => c.conditionRole === 'conditional' && c.satisfied === true
        );
    const mitigationChannelCount =
      cancellationMods.length +
      attenuationMods.length +
      transformationMods.length +
      conditionalMitigationDefining.length;

    const orderKeysApplied = isInactive
      ? []
      : dedupeSorted(
          config.applicableModifications
            .map((m) => m.alreadyAppliedK05OrderKey)
            .filter((k): k is string => Boolean(k))
        );

    const compensatingEntities = isInactive
      ? []
      : dedupeSorted([
          ...config.independentCompensationRecords.map((r) => r.targetEntityId),
          ...config.participants
            .filter((p) => p.roles.includes('compensating'))
            .map((p) => p.entityId),
          ...compensationMods.map((m) => m.targetEntityId),
        ]);
    const compensationChannelCount = isInactive
      ? 0
      : config.independentCompensationRecords.length + compensatingEntities.length > 0
      ? Math.max(config.independentCompensationRecords.length, compensatingEntities.length)
      : 0;

    // §25 Residual Calculation (proportional formula ONLY if compatible policy + explicit m in [0, 1])
    const explicitOverride =
      explicitPartialMitigationMByConfigId[config.configurationId] ??
      explicitPartialMitigationMByConfigId['*'] ??
      null;
    const registeredProportionalPolicy =
      explicitOverride &&
      explicitOverride.policyId === 'RES_PROPORTIONAL_PARTIAL_MITIGATION_UNVALIDATED' &&
      typeof explicitOverride.m === 'number' &&
      Number.isFinite(explicitOverride.m) &&
      explicitOverride.m >= 0 &&
      explicitOverride.m <= 1
        ? Q05Q06_RESIDUAL_POLICIES.RES_PROPORTIONAL_PARTIAL_MITIGATION_UNVALIDATED
        : null;

    let residualStatus: Q06DoshaResidualCondition['residualStatus'];
    let residualScalar: number | null = null;
    let proportionalFormulaApplied = false;

    if (config.qualificationState === 'not_qualified') {
      residualStatus = 'disqualified';
      residualScalar = 0;
    } else if (
      config.qualificationState === 'indeterminate' ||
      config.qualificationState === 'not_evaluated' ||
      config.qualificationState === 'unsupported_by_current_registry'
    ) {
      residualStatus = 'indeterminate';
      residualScalar = null;
    } else if (transformationMods.length > 0) {
      residualStatus = 'transformed_mechanism';
      residualScalar = null; // Transformed expression must not be equated to zero or naively subtracted
    } else if (cancellationMods.length > 0) {
      residualStatus = 'qualified_cancellation_target_specific';
      // Original defining condition still stays inspectable; residual target-specific is categorical unless quantified
      residualScalar = null;
    } else if (
      (attenuationMods.length > 0 || conditionalMitigationDefining.length > 0) &&
      registeredProportionalPolicy &&
      explicitOverride &&
      originalAfflictionPotencyRatio !== null
    ) {
      residualStatus = 'partially_mitigated_proportional_experimental';
      residualScalar = round6(originalAfflictionPotencyRatio * (1 - explicitOverride.m));
      proportionalFormulaApplied = true;
    } else if (attenuationMods.length > 0 || conditionalMitigationDefining.length > 0) {
      residualStatus = 'partially_mitigated_categorical';
      // §25 / Scenario 19: Do NOT fabricate m or equate unquantified residual to 0!
      residualScalar = null;
    } else {
      residualStatus = 'full_unmitigated';
      residualScalar = originalAfflictionPotencyRatio;
    }

    const exposedHouses = isInactive ? [] : [...config.structuralSignificance.relevantHouses];
    const dsD01Raw =
      config.qualificationState === 'indeterminate' ||
      config.qualificationState === 'not_evaluated' ||
      config.qualificationState === 'unsupported_by_current_registry'
        ? null
        : config.conditionCoverageRatio;

    const rawSpecs: Record<
      Q06DimensionId,
      {
        indicatorKey: string;
        rawValue: number | string | null;
        ordinalRank?: number;
        totalLevels?: number;
        categoryLabel?: string | null;
        extraLimitations?: string[];
      }
    > = {
      'DS-D01': {
        indicatorKey: 'dosha_defining_condition_coverage',
        rawValue: dsD01Raw,
      },
      'DS-D02': {
        indicatorKey: 'dosha_original_affliction_potency_ratio',
        rawValue: originalAfflictionPotencyRatio,
        extraLimitations: [
          'Pre-mitigation Original Dosha Potency preserved independently of cancellation/compensation (YD-L12).',
        ],
      },
      'DS-D03': {
        indicatorKey: 'dosha_mechanism_integrity_ordinal',
        rawValue: doshaInteg.label,
        ordinalRank: doshaInteg.rank,
        totalLevels: doshaInteg.total,
        categoryLabel: doshaInteg.label,
      },
      'DS-D04': {
        indicatorKey: 'dosha_structural_exposure_house_count',
        rawValue: exposedHouses.length,
      },
      'DS-D05': {
        indicatorKey: 'dosha_compounding_constraint_potency',
        rawValue: compoundingCount,
      },
      'DS-D06': {
        indicatorKey: 'dosha_mitigation_or_compensation_channels',
        rawValue: mitigationChannelCount + compensationChannelCount,
        extraLimitations: [
          'Keeps I05 qualified cancellation, I04 attenuation, and I06 independent compensation strictly separate in metadata (YD-L11).',
        ],
      },
      'DS-D07': {
        indicatorKey: 'dosha_residual_affliction_state',
        rawValue: residualScalar,
        extraLimitations:
          residualScalar === null && residualStatus !== 'indeterminate'
            ? [
                'Unquantified residual condition retained categorically (never coerced to 0 without calibrated proportional mitigation policy).',
              ]
            : [],
      },
    };

    const dimensions = {} as Record<Q06DimensionId, Q06DoshaDimensionEntry>;
    const indicatorRecords: QuantitativeIndicatorRecord[] = [];
    const dimensionRecords: QuantitativeDimensionRecord[] = [];

    for (const dimId of Q06_DIMENSION_IDS) {
      const specInput = rawSpecs[dimId];
      const measured = measureConfigurationIndicator({
        indexId: Q06_DSI_IMD_ID,
        dimensionId: dimId,
        indicatorKey: specInput.indicatorKey,
        config,
        k01Repo,
        k03Authority,
        k05Interaction,
        rawValue: specInput.rawValue,
        ordinalRank: specInput.ordinalRank,
        totalLevels: specInput.totalLevels,
        categoryLabel: specInput.categoryLabel,
        strictNonProvisional,
        extraLimitations: specInput.extraLimitations,
      });

      const isBlockedOrMissing =
        measured.indicatorRecord.measurementState === 'missing' ||
        measured.indicatorRecord.measurementState === 'indeterminate' ||
        measured.indicatorRecord.measurementState === 'excluded' ||
        measured.indicatorRecord.measurementState === 'not_applicable';

      const candidateScalar =
        dimId === 'DS-D01'
          ? dsD01Raw
          : dimId === 'DS-D02'
          ? originalAfflictionPotencyRatio
          : dimId === 'DS-D03'
          ? null
          : dimId === 'DS-D04'
          ? exposedHouses.length
          : dimId === 'DS-D05'
          ? compoundingCount
          : dimId === 'DS-D06'
          ? mitigationChannelCount + compensationChannelCount
          : residualScalar;

      const scalarValue = isBlockedOrMissing ? null : candidateScalar;

      dimensions[dimId] = {
        dimensionId: dimId,
        dimensionKey: Q06_DIMENSION_ID_TO_KEY[dimId],
        q01DimensionId: Q06_DIMENSION_TO_Q01_DIM_ID[dimId],
        property: Q06_DIMENSION_TO_Q01_PROPERTY[dimId],
        measurementState: measured.indicatorRecord.measurementState,
        scalarValue,
        categoryLabel:
          measured.indicatorRecord.ordinalDetails?.categoryLabel ??
          specInput.categoryLabel ??
          null,
        trustCeiling: measured.indicatorRecord.trustCeiling,
        q01IndicatorRecord: measured.indicatorRecord,
        q01DimensionRecord: measured.dimensionRecord,
        gatingAudit: measured.gatingAudit,
        limitations: measured.indicatorRecord.limitations,
      };

      indicatorRecords.push(measured.indicatorRecord);
      dimensionRecords.push(measured.dimensionRecord);
    }

    const completeness = evaluateQ01Completeness({
      indexId: Q06_DSI_IMD_ID,
      entityId: config.configurationId,
      items: Q06_DIMENSION_IDS.map((dimId) => ({
        id: Q06_DIMENSION_TO_Q01_DIM_ID[dimId],
        measurementState: dimensions[dimId].measurementState,
        mandatory: false,
        optionalRedistributable: false,
      })),
      redistributionPolicy: 'none',
      strictNonProvisional,
    });

    const dependability = evaluateQ01Dependability({
      indexId: Q06_DSI_IMD_ID,
      entityId: config.configurationId,
      k01Repo,
      evidenceIds: config.sourceEvidenceIds,
      completeness,
      channels: Q06_DIMENSION_IDS.map((dimId) => ({
        id: dimId,
        role: 'non_aggregatable' as Q01DimensionType,
        dependabilityScore:
          dimensions[dimId].trustCeiling === 'usable'
            ? 1.0
            : dimensions[dimId].trustCeiling === 'provisional'
            ? 0.6
            : 0,
        trustCeiling: dimensions[dimId].trustCeiling,
        usable:
          dimensions[dimId].measurementState === 'measured' ||
          (!strictNonProvisional && dimensions[dimId].measurementState === 'provisional'),
      })),
    });

    profiles[config.configurationId] = {
      configurationId: config.configurationId,
      canonicalKey: config.canonicalKey,
      name: config.name,
      configurationKind: config.configurationKind,
      configurationFamily: config.configurationFamily,
      chartFrame: config.chartFrame,
      indexId: Q06_DSI_IMD_ID,
      canonicalCompositeDsi: null,
      compositeAuthorized: false,
      nonCompositeReason:
        'Canonical composite DSI strictly null (YD-L19, §30): DS-D01..DS-D07 and Original vs Residual remain distinct.',
      qualificationState:
        strictNonProvisional && config.dependability.provisionalEvidenceIds.length > 0
          ? 'indeterminate'
          : config.qualificationState,
      threeValuedResult:
        strictNonProvisional && config.dependability.provisionalEvidenceIds.length > 0
          ? 'indeterminate'
          : config.threeValuedResult,
      dimensions,
      indicatorRecords,
      dimensionRecords,
      completeness,
      dependability,
      originalCondition: {
        qualificationState: config.qualificationState,
        definingMechanism: config.ruleId,
        definingConditionCoverageRatio: config.conditionCoverageRatio,
        originalAfflictionPotencyRatio,
        originalIntegrityStatus: config.integrityProfile.status,
        structuralExposureHouseCount: exposedHouses.length,
        exposedHouses,
        originalConditionSummary: config.originalConditionSummary,
        preservedPreMitigationBaseline: true,
      },
      reinforcementAndCompounding: {
        compoundingConstraintCount: compoundingCount,
        reinforcementRefs: compoundingMods.map((m) => m.modificationId),
        compoundingReasons,
      },
      mitigationCancellationTransformation: {
        qualifiedCancellationApplied: cancellationMods.length > 0,
        qualifiedCancellationMechanismRefs: cancellationMods.map((m) => m.modificationId),
        partialMitigationPolicyId: registeredProportionalPolicy?.policyId ?? null,
        partialMitigationM:
          proportionalFormulaApplied && explicitOverride ? explicitOverride.m : null,
        transformationApplied: transformationMods.length > 0,
        transformationRefs: transformationMods.map((m) => m.modificationId),
        mitigationChannelCount,
        targetSpecificModifications: [
          ...cancellationMods,
          ...attenuationMods,
          ...transformationMods,
        ],
        idempotentOrderKeysApplied: orderKeysApplied,
        cancellationNeverAutoZeroesOriginalBaseline: true,
      },
      residualCondition: {
        residualStatus,
        residualAfflictionScalar: residualScalar,
        proportionalFormulaApplied,
        unquantifiedResidualNotEquatedToZero: true,
        residualSummary: config.residualConditionSummary,
      },
      independentCompensation: {
        hasIndependentCompensation: compensationChannelCount > 0,
        compensationChannelCount,
        compensationRecords: [...config.independentCompensationRecords],
        distinctFromI05Cancellation: true,
        compensatingEntities,
      },
      sourceEvidenceIds: [...config.sourceEvidenceIds],
      empiricalStatus: 'not_validated',
    };
  }

  return profiles;
}

// ============================================================================
// 3. Analytical Fingerprints (§20 Yoga = 14, §26 Dosha = 13)
// ============================================================================

export function evaluateQ05YogaFingerprints(params: {
  foundation: Q05Q06SharedFoundationResult;
  yogaProfiles: Record<string, Q05YogaDimensionProfile>;
}): Record<string, Q05YogaFingerprintEvaluation> {
  const { foundation, yogaProfiles } = params;
  const result: Record<string, Q05YogaFingerprintEvaluation> = {};

  for (const [configId, profile] of Object.entries(yogaProfiles)) {
    const base = foundation.configurations.find((c) => c.configurationId === configId);
    if (!base) continue;
    const trust = profile.dependability.overallDependabilityCeiling;
    const ev = profile.sourceEvidenceIds;

    const ysD02 = profile.dimensions['YS-D02'].scalarValue;
    const ysD04 = profile.dimensions['YS-D04'].scalarValue;
    const ysD06 = profile.dimensions['YS-D06'].scalarValue;
    const isIndet = profile.qualificationState === 'indeterminate';
    const isInactive = isInactiveConfigurationState(profile.qualificationState) || profile.threeValuedResult === false;

    const constrainedCount =
      base.integrityProfile.internalConstraints.length +
      base.integrityProfile.externalConstraints.length +
      base.participants.filter((p) => p.isConstrained).length;
    const substantialCapacity: ThreeValuedLogicValue =
      isInactive ? false : ysD02 === null ? 'indeterminate' : ysD02 >= 1.0;

    const specs: Array<{
      id: Q05YogaFingerprintId;
      title: string;
      stmt: string;
      req: string[];
      state: ThreeValuedLogicValue;
    }> = [
      {
        id: 'fully_qualified_configuration',
        title: 'Fully Qualified Configuration',
        stmt: 'Mandatory defining conditions verified locally with qualified purity.',
        req: ['qualificationState=qualified', 'mandatoryConditionsSatisfied=true'],
        state: isInactive
          ? false
          : isIndet
          ? 'indeterminate'
          : profile.qualificationState === 'qualified' && base.mandatoryConditionsSatisfied === true,
      },
      {
        id: 'conditionally_qualified_configuration',
        title: 'Conditionally Qualified Configuration',
        stmt: 'Configuration qualification depends on variant school rule or conditional prerequisites rather than unconditional full qualification.',
        req: ['qualificationState in {conditionally_qualified, method_dependent}'],
        state: isInactive
          ? false
          : isIndet
          ? 'indeterminate'
          : profile.qualificationState === 'conditionally_qualified' ||
            profile.qualificationState === 'method_dependent',
      },
      {
        id: 'high_defining_purity',
        title: 'High Defining Purity',
        stmt: 'Established defining conditions cover full classical rule definition without failed mandatory prerequisites.',
        req: ['conditionCoverageRatio >= 1', 'mandatoryConditionsSatisfied=true'],
        state: isInactive
          ? false
          : profile.conditionCoverageRatio === null
          ? 'indeterminate'
          : profile.conditionCoverageRatio >= 1 && base.mandatoryConditionsSatisfied === true,
      },
      {
        id: 'substantial_participant_capacity',
        title: 'Substantial Participant Capacity',
        stmt: 'Mandatory/qualified participants meet canonical BPHS minimum Shadbala ratio (>= 1.0).',
        req: ['YS-D02 >= 1.0 BPHS minimum ratio'],
        state: substantialCapacity,
      },
      {
        id: 'potent_but_constrained_configuration',
        title: 'Potent but Constrained Configuration',
        stmt: 'Substantial participant capacity coexists with internal or external operational/dignity constraints.',
        req: ['YS-D02 >= 1.0', 'constraints > 0'],
        state: isInactive
          ? false
          : ysD02 === null
          ? 'indeterminate'
          : ysD02 >= 1.0 && constrainedCount > 0,
      },
      {
        id: 'intact_but_limited_configuration',
        title: 'Intact but Limited Configuration',
        stmt: 'Structural integrity intact while participant Shadbala capacity stays below BPHS minimum (< 1.0) or narrowly scoped.',
        req: ['integrity=intact', 'YS-D02 < 1.0 OR narrow authority'],
        state: isInactive
          ? false
          : base.integrityProfile.status === 'indeterminate'
          ? 'indeterminate'
          : base.integrityProfile.status === 'intact' && ysD02 !== null && ysD02 < 1.0,
      },
      {
        id: 'independently_reinforced_configuration',
        title: 'Independently Reinforced Configuration',
        stmt: 'Supported by independent reinforcement channels or divisional continuity.',
        req: ['YS-D06 > 0 OR YS-D04 > 0'],
        state: isInactive
          ? false
          : ysD06 === null && ysD04 === null
          ? 'indeterminate'
          : (ysD06 ?? 0) > 0 || (ysD04 ?? 0) > 0,
      },
      {
        id: 'shared_dependency_configuration',
        title: 'Shared Dependency Configuration',
        stmt: 'Shares upstream dispositor dependencies, SCC cycle basin, or named cluster mechanism.',
        req: ['sharedDependencies > 0 OR inCycleBasin OR coMembers > 0'],
        state: isInactive
          ? false
          : base.sharedDependencies.length > 0 ||
            base.inCycleBasin ||
            base.clusterMembership.coMemberConfigurationIds.length > 0,
      },
      {
        id: 'foundationally_significant_configuration',
        title: 'Foundationally Significant Configuration',
        stmt: 'Relates directly to Ascendant, Lagnesh, H1, or Kendra/Trikona foundational network (Q03).',
        req: ['foundationalRelevance.hasQualifiedFoundationalRelevance=true'],
        state: isInactive ? false : base.foundationalRelevance.hasQualifiedFoundationalRelevance,
      },
      {
        id: 'structurally_significant_but_constrained_configuration',
        title: 'Structurally Significant but Constrained',
        stmt: 'Carries structural/foundational reach while simultaneously subject to active constraints.',
        req: ['relevantHouses > 0', 'constraints > 0'],
        state: isInactive
          ? false
          : base.structuralSignificance.relevantHouses.length > 0 && constrainedCount > 0,
      },
      {
        id: 'divisional_contrast',
        title: 'Divisional Contrast',
        stmt: 'Cross-divisional contrast detected (e.g. D1 debilitation/affliction vs D9 support) without equating D9 to D1.',
        req: ['integrityProfile.crossDivisionalContrastDetected=true'],
        state: isInactive ? false : base.integrityProfile.crossDivisionalContrastDetected,
      },
      {
        id: 'modified_configuration',
        title: 'Modified Configuration',
        stmt: 'Target-specific K05 PML or K07 transition applies to configuration participants or mechanism.',
        req: ['applicableModifications.length > 0'],
        state: isInactive ? false : base.applicableModifications.length > 0,
      },
      {
        id: 'residual_limitation',
        title: 'Residual Limitation',
        stmt: 'Residual operational constraints remain inspectable after modifications.',
        req: ['residualStatus in {constrained_preserved, modified_retained}'],
        state: isInactive
          ? false
          : isIndet
          ? 'indeterminate'
          : profile.residualSummary.residualStatus === 'constrained_preserved' ||
            profile.residualSummary.residualStatus === 'modified_retained',
      },
      {
        id: 'indeterminate_configuration_condition',
        title: 'Indeterminate Configuration Condition',
        stmt: 'Missing upstream evidence or unverified provider detection prevents definitive evaluation.',
        req: ['qualificationState=indeterminate OR coverageCategory=provider_detected_locally_unverified'],
        state:
          profile.qualificationState === 'not_qualified'
            ? false
            : profile.qualificationState === 'not_evaluated' ||
              profile.qualificationState === 'unsupported_by_current_registry'
            ? 'indeterminate'
            : profile.qualificationState === 'indeterminate' ||
              base.coverageCategory === 'provider_detected_locally_unverified' ||
              base.integrityProfile.status === 'indeterminate',
      },
    ];

    const entries: Q05YogaFingerprintEntry[] = specs.map((s) => ({
      fingerprintId: s.id,
      title: s.title,
      propositionStatement: s.stmt,
      qualificationState: s.state,
      requiredConditions: s.req,
      evidenceIds: [...ev],
      dependabilityCeiling: trust,
      unvalidatedNumericThresholdUsed: false,
    }));

    result[configId] = {
      configurationId: configId,
      name: profile.name,
      entries,
      activeFingerprintIds: entries
        .filter((e) => e.qualificationState === true)
        .map((e) => e.fingerprintId),
      indeterminateFingerprintIds: entries
        .filter((e) => e.qualificationState === 'indeterminate')
        .map((e) => e.fingerprintId),
      empiricalStatus: 'not_validated',
    };
  }

  return result;
}

export function evaluateQ06DoshaFingerprints(params: {
  foundation: Q05Q06SharedFoundationResult;
  doshaProfiles: Record<string, Q06DoshaDimensionProfile>;
}): Record<string, Q06DoshaFingerprintEvaluation> {
  const { foundation, doshaProfiles } = params;
  const result: Record<string, Q06DoshaFingerprintEvaluation> = {};

  for (const [configId, profile] of Object.entries(doshaProfiles)) {
    const base = foundation.configurations.find((c) => c.configurationId === configId);
    if (!base) continue;
    const trust = profile.dependability.overallDependabilityCeiling;
    const ev = profile.sourceEvidenceIds;

    const origPotency = profile.originalCondition.originalAfflictionPotencyRatio;
    const isIndet = profile.qualificationState === 'indeterminate';
    const isInactive = isInactiveConfigurationState(profile.qualificationState) || profile.threeValuedResult === false;

    // Strictly separate I05 cancellation vs I06 independent compensation (YD-L11)
    const isI05Cancelled = !isInactive && profile.mitigationCancellationTransformation.qualifiedCancellationApplied;
    const isI06Compensated = !isInactive && profile.independentCompensation.hasIndependentCompensation;
    const isTransformed = !isInactive && profile.mitigationCancellationTransformation.transformationApplied;
    const isPartialMit =
      !isInactive &&
      (profile.residualCondition.residualStatus === 'partially_mitigated_categorical' ||
        profile.residualCondition.residualStatus === 'partially_mitigated_proportional_experimental');

    const specs: Array<{
      id: Q06DoshaFingerprintId;
      title: string;
      stmt: string;
      req: string[];
      state: ThreeValuedLogicValue;
    }> = [
      {
        id: 'qualified_afflicting_mechanism',
        title: 'Qualified Afflicting Mechanism',
        stmt: 'Mandatory Dosha defining affliction mechanism verified in chart frame.',
        req: ['qualificationState=qualified', 'mandatoryConditionsSatisfied=true'],
        state: isInactive
          ? false
          : isIndet
          ? 'indeterminate'
          : profile.qualificationState === 'qualified' && base.mandatoryConditionsSatisfied === true,
      },
      {
        id: 'conditionally_qualified_dosha',
        title: 'Conditionally Qualified Dosha',
        stmt: 'Dosha qualification is method/school-dependent or conditional (e.g. Mars in H2 variant).',
        req: ['qualificationState in {conditionally_qualified, method_dependent}'],
        state: isInactive
          ? false
          : isIndet
          ? 'indeterminate'
          : profile.qualificationState === 'conditionally_qualified' ||
            profile.qualificationState === 'method_dependent',
      },
      {
        id: 'substantial_original_affliction',
        title: 'Substantial Original Affliction',
        stmt: 'Original afflicting planet meets canonical BPHS Shadbala minimum (>= 1.0) pre-mitigation.',
        req: ['DS-D02 >= 1.0 BPHS minimum ratio'],
        state: isInactive ? false : origPotency === null ? 'indeterminate' : origPotency >= 1.0,
      },
      {
        id: 'limited_original_potency',
        title: 'Limited Original Potency',
        stmt: 'Original afflicting planet carries sub-requirement Shadbala ratio (< 1.0).',
        req: ['DS-D02 < 1.0 BPHS minimum ratio'],
        state: isInactive ? false : origPotency === null ? 'indeterminate' : origPotency < 1.0,
      },
      {
        id: 'compounded_constraint',
        title: 'Compounded Constraint',
        stmt: 'Additional independent constraints compound the primary Dosha mechanism.',
        req: ['DS-D05 compoundingConstraintCount > 0'],
        state: isInactive ? false : profile.reinforcementAndCompounding.compoundingConstraintCount > 0,
      },
      {
        id: 'shared_structural_exposure',
        title: 'Shared Structural Exposure',
        stmt: 'Dosha touches multiple foundational houses or shared dependency basins.',
        req: ['DS-D04 > 0 OR sharedDependencies > 0 OR inCycleBasin'],
        state: isInactive
          ? false
          : profile.originalCondition.structuralExposureHouseCount > 0 ||
            base.sharedDependencies.length > 0 ||
            base.inCycleBasin,
      },
      {
        id: 'partially_mitigated_condition',
        title: 'Partially Mitigated Condition (I04)',
        stmt: 'Qualified attenuation or classical exception reduces operational severity while retaining residual condition.',
        req: ['I04 partial mitigation present', 'NOT full I05 cancellation'],
        state: isInactive ? false : isPartialMit && !isI05Cancelled,
      },
      {
        id: 'qualified_cancellation',
        title: 'Qualified Cancellation (I05 — Distinct from Compensation)',
        stmt: 'Target-specific rule-qualified I05 cancellation of defining Dosha mechanism (distinct from I06 compensation).',
        req: ['I05 cancellation modification applied'],
        state: isI05Cancelled,
      },
      {
        id: 'transformed_mechanism',
        title: 'Transformed Mechanism (I07)',
        stmt: 'Original Dosha condition transformed into alternate classical expression while retaining baseline record.',
        req: ['I07 transformation modification applied'],
        state: isTransformed,
      },
      {
        id: 'independently_compensated_condition',
        title: 'Independently Compensated Condition (I06 — Distinct from Cancellation)',
        stmt: 'Separate protective/compensating chart factor coexists alongside uncancelled original Dosha (YD-L11).',
        req: ['I06 independentCompensationRecords > 0'],
        state: isI06Compensated,
      },
      {
        id: 'residual_affliction',
        title: 'Residual Affliction Retained',
        stmt: 'Active residual affliction remains inspectable after mitigation evaluation.',
        req: ['residualStatus not in {disqualified, indeterminate}'],
        state: isInactive
          ? false
          : isIndet
          ? 'indeterminate'
          : profile.residualCondition.residualStatus !== 'disqualified' &&
            profile.residualCondition.residualStatus !== 'indeterminate' &&
            !isI05Cancelled,
      },
      {
        id: 'divisional_contrast',
        title: 'Divisional Contrast',
        stmt: 'Cross-divisional condition differs between D1 Dosha baseline and D9/Varga support.',
        req: ['crossDivisionalContrastDetected=true'],
        state: isInactive ? false : base.integrityProfile.crossDivisionalContrastDetected,
      },
      {
        id: 'indeterminate_residual_condition',
        title: 'Indeterminate Residual Condition',
        stmt: 'Missing evidence or unquantified/unverified rule status keeps residual state indeterminate.',
        req: ['qualificationState=indeterminate OR residualStatus=indeterminate OR provider_unverified'],
        state:
          profile.qualificationState === 'not_qualified'
            ? false
            : profile.qualificationState === 'not_evaluated' ||
              profile.qualificationState === 'unsupported_by_current_registry'
            ? 'indeterminate'
            : profile.qualificationState === 'indeterminate' ||
              profile.residualCondition.residualStatus === 'indeterminate' ||
              base.coverageCategory === 'provider_detected_locally_unverified',
      },
    ];

    const entries: Q06DoshaFingerprintEntry[] = specs.map((s) => ({
      fingerprintId: s.id,
      title: s.title,
      propositionStatement: s.stmt,
      qualificationState: s.state,
      requiredConditions: s.req,
      evidenceIds: [...ev],
      dependabilityCeiling: trust,
      unvalidatedNumericThresholdUsed: false,
    }));

    result[configId] = {
      configurationId: configId,
      name: profile.name,
      entries,
      activeFingerprintIds: entries
        .filter((e) => e.qualificationState === true)
        .map((e) => e.fingerprintId),
      indeterminateFingerprintIds: entries
        .filter((e) => e.qualificationState === 'indeterminate')
        .map((e) => e.fingerprintId),
      cancellationVsCompensationSeparated: true,
      empiricalStatus: 'not_validated',
    };
  }

  return result;
}

// ============================================================================
// 4. Yoga–Dosha Coexistence & Conflict Engine (§27, YD-L13, YD-A17)
// ============================================================================

export function evaluateQ05Q06CoexistenceAndConflicts(params: {
  foundation: Q05Q06SharedFoundationResult;
  yogaProfiles: Record<string, Q05YogaDimensionProfile>;
  doshaProfiles: Record<string, Q06DoshaDimensionProfile>;
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle;
}): Q05Q06CoexistenceSummary {
  const { foundation, yogaProfiles, doshaProfiles, k01ToK07Bundle } = params;
  const cirs = k01ToK07Bundle.k07Conflict?.cirRecords ?? [];
  const interactions: Q05Q06CoexistenceInteractionRecord[] = [];
  const channelBalances: Q01ChannelBalanceRecord[] = [];
  const allConsumedCirIds = new Set<string>();

  const yogaIds = Object.keys(yogaProfiles)
    .filter((id) => !isInactiveConfigurationState(yogaProfiles[id].qualificationState))
    .sort((a, b) => a.localeCompare(b));
  const doshaIds = Object.keys(doshaProfiles)
    .filter((id) => !isInactiveConfigurationState(doshaProfiles[id].qualificationState))
    .sort((a, b) => a.localeCompare(b));

  for (const yId of yogaIds) {
    const yogaProf = yogaProfiles[yId];
    const yBase = foundation.configurations.find((c) => c.configurationId === yId);
    if (!yBase) continue;
    const yEntities = new Set(yBase.participants.map((p) => p.entityId));
    const ySubjNames = new Set(
      yBase.participants.map((p) => p.name)
    );

    for (const dId of doshaIds) {
      const doshaProf = doshaProfiles[dId];
      const dBase = foundation.configurations.find((c) => c.configurationId === dId);
      if (!dBase) continue;
      const dEntities = new Set(dBase.participants.map((p) => p.entityId));

      const sharedEntities = Array.from(yEntities)
        .filter((e) => dEntities.has(e))
        .sort((a, b) => a.localeCompare(b));

      const sharedMechanisms =
        yBase.clusterMembership.sharedMechanismId === dBase.clusterMembership.sharedMechanismId
          ? [yBase.clusterMembership.sharedMechanismId]
          : [];

      const relatedCirs = cirs.filter((cir) => {
        const hitsSharedSubject = cir.subjects.some((s) => ySubjNames.has(s));
        const hasCfgFamily = cir.conflictFamilies.some(
          (f: K07ConflictFamilyId) => f === 'CF06' || f === 'CF07' || f === 'CF08' || f === 'CF11'
        );
        return (
          hasCfgFamily &&
          (hitsSharedSubject ||
            yBase.conflictReferences.includes(cir.conflictId) ||
            dBase.conflictReferences.includes(cir.conflictId))
        );
      });

      const cirIds = dedupeSorted([
        ...relatedCirs.map((c) => c.conflictId),
        ...yBase.conflictReferences.filter((id) => dBase.conflictReferences.includes(id)),
      ]);
      for (const id of cirIds) allConsumedCirIds.add(id);

      const mechanisms: Q05Q06CoexistenceMechanism[] = [];
      if (sharedEntities.length > 0) {
        mechanisms.push('shared_participant_roles');
      }
      if (sharedMechanisms.length > 0) {
        mechanisms.push('shared_defining_mechanisms');
      }
      if (
        relatedCirs.some((c) => c.relationshipClass === 'CR06' || c.primaryConflictFamily === 'CF07')
      ) {
        mechanisms.push('competing_influences');
      }
      if (relatedCirs.some((c) => c.relationshipClass === 'CR04')) {
        mechanisms.push('conditional_opposition');
      }
      if (
        doshaProf.mitigationCancellationTransformation.qualifiedCancellationApplied ||
        yBase.applicableModifications.some((m) => m.operation === 'cancellation' || m.operation === 'attenuation')
      ) {
        mechanisms.push('qualified_modification');
      }
      if (doshaProf.independentCompensation.hasIndependentCompensation) {
        mechanisms.push('independent_compensation');
      }
      if (
        relatedCirs.some(
          (c) =>
            c.reconciliationStatus === 'unresolved' ||
            c.reconciliationStatus === 'pending_phase7_reconciliation'
        )
      ) {
        mechanisms.push('unresolved_conflict');
      }
      if (mechanisms.length === 0) {
        mechanisms.push('independent_coexistence');
      }

      // Q01 Competing Channels (S / C / Net / Intensity / Overlap) ONLY when compatible ratio units match!
      const sPot = yogaProf.dimensions['YS-D02'];
      const cPot = doshaProf.dimensions['DS-D02'];
      const compatibleUnits =
        yBase.chartFrame === dBase.chartFrame &&
        typeof sPot.scalarValue === 'number' &&
        Number.isFinite(sPot.scalarValue) &&
        typeof cPot.scalarValue === 'number' &&
        Number.isFinite(cPot.scalarValue) &&
        sPot.q01IndicatorRecord.scale.unit === cPot.q01IndicatorRecord.scale.unit;

      let channelBalance: Q01ChannelBalanceRecord | null = null;
      let blockedReason: string | null = null;
      let channelBalanceStatus: Q05Q06CoexistenceInteractionRecord['channelBalanceStatus'] =
        'categorical_only_incompatible_or_unquantified';

      if (compatibleUnits) {
        const unit = sPot.q01IndicatorRecord.scale.unit;
        channelBalance = evaluateQ01CompetingChannels({
          indexId: `${Q05_YSI_IMD_ID}__${Q06_DSI_IMD_ID}`,
          entityId: `${yId}__vs__${dId}`,
          property: 'potency',
          unit,
          supportiveChannels: [
            { key: `${yId}:YS-D02`, value: sPot.scalarValue as number, unit },
          ],
          constrainingChannels: [
            { key: `${dId}:DS-D02`, value: cPot.scalarValue as number, unit },
          ],
        });
        channelBalances.push(channelBalance);
        channelBalanceStatus = 'quantified_compatible';
      } else {
        blockedReason =
          yBase.chartFrame !== dBase.chartFrame
            ? `Cross-frame coexistence (${yBase.chartFrame} vs ${dBase.chartFrame}) preserved categorically without scalar subtraction.`
            : 'Supportive YS-D02 and constraining DS-D02 lack compatible finite cardinal inputs; preserved categorically without Chart = Yoga - Dosha.';
      }

      const modIds = dedupeSorted([
        ...yBase.applicableModifications.map((m) => m.modificationId),
        ...dBase.applicableModifications.map((m) => m.modificationId),
      ]);

      interactions.push({
        interactionId: `coex_${fastIdHex(`${yId}::${dId}`).slice(0, 14)}`,
        yogaConfigurationId: yId,
        yogaName: yogaProf.name,
        doshaConfigurationId: dId,
        doshaName: doshaProf.name,
        mechanisms,
        sharedEntityIds: sharedEntities,
        sharedMechanismRefs: sharedMechanisms,
        k07ConflictIds: cirIds,
        k05ModificationIds: modIds,
        channelBalanceStatus,
        channelBalance,
        blockedReason,
        summary: `${yogaProf.name} & ${doshaProf.name}: [${mechanisms.join(', ')}]. Preserves both channels separately (Chart != Yoga - Dosha).`,
        yogaMinusDoshaForbidden: true,
        empiricalStatus: 'not_validated',
      });
    }
  }

  return {
    totalYogaCount: yogaIds.length,
    totalDoshaCount: doshaIds.length,
    interactionRecords: interactions,
    channelBalances,
    quantifiedPairCount: channelBalances.length,
    unquantifiedPairCount: interactions.length - channelBalances.length,
    k07ConflictRefsConsumed: Array.from(allConsumedCirIds).sort((a, b) => a.localeCompare(b)),
    chartQualityYogaMinusDoshaForbidden: true,
    empiricalStatus: 'not_validated',
  };
}

// ============================================================================
// 5. Compatible Rankings & Partial Comparisons (§31, QM01–QM06, YD-L18, YD-A20)
// ============================================================================

export function evaluateQ05Q06ComparativeRankings(params: {
  foundation: Q05Q06SharedFoundationResult;
  yogaProfiles: Record<string, Q05YogaDimensionProfile>;
  doshaProfiles: Record<string, Q06DoshaDimensionProfile>;
  experimentalEvaluations?: readonly Q05Q06ExperimentalPolicyResult[];
}): Q05Q06ComparativeRankingBundle {
  const { foundation, yogaProfiles, doshaProfiles, experimentalEvaluations = [] } = params;
  const yogaRankings: Q05Q06ComparativeRankingProfile[] = [];
  const doshaRankings: Q05Q06ComparativeRankingProfile[] = [];
  const paretoTradeoffRankings: Q05Q06ComparativeRankingProfile[] = [];
  const rejectedComparisons: Q05Q06IncompatibleComparisonRejection[] = [];

  const yConfigs = Object.values(yogaProfiles);
  const dConfigs = Object.values(doshaProfiles);

  const buildYogaRanking = (
    basis: Q05Q06CompatibleRankingBasis,
    modeId: Q01RankingModeId,
    definition: string,
    extractValue: (p: Q05YogaDimensionProfile) => number | null
  ) => {
    const vedicYogas = yConfigs.filter(
      (p) => p.chartFrame === 'vedic_lahiri' && !isInactiveConfigurationState(p.qualificationState)
    );
    const foreignYogas = yConfigs
      .filter((p) => p.chartFrame !== 'vedic_lahiri' || isInactiveConfigurationState(p.qualificationState))
      .map((p) => p.configurationId);

    const candidates: Q01RankingCandidateEntity[] = vedicYogas.map((p) => {
      const val = extractValue(p);
      const isProv = p.dependability.overallDependabilityCeiling === 'provisional';
      return {
        entityId: p.configurationId,
        subjectName: p.name,
        entityCategory: 'configuration',
        scalarValue: val,
        sensitivityMinObserved: val !== null ? round6(val * 0.95) : null,
        sensitivityMaxObserved: val !== null ? round6(val * 1.05) : null,
        measurementState:
          val === null ? 'missing' : isProv ? 'provisional' : 'measured',
        trustCeiling: p.dependability.overallDependabilityCeiling,
        isProvisional: isProv,
        isNonAggregatable: isInactiveConfigurationState(p.qualificationState),
      };
    });

    const missingIds = vedicYogas
      .filter((p) => extractValue(p) === null)
      .map((p) => p.configurationId);

    const q01RankingResult = evaluateQ01Ranking({
      indexId: Q05_YSI_IMD_ID,
      mode: modeId,
      entities: candidates,
      primaryCategory: 'configuration',
    });

    yogaRankings.push({
      rankingProfileId: `yrk_${basis}_${modeId}`,
      polarScope: 'yoga',
      basis,
      actualMeasuredDefinition: definition,
      modeId,
      q01RankingResult,
      missingOrIndeterminateConfigIds: missingIds,
      excludedCrossFamilyConfigIds: foreignYogas,
      tiesRetained: true,
      universalCompositeRankingBlocked: true,
      empiricalStatus: 'not_validated',
    });
  };

  if (yConfigs.length > 0) {
    buildYogaRanking(
      'condition_coverage',
      'QM01',
      'YS-D01 defining condition coverage ratio (established / total) within vedic_lahiri Yogas',
      (p) => p.dimensions['YS-D01'].scalarValue
    );
    buildYogaRanking(
      'participant_capacity',
      'QM02',
      'YS-D02 qualified participant Shadbala requirement ratio with ±5% uncertainty interval',
      (p) => p.dimensions['YS-D02'].scalarValue
    );
    buildYogaRanking(
      'participant_capacity',
      'QM06',
      'YS-D02 participant capacity baseline strictly excluding provisional configurations',
      (p) => p.dimensions['YS-D02'].scalarValue
    );
    buildYogaRanking(
      'structural_significance',
      'QM03',
      'YS-D05 distinct structural houses touched (tier-grouped non-additive structural reach)',
      (p) => p.dimensions['YS-D05'].scalarValue
    );

    // QM05 Pareto Multi-Objective Tradeoff (Coverage vs Participant Capacity)
    const vedicYogas = yConfigs.filter(
      (p) => p.chartFrame === 'vedic_lahiri' && !isInactiveConfigurationState(p.qualificationState)
    );
    const paretoRes = evaluateQ01Ranking({
      indexId: Q05_YSI_IMD_ID,
      mode: 'QM05',
      primaryCategory: 'configuration',
      paretoDimensions: [
        { dimensionId: 'coverage', label: 'YS-D01 Defining Coverage', direction: 'higher_better' },
        { dimensionId: 'capacity', label: 'YS-D02 Participant Capacity', direction: 'higher_better' },
      ],
      entities: vedicYogas.map((p) => ({
        entityId: p.configurationId,
        subjectName: p.name,
        entityCategory: 'configuration',
        scalarValue: null,
        vectorDimensions: {
          coverage: p.dimensions['YS-D01'].scalarValue,
          capacity: p.dimensions['YS-D02'].scalarValue,
        },
        trustCeiling: p.dependability.overallDependabilityCeiling,
        isNonAggregatable: isInactiveConfigurationState(p.qualificationState),
      })),
    });
    paretoTradeoffRankings.push({
      rankingProfileId: 'yrk_pareto_QM05',
      polarScope: 'yoga',
      basis: 'participant_capacity',
      actualMeasuredDefinition:
        'Pareto trade-off frontier across YS-D01 defining coverage and YS-D02 participant Shadbala capacity',
      modeId: 'QM05',
      q01RankingResult: paretoRes,
      missingOrIndeterminateConfigIds: [],
      excludedCrossFamilyConfigIds: yConfigs
        .filter((p) => p.chartFrame !== 'vedic_lahiri' || isInactiveConfigurationState(p.qualificationState))
        .map((p) => p.configurationId),
      tiesRetained: true,
      universalCompositeRankingBlocked: true,
      empiricalStatus: 'not_validated',
    });
  }

  const buildDoshaRanking = (
    basis: Q05Q06CompatibleRankingBasis,
    modeId: Q01RankingModeId,
    definition: string,
    extractValue: (p: Q06DoshaDimensionProfile) => number | null
  ) => {
    const vedicDoshas = dConfigs.filter(
      (p) => p.chartFrame === 'vedic_lahiri' && !isInactiveConfigurationState(p.qualificationState)
    );
    const foreignDoshas = dConfigs
      .filter((p) => p.chartFrame !== 'vedic_lahiri' || isInactiveConfigurationState(p.qualificationState))
      .map((p) => p.configurationId);

    const candidates: Q01RankingCandidateEntity[] = vedicDoshas.map((p) => {
      const val = extractValue(p);
      const isProv = p.dependability.overallDependabilityCeiling === 'provisional';
      return {
        entityId: p.configurationId,
        subjectName: p.name,
        entityCategory: 'configuration',
        scalarValue: val,
        sensitivityMinObserved: val !== null ? round6(val * 0.95) : null,
        sensitivityMaxObserved: val !== null ? round6(val * 1.05) : null,
        measurementState:
          val === null ? 'missing' : isProv ? 'provisional' : 'measured',
        trustCeiling: p.dependability.overallDependabilityCeiling,
        isProvisional: isProv,
        isNonAggregatable: isInactiveConfigurationState(p.qualificationState),
      };
    });

    const missingIds = vedicDoshas
      .filter((p) => extractValue(p) === null)
      .map((p) => p.configurationId);

    const q01RankingResult = evaluateQ01Ranking({
      indexId: Q06_DSI_IMD_ID,
      mode: modeId,
      entities: candidates,
      primaryCategory: 'configuration',
    });

    doshaRankings.push({
      rankingProfileId: `drk_${basis}_${modeId}`,
      polarScope: 'dosha',
      basis,
      actualMeasuredDefinition: definition,
      modeId,
      q01RankingResult,
      missingOrIndeterminateConfigIds: missingIds,
      excludedCrossFamilyConfigIds: foreignDoshas,
      tiesRetained: true,
      universalCompositeRankingBlocked: true,
      empiricalStatus: 'not_validated',
    });
  };

  if (dConfigs.length > 0) {
    buildDoshaRanking(
      'original_dosha_potency',
      'QM01',
      'DS-D02 original unmitigated Dosha potency ratio (pre-mitigation baseline)',
      (p) => p.originalCondition.originalAfflictionPotencyRatio
    );
    buildDoshaRanking(
      'residual_dosha_potency',
      'QM02',
      'DS-D07 quantified residual Dosha potency (unquantified categorical residuals excluded rather than coerced to 0)',
      (p) => p.residualCondition.residualAfflictionScalar
    );
  }

  // Record explicit cross-family / incompatible rejection audit when both Yogas and Doshas or mixed frames exist (§31, YD-L18)
  if (yConfigs.length > 0 && dConfigs.length > 0) {
    rejectedComparisons.push({
      rejectionId: `rej_mixed_yoga_dosha_${fastIdHex(foundation.chartVersion).slice(0, 10)}`,
      candidateConfigIds: [yConfigs[0].configurationId, dConfigs[0].configurationId],
      attemptedModeOrBasis: 'combined_yoga_vs_dosha_universal_ranking',
      reasonCode: 'mixed_yoga_and_dosha',
      message:
        'YD-L18 enforcement: supportive Yogas and afflicting Doshas measure incompatible properties and cannot be collapsed into one universal rank.',
    });
  }

  const framesSeen = Array.from(new Set(foundation.configurations.map((c) => c.chartFrame)));
  if (framesSeen.length > 1) {
    rejectedComparisons.push({
      rejectionId: `rej_cross_frame_${fastIdHex(framesSeen.join('|')).slice(0, 10)}`,
      candidateConfigIds: foundation.configurations.map((c) => c.configurationId),
      attemptedModeOrBasis: 'cross_frame_sidereal_vs_tropical_ranking',
      reasonCode: 'incompatible_frame_or_family',
      message: `YD-L18 enforcement: isolated frames [${framesSeen.join(', ')}] cannot be compared directly on one scalar ranking axis.`,
    });
  }

  // Optional experimental composite ranking check (only executed experimental policies matching target/policy)
  const executedExpYogas = experimentalEvaluations.filter(
    (e) => e.indexTarget === 'YSI' && e.executed && e.experimentalCompositeValue !== null
  );
  if (executedExpYogas.length >= 2) {
    const q01RankingResult = evaluateQ01Ranking({
      indexId: Q05_YSI_IMD_ID,
      mode: 'QM04',
      matchedScenarioId: executedExpYogas[0].policyId,
      primaryCategory: 'configuration',
      entities: executedExpYogas.map((e) => ({
        entityId: e.configurationId,
        subjectName: e.configurationName,
        entityCategory: 'configuration',
        scalarValue: e.experimentalCompositeValue,
        scenarioId: e.policyId,
        measurementState: 'measured',
      })),
    });
    yogaRankings.push({
      rankingProfileId: 'yrk_experimental_composite_QM04',
      polarScope: 'yoga',
      basis: 'experimental_composite',
      actualMeasuredDefinition: `Matched experimental YSI policy comparison (${executedExpYogas[0].policyId})`,
      modeId: 'QM04',
      q01RankingResult,
      missingOrIndeterminateConfigIds: [],
      excludedCrossFamilyConfigIds: [],
      tiesRetained: true,
      universalCompositeRankingBlocked: true,
      empiricalStatus: 'not_validated',
    });
  }

  return {
    yogaRankings,
    doshaRankings,
    rejectedComparisons,
    paretoTradeoffRankings,
    empiricalStatus: 'not_validated',
  };
}

/**
 * Helper validating whether two explicit configuration subsets can be ranked together under YD-L18.
 */
export function assertCompatibleConfigurationComparison(params: {
  configs: readonly Q05Q06ConfigurationFoundationProfile[];
  basis: Q05Q06CompatibleRankingBasis;
}): { compatible: boolean; rejection: Q05Q06IncompatibleComparisonRejection | null } {
  const { configs, basis } = params;
  const polars = Array.from(new Set(configs.map((c) => c.polarClass)));
  if (polars.includes('yoga') && polars.includes('dosha')) {
    return {
      compatible: false,
      rejection: {
        rejectionId: `rej_${fastIdHex(configs.map((c) => c.configurationId).join('|')).slice(0, 10)}`,
        candidateConfigIds: configs.map((c) => c.configurationId),
        attemptedModeOrBasis: basis,
        reasonCode: 'mixed_yoga_and_dosha',
        message: 'YD-L18 rejects mixed Yoga + Dosha universal scalar ranking.',
      },
    };
  }
  const frames = Array.from(new Set(configs.map((c) => c.chartFrame)));
  if (frames.length > 1) {
    return {
      compatible: false,
      rejection: {
        rejectionId: `rej_${fastIdHex(frames.join('|')).slice(0, 10)}`,
        candidateConfigIds: configs.map((c) => c.configurationId),
        attemptedModeOrBasis: basis,
        reasonCode: 'incompatible_frame_or_family',
        message: `YD-L18 rejects cross-frame comparison across [${frames.join(', ')}].`,
      },
    };
  }
  if (
    (basis === 'original_dosha_potency' || basis === 'residual_dosha_potency') &&
    polars.some((p) => p !== 'dosha')
  ) {
    return {
      compatible: false,
      rejection: {
        rejectionId: `rej_prop_${fastIdHex(basis).slice(0, 10)}`,
        candidateConfigIds: configs.map((c) => c.configurationId),
        attemptedModeOrBasis: basis,
        reasonCode: 'incompatible_measurement_property',
        message: `Ranking basis "${basis}" applies strictly to Dosha configurations.`,
      },
    };
  }
  return { compatible: true, rejection: null };
}

// ============================================================================
// 6. Dependability & Strict vs Comprehensive Dual Views (§32, YD-L17, YD-A21)
// ============================================================================

export function evaluateQ05Q06DualViewsAndDependability(params: {
  foundation: Q05Q06SharedFoundationResult;
  yogaProfiles: Record<string, Q05YogaDimensionProfile>;
  doshaProfiles: Record<string, Q06DoshaDimensionProfile>;
}): Q05Q06DependabilityAndDualViewSummary {
  const { foundation, yogaProfiles, doshaProfiles } = params;
  const recordsByConfigurationId: Record<string, Q05Q06ConfigurationDependabilityRecord> = {};
  const strictViewEligibleIds: string[] = [];
  const strictViewExcludedProvisionalIds: string[] = [];
  const comprehensiveViewIds: string[] = [];

  for (const base of foundation.configurations) {
    const depProfile =
      yogaProfiles[base.configurationId]?.dependability ??
      doshaProfiles[base.configurationId]?.dependability;
    if (!depProfile) continue;

    const affectedByProvisional =
      base.dependability.provisionalEvidenceIds.length > 0 ||
      depProfile.overallDependabilityCeiling === 'provisional';

    const strictQual: Q05Q06QualificationState = affectedByProvisional
      ? 'indeterminate'
      : base.qualificationState;

    recordsByConfigurationId[base.configurationId] = {
      configurationId: base.configurationId,
      name: base.name,
      polarClass: base.polarClass,
      q01DependabilityProfile: depProfile,
      strictViewQualificationState: strictQual,
      comprehensiveViewQualificationState: base.qualificationState,
      affectedByProvisionalEvidence: affectedByProvisional,
      provisionalEvidenceIds: [...base.dependability.provisionalEvidenceIds],
      unaffectedVerifiedEvidenceIds: [...base.dependability.unaffectedVerifiedEvidenceIds],
      dependabilityNeverScalesPotency: true,
    };

    comprehensiveViewIds.push(base.configurationId);
    if (affectedByProvisional) {
      strictViewExcludedProvisionalIds.push(base.configurationId);
    } else {
      strictViewEligibleIds.push(base.configurationId);
    }
  }

  return {
    recordsByConfigurationId,
    strictViewEligibleIds,
    strictViewExcludedProvisionalIds,
    comprehensiveViewIds,
    provisionalEvidenceIsolated:
      strictViewExcludedProvisionalIds.every((id) => recordsByConfigurationId[id].affectedByProvisionalEvidence) &&
      strictViewEligibleIds.every((id) => !recordsByConfigurationId[id].affectedByProvisionalEvidence),
    affectedConfigurationsCount: strictViewExcludedProvisionalIds.length,
    unaffectedConfigurationsCount: strictViewEligibleIds.length,
    empiricalStatus: 'not_validated',
  };
}

// ============================================================================
// 7. Experimental YSI / DSI Model Evaluator (§30, YD-L19, YD-A19)
// ============================================================================

export function evaluateQ05Q06ExperimentalPolicy(params: {
  request: Q05Q06ExperimentalPolicyRequest;
  foundation: Q05Q06SharedFoundationResult;
  yogaProfiles: Record<string, Q05YogaDimensionProfile>;
  doshaProfiles: Record<string, Q06DoshaDimensionProfile>;
}): Q05Q06ExperimentalPolicyResult {
  const { request, foundation, yogaProfiles, doshaProfiles } = params;
  const spec = Q05Q06_EXPERIMENTAL_POLICIES.find((p) => p.policyId === request.policyId);
  const configBase = foundation.configurations.find(
    (c) => c.configurationId === request.configurationId
  );

  const runId = buildQ01DeterministicRecordId('qexp_yd', [
    request.indexTarget,
    request.policyId,
    request.configurationId,
    request.weightingPolicyId ?? 'none',
    String(request.partialMitigationM ?? 'none'),
  ]);

  if (!spec || spec.indexTarget !== request.indexTarget) {
    return {
      experimentRunId: runId,
      indexTarget: request.indexTarget,
      policyId: request.policyId,
      configurationId: request.configurationId,
      configurationName: configBase?.name ?? request.configurationId,
      aggregationMethodId: spec?.aggregationMethodId ?? 'A08',
      executed: false,
      blockedReason: `Experimental policy "${request.policyId}" not registered for indexTarget="${request.indexTarget}".`,
      experimentalCompositeValue: null,
      canonicalCompositeYsi: null,
      canonicalCompositeDsi: null,
      compositeAuthorized: false,
      authorizedForProduction: false,
      underlyingVectorsPreserved: true,
      dimensionScalarsUsed: {},
      contributionTrace: null,
      sensitivityScenarios: [],
      completeness: null,
      dependability: null,
      empiricalStatus: 'not_validated',
    };
  }

  const yogaProf = request.indexTarget === 'YSI' ? yogaProfiles[request.configurationId] : undefined;
  const doshaProf = request.indexTarget === 'DSI' ? doshaProfiles[request.configurationId] : undefined;
  const activeProf = yogaProf ?? doshaProf;

  if (!activeProf) {
    return {
      experimentRunId: runId,
      indexTarget: request.indexTarget,
      policyId: request.policyId,
      configurationId: request.configurationId,
      configurationName: configBase?.name ?? request.configurationId,
      aggregationMethodId: spec.aggregationMethodId,
      executed: false,
      blockedReason: `Configuration "${request.configurationId}" has no ${request.indexTarget} profile.`,
      experimentalCompositeValue: null,
      canonicalCompositeYsi: null,
      canonicalCompositeDsi: null,
      compositeAuthorized: false,
      authorizedForProduction: false,
      underlyingVectorsPreserved: true,
      dimensionScalarsUsed: {},
      contributionTrace: null,
      sensitivityScenarios: [],
      completeness: null,
      dependability: null,
      empiricalStatus: 'not_validated',
    };
  }

  // Canonical multidimensional A08 vector mode
  if (spec.aggregationMethodId === 'A08') {
    const dimScalars = Object.fromEntries(
      Object.entries(activeProf.dimensions).map(([k, v]) => [k, v.scalarValue])
    );
    return {
      experimentRunId: runId,
      indexTarget: request.indexTarget,
      policyId: request.policyId,
      configurationId: request.configurationId,
      configurationName: activeProf.name,
      aggregationMethodId: 'A08',
      executed: true,
      blockedReason: null,
      experimentalCompositeValue: null,
      canonicalCompositeYsi: null,
      canonicalCompositeDsi: null,
      compositeAuthorized: false,
      authorizedForProduction: false,
      underlyingVectorsPreserved: true,
      dimensionScalarsUsed: dimScalars,
      contributionTrace: null,
      sensitivityScenarios: [],
      completeness: activeProf.completeness,
      dependability: activeProf.dependability,
      empiricalStatus: 'not_validated',
    };
  }

  // Strictly block provisional inputs if request enforces strictNonProvisional
  if (
    request.strictNonProvisional &&
    activeProf.dependability.overallDependabilityCeiling === 'provisional'
  ) {
    return {
      experimentRunId: runId,
      indexTarget: request.indexTarget,
      policyId: request.policyId,
      configurationId: request.configurationId,
      configurationName: activeProf.name,
      aggregationMethodId: spec.aggregationMethodId,
      executed: false,
      blockedReason:
        'strictNonProvisional=true blocked experimental aggregation over provisional configuration evidence.',
      experimentalCompositeValue: null,
      canonicalCompositeYsi: null,
      canonicalCompositeDsi: null,
      compositeAuthorized: false,
      authorizedForProduction: false,
      underlyingVectorsPreserved: true,
      dimensionScalarsUsed: {},
      contributionTrace: null,
      sensitivityScenarios: [],
      completeness: activeProf.completeness,
      dependability: activeProf.dependability,
      empiricalStatus: 'not_validated',
    };
  }

  // Hard qualification & eligibility gates for experimental scalar policies (YD-L01 / YD-L07)
  if (request.indexTarget === 'YSI' && yogaProf) {
    const covVal = yogaProf.dimensions['YS-D01'].scalarValue ?? 0;
    const isEligibleQual =
      yogaProf.qualificationState === 'qualified' ||
      yogaProf.qualificationState === 'conditionally_qualified';
    if (!isEligibleQual || covVal < 1) {
      return {
        experimentRunId: runId,
        indexTarget: 'YSI',
        policyId: request.policyId,
        configurationId: request.configurationId,
        configurationName: yogaProf.name,
        aggregationMethodId: spec.aggregationMethodId,
        executed: false,
        blockedReason: `Fail-closed (YD-L01/DEV08-A): YSI experimental composite blocked unless qualificationState is qualified/conditionally_qualified with coverage=1 (got state="${yogaProf.qualificationState}", coverage=${covVal}).`,
        experimentalCompositeValue: null,
        canonicalCompositeYsi: null,
        canonicalCompositeDsi: null,
        compositeAuthorized: false,
        authorizedForProduction: false,
        underlyingVectorsPreserved: true,
        dimensionScalarsUsed: {
          'YS-D01': yogaProf.dimensions['YS-D01'].scalarValue,
          'YS-D02': yogaProf.dimensions['YS-D02'].scalarValue,
        },
        contributionTrace: null,
        sensitivityScenarios: [],
        completeness: yogaProf.completeness,
        dependability: yogaProf.dependability,
        empiricalStatus: 'not_validated',
      };
    }
  }
  if (request.indexTarget === 'DSI' && doshaProf) {
    const isEligibleQual =
      doshaProf.qualificationState === 'qualified' ||
      doshaProf.qualificationState === 'conditionally_qualified';
    if (!isEligibleQual) {
      return {
        experimentRunId: runId,
        indexTarget: 'DSI',
        policyId: request.policyId,
        configurationId: request.configurationId,
        configurationName: doshaProf.name,
        aggregationMethodId: spec.aggregationMethodId,
        executed: false,
        blockedReason: `Fail-closed (DEV08-A): DSI experimental composite blocked for non-qualified Dosha state "${doshaProf.qualificationState}".`,
        experimentalCompositeValue: null,
        canonicalCompositeYsi: null,
        canonicalCompositeDsi: null,
        compositeAuthorized: false,
        authorizedForProduction: false,
        underlyingVectorsPreserved: true,
        dimensionScalarsUsed: {
          'DS-D01': doshaProf.dimensions['DS-D01'].scalarValue,
          'DS-D02': doshaProf.dimensions['DS-D02'].scalarValue,
        },
        contributionTrace: null,
        sensitivityScenarios: [],
        completeness: doshaProf.completeness,
        dependability: doshaProf.dependability,
        empiricalStatus: 'not_validated',
      };
    }
  }

  // A06 Proportional Partial Mitigation DSI (Residual = Original * (1 - m))
  if (spec.aggregationMethodId === 'A06' && doshaProf) {
    const origInd = doshaProf.dimensions['DS-D02'].q01IndicatorRecord;
    const origVal = doshaProf.originalCondition.originalAfflictionPotencyRatio;
    const isI05Cancelled =
      doshaProf.residualCondition.residualStatus === 'qualified_cancellation_target_specific';
    const isBoundedPolicy = spec.policyId === 'dsi_exp_proportional_residual_bounded_a06';
    const rawM = request.partialMitigationM;
    const effectiveM =
      isI05Cancelled && (rawM === undefined || rawM === 1) ? 1 : rawM;

    if (origVal === null) {
      return {
        experimentRunId: runId,
        indexTarget: 'DSI',
        policyId: request.policyId,
        configurationId: request.configurationId,
        configurationName: doshaProf.name,
        aggregationMethodId: 'A06',
        executed: false,
        blockedReason: 'Fail-closed: DS-D02 original affliction potency ratio is missing.',
        experimentalCompositeValue: null,
        canonicalCompositeYsi: null,
        canonicalCompositeDsi: null,
        compositeAuthorized: false,
        authorizedForProduction: false,
        underlyingVectorsPreserved: true,
        dimensionScalarsUsed: { 'DS-D02': null },
        contributionTrace: null,
        sensitivityScenarios: [],
        completeness: doshaProf.completeness,
        dependability: doshaProf.dependability,
        empiricalStatus: 'not_validated',
      };
    }

    if (typeof effectiveM !== 'number' || !Number.isFinite(effectiveM) || effectiveM < 0 || effectiveM > 1) {
      return {
        experimentRunId: runId,
        indexTarget: 'DSI',
        policyId: request.policyId,
        configurationId: request.configurationId,
        configurationName: doshaProf.name,
        aggregationMethodId: 'A06',
        executed: false,
        blockedReason:
          'Fail-closed (YD-L19/§25): A06 proportional mitigation strictly requires caller-supplied finite m in [0, 1] (or I05 full cancellation).',
        experimentalCompositeValue: null,
        canonicalCompositeYsi: null,
        canonicalCompositeDsi: null,
        compositeAuthorized: false,
        authorizedForProduction: false,
        underlyingVectorsPreserved: true,
        dimensionScalarsUsed: { 'DS-D02': origVal },
        contributionTrace: null,
        sensitivityScenarios: [],
        completeness: doshaProf.completeness,
        dependability: doshaProf.dependability,
        empiricalStatus: 'not_validated',
      };
    }

    const boundedOrigVal = isBoundedPolicy
      ? Math.max(0, Math.min(1, round6(origVal / 1.5)))
      : origVal;
    const activeOrigInd: QuantitativeIndicatorRecord = isBoundedPolicy
      ? {
          ...origInd,
          normalizedValue: boundedOrigVal,
        }
      : origInd;

    const step = {
      order: 1,
      stepId: isI05Cancelled && effectiveM === 1 ? 'res_i05_qualified_cancellation' : 'res_proportional_partial_mitigation',
      operation: 'multiply' as const,
      value: round6(1 - effectiveM),
      provenanceNote:
        request.mitigationMProvenance ??
        (isI05Cancelled && effectiveM === 1
          ? 'I05 qualified cancellation applied (m=1 -> residual=0) while preserving Original affliction.'
          : `Experimental partial mitigation Residual = Original * (1 - ${effectiveM}).`),
    };
    const qdr = aggregateQ01Dimension({
      indexId: Q06_DSI_IMD_ID,
      dimensionId: 'ds_exp_residual_a06',
      dimensionType: 'complementary',
      entityId: request.configurationId,
      property: 'potency',
      indicators: [activeOrigInd],
      aggregationMethodId: 'A06',
      transformationSteps: [step],
    });

    const trace =
      request.includeContributionTrace !== false
        ? traceQ01Contribution({
            indexId: Q06_DSI_IMD_ID,
            dimensionId: 'ds_exp_residual_a06',
            dimensionType: 'complementary',
            entityId: request.configurationId,
            property: 'potency',
            indicators: [activeOrigInd],
            aggregationMethodId: 'A06',
            transformationSteps: [step],
          })
        : null;

    const sens: Q01SensitivityScenarioRecord[] = [];
    if (request.includeSensitivity !== false && qdr.scalarValue !== null) {
      const mLo = Math.max(0, round6(effectiveM - 0.1));
      const mHi = Math.min(1, round6(effectiveM + 0.1));
      const vLo = round6(boundedOrigVal * (1 - mHi));
      const vHi = round6(boundedOrigVal * (1 - mLo));
      sens.push({
        scenarioId: buildQ01DeterministicRecordId('qsen_yd', [runId, 'S1_mitigation_m_band']),
        scenarioCode: 'QS01',
        scenarioKey: 'partial_mitigation_m_perturbation',
        indexId: Q06_DSI_IMD_ID,
        entityId: request.configurationId,
        label: 'Mitigation Parameter m ±0.10 Sensitivity',
        perturbationDescription: `Perturb m=${effectiveM} across [${mLo}, ${mHi}]`,
        baselineValue: qdr.scalarValue,
        observedValue: vLo,
        observedValues: [vLo, qdr.scalarValue, vHi],
        minObserved: Math.min(vLo, vHi),
        maxObserved: Math.max(vLo, vHi),
        maxAbsoluteDelta: round6(Math.max(Math.abs(qdr.scalarValue - vLo), Math.abs(vHi - qdr.scalarValue))),
        rankChanged: false,
        passFailFlipped: false,
        instabilityFlagged: Math.abs(vHi - vLo) > 0.25,
        baselineMutated: false,
        empiricalStatus: 'not_validated',
      });
    }

    return {
      experimentRunId: runId,
      indexTarget: 'DSI',
      policyId: request.policyId,
      configurationId: request.configurationId,
      configurationName: doshaProf.name,
      aggregationMethodId: 'A06',
      executed: true,
      blockedReason: null,
      experimentalCompositeValue: qdr.scalarValue,
      canonicalCompositeYsi: null,
      canonicalCompositeDsi: null,
      compositeAuthorized: false,
      authorizedForProduction: false,
      underlyingVectorsPreserved: true,
      dimensionScalarsUsed: { 'DS-D02': boundedOrigVal, 'DS-D07_exp': qdr.scalarValue },
      contributionTrace: trace,
      sensitivityScenarios: sens,
      completeness: doshaProf.completeness,
      dependability: doshaProf.dependability,
      empiricalStatus: 'not_validated',
    };
  }

  // A03 Limiting-Factor YSI (mandatory capacity / coverage floor)
  if (spec.aggregationMethodId === 'A03' && yogaProf) {
    const covInd = yogaProf.dimensions['YS-D01'].q01IndicatorRecord;
    const capInd = yogaProf.dimensions['YS-D02'].q01IndicatorRecord;

    if (
      covInd.normalizedValue === null ||
      capInd.normalizedValue === null ||
      covInd.measurementState === 'missing' ||
      capInd.measurementState === 'missing' ||
      covInd.measurementState === 'indeterminate' ||
      capInd.measurementState === 'indeterminate'
    ) {
      return {
        experimentRunId: runId,
        indexTarget: 'YSI',
        policyId: request.policyId,
        configurationId: request.configurationId,
        configurationName: yogaProf.name,
        aggregationMethodId: 'A03',
        executed: false,
        blockedReason: 'Fail-closed (YD-L05/A03): missing mandatory defining coverage or participant Shadbala capacity.',
        experimentalCompositeValue: null,
        canonicalCompositeYsi: null,
        canonicalCompositeDsi: null,
        compositeAuthorized: false,
        authorizedForProduction: false,
        underlyingVectorsPreserved: true,
        dimensionScalarsUsed: {
          'YS-D01': yogaProf.dimensions['YS-D01'].scalarValue,
          'YS-D02': yogaProf.dimensions['YS-D02'].scalarValue,
        },
        contributionTrace: null,
        sensitivityScenarios: [],
        completeness: yogaProf.completeness,
        dependability: yogaProf.dependability,
        empiricalStatus: 'not_validated',
      };
    }

    // Compatible ratio inputs normalized strictly into [0, 1] for A03 min check (never mutating raw classical YS-D02)
    const boundedCapVal = Math.max(0, Math.min(1, round6((capInd.normalizedValue as number) / 1.5)));
    const covAsPotency: QuantitativeIndicatorRecord = {
      ...covInd,
      property: 'potency',
    };
    const capAsPotency: QuantitativeIndicatorRecord = {
      ...capInd,
      normalizedValue: boundedCapVal,
      property: 'potency',
    };

    const qdr = aggregateQ01Dimension({
      indexId: Q05_YSI_IMD_ID,
      dimensionId: 'ys_exp_limiting_a03',
      dimensionType: 'mandatory_prerequisite',
      entityId: request.configurationId,
      property: 'potency',
      indicators: [covAsPotency, capAsPotency],
      aggregationMethodId: 'A03',
    });

    const trace =
      request.includeContributionTrace !== false
        ? traceQ01Contribution({
            indexId: Q05_YSI_IMD_ID,
            dimensionId: 'ys_exp_limiting_a03',
            dimensionType: 'mandatory_prerequisite',
            entityId: request.configurationId,
            property: 'potency',
            indicators: [covAsPotency, capAsPotency],
            aggregationMethodId: 'A03',
          })
        : null;

    return {
      experimentRunId: runId,
      indexTarget: 'YSI',
      policyId: request.policyId,
      configurationId: request.configurationId,
      configurationName: yogaProf.name,
      aggregationMethodId: 'A03',
      executed: true,
      blockedReason: null,
      experimentalCompositeValue: qdr.scalarValue,
      canonicalCompositeYsi: null,
      canonicalCompositeDsi: null,
      compositeAuthorized: false,
      authorizedForProduction: false,
      underlyingVectorsPreserved: true,
      dimensionScalarsUsed: {
        'YS-D01': yogaProf.dimensions['YS-D01'].scalarValue,
        'YS-D02': yogaProf.dimensions['YS-D02'].scalarValue,
      },
      contributionTrace: trace,
      sensitivityScenarios: [],
      completeness: yogaProf.completeness,
      dependability: yogaProf.dependability,
      empiricalStatus: 'not_validated',
    };
  }

  // A01 Weighted Arithmetic Experimental Policy (requires explicit caller weights + compatible cardinal inputs)
  const targetKeys =
    request.indexTarget === 'YSI'
      ? (['YS-D01', 'YS-D02', 'YS-D07'] as const)
      : (['DS-D01', 'DS-D02', 'DS-D05'] as const);
  const selectedIndicators: QuantitativeIndicatorRecord[] = [];
  const scalarsUsed: Record<string, number | null> = {};

  // Reflect Dosha I05 cancellation / I04 partial mitigation inside experimental A01 (never silent/frozen)
  let dsiEffectiveMitigationM = 0;
  if (request.indexTarget === 'DSI' && doshaProf) {
    const resStatus = doshaProf.residualCondition.residualStatus;
    if (resStatus === 'qualified_cancellation_target_specific') {
      dsiEffectiveMitigationM = request.partialMitigationM ?? 1.0;
    } else if (
      resStatus === 'partially_mitigated_categorical' ||
      resStatus === 'partially_mitigated_proportional_experimental'
    ) {
      const m = request.partialMitigationM;
      if (typeof m !== 'number' || !Number.isFinite(m) || m < 0 || m > 1) {
        return {
          experimentRunId: runId,
          indexTarget: 'DSI',
          policyId: request.policyId,
          configurationId: request.configurationId,
          configurationName: doshaProf.name,
          aggregationMethodId: 'A01',
          executed: false,
          blockedReason:
            'Fail-closed (YD-L19/DEV08-A): partially mitigated Dosha refuses A01 experimental scoring without explicit m in [0, 1].',
          experimentalCompositeValue: null,
          canonicalCompositeYsi: null,
          canonicalCompositeDsi: null,
          compositeAuthorized: false,
          authorizedForProduction: false,
          underlyingVectorsPreserved: true,
          dimensionScalarsUsed: { 'DS-D02': doshaProf.dimensions['DS-D02'].scalarValue },
          contributionTrace: null,
          sensitivityScenarios: [],
          completeness: doshaProf.completeness,
          dependability: doshaProf.dependability,
          empiricalStatus: 'not_validated',
        };
      }
      dsiEffectiveMitigationM = m;
    }
  }

  for (const key of targetKeys) {
    const dim =
      request.indexTarget === 'YSI'
        ? yogaProf?.dimensions[key as Q05DimensionId]
        : doshaProf?.dimensions[key as Q06DimensionId];
    if (!dim) continue;
    let expNormalized = dim.q01IndicatorRecord.normalizedValue;
    if (expNormalized !== null && (key === 'YS-D02' || key === 'DS-D02')) {
      // Bound Shadbala ratio into [0, 1] using /1.50 without altering raw canonical scalarValue
      expNormalized = Math.max(0, Math.min(1, round6(expNormalized / 1.5)));
    }
    if (expNormalized !== null && request.indexTarget === 'DSI' && (key === 'DS-D02' || key === 'DS-D05')) {
      expNormalized = round6(expNormalized * (1 - dsiEffectiveMitigationM));
    }
    scalarsUsed[key] = dim.scalarValue;
    if (
      expNormalized !== null &&
      (dim.measurementState === 'measured' || dim.measurementState === 'provisional')
    ) {
      // Align experimental sub-projection property under explicit experimental policy
      selectedIndicators.push({
        ...dim.q01IndicatorRecord,
        indicatorKey: key,
        normalizedValue: Math.max(0, Math.min(1, expNormalized)),
        property: 'potency',
      });
    }
  }

  const missingKeys = targetKeys.filter(
    (k) => !selectedIndicators.some((i) => i.indicatorKey === k)
  );
  if (missingKeys.length > 0) {
    return {
      experimentRunId: runId,
      indexTarget: request.indexTarget,
      policyId: request.policyId,
      configurationId: request.configurationId,
      configurationName: activeProf.name,
      aggregationMethodId: 'A01',
      executed: false,
      blockedReason: `Fail-closed: missing required cardinal dimensions [${missingKeys.join(', ')}] for A01 experimental model.`,
      experimentalCompositeValue: null,
      canonicalCompositeYsi: null,
      canonicalCompositeDsi: null,
      compositeAuthorized: false,
      authorizedForProduction: false,
      underlyingVectorsPreserved: true,
      dimensionScalarsUsed: scalarsUsed,
      contributionTrace: null,
      sensitivityScenarios: [],
      completeness: activeProf.completeness,
      dependability: activeProf.dependability,
      empiricalStatus: 'not_validated',
    };
  }

  if (!request.weightingPolicyId || !request.explicitWeights) {
    return {
      experimentRunId: runId,
      indexTarget: request.indexTarget,
      policyId: request.policyId,
      configurationId: request.configurationId,
      configurationName: activeProf.name,
      aggregationMethodId: 'A01',
      executed: false,
      blockedReason:
        'Fail-closed (YD-L19/QI04): A01 experimental composite requires explicit caller weightingPolicyId and explicitWeights.',
      experimentalCompositeValue: null,
      canonicalCompositeYsi: null,
      canonicalCompositeDsi: null,
      compositeAuthorized: false,
      authorizedForProduction: false,
      underlyingVectorsPreserved: true,
      dimensionScalarsUsed: scalarsUsed,
      contributionTrace: null,
      sensitivityScenarios: [],
      completeness: activeProf.completeness,
      dependability: activeProf.dependability,
      empiricalStatus: 'not_validated',
    };
  }

  try {
    const resolvedW = resolveQ01ExplicitWeights({
      weightingPolicyId: request.weightingPolicyId,
      itemKeys: selectedIndicators.map((i) => i.indicatorKey),
      explicitWeights: request.explicitWeights,
      usagePolicyTier: 'experimental',
      explicitDeclarationRationale:
        request.weightsProvenance ?? `Caller-supplied explicit experimental weights for ${request.policyId}.`,
    });

    const qdr = aggregateQ01Dimension({
      indexId: request.indexTarget === 'YSI' ? Q05_YSI_IMD_ID : Q06_DSI_IMD_ID,
      dimensionId: `${request.indexTarget.toLowerCase()}_exp_a01`,
      dimensionType: 'compensatory',
      entityId: request.configurationId,
      property: 'potency',
      indicators: selectedIndicators,
      aggregationMethodId: 'A01',
      weightingPolicyId: resolvedW.policyId,
      explicitWeights: resolvedW.normalizedWeights,
      usagePolicyTier: 'experimental',
      explicitDeclarationRationale:
        request.weightsProvenance ?? `Experimental ${request.policyId}`,
    });

    const trace =
      request.includeContributionTrace !== false
        ? traceQ01Contribution({
            indexId: request.indexTarget === 'YSI' ? Q05_YSI_IMD_ID : Q06_DSI_IMD_ID,
            dimensionId: `${request.indexTarget.toLowerCase()}_exp_a01`,
            dimensionType: 'compensatory',
            entityId: request.configurationId,
            property: 'potency',
            indicators: selectedIndicators,
            aggregationMethodId: 'A01',
            weightingPolicyId: resolvedW.policyId,
            explicitWeights: resolvedW.normalizedWeights,
            usagePolicyTier: 'experimental',
            explicitDeclarationRationale:
              request.weightsProvenance ?? `Experimental ${request.policyId}`,
          })
        : null;

    const sens: Q01SensitivityScenarioRecord[] = [];
    if (request.includeSensitivity !== false && qdr.scalarValue !== null) {
      // QS01: Weight perturbation (concentrate weight on first key vs uniform caller perturbation)
      const firstKey = selectedIndicators[0].indicatorKey;
      const perturbedWeights: Record<string, number> = {};
      for (const ind of selectedIndicators) {
        perturbedWeights[ind.indicatorKey] = ind.indicatorKey === firstKey ? 0.6 : 0.2;
      }
      const altQdr = aggregateQ01Dimension({
        indexId: request.indexTarget === 'YSI' ? Q05_YSI_IMD_ID : Q06_DSI_IMD_ID,
        dimensionId: `${request.indexTarget.toLowerCase()}_exp_a01_sens`,
        dimensionType: 'compensatory',
        entityId: request.configurationId,
        property: 'potency',
        indicators: selectedIndicators,
        aggregationMethodId: 'A01',
        weightingPolicyId: resolvedW.policyId,
        explicitWeights: perturbedWeights,
        usagePolicyTier: 'experimental',
        explicitDeclarationRationale: 'Weight sensitivity perturbation test',
      });
      if (altQdr.scalarValue !== null) {
        sens.push({
          scenarioId: buildQ01DeterministicRecordId('qsen_yd', [runId, 'weight_perturbation']),
          scenarioCode: 'QS01',
          scenarioKey: 'weight_sensitivity',
          indexId: request.indexTarget === 'YSI' ? Q05_YSI_IMD_ID : Q06_DSI_IMD_ID,
          entityId: request.configurationId,
          label: 'Experimental Weight Sensitivity Check',
          perturbationDescription: `Shift weight concentration toward ${firstKey}`,
          baselineValue: qdr.scalarValue,
          observedValue: altQdr.scalarValue,
          observedValues: [qdr.scalarValue, altQdr.scalarValue],
          minObserved: Math.min(qdr.scalarValue, altQdr.scalarValue),
          maxObserved: Math.max(qdr.scalarValue, altQdr.scalarValue),
          maxAbsoluteDelta: round6(Math.abs(qdr.scalarValue - altQdr.scalarValue)),
          rankChanged: false,
          passFailFlipped: false,
          instabilityFlagged: Math.abs(qdr.scalarValue - altQdr.scalarValue) > 0.2,
          baselineMutated: false,
          empiricalStatus: 'not_validated',
        });
      }
    }

    return {
      experimentRunId: runId,
      indexTarget: request.indexTarget,
      policyId: request.policyId,
      configurationId: request.configurationId,
      configurationName: activeProf.name,
      aggregationMethodId: 'A01',
      executed: true,
      blockedReason: null,
      experimentalCompositeValue: qdr.scalarValue,
      canonicalCompositeYsi: null,
      canonicalCompositeDsi: null,
      compositeAuthorized: false,
      authorizedForProduction: false,
      underlyingVectorsPreserved: true,
      dimensionScalarsUsed: scalarsUsed,
      contributionTrace: trace,
      sensitivityScenarios: sens,
      completeness: activeProf.completeness,
      dependability: activeProf.dependability,
      empiricalStatus: 'not_validated',
    };
  } catch (err) {
    return {
      experimentRunId: runId,
      indexTarget: request.indexTarget,
      policyId: request.policyId,
      configurationId: request.configurationId,
      configurationName: activeProf.name,
      aggregationMethodId: 'A01',
      executed: false,
      blockedReason: err instanceof Error ? err.message : String(err),
      experimentalCompositeValue: null,
      canonicalCompositeYsi: null,
      canonicalCompositeDsi: null,
      compositeAuthorized: false,
      authorizedForProduction: false,
      underlyingVectorsPreserved: true,
      dimensionScalarsUsed: scalarsUsed,
      contributionTrace: null,
      sensitivityScenarios: [],
      completeness: activeProf.completeness,
      dependability: activeProf.dependability,
      empiricalStatus: 'not_validated',
    };
  }
}

// ============================================================================
// 8. Unified Phase 2 Entrypoint
// ============================================================================

export interface EvaluateQ05Q06DimensionsAndComparisonParams {
  foundation: Q05Q06SharedFoundationResult;
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle;
  q02Output: Q02FullDiagnosticOutput;
  q03Output?: Q03FullDiagnosticOutput | null;
  q04Output?: Q04FullDiagnosticOutput | null;
  options?: {
    strictNonProvisional?: boolean;
    usagePolicyTier?: Q01UsagePolicyTier;
    explicitPartialMitigationMByConfigId?: Readonly<Record<string, { policyId: string; m: number }>>;
    experimentalRequests?: readonly Q05Q06ExperimentalPolicyRequest[];
    laboratoryActive?: boolean;
  };
}

export function evaluateQ05Q06DimensionsAndComparison(
  params: EvaluateQ05Q06DimensionsAndComparisonParams
): Q05Q06DimensionsAndComparisonResult {
  const startMs = nowMs();
  ensureQ05Q06RegistriesRegistered();
  // Ensure Q01 ranking catalog reference is loaded cleanly
  void Q01_RANKING_MODE_CATALOG;

  const {
    foundation,
    k01ToK07Bundle,
    options = {},
  } = params;

  const strictNonProvisional = options.strictNonProvisional ?? foundation.strictNonProvisional;

  const yogaProfiles = evaluateQ05YogaDimensions({
    foundation,
    k01ToK07Bundle,
    strictNonProvisional,
  });

  const doshaProfiles = evaluateQ06DoshaDimensions({
    foundation,
    k01ToK07Bundle,
    strictNonProvisional,
    explicitPartialMitigationMByConfigId: options.explicitPartialMitigationMByConfigId,
  });

  const yogaFingerprints = evaluateQ05YogaFingerprints({
    foundation,
    yogaProfiles,
  });

  const doshaFingerprints = evaluateQ06DoshaFingerprints({
    foundation,
    doshaProfiles,
  });

  const coexistenceSummary = evaluateQ05Q06CoexistenceAndConflicts({
    foundation,
    yogaProfiles,
    doshaProfiles,
    k01ToK07Bundle,
  });

  const laboratoryActive =
    options.laboratoryActive ??
    (Boolean(options.experimentalRequests && options.experimentalRequests.length > 0) || true);
  // Execute default baseline non-aggregatable A08 runs + any caller-supplied experimental runs
  const defaultRequests: Q05Q06ExperimentalPolicyRequest[] = laboratoryActive
    ? [
        ...(Object.keys(yogaProfiles)[0]
          ? [
              {
                indexTarget: 'YSI' as const,
                policyId: 'ysi_exp_non_aggregatable_a08',
                configurationId: Object.keys(yogaProfiles)[0],
                strictNonProvisional,
              },
              {
                indexTarget: 'YSI' as const,
                policyId: 'ysi_exp_limiting_factor_a03',
                configurationId: Object.keys(yogaProfiles)[0],
                includeContributionTrace: true,
                strictNonProvisional,
              },
            ]
          : []),
        ...(Object.keys(doshaProfiles)[0]
          ? [
              {
                indexTarget: 'DSI' as const,
                policyId: 'dsi_exp_non_aggregatable_a08',
                configurationId: Object.keys(doshaProfiles)[0],
                strictNonProvisional,
              },
            ]
          : []),
      ]
    : [];

  const requestedExperiments =
    options.experimentalRequests && options.experimentalRequests.length > 0
      ? options.experimentalRequests
      : defaultRequests;

  const experimentalEvaluations =
    requestedExperiments.length > 0
      ? requestedExperiments.map((req) =>
          evaluateQ05Q06ExperimentalPolicy({
            request: req,
            foundation,
            yogaProfiles,
            doshaProfiles,
          })
        )
      : [];

  const rankings = evaluateQ05Q06ComparativeRankings({
    foundation,
    yogaProfiles,
    doshaProfiles,
    experimentalEvaluations,
  });

  const dependabilityAndDualViews = evaluateQ05Q06DualViewsAndDependability({
    foundation,
    yogaProfiles,
    doshaProfiles,
  });

  const allIndicatorRecords: QuantitativeIndicatorRecord[] = [
    ...Object.values(yogaProfiles).flatMap((p) => p.indicatorRecords),
    ...Object.values(doshaProfiles).flatMap((p) => p.indicatorRecords),
  ];

  const allDimensionRecords: QuantitativeDimensionRecord[] = [
    ...Object.values(yogaProfiles).flatMap((p) => p.dimensionRecords),
    ...Object.values(doshaProfiles).flatMap((p) => p.dimensionRecords),
  ];

  return {
    schemaVersion: Q05_Q06_SCHEMA_VERSION,
    chartVersion: foundation.chartVersion,
    strictNonProvisional,
    canonicalCompositeYsi: null,
    canonicalCompositeDsi: null,
    compositeAuthorized: false,
    yogaProfiles,
    doshaProfiles,
    yogaFingerprints,
    doshaFingerprints,
    coexistenceSummary,
    rankings,
    dependabilityAndDualViews,
    experimentalEvaluations,
    allIndicatorRecords,
    allDimensionRecords,
    executionTimeMs: Number((nowMs() - startMs).toFixed(3)),
    empiricalStatus: 'not_validated',
  };
}
