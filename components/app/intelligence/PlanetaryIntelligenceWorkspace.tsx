import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import AnalyticalDataGrid, { BlockedCellValue, type AnalyticalGridColumn } from './AnalyticalDataGrid';
import AvailabilityStateBadge from './AvailabilityStateBadge';
import CapacityIntegrityScatterplot, { type ScatterPoint } from './CapacityIntegrityScatterplot';
import { useIntelligence } from './IntelligenceContext';
import ModificationLedgerView, { type ModificationFlowEntry } from './ModificationLedgerView';
import {
  ArchetypeMetadataStrip,
  ComparativeMatrixArchetype,
  EntityExplorerArchetype,
} from './PageArchetypeShells';
import VectorAxisStrip, { type VectorAxisItem } from './VectorAxisStrip';
import { buildLabPlanetColumns } from './lab/LabComparisonColumn';
import {
  formatMechanismLabel,
  formatTrustCeiling,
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
  { id: 'planetary-overview', label: 'Overview' },
  { id: 'planetary-comparison-matrix', label: 'Comparison Matrix' },
  { id: 'planetary-health-profiles', label: 'Health Profiles' },
  { id: 'strength-capacity-rankings', label: 'Strength Rankings' },
  { id: 'authority-influence-rankings', label: 'Authority Rankings' },
  { id: 'planetary-vulnerabilities', label: 'Vulnerabilities' },
  { id: 'planetary-resilience', label: 'Resilience' },
  { id: 'planet-by-planet-explorer', label: 'Planet Explorer' },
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
  const { getCachedSlice, loadSlice } = useIntelligence();

  const classical = useMemo(() => asArr(data.classicalPlanets), [data.classicalPlanets]);
  const nodes = useMemo(() => asArr(data.lunarNodes), [data.lunarNodes]);
  const jointNodalAxis = useMemo(() => asRec(data.jointNodalAxisSummary), [data.jointNodalAxisSummary]);
  const relSummary = useMemo(() => asRec(data.relationalSummary), [data.relationalSummary]);

  const activeDestId = destination?.id || 'planetary-overview';

  // Default Planet Explorer to Saturn (Phase 3 Saturn Flagship Benchmark)
  const [selectedPlanet, setSelectedPlanet] = useState<string>('Saturn');
  const [explorerTab, setExplorerTab] = useState<ExplorerSubtabId>('overview');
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

  // Lazy-load auxiliary slices only when Explorer tabs inspect them
  useEffect(() => {
    if (activeDestId !== 'planet-by-planet-explorer') return;
    if (explorerTab === 'dependencies') void loadSlice('dispositors');
    if (explorerTab === 'modifications') void loadSlice('modifications');
    if (explorerTab === 'divisional') void loadSlice('vargas');
  }, [activeDestId, explorerTab, loadSlice]);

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

  const openPlanetExplorer = (planetName: string) => {
    setSelectedPlanet(planetName);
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
  // VIEW A: PLANET-BY-PLANET EXPLORER (Saturn Flagship Benchmark + 10 Sub-Tabs)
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

    // Dependencies slice matching active planet
    const dispD1 = asRec(dispositorsSlice?.d1Dispositor);
    const subjDep = asArr(dispD1.subjectDependencies).find(
      (s) => String(s.subject) === activeRow.name
    );

    // Modifications slice filtered to active planet
    const pmlEntries: ModificationFlowEntry[] = asArr(modificationsSlice?.pmlEntries)
      .filter((e) =>
        String(e.targetEntityId || '').toLowerCase().includes(activeRow.name.toLowerCase())
      )
      .map((e, idx) => ({
        id: String(e.modificationId || `mod-${idx}`),
        entityRef: activeRow.entityRef,
        entityLabel: activeRow.name,
        mechanismLabel: formatMechanismLabel(String(e.ruleId || e.mechanismType), lab),
        mechanismType:
          String(e.mechanismType).includes('compensation')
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
          statusLabel: humanizeCopyText(String(e.resultingState || 'Preserved with qualifier'), lab),
        },
      }));

    // Vargas comparison for active planet
    const vargaRow = asArr(vargasSlice?.d1VsD9Comparisons).find(
      (v) => String(v.planet) === activeRow.name
    );
    const divisionsList = asArr(vargasSlice?.divisions);

    // Hero Header Banner: Bespoke Saturn Cosmic Artwork vs Clean Astronomical Dark Orb for other 8
    const heroBanner = (
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#1F2229] to-[#292D36] text-[#F4EFE6] border border-[#302E29]/20">
        {isSaturn && !saturnImgFailed ? (
          <>
            <img
              src="/assets/intelligence/saturn-banner.jpg"
              alt="Saturn cosmic observatory banner with aged brass ring lighting"
              referrerPolicy="no-referrer"
              onError={() => setSaturnImgFailed(true)}
              className="absolute inset-0 h-full w-full object-cover object-right opacity-90 pointer-events-none select-none"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-[#1F2229] via-[#1F2229]/88 to-[#292D36]/30 pointer-events-none"
            />
          </>
        ) : (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-6 top-1/2 -translate-y-1/2 opacity-20 hidden sm:block"
          >
            <svg width="210" height="210" viewBox="0 0 210 210" fill="none">
              <circle cx="105" cy="105" r="92" stroke="#B8965A" strokeWidth="0.8" strokeDasharray="3 5" />
              <circle cx="105" cy="105" r="64" stroke="#F4EFE6" strokeWidth="0.7" strokeOpacity="0.5" />
              <circle cx="105" cy="105" r="34" stroke="#B8965A" strokeWidth="1.2" />
              <text
                x="105"
                y="117"
                textAnchor="middle"
                fontSize="38"
                fill="#B8965A"
                fontFamily="serif"
              >
                {glyphInfo.symbol}
              </text>
            </svg>
          </div>
        )}

        <div className="relative z-10 p-5 sm:p-7 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-xl space-y-1.5">
              <p className="text-[11px] font-medium uppercase tracking-wider text-[#B8965A]">
                {isSaturn
                  ? 'Flagship Planetary Dossier · Shani (Saturn)'
                  : `${
                      activeRow.isNode ? (lab ? 'Lunar Node (7D NCI)' : 'Lunar Node') : 'Classical Graha'
                    } · ${glyphInfo.sanskrit}`}
              </p>
              <div className="flex items-baseline gap-3">
                <span className="text-3xl sm:text-4xl text-[#B8965A]" aria-hidden="true">
                  {glyphInfo.symbol}
                </span>
                <h2 className="ci-display text-2xl sm:text-[32px] font-semibold tracking-tight text-[#F4EFE6]">
                  {activeRow.name} Intelligence
                </h2>
              </div>
              <p className="text-[13px] text-[#F4EFE6]/80 leading-relaxed">{glyphInfo.tagline}</p>
            </div>

            <button
              type="button"
              onClick={() => onInspectEntity(activeRow.entityRef)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#B8965A]/45 bg-[#1F2229]/70 px-3.5 py-2 text-xs font-medium text-[#F4EFE6] hover:border-[#B8965A] hover:bg-[#1F2229] transition-colors cursor-pointer shrink-0 whitespace-nowrap"
            >
              <span>Inspect Full Lineage</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#B8965A]" />
            </button>
          </div>

          {/* Key At-A-Glance Metrics Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
            <div className="rounded-2xl border border-white/10 bg-[#1F2229]/75 px-3.5 py-2.5 backdrop-blur-sm">
              <p className="text-[10.5px] text-[#F4EFE6]/65">D1 Position</p>
              <p className="mt-0.5 ci-display text-[15px] font-semibold text-[#F4EFE6]">
                {activeRow.fullSign} · H{activeRow.house ?? '—'}
              </p>
              <p className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[11px] text-[#B8965A]">
                {activeRow.dms}
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#1F2229]/75 px-3.5 py-2.5 backdrop-blur-sm">
              <p className="text-[10.5px] text-[#F4EFE6]/65">Nakshatra & Pada</p>
              <p className="mt-0.5 ci-display text-[15px] font-semibold text-[#F4EFE6] truncate">
                {activeRow.nakshatra}
                {activeRow.pada != null ? ` P${activeRow.pada}` : ''}
              </p>
              <p className="text-[11px] text-[#F4EFE6]/70 truncate">
                Star Lord: {activeRow.nakshatraLord}
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#1F2229]/75 px-3.5 py-2.5 backdrop-blur-sm">
              <p className="text-[10.5px] text-[#F4EFE6]/65">
                {activeRow.isNode ? 'Strength Model' : 'Shadbala & BPHS'}
              </p>
              <p className="mt-0.5 font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[15px] font-semibold text-[#F4EFE6]">
                {activeRow.isNode
                  ? 'Node N/A'
                  : activeRow.shadbalaRupas != null
                  ? `${activeRow.shadbalaRupas.toFixed(2)} R`
                  : 'Unavailable'}
              </p>
              <p className="text-[11px] text-[#B8965A]">
                {activeRow.isNode
                  ? lab
                    ? '7D Nodal Condition'
                    : 'Nodal Condition Axis'
                  : activeRow.bphsRatio != null
                  ? `${activeRow.bphsRatio.toFixed(2)}× BPHS ${activeRow.passesBphsMin ? '✓' : '▲'}`
                  : 'Awaiting Rupas'}
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#1F2229]/75 px-3.5 py-2.5 backdrop-blur-sm">
              <p className="text-[10.5px] text-[#F4EFE6]/65">Dignity & Channels</p>
              <p className="mt-0.5 ci-display text-[15px] font-semibold text-[#F4EFE6] truncate">
                {activeRow.dignity}
              </p>
              <p className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[11px] text-[#F4EFE6]/75">
                {activeRow.isNode
                  ? `Mean/True Isolated`
                  : `+${activeRow.supportingCount ?? 0} Support · −${activeRow.constrainingCount ?? 0} Strain`}
              </p>
            </div>
          </div>
        </div>
      </section>
    );

    // 9-Graha Selector Strip + 10 Investigative Sub-Tabs
    const selectorStrip = (
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {normalizedRows.all.map((p) => {
            const active = p.name === activeRow.name;
            const g = GRAHA_GLYPHS[p.name];
            return (
              <button
                key={p.name}
                type="button"
                onClick={() => setSelectedPlanet(p.name)}
                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#37342E] text-[#F7F4EE]'
                    : 'bg-[#EBE5DA]/80 text-[#302E29] hover:bg-[#E9DDC7]'
                }`}
              >
                <span aria-hidden="true" className={active ? 'text-[#B8965A]' : 'text-[#A68B5E]'}>
                  {g?.symbol || '●'}
                </span>
                <span>{p.name}</span>
                {p.isNode && (
                  <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[10px] opacity-75">
                    {lab ? '7D' : 'Node'}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1 overflow-x-auto border-t border-[#DED6C8] pt-2.5 pb-0.5">
          {EXPLORER_SUBTABS.map((t) => {
            const active = t.id === explorerTab;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setExplorerTab(t.id)}
                className={`rounded-lg px-2.5 py-1.5 text-[12px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#E9DDC7] text-[#302E29] font-semibold'
                    : 'text-[#716B60] hover:bg-[#EBE5DA]/60 hover:text-[#302E29]'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      </div>
    );

    return (
      <div className="space-y-5">
        {viewJumpStrip}
        <EntityExplorerArchetype
          hero={heroBanner}
          selectorStrip={selectorStrip}
          metadata={[
            { label: 'Active Graha', value: activeRow.name },
            {
              label: 'Model',
              value: lab
                ? activeRow.isNode
                  ? '7D NCI (Node)'
                  : '5D PHI + 10D PAI'
                : activeRow.isNode
                ? '7-Axis Nodal Profile'
                : '5-Axis Health & 10-Axis Authority',
            },
            { label: 'Ceiling', value: formatTrustCeiling(activeRow.trustCeiling, lab), mono: true },
            { label: 'Scoring Basis', value: 'Independent Vector Axes' },
          ]}
        >
          {/* Subtab 1: Overview */}
          {explorerTab === 'overview' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="ci-display text-[16px] font-semibold text-[#302E29]">
                      Functional Orientation & Placement
                    </h3>
                    {activeRow.isNode ? (
                      <AvailabilityStateBadge
                        state="provisional"
                        label={lab ? '7D Nodal Model' : 'Nodal Profile'}
                        compact
                      />
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-md border border-[#477D64]/30 bg-[#477D64]/10 px-2 py-0.5 text-[11px] font-medium text-[#477D64] shrink-0">
                        ✓ Classical Measured
                      </span>
                    )}
                  </div>
                  <dl className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <dt className="text-[#716B60]">Functional Role</dt>
                      <dd className="mt-0.5 font-medium text-[#302E29] capitalize">{activeRow.role}</dd>
                    </div>
                    <div>
                      <dt className="text-[#716B60]">Governed Houses</dt>
                      <dd className="mt-0.5 font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums font-medium text-[#302E29]">
                        {activeRow.isNode
                          ? 'Node N/A'
                          : activeRow.governedHouses.length > 0
                          ? activeRow.governedHouses.map((h) => `H${h}`).join(', ')
                          : 'None'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#716B60]">KP Sub-Lord</dt>
                      <dd className="mt-0.5 font-medium text-[#302E29]">{activeRow.kpSubLord}</dd>
                    </div>
                    <div>
                      <dt className="text-[#716B60]">D9 Navamsa Sign</dt>
                      <dd className="mt-0.5 font-medium text-[#302E29]">
                        {activeRow.d9Sign} ({activeRow.d9Dignity})
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3">
                  <h3 className="ci-display text-[16px] font-semibold text-[#302E29]">
                    Dual Support vs. Constraint Balance
                  </h3>
                  {activeRow.isNode ? (
                    <div className="space-y-2 text-xs text-[#716B60]">
                      <p>
                        Lunar Nodes operate without house lordships or Shadbala/Ashtakavarga counts.
                        Their condition routes through Sign Lord{' '}
                        <strong className="text-[#302E29]">
                          {String(asRec(asRec(activeRow.raw.dispositorSummary).signDispositor).d1SignLord || '—')}
                        </strong>{' '}
                        and Nakshatra Lord <strong className="text-[#302E29]">{activeRow.nakshatraLord}</strong>.
                      </p>
                      <p className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[11px] text-[#302E29]">
                        Convention: {String(activeRow.raw.nodeCalculationConvention || 'mean')} node
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2.5 text-xs">
                      <div className="flex items-center justify-between rounded-xl bg-[#477D64]/[0.07] px-3 py-2">
                        <span className="font-medium text-[#477D64]">✓ Supporting Channels</span>
                        <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums font-semibold text-[#477D64]">
                          +{activeRow.supportingCount ?? 0}
                        </span>
                      </div>
                      <div className="flex items-center justify-between rounded-xl bg-[#A65349]/[0.07] px-3 py-2">
                        <span className="font-medium text-[#A65349]">▲ Constraining Channels</span>
                        <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums font-semibold text-[#A65349]">
                          −{activeRow.constrainingCount ?? 0}
                        </span>
                      </div>
                      <p className="text-[#716B60] capitalize">
                        Mode: {activeRow.competingMode} ·{' '}
                        {lab ? 'K07 CIRs linked:' : 'Competing Signals:'} {activeRow.linkedCirs}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-5">
                {activeRow.isNode ? (
                  <VectorAxisStrip
                    title={
                      lab
                        ? `${activeRow.name} — 7D Nodal Condition Intelligence (NCI)`
                        : `${activeRow.name} — Nodal Condition Profile`
                    }
                    subtitle="Nodes isolate dispositor, axis, conjunction, and D9 congruence without fabricating Shadbala"
                    axes={nciAxes}
                    isLabMode={lab}
                    onSelectAxis={() => onInspectEntity(activeRow.entityRef)}
                  />
                ) : (
                  <VectorAxisStrip
                    title={
                      lab
                        ? `${activeRow.name} — 5D Planetary Health Vector (PHI)`
                        : `${activeRow.name} — Planetary Health Profile`
                    }
                    axes={phiAxes}
                    isLabMode={lab}
                    onSelectAxis={() => onInspectEntity(activeRow.entityRef)}
                  />
                )}
              </div>
            </div>
          )}

          {/* Subtab 2: Health & Capacity */}
          {explorerTab === 'health' && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-4">
                {activeRow.isNode ? (
                  <VectorAxisStrip
                    title={lab ? '7D Nodal Condition Intelligence (NCI)' : '7-Axis Nodal Condition Profile'}
                    axes={nciAxes}
                    isLabMode={lab}
                    onSelectAxis={() => onInspectEntity(activeRow.entityRef)}
                  />
                ) : (
                  <>
                    <VectorAxisStrip
                      title={
                        lab
                          ? '5-Dimension Planetary Health (PH-D01..PH-D05)'
                          : '5-Dimension Planetary Health Profile'
                      }
                      axes={phiAxes}
                      isLabMode={lab}
                      onSelectAxis={() => onInspectEntity(activeRow.entityRef)}
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 border-t border-[#DED6C8] pt-4 text-xs">
                      <div className="rounded-xl bg-[#F7F4EE] p-3">
                        <p className="text-[#716B60]">Shadbala vs BPHS Minimum</p>
                        <p className="mt-1 font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-base font-semibold text-[#302E29]">
                          {activeRow.shadbalaRupas != null ? `${activeRow.shadbalaRupas.toFixed(2)} R` : '—'}
                          <span className="ml-1.5 text-xs font-normal text-[#716B60]">
                            / {activeRow.bphsMinRupas != null ? `${activeRow.bphsMinRupas.toFixed(1)} R` : '—'}
                          </span>
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#716B60]">
                          {activeRow.passesBphsMin === true
                            ? '✓ Meets classical BPHS threshold'
                            : activeRow.passesBphsMin === false
                            ? '▲ Below classical BPHS threshold'
                            : 'Threshold unavailable'}
                        </p>
                      </div>
                      <div className="rounded-xl bg-[#F7F4EE] p-3">
                        <p className="text-[#716B60]">Bhinnashtakavarga (BAV)</p>
                        <p className="mt-1 font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-base font-semibold text-[#302E29]">
                          {activeRow.bavBindus != null ? `${activeRow.bavBindus} / 8` : 'Unavailable'}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#716B60]">Natal sign bindu support</p>
                      </div>
                      <div className="rounded-xl bg-[#F7F4EE] p-3">
                        <p className="text-[#716B60]">Vimshopaka Bala</p>
                        <p className="mt-1 font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-base font-semibold text-[#302E29]">
                          {activeRow.vimshopakaPct != null ? `${activeRow.vimshopakaPct}%` : 'Unavailable'}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#716B60]">Harmonic divisional capacity</p>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Subtab 3: Dignity & Operating */}
          {explorerTab === 'dignity' && (
            <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-4 text-xs">
              <h3 className="ci-display text-[16px] font-semibold text-[#302E29]">
                Dignity, Motion & Operating Integrity
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="rounded-xl bg-[#F7F4EE] p-3.5">
                  <p className="text-[#716B60]">D1 Dignity</p>
                  <p className="mt-1 font-semibold text-[#302E29] text-sm">{activeRow.dignity}</p>
                </div>
                <div className="rounded-xl bg-[#F7F4EE] p-3.5">
                  <p className="text-[#716B60]">Motion State</p>
                  <p className="mt-1 font-semibold text-[#302E29] text-sm">
                    {activeRow.isRetrograde ? 'Retrograde (Vakri)' : 'Direct Motion'}
                  </p>
                </div>
                <div className="rounded-xl bg-[#F7F4EE] p-3.5">
                  <p className="text-[#716B60]">Solar Combustion (Asta)</p>
                  <p className="mt-1 font-semibold text-[#302E29] text-sm">
                    {activeRow.isNode
                      ? 'Node N/A'
                      : activeRow.isCombust
                      ? '▲ Combust'
                      : '✓ Clear of Combustion'}
                  </p>
                </div>
                <div className="rounded-xl bg-[#F7F4EE] p-3.5">
                  <p className="text-[#716B60]">Baladi Avastha & Flags</p>
                  <p className="mt-1 font-semibold text-[#302E29] text-sm">
                    {activeRow.baladiAvastha}
                    {activeRow.isVargottama ? ' · Vargottama' : ''}
                    {activeRow.isGandanta ? ' · Gandanta' : ''}
                  </p>
                </div>
              </div>
              <div className="border-t border-[#DED6C8] pt-3 text-[#716B60]">
                Cross-frame house placements: Whole-Sign H{String(asRec(activeRow.raw.positions).d1House ?? '—')} ·
                Sripati H{String(asRec(activeRow.raw.positions).sripatiHouse ?? '—')} · KP Placidus H
                {String(asRec(activeRow.raw.positions).kpHouse ?? '—')}
              </div>
            </div>
          )}

          {/* Subtab 4: Structural Authority */}
          {explorerTab === 'authority' && (
            <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-4">
              <VectorAxisStrip
                title={
                  lab
                    ? `${activeRow.name} — 10D Planetary Authority & Influence (PAI)`
                    : `${activeRow.name} — Authority & Influence Profile`
                }
                subtitle={
                  lab
                    ? 'Separated from intrinsic health (PHI); measures structural reach across governance, dispositorship & network'
                    : 'Evaluated separately from intrinsic health; measures structural reach across house lordship, dispositorship & network'
                }
                axes={paiAxes}
                isLabMode={lab}
                onSelectAxis={() => onInspectEntity(activeRow.entityRef)}
              />
              {activeRow.reachabilityShare != null && (
                <p className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-xs text-[#716B60]">
                  Structural reachability share: {Math.round(activeRow.reachabilityShare * 100)}%
                </p>
              )}
            </div>
          )}

          {/* Subtab 5: House Footprint */}
          {explorerTab === 'footprint' && (
            <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="ci-display text-[16px] font-semibold text-[#302E29]">
                    12-House Structural Footprint for {activeRow.name}
                  </h3>
                  <p className="text-xs text-[#716B60]">
                    Separates direct occupancy, house governance (Bhavesha), and Parashari Graha Drishti. Click any house to inspect.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateView('relational', 'influence-footprints')}
                  className="text-xs font-medium text-[#A68B5E] hover:text-[#302E29] cursor-pointer"
                >
                  Open Full 9×12 Matrix →
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2.5">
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
                      className={`rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                        active
                          ? 'border-[#8D829F]/45 bg-[#EBE5DA]/60 hover:border-[#302E29]'
                          : 'border-[#DED6C8] bg-[#F7F4EE]/60 text-[#716B60] hover:border-[#DED6C8]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-xs font-semibold text-[#302E29]">
                          H{h}
                        </span>
                        {active && <ArrowUpRight className="h-3 w-3 text-[#716B60]" />}
                      </div>
                      <p className="mt-1.5 text-[11px] leading-snug text-[#716B60]">
                        {active
                          ? [
                              occ ? 'Occupied' : null,
                              gov ? 'Governed' : null,
                              asp ? 'Aspected' : null,
                            ]
                              .filter(Boolean)
                              .join(' · ')
                          : 'No direct link'}
                      </p>
                    </button>
                  );
                })}
              </div>

              {(asArr(activeFpRec.aspectedPlanets).length > 0 ||
                asArr(activeFpRec.associatedPlanets).length > 0) && (
                <div className="border-t border-[#DED6C8] pt-3 text-xs text-[#716B60] flex flex-wrap gap-x-6 gap-y-1">
                  <span>
                    Aspected planets:{' '}
                    <strong className="text-[#302E29]">
                      {asArr<string>(activeFpRec.aspectedPlanets).join(', ') || 'None'}
                    </strong>
                  </span>
                  <span>
                    Conjunct companions:{' '}
                    <strong className="text-[#302E29]">
                      {asArr<string>(activeFpRec.associatedPlanets).join(', ') || 'Alone'}
                    </strong>
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Subtab 6: Responsibilities */}
          {explorerTab === 'responsibilities' && (
            <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="ci-display text-[16px] font-semibold text-[#302E29]">
                  Functional Deliverability Responsibilities
                </h3>
                <button
                  type="button"
                  onClick={() => onNavigateView('planets', 'functional-deliverability')}
                  className="text-xs font-medium text-[#A68B5E] hover:text-[#302E29] cursor-pointer"
                >
                  Open All Responsibilities →
                </button>
              </div>
              {activeRow.responsibilities.length === 0 ? (
                <p className="text-xs text-[#716B60]">
                  {activeRow.isNode
                    ? 'Lunar nodes carry 0 direct house-lordship responsibilities (Chaya Graha model).'
                    : lab
                    ? 'No discrete K08 responsibility profiles projected for this planet yet.'
                    : 'No discrete house-lordship responsibility profiles projected for this planet yet.'}
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {activeRow.responsibilities.map((r, idx) => (
                    <button
                      key={String(r.responsibilityId || idx)}
                      type="button"
                      onClick={() => onInspectEntity(String(r.targetFunctionRef || activeRow.entityRef))}
                      className="rounded-xl border border-[#DED6C8] bg-[#F7F4EE] p-3.5 text-left hover:border-[#A68B5E] transition-colors cursor-pointer space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-[#302E29] capitalize">
                          {humanize(r.kind)} → {String(r.targetFunctionRef)}
                        </span>
                        <ArrowUpRight className="h-3.5 w-3.5 text-[#716B60]" />
                      </div>
                      <p className="text-[11px] text-[#716B60] capitalize">
                        Orientation: {humanize(r.orientation)} · Status: {humanize(r.deliverabilityStatus)}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Subtab 7: Dependencies */}
          {explorerTab === 'dependencies' && (
            <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-4 text-xs">
              <div className="flex items-center justify-between gap-2">
                <h3 className="ci-display text-[16px] font-semibold text-[#302E29]">
                  Sign & Stellar Dispositor Dependencies
                </h3>
                <button
                  type="button"
                  onClick={() => onNavigateView('relational', 'dispositor-networks')}
                  className="text-xs font-medium text-[#A68B5E] hover:text-[#302E29] cursor-pointer"
                >
                  Open Dispositor Network →
                </button>
              </div>
              {subjDep ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="rounded-xl bg-[#F7F4EE] p-3">
                      <p className="text-[#716B60]">Direct Sign Dispositor</p>
                      <p className="mt-1 font-semibold text-[#302E29]">
                        {String(subjDep.directDispositorSubject || 'Self')}
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#F7F4EE] p-3">
                      <p className="text-[#716B60]">Stellar (Nakshatra) Lord</p>
                      <p className="mt-1 font-semibold text-[#302E29]">
                        {String(subjDep.nakshatraLordSubject || activeRow.nakshatraLord)}
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#F7F4EE] p-3">
                      <p className="text-[#716B60]">Hops to Terminal Basin</p>
                      <p className="mt-1 font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums font-semibold text-[#302E29]">
                        {String(subjDep.hopsToTerminalBasin ?? 0)}
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#F7F4EE] p-3">
                      <p className="text-[#716B60]">Upstream Dependents</p>
                      <p className="mt-1 font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums font-semibold text-[#302E29]">
                        {String(subjDep.totalUpstreamDependentCount ?? 0)}
                      </p>
                    </div>
                  </div>
                  <p className="text-[#716B60]">
                    {humanizeCopyText(String(subjDep.qualitativeSummary || ''), lab)}
                  </p>
                  {asArr<string>(subjDep.chainPathSubjects).length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <span className="text-[#716B60] mr-1">Chain:</span>
                      {asArr<string>(subjDep.chainPathSubjects).map((nodeName, idx) => (
                        <React.Fragment key={`${nodeName}-${idx}`}>
                          {idx > 0 && <span className="text-[#A68B5E]">→</span>}
                          <button
                            type="button"
                            onClick={() => openPlanetExplorer(nodeName)}
                            className="rounded-lg border border-[#DED6C8] bg-[#F7F4EE] px-2 py-0.5 font-medium text-[#302E29] hover:border-[#A68B5E] cursor-pointer"
                          >
                            {nodeName}
                          </button>
                        </React.Fragment>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-[#716B60]">
                  Loading dispositor topology for {activeRow.name}…
                </p>
              )}
            </div>
          )}

          {/* Subtab 8: Modifications */}
          {explorerTab === 'modifications' && (
            <div className="space-y-4">
              <ModificationLedgerView
                entries={pmlEntries}
                isLabMode={lab}
                onInspectEntity={onInspectEntity}
                emptyMessage={
                  lab
                    ? `No K05 mitigation, cancellation (I05), or compensation (I06) triggers recorded specifically for ${activeRow.name}.`
                    : `No cancellation or mitigating support rules triggered specifically for ${activeRow.name}.`
                }
              />
            </div>
          )}

          {/* Subtab 9: Divisional */}
          {explorerTab === 'divisional' && (
            <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-4 text-xs">
              <div className="flex items-center justify-between gap-2">
                <h3 className="ci-display text-[16px] font-semibold text-[#302E29]">
                  Divisional Congruence ({activeRow.name})
                </h3>
                <button
                  type="button"
                  onClick={() => onNavigateView('divisional', 'cross-divisional-comparison')}
                  className="text-xs font-medium text-[#A68B5E] hover:text-[#302E29] cursor-pointer"
                >
                  {lab ? 'Open Full Divisional Lab →' : 'Open Full Divisional View →'}
                </button>
              </div>
              {vargaRow ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="rounded-xl bg-[#F7F4EE] p-3">
                    <p className="text-[#716B60]">D1 Rashi vs D9 Navamsa</p>
                    <p className="mt-1 font-semibold text-[#302E29]">
                      {String(vargaRow.d1Sign)} → {String(vargaRow.d9Sign)}
                    </p>
                    <p className="mt-0.5 text-[#716B60]">
                      {String(vargaRow.d1Dignity)} → {String(vargaRow.d9Dignity)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#F7F4EE] p-3">
                    <p className="text-[#716B60]">Classification</p>
                    <p className="mt-1 font-semibold text-[#302E29] capitalize">
                      {humanize(vargaRow.divisionalClassification)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#F7F4EE] p-3">
                    <p className="text-[#716B60]">Vimshopaka Strength</p>
                    <p className="mt-1 font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums font-semibold text-[#302E29]">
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
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2">
                  {divisionsList.slice(0, 8).map((div) => {
                    const hit = asArr(div.placements).find(
                      (pl) => String(pl.name) === activeRow.name
                    );
                    if (!hit) return null;
                    return (
                      <div key={String(div.division)} className="rounded-xl bg-[#F7F4EE] px-3 py-2">
                        <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] font-semibold text-[#A68B5E]">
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

          {/* Subtab 10: Evidence */}
          {explorerTab === 'evidence' && (
            <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="ci-display text-[16px] font-semibold text-[#302E29]">
                  Epistemic Trust & Boundary Audit
                </h3>
                <button
                  type="button"
                  onClick={() => onInspectEntity(activeRow.entityRef)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#37342E] px-3 py-1.5 text-xs font-medium text-[#F7F4EE] hover:bg-[#302E29] cursor-pointer"
                >
                  <span>Open Inspector Drawer</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-xl bg-[#F7F4EE] p-3.5 space-y-1">
                  <p className="font-semibold text-[#302E29]">Epistemic Rules Enforced</p>
                  <p className="text-[#716B60]">
                    Planetary dimensions remain uncollapsed without composite scoring. Missing inputs stay
                    blocked rather than coerced to zero.
                  </p>
                </div>
                <div className="rounded-xl bg-[#F7F4EE] p-3.5 space-y-1">
                  <p className="font-semibold text-[#302E29]">Sensitivity & Boundary Watch</p>
                  <p className="text-[#716B60]">
                    {activeRow.issue5Sensitive
                      ? lab
                        ? '▲ Shadbala Issue #5 threshold boundary sensitive — modern vs classical Rupas pass/fail differs.'
                        : '▲ Borderline classical vs. modern strength threshold — both readings sit close to the minimum baseline.'
                      : activeRow.isGandanta
                      ? '▲ Gandanta junction degree — verify birth-time precision.'
                      : '✓ Condition stable across standard degree tolerance.'}
                  </p>
                </div>
              </div>
            </div>
          )}
        </EntityExplorerArchetype>
      </div>
    );
  }

  // ═════════════════════════════════════════════════════════════════════════════
  // VIEW B: PLANETARY OVERVIEW
  // ═════════════════════════════════════════════════════════════════════════════
  if (activeDestId === 'planetary-overview') {
    const passingBphs = normalizedRows.classical.filter((r) => r.passesBphsMin === true).length;
    const retroCount = normalizedRows.classical.filter((r) => r.isRetrograde).length;
    const vargottamaCount = normalizedRows.classical.filter((r) => r.isVargottama).length;
    const constrainedWatch = normalizedRows.classical.filter(
      (r) => r.isCombust || r.passesBphsMin === false || r.linkedCirs > 0
    );

    return (
      <div className="space-y-5">
        {viewJumpStrip}

        {/* Saturn Flagship Spotlight Card + Overview KPI Strip */}
        <section className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-4">
          <ArchetypeMetadataStrip
            items={[
              { label: 'Classical Planets', value: `${normalizedRows.classical.length}`, mono: true },
              {
                label: 'Lunar Nodes',
                value: lab ? `${normalizedRows.nodes.length} (7D NCI)` : `${normalizedRows.nodes.length}`,
                mono: true,
              },
              { label: 'BPHS Threshold Met', value: `${passingBphs}/${normalizedRows.classical.length}`, mono: true, tone: 'support' },
              { label: 'Retrograde', value: `${retroCount}`, mono: true },
              { label: 'Vargottama', value: `${vargottamaCount}`, mono: true },
            ]}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {normalizedRows.classical.map((p) => {
              const g = GRAHA_GLYPHS[p.name];
              const isSaturnCard = p.name === 'Saturn';
              return (
                <div
                  key={p.name}
                  className={`rounded-2xl border p-4 transition-colors space-y-3 ${
                    isSaturnCard
                      ? 'border-[#A68B5E]/55 bg-[#F7F4EE]'
                      : 'border-[#DED6C8] bg-[#FDFBF7]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="ci-display text-[15px] font-semibold text-[#302E29]">
                        <span className="mr-1.5 text-[#A68B5E]">{g?.symbol}</span>
                        {p.name}
                      </p>
                      <p className="text-[11px] text-[#716B60] capitalize">{p.role}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => openPlanetExplorer(p.name)}
                      className="rounded-lg border border-[#DED6C8] bg-[#FDFBF7] px-2.5 py-1 text-[11px] font-medium text-[#302E29] hover:border-[#A68B5E] cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Explore →
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-[11px]">
                    <div>
                      <span className="text-[#716B60] block">Sign · House</span>
                      <span className="font-medium text-[#302E29]">
                        {p.sign} · H{p.house ?? '—'}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#716B60] block">Shadbala</span>
                      <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums font-medium text-[#302E29]">
                        {p.shadbalaRupas != null ? `${p.shadbalaRupas.toFixed(2)} R` : '—'}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#716B60] block">D1 Dignity</span>
                      <span className="font-medium text-[#302E29] truncate block">{p.dignity}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-[#DED6C8]/80 pt-2 text-[11px]">
                    <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums">
                      <span className="text-[#477D64]">+{p.supportingCount ?? 0}</span>
                      {' / '}
                      <span className="text-[#A65349]">−{p.constrainingCount ?? 0}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => onInspectEntity(p.entityRef)}
                      className="text-[#716B60] hover:text-[#302E29] cursor-pointer"
                    >
                      Lineage ↗
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Nodal Axis Isolation Panel */}
        <section className="rounded-2xl border border-[#8D829F]/35 bg-[#FDFBF7] p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
                {lab
                  ? 'Lunar Nodes — 7D Nodal Condition Axis (Isolated from Shadbala/BAV)'
                  : 'Lunar Nodes — Dispositor & Axis Condition'}
              </h3>
              <p className="text-xs text-[#716B60]">
                {humanizeCopyText(
                  String(
                    jointNodalAxis.qualitativeBalanceNote ||
                      'Rahu & Ketu never receive fabricated Rupas or BAV bindus; evaluated strictly via dispositors and house axis.'
                  ),
                  lab
                )}
              </p>
            </div>
            <AvailabilityStateBadge state="not_applicable" label="Node N/A for Shadbala" compact />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {normalizedRows.nodes.map((n) => (
              <div
                key={n.name}
                className="rounded-xl border border-[#DED6C8] bg-[#F7F4EE] p-4 flex items-center justify-between gap-3"
              >
                <div className="space-y-1 text-xs">
                  <p className="ci-display text-[15px] font-semibold text-[#302E29]">
                    {GRAHA_GLYPHS[n.name]?.symbol} {n.name} · {n.fullSign} (H{n.house ?? '—'})
                  </p>
                  <p className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[#716B60]">
                    {n.dms} · {n.nakshatra} · Star Lord: {n.nakshatraLord}
                  </p>
                  <p className="text-[#716B60]">{n.dignity}</p>
                </div>
                <button
                  type="button"
                  onClick={() => openPlanetExplorer(n.name)}
                  className="rounded-lg border border-[#DED6C8] bg-[#FDFBF7] px-3 py-1.5 text-xs font-medium text-[#302E29] hover:border-[#8D829F] cursor-pointer shrink-0"
                >
                  {lab ? 'Inspect 7D →' : 'Inspect →'}
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Active Watchpoints + Capacity vs Integrity Scatterplot */}
        {constrainedWatch.length > 0 && (
          <section className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-2.5 text-xs">
            <h3 className="ci-display text-[16px] font-semibold text-[#302E29]">
              Boundary & Constraint Watchpoints ({constrainedWatch.length})
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {constrainedWatch.map((p) => (
                <button
                  key={p.name}
                  type="button"
                  onClick={() => openPlanetExplorer(p.name)}
                  className="flex items-center justify-between rounded-xl border border-[#DED6C8] bg-[#F7F4EE] px-3.5 py-2.5 text-left hover:border-[#A65349]/50 cursor-pointer"
                >
                  <span>
                    <strong className="text-[#302E29]">{p.name}</strong>{' '}
                    <span className="text-[#716B60]">
                      {[
                        p.isCombust ? 'Combust' : null,
                        p.passesBphsMin === false ? 'Below BPHS Min' : null,
                        p.issue5Sensitive
                          ? lab
                            ? 'Issue #5 sensitive'
                            : 'Borderline strength threshold'
                          : null,
                        p.linkedCirs > 0
                          ? lab
                            ? `${p.linkedCirs} K07 tension`
                            : `${p.linkedCirs} competing signal${p.linkedCirs > 1 ? 's' : ''}`
                          : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  </span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-[#716B60]" />
                </button>
              ))}
            </div>
          </section>
        )}

        <CapacityIntegrityScatterplot
          title="Planetary Intrinsic Capacity vs. Integrity Map"
          subtitle={
            lab
              ? 'Identifies strong-but-constrained Grahas directly without collapsing 5D PHI into a single score.'
              : 'Shows strong-but-constrained planets clearly without collapsing distinct qualities into a single score.'
          }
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
      </div>
    );
  }

  // ═════════════════════════════════════════════════════════════════════════════
  // VIEW C: DEDICATED RANKINGS / HEALTH / VULNERABILITIES / RESILIENCE / DELIVERABILITY
  // ═════════════════════════════════════════════════════════════════════════════
  if (
    activeDestId === 'strength-capacity-rankings' ||
    activeDestId === 'authority-influence-rankings' ||
    activeDestId === 'planetary-health-profiles' ||
    activeDestId === 'planetary-vulnerabilities' ||
    activeDestId === 'planetary-resilience' ||
    activeDestId === 'functional-deliverability'
  ) {
    return (
      <div className="space-y-5">
        {viewJumpStrip}

        {/* 1. Strength & Capacity Rankings */}
        {activeDestId === 'strength-capacity-rankings' && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="ci-display text-[18px] font-semibold text-[#302E29]">
                    Shadbala, Ashtakavarga & Vimshopaka Capacity Comparison
                  </h2>
                  <p className="text-xs text-[#716B60]">
                    Classical 7 Grahas ranked against BPHS Rupa minimums; Lunar Nodes are isolated cleanly below.
                  </p>
                </div>
                <span className="text-[11px] font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[#716B60]">
                  Uncollapsed Classical Scales
                </span>
              </div>

              <div className="space-y-2.5">
                {[...normalizedRows.classical]
                  .sort((a, b) => (b.bphsRatio ?? 0) - (a.bphsRatio ?? 0))
                  .map((p) => {
                    const ratio = p.bphsRatio ?? (p.shadbalaRupas && p.bphsMinRupas ? p.shadbalaRupas / p.bphsMinRupas : null);
                    const pct = ratio != null ? Math.min(100, Math.round((ratio / 2) * 100)) : 0;
                    return (
                      <div
                        key={p.name}
                        className="rounded-xl border border-[#DED6C8] bg-[#F7F4EE] p-3.5 space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <button
                            type="button"
                            onClick={() => openPlanetExplorer(p.name)}
                            className="ci-display text-[14px] font-semibold text-[#302E29] hover:text-[#A68B5E] cursor-pointer"
                          >
                            {GRAHA_GLYPHS[p.name]?.symbol} {p.name}
                          </button>
                          <div className="flex flex-wrap items-center gap-4 font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums">
                            <span>
                              Shadbala:{' '}
                              <strong className="text-[#302E29]">
                                {p.shadbalaRupas != null ? `${p.shadbalaRupas.toFixed(2)} R` : '—'}
                              </strong>
                            </span>
                            <span>
                              BAV:{' '}
                              <strong className="text-[#302E29]">
                                {p.bavBindus != null ? `${p.bavBindus}/8` : '—'}
                              </strong>
                            </span>
                            <span>
                              Vimshopaka:{' '}
                              <strong className="text-[#302E29]">
                                {p.vimshopakaPct != null ? `${p.vimshopakaPct}%` : '—'}
                              </strong>
                            </span>
                            <span
                              className={
                                p.passesBphsMin === true
                                  ? 'text-[#477D64] font-semibold'
                                  : p.passesBphsMin === false
                                  ? 'text-[#A65349] font-semibold'
                                  : 'text-[#716B60]'
                              }
                            >
                              {ratio != null ? `${ratio.toFixed(2)}× BPHS` : 'N/A'}
                            </span>
                          </div>
                        </div>
                        <div className="h-2 w-full rounded-full bg-[#DED6C8]/70 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              p.passesBphsMin === false ? 'bg-[#C47C6E]' : 'bg-[#477D64]'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>

            <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
              <span>
                <strong className="text-[#302E29]">Rahu & Ketu Isolation:</strong> Classical Shadbala & Ashtakavarga bindus do not exist for shadow nodes (`Node N/A`).
              </span>
              <div className="flex gap-2">
                {normalizedRows.nodes.map((n) => (
                  <button
                    key={n.name}
                    type="button"
                    onClick={() => openPlanetExplorer(n.name)}
                    className="rounded-lg border border-[#8D829F]/40 bg-[#F7F4EE] px-2.5 py-1 font-medium text-[#302E29] cursor-pointer"
                  >
                    {n.name} {lab ? '(7D NCI) →' : 'Profile →'}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 2. Authority & Influence Rankings (10D PAI) */}
        {activeDestId === 'authority-influence-rankings' && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-4">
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
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {normalizedRows.all.map((p) => (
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
                      <span className="text-[11px] text-[#716B60] capitalize">{p.role}</span>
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
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 3. Planetary Health Profiles */}
        {activeDestId === 'planetary-health-profiles' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {normalizedRows.classical.map((p) => (
              <div
                key={p.name}
                className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="ci-display text-[16px] font-semibold text-[#302E29]">
                      {GRAHA_GLYPHS[p.name]?.symbol} {p.name} · {p.fullSign} (H{p.house ?? '—'})
                    </h3>
                    <p className="text-[11px] text-[#716B60]">
                      {p.dignity} · {p.isRetrograde ? 'Retrograde' : 'Direct'} ·{' '}
                      {p.isCombust ? 'Combust' : 'Uncombust'} · {p.baladiAvastha}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openPlanetExplorer(p.name)}
                    className="rounded-lg border border-[#DED6C8] bg-[#F7F4EE] px-2.5 py-1 text-xs font-medium text-[#302E29] hover:border-[#A68B5E] cursor-pointer"
                  >
                    Explorer →
                  </button>
                </div>
                <VectorAxisStrip
                  compact
                  isLabMode={lab}
                  axes={p.phiDims.map((d) => ({
                    id: normalizeDimId(d.dimensionId),
                    label: String(d.dimensionKey || d.dimensionId),
                    value: typeof d.scalarValue === 'number' ? d.scalarValue : null,
                    displayValue: typeof d.displayValue === 'string' ? d.displayValue : null,
                    state: (d.measurementState as VectorAxisItem['state']) || 'measured',
                  }))}
                  onSelectAxis={() => onInspectEntity(p.entityRef)}
                />
              </div>
            ))}
          </div>
        )}

        {/* 4. Planetary Vulnerabilities */}
        {activeDestId === 'planetary-vulnerabilities' && (
          <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-4">
            <div>
              <h2 className="ci-display text-[18px] font-semibold text-[#302E29]">
                Planetary Constraint & Affliction Exposure Ledger
              </h2>
              <p className="text-xs text-[#716B60]">
                Vulnerabilities remain transparently documented alongside strengths without cancelling them out.
              </p>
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
                    <div className="flex items-center gap-3">
                      <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[#A65349]">
                        −{p.constrainingCount ?? 0} strain channels
                      </span>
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
        )}

        {/* 5. Planetary Resilience */}
        {activeDestId === 'planetary-resilience' && (
          <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-4">
            <div>
              <h2 className="ci-display text-[18px] font-semibold text-[#302E29]">
                Divisional Backing, Vargottama & Independent Support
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
        )}

        {/* 6. Functional Deliverability */}
        {activeDestId === 'functional-deliverability' && (
          <AnalyticalDataGrid
            rows={normalizedRows.all}
            columns={comparisonColumns}
            getRowKey={(r) => r.entityRef}
            onRowClick={(r) => openPlanetExplorer(r.name)}
            caption="Functional governance responsibilities per planet. Click any planet to inspect its full deliverable pathways."
          />
        )}
      </div>
    );
  }

  // ═════════════════════════════════════════════════════════════════════════════
  // VIEW D: PLANETARY COMPARISON MATRIX (Default + Matrix Lens Switcher)
  // ═════════════════════════════════════════════════════════════════════════════
  return (
    <div className="space-y-5">
      {viewJumpStrip}

      <ComparativeMatrixArchetype
        metadata={[
          { label: 'Active Frame', value: humanize(houseFrame) },
          { label: 'Classical Planets', value: `${normalizedRows.classical.length}`, mono: true },
          {
            label: 'Lunar Nodes',
            value: lab
              ? `${normalizedRows.nodes.length} (7D NCI Isolated)`
              : `${normalizedRows.nodes.length} (Nodal Axis)`,
            mono: true,
          },
          { label: 'Scoring Basis', value: 'Uncollapsed Vector Axes' },
        ]}
        controls={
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
          caption="Select rows to compare multiple planets side-by-side, or click any row to open Lineage Inspector."
        />

        {activeRow && !activeRow.isNode && (
          <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="ci-display text-[17px] font-semibold text-[#302E29]">
                  {activeRow.name} — {lab ? '5D Planetary Health Vector (PHI)' : '5-Axis Planetary Health Profile'}
                </h3>
                <p className="text-xs text-[#716B60]">
                  Select any planet or open its dedicated Planet Explorer dossier.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {normalizedRows.classical.map((p) => (
                  <button
                    key={p.name}
                    type="button"
                    onClick={() => setSelectedPlanet(p.name)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium cursor-pointer ${
                      p.name === activeRow.name
                        ? 'bg-[#37342E] text-[#F7F4EE]'
                        : 'bg-[#EBE5DA] text-[#716B60] hover:text-[#302E29]'
                    }`}
                  >
                    {p.name}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => openPlanetExplorer(activeRow.name)}
                  className="rounded-lg border border-[#A68B5E] px-2.5 py-1 text-xs font-medium text-[#302E29] hover:bg-[#E9DDC7] cursor-pointer"
                >
                  Open {activeRow.name} Explorer →
                </button>
              </div>
            </div>
            <VectorAxisStrip
              isLabMode={lab}
              axes={activeRow.phiDims.map((d) => ({
                id: normalizeDimId(d.dimensionId),
                label: String(d.dimensionKey || d.dimensionId),
                value: typeof d.scalarValue === 'number' ? d.scalarValue : null,
                displayValue: typeof d.displayValue === 'string' ? d.displayValue : null,
                detail: typeof d.detailSummary === 'string' ? humanizeCopyText(d.detailSummary, lab) : undefined,
                state: (d.measurementState as VectorAxisItem['state']) || 'measured',
                trustCeiling: String(d.trustCeiling || 'usable'),
              }))}
              compact
              onSelectAxis={() => onInspectEntity(activeRow.entityRef)}
            />
          </div>
        )}

        <CapacityIntegrityScatterplot
          title="Planetary Intrinsic Capacity vs. Integrity Map"
          subtitle="Spot strong-but-constrained planets (bottom-right) directly without composite collapsing."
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
