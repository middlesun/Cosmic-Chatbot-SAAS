/**
 * Canonical Strength Calculation Engine — Phase 3 (S07): Calculation Traces, Variant Diffs & Selective Uncertainty
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 * Provides:
 *   1. Hierarchical inspectable calculation trace trees:
 *        - SHADBALA -> 6 families -> subcomponents -> raw inputs/formula/rounding/limitations
 *        - BHAVABALA -> 3 components (BAB, BDB, BDrB) + HouseGeometryContract
 *        - ISHTA_KASHTA -> U_p & C_p (Issue #3 separated) + geometric roots
 *        - MINIMUM_RATIO -> canonical Rupa vs required threshold
 *   2. Side-by-side Methodological Variant Diffs (Canonical vs Alternative Conventions; NEVER averaged).
 *   3. Selective Material Dependency & Boundary Uncertainty Propagation:
 *        - `birth_time_sensitivity`, `varga_sandhi_proximity`, `provisional_lord`, `missing_astronomical_input`
 *        - Never applies indiscriminate blanket downgrades to unaffected entities or invariant components
 *          (e.g., Naisargika Bala stays COMPLETE and time-invariant).
 */

import type { CanonicalIshtaKashtaResult } from './associated/ishtaKashta';
import type { CanonicalMinimumStrengthResult } from './associated/minimumStrength';
import type { CanonicalBhavabalaCompilationResult } from './bhavabala/bhavabalaCompiler';
import { shortestCircularArcDeg } from './mathematicalPrimitives';
import { isMethodologicallyEligibleForCanonicalPrimary } from './shadbala/recordHelper';
import type { CanonicalShadbalaCompilationResult } from './shadbala/shadbalaCompiler';
import {
  CLASSICAL_STRENGTH_HOUSES,
  CLASSICAL_STRENGTH_PLANETS,
  type ClassicalStrengthHouse,
  type ClassicalStrengthPlanet,
  type NormalizedStrengthInputBundle,
  type StrengthApplicabilityStatus,
  type StrengthCalculationRecord,
  type StrengthComputationalVerificationStatus,
  type StrengthMethodologicalVerificationStatus,
} from './types';

export interface StrengthTraceNode {
  nodeId: string;
  label: string;
  calculationId: string | null;
  conventionId: string | null;
  applicabilityStatus: StrengthApplicabilityStatus;
  rawResult: number | string | boolean | Record<string, unknown> | null;
  unit: string;
  formulaRef: string;
  roundingPolicy: string;
  rawInputs: Record<string, unknown>;
  computationalVerification: StrengthComputationalVerificationStatus;
  methodologicalVerification: StrengthMethodologicalVerificationStatus;
  empiricalStatus: 'not_validated';
  limitations: string[];
  children: StrengthTraceNode[];
}

export interface StrengthVariantDiff {
  diffId: string;
  subjectType: 'planet' | 'house';
  subjectId: string;
  family: string;
  component: string;
  canonicalConventionId: string;
  canonicalValue: number | boolean | string | null;
  alternativeConventionId: string;
  alternativeValue: number | boolean | string | null;
  delta: number | null;
  unit: string;
  sourceCitation: string;
  issueRef: string | null;
  averagedAcrossVariants: false;
  note: string;
}

export interface VargaSandhiProximityItem {
  division: 'D1' | 'D2' | 'D3' | 'D7' | 'D9' | 'D12' | 'D30';
  divisor: number;
  divisionWidthDeg: number;
  positionWithinPartDeg: number;
  distanceToBoundaryDeg: number;
  isNearVargaBoundary: boolean;
}

export interface PlanetUncertaintyProfile {
  planet: ClassicalStrengthPlanet;
  birthTimeSensitiveComponents: string[];
  unaffectedInvariantComponents: string[];
  vargaSandhiProximity: VargaSandhiProximityItem[];
  hasAnyVargaSandhiRisk: boolean;
  missingAstronomicalInputs: string[];
  affectedComponentsByMissingInput: string[];
  provisionalComponents: string[];
  notes: string[];
}

export interface HouseUncertaintyProfile {
  houseNumber: ClassicalStrengthHouse;
  houseLord: ClassicalStrengthPlanet | null;
  birthTimeSensitive: boolean;
  bhavaMadhyaSignBoundaryMarginDeg: number | null;
  bhavaSandhiProximityRisk: boolean;
  provisionalOrBlockedLord: boolean;
  lordStatus: StrengthApplicabilityStatus | null;
  missingAstronomicalInputs: string[];
  notes: string[];
}

export interface ChartUncertaintySummary {
  sunriseRolloverMarginMinutes: number | null;
  isNearSunriseSunsetMargin: boolean;
  ascendantSignBoundaryMarginDeg: number | null;
  isAscendantNearSignBoundary: boolean;
  byPlanet: Record<ClassicalStrengthPlanet, PlanetUncertaintyProfile>;
  byHouse: Record<ClassicalStrengthHouse, HouseUncertaintyProfile>;
  blanketDowngradeApplied: false;
}

export interface CanonicalStrengthDiagnosticsBundle {
  shadbalaTracesByPlanet: Record<ClassicalStrengthPlanet, StrengthTraceNode>;
  bhavabalaTracesByHouse: Record<ClassicalStrengthHouse, StrengthTraceNode>;
  ishtaKashtaTracesByPlanet: Record<ClassicalStrengthPlanet, StrengthTraceNode>;
  minimumStrengthTracesByPlanet: Record<ClassicalStrengthPlanet, StrengthTraceNode>;
  variantDiffs: StrengthVariantDiff[];
  uncertainty: ChartUncertaintySummary;
}

const SAPTAVARGA_DIVISORS: ReadonlyArray<{
  division: 'D1' | 'D2' | 'D3' | 'D7' | 'D9' | 'D12' | 'D30';
  divisor: number;
}> = [
  { division: 'D1', divisor: 1 },
  { division: 'D2', divisor: 2 },
  { division: 'D3', divisor: 3 },
  { division: 'D7', divisor: 7 },
  { division: 'D9', divisor: 9 },
  { division: 'D12', divisor: 12 },
  { division: 'D30', divisor: 30 },
];

function traceNodeFromRecord(
  nodeId: string,
  label: string,
  rec: StrengthCalculationRecord<number | string | boolean | Record<string, unknown> | null>,
  rawInputs: Record<string, unknown>,
  children: StrengthTraceNode[] = []
): StrengthTraceNode {
  return {
    nodeId,
    label,
    calculationId: rec.calculationId,
    conventionId: rec.conventionId,
    applicabilityStatus: rec.applicabilityStatus,
    rawResult: rec.rawResult,
    unit: rec.resultUnit,
    formulaRef: rec.mathematicalModelRef,
    roundingPolicy: `Full float precision internally; display ${rec.displayPrecision} decimals.`,
    rawInputs,
    computationalVerification: rec.computationalVerification,
    methodologicalVerification: rec.methodologicalVerification,
    empiricalStatus: rec.empiricalStatus,
    limitations: [...rec.limitations],
    children,
  };
}

function buildShadbalaTraceTree(
  planet: ClassicalStrengthPlanet,
  shadbala: CanonicalShadbalaCompilationResult
): StrengthTraceNode {
  const summary = shadbala.byPlanet[planet];
  const bundle = shadbala.inputBundle;
  const pInput = bundle.planets[planet];

  const sthanaBundle = shadbala.families.sthana.byPlanet[planet];
  const sthanaNode = traceNodeFromRecord(
    `shadbala:${planet}:sthana`,
    `Sthana Bala (${planet})`,
    sthanaBundle.total,
    {
      siderealLonDeg: pInput?.siderealLonDeg ?? null,
      divisionalSigns: pInput?.divisionalSigns ?? {},
      sripatiHouse: pInput?.sripatiHouse ?? null,
    },
    [
      traceNodeFromRecord(`shadbala:${planet}:sthana:uchcha`, 'Uchcha Bala', sthanaBundle.uchcha, {
        siderealLonDeg: pInput?.siderealLonDeg ?? null,
        exaltationDeg: sthanaBundle.uchcha.intermediateValues.exaltationDeg ?? null,
        debilitationDeg: sthanaBundle.uchcha.intermediateValues.debilitationDeg ?? null,
      }),
      traceNodeFromRecord(
        `shadbala:${planet}:sthana:saptavargaja`,
        'Saptavargaja Bala',
        sthanaBundle.saptavargaja,
        {
          perVargaBreakdown: sthanaBundle.saptavargaja.intermediateValues.perVargaBreakdown ?? [],
        }
      ),
      traceNodeFromRecord(
        `shadbala:${planet}:sthana:ojayugma`,
        'Ojayugmarasyamsa Bala',
        sthanaBundle.ojayugma,
        {
          d1SignIndex: pInput?.divisionalSigns?.D1 ?? pInput?.signIndex ?? null,
          d9SignIndex: pInput?.divisionalSigns?.D9 ?? null,
        }
      ),
      traceNodeFromRecord(
        `shadbala:${planet}:sthana:kendradi`,
        'Kendradi Bala',
        sthanaBundle.kendradi,
        {
          wholeSignHouse: pInput?.wholeSignHouse ?? null,
          sripatiHouse: pInput?.sripatiHouse ?? null,
          placidusHouse: pInput?.placidusHouse ?? null,
        }
      ),
      traceNodeFromRecord(
        `shadbala:${planet}:sthana:drekkana`,
        'Drekkana Bala',
        sthanaBundle.drekkana,
        {
          degreeInSignDeg: pInput?.degreeInSignDeg ?? null,
        }
      ),
    ]
  );

  const digRec = shadbala.families.dig.byPlanet[planet];
  const digNode = traceNodeFromRecord(`shadbala:${planet}:dig`, `Dig Bala (${planet})`, digRec, {
    siderealLonDeg: pInput?.siderealLonDeg ?? null,
    powerlessAngleDeg: digRec.intermediateValues.powerlessAngleDeg ?? null,
    shortestArcDeg: digRec.intermediateValues.arcFromPowerlessDeg ?? null,
  });

  const kalaBundle = shadbala.families.kala.byPlanet[planet];
  const kalaNode = traceNodeFromRecord(
    `shadbala:${planet}:kala`,
    `Kala Bala (${planet})`,
    kalaBundle.total,
    {
      utcBirthIso: bundle.temporal.utcBirthInstant.iso,
      sunriseAstrologicalWeekday: bundle.temporal.sunriseBasedAstrologicalWeekday.weekday?.sanskritVara ?? null,
      dayNight: bundle.temporal.dayNightClassification.classification,
      horaLord: bundle.temporal.planetaryHourIndex.horaLord,
      declinationDeg: pInput?.declinationDeg ?? null,
    },
    [
      traceNodeFromRecord(`shadbala:${planet}:kala:natonnata`, 'Natonnata Bala', kalaBundle.natonnata, {
        localMeanSolarHour: bundle.temporal.localAstronomicalDay.localMeanSolarHour,
      }),
      traceNodeFromRecord(`shadbala:${planet}:kala:paksha`, 'Paksha Bala', kalaBundle.paksha, {
        lunarElongationDeg: bundle.lunarSolarPhase.lunarElongationDeg,
        paksha: bundle.lunarSolarPhase.paksha,
      }),
      traceNodeFromRecord(`shadbala:${planet}:kala:tribhaga`, 'Tribhaga Bala', kalaBundle.tribhaga, {
        dayNight: bundle.temporal.dayNightClassification.classification,
        fractionElapsed: bundle.temporal.dayNightClassification.fractionElapsedInSegment,
      }),
      traceNodeFromRecord(`shadbala:${planet}:kala:abda`, 'Abda (Varsha) Bala', kalaBundle.abda, {
        sankrantiAbdaLord: shadbala.families.kala.sankrantiDetails.abdaLord ?? null,
      }),
      traceNodeFromRecord(`shadbala:${planet}:kala:masa`, 'Masa Bala', kalaBundle.masa, {
        sankrantiMasaLord: shadbala.families.kala.sankrantiDetails.masaLord ?? null,
      }),
      traceNodeFromRecord(`shadbala:${planet}:kala:vara`, 'Vara (Dina) Bala', kalaBundle.vara, {
        astrologicalVaraRuler:
          bundle.temporal.sunriseBasedAstrologicalWeekday.weekday?.rulerPlanet ?? null,
      }),
      traceNodeFromRecord(`shadbala:${planet}:kala:hora`, 'Hora Bala', kalaBundle.hora, {
        horaLord: bundle.temporal.planetaryHourIndex.horaLord,
        horaIndex1To24: bundle.temporal.planetaryHourIndex.horaIndex1To24,
      }),
      traceNodeFromRecord(`shadbala:${planet}:kala:ayana`, 'Ayana Bala', kalaBundle.ayana, {
        declinationDeg: pInput?.declinationDeg ?? null,
      }),
      traceNodeFromRecord(`shadbala:${planet}:kala:yuddha`, 'Yuddha Bala', kalaBundle.yuddha, {
        warsDetectedCount: shadbala.families.kala.planetaryWarsDetected.length,
      }),
    ]
  );

  const cheshtaRec = shadbala.families.cheshta.byPlanetShadbala[planet];
  const cheshtaNode = traceNodeFromRecord(
    `shadbala:${planet}:cheshta`,
    `Cheshta Bala (${planet} — Shadbala)`,
    cheshtaRec,
    {
      tropicalLonDeg: pInput?.tropicalLonDeg ?? null,
      cheshtaForIshtaKashtaVirupas: shadbala.families.cheshta.byPlanetIshtaKashta[planet].rawResult,
    }
  );

  const naisRec = shadbala.families.naisargika.byPlanet[planet];
  const naisNode = traceNodeFromRecord(
    `shadbala:${planet}:naisargika`,
    `Naisargika Bala (${planet})`,
    naisRec,
    { invariantRatioNumerator: naisRec.intermediateValues.numerator ?? null }
  );

  const drikRec = shadbala.families.drik.byPlanet[planet];
  const drikNode = traceNodeFromRecord(
    `shadbala:${planet}:drik`,
    `Drik Bala (${planet})`,
    drikRec,
    {
      targetLonDeg: pInput?.siderealLonDeg ?? null,
      aspectingCount: Array.isArray(drikRec.intermediateValues.pairwiseContributions)
        ? drikRec.intermediateValues.pairwiseContributions.length
        : 0,
    }
  );

  return traceNodeFromRecord(
    `shadbala:${planet}:root`,
    `SHADBALA (${planet})`,
    summary.totalVirupasRecord,
    {
      knownComponentSubtotalVirupas: summary.knownComponentSubtotalVirupas,
      missingOrBlockedFamilies: summary.missingOrBlockedFamilies,
      totalRupas: summary.totalRupas,
    },
    [sthanaNode, digNode, kalaNode, cheshtaNode, naisNode, drikNode]
  );
}

function buildBhavabalaTraceTree(
  house: ClassicalStrengthHouse,
  bhavabala: CanonicalBhavabalaCompilationResult
): StrengthTraceNode {
  const sys = bhavabala.canonical;
  const hSummary = sys.byHouse[house];
  const contract = bhavabala.houseGeometry.bySystem[sys.houseSystem].houses[house];

  const babRec = sys.bhavadhipati.byHouse[house];
  const bdbRec = sys.bhavaDig.byHouse[house];
  const bdrbRec = sys.bhavaDrishti.byHouse[house];

  return traceNodeFromRecord(
    `bhavabala:H${house}:root`,
    `BHAVABALA (House ${house} — ${sys.houseSystem})`,
    hSummary.totalVirupasRecord,
    {
      houseSystem: sys.houseSystem,
      houseSign: contract.houseSign,
      houseLord: contract.houseLord,
      bhavaArambha: contract.bhavaArambha,
      bhavaMadhya: contract.bhavaMadhya,
      bhavaSandhiEnd: contract.bhavaSandhiEnd,
      isHouseHealthIndex: false,
    },
    [
      traceNodeFromRecord(`bhavabala:H${house}:bab`, `Bhavadhipati Bala (H${house})`, babRec, {
        houseLord: contract.houseLord,
        lordShadbalaVirupas: babRec.rawResult,
      }),
      traceNodeFromRecord(`bhavabala:H${house}:bdb`, `Bhava Dig Bala (H${house})`, bdbRec, {
        bhavaMadhyaDeg: contract.bhavaMadhya,
        signClass: bdbRec.intermediateValues.signClass ?? null,
        peakHouse: bdbRec.intermediateValues.peakHouse ?? null,
      }),
      traceNodeFromRecord(`bhavabala:H${house}:bdrb`, `Bhava Drishti Bala (H${house})`, bdrbRec, {
        bhavaMadhyaDeg: contract.bhavaMadhya,
        aspectingPlanetsCount: Array.isArray(bdrbRec.intermediateValues.pairwiseContributions)
          ? bdrbRec.intermediateValues.pairwiseContributions.length
          : 0,
      }),
    ]
  );
}

function buildVariantDiffs(params: {
  shadbala: CanonicalShadbalaCompilationResult;
  bhavabala: CanonicalBhavabalaCompilationResult;
  ishtaKashta: CanonicalIshtaKashtaResult;
  minimumStrength: CanonicalMinimumStrengthResult;
}): StrengthVariantDiff[] {
  const { shadbala, bhavabala, ishtaKashta, minimumStrength } = params;
  const diffs: StrengthVariantDiff[] = [];

  for (const planet of CLASSICAL_STRENGTH_PLANETS) {
    // 1. Sthana Kendradi: Sripati vs Placidus & Whole-Sign
    const st = shadbala.families.sthana.byPlanet[planet];
    const kSri = st.variantComparisons.kendradiSripatiVirupas;
    const kPla = st.variantComparisons.kendradiPlacidusVirupas;
    const kWs = st.variantComparisons.kendradiWholeSignVirupas;
    if (kSri !== null && kPla !== null && Math.abs(kSri - kPla) > 1e-6) {
      diffs.push({
        diffId: `variant:kendradi:sripati_vs_placidus:${planet}`,
        subjectType: 'planet',
        subjectId: planet,
        family: 'shadbala_sthana',
        component: 'kendradi_bala',
        canonicalConventionId: 'STHANA_KENDRADI_SRIPATI',
        canonicalValue: kSri,
        alternativeConventionId: 'STHANA_KENDRADI_PLACIDUS',
        alternativeValue: kPla,
        delta: kSri - kPla,
        unit: 'virupas',
        sourceCitation: 'Sripati Bhava vs AstroWay Placidus-cusp Kendradi',
        issueRef: 'Issue #1',
        averagedAcrossVariants: false,
        note: `${planet} Kendradi differs (${kSri}V Sripati vs ${kPla}V Placidus, delta=${(kSri - kPla).toFixed(2)}V).`,
      });
    }
    if (kSri !== null && kWs !== null && Math.abs(kSri - kWs) > 1e-6) {
      diffs.push({
        diffId: `variant:kendradi:sripati_vs_wholesign:${planet}`,
        subjectType: 'planet',
        subjectId: planet,
        family: 'shadbala_sthana',
        component: 'kendradi_bala',
        canonicalConventionId: 'STHANA_KENDRADI_SRIPATI',
        canonicalValue: kSri,
        alternativeConventionId: 'STHANA_KENDRADI_WHOLE_SIGN',
        alternativeValue: kWs,
        delta: kSri - kWs,
        unit: 'virupas',
        sourceCitation: 'Sripati Bhava vs Whole-Sign Kendradi',
        issueRef: 'Issue #1',
        averagedAcrossVariants: false,
        note: `${planet} Kendradi differs (${kSri}V Sripati vs ${kWs}V Whole-Sign).`,
      });
    }

    // 2. Sthana Saptavargaja: Panchadha vs Natural
    const sPan = st.variantComparisons.saptavargajaPanchadhaVirupas;
    const sNat = st.variantComparisons.saptavargajaNaturalVirupas;
    if (sPan !== null && sNat !== null && Math.abs(sPan - sNat) > 1e-6) {
      diffs.push({
        diffId: `variant:saptavargaja:panchadha_vs_natural:${planet}`,
        subjectType: 'planet',
        subjectId: planet,
        family: 'shadbala_sthana',
        component: 'saptavargaja_bala',
        canonicalConventionId: 'STHANA_SAPTAVARGAJA_PANCHADHA',
        canonicalValue: sPan,
        alternativeConventionId: 'STHANA_SAPTAVARGAJA_NATURAL',
        alternativeValue: sNat,
        delta: sPan - sNat,
        unit: 'virupas',
        sourceCitation: 'BPHS 5-Fold Panchadha Maitri vs Natural Friendship Saptavargaja',
        issueRef: null,
        averagedAcrossVariants: false,
        note: `${planet} Saptavargaja Panchadha (${sPan}V) vs Natural (${sNat}V).`,
      });
    }

    // 3. Sthana Drekkana: BPHS vs Reversed
    const dBphs = st.variantComparisons.drekkanaBphsVirupas;
    const dRev = st.variantComparisons.drekkanaLegacyReversedVirupas;
    if (dBphs !== null && dRev !== null && Math.abs(dBphs - dRev) > 1e-6) {
      diffs.push({
        diffId: `variant:drekkana:bphs_vs_reversed:${planet}`,
        subjectType: 'planet',
        subjectId: planet,
        family: 'shadbala_sthana',
        component: 'drekkana_bala',
        canonicalConventionId: 'STHANA_DREKKANA_BPHS',
        canonicalValue: dBphs,
        alternativeConventionId: 'STHANA_DREKKANA_REVERSED_FEMALE_3RD',
        alternativeValue: dRev,
        delta: dBphs - dRev,
        unit: 'virupas',
        sourceCitation: 'B.V. Raman / BPHS Drekkana vs Legacy Reversed 2nd/3rd Variant',
        issueRef: null,
        averagedAcrossVariants: false,
        note: `${planet} Drekkana BPHS=${dBphs}V vs Reversed=${dRev}V.`,
      });
    }

    // 4. Dig Bala: Placidus/Sripati vs Equal-90
    const dg = shadbala.families.dig.variantComparisons[planet];
    if (
      dg.placidusVirupas !== null &&
      dg.equal90Virupas !== null &&
      Math.abs(dg.placidusVirupas - dg.equal90Virupas) > 0.01
    ) {
      diffs.push({
        diffId: `variant:dig:placidus_vs_equal90:${planet}`,
        subjectType: 'planet',
        subjectId: planet,
        family: 'shadbala_dig',
        component: 'dig_bala',
        canonicalConventionId: 'DIG_BALA_PLACIDUS_ANGLES',
        canonicalValue: dg.placidusVirupas,
        alternativeConventionId: 'DIG_BALA_EQUAL_90_ANGLES',
        alternativeValue: dg.equal90Virupas,
        delta: dg.placidusVirupas - dg.equal90Virupas,
        unit: 'virupas',
        sourceCitation: 'Bhava Madhya cardinal angles (Asc/IC/Dsc/MC) vs Equal-90° approximation',
        issueRef: 'Issue #2',
        averagedAcrossVariants: false,
        note: `${planet} Dig Bala true MC/Asc vs Equal-90° delta=${(dg.placidusVirupas - dg.equal90Virupas).toFixed(2)}V.`,
      });
    }

    // 5. Kala Vara/Hora Sunrise vs Midnight (pre-sunrise rollover)
    const kl = shadbala.families.kala.byPlanet[planet].variantComparisons;
    if (
      kl.abdaMasaVaraHoraSunriseSankrantiVirupas !== null &&
      kl.abdaMasaVaraHoraCivilMidnightVirupas !== null &&
      Math.abs(
        kl.abdaMasaVaraHoraSunriseSankrantiVirupas - kl.abdaMasaVaraHoraCivilMidnightVirupas
      ) > 1e-6
    ) {
      diffs.push({
        diffId: `variant:kala:sunrise_vs_midnight_vara:${planet}`,
        subjectType: 'planet',
        subjectId: planet,
        family: 'shadbala_kala',
        component: 'abda_masa_vara_hora',
        canonicalConventionId: 'KALA_VARSHA_MASA_DINA_HORA_SUNRISE',
        canonicalValue: kl.abdaMasaVaraHoraSunriseSankrantiVirupas,
        alternativeConventionId: 'KALA_VARSHA_MASA_DINA_HORA_MIDNIGHT',
        alternativeValue: kl.abdaMasaVaraHoraCivilMidnightVirupas,
        delta:
          kl.abdaMasaVaraHoraSunriseSankrantiVirupas -
          kl.abdaMasaVaraHoraCivilMidnightVirupas,
        unit: 'virupas',
        sourceCitation: 'Sunrise-to-Sunrise Astrological Vara vs Civil Midnight Weekday Rollover',
        issueRef: 'Issue #4',
        averagedAcrossVariants: false,
        note: `${planet} Vara/Hora rollover delta (${kl.abdaMasaVaraHoraSunriseSankrantiVirupas}V vs ${kl.abdaMasaVaraHoraCivilMidnightVirupas}V).`,
      });
    }

    // 6. Cheshta Luminary Variants (Sun & Moon)
    if (planet === 'Sun' || planet === 'Moon') {
      const lumSun = shadbala.families.cheshta.luminaryVariantComparisons.Sun;
      const lumMoon = shadbala.families.cheshta.luminaryVariantComparisons.Moon;
      const primary =
        planet === 'Sun' ? lumSun.ayanaProxyVirupas : lumMoon.pakshaProxyVirupas;
      const zeroVal = planet === 'Sun' ? lumSun.zeroStrictVirupas : lumMoon.zeroStrictVirupas;
      const bphsVal = planet === 'Sun' ? lumSun.bphs28_4KendraVirupas : lumMoon.bphs28_4KendraVirupas;
      if (primary !== null) {
        diffs.push({
          diffId: `variant:cheshta:luminary_ayana_paksha_vs_zero:${planet}`,
          subjectType: 'planet',
          subjectId: planet,
          family: 'shadbala_cheshta',
          component: 'luminary_cheshta_bala',
          canonicalConventionId: 'CHESHTA_LUMINARY_AYANA_PAKSHA',
          canonicalValue: primary,
          alternativeConventionId: 'CHESHTA_LUMINARY_ZERO_STRICT',
          alternativeValue: zeroVal,
          delta: primary - zeroVal,
          unit: 'virupas',
          sourceCitation: 'B.V. Raman / JHora Luminary Proxy vs Strict Non-Retrograde Zero (AstroWay)',
          issueRef: 'Issue #3',
          averagedAcrossVariants: false,
          note: `${planet} Shadbala Cheshta proxy (${primary.toFixed(2)}V) vs AstroWay zero (${zeroVal}V); Ishta/Kashta BPHS 28.4 proxy (${bphsVal?.toFixed(2) ?? 'null'}V).`,
        });
      }
    }

    // 7. Drik Clamped 60V vs Unclamped
    const dr = shadbala.families.drik.variantComparisons[planet];
    if (
      dr.parashariClamped60Virupas !== null &&
      dr.unclampedSpecialAdditionVirupas !== null &&
      Math.abs(dr.parashariClamped60Virupas - dr.unclampedSpecialAdditionVirupas) > 0.005
    ) {
      diffs.push({
        diffId: `variant:drik:clamped_vs_unclamped:${planet}`,
        subjectType: 'planet',
        subjectId: planet,
        family: 'shadbala_drik',
        component: 'drik_bala',
        canonicalConventionId: 'DRIK_BALA_PARASHARI_SPECIAL_ASPECTS',
        canonicalValue: dr.parashariClamped60Virupas,
        alternativeConventionId: 'DRIK_BALA_UNCLAMPED_SPECIAL_ADDITION',
        alternativeValue: dr.unclampedSpecialAdditionVirupas,
        delta: dr.parashariClamped60Virupas - dr.unclampedSpecialAdditionVirupas,
        unit: 'virupas',
        sourceCitation: 'BPHS Clamped 60V Cap vs Unclamped Special Addition (AstroWay)',
        issueRef: null,
        averagedAcrossVariants: false,
        note: `${planet} Drik 60V cap (${dr.parashariClamped60Virupas.toFixed(2)}V) vs unclamped (${dr.unclampedSpecialAdditionVirupas.toFixed(2)}V).`,
      });
    }

    // 8. Ishta/Kashta Geometric vs Parashara Additive
    const ik = ishtaKashta.byPlanet[planet];
    if (ik.geometricComparison && ik.parasharaAdditiveComparison) {
      const geoI = ik.geometricComparison.ishtaVirupas;
      const paraI = ik.parasharaAdditiveComparison.ishtaVirupas;
      if (Math.abs(geoI - paraI) > 0.01) {
        diffs.push({
          diffId: `variant:ishta:geometric_vs_parashara_half:${planet}`,
          subjectType: 'planet',
          subjectId: planet,
          family: 'ishta_kashta',
          component: 'ishta_phala',
          canonicalConventionId: 'ISHTA_KASHTA_GEOMETRIC_SQRT',
          canonicalValue: geoI,
          alternativeConventionId: 'ISHTA_KASHTA_PARASHARA_HALF',
          alternativeValue: paraI,
          delta: geoI - paraI,
          unit: 'virupas',
          sourceCitation: 'BPHS Ch. 27 Geometric sqrt(U*C) vs Ch. 28 Additive Half (U+C)/2',
          issueRef: 'Issue #3',
          averagedAcrossVariants: false,
          note: `${planet} Ishta geometric (${geoI.toFixed(2)}V) vs additive half (${paraI.toFixed(2)}V).`,
        });
      }
    }

    // 9. Minimum Strength Sun 6.5R vs 5.0R
    const ms = minimumStrength.byPlanet[planet].evaluation;
    if (ms && Math.abs(ms.bphs6_5Comparison.requiredRupas - ms.modern5_0Comparison.requiredRupas) > 0) {
      diffs.push({
        diffId: `variant:minimum_strength:bphs6_5_vs_modern5_0:${planet}`,
        subjectType: 'planet',
        subjectId: planet,
        family: 'minimum_strength',
        component: 'sun_minimum_rupas',
        canonicalConventionId: 'MIN_STRENGTH_BPHS_6_5_SUN',
        canonicalValue: ms.bphs6_5Comparison.meetsThreshold,
        alternativeConventionId: 'MIN_STRENGTH_MODERN_5_0_SUN',
        alternativeValue: ms.modern5_0Comparison.meetsThreshold,
        delta: ms.bphs6_5Comparison.ratio - ms.modern5_0Comparison.ratio,
        unit: 'ratio_delta',
        sourceCitation: 'BPHS Ch. 27 Sun=6.5R (390V) vs Modern Software Sun=5.0R (300V)',
        issueRef: 'Issue #5',
        averagedAcrossVariants: false,
        note: `${planet} ratio BPHS6.5=${ms.bphs6_5Comparison.ratio.toFixed(2)} (pass=${ms.bphs6_5Comparison.meetsThreshold}) vs Modern5.0=${ms.modern5_0Comparison.ratio.toFixed(2)} (pass=${ms.modern5_0Comparison.meetsThreshold}).`,
      });
    }
  }

  // 10. Bhavabala Sripati vs AstroWay Placidus Midpoint diffs per house
  if (bhavabala.astroWayPlacidusMidpointComparison) {
    for (const h of CLASSICAL_STRENGTH_HOUSES) {
      const canH = bhavabala.canonical.byHouse[h];
      const altH = bhavabala.astroWayPlacidusMidpointComparison.byHouse[h];
      const canTot = canH.totalVirupas;
      const altTot = altH.totalVirupas;
      if (canTot !== null && altTot !== null && Math.abs(canTot - altTot) > 0.05) {
        diffs.push({
          diffId: `variant:bhavabala:sripati_vs_placidus_midpoint:H${h}`,
          subjectType: 'house',
          subjectId: `H${h}`,
          family: 'bhavabala',
          component: 'bhavabala_total',
          canonicalConventionId: 'BHAVABALA_SRIPATI_MADHYA',
          canonicalValue: canTot,
          alternativeConventionId: 'BHAVABALA_PLACIDUS_MIDPOINT_ASTROWAY',
          alternativeValue: altTot,
          delta: canTot - altTot,
          unit: 'virupas',
          sourceCitation: 'Sripati Bhava Madhya vs AstroWay Placidus Cusp-Pair Midpoint',
          issueRef: 'Issue #1 / Issue #6',
          averagedAcrossVariants: false,
          note: `H${h} Bhavabala ${canH.houseSign}/${canH.houseLord} (${canTot.toFixed(2)}V) vs AstroWay ${altH.houseSign}/${altH.houseLord} (${altTot.toFixed(2)}V), BAB swing=${canH.components.bhavadhipatiVirupas !== null && altH.components.bhavadhipatiVirupas !== null ? (canH.components.bhavadhipatiVirupas - altH.components.bhavadhipatiVirupas).toFixed(2) : 'N/A'}V.`,
        });
      }
    }
  }

  return diffs;
}

function buildSelectiveUncertaintyAssessment(params: {
  bundle: NormalizedStrengthInputBundle;
  shadbala: CanonicalShadbalaCompilationResult;
  bhavabala: CanonicalBhavabalaCompilationResult;
}): ChartUncertaintySummary {
  const { bundle, shadbala, bhavabala } = params;

  // Sunrise/sunset proximity in minutes
  let sunriseRolloverMarginMinutes: number | null = null;
  if (bundle.temporal.localAstronomicalDay.sunriseUtcIso) {
    const birthMs = bundle.temporal.utcBirthInstant.timestampMs;
    const sunriseMs = Date.parse(bundle.temporal.localAstronomicalDay.sunriseUtcIso);
    if (Number.isFinite(sunriseMs)) {
      sunriseRolloverMarginMinutes = Math.abs(birthMs - sunriseMs) / 60000;
    }
  }
  const isNearSunriseSunsetMargin =
    sunriseRolloverMarginMinutes !== null && sunriseRolloverMarginMinutes <= 10;

  const ascDegInSign = bundle.ascendant.degreeInSignDeg;
  const ascendantSignBoundaryMarginDeg =
    ascDegInSign !== null ? Math.min(ascDegInSign, 30 - ascDegInSign) : null;
  const isAscendantNearSignBoundary =
    ascendantSignBoundaryMarginDeg !== null && ascendantSignBoundaryMarginDeg <= 1.0;

  const byPlanet = {} as Record<ClassicalStrengthPlanet, PlanetUncertaintyProfile>;

  for (const planet of CLASSICAL_STRENGTH_PLANETS) {
    const pInput = bundle.planets[planet];
    const degInSign = pInput?.degreeInSignDeg ?? null;

    const vargaSandhiProximity: VargaSandhiProximityItem[] = [];
    if (degInSign !== null && Number.isFinite(degInSign)) {
      for (const { division, divisor } of SAPTAVARGA_DIVISORS) {
        const divisionWidthDeg = 30 / divisor;
        const pos = degInSign % divisionWidthDeg;
        const dist = Math.min(pos, divisionWidthDeg - pos);
        const thresholdDeg = Math.min(0.5, divisionWidthDeg * 0.1);
        vargaSandhiProximity.push({
          division,
          divisor,
          divisionWidthDeg,
          positionWithinPartDeg: pos,
          distanceToBoundaryDeg: dist,
          isNearVargaBoundary: dist <= thresholdDeg,
        });
      }
    }

    const st = shadbala.families.sthana.byPlanet[planet];
    const kl = shadbala.families.kala.byPlanet[planet];
    const ch = shadbala.families.cheshta.byPlanetShadbala[planet];
    const dg = shadbala.families.dig.byPlanet[planet];
    const dr = shadbala.families.drik.byPlanet[planet];

    // Check which components are actually birth-time sensitive for THIS planet without blanket-tagging invariant Naisargika
    const birthTimeSensitiveComponents: string[] = ['dig_bala', 'kala_natonnata_tribhaga_vara_hora'];
    if (st.kendradi.sensitivity.birthTimeSensitive) birthTimeSensitiveComponents.push('sthana_kendradi');
    if (planet === 'Moon') birthTimeSensitiveComponents.push('moon_fast_motion_all_longitudinal_components');

    const unaffectedInvariantComponents: string[] = ['naisargika_bala'];
    if (planet !== 'Moon' && !vargaSandhiProximity.some((v) => v.isNearVargaBoundary)) {
      unaffectedInvariantComponents.push('sthana_uchcha_d1_ojayugma_saptavargaja_interior');
    }

    const familyRecords: Array<{ name: string; rec: StrengthCalculationRecord<number | null> }> = [
      { name: 'sthana.uchcha', rec: st.uchcha },
      { name: 'sthana.saptavargaja', rec: st.saptavargaja },
      { name: 'sthana.ojayugma', rec: st.ojayugma },
      { name: 'sthana.kendradi', rec: st.kendradi },
      { name: 'sthana.drekkana', rec: st.drekkana },
      { name: 'dig', rec: dg },
      { name: 'kala.natonnata', rec: kl.natonnata },
      { name: 'kala.paksha', rec: kl.paksha },
      { name: 'kala.tribhaga', rec: kl.tribhaga },
      { name: 'kala.abdaMasaVaraHora', rec: kl.abdaMasaVaraHora },
      { name: 'kala.ayana', rec: kl.ayana },
      { name: 'kala.yuddha', rec: kl.yuddha },
      { name: 'cheshta', rec: ch },
      { name: 'naisargika', rec: shadbala.families.naisargika.byPlanet[planet] },
      { name: 'drik', rec: dr },
    ];

    const missingSet = new Set<string>();
    const affectedByMissing: string[] = [];
    const provisionalComponents: string[] = [];

    for (const item of familyRecords) {
      for (const m of item.rec.missingInputs) missingSet.add(m);
      const isInactiveYuddha =
        item.name === 'kala.yuddha' &&
        item.rec.applicabilityStatus === 'COMPLETE' &&
        !Boolean((item.rec.intermediateValues as { warActive?: boolean }).warActive);
      if (
        item.rec.applicabilityStatus === 'BLOCKED_MISSING_INPUT' ||
        item.rec.applicabilityStatus === 'PARTIALLY_CALCULATED'
      ) {
        affectedByMissing.push(item.name);
      } else if (
        item.rec.applicabilityStatus === 'PROVISIONAL' ||
        (!isInactiveYuddha && !isMethodologicallyEligibleForCanonicalPrimary(item.rec.methodologicalVerification))
      ) {
        provisionalComponents.push(item.name);
      }
    }

    const nearDivs = vargaSandhiProximity.filter((v) => v.isNearVargaBoundary).map((v) => v.division);
    const notes: string[] = [];
    if (nearDivs.length > 0) {
      notes.push(
        `${planet} lies near varga boundary in [${nearDivs.join(', ')}] (Varga Sandhi proximity risk).`
      );
    }
    if (affectedByMissing.length > 0) {
      notes.push(
        `Missing astronomical inputs [${Array.from(missingSet).join(', ')}] affect only [${affectedByMissing.join(', ')}]; unaffected families (${unaffectedInvariantComponents.join(', ')}) retain COMPLETE status.`
      );
    }

    byPlanet[planet] = {
      planet,
      birthTimeSensitiveComponents,
      unaffectedInvariantComponents,
      vargaSandhiProximity,
      hasAnyVargaSandhiRisk: nearDivs.length > 0,
      missingAstronomicalInputs: Array.from(missingSet),
      affectedComponentsByMissingInput: affectedByMissing,
      provisionalComponents,
      notes,
    };
  }

  const byHouse = {} as Record<ClassicalStrengthHouse, HouseUncertaintyProfile>;
  for (const h of CLASSICAL_STRENGTH_HOUSES) {
    const hSummary = bhavabala.canonical.byHouse[h];
    const contract =
      bhavabala.houseGeometry.bySystem[bhavabala.canonicalHouseSystem].houses[h];
    const madhyaDegInSign = contract.bhavaMadhya !== null ? contract.bhavaMadhya % 30 : null;
    const signMargin =
      madhyaDegInSign !== null ? Math.min(madhyaDegInSign, 30 - madhyaDegInSign) : null;

    // Check if house lord or planet falls near this house's sandhi edges
    const nearSign = signMargin !== null && signMargin <= 1.5;
    const halfSplitNear =
      contract.bhavaMadhya !== null &&
      (contract.houseSignIndex === 8 || contract.houseSignIndex === 9) &&
      Math.abs((contract.bhavaMadhya % 30) - 15) <= 1.5;

    let lordSandhiProximity = false;
    if (contract.bhavaArambha !== null && contract.bhavaSandhiEnd !== null) {
      for (const p of CLASSICAL_STRENGTH_PLANETS) {
        const lon = bundle.planets[p]?.siderealLonDeg;
        if (lon !== null && lon !== undefined) {
          if (
            shortestCircularArcDeg(lon, contract.bhavaArambha) <= 1.0 ||
            shortestCircularArcDeg(lon, contract.bhavaSandhiEnd) <= 1.0
          ) {
            lordSandhiProximity = true;
            break;
          }
        }
      }
    }

    const babRec = bhavabala.canonical.bhavadhipati.byHouse[h];
    const missingInputs = hSummary.totalVirupasRecord.missingInputs;
    const lordStatus = contract.houseLord
      ? shadbala.byPlanet[contract.houseLord].applicabilityStatus
      : null;
    const provisionalOrBlockedLord =
      lordStatus !== null && lordStatus !== 'COMPLETE';

    const notes: string[] = [];
    if (nearSign) {
      notes.push(`H${h} Bhava Madhya is within 1.5° of Rashi sign cusp (${signMargin?.toFixed(2)}°).`);
    }
    if (halfSplitNear) {
      notes.push(`H${h} Bhava Madhya lies within 1.5° of Sagittarius/Capricorn 15° Dig-class transition.`);
    }
    if (provisionalOrBlockedLord) {
      notes.push(`H${h} lord ${contract.houseLord} carries ${lordStatus} status propagated to Bhavadhipati Bala.`);
    }

    byHouse[h] = {
      houseNumber: h,
      houseLord: contract.houseLord,
      birthTimeSensitive: true,
      bhavaMadhyaSignBoundaryMarginDeg: signMargin,
      bhavaSandhiProximityRisk: nearSign || halfSplitNear || lordSandhiProximity || babRec.sensitivity.sandhiOrBoundaryRisk,
      provisionalOrBlockedLord,
      lordStatus,
      missingAstronomicalInputs: [...missingInputs],
      notes,
    };
  }

  return {
    sunriseRolloverMarginMinutes,
    isNearSunriseSunsetMargin,
    ascendantSignBoundaryMarginDeg,
    isAscendantNearSignBoundary,
    byPlanet,
    byHouse,
    blanketDowngradeApplied: false,
  };
}

export function buildCanonicalStrengthDiagnostics(params: {
  shadbala: CanonicalShadbalaCompilationResult;
  bhavabala: CanonicalBhavabalaCompilationResult;
  ishtaKashta: CanonicalIshtaKashtaResult;
  minimumStrength: CanonicalMinimumStrengthResult;
}): CanonicalStrengthDiagnosticsBundle {
  const { shadbala, bhavabala, ishtaKashta, minimumStrength } = params;

  const shadbalaTracesByPlanet = {} as Record<ClassicalStrengthPlanet, StrengthTraceNode>;
  const ishtaKashtaTracesByPlanet = {} as Record<ClassicalStrengthPlanet, StrengthTraceNode>;
  const minimumStrengthTracesByPlanet = {} as Record<ClassicalStrengthPlanet, StrengthTraceNode>;

  for (const planet of CLASSICAL_STRENGTH_PLANETS) {
    shadbalaTracesByPlanet[planet] = buildShadbalaTraceTree(planet, shadbala);
    const ikRec = ishtaKashta.byPlanet[planet].record as unknown as StrengthCalculationRecord<
      Record<string, unknown> | null
    >;
    ishtaKashtaTracesByPlanet[planet] = traceNodeFromRecord(
      `ishta_kashta:${planet}:root`,
      `ISHTA_KASHTA (${planet})`,
      ikRec,
      {
        uchchaBalaVirupas: shadbala.families.sthana.byPlanet[planet].uchcha.rawResult,
        cheshtaIshtaKashtaVirupas: shadbala.families.cheshta.byPlanetIshtaKashta[planet].rawResult,
        cheshtaShadbalaVirupas: shadbala.families.cheshta.byPlanetShadbala[planet].rawResult,
      }
    );

    const msRec = minimumStrength.byPlanet[planet].record as unknown as StrengthCalculationRecord<
      Record<string, unknown> | null
    >;
    minimumStrengthTracesByPlanet[planet] = traceNodeFromRecord(
      `minimum_strength:${planet}:root`,
      `MINIMUM_RATIO (${planet})`,
      msRec,
      {
        canonicalVirupas: shadbala.byPlanet[planet].totalVirupas,
        canonicalRupas: shadbala.byPlanet[planet].totalRupas,
        requiredRupas: minimumStrength.thresholdsTableRupas[planet],
      }
    );
  }

  const bhavabalaTracesByHouse = {} as Record<ClassicalStrengthHouse, StrengthTraceNode>;
  for (const h of CLASSICAL_STRENGTH_HOUSES) {
    bhavabalaTracesByHouse[h] = buildBhavabalaTraceTree(h, bhavabala);
  }

  const variantDiffs = buildVariantDiffs({
    shadbala,
    bhavabala,
    ishtaKashta,
    minimumStrength,
  });

  const uncertainty = buildSelectiveUncertaintyAssessment({
    bundle: shadbala.inputBundle,
    shadbala,
    bhavabala,
  });

  return {
    shadbalaTracesByPlanet,
    bhavabalaTracesByHouse,
    ishtaKashtaTracesByPlanet,
    minimumStrengthTracesByPlanet,
    variantDiffs,
    uncertainty,
  };
}
