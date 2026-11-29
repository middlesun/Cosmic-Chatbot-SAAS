/**
 * Canonical Strength Calculation Engine — Phase 2: 4. Cheshta Bala (Motional Strength)
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 * Key discipline:
 *   - Tara Grahas (Mars, Mercury, Jupiter, Venus, Saturn) use classical Cheshta Kendra
 *     derived from J2000 Meeus tropical mean longitudes & true tropical longitudes —
 *     NEVER `isRetrograde` boolean alone.
 *   - Strict Luminary Separation (Issue #3): Sun & Moon expose `cheshtaForShadbala` and
 *     `cheshtaForIshtaKashta` under explicit registered conventions (`CHESHTA_LUMINARY_AYANA_PAKSHA`,
 *     `CHESHTA_LUMINARY_ZERO_STRICT`, `CHESHTA_LUMINARY_BPHS_28_4_KENDRA`) without silent conflation.
 *   - Rahu, Ketu, and Ascendant strictly receive NOT_APPLICABLE.
 */

import {
  assertFiniteNumber,
  normalizeAngle360,
  shortestCircularArcDeg,
  signedCircularArcDeg,
  validateBoundedRange,
} from '../mathematicalPrimitives';
import {
  CLASSICAL_STRENGTH_PLANETS,
  type ClassicalStrengthPlanet,
  type NormalizedStrengthInputBundle,
  type StrengthCalculationRecord,
} from '../types';
import {
  buildBlockedShadbalaRecord,
  buildNonApplicableShadbalaRecord,
  createStrengthCalculationRecord,
  SHADBALA_EXCLUDED_NON_CLASSICAL_ENTITIES,
} from './recordHelper';

export type LuminaryCheshtaConventionId =
  | 'CHESHTA_LUMINARY_AYANA_PAKSHA'
  | 'CHESHTA_LUMINARY_ZERO_STRICT'
  | 'CHESHTA_LUMINARY_BPHS_28_4_KENDRA';

export interface CheshtaBalaOptions {
  /**
   * Luminary convention for 6-fold Shadbala aggregation (default: CHESHTA_LUMINARY_AYANA_PAKSHA).
   */
  shadbalaLuminaryConventionId?: LuminaryCheshtaConventionId;
  /**
   * Luminary convention exposed separately for Ishta/Kashta Phala (Issue #3 separation).
   */
  ishtaKashtaLuminaryConventionId?: LuminaryCheshtaConventionId;
}

export interface CheshtaBalaFamilyResult {
  conventions: {
    taraGraha: 'CHESHTA_TARA_GRAHA_CHESTA_KENDRA';
    shadbalaLuminary: LuminaryCheshtaConventionId;
    ishtaKashtaLuminary: LuminaryCheshtaConventionId;
  };
  /**
   * Authoritative map for Shadbala 6-fold addition.
   */
  byPlanetShadbala: Record<ClassicalStrengthPlanet, StrengthCalculationRecord<number | null>>;
  /**
   * Explicitly separated map for Ishta/Kashta Phala (Issue #3).
   */
  byPlanetIshtaKashta: Record<ClassicalStrengthPlanet, StrengthCalculationRecord<number | null>>;
  /**
   * Convenience alias pointing to byPlanetShadbala.
   */
  byPlanet: Record<ClassicalStrengthPlanet, StrengthCalculationRecord<number | null>>;
  luminaryVariantComparisons: {
    Sun: {
      ayanaProxyVirupas: number | null;
      zeroStrictVirupas: 0;
      bphs28_4KendraVirupas: number | null;
    };
    Moon: {
      pakshaProxyVirupas: number | null;
      zeroStrictVirupas: 0;
      bphs28_4KendraVirupas: number | null;
    };
  };
  excludedEntities: Record<
    (typeof SHADBALA_EXCLUDED_NON_CLASSICAL_ENTITIES)[number],
    StrengthCalculationRecord<null>
  >;
}

/**
 * Circular midpoint of two longitudes on [0, 360) along the shortest arc.
 */
function circularMidpointDeg(aDeg: number, bDeg: number): number {
  const a = normalizeAngle360(aDeg);
  const delta = signedCircularArcDeg(a, normalizeAngle360(bDeg));
  return normalizeAngle360(a + delta / 2);
}

/**
 * J2000 Meeus tropical mean heliocentric longitudes (degrees) for Sun & Tara Grahas.
 */
export function computeJ2000MeanTropicalLongitudes(jdUt: number): {
  Sun: number;
  Mercury: number;
  Venus: number;
  Mars: number;
  Jupiter: number;
  Saturn: number;
} {
  const t = (assertFiniteNumber(jdUt, 'julianDayUt') - 2451545.0) / 36525.0;
  const t2 = t * t;
  return {
    Sun: normalizeAngle360(280.46646 + 36000.76983 * t + 0.0003032 * t2),
    Mercury: normalizeAngle360(252.250906 + 149472.6746358 * t - 0.00000535 * t2),
    Venus: normalizeAngle360(181.979801 + 58517.815676 * t + 0.00000165 * t2),
    Mars: normalizeAngle360(355.433 + 19140.2993039 * t + 0.00000261 * t2),
    Jupiter: normalizeAngle360(34.351519 + 3034.9056606 * t - 0.00008501 * t2),
    Saturn: normalizeAngle360(50.077444 + 1222.1138488 * t + 0.00021004 * t2),
  };
}

/**
 * Resolves tropical longitude for a body: prefers direct Western/telemetry tropical longitude,
 * or deterministically transforms `siderealLonDeg + ayanamsha` when both are explicitly finite.
 */
function resolveTropicalLonWithProvenance(
  bundle: NormalizedStrengthInputBundle,
  planet: ClassicalStrengthPlanet
): { tropLonDeg: number | null; sourceRef: string | null; missing: string[] } {
  const p = bundle.planets[planet];
  if (p && p.tropicalLonDeg !== null && Number.isFinite(p.tropicalLonDeg)) {
    return {
      tropLonDeg: normalizeAngle360(p.tropicalLonDeg),
      sourceRef: `planets.${planet}.tropicalLonDeg`,
      missing: [],
    };
  }
  if (
    p &&
    p.siderealLonDeg !== null &&
    Number.isFinite(p.siderealLonDeg) &&
    bundle.ayanamsha.vedicValueDeg !== null &&
    Number.isFinite(bundle.ayanamsha.vedicValueDeg)
  ) {
    return {
      tropLonDeg: normalizeAngle360(p.siderealLonDeg + bundle.ayanamsha.vedicValueDeg),
      sourceRef: `reconstructed:${planet}.siderealLonDeg+ayanamsha`,
      missing: [],
    };
  }
  const missing: string[] = [];
  if (!p || p.tropicalLonDeg === null) missing.push(`${planet}.tropicalLonDeg`);
  if (!p || p.siderealLonDeg === null) missing.push(`${planet}.siderealLonDeg`);
  return { tropLonDeg: null, sourceRef: null, missing };
}

/**
 * Pure Tara Graha Cheshta Kendra computation (Mars, Mercury, Jupiter, Venus, Saturn).
 */
export function computeTaraGrahaCheshtaVirupas(params: {
  planet: 'Mars' | 'Mercury' | 'Jupiter' | 'Venus' | 'Saturn';
  julianDayUt: number;
  planetTropicalLonDeg: number;
}): {
  virupas: number;
  cheshtaKendraDeg: number;
  meanSunTropDeg: number;
  meanPlanetHelioTropDeg: number;
  truePlanetGeoTropDeg: number;
  midpointLonDeg: number;
  orbitClass: 'inferior' | 'superior';
} {
  const { planet, julianDayUt, planetTropicalLonDeg } = params;
  const truePlanet = normalizeAngle360(
    assertFiniteNumber(planetTropicalLonDeg, `${planet}.tropicalLonDeg`)
  );
  const means = computeJ2000MeanTropicalLongitudes(julianDayUt);
  const meanSun = means.Sun;
  const meanPlanet = means[planet];
  const isInferior = planet === 'Mercury' || planet === 'Venus';

  const midpointLonDeg = isInferior
    ? circularMidpointDeg(meanSun, truePlanet)
    : circularMidpointDeg(meanPlanet, truePlanet);

  const cheshtaKendraDeg = isInferior
    ? shortestCircularArcDeg(meanPlanet, midpointLonDeg)
    : shortestCircularArcDeg(meanSun, midpointLonDeg);

  const virupas = validateBoundedRange(cheshtaKendraDeg / 3, 0, 60, `${planet}.cheshtaBala`);
  return {
    virupas,
    cheshtaKendraDeg,
    meanSunTropDeg: meanSun,
    meanPlanetHelioTropDeg: meanPlanet,
    truePlanetGeoTropDeg: truePlanet,
    midpointLonDeg,
    orbitClass: isInferior ? 'inferior' : 'superior',
  };
}

function buildLuminaryCheshtaRecord(params: {
  planet: 'Sun' | 'Moon';
  context: 'shadbala' | 'ishta_kashta';
  conventionId: LuminaryCheshtaConventionId;
  bundle: NormalizedStrengthInputBundle;
  ayanaProxyVirupas: number | null;
  pakshaProxyVirupas: number | null;
  bphs28_4KendraVirupas: number | null;
  bphs28_4KendraDeg: number | null;
  altConventions: LuminaryCheshtaConventionId[];
}): StrengthCalculationRecord<number | null> {
  const {
    planet,
    context,
    conventionId,
    bundle,
    ayanaProxyVirupas,
    pakshaProxyVirupas,
    bphs28_4KendraVirupas,
    bphs28_4KendraDeg,
  } = params;

  const componentId =
    context === 'shadbala' ? 'cheshta_bala_shadbala' : 'cheshta_bala_ishta_kashta';

  if (conventionId === 'CHESHTA_LUMINARY_ZERO_STRICT') {
    return createStrengthCalculationRecord<number>({
      calculationId: `shadbala_cheshta:${componentId}:${planet}:${conventionId}`,
      chartVersion: bundle.chartFingerprint,
      entityType: 'planet',
      entityId: planet,
      calculationFamily: 'shadbala_cheshta',
      componentId,
      conventionId,
      applicabilityStatus: 'COMPLETE',
      resolvedInputRefs: [`subject:${planet}`],
      missingInputs: [],
      sourceEvidenceRefs: ['convention:strict_non_retrograding_zero'],
      mathematicalModelRef: 'cheshta_luminary_zero',
      intermediateValues: {
        context,
        ayanaProxyVirupas,
        pakshaProxyVirupas,
        bphs28_4KendraVirupas,
      },
      rawResult: 0,
      resultUnit: 'virupas',
      displayPrecision: 2,
      computationalVerification: 'verified_internal',
      sensitivity: {
        birthTimeSensitive: false,
        sandhiOrBoundaryRisk: false,
        conventionSensitive: true,
        uncertaintySources: ['methodological_variation', 'source_disagreement'],
        notes: [
          `Issue #3: Strict zero convention assigns 0V to ${planet} for ${context}; geometric Ishta Phala collapses to 0 if fed Cheshta=0.`,
        ],
      },
      limitations: [
        'Issue #3: Strict zero luminary Cheshta convention diverges from B.V. Raman Ayana/Paksha proxy and BPHS 28.4 Kendra.',
      ],
    });
  }

  if (conventionId === 'CHESHTA_LUMINARY_BPHS_28_4_KENDRA') {
    const val = bphs28_4KendraVirupas;
    if (val === null) {
      const missing =
        planet === 'Sun'
          ? ['Sun.tropicalLonDeg']
          : ['lunarSolarPhase.sunSiderealLonDeg', 'lunarSolarPhase.moonSiderealLonDeg'];
      return buildBlockedShadbalaRecord({
        chartVersion: bundle.chartFingerprint,
        entityId: planet,
        calculationFamily: 'shadbala_cheshta',
        componentId,
        conventionId,
        mathematicalModelRef: 'bphs_28_4_luminary_kendra',
        resolvedInputRefs: [],
        missingInputs: missing,
        reason: `${planet} BPHS 28.4 Kendra blocked: missing ${missing.join(', ')}.`,
        birthTimeSensitive: planet === 'Moon',
        conventionSensitive: true,
      });
    }
    return createStrengthCalculationRecord<number>({
      calculationId: `shadbala_cheshta:${componentId}:${planet}:${conventionId}`,
      chartVersion: bundle.chartFingerprint,
      entityType: 'planet',
      entityId: planet,
      calculationFamily: 'shadbala_cheshta',
      componentId,
      conventionId,
      applicabilityStatus: 'PROVISIONAL',
      resolvedInputRefs:
        planet === 'Sun' ? ['planets.Sun.tropicalLonDeg'] : ['lunarSolarPhase.lunarElongationDeg'],
      missingInputs: [],
      sourceEvidenceRefs: ['issue_3:astroway_ishta_kashta_bphs_28_4'],
      mathematicalModelRef: 'bphs_28_4_luminary_kendra',
      intermediateValues: {
        context,
        cheshtaKendraDeg: bphs28_4KendraDeg,
        formulaNote:
          planet === 'Sun'
            ? 'shortestCircularArcDeg(sayanaSunLon, 90°) / 3 (sayana Sun less 3 signs)'
            : 'shortestCircularArcDeg(Moon, Sun) / 3 (Moon less Sun)',
        ayanaProxyVirupas,
        pakshaProxyVirupas,
        zeroStrictVirupas: 0,
      },
      rawResult: val,
      resultUnit: 'virupas',
      displayPrecision: 2,
      computationalVerification: 'provisional',
      sensitivity: {
        birthTimeSensitive: planet === 'Moon',
        sandhiOrBoundaryRisk: false,
        conventionSensitive: true,
        uncertaintySources: ['methodological_variation', 'source_disagreement'],
        notes: [
          `Issue #3: BPHS 28.4 Kendra context=${context} emits ${val.toFixed(4)}V on ${planet}.`,
        ],
      },
      limitations: [
        'Issue #3: Passage attribution "BPHS 28.4 kendra" remains tagged provisional_unverified_passage pending external JHora/BPHS audit.',
      ],
    });
  }

  // Default: CHESHTA_LUMINARY_AYANA_PAKSHA
  if (planet === 'Sun') {
    if (ayanaProxyVirupas === null) {
      return buildBlockedShadbalaRecord({
        chartVersion: bundle.chartFingerprint,
        entityId: 'Sun',
        calculationFamily: 'shadbala_cheshta',
        componentId,
        conventionId,
        mathematicalModelRef: 'cheshta_sun_ayana_proxy',
        resolvedInputRefs: [],
        missingInputs: ['Sun.declinationDeg'],
        reason: 'Sun Cheshta (Ayana proxy) blocked: missing Sun.declinationDeg.',
        birthTimeSensitive: false,
        conventionSensitive: true,
      });
    }
    return createStrengthCalculationRecord<number>({
      calculationId: `shadbala_cheshta:${componentId}:Sun:${conventionId}`,
      chartVersion: bundle.chartFingerprint,
      entityType: 'planet',
      entityId: 'Sun',
      calculationFamily: 'shadbala_cheshta',
      componentId,
      conventionId,
      applicabilityStatus: 'COMPLETE',
      resolvedInputRefs: ['planets.Sun.declinationDeg'],
      missingInputs: [],
      sourceEvidenceRefs: ['astronomical_ephemeris:Sun:declination'],
      mathematicalModelRef: 'cheshta_sun_ayana_proxy',
      intermediateValues: {
        context,
        sunDeclinationDeg: bundle.planets.Sun?.declinationDeg,
        ayanaProxy0To60Virupas: ayanaProxyVirupas,
        zeroStrictVirupas: 0,
        bphs28_4KendraVirupas,
      },
      rawResult: ayanaProxyVirupas,
      resultUnit: 'virupas',
      displayPrecision: 2,
      computationalVerification: 'verified_internal',
      sensitivity: {
        birthTimeSensitive: false,
        sandhiOrBoundaryRisk: false,
        conventionSensitive: true,
        uncertaintySources: ['methodological_variation', 'source_disagreement'],
        notes: [
          `Issue #3: Sun Cheshta=${ayanaProxyVirupas.toFixed(2)}V (Ayana proxy) vs 0V (strict) vs ${bphs28_4KendraVirupas?.toFixed(2) ?? 'N/A'}V (BPHS 28.4 kendra).`,
        ],
      },
      limitations: [
        `Issue #3: Sun Cheshta=${ayanaProxyVirupas.toFixed(2)}V depends on contested luminary convention (${conventionId}, methodologicalVerification=alternative_classical_convention) vs strict zero or BPHS 28.4 kendra; held provisional for downstream analytical authority.`,
      ],
    });
  }

  // Moon Paksha proxy in [0, 60]V
  if (pakshaProxyVirupas === null) {
    return buildBlockedShadbalaRecord({
      chartVersion: bundle.chartFingerprint,
      entityId: 'Moon',
      calculationFamily: 'shadbala_cheshta',
      componentId,
      conventionId,
      mathematicalModelRef: 'cheshta_moon_paksha_proxy',
      resolvedInputRefs: [],
      missingInputs: ['lunarSolarPhase.sunSiderealLonDeg', 'lunarSolarPhase.moonSiderealLonDeg'],
      reason: 'Moon Cheshta (Paksha proxy) blocked: missing Sun or Moon longitude.',
      birthTimeSensitive: true,
      conventionSensitive: true,
    });
  }
  return createStrengthCalculationRecord<number>({
    calculationId: `shadbala_cheshta:${componentId}:Moon:${conventionId}`,
    chartVersion: bundle.chartFingerprint,
    entityType: 'planet',
    entityId: 'Moon',
    calculationFamily: 'shadbala_cheshta',
    componentId,
    conventionId,
    applicabilityStatus: 'COMPLETE',
    resolvedInputRefs: ['lunarSolarPhase.lunarElongationDeg'],
    missingInputs: [],
    sourceEvidenceRefs: ['vedic_lahiri:Sun:longitude', 'vedic_lahiri:Moon:longitude'],
    mathematicalModelRef: 'cheshta_moon_paksha_proxy',
    intermediateValues: {
      context,
      lunarElongationDeg: bundle.lunarSolarPhase.lunarElongationDeg,
      pakshaProxyVirupas,
      zeroStrictVirupas: 0,
      bphs28_4KendraVirupas,
    },
    rawResult: pakshaProxyVirupas,
    resultUnit: 'virupas',
    displayPrecision: 2,
    computationalVerification: 'verified_internal',
    sensitivity: {
      birthTimeSensitive: true,
      sandhiOrBoundaryRisk: false,
      conventionSensitive: true,
      uncertaintySources: ['methodological_variation', 'source_disagreement', 'input_uncertainty'],
      notes: [
        `Issue #3: Moon Cheshta=${pakshaProxyVirupas.toFixed(2)}V (Paksha 0..60V proxy) vs 0V (strict zero).`,
      ],
    },
    limitations: [
      `Issue #3: Moon Cheshta=${pakshaProxyVirupas.toFixed(2)}V depends on contested luminary convention (${conventionId}, methodologicalVerification=alternative_classical_convention) vs strict zero; held provisional for downstream analytical authority.`,
    ],
  });
}

export function computeCheshtaBala(
  bundle: NormalizedStrengthInputBundle,
  options: CheshtaBalaOptions = {}
): CheshtaBalaFamilyResult {
  const shadbalaLuminary: LuminaryCheshtaConventionId =
    options.shadbalaLuminaryConventionId ?? 'CHESHTA_LUMINARY_AYANA_PAKSHA';
  const ishtaKashtaLuminary: LuminaryCheshtaConventionId =
    options.ishtaKashtaLuminaryConventionId ?? 'CHESHTA_LUMINARY_BPHS_28_4_KENDRA';

  const jdUt = bundle.temporal.utcBirthInstant.julianDayUt;

  // Luminary proxies
  const sunDecl = bundle.planets.Sun?.declinationDeg ?? null;
  const sunAyanaProxyVirupas =
    sunDecl !== null ? Math.max(0, Math.min(60, 30 * (1 + sunDecl / 24))) : null;
  const sunTrop = resolveTropicalLonWithProvenance(bundle, 'Sun');
  const sunBphs28KendraDeg =
    sunTrop.tropLonDeg !== null ? shortestCircularArcDeg(sunTrop.tropLonDeg, 90) : null;
  const sunBphs28Virupas =
    sunBphs28KendraDeg !== null
      ? validateBoundedRange(sunBphs28KendraDeg / 3, 0, 60, 'Sun.cheshtaBphs28_4')
      : null;

  const elong = bundle.lunarSolarPhase.lunarElongationDeg;
  const moonPakshaProxyVirupas =
    elong !== null ? validateBoundedRange(elong / 3, 0, 60, 'Moon.cheshtaPaksha') : null;

  const byPlanetShadbala = {} as Record<
    ClassicalStrengthPlanet,
    StrengthCalculationRecord<number | null>
  >;
  const byPlanetIshtaKashta = {} as Record<
    ClassicalStrengthPlanet,
    StrengthCalculationRecord<number | null>
  >;

  for (const planet of CLASSICAL_STRENGTH_PLANETS) {
    if (planet === 'Sun' || planet === 'Moon') {
      const shadbalaRec = buildLuminaryCheshtaRecord({
        planet,
        context: 'shadbala',
        conventionId: shadbalaLuminary,
        bundle,
        ayanaProxyVirupas: sunAyanaProxyVirupas,
        pakshaProxyVirupas: moonPakshaProxyVirupas,
        bphs28_4KendraVirupas: planet === 'Sun' ? sunBphs28Virupas : moonPakshaProxyVirupas,
        bphs28_4KendraDeg: planet === 'Sun' ? sunBphs28KendraDeg : elong,
        altConventions: [ishtaKashtaLuminary],
      });
      const ikRec = buildLuminaryCheshtaRecord({
        planet,
        context: 'ishta_kashta',
        conventionId: ishtaKashtaLuminary,
        bundle,
        ayanaProxyVirupas: sunAyanaProxyVirupas,
        pakshaProxyVirupas: moonPakshaProxyVirupas,
        bphs28_4KendraVirupas: planet === 'Sun' ? sunBphs28Virupas : moonPakshaProxyVirupas,
        bphs28_4KendraDeg: planet === 'Sun' ? sunBphs28KendraDeg : elong,
        altConventions: [shadbalaLuminary],
      });
      byPlanetShadbala[planet] = shadbalaRec;
      byPlanetIshtaKashta[planet] = ikRec;
      continue;
    }

    // Tara Graha (Mars, Mercury, Jupiter, Venus, Saturn)
    const tropResolved = resolveTropicalLonWithProvenance(bundle, planet);
    if (tropResolved.tropLonDeg === null || !Number.isFinite(jdUt)) {
      const missing = [
        ...tropResolved.missing,
        ...(Number.isFinite(jdUt) ? [] : ['temporal.utcBirthInstant.julianDayUt']),
      ];
      const blocked = buildBlockedShadbalaRecord({
        chartVersion: bundle.chartFingerprint,
        entityId: planet,
        calculationFamily: 'shadbala_cheshta',
        componentId: 'cheshta_bala',
        conventionId: 'CHESHTA_TARA_GRAHA_CHESTA_KENDRA',
        mathematicalModelRef: 'bphs_tara_graha_cheshta_kendra',
        resolvedInputRefs: [],
        missingInputs: missing,
        reason: `Cheshta Bala blocked for ${planet}: missing ${missing.join(', ')}. Never substitutes boolean isRetrograde alone.`,
        birthTimeSensitive: false,
        conventionSensitive: false,
      });
      byPlanetShadbala[planet] = blocked;
      byPlanetIshtaKashta[planet] = blocked;
      continue;
    }

    const res = computeTaraGrahaCheshtaVirupas({
      planet,
      julianDayUt: jdUt,
      planetTropicalLonDeg: tropResolved.tropLonDeg,
    });
    const pInput = bundle.planets[planet];
    const record = createStrengthCalculationRecord<number>({
      calculationId: `shadbala_cheshta:cheshta_bala:${planet}:CHESHTA_TARA_GRAHA_CHESTA_KENDRA`,
      chartVersion: bundle.chartFingerprint,
      entityType: 'planet',
      entityId: planet,
      calculationFamily: 'shadbala_cheshta',
      componentId: 'cheshta_bala',
      conventionId: 'CHESHTA_TARA_GRAHA_CHESTA_KENDRA',
      applicabilityStatus: 'COMPLETE',
      resolvedInputRefs: ['temporal.utcBirthInstant.julianDayUt', tropResolved.sourceRef!],
      missingInputs: [],
      sourceEvidenceRefs: [`astronomical_ephemeris:${planet}:mean_and_true_longitude`],
      mathematicalModelRef: 'bphs_tara_graha_cheshta_kendra',
      intermediateValues: {
        orbitClass: res.orbitClass,
        meanSunTropDeg: res.meanSunTropDeg,
        meanPlanetHelioTropDeg: res.meanPlanetHelioTropDeg,
        truePlanetGeoTropDeg: res.truePlanetGeoTropDeg,
        midpointLonDeg: res.midpointLonDeg,
        cheshtaKendraDeg: res.cheshtaKendraDeg,
        observedSpeedDegPerDay: pInput?.speedDegPerDay ?? null,
        observedMeanMotionStatus: pInput?.meanMotionStatus ?? 'unknown',
        isRetrogradeBooleanNotSubstituted: true,
      },
      rawResult: res.virupas,
      resultUnit: 'virupas',
      displayPrecision: 2,
      computationalVerification: 'verified_internal',
      sensitivity: {
        birthTimeSensitive: false,
        sandhiOrBoundaryRisk: res.cheshtaKendraDeg <= 1 || res.cheshtaKendraDeg >= 179,
        conventionSensitive: false,
        uncertaintySources: [],
        notes: [],
      },
    });
    byPlanetShadbala[planet] = record;
    byPlanetIshtaKashta[planet] = record;
  }

  const excludedEntities = {} as CheshtaBalaFamilyResult['excludedEntities'];
  for (const entity of SHADBALA_EXCLUDED_NON_CLASSICAL_ENTITIES) {
    excludedEntities[entity] = buildNonApplicableShadbalaRecord({
      chartVersion: bundle.chartFingerprint,
      entityId: entity,
      calculationFamily: 'shadbala_cheshta',
      componentId: 'cheshta_bala',
      conventionId: 'CHESHTA_TARA_GRAHA_CHESTA_KENDRA',
      mathematicalModelRef: 'bphs_tara_graha_cheshta_kendra',
    });
  }

  return {
    conventions: {
      taraGraha: 'CHESHTA_TARA_GRAHA_CHESTA_KENDRA',
      shadbalaLuminary,
      ishtaKashtaLuminary,
    },
    byPlanetShadbala,
    byPlanetIshtaKashta,
    byPlanet: byPlanetShadbala,
    luminaryVariantComparisons: {
      Sun: {
        ayanaProxyVirupas: sunAyanaProxyVirupas,
        zeroStrictVirupas: 0,
        bphs28_4KendraVirupas: sunBphs28Virupas,
      },
      Moon: {
        pakshaProxyVirupas: moonPakshaProxyVirupas,
        zeroStrictVirupas: 0,
        bphs28_4KendraVirupas: moonPakshaProxyVirupas,
      },
    },
    excludedEntities,
  };
}
