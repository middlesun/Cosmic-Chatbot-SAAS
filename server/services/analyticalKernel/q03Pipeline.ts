/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — Q03 Pipeline & 3-Tier Representation
 * Orchestrates Q03 AHI evaluation, 3-tier view compression (expanded_forensic <= normalized_canonical <= focused_consumption),
 * all 15 Q03 customer-facing product projections (§62), and downstream retrieval handoff interfaces.
 *
 * Pure TypeScript / Web-standard (zero Node built-ins, Cloudflare Workers safe).
 * Zero LLM calls, zero live API calls, zero DB writes, zero upstream mutation.
 */

import type { AnalyticalKernelK01ToK07Bundle } from './k05k07Pipeline';
import type { Q02FullDiagnosticOutput } from './q02Pipeline';
import {
  evaluateQ03FoundationalHealthPhase2 as evaluateQ03PipelineCombined,
  type EvaluateQ03PipelineOptions,
} from './q03ResilienceAndFingerprints';
import type {
  Q03BackendProductProjections,
  Q03FocusedConsumptionProfile,
  Q03FullDiagnosticOutput,
  Q03NormalizedCanonicalProfile,
} from './q03Types';

export { evaluateQ03PipelineCombined, type EvaluateQ03PipelineOptions };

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

export function executeQ03Pipeline(
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle,
  q02Output: Q02FullDiagnosticOutput,
  options: EvaluateQ03PipelineOptions = {}
): Q03PipelineExecutionResult {
  const diagnostic = evaluateQ03PipelineCombined(k01ToK07Bundle, q02Output, options);
  const projections = diagnostic.expandedForensic.backendProjections;
  const expandedForensic = diagnostic;
  const normalizedCanonical = diagnostic.normalizedCanonical;
  const focusedConsumption = diagnostic.focusedConsumption;

  const enc = new TextEncoder();
  const efBytes = enc.encode(JSON.stringify(expandedForensic)).length;
  const ncBytes = enc.encode(JSON.stringify(normalizedCanonical)).length;
  const fcBytes = enc.encode(JSON.stringify(focusedConsumption)).length;

  // Invariant: bytes(focused_consumption) <= bytes(normalized_canonical) <= bytes(expanded_forensic)
  const invariantPassed = fcBytes <= ncBytes && ncBytes <= efBytes;

  return {
    diagnostic,
    projections,
    threeTierViews: {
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
  dimensionId: 'AH-D01' | 'AH-D02' | 'AH-D03' | 'AH-D04' | 'AH-D05' | 'AH-D06' | 'AH-D07' | 'AH-D08'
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

export function resolveQ03ConsumerView(
  diagnostic: Q03FullDiagnosticOutput,
  consumer: 'Q05' | 'Q06' | 'Q07' | 'Q08' | 'K08' | 'K09' | 'K10' | 'CONVERSATIONAL_GROUNDING'
) {
  return {
    consumerId: consumer,
    targetScope: 'ascendant' as const,
    canonicalCompositeAhi: diagnostic.canonicalCompositeAhi,
    fingerprintPropositions: diagnostic.expandedForensic.foundationalStructuralProfile.foundationalFingerprints?.activePropositionIds ?? [],
    dependability: diagnostic.expandedForensic.foundationalStructuralProfile.dependabilityAndSensitivity.dependability.overallTrustLevel ?? 'provisional',
    readOnly: true,
  };
}
