import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Compass,
  Database,
  Layers,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import AnalyticalKundliPanel from '../AnalyticalKundliPanel';
import DiscoveryHighlightsStrip from '../DiscoveryHighlightsStrip';
import { computeAnalyticalDiscoveries } from '../discoveryEngine';
import DiscreteHeatMatrix, { type HeatMatrixBadge, type HeatMatrixCell } from '../DiscreteHeatMatrix';
import GovernanceLordshipMap from '../GovernanceLordshipMap';
import { formatConflictFamilyLabel, humanizeCopyText } from '../humanizeIntelligence';
import { useIntelligence } from '../IntelligenceContext';
import { type ClockLaneTrack } from '../MultiClockSwimlane';
import PlanetaryVisualAsset, { normalizePlanetaryBody } from '../PlanetaryVisualAsset';
import RankedBenchmarkStrip, {
  type RankedBenchmarkItem,
  type RankedExcludedItem,
} from '../RankedBenchmarkStrip';
import { AdaptiveSplitHeader } from '../ui/AdaptiveSplitHeader';
import { ModuleTabBar } from '../ui/ModuleTabBar';
import { CI_OBSIDIAN, CI_SELECTION } from '../intelligenceDesignTokens';
import {
  formatShortSign,
  resolvePillarAndView,
  type BridgeProvenanceClient,
  type ChartIntelligencePillarId,
  type ChartIntelligenceSliceKey,
  type ChartIntelligenceViewId,
  type IntelligenceViewDef,
  type PanelRenderContext,
} from '../intelligenceTypes';
import {
  asArr,
  asNum,
  asRec,
  cleanRef,
  humanize,
  InlineHouseFrameControl,
  InlineReferenceDateControl,
  JyotishTerm,
  normalizeEntityRef,
  PanelContextBar,
  type AnyRec,
} from './sharedHelpers';

function formatNakshatraDisplay(raw: unknown, explicitPada?: unknown): string {
  if (typeof raw === 'string') {
    const name = raw.trim() || '—';
    return explicitPada != null && name !== '—' ? `${name} P${String(explicitPada)}` : name;
  }
  const obj = asRec(raw);
  const name =
    (typeof obj.name === 'string' && obj.name.trim()) ||
    (typeof obj.nakshatra === 'string' && obj.nakshatra.trim()) ||
    (typeof obj.label === 'string' && obj.label.trim()) ||
    '—';
  const pada = explicitPada ?? obj.pada ?? null;
  return pada != null && name !== '—' ? `${name} P${String(pada)}` : name;
}

export interface OverviewWorkspaceProps {
  destination?: IntelligenceViewDef;
  viewId: string;
  data: AnyRec;
  bridge: BridgeProvenanceClient | null;
  isLabMode?: boolean;
  panelContext?: PanelRenderContext;
  onInspectEntity: (ref: string) => void;
  onNavigateView: (pillar: ChartIntelligencePillarId, view: ChartIntelligenceViewId) => void;
}

type OverviewTabId =
  | 'overview'
  | 'structural-signature'
  | 'highlights-contrasts'
  | 'reliability';

const OVERVIEW_TAB_ITEMS: Array<{ id: OverviewTabId; label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'structural-signature', label: 'Structural Signature' },
  { id: 'highlights-contrasts', label: 'Highlights & Contrasts' },
  { id: 'reliability', label: 'Reliability' },
];

export const OverviewWorkspace: React.FC<OverviewWorkspaceProps> = ({
  destination,
  data,
  bridge,
  isLabMode,
  panelContext,
  onInspectEntity,
  onNavigateView,
}) => {
  const {
    activeProfileId,
    summary,
    houseFrame,
    targetDate,
    isLabMode: ctxLabMode,
    comparedEntities,
    toggleComparedEntity,
    getCachedSlice,
    loadSlice,
  } = useIntelligence();
  const effectiveLabMode = isLabMode ?? ctxLabMode;
  const effectiveHouseFrame = panelContext?.effectiveHouseFrame ?? houseFrame;
  const effectiveTargetDate = panelContext?.effectiveTargetDate ?? targetDate;
  const sliceOpts = useMemo(
    () => ({ houseFrame: effectiveHouseFrame, targetDate: effectiveTargetDate }),
    [effectiveHouseFrame, effectiveTargetDate]
  );
  const [activeTab, setActiveTab] = useState<OverviewTabId>('overview');

  useEffect(() => {
    if (activeTab === 'structural-signature') {
      if (!getCachedSlice('structural', sliceOpts)) void loadSlice('structural', false, sliceOpts);
      if (!getCachedSlice('dispositors', sliceOpts)) void loadSlice('dispositors', false, sliceOpts);
    }
    if (activeTab === 'highlights-contrasts' && !getCachedSlice('conflicts', sliceOpts)) {
      void loadSlice('conflicts', false, sliceOpts);
    }
    if (activeTab === 'reliability' && !getCachedSlice('dependability', sliceOpts)) {
      void loadSlice('dependability', false, sliceOpts);
    }
  }, [activeProfileId, activeTab, getCachedSlice, loadSlice, sliceOpts]);

  const quickNav =
    !destination || destination.categoryId === 'overview' ? (
      <ModuleTabBar
        items={OVERVIEW_TAB_ITEMS}
        activeId={activeTab}
        onChange={(id) => setActiveTab(id as OverviewTabId)}
        ariaLabel="Chart Overview sections"
      />
    ) : null;

  const inlineFrameControl = (
    <InlineHouseFrameControl
      panelContext={panelContext}
      compact={Boolean(panelContext)}
    />
  );

  const birthChartCrossLinkBar = (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <span className="text-[11px] text-[#716B60] ci-num">
        {bridge?.ayanamsa || 'Lahiri'} Sidereal · Interactive Synthesis &amp; Kundli
      </span>
      <button
        type="button"
        onClick={() => onNavigateView('birth-chart', 'birth-chart-full')}
        className="inline-flex min-h-[32px] items-center gap-1.5 rounded-full border border-[#DED6C8] bg-[#FDFBF7] px-3 py-1 text-[11.5px] font-bold text-[#302E29] hover:border-[#B8965A] hover:bg-[#F1ECE3] transition-colors motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A]"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          className="h-3.5 w-3.5 shrink-0 text-[#B8965A]"
          aria-hidden="true"
        >
          <rect x="3" y="3" width="18" height="18" rx="1.5" />
          <path d="M3 3L21 21M21 3L3 21M12 3L21 12L12 21L3 12Z" />
        </svg>
        <span>Open Full Birth Chart</span>
        <ArrowUpRight className="h-3.5 w-3.5 text-[#8B7355] shrink-0" />
      </button>
    </div>
  );

  // ── Core Overview Data Extraction ───────────────────────────────────────────
  const anchors = asRec(data.anchors);
  const asc = asRec(anchors.ascendant);
  const sun = asRec(anchors.sun);
  const moon = asRec(anchors.moon);
  const stack = asRec(data.activeDashaStack);
  const intervals = asArr(data.activeIntervals);
  const domainPulse = asArr(data.domainPulse);
  const counts = asRec(data.configurationCounts);
  const robustCounts = asRec(data.robustCoreCounts);

  const tracks: ClockLaneTrack[] = intervals.slice(0, 3).map((iv, idx) => ({
    clockId: `vim-${idx}`,
    clockName: String(iv.level || 'Dasha').toUpperCase(),
    activeLabel: String(iv.lord || '—'),
    startIso: String(iv.startUtc || ''),
    endIso: String(iv.endUtcExclusive || ''),
    progressFraction:
      typeof iv.progressFraction === 'number' && Number.isFinite(iv.progressFraction)
        ? iv.progressFraction
        : null,
    supportTone: 'neutral',
    entityRef: iv.lord ? `planet:${String(iv.lord)}` : undefined,
  }));

  const shadbalaRankings = asArr(data.shadbalaRankings);
  const excludedNodes = asArr<string>(data.shadowNodesExcluded);
  const governanceHubs = asArr(data.structuralGovernanceHubs);
  const houseExtremes = asRec(data.houseExtremes);
  const savByHouse: Record<string, unknown> = (() => {
    const raw = houseExtremes.savByHouse;
    if (Array.isArray(raw)) {
      const map: Record<string, unknown> = {};
      for (const entry of raw) {
        const rec = asRec(entry);
        const hNum = asNum(rec.houseNumber ?? rec.house);
        const bindus = asNum(rec.savBindus ?? rec.sav ?? rec.points ?? rec.bindus);
        if (hNum != null && bindus != null) {
          map[String(hNum)] = bindus;
        }
      }
      return map;
    }
    const rec = asRec(raw);
    const map: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(rec)) {
      if (typeof v === 'number' && Number.isFinite(v)) {
        map[k] = v;
      } else {
        const sub = asRec(v);
        const bindus = asNum(sub.savBindus ?? sub.sav ?? sub.points ?? sub.bindus);
        if (bindus != null) map[k] = bindus;
      }
    }
    return map;
  })();
  const strongestSavHouse = asRec(houseExtremes.strongestSavHouse ?? houseExtremes.highestSav);
  const weakestSavHouse = asRec(houseExtremes.weakestSavHouse ?? houseExtremes.lowestSav);
  const d1VsD9Contrasts = asArr(data.d1VsD9Contrasts);
  const rankedDiscoveriesRaw = asArr(data.rankedDiscoveries);
  const footprintRows = asArr(data.planetHouseFootprintMatrix);
  const structProfile = asRec(data.chartStructureProfile);
  const qualifiedYogasPreview = asArr(data.qualifiedYogasPreview);
  const doshaHighlightsPreview = asArr(data.doshaHighlightsPreview);

  const rankedCapacityItems: RankedBenchmarkItem[] = [];
  const unavailableCapacityItems: RankedExcludedItem[] = [];
  for (const row of shadbalaRankings) {
    const planet = String(row.planet || 'Planet');
    const ratio = asNum(row.bphsRatio ?? row.bphsUncappedRatio);
    const totalRupas = asNum(row.totalRupas);
    const minRupas = asNum(row.bphsMinRupas);
    const dignityStr = row.d1Dignity || row.dignity;
    const subtitle = [
      row.sign ? formatShortSign(row.sign) : null,
      row.house != null ? `H${String(row.house)}` : null,
      dignityStr ? humanize(dignityStr) : null,
    ]
      .filter(Boolean)
      .join(' · ');

    if (ratio == null) {
      unavailableCapacityItems.push({
        id: planet,
        entityRef: String(row.entityRef || `planet:${planet}`),
        label: planet,
        reason: `${subtitle ? `${subtitle} · ` : ''}Shadbala ratio unavailable (never coerced to 0.00×)`,
      });
      continue;
    }

    rankedCapacityItems.push({
      id: planet,
      entityRef: String(row.entityRef || `planet:${planet}`),
      label: planet,
      subtitle,
      value: ratio,
      formattedValue: `${ratio.toFixed(2)}×`,
      secondaryMetric:
        totalRupas != null && minRupas != null
          ? `${totalRupas.toFixed(1)}/${minRupas.toFixed(1)}R`
          : undefined,
      polarity: ratio >= 1 ? 'support' : ratio >= 0.85 ? 'mixed' : 'constraint',
    });
  }

  const sortedCapacity = [...rankedCapacityItems].sort((a, b) => b.value - a.value);
  const topCapacityItem = sortedCapacity[0] ?? null;
  const lowestCapacityItem = sortedCapacity[sortedCapacity.length - 1] ?? null;

  const excludedTray: RankedExcludedItem[] = [
    ...(excludedNodes.length > 0 ? excludedNodes : ['Rahu', 'Ketu']).map((n) => ({
      id: String(n),
      entityRef: `planet:${String(n)}`,
      label: String(n),
      reason: effectiveLabMode
        ? 'Shadow Node — evaluated via 7D NCI axis, never coerced to Shadbala 0'
        : 'Shadow Node — evaluated by dispositor & nodal axis, not Shadbala',
    })),
    ...unavailableCapacityItems,
  ];

  const occupiedHouseByPlanet: Record<string, number | null> = {};
  for (const r of shadbalaRankings) {
    if (r.planet && r.house != null) {
      occupiedHouseByPlanet[String(r.planet)] = Number(r.house);
    }
  }
  for (const fp of footprintRows) {
    const pName = String(fp.planet || '');
    const occ = asArr<number>(fp.occupiedHouses);
    if (pName && occ.length > 0 && occupiedHouseByPlanet[pName] == null) {
      occupiedHouseByPlanet[pName] = Number(occ[0]);
    }
  }

  const footprintRowHeaders = footprintRows.map((fp) => ({
    key: String(fp.planet),
    label: String(fp.planet),
  }));
  const footprintColHeaders = Array.from({ length: 12 }, (_, idx) => ({
    key: String(idx + 1),
    label: `H${idx + 1}`,
  }));
  const footprintCells: HeatMatrixCell[] = [];
  for (const fp of footprintRows) {
    const pName = String(fp.planet || '');
    const houseCells = asArr(fp.houses);
    for (let hNum = 1; hNum <= 12; hNum++) {
      const cell = houseCells.find((c) => Number(c.houseNumber) === hNum);
      const types = asArr<string>(cell?.types);
      const occ = types.includes('occupied') || asArr<number>(fp.occupiedHouses).includes(hNum);
      const gov = types.includes('governed') || asArr<number>(fp.governedHouses).includes(hNum);
      const asp = types.includes('aspected') || asArr<number>(fp.aspectedHouses).includes(hNum);
      const badges: HeatMatrixBadge[] = [];
      if (occ) badges.push({ code: 'O', layer: 'occupied', label: 'Occupied', tone: 'support' });
      if (gov) badges.push({ code: 'G', layer: 'governed', label: 'Governed', tone: 'structural' });
      if (asp) badges.push({ code: 'A', layer: 'aspected', label: 'Aspected', tone: 'neutral' });
      const count = badges.length;
      footprintCells.push({
        rowKey: pName,
        colKey: String(hNum),
        value: count > 0 ? count / 3 : 0,
        displayValue: badges.map((b) => b.code).join('+') || '·',
        badges,
        polarity: occ ? 'support' : gov ? 'structural' : asp ? 'neutral' : 'neutral',
        entityRef: count > 0 ? `house:${hNum}` : `planet:${pName}`,
        tooltip:
          count > 0
            ? `${pName} → House ${hNum}: ${badges.map((b) => b.label).join(', ')}`
            : `${pName} has no direct O/G/A tie to House ${hNum}`,
      });
    }
  }

  const rankedDiscoveries = (() => {
    if (rankedDiscoveriesRaw.length > 0) return rankedDiscoveriesRaw.slice(0, 5);
    const derived: AnyRec[] = [];
    if (topCapacityItem) {
      derived.push({
        id: 'disc-top-capacity',
        kind: 'capacity_peak',
        entityRef: topCapacityItem.entityRef,
        title: `Peak Capacity: ${topCapacityItem.label} (${topCapacityItem.formattedValue})`,
        detail: `${topCapacityItem.label} leads classical planetary delivery strength at ${topCapacityItem.formattedValue} classical BPHS minimum.`,
        targetCategoryId: 'planets',
        targetViewId: 'planet-by-planet-explorer',
      });
    }
    if (d1VsD9Contrasts[0]) {
      const c = d1VsD9Contrasts[0];
      derived.push({
        id: 'disc-d1-d9',
        kind: 'd1_d9_contrast',
        entityRef: String(c.entityRef || `planet:${String(c.planet || 'Jupiter')}`),
        title: `${String(c.planet)}: D1 ${String(c.d1Dignity || '')} → D9 ${String(c.d9Dignity || '')}`,
        detail: `Divisional shift across Rashi and Navamsa alters long-arc maturation.`,
        targetCategoryId: 'divisional',
        targetViewId: 'reinforcement-contradictions',
      });
    }
    if (strongestSavHouse.houseNumber != null) {
      derived.push({
        id: 'disc-sav-peak',
        kind: 'sav_peak',
        entityRef: `house:${String(strongestSavHouse.houseNumber)}`,
        title: `SAV Concentration: House ${String(strongestSavHouse.houseNumber)} (${String(strongestSavHouse.savBindus ?? '—')} pt)`,
        detail: `Highest Sarvashtakavarga natal bindu support across the 12-house frame.`,
        targetCategoryId: 'houses',
        targetViewId: 'house-overview',
      });
    }
    return derived;
  })();

  const isOverriddenOverview =
    effectiveHouseFrame !== houseFrame || effectiveTargetDate !== targetDate;
  const discoveryHighlights = useMemo(
    () =>
      computeAnalyticalDiscoveries(
        !isOverriddenOverview && summary?.overview ? summary : { overview: data },
        (sk) => getCachedSlice(sk as ChartIntelligenceSliceKey, sliceOpts)
      ),
    [isOverriddenOverview, summary, data, getCachedSlice, sliceOpts]
  );

  const elementsRec = asRec(structProfile.elements);
  const modalitiesRec = asRec(structProfile.modalities);
  const angularityRec = asRec(structProfile.angularity);
  const hemispheresRec = asRec(structProfile.hemispheres);
  const sectRec = asRec(structProfile.sect);
  const multiFactorRobust = asRec(structProfile.robustnessMultiFactor);
  const robustMultiCounts = asRec(multiFactorRobust.robustCoreCounts);

  const structuralCached = getCachedSlice('structural', sliceOpts);
  const dispositorsCached = getCachedSlice('dispositors', sliceOpts);
  const conflictsCached = getCachedSlice('conflicts', sliceOpts);
  const dependabilityCached = getCachedSlice('dependability', sliceOpts);

  const structuralSlice = asRec(structuralCached?.data);
  const dispositorsSlice = asRec(dispositorsCached?.data);
  const conflictsSlice = asRec(conflictsCached?.data);
  const dependabilitySlice = asRec(dependabilityCached?.data);

  const primaryDasha = tracks[0] ?? null;
  const secondaryDasha = tracks[1] ?? null;
  const thirdDasha = tracks[2] ?? null;

  // ── TAB 2: STRUCTURAL SIGNATURE ─────────────────────────────────────────────
  if (activeTab === 'structural-signature') {
    const collectiveCores = asArr<AnyRec>(structuralSlice.collectivePlanetaryCores);
    const d1Disp = asRec(dispositorsSlice.d1Dispositor);
    const rawAuthorityConc = structuralSlice.authorityConcentration;
    const authorityScopes: AnyRec[] = Array.isArray(rawAuthorityConc)
      ? rawAuthorityConc.map(asRec)
      : rawAuthorityConc && typeof rawAuthorityConc === 'object'
      ? Object.values(asRec(rawAuthorityConc)).map(asRec)
      : [];
    const primaryAuthScope =
      authorityScopes.find(
        (s) => String(s.scope || '') === 'dispositional_authority' && asArr(s.shares).length > 0
      ) ??
      authorityScopes.find((s) => asArr(s.shares).length > 0) ??
      null;
    const authorityConc = asRec(rawAuthorityConc);
    const authRankings = primaryAuthScope
      ? asArr<AnyRec>(primaryAuthScope.shares)
      : asArr<AnyRec>(
          authorityConc.rankings ??
            authorityConc.entries ??
            authorityConc.topAuthorities ??
            authorityConc.shares
        );
    const derivedDominantEntityId =
      (authorityConc.dominantEntityId ? String(authorityConc.dominantEntityId) : null) ??
      (asArr<string>(primaryAuthScope?.topHubEntityIds)[0] ?? null);
    const derivedConcentrationClass =
      authorityConc.concentrationClass ??
      (typeof primaryAuthScope?.herfindahlConcentrationC === 'number'
        ? primaryAuthScope.herfindahlConcentrationC >= 0.28
          ? 'concentrated'
          : primaryAuthScope.herfindahlConcentrationC >= 0.18
          ? 'moderately_concentrated'
          : 'distributed'
        : null);
    const singleFinalId = d1Disp.hasSingleFinalDispositor
      ? String(d1Disp.singleFinalDispositorEntityId || '')
      : null;
    const d1Dci = asNum(d1Disp.dci);
    const terminalBasins = asArr<AnyRec>(d1Disp.terminalBasins);

    const eastCount =
      asNum(asRec(hemispheresRec.easternH10ToH3).count) ?? asNum(hemispheresRec.easternH10ToH3) ?? 0;
    const westCount =
      asNum(asRec(hemispheresRec.westernH4ToH9).count) ?? asNum(hemispheresRec.westernH4ToH9) ?? 0;
    const upperCount =
      asNum(asRec(hemispheresRec.upperHorizonH7ToH12).count) ??
      asNum(hemispheresRec.upperHorizonH7ToH12) ??
      0;
    const lowerCount =
      asNum(asRec(hemispheresRec.lowerHorizonH1ToH6).count) ??
      asNum(hemispheresRec.lowerHorizonH1ToH6) ??
      0;

    return (
      <div className="ci-cq min-w-0 space-y-5">
        {quickNav}
        <PanelContextBar panelContext={panelContext} />
        {inlineFrameControl}

        <section className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] ci-cq-card-pad space-y-5">
          <AdaptiveSplitHeader
            className="border-b border-[#DED6C8] pb-3.5"
            eyebrow={
              <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-[#B8965A]">
                <Layers className="h-3.5 w-3.5" />
                <span>Executive Structural Balance</span>
              </span>
            }
            title={
              <h2 className="ci-display text-[20px] font-semibold text-[#3D3830]">
                Structural Signature
              </h2>
            }
            subtitle={
              <p className="text-[11.5px] text-[#716B60]">
                Elements, modalities, angularity, hemispheres, chart sect, dominant hubs, and governance concentration
              </p>
            }
            actions={
              <button
                type="button"
                onClick={() => onNavigateView('structure', 'dominant-planetary-cores')}
                className="min-h-[36px] inline-flex items-center gap-1.5 rounded-xl bg-[#25221E] px-3.5 py-1.5 text-xs font-extrabold text-[#FAF7F2] hover:bg-[#332E28] cursor-pointer whitespace-nowrap"
              >
                <span>Open Full Chart Structure</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-[#B8965A]" />
              </button>
            }
          />

          {/* 3-Card Balance Overview */}
          <div className="ci-cq-grid-3 gap-3.5">
            {/* Elements & Modalities */}
            <div className="rounded-2xl border border-[#DED6C8] bg-[#FAF7F2] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#3D3830]">
                  Elements &amp; Modalities
                </p>
                <span className="text-[10.5px] font-semibold text-[#8B6D34] capitalize">
                  {humanize(structProfile.lagnaElement || '—')} Lagna
                </span>
              </div>
              <div className="grid grid-cols-4 gap-2 text-xs">
                {(['fire', 'earth', 'air', 'water'] as const).map((el) => (
                  <div key={el} className="border-t border-[#DED6C8] pt-1.5">
                    <span className="block capitalize text-[10.5px] text-[#716B60]">{el}</span>
                    <strong className="ci-num text-sm text-[#3D3830]">
                      {asNum(asRec(elementsRec[el]).count) ?? 0}
                    </strong>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-3 gap-2 border-t border-[#DED6C8] pt-2 text-[11px]">
                <div>
                  <span className="text-[#716B60] block text-[10px]">Movable</span>
                  <strong className="ci-num text-[#3D3830]">
                    {asNum(asRec(modalitiesRec.movable).count) ?? 0}
                  </strong>
                </div>
                <div>
                  <span className="text-[#716B60] block text-[10px]">Fixed</span>
                  <strong className="ci-num text-[#3D3830]">
                    {asNum(asRec(modalitiesRec.fixed).count) ?? 0}
                  </strong>
                </div>
                <div>
                  <span className="text-[#716B60] block text-[10px]">Dual</span>
                  <strong className="ci-num text-[#3D3830]">
                    {asNum(asRec(modalitiesRec.dual).count) ?? 0}
                  </strong>
                </div>
              </div>
            </div>

            {/* Angularity, Hemispheres & Chart Sect */}
            <div className="rounded-2xl border border-[#DED6C8] bg-[#FAF7F2] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#3D3830]">
                  Hemispheres &amp; Sect
                </p>
                <span className="text-[10.5px] font-semibold text-[#2D6A4F] capitalize">
                  {humanize(sectRec.chartSect || 'day')} chart
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="rounded-xl border border-[#DED6C8]/80 bg-[#FDFBF7] px-2.5 py-1.5">
                  <span className="block text-[10px] text-[#716B60]">East / West</span>
                  <strong className="ci-num text-[#3D3830]">
                    {eastCount} E · {westCount} W
                  </strong>
                </div>
                <div className="rounded-xl border border-[#DED6C8]/80 bg-[#FDFBF7] px-2.5 py-1.5">
                  <span className="block text-[10px] text-[#716B60]">Upper / Lower</span>
                  <strong className="ci-num text-[#3D3830]">
                    {upperCount} ↑ · {lowerCount} ↓
                  </strong>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2 border-t border-[#DED6C8] pt-2 text-[11px]">
                <div>
                  <span className="block text-[10px] text-[#716B60]">Kendra</span>
                  <strong className="ci-num text-[#3D3830]">
                    {asNum(asRec(angularityRec.kendra).count) ?? asNum(angularityRec.kendra) ?? 0}
                  </strong>
                </div>
                <div>
                  <span className="block text-[10px] text-[#716B60]">Panapara</span>
                  <strong className="ci-num text-[#3D3830]">
                    {asNum(asRec(angularityRec.panapara).count) ?? asNum(angularityRec.panapara) ?? 0}
                  </strong>
                </div>
                <div>
                  <span className="block text-[10px] text-[#716B60]">Apoklima</span>
                  <strong className="ci-num text-[#3D3830]">
                    {asNum(asRec(angularityRec.apoklima).count) ?? asNum(angularityRec.apoklima) ?? 0}
                  </strong>
                </div>
              </div>
            </div>

            {/* Dominant Planetary Hubs & Final Dispositor */}
            <div className="rounded-2xl border border-[#DED6C8] bg-[#FAF7F2] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#3D3830]">
                  Dominant Hubs &amp; Dispositor
                </p>
                {d1Dci != null && (
                  <span className="ci-num text-[10.5px] font-bold text-[#8B6D34]">
                    DCI {d1Dci.toFixed(2)}
                  </span>
                )}
              </div>

              {singleFinalId ? (
                <div className="rounded-xl border border-[#B8965A]/35 bg-[#FDFBF7] px-3 py-2 space-y-1">
                  <span className="block text-[10px] uppercase tracking-wider font-semibold text-[#8B6D34]">
                    Single Final Dispositor
                  </span>
                  <button
                    type="button"
                    onClick={() => onInspectEntity(normalizeEntityRef(singleFinalId))}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#3D3830] hover:text-[#8B6D34] cursor-pointer"
                  >
                    <span>{cleanRef(singleFinalId)}</span>
                    <ArrowUpRight className="h-3 w-3 text-[#B8965A]" />
                  </button>
                </div>
              ) : (
                <div className="rounded-xl border border-[#DED6C8] bg-[#FDFBF7] px-3 py-2 space-y-1">
                  <span className="block text-[10px] uppercase tracking-wider font-semibold text-[#716B60]">
                    Terminal Basins &amp; Hubs
                  </span>
                  <p className="text-xs font-bold text-[#3D3830] ci-num">
                    {collectiveCores.length || terminalBasins.length || governanceHubs.length} structural hubs
                  </p>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5C5449]">
                <span>
                  <strong className="ci-num text-[#2D6A4F]">
                    {String(robustMultiCounts.robustFindingsCount ?? robustCounts.robustFindingsCount ?? '—')}
                  </strong>{' '}
                  robust signals
                </span>
                <button
                  type="button"
                  onClick={() => onNavigateView('foundations', 'sign-occupancy-governance')}
                  className="font-bold text-[#8B6D34] hover:text-[#3D3830] cursor-pointer"
                >
                  Signs &amp; Elements →
                </button>
              </div>
            </div>
          </div>

          {/* Dominant Planetary Cores + Authority Concentration Strip */}
          {(collectiveCores.length > 0 || authRankings.length > 0 || authorityConc.dominantEntityId) && (
            <div className="ci-cq-grid-2 gap-3.5">
              {collectiveCores.length > 0 && (
                <div className="rounded-2xl border border-[#DED6C8] bg-[#FAF7F2] p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#3D3830]">
                      Dominant Planetary Core Basins ({collectiveCores.length})
                    </h3>
                    <button
                      type="button"
                      onClick={() => onNavigateView('structure', 'dominant-planetary-cores')}
                      className="text-[11px] font-bold text-[#8B6D34] hover:text-[#3D3830] cursor-pointer"
                    >
                      Inspect Graph →
                    </button>
                  </div>
                  <div className="space-y-2">
                    {collectiveCores.slice(0, 3).map((core, idx) => {
                      const members = asArr<string>(core.memberEntities);
                      const inbound = asArr<string>(core.externalInboundDependents);
                      return (
                        <div
                          key={String(core.coreId || idx)}
                          className="rounded-xl border border-[#DED6C8] bg-[#FDFBF7] px-3 py-2 space-y-1"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {members.map((m) => (
                                <button
                                  key={m}
                                  type="button"
                                  onClick={() => onInspectEntity(normalizeEntityRef(m))}
                                  className="text-xs font-bold text-[#3D3830] hover:text-[#B8965A] cursor-pointer"
                                >
                                  {cleanRef(m)}
                                </button>
                              ))}
                            </div>
                            <span className="ci-num text-[10.5px] text-[#716B60]">
                              {inbound.length} dependent(s)
                            </span>
                          </div>
                          {core.conditionSummary && (
                            <p className="text-[11px] text-[#5C5449]">
                              {humanizeCopyText(String(core.conditionSummary), effectiveLabMode)}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="rounded-2xl border border-[#DED6C8] bg-[#FAF7F2] p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#3D3830]">
                    Authority Concentration
                  </h3>
                  <button
                    type="button"
                    onClick={() => onNavigateView('structure', 'structural-authority')}
                    className="text-[11px] font-bold text-[#8B6D34] hover:text-[#3D3830] cursor-pointer"
                  >
                    Authority Matrix →
                  </button>
                </div>
                {authRankings.length > 0 ? (
                  <div className="divide-y divide-[#DED6C8]">
                    {authRankings.slice(0, 4).map((item, idx) => {
                      const ref = normalizeEntityRef(String(item.entityId || item.planet || `planet:${idx}`));
                      const share = asNum(item.authorityShare ?? item.share ?? item.weight);
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => onInspectEntity(ref)}
                          className="w-full py-2 flex items-center justify-between gap-2 text-left text-xs hover:text-[#8B6D34] cursor-pointer"
                        >
                          <span className="font-bold text-[#3D3830]">
                            {String(item.label || cleanRef(ref))}
                          </span>
                          <span className="ci-num font-semibold text-[#5C5449]">
                            {share != null
                              ? `${Math.round(share <= 1 ? share * 100 : share)}% share`
                              : humanize(item.classification || item.tier || 'Hub')}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="space-y-2 text-xs text-[#5C5449]">
                    <p>
                      Governance is distributed across{' '}
                      <strong className="ci-num text-[#3D3830]">{governanceHubs.length}</strong> active Bhavesha hubs
                      {derivedConcentrationClass
                        ? ` (${humanize(derivedConcentrationClass)})`
                        : '.'}
                    </p>
                    {derivedDominantEntityId && (
                      <button
                        type="button"
                        onClick={() =>
                          onInspectEntity(normalizeEntityRef(String(derivedDominantEntityId)))
                        }
                        className="inline-flex items-center gap-1 font-bold text-[#8B6D34] hover:text-[#3D3830] cursor-pointer"
                      >
                        <span>Primary Authority: {cleanRef(derivedDominantEntityId)}</span>
                        <ArrowUpRight className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          <GovernanceLordshipMap
            hubs={governanceHubs}
            savByHouse={savByHouse}
            occupiedHouseByPlanet={occupiedHouseByPlanet}
            isLabMode={effectiveLabMode}
            onInspectEntity={onInspectEntity}
          />
        </section>
      </div>
    );
  }

  // ── TAB 3: HIGHLIGHTS & CONTRASTS ───────────────────────────────────────────
  if (activeTab === 'highlights-contrasts') {
    const cirRecords = asArr<AnyRec>(conflictsSlice.cirRecords);
    const totalCirs = asNum(conflictsSlice.totalCirs) ?? cirRecords.length;
    const isLoadingConflicts = !conflictsCached;

    return (
      <div className="ci-cq min-w-0 space-y-5">
        {quickNav}
        <PanelContextBar panelContext={panelContext} />
        {inlineFrameControl}

        <section className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] ci-cq-card-pad space-y-5">
          <AdaptiveSplitHeader
            className="border-b border-[#DED6C8] pb-3.5"
            eyebrow={
              <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-[#B8965A]">
                <ShieldAlert className="h-3.5 w-3.5" />
                <span>Executive Synthesis</span>
              </span>
            }
            title={
              <h2 className="ci-display text-[20px] font-semibold text-[#3D3830]">
                Highlights &amp; Contrasts
              </h2>
            }
            subtitle={
              <p className="text-[11.5px] text-[#716B60]">
                Notable strengths vs. frictions, D1 vs. D9 maturation shifts, and active competing influences
              </p>
            }
            actions={
              <button
                type="button"
                onClick={() => onNavigateView('reliability', 'conflict-reconciliation')}
                className="min-h-[36px] inline-flex items-center gap-1.5 rounded-xl bg-[#25221E] px-3.5 py-1.5 text-xs font-extrabold text-[#FAF7F2] hover:bg-[#332E28] cursor-pointer whitespace-nowrap"
              >
                <span>Open Full Conflicting Influences</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-[#B8965A]" />
              </button>
            }
          />

          {/* 1. Notable Strengths vs Frictions Side-by-Side */}
          <div className="ci-cq-grid-2 gap-4">
            <div className="rounded-2xl border border-[#2D6A4F]/25 bg-[rgba(45,106,79,0.04)] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#2D6A4F]">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Notable Strengths &amp; Support</span>
                </span>
                <button
                  type="button"
                  onClick={() => onNavigateView('yogas-doshas', 'qualified-yoga-inventory')}
                  className="text-xs font-bold text-[#2D6A4F] hover:underline cursor-pointer"
                >
                  Yogas ({String(counts.qualifiedYogasCount ?? qualifiedYogasPreview.length)}) →
                </button>
              </div>

              <div className="space-y-2">
                {topCapacityItem && (
                  <button
                    type="button"
                    onClick={() => onInspectEntity(topCapacityItem.entityRef)}
                    className="w-full rounded-xl border border-[#2D6A4F]/20 bg-[#FDFBF7] px-3 py-2 text-left flex items-center justify-between gap-2 text-xs hover:border-[#2D6A4F] cursor-pointer"
                  >
                    <div>
                      <span className="font-bold text-[#3D3830] block">
                        Top Capacity: {topCapacityItem.label}
                      </span>
                      <span className="text-[11px] text-[#716B60]">{topCapacityItem.subtitle}</span>
                    </div>
                    <span className="ci-num font-bold text-[#2D6A4F] shrink-0">
                      {topCapacityItem.formattedValue}
                    </span>
                  </button>
                )}

                {strongestSavHouse.houseNumber != null && (
                  <button
                    type="button"
                    onClick={() => onInspectEntity(`house:${String(strongestSavHouse.houseNumber)}`)}
                    className="w-full rounded-xl border border-[#2D6A4F]/20 bg-[#FDFBF7] px-3 py-2 text-left flex items-center justify-between gap-2 text-xs hover:border-[#2D6A4F] cursor-pointer"
                  >
                    <span className="font-bold text-[#3D3830]">
                      Peak SAV House: House {String(strongestSavHouse.houseNumber)}
                    </span>
                    <span className="ci-num font-bold text-[#2D6A4F] shrink-0">
                      {String(strongestSavHouse.savBindus ?? '—')} pt
                    </span>
                  </button>
                )}

                {qualifiedYogasPreview.slice(0, 3).map((yg, idx) => {
                  const title = String(yg.name || yg.title || yg.yogaName || `Qualified Yoga ${idx + 1}`);
                  const desc = yg.summary || yg.conditionSummary || yg.category;
                  const ref = yg.primaryEntityId
                    ? normalizeEntityRef(String(yg.primaryEntityId))
                    : null;
                  return (
                    <div
                      key={String(yg.id || idx)}
                      className="rounded-xl border border-[#DED6C8] bg-[#FDFBF7] px-3 py-2 text-xs space-y-0.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-[#3D3830]">{title}</span>
                        {ref && (
                          <button
                            type="button"
                            onClick={() => onInspectEntity(ref)}
                            className="text-[10.5px] font-bold text-[#2D6A4F] hover:underline cursor-pointer"
                          >
                            Inspect
                          </button>
                        )}
                      </div>
                      {desc && (
                        <p className="text-[11px] text-[#5C5449]">
                          {humanizeCopyText(String(desc), effectiveLabMode)}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-2xl border border-[#9E4438]/25 bg-[rgba(158,68,56,0.04)] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#9E4438]">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  <span>Frictions &amp; Watchpoints</span>
                </span>
                <button
                  type="button"
                  onClick={() => onNavigateView('yogas-doshas', 'dosha-inventory')}
                  className="text-xs font-bold text-[#9E4438] hover:underline cursor-pointer"
                >
                  Doshas ({String(counts.qualifiedDoshasCount ?? doshaHighlightsPreview.length)}) →
                </button>
              </div>

              <div className="space-y-2">
                {lowestCapacityItem && lowestCapacityItem.id !== topCapacityItem?.id && (
                  <button
                    type="button"
                    onClick={() => onInspectEntity(lowestCapacityItem.entityRef)}
                    className="w-full rounded-xl border border-[#9E4438]/20 bg-[#FDFBF7] px-3 py-2 text-left flex items-center justify-between gap-2 text-xs hover:border-[#9E4438] cursor-pointer"
                  >
                    <div>
                      <span className="font-bold text-[#3D3830] block">
                        Lightest Capacity: {lowestCapacityItem.label}
                      </span>
                      <span className="text-[11px] text-[#716B60]">{lowestCapacityItem.subtitle}</span>
                    </div>
                    <span className="ci-num font-bold text-[#9E4438] shrink-0">
                      {lowestCapacityItem.formattedValue}
                    </span>
                  </button>
                )}

                {weakestSavHouse.houseNumber != null &&
                  weakestSavHouse.houseNumber !== strongestSavHouse.houseNumber && (
                    <button
                      type="button"
                      onClick={() => onInspectEntity(`house:${String(weakestSavHouse.houseNumber)}`)}
                      className="w-full rounded-xl border border-[#9E4438]/20 bg-[#FDFBF7] px-3 py-2 text-left flex items-center justify-between gap-2 text-xs hover:border-[#9E4438] cursor-pointer"
                    >
                      <span className="font-bold text-[#3D3830]">
                        Leanest SAV House: House {String(weakestSavHouse.houseNumber)}
                      </span>
                      <span className="ci-num font-bold text-[#9E4438] shrink-0">
                        {String(weakestSavHouse.savBindus ?? '—')} pt
                      </span>
                    </button>
                  )}

                {doshaHighlightsPreview.slice(0, 3).map((dh, idx) => {
                  const title = String(dh.name || dh.title || dh.doshaName || `Watchpoint ${idx + 1}`);
                  const desc = dh.summary || dh.conditionSummary || dh.status;
                  return (
                    <div
                      key={String(dh.id || idx)}
                      className="rounded-xl border border-[#DED6C8] bg-[#FDFBF7] px-3 py-2 text-xs space-y-0.5"
                    >
                      <span className="font-bold text-[#3D3830] block">{title}</span>
                      {desc && (
                        <p className="text-[11px] text-[#5C5449]">
                          {humanizeCopyText(String(desc), effectiveLabMode)}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 2. Key D1 vs D9 Contrasts & Competing Influences Side-by-Side */}
          <div className="ci-cq-grid-2 gap-4">
            <div className="rounded-2xl border border-[#DED6C8] bg-[#FAF7F2] p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#3D3830]">
                  Key D1 vs D9 Maturation Contrasts ({d1VsD9Contrasts.length})
                </h3>
                <button
                  type="button"
                  onClick={() => onNavigateView('divisional', 'reinforcement-contradictions')}
                  className="text-xs font-bold text-[#8B6D34] hover:text-[#3D3830] cursor-pointer"
                >
                  Full D1–D9 Audit →
                </button>
              </div>
              {d1VsD9Contrasts.length === 0 ? (
                <p className="text-xs text-[#716B60]">No major D1 vs D9 divergence flagged.</p>
              ) : (
                <div className="divide-y divide-[#DED6C8]">
                  {d1VsD9Contrasts.slice(0, 7).map((c, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() =>
                        onInspectEntity(String(c.entityRef || `planet:${String(c.planet || 'Sun')}`))
                      }
                      className="w-full py-2 text-left flex items-center justify-between gap-2 hover:text-[#8B6D34] cursor-pointer text-xs"
                    >
                      <span className="font-bold text-[#3D3830] inline-flex items-center gap-1.5">
                        <span>{String(c.planet || 'Planet')}</span>
                        {Boolean(c.isVargottama) && (
                          <span className="rounded-full border border-[#2D6A4F]/30 bg-[rgba(45,106,79,0.08)] px-1.5 py-0.5 text-[9.5px] font-bold text-[#2D6A4F]">
                            Vargottama
                          </span>
                        )}
                      </span>
                      <span className="ci-num text-[#5C5449]">
                        D1 {c.d1Sign ? formatShortSign(c.d1Sign) : ''} {String(c.d1Dignity || '—')} → D9{' '}
                        {c.d9Sign ? formatShortSign(c.d9Sign) : ''} {String(c.d9Dignity || '—')}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-[#DED6C8] bg-[#FAF7F2] p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#3D3830]">
                  Major Competing Influences ({totalCirs})
                </h3>
                <button
                  type="button"
                  onClick={() => onNavigateView('reliability', 'conflict-reconciliation')}
                  className="text-xs font-bold text-[#8B6D34] hover:text-[#3D3830] cursor-pointer"
                >
                  Inspect All →
                </button>
              </div>
              {isLoadingConflicts ? (
                <div className="space-y-2">
                  <div className="h-14 animate-pulse rounded-xl bg-[#EBE5DA]/75" />
                  <div className="h-14 animate-pulse rounded-xl bg-[#EBE5DA]/60" />
                </div>
              ) : cirRecords.length === 0 ? (
                <p className="text-xs text-[#716B60]">
                  No competing signal records active across evaluated axes.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {cirRecords.slice(0, 4).map((cir, idx) => {
                    const familyLabel = formatConflictFamilyLabel(
                      String(cir.familyId || 'CF01'),
                      effectiveLabMode
                    );
                    const entities = asArr<string>(cir.entitiesInvolved);
                    return (
                      <div
                        key={String(cir.cirId || idx)}
                        className="rounded-xl border border-[#DED6C8] bg-[#FDFBF7] p-3 space-y-2 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#8B6D34]">
                            {familyLabel}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              cir.unresolved
                                ? 'border border-[#B8965A]/40 bg-[#B8965A]/[0.12] text-[#8B6D34]'
                                : 'border border-[#2D6A4F]/25 bg-[rgba(45,106,79,0.08)] text-[#2D6A4F]'
                            }`}
                          >
                            {cir.unresolved ? 'Co-existing Tension' : 'Reconciled'}
                          </span>
                        </div>
                        <p className="font-bold text-[#3D3830] leading-snug">
                          {humanizeCopyText(String(cir.proposition || 'Competing Chart Signal'), effectiveLabMode)}
                        </p>
                        {(cir.poleA || cir.poleB) && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                            <div className="rounded-lg border border-[#2D6A4F]/20 bg-[rgba(45,106,79,0.05)] px-2.5 py-1.5">
                              <span className="block text-[9.5px] font-bold uppercase tracking-wider text-[#2D6A4F]">
                                Supporting Pole
                              </span>
                              <span className="text-[#3D3830]">
                                {humanizeCopyText(String(cir.poleA || '—'), effectiveLabMode)}
                              </span>
                            </div>
                            <div className="rounded-lg border border-[#9E4438]/20 bg-[rgba(158,68,56,0.05)] px-2.5 py-1.5">
                              <span className="block text-[9.5px] font-bold uppercase tracking-wider text-[#9E4438]">
                                Constraining Pole
                              </span>
                              <span className="text-[#3D3830]">
                                {humanizeCopyText(String(cir.poleB || '—'), effectiveLabMode)}
                              </span>
                            </div>
                          </div>
                        )}
                        {entities.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 pt-0.5">
                            {entities.slice(0, 3).map((ent) => (
                              <button
                                key={ent}
                                type="button"
                                onClick={() => onInspectEntity(normalizeEntityRef(ent))}
                                className="text-[10.5px] font-bold text-[#8B6D34] hover:underline cursor-pointer"
                              >
                                {cleanRef(ent)} ↗
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </section>
      </div>
    );
  }

  // ── TAB 4: RELIABILITY ──────────────────────────────────────────────────────
  if (activeTab === 'reliability') {
    const isLoadingDependability = !dependabilityCached;
    const manifest = asRec(dependabilitySlice.datasetManifestSummary);
    const integrityProfile = asRec(asRec(dependabilitySlice.birthDataIntegrityProfile).birthDataIntegrityProfile);
    const plausibleWindow = asRec(
      integrityProfile.plausibleTimeInterval ?? integrityProfile.plausibleTimeWindow
    );
    const locationUncertainty = asRec(integrityProfile.locationUncertainty);
    const boundaryRoot = asRec(asRec(dependabilitySlice.boundarySensitivityMap).boundarySensitivityMap);
    const boundaryCounts = asRec(boundaryRoot.countsByClassification);
    const boundaryEntries = asArr<AnyRec>(boundaryRoot.entries);
    const exposedBoundaries = boundaryEntries.filter(
      (e) => String(e.classification || '') === 'boundary_exposed'
    );
    const robustRoot = asRec(asRec(dependabilitySlice.robustNatalCore).robustNatalCore);
    const bucketCounts = asRec(robustRoot.countsByBucket);

    const completenessNum = asNum(manifest.completenessRatio);
    const completenessPct =
      completenessNum != null
        ? Math.round(completenessNum <= 1 ? completenessNum * 100 : completenessNum)
        : 100;
    const missingKeys = asArr<string>(manifest.missingKeys);

    const frameSupport = asRec(data.houseFrameSupport);

    return (
      <div className="ci-cq min-w-0 space-y-5">
        {quickNav}
        <PanelContextBar panelContext={panelContext} />
        {inlineFrameControl}

        <section className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] ci-cq-card-pad space-y-5">
          <AdaptiveSplitHeader
            className="border-b border-[#DED6C8] pb-3.5"
            eyebrow={
              <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-[#2D6A4F]">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Chart Coverage &amp; Confidence</span>
              </span>
            }
            title={
              <h2 className="ci-display text-[20px] font-semibold text-[#3D3830]">
                Reliability
              </h2>
            }
            subtitle={
              <p className="text-[11.5px] text-[#716B60]">
                Birth-data readiness, Ayanamsha &amp; Node conventions, and cusp/Sandhi boundary sensitivity
              </p>
            }
            actions={
              <button
                type="button"
                onClick={() => onNavigateView('reliability', 'birth-data-dependability')}
                className="min-h-[36px] inline-flex items-center gap-1.5 rounded-xl bg-[#25221E] px-3.5 py-1.5 text-xs font-extrabold text-[#FAF7F2] hover:bg-[#332E28] cursor-pointer whitespace-nowrap"
              >
                <span>Open Dependability &amp; Sensitivity</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-[#B8965A]" />
              </button>
            }
          />

          <div className="ci-cq-grid-3 gap-3.5 text-xs">
            {/* Card 1: Birth-Data Readiness */}
            <div className="rounded-2xl border border-[#DED6C8] bg-[#FAF7F2] p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#716B60] inline-flex items-center gap-1.5">
                  <Database className="h-3.5 w-3.5 text-[#2D6A4F]" />
                  <span>Birth-Data Readiness</span>
                </span>
                <span className="ci-num font-bold text-[#2D6A4F]">
                  {isLoadingDependability ? 'Checking…' : `${completenessPct}%`}
                </span>
              </div>
              <div className="h-2 rounded-full bg-[#EAE3D7] overflow-hidden">
                <div
                  className="h-full bg-[#2D6A4F] transition-all"
                  style={{ width: `${Math.max(8, Math.min(100, completenessPct))}%` }}
                />
              </div>
              <p className="text-[11px] text-[#5C5449]">
                {manifest.minimumChartReady !== false ? (
                  <span className="inline-flex items-center gap-1 font-semibold text-[#2D6A4F]">
                    <CheckCircle2 className="h-3 w-3" />
                    Full natal dataset ready
                  </span>
                ) : (
                  <span className="font-semibold text-[#9E4438]">
                    Partial ephemeris fields ({missingKeys.join(', ')})
                  </span>
                )}
              </p>
              <p className="ci-num text-[10.5px] text-[#716B60]">
                Window:{' '}
                {plausibleWindow.minusMinutes !== undefined && plausibleWindow.plusMinutes !== undefined
                  ? `${plausibleWindow.minusMinutes}m / +${plausibleWindow.plusMinutes}m`
                  : 'Recorded birth time'}{' '}
                ·{' '}
                {locationUncertainty.radiusKm !== undefined
                  ? `±${locationUncertainty.radiusKm} km`
                  : 'City coordinates locked'}
              </p>
            </div>

            {/* Card 2: Ayanamsha / Node / House Frame */}
            <div className="rounded-2xl border border-[#DED6C8] bg-[#FAF7F2] p-4 space-y-2">
              <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#716B60] block">
                Ayanamsha · Node · House Frame
              </span>
              <p className="ci-num font-bold text-sm text-[#3D3830]">
                {bridge?.ayanamsa || 'Lahiri'} Sidereal
              </p>
              <p className="text-[11px] text-[#5C5449]">
                Node Convention:{' '}
                <strong className="text-[#3D3830]">
                  {humanize(bridge?.nodeConvention || 'true_node')}
                </strong>
              </p>
              <p className="text-[11px] text-[#716B60]">
                Frames: Whole Sign
                {frameSupport.sripatiAvailable !== false ? ' · Sripati' : ''}
                {data.kpAvailable ? ' · KP Placidus' : ''}
              </p>
            </div>

            {/* Card 3: Robust Core vs Sensitivity Shifts */}
            <div className="rounded-2xl border border-[#DED6C8] bg-[#FAF7F2] p-4 space-y-2">
              <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#716B60] block">
                Stability &amp; Cusp Margin Standing
              </span>
              <p className="ci-num font-bold text-sm text-[#3D3830]">
                {String(
                  bucketCounts.invariant ??
                    robustMultiCounts.robustFindingsCount ??
                    robustCounts.robustFindingsCount ??
                    '—'
                )}{' '}
                invariant anchors
              </p>
              <p className="ci-num text-[11px] text-[#5C5449]">
                <strong className="text-[#8B6D34]">
                  {String(
                    boundaryCounts.boundary_exposed ??
                      exposedBoundaries.length ??
                      multiFactorRobust.sensitivityChangesCount ??
                      0
                  )}
                </strong>{' '}
                cusp/edge watchpoint(s) ·{' '}
                <strong>{String(multiFactorRobust.sensitivityChangesCount ?? 0)}</strong> time-sensitive shift(s)
              </p>
            </div>
          </div>

          {/* Cusp & Sandhi Boundary Sensitivity Warnings */}
          <div className="rounded-2xl border border-[#DED6C8] bg-[#FAF7F2] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#3D3830]">
                  Cusp &amp; Sandhi Sensitivity Check
                </h3>
                <p className="text-[11px] text-[#716B60]">
                  Closest degrees to sign junctions, Gandanta transitions, or Bhava cusps
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigateView('reliability', 'birth-data-dependability')}
                className="text-xs font-bold text-[#8B6D34] hover:text-[#3D3830] cursor-pointer"
              >
                Full Boundary Map →
              </button>
            </div>

            {isLoadingDependability ? (
              <div className="h-14 animate-pulse rounded-xl bg-[#EBE5DA]/75" />
            ) : (exposedBoundaries.length > 0 ? exposedBoundaries : boundaryEntries).length === 0 ? (
              <p className="text-xs text-[#2D6A4F] font-medium">
                No planets or Ascendant cusps flagged near Rashi/Bhava Sandhi boundaries.
              </p>
            ) : (
              <div className="ci-cq-grid-2 gap-2.5">
                {(exposedBoundaries.length > 0 ? exposedBoundaries : boundaryEntries)
                  .slice(0, 4)
                  .map((entry, idx) => {
                    const exposed = String(entry.classification || '') === 'boundary_exposed';
                    const marginDeg = asNum(entry.boundaryMarginDeg) ?? 0;
                    return (
                      <button
                        key={String(entry.entityId || idx)}
                        type="button"
                        onClick={() =>
                          onInspectEntity(
                            normalizeEntityRef(String(entry.entityId || entry.subject || 'ascendant:Ascendant'))
                          )
                        }
                        className={`rounded-xl border p-3 text-left transition-colors cursor-pointer space-y-1 ${
                          exposed
                            ? 'border-[#B8965A]/45 bg-[#B8965A]/[0.08]'
                            : 'border-[#DED6C8] bg-[#FDFBF7]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#3D3830]">
                            {String(entry.subject || cleanRef(entry.entityId))}
                          </span>
                          <span
                            className={`ci-num text-[10.5px] font-bold ${
                              exposed ? 'text-[#8B6D34]' : 'text-[#2D6A4F]'
                            }`}
                          >
                            {marginDeg.toFixed(2)}° margin
                          </span>
                        </div>
                        <p className="text-[11px] text-[#5C5449]">
                          {String(entry.currentValue || '')}{' '}
                          {entry.boundaryLabel ? `· ${String(entry.boundaryLabel)}` : ''}
                        </p>
                      </button>
                    );
                  })}
              </div>
            )}
          </div>

          {birthChartCrossLinkBar}
        </section>
      </div>
    );
  }

  // ── TAB 1: OVERVIEW (FLAGSHIP EXECUTIVE SYNTHESIS) ──────────────────────────
  return (
    <div className="ci-cq min-w-0 space-y-5">
      {quickNav}
      <PanelContextBar panelContext={panelContext} />
      {inlineFrameControl}
      {birthChartCrossLinkBar}

      {/* ══ BAND 1: PROPORTIONATE TACTICAL HERO (OBSIDIAN ANCHOR + SUMMARY RAIL | INTERACTIVE KUNDLI) ══ */}
      <div className="ci-cq-grid-2-asym gap-3.5 items-start">
        {/* Left Column: Compact Warm Obsidian Anchor + Structural Profile Summary */}
        <div className="min-w-0 space-y-3.5">
        <section className="relative overflow-hidden min-w-0 rounded-2xl bg-gradient-to-br from-[#25221E] via-[#2A2622] to-[#2F2B26] p-4 sm:p-5 text-[#F4EFE6] border border-[#3D3830]/30 shadow-[inset_0_1px_0_rgba(244,239,230,0.10),0_6px_18px_-10px_rgba(37,34,30,0.36)] before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-[#C5A357]/75 before:to-transparent flex flex-col gap-3.5">
          <div className="space-y-3.5 min-w-0">
            {/* Top Ascendant Identity Row */}
            <div className={`ci-cq-split-header border-b ${CI_OBSIDIAN.dividerCls} pb-3`} data-align="start">
              <button
                type="button"
                onClick={() => onInspectEntity('ascendant:Ascendant')}
                className="ci-cq-split-header-main text-left group cursor-pointer space-y-1 min-w-0"
              >
                <p className="text-[10.5px] uppercase tracking-[0.09em] text-[#B8965A] font-semibold">
                  Observatory Anchor · {bridge?.ayanamsa || 'Lahiri'} Sidereal
                </p>
                <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                  <h2 className="ci-serif-display ci-cq-title-xl tracking-tight font-bold text-[#F4EFE6] group-hover:text-[#B8965A] transition-[color] duration-150">
                    {formatShortSign(asc.sign)} Lagna
                  </h2>
                  <span className="ci-num text-xs text-[#F4EFE6]/80">
                    {String(asc.dms || '—')}
                  </span>
                  <span className="text-xs text-[#F4EFE6]/70">
                    · {formatNakshatraDisplay(asc.nakshatra, asc.pada)}
                  </span>
                </div>
                <p className={`text-xs ${CI_OBSIDIAN.mutedInkCls}`}>
                  Lagnesh:{' '}
                  <strong className="text-[#F4EFE6] font-semibold">
                    {String(asc.lagnesh || '—')}
                  </strong>{' '}
                  <span className="font-bold text-[#B8965A] ml-1 inline-flex items-center gap-0.5">
                    Inspect Ascendant <ArrowUpRight className="h-3 w-3" />
                  </span>
                </p>
              </button>

              <button
                type="button"
                onClick={() => onNavigateView('foundations', 'ascendant-profile')}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#F4EFE6]/[0.12] bg-[#FAF7F2]/[0.06] px-3 py-1.5 text-xs font-bold text-[#F4EFE6] hover:border-[#B8965A] transition-[border-color] duration-150 cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>Ascendant &amp; Lagnesh</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-[#B8965A]" />
              </button>
            </div>

            {/* Clickable 3-Tile Anchor Strip: Sun · Moon · Active Dasha Stack */}
            <div className="ci-cq-grid-kpi gap-2.5">
              {/* Tile 1: Sun */}
              <button
                type="button"
                onClick={() => onInspectEntity('planet:Sun')}
                className={`min-h-[44px] ${CI_OBSIDIAN.nestedTileCls} ${CI_OBSIDIAN.nestedTileInteractiveCls} ring-1 ring-inset ring-transparent hover:ring-[#B8965A]/45 px-3.5 py-2.5 text-left cursor-pointer space-y-1.5`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 min-w-0">
                    <PlanetaryVisualAsset
                      planetName="Sun"
                      variant="thumbnail"
                      className="h-7 w-7 rounded-full"
                    />
                    <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#B8965A] truncate">
                      ☉ Surya
                    </span>
                  </span>
                  <ArrowUpRight className="h-3 w-3 text-[#F4EFE6]/45 shrink-0" />
                </div>
                <div className="flex items-baseline justify-between gap-1.5">
                  <span className="ci-display text-lg font-bold text-[#F4EFE6]">
                    {formatShortSign(sun.sign)}
                  </span>
                  <span className={`ci-num text-[10.5px] ${CI_OBSIDIAN.mutedInkCls}`}>
                    H{String(sun.house ?? '—')} · {String(sun.dms || '—')}
                  </span>
                </div>
                <p className="text-[10.5px] text-[#F4EFE6]/65 truncate">
                  {formatNakshatraDisplay(sun.nakshatra)} · {String(sun.dignity || 'Baseline')}
                </p>
              </button>

              {/* Tile 2: Moon */}
              <button
                type="button"
                onClick={() => onInspectEntity('planet:Moon')}
                className={`min-h-[44px] ${CI_OBSIDIAN.nestedTileCls} ${CI_OBSIDIAN.nestedTileInteractiveCls} ring-1 ring-inset ring-transparent hover:ring-[#B8965A]/45 px-3.5 py-2.5 text-left cursor-pointer space-y-1.5`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 min-w-0">
                    <PlanetaryVisualAsset
                      planetName="Moon"
                      variant="thumbnail"
                      className="h-7 w-7 rounded-full"
                    />
                    <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#B8965A] truncate">
                      ☽ Chandra
                    </span>
                  </span>
                  <ArrowUpRight className="h-3 w-3 text-[#F4EFE6]/45 shrink-0" />
                </div>
                <div className="flex items-baseline justify-between gap-1.5">
                  <span className="ci-display text-lg font-bold text-[#F4EFE6]">
                    {formatShortSign(moon.sign)}
                  </span>
                  <span className={`ci-num text-[10.5px] ${CI_OBSIDIAN.mutedInkCls}`}>
                    H{String(moon.house ?? '—')} · {String(moon.dms || '—')}
                  </span>
                </div>
                <p className="text-[10.5px] text-[#F4EFE6]/65 truncate">
                  {formatNakshatraDisplay(moon.nakshatra, moon.pada)} · {String(moon.dignity || 'Baseline')}
                </p>
              </button>

              {/* Tile 3: Active Dasha Stack */}
              <div className={`${CI_OBSIDIAN.nestedTileCls} px-3.5 py-2.5 flex flex-col gap-2`}>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-[10.5px] font-semibold uppercase tracking-wider text-[#B8965A]">
                      <JyotishTerm term="Mahadasha">Active Dasha</JyotishTerm>
                    </span>
                    <button
                      type="button"
                      onClick={() => onNavigateView('timing', 'current-period-overview')}
                      className="text-[10.5px] font-bold text-[#B8965A] hover:text-[#F4EFE6] cursor-pointer whitespace-nowrap"
                    >
                      Timeline →
                    </button>
                  </div>
                  <InlineReferenceDateControl
                    panelContext={panelContext}
                    variant="obsidian-compact"
                  />
                </div>
                <button
                  type="button"
                  onClick={() =>
                    primaryDasha?.entityRef
                      ? onInspectEntity(primaryDasha.entityRef)
                      : onNavigateView('timing', 'current-period-overview')
                  }
                  className="text-left group cursor-pointer space-y-1.5"
                >
                  <p className="ci-display text-[17px] font-bold text-[#F4EFE6] group-hover:text-[#B8965A] transition-[color] duration-150 truncate">
                    {String(stack.mahadasha || primaryDasha?.activeLabel || '—')} ·{' '}
                    {String(stack.antardasha || secondaryDasha?.activeLabel || '—')}
                    {(stack.pratyantardasha || thirdDasha?.activeLabel) &&
                      ` · ${String(stack.pratyantardasha || thirdDasha?.activeLabel)}`}
                  </p>
                  {primaryDasha?.progressFraction != null ? (
                    <div className="space-y-1">
                      <div className="h-2 w-full rounded-full bg-[#F4EFE6]/[0.08] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#B8965A]"
                          style={{
                            width: `${Math.max(4, Math.min(100, Math.round(primaryDasha.progressFraction * 100)))}%`,
                          }}
                        />
                      </div>
                      <p className="ci-num text-[10px] text-[#F4EFE6]/65">
                        MD {Math.round(primaryDasha.progressFraction * 100)}%
                        {secondaryDasha?.progressFraction != null
                          ? ` · AD ${Math.round(secondaryDasha.progressFraction * 100)}%`
                          : ''}
                      </p>
                    </div>
                  ) : (
                    <p className="text-[10.5px] text-[#F4EFE6]/65">Inspect active period lord</p>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Bottom 4 Dense Clickable KPI Readouts */}
          <div className={`ci-cq-grid-western-big4 gap-px ${CI_OBSIDIAN.dividerBgCls} rounded-xl overflow-hidden`}>
            <button
              type="button"
              onClick={() => onNavigateView('yogas-doshas', 'qualified-yoga-inventory')}
              className="min-h-[54px] bg-[#2C2723] px-3 py-2.5 text-left hover:bg-[#36302B] transition-[background-color] duration-150 cursor-pointer flex items-center justify-between gap-1.5 min-w-0"
            >
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-[0.04em] text-[#C8C0B4] truncate">
                  Yogas
                </p>
                <p className="ci-num text-[17px] font-bold text-[#7BC4A2]">
                  {counts.qualifiedYogasCount != null ? String(counts.qualifiedYogasCount) : '—'}
                </p>
              </div>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#F4EFE6]/45 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => onNavigateView('yogas-doshas', 'dosha-inventory')}
              className="min-h-[54px] bg-[#2C2723] px-3 py-2.5 text-left hover:bg-[#36302B] transition-[background-color] duration-150 cursor-pointer flex items-center justify-between gap-1.5 min-w-0"
            >
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-[0.04em] text-[#C8C0B4] truncate">
                  Dosha / Friction
                </p>
                <p className="ci-num text-[17px] font-bold text-[#E39A8F]">
                  {counts.qualifiedDoshasCount != null ? String(counts.qualifiedDoshasCount) : '—'}
                </p>
              </div>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#F4EFE6]/45 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => onNavigateView('houses', 'house-overview')}
              className="min-h-[54px] bg-[#2C2723] px-3 py-2.5 text-left hover:bg-[#36302B] transition-[background-color] duration-150 cursor-pointer flex items-center justify-between gap-1.5 min-w-0"
            >
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-[0.04em] text-[#C8C0B4] truncate">
                  Peak SAV
                </p>
                <p className="ci-num text-[16px] font-bold text-[#F4EFE6] truncate">
                  {strongestSavHouse.houseNumber != null
                    ? `H${String(strongestSavHouse.houseNumber)} · ${String(strongestSavHouse.savBindus ?? '—')}p`
                    : `${String(robustCounts.robustFindingsCount ?? '—')} Core`}
                </p>
              </div>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#F4EFE6]/45 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => onNavigateView('planets', 'planet-by-planet-explorer')}
              className="min-h-[54px] bg-[#2C2723] px-3 py-2.5 text-left hover:bg-[#36302B] transition-[background-color] duration-150 cursor-pointer flex items-center justify-between gap-2 min-w-0"
            >
              <div className="flex items-center gap-2 min-w-0">
                {topCapacityItem && normalizePlanetaryBody(topCapacityItem.label) && (
                  <PlanetaryVisualAsset
                    planetName={topCapacityItem.label}
                    variant="thumbnail"
                    className="h-6 w-6 rounded-full shrink-0"
                  />
                )}
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-[0.04em] text-[#C8C0B4] truncate">
                    Top Capacity
                  </p>
                  <p className="ci-num text-[14.5px] font-bold text-[#DFC178] truncate">
                    {topCapacityItem
                      ? `${topCapacityItem.label} ${topCapacityItem.formattedValue}`
                      : 'Explore'}
                  </p>
                </div>
              </div>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#F4EFE6]/45 shrink-0" />
            </button>
          </div>
        </section>

        {/* Relocated Structural Profile Summary: fills left column beside Kundli with high-signal chart metadata */}
        {Object.keys(structProfile).length > 0 && (
          <div className="min-w-0 overflow-hidden rounded-2xl border border-[#3D3830]/[0.12] bg-[#FFFFFF] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_3px_rgba(61,56,48,0.04)] divide-y divide-[#3D3830]/10">
            <button
              type="button"
              onClick={() => setActiveTab('structural-signature')}
              className="w-full min-w-0 px-4 py-3 text-left hover:bg-[#F7F3EC] transition-[background-color] duration-150 cursor-pointer space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-[0.07em] text-[#3D3830]">
                  Elements &amp; Modalities
                </span>
                <span className="text-[11.5px] font-bold text-[#8B6D34]">
                  Signature →
                </span>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {(['fire', 'earth', 'air', 'water'] as const).map((el) => {
                  const rec = asRec(elementsRec[el]);
                  const count = asNum(rec.count) ?? 0;
                  return (
                    <div
                      key={el}
                      className="rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2] px-2.5 py-1.5"
                    >
                      <span className="block capitalize text-[11px] font-semibold text-[#5C5449]">
                        {el}
                      </span>
                      <span className="ci-num tabular-nums text-[15px] font-bold text-[#3D3830]">
                        {count}
                      </span>
                    </div>
                  );
                })}
              </div>
              <p className="ci-num tabular-nums text-[12px] font-semibold text-[#5C5449]">
                Movable <strong className="font-bold text-[#3D3830]">{asNum(asRec(modalitiesRec.movable).count) ?? 0}</strong>{' '}
                · Fixed <strong className="font-bold text-[#3D3830]">{asNum(asRec(modalitiesRec.fixed).count) ?? 0}</strong>{' '}
                · Dual <strong className="font-bold text-[#3D3830]">{asNum(asRec(modalitiesRec.dual).count) ?? 0}</strong>
              </p>
            </button>

            <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[#3D3830]/10">
              <button
                type="button"
                onClick={() => setActiveTab('structural-signature')}
                className="min-w-0 px-4 py-3 text-left hover:bg-[#F7F3EC] transition-[background-color] duration-150 cursor-pointer space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-[0.07em] text-[#3D3830]">
                    Hemisphere &amp; Sect
                  </span>
                  <span className="text-[11.5px] font-bold text-[#8B6D34]">
                    Balance →
                  </span>
                </div>
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 text-[12.5px]">
                  <span>
                    <span className="font-semibold text-[#5C5449]">Sect: </span>
                    <strong className="capitalize font-bold text-[#3D3830]">
                      {humanize(sectRec.chartSect || 'day')}
                    </strong>
                  </span>
                  <span>
                    <span className="font-semibold text-[#5C5449]">Lagna: </span>
                    <strong className="capitalize font-bold text-[#3D3830]">
                      {humanize(structProfile.lagnaElement || '—')} ·{' '}
                      {humanize(structProfile.lagnaModality || '—')}
                    </strong>
                  </span>
                </div>
                <p className="ci-num tabular-nums text-[12px] font-semibold text-[#5C5449]">
                  E <strong className="font-bold text-[#3D3830]">{asNum(asRec(hemispheresRec.easternH10ToH3).count) ?? asNum(hemispheresRec.easternH10ToH3) ?? 0}</strong>
                  /W <strong className="font-bold text-[#3D3830]">{asNum(asRec(hemispheresRec.westernH4ToH9).count) ?? asNum(hemispheresRec.westernH4ToH9) ?? 0}</strong>
                  {' · '}U <strong className="font-bold text-[#3D3830]">{asNum(asRec(hemispheresRec.upperHorizonH7ToH12).count) ?? asNum(hemispheresRec.upperHorizonH7ToH12) ?? 0}</strong>
                  /L <strong className="font-bold text-[#3D3830]">{asNum(asRec(hemispheresRec.lowerHorizonH1ToH6).count) ?? asNum(hemispheresRec.lowerHorizonH1ToH6) ?? 0}</strong>
                </p>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('reliability')}
                className="min-w-0 px-4 py-3 text-left hover:bg-[#F7F3EC] transition-[background-color] duration-150 cursor-pointer space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-[0.07em] text-[#3D3830]">
                    Robustness Standing
                  </span>
                  <span className="text-[11.5px] font-bold text-[#8B6D34]">
                    Reliability →
                  </span>
                </div>
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 text-[12.5px]">
                  <span>
                    <strong className="ci-num tabular-nums font-bold text-[#245A42]">
                      {String(
                        robustMultiCounts.robustFindingsCount ??
                          robustCounts.robustFindingsCount ??
                          '—'
                      )}
                    </strong>{' '}
                    <span className="font-semibold text-[#5C5449]">robust</span>
                  </span>
                  <span>
                    <strong className="ci-num tabular-nums font-bold text-[#3D3830]">
                      {String(multiFactorRobust.redundancyPathwaysCount ?? 0)}
                    </strong>{' '}
                    <span className="font-semibold text-[#5C5449]">pathways</span>
                  </span>
                </div>
                <p className="ci-num tabular-nums text-[12px] font-semibold text-[#5C5449]">
                  Emergent <strong className="font-bold text-[#3D3830]">{String(multiFactorRobust.emergentPatternsCount ?? 0)}</strong>
                  {' · '}Shifts <strong className="font-bold text-[#3D3830]">{String(multiFactorRobust.sensitivityChangesCount ?? 0)}</strong>
                </p>
              </button>
            </div>
          </div>
        )}
        {/* Deterministic Analytical Highlights Strip (compact 2×2 balancing the Kundli column) */}
        <DiscoveryHighlightsStrip
          discoveries={discoveryHighlights}
          layout="grid-2"
          compact
          onNavigateView={(targetView) => {
            const resolved = resolvePillarAndView(undefined, targetView, effectiveLabMode);
            onNavigateView(resolved.pillar.id, resolved.view.id);
          }}
          onInspectEntity={onInspectEntity}
        />
        </div>

        {/* Right: Synchronized 10-Lens Analytical Kundli Surface */}
        <AnalyticalKundliPanel
          initialLens="standard"
          houseFrame={effectiveHouseFrame}
          targetDate={effectiveTargetDate}
          compact
          title="Interactive D1 Kundli & Lenses"
          onInspectEntity={onInspectEntity}
        />
      </div>

      {/* ══ BAND 2: TWO-COLUMN COMPARATIVE CORE ══ */}
      <section className="ci-cq-chart-pair gap-4 items-start">
        <div className="min-w-0 rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] ci-cq-card-pad space-y-3">
          {rankedCapacityItems.length > 0 ? (
            <RankedBenchmarkStrip
              title="Planetary Capacity Rankings"
              subtitle="Shadbala relative to 1.00× BPHS minimum · Capacity measures delivery strength, not outcome"
              items={rankedCapacityItems}
              threshold={{ value: 1.0, label: '1.00× BPHS Min' }}
              excludedItems={excludedTray}
              comparedEntityRefs={comparedEntities}
              onToggleCompare={toggleComparedEntity}
              onInspectEntity={onInspectEntity}
              headerAction={
                <button
                  type="button"
                  onClick={() => onNavigateView('planets', 'planet-by-planet-explorer')}
                  className="text-xs font-bold text-[#8B6D34] hover:text-[#3D3830] cursor-pointer shrink-0"
                >
                  Planet Explorer →
                </button>
              }
            />
          ) : (
            <p className="py-6 text-center text-xs text-[#716B60]">
              Planetary capacity rankings will populate once Shadbala evaluation completes.
            </p>
          )}
        </div>

        <div className="min-w-0 rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] ci-cq-card-pad space-y-3">
          <GovernanceLordshipMap
            hubs={governanceHubs}
            savByHouse={savByHouse}
            occupiedHouseByPlanet={occupiedHouseByPlanet}
            isLabMode={effectiveLabMode}
            onInspectEntity={onInspectEntity}
            headerAction={
              <button
                type="button"
                onClick={() => onNavigateView('structure', 'dominant-planetary-cores')}
                className="text-xs font-bold text-[#8B6D34] hover:text-[#3D3830] cursor-pointer shrink-0"
              >
                Chart Structure →
              </button>
            }
          />
          {(strongestSavHouse.houseNumber != null || weakestSavHouse.houseNumber != null) && (
            <div className="grid grid-cols-2 divide-x divide-[#DED6C8] border-t border-[#DED6C8] pt-2.5 text-[11px]">
              {strongestSavHouse.houseNumber != null && (
                <button
                  type="button"
                  onClick={() =>
                    onInspectEntity(`house:${String(strongestSavHouse.houseNumber)}`)
                  }
                  className="pr-3 text-left hover:text-[#2D6A4F] cursor-pointer"
                >
                  <span className="block font-semibold text-[#716B60]">Peak SAV House</span>
                  <span className="ci-num font-bold text-[#2D6A4F]">
                    H{String(strongestSavHouse.houseNumber)} ·{' '}
                    {String(strongestSavHouse.savBindus ?? '—')} pt
                  </span>
                </button>
              )}
              {weakestSavHouse.houseNumber != null && (
                <button
                  type="button"
                  onClick={() =>
                    onInspectEntity(`house:${String(weakestSavHouse.houseNumber)}`)
                  }
                  className="pl-3 text-left hover:text-[#9E4438] cursor-pointer"
                >
                  <span className="block font-semibold text-[#716B60]">Lowest SAV House</span>
                  <span className="ci-num font-bold text-[#9E4438]">
                    H{String(weakestSavHouse.houseNumber)} ·{' '}
                    {String(weakestSavHouse.savBindus ?? '—')} pt
                  </span>
                </button>
              )}
            </div>
          )}
        </div>
      </section>

      {/* ══ BAND 3: STRUCTURAL FOOTPRINT & BALANCE ══ */}
      {footprintRows.length > 0 && (
        <section className="space-y-3 min-w-0">
          <div className="min-w-0 rounded-2xl border border-[#3D3830]/[0.12] bg-[#FFFFFF] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_3px_rgba(61,56,48,0.04)] ci-cq-card-pad">
            <DiscreteHeatMatrix
              appearance="tactical"
              title="9 × 12 Planetary Influence Footprint"
              subtitle="Simultaneous occupancy (O), Bhavesha governance (G), and Parashari Drishti (A) across the 12-house frame"
              cornerLabel="Graha"
              rowHeaders={footprintRowHeaders}
              colHeaders={footprintColHeaders}
              cells={footprintCells}
              enableLayerFilter
              onCellClick={(cell) =>
                onInspectEntity(cell.entityRef || `house:${cell.colKey}`)
              }
            />
          </div>
        </section>
      )}

      {/* ══ BAND 4: CHART-SPECIFIC RANKED ANALYTICAL DISCOVERIES ══ */}
      <section className="min-w-0 rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] ci-cq-card-pad space-y-3">
        <div className="ci-cq-split-header border-b border-[#DED6C8] pb-2.5">
          <div className="flex items-center gap-2">
            <Compass className="h-4 w-4 text-[#B8965A]" />
            <div>
              <h3 className="ci-display text-[18px] font-semibold tracking-tight text-[#3D3830]">
                Chart-Specific Ranked Analytical Discoveries
              </h3>
              <p className="text-[11.5px] text-[#716B60]">
                Outliers, divisional contrasts, and critical structural pathways derived from this chart
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <button
              type="button"
              onClick={() => onNavigateView('domains', 'life-domain-overview')}
              className="font-bold text-[#8B6D34] hover:text-[#3D3830] cursor-pointer"
            >
              9 Life Domains ({domainPulse.length}) →
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('highlights-contrasts')}
              className="font-bold text-[#8B6D34] hover:text-[#3D3830] cursor-pointer"
            >
              Highlights &amp; Contrasts →
            </button>
          </div>
        </div>

        {rankedDiscoveries.length === 0 ? (
          <p className="py-4 text-xs text-[#716B60]">
            No outlier discoveries flagged yet for this profile.
          </p>
        ) : (
          <div className="divide-y divide-[#DED6C8]">
            {rankedDiscoveries.map((disc, idx) => {
              const ref = String(disc.entityRef || 'ascendant:Ascendant');
              const targetCat = String(disc.targetCategoryId || 'overview') as ChartIntelligencePillarId;
              const targetView = String(disc.targetViewId || 'chart-intelligence-overview') as ChartIntelligenceViewId;
              const resolvedDest = resolvePillarAndView(targetCat, targetView, effectiveLabMode);
              const kindStr = humanize(disc.kind || 'signal');
              const isFriction =
                String(disc.kind).includes('lagnesh') ||
                String(disc.kind).includes('dosha') ||
                String(disc.kind).includes('trough');
              const discPlanet = normalizePlanetaryBody(ref);
              return (
                <div
                  key={String(disc.id || disc.discoveryId || idx)}
                  className="py-3 first:pt-1 last:pb-1 ci-cq-split-header"
                >
                  <button
                    type="button"
                    onClick={() => onInspectEntity(ref)}
                    className="ci-cq-split-header-main min-w-0 flex-1 text-left group cursor-pointer flex items-start gap-2.5"
                  >
                    {discPlanet && (
                      <PlanetaryVisualAsset
                        planetName={discPlanet}
                        variant="thumbnail"
                        className="mt-0.5 h-8 w-8 rounded-full"
                      />
                    )}
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="ci-num text-[10.5px] font-bold text-[#B8965A]">
                          #0{idx + 1}
                        </span>
                        <span
                          className={`text-[10px] font-semibold uppercase tracking-wider ${
                            isFriction ? 'text-[#9E4438]' : 'text-[#2D6A4F]'
                          }`}
                        >
                          {kindStr}
                        </span>
                      </div>
                      <p className="text-[13px] font-bold text-[#3D3830] group-hover:text-[#B8965A] transition-[color] duration-150">
                        {String(disc.title || 'Chart Signal')}
                      </p>
                      <p className="text-[12px] text-[#5C5449] leading-snug">
                        {humanizeCopyText(
                          String(disc.detail ?? disc.summary ?? ''),
                          effectiveLabMode
                        )}
                      </p>
                    </div>
                  </button>

                  <div className="ci-cq-split-header-actions flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onInspectEntity(ref)}
                      className="min-h-[36px] rounded-xl border border-[#DED6C8] bg-[#FAF7F2] px-2.5 py-1.5 text-[11px] font-bold text-[#3D3830] hover:border-[#B8965A] transition-[border-color] duration-150 cursor-pointer whitespace-nowrap"
                    >
                      Inspect Lineage
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigateView(resolvedDest.pillar.id, resolvedDest.view.id)}
                      className={`min-h-[36px] inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] transition-colors cursor-pointer whitespace-nowrap ${CI_SELECTION.primaryNavCls} ${CI_SELECTION.primaryNavHoverCls}`}
                    >
                      <span>Open View</span>
                      <ArrowUpRight className="h-3 w-3 text-[#C5A357]" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};

export default OverviewWorkspace;
