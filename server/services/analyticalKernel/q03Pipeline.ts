/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — Q03 Pipeline & 3-Tier Representation
 * Orchestrates Q03 AHI evaluation, 3-tier view compression (expanded_forensic <= normalized_canonical <= focused_consumption),
 * all 15 Q03 customer-facing product projections (§62), and downstream retrieval handoff interfaces.
 *
 * Pure TypeScript / Web-standard (zero Node built-ins, Cloudflare Workers safe).
 * Zero LLM calls, zero live API calls, zero DB writes, zero upstream mutation.
 */

import type { AnalyticalKernelK01ToK07Bundle } from './k05k07Pipeline';
import { isKernelInvariantChecksEnabled } from './lineage';
import type { Q02FullDiagnosticOutput } from './q02Pipeline';
import type { Q01MeasurementState } from './q01Types';
import {
  evaluateQ03FoundationalHealthPhase2 as evaluateQ03PipelineCombined,
  type EvaluateQ03PipelineOptions,
} from './q03ResilienceAndFingerprints';
import {
  Q03_AHI_IMD_ID,
  Q03_DIMENSION_IDS,
  Q03_DIMENSION_TO_VECTOR_SYMBOL,
  type Q03BackendProductProjections,
  type Q03DimensionId,
  type Q03DownstreamConsumerId,
  type Q03FingerprintPropositionId,
  type Q03FocusedConsumptionProfile,
  type Q03FullDiagnosticOutput,
  type Q03NormalizedCanonicalProfile,
  type Q03VectorKey,
} from './q03Types';
import type { PropagatedTrustLevel } from './types';

export { evaluateQ03PipelineCombined, type EvaluateQ03PipelineOptions };

const VALID_USAGE_TIERS = new Set([
  'diagnostic',
  'experimental',
  'analytical',
  'consumer',
  'empirically_supported',
]);

export function validateQ03PipelineInputs(
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle,
  q02Output: Q02FullDiagnosticOutput,
  options: EvaluateQ03PipelineOptions = {}
): void {
  if (
    !k01ToK07Bundle ||
    typeof k01ToK07Bundle.sourceInputFingerprint !== 'string' ||
    !k01ToK07Bundle.k01Repository
  ) {
    throw new Error('Q03 Validation Error: k01ToK07Bundle is missing required K01-K07 structure.');
  }
  if (
    !q02Output ||
    typeof q02Output.sourceInputFingerprint !== 'string' ||
    !q02Output.expandedForensic?.planetaryHealthProfiles
  ) {
    throw new Error('Q03 Validation Error: q02Output is missing required Q02 diagnostic structure.');
  }
  if (
    options.angularUncertaintyEnvelopeDeg !== undefined &&
    options.angularUncertaintyEnvelopeDeg !== null
  ) {
    const u = options.angularUncertaintyEnvelopeDeg;
    if (typeof u !== 'number' || !Number.isFinite(u) || u < 0 || u > 30) {
      throw new Error(
        `Q03 Validation Error: angularUncertaintyEnvelopeDeg must be a finite number in [0, 30] deg (received ${String(u)}).`
      );
    }
  }
  if (options.usagePolicyTier !== undefined && !VALID_USAGE_TIERS.has(options.usagePolicyTier)) {
    throw new Error(
      `Q03 Validation Error: unsupported usagePolicyTier "${String(options.usagePolicyTier)}".`
    );
  }
}

export interface Q03PipelineExecutionResult {
  diagnostic: Q03FullDiagnosticOutput;
  projections: Q03BackendProductProjections;
  threeTierViews: {
    expandedForensic: Q03FullDiagnosticOutput;
    normalizedCanonical: Q03NormalizedCanonicalProfile;
    focusedConsumption: Q03FocusedConsumptionProfile;
  };
  byteSizes: {
    expandedForensicBytes: number;
    normalizedCanonicalBytes: number;
    focusedConsumptionBytes: number;
  };
  invariantPassed: boolean;
}

export function evaluateQ03FoundationalHealth(
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle,
  q02Output: Q02FullDiagnosticOutput,
  options: EvaluateQ03PipelineOptions = {}
): Q03FullDiagnosticOutput {
  validateQ03PipelineInputs(k01ToK07Bundle, q02Output, options);
  return evaluateQ03PipelineCombined(k01ToK07Bundle, q02Output, options);
}

export function executeQ03Pipeline(
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle,
  q02Output: Q02FullDiagnosticOutput,
  options: EvaluateQ03PipelineOptions = {}
): Q03PipelineExecutionResult {
  const diagnostic = evaluateQ03FoundationalHealth(k01ToK07Bundle, q02Output, options);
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
      ? (null as unknown as Q03PipelineExecutionResult['threeTierViews'])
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

export function getQ03Dimension(
  diagnostic: Q03FullDiagnosticOutput,
  dimensionId: Q03DimensionId
) {
  const fsp = diagnostic.expandedForensic.foundationalStructuralProfile;
  switch (dimensionId) {
    case 'AH-D01':
      return fsp.ascendantPositionalCondition;
    case 'AH-D02':
      return fsp.lagneshIdentityAndHealthRefs;
    case 'AH-D03':
      return fsp.firstHouseStructuralCondition;
    case 'AH-D04':
      return fsp.ascendantLagneshAlignment;
    case 'AH-D05':
      return { kendra: fsp.kendraNetwork, trikona: fsp.trikonaNetwork };
    case 'AH-D06':
      return fsp.dependencyArchitecture;
    case 'AH-D07':
      return fsp.divisionalFoundation;
    case 'AH-D08':
      return fsp.resilienceAndAlternativePathways;
    default:
      return null;
  }
}

export function getQ03ReferenceFrame(
  diagnostic: Q03FullDiagnosticOutput,
  frame: 'chandra' | 'surya'
) {
  const fsp = diagnostic.expandedForensic.foundationalStructuralProfile;
  return frame === 'chandra' ? fsp.moonReferenceFoundation : fsp.sunReferenceFoundation;
}

export interface Q03ContextualChartReferenceRecord {
  referenceId: string;
  dimensionId: Q03DimensionId;
  vectorSymbol: Q03VectorKey;
  claimScope: 'ascendant_foundational';
  measurementState: Q01MeasurementState;
  trustCeiling: PropagatedTrustLevel;
  scalarValue: number | null;
  propositionIds: Q03FingerprintPropositionId[];
  evidenceIds: string[];
  limitations: string[];
  nonPredictiveNotice: string;
  deferredEngines: readonly ['Q07', 'Q08', 'K08', 'K09'];
}

export interface Q03ContextualChartReferenceBundle {
  chartVersion: string;
  indexId: typeof Q03_AHI_IMD_ID;
  canonicalCompositeAhi: null;
  activeFingerprintIds: Q03FingerprintPropositionId[];
  indeterminateFingerprintIds: Q03FingerprintPropositionId[];
  dependabilityCeiling: PropagatedTrustLevel;
  referencesByDimension: Record<Q03DimensionId, Q03ContextualChartReferenceRecord>;
  allEvidenceIds: string[];
  readyForConversationalGrounding: true;
  empiricalStatus: 'not_validated';
}

export function buildQ03ContextualChartReferences(
  diagnostic: Q03FullDiagnosticOutput
): Q03ContextualChartReferenceBundle {
  const fsp = diagnostic.expandedForensic.foundationalStructuralProfile;
  const chartVersion = fsp.subjectAndChartVersion.chartVersion;
  const activeSet = new Set(fsp.foundationalFingerprints.activePropositionIds);
  const allEvSet = new Set<string>();

  const evByDim: Record<Q03DimensionId, { evidenceIds: string[]; limitations: string[] }> = {
    'AH-D01': {
      evidenceIds: fsp.ascendantPositionalCondition.sourceEvidenceIds,
      limitations: fsp.ascendantPositionalCondition.limitations,
    },
    'AH-D02': {
      evidenceIds: fsp.lagneshIdentityAndHealthRefs.sourceEvidenceIds,
      limitations: fsp.lagneshIdentityAndHealthRefs.limitations,
    },
    'AH-D03': {
      evidenceIds: fsp.firstHouseStructuralCondition.sourceEvidenceIds,
      limitations: fsp.firstHouseStructuralCondition.limitations,
    },
    'AH-D04': {
      evidenceIds: fsp.ascendantLagneshAlignment.sourceEvidenceIds,
      limitations: fsp.ascendantLagneshAlignment.limitations,
    },
    'AH-D05': {
      evidenceIds: Array.from(
        new Set([
          ...fsp.kendraNetwork.flatMap((n) => n.dependencyRefs),
          ...fsp.trikonaNetwork.flatMap((n) => n.dependencyRefs),
        ])
      ),
      limitations: ['Foundational Kendra/Trikona network preserves H1 deduplication and shared governance.'],
    },
    'AH-D06': {
      evidenceIds: fsp.dependencyArchitecture.sourceEvidenceIds,
      limitations: fsp.dependencyArchitecture.limitations,
    },
    'AH-D07': {
      evidenceIds: fsp.divisionalFoundation.sourceEvidenceIds,
      limitations: fsp.divisionalFoundation.limitations,
    },
    'AH-D08': {
      evidenceIds: fsp.resilienceAndAlternativePathways.sourceEvidenceIds,
      limitations: fsp.resilienceAndAlternativePathways.limitations,
    },
  };

  const referencesByDimension = {} as Record<
    Q03DimensionId,
    Q03ContextualChartReferenceRecord
  >;

  for (const dimId of Q03_DIMENSION_IDS) {
    const vectorSymbol = Q03_DIMENSION_TO_VECTOR_SYMBOL[dimId];
    const vec = diagnostic.normalizedCanonical.dimensionVector[vectorSymbol];
    const meta = evByDim[dimId];
    for (const ev of meta.evidenceIds) {
      allEvSet.add(ev);
    }
    const matchingProps = fsp.foundationalFingerprints.entries
      .filter((entry) => activeSet.has(entry.propositionId))
      .map((entry) => entry.propositionId);

    referencesByDimension[dimId] = {
      referenceId: `q03ref:${chartVersion.slice(0, 12)}:${dimId}`,
      dimensionId: dimId,
      vectorSymbol,
      claimScope: 'ascendant_foundational',
      measurementState: vec.measurementState,
      trustCeiling: vec.trustCeiling,
      scalarValue: vec.scalarValue,
      propositionIds: matchingProps,
      evidenceIds: [...meta.evidenceIds],
      limitations: [...meta.limitations],
      nonPredictiveNotice:
        'Structural natal foundation citation only (not medical/longevity/predictive outcome).',
      deferredEngines: ['Q07', 'Q08', 'K08', 'K09'],
    };
  }

  return {
    chartVersion,
    indexId: Q03_AHI_IMD_ID,
    canonicalCompositeAhi: null,
    activeFingerprintIds: [...fsp.foundationalFingerprints.activePropositionIds],
    indeterminateFingerprintIds: [...fsp.foundationalFingerprints.indeterminatePropositionIds],
    dependabilityCeiling: diagnostic.normalizedCanonical.dependability.overallDependabilityCeiling,
    referencesByDimension,
    allEvidenceIds: Array.from(allEvSet),
    readyForConversationalGrounding: true,
    empiricalStatus: 'not_validated',
  };
}

export function resolveQ03ConsumerView(
  diagnostic: Q03FullDiagnosticOutput,
  consumer: Q03DownstreamConsumerId | 'CONVERSATIONAL_GROUNDING'
) {
  const fsp = diagnostic.expandedForensic.foundationalStructuralProfile;
  return {
    consumerId: consumer,
    targetScope: 'ascendant' as const,
    canonicalCompositeAhi: diagnostic.canonicalCompositeAhi,
    fingerprintPropositions: fsp.foundationalFingerprints?.activePropositionIds ?? [],
    dependability:
      fsp.dependabilityAndSensitivity.dependability.overallDependabilityCeiling ?? 'provisional',
    contextualReferences:
      consumer === 'CONVERSATIONAL_GROUNDING'
        ? buildQ03ContextualChartReferences(diagnostic)
        : undefined,
    readOnly: true,
  };
}
