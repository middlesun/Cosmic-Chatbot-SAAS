import { scheduleBackgroundTask } from '../lib/backgroundTask';
import {
  CHART_INTELLIGENCE_BUNDLE_VERSION,
  computeProfileAnalyticalRevisions,
  deriveIntelligenceChartVersion,
  getCachedNatalBundle,
  getCachedNatalTemporalCore,
  getCachedTemporalResult,
  normalizeTargetDateIso,
  projectChartIntelligenceSlice,
  projectOverviewTimingOverlay,
  runChartIntelligenceNatalPipeline,
  runChartIntelligenceTemporalStage,
  runTemporalStageFromCore,
  setCachedNatalBundle,
  setCachedTemporalResult,
  type ChartIntelligenceEngineResult,
  type ChartIntelligenceNatalBundle,
  type SavedProfileBridgeInput,
  type T01ToT08ProvenanceDisclosure,
} from './chartIntelligence';
import {
  enqueueProfilePreparationJob,
  loadNatalTemporalCoreSelectively,
  loadSnapshotMetaHeader,
  loadTemporalSnapshotColumns,
  upsertTemporalSnapshotToSupabase,
} from './chartIntelligenceSnapshotStore';
import { enrichCompiledChart, type CompiledChartData } from './chartCompiler';
import { getOrFetchDailyTransits, isAstrologyApiConfigured } from './astrologyApi';
import {
  computeDeterministicSiderealPlanets,
  computeWesternDailyTransits,
  computeWesternTimingSnapshot,
  formatDMS,
  SIGNS,
  WESTERN_TRADITIONAL_RULERS,
  type PlanetPosition,
  type WesternPlanetPosition,
} from './jyotishMath';
import {
  createOpenRouterCompletion,
  safeExtractJson,
} from './openrouter';
import { getResolvedOpenRouterRuntime } from './platformSettings';

export interface DashaProgressItem {
  level:
    | 'Mahadasha'
    | 'Antardasha'
    | 'Pratyantardasha'
    | 'Sookshma'
    | 'Prana'
    | 'Annual Profection'
    | 'Progressed Moon'
    | 'Solar Return';
  entityRef?: string;
  lord: string;
  startDate: string;
  endDate: string;
  percentElapsed: number;
  daysRemaining: number;
}

export interface TransitAlignmentItem {
  entityRef?: string;
  planet: string;
  sign: string;
  dms: string;
  nakshatra: string;
  isRetrograde: boolean;
  houseFromLagna: number;
  houseFromMoon: number;
  savBindus: number;
  bavBindus?: number | null;
  velocityStatus?: string;
  signal: 'supportive' | 'neutral' | 'intense';
  note: string;
}

export interface ConvergenceWindow {
  entityRef?: string;
  windowId?: string;
  label: string;
  windowRange: string;
  focusDomain: string;
  intensity: 'Peak Alignment' | 'Steady Consolidation' | 'Reflective Calibration';
  drivers: string;
  qualificationStatus?: 'qualified' | 'conditional' | 'input_limited';
  empiricalStatus?: 'not_validated';
}

export interface TimingRadarSnapshot {
  mode?: 'vedic' | 'western';
  profileId: string;
  profileName: string;
  chartVersion?: string;
  referenceDateIso?: string;
  ascendantSign: string;
  moonSign: string;
  dashaLadder: DashaProgressItem[];
  upcomingShift: {
    type: 'Antardasha' | 'Pratyantardasha' | 'Profection' | 'Progressed Moon';
    fromLord: string;
    toLord: string;
    transitionDate: string;
  } | null;
  transitsDate: string | null;
  slowPlanetShifts: TransitAlignmentItem[];
  convergenceWindows: ConvergenceWindow[];
  dailyBrief: {
    date: string;
    headline: string;
    guidance: string;
    focusAction: string;
  };
  monthlyBrief: {
    month: string;
    headline: string;
    guidance: string;
    themeWatch: string;
  };
  proseSource?: 'deterministic_template' | 'openrouter_cached';
  transitsAvailable: boolean;
  provenance?: T01ToT08ProvenanceDisclosure | {
    ephemerisProvenance: string;
    precisionClass: string;
    providerSource: string;
    inputLimited: boolean;
    inputLimitedReasons: string[];
    empiricalStatus: 'not_validated';
    canonicalEventProbability: null;
    compositeAuthorized: false;
    nonPredictiveNote: string;
  };
  t02Periods?: {
    conventionId: string;
    conventionDisplay: string;
    yearLengthDays: number;
    pac: number;
    structuralSignatures: Array<{ signatureId: string; summary: string }>;
    structuralTurnoverSummary: string | null;
    preservedConstraints: string[];
  } | null;
  t05Phases?: Array<{
    phaseId: string;
    entityRef: string;
    title: string;
    phaseArchetype: string;
    startDate: string;
    endDate: string;
    spansMultipleDashas: boolean;
    splitsSingleDasha: boolean;
    dominantDomains: string[];
  }>;
  t06Convergence?: {
    verdict: string;
    independentConfirmationAchieved: boolean;
    rawSupportingMethodCount: number;
    uniqueSupportingClockCount: number;
    uniqueSupportingLineageCount: number;
    divergenceCount: number;
    wCoreInterval: { startDate: string; endDate: string; durationHours: number } | null;
    lomoSummary: string;
    locoSummary: string;
  } | null;
  t07CandidateWindows?: {
    eprLadderLevel: string;
    aprActionMode: string;
    blockedPathwaysCount: number;
    muhurtaStatus: string;
    muhurtaDisclosure: string;
      windows: Array<{
      windowId: string;
      entityRef: string;
      domain: string;
      windowKind: string;
      horizonScale: string;
      label: string;
      startDate: string;
      endDate: string;
      durationDays: number;
      qualificationStatus: 'qualified' | 'conditional';
      activationLadder: string;
    }>;
  } | null;
  westernMethodologicalBoundaries?: {
    sharedInfrastructure: string[];
    preservedWesternMechanisms: string[];
    nonImposedVedicMechanisms: string[];
    boundaryNote: string;
  } | null;
}

const dailyBriefCache = new Map<
  string,
  { headline: string; guidance: string; focusAction: string }
>();
const monthlyBriefCache = new Map<
  string,
  { headline: string; guidance: string; themeWatch: string }
>();

const DAILY_TRANSIT_TIMEOUT_MS = 3000;

async function generateCachedBriefs(params: {
  profileId: string;
  profileName: string;
  ascendantSign: string;
  moonSign: string;
  referenceDateIso: string;
  ladder: DashaProgressItem[];
  shifts: TransitAlignmentItem[];
  includeProse: boolean;
}): Promise<{
  dailyBrief: TimingRadarSnapshot['dailyBrief'];
  monthlyBrief: TimingRadarSnapshot['monthlyBrief'];
  proseSource: 'deterministic_template' | 'openrouter_cached';
}> {
  const todayISO = params.referenceDateIso;
  const monthISO = todayISO.slice(0, 7);
  const dailyKey = `${params.profileId}:${todayISO}`;
  const monthlyKey = `${params.profileId}:${monthISO}`;

  const md = params.ladder[0]?.lord || 'Current';
  const ad = params.ladder[1]?.lord || '';
  const pd = params.ladder[2]?.lord || '';
  const jup = params.shifts.find((s) => s.planet === 'Jupiter');
  const sat = params.shifts.find((s) => s.planet === 'Saturn');

  let daily = dailyBriefCache.get(dailyKey);
  let monthly = monthlyBriefCache.get(monthlyKey);
  let proseSource: 'deterministic_template' | 'openrouter_cached' =
    daily && monthly ? 'openrouter_cached' : 'deterministic_template';

  const openRouterRuntime = params.includeProse && (!daily || !monthly)
    ? await getResolvedOpenRouterRuntime().catch(() => null)
    : null;

  if (params.includeProse && openRouterRuntime?.apiKey && (!daily || !monthly)) {
    try {
      const transitSummary = params.shifts
        .map(
          (s) =>
            `${s.planet} in ${s.sign} (H${s.houseFromLagna} Lagna, H${s.houseFromMoon} Moon, SAV ${s.savBindus})`
        )
        .join('; ');

      const completion = await createOpenRouterCompletion({
        model: openRouterRuntime.utilityModel,
        jsonMode: true,
        temperature: 0.35,
        messages: [
          {
            role: 'user',
            content: `Create a calm, Oura-inspired Vedic Timing Radar brief for ${params.profileName} (${params.ascendantSign} Lagna, ${params.moonSign} Moon).
Active Dasha: ${md} MD -> ${ad} AD -> ${pd} PD.
Current Transits: ${transitSummary || 'Standard daily pacing'}.
Return crisp, non-fatalistic, deeply specific guidance (no mysticism clichés) strictly as JSON with keys:
dailyHeadline, dailyGuidance, dailyAction, monthlyHeadline, monthlyGuidance, monthlyWatch.`,
          },
        ],
      });

      const parsed = safeExtractJson<Record<string, string>>(completion.text, {});
      if (parsed.dailyHeadline && parsed.dailyGuidance) {
        daily = {
          headline: parsed.dailyHeadline,
          guidance: parsed.dailyGuidance,
          focusAction: parsed.dailyAction || 'Align high-priority decisions with clarity.',
        };
        dailyBriefCache.set(dailyKey, daily);
        proseSource = 'openrouter_cached';
      }
      if (parsed.monthlyHeadline && parsed.monthlyGuidance) {
        monthly = {
          headline: parsed.monthlyHeadline,
          guidance: parsed.monthlyGuidance,
          themeWatch: parsed.monthlyWatch || `${md}-${ad} cycle pacing`,
        };
        monthlyBriefCache.set(monthlyKey, monthly);
        proseSource = 'openrouter_cached';
      }
    } catch {
      // Deterministic template below
    }
  }

  return {
    proseSource,
    dailyBrief: {
      date: todayISO,
      headline: daily?.headline || `${md}${ad ? `–${ad}` : ''} Rhythm in ${params.moonSign} Moon`,
      guidance:
        daily?.guidance ||
        `This date activates your ${md} Mahadasha${ad ? ` and ${ad} Antardasha` : ''}${jup ? ` alongside Jupiter transiting your ${jup.houseFromLagna}th house (${jup.sign})` : ''}. Favor deliberate conversations and calm execution over rushed commitments.`,
      focusAction:
        daily?.focusAction ||
        `Channel ${pd || ad || md} focus toward one meaningful milestone.`,
    },
    monthlyBrief: {
      month: monthISO,
      headline: monthly?.headline || `Strategic Consolidation Under ${md}${ad ? `–${ad}` : ''}`,
      guidance:
        monthly?.guidance ||
        `Across ${monthISO}, ${params.ascendantSign} Lagna is paced by ${sat ? `Saturn in House ${sat.houseFromLagna}` : `${md} Mahadasha`} and ${jup ? `Jupiter in House ${jup.houseFromLagna}` : 'your active Antardasha'}. Build durable routines and review commitments with patience.`,
      themeWatch:
        monthly?.themeWatch ||
        `${params.ladder[1]?.daysRemaining ?? 30} days remaining in ${ad || md} sub-period`,
    },
  };
}

async function generateCachedWesternBriefs(params: {
  profileId: string;
  profileName: string;
  ascendantSign: string;
  moonSign: string;
  referenceDateIso: string;
  profectionSummary: string;
  progressedMoonSummary: string;
  saturnHouse: number;
  jupiterHouse: number;
  tightHitSummary: string;
  daysUntilNextProfection: number;
  includeProse: boolean;
}): Promise<{
  dailyBrief: TimingRadarSnapshot['dailyBrief'];
  monthlyBrief: TimingRadarSnapshot['monthlyBrief'];
  proseSource: 'deterministic_template' | 'openrouter_cached';
}> {
  const todayISO = params.referenceDateIso;
  const monthISO = todayISO.slice(0, 7);
  const dailyKey = `${params.profileId}:western:${todayISO}`;
  const monthlyKey = `${params.profileId}:western:${monthISO}`;

  let daily = dailyBriefCache.get(dailyKey);
  let monthly = monthlyBriefCache.get(monthlyKey);
  let proseSource: 'deterministic_template' | 'openrouter_cached' =
    daily && monthly ? 'openrouter_cached' : 'deterministic_template';

  const openRouterRuntime = params.includeProse && (!daily || !monthly)
    ? await getResolvedOpenRouterRuntime().catch(() => null)
    : null;

  if (params.includeProse && openRouterRuntime?.apiKey && (!daily || !monthly)) {
    try {
      const completion = await createOpenRouterCompletion({
        model: openRouterRuntime.utilityModel,
        jsonMode: true,
        temperature: 0.35,
        messages: [
          {
            role: 'user',
            content: `Create a calm, Oura-inspired Western Tropical Timing Radar brief for ${params.profileName} (${params.ascendantSign} Rising, ${params.moonSign} Moon).
Annual Profection: ${params.profectionSummary}.
Secondary Progressed Moon: ${params.progressedMoonSummary}.
Outer Transits: Saturn in H${params.saturnHouse}, Jupiter in H${params.jupiterHouse}. Tight hits: ${params.tightHitSummary || 'None exact today'}.
Use strictly Western Tropical terminology (NO Sanskrit/Vedic terms). Return crisp, non-fatalistic, deeply specific guidance strictly as JSON with keys:
dailyHeadline, dailyGuidance, dailyAction, monthlyHeadline, monthlyGuidance, monthlyWatch.`,
          },
        ],
      });

      const parsed = safeExtractJson<Record<string, string>>(completion.text, {});
      if (parsed.dailyHeadline && parsed.dailyGuidance) {
        daily = {
          headline: parsed.dailyHeadline,
          guidance: parsed.dailyGuidance,
          focusAction: parsed.dailyAction || 'Align high-priority decisions with clarity.',
        };
        dailyBriefCache.set(dailyKey, daily);
        proseSource = 'openrouter_cached';
      }
      if (parsed.monthlyHeadline && parsed.monthlyGuidance) {
        monthly = {
          headline: parsed.monthlyHeadline,
          guidance: parsed.monthlyGuidance,
          themeWatch: parsed.monthlyWatch || params.profectionSummary,
        };
        monthlyBriefCache.set(monthlyKey, monthly);
        proseSource = 'openrouter_cached';
      }
    } catch {
      // Deterministic template below
    }
  }

  return {
    proseSource,
    dailyBrief: {
      date: todayISO,
      headline: daily?.headline || `${params.profectionSummary} · ${params.progressedMoonSummary}`,
      guidance:
        daily?.guidance ||
        `Today weaves your ${params.profectionSummary} with Secondary Progressed Moon in ${params.progressedMoonSummary} and Jupiter transiting your ${params.jupiterHouse}th Placidus house. Favor calm follow-through and clear dialogue.`,
      focusAction:
        daily?.focusAction ||
        `Lean into one deliberate priority aligned with your ${params.profectionSummary} focus.`,
    },
    monthlyBrief: {
      month: monthISO,
      headline: monthly?.headline || `Steady Momentum Under ${params.profectionSummary}`,
      guidance:
        monthly?.guidance ||
        `Throughout ${monthISO}, ${params.ascendantSign} Rising balances Saturn transiting House ${params.saturnHouse} with Jupiter expanding House ${params.jupiterHouse}. Pace commitments with grounded discernment.`,
      themeWatch:
        monthly?.themeWatch ||
        `${params.daysUntilNextProfection} days until your next Annual Profection birthday shift`,
    },
  };
}

const WESTERN_METHODOLOGICAL_BOUNDARIES = {
  sharedInfrastructure: [
    'T01 normalized referenceDateIso UTC temporal boundary',
    'Canonical natal bridge cache & deriveIntelligenceChartVersion provenance',
    'Shared T01ToT08ProvenanceDisclosure structure (local_fallback vs live_ephemeris)',
    'EntityRef cross-surface deep-link anchors and non-predictive empiricalStatus=not_validated guard',
  ],
  preservedWesternMechanisms: [
    'Annual Profections (Hellenistic house rotation & Traditional Ruler)',
    'Secondary Progressions (day-for-a-year Progressed Moon)',
    'Solar Return (Tropical Sun exact return angle & ascendant)',
    'Placidus house transits and tight outer-planet aspects (<= 2.5 deg orb)',
  ],
  nonImposedVedicMechanisms: [
    'Vimshottari Dasha (Moon Nakshatra periods)',
    'Ashtakavarga BAV/SAV bindu scoring',
    'KP Cuspal Sub-Lords & Lahiri Sidereal Nakshatras',
  ],
  boundaryNote:
    'Western Tropical Timing Radar reuses shared T01 date normalization, canonical chartVersion/provenance disclosures, and EntityRef anchors while preserving Tropical Placidus Profections, Secondary Progressions, and Solar Returns.',
};

async function buildWesternTimingRadar(params: {
  profileId: string;
  profileName: string;
  chartJson: CompiledChartData;
  referenceDateIso: string;
  includeProse: boolean;
  natalBundle?: ChartIntelligenceNatalBundle | null;
  chartVersion?: string;
}): Promise<TimingRadarSnapshot> {
  const todayISO = params.referenceDateIso;
  const enriched = enrichCompiledChart(params.chartJson).chartJson;
  const w = enriched.western;
  const bridgeCaveats = params.natalBundle?.bridge.bridgeReport.caveats ?? [];

  if (!w) {
    return {
      mode: 'western',
      profileId: params.profileId,
      profileName: params.profileName,
      chartVersion: params.chartVersion,
      referenceDateIso: todayISO,
      ascendantSign: 'Aries',
      moonSign: 'Aries',
      dashaLadder: [],
      upcomingShift: null,
      transitsDate: todayISO,
      slowPlanetShifts: [],
      convergenceWindows: [],
      dailyBrief: {
        date: todayISO,
        headline: 'Tropical Timing Readiness',
        guidance: 'Recalculate or open your chart profile to populate Tropical angles and multi-clock timings.',
        focusAction: 'Review your birth details in Profiles.',
      },
      monthlyBrief: {
        month: todayISO.slice(0, 7),
        headline: 'Monthly Tropical Overview',
        guidance: 'Save your birth chart to view live Annual Profections, Progressed Moon, and outer transits.',
        themeWatch: 'Birth chart data required',
      },
      proseSource: 'deterministic_template',
      transitsAvailable: false,
      provenance: {
        ephemerisProvenance: 'unavailable',
        precisionClass: 'unavailable',
        providerSource: 'western_unavailable',
        inputLimited: true,
        inputLimitedReasons: Array.from(
          new Set([
            'Western chart coordinates unavailable on profile; open Profiles to recalculate.',
            ...bridgeCaveats,
          ])
        ),
        empiricalStatus: 'not_validated',
        canonicalEventProbability: null,
        compositeAuthorized: false,
        nonPredictiveNote: 'Deterministic Tropical multi-clock timing (non-predictive, uncalibrated).',
      },
      westernMethodologicalBoundaries: WESTERN_METHODOLOGICAL_BOUNDARIES,
    };
  }

  let westernTransits: WesternPlanetPosition[] = [];
  let transitsDate: string | null = todayISO;
  let transitsAvailable = false;
  let isLiveApi = false;

  const currentDayIso = new Date().toISOString().slice(0, 10);
  if (todayISO === currentDayIso && isAstrologyApiConfigured()) {
    let timerId: ReturnType<typeof setTimeout> | undefined;
    try {
      const gochar = await Promise.race([
        getOrFetchDailyTransits(),
        new Promise<null>((resolve) => {
          timerId = setTimeout(() => resolve(null), DAILY_TRANSIT_TIMEOUT_MS);
        }),
      ]);
      if (gochar && Array.isArray(gochar.westernPlanets) && gochar.westernPlanets.length > 0) {
        westernTransits = gochar.westernPlanets;
        transitsDate = gochar.transitDate;
        transitsAvailable = true;
        isLiveApi = true;
      }
    } catch {
      // Deterministic fallback below
    } finally {
      if (timerId !== undefined) clearTimeout(timerId);
    }
  }
  if (westernTransits.length === 0) {
    const siderealDaily = computeDeterministicSiderealPlanets(todayISO);
    westernTransits = computeWesternDailyTransits(siderealDaily, todayISO);
    transitsAvailable = true;
  }

  const snap = computeWesternTimingSnapshot({
    westernChart: w,
    birthDateISO: enriched.meta?.birthDate || '1990-01-01',
    birthTimeStr: enriched.meta?.birthTime || '12:00:00',
    timezoneOffsetHours: enriched.meta?.location?.timezoneOffset ?? 0,
    latitude: enriched.meta?.location?.latitude ?? 0,
    longitude: enriched.meta?.location?.longitude ?? 0,
    transitPlanets: westernTransits,
    nowDate: todayISO,
  });

  const ladder: DashaProgressItem[] = [
    {
      level: 'Annual Profection',
      entityRef: 'western_clock:annual_profection',
      lord: `H${snap.profection.profectedHouse} ${snap.profection.profectedSign} · Lord: ${snap.profection.lordOfYearTraditional}`,
      startDate: snap.profection.yearStartIso,
      endDate: snap.profection.yearEndIso,
      percentElapsed: snap.profection.percentElapsed,
      daysRemaining: snap.profection.daysLeft,
    },
    {
      level: 'Progressed Moon',
      entityRef: 'western_clock:progressed_moon',
      lord: `${snap.progressions.moon.sign} ${snap.progressions.moon.dms} (H${snap.progressions.moon.house})`,
      startDate: snap.progressions.moon.signStartIso,
      endDate: snap.progressions.moon.signEndIso,
      percentElapsed: snap.progressions.moon.percentElapsed,
      daysRemaining: snap.progressions.moon.daysLeft,
    },
    {
      level: 'Solar Return',
      entityRef: 'western_clock:solar_return',
      lord: `SR Asc ${snap.solarReturn.srAscendantSign} · Sun H${snap.solarReturn.srSunHouse}`,
      startDate: snap.solarReturn.yearStartIso,
      endDate: snap.solarReturn.yearEndIso,
      percentElapsed: snap.profection.percentElapsed,
      daysRemaining: snap.profection.daysLeft,
    },
  ];

  const ascSignIdx = Math.floor((w.angles.ascendant.longitude || 0) / 30) % 12;
  const nextProfHouse = (snap.profection.profectedHouse % 12) + 1;
  const nextProfSignIdx = (ascSignIdx + nextProfHouse - 1) % 12;
  const nextProfLord = WESTERN_TRADITIONAL_RULERS[nextProfSignIdx];

  const upcomingShift: TimingRadarSnapshot['upcomingShift'] = {
    type: 'Profection',
    fromLord: `H${snap.profection.profectedHouse} (${snap.profection.lordOfYearTraditional})`,
    toLord: `H${nextProfHouse} (${nextProfLord})`,
    transitionDate: snap.profection.yearEndIso,
  };

  const tropMoon = w.planets.find((p) => p.name === 'Moon');
  const tropMoonSignIdx = tropMoon?.signIndex ?? 0;
  const wantedOuter = new Set(['Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto', 'North Node']);

  const slowPlanetShifts: TransitAlignmentItem[] = snap.transits.outerPlanets
    .filter((tp) => wantedOuter.has(tp.planet))
    .map((tp) => {
      const signIdx = Math.max(0, SIGNS.indexOf(tp.sign as (typeof SIGNS)[number]));
      const houseFromMoon = ((signIdx - tropMoonSignIdx + 12) % 12) + 1;
      const tightHits = snap.transits.tightHitsToNatal.filter((h) => h.transitPlanet === tp.planet);
      const topHit = tightHits[0];

      let signal: 'supportive' | 'neutral' | 'intense' = 'neutral';
      let note = `Transiting Placidus House ${tp.natalHouse} (${tp.sign}).`;

      if (topHit) {
        const isHarmonious =
          topHit.aspect === 'Trine' ||
          topHit.aspect === 'Sextile' ||
          (topHit.aspect === 'Conjunction' && tp.planet === 'Jupiter');
        const isChallenging = topHit.aspect === 'Square' || topHit.aspect === 'Opposition';
        signal = isHarmonious
          ? 'supportive'
          : isChallenging
          ? 'intense'
          : tp.planet === 'Jupiter'
          ? 'supportive'
          : 'neutral';
        note = `${topHit.aspect} natal ${topHit.natalBody} (${topHit.orb.toFixed(1)}° orb) · House ${tp.natalHouse}.`;
      } else if (tp.planet === 'Jupiter') {
        signal = 'supportive';
        note = `Expanding Placidus House ${tp.natalHouse} themes in ${tp.sign}.`;
      } else if (tp.planet === 'Saturn') {
        signal = [1, 4, 7, 10].includes(tp.natalHouse) ? 'intense' : 'neutral';
        note = `Structuring & testing Placidus House ${tp.natalHouse} commitments.`;
      }

      return {
        entityRef: `western_transit:${tp.planet}`,
        planet: tp.planet,
        sign: tp.sign,
        dms: tp.dms,
        nakshatra: '',
        isRetrograde: tp.isRetrograde,
        houseFromLagna: tp.natalHouse,
        houseFromMoon,
        savBindus: 0,
        velocityStatus: tp.isRetrograde ? 'retrograde' : 'direct',
        signal,
        note,
      };
    });

  const jupTransit = slowPlanetShifts.find((s) => s.planet === 'Jupiter');
  const satTransit = slowPlanetShifts.find((s) => s.planet === 'Saturn');
  const baseMs = Date.parse(`${todayISO}T12:00:00Z`);
  const plus30 = new Date(baseMs + 30 * 86400 * 1000).toISOString().slice(0, 10);
  const plus90 = new Date(baseMs + 90 * 86400 * 1000).toISOString().slice(0, 10);
  const plus180 = new Date(baseMs + 180 * 86400 * 1000).toISOString().slice(0, 10);

  const tightHitSummary = snap.transits.tightHitsToNatal
    .slice(0, 2)
    .map((h) => `${h.transitPlanet} ${h.aspect} ${h.natalBody} (${h.orb.toFixed(1)}°)`)
    .join(', ');

  const convergenceWindows: ConvergenceWindow[] = [
    {
      entityRef: 'window:western_immediate_30d',
      windowId: 'western_immediate_30d',
      label: 'Immediate Horizon (Next 30 Days)',
      windowRange: `${todayISO} → ${plus30}`,
      focusDomain: `H${snap.profection.profectedHouse} Profection (${snap.profection.lordOfYearTraditional})`,
      intensity: jupTransit?.signal === 'supportive' ? 'Peak Alignment' : 'Steady Consolidation',
      drivers: tightHitSummary
        ? `Exact outer transits (${tightHitSummary}) activating your ${snap.profection.profectedSign} Profection year.`
        : `Jupiter in H${jupTransit?.houseFromLagna ?? '-'} (${jupTransit?.sign ?? ''}) supporting Lord of the Year ${snap.profection.lordOfYearTraditional}.`,
      qualificationStatus: 'conditional',
      empiricalStatus: 'not_validated',
    },
    {
      entityRef: 'window:western_profection_shift',
      windowId: 'western_profection_shift',
      label: `Next Profection Year: ${upcomingShift.toLord}`,
      windowRange: `Shifts ${snap.profection.yearEndIso}`,
      focusDomain: 'Solar Return & Birthday Cycle',
      intensity: satTransit?.signal === 'intense' ? 'Reflective Calibration' : 'Steady Consolidation',
      drivers: `Transitions from ${upcomingShift.fromLord} into ${upcomingShift.toLord} while Progressed Moon moves through ${snap.progressions.moon.sign}.`,
      qualificationStatus: 'conditional',
      empiricalStatus: 'not_validated',
    },
    {
      entityRef: 'window:western_outer_transit_90_180d',
      windowId: 'western_outer_transit_90_180d',
      label: 'Medium-Term Outer Transit Arc (90–180 Days)',
      windowRange: `${plus90} → ${plus180}`,
      focusDomain: 'Progressions + Outer Transits',
      intensity:
        snap.progressions.tightAspectsToNatal.length > 0 || jupTransit?.signal === 'supportive'
          ? 'Peak Alignment'
          : 'Steady Consolidation',
      drivers:
        snap.progressions.tightAspectsToNatal[0]
          ? `Progressed ${snap.progressions.tightAspectsToNatal[0].progressedBody} ${snap.progressions.tightAspectsToNatal[0].aspect} natal ${snap.progressions.tightAspectsToNatal[0].natalBody} paired with Saturn H${satTransit?.houseFromLagna ?? '-'}.`
          : `Jupiter H${jupTransit?.houseFromLagna ?? '-'} expansion balanced by Saturn H${satTransit?.houseFromLagna ?? '-'} discipline.`,
      qualificationStatus: 'conditional',
      empiricalStatus: 'not_validated',
    },
  ];

  const { dailyBrief, monthlyBrief, proseSource } = await generateCachedWesternBriefs({
    profileId: params.profileId,
    profileName: params.profileName,
    ascendantSign: w.angles.ascendant.sign,
    moonSign: tropMoon?.sign || 'Aries',
    referenceDateIso: todayISO,
    profectionSummary: `H${snap.profection.profectedHouse} ${snap.profection.profectedSign} (${snap.profection.lordOfYearTraditional})`,
    progressedMoonSummary: `${snap.progressions.moon.sign} (H${snap.progressions.moon.house})`,
    saturnHouse: satTransit?.houseFromLagna ?? 1,
    jupiterHouse: jupTransit?.houseFromLagna ?? 1,
    tightHitSummary,
    daysUntilNextProfection: snap.profection.daysLeft,
    includeProse: params.includeProse,
  });

  const inputLimitedReasons = Array.from(
    new Set([
      ...(isLiveApi ? [] : ['Using local deterministic ephemeris snapshot for Tropical outer transits.']),
      ...bridgeCaveats,
    ])
  );

  return {
    mode: 'western',
    profileId: params.profileId,
    profileName: params.profileName,
    chartVersion: params.chartVersion,
    referenceDateIso: todayISO,
    ascendantSign: w.angles.ascendant.sign,
    moonSign: tropMoon?.sign || 'Aries',
    dashaLadder: ladder,
    upcomingShift,
    transitsDate,
    slowPlanetShifts,
    convergenceWindows,
    dailyBrief,
    monthlyBrief,
    proseSource,
    transitsAvailable,
    provenance: {
      ephemerisProvenance: isLiveApi ? 'live_ephemeris' : 'local_fallback',
      precisionClass: isLiveApi ? 'provider_series_exact' : 'simplified_local_fallback',
      providerSource: isLiveApi ? 'daily_transits_api' : 'local_deterministic_ephemeris_fallback',
      inputLimited: inputLimitedReasons.length > 0,
      inputLimitedReasons,
      empiricalStatus: 'not_validated',
      canonicalEventProbability: null,
      compositeAuthorized: false,
      nonPredictiveNote: 'Deterministic Tropical multi-clock timing (non-predictive, uncalibrated).',
    },
    westernMethodologicalBoundaries: WESTERN_METHODOLOGICAL_BOUNDARIES,
  };
}

function buildBridgeInputFromRadarParams(params: {
  profileId: string;
  profileName: string;
  chartJson: CompiledChartData;
  profileMeta?: Partial<SavedProfileBridgeInput> | null;
}): SavedProfileBridgeInput {
  const meta = params.chartJson.meta;
  const pm = params.profileMeta;
  return {
    id: params.profileId,
    name: pm?.name || params.profileName,
    short_name: pm?.short_name ?? null,
    is_default: pm?.is_default ?? false,
    birth_date: pm?.birth_date || meta?.birthDate || '1990-01-01',
    birth_time: pm?.birth_time || meta?.birthTime || '12:00:00',
    birth_city: pm?.birth_city || meta?.location?.locationLabel?.split(',')[0]?.trim() || 'Unknown',
    birth_state: pm?.birth_state ?? null,
    birth_country: pm?.birth_country || 'India',
    latitude: Number(pm?.latitude ?? meta?.location?.latitude ?? 28.6139),
    longitude: Number(pm?.longitude ?? meta?.location?.longitude ?? 77.209),
    timezone_offset: Number(pm?.timezone_offset ?? meta?.location?.timezoneOffset ?? 5.5),
    is_activated: pm?.is_activated ?? true,
    updated_at: String(pm?.updated_at || 'v1'),
    chart_json: params.chartJson,
  };
}

/**
 * Pure deterministic projection of `TimingRadarSnapshot` from a unified
 * `ChartIntelligenceEngineResult` (`0` LLM calls). Used by both `/api/radar`
 * and cross-surface parity tests (`UI === Radar === Toolkit === Reports`).
 */
export function projectTimingRadarFromEngine(params: {
  engine: ChartIntelligenceEngineResult;
  profileName: string;
  transitsDate?: string | null;
}): Omit<TimingRadarSnapshot, 'dailyBrief' | 'monthlyBrief' | 'proseSource'> {
  const { engine } = params;
  const refDate = engine.targetDateIso;
  const refMs = Date.parse(`${refDate}T12:00:00.000Z`);

  const vedicPlanets = engine.compiledChart?.layerBMaster.frames.vedicLahiri.data?.planets ?? [];
  const asc = vedicPlanets.find((p) => String(p.name) === 'Ascendant');
  const moon = vedicPlanets.find((p) => String(p.name) === 'Moon');
  const ascSign = String(asc?.sign || engine.q03?.focusedConsumption.ascendantSign || 'Aries');
  const moonSign = String(moon?.sign || 'Aries');
  const ascSignIdx = Math.max(0, SIGNS.indexOf(ascSign as (typeof SIGNS)[number]));
  const moonSignIdx = Math.max(0, SIGNS.indexOf(moonSign as (typeof SIGNS)[number]));

  const LEVEL_DISPLAY: Record<string, DashaProgressItem['level']> = {
    mahadasha: 'Mahadasha',
    antardasha: 'Antardasha',
    pratyantardasha: 'Pratyantardasha',
    sookshma: 'Sookshma',
    prana: 'Prana',
  };

  const activeIntervals = engine.t02?.activeIntervals ?? engine.k09?.activeIntervals ?? [];
  const primaryLevels = new Set(['mahadasha', 'antardasha', 'pratyantardasha']);
  const dashaLadder: DashaProgressItem[] = activeIntervals
    .filter((iv) => primaryLevels.has(iv.hierarchyLevel))
    .map((iv) => {
      const endMs = Date.parse(iv.endUtcExclusive);
      const daysRemaining = Number.isFinite(endMs)
        ? Math.max(0, Math.ceil((endMs - refMs) / 86_400_000))
        : 0;
      const pct = Math.max(0, Math.min(100, Math.round((iv.progressFractionAtTarget ?? 0) * 100)));
      return {
        level: LEVEL_DISPLAY[iv.hierarchyLevel] || 'Mahadasha',
        entityRef: `period:${iv.hierarchyLevel}`,
        lord: String(iv.lord || 'Unknown'),
        startDate: iv.startUtc.slice(0, 10),
        endDate: iv.endUtcExclusive.slice(0, 10),
        percentElapsed: pct,
        daysRemaining,
      };
    });

  const nextPdTransition = (engine.k09?.transitions ?? []).find(
    (t) => t.hierarchyLevel === 'pratyantardasha' || t.hierarchyLevel === 'antardasha'
  );
  const upcomingShift: TimingRadarSnapshot['upcomingShift'] = nextPdTransition
    ? {
        type:
          nextPdTransition.hierarchyLevel === 'antardasha'
            ? 'Antardasha'
            : 'Pratyantardasha',
        fromLord: String(nextPdTransition.fromLord || dashaLadder[dashaLadder.length - 1]?.lord || ''),
        toLord: String(nextPdTransition.toLord || ''),
        transitionDate: nextPdTransition.transitionUtc.slice(0, 10),
      }
    : null;

  const wantedTransits = new Set(['Saturn', 'Jupiter', 'Rahu', 'Ketu', 'Sun', 'Mars']);
  const t03Bodies = engine.t03?.transitBodiesAtTarget ?? [];
  const bavList = engine.t03?.ashtakavargaBindings ?? [];
  const t03Contacts = engine.t03?.contacts ?? [];
  const t03Alignments = engine.t03?.periodAlignments ?? [];

  const slowPlanetShifts: TransitAlignmentItem[] = t03Bodies
    .filter((b) => wantedTransits.has(b.planet) && b.signIndex !== null)
    .map((b) => {
      const signIdx = b.signIndex!;
      const houseFromLagna = ((signIdx - ascSignIdx + 12) % 12) + 1;
      const houseFromMoon = ((signIdx - moonSignIdx + 12) % 12) + 1;
      const bavRec = bavList.find((x) => x.planet === b.planet);
      const savBindus = bavRec?.savTotalBindus ?? 28;
      const bavBindus = bavRec?.bavBindus ?? null;
      const activeContacts = t03Contacts.filter(
        (c) => c.transitingPlanet === b.planet && c.withinOrbAtTarget
      );
      const align = t03Alignments.find((a) => a.transitingPlanet === b.planet);

      let signal: 'supportive' | 'neutral' | 'intense' = 'neutral';
      if (b.planet === 'Jupiter' && [2, 5, 7, 9, 11].includes(houseFromMoon)) {
        signal = 'supportive';
      } else if (b.planet === 'Saturn' && [12, 1, 2, 8].includes(houseFromMoon)) {
        signal = 'intense';
      } else if (align?.alignmentTier === 'multi_layer_anchored') {
        signal = savBindus >= 28 ? 'supportive' : 'intense';
      } else if (savBindus >= 30) {
        signal = 'supportive';
      }

      const contactSummary =
        activeContacts.length > 0
          ? `Orb contact: ${activeContacts[0].natalTargetRef.replace(/^(planet|ascendant):/, '')} (${activeContacts[0].currentOrbOffsetDeg?.toFixed(1) ?? '—'}°)`
          : `${houseFromMoon}th from Moon · ${savBindus} SAV${bavBindus !== null ? ` (${bavBindus}/8 BAV)` : ''}`;

      return {
        entityRef: `transit:${b.planet}`,
        planet: b.planet,
        sign: b.signName || SIGNS[signIdx] || 'Aries',
        dms: b.degreeInSign !== null ? formatDMS(b.degreeInSign) : '—',
        nakshatra: b.nakshatra || '',
        isRetrograde: Boolean(b.isRetrograde),
        houseFromLagna,
        houseFromMoon,
        savBindus,
        bavBindus,
        velocityStatus: b.velocityStatus,
        signal,
        note: contactSummary,
      };
    });

  const t07Windows = engine.t07?.candidateWindows ?? [];
  const pursuitCalendar = engine.t07?.pursuitAlignmentPAIT.pursuitCalendar ?? [];
  const convergenceWindows: ConvergenceWindow[] =
    t07Windows.length > 0
      ? t07Windows.slice(0, 4).map((w) => ({
          entityRef: `window:${w.windowId}`,
          windowId: w.windowId,
          label: w.pathwayLabel,
          windowRange: `${w.startUtcIso.slice(0, 10)} → ${w.endUtcExclusiveIso.slice(0, 10)}`,
          focusDomain: `${w.domain.replace(/_/g, ' ')} · ${w.horizonScale}`,
          intensity:
            w.qualificationStatus === 'qualified'
              ? 'Peak Alignment'
              : w.fingerprint14D.residualConstraintsCount > 0
              ? 'Reflective Calibration'
              : 'Steady Consolidation',
          drivers: `${w.activationLadder.replace(/_/g, ' ')} · ${w.fingerprint14D.independentLineageCount} independent clock lineage(s)`,
          qualificationStatus: w.qualificationStatus,
          empiricalStatus: 'not_validated',
        }))
      : pursuitCalendar.slice(0, 3).map((entry) => ({
          label: entry.label,
          windowRange: `${entry.startUtcIso.slice(0, 10)} → ${entry.endUtcExclusiveIso.slice(0, 10)}`,
          focusDomain: entry.activePeriodStackSummary,
          intensity:
            entry.regime === 'supportive'
              ? 'Peak Alignment'
              : entry.regime === 'constrained'
              ? 'Reflective Calibration'
              : 'Steady Consolidation',
          drivers: entry.temporalOpportunityCostNote,
          qualificationStatus: 'input_limited',
          empiricalStatus: 'not_validated',
        }));

  const chartVersion = deriveIntelligenceChartVersion({
    natalCacheIdentityHash: engine.natalCacheIdentityHash,
    engineBundleVersion: engine.engineBundleVersion,
    profileUpdatedAt: engine.profileUpdatedAt,
  });

  const t06Mccd = engine.t06?.multiClockDossierMCCD;

  return {
    mode: 'vedic',
    profileId: engine.profileId,
    profileName: params.profileName,
    chartVersion,
    referenceDateIso: refDate,
    ascendantSign: ascSign,
    moonSign,
    dashaLadder,
    upcomingShift,
    transitsDate: params.transitsDate ?? refDate,
    slowPlanetShifts,
    convergenceWindows,
    transitsAvailable: Boolean(engine.t03 && engine.t03.ephemerisSeries.precisionClass !== 'unavailable'),
    provenance: engine.t01ToT08Provenance ?? undefined,
    t02Periods: engine.t02
      ? {
          conventionId: engine.t02.convention.conventionId,
          conventionDisplay: engine.t02.convention.displayLabel,
          yearLengthDays: engine.t02.convention.yearLengthDays,
          pac: engine.t02.periodAuthorityConcentrationPac,
          structuralSignatures: engine.t02.structuralSignatures
            .filter((s) => s.active)
            .slice(0, 6)
            .map((s) => ({ signatureId: s.signatureId, summary: s.summary })),
          structuralTurnoverSummary: engine.t02.structuralTurnover
            ? `J=${engine.t02.structuralTurnover.jaccardSimilarityJ.toFixed(2)} (Turnover U=${engine.t02.structuralTurnover.structuralTurnoverU.toFixed(2)})`
            : null,
          preservedConstraints: engine.t02.preservedResidualConstraints.slice(0, 5),
        }
      : null,
    t05Phases: (engine.t05?.emergentPhasesELPR ?? []).slice(0, 6).map((ph) => ({
      phaseId: ph.phaseId,
      entityRef: `phase:${ph.phaseId}`,
      title: ph.label || ph.archetype.replace(/_/g, ' '),
      phaseArchetype: ph.archetype,
      startDate: ph.startUtcIso.slice(0, 10),
      endDate: ph.endUtcExclusiveIso.slice(0, 10),
      spansMultipleDashas: ph.spansAcrossDashaBoundaries,
      splitsSingleDasha: ph.splitInsideSingleDasha,
      dominantDomains: ph.dominantDomains.map(String),
    })),
    t06Convergence: t06Mccd
      ? {
          verdict: t06Mccd.verdict,
          independentConfirmationAchieved: t06Mccd.independentConfirmationAchieved,
          rawSupportingMethodCount: t06Mccd.rawSupportingMethodCount,
          uniqueSupportingClockCount: t06Mccd.uniqueSupportingClockCount,
          uniqueSupportingLineageCount: t06Mccd.uniqueSupportingLineageCount,
          divergenceCount: engine.t06?.divergences.length ?? 0,
          wCoreInterval: t06Mccd.supportingWCoreTimeInterval
            ? {
                startDate: t06Mccd.supportingWCoreTimeInterval.startUtcIso.slice(0, 10),
                endDate: t06Mccd.supportingWCoreTimeInterval.endUtcExclusiveIso.slice(0, 10),
                durationHours: t06Mccd.supportingWCoreTimeInterval.durationHours,
              }
            : null,
          lomoSummary: t06Mccd.lomoSummary,
          locoSummary: t06Mccd.locoSummary,
        }
      : null,
    t07CandidateWindows: engine.t07
      ? {
          eprLadderLevel: engine.t07.eventPropositionEPR.ladderLevel,
          aprActionMode: engine.t07.actionPropositionAPR.actionMode,
          blockedPathwaysCount: engine.t07.blockedPathways.length,
          muhurtaStatus: engine.t07.muhurtaAssessment.status,
          muhurtaDisclosure: engine.t07.muhurtaAssessment.ephemerisPrecisionDisclosure,
          windows: t07Windows.slice(0, 6).map((w) => ({
            windowId: w.windowId,
            entityRef: `window:${w.windowId}`,
            domain: w.domain,
            windowKind: w.windowKind,
            horizonScale: w.horizonScale,
            label: w.pathwayLabel,
            startDate: w.startUtcIso.slice(0, 10),
            endDate: w.endUtcExclusiveIso.slice(0, 10),
            durationDays: w.durationDays,
            qualificationStatus: w.qualificationStatus,
            activationLadder: w.activationLadder,
          })),
        }
      : null,
  };
}

function scheduleRadarTemporalSnapshotUpsert(params: {
  engine: ChartIntelligenceEngineResult;
  projected: Omit<TimingRadarSnapshot, 'dailyBrief' | 'monthlyBrief' | 'proseSource'>;
  userId: string;
  variantKey: string;
}): void {
  const { engine, projected, userId, variantKey } = params;
  const temporalProj = projectChartIntelligenceSlice(engine, 'temporal', {
    houseFrame: 'whole_sign',
    laboratoryActive: false,
  });
  const domainsProj = projectChartIntelligenceSlice(engine, 'domains', {
    houseFrame: 'whole_sign',
    laboratoryActive: false,
  });
  const overviewTiming = projectOverviewTimingOverlay(engine);

  scheduleBackgroundTask(() =>
    upsertTemporalSnapshotToSupabase({
      profileId: engine.profileId,
      userId,
      natalCacheIdentityHash: engine.natalCacheIdentityHash,
      targetDateIso: engine.targetDateIso,
      houseFrame: 'whole_sign',
      transitVariantKey: variantKey,
      temporalSlice: {
        epistemic: temporalProj.epistemic,
        data: temporalProj.data,
      },
      domainsSlice: {
        epistemic: domainsProj.epistemic,
        data: domainsProj.data,
      },
      overviewTiming,
      timingRadar: projected as unknown as Record<string, unknown>,
    })
  );
}

async function finalizeRadarResponse(params: {
  projected: Omit<TimingRadarSnapshot, 'dailyBrief' | 'monthlyBrief' | 'proseSource'>;
  profileId: string;
  profileName: string;
  referenceDateIso: string;
  includeProse: boolean;
}): Promise<TimingRadarSnapshot> {
  const { projected } = params;
  const { dailyBrief, monthlyBrief, proseSource } = await generateCachedBriefs({
    profileId: params.profileId,
    profileName: params.profileName,
    ascendantSign: projected.ascendantSign,
    moonSign: projected.moonSign,
    referenceDateIso: params.referenceDateIso,
    ladder: projected.dashaLadder,
    shifts: projected.slowPlanetShifts,
    includeProse: params.includeProse,
  });

  return {
    ...projected,
    profileName: params.profileName,
    dailyBrief,
    monthlyBrief,
    proseSource,
  };
}

export async function buildTimingRadarForProfile(params: {
  profileId: string;
  profileName: string;
  chartJson?: CompiledChartData | null;
  userId?: string;
  loadFallbackChartJson?: () => Promise<CompiledChartData | null>;
  mode?: 'vedic' | 'western';
  profileMeta?: Partial<SavedProfileBridgeInput> | null;
  referenceDateIso?: string;
  includeProse?: boolean;
}): Promise<TimingRadarSnapshot> {
  const referenceDateIso = normalizeTargetDateIso(params.referenceDateIso);
  const includeProse = params.includeProse === true;
  const profileUpdatedAt = String(params.profileMeta?.updated_at || '');
  const bundleVersion = CHART_INTELLIGENCE_BUNDLE_VERSION;
  const revisions =
    params.profileMeta || params.chartJson
      ? computeProfileAnalyticalRevisions({
          birth_date: params.profileMeta?.birth_date ?? '',
          birth_time: params.profileMeta?.birth_time ?? '',
          latitude: params.profileMeta?.latitude ?? null,
          longitude: params.profileMeta?.longitude ?? null,
          timezone_offset: params.profileMeta?.timezone_offset ?? null,
          is_activated: params.profileMeta?.is_activated ?? false,
          chart_json: params.chartJson ?? null,
        })
      : null;
  const freshnessExpectation = revisions
    ? {
        profileUpdatedAt,
        birthInputRevision: revisions.birthInputRevision,
        chartInputRevision: revisions.chartInputRevision,
      }
    : profileUpdatedAt;

  const ensureFallbackChartJson = async (): Promise<CompiledChartData> => {
    const resolved =
      params.chartJson ?? (params.loadFallbackChartJson ? await params.loadFallbackChartJson() : null);
    if (!resolved) {
      throw new Error('MISSING_CHART_FALLBACK: Profile chart_json is unavailable for Timing Radar.');
    }
    return resolved;
  };

  if (params.mode === 'western') {
    const chartJson = await ensureFallbackChartJson();
    const bridgeInput = buildBridgeInputFromRadarParams({
      profileId: params.profileId,
      profileName: params.profileName,
      chartJson,
      profileMeta: params.profileMeta,
    });
    const westernRevisions = computeProfileAnalyticalRevisions(bridgeInput);
    let natalBundle = getCachedNatalBundle(
      bridgeInput.id,
      profileUpdatedAt,
      bundleVersion,
      westernRevisions
    );
    if (natalBundle?.isCoreRehydrated) natalBundle = null;
    if (!natalBundle) {
      if (process.env.CLOUDFLARE_WORKER === '1') {
        if (params.userId) {
          scheduleBackgroundTask(async () => {
            await enqueueProfilePreparationJob({
              profileId: params.profileId,
              userId: params.userId!,
              profileUpdatedAt,
              bundleVersion,
            });
          });
        }
        const pendingErr = new Error(
          'SNAPSHOT_PENDING: Chart intelligence snapshot is being prepared.'
        ) as Error & { code?: string };
        pendingErr.code = 'SNAPSHOT_PENDING';
        throw pendingErr;
      }
      natalBundle = runChartIntelligenceNatalPipeline(bridgeInput);
      setCachedNatalBundle(natalBundle);
    }
    const canonicalChartVersion = deriveIntelligenceChartVersion({
      natalCacheIdentityHash: natalBundle.natalCacheIdentityHash,
      engineBundleVersion: natalBundle.engineBundleVersion,
      profileUpdatedAt: natalBundle.profileUpdatedAt,
    });
    return buildWesternTimingRadar({
      profileId: params.profileId,
      profileName: params.profileName,
      chartJson,
      referenceDateIso,
      includeProse,
      natalBundle,
      chartVersion: canonicalChartVersion,
    });
  }

  let suppliedDailyPlanets: PlanetPosition[] | null = null;
  let suppliedProviderSource: string | null = null;
  let transitsDate: string | null = referenceDateIso;
  let variantKey = 'deterministic_local';

  const currentDayIso = new Date().toISOString().slice(0, 10);
  if (referenceDateIso === currentDayIso && isAstrologyApiConfigured()) {
    let timerId: ReturnType<typeof setTimeout> | undefined;
    try {
      const gochar = await Promise.race([
        getOrFetchDailyTransits(),
        new Promise<null>((resolve) => {
          timerId = setTimeout(() => resolve(null), DAILY_TRANSIT_TIMEOUT_MS);
        }),
      ]);
      if (gochar?.planets && gochar.planets.length > 0) {
        suppliedDailyPlanets = gochar.planets;
        transitsDate = gochar.transitDate || referenceDateIso;
        suppliedProviderSource = `daily_transits_${transitsDate}`;
        variantKey = `daily_api_${transitsDate}`;
      }
    } catch {
      // Deterministic local ephemeris fallback cleanly preserves provenance
    } finally {
      if (timerId !== undefined) clearTimeout(timerId);
    }
  }

  // Tier 1: Warm isolate memory lookup (via cached NatalBundle or cached NatalTemporalCore)
  const memNatal = getCachedNatalBundle(params.profileId, profileUpdatedAt, bundleVersion, revisions);
  const memCore = memNatal
    ? null
    : getCachedNatalTemporalCore(params.profileId, profileUpdatedAt, bundleVersion, revisions);
  const memNatalHash = memNatal?.natalCacheIdentityHash ?? memCore?.natalCacheIdentityHash ?? '';

  if (memNatalHash) {
    const cachedEngine = getCachedTemporalResult(memNatalHash, referenceDateIso, variantKey);
    if (cachedEngine) {
      const projected = projectTimingRadarFromEngine({
        engine: cachedEngine,
        profileName: params.profileName,
        transitsDate,
      });
      return finalizeRadarResponse({
        projected,
        profileId: params.profileId,
        profileName: params.profileName,
        referenceDateIso,
        includeProse,
      });
    }
  }

  // Tier 2: Column-selected Supabase temporal cache (`profile_temporal_snapshots.timing_radar_json`)
  if (params.userId) {
    const header = memNatalHash
      ? null
      : await loadSnapshotMetaHeader(params.profileId, params.userId, freshnessExpectation);
    const activeHash = memNatalHash || header?.natalCacheIdentityHash || '';

    if (activeHash) {
      const cachedRow = await loadTemporalSnapshotColumns({
        profileId: params.profileId,
        userId: params.userId,
        profileUpdatedAt: freshnessExpectation,
        natalCacheIdentityHash: activeHash,
        targetDateIso: referenceDateIso,
        houseFrame: 'whole_sign',
        transitVariantKey: variantKey,
        selectTimingRadar: true,
      });
      if (cachedRow?.timingRadar && typeof cachedRow.timingRadar === 'object') {
        const projected = cachedRow.timingRadar as Omit<
          TimingRadarSnapshot,
          'dailyBrief' | 'monthlyBrief' | 'proseSource'
        >;
        return finalizeRadarResponse({
          projected,
          profileId: params.profileId,
          profileName: params.profileName,
          referenceDateIso,
          includeProse,
        });
      }
    }

    // Tier 3: Compact NatalTemporalCore (< 250 KB) -> runTemporalStageFromCore (0 Natal calls, 0 chart_json fetch)
    const coreRes = memCore
      ? { core: memCore }
      : await loadNatalTemporalCoreSelectively(
          params.profileId,
          params.userId,
          freshnessExpectation
        );
    if (coreRes?.core) {
      const engine = runTemporalStageFromCore(coreRes.core, {
        targetDateIso: referenceDateIso,
        suppliedDailyPlanets,
        suppliedProviderSource,
      });
      setCachedTemporalResult(engine, variantKey);
      const projected = projectTimingRadarFromEngine({
        engine,
        profileName: params.profileName,
        transitsDate,
      });
      scheduleRadarTemporalSnapshotUpsert({
        engine,
        projected,
        userId: params.userId,
        variantKey,
      });
      return finalizeRadarResponse({
        projected,
        profileId: params.profileId,
        profileName: params.profileName,
        referenceDateIso,
        includeProse,
      });
    }
  }

  // Tier 4: Full Natal fallback ONLY if snapshot & NatalTemporalCore do not exist yet
  let natalBundle = memNatal;
  if (!natalBundle) {
    if (process.env.CLOUDFLARE_WORKER === '1') {
      if (params.userId) {
        scheduleBackgroundTask(async () => {
          await enqueueProfilePreparationJob({
            profileId: params.profileId,
            userId: params.userId!,
            profileUpdatedAt,
            bundleVersion,
          });
        });
      }
      const pendingErr = new Error(
        'SNAPSHOT_PENDING: Chart intelligence snapshot is being prepared.'
      ) as Error & { code?: string };
      pendingErr.code = 'SNAPSHOT_PENDING';
      throw pendingErr;
    }
    const chartJson = await ensureFallbackChartJson();
    const bridgeInput = buildBridgeInputFromRadarParams({
      profileId: params.profileId,
      profileName: params.profileName,
      chartJson,
      profileMeta: params.profileMeta,
    });
    natalBundle = runChartIntelligenceNatalPipeline(bridgeInput);
    setCachedNatalBundle(natalBundle);
  }

  let engine = getCachedTemporalResult(
    natalBundle.natalCacheIdentityHash,
    referenceDateIso,
    variantKey
  );
  if (!engine) {
    engine = runChartIntelligenceTemporalStage(natalBundle, {
      targetDateIso: referenceDateIso,
      suppliedDailyPlanets,
      suppliedProviderSource,
    });
    setCachedTemporalResult(engine, variantKey);
  }

  const projected = projectTimingRadarFromEngine({
    engine,
    profileName: params.profileName,
    transitsDate,
  });

  if (params.userId) {
    scheduleRadarTemporalSnapshotUpsert({
      engine,
      projected,
      userId: params.userId,
      variantKey,
    });
  }

  return finalizeRadarResponse({
    projected,
    profileId: params.profileId,
    profileName: params.profileName,
    referenceDateIso,
    includeProse,
  });
}
