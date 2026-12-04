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
  formatConflictFamilyLabel,
  formatTrustCeiling,
  humanizeCopyText,
} from '../humanizeIntelligence';
import {
  formatShortSign,
  type ChartIntelligenceHouseFrame,
  type ChartIntelligencePillarId,
  type ChartIntelligenceViewId,
  type IntelligenceViewDef,
} from '../intelligenceTypes';
import {
  asArr,
  asNum,
  asRec,
  CategoryQuickTabs,
  cleanRef,
  GRAHA_SYMBOLS,
  humanize,
  normalizeEntityRef,
  type AnyRec,
} from './sharedHelpers';

export interface AnalyticalWorkbenchWorkspaceProps {
  destination?: IntelligenceViewDef;
  viewId: string;
  data: AnyRec;
  houseFrame: ChartIntelligenceHouseFrame;
  onInspectEntity: (ref: string) => void;
  onNavigateView: (pillar: ChartIntelligencePillarId, view: ChartIntelligenceViewId) => void;
}

const WORKSPACE_TABS: Array<{
  pillar: ChartIntelligencePillarId;
  view: ChartIntelligenceViewId;
  label: string;
}> = [
  { pillar: 'workspace', view: 'compare-entities', label: 'Compare & Overlays' },
  { pillar: 'workspace', view: 'trace-analytical-findings', label: 'Trace & Bookmarks' },
  { pillar: 'workspace', view: 'structural-experiments', label: 'Structural Experiments' },
];

interface LocalWorkspaceBookmark {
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

const PHI_DIM_LABELS: Record<string, string> = {
  'PH-D01': 'Dignity',
  'PH-D02': 'Shadbala',
  'PH-D03': 'Combustion / War',
  'PH-D04': 'D9 Alignment',
  'PH-D05': 'Structural Balance',
};

const PAI_DIM_LABELS: Record<string, string> = {
  'PA-D01': 'Lagna Role',
  'PA-D02': 'Kendra / Trikona',
  'PA-D03': 'House Rulership',
  'PA-D04': 'Karaka Authority',
  'PA-D05': 'Yogakaraka',
  'PA-D06': 'Dispositor Weight',
  'PA-D07': 'Aspects Cast',
  'PA-D08': 'Nodal Link',
  'PA-D09': 'Dasha Potential',
  'PA-D10': 'Domain Reach',
};

export const AnalyticalWorkbenchWorkspace: React.FC<AnalyticalWorkbenchWorkspaceProps> = ({
  destination,
  houseFrame,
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

  // Compare Entities state (hydrates from shared comparedEntities if pinned)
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
    pinnedHouses.length >= 2 && pinnedPlanets.length === 0 ? 'houses' : 'planets'
  );
  const [leftPlanet, setLeftPlanet] = useState<string>(() => pinnedPlanets[0] || 'Sun');
  const [rightPlanet, setRightPlanet] = useState<string>(() => pinnedPlanets[1] || 'Saturn');
  const [leftHouse, setLeftHouse] = useState<string>(() => pinnedHouses[0] || '1');
  const [rightHouse, setRightHouse] = useState<string>(() => pinnedHouses[1] || '10');

  // Trace Findings state
  const [traceFilterKind, setTraceFilterKind] = useState<'all' | 'planets' | 'houses' | 'configs' | 'conflicts'>('all');
  const [traceSearch, setTraceSearch] = useState<string>('');

  // Structural Experiments state
  const [strictFilterPreview, setStrictFilterPreview] = useState<'comprehensive' | 'strict'>('comprehensive');

  // Saved Workspaces state
  const [bookmarkTitle, setBookmarkTitle] = useState<string>('');
  const [copiedUrl, setCopiedUrl] = useState<boolean>(false);
  const [bookmarks, setBookmarks] = useState<LocalWorkspaceBookmark[]>(() => {
    try {
      const raw = localStorage.getItem(BOOKMARK_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as LocalWorkspaceBookmark[]) : [];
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
    }
  }, [activeDestId, activeProfileId, getCachedSlice, loadSlice]);

  const planetsData = asRec(getCachedSlice('planets')?.data);
  const housesData = asRec(getCachedSlice('houses')?.data);
  const delivData = asRec(getCachedSlice('deliverability')?.data);
  const structData = asRec(getCachedSlice('structural')?.data);
  const ydData = asRec(getCachedSlice('yogas_doshas')?.data);
  const conflictData = asRec(getCachedSlice('conflicts')?.data);

  const classicalPlanets = useMemo(() => asArr(planetsData.classicalPlanets), [planetsData.classicalPlanets]);
  const lunarNodes = useMemo(() => asArr(planetsData.lunarNodes), [planetsData.lunarNodes]);
  const allPlanets = useMemo(() => [...classicalPlanets, ...lunarNodes], [classicalPlanets, lunarNodes]);
  const allHouses = useMemo(() => asArr(housesData.houses), [housesData.houses]);
  const planetaryResps = useMemo(
    () => asArr(delivData.planetaryResponsibilities),
    [delivData.planetaryResponsibilities]
  );

  const quickNav = (
    <CategoryQuickTabs
      items={WORKSPACE_TABS}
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
            <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[11px] text-[#302E29]">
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
            <span className="capitalize text-[#302E29]">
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
            <span className="capitalize text-[#477D64]">
              {statuses.slice(0, 2).join(', ')} ({resps.length})
            </span>
          );
        },
      },
    ];

    return (
      <div className="space-y-3">
        <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] px-4 py-3 text-xs text-[#716B60] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-[#A68B5E]" />
            <span>
              {isLabMode ? (
                <>
                  Simultaneous multi-lens overlay uniting <strong className="text-[#302E29]">House Frames</strong>, <strong className="text-[#302E29]">Condition (PHI/NCI)</strong>, <strong className="text-[#302E29]">Functional Authority (PAI)</strong>, and <strong className="text-[#302E29]">Deliverability (K08)</strong> without collapsing metrics.
                </>
              ) : (
                <>
                  Simultaneous multi-lens overlay uniting <strong className="text-[#302E29]">House Frames</strong>, <strong className="text-[#302E29]">Planetary Condition</strong>, <strong className="text-[#302E29]">Functional Authority</strong>, and <strong className="text-[#302E29]">Fulfillment Readiness</strong> without collapsing metrics.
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
    const hLeft = findHouse(leftHouse);
    const hRight = findHouse(rightHouse);

    return (
      <div className="space-y-5">
        {quickNav}

        <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <GitCompareArrows className="h-4 w-4 text-[#A68B5E] shrink-0" />
              <h2 className="ci-display text-[18px] font-semibold text-[#302E29]">
                Side-by-Side Entity Comparison &amp; Frame Overlay
              </h2>
            </div>
            <div className="flex items-center gap-1 rounded-xl bg-[#EBE5DA] p-1">
              {(['planets', 'houses'] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setCompareKind(k)}
                  className={`rounded-lg px-3 py-1 font-medium capitalize cursor-pointer ${
                    compareKind === k ? 'bg-[#FDFBF7] text-[#302E29] shadow-xs' : 'text-[#716B60]'
                  }`}
                >
                  {k === 'planets' ? 'Compare Planets' : 'Compare Houses'}
                </button>
              ))}
            </div>
          </div>

          {comparedEntities.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#F7F4EE] px-3.5 py-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-medium text-[#716B60]">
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
                    className="inline-flex items-center gap-1 rounded-lg border border-[#DED6C8] bg-[#FDFBF7] px-2 py-0.5 text-[11px] font-medium text-[#302E29] hover:border-[#A68B5E] cursor-pointer"
                  >
                    <span>{cleanRef(ref)}</span>
                    <span
                      role="button"
                      tabIndex={0}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleComparedEntity(ref);
                      }}
                      className="text-[#8B8275] hover:text-[#A65349] ml-0.5"
                    >
                      ×
                    </span>
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={clearComparedEntities}
                className="text-[11px] font-medium text-[#A68B5E] hover:text-[#302E29] cursor-pointer"
              >
                Clear Pins
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <CustomSelect
              value={compareKind === 'planets' ? leftPlanet : leftHouse}
              onChange={(val) =>
                compareKind === 'planets' ? setLeftPlanet(val) : setLeftHouse(val)
              }
              options={compareKind === 'planets' ? planetOptions : houseOptions}
              ariaLabel="Select first entity to compare"
              size="sm"
            />
            <CustomSelect
              value={compareKind === 'planets' ? rightPlanet : rightHouse}
              onChange={(val) =>
                compareKind === 'planets' ? setRightPlanet(val) : setRightHouse(val)
              }
              options={compareKind === 'planets' ? planetOptions : houseOptions}
              ariaLabel="Select second entity to compare"
              size="sm"
            />
          </div>
        </div>

        {compareKind === 'planets' ? (
          <div className="space-y-4">
            {pLeft && pRight && (() => {
              const bothNodes = pLeft.kind === 'lunar_node' && pRight.kind === 'lunar_node';
              const bothClassical = pLeft.kind !== 'lunar_node' && pRight.kind !== 'lunar_node';
              if (!bothNodes && !bothClassical) return null;

              const rawAxes = bothNodes
                ? asArr(pLeft.dimensions)
                : asArr(pLeft.phiDimensions);
              if (rawAxes.length < 3) return null;

              const axes: RadarAxisDef[] = rawAxes.map((d) => {
                const id = String(d.dimensionId);
                return {
                  id,
                  label: isLabMode
                    ? `${id} · ${String(d.dimensionKey || PHI_DIM_LABELS[id] || id)}`
                    : PHI_DIM_LABELS[id] || String(d.dimensionKey || id),
                  shortLabel: (PHI_DIM_LABELS[id] || String(d.dimensionKey || id)).split(' ')[0],
                };
              });

              const toSeries = (
                pl: AnyRec,
                tone: 'charcoal' | 'bronze'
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

              return (
                <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-4 sm:p-5">
                  <MultiaxisRadarChart
                    dimensionTag={bothNodes ? '7D NCI Overlay' : '5D PHI Overlay'}
                    title={`${String(pLeft.planet)} vs. ${String(pRight.planet)} — Overlaid Axis Comparison`}
                    subtitle="Direct geometric contrast across independent dimensions (no composite averages)"
                    axes={axes}
                    series={[toSeries(pLeft, 'charcoal'), toSeries(pRight, 'bronze')]}
                    onInspectEntity={onInspectEntity}
                  />
                </div>
              );
            })()}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
            {[pLeft, pRight].map((pl, slotIdx) => {
              const name = pl ? String(pl.planet) : slotIdx === 0 ? leftPlanet : rightPlanet;
              const pos = asRec(pl?.positions);
              const ori = asRec(pl?.functionalOrientation);
              const shad = asRec(pl?.shadbala);
              const phi = asArr(pl?.phiDimensions);
              const pai = asArr(pl?.paiVector);
              const resps = findResps(name);

              return (
                <div
                  key={`${slotIdx}-${name}`}
                  className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3.5"
                >
                  <div className="flex items-start justify-between gap-2 border-b border-[#DED6C8] pb-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[10.5px] font-semibold uppercase tracking-wide text-[#A68B5E]">
                        {pl?.kind === 'lunar_node'
                          ? isLabMode
                            ? 'Lunar Node (7D NCI)'
                            : 'Lunar Node'
                          : isLabMode
                          ? 'Classical Planet (5D PHI)'
                          : 'Classical Planet'}
                      </p>
                      <h3 className="ci-display text-[20px] font-semibold text-[#302E29]">
                        {GRAHA_SYMBOLS[name] || ''} {name}
                      </h3>
                      <p className="text-[#716B60]">
                        {formatShortSign(pos.sign)} {String(pos.dms || '')} · H
                        {String(pos.activeFrameHouse ?? pos.d1House ?? '—')} ·{' '}
                        {String(pos.nakshatra || '—')}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onInspectEntity(`planet:${name}`)}
                      className="inline-flex items-center gap-1 rounded-xl border border-[#DED6C8] bg-[#F7F4EE] px-2.5 py-1.5 font-medium text-[#302E29] hover:border-[#A68B5E] cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <span>Lineage</span>
                      <ArrowUpRight className="h-3 w-3 text-[#A68B5E]" />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="rounded-2xl bg-[#F7F4EE] p-3">
                      <p className="text-[10.5px] text-[#716B60]">Functional Role</p>
                      <p className="font-medium text-[#302E29] capitalize mt-0.5">
                        {ori.role ? humanize(ori.role) : pl?.kind === 'lunar_node' ? 'Nodal Axis' : 'Evaluated'}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-[#F7F4EE] p-3">
                      <p className="text-[10.5px] text-[#716B60]">D1 Dignity / D9</p>
                      <p className="font-medium text-[#302E29] capitalize mt-0.5">
                        {pos.d1Dignity ? humanize(pos.d1Dignity) : '—'}
                        {pos.d9Sign ? ` / ${formatShortSign(pos.d9Sign)}` : ''}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-[#F7F4EE] p-3">
                      <p className="text-[10.5px] text-[#716B60]">Shadbala (BPHS Ratio)</p>
                      <p className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums font-semibold text-[#302E29] mt-0.5">
                        {shad.bphsRatio != null
                          ? `${Number(shad.bphsRatio).toFixed(2)}×`
                          : pl?.kind === 'lunar_node'
                          ? isLabMode
                            ? 'N/A (Node)'
                            : 'Not Measured'
                          : '—'}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-[#F7F4EE] p-3">
                      <p className="text-[10.5px] text-[#716B60]">Trust / Links</p>
                      <p className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums font-medium text-[#302E29] mt-0.5">
                        {formatTrustCeiling(pl?.trustCeiling || pl?.reliabilityCeiling || 'usable', isLabMode)} ·{' '}
                        {String(pl?.k07LinkedCirsCount ?? 0)} {isLabMode ? 'CIRs' : 'contrasts'}
                      </p>
                    </div>
                  </div>

                  {phi.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="font-semibold text-[#302E29]">
                        {isLabMode ? 'PHI Vector Dimensions' : 'Planetary Health Dimensions'}
                      </p>
                      <div className="flex flex-wrap gap-1.5 font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[10.5px]">
                        {phi.map((d) => {
                          const dimId = String(d.dimensionId);
                          const dimLabel = isLabMode
                            ? dimId
                            : PHI_DIM_LABELS[dimId] || humanize(d.dimensionKey || dimId);
                          return (
                            <span
                              key={dimId}
                              className="rounded-lg border border-[#DED6C8] bg-[#FAF7F2] px-2 py-1"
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
                      <p className="font-semibold text-[#302E29]">
                        {isLabMode ? 'Authority (PAI) Snapshot' : 'Functional Authority Snapshot'}
                      </p>
                      <div className="flex flex-wrap gap-1.5 font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[10.5px]">
                        {pai.slice(0, 5).map((d) => {
                          const dimId = String(d.dimensionId);
                          const dimLabel = isLabMode
                            ? dimId
                            : PAI_DIM_LABELS[dimId] || humanize(d.dimensionKey || dimId);
                          return (
                            <span
                              key={dimId}
                              className="rounded-lg border border-[#DED6C8] bg-[#FAF7F2] px-2 py-1"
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
                      <p className="font-semibold text-[#302E29]">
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
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
            {[hLeft, hRight].map((hs, slotIdx) => {
              const num = hs ? String(hs.houseNumber) : slotIdx === 0 ? leftHouse : rightHouse;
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
                      <h3 className="ci-display text-[20px] font-semibold text-[#302E29]">
                        House H{num} ({formatShortSign(hs?.wholeSignName)})
                      </h3>
                      <p className="text-[#716B60] capitalize">
                        Bhavesha: {String(hs?.bhaveshaSubject || '—')} (in H
                        {String(hs?.bhaveshaPlacedInHouse ?? '—')}) · {humanize(hs?.deliverabilityStatus)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onInspectEntity(`house:${num}`)}
                      className="inline-flex items-center gap-1 rounded-xl border border-[#DED6C8] bg-[#F7F4EE] px-2.5 py-1.5 font-medium text-[#302E29] hover:border-[#A68B5E] cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <span>Lineage</span>
                      <ArrowUpRight className="h-3 w-3 text-[#A68B5E]" />
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div className="rounded-2xl bg-[#F7F4EE] p-3">
                      <p className="text-[10.5px] text-[#716B60]">SAV Bindus</p>
                      <p className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums font-semibold text-[#302E29] mt-0.5">
                        {hs?.savBindus != null ? `${String(hs.savBindus)} pt` : '—'}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-[#F7F4EE] p-3">
                      <p className="text-[10.5px] text-[#716B60]">Bhavabala</p>
                      <p className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums font-semibold text-[#302E29] mt-0.5">
                        {hs?.bhavabalaRupas != null ? `${Number(hs.bhavabalaRupas).toFixed(2)} R` : '—'}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-[#F7F4EE] p-3">
                      <p className="text-[10.5px] text-[#716B60]">Occupants</p>
                      <p className="font-medium text-[#302E29] mt-0.5 truncate">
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
      <div className="space-y-5">
        {quickNav}

        <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-4 text-xs">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <h2 className="ci-display text-[18px] font-semibold text-[#302E29]">
                Provenance &amp; Rule Lineage Explorer ({traceItems.length} Entities)
              </h2>
              <p className="text-[#716B60] mt-0.5">
                {isLabMode
                  ? 'Trace any planet, house, configuration, or conflict record directly back to its underlying K01–K09 rule lineage.'
                  : 'Trace any planet, house, yoga, dosha, or contrast directly back to its underlying astrological rules.'}
              </p>
            </div>

            <div className="relative w-full md:w-64">
              <Search className="h-3.5 w-3.5 text-[#8B8275] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={traceSearch}
                onChange={(e) => setTraceSearch(e.target.value)}
                placeholder="Search findings or entities..."
                className="w-full rounded-xl border border-[#DED6C8] bg-[#FAF7F2] pl-8 pr-3 py-2 text-xs text-[#302E29] placeholder:text-[#8B8275] focus:outline-none focus:border-[#A68B5E]"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-1 bg-[#EBE5DA] p-1 rounded-xl w-fit">
            {(['all', 'planets', 'houses', 'configs', 'conflicts'] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setTraceFilterKind(k)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-medium capitalize cursor-pointer ${
                  traceFilterKind === k ? 'bg-[#FDFBF7] text-[#302E29] shadow-xs' : 'text-[#716B60]'
                }`}
              >
                {k}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {traceItems.slice(0, 30).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onInspectEntity(item.ref)}
                className="rounded-2xl border border-[#DED6C8] bg-[#F7F4EE] p-3.5 text-left hover:border-[#A68B5E] transition-colors cursor-pointer flex items-start justify-between gap-2"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[10.5px] font-semibold text-[#A68B5E]">
                    {item.stage}
                  </p>
                  <p className="font-semibold text-[#302E29] truncate">{item.title}</p>
                  <p className="text-[11px] text-[#5C5449] mt-0.5 line-clamp-2">{item.summary}</p>
                </div>
                <ArrowUpRight className="h-3.5 w-3.5 text-[#A68B5E] shrink-0 mt-1" />
              </button>
            ))}
          </div>
        </div>

        {/* Embedded Local Session Bookmarks & Deep Link */}
        <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Bookmark className="h-4 w-4 text-[#A68B5E] shrink-0" />
              <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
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
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#DED6C8] bg-[#F7F4EE] px-3 py-1.5 font-medium text-[#302E29] hover:border-[#A68B5E] cursor-pointer whitespace-nowrap shrink-0"
            >
              {copiedUrl ? <Check className="h-3.5 w-3.5 text-[#477D64]" /> : <Copy className="h-3.5 w-3.5 text-[#A68B5E]" />}
              <span>{copiedUrl ? 'Copied Analysis URL' : 'Copy Current View URL'}</span>
            </button>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={bookmarkTitle}
              onChange={(e) => setBookmarkTitle(e.target.value)}
              placeholder={`Bookmark "${profiles.find((p) => p.id === activeProfileId)?.name || 'Chart'}" (${humanize(houseFrame)} · ${targetDate})`}
              className="flex-1 rounded-xl border border-[#DED6C8] bg-[#FAF7F2] px-3 py-2 text-xs text-[#302E29] placeholder:text-[#8B8275] focus:outline-none focus:border-[#A68B5E]"
            />
            <button
              type="button"
              onClick={() => {
                if (!activeProfileId) return;
                const activeProfile = profiles.find((p) => p.id === activeProfileId);
                const entry: LocalWorkspaceBookmark = {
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
              className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl bg-[#4A453D] px-4 py-2 font-medium text-[#FAF7F2] hover:bg-[#38342E] cursor-pointer whitespace-nowrap shrink-0"
            >
              <Bookmark className="h-3.5 w-3.5" />
              <span>Save Browser Bookmark</span>
            </button>
          </div>

          {bookmarks.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {bookmarks.map((bm) => (
                <div
                  key={bm.id}
                  className="rounded-2xl border border-[#DED6C8] bg-[#F7F4EE] p-3.5 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-[#302E29] truncate">{bm.label}</p>
                    <p className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[10.5px] text-[#716B60]">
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
                      className="rounded-lg border border-[#DED6C8] bg-[#FDFBF7] px-2.5 py-1 text-[11px] font-medium text-[#302E29] hover:border-[#A68B5E] cursor-pointer"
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
                      className="rounded-lg p-1.5 text-[#8B8275] hover:text-[#A65349] cursor-pointer"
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

  // ── 4. STRUCTURAL EXPERIMENTS (READ-ONLY SENSITIVITY TOGGLES) ────────────────
  if (activeDestId === 'structural-experiments') {
    const stressScenarios = asArr(delivData.stressTestScenarios);
    const altPathways = asArr(structData.alternativePathways);
    const yogas = asArr(ydData.yogas);
    const strictYogas = yogas.filter((y) => y.strictViewQualificationState === 'qualified');

    const shiftedHouses = allHouses.filter((h) => asArr(h.shiftedFromWholeSign).length > 0);

    return (
      <div className="space-y-5">
        {quickNav}

        <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <FlaskConical className="h-4 w-4 text-[#A68B5E] shrink-0" />
              <h2 className="ci-display text-[18px] font-semibold text-[#302E29]">
                Read-Only Sensitivity &amp; Structural Experiments
              </h2>
            </div>
            <AvailabilityStateBadge state="provisional" label="Read-Only Sensitivity Workbench" compact />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* House Frame Sensitivity Switcher */}
            <div className="rounded-2xl border border-[#DED6C8] bg-[#F7F4EE] p-4 space-y-3">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-3.5 w-3.5 text-[#A68B5E]" />
                <p className="font-semibold text-[#302E29]">Active House Reference Frame</p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'whole_sign', label: 'Whole-Sign (Rashi)' },
                    { id: 'sripati', label: 'Sripati Bhava' },
                    { id: 'placidus', label: 'KP Placidus' },
                  ] as const
                ).map((fr) => (
                  <button
                    key={fr.id}
                    type="button"
                    onClick={() => setHouseFrame(fr.id)}
                    className={`rounded-xl px-3 py-1.5 font-medium cursor-pointer transition-colors ${
                      houseFrame === fr.id
                        ? 'bg-[#37342E] text-[#F7F4EE]'
                        : 'border border-[#DED6C8] bg-[#FDFBF7] text-[#5C5449]'
                    }`}
                  >
                    {fr.label}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-[#5C5449]">
                {houseFrame === 'whole_sign'
                  ? 'Baseline Rashi Whole-Sign frame active.'
                  : `${shiftedHouses.length} house(s) exhibit shifted planet occupancy under ${humanize(houseFrame)}.`}
              </p>
            </div>

            {/* Strict vs Comprehensive Qualification Toggle */}
            <div className="rounded-2xl border border-[#DED6C8] bg-[#F7F4EE] p-4 space-y-3">
              <p className="font-semibold text-[#302E29]">Yoga Qualification Filter Comparison</p>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'comprehensive', label: `Comprehensive (${yogas.length})` },
                    {
                      id: 'strict',
                      label: isLabMode
                        ? `Strict Verified (${strictYogas.length})`
                        : `Unconditional (${strictYogas.length})`,
                    },
                  ] as const
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setStrictFilterPreview(mode.id)}
                    className={`rounded-xl px-3 py-1.5 font-medium cursor-pointer transition-colors ${
                      strictFilterPreview === mode.id
                        ? 'bg-[#37342E] text-[#F7F4EE]'
                        : 'border border-[#DED6C8] bg-[#FDFBF7] text-[#5C5449]'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-[#5C5449]">
                {strictFilterPreview === 'strict'
                  ? isLabMode
                    ? `Shows ${strictYogas.length} Yogas passing strict non-provisional verification without conditional caveats.`
                    : `Shows ${strictYogas.length} Yogas passing unconditional verification without caveats.`
                  : `Shows all ${yogas.length} qualified & conditional Yogas preserved on the ledger.`}
              </p>
            </div>
          </div>

          {/* K08 Stress Tests & K06 Alternative Pathways */}
          {(stressScenarios.length > 0 || altPathways.length > 0) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
              {stressScenarios.map((sc, idx) => (
                <div key={`st-${idx}`} className="rounded-2xl bg-[#F7F4EE] p-3.5 space-y-1">
                  <p className="font-semibold text-[#302E29]">
                    Stress Scenario: {String(sc.scenarioName || sc.label || humanize(sc.scenarioId))}
                  </p>
                  <p className="text-[11px] text-[#5C5449]">
                    {humanizeCopyText(sc.impactSummary || sc.summary || humanize(sc.outcomeStatus), isLabMode)}
                  </p>
                </div>
              ))}
              {altPathways.slice(0, 4).map((ap, idx) => (
                <div key={`ap-${idx}`} className="rounded-2xl bg-[#477D64]/[0.06] p-3.5 space-y-1">
                  <p className="font-semibold text-[#2D6A4F]">
                    Alternative Disjoint Pathway: {cleanRef(ap.targetEntityId || ap.pathwayId)}
                  </p>
                  <p className="text-[11px] text-[#5C5449]">
                    {humanizeCopyText(ap.summary || ap.rationale || 'Redundant structural route evaluated.', isLabMode)}
                  </p>
                </div>
              ))}
            </div>
          )}

          <div className="rounded-2xl border border-dashed border-[#A68B5E]/45 bg-[#FAF7F2] px-4 py-3 flex flex-wrap items-center justify-between gap-2">
            <span className="text-[#5C5449]">
              Hypothetical birth-time/coordinate chart editing (live rectification sandbox) is intentionally deferred to protect natal immutability.
            </span>
            <AvailabilityStateBadge state="deferred" label="What-If Birth Edit Deferred" compact />
          </div>
        </div>
      </div>
    );
  }

  // ── 5. SAVED WORKSPACES (DEFERRED CLOUD PERSISTENCE + SESSION BOOKMARKS) ─────
  const activeProfile = profiles.find((p) => p.id === activeProfileId);

  const persistBookmarks = (next: LocalWorkspaceBookmark[]) => {
    setBookmarks(next);
    try {
      localStorage.setItem(BOOKMARK_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  };

  const handleSaveBookmark = () => {
    if (!activeProfileId) return;
    const entry: LocalWorkspaceBookmark = {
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
    <div className="space-y-5">
      {quickNav}

      <AvailabilityStateBanner
        state="deferred"
        title="Cross-Device Cloud Workspaces Are Deferred"
        message="Multi-chart database workspaces and shared synastry collections are scheduled for a future milestone. You can save quick browser bookmarks and copy deep-linked analysis URLs below for this session."
        items={[
          'Browser-local snapshot bookmarks persist on this device',
          'Deep links preserve active profile, house frame, and target timing date',
        ]}
      />

      <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Bookmark className="h-4 w-4 text-[#A68B5E] shrink-0" />
            <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
              Local Session Bookmarks &amp; Deep Link
            </h3>
          </div>
          <button
            type="button"
            onClick={handleCopyShareUrl}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#DED6C8] bg-[#F7F4EE] px-3 py-1.5 font-medium text-[#302E29] hover:border-[#A68B5E] cursor-pointer whitespace-nowrap shrink-0"
          >
            {copiedUrl ? <Check className="h-3.5 w-3.5 text-[#477D64]" /> : <Copy className="h-3.5 w-3.5 text-[#A68B5E]" />}
            <span>{copiedUrl ? 'Copied Analysis URL' : 'Copy Current View URL'}</span>
          </button>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={bookmarkTitle}
            onChange={(e) => setBookmarkTitle(e.target.value)}
            placeholder={`Bookmark "${activeProfile?.name || 'Chart'}" (${humanize(houseFrame)} · ${targetDate})`}
            className="flex-1 rounded-xl border border-[#DED6C8] bg-[#FAF7F2] px-3 py-2 text-xs text-[#302E29] placeholder:text-[#8B8275] focus:outline-none focus:border-[#A68B5E]"
          />
          <button
            type="button"
            onClick={handleSaveBookmark}
            className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl bg-[#4A453D] px-4 py-2 font-medium text-[#FAF7F2] hover:bg-[#38342E] cursor-pointer whitespace-nowrap shrink-0"
          >
            <Bookmark className="h-3.5 w-3.5" />
            <span>Save Browser Bookmark</span>
          </button>
        </div>

        {bookmarks.length === 0 ? (
          <p className="text-[#8B8275]">No browser bookmarks saved yet on this device.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {bookmarks.map((bm) => (
              <div
                key={bm.id}
                className="rounded-2xl border border-[#DED6C8] bg-[#F7F4EE] p-3.5 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-[#302E29] truncate">{bm.label}</p>
                  <p className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[10.5px] text-[#716B60]">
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
                    className="rounded-lg border border-[#DED6C8] bg-[#FDFBF7] px-2.5 py-1 text-[11px] font-medium text-[#302E29] hover:border-[#A68B5E] cursor-pointer"
                  >
                    Restore Frame
                  </button>
                  <button
                    type="button"
                    aria-label="Delete bookmark"
                    onClick={() => persistBookmarks(bookmarks.filter((x) => x.id !== bm.id))}
                    className="rounded-lg p-1.5 text-[#8B8275] hover:text-[#A65349] cursor-pointer"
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
