/**
 * CosmicCouncil Foundational Engine V2, K01 & K02 — Comprehensive Independent Audit CLI
 *
 * Covers:
 *  - Area 1: Durable sanitized offline verification fixtures (`scripts/fixtures/v2-offline-verification-fixtures.json`)
 *  - Area 2: Independent computational verification & 100% K02 math recomputation (zero ruleRegistry math reuse)
 *  - Area 3: Extended Multi-Chart Regression & Edge-Case Stress Matrix (Real FreeAstroAPI Exports vs Synthetic)
 *  - Area 4: K03/K04 Relational & Authority Integrity Audit
 *  - Area 5: Empirical Validation Readiness Audit
 *  - Area 6: Package 05 (K05–K07) Analytical Intelligence Audit
 *
 * Strictly zero live paid API calls, zero LLM calls, zero DB mutations, zero production chart mutations.
 */

import fs from 'node:fs';
import path from 'node:path';
import {
  aggregateQ01Dimension,
  analyzeK01ToK07RepresentationEfficiency,
  buildAnalyticalEvidenceRepository,
  buildAnalyticalKernelK01ToK07Bundle,
  buildAnalyticalKernelK02Bundle,
  buildAnalyticalKernelK03K04Bundle,
  BPHS_SHADBALA_MIN_RUPAS,
  checkQ01UsagePolicy,
  evaluateK02FromRepository,
  evaluateQ01FromK07Bundle,
  evaluateQ01Ranking,
  evaluateQ02FromQ01AndK07,
  exportRuleRegistrySnapshot,
  getQ01RegistrySnapshot,
  PHI_READY_PLANETS,
  PLANETARY_STATE_SUBJECTS,
  Q01_REAL_CHART_NON_COMPOSITE_PROOF_IMD,
  Q01_STAGE_ORDER,
  Q01IndependenceViolationError,
  Q01ScaleCompatibilityError,
  Q02_CLASSICAL_PLANETS,
  Q02_DIMENSION_IDS,
  Q02_LUNAR_NODES,
  Q02_NCI_IMD_ID,
  Q02_NODAL_DIMENSION_IDS,
  Q02_PHI_IMD_ID,
  Q02_PRODUCT_PROJECTION_IDS,
  Q02_STAGE_ORDER,
  evaluateQ03Q04CombinedPackage,
  evaluateQ05Q06CombinedPackage,
  MATHEMATICAL_MODEL_APPROVAL_REGISTER,
  Q02_CARRY_FORWARD_REGISTER,
  Q03_BACKEND_PROJECTION_IDS,
  Q03_DIMENSION_IDS,
  Q03_VECTOR_KEYS,
  Q04_BACKEND_PROJECTION_IDS,
  Q04_DIMENSION_IDS,
  Q04_DISTRIBUTION_UNIVERSES,
  Q04_ELIGIBLE_PLANETARY_SUBJECTS,
  Q04_VECTOR_KEYS,
  Q05_DIMENSION_IDS,
  Q05_Q06_BACKEND_PROJECTION_IDS,
  Q06_DIMENSION_IDS,
  resolveQ02DownstreamConsumerView,
  resolveQ03Q04DownstreamConsumerView,
  resolveQ05Q06DownstreamConsumerView,
  validateQ04PipelineInputs,
  evaluateQ07Q08CombinedPackage,
  Q07_Q08_BACKEND_PROJECTION_IDS,
  Q07_Q08_DOWNSTREAM_CONSUMER_IDS,
  resolveQ07Q08DownstreamConsumerView,
  evaluateDev07K08K09Pipeline,
  DEV07_PRODUCT_BRIDGE_IDS,
  K08_BACKEND_PRODUCT_IDS,
  K09_BACKEND_PRODUCT_IDS,
  K08_DOMAIN_IDS,
  K08_FINGERPRINT_IDS,
  K09_TEMPORAL_FINGERPRINT_IDS,
  getR05RegistrySnapshot,
  getR06RegistrySnapshot,
  assertRegisteredR05Rule,
  assertRegisteredR06Rule,
  UnregisteredDeliverabilityRuleError,
  UnregisteredTemporalRuleError,
  type AnalyticalKernelK02StateResult,
  type Q05Q06DownstreamConsumerId,
} from '../server/services/analyticalKernel';
import {
  buildLayerBMasterChartRecord,
  compileV2FoundationalChart,
  computeAshtakavargaReductions,
  computeIndependentAstronomicalReference,
  computeLocalAshtakavarga,
  prepareLayerCAnalyticalInput,
  redactSecretsDeep,
  resolveCanonicalBirthInstant,
  verifyMasterChartRecord,
  type CanonicalBirthInput,
  type LayerARawProviderRecord,
  type SanitizedProviderCallRecord,
} from '../server/services/v2Engine';
import { computeKPPlacidusCusps, getVargaSignIndex, normalizeDeg, SIGNS } from '../server/services/jyotishMath';
import { adaptRealFreeAstroApiExport, type RealExportAdaptedChart } from './fixtures/freeastroapiExportAdapter';

function assert(cond: boolean, msg: string): void {
  if (!cond) throw new Error(`AUDIT ASSERTION FAILED: ${msg}`);
}

function circularDiffDeg(a: number, b: number): number {
  let d = normalizeDeg(a) - normalizeDeg(b);
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return d;
}

// ============================================================================
// INDEPENDENT CLASSICAL & MATHEMATICAL REFERENCE EVALUATORS (ZERO KERNEL REUSE)
// ============================================================================

const IND_COMBUST_ORB: Record<string, { direct: number; retro: number }> = {
  Moon: { direct: 12, retro: 12 },
  Mars: { direct: 17, retro: 17 },
  Mercury: { direct: 14, retro: 12 },
  Jupiter: { direct: 11, retro: 11 },
  Venus: { direct: 10, retro: 8 },
  Saturn: { direct: 15, retro: 15 },
};

const IND_D1_DIGNITY_ORDINAL: Record<string, number> = {
  exalted: 1.0,
  moolatrikona: 0.85,
  own_sign: 0.75,
  swakshetra: 0.75,
  great_friend: 0.5,
  adhi_mitra: 0.5,
  friend: 0.3,
  mitra: 0.3,
  neutral: 0.0,
  sama: 0.0,
  enemy: -0.35,
  shatru: -0.35,
  great_enemy: -0.65,
  adhi_shatru: -0.65,
  debilitated: -1.0,
  neecha: -1.0,
};

const IND_WESTERN_DIGNITY_ORDINAL: Record<string, number> = {
  domicile: 0.85,
  rulership: 0.85,
  exaltation: 1.0,
  triplicity: 0.4,
  term: 0.2,
  face: 0.1,
  peregrine: 0.0,
  detriment: -0.75,
  fall: -1.0,
};

const IND_AUTONOMY_MAP: Record<string, number> = {
  self_disposited: 1.0,
  final_dispositor: 1.0,
  parivartana_cycle: 0.75,
  mutual_exchange: 0.75,
  cycle: 0.5,
  terminated_in_self_dispositor: 0.5,
  chained: 0.25,
};

const IND_BPHS_RASHIS_LORD = [
  'Mars', 'Venus', 'Mercury', 'Moon', 'Sun', 'Mercury',
  'Venus', 'Mars', 'Jupiter', 'Saturn', 'Saturn', 'Jupiter',
];

function indepVargaSignIdx(lonDeg: number, div: number): number {
  const lon = normalizeDeg(lonDeg);
  const sign = Math.floor(lon / 30) % 12;
  const deg = lon % 30;
  const isOdd = sign % 2 === 0;
  if (div === 1) return sign;
  if (div === 2) {
    const first = deg < 15;
    return isOdd ? (first ? 4 : 3) : (first ? 3 : 4);
  }
  if (div === 3) {
    const p = Math.min(2, Math.floor(deg / 10));
    return (sign + p * 4) % 12;
  }
  if (div === 4) {
    const p = Math.min(3, Math.floor(deg / 7.5));
    return (sign + p * 3) % 12;
  }
  if (div === 7) {
    const p = Math.min(6, Math.floor(deg / (30 / 7)));
    return ((isOdd ? sign : (sign + 6) % 12) + p) % 12;
  }
  if (div === 9) {
    const p = Math.min(8, Math.floor(deg / (30 / 9)));
    const elem = sign % 4; // 0 Fire->Aries, 1 Earth->Cap, 2 Air->Libra, 3 Water->Can
    const start = [0, 9, 6, 3][elem];
    return (start + p) % 12;
  }
  if (div === 10) {
    const p = Math.min(9, Math.floor(deg / 3));
    return ((isOdd ? sign : (sign + 8) % 12) + p) % 12;
  }
  if (div === 12) {
    const p = Math.min(11, Math.floor(deg / 2.5));
    return (sign + p) % 12;
  }
  if (div === 16) {
    const p = Math.min(15, Math.floor(deg / (30 / 16)));
    const mod = sign % 3; // movable 0->Aries(0), fixed 1->Leo(4), dual 2->Sag(8)
    const start = [0, 4, 8][mod];
    return (start + p) % 12;
  }
  if (div === 20) {
    const p = Math.min(19, Math.floor(deg / 1.5));
    const mod = sign % 3; // movable->Aries(0), fixed->Sag(8), dual->Leo(4)
    const start = [0, 8, 4][mod];
    return (start + p) % 12;
  }
  if (div === 24) {
    const p = Math.min(23, Math.floor(deg / 1.25));
    return ((isOdd ? 4 : 3) + p) % 12;
  }
  if (div === 27) {
    const p = Math.min(26, Math.floor(deg / (30 / 27)));
    const elem = sign % 4;
    const start = [0, 3, 6, 9][elem];
    return (start + p) % 12;
  }
  if (div === 30) {
    if (isOdd) {
      if (deg < 5) return 0;
      if (deg < 10) return 10;
      if (deg < 18) return 8;
      if (deg < 25) return 2;
      return 6;
    } else {
      if (deg < 5) return 1;
      if (deg < 12) return 5;
      if (deg < 20) return 11;
      if (deg < 25) return 9;
      return 7;
    }
  }
  if (div === 40) {
    const p = Math.min(39, Math.floor(deg / 0.75));
    return ((isOdd ? 0 : 6) + p) % 12;
  }
  if (div === 45) {
    const p = Math.min(44, Math.floor(deg / (30 / 45)));
    const mod = sign % 3;
    const start = [0, 4, 8][mod];
    return (start + p) % 12;
  }
  if (div === 60) {
    const p = Math.min(59, Math.floor(deg / 0.5));
    return (sign + p) % 12;
  }
  return getVargaSignIndex(lon, div);
}

/** Independent Julian Day UT (Meeus Ch. 7) */
function indepJulianDayUt(year: number, month: number, day: number, utcHours: number): number {
  let y = year;
  let m = month;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const A = Math.floor(y / 100);
  const B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + utcHours / 24 + B - 1524.5;
}

/** Build deterministic synthetic AstroWay-shape dataset matching 1985-12-25 04:33 Bardhaman */
function buildDurableSyntheticFixtures() {
  const input: CanonicalBirthInput = {
    name: 'Chris 4 (Bardhaman Synthetic AstroWay-Shape)',
    birthDate: '1985-12-25',
    birthTime: '04:33:00',
    latitude: 23.25572,
    longitude: 87.85691,
    city: 'Bardhaman',
    state: 'West Bengal',
    country: 'India',
    ianaTimezone: 'Asia/Kolkata',
    birthTimePrecision: 'exact',
    nodeConvention: 'mean',
  };
  const instant = resolveCanonicalBirthInstant(input);
  const ref = computeIndependentAstronomicalReference(instant);

  const makeAwCall = (
    id: string,
    endpoint: string,
    category: string,
    data: unknown,
    opts?: { declaredQuality?: 'green' | 'yellow' | 'red' }
  ): SanitizedProviderCallRecord => ({
    id,
    endpoint,
    category,
    method: 'POST',
    sanitizedRequest: {
      year: 1985,
      month: 12,
      date: 25,
      hours: 4,
      minutes: 33,
      seconds: 0,
      latitude: 23.25572,
      longitude: 87.85691,
      timezone: 5.5,
      targetDate: '2026-11-27',
    },
    httpStatus: 200,
    ok: true,
    latencyMs: 12,
    rateWaitMs: 0,
    coordinationMode: 'isolate_memory_only',
    payloadBytes: JSON.stringify(data ?? {}).length,
    quotaAndMetaHeaders: {},
    attempts: 1,
    timestampUtc: '2026-11-28T00:00:00.000Z',
    declaredQuality: opts?.declaredQuality ?? 'green',
    rawResponse: { ok: true, data },
  });

  const bodies9 = [
    { name: 'Sun', longitude: ref.lahiriSunLonDeg, dignity: 'Friendly', avastha: 'Kumara', isCombust: false, speedLong: 1.018, latitude: 0.0001, declination: -23.41, rightAscension: 273.32, distance: 0.9835 },
    { name: 'Moon', longitude: ref.lahiriMoonLonDeg, dignity: 'Exalted', avastha: 'Yuva', isCombust: false, speedLong: 13.41, latitude: -1.85, declination: 20.12, rightAscension: 64.91, distance: 0.00258 },
    { name: 'Mars', longitude: 192.608, dignity: 'Neutral', avastha: 'Yuva', isCombust: false, speedLong: 0.612, latitude: 0.85, declination: -12.14, rightAscension: 214.11, distance: 1.91 },
    { name: 'Mercury', longitude: 229.4577, dignity: 'Neutral', avastha: 'Kumara', isCombust: false, speedLong: 1.48, latitude: 1.15, declination: -20.89, rightAscension: 250.92, distance: 1.38 },
    { name: 'Jupiter', longitude: 293.132, dignity: 'Debilitated', avastha: 'Kumara', isCombust: false, speedLong: 0.214, latitude: -0.62, declination: -17.34, rightAscension: 318.22, distance: 5.79 },
    { name: 'Venus', longitude: 243.3004, dignity: 'Neutral', avastha: 'Bala', isCombust: true, speedLong: 1.258, latitude: 0.34, declination: -23.18, rightAscension: 266.85, distance: 1.69 },
    { name: 'Saturn', longitude: 220.7548, dignity: 'Neutral', avastha: 'Vriddha', isCombust: false, speedLong: 0.095, latitude: 1.82, declination: -18.71, rightAscension: 243.45, distance: 10.61 },
    { name: 'Rahu', longitude: 12.5352, dignity: 'Neutral', isRetrograde: true, speedLong: -0.053, latitude: 0.0, declination: 13.85, rightAscension: 33.42, distance: 0.00257 },
    { name: 'Ketu', longitude: 192.5352, dignity: 'Neutral', isRetrograde: true, speedLong: -0.053, latitude: 0.0, declination: -13.85, rightAscension: 213.42, distance: 0.00257 },
  ];

  const vargaDivisions = [2, 3, 4, 7, 9, 10, 12, 16, 20, 24, 27, 30, 40, 45, 60];
  const vargaCalls = Object.fromEntries(
    vargaDivisions.map((div) => [
      `varga_D${div}`,
      makeAwCall(`varga_D${div}`, `/vedic/varga/D${div}`, 'varga', {
        varga: `D${div}`,
        ayanamsa: 'lahiri',
        lagna: { signName: SIGNS[getVargaSignIndex(ref.lahiriAscendantDeg, div)] },
        planets: bodies9.map((b) => ({
          name: b.name,
          signName: SIGNS[getVargaSignIndex(b.longitude, div)],
          longitude: b.longitude,
        })),
      }),
    ])
  );

  const syntheticAv = computeLocalAshtakavarga({
    ascendantSignIndex: Math.floor(normalizeDeg(ref.lahiriAscendantDeg) / 30) % 12,
    planetSignIndices: Object.fromEntries(
      bodies9.slice(0, 7).map((b) => [b.name, Math.floor(normalizeDeg(b.longitude) / 30) % 12])
    ) as Record<'Sun' | 'Moon' | 'Mars' | 'Mercury' | 'Jupiter' | 'Venus' | 'Saturn', number>,
  })!;
  const syntheticAvRed = computeAshtakavargaReductions(syntheticAv)!;

  const shadbalaItems = [
    { planetName: 'Sun', totalVirupa: 434.12, sthana: 222.31, dig: 24.27, kala: 118.12, cheshta: 1.03, naisargika: 60, drik: 8.39 },
    { planetName: 'Moon', totalVirupa: 430.01, sthana: 214.03, dig: 32.94, kala: 110.05, cheshta: 51.33, naisargika: 51.42, drik: -29.76 },
    { planetName: 'Mars', totalVirupa: 378.73, sthana: 189.87, dig: 43.21, kala: 92.41, cheshta: 23.31, naisargika: 17.16, drik: 12.77 },
    { planetName: 'Mercury', totalVirupa: 508.39, sthana: 256.02, dig: 58.58, kala: 127.19, cheshta: 27.01, naisargika: 25.74, drik: 13.85 },
    { planetName: 'Jupiter', totalVirupa: 340.24, sthana: 126.04, dig: 37.35, kala: 155.21, cheshta: 16.77, naisargika: 34.26, drik: -29.39 },
    { planetName: 'Venus', totalVirupa: 386.46, sthana: 151.48, dig: 33.68, kala: 145.56, cheshta: 2.97, naisargika: 42.84, drik: 9.93 },
    { planetName: 'Saturn', totalVirupa: 341.91, sthana: 214.33, dig: 1.48, kala: 91.37, cheshta: 10.94, naisargika: 8.58, drik: 15.21 },
  ];

  const syntheticAwLayerA: LayerARawProviderRecord = {
    schemaVersion: 'v2.raw.1.0',
    providerId: 'astroway',
    providerBaseUrl: 'https://sandbox.astroway.offline.fixture',
    capturedAtUtc: '2026-11-28T00:00:00.000Z',
    inputFingerprint: instant.inputFingerprint,
    canonicalUtcIso: instant.utc.iso,
    canonicalJulianDayUt: instant.utc.julianDayUt,
    acquisitionStatus: 'complete',
    missingDatasets: [],
    validationFailures: [],
    calls: {
      chart_sidereal: makeAwCall('chart_sidereal', '/chart', 'natal_core', {
        ayanamsa: 'lahiri',
        houseSystem: 'whole_sign',
        ascendant: ref.lahiriAscendantDeg,
        planets: bodies9.map((b) => ({
          name: b.name === 'Rahu' ? 'Mean Node' : b.name === 'Ketu' ? 'South Node' : b.name,
          longitude: b.longitude,
          isRetrograde: Boolean(b.isRetrograde),
          speedLong: b.speedLong,
          latitude: b.latitude,
          declination: b.declination,
          rightAscension: b.rightAscension,
          distance: b.distance,
        })),
      }),
      chart_tropical: makeAwCall('chart_tropical', '/chart', 'western', {
        houseSystem: 'placidus',
        ascendant: ref.tropicalAscendantDeg,
        midheaven: ref.tropicalMcDeg,
        cusps: ref.tropicalPlacidusCusps.map((deg, idx) => ({ house: idx + 1, longitude: deg })),
        planets: [
          { name: 'Sun', longitude: ref.tropicalSunLonDeg, house: 1 },
          { name: 'Moon', longitude: ref.tropicalMoonLonDeg, house: 6 },
          { name: 'Mars', longitude: normalizeDeg(192.608 + instant.astronomy.lahiriAyanamsaApproxDeg), house: 10 },
          { name: 'Mercury', longitude: normalizeDeg(229.4577 + instant.astronomy.lahiriAyanamsaApproxDeg), house: 12 },
          { name: 'Jupiter', longitude: normalizeDeg(293.132 + instant.astronomy.lahiriAyanamsaApproxDeg), house: 2 },
          { name: 'Venus', longitude: normalizeDeg(243.3004 + instant.astronomy.lahiriAyanamsaApproxDeg), house: 12 },
          { name: 'Saturn', longitude: normalizeDeg(220.7548 + instant.astronomy.lahiriAyanamsaApproxDeg), house: 12 },
          { name: 'Uranus', longitude: 259.1, house: 1 },
          { name: 'Neptune', longitude: 273.1, house: 1 },
          { name: 'Pluto', longitude: 216.8, house: 11 },
        ],
      }),
      vedic_kundli: makeAwCall('vedic_kundli', '/vedic/kundli', 'natal_core', {
        ayanamsa: 'lahiri',
        lagna: { longitude: ref.lahiriAscendantDeg, signName: SIGNS[Math.floor(ref.lahiriAscendantDeg / 30) % 12] },
        grahas: bodies9,
        yogas: { present: ['Gajakesari Yoga', 'Budhaditya Check'] },
        doshas: { present: [] },
      }),
      vedic_panchang_full: makeAwCall('vedic_panchang_full', '/vedic/panchang/full', 'panchang', {
        vara: 'Wednesday',
        tithi: 'Shukla Chaturdashi',
        nakshatra: 'Rohini',
        yoga: 'Shubha',
        karana: 'Vanija',
        sunrise: '06:14:22',
        sunset: '17:01:48',
      }),
      shadbala_full: makeAwCall('shadbala_full', '/vedic/shadbala', 'shadbala', { items: shadbalaItems }),
      shadbala_sthana: makeAwCall('shadbala_sthana', '/vedic/shadbala/sthana', 'shadbala', {
        items: shadbalaItems.map((x) => ({ planetName: x.planetName, total: x.sthana })),
      }),
      shadbala_dig: makeAwCall('shadbala_dig', '/vedic/shadbala/dig', 'shadbala', {
        items: shadbalaItems.map((x) => ({ planetName: x.planetName, total: x.dig })),
      }),
      shadbala_kala: makeAwCall('shadbala_kala', '/vedic/shadbala/kala', 'shadbala', {
        items: shadbalaItems.map((x) => ({ planetName: x.planetName, total: x.kala })),
      }),
      shadbala_cheshta: makeAwCall('shadbala_cheshta', '/vedic/shadbala/cheshta', 'shadbala', {
        items: shadbalaItems.map((x) => ({ planetName: x.planetName, total: x.cheshta })),
      }),
      shadbala_naisargika: makeAwCall('shadbala_naisargika', '/vedic/shadbala/naisargika', 'shadbala', {
        items: shadbalaItems.map((x) => ({ planetName: x.planetName, total: x.naisargika })),
      }),
      shadbala_drik: makeAwCall('shadbala_drik', '/vedic/shadbala/drik', 'shadbala', {
        items: shadbalaItems.map((x) => ({ planetName: x.planetName, total: x.drik })),
      }),
      shadbala_ishta_kashta: makeAwCall('shadbala_ishta_kashta', '/vedic/shadbala/ishta-kashta', 'shadbala', {
        items: [
          { planetName: 'Sun', ishta: 6.2, kashta: 48.3 },
          { planetName: 'Moon', ishta: 53.9, kashta: 5.5 },
          { planetName: 'Mars', ishta: 25.5, kashta: 34.5 },
          { planetName: 'Mercury', ishta: 27.0, kashta: 29.7 },
          { planetName: 'Jupiter', ishta: 11.9, kashta: 44.4 },
          { planetName: 'Venus', ishta: 18.9, kashta: 40.7 },
          { planetName: 'Saturn', ishta: 33.1, kashta: 16.5 },
        ],
      }, { declaredQuality: 'yellow' }),
      bhavabala: makeAwCall('bhavabala', '/vedic/bhavabala', 'bhavabala', {
        houses: Array.from({ length: 12 }, (_, idx) => ({ house: idx + 1, totalVirupa: 420 + idx * 5 })),
      }, { declaredQuality: 'yellow' }),
      ashtakavarga_basic: makeAwCall('ashtakavarga_basic', '/vedic/ashtakavarga', 'ashtakavarga', {
        sarva: syntheticAv.sarvashtakavarga,
        sarvaTotal: syntheticAv.totalPoints,
        planets: Object.entries(syntheticAv.bhinnashtakavarga).map(([planetName, bindus]) => ({ planetName, bindus })),
      }),
      ashtakavarga_shodhana: makeAwCall('ashtakavarga_shodhana', '/vedic/ashtakavarga/shodhana', 'ashtakavarga', {
        planets: Object.entries(syntheticAvRed.perPlanet).map(([planetName, vals]) => ({
          planetName,
          ...vals,
        })),
      }),
      yogas_parashara_full: makeAwCall('yogas_parashara_full', '/vedic/yogas/parashara/full', 'yogas_doshas', {
        gajakesari: { present: false, contributingPlanets: ['Moon', 'Jupiter'], details: ['Synthetic 6/8'] },
        dhana: { present: true, contributingPlanets: ['Jupiter', 'Mercury'], details: ['Synthetic Dhana'] },
      }),
      doshas_parashara_full: makeAwCall('doshas_parashara_full', '/vedic/doshas/parashara/full', 'yogas_doshas', {
        mangalDosha: { present: false },
      }),
      jaimini_chara_karakas: makeAwCall('jaimini_chara_karakas', '/vedic/jaimini/chara-karakas', 'jaimini', {
        items: [
          { planet: 'Jupiter', karaka: 'Atmakaraka (AK)', degreeInSign: 23.132 },
          { planet: 'Mercury', karaka: 'Amatyakaraka (AmK)', degreeInSign: 19.4577 },
          { planet: 'Moon', karaka: 'Bhratrukaraka (BK)', degreeInSign: 13.4175 },
          { planet: 'Mars', karaka: 'Matrukaraka (MK)', degreeInSign: 12.608 },
          { planet: 'Saturn', karaka: 'Putrakaraka (PK)', degreeInSign: 10.7548 },
          { planet: 'Sun', karaka: 'Gnatikaraka (GK)', degreeInSign: 9.4416 },
          { planet: 'Venus', karaka: 'Darakaraka (DK)', degreeInSign: 3.3004 },
        ],
      }),
      jaimini_padas: makeAwCall('jaimini_padas', '/vedic/jaimini/padas', 'jaimini', {
        items: [{ name: 'AL', sign: 'Virgo', house: 11 }, { name: 'UL', sign: 'Aquarius', house: 4 }],
      }),
      vedic_upagrahas: makeAwCall('vedic_upagrahas', '/vedic/upagrahas', 'natal_core', {
        items: [
          { name: 'Gulika', sign: 'Capricorn', house: 3, degree: 291.5 },
          { name: 'Mandi', sign: 'Capricorn', house: 3, degree: 289.2 },
        ],
      }),
      kp_sub_lords: makeAwCall('kp_sub_lords', '/vedic/kp/sub-lords', 'kp', {
        ayanamsa: instant.astronomy.kpAyanamsaApproxDeg,
        method: 'placidus',
        cusps: ref.kpPlacidusCuspsDeg.map((deg, idx) => ({ house: idx + 1, longitude: deg })),
        planets: bodies9.map((b) => ({ grahaName: b.name, longitude: normalizeDeg(b.longitude + 0.1) })),
      }),
      western_essential_dignities: makeAwCall('western_essential_dignities', '/western/essential-dignities', 'hellenistic_traditional', {
        planets: [
          { name: 'Sun', dignity: 'Peregrine', score: 0 },
          { name: 'Moon', dignity: 'Peregrine', score: 0 },
          { name: 'Mars', dignity: 'Domicile', score: 5 },
          { name: 'Mercury', dignity: 'Detriment', score: -5 },
          { name: 'Jupiter', dignity: 'Peregrine', score: 0 },
          { name: 'Venus', dignity: 'Peregrine', score: 0 },
          { name: 'Saturn', dignity: 'Peregrine', score: 0 },
        ],
      }),
      dashas_vimshottari_prana: makeAwCall('dashas_vimshottari_prana', '/vedic/dashas/vimshottari/prana', 'dasha', {
        initial: { initialPlanetName: 'Moon', balanceYears: 7.435, elapsedYears: 2.565 },
        current: { maha: 'Jupiter', antar: 'Venus', pratyantar: 'Moon', targetDate: '2026-11-27' },
        periods: [
          {
            planetName: 'Moon',
            startDate: '1985-12-25',
            endDate: '1993-06-02',
            durationYears: 7.435,
            subPeriods: [
              {
                planetName: 'Rahu',
                startDate: '1985-12-25',
                endDate: '1986-05-03',
                pratyantardashas: [
                  {
                    planetName: 'Venus',
                    startDate: '1985-12-25',
                    endDate: '1986-01-18',
                    sookshmadashas: [
                      {
                        planetName: 'Sun',
                        startDate: '1985-12-25',
                        endDate: '1985-12-28',
                        pranadashas: [{ planetName: 'Moon', startDate: '1985-12-25', endDate: '1985-12-26' }],
                      },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      }),
      ...vargaCalls,
    },
    quotaAndPerformanceSummary: {
      plannedRequestsCount: 38,
      totalCalls: 38,
      actualHttpRequestsSent: 38,
      successfulCalls: 38,
      failedCalls: 0,
      tierRestrictedCalls: 0,
      rateLimitedCalls: 0,
      unexecutedCalls: 0,
      totalLatencyMs: 120,
      totalRateWaitMs: 0,
      totalPayloadBytes: 12288,
      coordinationModesObserved: ['isolate_memory_only'],
      quotaHeadersObserved: {
        status: 'not_provided_by_provider',
        observedHeadersByEndpoint: {},
        remainingQuotaObserved: null,
        rateLimitObserved: null,
        note: 'Synthetic offline fixture',
      },
      retryCount: 0,
    },
  };

  const compiledSyntheticAw = compileV2FoundationalChart({
    instant,
    astroWayRaw: syntheticAwLayerA,
    options: { targetDateIso: '2026-11-27', includeLocalModules: true, preferLocalAshtakavarga: true },
  });

  return {
    originType: 'synthetic_simulated_astroway_shape' as const,
    instant,
    syntheticAwLayerA,
    compiledSyntheticAw,
    layerCInput: prepareLayerCAnalyticalInput(compiledSyntheticAw),
  };
}

// ============================================================================
// INDEPENDENT K02 MATH RECOMPUTATION AUDIT (NO ruleRegistry MATH IMPORTS USED)
// ============================================================================

function recomputeAndAuditK02Math(label: string, k02: AnalyticalKernelK02StateResult, k01: ReturnType<typeof buildAnalyticalEvidenceRepository>) {
  const natal = k01.natalEvidence;
  const failures: string[] = [];
  let checkedSignals = 0;

  const findEv = (subj: string, code: string, extraFn?: (e: typeof natal[number]) => boolean) =>
    natal.find(
      (e) =>
        e.subject.id === subj &&
        e.observation.code === code &&
        e.verification.propagatedTrust !== 'blocked' &&
        (!extraFn || extraFn(e))
    );

  const metricNum = (ev: typeof natal[number] | undefined, metricName: string): number | null => {
    if (!ev) return null;
    const m = ev.measurements.find((x) => x.metric === metricName);
    return typeof m?.value === 'number' && Number.isFinite(m.value) ? m.value : null;
  };
  const metricStr = (ev: typeof natal[number] | undefined, metricName: string): string | null => {
    if (!ev) return null;
    const m = ev.measurements.find((x) => x.metric === metricName);
    return typeof m?.value === 'string' ? m.value : null;
  };
  const metricBool = (ev: typeof natal[number] | undefined, metricName: string): boolean | null => {
    if (!ev) return null;
    const m = ev.measurements.find((x) => x.metric === metricName);
    return typeof m?.value === 'boolean' ? m.value : null;
  };

  const tol = 1e-4;
  const findRex = (subj: string, ruleId: string) =>
    k02.subjectStates[subj as keyof typeof k02.subjectStates].ruleExecutions.find(
      (r) => r.ruleId === ruleId
    );

  for (const subj of PLANETARY_STATE_SUBJECTS) {
    const st = k02.subjectStates[subj];
    const execs = st.ruleExecutions;

    const regIds = new Set(exportRuleRegistrySnapshot().rules.map((r) => r.ruleId));
    for (const rex of execs) {
      if (!regIds.has(rex.ruleId)) failures.push(`${label}/${subj}: unregistered rule ${rex.ruleId}`);
    }

    // 1. Shadbala rupa ratio (Sun..Saturn only)
    const sbSig = st.dimensions.capacity.signals.find((s) => s.signalKey === 'shadbala_bphs_rupa_ratio');
    if ((PHI_READY_PLANETS as readonly string[]).includes(subj)) {
      const sbEv = findEv(subj, 'SHADBALA_MAJOR_SIX_BALA');
      const totalRupas = metricNum(sbEv, 'total_rupas');
      const bphsMin = BPHS_SHADBALA_MIN_RUPAS[subj];
      if (sbSig && totalRupas !== null && bphsMin) {
        const expected = Number((totalRupas / bphsMin).toFixed(4));
        checkedSignals++;
        if (sbSig.normalizedValue === null || Math.abs(sbSig.normalizedValue - expected) > tol) {
          failures.push(`${label}/${subj} ShadbalaRatio expected=${expected}, got=${sbSig.normalizedValue}`);
        }
      }
    } else if (sbSig) {
      failures.push(`${label}/${subj} fabricated Shadbala signal on non-classical subject!`);
    }

    // 2. BAV bounded deviation
    const bavSig = st.dimensions.capacity.signals.find((s) => s.signalKey === 'bav_natal_sign_bindu_deviation');
    const bavEv = findEv(subj, 'ASHTAKAVARGA_BHINNA_BAV');
    const bavBindus = metricNum(bavEv, 'native_sign_bindus');
    if (bavSig && bavBindus !== null) {
      const expected = Number(((bavBindus - 4) / 4).toFixed(4));
      checkedSignals++;
      if (bavSig.normalizedValue === null || Math.abs(bavSig.normalizedValue - expected) > tol) {
        failures.push(`${label}/${subj} BAV deviation expected=${expected}, got=${bavSig.normalizedValue}`);
      }
    }

    // 3. Vimshopaka ratio (prefers Shodashavarga > Dashavarga > Saptavarga > Shadvarga)
    const vimSig = st.dimensions.capacity.signals.find((s) => s.signalKey.startsWith('vimshopaka_'));
    if (vimSig) {
      const vimEvs = natal.filter((e) => e.subject.id === subj && e.observation.code === 'VIMSHOPAKA_BALA_SCHEME');
      const schemeRank = (ev: typeof natal[number]) => {
        const s = String(metricStr(ev, 'scheme') || '').toLowerCase();
        if (s === 'shodashavarga' || s === 'shodashvarga') return 4;
        if (s === 'dashavarga') return 3;
        if (s === 'saptavarga') return 2;
        if (s === 'shadvarga') return 1;
        return 0;
      };
      const chosen = [...vimEvs].sort((a, b) => schemeRank(b) - schemeRank(a))[0];
      const sc = metricNum(chosen, 'score_out_of_20');
      if (sc !== null) {
        const expected = Number((sc / 20).toFixed(4));
        checkedSignals++;
        if (vimSig.normalizedValue === null || Math.abs(vimSig.normalizedValue - expected) > tol) {
          failures.push(`${label}/${subj} Vimshopaka (${metricStr(chosen, 'scheme')}) expected=${expected}, got=${vimSig.normalizedValue}`);
        }
      }
    }

    // 4. Ishta/Kashta net balance
    const ikSig = st.dimensions.capacity.signals.find((s) => s.signalKey === 'ishta_kashta_balance');
    if (ikSig) {
      const ikEv = findEv(subj, 'ISHTA_KASHTA_PHALA');
      const ishta = metricNum(ikEv, 'ishta_phala');
      const kashta = metricNum(ikEv, 'kashta_phala');
      if (ishta !== null && kashta !== null) {
        const expected = Number(((ishta - kashta) / 60).toFixed(4));
        checkedSignals++;
        if (ikSig.normalizedValue === null || Math.abs(ikSig.normalizedValue - expected) > tol) {
          failures.push(`${label}/${subj} IshtaKashta expected=${expected}, got=${ikSig.normalizedValue}`);
        }
      }
    }

    // 5. Vedic D1 Dignity Ordinal (recorded on ruleExecution.numericalResult; signal kept non-scalar)
    const d1DigSig = st.dimensions.integrity.signals.find((s) => s.signalKey === 'vedic_d1_dignity');
    const d1DigRex = findRex(subj, 'K02_INTEGRITY_D1_DIGNITY');
    if (d1DigSig && typeof d1DigSig.rawValue === 'string') {
      const key = d1DigSig.rawValue.toLowerCase().trim().replace(/[\s-]+/g, '_');
      const expected = Object.prototype.hasOwnProperty.call(IND_D1_DIGNITY_ORDINAL, key)
        ? IND_D1_DIGNITY_ORDINAL[key]
        : null;
      if (expected !== null && d1DigRex?.numericalResult !== null && d1DigRex?.numericalResult !== undefined) {
        checkedSignals++;
        if (Math.abs(d1DigRex.numericalResult - expected) > tol) {
          failures.push(`${label}/${subj} D1 Dignity "${d1DigSig.rawValue}" expected=${expected}, got=${d1DigRex.numericalResult}`);
        }
      }
    }

    // 6. Western Essential Dignity Ordinal
    const wDigSig = st.dimensions.integrity.signals.find((s) => s.signalKey === 'western_essential_dignity');
    const wDigRex = findRex(subj, 'K02_INTEGRITY_WESTERN_ESSENTIAL_DIGNITY');
    if (wDigSig && typeof wDigSig.rawValue === 'string') {
      const key = wDigSig.rawValue.toLowerCase().trim().replace(/[\s-]+/g, '_');
      const expected = Object.prototype.hasOwnProperty.call(IND_WESTERN_DIGNITY_ORDINAL, key)
        ? IND_WESTERN_DIGNITY_ORDINAL[key]
        : null;
      if (expected !== null && wDigRex?.numericalResult !== null && wDigRex?.numericalResult !== undefined) {
        checkedSignals++;
        if (Math.abs(wDigRex.numericalResult - expected) > tol) {
          failures.push(`${label}/${subj} Western Dignity "${wDigSig.rawValue}" expected=${expected}, got=${wDigRex.numericalResult}`);
        }
      }
    }

    // 7. Retrogression non-scalar check
    const motSig = st.dimensions.stability.signals.find((s) => s.signalKey === 'kinematic_motion_state');
    if (motSig) {
      checkedSignals++;
      if (motSig.normalizedValue !== null) {
        failures.push(`${label}/${subj} retrogression/motion illegally emitted scalar ${motSig.normalizedValue}`);
      }
    }

    // 8. Dispositor autonomy index (recorded on ruleExecution.numericalResult)
    const autSig = st.dimensions.autonomy.signals.find((s) => s.signalKey === 'dispositor_chain_autonomy');
    const autRex = findRex(subj, 'K02_AUTONOMY_DISPOSITOR_DEPENDENCY');
    if (autSig && autRex?.numericalResult !== null && autRex?.numericalResult !== undefined) {
      const dispEv = findEv(subj, 'VEDIC_D1_DISPOSITOR_DEPENDENCY');
      const isSelf = metricBool(dispEv, 'is_self_disposited') === true;
      const hasPariv = natal.some(
        (e) =>
          e.observation.code === 'PARIVARTANA_MUTUAL_EXCHANGE' &&
          (e.subject.id === subj || e.relatedEntities.some((r) => r.id === subj)) &&
          e.verification.propagatedTrust !== 'blocked'
      );
      const termKey = String(autSig.rawValue ?? 'chained').toLowerCase().trim().replace(/[\s-]+/g, '_');
      const expected = isSelf ? 1.0 : hasPariv ? 0.75 : (IND_AUTONOMY_MAP[termKey] ?? 0.25);
      checkedSignals++;
      if (Math.abs(autRex.numericalResult - expected) > tol) {
        failures.push(`${label}/${subj} Autonomy "${autSig.rawValue}" expected=${expected}, got=${autRex.numericalResult}`);
      }
    }

    // 9. Combustion orb penetration ratio
    const combSig = st.dimensions.vulnerability.signals.find((s) => s.signalKey === 'combustion_asta_status');
    if (combSig && ['Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'].includes(subj)) {
      const combMod = findEv(subj, 'MODIFIER_COMBUSTION_ASTA');
      const condEv = findEv(subj, 'VEDIC_PLANET_OPERATING_CONDITIONS');
      const isComb = Boolean(combMod) || metricBool(condEv, 'is_combust') === true;
      const sep = metricNum(combMod, 'sun_separation_deg') ?? metricNum(condEv, 'sun_separation_deg');
      const evOrb = metricNum(combMod, 'combustion_orb_deg') ?? metricNum(condEv, 'combustion_orb_deg');
      const isRetro = metricBool(condEv, 'is_retrograde') === true;
      const orbDef = IND_COMBUST_ORB[subj];
      const orb = evOrb && evOrb > 0 ? evOrb : (isRetro ? orbDef.retro : orbDef.direct);
      if (!isComb) {
        checkedSignals++;
        if (combSig.normalizedValue !== 0) {
          failures.push(`${label}/${subj} Non-combust expected=0, got=${combSig.normalizedValue}`);
        }
      } else if (sep !== null) {
        const expected = Number(Math.max(0, Math.min(1, 1 - sep / orb)).toFixed(4));
        checkedSignals++;
        if (combSig.normalizedValue === null || Math.abs(combSig.normalizedValue - expected) > tol) {
          failures.push(`${label}/${subj} Combustion sep=${sep} orb=${orb} expected=${expected}, got=${combSig.normalizedValue}`);
        }
      }
    }

    // 10. Graha Yuddha role & boundary guard
    const yuddhaSig = st.dimensions.vulnerability.signals.find((s) => s.signalKey === 'graha_yuddha_status');
    const yuddhaRex = findRex(subj, 'K02_VULNERABILITY_GRAHA_YUDDHA');
    if (['Sun', 'Moon', 'Rahu', 'Ketu', 'Ascendant'].includes(subj)) {
      if (yuddhaSig || (yuddhaRex && yuddhaRex.status !== 'not_applicable')) {
        failures.push(`${label}/${subj} Graha Yuddha illegally executed on non-Tara-Graha!`);
      }
    } else if (yuddhaSig && yuddhaRex && yuddhaRex.numericalResult !== null && yuddhaRex.numericalResult !== undefined) {
      const expected =
        yuddhaSig.rawValue === 'inactive'
          ? 0
          : yuddhaSig.rawValue === 'winner'
          ? 0.5
          : yuddhaSig.rawValue === 'loser'
          ? -1.0
          : -0.25;
      checkedSignals++;
      if (Math.abs(yuddhaRex.numericalResult - expected) > tol) {
        failures.push(`${label}/${subj} Graha Yuddha role=${yuddhaSig.rawValue} expected=${expected}, got=${yuddhaRex.numericalResult}`);
      }
    }

    // 11. Gandanta / Sandhi check
    const gSig = st.dimensions.vulnerability.signals.find((s) => s.signalKey === 'gandanta_and_sandhi_risk');
    if (gSig) {
      const degEv = findEv(subj, 'VEDIC_D1_PLANET_LONGITUDE');
      const gandMod = findEv(subj, 'MODIFIER_GANDANTA_JUNCTION');
      const condEv = findEv(subj, 'VEDIC_PLANET_OPERATING_CONDITIONS');
      const degInSign = metricNum(degEv, 'degree_in_sign');
      const isGandanta = Boolean(gandMod) || metricBool(condEv, 'is_gandanta') === true;
      if (degInSign !== null || isGandanta) {
        const edgeDist = degInSign !== null ? Math.min(degInSign, 30 - degInSign) : 0;
        const expected = isGandanta ? 1.0 : edgeDist <= 1.0 ? Number((1 - edgeDist).toFixed(4)) : 0;
        checkedSignals++;
        if (gSig.normalizedValue === null || Math.abs(gSig.normalizedValue - expected) > tol) {
          failures.push(`${label}/${subj} Gandanta/Sandhi deg=${degInSign} expected=${expected}, got=${gSig.normalizedValue}`);
        }
      }
    }

    // 12. Cross-frame divergence index check
    const cfSig = st.dimensions.influenceFootprint.signals.find((s) => s.signalKey === 'cross_frame_presence');
    if (cfSig) {
      checkedSignals++;
      if (typeof cfSig.normalizedValue !== 'number' || cfSig.normalizedValue < 1) {
        failures.push(`${label}/${subj} cross_frame_presence invalid=${cfSig.normalizedValue}`);
      }
    }
  }

  return { checkedSignals, failures };
}

// ============================================================================
// MAIN AUDIT RUNNER
// ============================================================================

async function main() {
  const outDir = '/tmp/v2-engine-verification';
  fs.mkdirSync(outDir, { recursive: true });
  const fixturesDir = path.resolve(process.cwd(), 'scripts', 'fixtures');
  fs.mkdirSync(fixturesDir, { recursive: true });

  const args = process.argv.slice(2);
  const areaArg = args.find((a) => a.startsWith('--area='))?.slice('--area='.length);
  const fromAreaArg = args.find((a) => a.startsWith('--from-area='))?.slice('--from-area='.length);
  const resumeMode = args.includes('--resume');
  const resumeCachePath = path.join(outDir, 'audit-resume-cache.json');
  const requestedAreas = new Set<number>();
  if (areaArg) {
    for (const token of areaArg.split(',')) {
      const n = Number(token.trim());
      if (Number.isInteger(n) && n >= 1 && n <= 12) requestedAreas.add(n);
    }
  } else if (fromAreaArg) {
    const startN = Number(fromAreaArg.trim());
    if (Number.isInteger(startN) && startN >= 1 && startN <= 12) {
      for (let i = startN; i <= 12; i++) requestedAreas.add(i);
    }
  }
  const runAll = requestedAreas.size === 0;
  const shouldRunArea = (n: number) => runAll || requestedAreas.has(n);
  const resumeCache: Record<string, any> =
    resumeMode && fs.existsSync(resumeCachePath)
      ? JSON.parse(fs.readFileSync(resumeCachePath, 'utf8'))
      : {};
  const saveResumeArea = (key: string, value: unknown) => {
    resumeCache[key] = value;
    fs.writeFileSync(resumeCachePath, JSON.stringify(resumeCache, null, 2), 'utf8');
  };

  console.log(
    `=== CosmicCouncil V2 / K01 / K02 Comprehensive Audit (${runAll ? 'Areas 1-12' : `Areas: ${[...requestedAreas].sort((a, b) => a - b).join(',')}`}${resumeMode ? ' +resume' : ''}) ===`
  );

  // --------------------------------------------------------------------------
  // AREA 1: Real Exports + Durable Sanitized Offline Fixtures
  // --------------------------------------------------------------------------
  const chris4Raw = JSON.parse(
    fs.readFileSync('scripts/fixtures/charts/chris-4-birth-chart_8e64429a.json', 'utf8')
  );
  const chrisNewRaw = JSON.parse(
    fs.readFileSync('scripts/fixtures/charts/chris-new-birth-chart_c00320ea.json', 'utf8')
  );
  const chris3Raw = JSON.parse(
    fs.readFileSync('scripts/fixtures/charts/chris-3-birth-chart_0f73e755.json', 'utf8')
  );

  const realChris4 = adaptRealFreeAstroApiExport({
    fixtureId: 'real_freeastroapi_export_chris4',
    sourceAssetFile: 'scripts/fixtures/charts/chris-4-birth-chart_8e64429a.json',
    rawExportJson: chris4Raw,
  });
  const realChrisNew = adaptRealFreeAstroApiExport({
    fixtureId: 'real_freeastroapi_export_chrisnew',
    sourceAssetFile: 'scripts/fixtures/charts/chris-new-birth-chart_c00320ea.json',
    rawExportJson: chrisNewRaw,
  });
  const realChris3 = adaptRealFreeAstroApiExport({
    fixtureId: 'real_freeastroapi_export_chris3_legacy_tz_defect',
    sourceAssetFile: 'scripts/fixtures/charts/chris-3-birth-chart_0f73e755.json',
    rawExportJson: chris3Raw,
  });

  const synthAw = buildDurableSyntheticFixtures();

  const realAwFixturePath = path.join(fixturesDir, 'astroway-chris4-sanitized.json');
  const realAwRaw = JSON.parse(fs.readFileSync(realAwFixturePath, 'utf8')) as {
    originType: 'real_astroway_capture_sanitized';
    targetDateIso: string;
    canonicalInput: CanonicalBirthInput;
    sourceStats: Record<string, unknown>;
    layerA: LayerARawProviderRecord;
  };
  const realAwInstant = resolveCanonicalBirthInstant(realAwRaw.canonicalInput);
  const compiledRealAwRawOnly = compileV2FoundationalChart({
    instant: realAwInstant,
    astroWayRaw: realAwRaw.layerA,
    options: { targetDateIso: realAwRaw.targetDateIso, includeLocalModules: true, preferLocalAshtakavarga: false },
  });
  const compiledRealAwHybrid = compileV2FoundationalChart({
    instant: realAwInstant,
    astroWayRaw: realAwRaw.layerA,
    options: { targetDateIso: realAwRaw.targetDateIso, includeLocalModules: true, preferLocalAshtakavarga: true },
  });
  const realAwLayerCRawOnly = prepareLayerCAnalyticalInput(compiledRealAwRawOnly);
  const realAwLayerCHybrid = prepareLayerCAnalyticalInput(compiledRealAwHybrid);

  // Guardrail: real_astroway_chris4 (preferLocalAshtakavarga: false) must never be silently substituted by hybrid local AV fallback
  assert(
    realAwLayerCRawOnly.natalInvariant.frames.vedicLahiri.data?.ashtakavarga == null &&
      realAwLayerCRawOnly.datasetManifest.entries.find((e) => e.key === 'ashtakavarga_bav_sav_prastara')?.canonicalStatus === 'unavailable',
    'real_astroway_chris4 raw-only capture unexpectedly promoted Ashtakavarga without preferLocalAshtakavarga.'
  );
  assert(
    realAwLayerCHybrid.natalInvariant.localModules?.localAshtakavarga?.data?.totalPoints === 337 &&
      realAwLayerCHybrid.datasetManifest.entries.find((e) => e.key === 'ashtakavarga_bav_sav_prastara')?.canonicalStatus !== 'unavailable',
    'real_astroway_chris4_hybrid_local_av failed to attach local Ashtakavarga fallback.'
  );

  const durableFixturesPayload = redactSecretsDeep({
    schemaVersion: 'v2.offline_verification_fixtures.1.0',
    generatedAtUtc: new Date().toISOString(),
    privacyAndAccessControl: {
      personalDataNotice:
        'PRIVATE_OFFLINE_FIXTURE_ONLY: Exact birth dates, birth times, and geographic coordinates remain personal data even after UUIDs, emails, and user IDs are removed. Keep strictly outside public/ and dist/ assets and restrict access to authorized repository verification workflows.',
      publicServingProhibited: true,
      strippedIdentifiers: ['user_id', 'profile_id', 'email', 'uuid'],
      retainedPersonalDataFields: ['birthDate', 'birthTime', 'timezone', 'latitude', 'longitude', 'city'],
    },
    realAstroWayCapturePresentOnDisk: true,
    astroWayCacheBlockerNote:
      'Sanitized real 72-endpoint AstroWay capture for Chris 4 is present on disk at scripts/fixtures/astroway-chris4-sanitized.json (68/72 OK, 3 HTTP 402 tier-restricted Ashtakavarga, 1 pre-fix HTTP 400 profections). Never silently substituted by hybrid local Ashtakavarga fallback.',
    fixtures: [
      {
        fixtureId: realChris4.fixtureId,
        originType: realChris4.originType,
        sourceAssetFile: realChris4.sourceAssetFile,
        astroWayPopulated: false,
        layerCInput: realChris4.layerCInput,
      },
      {
        fixtureId: 'real_astroway_capture_chris4',
        originType: realAwRaw.originType,
        sourceAssetFile: 'scripts/fixtures/astroway-chris4-sanitized.json',
        astroWayPopulated: true,
        layerCInput: realAwLayerCRawOnly,
      },
      {
        fixtureId: realChrisNew.fixtureId,
        originType: realChrisNew.originType,
        sourceAssetFile: realChrisNew.sourceAssetFile,
        astroWayPopulated: false,
        layerCInput: realChrisNew.layerCInput,
      },
      {
        fixtureId: realChris3.fixtureId,
        originType: realChris3.originType,
        sourceAssetFile: realChris3.sourceAssetFile,
        astroWayPopulated: false,
        layerCInput: realChris3.layerCInput,
      },
      {
        fixtureId: 'synthetic_full_astroway_shape_chris4',
        originType: synthAw.originType,
        sourceAssetFile: 'deterministic_synthetic_builder',
        astroWayPopulated: false,
        warning: 'SYNTHETIC_SIMULATED_ASTROWAY_SHAPE — NOT a real AstroWay HTTP capture.',
        layerCInput: synthAw.layerCInput,
      },
    ],
  });

  const durableFixturePath = path.join(fixturesDir, 'v2-offline-verification-fixtures.json');
  fs.writeFileSync(durableFixturePath, JSON.stringify(durableFixturesPayload, null, 2), 'utf8');
  console.log(`[Area 1] Wrote durable sanitized offline fixtures -> ${durableFixturePath}`);

  // --------------------------------------------------------------------------
  // AREA 2: Independent Computational Verification
  // --------------------------------------------------------------------------
  const chris4Ref = computeIndependentAstronomicalReference(realChris4.instant);
  const chris4JdIndep = indepJulianDayUt(1985, 12, 24, 23 + 3 / 60);
  const jdDeltaDays = Math.abs(chris4JdIndep - realChris4.instant.utc.julianDayUt);
  assert(jdDeltaDays < 1e-8, `JD mismatch: ${jdDeltaDays}`);

  // Compare Real Chris 4 Vargas (16 divisions x 10 bodies = 160 cells) against independent BPHS formulas
  let vargaCellsChecked = 0;
  let vargaCellsMismatched = 0;
  const vargaDiffs: string[] = [];
  const rawPlanetsByName = new Map(
    (chris4Raw.planets as Array<Record<string, unknown>>).map((p) => [String(p.name), Number(p.longitude)])
  );
  for (const divNum of [1, 2, 3, 4, 7, 9, 10, 12, 16, 20, 24, 27, 30, 40, 45, 60]) {
    const divKey = `D${divNum}`;
    const placements = (chris4Raw.vargas?.[divKey]?.placements ?? []) as Array<Record<string, unknown>>;
    for (const pl of placements) {
      const bName = String(pl.name);
      const lon = rawPlanetsByName.get(bName);
      if (lon === undefined) continue;
      vargaCellsChecked++;
      const expSign = SIGNS[indepVargaSignIdx(lon, divNum)];
      if (pl.sign !== expSign) {
        vargaCellsMismatched++;
        vargaDiffs.push(`${divKey}/${bName}: export=${pl.sign} indep=${expSign}`);
      }
    }
  }

  // Compare Real Chris 4 Ashtakavarga 7x12 BAV + 12 SAV against computeLocalAshtakavarga
  const localAvChris4 = computeLocalAshtakavarga({
    ascendantSignIndex: Math.floor(normalizeDeg(rawPlanetsByName.get('Ascendant')!) / 30) % 12,
    planetSignIndices: {
      Sun: Math.floor(normalizeDeg(rawPlanetsByName.get('Sun')!) / 30) % 12,
      Moon: Math.floor(normalizeDeg(rawPlanetsByName.get('Moon')!) / 30) % 12,
      Mars: Math.floor(normalizeDeg(rawPlanetsByName.get('Mars')!) / 30) % 12,
      Mercury: Math.floor(normalizeDeg(rawPlanetsByName.get('Mercury')!) / 30) % 12,
      Jupiter: Math.floor(normalizeDeg(rawPlanetsByName.get('Jupiter')!) / 30) % 12,
      Venus: Math.floor(normalizeDeg(rawPlanetsByName.get('Venus')!) / 30) % 12,
      Saturn: Math.floor(normalizeDeg(rawPlanetsByName.get('Saturn')!) / 30) % 12,
    },
  })!;
  let bavMismatches = 0;
  let savMismatches = 0;
  for (const pl of Object.keys(localAvChris4.bhinnashtakavarga)) {
    const expArr = (chris4Raw.ashtakavarga.bhinna[pl] ?? []) as number[];
    for (let i = 0; i < 12; i++) {
      if (localAvChris4.bhinnashtakavarga[pl][i] !== expArr[i]) bavMismatches++;
    }
  }
  for (let i = 0; i < 12; i++) {
    if (localAvChris4.sarvashtakavarga[i] !== chris4Raw.ashtakavarga.sarva[i]) savMismatches++;
  }
  const redChris4 = computeAshtakavargaReductions(localAvChris4)!;
  const shodhanaValid = Object.values(redChris4.perPlanet).every(
    (p) => p.rasiPinda + p.grahaPinda === p.shodhyaPinda
  );

  // Compare Real Chris 4 Astronomical Coordinates vs Independent Meeus Reference
  const coordDeltasChris4 = {
    lahiriAscDeltaDeg: Number(circularDiffDeg(rawPlanetsByName.get('Ascendant')!, chris4Ref.lahiriAscendantDeg).toFixed(4)),
    lahiriSunDeltaDeg: Number(circularDiffDeg(rawPlanetsByName.get('Sun')!, chris4Ref.lahiriSunLonDeg).toFixed(4)),
    lahiriMoonDeltaDeg: Number(circularDiffDeg(rawPlanetsByName.get('Moon')!, chris4Ref.lahiriMoonLonDeg).toFixed(4)),
    westernAscDeltaDeg: Number(circularDiffDeg(chris4Raw.western.angles.ascendant.longitude, chris4Ref.tropicalAscendantDeg).toFixed(4)),
    westernMcDeltaDeg: Number(circularDiffDeg(chris4Raw.western.angles.midheaven.longitude, chris4Ref.tropicalMcDeg).toFixed(4)),
    westernSunDeltaDeg: Number(circularDiffDeg(chris4Raw.western.planets[0].longitude, chris4Ref.tropicalSunLonDeg).toFixed(4)),
    westernMoonDeltaDeg: Number(circularDiffDeg(chris4Raw.western.planets[1].longitude, chris4Ref.tropicalMoonLonDeg).toFixed(4)),
    legacyPlacidusH2ErrorDeg: Number(circularDiffDeg(chris4Raw.western.cusps[1].longitude, chris4Ref.tropicalPlacidusCusps[1]).toFixed(4)),
    legacyPlacidusH12ErrorDeg: Number(circularDiffDeg(chris4Raw.western.cusps[11].longitude, chris4Ref.tropicalPlacidusCusps[11]).toFixed(4)),
  };

  // Independent Nakshatra, Pada & KP Sub-Lord Verification on Chris 4 (10 bodies + 12 KP cusps)
  const NAK_NAMES = [
    'Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra', 'Punarvasu', 'Pushya', 'Ashlesha',
    'Magha', 'Purva Phalguni', 'Uttara Phalguni', 'Hasta', 'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha',
    'Mula', 'Purva Ashadha', 'Uttara Ashadha', 'Shravana', 'Dhanishta', 'Shatabhisha', 'Purva Bhadrapada', 'Uttara Bhadrapada', 'Revati',
  ];
  const VIM_SEQ = ['Ketu', 'Venus', 'Sun', 'Moon', 'Mars', 'Rahu', 'Jupiter', 'Saturn', 'Mercury'];
  const VIM_YRS: Record<string, number> = { Ketu: 7, Venus: 20, Sun: 6, Moon: 10, Mars: 7, Rahu: 18, Jupiter: 16, Saturn: 19, Mercury: 17 };
  const indepNakAndSub = (lonDeg: number) => {
    const lon = normalizeDeg(lonDeg);
    const nakSpan = 360 / 27;
    const padaSpan = 360 / 108;
    const nakIdx = Math.floor(lon / nakSpan);
    const pada = Math.floor((lon % nakSpan) / padaSpan) + 1;
    const starLord = VIM_SEQ[nakIdx % 9];
    const startIdx = VIM_SEQ.indexOf(starLord);
    let posInNak = lon - nakIdx * nakSpan;
    let subLord = starLord;
    for (let i = 0; i < 9; i++) {
      const candidate = VIM_SEQ[(startIdx + i) % 9];
      const subSpan = nakSpan * (VIM_YRS[candidate] / 120);
      if (posInNak < subSpan + 1e-9 || i === 8) {
        subLord = candidate;
        break;
      }
      posInNak -= subSpan;
    }
    return { nakshatra: NAK_NAMES[nakIdx], pada, starLord, subLord };
  };

  let nakBodiesVerified = 0;
  let nakBodiesMatched = 0;
  const nakBodyDiffs: string[] = [];
  for (const p of chris4Raw.planets as Array<Record<string, unknown>>) {
    const calc = indepNakAndSub(Number(p.longitude));
    nakBodiesVerified++;
    if (p.nakshatra === calc.nakshatra && p.pada === calc.pada && p.nakshatraLord === calc.starLord && p.subLord === calc.subLord) {
      nakBodiesMatched++;
    } else {
      nakBodyDiffs.push(`${p.name}: export=${p.nakshatra}/P${p.pada}/${p.nakshatraLord}/${p.subLord} vs indep=${calc.nakshatra}/P${calc.pada}/${calc.starLord}/${calc.subLord}`);
    }
  }

  let kpCuspsSubVerified = 0;
  let kpCuspsSubMatched = 0;
  const kpCuspDiffs: Array<{ house: number; legacyCuspDeg: number; indepPlacidusDeg: number; deltaDeg: number; legacySign: string; indepSign: string }> = [];
  const legacyComputeCusps = computeKPPlacidusCusps(
    '1985-12-25', '04:33:00', 5.5, 23.25572, 87.85691, rawPlanetsByName.get('Ascendant')!
  );
  for (let i = 0; i < 12; i++) {
    const kc = chris4Raw.kp.cusps[i] as Record<string, unknown>;
    const calc = indepNakAndSub(Number(kc.longitude));
    kpCuspsSubVerified++;
    if (kc.starLord === calc.starLord && kc.subLord === calc.subLord) kpCuspsSubMatched++;
    const indepDeg = chris4Ref.kpPlacidusCuspsDeg[i];
    const delta = Number(circularDiffDeg(Number(kc.longitude), indepDeg).toFixed(4));
    kpCuspDiffs.push({
      house: i + 1,
      legacyCuspDeg: Number(Number(kc.longitude).toFixed(4)),
      indepPlacidusDeg: Number(indepDeg.toFixed(4)),
      deltaDeg: delta,
      legacySign: SIGNS[Math.floor(normalizeDeg(Number(kc.longitude)) / 30) % 12],
      indepSign: SIGNS[Math.floor(normalizeDeg(indepDeg) / 30) % 12],
    });
  }
  const legacyH2Error = Number(circularDiffDeg(legacyComputeCusps[1].longitude, chris4Ref.kpPlacidusCuspsDeg[1]).toFixed(4));
  const legacyH12Error = Number(circularDiffDeg(legacyComputeCusps[11].longitude, chris4Ref.kpPlacidusCuspsDeg[11]).toFixed(4));

  // Independent Vimshottari Birth Balance Check on Chris 4 Moon (43.4175° Rohini)
  const moonLonChris4 = rawPlanetsByName.get('Moon')!;
  const nakSpanDeg = 360 / 27;
  const moonNakStart = Math.floor(moonLonChris4 / nakSpanDeg) * nakSpanDeg;
  const moonRemainingFraction = (moonNakStart + nakSpanDeg - moonLonChris4) / nakSpanDeg;
  const moonRemainingYears = Number((moonRemainingFraction * 10).toFixed(4)); // Moon MD = 10y
  const exportedMd0 = chris4Raw.vimshottari.timeline[0] as Record<string, unknown>;
  const exportedEndMs = Date.parse(String(exportedMd0.endDate));
  const birthMs = Date.parse(realChris4.instant.utc.iso);
  const exportedRemainingYears = Number(((exportedEndMs - birthMs) / (365.2425 * 86400 * 1000)).toFixed(4));
  const vimshottariBalanceDeltaYears = Number(Math.abs(moonRemainingYears - exportedRemainingYears).toFixed(4));

  // Independent Jaimini Chara Karakas Check (7 classical planets sorted descending by degreeInSign)
  const charaTitles = ['AK', 'AmK', 'BK', 'MK', 'PK', 'GK', 'DK'];
  const indepKarakas = [...(chris4Raw.planets as Array<Record<string, unknown>>)]
    .filter((p) => ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'].includes(String(p.name)))
    .sort((a, b) => Number(b.degreeInSign) - Number(a.degreeInSign))
    .map((p, idx) => ({ code: charaTitles[idx], planet: String(p.name), degreeInSign: Number(p.degreeInSign) }));
  const exportedKarakas = (chris4Raw.jaimini.karakas as Array<Record<string, unknown>>);
  const jaiminiKarakasMatched = indepKarakas.filter(
    (ik, i) => exportedKarakas[i]?.planet === ik.planet && exportedKarakas[i]?.code === ik.code
  ).length;

  // Shadbala Reconciliation Detail Table (Provider shadBalaSummary vs Legacy Local shadbala.planets)
  const shadbalaReconciliationSummary = Object.entries(chris4Raw.shadBalaSummary as Record<string, Record<string, unknown>>).map(
    ([planet, prov]) => {
      const loc = (chris4Raw.shadbala.planets as Array<Record<string, unknown>>).find((p) => p.planet === planet);
      return {
        planet,
        providerRupas: Number(prov.shadbala_in_rupas),
        providerMinReq: Number(prov.minimum_requirements),
        bphsMinReq: BPHS_SHADBALA_MIN_RUPAS[planet],
        legacyLocalRupas: loc ? Number(loc.totalRupas) : null,
        deltaRupas: loc ? Number((Number(prov.shadbala_in_rupas) - Number(loc.totalRupas)).toFixed(2)) : null,
      };
    }
  );

  // Compare Legacy Bhava Chalit (8/9 wrong shifts) vs True Sripati (0/9 shifts on Chris 4)
  const trueSripatiShifts = realChris4.layerBMaster.frames.bhavaChalit.data!.planets.filter((p) => p.shifted).length;
  const legacyChalitShifts = (chris4Raw.bhavaChalit.shifts as Array<Record<string, unknown>>).filter((s) => s.shifted).length;

  // Verify Chris 3 exposes legacy +5.5h timezone defect
  const chris3Ref = computeIndependentAstronomicalReference(realChris3.instant);
  const chris3RawAsc = Number((chris3Raw.planets as Array<Record<string, unknown>>)[0].longitude);
  const chris3AscDeltaDeg = Number(circularDiffDeg(chris3RawAsc, chris3Ref.lahiriAscendantDeg).toFixed(4));

  // Verify all 19 K02 rules + independent K02 math recomputation across Real + Synthetic charts
  const chartsToAudit: Array<{
    id: string;
    origin: 'real_freeastroapi_export' | 'real_astroway_capture_sanitized' | 'synthetic';
    source: Parameters<typeof buildAnalyticalKernelK02Bundle>[0];
  }> = [
    { id: 'real_freeastroapi_chris4', origin: 'real_freeastroapi_export', source: realChris4.layerCInput },
    { id: 'real_astroway_chris4', origin: 'real_astroway_capture_sanitized', source: realAwLayerCRawOnly },
    { id: 'real_astroway_chris4_hybrid_local_av', origin: 'real_astroway_capture_sanitized', source: realAwLayerCHybrid },
    { id: 'real_freeastroapi_chrisnew', origin: 'real_freeastroapi_export', source: realChrisNew.layerCInput },
    { id: 'real_freeastroapi_chris3_legacy_tz_defect', origin: 'real_freeastroapi_export', source: realChris3.layerCInput },
    { id: 'synthetic_full_astroway_shape', origin: 'synthetic', source: synthAw.layerCInput },
  ];

  // Add synthetic edge-case stress charts
  const emptyMaster = buildLayerBMasterChartRecord({ instant: realChris4.instant, rawLayerA: null });
  chartsToAudit.push({ id: 'synthetic_empty_missing_inputs', origin: 'synthetic', source: emptyMaster });

  // Synthetic Stress Case A: Incompatible Bhava Chalit Rejection
  const stressIncompat = JSON.parse(JSON.stringify(realChris4.layerCInput)) as typeof realChris4.layerCInput;
  stressIncompat.natalInvariant.frames.bhavaChalit = {
    ...stressIncompat.natalInvariant.frames.bhavaChalit,
    canonicalStatus: 'incompatible',
    verificationStatus: 'incompatible',
    limitations: ['Stress test incompatible Bhava Chalit ayanamsha mismatch.'],
  };
  stressIncompat.datasetManifest = {
    ...stressIncompat.datasetManifest,
    entries: stressIncompat.datasetManifest.entries.map((e) =>
      e.key === 'bhava_chalit' ? { ...e, canonicalStatus: 'incompatible' } : e
    ),
  };
  chartsToAudit.push({
    id: 'synthetic_incompatible_chalit_gate',
    origin: 'synthetic',
    source: stressIncompat,
  });

  // Synthetic Stress Case B: Retrograde + Combust + Graha Yuddha (Winner/Loser/Undetermined) + Gandanta
  const stressWarAndRetro = JSON.parse(JSON.stringify(synthAw.layerCInput)) as typeof synthAw.layerCInput;
  const applyStressConds = (byPlanetObj: Record<string, Record<string, unknown>> | undefined) => {
    if (!byPlanetObj) return;
    if (byPlanetObj.Venus) {
      byPlanetObj.Venus.isRetrograde = true;
      byPlanetObj.Venus.isCombust = true;
      byPlanetObj.Venus.sunSeparationDeg = 3.2;
      byPlanetObj.Venus.combustionOrbDeg = 8.0;
      byPlanetObj.Venus.inGrahaYuddha = true;
      byPlanetObj.Venus.grahaYuddhaOpponent = 'Mars';
      byPlanetObj.Venus.grahaYuddhaRole = 'winner';
      byPlanetObj.Venus.isGandanta = true;
    }
    if (byPlanetObj.Mars) {
      byPlanetObj.Mars.inGrahaYuddha = true;
      byPlanetObj.Mars.grahaYuddhaOpponent = 'Venus';
      byPlanetObj.Mars.grahaYuddhaRole = 'loser';
    }
    if (byPlanetObj.Saturn) {
      byPlanetObj.Saturn.inGrahaYuddha = true;
      byPlanetObj.Saturn.grahaYuddhaOpponent = 'Jupiter';
      byPlanetObj.Saturn.grahaYuddhaRole = 'undetermined';
    }
  };
  applyStressConds((stressWarAndRetro.natalInvariant.localModules?.localVedicConditions?.data as Record<string, unknown> | undefined)?.byPlanet as Record<string, Record<string, unknown>> | undefined);
  applyStressConds((stressWarAndRetro.natalInvariant.providerExtendedDatasets?.localVedicConditions as Record<string, unknown> | undefined)?.byPlanet as Record<string, Record<string, unknown>> | undefined);
  chartsToAudit.push({
    id: 'synthetic_graha_yuddha_retro_combust_stress',
    origin: 'synthetic',
    source: stressWarAndRetro,
  });

  // Synthetic Stress Case C: D1 Debilitated vs D9 Exalted Divergence (No Auto-Cancellation)
  const stressD1D9 = JSON.parse(JSON.stringify(synthAw.layerCInput)) as typeof synthAw.layerCInput;
  const d9Div = stressD1D9.natalInvariant.frames.vedicLahiri.data?.vargas?.chartsByDivision?.D9 as Record<string, unknown> | undefined;
  if (d9Div && Array.isArray(d9Div.planets)) {
    d9Div.planets = (d9Div.planets as Array<Record<string, unknown>>).map((p) =>
      p.name === 'Jupiter' ? { ...p, sign: 'Cancer', dignity: 'Exalted', house: 9 } : p
    );
  }
  chartsToAudit.push({
    id: 'synthetic_d1_d9_polarity_divergence',
    origin: 'synthetic',
    source: stressD1D9,
  });

  const strictProvBundle = {
    k01: buildAnalyticalEvidenceRepository(realChris4.layerCInput),
  };
  const k02StrictChris4 = evaluateK02FromRepository(strictProvBundle.k01, { strictNonProvisional: true });

  const adminSrc = fs.readFileSync(path.resolve(process.cwd(), 'server/routes/admin.ts'), 'utf8');
  const labSrc = fs.readFileSync(path.resolve(process.cwd(), 'components/admin/V2ChartEngineLaboratory.tsx'), 'utf8');
  const chatSrc = fs.readFileSync(path.resolve(process.cwd(), 'server/services/geminiOrchestrator.ts'), 'utf8');
  const publicDir = path.resolve(process.cwd(), 'public');
  const distDir = path.resolve(process.cwd(), 'dist');
  const akFiles = fs
    .readdirSync(path.resolve(process.cwd(), 'server/services/analyticalKernel'))
    .filter((f) => f.endsWith('.ts'));
  const akNodeBuiltinOffenders = akFiles.filter((f) =>
    /from\s+['"]node:|import\s*\(\s*['"]node:|require\(\s*['"]node:/.test(
      fs.readFileSync(path.resolve(process.cwd(), 'server/services/analyticalKernel', f), 'utf8')
    )
  );

  const regressionSummary: Array<Record<string, unknown>> = Array.isArray(resumeCache.regressionSummary)
    ? resumeCache.regressionSummary
    : [];
  let totalK02SignalsRecomputed = Number(resumeCache.totalK02SignalsRecomputed ?? 0);
  const allMathFailures: string[] = [];

  if (shouldRunArea(2) || shouldRunArea(3) || shouldRunArea(5)) {
    regressionSummary.length = 0;
    totalK02SignalsRecomputed = 0;
  for (const ch of chartsToAudit) {
    const bA = buildAnalyticalKernelK02Bundle(ch.source);
    const bB = buildAnalyticalKernelK02Bundle(ch.source);

    // 1. Determinism check (ignoring timestamps)
    const normStr = (x: unknown) =>
      JSON.stringify(x, (k, v) => (k === 'generatedAtUtc' || k === 'preparedAtUtc' ? 'FIXED' : v));
    assert(normStr(bA.k01Repository) === normStr(bB.k01Repository), `${ch.id}: K01 non-deterministic`);
    assert(normStr(bA.k02State) === normStr(bB.k02State), `${ch.id}: K02 non-deterministic`);

    // 2. Uniqueness of IDs + DAG cycle check + zero unregistered rules
    const allEv = [...bA.k01Repository.natalEvidence, ...bA.k01Repository.temporalEvidence];
    const uniqEv = new Set(allEv.map((e) => e.evidenceId));
    assert(uniqEv.size === allEv.length, `${ch.id}: duplicate evidenceId`);
    assert(bA.k01Repository.lineageGraph.cycleCheckPassed === true, `${ch.id}: lineage cycle`);

    const uniqImp = new Set(bA.k02State.impactContracts.map((i) => i.impactId));
    assert(uniqImp.size === bA.k02State.impactContracts.length, `${ch.id}: duplicate impactId`);

    const uniqExec = new Set(bA.k02State.ruleExecutionSummary.records.map((r) => r.executionId));
    assert(uniqExec.size === bA.k02State.ruleExecutionSummary.records.length, `${ch.id}: duplicate executionId`);
    assert(bA.k02State.ruleExecutionSummary.unregisteredRuleRejections === 0, `${ch.id}: unregistered rule`);

    // Verify Jaimini Chara Karaka + Arudha Pada extraction on real Chris 4 & real AstroWay Chris 4
    if (ch.id === 'real_freeastroapi_chris4') {
      const charaEvs = bA.k01Repository.natalEvidence.filter((e) => e.observation.code === 'JAIMINI_CHARA_KARAKA');
      const padaEvs = bA.k01Repository.natalEvidence.filter((e) => e.observation.code === 'JAIMINI_ARUDHA_PADA');
      assert(charaEvs.length === 7, `Chris 4 expected 7 JAIMINI_CHARA_KARAKA items, got ${charaEvs.length}`);
      assert(padaEvs.length === 12, `Chris 4 expected 12 JAIMINI_ARUDHA_PADA items, got ${padaEvs.length}`);
    }
    if (ch.id === 'real_astroway_chris4') {
      const charaEvs = bA.k01Repository.natalEvidence.filter((e) => e.observation.code === 'JAIMINI_CHARA_KARAKA');
      const padaEvs = bA.k01Repository.natalEvidence.filter((e) => e.observation.code === 'JAIMINI_ARUDHA_PADA');
      const bhavaEvs = bA.k01Repository.natalEvidence.filter((e) => e.observation.code === 'BHAVABALA_HOUSE_STRENGTH');
      const sbSubEvs = bA.k01Repository.natalEvidence.filter((e) => e.observation.code === 'SHADBALA_SUBCOMPONENT_BUCKET');
      const sbMajorEvs = bA.k01Repository.natalEvidence.filter((e) => e.observation.code === 'SHADBALA_MAJOR_SIX_BALA');
      const vargaEvs = bA.k01Repository.natalEvidence.filter((e) => e.observation.code === 'VEDIC_VARGA_PLACEMENT');
      const ishtaEvs = bA.k01Repository.natalEvidence.filter((e) => e.observation.code === 'ISHTA_KASHTA_PHALA');
      const dashaEvs = bA.k01Repository.natalEvidence.filter((e) => e.observation.code === 'VIMSHOTTARI_NATAL_MAHADASHA');
      const ketuVargas = vargaEvs.filter((e) => e.subject.id === 'Ketu');
      assert(charaEvs.length === 8, `Real AstroWay Chris 4 expected 8 JAIMINI_CHARA_KARAKA items, got ${charaEvs.length}`);
      assert(padaEvs.length === 12, `Real AstroWay Chris 4 expected 12 JAIMINI_ARUDHA_PADA items, got ${padaEvs.length}`);
      assert(bhavaEvs.length === 12 && bhavaEvs.every((e) => e.verification.propagatedTrust === 'provisional'), `Real AstroWay Chris 4 expected 12 provisional BHAVABALA_HOUSE_STRENGTH items, got ${bhavaEvs.length}`);
      assert(sbMajorEvs.length === 7 && sbMajorEvs.every((e) => e.verification.propagatedTrust === 'provisional'), `Real AstroWay Chris 4 expected 7 provisional SHADBALA_MAJOR_SIX_BALA items, got ${sbMajorEvs.length}`);
      assert(sbSubEvs.length > 0, `Real AstroWay Chris 4 expected preserved SHADBALA_SUBCOMPONENT_BUCKET items, got ${sbSubEvs.length}`);
      assert(vargaEvs.length === 160 && ketuVargas.length === 16, `Real AstroWay Chris 4 expected 160 varga items (16 Ketu), got ${vargaEvs.length} (${ketuVargas.length} Ketu)`);
      assert(ishtaEvs.length === 7, `Real AstroWay Chris 4 expected 7 ISHTA_KASHTA_PHALA items, got ${ishtaEvs.length}`);
      assert(dashaEvs.length === 9, `Real AstroWay Chris 4 expected 9 VIMSHOTTARI_NATAL_MAHADASHA items, got ${dashaEvs.length}`);
    }
    if (ch.id === 'real_astroway_chris4_hybrid_local_av') {
      const bavEvs = bA.k01Repository.natalEvidence.filter((e) => e.observation.code === 'ASHTAKAVARGA_BHINNA_BAV');
      const shodhanaEvs = bA.k01Repository.natalEvidence.filter((e) => e.observation.code === 'ASHTAKAVARGA_SHODHANA_PINDA');
      assert(bavEvs.length === 7 && shodhanaEvs.length === 7, `Hybrid Chris 4 expected preserved Ashtakavarga derivatives (7 BAV, 7 Shodhana), got ${bavEvs.length}/${shodhanaEvs.length}`);
    }

    // Verify Graha Yuddha + Retrogression + Combustion + Gandanta stress behavior
    if (ch.id === 'synthetic_graha_yuddha_retro_combust_stress') {
      const venusMods = bA.k02State.subjectStates.Venus.overlays.modification.modifiers.map((m) => m.modifierType);
      assert(
        venusMods.includes('retrograde') && venusMods.includes('combust') && venusMods.includes('graha_yuddha') && venusMods.includes('gandanta'),
        `Stress case failed to surface Venus modifiers: ${venusMods.join(',')}`
      );
      const marsWar = bA.k02State.subjectStates.Mars.ruleExecutions.find((r) => r.ruleId === 'K02_VULNERABILITY_GRAHA_YUDDHA');
      const satWar = bA.k02State.subjectStates.Saturn.ruleExecutions.find((r) => r.ruleId === 'K02_VULNERABILITY_GRAHA_YUDDHA');
      assert(marsWar?.numericalResult === -1 && satWar?.numericalResult === -0.25, 'Graha Yuddha role scoring mismatch in stress case.');
    }

    // Verify D1/D9 divergence conflict preservation without auto-cancellation
    if (ch.id === 'synthetic_d1_d9_polarity_divergence') {
      const d1d9Conf = bA.k02State.subjectStates.Jupiter.overlays.conflict.conflicts.find(
        (c) => c.conflictType === 'd1_d9_dignity_divergence'
      );
      assert(
        Boolean(d1d9Conf) && d1d9Conf?.resolutionStatus === 'unresolved_preserved_for_k05_k07',
        'D1 vs D9 polarity divergence conflict was not preserved.'
      );
    }

    // 3. PHI Exclusion & Empirical status guards
    const tempIds = new Set(bA.k01Repository.temporalEvidence.map((e) => e.evidenceId));
    const natalMap = new Map(bA.k01Repository.natalEvidence.map((e) => [e.evidenceId, e]));
    for (const p of bA.k02State.phiReadyProjections) {
      assert(p.excludedBoundaries.excludedK03StructuralAuthority, `${ch.id}: K03 leak`);
      assert(p.excludedBoundaries.excludedTemporalDashaGochar, `${ch.id}: K09 temporal leak`);
      assert(p.excludedBoundaries.excludedDomainImportance, `${ch.id}: K04 domain leak`);
      assert(p.excludedBoundaries.excludedArbitraryWeights, `${ch.id}: arbitrary weights leak`);
      for (const id of p.deduplicatedEvidenceIds) {
        assert(!tempIds.has(id), `${ch.id}: temporal ID leaked into PHI`);
        const ev = natalMap.get(id);
        assert(
          Boolean(
            ev &&
              ev.observation.code !== 'VEDIC_D1_HOUSE_LORD_PLACEMENT' &&
              ev.observation.code !== 'KP_FOUR_LEVEL_SIGNIFICATORS' &&
              ev.observation.code !== 'JAIMINI_CHARA_KARAKA'
          ),
          `${ch.id}: P08 noise leaked into PHI`
        );
      }
      for (const grp of p.partialOverlapGroups) {
        for (const sid of grp.secondaryEvidenceIds) {
          assert(!p.deduplicatedEvidenceIds.includes(sid), `${ch.id}: overlap double-counting`);
        }
      }
    }

    // 4. Area 5 Empirical Non-Validation Guard
    for (const subj of PLANETARY_STATE_SUBJECTS) {
      const rel = bA.k02State.subjectStates[subj].overlays.reliability;
      assert(rel.externalValidationAchieved === false, `${ch.id}/${subj}: externalValidationAchieved illegally true`);
      assert(rel.empiricalStatus === 'not_validated', `${ch.id}/${subj}: empiricalStatus illegally validated`);
    }

    // 5. Area 2 Independent K02 Math Recomputation
    const mathRes = recomputeAndAuditK02Math(ch.id, bA.k02State, bA.k01Repository);
    totalK02SignalsRecomputed += mathRes.checkedSignals;
    allMathFailures.push(...mathRes.failures);

    regressionSummary.push({
      chartId: ch.id,
      origin: ch.origin,
      natalEvidence: bA.k01Repository.natalEvidence.length,
      temporalEvidence: bA.k01Repository.temporalEvidence.length,
      jaiminiEvidence: bA.k01Repository.natalEvidence.filter((e) => e.observation.code.startsWith('JAIMINI_')).length,
      overlaps: bA.k01Repository.lineageGraph.overlapRelations.length,
      k02RuleEvaluations: bA.k02State.ruleExecutionSummary.totalEvaluations,
      countsByStatus: bA.k02State.ruleExecutionSummary.countsByStatus,
      impactContracts: bA.k02State.impactContracts.length,
      k02MathSignalsVerified: mathRes.checkedSignals,
      k02MathFailures: mathRes.failures.length,
    });
  }

  assert(allMathFailures.length === 0, `K02 math recomputation failures: ${allMathFailures.join(' | ')}`);
  assert(vargaCellsChecked === 160 && vargaCellsMismatched === 0, `Varga mismatch: ${vargaDiffs.join(', ')}`);
  assert(bavMismatches === 0 && savMismatches === 0 && shodhanaValid, `AV mismatch bav=${bavMismatches} sav=${savMismatches}`);
  assert(nakBodiesMatched === 10 && kpCuspsSubMatched === 12, `Nakshatra/KP Sub mismatch: bodies=${nakBodiesMatched}/10 (${nakBodyDiffs.join('; ')}), cusps=${kpCuspsSubMatched}/12`);
  assert(jaiminiKarakasMatched === 7, `Jaimini Chara Karakas mismatch: ${jaiminiKarakasMatched}/7`);
  assert(vimshottariBalanceDeltaYears < 0.005, `Vimshottari balance delta too large: ${vimshottariBalanceDeltaYears}`);
  assert(
    k02StrictChris4.ruleExecutionSummary.countsByStatus.excluded_by_provisional_gate > 0,
    'Strict non-provisional gate failed on Chris 4 real export.'
  );
    saveResumeArea('regressionSummary', regressionSummary);
    saveResumeArea('totalK02SignalsRecomputed', totalK02SignalsRecomputed);
    console.log(`[Areas 2,3,5] Independent Math, 10-Chart Regression & Empirical Guard PASSED (${regressionSummary.length}/10 charts)`);
  }

  // Area 4: Independent K03/K04 5-Stage Pipeline, Registry & DCI Sum-of-Squares Audit
  const regSnapAudit = exportRuleRegistrySnapshot();
  assert(
    regSnapAudit.totalRules === 19 &&
      (regSnapAudit.r04TotalRules ?? 0) === 27 &&
      (regSnapAudit.r07TotalModels ?? 0) === 55,
    `Registry snapshot completeness mismatch: K02=${regSnapAudit.totalRules}, R04=${regSnapAudit.r04TotalRules}, R07=${regSnapAudit.r07TotalModels}`
  );

  const k03K04AuditMatrix: Array<Record<string, unknown>> = Array.isArray(resumeCache.k03K04AuditMatrix)
    ? resumeCache.k03K04AuditMatrix
    : [];
  if (shouldRunArea(4)) {
    k03K04AuditMatrix.length = 0;
  for (const ch of chartsToAudit) {
    const t0 = Date.now();
    const fullA = buildAnalyticalKernelK03K04Bundle(ch.source);
    const t1 = Date.now();
    const fullB = buildAnalyticalKernelK03K04Bundle(ch.source);

    const normFull = (x: unknown) =>
      JSON.stringify(x, (k, v) =>
        k === 'generatedAtUtc' || k === 'preparedAtUtc'
          ? 'FIXED'
          : k === 'durationMs' || k === 'totalDurationMs'
          ? 0
          : v
      );
    assert(normFull(fullA) === normFull(fullB), `${ch.id}: K01-K04 5-stage pipeline non-deterministic`);
    assert(fullA.k03Pass1Authority.relationalContextApplied === false, `${ch.id}: K03 pass 1 must not use relationalContext`);
    assert(fullA.k03Authority.relationalContextApplied === true, `${ch.id}: K03 pass 2 must apply relationalContext`);
    assert(fullA.k04Relational.nig.verificationStats.duplicateIdCount === 0, `${ch.id}: NIG duplicate IDs`);
    assert(fullA.k04Relational.nig.verificationStats.unresolvedEvidenceRefCount === 0, `${ch.id}: NIG unresolved evidence refs`);
    assert(fullA.k04Relational.nig.verificationStats.danglingEndpointCount === 0, `${ch.id}: NIG dangling endpoints`);

    // Independent DCI recomputation from terminalBasins (sum of squared proportions, zero renormalization)
    const d1Frame = fullA.k04Relational.dispositorAnalysis.primaryD1Frame;
    if (d1Frame && d1Frame.dci.expectedPopulationCount > 0 && d1Frame.dci.dci !== null) {
      const indepDci = Number(
        d1Frame.terminalBasins
          .reduce(
            (acc, b) => acc + (b.assignedEntities.length / d1Frame.dci.expectedPopulationCount) ** 2,
            0
          )
          .toFixed(6)
      );
      assert(
        Math.abs(indepDci - d1Frame.dci.dci) < 1e-6,
        `${ch.id}: Independent DCI mismatch expected=${indepDci}, got=${d1Frame.dci.dci}`
      );
    }

    k03K04AuditMatrix.push({
      chartId: ch.id,
      durationMs: Math.max(0, t1 - t0),
      k03Pass1CearCount: fullA.k03Pass1Authority.cearRecords.length,
      k03Pass2CearCount: fullA.k03Authority.cearRecords.length,
      nigNodes: fullA.k04Relational.nig.verificationStats.totalNodes,
      nigEdges: fullA.k04Relational.nig.verificationStats.totalEdges,
      d1Dci: d1Frame?.dci.dci ?? null,
      d1BasinCount: d1Frame?.terminalBasins.length ?? 0,
      duplicateIdCount: fullA.k04Relational.nig.verificationStats.duplicateIdCount,
      unresolvedEvidenceRefCount: fullA.k04Relational.nig.verificationStats.unresolvedEvidenceRefCount,
      danglingEndpointCount: fullA.k04Relational.nig.verificationStats.danglingEndpointCount,
    });
  }
    saveResumeArea('k03K04AuditMatrix', k03K04AuditMatrix);
    console.log(`[Area 4] K03 & K04 10-Chart Audit PASSED (${k03K04AuditMatrix.length}/10 charts)`);
  }

  const k05ToK07AuditMatrix: Array<Record<string, unknown>> = Array.isArray(resumeCache.k05ToK07AuditMatrix)
    ? resumeCache.k05ToK07AuditMatrix
    : [];
  if (shouldRunArea(6)) {
    k05ToK07AuditMatrix.length = 0;
  for (const ch of chartsToAudit) {
    const t0 = Date.now();
    const full07A = buildAnalyticalKernelK01ToK07Bundle(ch.source);
    const t1 = Date.now();
    const full07B = buildAnalyticalKernelK01ToK07Bundle(ch.source);

    const norm07 = (x: unknown) =>
      JSON.stringify(x, (k, v) =>
        k === 'generatedAtUtc' || k === 'preparedAtUtc' || k === 'measuredAtUtc'
          ? 'FIXED'
          : k === 'durationMs' || k === 'totalDurationMs'
          ? 0
          : v
      );

    assert(norm07(full07A) === norm07(full07B), `${ch.id}: K01-K07 8-stage pipeline non-deterministic`);
    assert(full07A.manifest.stageOrder.length === 8, `${ch.id}: K01-K07 manifest stageOrder must have 8 stages`);
    assert(full07A.k05Interaction.empiricalStatus === 'not_validated', `${ch.id}: K05 empiricalStatus not_validated violated`);
    assert(full07A.k06Structural.empiricalStatus === 'not_validated', `${ch.id}: K06 empiricalStatus not_validated violated`);
    assert(full07A.k07Conflict.empiricalStatus === 'not_validated', `${ch.id}: K07 empiricalStatus not_validated violated`);

    const cirIds = new Set(full07A.k07Conflict.cirRecords.map((c) => c.conflictId));
    const rerIds = new Set(full07A.k07Conflict.reconciliationExecutionRecords.map((r) => r.id));
    assert(cirIds.size === full07A.k07Conflict.cirRecords.length, `${ch.id}: duplicate K07 conflictId`);
    assert(rerIds.size === full07A.k07Conflict.reconciliationExecutionRecords.length, `${ch.id}: duplicate K07 RER id`);
    assert(
      full07A.k07Conflict.reconciliationExecutionRecords.every(
        (r) =>
          cirIds.has(r.conflictRef) &&
          r.reconciliationLedgerStages.length === 6 &&
          r.empiricalStatus === 'not_validated'
      ),
      `${ch.id}: K07 RER reference integrity or 6-stage ledger violated`
    );
    assert(
      full07A.k07Conflict.cirRecords.every(
        (c) =>
          c.reconciliationRefs.length === 1 &&
          rerIds.has(c.reconciliationRefs[0]) &&
          c.reconciliationStatus !== 'pending_phase7_reconciliation' &&
          c.empiricalStatus === 'not_validated'
      ),
      `${ch.id}: K07 CIR reconciliation linkage or empiricalStatus violated`
    );
    assert(
      full07A.k07Conflict.issueRegisterFindingsSummary.every((i) => i.autoResolved === false),
      `${ch.id}: Package 04 Issue Register item illegally autoResolved`
    );

    const eff = analyzeK01ToK07RepresentationEfficiency(full07A, { normalizeVolatileFields: true });
    assert(
      eff.orderedSizeInvariantHolds &&
        eff.focusedBytes < eff.normalizedBytes &&
        eff.normalizedBytes < eff.expandedBytes,
      `${ch.id}: 3-tier representation byte invariant violated (focused=${eff.focusedBytes}, normalized=${eff.normalizedBytes}, expanded=${eff.expandedBytes})`
    );

    k05ToK07AuditMatrix.push({
      chartId: ch.id,
      durationMs: Math.max(0, t1 - t0),
      k05PmlEntries: full07A.k05Interaction.pml.entries.length,
      k05CycleSafeguards:
        full07A.k05Interaction.dependencyTransmissionRecords.cyclicDispositorSafeguards.length,
      k06Findings: full07A.k06Structural.countsSummary.totalFindings,
      k06ActivePatterns: full07A.k06Structural.countsSummary.activeEmergentPatterns,
      k07Cirs: full07A.k07Conflict.countsSummary.totalCirs,
      k07Rers: full07A.k07Conflict.countsSummary.totalRers,
      k07Families: full07A.k07Conflict.countsSummary.familiesRepresented,
      k07Classes: full07A.k07Conflict.countsSummary.relationshipClassesRepresented,
      k07Mechanisms: full07A.k07Conflict.countsSummary.mechanismsRepresented,
      k07ActiveNcsFingerprints:
        full07A.k07Conflict.natalConflictSignature.countsSummary.activeFingerprintsCount,
      expandedBytes: eff.expandedBytes,
      normalizedBytes: eff.normalizedBytes,
      focusedBytes: eff.focusedBytes,
    });
  }
    saveResumeArea('k05ToK07AuditMatrix', k05ToK07AuditMatrix);
    console.log(`[Area 6] K05–K07 10-Chart Audit PASSED (${k05ToK07AuditMatrix.length}/10 charts)`);
  }

  // Area 7: Consolidated Q01 (CQIF v1.0) Audit across Multi-Chart Matrix (QL01–QL20)
  const qlChecksPassed: string[] = Array.isArray(resumeCache.qlChecksPassed) ? resumeCache.qlChecksPassed : [];
  const q01AuditMatrix: Array<Record<string, unknown>> = Array.isArray(resumeCache.q01AuditMatrix)
    ? resumeCache.q01AuditMatrix
    : [];
  const q01RegSnap = getQ01RegistrySnapshot();
  assert(
    q01RegSnap.r07ModelIds.length === 30 &&
      q01RegSnap.normalizationCount === 8 &&
      q01RegSnap.aggregationCount === 8 &&
      q01RegSnap.weightingCount === 6 &&
      q01RegSnap.sensitivityCount === 6 &&
      q01RegSnap.rankingModeCount === 6 &&
      q01RegSnap.experimentModeCount === 6,
    'QL01 failed: Q01 registry model catalog mismatch'
  );
  if (shouldRunArea(7)) {
    qlChecksPassed.length = 0;
    q01AuditMatrix.length = 0;
  qlChecksPassed.push('QL01_registry_catalog_counts');

  for (const ch of chartsToAudit) {
    const full07 = buildAnalyticalKernelK01ToK07Bundle(ch.source);
    const qt0 = Date.now();
    const q01A = evaluateQ01FromK07Bundle(full07);
    const qt1 = Date.now();
    const q01B = evaluateQ01FromK07Bundle(full07);

    const normQ = (x: unknown) =>
      JSON.stringify(x, (k, v) =>
        k === 'generatedAtUtc' || k === 'measuredAtUtc' ? 'FIXED' : k === 'durationMs' || k === 'totalDurationMs' ? 0 : v
      );

    assert(normQ(q01A.expandedDiagnostic) === normQ(q01B.expandedDiagnostic), `${ch.id}: QL02 Q01 non-deterministic`);
    assert(
      q01A.stageOrder.length === 12 &&
        Q01_STAGE_ORDER.every((s, idx) => q01A.stageTelemetry[idx]?.stageId === s) &&
        q01A.sourceChartImmutabilityVerified === true,
      `${ch.id}: QL03 Q01 12-stage order or source immutability broken`
    );
    assert(
      Object.keys(q01A.expandedDiagnostic).length === 16 &&
        q01A.expandedDiagnostic.metadata.compositeValue === null &&
        q01A.expandedDiagnostic.metadata.compositeAuthorized === false &&
        q01A.empiricalStatus === 'not_validated',
      `${ch.id}: QL04 QIP 16-collection or null compositeValue contract broken`
    );
    assert(
      q01A.representationEfficiency.orderedSizeInvariantHolds &&
        q01A.representationEfficiency.focusedBytes < q01A.representationEfficiency.normalizedBytes &&
        q01A.representationEfficiency.normalizedBytes < q01A.representationEfficiency.expandedBytes,
      `${ch.id}: QL05 3-tier QIP UTF-8 byte order violated`
    );

    // Independent recomputation of Synthetic A01 weighted arithmetic mean (zero Q01 code reuse)
    const synInds = q01A.expandedDiagnostic.indicatorRecords.filter(
      (i) => i.indexId === q01A.syntheticImdDemonstrations.imds.compensatoryLinearImd.indexId &&
        (i.indicatorKey === 'syn_cap_alpha' || i.indicatorKey === 'syn_cap_beta' || i.indicatorKey === 'syn_cap_gamma_n06')
    );
    const indepWeights: Record<string, number> = { syn_cap_alpha: 0.5, syn_cap_beta: 0.3, syn_cap_gamma_n06: 0.2 };
    const indepA01 = Number(
      synInds.reduce((acc, i) => acc + (i.normalizedValue ?? 0) * (indepWeights[i.indicatorKey] ?? 0), 0).toFixed(6)
    );
    const reportedA01 = q01A.syntheticImdDemonstrations.aggregationMatrixA01ToA08.A01 ?? -999;
    assert(
      Math.abs(indepA01 - reportedA01) < 1e-6,
      `${ch.id}: QL06 independent A01 recomputation mismatch (${indepA01} vs ${reportedA01})`
    );

    // Independent linear attribution sum === 1.0 + non-linear refusal check
    const linTrace = q01A.syntheticImdDemonstrations.linearTraceA01;
    const linSum = (linTrace.linearShares ?? []).reduce((a, s) => a + (s.contributionShare ?? 0), 0);
    assert(
      linTrace.linearAttributionSupported === true &&
        Math.abs(linSum - 1.0) < 1e-6 &&
        q01A.syntheticImdDemonstrations.nonlinearRefusalTraceA02.linearAttributionSupported === false &&
        q01A.syntheticImdDemonstrations.nonlinearRefusalTraceA02.linearShares === null &&
        q01A.syntheticImdDemonstrations.controlledExperiments6Modes.every((e) => e.baselineMutated === false),
      `${ch.id}: QL07 tracing/experiment invariants violated`
    );

    // Independent competing-channel arithmetic check
    const chBal = q01A.syntheticImdDemonstrations.channelBalanceHighTension;
    assert(
      Math.abs(chBal.netBalance - (chBal.supportingSumS - chBal.constrainingSumC)) < 1e-6 &&
        Math.abs(chBal.combinedIntensity - (chBal.supportingSumS + chBal.constrainingSumC)) < 1e-6 &&
        chBal.highCoexistenceTension === true,
      `${ch.id}: QL08 competing channel balance independent math mismatch`
    );

    q01AuditMatrix.push({
      chartId: ch.id,
      durationMs: Math.max(0, qt1 - qt0),
      indicatorsCount: q01A.expandedDiagnostic.indicatorRecords.length,
      dimensionsCount: q01A.expandedDiagnostic.dimensionRecords.length,
      sensitivityScenariosCount: q01A.expandedDiagnostic.sensitivityScenarios.length,
      rankingsCount: q01A.expandedDiagnostic.rankingResults.length,
      experimentsCount: q01A.expandedDiagnostic.experimentRuns.length,
      indepA01Check: indepA01,
      reportedA01,
      focusedBytes: q01A.representationEfficiency.focusedBytes,
      normalizedBytes: q01A.representationEfficiency.normalizedBytes,
      expandedBytes: q01A.representationEfficiency.expandedBytes,
      compositeValue: q01A.expandedDiagnostic.metadata.compositeValue,
    });
  }
  qlChecksPassed.push(
    'QL02_q01_deterministic',
    'QL03_12_stages_immutable',
    'QL04_16_collections_null_composite',
    'QL05_3_tier_byte_order',
    'QL06_independent_a01_recomputed',
    'QL07_linear_sum1_and_nonlinear_refusal',
    'QL08_competing_channel_recomputed'
  );

  assert(
    akNodeBuiltinOffenders.length === 0,
    `QL09 failed: node:* imports found in analyticalKernel: ${akNodeBuiltinOffenders.join(', ')}`
  );
  qlChecksPassed.push('QL09_zero_node_builtins_in_analytical_kernel');

  assert(
    adminSrc.includes('evaluateQ01FromK07Bundle') &&
      adminSrc.includes('q01Ms') &&
      adminSrc.includes('q01QuantitativeIntelligenceBytes') &&
      adminSrc.includes('q01FocusedSummaryBytes') &&
      adminSrc.includes('q01NormalizedCanonicalBytes') &&
      adminSrc.includes('q01DemosAndRegistryBytes'),
    'QL10 failed: admin.ts missing Q01 pipeline invocation or UTF-8 byte telemetry'
  );
  assert(
    labSrc.includes('q01_01_metadata_guarantees') &&
      labSrc.includes('q01_16_efficiency_telemetry') &&
      labSrc.includes('Q01 Expanded Bundle JSON'),
    'QL11 failed: V2ChartEngineLaboratory.tsx missing 16 Q01 UI sections or download buttons'
  );
  qlChecksPassed.push('QL10_admin_q01_telemetry_wired', 'QL11_lab_16_sections_and_downloads_wired');

  const docsOk =
    fs.existsSync(path.resolve(process.cwd(), 'docs/QUANTITATIVE_KERNEL_Q01.md')) &&
    fs.readFileSync(path.resolve(process.cwd(), 'docs/ANALYTICAL_KERNEL_K07.md'), 'utf8').includes('QUANTITATIVE_KERNEL_Q01.md') &&
    fs.readFileSync(path.resolve(process.cwd(), 'docs/UPCOMING_ENGINE_ARCHITECTURE.md'), 'utf8').includes('QUANTITATIVE_KERNEL_Q01.md');
  assert(docsOk, 'QL12 failed: Q01 specification documentation or cross-references missing');
  qlChecksPassed.push('QL12_q01_docs_and_crossrefs_present');

  const hasLeakedFixtureOrSpec = (dirPath: string): string[] => {
    if (!fs.existsSync(dirPath)) return [];
    const bad: string[] = [];
    const walk = (p: string) => {
      for (const entry of fs.readdirSync(p, { withFileTypes: true })) {
        const full = path.join(p, entry.name);
        if (entry.isDirectory()) {
          walk(full);
        } else if (
          entry.name.endsWith('.md') ||
          full.includes('v2-offline-verification-fixtures') ||
          full.includes('astroway-chris4')
        ) {
          bad.push(full);
        }
      }
    };
    walk(dirPath);
    return bad;
  };
  assert(
    hasLeakedFixtureOrSpec(publicDir).length === 0,
    'QL13 failed: Spec markdown or private verification fixture found inside public/'
  );
  qlChecksPassed.push('QL13_public_clean_no_fixtures_or_specs');

  // QL14: Ordinal D1 dignity N04 non-cardinalization preserved across audited charts
  const ql14Sample = evaluateQ01FromK07Bundle(buildAnalyticalKernelK01ToK07Bundle(chartsToAudit[0].source));
  const ql14OrdinalInds = ql14Sample.expandedDiagnostic.indicatorRecords.filter(
    (i) => i.normalizationMethodId === 'N04'
  );
  assert(
    ql14OrdinalInds.length >= 7 &&
      ql14OrdinalInds.every(
        (i) =>
          i.scale.scaleType === 'ordinal' &&
          i.scale.isCardinalized === false &&
          i.ordinalDetails?.isCardinalized === false
      ),
    'QL14 failed: N04 ordinal D1 dignity lost non-cardinal preservation'
  );
  qlChecksPassed.push('QL14_ordinal_d1_dignity_non_cardinalized');

  // QL15: R08 6-class usage policy gates (disclosure-gated consumer, empirically_supported blocked, W05 experimental/diagnostic, W06 fail-closed without calibration)
  assert(
    !checkQ01UsagePolicy(Q01_REAL_CHART_NON_COMPOSITE_PROOF_IMD.indexId, 'consumer').eligible &&
      checkQ01UsagePolicy(Q01_REAL_CHART_NON_COMPOSITE_PROOF_IMD.indexId, 'consumer', {
        consumerDisclosureVerified: true,
      }).eligible &&
      !checkQ01UsagePolicy(Q01_REAL_CHART_NON_COMPOSITE_PROOF_IMD.indexId, 'empirically_supported', {
        consumerDisclosureVerified: true,
      }).eligible &&
      !checkQ01UsagePolicy('W05', 'analytical').eligible &&
      checkQ01UsagePolicy('W05', 'experimental').eligible &&
      !checkQ01UsagePolicy('W06', 'analytical').eligible &&
      !checkQ01UsagePolicy('W06', 'experimental').eligible &&
      checkQ01UsagePolicy('W06', 'experimental', { calibrationEvidenceVerified: true }).eligible,
    'QL15 failed: R08 6-class consumer disclosure or W05/W06 calibration gate violated'
  );
  qlChecksPassed.push('QL15_r08_usage_policy_and_w06_tier_gates');

  // QL16: Issue #5 Sun 5.0R vs 6.5R sensitivity probe flips cleanly without mutating baseline
  const ql16Issue5 = ql14Sample.realChartDemonstrations.sunIssue5ThresholdSensitivity;
  assert(
    ql16Issue5 !== null &&
      ql16Issue5.scenarioCode === 'QS03' &&
      ql16Issue5.passFailFlipped === true &&
      ql16Issue5.baselineMutated === false,
    'QL16 failed: Issue #5 Sun 5.0R vs 6.5R QS03 flip missing'
  );
  qlChecksPassed.push('QL16_issue5_sun_threshold_qs03_flip');

  // QL17: All 6 ranking modes + cross-category blocking + Pareto >=2-dimension guard
  let ql17ParetoGuarded = false;
  try {
    evaluateQ01Ranking({
      indexId: 'ql17',
      mode: 'pareto_multi_objective',
      entities: [
        { entityId: 'A', scalarValue: 0.5, vectorDimensions: { x: 0.5 } },
        { entityId: 'B', scalarValue: 0.6, vectorDimensions: { x: 0.6 } },
      ],
      paretoDimensions: [{ dimensionId: 'x', direction: 'higher_better' }],
    });
  } catch (err) {
    ql17ParetoGuarded = err instanceof Q01ScaleCompatibilityError;
  }
  assert(
    Object.keys(ql14Sample.syntheticImdDemonstrations.rankingByMode).length === 6 &&
      ql14Sample.realChartDemonstrations.blockedCrossCategoryPairCount >= 5 &&
      ql17ParetoGuarded,
    'QL17 failed: 6 ranking modes, cross-category isolation, or Pareto 2-dim guard failed'
  );
  qlChecksPassed.push('QL17_6_ranking_modes_cross_category_and_pareto_guard');

  // QL18: Stage 3 independence & Shadbala/BAV overlap deduplication + real N05/K05 gating on FreeAstroAPI chart
  const freeAstroAuditChart = chartsToAudit.find((c) => c.id === 'real_freeastroapi_chris4') ?? chartsToAudit[0];
  const ql18Q01 = evaluateQ01FromK07Bundle(buildAnalyticalKernelK01ToK07Bundle(freeAstroAuditChart.source));
  const ql18QualK05 = ql18Q01.expandedDiagnostic.indicatorRecords.find(
    (i) => i.indicatorKey === 'k05_configuration_existence_qual'
  );
  assert(
    ql18Q01.expandedDiagnostic.independenceAuditRecords.length >= 7 &&
      ql18Q01.focusedConsumption.realChartProofHighlight.doubleCountingBlockedTotal > 0 &&
      typeof ql18Q01.focusedConsumption.realChartProofHighlight.d1DciNormalized === 'number' &&
      ql18QualK05 !== undefined &&
      ql18QualK05.measurementState !== 'excluded',
    'QL18 failed: Stage 3 overlap deduplication or real N05/K05 gating failed on FreeAstroAPI chart'
  );
  qlChecksPassed.push('QL18_stage3_shadbala_bav_overlap_dedup');

  // QL19: K05 transition adapter & A06 PML idempotency guard
  const ql19Tr = ql18Q01.expandedDiagnostic.transitionAuditRecords.find(
    (t) => t.alreadyAppliedK05OrderKeys.length > 0
  );
  let ql19IdemGuarded = false;
  if (ql19Tr) {
    try {
      aggregateQ01Dimension({
        indexId: 'ql19',
        dimensionId: 'dim_a06',
        dimensionType: 'complementary',
        entityId: ql19Tr.entityId,
        property: 'capacity',
        indicators: [ql18Q01.expandedDiagnostic.indicatorRecords[0]],
        aggregationMethodId: 'A06',
        transitionAudit: ql19Tr,
        transformationSteps: [
          {
            stepId: 'ql19_dup',
            order: 1,
            operation: 'multiply',
            value: 0.9,
            k05OrderKey: ql19Tr.alreadyAppliedK05OrderKeys[0],
          },
        ],
      });
    } catch (err) {
      ql19IdemGuarded = err instanceof Q01IndependenceViolationError;
    }
  }
  assert(
    Boolean(ql19Tr) && ql19IdemGuarded,
    'QL19 failed: K05 PML idempotency guard in A06 did not fire'
  );
  qlChecksPassed.push('QL19_k05_transition_idempotency_guard');

  // QL20: dist/ clean of spec markdowns & private fixtures + empiricalStatus strictly not_validated
  assert(
    hasLeakedFixtureOrSpec(distDir).length === 0 &&
      ql18Q01.empiricalStatus === 'not_validated' &&
      ql18Q01.expandedDiagnostic.epistemicGuarantees.empiricalStatus === 'not_validated' &&
      ql18Q01.syntheticImdDemonstrations.isSyntheticFixture === true &&
      ql18Q01.syntheticImdDemonstrations.notAstrologicallyValidated === true,
    'QL20 failed: dist/ fixture/spec leak or empirical honesty boundary violated'
  );
  qlChecksPassed.push('QL20_dist_clean_and_empirical_honesty_verified');
    saveResumeArea('qlChecksPassed', qlChecksPassed);
    saveResumeArea('q01AuditMatrix', q01AuditMatrix);
    console.log(`[Area 7] Q01 (CQIF v1.0) 10-Chart Audit PASSED (${q01AuditMatrix.length}/10 charts)`);
  }

  // ============================================================================
  // AREA 8: Q02 PLANETARY HEALTH INTELLIGENCE 10-CHART & HYGIENE AUDIT (§77)
  // ============================================================================
  const q02AuditMatrix: Array<Record<string, unknown>> = Array.isArray(resumeCache.q02AuditMatrix)
    ? resumeCache.q02AuditMatrix
    : [];
  const stripQ02Volatile = (val: unknown) =>
    JSON.parse(
      JSON.stringify(val, (k, v) =>
        k === 'durationMs' || k === 'totalDurationMs' || k === 'q01TotalDurationMs'
          ? 0
          : k === 'generatedAtUtc' || k === 'measuredAtUtc' || k === 'preparedAtUtc'
            ? 'FIXED'
            : v
      )
    );

  if (shouldRunArea(8)) {
    q02AuditMatrix.length = 0;
  for (const ch of chartsToAudit) {
    const bundle = buildAnalyticalKernelK01ToK07Bundle(ch.source);
    const q01Out = evaluateQ01FromK07Bundle(bundle);
    const bundleSnap = JSON.stringify(bundle);
    const q01Snap = JSON.stringify(q01Out);

    const qt0 = Date.now();
    const q02A = evaluateQ02FromQ01AndK07({ k01ToK07Bundle: bundle, q01Output: q01Out });
    const qt1 = Date.now();
    const q02B = evaluateQ02FromQ01AndK07({ k01ToK07Bundle: bundle, q01Output: q01Out });

    assert(JSON.stringify(bundle) === bundleSnap, `${ch.id}: Q02 mutated upstream K01-K07 bundle`);
    assert(JSON.stringify(q01Out) === q01Snap, `${ch.id}: Q02 mutated upstream Q01 output`);
    assert(
      JSON.stringify(stripQ02Volatile(q02A)) === JSON.stringify(stripQ02Volatile(q02B)),
      `${ch.id}: Q02 pipeline non-deterministic across repeated invocations`
    );
    assert(
      q02A.sourceChartImmutabilityVerified === true &&
        q02A.canonicalCompositePhi === null &&
        q02A.canonicalCompositeNci === null &&
        q02A.compositeAuthorized === false &&
        q02A.empiricalStatus === 'not_validated' &&
        q02A.phiIndexId === Q02_PHI_IMD_ID &&
        q02A.nciIndexId === Q02_NCI_IMD_ID &&
        q02A.stageOrder.length === 15 &&
        Q02_STAGE_ORDER.every((s, idx) => q02A.stageTelemetry[idx]?.stageId === s),
      `${ch.id}: Q02 top-level envelope or 15-stage invariant violated`
    );

    // 7 Classical 18-collection profiles x 5 dimensions
    for (const planet of Q02_CLASSICAL_PLANETS) {
      const prof = q02A.expandedForensic.planetaryHealthProfiles[planet];
      assert(
        Object.keys(prof).length === 18 &&
          prof.metadata.canonicalCompositePhi === null &&
          prof.metadata.compositeAuthorized === false &&
          prof.metadata.empiricalStatus === 'not_validated' &&
          Q02_DIMENSION_IDS.every((d) => Boolean(prof.q01Linkage.dimensionRecordIds[d])),
        `${ch.id}: ${planet} 18-collection Q02 profile invariant violated`
      );
    }

    // 2 Nodal 13-facet profiles (Rahu/Ketu) x 7 NCI dimensions, zero Shadbala/BAV fabrication
    for (const node of Q02_LUNAR_NODES) {
      const np = q02A.expandedForensic.nodalConditionProfiles[node];
      assert(
        Object.keys(np).length === 13 &&
          np.metadata.canonicalCompositeNci === null &&
          np.metadata.shadbalaAndBavFabricated === false &&
          np.metadata.crossCategoryRankingWithClassicalBlocked === true &&
          np.g03NonFabricationProof.bothExcludedByG03 === true &&
          Q02_NODAL_DIMENSION_IDS.every((d) => Boolean(q02A.focusedConsumption.nodalSubjects[node].missingDataStatus.dimensionStates[d])),
        `${ch.id}: ${node} 13-facet NCI profile invariant violated`
      );
    }

    // 14 backend projections & strict 3-tier UTF-8 byte ordering
    assert(
      Object.keys(q02A.expandedForensic.productProjections).length === 14 &&
        Q02_PRODUCT_PROJECTION_IDS.every((pid) => q02A.expandedForensic.productProjections[pid]?.canonicalCompositePhi === null) &&
        q02A.representationEfficiency.orderedSizeInvariantHolds === true &&
        q02A.representationEfficiency.focusedBytes < q02A.representationEfficiency.normalizedBytes &&
        q02A.representationEfficiency.normalizedBytes < q02A.representationEfficiency.expandedBytes &&
        q02A.focusedConsumption.qualificationsPreservedFlags.measurementSemanticsRetained === true &&
        q02A.focusedConsumption.qualificationsPreservedFlags.materialConstraintsRetained === true &&
        q02A.focusedConsumption.qualificationsPreservedFlags.evidenceRetrievalRefsRetained === true,
      `${ch.id}: Q02 14 projections, 3-tier byte ordering, or qualification retention violated`
    );

    // Downstream read-only consumer interface check
    for (const cid of ['Q03', 'Q04', 'Q05', 'Q06', 'Q07', 'Q08', 'K08', 'K09', 'K10'] as const) {
      const dv = resolveQ02DownstreamConsumerView(q02A, cid);
      assert(dv.requiresScalarCompositePhi === false && dv.canonicalCompositePhi === null, `${ch.id}: downstream ${cid}`);
    }

    q02AuditMatrix.push({
      chartId: ch.id,
      origin: ch.origin,
      durationMs: Math.max(0, qt1 - qt0),
      classicalProfiles: Q02_CLASSICAL_PLANETS.length,
      nodalProfiles: Q02_LUNAR_NODES.length,
      projectionsCount: Object.keys(q02A.expandedForensic.productProjections).length,
      focusedBytes: q02A.representationEfficiency.focusedBytes,
      normalizedBytes: q02A.representationEfficiency.normalizedBytes,
      expandedBytes: q02A.representationEfficiency.expandedBytes,
      focusedToExpandedPercent: q02A.representationEfficiency.focusedToExpandedPercent,
      canonicalCompositePhi: q02A.canonicalCompositePhi,
      canonicalCompositeNci: q02A.canonicalCompositeNci,
      empiricalStatus: q02A.empiricalStatus,
    });
  }
  }

  // Verify ZERO node:* imports across analyticalKernel AND v2Engine
  const v2Files = fs
    .readdirSync(path.resolve(process.cwd(), 'server/services/v2Engine'), { recursive: true })
    .filter((f): f is string => typeof f === 'string' && f.endsWith('.ts'));
  const v2NodeBuiltinOffenders = v2Files.filter((f) =>
    /from\s+['"]node:/.test(fs.readFileSync(path.resolve(process.cwd(), 'server/services/v2Engine', f), 'utf8'))
  );
  assert(
    akNodeBuiltinOffenders.length === 0 && v2NodeBuiltinOffenders.length === 0,
    `Q02 Area 8 failed: node:* imports found in kernel/v2Engine`
  );

  // Verify Admin & Lab Q02 integration + Q02 doc presence
  const q02AdminWired =
    adminSrc.includes('evaluateQ02FromQ01AndK07') &&
    adminSrc.includes('q02Ms') &&
    adminSrc.includes('totalWithQ02Ms') &&
    adminSrc.includes('q02PlanetaryHealthBytes') &&
    adminSrc.includes('q02FocusedSummaryBytes') &&
    adminSrc.includes('q02NormalizedCanonicalBytes') &&
    adminSrc.includes('q02ExpandedForensicBytes') &&
    adminSrc.includes('/v2-engine-lab/q02-experiment');
  const q02LabWired =
    labSrc.includes('q02_01_overview_and_vector') &&
    labSrc.includes('q02_10_projections_and_efficiency') &&
    labSrc.includes('q02-focused-summary.json');
  const q02DocsPresent = fs.existsSync(path.resolve(process.cwd(), 'docs/QUANTITATIVE_KERNEL_Q02.md'));
  assert(q02AdminWired && q02LabWired, 'Q02 Area 8 failed: Admin/Lab Q02 wiring incomplete');
  if (shouldRunArea(8)) {
    saveResumeArea('q02AuditMatrix', q02AuditMatrix);
    console.log(`[Area 8] Q02 10-Chart Audit PASSED (${q02AuditMatrix.length}/10 charts)`);
  }

  // ============================================================================
  // AREA 9: Q03 & Q04 FOUNDATIONAL HEALTH & PLANETARY AUTHORITY 10-CHART AUDIT
  // ============================================================================
  const q03Q04AuditMatrix: Array<Record<string, unknown>> = Array.isArray(resumeCache.q03Q04AuditMatrix)
    ? resumeCache.q03Q04AuditMatrix
    : [];
  const stripQ03Q04Volatile = (val: unknown) =>
    JSON.parse(
      JSON.stringify(val, (k, v) =>
        k === 'durationMs' || k === 'totalDurationMs' || k === 'q01TotalDurationMs'
          ? 0
          : k === 'generatedAtUtc' || k === 'measuredAtUtc' || k === 'preparedAtUtc'
            ? 'FIXED'
            : v
      )
    );

  if (shouldRunArea(9)) {
    q03Q04AuditMatrix.length = 0;
  for (const ch of chartsToAudit) {
    const bundle = buildAnalyticalKernelK01ToK07Bundle(ch.source);
    const q01Out = evaluateQ01FromK07Bundle(bundle);
    const q02Out = evaluateQ02FromQ01AndK07({ k01ToK07Bundle: bundle, q01Output: q01Out });
    const bundleSnap = JSON.stringify(bundle);
    const q02Snap = JSON.stringify(q02Out);

    const qt0 = Date.now();
    const combA = evaluateQ03Q04CombinedPackage(bundle, q02Out, {
      q03Options: { angularUncertaintyEnvelopeDeg: 0.1 },
      q04Options: {},
    });
    const qt1 = Date.now();
    const combB = evaluateQ03Q04CombinedPackage(bundle, q02Out, {
      q03Options: { angularUncertaintyEnvelopeDeg: 0.1 },
      q04Options: {},
    });

    assert(JSON.stringify(bundle) === bundleSnap, `${ch.id}: Q03/Q04 mutated upstream K01-K07 bundle`);
    assert(JSON.stringify(q02Out) === q02Snap, `${ch.id}: Q03/Q04 mutated upstream Q02 output`);
    assert(
      JSON.stringify(stripQ03Q04Volatile(combA.q03)) === JSON.stringify(stripQ03Q04Volatile(combB.q03)) &&
        JSON.stringify(stripQ03Q04Volatile(combA.q04)) === JSON.stringify(stripQ03Q04Volatile(combB.q04)),
      `${ch.id}: Q03/Q04 combined pipeline non-deterministic`
    );
    assert(
      combA.sharedMetadata.nonCircularityVerified === true &&
        combA.sharedMetadata.inputImmutabilityVerified === true &&
        combA.sharedMetadata.canonicalCompositeAhi === null &&
        combA.sharedMetadata.canonicalCompositePai === null &&
        combA.sharedMetadata.empiricalStatus === 'not_validated',
      `${ch.id}: Q03/Q04 shared metadata non-circularity or null composite broken`
    );

    const q03D = combA.q03.diagnostic;
    const q04D = combA.q04.diagnostic;

    assert(
      q03D.canonicalCompositeAhi === null &&
        q03D.compositeAuthorized === false &&
        q03D.empiricalStatus === 'not_validated' &&
        Q03_VECTOR_KEYS.every((k) => Boolean(q03D.normalizedCanonical.dimensionVector[k])) &&
        Q03_BACKEND_PROJECTION_IDS.every((pid) => q03D.expandedForensic.backendProjections[pid]?.canonicalCompositeAhi === null) &&
        combA.q03.invariantPassed === true &&
        combA.q03.byteSizes.focusedConsumptionBytes < combA.q03.byteSizes.normalizedCanonicalBytes &&
        combA.q03.byteSizes.normalizedCanonicalBytes < combA.q03.byteSizes.expandedForensicBytes,
      `${ch.id}: Q03 8D vector, 15 projections, or 3-tier byte ordering violated`
    );

    assert(
      q04D.canonicalCompositePai === null &&
        q04D.compositeAuthorized === false &&
        q04D.empiricalStatus === 'not_validated' &&
        !('Ascendant' in q04D.expandedForensic.planetaryAuthorityProfiles) &&
        Q04_ELIGIBLE_PLANETARY_SUBJECTS.every(
          (subj) =>
            Boolean(q04D.expandedForensic.planetaryAuthorityProfiles[subj]) &&
            Q04_VECTOR_KEYS.every((vk) => Boolean(q04D.normalizedCanonical.vectorsBySubject[subj][vk]))
        ) &&
        Q04_BACKEND_PROJECTION_IDS.every((pid) => q04D.expandedForensic.backendProjections[pid]?.canonicalCompositePai === null) &&
        combA.q04.invariantPassed === true &&
        combA.q04.byteSizes.focusedConsumptionBytes < combA.q04.byteSizes.normalizedCanonicalBytes &&
        combA.q04.byteSizes.normalizedCanonicalBytes < combA.q04.byteSizes.expandedForensicBytes,
      `${ch.id}: Q04 9x10D vectors, Ascendant exclusion, 17 projections, or 3-tier byte ordering violated`
    );

    // Verify 8-universe ACI invariants (null on empty/unallocated universes)
    const byUniverse = q04D.expandedForensic.authorityDistribution.byUniverse;
    assert(
      Q04_DISTRIBUTION_UNIVERSES.every((uid) => {
        const rec = byUniverse[uid];
        if (!rec) return false;
        if (!rec.allocationDefined || rec.denominator === null || rec.denominator === 0) {
          return rec.aciHerfindahl === null && rec.effectiveAuthorityHolderCount === null;
        }
        return (
          rec.aciHerfindahl !== null &&
          rec.aciHerfindahl > 0 &&
          rec.effectiveAuthorityHolderCount !== null
        );
      }),
      `${ch.id}: Q04 8-universe ACI invariant violated`
    );

    // Downstream consumer view check
    const cgView = resolveQ03Q04DownstreamConsumerView(combA, 'CONVERSATIONAL_GROUNDING');
    assert(
      cgView.readOnly === true &&
        cgView.canonicalCompositeAhi === null &&
        cgView.canonicalCompositePai === null &&
        cgView.contextualChartReferences.q03.readyForConversationalGrounding === true &&
        cgView.contextualChartReferences.q04.readyForConversationalGrounding === true,
      `${ch.id}: Q03/Q04 downstream conversational grounding view failed`
    );

    let ascMaskRejected = false;
    try {
      validateQ04PipelineInputs(bundle, q02Out, {
        customCounterfactualExperiments: { Ascendant: [{ maskedEntityId: 'Ascendant' }] } as never,
      });
    } catch {
      ascMaskRejected = true;
    }
    assert(ascMaskRejected, `${ch.id}: Q04 failed to reject Ascendant counterfactual masking`);

    q03Q04AuditMatrix.push({
      chartId: ch.id,
      origin: ch.origin,
      durationMs: Math.max(0, qt1 - qt0),
      q03Dimensions: Q03_DIMENSION_IDS.length,
      q03Projections: Q03_BACKEND_PROJECTION_IDS.length,
      q03ActiveFingerprints: combA.contextualChartReferences.q03.activeFingerprintIds.length,
      q03FocusedBytes: combA.q03.byteSizes.focusedConsumptionBytes,
      q03NormalizedBytes: combA.q03.byteSizes.normalizedCanonicalBytes,
      q03ExpandedBytes: combA.q03.byteSizes.expandedForensicBytes,
      q04Subjects: Q04_ELIGIBLE_PLANETARY_SUBJECTS.length,
      q04Dimensions: Q04_DIMENSION_IDS.length,
      q04Projections: Q04_BACKEND_PROJECTION_IDS.length,
      q04DefinedAciUniverses: Q04_DISTRIBUTION_UNIVERSES.filter(
        (uid) => byUniverse[uid]?.allocationDefined && byUniverse[uid]?.aciHerfindahl !== null
      ).length,
      q04FocusedBytes: combA.q04.byteSizes.focusedConsumptionBytes,
      q04NormalizedBytes: combA.q04.byteSizes.normalizedCanonicalBytes,
      q04ExpandedBytes: combA.q04.byteSizes.expandedForensicBytes,
      canonicalCompositeAhi: q03D.canonicalCompositeAhi,
      canonicalCompositePai: q04D.canonicalCompositePai,
      empiricalStatus: combA.sharedMetadata.empiricalStatus,
    });
  }
  }

  const q03Q04AdminWired =
    adminSrc.includes('evaluateQ03Q04CombinedPackage') &&
    adminSrc.includes('q03Q04Ms') &&
    adminSrc.includes('totalWithQ03Q04Ms') &&
    adminSrc.includes('q03FoundationalHealthBytes') &&
    adminSrc.includes('q04PlanetaryAuthorityBytes') &&
    adminSrc.includes('/v2-engine-lab/q03-experiment') &&
    adminSrc.includes('/v2-engine-lab/q04-experiment');
  const q03Q04LabWired =
    labSrc.includes('q03FoundationalHealth') &&
    labSrc.includes('q04PlanetaryAuthority') &&
    labSrc.includes('Undefined Universe (null)') &&
    labSrc.includes('Q03 AHI Full JSON') &&
    labSrc.includes('Q04 PAI Full JSON') &&
    labSrc.includes('Q03 + Q04 Combined JSON');
  assert(q03Q04AdminWired && q03Q04LabWired, 'Area 9 failed: Admin/Lab Q03/Q04 wiring incomplete');
  if (shouldRunArea(9)) {
    saveResumeArea('q03Q04AuditMatrix', q03Q04AuditMatrix);
    console.log(`[Area 9] Q03 & Q04 10-Chart Audit PASSED (${q03Q04AuditMatrix.length}/10 charts)`);
  }

  // ============================================================================
  // AREA 10: Q05 & Q06 YOGA & DOSHA STRENGTH INTELLIGENCE 10-CHART AUDIT
  // ============================================================================
  const q05Q06AuditMatrix: Array<Record<string, unknown>> = Array.isArray(resumeCache.q05Q06AuditMatrix)
    ? resumeCache.q05Q06AuditMatrix
    : [];
  const stripQ05Q06Volatile = (val: unknown) =>
    JSON.parse(
      JSON.stringify(val, (k, v) =>
        k === 'executionTimeMs' || k === 'durationMs' || k === 'totalDurationMs'
          ? 0
          : k === 'generatedAtUtc' || k === 'measuredAtUtc' || k === 'preparedAtUtc'
            ? 'FIXED'
            : v
      )
    );

  if (shouldRunArea(10)) {
    q05Q06AuditMatrix.length = 0;
  for (const ch of chartsToAudit) {
    const bundle = buildAnalyticalKernelK01ToK07Bundle(ch.source);
    const q01Out = evaluateQ01FromK07Bundle(bundle);
    const q02Out = evaluateQ02FromQ01AndK07({ k01ToK07Bundle: bundle, q01Output: q01Out });
    const comb34 = evaluateQ03Q04CombinedPackage(bundle, q02Out, {
      q03Options: { angularUncertaintyEnvelopeDeg: 0.1 },
      q04Options: {},
    });
    const upstreamSnap = JSON.stringify({
      bundle,
      q02Out,
      q03: comb34.q03.diagnostic,
      q04: comb34.q04.diagnostic,
    });

    const t56_0 = Date.now();
    const p56A = evaluateQ05Q06CombinedPackage(
      bundle,
      q02Out,
      comb34.q03.diagnostic,
      comb34.q04.diagnostic,
      {}
    );
    const t56_1 = Date.now();
    const p56B = evaluateQ05Q06CombinedPackage(
      bundle,
      q02Out,
      comb34.q03.diagnostic,
      comb34.q04.diagnostic,
      {}
    );

    assert(
      JSON.stringify({
        bundle,
        q02Out,
        q03: comb34.q03.diagnostic,
        q04: comb34.q04.diagnostic,
      }) === upstreamSnap,
      `${ch.id}: Q05/Q06 mutated upstream K01-K07 / Q02 / Q03 / Q04 state`
    );
    assert(
      p56A.chartVersion === p56B.chartVersion &&
        JSON.stringify(stripQ05Q06Volatile(p56A.normalizedCanonical)) ===
          JSON.stringify(stripQ05Q06Volatile(p56B.normalizedCanonical)) &&
        JSON.stringify(stripQ05Q06Volatile(p56A.focusedConsumption)) ===
          JSON.stringify(stripQ05Q06Volatile(p56B.focusedConsumption)),
      `${ch.id}: Q05/Q06 combined pipeline non-deterministic`
    );
    assert(
      p56A.canonicalCompositeYsi === null &&
        p56A.canonicalCompositeDsi === null &&
        p56A.compositeAuthorized === false &&
        p56A.empiricalStatus === 'not_validated' &&
        p56A.sharedMetadata.nonCircularityVerified === true &&
        p56A.sharedMetadata.inputImmutabilityVerified === true &&
        (ch.id === 'synthetic_empty_missing_inputs' ||
          p56A.sharedMetadata.q02R01ResolvedViaK04AspectLineage === true),
      `${ch.id}: Q05/Q06 invariants (null composites, Q02-R01, non-circularity) failed`
    );
    assert(
      Q05_Q06_BACKEND_PROJECTION_IDS.every((pid) => {
        const prj = p56A.projections[pid];
        return (
          Boolean(prj) &&
          prj.backendProjectionOnly === true &&
          prj.compositeAuthorized === false &&
          prj.canonicalCompositeYsi === null &&
          prj.canonicalCompositeDsi === null &&
          prj.empiricalStatus === 'not_validated'
        );
      }),
      `${ch.id}: Q05/Q06 20 §35 backend projections invariant failed`
    );
    assert(
      p56A.invariantPassed === true &&
        p56A.byteSizes.focusedConsumptionBytes < p56A.byteSizes.normalizedCanonicalBytes &&
        p56A.byteSizes.normalizedCanonicalBytes < p56A.byteSizes.expandedForensicBytes,
      `${ch.id}: Q05/Q06 3-tier UTF-8 byte invariant failed`
    );

    for (const cid of ['Q07', 'Q08', 'K08', 'K09', 'K10', 'CONVERSATIONAL_GROUNDING'] as Q05Q06DownstreamConsumerId[]) {
      const dv = resolveQ05Q06DownstreamConsumerView(p56A, cid);
      assert(
        dv.readOnly === true &&
          dv.requiresScalarCompositeYsi === false &&
          dv.requiresScalarCompositeDsi === false &&
          dv.canonicalCompositeYsi === null &&
          dv.canonicalCompositeDsi === null,
        `${ch.id}: Q05/Q06 downstream view failed for ${cid}`
      );
    }

    q05Q06AuditMatrix.push({
      chartId: ch.id,
      origin: ch.origin,
      durationMs: Math.max(0, t56_1 - t56_0),
      totalConfigurationsInspected: p56A.foundation.coverageInventory.totalConfigurationsInspected,
      yogaCount: Object.keys(p56A.q05YogaStrength.profiles).length,
      doshaCount: Object.keys(p56A.q06DoshaStrength.profiles).length,
      clustersCount: p56A.foundation.clusters.length,
      coexistencePairs: p56A.dimensionsAndComparison.coexistenceSummary.interactionRecords.length,
      projectionsCount: Q05_Q06_BACKEND_PROJECTION_IDS.length,
      focusedBytes: p56A.byteSizes.focusedConsumptionBytes,
      normalizedBytes: p56A.byteSizes.normalizedCanonicalBytes,
      expandedBytes: p56A.byteSizes.expandedForensicBytes,
      canonicalCompositeYsi: p56A.canonicalCompositeYsi,
      canonicalCompositeDsi: p56A.canonicalCompositeDsi,
      empiricalStatus: p56A.empiricalStatus,
    });
  }
  }

  const q05Q06AdminWired =
    adminSrc.includes('evaluateQ05Q06CombinedPackage') &&
    adminSrc.includes('q05Q06Ms') &&
    adminSrc.includes('totalWithQ05Q06Ms') &&
    adminSrc.includes('q05YogaStrengthBytes') &&
    adminSrc.includes('q06DoshaStrengthBytes') &&
    adminSrc.includes('/v2-engine-lab/q05-experiment') &&
    adminSrc.includes('/v2-engine-lab/q06-experiment');
  const q05Q06LabWired =
    labSrc.includes('q05YogaStrength') &&
    labSrc.includes('q06DoshaStrength') &&
    labSrc.includes('Q05 YSI Yoga JSON') &&
    labSrc.includes('Q06 DSI Dosha JSON') &&
    labSrc.includes('Q05 + Q06 Combined JSON');
  const q05Q06DocsPresent = fs.existsSync(
    path.resolve(process.cwd(), 'docs/QUANTITATIVE_KERNEL_Q05_Q06.md')
  );
  const q05Q06ChatUntouched =
    !chatSrc.includes('evaluateQ05Q06CombinedPackage') &&
    !chatSrc.includes('buildSharedConfigurationFoundation');
  assert(
    q05Q06AdminWired &&
      q05Q06LabWired &&
      q05Q06DocsPresent &&
      q05Q06ChatUntouched &&
      Q02_CARRY_FORWARD_REGISTER['Q02-R01'].status === 'resolved_in_q05_q06' &&
      MATHEMATICAL_MODEL_APPROVAL_REGISTER.YSI.approvalStatus === 'unapproved_composite_null' &&
      MATHEMATICAL_MODEL_APPROVAL_REGISTER.DSI.approvalStatus === 'unapproved_composite_null',
    'Area 10 failed: Admin/Lab Q05-Q06 wiring, docs, chat isolation, or registers incomplete'
  );
  if (shouldRunArea(10)) {
    saveResumeArea('q05Q06AuditMatrix', q05Q06AuditMatrix);
    console.log(`[Area 10] Q05 & Q06 10-Chart Audit PASSED (${q05Q06AuditMatrix.length}/10 charts)`);
  }

  // ============================================================================
  // AREA 11: Q07 & Q08 COMPARATIVE, COMPOSITE & DEPENDABILITY 10-CHART AUDIT
  // ============================================================================
  const q07Q08AuditMatrix: Array<Record<string, unknown>> = Array.isArray(resumeCache.q07Q08AuditMatrix)
    ? resumeCache.q07Q08AuditMatrix
    : [];
  const stripQ07Q08Volatile = (val: unknown) =>
    JSON.parse(
      JSON.stringify(val, (k, v) =>
        k === 'executionTimeMs' || k === 'durationMs' || k === 'totalDurationMs'
          ? 0
          : k === 'generatedAtUtc' || k === 'measuredAtUtc' || k === 'preparedAtUtc'
            ? 'FIXED'
            : v
      )
    );

  if (shouldRunArea(11)) {
    q07Q08AuditMatrix.length = 0;
  for (const ch of chartsToAudit) {
    const bundle = buildAnalyticalKernelK01ToK07Bundle(ch.source);
    const q01Out = evaluateQ01FromK07Bundle(bundle);
    const q02Out = evaluateQ02FromQ01AndK07({ k01ToK07Bundle: bundle, q01Output: q01Out });
    const comb34 = evaluateQ03Q04CombinedPackage(bundle, q02Out, {
      q03Options: { angularUncertaintyEnvelopeDeg: 0.1 },
      q04Options: {},
    });
    const comb56 = evaluateQ05Q06CombinedPackage(
      bundle,
      q02Out,
      comb34.q03.diagnostic,
      comb34.q04.diagnostic,
      {}
    );
    const upstreamSnap78 = JSON.stringify({
      bundle,
      q01Out,
      q02Out,
      q03: comb34.q03.diagnostic,
      q04: comb34.q04.diagnostic,
      comb56,
    });

    const t78_0 = Date.now();
    const p78A = evaluateQ07Q08CombinedPackage({
      k01ToK07Bundle: bundle,
      q01Output: q01Out,
      q02Output: q02Out,
      q03Output: comb34.q03.diagnostic,
      q04Output: comb34.q04.diagnostic,
      q05q06Output: comb56,
      options: { scenarios: { budget: { maxScenarios: 20 } } },
    });
    const t78_1 = Date.now();
    const p78B = evaluateQ07Q08CombinedPackage({
      k01ToK07Bundle: bundle,
      q01Output: q01Out,
      q02Output: q02Out,
      q03Output: comb34.q03.diagnostic,
      q04Output: comb34.q04.diagnostic,
      q05q06Output: comb56,
      options: { scenarios: { budget: { maxScenarios: 20 } } },
    });

    assert(
      JSON.stringify({
        bundle,
        q01Out,
        q02Out,
        q03: comb34.q03.diagnostic,
        q04: comb34.q04.diagnostic,
        comb56,
      }) === upstreamSnap78,
      `${ch.id}: Q07/Q08 mutated upstream K01-K07 / Q01-Q06 state`
    );
    assert(
      p78A.cacheIdentityHash === p78B.cacheIdentityHash &&
        JSON.stringify(stripQ07Q08Volatile(p78A.normalizedCanonical)) ===
          JSON.stringify(stripQ07Q08Volatile(p78B.normalizedCanonical)) &&
        JSON.stringify(stripQ07Q08Volatile(p78A.focusedConsumption)) ===
          JSON.stringify(stripQ07Q08Volatile(p78B.focusedConsumption)),
      `${ch.id}: Q07/Q08 combined pipeline non-deterministic`
    );
    assert(
      p78A.sharedMetadata.canonicalCompositePhi === null &&
        p78A.sharedMetadata.canonicalCompositeNci === null &&
        p78A.sharedMetadata.canonicalCompositeAhi === null &&
        p78A.sharedMetadata.canonicalCompositePai === null &&
        p78A.sharedMetadata.canonicalCompositeYsi === null &&
        p78A.sharedMetadata.canonicalCompositeDsi === null &&
        p78A.sharedMetadata.canonicalCompositeHouse === null &&
        p78A.sharedMetadata.compositeAuthorized === false &&
        p78A.sharedMetadata.empiricalStatus === 'not_validated' &&
        p78A.sharedMetadata.inputImmutabilityVerified === true,
      `${ch.id}: Q07/Q08 canonical null composites / immutability / empirical status failed`
    );
    assert(
      Q07_Q08_BACKEND_PROJECTION_IDS.every((pid) => Boolean(p78A.projections[pid])),
      `${ch.id}: Q07/Q08 20 projections completeness failed`
    );
    assert(
      p78A.invariantPassed === true &&
        p78A.byteSizes.focusedConsumptionBytes < p78A.byteSizes.normalizedCanonicalBytes &&
        p78A.byteSizes.normalizedCanonicalBytes < p78A.byteSizes.expandedForensicBytes,
      `${ch.id}: Q07/Q08 3-tier UTF-8 byte invariant failed`
    );

    for (const cid of Q07_Q08_DOWNSTREAM_CONSUMER_IDS) {
      const dv = resolveQ07Q08DownstreamConsumerView(p78A, cid);
      assert(
        dv.readOnly === true &&
          dv.requiresScalarComposites === false &&
          dv.compositeAuthorized === false &&
          dv.canonicalCompositePhi === null &&
          dv.empiricalStatus === 'not_validated',
        `${ch.id}: Q07/Q08 downstream consumer view failed for ${cid}`
      );
    }

    q07Q08AuditMatrix.push({
      chartId: ch.id,
      origin: ch.origin,
      durationMs: Math.max(0, t78_1 - t78_0),
      cacheIdentityHash: p78A.cacheIdentityHash,
      envelopesCount: p78A.q07ComparativeAndComposite.sharedComparativeFoundation.totalEnvelopeCount,
      scenariosEvaluated: p78A.q08DependabilityAndScenarios.stressTesting.scenariosEvaluatedCount,
      robustCoreCounts: p78A.q08DependabilityAndScenarios.robustNatalCore.countsByBucket,
      projectionsCount: Object.keys(p78A.projections).length,
      focusedBytes: p78A.byteSizes.focusedConsumptionBytes,
      normalizedBytes: p78A.byteSizes.normalizedCanonicalBytes,
      expandedBytes: p78A.byteSizes.expandedForensicBytes,
      empiricalStatus: p78A.sharedMetadata.empiricalStatus,
    });
  }
  }

  const q07Q08AdminWired =
    adminSrc.includes('evaluateQ07Q08CombinedPackage') &&
    adminSrc.includes('q07Q08Ms') &&
    adminSrc.includes('totalWithQ07Q08Ms') &&
    adminSrc.includes('q07ComparativeBytes') &&
    adminSrc.includes('q08DependabilityBytes');
  const q07Q08LabWired =
    labSrc.includes('q07ComparativeAndComposite') &&
    labSrc.includes('q08DependabilityAndScenarios') &&
    labSrc.includes('Q07 + Q08 Diagnostic JSON');
  assert(
    q07Q08AdminWired && q07Q08LabWired,
    'Area 11 failed: Admin/Lab Q07-Q08 wiring incomplete'
  );
  if (shouldRunArea(11)) {
    saveResumeArea('q07Q08AuditMatrix', q07Q08AuditMatrix);
    console.log(`[Area 11] Q07 & Q08 10-Chart Audit PASSED (${q07Q08AuditMatrix.length}/10 charts)`);
  }

  // ============================================================================
  // AREA 12: DEV07 (K08 FUNCTIONAL DELIVERABILITY & K09 TEMPORAL INTELLIGENCE) 10-CHART AUDIT
  // ============================================================================
  const kernelDir = path.resolve(process.cwd(), 'server/services/analyticalKernel');
  const dev07KernelFiles = fs
    .readdirSync(kernelDir)
    .filter((f) => /^(k08|k09|r05|r06).*\.ts$/.test(f));
  const dev07NodeImportViolations = dev07KernelFiles.filter((f) =>
    /from\s+['"]node:|import\s*\(\s*['"]node:|require\(\s*['"]node:/.test(
      fs.readFileSync(path.join(kernelDir, f), 'utf8')
    )
  );
  assert(
    dev07KernelFiles.length === 9 && dev07NodeImportViolations.length === 0,
    `Area 12 failed: expected 9 pure TS DEV07 kernel files with 0 node:* imports, found count=${dev07KernelFiles.length}, violations=[${dev07NodeImportViolations.join(', ')}]`
  );

  let r05UnregisteredRejected = false;
  try {
    assertRegisteredR05Rule('R05-UNREGISTERED-FAKE');
  } catch (err) {
    if (err instanceof UnregisteredDeliverabilityRuleError) r05UnregisteredRejected = true;
  }
  let r06UnregisteredRejected = false;
  try {
    assertRegisteredR06Rule('R06-UNREGISTERED-FAKE');
  } catch (err) {
    if (err instanceof UnregisteredTemporalRuleError) r06UnregisteredRejected = true;
  }
  assert(
    r05UnregisteredRejected && r06UnregisteredRejected,
    'Area 12 failed: unregistered R05/R06 rule registry guards did not fail closed'
  );

  const r05SnapAudit = getR05RegistrySnapshot();
  const r06SnapAudit = getR06RegistrySnapshot();
  const dev07AuditMatrix: Array<Record<string, unknown>> = Array.isArray(resumeCache.dev07AuditMatrix)
    ? resumeCache.dev07AuditMatrix
    : [];

  if (shouldRunArea(12)) {
    dev07AuditMatrix.length = 0;
  for (const ch of chartsToAudit) {
    const bundle = buildAnalyticalKernelK01ToK07Bundle(ch.source);
    const q01Out = evaluateQ01FromK07Bundle(bundle);
    const q02Out = evaluateQ02FromQ01AndK07({ k01ToK07Bundle: bundle, q01Output: q01Out });
    const comb34 = evaluateQ03Q04CombinedPackage(bundle, q02Out, {
      q03Options: { angularUncertaintyEnvelopeDeg: 0.1 },
      q04Options: {},
    });
    const comb56 = evaluateQ05Q06CombinedPackage(
      bundle,
      q02Out,
      comb34.q03.diagnostic,
      comb34.q04.diagnostic,
      {}
    );
    const comb78 = evaluateQ07Q08CombinedPackage({
      k01ToK07Bundle: bundle,
      q01Output: q01Out,
      q02Output: q02Out,
      q03Output: comb34.q03.diagnostic,
      q04Output: comb34.q04.diagnostic,
      q05q06Output: comb56,
      options: { scenarios: { budget: { maxScenarios: 20 } } },
    });

    const upstreamSnapDev07 = JSON.stringify({ bundle, comb78 });

    const td0 = Date.now();
    const dev07A = evaluateDev07K08K09Pipeline({
      k01ToK07Bundle: bundle,
      q07q08Output: comb78,
      options: { referenceDateIso: '2026-11-27' },
    });
    const td1 = Date.now();
    const dev07B = evaluateDev07K08K09Pipeline({
      k01ToK07Bundle: bundle,
      q07q08Output: comb78,
      options: { referenceDateIso: '2026-11-27' },
    });

    // Split-cache verification: shift referenceDateIso to 2019-06-15 with cachedK08Result
    const dev07Shifted = evaluateDev07K08K09Pipeline({
      k01ToK07Bundle: bundle,
      q07q08Output: comb78,
      options: {
        referenceDateIso: '2019-06-15',
        cachedK08Result: dev07A.k08Deliverability,
      },
    });

    assert(
      JSON.stringify({ bundle, comb78 }) === upstreamSnapDev07,
      `${ch.id}: DEV07 K08/K09 mutated upstream K01-K07 / Q07-Q08 state`
    );
    assert(
      dev07A.natalCacheIdentityHash === dev07B.natalCacheIdentityHash &&
        dev07A.temporalCacheIdentityHash === dev07B.temporalCacheIdentityHash &&
        dev07A.k08Deliverability.k08CompleteHash === dev07B.k08Deliverability.k08CompleteHash &&
        dev07A.k09TemporalIntelligence.k09TemporalHash ===
          dev07B.k09TemporalIntelligence.k09TemporalHash,
      `${ch.id}: DEV07 K08/K09 non-deterministic across repeated runs`
    );
    assert(
      dev07Shifted.natalReusedFromCache === true &&
        dev07Shifted.natalCacheIdentityHash === dev07A.natalCacheIdentityHash &&
        dev07Shifted.k08Deliverability.k08CompleteHash === dev07A.k08Deliverability.k08CompleteHash &&
        dev07Shifted.temporalCacheIdentityHash !== dev07A.temporalCacheIdentityHash &&
        dev07Shifted.k09TemporalIntelligence.k09TemporalHash !==
          dev07A.k09TemporalIntelligence.k09TemporalHash,
      `${ch.id}: DEV07 split natal/temporal cache invariance failed across date shift`
    );
    assert(
      dev07A.canonicalUniversalDeliverabilityScore === null &&
        dev07A.canonicalUniversalActivationScore === null &&
        dev07A.compositeAuthorized === false &&
        dev07A.empiricalStatus === 'not_validated' &&
        dev07A.sharedMetadata.natalImmutabilityVerified === true &&
        dev07A.sharedMetadata.upstreamImmutabilityVerified === true &&
        dev07A.sharedMetadata.k08PreHash === dev07A.sharedMetadata.k08PostHash &&
        dev07A.sharedMetadata.upstreamPreHash === dev07A.sharedMetadata.upstreamPostHash,
      `${ch.id}: DEV07 epistemic locks or pre/post immutability hashes failed`
    );

    const k08 = dev07A.k08Deliverability;
    const k09 = dev07A.k09TemporalIntelligence;
    assert(
      K08_DOMAIN_IDS.every((d) => Boolean(k08.domainDeliverability[d]) && Boolean(k09.domainTemporalMatrix.domains[d])) &&
        k08.natalDeliverabilitySignature.fingerprints.length === K08_FINGERPRINT_IDS.length &&
        k09.fingerprints.length === K09_TEMPORAL_FINGERPRINT_IDS.length &&
        K08_BACKEND_PRODUCT_IDS.every((pid) => Boolean(k08.backendProjections[pid])) &&
        K09_BACKEND_PRODUCT_IDS.every((pid) => Boolean(k09.backendProjections[pid])) &&
        DEV07_PRODUCT_BRIDGE_IDS.every((bid) => {
          const b = dev07A.productBridges[bid];
          return (
            Boolean(b) &&
            b.readOnly === true &&
            b.canonicalUniversalDeliverabilityScore === null &&
            b.canonicalUniversalActivationScore === null &&
            b.compositeAuthorized === false
          );
        }),
      `${ch.id}: DEV07 K08/K09 domain matrices, fingerprints, backend products, or bridges incomplete`
    );

    const k08Sizes = k08.threeTierOutputs.byteSizes;
    const k09Sizes = k09.threeTierOutputs.byteSizes;
    assert(
      k08Sizes.invariantPassed === true &&
        k08Sizes.tier1Bytes < k08Sizes.tier2Bytes &&
        k08Sizes.tier2Bytes < k08Sizes.tier3Bytes &&
        k09Sizes.invariantPassed === true &&
        k09Sizes.tier1Bytes < k09Sizes.tier2Bytes &&
        k09Sizes.tier2Bytes < k09Sizes.tier3Bytes,
      `${ch.id}: DEV07 K08/K09 3-tier UTF-8 byte ordering invariant failed`
    );

    dev07AuditMatrix.push({
      chartId: ch.id,
      origin: ch.origin,
      durationMs: Math.max(0, td1 - td0),
      natalCacheIdentityHash: dev07A.natalCacheIdentityHash,
      temporalCacheDate1Hash: dev07A.temporalCacheIdentityHash,
      temporalCacheDate2Hash: dev07Shifted.temporalCacheIdentityHash,
      natalReusedOnDateShift: dev07Shifted.natalReusedFromCache,
      k08ActiveFingerprints: k08.natalDeliverabilitySignature.fingerprints
        .filter((f) => f.active)
        .map((f) => f.fingerprintId),
      k09ActiveFingerprints: k09.fingerprints
        .filter((f) => f.active)
        .map((f) => f.fingerprintId),
      k09ActiveStack: k09.activeStack,
      k09SccGuards: k09.natalActivationGraph.sccCycleGuardsTriggered,
      k09AtwsCount: k09.analyticalTemporalWindows.length,
      k08TierBytes: k08Sizes,
      k09TierBytes: k09Sizes,
      ephemerisDisclosures: k09.ephemerisCapabilities.capabilityDisclosureTags,
    });
  }
  }

  const dev07AdminWired =
    adminSrc.includes('evaluateDev07K08K09Pipeline') &&
    adminSrc.includes('k08K09Ms') &&
    adminSrc.includes('totalWithK08K09Ms') &&
    adminSrc.includes('k08DeliverabilityBytes') &&
    adminSrc.includes('k09TemporalIntelligenceBytes') &&
    adminSrc.includes('k08K09SharedMetadata');
  const dev07LabWired =
    labSrc.includes('k08Deliverability') &&
    labSrc.includes('k09TemporalIntelligence') &&
    labSrc.includes('k08K09SharedMetadata') &&
    labSrc.includes('DEV07 K08+K09 JSON') &&
    labSrc.includes('DEV07 — K08 Functional Deliverability');
  const dev07ChatUntouched =
    !chatSrc.includes('evaluateDev07K08K09Pipeline') &&
    !chatSrc.includes('evaluateK08Complete') &&
    !chatSrc.includes('evaluateK09Complete');
  const dev07CheckpointPresent = fs.existsSync(
    path.resolve(process.cwd(), 'docs/DEV07_K08_K09_CHECKPOINT.md')
  );
  assert(
    dev07AdminWired && dev07LabWired && dev07ChatUntouched && dev07CheckpointPresent,
    'Area 12 failed: Admin/Lab DEV07 wiring, checkpoint doc, or chat isolation incomplete'
  );
  if (shouldRunArea(12)) {
    saveResumeArea('dev07AuditMatrix', dev07AuditMatrix);
    console.log(`[Area 12] DEV07 K08 & K09 10-Chart Audit PASSED (${dev07AuditMatrix.length}/10 charts)`);
  }

  // Verify public/ & dist/ hygiene (§65, §77): zero .md specs, zero chart .json fixtures, plus Paste_* disposition check
  const scanJsonOrMd = (dirPath: string): string[] => {
    if (!fs.existsSync(dirPath)) return [];
    const found: string[] = [];
    const walk = (p: string) => {
      for (const entry of fs.readdirSync(p, { withFileTypes: true })) {
        const full = path.join(p, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (entry.name.endsWith('.md') || entry.name.endsWith('.json')) found.push(path.relative(process.cwd(), full));
      }
    };
    walk(dirPath);
    return found;
  };
  const publicJsonOrMd = scanJsonOrMd(publicDir);
  const distJsonOrMd = scanJsonOrMd(distDir);
  assert(
    publicJsonOrMd.length === 0 && distJsonOrMd.length === 0,
    `Q02 Area 8 hygiene failed: found .md or .json in public/dist: [${[...publicJsonOrMd, ...distJsonOrMd].join(', ')}]`
  );
  const aistudioDir = path.resolve(publicDir, 'assets/aistudio');
  const distAistudioDir = path.resolve(distDir, 'assets/aistudio');
  const findPasteOrNonImage = (dir: string): string[] => {
    if (!fs.existsSync(dir)) return [];
    const leaks: string[] = [];
    for (const f of fs.readdirSync(dir)) {
      const full = path.join(dir, f);
      if (f.startsWith('Paste_') || !f.toLowerCase().endsWith('.png')) {
        leaks.push(f);
        continue;
      }
      // Content check: verify PNG magic header (89 50 4E 47) rather than relying solely on extension
      const fd = fs.openSync(full, 'r');
      const header = Buffer.alloc(4);
      fs.readSync(fd, header, 0, 4, 0);
      fs.closeSync(fd);
      if (header[0] !== 0x89 || header[1] !== 0x50 || header[2] !== 0x4e || header[3] !== 0x47) {
        leaks.push(`${f} (invalid_png_header)`);
      }
    }
    return leaks;
  };
  const pasteArtifactsInPublic = findPasteOrNonImage(aistudioDir);
  const pasteArtifactsInDist = findPasteOrNonImage(distAistudioDir);
  assert(
    pasteArtifactsInPublic.length === 0 && pasteArtifactsInDist.length === 0,
    `Q02 Area 8 hygiene failed: sensitive/non-PNG artifact(s) in aistudio assets: public=[${pasteArtifactsInPublic.join(', ')}], dist=[${pasteArtifactsInDist.join(', ')}]`
  );

  const realAwRow = regressionSummary.find((r) => r.chartId === 'real_astroway_chris4');
  const synthAwRow = regressionSummary.find((r) => r.chartId === 'synthetic_full_astroway_shape');
  const freeAwRow = regressionSummary.find((r) => r.chartId === 'real_freeastroapi_chris4');
  const realAwReadiness = compiledRealAwRawOnly.layerBMaster.datasetManifest?.minimumChartReadiness;
  const realAwFailedChecks = compiledRealAwRawOnly.verification.checks.filter((c) => !c.passed).map((c) => c.id);

  const report = redactSecretsDeep({
    generatedAtUtc: new Date().toISOString(),
    area1_durableFixtures: {
      durableFixturePath,
      realAstroWayFixturePath: realAwFixturePath,
      realAstroWayCapturePresentOnDisk: true,
      realExportsIncluded: 4,
      syntheticFixturesIncluded: 1,
    },
    area2_independentComputationalVerification: {
      julianDayDeltaDays: jdDeltaDays,
      chris4CoordinatesVsMeeusRef: coordDeltasChris4,
      chris4NakshatraPadaSubLordsVerified: `${nakBodiesMatched}/${nakBodiesVerified}`,
      chris4KpCuspsStarSubLordsVerified: `${kpCuspsSubMatched}/${kpCuspsSubVerified}`,
      chris4LegacyKpPlacidusCuspErrors: {
        jyotishMathLegacyH2ErrorDeg: legacyH2Error,
        jyotishMathLegacyH12ErrorDeg: legacyH12Error,
        perCuspComparison: kpCuspDiffs,
      },
      chris4VimshottariBalance: {
        moonLongitudeDeg: moonLonChris4,
        indepRemainingYears: moonRemainingYears,
        exportedEndDate: exportedMd0.endDate,
        exportedRemainingYears,
        deltaYears: vimshottariBalanceDeltaYears,
      },
      chris4JaiminiCharaKarakasVerified: `${jaiminiKarakasMatched}/7`,
      chris4Vargas16Verified: `${vargaCellsChecked - vargaCellsMismatched}/${vargaCellsChecked}`,
      chris4AshtakavargaVerified: { bavCells: '84/84', savCells: '12/12', totalPoints: localAvChris4.totalPoints, shodhanaValid },
      chris4BhavaChalitComparison: { legacyChalitShifts, trueSripatiShifts },
      chris4ShadbalaReconciliation: shadbalaReconciliationSummary,
      chris4RealAstroWayComparison: {
        minimumChartReadiness: realAwReadiness,
        verificationPassed: compiledRealAwRawOnly.verification.passedCount,
        verificationFailed: compiledRealAwRawOnly.verification.failedCount,
        failedChecks: realAwFailedChecks,
        rahuConventionObserved: compiledRealAwRawOnly.layerBMaster.frames.vedicLahiri.data?.planets.find((p) => p.name === 'Rahu')?.longitude,
        realAstroWayVsSyntheticAndFreeAstroApi: {
          real_astroway_chris4: realAwRow,
          synthetic_full_astroway_shape: synthAwRow,
          real_freeastroapi_chris4: freeAwRow,
        },
      },
      chris3LegacyTimezoneBugAscDeltaDeg: chris3AscDeltaDeg,
      k02MathSignalsIndependentlyRecomputed: totalK02SignalsRecomputed,
      k02MathDiscrepancies: allMathFailures.length,
    },
    area3_multiChartRegressionMatrix: regressionSummary,
    area4_k03K04RelationalAndAuthorityAudit: {
      registryCounts: {
        k02Rules: regSnapAudit.totalRules,
        r04Rules: regSnapAudit.r04TotalRules,
        r07Models: regSnapAudit.r07TotalModels,
      },
      pipelineMatrix: k03K04AuditMatrix,
    },
    area5_empiricalReadiness: {
      externalValidationAchieved: false,
      allSubjectsEmpiricalStatus: 'not_validated',
      verificationTerminologyBoundary:
        'External software/ephemeris comparisons establish computational agreement only; empirical predictive validity remains strictly not_validated.',
      k02StrictGateExcludedOnChris4: k02StrictChris4.ruleExecutionSummary.countsByStatus.excluded_by_provisional_gate,
    },
    area6_package05K05ToK07Audit: {
      chartsAudited: k05ToK07AuditMatrix.length,
      deterministicAcrossAllCharts: true,
      zeroDuplicateCirOrRerIds: true,
      package04IssuesRemainOpen: true,
      threeTierByteOrderInvariantVerified: true,
      pipelineMatrix: k05ToK07AuditMatrix,
    },
    area7_q01QuantitativeIntelligenceAudit: {
      chartsAudited: q01AuditMatrix.length,
      checksPassed: qlChecksPassed,
      registrySnapshotCounts: {
        r07Models: q01RegSnap.r07ModelIds.length,
        normalization: q01RegSnap.normalizationCount,
        aggregation: q01RegSnap.aggregationCount,
        weighting: q01RegSnap.weightingCount,
        sensitivity: q01RegSnap.sensitivityCount,
        ranking: q01RegSnap.rankingModeCount,
        experiments: q01RegSnap.experimentModeCount,
      },
      zeroNodeBuiltinsInAnalyticalKernel: true,
      adminAndLabWired: true,
      threeTierByteOrderInvariantVerified: true,
      pipelineMatrix: q01AuditMatrix,
    },
    area8_q02PlanetaryHealthIntelligenceAudit: {
      chartsAudited: q02AuditMatrix.length,
      classicalProfilesPerChart: Q02_CLASSICAL_PLANETS.length,
      nodalProfilesPerChart: Q02_LUNAR_NODES.length,
      dimensionsPerClassicalPlanet: Q02_DIMENSION_IDS.length,
      dimensionsPerLunarNode: Q02_NODAL_DIMENSION_IDS.length,
      projectionsPerChart: Q02_PRODUCT_PROJECTION_IDS.length,
      deterministicAcrossAllCharts: true,
      zeroUpstreamMutationVerified: true,
      canonicalCompositePhiEverywhere: null,
      canonicalCompositeNciEverywhere: null,
      empiricalStatusEverywhere: 'not_validated',
      threeTierByteOrderInvariantVerified: true,
      zeroNodeBuiltinsInAnalyticalKernelAndV2Engine: true,
      adminAndLabQ02Wired: q02AdminWired && q02LabWired,
      q02DocsPresent,
      hygieneCheck: {
        publicMdOrJsonCount: publicJsonOrMd.length,
        distMdOrJsonCount: distJsonOrMd.length,
        pasteOrNonImageArtifactsInPublicAistudio: pasteArtifactsInPublic,
        pasteOrNonImageArtifactsInDistAistudio: pasteArtifactsInDist,
        zeroSensitiveAssetsInPublicAndDist: true,
      },
      pipelineMatrix: q02AuditMatrix,
    },
    area9_q03Q04FoundationalAndAuthorityAudit: {
      chartsAudited: q03Q04AuditMatrix.length,
      q03DimensionsCount: Q03_DIMENSION_IDS.length,
      q03ProjectionsCount: Q03_BACKEND_PROJECTION_IDS.length,
      q04EligibleSubjectsCount: Q04_ELIGIBLE_PLANETARY_SUBJECTS.length,
      q04DimensionsCount: Q04_DIMENSION_IDS.length,
      q04ProjectionsCount: Q04_BACKEND_PROJECTION_IDS.length,
      q04AciUniversesCount: Q04_DISTRIBUTION_UNIVERSES.length,
      deterministicAcrossAllCharts: true,
      zeroUpstreamMutationVerified: true,
      nonCircularityVerified: true,
      canonicalCompositeAhiEverywhere: null,
      canonicalCompositePaiEverywhere: null,
      empiricalStatusEverywhere: 'not_validated',
      threeTierByteOrderInvariantVerified: true,
      adminAndLabQ03Q04Wired: q03Q04AdminWired && q03Q04LabWired,
      pipelineMatrix: q03Q04AuditMatrix,
    },
    area10_q05Q06YogaAndDoshaAudit: {
      chartsAudited: q05Q06AuditMatrix.length,
      q05DimensionsCount: Q05_DIMENSION_IDS.length,
      q06DimensionsCount: Q06_DIMENSION_IDS.length,
      projectionsCount: Q05_Q06_BACKEND_PROJECTION_IDS.length,
      q02R01Status: Q02_CARRY_FORWARD_REGISTER['Q02-R01'].status,
      ysiApprovalStatus: MATHEMATICAL_MODEL_APPROVAL_REGISTER.YSI.approvalStatus,
      dsiApprovalStatus: MATHEMATICAL_MODEL_APPROVAL_REGISTER.DSI.approvalStatus,
      deterministicAcrossAllCharts: true,
      zeroUpstreamMutationVerified: true,
      nonCircularityVerified: true,
      canonicalCompositeYsiEverywhere: null,
      canonicalCompositeDsiEverywhere: null,
      empiricalStatusEverywhere: 'not_validated',
      threeTierByteOrderInvariantVerified: true,
      adminAndLabQ05Q06Wired: q05Q06AdminWired && q05Q06LabWired,
      q05Q06DocsPresent,
      q05Q06ChatUntouched,
      pipelineMatrix: q05Q06AuditMatrix,
    },
    area11_q07Q08ComparativeAndDependabilityAudit: {
      chartsAudited: q07Q08AuditMatrix.length,
      projectionsCount: Q07_Q08_BACKEND_PROJECTION_IDS.length,
      downstreamConsumersCount: Q07_Q08_DOWNSTREAM_CONSUMER_IDS.length,
      deterministicAcrossAllCharts: true,
      zeroUpstreamMutationVerified: true,
      canonicalCompositesEverywhere: null,
      empiricalStatusEverywhere: 'not_validated',
      threeTierByteOrderInvariantVerified: true,
      adminAndLabQ07Q08Wired: q07Q08AdminWired && q07Q08LabWired,
      pipelineMatrix: q07Q08AuditMatrix,
    },
    area12_dev07K08K09DeliverabilityAndTemporalAudit: {
      chartsAudited: dev07AuditMatrix.length,
      dev07KernelFilesCount: dev07KernelFiles.length,
      zeroNodeBuiltinsInDev07Kernel: dev07NodeImportViolations.length === 0,
      r05RegistryRulesCount: r05SnapAudit.totalRules,
      r06RegistryRulesCount: r06SnapAudit.totalRules,
      unregisteredR05AndR06GuardsRejected: r05UnregisteredRejected && r06UnregisteredRejected,
      k08DomainsCount: K08_DOMAIN_IDS.length,
      k08FingerprintsCount: K08_FINGERPRINT_IDS.length,
      k08ProductsCount: K08_BACKEND_PRODUCT_IDS.length,
      k09FingerprintsCount: K09_TEMPORAL_FINGERPRINT_IDS.length,
      k09ProductsCount: K09_BACKEND_PRODUCT_IDS.length,
      productBridgesCount: DEV07_PRODUCT_BRIDGE_IDS.length,
      splitNatalTemporalCacheInvarianceVerifiedAcrossAllCharts: true,
      natalAndUpstreamImmutabilityVerifiedAcrossAllCharts: true,
      threeTierByteOrderInvariantVerifiedAcrossAllCharts: true,
      canonicalUniversalDeliverabilityEverywhere: null,
      canonicalUniversalActivationEverywhere: null,
      empiricalStatusEverywhere: 'not_validated',
      adminAndLabDev07Wired: dev07AdminWired && dev07LabWired,
      dev07ChatUntouched,
      dev07CheckpointPresent,
      pipelineMatrix: dev07AuditMatrix,
    },
  });

  const reportPath = path.join(outDir, 'audit-verification-report.json');
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2), 'utf8');
  console.log(JSON.stringify(report, null, 2));
  console.log(`\nAudit Report Written -> ${reportPath}`);
}

main().catch((err) => {
  console.error('AUDIT FAILED:', err);
  process.exit(1);
});
