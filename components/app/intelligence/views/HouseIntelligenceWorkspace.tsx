import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, Compass, Layers, Sparkles } from 'lucide-react';
import AnalyticalDataGrid, { BlockedCellValue, type AnalyticalGridColumn } from '../AnalyticalDataGrid';
import AnalyticalKundliPanel from '../AnalyticalKundliPanel';
import CapacityIntegrityScatterplot, { type ScatterPoint } from '../CapacityIntegrityScatterplot';
import DiscreteHeatMatrix, { type HeatMatrixCell } from '../DiscreteHeatMatrix';
import DualChannelComparator from '../DualChannelComparator';
import { useIntelligence } from '../IntelligenceContext';
import { buildLabHouseColumns } from '../lab/LabComparisonColumn';
import ModificationLedgerView, { type ModificationFlowEntry } from '../ModificationLedgerView';
import { ComparativeMatrixArchetype, EntityExplorerArchetype } from '../PageArchetypeShells';
import RankedBenchmarkStrip, { type RankedBenchmarkItem } from '../RankedBenchmarkStrip';
import { AdaptiveSplitHeader } from '../ui/AdaptiveSplitHeader';
import { BentoAccordion } from '../ui/BentoAccordion';
import { ModuleTabBar } from '../ui/ModuleTabBar';
import { humanizeCopyText } from '../humanizeIntelligence';
import {
  formatShortSign,
  type ChartIntelligenceHouseFrame,
  type ChartIntelligencePillarId,
  type ChartIntelligenceSliceKey,
  type ChartIntelligenceViewId,
  type IntelligenceViewDef,
  type LabHouseOverlayEntryClient,
  type PanelRenderContext,
} from '../intelligenceTypes';
import {
  asArr,
  asNum,
  asRec,
  boundHouseFromRef,
  boundPlanetFromRef,
  CategoryQuickTabs,
  GRAHA_SYMBOLS,
  humanize,
  InlineHouseFrameControl,
  JyotishTerm,
  PanelContextBar,
  type AnyRec,
} from './sharedHelpers';

export interface HouseIntelligenceWorkspaceProps {
  destination?: IntelligenceViewDef;
  data: AnyRec;
  houseFrame: ChartIntelligenceHouseFrame;
  isLabMode?: boolean;
  panelContext?: PanelRenderContext;
  onInspectEntity: (ref: string) => void;
  onNavigateView: (pillar: ChartIntelligencePillarId, view: ChartIntelligenceViewId) => void;
}

const HOUSE_TABS: Array<{
  pillar: ChartIntelligencePillarId;
  view: ChartIntelligenceViewId;
  label: string;
}> = [
  { pillar: 'houses', view: 'house-overview', label: 'House Strength' },
  { pillar: 'houses', view: 'house-lord-analysis', label: 'House Lords & Frames' },
  { pillar: 'houses', view: 'house-by-house-explorer', label: 'House Explorer' },
];

const HOUSE_MEANINGS: Record<number, { sanskrit: string; theme: string }> = {
  1: { sanskrit: 'Tanu Bhava', theme: 'Self, Body & Vital Direction' },
  2: { sanskrit: 'Dhana Bhava', theme: 'Resources, Speech & Lineage' },
  3: { sanskrit: 'Sahaja Bhava', theme: 'Initiative, Courage & Skills' },
  4: { sanskrit: 'Sukha Bhava', theme: 'Home, Roots & Emotional Anchor' },
  5: { sanskrit: 'Putra Bhava', theme: 'Creativity, Discernment & Legacy' },
  6: { sanskrit: 'Ripu Bhava', theme: 'Service, Resilience & Friction' },
  7: { sanskrit: 'Kalatra Bhava', theme: 'Partnership, Agreements & Public Mirror' },
  8: { sanskrit: 'Randhra Bhava', theme: 'Depth, Transitions & Shared Ties' },
  9: { sanskrit: 'Dharma Bhava', theme: 'Philosophy, Mentors & Long Horizon' },
  10: { sanskrit: 'Karma Bhava', theme: 'Vocation, Authority & Public Action' },
  11: { sanskrit: 'Labha Bhava', theme: 'Gains, Alliances & Aspirations' },
  12: { sanskrit: 'Vyaya Bhava', theme: 'Solitude, Release & Distant Horizons' },
};

function formatRuleMechanismLabel(ruleId: string, isLab: boolean): string {
  if (isLab) return humanize(ruleId);
  const upper = ruleId.toUpperCase();
  if (upper.includes('RETROGRADE')) return 'Retrograde Intensity';
  if (upper.includes('EXALTATION') || upper.includes('D9')) return 'Navamsa Harmonic Support';
  if (upper.includes('GANDANTA') || upper.includes('SANDHI')) return 'Boundary Margin Watch';
  if (upper.includes('NEECHA')) return 'Debilitation Cancellation';
  if (upper.includes('COMBUST')) return 'Solar Proximity Attenuation';
  return humanize(ruleId);
}

export const HouseIntelligenceWorkspace: React.FC<HouseIntelligenceWorkspaceProps> = ({
  destination,
  data,
  houseFrame,
  isLabMode,
  panelContext,
  onInspectEntity,
  onNavigateView,
}) => {
  const activeDestId = destination?.id || 'house-overview';
  const houses = useMemo(() => asArr(data.houses), [data.houses]);
  const {
    activeProfileId,
    targetDate,
    focusedHouse,
    setFocusedHouse,
    comparedEntities,
    toggleComparedEntity,
    getCachedSlice,
    loadSlicesBatch,
    preparingState,
  } = useIntelligence();
  const effectiveHouseFrame = panelContext?.effectiveHouseFrame ?? houseFrame;
  const effectiveTargetDate = panelContext?.effectiveTargetDate ?? targetDate;
  const sliceOpts = useMemo(
    () => ({ houseFrame: effectiveHouseFrame, targetDate: effectiveTargetDate }),
    [effectiveHouseFrame, effectiveTargetDate]
  );

  const isPanelScoped = Boolean(panelContext);
  const boundHouse = boundHouseFromRef(panelContext?.boundEntityRef);
  const boundPlanet = boundPlanetFromRef(panelContext?.boundEntityRef);
  const filterSingleHouse = asNum(panelContext?.panelFilters?.house);
  const filterMultiHouses = useMemo(
    () =>
      asArr<unknown>(panelContext?.panelFilters?.houses)
        .map((v) => Number(v))
        .filter((n) => Number.isFinite(n) && n >= 1 && n <= 12),
    [panelContext?.panelFilters?.houses]
  );
  const isPinnedToHouse = Boolean(panelContext?.isEntityPinned && boundHouse);

  const [filterCleared, setFilterCleared] = useState(false);
  const filterSignature = `${activeProfileId || ''}|${panelContext?.panelId || ''}|${panelContext?.boundEntityRef || ''}|${JSON.stringify(
    panelContext?.panelFilters || {}
  )}`;
  const prevFilterSigRef = useRef<string>(filterSignature);
  useEffect(() => {
    if (prevFilterSigRef.current !== filterSignature) {
      prevFilterSigRef.current = filterSignature;
      setFilterCleared(false);
    }
  }, [filterSignature]);

  const planetBoundHouse = useMemo(() => {
    if (!boundPlanet || houses.length === 0) return null;
    const owned = houses.find((h) => String(h.bhaveshaSubject || '') === boundPlanet);
    if (owned && Number.isFinite(Number(owned.houseNumber))) {
      return Number(owned.houseNumber);
    }
    const occupied = houses.find((h) => asArr<string>(h.activeOccupants).includes(boundPlanet));
    return occupied && Number.isFinite(Number(occupied.houseNumber))
      ? Number(occupied.houseNumber)
      : null;
  }, [boundPlanet, houses]);

  const resolvedTargetHouse =
    boundHouse ??
    (filterSingleHouse && filterSingleHouse >= 1 && filterSingleHouse <= 12
      ? filterSingleHouse
      : null) ??
    (filterMultiHouses.length > 0 ? filterMultiHouses[0] : null) ??
    planetBoundHouse;

  // Hydrate companion slices for House Lord Capacity, Planet Frame-Shifts, Aspect Load, Modifications & Domains
  useEffect(() => {
    if (preparingState?.active) return;
    const needed: ChartIntelligenceSliceKey[] = [];
    for (const sk of ['planets', 'modifications', 'domains', 'structural'] as const) {
      if (!getCachedSlice(sk, sliceOpts)) needed.push(sk);
    }
    if (needed.length > 0) {
      void loadSlicesBatch(needed, sliceOpts);
    }
  }, [getCachedSlice, loadSlicesBatch, preparingState?.active, sliceOpts]);

  const planetsSlice = asRec(getCachedSlice('planets', sliceOpts)?.data);
  const modificationsSlice = asRec(getCachedSlice('modifications', sliceOpts)?.data);
  const domainsSlice = asRec(getCachedSlice('domains', sliceOpts)?.data);
  const structuralSlice = asRec(getCachedSlice('structural', sliceOpts)?.data);

  const [selectedHouseNum, setSelectedHouseNum] = useState<number>(
    () => resolvedTargetHouse ?? (!isPanelScoped ? focusedHouse ?? 1 : 1)
  );

  const bindingSyncKey = `${activeProfileId || ''}|${effectiveTargetDate}|${effectiveHouseFrame}|${resolvedTargetHouse ?? ''}`;
  const prevSyncKeyRef = useRef<string>('');
  useEffect(() => {
    if (prevSyncKeyRef.current !== bindingSyncKey) {
      prevSyncKeyRef.current = bindingSyncKey;
      if (resolvedTargetHouse !== null) {
        setSelectedHouseNum(resolvedTargetHouse);
      }
    }
  }, [bindingSyncKey, resolvedTargetHouse]);

  useEffect(() => {
    if (!isPanelScoped && focusedHouse != null && focusedHouse >= 1 && focusedHouse <= 12) {
      setSelectedHouseNum(focusedHouse);
    }
  }, [focusedHouse, isPanelScoped]);

  const handleSelectHouse = (hn: number) => {
    if (isPinnedToHouse && hn !== boundHouse) return;
    setSelectedHouseNum(hn);
    if (!isPanelScoped) {
      setFocusedHouse(hn);
    }
  };

  const openHouseExplorer = (hn: number) => {
    if (isPinnedToHouse && hn !== boundHouse) return;
    setSelectedHouseNum(hn);
    if (!isPanelScoped) {
      setFocusedHouse(hn);
    }
    onNavigateView('houses', 'house-by-house-explorer');
  };

  const [explorerTab, setExplorerTab] = useState<'channels' | 'modifications' | 'domains' | 'cusp'>(
    'channels'
  );
  const [overviewViewMode, setOverviewViewMode] = useState<'benchmark' | 'scatter'>('benchmark');
  const [frameShiftOnly, setFrameShiftOnly] = useState<boolean>(false);
  const [watchpointsOnly, setWatchpointsOnly] = useState<boolean>(false);
  const [shiftedBodiesOnly, setShiftedBodiesOnly] = useState<boolean>(false);

  const labHouseRec = isLabMode ? asRec(data.labOverlay) : null;
  const houseOverlays =
    labHouseRec && labHouseRec.laboratoryActive === true
      ? (asRec(labHouseRec.houses) as Record<string | number, LabHouseOverlayEntryClient>)
      : null;

  const allBodies = useMemo(
    () => [...asArr(planetsSlice.classicalPlanets), ...asArr(planetsSlice.lunarNodes)],
    [planetsSlice.classicalPlanets, planetsSlice.lunarNodes]
  );

  const planetByName = useMemo(() => {
    const map = new Map<string, AnyRec>();
    for (const p of allBodies) {
      if (p.planet) map.set(String(p.planet), p);
    }
    return map;
  }, [allBodies]);

  const aspectLoadByHouse = useMemo(() => {
    const map = new Map<number, string[]>();
    for (let hn = 1; hn <= 12; hn++) map.set(hn, []);

    const houseInterSummary = asRec(structuralSlice.houseInterconnectionSummary);
    for (const hr of asArr(houseInterSummary.houseRecords)) {
      const hn = asNum(hr.houseNumber);
      if (hn !== null && hn >= 1 && hn <= 12) {
        const list = asArr<string>(hr.aspectingPlanets);
        if (list.length > 0) map.set(hn, list);
      }
    }

    for (const p of allBodies) {
      const pName = String(p.planet || '');
      const fp = asRec(p.houseFootprint);
      for (const ah of asArr<number>(fp.aspectedHouses)) {
        const current = map.get(ah) || [];
        if (pName && !current.includes(pName)) {
          current.push(pName);
          map.set(ah, current);
        }
      }
    }

    for (const h of houses) {
      const hn = Number(h.houseNumber);
      const direct = asArr<string>(h.aspectingPlanets);
      if (direct.length > 0) {
        map.set(hn, direct);
      }
    }
    return map;
  }, [allBodies, houses, structuralSlice.houseInterconnectionSummary]);

  const getLordCapacityRatio = (h: AnyRec): number | null => {
    const direct = asNum(h.bhaveshaCapacityRatio);
    if (direct !== null) return direct;
    const lord = String(h.bhaveshaSubject || '');
    const p = planetByName.get(lord);
    return asNum(asRec(p?.shadbala).bphsUncappedRatio);
  };

  // Planet-by-planet multi-frame comparison rows (Whole-Sign vs. Sripati vs. KP Placidus)
  const planetFrameShiftRows = useMemo(() => {
    return allBodies.map((p) => {
      const name = String(p.planet || '');
      const pos = asRec(p.positions);
      const d1 = asNum(pos.d1House);
      const sripati = asNum(pos.sripatiHouse);
      const kp = asNum(pos.kpHouse);
      const deg = asNum(pos.degreeInSign);
      const edgeDist = deg !== null ? Math.min(deg, Math.max(0, 30 - deg)) : null;
      const shiftsSripati = d1 !== null && sripati !== null && sripati !== d1;
      const shiftsKp = d1 !== null && kp !== null && kp !== d1;
      const anyShift = shiftsSripati || shiftsKp;
      return {
        planet: name,
        entityRef: `planet:${name}`,
        sign: String(pos.sign || '—'),
        dms: String(pos.dms || '—'),
        degreeInSign: deg,
        edgeDist,
        d1House: d1,
        sripatiHouse: sripati,
        kpHouse: kp,
        shiftsSripati,
        shiftsKp,
        anyShift,
        kpSubLord: String(pos.kpSubLord || '—'),
      };
    });
  }, [allBodies]);

  const shiftedBodiesCount = useMemo(
    () => planetFrameShiftRows.filter((r) => r.anyShift).length,
    [planetFrameShiftRows]
  );

  const activeMultiHouseFilter = !filterCleared && filterMultiHouses.length > 0 ? filterMultiHouses : null;
  const activeLordPlanetFilter =
    !filterCleared && activeDestId === 'house-lord-analysis' && boundPlanet ? boundPlanet : null;
  const hasScopedHouseFilter = Boolean(
    filterMultiHouses.length > 0 ||
      (activeDestId === 'house-lord-analysis' && boundPlanet) ||
      (filterSingleHouse && activeDestId === 'house-by-house-explorer')
  );
  const panelFilterSummary =
    filterMultiHouses.length > 0
      ? `Houses ${filterMultiHouses.map((n) => `H${n}`).join(' & ')}`
      : activeDestId === 'house-lord-analysis' && boundPlanet
      ? `${boundPlanet} Lordships & Occupancy`
      : filterSingleHouse
      ? `Focused on House ${filterSingleHouse}`
      : undefined;

  const filteredHouses = useMemo(() => {
    return houses.filter((h) => {
      const hn = Number(h.houseNumber);
      if (activeMultiHouseFilter && !activeMultiHouseFilter.includes(hn)) return false;
      if (frameShiftOnly && asArr(h.shiftedFromWholeSign).length === 0) return false;
      if (watchpointsOnly) {
        const hasCon =
          asArr(h.constrainingChannels).length + asArr(h.residualConstraints).length > 0;
        if (!hasCon && ![6, 8, 12].includes(hn)) return false;
      }
      return true;
    });
  }, [activeMultiHouseFilter, frameShiftOnly, houses, watchpointsOnly]);

  const shiftedHouseCount = useMemo(
    () => houses.filter((h) => asArr(h.shiftedFromWholeSign).length > 0).length,
    [houses]
  );

  const activeHouse =
    houses.find((h) => Number(h.houseNumber) === selectedHouseNum) || houses[0] || null;
  const activeHNum = activeHouse ? Number(activeHouse.houseNumber) : 1;
  const activeCusp = asRec(activeHouse?.cuspDetails);
  const activeDims = asRec(activeHouse?.dimensions);
  const activeAspecting = aspectLoadByHouse.get(activeHNum) || [];
  const activeLordRatio = activeHouse ? getLordCapacityRatio(activeHouse) : null;

  const activeHouseModifications: ModificationFlowEntry[] = useMemo(() => {
    if (!activeHouse) return [];
    const raw = asArr(modificationsSlice.pmlEntries);
    const lord = String(activeHouse.bhaveshaSubject || '').toLowerCase();
    const occupants = asArr<string>(activeHouse.activeOccupants).map((o) => o.toLowerCase());
    const targetHouseRef = `house:${activeHNum}`;

    return raw
      .filter((e) => {
        const target = String(e.targetEntityId || '').toLowerCase();
        if (target === targetHouseRef) return true;
        if (lord && target === `planet:${lord}`) return true;
        if (occupants.some((o) => target === `planet:${o}`)) return true;
        return false;
      })
      .map((e, idx) => {
        const rawTarget = String(e.targetEntityId || targetHouseRef);
        const cleanLabel = rawTarget.replace(/^(planet|house):/i, '');
        const mechRaw = String(e.mechanismType || '');
        return {
          id: String(e.modificationId || `h-mod-${idx}`),
          entityRef: rawTarget,
          entityLabel: cleanLabel,
          mechanismLabel: formatRuleMechanismLabel(String(e.ruleId || mechRaw), Boolean(isLabMode)),
          mechanismType: mechRaw.includes('compensation')
            ? 'I06_independent_compensation'
            : mechRaw.includes('attenuat')
            ? 'attenuation'
            : mechRaw.includes('cancel') || mechRaw.includes('reinforce')
            ? 'I05_cancellation'
            : 'none',
          originalCondition: {
            statusLabel: String(e.originalState || 'Baseline condition'),
          },
          reinforcementOrCancellation: {
            applied: mechRaw.includes('reinforce') || mechRaw.includes('cancel'),
            ruleLabel: formatRuleMechanismLabel(String(e.ruleId || ''), Boolean(isLabMode)),
            summary: mechRaw.includes('reinforce') ? String(e.resultingState || '') : undefined,
          },
          independentCompensation: {
            applied: mechRaw.includes('compensation'),
            ruleLabel: 'Independent Benefic / D9 Channel',
            summary: mechRaw.includes('compensation') ? String(e.resultingState || '') : undefined,
          },
          residualState: {
            statusLabel: String(e.resultingState || 'Evaluated'),
          },
        };
      });
  }, [activeHNum, activeHouse, isLabMode, modificationsSlice.pmlEntries]);

  const activeHouseDomains = useMemo(() => {
    const domainsList = asArr(domainsSlice.domains);
    const matches: Array<{
      domainId: string;
      domainTitle: string;
      subfunctionLabel: string;
      deliverabilityStatus: string;
      supportSummary: string;
      constraintSummary: string;
      primaryHouses: number[];
    }> = [];

    for (const d of domainsList) {
      const domainId = String(d.domainId || '');
      const domainTitle = String(d.title || humanize(domainId));
      for (const sf of asArr(d.subfunctions)) {
        const primaryHouses = asArr<number>(sf.primaryHouses);
        if (primaryHouses.includes(activeHNum)) {
          matches.push({
            domainId,
            domainTitle,
            subfunctionLabel: String(sf.label || domainTitle),
            deliverabilityStatus: String(
              sf.deliverabilityStatus || d.natalDeliverabilityStatus || 'evaluated'
            ),
            supportSummary: String(sf.supportChannelSummary || 'Baseline structural pathway'),
            constraintSummary: String(sf.constraintChannelSummary || 'No acute friction noted'),
            primaryHouses,
          });
        }
      }
    }
    return matches;
  }, [activeHNum, domainsSlice.domains]);

  const quickNav = (
    <CategoryQuickTabs
      items={HOUSE_TABS}
      activeViewId={activeDestId}
      onNavigateView={onNavigateView}
      ariaLabel="Houses module tabs"
    />
  );

  const frameBar = (
    <InlineHouseFrameControl
      panelContext={panelContext}
      compact={Boolean(panelContext)}
      rightSlot={
        <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#716B60]">
          <span>
            <JyotishTerm term="Bhavabala">Bhavabala</JyotishTerm> &amp;{' '}
            <JyotishTerm term="Sarvashtakavarga">SAV</JyotishTerm> frame-isolated
          </span>
          {(shiftedHouseCount > 0 || shiftedBodiesCount > 0) && (
            <span className="ci-num tabular-nums font-semibold text-[#8B6D34]">
              {Math.max(shiftedHouseCount, shiftedBodiesCount)} frame shift
              {Math.max(shiftedHouseCount, shiftedBodiesCount) > 1 ? 's' : ''}
            </span>
          )}
        </div>
      }
    />
  );

  // Common 12-House AnalyticalDataGrid columns (SAV, Bhavabala, Lord + Capacity, Occupants, Aspect Load, Explorer)
  const matrixColumns: AnalyticalGridColumn<AnyRec>[] = [
    {
      key: 'houseNumber',
      label: 'House',
      sticky: true,
      sortValue: (h) => Number(h.houseNumber),
      render: (h) => {
        const hn = Number(h.houseNumber);
        const isFocused = hn === activeHNum;
        return (
          <div className="flex items-center gap-2">
            <span
              className={`h-2 w-2 rounded-full shrink-0 ${
                isFocused ? 'bg-[#B8965A]' : 'bg-transparent'
              }`}
            />
            <div className="flex flex-col">
              <span className="ci-num tabular-nums font-semibold text-[#302E29]">
                H{hn} · {formatShortSign(h.activeFrameSign || h.wholeSignName)}
              </span>
              <span className="text-[10.5px] text-[#716B60]">
                {HOUSE_MEANINGS[hn]?.sanskrit || ''}
              </span>
            </div>
          </div>
        );
      },
    },
    {
      key: 'sav',
      label: 'SAV Bindus',
      align: 'right',
      numeric: true,
      sortValue: (h) => asNum(h.savBindus),
      render: (h) => {
        const sav = asNum(h.savBindus);
        if (sav === null) return <BlockedCellValue />;
        const cls =
          sav >= 28 ? 'text-[#2D6A4F]' : sav < 25 ? 'text-[#9E4438]' : 'text-[#8B6D34]';
        return (
          <span className={`ci-num tabular-nums font-semibold ${cls}`}>
            {sav} pt
          </span>
        );
      },
    },
    {
      key: 'bhavabala',
      label: 'Bhavabala',
      align: 'right',
      numeric: true,
      sortValue: (h) => asNum(h.bhavabalaVirupas),
      render: (h) => {
        const v = asNum(h.bhavabalaVirupas);
        const r = asNum(h.bhavabalaRupas);
        if (v === null) return <BlockedCellValue />;
        return (
          <span className="ci-num tabular-nums">
            {Math.round(v)}v{r !== null ? ` (${r.toFixed(1)}R)` : ''}
          </span>
        );
      },
    },
    {
      key: 'bhavesha',
      label: 'House Lord & Capacity',
      sortValue: (h) => getLordCapacityRatio(h) ?? -1,
      render: (h) => {
        const lord = String(h.bhaveshaSubject || '—');
        const ratio = getLordCapacityRatio(h);
        return (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-medium text-[#302E29]">
              {GRAHA_SYMBOLS[lord] || ''} {lord}
            </span>
            {h.bhaveshaPlacedInHouse != null && (
              <span className="ci-num tabular-nums text-[10.5px] text-[#716B60]">
                → H{String(h.bhaveshaPlacedInHouse)}
              </span>
            )}
            {ratio !== null && (
              <span
                className={`ci-num tabular-nums text-[10.5px] font-semibold ${
                  ratio >= 1.0 ? 'text-[#2D6A4F]' : 'text-[#9E4438]'
                }`}
              >
                {ratio.toFixed(2)}×
              </span>
            )}
          </div>
        );
      },
    },
    {
      key: 'occupants',
      label: 'Occupants',
      render: (h) => {
        const occ = asArr<string>(h.activeOccupants);
        const shifted = asArr<string>(h.shiftedFromWholeSign);
        return (
          <span>
            {occ.length > 0 ? occ.join(', ') : <span className="text-[#716B60]">Empty</span>}
            {shifted.length > 0 ? (
              <span className="ml-1.5 text-[10.5px] font-semibold text-[#8B6D34]">
                (Shift: {shifted.join(', ')})
              </span>
            ) : null}
          </span>
        );
      },
    },
    {
      key: 'aspectLoad',
      label: 'Aspect Load',
      sortValue: (h) => (aspectLoadByHouse.get(Number(h.houseNumber)) || []).length,
      render: (h) => {
        const hn = Number(h.houseNumber);
        const asps = aspectLoadByHouse.get(hn) || [];
        return asps.length > 0 ? (
          <span className="text-[11px] text-[#5C5449]">
            <strong className="ci-num tabular-nums text-[#302E29]">
              {asps.length}
            </strong>{' '}
            ({asps.join(', ')})
          </span>
        ) : (
          <span className="text-[#716B60]">None</span>
        );
      },
    },
    {
      key: 'kpSubLord',
      label: 'KP Sub-Lord',
      sortValue: (h) => String(asRec(h.cuspDetails).kpSubLord || ''),
      render: (h) => (
        <span className="font-medium text-[#5C5449]">
          {String(asRec(h.cuspDetails).kpSubLord || '—')}
        </span>
      ),
    },
    {
      key: 'explorerAction',
      label: 'Explorer',
      align: 'right',
      render: (h) => {
        const hn = Number(h.houseNumber);
        const lockedOut = isPinnedToHouse && hn !== boundHouse;
        return (
          <button
            type="button"
            disabled={lockedOut}
            onClick={(e) => {
              e.stopPropagation();
              openHouseExplorer(hn);
            }}
            className={`inline-flex min-h-[28px] items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-bold whitespace-nowrap ${
              lockedOut
                ? 'border-[#DED6C8]/60 text-[#8B8275] opacity-50 cursor-not-allowed'
                : 'border-[#DED6C8] bg-[#FAF7F2] text-[#3D3830] hover:border-[#B8965A] hover:bg-[#F1ECE3] cursor-pointer'
            }`}
          >
            <span>Explorer</span>
            <ArrowUpRight className="h-3 w-3 text-[#8B6D34]" />
          </button>
        );
      },
    },
  ];

  if (houseOverlays) {
    matrixColumns.push(
      ...buildLabHouseColumns<AnyRec>({
        houseOverlays,
        onInspectOar: onInspectEntity,
      })
    );
  }

  // Dedicated Single-House Tearsheet (Tab 3: House Explorer ONLY)
  const renderHouseExplorerCard = () => {
    if (!activeHouse) return null;
    const sups = asArr<string>(activeHouse.supportingChannels);
    const cons = asArr<string>(activeHouse.constrainingChannels);
    const residuals = asArr<string>(activeHouse.residualConstraints);
    const allCons = [...cons, ...residuals];

    return (
      <section className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] overflow-hidden">
        {/* Warm Obsidian House Hero */}
        <div className="bg-gradient-to-br from-[#25221E] to-[#2F2B26] border-b border-[#3D3830] ci-cq-card-pad text-[#F4EFE6] space-y-4">
          <AdaptiveSplitHeader
            align="start"
            eyebrow={
              <span className="ci-num tabular-nums text-[10.5px] uppercase tracking-wider text-[#B8965A]">
                House Explorer · H{activeHNum} · {HOUSE_MEANINGS[activeHNum]?.sanskrit} ·{' '}
                {humanize(effectiveHouseFrame)} Frame
              </span>
            }
            title={
              <h2 className="ci-serif-display ci-cq-text-hero font-semibold">
                House {activeHNum} · {formatShortSign(activeHouse.activeFrameSign || activeHouse.wholeSignName)} — {HOUSE_MEANINGS[activeHNum]?.theme || ''}
              </h2>
            }
            subtitle={
              <span className="text-xs text-[#F4EFE6]/75">
                Bhavesha:{' '}
                <button
                  type="button"
                  onClick={() =>
                    activeHouse.bhaveshaSubject &&
                    onInspectEntity(`planet:${String(activeHouse.bhaveshaSubject)}`)
                  }
                  className="font-bold text-[#B8965A] hover:underline cursor-pointer"
                >
                  {String(activeHouse.bhaveshaSubject || '—')}
                </button>{' '}
                (in H{String(activeHouse.bhaveshaPlacedInHouse ?? '—')}
                {activeLordRatio !== null ? ` · ${activeLordRatio.toFixed(2)}× BPHS` : ''}) · KP Sub-Lord:{' '}
                {String(activeCusp.kpSubLord || '—')}
              </span>
            }
            actions={
              <button
                type="button"
                onClick={() => onInspectEntity(`house:${activeHNum}`)}
                className="min-h-[38px] whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 rounded-xl border border-[#B8965A]/50 bg-[#B8965A]/15 px-3.5 py-1.5 text-xs font-bold text-[#F4EFE6] hover:bg-[#B8965A]/25 cursor-pointer"
              >
                <span>Inspect H{activeHNum} Lineage</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-[#B8965A]" />
              </button>
            }
          />

          <div className="grid ci-cq-grid-4-kpi gap-2.5 text-xs border-t border-white/10 pt-3.5">
            <div className="rounded-xl border border-[#F4EFE6]/12 bg-[#332E28]/70 px-3 py-2">
              <p className="text-[11px] font-bold uppercase tracking-[0.05em] text-[#C8C0B4]">SAV Bindus (vs 28)</p>
              <p
                className={`ci-num tabular-nums text-[17px] font-bold mt-0.5 ${
                  asNum(activeHouse.savBindus) !== null && Number(activeHouse.savBindus) >= 28
                    ? 'text-[#7BC4A2]'
                    : 'text-[#E39A8F]'
                }`}
              >
                {activeHouse.savBindus != null ? `${String(activeHouse.savBindus)} pt` : '—'}
              </p>
            </div>
            <div className="rounded-xl border border-[#F4EFE6]/12 bg-[#332E28]/70 px-3 py-2">
              <p className="text-[11px] font-bold uppercase tracking-[0.05em] text-[#C8C0B4]">Bhavabala Strength</p>
              <p className="ci-num tabular-nums text-[17px] font-bold text-[#F4EFE6] mt-0.5">
                {activeHouse.bhavabalaVirupas != null
                  ? `${Math.round(Number(activeHouse.bhavabalaVirupas))} v`
                  : '—'}
              </p>
            </div>
            <div className="rounded-xl border border-[#F4EFE6]/12 bg-[#332E28]/70 px-3 py-2">
              <p className="text-[11px] font-bold uppercase tracking-[0.05em] text-[#C8C0B4]">Active Occupants</p>
              <p className="font-bold text-[13.5px] text-[#F4EFE6] mt-0.5">
                {asArr<string>(activeHouse.activeOccupants).join(', ') || 'Empty'}
              </p>
            </div>
            <div className="rounded-xl border border-[#F4EFE6]/12 bg-[#332E28]/70 px-3 py-2">
              <p className="text-[11px] font-bold uppercase tracking-[0.05em] text-[#C8C0B4]">Aspect Load ({activeAspecting.length})</p>
              <p className="font-bold text-[13.5px] text-[#F4EFE6] mt-0.5">
                {activeAspecting.length > 0 ? activeAspecting.join(', ') : 'None'}
              </p>
            </div>
          </div>
        </div>

        {/* Level-3 H1..H12 House Selector + Level-4 Explorer Facet Bar (4 Crisp Facets) */}
        <div className="ci-cq-card-pad space-y-5 text-xs">
          <div className="space-y-3 border-b border-[#DED6C8] pb-3.5">
            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5 max-w-full">
              {Array.from({ length: 12 }, (_, i) => i + 1).map((hn) => {
                const selected = hn === activeHNum;
                const lockedOut = isPinnedToHouse && hn !== boundHouse;
                const isFilterHighlight = activeMultiHouseFilter?.includes(hn);
                return (
                  <button
                    key={hn}
                    type="button"
                    disabled={lockedOut}
                    onClick={() => handleSelectHouse(hn)}
                    className={`min-h-[34px] min-w-[38px] whitespace-nowrap shrink-0 rounded-lg px-2.5 py-1 ci-num tabular-nums text-[11px] transition-[background-color,color,border-color] duration-150 ${
                      lockedOut
                        ? 'border border-[#DED6C8]/60 bg-[#FAF7F2]/60 text-[#8B8275] opacity-55 cursor-not-allowed'
                        : selected
                        ? 'bg-gradient-to-b from-[#D8CBB3] to-[#CFC0A5] border border-[#8B7355]/40 text-[#2F2A22] font-bold shadow-[inset_0_1px_0_rgba(255,255,255,0.55)] cursor-pointer'
                        : isFilterHighlight
                        ? 'border border-[#C5A357] bg-[#F1ECE3] text-[#302E29] font-bold cursor-pointer'
                        : 'border border-[#3D3830]/14 bg-[#FFFFFF] text-[#5C5449] hover:border-[#C5A357] hover:text-[#302E29] font-bold cursor-pointer'
                    }`}
                  >
                    H{hn}
                  </button>
                );
              })}
            </div>

            <div className="min-w-0 max-w-full">
              <ModuleTabBar
                size="sm"
                variant="card-pill"
                shape="pill"
                ariaLabel="House explorer facet tabs"
                activeId={explorerTab}
                onChange={(id) => setExplorerTab(id as typeof explorerTab)}
                items={[
                  { id: 'channels', label: 'Channels' },
                  { id: 'modifications', label: `Mitigations (${activeHouseModifications.length})` },
                  { id: 'domains', label: `Life Areas (${activeHouseDomains.length})` },
                  { id: 'cusp', label: 'KP Cusp & Sub-Lord' },
                ]}
              />
            </div>
          </div>

          {explorerTab === 'channels' && (
            <div className="space-y-4">
              <DualChannelComparator
                mode="support_constraint"
                isLabMode={Boolean(isLabMode)}
                supportLabel={`H${activeHNum} Supporting Channels`}
                supportValue={sups.length}
                supportSummary={
                  sups.slice(0, 3).join(' · ') || 'Baseline structural support'
                }
                constraintLabel={`H${activeHNum} Constraining & Residual Channels`}
                constraintValue={allCons.length}
                constraintSummary={
                  allCons.slice(0, 3).join(' · ') || 'No active structural constraints'
                }
                maxValue={Math.max(3, sups.length, allCons.length)}
              />

              <div className="ci-cq-grid-2 gap-3 pt-1">
                <div className="rounded-2xl border border-[#DED6C8] bg-[#FAF7F2] p-3.5 space-y-1.5">
                  <p className="font-semibold text-[#477D64]">✓ Supporting Evidence</p>
                  {sups.length === 0 ? (
                    <p className="text-[#716B60]">Baseline neutrality preserved.</p>
                  ) : (
                    sups.map((s, i) => (
                      <p key={i} className="text-[#302E29]">
                        • {humanizeCopyText(s, Boolean(isLabMode))}
                      </p>
                    ))
                  )}
                </div>
                <div className="rounded-2xl border border-[#DED6C8] bg-[#FAF7F2] p-3.5 space-y-1.5">
                  <p className="font-semibold text-[#A65349]">− Constraining &amp; Residual Factors</p>
                  {allCons.length === 0 ? (
                    <p className="text-[#716B60]">No adverse constraint mechanisms flagged.</p>
                  ) : (
                    allCons.map((c, i) => (
                      <p key={i} className="text-[#302E29]">
                        • {humanizeCopyText(c, Boolean(isLabMode))}
                      </p>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {explorerTab === 'modifications' && (
            <ModificationLedgerView
              entries={activeHouseModifications}
              isLabMode={Boolean(isLabMode)}
              onInspectEntity={onInspectEntity}
              emptyMessage={`No cancellation, attenuation, or independent compensation rules triggered on House ${activeHNum}, its lord (${String(
                activeHouse.bhaveshaSubject || '—'
              )}), or occupants.`}
            />
          )}

          {explorerTab === 'domains' && (
            <div className="space-y-3">
              {activeHouseDomains.length === 0 ? (
                <div className="rounded-2xl border border-[#DED6C8] bg-[#FAF7F2] p-4 text-[#716B60]">
                  House {activeHNum} contributes primarily via lordship and structural connections; open Life Domains to explore cross-house synthesis.
                </div>
              ) : (
                <div className="ci-cq-grid-2 gap-3">
                  {activeHouseDomains.map((dom, idx) => (
                    <div
                      key={`${dom.domainId}-${idx}`}
                      className="rounded-2xl border border-[#DED6C8] bg-[#FAF7F2] p-4 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-[10.5px] uppercase tracking-wider font-semibold text-[#A68B5E]">
                            {dom.domainTitle} · Houses {dom.primaryHouses.map((n) => `H${n}`).join(', ')}
                          </p>
                          <p className="ci-display text-[16px] font-semibold text-[#302E29]">
                            {dom.subfunctionLabel}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onInspectEntity(`domain:${dom.domainId}`)}
                          className="shrink-0 text-[11px] font-bold text-[#A68B5E] hover:text-[#302E29] cursor-pointer"
                        >
                          Inspect ↗
                        </button>
                      </div>
                      <p className="text-[11px] text-[#477D64]">✓ {dom.supportSummary}</p>
                      <p className="text-[11px] text-[#716B60]">◐ {dom.constraintSummary}</p>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => onNavigateView('domains', 'life-domain-overview')}
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#A68B5E] hover:text-[#302E29] cursor-pointer"
                >
                  <span>Open Full Life Domains Workspace</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {explorerTab === 'cusp' && (
            <div className="space-y-4">
              <div className="ci-cq-grid-4 gap-3">
                <div className="rounded-2xl bg-[#FAF7F2] border border-[#DED6C8] p-3">
                  <p className="text-[#716B60]">Whole-Sign Occupants</p>
                  <p className="font-medium text-[#302E29] mt-0.5">
                    {asArr<string>(activeHouse.wholeSignOccupants).join(', ') || 'Empty'}
                  </p>
                </div>
                <div className="rounded-2xl bg-[#FAF7F2] border border-[#DED6C8] p-3">
                  <p className="text-[#716B60]">{humanize(effectiveHouseFrame)} Occupants</p>
                  <p className="font-medium text-[#302E29] mt-0.5">
                    {asArr<string>(activeHouse.activeOccupants).join(', ') || 'Empty'}
                  </p>
                  {asArr<string>(activeHouse.shiftedFromWholeSign).length > 0 && (
                    <p className="text-[#7A5E21] text-[11px] mt-0.5">
                      Shifted: {asArr<string>(activeHouse.shiftedFromWholeSign).join(', ')}
                    </p>
                  )}
                </div>
                <div className="rounded-2xl bg-[#FAF7F2] border border-[#DED6C8] p-3">
                  <p className="text-[#716B60]">KP Placidus Cusp</p>
                  <p className="ci-num tabular-nums font-medium text-[#302E29] mt-0.5">
                    {activeCusp.kpLongitudeDeg != null
                      ? `${Number(activeCusp.kpLongitudeDeg).toFixed(2)}° (${formatShortSign(activeCusp.kpSign)})`
                      : '—'}
                  </p>
                  <p className="text-[11px] text-[#716B60] mt-0.5">
                    Star: {String(activeCusp.kpStarLord || '—')} · Sub: {String(activeCusp.kpSubLord || '—')}
                  </p>
                </div>
                <div className="rounded-2xl bg-[#FAF7F2] border border-[#DED6C8] p-3">
                  <p className="text-[#716B60]">Sripati Midpoint</p>
                  <p className="ci-num tabular-nums font-medium text-[#302E29] mt-0.5">
                    {activeCusp.sripatiMidpointDeg != null
                      ? `${Number(activeCusp.sripatiMidpointDeg).toFixed(2)}°`
                      : '—'}
                  </p>
                  <p className="text-[11px] text-[#716B60] mt-0.5">
                    Lord Condition: {humanize(activeDims.lordHealthSummary || activeHouse.orientation)}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                {asArr<number>(activeHouse.connectedHouseNumbers).length > 0 ? (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Layers className="h-3.5 w-3.5 text-[#A68B5E]" />
                    <span className="text-[#716B60] mr-1">Connected Houses:</span>
                    {asArr<number>(activeHouse.connectedHouseNumbers).map((ch) => (
                      <button
                        key={ch}
                        type="button"
                        disabled={isPinnedToHouse && ch !== boundHouse}
                        onClick={() => handleSelectHouse(ch)}
                        className="rounded-lg border border-[#DED6C8] bg-[#FAF7F2] px-2.5 py-1 ci-num tabular-nums text-[11px] font-bold text-[#302E29] hover:border-[#A68B5E] cursor-pointer disabled:opacity-50"
                      >
                        H{ch}
                      </button>
                    ))}
                  </div>
                ) : (
                  <span className="text-[#716B60]">No indirect connected Bhavas mapped.</span>
                )}

                <button
                  type="button"
                  onClick={() => onNavigateView('houses', 'house-lord-analysis')}
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#8B6D34] hover:text-[#302E29] cursor-pointer"
                >
                  <span>Full 9-Planet Frame Shifts</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    );
  };

  // Rashi vs Bhava Chalit Frame-Shift Explorer (Placed cleanly on Tab 2: House Lords & Frames)
  const renderFrameShiftExplorer = () => {
    const visibleBodies = shiftedBodiesOnly
      ? planetFrameShiftRows.filter((r) => r.anyShift)
      : planetFrameShiftRows;

    return (
      <section className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] ci-cq-card-pad space-y-4 text-xs">
        <div className="ci-cq-split-header border-b border-[#DED6C8] pb-3">
          <div className="ci-cq-split-header-main space-y-0.5">
            <div className="flex items-center gap-2">
              <Compass className="h-4 w-4 text-[#B8965A] shrink-0" />
              <h3 className="ci-display text-[18px] font-semibold text-[#302E29]">
                Whole-Sign vs. Sripati vs. KP Placidus Shift Detector
              </h3>
            </div>
            <p className="text-[11.5px] text-[#716B60]">
              Compares all three house systems side-by-side to isolate every planet crossing a cuspal boundary
            </p>
          </div>

          <div className="ci-cq-split-header-actions">
            <button
              type="button"
              onClick={() => setShiftedBodiesOnly((p) => !p)}
              className={`min-h-[36px] rounded-xl px-3 py-1.5 text-[11.5px] cursor-pointer transition-[background-color,color,border-color] duration-150 ${
                shiftedBodiesOnly
                  ? 'bg-gradient-to-b from-[#D8CBB3] to-[#CFC0A5] border border-[#8B7355]/40 text-[#2F2A22] font-bold'
                  : 'border border-[#3D3830]/14 bg-[#FFFFFF] text-[#5C5449] hover:border-[#C5A357] font-bold'
              }`}
            >
              {shiftedBodiesOnly
                ? `Showing Shifted Only (${shiftedBodiesCount})`
                : `Isolate Shifted Planets (${shiftedBodiesCount})`}
            </button>
          </div>
        </div>

        <div className="ci-cq-table-scroll rounded-2xl border border-[#DED6C8]/75">
          <table className="w-full min-w-[580px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#DED6C8] bg-[#FAF7F2] text-[10.5px] uppercase tracking-wider text-[#716B60]">
                <th className="ci-cq-sticky-col-head ci-cq-sticky-col-head-oat py-2.5 pl-3 pr-3 font-semibold whitespace-nowrap">Planet</th>
                <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Sidereal Sign &amp; DMS</th>
                <th className="py-2.5 px-3 font-semibold text-right whitespace-nowrap">Cusp Margin</th>
                <th className="py-2.5 px-3 font-semibold text-center whitespace-nowrap">Whole-Sign (D1)</th>
                <th className="py-2.5 px-3 font-semibold text-center whitespace-nowrap">Sripati Chalit</th>
                <th className="py-2.5 px-3 font-semibold text-center whitespace-nowrap">KP Placidus</th>
                <th className="py-2.5 pl-3 pr-3 font-semibold whitespace-nowrap">Shift Delta</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DED6C8]/75">
              {visibleBodies.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-5 px-3 text-center text-[#716B60]">
                    {allBodies.length === 0
                      ? 'Loading planetary frame positions...'
                      : 'All nine planets remain in the same house across Whole-Sign, Sripati, and KP Placidus frames.'}
                  </td>
                </tr>
              ) : (
                visibleBodies.map((row) => (
                  <tr
                    key={row.planet}
                    onClick={() => onInspectEntity(row.entityRef)}
                    className={`cursor-pointer transition-colors ${
                      row.anyShift ? 'bg-[#B8965A]/[0.06] hover:bg-[#B8965A]/12' : 'hover:bg-[#FAF7F2]'
                    }`}
                  >
                    <td className="ci-cq-sticky-col py-2.5 pl-3 pr-3 font-bold text-[#302E29] whitespace-nowrap">
                      {GRAHA_SYMBOLS[row.planet] || ''} {row.planet}
                    </td>
                    <td className="py-2.5 px-3 ci-num tabular-nums text-[#5C5449]">
                      {formatShortSign(row.sign)} · {row.dms}
                    </td>
                    <td className="py-2.5 px-3 text-right ci-num tabular-nums">
                      {row.edgeDist !== null ? (
                        <span className={row.edgeDist < 2.5 ? 'text-[#9E4438] font-semibold' : 'text-[#716B60]'}>
                          {row.edgeDist.toFixed(1)}°
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-center ci-num tabular-nums">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (row.d1House) openHouseExplorer(row.d1House);
                        }}
                        className={`rounded-md px-2 py-0.5 cursor-pointer ${
                          effectiveHouseFrame === 'whole_sign'
                            ? 'bg-gradient-to-b from-[#D8CBB3] to-[#CFC0A5] border border-[#8B7355]/35 text-[#2F2A22] font-bold'
                            : 'bg-[#EBE5DA] text-[#302E29] font-bold'
                        }`}
                      >
                        H{row.d1House ?? '—'}
                      </button>
                    </td>
                    <td className="py-2.5 px-3 text-center ci-num tabular-nums">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (row.sripatiHouse) openHouseExplorer(row.sripatiHouse);
                        }}
                        className={`rounded-md px-2 py-0.5 cursor-pointer ${
                          effectiveHouseFrame === 'sripati'
                            ? 'bg-gradient-to-b from-[#D8CBB3] to-[#CFC0A5] border border-[#8B7355]/35 text-[#2F2A22] font-bold'
                            : row.shiftsSripati
                            ? 'bg-[#C5A357]/25 text-[#7A5E28] font-bold'
                            : 'bg-[#EBE5DA] text-[#302E29] font-bold'
                        }`}
                      >
                        H{row.sripatiHouse ?? '—'}
                      </button>
                    </td>
                    <td className="py-2.5 px-3 text-center ci-num tabular-nums">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (row.kpHouse) openHouseExplorer(row.kpHouse);
                        }}
                        className={`rounded-md px-2 py-0.5 cursor-pointer ${
                          effectiveHouseFrame === 'placidus'
                            ? 'bg-gradient-to-b from-[#D8CBB3] to-[#CFC0A5] border border-[#8B7355]/35 text-[#2F2A22] font-bold'
                            : row.shiftsKp
                            ? 'bg-[#C5A357]/25 text-[#7A5E28] font-bold'
                            : 'bg-[#EBE5DA] text-[#302E29] font-bold'
                        }`}
                      >
                        H{row.kpHouse ?? '—'}
                      </button>
                    </td>
                    <td className="py-2.5 pl-3">
                      {row.anyShift ? (
                        <span className="ci-num tabular-nums text-[11px] font-semibold text-[#8B6D34]">
                          H{row.d1House} →{' '}
                          {[
                            row.shiftsSripati ? `Sripati H${row.sripatiHouse}` : null,
                            row.shiftsKp ? `KP H${row.kpHouse}` : null,
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </span>
                      ) : (
                        <span className="text-[11px] text-[#2D6A4F]">Frame-invariant</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    );
  };

  // Bidirectional Bento: North/South Kundli (House Strength Lens) + 12-House Selector & Snapshot
  const renderInteractiveKundliHouseBento = () => (
    <div className="ci-cq-grid-2-asym gap-4 items-start">
      <AnalyticalKundliPanel
        initialLens="house-strength"
        houseFrame={effectiveHouseFrame}
        targetDate={effectiveTargetDate}
        defaultSelectedHouse={activeHNum}
        onSelectHouse={(hn) => handleSelectHouse(hn)}
        onInspectEntity={onInspectEntity}
        compact
        title="D1 House Strength (SAV & Bhavabala) Map"
      />

      <section className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] ci-cq-card-pad space-y-4 text-xs">
        <AdaptiveSplitHeader
          align="start"
          eyebrow={
            <span className="text-[10.5px] uppercase tracking-wider font-semibold text-[#8B8275]">
              Synced 12-Bhava Selector
            </span>
          }
          title={
            <h3 className="ci-display text-[18px] font-semibold text-[#3D3830]">
              House {activeHNum} · {formatShortSign(activeHouse?.activeFrameSign || activeHouse?.wholeSignName)} — {HOUSE_MEANINGS[activeHNum]?.sanskrit || ''}
            </h3>
          }
          subtitle="Click any house cell or the Kundli to sync strength metrics, inspect lineage, or open House Explorer."
          actions={
            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => onInspectEntity(`house:${activeHNum}`)}
                className="min-h-[34px] inline-flex items-center gap-1 rounded-xl border border-[#DED6C8] bg-[#FAF7F2] px-2.5 py-1 text-[11px] font-bold text-[#3D3830] hover:border-[#B8965A] cursor-pointer"
              >
                <span>Inspect</span>
                <ArrowUpRight className="h-3 w-3 text-[#B8965A]" />
              </button>
              <button
                type="button"
                onClick={() => openHouseExplorer(activeHNum)}
                className="min-h-[34px] inline-flex items-center gap-1 rounded-xl bg-gradient-to-b from-[#554B3E] to-[#4C4337] border border-[#3E372D] px-2.5 py-1 text-[11px] font-bold text-[#FAF7F2] hover:from-[#4C4337] hover:to-[#41392F] cursor-pointer"
              >
                <span>Explorer</span>
                <ArrowUpRight className="h-3 w-3 text-[#C5A357]" />
              </button>
            </div>
          }
          className="border-b border-[#DED6C8]/80 pb-3"
        />

        {/* Compact 12-House Interactive Selector Grid */}
        <div className="ci-cq-grid-12-bhava gap-2">
          {Array.from({ length: 12 }, (_, idx) => idx + 1).map((hn) => {
            const hObj = houses.find((item) => Number(item.houseNumber) === hn);
            const selected = hn === activeHNum;
            const sav = asNum(hObj?.savBindus);
            const hasShift = hObj ? asArr(hObj.shiftedFromWholeSign).length > 0 : false;
            const isLockedOut = isPinnedToHouse && hn !== boundHouse;
            const isPresetFocus = activeMultiHouseFilter?.includes(hn);
            return (
              <button
                key={hn}
                type="button"
                disabled={isLockedOut}
                onClick={() => handleSelectHouse(hn)}
                className={`rounded-2xl border px-3 py-2.5 text-left transition-[background-color,color,border-color] duration-150 space-y-0.5 ${
                  isLockedOut
                    ? 'border-[#DED6C8]/60 bg-[#FAF7F2]/60 text-[#8B8275] opacity-55 cursor-not-allowed'
                    : selected
                    ? 'border-[#3D3830]/25 bg-gradient-to-b from-[#E6DCCB] to-[#DED2BD] text-[#2F2A22] shadow-[inset_0_1px_0_rgba(255,255,255,0.55)] cursor-pointer'
                    : isPresetFocus
                    ? 'border-[#C5A357] bg-[#F1ECE3]/75 text-[#3D3830] hover:border-[#3D3830] cursor-pointer'
                    : 'border-[#3D3830]/12 bg-[#FFFFFF] text-[#3D3830] hover:border-[#C5A357] cursor-pointer'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className={`ci-num tabular-nums text-[11px] font-bold ${selected ? 'text-[#6E5320]' : 'text-[#8B6D34]'}`}>
                    H{hn}
                  </span>
                  <span
                    className={`ci-num tabular-nums text-[10px] font-semibold ${
                      selected
                        ? 'text-[#F4EFE6]/85'
                        : sav !== null && sav >= 28
                        ? 'text-[#2D6A4F]'
                        : sav !== null && sav < 25
                        ? 'text-[#9E4438]'
                        : 'text-[#8B6D34]'
                    }`}
                  >
                    {sav !== null ? `${sav}B` : '—'}
                  </span>
                </div>
                <p
                  className={`text-[11px] font-bold truncate ${
                    selected ? 'text-[#F4EFE6]' : 'text-[#5C5449]'
                  }`}
                >
                  {formatShortSign(hObj?.activeFrameSign || hObj?.wholeSignName)}
                  {hasShift ? ' · Δ' : ''}
                </p>
              </button>
            );
          })}
        </div>

        {/* Focused House Snapshot Metrics */}
        {activeHouse && (
          <div className="ci-cq-grid-2-compact gap-2.5 pt-1 border-t border-[#DED6C8]/70">
            <div className="rounded-2xl bg-[#F7F4EE] p-3">
              <p className="text-[10.5px] text-[#716B60]">Bhavabala / SAV</p>
              <p className="ci-num tabular-nums font-semibold text-[#3D3830] mt-0.5">
                {activeHouse.bhavabalaVirupas != null
                  ? `${Math.round(Number(activeHouse.bhavabalaVirupas))}v`
                  : '—'}{' '}
                · {activeHouse.savBindus != null ? `${String(activeHouse.savBindus)} pt` : '—'}
              </p>
            </div>
            <div className="rounded-2xl bg-[#F7F4EE] p-3">
              <p className="text-[10.5px] text-[#716B60]">Bhavesha &amp; Placed In</p>
              <p className="ci-num tabular-nums font-semibold text-[#3D3830] mt-0.5">
                {String(activeHouse.bhaveshaSubject || '—')} → H
                {String(activeHouse.bhaveshaPlacedInHouse ?? '—')}
                {activeLordRatio !== null ? ` (${activeLordRatio.toFixed(2)}×)` : ''}
              </p>
            </div>
            <div className="rounded-2xl bg-[#F7F4EE] p-3">
              <p className="text-[10.5px] text-[#716B60]">Occupants &amp; Aspects</p>
              <p className="font-medium text-[#3D3830] mt-0.5 truncate">
                {asArr<string>(activeHouse.activeOccupants).join(', ') || 'Empty'} ·{' '}
                {activeAspecting.length} asp
              </p>
            </div>
            <div className="rounded-2xl bg-[#F7F4EE] p-3">
              <p className="text-[10.5px] text-[#716B60]">KP Cusp Sub-Lord</p>
              <p className="font-semibold text-[#8B6D34] mt-0.5">
                {String(activeCusp.kpSubLord || '—')}
              </p>
            </div>
          </div>
        )}
      </section>
    </div>
  );

  const panelContextBanner = panelContext ? (
    <PanelContextBar
      panelContext={panelContext}
      currentEntityRef={`house:${activeHNum}`}
      currentEntityLabel={`House ${activeHNum}`}
      isExploredAway={Boolean(
        (boundHouse && activeHNum !== boundHouse) ||
          (!boundHouse && filterSingleHouse && activeHNum !== filterSingleHouse)
      )}
      onResetToBound={
        boundHouse || filterSingleHouse
          ? () => setSelectedHouseNum(boundHouse ?? filterSingleHouse ?? 1)
          : undefined
      }
      filterSummary={panelFilterSummary}
      filterCleared={filterCleared}
      onShowAll={hasScopedHouseFilter && !filterCleared ? () => setFilterCleared(true) : undefined}
      onReapplyFilter={
        filterCleared && (filterMultiHouses.length > 0 || boundPlanet || filterSingleHouse)
          ? () => setFilterCleared(false)
          : undefined
      }
    />
  ) : null;

  // ── TAB 1: HOUSE STRENGTH (Kundli + Peak/Trough Summary + 12-House Matrix & Charts) ──
  if (activeDestId === 'house-overview') {
    const savRanked = [...(activeMultiHouseFilter ? filteredHouses : houses)].sort(
      (a, b) => (asNum(b.savBindus) ?? -1) - (asNum(a.savBindus) ?? -1)
    );
    const bhavabalaRanked = [...(activeMultiHouseFilter ? filteredHouses : houses)].sort(
      (a, b) => (asNum(b.bhavabalaVirupas) ?? -1) - (asNum(a.bhavabalaVirupas) ?? -1)
    );
    const peakSavHouse = savRanked[0] ?? null;
    const troughSavHouse = savRanked[savRanked.length - 1] ?? null;
    const peakBhavaHouse = bhavabalaRanked[0] ?? null;

    const rankedItems: RankedBenchmarkItem[] = savRanked.map((h) => {
      const hn = Number(h.houseNumber);
      const sav = asNum(h.savBindus) ?? 0;
      const bb = asNum(h.bhavabalaVirupas);
      const lord = String(h.bhaveshaSubject || '—');
      const lordRatio = getLordCapacityRatio(h);
      const sups = asArr<string>(h.supportingChannels).length;
      const cons = asArr<string>(h.constrainingChannels).length;
      return {
        id: `h-${hn}`,
        entityRef: `house:${hn}`,
        label: `H${hn} · ${formatShortSign(h.activeFrameSign || h.wholeSignName)}`,
        subtitle: `${HOUSE_MEANINGS[hn]?.theme || `House ${hn}`} · Lord ${lord}${
          lordRatio !== null ? ` (${lordRatio.toFixed(2)}×)` : ''
        }`,
        value: sav,
        formattedValue: `${sav} B`,
        secondaryMetric: bb !== null ? `${Math.round(bb)} v` : undefined,
        polarity:
          sav >= 28 && sups >= cons
            ? 'support'
            : sav < 25 || cons > sups
            ? 'constraint'
            : 'mixed',
      };
    });

    const heatCols = [
      { key: 'sav', label: 'SAV / 40' },
      { key: 'bhavabala', label: 'Bhavabala' },
      { key: 'sup', label: '+Support' },
      { key: 'con', label: '−Constraint' },
      { key: 'aspects', label: 'Aspects' },
    ];
    const heatRows = houses.map((h) => ({
      key: String(h.houseNumber),
      label: `H${String(h.houseNumber)} · ${formatShortSign(h.activeFrameSign || h.wholeSignName)}`,
    }));
    const heatCells: HeatMatrixCell[] = houses.flatMap((h) => {
      const hn = Number(h.houseNumber);
      const hnStr = String(hn);
      const ref = `house:${hnStr}`;
      const bb = asNum(h.bhavabalaVirupas);
      const sav = asNum(h.savBindus);
      const sup = asArr(h.supportingChannels).length;
      const con = asArr(h.constrainingChannels).length;
      const aspCnt = (aspectLoadByHouse.get(hn) || []).length;
      return [
        {
          rowKey: hnStr,
          colKey: 'sav',
          value: sav !== null ? Math.min(1, sav / 40) : null,
          displayValue: sav !== null ? `${sav}` : undefined,
          polarity: 'support' as const,
          entityRef: ref,
        },
        {
          rowKey: hnStr,
          colKey: 'bhavabala',
          value: bb !== null ? Math.min(1, bb / 600) : null,
          displayValue: bb !== null ? `${Math.round(bb)}` : undefined,
          polarity: 'support' as const,
          entityRef: ref,
        },
        {
          rowKey: hnStr,
          colKey: 'sup',
          value: Math.min(1, sup / 4),
          displayValue: `${sup}`,
          polarity: 'support' as const,
          entityRef: ref,
        },
        {
          rowKey: hnStr,
          colKey: 'con',
          value: Math.min(1, con / 4),
          displayValue: `${con}`,
          polarity: 'constraint' as const,
          entityRef: ref,
        },
        {
          rowKey: hnStr,
          colKey: 'aspects',
          value: Math.min(1, aspCnt / 4),
          displayValue: `${aspCnt}`,
          polarity: 'neutral' as const,
          entityRef: ref,
        },
      ];
    });

    const scatterPoints: ScatterPoint[] = houses.map((h) => {
      const hn = Number(h.houseNumber);
      const bb = asNum(h.bhavabalaVirupas);
      const sav = asNum(h.savBindus);
      const sup = asArr(h.supportingChannels).length;
      const con = asArr(h.constrainingChannels).length;
      return {
        id: `h-${hn}`,
        label: `House ${hn} (${formatShortSign(h.wholeSignName)})`,
        shortLabel: `H${hn}`,
        entityRef: `house:${hn}`,
        x: sav !== null ? Math.min(1, sav / 42) : null,
        y: bb !== null ? Math.min(1, bb / 620) : null,
        tone: sup > con ? 'support' : con > sup ? 'constraint' : 'mixed',
        categoryLabel: HOUSE_MEANINGS[hn]?.sanskrit,
      };
    });

    return (
      <div className="ci-cq min-w-0 space-y-5">
        {quickNav}
        {frameBar}
        {panelContextBanner}

        {/* Synced North/South House Strength Kundli + 12-House Selector Bento */}
        {renderInteractiveKundliHouseBento()}

        {/* Peak vs Trough SAV & Bhavabala Summary Strip */}
        {(peakSavHouse || troughSavHouse || peakBhavaHouse) && (
          <div className="ci-cq-grid-3 gap-3 text-xs">
            {peakSavHouse && (
              <div className="rounded-2xl border border-[#2D6A4F]/25 bg-[#FDFBF7] p-3.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#2D6A4F] block">
                    Peak SAV Concentration
                  </span>
                  <span className="ci-num font-bold text-[#3D3830]">
                    H{String(peakSavHouse.houseNumber)} · {String(peakSavHouse.savBindus ?? '—')} Bindus
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => openHouseExplorer(Number(peakSavHouse.houseNumber))}
                  className="rounded-lg border border-[#DED6C8] bg-[#FAF7F2] px-2.5 py-1 text-[11px] font-bold text-[#2D6A4F] hover:border-[#2D6A4F] cursor-pointer shrink-0"
                >
                  Explorer ↗
                </button>
              </div>
            )}
            {troughSavHouse && (
              <div className="rounded-2xl border border-[#9E4438]/25 bg-[#FDFBF7] p-3.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#9E4438] block">
                    Leanest SAV Baseline
                  </span>
                  <span className="ci-num font-bold text-[#3D3830]">
                    H{String(troughSavHouse.houseNumber)} · {String(troughSavHouse.savBindus ?? '—')} Bindus
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => openHouseExplorer(Number(troughSavHouse.houseNumber))}
                  className="rounded-lg border border-[#DED6C8] bg-[#FAF7F2] px-2.5 py-1 text-[11px] font-bold text-[#9E4438] hover:border-[#9E4438] cursor-pointer shrink-0"
                >
                  Explorer ↗
                </button>
              </div>
            )}
            {peakBhavaHouse && (
              <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-3.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#8B6D34] block">
                    Highest Bhavabala
                  </span>
                  <span className="ci-num font-bold text-[#3D3830]">
                    H{String(peakBhavaHouse.houseNumber)} ·{' '}
                    {peakBhavaHouse.bhavabalaVirupas != null
                      ? `${Math.round(Number(peakBhavaHouse.bhavabalaVirupas))} v`
                      : '—'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateView('houses', 'house-lord-analysis')}
                  className="rounded-lg border border-[#DED6C8] bg-[#FAF7F2] px-2.5 py-1 text-[11px] font-bold text-[#8B6D34] hover:border-[#B8965A] cursor-pointer shrink-0"
                >
                  Frame Shifts →
                </button>
              </div>
            )}
          </div>
        )}

        {/* Comparative Sub-Lens & Filters */}
        <div className="ci-cq-split-header rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] px-3.5 py-2.5 text-xs">
          <div className="ci-cq-split-header-main min-w-0">
            <ModuleTabBar
              size="sm"
              variant="oat-bar"
              shape="pill"
              ariaLabel="House comparison views"
              activeId={overviewViewMode}
              onChange={(id) => setOverviewViewMode(id as typeof overviewViewMode)}
              items={[
                { id: 'benchmark', label: '12-House Matrix & SAV' },
                { id: 'scatter', label: 'SAV vs Bhavabala & Heat' },
              ]}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {shiftedHouseCount > 0 && (
              <button
                type="button"
                onClick={() => setFrameShiftOnly((p) => !p)}
                className={`min-h-[36px] rounded-xl px-3 py-1.5 cursor-pointer ${
                  frameShiftOnly
                    ? 'bg-[#8B6D34] text-[#FAF7F2] font-extrabold'
                    : 'border border-[#DED6C8] bg-[#FAF7F2] text-[#5C5449] hover:border-[#B8965A] font-bold'
                }`}
              >
                {frameShiftOnly ? 'Shifted Houses Only' : `Frame-Shifted (${shiftedHouseCount})`}
              </button>
            )}
            <button
              type="button"
              onClick={() => setWatchpointsOnly((p) => !p)}
              className={`min-h-[36px] rounded-xl px-3 py-1.5 cursor-pointer ${
                watchpointsOnly
                  ? 'bg-[#9E4438] text-[#FAF7F2] font-extrabold'
                  : 'border border-[#DED6C8] bg-[#FAF7F2] text-[#5C5449] hover:border-[#B8965A] font-bold'
              }`}
            >
              {watchpointsOnly ? 'Watchpoints Only' : 'Dusthana & Watchpoints'}
            </button>
          </div>
        </div>

        {/* 12-House Comparative SAV Benchmark Strip + Sortable Analytical Matrix */}
        {overviewViewMode === 'benchmark' && (
          <>
            <section className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] ci-cq-card-pad">
              <RankedBenchmarkStrip
                title="Twelve Houses Ranked by Sarvashtakavarga (SAV Bindus)"
                subtitle="28 Bindus marks balanced natal house capacity; click any house bar to inspect lineage or jump to House Explorer."
                items={rankedItems}
                threshold={{ value: 28, label: '28 Bindus SAV' }}
                maxScale={44}
                comparedEntityRefs={comparedEntities}
                onToggleCompare={toggleComparedEntity}
                onInspectEntity={(ref) => {
                  const hn = Number(ref.replace('house:', ''));
                  if (Number.isFinite(hn) && hn >= 1 && hn <= 12) {
                    handleSelectHouse(hn);
                  }
                  onInspectEntity(ref);
                }}
                headerAction={
                  <button
                    type="button"
                    onClick={() => openHouseExplorer(activeHNum)}
                    className="text-xs font-bold text-[#8B6D34] hover:text-[#3D3830] cursor-pointer shrink-0"
                  >
                    Explore H{activeHNum} →
                  </button>
                }
              />
            </section>

            <AnalyticalDataGrid
              rows={filteredHouses}
              columns={matrixColumns}
              getRowKey={(h) => String(h.houseNumber)}
              onRowClick={(h) => {
                const hn = Number(h.houseNumber);
                handleSelectHouse(hn);
                onInspectEntity(`house:${hn}`);
              }}
              caption="12-House Comparative Matrix — Click any Bhava row to inspect its lineage, or click Explorer ↗ to examine channels & mitigations."
            />
          </>
        )}

        {overviewViewMode === 'scatter' && (
          <div className="space-y-5">
            <CapacityIntegrityScatterplot
              title="Twelve Houses: SAV Bindu Density vs. Bhavabala Strength"
              subtitle="Two independent strength scales plotted side-by-side without averaging into a single score"
              points={scatterPoints}
              comparedEntityRefs={comparedEntities}
              xLabel="Sarvashtakavarga Bindus (Normalized / 42)"
              yLabel="Bhavabala Virupas (Normalized / 620)"
              xThreshold={0.62}
              yThreshold={0.65}
              onSelectEntity={(ref) => {
                const hn = Number(ref.replace('house:', ''));
                if (Number.isFinite(hn) && hn >= 1 && hn <= 12) {
                  handleSelectHouse(hn);
                }
                onInspectEntity(ref);
              }}
            />

            <DiscreteHeatMatrix
              appearance="tactical"
              title="Twelve Bhavas — SAV Bindus, Bhavabala, Channels & Aspect Load"
              subtitle="Click any Bhava cell to inspect its evidence"
              rowHeaders={heatRows}
              colHeaders={heatCols}
              cells={heatCells}
              maxValue={1}
              cornerLabel="Bhava"
              onCellClick={(cell) => {
                const hn = Number(String(cell.rowKey));
                if (Number.isFinite(hn) && hn >= 1 && hn <= 12) {
                  handleSelectHouse(hn);
                  onInspectEntity(`house:${hn}`);
                }
              }}
            />
          </div>
        )}
      </div>
    );
  }

  // ── TAB 2: HOUSE LORDS & FRAMES (Bhavesha Table + Frame-Shift Detector + Delivery Channels) ──
  if (activeDestId === 'house-lord-analysis') {
    const lordCols: AnalyticalGridColumn<AnyRec>[] = [
      matrixColumns[0],
      matrixColumns[3],
      {
        key: 'lordPlacement',
        label: 'Bhavesha Placed In',
        sortValue: (h) => Number(h.bhaveshaPlacedInHouse ?? 0),
        render: (h) =>
          h.bhaveshaPlacedInHouse != null ? (
            <span className="ci-num tabular-nums text-[#302E29]">
              H{String(h.bhaveshaPlacedInHouse)} ({HOUSE_MEANINGS[Number(h.bhaveshaPlacedInHouse)]?.sanskrit || ''})
            </span>
          ) : (
            <BlockedCellValue />
          ),
      },
      {
        key: 'delivery',
        label: 'Delivery Channels',
        render: (h) => {
          const sup = asArr<string>(h.supportingChannels).length;
          const con = asArr<string>(h.constrainingChannels).length;
          return (
            <span className="ci-num text-[11px] whitespace-nowrap">
              <span className="text-[#2D6A4F] font-semibold">+{sup}</span>
              {' / '}
              <span className="text-[#9E4438] font-semibold">−{con}</span>{' '}
              <span className="text-[#716B60] capitalize">
                · {humanize(h.deliverabilityStatus || h.orientation || 'evaluated')}
              </span>
            </span>
          );
        },
      },
      matrixColumns[5],
      {
        key: 'connected',
        label: 'Connected Houses',
        render: (h) => {
          const conns = asArr<number>(h.connectedHouseNumbers);
          return conns.length > 0 ? conns.map((n) => `H${n}`).join(', ') : '—';
        },
      },
      matrixColumns[7],
    ];

    const lordRows = activeLordPlanetFilter
      ? houses.filter(
          (h) =>
            String(h.bhaveshaSubject || '') === activeLordPlanetFilter ||
            asArr<string>(h.activeOccupants).includes(activeLordPlanetFilter)
        )
      : activeMultiHouseFilter
      ? houses.filter((h) => activeMultiHouseFilter.includes(Number(h.houseNumber)))
      : houses;
    const effectiveLordRows = lordRows.length > 0 ? lordRows : houses;

    return (
      <div className="ci-cq min-w-0 space-y-5">
        {quickNav}
        {frameBar}
        {panelContextBanner}

        <ComparativeMatrixArchetype
          metadata={[
            { label: 'Houses', value: `${effectiveLordRows.length}/${houses.length}`, mono: true },
            { label: 'Active Frame', value: humanize(effectiveHouseFrame) },
            {
              label: 'Frame Shifts',
              value: String(Math.max(shiftedHouseCount, shiftedBodiesCount)),
              mono: true,
              tone: shiftedBodiesCount > 0 ? 'mixed' : 'support',
            },
          ]}
        >
          <AnalyticalDataGrid
            rows={effectiveLordRows}
            columns={lordCols}
            getRowKey={(h) => String(h.houseNumber)}
            onRowClick={(h) => {
              handleSelectHouse(Number(h.houseNumber));
              if (h.bhaveshaSubject) {
                onInspectEntity(`planet:${String(h.bhaveshaSubject)}`);
              } else {
                onInspectEntity(`house:${String(h.houseNumber)}`);
              }
            }}
            caption="Click any row to inspect that house lord's planetary lineage, or click Explorer ↗ for full house delivery details."
          />
        </ComparativeMatrixArchetype>

        {renderFrameShiftExplorer()}

        {/* Delivery Channels Summary across Houses */}
        <section className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] ci-cq-card-pad space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
                House Delivery Channel Balance
              </h3>
              <p className="text-[11px] text-[#716B60]">
                Supporting vs. constraining pathways per house under the {humanize(effectiveHouseFrame)} frame
              </p>
            </div>
            <button
              type="button"
              onClick={() => openHouseExplorer(activeHNum)}
              className="text-xs font-bold text-[#8B6D34] hover:text-[#302E29] cursor-pointer"
            >
              Open H{activeHNum} Explorer →
            </button>
          </div>
          <div className="ci-cq-grid-4 gap-2.5">
            {effectiveLordRows.map((h) => {
              const hn = Number(h.houseNumber);
              const sup = asArr<string>(h.supportingChannels).length;
              const con = asArr<string>(h.constrainingChannels).length;
              return (
                <button
                  key={hn}
                  type="button"
                  onClick={() => openHouseExplorer(hn)}
                  className="rounded-2xl border border-[#DED6C8] bg-[#FAF7F2] p-3 text-left hover:border-[#B8965A] transition-colors cursor-pointer space-y-1"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="ci-num font-bold text-[#302E29]">
                      H{hn} · {formatShortSign(h.activeFrameSign || h.wholeSignName)}
                    </span>
                    <span className="ci-num text-[11px] font-semibold">
                      <span className="text-[#2D6A4F]">+{sup}</span>/
                      <span className="text-[#9E4438]">−{con}</span>
                    </span>
                  </div>
                  <p className="text-[11px] text-[#716B60] truncate">
                    Lord: {String(h.bhaveshaSubject || '—')} → H{String(h.bhaveshaPlacedInHouse ?? '—')}
                  </p>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    );
  }

  // ── TAB 3: HOUSE EXPLORER (Dedicated Single-House Workspace) ─────────────────
  return (
    <div className="ci-cq min-w-0 space-y-5">
      {quickNav}
      {frameBar}
      {panelContextBanner}
      <EntityExplorerArchetype>
        <div className="space-y-4">
          {renderHouseExplorerCard()}

          <BentoAccordion
            title={`D1 House Strength Kundli Map · Focused on H${activeHNum}`}
            subtitle="Toggle interactive Rashi / Bhava strength chart"
            icon={Compass}
            defaultOpen={false}
          >
            {renderInteractiveKundliHouseBento()}
          </BentoAccordion>

          <div className="ci-cq-split-header rounded-2xl border border-[#DED6C8] bg-[#EBE5DA]/55 px-4 py-3 text-xs text-[#5C5449]">
            <span className="ci-cq-split-header-main inline-flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-[#B8965A] shrink-0" />
              <span>Compare all 12 houses side-by-side by SAV, Bhavabala, Lord Capacity, and Frame Shifts.</span>
            </span>
            <div className="ci-cq-split-header-actions flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigateView('houses', 'house-overview')}
                className="font-bold text-[#302E29] hover:text-[#B8965A] cursor-pointer whitespace-nowrap"
              >
                House Strength →
              </button>
              <button
                type="button"
                onClick={() => onNavigateView('houses', 'house-lord-analysis')}
                className="font-bold text-[#8B6D34] hover:text-[#302E29] cursor-pointer whitespace-nowrap"
              >
                House Lords &amp; Frames →
              </button>
            </div>
          </div>
        </div>
      </EntityExplorerArchetype>
    </div>
  );
};

export default HouseIntelligenceWorkspace;
