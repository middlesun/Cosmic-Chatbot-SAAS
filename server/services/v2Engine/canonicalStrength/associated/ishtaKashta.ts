/**
 * Canonical Strength Calculation Engine — Phase 3 (S06): Ishta & Kashta Phala
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 * Independent of Shadbala total sum:
 *   - Consumes Uchcha Bala U_p in [0, 60] Virupas and dedicated Ishta/Kashta Cheshta C_p in [0, 60]
 *     (explicitly separated from Shadbala Cheshta per Issue #3).
 *   - Canonical formula (`ISHTA_KASHTA_GEOMETRIC_SQRT`):
 *       ishta  = sqrt(U_p * C_p)
 *       kashta = sqrt((60 - U_p) * (60 - C_p))
 *   - Never assumes I + K = 60, never clamps invalid domain values silently, never turns
 *     Ishta/Kashta into life-outcome probabilities or Planetary Health Indices.
 *   - Rahu, Ketu, and Ascendant receive strict `NOT_APPLICABLE`.
 */

import { getStrengthConvention } from '../conventionRegistry';
import { validateBoundedRange } from '../mathematicalPrimitives';
import type { CanonicalShadbalaCompilationResult } from '../shadbala/shadbalaCompiler';
import {
  aggregateMethodologicalVerification,
  buildBlockedShadbalaRecord,
  buildNonApplicableShadbalaRecord,
  createStrengthCalculationRecord,
  SHADBALA_EXCLUDED_NON_CLASSICAL_ENTITIES,
} from '../shadbala/recordHelper';
import {
  CLASSICAL_STRENGTH_PLANETS,
  type ClassicalStrengthPlanet,
  type StrengthCalculationRecord,
} from '../types';

export type IshtaKashtaConventionId =
  | 'ISHTA_KASHTA_GEOMETRIC_SQRT'
  | 'ISHTA_KASHTA_PARASHARA_HALF';

export interface IshtaKashtaOptions {
  conventionId?: IshtaKashtaConventionId;
  /**
   * Defaults to `'dedicated_ishta_kashta'` (Issue #3 separation). Passing `'shadbala_cheshta'`
   * explicitly reproduces how `CHESHTA_LUMINARY_ZERO_STRICT` collapses luminary Ishta Phala to 0.
   */
  cheshtaSourceMode?: 'dedicated_ishta_kashta' | 'shadbala_cheshta';
}

export interface PlanetIshtaKashtaValue {
  planet: ClassicalStrengthPlanet;
  uchchaBalaVirupas: number;
  cheshtaBalaUsedVirupas: number;
  cheshtaConventionUsed: string;
  ishtaVirupas: number;
  kashtaVirupas: number;
  ishtaPlusKashtaVirupas: number;
  sumEquals60: boolean;
  isProbabilityMetric: false;
  isPlanetaryHealthIndex: false;
}

export interface PlanetIshtaKashtaSummary {
  planet: ClassicalStrengthPlanet;
  value: PlanetIshtaKashtaValue | null;
  geometricComparison: { ishtaVirupas: number; kashtaVirupas: number } | null;
  parasharaAdditiveComparison: { ishtaVirupas: number; kashtaVirupas: number } | null;
  shadbalaCheshtaCollapseRisk: boolean;
  record: StrengthCalculationRecord<PlanetIshtaKashtaValue | null>;
}

export interface CanonicalIshtaKashtaResult {
  conventionId: IshtaKashtaConventionId;
  cheshtaSourceMode: 'dedicated_ishta_kashta' | 'shadbala_cheshta';
  byPlanet: Record<ClassicalStrengthPlanet, PlanetIshtaKashtaSummary>;
  excludedEntities: Record<
    (typeof SHADBALA_EXCLUDED_NON_CLASSICAL_ENTITIES)[number],
    StrengthCalculationRecord<null>
  >;
}

export function computeGeometricIshtaKashta(
  uchchaVirupas: number,
  cheshtaVirupas: number
): {
  uchchaVirupas: number;
  cheshtaVirupas: number;
  ishtaVirupas: number;
  kashtaVirupas: number;
  ishtaPlusKashtaVirupas: number;
  sumEquals60: boolean;
} {
  const u = validateBoundedRange(uchchaVirupas, 0, 60, 'uchchaVirupas');
  const c = validateBoundedRange(cheshtaVirupas, 0, 60, 'cheshtaVirupas');
  const ishtaVirupas = Math.sqrt(u * c);
  const kashtaVirupas = Math.sqrt((60 - u) * (60 - c));
  const ishtaPlusKashtaVirupas = ishtaVirupas + kashtaVirupas;
  return {
    uchchaVirupas: u,
    cheshtaVirupas: c,
    ishtaVirupas,
    kashtaVirupas,
    ishtaPlusKashtaVirupas,
    sumEquals60: Math.abs(ishtaPlusKashtaVirupas - 60) < 1e-9,
  };
}

export function computeParasharaAdditiveIshtaKashta(
  uchchaVirupas: number,
  cheshtaVirupas: number
): {
  uchchaVirupas: number;
  cheshtaVirupas: number;
  ishtaVirupas: number;
  kashtaVirupas: number;
  ishtaPlusKashtaVirupas: number;
  sumEquals60: true;
} {
  const u = validateBoundedRange(uchchaVirupas, 0, 60, 'uchchaVirupas');
  const c = validateBoundedRange(cheshtaVirupas, 0, 60, 'cheshtaVirupas');
  const ishtaVirupas = (u + c) / 2;
  const kashtaVirupas = 60 - ishtaVirupas;
  return {
    uchchaVirupas: u,
    cheshtaVirupas: c,
    ishtaVirupas,
    kashtaVirupas,
    ishtaPlusKashtaVirupas: 60,
    sumEquals60: true,
  };
}

export function computeIshtaKashtaPhala(
  shadbala: CanonicalShadbalaCompilationResult,
  options: IshtaKashtaOptions = {}
): CanonicalIshtaKashtaResult {
  const conventionId: IshtaKashtaConventionId =
    options.conventionId ?? 'ISHTA_KASHTA_GEOMETRIC_SQRT';
  const cheshtaSourceMode = options.cheshtaSourceMode ?? 'dedicated_ishta_kashta';
  const chartVersion = shadbala.chartFingerprint;

  const byPlanet = {} as Record<ClassicalStrengthPlanet, PlanetIshtaKashtaSummary>;

  for (const planet of CLASSICAL_STRENGTH_PLANETS) {
    const uchchaRec = shadbala.families.sthana.byPlanet[planet].uchcha;
    const cheshtaRec =
      cheshtaSourceMode === 'dedicated_ishta_kashta'
        ? shadbala.families.cheshta.byPlanetIshtaKashta[planet]
        : shadbala.families.cheshta.byPlanetShadbala[planet];

    const missingInputs = Array.from(
      new Set([...uchchaRec.missingInputs, ...cheshtaRec.missingInputs])
    );

    const uRaw = uchchaRec.rawResult;
    const cRaw = cheshtaRec.rawResult;

    const uValid =
      (uchchaRec.applicabilityStatus === 'COMPLETE' ||
        uchchaRec.applicabilityStatus === 'PROVISIONAL') &&
      typeof uRaw === 'number' &&
      Number.isFinite(uRaw) &&
      uRaw >= 0 &&
      uRaw <= 60;

    const cValid =
      (cheshtaRec.applicabilityStatus === 'COMPLETE' ||
        cheshtaRec.applicabilityStatus === 'PROVISIONAL') &&
      typeof cRaw === 'number' &&
      Number.isFinite(cRaw) &&
      cRaw >= 0 &&
      cRaw <= 60;

    if (!uValid || !cValid) {
      const domainErrorNotes: string[] = [];
      if (typeof uRaw === 'number' && (uRaw < 0 || uRaw > 60)) {
        domainErrorNotes.push(`Uchcha Bala (${uRaw}) violates [0, 60] Virupa domain.`);
      }
      if (typeof cRaw === 'number' && (cRaw < 0 || cRaw > 60)) {
        domainErrorNotes.push(`Cheshta Bala (${cRaw}) violates [0, 60] Virupa domain.`);
      }
      const reason =
        domainErrorNotes.length > 0
          ? `Ishta/Kashta Phala blocked for ${planet}: ${domainErrorNotes.join(' ')}`
          : `Ishta/Kashta Phala blocked for ${planet}: missing required [0,60] Uchcha or Cheshta input ([${missingInputs.join(', ')}]).`;

      const blockedRec = buildBlockedShadbalaRecord({
        chartVersion,
        entityId: planet,
        calculationFamily: 'ishta_kashta',
        componentId: 'ishta_kashta_phala',
        conventionId,
        mathematicalModelRef: 'geometric_sqrt_uchcha_cheshta',
        resolvedInputRefs: [],
        missingInputs: missingInputs.length > 0 ? missingInputs : ['uchchaBalaVirupas', 'cheshtaBalaVirupas'],
        reason,
        ruleRefs: ['K02_CAPACITY_ISHTA_KASHTA_BALANCE'],
        dependencyRefs: [uchchaRec.calculationId, cheshtaRec.calculationId],
        birthTimeSensitive: true,
        conventionSensitive: true,
      }) as StrengthCalculationRecord<PlanetIshtaKashtaValue | null>;

      byPlanet[planet] = {
        planet,
        value: null,
        geometricComparison: null,
        parasharaAdditiveComparison: null,
        shadbalaCheshtaCollapseRisk: false,
        record: blockedRec,
      };
      continue;
    }

    const uVal = uRaw as number;
    const cVal = cRaw as number;
    const geo = computeGeometricIshtaKashta(uVal, cVal);
    const para = computeParasharaAdditiveIshtaKashta(uVal, cVal);

    const active = conventionId === 'ISHTA_KASHTA_GEOMETRIC_SQRT' ? geo : para;
    const value: PlanetIshtaKashtaValue = {
      planet,
      uchchaBalaVirupas: uVal,
      cheshtaBalaUsedVirupas: cVal,
      cheshtaConventionUsed: cheshtaRec.conventionId,
      ishtaVirupas: active.ishtaVirupas,
      kashtaVirupas: active.kashtaVirupas,
      ishtaPlusKashtaVirupas: active.ishtaPlusKashtaVirupas,
      sumEquals60: active.sumEquals60,
      isProbabilityMetric: false,
      isPlanetaryHealthIndex: false,
    };

    const anyProvisional =
      uchchaRec.applicabilityStatus === 'PROVISIONAL' ||
      cheshtaRec.applicabilityStatus === 'PROVISIONAL';
    const shadbalaCheshtaVal = shadbala.families.cheshta.byPlanetShadbala[planet].rawResult;
    const shadbalaCheshtaCollapseRisk = shadbalaCheshtaVal === 0 && cVal > 0;

    const limitations = Array.from(
      new Set([
        ...uchchaRec.limitations,
        ...cheshtaRec.limitations,
        ...(planet === 'Sun' || planet === 'Moon'
          ? [
              `Issue #3 separation: Ishta/Kashta consumes dedicated luminary Cheshta (${cheshtaRec.conventionId}=${cVal.toFixed(2)}V), strictly isolated from Shadbala Cheshta (${shadbalaCheshtaVal ?? 'null'}V).`,
            ]
          : []),
      ])
    );

    const ownVer = getStrengthConvention(conventionId).verificationStatus;
    const inheritedIkMethodological = aggregateMethodologicalVerification(ownVer, [
      uchchaRec.methodologicalVerification,
      cheshtaRec.methodologicalVerification,
    ]);

    const record = createStrengthCalculationRecord<PlanetIshtaKashtaValue | null>({
      calculationId: `ishta_kashta:phala:${planet}:${conventionId}:${cheshtaSourceMode}`,
      chartVersion,
      entityType: 'planet',
      entityId: planet,
      calculationFamily: 'ishta_kashta',
      componentId: 'ishta_kashta_phala',
      conventionId,
      applicabilityStatus: anyProvisional ? 'PROVISIONAL' : 'COMPLETE',
      resolvedInputRefs: [uchchaRec.calculationId, cheshtaRec.calculationId],
      missingInputs: [],
      sourceEvidenceRefs: Array.from(
        new Set([...uchchaRec.sourceEvidenceRefs, ...cheshtaRec.sourceEvidenceRefs])
      ),
      mathematicalModelRef:
        conventionId === 'ISHTA_KASHTA_GEOMETRIC_SQRT'
          ? 'geometric_sqrt_uchcha_cheshta'
          : 'parashara_additive_half_ishta_kashta',
      ruleRefs: ['K02_CAPACITY_ISHTA_KASHTA_BALANCE'],
      intermediateValues: {
        uchchaBalaVirupas: uVal,
        cheshtaBalaUsedVirupas: cVal,
        cheshtaSourceMode,
        cheshtaConventionUsed: cheshtaRec.conventionId,
        shadbalaCheshtaVirupas: shadbalaCheshtaVal,
        inheritedMethodologicalVerification: inheritedIkMethodological,
        geometric: {
          ishtaVirupas: geo.ishtaVirupas,
          kashtaVirupas: geo.kashtaVirupas,
          sumVirupas: geo.ishtaPlusKashtaVirupas,
          sumEquals60: geo.sumEquals60,
        },
        parasharaAdditive: {
          ishtaVirupas: para.ishtaVirupas,
          kashtaVirupas: para.kashtaVirupas,
          sumVirupas: 60,
        },
        independentOfShadbalaTotalSum: true,
        isProbabilityMetric: false,
        isPlanetaryHealthIndex: false,
      },
      rawResult: value,
      resultUnit: 'virupas',
      displayPrecision: 2,
      computationalVerification: anyProvisional ? 'provisional' : 'verified_internal',
      methodologicalVerificationOverride: inheritedIkMethodological,
      sensitivity: {
        birthTimeSensitive: uchchaRec.sensitivity.birthTimeSensitive || cheshtaRec.sensitivity.birthTimeSensitive,
        sandhiOrBoundaryRisk: uchchaRec.sensitivity.sandhiOrBoundaryRisk || cheshtaRec.sensitivity.sandhiOrBoundaryRisk,
        conventionSensitive: true,
        uncertaintySources: Array.from(
          new Set([
            ...uchchaRec.sensitivity.uncertaintySources,
            ...cheshtaRec.sensitivity.uncertaintySources,
            'methodological_variation',
          ])
        ),
        notes: limitations,
      },
      limitations,
      dependencyRefs: [uchchaRec.calculationId, cheshtaRec.calculationId],
    });

    byPlanet[planet] = {
      planet,
      value,
      geometricComparison: {
        ishtaVirupas: geo.ishtaVirupas,
        kashtaVirupas: geo.kashtaVirupas,
      },
      parasharaAdditiveComparison: {
        ishtaVirupas: para.ishtaVirupas,
        kashtaVirupas: para.kashtaVirupas,
      },
      shadbalaCheshtaCollapseRisk,
      record,
    };
  }

  const excludedEntities = {} as CanonicalIshtaKashtaResult['excludedEntities'];
  for (const entity of SHADBALA_EXCLUDED_NON_CLASSICAL_ENTITIES) {
    excludedEntities[entity] = buildNonApplicableShadbalaRecord({
      chartVersion,
      entityId: entity,
      calculationFamily: 'ishta_kashta',
      componentId: 'ishta_kashta_phala',
      conventionId,
      mathematicalModelRef: 'geometric_sqrt_uchcha_cheshta',
    });
  }

  return {
    conventionId,
    cheshtaSourceMode,
    byPlanet,
    excludedEntities,
  };
}
