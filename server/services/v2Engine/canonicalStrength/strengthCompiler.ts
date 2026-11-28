/**
 * Canonical Strength Calculation Engine — Master Phase 3 Entry Point (`strengthCompiler.ts`)
 *
 * Pure TypeScript / Web-standard orchestration (zero Node built-ins; Cloudflare Workers safe).
 * End-to-end deterministic pipeline:
 *   1. Resolve canonical inputs & availability (`resolveCanonicalStrengthInputs`)
 *   2. Compute 6-family Shadbala (`compileCanonicalShadbala`)
 *   3. Reconcile HouseGeometryContracts & compile Bhavabala (`compileCanonicalBhavabala`)
 *   4. Compute independent geometric Ishta & Kashta Phala (`computeIshtaKashtaPhala`)
 *   5. Evaluate Minimum Shadbala Rupa Thresholds (`evaluateCanonicalMinimumStrength`)
 *   6. Build hierarchical Traces, non-averaged Variant Diffs & Selective Uncertainty
 *   7. Emit 3-Tier Projections (`normalized_canonical`, `expanded_diagnostic`, `focused_consumption`)
 */

import {
  computeIshtaKashtaPhala,
  type CanonicalIshtaKashtaResult,
  type IshtaKashtaOptions,
} from './associated/ishtaKashta';
import {
  evaluateCanonicalMinimumStrength,
  type CanonicalMinimumStrengthResult,
  type MinimumStrengthConventionId,
} from './associated/minimumStrength';
import {
  compileCanonicalBhavabala,
  type BhavabalaCompilerOptions,
  type CanonicalBhavabalaCompilationResult,
} from './bhavabala/bhavabalaCompiler';
import {
  buildCanonicalStrengthDiagnostics,
  type CanonicalStrengthDiagnosticsBundle,
} from './calculationTrace';
import {
  buildCanonicalStrengthTierProjections,
  type CanonicalStrengthTierProjections,
} from './consumptionProjection';
import type { StrengthInputSource } from './inputResolver';
import {
  compileCanonicalShadbala,
  type CanonicalShadbalaCompilationResult,
  type CanonicalShadbalaCompilerOptions,
} from './shadbala/shadbalaCompiler';
import {
  CANONICAL_STRENGTH_SCHEMA_VERSION,
  type NormalizedStrengthInputBundle,
  type StrengthEmpiricalStatus,
} from './types';

export interface CanonicalStrengthEngineOptions {
  shadbala?: CanonicalShadbalaCompilerOptions;
  bhavabala?: BhavabalaCompilerOptions;
  ishtaKashta?: IshtaKashtaOptions;
  minimumStrengthConventionId?: MinimumStrengthConventionId;
}

export interface CanonicalStrengthEngineResult {
  schemaVersion: typeof CANONICAL_STRENGTH_SCHEMA_VERSION;
  chartFingerprint: string;
  empiricalStatus: StrengthEmpiricalStatus;
  inputBundle: NormalizedStrengthInputBundle;
  shadbala: CanonicalShadbalaCompilationResult;
  bhavabala: CanonicalBhavabalaCompilationResult;
  ishtaKashta: CanonicalIshtaKashtaResult;
  minimumStrength: CanonicalMinimumStrengthResult;
  diagnostics: CanonicalStrengthDiagnosticsBundle;
  tiers: CanonicalStrengthTierProjections;
}

export function compileCanonicalStrengthEngine(
  sourceOrBundle: NormalizedStrengthInputBundle | StrengthInputSource,
  options: CanonicalStrengthEngineOptions = {}
): CanonicalStrengthEngineResult {
  const shadbala = compileCanonicalShadbala(sourceOrBundle, options.shadbala);
  const bhavabala = compileCanonicalBhavabala({
    shadbala,
    options: options.bhavabala,
  });
  const ishtaKashta = computeIshtaKashtaPhala(shadbala, options.ishtaKashta);
  const minimumStrength = evaluateCanonicalMinimumStrength(shadbala, {
    conventionId: options.minimumStrengthConventionId,
  });
  const diagnostics = buildCanonicalStrengthDiagnostics({
    shadbala,
    bhavabala,
    ishtaKashta,
    minimumStrength,
  });
  const tiers = buildCanonicalStrengthTierProjections({
    shadbala,
    bhavabala,
    ishtaKashta,
    minimumStrength,
    diagnostics,
  });

  return {
    schemaVersion: CANONICAL_STRENGTH_SCHEMA_VERSION,
    chartFingerprint: shadbala.chartFingerprint,
    empiricalStatus: 'not_validated',
    inputBundle: shadbala.inputBundle,
    shadbala,
    bhavabala,
    ishtaKashta,
    minimumStrength,
    diagnostics,
    tiers,
  };
}
