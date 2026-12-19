/**
 * Chart Intelligence (DEV08-B) — 16-Slice Projector
 *
 * Projects lightweight, purpose-built slices across K01–K09, Q01–Q08, and V2 Canonical Strength
 * onto the 16 `CHART_INTELLIGENCE_SLICE_KEYS`, respecting `houseFrame`, `laboratoryActive`,
 * and DEV08-A 7-category epistemic tagging (`wrapWithEpistemicEnvelope`).
 *
 * Pure TypeScript / Web-standard module (zero Node built-ins; Cloudflare Workers safe).
 */

import {
  DASHA_YEAR_CONVENTIONS,
  DEV08A_CLOSURE_VERSION,
  DEV08A_EXPERIMENTAL_MATHEMATICAL_MODEL_REGISTER,
  DEV08A_OUTSTANDING_REFINEMENT_REGISTER,
  K07_CONFLICT_FAMILY_CATALOG,
  K08_DOMAIN_IDS,
  Q03_DIMENSION_IDS,
  Q03_DIMENSION_TO_VECTOR_SYMBOL,
  Q04_DIMENSION_IDS,
  Q04_DIMENSION_TO_VECTOR_SYMBOL,
  Q04_ELIGIBLE_PLANETARY_SUBJECTS,
  Q05_DIMENSION_IDS,
  Q06_DIMENSION_IDS,
  T03_DEFERRED_MECHANISMS_REGISTRY,
  type K08DomainId,
  type Q02ClassicalPlanet,
  type Q02LunarNode,
  type Q04PlanetarySubject,
  type Q05Q06ConfigurationFoundationProfile,
} from '../analyticalKernel';
import { Q02_CLASSICAL_PLANETS, Q02_LUNAR_NODES } from '../analyticalKernel/q02Types';
import { Q05_DIMENSION_KEYS, Q06_DIMENSION_KEYS } from '../analyticalKernel/q05q06Types';
import { formatDMS, normalizeDeg } from '../jyotishMath';
import { wrapWithEpistemicEnvelope } from './accessPolicy';
import {
  buildLabOverlaysForSlices,
  computeLiveOarDiagnostics,
  evaluateAllExperimentalModelsOnChart,
  runZeroVsNullAudits,
} from './labComparator';
import type { ChartIntelligenceEngineResult } from './pipelineRunner';
import {
  FRAME_DEPENDENT_SLICE_KEYS,
  type ChartIntelligenceHouseFrame,
  type ChartIntelligenceSliceKey,
  type EpistemicEnvelope,
  type OverviewTimingOverlay,
  type PreProjectedFrameKey,
  type PreProjectedFrameSlices,
} from './types';

export interface ProjectedSlicePayload {
  epistemic: EpistemicEnvelope;
  data: Record<string, unknown>;
}

const DOMAIN_LABELS: Readonly<Record<K08DomainId, { title: string; subtitle: string }>> = {
  wealth: { title: 'Wealth & Resources', subtitle: '2nd & 11th houses, D2 Hora, Dhana pathways & liquidity' },
  career: { title: 'Career & Vocation', subtitle: '10th house, D10 Dasamsa, authority & execution pathways' },
  relationships: { title: 'Relationships & Partnership', subtitle: '7th house, D9 Navamsa, reciprocity & relational alignment' },
  education: { title: 'Learning & Intellect', subtitle: '4th & 5th houses, D24/D9 alignment, Mercury/Jupiter channels' },
  family: { title: 'Family & Roots', subtitle: '2nd & 4th houses, Moon/Venus stability & lineage bonds' },
  creativity: { title: 'Creativity & Expression', subtitle: '5th house, D7/D9 corroboration & creative transmission' },
  residence: { title: 'Home & Relocation', subtitle: '4th & 12th houses, D4 Chaturthamsa & spatial anchors' },
  social_influence: { title: 'Social Reach & Standing', subtitle: '11th & 10th houses, structural authority & public resonance' },
  spirituality: { title: 'Contemplation & Inner Path', subtitle: '9th & 12th houses, Ketu/Jupiter synthesis & detachment' },
};

function safeArray<T = unknown>(val: unknown): T[] {
  return Array.isArray(val) ? ([...val] as T[]) : [];
}

function asRecord(val: unknown): Record<string, unknown> | null {
  return val && typeof val === 'object' && !Array.isArray(val)
    ? (val as Record<string, unknown>)
    : null;
}

function asFiniteNum(val: unknown): number | null {
  if (val === null || val === undefined || val === '') return null;
  const n = Number(val);
  return Number.isFinite(n) ? n : null;
}

function extractDegreeInSign(rec: Record<string, unknown> | null): number | null {
  if (!rec) return null;
  const direct = asFiniteNum(rec.degreeInSign ?? rec.degree_in_sign);
  if (direct !== null) {
    const wrapped = ((direct % 30) + 30) % 30;
    return Number(wrapped.toFixed(6));
  }
  const lon = asFiniteNum(rec.longitude ?? rec.fullDegree ?? rec.absolute_degree ?? rec.abs_pos);
  if (lon !== null) {
    return Number((normalizeDeg(lon) % 30).toFixed(6));
  }
  const deg = asFiniteNum(rec.degree ?? rec.normDegree);
  if (deg !== null) {
    return Number((((deg % 30) + 30) % 30).toFixed(6));
  }
  return null;
}

function extractDms(rec: Record<string, unknown> | null): string | null {
  if (!rec) return null;
  if (typeof rec.dms === 'string' && rec.dms.trim()) return rec.dms.trim();
  const degInSign = extractDegreeInSign(rec);
  return degInSign !== null ? formatDMS(degInSign) : null;
}

function getInsufficientSlice(
  sliceKey: ChartIntelligenceSliceKey,
  engine: ChartIntelligenceEngineResult
): ProjectedSlicePayload {
  return {
    epistemic: wrapWithEpistemicEnvelope(
      {
        measurementState: 'missing',
        trustCeiling: 'blocked',
      },
      {
        conventionTags: [engine.bridge.bridgeReport.ayanamsa],
        caveats: engine.bridge.bridgeReport.caveats,
      }
    ),
    data: {
      sliceKey,
      insufficientInputs: true,
      bridgeStatus: engine.bridge.bridgeReport.bridgeStatus,
      missingInputs: engine.bridge.bridgeReport.missingInputs,
      caveats: engine.bridge.bridgeReport.caveats,
    },
  };
}

const FIRE_SIGNS = new Set(['aries', 'leo', 'sagittarius']);
const EARTH_SIGNS = new Set(['taurus', 'virgo', 'capricorn']);
const AIR_SIGNS = new Set(['gemini', 'libra', 'aquarius']);
const WATER_SIGNS = new Set(['cancer', 'scorpio', 'pisces']);

const MOVABLE_SIGNS = new Set(['aries', 'cancer', 'libra', 'capricorn']);
const FIXED_SIGNS = new Set(['taurus', 'leo', 'scorpio', 'aquarius']);
const DUAL_SIGNS = new Set(['gemini', 'virgo', 'sagittarius', 'pisces']);

function classifySignElement(sign: unknown): 'fire' | 'earth' | 'air' | 'water' | null {
  const s = String(sign ?? '').trim().toLowerCase();
  if (FIRE_SIGNS.has(s)) return 'fire';
  if (EARTH_SIGNS.has(s)) return 'earth';
  if (AIR_SIGNS.has(s)) return 'air';
  if (WATER_SIGNS.has(s)) return 'water';
  return null;
}

function classifySignModality(sign: unknown): 'movable' | 'fixed' | 'dual' | null {
  const s = String(sign ?? '').trim().toLowerCase();
  if (MOVABLE_SIGNS.has(s)) return 'movable';
  if (FIXED_SIGNS.has(s)) return 'fixed';
  if (DUAL_SIGNS.has(s)) return 'dual';
  return null;
}

const PUSHKARA_PADAS_BY_ELEMENT: Record<'fire' | 'earth' | 'air' | 'water', readonly number[]> = {
  fire: [7, 9],
  earth: [3, 5],
  air: [6, 8],
  water: [1, 3],
};

function computePushkaraNavamshaForSignDeg(
  signName: unknown,
  degreeInSign: number | null
): { navamshaPada: number | null; isPushkaraNavamsha: boolean; pushkaraPada: number | null } {
  const el = classifySignElement(signName);
  if (!el || degreeInSign === null || !Number.isFinite(degreeInSign)) {
    return { navamshaPada: null, isPushkaraNavamsha: false, pushkaraPada: null };
  }
  const wrapped = ((degreeInSign % 30) + 30) % 30;
  const pada = Math.min(9, Math.max(1, Math.floor(wrapped / (30 / 9)) + 1));
  const isPushkaraNavamsha = PUSHKARA_PADAS_BY_ELEMENT[el].includes(pada);
  return {
    navamshaPada: pada,
    isPushkaraNavamsha,
    pushkaraPada: isPushkaraNavamsha ? pada : null,
  };
}

function getFramePlanetsForHouseFrame(
  engine: ChartIntelligenceEngineResult,
  houseFrame: ChartIntelligenceHouseFrame
) {
  const frames = engine.compiledChart?.layerBMaster.frames;
  const vedicPlanets = frames?.vedicLahiri.data?.planets ?? [];
  if (houseFrame === 'sripati') {
    return frames?.bhavaChalit.data?.planets ?? vedicPlanets;
  }
  if (houseFrame === 'placidus') {
    return frames?.kpPlacidus.data?.planets ?? vedicPlanets;
  }
  return vedicPlanets;
}

function resolvePlanetHouseInFrame(
  planetName: string,
  engine: ChartIntelligenceEngineResult,
  houseFrame: ChartIntelligenceHouseFrame,
  fallbackHouse: number | null = null
): number | null {
  const framePlanets = getFramePlanetsForHouseFrame(engine, houseFrame);
  const match = framePlanets.find((p) => String(p.name) === planetName);
  const h = asFiniteNum(match?.house);
  if (h !== null && h >= 1 && h <= 12) return h;
  const vedicPlanets = engine.compiledChart?.layerBMaster.frames.vedicLahiri.data?.planets ?? [];
  const vMatch = vedicPlanets.find((p) => String(p.name) === planetName);
  const vh = asFiniteNum(vMatch?.house);
  return vh !== null && vh >= 1 && vh <= 12 ? vh : fallbackHouse;
}

type NigPrimaryHouseFrame = 'vedic_lahiri' | 'bhava_chalit' | 'kp_placidus';

function mapHouseFrameToNigFrame(houseFrame: ChartIntelligenceHouseFrame): NigPrimaryHouseFrame {
  if (houseFrame === 'sripati') return 'bhava_chalit';
  if (houseFrame === 'placidus') return 'kp_placidus';
  return 'vedic_lahiri';
}

function parseFrameScopedHouseEntityId(
  entityRef: string,
  targetNigFrame: NigPrimaryHouseFrame
): number | null {
  let match: RegExpMatchArray | null = null;
  if (targetNigFrame === 'vedic_lahiri') {
    match =
      entityRef.match(/^house:vedic_lahiri:H(\d+)$/i) ??
      entityRef.match(/^house:H?(\d+)$/i);
  } else if (targetNigFrame === 'bhava_chalit') {
    match = entityRef.match(/^house:bhava_chalit:Chalit_H(\d+)$/i);
  } else if (targetNigFrame === 'kp_placidus') {
    match = entityRef.match(/^house:kp_placidus:KP_H(\d+)$/i);
  }
  if (!match) return null;
  const n = Number(match[1]);
  return Number.isInteger(n) && n >= 1 && n <= 12 ? n : null;
}

function resolveStrictFrameOnlyOccupiedHouse(
  planetName: string,
  engine: ChartIntelligenceEngineResult,
  targetNigFrame: NigPrimaryHouseFrame
): number | null {
  const frames = engine.compiledChart?.layerBMaster.frames;
  if (!frames) return null;

  if (targetNigFrame === 'vedic_lahiri') {
    const match = (frames.vedicLahiri.data?.planets ?? []).find(
      (p) => String(p.name) === planetName
    );
    const h = asFiniteNum(match?.house);
    return h !== null && Number.isInteger(h) && h >= 1 && h <= 12 ? h : null;
  }

  if (targetNigFrame === 'bhava_chalit') {
    const isBhavaBlocked =
      frames.bhavaChalit.completeness === 'unavailable' ||
      !frames.bhavaChalit.data ||
      (engine.k01ToK07?.k01Repository?.rejectedOrBlockedFrames ?? []).some(
        (n) => n.frame === 'bhava_chalit'
      );
    if (isBhavaBlocked) return null;
    const match = (frames.bhavaChalit.data.planets ?? []).find(
      (p) => String(p.name) === planetName
    );
    const h = asFiniteNum(match?.chalit_house ?? match?.chalitHouse ?? match?.house);
    return h !== null && Number.isInteger(h) && h >= 1 && h <= 12 ? h : null;
  }

  const isKpBlocked =
    frames.kpPlacidus.completeness === 'unavailable' ||
    !frames.kpPlacidus.data ||
    (engine.k01ToK07?.k01Repository?.rejectedOrBlockedFrames ?? []).some(
      (n) => n.frame === 'kp_placidus'
    );
  if (isKpBlocked) return null;
  const match = (frames.kpPlacidus.data.planets ?? []).find(
    (p) => String(p.name) === planetName
  );
  const h = asFiniteNum(match?.house ?? match?.kp_house ?? match?.kpHouse);
  return h !== null && Number.isInteger(h) && h >= 1 && h <= 12 ? h : null;
}

function extractFrameHouseFootprintForSubject(
  fp:
    | {
        directOccupancy?: ReadonlyArray<{ chartFrame: string; targetEntityId: string }>;
        governance?: ReadonlyArray<{ chartFrame: string; targetEntityId: string }>;
        aspects?: ReadonlyArray<{
          chartFrame: string;
          directionRole: string;
          targetEntityId: string;
        }>;
        directAssociation?: ReadonlyArray<{
          chartFrame: string;
          counterpartyEntityId: string;
        }>;
      }
    | undefined,
  engine: ChartIntelligenceEngineResult,
  planetName: string,
  houseFrame: ChartIntelligenceHouseFrame
) {
  const targetNigFrame = mapHouseFrameToNigFrame(houseFrame);
  const occupiedSet = new Set<number>();
  const governedSet = new Set<number>();
  const aspectedSet = new Set<number>();
  const aspectedPlanets: string[] = [];
  const aspectedPlanetSet = new Set<string>();
  const associatedPlanets: string[] = [];
  const associatedPlanetSet = new Set<string>();

  for (const l of fp?.directOccupancy ?? []) {
    if (l.chartFrame !== targetNigFrame) continue;
    const h = parseFrameScopedHouseEntityId(l.targetEntityId, targetNigFrame);
    if (h !== null) occupiedSet.add(h);
  }

  if (occupiedSet.size === 0) {
    const strictFallbackHouse = resolveStrictFrameOnlyOccupiedHouse(
      planetName,
      engine,
      targetNigFrame
    );
    if (strictFallbackHouse !== null) {
      occupiedSet.add(strictFallbackHouse);
    }
  }

  for (const l of fp?.governance ?? []) {
    if (l.chartFrame !== targetNigFrame) continue;
    const h = parseFrameScopedHouseEntityId(l.targetEntityId, targetNigFrame);
    if (h !== null) governedSet.add(h);
  }

  for (const l of fp?.aspects ?? []) {
    if (l.chartFrame !== targetNigFrame || l.directionRole !== 'outgoing') continue;
    const h = parseFrameScopedHouseEntityId(l.targetEntityId, targetNigFrame);
    if (h !== null) {
      aspectedSet.add(h);
    } else if (l.targetEntityId.startsWith('planet:')) {
      const targetPlanet = l.targetEntityId.replace(/^planet:/, '');
      if (targetPlanet && !aspectedPlanetSet.has(targetPlanet)) {
        aspectedPlanetSet.add(targetPlanet);
        aspectedPlanets.push(targetPlanet);
      }
    }
  }

  for (const l of fp?.directAssociation ?? []) {
    if (l.chartFrame !== targetNigFrame) continue;
    if (l.counterpartyEntityId.startsWith('planet:')) {
      const counterpartyPlanet = l.counterpartyEntityId.replace(/^planet:/, '');
      if (counterpartyPlanet && !associatedPlanetSet.has(counterpartyPlanet)) {
        associatedPlanetSet.add(counterpartyPlanet);
        associatedPlanets.push(counterpartyPlanet);
      }
    }
  }

  return {
    occupiedSet,
    governedSet,
    aspectedSet,
    occupiedHouses: Array.from(occupiedSet).sort((a, b) => a - b),
    governedHouses: Array.from(governedSet).sort((a, b) => a - b),
    aspectedHouses: Array.from(aspectedSet).sort((a, b) => a - b),
    aspectedPlanets,
    associatedPlanets,
  };
}

function buildChartStructureProfile(
  engine: ChartIntelligenceEngineResult,
  houseFrame: ChartIntelligenceHouseFrame = 'whole_sign'
): Record<string, unknown> {
  const { compiledChart, k01ToK07, q07q08 } = engine;
  const vedic = compiledChart?.layerBMaster.frames.vedicLahiri.data;
  const vedicPlanets = vedic?.planets ?? [];
  const asc = (vedic?.ascendant ?? null) as Record<string, unknown> | null;
  const k06 = k01ToK07?.k06Structural;
  const nss = k06?.natalStructuralSignature;

  const elementBuckets: Record<'fire' | 'earth' | 'air' | 'water', string[]> = {
    fire: [],
    earth: [],
    air: [],
    water: [],
  };
  const modalityBuckets: Record<'movable' | 'fixed' | 'dual', string[]> = {
    movable: [],
    fixed: [],
    dual: [],
  };
  const angularityBuckets: Record<'kendra' | 'panapara' | 'apoklima', string[]> = {
    kendra: [],
    panapara: [],
    apoklima: [],
  };
  const hemisphereBuckets = {
    easternH10ToH3: [] as string[],
    westernH4ToH9: [] as string[],
    lowerH1ToH6: [] as string[],
    upperH7ToH12: [] as string[],
  };

  let sunHouse: number | null = null;
  for (const pl of vedicPlanets) {
    const name = String(pl.name || '').trim();
    if (!name || name === 'Ascendant') continue;
    const el = classifySignElement(pl.sign);
    if (el) elementBuckets[el].push(name);
    const mod = classifySignModality(pl.sign);
    if (mod) modalityBuckets[mod].push(name);

    const h = resolvePlanetHouseInFrame(name, engine, houseFrame, asFiniteNum(pl.house));
    if (h !== null && h >= 1 && h <= 12) {
      if (name === 'Sun') sunHouse = h;
      if (h === 1 || h === 4 || h === 7 || h === 10) {
        angularityBuckets.kendra.push(name);
      } else if (h === 2 || h === 5 || h === 8 || h === 11) {
        angularityBuckets.panapara.push(name);
      } else {
        angularityBuckets.apoklima.push(name);
      }

      if (h >= 10 || h <= 3) {
        hemisphereBuckets.easternH10ToH3.push(name);
      } else {
        hemisphereBuckets.westernH4ToH9.push(name);
      }

      if (h >= 1 && h <= 6) {
        hemisphereBuckets.lowerH1ToH6.push(name);
      } else {
        hemisphereBuckets.upperH7ToH12.push(name);
      }
    }
  }

  const chartSect: 'diurnal' | 'nocturnal' | 'indeterminate' =
    sunHouse === null ? 'indeterminate' : sunHouse >= 7 && sunHouse <= 12 ? 'diurnal' : 'nocturnal';

  return {
    compositeAuthorized: false,
    houseFrame,
    lagnaElement: asc ? classifySignElement(asc.sign) : null,
    lagnaModality: asc ? classifySignModality(asc.sign) : null,
    elements: {
      fire: { count: elementBuckets.fire.length, planets: elementBuckets.fire },
      earth: { count: elementBuckets.earth.length, planets: elementBuckets.earth },
      air: { count: elementBuckets.air.length, planets: elementBuckets.air },
      water: { count: elementBuckets.water.length, planets: elementBuckets.water },
    },
    modalities: {
      movable: { count: modalityBuckets.movable.length, planets: modalityBuckets.movable },
      fixed: { count: modalityBuckets.fixed.length, planets: modalityBuckets.fixed },
      dual: { count: modalityBuckets.dual.length, planets: modalityBuckets.dual },
    },
    angularity: {
      kendra: { houses: [1, 4, 7, 10], count: angularityBuckets.kendra.length, planets: angularityBuckets.kendra },
      panapara: { houses: [2, 5, 8, 11], count: angularityBuckets.panapara.length, planets: angularityBuckets.panapara },
      apoklima: { houses: [3, 6, 9, 12], count: angularityBuckets.apoklima.length, planets: angularityBuckets.apoklima },
    },
    hemispheres: {
      easternH10ToH3: { count: hemisphereBuckets.easternH10ToH3.length, planets: hemisphereBuckets.easternH10ToH3 },
      westernH4ToH9: { count: hemisphereBuckets.westernH4ToH9.length, planets: hemisphereBuckets.westernH4ToH9 },
      lowerHorizonH1ToH6: { count: hemisphereBuckets.lowerH1ToH6.length, planets: hemisphereBuckets.lowerH1ToH6 },
      upperHorizonH7ToH12: { count: hemisphereBuckets.upperH7ToH12.length, planets: hemisphereBuckets.upperH7ToH12 },
    },
    sect: {
      chartSect,
      sunHouse,
      diurnalPlanets: ['Sun', 'Jupiter', 'Saturn'],
      nocturnalPlanets: ['Moon', 'Venus', 'Mars'],
    },
    robustnessMultiFactor: {
      robustCoreCounts: q07q08?.focusedConsumption.robustCoreCounts ?? null,
      emergentPatternsCount: nss?.robustnessProfile.emergentPatterns?.length ?? 0,
      structuralBalanceProfilesCount: nss?.robustnessProfile.structuralBalanceProfiles?.length ?? 0,
      redundancyPathwaysCount: nss?.resilienceProfile.redundancyPathways?.length ?? 0,
      sensitivityChangesCount: k06?.focusedConsumption?.sensitivityChangesDetectedCount ?? 0,
    },
  };
}

function projectOverviewSlice(
  engine: ChartIntelligenceEngineResult,
  houseFrame: ChartIntelligenceHouseFrame = 'whole_sign'
): ProjectedSlicePayload {
  const { bridge, compiledChart, k01ToK07, q02, q03, q05q06, q07q08, k08, k09 } = engine;
  const vedic = compiledChart?.layerBMaster.frames.vedicLahiri.data;
  const kp = compiledChart?.layerBMaster.frames.kpPlacidus.data;

  const asc = (vedic?.ascendant ?? null) as Record<string, unknown> | null;
  const sun = vedic?.planets.find((p) => String(p.name) === 'Sun') ?? null;
  const moon = vedic?.planets.find((p) => String(p.name) === 'Moon') ?? null;

  const activeK08Fingerprints = (k08?.natalDeliverabilitySignature.fingerprints ?? [])
    .filter((f) => f.active)
    .map((f) => ({ id: f.fingerprintId, summary: f.summary }));

  const activeK09Fingerprints = (k09?.fingerprints ?? [])
    .filter((f) => f.active)
    .map((f) => ({ id: f.fingerprintId, summary: f.summary }));

  const robustCounts = q07q08?.focusedConsumption.robustCoreCounts ?? null;
  const qualifiedYogas = (q05q06?.focusedConsumption.qualifiedYogaHighlights ?? []).slice(0, 6);
  const doshaHighlights = (q05q06?.focusedConsumption.doshaConditionHighlights ?? []).slice(0, 6);

  const relational = buildRelationalSummary(engine, houseFrame);
  const vedicPlanets = vedic?.planets ?? [];
  const lagneshPlanet = q03?.focusedConsumption.lagneshPlanet ?? null;

  const shadbalaRankings = Q02_CLASSICAL_PLANETS.map((planet) => {
    const compact = q02?.normalizedCanonical.classicalPlanetsCompact[planet];
    const vedicPos = vedicPlanets.find((p) => String(p.name) === planet) ?? null;
    const sb = compact?.shadbalaBphsVsModern;
    const op = compact?.operatingCompact;
    const pos = compact?.positionalAndDivisionalCompact;
    const activePlanetHouse = resolvePlanetHouseInFrame(
      planet,
      engine,
      houseFrame,
      pos?.d1House ?? asFiniteNum(vedicPos?.house) ?? null
    );
    const ratio =
      typeof sb?.bphsUncappedRatio === 'number'
        ? Number(sb.bphsUncappedRatio.toFixed(2))
        : typeof sb?.totalRupas === 'number' && sb.bphsMinRupas > 0
        ? Number((sb.totalRupas / sb.bphsMinRupas).toFixed(2))
        : null;
    return {
      entityRef: `planet:${planet}`,
      planet,
      totalRupas: typeof sb?.totalRupas === 'number' ? Number(sb.totalRupas.toFixed(2)) : null,
      bphsMinRupas: sb?.bphsMinRupas ?? null,
      bphsUncappedRatio: ratio,
      meetsMinimum: ratio !== null ? ratio >= 1 : null,
      sign: pos?.d1Sign ?? vedicPos?.sign ?? null,
      house: activePlanetHouse,
      dignity: pos?.d1DignityLabel ?? vedicPos?.dignity ?? null,
      isRetrograde: Boolean(op?.isRetrograde),
      isCombust: Boolean(op?.isCombust),
    };
  }).sort((a, b) => (b.bphsUncappedRatio ?? -1) - (a.bphsUncappedRatio ?? -1));

  const structuralGovernanceHubs = Q02_CLASSICAL_PLANETS.map((planet) => {
    const ori = k01ToK07?.k03Authority.functionalOrientationProfiles?.[planet] ?? null;
    const governedHouses = ori?.directHouseLordships?.ruledHouses ?? [];
    return {
      entityRef: `planet:${planet}`,
      planet,
      role: ori?.role ?? null,
      governedHouses,
      isLagnesh: lagneshPlanet === planet,
      isYogakaraka: Boolean(ori?.yogakaraka),
      isConditionalMaraka: Boolean(ori?.conditionalMaraka),
    };
  }).filter((h) => h.governedHouses.length > 0 || h.isLagnesh || h.isYogakaraka);

  const savArr = vedic?.ashtakavarga?.sarvashtakavarga ?? [];
  const ascSignIdx = Number((vedic?.ascendant as Record<string, unknown> | null)?.signIndex ?? 0);
  const savByHouse = Array.from({ length: 12 }, (_, idx) => {
    const houseNumber = idx + 1;
    const k08House = k08?.houseDeliverabilityProfiles[houseNumber];
    const q07House = q07q08?.normalizedCanonical.houseSummaryByNumber[houseNumber];
    const wholeSignIdx = (ascSignIdx + idx) % 12;
    const savBindus =
      typeof q07House?.savBindus === 'number'
        ? q07House.savBindus
        : typeof savArr[wholeSignIdx] === 'number'
        ? savArr[wholeSignIdx]
        : null;
    return {
      houseNumber,
      entityRef: `house:${houseNumber}`,
      sign: k08House?.wholeSignName ?? null,
      lord: k08House?.bhaveshaSubject ?? q07House?.lordPlanet ?? null,
      savBindus,
      bhavabalaVirupas: k08House?.dimensions.bhavabalaVirupas ?? q07House?.bhavabalaTotalVirupas ?? null,
    };
  });
  const withSav = savByHouse.filter((h) => typeof h.savBindus === 'number');
  const strongestSavHouse =
    withSav.length > 0
      ? withSav.reduce((best, cur) => ((cur.savBindus ?? 0) > (best.savBindus ?? 0) ? cur : best))
      : null;
  const weakestSavHouse =
    withSav.length > 0
      ? withSav.reduce((low, cur) => ((cur.savBindus ?? 999) < (low.savBindus ?? 999) ? cur : low))
      : null;

  const d1VsD9Contrasts = Q02_CLASSICAL_PLANETS.map((planet) => {
    const pos = q02?.normalizedCanonical.classicalPlanetsCompact[planet]?.positionalAndDivisionalCompact;
    return {
      entityRef: `planet:${planet}`,
      planet,
      d1Sign: pos?.d1Sign ?? null,
      d1Dignity: pos?.d1DignityLabel ?? null,
      d9Sign: pos?.d9Sign ?? null,
      d9Dignity: pos?.d9DignityLabel ?? null,
      isVargottama: Boolean(pos?.isVargottama),
      divisionalClassification: pos?.divisionalClassification ?? 'unavailable',
    };
  });

  const rankedDiscoveries: Array<{
    id: string;
    kind: string;
    entityRef: string;
    title: string;
    detail: string;
    targetCategoryId: string;
    targetViewId: string;
  }> = [];

  const topCapacity = shadbalaRankings.find((p) => p.bphsUncappedRatio !== null);
  if (topCapacity) {
    rankedDiscoveries.push({
      id: `disc-top-capacity-${topCapacity.planet.toLowerCase()}`,
      kind: 'capacity_peak',
      entityRef: topCapacity.entityRef,
      title: `${topCapacity.planet} · ${topCapacity.bphsUncappedRatio?.toFixed(2)}× Classical Minimum`,
      detail: `Highest relative Shadbala (${topCapacity.totalRupas?.toFixed(2) ?? '—'} Rupas) in D1 ${topCapacity.sign ?? '—'} (H${topCapacity.house ?? '—'}).`,
      targetCategoryId: 'planets',
      targetViewId: 'planet-by-planet-explorer',
    });
  }

  const lagneshHub = structuralGovernanceHubs.find((h) => h.isLagnesh || h.isYogakaraka);
  if (lagneshHub) {
    rankedDiscoveries.push({
      id: `disc-gov-${lagneshHub.planet.toLowerCase()}`,
      kind: 'governance_hub',
      entityRef: lagneshHub.entityRef,
      title: `${lagneshHub.planet} · ${lagneshHub.isYogakaraka ? 'Yogakaraka' : 'Chart Ruler'} Governance`,
      detail: `Anchors ${lagneshHub.governedHouses.map((n) => `H${n}`).join(' & ')} (${lagneshHub.role ? String(lagneshHub.role).replace(/_/g, ' ') : 'structural hub'}).`,
      targetCategoryId: 'relational',
      targetViewId: 'influence-footprints',
    });
  }

  const vargaContrast =
    d1VsD9Contrasts.find(
      (c) =>
        !c.isVargottama &&
        c.divisionalClassification !== 'unavailable' &&
        (String(c.divisionalClassification).includes('diverg') ||
          String(c.divisionalClassification).includes('reinforc') ||
          (c.d1Dignity && c.d9Dignity && c.d1Dignity !== c.d9Dignity))
    ) ?? d1VsD9Contrasts.find((c) => c.isVargottama);
  if (vargaContrast) {
    rankedDiscoveries.push({
      id: `disc-varga-${vargaContrast.planet.toLowerCase()}`,
      kind: 'divisional_contrast',
      entityRef: vargaContrast.entityRef,
      title: vargaContrast.isVargottama
        ? `${vargaContrast.planet} · Vargottama Alignment (${vargaContrast.d1Sign})`
        : `${vargaContrast.planet} · D1 (${vargaContrast.d1Dignity ?? vargaContrast.d1Sign}) vs D9 (${vargaContrast.d9Dignity ?? vargaContrast.d9Sign})`,
      detail: vargaContrast.isVargottama
        ? 'Identical sign across D1 natal and D9 Navamsa reinforces foundational resilience.'
        : 'Contrasting natal and Navamsa standing warrants inspection alongside D1 conditions.',
      targetCategoryId: 'divisional',
      targetViewId: 'cross-divisional-comparison',
    });
  }

  if (weakestSavHouse && strongestSavHouse && weakestSavHouse.houseNumber !== strongestSavHouse.houseNumber) {
    rankedDiscoveries.push({
      id: `disc-sav-h${weakestSavHouse.houseNumber}`,
      kind: 'house_sav_contrast',
      entityRef: weakestSavHouse.entityRef,
      title: `House ${strongestSavHouse.houseNumber} Peak (${strongestSavHouse.savBindus} SAV) vs. House ${weakestSavHouse.houseNumber} Watchpoint (${weakestSavHouse.savBindus} SAV)`,
      detail: `Widest Sarvashtakavarga spread across the 12 houses (${weakestSavHouse.lord ?? 'Lord'} governs H${weakestSavHouse.houseNumber}).`,
      targetCategoryId: 'houses',
      targetViewId: 'house-overview',
    });
  }

  const firstPml = (k01ToK07?.k05Interaction.pml.entries ?? [])[0];
  if (firstPml) {
    rankedDiscoveries.push({
      id: `disc-pml-${firstPml.mechanism.toLowerCase()}`,
      kind: 'modification_trace',
      entityRef: firstPml.targetEntity.id.includes(':')
        ? firstPml.targetEntity.id
        : `planet:${firstPml.targetEntity.id}`,
      title: `${firstPml.targetEntity.id.replace(/^planet:/, '')} · Active ${firstPml.mechanism === 'I05' ? 'Cancellation' : 'Compensation'} Trace`,
      detail: firstPml.appliedModification.summary,
      targetCategoryId: 'doshas',
      targetViewId: 'cancellation-mitigation',
    });
  }

  return {
    epistemic: wrapWithEpistemicEnvelope(
      {
        isMultidimensionalVector: true,
        hasMethodologicalCaveat:
          houseFrame !== 'whole_sign' || bridge.bridgeReport.bridgeStatus !== 'full_canonical',
      },
      {
        conventionTags: [
          `houseFrame:${houseFrame}`,
          `ayanamsa:${bridge.bridgeReport.ayanamsa}`,
          `node:${bridge.bridgeReport.nodeConvention}`,
          `strength:${bridge.bridgeReport.canonicalStrengthStatus}`,
        ],
        caveats: bridge.bridgeReport.caveats,
      }
    ),
    data: {
      houseFrame,
      anchors: {
        ascendant: asc
          ? {
              entityRef: 'ascendant:Ascendant',
              sign: asc.sign ?? q03?.focusedConsumption.ascendantSign ?? null,
              degreeInSign: extractDegreeInSign(asc),
              dms: extractDms(asc),
              nakshatra: asc.nakshatra ?? null,
              pada: asc.pada ?? null,
              lagnesh: lagneshPlanet,
            }
          : null,
        sun: sun
          ? {
              entityRef: 'planet:Sun',
              sign: sun.sign ?? null,
              house: resolvePlanetHouseInFrame('Sun', engine, houseFrame, asFiniteNum(sun.house)),
              degreeInSign: extractDegreeInSign(asRecord(sun)),
              dms: extractDms(asRecord(sun)),
              nakshatra: sun.nakshatra ?? null,
              dignity: sun.dignity ?? null,
            }
          : null,
        moon: moon
          ? {
              entityRef: 'planet:Moon',
              sign: moon.sign ?? null,
              house: resolvePlanetHouseInFrame('Moon', engine, houseFrame, asFiniteNum(moon.house)),
              degreeInSign: extractDegreeInSign(asRecord(moon)),
              dms: extractDms(asRecord(moon)),
              nakshatra: moon.nakshatra ?? null,
              pada: moon.pada ?? null,
              dignity: moon.dignity ?? null,
            }
          : null,
      },
      houseFrameSupport: bridge.bridgeReport.houseFrameSupport,
      kpAvailable: Boolean(kp && Array.isArray(kp.cusps) && kp.cusps.length === 12),
      robustCoreCounts: robustCounts,
      dependabilitySummary: q07q08?.normalizedCanonical.dependabilityAndLineageSummary ?? null,
      birthDataIntegrity: q07q08?.normalizedCanonical.birthDataIntegritySummary ?? null,
      configurationCounts: q05q06?.focusedConsumption.coverageCounts ?? null,
      qualifiedYogasPreview: qualifiedYogas,
      doshaHighlightsPreview: doshaHighlights,
      deliverabilityFingerprints: activeK08Fingerprints,
      temporalFingerprints: activeK09Fingerprints,
      activeDashaStack: k09?.activeStack ?? null,
      activeIntervals: (k09?.activeIntervals ?? []).slice(0, 5).map((iv) => ({
        intervalId: iv.intervalId,
        level: iv.hierarchyLevel,
        lord: iv.lord,
        startUtc: iv.startUtc,
        endUtcExclusive: iv.endUtcExclusive,
        progressFraction: iv.progressFractionAtTarget,
      })),
      domainPulse: K08_DOMAIN_IDS.map((domainId) => {
        const k08Dom = k08?.domainDeliverability[domainId];
        const k09Dom = k09?.domainTemporalMatrix.domains[domainId];
        return {
          domainId,
          entityRef: `domain:${domainId}`,
          label: DOMAIN_LABELS[domainId].title,
          natalDeliverabilityStatus: k08Dom?.functionalDeliverabilitySummary ?? 'indeterminate',
          dynamicTemporalQualification: k09Dom?.dynamicTemporalQualification ?? 'dormant_baseline_preserved',
        };
      }),
      q02StrictVsComprehensiveDivergences:
        q02?.expandedForensic.dualViewsAndDependability.strictNonProvisionalSummary
          .strictVsComprehensiveDeltaCountByPlanet ?? null,
      shadbalaRankings,
      shadowNodesExcluded: ['Rahu', 'Ketu'],
      structuralGovernanceHubs,
      houseExtremes: {
        savByHouse,
        strongestSavHouse,
        weakestSavHouse,
      },
      planetHouseFootprintMatrix: relational.planetHouseFootprintMatrix,
      d1VsD9Contrasts,
      rankedDiscoveries: rankedDiscoveries.slice(0, 5),
      chartStructureProfile: buildChartStructureProfile(engine, houseFrame),
    },
  };
}

function projectDependabilitySlice(engine: ChartIntelligenceEngineResult): ProjectedSlicePayload {
  const { bridge, q07q08, compiledChart } = engine;
  const q08Proj = q07q08?.expandedForensic.q08DependabilityAndScenarios;
  const projections = q07q08?.projections;
  const manifest = compiledChart?.manifest;

  const slimProposition = (p: Record<string, unknown>) => ({
    propositionId: p.propositionId,
    title: p.title,
    domain: p.domain,
    indexFamily: p.indexFamily,
    subjectEntityId: p.subjectEntityId,
    statement: p.statement,
    bucket: p.bucket,
    dependabilityClass: p.dependabilityClass,
    coverageLevel: p.coverageLevel,
  });

  const rawEvidenceExp = asRecord(
    (projections?.evidence_dependability_explorer.payload as Record<string, unknown> | undefined)
      ?.evidenceLineageDependability
  );
  const evidenceDependabilityExplorer = Object.keys(rawEvidenceExp).length > 0
    ? {
        evidenceLineageDependability: {
          carryForwardRequirementId: rawEvidenceExp.carryForwardRequirementId ?? 'Q02-R05',
          provisionalRootEvidenceIds: safeArray(rawEvidenceExp.provisionalRootEvidenceIds),
          downgradedDependentFindingIds: safeArray(rawEvidenceExp.downgradedDependentFindingIds),
          unaffectedIndependentFindingIds: safeArray(rawEvidenceExp.unaffectedIndependentFindingIds),
          independentD1LongitudesPreservedUsable: Boolean(
            rawEvidenceExp.independentD1LongitudesPreservedUsable ?? true
          ),
          globalTaintBlocked: true,
          recordsCount: Object.keys(asRecord(rawEvidenceExp.recordsByFindingId)).length,
          summaryNotes: safeArray(rawEvidenceExp.summaryNotes),
          empiricalStatus: rawEvidenceExp.empiricalStatus ?? 'not_validated',
        },
      }
    : null;

  const rawBoundaryMap = asRecord(
    (projections?.boundary_sensitivity_map.payload as Record<string, unknown> | undefined)
      ?.boundarySensitivityMap
  );
  const boundarySensitivityMap = Object.keys(rawBoundaryMap).length > 0
    ? {
        boundarySensitivityMap: {
          countsByClassification: rawBoundaryMap.countsByClassification ?? {},
          countsByDomain: rawBoundaryMap.countsByDomain ?? {},
          exposedSubjects: safeArray(rawBoundaryMap.exposedSubjects),
          unboundedSubjects: safeArray(rawBoundaryMap.unboundedSubjects),
          positiveMarginSubjects: safeArray(rawBoundaryMap.positiveMarginSubjects),
          universalTimeToDegFactorBlocked: true,
          entries: safeArray<Record<string, unknown>>(rawBoundaryMap.entries).map((entry) => ({
            entryId: entry.entryId,
            subject: entry.subject,
            entityId: entry.entityId,
            boundaryDomain: entry.boundaryDomain,
            currentValue: entry.currentValue,
            currentLongitudeDeg: entry.currentLongitudeDeg,
            nearestBoundaryDeg: entry.nearestBoundaryDeg,
            boundaryLabel: entry.boundaryLabel,
            circularDistanceDeg: entry.circularDistanceDeg,
            uncertaintyBoundDeg: entry.uncertaintyBoundDeg,
            uncertaintyBoundSource: entry.uncertaintyBoundSource,
            boundaryMarginDeg: entry.boundaryMarginDeg,
            classification: entry.classification,
          })),
        },
      }
    : null;

  const rawStress = asRecord(
    (projections?.natal_chart_stress_testing_results.payload as Record<string, unknown> | undefined)
      ?.stressTesting
  );
  const stressTestingResults = Object.keys(rawStress).length > 0
    ? {
        stressTesting: {
          sharedBaselineCacheFingerprint: rawStress.sharedBaselineCacheFingerprint ?? null,
          scenariosEvaluatedCount: rawStress.scenariosEvaluatedCount ?? 0,
          scenarioDeltas: safeArray(rawStress.scenarioDeltas),
          budgetRespected: true,
          continuousInvarianceClaimBlockedWithoutBoundedProof: true,
          empiricalStatus: rawStress.empiricalStatus ?? 'not_validated',
        },
      }
    : null;

  const rawRobust = asRecord(
    (projections?.robust_natal_core.payload as Record<string, unknown> | undefined)?.robustNatalCore
  );
  const robustNatalCore = Object.keys(rawRobust).length > 0
    ? {
        robustNatalCore: {
          coreId: rawRobust.coreId ?? null,
          chartVersion: rawRobust.chartVersion ?? null,
          replacesNatalChart: false,
          countsByBucket: rawRobust.countsByBucket ?? {},
          bucketA_robust_core: safeArray<Record<string, unknown>>(
            rawRobust.bucketA_robust_core
          ).map(slimProposition),
          bucketB_stable_and_conditional: safeArray<Record<string, unknown>>(
            rawRobust.bucketB_stable_and_conditional
          ).map(slimProposition),
          bucketC_sensitive: safeArray<Record<string, unknown>>(
            rawRobust.bucketC_sensitive
          ).map(slimProposition),
          bucketD_indeterminate: safeArray<Record<string, unknown>>(
            rawRobust.bucketD_indeterminate
          ).map(slimProposition),
          empiricalStatus: rawRobust.empiricalStatus ?? 'not_validated',
        },
      }
    : null;

  const rawCond = asRecord(projections?.conditional_and_sensitive_findings.payload);
  const conditionalAndSensitiveFindings = Object.keys(rawCond).length > 0
    ? {
        bucketB_stable_and_conditional: safeArray<Record<string, unknown>>(
          rawCond.bucketB_stable_and_conditional
        ).map(slimProposition),
        bucketC_sensitive: safeArray<Record<string, unknown>>(rawCond.bucketC_sensitive).map(
          slimProposition
        ),
        bucketD_indeterminate: safeArray<Record<string, unknown>>(
          rawCond.bucketD_indeterminate
        ).map(slimProposition),
      }
    : null;

  const rawMeth = asRecord(
    (projections?.methodological_stability_explorer.payload as Record<string, unknown> | undefined)
      ?.methodologicalVsComputational
  );
  const methodologicalStabilityExplorer = Object.keys(rawMeth).length > 0
    ? {
        methodologicalVsComputational: {
          countsByCategory: rawMeth.countsByCategory ?? {},
          issueRegisterCaveatsPreserved: safeArray(rawMeth.issueRegisterCaveatsPreserved),
          unaveragedVariantsPreserved: true,
          empiricalStatus: rawMeth.empiricalStatus ?? 'not_validated',
          records: safeArray<Record<string, unknown>>(rawMeth.records).map((r) => ({
            recordId: r.recordId,
            topic: r.topic,
            category: r.category,
            affectedEntities: safeArray(r.affectedEntities),
            affectedDimensions: safeArray(r.affectedDimensions),
            flipsClassificationOrThreshold: Boolean(r.flipsClassificationOrThreshold),
            isComputationalError: Boolean(r.isComputationalError),
            caveatPreserved: r.caveatPreserved ?? '',
          })),
        },
      }
    : null;

  const rawDual = asRecord(
    (projections?.robust_vs_comprehensive_comparison.payload as Record<string, unknown> | undefined)
      ?.dualViews
  );
  const robustView = asRecord(rawDual.robustView);
  const compView = asRecord(rawDual.comprehensiveView);
  const robustCount = safeArray(robustView.includedPropositionIds).length;
  const compCount = safeArray(compView.includedPropositionIds).length;
  const robustVsComprehensiveComparison = Object.keys(rawDual).length > 0
    ? {
        dualViews: {
          divergenceSummary:
            typeof rawDual.divergenceSummary === 'string' && rawDual.divergenceSummary
              ? rawDual.divergenceSummary
              : `Strict robust view preserves ${robustCount} core anchor(s); comprehensive view preserves all ${compCount} evaluated findings side by side.`,
          robustView: {
            viewId: robustView.viewId ?? 'q08_robust_view',
            inclusionPolicy: robustView.inclusionPolicy ?? 'bucket_A_and_verified_B_only',
            includedCount: robustCount,
            withheldCount: safeArray(robustView.withheldFromPrimaryClaimIds).length,
          },
          comprehensiveView: {
            viewId: compView.viewId ?? 'q08_comprehensive_view',
            inclusionPolicy: compView.inclusionPolicy ?? 'all_A_B_C_D_with_explicit_dependability',
            includedCount: compCount,
          },
          divergencesCount: safeArray(rawDual.divergences).length,
          autoOverrideBlocked: true,
          empiricalStatus: rawDual.empiricalStatus ?? 'not_validated',
        },
      }
    : null;

  return {
    epistemic: wrapWithEpistemicEnvelope(
      {
        isClassicalCalculation: true,
        hasMethodologicalCaveat: true,
      },
      {
        conventionTags: [
          `bridge:${bridge.bridgeReport.bridgeStatus}`,
          `strength:${bridge.bridgeReport.canonicalStrengthStatus}`,
          `node:${bridge.bridgeReport.nodeConvention}`,
        ],
        caveats: bridge.bridgeReport.caveats,
      }
    ),
    data: {
      bridgeProvenance: bridge.bridgeReport,
      datasetManifestSummary: manifest
        ? {
            minimumChartReady: manifest.minimumChartReadiness.ready,
            comprehensiveReady: manifest.comprehensiveFoundationalCompleteness.ready,
            completenessRatio: manifest.comprehensiveFoundationalCompleteness.completenessRatio,
            missingKeys: manifest.comprehensiveFoundationalCompleteness.missingOrUnresolvedKeys,
            countsByStatus: manifest.countsByStatus,
          }
        : null,
      birthDataIntegrityProfile: projections?.birth_data_integrity_profile.payload ?? null,
      evidenceDependabilityExplorer,
      boundarySensitivityMap,
      stressTestingResults,
      robustNatalCore,
      conditionalAndSensitiveFindings,
      methodologicalStabilityExplorer,
      dependencyReliabilityTrace: q08Proj
        ? {
            recordsCount: safeArray(q08Proj.dependencyReliability).length,
            preservedByRobustAlternativeCount: safeArray<Record<string, unknown>>(
              q08Proj.dependencyReliability
            ).filter((r) => Boolean(r.preservedByRobustAlternative)).length,
          }
        : null,
      robustVsComprehensiveComparison,
      q08Summary: q08Proj
        ? {
            overallComparisonTrustCeiling:
              q07q08?.normalizedCanonical.dependabilityAndLineageSummary ?? null,
            robustCore: q07q08?.normalizedCanonical.robustCoreSummary ?? null,
          }
        : null,
    },
  };
}

function buildRelationalSummary(
  engine: ChartIntelligenceEngineResult,
  houseFrame: ChartIntelligenceHouseFrame = 'whole_sign'
): Record<string, unknown> {
  const { k01ToK07, compiledChart } = engine;
  const k04 = k01ToK07?.k04Relational;
  const edges = k04?.nig.edges ?? [];
  const vedicPlanets = compiledChart?.layerBMaster.frames.vedicLahiri.data?.planets ?? [];
  const kpPlanets = compiledChart?.layerBMaster.frames.kpPlacidus.data?.planets ?? [];

  const panchadhaMaitriPairs = edges
    .filter(
      (e) =>
        e.chartFrame === 'vedic_lahiri' &&
        e.family === 'compatibility' &&
        e.relationshipType === 'panchadha_maitri_compound'
    )
    .map((e) => ({
      source: e.sourceEntityId.replace(/^(planet|ascendant):/, ''),
      target: e.targetEntityId.replace(/^(planet|ascendant):/, ''),
      compoundRelation: String(e.attributes?.compoundRelation ?? 'Neutral'),
      compoundScore:
        typeof e.attributes?.compoundScore === 'number' ? e.attributes.compoundScore : null,
      naturalRelation: String(e.attributes?.naturalRelation ?? ''),
      tatkalikaIsFriend:
        typeof e.attributes?.tatkalikaIsFriend === 'boolean'
          ? e.attributes.tatkalikaIsFriend
          : null,
      tatkalikaHouseFromSource:
        typeof e.attributes?.tatkalikaHouseFromSource === 'number'
          ? e.attributes.tatkalikaHouseFromSource
          : null,
    }));

  const grahaDrishtiEdges = edges
    .filter(
      (e) =>
        e.chartFrame === 'vedic_lahiri' &&
        e.family === 'aspect' &&
        (e.relationshipType === 'parashari_graha_drishti' ||
          e.relationshipType === 'parashari_house_drishti')
    )
    .map((e) => ({
      relationshipId: e.relationshipId,
      relationshipType: e.relationshipType,
      source: e.sourceEntityId.replace(/^(planet|ascendant):/, ''),
      target: e.targetEntityId.replace(/^(planet|ascendant|house):/, ''),
      targetEntityRef: e.targetEntityId,
      targetKind: e.targetEntityId.startsWith('house:') ? ('house' as const) : ('planet' as const),
      sourceHouse:
        typeof e.attributes?.sourceHouse === 'number' ? e.attributes.sourceHouse : null,
      targetHouse:
        typeof e.attributes?.targetHouse === 'number' ? e.attributes.targetHouse : null,
      drishtiType: String(e.attributes?.drishtiType ?? '7th_full'),
    }));

  const subjectFootprints = k04?.p08InfluenceFootprint?.subjectFootprints;
  const allGrahas = [...Q02_CLASSICAL_PLANETS, ...Q02_LUNAR_NODES];
  const planetHouseFootprintMatrix = allGrahas.map((planet) => {
    const fp = subjectFootprints?.[planet];
    const extracted = extractFrameHouseFootprintForSubject(fp, engine, planet, houseFrame);

    const houses = Array.from({ length: 12 }, (_, idx) => {
      const h = idx + 1;
      const types: Array<'occupied' | 'governed' | 'aspected'> = [];
      if (extracted.occupiedSet.has(h)) types.push('occupied');
      if (extracted.governedSet.has(h)) types.push('governed');
      if (extracted.aspectedSet.has(h)) types.push('aspected');
      return {
        houseNumber: h,
        types,
        intensityCount: types.length,
      };
    });

    return {
      planet,
      entityRef: `planet:${planet}`,
      occupiedHouses: extracted.occupiedHouses,
      governedHouses: extracted.governedHouses,
      aspectedHouses: extracted.aspectedHouses,
      aspectedPlanets: extracted.aspectedPlanets,
      associatedPlanets: extracted.associatedPlanets,
      uniqueConnectedD1Count: fp?.semanticCountBreakdown.d1Lahiri.uniqueConnectedEntityCount ?? 0,
      indirectReachabilityCount: fp?.qualifiedIndirectRelationships.records.length ?? 0,
      houses,
    };
  });

  const d1Profiles = k04?.dispositorAnalysis?.primaryD1Frame?.subjectProfiles ?? {};
  const stellarDependencies = allGrahas.map((planet) => {
    const vedicPos = vedicPlanets.find((p) => String(p.name) === planet);
    const kpPos = kpPlanets.find((p) => String(p.name) === planet);
    const prof = d1Profiles[planet];
    return {
      planet,
      entityRef: `planet:${planet}`,
      sign: vedicPos?.sign ?? null,
      house: resolvePlanetHouseInFrame(planet, engine, houseFrame, asFiniteNum(vedicPos?.house)),
      nakshatra: vedicPos?.nakshatra ?? null,
      pada: vedicPos?.pada ?? null,
      nakshatraLord:
        vedicPos?.nakshatraLord ??
        prof?.properties.redundancy.nakshatraLordEntityId?.replace(/^planet:/, '') ??
        null,
      signDispositor: prof?.directDispositorSubject ?? null,
      kpStarLord: kpPos?.starLord ?? vedicPos?.nakshatraLord ?? null,
      kpSubLord: kpPos?.subLord ?? null,
    };
  });

  return {
    houseFrame,
    panchadhaMaitriPairs,
    grahaDrishtiEdges,
    planetHouseFootprintMatrix,
    stellarDependencies,
  };
}

function projectPlanetsSlice(
  engine: ChartIntelligenceEngineResult,
  houseFrame: ChartIntelligenceHouseFrame,
  laboratoryActive: boolean
): ProjectedSlicePayload {
  const { q02, q04, k01ToK07, k08, compiledChart } = engine;
  const vedicPlanets = compiledChart?.layerBMaster.frames.vedicLahiri.data?.planets ?? [];
  const bhavaPlanets = compiledChart?.layerBMaster.frames.bhavaChalit.data?.planets ?? [];
  const kpPlanets = compiledChart?.layerBMaster.frames.kpPlacidus.data?.planets ?? [];
  const canonicalStrength = compiledChart?.layerBMaster.canonicalStrength;

  const classicalPlanets = Q02_CLASSICAL_PLANETS.map((planet: Q02ClassicalPlanet) => {
    const entityRef = `planet:${planet}`;
    const q02Forensic = q02?.expandedForensic.planetaryHealthProfiles[planet];
    const q02Compact = q02?.normalizedCanonical.classicalPlanetsCompact[planet];
    const q04Vector = q04?.normalizedCanonical.vectorsBySubject[planet as Q04PlanetarySubject];
    const q04Forensic = q04?.expandedForensic.planetaryAuthorityProfiles[planet as Q04PlanetarySubject];
    const vedicPos = vedicPlanets.find((p) => String(p.name) === planet) ?? null;
    const bhavaPos = bhavaPlanets.find((p) => String(p.name) === planet) ?? null;
    const kpPos = kpPlanets.find((p) => String(p.name) === planet) ?? null;
    const k08Resp = k08?.responsibilityProfilesByPlanet[planet] ?? [];

    const activeHouse =
      houseFrame === 'sripati'
        ? (bhavaPos?.house ?? q02Compact?.positionalAndDivisionalCompact.bhavaChalitHouse ?? vedicPos?.house ?? null)
        : houseFrame === 'placidus'
        ? (kpPos?.house ?? q02Compact?.positionalAndDivisionalCompact.kpHouse ?? vedicPos?.house ?? null)
        : (vedicPos?.house ?? q02Compact?.positionalAndDivisionalCompact.d1House ?? null);

    const phiDimensions =
      q02Compact?.dimensionRecordsCompact.map((d) => {
        const sb = q02Compact.shadbalaBphsVsModern;
        const bv = q02Compact.bavAndVimshopaka;
        const posC = q02Compact.positionalAndDivisionalCompact;
        const opC = q02Compact.operatingCompact;
        const modC = q02Compact.modificationsAndChannelsCompact;

        let displayValue: string | null = null;
        let detailSummary = '';

        if (d.dimensionId === 'PH-D01') {
          if (typeof sb.bphsUncappedRatio === 'number') {
            displayValue = `${sb.bphsUncappedRatio.toFixed(2)}× BPHS`;
          } else if (typeof sb.totalRupas === 'number') {
            displayValue = `${sb.totalRupas.toFixed(2)} R`;
          } else if (typeof bv.bavNatalSignBindus === 'number') {
            displayValue = `${bv.bavNatalSignBindus}/8 BAV`;
          }
          detailSummary = [
            sb.totalRupas != null ? `Shadbala ${sb.totalRupas.toFixed(2)}R (${sb.bphsUncappedRatio?.toFixed(2) ?? '—'}× BPHS)` : null,
            bv.bavNatalSignBindus != null ? `BAV ${bv.bavNatalSignBindus}/8` : null,
            bv.vimshopakaRatio != null ? `Vimshopaka ${Math.round(bv.vimshopakaRatio * 100)}%` : null,
          ]
            .filter(Boolean)
            .join(' · ');
        } else if (d.dimensionId === 'PH-D02') {
          displayValue = posC.d1DignityLabel || (posC.d1Sign ? `${posC.d1Sign}` : null);
          const displayedHouse = activeHouse ?? posC.d1House;
          detailSummary = [
            posC.d1Sign ? `D1 ${posC.d1Sign}` : null,
            displayedHouse != null ? `H${displayedHouse}` : null,
            posC.d1DignityLabel,
            posC.isGandanta ? 'Gandanta' : null,
          ]
            .filter(Boolean)
            .join(' · ');
        } else if (d.dimensionId === 'PH-D03') {
          displayValue = opC.isCombust
            ? 'Combust'
            : opC.isRetrograde
            ? 'Retrograde'
            : opC.baladiAvastha || 'Direct';
          detailSummary = [
            opC.combustionStatus.replace(/_/g, ' '),
            opC.isRetrograde ? 'Retrograde' : 'Direct',
            opC.baladiAvastha ? `Avastha: ${opC.baladiAvastha}` : null,
          ]
            .filter(Boolean)
            .join(' · ');
        } else if (d.dimensionId === 'PH-D04') {
          displayValue = `+${modC.supportingCount} / −${modC.constrainingCount}`;
          detailSummary = [
            `Channels: +${modC.supportingCount} / −${modC.constrainingCount}`,
            modC.competingMode.replace(/_/g, ' '),
            modC.transitionsCount > 0 ? `${modC.transitionsCount} PML` : null,
          ]
            .filter(Boolean)
            .join(' · ');
        } else if (d.dimensionId === 'PH-D05') {
          displayValue = posC.isVargottama
            ? 'Vargottama'
            : posC.d9DignityLabel || (posC.d9Sign ? `D9 ${posC.d9Sign}` : null);
          detailSummary = [
            posC.d9Sign ? `D9 ${posC.d9Sign}` : null,
            posC.d9DignityLabel,
            posC.divisionalClassification.replace(/_/g, ' '),
          ]
            .filter(Boolean)
            .join(' · ');
        }

        return {
          dimensionId: d.dimensionId,
          dimensionKey: d.dimensionKey,
          property: d.property,
          measurementState: d.measurementState,
          aggregationMethodId: d.aggregationMethodId,
          scalarValue: d.scalarValue ?? null,
          displayValue,
          detailSummary,
          trustCeiling: d.trustCeiling,
          indicatorCount: d.indicatorSummaries.length,
        };
      }) ?? [];

    const paiVector = q04Vector
      ? Q04_DIMENSION_IDS.map((dimId) => {
          const sym = Q04_DIMENSION_TO_VECTOR_SYMBOL[dimId];
          const slot = q04Vector[sym];
          return {
            dimensionId: dimId,
            symbol: sym,
            measurementState: slot?.measurementState ?? 'missing',
            scalarValue: slot?.scalarValue ?? null,
            trustCeiling: slot?.trustCeiling ?? 'provisional',
          };
        })
      : [];

    const k03Ori = k01ToK07?.k03Authority.functionalOrientationProfiles?.[planet] ?? null;
    const p08Fp = k01ToK07?.k04Relational.p08InfluenceFootprint?.subjectFootprints[planet];
    const p08Extracted = p08Fp
      ? extractFrameHouseFootprintForSubject(p08Fp, engine, planet, houseFrame)
      : null;

    const sbRecon =
      compiledChart?.layerBMaster.shadbalaReconciliation?.data?.perPlanet?.find(
        (r) => String(r.planet) === planet
      ) ?? null;
    const sbSrc = sbRecon?.provider ?? sbRecon?.legacyLocal ?? null;
    const sbCheshta =
      sbSrc && 'cheshtaBala' in sbSrc
        ? sbSrc.cheshtaBala
        : sbSrc && 'chestaBala' in sbSrc
        ? sbSrc.chestaBala
        : null;

    return {
      entityRef,
      planet,
      kind: 'classical_planet' as const,
      canonicalCompositePhi: null,
      canonicalCompositePai: null,
      compositeAuthorized: false,
      trustCeiling: q02Compact?.trustCeiling ?? 'provisional',
      positions: {
        sign: vedicPos?.sign ?? q02Compact?.positionalAndDivisionalCompact.d1Sign ?? null,
        degreeInSign: extractDegreeInSign(asRecord(vedicPos)),
        dms: extractDms(asRecord(vedicPos)),
        nakshatra: vedicPos?.nakshatra ?? null,
        pada: vedicPos?.pada ?? null,
        nakshatraLord: vedicPos?.nakshatraLord ?? null,
        kpSubLord: kpPos?.subLord ?? null,
        d1House: vedicPos?.house ?? q02Compact?.positionalAndDivisionalCompact.d1House ?? null,
        sripatiHouse: bhavaPos?.house ?? q02Compact?.positionalAndDivisionalCompact.bhavaChalitHouse ?? null,
        kpHouse: kpPos?.house ?? q02Compact?.positionalAndDivisionalCompact.kpHouse ?? null,
        activeFrameHouse: activeHouse,
        d1Dignity: q02Compact?.positionalAndDivisionalCompact.d1DignityLabel ?? vedicPos?.dignity ?? null,
        d9Sign: q02Compact?.positionalAndDivisionalCompact.d9Sign ?? null,
        d9Dignity: q02Compact?.positionalAndDivisionalCompact.d9DignityLabel ?? null,
        isVargottama: q02Compact?.positionalAndDivisionalCompact.isVargottama ?? null,
        isGandanta: q02Compact?.positionalAndDivisionalCompact.isGandanta ?? false,
      },
      operating: q02Compact?.operatingCompact ?? null,
      shadbala: q02Compact?.shadbalaBphsVsModern
        ? {
            ...q02Compact.shadbalaBphsVsModern,
            meetsMinimum:
              typeof q02Compact.shadbalaBphsVsModern.bphsUncappedRatio === 'number' &&
              Number.isFinite(q02Compact.shadbalaBphsVsModern.bphsUncappedRatio)
                ? q02Compact.shadbalaBphsVsModern.bphsUncappedRatio >= 1
                : null,
          }
        : null,
      shadbalaSixFold: sbSrc
        ? {
            sthanaBala: sbSrc.sthanaBala ?? null,
            digBala: sbSrc.digBala ?? null,
            kalaBala: sbSrc.kalaBala ?? null,
            cheshtaBala: sbCheshta,
            naisargikaBala: sbSrc.naisargikaBala ?? null,
            drikBala: sbSrc.drikBala ?? null,
            totalVirupas: sbSrc.totalVirupas ?? null,
            source: sbRecon?.provider ? 'provider' : 'local',
          }
        : null,
      ashtakavargaAndVimshopaka: q02Compact?.bavAndVimshopaka ?? null,
      functionalOrientation: k03Ori
        ? {
            role: k03Ori.role ?? null,
            governedHouses: k03Ori.directHouseLordships?.ruledHouses ?? [],
            isYogakaraka: Boolean(k03Ori.yogakaraka),
            isConditionalMaraka: Boolean(k03Ori.conditionalMaraka),
          }
        : null,
      phiDimensions,
      paiVector,
      competingInfluences: q02Compact?.modificationsAndChannelsCompact ?? null,
      fingerprints: q02Compact?.fingerprintsCompact ?? null,
      k06OverlayTags: q02Compact?.k06OverlayTags ?? [],
      k07LinkedCirsCount: q02Compact?.k07ConflictSummary.totalLinkedCirs ?? 0,
      deliverabilityResponsibilitiesCount: k08Resp.length,
      deliverabilityResponsibilities: k08Resp.slice(0, 6).map((r) => ({
        responsibilityId: r.responsibilityId,
        kind: r.responsibilityKind,
        targetFunctionRef: r.targetFunctionRef,
        orientation: r.orientation,
        deliverabilityStatus: r.deliverabilityStatus,
      })),
      houseFootprint:
        p08Fp && p08Extracted
          ? {
              occupiedHouses: p08Extracted.occupiedHouses,
              governedHouses: p08Extracted.governedHouses,
              aspectedHouses: p08Extracted.aspectedHouses,
              aspectedPlanets: p08Extracted.aspectedPlanets,
              associatedPlanets: p08Extracted.associatedPlanets,
              configurationCount: p08Fp.counts.configurationParticipation,
              uniqueConnectedD1Count: p08Fp.semanticCountBreakdown.d1Lahiri.uniqueConnectedEntityCount,
              indirectReachabilityCount: p08Fp.counts.qualifiedIndirectRelationships,
            }
          : null,
      structuralCentrality: q04Forensic?.structuralCentrality
        ? {
            dispositorOutDegree: q04Forensic.structuralCentrality.degreeMeasurements.outDegree,
            dispositorInDegree: q04Forensic.structuralCentrality.degreeMeasurements.inDegree,
            reachabilityShare: q04Forensic.structuralCentrality.degreeMeasurements.normalizedDegree,
            relationshipFamilyDiversityCount:
              q04Forensic.structuralCentrality.relationshipFamilyDiversityCount,
            trustCeiling: q04Forensic.structuralCentrality.trustCeiling,
          }
        : null,
      experimentalSandboxNotes: laboratoryActive
        ? q02Forensic?.contributionTraces ?? null
        : null,
    };
  });

  const lunarNodes = Q02_LUNAR_NODES.map((node: Q02LunarNode) => {
    const entityRef = `planet:${node}`;
    const nciForensic = q02?.expandedForensic.nodalConditionProfiles[node];
    const nciCompact = q02?.normalizedCanonical.nodalProfilesCompact[node];
    const q04Vector = q04?.normalizedCanonical.vectorsBySubject[node as Q04PlanetarySubject];
    const vedicPos = vedicPlanets.find((p) => String(p.name) === node) ?? null;
    const bhavaPos = bhavaPlanets.find((p) => String(p.name) === node) ?? null;
    const kpPos = kpPlanets.find((p) => String(p.name) === node) ?? null;

    const activeHouse =
      houseFrame === 'sripati'
        ? (bhavaPos?.house ?? vedicPos?.house ?? null)
        : houseFrame === 'placidus'
        ? (kpPos?.house ?? vedicPos?.house ?? null)
        : (vedicPos?.house ?? null);

    return {
      entityRef,
      planet: node,
      kind: 'lunar_node' as const,
      canonicalCompositeNci: null,
      canonicalCompositePai: null,
      compositeAuthorized: false,
      shadbalaAndBavFabricated: false,
      nodeCalculationConvention: nciCompact?.nodeCalculationConvention ?? 'mean',
      reliabilityCeiling: nciCompact?.reliabilityCeiling ?? 'provisional',
      positions: {
        sign: vedicPos?.sign ?? null,
        degreeInSign: extractDegreeInSign(asRecord(vedicPos)),
        dms: extractDms(asRecord(vedicPos)),
        nakshatra: vedicPos?.nakshatra ?? null,
        pada: vedicPos?.pada ?? null,
        d1House: vedicPos?.house ?? null,
        sripatiHouse: bhavaPos?.house ?? null,
        kpHouse: kpPos?.house ?? null,
        activeFrameHouse: activeHouse,
      },
      dimensions: nciCompact?.dimensionsCompact ?? [],
      dispositorSummary: {
        signDispositor: nciForensic?.signDispositor ?? null,
        stellarDispositor: nciForensic?.stellarDispositor ?? null,
      },
      meanVsTrueSensitivity: nciCompact?.qs02MeanVsTrueSensitivity ?? null,
      paiVector: q04Vector
        ? Q04_DIMENSION_IDS.map((dimId) => {
            const sym = Q04_DIMENSION_TO_VECTOR_SYMBOL[dimId];
            const slot = q04Vector[sym];
            return {
              dimensionId: dimId,
              symbol: sym,
              measurementState: slot?.measurementState ?? 'not_applicable',
              scalarValue: slot?.scalarValue ?? null,
              trustCeiling: slot?.trustCeiling ?? 'provisional',
            };
          })
        : [],
      k06OverlayTags: nciCompact?.k06OverlayTags ?? [],
      k07LinkedCirsCount: nciCompact?.k07LinkedCirsCount ?? 0,
    };
  });

  const strengthPolicy = canonicalStrength?.selectionPolicy ?? null;
  const strengthCaveats = strengthPolicy?.datasetSummaries
    ? Array.from(
        new Set(
          Object.values(strengthPolicy.datasetSummaries).flatMap((d) => d.caveats ?? [])
        )
      )
    : [];

  const labOverlayData = laboratoryActive
    ? (() => {
        const overlays = buildLabOverlaysForSlices(engine);
        return {
          laboratoryActive: true as const,
          empiricalStatus: overlays.empiricalStatus,
          compositeAuthorized: overlays.compositeAuthorized,
          planets: overlays.planets,
        };
      })()
    : undefined;

  return {
    epistemic: wrapWithEpistemicEnvelope(
      {
        isMultidimensionalVector: true,
        hasMethodologicalCaveat: engine.bridge.bridgeReport.bridgeStatus !== 'full_canonical',
      },
      {
        conventionTags: [
          `houseFrame:${houseFrame}`,
          `node:${engine.bridge.bridgeReport.nodeConvention}`,
          `canonicalStrength:${engine.bridge.bridgeReport.canonicalStrengthStatus}`,
        ],
        caveats: [
          'PHI 5D (Classical 7) and NCI 7D (Lunar Nodes) are preserved as multidimensional vectors; canonical scalars remain null.',
          ...strengthCaveats,
        ],
      }
    ),
    data: {
      houseFrame,
      classicalPlanets,
      lunarNodes,
      jointNodalAxisSummary: q02?.expandedForensic.jointNodalAxisSummary ?? null,
      authorityDistribution: q04?.normalizedCanonical.authorityDistribution ?? null,
      compatibleRankingsSummary: {
        phiRankingsCount: q02?.expandedForensic.comparativeIntelligence
          ? Object.keys(q02.expandedForensic.comparativeIntelligence).length
          : 0,
        paiRankingsCount: q04?.expandedForensic.compatibleRankings?.length ?? 0,
      },
      canonicalStrengthSummary: canonicalStrength?.focused_consumption ?? null,
      relationalSummary: buildRelationalSummary(engine, houseFrame),
      ...(labOverlayData ? { labOverlay: labOverlayData } : {}),
    },
  };
}

function projectAscendantSlice(
  engine: ChartIntelligenceEngineResult,
  houseFrame: ChartIntelligenceHouseFrame,
  laboratoryActive: boolean
): ProjectedSlicePayload {
  const { q03, compiledChart } = engine;
  const vedic = compiledChart?.layerBMaster.frames.vedicLahiri.data;
  const asc = vedic?.ascendant ?? null;
  const fsp = q03?.expandedForensic.foundationalStructuralProfile;
  const norm = q03?.normalizedCanonical;

  const ahiVector = norm
    ? Q03_DIMENSION_IDS.map((dimId) => {
        const sym = Q03_DIMENSION_TO_VECTOR_SYMBOL[dimId];
        const slot = norm.dimensionVector[sym];
        const lagnesh = q03?.focusedConsumption.lagneshPlanet ?? null;
        let displayValue: string | null = null;
        if (slot?.scalarValue == null && slot?.measurementState !== 'missing' && slot?.measurementState !== 'not_applicable') {
          if (dimId === 'AH-D01') {
            displayValue = String(asc?.sign ?? q03?.focusedConsumption.ascendantSign ?? 'Evaluated');
          } else if (dimId === 'AH-D02') {
            displayValue = lagnesh ? `Lagnesh ${lagnesh}` : 'Evaluated';
          } else if (dimId === 'AH-D08') {
            displayValue = norm?.dependability ? 'Audited' : 'Evaluated';
          } else {
            displayValue = 'A08 Vector';
          }
        }
        return {
          dimensionId: dimId,
          symbol: sym,
          measurementState: slot?.measurementState ?? 'missing',
          scalarValue: slot?.scalarValue ?? null,
          displayValue,
          trustCeiling: slot?.trustCeiling ?? 'provisional',
        };
      })
    : [];

  return {
    epistemic: wrapWithEpistemicEnvelope(
      {
        isMultidimensionalVector: true,
        hasMethodologicalCaveat: true,
      },
      {
        conventionTags: [
          'ascendant_not_planet',
          `houseFrame:${houseFrame}`,
          `ayanamsa:${engine.bridge.bridgeReport.ayanamsa}`,
        ],
        caveats: [
          'Ascendant (Lagna) is a foundational structural point—not a classical planet (zero Shadbala/combustion/retrogression).',
          'Ascendant Health Index (AHI) measures chart-structural coherence only and makes zero medical, psychological, or longevity claims.',
        ],
      }
    ),
    data: {
      houseFrame,
      entityRef: 'ascendant:Ascendant',
      canonicalCompositeAhi: null,
      compositeAuthorized: false,
      ascendant: asc
        ? {
            sign: asc.sign ?? q03?.focusedConsumption.ascendantSign ?? null,
            longitudeDeg: asc.longitude ?? q03?.focusedConsumption.ascendantLongitudeDeg ?? null,
            degreeInSign: extractDegreeInSign(asRecord(asc)),
            dms: extractDms(asRecord(asc)),
            nakshatra: asc.nakshatra ?? null,
            nakshatraLord: asc.nakshatraLord ?? null,
            pada: asc.pada ?? null,
            subLord: asc.subLord ?? null,
          }
        : null,
      lagneshPlanet: q03?.focusedConsumption.lagneshPlanet ?? null,
      ahiVector,
      positionalCondition: fsp?.ascendantPositionalCondition ?? null,
      lagneshCondition: fsp?.lagneshIdentityAndHealthRefs ?? null,
      firstHouseStructuralCondition: fsp?.firstHouseStructuralCondition ?? null,
      ascendantLagneshAlignment: fsp?.ascendantLagneshAlignment ?? null,
      kendraNetwork: fsp?.kendraNetwork ?? null,
      trikonaNetwork: fsp?.trikonaNetwork ?? null,
      referenceFrameworks: fsp?.referenceFrameworkComparison ?? null,
      moonReferenceFoundation: fsp?.moonReferenceFoundation ?? null,
      sunReferenceFoundation: fsp?.sunReferenceFoundation ?? null,
      foundationalFingerprints: fsp?.foundationalFingerprints ?? null,
      activeFingerprintIds: q03?.focusedConsumption.activeFingerprintIds ?? [],
      dependabilitySummary: q03?.focusedConsumption.dependabilitySummary ?? null,
      experimentalEvaluations: laboratoryActive
        ? fsp?.compositeAhiAndReleaseEligibility.experimentalEvaluations ?? []
        : [],
      ...(laboratoryActive
        ? {
            labOverlay: {
              laboratoryActive: true as const,
              empiricalStatus: 'not_validated' as const,
              compositeAuthorized: false as const,
              ...buildLabOverlaysForSlices(engine).ascendant,
            },
          }
        : {}),
    },
  };
}

function projectHousesSlice(
  engine: ChartIntelligenceEngineResult,
  houseFrame: ChartIntelligenceHouseFrame,
  laboratoryActive: boolean
): ProjectedSlicePayload {
  const { compiledChart, k08, q07q08, q02, k01ToK07 } = engine;
  const vedic = compiledChart?.layerBMaster.frames.vedicLahiri.data;
  const bhava = compiledChart?.layerBMaster.frames.bhavaChalit.data;
  const kp = compiledChart?.layerBMaster.frames.kpPlacidus.data;
  const bhavabalaHouseStrengths =
    compiledChart?.layerBMaster.canonicalStrength?.focused_consumption?.houseStrengths ?? null;
  const k06HouseRecords =
    k01ToK07?.k06Structural?.natalStructuralSignature?.houseArchitecture?.houseRecords ?? null;

  const vedicPlanets = vedic?.planets ?? [];
  const bhavaPlanets = bhava?.planets ?? [];
  const kpPlanets = kp?.planets ?? [];
  const sav = vedic?.ashtakavarga?.sarvashtakavarga ?? [];
  const ascSignIdx = Number((vedic?.ascendant as Record<string, unknown> | null)?.signIndex ?? 0);

  const houses = Array.from({ length: 12 }, (_, idx) => {
    const houseNumber = idx + 1;
    const entityRef = `house:${houseNumber}`;
    const k08House = k08?.houseDeliverabilityProfiles[houseNumber];
    const q07HouseSummary = q07q08?.normalizedCanonical.houseSummaryByNumber[houseNumber];
    const k06HouseRecord = k06HouseRecords?.[houseNumber];
    const vedicHouse = (vedic?.houses ?? []).find((h) => Number(h.house ?? h.houseNumber) === houseNumber);
    const kpCusp = (kp?.cusps ?? []).find((c) => Number(c.house ?? c.houseNumber) === houseNumber);
    const bhavaHouse = (bhava?.houses ?? []).find((h) => Number(h.house ?? h.houseNumber) === houseNumber);
    const bbEntry =
      bhavabalaHouseStrengths?.[houseNumber as keyof typeof bhavabalaHouseStrengths] ?? null;

    const wholeSignIdx = (ascSignIdx + idx) % 12;
    const savBindus =
      typeof q07HouseSummary?.savBindus === 'number'
        ? q07HouseSummary.savBindus
        : typeof sav[wholeSignIdx] === 'number'
        ? sav[wholeSignIdx]
        : null;

    const framePlanets =
      houseFrame === 'sripati'
        ? bhavaPlanets.filter((p) => Number(p.house) === houseNumber)
        : houseFrame === 'placidus'
        ? kpPlanets.filter((p) => Number(p.house) === houseNumber)
        : vedicPlanets.filter((p) => Number(p.house) === houseNumber);

    const wholeSignOccupants = vedicPlanets
      .filter((p) => Number(p.house) === houseNumber && String(p.name) !== 'Ascendant')
      .map((p) => String(p.name));

    const activeOccupants = framePlanets
      .filter((p) => String(p.name) !== 'Ascendant')
      .map((p) => String(p.name));

    const bhaveshaSubject = k08House?.bhaveshaSubject ?? q07HouseSummary?.lordPlanet ?? null;
    const lordQ02Compact = bhaveshaSubject
      ? q02?.normalizedCanonical.classicalPlanetsCompact[bhaveshaSubject as Q02ClassicalPlanet] ?? null
      : null;

    return {
      houseNumber,
      entityRef,
      wholeSignName: k08House?.wholeSignName ?? (vedicHouse?.sign ? String(vedicHouse.sign) : null),
      bhaveshaSubject,
      bhaveshaPlacedInHouse: bhaveshaSubject
        ? resolvePlanetHouseInFrame(
            bhaveshaSubject,
            engine,
            houseFrame,
            k08House?.framesPreserved.wholeSignLordPlacedInHouse ?? null
          )
        : null,
      bhaveshaWholeSignHouse: k08House?.framesPreserved.wholeSignLordPlacedInHouse ?? null,
      bhaveshaCapacityRatio: lordQ02Compact?.shadbalaBphsVsModern.bphsUncappedRatio ?? null,
      bhaveshaTotalRupas: lordQ02Compact?.shadbalaBphsVsModern.totalRupas ?? null,
      activeFrame: houseFrame,
      activeFrameSign:
        houseFrame === 'placidus'
          ? (kpCusp?.sign ? String(kpCusp.sign) : k08House?.wholeSignName ?? null)
          : houseFrame === 'sripati'
          ? (bhavaHouse?.sign ? String(bhavaHouse.sign) : k08House?.wholeSignName ?? null)
          : k08House?.wholeSignName ?? null,
      cuspDetails: {
        kpLongitudeDeg: kpCusp?.longitude ?? null,
        kpSign: kpCusp?.sign ?? null,
        kpStarLord: kpCusp?.starLord ?? null,
        kpSubLord: kpCusp?.subLord ?? k08House?.framesPreserved.kpCuspalSubLord ?? null,
        sripatiMidpointDeg: bhavaHouse?.midpointLongitude ?? bhavaHouse?.cuspLongitude ?? null,
      },
      bhavabalaVirupas:
        k08House?.dimensions.bhavabalaVirupas ??
        q07HouseSummary?.bhavabalaTotalVirupas ??
        bbEntry?.bhavabalaTotalVirupas ??
        null,
      bhavabalaRupas: bbEntry?.bhavabalaTotalRupas ?? null,
      savBindus,
      wholeSignOccupants,
      activeOccupants,
      aspectingPlanets: k06HouseRecord?.aspectingPlanets ?? [],
      shiftedFromWholeSign:
        houseFrame === 'sripati'
          ? k08House?.framesPreserved.sripatiShiftedOccupants ?? []
          : houseFrame === 'placidus'
          ? k08House?.framesPreserved.kpShiftedOccupants ?? []
          : [],
      deliverabilityStatus: k08House?.deliverabilityStatus ?? 'indeterminate',
      orientation: k08House?.orientation ?? 'neutral_or_structural',
      dimensions: k08House?.dimensions ?? null,
      supportingChannels: k08House?.supportingChannels ?? [],
      constrainingChannels: k08House?.constrainingChannels ?? [],
      residualConstraints: k08House?.residualConstraints ?? [],
      connectedHouseNumbers: k08House?.connectedHouseNumbers ?? [],
    };
  });

  return {
    epistemic: wrapWithEpistemicEnvelope(
      {
        isMultidimensionalVector: true,
        hasMethodologicalCaveat: houseFrame !== 'whole_sign',
      },
      {
        conventionTags: [
          `houseFrame:${houseFrame}`,
          `bhavabala:${engine.bridge.bridgeReport.canonicalStrengthStatus}`,
        ],
        caveats: [
          'Whole-Sign, Sripati Bhava Chalit, and KP Placidus house placements are preserved separately and never averaged.',
          'Canonical House Strength/Vulnerability scalar indices remain null (A08 multi-axis profile).',
        ],
      }
    ),
    data: {
      houseFrame,
      canonicalCompositeHouse: null,
      compositeAuthorized: false,
      sripatiAvailable: engine.bridge.bridgeReport.houseFrameSupport.sripati,
      placidusKpAvailable: engine.bridge.bridgeReport.houseFrameSupport.placidusKp,
      houses,
      ...(laboratoryActive
        ? {
            labOverlay: {
              laboratoryActive: true as const,
              empiricalStatus: 'not_validated' as const,
              compositeAuthorized: false as const,
              houses: buildLabOverlaysForSlices(engine).houses,
            },
          }
        : {}),
    },
  };
}

function projectVargasSlice(engine: ChartIntelligenceEngineResult): ProjectedSlicePayload {
  const { compiledChart, q02 } = engine;
  const vedicPlanets = compiledChart?.layerBMaster.frames.vedicLahiri.data?.planets ?? [];
  const vargas = compiledChart?.layerBMaster.frames.vedicLahiri.data?.vargas ?? null;
  const chartsByDivision = vargas?.chartsByDivision ?? {};
  const vimshopaka = compiledChart?.layerBMaster.localModules?.vimshopakaBala?.data ?? null;

  const pushkaraByPlanet: Record<
    string,
    {
      d1Sign: string | null;
      degreeInSign: number | null;
      d9Sign: string | null;
      navamshaPada: number | null;
      isPushkaraNavamsha: boolean;
      pushkaraPada: number | null;
    }
  > = {};

  for (const graha of [...Q02_CLASSICAL_PLANETS, ...Q02_LUNAR_NODES]) {
    const vedicPos = vedicPlanets.find((p) => String(p.name) === graha) ?? null;
    const compact =
      graha !== 'Rahu' && graha !== 'Ketu'
        ? q02?.normalizedCanonical.classicalPlanetsCompact[graha]
        : null;
    const d1Sign = (vedicPos?.sign ? String(vedicPos.sign) : null) ?? compact?.positionalAndDivisionalCompact.d1Sign ?? null;
    const degInSign = extractDegreeInSign(asRecord(vedicPos));
    const pk = computePushkaraNavamshaForSignDeg(d1Sign, degInSign);
    pushkaraByPlanet[graha] = {
      d1Sign,
      degreeInSign: degInSign,
      d9Sign: compact?.positionalAndDivisionalCompact.d9Sign ?? null,
      navamshaPada: pk.navamshaPada,
      isPushkaraNavamsha: pk.isPushkaraNavamsha,
      pushkaraPada: pk.pushkaraPada,
    };
  }

  const divisions = Object.entries(chartsByDivision).map(([divKey, chart]) => {
    const chartRec = asRecord(chart) ?? {};
    const rawList = Array.isArray(chartRec.placements)
      ? chartRec.placements
      : Array.isArray(chartRec.planets)
      ? chartRec.planets
      : [];
    const upperDiv = divKey.toUpperCase();
    const placements = (rawList as Array<Record<string, unknown>>)
      .filter((pl) => String(pl?.name ?? pl?.planet ?? '').trim().toLowerCase() !== 'ascendant')
      .map((pl) => {
        const name = String(pl?.name ?? pl?.planet ?? '').trim();
        const pk = pushkaraByPlanet[name];
        if (upperDiv === 'D9' && pk && !pk.d9Sign && pl?.sign) {
          pk.d9Sign = String(pl.sign);
        }
        if ((upperDiv === 'D1' || upperDiv === 'D9') && pk) {
          return {
            ...pl,
            navamshaPada: pk.navamshaPada,
            isPushkaraNavamsha: pk.isPushkaraNavamsha,
            pushkaraPada: pk.pushkaraPada,
          };
        }
        return pl;
      });
    const ascRec = asRecord(chartRec.ascendant);
    return {
      division: divKey,
      ascendantSign: chartRec.ascendantSign ?? ascRec?.sign ?? null,
      ascendantSignIndex:
        chartRec.ascendantSignIndex ?? ascRec?.sign_index ?? ascRec?.signIndex ?? null,
      placements,
    };
  });

  const d1VsD9Comparisons = Q02_CLASSICAL_PLANETS.map((planet) => {
    const compact = q02?.normalizedCanonical.classicalPlanetsCompact[planet];
    const pk = pushkaraByPlanet[planet];
    return {
      entityRef: `planet:${planet}`,
      planet,
      d1Sign: compact?.positionalAndDivisionalCompact.d1Sign ?? pk?.d1Sign ?? null,
      d1Dignity: compact?.positionalAndDivisionalCompact.d1DignityLabel ?? null,
      d9Sign: compact?.positionalAndDivisionalCompact.d9Sign ?? pk?.d9Sign ?? null,
      d9Dignity: compact?.positionalAndDivisionalCompact.d9DignityLabel ?? null,
      isVargottama: compact?.positionalAndDivisionalCompact.isVargottama ?? null,
      navamshaPada: pk?.navamshaPada ?? null,
      isPushkaraNavamsha: pk?.isPushkaraNavamsha ?? false,
      pushkaraPada: pk?.pushkaraPada ?? null,
      divisionalClassification:
        compact?.positionalAndDivisionalCompact.divisionalClassification ?? 'unavailable',
      vimshopakaRatio: compact?.bavAndVimshopaka.vimshopakaRatio ?? null,
      highestVimshopakaScheme: compact?.bavAndVimshopaka.highestVimshopakaScheme ?? null,
    };
  });

  return {
    epistemic: wrapWithEpistemicEnvelope(
      {
        isClassicalCalculation: true,
        hasMethodologicalCaveat: true,
      },
      {
        conventionTags: ['varga_isolation', 'zero_varga_averaging'],
        caveats: [
          'Divisional charts (D1, D9, D10, D7, D2, etc.) retain isolated domain purposes; D9 support never automatically cancels D1 constraints.',
        ],
      }
    ),
    data: {
      supportedCount: vargas?.supportedCount ?? divisions.length,
      divisionsReturned: vargas?.divisionsReturned ?? Object.keys(chartsByDivision),
      divisions,
      d1VsD9Comparisons,
      pushkaraByPlanet,
      vimshopakaSummary: vimshopaka,
    },
  };
}

function projectDispositorsSlice(engine: ChartIntelligenceEngineResult): ProjectedSlicePayload {
  const { k01ToK07 } = engine;
  const disp = k01ToK07?.k04Relational.dispositorAnalysis;
  const d1 = disp?.primaryD1Frame ?? disp?.frames?.vedic_lahiri;
  const d9 = disp?.frames?.['vedic_lahiri:D9'];

  const subjectDependencies = Object.values(d1?.subjectProfiles ?? {}).map((sp) => ({
    entityRef: `planet:${sp.subject}`,
    subject: sp.subject,
    directDispositorSubject: sp.directDispositorSubject,
    nakshatraLordSubject: sp.properties.redundancy.nakshatraLordEntityId
      ? sp.properties.redundancy.nakshatraLordEntityId.replace(/^planet:/, '')
      : null,
    sharedDirectDispositorPeers: sp.properties.redundancy.sharedDirectDispositorPeers.map((id) =>
      id.replace(/^planet:/, '')
    ),
    chainPathSubjects: sp.properties.depth.chainPathEntityIds.map((id) =>
      id.replace(/^(planet|ascendant):/, '')
    ),
    sccId: sp.sccId,
    sccMembers: sp.sccMembers,
    hopsToTerminalBasin: sp.properties.depth.hopsToTerminalBasin,
    isSelfDisposited: sp.properties.depth.isSelfDisposited,
    isInCycle: sp.properties.depth.isInCycle,
    isTerminalSinkMember: sp.properties.depth.isTerminalSinkMember,
    directDependentsCount: sp.properties.breadth.directDependentsCount,
    totalUpstreamDependentCount: sp.properties.breadth.totalUpstreamDependentCount,
    inParivartana: sp.properties.redundancy.inParivartana,
    parivartanaPartners: sp.properties.redundancy.parivartanaPartnerEntityIds,
    qualitativeSummary: sp.properties.quality.qualitativeSummary,
    terminalBasinKind: sp.properties.concentration.terminalBasinKind,
  }));

  return {
    epistemic: wrapWithEpistemicEnvelope(
      {
        measurementState: 'measured',
        trustCeiling: 'usable',
      },
      {
        conventionTags: ['tarjan_scc', 'non_recursive_phi_guard'],
        caveats: [
          'Dependency Concentration Index (DCI) and Tarjan SCC basins describe structural topology neutrally; cyclic dependency does not imply weakness or amplify scores.',
        ],
      }
    ),
    data: {
      d1Dispositor: d1
        ? {
            dci: d1.dci,
            hasSingleFinalDispositor: d1.hasSingleFinalDispositor,
            singleFinalDispositorEntityId: d1.singleFinalDispositorEntityId,
            multipleTerminalBasinsDetected: d1.multipleTerminalBasinsDetected,
            selfDispositedEntities: d1.selfDispositedEntities,
            mutualDispositorPairs: d1.mutualDispositorPairs,
            closedMultiPlanetCycles: d1.closedMultiPlanetCycles,
            terminalBasins: d1.terminalBasins,
            subjectDependencies,
          }
        : null,
      d9DispositorSummary: d9
        ? {
            dci: d9.dci,
            hasSingleFinalDispositor: d9.hasSingleFinalDispositor,
            singleFinalDispositorEntityId: d9.singleFinalDispositorEntityId,
            mutualDispositorPairs: d9.mutualDispositorPairs,
            closedMultiPlanetCycles: d9.closedMultiPlanetCycles,
          }
        : null,
      cyclicSafeguardsApplied:
        k01ToK07?.k05Interaction.dependencyTransmissionRecords.cyclicDispositorSafeguards ?? [],
      relationalSummary: buildRelationalSummary(engine),
    },
  };
}

function projectStructuralSlice(
  engine: ChartIntelligenceEngineResult,
  houseFrame: ChartIntelligenceHouseFrame = 'whole_sign'
): ProjectedSlicePayload {
  const { k01ToK07 } = engine;
  const k06 = k01ToK07?.k06Structural;
  const nss = k06?.natalStructuralSignature;
  const framePlanets = getFramePlanetsForHouseFrame(engine, houseFrame);

  return {
    epistemic: wrapWithEpistemicEnvelope(
      {
        isMultidimensionalVector: true,
        hasMethodologicalCaveat: houseFrame !== 'whole_sign',
      },
      {
        conventionTags: ['k06_nss', '16_structural_dimensions', `houseFrame:${houseFrame}`],
        caveats: [
          'Structural dominance, concentration (Herfindahl C = sum p_i^2), and bottlenecks describe chart topology without predictive bias.',
        ],
      }
    ),
    data: {
      houseFrame,
      collectivePlanetaryCores: nss?.dependencyArchitecture.collectivePlanetaryCores ?? [],
      authorityConcentration: nss?.authorityDistribution ?? null,
      criticalityProfile: nss?.criticalityProfile ?? [],
      bottlenecks: nss?.vulnerabilityProfile.bottlenecks ?? [],
      emergentPatterns: nss?.robustnessProfile.emergentPatterns ?? [],
      alternativePathways: nss?.resilienceProfile.redundancyPathways ?? [],
      resilienceRecords: nss?.resilienceProfile.domainResilience ?? [],
      houseInterconnectionSummary: nss?.houseArchitecture
        ? {
            houseCount: Object.keys(nss.houseArchitecture.houseRecords ?? {}).length,
            nonZeroHimEdgesCount:
              k01ToK07?.manifest.summaryCounts.k06HimNonZeroEdgesCount ?? 0,
            himEdges: nss.houseArchitecture.houseInterconnectionMatrix?.cells ?? [],
            topConnectedHouses:
              nss.houseArchitecture.houseInterconnectionMatrix?.topConnectedHouses ?? [],
            houseRecords: Object.values(nss.houseArchitecture.houseRecords ?? {}).map((hr) => ({
              houseNumber: hr.houseNumber,
              signName: hr.signName,
              bhaveshaSubject: hr.bhaveshaSubject,
              occupants:
                houseFrame === 'whole_sign'
                  ? hr.occupants
                  : framePlanets
                      .filter(
                        (p) =>
                          Number(p.house) === hr.houseNumber &&
                          String(p.name) !== 'Ascendant'
                      )
                      .map((p) => String(p.name)),
              aspectingPlanets: hr.aspectingPlanets,
              supportingPathwaysCount: hr.supportingPathways.length,
              constrainingPathwaysCount: hr.constrainingPathways.length,
            })),
          }
        : null,
      structuralFindingsCount: k06?.findings?.length ?? 0,
      structuralFindings: [],
      chartStructureProfile: buildChartStructureProfile(engine, houseFrame),
    },
  };
}

function projectYogasDoshasSlice(
  engine: ChartIntelligenceEngineResult,
  laboratoryActive: boolean
): ProjectedSlicePayload {
  const { q05q06 } = engine;
  const expanded = q05q06?.expandedForensic;
  const norm = q05q06?.normalizedCanonical;

  const allConfigs = safeArray<Q05Q06ConfigurationFoundationProfile>(expanded?.configurations);
  const dualRecords = expanded?.dependabilityAndDualViews.recordsByConfigurationId ?? {};
  const yogas = allConfigs
    .filter((c) => c.polarClass === 'yoga')
    .map((cfg) => {
      const vecEntry = norm?.yogaVectorsByConfigId[cfg.configurationId];
      const profile = expanded?.yogaProfiles[cfg.configurationId];
      const dualRec = dualRecords[cfg.configurationId];
      const cfgTrust = cfg.dependability.overallDependabilityCeiling;
      return {
        entityRef: `config:${cfg.configurationId}`,
        configurationId: cfg.configurationId,
        name: cfg.name,
        category: cfg.configurationFamily,
        chartFrame: cfg.chartFrame,
        qualificationState: cfg.qualificationState,
        strictViewQualificationState:
          dualRec?.strictViewQualificationState ?? cfg.qualificationState,
        purityClass: cfg.purityClass,
        conditionCoverageRatio: cfg.conditionCoverageRatio,
        dependabilityCeiling: cfgTrust,
        affectedByProvisionalEvidence: cfg.dependability.provisionalEvidenceIds.length > 0,
        canonicalCompositeYsi: null,
        compositeAuthorized: false,
        participants: cfg.participants,
        activeFingerprints: vecEntry?.activeFingerprints ?? [],
        vector: Q05_DIMENSION_IDS.map((dimId, idx) => {
          const dimKey = Q05_DIMENSION_KEYS[idx];
          const slot = vecEntry?.vector?.[dimKey] ?? vecEntry?.vector?.[dimId];
          return {
            dimensionId: dimId,
            measurementState: slot?.measurementState ?? 'missing',
            scalarValue: slot?.scalarValue ?? null,
            trustCeiling: slot?.trustCeiling ?? cfgTrust,
          };
        }),
        limitations: cfg.limitations,
        structuralSignificance: cfg.structuralSignificance,
        reinforcementSummary: profile?.reinforcementSummary ?? null,
        residualSummary: profile?.residualSummary ?? null,
      };
    });

  const doshas = allConfigs
    .filter((c) => c.polarClass === 'dosha')
    .map((cfg) => {
      const vecEntry = norm?.doshaVectorsByConfigId[cfg.configurationId];
      const profile = expanded?.doshaProfiles[cfg.configurationId];
      const dualRec = dualRecords[cfg.configurationId];
      const cfgTrust = cfg.dependability.overallDependabilityCeiling;
      return {
        entityRef: `config:${cfg.configurationId}`,
        configurationId: cfg.configurationId,
        name: cfg.name,
        category: cfg.configurationFamily,
        chartFrame: cfg.chartFrame,
        qualificationState: cfg.qualificationState,
        strictViewQualificationState:
          dualRec?.strictViewQualificationState ?? cfg.qualificationState,
        purityClass: cfg.purityClass,
        dependabilityCeiling: cfgTrust,
        affectedByProvisionalEvidence: cfg.dependability.provisionalEvidenceIds.length > 0,
        canonicalCompositeDsi: null,
        compositeAuthorized: false,
        participants: cfg.participants,
        activeFingerprints: vecEntry?.activeFingerprints ?? [],
        originalConditionSummary: vecEntry?.originalConditionSummary ?? null,
        residualStatus: vecEntry?.residualStatus ?? 'unresolved',
        qualifiedCancellationApplied: vecEntry?.qualifiedCancellationApplied ?? false,
        hasIndependentCompensation: vecEntry?.hasIndependentCompensation ?? false,
        vector: Q06_DIMENSION_IDS.map((dimId, idx) => {
          const dimKey = Q06_DIMENSION_KEYS[idx];
          const slot = vecEntry?.vector?.[dimKey] ?? vecEntry?.vector?.[dimId];
          return {
            dimensionId: dimId,
            measurementState: slot?.measurementState ?? 'missing',
            scalarValue: slot?.scalarValue ?? null,
            trustCeiling: slot?.trustCeiling ?? cfgTrust,
          };
        }),
        originalCondition: profile?.originalCondition ?? null,
        residualCondition: profile?.residualCondition ?? null,
        mitigationCancellation: profile?.mitigationCancellationTransformation ?? null,
        independentCompensation: profile?.independentCompensation ?? null,
        limitations: cfg.limitations,
      };
    });

  return {
    epistemic: wrapWithEpistemicEnvelope(
      {
        isMultidimensionalVector: true,
        hasMethodologicalCaveat: true,
      },
      {
        conventionTags: ['i01_three_valued_logic', 'non_subtraction_yoga_dosha'],
        caveats: [
          'Yogas and Doshas are evaluated independently using 3-valued logic (true / false / indeterminate). Coexistence never performs Yoga minus Dosha subtraction.',
          'Dosha mitigation or cancellation preserves the original baseline condition transparently alongside residual severity.',
        ],
      }
    ),
    data: {
      canonicalCompositeYsi: null,
      canonicalCompositeDsi: null,
      compositeAuthorized: false,
      coverageSummary: norm?.coverageSummary ?? null,
      yogas,
      doshas,
      clusters: expanded?.clusters ?? [],
      coexistenceInteractions: norm?.coexistenceInteractions ?? [],
      dualViews: norm?.dualViews ?? null,
      overlapExplorer: expanded?.backendProjections?.yd02_configuration_overlap_explorer?.payload ?? null,
      ...(laboratoryActive
        ? {
            labOverlay: {
              laboratoryActive: true as const,
              empiricalStatus: 'not_validated' as const,
              compositeAuthorized: false as const,
              configs: buildLabOverlaysForSlices(engine).yogasDoshas,
            },
          }
        : {}),
    },
  };
}

function projectModificationsSlice(engine: ChartIntelligenceEngineResult): ProjectedSlicePayload {
  const { k01ToK07 } = engine;
  const k05 = k01ToK07?.k05Interaction;

  const slimPmlEntries = (k05?.pml.entries ?? []).map((entry) => ({
    modificationId: entry.modificationId,
    ruleId: entry.ruleRef?.ruleId ?? null,
    mechanism: entry.mechanism,
    mechanismType: entry.mechanism,
    targetEntity: entry.targetEntity ? { id: entry.targetEntity.id } : undefined,
    targetEntityId: entry.targetEntity?.id ?? null,
    originalState: entry.originalState,
    resultingState: entry.resultingState,
    appliedModification: entry.appliedModification
      ? { summary: entry.appliedModification.summary }
      : undefined,
    residualState: entry.residualState,
    evidenceCount:
      Array.isArray(entry.qualifyingEvidenceIds) && entry.qualifyingEvidenceIds.length > 0
        ? entry.qualifyingEvidenceIds.length
        : Array.isArray(entry.originalEvidenceIds)
        ? entry.originalEvidenceIds.length
        : 0,
    evidenceIds: [],
  }));

  return {
    epistemic: wrapWithEpistemicEnvelope(
      {
        isClassicalCalculation: true,
        hasMethodologicalCaveat: true,
      },
      {
        conventionTags: ['i05_vs_i06_distinction', 'non_destructive_pml'],
        caveats: [
          'Original planetary or configuration baseline condition is never overwritten when K05 mitigation/cancellation applies.',
          'Provisional evidence triggers conditional pathways cleanly without fabricating verified cancellation.',
          'I05 (qualified cancellation/mitigation) is separated strictly from I06 (independent compensating support).',
        ],
      }
    ),
    data: {
      pmlEntries: slimPmlEntries,
      neechaBhangaAudit: k05?.neechaBhangaAudit ?? null,
      configurationIntegrityRecordsCount: k05?.configurationIntegrityRecords?.length ?? 0,
      configurationIntegrityRecords: [],
      cyclicDispositorSafeguards: k05?.dependencyTransmissionRecords.cyclicDispositorSafeguards ?? [],
      unresolvedRequirements: k05?.unresolvedRequirements ?? [],
    },
  };
}

function projectConflictsSlice(engine: ChartIntelligenceEngineResult): ProjectedSlicePayload {
  const { k01ToK07 } = engine;
  const k07 = k01ToK07?.k07Conflict;

  const slimReconciliationRecords = (k07?.reconciliationExecutionRecords ?? []).map((rec) => ({
    id: rec.id,
    conflictRef: rec.conflictRef,
    mechanismId: rec.mechanismId,
    mechanismName: rec.mechanismName,
    executionStatus: rec.executionStatus,
    rationale: rec.rationale,
  }));

  return {
    epistemic: wrapWithEpistemicEnvelope(
      {
        isMultidimensionalVector: true,
        hasMethodologicalCaveat: true,
      },
      {
        conventionTags: ['k07_competing_channels', 'never_average_contradictions'],
        caveats: [
          'Competing influences across K07 families (CF01–CF14) preserve supporting and constraining poles explicitly rather than cancelling them into a net score.',
        ],
      }
    ),
    data: {
      conflictFamiliesCatalog: K07_CONFLICT_FAMILY_CATALOG,
      totalCirs: k07?.cirRecords?.length ?? 0,
      cirRecords: (k07?.cirRecords ?? []).map((cir) => ({
        cirId: cir.conflictId,
        familyId: cir.primaryConflictFamily,
        relationshipClass: cir.relationshipClass,
        proposition: cir.propositionRef,
        entitiesInvolved: cir.subjects,
        poleA: cir.structuredRationale.sideASummary,
        poleB: cir.structuredRationale.sideBSummary,
        materialSignificance: cir.intensityVsSignificance?.structuralSignificance ?? null,
        unresolved: cir.reconciliationStatus === 'unresolved',
        reconciliationRefs: cir.reconciliationRefs,
      })),
      reconciliationRecords: slimReconciliationRecords,
      fourAxisStatusDistribution: k07?.fourAxisStatusDistribution ?? null,
      activeNcsFingerprints: Object.values(k07?.natalConflictSignature?.fingerprints ?? {}).filter(
        (f) => f.active
      ),
      conflictClusters: k07?.conflictDependencyGraph?.clusters ?? [],
      conflictResolutionMatrixCount: k07?.conflictResolutionMatrix?.length ?? 0,
      conflictResolutionMatrix: [],
    },
  };
}

function projectDeliverabilitySlice(engine: ChartIntelligenceEngineResult): ProjectedSlicePayload {
  const { k08 } = engine;
  const nds = k08?.natalDeliverabilitySignature;

  const planetaryResponsibilities = (k08?.planetaryResponsibilityProfiles ?? []).map((pr) => ({
    responsibilityId: pr.responsibilityId,
    subject: pr.subject,
    responsibilityKind: pr.responsibilityKind,
    targetFunctionRef: pr.targetFunctionRef,
    governedHouseNumber: pr.governedHouseNumber,
    methodology: pr.methodology,
    orientation: pr.orientation,
    deliverabilityStatus: pr.deliverabilityStatus,
    intrinsicCapacitySnapshot: pr.intrinsicCapacitySnapshot,
    authorityContextSnapshot: pr.authorityContextSnapshot,
    operatingConstraints: {
      isRetrograde: pr.operatingConstraints.isRetrograde,
      isCombustCandidate: pr.operatingConstraints.isCombustCandidate,
      inPlanetaryWar: pr.operatingConstraints.inPlanetaryWar,
      sandhiOrGandantaRisk: pr.operatingConstraints.sandhiOrGandantaRisk,
      neechaBhangaQualifies: pr.operatingConstraints.neechaBhangaQualifies,
      residualConstraints: pr.operatingConstraints.residualConstraints,
    },
    dependencyProfile: {
      d1SignDispositor: pr.dependencyProfile.d1SignDispositor,
      inTarjanSccCycle: pr.dependencyProfile.inTarjanSccCycle,
      d9Dispositor: pr.dependencyProfile.d9Dispositor,
      dependencyConditionStatus: pr.dependencyProfile.dependencyConditionStatus,
    },
    divisionalCorroboration: pr.divisionalCorroboration,
    dependabilitySnapshot: pr.dependabilitySnapshot,
    supportingMechanismRefs: pr.supportingMechanismRefs,
    constrainingMechanismRefs: pr.constrainingMechanismRefs,
    alternativePathwayRefs: pr.alternativePathwayRefs,
  }));

  const expressionPathways = (k08?.functionalExpressionPathways ?? []).slice(0, 48).map((ep) => ({
    id: ep.id,
    targetFunctionRef: ep.targetFunctionRef,
    propositionRef: ep.propositionRef,
    methodologyRef: ep.methodologyRef,
    architectureKind: ep.architectureKind,
    orientation: ep.orientation,
    qualificationStatus: ep.qualificationStatus,
    deliverabilityStatus: ep.deliverabilityStatus,
    participantRefs: ep.participantRefs,
    mandatoryComponentRefs: ep.mandatoryComponentRefs,
    optionalComponentRefs: ep.optionalComponentRefs,
    alternativeComponentRefs: ep.alternativeComponentRefs,
    sharedDependencyRefs: ep.sharedDependencyRefs,
    supportingFindingRefs: ep.supportingFindingRefs,
    constrainingFindingRefs: ep.constrainingFindingRefs,
    verificationStatus: ep.verificationStatus,
  }));

  return {
    epistemic: wrapWithEpistemicEnvelope(
      {
        isMultidimensionalVector: true,
        hasMethodologicalCaveat: true,
      },
      {
        conventionTags: ['k08_natal_deliverability', 'independent_from_dasha'],
        caveats: [
          'Natal deliverability evaluates structural pathway readiness independently of current Dasha/Gochar timing.',
          'Canonical Universal Deliverability Score remains null until empirical validation.',
        ],
      }
    ),
    data: {
      canonicalUniversalDeliverabilityScore: null,
      compositeAuthorized: false,
      independentFromTemporalDasha: true,
      fingerprints: (nds?.fingerprints ?? []).filter((f) => f.active),
      prerequisiteLedger: k08?.prerequisiteLedger ?? null,
      bottlenecks: k08?.bottlenecks ?? [],
      potentialDeliverabilityMatrix: k08?.potentialDeliverabilityMatrix ?? [],
      pathwayOverlaps: k08?.pathwayOverlaps ?? [],
      dependencyConcentrations: k08?.dependencyConcentrations ?? [],
      competingAxesPreserved: nds?.competingAxesPreserved ?? [],
      residualLimitations: nds?.residualLimitations ?? [],
      stressTestScenarios: k08?.stressTestScenarios ?? [],
      planetaryResponsibilities,
      expressionPathways,
    },
  };
}

function formatCleanEntityRef(raw: string): string {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (s.startsWith('planet:')) return s.slice('planet:'.length);
  if (s.startsWith('house:') || s.startsWith('house_expression:')) {
    return `H${s.split(':')[1]}`;
  }
  if (s.startsWith('configuration:')) return s.slice('configuration:'.length).replace(/_/g, ' ');
  const colonIdx = s.indexOf(':');
  if (colonIdx > 0) {
    const left = s.slice(0, colonIdx).replace(/_/g, ' ');
    const right = s.slice(colonIdx + 1).replace(/_/g, ' ');
    return `${left}: ${right}`;
  }
  return s.replace(/_/g, ' ');
}

function resolveDomainArchitectureItem(
  ref: string,
  channel: 'supporting' | 'constraining',
  k08: ChartIntelligenceEngineResult['k08']
): {
  ref: string;
  label: string;
  detail: string;
  orientation: string;
  signalCount: number | null;
} {
  const ep = k08?.functionalExpressionPathways.find((p) => p.id === ref);
  if (ep) {
    const houseMatch = String(ep.propositionRef || '').match(/^(?:house|house_expression):(\d+)/i);
    const houseLabel = houseMatch ? `H${houseMatch[1]}` : formatCleanEntityRef(ep.propositionRef || ep.targetFunctionRef);
    const archLabel = String(ep.architectureKind || 'pathway').replace(/_/g, ' ');
    const parts = (ep.participantRefs ?? [])
      .slice(0, 3)
      .map(formatCleanEntityRef)
      .filter(Boolean);
    const findingCount =
      channel === 'supporting'
        ? ep.supportingFindingRefs?.length ?? 0
        : ep.constrainingFindingRefs?.length ?? 0;
    const isMixed =
      (ep.supportingFindingRefs?.length ?? 0) > 0 &&
      (ep.constrainingFindingRefs?.length ?? 0) > 0;
    const partText = parts.length > 0 ? ` via ${parts.join(', ')}` : '';
    const countText =
      findingCount > 0
        ? ` (${findingCount} ${channel} signal${findingCount === 1 ? '' : 's'}${isMixed ? ', mixed pathway' : ''})`
        : isMixed
        ? ' (mixed pathway)'
        : '';
    return {
      ref,
      label: `${houseLabel} ${archLabel}${partText}${countText}`.trim(),
      detail: `${String(ep.deliverabilityStatus || ep.qualificationStatus || 'evaluated').replace(/_/g, ' ')}${isMixed ? ' · carries both support and constraint findings' : ''}`,
      orientation: ep.orientation,
      signalCount: findingCount,
    };
  }
  const cdr = k08?.configurationDeliverabilityRecords.find((c) => c.cdrId === ref);
  if (cdr) {
    return {
      ref,
      label: String(cdr.name || ref).replace(/_/g, ' '),
      detail: `${String(cdr.orientation || channel).replace(/_/g, ' ')} configuration`,
      orientation: cdr.orientation,
      signalCount: null,
    };
  }
  return {
    ref,
    label: formatCleanEntityRef(ref),
    detail: `${channel} architecture reference`,
    orientation: channel,
    signalCount: null,
  };
}

function projectDomainsSlice(engine: ChartIntelligenceEngineResult): ProjectedSlicePayload {
  const { k08, k09, t05 } = engine;

  const domains = K08_DOMAIN_IDS.map((domainId) => {
    const profile = k08?.domainDeliverability[domainId];
    const temporal = k09?.domainTemporalMatrix.domains[domainId];
    const t05Dom = t05?.domainProfiles?.[domainId];
    const meta = DOMAIN_LABELS[domainId];
    const supportingRefs = profile?.supportingArchitectureRefs ?? [];
    const constrainingRefs = profile?.constrainingArchitectureRefs ?? [];
    const supportingArchitectureItems = supportingRefs.map((ref) =>
      resolveDomainArchitectureItem(ref, 'supporting', k08)
    );
    const constrainingArchitectureItems = constrainingRefs.map((ref) =>
      resolveDomainArchitectureItem(ref, 'constraining', k08)
    );

    return {
      entityRef: `domain:${domainId}`,
      domainId,
      title: meta.title,
      subtitle: meta.subtitle,
      natalDeliverabilityStatus: profile?.functionalDeliverabilitySummary ?? 'indeterminate',
      structuralResilienceNote: profile?.structuralResilienceNote ?? '',
      supportingArchitectureRefs: supportingRefs,
      constrainingArchitectureRefs: constrainingRefs,
      supportingArchitectureItems,
      constrainingArchitectureItems,
      criticalDependencyRefs: profile?.criticalDependencyRefs ?? [],
      subfunctions: (profile?.subfunctions ?? []).map((sf) => {
        const dfRec = t05Dom?.dynamicFunctionalRecords.find((d) => d.subfunctionId === sf.subfunctionId);
        return {
          subfunctionId: sf.subfunctionId,
          label: sf.label,
          primaryHouses: sf.primaryHouses,
          deliverabilityStatus: sf.deliverabilityStatus,
          possibilitySupport: sf.possibilitySupport,
          supportChannelSummary: sf.supportChannelSummary,
          constraintChannelSummary: sf.constraintChannelSummary,
          disclaimers: sf.disclaimers,
          dynamicStatus: dfRec?.dynamicStatus ?? null,
          dfDescriptorCodes: dfRec?.dfDescriptorCodes ?? [],
        };
      }),
      temporalOverlay: temporal
        ? {
            dynamicTemporalQualification: temporal.dynamicTemporalQualification,
            activeSupportSignals: temporal.activeSupportSignals,
            activeConstraintSignals: temporal.activeConstraintSignals,
            activeTransitInteractions: temporal.activeTransitInteractions,
            natalNonCreationEnforced: true,
            subfunctionHighlights: temporal.subfunctionHighlights,
          }
        : null,
      t05DualChannel: t05Dom
        ? {
            supportChannelTS: t05Dom.temporalSupportArchitecture,
            constraintChannelTC: t05Dom.temporalConstraintArchitecture,
            emphasisProfile: t05Dom.emphasisProfile,
            intensityProfile: t05Dom.intensityProfile,
            momentumProfile: t05Dom.momentumProfile,
            resilienceProfile: t05Dom.resilienceProfile,
            canonicalUniversalDomainScore: null,
            scalarNetScoreAuthorized: false,
            empiricalStatus: t05Dom.empiricalStatus,
          }
        : null,
    };
  });

  return {
    epistemic: wrapWithEpistemicEnvelope(
      {
        isMultidimensionalVector: true,
        hasMethodologicalCaveat: true,
      },
      {
        conventionTags: ['dual_channel_ds_dc', 't05_ts_tc', 'natal_non_creation_enforced'],
        caveats: [
          'Every domain preserves supporting (T_S) and constraining (T_C) channels separately without net collapse.',
          'Dynamic temporal qualification never overrides blocked or absent natal foundations.',
        ],
      }
    ),
    data: {
      domains,
      domainPlanetMatrix: k08?.domainPlanetMatrix ?? [],
      crossDomainInteractions: t05?.crossDomainInteractions ?? [],
      emergentPhasesELPR: t05?.emergentPhasesELPR ?? [],
      dynamicStructuralSignatureDTSS: t05?.dynamicStructuralSignatureDTSS ?? null,
      referenceDateIso: engine.targetDateIso,
      t01ToT08Provenance: engine.t01ToT08Provenance ?? null,
    },
  };
}

function projectTemporalSlice(engine: ChartIntelligenceEngineResult): ProjectedSlicePayload {
  const {
    k09,
    t01,
    t02,
    t03,
    t04,
    t05,
    t06,
    t07,
    t08,
    t01ToT08Provenance,
    targetDateIso,
    targetUtcIso,
  } = engine;

  return {
    epistemic: wrapWithEpistemicEnvelope(
      {
        isClassicalCalculation: true,
        hasMethodologicalCaveat: true,
        trustCeiling: t01ToT08Provenance?.inputLimited ? 'provisional' : 'usable',
      },
      {
        conventionTags: [
          `targetDate:${targetDateIso}`,
          't01_to_t08_unified',
          'no_p_d_a_scalar',
          'half_open_intervals',
          `ephemeris:${t01ToT08Provenance?.precisionClass ?? 'simplified_local_fallback'}`,
        ],
        caveats: [
          'Timing models represent structural activation corridors F(t) = (P, D, A(t), R(t), C(t), U(t)) and never guaranteed life events.',
          ...(t01ToT08Provenance?.inputLimitedReasons ?? []),
          ...(k09?.ephemerisCapabilities.capabilityDisclosureTags ?? []),
        ],
      }
    ),
    data: {
      canonicalUniversalActivationScore: null,
      canonicalEventProbability: null,
      compositeAuthorized: false,
      empiricalStatus: 'not_validated',
      natalImmutabilityVerified: k09?.natalImmutabilityVerified ?? true,
      referenceDateIso: targetDateIso,
      targetUtcIso,
      dashaYearConventionDays: t01?.timebase.convention.yearLengthDays ?? k09?.dashaYearConventionDays ?? 365.2425,
      t01Timebase: t01?.timebase ?? null,
      t01ConventionsCatalog: Object.values(DASHA_YEAR_CONVENTIONS),
      t01ToT08Provenance: t01ToT08Provenance ?? null,
      activeStack: t02?.activeStack ?? k09?.activeStack ?? null,
      activeIntervals: t02?.activeIntervals ?? k09?.activeIntervals ?? [],
      periodLordDossiers: k09?.periodLordDossiers ?? [],
      t02Periods: t02
        ? {
            schemaVersion: t02.schemaVersion,
            convention: t02.convention,
            hierarchyWeightsAuthorized: t02.hierarchyWeightsAuthorized,
            canonicalCompositePeriodScore: null,
            activeStack: t02.activeStack,
            activeIntervals: t02.activeIntervals,
            tpapProfiles: t02.tpapProfiles,
            coPeriodInteractions: t02.coPeriodInteractions,
            deduplicationAudit: t02.deduplicationAudit,
            periodAuthorityConcentrationPac: t02.periodAuthorityConcentrationPac,
            structuralSignatures: t02.structuralSignatures,
            structuralTurnover: t02.structuralTurnover,
            preservedResidualConstraints: t02.preservedResidualConstraints,
            dossierCollectionIndexPP01ToPP20: t02.dossierCollectionIndexPP01ToPP20,
            limitations: t02.limitations,
          }
        : null,
      coPeriodInteractions: t02?.coPeriodInteractions ?? k09?.coPeriodMatrix?.cells ?? [],
      configurationActivations: k09?.configurationActivations ?? [],
      dependencyActivations: k09?.dependencyActivations ?? [],
      transitStates: k09?.transitStates ?? [],
      transitInteractions: k09?.transitInteractions ?? [],
      transitPeriodAlignments: k09?.transitPeriodAlignments ?? [],
      t03Transits: t03
        ? {
            ephemerisProvenance: t03.ephemerisSeries.provenance,
            precisionClass: t03.ephemerisSeries.precisionClass,
            providerSource: t03.ephemerisSeries.providerSource,
            outerPlanetsSupported: t03.ephemerisSeries.outerPlanetsSupported,
            velocitiesAvailableForOuterPlanets: t03.ephemerisSeries.velocitiesAvailableForOuterPlanets,
            transitBodiesAtTarget: t03.transitBodiesAtTarget,
            contacts: t03.contacts,
            retrogradeEpisodes: t03.retrogradeEpisodes,
            ashtakavargaBindings: t03.ashtakavargaBindings,
            natalSusceptibilities: t03.natalSusceptibilities,
            periodAlignments: t03.periodAlignments,
            deferredMechanisms: T03_DEFERRED_MECHANISMS_REGISTRY,
            compositeTransitScoreAuthorized: false,
            limitations: t03.limitations,
          }
        : null,
      t04Activation: t04
        ? {
            stageOrderExecuted: t04.stageOrderExecuted,
            activationDependencyGraph: t04.activationDependencyGraph,
            activationRecords: t04.activationRecords,
            orderedInteractionsAndModifications: t04.orderedInteractionsAndModifications,
            yogaTemporalProfilesYTAP: t04.yogaTemporalProfilesYTAP,
            doshaTemporalProfilesDTAP: t04.doshaTemporalProfilesDTAP,
            temporalFunctionalPathwaysTFEP: t04.temporalFunctionalPathwaysTFEP,
            emergentStructuresES: t04.emergentStructuresES,
            residualRecordsTR: t04.residualRecordsTR,
            canonicalUniversalActivationScore: null,
            compositeAuthorized: false,
            empiricalStatus: t04.empiricalStatus,
            limitations: t04.limitations,
          }
        : null,
      t05Dynamic: t05
        ? {
            horizonStartUtcIso: t05.horizonStartUtcIso,
            horizonEndUtcExclusiveIso: t05.horizonEndUtcExclusiveIso,
            domainProfilesList: t05.domainProfilesList,
            crossDomainInteractions: t05.crossDomainInteractions,
            emergentPhasesELPR: t05.emergentPhasesELPR,
            phaseTransitions: t05.phaseTransitions,
            phasesEqualRawDashaBoundaries: t05.phasesEqualRawDashaBoundaries,
            spansAcrossDashaBoundariesCount: t05.spansAcrossDashaBoundariesCount,
            splitsWithinSingleDashaCount: t05.splitsWithinSingleDashaCount,
            dynamicStructuralSignatureDTSS: t05.dynamicStructuralSignatureDTSS,
            canonicalUniversalDomainScore: null,
            compositeAuthorized: false,
            empiricalStatus: t05.empiricalStatus,
          }
        : null,
      t06Convergence: t06
        ? {
            methodRegistry: t06.methodRegistry,
            evaluatedWindows: t06.evaluatedWindows,
            pairwiseAssessments: t06.pairwiseAssessments,
            divergences: t06.divergences,
            leaveOneMethodOutLOMO: t06.leaveOneMethodOutLOMO,
            leaveOneClockOrClusterOutLOCO: t06.leaveOneClockOrClusterOutLOCO,
            multiClockDossierMCCD: t06.multiClockDossierMCCD,
            canonicalConvergenceScore: null,
            compositeAuthorized: false,
            empiricalStatus: t06.empiricalStatus,
            limitations: t06.limitations,
          }
        : null,
      t07Windows: t07
        ? {
            eventPropositionEPR: t07.eventPropositionEPR,
            actionPropositionAPR: t07.actionPropositionAPR,
            candidateWindows: t07.candidateWindows,
            blockedPathways: t07.blockedPathways,
            windowComparisons: t07.windowComparisons,
            pursuitAlignmentPAIT: t07.pursuitAlignmentPAIT,
            muhurtaAssessment: t07.muhurtaAssessment,
            canonicalEventProbability: null,
            probabilityAuthorized: false,
            empiricalStatus: t07.empiricalStatus,
            limitations: t07.limitations,
          }
        : null,
      t08Adjudication: t08
        ? {
            t08Hash: t08.t08Hash,
            evaluationMode: t08.evaluationMode,
            asOfEvaluationDateIso: t08.asOfEvaluationDateIso,
            eligibleForPredictiveAccuracyPool: t08.eligibleForPredictiveAccuracyPool,
            conclusionClass: t08.conclusionClass,
            precisionCeiling: t08.precisionCeiling,
            uncertainty8D: t08.uncertainty8D,
            threeRobustCores: t08.threeRobustCores,
            sensitivityFamilies: t08.sensitivityFamilies,
            nonEventAssessment: t08.nonEventAssessment,
            baselineAndAblation: t08.baselineAndAblation,
            prospectiveRegistrationPayload: t08.prospectiveRegistrationPayload,
            canonicalEventProbability: null,
            canonicalUniversalConfidenceScore: null,
            empiricalStatus: t08.empiricalStatus,
            epistemicNotices: t08.epistemicNotices,
          }
        : null,
      clockRegistry: k09?.clockRegistry ?? [],
      temporalConvergences: k09?.temporalConvergences ?? [],
      conflictReconciliationLedger: k09?.conflictReconciliationLedger ?? null,
      analyticalTemporalWindows: k09?.analyticalTemporalWindows ?? [],
      upcomingTransitions: k09?.transitions ?? [],
      persistenceProfiles: k09?.persistenceProfiles ?? [],
      sensitivityReport: k09?.sensitivityReport ?? null,
      fingerprints: (k09?.fingerprints ?? []).filter((f) => f.active),
      ephemerisCapabilities: k09?.ephemerisCapabilities ?? null,
    },
  };
}

function projectLabModelsSlice(engine: ChartIntelligenceEngineResult): ProjectedSlicePayload {
  const { q02, q03, q04, q05q06 } = engine;
  const modelsEvaluation = evaluateAllExperimentalModelsOnChart(engine);
  const zeroVsNullAudits = runZeroVsNullAudits(engine, modelsEvaluation);

  return {
    epistemic: wrapWithEpistemicEnvelope(
      {
        isExperimental: true,
        compositeAuthorized: false,
      },
      {
        conventionTags: ['admin_only_laboratory', `register:${DEV08A_CLOSURE_VERSION}`],
        caveats: [
          'Sandbox Experimental Mathematical Models are strictly unapproved for consumer release (`compositeAuthorized: false`, `empiricalStatus: not_validated`).',
        ],
      }
    ),
    data: {
      registerVersion: DEV08A_CLOSURE_VERSION,
      canonicalComposites: modelsEvaluation.canonicalComposites,
      models: Object.values(DEV08A_EXPERIMENTAL_MATHEMATICAL_MODEL_REGISTER.modelsById),
      recommendedByFamily:
        DEV08A_EXPERIMENTAL_MATHEMATICAL_MODEL_REGISTER.recommendedExperimentalIdByFamily,
      modelsEvaluation,
      zeroVsNullAudits,
      liveChartSandboxEvaluations: {
        q02PhiPolicies: q02?.expandedForensic.experimentalLaboratory.defaultCandidatePolicyEvaluations ?? [],
        q03AhiEvaluations:
          q03?.expandedForensic.foundationalStructuralProfile.compositeAhiAndReleaseEligibility
            .experimentalEvaluations ?? [],
        q04PaiEvaluations: Q04_ELIGIBLE_PLANETARY_SUBJECTS.map((sub) => ({
          subject: sub,
          evaluations:
            q04?.expandedForensic.planetaryAuthorityProfiles[sub]?.compositePaiAndReleaseEligibility
              .experimentalEvaluations ?? [],
        })),
        q05q06Evaluations: q05q06?.expandedForensic.experimentalEvaluations ?? [],
      },
    },
  };
}

function projectLabRefinementsSlice(engine: ChartIntelligenceEngineResult): ProjectedSlicePayload {
  const { q07q08 } = engine;
  const oarDiagnostics = computeLiveOarDiagnostics(engine);
  const modelsEvaluation = evaluateAllExperimentalModelsOnChart(engine);
  const zeroVsNullAudits = runZeroVsNullAudits(engine, modelsEvaluation);

  return {
    epistemic: wrapWithEpistemicEnvelope(
      {
        hasMethodologicalCaveat: true,
        trustCeiling: 'provisional',
      },
      {
        conventionTags: ['admin_only_laboratory', 'oar_01_to_oar_10'],
        caveats: [
          'Open Analytical Refinements (OAR-01..OAR-10) track ongoing methodological investigations from DEV08-A.',
        ],
      }
    ),
    data: {
      registerVersion: DEV08A_CLOSURE_VERSION,
      refinementRegister: DEV08A_OUTSTANDING_REFINEMENT_REGISTER,
      oarDiagnostics,
      zeroVsNullAudits,
      calibrationSummary: {
        ahiOar09Delta: modelsEvaluation.ahi.oar09Delta,
        ahiPresetA: modelsEvaluation.ahi.ahiPresetA,
        ahiPresetB: modelsEvaluation.ahi.ahiPresetB,
        phiSensitivity: Object.values(modelsEvaluation.phiByPlanet).map((p) => ({
          planet: p.planet,
          phiC3Hyb50: p.phiC3Hyb50,
          phiC3W25Sensitivity: p.phiC3W25Sensitivity,
          phiC5FlrHyb: p.phiC5FlrHyb,
          floorDelta: p.floorDelta,
          sunIssue5Delta: p.sunIssue5Delta,
        })),
        houseSensitivity: modelsEvaluation.houses.map((h) => ({
          houseNumber: h.houseNumber,
          hsNonOverlap352540: h.hsNonOverlap352540,
          hsComb6040: h.hsComb6040,
          delta6040MinusNonOverlap: h.delta6040MinusNonOverlap,
        })),
      },
      canonicalStrengthIssues:
        q07q08?.sharedMetadata.canonicalStrengthIssueRegister ?? [],
      carryForwardRegister: q07q08?.sharedMetadata.carryForwardRegister ?? [],
      modelApprovalRegister: q07q08?.sharedMetadata.modelApprovalRegister ?? [],
    },
  };
}

export function projectChartIntelligenceSlice(
  engine: ChartIntelligenceEngineResult,
  sliceKey: ChartIntelligenceSliceKey,
  options?: {
    houseFrame?: ChartIntelligenceHouseFrame;
    laboratoryActive?: boolean;
  }
): ProjectedSlicePayload {
  const houseFrame = options?.houseFrame ?? 'whole_sign';
  const laboratoryActive = Boolean(options?.laboratoryActive);

  if (sliceKey === 'lab_models') {
    return projectLabModelsSlice(engine);
  }
  if (sliceKey === 'lab_refinements') {
    return projectLabRefinementsSlice(engine);
  }

  const canProjectWithoutCompiledChart =
    sliceKey === 'dependability' ||
    ((sliceKey === 'temporal' || sliceKey === 'domains') && Boolean(engine.k08 && engine.k09));

  if (!engine.compiledChart && !canProjectWithoutCompiledChart) {
    return getInsufficientSlice(sliceKey, engine);
  }

  switch (sliceKey) {
    case 'overview':
      return projectOverviewSlice(engine, houseFrame);
    case 'dependability':
      return projectDependabilitySlice(engine);
    case 'planets':
      return projectPlanetsSlice(engine, houseFrame, laboratoryActive);
    case 'ascendant':
      return projectAscendantSlice(engine, houseFrame, laboratoryActive);
    case 'houses':
      return projectHousesSlice(engine, houseFrame, laboratoryActive);
    case 'vargas':
      return projectVargasSlice(engine);
    case 'dispositors':
      return projectDispositorsSlice(engine);
    case 'structural':
      return projectStructuralSlice(engine, houseFrame);
    case 'yogas_doshas':
      return projectYogasDoshasSlice(engine, laboratoryActive);
    case 'modifications':
      return projectModificationsSlice(engine);
    case 'conflicts':
      return projectConflictsSlice(engine);
    case 'deliverability':
      return projectDeliverabilitySlice(engine);
    case 'domains':
      return projectDomainsSlice(engine);
    case 'temporal':
      return projectTemporalSlice(engine);
    default:
      return getInsufficientSlice(sliceKey, engine);
  }
}

export function projectOverviewTimingOverlay(
  engine: ChartIntelligenceEngineResult
): OverviewTimingOverlay {
  const { k08, k09 } = engine;
  const temporalFingerprints = (k09?.fingerprints ?? [])
    .filter((f) => f.active)
    .map((f) => ({ id: f.fingerprintId, summary: f.summary }));

  const activeDashaStack = (k09?.activeStack ?? null) as unknown as Record<string, unknown> | null;

  const activeIntervals = (k09?.activeIntervals ?? []).slice(0, 5).map((iv) => ({
    intervalId: iv.intervalId,
    level: iv.hierarchyLevel,
    lord: iv.lord,
    startUtc: iv.startUtc,
    endUtcExclusive: iv.endUtcExclusive,
    progressFraction: iv.progressFractionAtTarget,
  }));

  const domainPulse = K08_DOMAIN_IDS.map((domainId) => {
    const k08Dom = k08?.domainDeliverability[domainId];
    const k09Dom = k09?.domainTemporalMatrix.domains[domainId];
    return {
      domainId,
      entityRef: `domain:${domainId}`,
      label: DOMAIN_LABELS[domainId].title,
      natalDeliverabilityStatus: k08Dom?.functionalDeliverabilitySummary ?? 'indeterminate',
      dynamicTemporalQualification: k09Dom?.dynamicTemporalQualification ?? 'dormant_baseline_preserved',
    };
  });

  return {
    temporalFingerprints,
    activeDashaStack,
    activeIntervals,
    domainPulse,
  };
}

export function applyOverviewTimingOverlay(
  baseOverview: Record<string, unknown>,
  timingOverlay: OverviewTimingOverlay | null | undefined
): Record<string, unknown> {
  if (!timingOverlay) return baseOverview;
  return {
    ...baseOverview,
    temporalFingerprints: timingOverlay.temporalFingerprints,
    activeDashaStack: timingOverlay.activeDashaStack,
    activeIntervals: timingOverlay.activeIntervals,
    domainPulse: timingOverlay.domainPulse,
  };
}

export function buildAllNatalSlicesMap(
  engine: ChartIntelligenceEngineResult
): Record<string, ProjectedSlicePayload> {
  const natalSliceKeys: ChartIntelligenceSliceKey[] = [
    'overview',
    'dependability',
    'planets',
    'ascendant',
    'houses',
    'vargas',
    'dispositors',
    'structural',
    'yogas_doshas',
    'modifications',
    'conflicts',
    'deliverability',
  ];

  const map: Record<string, ProjectedSlicePayload> = {};
  for (const key of natalSliceKeys) {
    map[key] = projectChartIntelligenceSlice(engine, key, {
      houseFrame: 'whole_sign',
      laboratoryActive: false,
    });
  }
  return map;
}

export function buildMultiFrameSlicesMap(
  engine: ChartIntelligenceEngineResult
): PreProjectedFrameSlices {
  if (!engine.compiledChart) {
    return {};
  }
  const frames: readonly PreProjectedFrameKey[] = ['sripati', 'placidus'];
  const out: PreProjectedFrameSlices = {};
  for (const frame of frames) {
    const frameMap: Record<string, { epistemic: EpistemicEnvelope; data: Record<string, unknown> }> = {};
    for (const sliceKey of FRAME_DEPENDENT_SLICE_KEYS) {
      const projected = projectChartIntelligenceSlice(engine, sliceKey, {
        houseFrame: frame,
        laboratoryActive: false,
      });
      frameMap[sliceKey] = {
        epistemic: projected.epistemic,
        data: projected.data,
      };
    }
    out[frame] = frameMap;
  }
  return out;
}
