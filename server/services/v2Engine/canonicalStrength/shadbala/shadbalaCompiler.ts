/**
 * Canonical Strength Calculation Engine — Phase 2: Complete 6-Family Shadbala Compiler (S04)
 *
 * Pure TypeScript / Web-standard orchestration (zero Node built-ins; Cloudflare Workers safe).
 * Aggregates Sthana + Dig + Kala + Cheshta + Naisargika + Drik for the 7 classical planets ONLY:
 *   - Resolves pre-Yuddha totals -> Yuddha planetary war transfer without double-counting
 *   - Returns `totalVirupas: null` + explicit `knownComponentSubtotalVirupas` whenever ANY family
 *     or subcomponent is blocked/partial (partial subtotals NEVER masquerade as COMPLETE)
 *   - Emits strict `NOT_APPLICABLE` records for Rahu, Ketu, and Ascendant
 */

import { resolveCanonicalStrengthInputs, type StrengthInputSource } from '../inputResolver';
import { virupaToRupa } from '../mathematicalPrimitives';
import {
  CANONICAL_STRENGTH_SCHEMA_VERSION,
  CLASSICAL_STRENGTH_PLANETS,
  type ClassicalStrengthPlanet,
  type NormalizedStrengthInputBundle,
  type StrengthApplicabilityStatus,
  type StrengthCalculationRecord,
} from '../types';
import { computeCheshtaBala, type CheshtaBalaFamilyResult, type CheshtaBalaOptions } from './cheshtaBala';
import { computeDigBala, type DigBalaFamilyResult, type DigBalaOptions } from './digBala';
import { computeDrikBala, type DrikBalaFamilyResult, type DrikBalaOptions } from './drikBala';
import { computeKalaBala, type KalaBalaFamilyResult, type KalaBalaOptions } from './kalaBala';
import { computeNaisargikaBala, type NaisargikaBalaFamilyResult } from './naisargikaBala';
import {
  aggregateMethodologicalVerification,
  buildNonApplicableShadbalaRecord,
  createStrengthCalculationRecord,
  isMethodologicallyEligibleForCanonicalPrimary,
  SHADBALA_EXCLUDED_NON_CLASSICAL_ENTITIES,
} from './recordHelper';
import { computeSthanaBala, type SthanaBalaFamilyResult, type SthanaBalaOptions } from './sthanaBala';

export interface CanonicalShadbalaCompilerOptions {
  sthana?: SthanaBalaOptions;
  dig?: DigBalaOptions;
  kala?: Omit<KalaBalaOptions, 'preliminaryShadbalaWithoutYuddha'>;
  cheshta?: CheshtaBalaOptions;
  drik?: DrikBalaOptions;
}

export interface PlanetCanonicalShadbalaSummary {
  planet: ClassicalStrengthPlanet;
  applicabilityStatus: StrengthApplicabilityStatus;
  totalVirupas: number | null;
  totalRupas: number | null;
  knownComponentSubtotalVirupas: number | null;
  knownComponentSubtotalRupas: number | null;
  missingOrBlockedFamilies: string[];
  components: {
    sthanaVirupas: number | null;
    digVirupas: number | null;
    kalaVirupas: number | null;
    cheshtaShadbalaVirupas: number | null;
    cheshtaIshtaKashtaVirupas: number | null;
    naisargikaVirupas: number;
    drikVirupas: number | null;
  };
  totalVirupasRecord: StrengthCalculationRecord<number | null>;
  totalRupasRecord: StrengthCalculationRecord<number | null>;
}

export interface CanonicalShadbalaCompilationResult {
  schemaVersion: typeof CANONICAL_STRENGTH_SCHEMA_VERSION;
  chartFingerprint: string;
  inputBundle: NormalizedStrengthInputBundle;
  families: {
    sthana: SthanaBalaFamilyResult;
    dig: DigBalaFamilyResult;
    kala: KalaBalaFamilyResult;
    cheshta: CheshtaBalaFamilyResult;
    naisargika: NaisargikaBalaFamilyResult;
    drik: DrikBalaFamilyResult;
  };
  byPlanet: Record<ClassicalStrengthPlanet, PlanetCanonicalShadbalaSummary>;
  excludedEntities: Record<
    (typeof SHADBALA_EXCLUDED_NON_CLASSICAL_ENTITIES)[number],
    StrengthCalculationRecord<null>
  >;
}

function isNormalizedBundle(
  input: NormalizedStrengthInputBundle | StrengthInputSource
): input is NormalizedStrengthInputBundle {
  return (
    typeof input === 'object' &&
    input !== null &&
    'schemaVersion' in input &&
    input.schemaVersion === CANONICAL_STRENGTH_SCHEMA_VERSION &&
    'availabilityByComponent' in input
  );
}

function isResolvedNumericRecord(
  rec: StrengthCalculationRecord<number | null>
): rec is StrengthCalculationRecord<number> {
  return (
    (rec.applicabilityStatus === 'COMPLETE' || rec.applicabilityStatus === 'PROVISIONAL') &&
    typeof rec.rawResult === 'number' &&
    Number.isFinite(rec.rawResult)
  );
}

export function compileCanonicalShadbala(
  sourceOrBundle: NormalizedStrengthInputBundle | StrengthInputSource,
  options: CanonicalShadbalaCompilerOptions = {}
): CanonicalShadbalaCompilationResult {
  const bundle = isNormalizedBundle(sourceOrBundle)
    ? sourceOrBundle
    : resolveCanonicalStrengthInputs(sourceOrBundle);

  const sthana = computeSthanaBala(bundle, options.sthana);
  const dig = computeDigBala(bundle, options.dig);
  const kalaPreliminary = computeKalaBala(bundle, options.kala);
  const cheshta = computeCheshtaBala(bundle, options.cheshta);
  const naisargika = computeNaisargikaBala(bundle);
  const drik = computeDrikBala(bundle, options.drik);

  // Compute preliminary pre-Yuddha Shadbala totals for any war pair resolution
  const preliminaryWithoutYuddha: Partial<Record<ClassicalStrengthPlanet, number | null>> = {};
  for (const planet of CLASSICAL_STRENGTH_PLANETS) {
    const preRecords = [
      sthana.byPlanet[planet].total,
      dig.byPlanet[planet],
      kalaPreliminary.byPlanet[planet].totalWithoutYuddha,
      cheshta.byPlanetShadbala[planet],
      naisargika.byPlanet[planet],
      drik.byPlanet[planet],
    ];
    if (preRecords.every(isResolvedNumericRecord)) {
      preliminaryWithoutYuddha[planet] = preRecords.reduce((acc, r) => acc + r.rawResult, 0);
    } else {
      preliminaryWithoutYuddha[planet] = null;
    }
  }

  // Resolve final Kala Bala including any <= 1.0° Yuddha transfer if triggered
  const kala =
    kalaPreliminary.planetaryWarsDetected.length > 0
      ? computeKalaBala(bundle, {
          ...options.kala,
          preliminaryShadbalaWithoutYuddha: preliminaryWithoutYuddha,
        })
      : kalaPreliminary;

  const byPlanet = {} as Record<ClassicalStrengthPlanet, PlanetCanonicalShadbalaSummary>;

  for (const planet of CLASSICAL_STRENGTH_PLANETS) {
    const familyEntries: Array<{
      familyKey: string;
      rec: StrengthCalculationRecord<number | null>;
    }> = [
      { familyKey: 'sthana', rec: sthana.byPlanet[planet].total },
      { familyKey: 'dig', rec: dig.byPlanet[planet] },
      { familyKey: 'kala', rec: kala.byPlanet[planet].total },
      { familyKey: 'cheshta', rec: cheshta.byPlanetShadbala[planet] },
      { familyKey: 'naisargika', rec: naisargika.byPlanet[planet] },
      { familyKey: 'drik', rec: drik.byPlanet[planet] },
    ];

    const resolved = familyEntries.filter((f) => isResolvedNumericRecord(f.rec));
    const missingOrBlockedFamilies = familyEntries
      .filter((f) => !isResolvedNumericRecord(f.rec))
      .map((f) => f.familyKey);
    const all6Complete = missingOrBlockedFamilies.length === 0;
    const anyProvisional = resolved.some((f) => f.rec.applicabilityStatus === 'PROVISIONAL');

    const knownSubtotalVirupas =
      resolved.length > 0
        ? resolved.reduce((acc, f) => acc + (f.rec.rawResult as number), 0)
        : null;
    const knownSubtotalRupas =
      knownSubtotalVirupas !== null ? virupaToRupa(knownSubtotalVirupas) : null;

    const totalVirupas = all6Complete ? knownSubtotalVirupas : null;
    const totalRupas = totalVirupas !== null ? virupaToRupa(totalVirupas) : null;

    const status: StrengthApplicabilityStatus = all6Complete
      ? anyProvisional
        ? 'PROVISIONAL'
        : 'COMPLETE'
      : resolved.length > 0
      ? 'PARTIALLY_CALCULATED'
      : 'BLOCKED_MISSING_INPUT';

    const inheritedMethodological = aggregateMethodologicalVerification(
      'classical_standard',
      familyEntries.map((f) => f.rec.methodologicalVerification)
    );
    const methodologicalCaveat = !isMethodologicallyEligibleForCanonicalPrimary(inheritedMethodological)
      ? [
          `${planet} Shadbala relies on disputed/provisional family convention (methodologicalVerification=${inheritedMethodological}); numerical computation is ${status}, but total cannot silently assume unprovisional analytical authority.`,
        ]
      : [];

    const sharedIntermediate = {
      sthanaVirupas: sthana.byPlanet[planet].total.rawResult,
      digVirupas: dig.byPlanet[planet].rawResult,
      kalaVirupas: kala.byPlanet[planet].total.rawResult,
      cheshtaShadbalaVirupas: cheshta.byPlanetShadbala[planet].rawResult,
      cheshtaIshtaKashtaVirupas: cheshta.byPlanetIshtaKashta[planet].rawResult,
      naisargikaVirupas: naisargika.byPlanet[planet].rawResult,
      drikVirupas: drik.byPlanet[planet].rawResult,
      knownComponentSubtotalVirupas: knownSubtotalVirupas,
      knownComponentSubtotalRupas: knownSubtotalRupas,
      missingOrBlockedFamilies,
      inheritedMethodologicalVerification: inheritedMethodological,
      activeConventions: {
        sthana: sthana.conventions,
        dig: dig.conventionId,
        kala: kala.conventions,
        cheshta: cheshta.conventions,
        naisargika: naisargika.conventionId,
        drik: drik.conventionId,
      },
    };

    const sharedLimitations = Array.from(
      new Set([
        ...(all6Complete
          ? []
          : [
              `Shadbala incomplete for ${planet}: missing/blocked [${missingOrBlockedFamilies.join(', ')}]. rawResult is strictly null; partial subtotal (${knownSubtotalVirupas !== null ? knownSubtotalVirupas.toFixed(2) : 'N/A'}V) is never promoted to COMPLETE.`,
            ]),
        ...methodologicalCaveat,
        ...familyEntries.flatMap((f) => f.rec.limitations),
      ])
    );

    const sharedSensitivity = {
      birthTimeSensitive: familyEntries.some((f) => f.rec.sensitivity.birthTimeSensitive),
      sandhiOrBoundaryRisk: familyEntries.some((f) => f.rec.sensitivity.sandhiOrBoundaryRisk),
      conventionSensitive: true,
      uncertaintySources: Array.from(
        new Set(familyEntries.flatMap((f) => f.rec.sensitivity.uncertaintySources))
      ),
      notes: all6Complete
        ? [...methodologicalCaveat]
        : [
            `PARTIALLY_CALCULATED Shadbala (${resolved.length}/6 families): totalVirupas=null, knownComponentSubtotalVirupas=${knownSubtotalVirupas?.toFixed(2) ?? 'null'}.`,
            ...methodologicalCaveat,
          ],
    };

    const totalVirupasRecord = createStrengthCalculationRecord<number | null>({
      calculationId: `shadbala_total:virupas:${planet}:SHADBALA_SIX_BALA_AGGREGATE_BPHS`,
      chartVersion: bundle.chartFingerprint,
      entityType: 'planet',
      entityId: planet,
      calculationFamily: 'shadbala_total',
      componentId: 'shadbala_total_virupas',
      conventionId: 'SHADBALA_SIX_BALA_AGGREGATE_BPHS',
      applicabilityStatus: status,
      resolvedInputRefs: resolved.map((f) => f.rec.calculationId),
      missingInputs: familyEntries.flatMap((f) => f.rec.missingInputs),
      sourceEvidenceRefs: familyEntries.flatMap((f) => f.rec.sourceEvidenceRefs),
      mathematicalModelRef: 'bphs_shadbala_6_family_sum',
      intermediateValues: sharedIntermediate,
      rawResult: totalVirupas,
      resultUnit: 'virupas',
      displayPrecision: 2,
      computationalVerification: all6Complete
        ? anyProvisional
          ? 'provisional'
          : 'verified_internal'
        : 'blocked',
      methodologicalVerificationOverride: inheritedMethodological,
      sensitivity: sharedSensitivity,
      limitations: sharedLimitations,
      dependencyRefs: familyEntries.map((f) => f.rec.calculationId),
    });

    const totalRupasRecord = createStrengthCalculationRecord<number | null>({
      calculationId: `shadbala_total:rupas:${planet}:SHADBALA_SIX_BALA_AGGREGATE_BPHS`,
      chartVersion: bundle.chartFingerprint,
      entityType: 'planet',
      entityId: planet,
      calculationFamily: 'shadbala_total',
      componentId: 'shadbala_total_rupas',
      conventionId: 'SHADBALA_SIX_BALA_AGGREGATE_BPHS',
      applicabilityStatus: status,
      resolvedInputRefs: [totalVirupasRecord.calculationId],
      missingInputs: totalVirupasRecord.missingInputs,
      sourceEvidenceRefs: totalVirupasRecord.sourceEvidenceRefs,
      mathematicalModelRef: 'virupa_to_rupa_unit',
      intermediateValues: sharedIntermediate,
      rawResult: totalRupas,
      resultUnit: 'rupas',
      displayPrecision: 2,
      computationalVerification: totalVirupasRecord.computationalVerification,
      methodologicalVerificationOverride: inheritedMethodological,
      sensitivity: sharedSensitivity,
      limitations: sharedLimitations,
      dependencyRefs: [totalVirupasRecord.calculationId],
    });

    byPlanet[planet] = {
      planet,
      applicabilityStatus: status,
      totalVirupas,
      totalRupas,
      knownComponentSubtotalVirupas: knownSubtotalVirupas,
      knownComponentSubtotalRupas: knownSubtotalRupas,
      missingOrBlockedFamilies,
      components: {
        sthanaVirupas: sthana.byPlanet[planet].total.rawResult,
        digVirupas: dig.byPlanet[planet].rawResult,
        kalaVirupas: kala.byPlanet[planet].total.rawResult,
        cheshtaShadbalaVirupas: cheshta.byPlanetShadbala[planet].rawResult,
        cheshtaIshtaKashtaVirupas: cheshta.byPlanetIshtaKashta[planet].rawResult,
        naisargikaVirupas: naisargika.byPlanet[planet].rawResult,
        drikVirupas: drik.byPlanet[planet].rawResult,
      },
      totalVirupasRecord,
      totalRupasRecord,
    };
  }

  const excludedEntities = {} as CanonicalShadbalaCompilationResult['excludedEntities'];
  for (const entity of SHADBALA_EXCLUDED_NON_CLASSICAL_ENTITIES) {
    excludedEntities[entity] = buildNonApplicableShadbalaRecord({
      chartVersion: bundle.chartFingerprint,
      entityId: entity,
      calculationFamily: 'shadbala_total',
      componentId: 'shadbala_total_virupas',
      conventionId: 'SHADBALA_SIX_BALA_AGGREGATE_BPHS',
      mathematicalModelRef: 'bphs_shadbala_6_family_sum',
    });
  }

  return {
    schemaVersion: CANONICAL_STRENGTH_SCHEMA_VERSION,
    chartFingerprint: bundle.chartFingerprint,
    inputBundle: bundle,
    families: {
      sthana,
      dig,
      kala,
      cheshta,
      naisargika,
      drik,
    },
    byPlanet,
    excludedEntities,
  };
}
