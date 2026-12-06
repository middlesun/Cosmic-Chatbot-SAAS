import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Compass, Eye, EyeOff, Layers, Sparkles, Star } from 'lucide-react';
import AnalyticalDataGrid, { type AnalyticalGridColumn } from '../AnalyticalDataGrid';
import AnalyticalKundliPanel from '../AnalyticalKundliPanel';
import AvailabilityStateBadge from '../AvailabilityStateBadge';
import { useIntelligence } from '../IntelligenceContext';
import { CI_BAR_TOKENS, CI_SEMANTIC_PILLS } from '../intelligenceDesignTokens';
import { ComparativeMatrixArchetype } from '../PageArchetypeShells';
import { AdaptiveSplitHeader } from '../ui/AdaptiveSplitHeader';
import { ModuleTabBar } from '../ui/ModuleTabBar';
import { SlidingSegmentedControl } from '../ui/SlidingSegmentedControl';
import {
  formatShortSign,
  type ChartIntelligencePillarId,
  type ChartIntelligenceViewId,
  type IntelligenceViewDef,
  type PanelRenderContext,
} from '../intelligenceTypes';
import {
  asArr,
  asNum,
  asRec,
  boundPlanetFromRef,
  CategoryQuickTabs,
  getFoundationsTabs,
  getSignMeta,
  GRAHA_SYMBOLS,
  humanize,
  JyotishTerm,
  PanelContextBar,
  ZODIAC_SIGNS,
  type AnyRec,
} from './sharedHelpers';

export interface SignsNakshatrasWorkspaceProps {
  destination?: IntelligenceViewDef;
  data: AnyRec;
  panelContext?: PanelRenderContext;
  onInspectEntity: (ref: string) => void;
  onNavigateView: (pillar: ChartIntelligencePillarId, view: ChartIntelligenceViewId) => void;
}

const CANONICAL_NAKSHATRAS = [
  'Ashwini',
  'Bharani',
  'Krittika',
  'Rohini',
  'Mrigashirsha',
  'Ardra',
  'Punarvasu',
  'Pushya',
  'Ashlesha',
  'Magha',
  'Purva Phalguni',
  'Uttara Phalguni',
  'Hasta',
  'Chitra',
  'Swati',
  'Vishakha',
  'Anuradha',
  'Jyeshtha',
  'Moola',
  'Purva Ashadha',
  'Uttara Ashadha',
  'Shravana',
  'Dhanishtha',
  'Shatabhisha',
  'Purva Bhadrapada',
  'Uttara Bhadrapada',
  'Revati',
] as const;

const NAKSHATRA_ALIASES: Record<string, string> = {
  aswini: 'ashwini',
  mrigashira: 'mrigashirsha',
  mrigasira: 'mrigashirsha',
  ardhra: 'ardra',
  pushyami: 'pushya',
  aslesha: 'ashlesha',
  makha: 'magha',
  pubba: 'purvaphalguni',
  uttara: 'uttaraphalguni',
  chitta: 'chitra',
  visakha: 'vishakha',
  jyestha: 'jyeshtha',
  mula: 'moola',
  poorvashadha: 'purvaashadha',
  purvashadha: 'purvaashadha',
  uttarashada: 'uttaraashadha',
  uttarashadha: 'uttaraashadha',
  sravana: 'shravana',
  dhanishta: 'dhanishtha',
  satabhisha: 'shatabhisha',
  shatataraka: 'shatabhisha',
  purvabhadra: 'purvabhadrapada',
  poorvabhadrapada: 'purvabhadrapada',
  uttarabhadra: 'uttarabhadrapada',
};

function normalizeNakshatraKey(raw: string): string {
  const compact = raw.toLowerCase().replace(/[^a-z]/g, '');
  return NAKSHATRA_ALIASES[compact] || compact;
}

const NAKSHATRA_INDEX_BY_KEY = new Map<string, number>(
  CANONICAL_NAKSHATRAS.map((name, idx) => [normalizeNakshatraKey(name), idx])
);

function getNakshatraIndex(raw: unknown): number {
  const str = String(raw || '').trim();
  if (!str || str === '—') return -1;
  const idx = NAKSHATRA_INDEX_BY_KEY.get(normalizeNakshatraKey(str));
  return idx === undefined ? -1 : idx;
}

interface TaraMeta {
  num: number;
  name: string;
  polarity: 'baseline' | 'supportive' | 'caution';
  polarityLabel: string;
  cue: string;
  pillCls: string;
}

const NAVATARA_CYCLE: readonly TaraMeta[] = [
  {
    num: 1,
    name: 'Janma',
    polarity: 'baseline',
    polarityLabel: 'Baseline Anchor',
    cue: 'Core identity & heightened sensitivity',
    pillCls: CI_SEMANTIC_PILLS.neutral,
  },
  {
    num: 2,
    name: 'Sampat',
    polarity: 'supportive',
    polarityLabel: 'Supportive',
    cue: 'Resource flow & constructive build',
    pillCls: CI_SEMANTIC_PILLS.supportive,
  },
  {
    num: 3,
    name: 'Vipat',
    polarity: 'caution',
    polarityLabel: 'Caution',
    cue: 'Friction testing pacing & judgment',
    pillCls: CI_SEMANTIC_PILLS.constrained,
  },
  {
    num: 4,
    name: 'Kshema',
    polarity: 'supportive',
    polarityLabel: 'Supportive',
    cue: 'Well-being, recovery & steadiness',
    pillCls: CI_SEMANTIC_PILLS.supportive,
  },
  {
    num: 5,
    name: 'Pratyak',
    polarity: 'caution',
    polarityLabel: 'Caution',
    cue: 'Resistance prompting structural review',
    pillCls: CI_SEMANTIC_PILLS.constrained,
  },
  {
    num: 6,
    name: 'Sadhaka',
    polarity: 'supportive',
    polarityLabel: 'Supportive',
    cue: 'Focused execution & skill mastery',
    pillCls: CI_SEMANTIC_PILLS.supportive,
  },
  {
    num: 7,
    name: 'Vadha',
    polarity: 'caution',
    polarityLabel: 'High Caution',
    cue: 'Acute strain; demands deliberate restraint',
    pillCls: CI_SEMANTIC_PILLS.constrained,
  },
  {
    num: 8,
    name: 'Mitra',
    polarity: 'supportive',
    polarityLabel: 'Supportive',
    cue: 'Cooperative alignment & ease',
    pillCls: CI_SEMANTIC_PILLS.supportive,
  },
  {
    num: 9,
    name: 'Ati Mitra',
    polarity: 'supportive',
    polarityLabel: 'Supportive',
    cue: 'Deep affinity & effortless support',
    pillCls: CI_SEMANTIC_PILLS.supportive,
  },
];

const ELEMENT_FILL: Record<string, string> = {
  Fire: 'bg-[#9E4438]',
  Earth: 'bg-[#B8965A]',
  Air: 'bg-[#2D6A4F]',
  Water: 'bg-[#46637A]',
};

const MODALITY_FILL: Record<string, string> = {
  Movable: 'bg-[#25221E]',
  Fixed: 'bg-[#B8965A]',
  Dual: 'bg-[#2D6A4F]',
};

const TRIPARTITE_GOALS = [
  {
    id: 'Dharma',
    subtitle: 'Purpose & Direction',
    element: 'Fire',
    houses: [1, 5, 9],
    fillCls: 'bg-[#9E4438]',
  },
  {
    id: 'Artha',
    subtitle: 'Resources & Craft',
    element: 'Earth',
    houses: [2, 6, 10],
    fillCls: 'bg-[#B8965A]',
  },
  {
    id: 'Kama',
    subtitle: 'Exchange & Aspiration',
    element: 'Air',
    houses: [3, 7, 11],
    fillCls: 'bg-[#2D6A4F]',
  },
  {
    id: 'Moksha',
    subtitle: 'Depth & Integration',
    element: 'Water',
    houses: [4, 8, 12],
    fillCls: 'bg-[#46637A]',
  },
] as const;

function isWaterSign(sign: string): boolean {
  return ['Cancer', 'Scorpio', 'Pisces'].includes(sign);
}
function isFireSign(sign: string): boolean {
  return ['Aries', 'Leo', 'Sagittarius'].includes(sign);
}

export const SignsNakshatrasWorkspace: React.FC<SignsNakshatrasWorkspaceProps> = ({
  destination,
  data,
  panelContext,
  onInspectEntity,
  onNavigateView,
}) => {
  const activeDestId = destination?.id || 'sign-occupancy-governance';
  const {
    activeProfileId,
    targetDate,
    getCachedSlice,
    loadSlice,
    houseFrame,
    isLabMode,
  } = useIntelligence();

  const boundPlanet = boundPlanetFromRef(panelContext?.boundEntityRef);
  const [filterCleared, setFilterCleared] = useState(false);

  const filterSyncKey = `${activeProfileId || ''}|${targetDate}|${houseFrame}|${panelContext?.panelId || ''}|${boundPlanet || ''}`;
  useEffect(() => {
    setFilterCleared(false);
  }, [filterSyncKey]);

  const prefersBoundaryInitial =
    activeDestId === 'degree-boundary-analysis' ||
    destination?.presetLens === 'boundary' ||
    panelContext?.presetLens === 'boundary' ||
    (typeof window !== 'undefined' &&
      (window.location.search.includes('sub=degrees') ||
        window.location.pathname.includes('degree-boundary-analysis')));

  const [triplicityMode, setTriplicityMode] = useState<'rashi' | 'bhava'>('rashi');
  const [navataraFilter, setNavataraFilter] = useState<'all' | 'supportive' | 'caution'>('all');
  const [boundaryFilter, setBoundaryFilter] = useState<'all' | 'flagged' | 'clear'>('all');
  const [nakSubTab, setNakSubTab] = useState<'nakshatras' | 'degrees'>(
    prefersBoundaryInitial ? 'degrees' : 'nakshatras'
  );
  const [showSignKundli, setShowSignKundli] = useState(false);

  useEffect(() => {
    if (
      activeDestId === 'degree-boundary-analysis' ||
      destination?.presetLens === 'boundary' ||
      panelContext?.presetLens === 'boundary'
    ) {
      setNakSubTab('degrees');
    }
  }, [activeDestId, destination?.presetLens, panelContext?.presetLens]);

  const isNakshatraOrDegreeView =
    activeDestId === 'nakshatra-distribution' || activeDestId === 'degree-boundary-analysis';
  const isBoundaryView =
    activeDestId === 'degree-boundary-analysis' ||
    (isNakshatraOrDegreeView && nakSubTab === 'degrees');

  useEffect(() => {
    if (!getCachedSlice('planets')) {
      void loadSlice('planets');
    }
    if (destination?.sliceKey !== 'ascendant' && !getCachedSlice('ascendant')) {
      void loadSlice('ascendant');
    }
    if (destination?.sliceKey !== 'vargas' && !getCachedSlice('vargas')) {
      void loadSlice('vargas');
    }
    if (!getCachedSlice('structural')) {
      void loadSlice('structural');
    }
    if (!getCachedSlice('dependability')) {
      void loadSlice('dependability');
    }
  }, [destination?.sliceKey, getCachedSlice, loadSlice]);

  const planetsData = asRec(getCachedSlice('planets')?.data);
  const structuralData = asRec(getCachedSlice('structural')?.data);
  const depData = asRec(getCachedSlice('dependability')?.data);
  const vargasData =
    destination?.sliceKey === 'vargas' ? data : asRec(getCachedSlice('vargas')?.data);
  const ascData =
    destination?.sliceKey === 'ascendant' ? data : asRec(getCachedSlice('ascendant')?.data);

  const placementRows = useMemo(() => {
    const classical = asArr(planetsData.classicalPlanets);
    const nodes = asArr(planetsData.lunarNodes);
    const stellarDeps = asArr(asRec(planetsData.relationalSummary).stellarDependencies);
    const ascRec = asRec(ascData.ascendant);

    const stellarByPlanet = new Map<string, AnyRec>();
    for (const s of stellarDeps) {
      if (s.planet) stellarByPlanet.set(String(s.planet), s);
    }

    const rows: AnyRec[] = [];

    if (ascRec.sign) {
      const deg = asNum(ascRec.degreeInSign);
      rows.push({
        entityRef: 'ascendant:Ascendant',
        name: 'Ascendant (Lagna)',
        shortName: 'Lagna',
        kind: 'anchor',
        sign: String(ascRec.sign),
        degreeInSign: deg,
        dms: String(ascRec.dms || '—'),
        nakshatra: String(ascRec.nakshatra || '—'),
        pada: ascRec.pada ?? '—',
        nakshatraLord: String(ascRec.nakshatraLord || '—'),
        kpSubLord: String(ascRec.subLord || '—'),
        house: 1,
        dignity: 'Structural Anchor',
        isGandanta: false,
        avastha: '—',
      });
    }

    for (const p of [...classical, ...nodes]) {
      const name = String(p.planet || '');
      if (!name) continue;
      const pos = asRec(p.positions);
      const op = asRec(p.operating);
      const st = stellarByPlanet.get(name);
      rows.push({
        entityRef: String(p.entityRef || `planet:${name}`),
        name,
        shortName: name,
        kind: String(p.kind || 'classical_planet'),
        sign: String(pos.sign || st?.sign || '—'),
        degreeInSign: asNum(pos.degreeInSign),
        dms: String(pos.dms || '—'),
        nakshatra: String(pos.nakshatra || st?.nakshatra || '—'),
        pada: pos.pada ?? st?.pada ?? '—',
        nakshatraLord: String(pos.nakshatraLord || st?.nakshatraLord || '—'),
        kpSubLord: String(pos.kpSubLord || st?.kpSubLord || '—'),
        house: pos.activeFrameHouse ?? pos.d1House ?? st?.house ?? null,
        dignity: String(pos.d1Dignity || (p.kind === 'lunar_node' ? 'Lunar Node' : 'Neutral')),
        isGandanta: Boolean(pos.isGandanta),
        avastha: String(op.baladiAvastha || '—'),
      });
    }

    // Fallback to D1 division inside vargas slice while planets slice hydrates
    if (rows.length <= 1) {
      const divisions = asArr(vargasData.divisions);
      const d1 = divisions.find((d) => String(d.division).toUpperCase() === 'D1');
      for (const pl of asArr(d1?.placements)) {
        const name = String(pl.name || pl.planet || '');
        if (!name || rows.some((r) => r.name === name)) continue;
        rows.push({
          entityRef: `planet:${name}`,
          name,
          shortName: name,
          kind: name === 'Rahu' || name === 'Ketu' ? 'lunar_node' : 'classical_planet',
          sign: String(pl.sign || '—'),
          degreeInSign: asNum(pl.degree ?? pl.degreeInSign),
          dms: String(pl.dms || '—'),
          nakshatra: String(pl.nakshatra || '—'),
          pada: pl.pada ?? '—',
          nakshatraLord: String(pl.nakshatraLord || '—'),
          kpSubLord: String(pl.subLord || '—'),
          house: pl.house ?? null,
          dignity: String(pl.dignity || '—'),
          isGandanta: false,
          avastha: '—',
        });
      }
    }

    return rows;
  }, [
    ascData.ascendant,
    planetsData.classicalPlanets,
    planetsData.lunarNodes,
    planetsData.relationalSummary,
    vargasData.divisions,
  ]);

  interface BoundaryAuditRow extends AnyRec {
    entityRef: string;
    name: string;
    shortName: string;
    sign: string;
    degreeInSign: number | null;
    dms: string;
    nakshatra: string;
    pada: string | number;
    nearestEdge: number | null;
    nearestSide: string | null;
    sandhiFlag: boolean;
    gandantaZone: boolean;
    depMargin: number | null;
    depBound: number | null;
    depBoundaryLabel: string | null;
    status: string;
  }

  const boundaryAuditRows = useMemo<BoundaryAuditRow[]>(() => {
    const rawMap = asRec(depData.boundarySensitivityMap);
    const mapPayload = asRec(rawMap.boundarySensitivityMap);
    const depEntries = asArr(mapPayload.entries ?? rawMap.entries ?? rawMap.scenarios);
    const depByEntity = new Map<string, AnyRec>();
    for (const entry of depEntries) {
      const key = String(entry.entityId || entry.subject || '').toLowerCase();
      if (key) depByEntity.set(key, entry);
    }

    return placementRows.map((row) => {
      const deg = asNum(row.degreeInSign);
      const sign = String(row.sign || '—');
      const distLow = deg !== null ? deg : null;
      const distHigh = deg !== null ? 30 - deg : null;
      const nearestEdge =
        distLow !== null && distHigh !== null ? Math.min(distLow, distHigh) : null;
      const nearestSide =
        distLow !== null && distHigh !== null ? (distLow <= distHigh ? 'start' : 'end') : null;
      const sandhiFlag = nearestEdge !== null && nearestEdge < 1.5;
      const gandantaZone =
        Boolean(row.isGandanta) ||
        (deg !== null &&
          ((isWaterSign(sign) && deg >= 26.67) || (isFireSign(sign) && deg <= 3.33)));

      const depMatch =
        depByEntity.get(String(row.entityRef).toLowerCase()) ||
        depByEntity.get(String(row.shortName).toLowerCase());
      const depMargin = asNum(depMatch?.boundaryMarginDeg);
      const depBound = asNum(depMatch?.uncertaintyBoundDeg);

      return {
        ...row,
        entityRef: String(row.entityRef || `planet:${String(row.shortName || row.name || '')}`),
        name: String(row.name || row.shortName || 'Body'),
        shortName: String(row.shortName || row.name || 'Body'),
        sign,
        degreeInSign: deg,
        dms: String(row.dms || '—'),
        nakshatra: String(row.nakshatra || '—'),
        pada: (row.pada as string | number) ?? '—',
        nearestEdge,
        nearestSide,
        sandhiFlag,
        gandantaZone,
        depMargin,
        depBound,
        depBoundaryLabel: depMatch?.boundaryLabel ? String(depMatch.boundaryLabel) : null,
        status: gandantaZone
          ? 'gandanta_junction'
          : sandhiFlag
          ? 'rashi_sandhi'
          : nearestEdge !== null && nearestEdge < 3.5
          ? 'caution_zone'
          : 'clear_interior',
      };
    });
  }, [depData.boundarySensitivityMap, placementRows]);

  const sortedByTightestBoundary = useMemo(() => {
    return [...boundaryAuditRows].sort((a, b) => {
      const da = asNum(a.nearestEdge) ?? 99;
      const db = asNum(b.nearestEdge) ?? 99;
      return da - db;
    });
  }, [boundaryAuditRows]);

  const sensitiveBoundaryCount = useMemo(
    () => boundaryAuditRows.filter((r) => r.sandhiFlag || r.gandantaZone).length,
    [boundaryAuditRows]
  );

  const watchOrFlaggedCount = useMemo(
    () =>
      boundaryAuditRows.filter(
        (r) => r.gandantaZone || r.sandhiFlag || r.status === 'caution_zone'
      ).length,
    [boundaryAuditRows]
  );

  const panelContextBar = (
    <PanelContextBar
      panelContext={panelContext}
      currentEntityRef={boundPlanet ? `planet:${boundPlanet}` : undefined}
      filterDescription={boundPlanet ? `${boundPlanet} Placements` : null}
      filterCleared={filterCleared}
      onToggleClearFilter={boundPlanet ? () => setFilterCleared((prev) => !prev) : undefined}
    />
  );

  const quickNav = (
    <CategoryQuickTabs
      items={getFoundationsTabs(isLabMode)}
      activeViewId={isNakshatraOrDegreeView ? 'nakshatra-distribution' : activeDestId}
      onNavigateView={onNavigateView}
    />
  );

  const nakDegreeSubBar = (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <ModuleTabBar
        items={[
          { id: 'nakshatras', label: 'Nakshatras, Padas & Navatara' },
          {
            id: 'degrees',
            label: 'Degrees, Sandhi & Gandanta',
            badge: sensitiveBoundaryCount > 0 ? sensitiveBoundaryCount : undefined,
          },
        ]}
        activeId={nakSubTab}
        onChange={(id) => setNakSubTab(id as 'nakshatras' | 'degrees')}
        size="sm"
        variant="oat-bar"
        shape="pill"
        ariaLabel="Switch Nakshatra vs Degree and Boundary sub-view"
      />
    </div>
  );

  // Visual 0°–30° Sandhi / Gandanta Boundary Sensitivity Strip
  const renderBoundarySensitivityStrip = (maxItems?: number, allowFilter = false) => {
    const boundFiltered =
      !filterCleared && boundPlanet
        ? sortedByTightestBoundary.filter(
            (r) => String(r.shortName || r.name).toLowerCase() === boundPlanet.toLowerCase()
          )
        : sortedByTightestBoundary;
    const baseItems = maxItems
      ? boundFiltered.slice(0, maxItems)
      : boundFiltered;

    const items = allowFilter
      ? baseItems.filter((row) => {
          if (boundaryFilter === 'flagged') {
            return row.gandantaZone || row.sandhiFlag || row.status === 'caution_zone';
          }
          if (boundaryFilter === 'clear') {
            return row.status === 'clear_interior';
          }
          return true;
        })
      : baseItems;

    return (
      <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-4 text-xs">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center gap-2">
              <Compass className="h-4 w-4 text-[#B8965A] shrink-0" />
              <h3 className="ci-display text-[17px] font-semibold text-[#3D3830]">
                <JyotishTerm term="Sandhi">Sandhi</JyotishTerm> &amp;{' '}
                <JyotishTerm term="Gandanta">Gandanta</JyotishTerm> Boundary Sensitivity Strip
              </h3>
            </div>
            <p className="text-[#8B8275] leading-relaxed">
              Sign-edge margins across the{' '}
              <span className="ci-num tabular-nums text-[#3D3830]">00°00′–30°00′</span> Rashi arc.
              Shaded edge zones mark Rashi Sandhi (
              <span className="ci-num tabular-nums">&lt;1.50°</span>) and Water–Fire Gandanta
              junctions (<span className="ci-num tabular-nums">3.33°</span>).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 leading-tight text-[11px] font-semibold ci-num tabular-nums whitespace-nowrap shrink-0 ${
                sensitiveBoundaryCount > 0
                  ? CI_SEMANTIC_PILLS.constrained
                  : CI_SEMANTIC_PILLS.supportive
              }`}
            >
              {sensitiveBoundaryCount} edge {sensitiveBoundaryCount === 1 ? 'flag' : 'flags'}
            </span>
            {allowFilter && (
              <SlidingSegmentedControl
                size="sm"
                variant="oat-bar"
                shape="pill"
                layout="scroll"
                ariaLabel="Filter boundary sensitivity"
                activeId={boundaryFilter}
                onChange={(id) => setBoundaryFilter(id as 'all' | 'flagged' | 'clear')}
                items={[
                  { id: 'all', label: 'All', badge: sortedByTightestBoundary.length },
                  { id: 'flagged', label: 'Edge Watch', badge: watchOrFlaggedCount },
                  {
                    id: 'clear',
                    label: 'Clear',
                    badge: sortedByTightestBoundary.length - watchOrFlaggedCount,
                  },
                ]}
              />
            )}
            {maxItems && (
              <button
                type="button"
                onClick={() => {
                  setNakSubTab('degrees');
                  if (!isNakshatraOrDegreeView) {
                    onNavigateView('foundations', 'nakshatra-distribution');
                  }
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-[#DED6C8] bg-[#F7F4EE] px-3 py-1.5 text-[11px] font-bold text-[#3D3830] hover:border-[#B8965A] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>Full Degree Audit</span>
                <ArrowUpRight className="h-3 w-3 text-[#8B6D34]" />
              </button>
            )}
          </div>
        </div>

        <div className="space-y-2">
          {items.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#DED6C8] bg-[#F7F4EE]/60 px-4 py-5 text-center text-[#8B8275]">
              No bodies match this boundary filter.
            </div>
          ) : (
            items.map((row) => {
              const deg = asNum(row.degreeInSign);
              const pct = deg !== null ? Math.max(1.5, Math.min(98.5, (deg / 30) * 100)) : 50;
              const edge = asNum(row.nearestEdge);
              const isAlert = row.gandantaZone || row.sandhiFlag;
              const isCaution = !isAlert && edge !== null && edge < 3.5;
              const markerColor = isAlert
                ? 'bg-[#9E4438]'
                : isCaution
                ? 'bg-[#B8965A]'
                : 'bg-[#2D6A4F]';
              const statusText = row.gandantaZone
                ? 'Gandanta Zone'
                : row.sandhiFlag
                ? 'Rashi Sandhi'
                : isCaution
                ? 'Near Edge'
                : 'Clear Interior';
              const statusPillCls = isAlert
                ? CI_SEMANTIC_PILLS.constrained
                : isCaution
                ? CI_SEMANTIC_PILLS.mixed
                : CI_SEMANTIC_PILLS.supportive;

              return (
                <button
                  key={String(row.entityRef)}
                  type="button"
                  onClick={() => onInspectEntity(String(row.entityRef))}
                  className="w-full rounded-2xl border border-[#DED6C8]/85 bg-[#F7F4EE]/75 px-3.5 py-2.5 text-left hover:border-[#B8965A] transition-colors cursor-pointer"
                >
                  <div className="ci-cq-boundary-row items-center gap-2.5">
                    <div className="ci-cq-boundary-left">
                      <span className="font-bold text-[#3D3830] truncate">
                        {GRAHA_SYMBOLS[String(row.shortName)] || ''} {String(row.shortName)}
                      </span>
                      <span className="ci-num tabular-nums text-[11px] text-[#5C5449] shrink-0">
                        {formatShortSign(row.sign)} {String(row.dms)}
                      </span>
                    </div>

                    {/* 0°–30° Visual Arc Strip */}
                    <div className="relative h-4 flex items-center">
                      <div className={`relative w-full ${CI_BAR_TOKENS.trackCls}`}>
                        <div
                          className={`absolute inset-y-0 left-0 ${
                            isFireSign(String(row.sign))
                              ? 'bg-[#9E4438]/22 w-[11.1%]'
                              : 'bg-[#B8965A]/25 w-[5%]'
                          }`}
                        />
                        <div
                          className={`absolute inset-y-0 right-0 ${
                            isWaterSign(String(row.sign))
                              ? 'bg-[#9E4438]/22 w-[11.1%]'
                              : 'bg-[#B8965A]/25 w-[5%]'
                          }`}
                        />
                      </div>
                      {deg !== null && (
                        <span
                          className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-3.5 w-3.5 rounded-full border-2 border-[#FDFBF7] shadow-[0_1px_2px_rgba(61,56,48,0.06)] ${markerColor}`}
                          style={{ left: `${pct}%` }}
                        />
                      )}
                    </div>

                    <div className="ci-cq-boundary-right">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 leading-tight text-[10.5px] font-semibold whitespace-nowrap shrink-0 ${statusPillCls}`}
                      >
                        {statusText}
                      </span>
                      <span className="ci-num tabular-nums text-[11px] font-semibold text-[#3D3830] min-w-[42px] text-right">
                        {edge !== null ? `${edge.toFixed(2)}°` : '—'}
                      </span>
                      <ArrowUpRight className="h-3 w-3 text-[#8B6D34]" />
                    </div>
                  </div>
                  {row.depBoundaryLabel && row.depMargin !== null && (
                    <p className="mt-1 text-[10.5px] text-[#8B8275] ci-num tabular-nums">
                      {row.depBoundaryLabel} · effective margin {row.depMargin.toFixed(2)}°
                      {row.depBound !== null ? ` (±${row.depBound.toFixed(2)}° uncertainty)` : ''}
                    </p>
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>
    );
  };

  // ── 3. DEGREE & BOUNDARY ANALYSIS ────────────────────────────────────────────
  if (isBoundaryView) {
    const boundaryDistances = asArr(asRec(ascData.positionalCondition).boundaryDistances);

    const cols: AnalyticalGridColumn<AnyRec>[] = [
      {
        key: 'name',
        label: 'Body / Point',
        sticky: true,
        sortValue: (r) => String(r.name),
        render: (r) => (
          <span className="font-medium text-[#3D3830]">
            {GRAHA_SYMBOLS[String(r.shortName)] || ''} {String(r.name)}
          </span>
        ),
      },
      {
        key: 'sign',
        label: 'Rashi & Degree',
        sortValue: (r) => asNum(r.degreeInSign),
        render: (r) => (
          <span className="ci-num tabular-nums text-[#3D3830]">
            {formatShortSign(r.sign)} {String(r.dms)}
          </span>
        ),
      },
      {
        key: 'nakshatra',
        label: 'Nakshatra · Pada',
        render: (r) => (
          <span>
            {String(r.nakshatra)} ·{' '}
            <span className="ci-num tabular-nums">P{String(r.pada)}</span>
          </span>
        ),
      },
      {
        key: 'edge',
        label: 'Nearest Sign Edge',
        align: 'right',
        numeric: true,
        sortValue: (r) => asNum(r.nearestEdge),
        render: (r) => {
          const e = asNum(r.nearestEdge);
          if (e === null) return '—';
          return (
            <span
              className={`ci-num tabular-nums font-semibold ${
                e < 1.5 ? 'text-[#9E4438]' : e < 3.5 ? 'text-[#8B6D34]' : 'text-[#2D6A4F]'
              }`}
            >
              {e.toFixed(2)}°
            </span>
          );
        },
      },
      {
        key: 'zone',
        label: 'Boundary Status',
        sortValue: (r) => String(r.status),
        render: (r) => {
          if (r.gandantaZone) {
            return (
              <AvailabilityStateBadge
                state="provisional"
                label="Gandanta Watch"
                compact
              />
            );
          }
          if (r.sandhiFlag) {
            return (
              <AvailabilityStateBadge
                state="provisional"
                label="Rashi Sandhi (<1.5°)"
                compact
              />
            );
          }
          if (r.status === 'caution_zone') {
            return (
              <span
                className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10.5px] font-medium ${CI_SEMANTIC_PILLS.mixed}`}
              >
                Near Sign Edge
              </span>
            );
          }
          return (
            <span
              className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10.5px] font-medium ${CI_SEMANTIC_PILLS.supportive}`}
            >
              Clear Interior
            </span>
          );
        },
      },
    ];

    return (
      <div className="ci-cq min-w-0 space-y-5">
        {quickNav}
        {nakDegreeSubBar}
        {panelContextBar}
        <ComparativeMatrixArchetype
          metadata={[
            { label: 'Bodies Audited', value: String(boundaryAuditRows.length), mono: true },
            {
              label: 'Sandhi / Gandanta Flags',
              value: String(sensitiveBoundaryCount),
              mono: true,
              tone: sensitiveBoundaryCount > 0 ? 'mixed' : 'support',
            },
            {
              label: 'Tightest Edge Margin',
              value:
                sortedByTightestBoundary[0]?.nearestEdge !== null &&
                sortedByTightestBoundary[0]?.nearestEdge !== undefined
                  ? `${Number(sortedByTightestBoundary[0].nearestEdge).toFixed(2)}° (${String(
                      sortedByTightestBoundary[0].shortName
                    )})`
                  : '—',
              mono: true,
            },
          ]}
        >
          {renderBoundarySensitivityStrip(undefined, true)}

          <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Compass className="h-4 w-4 text-[#B8965A]" />
                <h3 className="ci-display text-[17px] font-semibold text-[#3D3830]">
                  Ascendant Cusp &amp; Junction Margins
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onInspectEntity('ascendant:Ascendant')}
                className="inline-flex items-center gap-1 rounded-xl border border-[#DED6C8] bg-[#F7F4EE] px-2.5 py-1 text-[11px] font-bold text-[#3D3830] hover:border-[#B8965A] transition-colors cursor-pointer"
              >
                <span>Inspect Lagna Lineage</span>
                <ArrowUpRight className="h-3 w-3 text-[#8B6D34]" />
              </button>
            </div>
            {boundaryDistances.length === 0 ? (
              <p className="text-[#8B8275]">
                Ascendant boundary distance profile verified clear of immediate cusp transitions.
              </p>
            ) : (
              <div className="ci-cq-grid-4 gap-3">
                {boundaryDistances.map((bd, idx) => {
                  const dist = asNum(bd.nearestBoundaryDistanceDeg);
                  const margin = asNum(bd.boundaryMarginDeg);
                  const isWatch = dist !== null && dist < 1.5;
                  const isNear = !isWatch && dist !== null && dist < 3.5;
                  const safetyPct = dist !== null ? Math.min(100, Math.max(6, (dist / 15) * 100)) : 50;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => onInspectEntity('ascendant:Ascendant')}
                      className="rounded-2xl border border-[#DED6C8]/80 bg-[#F7F4EE] p-3.5 hover:border-[#B8965A] transition-colors cursor-pointer space-y-2 text-left flex flex-col justify-between"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-bold text-[#3D3830] capitalize leading-snug">
                          {humanize(bd.boundaryKind)}
                        </p>
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold shrink-0 ${
                            isWatch
                              ? CI_SEMANTIC_PILLS.constrained
                              : isNear
                              ? CI_SEMANTIC_PILLS.mixed
                              : CI_SEMANTIC_PILLS.supportive
                          }`}
                        >
                          {isWatch ? 'Sensitive' : isNear ? 'Watch' : 'Clear'}
                        </span>
                      </div>
                      <p
                        className={`ci-num tabular-nums text-base font-bold ${
                          isWatch
                            ? 'text-[#9E4438]'
                            : isNear
                            ? 'text-[#8B6D34]'
                            : 'text-[#2D6A4F]'
                        }`}
                      >
                        {dist !== null ? `${dist.toFixed(2)}°` : '—'}
                      </p>
                      <div className={CI_BAR_TOKENS.trackCls}>
                        <div
                          className={`h-full rounded-full ${
                            isWatch
                              ? CI_BAR_TOKENS.fillConstrainedCls
                              : isNear
                              ? CI_BAR_TOKENS.fillModerateCls
                              : CI_BAR_TOKENS.fillStrongCls
                          }`}
                          style={{ width: `${safetyPct}%` }}
                        />
                      </div>
                      <p className="ci-num tabular-nums text-[11px] text-[#8B8275]">
                        {margin !== null
                          ? `Effective Margin: ${margin.toFixed(2)}°`
                          : humanize(bd.stabilityAssessment)}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <AnalyticalDataGrid
            rows={sortedByTightestBoundary}
            columns={cols}
            getRowKey={(r) => String(r.entityRef)}
            onRowClick={(r) => onInspectEntity(String(r.entityRef))}
            caption="Sorted by tightest sign-edge margin. Click any row to inspect full boundary sensitivity and positional lineage."
          />
        </ComparativeMatrixArchetype>
      </div>
    );
  }

  // ── 2. NAKSHATRA DISTRIBUTION ────────────────────────────────────────────────
  if (isNakshatraOrDegreeView) {
    const moonRow = placementRows.find((r) => r.name === 'Moon');
    const moonNakshatraIdx = moonRow ? getNakshatraIndex(moonRow.nakshatra) : -1;

    const byLord = new Map<string, AnyRec[]>();
    const byPada = new Map<number, AnyRec[]>([
      [1, []],
      [2, []],
      [3, []],
      [4, []],
    ]);
    for (const r of placementRows) {
      const lord = String(r.nakshatraLord || 'Unknown');
      const list = byLord.get(lord) || [];
      list.push(r);
      byLord.set(lord, list);
      const padaNum = asNum(r.pada);
      if (padaNum && byPada.has(padaNum)) {
        byPada.get(padaNum)!.push(r);
      }
    }

    interface NavataraRow extends AnyRec {
      entityRef: string;
      name: string;
      shortName: string;
      nakshatra: string;
      pada: string | number;
      nakIndex: number;
      offset: number | null;
      paryaya: number | null;
      tara: TaraMeta | null;
    }

    const navataraRows: NavataraRow[] = placementRows.map((row) => {
      const idx = getNakshatraIndex(row.nakshatra);
      const base = {
        ...row,
        entityRef: String(row.entityRef || `planet:${String(row.shortName || row.name || '')}`),
        name: String(row.name || row.shortName || 'Body'),
        shortName: String(row.shortName || row.name || 'Body'),
        nakshatra: String(row.nakshatra || '—'),
        pada: (row.pada as string | number) ?? '—',
      };
      if (moonNakshatraIdx < 0 || idx < 0) {
        return {
          ...base,
          nakIndex: idx,
          offset: null,
          paryaya: null,
          tara: null,
        };
      }
      const offset = (idx - moonNakshatraIdx + 27) % 27;
      const taraIdx = offset % 9;
      const paryaya = Math.floor(offset / 9) + 1;
      return {
        ...base,
        nakIndex: idx,
        offset,
        paryaya,
        tara: NAVATARA_CYCLE[taraIdx],
      };
    });

    const supportiveTaraCount = navataraRows.filter((r) => r.tara?.polarity === 'supportive').length;
    const cautionTaraCount = navataraRows.filter((r) => r.tara?.polarity === 'caution').length;

    const filteredNavataraRows = navataraRows.filter((r) => {
      if (navataraFilter === 'supportive') return r.tara?.polarity === 'supportive';
      if (navataraFilter === 'caution') return r.tara?.polarity === 'caution';
      return true;
    });

    const padaDescriptions: Record<number, { title: string; cue: string; fillCls: string }> = {
      1: { title: 'Dharma', cue: 'Initiative & Identity', fillCls: 'bg-[#9E4438]' },
      2: { title: 'Artha', cue: 'Material Anchoring', fillCls: 'bg-[#B8965A]' },
      3: { title: 'Kama', cue: 'Curiosity & Exchange', fillCls: 'bg-[#2D6A4F]' },
      4: { title: 'Moksha', cue: 'Depth & Synthesis', fillCls: 'bg-[#25221E]' },
    };

    const nakCols: AnalyticalGridColumn<AnyRec>[] = [
      {
        key: 'name',
        label: 'Body / Point',
        sticky: true,
        sortValue: (r) => String(r.name),
        render: (r) => (
          <span className="font-medium text-[#3D3830]">
            {GRAHA_SYMBOLS[String(r.shortName)] || ''} {String(r.name)}
          </span>
        ),
      },
      {
        key: 'nakshatra',
        label: 'Nakshatra',
        sortValue: (r) => String(r.nakshatra),
        render: (r) => (
          <span className="font-medium text-[#3D3830]">{String(r.nakshatra || '—')}</span>
        ),
      },
      {
        key: 'pada',
        label: 'Pada',
        align: 'right',
        numeric: true,
        sortValue: (r) => Number(r.pada ?? 0),
        render: (r) => <span className="ci-num tabular-nums">P{String(r.pada ?? '—')}</span>,
      },
      {
        key: 'nakLord',
        label: 'Nakshatra Lord',
        sortValue: (r) => String(r.nakshatraLord),
        render: (r) => String(r.nakshatraLord || '—'),
      },
      {
        key: 'kpSub',
        label: 'KP Sub-Lord',
        sortValue: (r) => String(r.kpSubLord),
        render: (r) => String(r.kpSubLord || '—'),
      },
      {
        key: 'signHouse',
        label: 'Rashi & House',
        render: (r) => (
          <span className="ci-num tabular-nums text-[#8B8275]">
            {formatShortSign(r.sign)} · H{String(r.house ?? '—')} ({String(r.dms)})
          </span>
        ),
      },
    ];

    return (
      <div className="ci-cq min-w-0 space-y-5">
        {quickNav}
        {nakDegreeSubBar}
        {panelContextBar}

        {moonRow && (
          <section className="rounded-3xl bg-gradient-to-br from-[#25221E] to-[#2F2B26] border border-[#3D3830]/20 ci-cq-card-pad text-[#F4EFE6] space-y-4">
            <AdaptiveSplitHeader
              align="start"
              eyebrow={
                <span className="text-[11px] uppercase tracking-[0.09em] text-[#B8965A] font-semibold">
                  <JyotishTerm term="Nakshatra">Janma Nakshatra</JyotishTerm> · Lunar Mansion &amp;
                  Vimshottari Anchor
                </span>
              }
              title={
                <h2 className="ci-display ci-cq-text-hero font-semibold leading-tight text-[#F4EFE6]">
                  {String(moonRow.nakshatra)} · Pada {String(moonRow.pada)}
                </h2>
              }
              subtitle={
                <span className="ci-num tabular-nums text-xs text-[#F4EFE6]/75">
                  Moon in {String(moonRow.sign)} ({String(moonRow.dms)})
                  {moonNakshatraIdx >= 0 ? ` · Mansion #${moonNakshatraIdx + 1} of 27` : ''}
                </span>
              }
              actions={
                <button
                  type="button"
                  onClick={() => onInspectEntity('planet:Moon')}
                  className="whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 rounded-xl border border-[#B8965A]/50 bg-[#332E28]/80 px-3.5 py-2 text-xs font-bold text-[#F4EFE6] hover:bg-[#332E28] hover:border-[#B8965A] transition-colors cursor-pointer"
                >
                  <span>Inspect Moon Lineage</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-[#B8965A]" />
                </button>
              }
            />

            <div className="ci-cq-grid-4-kpi gap-2.5 text-xs">
              <div className="rounded-xl border border-[#F4EFE6]/10 bg-[#332E28]/60 px-3 py-2">
                <p className="text-[10px] uppercase tracking-wider text-[#F4EFE6]/60">Star Lord</p>
                <p className="mt-0.5 font-semibold text-[#F4EFE6]">
                  {GRAHA_SYMBOLS[String(moonRow.nakshatraLord)] || ''} {String(moonRow.nakshatraLord)}
                </p>
              </div>
              <div className="rounded-xl border border-[#F4EFE6]/10 bg-[#332E28]/60 px-3 py-2">
                <p className="text-[10px] uppercase tracking-wider text-[#F4EFE6]/60">KP Sub-Lord</p>
                <p className="mt-0.5 font-semibold text-[#F4EFE6]">
                  {GRAHA_SYMBOLS[String(moonRow.kpSubLord)] || ''} {String(moonRow.kpSubLord)}
                </p>
              </div>
              <div className="rounded-xl border border-[#F4EFE6]/10 bg-[#332E28]/60 px-3 py-2">
                <p className="text-[10px] uppercase tracking-wider text-[#F4EFE6]/60">
                  Supportive Taras
                </p>
                <p className="mt-0.5 font-semibold ci-num tabular-nums text-[#8FD1AE]">
                  {supportiveTaraCount} bodies
                </p>
              </div>
              <div className="rounded-xl border border-[#F4EFE6]/10 bg-[#332E28]/60 px-3 py-2">
                <p className="text-[10px] uppercase tracking-wider text-[#F4EFE6]/60">
                  Caution Taras
                </p>
                <p className="mt-0.5 font-semibold ci-num tabular-nums text-[#E6A49B]">
                  {cautionTaraCount} bodies
                </p>
              </div>
            </div>
          </section>
        )}

        {/* Navatara / Tarabala Cycle relative to Moon */}
        <section className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-4 text-xs">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1 min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#B8965A] shrink-0" />
                <h3 className="ci-display text-[17px] font-semibold text-[#3D3830]">
                  Navatara &amp; Tarabala Resonance (Relative to Moon)
                </h3>
              </div>
              <p className="text-[#8B8275] leading-relaxed">
                Nine-star cyclic classification counted from Moon&apos;s{' '}
                <strong className="font-medium text-[#3D3830]">
                  {moonRow ? String(moonRow.nakshatra) : 'Janma Nakshatra'}
                </strong>{' '}
                across the 3 Paryaya cycles (Stars 1–9, 10–18, 19–27).
              </p>
            </div>
            {moonNakshatraIdx >= 0 && (
              <SlidingSegmentedControl
                size="sm"
                variant="oat-bar"
                shape="pill"
                layout="scroll"
                ariaLabel="Filter Navatara resonance"
                activeId={navataraFilter}
                onChange={(id) => setNavataraFilter(id as 'all' | 'supportive' | 'caution')}
                items={[
                  { id: 'all', label: 'All Bodies', badge: navataraRows.length },
                  { id: 'supportive', label: 'Supportive', badge: supportiveTaraCount },
                  { id: 'caution', label: 'Caution', badge: cautionTaraCount },
                ]}
              />
            )}
          </div>

          {moonNakshatraIdx < 0 ? (
            <div className="rounded-2xl border border-[#DED6C8] bg-[#F7F4EE] p-4 text-[#8B8275]">
              Moon&apos;s Nakshatra index is not yet resolved; Navatara cycle calculations will
              appear once planetary positions finish loading.
            </div>
          ) : (
            <>
              <div className="flex flex-wrap gap-1.5 pb-1">
                {NAVATARA_CYCLE.map((t) => (
                  <span
                    key={t.num}
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 leading-tight text-[10.5px] font-medium whitespace-nowrap ${t.pillCls}`}
                  >
                    <span className="ci-num tabular-nums font-semibold">{t.num}.</span>
                    <span>{t.name}</span>
                  </span>
                ))}
              </div>

              <div className="ci-cq-grid-3 gap-3">
                {filteredNavataraRows.map((row) => (
                  <button
                    key={String(row.entityRef)}
                    type="button"
                    onClick={() => onInspectEntity(String(row.entityRef))}
                    className="rounded-2xl border border-[#DED6C8]/85 bg-[#F7F4EE]/80 p-3.5 text-left hover:border-[#B8965A] transition-colors cursor-pointer space-y-2 flex flex-col justify-between"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-bold text-[#3D3830] truncate">
                          {GRAHA_SYMBOLS[String(row.shortName)] || ''} {String(row.name)}
                        </p>
                        <p className="text-[11px] text-[#8B8275] truncate">
                          {String(row.nakshatra)} ·{' '}
                          <span className="ci-num tabular-nums">P{String(row.pada)}</span>
                        </p>
                      </div>
                      {row.tara ? (
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10.5px] font-semibold shrink-0 ${row.tara.pillCls}`}
                        >
                          {row.tara.polarityLabel}
                        </span>
                      ) : (
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10.5px] font-semibold shrink-0 ${CI_SEMANTIC_PILLS.neutral}`}
                        >
                          Unresolved
                        </span>
                      )}
                    </div>

                    {row.tara && (
                      <div className="space-y-1 pt-1 border-t border-[#DED6C8]/60">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-[#3D3830]">
                            <span className="ci-num tabular-nums text-[#8B6D34]">
                              Tara {row.tara.num}
                            </span>{' '}
                            · {row.tara.name}
                          </span>
                          <span className="ci-num tabular-nums text-[10.5px] text-[#8B8275]">
                            Paryaya {row.paryaya} (#{(row.offset ?? 0) + 1})
                          </span>
                        </div>
                        <p className="text-[11px] text-[#5C5449] leading-snug">{row.tara.cue}</p>
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </>
          )}
        </section>

        <AnalyticalDataGrid
          rows={placementRows}
          columns={nakCols}
          getRowKey={(r) => String(r.entityRef)}
          onRowClick={(r) => onInspectEntity(String(r.entityRef))}
          caption="Click any row to inspect planetary Nakshatra lordship and KP Sub-Lord transmission."
        />

        {/* Pada Quarter Distribution */}
        <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="ci-display text-[17px] font-semibold text-[#3D3830]">
              Navamsa Pada Quarter Distribution (P1–P4)
            </h3>
            <span className="ci-num tabular-nums text-[11px] text-[#8B8275]">
              {placementRows.length} bodies mapped
            </span>
          </div>
          <div className="ci-cq-grid-4 gap-3">
            {([1, 2, 3, 4] as const).map((pNum) => {
              const members = byPada.get(pNum) || [];
              const pct =
                placementRows.length > 0
                  ? Math.round((members.length / placementRows.length) * 100)
                  : 0;
              const desc = padaDescriptions[pNum];
              return (
                <div
                  key={pNum}
                  className="rounded-2xl border border-[#DED6C8]/80 bg-[#F7F4EE] p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#3D3830]">
                      Pada {pNum} · {desc.title}
                    </span>
                    <span className="ci-num tabular-nums text-[11px] font-semibold text-[#8B6D34]">
                      {members.length} ({pct}%)
                    </span>
                  </div>
                  <div className={CI_BAR_TOKENS.trackCls}>
                    <div
                      className={`h-full rounded-full ${desc.fillCls}`}
                      style={{ width: `${Math.max(members.length > 0 ? 8 : 0, pct)}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-[#8B8275]">{desc.cue}</p>
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {members.length === 0 ? (
                      <span className="text-[11px] text-[#8B8275]">None</span>
                    ) : (
                      members.map((m) => (
                        <button
                          key={String(m.entityRef)}
                          type="button"
                          onClick={() => onInspectEntity(String(m.entityRef))}
                          className="rounded-lg border border-[#DED6C8] bg-[#FDFBF7] px-2 py-0.5 text-[11px] font-bold text-[#3D3830] hover:border-[#B8965A] transition-colors cursor-pointer"
                        >
                          {String(m.shortName)}
                        </button>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Star className="h-4 w-4 text-[#B8965A]" />
              <h3 className="ci-display text-[17px] font-semibold text-[#3D3830]">
                Stellar Lord Clusterings
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigateView('structure', 'dispositor-networks')}
              className="inline-flex items-center gap-1 text-xs font-bold text-[#8B6D34] hover:text-[#3D3830] transition-colors cursor-pointer"
            >
              <span>Inspect Dispositor &amp; KP Sub-Lord Chains</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="ci-cq-grid-3 gap-3">
            {Array.from(byLord.entries())
              .filter(([lord]) => lord && lord !== 'Unknown' && lord !== '—')
              .map(([lord, members]) => (
                <div
                  key={lord}
                  className="rounded-2xl border border-[#DED6C8]/80 bg-[#F7F4EE] p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onInspectEntity(`planet:${lord}`)}
                      className="font-bold text-[#3D3830] hover:text-[#8B6D34] transition-colors min-w-0 truncate text-left cursor-pointer"
                    >
                      {GRAHA_SYMBOLS[lord] || ''} {lord} Star Rule ↗
                    </button>
                    <span className="ci-num tabular-nums text-[11px] font-semibold text-[#8B6D34] whitespace-nowrap shrink-0">
                      {members.length} {members.length === 1 ? 'body' : 'bodies'}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {members.map((m) => (
                      <button
                        key={String(m.entityRef)}
                        type="button"
                        onClick={() => onInspectEntity(String(m.entityRef))}
                        className="rounded-lg border border-[#DED6C8] bg-[#FDFBF7] px-2 py-0.5 text-[11px] font-bold text-[#3D3830] hover:border-[#B8965A] transition-colors cursor-pointer"
                      >
                        {String(m.shortName)} ({String(m.nakshatra)})
                      </button>
                    ))}
                  </div>
                </div>
              ))}
          </div>
        </div>
      </div>
    );
  }

  // ── 1. SIGN OCCUPANCY & GOVERNANCE ───────────────────────────────────────────
  const elements = ['Fire', 'Earth', 'Air', 'Water'] as const;
  const modalities = ['Movable', 'Fixed', 'Dual'] as const;

  const elementCounts = elements.map((el) => {
    const members = placementRows.filter((r) => getSignMeta(r.sign)?.element === el);
    return { label: el, members };
  });
  const modalityCounts = modalities.map((mod) => {
    const members = placementRows.filter((r) => getSignMeta(r.sign)?.modality === mod);
    return { label: mod, members };
  });

  const maxElementCount = Math.max(1, ...elementCounts.map((e) => e.members.length));
  const maxModalityCount = Math.max(1, ...modalityCounts.map((m) => m.members.length));

  const dominantElement = [...elementCounts].sort((a, b) => b.members.length - a.members.length)[0];
  const dominantModality = [...modalityCounts].sort((a, b) => b.members.length - a.members.length)[0];

  // Merge structural.chartStructureProfile with deterministic placement fallback
  const sp = asRec(structuralData.chartStructureProfile);
  const ang = asRec(sp.angularity);
  const hemi = asRec(sp.hemispheres);
  const sect = asRec(sp.sect);
  const kendraRec = asRec(ang.kendra);
  const panaparaRec = asRec(ang.panapara);
  const apoklimaRec = asRec(ang.apoklima);
  const eastRec = asRec(hemi.easternH10ToH3);
  const westRec = asRec(hemi.westernH4ToH9);
  const lowerRec = asRec(hemi.lowerHorizonH1ToH6);
  const upperRec = asRec(hemi.upperHorizonH7ToH12);

  const classicalRows = placementRows.filter((r) => r.kind !== 'anchor');
  const fallbackKendra = classicalRows
    .filter((r) => [1, 4, 7, 10].includes(Number(r.house)))
    .map((r) => String(r.shortName));
  const fallbackPanapara = classicalRows
    .filter((r) => [2, 5, 8, 11].includes(Number(r.house)))
    .map((r) => String(r.shortName));
  const fallbackApoklima = classicalRows
    .filter((r) => [3, 6, 9, 12].includes(Number(r.house)))
    .map((r) => String(r.shortName));

  const kendraPlanets =
    asArr<string>(kendraRec.planets).length > 0 ? asArr<string>(kendraRec.planets) : fallbackKendra;
  const panaparaPlanets =
    asArr<string>(panaparaRec.planets).length > 0
      ? asArr<string>(panaparaRec.planets)
      : fallbackPanapara;
  const apoklimaPlanets =
    asArr<string>(apoklimaRec.planets).length > 0
      ? asArr<string>(apoklimaRec.planets)
      : fallbackApoklima;

  const kendraCount = Number(kendraRec.count ?? ang.kendraCount ?? kendraPlanets.length);
  const panaparaCount = Number(panaparaRec.count ?? ang.panapharaCount ?? panaparaPlanets.length);
  const apoklimaCount = Number(apoklimaRec.count ?? ang.apoklimaCount ?? apoklimaPlanets.length);
  const totalAngularCount = Math.max(1, kendraCount + panaparaCount + apoklimaCount);

  const eastCount = Number(
    eastRec.count ??
      hemi.easternCount ??
      classicalRows.filter((r) => [10, 11, 12, 1, 2, 3].includes(Number(r.house))).length
  );
  const westCount = Number(
    westRec.count ??
      hemi.westernCount ??
      classicalRows.filter((r) => [4, 5, 6, 7, 8, 9].includes(Number(r.house))).length
  );
  const lowerCount = Number(
    lowerRec.count ??
      hemi.northernCount ??
      classicalRows.filter((r) => Number(r.house) >= 1 && Number(r.house) <= 6).length
  );
  const upperCount = Number(
    upperRec.count ??
      hemi.southernCount ??
      classicalRows.filter((r) => Number(r.house) >= 7 && Number(r.house) <= 12).length
  );

  const sunRow = placementRows.find((r) => r.shortName === 'Sun');
  const sunHouseNum = asNum(sect.sunHouse ?? sunRow?.house);
  const computedSect =
    sect.chartSect ||
    (sunHouseNum !== null ? (sunHouseNum >= 7 ? 'diurnal_day_chart' : 'nocturnal_night_chart') : 'evaluated');
  const diurnalPlanets =
    asArr<string>(sect.diurnalPlanets).length > 0
      ? asArr<string>(sect.diurnalPlanets)
      : ['Sun', 'Jupiter', 'Saturn'];
  const nocturnalPlanets =
    asArr<string>(sect.nocturnalPlanets).length > 0
      ? asArr<string>(sect.nocturnalPlanets)
      : ['Moon', 'Venus', 'Mars'];

  const triplicityRows = TRIPARTITE_GOALS.map((goal) => {
    const members =
      triplicityMode === 'rashi'
        ? placementRows.filter((r) => getSignMeta(r.sign)?.element === goal.element)
        : classicalRows.filter((r) => (goal.houses as readonly number[]).includes(Number(r.house)));
    const denom = triplicityMode === 'rashi' ? placementRows.length : classicalRows.length;
    const pct = denom > 0 ? Math.round((members.length / denom) * 100) : 0;
    return {
      ...goal,
      members,
      denom,
      pct,
    };
  });

  const renderProportionStatus = (count: number, maxInGroup: number) => {
    if (count === 0) {
      return (
        <span
          className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium ${CI_SEMANTIC_PILLS.neutral}`}
        >
          Unoccupied
        </span>
      );
    }
    if (count === maxInGroup && count >= 3) {
      return (
        <span
          className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium ${CI_SEMANTIC_PILLS.supportive}`}
        >
          Primary Focus
        </span>
      );
    }
    return (
      <span
        className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium ${CI_SEMANTIC_PILLS.mixed}`}
      >
        Active
      </span>
    );
  };

  return (
    <div className="ci-cq min-w-0 space-y-5">
      {quickNav}
      {panelContextBar}

      {/* Warm Obsidian Signs & Temperament Hero */}
      <section className="rounded-3xl bg-gradient-to-br from-[#25221E] to-[#2F2B26] border border-[#3D3830]/20 ci-cq-card-pad text-[#F4EFE6] space-y-4">
        <AdaptiveSplitHeader
          align="start"
          eyebrow={
            <span className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#B8965A]">
              Rashi Architecture · Elements, Modalities &amp; Governance
            </span>
          }
          title={
            <h2 className="ci-display ci-cq-text-hero font-semibold text-[#F4EFE6] leading-tight">
              Sidereal Sign &amp; Temperament Distribution
            </h2>
          }
          subtitle={
            <span className="text-xs text-[#F4EFE6]/75">
              Evaluates natal emphasis across the four Tattvas, three Gunas, Purushartha triplicities, angularity quadrants, and twelve Rashi lordships.
            </span>
          }
          actions={
            <button
              type="button"
              onClick={() => setShowSignKundli((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#B8965A]/50 bg-[#332E28]/80 px-3.5 py-2 text-xs font-bold text-[#F4EFE6] hover:bg-[#332E28] hover:border-[#B8965A] transition-colors cursor-pointer shrink-0 whitespace-nowrap"
            >
              {showSignKundli ? (
                <>
                  <EyeOff className="h-3.5 w-3.5 text-[#B8965A]" />
                  <span>Hide Chart Reference</span>
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5 text-[#B8965A]" />
                  <span>Show Chart Reference</span>
                </>
              )}
            </button>
          }
        />

        <div className="ci-cq-grid-4-kpi gap-2.5 text-xs">
          <div className="rounded-xl border border-[#F4EFE6]/10 bg-[#332E28]/60 px-3 py-2">
            <p className="text-[10px] uppercase tracking-wider text-[#F4EFE6]/60">Dominant Tattva</p>
            <p className="mt-0.5 font-semibold text-[#F4EFE6]">
              {dominantElement ? dominantElement.label : '—'}{' '}
              <span className="ci-num tabular-nums text-[#B8965A]">
                ({dominantElement?.members.length ?? 0})
              </span>
            </p>
          </div>
          <div className="rounded-xl border border-[#F4EFE6]/10 bg-[#332E28]/60 px-3 py-2">
            <p className="text-[10px] uppercase tracking-wider text-[#F4EFE6]/60">
              Dominant Modality
            </p>
            <p className="mt-0.5 font-semibold text-[#F4EFE6]">
              {dominantModality ? dominantModality.label : '—'}{' '}
              <span className="ci-num tabular-nums text-[#B8965A]">
                ({dominantModality?.members.length ?? 0})
              </span>
            </p>
          </div>
          <div className="rounded-xl border border-[#F4EFE6]/10 bg-[#332E28]/60 px-3 py-2">
            <p className="text-[10px] uppercase tracking-wider text-[#F4EFE6]/60">Chart Sect</p>
            <p className="mt-0.5 font-semibold text-[#F4EFE6] capitalize">
              {String(computedSect).includes('diurnal')
                ? 'Diurnal (Day)'
                : String(computedSect).includes('nocturnal')
                ? 'Nocturnal (Night)'
                : humanize(computedSect)}
            </p>
          </div>
          <div className="rounded-xl border border-[#F4EFE6]/10 bg-[#332E28]/60 px-3 py-2">
            <p className="text-[10px] uppercase tracking-wider text-[#F4EFE6]/60">Edge Flags</p>
            <p className="mt-0.5 font-semibold ci-num tabular-nums text-[#F4EFE6]">
              {sensitiveBoundaryCount} / {placementRows.length}
            </p>
          </div>
        </div>
      </section>

      {houseFrame !== 'whole_sign' && (
        <div className="rounded-2xl border border-[#DED6C8] bg-[#F1ECE3]/70 px-4 py-2.5 text-xs text-[#5C5449]">
          <strong className="text-[#3D3830]">Sign-Frame Canonical:</strong> Sidereal Rashis,
          planetary degrees, Nakshatra padas, and 12-sign lords remain Rashi-canonical, while house
          placements (H1–H12) and hemisphere counts reflect the active {humanize(houseFrame)} frame.
        </div>
      )}

      {showSignKundli && (
        <AnalyticalKundliPanel
          title="Natal Sign & Planet Occupancy Lens"
          initialLens="standard"
          allowedLenses={['standard', 'lordship-kendra', 'dispositors']}
          onInspectEntity={onInspectEntity}
        />
      )}

      {/* Comparative Vertical Columns + Detailed Elements & Modalities */}
      <div className="ci-cq-grid-2 gap-4 text-xs">
        <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="ci-display text-[17px] font-semibold text-[#3D3830]">
              Elemental Balance (Tattva Distribution)
            </h3>
            <span className="ci-num tabular-nums text-[11px] text-[#8B8275]">
              {placementRows.length} bodies
            </span>
          </div>

          {/* Vertical Pillar Proportion Preview */}
          <div className="grid grid-cols-4 gap-2.5 rounded-2xl border border-[#DED6C8]/75 bg-[#F7F4EE]/80 p-3.5">
            {elementCounts.map((ec) => {
              const heightPct = Math.round((ec.members.length / maxElementCount) * 100);
              return (
                <div key={ec.label} className="flex flex-col items-center gap-1.5">
                  <span className="ci-num tabular-nums text-[11px] font-semibold text-[#3D3830]">
                    {ec.members.length}
                  </span>
                  <div className="h-16 w-full max-w-[34px] rounded-xl bg-[#ECE5D9] flex items-end overflow-hidden p-0.5">
                    <div
                      className={`w-full rounded-lg ${ELEMENT_FILL[ec.label] || 'bg-[#25221E]'}`}
                      style={{ height: `${Math.max(ec.members.length > 0 ? 18 : 0, heightPct)}%` }}
                    />
                  </div>
                  <span className="text-[11px] font-medium text-[#5C5449]">{ec.label}</span>
                </div>
              );
            })}
          </div>

          <div className="space-y-3">
            {elementCounts.map((ec) => {
              const pct =
                placementRows.length > 0
                  ? Math.round((ec.members.length / placementRows.length) * 100)
                  : 0;
              return (
                <div key={ec.label} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-semibold text-[#3D3830]">{ec.label}</span>
                      {renderProportionStatus(ec.members.length, maxElementCount)}
                    </div>
                    <span className="ci-num tabular-nums text-[#5C5449] whitespace-nowrap shrink-0">
                      {ec.members.length} / {placementRows.length} ({pct}%)
                    </span>
                  </div>
                  <div className={CI_BAR_TOKENS.trackCls}>
                    <div
                      className={`h-full rounded-full ${ELEMENT_FILL[ec.label] || 'bg-[#25221E]'}`}
                      style={{ width: `${Math.max(ec.members.length > 0 ? 6 : 0, pct)}%` }}
                    />
                  </div>
                  {ec.members.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {ec.members.map((m) => (
                        <button
                          key={String(m.entityRef)}
                          type="button"
                          onClick={() => onInspectEntity(String(m.entityRef))}
                          className="rounded-lg border border-[#DED6C8] bg-[#F7F4EE] px-2 py-0.5 text-[11px] font-bold text-[#3D3830] hover:border-[#B8965A] transition-colors cursor-pointer"
                        >
                          {String(m.shortName)} ({formatShortSign(m.sign)})
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="ci-display text-[17px] font-semibold text-[#3D3830]">
              Modality Distribution (Chara · Sthira · Dwiswabhava)
            </h3>
            <span className="ci-num tabular-nums text-[11px] text-[#8B8275]">
              {placementRows.length} bodies
            </span>
          </div>

          {/* Vertical Pillar Proportion Preview */}
          <div className="grid grid-cols-3 gap-3 rounded-2xl border border-[#DED6C8]/75 bg-[#F7F4EE]/80 p-3.5">
            {modalityCounts.map((mc) => {
              const heightPct = Math.round((mc.members.length / maxModalityCount) * 100);
              return (
                <div key={mc.label} className="flex flex-col items-center gap-1.5">
                  <span className="ci-num tabular-nums text-[11px] font-semibold text-[#3D3830]">
                    {mc.members.length}
                  </span>
                  <div className="h-16 w-full max-w-[38px] rounded-xl bg-[#ECE5D9] flex items-end overflow-hidden p-0.5">
                    <div
                      className={`w-full rounded-lg ${MODALITY_FILL[mc.label] || 'bg-[#25221E]'}`}
                      style={{ height: `${Math.max(mc.members.length > 0 ? 18 : 0, heightPct)}%` }}
                    />
                  </div>
                  <span className="text-[11px] font-medium text-[#5C5449]">{mc.label}</span>
                </div>
              );
            })}
          </div>

          <div className="space-y-3">
            {modalityCounts.map((mc) => {
              const pct =
                placementRows.length > 0
                  ? Math.round((mc.members.length / placementRows.length) * 100)
                  : 0;
              return (
                <div key={mc.label} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-semibold text-[#3D3830]">{mc.label}</span>
                      {renderProportionStatus(mc.members.length, maxModalityCount)}
                    </div>
                    <span className="ci-num tabular-nums text-[#5C5449] whitespace-nowrap shrink-0">
                      {mc.members.length} / {placementRows.length} ({pct}%)
                    </span>
                  </div>
                  <div className={CI_BAR_TOKENS.trackCls}>
                    <div
                      className={`h-full rounded-full ${MODALITY_FILL[mc.label] || 'bg-[#25221E]'}`}
                      style={{ width: `${Math.max(mc.members.length > 0 ? 6 : 0, pct)}%` }}
                    />
                  </div>
                  {mc.members.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {mc.members.map((m) => (
                        <button
                          key={String(m.entityRef)}
                          type="button"
                          onClick={() => onInspectEntity(String(m.entityRef))}
                          className="rounded-lg border border-[#DED6C8] bg-[#F7F4EE] px-2 py-0.5 text-[11px] font-bold text-[#3D3830] hover:border-[#B8965A] transition-colors cursor-pointer"
                        >
                          {String(m.shortName)} ({formatShortSign(m.sign)})
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Purushartha Triplicities (Dharma · Artha · Kama · Moksha) */}
      <section className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3.5 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-[#B8965A]" />
            <div>
              <h3 className="ci-display text-[17px] font-semibold text-[#3D3830]">
                Purushartha Triplicities (Dharma · Artha · Kama · Moksha)
              </h3>
              <p className="text-[11px] text-[#8B8275]">
                {triplicityMode === 'rashi'
                  ? 'Grouped by Rashi Trikona (Fire 1·5·9, Earth 2·6·10, Air 3·7·11, Water 4·8·12).'
                  : 'Grouped by Bhava Trikona (H1/5/9 Dharma, H2/6/10 Artha, H3/7/11 Kama, H4/8/12 Moksha).'}
              </p>
            </div>
          </div>
          <SlidingSegmentedControl
            size="sm"
            variant="oat-bar"
            shape="pill"
            layout="scroll"
            ariaLabel="Triplicity grouping mode"
            activeId={triplicityMode}
            onChange={(id) => setTriplicityMode(id as 'rashi' | 'bhava')}
            items={[
              { id: 'rashi', label: 'By Rashi Trikona' },
              { id: 'bhava', label: 'By Bhava Trikona' },
            ]}
          />
        </div>

        <div className="ci-cq-grid-4 gap-3">
          {triplicityRows.map((tr) => (
            <div
              key={tr.id}
              className="rounded-2xl border border-[#DED6C8]/80 bg-[#F7F4EE] p-3.5 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="font-semibold text-[#3D3830]">{tr.id} Trikona</p>
                  <p className="text-[10.5px] text-[#8B8275]">{tr.subtitle}</p>
                </div>
                <span className="ci-num tabular-nums text-[11px] font-semibold text-[#8B6D34]">
                  {tr.members.length}/{tr.denom}
                </span>
              </div>
              <div className={CI_BAR_TOKENS.trackCls}>
                <div
                  className={`h-full rounded-full ${tr.fillCls}`}
                  style={{ width: `${Math.max(tr.members.length > 0 ? 8 : 0, tr.pct)}%` }}
                />
              </div>
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {tr.members.length === 0 ? (
                  <span className="text-[11px] text-[#8B8275]">Unoccupied</span>
                ) : (
                  tr.members.map((m) => (
                    <button
                      key={String(m.entityRef)}
                      type="button"
                      onClick={() => onInspectEntity(String(m.entityRef))}
                      className="rounded-lg border border-[#DED6C8] bg-[#FDFBF7] px-2 py-0.5 text-[11px] font-bold text-[#3D3830] hover:border-[#B8965A] transition-colors cursor-pointer"
                    >
                      {String(m.shortName)}
                    </button>
                  ))
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Hemisphere, Angularity & Planetary Sect Balance */}
      <div className="ci-cq-grid-3 gap-4 text-xs">
        <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] uppercase tracking-[0.09em] text-[#8B6D34] font-semibold">
              Angular Emphasis
            </p>
            <button
              type="button"
              onClick={() => onNavigateView('foundations', 'ascendant-profile')}
              className="text-[11px] font-bold text-[#8B6D34] hover:text-[#3D3830] transition-colors cursor-pointer"
            >
              Ascendant Profile →
            </button>
          </div>
          <div className="space-y-2.5">
            {[
              {
                label: 'Kendra (1,4,7,10)',
                count: kendraCount,
                planets: kendraPlanets,
                fill: CI_BAR_TOKENS.fillStrongCls,
              },
              {
                label: 'Panapara (2,5,8,11)',
                count: panaparaCount,
                planets: panaparaPlanets,
                fill: CI_BAR_TOKENS.fillModerateCls,
              },
              {
                label: 'Apoklima (3,6,9,12)',
                count: apoklimaCount,
                planets: apoklimaPlanets,
                fill: CI_BAR_TOKENS.fillObsidianCls,
              },
            ].map((q) => {
              const pct = Math.round((q.count / totalAngularCount) * 100);
              return (
                <div key={q.label} className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#5C5449]">{q.label}</span>
                    <span className="ci-num tabular-nums font-semibold text-[#3D3830]">
                      {q.count} ({pct}%)
                    </span>
                  </div>
                  <div className={CI_BAR_TOKENS.trackCls}>
                    <div
                      className={`h-full rounded-full ${q.fill}`}
                      style={{ width: `${Math.max(q.count > 0 ? 8 : 0, pct)}%` }}
                    />
                  </div>
                  {q.planets.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      {q.planets.map((pl) => (
                        <button
                          key={pl}
                          type="button"
                          onClick={() => onInspectEntity(`planet:${pl}`)}
                          className="rounded-md border border-[#DED6C8] bg-[#F7F4EE] px-1.5 py-0.5 text-[10.5px] font-bold text-[#3D3830] hover:border-[#B8965A] transition-colors cursor-pointer"
                        >
                          {pl}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3">
          <p className="text-[11px] uppercase tracking-[0.09em] text-[#8B6D34] font-semibold">
            Hemisphere Distribution
          </p>
          <div className="space-y-3.5 ci-num tabular-nums">
            <div className="space-y-1.5">
              <div className="flex justify-between gap-2">
                <span className="font-sans text-[#5C5449]">
                  Eastern (H10–H3) / Western (H4–H9)
                </span>
                <strong className="text-[#3D3830]">
                  {eastCount} / {westCount}
                </strong>
              </div>
              <div className={`${CI_BAR_TOKENS.trackCls} flex`}>
                <div
                  className="h-full bg-[#2D6A4F]"
                  style={{
                    width: `${
                      eastCount + westCount > 0
                        ? Math.round((eastCount / (eastCount + westCount)) * 100)
                        : 50
                    }%`,
                  }}
                />
                <div
                  className="h-full bg-[#25221E]"
                  style={{
                    width: `${
                      eastCount + westCount > 0
                        ? 100 - Math.round((eastCount / (eastCount + westCount)) * 100)
                        : 50
                    }%`,
                  }}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between gap-2">
                <span className="font-sans text-[#5C5449]">
                  Lower (H1–H6) / Upper (H7–H12)
                </span>
                <strong className="text-[#3D3830]">
                  {lowerCount} / {upperCount}
                </strong>
              </div>
              <div className={`${CI_BAR_TOKENS.trackCls} flex`}>
                <div
                  className="h-full bg-[#B8965A]"
                  style={{
                    width: `${
                      lowerCount + upperCount > 0
                        ? Math.round((lowerCount / (lowerCount + upperCount)) * 100)
                        : 50
                    }%`,
                  }}
                />
                <div
                  className="h-full bg-[#46637A]"
                  style={{
                    width: `${
                      lowerCount + upperCount > 0
                        ? 100 - Math.round((lowerCount / (lowerCount + upperCount)) * 100)
                        : 50
                    }%`,
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] uppercase tracking-[0.09em] text-[#8B6D34] font-semibold">
              Planetary Sect Balance
            </p>
            <span
              className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10.5px] font-medium ${CI_SEMANTIC_PILLS.mixed}`}
            >
              Sun H{sunHouseNum !== null ? sunHouseNum : '—'}
            </span>
          </div>
          <p className="ci-display text-[17px] font-semibold text-[#3D3830] capitalize">
            {humanize(computedSect)}
          </p>
          <div className="space-y-2 pt-0.5">
            <div>
              <p className="text-[10.5px] uppercase tracking-wider text-[#8B8275] mb-1">
                Diurnal Alignment
              </p>
              <div className="flex flex-wrap gap-1">
                {diurnalPlanets.map((pl) => (
                  <button
                    key={pl}
                    type="button"
                    onClick={() => onInspectEntity(`planet:${pl}`)}
                    className="rounded-md border border-[#DED6C8] bg-[#F7F4EE] px-2 py-0.5 text-[11px] font-bold text-[#3D3830] hover:border-[#B8965A] transition-colors cursor-pointer"
                  >
                    {GRAHA_SYMBOLS[pl] || ''} {pl}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="text-[10.5px] uppercase tracking-wider text-[#8B8275] mb-1">
                Nocturnal Alignment
              </p>
              <div className="flex flex-wrap gap-1">
                {nocturnalPlanets.map((pl) => (
                  <button
                    key={pl}
                    type="button"
                    onClick={() => onInspectEntity(`planet:${pl}`)}
                    className="rounded-md border border-[#DED6C8] bg-[#F7F4EE] px-2 py-0.5 text-[11px] font-bold text-[#3D3830] hover:border-[#B8965A] transition-colors cursor-pointer"
                  >
                    {GRAHA_SYMBOLS[pl] || ''} {pl}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Sandhi / Gandanta Boundary Sensitivity Strip Summary */}
      {renderBoundarySensitivityStrip(4)}

      {/* 12-Rashi Governance Grid */}
      <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3.5 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="ci-display text-[17px] font-semibold text-[#3D3830]">
            Twelve Rashis — Sign Lords &amp; Natal Occupancy
          </h3>
          <span className="ci-num tabular-nums text-[11px] text-[#8B8275]">
            {
              ZODIAC_SIGNS.filter((sign) =>
                placementRows.some(
                  (r) => String(r.sign).toLowerCase() === sign.name.toLowerCase()
                )
              ).length
            }{' '}
            / 12 occupied
          </span>
        </div>
        <div className="ci-cq-grid-4 gap-3">
          {ZODIAC_SIGNS.map((sign) => {
            const occupants = placementRows.filter(
              (r) => String(r.sign).toLowerCase() === sign.name.toLowerCase()
            );
            return (
              <div
                key={sign.name}
                className={`rounded-2xl border p-3.5 space-y-2 ${
                  occupants.length > 0
                    ? 'border-[#B8965A]/45 bg-[#F7F4EE]'
                    : 'border-[#DED6C8] bg-[#FDFBF7]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="ci-display text-[15px] font-semibold text-[#3D3830] min-w-0 flex-1 truncate">
                    {sign.name}
                  </span>
                  <span
                    className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium whitespace-nowrap shrink-0 ${
                      occupants.length > 0
                        ? CI_SEMANTIC_PILLS.mixed
                        : CI_SEMANTIC_PILLS.neutral
                    }`}
                  >
                    {sign.element} · {sign.modality}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onInspectEntity(`planet:${sign.lord}`)}
                  className="text-[11px] font-bold text-[#8B6D34] hover:text-[#3D3830] transition-colors cursor-pointer"
                >
                  Lord: {GRAHA_SYMBOLS[sign.lord] || ''} {sign.lord} ↗
                </button>
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {occupants.length === 0 ? (
                    <span className="text-[11px] text-[#8B8275]">Unoccupied</span>
                  ) : (
                    occupants.map((occ) => (
                      <button
                        key={String(occ.entityRef)}
                        type="button"
                        onClick={() => onInspectEntity(String(occ.entityRef))}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#DED6C8] bg-[#FDFBF7] px-2 py-0.5 text-[11px] font-bold text-[#3D3830] hover:border-[#B8965A] transition-colors cursor-pointer"
                      >
                        <span>{String(occ.shortName)}</span>
                        <span className="ci-num tabular-nums text-[10px] text-[#8B8275]">
                          {String(occ.dms)}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default SignsNakshatrasWorkspace;
