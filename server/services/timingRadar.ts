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
  resolveProfileAnalyticalUpdatedAt,
  runChartIntelligenceNatalPipeline,
  runChartIntelligenceTemporalStage,
  runTemporalStageFromCore,
  setCachedNatalBundle,
  setCachedTemporalResult,
  type ChartIntelligenceEngineResult,
  type ChartIntelligenceNatalBundle,
  type SavedProfileBridgeInput,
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
import {
  projectTimingRadarFromEngine,
  type ConvergenceWindow,
  type DashaProgressItem,
  type TimingRadarSnapshot,
  type TransitAlignmentItem,
} from './timingRadarProjection';

export {
  projectTimingRadarFromEngine,
  type ConvergenceWindow,
  type DashaProgressItem,
  type TimingRadarSnapshot,
  type TransitAlignmentItem,
};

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
  return {
    id: params.profileId,
    name: params.profileName,
    short_name: params.profileMeta?.short_name ?? null,
    is_default: params.profileMeta?.is_default ?? false,
    birth_date: params.profileMeta?.birth_date ?? meta?.birthDate ?? '',
    birth_time: params.profileMeta?.birth_time ?? meta?.birthTime ?? '',
    birth_city: params.profileMeta?.birth_city ?? meta?.location?.locationLabel ?? '',
    birth_state: params.profileMeta?.birth_state ?? null,
    birth_country: params.profileMeta?.birth_country ?? '',
    latitude: params.profileMeta?.latitude ?? meta?.location?.latitude ?? null,
    longitude: params.profileMeta?.longitude ?? meta?.location?.longitude ?? null,
    timezone_offset: params.profileMeta?.timezone_offset ?? meta?.location?.timezoneOffset ?? null,
    is_activated: params.profileMeta?.is_activated ?? true,
    updated_at: params.profileMeta?.updated_at ?? null,
    analytical_updated_at: params.profileMeta?.analytical_updated_at ?? null,
    chart_json: params.chartJson,
    canonical_layer_a_json: params.profileMeta?.canonical_layer_a_json ?? null,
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
  const profileUpdatedAt = resolveProfileAnalyticalUpdatedAt(params.profileMeta);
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
          updated_at: params.profileMeta?.updated_at ?? null,
          analytical_updated_at: params.profileMeta?.analytical_updated_at ?? null,
          chart_json: params.chartJson ?? null,
          canonical_layer_a_json: params.profileMeta?.canonical_layer_a_json ?? null,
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
