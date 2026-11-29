/**
 * Canonical Strength Calculation Engine — Phase 3 (S05): Bhavabala Compiler
 *
 * Pure TypeScript / Web-standard orchestration (zero Node built-ins; Cloudflare Workers safe).
 * Computes Bhavabala = Bhavadhipati Bala (BAB) + Bhava Dig Bala (BDB) + Bhava Drishti Bala (BDrB)
 * under an explicitly resolved `HouseGeometryContract` per house 1..12:
 *   - Strict completeness guard: if ANY of BAB, BDB, or BDrB is missing/blocked/partial,
 *     `totalVirupas` is strictly `null` and status is `PARTIALLY_CALCULATED` or `BLOCKED_MISSING_INPUT`.
 *   - Never silently falls back to provider Shadbala or averages Sripati vs AstroWay Placidus midpoints.
 *   - Carries explicit disclaimer that Bhavabala is NOT a House Health Index or outcome score.
 */

import type { CanonicalShadbalaCompilationResult } from '../shadbala/shadbalaCompiler';
import { virupaToRupa } from '../mathematicalPrimitives';
import {
  aggregateMethodologicalVerification,
  createStrengthCalculationRecord,
  isMethodologicallyEligibleForCanonicalPrimary,
} from '../shadbala/recordHelper';
import {
  CANONICAL_STRENGTH_SCHEMA_VERSION,
  CLASSICAL_STRENGTH_HOUSES,
  type ClassicalStrengthHouse,
  type ClassicalStrengthPlanet,
  type NormalizedStrengthInputBundle,
  type StrengthApplicabilityStatus,
  type StrengthCalculationRecord,
} from '../types';
import { computeBhavadhipatiBala, type BhavadhipatiBalaResult } from './bhavadhipatiBala';
import { computeBhavaDigBala, type BhavaDigBalaResult } from './bhavaDigBala';
import {
  computeBhavaDrishtiBala,
  type BhavaDrishtiBalaResult,
  type BhavaDrishtiOptions,
} from './bhavaDrishtiBala';
import {
  resolveAllHouseGeometrySystems,
  type HouseGeometryContract,
  type HouseGeometryResolutionResult,
  type HouseGeometrySystemId,
} from './houseReferenceResolver';

export const BHAVABALA_NON_HEALTH_INDEX_DISCLAIMER =
  'Bhavabala measures classical Parashari/Sripati structural house strength (BAB + BDB + BDrB in Virupas/Rupas) and is STRICTLY NOT a House Health Index (HHI), psychological rating, or life-event probability.' as const;

export interface BhavabalaCompilerOptions {
  houseSystem?: HouseGeometrySystemId;
  drishti?: BhavaDrishtiOptions;
  computeAstroWayPlacidusMidpointComparison?: boolean;
}

export interface HouseCanonicalBhavabalaSummary {
  houseNumber: ClassicalStrengthHouse;
  houseSystem: HouseGeometrySystemId;
  houseSign: string | null;
  houseLord: ClassicalStrengthPlanet | null;
  bhavaMadhyaDeg: number | null;
  applicabilityStatus: StrengthApplicabilityStatus;
  totalVirupas: number | null;
  totalRupas: number | null;
  knownComponentSubtotalVirupas: number | null;
  knownComponentSubtotalRupas: number | null;
  missingOrBlockedComponents: string[];
  components: {
    bhavadhipatiVirupas: number | null;
    bhavaDigVirupas: number | null;
    bhavaDrishtiVirupas: number | null;
  };
  isHouseHealthIndex: false;
  classicalBoundaryDisclaimer: typeof BHAVABALA_NON_HEALTH_INDEX_DISCLAIMER;
  totalVirupasRecord: StrengthCalculationRecord<number | null>;
}

export interface BhavabalaSystemCompilation {
  houseSystem: HouseGeometrySystemId;
  conventionId: string;
  bhavadhipati: BhavadhipatiBalaResult;
  bhavaDig: BhavaDigBalaResult;
  bhavaDrishti: BhavaDrishtiBalaResult;
  byHouse: Record<ClassicalStrengthHouse, HouseCanonicalBhavabalaSummary>;
}

export interface CanonicalBhavabalaCompilationResult {
  schemaVersion: typeof CANONICAL_STRENGTH_SCHEMA_VERSION;
  chartFingerprint: string;
  canonicalHouseSystem: HouseGeometrySystemId;
  houseGeometry: HouseGeometryResolutionResult;
  canonical: BhavabalaSystemCompilation;
  astroWayPlacidusMidpointComparison: BhavabalaSystemCompilation | null;
  sripatiVsAstroWayHouse1Swing: {
    sripatiBhavadhipatiLord: ClassicalStrengthPlanet | null;
    sripatiBhavadhipatiVirupas: number | null;
    astroWayBhavadhipatiLord: ClassicalStrengthPlanet | null;
    astroWayBhavadhipatiVirupas: number | null;
    bhavadhipatiSwingVirupas: number | null;
    totalSwingVirupas: number | null;
    note: string;
  } | null;
  isHouseHealthIndex: false;
  classicalBoundaryDisclaimer: typeof BHAVABALA_NON_HEALTH_INDEX_DISCLAIMER;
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

function compileBhavabalaForSystem(params: {
  bundle: NormalizedStrengthInputBundle;
  houseSystem: HouseGeometrySystemId;
  houseContracts: Record<ClassicalStrengthHouse, HouseGeometryContract>;
  shadbala: CanonicalShadbalaCompilationResult;
  drishtiOptions?: BhavaDrishtiOptions;
}): BhavabalaSystemCompilation {
  const { bundle, houseSystem, houseContracts, shadbala, drishtiOptions } = params;
  const totalConventionId =
    houseSystem === 'placidus_midpoint_astroway'
      ? 'BHAVABALA_PLACIDUS_MIDPOINT_ASTROWAY'
      : 'BHAVABALA_SRIPATI_MADHYA';

  const bhavadhipati = computeBhavadhipatiBala({
    bundle,
    houseContracts,
    shadbala,
  });
  const bhavaDig = computeBhavaDigBala({
    bundle,
    houseContracts,
  });
  const bhavaDrishti = computeBhavaDrishtiBala({
    bundle,
    houseContracts,
    options: drishtiOptions,
  });

  const byHouse = {} as Record<ClassicalStrengthHouse, HouseCanonicalBhavabalaSummary>;

  for (const h of CLASSICAL_STRENGTH_HOUSES) {
    const contract = houseContracts[h];
    const houseEntityId = `H${h}`;

    const parts: Array<{
      key: string;
      rec: StrengthCalculationRecord<number | null>;
    }> = [
      { key: 'bhavadhipati', rec: bhavadhipati.byHouse[h] },
      { key: 'bhavaDig', rec: bhavaDig.byHouse[h] },
      { key: 'bhavaDrishti', rec: bhavaDrishti.byHouse[h] },
    ];

    const resolved = parts.filter((p) => isResolvedNumericRecord(p.rec));
    const missingOrBlockedComponents = parts
      .filter((p) => !isResolvedNumericRecord(p.rec))
      .map((p) => p.key);
    const all3Complete = missingOrBlockedComponents.length === 0;
    const anyProvisional = parts.some((p) => p.rec.applicabilityStatus === 'PROVISIONAL');

    const knownSubtotalVirupas =
      resolved.length > 0
        ? resolved.reduce((acc, p) => acc + (p.rec.rawResult as number), 0)
        : null;
    const knownSubtotalRupas =
      knownSubtotalVirupas !== null ? virupaToRupa(knownSubtotalVirupas) : null;

    const totalVirupas = all3Complete ? knownSubtotalVirupas : null;
    const totalRupas = totalVirupas !== null ? virupaToRupa(totalVirupas) : null;

    const status: StrengthApplicabilityStatus = all3Complete
      ? anyProvisional
        ? 'PROVISIONAL'
        : 'COMPLETE'
      : resolved.length > 0
      ? 'PARTIALLY_CALCULATED'
      : 'BLOCKED_MISSING_INPUT';

    const baseHouseMethodological =
      houseSystem === 'placidus_midpoint_astroway'
        ? 'provider_convention'
        : 'classical_standard';
    const inheritedBhavaMethodological = aggregateMethodologicalVerification(
      baseHouseMethodological,
      [contract.verificationStatus, ...parts.map((p) => p.rec.methodologicalVerification)]
    );
    const methodologicalCaveat = !isMethodologicallyEligibleForCanonicalPrimary(
      inheritedBhavaMethodological
    )
      ? [
          `${houseEntityId} (${houseSystem}) Bhavabala inherits methodologicalVerification=${inheritedBhavaMethodological} from lord/house convention; numerical total is ${status} but cannot assume unprovisional analytical authority.`,
        ]
      : [];

    const sourceEvidenceRefs = Array.from(
      new Set([
        ...contract.sourceEvidenceRefs,
        ...parts.flatMap((p) => p.rec.sourceEvidenceRefs),
      ])
    );

    const limitations = Array.from(
      new Set([
        ...(!all3Complete
          ? [
              `Bhavabala incomplete for ${houseEntityId} (${houseSystem}): missing/blocked [${missingOrBlockedComponents.join(', ')}]. totalVirupas=null; partial subtotal (${knownSubtotalVirupas?.toFixed(2) ?? 'null'}V) never promoted to COMPLETE.`,
            ]
          : []),
        ...methodologicalCaveat,
        ...parts.flatMap((p) => p.rec.limitations),
      ])
    );

    const totalVirupasRecord = createStrengthCalculationRecord<number | null>({
      calculationId: `bhavabala:total:${houseEntityId}:${houseSystem}:${totalConventionId}`,
      chartVersion: bundle.chartFingerprint,
      entityType: 'house',
      entityId: houseEntityId,
      label: `House ${h}`,
      calculationFamily: 'bhavabala',
      componentId: 'bhavabala_total',
      conventionId: totalConventionId,
      applicabilityStatus: status,
      resolvedInputRefs: resolved.map((p) => p.rec.calculationId),
      missingInputs: Array.from(new Set(parts.flatMap((p) => p.rec.missingInputs))),
      sourceEvidenceRefs,
      mathematicalModelRef: 'bhavabala_bab_bdb_bdrb_sum',
      ruleRefs: ['K02_HOUSE_STRENGTH_BHAVABALA'],
      intermediateValues: {
        houseNumber: h,
        houseSystem,
        houseSign: contract.houseSign,
        houseLord: contract.houseLord,
        bhavaMadhyaDeg: contract.bhavaMadhya,
        bhavadhipatiVirupas: bhavadhipati.byHouse[h].rawResult,
        bhavaDigVirupas: bhavaDig.byHouse[h].rawResult,
        bhavaDrishtiVirupas: bhavaDrishti.byHouse[h].rawResult,
        knownComponentSubtotalVirupas: knownSubtotalVirupas,
        knownComponentSubtotalRupas: knownSubtotalRupas,
        missingOrBlockedComponents,
        inheritedMethodologicalVerification: inheritedBhavaMethodological,
        isHouseHealthIndex: false,
        classicalBoundaryDisclaimer: BHAVABALA_NON_HEALTH_INDEX_DISCLAIMER,
      },
      rawResult: totalVirupas,
      resultUnit: 'virupas',
      displayPrecision: 2,
      computationalVerification: all3Complete
        ? anyProvisional
          ? 'provisional'
          : 'verified_internal'
        : 'blocked',
      methodologicalVerificationOverride: inheritedBhavaMethodological,
      sensitivity: {
        birthTimeSensitive: true,
        sandhiOrBoundaryRisk: parts.some((p) => p.rec.sensitivity.sandhiOrBoundaryRisk),
        conventionSensitive: true,
        uncertaintySources: Array.from(
          new Set(parts.flatMap((p) => p.rec.sensitivity.uncertaintySources))
        ),
        notes: limitations,
      },
      limitations,
      dependencyRefs: parts.map((p) => p.rec.calculationId),
    });

    byHouse[h] = {
      houseNumber: h,
      houseSystem,
      houseSign: contract.houseSign,
      houseLord: contract.houseLord,
      bhavaMadhyaDeg: contract.bhavaMadhya,
      applicabilityStatus: status,
      totalVirupas,
      totalRupas,
      knownComponentSubtotalVirupas: knownSubtotalVirupas,
      knownComponentSubtotalRupas: knownSubtotalRupas,
      missingOrBlockedComponents,
      components: {
        bhavadhipatiVirupas: bhavadhipati.byHouse[h].rawResult,
        bhavaDigVirupas: bhavaDig.byHouse[h].rawResult,
        bhavaDrishtiVirupas: bhavaDrishti.byHouse[h].rawResult,
      },
      isHouseHealthIndex: false,
      classicalBoundaryDisclaimer: BHAVABALA_NON_HEALTH_INDEX_DISCLAIMER,
      totalVirupasRecord,
    };
  }

  return {
    houseSystem,
    conventionId: totalConventionId,
    bhavadhipati,
    bhavaDig,
    bhavaDrishti,
    byHouse,
  };
}

export function compileCanonicalBhavabala(params: {
  shadbala: CanonicalShadbalaCompilationResult;
  options?: BhavabalaCompilerOptions;
}): CanonicalBhavabalaCompilationResult {
  const { shadbala, options = {} } = params;
  const bundle = shadbala.inputBundle;
  const canonicalHouseSystem: HouseGeometrySystemId = options.houseSystem ?? 'sripati_bhava';
  const houseGeometry = resolveAllHouseGeometrySystems(bundle, canonicalHouseSystem);

  const canonical = compileBhavabalaForSystem({
    bundle,
    houseSystem: canonicalHouseSystem,
    houseContracts: houseGeometry.bySystem[canonicalHouseSystem].houses,
    shadbala,
    drishtiOptions: options.drishti,
  });

  const computeAstroWayComparison =
    options.computeAstroWayPlacidusMidpointComparison ?? true;

  const astroWayPlacidusMidpointComparison = computeAstroWayComparison
    ? compileBhavabalaForSystem({
        bundle,
        houseSystem: 'placidus_midpoint_astroway',
        houseContracts: houseGeometry.bySystem.placidus_midpoint_astroway.houses,
        shadbala,
        drishtiOptions: options.drishti,
      })
    : null;

  let sripatiVsAstroWayHouse1Swing: CanonicalBhavabalaCompilationResult['sripatiVsAstroWayHouse1Swing'] =
    null;

  if (astroWayPlacidusMidpointComparison) {
    const sH1 = houseGeometry.bySystem.sripati_bhava.applicabilityStatus === 'COMPLETE'
      ? (canonicalHouseSystem === 'sripati_bhava'
          ? canonical.byHouse[1]
          : compileBhavabalaForSystem({
              bundle,
              houseSystem: 'sripati_bhava',
              houseContracts: houseGeometry.bySystem.sripati_bhava.houses,
              shadbala,
              drishtiOptions: options.drishti,
            }).byHouse[1])
      : null;
    const aH1 = astroWayPlacidusMidpointComparison.byHouse[1];
    const sBab = sH1?.components.bhavadhipatiVirupas ?? null;
    const aBab = aH1?.components.bhavadhipatiVirupas ?? null;
    const sTot = sH1?.totalVirupas ?? null;
    const aTot = aH1?.totalVirupas ?? null;
    const babSwing = sBab !== null && aBab !== null ? Math.abs(sBab - aBab) : null;
    const totSwing = sTot !== null && aTot !== null ? Math.abs(sTot - aTot) : null;

    sripatiVsAstroWayHouse1Swing = {
      sripatiBhavadhipatiLord: sH1?.houseLord ?? null,
      sripatiBhavadhipatiVirupas: sBab,
      astroWayBhavadhipatiLord: aH1?.houseLord ?? null,
      astroWayBhavadhipatiVirupas: aBab,
      bhavadhipatiSwingVirupas: babSwing,
      totalSwingVirupas: totSwing,
      note:
        babSwing !== null
          ? `Issue #1 & #6 H1 Bhavadhipati swing = ${babSwing.toFixed(2)}V (${sH1?.houseLord} ${sBab?.toFixed(2)}V under Sripati vs ${aH1?.houseLord} ${aBab?.toFixed(2)}V under AstroWay Placidus midpoint).`
          : 'Sripati vs AstroWay H1 swing unavailable due to blocked upstream Shadbala or house geometry.',
    };
  }

  return {
    schemaVersion: CANONICAL_STRENGTH_SCHEMA_VERSION,
    chartFingerprint: bundle.chartFingerprint,
    canonicalHouseSystem,
    houseGeometry,
    canonical,
    astroWayPlacidusMidpointComparison,
    sripatiVsAstroWayHouse1Swing,
    isHouseHealthIndex: false,
    classicalBoundaryDisclaimer: BHAVABALA_NON_HEALTH_INDEX_DISCLAIMER,
  };
}
