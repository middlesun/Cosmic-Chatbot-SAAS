import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Layers, ShieldAlert } from 'lucide-react';
import AnalyticalDataGrid, { BlockedCellValue, type AnalyticalGridColumn } from '../AnalyticalDataGrid';
import AnalyticalKundliPanel from '../AnalyticalKundliPanel';
import AvailabilityStateBadge from '../AvailabilityStateBadge';
import BirthChartFullView from '../BirthChartFullView';
import DiscreteHeatMatrix, {
  type HeatMatrixBadge,
  type HeatMatrixBadgeLegendItem,
  type HeatMatrixCell,
} from '../DiscreteHeatMatrix';
import DualChannelComparator from '../DualChannelComparator';
import { useIntelligence } from '../IntelligenceContext';
import { ComparativeMatrixArchetype } from '../PageArchetypeShells';
import { SlidingSegmentedControl } from '../ui/SlidingSegmentedControl';
import { CI_OBSIDIAN } from '../intelligenceDesignTokens';
import { humanizeCopyText } from '../humanizeIntelligence';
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
  getSignMeta,
  GRAHA_SYMBOLS,
  humanize,
  JyotishTerm,
  normalizeEntityRef,
  PanelContextBar,
  SHODASHVARGA_CATALOG,
  ZODIAC_SIGNS,
  type AnyRec,
} from './sharedHelpers';

export interface DivisionalIntelligenceWorkspaceProps {
  destination?: IntelligenceViewDef;
  data: AnyRec;
  panelContext?: PanelRenderContext;
  onInspectEntity: (ref: string) => void;
  onNavigateView: (pillar: ChartIntelligencePillarId, view: ChartIntelligenceViewId) => void;
}

function getDivisionalTabs(isLabMode?: boolean): Array<{
  pillar: ChartIntelligencePillarId;
  view: ChartIntelligenceViewId;
  label: string;
}> {
  return [
    { pillar: 'divisional', view: 'cross-divisional-comparison', label: 'Divisional Comparison' },
    {
      pillar: 'divisional',
      view: 'reinforcement-contradictions',
      label: isLabMode ? 'Vargottama, Pushkara & CF05 Contrasts' : 'Reinforcement & Contrasts',
    },
  ];
}

type VimSchemeKey = 'shadvarga' | 'saptavargiya' | 'dashavargiya' | 'shodashavarga';
type MatrixShiftFilter = 'all' | 'vargottama' | 'pushkara' | 'elevation' | 'erosion';

const ALL_NINE_GRAHAS = [
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
  'Rahu',
  'Ketu',
] as const;

const VARGA_BADGE_LEGEND: HeatMatrixBadgeLegendItem[] = [
  { code: 'Vg', label: 'Vargottama (D1 = D9 Sign)', tone: 'support' },
  { code: 'Pk', label: 'Pushkara Navamsha', tone: 'neutral' },
  { code: '↗', label: 'D1 → D9 Elevation', tone: 'support' },
  { code: '↘', label: 'D1 → D9 Erosion', tone: 'constraint' },
];

const PUSHKARA_PADAS_BY_ELEMENT: Record<'Fire' | 'Earth' | 'Air' | 'Water', readonly number[]> = {
  Fire: [7, 9],
  Earth: [3, 5],
  Air: [6, 8],
  Water: [1, 3],
};

function computePushkaraNavamsha(
  signName: unknown,
  degreeInSign: number | null
): { isPushkara: boolean; pada: number | null; d9SignFallback: string | null } {
  const meta = getSignMeta(signName);
  if (!meta || degreeInSign === null || !Number.isFinite(degreeInSign)) {
    return { isPushkara: false, pada: null, d9SignFallback: null };
  }
  const wrapped = ((degreeInSign % 30) + 30) % 30;
  const pada = Math.min(9, Math.max(1, Math.floor(wrapped / (30 / 9)) + 1));
  const isPushkara = PUSHKARA_PADAS_BY_ELEMENT[meta.element].includes(pada);
  const startSignIndex =
    meta.element === 'Fire'
      ? 0
      : meta.element === 'Earth'
      ? 9
      : meta.element === 'Air'
      ? 6
      : 3;
  const d9SignFallback = ZODIAC_SIGNS[(startSignIndex + (pada - 1)) % 12]?.name || null;
  return { isPushkara, pada, d9SignFallback };
}

function dignityRank(dignityRaw: unknown): number | null {
  const d = String(dignityRaw || '').toLowerCase();
  if (!d || d === '—' || d.includes('nodal') || d.includes('unavailable')) return null;
  if (d.includes('exalt')) return 6;
  if (d.includes('mool')) return 5;
  if (d.includes('swakshetra') || d.includes('own')) return 4;
  if (d.includes('great friend') || d.includes('adhi mitra')) return 3.5;
  if (d.includes('friend')) return 3;
  if (d.includes('neutral') || d.includes('sama')) return 2;
  if (d.includes('enemy') || d.includes('shatru')) return 1;
  if (d.includes('debilit')) return 0;
  return null;
}

interface UnifiedVargaRow {
  planet: string;
  entityRef: string;
  isNode: boolean;
  d1Sign: string | null;
  d1Dignity: string;
  d9Sign: string | null;
  d9Dignity: string;
  d10Sign: string | null;
  isVargottama: boolean;
  isPushkaraNavamsha: boolean;
  pushkaraPada: number | null;
  shiftKind: 'elevation' | 'erosion' | 'congruent' | 'nodal';
  divisionalClassification: string;
  vimshopakaRatio: number | null;
  signByDivision: Record<string, string | null>;
}

export const DivisionalIntelligenceWorkspace: React.FC<DivisionalIntelligenceWorkspaceProps> = ({
  destination,
  data,
  panelContext,
  onInspectEntity,
  onNavigateView,
}) => {
  const activeDestId = destination?.id || 'cross-divisional-comparison';
  const { activeProfileId, getCachedSlice, loadSlice, isLabMode, houseFrame, targetDate } = useIntelligence();
  const [selectedScheme, setSelectedScheme] = useState<VimSchemeKey>('shodashavarga');
  const [shiftFilter, setShiftFilter] = useState<MatrixShiftFilter>('all');
  const [divisionalViewMode, setDivisionalViewMode] = useState<'matrix' | 'single-chart' | 'all-16'>('matrix');

  const boundPlanet = boundPlanetFromRef(panelContext?.boundEntityRef);
  const rawFilterVargas = useMemo(() => {
    const raw = panelContext?.panelFilters?.vargas;
    if (Array.isArray(raw) && raw.length > 0) {
      return raw.map((v) => String(v).trim().toUpperCase()).filter(Boolean);
    }
    const lens = String(panelContext?.presetLens || destination?.presetLens || '');
    if (lens === 'd1_d9') return ['D1', 'D9'];
    return [] as string[];
  }, [destination?.presetLens, panelContext?.panelFilters?.vargas, panelContext?.presetLens]);

  const [filterCleared, setFilterCleared] = useState(false);
  const filterSyncKey = `${activeProfileId || ''}|${targetDate}|${panelContext?.panelId || ''}|${rawFilterVargas.join(',')}|${boundPlanet || ''}`;
  useEffect(() => {
    setFilterCleared(false);
  }, [filterSyncKey]);

  const activeVargasFilter = !filterCleared && rawFilterVargas.length > 0 ? rawFilterVargas : null;

  const isConflictSlice = activeDestId === 'reinforcement-contradictions';

  const cachedVargas = getCachedSlice('vargas');
  const cachedConflicts = getCachedSlice('conflicts');
  const cachedPlanets = getCachedSlice('planets');

  useEffect(() => {
    if (!activeProfileId) return;
    if (isConflictSlice && !cachedVargas) {
      void loadSlice('vargas');
    }
    if (!isConflictSlice && !cachedConflicts) {
      void loadSlice('conflicts');
    }
    if (!cachedPlanets) {
      void loadSlice('planets');
    }
  }, [activeProfileId, cachedConflicts, cachedPlanets, cachedVargas, isConflictSlice, loadSlice]);

  const vargasData = isConflictSlice ? asRec(cachedVargas?.data) : data;
  const conflictsData = isConflictSlice ? data : asRec(cachedConflicts?.data);
  const planetsData = asRec(cachedPlanets?.data);

  const comparisons = useMemo(() => asArr(vargasData.d1VsD9Comparisons), [vargasData.d1VsD9Comparisons]);
  const divisions = useMemo(() => asArr(vargasData.divisions), [vargasData.divisions]);
  const pushkaraByPlanet = useMemo(() => asRec(vargasData.pushkaraByPlanet), [vargasData.pushkaraByPlanet]);
  const vimSummary = asRec(vargasData.vimshopakaSummary);
  const vimSchemes = asRec(vimSummary.schemes);

  const divisionsByCode = useMemo(() => {
    const map = new Map<string, AnyRec>();
    for (const d of divisions) {
      if (d.division) map.set(String(d.division).toUpperCase(), d);
    }
    return map;
  }, [divisions]);

  // Available division columns ordered canonically (D1, D9, D10 first, then remaining loaded/filtered Vargas)
  const matrixDivisionColumns = useMemo(() => {
    const preferred = ['D1', 'D2', 'D9', 'D10'];
    const loadedCodes = new Set<string>(['D1', 'D9', 'D10']);
    for (const reqCode of rawFilterVargas) {
      loadedCodes.add(reqCode);
    }
    for (const cat of SHODASHVARGA_CATALOG) {
      if (divisionsByCode.has(cat.code)) loadedCodes.add(cat.code);
    }
    for (const key of divisionsByCode.keys()) {
      loadedCodes.add(key);
    }
    const ordered = Array.from(loadedCodes)
      .filter((code) => !activeVargasFilter || activeVargasFilter.includes(code))
      .sort((a, b) => {
        const pa = preferred.indexOf(a);
        const pb = preferred.indexOf(b);
        if (pa >= 0 && pb >= 0) return pa - pb;
        if (pa >= 0) return -1;
        if (pb >= 0) return 1;
        const ca = SHODASHVARGA_CATALOG.findIndex((c) => c.code === a);
        const cb = SHODASHVARGA_CATALOG.findIndex((c) => c.code === b);
        if (ca >= 0 && cb >= 0) return ca - cb;
        if (ca >= 0) return -1;
        if (cb >= 0) return 1;
        return a.localeCompare(b);
      });
    return ordered.map((code) => {
      const cat = SHODASHVARGA_CATALOG.find((c) => c.code === code);
      return {
        code,
        label:
          code === 'D1'
            ? 'D1 Rashi'
            : code === 'D2'
            ? 'D2 Hora'
            : code === 'D9'
            ? 'D9 Navamsa'
            : code === 'D10'
            ? 'D10 Dashamsa'
            : cat
            ? `${code} ${cat.name}`
            : code,
      };
    });
  }, [activeVargasFilter, divisionsByCode, rawFilterVargas]);

  // Build unified 9-planet rows combining d1VsD9Comparisons + divisions + planets slice (degrees & lunar nodes)
  const unifiedRows: UnifiedVargaRow[] = useMemo(() => {
    const compByPlanet = new Map<string, AnyRec>();
    for (const c of comparisons) {
      if (c.planet) compByPlanet.set(String(c.planet), c);
    }
    const planetSliceByPlanet = new Map<string, AnyRec>();
    for (const p of [...asArr(planetsData.classicalPlanets), ...asArr(planetsData.lunarNodes)]) {
      if (p.planet) planetSliceByPlanet.set(String(p.planet), p);
    }

    return ALL_NINE_GRAHAS.map((planet) => {
      const comp = compByPlanet.get(planet);
      const pRec = planetSliceByPlanet.get(planet);
      const pos = asRec(pRec?.positions);
      const isNode = planet === 'Rahu' || planet === 'Ketu';

      const signByDivision: Record<string, string | null> = {};
      for (const col of matrixDivisionColumns) {
        const divRec = divisionsByCode.get(col.code);
        const pl = asArr(divRec?.placements).find(
          (item) => String(item.name || item.planet || '').toLowerCase() === planet.toLowerCase()
        );
        signByDivision[col.code] = pl?.sign ? String(pl.sign) : null;
      }

      const pushkaraProjected = asRec(pushkaraByPlanet[planet]);
      const d1Sign =
        (comp?.d1Sign ? String(comp.d1Sign) : null) ??
        signByDivision.D1 ??
        (pushkaraProjected.d1Sign ? String(pushkaraProjected.d1Sign) : null) ??
        (pos.sign ? String(pos.sign) : null);
      const degInSign = asNum(pos.degreeInSign) ?? asNum(pushkaraProjected.degreeInSign);
      const pushkaraFallback = computePushkaraNavamsha(d1Sign, degInSign);
      const isPushkaraNavamsha =
        typeof comp?.isPushkaraNavamsha === 'boolean'
          ? comp.isPushkaraNavamsha
          : typeof pushkaraProjected.isPushkaraNavamsha === 'boolean'
          ? pushkaraProjected.isPushkaraNavamsha
          : pushkaraFallback.isPushkara;
      const pushkaraPada =
        asNum(comp?.pushkaraPada) ??
        asNum(pushkaraProjected.pushkaraPada) ??
        pushkaraFallback.pada;

      const d9Sign =
        (comp?.d9Sign ? String(comp.d9Sign) : null) ??
        signByDivision.D9 ??
        (pushkaraProjected.d9Sign ? String(pushkaraProjected.d9Sign) : null) ??
        (pos.d9Sign ? String(pos.d9Sign) : null) ??
        pushkaraFallback.d9SignFallback;

      if (!signByDivision.D1 && d1Sign) signByDivision.D1 = d1Sign;
      if (!signByDivision.D9 && d9Sign) signByDivision.D9 = d9Sign;

      const d10Sign = signByDivision.D10 ?? null;
      const isVargottama =
        typeof comp?.isVargottama === 'boolean'
          ? comp.isVargottama
          : Boolean(d1Sign && d9Sign && d1Sign.toLowerCase() === d9Sign.toLowerCase());

      const d1Dig = String(comp?.d1Dignity || pos.d1Dignity || (isNode ? 'Shadow Node' : 'Neutral'));
      const d9Dig = String(comp?.d9Dignity || pos.d9Dignity || (isNode ? 'Shadow Node' : 'Neutral'));
      const clsRaw = String(comp?.divisionalClassification || (isNode ? 'nodal_harmonic_axis' : 'congruent'));
      const clsLower = clsRaw.toLowerCase();

      const r1 = dignityRank(d1Dig);
      const r9 = dignityRank(d9Dig);
      let shiftKind: UnifiedVargaRow['shiftKind'] = isNode ? 'nodal' : 'congruent';
      if (!isNode) {
        if (
          clsLower.includes('constraint') ||
          clsLower.includes('contradict') ||
          clsLower.includes('diverg') ||
          clsLower.includes('erosion') ||
          clsLower.includes('deteriorat') ||
          (r1 !== null && r9 !== null && r9 < r1)
        ) {
          shiftKind = 'erosion';
        } else if (
          clsLower.includes('elevat') ||
          clsLower.includes('reinforc') ||
          clsLower.includes('support') ||
          (r1 !== null && r9 !== null && r9 > r1)
        ) {
          shiftKind = 'elevation';
        }
      }

      const vimRatio = isNode
        ? null
        : asNum(comp?.vimshopakaRatio) ?? asNum(asRec(pRec?.ashtakavargaAndVimshopaka).vimshopakaRatio);

      return {
        planet,
        entityRef: String(comp?.entityRef || `planet:${planet}`),
        isNode,
        d1Sign,
        d1Dignity: d1Dig,
        d9Sign,
        d9Dignity: d9Dig,
        d10Sign,
        isVargottama,
        isPushkaraNavamsha,
        pushkaraPada,
        shiftKind,
        divisionalClassification: clsRaw,
        vimshopakaRatio: vimRatio,
        signByDivision,
      };
    });
  }, [comparisons, divisionsByCode, matrixDivisionColumns, planetsData.classicalPlanets, planetsData.lunarNodes, pushkaraByPlanet]);

  const filteredRows = useMemo(() => {
    return unifiedRows.filter((r) => {
      if (!filterCleared && boundPlanet && r.planet.toLowerCase() !== boundPlanet.toLowerCase()) {
        return false;
      }
      if (shiftFilter === 'vargottama') return r.isVargottama;
      if (shiftFilter === 'pushkara') return r.isPushkaraNavamsha;
      if (shiftFilter === 'elevation') return r.shiftKind === 'elevation';
      if (shiftFilter === 'erosion') return r.shiftKind === 'erosion';
      return true;
    });
  }, [boundPlanet, filterCleared, shiftFilter, unifiedRows]);

  // Strict CF05 Cross-Divisional conflict filtering per K07_CONFLICT_FAMILY_CATALOG
  const cf05Cirs = useMemo(() => {
    const cirs = asArr(conflictsData.cirRecords);
    return cirs.filter((c) => String(c.familyId || '').trim().toLowerCase() === 'cf05');
  }, [conflictsData.cirRecords]);

  const vargottamaList = useMemo(() => unifiedRows.filter((r) => r.isVargottama), [unifiedRows]);
  const pushkaraList = useMemo(() => unifiedRows.filter((r) => r.isPushkaraNavamsha), [unifiedRows]);
  const elevationList = useMemo(() => unifiedRows.filter((r) => r.shiftKind === 'elevation'), [unifiedRows]);
  const erosionList = useMemo(() => unifiedRows.filter((r) => r.shiftKind === 'erosion'), [unifiedRows]);

  const returnedCount = asNum(vargasData.supportedCount) ?? divisions.length;
  const shodashCatalogCodes = useMemo(
    () => new Set(SHODASHVARGA_CATALOG.map((c) => c.code)),
    []
  );
  const shodashLoadedCount = useMemo(
    () => SHODASHVARGA_CATALOG.filter((c) => divisionsByCode.has(c.code)).length,
    [divisionsByCode]
  );
  const extraDivisionCodes = useMemo(
    () => Array.from(divisionsByCode.keys()).filter((code) => !shodashCatalogCodes.has(code)),
    [divisionsByCode, shodashCatalogCodes]
  );
  const vargasSummaryLabel =
    divisionsByCode.size > 0
      ? `${shodashLoadedCount}/${SHODASHVARGA_CATALOG.length}`
      : String(returnedCount);
  const extraDivisionsTitle =
    extraDivisionCodes.length > 0
      ? `${shodashLoadedCount} of ${SHODASHVARGA_CATALOG.length} canonical Shodashavarga charts loaded, plus ${extraDivisionCodes.length} additional division${extraDivisionCodes.length === 1 ? '' : 's'}: ${extraDivisionCodes.join(', ')}`
      : `${shodashLoadedCount} of ${SHODASHVARGA_CATALOG.length} canonical Shodashavarga charts loaded`;

  // Build 9-Planet × Divisional DiscreteHeatMatrix
  const vargaHeatMatrix = useMemo(() => {
    const rows = (filteredRows.length > 0 ? filteredRows : unifiedRows).map((r) => ({
      key: r.planet,
      label: `${GRAHA_SYMBOLS[r.planet] || ''} ${r.planet}`.trim(),
    }));
    const cols = matrixDivisionColumns.map((c) => ({ key: c.code, label: c.code }));
    const cells: HeatMatrixCell[] = [];

    for (const r of filteredRows.length > 0 ? filteredRows : unifiedRows) {
      for (const c of matrixDivisionColumns) {
        const sign = r.signByDivision[c.code] ?? null;
        const badges: HeatMatrixBadge[] = [];

        if (c.code === 'D9') {
          if (r.isVargottama) {
            badges.push({ code: 'Vg', label: 'Vargottama', tone: 'support' });
          }
          if (r.isPushkaraNavamsha) {
            badges.push({ code: 'Pk', label: 'Pushkara Navamsha', tone: 'neutral' });
          }
          if (r.shiftKind === 'elevation') {
            badges.push({ code: '↗', label: 'D1→D9 Elevation', tone: 'support' });
          } else if (r.shiftKind === 'erosion') {
            badges.push({ code: '↘', label: 'D1→D9 Erosion', tone: 'constraint' });
          }
        } else if (c.code === 'D1' && r.isPushkaraNavamsha) {
          badges.push({ code: 'Pk', label: 'Pushkara Navamsha Degree', tone: 'neutral' });
        }

        const polarity: HeatMatrixCell['polarity'] =
          c.code === 'D9'
            ? r.isVargottama || r.shiftKind === 'elevation'
              ? 'support'
              : r.shiftKind === 'erosion'
              ? 'constraint'
              : 'structural'
            : c.code === 'D10'
            ? 'structural'
            : 'neutral';

        const val = sign
          ? c.code === 'D9' && (r.isVargottama || r.shiftKind === 'elevation' || r.shiftKind === 'erosion')
            ? 0.9
            : 0.45
          : null;

        cells.push({
          rowKey: r.planet,
          colKey: c.code,
          value: val,
          displayValue: sign ? formatShortSign(sign) : '—',
          badges: badges.length > 0 ? badges : undefined,
          polarity,
          entityRef: r.entityRef,
          tooltip: `${r.planet} in ${c.label}: ${sign || 'Unavailable'}${
            c.code === 'D1' ? ` (${r.d1Dignity})` : c.code === 'D9' ? ` (${r.d9Dignity})` : ''
          }${r.isVargottama ? ' · Vargottama' : ''}${
            r.isPushkaraNavamsha ? ` · Pushkara Navamsha (Pada ${r.pushkaraPada})` : ''
          }`,
        });
      }
    }

    return { rows, cols, cells };
  }, [filteredRows, matrixDivisionColumns, unifiedRows]);

  const filterDescription =
    rawFilterVargas.length > 0
      ? `Vargas: ${rawFilterVargas.join(' × ')}`
      : boundPlanet
      ? `Focused Planet: ${boundPlanet}`
      : null;

  const panelContextBar = (
    <PanelContextBar
      panelContext={panelContext}
      currentEntityRef={
        !filterCleared && boundPlanet
          ? `planet:${boundPlanet}`
          : boundPlanet && filterCleared
          ? 'all_grahas'
          : undefined
      }
      currentEntityLabel={filterCleared ? 'All 9 Grahas' : boundPlanet}
      filterDescription={filterDescription}
      filterCleared={filterCleared}
      onToggleClearFilter={
        filterDescription ? () => setFilterCleared((prev) => !prev) : undefined
      }
    />
  );

  const quickNav = (
    <CategoryQuickTabs
      items={getDivisionalTabs(isLabMode)}
      activeViewId={activeDestId}
      onNavigateView={onNavigateView}
    />
  );

  // Warm Obsidian Observatory Anchor Strip
  const observatoryHeader = (
    <div className="space-y-3">
      {houseFrame !== 'whole_sign' && (
        <div className="rounded-2xl border border-[#DED6C8] bg-[#F1ECE3]/70 px-4 py-2.5 text-xs text-[#5C5449]">
          <strong className="text-[#3D3830]">Sign-Frame Canonical:</strong> Divisional charts (D1–D60), Vargottama alignment, and Pushkara Navamsha zones follow sidereal Rashi longitudes and remain invariant under {humanize(houseFrame)} house cusps.
        </div>
      )}
      <section className="rounded-2xl bg-gradient-to-br from-[#25221E] to-[#2F2B26] border border-[#3D3830] border-t-[#C5A357]/70 ci-cq-card-pad text-[#F4EFE6]">
      <div className={`ci-cq-split-header border-b ${CI_OBSIDIAN.dividerCls} pb-3.5`}>
        <div className="ci-cq-split-header-main space-y-1">
          <p className="ci-num tabular-nums text-[11px] font-bold uppercase tracking-wider text-[#B8965A]">
            {isLabMode ? 'Cross-Divisional Varga Matrix · Zero Equal-Weight Voting' : 'Divisional Harmonics · D1 × D9 × D10'}
          </p>
          <h2 className="ci-serif-display ci-cq-text-hero font-bold tracking-tight text-[#F4EFE6]">
            Natal Promise vs. Navamsa &amp; Dashamsa Resilience
          </h2>
          <p className="text-xs text-[#F4EFE6]/[0.78] max-w-2xl leading-relaxed">
            Divisional frames refine inner commitment (D9) and public execution (D10) independently. D9 strength illuminates resilience without erasing D1 constraints.
          </p>
        </div>

        <div className="ci-cq-grid-6-auto ci-cq-div-stats gap-2">
          {[
            { label: 'Vargas', val: vargasSummaryLabel, tone: 'text-[#F4EFE6]', title: extraDivisionsTitle },
            { label: 'Vargottama', val: String(vargottamaList.length), tone: 'text-[#82A58A]' },
            { label: 'Pushkara', val: String(pushkaraList.length), tone: 'text-[#B8965A]' },
            { label: 'D9 Elevation', val: String(elevationList.length), tone: 'text-[#82A58A]' },
            { label: 'D9 Erosion', val: String(erosionList.length), tone: 'text-[#E5988B]' },
            { label: isLabMode ? 'CF05 Alerts' : 'Contrasts', val: String(cf05Cirs.length), tone: 'text-[#B8965A]' },
          ].map((stat) => (
            <div
              key={stat.label}
              title={stat.title}
              className={`${CI_OBSIDIAN.nestedTileCls} px-3 py-2 text-left`}
            >
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#F4EFE6]/75 whitespace-nowrap">
                {stat.label}
              </p>
              <p className={`mt-0.5 ci-num tabular-nums text-lg font-bold ${stat.tone}`}>
                {stat.val}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Filter Strip inside Observatory Anchor */}
      <div className="pt-4 ci-cq-split-header">
        <div className="ci-cq-split-header-main">
          <SlidingSegmentedControl
            size="sm"
            variant="dark-obsidian"
            shape="pill"
            layout="scroll"
            ariaLabel="Filter divisional shift pattern"
            activeId={shiftFilter}
            onChange={(id) => setShiftFilter(id as MatrixShiftFilter)}
            items={[
              { id: 'all', label: `All 9 Grahas (${unifiedRows.length})` },
              { id: 'vargottama', label: `Vargottama (${vargottamaList.length})` },
              { id: 'pushkara', label: `Pushkara (${pushkaraList.length})` },
              { id: 'elevation', label: `D1→D9 Elevation (${elevationList.length})` },
              { id: 'erosion', label: `D1→D9 Erosion (${erosionList.length})` },
            ]}
          />
        </div>
        <span className="ci-num tabular-nums text-[11px] text-[#F4EFE6]/65">
          Click any planet cell or row to open Evidence lineage
        </span>
      </div>
    </section>
    </div>
  );

  // Neutral D1 vs D9/D10 Divergence Strip + CF05 Conflict Ledger
  const divergenceAndCf05Section = (
    <div className="ci-cq-grid-2 gap-5">
      {/* Neutral Pole Contrast Strip */}
      <section className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3.5 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DED6C8] pb-3">
          <div className="min-w-0 flex-1">
            <h3 className="ci-display text-[18px] font-semibold text-[#302E29]">
              D1 vs. D9 / D10 Neutral Pole Contrast
            </h3>
            <p className="text-[11.5px] text-[#716B60]">
              Outer natal standing (D1) compared neutrally against Navamsa (D9) and Dashamsa (D10) expression
            </p>
          </div>
          <span className="ci-num tabular-nums text-[11px] text-[#716B60] shrink-0">
            {elevationList.length + erosionList.length + vargottamaList.length} shifts flagged
          </span>
        </div>

        <div className="space-y-3">
          {unifiedRows
            .filter((r) => !r.isNode && (r.shiftKind !== 'congruent' || r.isVargottama || r.isPushkaraNavamsha))
            .slice(0, 5)
            .map((r) => (
              <div key={r.planet} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onInspectEntity(r.entityRef)}
                    className="inline-flex items-center gap-1.5 font-bold text-[#302E29] hover:text-[#B8965A] cursor-pointer"
                  >
                    <span>
                      {GRAHA_SYMBOLS[r.planet] || ''} {r.planet}
                    </span>
                    <ArrowUpRight className="h-3 w-3 text-[#B8965A]" />
                  </button>
                  <span className="ci-num tabular-nums text-[11px] text-[#716B60]">
                    {r.isVargottama
                      ? 'Vargottama'
                      : r.shiftKind === 'elevation'
                      ? 'D1 → D9 Elevation'
                      : r.shiftKind === 'erosion'
                      ? 'D1 → D9 Erosion'
                      : 'Divisional Alignment'}
                    {r.isPushkaraNavamsha ? ' · Pushkara' : ''}
                  </span>
                </div>

                <DualChannelComparator
                  mode="pole_contrast"
                  isLabMode={isLabMode}
                  poleALabel="D1 Rashi (Natal Pole)"
                  poleAValue={r.d1Sign ? `${formatShortSign(r.d1Sign)}` : '—'}
                  poleASummary={`${r.d1Sign || '—'} · ${r.d1Dignity}`}
                  poleBLabel="D9 / D10 Divisional Pole"
                  poleBValue={`${r.d9Sign ? formatShortSign(r.d9Sign) : '—'} / ${r.d10Sign ? formatShortSign(r.d10Sign) : '—'}`}
                  poleBSummary={`D9 ${r.d9Sign || '—'} (${r.d9Dignity})${r.d10Sign ? ` · D10 ${r.d10Sign}` : ''}`}
                />
              </div>
            ))}
        </div>
      </section>

      {/* CF05 Cross-Divisional Conflict Ledger */}
      <section className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3.5 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DED6C8] pb-3">
          <div className="min-w-0 flex-1">
            <h3 className="ci-display text-[18px] font-semibold text-[#302E29]">
              {isLabMode ? 'CF05 Cross-Divisional Conflict Ledger' : 'D1 vs. Divisional Contrast Ledger'}
            </h3>
            <p className="text-[11.5px] text-[#716B60]">
              {isLabMode ? (
                <>
                  Canonical <code className="ci-num tabular-nums text-[#302E29]">CF05</code> contrast records between D1 Rashi and D9/D10 frames
                </>
              ) : (
                'Recorded contrast signals between D1 natal placement and Navamsa / Dashamsa frames'
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateView('reliability', 'conflict-reconciliation')}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-[#DED6C8] bg-[#F7F4EE] px-2.5 py-1 text-[11px] font-bold text-[#302E29] hover:border-[#B8965A] cursor-pointer shrink-0"
          >
            <span>All Conflicts</span>
            <ArrowUpRight className="h-3 w-3 text-[#B8965A]" />
          </button>
        </div>

        {cf05Cirs.length === 0 ? (
          <div className="rounded-2xl border border-[#DED6C8] bg-[#F7F4EE]/70 p-4 space-y-1.5 text-[#5C5449]">
            <p className="font-medium text-[#302E29]">
              {isLabMode
                ? 'No active CF05 cross-divisional contradictions flagged'
                : 'No cross-divisional contradictions flagged'}
            </p>
            <p className="leading-relaxed">
              Planets align cohesively between D1 Rashi and Navamsa/Dashamsa frames without competing cross-divisional dignity reversals.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {cf05Cirs.map((cir, idx) => {
              const entities = asArr<string>(cir.entitiesInvolved);
              return (
                <div
                  key={String(cir.cirId || idx)}
                  className="rounded-2xl border border-[#DED6C8] bg-[#F7F4EE]/60 p-4 space-y-2.5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <span className="font-sans tabular-nums text-[10.5px] font-semibold text-[#B8965A]">
                        {isLabMode ? `${String(cir.familyId || 'CF05')} · ` : ''}
                        {cir.unresolved ? 'Preserved Contrast' : 'Contextualized'}
                      </span>
                      <p className="font-semibold text-[#302E29] text-sm">
                        {humanizeCopyText(cir.proposition, isLabMode)}
                      </p>
                    </div>
                    {entities[0] && (
                      <button
                        type="button"
                        onClick={() => onInspectEntity(normalizeEntityRef(entities[0]))}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-[#DED6C8] bg-[#FDFBF7] px-2.5 py-1 text-[11px] font-bold text-[#302E29] hover:border-[#B8965A] cursor-pointer shrink-0"
                      >
                        <span>Inspect</span>
                        <ArrowUpRight className="h-3 w-3 text-[#B8965A]" />
                      </button>
                    )}
                  </div>

                  <DualChannelComparator
                    mode="pole_contrast"
                    isLabMode={isLabMode}
                    poleALabel="D1 Natal Pole"
                    poleASummary={humanizeCopyText(cir.poleA || '—', isLabMode)}
                    poleBLabel="Divisional Pole (D9 / D10)"
                    poleBSummary={humanizeCopyText(cir.poleB || '—', isLabMode)}
                    classificationLabel={
                      cir.materialSignificance
                        ? humanizeCopyText(String(cir.materialSignificance), isLabMode)
                        : 'Cross-Divisional'
                    }
                  />
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );

  const includeD1Col = !activeVargasFilter || activeVargasFilter.includes('D1');
  const includeD2Col = Boolean(activeVargasFilter?.includes('D2'));
  const includeD9Col = !activeVargasFilter || activeVargasFilter.includes('D9');
  const includeD10Col = !activeVargasFilter || activeVargasFilter.includes('D10');

  const d1D9Columns: AnalyticalGridColumn<UnifiedVargaRow>[] = [
    {
      key: 'planet',
      label: 'Planet',
      sticky: true,
      sortValue: (r) => r.planet,
      render: (r) => (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-semibold text-[#302E29]">
            {GRAHA_SYMBOLS[r.planet] || ''} {r.planet}
          </span>
          {r.isVargottama && (
            <span className="font-sans tabular-nums text-[10.5px] font-semibold text-[#477D64]">
              ✓ Vargottama
            </span>
          )}
          {r.isPushkaraNavamsha && (
            <span className="font-sans tabular-nums text-[10.5px] font-semibold text-[#B8965A]">
              ✦ Pushkara
            </span>
          )}
        </div>
      ),
    },
    ...(includeD1Col
      ? [
          {
            key: 'd1',
            label: 'D1 Rashi (Natal)',
            sortValue: (r: UnifiedVargaRow) => r.d1Sign || '',
            render: (r: UnifiedVargaRow) => (
              <span className="text-[#302E29]">
                {formatShortSign(r.d1Sign)} · <span className="text-[#716B60]">{r.d1Dignity}</span>
              </span>
            ),
          },
        ]
      : []),
    ...(includeD2Col
      ? [
          {
            key: 'd2',
            label: 'D2 Hora (Wealth)',
            sortValue: (r: UnifiedVargaRow) => r.signByDivision.D2 || '',
            render: (r: UnifiedVargaRow) =>
              r.signByDivision.D2 ? (
                <span className="text-[#302E29]">{formatShortSign(r.signByDivision.D2)}</span>
              ) : (
                <BlockedCellValue label="Unloaded D2" />
              ),
          },
        ]
      : []),
    ...(includeD9Col
      ? [
          {
            key: 'd9',
            label: 'D9 Navamsa (Inner)',
            sortValue: (r: UnifiedVargaRow) => r.d9Sign || '',
            render: (r: UnifiedVargaRow) => (
              <span className="text-[#302E29]">
                {formatShortSign(r.d9Sign)} · <span className="text-[#716B60]">{r.d9Dignity}</span>
              </span>
            ),
          },
        ]
      : []),
    ...(includeD10Col
      ? [
          {
            key: 'd10',
            label: 'D10 Dashamsa',
            sortValue: (r: UnifiedVargaRow) => r.d10Sign || '',
            render: (r: UnifiedVargaRow) =>
              r.d10Sign ? (
                <span className="text-[#302E29]">{formatShortSign(r.d10Sign)}</span>
              ) : (
                <BlockedCellValue label="Missing D10" />
              ),
          },
        ]
      : []),
    {
      key: 'shift',
      label: 'Harmonic Trajectory',
      sortValue: (r) => r.shiftKind,
      render: (r) => {
        if (r.isNode) {
          return <span className="text-[#716B60]">Nodal Harmonic Axis</span>;
        }
        return (
          <span
            className={`capitalize font-medium ${
              r.shiftKind === 'elevation'
                ? 'text-[#477D64]'
                : r.shiftKind === 'erosion'
                ? 'text-[#A65349]'
                : 'text-[#716B60]'
            }`}
          >
            {r.shiftKind === 'elevation'
              ? '↗ D1→D9 Elevation'
              : r.shiftKind === 'erosion'
              ? '↘ D1→D9 Erosion'
              : humanize(r.divisionalClassification)}
          </span>
        );
      },
    },
    {
      key: 'vimshopaka',
      label: 'Vimshopaka',
      align: 'right',
      numeric: true,
      sortValue: (r) => r.vimshopakaRatio,
      render: (r) => {
        if (r.isNode) {
          return (
            <span className="ci-num tabular-nums text-[11px] text-[#716B60]">
              N/A (Node)
            </span>
          );
        }
        if (r.vimshopakaRatio === null) return <BlockedCellValue />;
        return (
          <span className="ci-num tabular-nums font-semibold text-[#302E29]">
            {Math.round(r.vimshopakaRatio * 100)}%
          </span>
        );
      },
    },
  ];

  const divisionalViewModeBar = (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <SlidingSegmentedControl
        items={[
          { id: 'matrix', label: 'Harmonic Comparison' },
          { id: 'single-chart', label: 'Side-by-Side Vargas (D1–D60)' },
          { id: 'all-16', label: 'All 16 Charts (Shodashvarga)' },
        ]}
        activeId={divisionalViewMode}
        onChange={(id) =>
          setDivisionalViewMode(id as 'matrix' | 'single-chart' | 'all-16')
        }
        size="sm"
        variant="oat-bar"
        shape="pill"
        layout="scroll"
        ariaLabel="Divisional chart explorer mode"
      />
      <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#716B60]">
        <span>
          Harmonic convergence &amp; <JyotishTerm term="Vargottama">Vargottama</JyotishTerm> dignity audit
        </span>
        <button
          type="button"
          onClick={() => onNavigateView('birth-chart', 'birth-chart-full')}
          className="inline-flex items-center gap-1 font-bold text-[#8B6D34] hover:text-[#302E29] transition-colors cursor-pointer whitespace-nowrap"
        >
          <span>Open Full D1–D60 Kundli</span>
          <ArrowUpRight className="h-3 w-3" />
        </button>
      </div>
    </div>
  );

  const defaultInitialVarga = rawFilterVargas.find((v) => v !== 'D1') || 'D9';

  if (divisionalViewMode === 'single-chart') {
    return (
      <div className="ci-cq min-w-0 space-y-5">
        {quickNav}
        {divisionalViewModeBar}
        {panelContextBar}
        <BirthChartFullView
          key={`single-chart-${defaultInitialVarga}`}
          initialVedicTab="chart"
          initialVargaCode={defaultInitialVarga}
          hostContext="divisional"
          onNavigateIntelligence={(pillar, view, opts) => {
            setDivisionalViewMode('matrix');
            onNavigateView(pillar, view);
            if (opts?.entityRef) onInspectEntity(opts.entityRef);
          }}
        />
      </div>
    );
  }

  if (divisionalViewMode === 'all-16') {
    return (
      <div className="ci-cq min-w-0 space-y-5">
        {quickNav}
        {divisionalViewModeBar}
        {panelContextBar}
        <BirthChartFullView
          key="all-16"
          initialVedicTab="vargas"
          initialVargaCode="ALL"
          hostContext="divisional"
          onNavigateIntelligence={(pillar, view, opts) => {
            setDivisionalViewMode('matrix');
            onNavigateView(pillar, view);
            if (opts?.entityRef) onInspectEntity(opts.entityRef);
          }}
        />
      </div>
    );
  }

  // ── REINFORCEMENT, VARGOTTAMA, PUSHKARA & CF05 CONTRASTS VIEW ─────────────────
  if (isConflictSlice) {
    return (
      <div className="ci-cq min-w-0 space-y-5">
        {quickNav}
        {divisionalViewModeBar}
        {panelContextBar}
        {observatoryHeader}

        <AnalyticalKundliPanel
          initialLens="divisional-reinforcement"
          title="Synchronized D1 ↔ D9 / D10 Harmonic Charts"
          onInspectEntity={onInspectEntity}
        />

        {/* Vargottama & Pushkara Navamsha Highlights */}
        <div className="ci-cq-grid-2 gap-4 text-xs">
          <section className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DED6C8] pb-2.5">
              <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
                <JyotishTerm term="Vargottama">Vargottama</JyotishTerm> Planets ({vargottamaList.length})
              </h3>
              <span className="text-[11px] text-[#716B60]">Same sign in D1 Rashi &amp; D9 Navamsa</span>
            </div>
            {vargottamaList.length === 0 ? (
              <p className="text-[#716B60]">
                No Vargottama planets in this chart (planets occupy distinct signs between D1 and D9).
              </p>
            ) : (
              <div className="divide-y divide-[#DED6C8]">
                {vargottamaList.map((v) => (
                  <button
                    key={v.planet}
                    type="button"
                    onClick={() => onInspectEntity(v.entityRef)}
                    className="w-full min-h-[48px] py-2.5 text-left hover:bg-[#F7F4EE] px-2 rounded-xl cursor-pointer flex items-center justify-between gap-2"
                  >
                    <div>
                      <p className="font-bold text-[#302E29]">
                        ✓ {GRAHA_SYMBOLS[v.planet] || ''} {v.planet}
                      </p>
                      <p className="text-[11px] text-[#477D64]">
                        Vargottama in {v.d1Sign} ({v.d1Dignity})
                      </p>
                    </div>
                    <ArrowUpRight className="h-3.5 w-3.5 text-[#B8965A] shrink-0" />
                  </button>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DED6C8] pb-2.5">
              <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
                Pushkara Navamsha Anchors ({pushkaraList.length})
              </h3>
              <span className="text-[11px] text-[#716B60]">Nourishing D9 harmonic degrees</span>
            </div>
            {pushkaraList.length === 0 ? (
              <p className="text-[#716B60]">
                No planets currently reside inside classical Pushkara Navamsha degree arcs.
              </p>
            ) : (
              <div className="divide-y divide-[#DED6C8]">
                {pushkaraList.map((p) => (
                  <button
                    key={p.planet}
                    type="button"
                    onClick={() => onInspectEntity(p.entityRef)}
                    className="w-full min-h-[48px] py-2.5 text-left hover:bg-[#F7F4EE] px-2 rounded-xl cursor-pointer flex items-center justify-between gap-2"
                  >
                    <div>
                      <p className="font-bold text-[#302E29]">
                        ✦ {GRAHA_SYMBOLS[p.planet] || ''} {p.planet}
                      </p>
                      <p className="text-[11px] text-[#B8965A]">
                        D1 {p.d1Sign} → D9 {p.d9Sign} (Navamsha Pada {p.pushkaraPada})
                      </p>
                    </div>
                    <ArrowUpRight className="h-3.5 w-3.5 text-[#B8965A] shrink-0" />
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>

        {divergenceAndCf05Section}

        <AnalyticalDataGrid
          rows={filteredRows}
          columns={d1D9Columns}
          getRowKey={(r) => r.planet}
          onRowClick={(r) => onInspectEntity(r.entityRef)}
          caption="All 9 Grahas across D1 Rashi, D9 Navamsa, and D10 Dashamsa — Click any row to inspect."
        />
      </div>
    );
  }

  // ── PRIMARY CROSS-DIVISIONAL MATRIX & VIMSHOPAKA VIEW ────────────────────────
  const activeSchemeRec = asRec(vimSchemes[selectedScheme]);
  const scoresByPlanet = asRec(activeSchemeRec.scoresByPlanet);
  const missingDivs = asArr<string>(activeSchemeRec.missingDivisions);
  const hasSchemeData = Object.keys(scoresByPlanet).length > 0;

  const visibleCatalog = activeVargasFilter
    ? SHODASHVARGA_CATALOG.filter((c) => activeVargasFilter.includes(c.code))
    : SHODASHVARGA_CATALOG;

  return (
    <div className="ci-cq min-w-0 space-y-5">
      {quickNav}
      {divisionalViewModeBar}
      {panelContextBar}
      {observatoryHeader}

      <ComparativeMatrixArchetype
        metadata={[
          {
            label: 'Divisions Loaded',
            value:
              divisionsByCode.size > 0
                ? extraDivisionCodes.length > 0
                  ? `${shodashLoadedCount} / ${SHODASHVARGA_CATALOG.length} (+${extraDivisionCodes.length})`
                  : `${shodashLoadedCount} / ${SHODASHVARGA_CATALOG.length}`
                : String(returnedCount),
            mono: true,
          },
          {
            label: 'D9 & D10',
            value:
              divisionsByCode.has('D9') && divisionsByCode.has('D10')
                ? 'Active'
                : divisionsByCode.has('D9')
                ? 'D9 Active'
                : 'Partial',
            tone: divisionsByCode.has('D9') ? 'support' : 'mixed',
          },
          {
            label: isLabMode ? 'CF05 Contrasts' : 'D1 vs. D9 Contrasts',
            value: String(cf05Cirs.length),
            mono: true,
            tone: cf05Cirs.length > 0 ? 'mixed' : 'support',
          },
        ]}
      >
        {/* Synchronized Paired D1 ↔ D9 / D10 Kundli Harmonics */}
        <AnalyticalKundliPanel
          initialLens="divisional-reinforcement"
          title="Synchronized D1 ↔ D9 / D10 Harmonic Charts"
          onInspectEntity={onInspectEntity}
        />

        {/* 9-Planet × Divisional DiscreteHeatMatrix */}
        <DiscreteHeatMatrix
          appearance="tactical"
          title={`9-Planet × Divisional Matrix (${
            activeVargasFilter ? activeVargasFilter.join(' × ') : 'D1 | D9 | D10 & Available Vargas'
          })`}
          subtitle="Tracks Vargottama (Vg), Pushkara Navamsha (Pk), D1→D9 Elevation (↗), and D1→D9 Erosion (↘) without Varga averaging."
          cornerLabel="Graha"
          rowHeaders={vargaHeatMatrix.rows}
          colHeaders={vargaHeatMatrix.cols}
          cells={vargaHeatMatrix.cells}
          maxValue={1}
          badgeLegend={VARGA_BADGE_LEGEND}
          enableLayerFilter={false}
          onCellClick={(cell) => cell.entityRef && onInspectEntity(cell.entityRef)}
        />

        {divergenceAndCf05Section}

        <AnalyticalDataGrid
          rows={filteredRows}
          columns={d1D9Columns}
          getRowKey={(r) => r.planet}
          onRowClick={(r) => onInspectEntity(r.entityRef)}
          caption="9-Planet Divisional Congruence Table (D1, D9 & D10) — Click any planet to inspect its full harmonic dignity."
        />

        {/* Vimshopaka Bala Multi-Scheme Breakdown */}
        <section className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-4 text-xs">
          <div className="ci-cq-split-header">
            <div className="ci-cq-split-header-main">
              <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
                <JyotishTerm term="Vimshopaka">Vimshopaka Bala</JyotishTerm> Multi-Scheme Breakdown
              </h3>
              <p className="text-[#716B60]">
                Weighted harmonic dignity across classical Parashari division groupings (scale / 20.0 · Shadow Nodes excluded)
              </p>
            </div>
            <div className="ci-cq-split-header-actions">
              <SlidingSegmentedControl
                size="sm"
                variant="oat-bar"
                shape="pill"
                layout="scroll"
                ariaLabel="Vimshopaka scheme selector"
                activeId={selectedScheme}
                onChange={(id) => setSelectedScheme(id as VimSchemeKey)}
                items={[
                  { id: 'shadvarga', label: 'Shadvarga' },
                  { id: 'saptavargiya', label: 'Saptavargiya' },
                  { id: 'dashavargiya', label: 'Dashavargiya' },
                  { id: 'shodashavarga', label: 'Shodashvarga' },
                ]}
              />
            </div>
          </div>

          {!hasSchemeData ? (
            <div className="rounded-2xl bg-[#F7F4EE] p-4 flex flex-wrap items-center justify-between gap-2">
              <AvailabilityStateBadge
                state="missing_input"
                label={`${humanize(selectedScheme)} Divisions Missing`}
                compact
              />
              <span className="text-[#716B60]">
                {missingDivs.length > 0
                  ? `Requires missing charts: ${missingDivs.join(', ')}`
                  : 'Summary ratios shown in the matrix above.'}
              </span>
            </div>
          ) : (
            <div className="divide-y divide-[#DED6C8] border-t border-[#DED6C8]">
              {Object.entries(scoresByPlanet).map(([planet, rawScore]) => {
                const sc = asRec(rawScore);
                const total = asNum(sc.totalPoints ?? sc.score ?? rawScore);
                const ratio = asNum(sc.ratio) ?? (total !== null ? total / 20 : null);
                const pct = ratio !== null ? Math.round(ratio * 100) : null;
                return (
                  <button
                    key={planet}
                    type="button"
                    onClick={() => onInspectEntity(`planet:${planet}`)}
                    className="w-full min-h-[48px] py-3 px-2 text-left hover:bg-[#F7F4EE] cursor-pointer ci-cq-row-stack"
                  >
                    <div className="flex items-center justify-between gap-2 min-w-0">
                      <span className="font-bold text-[#302E29] truncate">
                        {GRAHA_SYMBOLS[planet] || ''} {planet}
                      </span>
                      <span className="ci-num tabular-nums font-bold text-[#302E29] whitespace-nowrap shrink-0">
                        {total !== null ? `${total.toFixed(2)} / 20` : pct !== null ? `${pct}%` : '—'}
                      </span>
                    </div>
                    <div className="ci-cq-vimshopaka-bar h-2 rounded-full bg-[#EBE5DA] overflow-hidden">
                      {pct !== null && (
                        <div
                          className={`h-full rounded-full ${
                            pct >= 70 ? 'bg-[#477D64]' : pct >= 50 ? 'bg-[#B8965A]' : 'bg-[#A65349]'
                          }`}
                          style={{ width: `${Math.max(5, pct)}%` }}
                        />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Complete 16-Shodashvarga Catalog with Honest Missingness */}
        <section className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] ci-cq-card-pad space-y-3 text-xs">
          <div className="flex items-center justify-between gap-2 border-b border-[#DED6C8] pb-2.5">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-[#B8965A]" />
              <h3 className="ci-display text-[17px] font-semibold text-[#3D3830]">
                Shodashvarga (D1–D60) Availability &amp; Chart Snapshots
              </h3>
            </div>
            <span className="ci-num tabular-nums text-[11px] text-[#716B60]" title={extraDivisionsTitle}>
              {divisionsByCode.size > 0 ? shodashLoadedCount : returnedCount} / {SHODASHVARGA_CATALOG.length} active
              {extraDivisionCodes.length > 0
                ? ` · +${extraDivisionCodes.length} (${extraDivisionCodes.join(', ')})`
                : ''}
            </span>
          </div>

          <div className="ci-cq-grid-4 gap-3">
            {visibleCatalog.map((cat) => {
              const liveDiv = divisionsByCode.get(cat.code);
              const placements = asArr(liveDiv?.placements);
              if (!liveDiv) {
                return (
                  <div
                    key={cat.code}
                    className="rounded-2xl border border-[#DED6C8] bg-[#EBE5DA]/45 p-3.5 space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="ci-num tabular-nums font-semibold text-[#716B60] min-w-0 flex-1 leading-snug">
                        {cat.code} · {cat.name}
                      </span>
                      <AvailabilityStateBadge state="missing_input" label="Uncomputed" compact />
                    </div>
                    <p className="text-[11px] text-[#716B60]">{cat.domain}</p>
                  </div>
                );
              }

              return (
                <div
                  key={cat.code}
                  className="rounded-2xl border border-[#DED6C8] bg-[#F7F4EE] p-3.5 space-y-1.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="ci-num tabular-nums font-semibold text-[#8B6D34] min-w-0 flex-1 leading-snug">
                      {cat.code} · {cat.name}
                    </span>
                    <span className="font-medium text-[#302E29] whitespace-nowrap shrink-0">
                      Asc: {formatShortSign(liveDiv.ascendantSign)}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#716B60]">{cat.domain}</p>
                  <p className="text-[11px] text-[#5C5449]">
                    {placements
                      .slice(0, 5)
                      .map((pl) => `${String(pl.name || pl.planet)}: ${formatShortSign(pl.sign)}`)
                      .join(' · ') || 'Positions loaded'}
                  </p>
                </div>
              );
            })}
          </div>

          {returnedCount < 16 && (
            <p className="flex items-start gap-1.5 border-t border-[#DED6C8] pt-2.5 text-[11px] text-[#716B60]">
              <ShieldAlert className="h-3.5 w-3.5 text-[#B8965A] shrink-0 mt-0.5" />
              <span>
                Higher harmonic divisions not supplied by the ephemeris provider remain flagged as uncomputed rather than synthesized or approximated.
              </span>
            </p>
          )}
        </section>
      </ComparativeMatrixArchetype>
    </div>
  );
};

export default DivisionalIntelligenceWorkspace;
