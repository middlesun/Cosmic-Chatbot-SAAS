/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — Q04 Pipeline & 3-Tier Representation
 * Orchestrates Q04 PAI evaluation, 3-tier view compression (expanded_forensic <= normalized_canonical <= focused_consumption),
 * all 17 Q04 customer-facing product projections (§128), and downstream retrieval handoff interfaces.
 *
 * Pure TypeScript / Web-standard (zero Node built-ins, Cloudflare Workers safe).
 * Zero LLM calls, zero live API calls, zero DB writes, zero upstream mutation.
 */

import type { AnalyticalKernelK01ToK07Bundle } from './k05k07Pipeline';
import type { Q02FullDiagnosticOutput } from './q02Pipeline';
import type { PlanetaryStateSubjectName } from './types';
import {
  evaluateQ04PlanetaryAuthorityEngine as evaluateQ04PipelineCombined,
  type EvaluateQ04PipelineOptions,
} from './q04ComparisonAndFingerprints';
import type {
  Q04BackendProductProjections,
  Q04FocusedConsumptionProfile,
  Q04FullDiagnosticOutput,
  Q04NormalizedCanonicalProfile,
} from './q04Types';

export { evaluateQ04PipelineCombined, type EvaluateQ04PipelineOptions };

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

export function executeQ04Pipeline(
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle,
  q02Output: Q02FullDiagnosticOutput,
  options: EvaluateQ04PipelineOptions = {}
): Q04PipelineExecutionResult {
  const diagnostic = evaluateQ04PipelineCombined(k01ToK07Bundle, q02Output, options);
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
  return diagnostic.expandedForensic.influenceFootprints[planet as keyof typeof diagnostic.expandedForensic.influenceFootprints] ?? null;
}

export function resolveQ04ConsumerView(
  diagnostic: Q04FullDiagnosticOutput,
  consumer: 'Q05' | 'Q06' | 'Q07' | 'Q08' | 'K08' | 'K09' | 'K10' | 'CONVERSATIONAL_GROUNDING'
) {
  return {
    consumerId: consumer,
    targetScope: 'planet' as const,
    canonicalCompositePai: diagnostic.canonicalCompositePai,
    authorityDistribution: diagnostic.expandedForensic.authorityDistribution,
    fingerprintPropositions: diagnostic.expandedForensic.authorityFingerprints?.activePropositionIds ?? [],
    readOnly: true,
  };
}
