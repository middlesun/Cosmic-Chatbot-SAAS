import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Layers } from 'lucide-react';
import AnalyticalDataGrid, { BlockedCellValue, type AnalyticalGridColumn } from '../AnalyticalDataGrid';
import CapacityIntegrityScatterplot, { type ScatterPoint } from '../CapacityIntegrityScatterplot';
import DiscreteHeatMatrix, { type HeatMatrixCell } from '../DiscreteHeatMatrix';
import DualChannelComparator from '../DualChannelComparator';
import { useIntelligence } from '../IntelligenceContext';
import { buildLabHouseColumns } from '../lab/LabComparisonColumn';
import { ComparativeMatrixArchetype, EntityExplorerArchetype } from '../PageArchetypeShells';
import {
  formatShortSign,
  type ChartIntelligenceHouseFrame,
  type ChartIntelligencePillarId,
  type ChartIntelligenceViewId,
  type IntelligenceViewDef,
  type LabHouseOverlayEntryClient,
} from '../intelligenceTypes';
import {
  asArr,
  asNum,
  asRec,
  CategoryQuickTabs,
  GRAHA_SYMBOLS,
  humanize,
  JyotishTerm,
  type AnyRec,
} from './sharedHelpers';

export interface HouseIntelligenceWorkspaceProps {
  destination?: IntelligenceViewDef;
  data: AnyRec;
  houseFrame: ChartIntelligenceHouseFrame;
  isLabMode?: boolean;
  onInspectEntity: (ref: string) => void;
  onNavigateView: (pillar: ChartIntelligencePillarId, view: ChartIntelligenceViewId) => void;
}

const HOUSE_TABS: Array<{
  pillar: ChartIntelligencePillarId;
  view: ChartIntelligenceViewId;
  label: string;
}> = [
  { pillar: 'houses', view: 'house-overview', label: 'Houses Overview & Matrix' },
  { pillar: 'houses', view: 'house-lord-analysis', label: 'House Lords' },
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

export const HouseIntelligenceWorkspace: React.FC<HouseIntelligenceWorkspaceProps> = ({
  destination,
  data,
  houseFrame,
  isLabMode,
  onInspectEntity,
  onNavigateView,
}) => {
  const activeDestId = destination?.id || 'house-overview';
  const houses = useMemo(() => asArr(data.houses), [data.houses]);
  const { focusedHouse, setFocusedHouse } = useIntelligence();

  const [selectedHouseNum, setSelectedHouseNum] = useState<number>(() => focusedHouse ?? 1);
  useEffect(() => {
    if (focusedHouse != null && focusedHouse >= 1 && focusedHouse <= 12) {
      setSelectedHouseNum(focusedHouse);
    }
  }, [focusedHouse]);

  const handleSelectHouse = (hn: number) => {
    setSelectedHouseNum(hn);
    setFocusedHouse(hn);
  };

  const [explorerTab, setExplorerTab] = useState<'placements' | 'strength' | 'channels' | 'cusp'>(
    'placements'
  );
  const [frameShiftOnly, setFrameShiftOnly] = useState<boolean>(false);
  const [watchpointsOnly, setWatchpointsOnly] = useState<boolean>(false);

  const labHouseRec = isLabMode ? asRec(data.labOverlay) : null;
  const houseOverlays =
    labHouseRec && labHouseRec.laboratoryActive === true
      ? (asRec(labHouseRec.houses) as Record<string | number, LabHouseOverlayEntryClient>)
      : null;

  const filteredHouses = useMemo(() => {
    return houses.filter((h) => {
      if (frameShiftOnly && asArr(h.shiftedFromWholeSign).length === 0) return false;
      if (watchpointsOnly) {
        const hn = Number(h.houseNumber);
        const hasCon =
          asArr(h.constrainingChannels).length + asArr(h.residualConstraints).length > 0;
        if (!hasCon && ![6, 8, 12].includes(hn)) return false;
      }
      return true;
    });
  }, [frameShiftOnly, houses, watchpointsOnly]);

  const shiftedHouseCount = useMemo(
    () => houses.filter((h) => asArr(h.shiftedFromWholeSign).length > 0).length,
    [houses]
  );

  const quickNav = (
    <CategoryQuickTabs
      items={HOUSE_TABS}
      activeViewId={activeDestId}
      onNavigateView={onNavigateView}
    />
  );

  const frameNotice = (
    <div className="rounded-2xl border border-[#DED6C8] bg-[#EBE5DA]/65 px-4 py-3 text-xs text-[#716B60] flex flex-wrap items-center justify-between gap-2">
      <div className="min-w-0 flex-1">
        <strong className="font-semibold text-[#302E29]">Frame Separation Enforced:</strong>{' '}
        Active frame is <strong className="text-[#302E29] capitalize">{humanize(houseFrame)}</strong>.{' '}
        <JyotishTerm term="Bhavabala">Bhavabala</JyotishTerm>,{' '}
        <JyotishTerm term="Sarvashtakavarga">SAV</JyotishTerm>, and{' '}
        <JyotishTerm term="KP Sub-Lord">KP Sub-Lord</JyotishTerm> cusps remain strictly isolated without cross-frame averaging.
      </div>
      {shiftedHouseCount > 0 && (
        <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[11px] font-medium text-[#7A5E21] whitespace-nowrap shrink-0">
          {shiftedHouseCount} house{shiftedHouseCount > 1 ? 's' : ''} shifted vs Whole-Sign
        </span>
      )}
    </div>
  );

  // Common AnalyticalDataGrid columns
  const matrixColumns: AnalyticalGridColumn<AnyRec>[] = [
    {
      key: 'houseNumber',
      label: 'House',
      sticky: true,
      sortValue: (h) => Number(h.houseNumber),
      render: (h) => {
        const hn = Number(h.houseNumber);
        return (
          <div className="flex flex-col">
            <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums font-semibold text-[#A68B5E]">
              H{hn} · {formatShortSign(h.activeFrameSign || h.wholeSignName)}
            </span>
            <span className="text-[10.5px] text-[#716B60]">
              {HOUSE_MEANINGS[hn]?.sanskrit || ''}
            </span>
          </div>
        );
      },
    },
    {
      key: 'bhavesha',
      label: 'Bhavesha (Lord)',
      sortValue: (h) => String(h.bhaveshaSubject || ''),
      render: (h) => (
        <span>
          {GRAHA_SYMBOLS[String(h.bhaveshaSubject)] || ''} {String(h.bhaveshaSubject || '—')}
          {h.bhaveshaPlacedInHouse != null ? (
            <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[11px] text-[#716B60]">
              {' '}
              → H{String(h.bhaveshaPlacedInHouse)}
            </span>
          ) : null}
        </span>
      ),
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
          <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums">
            {Math.round(v)}v{r !== null ? ` (${r.toFixed(1)}R)` : ''}
          </span>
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
          sav >= 30 ? 'text-[#477D64]' : sav < 25 ? 'text-[#A65349]' : 'text-[#302E29]';
        return (
          <span className={`font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums font-semibold ${cls}`}>
            {sav} pt
          </span>
        );
      },
    },
    {
      key: 'kpSubLord',
      label: 'KP Sub-Lord',
      sortValue: (h) => String(asRec(h.cuspDetails).kpSubLord || ''),
      render: (h) => String(asRec(h.cuspDetails).kpSubLord || '—'),
    },
    {
      key: 'occupants',
      label: 'Occupants & Frame Shifts',
      render: (h) => {
        const occ = asArr<string>(h.activeOccupants);
        const shifted = asArr<string>(h.shiftedFromWholeSign);
        return (
          <span>
            {occ.length > 0 ? occ.join(', ') : 'Empty'}
            {shifted.length > 0 ? (
              <span className="ml-1.5 text-[11px] text-[#7A5E21]">
                (Shifted: {shifted.join(', ')})
              </span>
            ) : null}
          </span>
        );
      },
    },
    {
      key: 'deliverability',
      label: 'Deliverability',
      sortValue: (h) => String(h.deliverabilityStatus || ''),
      render: (h) => {
        const st = String(h.deliverabilityStatus || 'indeterminate');
        const sup = st.includes('support');
        const mix = st.includes('effort') || st.includes('mixed');
        return (
          <span
            className={`capitalize font-medium ${
              sup ? 'text-[#477D64]' : mix ? 'text-[#7A5E21]' : 'text-[#716B60]'
            }`}
          >
            {sup ? '✓' : mix ? '◐' : '·'} {humanize(st)}
          </span>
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

  // ── 1. HOUSE OVERVIEW, COMPARISON MATRIX, STRENGTH & WATCHPOINTS ─────────────
  if (activeDestId === 'house-overview') {
    const heatCols = [
      { key: 'bhavabala', label: 'Bhavabala' },
      { key: 'sav', label: 'SAV / 40' },
      { key: 'sup', label: '+Support' },
      { key: 'con', label: '−Constraint' },
      { key: 'shifts', label: 'Shifts' },
    ];
    const heatRows = houses.map((h) => ({
      key: String(h.houseNumber),
      label: `H${String(h.houseNumber)} · ${formatShortSign(h.activeFrameSign || h.wholeSignName)}`,
    }));
    const heatCells: HeatMatrixCell[] = houses.flatMap((h) => {
      const hn = String(h.houseNumber);
      const ref = `house:${hn}`;
      const bb = asNum(h.bhavabalaVirupas);
      const sav = asNum(h.savBindus);
      const sup = asArr(h.supportingChannels).length;
      const con = asArr(h.constrainingChannels).length;
      const shf = asArr(h.shiftedFromWholeSign).length;
      return [
        {
          rowKey: hn,
          colKey: 'bhavabala',
          value: bb !== null ? Math.min(1, bb / 600) : null,
          displayValue: bb !== null ? `${Math.round(bb)}` : undefined,
          polarity: 'support' as const,
          entityRef: ref,
        },
        {
          rowKey: hn,
          colKey: 'sav',
          value: sav !== null ? Math.min(1, sav / 40) : null,
          displayValue: sav !== null ? `${sav}` : undefined,
          polarity: 'support' as const,
          entityRef: ref,
        },
        {
          rowKey: hn,
          colKey: 'sup',
          value: Math.min(1, sup / 4),
          displayValue: `${sup}`,
          polarity: 'support' as const,
          entityRef: ref,
        },
        {
          rowKey: hn,
          colKey: 'con',
          value: Math.min(1, con / 4),
          displayValue: `${con}`,
          polarity: 'constraint' as const,
          entityRef: ref,
        },
        {
          rowKey: hn,
          colKey: 'shifts',
          value: Math.min(1, shf / 2),
          displayValue: shf > 0 ? `${shf}` : '0',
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
      <div className="space-y-5">
        {quickNav}
        {frameNotice}

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] px-4 py-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            {shiftedHouseCount > 0 && (
              <button
                type="button"
                onClick={() => setFrameShiftOnly((p) => !p)}
                className={`rounded-xl px-3 py-1.5 font-medium cursor-pointer ${
                  frameShiftOnly
                    ? 'bg-[#37342E] text-[#F7F4EE]'
                    : 'border border-[#DED6C8] bg-[#F7F4EE] text-[#5C5449] hover:border-[#A68B5E]'
                }`}
              >
                {frameShiftOnly ? 'Showing Frame-Shifted Houses' : `Frame-Shifted (${shiftedHouseCount})`}
              </button>
            )}
            <button
              type="button"
              onClick={() => setWatchpointsOnly((p) => !p)}
              className={`rounded-xl px-3 py-1.5 font-medium cursor-pointer ${
                watchpointsOnly
                  ? 'bg-[#A65349] text-[#FAF7F2]'
                  : 'border border-[#DED6C8] bg-[#F7F4EE] text-[#5C5449] hover:border-[#A68B5E]'
              }`}
            >
              {watchpointsOnly ? 'Showing Dusthana / Watchpoints' : 'Filter Watchpoints & Dusthana'}
            </button>
          </div>
          <button
            type="button"
            onClick={() => onNavigateView('relational', 'influence-footprints')}
            className="text-xs font-medium text-[#A68B5E] hover:text-[#302E29] cursor-pointer"
          >
            Inspect 12×12 House Matrix →
          </button>
        </div>

        <DiscreteHeatMatrix
          title="Twelve Bhavas — Capacity, SAV Bindus & Dual-Channel Balance"
          subtitle="Click any Bhava cell to inspect cuspal Sub-Lord, Bhavesha, and frame-isolated occupants"
          rowHeaders={heatRows}
          colHeaders={heatCols}
          cells={heatCells}
          maxValue={1}
          cornerLabel="Bhava"
          onCellClick={(cell) => cell.entityRef && onInspectEntity(cell.entityRef)}
        />

        <AnalyticalDataGrid
          rows={filteredHouses}
          columns={matrixColumns}
          getRowKey={(h) => String(h.houseNumber)}
          onRowClick={(h) => onInspectEntity(`house:${String(h.houseNumber)}`)}
          caption="Sortable 12-House Matrix — Click any Bhava row to open full cuspal, Ashtakavarga, and Bhavesha lineage."
        />

        <CapacityIntegrityScatterplot
          title="Twelve Houses: SAV Bindu Density vs. Bhavabala Strength"
          subtitle="Two independent strength scales plotted side-by-side without averaging into a single score"
          points={scatterPoints}
          xLabel="Sarvashtakavarga Bindus (Normalized / 42)"
          yLabel="Bhavabala Virupas (Normalized / 620)"
          xThreshold={0.62}
          yThreshold={0.65}
          onSelectEntity={onInspectEntity}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredHouses.map((h) => {
            const hn = Number(h.houseNumber);
            const occ = asArr<string>(h.activeOccupants);
            return (
              <div
                key={hn}
                onClick={() => {
                  handleSelectHouse(hn);
                  onInspectEntity(`house:${hn}`);
                }}
                className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-4 hover:border-[#A68B5E] transition-colors cursor-pointer space-y-2 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[11px] font-semibold text-[#A68B5E]">
                      House {hn} · {formatShortSign(h.activeFrameSign || h.wholeSignName)}
                    </p>
                    <p className="ci-display text-[15px] font-semibold text-[#302E29]">
                      {HOUSE_MEANINGS[hn]?.theme || `House ${hn}`}
                    </p>
                  </div>
                  <ArrowUpRight className="h-3.5 w-3.5 text-[#A68B5E] shrink-0" />
                </div>
                <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-[#716B60] font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums">
                  <span>Lord: {String(h.bhaveshaSubject || '—')} (H{String(h.bhaveshaPlacedInHouse ?? '—')})</span>
                  <span>SAV: {h.savBindus != null ? String(h.savBindus) : '—'}</span>
                </div>
                <p className="text-[11px] text-[#5C5449]">
                  Occupants: {occ.length > 0 ? occ.join(', ') : 'Empty'}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // ── 2. HOUSE COMPARISON MATRIX ───────────────────────────────────────────────
  if (activeDestId === 'house-comparison-matrix') {
    return (
      <div className="space-y-5">
        {quickNav}
        <ComparativeMatrixArchetype
          metadata={[
            { label: 'Houses', value: String(houses.length), mono: true },
            { label: 'Active Frame', value: humanize(houseFrame) },
            {
              label: 'Frame Shifts',
              value: String(shiftedHouseCount),
              mono: true,
              tone: shiftedHouseCount > 0 ? 'mixed' : 'support',
            },
          ]}
          controls={
            shiftedHouseCount > 0 ? (
              <button
                type="button"
                onClick={() => setFrameShiftOnly((p) => !p)}
                className={`rounded-xl px-3 py-1.5 text-xs font-medium cursor-pointer ${
                  frameShiftOnly
                    ? 'bg-[#37342E] text-[#F7F4EE]'
                    : 'border border-[#DED6C8] bg-[#FDFBF7] text-[#716B60] hover:border-[#A68B5E]'
                }`}
              >
                {frameShiftOnly ? 'Showing Frame-Shifted Houses Only' : 'Filter Frame-Shifted Houses'}
              </button>
            ) : undefined
          }
        >
          {frameNotice}
          <AnalyticalDataGrid
            rows={filteredHouses}
            columns={matrixColumns}
            getRowKey={(h) => String(h.houseNumber)}
            onRowClick={(h) => onInspectEntity(`house:${String(h.houseNumber)}`)}
            caption="Click any Bhava row to open full cuspal, Ashtakavarga, and Bhavesha lineage."
          />
        </ComparativeMatrixArchetype>
      </div>
    );
  }

  // ── 3. HOUSE STRENGTH PROFILES ───────────────────────────────────────────────
  if (activeDestId === 'house-strength-profiles') {
    const ranked = [...houses].sort(
      (a, b) => (asNum(b.bhavabalaVirupas) ?? -1) - (asNum(a.bhavabalaVirupas) ?? -1)
    );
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
      <div className="space-y-5">
        {quickNav}
        {frameNotice}

        <CapacityIntegrityScatterplot
          title="Twelve Houses: SAV Bindu Density vs. Bhavabala Strength"
          subtitle="Two independent strength scales plotted side-by-side without averaging into a single score"
          points={scatterPoints}
          xLabel="Sarvashtakavarga Bindus (Normalized / 42)"
          yLabel="Bhavabala Virupas (Normalized / 620)"
          xThreshold={0.62}
          yThreshold={0.65}
          onSelectEntity={onInspectEntity}
        />

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {ranked.map((h, idx) => {
            const hn = Number(h.houseNumber);
            const bb = asNum(h.bhavabalaVirupas);
            const sav = asNum(h.savBindus);
            const sups = asArr<string>(h.supportingChannels);
            return (
              <div
                key={hn}
                onClick={() => onInspectEntity(`house:${hn}`)}
                className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-4 hover:border-[#477D64]/60 cursor-pointer space-y-2 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums font-semibold text-[#477D64] min-w-0">
                    #{idx + 1} · H{hn} {formatShortSign(h.activeFrameSign || h.wholeSignName)}
                  </span>
                  <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[#302E29] font-semibold whitespace-nowrap shrink-0">
                    {bb !== null ? `${Math.round(bb)}v` : '—'} · {sav !== null ? `${sav} pt` : '—'}
                  </span>
                </div>
                <p className="font-medium text-[#302E29]">{HOUSE_MEANINGS[hn]?.theme}</p>
                <p className="text-[11px] text-[#716B60]">
                  {sups.length > 0 ? sups.slice(0, 2).join(' · ') : `Lord ${String(h.bhaveshaSubject || '—')} anchors this Bhava`}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // ── 4. HOUSE VULNERABILITY PROFILES ──────────────────────────────────────────
  if (activeDestId === 'house-vulnerability-profiles') {
    const ordered = [...houses].sort((a, b) => {
      const aScore = asArr(a.constrainingChannels).length + asArr(a.residualConstraints).length;
      const bScore = asArr(b.constrainingChannels).length + asArr(b.residualConstraints).length;
      return bScore - aScore || ([6, 8, 12].includes(Number(b.houseNumber)) ? 1 : 0) - ([6, 8, 12].includes(Number(a.houseNumber)) ? 1 : 0);
    });

    return (
      <div className="space-y-5">
        {quickNav}
        <div className="rounded-2xl border border-[#DED6C8] bg-[#EBE5DA]/60 px-4 py-3 text-xs text-[#716B60]">
          <strong className="font-semibold text-[#302E29]">Constraint Watchpoints Preserved Independently:</strong>{' '}
          Dusthana exposure (Houses 6, 8, 12) and low-bindu channels remain visible alongside supporting structures without alarmist framing.
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {ordered.map((h) => {
            const hn = Number(h.houseNumber);
            const isDusthana = [6, 8, 12].includes(hn);
            const sups = asArr<string>(h.supportingChannels);
            const cons = asArr<string>(h.constrainingChannels);
            const residuals = asArr<string>(h.residualConstraints);
            return (
              <div
                key={hn}
                onClick={() => onInspectEntity(`house:${hn}`)}
                className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-4 sm:p-5 hover:border-[#C47C6E] cursor-pointer space-y-3 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[11px] font-semibold text-[#A65349]">
                      House {hn} · {formatShortSign(h.wholeSignName)}
                      {isDusthana ? ' · Trik / Dusthana' : ''}
                    </p>
                    <h3 className="ci-display text-[16px] font-semibold text-[#302E29]">
                      {HOUSE_MEANINGS[hn]?.theme}
                    </h3>
                  </div>
                  <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[11px] text-[#716B60] whitespace-nowrap shrink-0">
                    SAV: {h.savBindus != null ? String(h.savBindus) : '—'}
                  </span>
                </div>

                <DualChannelComparator
                  mode="support_constraint"
                  isLabMode={Boolean(isLabMode)}
                  supportValue={sups.length}
                  supportSummary={sups.slice(0, 2).join(' · ') || 'Baseline support'}
                  constraintValue={cons.length + residuals.length}
                  constraintSummary={
                    [...cons, ...residuals].slice(0, 2).join(' · ') || 'No active structural pressure'
                  }
                  maxValue={Math.max(3, sups.length, cons.length + residuals.length)}
                />
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // ── 6. HOUSE LORD ANALYSIS ───────────────────────────────────────────────────
  if (activeDestId === 'house-lord-analysis') {
    const lordCols: AnalyticalGridColumn<AnyRec>[] = [
      matrixColumns[0],
      matrixColumns[1],
      {
        key: 'lordPlacement',
        label: 'Bhavesha Placed In',
        sortValue: (h) => Number(h.bhaveshaPlacedInHouse ?? 0),
        render: (h) =>
          h.bhaveshaPlacedInHouse != null ? (
            <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[#302E29]">
              H{String(h.bhaveshaPlacedInHouse)} ({HOUSE_MEANINGS[Number(h.bhaveshaPlacedInHouse)]?.sanskrit || ''})
            </span>
          ) : (
            <BlockedCellValue />
          ),
      },
      {
        key: 'connected',
        label: 'Connected Houses',
        render: (h) => {
          const conns = asArr<number>(h.connectedHouseNumbers);
          return conns.length > 0 ? conns.map((n) => `H${n}`).join(', ') : '—';
        },
      },
      matrixColumns[6],
    ];

    return (
      <div className="space-y-5">
        {quickNav}
        {frameNotice}
        <AnalyticalDataGrid
          rows={houses}
          columns={lordCols}
          getRowKey={(h) => String(h.houseNumber)}
          onRowClick={(h) =>
            h.bhaveshaSubject
              ? onInspectEntity(`planet:${String(h.bhaveshaSubject)}`)
              : onInspectEntity(`house:${String(h.houseNumber)}`)
          }
          caption="Click any row to inspect that house lord's full planetary capacity and functional responsibilities."
        />
      </div>
    );
  }

  // ── 7. HOUSE-BY-HOUSE EXPLORER ───────────────────────────────────────────────
  const activeHouse =
    houses.find((h) => Number(h.houseNumber) === selectedHouseNum) || houses[0] || null;
  const activeHNum = activeHouse ? Number(activeHouse.houseNumber) : 1;
  const activeCusp = asRec(activeHouse?.cuspDetails);
  const activeDims = asRec(activeHouse?.dimensions);

  return (
    <div className="space-y-5">
      {quickNav}
      <EntityExplorerArchetype
        selectorStrip={
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {Array.from({ length: 12 }, (_, i) => i + 1).map((hn) => {
              const selected = hn === activeHNum;
              return (
                <button
                  key={hn}
                  type="button"
                  onClick={() => handleSelectHouse(hn)}
                  className={`whitespace-nowrap shrink-0 rounded-xl px-3 py-1.5 font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-xs font-medium cursor-pointer transition-colors ${
                    selected
                      ? 'bg-[#37342E] text-[#F7F4EE]'
                      : 'border border-[#DED6C8] bg-[#F7F4EE] text-[#716B60] hover:border-[#A68B5E] hover:text-[#302E29]'
                  }`}
                >
                  H{hn}
                </button>
              );
            })}
          </div>
        }
        hero={
          activeHouse ? (
            <section className="rounded-3xl bg-gradient-to-br from-[#1F2229] to-[#292D36] p-5 sm:p-6 text-[#F4EFE6] space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-[11px] uppercase tracking-wider text-[#B8965A]">
                    House {activeHNum} · {HOUSE_MEANINGS[activeHNum]?.sanskrit} · {humanize(houseFrame)} Frame
                  </p>
                  <h2 className="ci-display text-2xl sm:text-3xl font-semibold">
                    {formatShortSign(activeHouse.activeFrameSign || activeHouse.wholeSignName)} ·{' '}
                    {HOUSE_MEANINGS[activeHNum]?.theme}
                  </h2>
                  <p className="text-xs text-[#F4EFE6]/75">
                    Bhavesha: {String(activeHouse.bhaveshaSubject || '—')} (placed in H
                    {String(activeHouse.bhaveshaPlacedInHouse ?? '—')}) · KP Sub-Lord:{' '}
                    {String(activeCusp.kpSubLord || '—')}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onInspectEntity(`house:${activeHNum}`)}
                    className="whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 rounded-xl border border-[#B8965A]/50 bg-[#B8965A]/15 px-3.5 py-2 text-xs font-medium text-[#F4EFE6] hover:bg-[#B8965A]/25 cursor-pointer"
                  >
                    <span>Inspect H{activeHNum} Lineage</span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-[#B8965A]" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs border-t border-white/10 pt-4">
                <div>
                  <p className="text-[#F4EFE6]/60">Bhavabala</p>
                  <p className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-lg font-semibold">
                    {activeHouse.bhavabalaVirupas != null
                      ? `${Math.round(Number(activeHouse.bhavabalaVirupas))} v`
                      : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-[#F4EFE6]/60">SAV Bindus</p>
                  <p className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-lg font-semibold text-[#82A58A]">
                    {activeHouse.savBindus != null ? `${String(activeHouse.savBindus)} pt` : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-[#F4EFE6]/60">Active Occupants</p>
                  <p className="font-medium text-sm mt-0.5">
                    {asArr<string>(activeHouse.activeOccupants).join(', ') || 'Empty'}
                  </p>
                </div>
                <div>
                  <p className="text-[#F4EFE6]/60">Deliverability</p>
                  <p className="font-medium text-sm mt-0.5 capitalize">
                    {humanize(activeHouse.deliverabilityStatus)}
                  </p>
                </div>
              </div>
            </section>
          ) : undefined
        }
      >
        {activeHouse && (
          <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-5 space-y-4 text-xs">
            <div className="flex flex-wrap items-center gap-1 bg-[#EBE5DA] p-1 rounded-xl w-fit">
              {(
                [
                  { id: 'placements', label: 'Placements & Frame Shifts' },
                  { id: 'strength', label: 'Strength & Bindus' },
                  { id: 'channels', label: 'Support vs. Constraints' },
                  { id: 'cusp', label: 'KP Cusp & Connections' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setExplorerTab(t.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                    explorerTab === t.id
                      ? 'bg-[#FDFBF7] text-[#302E29] shadow-xs'
                      : 'text-[#716B60] hover:text-[#302E29]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {explorerTab === 'placements' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-2xl bg-[#F7F4EE] p-3.5 space-y-1">
                  <p className="text-[#716B60]">Whole-Sign Occupants ({String(activeHouse.wholeSignName || '—')})</p>
                  <p className="font-medium text-[#302E29]">
                    {asArr<string>(activeHouse.wholeSignOccupants).join(', ') || 'Empty'}
                  </p>
                </div>
                <div className="rounded-2xl bg-[#F7F4EE] p-3.5 space-y-1">
                  <p className="text-[#716B60]">{humanize(houseFrame)} Frame Occupants</p>
                  <p className="font-medium text-[#302E29]">
                    {asArr<string>(activeHouse.activeOccupants).join(', ') || 'Empty'}
                  </p>
                  {asArr<string>(activeHouse.shiftedFromWholeSign).length > 0 && (
                    <p className="text-[#7A5E21]">
                      Shifted from Whole-Sign: {asArr<string>(activeHouse.shiftedFromWholeSign).join(', ')}
                    </p>
                  )}
                </div>
              </div>
            )}

            {explorerTab === 'strength' && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-2xl bg-[#F7F4EE] p-3">
                  <p className="text-[#716B60]">Bhavabala Virupas</p>
                  <p className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-base font-semibold text-[#302E29]">
                    {activeHouse.bhavabalaVirupas != null ? Math.round(Number(activeHouse.bhavabalaVirupas)) : '—'}
                  </p>
                </div>
                <div className="rounded-2xl bg-[#F7F4EE] p-3">
                  <p className="text-[#716B60]">Bhavabala Rupas</p>
                  <p className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-base font-semibold text-[#302E29]">
                    {activeHouse.bhavabalaRupas != null ? Number(activeHouse.bhavabalaRupas).toFixed(2) : '—'}
                  </p>
                </div>
                <div className="rounded-2xl bg-[#F7F4EE] p-3">
                  <p className="text-[#716B60]">SAV Bindus</p>
                  <p className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-base font-semibold text-[#477D64]">
                    {activeHouse.savBindus != null ? `${String(activeHouse.savBindus)} / 56` : '—'}
                  </p>
                </div>
                <div className="rounded-2xl bg-[#F7F4EE] p-3">
                  <p className="text-[#716B60]">Lord Condition Rank</p>
                  <p className="font-medium text-[#302E29] capitalize">
                    {humanize(activeDims.lordHealthSummary || activeHouse.orientation)}
                  </p>
                </div>
              </div>
            )}

            {explorerTab === 'channels' && (
              <DualChannelComparator
                mode="support_constraint"
                isLabMode={Boolean(isLabMode)}
                supportValue={asArr(activeHouse.supportingChannels).length}
                supportSummary={
                  asArr<string>(activeHouse.supportingChannels).slice(0, 3).join(' · ') ||
                  'Baseline support'
                }
                constraintValue={
                  asArr(activeHouse.constrainingChannels).length +
                  asArr(activeHouse.residualConstraints).length
                }
                constraintSummary={
                  [
                    ...asArr<string>(activeHouse.constrainingChannels),
                    ...asArr<string>(activeHouse.residualConstraints),
                  ]
                    .slice(0, 3)
                    .join(' · ') || 'No active structural constraints'
                }
                maxValue={4}
              />
            )}

            {explorerTab === 'cusp' && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="rounded-2xl bg-[#F7F4EE] p-3">
                    <p className="text-[#716B60]">KP Cusp Longitude</p>
                    <p className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums font-medium text-[#302E29]">
                      {activeCusp.kpLongitudeDeg != null
                        ? `${Number(activeCusp.kpLongitudeDeg).toFixed(2)}° (${String(activeCusp.kpSign || '—')})`
                        : '—'}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[#F7F4EE] p-3">
                    <p className="text-[#716B60]">KP Star Lord / Sub-Lord</p>
                    <p className="font-medium text-[#302E29]">
                      {String(activeCusp.kpStarLord || '—')} · {String(activeCusp.kpSubLord || '—')}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[#F7F4EE] p-3">
                    <p className="text-[#716B60]">Sripati Midpoint</p>
                    <p className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums font-medium text-[#302E29]">
                      {activeCusp.sripatiMidpointDeg != null
                        ? `${Number(activeCusp.sripatiMidpointDeg).toFixed(2)}°`
                        : '—'}
                    </p>
                  </div>
                </div>

                {asArr<number>(activeHouse.connectedHouseNumbers).length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Layers className="h-3.5 w-3.5 text-[#A68B5E]" />
                    <span className="text-[#716B60] mr-1">Connected Houses:</span>
                    {asArr<number>(activeHouse.connectedHouseNumbers).map((ch) => (
                      <button
                        key={ch}
                        type="button"
                        onClick={() => handleSelectHouse(ch)}
                        className="rounded-lg border border-[#DED6C8] bg-[#F7F4EE] px-2.5 py-1 font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[11px] font-medium text-[#302E29] hover:border-[#A68B5E] cursor-pointer"
                      >
                        H{ch}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </EntityExplorerArchetype>
    </div>
  );
};

export default HouseIntelligenceWorkspace;
