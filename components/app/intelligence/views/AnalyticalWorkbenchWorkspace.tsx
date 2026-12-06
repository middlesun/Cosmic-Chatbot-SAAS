import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Bookmark,
  Check,
  Copy,
  FlaskConical,
  GitCompareArrows,
  Layers,
  Search,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import CustomSelect, { type CustomSelectOption } from '../../CustomSelect';
import AnalyticalDataGrid, { type AnalyticalGridColumn } from '../AnalyticalDataGrid';
import AvailabilityStateBadge, { AvailabilityStateBanner } from '../AvailabilityStateBadge';
import DualChannelComparator from '../DualChannelComparator';
import { useIntelligence } from '../IntelligenceContext';
import MultiaxisRadarChart, {
  type RadarAxisDef,
  type RadarEntitySeries,
} from '../MultiaxisRadarChart';
import {
  NCI_DIMENSION_LABELS,
  normalizeCanonicalAxisId,
  PAI_DIMENSION_LABELS,
  PHI_DIMENSION_LABELS,
  resolveCanonicalAxisLabel,
} from '../canonicalAxes';
import {
  formatConflictFamilyLabel,
  formatTrustCeiling,
  humanizeCopyText,
} from '../humanizeIntelligence';
import { CI_OBSIDIAN, CI_SEMANTIC_PILLS } from '../intelligenceDesignTokens';
import {
  formatShortSign,
  type ChartIntelligenceHouseFrame,
  type ChartIntelligencePillarId,
  type ChartIntelligenceViewId,
  type IntelligenceViewDef,
  type PanelRenderContext,
} from '../intelligenceTypes';
import { BentoAccordion } from '../ui/BentoAccordion';
import { SlidingSegmentedControl } from '../ui/SlidingSegmentedControl';
import {
  asArr,
  asNum,
  asRec,
  boundHouseFromRef,
  boundPlanetFromRef,
  CategoryQuickTabs,
  cleanRef,
  GRAHA_SYMBOLS,
  humanize,
  normalizeEntityRef,
  PanelContextBar,
  type AnyRec,
} from './sharedHelpers';

export interface AnalyticalWorkbenchWorkspaceProps {
  destination?: IntelligenceViewDef;
  viewId: string;
  data: AnyRec;
  houseFrame: ChartIntelligenceHouseFrame;
  panelContext?: PanelRenderContext;
  onInspectEntity: (ref: string) => void;
  onNavigateView: (pillar: ChartIntelligencePillarId, view: ChartIntelligenceViewId) => void;
}

const TOOLS_TABS: Array<{
  pillar: ChartIntelligencePillarId;
  view: ChartIntelligenceViewId;
  label: string;
}> = [
  { pillar: 'tools', view: 'compare-entities', label: 'Compare & Overlay' },
  { pillar: 'tools', view: 'trace-analytical-findings', label: 'Trace Findings' },
  { pillar: 'tools', view: 'structural-experiments', label: 'What-If Analysis' },
];

interface SessionBookmarkItem {
  id: string;
  label: string;
  profileId: string;
  profileName: string;
  houseFrame: ChartIntelligenceHouseFrame;
  targetDate: string;
  createdAtIso: string;
}

const BOOKMARK_STORAGE_KEY = 'cosmic_council_ci_session_bookmarks_v1';

const PLANET_NAMES = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu'] as const;
const HOUSE_NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const;

export const AnalyticalWorkbenchWorkspace: React.FC<AnalyticalWorkbenchWorkspaceProps> = ({
  destination,
  houseFrame,
  panelContext,
  onInspectEntity,
  onNavigateView,
}) => {
  const activeDestId = destination?.id || 'compare-entities';
  const {
    profiles,
    activeProfileId,
    targetDate,
    setHouseFrame,
    getCachedSlice,
    loadSlice,
    isLabMode,
    comparedEntities,
    toggleComparedEntity,
    clearComparedEntities,
  } = useIntelligence();

  const boundPlanet = boundPlanetFromRef(panelContext?.boundEntityRef);
  const boundHouse = boundHouseFromRef(panelContext?.boundEntityRef);

  // Compare Entities state (hydrates from panel binding or shared comparedEntities if pinned)
  const pinnedPlanets = useMemo(
    () =>
      comparedEntities
        .filter((r) => r.startsWith('planet:'))
        .map((r) => r.replace('planet:', '')),
    [comparedEntities]
  );
  const pinnedHouses = useMemo(
    () =>
      comparedEntities
        .filter((r) => r.startsWith('house:'))
        .map((r) => r.replace('house:', '')),
    [comparedEntities]
  );

  const [compareKind, setCompareKind] = useState<'planets' | 'houses'>(() =>
    boundHouse !== null
      ? 'houses'
      : boundPlanet
      ? 'planets'
      : pinnedHouses.length >= 2 && pinnedPlanets.length === 0
      ? 'houses'
      : 'planets'
  );
  const [leftPlanet, setLeftPlanet] = useState<string>(
    () => boundPlanet || pinnedPlanets[0] || 'Sun'
  );
  const [rightPlanet, setRightPlanet] = useState<string>(() => pinnedPlanets[1] || 'Saturn');
  const [thirdPlanet, setThirdPlanet] = useState<string>(() => pinnedPlanets[2] || 'Jupiter');
  const [leftHouse, setLeftHouse] = useState<string>(
    () => (boundHouse !== null ? String(boundHouse) : pinnedHouses[0] || '1')
  );
  const [rightHouse, setRightHouse] = useState<string>(() => pinnedHouses[1] || '10');
  const [thirdHouse, setThirdHouse] = useState<string>(() => pinnedHouses[2] || '7');
  const [showThirdSlot, setShowThirdSlot] = useState<boolean>(
    () => pinnedPlanets.length >= 3 || pinnedHouses.length >= 3
  );

  const bindingSyncKey = `${activeProfileId || ''}|${targetDate}|${houseFrame}|${panelContext?.panelId || ''}|${boundPlanet || ''}|${boundHouse ?? ''}`;
  useEffect(() => {
    if (boundPlanet) {
      setCompareKind('planets');
      setLeftPlanet(boundPlanet);
    } else if (boundHouse !== null) {
      setCompareKind('houses');
      setLeftHouse(String(boundHouse));
    }
  }, [bindingSyncKey, boundHouse, boundPlanet]);

  useEffect(() => {
    if (compareKind === 'planets' && pinnedPlanets[2]) {
      setThirdPlanet(pinnedPlanets[2]);
      setShowThirdSlot(true);
    } else if (compareKind === 'houses' && pinnedHouses[2]) {
      setThirdHouse(pinnedHouses[2]);
      setShowThirdSlot(true);
    }
  }, [compareKind, pinnedHouses, pinnedPlanets]);

  // Trace Findings state
  const [traceFilterKind, setTraceFilterKind] = useState<'all' | 'planets' | 'houses' | 'configs' | 'conflicts'>('all');
  const [traceSearch, setTraceSearch] = useState<string>('');

  // Structural Experiments state
  const [strictFilterPreview, setStrictFilterPreview] = useState<'comprehensive' | 'strict'>('comprehensive');
  const [scenarioFilter, setScenarioFilter] = useState<'all' | 'birth_time' | 'methodological'>('all');

  // Session Bookmarks state
  const [bookmarkTitle, setBookmarkTitle] = useState<string>('');
  const [copiedUrl, setCopiedUrl] = useState<boolean>(false);
  const [bookmarks, setBookmarks] = useState<SessionBookmarkItem[]>(() => {
    try {
      const raw = localStorage.getItem(BOOKMARK_STORAGE_KEY);
      if (!raw) return [];
      const parsed: unknown = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as SessionBookmarkItem[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    if (!activeProfileId) return;
    const ensure = (key: Parameters<typeof loadSlice>[0]) => {
      if (!getCachedSlice(key)) void loadSlice(key);
    };
    if (activeDestId === 'compare-entities' || activeDestId === 'overlay-analytical-perspectives') {
      ensure('planets');
      ensure('houses');
      ensure('deliverability');
    } else if (activeDestId === 'trace-analytical-findings') {
      ensure('planets');
      ensure('houses');
      ensure('yogas_doshas');
      ensure('conflicts');
    } else if (activeDestId === 'structural-experiments') {
      ensure('planets');
      ensure('houses');
      ensure('deliverability');
      ensure('structural');
      ensure('yogas_doshas');
      ensure('dependability');
    }
  }, [activeDestId, activeProfileId, getCachedSlice, loadSlice]);

  const planetsData = asRec(getCachedSlice('planets')?.data);
  const housesData = asRec(getCachedSlice('houses')?.data);
  const delivData = asRec(getCachedSlice('deliverability')?.data);
  const structData = asRec(getCachedSlice('structural')?.data);
  const ydData = asRec(getCachedSlice('yogas_doshas')?.data);
  const conflictData = asRec(getCachedSlice('conflicts')?.data);
  const depData = asRec(getCachedSlice('dependability')?.data);

  const classicalPlanets = useMemo(() => asArr(planetsData.classicalPlanets), [planetsData.classicalPlanets]);
  const lunarNodes = useMemo(() => asArr(planetsData.lunarNodes), [planetsData.lunarNodes]);
  const allPlanets = useMemo(() => [...classicalPlanets, ...lunarNodes], [classicalPlanets, lunarNodes]);
  const allHouses = useMemo(() => asArr(housesData.houses), [housesData.houses]);
  const planetaryResps = useMemo(
    () => asArr(delivData.planetaryResponsibilities),
    [delivData.planetaryResponsibilities]
  );

  const isPinned = Boolean(panelContext?.isEntityPinned && panelContext?.boundEntityRef);
  const panelContextBar = (
    <PanelContextBar
      panelContext={panelContext}
      currentEntityRef={compareKind === 'planets' ? `planet:${leftPlanet}` : `house:${leftHouse}`}
      onResetToBound={() => {
        if (boundPlanet) {
          setCompareKind('planets');
          setLeftPlanet(boundPlanet);
        } else if (boundHouse !== null) {
          setCompareKind('houses');
          setLeftHouse(String(boundHouse));
        }
      }}
    />
  );

  const quickNav = (
    <CategoryQuickTabs
      items={TOOLS_TABS}
      activeViewId={activeDestId}
      onNavigateView={onNavigateView}
    />
  );

  // Reusable Multi-Lens Frame Overlay Grid
  const overlaySection = useMemo(() => {
    const respByPlanet = new Map<string, AnyRec[]>();
    for (const r of planetaryResps) {
      const sub = String(r.subject || '');
      if (!respByPlanet.has(sub)) respByPlanet.set(sub, []);
      respByPlanet.get(sub)!.push(r);
    }

    const overlayCols: AnalyticalGridColumn<AnyRec>[] = [
      {
        key: 'planet',
        label: 'Planet',
        sticky: true,
        sortValue: (p) => String(p.planet),
        render: (p) => `${GRAHA_SYMBOLS[String(p.planet)] || ''} ${String(p.planet)}`,
      },
      {
        key: 'frames',
        label: 'D1 / Sripati / KP',
        render: (p) => {
          const pos = asRec(p.positions);
          return (
            <span className="ci-num tabular-nums text-[11px] text-[#3D3830]">
              H{String(pos.d1House ?? '—')} / H{String(pos.sripatiHouse ?? '—')} / H{String(pos.kpHouse ?? '—')}
            </span>
          );
        },
      },
      {
        key: 'condition',
        label: isLabMode ? 'Condition (PHI / NCI)' : 'Planetary Condition',
        render: (p) => {
          const pos = asRec(p.positions);
          const trust = p.trustCeiling || p.reliabilityCeiling || 'usable';
          return (
            <span className="capitalize text-[#5C5449]">
              {pos.d1Dignity ? humanize(pos.d1Dignity) : 'Node'} · {formatTrustCeiling(trust, isLabMode)}
            </span>
          );
        },
      },
      {
        key: 'authority',
        label: isLabMode ? 'Authority (PAI)' : 'Functional Authority',
        render: (p) => {
          const ori = asRec(p.functionalOrientation);
          return (
            <span className="capitalize text-[#3D3830]">
              {ori.role ? humanize(ori.role) : p.kind === 'lunar_node' ? 'Nodal agent' : 'Functional'}
            </span>
          );
        },
      },
      {
        key: 'deliverability',
        label: isLabMode ? 'Deliverability (K08)' : 'Fulfillment Readiness',
        render: (p) => {
          const resps = respByPlanet.get(String(p.planet)) || [];
          if (resps.length === 0) return <span className="text-[#8B8275]">Nodal / Secondary</span>;
          const statuses = Array.from(new Set(resps.map((r) => humanize(r.deliverabilityStatus))));
          return (
            <span className="capitalize text-[#2D6A4F] font-medium">
              {statuses.slice(0, 2).join(', ')} ({resps.length})
            </span>
          );
        },
      },
    ];

    return (
      <div className="space-y-3">
        <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] px-4 py-3 text-xs text-[#8B8275] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-[#B8965A]" />
            <span>
              {isLabMode ? (
                <>
                  Simultaneous multi-lens overlay uniting <strong className="text-[#3D3830]">House Frames</strong>, <strong className="text-[#3D3830]">Condition (PHI/NCI)</strong>, <strong className="text-[#3D3830]">Functional Authority (PAI)</strong>, and <strong className="text-[#3D3830]">Deliverability (K08)</strong> without collapsing metrics.
                </>
              ) : (
                <>
                  Simultaneous multi-lens overlay uniting <strong className="text-[#3D3830]">House Frames</strong>, <strong className="text-[#3D3830]">Planetary Condition</strong>, <strong className="text-[#3D3830]">Functional Authority</strong>, and <strong className="text-[#3D3830]">Fulfillment Readiness</strong> without collapsing metrics.
                </>
              )}
            </span>
          </div>
        </div>

        <AnalyticalDataGrid
          rows={allPlanets}
          columns={overlayCols}
          getRowKey={(p) => String(p.planet)}
          onRowClick={(p) => onInspectEntity(`planet:${String(p.planet)}`)}
          caption="Click any planetary row to open the step-by-step Lineage Inspector."
        />
      </div>
    );
  }, [allPlanets, isLabMode, onInspectEntity, planetaryResps]);

  // ── 1. COMPARE ENTITIES & PERSPECTIVE OVERLAY ────────────────────────────────
  if (activeDestId === 'compare-entities' || activeDestId === 'overlay-analytical-perspectives') {
    const planetOptions: CustomSelectOption[] = PLANET_NAMES.map((p) => ({
      value: p,
      label: `${GRAHA_SYMBOLS[p] || '•'} ${p}`,
    }));
    const houseOptions: CustomSelectOption[] = HOUSE_NUMBERS.map((h) => ({
      value: String(h),
      label: `House H${h}`,
    }));

    const findPlanet = (name: string) =>
      allPlanets.find((p) => String(p.planet) === name) || null;
    const findResps = (name: string) =>
      planetaryResps.filter((r) => String(r.subject) === name);
    const findHouse = (numStr: string) =>
      allHouses.find((h) => String(h.houseNumber) === numStr) || null;

    const pLeft = findPlanet(leftPlanet);
    const pRight = findPlanet(rightPlanet);
    const pThird = showThirdSlot ? findPlanet(thirdPlanet) : null;
    const hLeft = findHouse(leftHouse);
    const hRight = findHouse(rightHouse);
    const hThird = showThirdSlot ? findHouse(thirdHouse) : null;

    return (
      <div className="ci-cq min-w-0 space-y-5">
        {quickNav}
        {panelContextBar}

        <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] ci-cq-card-pad space-y-4 text-xs">
          <div className="ci-cq-split-header">
            <div className="ci-cq-split-header-main flex items-center gap-2 min-w-0">
              <GitCompareArrows className="h-4 w-4 text-[#B8965A] shrink-0" />
              <h2 className="ci-display text-[18px] font-semibold text-[#3D3830]">
                Side-by-Side Entity Comparison &amp; Frame Overlay
              </h2>
            </div>
            <div className="ci-cq-split-header-actions flex flex-wrap items-center gap-2 shrink-0">
              <SlidingSegmentedControl
                items={[
                  { id: 'planets', label: 'Compare Planets' },
                  { id: 'houses', label: 'Compare Houses' },
                ]}
                activeId={compareKind}
                onChange={(id) => setCompareKind(id as 'planets' | 'houses')}
                size="sm"
                variant="oat-bar"
                layout="scroll"
                shape="pill"
                ariaLabel="Choose entity kind for comparison"
              />
              <button
                type="button"
                onClick={() => setShowThirdSlot((prev) => !prev)}
                className="min-h-[34px] rounded-xl border border-[#DED6C8] bg-[#F7F4EE] px-3 py-1 text-[11px] font-bold text-[#3D3830] hover:border-[#B8965A] cursor-pointer whitespace-nowrap"
              >
                {showThirdSlot ? '− 2 Entities' : '+ Add 3rd Entity'}
              </button>
            </div>
          </div>

          {comparedEntities.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#F7F4EE] px-3.5 py-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-medium text-[#8B8275]">
                  Pinned across views ({comparedEntities.length}/3):
                </span>
                {comparedEntities.map((ref) => (
                  <button
                    key={ref}
                    type="button"
                    onClick={() => {
                      if (ref.startsWith('planet:')) {
                        setCompareKind('planets');
                        setLeftPlanet(ref.replace('planet:', ''));
                      } else if (ref.startsWith('house:')) {
                        setCompareKind('houses');
                        setLeftHouse(ref.replace('house:', ''));
                      }
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#DED6C8] bg-[#FDFBF7] px-2 py-0.5 text-[11px] font-bold text-[#3D3830] hover:border-[#B8965A] cursor-pointer"
                  >
                    <span>{cleanRef(ref)}</span>
                    <span
                      role="button"
                      tabIndex={0}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleComparedEntity(ref);
                      }}
                      className="text-[#8B8275] hover:text-[#9E4438] ml-0.5 font-semibold"
                    >
                      ×
                    </span>
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={clearComparedEntities}
                className="text-[11px] font-semibold text-[#8B6D34] hover:text-[#3D3830] cursor-pointer"
              >
                Clear Pins
              </button>
            </div>
          )}

          <div className={showThirdSlot ? 'ci-cq-grid-3 gap-3' : 'ci-cq-grid-2-list gap-3'}>
            <CustomSelect
              value={compareKind === 'planets' ? leftPlanet : leftHouse}
              onChange={(val) => {
                if (isPinned) return;
                if (compareKind === 'planets') setLeftPlanet(val);
                else setLeftHouse(val);
              }}
              options={compareKind === 'planets' ? planetOptions : houseOptions}
              ariaLabel="Select first entity to compare"
              size="sm"
              boldTrigger
            />
            <CustomSelect
              value={compareKind === 'planets' ? rightPlanet : rightHouse}
              onChange={(val) =>
                compareKind === 'planets' ? setRightPlanet(val) : setRightHouse(val)
              }
              options={compareKind === 'planets' ? planetOptions : houseOptions}
              ariaLabel="Select second entity to compare"
              size="sm"
              boldTrigger
            />
            {showThirdSlot && (
              <CustomSelect
                value={compareKind === 'planets' ? thirdPlanet : thirdHouse}
                onChange={(val) =>
                  compareKind === 'planets' ? setThirdPlanet(val) : setThirdHouse(val)
                }
                options={compareKind === 'planets' ? planetOptions : houseOptions}
                ariaLabel="Select third entity to compare"
                size="sm"
                boldTrigger
              />
            )}
          </div>
        </div>

        {compareKind === 'planets' ? (
          <div className="space-y-4">
            {pLeft && pRight && (() => {
              const comparedPlanets = showThirdSlot && pThird ? [pLeft, pRight, pThird] : [pLeft, pRight];
              const bothNodes = comparedPlanets.every((p) => p.kind === 'lunar_node');
              const bothClassical = comparedPlanets.every((p) => p.kind !== 'lunar_node');
              if (!bothNodes && !bothClassical) return null;

              const rawAxes = bothNodes
                ? asArr(pLeft.dimensions)
                : asArr(pLeft.phiDimensions);
              if (rawAxes.length < 3) return null;

              const axisDict = bothNodes ? NCI_DIMENSION_LABELS : PHI_DIMENSION_LABELS;
              const axes: RadarAxisDef[] = rawAxes.map((d) => {
                const id = normalizeCanonicalAxisId(String(d.dimensionId));
                const canonicalLabel = axisDict[id] || resolveCanonicalAxisLabel(id, String(d.dimensionKey || id));
                return {
                  id,
                  label: isLabMode ? `${id} · ${canonicalLabel}` : canonicalLabel,
                  shortLabel: canonicalLabel.split(' ')[0],
                };
              });

              const toSeries = (
                pl: AnyRec,
                tone: 'charcoal' | 'bronze' | 'support'
              ): RadarEntitySeries => {
                const dims = bothNodes ? asArr(pl.dimensions) : asArr(pl.phiDimensions);
                const values: Record<string, number | null> = {};
                const formattedValues: Record<string, string | null> = {};
                for (const d of dims) {
                  const id = String(d.dimensionId);
                  values[id] =
                    typeof d.scalarValue === 'number' && Number.isFinite(d.scalarValue)
                      ? Number(d.scalarValue)
                      : null;
                  formattedValues[id] =
                    typeof d.displayValue === 'string' && d.displayValue
                      ? d.displayValue
                      : null;
                }
                const pos = asRec(pl.positions);
                return {
                  id: String(pl.entityRef || pl.planet),
                  entityRef: String(pl.entityRef || `planet:${String(pl.planet)}`),
                  label: String(pl.planet),
                  subtitle: `${formatShortSign(pos.sign)} · H${String(
                    pos.activeFrameHouse ?? pos.d1House ?? '—'
                  )}`,
                  values,
                  formattedValues,
                  tone,
                };
              };

              const radarSeries: RadarEntitySeries[] = [
                toSeries(pLeft, 'charcoal'),
                toSeries(pRight, 'bronze'),
                ...(showThirdSlot && pThird ? [toSeries(pThird, 'support')] : []),
              ];

              return (
                <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] ci-cq-card-pad">
                  <MultiaxisRadarChart
                    dimensionTag={
                      isLabMode
                        ? bothNodes
                          ? '7D NCI Overlay'
                          : '5D PHI Overlay'
                        : bothNodes
                        ? '7-Axis Nodal Overlay'
                        : '5-Axis Health Overlay'
                    }
                    title={`${comparedPlanets.map((p) => String(p.planet)).join(' vs. ')} — Overlaid Axis Comparison`}
                    subtitle="Direct geometric contrast across independent dimensions (no composite averages)"
                    axes={axes}
                    series={radarSeries}
                    onInspectEntity={onInspectEntity}
                  />
                </div>
              );
            })()}

            <div className={`${showThirdSlot ? 'ci-cq-grid-3' : 'ci-cq-grid-2'} gap-4 text-xs`}>
              {(showThirdSlot ? [pLeft, pRight, pThird] : [pLeft, pRight]).map((pl, slotIdx) => {
                const name = pl
                  ? String(pl.planet)
                  : slotIdx === 0
                  ? leftPlanet
                  : slotIdx === 1
                  ? rightPlanet
                  : thirdPlanet;
                const pos = asRec(pl?.positions);
                const ori = asRec(pl?.functionalOrientation);
                const shad = asRec(pl?.shadbala);
                const isNodeCard = pl?.kind === 'lunar_node';
                const phi = isNodeCard ? asArr(pl?.dimensions) : asArr(pl?.phiDimensions);
                const pai = asArr(pl?.paiVector);
                const resps = findResps(name);

                return (
                  <div
                    key={`${slotIdx}-${name}`}
                    className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3.5"
                  >
                    <div className="flex items-start justify-between gap-2 border-b border-[#DED6C8] pb-3">
                      <div className="min-w-0 flex-1">
                        <p className="ci-num text-[10.5px] font-semibold uppercase tracking-wide text-[#8B6D34]">
                          {pl?.kind === 'lunar_node'
                            ? isLabMode
                              ? 'Lunar Node (7D NCI)'
                              : 'Lunar Node'
                            : isLabMode
                            ? 'Classical Planet (5D PHI)'
                            : 'Classical Planet'}
                        </p>
                        <h3 className="ci-display text-[20px] font-semibold text-[#3D3830]">
                          {GRAHA_SYMBOLS[name] || ''} {name}
                        </h3>
                        <p className="text-[#8B8275]">
                          {formatShortSign(pos.sign)} {String(pos.dms || '')} · H
                          {String(pos.activeFrameHouse ?? pos.d1House ?? '—')} ·{' '}
                          {String(pos.nakshatra || '—')}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onInspectEntity(`planet:${name}`)}
                        className="inline-flex items-center gap-1 rounded-xl border border-[#DED6C8] bg-[#F7F4EE] px-2.5 py-1.5 font-bold text-[#3D3830] hover:border-[#B8965A] cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <span>Lineage</span>
                        <ArrowUpRight className="h-3 w-3 text-[#B8965A]" />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="rounded-2xl bg-[#F7F4EE] p-3">
                        <p className="text-[10.5px] text-[#8B8275]">Functional Role</p>
                        <p className="font-medium text-[#3D3830] capitalize mt-0.5">
                          {ori.role ? humanize(ori.role) : pl?.kind === 'lunar_node' ? 'Nodal Axis' : 'Evaluated'}
                        </p>
                      </div>
                      <div className="rounded-2xl bg-[#F7F4EE] p-3">
                        <p className="text-[10.5px] text-[#8B8275]">D1 Dignity / D9</p>
                        <p className="font-medium text-[#3D3830] capitalize mt-0.5">
                          {pos.d1Dignity ? humanize(pos.d1Dignity) : '—'}
                          {pos.d9Sign ? ` / ${formatShortSign(pos.d9Sign)}` : ''}
                        </p>
                      </div>
                      <div className="rounded-2xl bg-[#F7F4EE] p-3">
                        <p className="text-[10.5px] text-[#8B8275]">Shadbala (BPHS Ratio)</p>
                        <p className="ci-num tabular-nums font-semibold text-[#3D3830] mt-0.5">
                          {(shad.bphsUncappedRatio ?? shad.bphsRatio) != null
                            ? `${Number(shad.bphsUncappedRatio ?? shad.bphsRatio).toFixed(2)}×`
                            : pl?.kind === 'lunar_node'
                            ? isLabMode
                              ? 'N/A (Node)'
                              : 'Not Measured'
                            : '—'}
                        </p>
                      </div>
                      <div className="rounded-2xl bg-[#F7F4EE] p-3">
                        <p className="text-[10.5px] text-[#8B8275]">Trust / Links</p>
                        <p className="ci-num tabular-nums font-medium text-[#3D3830] mt-0.5">
                          {formatTrustCeiling(pl?.trustCeiling || pl?.reliabilityCeiling || 'usable', isLabMode)} ·{' '}
                          {String(pl?.k07LinkedCirsCount ?? 0)} {isLabMode ? 'CIRs' : 'contrasts'}
                        </p>
                      </div>
                    </div>

                    {phi.length > 0 && (
                      <div className="space-y-1.5">
                        <p className="font-semibold text-[#3D3830]">
                          {isNodeCard
                            ? isLabMode
                              ? 'NCI Vector Dimensions'
                              : 'Nodal Condition Dimensions'
                            : isLabMode
                            ? 'PHI Vector Dimensions'
                            : 'Planetary Health Dimensions'}
                        </p>
                        <div className="flex flex-wrap gap-1.5 ci-num tabular-nums text-[10.5px]">
                          {phi.map((d) => {
                            const dimId = normalizeCanonicalAxisId(String(d.dimensionId));
                            const dimLabel = isLabMode
                              ? dimId
                              : (isNodeCard ? NCI_DIMENSION_LABELS[dimId] : PHI_DIMENSION_LABELS[dimId]) ||
                                resolveCanonicalAxisLabel(dimId, String(d.dimensionKey || dimId));
                            return (
                              <span
                                key={dimId}
                                className="rounded-lg border border-[#DED6C8] bg-[#FAF7F2] px-2 py-1 text-[#3D3830]"
                              >
                                {dimLabel}: {d.scalarValue != null ? Number(d.scalarValue).toFixed(2) : '∅'}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {pai.length > 0 && (
                      <div className="space-y-1.5">
                        <p className="font-semibold text-[#3D3830]">
                          {isLabMode ? 'Authority (PAI) Snapshot' : 'Functional Authority Snapshot'}
                        </p>
                        <div className="flex flex-wrap gap-1.5 ci-num tabular-nums text-[10.5px]">
                          {pai.slice(0, 5).map((d) => {
                            const dimId = String(d.dimensionId);
                            const dimLabel = isLabMode
                              ? dimId
                              : PAI_DIMENSION_LABELS[dimId] || resolveCanonicalAxisLabel(dimId, String(d.dimensionKey || dimId));
                            return (
                              <span
                                key={dimId}
                                className="rounded-lg border border-[#DED6C8] bg-[#FAF7F2] px-2 py-1 text-[#3D3830]"
                              >
                                {dimLabel}: {d.scalarValue != null ? Number(d.scalarValue).toFixed(2) : '∅'}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {resps.length > 0 && (
                      <div className="border-t border-[#DED6C8] pt-2.5 space-y-1">
                        <p className="font-semibold text-[#3D3830]">
                          {isLabMode
                            ? `K08 Responsibilities (${resps.length})`
                            : `Functional Responsibilities (${resps.length})`}
                        </p>
                        {resps.slice(0, 3).map((r) => (
                          <p key={String(r.responsibilityId)} className="text-[11px] text-[#5C5449] capitalize">
                            • {humanize(r.responsibilityKind)} → {cleanRef(r.targetFunctionRef)} ({humanize(r.deliverabilityStatus)})
                          </p>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className={`${showThirdSlot ? 'ci-cq-grid-3' : 'ci-cq-grid-2'} gap-4 text-xs`}>
            {(showThirdSlot ? [hLeft, hRight, hThird] : [hLeft, hRight]).map((hs, slotIdx) => {
              const num = hs
                ? String(hs.houseNumber)
                : slotIdx === 0
                ? leftHouse
                : slotIdx === 1
                ? rightHouse
                : thirdHouse;
              const sup = asArr<string>(hs?.supportingChannels);
              const con = asArr<string>(hs?.constrainingChannels);
              const occs = asArr<string>(hs?.activeOccupants ?? hs?.wholeSignOccupants);

              return (
                <div
                  key={`${slotIdx}-${num}`}
                  className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3.5"
                >
                  <div className="flex items-start justify-between gap-2 border-b border-[#DED6C8] pb-3">
                    <div className="min-w-0 flex-1">
                      <h3 className="ci-display text-[20px] font-semibold text-[#3D3830]">
                        House H{num} ({formatShortSign(hs?.wholeSignName)})
                      </h3>
                      <p className="text-[#8B8275] capitalize">
                        Bhavesha: {String(hs?.bhaveshaSubject || '—')} (in H
                        {String(hs?.bhaveshaPlacedInHouse ?? '—')}) · {humanize(hs?.deliverabilityStatus)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onInspectEntity(`house:${num}`)}
                      className="inline-flex items-center gap-1 rounded-xl border border-[#DED6C8] bg-[#F7F4EE] px-2.5 py-1.5 font-bold text-[#3D3830] hover:border-[#B8965A] cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <span>Lineage</span>
                      <ArrowUpRight className="h-3 w-3 text-[#B8965A]" />
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div className="rounded-2xl bg-[#F7F4EE] p-3">
                      <p className="text-[10.5px] text-[#8B8275]">SAV Bindus</p>
                      <p className="ci-num tabular-nums font-semibold text-[#3D3830] mt-0.5">
                        {hs?.savBindus != null ? `${String(hs.savBindus)} pt` : '—'}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-[#F7F4EE] p-3">
                      <p className="text-[10.5px] text-[#8B8275]">Bhavabala</p>
                      <p className="ci-num tabular-nums font-semibold text-[#3D3830] mt-0.5">
                        {hs?.bhavabalaRupas != null ? `${Number(hs.bhavabalaRupas).toFixed(2)} R` : '—'}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-[#F7F4EE] p-3">
                      <p className="text-[10.5px] text-[#8B8275]">Occupants</p>
                      <p className="font-medium text-[#3D3830] mt-0.5 truncate">
                        {occs.length > 0 ? occs.join(', ') : 'Empty'}
                      </p>
                    </div>
                  </div>

                  <DualChannelComparator
                    mode="support_constraint"
                    isLabMode={isLabMode}
                    supportValue={sup.length}
                    constraintValue={con.length}
                    supportSummary={humanizeCopyText(
                      sup.slice(0, 3).join(' · ') || 'No amplified support channels',
                      isLabMode
                    )}
                    constraintSummary={humanizeCopyText(
                      con.slice(0, 3).join(' · ') || 'No active friction logged',
                      isLabMode
                    )}
                    maxValue={Math.max(3, sup.length, con.length)}
                  />
                </div>
              );
            })}
          </div>
        )}

        {overlaySection}
      </div>
    );
  }

  // ── 3. TRACE ANALYTICAL FINDINGS ─────────────────────────────────────────────
  if (activeDestId === 'trace-analytical-findings') {
    const query = traceSearch.trim().toLowerCase();
    const yogas = asArr(ydData.yogas);
    const doshas = asArr(ydData.doshas);
    const cirs = asArr(conflictData.cirRecords);

    const traceItems = [
      ...allPlanets.map((p) => ({
        id: `p-${String(p.planet)}`,
        kind: 'planets' as const,
        title: `${String(p.planet)}`,
        ref: `planet:${String(p.planet)}`,
        summary: `${formatShortSign(asRec(p.positions).sign)} · ${humanize(asRec(p.functionalOrientation).role || p.kind)} · ${String(p.k07LinkedCirsCount ?? 0)} linked contrasts`,
        stage: isLabMode ? 'Q02 / Q04 / P08' : 'Planetary Profile',
      })),
      ...allHouses.map((h) => ({
        id: `h-${String(h.houseNumber)}`,
        kind: 'houses' as const,
        title: `House H${String(h.houseNumber)} (${formatShortSign(h.wholeSignName)})`,
        ref: `house:${String(h.houseNumber)}`,
        summary: `Lord ${String(h.bhaveshaSubject || '—')} · ${humanize(h.deliverabilityStatus)}`,
        stage: isLabMode ? 'Q07 / K08 House Profile' : 'House Profile',
      })),
      ...yogas.map((y) => ({
        id: `y-${String(y.configurationId)}`,
        kind: 'configs' as const,
        title: String(y.name),
        ref: String(y.entityRef || `config:${String(y.configurationId)}`),
        summary: `Yoga · ${humanize(y.qualificationState)} · ${isLabMode ? 'Strict' : 'Standing'}: ${humanize(y.strictViewQualificationState)}`,
        stage: isLabMode ? 'Q05 Yoga Ledger' : 'Yoga Assessment',
      })),
      ...doshas.map((d) => ({
        id: `d-${String(d.configurationId)}`,
        kind: 'configs' as const,
        title: String(d.name),
        ref: String(d.entityRef || `config:${String(d.configurationId)}`),
        summary: `Dosha · ${humanize(d.qualificationState)} · Residual: ${humanize(d.residualStatus)}`,
        stage: isLabMode ? 'Q06 Dosha Ledger' : 'Dosha Assessment',
      })),
      ...cirs.slice(0, 24).map((c) => {
        const inv = asArr<string>(c.entitiesInvolved);
        return {
          id: `c-${String(c.cirId)}`,
          kind: 'conflicts' as const,
          title: isLabMode
            ? `${String(c.cirId)} (${String(c.familyId)})`
            : formatConflictFamilyLabel(c.familyId, false),
          ref: inv[0] ? normalizeEntityRef(inv[0]) : 'ascendant:Ascendant',
          summary: humanizeCopyText(c.proposition || '', isLabMode),
          stage: isLabMode ? 'K07 CIR Registry' : 'Chart Contrast',
        };
      }),
    ].filter((item) => {
      if (traceFilterKind !== 'all' && item.kind !== traceFilterKind) return false;
      if (query && !item.title.toLowerCase().includes(query) && !item.summary.toLowerCase().includes(query)) {
        return false;
      }
      return true;
    });

    return (
      <div className="ci-cq min-w-0 space-y-5">
        {quickNav}

        <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] ci-cq-card-pad space-y-4 text-xs">
          <div className="ci-cq-split-header">
            <div className="ci-cq-split-header-main">
              <h2 className="ci-display text-[18px] font-semibold text-[#3D3830]">
                Provenance &amp; Rule Lineage Explorer ({traceItems.length} Entities)
              </h2>
              <p className="text-[#8B8275] mt-0.5">
                {isLabMode
                  ? 'Trace any planet, house, configuration, or conflict record directly back to its underlying K01–K09 rule lineage.'
                  : 'Trace any planet, house, yoga, dosha, or contrast directly back to its underlying astrological rules.'}
              </p>
            </div>

            <div className="relative ci-cq-split-header-actions ci-cq-search-input">
              <Search className="h-3.5 w-3.5 text-[#8B8275] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={traceSearch}
                onChange={(e) => setTraceSearch(e.target.value)}
                placeholder="Search findings or entities..."
                className="w-full rounded-xl border border-[#DED6C8] bg-[#FAF7F2] pl-8 pr-3 py-2 text-xs text-[#3D3830] placeholder:text-[#8B8275] focus:outline-none focus:border-[#B8965A]"
              />
            </div>
          </div>

          <div className="w-fit max-w-full">
            <SlidingSegmentedControl
              items={[
                { id: 'all', label: 'All' },
                { id: 'planets', label: 'Planets' },
                { id: 'houses', label: 'Houses' },
                { id: 'configs', label: 'Configs' },
                { id: 'conflicts', label: 'Conflicts' },
              ]}
              activeId={traceFilterKind}
              onChange={(id) =>
                setTraceFilterKind(id as 'all' | 'planets' | 'houses' | 'configs' | 'conflicts')
              }
              size="sm"
              variant="oat-bar"
              layout="scroll"
              shape="pill"
              ariaLabel="Filter lineage trace entities by type"
            />
          </div>

          <div className="ci-cq-grid-2 gap-3">
            {traceItems.slice(0, 30).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onInspectEntity(item.ref)}
                className="rounded-2xl border border-[#DED6C8] bg-[#F7F4EE] p-3.5 text-left hover:border-[#B8965A] transition-colors cursor-pointer flex items-start justify-between gap-2"
              >
                <div className="min-w-0 flex-1">
                  <p className="ci-num tabular-nums text-[10.5px] font-bold text-[#8B6D34]">
                    {item.stage}
                  </p>
                  <p className="font-bold text-[#3D3830] truncate">{item.title}</p>
                  <p className="text-[11px] text-[#5C5449] mt-0.5 line-clamp-2">{item.summary}</p>
                </div>
                <ArrowUpRight className="h-3.5 w-3.5 text-[#B8965A] shrink-0 mt-1" />
              </button>
            ))}
          </div>
        </div>

        {/* Embedded Local Session Bookmarks & Deep Link */}
        <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Bookmark className="h-4 w-4 text-[#B8965A] shrink-0" />
              <h3 className="ci-display text-[17px] font-semibold text-[#3D3830]">
                Session Bookmarks &amp; Shareable Analysis Link
              </h3>
            </div>
            <button
              type="button"
              onClick={async () => {
                try {
                  const url = new URL(window.location.href);
                  if (activeProfileId) url.searchParams.set('profile', activeProfileId);
                  url.searchParams.set('frame', houseFrame);
                  url.searchParams.set('date', targetDate);
                  await navigator.clipboard.writeText(url.toString());
                  setCopiedUrl(true);
                  setTimeout(() => setCopiedUrl(false), 2000);
                } catch {
                  // Clipboard unavailable
                }
              }}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#DED6C8] bg-[#F7F4EE] px-3 py-1.5 font-bold text-[#3D3830] hover:border-[#B8965A] cursor-pointer whitespace-nowrap shrink-0"
            >
              {copiedUrl ? <Check className="h-3.5 w-3.5 text-[#2D6A4F]" /> : <Copy className="h-3.5 w-3.5 text-[#B8965A]" />}
              <span>{copiedUrl ? 'Copied Analysis URL' : 'Copy Current View URL'}</span>
            </button>
          </div>

          <div className="ci-cq-row-stack">
            <input
              type="text"
              value={bookmarkTitle}
              onChange={(e) => setBookmarkTitle(e.target.value)}
              placeholder={`Bookmark "${profiles.find((p) => p.id === activeProfileId)?.name || 'Chart'}" (${humanize(houseFrame)} · ${targetDate})`}
              className="flex-1 rounded-xl border border-[#DED6C8] bg-[#FAF7F2] px-3 py-2 text-xs text-[#3D3830] placeholder:text-[#8B8275] focus:outline-none focus:border-[#B8965A]"
            />
            <button
              type="button"
              onClick={() => {
                if (!activeProfileId) return;
                const activeProfile = profiles.find((p) => p.id === activeProfileId);
                const entry: SessionBookmarkItem = {
                  id: `bm-${Date.now()}`,
                  label:
                    bookmarkTitle.trim() ||
                    `${activeProfile?.name || 'Chart'} (${humanize(houseFrame)})`,
                  profileId: activeProfileId,
                  profileName: activeProfile?.name || 'Active Chart',
                  houseFrame,
                  targetDate,
                  createdAtIso: new Date().toISOString().slice(0, 10),
                };
                const next = [entry, ...bookmarks.slice(0, 9)];
                setBookmarks(next);
                try {
                  localStorage.setItem(BOOKMARK_STORAGE_KEY, JSON.stringify(next));
                } catch {
                  // Ignore quota errors
                }
                setBookmarkTitle('');
              }}
              className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl px-4 py-2 font-extrabold cursor-pointer whitespace-nowrap shrink-0 ${CI_OBSIDIAN.pillButtonCls}`}
            >
              <Bookmark className="h-3.5 w-3.5" />
              <span>Save Browser Bookmark</span>
            </button>
          </div>

          {bookmarks.length > 0 && (
            <div className="ci-cq-grid-2 gap-3">
              {bookmarks.map((bm) => (
                <div
                  key={bm.id}
                  className="rounded-2xl border border-[#DED6C8] bg-[#F7F4EE] p-3.5 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-[#3D3830] truncate">{bm.label}</p>
                    <p className="ci-num tabular-nums text-[10.5px] text-[#8B8275]">
                      {humanize(bm.houseFrame)} · {bm.targetDate} · saved {bm.createdAtIso}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setHouseFrame(bm.houseFrame);
                        onNavigateView('overview', 'chart-intelligence-overview');
                      }}
                      className="rounded-lg border border-[#DED6C8] bg-[#FDFBF7] px-2.5 py-1 text-[11px] font-bold text-[#3D3830] hover:border-[#B8965A] cursor-pointer"
                    >
                      Restore Frame
                    </button>
                    <button
                      type="button"
                      aria-label="Delete bookmark"
                      onClick={() => {
                        const next = bookmarks.filter((x) => x.id !== bm.id);
                        setBookmarks(next);
                        try {
                          localStorage.setItem(BOOKMARK_STORAGE_KEY, JSON.stringify(next));
                        } catch {
                          // Ignore quota errors
                        }
                      }}
                      className="rounded-lg p-1.5 font-semibold text-[#8B8275] hover:text-[#9E4438] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // ── 4. STRUCTURAL EXPERIMENTS (GROUNDED SENSITIVITY & WHAT-IF WORKBENCH) ────
  if (activeDestId === 'structural-experiments') {
    const stressScenarios = asArr(delivData.stressTestScenarios);
    const altPathways = asArr(structData.alternativePathways);
    const yogas = asArr(ydData.yogas);
    const strictYogas = yogas.filter((y) => y.strictViewQualificationState === 'qualified');
    const conditionalOnlyYogas = yogas.filter((y) => y.strictViewQualificationState !== 'qualified');
    const displayedYogas = strictFilterPreview === 'strict' ? strictYogas : yogas;

    const stressTestingWrap = asRec(depData.stressTestingResults);
    const stressTesting = asRec(stressTestingWrap.stressTesting ?? stressTestingWrap);
    const q08Scenarios = asArr(stressTesting.scenarioDeltas ?? stressTesting.scenarios);

    const methodWrap = asRec(depData.methodologicalStabilityExplorer);
    const methodExplorer = asRec(methodWrap.methodologicalVsComputational ?? methodWrap);
    const methodRecords = asArr(methodExplorer.records);

    const boundaryWrap = asRec(depData.boundarySensitivityMap);
    const boundaryMap = asRec(boundaryWrap.boundarySensitivityMap ?? boundaryWrap);
    const boundaryEntries = asArr(boundaryMap.entries ?? boundaryMap.scenarios);

    const dualWrap = asRec(depData.robustVsComprehensiveComparison);
    const dualViews = asRec(dualWrap.dualViews ?? dualWrap);

    const sunPlanet = classicalPlanets.find((p) => String(p.planet) === 'Sun');
    const sunShad = asRec(sunPlanet?.shadbala);

    const frameRows = allPlanets.map((pl) => {
      const pos = asRec(pl.positions);
      const d1H = asNum(pos.d1House);
      const srH = asNum(pos.sripatiHouse);
      const kpH = asNum(pos.kpHouse);
      const activeH = asNum(pos.activeFrameHouse) ?? d1H;
      const shifts: string[] = [];
      if (d1H !== null && srH !== null && d1H !== srH) shifts.push(`Sripati H${d1H}→H${srH}`);
      if (d1H !== null && kpH !== null && d1H !== kpH) shifts.push(`KP H${d1H}→H${kpH}`);
      return {
        planet: String(pl.planet),
        sign: formatShortSign(pos.sign),
        dms: String(pos.dms || (pos.degreeInSign != null ? `${Number(pos.degreeInSign).toFixed(1)}°` : '—')),
        d1H,
        srH,
        kpH,
        activeH,
        invariant: shifts.length === 0,
        shiftSummary: shifts.length === 0 ? 'Invariant across all 3 frames' : shifts.join(' · '),
      };
    });
    const shiftedPlanetCount = frameRows.filter((r) => !r.invariant).length;
    const shiftedHouses = allHouses.filter((h) => asArr(h.shiftedFromWholeSign).length > 0);

    const countOrLen = (v: unknown): number => {
      if (Array.isArray(v)) return v.length;
      const n = asNum(v);
      return n !== null ? n : 0;
    };

    const filteredQ08Scenarios = q08Scenarios.filter((sc) => {
      if (scenarioFilter === 'all') return true;
      const kind = String(sc.scenarioKind || '').toLowerCase();
      const id = String(sc.scenarioId || '').toLowerCase();
      if (scenarioFilter === 'birth_time') {
        return kind.includes('birth_time') || id.includes('time_') || id.includes('qs01');
      }
      return !kind.includes('birth_time') && !id.includes('time_') && !id.includes('qs01');
    });

    return (
      <div className="ci-cq min-w-0 space-y-5">
        {quickNav}
        {panelContextBar}

        {/* Top Switchers: House Frame Overlay & Yoga Filter */}
        <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] ci-cq-card-pad space-y-5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <FlaskConical className="h-4 w-4 text-[#B8965A] shrink-0" />
              <div className="min-w-0">
                <h2 className="ci-display text-[19px] font-semibold text-[#3D3830]">
                  Sensitivity Workbench &amp; Structural Experiments
                </h2>
                <p className="text-[11px] text-[#8B8275]">
                  Compare house-frame shifts, strict vs. comprehensive Yoga thresholds, node conventions, and deterministic birth-time stress scenarios without altering your natal chart.
                </p>
              </div>
            </div>
            <AvailabilityStateBadge state="provisional" label="Grounded Telemetry Workbench" compact />
          </div>

          <div className="ci-cq-grid-2 gap-4">
            {/* House Frame Sensitivity Switcher */}
            <div className="rounded-2xl border border-[#DED6C8] bg-[#F7F4EE] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="h-3.5 w-3.5 text-[#B8965A]" />
                  <p className="font-semibold text-[#3D3830]">House Frame Overlay Switcher</p>
                </div>
                <span className="ci-num tabular-nums text-[10.5px] text-[#8B8275]">
                  {shiftedPlanetCount === 0
                    ? 'All 9 invariant'
                    : `${shiftedPlanetCount} shifted · ${9 - shiftedPlanetCount} invariant`}
                </span>
              </div>
              <SlidingSegmentedControl
                items={[
                  { id: 'whole_sign', label: 'Whole-Sign (Rashi)' },
                  { id: 'sripati', label: 'Sripati Bhava' },
                  { id: 'placidus', label: 'KP Placidus' },
                ]}
                activeId={houseFrame}
                onChange={(id) => setHouseFrame(id as ChartIntelligenceHouseFrame)}
                size="sm"
                variant="oat-bar"
                layout="scroll"
                shape="pill"
                ariaLabel="Switch experimental house frame overlay"
              />
              <p className="text-[11px] text-[#5C5449]">
                {houseFrame === 'whole_sign'
                  ? `Baseline Rashi Whole-Sign frame active. ${shiftedPlanetCount} planet(s) shift houses when switching to Sripati or KP Placidus.`
                  : `${shiftedHouses.length} house bucket(s) reflect shifted planetary occupancy under ${humanize(houseFrame)}.`}
              </p>
            </div>

            {/* Strict vs Comprehensive Qualification Toggle + Live Yoga Diff */}
            <div className="rounded-2xl border border-[#DED6C8] bg-[#F7F4EE] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="font-semibold text-[#3D3830]">
                  {isLabMode ? 'Yoga Qualification Policy (QS06)' : 'Strict vs. Comprehensive Yoga Filter'}
                </p>
                <span className="ci-num tabular-nums text-[10.5px] text-[#8B8275]">
                  {strictYogas.length}/{yogas.length} unconditional
                </span>
              </div>
              <SlidingSegmentedControl
                items={[
                  { id: 'comprehensive', label: `Comprehensive (${yogas.length})` },
                  {
                    id: 'strict',
                    label: isLabMode
                      ? `Strict Verified (${strictYogas.length})`
                      : `Unconditional Only (${strictYogas.length})`,
                  },
                ]}
                activeId={strictFilterPreview}
                onChange={(id) => setStrictFilterPreview(id as 'comprehensive' | 'strict')}
                size="sm"
                variant="oat-bar"
                layout="scroll"
                shape="pill"
                ariaLabel="Toggle strict versus comprehensive yoga qualification policy"
              />
              <p className="text-[11px] text-[#5C5449]">
                {strictFilterPreview === 'strict'
                  ? `${strictYogas.length} Yoga(s) hold unconditionally without caveats; ${conditionalOnlyYogas.length} conditional item(s) filtered out.`
                  : `${dualViews.divergenceSummary ? humanizeCopyText(String(dualViews.divergenceSummary), isLabMode) : `All ${yogas.length} qualified & conditional Yogas preserved side by side.`}`}
              </p>
            </div>
          </div>

          {/* 3-Frame Whole Sign vs Sripati vs KP Placidus Diff Matrix */}
          {frameRows.length > 0 && (
            <div className="rounded-2xl border border-[#DED6C8] bg-[#FAF7F2] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="ci-display text-[16px] font-semibold text-[#3D3830]">
                    3-Frame House Comparison: Whole-Sign vs. Sripati vs. KP Placidus
                  </h3>
                  <p className="text-[11px] text-[#8B8275]">
                    Planets highlighted in warm amber shift house cusps between systems; invariant placements remain identical across all three frames.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateView('houses', 'house-overview')}
                  className="text-[11px] font-bold text-[#8B6D34] hover:text-[#3D3830] cursor-pointer whitespace-nowrap shrink-0"
                >
                  Open House Profiles →
                </button>
              </div>
              <div className="ci-cq-table-scroll rounded-xl border border-[#DED6C8]/65">
                <table className="w-full ci-cq-table-wide border-collapse text-left text-[11.5px]">
                  <thead>
                    <tr className="border-b border-[#DED6C8] text-[10.5px] uppercase tracking-wider text-[#8B8275]">
                      <th className="py-2 pl-2.5 pr-3 font-medium ci-cq-sticky-col-head ci-cq-sticky-col-head-oat">Planet</th>
                      <th className="py-2 px-2 font-medium">Rashi &amp; Deg</th>
                      <th className={`py-2 px-2 font-medium ${houseFrame === 'whole_sign' ? 'text-[#3D3830]' : ''}`}>
                        Whole-Sign
                      </th>
                      <th className={`py-2 px-2 font-medium ${houseFrame === 'sripati' ? 'text-[#3D3830]' : ''}`}>
                        Sripati
                      </th>
                      <th className={`py-2 px-2 font-medium ${houseFrame === 'placidus' ? 'text-[#3D3830]' : ''}`}>
                        KP Placidus
                      </th>
                      <th className="py-2 pl-2 pr-2.5 font-medium">Sensitivity Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DED6C8]/60">
                    {frameRows.map((row) => (
                      <tr
                        key={row.planet}
                        onClick={() => onInspectEntity(`planet:${row.planet}`)}
                        className={`cursor-pointer transition-colors hover:bg-[#F1ECE3]/70 ${
                          !row.invariant ? 'bg-[#B8965A]/[0.08]' : ''
                        }`}
                      >
                        <td className="py-2 pl-2.5 pr-3 font-medium text-[#3D3830] whitespace-nowrap ci-cq-sticky-col">
                          {GRAHA_SYMBOLS[row.planet] || ''} {row.planet}
                        </td>
                        <td className="py-2 px-2 ci-num tabular-nums text-[#5C5449] whitespace-nowrap">
                          {row.sign} {row.dms}
                        </td>
                        <td className={`py-2 px-2 ci-num tabular-nums ${houseFrame === 'whole_sign' ? 'font-semibold text-[#3D3830]' : 'text-[#5C5449]'}`}>
                          {row.d1H !== null ? `H${row.d1H}` : '—'}
                        </td>
                        <td className={`py-2 px-2 ci-num tabular-nums ${houseFrame === 'sripati' ? 'font-semibold text-[#3D3830]' : row.srH !== row.d1H ? 'font-semibold text-[#8B6D34]' : 'text-[#5C5449]'}`}>
                          {row.srH !== null ? `H${row.srH}` : '—'}
                        </td>
                        <td className={`py-2 px-2 ci-num tabular-nums ${houseFrame === 'placidus' ? 'font-semibold text-[#3D3830]' : row.kpH !== row.d1H ? 'font-semibold text-[#8B6D34]' : 'text-[#5C5449]'}`}>
                          {row.kpH !== null ? `H${row.kpH}` : '—'}
                        </td>
                        <td className="py-2 pl-2">
                          <span className={row.invariant ? 'text-[#2D6A4F] font-medium' : 'text-[#8B6D34] font-semibold'}>
                            {row.shiftSummary}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Yoga Comprehensive vs Strict Diff Strip */}
          {yogas.length > 0 && (
            <div className="rounded-2xl border border-[#DED6C8] bg-[#FAF7F2] p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold text-[#3D3830]">
                  {strictFilterPreview === 'strict'
                    ? `Unconditional Yogas Active (${displayedYogas.length})`
                    : `All Preserved Yogas & Conditional Formations (${displayedYogas.length})`}
                </p>
                {strictFilterPreview === 'strict' && conditionalOnlyYogas.length > 0 && (
                  <span className="text-[11px] text-[#9E4438]">
                    Excluded when strict: {conditionalOnlyYogas.map((y) => String(y.name)).join(', ')}
                  </span>
                )}
              </div>
              <div className="ci-cq-grid-2 gap-2.5">
                {displayedYogas.map((y, idx) => {
                  const isStrict = y.strictViewQualificationState === 'qualified';
                  return (
                    <button
                      key={String(y.configurationId || idx)}
                      type="button"
                      onClick={() => onInspectEntity(String(y.entityRef || `config:${String(y.configurationId)}`))}
                      className="rounded-xl border border-[#DED6C8] bg-[#FDFBF7] px-3.5 py-2.5 text-left hover:border-[#B8965A] cursor-pointer flex items-start justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-[#3D3830] truncate">{String(y.name)}</p>
                        <p className="text-[11px] text-[#8B8275] capitalize mt-0.5">
                          {humanize(y.qualificationState)} · {isStrict ? 'Passes unconditional check' : 'Conditional caveat retained'}
                        </p>
                      </div>
                      <ArrowUpRight className="h-3.5 w-3.5 text-[#B8965A] shrink-0 mt-0.5" />
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Grounded q08 / QS01–06 Birth-Time & Methodological Sensitivity Scenarios */}
        <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] ci-cq-card-pad space-y-4 text-xs">
          <div className="ci-cq-split-header">
            <div className="ci-cq-split-header-main">
              <h3 className="ci-display text-[18px] font-semibold text-[#3D3830]">
                {isLabMode
                  ? 'Q08 / QS01–QS06 Structural & Birth-Time Sensitivity Scenarios'
                  : 'Birth-Time & Methodological Sensitivity Scenarios'}
              </h3>
              <p className="text-[11px] text-[#8B8275] mt-0.5">
                Deterministic what-if sensitivity scenarios tested against your chart—showing which placements stay invariant vs. shift under ±time offsets, node conventions, and Shadbala thresholds.
              </p>
            </div>
            <div className="ci-cq-split-header-actions shrink-0">
              <SlidingSegmentedControl
                items={[
                  { id: 'all', label: `All (${q08Scenarios.length})` },
                  { id: 'birth_time', label: 'Birth-Time' },
                  { id: 'methodological', label: 'Method & Thresholds' },
                ]}
                activeId={scenarioFilter}
                onChange={(id) =>
                  setScenarioFilter(id as 'all' | 'birth_time' | 'methodological')
                }
                size="sm"
                variant="oat-bar"
                layout="scroll"
                shape="pill"
                ariaLabel="Filter sensitivity scenarios by category"
              />
            </div>
          </div>

          {/* Mean vs True Node & Sun 6.5R vs 5.0R Parity Strip */}
          {(lunarNodes.length > 0 || sunPlanet) && (
            <div className="ci-cq-grid-2 gap-3">
              {lunarNodes.length > 0 && (() => {
                const rahu = lunarNodes.find((n) => String(n.planet) === 'Rahu') || lunarNodes[0];
                const mvt = asRec(rahu?.meanVsTrueSensitivity);
                const sameSign = mvt.sameSignBothConventions !== false;
                const sameNak = mvt.sameNakshatraBothConventions !== false;
                return (
                  <button
                    type="button"
                    onClick={() => onInspectEntity('planet:Rahu')}
                    className="rounded-2xl border border-[#DED6C8] bg-[#F7F4EE] p-4 text-left hover:border-[#B8965A] cursor-pointer space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#3D3830]">
                        {isLabMode ? 'QS02: Mean vs. True Node Convention' : 'Mean vs. True Lunar Node Check'}
                      </span>
                      <span
                        className={`ci-num tabular-nums rounded-md px-2 py-0.5 text-[10.5px] font-semibold ${
                          sameSign && sameNak ? CI_SEMANTIC_PILLS.supportive : CI_SEMANTIC_PILLS.mixed
                        }`}
                      >
                        {mvt.deltaDeg != null ? `Δ ${Number(mvt.deltaDeg).toFixed(2)}°` : 'Checked'}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#5C5449]">
                      Sign invariance: <strong className="text-[#3D3830]">{sameSign ? 'Invariant' : 'Shifts'}</strong> · Nakshatra invariance:{' '}
                      <strong className="text-[#3D3830]">{sameNak ? 'Invariant' : 'Shifts'}</strong>
                    </p>
                  </button>
                );
              })()}

              {sunPlanet && (
                <button
                  type="button"
                  onClick={() => onInspectEntity('planet:Sun')}
                  className="rounded-2xl border border-[#DED6C8] bg-[#F7F4EE] p-4 text-left hover:border-[#B8965A] cursor-pointer space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#3D3830]">
                      {isLabMode ? 'QS03 / Issue #5: Sun Shadbala 6.5R vs. 5.0R' : 'Sun Strength Threshold Parity (6.5R vs. 5.0R)'}
                    </span>
                    <span className="ci-num tabular-nums text-[10.5px] font-semibold text-[#3D3830]">
                      {sunShad.totalRupas != null ? `${Number(sunShad.totalRupas).toFixed(2)} R` : 'Evaluated'}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#5C5449]">
                    {sunShad.issue5FlipsPassFail
                      ? 'Pass/fail threshold shifts between classical BPHS (6.5R) and modern (5.0R) minimums — both ratios preserved.'
                      : 'Both classical BPHS (6.5R) and modern (5.0R) thresholds yield the same pass/fail standing.'}
                  </p>
                </button>
              )}
            </div>
          )}

          {filteredQ08Scenarios.length > 0 ? (
            <div className="ci-cq-grid-2 gap-3">
              {filteredQ08Scenarios.map((sc, idx) => {
                const changes = asRec(sc.analyticalChanges);
                const signCnt = countOrLen(changes.changedSignPlacements);
                const houseCnt = countOrLen(changes.changedHouses);
                const nakCnt = countOrLen(changes.changedNakshatraOrPada);
                const vargaCnt = countOrLen(changes.changedVargas);
                const cfgCnt = countOrLen(changes.changedConfigurations);
                const totalChanges =
                  asNum(changes.totalPropositionChanges) ??
                  signCnt + houseCnt + nakCnt + vargaCnt + cfgCnt;
                const affectedDomains = asArr<string>(sc.affectedDomains);
                const changedHouseItems = Array.isArray(changes.changedHouses) ? changes.changedHouses : [];
                const changedNakItems = Array.isArray(changes.changedNakshatraOrPada) ? changes.changedNakshatraOrPada : [];
                const changedCfgItems = Array.isArray(changes.changedConfigurations) ? changes.changedConfigurations : [];

                return (
                  <div
                    key={String(sc.scenarioId || idx)}
                    className="rounded-2xl border border-[#DED6C8] bg-[#F7F4EE] p-4 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-[#3D3830]">
                          {humanizeCopyText(String(sc.scenarioLabel || humanize(sc.scenarioId)), isLabMode)}
                        </p>
                        <p className="text-[10.5px] text-[#8B8275] capitalize">
                          {humanize(sc.scenarioKind || 'sensitivity_probe')}
                          {sc.exploratoryOnly ? ' · Exploratory Boundary Probe' : ''}
                        </p>
                      </div>
                      <span
                        className={`ci-num tabular-nums rounded-md px-2 py-0.5 text-[10.5px] font-semibold whitespace-nowrap shrink-0 ${
                          totalChanges === 0 ? CI_SEMANTIC_PILLS.supportive : CI_SEMANTIC_PILLS.mixed
                        }`}
                      >
                        {totalChanges === 0 ? 'Invariant (0 shifts)' : `${totalChanges} shift${totalChanges === 1 ? '' : 's'}`}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-x-3 gap-y-1 ci-num tabular-nums text-[10.5px] text-[#5C5449]">
                      <span>Signs: {signCnt}</span>
                      <span>Houses: {houseCnt}</span>
                      <span>Nakshatra/Pada: {nakCnt}</span>
                      <span>Vargas: {vargaCnt}</span>
                      <span>Configs: {cfgCnt}</span>
                    </div>

                    {(changedHouseItems.length > 0 || changedNakItems.length > 0 || changedCfgItems.length > 0) && (
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {changedHouseItems.slice(0, 4).map((ch: AnyRec, cIdx) => (
                          <button
                            key={`ch-${cIdx}`}
                            type="button"
                            onClick={() => ch.subject && onInspectEntity(`planet:${String(ch.subject)}`)}
                            className="rounded-md border border-[#DED6C8] bg-[#FDFBF7] px-2 py-0.5 text-[10.5px] font-bold text-[#3D3830] hover:border-[#B8965A] cursor-pointer"
                          >
                            {String(ch.subject)}: H{String(ch.baselineHouse)}→H{String(ch.scenarioHouse)}
                          </button>
                        ))}
                        {changedNakItems.slice(0, 3).map((nk: AnyRec, nIdx) => (
                          <button
                            key={`nk-${nIdx}`}
                            type="button"
                            onClick={() => nk.subject && onInspectEntity(`planet:${String(nk.subject)}`)}
                            className="rounded-md border border-[#DED6C8] bg-[#FDFBF7] px-2 py-0.5 text-[10.5px] font-bold text-[#3D3830] hover:border-[#B8965A] cursor-pointer"
                          >
                            {String(nk.subject)}: {String(nk.baseline)} → {String(nk.scenario)}
                          </button>
                        ))}
                        {changedCfgItems.slice(0, 2).map((cf: AnyRec, cfIdx) => (
                          <span
                            key={`cf-${cfIdx}`}
                            className="rounded-md border border-[#DED6C8] bg-[#FDFBF7] px-2 py-0.5 text-[10.5px] text-[#5C5449]"
                          >
                            {String(cf.name || cf.configId)}: {String(cf.scenarioImpact || '')}
                          </span>
                        ))}
                      </div>
                    )}

                    {affectedDomains.length > 0 && (
                      <p className="text-[11px] text-[#8B8275] capitalize">
                        Sensitive Domains: <strong className="text-[#3D3830]">{affectedDomains.map(humanize).join(', ')}</strong>
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-[#8B8275]">
              All evaluated birth-time and convention sensitivity checks are loaded in the Dependability &amp; Sensitivity audit.
            </p>
          )}

          {/* Methodological Isolation & Boundary Margins */}
          {(methodRecords.length > 0 || boundaryEntries.length > 0) && (
            <BentoAccordion
              title="Methodological Isolation & Cusp Margins"
              subtitle="Cross-system variance and boundary proximity entries"
              icon={SlidersHorizontal}
              defaultOpen
            >
              <div className="ci-cq-grid-2 gap-3">
                {methodRecords.map((rec, idx) => (
                  <div key={`mr-${idx}`} className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-3.5 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#3D3830]">
                        {humanizeCopyText(String(rec.topic || 'Methodological Isolation'), isLabMode)}
                      </span>
                      <span
                        className={`rounded-md px-2 py-0.5 text-[10.5px] font-medium ${
                          rec.flipsClassificationOrThreshold ? CI_SEMANTIC_PILLS.mixed : CI_SEMANTIC_PILLS.supportive
                        }`}
                      >
                        {rec.flipsClassificationOrThreshold ? 'Shifts Lens' : 'Invariant'}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#5C5449]">
                      {humanizeCopyText(String(rec.observedVariants || rec.caveatPreserved || ''), isLabMode)}
                    </p>
                  </div>
                ))}
                {boundaryEntries.slice(0, 4).map((be, idx) => (
                  <button
                    key={`be-${idx}`}
                    type="button"
                    onClick={() => be.subject && onInspectEntity(normalizeEntityRef(be.subject))}
                    className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-3.5 text-left hover:border-[#B8965A] cursor-pointer space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#3D3830]">
                        Cusp Margin: {cleanRef(be.subject || be.label || `Anchor ${idx + 1}`)}
                      </span>
                      <span className="ci-num tabular-nums text-[10.5px] font-semibold text-[#8B6D34]">
                        {be.marginToSignBoundaryDeg != null
                          ? `${Number(be.marginToSignBoundaryDeg).toFixed(2)}° sign`
                          : be.marginDeg != null
                          ? `${Number(be.marginDeg).toFixed(2)}°`
                          : 'Checked'}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#5C5449]">
                      {humanizeCopyText(String(be.riskSummary || be.summary || be.sensitivityClass || ''), isLabMode)}
                    </p>
                  </button>
                ))}
              </div>
            </BentoAccordion>
          )}

          {/* K08 Stress Tests & K06 Alternative Pathways */}
          {(stressScenarios.length > 0 || altPathways.length > 0) && (
            <div className="ci-cq-grid-2 gap-3 pt-1">
              {stressScenarios.map((sc, idx) => (
                <div key={`st-${idx}`} className="rounded-2xl bg-[#F7F4EE] p-3.5 space-y-1">
                  <p className="font-semibold text-[#3D3830]">
                    Stress Test: {String(sc.scenarioName || sc.label || humanize(sc.scenarioId))}
                  </p>
                  <p className="text-[11px] text-[#5C5449]">
                    {humanizeCopyText(sc.impactSummary || sc.summary || sc.note || humanize(sc.outcomeStatus), isLabMode)}
                  </p>
                </div>
              ))}
              {altPathways.slice(0, 4).map((ap, idx) => (
                <button
                  key={`ap-${idx}`}
                  type="button"
                  onClick={() => ap.targetEntityId && onInspectEntity(normalizeEntityRef(ap.targetEntityId))}
                  className="rounded-2xl bg-[#2D6A4F]/[0.06] p-3.5 text-left hover:bg-[#2D6A4F]/[0.1] cursor-pointer space-y-1"
                >
                  <p className="font-bold text-[#2D6A4F]">
                    Alternative Disjoint Pathway: {cleanRef(ap.targetEntityId || ap.pathwayId)}
                  </p>
                  <p className="text-[11px] text-[#5C5449]">
                    {humanizeCopyText(
                      ap.summary ||
                        ap.rationale ||
                        `${String(ap.vertexDisjointPathCount ?? 1)} independent route(s) verified via ${cleanRef(ap.sourceEntityId || 'chart')}.`,
                      isLabMode
                    )}
                  </p>
                </button>
              ))}
            </div>
          )}

          <div className="rounded-2xl border border-dashed border-[#B8965A]/45 bg-[#FAF7F2] px-4 py-3 flex flex-wrap items-center justify-between gap-2">
            <span className="text-[#5C5449]">
              Arbitrary live birth-time rectification editing is intentionally deferred to protect immutable natal chart truth; use the verified sensitivity scenarios above to inspect ±time stability.
            </span>
            <AvailabilityStateBadge state="deferred" label="Live Birth-Time Edit Deferred" compact />
          </div>
        </div>
      </div>
    );
  }

  // ── 5. SESSION BOOKMARKS (DEFERRED CLOUD COLLECTIONS) ────────────────────────
  const activeProfile = profiles.find((p) => p.id === activeProfileId);

  const persistBookmarks = (next: SessionBookmarkItem[]) => {
    setBookmarks(next);
    try {
      localStorage.setItem(BOOKMARK_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  };

  const handleSaveBookmark = () => {
    if (!activeProfileId) return;
    const entry: SessionBookmarkItem = {
      id: `bm-${Date.now()}`,
      label:
        bookmarkTitle.trim() ||
        `${activeProfile?.name || 'Chart'} (${humanize(houseFrame)})`,
      profileId: activeProfileId,
      profileName: activeProfile?.name || 'Active Chart',
      houseFrame,
      targetDate,
      createdAtIso: new Date().toISOString().slice(0, 10),
    };
    persistBookmarks([entry, ...bookmarks.slice(0, 9)]);
    setBookmarkTitle('');
  };

  const handleCopyShareUrl = async () => {
    try {
      const url = new URL(window.location.href);
      if (activeProfileId) url.searchParams.set('profile', activeProfileId);
      url.searchParams.set('frame', houseFrame);
      url.searchParams.set('date', targetDate);
      await navigator.clipboard.writeText(url.toString());
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div className="ci-cq min-w-0 space-y-5">
      {quickNav}
      {panelContextBar}

      <AvailabilityStateBanner
        state="deferred"
        title="Cross-Chart Cloud Collections Are Deferred"
        message="Multi-chart cloud collections and shared synastry archives are scheduled for a future milestone. You can save quick browser bookmarks and copy deep-linked analysis URLs below for this session."
        items={[
          'Browser-local snapshot bookmarks persist on this device',
          'Deep links preserve active profile, house frame, and target timing date',
        ]}
      />

      <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] ci-cq-card-pad space-y-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Bookmark className="h-4 w-4 text-[#B8965A] shrink-0" />
            <h3 className="ci-display text-[17px] font-semibold text-[#3D3830]">
              Local Session Bookmarks &amp; Deep Link
            </h3>
          </div>
          <button
            type="button"
            onClick={handleCopyShareUrl}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#DED6C8] bg-[#F7F4EE] px-3 py-1.5 font-bold text-[#3D3830] hover:border-[#B8965A] cursor-pointer whitespace-nowrap shrink-0"
          >
            {copiedUrl ? <Check className="h-3.5 w-3.5 text-[#2D6A4F]" /> : <Copy className="h-3.5 w-3.5 text-[#B8965A]" />}
            <span>{copiedUrl ? 'Copied Analysis URL' : 'Copy Current View URL'}</span>
          </button>
        </div>

        <div className="ci-cq-row-stack">
          <input
            type="text"
            value={bookmarkTitle}
            onChange={(e) => setBookmarkTitle(e.target.value)}
            placeholder={`Bookmark "${activeProfile?.name || 'Chart'}" (${humanize(houseFrame)} · ${targetDate})`}
            className="flex-1 rounded-xl border border-[#DED6C8] bg-[#FAF7F2] px-3 py-2 text-xs text-[#3D3830] placeholder:text-[#8B8275] focus:outline-none focus:border-[#B8965A]"
          />
          <button
            type="button"
            onClick={handleSaveBookmark}
            className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl px-4 py-2 font-extrabold cursor-pointer whitespace-nowrap shrink-0 ${CI_OBSIDIAN.pillButtonCls}`}
          >
            <Bookmark className="h-3.5 w-3.5" />
            <span>Save Browser Bookmark</span>
          </button>
        </div>

        {bookmarks.length === 0 ? (
          <p className="text-[#8B8275]">No browser bookmarks saved yet on this device.</p>
        ) : (
          <div className="ci-cq-grid-2 gap-3">
            {bookmarks.map((bm) => (
              <div
                key={bm.id}
                className="rounded-2xl border border-[#DED6C8] bg-[#F7F4EE] p-3.5 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-[#3D3830] truncate">{bm.label}</p>
                  <p className="ci-num tabular-nums text-[10.5px] text-[#8B8275]">
                    {humanize(bm.houseFrame)} · {bm.targetDate} · saved {bm.createdAtIso}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setHouseFrame(bm.houseFrame);
                      onNavigateView('overview', 'chart-intelligence-overview');
                    }}
                    className="rounded-lg border border-[#DED6C8] bg-[#FDFBF7] px-2.5 py-1 text-[11px] font-bold text-[#3D3830] hover:border-[#B8965A] cursor-pointer"
                  >
                    Restore Frame
                  </button>
                  <button
                    type="button"
                    aria-label="Delete bookmark"
                    onClick={() => persistBookmarks(bookmarks.filter((x) => x.id !== bm.id))}
                    className="rounded-lg p-1.5 font-semibold text-[#8B8275] hover:text-[#9E4438] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default AnalyticalWorkbenchWorkspace;
