import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  Compass,
  GitBranch,
  Layers,
  Pin,
  ShieldCheck,
} from 'lucide-react';
import Tooltip from '../Tooltip';
import AnalyticalDataGrid, { BlockedCellValue, type AnalyticalGridColumn } from './AnalyticalDataGrid';
import AnalyticalKundliPanel from './AnalyticalKundliPanel';
import CapacityIntegrityScatterplot, { type ScatterPoint } from './CapacityIntegrityScatterplot';
import DualChannelComparator from './DualChannelComparator';
import { useIntelligence } from './IntelligenceContext';
import ModificationLedgerView, { type ModificationFlowEntry } from './ModificationLedgerView';
import MultiaxisRadarChart, {
  type RadarAxisDef,
  type RadarEntitySeries,
} from './MultiaxisRadarChart';
import { ComparativeMatrixArchetype } from './PageArchetypeShells';
import RankedBenchmarkStrip, {
  type RankedBenchmarkItem,
  type RankedExcludedItem,
} from './RankedBenchmarkStrip';
import { BentoAccordion } from './ui/BentoAccordion';
import { ModuleTabBar } from './ui/ModuleTabBar';
import PlanetaryVisualAsset from './PlanetaryVisualAsset';
import VectorAxisStrip, { type VectorAxisItem } from './VectorAxisStrip';
import {
  NCI_DIMENSION_LABELS as NCI_HUMAN_LABELS,
  PAI_DIMENSION_LABELS as PAI_HUMAN_LABELS,
} from './canonicalAxes';
import { buildLabPlanetColumns } from './lab/LabComparisonColumn';
import {
  formatMechanismLabel,
  humanizeCopyText,
} from './humanizeIntelligence';
import {
  formatShortSign,
  type ChartIntelligenceHouseFrame,
  type ChartIntelligencePillarId,
  type ChartIntelligenceSliceKey,
  type ChartIntelligenceViewId,
  type IntelligenceViewDef,
  type LabPlanetOverlayEntryClient,
  type PanelRenderContext,
} from './intelligenceTypes';
import {
  boundPlanetFromRef,
  CategoryQuickTabs,
  InlineHouseFrameControl,
  PanelContextBar,
} from './views/sharedHelpers';

type AnyRec = Record<string, unknown>;

function asRec(val: unknown): AnyRec {
  return val && typeof val === 'object' && !Array.isArray(val) ? (val as AnyRec) : {};
}

function asArr<T = AnyRec>(val: unknown): T[] {
  return Array.isArray(val) ? (val as T[]) : [];
}

function humanize(raw: unknown): string {
  return String(raw || 'indeterminate').replace(/_/g, ' ');
}

function normalizeDimId(raw: unknown): string {
  const s = String(raw || '');
  return s.startsWith('PHI-D') ? s.replace('PHI-D', 'PH-D') : s;
}

const GRAHA_GLYPHS: Record<string, { symbol: string; sanskrit: string; tagline: string }> = {
  Sun: { symbol: '☉', sanskrit: 'Surya', tagline: 'Core vitality, authority & directional clarity' },
  Moon: { symbol: '☽', sanskrit: 'Chandra', tagline: 'Mind, receptivity & emotional baseline' },
  Mars: { symbol: '♂', sanskrit: 'Mangala', tagline: 'Drive, decisiveness & protective execution' },
  Mercury: { symbol: '☿', sanskrit: 'Budha', tagline: 'Discernment, speech & analytical routing' },
  Jupiter: { symbol: '♃', sanskrit: 'Brihaspati', tagline: 'Wisdom, counsel & expansive coherence' },
  Venus: { symbol: '♀', sanskrit: 'Shukra', tagline: 'Harmony, value & relational reciprocity' },
  Saturn: { symbol: '♄', sanskrit: 'Śani', tagline: 'Endurance, structural discipline & long-arc mastery' },
  Rahu: { symbol: '☊', sanskrit: 'Rahu (North Node)', tagline: 'Amplification node · Sign & Nakshatra-disposited axis' },
  Ketu: { symbol: '☋', sanskrit: 'Ketu (South Node)', tagline: 'Detachment node · Sign & Nakshatra-disposited axis' },
};

const EXPLORER_SUBTABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'health', label: '5D Health & Radar' },
  { id: 'authority', label: 'Aspects & Lordship' },
  { id: 'divisional', label: 'Divisional' },
  { id: 'modifications', label: 'Operating & Trace' },
] as const;

type ExplorerSubtabId = (typeof EXPLORER_SUBTABS)[number]['id'];

const QUICK_PLANET_VIEWS: Array<{ id: ChartIntelligenceViewId; label: string }> = [
  { id: 'planetary-comparison-matrix', label: 'Strength & Health' },
  { id: 'planet-by-planet-explorer', label: 'Planet Explorer' },
  { id: 'authority-influence-rankings', label: 'Authority & Influence' },
  { id: 'planetary-vulnerabilities', label: 'Vulnerabilities & Resilience' },
];

const PHI_LABELS: Record<string, string> = {
  'PH-D01': 'Intrinsic Capacity',
  'PH-D02': 'Positional Integrity',
  'PH-D03': 'Operating Condition',
  'PH-D04': 'Dependency Integrity',
  'PH-D05': 'Divisional Support',
};

export interface PlanetaryIntelligenceWorkspaceProps {
  destination?: IntelligenceViewDef;
  data: AnyRec;
  houseFrame: ChartIntelligenceHouseFrame;
  isLabMode?: boolean;
  panelContext?: PanelRenderContext;
  onInspectEntity: (ref: string) => void;
  onNavigateView: (pillar: ChartIntelligencePillarId, view: ChartIntelligenceViewId) => void;
}

const PlanetaryIntelligenceWorkspace: React.FC<PlanetaryIntelligenceWorkspaceProps> = ({
  destination,
  data,
  houseFrame,
  isLabMode,
  panelContext,
  onInspectEntity,
  onNavigateView,
}) => {
  const lab = Boolean(isLabMode);
  const {
    activeProfileId,
    targetDate,
    getCachedSlice,
    loadSlicesBatch,
    preparingState,
    comparedEntities,
    toggleComparedEntity,
  } = useIntelligence();
  const effectiveHouseFrame = panelContext?.effectiveHouseFrame ?? houseFrame;
  const effectiveTargetDate = panelContext?.effectiveTargetDate ?? targetDate;
  const sliceOpts = useMemo(
    () => ({ houseFrame: effectiveHouseFrame, targetDate: effectiveTargetDate }),
    [effectiveHouseFrame, effectiveTargetDate]
  );

  const classical = useMemo(() => asArr(data.classicalPlanets), [data.classicalPlanets]);
  const nodes = useMemo(() => asArr(data.lunarNodes), [data.lunarNodes]);
  const relSummary = useMemo(() => asRec(data.relationalSummary), [data.relationalSummary]);

  const activeDestId = destination?.id || 'planetary-comparison-matrix';
  const boundPlanet = boundPlanetFromRef(panelContext?.boundEntityRef);
  const isPinnedToPlanet = Boolean(panelContext?.isEntityPinned && boundPlanet);

  // Default Planet Explorer to bound planet when present, else Saturn (Flagship Benchmark)
  const [selectedPlanet, setSelectedPlanet] = useState<string>(() => boundPlanet || 'Saturn');
  const [overlayPlanets, setOverlayPlanets] = useState<string[]>([]);
  const [overlayCleared, setOverlayCleared] = useState<boolean>(false);
  const [selectedPhiAxisId, setSelectedPhiAxisId] = useState<string | null>(null);
  const [explorerTab, setExplorerTab] = useState<ExplorerSubtabId>('overview');
  const [matrixLens, setMatrixLens] = useState<
    'multidimensional' | 'authority' | 'deliverability' | 'classical'
  >('multidimensional');
  const [grahaScope, setGrahaScope] = useState<'all' | 'classical' | 'nodes'>('all');
  const [filterCleared, setFilterCleared] = useState<boolean>(false);

  const filterKey = JSON.stringify(panelContext?.panelFilters || null);
  useEffect(() => {
    setFilterCleared(false);
  }, [filterKey, panelContext?.panelId]);

  const activePlanetFilterSet = useMemo(() => {
    if (filterCleared || !panelContext?.panelFilters) return null;
    const f = panelContext.panelFilters;
    const names = new Set<string>();
    if (typeof f.planet === 'string' && f.planet) names.add(f.planet);
    if (Array.isArray(f.planets)) {
      for (const p of f.planets) {
        if (typeof p === 'string' && p) names.add(p);
      }
    }
    return names.size > 0 ? names : null;
  }, [filterCleared, panelContext?.panelFilters]);

  const activeHouseFilterSet = useMemo(() => {
    if (filterCleared || !panelContext?.panelFilters) return null;
    const f = panelContext.panelFilters;
    const nums = new Set<number>();
    if (f.house != null) {
      const n = Number(f.house);
      if (Number.isInteger(n)) nums.add(n);
    }
    if (Array.isArray(f.houses)) {
      for (const h of f.houses) {
        const n = Number(h);
        if (Number.isInteger(n)) nums.add(n);
      }
    }
    return nums.size > 0 ? nums : null;
  }, [filterCleared, panelContext?.panelFilters]);

  const panelFilterSummary = useMemo(() => {
    const f = panelContext?.panelFilters;
    if (!f || Object.keys(f).length === 0) return null;
    const parts: string[] = [];
    if (typeof f.planet === 'string') parts.push(`Planet: ${f.planet}`);
    if (Array.isArray(f.planets) && f.planets.length > 0) parts.push(`Planets: ${f.planets.join(', ')}`);
    if (f.house != null) parts.push(`House ${String(f.house)}`);
    if (Array.isArray(f.houses) && f.houses.length > 0) parts.push(`Houses ${f.houses.map((h) => `H${h}`).join(', ')}`);
    if (typeof f.focus === 'string' && f.focus) parts.push(`Focus: ${humanize(f.focus)}`);
    return parts.length > 0 ? parts.join(' · ') : null;
  }, [panelContext?.panelFilters]);

  const allPlanetNames = useMemo(
    () => [
      ...classical.map((p) => String(p.planet)),
      ...nodes.map((n) => String(n.planet)),
    ],
    [classical, nodes]
  );

  const bindingSyncKey = `${activeProfileId || ''}|${effectiveTargetDate}|${effectiveHouseFrame}|${boundPlanet || ''}`;
  const prevSyncKeyRef = useRef<string>('');
  useEffect(() => {
    if (prevSyncKeyRef.current !== bindingSyncKey) {
      prevSyncKeyRef.current = bindingSyncKey;
      if (boundPlanet && (allPlanetNames.length === 0 || allPlanetNames.includes(boundPlanet))) {
        setSelectedPlanet(boundPlanet);
        setSelectedPhiAxisId(null);
      }
    }
  }, [allPlanetNames, bindingSyncKey, boundPlanet]);

  useEffect(() => {
    if (allPlanetNames.length > 0 && !allPlanetNames.includes(selectedPlanet)) {
      if (boundPlanet && allPlanetNames.includes(boundPlanet)) {
        setSelectedPlanet(boundPlanet);
      } else {
        setSelectedPlanet(allPlanetNames.includes('Saturn') ? 'Saturn' : allPlanetNames[0]);
      }
    }
  }, [allPlanetNames, boundPlanet, selectedPlanet]);

  const handleSelectPlanet = (planetName: string) => {
    if (isPinnedToPlanet && planetName !== boundPlanet) return;
    setSelectedPlanet(planetName);
    setSelectedPhiAxisId(null);
  };

  // Auto-load auxiliary slices when entering Planet-by-Planet Explorer or Authority tab
  useEffect(() => {
    if (preparingState?.active) return;
    if (
      activeDestId !== 'planet-by-planet-explorer' &&
      activeDestId !== 'authority-influence-rankings'
    ) {
      return;
    }
    const candidates: ChartIntelligenceSliceKey[] =
      activeDestId === 'planet-by-planet-explorer'
        ? ['dispositors', 'modifications', 'vargas']
        : ['dispositors'];
    const needed = candidates.filter((sk) => !getCachedSlice(sk, sliceOpts));
    if (needed.length > 0) {
      void loadSlicesBatch(needed, sliceOpts);
    }
  }, [activeDestId, getCachedSlice, loadSlicesBatch, preparingState?.active, sliceOpts]);

  const dispositorsSlice = getCachedSlice('dispositors', sliceOpts)?.data ?? null;
  const modificationsSlice = getCachedSlice('modifications', sliceOpts)?.data ?? null;
  const vargasSlice = getCachedSlice('vargas', sliceOpts)?.data ?? null;

  // Normalized flat dataset for all 9 Grahas
  const normalizedRows = useMemo(() => {
    const mapPhi = (dims: AnyRec[]) => {
      const out: Record<string, { val: number | null; display: string | null; summary: string }> = {};
      for (const d of dims) {
        const key = normalizeDimId(d.dimensionId);
        out[key] = {
          val: typeof d.scalarValue === 'number' && Number.isFinite(d.scalarValue) ? d.scalarValue : null,
          display: typeof d.displayValue === 'string' ? d.displayValue : null,
          summary: typeof d.detailSummary === 'string' ? d.detailSummary : '',
        };
      }
      return out;
    };

    const mapPai = (vec: AnyRec[]) => {
      const out: Record<string, number | null> = {};
      for (const v of vec) {
        out[String(v.dimensionId)] =
          typeof v.scalarValue === 'number' && Number.isFinite(v.scalarValue) ? v.scalarValue : null;
      }
      return out;
    };

    const cRows = classical.map((p) => {
      const pos = asRec(p.positions);
      const op = asRec(p.operating);
      const sb = asRec(p.shadbala);
      const bv = asRec(p.ashtakavargaAndVimshopaka);
      const func = asRec(p.functionalOrientation);
      const comp = asRec(p.competingInfluences);
      const fp = asRec(p.houseFootprint);
      const sc = asRec(p.structuralCentrality);
      const phiMap = mapPhi(asArr(p.phiDimensions));
      const paiMap = mapPai(asArr(p.paiVector));

      return {
        raw: p,
        entityRef: String(p.entityRef),
        name: String(p.planet),
        kind: 'Classical' as const,
        isNode: false,
        sign: formatShortSign(pos.sign),
        fullSign: String(pos.sign || '—'),
        dms: String(pos.dms || '—'),
        house:
          typeof (pos.activeFrameHouse ?? pos.d1House) === 'number' &&
          Number.isFinite(Number(pos.activeFrameHouse ?? pos.d1House))
            ? Number(pos.activeFrameHouse ?? pos.d1House)
            : null,
        nakshatra: String(pos.nakshatra || '—'),
        pada: pos.pada ?? null,
        nakshatraLord: String(pos.nakshatraLord || '—'),
        kpSubLord: String(pos.kpSubLord || '—'),
        dignity: String(pos.d1Dignity || 'Neutral'),
        d9Sign: formatShortSign(pos.d9Sign),
        d9Dignity: String(pos.d9Dignity || 'Neutral'),
        isVargottama: Boolean(pos.isVargottama),
        isGandanta: Boolean(pos.isGandanta),
        isRetrograde: Boolean(op.isRetrograde),
        isCombust: Boolean(op.isCombust),
        baladiAvastha: String(op.baladiAvastha || '—'),
        shadbalaRupas: typeof sb.totalRupas === 'number' ? Number(sb.totalRupas) : null,
        bphsMinRupas: typeof sb.bphsMinRupas === 'number' ? Number(sb.bphsMinRupas) : null,
        bphsRatio: typeof sb.bphsUncappedRatio === 'number' ? Number(sb.bphsUncappedRatio) : null,
        passesBphsMin:
          typeof sb.passesBphsMin === 'boolean'
            ? sb.passesBphsMin
            : typeof sb.meetsMinimum === 'boolean'
            ? sb.meetsMinimum
            : typeof sb.bphsThresholdMet === 'boolean'
            ? sb.bphsThresholdMet
            : typeof sb.bphsUncappedRatio === 'number' && Number.isFinite(sb.bphsUncappedRatio)
            ? sb.bphsUncappedRatio >= 1
            : null,
        issue5Sensitive: Boolean(sb.issue5FlipsPassFail),
        shadbalaSixFold:
          p.shadbalaSixFold && typeof p.shadbalaSixFold === 'object'
            ? (p.shadbalaSixFold as AnyRec)
            : null,
        bavBindus: typeof bv.bavNatalSignBindus === 'number' ? Number(bv.bavNatalSignBindus) : null,
        vimshopakaPct:
          typeof bv.vimshopakaRatio === 'number' ? Math.round(Number(bv.vimshopakaRatio) * 100) : null,
        role: humanize(func.role || 'Neutral'),
        governedHouses: asArr<number>(func.governedHouses),
        isYogakaraka: Boolean(func.isYogakaraka),
        isConditionalMaraka: Boolean(func.isConditionalMaraka),
        supportingCount: typeof comp.supportingCount === 'number' ? comp.supportingCount : null,
        constrainingCount: typeof comp.constrainingCount === 'number' ? comp.constrainingCount : null,
        competingMode: humanize(comp.competingMode || 'indeterminate'),
        linkedCirs: typeof p.k07LinkedCirsCount === 'number' ? p.k07LinkedCirsCount : 0,
        respCount: typeof p.deliverabilityResponsibilitiesCount === 'number' ? p.deliverabilityResponsibilitiesCount : 0,
        responsibilities: asArr(p.deliverabilityResponsibilities),
        uniqueConnectedD1: typeof fp.uniqueConnectedD1Count === 'number' ? fp.uniqueConnectedD1Count : null,
        reachabilityShare: typeof sc.reachabilityShare === 'number' ? sc.reachabilityShare : null,
        phiMap,
        paiMap,
        phiDims: asArr(p.phiDimensions),
        paiVec: asArr(p.paiVector),
        nciDims: [] as AnyRec[],
        trustCeiling: String(p.trustCeiling || 'usable'),
      };
    });

    const nRows = nodes.map((n) => {
      const pos = asRec(n.positions);
      const disp = asRec(n.dispositorSummary);
      const signLord = asRec(disp.signDispositor).d1SignLord;
      const starLord = asRec(disp.stellarDispositor).nakshatraLord;
      const paiMap = mapPai(asArr(n.paiVector));

      return {
        raw: n,
        entityRef: String(n.entityRef),
        name: String(n.planet),
        kind: lab ? ('Node (7D)' as const) : ('Node' as const),
        isNode: true,
        sign: formatShortSign(pos.sign),
        fullSign: String(pos.sign || '—'),
        dms: String(pos.dms || '—'),
        house:
          typeof (pos.activeFrameHouse ?? pos.d1House) === 'number' &&
          Number.isFinite(Number(pos.activeFrameHouse ?? pos.d1House))
            ? Number(pos.activeFrameHouse ?? pos.d1House)
            : null,
        nakshatra: String(pos.nakshatra || '—'),
        pada: pos.pada ?? null,
        nakshatraLord: String(pos.nakshatraLord || starLord || '—'),
        kpSubLord: String(pos.kpSubLord || '—'),
        dignity: signLord ? `Sign Lord: ${String(signLord)}` : 'Chaya Graha',
        d9Sign: '—',
        d9Dignity: 'Nodal Model',
        isVargottama: false,
        isGandanta: false,
        isRetrograde: true,
        isCombust: false,
        baladiAvastha: 'Nodal',
        shadbalaRupas: null,
        bphsMinRupas: null,
        bphsRatio: null,
        passesBphsMin: null,
        issue5Sensitive: false,
        shadbalaSixFold: null as AnyRec | null,
        bavBindus: null,
        vimshopakaPct: null,
        role: lab ? 'Lunar Node (7D NCI)' : 'Lunar Node',
        governedHouses: [] as number[],
        isYogakaraka: false,
        isConditionalMaraka: false,
        supportingCount: null,
        constrainingCount: null,
        competingMode: 'nodal_isolated',
        linkedCirs: typeof n.k07LinkedCirsCount === 'number' ? n.k07LinkedCirsCount : 0,
        respCount: 0,
        responsibilities: [] as AnyRec[],
        uniqueConnectedD1: null,
        reachabilityShare: null,
        phiMap: {} as Record<string, { val: number | null; display: string | null; summary: string }>,
        paiMap,
        phiDims: [] as AnyRec[],
        paiVec: asArr(n.paiVector),
        nciDims: asArr(n.dimensions),
        trustCeiling: String(n.reliabilityCeiling || 'provisional'),
      };
    });

    return { classical: cRows, nodes: nRows, all: [...cRows, ...nRows] };
  }, [classical, lab, nodes]);

  type PlanetRow = (typeof normalizedRows.all)[number];

  const matchesPanelFilter = (r: PlanetRow) => {
    if (activePlanetFilterSet && !activePlanetFilterSet.has(r.name)) return false;
    if (activeHouseFilterSet) {
      const occupies = r.house != null && activeHouseFilterSet.has(r.house);
      const governs = r.governedHouses.some((h) => activeHouseFilterSet.has(h));
      if (!occupies && !governs) return false;
    }
    return true;
  };

  const scopedRows = useMemo(() => {
    const base =
      grahaScope === 'classical'
        ? normalizedRows.classical
        : grahaScope === 'nodes'
        ? normalizedRows.nodes
        : normalizedRows.all;
    if (!activePlanetFilterSet && !activeHouseFilterSet) return base;
    const filtered = base.filter(matchesPanelFilter);
    return filtered.length > 0 ? filtered : base;
  }, [activeHouseFilterSet, activePlanetFilterSet, grahaScope, normalizedRows]);

  const activeRow =
    normalizedRows.all.find((r) => r.name === selectedPlanet) || normalizedRows.all[0];

  const buildGrahaRadar = (
    row: PlanetRow,
    tone: 'charcoal' | 'support' | 'bronze' | 'slate' = 'charcoal'
  ): { dimensionTag: string; axes: RadarAxisDef[]; series: RadarEntitySeries } => {
    if (row.isNode) {
      const axes: RadarAxisDef[] = row.nciDims.map((d) => {
        const id = String(d.dimensionId);
        return {
          id,
          label: NCI_HUMAN_LABELS[id] || String(d.dimensionKey || id),
          shortLabel: (NCI_HUMAN_LABELS[id] || id).split(' ')[0],
          description:
            typeof d.detailSummary === 'string'
              ? humanizeCopyText(d.detailSummary, lab)
              : undefined,
        };
      });
      const values: Record<string, number | null> = {};
      for (const d of row.nciDims) {
        values[String(d.dimensionId)] =
          typeof d.scalarValue === 'number' && Number.isFinite(d.scalarValue)
            ? Number(d.scalarValue)
            : null;
      }
      return {
        dimensionTag: lab ? '7D NCI' : '7-Axis Nodal',
        axes,
        series: {
          id: row.entityRef,
          entityRef: row.entityRef,
          label: row.name,
          subtitle: `${row.sign} · H${row.house ?? '—'}`,
          values,
          tone,
        },
      };
    }

    const axes: RadarAxisDef[] = row.phiDims.map((d) => {
      const id = normalizeDimId(d.dimensionId);
      const label = lab
        ? `${id} · ${String(d.dimensionKey || PHI_LABELS[id] || id)}`
        : PHI_LABELS[id] || String(d.dimensionKey || id);
      return {
        id,
        label,
        shortLabel: (PHI_LABELS[id] || String(d.dimensionKey || id)).split(' ')[0],
        description:
          typeof d.detailSummary === 'string'
            ? humanizeCopyText(d.detailSummary, lab)
            : undefined,
      };
    });
    const values: Record<string, number | null> = {};
    const formattedValues: Record<string, string | null> = {};
    for (const d of row.phiDims) {
      const id = normalizeDimId(d.dimensionId);
      values[id] =
        typeof d.scalarValue === 'number' && Number.isFinite(d.scalarValue)
          ? Number(d.scalarValue)
          : null;
      formattedValues[id] =
        typeof d.displayValue === 'string' && d.displayValue
          ? d.displayValue
          : null;
    }
    return {
      dimensionTag: lab ? '5D PHI' : '5-Axis Health',
      axes,
      series: {
        id: row.entityRef,
        entityRef: row.entityRef,
        label: row.name,
        subtitle: `${row.sign} · H${row.house ?? '—'}`,
        values,
        formattedValues,
        tone,
      },
    };
  };

  const openPlanetExplorer = (planetName: string) => {
    setSelectedPlanet(planetName);
    setSelectedPhiAxisId(null);
    setExplorerTab('overview');
    onNavigateView('planets', 'planet-by-planet-explorer');
  };

  // Shared 9-Graha scatter points (zero missing-to-zero coercion!)
  const scatterPoints: ScatterPoint[] = useMemo(
    () => [
      ...normalizedRows.classical.map((r): ScatterPoint => {
        const xVal = r.phiMap['PH-D01']?.val ?? null;
        const yVal = r.phiMap['PH-D04']?.val ?? null;
        const tone: ScatterPoint['tone'] =
          xVal != null && yVal != null
            ? xVal >= 0.5 && yVal >= 0.5
              ? 'support'
              : xVal >= 0.5 && yVal < 0.5
              ? 'mixed'
              : 'constraint'
            : 'neutral';
        return {
          id: r.entityRef,
          label: r.name,
          shortLabel: r.name.slice(0, 3),
          entityRef: r.entityRef,
          x: xVal,
          y: yVal,
          tone,
          categoryLabel: `${r.dignity} · H${r.house ?? '—'}`,
          metricsByKey: {
            'PH-D01': r.phiMap['PH-D01']?.val ?? null,
            'PH-D02': r.phiMap['PH-D02']?.val ?? null,
            'PH-D03': r.phiMap['PH-D03']?.val ?? null,
            'PH-D04': r.phiMap['PH-D04']?.val ?? null,
            'PH-D05': r.phiMap['PH-D05']?.val ?? null,
          },
        };
      }),
      ...normalizedRows.nodes.map((n): ScatterPoint => ({
        id: n.entityRef,
        label: n.name,
        shortLabel: n.name.slice(0, 3),
        entityRef: n.entityRef,
        x: null,
        y: null,
        tone: 'structural',
        unavailableReason: lab
          ? 'Lunar nodes use 7D NCI without Shadbala scalar'
          : 'Lunar nodes are evaluated by dispositor & axis rather than Shadbala',
      })),
    ],
    [lab, normalizedRows]
  );

  // Comparison Matrix columns driven by active Matrix Lens
  const comparisonColumns: AnalyticalGridColumn<PlanetRow>[] = useMemo(() => {
    const baseNameCol: AnalyticalGridColumn<PlanetRow> = {
      key: 'name',
      label: 'Graha',
      sticky: true,
      sortValue: (r) => r.name,
      render: (r) => (
        <div className="flex items-center justify-between gap-2 min-w-0 whitespace-nowrap">
          <span className="font-semibold text-[#3D3830]">
            <span className="mr-1.5 text-[#A68B5E]">{GRAHA_GLYPHS[r.name]?.symbol || '●'}</span>
            {r.name}
          </span>
          <span className="text-[10px] text-[#716B60]">{r.kind}</span>
        </div>
      ),
    };

    const classicalCols: AnalyticalGridColumn<PlanetRow>[] = [
      {
        key: 'sign',
        label: 'Sign & Deg',
        columnGroup: 'classical',
        sortValue: (r) => r.fullSign,
        render: (r) => (
          <span>
            {r.sign} <span className="ci-num text-[#716B60]">{r.dms}</span>
          </span>
        ),
      },
      {
        key: 'house',
        label: 'House',
        columnGroup: 'classical',
        align: 'right',
        numeric: true,
        sortValue: (r) => (r.house != null ? Number(r.house) : null),
        render: (r) => (r.house != null ? `H${r.house}` : <BlockedCellValue label="N/A" />),
      },
      {
        key: 'nakshatra',
        label: 'Nakshatra / Lord',
        columnGroup: 'classical',
        sortValue: (r) => r.nakshatra,
        render: (r) => (
          <span>
            {r.nakshatra}
            {r.pada != null ? ` P${r.pada}` : ''}{' '}
            <span className="text-[#716B60]">· {r.nakshatraLord}</span>
          </span>
        ),
      },
      {
        key: 'dignity',
        label: 'D1 / D9 Dignity',
        columnGroup: 'classical',
        sortValue: (r) => r.dignity,
        render: (r) => (
          <span>
            {r.dignity}
            {r.d9Sign !== '—' ? ` · D9 ${r.d9Sign}` : ''}
            {r.isVargottama ? ' · Vargottama' : ''}
          </span>
        ),
      },
    ];

    const phiCols: AnalyticalGridColumn<PlanetRow>[] = [
      {
        key: 'shadbala',
        label: 'Shadbala (R)',
        columnGroup: 'phi',
        align: 'right',
        numeric: true,
        sortValue: (r) => r.shadbalaRupas,
        render: (r) =>
          r.shadbalaRupas != null ? (
            <span className="ci-num">
              {r.shadbalaRupas.toFixed(2)} R
              {r.bphsRatio != null && (
                <span className="ml-1 text-[11px] text-[#716B60]">
                  ({r.bphsRatio.toFixed(2)}×)
                </span>
              )}
            </span>
          ) : r.isNode ? (
            <BlockedCellValue label="Node N/A" />
          ) : (
            <BlockedCellValue label="Unavailable" />
          ),
      },
      {
        key: 'ph_d01',
        label: lab ? 'Capacity (D01)' : 'Capacity',
        columnGroup: 'phi',
        align: 'right',
        numeric: true,
        sortValue: (r) => r.phiMap['PH-D01']?.val ?? null,
        render: (r) =>
          r.isNode ? (
            <BlockedCellValue label="Node N/A" />
          ) : r.phiMap['PH-D01']?.val != null ? (
            `${Math.round(r.phiMap['PH-D01'].val * 100)}%`
          ) : r.phiMap['PH-D01']?.display ? (
            <span className="ci-num text-[#3D3830] font-medium">{r.phiMap['PH-D01'].display}</span>
          ) : (
            <BlockedCellValue label="Unavailable" />
          ),
      },
      {
        key: 'ph_d03',
        label: lab ? 'Operating (D03)' : 'Operating',
        columnGroup: 'phi',
        align: 'right',
        numeric: true,
        sortValue: (r) => r.phiMap['PH-D03']?.val ?? null,
        render: (r) =>
          r.isNode ? (
            <BlockedCellValue label={lab ? '7D NCI' : 'Nodal Axis'} />
          ) : r.phiMap['PH-D03']?.val != null ? (
            `${Math.round(r.phiMap['PH-D03'].val * 100)}%`
          ) : r.phiMap['PH-D03']?.display ? (
            <span className="text-[#3D3830] font-medium capitalize">{r.phiMap['PH-D03'].display}</span>
          ) : (
            <BlockedCellValue label="Unavailable" />
          ),
      },
      {
        key: 'channels',
        label: lab ? 'K05 Channels' : 'Competing Ch.',
        columnGroup: 'phi',
        render: (r) =>
          r.supportingCount != null || r.constrainingCount != null ? (
            (r.supportingCount ?? 0) === 0 && (r.constrainingCount ?? 0) === 0 ? (
              <span className="text-[#8B8275]" title="No formal K05 competing channels recorded">
                None
              </span>
            ) : (
              <span className="ci-num" title="Formal K05 supporting / constraining competing channels">
                <span className="text-[#2D6A4F]">+{r.supportingCount ?? 0}</span>
                {' / '}
                <span className="text-[#9E4438]">−{r.constrainingCount ?? 0}</span>
              </span>
            )
          ) : (
            <span className="text-[#716B60]">{lab ? '7D Nodal Axis' : 'Nodal Axis'}</span>
          ),
      },
    ];

    const authorityCols: AnalyticalGridColumn<PlanetRow>[] = [
      {
        key: 'pai_hub',
        label: lab ? 'Dispositor Hub (PA-04)' : 'Dispositor Hub',
        columnGroup: 'authority',
        align: 'right',
        numeric: true,
        sortValue: (r) => r.paiMap['PA-D04'] ?? null,
        render: (r) =>
          r.paiMap['PA-D04'] != null ? `${Math.round(r.paiMap['PA-D04'] * 100)}%` : <BlockedCellValue label="Unavailable" />,
      },
      {
        key: 'pai_net',
        label: lab ? 'Centrality (PA-08)' : 'Network Centrality',
        columnGroup: 'authority',
        align: 'right',
        numeric: true,
        sortValue: (r) => r.paiMap['PA-D08'] ?? null,
        render: (r) =>
          r.paiMap['PA-D08'] != null ? `${Math.round(r.paiMap['PA-D08'] * 100)}%` : <BlockedCellValue label="Unavailable" />,
      },
      {
        key: 'pai_asp',
        label: lab ? 'Aspectual Reach (PA-07)' : 'Aspectual Reach',
        columnGroup: 'authority',
        align: 'right',
        numeric: true,
        sortValue: (r) => r.paiMap['PA-D07'] ?? null,
        render: (r) =>
          r.paiMap['PA-D07'] != null ? `${Math.round(r.paiMap['PA-D07'] * 100)}%` : <BlockedCellValue label="Unavailable" />,
      },
      {
        key: 'd1_links',
        label: 'D1 Connected',
        columnGroup: 'authority',
        align: 'right',
        numeric: true,
        sortValue: (r) => r.uniqueConnectedD1,
        render: (r) =>
          r.uniqueConnectedD1 != null ? `${r.uniqueConnectedD1} entities` : <BlockedCellValue label="N/A" />,
      },
    ];

    const deliverabilityCols: AnalyticalGridColumn<PlanetRow>[] = [
      {
        key: 'role',
        label: 'Functional Orientation',
        columnGroup: 'deliverability',
        sortValue: (r) => r.role,
        render: (r) => <span className="capitalize">{r.role}</span>,
      },
      {
        key: 'gov',
        label: 'Governed Houses',
        columnGroup: 'deliverability',
        render: (r) =>
          r.isNode ? (
            <span className="text-[#716B60]">None (Chaya)</span>
          ) : r.governedHouses.length > 0 ? (
            <span className="ci-num">
              {r.governedHouses.map((h) => `H${h}`).join(', ')}
            </span>
          ) : (
            '—'
          ),
      },
      {
        key: 'resp',
        label: 'Responsibilities',
        columnGroup: 'deliverability',
        align: 'right',
        numeric: true,
        sortValue: (r) => r.respCount,
        render: (r) => (r.isNode ? 'Nodal' : `${r.respCount} pathways`),
      },
      {
        key: 'cirs',
        label: lab ? 'K07 Tensions' : 'Competing Signals',
        columnGroup: 'deliverability',
        align: 'right',
        numeric: true,
        sortValue: (r) => r.linkedCirs,
        render: (r) =>
          r.linkedCirs > 0 ? (
            <span className="text-[#9E4438] font-medium">{r.linkedCirs} active</span>
          ) : (
            <span className="text-[#2D6A4F]">0 linked</span>
          ),
      },
    ];

    const actionCol: AnalyticalGridColumn<PlanetRow> = {
      key: 'explorer_action',
      label: 'Explorer',
      align: 'right',
      render: (r) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            openPlanetExplorer(r.name);
          }}
          className="inline-flex min-h-[28px] items-center gap-1 rounded-lg border border-[#DED6C8] bg-[#FAF7F2] px-2 py-0.5 text-[11px] font-bold text-[#3D3830] hover:border-[#B8965A] hover:bg-[#F1ECE3] cursor-pointer whitespace-nowrap"
        >
          <span>Explorer</span>
          <ArrowUpRight className="h-3 w-3 text-[#8B6D34]" />
        </button>
      ),
    };

    let cols: AnalyticalGridColumn<PlanetRow>[];
    if (matrixLens === 'authority') {
      cols = [baseNameCol, ...authorityCols, ...classicalCols.slice(0, 2), actionCol];
    } else if (matrixLens === 'deliverability') {
      cols = [baseNameCol, ...deliverabilityCols, classicalCols[3], actionCol];
    } else if (matrixLens === 'classical') {
      cols = [baseNameCol, ...classicalCols, phiCols[0], actionCol];
    } else {
      cols = [baseNameCol, classicalCols[0], classicalCols[1], ...phiCols, deliverabilityCols[0], actionCol];
    }

    const labOverlayRec = isLabMode ? asRec(data.labOverlay) : null;
    if (labOverlayRec && labOverlayRec.laboratoryActive === true) {
      const planetOverlays = asRec(labOverlayRec.planets) as Record<
        string,
        LabPlanetOverlayEntryClient
      >;
      cols.push(
        ...buildLabPlanetColumns<PlanetRow>({
          planetOverlays,
          onInspectOar: onInspectEntity,
        })
      );
    }

    return cols;
  }, [data.labOverlay, isLabMode, lab, matrixLens, onInspectEntity]);

  const viewJumpStrip = (
    <div className="space-y-2.5">
      <CategoryQuickTabs
        items={QUICK_PLANET_VIEWS.map((v) => ({
          pillar: 'planets' as ChartIntelligencePillarId,
          view: v.id,
          label: v.label,
        }))}
        activeViewId={activeDestId}
        onNavigateView={onNavigateView}
        size="sm"
        ariaLabel="Planets module tabs"
      />
      <InlineHouseFrameControl
        panelContext={panelContext}
        compact={Boolean(panelContext)}
      />
    </div>
  );

  // ═════════════════════════════════════════════════════════════════════════════
  // VIEW A: PLANET-BY-PLANET EXPLORER (Flagship Modular Bento Tearsheet)
  // ═════════════════════════════════════════════════════════════════════════════
  if (activeDestId === 'planet-by-planet-explorer' && activeRow) {
    const isSaturn = activeRow.name === 'Saturn';
    const glyphInfo = GRAHA_GLYPHS[activeRow.name] || {
      symbol: '✦',
      sanskrit: activeRow.name,
      tagline: 'Graha analytical profile',
    };

    const phiAxes: VectorAxisItem[] = activeRow.phiDims.map((d) => ({
      id: normalizeDimId(d.dimensionId),
      label: PHI_LABELS[normalizeDimId(d.dimensionId)] || String(d.dimensionKey || d.dimensionId),
      value: typeof d.scalarValue === 'number' ? d.scalarValue : null,
      displayValue: typeof d.displayValue === 'string' ? d.displayValue : null,
      detail: typeof d.detailSummary === 'string' ? humanizeCopyText(d.detailSummary, lab) : undefined,
      state: (d.measurementState as VectorAxisItem['state']) || 'measured',
      trustCeiling: String(d.trustCeiling || 'usable'),
    }));

    const nciAxes: VectorAxisItem[] = activeRow.nciDims.map((d) => ({
      id: String(d.dimensionId),
      label: NCI_HUMAN_LABELS[String(d.dimensionId)] || String(d.dimensionKey || d.dimensionId),
      value: typeof d.scalarValue === 'number' ? d.scalarValue : null,
      state: (d.measurementState as VectorAxisItem['state']) || 'measured',
      trustCeiling: String(d.trustCeiling || 'provisional'),
      polarity: 'structural',
    }));

    const paiAxes: VectorAxisItem[] = activeRow.paiVec.map((d) => ({
      id: String(d.dimensionId),
      label: PAI_HUMAN_LABELS[String(d.dimensionId)] || String(d.symbol || d.dimensionId),
      value: typeof d.scalarValue === 'number' ? d.scalarValue : null,
      state: (d.measurementState as VectorAxisItem['state']) || 'measured',
      trustCeiling: String(d.trustCeiling || 'usable'),
      polarity: 'structural',
    }));

    // Footprint matrix row for active planet
    const fpMatrix = asArr(relSummary.planetHouseFootprintMatrix);
    const activeFpRow = fpMatrix.find((r) => String(r.planet) === activeRow.name);
    const activeFpRec = asRec(activeRow.raw.houseFootprint);

    // Dependencies slice matching active planet + lookup map for 9-planet table
    const dispD1 = asRec(dispositorsSlice?.d1Dispositor);
    const subjectDepsList = asArr(dispD1.subjectDependencies);
    const subjDep = subjectDepsList.find((s) => String(s.subject) === activeRow.name);
    const depByPlanet = new Map<string, AnyRec>();
    for (const s of subjectDepsList) {
      if (s.subject) depByPlanet.set(String(s.subject), s);
    }

    // Modifications slice filtered to active planet + counts per planet
    const allPmlRaw = asArr(modificationsSlice?.pmlEntries);
    const pmlCountByPlanet = new Map<string, number>();
    for (const row of normalizedRows.all) {
      const cnt = allPmlRaw.filter((e) =>
        String(e.targetEntityId || '').toLowerCase().includes(row.name.toLowerCase())
      ).length;
      pmlCountByPlanet.set(row.name, cnt);
    }

    const pmlEntries: ModificationFlowEntry[] = allPmlRaw
      .filter((e) =>
        String(e.targetEntityId || '').toLowerCase().includes(activeRow.name.toLowerCase())
      )
      .map((e, idx) => ({
        id: String(e.modificationId || `mod-${idx}`),
        entityRef: activeRow.entityRef,
        entityLabel: activeRow.name,
        mechanismLabel: formatMechanismLabel(String(e.ruleId || e.mechanismType), lab),
        mechanismType: String(e.mechanismType).includes('compensation')
          ? 'I06_independent_compensation'
          : String(e.mechanismType).includes('attenuat')
          ? 'attenuation'
          : 'I05_cancellation',
        originalCondition: { statusLabel: String(e.originalState || 'Baseline') },
        reinforcementOrCancellation: {
          applied: !String(e.mechanismType).includes('compensation'),
          ruleLabel: formatMechanismLabel(
            String(e.ruleId || (lab ? 'Classical rule' : 'Qualified Cancellation')),
            lab
          ),
          summary: humanizeCopyText(String(e.resultingState || ''), lab),
        },
        independentCompensation: {
          applied: String(e.mechanismType).includes('compensation'),
          ruleLabel: formatMechanismLabel(
            String(e.ruleId || (lab ? 'Independent support' : 'Independent Benefic Support')),
            lab
          ),
          summary: humanizeCopyText(String(e.resultingState || ''), lab),
        },
        residualState: {
          statusLabel: humanizeCopyText(
            String(e.resultingState || 'Preserved with qualifier'),
            lab
          ),
        },
      }));

    // Vargas comparison for active planet
    const vargaRow = asArr(vargasSlice?.d1VsD9Comparisons).find(
      (v) => String(v.planet) === activeRow.name
    );
    const divisionsList = asArr(vargasSlice?.divisions);
    const divisionalPlacements = divisionsList
      .map((div) => {
        const hit = asArr(div.placements).find((pl) => String(pl.name) === activeRow.name);
        if (!hit) return null;
        return {
          division: String(div.division),
          sign: formatShortSign(hit.sign),
          dignity: typeof hit.dignity === 'string' ? hit.dignity : null,
        };
      })
      .filter((d): d is { division: string; sign: string; dignity: string | null } => Boolean(d));

    // Build 1 + optional 2nd/3rd radar overlay series
    const primaryRadar = buildGrahaRadar(activeRow, 'charcoal');
    const compatibleOverlayCandidates = normalizedRows.all.filter(
      (p) => p.name !== activeRow.name && p.isNode === activeRow.isNode
    );
    const pinnedCompatibleRows = compatibleOverlayCandidates.filter((p) =>
      comparedEntities.includes(p.entityRef)
    );
    const manualOverlayRows = overlayPlanets
      .map((name) => compatibleOverlayCandidates.find((p) => p.name === name))
      .filter((r): r is PlanetRow => Boolean(r));
    const activeOverlayRows = (
      manualOverlayRows.length > 0
        ? manualOverlayRows
        : overlayCleared
        ? []
        : pinnedCompatibleRows
    ).slice(0, 2);

    const radarSeries: RadarEntitySeries[] = [
      primaryRadar.series,
      ...activeOverlayRows.map(
        (ov, idx) => buildGrahaRadar(ov, idx === 0 ? 'bronze' : 'slate').series
      ),
    ];

    const toggleOverlayCandidate = (name: string) => {
      setOverlayCleared(false);
      setOverlayPlanets((prev) => {
        if (prev.includes(name)) {
          const next = prev.filter((n) => n !== name);
          if (next.length === 0) setOverlayCleared(true);
          return next;
        }
        return [...prev, name].slice(-2);
      });
    };

    const dignityDotCls = (row: PlanetRow) => {
      if (row.isNode) return 'bg-[#5C6E7C]';
      const d = row.dignity.toLowerCase();
      if (
        d.includes('exalt') ||
        d.includes('own') ||
        d.includes('swakshetra') ||
        d.includes('moola') ||
        d.includes('friend')
      ) {
        return 'bg-[#2D6A4F]';
      }
      if (d.includes('debilit') || d.includes('enemy') || row.isGandanta || row.isCombust) {
        return 'bg-[#9E4438]';
      }
      return 'bg-[#B8965A]';
    };

    const barToneColor = (val: number | null, isNodeDim = false) => {
      if (val == null) return 'bg-[#DED6C8]';
      if (isNodeDim) return 'bg-[#5C6E7C]';
      if (val >= 0.7) return 'bg-[#2D6A4F]';
      if (val >= 0.45) return 'bg-[#B8965A]';
      return 'bg-[#9E4438]';
    };

    const sixFold = activeRow.shadbalaSixFold;
    const sixFoldRows = sixFold
      ? [
          { key: 'sthana', label: 'Sthana (Positional)', val: typeof sixFold.sthanaBala === 'number' ? sixFold.sthanaBala : null, max: 240 },
          { key: 'dig', label: 'Dig (Directional)', val: typeof sixFold.digBala === 'number' ? sixFold.digBala : null, max: 60 },
          { key: 'kala', label: 'Kala (Temporal)', val: typeof sixFold.kalaBala === 'number' ? sixFold.kalaBala : null, max: 180 },
          { key: 'cheshta', label: 'Cheshta (Motional)', val: typeof sixFold.cheshtaBala === 'number' ? sixFold.cheshtaBala : null, max: 60 },
          { key: 'naisargika', label: 'Naisargika (Natural)', val: typeof sixFold.naisargikaBala === 'number' ? sixFold.naisargikaBala : null, max: 60 },
          { key: 'drik', label: 'Drik (Aspectual)', val: typeof sixFold.drikBala === 'number' ? sixFold.drikBala : null, max: 100 },
        ]
      : [];

    const explorerTableColumns: AnalyticalGridColumn<PlanetRow>[] = [
      {
        key: 'name',
        label: 'Graha',
        sticky: true,
        sortValue: (r) => r.name,
        render: (r) => {
          const isPinned = comparedEntities.includes(r.entityRef);
          const isCurrent = r.name === activeRow.name;
          return (
            <div className="flex items-center justify-between gap-2 min-w-0 whitespace-nowrap">
              <span className={`font-semibold ${isCurrent ? 'text-[#8B6D34]' : 'text-[#3D3830]'}`}>
                <span className="mr-1.5 text-[#A68B5E]">{GRAHA_GLYPHS[r.name]?.symbol || '●'}</span>
                {r.name}
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  toggleComparedEntity(r.entityRef);
                }}
                aria-label={isPinned ? `Unpin ${r.name}` : `Pin ${r.name} to compare`}
                className={`inline-flex h-6 w-6 items-center justify-center rounded-md border font-semibold transition-[border-color,background-color] duration-150 cursor-pointer ${
                  isPinned
                    ? 'border-[#B8965A] bg-[#B8965A]/20 text-[#3D3830]'
                    : 'border-[#DED6C8] text-[#716B60] hover:border-[#B8965A]'
                }`}
              >
                <Pin className="h-3 w-3" />
              </button>
            </div>
          );
        },
      },
      {
        key: 'sign',
        label: 'Sign & Deg',
        sortValue: (r) => r.fullSign,
        render: (r) => (
          <span>
            {r.sign} <span className="ci-num text-[11px] text-[#716B60]">{r.dms}</span>
          </span>
        ),
      },
      {
        key: 'house',
        label: 'House',
        align: 'right',
        numeric: true,
        sortValue: (r) => (r.house != null ? Number(r.house) : null),
        render: (r) => (
          <span className="ci-num">{r.house != null ? `H${r.house}` : '—'}</span>
        ),
      },
      {
        key: 'lordship',
        label: 'Lordship / Role',
        sortValue: (r) => r.role,
        render: (r) => (
          <span className="text-[11.5px] capitalize text-[#5C5449]">
            {r.isNode
              ? 'Chaya Node'
              : r.governedHouses.length > 0
              ? `H${r.governedHouses.join(', H')} · ${r.role}`
              : r.role}
          </span>
        ),
      },
      {
        key: 'dignity',
        label: 'D1 / D9 Dignity',
        sortValue: (r) => r.dignity,
        render: (r) => (
          <span className="text-[11.5px]">
            {r.dignity}
            {r.d9Sign !== '—' ? ` · D9 ${r.d9Sign}` : ''}
            {r.isVargottama ? ' · Vargottama' : ''}
          </span>
        ),
      },
      {
        key: 'shadbalaRatio',
        label: 'Shadbala (×)',
        align: 'right',
        numeric: true,
        sortValue: (r) => r.bphsRatio,
        render: (r) =>
          r.isNode ? (
            <BlockedCellValue label="Node N/A" />
          ) : r.bphsRatio != null ? (
            <span
              className={`ci-num font-semibold ${
                r.bphsRatio >= 1 ? 'text-[#2D6A4F]' : 'text-[#9E4438]'
              }`}
            >
              {r.bphsRatio.toFixed(2)}×
            </span>
          ) : (
            <BlockedCellValue label="N/A" />
          ),
      },
      {
        key: 'dependency',
        label: 'Primary Dependency',
        sortValue: (r) => {
          const dep = depByPlanet.get(r.name);
          return dep ? String(dep.directDispositorSubject || '') : '';
        },
        render: (r) => {
          const dep = depByPlanet.get(r.name);
          if (!dep) {
            return <span className="text-[11px] text-[#716B60]">{r.nakshatraLord} star</span>;
          }
          const direct = String(dep.directDispositorSubject || 'Self');
          const hops = Number(dep.hopsToTerminalBasin ?? 0);
          return (
            <span className="text-[11.5px] text-[#5C5449]">
              Via <strong className="text-[#3D3830]">{direct}</strong>
              {hops > 0 ? ` (${hops}h)` : dep.isInCycle ? ' (Cycle)' : ' (Sink)'}
            </span>
          );
        },
      },
      {
        key: 'conditions',
        label: 'Active Conditions',
        render: (r) => {
          const pmlCnt = pmlCountByPlanet.get(r.name) ?? 0;
          const tags = [
            r.isRetrograde && !r.isNode ? 'Vakri' : null,
            r.isCombust ? 'Combust' : null,
            r.isGandanta ? 'Gandanta' : null,
            pmlCnt > 0 ? (lab ? `${pmlCnt} PML` : `${pmlCnt} mod${pmlCnt === 1 ? '' : 's'}`) : null,
            r.linkedCirs > 0 ? (lab ? `${r.linkedCirs} CIR` : `${r.linkedCirs} contrast${r.linkedCirs === 1 ? '' : 's'}`) : null,
          ].filter(Boolean);
          return (
            <span className="ci-num text-[11px] text-[#716B60]">
              {!r.isNode && ((r.supportingCount ?? 0) > 0 || (r.constrainingCount ?? 0) > 0) && (
                <span className="mr-1.5" title="Formal K05 competing channels">
                  <span className="text-[#2D6A4F]">+{r.supportingCount ?? 0}</span>/
                  <span className="text-[#9E4438]">−{r.constrainingCount ?? 0}</span>
                </span>
              )}
              {tags.length > 0 ? tags.join(' · ') : r.isNode ? 'Nodal Axis' : 'Clear'}
            </span>
          );
        },
      },
    ];

    const isPinnedActive = comparedEntities.includes(activeRow.entityRef);
    const disablePinActive = !isPinnedActive && comparedEntities.length >= 3;
    const directDispositor = subjDep ? String(subjDep.directDispositorSubject || 'Self') : activeRow.nakshatraLord;
    const overviewBars = activeRow.isNode ? nciAxes : phiAxes;

    const panelContextBanner = panelContext ? (
      <PanelContextBar
        panelContext={panelContext}
        currentEntityRef={activeRow?.entityRef}
        currentEntityLabel={activeRow?.name}
        isExploredAway={Boolean(boundPlanet && activeRow && activeRow.name !== boundPlanet)}
        onResetToBound={
          boundPlanet
            ? () => {
                setSelectedPlanet(boundPlanet);
                setSelectedPhiAxisId(null);
              }
            : undefined
        }
      />
    ) : null;

    return (
      <div className="ci-cq min-w-0 space-y-4">
        {viewJumpStrip}
        {panelContextBanner}

        {/* ══ 1. COMPACT SINGLE-ROW 9-GRAHA SELECTOR BAR ══ */}
        <section
          aria-label="9-Graha Selector"
          className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] px-3 py-2.5 flex items-center justify-between gap-2"
        >
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 flex-1">
            <button
              type="button"
              onClick={() => onNavigateView('planets', 'planetary-comparison-matrix')}
              className="min-h-[38px] rounded-xl border border-[#DED6C8] bg-[#FAF7F2] px-3 py-1.5 text-[11.5px] font-bold text-[#5C5449] hover:border-[#B8965A] hover:text-[#3D3830] transition-[border-color,color] duration-150 shrink-0 cursor-pointer"
            >
              All 9 Matrix
            </button>
            {normalizedRows.all.map((p) => {
              const active = p.name === activeRow.name;
              const isPinned = comparedEntities.includes(p.entityRef);
              const isLockedOut = isPinnedToPlanet && p.name !== boundPlanet;
              const g = GRAHA_GLYPHS[p.name];
              return (
                <button
                  key={p.name}
                  type="button"
                  disabled={isLockedOut}
                  onClick={() => handleSelectPlanet(p.name)}
                  className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-left shrink-0 transition-[background-color,border-color,color] duration-150 ${
                    isLockedOut
                      ? 'border-[#DED6C8]/60 bg-[#FFFFFF]/60 text-[#8B8275] opacity-55 cursor-not-allowed'
                      : active
                      ? 'border-[#3D3830]/[0.28] bg-gradient-to-b from-[#D7C9B0] to-[#CFC0A5] text-[#2F2A22] shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_1px_3px_rgba(45,38,28,0.08)] cursor-pointer'
                      : isPinned
                      ? 'border-[#B8965A] bg-[#F1ECE3] text-[#2F2A22] cursor-pointer'
                      : 'border-[#DED6C8] bg-[#FFFFFF] text-[#3D3830] hover:border-[#B8965A] cursor-pointer'
                  }`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${dignityDotCls(p)}`} />
                  <span className={`text-sm ${active ? 'text-[#4C4337]' : 'text-[#8B6D34]'}`}>
                    {g?.symbol || '●'}
                  </span>
                  <span className={`text-xs whitespace-nowrap ${active ? 'font-bold text-[#2F2A22]' : 'font-bold'}`}>{p.name}</span>
                  <span
                    className={`ci-num tabular-nums text-[11px] font-semibold ${
                      active ? 'text-[#3D3830]/85' : 'text-[#6E665B]'
                    }`}
                  >
                    {p.isNode
                      ? 'Node'
                      : p.bphsRatio != null
                      ? `${p.bphsRatio.toFixed(2)}×`
                      : `H${p.house ?? '—'}`}
                  </span>
                </button>
              );
            })}
          </div>

          {comparedEntities.length > 0 && (
            <span className="ci-cq-hide-narrow shrink-0">
              <button
                type="button"
                onClick={() => onNavigateView('tools', 'compare-entities')}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-[#B8965A]/50 bg-[#FAF7F2] px-3 py-1 text-[11px] font-bold text-[#3D3830] hover:border-[#3D3830] cursor-pointer whitespace-nowrap"
              >
                Compare ({comparedEntities.length}/3) →
              </button>
            </span>
          )}
        </section>

        {/* ══ 2. HERO SPLIT ROW: WARM OBSIDIAN PLANET BANNER + 2×3 AT-A-GLANCE BENTO ══ */}
        <section className="ci-cq-grid-2-asym gap-3.5 items-start min-w-0">
          {/* Left: Unified 9-Body Observatory Planetary Hero Banner */}
          <div className="min-w-0 relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#25221E] to-[#2F2B26] text-[#F4EFE6] border border-[#3D3830]/25 border-t-[#C5A357]/70 ci-cq-card-pad flex flex-col gap-3.5">
            <PlanetaryVisualAsset
              planetName={activeRow.name}
              variant="banner"
            />

            <div className="relative z-10 space-y-2.5 max-w-xl">
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.09em] text-[#B8965A]">
                {activeRow.isNode
                  ? lab
                    ? 'Chaya Graha (7D NCI Isolated Model)'
                    : 'Shadow Node · Disposited Axis'
                  : `${glyphInfo.sanskrit} · ${activeRow.role}`}
              </p>
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="text-3xl text-[#B8965A]" aria-hidden="true">
                  {glyphInfo.symbol}
                </span>
                <h2 className="ci-serif-display ci-cq-title-xl font-semibold tracking-tight text-[#F4EFE6]">
                  {activeRow.name}
                </h2>
                <span className="text-xs text-[#F4EFE6]/[0.72] ci-num">
                  {activeRow.fullSign} {activeRow.dms} · House {activeRow.house ?? '—'}
                </span>
              </div>
              <p className="text-[12.5px] text-[#F4EFE6]/[0.78] leading-relaxed">
                {glyphInfo.tagline}
              </p>
            </div>

            <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-t border-[#F4EFE6]/[0.07] pt-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onInspectEntity(activeRow.entityRef)}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#B8965A]/55 bg-[#FAF7F2]/[0.08] px-3 py-1.5 text-xs font-bold text-[#F4EFE6] hover:border-[#B8965A] transition-[border-color] duration-150 cursor-pointer"
                >
                  <span>Inspect Evidence</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-[#B8965A]" />
                </button>
                <button
                  type="button"
                  disabled={disablePinActive}
                  onClick={() => toggleComparedEntity(activeRow.entityRef)}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs transition-[border-color,background-color] duration-150 ${
                    isPinnedActive
                      ? 'border-[#B8965A] bg-[#B8965A] font-extrabold text-[#25221E] cursor-pointer'
                      : disablePinActive
                      ? 'border-[#F4EFE6]/[0.06] font-semibold text-[#F4EFE6]/40 cursor-not-allowed'
                      : 'border-[#F4EFE6]/[0.12] bg-[#FAF7F2]/[0.05] font-bold text-[#F4EFE6] hover:border-[#B8965A] cursor-pointer'
                  }`}
                >
                  <Pin className="h-3.5 w-3.5" />
                  <span>{isPinnedActive ? 'Pinned to Compare' : 'Compare'}</span>
                </button>
              </div>
              <span className="ci-num text-[11px] text-[#F4EFE6]/70">
                {activeRow.isNode
                  ? 'Nodal axis · ∅ N/A Shadbala'
                  : `+${activeRow.supportingCount ?? 0} support · −${activeRow.constrainingCount ?? 0} strain`}
              </span>
            </div>
          </div>

          {/* Right: 2×3 "Planet at a Glance" Bento Card (100% Real Authorized Fields) */}
          <div className="min-w-0 rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] ci-cq-card-pad flex flex-col justify-between gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <h3 className="ci-display text-[17px] font-semibold text-[#3D3830]">
                  {activeRow.name} at a Glance
                </h3>
                <p className="text-[11px] text-[#716B60]">
                  Six uncollapsed structural baselines · zero synthetic scores
                </p>
              </div>
              <span className="ci-num text-[11px] font-medium text-[#8B6D34] capitalize shrink-0">
                {activeRow.trustCeiling}
              </span>
            </div>

            <div className="ci-cq-grid-kpi gap-2.5 flex-1">
              {/* Cell 1: BPHS Capacity */}
              <div className="rounded-2xl bg-[#FAF7F2] border border-[#DED6C8]/80 px-3 py-2.5 flex flex-col justify-between gap-1">
                <span className="text-[10px] uppercase tracking-wider text-[#716B60]">
                  BPHS Capacity
                </span>
                <p
                  className={`ci-num text-sm font-bold ${
                    activeRow.isNode
                      ? 'text-[#5C6E7C]'
                      : activeRow.bphsRatio != null && activeRow.bphsRatio >= 1
                      ? 'text-[#2D6A4F]'
                      : 'text-[#8B6D34]'
                  }`}
                >
                  {activeRow.isNode
                    ? '∅ N/A (Chaya)'
                    : activeRow.bphsRatio != null
                    ? `${activeRow.bphsRatio.toFixed(2)}× BPHS`
                    : 'Unavailable'}
                </p>
                <span className="ci-num text-[10.5px] text-[#716B60]">
                  {activeRow.isNode
                    ? 'Node isolated'
                    : activeRow.shadbalaRupas != null
                    ? `${activeRow.shadbalaRupas.toFixed(1)}R / ${activeRow.bphsMinRupas?.toFixed(1) ?? '—'}R`
                    : 'Awaiting Rupas'}
                </span>
              </div>

              {/* Cell 2: D1 Dignity */}
              <div className="rounded-2xl bg-[#FAF7F2] border border-[#DED6C8]/80 px-3 py-2.5 flex flex-col justify-between gap-1">
                <span className="text-[10px] uppercase tracking-wider text-[#716B60]">
                  D1 Dignity &amp; D9
                </span>
                <p className="text-[13px] font-semibold text-[#3D3830] leading-snug">
                  {activeRow.dignity}
                </p>
                <span className="text-[10.5px] text-[#716B60] truncate">
                  {activeRow.isNode
                    ? 'Axis disposited'
                    : `D9 ${activeRow.d9Sign} · ${activeRow.d9Dignity}`}
                </span>
              </div>

              {/* Cell 3: House & Frame */}
              <div className="rounded-2xl bg-[#FAF7F2] border border-[#DED6C8]/80 px-3 py-2.5 flex flex-col justify-between gap-1">
                <span className="text-[10px] uppercase tracking-wider text-[#716B60]">
                  Placement &amp; Sub
                </span>
                <p className="ci-num text-[13px] font-semibold text-[#3D3830]">
                  {activeRow.sign} · H{activeRow.house ?? '—'}
                </p>
                <span className="text-[10.5px] text-[#716B60] truncate">
                  KP Sub: {activeRow.kpSubLord}
                </span>
              </div>

              {/* Cell 4: BAV / Dispositor */}
              <div className="rounded-2xl bg-[#FAF7F2] border border-[#DED6C8]/80 px-3 py-2.5 flex flex-col justify-between gap-1">
                <span className="text-[10px] uppercase tracking-wider text-[#716B60]">
                  {activeRow.isNode ? 'Sign & Star Lord' : 'BAV & Dispositor'}
                </span>
                <p className="ci-num text-[13px] font-semibold text-[#3D3830]">
                  {activeRow.isNode
                    ? `Via ${directDispositor}`
                    : activeRow.bavBindus != null
                    ? `BAV ${activeRow.bavBindus}/8`
                    : 'BAV —'}
                </p>
                <span className="text-[10.5px] text-[#716B60] truncate">
                  Star: {activeRow.nakshatraLord}
                </span>
              </div>

              {/* Cell 5: Operating State */}
              <div className="rounded-2xl bg-[#FAF7F2] border border-[#DED6C8]/80 px-3 py-2.5 flex flex-col justify-between gap-1">
                <span className="text-[10px] uppercase tracking-wider text-[#716B60]">
                  Operating State
                </span>
                <p
                  className={`text-[13px] font-semibold ${
                    activeRow.isCombust || activeRow.isGandanta
                      ? 'text-[#9E4438]'
                      : 'text-[#3D3830]'
                  }`}
                >
                  {activeRow.isNode
                    ? 'Retrograde (Node)'
                    : activeRow.isCombust
                    ? 'Combust (Asta)'
                    : activeRow.isRetrograde
                    ? 'Retrograde (Vakri)'
                    : 'Direct Motion'}
                </p>
                <span className="text-[10.5px] text-[#716B60] truncate">
                  Avastha: {activeRow.baladiAvastha}
                </span>
              </div>

              {/* Cell 6: Structural Delivery */}
              <div className="rounded-2xl bg-[#FAF7F2] border border-[#DED6C8]/80 px-3 py-2.5 flex flex-col justify-between gap-1">
                <span className="text-[10px] uppercase tracking-wider text-[#716B60]">
                  Governed &amp; Delivery
                </span>
                <p className="ci-num text-[13px] font-semibold text-[#3D3830] truncate">
                  {activeRow.isNode
                    ? 'No Bhava Lordship'
                    : activeRow.governedHouses.length > 0
                    ? `Rules H${activeRow.governedHouses.join(', H')}`
                    : 'No D1 Rulership'}
                </p>
                <span className="text-[10.5px] text-[#716B60] truncate capitalize">
                  {activeRow.isNode
                    ? lab
                      ? `${activeRow.linkedCirs} CIR signal(s)`
                      : `${activeRow.linkedCirs} contrast signal(s)`
                    : `${activeRow.respCount} pathway(s) · ${activeRow.competingMode}`}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* ══ 3. CONNECTED INTEGRATED TAB STRIP ══ */}
        <section className="min-w-0 rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] overflow-hidden">
          <div className="border-b border-[#DED6C8] bg-[#F1ECE3]/75 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 min-w-0">
            <div className="min-w-0 flex-1 max-w-full">
              <ModuleTabBar
                items={EXPLORER_SUBTABS.map((t) => ({ id: t.id, label: t.label }))}
                activeId={explorerTab}
                onChange={(id) => setExplorerTab(id as ExplorerSubtabId)}
                size="sm"
                variant="card-pill"
                shape="pill"
                ariaLabel="Planet explorer sections"
              />
            </div>
            <span className="ci-num text-[11px] text-[#716B60] shrink-0">
              {activeRow.name} ·{' '}
              {lab
                ? `${activeRow.isNode ? '7D NCI Axes' : '5D PHI Axes'} · ${pmlEntries.length} PML trace${pmlEntries.length === 1 ? '' : 's'}`
                : `${activeRow.isNode ? '7 Nodal Axes' : '5 Health Axes'} · ${pmlEntries.length} modification trace${pmlEntries.length === 1 ? '' : 's'}`}
            </span>
          </div>

          <div className="ci-cq-card-pad space-y-5 min-w-0">
            {/* ── TAB 1: MODULAR BENTO OVERVIEW (MATCHES BENCHMARK STANDARD) ── */}
            {explorerTab === 'overview' && (
              <div className="space-y-5 min-w-0">
                {/* Bento Row A: Confidence Bars + Factual Qualitative Placement */}
                <div className="ci-cq-grid-2-asym gap-3.5 items-start">
                  {/* Thick Horizontal Dimensional Bars */}
                  <div className="min-w-0 rounded-2xl border border-[#DED6C8] bg-[#FFFFFF] ci-cq-card-pad flex flex-col gap-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="ci-display text-[17px] font-semibold text-[#3D3830]">
                          {activeRow.isNode
                            ? lab
                              ? '7D Nodal Condition Profile (NCI)'
                              : 'Nodal Axis Condition Profile'
                            : lab
                            ? '5D Planetary Health Profile (PHI)'
                            : 'Planetary Condition Breakdown'}
                        </h4>
                        <p className="text-[11px] text-[#716B60]">
                          Independent uncollapsed dimensions — click any axis to inspect lineage
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setExplorerTab('health')}
                        className="text-[11px] font-bold text-[#8B6D34] hover:text-[#3D3830] cursor-pointer shrink-0"
                      >
                        Compare Radar →
                      </button>
                    </div>

                    <div className="space-y-3">
                      {overviewBars.length === 0 ? (
                        <p className="text-xs text-[#716B60]">
                          Dimensional readings unavailable for this planet.
                        </p>
                      ) : (
                        overviewBars.map((ax) => {
                          const pct =
                            ax.value != null
                              ? Math.max(4, Math.min(100, Math.round(ax.value * 100)))
                              : 0;
                          return (
                            <button
                              key={ax.id}
                              type="button"
                              onClick={() => {
                                setSelectedPhiAxisId(ax.id);
                                onInspectEntity(activeRow.entityRef);
                              }}
                              className="w-full text-left group cursor-pointer space-y-1"
                            >
                              <div className="flex items-center justify-between gap-2 text-xs">
                                <span className="font-bold text-[#3D3830] group-hover:text-[#8B6D34] transition-[color] duration-150 truncate">
                                  {ax.label}
                                </span>
                                <span className="ci-num font-semibold text-[#3D3830] shrink-0">
                                  {ax.value != null
                                    ? `${Math.round(ax.value * 100)}%`
                                    : ax.displayValue || 'Unavailable'}
                                </span>
                              </div>
                              <div className="h-2.5 w-full rounded-full bg-[#EBE5DA] overflow-hidden">
                                <div
                                  className={`h-full rounded-full transition-[width] duration-300 ${barToneColor(
                                    ax.value,
                                    activeRow.isNode
                                  )}`}
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </button>
                          );
                        })
                      )}
                    </div>

                    <div className="border-t border-[#DED6C8]/80 pt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span className="text-[#5C5449]">
                        {activeRow.isNode
                          ? 'Shadbala & BAV intentionally omitted for Chaya Graha epistemic safety.'
                          : `Dual Channels: +${activeRow.supportingCount ?? 0} Support · −${activeRow.constrainingCount ?? 0} Strain`}
                      </span>
                      <span className="ci-num text-[#8B6D34] capitalize">
                        Mode: {activeRow.competingMode}
                      </span>
                    </div>
                  </div>

                  {/* Clean Factual Dignity & Placement Key-Value Card */}
                  <div className="min-w-0 rounded-2xl border border-[#DED6C8] bg-[#FAF7F2] ci-cq-card-pad flex flex-col justify-between gap-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="ci-display text-[17px] font-semibold text-[#3D3830]">
                          Dignity, Coordinates &amp; Lordship
                        </h4>
                        <p className="text-[11px] text-[#716B60]">
                          Sidereal coordinates under {humanize(effectiveHouseFrame)} frame
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onInspectEntity(activeRow.entityRef)}
                        className="text-[11px] font-bold text-[#8B6D34] hover:text-[#3D3830] cursor-pointer shrink-0"
                      >
                        Full Dossier →
                      </button>
                    </div>

                    <dl className="divide-y divide-[#DED6C8]/70 text-xs">
                      <div className="py-2 flex items-baseline justify-between gap-3">
                        <dt className="text-[#716B60]">Rashi (D1) Position</dt>
                        <dd className="ci-num font-semibold text-[#3D3830] text-right">
                          {activeRow.fullSign} · {activeRow.dms}
                        </dd>
                      </div>
                      <div className="py-2 flex items-baseline justify-between gap-3">
                        <dt className="text-[#716B60]">House &amp; Role</dt>
                        <dd className="font-medium text-[#3D3830] text-right capitalize">
                          House {activeRow.house ?? '—'} · {activeRow.role}
                        </dd>
                      </div>
                      <div className="py-2 flex items-baseline justify-between gap-3">
                        <dt className="text-[#716B60]">Nakshatra · Star Lord</dt>
                        <dd className="font-medium text-[#3D3830] text-right">
                          {activeRow.nakshatra}
                          {activeRow.pada != null ? ` P${activeRow.pada}` : ''} · {activeRow.nakshatraLord}
                        </dd>
                      </div>
                      <div className="py-2 flex items-baseline justify-between gap-3">
                        <dt className="text-[#716B60]">KP Sub-Lord</dt>
                        <dd className="font-medium text-[#8B6D34] text-right">
                          {activeRow.kpSubLord}
                        </dd>
                      </div>
                      <div className="py-2 flex items-baseline justify-between gap-3">
                        <dt className="text-[#716B60]">Avastha &amp; Combustion</dt>
                        <dd
                          className={`font-medium text-right ${
                            activeRow.isCombust || activeRow.isGandanta
                              ? 'text-[#9E4438]'
                              : 'text-[#2D6A4F]'
                          }`}
                        >
                          {activeRow.baladiAvastha} ·{' '}
                          {activeRow.isNode
                            ? 'Chaya Node'
                            : activeRow.isCombust
                            ? 'Solar Combustion'
                            : 'Clear of Sun'}
                        </dd>
                      </div>
                      <div className="py-2 flex items-baseline justify-between gap-3">
                        <dt className="text-[#716B60]">Navamsa (D9) Alignment</dt>
                        <dd className="font-medium text-[#3D3830] text-right">
                          {activeRow.isNode
                            ? 'Dispositor-Routed'
                            : `${activeRow.d9Sign} (${activeRow.d9Dignity})${
                                activeRow.isVargottama ? ' · Vargottama' : ''
                              }`}
                        </dd>
                      </div>
                    </dl>
                  </div>
                </div>

                {/* Bento Row B: Synchronized Analytical Kundli + Key Dispositors & Divisional Standing */}
                <div className="ci-cq-grid-2-asym gap-4 items-start">
                  {/* Left: Interactive 10-Lens Kundli focused on Active Planet */}
                  <AnalyticalKundliPanel
                    key={`planet-kundli-${activeRow.name}`}
                    initialLens="aspects"
                    houseFrame={effectiveHouseFrame}
                    targetDate={effectiveTargetDate}
                    defaultSelectedPlanet={activeRow.name}
                    compact
                    title={`${activeRow.name} Aspect & House Map`}
                    onSelectPlanet={(pName) => {
                      if (allPlanetNames.includes(pName)) {
                        setSelectedPlanet(pName);
                      }
                    }}
                    onInspectEntity={onInspectEntity}
                  />

                  {/* Right: Key Relationships / Dispositors + Divisional Standing Strip */}
                  <div className="space-y-4 min-w-0">
                    {/* Dispositors & Key Dependencies */}
                    <div className="min-w-0 rounded-2xl border border-[#DED6C8] bg-[#FAF7F2] ci-cq-card-pad space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <GitBranch className="h-4 w-4 text-[#B8965A]" />
                          <h4 className="ci-display text-[17px] font-semibold text-[#3D3830]">
                            Dispositor Chain &amp; Dependencies
                          </h4>
                        </div>
                        <button
                          type="button"
                          onClick={() => setExplorerTab('modifications')}
                          className="text-[11px] font-bold text-[#8B6D34] hover:text-[#3D3830] cursor-pointer"
                        >
                          Trace ({pmlEntries.length}) →
                        </button>
                      </div>

                      {subjDep ? (
                        <div className="space-y-2.5 text-xs">
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[#5C5449]">
                            <span>
                              Sign Lord:{' '}
                              <strong className="text-[#3D3830]">
                                {String(subjDep.directDispositorSubject || 'Self')}
                              </strong>
                            </span>
                            <span>·</span>
                            <span>
                              Star Lord:{' '}
                              <strong className="text-[#3D3830]">
                                {String(subjDep.nakshatraLordSubject || activeRow.nakshatraLord)}
                              </strong>
                            </span>
                            <span>·</span>
                            <span className="ci-num">
                              Basin Hops: {String(subjDep.hopsToTerminalBasin ?? 0)}
                            </span>
                          </div>
                          {asArr<string>(subjDep.chainPathSubjects).length > 0 && (
                            <div className="flex flex-wrap items-center gap-1.5">
                              {asArr<string>(subjDep.chainPathSubjects).map((nodeName, idx) => (
                                <React.Fragment key={`${nodeName}-${idx}`}>
                                  {idx > 0 && <span className="text-[#A68B5E]">→</span>}
                                  <button
                                    type="button"
                                    onClick={() => setSelectedPlanet(nodeName)}
                                    className={`rounded-lg border px-2 py-0.5 text-[11px] cursor-pointer transition-[background-color,border-color] duration-150 ${
                                      nodeName === activeRow.name
                                        ? 'border-[#3D3830]/25 bg-gradient-to-b from-[#E6DCCB] to-[#DED2BD] font-bold text-[#2F2A22]'
                                        : 'border-[#DED6C8] bg-[#FFFFFF] font-semibold text-[#3D3830] hover:border-[#B8965A]'
                                    }`}
                                  >
                                    {nodeName}
                                  </button>
                                </React.Fragment>
                              ))}
                            </div>
                          )}
                          {subjDep.qualitativeSummary && (
                            <p className="text-[11.5px] text-[#5C5449] leading-relaxed">
                              {humanizeCopyText(String(subjDep.qualitativeSummary), lab)}
                            </p>
                          )}
                        </div>
                      ) : (
                        <p className="text-xs text-[#716B60]">
                          Sign dispositor flows via Star Lord {activeRow.nakshatraLord}.
                        </p>
                      )}
                    </div>

                    {/* Divisional Standing & Harmonic Placement */}
                    <div className="min-w-0 rounded-2xl border border-[#DED6C8] bg-[#FAF7F2] ci-cq-card-pad space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Layers className="h-4 w-4 text-[#B8965A]" />
                          <h4 className="ci-display text-[17px] font-semibold text-[#3D3830]">
                            Divisional Standing &amp; Vimshopaka
                          </h4>
                        </div>
                        <button
                          type="button"
                          onClick={() => setExplorerTab('divisional')}
                          className="text-[11px] font-bold text-[#8B6D34] hover:text-[#3D3830] cursor-pointer"
                        >
                          All Vargas →
                        </button>
                      </div>

                      {!activeRow.isNode && (
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-[#5C5449]">
                              D1 → D9 Harmonic Consistency ({activeRow.isVargottama ? 'Vargottama' : activeRow.d9Dignity})
                            </span>
                            <span className="ci-num font-semibold text-[#3D3830]">
                              {activeRow.vimshopakaPct != null
                                ? `${activeRow.vimshopakaPct}% Vimshopaka`
                                : 'Vimshopaka —'}
                            </span>
                          </div>
                          {activeRow.vimshopakaPct != null && (
                            <div className="h-2.5 w-full rounded-full bg-[#EBE5DA] overflow-hidden">
                              <div
                                className="h-full rounded-full bg-[#2D6A4F]"
                                style={{
                                  width: `${Math.max(4, Math.min(100, activeRow.vimshopakaPct))}%`,
                                }}
                              />
                            </div>
                          )}
                        </div>
                      )}

                      {divisionalPlacements.length > 0 ? (
                        <div className="ci-cq-grid-western-big4 gap-2">
                          {divisionalPlacements.slice(0, 8).map((dp) => (
                            <div
                              key={dp.division}
                              className="rounded-xl border border-[#DED6C8] bg-[#FDFBF7] px-2.5 py-2 text-xs"
                            >
                              <span className="ci-num text-[10.5px] font-bold text-[#8B6D34] block">
                                {dp.division}
                              </span>
                              <span className="font-semibold text-[#3D3830]">{dp.sign}</span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-[#716B60]">
                          D1 {activeRow.fullSign} · D9 {activeRow.d9Sign} ({activeRow.d9Dignity})
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Bento Row C: Collapsible Analytical Trace & 6-Fold Virupas */}
                <BentoAccordion
                  title={
                    activeRow.isNode
                      ? `Nodal Analytical Trace & Modification Ledger (${pmlEntries.length})`
                      : `Shadbala 6-Fold Virupas & Analytical Trace (${pmlEntries.length})`
                  }
                  subtitle={
                    activeRow.isNode
                      ? 'PML cancellations, compensations & nodal sensitivity audit'
                      : 'Sthana · Dig · Kala · Cheshta · Naisargika · Drik + Original → Residual'
                  }
                  icon={ShieldCheck}
                  defaultOpen={false}
                >
                  {!activeRow.isNode && (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-semibold uppercase tracking-wider text-[#716B60]">
                          Shadbala 6-Fold Breakdown (Virupas)
                        </span>
                        <span className="ci-num font-semibold text-[#3D3830]">
                          {sixFold && typeof sixFold.totalVirupas === 'number'
                            ? `${Number(sixFold.totalVirupas).toFixed(1)} Virupas (${
                                activeRow.shadbalaRupas?.toFixed(2) ?? '—'
                              } R)`
                            : activeRow.shadbalaRupas != null
                            ? `${activeRow.shadbalaRupas.toFixed(2)} Rupas`
                            : 'Unavailable'}
                        </span>
                      </div>

                      {sixFoldRows.length > 0 ? (
                        <div className="ci-cq-grid-kpi gap-2">
                          {sixFoldRows.map((sf) => {
                            const pct =
                              sf.val != null && sf.max > 0
                                ? Math.max(4, Math.min(100, Math.round((sf.val / sf.max) * 100)))
                                : 0;
                            return (
                              <div
                                key={sf.key}
                                className="rounded-xl border border-[#DED6C8] bg-[#FDFBF7] px-2.5 py-2 space-y-1.5"
                              >
                                <div className="flex items-center justify-between gap-1 text-[11px]">
                                  <span className="text-[#5C5449] truncate">{sf.label}</span>
                                  <span className="ci-num font-semibold text-[#3D3830]">
                                    {sf.val != null ? sf.val.toFixed(1) : '—'}
                                  </span>
                                </div>
                                <div className="h-1.5 w-full rounded-full bg-[#EBE5DA] overflow-hidden">
                                  <div
                                    className="h-full rounded-full bg-[#B8965A]"
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <p className="text-[11px] text-[#716B60]">
                          6-fold sub-component Virupas unavailable for this calculation record.
                        </p>
                      )}
                    </div>
                  )}

                  <ModificationLedgerView
                    entries={pmlEntries}
                    isLabMode={lab}
                    onInspectEntity={onInspectEntity}
                    emptyMessage={
                      lab
                        ? `No K05 mitigation, I05 cancellation, or I06 compensation rules triggered specifically for ${activeRow.name}.`
                        : `No cancellation or mitigating support rules triggered specifically for ${activeRow.name}.`
                    }
                  />
                </BentoAccordion>
              </div>
            )}

            {/* ── TAB 2: 5D HEALTH & MULTI-PLANET RADAR + SCATTER QUADRANT ── */}
            {explorerTab === 'health' && (
              <div className="space-y-5 min-w-0">
                <div className="ci-cq-chart-pair gap-5 items-start">
                  <MultiaxisRadarChart
                    dimensionTag={primaryRadar.dimensionTag}
                    title={
                      activeRow.isNode
                        ? lab
                          ? `${activeRow.name} — 7D Nodal Condition (NCI)`
                          : `${activeRow.name} — Nodal Condition Radar`
                        : lab
                        ? `${activeRow.name} — 5D Planetary Health (PHI)`
                        : `${activeRow.name} — 5-Axis Health Radar`
                    }
                    subtitle={
                      activeOverlayRows.length > 0
                        ? `Comparing ${activeRow.name} vs ${activeOverlayRows
                            .map((o) => o.name)
                            .join(' & ')} · Zero composite averaging`
                        : 'Click any vertex or axis row to highlight its underlying evidence'
                    }
                    axes={primaryRadar.axes}
                    series={radarSeries}
                    selectedAxisId={selectedPhiAxisId}
                    onSelectAxis={setSelectedPhiAxisId}
                    onInspectEntity={onInspectEntity}
                    headerAction={
                      compatibleOverlayCandidates.length > 0 ? (
                        <div className="flex flex-wrap items-center gap-1">
                          <span className="text-[10.5px] text-[#716B60] mr-0.5">Overlay:</span>
                          <button
                            type="button"
                            onClick={() => {
                              setOverlayPlanets([]);
                              setOverlayCleared(true);
                            }}
                            className={`min-h-[28px] rounded-lg border px-2 py-0.5 text-[11px] cursor-pointer ${
                              activeOverlayRows.length === 0
                                ? 'border-[#3D3830]/[0.28] bg-gradient-to-b from-[#D7C9B0] to-[#CFC0A5] font-bold text-[#2F2A22]'
                                : 'border-transparent bg-[#EBE5DA] font-semibold text-[#5C5449] hover:text-[#3D3830]'
                            }`}
                          >
                            Solo
                          </button>
                          {compatibleOverlayCandidates.slice(0, 6).map((cand) => {
                            const isOverlaid = activeOverlayRows.some((o) => o.name === cand.name);
                            return (
                              <button
                                key={cand.name}
                                type="button"
                                onClick={() => toggleOverlayCandidate(cand.name)}
                                className={`min-h-[28px] rounded-lg px-2 py-0.5 text-[11px] cursor-pointer ${
                                  isOverlaid
                                    ? 'bg-[#B8965A] font-extrabold text-[#FAF7F2]'
                                    : 'bg-[#EBE5DA] font-bold text-[#716B60] hover:text-[#3D3830]'
                                }`}
                              >
                                {cand.name.slice(0, 3)}
                              </button>
                            );
                          })}
                        </div>
                      ) : undefined
                    }
                  />

                  <div className="space-y-4">
                    {activeRow.isNode ? (
                      <VectorAxisStrip
                        title={lab ? '7D NCI Axis Grounding' : 'Nodal Condition Dimensions'}
                        axes={nciAxes}
                        isLabMode={lab}
                        compact
                        onSelectAxis={(ax) => setSelectedPhiAxisId(ax.id)}
                      />
                    ) : (
                      <VectorAxisStrip
                        title={lab ? '5D PHI Dimensional Breakdown' : '5-Axis Health Breakdown'}
                        axes={phiAxes}
                        isLabMode={lab}
                        compact
                        onSelectAxis={(ax) => setSelectedPhiAxisId(ax.id)}
                      />
                    )}

                    {activeRow.isNode ? (
                      <div className="rounded-2xl border border-[#DED6C8] bg-[#FAF7F2] p-4 text-xs space-y-1.5">
                        <p className="font-semibold text-[#3D3830]">
                          Nodal Dispositor &amp; Axis Isolation (Zero Composite / ∅ N/A Shadbala)
                        </p>
                        <p className="text-[#5C5449]">
                          {activeRow.name} routes through Sign Lord{' '}
                          <strong className="text-[#3D3830]">
                            {String(asRec(asRec(activeRow.raw.dispositorSummary).signDispositor).d1SignLord || '—')}
                          </strong>{' '}
                          and Star Lord <strong className="text-[#3D3830]">{activeRow.nakshatraLord}</strong>.
                          Shadow nodes stay isolated from classical Shadbala and Ashtakavarga scores.
                        </p>
                      </div>
                    ) : (
                      <DualChannelComparator
                        mode="support_constraint"
                        title="Supporting vs. Constraining Channels (Preserved Unsubtracted)"
                        supportValue={activeRow.supportingCount ?? 0}
                        constraintValue={activeRow.constrainingCount ?? 0}
                        supportSummary={`BAV ${activeRow.bavBindus ?? '—'}/8 · Vimshopaka ${
                          activeRow.vimshopakaPct != null ? `${activeRow.vimshopakaPct}%` : '—'
                        } · Mode: ${activeRow.competingMode}`}
                        constraintSummary={`${activeRow.linkedCirs} ${
                          lab ? 'active CIR signal(s)' : 'active contrast signal(s)'
                        } · ${
                          activeRow.isGandanta ? 'Gandanta degree watch' : activeRow.isCombust ? 'Solar combustion active' : 'Zero solar combustion'
                        }`}
                        isLabMode={lab}
                      />
                    )}
                  </div>
                </div>

                <CapacityIntegrityScatterplot
                  title="Comparative Graha Quadrant (All 9 Grahas)"
                  subtitle="Click any plotted planet to load its tearsheet · Pinned planets stay ringed · Nodes stay in N/A tray"
                  points={scatterPoints}
                  comparedEntityRefs={Array.from(new Set([...comparedEntities, activeRow.entityRef]))}
                  axisPresets={[
                    {
                      id: 'cap_dep',
                      label: 'Capacity vs Integrity',
                      xKey: 'PH-D01',
                      yKey: 'PH-D04',
                      xLabel: 'Intrinsic Capacity',
                      yLabel: 'Dependency Integrity',
                      xThreshold: 0.5,
                      yThreshold: 0.5,
                    },
                    {
                      id: 'pos_op',
                      label: 'Positional vs Operating',
                      xKey: 'PH-D02',
                      yKey: 'PH-D03',
                      xLabel: 'Positional Integrity',
                      yLabel: 'Operating Condition',
                      xThreshold: 0.5,
                      yThreshold: 0.5,
                    },
                    {
                      id: 'cap_div',
                      label: 'Capacity vs D9 Division',
                      xKey: 'PH-D01',
                      yKey: 'PH-D05',
                      xLabel: 'Intrinsic Capacity',
                      yLabel: 'Divisional Support (D9)',
                      xThreshold: 0.5,
                      yThreshold: 0.5,
                    },
                  ]}
                  onSelectEntity={(ref) => {
                    if (ref.startsWith('planet:')) {
                      const pName = ref.replace(/^planet:/, '');
                      if (allPlanetNames.includes(pName)) {
                        setSelectedPlanet(pName);
                        setSelectedPhiAxisId(null);
                      }
                    }
                    onInspectEntity(ref);
                  }}
                />
              </div>
            )}

            {/* ── TAB 3: ASPECTS, LORDSHIP FOOTPRINT & DELIVERABILITY RESPONSIBILITIES ── */}
            {explorerTab === 'authority' && (
              <div className="space-y-5 text-xs">
                <VectorAxisStrip
                  title={
                    lab
                      ? `${activeRow.name} — 10D Planetary Authority & Influence (PAI)`
                      : `${activeRow.name} — Structural Authority & Reach`
                  }
                  axes={paiAxes}
                  isLabMode={lab}
                  compact
                  onSelectAxis={() => onInspectEntity(activeRow.entityRef)}
                />

                <div className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#716B60]">
                    12-House Occupancy, Governance &amp; Parashari Aspect Footprint
                  </p>
                  <div className="ci-cq-grid-6-auto gap-2">
                    {Array.from({ length: 12 }, (_, idx) => {
                      const h = idx + 1;
                      const cell = asArr(activeFpRow?.houses).find((c) => Number(c.houseNumber) === h);
                      const types = asArr<string>(cell?.types);
                      const occ =
                        types.includes('occupied') || asArr<number>(activeFpRec.occupiedHouses).includes(h);
                      const gov =
                        types.includes('governed') || asArr<number>(activeFpRec.governedHouses).includes(h);
                      const asp =
                        types.includes('aspected') || asArr<number>(activeFpRec.aspectedHouses).includes(h);
                      const active = occ || gov || asp;
                      return (
                        <button
                          key={h}
                          type="button"
                          onClick={() => onInspectEntity(`house:${h}`)}
                          className={`rounded-xl border p-2.5 text-left cursor-pointer transition-[border-color] duration-150 ${
                            active
                              ? 'border-[#B8965A]/60 bg-[#F1ECE3]/75'
                              : 'border-[#DED6C8] bg-[#FAF7F2]/60 text-[#716B60]'
                          }`}
                        >
                          <span className="ci-num text-xs font-bold text-[#3D3830]">
                            H{h}
                          </span>
                          <span className="block text-[10.5px] font-semibold text-[#5C5449]">
                            {active
                              ? [occ ? 'Occ' : null, gov ? 'Gov' : null, asp ? 'Asp' : null]
                                  .filter(Boolean)
                                  .join(' · ')
                              : '—'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#716B60]">
                    Functional Responsibilities ({activeRow.responsibilities.length})
                  </p>
                  {activeRow.responsibilities.length === 0 ? (
                    <p className="text-[#716B60]">
                      {activeRow.isNode
                        ? 'Lunar nodes carry 0 direct house-lordship responsibilities (Chaya Graha model).'
                        : 'No discrete house-lordship responsibility profiles projected for this planet.'}
                    </p>
                  ) : (
                    <div className="ci-cq-grid-2 gap-2.5">
                      {activeRow.responsibilities.map((r, idx) => (
                        <button
                          key={String(r.responsibilityId || idx)}
                          type="button"
                          onClick={() => onInspectEntity(String(r.targetFunctionRef || activeRow.entityRef))}
                          className="rounded-xl border border-[#DED6C8] bg-[#FAF7F2] p-3 text-left hover:border-[#B8965A] transition-[border-color] duration-150 cursor-pointer text-xs"
                        >
                          <div className="flex items-center justify-between gap-2 font-bold text-[#3D3830] capitalize">
                            <span>
                              {humanize(r.kind)} → {String(r.targetFunctionRef)}
                            </span>
                            <ArrowUpRight className="h-3.5 w-3.5 text-[#716B60]" />
                          </div>
                          <p className="mt-0.5 text-[11px] text-[#716B60] capitalize">
                            Orientation: {humanize(r.orientation)} · {humanize(r.deliverabilityStatus)}
                          </p>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ── TAB 4: FULL DIVISIONAL VARGAS ── */}
            {explorerTab === 'divisional' && (
              <div className="text-xs space-y-3">
                {vargaRow ? (
                  <div className="ci-cq-grid-kpi gap-3">
                    <div className="rounded-2xl border border-[#DED6C8] bg-[#FAF7F2] p-3.5">
                      <p className="text-[#716B60]">D1 → D9 Shift</p>
                      <p className="font-semibold text-[#3D3830] mt-0.5">
                        {String(vargaRow.d1Sign)} → {String(vargaRow.d9Sign)}
                      </p>
                      <p className="text-[#716B60] mt-0.5">
                        {String(vargaRow.d1Dignity)} → {String(vargaRow.d9Dignity)}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-[#DED6C8] bg-[#FAF7F2] p-3.5">
                      <p className="text-[#716B60]">Classification</p>
                      <p className="font-semibold text-[#3D3830] capitalize mt-0.5">
                        {humanize(vargaRow.divisionalClassification)}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-[#DED6C8] bg-[#FAF7F2] p-3.5">
                      <p className="text-[#716B60]">Vimshopaka Strength</p>
                      <p className="ci-num font-semibold text-[#3D3830] mt-0.5">
                        {vargaRow.vimshopakaRatio != null
                          ? `${Math.round(Number(vargaRow.vimshopakaRatio) * 100)}%`
                          : 'Unavailable'}
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className="text-[#716B60]">
                    D1 {activeRow.fullSign} · D9 {activeRow.d9Sign} ({activeRow.d9Dignity})
                  </p>
                )}
                {divisionalPlacements.length > 0 && (
                  <div className="ci-cq-grid-6-auto gap-2">
                    {divisionalPlacements.map((dp) => (
                      <div
                        key={dp.division}
                        className="rounded-xl border border-[#DED6C8] bg-[#FAF7F2] px-3 py-2.5"
                      >
                        <span className="ci-num font-semibold text-[#8B6D34]">
                          {dp.division}
                        </span>{' '}
                        <span className="font-medium text-[#3D3830]">{dp.sign}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ── TAB 5: OPERATING CONDITION, MODIFICATION TRACE & SENSITIVITY ── */}
            {explorerTab === 'modifications' && (
              <div className="space-y-4 text-xs">
                <div className="ci-cq-grid-2 gap-3">
                  <div className="rounded-2xl border border-[#DED6C8] bg-[#FAF7F2] p-3.5 space-y-1">
                    <p className="font-semibold text-[#3D3830]">Epistemic Rules Enforced</p>
                    <p className="text-[#716B60]">
                      Independent dimensions remain uncollapsed without composite averages. Shadow nodes retain explicit ∅ N/A isolation.
                    </p>
                  </div>
                  <div className="rounded-2xl border border-[#DED6C8] bg-[#FAF7F2] p-3.5 space-y-1">
                    <p className="font-semibold text-[#3D3830]">Sensitivity &amp; Boundary Watch</p>
                    <p className="text-[#716B60]">
                      {activeRow.issue5Sensitive
                        ? '▲ Borderline classical vs modern Shadbala threshold — verify degree/rupas ratio.'
                        : activeRow.isGandanta
                        ? '▲ Gandanta junction degree — check exact birth-minute tolerance.'
                        : '✓ Condition stable across standard degree tolerance.'}
                    </p>
                  </div>
                </div>

                {!activeRow.isNode && sixFoldRows.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold uppercase tracking-wider text-[#716B60]">
                        Shadbala 6-Fold Breakdown (Virupas)
                      </span>
                      <span className="ci-num font-semibold text-[#3D3830]">
                        {sixFold && typeof sixFold.totalVirupas === 'number'
                          ? `${Number(sixFold.totalVirupas).toFixed(1)} Virupas`
                          : '—'}
                      </span>
                    </div>
                    <div className="ci-cq-grid-kpi gap-2">
                      {sixFoldRows.map((sf) => {
                        const pct =
                          sf.val != null && sf.max > 0
                            ? Math.max(4, Math.min(100, Math.round((sf.val / sf.max) * 100)))
                            : 0;
                        return (
                          <div
                            key={sf.key}
                            className="rounded-xl border border-[#DED6C8] bg-[#FAF7F2] px-3 py-2 space-y-1"
                          >
                            <div className="flex items-center justify-between gap-1 text-[11px]">
                              <span className="text-[#5C5449] truncate">{sf.label}</span>
                              <span className="ci-num font-semibold text-[#3D3830]">
                                {sf.val != null ? sf.val.toFixed(1) : '—'}
                              </span>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-[#EBE5DA] overflow-hidden">
                              <div
                                className="h-full rounded-full bg-[#B8965A]"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                <ModificationLedgerView
                  entries={pmlEntries}
                  isLabMode={lab}
                  onInspectEntity={onInspectEntity}
                  emptyMessage={
                    lab
                      ? `No K05 mitigation, I05 cancellation, or I06 compensation rules triggered specifically for ${activeRow.name}.`
                      : `No cancellation or mitigating support rules triggered specifically for ${activeRow.name}.`
                  }
                />
              </div>
            )}
          </div>
        </section>

        {/* ══ 4. BOTTOM COMPARATIVE MATRIX (9-PLANET SORTABLE TABLE SYNCED WITH INSPECTOR) ══ */}
        <section className="min-w-0 rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] ci-cq-card-pad space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="ci-display text-[18px] font-semibold tracking-tight text-[#3D3830]">
                9-Graha Comparative Reference Matrix
              </h3>
              <p className="text-[11.5px] text-[#716B60]">
                Click any row to load that planet&apos;s tearsheet and open full epistemic lineage in the Inspector
              </p>
            </div>
            <span className="ci-num text-[11px] text-[#716B60]">
              Active: {activeRow.name}
            </span>
          </div>

          <AnalyticalDataGrid
            rows={normalizedRows.all}
            columns={explorerTableColumns}
            getRowKey={(r) => r.entityRef}
            defaultSortKey="shadbalaRatio"
            defaultSortDir="desc"
            enableColumnSelector
            onRowClick={(r) => {
              setSelectedPlanet(r.name);
              setSelectedPhiAxisId(null);
              onInspectEntity(r.entityRef);
            }}
          />
        </section>
      </div>
    );
  }

  // ═════════════════════════════════════════════════════════════════════════════
  // VIEW B: AUTHORITY & INFLUENCE RANKINGS OR VULNERABILITIES & RESILIENCE
  // ═════════════════════════════════════════════════════════════════════════════
  if (
    activeDestId === 'authority-influence-rankings' ||
    activeDestId === 'planetary-vulnerabilities' ||
    activeDestId === 'planetary-resilience'
  ) {
    const isAuthority = activeDestId === 'authority-influence-rankings';
    const dispD1 = asRec(dispositorsSlice?.d1Dispositor);
    const depByPlanet = new Map<string, AnyRec>();
    for (const s of asArr<AnyRec>(dispD1.subjectDependencies)) {
      if (s.subject) depByPlanet.set(String(s.subject), s);
    }

    const displayRows =
      activePlanetFilterSet || activeHouseFilterSet
        ? normalizedRows.all.filter(matchesPanelFilter)
        : normalizedRows.all;
    const effectiveDisplayRows = displayRows.length > 0 ? displayRows : normalizedRows.all;
    const displayClassical = effectiveDisplayRows.filter((r) => !r.isNode);
    const displayNodes = effectiveDisplayRows.filter((r) => r.isNode);

    return (
      <div className="ci-cq min-w-0 space-y-5">
        {viewJumpStrip}
        {panelContext && (
          <PanelContextBar
            panelContext={panelContext}
            currentEntityRef={boundPlanet ? `planet:${boundPlanet}` : undefined}
            currentEntityLabel={boundPlanet || undefined}
            filterDescription={panelFilterSummary}
            filterCleared={filterCleared}
            onShowAll={() => setFilterCleared(true)}
            onReapplyFilter={() => setFilterCleared(false)}
          />
        )}

        {isAuthority ? (
          <div className="space-y-4">
            <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] ci-cq-card-pad space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="ci-display text-[18px] font-semibold text-[#3D3830]">
                    {lab
                      ? '10D Planetary Authority & Structural Influence (PAI)'
                      : 'Planetary Authority & Structural Influence'}
                  </h2>
                  <p className="text-xs text-[#716B60]">
                    {lab
                      ? 'House governance weight, network reach, and dispositor reach tracked alongside PAI axes.'
                      : 'House governance weight, network reach, and dispositor reach tracked alongside structural authority axes.'}
                  </p>
                </div>
                {comparedEntities.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onNavigateView('tools', 'compare-entities')}
                    className="rounded-xl border border-[#B8965A]/50 bg-[#FAF7F2] px-3 py-1.5 text-xs font-bold text-[#3D3830] hover:border-[#3D3830] cursor-pointer"
                  >
                    Compare Pinned ({comparedEntities.length}/3) →
                  </button>
                )}
              </div>
              <div className="ci-cq-chart-pair gap-4">
                {effectiveDisplayRows.map((p) => {
                  const isPinned = comparedEntities.includes(p.entityRef);
                  const disablePin = !isPinned && comparedEntities.length >= 3;
                  const isBound = boundPlanet === p.name;
                  const dep = depByPlanet.get(p.name);
                  const directDisp = dep
                    ? String(dep.directDispositorSubject || 'Self')
                    : p.nakshatraLord;
                  const hops = dep && dep.hopsToTerminalBasin != null ? Number(dep.hopsToTerminalBasin) : null;
                  const reachPct =
                    p.reachabilityShare != null
                      ? `${Math.round(p.reachabilityShare <= 1 ? p.reachabilityShare * 100 : p.reachabilityShare)}%`
                      : null;

                  return (
                    <div
                      key={p.name}
                      className={`rounded-2xl border p-4 space-y-3 min-w-0 ${
                        isBound
                          ? 'border-[#B8965A] ring-1 ring-[#B8965A]/45 bg-[#F1ECE3]/55'
                          : 'border-[#DED6C8] bg-[#FAF7F2]'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2 min-w-0">
                          <button
                            type="button"
                            onClick={() => openPlanetExplorer(p.name)}
                            className="ci-display text-[15px] font-bold text-[#3D3830] hover:text-[#8B6D34] cursor-pointer"
                          >
                            {GRAHA_GLYPHS[p.name]?.symbol} {p.name}
                          </button>
                          {isBound && (
                            <span className="rounded-full border border-[#B8965A]/50 bg-[#FDFBF7] px-2 py-0.5 text-[10px] font-bold text-[#8B6D34]">
                              Bound
                            </span>
                          )}
                          {p.isYogakaraka && (
                            <span className="rounded-full border border-[#2D6A4F]/30 bg-[rgba(45,106,79,0.08)] px-2 py-0.5 text-[10px] font-bold text-[#2D6A4F]">
                              Yogakaraka
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onInspectEntity(p.entityRef)}
                            className="rounded-lg border border-[#DED6C8] bg-[#FDFBF7] px-2 py-0.5 text-[10.5px] font-bold text-[#3D3830] hover:border-[#B8965A] cursor-pointer"
                          >
                            Inspect
                          </button>
                          <button
                            type="button"
                            onClick={() => openPlanetExplorer(p.name)}
                            className="rounded-lg border border-[#DED6C8] bg-[#FDFBF7] px-2 py-0.5 text-[10.5px] font-bold text-[#8B6D34] hover:border-[#B8965A] cursor-pointer"
                          >
                            Explorer ↗
                          </button>
                          <button
                            type="button"
                            disabled={disablePin}
                            onClick={() => toggleComparedEntity(p.entityRef)}
                            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[10.5px] ${
                              isPinned
                                ? 'border-[#B8965A] bg-[#F1ECE3] font-extrabold text-[#3D3830] cursor-pointer'
                                : disablePin
                                ? 'border-[#DED6C8] font-semibold text-[#8B8275]/50 cursor-not-allowed'
                                : 'border-[#DED6C8] bg-[#FDFBF7] font-bold text-[#716B60] hover:text-[#3D3830] cursor-pointer'
                            }`}
                          >
                            <Pin className="h-2.5 w-2.5" />
                            <span>{isPinned ? 'Pinned' : 'Pin'}</span>
                          </button>
                        </div>
                      </div>

                      {/* Governance, Network/Karaka Reach, and Dispositor Reach Strip */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 rounded-xl border border-[#DED6C8]/80 bg-[#FDFBF7] p-2.5 text-[11px]">
                        <div className="min-w-0">
                          <span className="block text-[9.5px] font-semibold uppercase tracking-wider text-[#716B60]">
                            House Governance
                          </span>
                          <span className="font-semibold text-[#3D3830] truncate block">
                            {p.isNode
                              ? 'Chaya (No Lordship)'
                              : p.governedHouses.length > 0
                              ? `H${p.governedHouses.join(', H')} · ${p.role}`
                              : p.role}
                          </span>
                        </div>
                        <div className="min-w-0">
                          <span className="block text-[9.5px] font-semibold uppercase tracking-wider text-[#716B60]">
                            Network &amp; Karaka
                          </span>
                          <span className="ci-num font-semibold text-[#3D3830] truncate block">
                            {p.uniqueConnectedD1 != null
                              ? `${p.uniqueConnectedD1} D1 links · ${p.respCount} paths`
                              : `${p.linkedCirs} active signals`}
                            {reachPct ? ` (${reachPct})` : ''}
                          </span>
                        </div>
                        <div className="min-w-0">
                          <span className="block text-[9.5px] font-semibold uppercase tracking-wider text-[#716B60]">
                            Dispositor Reach
                          </span>
                          <span className="ci-num font-semibold text-[#3D3830] truncate block">
                            {dep
                              ? `Via ${directDisp}${
                                  hops != null && hops > 0
                                    ? ` (${hops}h)`
                                    : dep.isInCycle
                                    ? ' (Cycle)'
                                    : ' (Sink)'
                                }`
                              : `Star: ${p.nakshatraLord}`}
                          </span>
                        </div>
                      </div>

                      <VectorAxisStrip
                        compact
                        isLabMode={lab}
                        axes={p.paiVec.map((v) => ({
                          id: String(v.dimensionId),
                          label: PAI_HUMAN_LABELS[String(v.dimensionId)] || String(v.dimensionId),
                          value: typeof v.scalarValue === 'number' ? v.scalarValue : null,
                          state: (v.measurementState as VectorAxisItem['state']) || 'measured',
                          polarity: 'structural',
                        }))}
                        onSelectAxis={() => onInspectEntity(p.entityRef)}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] ci-cq-card-pad space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="ci-display text-[18px] font-semibold text-[#3D3830]">
                    Planetary Constraint &amp; Affliction Exposure Ledger
                  </h2>
                  <p className="text-xs text-[#716B60]">
                    Vulnerabilities remain transparently documented alongside D9 resilience without cancelling them out.
                  </p>
                </div>
                {comparedEntities.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onNavigateView('tools', 'compare-entities')}
                    className="rounded-xl border border-[#B8965A]/50 bg-[#FAF7F2] px-3 py-1.5 text-xs font-bold text-[#3D3830] hover:border-[#3D3830] cursor-pointer"
                  >
                    Compare Pinned ({comparedEntities.length}/3) →
                  </button>
                )}
              </div>
              <div className="space-y-2.5">
                {displayClassical.map((p) => {
                  const flags = [
                    p.isCombust ? 'Combust (Solar Asta)' : null,
                    p.passesBphsMin === false ? 'Shadbala below BPHS minimum' : null,
                    p.issue5Sensitive
                      ? lab
                        ? 'Issue #5 boundary flip sensitivity'
                        : 'Borderline classical vs. modern strength threshold'
                      : null,
                    p.isGandanta ? 'Gandanta junction degree' : null,
                    p.dignity.toLowerCase().includes('debilit') || p.dignity.toLowerCase().includes('enemy')
                      ? `Dignity strain (${p.dignity})`
                      : null,
                    p.linkedCirs > 0
                      ? lab
                        ? `${p.linkedCirs} K07 competing channel conflict(s)`
                        : `${p.linkedCirs} competing channel signal(s)`
                      : null,
                  ].filter(Boolean);
                  const isPinned = comparedEntities.includes(p.entityRef);
                  const disablePin = !isPinned && comparedEntities.length >= 3;
                  const isBound = boundPlanet === p.name;

                  return (
                    <div
                      key={p.name}
                      className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs ${
                        isBound
                          ? 'border-[#B8965A] ring-1 ring-[#B8965A]/45 bg-[#F1ECE3]/55'
                          : 'border-[#DED6C8] bg-[#FAF7F2]'
                      }`}
                    >
                      <div className="space-y-0.5 min-w-0">
                        <p className="font-semibold text-[#3D3830]">
                          <span className="mr-1.5 text-[#A68B5E]">{GRAHA_GLYPHS[p.name]?.symbol}</span>
                          {p.name} ({p.sign} · H{p.house ?? '—'})
                          {isBound ? ' · Bound' : ''}
                        </p>
                        <p className="text-[#716B60]">
                          {flags.length > 0 ? `▲ ${flags.join(' · ')}` : '✓ No structural constraint flags detected'}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="ci-num text-[#9E4438]">
                          −{p.constrainingCount ?? 0} strain
                        </span>
                        <button
                          type="button"
                          disabled={disablePin}
                          onClick={() => toggleComparedEntity(p.entityRef)}
                          className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] ${
                            isPinned
                              ? 'border-[#B8965A] bg-[#F1ECE3] font-extrabold text-[#3D3830] cursor-pointer'
                              : disablePin
                              ? 'border-[#DED6C8] font-semibold text-[#8B8275]/50 cursor-not-allowed'
                              : 'border-[#DED6C8] bg-[#FDFBF7] font-bold text-[#716B60] hover:text-[#3D3830] cursor-pointer'
                          }`}
                        >
                          <Pin className="h-3 w-3" />
                          <span>{isPinned ? 'Pinned' : 'Pin'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onInspectEntity(p.entityRef)}
                          className="rounded-lg border border-[#DED6C8] bg-[#FDFBF7] px-2.5 py-1 font-bold text-[#3D3830] hover:border-[#B8965A] cursor-pointer"
                        >
                          Inspect
                        </button>
                        <button
                          type="button"
                          onClick={() => openPlanetExplorer(p.name)}
                          className="rounded-lg border border-[#DED6C8] bg-[#FDFBF7] px-2.5 py-1 font-bold text-[#8B6D34] hover:border-[#B8965A] cursor-pointer"
                        >
                          Explorer ↗
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] ci-cq-card-pad space-y-4">
              <div>
                <h2 className="ci-display text-[18px] font-semibold text-[#3D3830]">
                  Divisional Backing, Vargottama &amp; Independent Support
                </h2>
                <p className="text-xs text-[#716B60]">
                  Highlights planets supported by D9 Navamsa elevation, Own Sign anchors, or benefic protection.
                </p>
              </div>
              <div className="ci-cq-grid-2 gap-3.5">
                {displayClassical.map((p) => {
                  const divScore = p.phiMap['PH-D05']?.val;
                  const isBound = boundPlanet === p.name;
                  return (
                    <div
                      key={p.name}
                      className={`rounded-2xl border p-4 space-y-2 text-xs ${
                        isBound
                          ? 'border-[#B8965A] ring-1 ring-[#B8965A]/45 bg-[#F1ECE3]/55'
                          : 'border-[#DED6C8] bg-[#FAF7F2]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="ci-display text-[15px] font-semibold text-[#3D3830]">
                          {GRAHA_GLYPHS[p.name]?.symbol} {p.name}
                        </span>
                        <span className="ci-num text-[#2D6A4F] font-semibold">
                          +{p.supportingCount ?? 0} supporting
                        </span>
                      </div>
                      <p className="text-[#716B60]">
                        D1 {p.dignity} → D9 {p.d9Sign} ({p.d9Dignity})
                        {p.isVargottama ? ' · Vargottama alignment' : ''}
                      </p>
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <span className="ci-num text-[#3D3830]">
                          {lab ? 'PH-D05 Divisional:' : 'Divisional Support:'}{' '}
                          {divScore != null ? `${Math.round(divScore * 100)}%` : '—'}
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onInspectEntity(p.entityRef)}
                            className="text-[#3D3830] font-bold hover:text-[#8B6D34] cursor-pointer"
                          >
                            Inspect
                          </button>
                          <button
                            type="button"
                            onClick={() => openPlanetExplorer(p.name)}
                            className="text-[#8B6D34] font-bold hover:text-[#3D3830] cursor-pointer"
                          >
                            Explorer ↗
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {displayNodes.length > 0 && (
                <div className="border-t border-[#DED6C8] pt-3 space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#716B60]">
                    Lunar Nodes (Chaya Graha Axis Resilience)
                  </p>
                  <div className="ci-cq-grid-2 gap-3">
                    {displayNodes.map((n) => {
                      const isBound = boundPlanet === n.name;
                      return (
                        <div
                          key={n.name}
                          className={`rounded-2xl border p-3.5 text-xs space-y-1.5 ${
                            isBound
                              ? 'border-[#B8965A] ring-1 ring-[#B8965A]/45 bg-[#F1ECE3]/55'
                              : 'border-[#DED6C8] bg-[#FAF7F2]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-[#3D3830]">
                              {GRAHA_GLYPHS[n.name]?.symbol} {n.name} ({n.sign} · H{n.house ?? '—'})
                            </span>
                            <button
                              type="button"
                              onClick={() => openPlanetExplorer(n.name)}
                              className="text-[#8B6D34] font-bold hover:text-[#3D3830] cursor-pointer"
                            >
                              Explorer ↗
                            </button>
                          </div>
                          <p className="text-[11px] text-[#5C5449]">
                            {n.dignity} · Star Lord: {n.nakshatraLord} · {n.linkedCirs} active conflict signal(s)
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ═════════════════════════════════════════════════════════════════════════════
  // VIEW C: UNIFIED PLANETARY COMPARISON, STRENGTH & HEALTH MATRIX (Default)
  // ═════════════════════════════════════════════════════════════════════════════
  const evaluatedBphs = normalizedRows.classical.filter((r) => r.passesBphsMin !== null).length;
  const passingBphs = normalizedRows.classical.filter((r) => r.passesBphsMin === true).length;
  const totalClassical = normalizedRows.classical.length;
  const bphsSummaryValue =
    evaluatedBphs === 0
      ? `Unavailable (0/${totalClassical})`
      : evaluatedBphs < totalClassical
      ? `${passingBphs}/${evaluatedBphs} (${totalClassical - evaluatedBphs} N/A)`
      : `${passingBphs}/${totalClassical}`;
  const retroCount = normalizedRows.classical.filter((r) => r.isRetrograde).length;
  const vargottamaCount = normalizedRows.classical.filter((r) => r.isVargottama).length;

  return (
    <div className="ci-cq min-w-0 space-y-5">
      {viewJumpStrip}
      {panelContext && (
        <PanelContextBar
          panelContext={panelContext}
          currentEntityRef={activeRow?.entityRef}
          currentEntityLabel={activeRow?.name}
          isExploredAway={Boolean(boundPlanet && activeRow && activeRow.name !== boundPlanet)}
          onResetToBound={
            boundPlanet
              ? () => {
                  setSelectedPlanet(boundPlanet);
                  setSelectedPhiAxisId(null);
                }
              : undefined
          }
          filterDescription={panelFilterSummary}
          filterCleared={filterCleared}
          onShowAll={() => setFilterCleared(true)}
          onReapplyFilter={() => setFilterCleared(false)}
        />
      )}

      <ComparativeMatrixArchetype
        metadata={[
          { label: 'Active Frame', value: humanize(effectiveHouseFrame) },
          { label: 'Classical Planets', value: `${totalClassical}`, mono: true },
          {
            label: 'BPHS Threshold Met',
            value: bphsSummaryValue,
            mono: true,
            tone: evaluatedBphs === 0 ? undefined : 'support',
          },
          { label: 'Retrograde / Vargottama', value: `${retroCount} / ${vargottamaCount}`, mono: true },
          {
            label: 'Lunar Nodes',
            value: lab ? `${normalizedRows.nodes.length} (7D NCI)` : `${normalizedRows.nodes.length} (Nodal Axis)`,
            mono: true,
          },
        ]}
        controls={
          <div className="flex flex-wrap items-center justify-between gap-2 w-full min-w-0">
            <div className="min-w-0 flex-1 max-w-full">
              <ModuleTabBar
                items={[
                  { id: 'multidimensional', label: 'Multidimensional Condition' },
                  { id: 'authority', label: 'Authority & Influence' },
                  { id: 'deliverability', label: 'Functional Deliverability' },
                  { id: 'classical', label: 'Classical Placements & Dignities' },
                ]}
                activeId={matrixLens}
                onChange={(id) =>
                  setMatrixLens(id as 'multidimensional' | 'authority' | 'deliverability' | 'classical')
                }
                size="sm"
                variant="oat-bar"
                shape="pill"
                ariaLabel="Planetary comparison matrix lens"
              />
            </div>
            {comparedEntities.length > 0 && (
              <button
                type="button"
                onClick={() => onNavigateView('tools', 'compare-entities')}
                className="rounded-xl border border-[#B8965A]/50 bg-[#FAF7F2] px-3 py-1.5 text-xs font-bold text-[#3D3830] hover:border-[#3D3830] cursor-pointer whitespace-nowrap shrink-0"
              >
                Compare Pinned ({comparedEntities.length}/3) →
              </button>
            )}
          </div>
        }
      >
        <AnalyticalDataGrid
          rows={scopedRows}
          columns={comparisonColumns}
          getRowKey={(r) => r.entityRef}
          onRowClick={(r) => {
            handleSelectPlanet(r.name);
            onInspectEntity(r.entityRef);
          }}
          lenses={[
            { id: 'all', label: 'All 9 Grahas', count: normalizedRows.all.length },
            { id: 'classical', label: 'Classical 7', count: normalizedRows.classical.length },
            { id: 'nodes', label: lab ? 'Nodes (7D NCI)' : 'Lunar Nodes', count: normalizedRows.nodes.length },
          ]}
          activeLens={grahaScope}
          onLensChange={(id) => setGrahaScope(id as 'all' | 'classical' | 'nodes')}
          columnGroupLabels={{
            classical: 'Classical',
            phi: 'Health & Capacity',
            authority: lab ? 'Authority (PAI)' : 'Authority',
            deliverability: 'Deliverability',
          }}
          caption="Click any row to open Lineage Inspector, or select a planet below to inspect its 5D Health Profile and pin to Compare."
        />

        {activeRow && (
          <div className="min-w-0 rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] ci-cq-card-pad space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {normalizedRows.all.map((p) => {
                  const isLockedOut = isPinnedToPlanet && p.name !== boundPlanet;
                  return (
                    <button
                      key={p.name}
                      type="button"
                      disabled={isLockedOut}
                      onClick={() => handleSelectPlanet(p.name)}
                      className={`min-h-[34px] rounded-xl px-2.5 py-1 text-xs transition-[background-color,color] duration-150 ${
                        isLockedOut
                          ? 'bg-[#F1ECE3]/60 font-semibold text-[#8B8275] opacity-55 cursor-not-allowed'
                          : p.name === activeRow.name
                          ? 'border border-[#3D3830]/[0.28] bg-gradient-to-b from-[#D7C9B0] to-[#CFC0A5] font-bold text-[#2F2A22] cursor-pointer'
                          : 'bg-[#F1ECE3] font-semibold text-[#5C5449] hover:text-[#3D3830] cursor-pointer'
                      }`}
                    >
                      {p.name}
                    </button>
                  );
                })}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {(() => {
                  const isPinned = comparedEntities.includes(activeRow.entityRef);
                  const disablePin = !isPinned && comparedEntities.length >= 3;
                  return (
                    <button
                      type="button"
                      disabled={disablePin}
                      onClick={() => toggleComparedEntity(activeRow.entityRef)}
                      className={`min-h-[34px] inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-xs ${
                        isPinned
                          ? 'border-[#3E362C] bg-gradient-to-b from-[#554B3E] to-[#4C4337] font-bold text-[#FAF7F2] shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] cursor-pointer'
                          : disablePin
                          ? 'border-[#DED6C8] font-semibold text-[#8B8275]/50 cursor-not-allowed'
                          : 'border-[#DED6C8] bg-[#FFFFFF] font-bold text-[#3D3830] hover:border-[#B8965A] cursor-pointer'
                      }`}
                    >
                      <Pin className="h-3 w-3" />
                      <span>{isPinned ? 'Pinned' : 'Pin'}</span>
                    </button>
                  );
                })()}
                <button
                  type="button"
                  onClick={() => openPlanetExplorer(activeRow.name)}
                  className="min-h-[34px] rounded-xl border border-[#B8965A] px-2.5 py-1 text-xs font-bold text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
                >
                  Open {activeRow.name} Explorer →
                </button>
              </div>
            </div>

            {(() => {
              const primaryRadar = buildGrahaRadar(activeRow, 'charcoal');
              const compatibleOverlayCandidates = normalizedRows.all.filter(
                (p) => p.name !== activeRow.name && p.isNode === activeRow.isNode
              );
              const pinnedCompatRows = compatibleOverlayCandidates.filter((p) =>
                comparedEntities.includes(p.entityRef)
              );
              const manualOverlayRows = overlayPlanets
                .map((name) => compatibleOverlayCandidates.find((p) => p.name === name))
                .filter((r): r is PlanetRow => Boolean(r));
              const activeOverlayRows = (
                manualOverlayRows.length > 0
                  ? manualOverlayRows
                  : overlayCleared
                  ? []
                  : pinnedCompatRows
              ).slice(0, 2);
              const radarSeries: RadarEntitySeries[] = [
                primaryRadar.series,
                ...activeOverlayRows.map(
                  (ov, idx) => buildGrahaRadar(ov, idx === 0 ? 'bronze' : 'slate').series
                ),
              ];

              return (
                <MultiaxisRadarChart
                  dimensionTag={primaryRadar.dimensionTag}
                  title={`${activeRow.name} — ${
                    activeRow.isNode
                      ? lab
                        ? '7D Nodal Condition Intelligence (NCI)'
                        : 'Nodal Condition Radar'
                      : lab
                      ? '5D Planetary Health Vector (PHI)'
                      : '5-Axis Planetary Health Radar'
                  }`}
                  subtitle="Select any Graha above or overlay up to two entities to contrast independent dimensional axes."
                  axes={primaryRadar.axes}
                  series={radarSeries}
                  onInspectEntity={onInspectEntity}
                  headerAction={
                    compatibleOverlayCandidates.length > 0 ? (
                      <div className="flex flex-wrap items-center gap-1">
                        <span className="text-[10.5px] text-[#716B60] mr-1">Overlay:</span>
                        <button
                          type="button"
                          onClick={() => {
                            setOverlayPlanets([]);
                            setOverlayCleared(true);
                          }}
                          className={`min-h-[28px] rounded-lg border px-2 py-0.5 text-[11px] cursor-pointer ${
                            activeOverlayRows.length === 0
                              ? 'border-[#3D3830]/[0.28] bg-gradient-to-b from-[#D7C9B0] to-[#CFC0A5] font-bold text-[#2F2A22]'
                              : 'border-transparent bg-[#EBE5DA] font-semibold text-[#5C5449] hover:text-[#3D3830]'
                          }`}
                        >
                          Solo
                        </button>
                        {compatibleOverlayCandidates.slice(0, 4).map((cand) => {
                          const isOverlaid = activeOverlayRows.some((o) => o.name === cand.name);
                          return (
                            <button
                              key={cand.name}
                              type="button"
                              onClick={() => {
                                setOverlayCleared(false);
                                setOverlayPlanets((prev) => {
                                  if (prev.includes(cand.name)) {
                                    const next = prev.filter((n) => n !== cand.name);
                                    if (next.length === 0) setOverlayCleared(true);
                                    return next;
                                  }
                                  return [...prev, cand.name].slice(-2);
                                });
                              }}
                              className={`min-h-[28px] rounded-lg px-2 py-0.5 text-[11px] cursor-pointer ${
                                isOverlaid
                                  ? 'bg-[#B8965A] font-extrabold text-[#FAF7F2]'
                                  : 'bg-[#EBE5DA] font-bold text-[#716B60] hover:text-[#3D3830]'
                              }`}
                            >
                              {cand.name}
                            </button>
                          );
                        })}
                      </div>
                    ) : undefined
                  }
                />
              );
            })()}
          </div>
        )}

        {(() => {
          const rankedItems: RankedBenchmarkItem[] = [...normalizedRows.classical]
            .sort((a, b) => (b.bphsRatio ?? 0) - (a.bphsRatio ?? 0))
            .map((p) => {
              const ratio =
                p.bphsRatio ??
                (p.shadbalaRupas && p.bphsMinRupas
                  ? p.shadbalaRupas / p.bphsMinRupas
                  : 0);
              return {
                id: p.name,
                entityRef: p.entityRef,
                label: `${GRAHA_GLYPHS[p.name]?.symbol || ''} ${p.name}`.trim(),
                subtitle: `${p.sign} · H${p.house ?? '—'} · ${p.dignity} · BAV ${
                  p.bavBindus != null ? `${p.bavBindus}/8` : '—'
                } · Vim ${p.vimshopakaPct != null ? `${p.vimshopakaPct}%` : '—'}`,
                value: ratio,
                formattedValue: ratio > 0 ? `${ratio.toFixed(2)}×` : 'N/A',
                secondaryMetric:
                  p.shadbalaRupas != null ? `${p.shadbalaRupas.toFixed(2)} R` : undefined,
                polarity:
                  p.passesBphsMin === true
                    ? 'support'
                    : p.passesBphsMin === false
                    ? 'constraint'
                    : p.bphsRatio == null
                    ? 'neutral'
                    : p.bphsRatio >= 1
                    ? 'support'
                    : 'mixed',
              };
            });

          const excludedNodesTray: RankedExcludedItem[] = normalizedRows.nodes.map((n) => ({
            id: n.name,
            entityRef: n.entityRef,
            label: `${GRAHA_GLYPHS[n.name]?.symbol || ''} ${n.name}`.trim(),
            reason: `${n.fullSign} (H${n.house ?? '—'}) · ${n.nakshatra} · ${n.dignity} ${
              lab ? '— 7D Nodal Condition only' : '— Nodal Axis model (Shadbala N/A)'
            }`,
          }));

          return (
            <section className="min-w-0 rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] ci-cq-card-pad">
              <RankedBenchmarkStrip
                title="Shadbala, Ashtakavarga & Vimshopaka Capacity Rankings"
                subtitle="Classical 7 Grahas ranked against 1.00× BPHS Rupa minimum; Lunar Nodes isolated cleanly below."
                items={rankedItems}
                threshold={{ value: 1.0, label: '1.00× BPHS Min' }}
                excludedItems={excludedNodesTray}
                excludedLabel="Not Applicable (Shadow Node)"
                comparedEntityRefs={comparedEntities}
                onToggleCompare={toggleComparedEntity}
                onInspectEntity={onInspectEntity}
              />
            </section>
          );
        })()}

        <CapacityIntegrityScatterplot
          title="Planetary Intrinsic Capacity vs. Integrity Map"
          subtitle="Spot strong-but-constrained planets (bottom-right) directly without composite collapsing."
          comparedEntityRefs={comparedEntities}
          onSelectEntity={onInspectEntity}
          axisPresets={[
            {
              id: 'cap-vs-dep',
              label: 'Capacity vs. Dependency',
              xKey: 'PH-D01',
              yKey: 'PH-D04',
              xLabel: lab ? 'Intrinsic Capacity (PH-D01)' : 'Intrinsic Capacity',
              yLabel: lab ? 'Dependency Integrity (PH-D04)' : 'Dependency Integrity',
            },
            {
              id: 'cap-vs-div',
              label: 'Capacity vs. Divisional',
              xKey: 'PH-D01',
              yKey: 'PH-D05',
              xLabel: lab ? 'Intrinsic Capacity (PH-D01)' : 'Intrinsic Capacity',
              yLabel: lab ? 'Divisional Support (PH-D05)' : 'Divisional Support',
            },
            {
              id: 'pos-vs-cond',
              label: 'Position vs. Operating',
              xKey: 'PH-D02',
              yKey: 'PH-D03',
              xLabel: lab ? 'Positional Integrity (PH-D02)' : 'Positional Integrity',
              yLabel: lab ? 'Operating Condition (PH-D03)' : 'Operating Condition',
            },
          ]}
          points={scatterPoints}
        />
      </ComparativeMatrixArchetype>
    </div>
  );
};

export default PlanetaryIntelligenceWorkspace;
