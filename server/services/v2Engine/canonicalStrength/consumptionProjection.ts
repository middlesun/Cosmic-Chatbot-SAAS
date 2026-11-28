/**
 * Canonical Strength Calculation Engine — Phase 3 (S07): 3-Tier Consumption Projections
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 * Emits 3 strictly separated representation tiers aligned with K03/K04 payload governance:
 *   1. `normalized_canonical`: Single deduplicated map of `StrengthCalculationRecord` keyed by
 *      `calculationId` + ID reference indexes per planet & house (zero record duplication).
 *   2. `expanded_diagnostic`: Full forensic traces, methodological variant diffs, multi-convention
 *      comparisons, house geometry reconciliation, and selective uncertainty profiles (for Admin / audit).
 *   3. `focused_consumption`: Minimal downstream scalar strength & status summary for K03/K04 &
 *      analytical consumers, carrying record ID references only (zero inline trace trees or raw matrices).
 */

import type { CanonicalIshtaKashtaResult } from './associated/ishtaKashta';
import {
  MINIMUM_STRENGTH_SEMANTIC_DISCLAIMER,
  type CanonicalMinimumStrengthResult,
} from './associated/minimumStrength';
import {
  BHAVABALA_NON_HEALTH_INDEX_DISCLAIMER,
  type CanonicalBhavabalaCompilationResult,
} from './bhavabala/bhavabalaCompiler';
import type { HouseGeometrySystemId } from './bhavabala/houseReferenceResolver';
import type {
  CanonicalStrengthDiagnosticsBundle,
  ChartUncertaintySummary,
  StrengthTraceNode,
  StrengthVariantDiff,
} from './calculationTrace';
import type { CanonicalShadbalaCompilationResult } from './shadbala/shadbalaCompiler';
import {
  CANONICAL_STRENGTH_SCHEMA_VERSION,
  CLASSICAL_STRENGTH_HOUSES,
  CLASSICAL_STRENGTH_PLANETS,
  type ClassicalStrengthHouse,
  type ClassicalStrengthPlanet,
  type StrengthApplicabilityStatus,
  type StrengthCalculationRecord,
  type StrengthEmpiricalStatus,
} from './types';

export interface NormalizedCanonicalStrengthTier {
  tier: 'normalized_canonical';
  schemaVersion: typeof CANONICAL_STRENGTH_SCHEMA_VERSION;
  chartFingerprint: string;
  canonicalHouseSystem: HouseGeometrySystemId;
  empiricalStatus: StrengthEmpiricalStatus;
  /**
   * Store every StrengthCalculationRecord exactly once keyed by `calculationId`.
   */
  recordsById: Record<string, StrengthCalculationRecord<unknown>>;
  planetRecordRefs: Record<
    ClassicalStrengthPlanet,
    {
      shadbalaTotalVirupasId: string;
      shadbalaTotalRupasId: string;
      familyIds: {
        sthanaTotal: string;
        sthanaSubcomponents: [string, string, string, string, string];
        dig: string;
        kalaTotal: string;
        kalaSubcomponents: [string, string, string, string, string, string, string, string, string];
        cheshtaShadbala: string;
        cheshtaIshtaKashta: string;
        naisargika: string;
        drik: string;
      };
      ishtaKashtaId: string;
      minimumStrengthId: string;
    }
  >;
  houseRecordRefs: Record<
    ClassicalStrengthHouse,
    {
      houseGeometryContractId: string;
      bhavabalaTotalId: string;
      bhavadhipatiId: string;
      bhavaDigId: string;
      bhavaDrishtiId: string;
    }
  >;
  excludedEntityRecordIds: string[];
}

export interface ExpandedDiagnosticStrengthTier {
  tier: 'expanded_diagnostic';
  schemaVersion: typeof CANONICAL_STRENGTH_SCHEMA_VERSION;
  chartFingerprint: string;
  empiricalStatus: StrengthEmpiricalStatus;
  boundariesAndDisclaimers: {
    shadbalaNotPlanetaryHealthIndex: true;
    bhavabalaDisclaimer: typeof BHAVABALA_NON_HEALTH_INDEX_DISCLAIMER;
    minimumStrengthDisclaimer: typeof MINIMUM_STRENGTH_SEMANTIC_DISCLAIMER;
    averagedAcrossConventions: false;
  };
  shadbalaTracesByPlanet: Record<ClassicalStrengthPlanet, StrengthTraceNode>;
  bhavabalaTracesByHouse: Record<ClassicalStrengthHouse, StrengthTraceNode>;
  ishtaKashtaTracesByPlanet: Record<ClassicalStrengthPlanet, StrengthTraceNode>;
  minimumStrengthTracesByPlanet: Record<ClassicalStrengthPlanet, StrengthTraceNode>;
  forensicBreakdownsById: Record<string, Record<string, unknown>>;
  variantDiffs: StrengthVariantDiff[];
  houseGeometryReconciliation: CanonicalBhavabalaCompilationResult['houseGeometry']['reconciliation'];
  houseGeometryBySystem: CanonicalBhavabalaCompilationResult['houseGeometry']['bySystem'];
  astroWayBhavabalaComparison: CanonicalBhavabalaCompilationResult['astroWayPlacidusMidpointComparison'];
  sripatiVsAstroWayHouse1Swing: CanonicalBhavabalaCompilationResult['sripatiVsAstroWayHouse1Swing'];
  uncertainty: ChartUncertaintySummary;
}

export interface FocusedPlanetStrengthSummary {
  planet: ClassicalStrengthPlanet;
  applicabilityStatus: StrengthApplicabilityStatus;
  shadbalaTotalVirupas: number | null;
  shadbalaTotalRupas: number | null;
  knownComponentSubtotalVirupas: number | null;
  missingOrBlockedFamilies: string[];
  requiredRupas: number;
  ratioToMinimum: number | null;
  meetsMinimumThreshold: boolean | null;
  ishtaVirupas: number | null;
  kashtaVirupas: number | null;
  shadbalaRecordRef: string;
  ishtaKashtaRecordRef: string;
  minimumStrengthRecordRef: string;
}

export interface FocusedHouseStrengthSummary {
  houseNumber: ClassicalStrengthHouse;
  houseSystem: HouseGeometrySystemId;
  houseSign: string | null;
  houseLord: ClassicalStrengthPlanet | null;
  applicabilityStatus: StrengthApplicabilityStatus;
  bhavabalaTotalVirupas: number | null;
  bhavabalaTotalRupas: number | null;
  knownComponentSubtotalVirupas: number | null;
  missingOrBlockedComponents: string[];
  bhavabalaRecordRef: string;
  houseGeometryRef: string;
}

export interface FocusedConsumptionStrengthTier {
  tier: 'focused_consumption';
  schemaVersion: typeof CANONICAL_STRENGTH_SCHEMA_VERSION;
  chartFingerprint: string;
  canonicalHouseSystem: HouseGeometrySystemId;
  empiricalStatus: StrengthEmpiricalStatus;
  isPlanetaryHealthIndex: false;
  isHouseHealthIndex: false;
  planetStrengths: Record<ClassicalStrengthPlanet, FocusedPlanetStrengthSummary>;
  houseStrengths: Record<ClassicalStrengthHouse, FocusedHouseStrengthSummary>;
  excludedNonClassicalEntities: {
    Rahu: 'NOT_APPLICABLE';
    Ketu: 'NOT_APPLICABLE';
    Ascendant: 'NOT_APPLICABLE';
  };
}

export interface CanonicalStrengthTierProjections {
  normalized_canonical: NormalizedCanonicalStrengthTier;
  expanded_diagnostic: ExpandedDiagnosticStrengthTier;
  focused_consumption: FocusedConsumptionStrengthTier;
}

const FORENSIC_INTERMEDIATE_KEYS = new Set([
  'pairwiseContributions',
  'naturalPolarityByPlanet',
  'perVargaBreakdown',
  'allSolarEventsConsidered',
  'activeConventions',
  'variantComparisons',
]);

export function buildCanonicalStrengthTierProjections(params: {
  shadbala: CanonicalShadbalaCompilationResult;
  bhavabala: CanonicalBhavabalaCompilationResult;
  ishtaKashta: CanonicalIshtaKashtaResult;
  minimumStrength: CanonicalMinimumStrengthResult;
  diagnostics: CanonicalStrengthDiagnosticsBundle;
}): CanonicalStrengthTierProjections {
  const { shadbala, bhavabala, ishtaKashta, minimumStrength, diagnostics } = params;
  const chartFingerprint = shadbala.chartFingerprint;
  const recordsById: Record<string, StrengthCalculationRecord<unknown>> = {};
  const forensicBreakdownsById: Record<string, Record<string, unknown>> = {};

  const putRecord = (rec: StrengthCalculationRecord<unknown>): string => {
    if (!Object.prototype.hasOwnProperty.call(recordsById, rec.calculationId)) {
      const compactIntermediate: Record<string, unknown> = {};
      const extractedForensic: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(rec.intermediateValues ?? {})) {
        if (FORENSIC_INTERMEDIATE_KEYS.has(k)) {
          extractedForensic[k] = v;
        } else {
          compactIntermediate[k] = v;
        }
      }
      if (Object.keys(extractedForensic).length > 0) {
        forensicBreakdownsById[rec.calculationId] = extractedForensic;
      }
      recordsById[rec.calculationId] = {
        ...rec,
        intermediateValues: compactIntermediate,
      };
    }
    return rec.calculationId;
  };

  const planetRecordRefs = {} as NormalizedCanonicalStrengthTier['planetRecordRefs'];
  const planetStrengths = {} as Record<ClassicalStrengthPlanet, FocusedPlanetStrengthSummary>;

  for (const planet of CLASSICAL_STRENGTH_PLANETS) {
    const pSum = shadbala.byPlanet[planet];
    const st = shadbala.families.sthana.byPlanet[planet];
    const dg = shadbala.families.dig.byPlanet[planet];
    const kl = shadbala.families.kala.byPlanet[planet];
    const chShad = shadbala.families.cheshta.byPlanetShadbala[planet];
    const chIk = shadbala.families.cheshta.byPlanetIshtaKashta[planet];
    const ns = shadbala.families.naisargika.byPlanet[planet];
    const dr = shadbala.families.drik.byPlanet[planet];
    const ik = ishtaKashta.byPlanet[planet];
    const ms = minimumStrength.byPlanet[planet];

    const shadbalaTotalVirupasId = putRecord(pSum.totalVirupasRecord);
    const shadbalaTotalRupasId = putRecord(pSum.totalRupasRecord);
    const ishtaKashtaId = putRecord(ik.record);
    const minimumStrengthId = putRecord(ms.record);

    planetRecordRefs[planet] = {
      shadbalaTotalVirupasId,
      shadbalaTotalRupasId,
      familyIds: {
        sthanaTotal: putRecord(st.total),
        sthanaSubcomponents: [
          putRecord(st.uchcha),
          putRecord(st.saptavargaja),
          putRecord(st.ojayugma),
          putRecord(st.kendradi),
          putRecord(st.drekkana),
        ],
        dig: putRecord(dg),
        kalaTotal: putRecord(kl.total),
        kalaSubcomponents: [
          putRecord(kl.natonnata),
          putRecord(kl.paksha),
          putRecord(kl.tribhaga),
          putRecord(kl.abda),
          putRecord(kl.masa),
          putRecord(kl.vara),
          putRecord(kl.hora),
          putRecord(kl.ayana),
          putRecord(kl.yuddha),
        ],
        cheshtaShadbala: putRecord(chShad),
        cheshtaIshtaKashta: putRecord(chIk),
        naisargika: putRecord(ns),
        drik: putRecord(dr),
      },
      ishtaKashtaId,
      minimumStrengthId,
    };

    planetStrengths[planet] = {
      planet,
      applicabilityStatus: pSum.applicabilityStatus,
      shadbalaTotalVirupas: pSum.totalVirupas,
      shadbalaTotalRupas: pSum.totalRupas,
      knownComponentSubtotalVirupas: pSum.knownComponentSubtotalVirupas,
      missingOrBlockedFamilies: [...pSum.missingOrBlockedFamilies],
      requiredRupas: minimumStrength.thresholdsTableRupas[planet],
      ratioToMinimum: ms.evaluation?.ratio ?? null,
      meetsMinimumThreshold: ms.evaluation?.meetsThreshold ?? null,
      ishtaVirupas: ik.value?.ishtaVirupas ?? null,
      kashtaVirupas: ik.value?.kashtaVirupas ?? null,
      shadbalaRecordRef: shadbalaTotalVirupasId,
      ishtaKashtaRecordRef: ishtaKashtaId,
      minimumStrengthRecordRef: minimumStrengthId,
    };
  }

  const excludedEntityRecordIds: string[] = [];
  for (const entity of ['Rahu', 'Ketu', 'Ascendant'] as const) {
    excludedEntityRecordIds.push(putRecord(shadbala.excludedEntities[entity]));
    excludedEntityRecordIds.push(putRecord(ishtaKashta.excludedEntities[entity]));
    excludedEntityRecordIds.push(putRecord(minimumStrength.excludedEntities[entity]));
  }

  const houseRecordRefs = {} as NormalizedCanonicalStrengthTier['houseRecordRefs'];
  const houseStrengths = {} as Record<ClassicalStrengthHouse, FocusedHouseStrengthSummary>;
  const activeHouseSystem = bhavabala.canonicalHouseSystem;
  const activeGeometry = bhavabala.houseGeometry.bySystem[activeHouseSystem];

  for (const h of CLASSICAL_STRENGTH_HOUSES) {
    const hSum = bhavabala.canonical.byHouse[h];
    const houseGeometryContractId = putRecord(activeGeometry.contractRecords[h]);
    const bhavabalaTotalId = putRecord(hSum.totalVirupasRecord);
    const bhavadhipatiId = putRecord(bhavabala.canonical.bhavadhipati.byHouse[h]);
    const bhavaDigId = putRecord(bhavabala.canonical.bhavaDig.byHouse[h]);
    const bhavaDrishtiId = putRecord(bhavabala.canonical.bhavaDrishti.byHouse[h]);

    houseRecordRefs[h] = {
      houseGeometryContractId,
      bhavabalaTotalId,
      bhavadhipatiId,
      bhavaDigId,
      bhavaDrishtiId,
    };

    houseStrengths[h] = {
      houseNumber: h,
      houseSystem: activeHouseSystem,
      houseSign: hSum.houseSign,
      houseLord: hSum.houseLord,
      applicabilityStatus: hSum.applicabilityStatus,
      bhavabalaTotalVirupas: hSum.totalVirupas,
      bhavabalaTotalRupas: hSum.totalRupas,
      knownComponentSubtotalVirupas: hSum.knownComponentSubtotalVirupas,
      missingOrBlockedComponents: [...hSum.missingOrBlockedComponents],
      bhavabalaRecordRef: bhavabalaTotalId,
      houseGeometryRef: houseGeometryContractId,
    };
  }

  return {
    normalized_canonical: {
      tier: 'normalized_canonical',
      schemaVersion: CANONICAL_STRENGTH_SCHEMA_VERSION,
      chartFingerprint,
      canonicalHouseSystem: activeHouseSystem,
      empiricalStatus: 'not_validated',
      recordsById,
      planetRecordRefs,
      houseRecordRefs,
      excludedEntityRecordIds,
    },
    expanded_diagnostic: {
      tier: 'expanded_diagnostic',
      schemaVersion: CANONICAL_STRENGTH_SCHEMA_VERSION,
      chartFingerprint,
      empiricalStatus: 'not_validated',
      boundariesAndDisclaimers: {
        shadbalaNotPlanetaryHealthIndex: true,
        bhavabalaDisclaimer: BHAVABALA_NON_HEALTH_INDEX_DISCLAIMER,
        minimumStrengthDisclaimer: MINIMUM_STRENGTH_SEMANTIC_DISCLAIMER,
        averagedAcrossConventions: false,
      },
      shadbalaTracesByPlanet: diagnostics.shadbalaTracesByPlanet,
      bhavabalaTracesByHouse: diagnostics.bhavabalaTracesByHouse,
      ishtaKashtaTracesByPlanet: diagnostics.ishtaKashtaTracesByPlanet,
      minimumStrengthTracesByPlanet: diagnostics.minimumStrengthTracesByPlanet,
      forensicBreakdownsById,
      variantDiffs: diagnostics.variantDiffs,
      houseGeometryReconciliation: bhavabala.houseGeometry.reconciliation,
      houseGeometryBySystem: bhavabala.houseGeometry.bySystem,
      astroWayBhavabalaComparison: bhavabala.astroWayPlacidusMidpointComparison,
      sripatiVsAstroWayHouse1Swing: bhavabala.sripatiVsAstroWayHouse1Swing,
      uncertainty: diagnostics.uncertainty,
    },
    focused_consumption: {
      tier: 'focused_consumption',
      schemaVersion: CANONICAL_STRENGTH_SCHEMA_VERSION,
      chartFingerprint,
      canonicalHouseSystem: activeHouseSystem,
      empiricalStatus: 'not_validated',
      isPlanetaryHealthIndex: false,
      isHouseHealthIndex: false,
      planetStrengths,
      houseStrengths,
      excludedNonClassicalEntities: {
        Rahu: 'NOT_APPLICABLE',
        Ketu: 'NOT_APPLICABLE',
        Ascendant: 'NOT_APPLICABLE',
      },
    },
  };
}
