import React, { useEffect, useState } from 'react';
import { ArrowUpRight, Compass, Layers, ShieldAlert, ShieldCheck } from 'lucide-react';
import AnalyticalKundliPanel from '../AnalyticalKundliPanel';
import DiscreteHeatMatrix, { type HeatMatrixBadge, type HeatMatrixCell } from '../DiscreteHeatMatrix';
import GovernanceLordshipMap from '../GovernanceLordshipMap';
import { humanizeCopyText } from '../humanizeIntelligence';
import { useIntelligence } from '../IntelligenceContext';
import { type ClockLaneTrack } from '../MultiClockSwimlane';
import RankedBenchmarkStrip, {
  type RankedBenchmarkItem,
  type RankedExcludedItem,
} from '../RankedBenchmarkStrip';
import { ModuleTabBar } from '../ui/ModuleTabBar';
import {
  formatShortSign,
  type BridgeProvenanceClient,
  type ChartIntelligencePillarId,
  type ChartIntelligenceViewId,
  type IntelligenceViewDef,
  type PanelRenderContext,
} from '../intelligenceTypes';
import {
  asArr,
  asNum,
  asRec,
  humanize,
  JyotishTerm,
  PanelContextBar,
  type AnyRec,
} from './sharedHelpers';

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
  | 'executive'
  | 'structural-signature'
  | 'highlights-contrasts'
  | 'reliability';

const OVERVIEW_TAB_ITEMS: Array<{ id: OverviewTabId; label: string }> = [
  { id: 'executive', label: 'Executive Summary' },
  { id: 'structural-signature', label: 'Structural Signature' },
  { id: 'highlights-contrasts', label: 'Highlights & Contrasts' },
  { id: 'reliability', label: 'Reliability & Coverage' },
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
    isLabMode: ctxLabMode,
    comparedEntities,
    toggleComparedEntity,
    getCachedSlice,
    loadSlice,
  } = useIntelligence();
  const effectiveLabMode = isLabMode ?? ctxLabMode;
  const [activeTab, setActiveTab] = useState<OverviewTabId>('executive');

  useEffect(() => {
    if (activeTab === 'structural-signature' && !getCachedSlice('structural')) {
      void loadSlice('structural');
    }
    if (activeTab === 'highlights-contrasts' && !getCachedSlice('conflicts')) {
      void loadSlice('conflicts');
    }
  }, [activeProfileId, activeTab, getCachedSlice, loadSlice]);

  const quickNav =
    destination?.categoryId === 'overview' ? (
      <ModuleTabBar
        items={OVERVIEW_TAB_ITEMS}
        activeId={activeTab}
        onChange={(id) => setActiveTab(id as OverviewTabId)}
        ariaLabel="Chart Overview sections"
      />
    ) : null;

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

  // ── Flagship Chart Intelligence Overview ─────────────────────────────────────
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
  const savByHouse = asRec(houseExtremes.savByHouse);
  const strongestSavHouse = asRec(houseExtremes.strongestSavHouse ?? houseExtremes.highestSav);
  const weakestSavHouse = asRec(houseExtremes.weakestSavHouse ?? houseExtremes.lowestSav);
  const d1VsD9Contrasts = asArr(data.d1VsD9Contrasts);
  const rankedDiscoveriesRaw = asArr(data.rankedDiscoveries);
  const footprintRows = asArr(data.planetHouseFootprintMatrix);
  const structProfile = asRec(data.chartStructureProfile);

  const rankedCapacityItems: RankedBenchmarkItem[] = shadbalaRankings.map((row) => {
    const planet = String(row.planet || 'Planet');
    const ratio = asNum(row.bphsRatio ?? row.bphsUncappedRatio) ?? 0;
    const totalRupas = asNum(row.totalRupas);
    const minRupas = asNum(row.bphsMinRupas);
    const dignityStr = row.d1Dignity || row.dignity;
    return {
      id: planet,
      entityRef: String(row.entityRef || `planet:${planet}`),
      label: planet,
      subtitle: [
        row.sign ? formatShortSign(row.sign) : null,
        row.house != null ? `H${String(row.house)}` : null,
        dignityStr ? humanize(dignityStr) : null,
      ]
        .filter(Boolean)
        .join(' · '),
      value: ratio,
      formattedValue: `${ratio.toFixed(2)}×`,
      secondaryMetric:
        totalRupas != null && minRupas != null
          ? `${totalRupas.toFixed(1)}/${minRupas.toFixed(1)}R`
          : undefined,
      polarity: ratio >= 1 ? 'support' : ratio >= 0.85 ? 'mixed' : 'constraint',
    };
  });

  const sortedCapacity = [...rankedCapacityItems].sort((a, b) => b.value - a.value);
  const topCapacityItem = sortedCapacity[0] ?? null;

  const excludedTray: RankedExcludedItem[] = (
    excludedNodes.length > 0 ? excludedNodes : ['Rahu', 'Ketu']
  ).map((n) => ({
    id: String(n),
    entityRef: `planet:${String(n)}`,
    label: String(n),
    reason: effectiveLabMode
      ? 'Shadow Node — evaluated via 7D NCI axis, never coerced to Shadbala 0'
      : 'Shadow Node — evaluated by dispositor & nodal axis, not Shadbala',
  }));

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

  const elementsRec = asRec(structProfile.elements);
  const modalitiesRec = asRec(structProfile.modalities);
  const hemispheresRec = asRec(structProfile.hemispheres);
  const sectRec = asRec(structProfile.sect);
  const multiFactorRobust = asRec(structProfile.robustnessMultiFactor);
  const robustMultiCounts = asRec(multiFactorRobust.robustCoreCounts);
  const structuralSlice = asRec(getCachedSlice('structural')?.data);
  const conflictsSlice = asRec(getCachedSlice('conflicts')?.data);
  const activeConflicts = asArr(conflictsSlice.conflicts ?? conflictsSlice.items);

  const primaryDasha = tracks[0] ?? null;
  const secondaryDasha = tracks[1] ?? null;
  const thirdDasha = tracks[2] ?? null;

  if (activeTab === 'structural-signature') {
    const dominantBasins = asArr(structuralSlice.dominantBasins ?? structuralSlice.planetaryCores);
    return (
      <div className="ci-cq min-w-0 space-y-5">
        {quickNav}
        <PanelContextBar panelContext={panelContext} />

        <section className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] ci-cq-card-pad space-y-4">
          <div className="ci-cq-split-header border-b border-[#DED6C8] pb-3">
            <div className="flex items-center gap-2 min-w-0">
              <Layers className="h-4 w-4 text-[#B8965A] shrink-0" />
              <div className="min-w-0">
                <h2 className="ci-display text-[19px] font-semibold text-[#3D3830]">
                  Structural Signature &amp; Balance
                </h2>
                <p className="text-[11.5px] text-[#716B60]">
                  Elemental, modal, quadrant, and governance distribution across your chart
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigateView('structure', 'dominant-planetary-cores')}
              className="min-h-[36px] inline-flex items-center gap-1.5 rounded-xl bg-[#25221E] px-3 py-1.5 text-xs font-extrabold text-[#FAF7F2] hover:bg-[#332E28] cursor-pointer whitespace-nowrap"
            >
              <span>Open Chart Structure</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#B8965A]" />
            </button>
          </div>

          <div className="ci-cq-grid-3 gap-3.5">
            <div className="rounded-2xl border border-[#DED6C8] bg-[#FAF7F2] p-4 space-y-2.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#3D3830]">
                Elements &amp; Modalities
              </p>
              <div className="grid grid-cols-4 gap-2 text-xs">
                {(['fire', 'earth', 'air', 'water'] as const).map((el) => (
                  <div key={el} className="border-t border-[#DED6C8] pt-1.5">
                    <span className="block capitalize text-[10.5px] text-[#716B60]">{el}</span>
                    <strong className="ci-num text-[#3D3830]">
                      {asNum(asRec(elementsRec[el]).count) ?? 0}
                    </strong>
                  </div>
                ))}
              </div>
              <p className="ci-num text-[11px] text-[#5C5449]">
                Movable {asNum(asRec(modalitiesRec.movable).count) ?? 0} · Fixed{' '}
                {asNum(asRec(modalitiesRec.fixed).count) ?? 0} · Dual{' '}
                {asNum(asRec(modalitiesRec.dual).count) ?? 0}
              </p>
            </div>

            <div className="rounded-2xl border border-[#DED6C8] bg-[#FAF7F2] p-4 space-y-2.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#3D3830]">
                Hemisphere &amp; Chart Sect
              </p>
              <p className="text-xs text-[#5C5449]">
                Sect:{' '}
                <strong className="capitalize text-[#3D3830]">
                  {humanize(sectRec.chartSect || 'day')}
                </strong>{' '}
                · Lagna:{' '}
                <strong className="capitalize text-[#3D3830]">
                  {humanize(structProfile.lagnaElement || '—')}
                </strong>
              </p>
              <p className="ci-num text-[11px] text-[#716B60]">
                East {asNum(asRec(hemispheresRec.easternH10ToH3).count) ?? asNum(hemispheresRec.easternH10ToH3) ?? 0} / West{' '}
                {asNum(asRec(hemispheresRec.westernH4ToH9).count) ?? asNum(hemispheresRec.westernH4ToH9) ?? 0} · Upper{' '}
                {asNum(asRec(hemispheresRec.upperHorizonH7ToH12).count) ?? asNum(hemispheresRec.upperHorizonH7ToH12) ?? 0} / Lower{' '}
                {asNum(asRec(hemispheresRec.lowerHorizonH1ToH6).count) ?? asNum(hemispheresRec.lowerHorizonH1ToH6) ?? 0}
              </p>
            </div>

            <div className="rounded-2xl border border-[#DED6C8] bg-[#FAF7F2] p-4 space-y-2.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#3D3830]">
                Governance &amp; Cores
              </p>
              <p className="ci-num text-xs text-[#5C5449]">
                <strong className="text-[#2D6A4F]">
                  {String(robustMultiCounts.robustFindingsCount ?? robustCounts.robustFindingsCount ?? '—')}
                </strong>{' '}
                robust signals ·{' '}
                <strong className="text-[#3D3830]">
                  {dominantBasins.length > 0 ? dominantBasins.length : governanceHubs.length}
                </strong>{' '}
                key hubs
              </p>
              <button
                type="button"
                onClick={() => onNavigateView('foundations', 'sign-occupancy-governance')}
                className="text-xs font-bold text-[#8B6D34] hover:text-[#3D3830] cursor-pointer"
              >
                Explore Signs &amp; Elements →
              </button>
            </div>
          </div>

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

  if (activeTab === 'highlights-contrasts') {
    return (
      <div className="ci-cq min-w-0 space-y-5">
        {quickNav}
        <PanelContextBar panelContext={panelContext} />

        <section className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] ci-cq-card-pad space-y-4">
          <div className="ci-cq-split-header border-b border-[#DED6C8] pb-3">
            <div className="flex items-center gap-2 min-w-0">
              <ShieldAlert className="h-4 w-4 text-[#B8965A] shrink-0" />
              <div className="min-w-0">
                <h2 className="ci-display text-[19px] font-semibold text-[#3D3830]">
                  Highlights &amp; Divisional Contrasts
                </h2>
                <p className="text-[11.5px] text-[#716B60]">
                  Key shifts between natal D1 and Navamsa D9 alongside unresolved tensions
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigateView('reliability', 'conflict-reconciliation')}
              className="min-h-[36px] inline-flex items-center gap-1.5 rounded-xl bg-[#25221E] px-3 py-1.5 text-xs font-extrabold text-[#FAF7F2] hover:bg-[#332E28] cursor-pointer whitespace-nowrap"
            >
              <span>Open Conflicting Influences</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#B8965A]" />
            </button>
          </div>

          <div className="ci-cq-grid-2 gap-4">
            <div className="rounded-2xl border border-[#DED6C8] bg-[#FAF7F2] p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#3D3830]">
                  D1 vs D9 Maturation Contrasts ({d1VsD9Contrasts.length})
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
                  {d1VsD9Contrasts.slice(0, 5).map((c, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => onInspectEntity(String(c.entityRef || `planet:${String(c.planet || 'Sun')}`))}
                      className="w-full py-2 text-left flex items-center justify-between gap-2 hover:text-[#8B6D34] cursor-pointer text-xs"
                    >
                      <span className="font-bold text-[#3D3830]">{String(c.planet || 'Planet')}</span>
                      <span className="ci-num text-[#5C5449]">
                        D1 {String(c.d1Dignity || '—')} → D9 {String(c.d9Dignity || '—')}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-[#DED6C8] bg-[#FAF7F2] p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#3D3830]">
                  Active Chart Tensions ({activeConflicts.length})
                </h3>
                <button
                  type="button"
                  onClick={() => onNavigateView('yogas-doshas', 'cancellation-mitigation')}
                  className="text-xs font-bold text-[#8B6D34] hover:text-[#3D3830] cursor-pointer"
                >
                  Mitigations →
                </button>
              </div>
              {activeConflicts.length === 0 ? (
                <p className="text-xs text-[#716B60]">
                  {rankedDiscoveries.length > 0
                    ? `${rankedDiscoveries.length} top signals highlighted below.`
                    : 'No conflicting signals awaiting reconciliation.'}
                </p>
              ) : (
                <ul className="space-y-2 text-xs text-[#5C5449]">
                  {activeConflicts.slice(0, 4).map((cf, idx) => (
                    <li key={idx} className="rounded-xl border border-[#DED6C8] bg-[#FDFBF7] px-3 py-2">
                      <span className="font-bold text-[#3D3830] block">
                        {String(cf.title || cf.topic || cf.conflictType || 'Signal Contrast')}
                      </span>
                      <span className="text-[11px] text-[#716B60]">
                        {humanizeCopyText(String(cf.summary || cf.description || ''), effectiveLabMode)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>
      </div>
    );
  }

  if (activeTab === 'reliability') {
    return (
      <div className="ci-cq min-w-0 space-y-5">
        {quickNav}
        <PanelContextBar panelContext={panelContext} />

        <section className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] ci-cq-card-pad space-y-4">
          <div className="ci-cq-split-header border-b border-[#DED6C8] pb-3">
            <div className="flex items-center gap-2 min-w-0">
              <ShieldCheck className="h-4 w-4 text-[#2D6A4F] shrink-0" />
              <div className="min-w-0">
                <h2 className="ci-display text-[19px] font-semibold text-[#3D3830]">
                  Chart Coverage &amp; Birth Data Dependability
                </h2>
                <p className="text-[11.5px] text-[#716B60]">
                  Astronomical coordinate integrity, ephemeris conventions, and sensitivity standing
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigateView('reliability', 'birth-data-dependability')}
              className="min-h-[36px] inline-flex items-center gap-1.5 rounded-xl bg-[#25221E] px-3 py-1.5 text-xs font-extrabold text-[#FAF7F2] hover:bg-[#332E28] cursor-pointer whitespace-nowrap"
            >
              <span>Open Dependability Audit</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#B8965A]" />
            </button>
          </div>

          <div className="ci-cq-grid-3 gap-3.5 text-xs">
            <div className="rounded-2xl border border-[#DED6C8] bg-[#FAF7F2] p-4 space-y-1.5">
              <span className="text-[10.5px] font-semibold uppercase tracking-wider text-[#716B60]">
                Ayanamsa &amp; Node Convention
              </span>
              <p className="ci-num font-bold text-[#3D3830]">
                {bridge?.ayanamsa || 'Lahiri'} · {humanize(bridge?.nodeConvention || 'true_node')}
              </p>
            </div>
            <div className="rounded-2xl border border-[#DED6C8] bg-[#FAF7F2] p-4 space-y-1.5">
              <span className="text-[10.5px] font-semibold uppercase tracking-wider text-[#716B60]">
                Bridge Verification
              </span>
              <p className="ci-num font-bold text-[#2D6A4F]">
                {humanize(bridge?.bridgeStatus || 'verified')}
              </p>
            </div>
            <div className="rounded-2xl border border-[#DED6C8] bg-[#FAF7F2] p-4 space-y-1.5">
              <span className="text-[10.5px] font-semibold uppercase tracking-wider text-[#716B60]">
                Robust vs Sensitivity Signals
              </span>
              <p className="ci-num font-bold text-[#3D3830]">
                {String(robustMultiCounts.robustFindingsCount ?? robustCounts.robustFindingsCount ?? '—')} robust ·{' '}
                {String(multiFactorRobust.sensitivityChangesCount ?? 0)} birth-time sensitive
              </p>
            </div>
          </div>

          {birthChartCrossLinkBar}
        </section>
      </div>
    );
  }

  return (
    <div className="ci-cq min-w-0 space-y-5">
      {quickNav}
      <PanelContextBar panelContext={panelContext} />
      {birthChartCrossLinkBar}

      {/* ══ BAND 1: MODULAR BENTO HERO (WARM OBSIDIAN ANCHOR + INTERACTIVE KUNDLI SURFACE) ══ */}
      <div className="ci-cq-grid-2-asym gap-4 items-stretch">
        {/* Left: Warm Obsidian Observational Anchor */}
        <section className="min-w-0 rounded-3xl bg-gradient-to-br from-[#25221E] to-[#2F2B26] ci-cq-card-pad text-[#F4EFE6] border border-[#3D3830]/25 flex flex-col justify-between gap-4">
          <div className="space-y-4 min-w-0">
            {/* Top Ascendant Identity Row */}
            <div className="ci-cq-split-header border-b border-[#F4EFE6]/10 pb-3.5" data-align="start">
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
                    · {String(asc.nakshatra || '—')}
                    {asc.pada != null ? ` P${String(asc.pada)}` : ''}
                  </span>
                </div>
                <p className="text-xs text-[#F4EFE6]/72">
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
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#F4EFE6]/15 bg-[#FAF7F2]/[0.06] px-3 py-1.5 text-xs font-bold text-[#F4EFE6] hover:border-[#B8965A] transition-[border-color] duration-150 cursor-pointer whitespace-nowrap shrink-0"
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
                className="min-h-[44px] rounded-2xl border border-[#F4EFE6]/10 bg-[#FAF7F2]/[0.05] px-3.5 py-2.5 text-left hover:border-[#B8965A]/55 transition-[border-color] duration-150 cursor-pointer space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#B8965A]">
                    ☉ Surya
                  </span>
                  <ArrowUpRight className="h-3 w-3 text-[#F4EFE6]/45 shrink-0" />
                </div>
                <div className="flex items-baseline justify-between gap-1.5">
                  <span className="ci-display text-lg font-bold text-[#F4EFE6]">
                    {formatShortSign(sun.sign)}
                  </span>
                  <span className="ci-num text-[10.5px] text-[#F4EFE6]/72">
                    H{String(sun.house ?? '—')} · {String(sun.dms || '—')}
                  </span>
                </div>
                <p className="text-[10.5px] text-[#F4EFE6]/65 truncate">
                  {String(sun.nakshatra || '—')} · {String(sun.dignity || 'Baseline')}
                </p>
              </button>

              {/* Tile 2: Moon */}
              <button
                type="button"
                onClick={() => onInspectEntity('planet:Moon')}
                className="min-h-[44px] rounded-2xl border border-[#F4EFE6]/10 bg-[#FAF7F2]/[0.05] px-3.5 py-2.5 text-left hover:border-[#B8965A]/55 transition-[border-color] duration-150 cursor-pointer space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#B8965A]">
                    ☽ Chandra
                  </span>
                  <ArrowUpRight className="h-3 w-3 text-[#F4EFE6]/45 shrink-0" />
                </div>
                <div className="flex items-baseline justify-between gap-1.5">
                  <span className="ci-display text-lg font-bold text-[#F4EFE6]">
                    {formatShortSign(moon.sign)}
                  </span>
                  <span className="ci-num text-[10.5px] text-[#F4EFE6]/72">
                    H{String(moon.house ?? '—')} · {String(moon.dms || '—')}
                  </span>
                </div>
                <p className="text-[10.5px] text-[#F4EFE6]/65 truncate">
                  {String(moon.nakshatra || '—')}
                  {moon.pada != null ? ` P${String(moon.pada)}` : ''} · {String(moon.dignity || 'Baseline')}
                </p>
              </button>

              {/* Tile 3: Active Dasha Stack */}
              <div className="rounded-2xl border border-[#F4EFE6]/10 bg-[#FAF7F2]/[0.05] px-3.5 py-2.5 flex flex-col justify-between gap-1.5">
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
                      <div className="h-2 w-full rounded-full bg-[#F4EFE6]/12 overflow-hidden">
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
          <div className="ci-cq-grid-western-big4 gap-px bg-[#F4EFE6]/10 rounded-2xl border border-[#F4EFE6]/10 overflow-hidden">
            <button
              type="button"
              onClick={() => onNavigateView('yogas-doshas', 'qualified-yoga-inventory')}
              className="min-h-[54px] bg-[#2A2622] px-3 py-2.5 text-left hover:bg-[#332E29] transition-[background-color] duration-150 cursor-pointer flex items-center justify-between gap-1.5 min-w-0"
            >
              <div>
                <p className="text-[9.5px] font-semibold uppercase tracking-wider text-[#F4EFE6]/60">
                  Qualified Yogas
                </p>
                <p className="ci-num text-lg font-bold text-[#82A58A]">
                  {counts.qualifiedYogasCount != null ? String(counts.qualifiedYogasCount) : '—'}
                </p>
              </div>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#F4EFE6]/40 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => onNavigateView('yogas-doshas', 'dosha-inventory')}
              className="min-h-[54px] bg-[#2A2622] px-3 py-2.5 text-left hover:bg-[#332E29] transition-[background-color] duration-150 cursor-pointer flex items-center justify-between gap-1.5 min-w-0"
            >
              <div className="min-w-0">
                <p className="text-[9.5px] font-semibold uppercase tracking-wider text-[#F4EFE6]/60 truncate">
                  Dosha / Friction
                </p>
                <p className="ci-num text-lg font-bold text-[#C47C6E]">
                  {counts.qualifiedDoshasCount != null ? String(counts.qualifiedDoshasCount) : '—'}
                </p>
              </div>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#F4EFE6]/40 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => onNavigateView('houses', 'house-overview')}
              className="min-h-[54px] bg-[#2A2622] px-3 py-2.5 text-left hover:bg-[#332E29] transition-[background-color] duration-150 cursor-pointer flex items-center justify-between gap-1.5 min-w-0"
            >
              <div className="min-w-0">
                <p className="text-[9.5px] font-semibold uppercase tracking-wider text-[#F4EFE6]/60 truncate">
                  Peak SAV · Robust
                </p>
                <p className="ci-num text-lg font-bold text-[#F4EFE6] truncate">
                  {strongestSavHouse.houseNumber != null
                    ? `H${String(strongestSavHouse.houseNumber)} · ${String(strongestSavHouse.savBindus ?? '—')}p`
                    : `${String(robustCounts.robustFindingsCount ?? '—')} Core`}
                </p>
              </div>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#F4EFE6]/40 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => onNavigateView('planets', 'planet-by-planet-explorer')}
              className="min-h-[54px] bg-[#2A2622] px-3 py-2.5 text-left hover:bg-[#332E29] transition-[background-color] duration-150 cursor-pointer flex items-center justify-between gap-1.5 min-w-0"
            >
              <div className="min-w-0">
                <p className="text-[9.5px] font-semibold uppercase tracking-wider text-[#F4EFE6]/60 truncate">
                  Top Capacity
                </p>
                <p className="ci-num text-[15px] font-bold text-[#B8965A] truncate">
                  {topCapacityItem
                    ? `${topCapacityItem.label} ${topCapacityItem.formattedValue}`
                    : 'Explore'}
                </p>
              </div>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#F4EFE6]/40 shrink-0" />
            </button>
          </div>
        </section>

        {/* Right: Synchronized 10-Lens Analytical Kundli Surface */}
        <AnalyticalKundliPanel
          initialLens="standard"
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
      <section className="space-y-3 min-w-0">
        {footprintRows.length > 0 && (
          <div className="min-w-0 rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] ci-cq-card-pad">
            <DiscreteHeatMatrix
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
        )}

        {Object.keys(structProfile).length > 0 && (
          <div className="ci-cq-grid-3 gap-px bg-[#DED6C8] rounded-3xl border border-[#DED6C8] overflow-hidden">
            <button
              type="button"
              onClick={() =>
                onNavigateView('foundations', 'sign-occupancy-governance')
              }
              className="min-w-0 bg-[#FDFBF7] p-4 text-left hover:bg-[#F7F4EE] transition-[background-color] duration-150 cursor-pointer space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#3D3830]">
                  Elements &amp; Modalities
                </span>
                <span className="text-[11px] font-bold text-[#8B6D34]">
                  Signs →
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1.5 text-[11px]">
                {(['fire', 'earth', 'air', 'water'] as const).map((el) => {
                  const rec = asRec(elementsRec[el]);
                  const count = asNum(rec.count) ?? 0;
                  return (
                    <div key={el} className="border-t border-[#DED6C8] pt-1">
                      <span className="block capitalize text-[10px] text-[#716B60]">{el}</span>
                      <span className="ci-num font-bold text-[#3D3830]">
                        {count}
                      </span>
                    </div>
                  );
                })}
              </div>
              <p className="ci-num text-[10.5px] text-[#716B60]">
                Movable {asNum(asRec(modalitiesRec.movable).count) ?? 0} · Fixed{' '}
                {asNum(asRec(modalitiesRec.fixed).count) ?? 0} · Dual{' '}
                {asNum(asRec(modalitiesRec.dual).count) ?? 0}
              </p>
            </button>

            <button
              type="button"
              onClick={() => onNavigateView('houses', 'house-overview')}
              className="min-w-0 bg-[#FDFBF7] p-4 text-left hover:bg-[#F7F4EE] transition-[background-color] duration-150 cursor-pointer space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#3D3830]">
                  Hemisphere &amp; Sect
                </span>
                <span className="text-[11px] font-bold text-[#8B6D34]">
                  Houses →
                </span>
              </div>
              <div className="ci-cq-grid-2-compact gap-2 text-[11px]">
                <div>
                  <span className="text-[#716B60]">Chart Sect: </span>
                  <strong className="capitalize text-[#3D3830]">
                    {humanize(sectRec.chartSect || 'day')}
                  </strong>
                </div>
                <div>
                  <span className="text-[#716B60]">Lagna: </span>
                  <strong className="capitalize text-[#3D3830]">
                    {humanize(structProfile.lagnaElement || '—')} ·{' '}
                    {humanize(structProfile.lagnaModality || '—')}
                  </strong>
                </div>
              </div>
              <p className="ci-num text-[10.5px] text-[#716B60]">
                East {asNum(asRec(hemispheresRec.easternH10ToH3).count) ?? asNum(hemispheresRec.easternH10ToH3) ?? 0} / West{' '}
                {asNum(asRec(hemispheresRec.westernH4ToH9).count) ?? asNum(hemispheresRec.westernH4ToH9) ?? 0} · Upper{' '}
                {asNum(asRec(hemispheresRec.upperHorizonH7ToH12).count) ?? asNum(hemispheresRec.upperHorizonH7ToH12) ?? 0} / Lower{' '}
                {asNum(asRec(hemispheresRec.lowerHorizonH1ToH6).count) ?? asNum(hemispheresRec.lowerHorizonH1ToH6) ?? 0}
              </p>
            </button>

            <button
              type="button"
              onClick={() => onNavigateView('structure', 'dominant-planetary-cores')}
              className="min-w-0 bg-[#FDFBF7] p-4 text-left hover:bg-[#F7F4EE] transition-[background-color] duration-150 cursor-pointer space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#3D3830]">
                  Robustness Standing
                </span>
                <span className="text-[11px] font-bold text-[#8B6D34]">
                  Structure →
                </span>
              </div>
              <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-xs">
                <span>
                  <strong className="ci-num text-[#2D6A4F]">
                    {String(
                      robustMultiCounts.robustFindingsCount ??
                        robustCounts.robustFindingsCount ??
                        '—'
                    )}
                  </strong>{' '}
                  <span className="text-[11px] text-[#716B60]">robust signals</span>
                </span>
                <span>
                  <strong className="ci-num text-[#3D3830]">
                    {String(multiFactorRobust.redundancyPathwaysCount ?? 0)}
                  </strong>{' '}
                  <span className="text-[11px] text-[#716B60]">redundancy pathways</span>
                </span>
              </div>
              <p className="ci-num text-[10.5px] text-[#716B60]">
                Emergent {String(multiFactorRobust.emergentPatternsCount ?? 0)} · Sensitivity shifts{' '}
                {String(multiFactorRobust.sensitivityChangesCount ?? 0)}
              </p>
            </button>
          </div>
        )}
      </section>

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
              onClick={() => onNavigateView('reliability', 'conflict-reconciliation')}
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
              const kindStr = humanize(disc.kind || 'signal');
              const isFriction =
                String(disc.kind).includes('lagnesh') ||
                String(disc.kind).includes('dosha') ||
                String(disc.kind).includes('trough');
              return (
                <div
                  key={String(disc.id || disc.discoveryId || idx)}
                  className="py-3 first:pt-1 last:pb-1 ci-cq-split-header"
                >
                  <button
                    type="button"
                    onClick={() => onInspectEntity(ref)}
                    className="ci-cq-split-header-main min-w-0 flex-1 text-left group cursor-pointer space-y-0.5"
                  >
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
                      onClick={() => onNavigateView(targetCat, targetView)}
                      className="min-h-[36px] inline-flex items-center gap-1 rounded-xl bg-[#25221E] px-2.5 py-1.5 text-[11px] font-extrabold text-[#FAF7F2] hover:bg-[#332E28] transition-[background-color] duration-150 cursor-pointer whitespace-nowrap"
                    >
                      <span>Open View</span>
                      <ArrowUpRight className="h-3 w-3 text-[#B8965A]" />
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
