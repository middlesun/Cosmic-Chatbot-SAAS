import { computeAllVargasFromPlanets } from '../../../lib/chartMetaAndVarga';
import type { CompiledChartJson, PlanetPosition } from '../ChartViewer';
import { PREVIEW_CHART_JSON, PREVIEW_PROFILES } from '../previewFixtures';
import type {
  BridgeProvenanceClient,
  ChartIntelligenceHouseFrame,
  ChartIntelligenceSliceKey,
  EpistemicEnvelopeClient,
  IntelligenceCacheMeta,
  IntelligenceProfileMeta,
  IntelligenceSliceResponse,
  IntelligenceSummaryResponse,
  LineageInspectionPayloadClient,
} from './intelligenceTypes';

export const PREVIEW_INTELLIGENCE_PROFILES: IntelligenceProfileMeta[] = [
  ...PREVIEW_PROFILES.map((p) => ({
    id: p.id,
    name: `${p.short_name || p.name} (Preview Sample Chart)`,
    short_name: p.short_name ?? 'Sample',
    is_default: Boolean(p.is_default),
    birth_date: p.birth_date || '1992-08-14',
    birth_time: '09:15:00',
    birth_city: p.birth_city || 'Mumbai',
    birth_state: null,
    birth_country: p.birth_country || 'India',
    latitude: 19.076,
    longitude: 72.8777,
    timezone_offset: 5.5,
    is_activated: true,
    updated_at: '2026-11-17T00:00:00.000Z',
  })),
  {
    id: 'preview-prof-2',
    name: 'Priya Sharma (Preview Sample Chart)',
    short_name: 'Priya',
    is_default: false,
    birth_date: '1994-11-22',
    birth_time: '16:40:00',
    birth_city: 'Delhi',
    birth_state: null,
    birth_country: 'India',
    latitude: 28.6139,
    longitude: 77.209,
    timezone_offset: 5.5,
    is_activated: true,
    updated_at: '2026-11-17T00:00:00.000Z',
  },
];

const PRIYA_TAURUS_HOUSES = [
  { houseNumber: 1, entityRef: 'house:1', sign: 'Taurus', lord: 'Venus', savBindus: 33, bhavabalaVirupas: 512 },
  { houseNumber: 2, entityRef: 'house:2', sign: 'Gemini', lord: 'Mercury', savBindus: 29, bhavabalaVirupas: 448 },
  { houseNumber: 3, entityRef: 'house:3', sign: 'Cancer', lord: 'Moon', savBindus: 26, bhavabalaVirupas: 410 },
  { houseNumber: 4, entityRef: 'house:4', sign: 'Leo', lord: 'Sun', savBindus: 31, bhavabalaVirupas: 472 },
  { houseNumber: 5, entityRef: 'house:5', sign: 'Virgo', lord: 'Mercury', savBindus: 28, bhavabalaVirupas: 438 },
  { houseNumber: 6, entityRef: 'house:6', sign: 'Libra', lord: 'Venus', savBindus: 25, bhavabalaVirupas: 402 },
  { houseNumber: 7, entityRef: 'house:7', sign: 'Scorpio', lord: 'Mars', savBindus: 30, bhavabalaVirupas: 465 },
  { houseNumber: 8, entityRef: 'house:8', sign: 'Sagittarius', lord: 'Jupiter', savBindus: 23, bhavabalaVirupas: 382 },
  { houseNumber: 9, entityRef: 'house:9', sign: 'Capricorn', lord: 'Saturn', savBindus: 32, bhavabalaVirupas: 498 },
  { houseNumber: 10, entityRef: 'house:10', sign: 'Aquarius', lord: 'Saturn', savBindus: 35, bhavabalaVirupas: 548 },
  { houseNumber: 11, entityRef: 'house:11', sign: 'Pisces', lord: 'Jupiter', savBindus: 31, bhavabalaVirupas: 480 },
  { houseNumber: 12, entityRef: 'house:12', sign: 'Aries', lord: 'Mars', savBindus: 22, bhavabalaVirupas: 374 },
];

function computeIntervalProgress(startUtc: string, endUtcExclusive: string, targetDateIso: string): number {
  const start = Date.parse(startUtc);
  const end = Date.parse(endUtcExclusive);
  const target = Date.parse(`${targetDateIso}T12:00:00.000Z`);
  if (!Number.isFinite(start) || !Number.isFinite(end) || !Number.isFinite(target) || end <= start) {
    return 0.5;
  }
  const raw = (target - start) / (end - start);
  return Math.max(0.02, Math.min(0.98, Math.round(raw * 100) / 100));
}

function resolvePreviewDashaForDate(
  profileId: string,
  targetDateIso: string
): {
  activeDashaStack: { mahadasha: string; antardasha: string; pratyantardasha: string };
  activeIntervals: Array<{
    intervalId: string;
    level: string;
    lord: string;
    startUtc: string;
    endUtcExclusive: string;
    progressFraction: number;
  }>;
} {
  const dateStr = /^\d{4}-\d{2}-\d{2}$/.test(targetDateIso) ? targetDateIso : '2026-11-17';

  if (profileId === 'preview-prof-2') {
    let md = { lord: 'Venus', start: '2016-06-15T00:00:00.000Z', end: '2036-06-15T00:00:00.000Z' };
    let ad = { lord: 'Moon', start: '2025-10-01T00:00:00.000Z', end: '2027-06-01T00:00:00.000Z' };
    let pd = { lord: 'Mars', start: '2026-10-20T00:00:00.000Z', end: '2026-12-28T00:00:00.000Z' };

    if (dateStr >= '2042-06-15') {
      md = { lord: 'Moon', start: '2042-06-15T00:00:00.000Z', end: '2052-06-15T00:00:00.000Z' };
      ad = { lord: 'Moon', start: '2042-06-15T00:00:00.000Z', end: '2043-04-15T00:00:00.000Z' };
      pd = { lord: 'Mars', start: '2042-08-01T00:00:00.000Z', end: '2042-09-20T00:00:00.000Z' };
    } else if (dateStr >= '2036-06-15') {
      md = { lord: 'Sun', start: '2036-06-15T00:00:00.000Z', end: '2042-06-15T00:00:00.000Z' };
      if (dateStr >= '2037-04-03') {
        ad = { lord: 'Mars', start: '2037-04-03T00:00:00.000Z', end: '2037-08-09T00:00:00.000Z' };
        pd = { lord: 'Jupiter', start: '2037-05-01T00:00:00.000Z', end: '2037-06-10T00:00:00.000Z' };
      } else {
        ad = { lord: 'Sun', start: '2036-06-15T00:00:00.000Z', end: '2036-10-03T00:00:00.000Z' };
        pd = { lord: 'Saturn', start: '2036-07-15T00:00:00.000Z', end: '2036-08-20T00:00:00.000Z' };
      }
    } else if (dateStr >= '2028-08-01') {
      ad = { lord: 'Rahu', start: '2028-08-01T00:00:00.000Z', end: '2031-08-01T00:00:00.000Z' };
      pd =
        dateStr >= '2030-01-01'
          ? { lord: 'Saturn', start: '2030-01-01T00:00:00.000Z', end: '2030-06-22T00:00:00.000Z' }
          : { lord: 'Jupiter', start: '2028-12-25T00:00:00.000Z', end: '2029-05-20T00:00:00.000Z' };
    } else if (dateStr >= '2027-06-01') {
      ad = { lord: 'Mars', start: '2027-06-01T00:00:00.000Z', end: '2028-08-01T00:00:00.000Z' };
      pd = { lord: 'Saturn', start: '2027-09-01T00:00:00.000Z', end: '2027-11-10T00:00:00.000Z' };
    } else if (dateStr >= '2025-10-01') {
      if (dateStr >= '2027-03-26') {
        pd = { lord: 'Jupiter', start: '2027-03-26T00:00:00.000Z', end: '2027-06-01T00:00:00.000Z' };
      } else if (dateStr >= '2026-12-28') {
        pd = { lord: 'Rahu', start: '2026-12-28T00:00:00.000Z', end: '2027-03-26T00:00:00.000Z' };
      } else if (dateStr < '2026-10-20') {
        pd = { lord: 'Moon', start: '2025-10-01T00:00:00.000Z', end: '2026-10-20T00:00:00.000Z' };
      }
    } else {
      ad = { lord: 'Sun', start: '2024-10-01T00:00:00.000Z', end: '2025-10-01T00:00:00.000Z' };
      pd = { lord: 'Venus', start: '2024-11-15T00:00:00.000Z', end: '2025-01-15T00:00:00.000Z' };
    }

    return {
      activeDashaStack: {
        mahadasha: md.lord,
        antardasha: ad.lord,
        pratyantardasha: pd.lord,
      },
      activeIntervals: [
        {
          intervalId: `md-${md.lord.toLowerCase()}`,
          level: 'mahadasha',
          lord: md.lord,
          startUtc: md.start,
          endUtcExclusive: md.end,
          progressFraction: computeIntervalProgress(md.start, md.end, dateStr),
        },
        {
          intervalId: `ad-${ad.lord.toLowerCase()}`,
          level: 'antardasha',
          lord: ad.lord,
          startUtc: ad.start,
          endUtcExclusive: ad.end,
          progressFraction: computeIntervalProgress(ad.start, ad.end, dateStr),
        },
        {
          intervalId: `pd-${pd.lord.toLowerCase()}`,
          level: 'pratyantardasha',
          lord: pd.lord,
          startUtc: pd.start,
          endUtcExclusive: pd.end,
          progressFraction: computeIntervalProgress(pd.start, pd.end, dateStr),
        },
      ],
    };
  }

  let md = { lord: 'Saturn', start: '2018-04-10T00:00:00.000Z', end: '2037-04-10T00:00:00.000Z' };
  let ad = { lord: 'Jupiter', start: '2025-11-04T00:00:00.000Z', end: '2028-05-17T00:00:00.000Z' };
  let pd = { lord: 'Mercury', start: '2026-09-20T00:00:00.000Z', end: '2027-01-28T00:00:00.000Z' };

  if (dateStr >= '2037-04-10') {
    md = { lord: 'Mercury', start: '2037-04-10T00:00:00.000Z', end: '2054-04-10T00:00:00.000Z' };
    ad = { lord: 'Mercury', start: '2037-04-10T00:00:00.000Z', end: '2039-09-07T00:00:00.000Z' };
    pd = { lord: 'Ketu', start: '2037-08-12T00:00:00.000Z', end: '2037-10-01T00:00:00.000Z' };
  } else if (dateStr >= '2028-05-17') {
    ad = { lord: 'Mercury', start: '2028-05-17T00:00:00.000Z', end: '2031-01-25T00:00:00.000Z' };
    pd =
      dateStr >= '2029-06-01'
        ? { lord: 'Venus', start: '2029-04-15T00:00:00.000Z', end: '2029-09-25T00:00:00.000Z' }
        : { lord: 'Mercury', start: '2028-05-17T00:00:00.000Z', end: '2028-10-05T00:00:00.000Z' };
  } else if (dateStr >= '2025-11-04') {
    if (dateStr >= '2027-03-20') {
      pd = { lord: 'Venus', start: '2027-03-20T00:00:00.000Z', end: '2027-08-22T00:00:00.000Z' };
    } else if (dateStr >= '2027-01-28') {
      pd = { lord: 'Ketu', start: '2027-01-28T00:00:00.000Z', end: '2027-03-20T00:00:00.000Z' };
    } else if (dateStr < '2026-09-20') {
      pd = { lord: 'Saturn', start: '2026-04-25T00:00:00.000Z', end: '2026-09-20T00:00:00.000Z' };
    }
  } else {
    ad = { lord: 'Rahu', start: '2023-01-04T00:00:00.000Z', end: '2025-11-04T00:00:00.000Z' };
    pd = { lord: 'Moon', start: '2024-06-10T00:00:00.000Z', end: '2024-09-05T00:00:00.000Z' };
  }

  return {
    activeDashaStack: {
      mahadasha: md.lord,
      antardasha: ad.lord,
      pratyantardasha: pd.lord,
    },
    activeIntervals: [
      {
        intervalId: `md-${md.lord.toLowerCase()}`,
        level: 'mahadasha',
        lord: md.lord,
        startUtc: md.start,
        endUtcExclusive: md.end,
        progressFraction: computeIntervalProgress(md.start, md.end, dateStr),
      },
      {
        intervalId: `ad-${ad.lord.toLowerCase()}`,
        level: 'antardasha',
        lord: ad.lord,
        startUtc: ad.start,
        endUtcExclusive: ad.end,
        progressFraction: computeIntervalProgress(ad.start, ad.end, dateStr),
      },
      {
        intervalId: `pd-${pd.lord.toLowerCase()}`,
        level: 'pratyantardasha',
        lord: pd.lord,
        startUtc: pd.start,
        endUtcExclusive: pd.end,
        progressFraction: computeIntervalProgress(pd.start, pd.end, dateStr),
      },
    ],
  };
}

function buildPreviewPeriodLordDossiers(
  profileId: string,
  stack: { mahadasha: string; antardasha: string; pratyantardasha: string }
) {
  const isPriya = profileId === 'preview-prof-2';
  const roleMap: Record<string, { houses: number[]; role: string; summary: string; domain: string }> = isPriya
    ? {
        Venus: {
          houses: [1, 6],
          role: 'Lagnesh & 6th Lord (Swakshetra)',
          summary: 'Taurus Lagnesh in H6 Libra reinforces disciplined service, health, and steady creative refinement.',
          domain: 'career',
        },
        Moon: {
          houses: [3],
          role: '3rd Lord in H2 Gemini',
          summary: 'Communication, family voice, and resource articulation operate cleanly through H2 Gemini.',
          domain: 'wealth',
        },
        Mars: {
          houses: [7, 12],
          role: '7th & 12th Lord in H3 Cancer',
          summary: 'Activates partnership and relocation dynamics with mindful emotional pacing required.',
          domain: 'relationships',
        },
        Rahu: {
          houses: [11],
          role: 'H11 Pisces Amplifier (Nakshatra Dispositor Jupiter)',
          summary: 'Channels unconventional networks, income expansion, and cross-border collaborations.',
          domain: 'wealth',
        },
        Saturn: {
          houses: [9, 10],
          role: 'Yogakaraka · 9th & 10th Lord in H10 Aquarius',
          summary: 'Premier dharma–karma yogakaraka governing enduring authority and public leadership.',
          domain: 'career',
        },
        Jupiter: {
          houses: [8, 11],
          role: '8th & 11th Lord in H7 Scorpio',
          summary: 'Supports joint ventures, strategic alliances, and shared financial gains.',
          domain: 'relationships',
        },
        Mercury: {
          houses: [2, 5],
          role: '2nd & 5th Lord (Wealth & Intellect)',
          summary: 'Anchors analytical wealth planning, speech, and advisory discernment.',
          domain: 'wealth',
        },
        Sun: {
          houses: [4],
          role: '4th Lord in H7 Scorpio',
          summary: 'Focuses domestic foundations and collaborative leadership clarity.',
          domain: 'relationships',
        },
        Ketu: {
          houses: [5],
          role: 'H5 Virgo Discerner (Dispositor Mercury)',
          summary: 'Deepens contemplative scholarship, editing, and non-attached mastery.',
          domain: 'spirituality',
        },
      }
    : {
        Saturn: {
          houses: [5, 6],
          role: '5th & 6th Lord (Swakshetra)',
          summary: 'Macro chapter rewards methodical craft, disciplined study (H5 Swakshetra), and steady compounding.',
          domain: 'education',
        },
        Jupiter: {
          houses: [1, 4, 7],
          role: '4th & 7th Lord in Lagna (Digbala)',
          summary: 'Highlights advisory credibility (H1 Digbala + D9 Exaltation) and partnership/foundation growth.',
          domain: 'relationships',
        },
        Mercury: {
          houses: [1, 10, 12],
          role: 'Lagnesh & 10th Lord (H12 D1 / H11 KP)',
          summary: 'Activates Lagna–10th career identity, structured writing, and strategic synthesis.',
          domain: 'career',
        },
        Rahu: {
          houses: [6],
          role: 'H6 Aquarius Strategist (Dispositor Saturn)',
          summary: 'Drives problem-solving endurance, systems engineering, and competitive clarity.',
          domain: 'career',
        },
        Venus: {
          houses: [2, 9],
          role: '2nd & 9th Lord (Dhana & Dharma Benefic)',
          summary: 'Strengthens resource stewardship, advisory harmony, and D9 Swakshetra grace.',
          domain: 'wealth',
        },
        Ketu: {
          houses: [12],
          role: 'H12 Leo Detachment Axis (Dispositor Sun)',
          summary: 'Supports synthesis, quiet research, and selective prioritization.',
          domain: 'spirituality',
        },
        Moon: {
          houses: [11],
          role: '11th Lord in H1 Virgo (Gajakesari)',
          summary: 'Connects personal presence with supportive peer networks and steady gains.',
          domain: 'social_influence',
        },
        Mars: {
          houses: [3, 8],
          role: '3rd & 8th Lord in H9 Taurus',
          summary: 'Channels courageous research, travel, and transformational persistence.',
          domain: 'education',
        },
        Sun: {
          houses: [12],
          role: '12th Lord in H11 Cancer',
          summary: 'Links behind-the-scenes institutional stewardship with broad recognition.',
          domain: 'career',
        },
      };

  const levels: Array<{ level: 'mahadasha' | 'antardasha' | 'pratyantardasha'; lord: string; id: string }> = [
    { level: 'mahadasha', lord: stack.mahadasha, id: `vim-md-${stack.mahadasha.toLowerCase()}` },
    { level: 'antardasha', lord: stack.antardasha, id: `vim-ad-${stack.antardasha.toLowerCase()}` },
    { level: 'pratyantardasha', lord: stack.pratyantardasha, id: `vim-pd-${stack.pratyantardasha.toLowerCase()}` },
  ];

  const byPlanet = new Map<string, Array<{ level: 'mahadasha' | 'antardasha' | 'pratyantardasha'; id: string }>>();
  for (const entry of levels) {
    const existing = byPlanet.get(entry.lord) || [];
    existing.push({ level: entry.level, id: entry.id });
    byPlanet.set(entry.lord, existing);
  }

  return Array.from(byPlanet.entries()).map(([planet, occurrences]) => {
    const info = roleMap[planet] || {
      houses: [1],
      role: `${planet} natal period governor`,
      summary: `${planet} activates its natal house placements across the selected reference date.`,
      domain: 'career',
    };
    return {
      plidId: `plid-${planet.toLowerCase()}`,
      planet,
      activeAtLevels: occurrences.map((o) => o.level),
      intervalIds: occurrences.map((o) => o.id),
      temporalAuthority: occurrences.map((o) => ({
        authorityId: `ta-${planet.toLowerCase()}-${o.level}`,
        lord: planet,
        hierarchyLevel: o.level,
        intervalId: o.id,
        authorityCodes: [o.level === 'mahadasha' ? 'primary_period_governor' : 'period_co_governor'],
        activatedHouseNumbers: info.houses,
        functionalRole: info.role,
      })),
      linkedK08ResponsibilityIds: [`pr-${planet.toLowerCase()}-primary`],
      k08NatalDossierSummary: info.summary,
      domainOrientations: {
        [info.domain]: 'deliverable_with_support',
      },
      activatedConfigurationIds: [],
      activeDependencyRefs: [`planet:${planet}`],
      activeBottleneckRefs: [],
      residualConstraints: [`Evaluated for active ${occurrences.map((o) => o.level).join(' + ')} authority.`],
    };
  });
}

function applyPriyaOverviewOverrides(
  base: Record<string, unknown>,
  targetDateIso = '2026-11-17'
): Record<string, unknown> {
  const priyaTiming = resolvePreviewDashaForDate('preview-prof-2', targetDateIso);
  const baseAnchors = (base.anchors && typeof base.anchors === 'object'
    ? (base.anchors as Record<string, unknown>)
    : {});
  return {
    ...base,
    anchors: {
      ...baseAnchors,
      ascendant: {
        entityRef: 'ascendant:Ascendant',
        sign: 'Taurus',
        degreeInSign: 18.45,
        dms: '18°27′',
        nakshatra: 'Rohini',
        pada: 3,
        lagnesh: 'Venus',
      },
      sun: {
        entityRef: 'planet:Sun',
        sign: 'Scorpio',
        house: 7,
        degreeInSign: 6.18,
        dms: '06°11′',
        nakshatra: 'Anuradha',
        dignity: 'Friendly',
      },
      moon: {
        entityRef: 'planet:Moon',
        sign: 'Gemini',
        house: 2,
        degreeInSign: 22.1,
        dms: '22°06′',
        nakshatra: 'Punarvasu',
        pada: 1,
        dignity: 'Neutral',
      },
    },
    activeDashaStack: priyaTiming.activeDashaStack,
    activeIntervals: priyaTiming.activeIntervals,
    shadbalaRankings: [
      { entityRef: 'planet:Jupiter', planet: 'Jupiter', totalRupas: 10.53, bphsMinRupas: 6.5, bphsUncappedRatio: 1.62, meetsMinimum: true, sign: 'Scorpio', house: 7, dignity: 'Friendly', isRetrograde: false, isCombust: false },
      { entityRef: 'planet:Saturn', planet: 'Saturn', totalRupas: 7.55, bphsMinRupas: 5.0, bphsUncappedRatio: 1.51, meetsMinimum: true, sign: 'Aquarius', house: 10, dignity: 'Moolatrikona', isRetrograde: false, isCombust: false },
      { entityRef: 'planet:Venus', planet: 'Venus', totalRupas: 7.42, bphsMinRupas: 5.5, bphsUncappedRatio: 1.35, meetsMinimum: true, sign: 'Libra', house: 6, dignity: 'Swakshetra (Own Sign)', isRetrograde: true, isCombust: false },
      { entityRef: 'planet:Moon', planet: 'Moon', totalRupas: 7.26, bphsMinRupas: 6.0, bphsUncappedRatio: 1.21, meetsMinimum: true, sign: 'Gemini', house: 2, dignity: 'Neutral', isRetrograde: false, isCombust: false },
      { entityRef: 'planet:Mercury', planet: 'Mercury', totalRupas: 7.98, bphsMinRupas: 7.0, bphsUncappedRatio: 1.14, meetsMinimum: true, sign: 'Libra', house: 6, dignity: 'Friendly', isRetrograde: false, isCombust: false },
      { entityRef: 'planet:Sun', planet: 'Sun', totalRupas: 6.89, bphsMinRupas: 6.5, bphsUncappedRatio: 1.06, meetsMinimum: true, sign: 'Scorpio', house: 7, dignity: 'Friendly', isRetrograde: false, isCombust: false },
      { entityRef: 'planet:Mars', planet: 'Mars', totalRupas: 4.55, bphsMinRupas: 5.0, bphsUncappedRatio: 0.91, meetsMinimum: false, sign: 'Cancer', house: 3, dignity: 'Debilitated', isRetrograde: false, isCombust: false },
    ],
    structuralGovernanceHubs: [
      { entityRef: 'planet:Saturn', planet: 'Saturn', role: 'Yogakaraka · 9th & 10th Lord', governedHouses: [9, 10], isLagnesh: false, isYogakaraka: true, isConditionalMaraka: false },
      { entityRef: 'planet:Venus', planet: 'Venus', role: 'Lagnesh & 6th Lord', governedHouses: [1, 6], isLagnesh: true, isYogakaraka: false, isConditionalMaraka: false },
      { entityRef: 'planet:Mercury', planet: 'Mercury', role: '2nd & 5th Lord (Wealth & Intellect)', governedHouses: [2, 5], isLagnesh: false, isYogakaraka: false, isConditionalMaraka: true },
      { entityRef: 'planet:Mars', planet: 'Mars', role: '7th & 12th Lord', governedHouses: [7, 12], isLagnesh: false, isYogakaraka: false, isConditionalMaraka: true },
      { entityRef: 'planet:Jupiter', planet: 'Jupiter', role: '8th & 11th Lord', governedHouses: [8, 11], isLagnesh: false, isYogakaraka: false, isConditionalMaraka: false },
    ],
    houseExtremes: {
      savByHouse: PRIYA_TAURUS_HOUSES,
      strongestSavHouse: PRIYA_TAURUS_HOUSES[9],
      weakestSavHouse: PRIYA_TAURUS_HOUSES[11],
    },
  };
}

function applyPriyaSliceOverrides(
  sliceKey: ChartIntelligenceSliceKey,
  data: Record<string, unknown>,
  targetDateIso = '2026-11-17'
): Record<string, unknown> {
  if (sliceKey === 'overview') {
    return applyPriyaOverviewOverrides(data, targetDateIso);
  }
  if (sliceKey === 'ascendant') {
    const asc = (data.ascendant && typeof data.ascendant === 'object'
      ? (data.ascendant as Record<string, unknown>)
      : {});
    return {
      ...data,
      ascendant: {
        ...asc,
        sign: 'Taurus',
        longitudeDeg: 48.45,
        degreeInSign: 18.45,
        dms: '18°27′',
        nakshatra: 'Rohini',
        nakshatraLord: 'Moon',
        pada: 3,
        subLord: 'Saturn',
      },
      lagneshPlanet: 'Venus',
    };
  }
  if (sliceKey === 'houses' && Array.isArray(data.houses)) {
    return {
      ...data,
      houses: (data.houses as Array<Record<string, unknown>>).map((row) => {
        const num = Number(row.houseNumber);
        const mapped = PRIYA_TAURUS_HOUSES.find((h) => h.houseNumber === num);
        if (!mapped) return row;
        return {
          ...row,
          wholeSignName: mapped.sign,
          activeFrameSign: mapped.sign,
          sign: mapped.sign,
          bhaveshaSubject: mapped.lord,
          lord: mapped.lord,
          savBindus: mapped.savBindus,
          bhavabalaVirupas: mapped.bhavabalaVirupas,
        };
      }),
    };
  }
  if (sliceKey === 'temporal') {
    const priyaTiming = resolvePreviewDashaForDate('preview-prof-2', targetDateIso);
    const existingT02 =
      data.t02Periods && typeof data.t02Periods === 'object'
        ? (data.t02Periods as Record<string, unknown>)
        : {};
    return {
      ...data,
      activeStack: priyaTiming.activeDashaStack,
      activeDashaStack: priyaTiming.activeDashaStack,
      activeIntervals: priyaTiming.activeIntervals,
      t02Periods: {
        ...existingT02,
        activeStack: priyaTiming.activeDashaStack,
        activeIntervals: priyaTiming.activeIntervals,
      },
      periodLordDossiers: buildPreviewPeriodLordDossiers(
        'preview-prof-2',
        priyaTiming.activeDashaStack
      ),
    };
  }
  return data;
}

const PREVIEW_BRIDGE: BridgeProvenanceClient = {
  bridgeStatus: 'full_canonical',
  provenanceSource: 'Sample Birth Chart',
  upgradedStrengthLocally: true,
  canonicalStrengthStatus: 'verified_local',
  nodeConvention: 'mean',
  ayanamsa: 'Lahiri',
  houseFrameSupport: { wholeSign: true, sripati: true, placidusKp: true },
  missingInputs: [],
  caveats: [
    'Sample chart overview. Sign in to explore full insights on your own birth profile.',
  ],
  datasetReadiness: {
    minimumChartReady: true,
    comprehensiveFoundationalReady: true,
    completenessRatio: 1,
  },
};

function makeCacheMeta(targetDateIso: string): IntelligenceCacheMeta {
  return {
    engineBundleVersion: 'preview.dev08b.2.0',
    natalCacheIdentityHash: 'preview-natal-sample',
    temporalCacheIdentityHash: `preview-temporal-${targetDateIso}`,
    cacheTier: 'memory_hit',
    natalReusedFromCache: true,
    computedAtUtc: '2026-11-17T08:00:00.000Z',
  };
}

function makeEpistemic(
  overrides?: Partial<EpistemicEnvelopeClient>
): EpistemicEnvelopeClient {
  return {
    epistemicCategory: 'a08_multidimensional_vector',
    epistemicLabel: 'Chart Overview · Sample Profile',
    measurementState: 'measured',
    trustCeiling: 'usable',
    empiricalStatus: 'not_validated',
    compositeAuthorized: false,
    conventionTags: ['preview_sample_chart', 'ayanamsa:Lahiri', 'node:mean'],
    caveats: PREVIEW_BRIDGE.caveats,
    ...overrides,
  };
}

function buildPreviewFootprintRaw(houseFrame: ChartIntelligenceHouseFrame): Array<{
  planet: string;
  occupied: number[];
  governed: number[];
  aspected: number[];
}> {
  const mercuryHouse = houseFrame === 'placidus' ? 11 : 12;
  const mercuryAspected = houseFrame === 'placidus' ? 5 : 6;
  return [
    { planet: 'Sun', occupied: [11], governed: [12], aspected: [5] },
    { planet: 'Moon', occupied: [1], governed: [11], aspected: [7] },
    { planet: 'Mars', occupied: [9], governed: [3, 8], aspected: [12, 3, 4] },
    { planet: 'Mercury', occupied: [mercuryHouse], governed: [1, 10], aspected: [mercuryAspected] },
    { planet: 'Jupiter', occupied: [1], governed: [4, 7], aspected: [5, 7, 9] },
    { planet: 'Venus', occupied: [11], governed: [2, 9], aspected: [5] },
    { planet: 'Saturn', occupied: [5], governed: [5, 6], aspected: [7, 11, 2] },
    { planet: 'Rahu', occupied: [4], governed: [], aspected: [8, 10, 12] },
    { planet: 'Ketu', occupied: [10], governed: [], aspected: [2, 4, 6] },
  ];
}

function buildPreviewFootprintMatrix(houseFrame: ChartIntelligenceHouseFrame) {
  return buildPreviewFootprintRaw(houseFrame).map((item) => ({
    planet: item.planet,
    entityRef: `planet:${item.planet}`,
    occupiedHouses: item.occupied,
    governedHouses: item.governed,
    aspectedHouses: item.aspected,
    aspectedPlanets: item.planet === 'Jupiter' ? ['Saturn'] : item.planet === 'Saturn' ? ['Sun', 'Venus'] : [],
    associatedPlanets: item.planet === 'Jupiter' ? ['Moon'] : item.planet === 'Sun' ? ['Venus'] : [],
    uniqueConnectedD1Count: item.occupied.length + item.governed.length + item.aspected.length,
    indirectReachabilityCount: 4,
    houses: Array.from({ length: 12 }, (_, idx) => {
      const h = idx + 1;
      const types: Array<'occupied' | 'governed' | 'aspected'> = [];
      if (item.occupied.includes(h)) types.push('occupied');
      if (item.governed.includes(h)) types.push('governed');
      if (item.aspected.includes(h)) types.push('aspected');
      return { houseNumber: h, types, intensityCount: types.length };
    }),
  }));
}

function buildPreviewChartStructureProfile(
  houseFrame: ChartIntelligenceHouseFrame
): Record<string, unknown> {
  const isPlacidus = houseFrame === 'placidus';
  return {
    compositeAuthorized: false,
    houseFrame,
    lagnaElement: 'earth',
    lagnaModality: 'dual',
    elements: {
      fire: { count: 2, planets: ['Mercury', 'Rahu'] },
      earth: { count: 4, planets: ['Moon', 'Mars', 'Jupiter', 'Saturn'] },
      air: { count: 1, planets: ['Ketu'] },
      water: { count: 2, planets: ['Sun', 'Venus'] },
    },
    modalities: {
      movable: { count: 3, planets: ['Sun', 'Venus', 'Saturn'] },
      fixed: { count: 2, planets: ['Mars', 'Mercury'] },
      dual: { count: 4, planets: ['Moon', 'Jupiter', 'Rahu', 'Ketu'] },
    },
    angularity: isPlacidus
      ? {
          kendra: { houses: [1, 4, 7, 10], count: 4, planets: ['Moon', 'Jupiter', 'Rahu', 'Ketu'] },
          panapara: { houses: [2, 5, 8, 11], count: 4, planets: ['Sun', 'Venus', 'Saturn', 'Mercury'] },
          apoklima: { houses: [3, 6, 9, 12], count: 1, planets: ['Mars'] },
        }
      : {
          kendra: { houses: [1, 4, 7, 10], count: 4, planets: ['Moon', 'Jupiter', 'Rahu', 'Ketu'] },
          panapara: { houses: [2, 5, 8, 11], count: 3, planets: ['Sun', 'Venus', 'Saturn'] },
          apoklima: { houses: [3, 6, 9, 12], count: 2, planets: ['Mars', 'Mercury'] },
        },
    hemispheres: {
      easternH10ToH3: { count: 6, planets: ['Ketu', 'Sun', 'Venus', 'Mercury', 'Moon', 'Jupiter'] },
      westernH4ToH9: { count: 3, planets: ['Rahu', 'Saturn', 'Mars'] },
      lowerHorizonH1ToH6: { count: 4, planets: ['Moon', 'Jupiter', 'Rahu', 'Saturn'] },
      upperHorizonH7ToH12: { count: 5, planets: ['Mars', 'Ketu', 'Sun', 'Venus', 'Mercury'] },
    },
    sect: {
      chartSect: 'diurnal',
      sunHouse: 11,
      diurnalPlanets: ['Sun', 'Jupiter', 'Saturn'],
      nocturnalPlanets: ['Moon', 'Venus', 'Mars'],
    },
    robustnessMultiFactor: {
      robustCoreCounts: { robustFindingsCount: 18, provisionalFindingsCount: 2 },
      emergentPatternsCount: 4,
      structuralBalanceProfilesCount: 3,
      redundancyPathwaysCount: 2,
      sensitivityChangesCount: 1,
    },
  };
}

function buildPreviewOverviewData(
  houseFrame: ChartIntelligenceHouseFrame = 'whole_sign',
  targetDateIso = '2026-11-17'
): Record<string, unknown> {
  const sampleTiming = resolvePreviewDashaForDate('preview-prof-1', targetDateIso);
  return {
    houseFrame,
    anchors: {
    ascendant: {
      entityRef: 'ascendant:Ascendant',
      sign: 'Virgo',
      degreeInSign: 14.32,
      dms: '14°19′',
      nakshatra: 'Hasta',
      pada: 2,
      lagnesh: 'Mercury',
    },
    sun: {
      entityRef: 'planet:Sun',
      sign: 'Cancer',
      house: 11,
      degreeInSign: 27.9,
      dms: '27°54′',
      nakshatra: 'Ashlesha',
      dignity: 'Friendly',
    },
    moon: {
      entityRef: 'planet:Moon',
      sign: 'Virgo',
      house: 1,
      degreeInSign: 18.4,
      dms: '18°24′',
      nakshatra: 'Hasta',
      pada: 3,
      dignity: 'Neutral',
    },
  },
  houseFrameSupport: { wholeSign: true, sripati: true, placidusKp: true },
  kpAvailable: true,
  robustCoreCounts: { robustFindingsCount: 18, provisionalFindingsCount: 2 },
  configurationCounts: { qualifiedYogasCount: 2, qualifiedDoshasCount: 2 },
  qualifiedYogasPreview: [
    { configurationId: 'gaja_kesari', name: 'Gajakesari Yoga', qualificationState: 'qualified' },
    { configurationId: 'parashari_trikona_dharma', name: 'Trikona–Kendra Drishti Sambandha', qualificationState: 'qualified' },
  ],
  doshaHighlightsPreview: [
    {
      configurationId: 'shani_mangala_drishti',
      name: 'Saturn–Mars Mutual Aspect',
      qualificationState: 'qualified',
    },
  ],
  deliverabilityFingerprints: [
    { id: 'NDS-02', summary: 'Strong 10th & 11th house advisory pathway readiness.' },
  ],
  temporalFingerprints: [
    { id: 'K09-01', summary: 'Saturn–Jupiter period aligns with 10th-house transit support.' },
  ],
  activeDashaStack: sampleTiming.activeDashaStack,
  activeIntervals: sampleTiming.activeIntervals,
  domainPulse: [
    {
      domainId: 'career',
      entityRef: 'domain:career',
      label: 'Career & Vocation',
      natalDeliverabilityStatus: 'deliverable_with_support',
      dynamicTemporalQualification: 'actively_supported',
    },
    {
      domainId: 'wealth',
      entityRef: 'domain:wealth',
      label: 'Wealth & Resources',
      natalDeliverabilityStatus: 'deliverable_with_effort',
      dynamicTemporalQualification: 'moderately_active',
    },
    {
      domainId: 'relationships',
      entityRef: 'domain:relationships',
      label: 'Relationships & Partnership',
      natalDeliverabilityStatus: 'mixed_dual_channels',
      dynamicTemporalQualification: 'baseline_watch',
    },
    {
      domainId: 'education',
      entityRef: 'domain:education',
      label: 'Learning & Intellect',
      natalDeliverabilityStatus: 'deliverable_with_support',
      dynamicTemporalQualification: 'actively_supported',
    },
    {
      domainId: 'family',
      entityRef: 'domain:family',
      label: 'Family & Roots',
      natalDeliverabilityStatus: 'deliverable_with_effort',
      dynamicTemporalQualification: 'dormant_baseline_preserved',
    },
    {
      domainId: 'creativity',
      entityRef: 'domain:creativity',
      label: 'Creativity & Expression',
      natalDeliverabilityStatus: 'deliverable_with_support',
      dynamicTemporalQualification: 'moderately_active',
    },
    {
      domainId: 'residence',
      entityRef: 'domain:residence',
      label: 'Home & Relocation',
      natalDeliverabilityStatus: 'mixed_dual_channels',
      dynamicTemporalQualification: 'dormant_baseline_preserved',
    },
    {
      domainId: 'social_influence',
      entityRef: 'domain:social_influence',
      label: 'Social Reach & Standing',
      natalDeliverabilityStatus: 'deliverable_with_support',
      dynamicTemporalQualification: 'actively_supported',
    },
    {
      domainId: 'spirituality',
      entityRef: 'domain:spirituality',
      label: 'Contemplation & Inner Path',
      natalDeliverabilityStatus: 'deliverable_with_support',
      dynamicTemporalQualification: 'moderately_active',
    },
  ],
  shadbalaRankings: [
    { entityRef: 'planet:Saturn', planet: 'Saturn', totalRupas: 8.64, bphsMinRupas: 5.0, bphsUncappedRatio: 1.73, meetsMinimum: true, sign: 'Capricorn', house: 5, dignity: 'Swakshetra (Own Sign)', isRetrograde: true, isCombust: false },
    { entityRef: 'planet:Venus', planet: 'Venus', totalRupas: 6.94, bphsMinRupas: 5.5, bphsUncappedRatio: 1.26, meetsMinimum: true, sign: 'Cancer', house: 11, dignity: 'Enemy', isRetrograde: false, isCombust: false },
    { entityRef: 'planet:Jupiter', planet: 'Jupiter', totalRupas: 7.82, bphsMinRupas: 6.5, bphsUncappedRatio: 1.2, meetsMinimum: true, sign: 'Virgo', house: 1, dignity: 'Enemy', isRetrograde: false, isCombust: false },
    { entityRef: 'planet:Moon', planet: 'Moon', totalRupas: 7.12, bphsMinRupas: 6.0, bphsUncappedRatio: 1.19, meetsMinimum: true, sign: 'Virgo', house: 1, dignity: 'Neutral', isRetrograde: false, isCombust: false },
    { entityRef: 'planet:Mars', planet: 'Mars', totalRupas: 5.62, bphsMinRupas: 5.0, bphsUncappedRatio: 1.12, meetsMinimum: true, sign: 'Taurus', house: 9, dignity: 'Neutral', isRetrograde: false, isCombust: false },
    { entityRef: 'planet:Mercury', planet: 'Mercury', totalRupas: 7.45, bphsMinRupas: 7.0, bphsUncappedRatio: 1.06, meetsMinimum: true, sign: 'Leo', house: houseFrame === 'placidus' ? 11 : 12, dignity: 'Friendly', isRetrograde: false, isCombust: false },
    { entityRef: 'planet:Sun', planet: 'Sun', totalRupas: 6.4, bphsMinRupas: 6.5, bphsUncappedRatio: 0.98, meetsMinimum: false, sign: 'Cancer', house: 11, dignity: 'Friendly', isRetrograde: false, isCombust: false },
  ],
  shadowNodesExcluded: ['Rahu', 'Ketu'],
  structuralGovernanceHubs: [
    { entityRef: 'planet:Mercury', planet: 'Mercury', role: 'Lagnesh & 10th Lord', governedHouses: [1, 10], isLagnesh: true, isYogakaraka: false, isConditionalMaraka: false },
    { entityRef: 'planet:Jupiter', planet: 'Jupiter', role: '4th & 7th Lord (Kendradhipati)', governedHouses: [4, 7], isLagnesh: false, isYogakaraka: false, isConditionalMaraka: true },
    { entityRef: 'planet:Saturn', planet: 'Saturn', role: '5th & 6th Lord (Trikona-Upachaya)', governedHouses: [5, 6], isLagnesh: false, isYogakaraka: false, isConditionalMaraka: false },
    { entityRef: 'planet:Venus', planet: 'Venus', role: '2nd & 9th Lord (Trikona Benefic)', governedHouses: [2, 9], isLagnesh: false, isYogakaraka: false, isConditionalMaraka: true },
    { entityRef: 'planet:Mars', planet: 'Mars', role: '3rd & 8th Lord', governedHouses: [3, 8], isLagnesh: false, isYogakaraka: false, isConditionalMaraka: false },
  ],
  houseExtremes: {
    savByHouse: [
      { houseNumber: 1, entityRef: 'house:1', sign: 'Virgo', lord: 'Mercury', savBindus: 32, bhavabalaVirupas: 492 },
      { houseNumber: 2, entityRef: 'house:2', sign: 'Libra', lord: 'Venus', savBindus: 30, bhavabalaVirupas: 428 },
      { houseNumber: 3, entityRef: 'house:3', sign: 'Scorpio', lord: 'Mars', savBindus: 27, bhavabalaVirupas: 412 },
      { houseNumber: 4, entityRef: 'house:4', sign: 'Sagittarius', lord: 'Jupiter', savBindus: 25, bhavabalaVirupas: 438 },
      { houseNumber: 5, entityRef: 'house:5', sign: 'Capricorn', lord: 'Saturn', savBindus: 34, bhavabalaVirupas: 544 },
      { houseNumber: 6, entityRef: 'house:6', sign: 'Aquarius', lord: 'Saturn', savBindus: 24, bhavabalaVirupas: 396 },
      { houseNumber: 7, entityRef: 'house:7', sign: 'Pisces', lord: 'Jupiter', savBindus: 28, bhavabalaVirupas: 462 },
      { houseNumber: 8, entityRef: 'house:8', sign: 'Aries', lord: 'Mars', savBindus: 22, bhavabalaVirupas: 374 },
      { houseNumber: 9, entityRef: 'house:9', sign: 'Taurus', lord: 'Venus', savBindus: 30, bhavabalaVirupas: 470 },
      { houseNumber: 10, entityRef: 'house:10', sign: 'Gemini', lord: 'Mercury', savBindus: 33, bhavabalaVirupas: 518 },
      { houseNumber: 11, entityRef: 'house:11', sign: 'Cancer', lord: 'Moon', savBindus: 31, bhavabalaVirupas: 446 },
      { houseNumber: 12, entityRef: 'house:12', sign: 'Leo', lord: 'Sun', savBindus: 21, bhavabalaVirupas: 408 },
    ],
    strongestSavHouse: { houseNumber: 5, entityRef: 'house:5', sign: 'Capricorn', lord: 'Saturn', savBindus: 34, bhavabalaVirupas: 544 },
    weakestSavHouse: { houseNumber: 12, entityRef: 'house:12', sign: 'Leo', lord: 'Sun', savBindus: 21, bhavabalaVirupas: 408 },
  },
  planetHouseFootprintMatrix: buildPreviewFootprintMatrix(houseFrame),
  d1VsD9Contrasts: [
    { entityRef: 'planet:Sun', planet: 'Sun', d1Sign: 'Cancer', d1Dignity: 'Friendly', d9Sign: 'Pisces', d9Dignity: 'Friendly', isVargottama: false, divisionalClassification: 'consistent_support' },
    { entityRef: 'planet:Moon', planet: 'Moon', d1Sign: 'Virgo', d1Dignity: 'Neutral', d9Sign: 'Gemini', d9Dignity: 'Friendly', isVargottama: false, divisionalClassification: 'reinforcing_navamsa' },
    { entityRef: 'planet:Mars', planet: 'Mars', d1Sign: 'Taurus', d1Dignity: 'Neutral', d9Sign: 'Pisces', d9Dignity: 'Friendly', isVargottama: false, divisionalClassification: 'reinforcing_navamsa' },
    { entityRef: 'planet:Mercury', planet: 'Mercury', d1Sign: 'Leo', d1Dignity: 'Friendly', d9Sign: 'Cancer', d9Dignity: 'Neutral', isVargottama: false, divisionalClassification: 'mild_shift' },
    { entityRef: 'planet:Jupiter', planet: 'Jupiter', d1Sign: 'Virgo', d1Dignity: 'Enemy', d9Sign: 'Cancer', d9Dignity: 'Exalted', isVargottama: false, divisionalClassification: 'divergent_reinforcement' },
    { entityRef: 'planet:Venus', planet: 'Venus', d1Sign: 'Cancer', d1Dignity: 'Enemy', d9Sign: 'Libra', d9Dignity: 'Swakshetra (Own Sign)', isVargottama: false, divisionalClassification: 'divergent_reinforcement' },
    { entityRef: 'planet:Saturn', planet: 'Saturn', d1Sign: 'Capricorn', d1Dignity: 'Swakshetra (Own Sign)', d9Sign: 'Taurus', d9Dignity: 'Friendly', isVargottama: false, divisionalClassification: 'consistent_support' },
  ],
  rankedDiscoveries: [
    {
      id: 'disc-top-capacity-saturn',
      kind: 'capacity_peak',
      entityRef: 'planet:Saturn',
      title: 'Saturn · 1.73× Classical Minimum',
      detail: 'Highest relative Shadbala (8.64 Rupas) in D1 Capricorn (H5) with retrograde Cheshta strength.',
      targetCategoryId: 'planets',
      targetViewId: 'planet-by-planet-explorer',
    },
    {
      id: 'disc-gov-mercury',
      kind: 'governance_hub',
      entityRef: 'planet:Mercury',
      title: 'Mercury · Chart Ruler Governance',
      detail: 'Anchors H1 & H10 (Lagnesh & 10th Lord) routing Lagna and Career pathways.',
      targetCategoryId: 'relational',
      targetViewId: 'influence-footprints',
    },
    {
      id: 'disc-varga-jupiter',
      kind: 'divisional_contrast',
      entityRef: 'planet:Jupiter',
      title: 'Jupiter · D1 (Enemy) vs D9 (Exalted)',
      detail: 'Contrasting natal Virgo standing and D9 Cancer exaltation warrants inspection alongside D1 conditions.',
      targetCategoryId: 'divisional',
      targetViewId: 'cross-divisional-comparison',
    },
    {
      id: 'disc-sav-h12',
      kind: 'house_sav_contrast',
      entityRef: 'house:12',
      title: 'House 5 Peak (34 SAV) vs. House 12 Watchpoint (21 SAV)',
      detail: 'Widest Sarvashtakavarga spread across the 12 houses (Sun governs H12; Lagnesh Mercury occupies D1 H12).',
      targetCategoryId: 'houses',
      targetViewId: 'house-overview',
    },
    {
      id: 'disc-pml-sun',
      kind: 'modification_trace',
      entityRef: 'planet:Sun',
      title: 'Sun · Threshold & Gandanta Watchpoint',
      detail: '6.40R vs. 6.50R classical boundary at 27°54′ Ashlesha tracked without suppression.',
      targetCategoryId: 'doshas',
      targetViewId: 'cancellation-mitigation',
    },
  ],
  chartStructureProfile: buildPreviewChartStructureProfile(houseFrame),
  };
}

const PREVIEW_OVERVIEW_DATA = buildPreviewOverviewData('whole_sign');

export function getPreviewSummary(
  profile: IntelligenceProfileMeta,
  targetDateIso: string,
  houseFrame: ChartIntelligenceHouseFrame = 'whole_sign'
): IntelligenceSummaryResponse {
  const baseOverview = buildPreviewOverviewData(houseFrame, targetDateIso);
  return {
    profile,
    access: {
      tier: 'pro',
      isAdmin: false,
      canViewStandardIntelligence: true,
      canToggleLaboratoryMode: false,
    },
    laboratoryActive: false,
    bridge: PREVIEW_BRIDGE,
    cache: makeCacheMeta(targetDateIso),
    canonicalComposites: { compositeAuthorized: false },
    overview:
      profile.id === 'preview-prof-2'
        ? applyPriyaOverviewOverrides(baseOverview, targetDateIso)
        : baseOverview,
  };
}

export function getPreviewSlice(
  profile: IntelligenceProfileMeta,
  sliceKey: ChartIntelligenceSliceKey,
  houseFrame: ChartIntelligenceHouseFrame,
  targetDateIso: string
): IntelligenceSliceResponse {
  let data: Record<string, unknown> = buildPreviewOverviewData(houseFrame);
  let epistemic = makeEpistemic();

  const previewRelationalSummary = {
    panchadhaMaitriPairs: [
      { source: 'Saturn', target: 'Mercury', compoundRelation: 'Adhi Mitra', compoundScore: 2, naturalRelation: 'Mitra', tatkalikaIsFriend: true, tatkalikaHouseFromSource: 8 },
      { source: 'Saturn', target: 'Venus', compoundRelation: 'Adhi Mitra', compoundScore: 2, naturalRelation: 'Mitra', tatkalikaIsFriend: true, tatkalikaHouseFromSource: 7 },
      { source: 'Saturn', target: 'Jupiter', compoundRelation: 'Mitra', compoundScore: 1, naturalRelation: 'Sama', tatkalikaIsFriend: true, tatkalikaHouseFromSource: 9 },
      { source: 'Saturn', target: 'Moon', compoundRelation: 'Sama', compoundScore: 0, naturalRelation: 'Shatru', tatkalikaIsFriend: true, tatkalikaHouseFromSource: 9 },
      { source: 'Saturn', target: 'Mars', compoundRelation: 'Adhi Shatru', compoundScore: -2, naturalRelation: 'Shatru', tatkalikaIsFriend: false, tatkalikaHouseFromSource: 5 },
      { source: 'Saturn', target: 'Sun', compoundRelation: 'Sama', compoundScore: 0, naturalRelation: 'Shatru', tatkalikaIsFriend: true, tatkalikaHouseFromSource: 7 },
      { source: 'Mercury', target: 'Saturn', compoundRelation: 'Mitra', compoundScore: 1, naturalRelation: 'Sama', tatkalikaIsFriend: true, tatkalikaHouseFromSource: 6 },
      { source: 'Mercury', target: 'Sun', compoundRelation: 'Adhi Mitra', compoundScore: 2, naturalRelation: 'Mitra', tatkalikaIsFriend: true, tatkalikaHouseFromSource: 12 },
      { source: 'Mercury', target: 'Moon', compoundRelation: 'Mitra', compoundScore: 1, naturalRelation: 'Sama', tatkalikaIsFriend: true, tatkalikaHouseFromSource: 2 },
      { source: 'Mercury', target: 'Jupiter', compoundRelation: 'Mitra', compoundScore: 1, naturalRelation: 'Sama', tatkalikaIsFriend: true, tatkalikaHouseFromSource: 2 },
      { source: 'Jupiter', target: 'Moon', compoundRelation: 'Adhi Mitra', compoundScore: 2, naturalRelation: 'Mitra', tatkalikaIsFriend: false, tatkalikaHouseFromSource: 1 },
      { source: 'Jupiter', target: 'Sun', compoundRelation: 'Adhi Mitra', compoundScore: 2, naturalRelation: 'Mitra', tatkalikaIsFriend: true, tatkalikaHouseFromSource: 11 },
      { source: 'Jupiter', target: 'Mars', compoundRelation: 'Mitra', compoundScore: 1, naturalRelation: 'Mitra', tatkalikaIsFriend: false, tatkalikaHouseFromSource: 9 },
      { source: 'Jupiter', target: 'Saturn', compoundRelation: 'Mitra', compoundScore: 1, naturalRelation: 'Sama', tatkalikaIsFriend: true, tatkalikaHouseFromSource: 5 },
      { source: 'Moon', target: 'Jupiter', compoundRelation: 'Mitra', compoundScore: 1, naturalRelation: 'Mitra', tatkalikaIsFriend: false, tatkalikaHouseFromSource: 1 },
      { source: 'Venus', target: 'Saturn', compoundRelation: 'Adhi Mitra', compoundScore: 2, naturalRelation: 'Mitra', tatkalikaIsFriend: true, tatkalikaHouseFromSource: 7 },
      { source: 'Mars', target: 'Saturn', compoundRelation: 'Adhi Shatru', compoundScore: -2, naturalRelation: 'Shatru', tatkalikaIsFriend: false, tatkalikaHouseFromSource: 9 },
    ],
    grahaDrishtiEdges: [
      { relationshipId: 'dr-sat-7', relationshipType: 'parashari_house_drishti', source: 'Saturn', target: 'H11', targetEntityRef: 'house:11', targetKind: 'house', sourceHouse: 5, targetHouse: 11, drishtiType: '7th_full' },
      { relationshipId: 'dr-sat-3', relationshipType: 'parashari_house_drishti', source: 'Saturn', target: 'H7', targetEntityRef: 'house:7', targetKind: 'house', sourceHouse: 5, targetHouse: 7, drishtiType: '3rd_special' },
      { relationshipId: 'dr-sat-10', relationshipType: 'parashari_house_drishti', source: 'Saturn', target: 'H2', targetEntityRef: 'house:2', targetKind: 'house', sourceHouse: 5, targetHouse: 2, drishtiType: '10th_special' },
      { relationshipId: 'dr-sat-sun', relationshipType: 'parashari_graha_drishti', source: 'Saturn', target: 'Sun', targetEntityRef: 'planet:Sun', targetKind: 'planet', sourceHouse: 5, targetHouse: 11, drishtiType: '7th_full' },
      { relationshipId: 'dr-jup-5', relationshipType: 'parashari_house_drishti', source: 'Jupiter', target: 'H5', targetEntityRef: 'house:5', targetKind: 'house', sourceHouse: 1, targetHouse: 5, drishtiType: '5th_special' },
      { relationshipId: 'dr-jup-9', relationshipType: 'parashari_house_drishti', source: 'Jupiter', target: 'H9', targetEntityRef: 'house:9', targetKind: 'house', sourceHouse: 1, targetHouse: 9, drishtiType: '9th_special' },
      { relationshipId: 'dr-jup-sat', relationshipType: 'parashari_graha_drishti', source: 'Jupiter', target: 'Saturn', targetEntityRef: 'planet:Saturn', targetKind: 'planet', sourceHouse: 1, targetHouse: 5, drishtiType: '5th_special' },
      { relationshipId: 'dr-mars-4', relationshipType: 'parashari_house_drishti', source: 'Mars', target: 'H12', targetEntityRef: 'house:12', targetKind: 'house', sourceHouse: 9, targetHouse: 12, drishtiType: '4th_special' },
      { relationshipId: 'dr-mars-8', relationshipType: 'parashari_house_drishti', source: 'Mars', target: 'H4', targetEntityRef: 'house:4', targetKind: 'house', sourceHouse: 9, targetHouse: 4, drishtiType: '8th_special' },
      { relationshipId: 'dr-merc-7', relationshipType: 'parashari_house_drishti', source: 'Mercury', target: houseFrame === 'placidus' ? 'H5' : 'H6', targetEntityRef: houseFrame === 'placidus' ? 'house:5' : 'house:6', targetKind: 'house', sourceHouse: houseFrame === 'placidus' ? 11 : 12, targetHouse: houseFrame === 'placidus' ? 5 : 6, drishtiType: '7th_full' },
    ],
    planetHouseFootprintMatrix: buildPreviewFootprintMatrix(houseFrame),
    stellarDependencies: [
      { planet: 'Sun', entityRef: 'planet:Sun', sign: 'Cancer', house: 11, nakshatra: 'Ashlesha', pada: 4, nakshatraLord: 'Mercury', signDispositor: 'Moon', kpStarLord: 'Mercury', kpSubLord: 'Saturn' },
      { planet: 'Moon', entityRef: 'planet:Moon', sign: 'Virgo', house: 1, nakshatra: 'Hasta', pada: 3, nakshatraLord: 'Moon', signDispositor: 'Mercury', kpStarLord: 'Moon', kpSubLord: 'Jupiter' },
      { planet: 'Mars', entityRef: 'planet:Mars', sign: 'Taurus', house: 9, nakshatra: 'Rohini', pada: 2, nakshatraLord: 'Moon', signDispositor: 'Venus', kpStarLord: 'Moon', kpSubLord: 'Saturn' },
      { planet: 'Mercury', entityRef: 'planet:Mercury', sign: 'Leo', house: houseFrame === 'placidus' ? 11 : 12, nakshatra: 'Magha', pada: 4, nakshatraLord: 'Ketu', signDispositor: 'Sun', kpStarLord: 'Ketu', kpSubLord: 'Mercury' },
      { planet: 'Jupiter', entityRef: 'planet:Jupiter', sign: 'Virgo', house: 1, nakshatra: 'Hasta', pada: 4, nakshatraLord: 'Moon', signDispositor: 'Mercury', kpStarLord: 'Moon', kpSubLord: 'Saturn' },
      { planet: 'Venus', entityRef: 'planet:Venus', sign: 'Cancer', house: 11, nakshatra: 'Pushya', pada: 3, nakshatraLord: 'Saturn', signDispositor: 'Moon', kpStarLord: 'Saturn', kpSubLord: 'Venus' },
      { planet: 'Saturn', entityRef: 'planet:Saturn', sign: 'Capricorn', house: 5, nakshatra: 'Shravana', pada: 2, nakshatraLord: 'Moon', signDispositor: 'Saturn', kpStarLord: 'Moon', kpSubLord: 'Mercury' },
      { planet: 'Rahu', entityRef: 'planet:Rahu', sign: 'Sagittarius', house: 4, nakshatra: 'Mula', pada: 2, nakshatraLord: 'Ketu', signDispositor: 'Jupiter', kpStarLord: 'Ketu', kpSubLord: 'Venus' },
      { planet: 'Ketu', entityRef: 'planet:Ketu', sign: 'Gemini', house: 10, nakshatra: 'Mrigashira', pada: 4, nakshatraLord: 'Mars', signDispositor: 'Mercury', kpStarLord: 'Mars', kpSubLord: 'Jupiter' },
    ],
  };

  if (sliceKey === 'planets') {
    const makePai = (vals: number[]) => [
      { dimensionId: 'PA-D01', symbol: 'intrinsic_health', measurementState: 'measured', scalarValue: vals[0], trustCeiling: 'usable' },
      { dimensionId: 'PA-D02', symbol: 'positional_authority', measurementState: 'measured', scalarValue: vals[1], trustCeiling: 'usable' },
      { dimensionId: 'PA-D03', symbol: 'functional_role', measurementState: 'measured', scalarValue: vals[2], trustCeiling: 'usable' },
      { dimensionId: 'PA-D04', symbol: 'dispositional_hub', measurementState: 'measured', scalarValue: vals[3], trustCeiling: 'usable' },
      { dimensionId: 'PA-D05', symbol: 'house_governance', measurementState: 'measured', scalarValue: vals[4], trustCeiling: 'usable' },
      { dimensionId: 'PA-D06', symbol: 'configuration_load', measurementState: 'measured', scalarValue: vals[5], trustCeiling: 'usable' },
      { dimensionId: 'PA-D07', symbol: 'aspectual_reach', measurementState: 'measured', scalarValue: vals[6], trustCeiling: 'usable' },
      { dimensionId: 'PA-D08', symbol: 'network_centrality', measurementState: 'measured', scalarValue: vals[7], trustCeiling: 'usable' },
      { dimensionId: 'PA-D09', symbol: 'domain_responsibility', measurementState: 'measured', scalarValue: vals[8], trustCeiling: 'usable' },
      { dimensionId: 'PA-D10', symbol: 'divisional_continuity', measurementState: 'measured', scalarValue: vals[9], trustCeiling: 'usable' },
    ];

    data = {
      houseFrame,
      relationalSummary: previewRelationalSummary,
      classicalPlanets: [
        {
          entityRef: 'planet:Saturn',
          planet: 'Saturn',
          kind: 'classical_planet',
          canonicalCompositePhi: null,
          canonicalCompositePai: null,
          compositeAuthorized: false,
          trustCeiling: 'usable',
          positions: {
            sign: 'Capricorn',
            degreeInSign: 14.7,
            dms: '14°42′',
            nakshatra: 'Shravana',
            pada: 2,
            nakshatraLord: 'Moon',
            kpSubLord: 'Mercury',
            d1House: 5,
            sripatiHouse: 5,
            kpHouse: 5,
            activeFrameHouse: 5,
            d1Dignity: 'Swakshetra (Own Sign)',
            d9Sign: 'Taurus',
            d9Dignity: 'Friendly',
            isVargottama: false,
            isGandanta: false,
          },
          operating: {
            isRetrograde: true,
            isCombust: false,
            combustionStatus: 'clear_of_solar_orb',
            baladiAvastha: 'Yuva (Youthful)',
            angularStrengthClass: 'Trikona',
          },
          shadbala: {
            totalRupas: 8.64,
            bphsMinRupas: 5.0,
            bphsUncappedRatio: 1.73,
            passesBphsMin: true,
            issue5FlipsPassFail: false,
          },
          shadbalaSixFold: {
            sthanaBala: 188.4,
            digBala: 48.2,
            kalaBala: 126.0,
            cheshtaBala: 54.8,
            naisargikaBala: 8.6,
            drikBala: 92.4,
            totalVirupas: 518.4,
            source: 'preview',
          },
          ashtakavargaAndVimshopaka: {
            bavNatalSignBindus: 6,
            vimshopakaRatio: 0.78,
            highestVimshopakaScheme: 'Shodashvarga',
          },
          functionalOrientation: {
            role: '5th & 6th Lord (Trikona-Upachaya)',
            governedHouses: [5, 6],
            isYogakaraka: false,
            isConditionalMaraka: false,
          },
          phiDimensions: [
            { dimensionId: 'PH-D01', dimensionKey: 'intrinsic_capacity', measurementState: 'measured', scalarValue: 0.88, displayValue: '1.73× BPHS', detailSummary: 'Shadbala 8.64R · BAV 6/8 · Vimshopaka 78%', trustCeiling: 'usable', indicatorCount: 4 },
            { dimensionId: 'PH-D02', dimensionKey: 'positional_integrity', measurementState: 'measured', scalarValue: 0.86, displayValue: 'Swakshetra', detailSummary: 'D1 Capricorn · H5 Trikona · Own Sign', trustCeiling: 'usable', indicatorCount: 3 },
            { dimensionId: 'PH-D03', dimensionKey: 'operating_condition', measurementState: 'measured', scalarValue: 0.69, displayValue: 'Retrograde', detailSummary: 'Vakri Cheshta strength · Clear of combustion · Yuva Avastha', trustCeiling: 'usable', indicatorCount: 3 },
            { dimensionId: 'PH-D04', dimensionKey: 'dependency_integrity', measurementState: 'measured', scalarValue: 0.82, displayValue: '+4 / −1', detailSummary: 'Self-disposited basin · Jupiter 5th Drishti · Mars opposition watch', trustCeiling: 'usable', indicatorCount: 3 },
            { dimensionId: 'PH-D05', dimensionKey: 'divisional_condition', measurementState: 'measured', scalarValue: 0.78, displayValue: 'D9 Taurus', detailSummary: 'D9 Friendly sign · Strong Shodashvarga stability', trustCeiling: 'usable', indicatorCount: 2 },
          ],
          paiVector: makePai([0.88, 0.86, 0.74, 0.91, 0.68, 0.72, 0.84, 0.87, 0.79, 0.78]),
          competingInfluences: { supportingCount: 4, constrainingCount: 1, competingMode: 'support_with_effort', transitionsCount: 1 },
          houseFootprint: { occupiedHouses: [5], governedHouses: [5, 6], aspectedHouses: [7, 11, 2], aspectedPlanets: ['Sun', 'Venus'], associatedPlanets: [], configurationCount: 2, uniqueConnectedD1Count: 7, indirectReachabilityCount: 4 },
          k07LinkedCirsCount: 1,
          deliverabilityResponsibilitiesCount: 4,
          deliverabilityResponsibilities: [
            { responsibilityId: 'resp-sat-h5', kind: 'bhavesha', targetFunctionRef: 'house:5', orientation: 'supportive', deliverabilityStatus: 'deliverable_with_support' },
            { responsibilityId: 'resp-sat-h6', kind: 'bhavesha', targetFunctionRef: 'house:6', orientation: 'mixed', deliverabilityStatus: 'deliverable_with_effort' },
            { responsibilityId: 'resp-sat-car', kind: 'karaka_pillar', targetFunctionRef: 'domain:career', orientation: 'supportive', deliverabilityStatus: 'deliverable_with_support' },
          ],
          structuralCentrality: { dispositorOutDegree: 0, dispositorInDegree: 1, reachabilityShare: 0.24 },
        },
        {
          entityRef: 'planet:Sun',
          planet: 'Sun',
          kind: 'classical_planet',
          canonicalCompositePhi: null,
          canonicalCompositePai: null,
          compositeAuthorized: false,
          trustCeiling: 'usable',
          positions: {
            sign: 'Cancer',
            degreeInSign: 27.9,
            dms: '27°54′',
            nakshatra: 'Ashlesha',
            pada: 4,
            nakshatraLord: 'Mercury',
            kpSubLord: 'Saturn',
            d1House: 11,
            sripatiHouse: 11,
            kpHouse: 11,
            activeFrameHouse: 11,
            d1Dignity: 'Friendly',
            d9Sign: 'Pisces',
            d9Dignity: 'Friendly',
            isVargottama: false,
            isGandanta: true,
          },
          operating: { isRetrograde: false, isCombust: false, combustionStatus: 'source_of_light', baladiAvastha: 'Mrita', angularStrengthClass: 'Panapara' },
          shadbala: {
            totalRupas: 6.4,
            bphsMinRupas: 6.5,
            bphsUncappedRatio: 0.98,
            passesBphsMin: false,
            issue5FlipsPassFail: true,
          },
          shadbalaSixFold: {
            sthanaBala: 124.0,
            digBala: 46.5,
            kalaBala: 92.5,
            cheshtaBala: 42.0,
            naisargikaBala: 60.0,
            drikBala: 19.0,
            totalVirupas: 384.0,
            source: 'preview',
          },
          ashtakavargaAndVimshopaka: { bavNatalSignBindus: 4, vimshopakaRatio: 0.65, highestVimshopakaScheme: 'Saptavargiya' },
          functionalOrientation: { role: '12th Lord', governedHouses: [12], isYogakaraka: false, isConditionalMaraka: false },
          phiDimensions: [
            { dimensionId: 'PH-D01', dimensionKey: 'intrinsic_capacity', measurementState: 'measured', scalarValue: 0.64, displayValue: '0.98× BPHS', detailSummary: 'Shadbala 6.40R (threshold boundary) · BAV 4/8', trustCeiling: 'provisional', indicatorCount: 3 },
            { dimensionId: 'PH-D02', dimensionKey: 'positional_integrity', measurementState: 'measured', scalarValue: 0.72, displayValue: 'Friendly · Gandanta', detailSummary: 'D1 Cancer H11 · 27°54′ Ashlesha Gandanta zone', trustCeiling: 'usable', indicatorCount: 3 },
            { dimensionId: 'PH-D03', dimensionKey: 'operating_condition', measurementState: 'measured', scalarValue: 0.58, displayValue: 'Direct · Mrita', detailSummary: 'Direct motion · Edge-degree Avastha', trustCeiling: 'usable', indicatorCount: 2 },
            { dimensionId: 'PH-D04', dimensionKey: 'dependency_integrity', measurementState: 'measured', scalarValue: 0.71, displayValue: '+2 / −1', detailSummary: 'Moon dispositor · Saturn 7th aspect', trustCeiling: 'usable', indicatorCount: 2 },
            { dimensionId: 'PH-D05', dimensionKey: 'divisional_condition', measurementState: 'measured', scalarValue: 0.68, displayValue: 'D9 Pisces', detailSummary: 'D9 Friendly placement', trustCeiling: 'usable', indicatorCount: 2 },
          ],
          paiVector: makePai([0.64, 0.72, 0.48, 0.61, 0.45, 0.58, 0.52, 0.6, 0.54, 0.68]),
          competingInfluences: { supportingCount: 2, constrainingCount: 1, competingMode: 'mixed_dual_channels', transitionsCount: 1 },
          houseFootprint: { occupiedHouses: [11], governedHouses: [12], aspectedHouses: [5], aspectedPlanets: ['Saturn'], associatedPlanets: ['Venus'], configurationCount: 1, uniqueConnectedD1Count: 5, indirectReachabilityCount: 3 },
          k07LinkedCirsCount: 1,
          deliverabilityResponsibilitiesCount: 2,
          deliverabilityResponsibilities: [
            { responsibilityId: 'resp-sun-h12', kind: 'bhavesha', targetFunctionRef: 'house:12', orientation: 'mixed', deliverabilityStatus: 'deliverable_with_effort' },
          ],
          structuralCentrality: { dispositorOutDegree: 1, dispositorInDegree: 1, reachabilityShare: 0.14 },
        },
        {
          entityRef: 'planet:Moon',
          planet: 'Moon',
          kind: 'classical_planet',
          canonicalCompositePhi: null,
          canonicalCompositePai: null,
          compositeAuthorized: false,
          trustCeiling: 'usable',
          positions: {
            sign: 'Virgo',
            degreeInSign: 18.4,
            dms: '18°24′',
            nakshatra: 'Hasta',
            pada: 3,
            nakshatraLord: 'Moon',
            kpSubLord: 'Jupiter',
            d1House: 1,
            sripatiHouse: 1,
            kpHouse: 1,
            activeFrameHouse: 1,
            d1Dignity: 'Neutral',
            d9Sign: 'Gemini',
            d9Dignity: 'Friendly',
            isVargottama: false,
            isGandanta: false,
          },
          operating: { isRetrograde: false, isCombust: false, combustionStatus: 'clear_of_solar_orb', baladiAvastha: 'Yuva', angularStrengthClass: 'Kendra' },
          shadbala: { totalRupas: 7.12, bphsMinRupas: 6.0, bphsUncappedRatio: 1.19, passesBphsMin: true, issue5FlipsPassFail: false },
          shadbalaSixFold: { sthanaBala: 148.2, digBala: 44.0, kalaBala: 112.0, cheshtaBala: 38.6, naisargikaBala: 51.4, drikBala: 33.0, totalVirupas: 427.2, source: 'preview' },
          ashtakavargaAndVimshopaka: { bavNatalSignBindus: 5, vimshopakaRatio: 0.72, highestVimshopakaScheme: 'Dashavargiya' },
          functionalOrientation: { role: '11th Lord in Lagna', governedHouses: [11], isYogakaraka: false, isConditionalMaraka: false },
          phiDimensions: [
            { dimensionId: 'PH-D01', dimensionKey: 'intrinsic_capacity', measurementState: 'measured', scalarValue: 0.75, displayValue: '1.19× BPHS', detailSummary: 'Shadbala 7.12R · BAV 5/8 · Bright Paksha', trustCeiling: 'usable', indicatorCount: 3 },
            { dimensionId: 'PH-D02', dimensionKey: 'positional_integrity', measurementState: 'measured', scalarValue: 0.74, displayValue: 'Lagna Kendra', detailSummary: 'D1 Virgo H1 · Gajakesari conjunction', trustCeiling: 'usable', indicatorCount: 3 },
            { dimensionId: 'PH-D03', dimensionKey: 'operating_condition', measurementState: 'measured', scalarValue: 0.81, displayValue: 'Yuva · Clear', detailSummary: 'Waxing phase clarity · Yuva Avastha', trustCeiling: 'usable', indicatorCount: 2 },
            { dimensionId: 'PH-D04', dimensionKey: 'dependency_integrity', measurementState: 'measured', scalarValue: 0.77, displayValue: '+3 / −0', detailSummary: 'Supported by Mercury Lagnesh & Jupiter', trustCeiling: 'usable', indicatorCount: 2 },
            { dimensionId: 'PH-D05', dimensionKey: 'divisional_condition', measurementState: 'measured', scalarValue: 0.72, displayValue: 'D9 Gemini', detailSummary: 'D9 Friendly Mercury sign', trustCeiling: 'usable', indicatorCount: 2 },
          ],
          paiVector: makePai([0.75, 0.74, 0.76, 0.69, 0.62, 0.81, 0.66, 0.73, 0.77, 0.72]),
          competingInfluences: { supportingCount: 3, constrainingCount: 0, competingMode: 'support_dominant', transitionsCount: 0 },
          houseFootprint: { occupiedHouses: [1], governedHouses: [11], aspectedHouses: [7], aspectedPlanets: [], associatedPlanets: ['Jupiter'], configurationCount: 2, uniqueConnectedD1Count: 5, indirectReachabilityCount: 3 },
          k07LinkedCirsCount: 0,
          deliverabilityResponsibilitiesCount: 2,
          deliverabilityResponsibilities: [
            { responsibilityId: 'resp-moon-h11', kind: 'bhavesha', targetFunctionRef: 'house:11', orientation: 'supportive', deliverabilityStatus: 'deliverable_with_support' },
          ],
          structuralCentrality: { dispositorOutDegree: 1, dispositorInDegree: 2, reachabilityShare: 0.16 },
        },
        {
          entityRef: 'planet:Mars',
          planet: 'Mars',
          kind: 'classical_planet',
          canonicalCompositePhi: null,
          canonicalCompositePai: null,
          compositeAuthorized: false,
          trustCeiling: 'usable',
          positions: {
            sign: 'Taurus',
            degreeInSign: 9.25,
            dms: '09°15′',
            nakshatra: 'Rohini',
            pada: 2,
            nakshatraLord: 'Moon',
            kpSubLord: 'Saturn',
            d1House: 9,
            sripatiHouse: 9,
            kpHouse: 9,
            activeFrameHouse: 9,
            d1Dignity: 'Neutral',
            d9Sign: 'Pisces',
            d9Dignity: 'Friendly',
            isVargottama: false,
            isGandanta: false,
          },
          operating: { isRetrograde: false, isCombust: false, combustionStatus: 'clear_of_solar_orb', baladiAvastha: 'Kumara', angularStrengthClass: 'Trikona' },
          shadbala: { totalRupas: 5.62, bphsMinRupas: 5.0, bphsUncappedRatio: 1.12, passesBphsMin: true, issue5FlipsPassFail: false },
          shadbalaSixFold: { sthanaBala: 118.0, digBala: 49.2, kalaBala: 74.0, cheshtaBala: 46.0, naisargikaBala: 17.1, drikBala: 32.9, totalVirupas: 337.2, source: 'preview' },
          ashtakavargaAndVimshopaka: { bavNatalSignBindus: 4, vimshopakaRatio: 0.61, highestVimshopakaScheme: 'Shadvarga' },
          functionalOrientation: { role: '3rd & 8th Lord in 9th', governedHouses: [3, 8], isYogakaraka: false, isConditionalMaraka: false },
          phiDimensions: [
            { dimensionId: 'PH-D01', dimensionKey: 'intrinsic_capacity', measurementState: 'measured', scalarValue: 0.66, displayValue: '1.12× BPHS', detailSummary: 'Shadbala 5.62R · BAV 4/8', trustCeiling: 'usable', indicatorCount: 3 },
            { dimensionId: 'PH-D02', dimensionKey: 'positional_integrity', measurementState: 'measured', scalarValue: 0.61, displayValue: 'Neutral · 9H', detailSummary: 'Taurus H9 Trikona placement', trustCeiling: 'usable', indicatorCount: 2 },
            { dimensionId: 'PH-D03', dimensionKey: 'operating_condition', measurementState: 'measured', scalarValue: 0.72, displayValue: 'Direct · Kumara', detailSummary: 'Uncombust direct motion', trustCeiling: 'usable', indicatorCount: 2 },
            { dimensionId: 'PH-D04', dimensionKey: 'dependency_integrity', measurementState: 'measured', scalarValue: 0.56, displayValue: '+1 / −2', detailSummary: 'Venus dispositor · Tension with Saturn aspect', trustCeiling: 'usable', indicatorCount: 2 },
            { dimensionId: 'PH-D05', dimensionKey: 'divisional_condition', measurementState: 'measured', scalarValue: 0.69, displayValue: 'D9 Pisces', detailSummary: 'D9 Friendly Jupiter sign', trustCeiling: 'usable', indicatorCount: 2 },
          ],
          paiVector: makePai([0.66, 0.61, 0.46, 0.44, 0.58, 0.49, 0.71, 0.52, 0.48, 0.69]),
          competingInfluences: { supportingCount: 1, constrainingCount: 2, competingMode: 'constraint_leaning', transitionsCount: 0 },
          houseFootprint: { occupiedHouses: [9], governedHouses: [3, 8], aspectedHouses: [12, 3, 4], aspectedPlanets: ['Mercury', 'Rahu'], associatedPlanets: [], configurationCount: 1, uniqueConnectedD1Count: 6, indirectReachabilityCount: 3 },
          k07LinkedCirsCount: 1,
          deliverabilityResponsibilitiesCount: 2,
          deliverabilityResponsibilities: [
            { responsibilityId: 'resp-mars-h3', kind: 'bhavesha', targetFunctionRef: 'house:3', orientation: 'mixed', deliverabilityStatus: 'deliverable_with_effort' },
          ],
          structuralCentrality: { dispositorOutDegree: 1, dispositorInDegree: 0, reachabilityShare: 0.08 },
        },
        {
          entityRef: 'planet:Mercury',
          planet: 'Mercury',
          kind: 'classical_planet',
          canonicalCompositePhi: null,
          canonicalCompositePai: null,
          compositeAuthorized: false,
          trustCeiling: 'usable',
          positions: {
            sign: 'Leo',
            degreeInSign: 12.1,
            dms: '12°06′',
            nakshatra: 'Magha',
            pada: 4,
            nakshatraLord: 'Ketu',
            kpSubLord: 'Mercury',
            d1House: 12,
            sripatiHouse: 12,
            kpHouse: 11,
            activeFrameHouse: houseFrame === 'placidus' ? 11 : 12,
            d1Dignity: 'Friendly',
            d9Sign: 'Cancer',
            d9Dignity: 'Neutral',
            isVargottama: false,
            isGandanta: false,
          },
          operating: { isRetrograde: false, isCombust: false, combustionStatus: 'clear_of_solar_orb', baladiAvastha: 'Yuva', angularStrengthClass: 'Apoklima' },
          shadbala: {
            totalRupas: 7.45,
            bphsMinRupas: 7.0,
            bphsUncappedRatio: 1.06,
            passesBphsMin: true,
            issue5FlipsPassFail: false,
          },
          shadbalaSixFold: {
            sthanaBala: 152.0,
            digBala: 44.5,
            kalaBala: 110.0,
            cheshtaBala: 49.5,
            naisargikaBala: 25.7,
            drikBala: 65.3,
            totalVirupas: 447.0,
            source: 'preview',
          },
          ashtakavargaAndVimshopaka: { bavNatalSignBindus: 5, vimshopakaRatio: 0.69, highestVimshopakaScheme: 'Shodashvarga' },
          functionalOrientation: { role: 'Lagnesh & 10th Lord', governedHouses: [1, 10], isYogakaraka: false, isConditionalMaraka: false },
          phiDimensions: [
            { dimensionId: 'PH-D01', dimensionKey: 'intrinsic_capacity', measurementState: 'measured', scalarValue: 0.79, displayValue: '1.06× BPHS', detailSummary: 'Shadbala 7.45R · BAV 5/8 · Vimshopaka 69%', trustCeiling: 'usable', indicatorCount: 3 },
            { dimensionId: 'PH-D02', dimensionKey: 'positional_integrity', measurementState: 'measured', scalarValue: 0.66, displayValue: houseFrame === 'placidus' ? 'Friendly · KP H11' : 'Friendly · H12', detailSummary: houseFrame === 'placidus' ? 'D1 Leo · KP H11 cusp shift (D1 H12)' : 'D1 Leo · Apoklima H12 (KP H11 shift)', trustCeiling: 'usable', indicatorCount: 3 },
            { dimensionId: 'PH-D03', dimensionKey: 'operating_condition', measurementState: 'measured', scalarValue: 0.74, displayValue: 'Direct · Yuva', detailSummary: 'Clear of solar combustion', trustCeiling: 'usable', indicatorCount: 2 },
            { dimensionId: 'PH-D04', dimensionKey: 'dependency_integrity', measurementState: 'measured', scalarValue: 0.81, displayValue: '+3 / −1', detailSummary: 'Anchored inside Sun → Moon → Mercury cycle', trustCeiling: 'usable', indicatorCount: 2 },
            { dimensionId: 'PH-D05', dimensionKey: 'divisional_condition', measurementState: 'measured', scalarValue: 0.69, displayValue: 'D9 Cancer', detailSummary: 'D9 Neutral Moon sign', trustCeiling: 'usable', indicatorCount: 2 },
          ],
          paiVector: makePai([0.79, 0.66, 0.89, 0.77, 0.92, 0.74, 0.62, 0.85, 0.88, 0.69]),
          competingInfluences: { supportingCount: 3, constrainingCount: 1, competingMode: 'support_with_effort', transitionsCount: 0 },
          houseFootprint: { occupiedHouses: [houseFrame === 'placidus' ? 11 : 12], governedHouses: [1, 10], aspectedHouses: [houseFrame === 'placidus' ? 5 : 6], aspectedPlanets: [], associatedPlanets: [], configurationCount: 2, uniqueConnectedD1Count: 6, indirectReachabilityCount: 4 },
          k07LinkedCirsCount: 0,
          deliverabilityResponsibilitiesCount: 3,
          deliverabilityResponsibilities: [
            { responsibilityId: 'resp-merc-h1', kind: 'bhavesha', targetFunctionRef: 'house:1', orientation: 'supportive', deliverabilityStatus: 'deliverable_with_support' },
            { responsibilityId: 'resp-merc-h10', kind: 'bhavesha', targetFunctionRef: 'house:10', orientation: 'supportive', deliverabilityStatus: 'deliverable_with_support' },
          ],
          structuralCentrality: { dispositorOutDegree: 1, dispositorInDegree: 3, reachabilityShare: 0.21 },
        },
        {
          entityRef: 'planet:Jupiter',
          planet: 'Jupiter',
          kind: 'classical_planet',
          canonicalCompositePhi: null,
          canonicalCompositePai: null,
          compositeAuthorized: false,
          trustCeiling: 'usable',
          positions: {
            sign: 'Virgo',
            degreeInSign: 21.6,
            dms: '21°36′',
            nakshatra: 'Hasta',
            pada: 4,
            nakshatraLord: 'Moon',
            kpSubLord: 'Saturn',
            d1House: 1,
            sripatiHouse: 1,
            kpHouse: 1,
            activeFrameHouse: 1,
            d1Dignity: 'Enemy',
            d9Sign: 'Cancer',
            d9Dignity: 'Exalted',
            isVargottama: false,
            isGandanta: false,
          },
          operating: { isRetrograde: false, isCombust: false, combustionStatus: 'clear_of_solar_orb', baladiAvastha: 'Vriddha', angularStrengthClass: 'Kendra' },
          shadbala: {
            totalRupas: 7.82,
            bphsMinRupas: 6.5,
            bphsUncappedRatio: 1.2,
            passesBphsMin: true,
            issue5FlipsPassFail: false,
          },
          shadbalaSixFold: {
            sthanaBala: 156.0,
            digBala: 58.5,
            kalaBala: 104.0,
            cheshtaBala: 44.7,
            naisargikaBala: 34.3,
            drikBala: 71.7,
            totalVirupas: 469.2,
            source: 'preview',
          },
          ashtakavargaAndVimshopaka: { bavNatalSignBindus: 6, vimshopakaRatio: 0.83, highestVimshopakaScheme: 'Shodashvarga' },
          functionalOrientation: { role: '4th & 7th Lord (Kendradhipati)', governedHouses: [4, 7], isYogakaraka: false, isConditionalMaraka: true },
          phiDimensions: [
            { dimensionId: 'PH-D01', dimensionKey: 'intrinsic_capacity', measurementState: 'measured', scalarValue: 0.84, displayValue: '1.20× BPHS', detailSummary: 'Shadbala 7.82R · BAV 6/8 · Vimshopaka 83%', trustCeiling: 'usable', indicatorCount: 3 },
            { dimensionId: 'PH-D02', dimensionKey: 'positional_integrity', measurementState: 'measured', scalarValue: 0.59, displayValue: 'Enemy · Lagna', detailSummary: 'Virgo H1 · Digbala compensated', trustCeiling: 'usable', indicatorCount: 3 },
            { dimensionId: 'PH-D03', dimensionKey: 'operating_condition', measurementState: 'measured', scalarValue: 0.77, displayValue: 'Direct · Digbala', detailSummary: 'Uncombust angular strength', trustCeiling: 'usable', indicatorCount: 2 },
            { dimensionId: 'PH-D04', dimensionKey: 'dependency_integrity', measurementState: 'measured', scalarValue: 0.72, displayValue: '+3 / −1', detailSummary: 'Gajakesari conjunction · Kendradhipati caveat', trustCeiling: 'usable', indicatorCount: 2 },
            { dimensionId: 'PH-D05', dimensionKey: 'divisional_condition', measurementState: 'measured', scalarValue: 0.91, displayValue: 'D9 Exalted', detailSummary: 'D9 Cancer Exaltation reinforces D1', trustCeiling: 'usable', indicatorCount: 2 },
          ],
          paiVector: makePai([0.84, 0.59, 0.67, 0.64, 0.74, 0.82, 0.88, 0.79, 0.81, 0.91]),
          competingInfluences: { supportingCount: 3, constrainingCount: 1, competingMode: 'mixed_dual_channels', transitionsCount: 1 },
          houseFootprint: { occupiedHouses: [1], governedHouses: [4, 7], aspectedHouses: [5, 7, 9], aspectedPlanets: ['Saturn'], associatedPlanets: ['Moon'], configurationCount: 2, uniqueConnectedD1Count: 7, indirectReachabilityCount: 4 },
          k07LinkedCirsCount: 1,
          deliverabilityResponsibilitiesCount: 4,
          deliverabilityResponsibilities: [
            { responsibilityId: 'resp-jup-h4', kind: 'bhavesha', targetFunctionRef: 'house:4', orientation: 'supportive', deliverabilityStatus: 'deliverable_with_support' },
            { responsibilityId: 'resp-jup-h7', kind: 'bhavesha', targetFunctionRef: 'house:7', orientation: 'mixed', deliverabilityStatus: 'mixed_dual_channels' },
          ],
          structuralCentrality: { dispositorOutDegree: 1, dispositorInDegree: 1, reachabilityShare: 0.18 },
        },
        {
          entityRef: 'planet:Venus',
          planet: 'Venus',
          kind: 'classical_planet',
          canonicalCompositePhi: null,
          canonicalCompositePai: null,
          compositeAuthorized: false,
          trustCeiling: 'usable',
          positions: {
            sign: 'Cancer',
            degreeInSign: 11.4,
            dms: '11°24′',
            nakshatra: 'Pushya',
            pada: 3,
            nakshatraLord: 'Saturn',
            kpSubLord: 'Venus',
            d1House: 11,
            sripatiHouse: 11,
            kpHouse: 11,
            activeFrameHouse: 11,
            d1Dignity: 'Enemy',
            d9Sign: 'Libra',
            d9Dignity: 'Swakshetra (Own Sign)',
            isVargottama: false,
            isGandanta: false,
          },
          operating: { isRetrograde: false, isCombust: false, combustionStatus: 'clear_of_solar_orb', baladiAvastha: 'Yuva', angularStrengthClass: 'Panapara' },
          shadbala: { totalRupas: 6.94, bphsMinRupas: 5.5, bphsUncappedRatio: 1.26, passesBphsMin: true, issue5FlipsPassFail: false },
          shadbalaSixFold: { sthanaBala: 138.0, digBala: 36.4, kalaBala: 98.0, cheshtaBala: 41.0, naisargikaBala: 42.9, drikBala: 60.1, totalVirupas: 416.4, source: 'preview' },
          ashtakavargaAndVimshopaka: { bavNatalSignBindus: 5, vimshopakaRatio: 0.76, highestVimshopakaScheme: 'Shodashvarga' },
          functionalOrientation: { role: '2nd & 9th Lord (Trikona Benefic)', governedHouses: [2, 9], isYogakaraka: false, isConditionalMaraka: true },
          phiDimensions: [
            { dimensionId: 'PH-D01', dimensionKey: 'intrinsic_capacity', measurementState: 'measured', scalarValue: 0.76, displayValue: '1.26× BPHS', detailSummary: 'Shadbala 6.94R · BAV 5/8', trustCeiling: 'usable', indicatorCount: 3 },
            { dimensionId: 'PH-D02', dimensionKey: 'positional_integrity', measurementState: 'measured', scalarValue: 0.62, displayValue: 'Enemy · H11', detailSummary: 'D1 Cancer Gain house · Pushya star', trustCeiling: 'usable', indicatorCount: 2 },
            { dimensionId: 'PH-D03', dimensionKey: 'operating_condition', measurementState: 'measured', scalarValue: 0.78, displayValue: 'Direct · Yuva', detailSummary: 'Clear separation from Sun (16.5°)', trustCeiling: 'usable', indicatorCount: 2 },
            { dimensionId: 'PH-D04', dimensionKey: 'dependency_integrity', measurementState: 'measured', scalarValue: 0.74, displayValue: '+3 / −1', detailSummary: 'Saturn star lord & aspect · Moon sign lord', trustCeiling: 'usable', indicatorCount: 2 },
            { dimensionId: 'PH-D05', dimensionKey: 'divisional_condition', measurementState: 'measured', scalarValue: 0.85, displayValue: 'D9 Own Sign', detailSummary: 'D9 Libra Moolatrikona resilience', trustCeiling: 'usable', indicatorCount: 2 },
          ],
          paiVector: makePai([0.76, 0.62, 0.78, 0.54, 0.71, 0.63, 0.59, 0.66, 0.75, 0.85]),
          competingInfluences: { supportingCount: 3, constrainingCount: 1, competingMode: 'support_with_effort', transitionsCount: 0 },
          houseFootprint: { occupiedHouses: [11], governedHouses: [2, 9], aspectedHouses: [5], aspectedPlanets: ['Saturn'], associatedPlanets: ['Sun'], configurationCount: 1, uniqueConnectedD1Count: 5, indirectReachabilityCount: 3 },
          k07LinkedCirsCount: 0,
          deliverabilityResponsibilitiesCount: 3,
          deliverabilityResponsibilities: [
            { responsibilityId: 'resp-ven-h9', kind: 'bhavesha', targetFunctionRef: 'house:9', orientation: 'supportive', deliverabilityStatus: 'deliverable_with_support' },
          ],
          structuralCentrality: { dispositorOutDegree: 1, dispositorInDegree: 1, reachabilityShare: 0.11 },
        },
      ],
      lunarNodes: [
        {
          entityRef: 'planet:Rahu',
          planet: 'Rahu',
          kind: 'lunar_node',
          canonicalCompositeNci: null,
          canonicalCompositePai: null,
          compositeAuthorized: false,
          shadbalaAndBavFabricated: false,
          nodeCalculationConvention: 'mean',
          reliabilityCeiling: 'provisional',
          positions: {
            sign: 'Sagittarius',
            degreeInSign: 4.3,
            dms: '04°18′',
            nakshatra: 'Mula',
            pada: 2,
            nakshatraLord: 'Ketu',
            kpSubLord: 'Venus',
            d1House: 4,
            sripatiHouse: 4,
            kpHouse: 4,
            activeFrameHouse: 4,
          },
          dimensions: [
            { dimensionId: 'NC-D01', dimensionKey: 'sign_dispositor_backing', measurementState: 'measured', scalarValue: 0.76, trustCeiling: 'usable' },
            { dimensionId: 'NC-D02', dimensionKey: 'stellar_dispositor_backing', measurementState: 'measured', scalarValue: 0.64, trustCeiling: 'provisional' },
            { dimensionId: 'NC-D03', dimensionKey: 'house_axis_grounding', measurementState: 'measured', scalarValue: 0.71, trustCeiling: 'usable' },
            { dimensionId: 'NC-D04', dimensionKey: 'conjunction_exposure', measurementState: 'measured', scalarValue: 0.68, trustCeiling: 'usable' },
            { dimensionId: 'NC-D05', dimensionKey: 'aspectual_modulation', measurementState: 'measured', scalarValue: 0.62, trustCeiling: 'usable' },
            { dimensionId: 'NC-D06', dimensionKey: 'nodal_boundary_margin', measurementState: 'measured', scalarValue: 0.79, trustCeiling: 'usable' },
            { dimensionId: 'NC-D07', dimensionKey: 'd9_nodal_congruence', measurementState: 'measured', scalarValue: 0.72, trustCeiling: 'usable' },
          ],
          dispositorSummary: {
            signDispositor: { d1SignLord: 'Jupiter', d9SignLord: 'Venus' },
            stellarDispositor: { nakshatraLord: 'Ketu' },
          },
          meanVsTrueSensitivity: { deltaDeg: 0.85, sameSignBothConventions: true, sameNakshatraBothConventions: true },
          paiVector: makePai([0.71, 0.65, 0.58, 0.42, 0.0, 0.52, 0.61, 0.59, 0.55, 0.72]),
          k07LinkedCirsCount: 1,
        },
        {
          entityRef: 'planet:Ketu',
          planet: 'Ketu',
          kind: 'lunar_node',
          canonicalCompositeNci: null,
          canonicalCompositePai: null,
          compositeAuthorized: false,
          shadbalaAndBavFabricated: false,
          nodeCalculationConvention: 'mean',
          reliabilityCeiling: 'provisional',
          positions: {
            sign: 'Gemini',
            degreeInSign: 4.3,
            dms: '04°18′',
            nakshatra: 'Mrigashira',
            pada: 4,
            nakshatraLord: 'Mars',
            kpSubLord: 'Jupiter',
            d1House: 10,
            sripatiHouse: 10,
            kpHouse: 10,
            activeFrameHouse: 10,
          },
          dimensions: [
            { dimensionId: 'NC-D01', dimensionKey: 'sign_dispositor_backing', measurementState: 'measured', scalarValue: 0.74, trustCeiling: 'usable' },
            { dimensionId: 'NC-D02', dimensionKey: 'stellar_dispositor_backing', measurementState: 'measured', scalarValue: 0.61, trustCeiling: 'provisional' },
            { dimensionId: 'NC-D03', dimensionKey: 'house_axis_grounding', measurementState: 'measured', scalarValue: 0.78, trustCeiling: 'usable' },
            { dimensionId: 'NC-D04', dimensionKey: 'conjunction_exposure', measurementState: 'measured', scalarValue: 0.73, trustCeiling: 'usable' },
            { dimensionId: 'NC-D05', dimensionKey: 'aspectual_modulation', measurementState: 'measured', scalarValue: 0.66, trustCeiling: 'usable' },
            { dimensionId: 'NC-D06', dimensionKey: 'nodal_boundary_margin', measurementState: 'measured', scalarValue: 0.79, trustCeiling: 'usable' },
            { dimensionId: 'NC-D07', dimensionKey: 'd9_nodal_congruence', measurementState: 'measured', scalarValue: 0.7, trustCeiling: 'usable' },
          ],
          dispositorSummary: {
            signDispositor: { d1SignLord: 'Mercury', d9SignLord: 'Jupiter' },
            stellarDispositor: { nakshatraLord: 'Mars' },
          },
          meanVsTrueSensitivity: { deltaDeg: 0.85, sameSignBothConventions: true, sameNakshatraBothConventions: true },
          paiVector: makePai([0.74, 0.72, 0.61, 0.44, 0.0, 0.56, 0.58, 0.62, 0.63, 0.7]),
          k07LinkedCirsCount: 0,
        },
      ],
      jointNodalAxisSummary: {
        axisHouses: [4, 10],
        axisSigns: ['Sagittarius', 'Gemini'],
        axisDispositors: ['Jupiter', 'Mercury'],
        qualitativeBalanceNote: '4H–10H Kendra-grounded nodal axis anchored by Jupiter and Lagnesh Mercury.',
      },
    };
  } else if (sliceKey === 'dispositors') {
    data = {
      relationalSummary: previewRelationalSummary,
      d1Dispositor: {
        dci: 0.28,
        hasSingleFinalDispositor: false,
        singleFinalDispositorEntityId: null,
        multipleTerminalBasinsDetected: true,
        selfDispositedEntities: ['planet:Saturn'],
        mutualDispositorPairs: [],
        closedMultiPlanetCycles: [['Sun', 'Moon', 'Mercury']],
        terminalBasins: [
          { basinId: 'basin-saturn', members: ['planet:Saturn'], kind: 'self_disposited_sink' },
          { basinId: 'basin-cycle', members: ['planet:Sun', 'planet:Moon', 'planet:Mercury'], kind: 'closed_cycle_basin' },
        ],
        subjectDependencies: [
          { entityRef: 'planet:Saturn', subject: 'Saturn', directDispositorSubject: 'Saturn', nakshatraLordSubject: 'Moon', sharedDirectDispositorPeers: [], chainPathSubjects: ['Saturn'], sccId: 'scc-saturn', sccMembers: ['Saturn'], hopsToTerminalBasin: 0, isSelfDisposited: true, isInCycle: false, isTerminalSinkMember: true, directDependentsCount: 0, totalUpstreamDependentCount: 0, inParivartana: false, parivartanaPartners: [], qualitativeSummary: 'Self-disposited Swakshetra basin in Capricorn (H5).', terminalBasinKind: 'self_disposited' },
          { entityRef: 'planet:Sun', subject: 'Sun', directDispositorSubject: 'Moon', nakshatraLordSubject: 'Mercury', sharedDirectDispositorPeers: ['Venus'], chainPathSubjects: ['Sun', 'Moon', 'Mercury'], sccId: 'scc-triad', sccMembers: ['Sun', 'Moon', 'Mercury'], hopsToTerminalBasin: 0, isSelfDisposited: false, isInCycle: true, isTerminalSinkMember: true, directDependentsCount: 1, totalUpstreamDependentCount: 3, inParivartana: false, parivartanaPartners: [], qualitativeSummary: 'Member of 3-planet Sun → Moon → Mercury cycle basin.', terminalBasinKind: 'closed_cycle' },
          { entityRef: 'planet:Moon', subject: 'Moon', directDispositorSubject: 'Mercury', nakshatraLordSubject: 'Moon', sharedDirectDispositorPeers: ['Jupiter', 'Ketu'], chainPathSubjects: ['Moon', 'Mercury', 'Sun'], sccId: 'scc-triad', sccMembers: ['Sun', 'Moon', 'Mercury'], hopsToTerminalBasin: 0, isSelfDisposited: false, isInCycle: true, isTerminalSinkMember: true, directDependentsCount: 2, totalUpstreamDependentCount: 4, inParivartana: false, parivartanaPartners: [], qualitativeSummary: 'Anchored inside the Sun → Moon → Mercury 3-planet dispositor cycle.', terminalBasinKind: 'closed_cycle' },
          { entityRef: 'planet:Mercury', subject: 'Mercury', directDispositorSubject: 'Sun', nakshatraLordSubject: 'Ketu', sharedDirectDispositorPeers: [], chainPathSubjects: ['Mercury', 'Sun', 'Moon'], sccId: 'scc-triad', sccMembers: ['Sun', 'Moon', 'Mercury'], hopsToTerminalBasin: 0, isSelfDisposited: false, isInCycle: true, isTerminalSinkMember: true, directDependentsCount: 3, totalUpstreamDependentCount: 5, inParivartana: false, parivartanaPartners: [], qualitativeSummary: 'Lagnesh routing Jupiter, Moon, and Ketu into the central dispositor cycle.', terminalBasinKind: 'closed_cycle' },
          { entityRef: 'planet:Jupiter', subject: 'Jupiter', directDispositorSubject: 'Mercury', nakshatraLordSubject: 'Moon', sharedDirectDispositorPeers: ['Moon', 'Ketu'], chainPathSubjects: ['Jupiter', 'Mercury', 'Sun', 'Moon'], sccId: 'scc-jup', sccMembers: ['Jupiter'], hopsToTerminalBasin: 1, isSelfDisposited: false, isInCycle: false, isTerminalSinkMember: false, directDependentsCount: 1, totalUpstreamDependentCount: 1, inParivartana: false, parivartanaPartners: [], qualitativeSummary: '1 hop via Lagnesh Mercury to central cycle basin.', terminalBasinKind: 'upstream_feeder' },
          { entityRef: 'planet:Venus', subject: 'Venus', directDispositorSubject: 'Moon', nakshatraLordSubject: 'Saturn', sharedDirectDispositorPeers: ['Sun'], chainPathSubjects: ['Venus', 'Moon', 'Mercury'], sccId: 'scc-ven', sccMembers: ['Venus'], hopsToTerminalBasin: 1, isSelfDisposited: false, isInCycle: false, isTerminalSinkMember: false, directDependentsCount: 1, totalUpstreamDependentCount: 1, inParivartana: false, parivartanaPartners: [], qualitativeSummary: '1 hop via Moon (sign) with Saturn stellar reinforcement.', terminalBasinKind: 'upstream_feeder' },
          { entityRef: 'planet:Mars', subject: 'Mars', directDispositorSubject: 'Venus', nakshatraLordSubject: 'Moon', sharedDirectDispositorPeers: [], chainPathSubjects: ['Mars', 'Venus', 'Moon'], sccId: 'scc-mars', sccMembers: ['Mars'], hopsToTerminalBasin: 2, isSelfDisposited: false, isInCycle: false, isTerminalSinkMember: false, directDependentsCount: 0, totalUpstreamDependentCount: 0, inParivartana: false, parivartanaPartners: [], qualitativeSummary: '2 hops through Venus → Moon into Lagnesh loop.', terminalBasinKind: 'upstream_feeder' },
          { entityRef: 'planet:Rahu', subject: 'Rahu', directDispositorSubject: 'Jupiter', nakshatraLordSubject: 'Ketu', sharedDirectDispositorPeers: [], chainPathSubjects: ['Rahu', 'Jupiter', 'Mercury'], sccId: 'scc-rahu', sccMembers: ['Rahu'], hopsToTerminalBasin: 2, isSelfDisposited: false, isInCycle: false, isTerminalSinkMember: false, directDependentsCount: 0, totalUpstreamDependentCount: 0, inParivartana: false, parivartanaPartners: [], qualitativeSummary: '2 hops via Jupiter → Mercury.', terminalBasinKind: 'upstream_feeder' },
          { entityRef: 'planet:Ketu', subject: 'Ketu', directDispositorSubject: 'Mercury', nakshatraLordSubject: 'Mars', sharedDirectDispositorPeers: ['Moon', 'Jupiter'], chainPathSubjects: ['Ketu', 'Mercury', 'Sun'], sccId: 'scc-ketu', sccMembers: ['Ketu'], hopsToTerminalBasin: 1, isSelfDisposited: false, isInCycle: false, isTerminalSinkMember: false, directDependentsCount: 0, totalUpstreamDependentCount: 0, inParivartana: false, parivartanaPartners: [], qualitativeSummary: '1 hop directly via Mercury.', terminalBasinKind: 'upstream_feeder' },
        ],
      },
      d9DispositorSummary: {
        dci: 0.34,
        hasSingleFinalDispositor: true,
        singleFinalDispositorEntityId: 'planet:Moon',
        mutualDispositorPairs: [],
        closedMultiPlanetCycles: [],
      },
      cyclicSafeguardsApplied: [
        { cycleId: 'scc-triad', rule: 'Non-recursive loop safeguard enforced across Sun–Moon–Mercury cycle' },
      ],
    };
  } else if (sliceKey === 'structural') {
    data = {
      houseFrame,
      collectivePlanetaryCores: [
        {
          coreId: 'core-scc-triad',
          sccId: 'scc-triad',
          coreType: 'circular_dispositor_chain',
          memberEntities: ['planet:Sun', 'planet:Moon', 'planet:Mercury'],
          internalCycleEdges: [
            { fromEntityId: 'planet:Sun', toEntityId: 'planet:Moon' },
            { fromEntityId: 'planet:Moon', toEntityId: 'planet:Mercury' },
            { fromEntityId: 'planet:Mercury', toEntityId: 'planet:Sun' },
          ],
          externalInboundDependents: ['planet:Jupiter', 'planet:Venus', 'planet:Ketu'],
          conditionSummary: 'Three-planet closed mutual dispositor cycle anchoring Lagna and 10th/11th house pathways without runaway recursion.',
        },
        {
          coreId: 'core-saturn-sink',
          sccId: 'scc-saturn',
          coreType: 'self_disposited_sink',
          memberEntities: ['planet:Saturn'],
          internalCycleEdges: [],
          externalInboundDependents: [],
          conditionSummary: 'Independent self-disposited Capricorn core holding 5th/6th house stability.',
        },
      ],
      authorityConcentration: {
        dispositional_authority: {
          scope: 'dispositional_authority',
          projectionId: 'dispositor',
          herfindahlConcentrationC: 0.238,
          effectiveHubsCount: 4.2,
          isComplete: true,
          renormalized: false,
          topHubEntityIds: ['planet:Mercury', 'planet:Moon', 'planet:Saturn'],
          limitation: 'Measures how dispositor authority is distributed neutrally across planets without ranking chart quality.',
          shares: [
            { entityId: 'planet:Mercury', label: 'Mercury', rawCount: 5, share: 0.31 },
            { entityId: 'planet:Moon', label: 'Moon', rawCount: 4, share: 0.25 },
            { entityId: 'planet:Saturn', label: 'Saturn', rawCount: 3, share: 0.19 },
            { entityId: 'planet:Jupiter', label: 'Jupiter', rawCount: 2, share: 0.13 },
            { entityId: 'planet:Sun', label: 'Sun', rawCount: 2, share: 0.12 },
          ],
        },
        house_governance: {
          scope: 'house_governance',
          projectionId: 'house_governance',
          herfindahlConcentrationC: 0.195,
          effectiveHubsCount: 5.1,
          isComplete: true,
          renormalized: false,
          topHubEntityIds: ['planet:Mercury', 'planet:Jupiter', 'planet:Saturn'],
          limitation: 'Balanced dual-sign governance spread across Kendra and Trikona lords.',
          shares: [
            { entityId: 'planet:Mercury', label: 'Mercury', rawCount: 2, share: 0.24 },
            { entityId: 'planet:Jupiter', label: 'Jupiter', rawCount: 2, share: 0.22 },
            { entityId: 'planet:Saturn', label: 'Saturn', rawCount: 2, share: 0.2 },
            { entityId: 'planet:Venus', label: 'Venus', rawCount: 2, share: 0.18 },
            { entityId: 'planet:Mars', label: 'Mars', rawCount: 2, share: 0.16 },
          ],
        },
      },
      criticalityProfile: [
        {
          recordId: 'crit-mercury',
          subjectEntityId: 'house:1',
          criticalTargetEntityId: 'planet:Mercury',
          dependencyClass: 'direct',
          projectionId: 'house_governance',
          baselineReachableCount: 7,
          constrainedReachableCount: 4,
          counterfactualReachabilityDrop: 3,
          affectedDownstreamEntities: ['house:1', 'house:10', 'planet:Jupiter', 'planet:Moon'],
          isMandatoryDominator: true,
          alternativeDisjointPaths: 2,
          targetConditionStatus: 'measured_usable',
          targetConditionUncertaintyPreserved: true,
          centralityRankNote: 'Lagnesh & 10th-lord hub routing both Lagna and Career pathways.',
        },
        {
          recordId: 'crit-saturn',
          subjectEntityId: 'house:5',
          criticalTargetEntityId: 'planet:Saturn',
          dependencyClass: 'unique',
          projectionId: 'dispositor',
          baselineReachableCount: 5,
          constrainedReachableCount: 3,
          counterfactualReachabilityDrop: 2,
          affectedDownstreamEntities: ['house:5', 'house:6', 'planet:Venus'],
          isMandatoryDominator: false,
          alternativeDisjointPaths: 1,
          targetConditionStatus: 'measured_usable',
          targetConditionUncertaintyPreserved: true,
          centralityRankNote: 'Self-disposited anchor operating independently from the central Sun–Moon–Mercury cycle.',
        },
      ],
      bottlenecks: [
        {
          bottleneckId: 'bn-mercury-career',
          bottleneckType: 'functional',
          targetEntityId: 'house:10',
          limitingNodeEntityId: 'planet:Mercury',
          executionStatus: 'completed',
          upstreamStrengths: ['Shadbala 7.45R (>1.0x BPHS)', 'KP Sub-Lord alignment'],
          limitingFactor: 'Lagnesh and 10th lord share the same single planetary conduit in H12.',
          downstreamExposure: ['Career Execution (H10)', 'Lagna Direction (H1)'],
          applicableModifications: ['KP 11th cusp shift softens H12 isolation'],
          alternativePathways: ['Jupiter 1H Digbala aspect & Ketu 10H placement provide secondary routes'],
        },
      ],
      alternativePathways: [
        {
          sourceEntityId: 'planet:Moon',
          targetEntityId: 'house:10',
          projectionId: 'house_governance',
          vertexDisjointPathCount: 2,
          edgeDisjointPathCount: 2,
          representativePaths: [
            ['Moon', 'Mercury', 'House 10'],
            ['Moon', 'Jupiter', 'House 1', 'House 10'],
          ],
          sharedLineageOverlapDetected: false,
          classification: 'independent_redundant_routes',
          stressTestDropIfPrimaryConstrained: 1,
        },
        {
          sourceEntityId: 'planet:Venus',
          targetEntityId: 'house:5',
          projectionId: 'dispositor',
          vertexDisjointPathCount: 2,
          edgeDisjointPathCount: 2,
          representativePaths: [
            ['Venus', 'Saturn (Stellar)', 'House 5'],
            ['Venus', 'Sun', 'House 5 (7H Drishti)'],
          ],
          sharedLineageOverlapDetected: false,
          classification: 'independent_redundant_routes',
          stressTestDropIfPrimaryConstrained: 1,
        },
      ],
      resilienceRecords: [
        {
          domain: 'foundational',
          activeMechanisms: ['reinforcement', 'redundancy'],
          supportingPathways: ['Jupiter–Moon Gajakesari in H1', 'Lagnesh Shadbala > 1.0x BPHS'],
          constrainingPathwaysPreserved: ['Lagnesh placed in D1 H12'],
          redundancyCount: 2,
          compensationDetails: ['D9 Navamsa Jupiter exaltation provides harmonic resilience'],
          resilienceAssessment: 'multi_channel_resilient',
        },
        {
          domain: 'planetary_dependency',
          activeMechanisms: ['redundancy', 'compensation'],
          supportingPathways: ['Dual terminal basins (Saturn self-disposited + Sun/Moon/Mercury loop)'],
          constrainingPathwaysPreserved: ['Sun Ashlesha Gandanta boundary sensitivity'],
          redundancyCount: 2,
          compensationDetails: ['Saturn operates independently of central 3-planet basin'],
          resilienceAssessment: 'multi_channel_resilient',
        },
      ],
      emergentPatterns: [
        { patternId: 'Dual-core', active: true, evidenceSummary: 'Chart splits cleanly across a self-disposited Saturn anchor and the Sun–Moon–Mercury cycle hub.', primaryEntities: ['planet:Saturn', 'planet:Mercury', 'planet:Moon'], isDeterministicArchetypeOrPrediction: false },
        { patternId: 'Reinforced', active: true, evidenceSummary: 'Jupiter D9 exaltation and Saturn D1 Swakshetra provide cross-divisional reinforcement.', primaryEntities: ['planet:Jupiter', 'planet:Saturn'], isDeterministicArchetypeOrPrediction: false },
        { patternId: 'Foundationally anchored', active: true, evidenceSummary: 'Benefic Moon and Digbala Jupiter anchor the 1st-house Lagna Kendra.', primaryEntities: ['planet:Moon', 'planet:Jupiter', 'house:1'], isDeterministicArchetypeOrPrediction: false },
        { patternId: 'Divisional-contrast', active: true, evidenceSummary: 'Jupiter contrasts D1 Enemy dignity with D9 Exaltation.', primaryEntities: ['planet:Jupiter'], isDeterministicArchetypeOrPrediction: false },
        { patternId: 'Centralised', active: false, evidenceSummary: 'Authority is distributed across multiple planetary hubs rather than concentrated in a single planet.', primaryEntities: [], isDeterministicArchetypeOrPrediction: false },
      ],
      houseInterconnectionSummary: {
        houseCount: 12,
        nonZeroHimEdgesCount: 14,
        topConnectedHouses: [
          { houseNumber: 1, connectedHouseCount: 6 },
          { houseNumber: 5, connectedHouseCount: 5 },
          { houseNumber: 11, connectedHouseCount: 5 },
          { houseNumber: 10, connectedHouseCount: 4 },
        ],
        himEdges: [
          { fromHouse: 1, toHouse: 10, hasSharedLordship: true, hasExchange: false, hasAspect: false, hasOccupationLink: false, hasConfigurationParticipation: true, viaEntities: ['planet:Mercury'], connectionTypes: ['shared_lordship', 'configuration_link'], weight: 2, polarity: 'support' },
          { fromHouse: 1, toHouse: 5, hasSharedLordship: false, hasExchange: false, hasAspect: true, hasOccupationLink: false, hasConfigurationParticipation: true, viaEntities: ['planet:Jupiter'], connectionTypes: ['graha_drishti', 'trikona_link'], weight: 2, polarity: 'support' },
          { fromHouse: 1, toHouse: 9, hasSharedLordship: false, hasExchange: false, hasAspect: true, hasOccupationLink: false, hasConfigurationParticipation: false, viaEntities: ['planet:Jupiter'], connectionTypes: ['graha_drishti'], weight: 1, polarity: 'support' },
          { fromHouse: 1, toHouse: 11, hasSharedLordship: false, hasExchange: false, hasAspect: false, hasOccupationLink: true, hasConfigurationParticipation: true, viaEntities: ['planet:Moon'], connectionTypes: ['lord_occupation_link'], weight: 2, polarity: 'support' },
          { fromHouse: 5, toHouse: 6, hasSharedLordship: true, hasExchange: false, hasAspect: false, hasOccupationLink: false, hasConfigurationParticipation: false, viaEntities: ['planet:Saturn'], connectionTypes: ['shared_lordship'], weight: 1, polarity: 'neutral' },
          { fromHouse: 5, toHouse: 11, hasSharedLordship: false, hasExchange: false, hasAspect: true, hasOccupationLink: false, hasConfigurationParticipation: false, viaEntities: ['planet:Saturn'], connectionTypes: ['graha_drishti'], weight: 2, polarity: 'support' },
          { fromHouse: 5, toHouse: 2, hasSharedLordship: false, hasExchange: false, hasAspect: true, hasOccupationLink: false, hasConfigurationParticipation: false, viaEntities: ['planet:Saturn'], connectionTypes: ['graha_drishti_10th'], weight: 1, polarity: 'support' },
          { fromHouse: 9, toHouse: 4, hasSharedLordship: false, hasExchange: false, hasAspect: true, hasOccupationLink: false, hasConfigurationParticipation: false, viaEntities: ['planet:Mars'], connectionTypes: ['graha_drishti_8th'], weight: 1, polarity: 'constraint' },
          { fromHouse: 11, toHouse: 12, hasSharedLordship: false, hasExchange: false, hasAspect: false, hasOccupationLink: true, hasConfigurationParticipation: false, viaEntities: ['planet:Sun'], connectionTypes: ['lord_occupation_link'], weight: 1, polarity: 'neutral' },
          { fromHouse: 12, toHouse: 1, hasSharedLordship: false, hasExchange: false, hasAspect: false, hasOccupationLink: true, hasConfigurationParticipation: false, viaEntities: ['planet:Mercury'], connectionTypes: ['lagnesh_occupation_link'], weight: 2, polarity: 'neutral' },
        ],
        houseRecords: [],
      },
      structuralFindings: [],
      chartStructureProfile: buildPreviewChartStructureProfile(houseFrame),
    };
  } else if (sliceKey === 'modifications') {
    data = {
      pmlEntries: [
        {
          modificationId: 'pml-sat-vakri',
          targetEntityId: 'planet:Saturn',
          mechanismType: 'reinforcement',
          ruleId: 'I05_RETROGRADE_CHESTA',
          originalState: 'Swakshetra Capricorn (5H)',
          resultingState: 'Heightened Cheshta intensity preserved alongside deliberate pacing',
          evidenceIds: ['ev-sat-01'],
        },
        {
          modificationId: 'pml-jup-d9',
          targetEntityId: 'planet:Jupiter',
          mechanismType: 'independent_compensation',
          ruleId: 'I06_D9_EXALTATION_SUPPORT',
          originalState: 'D1 Virgo (Enemy Rashi)',
          resultingState: 'Compensated by D9 Cancer Exaltation + Digbala without erasing D1 friction',
          evidenceIds: ['ev-jup-01'],
        },
        {
          modificationId: 'pml-sun-sandhi',
          targetEntityId: 'planet:Sun',
          mechanismType: 'attenuation',
          ruleId: 'I05_GANDANTA_BOUNDARY',
          originalState: 'Cancer 11H Friendly placement',
          resultingState: 'Requires boundary sensitivity check near 27°54′ Ashlesha',
          evidenceIds: ['ev-sun-01'],
        },
      ],
      neechaBhangaAudit: {
        debilitatedSubjectsCount: 0,
        summary: 'No classical debilitation triggered on D1; Jupiter D1 Virgo friction receives independent compensation via D9 Cancer exaltation and H1 Digbala.',
        records: [],
      },
      configurationIntegrityRecords: [
        { configurationId: 'gaja_kesari', integrityStatus: 'verified_without_dosha_subtraction' },
      ],
      cyclicDispositorSafeguards: [
        {
          mechanism: 'non_recursive_phi_guard',
          summary: 'Sun → Moon → Mercury 3-planet cycle evaluated with a bounded non-recursive safeguard.',
        },
      ],
      unresolvedRequirements: [
        {
          requirementId: 'UR-01',
          subjectRef: 'planet:Sun',
          note: 'Sun at 27°54′ Ashlesha lies within 2.1° of Gandanta boundary; verify birth-minute tolerance if exact ascendant/nakshatra sub-periods shift.',
        },
      ],
    };
  } else if (sliceKey === 'ascendant') {
    data = {
      houseFrame,
      entityRef: 'ascendant:Ascendant',
      canonicalCompositeAhi: null,
      compositeAuthorized: false,
      ascendant: {
        sign: 'Virgo',
        longitudeDeg: 164.32,
        degreeInSign: 14.32,
        dms: '14°19′',
        nakshatra: 'Hasta',
        nakshatraLord: 'Moon',
        pada: 2,
        subLord: 'Mercury',
      },
      lagneshPlanet: 'Mercury',
      ahiVector: [
        { dimensionId: 'AH-D01', symbol: 'Lagna Sign Purity', measurementState: 'measured', scalarValue: 0.78, displayValue: 'Virgo', trustCeiling: 'usable' },
        { dimensionId: 'AH-D02', symbol: 'Lagnesh Condition', measurementState: 'measured', scalarValue: 0.74, displayValue: 'Mercury 1.06×', trustCeiling: 'usable' },
        { dimensionId: 'AH-D03', symbol: 'Angular Strength', measurementState: 'measured', scalarValue: 0.82, displayValue: '492v · 32 SAV', trustCeiling: 'usable' },
        { dimensionId: 'AH-D04', symbol: 'Benefic Protection', measurementState: 'measured', scalarValue: 0.86, displayValue: 'Moon + Jupiter', trustCeiling: 'usable' },
        { dimensionId: 'AH-D05', symbol: 'Affliction Exposure', measurementState: 'measured', scalarValue: 0.24, displayValue: 'Low Malefic Load', trustCeiling: 'usable' },
        { dimensionId: 'AH-D06', symbol: 'Nakshatra Stability', measurementState: 'measured', scalarValue: 0.79, displayValue: 'Hasta Pada 2', trustCeiling: 'usable' },
        { dimensionId: 'AH-D07', symbol: 'Navamsa Congruence', measurementState: 'measured', scalarValue: 0.76, displayValue: 'D9 Taurus', trustCeiling: 'usable' },
        { dimensionId: 'AH-D08', symbol: 'Boundary Margin', measurementState: 'measured', scalarValue: 0.88, displayValue: '14.3° Mid-Sign', trustCeiling: 'usable' },
      ],
      positionalCondition: {
        boundaryDistances: [
          { boundaryKind: 'sign_boundary', ruleConvention: 'Sidereal 30° Virgo', nearestBoundaryDistanceDeg: 14.32, boundaryMarginDeg: 14.32, stabilityAssessment: 'interior_stable' },
          { boundaryKind: 'nakshatra_boundary', ruleConvention: 'Hasta (10°00′–23°20′ Virgo)', nearestBoundaryDistanceDeg: 4.32, boundaryMarginDeg: 4.32, stabilityAssessment: 'interior_stable' },
          { boundaryKind: 'pada_boundary', ruleConvention: 'Hasta Pada 2 (13°20′–16°40′)', nearestBoundaryDistanceDeg: 0.99, boundaryMarginDeg: 0.99, stabilityAssessment: 'moderate_pada_sensitivity' },
        ],
      },
      lagneshCondition: {
        q02LagneshProfileRef: {
          capacityUncappedRatio: 1.06,
          surplusOrDeficitRupas: 0.45,
        },
        structuralContext: {
          sign: 'Leo',
          dignityLabel: 'Friendly',
          wholeSignHouse: 12,
          bhavaChalitHouse: 12,
          kpPlacidusHouse: 11,
          dispositor: 'Sun',
          otherGovernedHouses: [10],
        },
        lagneshConditionClassifications: [
          'shadbala_above_bphs_threshold',
          'kp_eleventh_cusp_shift',
          'dual_kendra_lord_h1_h10',
        ],
      },
      firstHouseStructuralCondition: {
        bhavabala: { totalVirupas: 492 },
        ashtakavarga: { savBindus: 32 },
        frameSeparation: {
          wholeSignOccupants: ['Moon', 'Jupiter'],
          bhavaChalitOccupants: ['Moon', 'Jupiter'],
          kpPlacidusOccupants: ['Moon', 'Jupiter'],
        },
        occupants: [
          { planet: 'Moon', role: '11th Lord in Lagna' },
          { planet: 'Jupiter', role: '4th & 7th Lord with Digbala' },
        ],
        aspects: [
          { sourcePlanet: 'Mercury', aspectType: 'dispositor_anchor' },
        ],
      },
      ascendantLagneshAlignment: {
        lagneshOccupiesFirstHouseWholeSign: false,
        lagneshAspectsFirstHouseOrAscendant: 'indirect_via_moon_sun_cycle',
        directSupportMechanisms: ['Mercury Shadbala 7.45R (>1.0× BPHS)', 'KP 11th-cusp elevation'],
        indirectSupportMechanisms: ['Sun–Moon–Mercury mutual dispositor cycle anchors Lagnesh'],
        qualifiedConstraints: ['Whole-Sign 12th house placement adds contemplative solitude'],
        alignmentPathways: [
          { pathwayId: 'pw-lagna-h10', targetFoundationalProperty: 'Lagna–Karma Bridge (H1 ↔ H10)', relationshipTypes: ['shared_lordship', 'kp_cuspal_alignment'] },
          { pathwayId: 'pw-lagna-jup', targetFoundationalProperty: 'Jupiter Digbala in 1st House', relationshipTypes: ['angular_benefic_support'] },
        ],
      },
      kendraNetwork: {
        kendraHouses: [
          { houseNumber: 1, lord: 'Mercury', bhavabalaTotalVirupas: 492, classification: 'kendra_trikona_anchor', dependabilityCeiling: 'usable', supportingMechanisms: ['Moon + Jupiter Gajakesari in Lagna', '32 SAV Bindus'], constrainingMechanisms: ['Lagnesh placed in D1 H12'] },
          { houseNumber: 4, lord: 'Jupiter', bhavabalaTotalVirupas: 438, classification: 'kendra_pillar', dependabilityCeiling: 'usable', supportingMechanisms: ['Lord Jupiter in Digbala Lagna'], constrainingMechanisms: ['Rahu occupation + Mars 8th aspect'] },
          { houseNumber: 7, lord: 'Jupiter', bhavabalaTotalVirupas: 462, classification: 'kendra_pillar', dependabilityCeiling: 'usable', supportingMechanisms: ['Direct 7th Drishti from Jupiter & Moon'], constrainingMechanisms: ['Saturn 3rd aspect introduces deliberate pacing'] },
          { houseNumber: 10, lord: 'Mercury', bhavabalaTotalVirupas: 518, classification: 'karma_kendra_pillar', dependabilityCeiling: 'usable', supportingMechanisms: ['33 SAV Bindus', 'Shared Lagnesh lordship'], constrainingMechanisms: ['Ketu occupation fosters non-traditional path'] },
        ],
        kendraTrikonaInterconnections: {
          sharedHouseGovernance: [
            { planet: 'Mercury', houses: [1, 10] },
          ],
          exchanges: [],
          aspectRelationships: [
            'Jupiter in H1 aspects H5 (Trikona) and H9 (Trikona) simultaneously',
            'Venus (9th lord) and Saturn (5th lord) connect H11 and H5 via mutual 7th Drishti',
          ],
        },
        networkProfileSummary: {
          independentlySupportedStructures: ['house:1', 'house:5', 'house:9', 'house:10'],
          constrainedPathways: ['house:4'],
        },
      },
      trikonaNetwork: {
        trikonaHouses: [
          { houseNumber: 1, lord: 'Mercury', bhavabalaTotalVirupas: 492, classification: 'kendra_trikona_anchor', dependabilityCeiling: 'usable', supportingMechanisms: ['Benefic Lagna occupancy'], constrainingMechanisms: [] },
          { houseNumber: 5, lord: 'Saturn', bhavabalaTotalVirupas: 544, classification: 'trikona_pillar', dependabilityCeiling: 'usable', supportingMechanisms: ['Saturn Swakshetra in Capricorn', '34 SAV Bindus', 'Jupiter 5th Drishti'], constrainingMechanisms: ['Retrograde deliberate cadence'] },
          { houseNumber: 9, lord: 'Venus', bhavabalaTotalVirupas: 470, classification: 'trikona_pillar', dependabilityCeiling: 'usable', supportingMechanisms: ['Jupiter 9th Drishti', '9th Lord Venus in H11 Gains'], constrainingMechanisms: ['Mars occupation sharpens conviction'] },
        ],
      },
      referenceFrameworks: {
        crossReferenceReinforcements: [
          'Udaya Lagna (Virgo) and Chandra Lagna (Virgo) coincide exactly in Hasta Nakshatra, unifying bodily vessel and mental perspective.',
          'Saturn aspects both 11th from Lagna (Cancer) and 7th/11th from Chandra in the same axis.',
        ],
        crossReferenceContrasts: [
          'Surya Lagna (Cancer) highlights 11th-house Gains & Collective Alliances vs. Udaya/Chandra Virgo analytical orientation.',
        ],
        sharedMechanisms: [
          'Moon acts as both Chandra Lagna anchor and dispositor of Surya Lagna.',
        ],
      },
      moonReferenceFoundation: {
        moonSign: 'Virgo',
        moonSignLord: 'Mercury',
        supportingInfluences: ['Jupiter conjunction (Gajakesari)', 'Waxing Paksha strength'],
        constrainingInfluences: ['Sign lord Mercury placed in H12'],
      },
      sunReferenceFoundation: {
        sunSign: 'Cancer',
        sunSignLord: 'Moon',
        supportingInfluences: ['11th house Upachaya growth', 'Venus association'],
        constrainingInfluences: ['Saturn 7th opposition aspect', '27°54′ Ashlesha boundary watch'],
      },
      foundationalFingerprints: {
        activePropositionIds: ['coincident_udaya_chandra_lagna', 'kendra_benefic_fortification'],
        entries: [
          {
            classificationId: 'fp-asc-01',
            propositionId: 'coincident_udaya_chandra_lagna',
            title: 'Udaya–Chandra Lagna Coincidence',
            qualificationState: 'true',
            dependabilityCeiling: 'usable',
            propositionStatement: 'Ascendant and Moon both reside in Virgo (Hasta), aligning instinctual framing with structural direction.',
          },
          {
            classificationId: 'fp-asc-02',
            propositionId: 'kendra_benefic_fortification',
            title: 'Natural Benefics Fortify House 1',
            qualificationState: 'true',
            dependabilityCeiling: 'usable',
            propositionStatement: 'Moon and Digbala Jupiter occupy the 1st Kendra without direct Saturn or Mars occupancy.',
          },
        ],
      },
      activeFingerprintIds: ['coincident_udaya_chandra_lagna', 'kendra_benefic_fortification'],
      dependabilitySummary: { overallDependabilityCeiling: 'usable' },
    };
  } else if (sliceKey === 'yogas_doshas') {
    data = {
      canonicalCompositeYsi: null,
      canonicalCompositeDsi: null,
      compositeAuthorized: false,
      coverageSummary: { qualifiedYogasCount: 2, qualifiedDoshasCount: 2 },
      yogas: [
        {
          entityRef: 'config:gaja_kesari',
          configurationId: 'gaja_kesari',
          name: 'Gajakesari Yoga',
          category: 'chandra_and_wisdom_yoga',
          chartFrame: 'vedic_lahiri',
          qualificationState: 'qualified',
          strictViewQualificationState: 'qualified',
          purityClass: 'high_purity',
          conditionCoverageRatio: 0.92,
          dependabilityCeiling: 'usable',
          affectedByProvisionalEvidence: false,
          canonicalCompositeYsi: null,
          compositeAuthorized: false,
          participants: [
            { subject: 'Moon', role: 'lunar_anchor', dignityOrPlacementNote: 'Virgo H1 · Hasta P3' },
            { subject: 'Jupiter', role: 'kendra_guru', dignityOrPlacementNote: 'Virgo H1 · Digbala · D9 Exalted' },
          ],
          vector: [
            { dimensionId: 'YS-D01', measurementState: 'measured', scalarValue: 0.88, trustCeiling: 'usable' },
            { dimensionId: 'YS-D02', measurementState: 'measured', scalarValue: 0.84, trustCeiling: 'usable' },
            { dimensionId: 'YS-D03', measurementState: 'measured', scalarValue: 0.81, trustCeiling: 'usable' },
            { dimensionId: 'YS-D04', measurementState: 'measured', scalarValue: 0.89, trustCeiling: 'usable' },
            { dimensionId: 'YS-D05', measurementState: 'measured', scalarValue: 0.86, trustCeiling: 'usable' },
            { dimensionId: 'YS-D06', measurementState: 'measured', scalarValue: 0.79, trustCeiling: 'usable' },
            { dimensionId: 'YS-D07', measurementState: 'measured', scalarValue: 0.82, trustCeiling: 'usable' },
          ],
          structuralSignificance: 'Moon–Jupiter union in Lagna Kendra builds steady judgment, advisory credibility, and ethical clarity.',
          reinforcementSummary: 'Jupiter achieves Exaltation in D9 Cancer and full Digbala in House 1.',
          residualSummary: 'D1 Virgo enemy dignity tempers ease into analytical rigor rather than effortless expansion.',
        },
        {
          entityRef: 'config:budha_aditya',
          configurationId: 'budha_aditya',
          name: 'Budhaditya & Dhana Bridge',
          category: 'intellectual_and_dhana_yoga',
          chartFrame: 'vedic_lahiri',
          qualificationState: 'not_qualified',
          strictViewQualificationState: 'not_qualified',
          purityClass: 'excluded_across_sign_cusp',
          conditionCoverageRatio: 0.5,
          dependabilityCeiling: 'usable',
          affectedByProvisionalEvidence: false,
          canonicalCompositeYsi: null,
          compositeAuthorized: false,
          participants: [
            { subject: 'Mercury', role: 'lagnesh_tenth_lord', dignityOrPlacementNote: 'Leo H12 (KP H11)' },
            { subject: 'Sun', role: 'twelfth_lord_in_h11', dignityOrPlacementNote: 'Cancer H11 · 14.2° separation (cross-sign)' },
          ],
          vector: [
            { dimensionId: 'YS-D01', measurementState: 'measured', scalarValue: 0.74, trustCeiling: 'usable' },
            { dimensionId: 'YS-D02', measurementState: 'measured', scalarValue: 0.77, trustCeiling: 'usable' },
            { dimensionId: 'YS-D03', measurementState: 'measured', scalarValue: 0.71, trustCeiling: 'usable' },
            { dimensionId: 'YS-D04', measurementState: 'measured', scalarValue: 0.76, trustCeiling: 'usable' },
            { dimensionId: 'YS-D05', measurementState: 'measured', scalarValue: 0.73, trustCeiling: 'usable' },
            { dimensionId: 'YS-D06', measurementState: 'measured', scalarValue: 0.68, trustCeiling: 'usable' },
            { dimensionId: 'YS-D07', measurementState: 'measured', scalarValue: 0.72, trustCeiling: 'usable' },
          ],
          structuralSignificance: 'Separated across the Cancer–Leo sign cusp (14.2°); excluded from classical D1 Budhaditya qualification while Sun–Mercury dispositor link persists.',
          reinforcementSummary: 'Mercury remains uncombust and passes 1.06× BPHS Shadbala minimum.',
          residualSummary: 'Separated across H11/H12 sign boundary in D1; unified in H11 under KP Placidus.',
        },
        {
          entityRef: 'config:parashari_trikona_dharma',
          configurationId: 'parashari_trikona_dharma',
          name: 'Trikona–Kendra Drishti Sambandha',
          category: 'raja_and_dharma_yoga',
          chartFrame: 'vedic_lahiri',
          qualificationState: 'qualified',
          strictViewQualificationState: 'qualified',
          purityClass: 'aspectual_connection',
          conditionCoverageRatio: 0.85,
          dependabilityCeiling: 'usable',
          affectedByProvisionalEvidence: false,
          canonicalCompositeYsi: null,
          compositeAuthorized: false,
          participants: [
            { subject: 'Jupiter', role: 'kendra_lord_in_h1', dignityOrPlacementNote: '5th & 9th Drishti onto H5/H9' },
            { subject: 'Saturn', role: 'fifth_lord_swakshetra', dignityOrPlacementNote: 'Capricorn H5 · 1.73× BPHS' },
          ],
          vector: [
            { dimensionId: 'YS-D01', measurementState: 'measured', scalarValue: 0.85, trustCeiling: 'usable' },
            { dimensionId: 'YS-D02', measurementState: 'measured', scalarValue: 0.87, trustCeiling: 'usable' },
            { dimensionId: 'YS-D03', measurementState: 'measured', scalarValue: 0.82, trustCeiling: 'usable' },
            { dimensionId: 'YS-D04', measurementState: 'measured', scalarValue: 0.84, trustCeiling: 'usable' },
            { dimensionId: 'YS-D05', measurementState: 'measured', scalarValue: 0.81, trustCeiling: 'usable' },
            { dimensionId: 'YS-D06', measurementState: 'measured', scalarValue: 0.78, trustCeiling: 'usable' },
            { dimensionId: 'YS-D07', measurementState: 'measured', scalarValue: 0.83, trustCeiling: 'usable' },
          ],
          structuralSignificance: 'Swakshetra 5th lord Saturn receives Jupiter 5th aspect, stabilizing long-term craft and governance.',
          reinforcementSummary: 'Saturn is self-disposited in Capricorn and strong in D9 Taurus.',
          residualSummary: 'Saturn cadence favors compounding multi-year execution over quick leaps.',
        },
        {
          entityRef: 'config:hamsa_mahapurusha_d1',
          configurationId: 'hamsa_mahapurusha_d1',
          name: 'Hamsa Mahapurusha Yoga (D1 Negated)',
          category: 'pancha_mahapurusha_yoga',
          chartFrame: 'vedic_lahiri',
          qualificationState: 'not_qualified',
          strictViewQualificationState: 'not_qualified',
          purityClass: 'excluded_by_sign_dignity',
          conditionCoverageRatio: 0.5,
          dependabilityCeiling: 'usable',
          affectedByProvisionalEvidence: false,
          canonicalCompositeYsi: null,
          compositeAuthorized: false,
          participants: [
            { subject: 'Jupiter', role: 'defining', dignityOrPlacementNote: 'Virgo H1 (Kendra met, Own/Exalted sign not met in D1)' },
          ],
          vector: [
            { dimensionId: 'YS-D01', measurementState: 'measured', scalarValue: 0.25, trustCeiling: 'usable' },
            { dimensionId: 'YS-D02', measurementState: 'measured', scalarValue: 0.72, trustCeiling: 'usable' },
            { dimensionId: 'YS-D03', measurementState: 'measured', scalarValue: 0.3, trustCeiling: 'usable' },
            { dimensionId: 'YS-D04', measurementState: 'measured', scalarValue: 0.85, trustCeiling: 'usable' },
            { dimensionId: 'YS-D05', measurementState: 'measured', scalarValue: 0.35, trustCeiling: 'usable' },
            { dimensionId: 'YS-D06', measurementState: 'measured', scalarValue: 0.6, trustCeiling: 'usable' },
            { dimensionId: 'YS-D07', measurementState: 'measured', scalarValue: 0.28, trustCeiling: 'usable' },
          ],
          structuralSignificance: 'Jupiter occupies Kendra H1 in D1 Virgo (Enemy sign), failing the Mahapurusha own/exalted sign condition despite D9 Cancer exaltation.',
          reinforcementSummary: 'D9 Cancer exaltation and H1 Digbala operate through Gajakesari rather than D1 Mahapurusha.',
          residualSummary: 'Excluded in D1 Rashi strict evaluation; preserved transparently to prevent false positive inflation.',
        },
      ],
      doshas: [
        {
          entityRef: 'config:shani_mangala_drishti',
          configurationId: 'shani_mangala_drishti',
          name: 'Saturn–Mars Aspect Tension (H5 ↔ H9)',
          category: 'structural_friction_dosha',
          chartFrame: 'vedic_lahiri',
          qualificationState: 'qualified',
          strictViewQualificationState: 'qualified',
          purityClass: 'kendra_trikona_tension',
          dependabilityCeiling: 'usable',
          canonicalCompositeDsi: null,
          compositeAuthorized: false,
          participants: [
            { subject: 'Saturn', role: 'swakshetra_observer', dignityOrPlacementNote: 'Capricorn H5' },
            { subject: 'Mars', role: 'trikona_occupant', dignityOrPlacementNote: 'Taurus H9' },
          ],
          originalConditionSummary: 'Natural malefic friction across 5th–9th trinal axis demands disciplined pacing.',
          residualStatus: 'partially_compensated_preserved',
          qualifiedCancellationApplied: false,
          hasIndependentCompensation: true,
          vector: [
            { dimensionId: 'DS-D01', measurementState: 'measured', scalarValue: 0.56, trustCeiling: 'usable' },
            { dimensionId: 'DS-D02', measurementState: 'measured', scalarValue: 0.62, trustCeiling: 'usable' },
            { dimensionId: 'DS-D03', measurementState: 'measured', scalarValue: 0.52, trustCeiling: 'usable' },
            { dimensionId: 'DS-D04', measurementState: 'measured', scalarValue: 0.44, trustCeiling: 'usable' },
            { dimensionId: 'DS-D05', measurementState: 'measured', scalarValue: 0.39, trustCeiling: 'usable' },
            { dimensionId: 'DS-D06', measurementState: 'measured', scalarValue: 0.68, trustCeiling: 'usable' },
            { dimensionId: 'DS-D07', measurementState: 'measured', scalarValue: 0.37, trustCeiling: 'usable' },
          ],
          originalCondition: {
            originalAfflictionPotencyRatio: 0.62,
          },
          residualCondition: {
            residualAfflictionScalar: 0.37,
            residualSummary: 'Jupiter aspects both H5 and H9 (independent compensation), softening friction without erasing disciplined effort.',
          },
          limitations: ['Preserved independently from Yogas without cancelling either signal.', 'Pacing friction peaks during Mars–Saturn sub-periods.'],
        },
        {
          entityRef: 'config:shani_surya_pratidrishti',
          configurationId: 'shani_surya_pratidrishti',
          name: 'Saturn–Sun Opposition Axis (H5 ↔ H11)',
          category: 'authority_polarity_dosha',
          chartFrame: 'vedic_lahiri',
          qualificationState: 'conditional',
          strictViewQualificationState: 'conditional',
          purityClass: 'seven_aspect_axis',
          dependabilityCeiling: 'usable',
          canonicalCompositeDsi: null,
          compositeAuthorized: false,
          participants: [
            { subject: 'Saturn', role: 'seventh_aspect_source', dignityOrPlacementNote: 'Capricorn H5 · 1.73× BPHS' },
            { subject: 'Sun', role: 'twelfth_lord_in_h11', dignityOrPlacementNote: 'Cancer H11 · 27°54′' },
          ],
          originalConditionSummary: 'Direct 180° axis between Swakshetra Saturn and Sun in Cancer creates duty-vs-autonomy tension.',
          residualStatus: 'moderated_by_venus_association',
          qualifiedCancellationApplied: true,
          hasIndependentCompensation: true,
          vector: [
            { dimensionId: 'DS-D01', measurementState: 'measured', scalarValue: 0.49, trustCeiling: 'usable' },
            { dimensionId: 'DS-D02', measurementState: 'measured', scalarValue: 0.54, trustCeiling: 'usable' },
            { dimensionId: 'DS-D03', measurementState: 'measured', scalarValue: 0.46, trustCeiling: 'usable' },
            { dimensionId: 'DS-D04', measurementState: 'measured', scalarValue: 0.41, trustCeiling: 'usable' },
            { dimensionId: 'DS-D05', measurementState: 'measured', scalarValue: 0.35, trustCeiling: 'usable' },
            { dimensionId: 'DS-D06', measurementState: 'measured', scalarValue: 0.64, trustCeiling: 'usable' },
            { dimensionId: 'DS-D07', measurementState: 'measured', scalarValue: 0.31, trustCeiling: 'usable' },
          ],
          originalCondition: {
            originalAfflictionPotencyRatio: 0.54,
          },
          residualCondition: {
            residualAfflictionScalar: 0.31,
            residualSummary: 'Venus co-occupancy in H11 and Jupiter 5th Drishti on H5 cushion harshness while preserving the underlying theme.',
          },
          limitations: ['Sun Ashlesha boundary (27°54′) keeps sensitivity under minor birth-time shifts.'],
        },
      ],
      clusters: [
        {
          clusterId: 'cluster-lagna-kendra',
          polarClass: 'yoga',
          sharedMechanismId: 'H1_VIRGO_GAJAKESARI',
          memberNames: ['Gajakesari Yoga', 'Trikona–Kendra Drishti Sambandha'],
          memberConfigurationIds: ['gaja_kesari', 'parashari_trikona_dharma'],
          sharedCoreEntities: ['planet:Jupiter', 'house:1'],
          primaryRepresentativeId: 'gaja_kesari',
        },
      ],
      coexistenceInteractions: [
        {
          interactionId: 'coex-h5-jup-sat',
          yogaName: 'Trikona–Kendra Drishti Sambandha',
          doshaName: 'Saturn–Mars Aspect Tension (H5 ↔ H9)',
          mechanisms: ['independent_coexistence', 'i06_benefic_buffer'],
          channelBalanceStatus: 'both_channels_active',
          summary: 'Jupiter 5th/9th aspect supports dharma clarity while Saturn–Mars friction enforces patient discipline.',
        },
      ],
      overlapExplorer: {
        clusters: [
          {
            clusterId: 'cluster-lagna-kendra',
            polarClass: 'yoga',
            sharedMechanismId: 'H1_VIRGO_GAJAKESARI',
            memberNames: ['Gajakesari Yoga', 'Trikona–Kendra Drishti Sambandha'],
            memberConfigurationIds: ['gaja_kesari', 'parashari_trikona_dharma'],
            sharedCoreEntities: ['planet:Jupiter', 'house:1'],
            primaryRepresentativeId: 'gaja_kesari',
          },
        ],
        rejectedComparisons: [
          {
            rejectionId: 'rej-i01-01',
            reasonCode: 'i01_non_subtraction_enforced',
            message: 'Gajakesari Yoga and the Saturn–Sun opposition axis are kept distinct rather than cancelling each other out.',
          },
        ],
      },
    };
  } else if (sliceKey === 'conflicts') {
    data = {
      conflictFamiliesCatalog: {
        CF01: { familyId: 'CF01', name: 'Dimensional', specSection: '§4', principle: 'Different dimensions of the same entity may point in different directions simultaneously and remain unmerged.' },
        CF02: { familyId: 'CF02', name: 'Positional–Quantitative', specSection: '§5', principle: 'Sign dignity and quantitative Shadbala strength measure distinct axes and are never averaged together.' },
        CF03: { familyId: 'CF03', name: 'Intrinsic–Relational', specSection: '§6', principle: 'A planet’s intrinsic state and its aspectual or relational environment remain distinct.' },
        CF04: { familyId: 'CF04', name: 'Authority–Condition', specSection: '§7', principle: 'High functional authority (such as Lagnesh or Yogakaraka) and weak operating condition are tracked together without erasure.' },
        CF05: { familyId: 'CF05', name: 'Cross-Divisional', specSection: '§8', principle: 'D1 birth chart and divisional charts (D9, D10, etc.) can reinforce or diverge without automatic D9 cancellation.' },
        CF06: { familyId: 'CF06', name: 'Configuration–Participant', specSection: '§9', principle: 'A qualified Yoga or active Dosha can coexist with constrained participants.' },
        CF07: { familyId: 'CF07', name: 'Configuration–Configuration', specSection: '§10', principle: 'Benefic Yogas and challenging Doshas affecting the same entity never subtractively cancel each other.' },
        CF08: { familyId: 'CF08', name: 'Modification', specSection: '§11', principle: 'Cancellation or compensation records preserve both the baseline constraint and any residual state.' },
        CF09: { familyId: 'CF09', name: 'Dependency', specSection: '§12', principle: 'Sign dispositor, Nakshatra lord, and mutual cycle dependencies are traced alongside direct dignity.' },
        CF10: { familyId: 'CF10', name: 'Functional and Domain', specSection: '§13', principle: 'Natural significations, house lordships, and individual life domains are preserved per domain.' },
        CF11: { familyId: 'CF11', name: 'Methodological', specSection: '§14', principle: 'Whole-Sign, Sripati, KP Placidus, and Shadbala threshold conventions remain cleanly separated.' },
        CF12: { familyId: 'CF12', name: 'Natal–Temporal', specSection: '§15', principle: 'Permanent natal architecture is evaluated separately from active Dasha and Gochar timing shifts.' },
        CF13: { familyId: 'CF13', name: 'Computational and Input', specSection: '§16', principle: 'Mean vs. True node, birth-time proximity, and Sandhi/Gandanta edge sensitivity remain explicitly flagged.' },
        CF14: { familyId: 'CF14', name: 'Historical and Contextual', specSection: '§17', principle: 'Natal chart signatures are separated from external historical and life-context factors.' },
      },
      totalCirs: 5,
      cirRecords: [
        {
          cirId: 'CIR-01',
          familyId: 'CF05',
          relationshipClass: 'cross_varga_contrast',
          proposition: 'Jupiter D1 Enemy Sign vs. D9 Navamsa Exaltation',
          entitiesInvolved: ['planet:Jupiter', 'house:1'],
          poleA: 'D1 Virgo placement carries Enemy sign dignity requiring careful discrimination.',
          poleB: 'D9 Cancer Exaltation + H1 Digbala deliver strong underlying ethical backing.',
          materialSignificance: 'High · Inner resilience expands over time despite initial analytical friction',
          unresolved: false,
          reconciliationRefs: ['RER-01'],
        },
        {
          cirId: 'CIR-02',
          familyId: 'CF11',
          relationshipClass: 'frame_isolation',
          proposition: 'Lagnesh Mercury in D1 H12 vs. KP Placidus H11',
          entitiesInvolved: ['planet:Mercury', 'house:12', 'house:11'],
          poleA: 'Whole-Sign places Lagnesh & 10th lord in 12th house (contemplative, behind-the-scenes work).',
          poleB: 'KP Placidus shifts Mercury to 11th house (network gains and collaborative reach).',
          materialSignificance: 'Moderate · Preserved separately across Whole-Sign and KP frames',
          unresolved: true,
          reconciliationRefs: [],
        },
        {
          cirId: 'CIR-03',
          familyId: 'CF01',
          relationshipClass: 'opposition_tension',
          proposition: 'Saturn H5 Swakshetra vs. Sun–Venus H11 Association',
          entitiesInvolved: ['planet:Saturn', 'planet:Sun', 'planet:Venus'],
          poleA: 'Saturn 1.73× BPHS Swakshetra anchors structured 5th-house mastery.',
          poleB: '7th Drishti onto Sun & Venus creates cautious pacing around collective leadership.',
          materialSignificance: 'Moderate · Balanced via Venus H11 benefic buffer',
          unresolved: false,
          reconciliationRefs: ['RER-02'],
        },
        {
          cirId: 'CIR-04',
          familyId: 'CF04',
          relationshipClass: 'authority_vs_condition',
          proposition: 'Lagnesh Mercury Authority vs. 12th-House Operating Position',
          entitiesInvolved: ['planet:Mercury', 'house:1', 'house:12'],
          poleA: 'Primary chart ruler (1st & 10th lord) carrying central identity and career responsibility.',
          poleB: 'D1 H12 placement requires deliberate focus and quiet preparation before outward visibility.',
          materialSignificance: 'Moderate · High responsibility channeled through reflective preparation',
          unresolved: false,
          reconciliationRefs: ['RER-02'],
        },
        {
          cirId: 'CIR-05',
          familyId: 'CF13',
          relationshipClass: 'boundary_proximity',
          proposition: 'Sun 27°54′ Cancer Proximity to Ashlesha–Magha Gandanta Edge',
          entitiesInvolved: ['planet:Sun', 'house:11'],
          poleA: 'Sun remains within Cancer (2.10° before Leo cusp) in Whole-Sign & KP.',
          poleB: 'Lies within 3.33° water–fire Gandanta transition zone; birth-minute accuracy remains relevant.',
          materialSignificance: 'Low · Sign boundary holds across ±15m, flagged for precision clarity',
          unresolved: true,
          reconciliationRefs: [],
        },
      ],
      reconciliationRecords: [
        {
          conflictRef: 'CIR-01',
          mechanismId: 'RM-04',
          mechanismName: 'Cross-Divisional Temporal Maturation',
          rationale: 'D1 friction governs early tactical framing while D9 exaltation sustains long-term conviction.',
        },
        {
          conflictRef: 'CIR-03',
          mechanismId: 'RM-02',
          mechanismName: 'Dual-Channel Coexistence Preserved',
          rationale: 'Both structured restraint and collective ambition remain active without cancelling.',
        },
      ],
      conflictClusters: [
        {
          clusterId: 'CC-01',
          origin: 'frame_and_varga',
          rootConflictId: 'CIR-01',
          dependentConflictIds: ['CIR-02'],
          deduplicatedEvidenceCount: 4,
        },
      ],
      conflictResolutionMatrix: [
        {
          conflictId: 'CIR-01',
          recommendedMechanismId: 'RM-04',
          matrixCell: 'd1_constraint_d9_elevation',
          structuralProminence: 'high',
          rationale: 'D9 Exaltation compensates inner foundation without overwriting D1 analytical posture.',
        },
      ],
      fourAxisStatusDistribution: {
        resolved_by_context: 2,
        preserved_unresolved: 1,
      },
      activeNcsFingerprints: [
        { fingerprintId: 'NCS-D9-CONTRAST', label: 'D1–D9 Divergence Preserved' },
        { fingerprintId: 'NCS-FRAME-SHIFT', label: 'Whole-Sign / KP Cusp Shift' },
      ],
    };
  } else if (sliceKey === 'deliverability') {
    epistemic = makeEpistemic({
      epistemicCategory: 'a08_multidimensional_vector',
      epistemicLabel: 'Natal Deliverability · Sample Chart',
    });
    data = {
      canonicalUniversalDeliverabilityScore: null,
      compositeAuthorized: false,
      independentFromTemporalDasha: true,
      fingerprints: [
        { fingerprintId: 'NDS-01', active: true, evidenceRefs: ['planet:Saturn', 'house:5'], summary: 'Swakshetra H5 Saturn anchors durable mastery & disciplined long-horizon execution.' },
        { fingerprintId: 'NDS-02', active: true, evidenceRefs: ['planet:Jupiter', 'house:1', 'house:10'], summary: 'Strong 10th & 11th house advisory pathway readiness supported by Gajakesari Kendra union.' },
        { fingerprintId: 'NDS-04', active: true, evidenceRefs: ['planet:Mercury', 'house:12', 'house:11'], summary: 'Lagnesh frame split (D1 H12 vs KP H11) channels leadership through research & indirect networks.' },
      ],
      prerequisiteLedger: {
        ledgerId: 'k08-prereq-preview',
        countsByRole: { primary_carrier: 9, dispositor: 5, karaka: 7, divisional_anchor: 4 },
        countsByStatus: { met: 17, conditionally_met: 5, blocked: 0, unresolved: 1 },
        hardBlockedTargetRefs: [],
        conditionalUnlockableTargetRefs: ['house:4', 'house:12'],
        unresolvedTargetRefs: ['planet:Sun'],
        records: [
          { id: 'PR-01', pathwayRef: 'pw-career-10', targetRef: 'domain:career', label: '10th Lord Mercury Uncombust + >1.0× Shadbala', componentRole: 'primary_carrier', qualificationStatus: 'met', limitationType: 'none', rationale: 'Mercury reaches 1.06× BPHS minimum with Digbala/KP H11 convergence.' },
          { id: 'PR-02', pathwayRef: 'pw-wealth-02', targetRef: 'domain:wealth', label: '2nd Lord Venus in 11th Gains House', componentRole: 'primary_carrier', qualificationStatus: 'met', limitationType: 'none', rationale: 'Dhana–Labha link supports compounding returns despite Saturn 10th pacing.' },
          { id: 'PR-03', pathwayRef: 'pw-res-04', targetRef: 'domain:residence', label: 'H4 Rahu Unconventional Base vs 4th Lord Digbala', componentRole: 'dispositor', qualificationStatus: 'conditionally_met', limitationType: 'soft_constraint', rationale: '4th Lord Jupiter in Lagna protects stability though Rahu introduces relocation shifts.' },
          { id: 'PR-04', pathwayRef: 'pw-rel-07', targetRef: 'domain:relationships', label: '7th Lord Jupiter D9 Exaltation + Saturn 3rd Aspect', componentRole: 'divisional_anchor', qualificationStatus: 'conditionally_met', limitationType: 'soft_constraint', rationale: 'Strong inner D9 commitment paired with deliberate pacing and high standards.' },
          { id: 'PR-05', pathwayRef: 'pw-sun-11', targetRef: 'planet:Sun', label: 'Sun 27°54′ Ashlesha Boundary Margin', componentRole: 'karaka', qualificationStatus: 'unresolved', limitationType: 'unresolved', rationale: 'Within 2.1° of Cancer–Leo junction; verify birth-minute sensitivity.' },
        ],
      },
      bottlenecks: [
        {
          bottleneckId: 'BN-01',
          targetFunctionRef: 'domain:relationships',
          limitingComponentRef: 'planet:Jupiter',
          limitingRole: 'house_lord',
          mathMechanism: 'DM03',
          qualificationBasis: 'D1 Virgo enemy sign dignity + Saturn 3rd aspect onto H7',
          upstreamStrengthsPreserved: ['D9 Cancer Exaltation', 'H1 Digbala'],
          residualConstraintNote: 'Partnership requires explicit boundary clarity and unhurried alignment.',
          alternativePathwayRefs: ['pw-rel-d9-venus'],
        },
        {
          bottleneckId: 'BN-02',
          targetFunctionRef: 'domain:residence',
          limitingComponentRef: 'planet:Rahu',
          limitingRole: 'occupant',
          mathMechanism: 'DM04',
          qualificationBasis: 'Rahu occupancy in Sagittarius H4 alongside Mars 8th aspect',
          upstreamStrengthsPreserved: ['4th Lord Jupiter in Lagna'],
          residualConstraintNote: 'Home environment favors modular/international flexibility over static roots.',
          alternativePathwayRefs: ['pw-res-jupiter'],
        },
      ],
      potentialDeliverabilityMatrix: [
        { entryId: 'pdm-sat', targetRef: 'planet:Saturn', label: 'Saturn · H5 Mastery & Craft', orientation: 'supportive', potentialTier: 'high', deliverabilityStatus: 'deliverable_with_support', quadrant: 'High Potential · Ready Delivery', categoricalGapNote: 'Swakshetra H5 aligns capacity directly with structural delivery.', prerequisiteBlockers: [], competingAxesPreserved: { supportingPathwaysCount: 5, constrainingPathwaysCount: 1, simultaneousCompetingForces: false } },
        { entryId: 'pdm-jup', targetRef: 'planet:Jupiter', label: 'Jupiter · Wisdom & Advisory', orientation: 'supportive', potentialTier: 'high', deliverabilityStatus: 'deliverable_with_support', quadrant: 'High Potential · Ready Delivery', categoricalGapNote: 'Digbala & D9 Exaltation carry strong promise; D1 Virgo refines execution.', prerequisiteBlockers: [], competingAxesPreserved: { supportingPathwaysCount: 4, constrainingPathwaysCount: 2, simultaneousCompetingForces: true } },
        { entryId: 'pdm-ven', targetRef: 'planet:Venus', label: 'Venus · Gains & Harmony', orientation: 'supportive', potentialTier: 'high', deliverabilityStatus: 'deliverable_with_effort', quadrant: 'High Potential · Deliberate Effort', categoricalGapNote: 'D9 Swakshetra anchors high promise; Saturn opposition sets steady pacing.', prerequisiteBlockers: ['Saturn H5 7th Drishti'], competingAxesPreserved: { supportingPathwaysCount: 3, constrainingPathwaysCount: 2, simultaneousCompetingForces: true } },
        { entryId: 'pdm-mer', targetRef: 'planet:Mercury', label: 'Mercury · Lagnesh & Vocation', orientation: 'mixed', potentialTier: 'moderate', deliverabilityStatus: 'deliverable_with_effort', quadrant: 'Moderate Potential · Frame-Split', categoricalGapNote: 'D1 H12 vs KP H11 shifts outer visibility into strategic advisory.', prerequisiteBlockers: ['D1 H12 Placement'], competingAxesPreserved: { supportingPathwaysCount: 3, constrainingPathwaysCount: 2, simultaneousCompetingForces: true } },
        { entryId: 'pdm-mar', targetRef: 'planet:Mars', label: 'Mars · 9th Dharma Drive', orientation: 'mixed', potentialTier: 'moderate', deliverabilityStatus: 'mixed_dual_channels', quadrant: 'Moderate Potential · Dual Channels', categoricalGapNote: 'D1 Neutral + 8th-lord friction requires channelled focus.', prerequisiteBlockers: ['8th Lord Transition Axis'], competingAxesPreserved: { supportingPathwaysCount: 2, constrainingPathwaysCount: 2, simultaneousCompetingForces: true } },
      ],
      pathwayOverlaps: [
        { pathwayAId: 'pw-career-10', pathwayBId: 'pw-wealth-11', jaccardEvidenceOverlap: 0.42, sharedEvidenceIds: ['Mercury:H11/H12', 'Venus:H11'], sharedMandatoryDependencies: ['planet:Mercury'], alternativeKind: 'complementary', independentRedundancyContributed: true },
        { pathwayAId: 'pw-edu-05', pathwayBId: 'pw-creativity-05', jaccardEvidenceOverlap: 0.58, sharedEvidenceIds: ['Saturn:H5', 'Jupiter:Drishti'], sharedMandatoryDependencies: ['planet:Saturn'], alternativeKind: 'equivalent', independentRedundancyContributed: false },
      ],
      dependencyConcentrations: [
        { sharedDependencyRef: 'planet:Saturn', dependentPathwayIds: ['pw-edu-05', 'pw-career-10', 'pw-wealth-02'], dependentDomains: ['education', 'career', 'wealth'], concentrationShare: 0.34, conditionStatus: 'deliverable_with_support', replaceableByAlternative: false },
        { sharedDependencyRef: 'planet:Jupiter', dependentPathwayIds: ['pw-lagna-01', 'pw-rel-07', 'pw-res-04'], dependentDomains: ['relationships', 'residence', 'spirituality'], concentrationShare: 0.29, conditionStatus: 'deliverable_with_effort', replaceableByAlternative: true },
      ],
      competingAxesPreserved: [
        { entityId: 'domain:career', supportingPathways: ['Lagnesh + 10L Mercury uncombust', '518v H10 Bhavabala'], constrainingPathways: ['D1 H12 contemplative placement'], simultaneousCompetingForces: true },
        { entityId: 'domain:relationships', supportingPathways: ['D9 Venus Swakshetra & Jupiter Exaltation'], constrainingPathways: ['Saturn 3rd Drishti onto H7'], simultaneousCompetingForces: true },
      ],
      residualLimitations: [
        'Canonical universal deliverability scalar remains null; readiness is evaluated per pathway.',
        'Sun Ashlesha (27°54′) boundary tolerance preserved as unresolved sensitivity watchpoint.',
      ],
      stressTestScenarios: [
        { scenarioId: 'STS-01', label: 'Strict Birth-Time Boundary (±5m)', assumptionKind: 'frame_margin', affectedDomainStatuses: { career: 'invariant', wealth: 'invariant', relationships: 'invariant' }, affectedSubfunctionCount: 1, note: 'KP H11 Mercury sub-lord remains invariant; Sun Nakshatra pada verified stable.' },
        { scenarioId: 'STS-02', label: 'Threshold Strictness (BPHS 1.05×)', assumptionKind: 'strength_floor', affectedDomainStatuses: { creativity: 'invariant', social_influence: 'deliverable_with_effort' }, affectedSubfunctionCount: 2, note: 'Saturn 1.73× and Mars 1.12× hold well above 1.05×; Mercury 1.06× passes strict floor cleanly.' },
      ],
      planetaryResponsibilities: [
        { responsibilityId: 'pr-sat-h5', subject: 'Saturn', responsibilityKind: 'house_lord', targetFunctionRef: 'H5 · Intelligence & Speculation', governedHouseNumber: 5, methodology: 'vedic_parashari', orientation: 'supportive', deliverabilityStatus: 'deliverable_with_support', intrinsicCapacitySnapshot: { d1Sign: 'Capricorn', d1House: 5, d1DignityClass: 'Swakshetra', shadbalaBphsRatio: 1.73, trustCeiling: 'usable' }, authorityContextSnapshot: { functionalRole: 'neutral_or_mixed_trikona_upachaya', isYogakaraka: false, isConditionalMaraka: false, governedHouses: [5, 6] }, dependencyProfile: { d1SignDispositor: 'Saturn', inTarjanSccCycle: false } },
        { responsibilityId: 'pr-jup-h4-h7', subject: 'Jupiter', responsibilityKind: 'house_lord', targetFunctionRef: 'H4/H7 · Home & Partnership', governedHouseNumber: 7, methodology: 'cross_tradition', orientation: 'mixed', deliverabilityStatus: 'deliverable_with_effort', intrinsicCapacitySnapshot: { d1Sign: 'Virgo', d1House: 1, d1DignityClass: 'Enemy', shadbalaBphsRatio: 1.2, trustCeiling: 'usable' }, authorityContextSnapshot: { functionalRole: 'kendradhipati_conditional_maraka', isYogakaraka: false, isConditionalMaraka: true, governedHouses: [4, 7] }, dependencyProfile: { d1SignDispositor: 'Mercury', inTarjanSccCycle: false } },
        { responsibilityId: 'pr-mer-h1-h10', subject: 'Mercury', responsibilityKind: 'house_lord', targetFunctionRef: 'H1/H10 · Lagna & Vocation', governedHouseNumber: 10, methodology: 'cross_tradition', orientation: 'supportive', deliverabilityStatus: 'deliverable_with_effort', intrinsicCapacitySnapshot: { d1Sign: 'Leo', d1House: 12, d1DignityClass: 'Friendly', shadbalaBphsRatio: 1.06, trustCeiling: 'usable' }, authorityContextSnapshot: { functionalRole: 'functional_benefic', isYogakaraka: false, isConditionalMaraka: false, governedHouses: [1, 10] }, dependencyProfile: { d1SignDispositor: 'Sun', inTarjanSccCycle: true } },
        { responsibilityId: 'pr-ven-h2-h9', subject: 'Venus', responsibilityKind: 'house_lord', targetFunctionRef: 'H2/H9 · Wealth & Dharma', governedHouseNumber: 2, methodology: 'vedic_parashari', orientation: 'supportive', deliverabilityStatus: 'deliverable_with_support', intrinsicCapacitySnapshot: { d1Sign: 'Cancer', d1House: 11, d1DignityClass: 'Enemy', shadbalaBphsRatio: 1.26, trustCeiling: 'usable' }, authorityContextSnapshot: { functionalRole: 'functional_benefic_conditional_maraka', isYogakaraka: false, isConditionalMaraka: true, governedHouses: [2, 9] }, dependencyProfile: { d1SignDispositor: 'Moon', inTarjanSccCycle: false } },
        { responsibilityId: 'pr-moo-h11', subject: 'Moon', responsibilityKind: 'house_lord', targetFunctionRef: 'H11 · Gains & Mind', governedHouseNumber: 11, methodology: 'vedic_parashari', orientation: 'supportive', deliverabilityStatus: 'deliverable_with_support', intrinsicCapacitySnapshot: { d1Sign: 'Virgo', d1House: 1, d1DignityClass: 'Neutral', shadbalaBphsRatio: 1.19, trustCeiling: 'usable' }, authorityContextSnapshot: { functionalRole: 'functional_malefic_upachaya', isYogakaraka: false, isConditionalMaraka: false, governedHouses: [11] }, dependencyProfile: { d1SignDispositor: 'Mercury', inTarjanSccCycle: true } },
        { responsibilityId: 'pr-sun-h12', subject: 'Sun', responsibilityKind: 'house_lord', targetFunctionRef: 'H12 · Research & Autonomy', governedHouseNumber: 12, methodology: 'vedic_parashari', orientation: 'mixed', deliverabilityStatus: 'mixed_dual_channels', intrinsicCapacitySnapshot: { d1Sign: 'Cancer', d1House: 11, d1DignityClass: 'Friendly', shadbalaBphsRatio: 0.98, trustCeiling: 'provisional' }, authorityContextSnapshot: { functionalRole: 'neutral_12th_lord', isYogakaraka: false, isConditionalMaraka: false, governedHouses: [12] }, dependencyProfile: { d1SignDispositor: 'Moon', inTarjanSccCycle: true } },
        { responsibilityId: 'pr-mar-h3-h8', subject: 'Mars', responsibilityKind: 'house_lord', targetFunctionRef: 'H3/H8 · Initiative & Transitions', governedHouseNumber: 3, methodology: 'vedic_parashari', orientation: 'mixed', deliverabilityStatus: 'mixed_dual_channels', intrinsicCapacitySnapshot: { d1Sign: 'Taurus', d1House: 9, d1DignityClass: 'Neutral', shadbalaBphsRatio: 1.12, trustCeiling: 'usable' }, authorityContextSnapshot: { functionalRole: 'functional_malefic', isYogakaraka: false, isConditionalMaraka: false, governedHouses: [3, 8] }, dependencyProfile: { d1SignDispositor: 'Venus', inTarjanSccCycle: false } },
        { responsibilityId: 'pr-rah-h4', subject: 'Rahu', responsibilityKind: 'natural_karaka', targetFunctionRef: 'H4 · Unconventional Home & Expansion', governedHouseNumber: null, methodology: 'vedic_parashari', orientation: 'mixed', deliverabilityStatus: 'mixed_dual_channels', intrinsicCapacitySnapshot: { d1Sign: 'Sagittarius', d1House: 4, d1DignityClass: 'Nodal Axis', shadbalaBphsRatio: null, trustCeiling: 'provisional' }, authorityContextSnapshot: { functionalRole: 'neutral_nodal_amplifier', isYogakaraka: false, isConditionalMaraka: false, governedHouses: [] }, dependencyProfile: { d1SignDispositor: 'Jupiter', inTarjanSccCycle: false } },
        { responsibilityId: 'pr-ket-h10', subject: 'Ketu', responsibilityKind: 'natural_karaka', targetFunctionRef: 'H10 · Research & Detached Mastery', governedHouseNumber: null, methodology: 'vedic_parashari', orientation: 'mixed', deliverabilityStatus: 'mixed_dual_channels', intrinsicCapacitySnapshot: { d1Sign: 'Gemini', d1House: 10, d1DignityClass: 'Nodal Axis', shadbalaBphsRatio: null, trustCeiling: 'provisional' }, authorityContextSnapshot: { functionalRole: 'neutral_nodal_detachment', isYogakaraka: false, isConditionalMaraka: false, governedHouses: [] }, dependencyProfile: { d1SignDispositor: 'Mercury', inTarjanSccCycle: false } },
      ],
      expressionPathways: [
        { id: 'pw-career-10', targetFunctionRef: 'domain:career', propositionRef: '10th Lord Mercury via KP H11 & D10 Virgo', methodologyRef: 'Parashari + KP', architectureKind: 'hybrid', orientation: 'supportive', qualificationStatus: 'met', deliverabilityStatus: 'deliverable_with_support', participantRefs: ['planet:Mercury', 'house:10', 'house:11'], mandatoryComponentRefs: ['planet:Mercury'], optionalComponentRefs: ['planet:Jupiter'], alternativeComponentRefs: ['planet:Saturn'], sharedDependencyRefs: ['planet:Sun'] },
        { id: 'pw-wealth-02', targetFunctionRef: 'domain:wealth', propositionRef: '2nd/9th Lord Venus in H11 + Moon Lagna Exchange', methodologyRef: 'Parashari Dhana', architectureKind: 'parallel', orientation: 'supportive', qualificationStatus: 'met', deliverabilityStatus: 'deliverable_with_effort', participantRefs: ['planet:Venus', 'planet:Moon', 'house:2', 'house:11'], mandatoryComponentRefs: ['planet:Venus'], optionalComponentRefs: ['planet:Jupiter'], alternativeComponentRefs: ['planet:Moon'], sharedDependencyRefs: ['planet:Saturn'] },
        { id: 'pw-edu-05', targetFunctionRef: 'domain:education', propositionRef: 'Swakshetra H5 Saturn + Jupiter 5th Drishti', methodologyRef: 'Parashari Vidya', architectureKind: 'serial', orientation: 'supportive', qualificationStatus: 'met', deliverabilityStatus: 'deliverable_with_support', participantRefs: ['planet:Saturn', 'planet:Jupiter', 'house:5'], mandatoryComponentRefs: ['planet:Saturn'], optionalComponentRefs: ['planet:Mercury'], alternativeComponentRefs: [], sharedDependencyRefs: ['planet:Saturn'] },
        { id: 'pw-rel-07', targetFunctionRef: 'domain:relationships', propositionRef: '7th Lord Jupiter D9 Exalted + Venus H11 (D9 Own)', methodologyRef: 'D1 + D9 Synthesis', architectureKind: 'hybrid', orientation: 'mixed', qualificationStatus: 'conditionally_met', deliverabilityStatus: 'mixed_dual_channels', participantRefs: ['planet:Jupiter', 'planet:Venus', 'house:7'], mandatoryComponentRefs: ['planet:Jupiter', 'planet:Venus'], optionalComponentRefs: [], alternativeComponentRefs: ['planet:Moon'], sharedDependencyRefs: ['planet:Saturn'] },
      ],
    };
  } else if (sliceKey === 'vargas') {
    const pushkaraByPlanet: Record<
      string,
      {
        d1Sign: string;
        degreeInSign: number;
        d9Sign: string;
        navamshaPada: number;
        isPushkaraNavamsha: boolean;
        pushkaraPada: number | null;
      }
    > = {
      Saturn: { d1Sign: 'Capricorn', degreeInSign: 14.7, d9Sign: 'Taurus', navamshaPada: 5, isPushkaraNavamsha: true, pushkaraPada: 5 },
      Jupiter: { d1Sign: 'Virgo', degreeInSign: 21.6, d9Sign: 'Cancer', navamshaPada: 7, isPushkaraNavamsha: false, pushkaraPada: null },
      Venus: { d1Sign: 'Cancer', degreeInSign: 11.4, d9Sign: 'Libra', navamshaPada: 4, isPushkaraNavamsha: false, pushkaraPada: null },
      Mercury: { d1Sign: 'Leo', degreeInSign: 12.1, d9Sign: 'Cancer', navamshaPada: 4, isPushkaraNavamsha: false, pushkaraPada: null },
      Moon: { d1Sign: 'Virgo', degreeInSign: 18.4, d9Sign: 'Gemini', navamshaPada: 6, isPushkaraNavamsha: false, pushkaraPada: null },
      Sun: { d1Sign: 'Cancer', degreeInSign: 27.9, d9Sign: 'Pisces', navamshaPada: 9, isPushkaraNavamsha: false, pushkaraPada: null },
      Mars: { d1Sign: 'Taurus', degreeInSign: 9.25, d9Sign: 'Pisces', navamshaPada: 3, isPushkaraNavamsha: true, pushkaraPada: 3 },
      Rahu: { d1Sign: 'Sagittarius', degreeInSign: 4.3, d9Sign: 'Taurus', navamshaPada: 2, isPushkaraNavamsha: false, pushkaraPada: null },
      Ketu: { d1Sign: 'Gemini', degreeInSign: 4.3, d9Sign: 'Scorpio', navamshaPada: 2, isPushkaraNavamsha: false, pushkaraPada: null },
    };
    data = {
      supportedCount: 3,
      divisionsReturned: ['D1', 'D9', 'D10'],
      pushkaraByPlanet,
      d1VsD9Comparisons: [
        { entityRef: 'planet:Saturn', planet: 'Saturn', d1Sign: 'Capricorn', d1Dignity: 'Swakshetra', d9Sign: 'Taurus', d9Dignity: 'Friendly', isVargottama: false, navamshaPada: 5, isPushkaraNavamsha: true, pushkaraPada: 5, divisionalClassification: 'reinforced_stability', vimshopakaRatio: 0.78 },
        { entityRef: 'planet:Jupiter', planet: 'Jupiter', d1Sign: 'Virgo', d1Dignity: 'Enemy', d9Sign: 'Cancer', d9Dignity: 'Exalted', isVargottama: false, navamshaPada: 7, isPushkaraNavamsha: false, pushkaraPada: null, divisionalClassification: 'divisional_elevation', vimshopakaRatio: 0.83 },
        { entityRef: 'planet:Venus', planet: 'Venus', d1Sign: 'Cancer', d1Dignity: 'Enemy', d9Sign: 'Libra', d9Dignity: 'Swakshetra', isVargottama: false, navamshaPada: 4, isPushkaraNavamsha: false, pushkaraPada: null, divisionalClassification: 'divisional_elevation', vimshopakaRatio: 0.76 },
        { entityRef: 'planet:Mercury', planet: 'Mercury', d1Sign: 'Leo', d1Dignity: 'Friendly', d9Sign: 'Cancer', d9Dignity: 'Neutral', isVargottama: false, navamshaPada: 4, isPushkaraNavamsha: false, pushkaraPada: null, divisionalClassification: 'moderate_congruence', vimshopakaRatio: 0.69 },
        { entityRef: 'planet:Moon', planet: 'Moon', d1Sign: 'Virgo', d1Dignity: 'Neutral', d9Sign: 'Gemini', d9Dignity: 'Friendly', isVargottama: false, navamshaPada: 6, isPushkaraNavamsha: false, pushkaraPada: null, divisionalClassification: 'supportive_shift', vimshopakaRatio: 0.72 },
        { entityRef: 'planet:Sun', planet: 'Sun', d1Sign: 'Cancer', d1Dignity: 'Friendly', d9Sign: 'Pisces', d9Dignity: 'Friendly', isVargottama: false, navamshaPada: 9, isPushkaraNavamsha: false, pushkaraPada: null, divisionalClassification: 'congruent_friendly', vimshopakaRatio: 0.65 },
        { entityRef: 'planet:Mars', planet: 'Mars', d1Sign: 'Taurus', d1Dignity: 'Neutral', d9Sign: 'Pisces', d9Dignity: 'Friendly', isVargottama: false, navamshaPada: 3, isPushkaraNavamsha: true, pushkaraPada: 3, divisionalClassification: 'supportive_shift', vimshopakaRatio: 0.61 },
      ],
      divisions: [
        {
          division: 'D1',
          ascendantSign: 'Virgo',
          placements: [
            { name: 'Saturn', sign: 'Capricorn', navamshaPada: 5, isPushkaraNavamsha: true, pushkaraPada: 5 },
            { name: 'Jupiter', sign: 'Virgo', navamshaPada: 7, isPushkaraNavamsha: false, pushkaraPada: null },
            { name: 'Mercury', sign: 'Leo', navamshaPada: 4, isPushkaraNavamsha: false, pushkaraPada: null },
            { name: 'Moon', sign: 'Virgo', navamshaPada: 6, isPushkaraNavamsha: false, pushkaraPada: null },
            { name: 'Sun', sign: 'Cancer', navamshaPada: 9, isPushkaraNavamsha: false, pushkaraPada: null },
            { name: 'Venus', sign: 'Cancer', navamshaPada: 4, isPushkaraNavamsha: false, pushkaraPada: null },
            { name: 'Mars', sign: 'Taurus', navamshaPada: 3, isPushkaraNavamsha: true, pushkaraPada: 3 },
            { name: 'Rahu', sign: 'Sagittarius', navamshaPada: 2, isPushkaraNavamsha: false, pushkaraPada: null },
            { name: 'Ketu', sign: 'Gemini', navamshaPada: 2, isPushkaraNavamsha: false, pushkaraPada: null },
          ],
        },
        {
          division: 'D9',
          ascendantSign: 'Taurus',
          placements: [
            { name: 'Saturn', sign: 'Taurus', navamshaPada: 5, isPushkaraNavamsha: true, pushkaraPada: 5 },
            { name: 'Jupiter', sign: 'Cancer', navamshaPada: 7, isPushkaraNavamsha: false, pushkaraPada: null },
            { name: 'Mercury', sign: 'Cancer', navamshaPada: 4, isPushkaraNavamsha: false, pushkaraPada: null },
            { name: 'Venus', sign: 'Libra', navamshaPada: 4, isPushkaraNavamsha: false, pushkaraPada: null },
            { name: 'Moon', sign: 'Gemini', navamshaPada: 6, isPushkaraNavamsha: false, pushkaraPada: null },
            { name: 'Sun', sign: 'Pisces', navamshaPada: 9, isPushkaraNavamsha: false, pushkaraPada: null },
            { name: 'Mars', sign: 'Pisces', navamshaPada: 3, isPushkaraNavamsha: true, pushkaraPada: 3 },
            { name: 'Rahu', sign: 'Taurus', navamshaPada: 2, isPushkaraNavamsha: false, pushkaraPada: null },
            { name: 'Ketu', sign: 'Scorpio', navamshaPada: 2, isPushkaraNavamsha: false, pushkaraPada: null },
          ],
        },
        { division: 'D10', ascendantSign: 'Capricorn', placements: [{ name: 'Saturn', sign: 'Aquarius' }, { name: 'Mercury', sign: 'Virgo' }, { name: 'Jupiter', sign: 'Sagittarius' }, { name: 'Sun', sign: 'Scorpio' }, { name: 'Moon', sign: 'Capricorn' }, { name: 'Venus', sign: 'Pisces' }, { name: 'Mars', sign: 'Aries' }, { name: 'Rahu', sign: 'Aquarius' }, { name: 'Ketu', sign: 'Leo' }] },
      ],
      vimshopakaSummary: {
        schemes: {
          shadvarga: {
            complete: false,
            missingDivisions: ['D2', 'D3', 'D12', 'D30'],
            scoresByPlanet: {
              Jupiter: { totalPoints: 16.6, ratio: 0.83 },
              Saturn: { totalPoints: 15.6, ratio: 0.78 },
              Venus: { totalPoints: 15.2, ratio: 0.76 },
              Moon: { totalPoints: 14.4, ratio: 0.72 },
              Mercury: { totalPoints: 13.8, ratio: 0.69 },
              Sun: { totalPoints: 13.0, ratio: 0.65 },
              Mars: { totalPoints: 12.2, ratio: 0.61 },
            },
          },
          saptavargiya: {
            complete: false,
            missingDivisions: ['D2', 'D3', 'D7', 'D12', 'D30'],
            scoresByPlanet: {
              Jupiter: { totalPoints: 16.4, ratio: 0.82 },
              Saturn: { totalPoints: 15.4, ratio: 0.77 },
              Venus: { totalPoints: 15.0, ratio: 0.75 },
              Moon: { totalPoints: 14.2, ratio: 0.71 },
              Mercury: { totalPoints: 13.6, ratio: 0.68 },
              Sun: { totalPoints: 12.8, ratio: 0.64 },
              Mars: { totalPoints: 12.0, ratio: 0.60 },
            },
          },
          dashavargiya: {
            complete: false,
            missingDivisions: ['D2', 'D3', 'D7', 'D12', 'D16', 'D30', 'D60'],
            scoresByPlanet: {
              Jupiter: { totalPoints: 16.6, ratio: 0.83 },
              Saturn: { totalPoints: 15.8, ratio: 0.79 },
              Venus: { totalPoints: 15.1, ratio: 0.76 },
              Moon: { totalPoints: 14.4, ratio: 0.72 },
              Mercury: { totalPoints: 13.9, ratio: 0.70 },
              Sun: { totalPoints: 13.1, ratio: 0.66 },
              Mars: { totalPoints: 12.3, ratio: 0.62 },
            },
          },
          shodashavarga: {
            complete: false,
            missingDivisions: ['D2', 'D3', 'D4', 'D7', 'D12', 'D16', 'D20', 'D24', 'D27', 'D30', 'D40', 'D45', 'D60'],
            scoresByPlanet: {
              Jupiter: { totalPoints: 16.6, ratio: 0.83 },
              Saturn: { totalPoints: 15.6, ratio: 0.78 },
              Venus: { totalPoints: 15.2, ratio: 0.76 },
              Moon: { totalPoints: 14.4, ratio: 0.72 },
              Mercury: { totalPoints: 13.8, ratio: 0.69 },
              Sun: { totalPoints: 13.0, ratio: 0.65 },
              Mars: { totalPoints: 12.2, ratio: 0.61 },
            },
          },
        },
      },
    };
  } else if (sliceKey === 'houses') {
    data = {
      houseFrame,
      canonicalCompositeHouse: null,
      compositeAuthorized: false,
      sripatiAvailable: true,
      placidusKpAvailable: true,
      houses: [
        {
          houseNumber: 1, entityRef: 'house:1', wholeSignName: 'Virgo', activeFrameSign: 'Virgo',
          bhaveshaSubject: 'Mercury', bhaveshaPlacedInHouse: houseFrame === 'placidus' ? 11 : 12,
          bhavabalaVirupas: 492, bhavabalaRupas: 8.2, savBindus: 32,
          wholeSignOccupants: ['Moon', 'Jupiter'], activeOccupants: ['Moon', 'Jupiter'], shiftedFromWholeSign: [],
          deliverabilityStatus: 'deliverable_with_support', orientation: 'supportive_kendra_trikona',
          cuspDetails: { kpSubLord: 'Mercury', kpStarLord: 'Moon', kpSign: 'Virgo', kpLongitudeDeg: 164.32, sripatiMidpointDeg: 164.32 },
          dimensions: { bhavabalaVirupas: 492, bhavabalaRupas: 8.2, savBindus: 32 },
          supportingChannels: ['Moon & Digbala Jupiter occupy Lagna', '32 SAV Bindus (>28 baseline)'],
          constrainingChannels: ['Lagnesh Mercury in D1 H12'], residualConstraints: ['Contemplative orientation before action'],
          connectedHouseNumbers: [4, 5, 7, 9, 10, 11, 12],
        },
        {
          houseNumber: 2, entityRef: 'house:2', wholeSignName: 'Libra', activeFrameSign: 'Libra',
          bhaveshaSubject: 'Venus', bhaveshaPlacedInHouse: 11,
          bhavabalaVirupas: 428, bhavabalaRupas: 7.1, savBindus: 30,
          wholeSignOccupants: [], activeOccupants: [], shiftedFromWholeSign: [],
          deliverabilityStatus: 'deliverable_with_support', orientation: 'supportive_dhana',
          cuspDetails: { kpSubLord: 'Venus', kpStarLord: 'Jupiter', kpSign: 'Libra', kpLongitudeDeg: 194.15, sripatiMidpointDeg: 194.15 },
          dimensions: { bhavabalaVirupas: 428, bhavabalaRupas: 7.1, savBindus: 30 },
          supportingChannels: ['2nd Lord Venus in 11th Gains House', 'Saturn 10th Drishti discipline'],
          constrainingChannels: [], residualConstraints: ['Gradual compounding resource curve'],
          connectedHouseNumbers: [5, 9, 11],
        },
        {
          houseNumber: 3, entityRef: 'house:3', wholeSignName: 'Scorpio', activeFrameSign: 'Scorpio',
          bhaveshaSubject: 'Mars', bhaveshaPlacedInHouse: 9,
          bhavabalaVirupas: 412, bhavabalaRupas: 6.9, savBindus: 27,
          wholeSignOccupants: [], activeOccupants: [], shiftedFromWholeSign: [],
          deliverabilityStatus: 'deliverable_with_effort', orientation: 'neutral_or_structural',
          cuspDetails: { kpSubLord: 'Saturn', kpStarLord: 'Saturn', kpSign: 'Scorpio', kpLongitudeDeg: 224.8, sripatiMidpointDeg: 224.8 },
          dimensions: { bhavabalaVirupas: 412, bhavabalaRupas: 6.9, savBindus: 27 },
          supportingChannels: ['3rd Lord Mars placed in 9th Trikona'],
          constrainingChannels: ['Saturn–Mars polarity'], residualConstraints: [],
          connectedHouseNumbers: [8, 9],
        },
        {
          houseNumber: 4, entityRef: 'house:4', wholeSignName: 'Sagittarius', activeFrameSign: 'Sagittarius',
          bhaveshaSubject: 'Jupiter', bhaveshaPlacedInHouse: 1,
          bhavabalaVirupas: 438, bhavabalaRupas: 7.3, savBindus: 25,
          wholeSignOccupants: ['Rahu'], activeOccupants: ['Rahu'], shiftedFromWholeSign: [],
          deliverabilityStatus: 'mixed_dual_channels', orientation: 'mixed_kendra',
          cuspDetails: { kpSubLord: 'Rahu', kpStarLord: 'Ketu', kpSign: 'Sagittarius', kpLongitudeDeg: 255.1, sripatiMidpointDeg: 255.1 },
          dimensions: { bhavabalaVirupas: 438, bhavabalaRupas: 7.3, savBindus: 25 },
          supportingChannels: ['4th Lord Jupiter in Lagna Kendra', 'D9 Jupiter Exalted'],
          constrainingChannels: ['Rahu occupancy in H4', 'Mars 8th Drishti onto H4'], residualConstraints: ['Dynamic or unconventional home base'],
          connectedHouseNumbers: [1, 7, 9, 10],
        },
        {
          houseNumber: 5, entityRef: 'house:5', wholeSignName: 'Capricorn', activeFrameSign: 'Capricorn',
          bhaveshaSubject: 'Saturn', bhaveshaPlacedInHouse: 5,
          bhavabalaVirupas: 544, bhavabalaRupas: 9.1, savBindus: 34,
          wholeSignOccupants: ['Saturn'], activeOccupants: ['Saturn'], shiftedFromWholeSign: [],
          deliverabilityStatus: 'deliverable_with_support', orientation: 'supportive_trikona',
          cuspDetails: { kpSubLord: 'Saturn', kpStarLord: 'Moon', kpSign: 'Capricorn', kpLongitudeDeg: 285.4, sripatiMidpointDeg: 285.4 },
          dimensions: { bhavabalaVirupas: 544, bhavabalaRupas: 9.1, savBindus: 34 },
          supportingChannels: ['Swakshetra Saturn in H5 (544v)', '34 SAV Bindus', 'Jupiter 5th Drishti'],
          constrainingChannels: ['Retrograde deliberate tempo'], residualConstraints: [],
          connectedHouseNumbers: [1, 2, 6, 7, 11],
        },
        {
          houseNumber: 6, entityRef: 'house:6', wholeSignName: 'Aquarius', activeFrameSign: 'Aquarius',
          bhaveshaSubject: 'Saturn', bhaveshaPlacedInHouse: 5,
          bhavabalaVirupas: 396, bhavabalaRupas: 6.6, savBindus: 24,
          wholeSignOccupants: [], activeOccupants: [], shiftedFromWholeSign: [],
          deliverabilityStatus: 'deliverable_with_effort', orientation: 'dusthana_managed',
          cuspDetails: { kpSubLord: 'Mercury', kpStarLord: 'Rahu', kpSign: 'Aquarius', kpLongitudeDeg: 315.2, sripatiMidpointDeg: 315.2 },
          dimensions: { bhavabalaVirupas: 396, bhavabalaRupas: 6.6, savBindus: 24 },
          supportingChannels: ['6th Lord Saturn strong in 5th (no dusthana occupancy)'],
          constrainingChannels: ['24 SAV (below 28 threshold)', 'Mercury H12 7th Drishti'], residualConstraints: ['Maintain steady routines'],
          connectedHouseNumbers: [5, 10, 12],
        },
        {
          houseNumber: 7, entityRef: 'house:7', wholeSignName: 'Pisces', activeFrameSign: 'Pisces',
          bhaveshaSubject: 'Jupiter', bhaveshaPlacedInHouse: 1,
          bhavabalaVirupas: 462, bhavabalaRupas: 7.7, savBindus: 28,
          wholeSignOccupants: [], activeOccupants: [], shiftedFromWholeSign: [],
          deliverabilityStatus: 'mixed_dual_channels', orientation: 'kendra_reciprocity',
          cuspDetails: { kpSubLord: 'Jupiter', kpStarLord: 'Saturn', kpSign: 'Pisces', kpLongitudeDeg: 344.32, sripatiMidpointDeg: 344.32 },
          dimensions: { bhavabalaVirupas: 462, bhavabalaRupas: 7.7, savBindus: 28 },
          supportingChannels: ['Moon & Jupiter 7th Drishti onto H7', 'D9 Venus Swakshetra'],
          constrainingChannels: ['Saturn 3rd Drishti pacing'], residualConstraints: ['Mutual autonomy & structure needed'],
          connectedHouseNumbers: [1, 4, 5],
        },
        {
          houseNumber: 8, entityRef: 'house:8', wholeSignName: 'Aries', activeFrameSign: 'Aries',
          bhaveshaSubject: 'Mars', bhaveshaPlacedInHouse: 9,
          bhavabalaVirupas: 374, bhavabalaRupas: 6.2, savBindus: 22,
          wholeSignOccupants: [], activeOccupants: [], shiftedFromWholeSign: [],
          deliverabilityStatus: 'deliverable_with_effort', orientation: 'dusthana_transition',
          cuspDetails: { kpSubLord: 'Ketu', kpStarLord: 'Venus', kpSign: 'Aries', kpLongitudeDeg: 14.15, sripatiMidpointDeg: 14.15 },
          dimensions: { bhavabalaVirupas: 374, bhavabalaRupas: 6.2, savBindus: 22 },
          supportingChannels: ['8th Lord Mars placed in 9th Dharma house'],
          constrainingChannels: ['Low 22 SAV buffer'], residualConstraints: ['Avoid rushed speculative leverage'],
          connectedHouseNumbers: [3, 9],
        },
        {
          houseNumber: 9, entityRef: 'house:9', wholeSignName: 'Taurus', activeFrameSign: 'Taurus',
          bhaveshaSubject: 'Venus', bhaveshaPlacedInHouse: 11,
          bhavabalaVirupas: 470, bhavabalaRupas: 7.8, savBindus: 30,
          wholeSignOccupants: ['Mars'], activeOccupants: ['Mars'], shiftedFromWholeSign: [],
          deliverabilityStatus: 'deliverable_with_support', orientation: 'supportive_dharma',
          cuspDetails: { kpSubLord: 'Moon', kpStarLord: 'Moon', kpSign: 'Taurus', kpLongitudeDeg: 44.8, sripatiMidpointDeg: 44.8 },
          dimensions: { bhavabalaVirupas: 470, bhavabalaRupas: 7.8, savBindus: 30 },
          supportingChannels: ['Jupiter 9th Drishti', '30 SAV Bindus', '9th Lord Venus in H11'],
          constrainingChannels: ['Mars occupancy adds assertive debate'], residualConstraints: [],
          connectedHouseNumbers: [1, 2, 3, 8, 11],
        },
        {
          houseNumber: 10, entityRef: 'house:10', wholeSignName: 'Gemini', activeFrameSign: 'Gemini',
          bhaveshaSubject: 'Mercury', bhaveshaPlacedInHouse: houseFrame === 'placidus' ? 11 : 12,
          bhavabalaVirupas: 518, bhavabalaRupas: 8.6, savBindus: 33,
          wholeSignOccupants: ['Ketu'], activeOccupants: ['Ketu'], shiftedFromWholeSign: [],
          deliverabilityStatus: 'deliverable_with_support', orientation: 'karma_kendra',
          cuspDetails: { kpSubLord: 'Jupiter', kpStarLord: 'Mars', kpSign: 'Gemini', kpLongitudeDeg: 75.1, sripatiMidpointDeg: 75.1 },
          dimensions: { bhavabalaVirupas: 518, bhavabalaRupas: 8.6, savBindus: 33 },
          supportingChannels: ['518v Bhavabala', '33 SAV Bindus', 'Shared Lagnesh lordship'],
          constrainingChannels: ['Ketu non-linear vocational signature'], residualConstraints: [],
          connectedHouseNumbers: [1, 4, 11, 12],
        },
        {
          houseNumber: 11, entityRef: 'house:11', wholeSignName: 'Cancer', activeFrameSign: 'Cancer',
          bhaveshaSubject: 'Moon', bhaveshaPlacedInHouse: 1,
          bhavabalaVirupas: 446, bhavabalaRupas: 7.4, savBindus: 31,
          wholeSignOccupants: ['Sun', 'Venus'],
          activeOccupants: houseFrame === 'placidus' ? ['Sun', 'Venus', 'Mercury'] : ['Sun', 'Venus'],
          shiftedFromWholeSign: houseFrame === 'placidus' ? ['Mercury'] : [],
          deliverabilityStatus: 'deliverable_with_support', orientation: 'supportive_upachaya',
          cuspDetails: { kpSubLord: 'Venus', kpStarLord: 'Saturn', kpSign: 'Cancer', kpLongitudeDeg: 105.4, sripatiMidpointDeg: 105.4 },
          dimensions: { bhavabalaVirupas: 446, bhavabalaRupas: 7.4, savBindus: 31 },
          supportingChannels: ['11th Lord Moon in Lagna', 'Venus + Sun association', '31 SAV Bindus'],
          constrainingChannels: ['Saturn 7th Drishti pacing'], residualConstraints: [],
          connectedHouseNumbers: [1, 2, 5, 9, 12],
        },
        {
          houseNumber: 12, entityRef: 'house:12', wholeSignName: 'Leo', activeFrameSign: 'Leo',
          bhaveshaSubject: 'Sun', bhaveshaPlacedInHouse: 11,
          bhavabalaVirupas: 408, bhavabalaRupas: 6.8, savBindus: 21,
          wholeSignOccupants: ['Mercury'],
          activeOccupants: houseFrame === 'placidus' ? [] : ['Mercury'],
          shiftedFromWholeSign: houseFrame === 'placidus' ? ['Mercury'] : [],
          deliverabilityStatus: 'mixed_dual_channels', orientation: 'research_and_solitude',
          cuspDetails: { kpSubLord: 'Sun', kpStarLord: 'Ketu', kpSign: 'Leo', kpLongitudeDeg: 135.2, sripatiMidpointDeg: 135.2 },
          dimensions: { bhavabalaVirupas: 408, bhavabalaRupas: 6.8, savBindus: 21 },
          supportingChannels: ['12th Lord Sun in 11th Gains', 'Mercury shifts to H11 in KP frame'],
          constrainingChannels: ['Mars 4th Drishti onto H12'], residualConstraints: ['Guard against over-extension in solitary projects'],
          connectedHouseNumbers: [1, 6, 9, 10, 11],
        },
      ].map((h) => {
        const lordRatios: Record<string, number> = {
          Sun: 0.98,
          Moon: 1.19,
          Mars: 1.12,
          Mercury: 1.06,
          Jupiter: 1.2,
          Venus: 1.26,
          Saturn: 1.73,
        };
        const aspectingPlanets = buildPreviewFootprintRaw(houseFrame)
          .filter((fp) => fp.aspected.includes(h.houseNumber))
          .map((fp) => fp.planet);
        return {
          ...h,
          aspectingPlanets,
          bhaveshaCapacityRatio: lordRatios[h.bhaveshaSubject] ?? null,
        };
      }),
    };
  } else if (sliceKey === 'domains') {
    const SUBFNS: Record<string, Array<Record<string, unknown>>> = {
      career: [
        { subfunctionId: 'car-1', label: 'Advisory & Strategic Leadership', primaryHouses: [10, 1, 11], deliverabilityStatus: 'deliverable_with_support', possibilitySupport: 'strongly_supported', supportChannelSummary: '518v H10 + Gajakesari Kendra backing', constraintChannelSummary: 'Behind-the-scenes D1 H12 cadence', disclaimers: [] },
        { subfunctionId: 'car-2', label: 'Long-Term Craft Mastery', primaryHouses: [5, 10], deliverabilityStatus: 'deliverable_with_support', possibilitySupport: 'supported', supportChannelSummary: 'Swakshetra Saturn H5 discipline', constraintChannelSummary: 'Gradual compounding timeline', disclaimers: [] },
      ],
      wealth: [
        { subfunctionId: 'wlth-1', label: 'Earned Income & Liquidity', primaryHouses: [2, 11], deliverabilityStatus: 'deliverable_with_support', possibilitySupport: 'supported', supportChannelSummary: '2nd Lord Venus in 11th + 31 SAV', constraintChannelSummary: 'Saturn opposition requires structured budgets', disclaimers: [] },
        { subfunctionId: 'wlth-2', label: 'Reserve Compounding', primaryHouses: [2, 5, 9], deliverabilityStatus: 'deliverable_with_effort', possibilitySupport: 'conditionally_supported', supportChannelSummary: 'Jupiter 5th/9th Drishti stabilizes reserves', constraintChannelSummary: 'Avoid high-leverage 8th-house speculation', disclaimers: [] },
      ],
      relationships: [
        { subfunctionId: 'rel-1', label: 'Long-Term Partnership Integrity', primaryHouses: [7, 1], deliverabilityStatus: 'mixed_dual_channels', possibilitySupport: 'conditionally_supported', supportChannelSummary: 'D9 Jupiter Exaltation & D9 Venus Swakshetra', constraintChannelSummary: 'Saturn 3rd Drishti sets deliberate commitment standards', disclaimers: [] },
      ],
      education: [
        { subfunctionId: 'edu-1', label: 'Analytical Scholarship & Systems Thinking', primaryHouses: [4, 5, 9], deliverabilityStatus: 'deliverable_with_support', possibilitySupport: 'strongly_supported', supportChannelSummary: 'Saturn H5 Swakshetra (34 SAV) + Jupiter H1', constraintChannelSummary: 'Rahu H4 non-traditional study format', disclaimers: [] },
      ],
      family: [
        { subfunctionId: 'fam-1', label: 'Lineage & Domestic Warmth', primaryHouses: [2, 4, 5], deliverabilityStatus: 'deliverable_with_effort', possibilitySupport: 'mixed', supportChannelSummary: '2L Venus H11 & 4L Jupiter Kendra', constraintChannelSummary: 'Rahu H4 independence dynamics', disclaimers: [] },
      ],
      creativity: [
        { subfunctionId: 'cre-1', label: 'Authorship & Structured Output', primaryHouses: [5, 3, 1], deliverabilityStatus: 'deliverable_with_support', possibilitySupport: 'strongly_supported', supportChannelSummary: '5L Saturn in H5 + Moon–Jupiter Lagna', constraintChannelSummary: 'High self-editing standards', disclaimers: [] },
        { subfunctionId: 'cre-2', label: 'Creative Expression & Innovation', primaryHouses: [5, 11, 8], deliverabilityStatus: 'deliverable_with_support', possibilitySupport: 'supported', supportChannelSummary: 'Venus H11 artistic affinity + Rahu unconventional spark', constraintChannelSummary: 'Iterative refinement required before release', disclaimers: [] },
      ],
      residence: [
        { subfunctionId: 'res-1', label: 'Home Stability & Fixed Assets', primaryHouses: [4, 2, 11], deliverabilityStatus: 'mixed_dual_channels', possibilitySupport: 'mixed', supportChannelSummary: '4L Jupiter H1 protection', constraintChannelSummary: 'Rahu in H4 + Mars 8th aspect triggers periodic shifts', disclaimers: [] },
        { subfunctionId: 'res-2', label: 'Travel, Foreign Links & Relocation', primaryHouses: [4, 12, 9], deliverabilityStatus: 'deliverable_with_effort', possibilitySupport: 'conditionally_supported', supportChannelSummary: '9L Venus H11 + 1L Mercury H12 cross-border reach', constraintChannelSummary: 'Rahu H4 favors flexible or modular relocation anchors', disclaimers: [] },
      ],
      social_influence: [
        { subfunctionId: 'soc-1', label: 'Network Reach & Institutional Trust', primaryHouses: [11, 10, 1], deliverabilityStatus: 'deliverable_with_support', possibilitySupport: 'supported', supportChannelSummary: 'Sun–Venus in H11 (KP H11 Mercury)', constraintChannelSummary: 'Saturn H5 polarity favors substance over hype', disclaimers: [] },
        { subfunctionId: 'soc-2', label: 'Public Standing & Recognition', primaryHouses: [10, 9, 11], deliverabilityStatus: 'deliverable_with_support', possibilitySupport: 'supported', supportChannelSummary: '518v H10 + 9L/2L Venus in Gains house', constraintChannelSummary: 'Ketu H10 favors quiet authority over visibility chasing', disclaimers: [] },
      ],
      spirituality: [
        { subfunctionId: 'spi-1', label: 'Contemplative Practice & Inner Clarity', primaryHouses: [9, 12, 1], deliverabilityStatus: 'deliverable_with_support', possibilitySupport: 'strongly_supported', supportChannelSummary: '1L Mercury H12 + Jupiter 9th aspect + Ketu H10 detachment', constraintChannelSummary: 'Balance solitude with worldly duties', disclaimers: [] },
        { subfunctionId: 'spi-2', label: 'Dharma, Purpose & Personal Growth', primaryHouses: [9, 5, 1], deliverabilityStatus: 'deliverable_with_support', possibilitySupport: 'strongly_supported', supportChannelSummary: 'D9 Jupiter Exaltation + Saturn H5 philosophical rigor', constraintChannelSummary: 'Mars H9 invites patient philosophical synthesis', disclaimers: [] },
      ],
    };

    data = {
      referenceDateIso: targetDateIso,
      domains: (PREVIEW_OVERVIEW_DATA.domainPulse as Array<Record<string, unknown>>).map((d) => {
        const id = String(d.domainId);
        return {
          entityRef: d.entityRef,
          domainId: id,
          title: d.label,
          subtitle: 'Supporting and constraining influences preserved separately for balanced insight',
          natalDeliverabilityStatus: d.natalDeliverabilityStatus,
          structuralResilienceNote: 'Primary pathway supported by Lagna & D9 alignment.',
          supportingArchitectureRefs: ['D1 Kendra foundation', 'D9 Navamsa exaltation link'],
          constrainingArchitectureRefs:
            id === 'relationships' || id === 'residence'
              ? ['Saturn pacing Drishti', 'Rahu H4 dynamic shift']
              : ['Saturn slow-maturation discipline'],
          criticalDependencyRefs: id === 'career' ? ['planet:Mercury'] : ['planet:Jupiter'],
          subfunctions: SUBFNS[id] || [],
          temporalOverlay: {
            dynamicTemporalQualification: d.dynamicTemporalQualification,
            activeSupportSignals: ['Saturn–Jupiter period resonance'],
            activeConstraintSignals: id === 'relationships' ? ['Saturn H7 Gochar focus'] : [],
            activeTransitInteractions: ['Jupiter Gochar supportive'],
            natalNonCreationEnforced: true,
          },
          t05DualChannel: {
            supportChannelTS: {
              supportDensityClass: id === 'career' || id === 'spirituality' ? 'rich' : 'moderate',
              activePeriodSupportRefs: ['period:mahadasha', 'period:antardasha'],
              activeTransitSupportRefs: ['transit:Jupiter'],
              summary: 'Period-lord deliverability and supportive transit corridors remain active.',
            },
            constraintChannelTC: {
              constraintBurdenClass: id === 'relationships' ? 'elevated' : 'contained',
              activePeriodConstraintRefs: ['planet:Saturn'],
              activeTransitConstraintRefs: id === 'relationships' ? ['transit:Saturn'] : [],
              summary: 'Bottleneck governance and slow-planet discipline stay separated from support.',
            },
            emphasisProfile: { structuralSalience: 'prominent', primaryDriver: 'Saturn MD + Jupiter AD' },
            intensityProfile: { pacingRegime: 'deliberate_compounding' },
            momentumProfile: { directionalStability: 'sustained' },
            resilienceProfile: { redundancyAvailable: id !== 'residence' },
            canonicalUniversalDomainScore: null,
            scalarNetScoreAuthorized: false,
            empiricalStatus: 'not_validated',
          },
        };
      }),
      domainPlanetMatrix: [
        { planet: 'Saturn', domain: 'education', orientationTag: 'S', responsibilityIds: ['pr-sat-h5'], deliverabilityStatus: 'deliverable_with_support' },
        { planet: 'Saturn', domain: 'career', orientationTag: 'S', responsibilityIds: ['pr-sat-h5'], deliverabilityStatus: 'deliverable_with_support' },
        { planet: 'Saturn', domain: 'relationships', orientationTag: 'C', responsibilityIds: ['pr-sat-h6'], deliverabilityStatus: 'mixed_dual_channels' },
        { planet: 'Jupiter', domain: 'spirituality', orientationTag: 'S', responsibilityIds: ['pr-jup-h9'], deliverabilityStatus: 'deliverable_with_support' },
        { planet: 'Jupiter', domain: 'relationships', orientationTag: 'M', responsibilityIds: ['pr-jup-h7'], deliverabilityStatus: 'deliverable_with_effort' },
        { planet: 'Mercury', domain: 'career', orientationTag: 'S', responsibilityIds: ['pr-mer-h10'], deliverabilityStatus: 'deliverable_with_support' },
        { planet: 'Venus', domain: 'wealth', orientationTag: 'S', responsibilityIds: ['pr-ven-h2'], deliverabilityStatus: 'deliverable_with_support' },
        { planet: 'Venus', domain: 'relationships', orientationTag: 'S', responsibilityIds: ['pr-ven-h7'], deliverabilityStatus: 'deliverable_with_support' },
        { planet: 'Moon', domain: 'family', orientationTag: 'M', responsibilityIds: ['pr-moo-h11'], deliverabilityStatus: 'deliverable_with_effort' },
        { planet: 'Sun', domain: 'social_influence', orientationTag: 'M', responsibilityIds: ['pr-sun-h12'], deliverabilityStatus: 'mixed_dual_channels' },
        { planet: 'Mars', domain: 'residence', orientationTag: 'C', responsibilityIds: ['pr-mar-h3'], deliverabilityStatus: 'mixed_dual_channels' },
      ],
      crossDomainInteractions: [
        {
          interactionId: 'cd-career-social',
          domainA: 'career',
          domainB: 'social_influence',
          couplingType: 'co_activated_synergy',
          sharedCriticalDependencies: ['planet:Mercury'],
          doubleCountingPrevented: true,
        },
        {
          interactionId: 'cd-rel-res',
          domainA: 'relationships',
          domainB: 'residence',
          couplingType: 'mixed_resource_split',
          sharedCriticalDependencies: ['planet:Jupiter', 'planet:Saturn'],
          doubleCountingPrevented: true,
        },
      ],
      emergentPhasesELPR: [
        {
          phaseId: 'elpr-advisory-consolidation',
          phaseIndex: 1,
          lpCodesPopulated: ['LP01', 'LP04', 'LP09', 'LP14'],
          archetype: 'expansion_within_structure',
          label: 'Structured Advisory & Vocational Consolidation',
          startUtcIso: '2026-09-20T00:00:00.000Z',
          endUtcExclusiveIso: '2027-01-28T00:00:00.000Z',
          durationDays: 130,
          persistentCoreRefs: ['planet:Saturn', 'planet:Jupiter'],
          adaptiveShellRefs: ['planet:Mercury', 'transit:Jupiter'],
          transientComponentRefs: ['period:pratyantardasha'],
          dominantDomains: ['career', 'social_influence', 'spirituality'],
          supportOrientationNote: 'Jupiter AD + H10 Gochar sustains advisory reach while Lagnesh Mercury sharpens execution.',
          constraintOrientationNote: 'Saturn H7 Gochar asks for disciplined written boundaries.',
          spansAcrossDashaBoundaries: false,
          dashaBoundariesCrossed: [],
          splitInsideSingleDasha: true,
          subDashaIntervalsCovered: [
            { mahadasha: 'Saturn', antardasha: 'Jupiter', startUtcIso: '2026-09-20T00:00:00.000Z', endUtcExclusiveIso: '2027-01-28T00:00:00.000Z' },
          ],
          fingerprints: ['dual_channel_coexistence', 'period_transit_lock'],
          epistemicHorizonCaveat: 'Phase describes structural corridor continuity and is never a deterministic event guarantee.',
        },
        {
          phaseId: 'elpr-cross-pd-recalibration',
          phaseIndex: 2,
          lpCodesPopulated: ['LP02', 'LP07', 'LP12'],
          archetype: 'structural_reorientation',
          label: 'Multi-Subperiod Recalibration & Agreement Review',
          startUtcIso: '2027-01-28T00:00:00.000Z',
          endUtcExclusiveIso: '2027-05-10T00:00:00.000Z',
          durationDays: 102,
          persistentCoreRefs: ['planet:Saturn', 'planet:Jupiter'],
          adaptiveShellRefs: ['planet:Ketu', 'planet:Venus'],
          transientComponentRefs: ['transit:Saturn'],
          dominantDomains: ['relationships', 'residence'],
          supportOrientationNote: 'Venus PD bridges contract alignment cleanly through H2/H9.',
          constraintOrientationNote: 'Ketu PD transition introduces reflective audit ahead of new commitments.',
          spansAcrossDashaBoundaries: true,
          dashaBoundariesCrossed: [
            { level: 'pratyantardasha', fromLord: 'Ketu', toLord: 'Venus', transitionUtcIso: '2027-03-20T00:00:00.000Z' },
          ],
          splitInsideSingleDasha: false,
          subDashaIntervalsCovered: [
            { mahadasha: 'Saturn', antardasha: 'Jupiter', startUtcIso: '2027-01-28T00:00:00.000Z', endUtcExclusiveIso: '2027-05-10T00:00:00.000Z' },
          ],
          fingerprints: ['cross_dasha_continuity', 'adaptive_shell_shift'],
          epistemicHorizonCaveat: 'Emergent phase spans the Ketu→Venus Pratyantardasha boundary rather than mirroring raw Dasha cuts.',
        },
      ],
      dynamicStructuralSignatureDTSS: {
        snapshot: {
          activePhaseArchetypeAtTarget: 'expansion_within_structure',
          dominantDomainsAtTarget: ['career', 'social_influence', 'spirituality'],
          coexistingDualChannelCount: 6,
          bottleneckGatedDomainsCount: 2,
          redundantAlternativeDomainsCount: 5,
          crossDomainCouplingsCount: 2,
          emergentPhasesCount: 2,
          empiricalStatus: 'not_validated',
        },
      },
      t01ToT08Provenance: {
        ephemerisProvenance: 'fixture_verified',
        precisionClass: 'simplified_local_fallback',
        providerSource: 'preview_deterministic_ephemeris',
        inputLimited: true,
        inputLimitedReasons: ['Preview mode uses verified deterministic local ephemeris; sign in for daily live sky updates.'],
        empiricalStatus: 'not_validated',
        canonicalEventProbability: null,
        compositeAuthorized: false,
        nonPredictiveNote: 'All T01–T08 outputs describe structural timing conditions only (zero % probability claims).',
      },
    };
  } else if (sliceKey === 'dependability') {
    epistemic = makeEpistemic({
      epistemicCategory: 'classical_calculation',
      epistemicLabel: 'Chart Dependability · Sample Chart',
    });
    data = {
      bridgeProvenance: PREVIEW_BRIDGE,
      datasetManifestSummary: {
        minimumChartReady: true,
        comprehensiveReady: true,
        completenessRatio: 1,
        missingKeys: [],
        countsByStatus: { verified_local: 7, full_canonical: 3 },
      },
      birthDataIntegrityProfile: {
        summary: 'Ascendant (14°19′ Virgo) and Moon (18°24′ Virgo) sit comfortably mid-sign with ±15 min birth-time stability.',
        birthDataIntegrityProfile: {
          birthTimeSource: 'recorded_birth_time',
          recordedPrecision: 'minute_level',
          knownRounding: 'none_detected',
          plausibleTimeInterval: {
            status: 'documented_minute_window',
            known: true,
            minusMinutes: -5,
            plusMinutes: 5,
            exploratoryIntervalMinutes: 15,
            basis: 'Standard recorded birth certificate precision (±5m verified window, ±15m exploratory check).',
          },
          locationUncertainty: {
            status: 'city_coordinates_resolved',
            radiusKm: 12,
          },
          applicableConventions: {
            ayanamsa: 'Lahiri (Chitrapaksha)',
            nodeConvention: 'Mean Node',
            houseSystem: 'Whole-Sign (isolated with Sripati & KP Placidus)',
          },
          originalLocalTime: '1992-08-14 09:15 Asia/Kolkata',
          diagnosticNotes: [
            'Lagna sits 14.32° inside Virgo—resistant to ±30 min sign shifts.',
            'Sun at 27°54′ Cancer lies 2.10° before the Cancer/Leo Gandanta edge.',
          ],
        },
      },
      robustNatalCore: {
        robustNatalCore: {
          countsByBucket: {
            bucketA_robust_core: 3,
            bucketB_stable_and_conditional: 1,
            bucketC_sensitive: 1,
            bucketD_indeterminate: 0,
          },
          bucketA_robust_core: [
            {
              propositionId: 'prop-lagna-virgo',
              title: 'Virgo Ascendant & Moon–Jupiter Lagna Union',
              domain: 'identity',
              subjectEntityId: 'ascendant:Ascendant',
              statement: 'Invariant across ±15 min birth-time shifts and all three house frames.',
              bucket: 'bucketA_robust_core',
              dependabilityClass: 'robust_core',
              conditions: [],
              sensitivityReasons: [],
            },
            {
              propositionId: 'prop-sat-h5',
              title: 'Saturn Swakshetra in Capricorn (H5)',
              domain: 'education',
              subjectEntityId: 'planet:Saturn',
              statement: '1.73× BPHS Shadbala and H5 placement hold across Whole-Sign, Sripati, and KP.',
              bucket: 'bucketA_robust_core',
              dependabilityClass: 'robust_core',
              conditions: [],
              sensitivityReasons: [],
            },
            {
              propositionId: 'prop-jup-d9',
              title: 'D9 Jupiter Exaltation & Venus Swakshetra',
              domain: 'spirituality',
              subjectEntityId: 'planet:Jupiter',
              statement: 'Divisional Navamsa reinforcement holds across ±15 min boundary probes.',
              bucket: 'bucketA_robust_core',
              dependabilityClass: 'robust_core',
              conditions: [],
              sensitivityReasons: [],
            },
          ],
          bucketB_stable_and_conditional: [
            {
              propositionId: 'prop-mer-frame',
              title: 'Lagnesh Mercury House Frame',
              domain: 'career',
              subjectEntityId: 'planet:Mercury',
              statement: 'D1 Whole-Sign H12 vs. KP Placidus H11 cusp shift.',
              bucket: 'bucketB_stable_and_conditional',
              dependabilityClass: 'frame_conditional',
              conditions: ['Depends on Whole-Sign vs. KP Placidus frame choice'],
              sensitivityReasons: ['house_frame_shift'],
            },
          ],
          bucketC_sensitive: [
            {
              propositionId: 'prop-sun-gandanta',
              title: 'Sun 27°54′ Ashlesha Boundary Proximity',
              domain: 'social_influence',
              subjectEntityId: 'planet:Sun',
              statement: 'Lies 2.10° from Cancer/Leo Gandanta junction and shows 6.5R vs 5.0R Sun threshold divergence.',
              bucket: 'bucketC_sensitive',
              dependabilityClass: 'boundary_sensitive',
              conditions: ['Sun Shadbala 0.98× BPHS (6.5R min) vs 1.28× Modern (5.0R min)'],
              sensitivityReasons: ['gandanta_margin', 'threshold_divergence'],
            },
          ],
          bucketD_indeterminate: [],
        },
      },
      conditionalAndSensitiveFindings: {
        bucketB_stable_and_conditional: [
          {
            propositionId: 'prop-mer-frame',
            title: 'Lagnesh Mercury House Frame',
            statement: 'D1 Whole-Sign H12 vs. KP Placidus H11 cusp shift.',
            dependabilityClass: 'frame_conditional',
          },
        ],
        bucketC_sensitive: [
          {
            propositionId: 'prop-sun-gandanta',
            title: 'Sun 27°54′ Ashlesha Boundary Proximity',
            statement: 'Near Cancer/Leo Gandanta junction (2.10° margin); verify birth-minute precision.',
            dependabilityClass: 'boundary_sensitive',
          },
        ],
        bucketD_indeterminate: [],
      },
      boundarySensitivityMap: {
        boundarySensitivityMap: {
          countsByClassification: {
            positive_margin_within_scope: 8,
            boundary_exposed: 1,
            unbounded_unknown_uncertainty: 0,
          },
          entries: [
            {
              subject: 'Sun',
              entityId: 'planet:Sun',
              boundaryDomain: 'Gandanta & Rashi Sign Edge',
              currentValue: 'Cancer 27°54′',
              currentLongitudeDeg: 117.9,
              nearestBoundaryDeg: 120,
              boundaryLabel: 'Cancer → Leo Gandanta (30°00′)',
              circularDistanceDeg: 2.1,
              uncertaintyBoundDeg: 0.01,
              boundaryMarginDeg: 2.09,
              classification: 'boundary_exposed',
            },
            {
              subject: 'Mercury',
              entityId: 'planet:Mercury',
              boundaryDomain: 'KP Placidus H11/H12 Cusp',
              currentValue: 'Leo 12°06′ (D1 H12 / KP H11)',
              currentLongitudeDeg: 132.1,
              nearestBoundaryDeg: 135.2,
              boundaryLabel: 'KP 12th Bhava Cusp',
              circularDistanceDeg: 3.1,
              uncertaintyBoundDeg: 1.25,
              boundaryMarginDeg: 1.85,
              classification: 'positive_margin_within_scope',
            },
            {
              subject: 'Ascendant',
              entityId: 'ascendant:Ascendant',
              boundaryDomain: 'Lagna Sign Boundary',
              currentValue: 'Virgo 14°19′',
              currentLongitudeDeg: 164.32,
              nearestBoundaryDeg: 150,
              boundaryLabel: 'Leo / Virgo Sign Edge',
              circularDistanceDeg: 14.32,
              uncertaintyBoundDeg: 1.25,
              boundaryMarginDeg: 13.07,
              classification: 'positive_margin_within_scope',
            },
            {
              subject: 'Moon',
              entityId: 'planet:Moon',
              boundaryDomain: 'Nakshatra (Hasta)',
              currentValue: 'Virgo 18°24′',
              currentLongitudeDeg: 168.4,
              nearestBoundaryDeg: 173.33,
              boundaryLabel: 'Hasta → Chitra Nakshatra Edge',
              circularDistanceDeg: 4.93,
              uncertaintyBoundDeg: 0.12,
              boundaryMarginDeg: 4.81,
              classification: 'positive_margin_within_scope',
            },
          ],
        },
      },
      stressTestingResults: {
        stressTesting: {
          scenariosEvaluatedCount: 6,
          scenarioDeltas: [
            {
              scenarioId: 'time_minus_5m',
              scenarioLabel: 'Birth Time −5 min (QS01)',
              scenarioKind: 'birth_time_offset_recalculated',
              exploratoryOnly: false,
              inputShifts: { timeDeltaMinutes: -5, ascendantDeltaDeg: -1.18 },
              analyticalChanges: {
                changedSignPlacements: 0,
                changedHouses: 0,
                changedNakshatraOrPada: 0,
                changedVargas: 0,
                changedConfigurations: 0,
                totalPropositionChanges: 0,
              },
              affectedDomains: [],
              unaffectedDomainsCached: ['career', 'wealth', 'relationships', 'family', 'education', 'creativity', 'residence', 'social_influence', 'spirituality'],
            },
            {
              scenarioId: 'time_plus_5m',
              scenarioLabel: 'Birth Time +5 min (QS01)',
              scenarioKind: 'birth_time_offset_recalculated',
              exploratoryOnly: false,
              inputShifts: { timeDeltaMinutes: 5, ascendantDeltaDeg: 1.18 },
              analyticalChanges: {
                changedSignPlacements: 0,
                changedHouses: 1,
                changedNakshatraOrPada: 0,
                changedVargas: 0,
                changedConfigurations: 0,
                totalPropositionChanges: 1,
              },
              affectedDomains: ['career'],
              unaffectedDomainsCached: ['wealth', 'relationships', 'family', 'education', 'creativity', 'residence', 'social_influence', 'spirituality'],
            },
            {
              scenarioId: 'time_plus_15m',
              scenarioLabel: 'Exploratory Birth Time +15 min',
              scenarioKind: 'exploratory_time_probe',
              exploratoryOnly: true,
              inputShifts: { timeDeltaMinutes: 15, ascendantDeltaDeg: 3.55 },
              analyticalChanges: {
                changedSignPlacements: 0,
                changedHouses: 1,
                changedNakshatraOrPada: 1,
                changedVargas: 1,
                changedConfigurations: 0,
                totalPropositionChanges: 3,
              },
              affectedDomains: ['career', 'spirituality'],
              unaffectedDomainsCached: ['wealth', 'relationships', 'family', 'education', 'creativity', 'residence', 'social_influence'],
            },
            {
              scenarioId: 'meth_mean_vs_true_node',
              scenarioLabel: 'Mean Node vs. True Node (QS02)',
              scenarioKind: 'methodological_alternative',
              exploratoryOnly: false,
              inputShifts: { nodeConvention: 'true_vs_mean' },
              analyticalChanges: {
                changedSignPlacements: 0,
                changedHouses: 0,
                changedNakshatraOrPada: 0,
                changedVargas: 0,
                changedConfigurations: 0,
                totalPropositionChanges: 0,
              },
              affectedDomains: [],
              unaffectedDomainsCached: ['career', 'wealth', 'relationships', 'family', 'education', 'creativity', 'residence', 'social_influence', 'spirituality'],
            },
            {
              scenarioId: 'meth_shadbala_sun_threshold',
              scenarioLabel: 'Sun Shadbala 6.5R BPHS vs. 5.0R Modern (QS03)',
              scenarioKind: 'methodological_alternative',
              exploratoryOnly: false,
              inputShifts: { sunCutoffRupas: '6.5_vs_5.0' },
              analyticalChanges: {
                changedSignPlacements: 0,
                changedHouses: 0,
                changedNakshatraOrPada: 0,
                changedVargas: 0,
                changedConfigurations: 0,
                totalPropositionChanges: 1,
              },
              affectedDomains: ['social_influence'],
              unaffectedDomainsCached: ['career', 'wealth', 'relationships', 'family', 'education', 'creativity', 'residence', 'spirituality'],
            },
            {
              scenarioId: 'meth_strict_vs_comprehensive',
              scenarioLabel: 'Unconditional vs. Comprehensive Filter (QS06)',
              scenarioKind: 'methodological_alternative',
              exploratoryOnly: false,
              inputShifts: { inclusionPolicy: 'strict_measured_vs_comprehensive' },
              analyticalChanges: {
                changedSignPlacements: 0,
                changedHouses: 0,
                changedNakshatraOrPada: 0,
                changedVargas: 0,
                changedConfigurations: 1,
                totalPropositionChanges: 1,
              },
              affectedDomains: ['residence'],
              unaffectedDomainsCached: ['career', 'wealth', 'relationships', 'family', 'education', 'creativity', 'social_influence', 'spirituality'],
            },
          ],
        },
      },
      methodologicalStabilityExplorer: {
        methodologicalVsComputational: {
          summary: 'Whole-Sign vs KP Placidus affects Mercury placement (H12 → H11); Mean vs True Node preserves Sagittarius–Gemini axis; Sun BPHS 6.5R vs Modern 5.0R shifts threshold qualification.',
          records: [
            {
              topic: 'House System (Whole-Sign vs. Sripati vs. KP Placidus)',
              category: 'methodological',
              affectedEntities: ['planet:Mercury'],
              observedVariants: 'Mercury sits in D1 Whole-Sign H12, shifts to H11 under KP Placidus',
              flipsClassificationOrThreshold: true,
              caveatPreserved: 'All three house frames are preserved independently without overwriting.',
            },
            {
              topic: 'Mean vs. True Lunar Nodes (QS02)',
              category: 'computational',
              affectedEntities: ['planet:Rahu', 'planet:Ketu'],
              observedVariants: 'Mean & True nodes both occupy Sagittarius (H4) / Gemini (H10)',
              flipsClassificationOrThreshold: false,
              caveatPreserved: 'Sign, house, and nakshatra remain invariant across node conventions.',
            },
            {
              topic: 'Sun Shadbala Threshold (6.5R BPHS vs. 5.0R Modern, QS03)',
              category: 'methodological',
              affectedEntities: ['planet:Sun'],
              observedVariants: 'BPHS ratio 0.98× (below 6.5R floor) vs. Modern ratio 1.28× (above 5.0R floor)',
              flipsClassificationOrThreshold: true,
              caveatPreserved: 'Both ratios are displayed cleanly side by side without collapsing.',
            },
          ],
        },
      },
      robustVsComprehensiveComparison: {
        summary: '18 core findings hold consistently across both conservative and broader views; 2 sensitive items stem from Sun degree boundary and house cusp proximity.',
        strictCount: 18,
        comprehensiveCount: 20,
        dualViews: {
          strictOnlyFindingsCount: 18,
          comprehensiveFindingsCount: 20,
          excludedProvisionalCount: 2,
          divergenceSummary: '2 provisional items (Sun Gandanta margin & Mercury KP H11/H12 cusp) are excluded under strict unconditional filtering.',
        },
      },
      dependencyReliabilityTrace: {
        dependencyReliability: [
          { targetId: 'planet:Jupiter', targetName: 'Jupiter (H1 Lagna)', targetKind: 'planet', logicStructure: 'dispositor_plus_d9', outcomeDependabilityClass: 'robust_core', preservedByRobustAlternative: true, rationale: 'H1 Digbala & D9 Exaltation hold cleanly across frames.' },
          { targetId: 'planet:Saturn', targetName: 'Saturn (H5 Swakshetra)', targetKind: 'planet', logicStructure: 'self_sign_anchor', outcomeDependabilityClass: 'robust_core', preservedByRobustAlternative: true, rationale: '1.73× BPHS Shadbala & Capricorn governance stay invariant.' },
          { targetId: 'planet:Mercury', targetName: 'Mercury (Lagnesh)', targetKind: 'planet', logicStructure: 'cusp_frame_dependent', outcomeDependabilityClass: 'frame_conditional', preservedByRobustAlternative: true, rationale: 'Shifts H12 (Whole-Sign) → H11 (KP Placidus); strong dignity preserved.' },
        ],
      },
    };
  } else if (sliceKey === 'temporal') {
    epistemic = makeEpistemic({
      epistemicCategory: 'classical_calculation',
      epistemicLabel: 'Timing Intelligence (T01–T08) · Sample Chart',
      trustCeiling: 'provisional',
    });
    const t01ConventionsCatalog = [
      { conventionId: 'gregorian_365_2425', yearLengthDays: 365.2425, displayLabel: 'Gregorian Civil Year (365.2425d)', methodologicalNote: 'Explicit civil calendar basis; never silently mixed with Savana/Sidereal.' },
      { conventionId: 'mean_tropical_365_2422', yearLengthDays: 365.2422, displayLabel: 'Mean Tropical Year (365.2422d)', methodologicalNote: 'Astronomical mean tropical year; explicit convention sensitivity check.' },
      { conventionId: 'mean_tropical_legacy_365_24219', yearLengthDays: 365.24219, displayLabel: 'K09 Legacy Mean Tropical Year (365.24219d)', methodologicalNote: 'Backwards-compatible K09 baseline year length.' },
      { conventionId: 'savana_360', yearLengthDays: 360, displayLabel: 'Classical Savana Year (360d)', methodologicalNote: 'BPHS 360-day year; diverges monotonically (~5.24d/yr) from solar years.' },
      { conventionId: 'sidereal_365_25636', yearLengthDays: 365.25636, displayLabel: 'Sidereal Orbital Year (365.25636d)', methodologicalNote: 'Fixed-star Earth orbital period.' },
      { conventionId: 'julian_365_25', yearLengthDays: 365.25, displayLabel: 'Julian Astronomical Year (365.25d)', methodologicalNote: 'Fixed 365.25-day Julian year.' },
    ];
    const t01ToT08Provenance = {
      ephemerisProvenance: 'fixture_verified',
      precisionClass: 'simplified_local_fallback',
      providerSource: 'preview_deterministic_ephemeris',
      inputLimited: true,
      inputLimitedReasons: ['Preview mode uses deterministic local ephemeris series; fine-resolution hourly Muhurta requires verified sub-daily ephemeris.'],
      empiricalStatus: 'not_validated',
      canonicalEventProbability: null,
      compositeAuthorized: false,
      nonPredictiveNote: 'Timing outputs classify structural activation pathways F(t) without universal scores or % event predictions.',
    };
    data = {
      canonicalUniversalActivationScore: null,
      canonicalEventProbability: null,
      compositeAuthorized: false,
      empiricalStatus: 'not_validated',
      referenceDateIso: targetDateIso,
      targetUtcIso: `${targetDateIso}T12:00:00.000Z`,
      dashaYearConventionDays: 365.2425,
      natalImmutabilityVerified: true,
      t01Timebase: {
        referenceDateIso: targetDateIso,
        targetUtcIso: `${targetDateIso}T12:00:00.000Z`,
        ianaTimezone: 'Asia/Kolkata',
        localDateTimeIso: `${targetDateIso}T17:30:00+05:30`,
        convention: t01ConventionsCatalog[0],
        conventionComparisonShiftsDays: [
          { conventionId: 'gregorian_365_2425', yearLengthDays: 365.2425, driftDaysFromSelectedAtAge40: 0 },
          { conventionId: 'mean_tropical_365_2422', yearLengthDays: 365.2422, driftDaysFromSelectedAtAge40: -0.01 },
          { conventionId: 'savana_360', yearLengthDays: 360, driftDaysFromSelectedAtAge40: -209.7 },
          { conventionId: 'sidereal_365_25636', yearLengthDays: 365.25636, driftDaysFromSelectedAtAge40: 0.55 },
        ],
      },
      t01ConventionsCatalog,
      t01ToT08Provenance,
      activeStack: resolvePreviewDashaForDate('preview-prof-1', targetDateIso).activeDashaStack,
      activeIntervals: resolvePreviewDashaForDate('preview-prof-1', targetDateIso).activeIntervals,
      clockRegistry: [
        {
          clockId: 'vimshottari',
          tradition: 'vedic_parashari',
          methodologyName: 'Vimshottari Dasha (5-Level TPAP)',
          available: true,
          roles: ['clock'],
          maturityLevel: 'M4',
          applicabilityStatus: 'applicable',
          yearLengthConventionDays: 365.2425,
          lineageRootFamily: 'moon_nakshatra_vimshottari',
          limitations: ['Evaluated across Mahadasha, Antardasha, Pratyantardasha, Sookshma, and Prana without arbitrary scalar weights.'],
        },
        {
          clockId: 'gochar',
          tradition: 'astronomical',
          methodologyName: 'Gochar (Orb-Bounded Sky Transits & BAV/SAV)',
          available: true,
          roles: ['clock', 'qualifier'],
          maturityLevel: 'M3',
          applicabilityStatus: 'input_limited',
          yearLengthConventionDays: null,
          lineageRootFamily: 'astronomical_ephemeris',
          limitations: ['Preview deterministic ephemeris snapshot with Ashtakavarga contributor lineage preserved.'],
        },
        {
          clockId: 'kp_sublord_timing',
          tradition: 'kp',
          methodologyName: 'KP Sub-Lord & Cuspal Significator Gate',
          available: true,
          roles: ['lens', 'qualifier'],
          maturityLevel: 'M3',
          applicabilityStatus: 'applicable',
          yearLengthConventionDays: 365.2425,
          lineageRootFamily: 'kp_placidus_cusps',
          limitations: ['Evaluates cusp sub-lords independently from Parashari Whole-Sign D1.'],
        },
        {
          clockId: 'ashtakavarga_transit_lens',
          tradition: 'vedic_parashari',
          methodologyName: 'Ashtakavarga BAV/SAV Kakshya Qualifier',
          available: true,
          roles: ['lens', 'qualifier'],
          maturityLevel: 'M4',
          applicabilityStatus: 'applicable',
          yearLengthConventionDays: null,
          lineageRootFamily: 'natal_ashtakavarga_grid',
          limitations: ['Separates per-planet BAV bindus from composite SAV sign totals.'],
        },
        {
          clockId: 'chara_dasha',
          tradition: 'jaimini',
          methodologyName: 'Jaimini Chara Dasha & Karaka Lens',
          available: false,
          roles: ['clock', 'lens'],
          maturityLevel: 'M1',
          applicabilityStatus: 'input_limited',
          yearLengthConventionDays: null,
          lineageRootFamily: 'sign_based_dasha',
          limitations: ['Auxiliary Jaimini sign-period lens tracked transparently as input_limited until dedicated K09/T02 sign-dasha wiring completes.'],
        },
      ],
      t02Periods: {
        convention: t01ConventionsCatalog[0],
        hierarchyWeightsAuthorized: false,
        canonicalCompositePeriodScore: null,
        activeStack: resolvePreviewDashaForDate('preview-prof-1', targetDateIso).activeDashaStack,
        activeIntervals: resolvePreviewDashaForDate('preview-prof-1', targetDateIso).activeIntervals,
        periodAuthorityConcentrationPac: 0.34,
        deduplicationAudit: {
          rawAuthorityCount: 9,
          deduplicatedMechanismCount: 6,
          repeatedLordsDetected: ['Jupiter'],
          collapsedDuplicateMechanismCount: 3,
        },
        tpapProfiles: [
          {
            tpapId: 'tpap-saturn',
            planet: 'Saturn',
            activeLevels: ['mahadasha'],
            intervalIds: ['vim-md-saturn'],
            scaleRoles: [
              { level: 'mahadasha', scaleHorizonClass: 'macro_era', authorityCodes: ['primary_period_governor'], remainingDays: 3796, progressFraction: 0.45 },
            ],
            hierarchyWeightsAuthorized: false,
            perResponsibilityDeliverabilities: [
              { responsibilityId: 'pr-sat-h5', kind: 'house_lordship', targetFunctionRef: 'domain:education', governedHouseNumber: 5, k08Status: 'deliverable_with_support', orientation: 'supporting', residualConstraints: ['Retrograde deliberate pacing'] },
            ],
            repeatedLordOccurrences: 1,
            deduplicatedDistinctMechanismCount: 3,
          },
          {
            tpapId: 'tpap-jupiter',
            planet: 'Jupiter',
            activeLevels: ['antardasha'],
            intervalIds: ['vim-ad-jupiter'],
            scaleRoles: [
              { level: 'antardasha', scaleHorizonClass: 'sub_chapter', authorityCodes: ['kendra_and_dharma_activator'], remainingDays: 547, progressFraction: 0.41 },
            ],
            hierarchyWeightsAuthorized: false,
            perResponsibilityDeliverabilities: [
              { responsibilityId: 'pr-jup-h7', kind: 'house_lordship', targetFunctionRef: 'domain:relationships', governedHouseNumber: 7, k08Status: 'deliverable_with_effort', orientation: 'mixed', residualConstraints: ['Dispositor Mercury cusp condition'] },
            ],
            repeatedLordOccurrences: 2,
            deduplicatedDistinctMechanismCount: 3,
          },
          {
            tpapId: 'tpap-mercury',
            planet: 'Mercury',
            activeLevels: ['pratyantardasha'],
            intervalIds: ['vim-pd-mercury'],
            scaleRoles: [
              { level: 'pratyantardasha', scaleHorizonClass: 'operational_phase', authorityCodes: ['lagnesh_and_tenth_lord'], remainingDays: 72, progressFraction: 0.58 },
            ],
            hierarchyWeightsAuthorized: false,
            perResponsibilityDeliverabilities: [
              { responsibilityId: 'pr-mer-h10', kind: 'house_lordship', targetFunctionRef: 'domain:career', governedHouseNumber: 10, k08Status: 'deliverable_with_support', orientation: 'supporting', residualConstraints: ['D1 H12 vs KP H11 frame nuance'] },
            ],
            repeatedLordOccurrences: 1,
            deduplicatedDistinctMechanismCount: 2,
          },
        ],
        structuralSignatures: [
          { signatureId: 'PS01_concentrated_authority', active: true, evidenceRefs: ['planet:Saturn', 'planet:Jupiter'], summary: 'Active MD/AD lords anchor both H1 Lagna and H5 Swakshetra.' },
          { signatureId: 'PS08_multi_level_yoga_co_activation', active: true, evidenceRefs: ['config:gaja_kesari', 'config:parashari_trikona_dharma'], summary: 'Jupiter AD + Mercury PD jointly engage Gajakesari and Kendra-Trikona pathways.' },
          { signatureId: 'PS14_convention_sensitive_subperiod', active: false, evidenceRefs: [], summary: 'Pratyantardasha remains centered inside interval across Gregorian vs Mean Tropical year.' },
        ],
        structuralTurnover: {
          horizonDescription: 'Mercury PD → Ketu PD transition (2027-01-28)',
          currentHouseSignature: ['H1', 'H5', 'H10', 'H12'],
          nextTransitionHouseSignature: ['H1', 'H5', 'H10'],
          jaccardSimilarityJ: 0.75,
          structuralTurnoverU: 0.25,
          enteringEntities: ['planet:Ketu'],
          exitingEntities: ['planet:Mercury'],
          persistentEntities: ['planet:Saturn', 'planet:Jupiter'],
        },
        preservedResidualConstraints: [
          'D1 Whole-Sign H12 vs KP Placidus H11 Mercury split kept explicit',
          'Saturn H7 Gochar requires deliberate contractual clarity',
        ],
      },
      t03Transits: {
        ephemerisProvenance: 'fixture_verified',
        precisionClass: 'simplified_local_fallback',
        providerSource: 'preview_deterministic_ephemeris',
        outerPlanetsSupported: false,
        velocitiesAvailableForOuterPlanets: false,
        transitBodiesAtTarget: [
          { planet: 'Jupiter', longitudeDeg: 78.7, signIndex: 2, signName: 'Gemini', degreeInSign: 18.7, nakshatra: 'Ardra', nakshatraLord: 'Rahu', subLord: 'Saturn', speedDegPerDay: -0.09, velocityStatus: 'velocity_derived_adjacent_sample', isRetrograde: true, isStationaryCandidate: false, precisionClass: 'simplified_local_fallback' },
          { planet: 'Saturn', longitudeDeg: 341.15, signIndex: 11, signName: 'Pisces', degreeInSign: 11.15, nakshatra: 'Uttara Bhadrapada', nakshatraLord: 'Saturn', subLord: 'Mercury', speedDegPerDay: 0.08, velocityStatus: 'velocity_derived_adjacent_sample', isRetrograde: false, isStationaryCandidate: false, precisionClass: 'simplified_local_fallback' },
          { planet: 'Rahu', longitudeDeg: 324.25, signIndex: 10, signName: 'Aquarius', degreeInSign: 24.25, nakshatra: 'Purva Bhadrapada', nakshatraLord: 'Jupiter', subLord: 'Venus', speedDegPerDay: -0.05, velocityStatus: 'velocity_derived_adjacent_sample', isRetrograde: true, isStationaryCandidate: false, precisionClass: 'simplified_local_fallback' },
        ],
        contacts: [
          { contactId: 'cnt-jup-h10', parentEpisodeId: 'ep-jup-10', transitingPlanet: 'Jupiter', natalTargetRef: 'house:10', interactionCode: 'transit_house_occupancy', orbLimitDeg: 5, currentOrbOffsetDeg: 2.4, withinOrbAtTarget: true, phaseAtTarget: 'applying', multiPassRecurrenceCount: 1, persistence: { durationHoursInOrb: 960, gapCount: 0 } },
          { contactId: 'cnt-sat-jup', parentEpisodeId: 'ep-sat-7', transitingPlanet: 'Saturn', natalTargetRef: 'planet:Jupiter', interactionCode: 'opposition_seventh_drishti', orbLimitDeg: 6, currentOrbOffsetDeg: 4.1, withinOrbAtTarget: true, phaseAtTarget: 'applying', multiPassRecurrenceCount: 1, persistence: { durationHoursInOrb: 1120, gapCount: 0 } },
        ],
        retrogradeEpisodes: [
          { episodeId: 'retro-jup-2026', planet: 'Jupiter', phaseAtTargetInstant: 'retrograde_pass', retrogradeStationUtcIso: '2026-10-09T00:00:00Z', directStationUtcIso: '2027-02-04T00:00:00Z', provenance: 'fixture_verified', disclosureNote: 'Jupiter retrograde pass across Gemini H10 (shadow bounds verified on adjacent daily samples).' },
        ],
        ashtakavargaBindings: [
          { planet: 'Jupiter', transitSignName: 'Gemini', bavBindus: 5, savTotalBindus: 33, contributorPlanetsPresent: ['Moon', 'Mercury', 'Venus', 'Saturn', 'Ascendant'], contributorLineagePreserved: true, dataStatus: 'available' },
          { planet: 'Saturn', transitSignName: 'Pisces', bavBindus: 4, savTotalBindus: 29, contributorPlanetsPresent: ['Sun', 'Jupiter', 'Venus', 'Ascendant'], contributorLineagePreserved: true, dataStatus: 'available' },
        ],
        natalSusceptibilities: [
          { targetRef: 'planet:Jupiter', planet: 'Jupiter', importanceTag: 'structural_hub', fragilityTag: 'resilient', activeDimensions: ['NT01_natal_intrinsic_capacity', 'NT06_configuration_hub_role', 'NT12_period_lord_active_sensitivity'], rationale: 'H1 Digbala + D9 Exaltation + active Antardasha lord.' },
        ],
        periodAlignments: [
          { alignmentId: 'tpa-01', transitingPlanet: 'Jupiter', alignmentTier: 'multi_layer_anchored', alignedDashaLevels: ['antardasha'], sharedTargetRefs: ['house:10', 'planet:Jupiter'], note: 'Antardasha lord Jupiter transiting H10 Gemini (33 SAV).' },
        ],
        deferredMechanisms: [
          { mechanismName: 'Universal Transit Strength Index', status: 'deferred', reason: 'Requires defensible aggregation', specSection: 'MasterSpec_§93' },
          { mechanismName: 'Automatic susceptibility percentage', status: 'deferred', reason: 'Requires justified empirical measurement', specSection: 'MasterSpec_§93' },
          { mechanismName: 'Event probability percentages', status: 'deferred', reason: 'Requires empirical calibration', specSection: 'MasterSpec_§93' },
        ],
        compositeTransitScoreAuthorized: false,
        limitations: ['Outer planets beyond Saturn omitted in sidereal Parashari core; single-instant velocities marked derived.'],
      },
      t04Activation: {
        stageOrderExecuted: [0, 1, 2, 3, 4, 5, 6],
        activationDependencyGraph: { adgId: 'adg-preview-1', nodeCount: 14, edgeCount: 18, sccComponentsDetected: [], cyclicNonAmplificationEnforced: true },
        activationRecords: [
          { activationId: 'act-career-mer', subjectRef: 'planet:Mercury', subjectType: 'planet_responsibility', expressionResult: 'true', activationStatus: 'qualified', blockedNaiveContactOnly: false, blockedPeriodOwnershipOnly: false, k08BaselineStatus: 'deliverable_with_support', unresolvedConditions: [], trustCeiling: 'usable' },
          { activationId: 'act-rel-jup', subjectRef: 'planet:Jupiter', subjectType: 'planet_responsibility', expressionResult: 'unknown', activationStatus: 'conditional', blockedNaiveContactOnly: false, blockedPeriodOwnershipOnly: false, k08BaselineStatus: 'deliverable_with_effort', unresolvedConditions: ['Saturn H7 aspect pacing'], trustCeiling: 'provisional' },
        ],
        orderedInteractionsAndModifications: [
          { modificationId: 'mod-01', stage: 4, targetRef: 'planet:Jupiter', interactionClass: 'IX03_period_transit_lock', distinctionKind: 'temporal_compensation', supportingImpactRefs: ['period:antardasha', 'transit:Jupiter'], constrainingImpactRefs: ['transit:Saturn'], ruleRef: 'R05_IX03', rationale: 'Active AD + H10 Gochar buffers H7 Saturn friction without erasing it.' },
        ],
        yogaTemporalProfilesYTAP: [
          { profileId: 'ytap-gk', kind: 'YTAP', configurationEntityId: 'config:gaja_kesari', name: 'Gajakesari Yoga (H1)', k08NatalStatus: 'deliverable_with_support', qualificationValue: 'true', activationStatus: 'qualified', activatingPeriodLords: ['Jupiter'], activatingTransitPlanets: ['Jupiter'], mitigationOrCancellationKind: 'none', residualConstraints: [] },
        ],
        doshaTemporalProfilesDTAP: [
          { profileId: 'dtap-ss', kind: 'DTAP', configurationEntityId: 'config:shani_surya_pratidrishti', name: 'Saturn–Sun Opposition Axis', k08NatalStatus: 'deliverable_with_effort', qualificationValue: 'unknown', activationStatus: 'conditional', activatingPeriodLords: ['Saturn'], activatingTransitPlanets: ['Saturn'], mitigationOrCancellationKind: 'temporal_mitigation', residualConstraints: ['Paced execution required on authority decisions'] },
        ],
        temporalFunctionalPathwaysTFEP: [
          { tfepId: 'tfep-career', natalPathwayId: 'ep-career-1', domain: 'career', architectureKind: 'hybrid', prerequisiteGateValue: 'true', activationStatus: 'qualified', supportingActiveRefs: ['planet:Mercury', 'planet:Jupiter'], constrainingResidualRefs: ['planet:Saturn'], bottleneckLimitingRef: null, cycleDamped: false },
        ],
        residualRecordsTR: [
          { residualId: 'tr-01', code: 'TR01', targetRef: 'domain:relationships', remainingSupportRefs: ['planet:Venus'], remainingConstraintRefs: ['transit:Saturn'], unresolvedConditions: ['Agreement terms under review'], summary: 'Supportive Venus AD readiness coexists with Saturn H7 boundary testing.' },
        ],
        canonicalUniversalActivationScore: null,
        compositeAuthorized: false,
        empiricalStatus: 'not_validated',
        limitations: [],
      },
      t05Dynamic: {
        horizonStartUtcIso: '2026-09-20T00:00:00.000Z',
        horizonEndUtcExclusiveIso: '2027-05-10T00:00:00.000Z',
        emergentPhasesELPR: [
          {
            phaseId: 'elpr-advisory-consolidation',
            phaseIndex: 1,
            archetype: 'expansion_within_structure',
            label: 'Structured Advisory & Vocational Consolidation',
            startUtcIso: '2026-09-20T00:00:00.000Z',
            endUtcExclusiveIso: '2027-01-28T00:00:00.000Z',
            durationDays: 130,
            persistentCoreRefs: ['planet:Saturn', 'planet:Jupiter'],
            adaptiveShellRefs: ['planet:Mercury', 'transit:Jupiter'],
            transientComponentRefs: ['period:pratyantardasha'],
            dominantDomains: ['career', 'social_influence', 'spirituality'],
            supportOrientationNote: 'Jupiter AD + H10 Gochar sustains advisory reach while Lagnesh Mercury sharpens execution.',
            constraintOrientationNote: 'Saturn H7 Gochar asks for disciplined written boundaries.',
            spansAcrossDashaBoundaries: false,
            splitInsideSingleDasha: true,
          },
          {
            phaseId: 'elpr-cross-pd-recalibration',
            phaseIndex: 2,
            archetype: 'structural_reorientation',
            label: 'Multi-Subperiod Recalibration & Agreement Review',
            startUtcIso: '2027-01-28T00:00:00.000Z',
            endUtcExclusiveIso: '2027-05-10T00:00:00.000Z',
            durationDays: 102,
            persistentCoreRefs: ['planet:Saturn', 'planet:Jupiter'],
            adaptiveShellRefs: ['planet:Ketu', 'planet:Venus'],
            transientComponentRefs: ['transit:Saturn'],
            dominantDomains: ['relationships', 'residence'],
            supportOrientationNote: 'Venus PD bridges contract alignment cleanly through H2/H9.',
            constraintOrientationNote: 'Ketu PD transition introduces reflective audit ahead of new commitments.',
            spansAcrossDashaBoundaries: true,
            splitInsideSingleDasha: false,
          },
        ],
        phasesEqualRawDashaBoundaries: false,
        spansAcrossDashaBoundariesCount: 1,
        splitsWithinSingleDashaCount: 1,
        canonicalUniversalDomainScore: null,
        compositeAuthorized: false,
        empiricalStatus: 'not_validated',
      },
      t06Convergence: {
        methodRegistry: [
          { methodId: 'vimshottari_md_ad_pd', displayName: 'Vimshottari Dasha Stack', roles: ['clock'], clockId: 'vimshottari', lineageClusterId: 'moon_nakshatra_vimshottari', maturityLevel: 'M4', applicabilityStatus: 'applicable', conventionBasis: '365.2425d/yr' },
          { methodId: 'gochar_sav_transit', displayName: 'Gochar & SAV Transit', roles: ['clock', 'qualifier'], clockId: 'gochar', lineageClusterId: 'astronomical_ephemeris', maturityLevel: 'M3', applicabilityStatus: 'input_limited', conventionBasis: 'Sidereal Lahiri' },
          { methodId: 'kp_sublord_gate', displayName: 'KP Cuspal Sub-Lord Gate', roles: ['lens', 'qualifier'], clockId: 'kp_sublord', lineageClusterId: 'kp_placidus_cusps', maturityLevel: 'M3', applicabilityStatus: 'applicable', conventionBasis: 'Placidus KP' },
        ],
        divergences: [
          { divergenceId: 'div-rel-saturn', family: 'TD09_natal_deliverability_vs_transit_trigger', methodA: 'vimshottari_md_ad_pd', methodB: 'gochar_sav_transit', propositionRef: 'domain:relationships', severity: 'moderate', explanation: 'Jupiter AD supports relational goodwill while Saturn H7 Gochar introduces cautious pacing; preserved separately.' },
        ],
        leaveOneMethodOutLOMO: [
          { removedMethodId: 'kp_sublord_gate', stillIndependentConfirmation: true, remainingUniqueClocks: 2, remainingUniqueLineages: 2, statusAfterRemoval: 'stable' },
        ],
        leaveOneClockOrClusterOutLOCO: [
          { removedClusterId: 'moon_nakshatra_vimshottari', stillIndependentConfirmation: false, remainingUniqueClocks: 1, remainingUniqueLineages: 1, statusAfterRemoval: 'single_lineage_remaining' },
        ],
        multiClockDossierMCCD: {
          verdict: 'independent_multi_clock_convergence',
          independentConfirmationAchieved: true,
          rawSupportingMethodCount: 3,
          uniqueSupportingClockCount: 2,
          uniqueSupportingLineageCount: 3,
          supportingWCoreTimeInterval: { startUtcIso: '2026-09-20T00:00:00.000Z', endUtcExclusiveIso: '2027-01-28T00:00:00.000Z', durationHours: 3120 },
          supportingWEnvelopeSpan: { startUtcIso: '2025-11-04T00:00:00.000Z', endUtcExclusiveIso: '2028-05-17T00:00:00.000Z', durationHours: 22200 },
          lomoSummary: 'Core career corridor persists when any single lens is removed (2 independent clocks remain).',
          locoSummary: 'Removing Vimshottari lineage reduces multi-clock status to Gochar alone — confirming true lineage diversity is required.',
        },
        canonicalConvergenceScore: null,
        compositeAuthorized: false,
        empiricalStatus: 'not_validated',
      },
      t07Windows: {
        eventPropositionEPR: {
          eprId: 'epr-career-preview',
          propositionRef: 'domain:career',
          domain: 'career',
          ladderLevel: 'L5_multi_clock_qualified',
          mandatoryPrerequisitesSatisfied: true,
          blockedPathwaysCount: 1,
          validCandidateWindowsCount: 2,
          canonicalEventProbability: null,
          probabilityAuthorized: false,
          empiricalStatus: 'not_validated',
        },
        actionPropositionAPR: {
          aprId: 'apr-career-preview',
          propositionRef: 'domain:career',
          domain: 'career',
          actionMode: 'deliberate_execution',
          astrologicalReadinessTag: 'multi_clock_supportive',
          practicalReadinessTag: 'practical_inputs_pending',
          recommendedFocus: 'Prioritize structured advisory positioning and written milestone terms before Ketu PD shift.',
        },
        candidateWindows: [
          {
            windowId: 'win-advisory-mandate',
            propositionRef: 'domain:career',
            domain: 'career',
            windowKind: 'EPR_event_window',
            horizonScale: 'strategic',
            pathwayLabel: 'Advisory & Strategic Mandate Corridor',
            startUtcIso: '2026-09-20T00:00:00.000Z',
            endUtcExclusiveIso: '2027-01-28T00:00:00.000Z',
            durationDays: 130,
            qualificationStatus: 'qualified',
            activationLadder: 'L5_multi_clock_qualified',
            supportingMechanismRefs: ['period:antardasha', 'period:pratyantardasha', 'transit:Jupiter'],
            residualConstraintRefs: ['planet:Mercury'],
            excludedGapReasons: [],
            fingerprint14D: {
              supportBreadth: 4,
              constraintBurden: 1,
              independentLineageCount: 3,
              mandatoryGatesCleared: true,
              transitContactCount: 2,
              phaseContinuityPreserved: true,
              durabilityDays: 130,
              boundaryFragilityLevel: 'low',
              sccCycleExposure: false,
              alternativeRedundancyCount: 2,
              residualConstraintsCount: 1,
              ephemerisPrecisionTier: 'simplified_local_fallback',
              horizonScale: 'strategic',
              contradictionsPresent: false,
            },
            empiricalProbabilityPercent: null,
            empiricalStatus: 'not_validated',
          },
          {
            windowId: 'win-partner-review',
            propositionRef: 'domain:relationships',
            domain: 'relationships',
            windowKind: 'APR_action_window',
            horizonScale: 'tactical',
            pathwayLabel: 'Agreement & Partnership Calibration Window',
            startUtcIso: '2027-02-01T00:00:00.000Z',
            endUtcExclusiveIso: '2027-04-20T00:00:00.000Z',
            durationDays: 78,
            qualificationStatus: 'conditional',
            activationLadder: 'L4_conditionally_qualified',
            supportingMechanismRefs: ['period:antardasha'],
            residualConstraintRefs: ['transit:Saturn'],
            excludedGapReasons: ['Saturn H7 Gochar requires mutual alignment pacing'],
            fingerprint14D: {
              supportBreadth: 2,
              constraintBurden: 2,
              independentLineageCount: 2,
              mandatoryGatesCleared: true,
              transitContactCount: 1,
              phaseContinuityPreserved: true,
              durabilityDays: 78,
              boundaryFragilityLevel: 'moderate',
              sccCycleExposure: false,
              alternativeRedundancyCount: 1,
              residualConstraintsCount: 2,
              ephemerisPrecisionTier: 'simplified_local_fallback',
              horizonScale: 'tactical',
              contradictionsPresent: true,
            },
            empiricalProbabilityPercent: null,
            empiricalStatus: 'not_validated',
          },
        ],
        blockedPathways: [
          {
            pathwayId: 'pw-speculative-leverage',
            pathwayLabel: 'Unhedged Speculative Expansion',
            propositionRef: 'domain:wealth',
            blockingReason: 'missing_or_failed_mandatory_prerequisite',
            missingOrFailedMandatoryRefs: ['AP06_scc_dependency_clearance'],
            reinforcingMechanismsBlockedFromOverriding: ['transit:Jupiter'],
            eprWindowEmitted: false,
            note: 'Jupiter H10 Gochar cannot override missing H5/H8 speculative clearance; blocked explicitly.',
          },
        ],
        pursuitAlignmentPAIT: {
          pursuitCalendar: [
            { entryId: 'pc-1', label: 'Advisory Launch Window', startUtcIso: '2026-10-15T00:00:00.000Z', endUtcExclusiveIso: '2027-01-20T00:00:00.000Z', regime: 'supportive', practicalReadiness: 'aligned_and_ready', activePeriodStackSummary: 'Saturn MD · Jupiter AD · Mercury PD', temporalOpportunityCostNote: 'Strongest 10th-house visibility window before Ketu PD transition.' },
            { entryId: 'pc-2', label: 'Contract Audit & Consolidation', startUtcIso: '2027-02-01T00:00:00.000Z', endUtcExclusiveIso: '2027-04-20T00:00:00.000Z', regime: 'constrained', practicalReadiness: 'ready_but_constrained', activePeriodStackSummary: 'Saturn MD · Jupiter AD · Ketu PD', temporalOpportunityCostNote: 'Best used for documentation, clarity, and internal refinement rather than rushed signing.' },
          ],
        },
        muhurtaAssessment: {
          status: 'input_limited',
          fineResolutionEphemerisVerified: false,
          ephemerisPrecisionDisclosure: 'Fine-resolution intraday ephemeris (hourly Moon/Tithi/Hora) is unverified in preview/daily mode; intraday Muhurta slots are intentionally omitted.',
          candidateSlots: [],
        },
        canonicalEventProbability: null,
        probabilityAuthorized: false,
        empiricalStatus: 'not_validated',
      },
      t08Adjudication: {
        t08Hash: 't08-preview-sample-hash',
        evaluationMode: 'blind_predictive',
        asOfEvaluationDateIso: targetDateIso,
        eligibleForPredictiveAccuracyPool: true,
        conclusionClass: 'robust_convergent_window',
        precisionCeiling: 'monthly',
        uncertainty8D: {
          birthTimeUncertainty: 'low',
          ephemerisPrecisionGap: 'moderate',
          conventionSensitivity: 'moderate',
          subPeriodBoundaryFragility: 'low',
          clockDisagreement: 'contained',
          mandatoryGateIndeterminacy: 'cleared',
          historicalAnchorNoise: 'untested_in_preview',
          empiricalCalibrationStatus: 'not_validated',
        },
        threeRobustCores: {
          propositionalRobustCore: {
            robustPropositionIds: ['domain:career', 'config:gaja_kesari'],
            conditionalOrFragilePropositionIds: ['domain:relationships'],
            overturnedOrBlockedPropositionIds: ['pw-speculative-leverage'],
          },
          mechanismRobustCore: {
            persistentDashaLords: ['Saturn', 'Jupiter'],
            convergentClocks: ['vimshottari_md_ad_pd', 'gochar_sav_transit', 'kp_sublord_gate'],
            contestedClocks: [],
          },
          chronologicalRobustCore: {
            wCoreStartUtcIso: '2026-09-20T00:00:00.000Z',
            wCoreEndUtcExclusiveIso: '2027-01-28T00:00:00.000Z',
            wEnvelopeStartUtcIso: '2025-11-04T00:00:00.000Z',
            wEnvelopeEndUtcExclusiveIso: '2028-05-17T00:00:00.000Z',
          },
        },
        sensitivityFamilies: [
          { familyId: 'ephemeris_precision', title: 'Ephemeris Precision Ceiling', stabilityStatus: 'input_limited', shiftsPrecisionCeiling: true, preservesMandatoryGates: true, rationale: 'Caps window resolution at monthly until verified daily/hourly series is bound.' },
          { familyId: 'convention_variant', title: '365.2425 vs 360d Savana Year', stabilityStatus: 'moderately_sensitive', shiftsPrecisionCeiling: false, preservesMandatoryGates: true, rationale: '360d Savana shifts sub-period transitions noticeably; Gregorian 365.2425d retained explicitly.' },
          { familyId: 'independent_clock_removal', title: 'LOMO / LOCO Clock Stress', stabilityStatus: 'robust', shiftsPrecisionCeiling: false, preservesMandatoryGates: true, rationale: 'Primary career corridor retains multi-clock support under single-lens removal.' },
        ],
        nonEventAssessment: {
          nonEventCount: 1,
          activationWithoutManifestationCount: 0,
          notes: ['Blocked speculative expansion path preserved transparently as a structural non-event.'],
        },
        baselineAndAblation: {
          baselinesEvaluatedCount: 6,
          ablationsEvaluated: [
            { ablationId: 'A_natal_only', summary: 'Confirms natal K08 deliverability holds before any period overlay.' },
            { ablationId: 'B_dasha_only', summary: 'Shows Mercury PD narrows Jupiter AD focus onto H10/H12 career execution.' },
            { ablationId: 'C_transit_only_blocked', summary: 'Confirms transit hits without mandatory natal/period prerequisites cannot trigger EPR.' },
          ],
        },
        canonicalEventProbability: null,
        canonicalUniversalConfidenceScore: null,
        empiricalStatus: 'not_validated',
        epistemicNotices: ['Sample chart preview: sign in to record private historical life anchors or seal immutable prospective PAR entries.'],
      },
      periodLordDossiers: buildPreviewPeriodLordDossiers(
        'preview-prof-1',
        resolvePreviewDashaForDate('preview-prof-1', targetDateIso).activeDashaStack
      ),
      coPeriodInteractions: [
        {
          cpiId: 'cpi-md-ad',
          pairLabel: 'Saturn (MD) × Jupiter (AD)',
          higherLevel: 'mahadasha',
          lowerLevel: 'antardasha',
          higherLord: 'Saturn',
          lowerLord: 'Jupiter',
          interactionTypes: ['mutual_kendra_trikona_drishti'],
          orientation: 'supportive',
          sharedHouseNumbers: [1, 5],
          rationales: ['Jupiter aspects H5 Saturn directly, harmonizing ethical breadth with Saturnian rigor.'],
        },
        {
          cpiId: 'cpi-ad-pd',
          pairLabel: 'Jupiter (AD) × Mercury (PD)',
          higherLevel: 'antardasha',
          lowerLevel: 'pratyantardasha',
          higherLord: 'Jupiter',
          lowerLord: 'Mercury',
          interactionTypes: ['dispositor_host_relationship'],
          orientation: 'mixed',
          sharedHouseNumbers: [1, 12],
          rationales: ['Jupiter occupies Virgo (Mercury sign) while Mercury sits in Leo, blending synthesis with detail.'],
        },
      ],
      transitStates: [
        { planet: 'Jupiter', sign: 'Gemini', natalWholeSignHouse: 10, houseFromLagna: 10, savBindusInOccupiedSign: 33, retrograde: true, nakshatra: 'Ardra', kpSubLord: 'Saturn', speedDegPerDay: -0.09, condition: 'Supportive (33 SAV)', measurementSource: 'deterministic_sample' },
        { planet: 'Saturn', sign: 'Pisces', natalWholeSignHouse: 7, houseFromLagna: 7, savBindusInOccupiedSign: 28, retrograde: false, nakshatra: 'Purva Bhadrapada', kpSubLord: 'Mercury', speedDegPerDay: 0.08, condition: 'Structured (28 SAV)', measurementSource: 'deterministic_sample' },
        { planet: 'Rahu', sign: 'Aquarius', natalWholeSignHouse: 6, houseFromLagna: 6, savBindusInOccupiedSign: 24, retrograde: true, nakshatra: 'Purva Bhadrapada', kpSubLord: 'Venus', speedDegPerDay: -0.05, condition: 'Active (24 SAV)', measurementSource: 'deterministic_sample' },
        { planet: 'Ketu', sign: 'Leo', natalWholeSignHouse: 12, houseFromLagna: 12, savBindusInOccupiedSign: 21, retrograde: true, nakshatra: 'Purva Phalguni', kpSubLord: 'Sun', speedDegPerDay: -0.05, condition: 'Reflective (21 SAV)', measurementSource: 'deterministic_sample' },
      ],
      transitInteractions: [
        { interactionId: 'ti-jup-10', transitingPlanet: 'Jupiter', natalTargetRef: 'house:10', interactionCode: 'transit_house_occupancy', orbOffsetDeg: 2.4, phaseDirection: 'applying', orientation: 'supportive', proximityKernels: { linearProximity: 0.84 } },
        { interactionId: 'ti-sat-07', transitingPlanet: 'Saturn', natalTargetRef: 'planet:Jupiter', interactionCode: 'opposition_seventh_drishti', orbOffsetDeg: 4.1, phaseDirection: 'applying', orientation: 'constraining', proximityKernels: { linearProximity: 0.68 } },
      ],
      transitPeriodAlignments: [
        { alignmentId: 'tpa-01', transitingPlanet: 'Jupiter', alignmentTier: 'multi_layer_aligned', alignmentLayers: { layer1DashaLordSelfTransit: true, layer2SharedTargetConvergence: true, layer3ThemeOrDomainResonance: true, layer4StructuralCorridor: true }, sharedTargetRefs: ['house:10', 'planet:Jupiter', 'domain:career'], note: 'Antardasha lord Jupiter transiting H10 Gemini (33 SAV) reinforces vocational standing.' },
        { alignmentId: 'tpa-02', transitingPlanet: 'Saturn', alignmentTier: 'single_layer_anchored', alignmentLayers: { layer1DashaLordSelfTransit: true, layer2SharedTargetConvergence: false, layer3ThemeOrDomainResonance: true, layer4StructuralCorridor: false }, sharedTargetRefs: ['house:7', 'planet:Saturn', 'domain:relationships'], note: 'Mahadasha lord Saturn transiting H7 Pisces (28 SAV) structures partnership pacing.' },
      ],
      configurationActivations: [
        {
          carId: 'car-gaja-kesari',
          configurationEntityId: 'config:gaja_kesari',
          configurationKind: 'yoga',
          name: 'Gajakesari Yoga (H1 Virgo)',
          activationState: 'actively_engaged',
          activatingPeriodLords: ['Jupiter (AD)', 'Mercury (PD)'],
          activatingTransitPlanets: ['Jupiter in H10 Gemini'],
          rationale: 'Jupiter Antardasha directly activates the natal Moon–Jupiter Lagna Kendra union while Jupiter transits H10.',
        },
        {
          carId: 'car-trikona-drishti',
          configurationEntityId: 'config:parashari_trikona_dharma',
          configurationKind: 'yoga',
          name: 'Trikona–Kendra Drishti Sambandha',
          activationState: 'co_period_resonance',
          activatingPeriodLords: ['Saturn (MD)', 'Jupiter (AD)'],
          activatingTransitPlanets: ['Saturn in H7', 'Jupiter in H10'],
          rationale: 'Both Mahadasha lord Saturn and Antardasha lord Jupiter are natal participants in the H1–H5 dharma link.',
        },
        {
          carId: 'car-shani-surya',
          configurationEntityId: 'config:shani_surya_pratidrishti',
          configurationKind: 'dosha',
          name: 'Saturn–Sun Opposition Axis (H5 ↔ H11)',
          activationState: 'mahadasha_background_watch',
          activatingPeriodLords: ['Saturn (MD)'],
          activatingTransitPlanets: ['Saturn aspecting H1'],
          rationale: 'Saturn Mahadasha keeps structured pacing active; Jupiter AD buffers excess friction.',
        },
      ],
      temporalConvergences: [
        { convergenceId: 'tc-career', clockA: 'Vimshottari (AD/PD)', clockB: 'Jupiter H10 Gochar', jaccardOverlap: 0.67, intersectionCount: 2, unionCount: 3, lineageIndependent: true, dimensionsMatched: ['career', 'authority'] },
        { convergenceId: 'tc-rel', clockA: 'Jupiter H7L AD', clockB: 'Saturn H7 Gochar', jaccardOverlap: 0.5, intersectionCount: 1, unionCount: 2, lineageIndependent: true, dimensionsMatched: ['relationships'] },
      ],
      conflictReconciliationLedger: {
        supportSignalsCount: 4,
        constraintSignalsCount: 2,
        reconciliationNote: 'Supporting signals (Jupiter AD + H10 Gochar) and constraining signals (Saturn H7 opposition) are both kept visible.',
      },
      analyticalTemporalWindows: [
        {
          windowId: 'ATW-01',
          windowLabel: 'Focused Career & Advisory Window',
          kind: 'W_core',
          startUtc: '2026-09-20',
          endUtc: '2027-01-28',
          supportStrength: 0.78,
          constraintStrength: 0.28,
          qualificationSummary: 'Saturn–Jupiter–Mercury period converges with Jupiter 10H Gochar (SAV 33).',
        },
        {
          windowId: 'ATW-02',
          windowLabel: 'Broader Saturn–Jupiter Period Envelope',
          kind: 'W_envelope',
          startUtc: '2025-11-04',
          endUtc: '2028-05-17',
          supportStrength: 0.66,
          constraintStrength: 0.36,
          qualificationSummary: 'Broader Jupiter Antardasha envelope balancing H1/H10 growth with H7 Saturn discipline.',
        },
      ],
      upcomingTransitions: [
        { hierarchyLevel: 'pratyantardasha', fromLord: 'Mercury', toLord: 'Ketu', transitionUtc: '2027-01-28' },
        { hierarchyLevel: 'pratyantardasha', fromLord: 'Ketu', toLord: 'Venus', transitionUtc: '2027-03-20' },
        { hierarchyLevel: 'antardasha', fromLord: 'Jupiter', toLord: 'Mercury', transitionUtc: '2028-05-17' },
      ],
      persistenceProfiles: [
        { theme: 'Career & Advisory Focus', persistenceKind: 'sustained_corridor', activeDaysRemaining: 140, note: 'Persists across Jupiter AD through May 2028.' },
      ],
      sensitivityReport: {
        birthTimeBoundaryRisk: 'Low for Vimshottari MD/AD; ±2 min shifts affect Pratyantardasha edge by ~2 days.',
        dashaYearConventionNote: 'Evaluated explicitly with 365.2425d Gregorian civil year (compared against 360d Savana & 365.2422d Mean Tropical).',
      },
      ephemerisCapabilities: {
        mode: 'preview_static',
        offlineFallbackAvailable: true,
        capabilityDisclosureTags: ['preview_static_transits', 'deterministic_meeus_ready', 't01_to_t08_unified'],
      },
    };
  }

  const finalData =
    profile.id === 'preview-prof-2'
      ? applyPriyaSliceOverrides(sliceKey, data, targetDateIso)
      : data;

  return {
    profileId: profile.id,
    sliceKey,
    targetDateIso,
    houseFrame,
    laboratoryActive: false,
    epistemic,
    cache: makeCacheMeta(targetDateIso),
    data: finalData,
  };
}

export function getPreviewLineage(
  entityRef: string,
  houseFrame: ChartIntelligenceHouseFrame
): LineageInspectionPayloadClient {
  const cleanName = entityRef.replace(/^(planet|house|domain|config|ascendant|period|transit|phase|window):/, '');
  const isPeriod = entityRef.startsWith('period:');
  const isTransit = entityRef.startsWith('transit:');
  const isPhase = entityRef.startsWith('phase:');
  const isWindow = entityRef.startsWith('window:');
  const isTemporal = isPeriod || isTransit || isPhase || isWindow;

  return {
    entityRef,
    target: {
      id: cleanName,
      label: isPeriod
        ? `Period ${cleanName} (Sample Chart)`
        : isTransit
        ? `Transit ${cleanName} (Sample Chart)`
        : isPhase
        ? `Life Phase ${cleanName}`
        : isWindow
        ? `Timing Window ${cleanName}`
        : `${cleanName} (Sample Chart)`,
      entityType: entityRef.startsWith('planet:')
        ? 'Planetary Lineage Sample'
        : entityRef.startsWith('house:')
        ? 'House Structural Lineage'
        : entityRef.startsWith('domain:')
        ? 'Life Domain Deliverability'
        : isPeriod
        ? 'T02 Planetary Period Stack (TPAP)'
        : isTransit
        ? 'T03 Sky Transit & Contact Corridor'
        : isPhase
        ? 'T05 Emergent Persistent Life Phase (ELPR)'
        : isWindow
        ? 'T07 Candidate Window (14D Fingerprint)'
        : 'Foundational Anchor',
      subtitle: `Sample chart overview · ${houseFrame.replace('_', ' ')} frame`,
    },
    epistemic: makeEpistemic({ trustCeiling: isTemporal ? 'provisional' : 'usable' }),
    metricDefinition: {
      summary: isTemporal
        ? 'Unified T01–T08 deterministic temporal projection separating supporting and constraining pathways without event probability claims.'
        : 'Shows both supporting and constraining pathways separately so nuanced chart influences remain clear.',
      measurementState: 'measured',
      trustCeiling: isTemporal ? 'provisional' : 'usable',
      conventionBindings: [`Ayanamsa: Lahiri`, `House Frame: ${houseFrame}`, ...(isTemporal ? ['Dasha Year: 365.2425d Gregorian'] : [])],
    },
    evidenceObservations: [
      {
        evidenceId: 'preview-ev-01',
        code: isTemporal ? 'T01_T08_PROJECTION' : 'K01_POS_VERIFIED',
        label: isTemporal ? 'Deterministic Timing Projection' : 'D1 Sidereal Placement',
        valueSummary: `${cleanName} verified in deterministic sample baseline.`,
        sourceDataset: isTemporal ? 't01_t08_temporal_pipeline' : 'vedic_calculate',
        trust: 'usable',
      },
      {
        evidenceId: 'preview-ev-02',
        code: isTemporal ? 'K08_NATAL_GUARD' : 'K01_D9_CORROB',
        label: isTemporal ? 'Natal Deliverability Prerequisite' : 'D9 Navamsa Alignment',
        valueSummary: isTemporal
          ? 'Natal K08 deliverability acts as mandatory prerequisite ceiling for temporal activation.'
          : 'Divisional Navamsa placement evaluated independently from D1.',
        sourceDataset: isTemporal ? 'k08_deliverability' : 'vargas_d9',
        trust: 'usable',
      },
    ],
    supportingVsConstraining: {
      supporting: [
        { label: isTemporal ? 'Active Period / Clock Convergence' : 'Primary Structural Pathway', detail: isTemporal ? 'Saturn MD · Jupiter AD · Mercury PD with Jupiter H10 Gochar.' : 'Kendra / Trikona alignment and D9 support.' },
        { label: 'Dispositor Conduit', detail: 'Channelled cleanly through Lagna / 10th-lord network.' },
      ],
      constraining: [
        { label: isTemporal ? 'Residual Pacing & Provenance' : 'Boundary Sensitivity', detail: isTemporal ? 'Preview ephemeris marked input_limited; zero % event probabilities.' : 'Mean vs. True node and degree-threshold awareness near sign or house cusps.' },
      ],
    },
    modificationTrail: [
      {
        mechanismId: isTemporal ? 'T04 / T06 / T08 Guard' : 'I05 / I06 Audit',
        ruleType: 'none',
        description: isTemporal
          ? 'Temporal mitigation never erases underlying natal condition; opposing clocks kept separate.'
          : 'Original condition preserved transparently alongside any mitigating factors.',
        preState: 'Baseline D1',
        postState: 'Unmodified Baseline',
      },
    ],
    mathematicalScaleRules: {
      scaleRange: isTemporal ? 'Multi-Vector F(t) · Zero Event %' : 'Normalized [0, 1] per dimension',
      compositeAuthorized: false,
      compositeNote:
        'Each dimension is presented on its own terms without flattening distinct chart factors into a single score.',
      guardRules: [
        'Supporting and constraining channels are kept separate and never cancel each other out.',
        'Whole-Sign, Sripati, and KP Placidus frames remain isolated.',
      ],
    },
    dependabilityAndCaveats: {
      issuesTriggered: ['Sample Chart: sign in to explore full chart insights on your own birth profile.'],
      sensitivityNotes: ['Sun Shadbala threshold sensitivity tracked transparently where applicable.'],
      oarRefs: [],
    },
    crossLinks: isTemporal
      ? [
          {
            label: isPhase ? 'Activation & Life Phases' : isWindow ? 'Convergence & Windows' : 'Current Periods & Transits',
            pillar: 'timing',
            view: isPhase ? 'period-lord-deliverability' : isWindow ? 'convergence-and-windows' : 'current-period-overview',
            entityRef,
          },
          { label: 'Chart Intelligence Overview', pillar: 'overview', view: 'chart-intelligence-overview', entityRef },
        ]
      : [
          { label: 'Chart Intelligence Overview', pillar: 'overview', view: 'chart-intelligence-overview', entityRef },
          { label: 'Planetary Comparison Matrix', pillar: 'planets', view: 'planetary-comparison-matrix', entityRef },
          { label: 'Life Domain Matrix', pillar: 'domains', view: 'life-domain-overview', entityRef },
        ],
  };
}

// ─── Complete Taurus-Lagna Birth Chart Fixture for Priya Sharma (preview-prof-2) ───
const PRIYA_NATAL_PLANETS: PlanetPosition[] = [
  { name: 'Ascendant', longitude: 48.45, signIndex: 1, sign: 'Taurus', degreeInSign: 18.45, dms: '18°27′', nakshatra: 'Rohini', nakshatraLord: 'Moon', pada: 3, subLord: 'Saturn', subSubLord: 'Mercury', isRetrograde: false, house: 1, dignity: 'Own Sign' },
  { name: 'Sun', longitude: 216.1833, signIndex: 7, sign: 'Scorpio', degreeInSign: 6.1833, dms: '06°11′', nakshatra: 'Anuradha', nakshatraLord: 'Saturn', pada: 1, subLord: 'Mercury', subSubLord: 'Venus', isRetrograde: false, house: 7, dignity: 'Friendly' },
  { name: 'Moon', longitude: 82.1, signIndex: 2, sign: 'Gemini', degreeInSign: 22.1, dms: '22°06′', nakshatra: 'Punarvasu', nakshatraLord: 'Jupiter', pada: 1, subLord: 'Jupiter', subSubLord: 'Saturn', isRetrograde: false, house: 2, dignity: 'Neutral' },
  { name: 'Mars', longitude: 104.25, signIndex: 3, sign: 'Cancer', degreeInSign: 14.25, dms: '14°15′', nakshatra: 'Pushya', nakshatraLord: 'Saturn', pada: 4, subLord: 'Moon', subSubLord: 'Mars', isRetrograde: false, house: 3, dignity: 'Debilitated' },
  { name: 'Mercury', longitude: 199.4, signIndex: 6, sign: 'Libra', degreeInSign: 19.4, dms: '19°24′', nakshatra: 'Swati', nakshatraLord: 'Rahu', pada: 4, subLord: 'Saturn', subSubLord: 'Jupiter', isRetrograde: false, house: 6, dignity: 'Friendly' },
  { name: 'Jupiter', longitude: 220.85, signIndex: 7, sign: 'Scorpio', degreeInSign: 10.85, dms: '10°51′', nakshatra: 'Anuradha', nakshatraLord: 'Saturn', pada: 3, subLord: 'Ketu', subSubLord: 'Venus', isRetrograde: false, house: 7, dignity: 'Friendly' },
  { name: 'Venus', longitude: 192.6, signIndex: 6, sign: 'Libra', degreeInSign: 12.6, dms: '12°36′', nakshatra: 'Swati', nakshatraLord: 'Rahu', pada: 2, subLord: 'Saturn', subSubLord: 'Mercury', isRetrograde: true, house: 6, dignity: 'Swakshetra (Own Sign)' },
  { name: 'Saturn', longitude: 311.3, signIndex: 10, sign: 'Aquarius', degreeInSign: 11.3, dms: '11°18′', nakshatra: 'Shatabhisha', nakshatraLord: 'Rahu', pada: 2, subLord: 'Jupiter', subSubLord: 'Saturn', isRetrograde: false, house: 10, dignity: 'Moolatrikona' },
  { name: 'Rahu', longitude: 198.2, signIndex: 6, sign: 'Libra', degreeInSign: 18.2, dms: '18°12′', nakshatra: 'Swati', nakshatraLord: 'Rahu', pada: 4, subLord: 'Mercury', subSubLord: 'Venus', isRetrograde: true, house: 6, dignity: 'Neutral' },
  { name: 'Ketu', longitude: 18.2, signIndex: 0, sign: 'Aries', degreeInSign: 18.2, dms: '18°12′', nakshatra: 'Bharani', nakshatraLord: 'Venus', pada: 2, subLord: 'Mercury', subSubLord: 'Venus', isRetrograde: true, house: 12, dignity: 'Neutral' },
];

export const PREVIEW_PRIYA_CHART_JSON: CompiledChartJson = {
  meta: {
    name: 'Priya Sharma (Preview Sample)',
    birthDate: '1994-11-22',
    birthTime: '16:40:00',
    location: {
      latitude: 28.6139,
      longitude: 77.209,
      timezoneOffset: 5.5,
      locationLabel: 'Delhi, India',
    },
    ayanamsha: 'Lahiri (Chitrapaksha)',
    generatedAt: '2026-11-17T00:00:00.000Z',
  },
  planets: PRIYA_NATAL_PLANETS,
  vargas: computeAllVargasFromPlanets(PRIYA_NATAL_PLANETS),
  kp: {
    cusps: [
      { house: 1, longitude: 48.45, signIndex: 1, sign: 'Taurus', degreeInSign: 18.45, dms: '18°27′00″', signLord: 'Venus', nakshatra: 'Rohini', starLord: 'Moon', subLord: 'Saturn' },
      { house: 2, longitude: 76.2, signIndex: 2, sign: 'Gemini', degreeInSign: 16.2, dms: '16°12′00″', signLord: 'Mercury', nakshatra: 'Ardra', starLord: 'Rahu', subLord: 'Saturn' },
      { house: 3, longitude: 103.8, signIndex: 3, sign: 'Cancer', degreeInSign: 13.8, dms: '13°48′00″', signLord: 'Moon', nakshatra: 'Pushya', starLord: 'Saturn', subLord: 'Venus' },
      { house: 4, longitude: 132.5, signIndex: 4, sign: 'Leo', degreeInSign: 12.5, dms: '12°30′00″', signLord: 'Sun', nakshatra: 'Magha', starLord: 'Ketu', subLord: 'Rahu' },
      { house: 5, longitude: 162.1, signIndex: 5, sign: 'Virgo', degreeInSign: 12.1, dms: '12°06′00″', signLord: 'Mercury', nakshatra: 'Hasta', starLord: 'Moon', subLord: 'Mercury' },
      { house: 6, longitude: 194.4, signIndex: 6, sign: 'Libra', degreeInSign: 14.4, dms: '14°24′00″', signLord: 'Venus', nakshatra: 'Swati', starLord: 'Rahu', subLord: 'Jupiter' },
      { house: 7, longitude: 228.45, signIndex: 7, sign: 'Scorpio', degreeInSign: 18.45, dms: '18°27′00″', signLord: 'Mars', nakshatra: 'Jyeshtha', starLord: 'Mercury', subLord: 'Ketu' },
      { house: 8, longitude: 256.2, signIndex: 8, sign: 'Sagittarius', degreeInSign: 16.2, dms: '16°12′00″', signLord: 'Jupiter', nakshatra: 'Purva Ashadha', starLord: 'Venus', subLord: 'Moon' },
      { house: 9, longitude: 283.8, signIndex: 9, sign: 'Capricorn', degreeInSign: 13.8, dms: '13°48′00″', signLord: 'Saturn', nakshatra: 'Shravana', starLord: 'Moon', subLord: 'Mars' },
      { house: 10, longitude: 312.5, signIndex: 10, sign: 'Aquarius', degreeInSign: 12.5, dms: '12°30′00″', signLord: 'Saturn', nakshatra: 'Shatabhisha', starLord: 'Rahu', subLord: 'Jupiter' },
      { house: 11, longitude: 342.1, signIndex: 11, sign: 'Pisces', degreeInSign: 12.1, dms: '12°06′00″', signLord: 'Jupiter', nakshatra: 'Uttara Bhadrapada', starLord: 'Saturn', subLord: 'Mercury' },
      { house: 12, longitude: 14.4, signIndex: 0, sign: 'Aries', degreeInSign: 14.4, dms: '14°24′00″', signLord: 'Mars', nakshatra: 'Bharani', starLord: 'Venus', subLord: 'Venus' },
    ],
    significators: [
      { planet: 'Sun', occupiesHouse: 7, ownsHouses: [4], starLord: 'Saturn', starLordOccupies: 10, starLordOwns: [9, 10], subLord: 'Mercury', signifiesHouses: [4, 7, 9, 10] },
      { planet: 'Moon', occupiesHouse: 2, ownsHouses: [3], starLord: 'Jupiter', starLordOccupies: 7, starLordOwns: [8, 11], subLord: 'Jupiter', signifiesHouses: [2, 3, 7, 8, 11] },
      { planet: 'Mars', occupiesHouse: 3, ownsHouses: [7, 12], starLord: 'Saturn', starLordOccupies: 10, starLordOwns: [9, 10], subLord: 'Moon', signifiesHouses: [3, 7, 9, 10, 12] },
      { planet: 'Mercury', occupiesHouse: 6, ownsHouses: [2, 5], starLord: 'Rahu', starLordOccupies: 6, starLordOwns: [], subLord: 'Saturn', signifiesHouses: [2, 5, 6] },
      { planet: 'Jupiter', occupiesHouse: 7, ownsHouses: [8, 11], starLord: 'Saturn', starLordOccupies: 10, starLordOwns: [9, 10], subLord: 'Ketu', signifiesHouses: [7, 8, 9, 10, 11] },
      { planet: 'Venus', occupiesHouse: 6, ownsHouses: [1, 6], starLord: 'Rahu', starLordOccupies: 6, starLordOwns: [], subLord: 'Saturn', signifiesHouses: [1, 6] },
      { planet: 'Saturn', occupiesHouse: 10, ownsHouses: [9, 10], starLord: 'Rahu', starLordOccupies: 6, starLordOwns: [], subLord: 'Jupiter', signifiesHouses: [6, 9, 10] },
      { planet: 'Rahu', occupiesHouse: 6, ownsHouses: [], starLord: 'Rahu', starLordOccupies: 6, starLordOwns: [], subLord: 'Mercury', signifiesHouses: [2, 5, 6] },
      { planet: 'Ketu', occupiesHouse: 12, ownsHouses: [], starLord: 'Venus', starLordOccupies: 6, starLordOwns: [1, 6], subLord: 'Mercury', signifiesHouses: [1, 6, 12] },
    ],
    rulingPlanets: {
      dayLord: 'Mars',
      lagnaSignLord: 'Venus',
      lagnaStarLord: 'Moon',
      lagnaSubLord: 'Saturn',
      moonSignLord: 'Mercury',
      moonStarLord: 'Jupiter',
      moonSubLord: 'Jupiter',
      uniqueRulingPlanets: ['Mars', 'Venus', 'Moon', 'Saturn', 'Mercury', 'Jupiter'],
    },
  },
  jaimini: {
    karakas: [
      { code: 'AK', title: 'Atmakaraka (Soul)', planet: 'Moon', degreeInSign: 22.1, dms: '22°06′', sign: 'Gemini' },
      { code: 'AmK', title: 'Amatyakaraka (Career)', planet: 'Mercury', degreeInSign: 19.4, dms: '19°24′', sign: 'Libra' },
      { code: 'BK', title: 'Bhratrukaraka (Siblings/Mentor)', planet: 'Mars', degreeInSign: 14.25, dms: '14°15′', sign: 'Cancer' },
      { code: 'MK', title: 'Matrukaraka (Mother/Home)', planet: 'Venus', degreeInSign: 12.6, dms: '12°36′', sign: 'Libra' },
      { code: 'PK', title: 'Putrakaraka (Children/Intellect)', planet: 'Saturn', degreeInSign: 11.3, dms: '11°18′', sign: 'Aquarius' },
      { code: 'GK', title: 'Gnatikaraka (Obstacles/Strife)', planet: 'Jupiter', degreeInSign: 10.85, dms: '10°51′', sign: 'Scorpio' },
      { code: 'DK', title: 'Darakaraka (Spouse/Partnership)', planet: 'Sun', degreeInSign: 6.1833, dms: '06°11′', sign: 'Scorpio' },
    ],
    karakamshaSign: 'Aries',
    arudhaPadas: [
      { code: 'AL', house: 1, houseLord: 'Venus', lordSign: 'Libra', padaSignIndex: 2, padaSign: 'Gemini', padaHouseFromLagna: 2 },
      { code: 'A2', house: 2, houseLord: 'Mercury', lordSign: 'Libra', padaSignIndex: 10, padaSign: 'Aquarius', padaHouseFromLagna: 10 },
      { code: 'A7', house: 7, houseLord: 'Mars', lordSign: 'Cancer', padaSignIndex: 2, padaSign: 'Gemini', padaHouseFromLagna: 2 },
      { code: 'A10', house: 10, houseLord: 'Saturn', lordSign: 'Aquarius', padaSignIndex: 10, padaSign: 'Aquarius', padaHouseFromLagna: 10 },
      { code: 'UL', house: 12, houseLord: 'Mars', lordSign: 'Cancer', padaSignIndex: 5, padaSign: 'Virgo', padaHouseFromLagna: 5 },
    ],
    charaDasha: {
      periods: [
        { signIndex: 1, sign: 'Taurus', years: 5, startDate: '1994-11-22', endDate: '1999-11-22' },
        { signIndex: 0, sign: 'Aries', years: 9, startDate: '1999-11-22', endDate: '2008-11-22' },
        { signIndex: 11, sign: 'Pisces', years: 8, startDate: '2008-11-22', endDate: '2016-11-22' },
        { signIndex: 10, sign: 'Aquarius', years: 11, startDate: '2016-11-22', endDate: '2027-11-22' },
        { signIndex: 9, sign: 'Capricorn', years: 4, startDate: '2027-11-22', endDate: '2031-11-22' },
      ],
      currentPeriod: { signIndex: 10, sign: 'Aquarius', years: 11, startDate: '2016-11-22', endDate: '2027-11-22' },
    },
    argala: [
      {
        targetHouse: 1,
        targetSign: 'Taurus',
        supportingHouses: [
          { house: 2, label: '2nd (Sustenance)', planets: ['Moon'] },
          { house: 4, label: '4th (Home/Base)', planets: [] },
          { house: 11, label: '11th (Gains)', planets: [] },
        ],
        obstructingHouses: [
          { house: 12, label: '12th', planets: ['Ketu'] },
          { house: 10, label: '10th', planets: ['Saturn'] },
          { house: 3, label: '3rd', planets: ['Mars'] },
        ],
        netSupport: 'Balanced',
      },
      {
        targetHouse: 10,
        targetSign: 'Aquarius',
        supportingHouses: [
          { house: 11, label: '2nd (Sustenance)', planets: [] },
          { house: 1, label: '4th (Home/Base)', planets: [] },
          { house: 8, label: '11th (Gains)', planets: [] },
        ],
        obstructingHouses: [
          { house: 9, label: '12th', planets: [] },
          { house: 7, label: '10th', planets: ['Sun', 'Jupiter'] },
          { house: 12, label: '3rd', planets: ['Ketu'] },
        ],
        netSupport: 'Balanced',
      },
    ],
  },
  ashtakavarga: {
    // Indexed Aries..Pisces (0..11): Aries=H12(22), Taurus=H1(33), Gemini=H2(29), Cancer=H3(26), Leo=H4(31), Virgo=H5(28), Libra=H6(25), Scorpio=H7(30), Sagittarius=H8(23), Capricorn=H9(32), Aquarius=H10(35), Pisces=H11(31)
    bhinna: {
      Sun:     [3, 5, 4, 3, 5, 4, 3, 4, 3, 5, 6, 4],
      Moon:    [3, 5, 4, 4, 4, 4, 4, 4, 3, 5, 5, 5],
      Mars:    [3, 4, 4, 3, 4, 3, 3, 4, 3, 4, 5, 4],
      Mercury: [4, 5, 5, 4, 5, 5, 4, 5, 3, 5, 5, 4],
      Jupiter: [3, 6, 5, 5, 5, 4, 4, 5, 4, 5, 6, 5],
      Venus:   [4, 5, 4, 4, 5, 5, 4, 5, 4, 4, 4, 5],
      Saturn:  [2, 3, 3, 3, 3, 3, 3, 3, 3, 4, 4, 4],
    },
    sarva: [22, 33, 29, 26, 31, 28, 25, 30, 23, 32, 35, 31],
    totalBindus: 345,
  },
  vimshottari: {
    timeline: [
      {
        lord: 'Venus',
        startDate: '2016-06-15',
        endDate: '2036-06-15',
        level: 'mahadasha',
        children: [
          {
            lord: 'Moon',
            startDate: '2025-10-01',
            endDate: '2027-06-01',
            level: 'antardasha',
            children: [
              { lord: 'Moon', startDate: '2025-10-01', endDate: '2025-11-20', level: 'pratyantardasha' },
              { lord: 'Mars', startDate: '2026-10-20', endDate: '2026-12-28', level: 'pratyantardasha' },
              { lord: 'Rahu', startDate: '2026-12-28', endDate: '2027-03-26', level: 'pratyantardasha' },
              { lord: 'Jupiter', startDate: '2027-03-26', endDate: '2027-06-01', level: 'pratyantardasha' },
            ],
          },
          {
            lord: 'Mars',
            startDate: '2027-06-01',
            endDate: '2028-08-01',
            level: 'antardasha',
          },
          {
            lord: 'Rahu',
            startDate: '2028-08-01',
            endDate: '2031-08-01',
            level: 'antardasha',
          },
        ],
      },
      {
        lord: 'Sun',
        startDate: '2036-06-15',
        endDate: '2042-06-15',
        level: 'mahadasha',
      },
      {
        lord: 'Moon',
        startDate: '2042-06-15',
        endDate: '2052-06-15',
        level: 'mahadasha',
      },
    ],
    currentStack: {
      mahadasha: 'Venus',
      antardasha: 'Moon',
      pratyantardasha: 'Mars',
      mdStart: '2016-06-15',
      mdEnd: '2036-06-15',
      adStart: '2025-10-01',
      adEnd: '2027-06-01',
      pdStart: '2026-10-20',
      pdEnd: '2026-12-28',
      mdProgressPct: 52,
      adProgressPct: 58,
      mdSandhiWarning: false,
      adSandhiWarning: false,
    },
  },
  shadbala: {
    planets: [
      { planet: 'Jupiter', sthanaBala: 248.4, digBala: 41.2, kalaBala: 184.6, chestaBala: 52.3, naisargikaBala: 34.3, drikBala: 71.0, totalVirupas: 631.8, totalRupas: 10.53, requiredRupas: 6.5, ratio: 1.62, isStrong: true, ishtaPhala: 42.1, kashtaPhala: 14.5, strengthRank: 1 },
      { planet: 'Saturn', sthanaBala: 214.0, digBala: 32.5, kalaBala: 112.0, chestaBala: 54.0, naisargikaBala: 8.6, drikBala: 31.9, totalVirupas: 453.0, totalRupas: 7.55, requiredRupas: 5.0, ratio: 1.51, isStrong: true, ishtaPhala: 38.4, kashtaPhala: 16.2, strengthRank: 2 },
      { planet: 'Venus', sthanaBala: 205.2, digBala: 28.4, kalaBala: 96.5, chestaBala: 58.2, naisargikaBala: 42.9, drikBala: 14.0, totalVirupas: 445.2, totalRupas: 7.42, requiredRupas: 5.5, ratio: 1.35, isStrong: true, ishtaPhala: 44.0, kashtaPhala: 11.8, strengthRank: 3 },
      { planet: 'Moon', sthanaBala: 188.0, digBala: 34.0, kalaBala: 118.4, chestaBala: 30.2, naisargikaBala: 51.4, drikBala: 13.6, totalVirupas: 435.6, totalRupas: 7.26, requiredRupas: 6.0, ratio: 1.21, isStrong: true, ishtaPhala: 33.6, kashtaPhala: 19.2, strengthRank: 4 },
      { planet: 'Mercury', sthanaBala: 212.5, digBala: 29.8, kalaBala: 148.0, chestaBala: 41.5, naisargikaBala: 25.7, drikBala: 21.3, totalVirupas: 478.8, totalRupas: 7.98, requiredRupas: 7.0, ratio: 1.14, isStrong: true, ishtaPhala: 31.2, kashtaPhala: 22.0, strengthRank: 5 },
      { planet: 'Sun', sthanaBala: 174.0, digBala: 36.2, kalaBala: 102.4, chestaBala: 30.0, naisargikaBala: 60.0, drikBala: 10.8, totalVirupas: 413.4, totalRupas: 6.89, requiredRupas: 6.5, ratio: 1.06, isStrong: true, ishtaPhala: 26.8, kashtaPhala: 25.4, strengthRank: 6 },
      { planet: 'Mars', sthanaBala: 118.2, digBala: 24.5, kalaBala: 76.8, chestaBala: 29.4, naisargikaBala: 17.1, drikBala: 7.0, totalVirupas: 273.0, totalRupas: 4.55, requiredRupas: 5.0, ratio: 0.91, isStrong: false, ishtaPhala: 14.2, kashtaPhala: 38.6, strengthRank: 7 },
    ],
    strongestPlanet: 'Jupiter',
    weakestPlanet: 'Mars',
  },
  panchang: {
    vara: 'Tuesday (Mangalvara)',
    tithi: { number: 20, name: 'Krishna Panchami', paksha: 'Krishna' },
    yoga: { number: 12, name: 'Shukla' },
    karana: 'Kaulava',
    moonSign: 'Gemini',
    sunSign: 'Scorpio',
    nakshatra: 'Punarvasu',
    pada: 1,
    avakhada: {
      varna: 'Vaishya',
      vashya: 'Dwipada (Human)',
      yoni: 'Marjara (Cat)',
      gana: 'Deva',
      nadi: 'Adi (Vata)',
      tatva: 'Air (Vayu)',
      paya: 'Silver',
      yunja: 'Purva',
      hansak: 'Vayu',
      namakshar: 'Ke',
    },
  },
  conditions: [
    { planet: 'Sun', sign: 'Scorpio', house: 7, dignity: 'Friendly', isRetrograde: false, isCombust: false, isVargottama: false, baladiAvastha: 'Kumara (Youth)', jagradadiAvastha: 'Jagrat (Awake)', aspectsHouses: [1], conjunctWith: ['Jupiter'] },
    { planet: 'Moon', sign: 'Gemini', house: 2, dignity: 'Neutral', isRetrograde: false, isCombust: false, isVargottama: false, baladiAvastha: 'Vriddha (Elder)', jagradadiAvastha: 'Swapna (Dreaming)', aspectsHouses: [8], conjunctWith: [] },
    { planet: 'Mars', sign: 'Cancer', house: 3, dignity: 'Debilitated', isRetrograde: false, isCombust: false, isVargottama: false, baladiAvastha: 'Yuva (Adult)', jagradadiAvastha: 'Swapna (Dreaming)', aspectsHouses: [6, 9, 10], conjunctWith: [] },
    { planet: 'Mercury', sign: 'Libra', house: 6, dignity: 'Friendly', isRetrograde: false, isCombust: false, isVargottama: false, baladiAvastha: 'Yuva (Adult)', jagradadiAvastha: 'Jagrat (Awake)', aspectsHouses: [12], conjunctWith: ['Venus', 'Rahu'] },
    { planet: 'Jupiter', sign: 'Scorpio', house: 7, dignity: 'Friendly', isRetrograde: false, isCombust: false, isVargottama: false, baladiAvastha: 'Kumara (Youth)', jagradadiAvastha: 'Jagrat (Awake)', aspectsHouses: [11, 1, 3], conjunctWith: ['Sun'] },
    { planet: 'Venus', sign: 'Libra', house: 6, dignity: 'Swakshetra (Own Sign)', isRetrograde: true, isCombust: false, isVargottama: false, baladiAvastha: 'Yuva (Adult)', jagradadiAvastha: 'Jagrat (Awake)', aspectsHouses: [12], conjunctWith: ['Mercury', 'Rahu'] },
    { planet: 'Saturn', sign: 'Aquarius', house: 10, dignity: 'Moolatrikona', isRetrograde: false, isCombust: false, isVargottama: false, baladiAvastha: 'Kumara (Youth)', jagradadiAvastha: 'Jagrat (Awake)', aspectsHouses: [12, 4, 7], conjunctWith: [] },
    { planet: 'Rahu', sign: 'Libra', house: 6, dignity: 'Neutral', isRetrograde: true, isCombust: false, isVargottama: false, baladiAvastha: 'Yuva (Adult)', jagradadiAvastha: 'Swapna (Dreaming)', aspectsHouses: [10, 12, 2], conjunctWith: ['Venus', 'Mercury'] },
    { planet: 'Ketu', sign: 'Aries', house: 12, dignity: 'Neutral', isRetrograde: true, isCombust: false, isVargottama: false, baladiAvastha: 'Yuva (Adult)', jagradadiAvastha: 'Swapna (Dreaming)', aspectsHouses: [4, 6, 8], conjunctWith: [] },
  ],
  yogas: [
    { name: 'Shasha Mahapurusha Yoga', category: 'Pancha Mahapurusha', planets: ['Saturn'], summary: 'Yogakaraka Saturn occupies Aquarius (Moolatrikona) in the 10th Kendra house, reinforcing career authority and endurance.' },
    { name: 'Raja Yoga (Venus + Mercury)', category: 'Raja Yoga', planets: ['Venus', 'Mercury'], summary: 'Ascendant lord Venus conjoins 5th-lord Mercury in Libra (House 6), linking creative intelligence with service execution.' },
  ],
  lalKitab: {
    planets: [
      { planet: 'Sun', house: 7, sign: 'Scorpio', pakkaGhar: [1], karakaOf: 'Father, Soul, Authority', exaltedHouses: [1], debilitatedHouses: [7], status: 'Mixed', isSleeping: false, notes: 'Active with Jupiter in H7' },
      { planet: 'Moon', house: 2, sign: 'Gemini', pakkaGhar: [4], karakaOf: 'Mother, Mind, Wealth', exaltedHouses: [2], debilitatedHouses: [8], status: 'Benefic', isSleeping: false, notes: 'In exalted house H2' },
      { planet: 'Mars', house: 3, sign: 'Cancer', pakkaGhar: [3, 8], karakaOf: 'Courage, Siblings, Land', exaltedHouses: [10], debilitatedHouses: [4], status: 'Benefic', isSleeping: false, notes: 'In Pakka Ghar (H3)' },
      { planet: 'Mercury', house: 6, sign: 'Libra', pakkaGhar: [7], karakaOf: 'Intellect, Speech, Trade', exaltedHouses: [6], debilitatedHouses: [12], status: 'Benefic', isSleeping: false, notes: 'In exalted house H6' },
      { planet: 'Jupiter', house: 7, sign: 'Scorpio', pakkaGhar: [2, 5, 9, 11, 12], karakaOf: 'Wisdom, Dharma, Children', exaltedHouses: [4], debilitatedHouses: [10], status: 'Mixed', isSleeping: false, notes: 'Conjoined Sun in H7' },
      { planet: 'Venus', house: 6, sign: 'Libra', pakkaGhar: [7], karakaOf: 'Spouse, Luxury, Beauty', exaltedHouses: [12], debilitatedHouses: [6], status: 'Mixed', isSleeping: false, notes: 'Own sign in Rashi; requires balanced routine' },
      { planet: 'Saturn', house: 10, sign: 'Aquarius', pakkaGhar: [8, 10], karakaOf: 'Justice, Career, Endurance', exaltedHouses: [7], debilitatedHouses: [1], status: 'Benefic', isSleeping: false, notes: 'In Pakka Ghar (H10)' },
      { planet: 'Rahu', house: 6, sign: 'Libra', pakkaGhar: [12], karakaOf: 'Diplomacy, Ambition', exaltedHouses: [3, 6], debilitatedHouses: [8, 9, 12], status: 'Benefic', isSleeping: false, notes: 'Strong competitive resilience in H6' },
      { planet: 'Ketu', house: 12, sign: 'Aries', pakkaGhar: [6], karakaOf: 'Intuition, Liberation', exaltedHouses: [9, 12], debilitatedHouses: [3, 6], status: 'Benefic', isSleeping: false, notes: 'In exalted house H12' },
    ],
    isAndhiKundli: false,
    isDharmiTewa: false,
    sleepingHouses: [4, 5, 8, 9, 11],
    karmicDebts: [
      { name: 'Pitr Rina (Ancestral Debt)', indicator: 'Mercury or Rahu in House 6 / Venus aspecting 12th', active: false },
      { name: 'Self / Swarup Rina', indicator: 'Saturn in 10th Moolatrikona', active: false },
    ],
    varshaphal: {
      runningAge: 32,
      cycleYear: 8,
      placements: [
        { natalHouse: 1, annualHouse: 1, planets: [] },
        { natalHouse: 2, annualHouse: 4, planets: ['Moon'] },
        { natalHouse: 3, annualHouse: 6, planets: ['Mars'] },
        { natalHouse: 6, annualHouse: 12, planets: ['Venus', 'Mercury', 'Rahu'] },
        { natalHouse: 7, annualHouse: 2, planets: ['Sun', 'Jupiter'] },
        { natalHouse: 10, annualHouse: 10, planets: ['Saturn'] },
        { natalHouse: 12, annualHouse: 8, planets: ['Ketu'] },
      ],
    },
  },
};

export function getPreviewChartJson(profileId: string): CompiledChartJson {
  if (profileId === 'preview-prof-2') {
    return PREVIEW_PRIYA_CHART_JSON;
  }
  return PREVIEW_CHART_JSON;
}

