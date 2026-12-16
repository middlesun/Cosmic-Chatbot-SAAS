/**
 * Time Tracker — Deterministic Prototype Data & Multi-Horizon Synthesizer (Checkpoint 1)
 *
 * Pure browser-safe TypeScript (zero `node:*` imports).
 * Combines verified preview natal chart geometry (`SAMPLE_PREVIEW_CHART_JSON`),
 * verified Vimshottari Dasha timelines (`lib/vimshottariHelpers.ts`), and real
 * NOAA/Meeus intraday astronomy + sidereal planetary transits (`intradayAstronomy.ts`).
 *
 * Epistemic invariants strictly enforced:
 * - compositeAuthorized: false (no single scalar luck/day score)
 * - canonicalEventProbability: null (no % event predictions)
 * - I01 Non-Subtraction: Support (T_S) and Constraint (T_C) remain separate channels
 */

import type {
  ConfidenceTier,
  ConvergenceBracket,
  DashaSpanBand,
  DomainStructuralState,
  DomainTimingEvaluation,
  HorizonTimelineDataset,
  IntentLensDefinition,
  IntradayDayBundle,
  IntradayLocationPreset,
  SignalBandLabel,
  ConstraintBandLabel,
  TimeTrackerDomainId,
  TimeTrackerHorizonId,
  TimelineCatalystSpike,
  TimelineMomentSlice,
  TransitRibbonTrack,
  WeekStripDaySummary,
} from '../../../lib/timeTrackerTypes';
import {
  extractPlanetDashaInsight,
  resolveDashaAtDate,
  type ChartJsonLike,
} from '../../../lib/vimshottariHelpers';
import { SAMPLE_PREVIEW_CHART_JSON } from '../../../lib/previewSampleChart';
import {
  circularDeltaDeg,
  computeIntradayDayBundle,
  computeSiderealPlanetsAtUtcMs,
  localDateTimeToUtcMs,
  resolveIanaDateTimeParts,
  shiftLocalDateIso,
  VEDIC_SIGNS,
} from '../../../server/services/timeTracker/intradayAstronomy';

export interface TimeTrackerFixtureOption {
  id: 'aarav';
  label: string;
  subtitle: string;
  birthSummary: string;
  chart: ChartJsonLike & {
    ashtakavarga?: { sarva?: number[]; bhinna?: Record<string, number[]> };
  };
}

export const TIME_TRACKER_FIXTURES: TimeTrackerFixtureOption[] = [
  {
    id: 'aarav',
    label: 'Aarav Mehta (Preview Sample)',
    subtitle: 'Virgo Lagna · Hasta Moon · Preview Workspace',
    birthSummary: '14 Aug 1992 · 09:15 IST · Mumbai, India',
    chart: SAMPLE_PREVIEW_CHART_JSON as unknown as TimeTrackerFixtureOption['chart'],
  },
];

export const LOCATION_PRESETS: IntradayLocationPreset[] = [
  {
    id: 'london',
    label: 'London, United Kingdom',
    city: 'London',
    country: 'United Kingdom',
    latitude: 51.5074,
    longitude: -0.1278,
    ianaTimezone: 'Europe/London',
  },
  {
    id: 'bengaluru',
    label: 'Bengaluru, India',
    city: 'Bengaluru',
    country: 'India',
    latitude: 12.9716,
    longitude: 77.5946,
    ianaTimezone: 'Asia/Kolkata',
  },
  {
    id: 'new_york',
    label: 'New York, United States',
    city: 'New York',
    country: 'United States',
    latitude: 40.7128,
    longitude: -74.006,
    ianaTimezone: 'America/New_York',
  },
  {
    id: 'tromso',
    label: 'Tromsø, Norway (Polar Boundary Test)',
    city: 'Tromsø',
    country: 'Norway',
    latitude: 69.6492,
    longitude: 18.9553,
    ianaTimezone: 'Europe/Oslo',
  },
];

export interface DomainDefinitionMeta {
  id: TimeTrackerDomainId;
  label: string;
  shortLabel: string;
  isPrimary: boolean;
  governedHouses: number[];
  karakas: string[];
  plainFocus: string;
}

export const DOMAIN_DEFINITIONS: DomainDefinitionMeta[] = [
  {
    id: 'career',
    label: 'Career & Purpose',
    shortLabel: 'Career',
    isPrimary: true,
    governedHouses: [10, 6, 1, 11],
    karakas: ['Sun', 'Saturn', 'Mercury'],
    plainFocus: 'Work direction, visibility, authority & public effort',
  },
  {
    id: 'wealth',
    label: 'Wealth & Finances',
    shortLabel: 'Finances',
    isPrimary: true,
    governedHouses: [2, 11, 5, 9],
    karakas: ['Jupiter', 'Venus', 'Mercury'],
    plainFocus: 'Cash flow, commitments, savings & resource stewardship',
  },
  {
    id: 'relationships',
    label: 'Love & Relationships',
    shortLabel: 'Relationships',
    isPrimary: true,
    governedHouses: [7, 5, 11, 4],
    karakas: ['Venus', 'Moon', 'Jupiter'],
    plainFocus: 'Partnerships, dialogue, emotional warmth & mutual trust',
  },
  {
    id: 'wellbeing',
    label: 'Mind & Wellbeing',
    shortLabel: 'Wellbeing',
    isPrimary: true,
    governedHouses: [1, 4, 6, 8, 12],
    karakas: ['Moon', 'Sun', 'Mars'],
    plainFocus: 'Mental bandwidth, vitality, pacing & restorative capacity',
  },
  {
    id: 'learning',
    label: 'Study & Craft',
    shortLabel: 'Learning',
    isPrimary: false,
    governedHouses: [4, 5, 9, 3],
    karakas: ['Mercury', 'Jupiter'],
    plainFocus: 'Research, deep study, technical mastery & mentoring',
  },
  {
    id: 'home',
    label: 'Home & Roots',
    shortLabel: 'Home',
    isPrimary: false,
    governedHouses: [4, 2, 12],
    karakas: ['Moon', 'Venus', 'Mars'],
    plainFocus: 'Family cadence, domestic stability & living environment',
  },
  {
    id: 'creativity',
    label: 'Creativity & Initiative',
    shortLabel: 'Initiative',
    isPrimary: false,
    governedHouses: [3, 5, 1],
    karakas: ['Venus', 'Mercury', 'Mars'],
    plainFocus: 'Creative expression, writing, courageous launches & outreach',
  },
  {
    id: 'service',
    label: 'Operations & Logistics',
    shortLabel: 'Logistics',
    isPrimary: false,
    governedHouses: [6, 3, 10],
    karakas: ['Saturn', 'Mars', 'Mercury'],
    plainFocus: 'Routine execution, legal diligence, problem-solving & contracts',
  },
  {
    id: 'spiritual',
    label: 'Perspective & Inner Quiet',
    shortLabel: 'Reflection',
    isPrimary: false,
    governedHouses: [9, 12, 8],
    karakas: ['Jupiter', 'Ketu', 'Moon'],
    plainFocus: 'Contemplation, ethics, travel perspective & release',
  },
];

export const INTENT_LENSES: IntentLensDefinition[] = [
  {
    id: 'all',
    label: 'All Areas',
    relevantDomains: ['career', 'wealth', 'relationships', 'wellbeing'],
    relevantHouses: [1, 2, 4, 5, 7, 10, 11],
    plainFocus: 'Balanced view across daily priorities and background cycles.',
  },
  {
    id: 'job',
    label: 'Finding a Job',
    relevantDomains: ['career', 'service', 'wealth'],
    relevantHouses: [10, 6, 11, 2],
    plainFocus: 'Focuses on 6th/10th/11th house traction, interviews & steady openings.',
  },
  {
    id: 'business',
    label: 'Business & Launch',
    relevantDomains: ['career', 'wealth', 'creativity'],
    relevantHouses: [10, 11, 7, 3],
    plainFocus: 'Highlights initiative, partner alignment & avoiding friction windows.',
  },
  {
    id: 'marriage',
    label: 'Marriage & Love',
    relevantDomains: ['relationships', 'home', 'wellbeing'],
    relevantHouses: [7, 5, 4, 2],
    plainFocus: 'Tracks Venus/Moon harmony, 7th-house transits & relational clarity.',
  },
  {
    id: 'money',
    label: 'Money & Finances',
    relevantDomains: ['wealth', 'career', 'service'],
    relevantHouses: [2, 11, 5, 9],
    plainFocus: 'Separates resource inflow cues from overextension or constraint periods.',
  },
  {
    id: 'conversations',
    label: 'Important Conversations',
    relevantDomains: ['relationships', 'creativity', 'career'],
    relevantHouses: [2, 3, 7, 10],
    plainFocus: 'Monitors Mercury, Moon clarity & Hora timing for measured dialogue.',
  },
  {
    id: 'legal',
    label: 'Legal & Contracts',
    relevantDomains: ['service', 'wealth', 'career'],
    relevantHouses: [6, 7, 9, 12],
    plainFocus: 'Surfaces 6th/9th house diligence and Rahu Kaal caution windows.',
  },
  {
    id: 'travel',
    label: 'Travel & Relocation',
    relevantDomains: ['home', 'spiritual', 'learning'],
    relevantHouses: [3, 9, 12, 4],
    plainFocus: 'Highlights 3rd/9th/12th movement corridors and transit pacing.',
  },
  {
    id: 'difficult_phase',
    label: 'Navigating a Tough Phase',
    relevantDomains: ['wellbeing', 'spiritual', 'service'],
    relevantHouses: [1, 6, 8, 12],
    plainFocus: 'Emphasizes grounding, restorative buffers & separating pressure from panic.',
  },
];

const VIMSHOTTARI_SEQ = ['Ketu', 'Venus', 'Sun', 'Moon', 'Mars', 'Rahu', 'Jupiter', 'Saturn', 'Mercury'] as const;
const VIMSHOTTARI_YEARS: Record<string, number> = {
  Ketu: 7,
  Venus: 20,
  Sun: 6,
  Moon: 10,
  Mars: 7,
  Rahu: 18,
  Jupiter: 16,
  Saturn: 19,
  Mercury: 17,
};

function deriveSookshmaPrana(
  pdLord: string,
  pdStartIso: string,
  pdEndIso: string,
  utcMs: number
): { sd: string; pr: string } {
  const sMs = Date.parse(`${pdStartIso}T00:00:00.000Z`);
  const eMs = Date.parse(`${pdEndIso}T00:00:00.000Z`);
  if (!Number.isFinite(sMs) || !Number.isFinite(eMs) || eMs <= sMs) {
    return { sd: pdLord, pr: pdLord };
  }
  const pdSpan = eMs - sMs;
  const startIdx = Math.max(0, VIMSHOTTARI_SEQ.indexOf(pdLord as (typeof VIMSHOTTARI_SEQ)[number]));
  let cursor = sMs;
  let sdLord = pdLord;
  let sdStart = sMs;
  let sdSpan = pdSpan / 9;

  for (let i = 0; i < 9; i++) {
    const l = VIMSHOTTARI_SEQ[(startIdx + i) % 9];
    const dur = (VIMSHOTTARI_YEARS[l] / 120) * pdSpan;
    if (utcMs <= cursor + dur || i === 8) {
      sdLord = l;
      sdStart = cursor;
      sdSpan = dur;
      break;
    }
    cursor += dur;
  }

  const sdIdx = Math.max(0, VIMSHOTTARI_SEQ.indexOf(sdLord as (typeof VIMSHOTTARI_SEQ)[number]));
  let prCursor = sdStart;
  let prLord = sdLord;
  for (let i = 0; i < 9; i++) {
    const l = VIMSHOTTARI_SEQ[(sdIdx + i) % 9];
    const dur = (VIMSHOTTARI_YEARS[l] / 120) * sdSpan;
    if (utcMs <= prCursor + dur || i === 8) {
      prLord = l;
      break;
    }
    prCursor += dur;
  }

  return { sd: sdLord, pr: prLord };
}

function getNatalMeta(chart: TimeTrackerFixtureOption['chart']) {
  const planets = Array.isArray(chart.planets) ? chart.planets : [];
  const asc = planets.find((p) => p.name === 'Ascendant');
  const moon = planets.find((p) => p.name === 'Moon');
  const ascSignIndex =
    typeof asc?.signIndex === 'number'
      ? asc.signIndex
      : Math.max(0, VEDIC_SIGNS.indexOf((asc?.sign || 'Scorpio') as (typeof VEDIC_SIGNS)[number]));
  const moonSignIndex =
    typeof moon?.signIndex === 'number'
      ? moon.signIndex
      : Math.max(0, VEDIC_SIGNS.indexOf((moon?.sign || 'Taurus') as (typeof VEDIC_SIGNS)[number]));
  const natalByPlanet = new Map(planets.map((p) => [p.name, p]));
  const sarva: number[] = Array.isArray(chart.ashtakavarga?.sarva) && chart.ashtakavarga!.sarva.length === 12
    ? chart.ashtakavarga!.sarva
    : new Array(12).fill(28);
  const bhinna = chart.ashtakavarga?.bhinna ?? {};
  return { ascSignIndex, moonSignIndex, natalByPlanet, sarva, bhinna };
}

function bandFromSupportPct(pct: number): SignalBandLabel {
  if (pct >= 74) return 'Strong';
  if (pct >= 52) return 'Elevated';
  if (pct >= 30) return 'Moderate';
  return 'Quiet';
}

function bandFromConstraintPct(pct: number): ConstraintBandLabel {
  if (pct >= 72) return 'Heavy';
  if (pct >= 50) return 'Elevated';
  if (pct >= 28) return 'Watchful';
  return 'Minimal';
}

function classifyDualChannelState(
  supportPct: number,
  constraintPct: number
): DomainStructuralState {
  if (supportPct >= 52 && constraintPct >= 50) return 'Contested';
  if (supportPct >= 55 && constraintPct < 50) return 'Core Activated';
  if (supportPct >= 30 || constraintPct >= 36) return 'Conditional';
  return 'Dormant';
}

const SOFT_PLANETS = new Set(['Jupiter', 'Venus', 'Moon', 'Mercury']);
const CHALLENGING_HOUSES = new Set([6, 8, 12]);
const SUPPORTIVE_HOUSES = new Set([1, 2, 4, 5, 7, 9, 10, 11]);

/**
 * Evaluates all 9 domains qualitatively at an instant without subtracting Support - Constraint.
 */
function evaluateDomainsAtInstant(params: {
  chart: TimeTrackerFixtureOption['chart'];
  transitPlanets: ReturnType<typeof computeSiderealPlanetsAtUtcMs>;
  dashaStack: { md: string; ad: string; pd: string };
  activeHoraLord: string | null;
  activeKalaWarning: string | null;
}): {
  domainSnapshots: Record<TimeTrackerDomainId, DomainTimingEvaluation>;
  overallSupportPct: number;
  overallConstraintPct: number;
  overallState: DomainStructuralState;
  exactContacts: string[];
} {
  const { chart, transitPlanets, dashaStack, activeHoraLord, activeKalaWarning } = params;
  const { ascSignIndex, moonSignIndex, natalByPlanet, sarva, bhinna } = getNatalMeta(chart);

  const mdInsight = extractPlanetDashaInsight(dashaStack.md, chart);
  const adInsight = extractPlanetDashaInsight(dashaStack.ad, chart);
  const pdInsight = extractPlanetDashaInsight(dashaStack.pd, chart);

  const exactContacts: string[] = [];
  const transitHouseMap = new Map<string, number>();
  const transitMoonHouseMap = new Map<string, number>();

  for (const tp of transitPlanets) {
    const hLagna = ((tp.signIndex - ascSignIndex + 12) % 12) + 1;
    const hMoon = ((tp.signIndex - moonSignIndex + 12) % 12) + 1;
    transitHouseMap.set(tp.name, hLagna);
    transitMoonHouseMap.set(tp.name, hMoon);

    const np = natalByPlanet.get(tp.name);
    if (np && typeof np.longitude === 'number') {
      const orb = Math.abs(circularDeltaDeg(tp.longitude, np.longitude));
      if (orb <= 3.0) {
        exactContacts.push(
          `Transit ${tp.name} over natal ${tp.name} (${orb.toFixed(1)}° orb · TNI11)`
        );
      }
    }
    // Check tight conjunction with Natal Lagna / Moon / Sun
    for (const anchorName of ['Ascendant', 'Moon', 'Sun']) {
      if (anchorName === tp.name) continue;
      const anchor = natalByPlanet.get(anchorName);
      if (anchor && typeof anchor.longitude === 'number') {
        const orb = Math.abs(circularDeltaDeg(tp.longitude, anchor.longitude));
        if (orb <= 1.8) {
          exactContacts.push(
            `${tp.name} exact contact to natal ${anchorName} (${orb.toFixed(1)}°)`
          );
        }
      }
    }
  }

  const jupTransit = transitPlanets.find((p) => p.name === 'Jupiter');
  const satTransit = transitPlanets.find((p) => p.name === 'Saturn');
  const moonTransit = transitPlanets.find((p) => p.name === 'Moon');
  const mercTransit = transitPlanets.find((p) => p.name === 'Mercury');
  const venusTransit = transitPlanets.find((p) => p.name === 'Venus');
  const marsTransit = transitPlanets.find((p) => p.name === 'Mars');

  const snapshots = {} as Record<TimeTrackerDomainId, DomainTimingEvaluation>;
  let primarySupSum = 0;
  let primaryConSum = 0;
  let primaryCount = 0;

  for (const dom of DOMAIN_DEFINITIONS) {
    const domHouseSet = new Set(dom.governedHouses);
    let supportChannel = 24;
    let constraintChannel = 18;
    const drivers: string[] = [];

    // 1. Dasha lord resonance with domain houses
    const dashaLinks = [
      { role: 'MD', insight: mdInsight, weight: 20 },
      { role: 'AD', insight: adInsight, weight: 16 },
      { role: 'PD', insight: pdInsight, weight: 12 },
    ];
    for (const dl of dashaLinks) {
      const hits = [
        ...(dl.insight.ownedHouses ?? []),
        ...(dl.insight.house ? [dl.insight.house] : []),
        ...(dl.insight.kpSignifiesHouses ?? []).slice(0, 3),
      ].filter((h) => domHouseSet.has(h));
      if (hits.length > 0) {
        if (SOFT_PLANETS.has(dl.insight.planet)) {
          supportChannel += dl.weight;
        } else {
          supportChannel += Math.round(dl.weight * 0.6);
          constraintChannel += Math.round(dl.weight * 0.55);
        }
        drivers.push(`${dl.role} ${dl.insight.planet} activates H${Array.from(new Set(hits)).slice(0, 2).join('/')}`);
      }
    }

    // 2. Slow transit structural posture (Jupiter aspect/presence vs Saturn/Rahu pressure)
    if (jupTransit) {
      const jH = transitHouseMap.get('Jupiter') ?? 1;
      const jAspects = new Set([jH, ((jH + 3) % 12) + 1, ((jH + 5) % 12) + 1, ((jH + 7) % 12) + 1]);
      const jHits = dom.governedHouses.filter((h) => jAspects.has(h));
      if (jHits.length > 0) {
        const jBav = bhinna.Jupiter?.[jupTransit.signIndex] ?? 4;
        supportChannel += jBav >= 5 ? 18 : 12;
        drivers.push(`Jupiter (${jupTransit.sign}, BAV ${jBav}/8) supports H${jHits[0]}`);
      }
    }

    if (satTransit) {
      const sH = transitHouseMap.get('Saturn') ?? 1;
      const sAspects = new Set([sH, ((sH + 1) % 12) + 1, ((sH + 5) % 12) + 1, ((sH + 8) % 12) + 1]);
      const sHits = dom.governedHouses.filter((h) => sAspects.has(h));
      if (sHits.length > 0) {
        const sBav = bhinna.Saturn?.[satTransit.signIndex] ?? 3;
        constraintChannel += satTransit.isRetrograde ? 22 : 16;
        if (sBav >= 4) supportChannel += 8;
        drivers.push(
          `Saturn${satTransit.isRetrograde ? ' (R)' : ''} tests H${sHits[0]} (BAV ${sBav}/8)`
        );
      }
    }

    // 3. Fast lunar & intraday Hora modulation
    if (moonTransit) {
      const mH = transitHouseMap.get('Moon') ?? 1;
      const mMoonH = transitMoonHouseMap.get('Moon') ?? 1;
      const mSav = sarva[moonTransit.signIndex] ?? 28;
      if (domHouseSet.has(mH)) {
        if (CHALLENGING_HOUSES.has(mMoonH)) {
          constraintChannel += 14;
          drivers.push(`Moon in H${mH} (Chandrashtama/dusthana H${mMoonH} from natal Moon)`);
        } else {
          supportChannel += mSav >= 28 ? 16 : 10;
          drivers.push(`Moon transits H${mH} (${mSav} SAV bindus)`);
        }
      }
    }

    // Karaka retrogradation / speed awareness
    if (dom.karakas.includes('Mercury') && mercTransit?.isRetrograde) {
      constraintChannel += 10;
      drivers.push('Mercury retrograde: double-check details');
    }
    if (dom.karakas.includes('Venus') && venusTransit?.isRetrograde) {
      constraintChannel += 9;
      drivers.push('Venus retrograde: review expectations gently');
    }
    if (dom.karakas.includes('Mars') && marsTransit && CHALLENGING_HOUSES.has(transitHouseMap.get('Mars') ?? 1)) {
      constraintChannel += 11;
    }

    if (activeHoraLord && dom.karakas.includes(activeHoraLord)) {
      supportChannel += 8;
    }
    if (activeKalaWarning) {
      constraintChannel += 12;
    }

    const supportBandPct = Math.max(14, Math.min(92, Math.round(supportChannel)));
    const constraintBandPct = Math.max(12, Math.min(90, Math.round(constraintChannel)));
    const supportBand = bandFromSupportPct(supportBandPct);
    const constraintBand = bandFromConstraintPct(constraintBandPct);
    const state = classifyDualChannelState(supportBandPct, constraintBandPct);

    const confidence: ConfidenceTier =
      drivers.length >= 3 ? 'High' : drivers.length >= 2 ? 'Moderate' : 'Exploratory';

    const plainSummary =
      state === 'Core Activated'
        ? `Clear opening for ${dom.plainFocus.toLowerCase()} without heavy structural drag.`
        : state === 'Contested'
        ? `High momentum alongside real friction — pace key moves rather than forcing outcomes.`
        : state === 'Conditional'
        ? `Steady background potential; small, deliberate steps outperform sudden leaps.`
        : `Low immediate urgency here — maintain baseline habits while energy focuses elsewhere.`;

    snapshots[dom.id] = {
      domainId: dom.id,
      label: dom.label,
      shortLabel: dom.shortLabel,
      isPrimary: dom.isPrimary,
      governedHouses: dom.governedHouses,
      supportBand,
      constraintBand,
      supportBandPct,
      constraintBandPct,
      state,
      confidence,
      plainSummary,
      astroSummary: drivers[0] || `Governed by Houses ${dom.governedHouses.join(', ')}`,
      activeDrivers: drivers.slice(0, 4),
    };

    if (dom.isPrimary) {
      primarySupSum += supportBandPct;
      primaryConSum += constraintBandPct;
      primaryCount += 1;
    }
  }

  const overallSupportPct = Math.round(primarySupSum / Math.max(1, primaryCount));
  const overallConstraintPct = Math.round(primaryConSum / Math.max(1, primaryCount));
  const overallState = classifyDualChannelState(overallSupportPct, overallConstraintPct);

  return {
    domainSnapshots: snapshots,
    overallSupportPct,
    overallConstraintPct,
    overallState,
    exactContacts: Array.from(new Set(exactContacts)),
  };
}

/**
 * Builds the 7-day Monday–Sunday strip around `focusedDateIso` using deterministic
 * ephemeris, Vimshottari Dasha, and chart Ashtakavarga.
 */
export function buildWeekStripSummary(params: {
  fixture: TimeTrackerFixtureOption;
  focusedDateIso: string;
  todayLocalIso: string;
  location: IntradayLocationPreset;
}): WeekStripDaySummary[] {
  const { fixture, focusedDateIso, todayLocalIso, location } = params;
  const noonUtc = localDateTimeToUtcMs(focusedDateIso, '12:00:00', location.ianaTimezone);
  const dow = resolveIanaDateTimeParts(noonUtc, location.ianaTimezone).weekdayIndex0Sun6Sat; // 0=Sun..6=Sat
  const offsetFromMonday = (dow + 6) % 7;
  const mondayIso = shiftLocalDateIso(focusedDateIso, -offsetFromMonday);

  const SHORT_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
  const VARA_NAMES = ['Ravivara', 'Somavara', 'Mangalavara', 'Budhavara', 'Guruvara', 'Shukravara', 'Shanivara'] as const;
  const { ascSignIndex, natalByPlanet } = getNatalMeta(fixture.chart);

  const out: WeekStripDaySummary[] = [];
  for (let i = 0; i < 7; i++) {
    const dIso = shiftLocalDateIso(mondayIso, i);
    const utcMs = localDateTimeToUtcMs(dIso, '12:00:00', location.ianaTimezone);
    const parts = resolveIanaDateTimeParts(utcMs, location.ianaTimezone);
    const planets = computeSiderealPlanetsAtUtcMs(utcMs);
    const moon = planets.find((p) => p.name === 'Moon')!;
    const dasha = resolveDashaAtDate(
      fixture.chart.vimshottari?.timeline,
      dIso,
      todayLocalIso,
      fixture.chart.meta?.birthDate ?? null
    );
    const mdLord = dasha.mahadasha?.lord || 'Jupiter';
    const adLord = dasha.antardasha?.lord || 'Venus';
    const pdLord = dasha.pratyantardasha?.lord || 'Moon';

    const evalRes = evaluateDomainsAtInstant({
      chart: fixture.chart,
      transitPlanets: planets,
      dashaStack: { md: mdLord, ad: adLord, pd: pdLord },
      activeHoraLord: null,
      activeKalaWarning: null,
    });

    // Check if PD changes on this day or Moon crosses tight orb to natal planet
    const pdEndsToday = dasha.pratyantardasha?.endDate === dIso;
    const moonHouse = ((moon.signIndex - ascSignIndex + 12) % 12) + 1;
    let catalystHint: string | null = null;
    if (pdEndsToday) {
      catalystHint = `Pratyantardasha shift (${pdLord})`;
    } else if (evalRes.exactContacts.length > 0) {
      catalystHint = evalRes.exactContacts[0];
    } else if (SUPPORTIVE_HOUSES.has(moonHouse) && moon.nakshatra === natalByPlanet.get('Moon')?.nakshatra) {
      catalystHint = `Lunar return in ${moon.nakshatra}`;
    }

    out.push({
      dateLocalIso: dIso,
      dayShort: SHORT_DAYS[parts.weekdayIndex0Sun6Sat],
      dayNum: String(parts.day),
      vedicVara: VARA_NAMES[parts.weekdayIndex0Sun6Sat],
      moonSign: moon.sign,
      moonNakshatra: moon.nakshatra,
      supportBand: bandFromSupportPct(evalRes.overallSupportPct),
      constraintBand: bandFromConstraintPct(evalRes.overallConstraintPct),
      supportBandPct: evalRes.overallSupportPct,
      constraintBandPct: evalRes.overallConstraintPct,
      hasCatalyst: Boolean(catalystHint),
      catalystHint,
      isToday: dIso === todayLocalIso,
    });
  }

  return out;
}

/**
 * Generates the complete dataset for any of the 5 Time Tracker horizons.
 */
export function buildHorizonTimelineDataset(params: {
  fixture: TimeTrackerFixtureOption;
  horizon: TimeTrackerHorizonId;
  anchorDateIso: string;
  todayLocalIso: string;
  location: IntradayLocationPreset;
  intradayBundle: IntradayDayBundle;
}): HorizonTimelineDataset {
  const { fixture, horizon, anchorDateIso, todayLocalIso, location, intradayBundle } = params;
  const { ascSignIndex, moonSignIndex, natalByPlanet, sarva } = getNatalMeta(fixture.chart);

  // Determine window start/end in UTC ms & sampling points
  let startMs = localDateTimeToUtcMs(anchorDateIso, '06:00:00', location.ianaTimezone);
  let endMs = startMs + 24 * 3600_000;
  let sampleCount = 36;
  let title = "Today's Planetary Rhythm";
  let subtitle = 'Sunrise-to-sunrise Vedic solar day with 24 planetary Horas, lunar crossings & Kala windows';

  if (horizon === 'intraday') {
    const srMs = intradayBundle.solar.sunriseUtcIso
      ? Date.parse(intradayBundle.solar.sunriseUtcIso)
      : localDateTimeToUtcMs(anchorDateIso, '06:00:00', location.ianaTimezone);
    const nextSrMs = intradayBundle.solar.nextSunriseUtcIso
      ? Date.parse(intradayBundle.solar.nextSunriseUtcIso)
      : srMs + 24 * 3600_000;
    startMs = srMs;
    endMs = nextSrMs > srMs ? nextSrMs : srMs + 24 * 3600_000;
    sampleCount = 48; // 30-min granularity across the Vedic solar day
    title = `Solar Day · ${intradayBundle.vedicDay.sanskritVara}`;
    subtitle = `Sunrise ${intradayBundle.solar.sunriseLocalTime?.slice(0, 5) ?? '06:00'} to next sunrise · ${location.city}`;
  } else if (horizon === 'week') {
    const noonUtc = localDateTimeToUtcMs(anchorDateIso, '12:00:00', location.ianaTimezone);
    const dow = resolveIanaDateTimeParts(noonUtc, location.ianaTimezone).weekdayIndex0Sun6Sat;
    const mondayIso = shiftLocalDateIso(anchorDateIso, -((dow + 6) % 7));
    startMs = localDateTimeToUtcMs(mondayIso, '00:00:00', location.ianaTimezone);
    endMs = startMs + 7 * 86_400_000;
    sampleCount = 28; // 6-hour increments across 7 days
    title = '7-Day Tactical Timing Horizon';
    subtitle = 'Moon sign crossings, daily SAV rhythm, exact contacts & Pratyantardasha alignment';
  } else if (horizon === 'month') {
    const startIso = shiftLocalDateIso(anchorDateIso, -7);
    startMs = localDateTimeToUtcMs(startIso, '12:00:00', location.ianaTimezone);
    endMs = startMs + 30 * 86_400_000;
    sampleCount = 30;
    title = '30-Day Lunar & Ingress Cycle';
    subtitle = 'Full zodiac Moon sweep, inner-planet sign shifts & converging natal windows';
  } else if (horizon === 'year') {
    const startIso = shiftLocalDateIso(anchorDateIso, -60);
    startMs = localDateTimeToUtcMs(startIso, '12:00:00', location.ianaTimezone);
    endMs = startMs + 365 * 86_400_000;
    sampleCount = 37; // ~10-day resolution across 12 months
    title = '12-Month Slow Transit & Dasha Arc';
    subtitle = 'Jupiter, Saturn & Nodal posture, retrograde stations & Antardasha transitions';
  } else {
    // Lifetime (Birth -> Birth + 85y)
    const birthIso = fixture.chart.meta?.birthDate || '1992-08-14';
    const [by, bm, bd] = birthIso.split('-').map(Number);
    startMs = Date.UTC(by || 1992, (bm || 1) - 1, bd || 1, 12, 0, 0);
    endMs = startMs + 85 * 365.2425 * 86_400_000;
    sampleCount = 68; // ~1.25 years per slice
    title = 'Lifetime Dasha & Major Cycle Atlas (85 Years)';
    subtitle = 'Verified Vimshottari Mahadasha chapters & Jupiter / Saturn return landmarks';
  }

  const spanMs = Math.max(60_000, endMs - startMs);
  const todayUtcMs = localDateTimeToUtcMs(todayLocalIso, '12:00:00', location.ianaTimezone);
  const todayMarkerPct =
    todayUtcMs >= startMs && todayUtcMs <= endMs
      ? Number((((todayUtcMs - startMs) / spanMs) * 100).toFixed(2))
      : null;

  const moments: TimelineMomentSlice[] = [];
  const catalysts: TimelineCatalystSpike[] = [];
  const dashaLanes: DashaSpanBand[] = [];

  // Track Dasha transitions across the horizon
  let activeMd: { lord: string; startPct: number; range: string } | null = null;
  let activeAd: { lord: string; startPct: number; range: string } | null = null;
  let activePd: { lord: string; startPct: number; range: string } | null = null;

  // Track transit ribbon segments per planet
  const trackedPlanets =
    horizon === 'intraday'
      ? ['Moon', 'Sun', 'Mercury', 'Venus']
      : horizon === 'week' || horizon === 'month'
      ? ['Saturn', 'Jupiter', 'Rahu', 'Mars', 'Sun', 'Moon']
      : ['Saturn', 'Jupiter', 'Rahu', 'Mars', 'Sun'];

  const ribbonBuilders = new Map<
    string,
    {
      planet: string;
      speedClass: 'slow' | 'fast';
      segments: TransitRibbonTrack['segments'];
      currentSeg: TransitRibbonTrack['segments'][number] | null;
    }
  >();

  for (const pl of trackedPlanets) {
    ribbonBuilders.set(pl, {
      planet: pl,
      speedClass: pl === 'Saturn' || pl === 'Jupiter' || pl === 'Rahu' ? 'slow' : 'fast',
      segments: [],
      currentSeg: null,
    });
  }

  const prevSigns = new Map<string, number>();
  const prevRetro = new Map<string, boolean>();
  const prevDashaKey = { md: '', ad: '', pd: '' };

  for (let i = 0; i < sampleCount; i++) {
    const frac = sampleCount === 1 ? 0 : i / (sampleCount - 1);
    const ms = startMs + frac * spanMs;
    const posPct = Number((frac * 100).toFixed(2));
    const parts = resolveIanaDateTimeParts(ms, location.ianaTimezone);
    const utcIso = new Date(ms).toISOString();

    const dasha = resolveDashaAtDate(
      fixture.chart.vimshottari?.timeline,
      parts.dateLocalIso,
      todayLocalIso,
      fixture.chart.meta?.birthDate ?? null
    );
    const mdLord = dasha.mahadasha?.lord || 'Jupiter';
    const adLord = dasha.antardasha?.lord || 'Venus';
    const pdLord = dasha.pratyantardasha?.lord || 'Moon';
    const sub = dasha.pratyantardasha
      ? deriveSookshmaPrana(pdLord, dasha.pratyantardasha.startDate, dasha.pratyantardasha.endDate, ms)
      : { sd: pdLord, pr: pdLord };

    // Close / open Dasha lane segments
    if (mdLord !== prevDashaKey.md) {
      if (activeMd) {
        dashaLanes.push({
          id: `md-${activeMd.lord}-${dashaLanes.length}`,
          level: 'MD',
          lord: activeMd.lord,
          startPct: activeMd.startPct,
          endPct: posPct,
          dateRangeLabel: activeMd.range,
          isCurrentAtToday: todayMarkerPct !== null && todayMarkerPct >= activeMd.startPct && todayMarkerPct <= posPct,
        });
      }
      activeMd = {
        lord: mdLord,
        startPct: posPct,
        range: dasha.mahadasha ? `${dasha.mahadasha.startDate} – ${dasha.mahadasha.endDate}` : mdLord,
      };
      if (i > 0 && horizon === 'lifetime') {
        catalysts.push({
          id: `cat-md-${i}`,
          kind: 'period_handover',
          planet: mdLord,
          label: `${mdLord} Mahadasha begins`,
          detail: `Major multi-year chapter handover from ${prevDashaKey.md} to ${mdLord}`,
          polarity: SOFT_PLANETS.has(mdLord) ? 'support' : 'neutral',
          positionPct: posPct,
          utcIso,
          localLabel: parts.dateLocalIso,
          verifiedDeterministic: true,
        });
      }
      prevDashaKey.md = mdLord;
    }

    if (adLord !== prevDashaKey.ad) {
      if (activeAd) {
        dashaLanes.push({
          id: `ad-${activeAd.lord}-${dashaLanes.length}`,
          level: 'AD',
          lord: activeAd.lord,
          startPct: activeAd.startPct,
          endPct: posPct,
          dateRangeLabel: activeAd.range,
          isCurrentAtToday: todayMarkerPct !== null && todayMarkerPct >= activeAd.startPct && todayMarkerPct <= posPct,
        });
      }
      activeAd = {
        lord: adLord,
        startPct: posPct,
        range: dasha.antardasha ? `${dasha.antardasha.startDate} – ${dasha.antardasha.endDate}` : adLord,
      };
      if (i > 0 && (horizon === 'year' || horizon === 'lifetime')) {
        catalysts.push({
          id: `cat-ad-${i}`,
          kind: 'period_handover',
          planet: adLord,
          label: `${adLord} Antardasha shift`,
          detail: `Sub-chapter transition (${prevDashaKey.ad} → ${adLord})`,
          polarity: SOFT_PLANETS.has(adLord) ? 'support' : 'neutral',
          positionPct: posPct,
          utcIso,
          localLabel: parts.dateLocalIso,
          verifiedDeterministic: true,
        });
      }
      prevDashaKey.ad = adLord;
    }

    if (pdLord !== prevDashaKey.pd && horizon !== 'lifetime') {
      if (activePd) {
        dashaLanes.push({
          id: `pd-${activePd.lord}-${dashaLanes.length}`,
          level: 'PD',
          lord: activePd.lord,
          startPct: activePd.startPct,
          endPct: posPct,
          dateRangeLabel: activePd.range,
          isCurrentAtToday: todayMarkerPct !== null && todayMarkerPct >= activePd.startPct && todayMarkerPct <= posPct,
        });
      }
      activePd = {
        lord: pdLord,
        startPct: posPct,
        range: dasha.pratyantardasha ? `${dasha.pratyantardasha.startDate} – ${dasha.pratyantardasha.endDate}` : pdLord,
      };
      if (i > 0 && (horizon === 'week' || horizon === 'month' || horizon === 'year')) {
        catalysts.push({
          id: `cat-pd-${i}`,
          kind: 'period_handover',
          planet: pdLord,
          label: `${pdLord} PD handover`,
          detail: `Pratyantardasha shifts from ${prevDashaKey.pd} to ${pdLord}`,
          polarity: 'neutral',
          positionPct: posPct,
          utcIso,
          localLabel: parts.dateLocalIso,
          verifiedDeterministic: true,
        });
      }
      prevDashaKey.pd = pdLord;
    }

    // Intraday Hora & Kala lookups
    const matchedHora =
      horizon === 'intraday'
        ? intradayBundle.horas.find((h) => {
            const s = Date.parse(h.startUtcIso);
            const e = Date.parse(h.endUtcIso);
            return ms >= s && ms < e;
          }) || null
        : null;

    const matchedCautionKala =
      horizon === 'intraday'
        ? intradayBundle.kalas.find((k) => {
            if (k.category !== 'caution') return false;
            const s = Date.parse(k.startUtcIso);
            const e = Date.parse(k.endUtcIso);
            return ms >= s && ms < e;
          }) || null
        : null;

    const planets = computeSiderealPlanetsAtUtcMs(ms);
    const evalRes = evaluateDomainsAtInstant({
      chart: fixture.chart,
      transitPlanets: planets,
      dashaStack: { md: mdLord, ad: adLord, pd: pdLord },
      activeHoraLord: matchedHora?.lord ?? null,
      activeKalaWarning: matchedCautionKala?.label ?? null,
    });

    // Update transit ribbons + sign ingress / station catalysts
    for (const plName of trackedPlanets) {
      const tp = planets.find((p) => p.name === plName);
      if (!tp) continue;
      const builder = ribbonBuilders.get(plName)!;
      const hLagna = ((tp.signIndex - ascSignIndex + 12) % 12) + 1;
      const hMoon = ((tp.signIndex - moonSignIndex + 12) % 12) + 1;
      const natalP = natalByPlanet.get(plName);
      const isSelfTransit = Boolean(
        natalP && typeof natalP.longitude === 'number' && Math.abs(circularDeltaDeg(tp.longitude, natalP.longitude)) <= 3.0
      );

      if (!builder.currentSeg || prevSigns.get(plName) !== tp.signIndex) {
        if (builder.currentSeg) {
          builder.currentSeg.endPct = posPct;
          builder.segments.push(builder.currentSeg);
        }
        builder.currentSeg = {
          id: `seg-${plName}-${i}`,
          sign: tp.sign,
          houseFromLagna: hLagna,
          houseFromMoon: hMoon,
          isRetrograde: tp.isRetrograde,
          isSelfTransit,
          savBindus: sarva[tp.signIndex] ?? null,
          startPct: posPct,
          endPct: posPct,
          label: `${tp.sign.slice(0, 3)} · H${hLagna}`,
        };

        if (i > 0 && (plName === 'Moon' || plName === 'Sun' || plName === 'Jupiter' || plName === 'Saturn')) {
          catalysts.push({
            id: `ing-${plName}-${i}`,
            kind: 'sign_ingress',
            planet: plName,
            label: `${plName} enters ${tp.sign}`,
            detail: `Transits 12-sign boundary into H${hLagna} (${tp.sign}, ${sarva[tp.signIndex] ?? 28} SAV)`,
            polarity: SOFT_PLANETS.has(plName) ? 'support' : 'neutral',
            positionPct: posPct,
            utcIso,
            localLabel: horizon === 'intraday' ? parts.timeLocalHHMM : parts.dateLocalIso,
            verifiedDeterministic: true,
          });
        }
      } else {
        builder.currentSeg.endPct = posPct;
        if (isSelfTransit) builder.currentSeg.isSelfTransit = true;
      }

      // Detect retrograde station reversals for outer/inner planets
      if (i > 0 && plName !== 'Sun' && plName !== 'Moon' && plName !== 'Rahu') {
        const wasRetro = prevRetro.get(plName);
        if (wasRetro !== undefined && wasRetro !== tp.isRetrograde) {
          catalysts.push({
            id: `stat-${plName}-${i}`,
            kind: 'station',
            planet: plName,
            label: `${plName} stations ${tp.isRetrograde ? 'Retrograde' : 'Direct'}`,
            detail: `Zero-speed directional turn at ${tp.degreeInSign.toFixed(1)}° ${tp.sign} (H${hLagna})`,
            polarity: tp.isRetrograde ? 'constraint' : 'support',
            positionPct: posPct,
            utcIso,
            localLabel: parts.dateLocalIso,
            verifiedDeterministic: true,
          });
        }
      }
      prevSigns.set(plName, tp.signIndex);
      prevRetro.set(plName, tp.isRetrograde);

      // Exact natal conjunction spikes
      if (natalP && typeof natalP.longitude === 'number') {
        const orb = Math.abs(circularDeltaDeg(tp.longitude, natalP.longitude));
        if (
          orb <= (plName === 'Moon' ? 2.5 : 1.1) &&
          !catalysts.some((c) => c.kind === 'dasha_lord_self_transit' && c.planet === plName && Math.abs(c.positionPct - posPct) < 6)
        ) {
          catalysts.push({
            id: `tni11-${plName}-${i}`,
            kind: 'dasha_lord_self_transit',
            planet: plName,
            label: `${plName} returns to natal degree`,
            detail: `TNI11 self-transit (${orb.toFixed(1)}° orb in ${tp.sign})`,
            polarity: SOFT_PLANETS.has(plName) ? 'support' : 'neutral',
            orbDeg: Number(orb.toFixed(2)),
            positionPct: posPct,
            utcIso,
            localLabel: horizon === 'intraday' ? parts.timeLocalHHMM : parts.dateLocalIso,
            verifiedDeterministic: true,
          });
        }
      }
    }

    const moonT = planets.find((p) => p.name === 'Moon')!;
    const moonH = ((moonT.signIndex - ascSignIndex + 12) % 12) + 1;
    const sunT = planets.find((p) => p.name === 'Sun')!;
    const elong = ((moonT.longitude - sunT.longitude) % 360 + 360) % 360;
    const tithiNum = Math.min(30, Math.floor(elong / 12) + 1);
    const pakshaLabel = tithiNum <= 15 ? 'Shukla' : 'Krishna';

    const axisLabel =
      horizon === 'intraday'
        ? parts.timeLocalHHMM
        : horizon === 'week'
        ? `${parts.dateLocalIso.slice(5)} ${parts.timeLocalHHMM}`
        : horizon === 'lifetime'
        ? String(parts.year)
        : parts.dateLocalIso;

    const topDom = Object.values(evalRes.domainSnapshots).sort(
      (a, b) => b.supportBandPct - a.supportBandPct
    )[0];

    const plainHeadline =
      evalRes.overallState === 'Core Activated'
        ? `Clear forward momentum · ${topDom.label} leads`
        : evalRes.overallState === 'Contested'
        ? `Active currents with friction · pace decisions in ${topDom.shortLabel}`
        : evalRes.overallState === 'Conditional'
        ? `Selective opening · ${moonT.sign} Moon highlights H${moonH}`
        : `Quiet consolidation · restorative cadence`;

    const plainGuidance = matchedCautionKala
      ? `${matchedCautionKala.label} (${matchedCautionKala.startLocalTime}–${matchedCautionKala.endLocalTime}) advises routine focus; resume new outreach once clear.`
      : evalRes.exactContacts.length > 0
      ? `${evalRes.exactContacts[0]}. Keep commitments crisp and grounded.`
      : `${mdLord}–${adLord}–${pdLord} backdrop pairs with Moon in ${moonT.nakshatra} (Pada ${moonT.pada}).`;

    const wCoreLabel =
      evalRes.overallSupportPct >= 58 && evalRes.exactContacts.length > 0
        ? 'High Convergence (Dasha + Transit + TNI11)'
        : evalRes.overallSupportPct >= 50
        ? 'Moderate Alignment'
        : null;

    moments.push({
      index: i,
      positionPct: posPct,
      utcIso,
      localDateIso: parts.dateLocalIso,
      localTimeLabel: parts.timeLocalHHMM,
      axisLabel,
      dashaStack: {
        md: mdLord,
        ad: adLord,
        pd: pdLord,
        sd: sub.sd,
        pr: sub.pr,
      },
      activeHora: matchedHora ? `${matchedHora.lord} (Hora #${matchedHora.horaIndex1To24})` : null,
      activeKalaWarning: matchedCautionKala ? matchedCautionKala.label : null,
      moonSign: moonT.sign,
      moonHouseFromLagna: moonH,
      moonNakshatra: moonT.nakshatra,
      moonPada: moonT.pada,
      tithiLabel: `${pakshaLabel} Tithi ${((tithiNum - 1) % 15) + 1}`,
      lagnaSign: horizon === 'intraday' ? intradayBundle.panchang.lagnaSign : null,
      supportBand: bandFromSupportPct(evalRes.overallSupportPct),
      constraintBand: bandFromConstraintPct(evalRes.overallConstraintPct),
      supportBandPct: evalRes.overallSupportPct,
      constraintBandPct: evalRes.overallConstraintPct,
      structuralState: evalRes.overallState,
      confidence: evalRes.exactContacts.length > 0 ? 'High' : 'Moderate',
      convergenceLabel: wCoreLabel,
      plainHeadline,
      plainGuidance,
      exactContacts: evalRes.exactContacts,
      domainSnapshots: evalRes.domainSnapshots,
    });
  }

  // Close trailing Dasha & Transit segments
  if (activeMd) {
    dashaLanes.push({
      id: `md-${activeMd.lord}-end`,
      level: 'MD',
      lord: activeMd.lord,
      startPct: activeMd.startPct,
      endPct: 100,
      dateRangeLabel: activeMd.range,
      isCurrentAtToday: todayMarkerPct !== null && todayMarkerPct >= activeMd.startPct,
    });
  }
  if (activeAd) {
    dashaLanes.push({
      id: `ad-${activeAd.lord}-end`,
      level: 'AD',
      lord: activeAd.lord,
      startPct: activeAd.startPct,
      endPct: 100,
      dateRangeLabel: activeAd.range,
      isCurrentAtToday: todayMarkerPct !== null && todayMarkerPct >= activeAd.startPct,
    });
  }
  if (activePd && horizon !== 'lifetime') {
    dashaLanes.push({
      id: `pd-${activePd.lord}-end`,
      level: 'PD',
      lord: activePd.lord,
      startPct: activePd.startPct,
      endPct: 100,
      dateRangeLabel: activePd.range,
      isCurrentAtToday: todayMarkerPct !== null && todayMarkerPct >= activePd.startPct,
    });
  }

  // Add intraday Kala & Lunar spikes directly from intradayBundle for Intraday horizon
  if (horizon === 'intraday') {
    for (const tr of intradayBundle.transitions) {
      if (tr.kind === 'rahu_kaal' || tr.kind === 'abhijit_muhurta' || tr.kind === 'moon_nakshatra' || tr.kind === 'tithi') {
        catalysts.push({
          id: `intra-${tr.id}`,
          kind: tr.kind === 'rahu_kaal' || tr.kind === 'abhijit_muhurta' ? 'kala_window' : 'lunar_shift',
          planet: tr.kind === 'rahu_kaal' ? 'Rahu' : tr.kind === 'abhijit_muhurta' ? 'Sun' : 'Moon',
          label: tr.label,
          detail: tr.detail,
          polarity: tr.category === 'caution' ? 'constraint' : tr.category === 'auspicious' ? 'support' : 'neutral',
          positionPct: tr.positionPct,
          utcIso: tr.utcIso,
          localLabel: tr.localTime,
          verifiedDeterministic: true,
        });
      }
    }
  }

  const transitRibbons: TransitRibbonTrack[] = [];
  for (const builder of ribbonBuilders.values()) {
    if (builder.currentSeg) {
      builder.currentSeg.endPct = 100;
      builder.segments.push(builder.currentSeg);
    }
    transitRibbons.push({
      planet: builder.planet,
      speedClass: builder.speedClass,
      segments: builder.segments,
    });
  }

  // Build domain tracks (grouped contiguous segments per domain across moments)
  const domainTracks = DOMAIN_DEFINITIONS.map((dom) => {
    const segments: HorizonTimelineDataset['domainTracks'][number]['segments'] = [];
    for (let i = 0; i < moments.length - 1; i++) {
      const m = moments[i];
      const next = moments[i + 1];
      const dEval = m.domainSnapshots[dom.id];
      segments.push({
        startPct: m.positionPct,
        endPct: next.positionPct,
        supportBandPct: dEval.supportBandPct,
        constraintBandPct: dEval.constraintBandPct,
        state: dEval.state,
      });
    }
    return {
      domainId: dom.id,
      label: dom.label,
      isPrimary: dom.isPrimary,
      segments,
    };
  });

  // Extract W_core convergence brackets where support >= 54 or exact contacts align
  const convergenceBrackets: ConvergenceBracket[] = [];
  let convStart: number | null = null;
  let convHits = new Set<TimeTrackerDomainId>();
  let convMechs = new Set<string>();
  let convMaxSup = 0;

  for (let i = 0; i < moments.length; i++) {
    const m = moments[i];
    const activeCoreDoms = Object.values(m.domainSnapshots).filter((d) => d.state === 'Core Activated');
    const qualifies = activeCoreDoms.length >= 2 || (m.supportBandPct >= 56 && m.exactContacts.length > 0);
    if (qualifies) {
      if (convStart === null) convStart = m.positionPct;
      convMaxSup = Math.max(convMaxSup, m.supportBandPct);
      activeCoreDoms.forEach((d) => convHits.add(d.domainId));
      if (m.exactContacts[0]) convMechs.add(m.exactContacts[0]);
      convMechs.add(`${m.dashaStack.md}–${m.dashaStack.ad} Dasha`);
    } else if (convStart !== null) {
      const endPct = moments[Math.max(0, i - 1)].positionPct;
      if (endPct - convStart >= 4) {
        convergenceBrackets.push({
          id: `conv-${convergenceBrackets.length}`,
          label: convMaxSup >= 68 ? 'High Convergence Window' : 'Aligned Timing Window',
          wCoreBand: convMaxSup >= 68 ? 'High' : 'Moderate',
          startPct: convStart,
          endPct,
          activeMechanisms: Array.from(convMechs).slice(0, 3),
          domainIds: Array.from(convHits).slice(0, 4),
        });
      }
      convStart = null;
      convHits = new Set();
      convMechs = new Set();
      convMaxSup = 0;
    }
  }
  if (convStart !== null && 100 - convStart >= 4) {
    convergenceBrackets.push({
      id: `conv-end`,
      label: convMaxSup >= 68 ? 'High Convergence Window' : 'Aligned Timing Window',
      wCoreBand: convMaxSup >= 68 ? 'High' : 'Moderate',
      startPct: convStart,
      endPct: 100,
      activeMechanisms: Array.from(convMechs).slice(0, 3),
      domainIds: Array.from(convHits).slice(0, 4),
    });
  }

  // Axis ticks
  const tickIndices = [0, 0.25, 0.5, 0.75, 1].map((r) =>
    Math.min(moments.length - 1, Math.round(r * (moments.length - 1)))
  );
  const axisTicks = Array.from(new Set(tickIndices)).map((idx) => ({
    pct: moments[idx].positionPct,
    label: moments[idx].axisLabel,
    sublabel: horizon === 'intraday' ? moments[idx].moonNakshatra : undefined,
  }));

  // Deduplicate nearby catalysts
  catalysts.sort((a, b) => a.positionPct - b.positionPct);

  return {
    horizon,
    title,
    subtitle,
    dataOriginLabel:
      horizon === 'intraday'
        ? 'Verified Chart + Local NOAA/Meeus Intraday Astronomy'
        : 'Verified Chart & Ephemeris · Prototype Horizon Overlay',
    isPreviewSimulation: horizon !== 'intraday',
    rangeStartIso: new Date(startMs).toISOString().slice(0, 10),
    rangeEndIso: new Date(endMs).toISOString().slice(0, 10),
    todayMarkerPct,
    axisTicks,
    dashaLanes,
    transitRibbons,
    domainTracks,
    catalysts: catalysts.slice(0, 16),
    convergenceBrackets,
    moments,
    compositeAuthorized: false,
    canonicalEventProbability: null,
    empiricalStatus: 'not_validated',
  };
}

/** Helper wrapping `computeIntradayDayBundle` for UI consumption */
export function buildIntradayForPreset(
  dateLocalIso: string,
  location: IntradayLocationPreset,
  clockHHMM = '10:30:00'
): IntradayDayBundle {
  const utcMs = localDateTimeToUtcMs(dateLocalIso, clockHHMM, location.ianaTimezone);
  return computeIntradayDayBundle({
    targetUtcIso: new Date(utcMs).toISOString(),
    latitude: location.latitude,
    longitude: location.longitude,
    ianaTimezone: location.ianaTimezone,
    locationLabel: location.label,
  });
}
