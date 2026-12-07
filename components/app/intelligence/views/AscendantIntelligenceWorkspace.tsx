import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Compass, Layers, Network, ShieldAlert, ShieldCheck } from 'lucide-react';
import AnalyticalKundliPanel from '../AnalyticalKundliPanel';
import AvailabilityStateBadge from '../AvailabilityStateBadge';
import DependencyFlowView, {
  type DependencyFlowEdge,
  type DependencyFlowNode,
} from '../DependencyFlowView';
import DualChannelComparator from '../DualChannelComparator';
import { useIntelligence } from '../IntelligenceContext';
import { LabAscendantOverlayStrip } from '../lab/LabComparisonColumn';
import MultiaxisRadarChart, {
  type RadarAxisDef,
  type RadarEntitySeries,
} from '../MultiaxisRadarChart';
import { AdaptiveSplitHeader } from '../ui/AdaptiveSplitHeader';
import { BentoAccordion } from '../ui/BentoAccordion';
import { SlidingSegmentedControl } from '../ui/SlidingSegmentedControl';
import VectorAxisStrip, { type VectorAxisItem } from '../VectorAxisStrip';
import { AHI_AXIS_META } from '../canonicalAxes';
import {
  formatFingerprintBadge,
  formatTrustCeiling,
  humanizeCopyText,
} from '../humanizeIntelligence';
import {
  formatShortSign,
  type ChartIntelligenceHouseFrame,
  type ChartIntelligencePillarId,
  type ChartIntelligenceViewId,
  type IntelligenceViewDef,
  type PanelRenderContext,
} from '../intelligenceTypes';
import {
  asArr,
  asNum,
  asRec,
  boundHouseFromRef,
  boundPlanetFromRef,
  CategoryQuickTabs,
  getFoundationsTabs,
  getSignMeta,
  GRAHA_SYMBOLS,
  humanize,
  InlineHouseFrameControl,
  JyotishTerm,
  PanelContextBar,
  type AnyRec,
} from './sharedHelpers';

export interface AscendantIntelligenceWorkspaceProps {
  destination?: IntelligenceViewDef;
  data: AnyRec;
  houseFrame: ChartIntelligenceHouseFrame;
  isLabMode?: boolean;
  panelContext?: PanelRenderContext;
  onInspectEntity: (ref: string) => void;
  onNavigateView: (pillar: ChartIntelligencePillarId, view: ChartIntelligenceViewId) => void;
}

export const AscendantIntelligenceWorkspace: React.FC<AscendantIntelligenceWorkspaceProps> = ({
  destination,
  data,
  houseFrame,
  isLabMode,
  panelContext,
  onInspectEntity,
  onNavigateView,
}) => {
  const activeDestId = destination?.id || 'ascendant-profile';
  const { activeProfileId, targetDate, getCachedSlice, loadSlice } = useIntelligence();
  const effectiveHouseFrame = panelContext?.effectiveHouseFrame ?? houseFrame;
  const effectiveTargetDate = panelContext?.effectiveTargetDate ?? targetDate;
  const sliceOpts = useMemo(
    () => ({ houseFrame: effectiveHouseFrame, targetDate: effectiveTargetDate }),
    [effectiveHouseFrame, effectiveTargetDate]
  );

  const boundPlanet = boundPlanetFromRef(panelContext?.boundEntityRef);
  const boundHouse = boundHouseFromRef(panelContext?.boundEntityRef);
  const resolvedBoundPillar =
    boundHouse && [1, 4, 5, 7, 9, 10].includes(boundHouse) ? boundHouse : null;
  const resolvedBoundTriad: 'udaya' | 'chandra' | 'surya' | null =
    boundPlanet === 'Sun'
      ? 'surya'
      : boundPlanet === 'Moon'
      ? 'chandra'
      : boundHouse === 1 || panelContext?.boundEntityRef === 'ascendant:Ascendant'
      ? 'udaya'
      : null;

  const [selectedPillarHouse, setSelectedPillarHouse] = useState<number>(
    () => resolvedBoundPillar ?? 1
  );
  const [selectedAhiAxisId, setSelectedAhiAxisId] = useState<string>('AH-D01');
  const [activeTriadRef, setActiveTriadRef] = useState<'udaya' | 'chandra' | 'surya'>(
    () => resolvedBoundTriad ?? 'udaya'
  );

  const bindingSyncKey = `${activeProfileId || ''}|${effectiveTargetDate}|${effectiveHouseFrame}|${panelContext?.panelId || ''}|${resolvedBoundPillar ?? ''}|${resolvedBoundTriad ?? ''}`;
  useEffect(() => {
    if (resolvedBoundPillar !== null) {
      setSelectedPillarHouse(resolvedBoundPillar);
    }
    if (resolvedBoundTriad !== null) {
      setActiveTriadRef(resolvedBoundTriad);
    }
  }, [bindingSyncKey, resolvedBoundPillar, resolvedBoundTriad]);

  const isPinned = Boolean(panelContext?.isEntityPinned && panelContext?.boundEntityRef);
  const selectPillarHouseGuarded = (hNum: number) => {
    if (isPinned && resolvedBoundPillar !== null && hNum !== resolvedBoundPillar) return;
    setSelectedPillarHouse(hNum);
  };
  const selectTriadGuarded = (triadKey: 'udaya' | 'chandra' | 'surya') => {
    if (isPinned && resolvedBoundTriad !== null && triadKey !== resolvedBoundTriad) return;
    setActiveTriadRef(triadKey);
  };

  const panelContextBar = (
    <PanelContextBar
      panelContext={panelContext}
      currentEntityRef={
        activeDestId === 'sun-moon-ascendant-comparison'
          ? activeTriadRef === 'surya'
            ? 'planet:Sun'
            : activeTriadRef === 'chandra'
            ? 'planet:Moon'
            : 'ascendant:Ascendant'
          : resolvedBoundPillar !== null
          ? `house:${selectedPillarHouse}`
          : undefined
      }
      onResetToBound={() => {
        if (resolvedBoundPillar !== null) setSelectedPillarHouse(resolvedBoundPillar);
        if (resolvedBoundTriad !== null) setActiveTriadRef(resolvedBoundTriad);
      }}
    />
  );

  const needsAscSlice = activeDestId === 'sun-moon-ascendant-comparison';
  const needsPlanetsSlice =
    activeDestId === 'ascendant-profile' ||
    activeDestId === 'ascendant-health' ||
    activeDestId === 'lagnesh-analysis' ||
    activeDestId === 'sun-moon-ascendant-comparison';
  const needsOverviewSlice =
    activeDestId === 'ascendant-profile' || activeDestId === 'sun-moon-ascendant-comparison';
  const needsStructuralSlice =
    activeDestId === 'ascendant-profile' || activeDestId === 'kendra-trikona-architecture';

  useEffect(() => {
    if (needsAscSlice && !getCachedSlice('ascendant', sliceOpts)) {
      void loadSlice('ascendant', false, sliceOpts);
    }
    if (needsPlanetsSlice && !getCachedSlice('planets', sliceOpts)) {
      void loadSlice('planets', false, sliceOpts);
    }
    if (needsOverviewSlice && !getCachedSlice('overview', sliceOpts)) {
      void loadSlice('overview', false, sliceOpts);
    }
    if (needsStructuralSlice && !getCachedSlice('structural', sliceOpts)) {
      void loadSlice('structural', false, sliceOpts);
    }
  }, [
    getCachedSlice,
    loadSlice,
    needsAscSlice,
    needsOverviewSlice,
    needsPlanetsSlice,
    needsStructuralSlice,
    sliceOpts,
  ]);

  const cachedAsc = needsAscSlice ? getCachedSlice('ascendant', sliceOpts) : null;
  const ascData = needsAscSlice ? asRec(cachedAsc?.data) : data;
  const planetsData = asRec(getCachedSlice('planets', sliceOpts)?.data);
  const classicalPlanets = asArr(planetsData.classicalPlanets);
  const lunarNodes = asArr(planetsData.lunarNodes);
  const allChartBodies = useMemo(
    () => [...classicalPlanets, ...lunarNodes],
    [classicalPlanets, lunarNodes]
  );
  const overviewData = asRec(getCachedSlice('overview', sliceOpts)?.data);
  const structuralData = asRec(getCachedSlice('structural', sliceOpts)?.data);

  // Extract Ascendant slice fields cleanly
  const ascRec = asRec(ascData.ascendant);
  const overviewAnchors = asRec(
    Object.keys(asRec(data.anchors)).length > 0 ? data.anchors : overviewData.anchors
  );
  const ascSign = String(
    ascRec.sign || asRec(overviewAnchors.ascendant).sign || '—'
  );
  const ascDms = String(
    ascRec.dms || asRec(overviewAnchors.ascendant).dms || '—'
  );
  const ascNakshatra = String(
    ascRec.nakshatra || asRec(overviewAnchors.ascendant).nakshatra || '—'
  );
  const ascPada = ascRec.pada ?? asRec(overviewAnchors.ascendant).pada ?? '—';
  const ascSubLord = String(ascRec.subLord || '—');
  const ascNakshatraLord = String(ascRec.nakshatraLord || '—');
  const lagneshName = String(
    ascData.lagneshPlanet || asRec(overviewAnchors.ascendant).lagnesh || '—'
  );

  const ahiVectorRaw = asArr(ascData.ahiVector);
  const ahiAxes: VectorAxisItem[] = useMemo(
    () =>
      ahiVectorRaw.map((slot) => {
        const dimId = String(slot.dimensionId || slot.symbol);
        const meta = AHI_AXIS_META[dimId];
        return {
          id: dimId,
          label: meta?.label || String(slot.symbol || slot.dimensionKey || dimId),
          value: typeof slot.scalarValue === 'number' ? slot.scalarValue : null,
          displayValue: typeof slot.displayValue === 'string' ? slot.displayValue : null,
          state: (slot.measurementState as VectorAxisItem['state']) || 'measured',
          trustCeiling: String(slot.trustCeiling || 'usable'),
          polarity: meta?.polarity || 'support',
          detail: meta?.desc,
          entityRef: 'ascendant:Ascendant',
        };
      }),
    [ahiVectorRaw]
  );

  const posCondition = asRec(ascData.positionalCondition);
  const boundaryDistances = asArr(posCondition.boundaryDistances);
  const lagneshCond = asRec(ascData.lagneshCondition);
  const q02LagneshRef = asRec(lagneshCond.q02LagneshProfileRef);
  const lagneshCtx = asRec(lagneshCond.structuralContext);
  const lagneshClasses = asArr<string>(lagneshCond.lagneshConditionClassifications);

  const h1Cond = asRec(ascData.firstHouseStructuralCondition);
  const h1Bhavabala = asRec(h1Cond.bhavabala);
  const h1Ashtakavarga = asRec(h1Cond.ashtakavarga);
  const h1FrameSep = asRec(h1Cond.frameSeparation);
  const h1Occupants = asArr(h1Cond.occupants);
  const h1Aspects = asArr(h1Cond.aspects);

  const alignment = asRec(ascData.ascendantLagneshAlignment);
  const alignmentPathways = asArr(alignment.alignmentPathways);
  const directSupports = asArr<string>(alignment.directSupportMechanisms);
  const indirectSupports = asArr<string>(alignment.indirectSupportMechanisms);
  const qualifiedConstraints = asArr<string>(alignment.qualifiedConstraints);

  const kendraNet = asRec(ascData.kendraNetwork);
  const trikonaNet = asRec(ascData.trikonaNetwork);
  const kendraHouses = asArr(
    Array.isArray(ascData.kendraNetwork) ? ascData.kendraNetwork : kendraNet.kendraHouses
  );
  const trikonaHouses = asArr(
    Array.isArray(ascData.trikonaNetwork) ? ascData.trikonaNetwork : trikonaNet.trikonaHouses
  );
  const ktInterconnections = asRec(kendraNet.kendraTrikonaInterconnections);
  const netSummary = asRec(kendraNet.networkProfileSummary);

  const foundationalFps = asRec(ascData.foundationalFingerprints);
  const fpEntries = asArr(foundationalFps.entries);
  const activeFpIds = asArr<string>(
    foundationalFps.activePropositionIds ?? ascData.activeFingerprintIds
  );

  const labAsc = isLabMode ? asRec(ascData.labOverlay) : null;
  const signMeta = getSignMeta(ascSign);

  // Derive Angularity, Hemisphere & Sect structure from structural slice (or fallback from planets)
  const structureSummary = useMemo(() => {
    const sp = asRec(structuralData.chartStructureProfile);
    const ang = asRec(sp.angularity);
    const hemi = asRec(sp.hemispheres);
    const sect = asRec(sp.sect);

    const hasProjected = Object.keys(ang).length > 0 && Object.keys(hemi).length > 0;
    if (hasProjected) {
      const k = asRec(ang.kendra);
      const p = asRec(ang.panapara);
      const a = asRec(ang.apoklima);
      const e = asRec(hemi.easternH10ToH3);
      const w = asRec(hemi.westernH4ToH9);
      const lo = asRec(hemi.lowerHorizonH1ToH6);
      const up = asRec(hemi.upperHorizonH7ToH12);
      return {
        kendra: { count: Number(k.count ?? 0), planets: asArr<string>(k.planets) },
        panapara: { count: Number(p.count ?? 0), planets: asArr<string>(p.planets) },
        apoklima: { count: Number(a.count ?? 0), planets: asArr<string>(a.planets) },
        eastern: { count: Number(e.count ?? 0), planets: asArr<string>(e.planets) },
        western: { count: Number(w.count ?? 0), planets: asArr<string>(w.planets) },
        lower: { count: Number(lo.count ?? 0), planets: asArr<string>(lo.planets) },
        upper: { count: Number(up.count ?? 0), planets: asArr<string>(up.planets) },
        chartSect: String(sect.chartSect || 'indeterminate'),
        sunHouse: asNum(sect.sunHouse),
        diurnalPlanets: asArr<string>(sect.diurnalPlanets),
        nocturnalPlanets: asArr<string>(sect.nocturnalPlanets),
      };
    }

    const kendraPlanets: string[] = [];
    const panaparaPlanets: string[] = [];
    const apoklimaPlanets: string[] = [];
    const easternPlanets: string[] = [];
    const westernPlanets: string[] = [];
    const lowerPlanets: string[] = [];
    const upperPlanets: string[] = [];
    let sunH: number | null = null;

    for (const pl of allChartBodies) {
      const name = String(pl.planet || '');
      const pos = asRec(pl.positions);
      const h = asNum(pos.d1House ?? pos.activeFrameHouse);
      if (!name || h === null) continue;
      if (name === 'Sun') sunH = h;
      if ([1, 4, 7, 10].includes(h)) kendraPlanets.push(name);
      else if ([2, 5, 8, 11].includes(h)) panaparaPlanets.push(name);
      else apoklimaPlanets.push(name);

      if (h >= 10 || h <= 3) easternPlanets.push(name);
      else westernPlanets.push(name);

      if (h >= 1 && h <= 6) lowerPlanets.push(name);
      else upperPlanets.push(name);
    }

    return {
      kendra: { count: kendraPlanets.length, planets: kendraPlanets },
      panapara: { count: panaparaPlanets.length, planets: panaparaPlanets },
      apoklima: { count: apoklimaPlanets.length, planets: apoklimaPlanets },
      eastern: { count: easternPlanets.length, planets: easternPlanets },
      western: { count: westernPlanets.length, planets: westernPlanets },
      lower: { count: lowerPlanets.length, planets: lowerPlanets },
      upper: { count: upperPlanets.length, planets: upperPlanets },
      chartSect:
        sunH === null ? 'indeterminate' : sunH >= 7 && sunH <= 12 ? 'diurnal' : 'nocturnal',
      sunHouse: sunH,
      diurnalPlanets: ['Sun', 'Jupiter', 'Saturn'],
      nocturnalPlanets: ['Moon', 'Venus', 'Mars'],
    };
  }, [allChartBodies, structuralData.chartStructureProfile]);

  // Shared Triad + Lagnesh calculations (kept before any early returns so hooks stay unconditional)
  const lagneshFull = classicalPlanets.find((p) => String(p.planet) === lagneshName);
  const lagneshSb = asRec(lagneshFull?.shadbala);
  const lagneshRatio = asNum(q02LagneshRef.capacityUncappedRatio ?? lagneshSb.bphsUncappedRatio);
  const lagneshTotalRupas = asNum(lagneshSb.totalRupas);
  const lagneshSurplus = asNum(q02LagneshRef.surplusOrDeficitRupas);
  const lagneshOtherHouses = asArr<number>(lagneshCtx.otherGovernedHouses);

  const sunAnchor = asRec(overviewAnchors.sun);
  const moonAnchor = asRec(overviewAnchors.moon);
  const ascAnchor = asRec(overviewAnchors.ascendant);
  const sunProfile = classicalPlanets.find((p) => String(p.planet) === 'Sun');
  const moonProfile = classicalPlanets.find((p) => String(p.planet) === 'Moon');
  const refFrameworkComp = asRec(ascData.referenceFrameworks);
  const moonRef = asRec(ascData.moonReferenceFoundation);
  const sunRef = asRec(ascData.sunReferenceFoundation);

  const triadItems = [
    {
      title: 'Udaya Lagna (Ascendant)',
      subtitle: 'Life Vessel & Horizon Anchor',
      sign: String(ascAnchor.sign || ascSign),
      dms: String(ascAnchor.dms || ascDms),
      nakshatra: String(ascAnchor.nakshatra || ascNakshatra),
      lord: lagneshName,
      houseLabel: 'House 1 Reference',
      entityRef: 'ascendant:Ascendant',
    },
    {
      title: 'Chandra Lagna (Moon)',
      subtitle: 'Mind & Dasha Anchor',
      sign: String(moonAnchor.sign || moonRef.moonSign || asRec(moonProfile?.positions).sign || '—'),
      dms: String(moonAnchor.dms || asRec(moonProfile?.positions).dms || '—'),
      nakshatra: String(moonAnchor.nakshatra || asRec(moonProfile?.positions).nakshatra || '—'),
      lord: String(moonRef.moonSignLord || getSignMeta(moonAnchor.sign)?.lord || '—'),
      houseLabel: `D1 H${String(moonAnchor.house ?? asRec(moonProfile?.positions).d1House ?? '—')}`,
      entityRef: 'planet:Moon',
    },
    {
      title: 'Surya Lagna (Sun)',
      subtitle: 'Vitality & Dharma Frame',
      sign: String(sunAnchor.sign || sunRef.sunSign || asRec(sunProfile?.positions).sign || '—'),
      dms: String(sunAnchor.dms || asRec(sunProfile?.positions).dms || '—'),
      nakshatra: String(sunAnchor.nakshatra || asRec(sunProfile?.positions).nakshatra || '—'),
      lord: String(sunRef.sunSignLord || getSignMeta(sunAnchor.sign)?.lord || '—'),
      houseLabel: `D1 H${String(sunAnchor.house ?? asRec(sunProfile?.positions).d1House ?? '—')}`,
      entityRef: 'planet:Sun',
    },
  ];
  const triadReinforcements = asArr<string>(refFrameworkComp.crossReferenceReinforcements);
  const triadContrasts = asArr<string>(refFrameworkComp.crossReferenceContrasts);

  // Build Lagna-Lagnesh-Moon-Sun Kendra/Trikona Structural Network for DependencyFlowView
  const structuralNetwork = useMemo(() => {
    const nodes: DependencyFlowNode[] = [];
    const edges: DependencyFlowEdge[] = [];

    nodes.push({
      id: 'lagna',
      label: `${ascSign} Lagna`,
      tier: 0,
      entityRef: 'ascendant:Ascendant',
      hasDisjointBackup: h1Occupants.length > 0,
      note: `H1 · ${ascDms} · KP Sub ${ascSubLord}`,
    });

    const addedTier1 = new Set<string>();
    const pushTier1Planet = (name: string, roleLabel: string, houseValue: unknown, ratioValue: number | null) => {
      if (!name || name === '—') return;
      const nodeId = `pl-${name}`;
      if (addedTier1.has(nodeId)) {
        const existing = nodes.find((n) => n.id === nodeId);
        if (existing) existing.note = `${existing.note || ''} · ${roleLabel}`.trim();
        return;
      }
      addedTier1.add(nodeId);
      const isLagnesh = name === lagneshName;
      nodes.push({
        id: nodeId,
        label: `${name}`,
        tier: 1,
        entityRef: `planet:${name}`,
        isBottleneck: isLagnesh && lagneshOtherHouses.length > 0,
        hasDisjointBackup: ratioValue !== null && ratioValue >= 1.0,
        note: `${roleLabel} · H${String(houseValue ?? '—')}${ratioValue !== null ? ` · ${ratioValue.toFixed(2)}×` : ''}`,
      });
      edges.push({
        fromId: 'lagna',
        toId: nodeId,
        kind: isLagnesh ? 'primary' : 'backup',
        label: isLagnesh ? 'Lagnesh' : roleLabel,
      });
    };

    pushTier1Planet(
      lagneshName,
      'Lagnesh',
      lagneshCtx.wholeSignHouse ?? asRec(lagneshFull?.positions).d1House,
      lagneshRatio
    );
    pushTier1Planet(
      'Moon',
      'Chandra',
      moonAnchor.house ?? asRec(moonProfile?.positions).d1House,
      asNum(asRec(moonProfile?.shadbala).bphsUncappedRatio)
    );
    pushTier1Planet(
      'Sun',
      'Surya',
      sunAnchor.house ?? asRec(sunProfile?.positions).d1House,
      asNum(asRec(sunProfile?.shadbala).bphsUncappedRatio)
    );

    const pillarHubs = [
      ...kendraHouses.filter((h) => Number(h.houseNumber) !== 1),
      ...trikonaHouses.filter((h) => Number(h.houseNumber) !== 1),
    ].sort((a, b) => Number(a.houseNumber) - Number(b.houseNumber));

    for (const pillar of pillarHubs) {
      const hNum = Number(pillar.houseNumber);
      const lord = String(pillar.lord || '');
      const hubId = `h-${hNum}`;
      const isKendra = [4, 7, 10].includes(hNum);
      const supCnt = asArr(pillar.supportingMechanisms).length;
      const conCnt = asArr(pillar.constrainingMechanisms).length;

      nodes.push({
        id: hubId,
        label: `H${hNum} (${isKendra ? 'Kendra' : 'Trikona'})`,
        tier: 2,
        entityRef: `house:${hNum}`,
        isTerminal: true,
        hasDisjointBackup: supCnt > conCnt,
        isBottleneck: conCnt > supCnt,
        note: `Lord ${lord || '—'} · ${
          pillar.bhavabalaTotalVirupas != null ? `${Math.round(Number(pillar.bhavabalaTotalVirupas))}v` : '—'
        } (+${supCnt}/−${conCnt})`,
      });

      const lordNodeId = `pl-${lord}`;
      if (addedTier1.has(lordNodeId)) {
        edges.push({
          fromId: lordNodeId,
          toId: hubId,
          kind: lord === lagneshName ? 'primary' : 'backup',
          label: 'Lordship',
        });
      } else {
        edges.push({
          fromId: 'lagna',
          toId: hubId,
          kind: supCnt >= conCnt ? 'backup' : 'bottleneck',
          label: isKendra ? 'Angle' : 'Trine',
        });
      }
    }

    return { nodes, edges };
  }, [
    ascDms,
    ascSign,
    ascSubLord,
    h1Occupants.length,
    kendraHouses,
    lagneshCtx.wholeSignHouse,
    lagneshFull?.positions,
    lagneshName,
    lagneshOtherHouses.length,
    lagneshRatio,
    moonAnchor.house,
    moonProfile?.positions,
    moonProfile?.shadbala,
    sunAnchor.house,
    sunProfile?.positions,
    sunProfile?.shadbala,
    trikonaHouses,
  ]);

  const quickNav = (
    <CategoryQuickTabs
      items={getFoundationsTabs(isLabMode)}
      activeViewId={activeDestId}
      onNavigateView={onNavigateView}
    />
  );

  const inlineFrameControl = (
    <InlineHouseFrameControl
      panelContext={panelContext}
      compact={Boolean(panelContext)}
    />
  );

  const lagneshHouseDisplay =
    lagneshCtx.wholeSignHouse ?? asRec(lagneshFull?.positions).d1House ?? '—';

  const heroAndGlanceBento = (
    <div className="ci-cq-grid-2-asym gap-4 items-stretch">
      <section className="rounded-3xl bg-gradient-to-br from-[#25221E] to-[#2F2B26] ci-cq-card-pad text-[#F4EFE6] flex flex-col justify-between gap-4 border border-[#3D3830]">
        <AdaptiveSplitHeader
          align="start"
          eyebrow={
            <span className="text-[11px] uppercase tracking-wider text-[#B8965A] font-semibold">
              <JyotishTerm term="Lagna">Lagna</JyotishTerm> Foundation · Horizon Anchor
            </span>
          }
          title={
            <h2 className="ci-serif-display tracking-tight ci-cq-text-hero font-semibold leading-tight text-[#F4EFE6]">
              {ascSign} Ascendant
            </h2>
          }
          subtitle={
            <span className="ci-num tabular-nums text-xs text-[#F4EFE6]/80">
              {ascDms} · {ascNakshatra} Pada {String(ascPada)} ·{' '}
              <span className="font-sans text-[#F4EFE6]">
                <JyotishTerm term="Lagnesh">Lagnesh</JyotishTerm>: {lagneshName}
              </span>
            </span>
          }
          actions={
            <>
              {lagneshName !== '—' && (
                <button
                  type="button"
                  onClick={() => onInspectEntity(`planet:${lagneshName}`)}
                  className="whitespace-nowrap shrink-0 min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-bold text-[#F4EFE6] hover:border-[#B8965A]/60 transition-[border-color,background-color] duration-150 cursor-pointer"
                >
                  <span>Inspect {lagneshName}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-[#B8965A]" />
                </button>
              )}
              <button
                type="button"
                onClick={() => onInspectEntity('ascendant:Ascendant')}
                className="whitespace-nowrap shrink-0 min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-[#B8965A]/55 bg-[#B8965A]/15 px-3 py-1.5 text-xs font-bold text-[#F4EFE6] hover:bg-[#B8965A]/25 transition-[border-color,background-color] duration-150 cursor-pointer"
              >
                <span>Lineage</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-[#B8965A]" />
              </button>
            </>
          }
        />

        <div className="ci-cq-grid-4-kpi gap-3 text-xs border-t border-white/10 pt-3.5">
          <div>
            <p className="text-[#F4EFE6]/60 text-[11px]">Element &amp; Modality</p>
            <p className="font-medium text-[#F4EFE6] mt-0.5 capitalize">
              {signMeta ? `${signMeta.element} · ${signMeta.modality}` : '—'}
            </p>
          </div>
          <div>
            <p className="text-[#F4EFE6]/60 text-[11px]">Nakshatra Lord</p>
            <p className="font-medium text-[#F4EFE6] mt-0.5">{ascNakshatraLord}</p>
          </div>
          <div>
            <p className="text-[#F4EFE6]/60 text-[11px]">KP Sub-Lord</p>
            <p className="font-medium text-[#B8965A] mt-0.5">{ascSubLord}</p>
          </div>
          <div>
            <p className="text-[#F4EFE6]/60 text-[11px]">Active Frame</p>
            <p className="font-medium text-[#F4EFE6] mt-0.5 capitalize">{humanize(effectiveHouseFrame)}</p>
          </div>
        </div>
      </section>

      {/* Side-by-Side Ascendant at a Glance Summary KPI Bento */}
      <section className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 flex flex-col justify-between gap-3">
        <div className="flex items-center justify-between gap-2 border-b border-[#DED6C8]/80 pb-2.5">
          <div>
            <p className="text-[10.5px] uppercase tracking-wider font-semibold text-[#8B8275]">
              Rising Architecture Snapshot
            </p>
            <h3 className="ci-display text-lg font-semibold text-[#3D3830]">
              Ascendant at a Glance
            </h3>
          </div>
          <span className="ci-num text-[11px] font-medium text-[#5C5449]">
            H1 · {formatShortSign(ascSign)}
          </span>
        </div>

        <div className="ci-cq-grid-kpi gap-2.5 text-xs">
          <div className="rounded-2xl bg-[#F7F4EE] border border-[#DED6C8]/60 p-3">
            <p className="text-[10.5px] text-[#716B60]">Lagna Sign &amp; Deg</p>
            <p className="ci-num tabular-nums font-semibold text-[#3D3830] mt-0.5">
              {formatShortSign(ascSign)} · {ascDms}
            </p>
          </div>
          <div className="rounded-2xl bg-[#F7F4EE] border border-[#DED6C8]/60 p-3">
            <p className="text-[10.5px] text-[#716B60]">Lagnesh Placement</p>
            <p className="ci-num tabular-nums font-semibold text-[#3D3830] mt-0.5">
              {lagneshName} · H{String(lagneshHouseDisplay)}
              {lagneshRatio != null ? ` (${lagneshRatio.toFixed(2)}×)` : ''}
            </p>
          </div>
          <div className="rounded-2xl bg-[#F7F4EE] border border-[#DED6C8]/60 p-3">
            <p className="text-[10.5px] text-[#716B60]">1H Bhavabala</p>
            <p className="ci-num tabular-nums font-semibold text-[#3D3830] mt-0.5">
              {h1Bhavabala.totalVirupas != null
                ? `${Math.round(Number(h1Bhavabala.totalVirupas))} v`
                : '—'}
            </p>
          </div>
          <div className="rounded-2xl bg-[#F7F4EE] border border-[#DED6C8]/60 p-3">
            <p className="text-[10.5px] text-[#716B60]">1H SAV Bindus</p>
            <p
              className={`ci-num tabular-nums font-semibold mt-0.5 ${
                h1Ashtakavarga.savBindus != null && Number(h1Ashtakavarga.savBindus) >= 28
                  ? 'text-[#2D6A4F]'
                  : 'text-[#8B6D34]'
              }`}
            >
              {h1Ashtakavarga.savBindus != null ? `${String(h1Ashtakavarga.savBindus)} pt` : '—'}
            </p>
          </div>
          <div className="rounded-2xl bg-[#F7F4EE] border border-[#DED6C8]/60 p-3">
            <p className="text-[10.5px] text-[#716B60]">KP Sub-Lord</p>
            <p className="font-semibold text-[#8B6D34] mt-0.5">{ascSubLord}</p>
          </div>
          <div className="rounded-2xl bg-[#F7F4EE] border border-[#DED6C8]/60 p-3">
            <p className="text-[10.5px] text-[#716B60]">Active House Frame</p>
            <p className="font-semibold text-[#3D3830] mt-0.5 capitalize">
              {humanize(effectiveHouseFrame)}
            </p>
          </div>
        </div>
      </section>
    </div>
  );

  // ── 5. SUN–MOON–ASCENDANT COMPARISON (Threefold Reference Triad) ─────────────
  if (activeDestId === 'sun-moon-ascendant-comparison') {
    const sunAnchor = asRec(overviewAnchors.sun);
    const moonAnchor = asRec(overviewAnchors.moon);
    const ascAnchor = asRec(overviewAnchors.ascendant);
    const sunProfile = classicalPlanets.find((p) => String(p.planet) === 'Sun');
    const moonProfile = classicalPlanets.find((p) => String(p.planet) === 'Moon');

    const refFrameworkComp = asRec(ascData.referenceFrameworks);
    const moonRef = asRec(ascData.moonReferenceFoundation);
    const sunRef = asRec(ascData.sunReferenceFoundation);

    const triad = [
      {
        key: 'udaya' as const,
        title: 'Udaya Lagna (Ascendant)',
        subtitle: 'Life Vessel, Physical Path & Horizon Anchor',
        sign: String(ascAnchor.sign || ascSign),
        dms: String(ascAnchor.dms || ascDms),
        nakshatra: String(ascAnchor.nakshatra || ascNakshatra),
        lord: lagneshName,
        houseLabel: 'House 1 Reference',
        entityRef: 'ascendant:Ascendant',
        contextNote:
          'Primary somatic and circumferential horizon lens — anchors Bhavas H1–H12.',
        notes: [
          `KP Sub-Lord: ${ascSubLord}`,
          `1H SAV Bindus: ${h1Ashtakavarga.savBindus != null ? String(h1Ashtakavarga.savBindus) : '—'}`,
          `${isLabMode ? 'Active FPs' : 'Active Patterns'}: ${
            activeFpIds.length > 0
              ? activeFpIds
                  .slice(0, 2)
                  .map((id, idx) => formatFingerprintBadge(id, idx, Boolean(isLabMode)))
                  .join(', ')
              : 'Balanced'
          }`,
        ],
      },
      {
        key: 'chandra' as const,
        title: 'Chandra Lagna (Moon)',
        subtitle: 'Mental Processing, Emotions & Dasha Starting Point',
        sign: String(moonAnchor.sign || moonRef.moonSign || asRec(moonProfile?.positions).sign || '—'),
        dms: String(moonAnchor.dms || asRec(moonProfile?.positions).dms || '—'),
        nakshatra: String(moonAnchor.nakshatra || asRec(moonProfile?.positions).nakshatra || '—'),
        lord: String(moonRef.moonSignLord || getSignMeta(moonAnchor.sign)?.lord || '—'),
        houseLabel: `D1 House ${String(moonAnchor.house ?? asRec(moonProfile?.positions).d1House ?? '—')}`,
        entityRef: 'planet:Moon',
        contextNote:
          'Emotional receptivity, public resonance, and Vimshottari Mahadasha starting reference.',
        notes: [
          `Dignity: ${String(moonAnchor.dignity || asRec(moonProfile?.positions).d1Dignity || 'Baseline')}`,
          `Shadbala: ${asRec(moonProfile?.shadbala).bphsUncappedRatio != null ? `${Number(asRec(moonProfile?.shadbala).bphsUncappedRatio).toFixed(2)}× BPHS` : '—'}`,
          `Supporting signals: ${asArr(moonRef.supportingInfluences).length} · Constraints: ${asArr(moonRef.constrainingInfluences).length}`,
        ],
      },
      {
        key: 'surya' as const,
        title: 'Surya Lagna (Sun)',
        subtitle: 'Core Vitality, Dharma Purpose & Authority Frame',
        sign: String(sunAnchor.sign || sunRef.sunSign || asRec(sunProfile?.positions).sign || '—'),
        dms: String(sunAnchor.dms || asRec(sunProfile?.positions).dms || '—'),
        nakshatra: String(sunAnchor.nakshatra || asRec(sunProfile?.positions).nakshatra || '—'),
        lord: String(sunRef.sunSignLord || getSignMeta(sunAnchor.sign)?.lord || '—'),
        houseLabel: `D1 House ${String(sunAnchor.house ?? asRec(sunProfile?.positions).d1House ?? '—')}`,
        entityRef: 'planet:Sun',
        contextNote:
          'Dharmic direction, authority stature, and paternal lineage reference — kept isolated from vote summing.',
        notes: [
          `Dignity: ${String(sunAnchor.dignity || asRec(sunProfile?.positions).d1Dignity || 'Baseline')}`,
          `Shadbala: ${asRec(sunProfile?.shadbala).bphsUncappedRatio != null ? `${Number(asRec(sunProfile?.shadbala).bphsUncappedRatio).toFixed(2)}× BPHS` : '—'}`,
          `Supporting signals: ${asArr(sunRef.supportingInfluences).length} · Constraints: ${asArr(sunRef.constrainingInfluences).length}`,
        ],
      },
    ];

    const reinforcements = asArr<string>(refFrameworkComp.crossReferenceReinforcements);
    const contrasts = asArr<string>(refFrameworkComp.crossReferenceContrasts);
    const sharedMechs = asArr<string>(refFrameworkComp.sharedMechanisms);
    const focusedTriad = triad.find((t) => t.key === activeTriadRef) || triad[0];

    return (
      <div className="ci-cq min-w-0 space-y-5">
        {quickNav}
        {panelContextBar}
        {inlineFrameControl}
        <div className="rounded-2xl border border-[#DED6C8] bg-[#EBE5DA]/60 px-4 py-3 ci-cq-split-header text-xs text-[#716B60]">
          <p className="ci-cq-split-header-main max-w-3xl">
            <strong className="font-semibold text-[#302E29]">
              {isLabMode ? 'Threefold Reference Isolation (AHL10):' : 'Threefold Reference Isolation:'}
            </strong>{' '}
            Sudarshan / Chandra Lagna and Surya Lagna provide distinct interpretive lenses alongside Udaya Lagna and are never counted as three independent votes or merged into a single score.
          </p>
          <div className="ci-cq-split-header-actions">
            <SlidingSegmentedControl
              size="sm"
              variant="oat-bar"
              shape="pill"
              layout="scroll"
              ariaLabel="Reference frame selection"
              activeId={activeTriadRef}
              onChange={(id) => selectTriadGuarded(id as 'udaya' | 'chandra' | 'surya')}
              items={[
                { id: 'udaya', label: 'Udaya Lagna' },
                { id: 'chandra', label: 'Chandra Lagna' },
                { id: 'surya', label: 'Surya Lagna' },
              ]}
            />
          </div>
        </div>

        <div className="ci-cq-grid-3 gap-4">
          {triad.map((item) => {
            const isSelected = item.key === focusedTriad.key;
            return (
              <button
                key={item.entityRef}
                type="button"
                onClick={() => {
                  selectTriadGuarded(item.key);
                  onInspectEntity(item.entityRef);
                }}
                className={`rounded-3xl border p-5 text-left transition-[border-color,background-color] duration-150 cursor-pointer flex flex-col justify-between gap-3 ${
                  isSelected
                    ? 'border-[#B8965A] bg-[#FDFBF7]'
                    : 'border-[#DED6C8] bg-[#FAF7F2] hover:border-[#B8965A]'
                }`}
              >
                <div className="space-y-3 w-full">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className={`text-[11px] uppercase tracking-wider text-[#A68B5E] ${isSelected ? 'font-extrabold' : 'font-bold'}`}>
                        {item.title}
                      </p>
                      <p className="text-[11px] text-[#716B60] mt-0.5">{item.subtitle}</p>
                    </div>
                    <ArrowUpRight className="h-3.5 w-3.5 text-[#A68B5E] shrink-0" />
                  </div>

                  <div className="border-y border-[#DED6C8]/70 py-3">
                    <p className="ci-display text-[24px] font-semibold text-[#302E29]">
                      {formatShortSign(item.sign)} · {item.sign}
                    </p>
                    <p className="ci-num tabular-nums text-xs text-[#716B60] mt-0.5">
                      {item.dms} · {item.nakshatra} · {item.houseLabel}
                    </p>
                  </div>

                  <p className="text-[11.5px] text-[#5C5449] leading-relaxed">{item.contextNote}</p>

                  <div className="space-y-1 text-xs text-[#5C5449] w-full">
                    <p>
                      <span className="text-[#716B60]">Sign Ruler:</span>{' '}
                      <strong className="text-[#302E29]">{item.lord}</strong>
                    </p>
                    {item.notes.map((n, i) => (
                      <p key={i} className="text-[11.5px] text-[#716B60]">
                        • {n}
                      </p>
                    ))}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="ci-cq-grid-2 gap-4">
          <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-2.5 text-xs">
            <h3 className="ci-display text-[16px] font-semibold text-[#477D64]">
              ✓ Cross-Reference Reinforcements
            </h3>
            {reinforcements.length === 0 && sharedMechs.length === 0 ? (
              <p className="text-[#716B60]">
                Each reference anchor operates through distinct sign lords without duplicated overlap inflation.
              </p>
            ) : (
              <ul className="space-y-1.5 text-[#302E29]">
                {[...reinforcements, ...sharedMechs].slice(0, 6).map((r, i) => (
                  <li key={i} className="rounded-xl bg-[#F7F4EE] px-3 py-2">
                    {r}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-2.5 text-xs">
            <h3 className="ci-display text-[16px] font-semibold text-[#7A5E21]">
              ◐ Cross-Reference Contrasts
            </h3>
            {contrasts.length === 0 ? (
              <p className="text-[#716B60]">
                No major structural divergence flagged between Udaya, Chandra, and Surya frames.
              </p>
            ) : (
              <ul className="space-y-1.5 text-[#302E29]">
                {contrasts.slice(0, 6).map((c, i) => (
                  <li key={i} className="rounded-xl bg-[#F7F4EE] px-3 py-2">
                    {c}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ── 2. LAGNESH ANALYSIS ───────────────────────────────────────────────────────
  if (activeDestId === 'lagnesh-analysis') {
    const lagneshFull = classicalPlanets.find((p) => String(p.planet) === lagneshName);
    const lagneshSb = asRec(lagneshFull?.shadbala);
    const ratio = asNum(q02LagneshRef.capacityUncappedRatio ?? lagneshSb.bphsUncappedRatio);
    const totalRupas = asNum(lagneshSb.totalRupas);
    const surplus = asNum(q02LagneshRef.surplusOrDeficitRupas);
    const otherHouses = asArr<number>(lagneshCtx.otherGovernedHouses);

    return (
      <div className="ci-cq min-w-0 space-y-5">
        {quickNav}
        {panelContextBar}
        {inlineFrameControl}
        {heroAndGlanceBento}

        <div className="space-y-5">
            <div className="ci-cq-grid-2 gap-4">
              <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
                    Lagnesh Structural Placement &amp; Capacity
                  </h3>
                  {lagneshName !== '—' && (
                    <button
                      type="button"
                      onClick={() => onInspectEntity(`planet:${lagneshName}`)}
                      className="text-xs font-bold text-[#A68B5E] hover:text-[#302E29] cursor-pointer"
                    >
                      Inspect {lagneshName} →
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-[#F7F4EE] p-3">
                    <p className="text-[11px] text-[#716B60]">Sign &amp; Dignity</p>
                    <p className="font-medium text-[#302E29] mt-0.5">
                      {String(lagneshCtx.sign || asRec(lagneshFull?.positions).sign || '—')} ·{' '}
                      {String(lagneshCtx.dignityLabel || asRec(lagneshFull?.positions).d1Dignity || 'Baseline')}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[#F7F4EE] p-3">
                    <p className="text-[11px] text-[#716B60]">Whole-Sign / Bhava Chalit</p>
                    <p className="ci-num tabular-nums font-medium text-[#302E29] mt-0.5">
                      H{String(lagneshCtx.wholeSignHouse ?? '—')} / H{String(lagneshCtx.bhavaChalitHouse ?? '—')}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[#F7F4EE] p-3">
                    <p className="text-[11px] text-[#716B60]">Shadbala vs BPHS Min</p>
                    <p className="ci-num tabular-nums font-medium text-[#302E29] mt-0.5">
                      {totalRupas != null ? `${totalRupas.toFixed(2)}R` : ratio != null ? `${ratio.toFixed(2)}× BPHS` : '—'}
                      {surplus != null ? ` (${surplus >= 0 ? '+' : ''}${surplus.toFixed(2)}R)` : ''}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[#F7F4EE] p-3">
                    <p className="text-[11px] text-[#716B60]">Dispositor &amp; Dual Lordship</p>
                    <p className="font-medium text-[#302E29] mt-0.5">
                      {String(lagneshCtx.dispositor || '—')}
                      {otherHouses.length > 0 ? ` · Also rules H${otherHouses.join(', H')}` : ''}
                    </p>
                  </div>
                </div>

                {lagneshClasses.length > 0 && (
                  <div className="border-t border-[#DED6C8] pt-3 space-y-1">
                    <p className="text-[11px] font-medium text-[#716B60]">Condition Classification:</p>
                    {lagneshClasses.map((cl, idx) => (
                      <p key={idx} className="text-[#302E29] capitalize">
                        ◆ {humanize(cl)}
                      </p>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3 text-xs">
                <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
                  Ascendant ↔ Lagnesh Alignment Pathways
                </h3>
                <DualChannelComparator
                  mode="support_constraint"
                  isLabMode={Boolean(isLabMode)}
                  supportLabel="Direct & Indirect Alignment"
                  supportValue={directSupports.length + indirectSupports.length}
                  supportSummary={humanizeCopyText(
                    [...directSupports, ...indirectSupports].slice(0, 2).join(' · ') ||
                      'Baseline ruler link preserved',
                    Boolean(isLabMode)
                  )}
                  constraintLabel="Qualified Constraints"
                  constraintValue={qualifiedConstraints.length}
                  constraintSummary={humanizeCopyText(
                    qualifiedConstraints.slice(0, 2).join(' · ') ||
                      'No structural alignment friction flagged',
                    Boolean(isLabMode)
                  )}
                  maxValue={Math.max(2, directSupports.length + indirectSupports.length, qualifiedConstraints.length)}
                />

                <div className="grid grid-cols-2 gap-2 text-[11px] text-[#716B60]">
                  <div className="rounded-xl bg-[#F7F4EE] px-3 py-2">
                    In H1 (Whole Sign):{' '}
                    <strong className="text-[#302E29]">
                      {alignment.lagneshOccupiesFirstHouseWholeSign ? 'Yes' : 'No'}
                    </strong>
                  </div>
                  <div className="rounded-xl bg-[#F7F4EE] px-3 py-2">
                    Aspects H1 / Lagna:{' '}
                    <strong className="text-[#302E29] capitalize">
                      {humanize(alignment.lagneshAspectsFirstHouseOrAscendant || 'evaluated')}
                    </strong>
                  </div>
                </div>

                {alignmentPathways.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    {alignmentPathways.slice(0, 4).map((pw, idx) => (
                      <div key={idx} className="rounded-xl bg-[#F7F4EE] px-3 py-2">
                        <span className="font-medium text-[#302E29]">
                          {String(pw.targetFoundationalProperty || pw.pathwayId)}
                        </span>
                        <span className="text-[#716B60]">
                          {' '}
                          · {asArr<string>(pw.relationshipTypes).map(humanize).join(', ')}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {lagneshFull && asArr(lagneshFull.phiDimensions).length > 0 && (
              <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5">
                <VectorAxisStrip
                  title={`${lagneshName} (Lagnesh) 5D Planetary Health Profile`}
                  isLabMode={Boolean(isLabMode)}
                  axes={asArr(lagneshFull.phiDimensions).map((d) => ({
                    id: String(d.dimensionId),
                    label: String(d.dimensionKey || d.dimensionId),
                    value: asNum(d.scalarValue),
                    displayValue: typeof d.displayValue === 'string' ? d.displayValue : null,
                    state: (d.measurementState as VectorAxisItem['state']) || 'measured',
                    trustCeiling: String(d.trustCeiling || 'usable'),
                    detail: humanizeCopyText(d.detailSummary || '', Boolean(isLabMode)),
                  }))}
                  onSelectAxis={() => onInspectEntity(`planet:${lagneshName}`)}
                />
              </div>
            )}
        </div>
      </div>
    );
  }

  // ── 4. KENDRA & TRIKONA ARCHITECTURE ──────────────────────────────────────────
  if (activeDestId === 'kendra-trikona-architecture') {
    const allPillars = [
      ...kendraHouses,
      ...trikonaHouses.filter((t) => Number(t.houseNumber) !== 1),
    ].sort((a, b) => Number(a.houseNumber) - Number(b.houseNumber));
    const activePillar =
      allPillars.find((p) => Number(p.houseNumber) === selectedPillarHouse) || allPillars[0] || null;
    const sharedGov = asArr(ktInterconnections.sharedHouseGovernance);
    const exchanges = asArr<string>(ktInterconnections.exchanges);
    const aspectRels = asArr<string>(ktInterconnections.aspectRelationships);

    return (
      <div className="ci-cq min-w-0 space-y-5">
        {quickNav}
        {panelContextBar}
        {inlineFrameControl}

        <div className="rounded-2xl border border-[#DED6C8] bg-[#EBE5DA]/60 px-4 py-3 text-xs text-[#716B60]">
          <strong className="font-semibold text-[#302E29]">
            {isLabMode ? 'House 1 Deduplication Enforced (AHL08):' : 'House 1 Single-Count Principle:'}
          </strong>{' '}
          House 1 acts simultaneously as a Kendra (Angle) and a Trikona (Trine) and is counted exactly once without double-crediting. Click any pillar card or house on the Kundli below to synchronize.
        </div>

        <div className="ci-cq-grid-6-auto gap-3">
          {allPillars.map((p) => {
            const hNum = Number(p.houseNumber);
            const selected = activePillar && Number(activePillar.houseNumber) === hNum;
            const supCount = asArr(p.supportingMechanisms).length;
            const conCount = asArr(p.constrainingMechanisms).length;
            return (
              <button
                key={hNum}
                type="button"
                onClick={() => selectPillarHouseGuarded(hNum)}
                className={`rounded-2xl border p-3.5 text-left transition-[border-color,background-color,color] duration-150 cursor-pointer space-y-1.5 ${
                  selected
                    ? 'border-[#25221E] bg-[#25221E] text-[#F4EFE6]'
                    : 'border-[#DED6C8] bg-[#FDFBF7] hover:border-[#B8965A]'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className={`ci-num tabular-nums text-xs text-[#B8965A] ${selected ? 'font-extrabold' : 'font-bold'}`}>
                    H{hNum}
                  </span>
                  <span className={`text-[10px] font-semibold ${selected ? 'text-[#F4EFE6]/75' : 'text-[#716B60]'}`}>
                    {hNum === 1 ? 'K·T (1×)' : [4, 7, 10].includes(hNum) ? 'Kendra' : 'Trikona'}
                  </span>
                </div>
                <p className={`ci-display text-[15px] ${selected ? 'font-extrabold text-[#F4EFE6]' : 'font-bold text-[#3D3830]'}`}>
                  Lord: {String(p.lord || '—')}
                </p>
                <p className={`ci-num tabular-nums text-[11px] ${selected ? 'text-[#F4EFE6]/80' : 'text-[#716B60]'}`}>
                  {p.bhavabalaTotalVirupas != null ? `${Math.round(Number(p.bhavabalaTotalVirupas))}v` : '—'} ·{' '}
                  <span className={selected ? 'text-[#82A58A]' : 'text-[#2D6A4F]'}>+{supCount}</span> /{' '}
                  <span className={selected ? 'text-[#E39A8E]' : 'text-[#9E4438]'}>−{conCount}</span>
                </p>
              </button>
            );
          })}
        </div>

        {/* Paired D1 Kundli (lordship-kendra lens) + Focused Pillar Detail Bento */}
        <div className="ci-cq-grid-2-asym gap-4 items-start">
          <AnalyticalKundliPanel
            initialLens="lordship-kendra"
            houseFrame={effectiveHouseFrame}
            targetDate={effectiveTargetDate}
            defaultSelectedHouse={activePillar ? Number(activePillar.houseNumber) : selectedPillarHouse}
            onSelectHouse={(hn) => {
              if ([1, 4, 5, 7, 9, 10].includes(hn)) {
                selectPillarHouseGuarded(hn);
              } else {
                onInspectEntity(`house:${hn}`);
              }
            }}
            onInspectEntity={onInspectEntity}
            compact
            title="D1 Kendra (1,4,7,10) · Trikona (1,5,9) & Lordship Map"
          />

          <div className="space-y-4">
            {activePillar && (
              <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DED6C8] pb-3">
                  <div>
                    <h3 className="ci-display text-[18px] font-semibold text-[#302E29]">
                      House {String(activePillar.houseNumber)} Architectural Pillar · Lord {String(activePillar.lord || '—')}
                    </h3>
                    <p className="text-[#716B60] capitalize">
                      {humanize(activePillar.classification)} · Trust Ceiling:{' '}
                      {formatTrustCeiling(activePillar.dependabilityCeiling || 'usable', Boolean(isLabMode))}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onInspectEntity(`house:${String(activePillar.houseNumber)}`)}
                      className="rounded-xl border border-[#DED6C8] bg-[#F7F4EE] px-3 py-1.5 font-bold text-[#302E29] hover:border-[#B8965A] cursor-pointer"
                    >
                      Inspect H{String(activePillar.houseNumber)} ↗
                    </button>
                    {activePillar.lord && (
                      <button
                        type="button"
                        onClick={() => onInspectEntity(`planet:${String(activePillar.lord)}`)}
                        className="rounded-xl border border-[#DED6C8] bg-[#F7F4EE] px-3 py-1.5 font-bold text-[#302E29] hover:border-[#B8965A] cursor-pointer"
                      >
                        Inspect {String(activePillar.lord)} ↗
                      </button>
                    )}
                  </div>
                </div>

                <div className="ci-cq-grid-2 gap-3">
                  <div className="rounded-2xl bg-[#F7F4EE] p-3.5 space-y-1.5">
                    <p className="font-semibold text-[#2D6A4F]">✓ Supporting Mechanisms</p>
                    {asArr<string>(activePillar.supportingMechanisms).length === 0 ? (
                      <p className="text-[#716B60]">Baseline structural neutrality</p>
                    ) : (
                      asArr<string>(activePillar.supportingMechanisms).map((s, i) => (
                        <p key={i} className="text-[#302E29]">• {s}</p>
                      ))
                    )}
                  </div>
                  <div className="rounded-2xl bg-[#F7F4EE] p-3.5 space-y-1.5">
                    <p className="font-semibold text-[#9E4438]">− Constraining Mechanisms</p>
                    {asArr<string>(activePillar.constrainingMechanisms).length === 0 ? (
                      <p className="text-[#716B60]">No major constraint flagged</p>
                    ) : (
                      asArr<string>(activePillar.constrainingMechanisms).map((c, i) => (
                        <p key={i} className="text-[#302E29]">• {c}</p>
                      ))
                    )}
                  </div>
                </div>
              </div>
            )}

            <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-2.5 text-xs">
              <h3 className="ci-display text-[16px] font-semibold text-[#302E29]">
                Shared Kendra–Trikona Governance &amp; Exchanges
              </h3>
              {sharedGov.length === 0 && exchanges.length === 0 ? (
                <p className="text-[#716B60]">Angles and trines are governed across separate planets.</p>
              ) : (
                <div className="space-y-1.5">
                  {sharedGov.map((sg, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => sg.planet && onInspectEntity(`planet:${String(sg.planet)}`)}
                      className="w-full rounded-xl bg-[#F7F4EE] px-3 py-2 text-left hover:bg-[#E9DDC7]/50 cursor-pointer flex items-center justify-between"
                    >
                      <span className="font-bold text-[#302E29]">
                        {GRAHA_SYMBOLS[String(sg.planet)] || ''} {String(sg.planet)}
                      </span>
                      <span className="ci-num tabular-nums text-[#8B6D34] font-semibold">
                        Houses {asArr<number>(sg.houses).map((n) => `H${n}`).join(' & ')}
                      </span>
                    </button>
                  ))}
                  {exchanges.map((ex, i) => (
                    <p key={i} className="rounded-xl bg-[#2D6A4F]/10 px-3 py-2 text-[#2D6A4F]">
                      ✓ {ex}
                    </p>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-2.5 text-xs">
              <h3 className="ci-display text-[16px] font-semibold text-[#302E29]">
                Inter-Pillar Aspects &amp; Network Summary
              </h3>
              {aspectRels.length > 0 ? (
                <ul className="space-y-1.5 text-[#5C5449]">
                  {aspectRels.slice(0, 5).map((rel, i) => (
                    <li key={i} className="rounded-xl bg-[#F7F4EE] px-3 py-2">
                      ◆ {rel}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-[#716B60]">
                  Independently supported structures: {asArr(netSummary.independentlySupportedStructures).length} · Constrained pathways: {asArr(netSummary.constrainedPathways).length}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── 3. ASCENDANT HEALTH & VULNERABILITY (Dedicated 8D AHI Workspace) ──────────
  const isHealthView = activeDestId === 'ascendant-health';

  if (isHealthView) {
    const ahiRadarAxes: RadarAxisDef[] = ahiAxes.map((ax) => ({
      id: ax.id,
      label: ax.label,
      shortLabel: AHI_AXIS_META[ax.id]?.shortLabel || ax.label.split(' ')[0],
      description: ax.detail,
      polarity: ax.polarity,
    }));
    const ahiValues: Record<string, number | null> = {};
    const ahiFormatted: Record<string, string | null> = {};
    for (const ax of ahiAxes) {
      ahiValues[ax.id] = ax.value;
      ahiFormatted[ax.id] = ax.displayValue ?? null;
    }
    const ahiSeries: RadarEntitySeries = {
      id: 'ascendant:Ascendant',
      entityRef: 'ascendant:Ascendant',
      label: `${ascSign} Lagna`,
      subtitle: `H1 · ${ascDms}`,
      values: ahiValues,
      formattedValues: ahiFormatted,
      tone: 'charcoal',
    };

    const exposureAxis = ahiAxes.find((a) => a.id === 'AH-D05');
    const protectionScore = directSupports.length + indirectSupports.length + h1Occupants.length;
    const exposureScore =
      qualifiedConstraints.length +
      (exposureAxis && exposureAxis.value !== null && exposureAxis.value >= 0.55 ? 1 : 0);

    return (
      <div className="ci-cq min-w-0 space-y-5">
        {quickNav}
        {panelContextBar}
        {inlineFrameControl}

        {/* Warm Obsidian Health Telemetry Anchor */}
        <section className="rounded-3xl bg-gradient-to-br from-[#25221E] to-[#2F2B26] ci-cq-card-pad text-[#F4EFE6] space-y-4 border border-[#3D3830]">
          <AdaptiveSplitHeader
            align="start"
            eyebrow={
              <span className="ci-num tabular-nums text-[10.5px] uppercase tracking-wider text-[#B8965A]">
                {isLabMode
                  ? '8D Ascendant Health Index (AHI) · Non-Collapsed Resilience Vector'
                  : 'Ascendant Health · 8-Axis Structural Resilience'}
              </span>
            }
            title={
              <h2 className="ci-serif-display tracking-tight ci-cq-text-hero font-semibold">
                {ascSign} Lagna — Health &amp; Vulnerability Audit
              </h2>
            }
            subtitle={
              <span className="text-xs text-[#F4EFE6]/75">
                Structural coherence across 8 independent dimensions ·{' '}
                <span className="text-[#E39A8E]">
                  {isLabMode ? 'AH-D05 Affliction Exposure' : 'Affliction Exposure'}
                </span>{' '}
                preserved in constraint polarity
              </span>
            }
            actions={
              <>
                {lagneshName !== '—' && (
                  <button
                    type="button"
                    onClick={() => onInspectEntity(`planet:${lagneshName}`)}
                    className="min-h-[38px] whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-bold text-[#F4EFE6] hover:border-[#B8965A]/55 cursor-pointer"
                  >
                    <span>Inspect Lagnesh ({lagneshName})</span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-[#B8965A]" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onInspectEntity('house:1')}
                  className="min-h-[38px] whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 rounded-xl border border-[#B8965A]/50 bg-[#B8965A]/15 px-3.5 py-1.5 text-xs font-bold text-[#F4EFE6] hover:bg-[#B8965A]/25 cursor-pointer"
                >
                  <span>Inspect House 1</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-[#B8965A]" />
                </button>
              </>
            }
          />

          <div className="ci-cq-grid-4-kpi gap-3 text-xs border-t border-white/10 pt-4">
            <div>
              <p className="text-[#F4EFE6]/60">1H Bhavabala</p>
              <p className="ci-num tabular-nums text-base font-semibold mt-0.5">
                {h1Bhavabala.totalVirupas != null ? `${Math.round(Number(h1Bhavabala.totalVirupas))} v` : '—'}
              </p>
            </div>
            <div>
              <p className="text-[#F4EFE6]/60">1H SAV Bindus</p>
              <p className="ci-num tabular-nums text-base font-semibold text-[#82A58A] mt-0.5">
                {h1Ashtakavarga.savBindus != null ? `${String(h1Ashtakavarga.savBindus)} pt` : '—'}
              </p>
            </div>
            <div>
              <p className="text-[#F4EFE6]/60">
                {isLabMode ? 'Affliction Exposure (AH-D05)' : 'Affliction Exposure'}
              </p>
              <p
                className={`ci-num tabular-nums text-base font-semibold mt-0.5 ${
                  exposureAxis?.value != null && exposureAxis.value >= 0.55
                    ? 'text-[#E39A8E]'
                    : 'text-[#82A58A]'
                }`}
              >
                {exposureAxis?.value != null ? exposureAxis.value.toFixed(2) : exposureAxis?.displayValue || '—'}
              </p>
            </div>
            <div>
              <p className="text-[#F4EFE6]/60">Structure View</p>
              <button
                type="button"
                onClick={() => onNavigateView('foundations', 'ascendant-profile')}
                className="text-xs font-bold text-[#B8965A] hover:underline mt-1 cursor-pointer"
              >
                Open Ascendant Profile →
              </button>
            </div>
          </div>
        </section>

        {/* Centered 8-Axis Radar + Non-Truncated 8-Axis Readout Strip */}
        <section className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] ci-cq-card-pad space-y-5">
          <MultiaxisRadarChart
            dimensionTag={isLabMode ? '8D AHI' : '8-Axis'}
            title={
              isLabMode
                ? 'Ascendant Health Index — 8D Structural Radar'
                : 'Ascendant Health — 8-Axis Structural Radar'
            }
            subtitle={
              isLabMode
                ? 'All 8 dimensions preserved independently without composite averaging; AH-D05 tracks malefic affliction exposure'
                : 'All 8 dimensions preserved independently without averaging; Affliction Exposure tracks constraint pressure separately'
            }
            axes={ahiRadarAxes}
            series={[ahiSeries]}
            selectedAxisId={selectedAhiAxisId}
            onSelectAxis={(id) => setSelectedAhiAxisId(id)}
            onInspectEntity={onInspectEntity}
          />

          <VectorAxisStrip
            title={isLabMode ? 'AHI Vector Telemetry (A08 Uncollapsed)' : '8-Axis Resilience & Exposure Strip'}
            subtitle={
              isLabMode
                ? 'AH-D05 (Affliction Exposure) uses constraint polarity — low load is calmer, elevated load flags terracotta friction'
                : 'Affliction Exposure uses constraint polarity — low load is calmer, elevated load flags terracotta friction'
            }
            isLabMode={Boolean(isLabMode)}
            axes={ahiAxes}
            onSelectAxis={(ax) => {
              setSelectedAhiAxisId(ax.id);
              onInspectEntity(ax.id === 'AH-D02' && lagneshName !== '—' ? `planet:${lagneshName}` : 'ascendant:Ascendant');
            }}
          />
        </section>

        {/* Protection vs. Exposure Comparator + Clickable Lagnesh / H1 Links */}
        <section className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DED6C8] pb-3">
            <div>
              <h3 className="ci-display text-[18px] font-semibold text-[#302E29]">
                Protection vs. Exposure Channel Balance
              </h3>
              <p className="text-[11.5px] text-[#716B60]">
                Benefic backing and Lagnesh support kept cleanly separate from constraint exposure without arithmetic cancellation
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {lagneshName !== '—' && (
                <button
                  type="button"
                  onClick={() => onInspectEntity(`planet:${lagneshName}`)}
                  className="min-h-[36px] inline-flex items-center gap-1 rounded-xl border border-[#DED6C8] bg-[#FAF7F2] px-3 py-1.5 font-bold text-[#302E29] hover:border-[#B8965A] cursor-pointer"
                >
                  <span>Lagnesh: {lagneshName}</span>
                  <ArrowUpRight className="h-3 w-3 text-[#B8965A]" />
                </button>
              )}
              <button
                type="button"
                onClick={() => onInspectEntity('ascendant:Ascendant')}
                className="min-h-[36px] inline-flex items-center gap-1 rounded-xl border border-[#DED6C8] bg-[#FAF7F2] px-3 py-1.5 font-bold text-[#302E29] hover:border-[#B8965A] cursor-pointer"
              >
                <span>Inspect Lagna Lineage</span>
                <ArrowUpRight className="h-3 w-3 text-[#B8965A]" />
              </button>
            </div>
          </div>

          <DualChannelComparator
            mode="support_constraint"
            isLabMode={Boolean(isLabMode)}
            supportLabel="Benefic & Lagnesh Protection"
            supportValue={protectionScore}
            supportSummary={humanizeCopyText(
              [
                ...directSupports,
                ...indirectSupports,
                ...h1Occupants.map((o) => `${String(o.planet)} in H1`),
              ]
                .slice(0, 3)
                .join(' · ') || 'Baseline benefic framing active',
              Boolean(isLabMode)
            )}
            constraintLabel="Affliction & Constraint Exposure"
            constraintValue={exposureScore}
            constraintSummary={humanizeCopyText(
              [
                ...qualifiedConstraints,
                exposureAxis?.displayValue
                  ? `${isLabMode ? 'AH-D05' : 'Affliction Exposure'}: ${exposureAxis.displayValue}`
                  : '',
              ]
                .filter(Boolean)
                .slice(0, 3)
                .join(' · ') || 'Low direct malefic exposure',
              Boolean(isLabMode)
            )}
            maxValue={Math.max(3, protectionScore, exposureScore)}
          />
        </section>

        {/* Boundary Margins & H1 Structural Condition */}
        <div className="ci-cq-grid-2 gap-4">
          <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Compass className="h-4 w-4 text-[#A68B5E]" />
                <h3 className="ci-display text-[16px] font-semibold text-[#302E29]">
                  Sign, Nakshatra &amp; Pada Boundary Margins
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigateView('foundations', 'nakshatra-distribution')}
                className="text-xs font-bold text-[#A68B5E] hover:text-[#302E29] cursor-pointer"
              >
                Nakshatra &amp; Boundary Audit →
              </button>
            </div>

            {boundaryDistances.length === 0 ? (
              <p className="text-[#716B60]">Ascendant degree sits comfortably clear of junction boundaries.</p>
            ) : (
              <div className="divide-y divide-[#DED6C8] border-t border-b border-[#DED6C8]">
                {boundaryDistances.map((bd, idx) => {
                  const margin = asNum(bd.boundaryMarginDeg);
                  const dist = asNum(bd.nearestBoundaryDistanceDeg);
                  const sensitive =
                    String(bd.stabilityAssessment || '').includes('exposure') ||
                    (dist !== null && dist < 1.5);
                  return (
                    <div
                      key={idx}
                      className="py-2.5 flex flex-wrap items-center justify-between gap-2"
                    >
                      <div>
                        <p className="font-medium text-[#302E29] capitalize">
                          {humanize(bd.boundaryKind)}
                        </p>
                        <p className="text-[11px] text-[#716B60]">
                          {String(bd.ruleConvention || 'Sidereal division')}
                        </p>
                      </div>
                      <div className="text-right ci-num tabular-nums">
                        <p className={sensitive ? 'text-[#9E4438] font-semibold' : 'text-[#2D6A4F] font-semibold'}>
                          {dist != null ? `${dist.toFixed(2)}° to cusp` : '—'}
                        </p>
                        <p className="text-[10.5px] text-[#716B60]">
                          {margin != null ? `Margin: ${margin.toFixed(2)}°` : humanize(bd.stabilityAssessment)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-[#A68B5E]" />
                <h3 className="ci-display text-[16px] font-semibold text-[#302E29]">
                  House 1 (Tanu Bhava) Frame &amp; Aspect Load
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onInspectEntity('house:1')}
                className="text-xs font-bold text-[#A68B5E] hover:text-[#302E29] cursor-pointer"
              >
                Inspect H1 →
              </button>
            </div>

            <div className="ci-cq-grid-kpi gap-2">
              <div className="rounded-xl bg-[#F7F4EE] p-2.5">
                <p className="text-[10.5px] text-[#716B60]">Whole-Sign H1</p>
                <p className="font-medium text-[#302E29] mt-0.5">
                  {asArr<string>(h1FrameSep.wholeSignOccupants).join(', ') || 'Empty'}
                </p>
              </div>
              <div className="rounded-xl bg-[#F7F4EE] p-2.5">
                <p className="text-[10.5px] text-[#716B60]">Sripati H1</p>
                <p className="font-medium text-[#302E29] mt-0.5">
                  {asArr<string>(h1FrameSep.bhavaChalitOccupants).join(', ') || 'Empty'}
                </p>
              </div>
              <div className="rounded-xl bg-[#F7F4EE] p-2.5">
                <p className="text-[10.5px] text-[#716B60]">KP Placidus H1</p>
                <p className="font-medium text-[#302E29] mt-0.5">
                  {asArr<string>(h1FrameSep.kpPlacidusOccupants).join(', ') || 'Empty'}
                </p>
              </div>
            </div>

            <div className="space-y-1.5 pt-1">
              <p className="text-[11px] font-medium text-[#716B60]">
                1H Occupants ({h1Occupants.length}) &amp; Aspects ({h1Aspects.length})
              </p>
              {h1Occupants.length === 0 && h1Aspects.length === 0 ? (
                <p className="text-[#716B60]">No planets occupying or directly aspecting House 1.</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {h1Occupants.map((occ, idx) => (
                    <button
                      key={`occ-${idx}`}
                      type="button"
                      onClick={() => onInspectEntity(`planet:${String(occ.planet)}`)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#DED6C8] bg-[#F7F4EE] px-2.5 py-1 font-bold text-[#302E29] hover:border-[#A68B5E] cursor-pointer"
                    >
                      <span>Occupant: {String(occ.planet)}</span>
                      <ArrowUpRight className="h-3 w-3 text-[#A68B5E]" />
                    </button>
                  ))}
                  {h1Aspects.map((asp, idx) => (
                    <button
                      key={`asp-${idx}`}
                      type="button"
                      onClick={() => onInspectEntity(`planet:${String(asp.sourcePlanet)}`)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#DED6C8] bg-[#FDFBF7] px-2.5 py-1 font-semibold text-[#716B60] hover:border-[#A68B5E] hover:text-[#302E29] cursor-pointer"
                    >
                      <span>Drishti: {String(asp.sourcePlanet)} ({humanize(asp.aspectType)})</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Foundational Coherence Fingerprints & Non-Medical Boundary */}
        <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#477D64]" />
              <h3 className="ci-display text-[16px] font-semibold text-[#302E29]">
                Foundational Coherence Fingerprints ({activeFpIds.length} active)
              </h3>
            </div>
            <AvailabilityStateBadge
              state="provisional"
              label="Non-Medical Structural Assessment"
              compact
            />
          </div>

          {fpEntries.length === 0 ? (
            <p className="text-[#716B60]">
              {activeFpIds.length > 0
                ? activeFpIds.map(humanize).join(' · ')
                : 'No adverse foundational fragility fingerprints triggered.'}
            </p>
          ) : (
            <div className="ci-cq-grid-2 gap-2.5">
              {fpEntries
                .filter((fp) => fp.qualificationState === 'true' || fp.qualificationState === 'indeterminate')
                .slice(0, 6)
                .map((fp, idx) => {
                  const isTrue = fp.qualificationState === 'true';
                  const isConstrained =
                    String(fp.propositionId || '').includes('constrain') ||
                    String(fp.propositionId || '').includes('vulnerab');
                  return (
                    <div
                      key={String(fp.classificationId || idx)}
                      className="rounded-2xl bg-[#F7F4EE] p-3.5 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`font-semibold ${
                            !isTrue
                              ? 'text-[#7A5E21]'
                              : isConstrained
                              ? 'text-[#A65349]'
                              : 'text-[#477D64]'
                          }`}
                        >
                          {!isTrue ? '◐' : isConstrained ? '−' : '✓'} {String(fp.title || humanize(fp.propositionId))}
                        </span>
                        <span className="font-sans tabular-nums text-[10px] text-[#716B60]">
                          {formatTrustCeiling(fp.dependabilityCeiling || 'usable', Boolean(isLabMode))}
                        </span>
                      </div>
                      <p className="text-[#716B60] leading-snug">
                        {humanizeCopyText(fp.propositionStatement || '', Boolean(isLabMode))}
                      </p>
                    </div>
                  );
                })}
            </div>
          )}

          <p className="flex items-start gap-1.5 border-t border-[#DED6C8] pt-2.5 text-[11px] text-[#716B60]">
            <ShieldAlert className="h-3.5 w-3.5 text-[#A68B5E] shrink-0 mt-0.5" />
            <span>
              {isLabMode
                ? 'Ascendant Health (AHI) evaluates astrological foundational resilience and makes zero medical, psychological, or longevity predictions.'
                : 'Ascendant Health evaluates astrological foundational resilience and makes zero medical, psychological, or longevity predictions.'}
            </span>
          </p>
        </div>
      </div>
    );
  }

  // ── 1. ASCENDANT STRUCTURAL PROFILE (Default View — Bento + Interactive Kundli) ─
  const totalChartBodies = Math.max(
    1,
    structureSummary.kendra.count + structureSummary.panapara.count + structureSummary.apoklima.count
  );
  const profileAllPillars = [
    ...kendraHouses,
    ...trikonaHouses.filter((t) => Number(t.houseNumber) !== 1),
  ].sort((a, b) => Number(a.houseNumber) - Number(b.houseNumber));
  const activeProfilePillar =
    profileAllPillars.find((p) => Number(p.houseNumber) === selectedPillarHouse) ||
    profileAllPillars[0] ||
    null;

  return (
    <div className="ci-cq min-w-0 space-y-5">
      {quickNav}
      {panelContextBar}
      {inlineFrameControl}
      {heroAndGlanceBento}

      <div className="space-y-5">
        {labAsc && labAsc.laboratoryActive === true && (
          <LabAscendantOverlayStrip
            ahiPresetA={typeof labAsc.ahiPresetA === 'number' ? labAsc.ahiPresetA : null}
            ahiPresetB={typeof labAsc.ahiPresetB === 'number' ? labAsc.ahiPresetB : null}
            oar09Delta={typeof labAsc.oar09Delta === 'number' ? labAsc.oar09Delta : null}
            oarPins={asArr<string>(labAsc.oarPins)}
            blockedReason={typeof labAsc.blockedReason === 'string' ? labAsc.blockedReason : null}
            onInspectOar={onInspectEntity}
          />
        )}

        {/* Critical Astrological Utility Bento: Authentic D1 Kundli (Kendra/Trikona/Lordship) + Pillar Selector */}
        <div className="ci-cq-grid-2-asym gap-4 items-start">
          <AnalyticalKundliPanel
            initialLens="lordship-kendra"
            houseFrame={effectiveHouseFrame}
            targetDate={effectiveTargetDate}
            defaultSelectedHouse={selectedPillarHouse}
            onSelectHouse={(hn) => {
              if ([1, 4, 5, 7, 9, 10].includes(hn)) {
                selectPillarHouseGuarded(hn);
              } else {
                onInspectEntity(`house:${hn}`);
              }
            }}
            onInspectEntity={onInspectEntity}
            compact
            title="D1 Kendra, Trikona & Lagna Lordship Map"
          />

          <section className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-4 text-xs">
            <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#DED6C8]/80 pb-3">
              <div>
                <p className="text-[10.5px] uppercase tracking-wider font-semibold text-[#8B8275]">
                  Angular (1,4,7,10) &amp; Trinal (1,5,9) Pillars
                </p>
                <h3 className="ci-display text-[18px] font-semibold text-[#3D3830]">
                  Kendra &amp; Trikona Architecture
                </h3>
                <p className="text-[11px] text-[#716B60] mt-0.5">
                  House 1 is counted once (K·T) without double-crediting. Click any pillar to sync with the chart.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigateView('foundations', 'kendra-trikona-architecture')}
                className="text-xs font-bold text-[#8B6D34] hover:text-[#3D3830] whitespace-nowrap cursor-pointer"
              >
                Full Pillar View →
              </button>
            </div>

            {profileAllPillars.length > 0 && (
              <div className="ci-cq-grid-kpi gap-2.5">
                {profileAllPillars.map((p) => {
                  const hNum = Number(p.houseNumber);
                  const selected = activeProfilePillar && Number(activeProfilePillar.houseNumber) === hNum;
                  const supCount = asArr(p.supportingMechanisms).length;
                  const conCount = asArr(p.constrainingMechanisms).length;
                  return (
                    <button
                      key={hNum}
                      type="button"
                      onClick={() => selectPillarHouseGuarded(hNum)}
                      className={`rounded-2xl border p-3 text-left transition-[border-color,background-color,color] duration-150 cursor-pointer space-y-1 ${
                        selected
                          ? 'border-[#25221E] bg-[#25221E] text-[#F4EFE6]'
                          : 'border-[#DED6C8] bg-[#FAF7F2] hover:border-[#B8965A]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className={`ci-num tabular-nums text-[11px] text-[#B8965A] ${selected ? 'font-extrabold' : 'font-bold'}`}>
                          H{hNum}
                        </span>
                        <span className={`text-[10px] font-semibold ${selected ? 'text-[#F4EFE6]/75' : 'text-[#716B60]'}`}>
                          {hNum === 1 ? 'K·T (1×)' : [4, 7, 10].includes(hNum) ? 'Kendra' : 'Trikona'}
                        </span>
                      </div>
                      <p className={`truncate ${selected ? 'font-extrabold text-[#F4EFE6]' : 'font-bold text-[#3D3830]'}`}>
                        {String(p.lord || '—')}
                      </p>
                      <p className={`ci-num tabular-nums text-[10.5px] ${selected ? 'text-[#F4EFE6]/80' : 'text-[#716B60]'}`}>
                        {p.bhavabalaTotalVirupas != null ? `${Math.round(Number(p.bhavabalaTotalVirupas))}v` : '—'} ·{' '}
                        <span className={selected ? 'text-[#82A58A]' : 'text-[#2D6A4F]'}>+{supCount}</span>/
                        <span className={selected ? 'text-[#E39A8E]' : 'text-[#9E4438]'}>−{conCount}</span>
                      </p>
                    </button>
                  );
                })}
              </div>
            )}

            {activeProfilePillar && (
              <div className="rounded-2xl border border-[#DED6C8]/80 bg-[#FAF7F2] p-3.5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-[#3D3830]">
                    H{String(activeProfilePillar.houseNumber)} · Lord {String(activeProfilePillar.lord || '—')}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onInspectEntity(`house:${String(activeProfilePillar.houseNumber)}`)}
                      className="text-[11px] font-bold text-[#8B6D34] hover:underline cursor-pointer"
                    >
                      Inspect H{String(activeProfilePillar.houseNumber)} ↗
                    </button>
                    {activeProfilePillar.lord && (
                      <button
                        type="button"
                        onClick={() => onInspectEntity(`planet:${String(activeProfilePillar.lord)}`)}
                        className="text-[11px] font-bold text-[#5C5449] hover:text-[#3D3830] cursor-pointer"
                      >
                        {String(activeProfilePillar.lord)} ↗
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-[11px] text-[#5C5449] leading-relaxed">
                  {asArr<string>(activeProfilePillar.supportingMechanisms)[0] ||
                    asArr<string>(activeProfilePillar.constrainingMechanisms)[0] ||
                    'Primary horizon/pillar lordship channel evaluated in D1 whole-sign geometry.'}
                </p>
              </div>
            )}

            <BentoAccordion
              title="Optional Topological Graph Trace (Lagna · Lagnesh · Sun · Moon)"
              subtitle="Secondary box-and-arrow reference alongside D1 Kundli"
              icon={Network}
              defaultOpen={false}
            >
              <DependencyFlowView
                title="Lagna–Lagnesh–Moon–Sun Kendra & Trikona Network"
                subtitle="Architectural node-link trace preserved for reference"
                nodes={structuralNetwork.nodes}
                edges={structuralNetwork.edges}
                isLabMode={Boolean(isLabMode)}
                onSelectEntity={onInspectEntity}
              />
            </BentoAccordion>
          </section>
        </div>

          {/* Chart Structure: Angularity, Hemisphere & Planetary Sect Balance */}
          <section className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DED6C8] pb-3">
              <div>
                <h3 className="ci-display text-[18px] font-semibold text-[#302E29]">
                  Angularity, Hemisphere &amp; Planetary Sect Balance
                </h3>
                <p className="text-[11.5px] text-[#716B60]">
                  Whole-chart structural distribution across Kendra/Panapara/Apoklima houses, horizon quadrants, and diurnal/nocturnal polarity
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigateView('foundations', 'sign-occupancy-governance')}
                className="text-xs font-bold text-[#A68B5E] hover:text-[#302E29] cursor-pointer"
              >
                Elements &amp; Modalities →
              </button>
            </div>

            <div className="ci-cq-grid-3 gap-4">
              {/* Angular / Succedent / Cadent */}
              <div className="rounded-2xl border border-[#DED6C8] bg-[#FAF7F2] p-4 space-y-3">
                <p className="text-[11px] uppercase tracking-wider text-[#A68B5E] font-semibold">
                  Angular / Succedent / Cadent
                </p>
                {[
                  { label: 'Kendra (1, 4, 7, 10)', sub: 'Action & Foundation', ...structureSummary.kendra, cls: 'bg-[#477D64]' },
                  { label: 'Panapara (2, 5, 8, 11)', sub: 'Resources & Continuity', ...structureSummary.panapara, cls: 'bg-[#B8965A]' },
                  { label: 'Apoklima (3, 6, 9, 12)', sub: 'Adaptation & Reach', ...structureSummary.apoklima, cls: 'bg-[#5C6E7C]' },
                ].map((bucket) => {
                  const pct = Math.round((bucket.count / totalChartBodies) * 100);
                  return (
                    <div key={bucket.label} className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-[#302E29]">{bucket.label}</span>
                        <span className="ci-num tabular-nums font-semibold text-[#302E29]">
                          {bucket.count}
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-[#EBE5DA] overflow-hidden">
                        <div className={`h-full rounded-full ${bucket.cls}`} style={{ width: `${Math.max(6, pct)}%` }} />
                      </div>
                      {bucket.planets.length > 0 && (
                        <div className="flex flex-wrap gap-1 pt-0.5">
                          {bucket.planets.map((pl) => (
                            <button
                              key={pl}
                              type="button"
                              onClick={() => onInspectEntity(`planet:${pl}`)}
                              className="rounded-md border border-[#DED6C8] bg-[#FDFBF7] px-1.5 py-0.5 text-[10.5px] font-bold text-[#5C5449] hover:border-[#A68B5E] hover:text-[#302E29] cursor-pointer"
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

              {/* Hemisphere Balance */}
              <div className="rounded-2xl border border-[#DED6C8] bg-[#FAF7F2] p-4 space-y-3">
                <p className="text-[11px] uppercase tracking-wider text-[#A68B5E] font-semibold">
                  Hemisphere Balance (E/W &amp; N/S)
                </p>
                <div className="space-y-2.5">
                  <div className="rounded-xl border border-[#DED6C8] bg-[#FDFBF7] p-3 space-y-1.5">
                    <div className="flex items-center justify-between font-medium text-[#302E29]">
                      <span>Eastern (H10–H3) vs Western (H4–H9)</span>
                      <span className="ci-num tabular-nums">
                        {structureSummary.eastern.count} : {structureSummary.western.count}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#716B60]">
                      Self-directed agency ({structureSummary.eastern.planets.join(', ') || 'None'}) vs relational reciprocity ({structureSummary.western.planets.join(', ') || 'None'}).
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#DED6C8] bg-[#FDFBF7] p-3 space-y-1.5">
                    <div className="flex items-center justify-between font-medium text-[#302E29]">
                      <span>Lower (H1–H6) vs Upper (H7–H12)</span>
                      <span className="ci-num tabular-nums">
                        {structureSummary.lower.count} : {structureSummary.upper.count}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#716B60]">
                      Subjective / personal sphere ({structureSummary.lower.planets.join(', ') || 'None'}) vs objective / public sphere ({structureSummary.upper.planets.join(', ') || 'None'}).
                    </p>
                  </div>
                </div>
              </div>

              {/* Planetary Sect Balance */}
              <div className="rounded-2xl border border-[#DED6C8] bg-[#FAF7F2] p-4 space-y-3">
                <p className="text-[11px] uppercase tracking-wider text-[#A68B5E] font-semibold">
                  Planetary Sect Balance
                </p>
                <div className="flex items-baseline justify-between gap-2 border-b border-[#DED6C8] pb-2">
                  <span className="ci-display text-[20px] font-semibold text-[#302E29] capitalize">
                    {humanize(structureSummary.chartSect)} Chart
                  </span>
                  <span className="ci-num tabular-nums text-[11px] text-[#716B60]">
                    Sun in H{structureSummary.sunHouse ?? '—'}
                  </span>
                </div>
                <div className="space-y-2 text-[11px]">
                  <div>
                    <p className="font-medium text-[#302E29]">
                      Diurnal Camp ({structureSummary.diurnalPlanets.join(', ')})
                    </p>
                    <p className="text-[#716B60]">
                      {structureSummary.chartSect === 'diurnal'
                        ? 'In-sect planetary team (above horizon Sun).'
                        : 'Cross-sect diurnal planets bring deliberate visibility.'}
                    </p>
                  </div>
                  <div>
                    <p className="font-medium text-[#302E29]">
                      Nocturnal Camp ({structureSummary.nocturnalPlanets.join(', ')})
                    </p>
                    <p className="text-[#716B60]">
                      {structureSummary.chartSect === 'nocturnal'
                        ? 'In-sect planetary team (below horizon Sun).'
                        : 'Cross-sect nocturnal planets moderate solar expression.'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Lagnesh Placement & Alignment */}
          <div className="ci-cq-grid-2 gap-4">
            <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
                  Lagnesh Placement &amp; Capacity ({lagneshName})
                </h3>
                {lagneshName !== '—' && (
                  <button
                    type="button"
                    onClick={() => onInspectEntity(`planet:${lagneshName}`)}
                    className="text-xs font-bold text-[#A68B5E] hover:text-[#302E29] cursor-pointer"
                  >
                    Inspect {lagneshName} →
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-[#F7F4EE] p-3">
                  <p className="text-[11px] text-[#716B60]">Sign &amp; Dignity</p>
                  <p className="font-medium text-[#302E29] mt-0.5">
                    {String(lagneshCtx.sign || asRec(lagneshFull?.positions).sign || '—')} ·{' '}
                    {String(lagneshCtx.dignityLabel || asRec(lagneshFull?.positions).d1Dignity || 'Baseline')}
                  </p>
                </div>
                <div className="rounded-2xl bg-[#F7F4EE] p-3">
                  <p className="text-[11px] text-[#716B60]">Whole-Sign / Bhava Chalit</p>
                  <p className="ci-num tabular-nums font-medium text-[#302E29] mt-0.5">
                    H{String(lagneshCtx.wholeSignHouse ?? '—')} / H{String(lagneshCtx.bhavaChalitHouse ?? '—')}
                  </p>
                </div>
                <div className="rounded-2xl bg-[#F7F4EE] p-3">
                  <p className="text-[11px] text-[#716B60]">Shadbala vs BPHS Min</p>
                  <p className="ci-num tabular-nums font-medium text-[#302E29] mt-0.5">
                    {lagneshTotalRupas != null
                      ? `${lagneshTotalRupas.toFixed(2)}R`
                      : lagneshRatio != null
                      ? `${lagneshRatio.toFixed(2)}× BPHS`
                      : '—'}
                    {lagneshSurplus != null ? ` (${lagneshSurplus >= 0 ? '+' : ''}${lagneshSurplus.toFixed(2)}R)` : ''}
                  </p>
                </div>
                <div className="rounded-2xl bg-[#F7F4EE] p-3">
                  <p className="text-[11px] text-[#716B60]">Dispositor &amp; Lordship</p>
                  <p className="font-medium text-[#302E29] mt-0.5">
                    {String(lagneshCtx.dispositor || '—')}
                    {lagneshOtherHouses.length > 0 ? ` · H${lagneshOtherHouses.join(', H')}` : ''}
                  </p>
                </div>
              </div>
              {lagneshClasses.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1 text-[11px] text-[#302E29]">
                  {lagneshClasses.slice(0, 3).map((cl, idx) => (
                    <span key={idx} className="rounded-lg bg-[#F7F4EE] px-2.5 py-1 capitalize">
                      ◆ {humanize(cl)}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3 text-xs">
              <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
                Ascendant ↔ Lagnesh Alignment Pathways
              </h3>
              <DualChannelComparator
                mode="support_constraint"
                isLabMode={Boolean(isLabMode)}
                supportLabel="Direct & Indirect Alignment"
                supportValue={directSupports.length + indirectSupports.length}
                supportSummary={humanizeCopyText(
                  [...directSupports, ...indirectSupports].slice(0, 2).join(' · ') ||
                    'Baseline ruler link preserved',
                  Boolean(isLabMode)
                )}
                constraintLabel="Qualified Constraints"
                constraintValue={qualifiedConstraints.length}
                constraintSummary={humanizeCopyText(
                  qualifiedConstraints.slice(0, 2).join(' · ') ||
                    'No structural alignment friction flagged',
                  Boolean(isLabMode)
                )}
                maxValue={Math.max(2, directSupports.length + indirectSupports.length, qualifiedConstraints.length)}
              />
              {alignmentPathways.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  {alignmentPathways.slice(0, 3).map((pw, idx) => (
                    <div key={idx} className="rounded-xl bg-[#F7F4EE] px-3 py-2">
                      <span className="font-medium text-[#302E29]">
                        {String(pw.targetFoundationalProperty || pw.pathwayId)}
                      </span>
                      <span className="text-[#716B60]">
                        {' '}
                        · {asArr<string>(pw.relationshipTypes).map(humanize).join(', ')}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Sun-Moon-Ascendant Threefold Reference Triad */}
          <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] ci-cq-card-pad space-y-3 text-xs">
            <div className="ci-cq-split-header">
              <div className="ci-cq-split-header-main">
                <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
                  Udaya · Chandra · Surya Reference Triad
                </h3>
                <p className="text-[11px] text-[#716B60]">
                  {isLabMode
                    ? 'Distinct reference frames preserved without vote averaging (AHL10 isolation)'
                    : 'Distinct reference frames preserved side by side without blended averaging'}
                </p>
              </div>
              <div className="ci-cq-split-header-actions">
                <SlidingSegmentedControl
                  size="sm"
                  variant="oat-bar"
                  shape="pill"
                  layout="scroll"
                  ariaLabel="Triad reference focus"
                  activeId={activeTriadRef}
                  onChange={(id) => setActiveTriadRef(id as 'udaya' | 'chandra' | 'surya')}
                  items={[
                    { id: 'udaya', label: 'Udaya' },
                    { id: 'chandra', label: 'Chandra' },
                    { id: 'surya', label: 'Surya' },
                  ]}
                />
              </div>
            </div>
            <div className="ci-cq-grid-3 gap-3">
              {triadItems.map((item) => {
                const refKey = item.entityRef === 'ascendant:Ascendant' ? 'udaya' : item.entityRef === 'planet:Moon' ? 'chandra' : 'surya';
                const highlighted = refKey === activeTriadRef;
                return (
                  <button
                    key={item.entityRef}
                    type="button"
                    onClick={() => {
                      setActiveTriadRef(refKey);
                      onInspectEntity(item.entityRef);
                    }}
                    className={`rounded-2xl border p-4 text-left transition-[border-color,background-color] duration-150 cursor-pointer space-y-1 ${
                      highlighted
                        ? 'border-[#B8965A] bg-[#F1ECE3]/85'
                        : 'border-[#DED6C8] bg-[#F7F4EE] hover:border-[#A68B5E]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className={`text-[10.5px] uppercase tracking-wider text-[#A68B5E] ${highlighted ? 'font-extrabold' : 'font-bold'}`}>
                        {item.title}
                      </span>
                      <ArrowUpRight className="h-3.5 w-3.5 text-[#A68B5E] shrink-0" />
                    </div>
                    <p className="ci-display text-[20px] font-semibold text-[#302E29]">
                      {formatShortSign(item.sign)} · {item.sign}
                    </p>
                    <p className="ci-num tabular-nums text-[11px] text-[#716B60]">
                      {item.dms} · {item.nakshatra} · {item.houseLabel}
                    </p>
                    <p className="text-[11px] text-[#5C5449]">Ruler: {item.lord}</p>
                  </button>
                );
              })}
            </div>
            {(triadReinforcements.length > 0 || triadContrasts.length > 0) && (
              <div className="ci-cq-grid-2 gap-3 pt-1">
                {triadReinforcements.length > 0 && (
                  <div className="rounded-2xl bg-[#2D6A4F]/[0.06] p-3 text-[11.5px] text-[#2D6A4F]">
                    ✓ {triadReinforcements[0]}
                  </div>
                )}
                {triadContrasts.length > 0 && (
                  <div className="rounded-2xl bg-[#EBE5DA]/70 p-3 text-[11.5px] text-[#5C5449]">
                    ◐ {triadContrasts[0]}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Direct Cross-Link to Dedicated 8D Health Workspace */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DED6C8] bg-[#EBE5DA]/55 px-4 py-3 text-xs">
            <span className="text-[#5C5449]">
              {isLabMode ? (
                <>
                  Looking for the 8-dimensional <strong className="text-[#302E29]">Ascendant Health Index (AHI)</strong> radar, affliction exposure audit, and boundary sensitivity?
                </>
              ) : (
                <>
                  Looking for the <strong className="text-[#302E29]">Ascendant Health</strong> 8-axis radar, affliction exposure audit, and boundary sensitivity?
                </>
              )}
            </span>
            <button
              type="button"
              onClick={() => onNavigateView('foundations', 'ascendant-health')}
              className="min-h-[38px] whitespace-nowrap shrink-0 rounded-xl bg-[#25221E] px-3.5 py-1.5 font-extrabold text-[#F4EFE6] hover:bg-[#38332C] transition-[background-color] duration-150 cursor-pointer"
            >
              {isLabMode ? 'Open 8D Ascendant Health →' : 'Open Ascendant Health →'}
            </button>
          </div>
        </div>
    </div>
  );
};

export default AscendantIntelligenceWorkspace;
