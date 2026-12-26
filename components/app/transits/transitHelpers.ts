/**
 * Pure presentation, formatting, timezone, and canonical Parashari whole-sign
 * aspect helpers for the dedicated Transit Tracker module.
 *
 * Strictly zero astronomical calculations here — all sidereal positions,
 * speeds, dignities, and ingress boundaries come from `/api/transits/snapshot`
 * backed by `server/services/jyotishMath.ts`.
 */

import type {
  TransitDisplayPrefs,
  TransitDrishtiType,
  TransitPlanetName,
  TransitPlanetSnapshot,
} from '../../../lib/transitTrackerTypes';
import type { CompiledChartJson } from '../ChartViewer';

export const ZODIAC_SIGNS = [
  'Aries',
  'Taurus',
  'Gemini',
  'Cancer',
  'Leo',
  'Virgo',
  'Libra',
  'Scorpio',
  'Sagittarius',
  'Capricorn',
  'Aquarius',
  'Pisces',
] as const;

export const ZODIAC_SHORT = [
  'ARI',
  'TAU',
  'GEM',
  'CAN',
  'LEO',
  'VIR',
  'LIB',
  'SCO',
  'SAG',
  'CAP',
  'AQU',
  'PIS',
] as const;

export const ZODIAC_SYMBOLS = [
  '♈',
  '♉',
  '♊',
  '♋',
  '♌',
  '♍',
  '♎',
  '♏',
  '♐',
  '♑',
  '♒',
  '♓',
] as const;

export const SIGN_LORDS: readonly TransitPlanetName[] = [
  'Mars', // Aries
  'Venus', // Taurus
  'Mercury', // Gemini
  'Moon', // Cancer
  'Sun', // Leo
  'Mercury', // Virgo
  'Venus', // Libra
  'Mars', // Scorpio
  'Jupiter', // Sagittarius
  'Saturn', // Capricorn
  'Saturn', // Aquarius
  'Jupiter', // Pisces
];

export const PLANET_ORDER: readonly TransitPlanetName[] = [
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
  'Rahu',
  'Ketu',
];

export interface PlanetVisualConfig {
  short: string;
  glyph: string;
  /** High-contrast fill/accent tuned for deep purple obsidian celestial surface. */
  accent: string;
  /** Soft halo glow for chart orbs. */
  orbFill: string;
  orbBorder: string;
  /** Text ink rendered inside the luminous orb. */
  orbInk: string;
  /** Aspect ray stroke/fill color. */
  rayColor: string;
  /** Subtle size multiplier matching classical luminance hierarchy. */
  sizeScale: number;
}

export const PLANET_VISUALS: Record<TransitPlanetName, PlanetVisualConfig> = {
  Sun: {
    short: 'Su',
    glyph: '☉',
    accent: '#F5B969',
    orbFill: 'rgba(245, 185, 105, 0.24)',
    orbBorder: 'rgba(249, 207, 138, 0.72)',
    orbInk: '#FFF2DA',
    rayColor: '#F5B969',
    sizeScale: 1.08,
  },
  Moon: {
    short: 'Mo',
    glyph: '☽',
    accent: '#C9D8EE',
    orbFill: 'rgba(201, 216, 238, 0.22)',
    orbBorder: 'rgba(220, 231, 247, 0.72)',
    orbInk: '#F4F8FF',
    rayColor: '#C9D8EE',
    sizeScale: 1.02,
  },
  Mars: {
    short: 'Ma',
    glyph: '♂',
    accent: '#F08A78',
    orbFill: 'rgba(240, 138, 120, 0.24)',
    orbBorder: 'rgba(248, 166, 151, 0.74)',
    orbInk: '#FFE9E4',
    rayColor: '#F08A78',
    sizeScale: 0.96,
  },
  Mercury: {
    short: 'Me',
    glyph: '☿',
    accent: '#7BD3A8',
    orbFill: 'rgba(123, 211, 168, 0.22)',
    orbBorder: 'rgba(155, 226, 191, 0.70)',
    orbInk: '#E6FFF2',
    rayColor: '#7BD3A8',
    sizeScale: 0.94,
  },
  Jupiter: {
    short: 'Ju',
    glyph: '♃',
    accent: '#F2CB6B',
    orbFill: 'rgba(242, 203, 107, 0.26)',
    orbBorder: 'rgba(251, 224, 155, 0.78)',
    orbInk: '#FFF7DF',
    rayColor: '#F2CB6B',
    sizeScale: 1.14,
  },
  Venus: {
    short: 'Ve',
    glyph: '♀',
    accent: '#EB9CC4',
    orbFill: 'rgba(235, 156, 196, 0.23)',
    orbBorder: 'rgba(245, 185, 216, 0.72)',
    orbInk: '#FFF0F7',
    rayColor: '#EB9CC4',
    sizeScale: 0.98,
  },
  Saturn: {
    short: 'Sa',
    glyph: '♄',
    accent: '#97B5EB',
    orbFill: 'rgba(151, 181, 235, 0.23)',
    orbBorder: 'rgba(182, 205, 245, 0.72)',
    orbInk: '#EEF4FF',
    rayColor: '#97B5EB',
    sizeScale: 1.1,
  },
  Rahu: {
    short: 'Ra',
    glyph: '☊',
    accent: '#C4B7EC',
    orbFill: 'rgba(196, 183, 236, 0.22)',
    orbBorder: 'rgba(215, 205, 244, 0.68)',
    orbInk: '#F4F1FF',
    rayColor: '#B8A7EA',
    sizeScale: 1.0,
  },
  Ketu: {
    short: 'Ke',
    glyph: '☋',
    accent: '#DFB38D',
    orbFill: 'rgba(223, 179, 141, 0.22)',
    orbBorder: 'rgba(236, 202, 172, 0.68)',
    orbInk: '#FFF3E8',
    rayColor: '#DFB38D',
    sizeScale: 1.0,
  },
};

export interface AspectTarget {
  house: number;
  drishtiType: TransitDrishtiType;
  label: string;
}

const DRISHTI_LABELS: Record<TransitDrishtiType, string> = {
  '7th_universal': '7th',
  '4th_mars_special': '4th (special)',
  '8th_mars_special': '8th (special)',
  '5th_jupiter_special': '5th (special)',
  '9th_jupiter_special': '9th (special)',
  '3rd_saturn_special': '3rd (special)',
  '10th_saturn_special': '10th (special)',
};

/**
 * Exact mirror of CosmicCouncil's K04/K09 Parashari whole-sign drishti rules
 * (`server/services/analyticalKernel/natalIntelligenceGraph.ts:189-210`).
 *
 * All 9 grahas cast the 7th universal aspect. Mars adds 4th & 8th; Jupiter
 * adds 5th & 9th; Saturn adds 3rd & 10th. Rahu & Ketu cast 7th ONLY (no
 * 5th/9th special aspects).
 */
export function getCosmicCouncilParashariAspects(
  planet: TransitPlanetName,
  house: number
): AspectTarget[] {
  const wrap = (offset: number) => ((house - 1 + offset) % 12) + 1;
  const targets: AspectTarget[] = [
    { house: wrap(6), drishtiType: '7th_universal', label: DRISHTI_LABELS['7th_universal'] },
  ];

  if (planet === 'Mars') {
    targets.push(
      { house: wrap(3), drishtiType: '4th_mars_special', label: DRISHTI_LABELS['4th_mars_special'] },
      { house: wrap(7), drishtiType: '8th_mars_special', label: DRISHTI_LABELS['8th_mars_special'] }
    );
  } else if (planet === 'Jupiter') {
    targets.push(
      { house: wrap(4), drishtiType: '5th_jupiter_special', label: DRISHTI_LABELS['5th_jupiter_special'] },
      { house: wrap(8), drishtiType: '9th_jupiter_special', label: DRISHTI_LABELS['9th_jupiter_special'] }
    );
  } else if (planet === 'Saturn') {
    targets.push(
      { house: wrap(2), drishtiType: '3rd_saturn_special', label: DRISHTI_LABELS['3rd_saturn_special'] },
      { house: wrap(9), drishtiType: '10th_saturn_special', label: DRISHTI_LABELS['10th_saturn_special'] }
    );
  }

  return targets;
}

export function getHouseForSign(signIndex: number, lagnaIndex: number): number {
  return (((signIndex - lagnaIndex) % 12) + 12) % 12 + 1;
}

export function getSignForHouse(house: number, lagnaIndex: number): number {
  return (((lagnaIndex + house - 1) % 12) + 12) % 12;
}

export function getOrdinal(n: number): string {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

export function getBrowserTimezone(): string {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return tz && typeof tz === 'string' ? tz : 'UTC';
  } catch {
    return 'UTC';
  }
}

export function getDatePartsInTz(
  utcDate: Date,
  tz: string
): { year: number; month: number; day: number; hour: number; minute: number } {
  try {
    const fmt = new Intl.DateTimeFormat('en-CA', {
      timeZone: tz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    });
    const parts = fmt.formatToParts(utcDate);
    const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
    return {
      year: get('year'),
      month: get('month'),
      day: get('day'),
      hour: get('hour') % 24,
      minute: get('minute'),
    };
  } catch {
    return {
      year: utcDate.getUTCFullYear(),
      month: utcDate.getUTCMonth() + 1,
      day: utcDate.getUTCDate(),
      hour: utcDate.getUTCHours(),
      minute: utcDate.getUTCMinutes(),
    };
  }
}

export function formatDateOnlyInTz(utcIsoOrDate: string | Date, tz: string): string {
  const d = typeof utcIsoOrDate === 'string' ? new Date(utcIsoOrDate) : utcIsoOrDate;
  if (!Number.isFinite(d.getTime())) return '';
  const { year, month, day } = getDatePartsInTz(d, tz);
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function formatTimeHHmmInTz(utcIsoOrDate: string | Date, tz: string): string {
  const d = typeof utcIsoOrDate === 'string' ? new Date(utcIsoOrDate) : utcIsoOrDate;
  if (!Number.isFinite(d.getTime())) return '12:00';
  const { hour, minute } = getDatePartsInTz(d, tz);
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

export function formatDateDisplayInTz(utcIsoOrDate: string | Date, tz: string): string {
  const d = typeof utcIsoOrDate === 'string' ? new Date(utcIsoOrDate) : utcIsoOrDate;
  if (!Number.isFinite(d.getTime())) return '—';
  try {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: tz,
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(d);
  } catch {
    return d.toISOString().slice(0, 10);
  }
}

export function formatDateTimeInTz(utcIsoOrDate: string | Date, tz: string): string {
  const d = typeof utcIsoOrDate === 'string' ? new Date(utcIsoOrDate) : utcIsoOrDate;
  if (!Number.isFinite(d.getTime())) return '—';
  try {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: tz,
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).format(d);
  } catch {
    return `${d.toISOString().slice(0, 16).replace('T', ' ')} UTC`;
  }
}

export function getTimezoneShortLabel(utcDate: Date, tz: string): string {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      timeZoneName: 'short',
    }).formatToParts(utcDate);
    return parts.find((p) => p.type === 'timeZoneName')?.value || tz;
  } catch {
    return 'UTC';
  }
}

/**
 * Convert a wall-clock YYYY-MM-DD + HH:mm in an IANA timezone into a UTC Date.
 * Uses two-pass offset convergence to stay accurate across DST boundaries.
 */
export function localPartsToUtcDate(dateIso: string, timeHHmm: string, tz: string): Date | null {
  const dm = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateIso.trim());
  const tm = /^(\d{2}):(\d{2})$/.exec(timeHHmm.trim());
  if (!dm || !tm) return null;
  const year = Number(dm[1]);
  const month = Number(dm[2]);
  const day = Number(dm[3]);
  const hour = Number(tm[1]);
  const minute = Number(tm[2]);
  if (month < 1 || month > 12 || day < 1 || day > 31 || hour < 0 || hour > 23 || minute < 0 || minute > 59) {
    return null;
  }

  const desiredWallMs = Date.UTC(year, month - 1, day, hour, minute, 0, 0);
  let guessMs = desiredWallMs;
  for (let i = 0; i < 2; i += 1) {
    const p = getDatePartsInTz(new Date(guessMs), tz);
    const renderedMs = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, 0, 0);
    guessMs += desiredWallMs - renderedMs;
  }
  const resolved = new Date(guessMs);
  return Number.isFinite(resolved.getTime()) ? resolved : null;
}

export type TimeStepUnit = 'hour' | 'day' | 'week' | 'month' | 'year';

export function shiftInstant(date: Date, unit: TimeStepUnit, delta: number): Date {
  const next = new Date(date.getTime());
  if (unit === 'hour') {
    next.setTime(next.getTime() + delta * 3600_000);
  } else if (unit === 'day') {
    next.setUTCDate(next.getUTCDate() + delta);
  } else if (unit === 'week') {
    next.setUTCDate(next.getUTCDate() + delta * 7);
  } else if (unit === 'month') {
    const day = next.getUTCDate();
    next.setUTCDate(1);
    next.setUTCMonth(next.getUTCMonth() + delta);
    const maxDay = new Date(Date.UTC(next.getUTCFullYear(), next.getUTCMonth() + 1, 0)).getUTCDate();
    next.setUTCDate(Math.min(day, maxDay));
  } else {
    next.setUTCFullYear(next.getUTCFullYear() + delta);
  }
  // Clamp within backend supported ephemeris window (1900-01-01 to 2100-12-31)
  const minMs = Date.UTC(1900, 0, 1, 0, 0, 0);
  const maxMs = Date.UTC(2100, 11, 31, 23, 59, 0);
  if (next.getTime() < minMs) return new Date(minMs);
  if (next.getTime() > maxMs) return new Date(maxMs);
  return next;
}

export function formatDaysRemaining(hoursFromRef: number | null | undefined): {
  compact: string;
  label: string;
} {
  if (hoursFromRef == null || !Number.isFinite(hoursFromRef)) {
    return { compact: '—', label: 'Outside scan window' };
  }
  if (hoursFromRef <= 0) {
    return { compact: 'Now', label: 'Crossing now' };
  }
  if (hoursFromRef < 48) {
    const hrs = Math.max(1, Math.round(hoursFromRef));
    return { compact: `${hrs}h`, label: `${hrs} hour${hrs === 1 ? '' : 's'}` };
  }
  const days = Math.round(hoursFromRef / 24);
  return { compact: `${days}d`, label: `${days} day${days === 1 ? '' : 's'}` };
}

export const HOUSE_THEMES: Record<number, { title: string; short: string; summary: string }> = {
  1: {
    title: 'Self & Vitality',
    short: 'Lagna · Body & Outlook',
    summary: 'Physical vitality, personal orientation, temperament, and how you meet new chapters directly.',
  },
  2: {
    title: 'Resources & Speech',
    short: 'Dhana · Assets & Voice',
    summary: 'Earned savings, material security, voice, diet, family lineage, and core personal values.',
  },
  3: {
    title: 'Initiative & Craft',
    short: 'Sahaja · Effort & Skill',
    summary: 'Daily courage, writing, communication, siblings, short journeys, and hands-on experimentation.',
  },
  4: {
    title: 'Home & Inner Ground',
    short: 'Sukha · Foundation',
    summary: 'Emotional steadiness, residence, property, mother/caregivers, rest, and private life foundations.',
  },
  5: {
    title: 'Creativity & Discernment',
    short: 'Putra · Expression',
    summary: 'Creative output, intellect, romance, learning, children, and thoughtful long-horizon judgment.',
  },
  6: {
    title: 'Routine & Resolution',
    short: 'Ari · Work & Health Habits',
    summary: 'Daily schedules, service, physical maintenance, problem-solving, obligations, and skill sharpening.',
  },
  7: {
    title: 'Partnerships & Mirrors',
    short: 'Yuvati · One-to-One Bonds',
    summary: 'Spouse, close collaborators, agreements, public exchanges, and how others meet your initiatives.',
  },
  8: {
    title: 'Depth & Transition',
    short: 'Randhra · Renewal',
    summary: 'Shared resources, research, hidden patterns, endings that make room for renewal, and resilience.',
  },
  9: {
    title: 'Horizon & Meaning',
    short: 'Dharma · Guiding Principles',
    summary: 'Higher study, philosophy, mentors, ethics, long travel, and the beliefs guiding your direction.',
  },
  10: {
    title: 'Vocation & Visibility',
    short: 'Karma · Public Role',
    summary: 'Career direction, public responsibility, reputation, leadership, and tangible external contribution.',
  },
  11: {
    title: 'Networks & Gains',
    short: 'Labha · Community & Reach',
    summary: 'Allies, audiences, long-term aspirations, recurring income streams, and collective projects.',
  },
  12: {
    title: 'Rest & Synthesis',
    short: 'Vyaya · Release & Reflection',
    summary: 'Solitude, sleep, letting go, behind-the-scenes work, overseas ties, and inner recalibration.',
  },
};

export const PLANET_TRANSIT_NOTES: Record<TransitPlanetName, string> = {
  Sun: 'Illuminates priorities, visibility, and vitality in this house for roughly one month.',
  Moon: 'Shifts emotional weather, focus, and daily rhythm through this area over ~2.25 days.',
  Mars: 'Brings direct energy, urgency, and decisive action; watch for impatience where friction builds.',
  Mercury: 'Activates dialogue, planning, commerce, and close review of details and agreements.',
  Jupiter: 'Widens perspective, opens learning or supportive counsel, and highlights ethical growth.',
  Venus: 'Draws attention to harmony, taste, relationships, comfort, and collaborative goodwill.',
  Saturn: 'Tests structure, steadiness, and patience — rewarding sustained effort over shortcuts.',
  Rahu: 'Amplifies curiosity, unconventional pursuit, and outward experimentation in unfamiliar terrain.',
  Ketu: 'Encourages simplification, sharper discernment, and stepping back from unnecessary noise.',
};

export function extractNatalLagnaIndex(chart: CompiledChartJson | null | undefined): number | null {
  if (!chart) return null;
  const d1 = chart.vargas?.D1;
  if (d1 && typeof d1.ascendantSignIndex === 'number' && Number.isFinite(d1.ascendantSignIndex)) {
    return ((Math.trunc(d1.ascendantSignIndex) % 12) + 12) % 12;
  }
  const anyAsc = (chart as { ascendant?: { signIndex?: number; sign?: string } }).ascendant;
  if (anyAsc && typeof anyAsc.signIndex === 'number' && Number.isFinite(anyAsc.signIndex)) {
    return ((Math.trunc(anyAsc.signIndex) % 12) + 12) % 12;
  }
  if (anyAsc && typeof anyAsc.sign === 'string') {
    const idx = ZODIAC_SIGNS.findIndex((s) => s.toLowerCase() === anyAsc.sign!.trim().toLowerCase());
    if (idx >= 0) return idx;
  }
  return null;
}

export function getDignityShortBadge(planet: TransitPlanetSnapshot): { char: string; color: string } | null {
  if (planet.dignityFramework === 'node_excluded') return null;
  if (planet.signDignity === 'Exalted') return { char: 'E', color: '#6EE7B7' };
  if (planet.signDignity === 'Debilitated') return { char: 'D', color: '#FCA5A5' };
  if (planet.signDignity === 'Own Sign' || planet.signDignity === 'Moolatrikona') {
    return { char: 'O', color: '#93C5FD' };
  }
  return null;
}

export const DEFAULT_TRANSIT_PREFS: TransitDisplayPrefs = {
  mode: 'personal',
  universalLagnaIndex: 7, // Scorpio default for Universal mode exploration
  showAspects: false,
  showDegrees: false,
  showDaysLeft: false,
  isRealTime: false,
  selectedAspectPlanets: ['Mars', 'Jupiter', 'Saturn'],
  showDashaHighlights: true,
  manualMahadasha: null,
  manualAntardasha: null,
  manualPratyantardasha: null,
  tableView: 'planets',
};

const PREFS_KEY_PREFIX = 'cc_transit_tracker_v1:';

export function loadTransitPrefs(scope: string): TransitDisplayPrefs {
  if (typeof window === 'undefined') return DEFAULT_TRANSIT_PREFS;
  try {
    const raw = window.localStorage.getItem(`${PREFS_KEY_PREFIX}${scope || 'anon'}`);
    if (!raw) return DEFAULT_TRANSIT_PREFS;
    const parsed = JSON.parse(raw) as Partial<TransitDisplayPrefs>;
    const validPlanet = (v: unknown): v is TransitPlanetName =>
      typeof v === 'string' && (PLANET_ORDER as readonly string[]).includes(v);
    return {
      mode: parsed.mode === 'universal' ? 'universal' : 'personal',
      universalLagnaIndex:
        typeof parsed.universalLagnaIndex === 'number' &&
        parsed.universalLagnaIndex >= 0 &&
        parsed.universalLagnaIndex <= 11
          ? Math.trunc(parsed.universalLagnaIndex)
          : DEFAULT_TRANSIT_PREFS.universalLagnaIndex,
      showAspects: Boolean(parsed.showAspects),
      showDegrees: Boolean(parsed.showDegrees),
      showDaysLeft: Boolean(parsed.showDaysLeft),
      isRealTime: Boolean(parsed.isRealTime),
      selectedAspectPlanets: Array.isArray(parsed.selectedAspectPlanets)
        ? parsed.selectedAspectPlanets.filter(validPlanet)
        : DEFAULT_TRANSIT_PREFS.selectedAspectPlanets,
      showDashaHighlights:
        typeof parsed.showDashaHighlights === 'boolean'
          ? parsed.showDashaHighlights
          : DEFAULT_TRANSIT_PREFS.showDashaHighlights,
      manualMahadasha: validPlanet(parsed.manualMahadasha) ? parsed.manualMahadasha : null,
      manualAntardasha: validPlanet(parsed.manualAntardasha) ? parsed.manualAntardasha : null,
      manualPratyantardasha: validPlanet(parsed.manualPratyantardasha)
        ? parsed.manualPratyantardasha
        : null,
      tableView: parsed.tableView === 'houses' ? 'houses' : 'planets',
    };
  } catch {
    return DEFAULT_TRANSIT_PREFS;
  }
}

export function saveTransitPrefs(scope: string, prefs: TransitDisplayPrefs): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`${PREFS_KEY_PREFIX}${scope || 'anon'}`, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota or private-mode failures
  }
}
