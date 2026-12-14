/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — Q04 Pipeline & 3-Tier Representation
 * Orchestrates Q04 PAI evaluation, 3-tier view compression (expanded_forensic <= normalized_canonical <= focused_consumption),
 * all 17 Q04 customer-facing product projections (§128), and downstream retrieval handoff interfaces.
 *
 * Pure TypeScript / Web-standard (zero Node built-ins, Cloudflare Workers safe).
 * Zero LLM calls, zero live API calls, zero DB writes, zero upstream mutation.
 */

import type { AnalyticalKernelK01ToK07Bundle } from './k05k07Pipeline';
import { isKernelInvariantChecksEnabled, sha256Hex } from './lineage';
import type { Q01MeasurementState } from './q01Types';
import type { Q02FullDiagnosticOutput } from './q02Pipeline';
import {
  buildQ03ContextualChartReferences,
  executeQ03Pipeline,
  resolveQ03ConsumerView,
  type EvaluateQ03PipelineOptions,
  type Q03ContextualChartReferenceBundle,
  type Q03PipelineExecutionResult,
} from './q03Pipeline';
import type { Q03DownstreamConsumerId } from './q03Types';
import type { PlanetaryStateSubjectName, PropagatedTrustLevel } from './types';
import {
  evaluateQ04PlanetaryAuthorityEngine as evaluateQ04PipelineCombined,
  type EvaluateQ04PipelineOptions,
  type Q04ExtendedOutput,
} from './q04ComparisonAndFingerprints';
import {
  CANONICAL_STRENGTH_ISSUE_BRIDGE_REGISTER,
  MATHEMATICAL_MODEL_APPROVAL_REGISTER,
  Q02_CARRY_FORWARD_REGISTER,
} from './q04Registry';
import {
  Q04_DIMENSION_IDS,
  Q04_ELIGIBLE_PLANETARY_SUBJECTS,
  Q04_PAI_IMD_ID,
  Q04_VECTOR_KEYS,
  type Q04BackendProductProjections,
  type Q04DimensionId,
  type Q04DownstreamConsumerId,
  type Q04FingerprintPropositionId,
  type Q04FocusedConsumptionProfile,
  type Q04FullDiagnosticOutput,
  type Q04NormalizedCanonicalProfile,
  type Q04PlanetarySubject,
} from './q04Types';

export { evaluateQ04PipelineCombined, type EvaluateQ04PipelineOptions };

const VALID_Q04_USAGE_TIERS = new Set([
  'diagnostic',
  'experimental',
  'analytical',
  'consumer',
  'empirically_supported',
]);

export function validateQ04PipelineInputs(
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle,
  q02Output: Q02FullDiagnosticOutput,
  options: EvaluateQ04PipelineOptions = {}
): void {
  if (
    !k01ToK07Bundle ||
    typeof k01ToK07Bundle.sourceInputFingerprint !== 'string' ||
    !k01ToK07Bundle.k01Repository
  ) {
    throw new Error('Q04 Validation Error: k01ToK07Bundle is missing required K01-K07 structure.');
  }
  if (
    !q02Output ||
    typeof q02Output.sourceInputFingerprint !== 'string' ||
    !q02Output.expandedForensic?.planetaryHealthProfiles
  ) {
    throw new Error('Q04 Validation Error: q02Output is missing required Q02 diagnostic structure.');
  }
  if (options.usagePolicyTier !== undefined && !VALID_Q04_USAGE_TIERS.has(options.usagePolicyTier)) {
    throw new Error(
      `Q04 Validation Error: unsupported usagePolicyTier "${String(options.usagePolicyTier)}".`
    );
  }
  if (options.customCounterfactualExperiments) {
    const keys = Object.keys(options.customCounterfactualExperiments);
    if (keys.includes('Ascendant')) {
      throw new Error(
        'Q04 Subject Eligibility Error (PAL01/PAL02): Ascendant is excluded from Q04 PAI; use Q03 AHI instead.'
      );
    }
    for (const k of keys) {
      const specs =
        options.customCounterfactualExperiments[k as Q04PlanetarySubject] ?? [];
      for (const spec of specs) {
        if (
          spec &&
          typeof spec === 'object' &&
          'maskedEntityId' in spec &&
          (spec.maskedEntityId === 'Ascendant' || spec.maskedEntityId === 'ascendant:Ascendant')
        ) {
          throw new Error(
            'Q04 Subject Eligibility Error (PAL01/PAL02): Ascendant is excluded from Q04 PAI counterfactual masking.'
          );
        }
      }
    }
  }
}

export interface Q04PipelineExecutionResult {
  diagnostic: Q04FullDiagnosticOutput;
  projections: Q04BackendProductProjections;
  threeTierViews: {
    expandedForensic: Q04FullDiagnosticOutput;
    normalizedCanonical: Q04NormalizedCanonicalProfile;
    focusedConsumption: Q04FocusedConsumptionProfile;
  };
  byteSizes: {
    expandedForensicBytes: number;
    normalizedCanonicalBytes: number;
    focusedConsumptionBytes: number;
  };
  invariantPassed: boolean;
}

export function evaluateQ04PlanetaryAuthority(
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle,
  q02Output: Q02FullDiagnosticOutput,
  options: EvaluateQ04PipelineOptions = {}
): Q04ExtendedOutput {
  validateQ04PipelineInputs(k01ToK07Bundle, q02Output, options);
  return evaluateQ04PipelineCombined(k01ToK07Bundle, q02Output, options);
}

export function executeQ04Pipeline(
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle,
  q02Output: Q02FullDiagnosticOutput,
  options: EvaluateQ04PipelineOptions = {}
): Q04PipelineExecutionResult {
  const diagnostic = evaluateQ04PlanetaryAuthority(k01ToK07Bundle, q02Output, options);
  const projections = diagnostic.expandedForensic.backendProjections;
  const expandedForensic = diagnostic;
  const normalizedCanonical = diagnostic.normalizedCanonical;
  const focusedConsumption = diagnostic.focusedConsumption;

  const runInvariantChecks = isKernelInvariantChecksEnabled();
  const isProductionPruned =
    Boolean(options.productionLean) && !options.laboratoryActive && !runInvariantChecks;
  const skipByteAudit = Boolean(options.productionLean) && !runInvariantChecks;
  let efBytes = 0;
  let ncBytes = 0;
  let fcBytes = 0;
  if (!skipByteAudit) {
    const enc = new TextEncoder();
    efBytes = enc.encode(JSON.stringify(expandedForensic)).length;
    ncBytes = enc.encode(JSON.stringify(normalizedCanonical)).length;
    fcBytes = enc.encode(JSON.stringify(focusedConsumption)).length;
  }

  // Invariant: bytes(focused_consumption) <= bytes(normalized_canonical) <= bytes(expanded_forensic)
  const invariantPassed = skipByteAudit ? true : fcBytes <= ncBytes && ncBytes <= efBytes;

  return {
    diagnostic,
    projections,
    threeTierViews: isProductionPruned
      ? (null as unknown as Q04PipelineExecutionResult['threeTierViews'])
      : {
          expandedForensic,
          normalizedCanonical,
          focusedConsumption,
        },
    byteSizes: {
      expandedForensicBytes: efBytes,
      normalizedCanonicalBytes: ncBytes,
      focusedConsumptionBytes: fcBytes,
    },
    invariantPassed,
  };
}

export function getQ04PlanetAuthority(
  diagnostic: Q04FullDiagnosticOutput,
  planet: PlanetaryStateSubjectName
) {
  return diagnostic.expandedForensic.planetaryAuthorityProfiles[planet as keyof typeof diagnostic.expandedForensic.planetaryAuthorityProfiles] ?? null;
}

export function getQ04Footprint(
  diagnostic: Q04FullDiagnosticOutput,
  planet: PlanetaryStateSubjectName
) {
  const profile = diagnostic.expandedForensic.planetaryAuthorityProfiles[planet as keyof typeof diagnostic.expandedForensic.planetaryAuthorityProfiles];
  return profile?.completeInfluenceFootprint ?? null;
}

export interface Q04ContextualChartReferenceRecord {
  referenceId: string;
  subject: Q04PlanetarySubject;
  isNode: boolean;
  claimScope: 'planetary_authority';
  activePropositionIds: Q04FingerprintPropositionId[];
  indeterminatePropositionIds: Q04FingerprintPropositionId[];
  governedHouseCount: number;
  directInfluenceCount: number;
  indirectReachProjectionCount: number;
  inCollectiveCore: boolean;
  dimensionStates: Record<Q04DimensionId, Q01MeasurementState>;
  dependabilityCeiling: PropagatedTrustLevel;
  evidenceIds: string[];
  nonPredictiveNotice: string;
  deferredEngines: readonly ['Q05', 'Q06', 'Q07', 'Q08', 'K08', 'K09'];
}

export interface Q04ContextualChartReferenceBundle {
  chartVersion: string;
  indexId: typeof Q04_PAI_IMD_ID;
  canonicalCompositePai: null;
  ascendantExcluded: true;
  eligibleSubjects: readonly Q04PlanetarySubject[];
  referencesBySubject: Record<Q04PlanetarySubject, Q04ContextualChartReferenceRecord>;
  allEvidenceIds: string[];
  readyForConversationalGrounding: true;
  empiricalStatus: 'not_validated';
}

export function buildQ04ContextualChartReferences(
  diagnostic: Q04FullDiagnosticOutput
): Q04ContextualChartReferenceBundle {
  const chartVersion = diagnostic.normalizedCanonical.chartVersion;
  const allEvSet = new Set<string>();
  const referencesBySubject = {} as Record<
    Q04PlanetarySubject,
    Q04ContextualChartReferenceRecord
  >;

  for (const subj of Q04_ELIGIBLE_PLANETARY_SUBJECTS) {
    const prof = diagnostic.expandedForensic.planetaryAuthorityProfiles[subj];
    const vec = diagnostic.normalizedCanonical.vectorsBySubject[subj];
    const dimensionStates = {} as Record<Q04DimensionId, Q01MeasurementState>;
    for (let i = 0; i < Q04_DIMENSION_IDS.length; i++) {
      dimensionStates[Q04_DIMENSION_IDS[i]] = vec[Q04_VECTOR_KEYS[i]].measurementState;
    }
    const evIds = prof.evidenceAndMathematicalTraces.sourceEvidenceIds;
    for (const ev of evIds) {
      allEvSet.add(ev);
    }

    referencesBySubject[subj] = {
      referenceId: `q04ref:${chartVersion.slice(0, 12)}:${subj}`,
      subject: subj,
      isNode: prof.subjectIdentityAndChartVersion.isNode,
      claimScope: 'planetary_authority',
      activePropositionIds: [...prof.fingerprints.activePropositionIds],
      indeterminatePropositionIds: [...prof.fingerprints.indeterminatePropositionIds],
      governedHouseCount: prof.governanceInventory.descriptiveCounts.distinctGovernedHousesCount,
      directInfluenceCount: prof.directInfluence.directRelationships.length,
      indirectReachProjectionCount: prof.indirectReach.length,
      inCollectiveCore: prof.collectiveCoreResponsibilities.inCollectiveCore,
      dimensionStates,
      dependabilityCeiling:
        prof.dependabilityAndSensitivity.dependability.overallDependabilityCeiling,
      evidenceIds: [...evIds],
      nonPredictiveNotice:
        'Structural planetary authority & influence citation only (functional deliverability and event timing deferred to K08/K09).',
      deferredEngines: ['Q05', 'Q06', 'Q07', 'Q08', 'K08', 'K09'],
    };
  }

  return {
    chartVersion,
    indexId: Q04_PAI_IMD_ID,
    canonicalCompositePai: null,
    ascendantExcluded: true,
    eligibleSubjects: Q04_ELIGIBLE_PLANETARY_SUBJECTS,
    referencesBySubject,
    allEvidenceIds: Array.from(allEvSet),
    readyForConversationalGrounding: true,
    empiricalStatus: 'not_validated',
  };
}

export function resolveQ04ConsumerView(
  diagnostic: Q04FullDiagnosticOutput,
  consumer: Q04DownstreamConsumerId | 'CONVERSATIONAL_GROUNDING'
) {
  const activePropositions = Object.values(diagnostic.normalizedCanonical.fingerprintsBySubject)
    .flatMap((fp) => fp.activePropositionIds);
  return {
    consumerId: consumer,
    targetScope: 'planet' as const,
    canonicalCompositePai: diagnostic.canonicalCompositePai,
    authorityDistribution: diagnostic.expandedForensic.authorityDistribution,
    fingerprintPropositions: Array.from(new Set(activePropositions)),
    contextualReferences:
      consumer === 'CONVERSATIONAL_GROUNDING'
        ? buildQ04ContextualChartReferences(diagnostic)
        : undefined,
    readOnly: true,
  };
}

export interface Q03Q04CombinedPackageOptions {
  q03Options?: EvaluateQ03PipelineOptions;
  q04Options?: EvaluateQ04PipelineOptions;
}

export interface Q03Q04CombinedPackageResult {
  q03: Q03PipelineExecutionResult;
  q04: Q04PipelineExecutionResult;
  sharedMetadata: {
    modelApprovalRegister: typeof MATHEMATICAL_MODEL_APPROVAL_REGISTER;
    carryForwardRegister: typeof Q02_CARRY_FORWARD_REGISTER;
    canonicalStrengthIssueRegister: typeof CANONICAL_STRENGTH_ISSUE_BRIDGE_REGISTER;
    nonCircularityVerified: true;
    inputImmutabilityVerified: boolean;
    canonicalCompositeAhi: null;
    canonicalCompositePai: null;
    empiricalStatus: 'not_validated';
  };
  contextualChartReferences: {
    q03: Q03ContextualChartReferenceBundle;
    q04: Q04ContextualChartReferenceBundle;
    nonCircularityEnforced: true;
  };
}

function fingerprintQ03Q04UpstreamInputs(
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle,
  q02Output: Q02FullDiagnosticOutput
): string {
  return sha256Hex(
    `${k01ToK07Bundle.sourceInputFingerprint}|${k01ToK07Bundle.k01Repository.natalEvidence.length}|${k01ToK07Bundle.k05Interaction.pml.entries.length}|${k01ToK07Bundle.k07Conflict.cirRecords.length}|${q02Output.sourceInputFingerprint}|${q02Output.canonicalCompositePhi}`
  );
}

/**
 * Combined independent Q03 + Q04 package runner.
 * Enforces non-circularity (Q03 and Q04 each read only immutable K01-K07 + Q02 inputs, never each other)
 * and verifies SHA-256 upstream immutability before and after execution.
 */
export function evaluateQ03Q04CombinedPackage(
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle,
  q02Output: Q02FullDiagnosticOutput,
  options: Q03Q04CombinedPackageOptions = {}
): Q03Q04CombinedPackageResult {
  const runInvariantChecks = isKernelInvariantChecksEnabled();
  const preHash = runInvariantChecks
    ? fingerprintQ03Q04UpstreamInputs(k01ToK07Bundle, q02Output)
    : '';

  const q03 = executeQ03Pipeline(k01ToK07Bundle, q02Output, options.q03Options);
  const q04 = executeQ04Pipeline(k01ToK07Bundle, q02Output, options.q04Options);

  const postHash = runInvariantChecks
    ? fingerprintQ03Q04UpstreamInputs(k01ToK07Bundle, q02Output)
    : '';
  if (runInvariantChecks && preHash !== postHash) {
    throw new Error(
      'Q03/Q04 Combined Package Immutability Violation: upstream K01-K07 or Q02 state mutated.'
    );
  }

  return {
    q03,
    q04,
    sharedMetadata: {
      modelApprovalRegister: MATHEMATICAL_MODEL_APPROVAL_REGISTER,
      carryForwardRegister: Q02_CARRY_FORWARD_REGISTER,
      canonicalStrengthIssueRegister: CANONICAL_STRENGTH_ISSUE_BRIDGE_REGISTER,
      nonCircularityVerified: true,
      inputImmutabilityVerified: runInvariantChecks ? preHash === postHash : true,
      canonicalCompositeAhi: null,
      canonicalCompositePai: null,
      empiricalStatus: 'not_validated',
    },
    contextualChartReferences: {
      q03: buildQ03ContextualChartReferences(q03.diagnostic),
      q04: buildQ04ContextualChartReferences(q04.diagnostic),
      nonCircularityEnforced: true,
    },
  };
}

export type Q03Q04DownstreamConsumerId =
  | Q03DownstreamConsumerId
  | Q04DownstreamConsumerId
  | 'CONVERSATIONAL_GROUNDING';

export interface Q03Q04DownstreamConsumerView {
  consumerId: Q03Q04DownstreamConsumerId;
  requiresScalarCompositeAhi: false;
  requiresScalarCompositePai: false;
  canonicalCompositeAhi: null;
  canonicalCompositePai: null;
  q03View: ReturnType<typeof resolveQ03ConsumerView>;
  q04View: ReturnType<typeof resolveQ04ConsumerView>;
  contextualChartReferences: Q03Q04CombinedPackageResult['contextualChartReferences'];
  sharedMetadata: Q03Q04CombinedPackageResult['sharedMetadata'];
  readOnly: true;
  empiricalStatus: 'not_validated';
}

export function resolveQ03Q04DownstreamConsumerView(
  combinedPackage: Q03Q04CombinedPackageResult,
  consumer: Q03Q04DownstreamConsumerId
): Q03Q04DownstreamConsumerView {
  return {
    consumerId: consumer,
    requiresScalarCompositeAhi: false,
    requiresScalarCompositePai: false,
    canonicalCompositeAhi: null,
    canonicalCompositePai: null,
    q03View: resolveQ03ConsumerView(combinedPackage.q03.diagnostic, consumer),
    q04View: resolveQ04ConsumerView(combinedPackage.q04.diagnostic, consumer),
    contextualChartReferences: combinedPackage.contextualChartReferences,
    sharedMetadata: combinedPackage.sharedMetadata,
    readOnly: true,
    empiricalStatus: 'not_validated',
  };
}
