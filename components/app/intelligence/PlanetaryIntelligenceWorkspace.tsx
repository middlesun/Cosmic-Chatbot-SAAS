import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, ChevronDown, ChevronUp, Pin } from 'lucide-react';
import Tooltip from '../Tooltip';
import AnalyticalDataGrid, { BlockedCellValue, type AnalyticalGridColumn } from './AnalyticalDataGrid';
import AvailabilityStateBadge from './AvailabilityStateBadge';
import CapacityIntegrityScatterplot, { type ScatterPoint } from './CapacityIntegrityScatterplot';
import DualChannelComparator from './DualChannelComparator';
import { useIntelligence } from './IntelligenceContext';
import ModificationLedgerView, { type ModificationFlowEntry } from './ModificationLedgerView';
import MultiaxisRadarChart, {
  type RadarAxisDef,
  type RadarEntitySeries,
} from './MultiaxisRadarChart';
import {
  ArchetypeMetadataStrip,
  ComparativeMatrixArchetype,
} from './PageArchetypeShells';
import RankedBenchmarkStrip, {
  type RankedBenchmarkItem,
  type RankedExcludedItem,
} from './RankedBenchmarkStrip';
import VectorAxisStrip, { type VectorAxisItem } from './VectorAxisStrip';
import { buildLabPlanetColumns } from './lab/LabComparisonColumn';
import {
  formatMechanismLabel,
  humanizeCopyText,
} from './humanizeIntelligence';
import {
  formatShortSign,
  type ChartIntelligenceHouseFrame,
  type ChartIntelligencePillarId,
  type ChartIntelligenceViewId,
  type IntelligenceViewDef,
  type LabPlanetOverlayEntryClient,
} from './intelligenceTypes';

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
  Saturn: { symbol: '♄', sanskrit: 'Shani', tagline: 'Endurance, structural discipline & long-arc mastery' },
  Rahu: { symbol: '☊', sanskrit: 'Rahu (North Node)', tagline: 'Amplification node · Sign & Nakshatra-disposited axis' },
  Ketu: { symbol: '☋', sanskrit: 'Ketu (South Node)', tagline: 'Detachment node · Sign & Nakshatra-disposited axis' },
};

const EXPLORER_SUBTABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'health', label: 'Health & Capacity' },
  { id: 'dignity', label: 'Dignity & Operating' },
  { id: 'authority', label: 'Structural Authority' },
  { id: 'footprint', label: 'House Footprint' },
  { id: 'responsibilities', label: 'Responsibilities' },
  { id: 'dependencies', label: 'Dependencies' },
  { id: 'modifications', label: 'Modifications' },
  { id: 'divisional', label: 'Divisional' },
  { id: 'evidence', label: 'Evidence' },
] as const;

type ExplorerSubtabId = (typeof EXPLORER_SUBTABS)[number]['id'];

const PAI_HUMAN_LABELS: Record<string, string> = {
  'PA-D01': 'Intrinsic Health',
  'PA-D02': 'Positional Authority',
  'PA-D03': 'Functional Role',
  'PA-D04': 'Dispositional Hub',
  'PA-D05': 'House Governance',
  'PA-D06': 'Configuration Load',
  'PA-D07': 'Aspectual Reach',
  'PA-D08': 'Network Centrality',
  'PA-D09': 'Domain Responsibility',
  'PA-D10': 'Divisional Continuity',
};

const NCI_HUMAN_LABELS: Record<string, string> = {
  'NC-D01': 'Sign Dispositor Backing',
  'NC-D02': 'Stellar Dispositor Backing',
  'NC-D03': 'House Axis Grounding',
  'NC-D04': 'Conjunction Exposure',
  'NC-D05': 'Aspectual Modulation',
  'NC-D06': 'Nodal Boundary Margin',
  'NC-D07': 'D9 Nodal Congruence',
};

const QUICK_PLANET_VIEWS: Array<{ id: ChartIntelligenceViewId; label: string }> = [
  { id: 'planetary-comparison-matrix', label: 'Comparison & Health' },
  { id: 'planet-by-planet-explorer', label: 'Planet Explorer' },
  { id: 'authority-influence-rankings', label: 'Authority & Influence' },
  { id: 'planetary-vulnerabilities', label: 'Vulnerabilities & Resilience' },
];

export interface PlanetaryIntelligenceWorkspaceProps {
  destination?: IntelligenceViewDef;
  data: AnyRec;
  houseFrame: ChartIntelligenceHouseFrame;
  isLabMode?: boolean;
  onInspectEntity: (ref: string) => void;
  onNavigateView: (pillar: ChartIntelligencePillarId, view: ChartIntelligenceViewId) => void;
}

const PlanetaryIntelligenceWorkspace: React.FC<PlanetaryIntelligenceWorkspaceProps> = ({
  destination,
  data,
  houseFrame,
  isLabMode,
  onInspectEntity,
  onNavigateView,
}) => {
  const lab = Boolean(isLabMode);
  const { getCachedSlice, loadSlice, comparedEntities, toggleComparedEntity } = useIntelligence();

  const classical = useMemo(() => asArr(data.classicalPlanets), [data.classicalPlanets]);
  const nodes = useMemo(() => asArr(data.lunarNodes), [data.lunarNodes]);
  const jointNodalAxis = useMemo(() => asRec(data.jointNodalAxisSummary), [data.jointNodalAxisSummary]);
  const relSummary = useMemo(() => asRec(data.relationalSummary), [data.relationalSummary]);

  const activeDestId = destination?.id || 'planetary-comparison-matrix';

  // Default Planet Explorer to Saturn (Phase 3 Flagship Benchmark)
  const [selectedPlanet, setSelectedPlanet] = useState<string>('Saturn');
  const [overlayPlanets, setOverlayPlanets] = useState<string[]>([]);
  const [overlayCleared, setOverlayCleared] = useState<boolean>(false);
  const [selectedPhiAxisId, setSelectedPhiAxisId] = useState<string | null>(null);
  const [showSixFoldAndLedger, setShowSixFoldAndLedger] = useState<boolean>(true);
  const [explorerTab, setExplorerTab] = useState<ExplorerSubtabId>('dignity');
  const [matrixLens, setMatrixLens] = useState<
    'multidimensional' | 'authority' | 'deliverability' | 'classical'
  >('multidimensional');
  const [grahaScope, setGrahaScope] = useState<'all' | 'classical' | 'nodes'>('all');
  const [saturnImgFailed, setSaturnImgFailed] = useState<boolean>(false);

  // Sync selected planet if data loads and current selection isn't found
  const allPlanetNames = useMemo(
    () => [
      ...classical.map((p) => String(p.planet)),
      ...nodes.map((n) => String(n.planet)),
    ],
    [classical, nodes]
  );

  useEffect(() => {
    if (allPlanetNames.length > 0 && !allPlanetNames.includes(selectedPlanet)) {
      setSelectedPlanet(allPlanetNames.includes('Saturn') ? 'Saturn' : allPlanetNames[0]);
    }
  }, [allPlanetNames, selectedPlanet]);

  // Auto-load auxiliary slices when entering Planet-by-Planet Explorer so Primary Dependency & Modifications populate immediately
  useEffect(() => {
    if (activeDestId !== 'planet-by-planet-explorer') return;
    void loadSlice('dispositors');
    void loadSlice('modifications');
    void loadSlice('vargas');
  }, [activeDestId, loadSlice]);

  const dispositorsSlice = getCachedSlice('dispositors')?.data ?? null;
  const modificationsSlice = getCachedSlice('modifications')?.data ?? null;
  const vargasSlice = getCachedSlice('vargas')?.data ?? null;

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
        passesBphsMin: typeof sb.passesBphsMin === 'boolean' ? sb.passesBphsMin : null,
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

  const scopedRows = useMemo(() => {
    if (grahaScope === 'classical') return normalizedRows.classical;
    if (grahaScope === 'nodes') return normalizedRows.nodes;
    return normalizedRows.all;
  }, [grahaScope, normalizedRows]);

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
        dimensionTag: '7D NCI',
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

    const PHI_PLAIN: Record<string, string> = {
      'PH-D01': 'Intrinsic Capacity',
      'PH-D02': 'Positional Integrity',
      'PH-D03': 'Operating Condition',
      'PH-D04': 'Dependency Integrity',
      'PH-D05': 'Divisional Support',
    };
    const axes: RadarAxisDef[] = row.phiDims.map((d) => {
      const id = normalizeDimId(d.dimensionId);
      const label = lab
        ? `${id} · ${String(d.dimensionKey || PHI_PLAIN[id] || id)}`
        : PHI_PLAIN[id] || String(d.dimensionKey || id);
      return {
        id,
        label,
        shortLabel: (PHI_PLAIN[id] || String(d.dimensionKey || id)).split(' ')[0],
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
      dimensionTag: '5D PHI',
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
    setExplorerTab('dignity');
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
        <div className="flex items-center justify-between gap-2 min-w-[130px]">
          <span className="font-semibold text-[#302E29]">
            <span className="mr-1.5 text-[#A68B5E]">{GRAHA_GLYPHS[r.name]?.symbol || '●'}</span>
            {r.name}
          </span>
          <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[10px] text-[#716B60]">
            {r.kind}
          </span>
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
            {r.sign}{' '}
            <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[#716B60]">
              {r.dms}
            </span>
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
            {r.isVargottama ? ' · ✓ Vargottama' : ''}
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
            <span>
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
          ) : (
            <BlockedCellValue label="Pending" />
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
          ) : (
            <BlockedCellValue label="Pending" />
          ),
      },
      {
        key: 'channels',
        label: 'Support / Strain',
        columnGroup: 'phi',
        render: (r) =>
          r.supportingCount != null || r.constrainingCount != null ? (
            <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums">
              <span className="text-[#477D64]">+{r.supportingCount ?? 0}</span>
              {' / '}
              <span className="text-[#A65349]">−{r.constrainingCount ?? 0}</span>
            </span>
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
            <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums">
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
            <span className="text-[#A65349] font-medium">{r.linkedCirs} active</span>
          ) : (
            <span className="text-[#477D64]">0 linked</span>
          ),
      },
    ];

    let cols: AnalyticalGridColumn<PlanetRow>[];
    if (matrixLens === 'authority') {
      cols = [baseNameCol, ...authorityCols, ...classicalCols.slice(0, 2)];
    } else if (matrixLens === 'deliverability') {
      cols = [baseNameCol, ...deliverabilityCols, classicalCols[3]];
    } else if (matrixLens === 'classical') {
      cols = [baseNameCol, ...classicalCols, phiCols[0]];
    } else {
      cols = [baseNameCol, classicalCols[0], classicalCols[1], ...phiCols, deliverabilityCols[0]];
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

  // ── Destination Switcher Banner (keeps navigation smooth across the 9 planetary pages) ──
  const viewJumpStrip = (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] px-3.5 py-2.5">
      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:pb-0">
        {QUICK_PLANET_VIEWS.map((v) => {
          const active = v.id === activeDestId;
          return (
            <button
              key={v.id}
              type="button"
              onClick={() => onNavigateView('planets', v.id)}
              className={`rounded-lg px-2.5 py-1.5 text-[12px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'bg-[#37342E] text-[#F7F4EE]'
                  : 'text-[#716B60] hover:bg-[#EBE5DA] hover:text-[#302E29]'
              }`}
            >
              {v.label}
            </button>
          );
        })}
      </div>
      <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[11px] text-[#716B60] whitespace-nowrap shrink-0">
        Frame: {humanize(houseFrame)} · Independent Axes
      </span>
    </div>
  );

  // ═════════════════════════════════════════════════════════════════════════════
  // VIEW A: PLANET-BY-PLANET EXPLORER (Koyfin-Style Comparative Tearsheet + Explorer)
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
      label: String(d.dimensionKey || d.dimensionId),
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
      if (d.includes('exalt') || d.includes('own') || d.includes('swakshetra') || d.includes('moola') || d.includes('friend')) {
        return 'bg-[#477D64]';
      }
      if (d.includes('debilit') || d.includes('enemy') || row.isGandanta || row.isCombust) {
        return 'bg-[#A65349]';
      }
      return 'bg-[#B8965A]';
    };

    // 6-fold Shadbala sub-components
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

    // Bottom Comparative 9-Planet Matrix Columns (synced with tearsheet & inspector)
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
            <div className="flex items-center justify-between gap-2 min-w-[140px]">
              <span className={`font-semibold ${isCurrent ? 'text-[#B8965A]' : 'text-[#302E29]'}`}>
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
                className={`inline-flex h-6 w-6 items-center justify-center rounded-md border transition-colors cursor-pointer ${
                  isPinned
                    ? 'border-[#B8965A] bg-[#B8965A]/20 text-[#302E29]'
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
            {r.sign}{' '}
            <span className="font-['JetBrains_Mono',monospace] tabular-nums text-[11px] text-[#716B60]">
              {r.dms}
            </span>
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
          <span className="font-['JetBrains_Mono',monospace] tabular-nums">
            {r.house != null ? `H${r.house}` : '—'}
          </span>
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
              className={`font-['JetBrains_Mono',monospace] tabular-nums font-semibold ${
                r.bphsRatio >= 1 ? 'text-[#477D64]' : 'text-[#A65349]'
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
              Via <strong className="text-[#302E29]">{direct}</strong>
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
            pmlCnt > 0 ? `${pmlCnt} PML` : null,
            r.linkedCirs > 0 ? `${r.linkedCirs} CIR` : null,
          ].filter(Boolean);
          return (
            <span className="font-['JetBrains_Mono',monospace] tabular-nums text-[11px] text-[#716B60]">
              {!r.isNode && (
                <span className="mr-1.5">
                  <span className="text-[#477D64]">+{r.supportingCount ?? 0}</span>/
                  <span className="text-[#A65349]">−{r.constrainingCount ?? 0}</span>
                </span>
              )}
              {tags.length > 0 ? tags.join(' · ') : r.isNode ? 'Nodal Axis' : 'Clear'}
            </span>
          );
        },
      },
    ];

    const explorerSubtabsSecondary = EXPLORER_SUBTABS.filter(
      (t) => t.id !== 'overview' && t.id !== 'health' && t.id !== 'modifications'
    );

    return (
      <div className="space-y-5">
        {viewJumpStrip}

        {/* ══ 1. TOP COMPARATIVE RAIL: 9-GRAHA SELECTOR WITH DIGNITY DOT, SHADBALA RATIO & PIN ══ */}
        <section className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-3 sm:p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#302E29]">
                9-Graha Comparative Selector Rail
              </p>
              <p className="text-[11px] text-[#716B60]">
                Select any planet to inspect its tearsheet · Pin up to 3 to overlay &amp; compare ({comparedEntities.length}/3 pinned)
              </p>
            </div>
            {comparedEntities.length > 0 && (
              <button
                type="button"
                onClick={() => onNavigateView('workspace', 'compare-entities')}
                className="min-h-[36px] rounded-lg border border-[#B8965A]/50 bg-[#FAF7F2] px-2.5 py-1 text-[11px] font-semibold text-[#302E29] hover:border-[#302E29] cursor-pointer"
              >
                Open Compare ({comparedEntities.length}/3) →
              </button>
            )}
          </div>

          <div className="flex items-stretch gap-1.5 overflow-x-auto pb-1">
            {normalizedRows.all.map((p) => {
              const active = p.name === activeRow.name;
              const isPinned = comparedEntities.includes(p.entityRef);
              const disablePin = !isPinned && comparedEntities.length >= 3;
              const g = GRAHA_GLYPHS[p.name];
              return (
                <div
                  key={p.name}
                  className={`flex items-center rounded-xl border transition-colors shrink-0 ${
                    active
                      ? 'border-[#1F2229] bg-[#1F2229] text-[#F4EFE6]'
                      : isPinned
                      ? 'border-[#B8965A] bg-[#EBE5DA]/90 text-[#302E29]'
                      : 'border-[#DED6C8] bg-[#FAF7F2] text-[#302E29] hover:border-[#B8965A]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedPlanet(p.name);
                      setSelectedPhiAxisId(null);
                    }}
                    className="flex min-h-[44px] items-center gap-2 px-3 py-1.5 text-left cursor-pointer"
                  >
                    <span className={`h-2 w-2 rounded-full shrink-0 ${dignityDotCls(p)}`} />
                    <span className={`text-base ${active ? 'text-[#B8965A]' : 'text-[#A68B5E]'}`}>
                      {g?.symbol || '●'}
                    </span>
                    <div className="leading-tight">
                      <span className="block text-xs font-semibold whitespace-nowrap">{p.name}</span>
                      <span
                        className={`block font-['JetBrains_Mono',monospace] tabular-nums text-[10px] ${
                          active ? 'text-[#F4EFE6]/75' : 'text-[#716B60]'
                        }`}
                      >
                        {p.isNode
                          ? 'Node N/A'
                          : p.bphsRatio != null
                          ? `${p.bphsRatio.toFixed(2)}×`
                          : `H${p.house ?? '—'}`}
                      </span>
                    </div>
                  </button>

                  <Tooltip
                    content={isPinned ? `Unpin ${p.name}` : `Pin ${p.name} to compare`}
                    placement="top"
                  >
                    <button
                      type="button"
                      disabled={disablePin}
                      onClick={() => toggleComparedEntity(p.entityRef)}
                      aria-label={isPinned ? `Unpin ${p.name}` : `Pin ${p.name} to compare`}
                      className={`min-h-[44px] min-w-[34px] flex items-center justify-center border-l px-1.5 transition-colors ${
                        active ? 'border-white/10' : 'border-[#DED6C8]'
                      } ${
                        isPinned
                          ? 'text-[#B8965A] cursor-pointer'
                          : disablePin
                          ? 'opacity-30 cursor-not-allowed'
                          : active
                          ? 'text-[#F4EFE6]/60 hover:text-[#B8965A] cursor-pointer'
                          : 'text-[#716B60] hover:text-[#302E29] cursor-pointer'
                      }`}
                    >
                      <Pin className="h-3.5 w-3.5" />
                    </button>
                  </Tooltip>
                </div>
              );
            })}
          </div>
        </section>

        {/* ══ 2. TOP COMPARATIVE QUADRANT: ACTIVE OBSERVATORY IDENTITY + CAPACITY-INTEGRITY SCATTER ══ */}
        <section className="grid grid-cols-1 xl:grid-cols-[minmax(320px,0.92fr)_1.08fr] gap-4 items-stretch">
          {/* Left: Compact Observatory Night Banner for Active Planet */}
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#1F2229] to-[#292D36] text-[#F4EFE6] border border-[#302E29]/25 p-5 flex flex-col justify-between gap-4">
            {isSaturn && !saturnImgFailed ? (
              <>
                <img
                  src="/assets/intelligence/saturn-banner.jpg"
                  alt="Saturn cosmic observatory banner with aged brass ring lighting"
                  referrerPolicy="no-referrer"
                  onError={() => setSaturnImgFailed(true)}
                  className="absolute inset-0 h-full w-full object-cover object-right opacity-85 pointer-events-none select-none"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-r from-[#1F2229] via-[#1F2229]/90 to-[#292D36]/40 pointer-events-none"
                />
              </>
            ) : (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 opacity-15"
              >
                <svg width="160" height="160" viewBox="0 0 160 160" fill="none">
                  <circle cx="80" cy="80" r="70" stroke="#B8965A" strokeWidth="0.9" strokeDasharray="3 4" />
                  <circle cx="80" cy="80" r="46" stroke="#F4EFE6" strokeWidth="0.7" />
                  <text x="80" y="92" textAnchor="middle" fontSize="34" fill="#B8965A" fontFamily="serif">
                    {glyphInfo.symbol}
                  </text>
                </svg>
              </div>
            )}

            <div className="relative z-10 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[10.5px] font-semibold uppercase tracking-wider text-[#B8965A]">
                    {activeRow.isNode
                      ? lab
                        ? 'Lunar Node (7D NCI) · Isolated Model'
                        : 'Lunar Node · Axis Model'
                      : `Classical Graha · ${glyphInfo.sanskrit}`}
                  </p>
                  <div className="mt-0.5 flex items-baseline gap-2.5">
                    <span className="text-3xl text-[#B8965A]" aria-hidden="true">
                      {glyphInfo.symbol}
                    </span>
                    <h2 className="ci-display text-2xl sm:text-[28px] font-semibold tracking-tight text-[#F4EFE6]">
                      {activeRow.name}
                    </h2>
                  </div>
                  <p className="mt-1 text-xs text-[#F4EFE6]/75 leading-relaxed">
                    {glyphInfo.tagline}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onInspectEntity(activeRow.entityRef)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#B8965A]/55 bg-[#1F2229]/80 px-3 py-2 text-xs font-medium text-[#F4EFE6] hover:border-[#B8965A] cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <span>Inspect</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-[#B8965A]" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <div className="rounded-xl border border-white/10 bg-[#1F2229]/75 px-3 py-2">
                  <p className="text-[10px] text-[#F4EFE6]/60">D1 Position</p>
                  <p className="ci-display text-[15px] font-semibold text-[#F4EFE6]">
                    {activeRow.fullSign} · H{activeRow.house ?? '—'}
                  </p>
                  <p className="font-['JetBrains_Mono',monospace] tabular-nums text-[10.5px] text-[#B8965A]">
                    {activeRow.dms} · KP {activeRow.kpSubLord}
                  </p>
                </div>

                <div className="rounded-xl border border-white/10 bg-[#1F2229]/75 px-3 py-2">
                  <p className="text-[10px] text-[#F4EFE6]/60">
                    {activeRow.isNode ? 'Nodal Model' : 'Shadbala vs BPHS'}
                  </p>
                  <p className="font-['JetBrains_Mono',monospace] tabular-nums text-[15px] font-semibold text-[#F4EFE6]">
                    {activeRow.isNode
                      ? 'Node N/A'
                      : activeRow.shadbalaRupas != null
                      ? `${activeRow.shadbalaRupas.toFixed(2)} R`
                      : 'Unavailable'}
                  </p>
                  <p className="font-['JetBrains_Mono',monospace] tabular-nums text-[10.5px] text-[#B8965A]">
                    {activeRow.isNode
                      ? `${String(activeRow.raw.nodeCalculationConvention || 'mean')} node`
                      : activeRow.bphsRatio != null
                      ? `${activeRow.bphsRatio.toFixed(2)}× (${activeRow.bphsMinRupas?.toFixed(1) ?? '—'}R min)`
                      : 'Awaiting Rupas'}
                  </p>
                </div>

                <div className="rounded-xl border border-white/10 bg-[#1F2229]/75 px-3 py-2">
                  <p className="text-[10px] text-[#F4EFE6]/60">Nakshatra &amp; Pada</p>
                  <p className="text-[13px] font-semibold text-[#F4EFE6] truncate">
                    {activeRow.nakshatra}
                    {activeRow.pada != null ? ` P${activeRow.pada}` : ''}
                  </p>
                  <p className="text-[10.5px] text-[#F4EFE6]/70 truncate">
                    Star Lord: {activeRow.nakshatraLord}
                  </p>
                </div>

                <div className="rounded-xl border border-white/10 bg-[#1F2229]/75 px-3 py-2">
                  <p className="text-[10px] text-[#F4EFE6]/60">Dignity &amp; D9</p>
                  <p className="text-[13px] font-semibold text-[#F4EFE6] truncate">
                    {activeRow.dignity}
                  </p>
                  <p className="text-[10.5px] text-[#F4EFE6]/70 truncate">
                    D9 {activeRow.d9Sign} ({activeRow.d9Dignity})
                  </p>
                </div>
              </div>
            </div>

            <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2.5 text-[11px] text-[#F4EFE6]/70">
              <span>Role: {activeRow.role}</span>
              <span className="font-['JetBrains_Mono',monospace] tabular-nums">
                {activeRow.isNode
                  ? 'Rahu/Ketu isolated from PHI'
                  : `+${activeRow.supportingCount ?? 0} Support · −${activeRow.constrainingCount ?? 0} Strain`}
              </span>
            </div>
          </div>

          {/* Right: Multi-Planet Comparative Quadrant (Scatterplot) */}
          <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-4 sm:p-5 flex flex-col justify-between">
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
        </section>

        {/* ══ 3. CENTER ANALYTICAL TEARSHEET: 5D/7D RADAR + AXIS READOUT + DUAL CHANNELS + 6-FOLD + MODIFICATIONS ══ */}
        <section className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-4 sm:p-6 space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(320px,1.02fr)_1fr] gap-6 items-start">
            {/* Left: 5D PHI / 7D NCI Radar with 1st + Optional 2nd/3rd Compare Overlay */}
            <div className="space-y-2">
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
                      <span className="text-[10.5px] text-[#716B60] mr-0.5">Overlay (max +2):</span>
                      <button
                        type="button"
                        onClick={() => {
                          setOverlayPlanets([]);
                          setOverlayCleared(true);
                        }}
                        className={`min-h-[28px] rounded-md px-2 py-0.5 text-[11px] font-medium cursor-pointer ${
                          activeOverlayRows.length === 0
                            ? 'bg-[#1F2229] text-[#F4EFE6]'
                            : 'bg-[#EBE5DA] text-[#716B60] hover:text-[#302E29]'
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
                            className={`min-h-[28px] rounded-md px-2 py-0.5 text-[11px] font-medium cursor-pointer ${
                              isOverlaid
                                ? 'bg-[#B8965A] text-[#FAF7F2]'
                                : 'bg-[#EBE5DA] text-[#716B60] hover:text-[#302E29]'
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
            </div>

            {/* Right: Aligned 5-Axis Readout + Dual Supporting/Constraining Strip + Collapsible 6-Fold & Modification Ledger */}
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
                <div className="rounded-2xl border border-[#DED6C8] bg-[#F7F4EE]/80 p-3.5 text-xs space-y-1.5">
                  <p className="font-semibold text-[#302E29]">
                    Nodal Dispositor &amp; Axis Isolation (No Composite / No Shadbala 0)
                  </p>
                  <p className="text-[#5C5449]">
                    {activeRow.name} routes through Sign Lord{' '}
                    <strong className="text-[#302E29]">
                      {String(asRec(asRec(activeRow.raw.dispositorSummary).signDispositor).d1SignLord || '—')}
                    </strong>{' '}
                    and Star Lord <strong className="text-[#302E29]">{activeRow.nakshatraLord}</strong>.
                    Shadow nodes are excluded from Shadbala/BAV scoring to preserve epistemic fidelity.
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
                  constraintSummary={`${activeRow.linkedCirs} active CIR signal(s) · ${
                    activeRow.isGandanta ? 'Gandanta degree watch' : activeRow.isCombust ? 'Solar combustion active' : 'Zero solar combustion'
                  }`}
                  isLabMode={lab}
                />
              )}

              {/* Collapsible Shadbala 6-Fold Sub-Components & Modification Ledger */}
              <div className="rounded-2xl border border-[#DED6C8] bg-[#FAF7F2] overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowSixFoldAndLedger((v) => !v)}
                  className="w-full min-h-[44px] px-4 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-[#EBE5DA]/50 transition-colors cursor-pointer"
                >
                  <div>
                    <span className="text-xs font-semibold text-[#302E29]">
                      {activeRow.isNode
                        ? `Nodal Modification Ledger (${pmlEntries.length})`
                        : `Shadbala 6-Fold Virupas & Modification Ledger (${pmlEntries.length})`}
                    </span>
                    <span className="block text-[10.5px] text-[#716B60]">
                      {activeRow.isNode
                        ? 'PML cancellations, compensations & sensitivity audit'
                        : 'Sthana · Dig · Kala · Cheshta · Naisargika · Drik + Original → Residual'}
                    </span>
                  </div>
                  {showSixFoldAndLedger ? (
                    <ChevronUp className="h-4 w-4 text-[#716B60] shrink-0" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-[#716B60] shrink-0" />
                  )}
                </button>

                {showSixFoldAndLedger && (
                  <div className="border-t border-[#DED6C8] p-4 space-y-4 bg-[#FDFBF7]">
                    {!activeRow.isNode && (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-semibold uppercase tracking-wider text-[#716B60]">
                            Shadbala 6-Fold Breakdown (Virupas)
                          </span>
                          <span className="font-['JetBrains_Mono',monospace] tabular-nums font-semibold text-[#302E29]">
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
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                            {sixFoldRows.map((sf) => {
                              const pct =
                                sf.val != null && sf.max > 0
                                  ? Math.max(4, Math.min(100, Math.round((sf.val / sf.max) * 100)))
                                  : 0;
                              return (
                                <div
                                  key={sf.key}
                                  className="rounded-xl border border-[#DED6C8] bg-[#FAF7F2] px-2.5 py-2 space-y-1"
                                >
                                  <div className="flex items-center justify-between gap-1 text-[10.5px]">
                                    <span className="text-[#5C5449] truncate">{sf.label}</span>
                                    <span className="font-['JetBrains_Mono',monospace] tabular-nums font-semibold text-[#302E29]">
                                      {sf.val != null ? sf.val.toFixed(1) : '—'}
                                    </span>
                                  </div>
                                  <div className="h-1 w-full rounded-full bg-[#EBE5DA] overflow-hidden">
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
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Progressive Forensic Tabs for Deep Planetary Dimensions */}
          <div className="border-t border-[#DED6C8] pt-4 space-y-3">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {explorerSubtabsSecondary.map((t) => {
                const active = t.id === explorerTab;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setExplorerTab(t.id)}
                    className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#1F2229] text-[#F4EFE6]'
                        : 'bg-[#EBE5DA]/75 text-[#5C5449] hover:text-[#302E29]'
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>

            {explorerTab === 'dignity' && (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <div className="rounded-xl border border-[#DED6C8] bg-[#FAF7F2] p-3">
                  <p className="text-[#716B60]">D1 Dignity</p>
                  <p className="mt-0.5 font-semibold text-[#302E29]">{activeRow.dignity}</p>
                </div>
                <div className="rounded-xl border border-[#DED6C8] bg-[#FAF7F2] p-3">
                  <p className="text-[#716B60]">Motion State</p>
                  <p className="mt-0.5 font-semibold text-[#302E29]">
                    {activeRow.isRetrograde ? 'Retrograde (Vakri)' : 'Direct Motion'}
                  </p>
                </div>
                <div className="rounded-xl border border-[#DED6C8] bg-[#FAF7F2] p-3">
                  <p className="text-[#716B60]">Solar Combustion</p>
                  <p className="mt-0.5 font-semibold text-[#302E29]">
                    {activeRow.isNode
                      ? 'Node N/A'
                      : activeRow.isCombust
                      ? '▲ Combust (Asta)'
                      : '✓ Clear of Sun'}
                  </p>
                </div>
                <div className="rounded-xl border border-[#DED6C8] bg-[#FAF7F2] p-3">
                  <p className="text-[#716B60]">Avastha &amp; Flags</p>
                  <p className="mt-0.5 font-semibold text-[#302E29]">
                    {activeRow.baladiAvastha}
                    {activeRow.isVargottama ? ' · Vargottama' : ''}
                    {activeRow.isGandanta ? ' · Gandanta' : ''}
                  </p>
                </div>
              </div>
            )}

            {explorerTab === 'authority' && (
              <div className="space-y-2">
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
              </div>
            )}

            {explorerTab === 'footprint' && (
              <div className="space-y-3">
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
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
                        className={`rounded-xl border p-2.5 text-left cursor-pointer ${
                          active
                            ? 'border-[#B8965A]/60 bg-[#EBE5DA]/65'
                            : 'border-[#DED6C8] bg-[#FAF7F2]/60 text-[#716B60]'
                        }`}
                      >
                        <span className="font-['JetBrains_Mono',monospace] tabular-nums text-xs font-bold text-[#302E29]">
                          H{h}
                        </span>
                        <span className="block text-[10.5px] text-[#5C5449]">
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
            )}

            {explorerTab === 'responsibilities' && (
              <div>
                {activeRow.responsibilities.length === 0 ? (
                  <p className="text-xs text-[#716B60]">
                    {activeRow.isNode
                      ? 'Lunar nodes carry 0 direct house-lordship responsibilities (Chaya Graha model).'
                      : 'No discrete house-lordship responsibility profiles projected for this planet.'}
                  </p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {activeRow.responsibilities.map((r, idx) => (
                      <button
                        key={String(r.responsibilityId || idx)}
                        type="button"
                        onClick={() => onInspectEntity(String(r.targetFunctionRef || activeRow.entityRef))}
                        className="rounded-xl border border-[#DED6C8] bg-[#FAF7F2] p-3 text-left hover:border-[#B8965A] cursor-pointer text-xs"
                      >
                        <div className="flex items-center justify-between gap-2 font-semibold text-[#302E29] capitalize">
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
            )}

            {explorerTab === 'dependencies' && (
              <div className="text-xs space-y-2">
                {subjDep ? (
                  <>
                    <div className="flex flex-wrap items-center gap-3">
                      <span>
                        Direct Sign Lord:{' '}
                        <strong className="text-[#302E29]">
                          {String(subjDep.directDispositorSubject || 'Self')}
                        </strong>
                      </span>
                      <span>
                        Star Lord:{' '}
                        <strong className="text-[#302E29]">
                          {String(subjDep.nakshatraLordSubject || activeRow.nakshatraLord)}
                        </strong>
                      </span>
                      <span className="font-['JetBrains_Mono',monospace] tabular-nums">
                        Hops to Basin: {String(subjDep.hopsToTerminalBasin ?? 0)}
                      </span>
                    </div>
                    {asArr<string>(subjDep.chainPathSubjects).length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[#716B60]">Chain:</span>
                        {asArr<string>(subjDep.chainPathSubjects).map((nodeName, idx) => (
                          <React.Fragment key={`${nodeName}-${idx}`}>
                            {idx > 0 && <span className="text-[#A68B5E]">→</span>}
                            <button
                              type="button"
                              onClick={() => setSelectedPlanet(nodeName)}
                              className="rounded-md border border-[#DED6C8] bg-[#FAF7F2] px-2 py-0.5 font-medium text-[#302E29] hover:border-[#B8965A] cursor-pointer"
                            >
                              {nodeName}
                            </button>
                          </React.Fragment>
                        ))}
                      </div>
                    )}
                    <p className="text-[#5C5449]">
                      {humanizeCopyText(String(subjDep.qualitativeSummary || ''), lab)}
                    </p>
                  </>
                ) : (
                  <p className="text-[#716B60]">Loading dispositor topology for {activeRow.name}…</p>
                )}
              </div>
            )}

            {explorerTab === 'divisional' && (
              <div className="text-xs space-y-2.5">
                {vargaRow ? (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="rounded-xl border border-[#DED6C8] bg-[#FAF7F2] p-3">
                      <p className="text-[#716B60]">D1 → D9 Shift</p>
                      <p className="font-semibold text-[#302E29]">
                        {String(vargaRow.d1Sign)} → {String(vargaRow.d9Sign)}
                      </p>
                      <p className="text-[#716B60]">
                        {String(vargaRow.d1Dignity)} → {String(vargaRow.d9Dignity)}
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#DED6C8] bg-[#FAF7F2] p-3">
                      <p className="text-[#716B60]">Classification</p>
                      <p className="font-semibold text-[#302E29] capitalize">
                        {humanize(vargaRow.divisionalClassification)}
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#DED6C8] bg-[#FAF7F2] p-3">
                      <p className="text-[#716B60]">Vimshopaka Strength</p>
                      <p className="font-['JetBrains_Mono',monospace] tabular-nums font-semibold text-[#302E29]">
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
                {divisionsList.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {divisionsList.slice(0, 8).map((div) => {
                      const hit = asArr(div.placements).find(
                        (pl) => String(pl.name) === activeRow.name
                      );
                      if (!hit) return null;
                      return (
                        <div
                          key={String(div.division)}
                          className="rounded-xl border border-[#DED6C8] bg-[#FAF7F2] px-3 py-2"
                        >
                          <span className="font-['JetBrains_Mono',monospace] font-semibold text-[#A68B5E]">
                            {String(div.division)}
                          </span>{' '}
                          <span className="font-medium text-[#302E29]">{String(hit.sign)}</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {explorerTab === 'evidence' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl border border-[#DED6C8] bg-[#FAF7F2] p-3.5 space-y-1">
                  <p className="font-semibold text-[#302E29]">Epistemic Rules Enforced</p>
                  <p className="text-[#716B60]">
                    Independent dimensions remain uncollapsed without composite averages. Shadow nodes retain explicit N/A isolation.
                  </p>
                </div>
                <div className="rounded-xl border border-[#DED6C8] bg-[#FAF7F2] p-3.5 space-y-1">
                  <p className="font-semibold text-[#302E29]">Sensitivity &amp; Boundary Watch</p>
                  <p className="text-[#716B60]">
                    {activeRow.issue5Sensitive
                      ? '▲ Borderline classical vs modern Shadbala threshold — verify degree/rupas ratio.'
                      : activeRow.isGandanta
                      ? '▲ Gandanta junction degree — check exact birth-minute tolerance.'
                      : '✓ Condition stable across standard degree tolerance.'}
                  </p>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* ══ 4. BOTTOM COMPARATIVE MATRIX (9-PLANET SORTABLE TABLE SYNCED WITH INSPECTOR) ══ */}
        <section className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="ci-display text-[18px] font-semibold tracking-tight text-[#302E29]">
                9-Graha Comparative Reference Matrix
              </h3>
              <p className="text-[11.5px] text-[#716B60]">
                Click any row to load that planet&apos;s tearsheet and open full epistemic lineage in the Inspector
              </p>
            </div>
            <span className="font-['JetBrains_Mono',monospace] tabular-nums text-[11px] text-[#716B60]">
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

    return (
      <div className="space-y-5">
        {viewJumpStrip}

        {/* Authority & Influence Rankings (10D PAI) */}
        {isAuthority ? (
          <div className="space-y-4">
            <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="ci-display text-[18px] font-semibold text-[#302E29]">
                    {lab
                      ? '10D Planetary Authority & Structural Influence (PAI)'
                      : 'Planetary Authority & Structural Influence'}
                  </h2>
                  <p className="text-xs text-[#716B60]">
                    Authority vectors track dispositor hub weight, house governance, and network centrality independently from intrinsic planetary health.
                  </p>
                </div>
                {comparedEntities.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onNavigateView('workspace', 'compare-entities')}
                    className="rounded-xl border border-[#A68B5E]/50 bg-[#F7F4EE] px-3 py-1.5 text-xs font-medium text-[#302E29] hover:border-[#302E29] cursor-pointer"
                  >
                    Compare Pinned ({comparedEntities.length}/3) →
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {normalizedRows.all.map((p) => {
                  const isPinned = comparedEntities.includes(p.entityRef);
                  const disablePin = !isPinned && comparedEntities.length >= 3;
                  return (
                    <div
                      key={p.name}
                      className="rounded-xl border border-[#DED6C8] bg-[#F7F4EE] p-4 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => openPlanetExplorer(p.name)}
                          className="ci-display text-[15px] font-semibold text-[#302E29] hover:text-[#A68B5E] cursor-pointer"
                        >
                          {GRAHA_GLYPHS[p.name]?.symbol} {p.name}
                        </button>
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] text-[#716B60] capitalize">{p.role}</span>
                          <button
                            type="button"
                            disabled={disablePin}
                            onClick={() => toggleComparedEntity(p.entityRef)}
                            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[10.5px] font-medium ${
                              isPinned
                                ? 'border-[#A68B5E] bg-[#E9DDC7] text-[#302E29] cursor-pointer'
                                : disablePin
                                ? 'border-[#DED6C8] text-[#8B8275]/50 cursor-not-allowed'
                                : 'border-[#DED6C8] bg-[#FDFBF7] text-[#716B60] hover:text-[#302E29] cursor-pointer'
                            }`}
                          >
                            <Pin className="h-2.5 w-2.5" />
                            <span>{isPinned ? 'Pinned' : 'Pin'}</span>
                          </button>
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
          /* Consolidated Vulnerabilities & Resilience */
          <div className="space-y-5">
            <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="ci-display text-[18px] font-semibold text-[#302E29]">
                    Planetary Constraint & Affliction Exposure Ledger
                  </h2>
                  <p className="text-xs text-[#716B60]">
                    Vulnerabilities remain transparently documented alongside D9 resilience without cancelling them out.
                  </p>
                </div>
                {comparedEntities.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onNavigateView('workspace', 'compare-entities')}
                    className="rounded-xl border border-[#A68B5E]/50 bg-[#F7F4EE] px-3 py-1.5 text-xs font-medium text-[#302E29] hover:border-[#302E29] cursor-pointer"
                  >
                    Compare Pinned ({comparedEntities.length}/3) →
                  </button>
                )}
              </div>
              <div className="space-y-2.5">
                {normalizedRows.classical.map((p) => {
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

                  return (
                    <div
                      key={p.name}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DED6C8] bg-[#F7F4EE] px-4 py-3 text-xs"
                    >
                      <div className="space-y-0.5">
                        <p className="font-semibold text-[#302E29]">
                          <span className="mr-1.5 text-[#A68B5E]">{GRAHA_GLYPHS[p.name]?.symbol}</span>
                          {p.name} ({p.sign} · H{p.house ?? '—'})
                        </p>
                        <p className="text-[#716B60]">
                          {flags.length > 0 ? `▲ ${flags.join(' · ')}` : '✓ No structural constraint flags detected'}
                        </p>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[#A65349]">
                          −{p.constrainingCount ?? 0} strain
                        </span>
                        <button
                          type="button"
                          disabled={disablePin}
                          onClick={() => toggleComparedEntity(p.entityRef)}
                          className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium ${
                            isPinned
                              ? 'border-[#A68B5E] bg-[#E9DDC7] text-[#302E29] cursor-pointer'
                              : disablePin
                              ? 'border-[#DED6C8] text-[#8B8275]/50 cursor-not-allowed'
                              : 'border-[#DED6C8] bg-[#FDFBF7] text-[#716B60] hover:text-[#302E29] cursor-pointer'
                          }`}
                        >
                          <Pin className="h-3 w-3" />
                          <span>{isPinned ? 'Pinned' : 'Pin'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openPlanetExplorer(p.name)}
                          className="rounded-lg border border-[#DED6C8] bg-[#FDFBF7] px-2.5 py-1 font-medium text-[#302E29] cursor-pointer"
                        >
                          Inspect →
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-4">
              <div>
                <h2 className="ci-display text-[18px] font-semibold text-[#302E29]">
                  Divisional Backing, Vargottama &amp; Independent Support
                </h2>
                <p className="text-xs text-[#716B60]">
                  Highlights planets supported by D9 Navamsa elevation, Own Sign anchors, or benefic protection.
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {normalizedRows.classical.map((p) => {
                  const divScore = p.phiMap['PH-D05']?.val;
                  return (
                    <div
                      key={p.name}
                      className="rounded-xl border border-[#DED6C8] bg-[#F7F4EE] p-4 space-y-2 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="ci-display text-[15px] font-semibold text-[#302E29]">
                          {GRAHA_GLYPHS[p.name]?.symbol} {p.name}
                        </span>
                        <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[#477D64] font-semibold">
                          +{p.supportingCount ?? 0} supporting
                        </span>
                      </div>
                      <p className="text-[#716B60]">
                        D1 {p.dignity} → D9 {p.d9Sign} ({p.d9Dignity})
                        {p.isVargottama ? ' · ✓ Vargottama alignment' : ''}
                      </p>
                      <div className="flex items-center justify-between pt-1">
                        <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[#302E29]">
                          {lab ? 'PH-D05 Divisional:' : 'Divisional Support:'}{' '}
                          {divScore != null ? `${Math.round(divScore * 100)}%` : '—'}
                        </span>
                        <button
                          type="button"
                          onClick={() => openPlanetExplorer(p.name)}
                          className="text-[#A68B5E] font-medium hover:text-[#302E29] cursor-pointer"
                        >
                          Details →
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ═════════════════════════════════════════════════════════════════════════════
  // VIEW C: UNIFIED PLANETARY COMPARISON, STRENGTH & HEALTH MATRIX (Default)
  // ═════════════════════════════════════════════════════════════════════════════
  const passingBphs = normalizedRows.classical.filter((r) => r.passesBphsMin === true).length;
  const retroCount = normalizedRows.classical.filter((r) => r.isRetrograde).length;
  const vargottamaCount = normalizedRows.classical.filter((r) => r.isVargottama).length;

  return (
    <div className="space-y-5">
      {viewJumpStrip}

      <ComparativeMatrixArchetype
        metadata={[
          { label: 'Active Frame', value: humanize(houseFrame) },
          { label: 'Classical Planets', value: `${normalizedRows.classical.length}`, mono: true },
          { label: 'BPHS Threshold Met', value: `${passingBphs}/${normalizedRows.classical.length}`, mono: true, tone: 'support' },
          { label: 'Retrograde / Vargottama', value: `${retroCount} / ${vargottamaCount}`, mono: true },
          {
            label: 'Lunar Nodes',
            value: lab ? `${normalizedRows.nodes.length} (7D NCI)` : `${normalizedRows.nodes.length} (Nodal Axis)`,
            mono: true,
          },
        ]}
        controls={
          <div className="flex flex-wrap items-center justify-between gap-2 w-full">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'multidimensional', label: 'Multidimensional Condition' },
                  { id: 'authority', label: 'Authority & Influence' },
                  { id: 'deliverability', label: 'Functional Deliverability' },
                  { id: 'classical', label: 'Classical Placements & Dignities' },
                ] as const
              ).map((l) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => setMatrixLens(l.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    matrixLens === l.id
                      ? 'bg-[#37342E] text-[#F7F4EE]'
                      : 'bg-[#EBE5DA]/80 text-[#716B60] hover:text-[#302E29]'
                  }`}
                >
                  {l.label}
                </button>
              ))}
            </div>
            {comparedEntities.length > 0 && (
              <button
                type="button"
                onClick={() => onNavigateView('workspace', 'compare-entities')}
                className="rounded-lg border border-[#A68B5E]/50 bg-[#F7F4EE] px-2.5 py-1.5 text-xs font-medium text-[#302E29] hover:border-[#302E29] cursor-pointer whitespace-nowrap"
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
            setSelectedPlanet(r.name);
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

        {/* Selected Planet 5D PHI / 7D NCI Radar + Overlay Comparison */}
        {activeRow && (
          <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {normalizedRows.all.map((p) => (
                  <button
                    key={p.name}
                    type="button"
                    onClick={() => setSelectedPlanet(p.name)}
                    className={`min-h-[34px] rounded-lg px-2.5 py-1 text-xs font-medium cursor-pointer ${
                      p.name === activeRow.name
                        ? 'bg-[#1F2229] text-[#F4EFE6]'
                        : 'bg-[#EBE5DA] text-[#716B60] hover:text-[#302E29]'
                    }`}
                  >
                    {p.name}
                  </button>
                ))}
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
                      className={`min-h-[34px] inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium ${
                        isPinned
                          ? 'border-[#1F2229] bg-[#1F2229] text-[#F4EFE6] cursor-pointer'
                          : disablePin
                          ? 'border-[#DED6C8] text-[#8B8275]/50 cursor-not-allowed'
                          : 'border-[#DED6C8] bg-[#F7F4EE] text-[#302E29] hover:border-[#B8965A] cursor-pointer'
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
                  className="min-h-[34px] rounded-lg border border-[#B8965A] px-2.5 py-1 text-xs font-medium text-[#302E29] hover:bg-[#E9DDC7] cursor-pointer"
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
                          className={`min-h-[28px] rounded-md px-2 py-0.5 text-[11px] font-medium cursor-pointer ${
                            activeOverlayRows.length === 0
                              ? 'bg-[#1F2229] text-[#F4EFE6]'
                              : 'bg-[#EBE5DA] text-[#716B60] hover:text-[#302E29]'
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
                              className={`min-h-[28px] rounded-md px-2 py-0.5 text-[11px] font-medium cursor-pointer ${
                                isOverlaid
                                  ? 'bg-[#B8965A] text-[#FAF7F2]'
                                  : 'bg-[#EBE5DA] text-[#716B60] hover:text-[#302E29]'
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

        {/* Shadbala, BAV & Vimshopaka Capacity Rankings + Rahu/Ketu Shadow Node Tray */}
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
                    : ratio >= 1
                    ? 'support'
                    : 'mixed',
              };
            });

          const excludedNodesTray: RankedExcludedItem[] = normalizedRows.nodes.map((n) => ({
            id: n.name,
            entityRef: n.entityRef,
            label: `${GRAHA_GLYPHS[n.name]?.symbol || ''} ${n.name}`.trim(),
            reason: `${n.fullSign} (H${n.house ?? '—'}) · ${n.nakshatra} · ${n.dignity} — 7D Nodal Condition only`,
          }));

          return (
            <section className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-4 sm:p-5">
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
