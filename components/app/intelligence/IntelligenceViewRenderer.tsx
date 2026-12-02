import React, { useMemo, useState } from 'react';
import { AlertCircle, ArrowUpRight, ShieldAlert, ShieldCheck } from 'lucide-react';
import Tooltip from '../Tooltip';
import AnalyticalDataGrid, { BlockedCellValue, type AnalyticalGridColumn } from './AnalyticalDataGrid';
import DependencyFlowView from './DependencyFlowView';
import DiscreteHeatMatrix, { type HeatMatrixCell } from './DiscreteHeatMatrix';
import DualChannelComparator from './DualChannelComparator';
import EpistemicBadgeInline from './EpistemicBadgeInline';
import {
  buildLabHouseColumns,
  buildLabPlanetColumns,
  LabAscendantOverlayStrip,
  LabConfigOverlayBadge,
} from './lab/LabComparisonColumn';
import ExperimentalModelSandboxView from './lab/ExperimentalModelSandboxView';
import RefinementWorkbenchView from './lab/RefinementWorkbenchView';
import MultiClockSwimlane, { type ClockLaneTrack, type TemporalWindowMarker } from './MultiClockSwimlane';
import VectorAxisStrip, { type VectorAxisItem } from './VectorAxisStrip';
import {
  formatNumber,
  formatShortSign,
  JYOTISH_TERM_GLOSSARY,
  sliceKeyToRoute,
  type BridgeProvenanceClient,
  type ChartIntelligenceHouseFrame,
  type ChartIntelligencePillarId,
  type ChartIntelligenceSliceKey,
  type ChartIntelligenceViewId,
  type EpistemicEnvelopeClient,
  type LabConfigOverlayEntryClient,
  type LabHouseOverlayEntryClient,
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

const JyotishTerm: React.FC<{ term: string; children?: React.ReactNode }> = ({ term, children }) => {
  const def = JYOTISH_TERM_GLOSSARY[term];
  if (!def) return <>{children || term}</>;
  return (
    <Tooltip content={`${term}: ${def}`} placement="top">
      <span className="border-b border-dotted border-[#8B7355]/50 cursor-help">
        {children || term}
      </span>
    </Tooltip>
  );
};

// ─── 1. Executive Chart Synthesis (overview / synthesis) ──────────────────────
const SynthesisView: React.FC<{
  data: AnyRec;
  bridge: BridgeProvenanceClient | null;
  onInspectEntity: (ref: string) => void;
  onNavigateView: (pillar: ChartIntelligencePillarId, view: ChartIntelligenceViewId) => void;
}> = ({ data, bridge, onInspectEntity, onNavigateView }) => {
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
    progressFraction: Number(iv.progressFraction ?? 0.5),
    supportTone: 'neutral',
    entityRef: iv.lord ? `planet:${String(iv.lord)}` : undefined,
  }));

  return (
    <div className="space-y-6">
      {/* Observatory Night Anchors */}
      <section className="rounded-3xl bg-gradient-to-br from-[#1F2229] to-[#292D36] p-5 sm:p-6 text-[#F4EFE6] space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <p className="text-[11px] uppercase tracking-wider text-[#B8965A] font-medium">
              Observatory Anchors · {bridge?.ayanamsa || 'Lahiri'} Sidereal
            </p>
            <h2 className="font-['Cormorant_Garamond',serif] text-2xl sm:text-3xl font-medium">
              Foundational Chart Signature
            </h2>
          </div>
          <div className="text-right font-['JetBrains_Mono',monospace] tabular-nums text-[11px] text-[#F4EFE6]/75 space-y-0.5">
            <p>
              Strength:{' '}
              {bridge?.canonicalStrengthStatus ? humanize(bridge.canonicalStrengthStatus) : 'Pending'}
            </p>
            <p>
              Dataset Readiness:{' '}
              {bridge?.datasetReadiness?.completenessRatio != null
                ? `${Math.round(Number(bridge.datasetReadiness.completenessRatio) * 100)}%`
                : '—'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {[
            {
              title: 'Lagna (Ascendant)',
              sub: 'Rising sign structural anchor',
              rec: asc,
              entityRef: 'ascendant:Ascendant',
              extra: `Lagnesh: ${String(asc.lagnesh || '—')}`,
            },
            {
              title: 'Surya (Sun)',
              sub: 'Core vitality & purpose',
              rec: sun,
              entityRef: 'planet:Sun',
              extra: `House ${String(sun.house ?? '—')} · ${String(sun.dignity || 'Baseline')}`,
            },
            {
              title: 'Chandra (Moon)',
              sub: 'Mind & Dashas starting anchor',
              rec: moon,
              entityRef: 'planet:Moon',
              extra: `House ${String(moon.house ?? '—')} · ${String(moon.dignity || 'Baseline')}`,
            },
          ].map((card) => (
            <button
              key={card.entityRef}
              type="button"
              onClick={() => onInspectEntity(card.entityRef)}
              className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-left hover:border-[#B8965A]/45 transition-colors cursor-pointer space-y-1.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-medium text-[#B8965A]">{card.title}</p>
                  <p className="text-[11px] text-[#F4EFE6]/60">{card.sub}</p>
                </div>
                <ArrowUpRight className="h-3.5 w-3.5 text-[#F4EFE6]/50 shrink-0" />
              </div>
              <p className="font-['Cormorant_Garamond',serif] text-2xl font-medium text-[#F4EFE6]">
                {formatShortSign(card.rec.sign)}
              </p>
              <p className="font-['JetBrains_Mono',monospace] tabular-nums text-[11px] text-[#F4EFE6]/75">
                {String(card.rec.dms || '—')} · {String(card.rec.nakshatra || '—')}
              </p>
              <p className="text-[11px] text-[#F4EFE6]/65">{card.extra}</p>
            </button>
          ))}
        </div>

        {/* Active Vimshottari Clock Preview */}
        <div className="rounded-2xl border border-white/10 bg-black/20 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-[#B8965A]">
                Active <JyotishTerm term="Mahadasha">Vimshottari Dasha</JyotishTerm> Stack
              </p>
              <p className="text-sm font-medium text-[#F4EFE6]">
                {String(stack.mahadasha || '—')} · {String(stack.antardasha || '—')} ·{' '}
                {String(stack.pratyantardasha || '—')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateView('temporal', 'clocks')}
              className="text-xs font-medium text-[#B8965A] hover:text-[#F4EFE6] transition-colors cursor-pointer"
            >
              Open Multi-Clock Timeline →
            </button>
          </div>
          {tracks.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {tracks.map((tr) => (
                <div key={tr.clockId} className="rounded-xl bg-white/[0.04] px-3 py-2 text-xs">
                  <div className="flex items-center justify-between text-[10px] text-[#F4EFE6]/70">
                    <span>{tr.clockName}</span>
                    <span className="font-['JetBrains_Mono',monospace] tabular-nums">
                      {Math.round((tr.progressFraction ?? 0) * 100)}%
                    </span>
                  </div>
                  <p className="mt-0.5 font-medium text-[#F4EFE6]">{tr.activeLabel}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Max 4 KPI Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <button
          type="button"
          onClick={() => onNavigateView('configurations', 'yogas-doshas')}
          className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 text-left hover:border-[#3D3830]/30 transition-colors cursor-pointer"
        >
          <p className="text-[11px] uppercase tracking-wider text-[#8B8275]">Qualified Yogas</p>
          <p className="mt-1 font-['JetBrains_Mono',monospace] tabular-nums text-2xl font-medium text-[#2D6A4F]">
            {counts.qualifiedYogasCount != null ? String(counts.qualifiedYogasCount) : '—'}
          </p>
          <p className="mt-1 text-xs text-[#5C5449]">
            {counts.qualifiedYogasCount != null ? '✓ Evaluated independently' : 'Pending evaluation'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateView('configurations', 'yogas-doshas')}
          className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 text-left hover:border-[#3D3830]/30 transition-colors cursor-pointer"
        >
          <p className="text-[11px] uppercase tracking-wider text-[#8B8275]">Dosha Conditions</p>
          <p className="mt-1 font-['JetBrains_Mono',monospace] tabular-nums text-2xl font-medium text-[#7A3E36]">
            {counts.qualifiedDoshasCount != null ? String(counts.qualifiedDoshasCount) : '—'}
          </p>
          <p className="mt-1 text-xs text-[#5C5449]">
            {counts.qualifiedDoshasCount != null ? '− Preserved unsubtracted' : 'Pending evaluation'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateView('overview', 'dependability')}
          className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 text-left hover:border-[#3D3830]/30 transition-colors cursor-pointer"
        >
          <p className="text-[11px] uppercase tracking-wider text-[#8B8275]">Robust Core Signals</p>
          <p className="mt-1 font-['JetBrains_Mono',monospace] tabular-nums text-2xl font-medium text-[#3D3830]">
            {String(robustCounts.robustFindingsCount ?? '—')}
          </p>
          <p className="mt-1 text-xs text-[#5C5449]">Stable under sensitivity</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateView('entities', 'houses')}
          className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 text-left hover:border-[#3D3830]/30 transition-colors cursor-pointer"
        >
          <p className="text-[11px] uppercase tracking-wider text-[#8B8275]">KP Sub-Lord Frame</p>
          <p className="mt-1 font-['Cormorant_Garamond',serif] text-2xl font-medium text-[#3D3830]">
            {data.kpAvailable ? 'Active' : 'Unavailable'}
          </p>
          <p className="mt-1 text-xs text-[#5C5449]">Cuspal Sub-Lord architecture</p>
        </button>
      </section>

      {/* 9 Life Domains Pulse Grid */}
      <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-['Cormorant_Garamond',serif] text-xl font-medium text-[#3D3830]">
              Nine Life Domains — Natal Readiness vs Timing Pulse
            </h3>
            <p className="text-xs text-[#8B8275]">
              Click any domain to inspect underlying evidence, or open the full Life Domain Matrix.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateView('deliverability', 'domains')}
            className="text-xs font-medium text-[#4A453D] hover:text-[#38342E] cursor-pointer"
          >
            Inspect All 9 Domains →
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {domainPulse.map((d) => {
            const natStatus = String(d.natalDeliverabilityStatus || 'indeterminate');
            const dynStatus = String(d.dynamicTemporalQualification || 'dormant_baseline_preserved');
            const isSupport = natStatus.includes('support');
            const isMixed = natStatus.includes('mixed') || natStatus.includes('effort');
            return (
              <button
                key={String(d.domainId)}
                type="button"
                onClick={() => onInspectEntity(String(d.entityRef))}
                className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-3.5 text-left hover:border-[#3D3830]/35 transition-colors cursor-pointer space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-[#3D3830]">{String(d.label)}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-[#8B8275] shrink-0" />
                </div>
                <p className="text-xs text-[#5C5449] capitalize">
                  <span
                    className={`mr-1 font-['JetBrains_Mono',monospace] font-semibold ${
                      isSupport
                        ? 'text-[#2D6A4F]'
                        : isMixed
                        ? 'text-[#7D5E22]'
                        : 'text-[#7A3E36]'
                    }`}
                  >
                    {isSupport ? '✓' : isMixed ? '◐' : '−'}
                  </span>
                  {humanize(natStatus)}
                </p>
                <p className="text-[11px] text-[#8B8275] capitalize">
                  Timing: {humanize(dynStatus)}
                </p>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};

// ─── 2. Planets Matrix (entities / planets) ──────────────────────────────────
const PlanetsView: React.FC<{
  data: AnyRec;
  houseFrame: ChartIntelligenceHouseFrame;
  isLabMode?: boolean;
  onInspectEntity: (ref: string) => void;
}> = ({ data, houseFrame, isLabMode, onInspectEntity }) => {
  const classical = asArr(data.classicalPlanets);
  const nodes = asArr(data.lunarNodes);
  const [lens, setLens] = useState<'all' | 'classical' | 'nodes'>('all');
  const [selectedPlanet, setSelectedPlanet] = useState<string>('Sun');

  const combinedRows = useMemo(() => {
    const cRows = classical.map((p) => {
      const pos = asRec(p.positions);
      const shadbala = asRec(p.shadbala);
      const func = asRec(p.functionalOrientation);
      const op = asRec(p.operating);
      return {
        entityRef: String(p.entityRef),
        name: String(p.planet),
        kind: 'Classical',
        sign: formatShortSign(pos.sign),
        dms: String(pos.dms || '—'),
        house: pos.activeFrameHouse ?? pos.d1House ?? null,
        nakshatra: String(pos.nakshatra || '—'),
        dignity: String(pos.d1Dignity || 'Neutral'),
        d9Sign: formatShortSign(pos.d9Sign),
        shadbalaRupas:
          typeof shadbala.totalRupas === 'number' ? Number(shadbala.totalRupas) : null,
        role: humanize(func.role || 'Neutral'),
        flags: [
          op.isRetrograde ? 'Retrograde' : null,
          op.isCombust ? 'Combust' : null,
          pos.isVargottama ? 'Vargottama' : null,
          pos.isGandanta ? 'Gandanta' : null,
        ]
          .filter(Boolean)
          .join(' · '),
        phiDims: asArr(p.phiDimensions),
      };
    });

    const nRows = nodes.map((n) => {
      const pos = asRec(n.positions);
      const disp = asRec(n.dispositorSummary);
      const signLord = asRec(disp.signDispositor).d1SignLord;
      return {
        entityRef: String(n.entityRef),
        name: String(n.planet),
        kind: 'Node (7D)',
        sign: formatShortSign(pos.sign),
        dms: String(pos.dms || '—'),
        house: pos.activeFrameHouse ?? pos.d1House ?? null,
        nakshatra: String(pos.nakshatra || '—'),
        dignity: signLord ? `Disp: ${String(signLord)}` : 'Nodal',
        d9Sign: '—',
        shadbalaRupas: null,
        role: 'Chaya Graha (Isolated)',
        flags: 'No Shadbala/BAV',
        phiDims: [],
      };
    });

    if (lens === 'classical') return cRows;
    if (lens === 'nodes') return nRows;
    return [...cRows, ...nRows];
  }, [classical, lens, nodes]);

  type PlanetRow = (typeof combinedRows)[number];

  const columns: AnalyticalGridColumn<PlanetRow>[] = [
    {
      key: 'name',
      label: 'Planet',
      sticky: true,
      sortValue: (r) => r.name,
      render: (r) => (
        <div className="flex items-center justify-between gap-2">
          <span>{r.name}</span>
          <span className="font-['JetBrains_Mono',monospace] text-[10px] text-[#8B8275]">
            {r.kind}
          </span>
        </div>
      ),
    },
    {
      key: 'sign',
      label: 'Sign & Deg',
      sortValue: (r) => r.sign,
      render: (r) => (
        <span>
          {r.sign}{' '}
          <span className="font-['JetBrains_Mono',monospace] tabular-nums text-[#8B8275]">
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
      render: (r) => (r.house != null ? `H${r.house}` : <BlockedCellValue label="N/A" />),
    },
    {
      key: 'nakshatra',
      label: 'Nakshatra',
      sortValue: (r) => r.nakshatra,
      render: (r) => r.nakshatra,
    },
    {
      key: 'shadbala',
      label: 'Shadbala (R)',
      align: 'right',
      numeric: true,
      sortValue: (r) => r.shadbalaRupas,
      render: (r) =>
        r.shadbalaRupas != null ? (
          `${r.shadbalaRupas.toFixed(2)} R`
        ) : r.kind === 'Node (7D)' ? (
          <BlockedCellValue label="Node N/A" />
        ) : (
          <BlockedCellValue label="Unavailable" />
        ),
    },
    {
      key: 'dignity',
      label: 'D1 / D9',
      sortValue: (r) => r.dignity,
      render: (r) => (
        <span>
          {r.dignity} {r.d9Sign !== '—' ? `· D9 ${r.d9Sign}` : ''}
        </span>
      ),
    },
    {
      key: 'role',
      label: 'Functional Role',
      render: (r) => (
        <span className="capitalize">
          {r.role}
          {r.flags ? ` (${r.flags})` : ''}
        </span>
      ),
    },
  ];

  const labOverlayRec = isLabMode ? asRec(data.labOverlay) : null;
  if (labOverlayRec && labOverlayRec.laboratoryActive === true) {
    const planetOverlays = asRec(labOverlayRec.planets) as Record<string, LabPlanetOverlayEntryClient>;
    columns.push(
      ...buildLabPlanetColumns<PlanetRow>({
        planetOverlays,
        onInspectOar: onInspectEntity,
      })
    );
  }

  const activeClassical =
    classical.find((p) => String(p.planet) === selectedPlanet) || classical[0];
  const vectorAxes: VectorAxisItem[] = asArr(activeClassical?.phiDimensions).map((d) => ({
    id: String(d.dimensionId),
    label: String(d.dimensionKey || d.dimensionId),
    value: typeof d.scalarValue === 'number' ? d.scalarValue : null,
    displayValue: typeof d.displayValue === 'string' ? d.displayValue : null,
    aggregationMethodId: typeof d.aggregationMethodId === 'string' ? d.aggregationMethodId : undefined,
    detail: typeof d.detailSummary === 'string' && d.detailSummary ? d.detailSummary : undefined,
    state: (d.measurementState as VectorAxisItem['state']) || 'measured',
    trustCeiling: String(d.trustCeiling || 'usable'),
  }));

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#3D3830]/12 bg-[#F1ECE3]/75 p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[#5C5449]">
        <span>
          <strong className="font-medium text-[#3D3830]">
            Unaveraged Planetary Health (<JyotishTerm term="Shadbala">Shadbala</JyotishTerm> + 5D PHI):
          </strong>{' '}
          Classical Grahas and Lunar Nodes are isolated into distinct models so nodes never fabricate Shadbala scores.
        </span>
        <span className="font-['JetBrains_Mono',monospace] text-[#8B8275]">
          Frame: {humanize(houseFrame)}
        </span>
      </div>

      <AnalyticalDataGrid
        rows={combinedRows}
        columns={columns}
        getRowKey={(r) => r.entityRef}
        onRowClick={(r) => {
          setSelectedPlanet(r.name);
          onInspectEntity(r.entityRef);
        }}
        caption="Click any row to open full lineage inspection and highlight its multidimensional vector."
        lenses={[
          { id: 'all', label: 'All Grahas', count: classical.length + nodes.length },
          { id: 'classical', label: 'Classical 7', count: classical.length },
          { id: 'nodes', label: 'Nodes (7D NCI)', count: nodes.length },
        ]}
        activeLens={lens}
        onLensChange={(id) => setLens(id as 'all' | 'classical' | 'nodes')}
      />

      {activeClassical && (
        <div className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-['Cormorant_Garamond',serif] text-xl font-medium text-[#3D3830]">
                {String(activeClassical.planet)} — 5D Planetary Health Vector (PHI)
              </h3>
              <p className="text-xs text-[#8B8275]">
                Select any classical planet row or button below to inspect its 5 uncollapsed dimensions.
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {classical.map((p) => {
                const name = String(p.planet);
                const active = name === String(activeClassical.planet);
                return (
                  <button
                    key={name}
                    type="button"
                    onClick={() => setSelectedPlanet(name)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#4A453D] text-[#FAF7F2]'
                        : 'bg-[#F1ECE3] text-[#5C5449] hover:text-[#3D3830]'
                    }`}
                  >
                    {name}
                  </button>
                );
              })}
            </div>
          </div>
          <VectorAxisStrip
            axes={vectorAxes}
            compact
            onSelectAxis={() => onInspectEntity(String(activeClassical.entityRef))}
          />
        </div>
      )}
    </div>
  );
};

// ─── 3. Ascendant Triad (entities / ascendant) ───────────────────────────────
const AscendantView: React.FC<{
  data: AnyRec;
  isLabMode?: boolean;
  onInspectEntity: (ref: string) => void;
}> = ({ data, isLabMode, onInspectEntity }) => {
  const asc = asRec(data.ascendant);
  const ahiVector = asArr(data.ahiVector);
  const lagnesh = String(data.lagneshPlanet || '—');
  const labAsc = isLabMode ? asRec(data.labOverlay) : null;

  const axes: VectorAxisItem[] = ahiVector.map((slot) => ({
    id: String(slot.dimensionId || slot.symbol),
    label: String(slot.symbol || slot.dimensionKey || slot.dimensionId),
    value: typeof slot.scalarValue === 'number' ? slot.scalarValue : null,
    displayValue: typeof slot.displayValue === 'string' ? slot.displayValue : null,
    state: (slot.measurementState as VectorAxisItem['state']) || 'measured',
    trustCeiling: String(slot.trustCeiling || 'usable'),
  }));

  return (
    <div className="space-y-6">
      <div className="rounded-3xl bg-gradient-to-br from-[#1F2229] to-[#292D36] p-6 text-[#F4EFE6] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-[11px] uppercase tracking-wider text-[#B8965A]">
            <JyotishTerm term="Lagna">Lagna</JyotishTerm> Foundation · Structural Anchor (Not a Planet)
          </p>
          <h2 className="font-['Cormorant_Garamond',serif] text-3xl font-medium">
            {formatShortSign(asc.sign)} Ascendant
          </h2>
          <p className="font-['JetBrains_Mono',monospace] tabular-nums text-xs text-[#F4EFE6]/75">
            {String(asc.dms || '—')} · {String(asc.nakshatra || '—')} Pada {String(asc.pada ?? '—')} ·{' '}
            <JyotishTerm term="Lagnesh">Lagnesh</JyotishTerm>: {lagnesh}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onInspectEntity('ascendant:Ascendant')}
          className="inline-flex min-h-[44px] sm:min-h-[38px] items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-[#F4EFE6] hover:border-[#B8965A]/50 transition-colors cursor-pointer self-start sm:self-center"
        >
          <span>Inspect Lagna Lineage</span>
          <ArrowUpRight className="h-3.5 w-3.5 text-[#B8965A]" />
        </button>
      </div>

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

      <div className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5">
        <VectorAxisStrip
          title="Ascendant Health Index (AHI 8-Dimension Structural Vector)"
          axes={axes}
          onSelectAxis={() => onInspectEntity('ascendant:Ascendant')}
        />
      </div>
    </div>
  );
};

// ─── 4. Houses & Topology (entities / houses) ────────────────────────────────
const HousesView: React.FC<{
  data: AnyRec;
  houseFrame: ChartIntelligenceHouseFrame;
  isLabMode?: boolean;
  onInspectEntity: (ref: string) => void;
}> = ({ data, houseFrame, isLabMode, onInspectEntity }) => {
  const houses = asArr(data.houses);

  const columns: AnalyticalGridColumn<AnyRec>[] = [
    {
      key: 'houseNumber',
      label: 'House',
      sticky: true,
      sortValue: (h) => Number(h.houseNumber),
      render: (h) => (
        <span className="font-['JetBrains_Mono',monospace] font-semibold text-[#8B7355]">
          H{String(h.houseNumber)} · {formatShortSign(h.activeFrameSign || h.wholeSignName)}
        </span>
      ),
    },
    {
      key: 'bhavesha',
      label: 'Bhavesha (Lord)',
      sortValue: (h) => String(h.bhaveshaSubject || ''),
      render: (h) => (
        <span>
          {String(h.bhaveshaSubject || '—')}
          {h.bhaveshaPlacedInHouse != null ? ` (in H${String(h.bhaveshaPlacedInHouse)})` : ''}
        </span>
      ),
    },
    {
      key: 'bhavabala',
      label: 'Bhavabala',
      align: 'right',
      numeric: true,
      sortValue: (h) => (h.bhavabalaVirupas != null ? Number(h.bhavabalaVirupas) : null),
      render: (h) =>
        h.bhavabalaVirupas != null ? `${Math.round(Number(h.bhavabalaVirupas))} v` : <BlockedCellValue />,
    },
    {
      key: 'sav',
      label: 'SAV Bindus',
      align: 'right',
      numeric: true,
      sortValue: (h) => (h.savBindus != null ? Number(h.savBindus) : null),
      render: (h) =>
        h.savBindus != null ? `${String(h.savBindus)} pt` : <BlockedCellValue />,
    },
    {
      key: 'kpSubLord',
      label: 'KP Sub-Lord',
      render: (h) => String(asRec(h.cuspDetails).kpSubLord || '—'),
    },
    {
      key: 'occupants',
      label: 'Occupants',
      render: (h) => {
        const occ = asArr<string>(h.activeOccupants);
        const shifted = asArr<string>(h.shiftedFromWholeSign);
        return (
          <span>
            {occ.length > 0 ? occ.join(', ') : 'Empty'}
            {shifted.length > 0 ? ` (Shifted: ${shifted.join(', ')})` : ''}
          </span>
        );
      },
    },
  ];

  const labHouseRec = isLabMode ? asRec(data.labOverlay) : null;
  if (labHouseRec && labHouseRec.laboratoryActive === true) {
    const houseOverlays = asRec(labHouseRec.houses) as Record<string, LabHouseOverlayEntryClient>;
    columns.push(
      ...buildLabHouseColumns<AnyRec>({
        houseOverlays,
        onInspectOar: onInspectEntity,
      })
    );
  }

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-[#3D3830]/12 bg-[#F1ECE3]/75 p-4 text-xs text-[#5C5449]">
        <strong className="font-medium text-[#3D3830]">Frame Separation Enforced:</strong>{' '}
        Active frame is <strong className="text-[#3D3830] capitalize">{humanize(houseFrame)}</strong>.{' '}
        <JyotishTerm term="Bhavabala">Bhavabala</JyotishTerm>,{' '}
        <JyotishTerm term="Sarvashtakavarga">SAV</JyotishTerm>, and{' '}
        <JyotishTerm term="KP Sub-Lord">KP Sub-Lord</JyotishTerm> cusps remain strictly separated.
      </div>

      <AnalyticalDataGrid
        rows={houses}
        columns={columns}
        getRowKey={(h) => String(h.houseNumber)}
        onRowClick={(h) => onInspectEntity(`house:${String(h.houseNumber)}`)}
        caption="Click any Bhava row to inspect cuspal Sub-Lord, Bhavesha, and Ashtakavarga lineage."
      />
    </div>
  );
};

// ─── 5. Vargas & Nakshatras (entities / vargas) ──────────────────────────────
const VargasView: React.FC<{
  data: AnyRec;
  onInspectEntity: (ref: string) => void;
}> = ({ data, onInspectEntity }) => {
  const comparisons = asArr(data.d1VsD9Comparisons);
  const divisions = asArr(data.divisions);

  const columns: AnalyticalGridColumn<AnyRec>[] = [
    {
      key: 'planet',
      label: 'Planet',
      sticky: true,
      sortValue: (r) => String(r.planet),
      render: (r) => (
        <span>
          {String(r.planet)}
          {Boolean(r.isVargottama) && (
            <span className="ml-1.5 text-[11px] text-[#2D6A4F]">✓ Vargottama</span>
          )}
        </span>
      ),
    },
    {
      key: 'd1',
      label: 'D1 Rashi',
      render: (r) => `${formatShortSign(r.d1Sign)} · ${String(r.d1Dignity || 'Neutral')}`,
    },
    {
      key: 'd9',
      label: 'D9 Navamsa',
      render: (r) => `${formatShortSign(r.d9Sign)} · ${String(r.d9Dignity || 'Neutral')}`,
    },
    {
      key: 'class',
      label: 'Congruence',
      render: (r) => <span className="capitalize">{humanize(r.divisionalClassification)}</span>,
    },
    {
      key: 'vimshopaka',
      label: 'Vimshopaka',
      align: 'right',
      numeric: true,
      sortValue: (r) => (r.vimshopakaRatio != null ? Number(r.vimshopakaRatio) : null),
      render: (r) =>
        r.vimshopakaRatio != null ? (
          `${Math.round(Number(r.vimshopakaRatio) * 100)}%`
        ) : (
          <BlockedCellValue />
        ),
    },
  ];

  return (
    <div className="space-y-6">
      <AnalyticalDataGrid
        rows={comparisons}
        columns={columns}
        getRowKey={(r) => String(r.planet)}
        onRowClick={(r) => onInspectEntity(String(r.entityRef || `planet:${String(r.planet)}`))}
        caption="Rashi (D1) vs Navamsa (D9) Divisional Congruence — D9 refines resilience without replacing D1."
      />

      {divisions.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {divisions.slice(0, 9).map((div) => (
            <div
              key={String(div.division)}
              className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 space-y-2 text-xs"
            >
              <div className="flex items-center justify-between">
                <span className="font-['JetBrains_Mono',monospace] font-semibold text-[#8B7355]">
                  {String(div.division)}
                </span>
                <span className="font-medium text-[#3D3830]">
                  Lagna: {formatShortSign(div.ascendantSign)}
                </span>
              </div>
              <p className="text-[#5C5449]">
                {asArr(div.placements)
                  .slice(0, 6)
                  .map((pl) => `${String(pl.name)}: ${formatShortSign(pl.sign)}`)
                  .join(' · ')}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ─── 6. Dispositors & Criticality (structural / dispositors & criticality) ───
const StructuralFlowView: React.FC<{
  mode: 'dispositors' | 'criticality';
  data: AnyRec;
  onInspectEntity: (ref: string) => void;
}> = ({ mode, data, onInspectEntity }) => {
  if (mode === 'dispositors') {
    const d1 = asRec(data.d1Dispositor);
    const subjects = asArr(d1.subjectDependencies);
    const cycles = asArr<string[]>(d1.closedMultiPlanetCycles);

    const nodes = subjects.map((sp) => ({
      id: String(sp.subject),
      label: String(sp.subject),
      targetLabel: String(sp.directDispositorSubject || 'Self'),
      tier: Number(sp.hopsToTerminalBasin ?? 0),
      entityRef: String(sp.entityRef || `planet:${String(sp.subject)}`),
      isCycleMember: Boolean(sp.isInCycle),
      hasDisjointBackup: Boolean(sp.inParivartana),
      isTerminal: Boolean(sp.isSelfDisposited),
      note: String(sp.qualitativeSummary || humanize(sp.terminalBasinKind)),
    }));

    const cycleHubs = cycles.map((members, idx) => ({
      id: `cycle-${idx}`,
      label: `Cycle Basin ${idx + 1}`,
      members,
    }));

    return (
      <div className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4">
            <p className="text-[11px] uppercase tracking-wider text-[#8B8275]">
              Final <JyotishTerm term="Dispositor">Dispositor</JyotishTerm> Basin
            </p>
            <p className="mt-1 font-['Cormorant_Garamond',serif] text-2xl font-medium text-[#3D3830]">
              {d1.hasSingleFinalDispositor
                ? String(d1.singleFinalDispositorEntityId || 'Single')
                : 'Distributed'}
            </p>
          </div>
          <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4">
            <p className="text-[11px] uppercase tracking-wider text-[#8B8275]">
              <JyotishTerm term="Parivartana">Parivartana</JyotishTerm> Pairs
            </p>
            <p className="mt-1 font-['JetBrains_Mono',monospace] tabular-nums text-2xl font-medium text-[#3D3830]">
              {asArr(d1.mutualDispositorPairs).length}
            </p>
          </div>
          <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4">
            <p className="text-[11px] uppercase tracking-wider text-[#8B8275]">Tarjan Cycles</p>
            <p className="mt-1 font-['JetBrains_Mono',monospace] tabular-nums text-2xl font-medium text-[#3D3830]">
              {cycles.length}
            </p>
          </div>
        </div>

        <DependencyFlowView
          nodes={nodes}
          cycles={cycleHubs}
          onSelectEntity={onInspectEntity}
        />
      </div>
    );
  }

  // Criticality & Backups (K04 HIM & Bottlenecks)
  const cores = asArr(data.collectivePlanetaryCores);
  const bottlenecks = asArr(data.bottlenecks);
  const patterns = asArr(data.emergentPatterns);
  const him = asRec(data.houseInterconnectionSummary);

  const flowNodes = [
    ...cores.map((c, idx) => {
      const members = asArr<string>(c.memberEntities);
      const label =
        members.length > 0
          ? members.map((m) => m.replace(/^planet:/, '')).join(' ↔ ')
          : String(c.planet || c.coreId || c.entityId || `Core ${idx + 1}`);
      const primaryRef = members[0] || String(c.entityRef || 'ascendant:Ascendant');
      return {
        id: String(c.coreId || `core-${idx}`),
        label,
        tier: 0,
        entityRef: primaryRef.includes(':') ? primaryRef : `planet:${primaryRef}`,
        hasDisjointBackup: true,
        note: String(c.conditionSummary || c.summary || 'Collective planetary core'),
      };
    }),
    ...bottlenecks.map((b, idx) => {
      const targetId = String(b.targetEntityId || b.entityId || b.label || `Node ${idx + 1}`);
      const cleanLabel = targetId.replace(/^(planet|house|config):/, '');
      const ref = targetId.includes(':') ? targetId : `planet:${targetId}`;
      return {
        id: String(b.bottleneckId || `bn-${idx}`),
        label: cleanLabel,
        tier: 1,
        entityRef: String(b.entityRef || ref),
        isBottleneck: true,
        note: String(b.limitingFactor || b.summary || b.reason || 'Single-point dependency bottleneck'),
      };
    }),
  ];

  // Full 12x12 HIM visualization from himEdges (with legacy fallback keys)
  const himMatrixRaw = asArr(
    him.himEdges || him.himEdgesPreview || him.matrixRows || him.edges
  );
  const houseHeaders = Array.from({ length: 12 }, (_, i) => ({
    key: `H${i + 1}`,
    label: `H${i + 1}`,
  }));
  const himCells: HeatMatrixCell[] = [];
  if (himMatrixRaw.length > 0) {
    for (const edge of himMatrixRaw) {
      const fromNum = Number(edge.fromHouse ?? edge.sourceHouse ?? 1);
      const toNum = Number(edge.toHouse ?? edge.targetHouse ?? 1);
      const fromH = `H${fromNum}`;
      const toH = `H${toNum}`;
      const connTypes = asArr<string>(edge.connectionTypes);
      const weight =
        typeof edge.weight === 'number'
          ? edge.weight
          : typeof edge.strength === 'number'
          ? edge.strength
          : connTypes.length;
      himCells.push({
        rowKey: fromH,
        colKey: toH,
        value: weight,
        polarity: edge.polarity === 'constraint' ? 'constraint' : 'support',
        tooltip:
          connTypes.length > 0
            ? `${fromH} → ${toH}: ${connTypes.map((t) => t.replace(/_/g, ' ')).join(', ')}`
            : `${fromH} → ${toH}: No direct link`,
        entityRef: `house:${fromNum}`,
      });
    }
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4">
          <p className="text-[11px] uppercase tracking-wider text-[#8B8275]">Planetary Cores</p>
          <p className="mt-1 font-['JetBrains_Mono',monospace] text-2xl font-medium text-[#3D3830]">
            {cores.length}
          </p>
        </div>
        <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4">
          <p className="text-[11px] uppercase tracking-wider text-[#8B8275]">HIM Non-Zero Links</p>
          <p className="mt-1 font-['JetBrains_Mono',monospace] text-2xl font-medium text-[#3D3830]">
            {String(him.nonZeroHimEdgesCount ?? 0)}
          </p>
        </div>
        <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4">
          <p className="text-[11px] uppercase tracking-wider text-[#8B8275]">Bottlenecks (▲)</p>
          <p className="mt-1 font-['JetBrains_Mono',monospace] text-2xl font-medium text-[#7A3E36]">
            {bottlenecks.length}
          </p>
        </div>
      </div>

      <DependencyFlowView
        title="Criticality Cores & Single-Point Bottlenecks"
        nodes={flowNodes}
        onSelectEntity={onInspectEntity}
      />

      {himCells.length > 0 && (
        <DiscreteHeatMatrix
          title="12×12 House Interconnection Matrix (HIM)"
          subtitle="Click any house link cell to inspect its structural lineage"
          rowHeaders={houseHeaders}
          colHeaders={houseHeaders}
          cells={himCells}
          maxValue={3}
          onCellClick={(cell) => cell.entityRef && onInspectEntity(cell.entityRef)}
        />
      )}

      {patterns.length > 0 && (
        <div className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 space-y-2.5 text-xs">
          <h3 className="font-['Cormorant_Garamond',serif] text-xl font-medium text-[#3D3830]">
            Emergent Topological Patterns
          </h3>
          {patterns.map((p, idx) => (
            <div key={idx} className="rounded-2xl bg-[#FAF7F2] border border-[#3D3830]/10 p-3">
              <p className="font-medium text-[#3D3830]">
                {String(p.label || p.patternId || `Pattern ${idx + 1}`)}
              </p>
              <p className="mt-0.5 text-[#5C5449]">{String(p.summary || p.description || '')}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ─── 7. Configurations: Yogas/Doshas, Modifications, Conflicts ───────────────
const ConfigurationsView: React.FC<{
  mode: 'yogas-doshas' | 'modifications' | 'conflicts';
  data: AnyRec;
  isLabMode?: boolean;
  onInspectEntity: (ref: string) => void;
}> = ({ mode, data, isLabMode, onInspectEntity }) => {
  if (mode === 'yogas-doshas') {
    const yogas = asArr(data.yogas);
    const doshas = asArr(data.doshas);
    const labCfgRec = isLabMode ? asRec(data.labOverlay) : null;
    const configOverlays =
      labCfgRec && labCfgRec.laboratoryActive === true
        ? (asRec(labCfgRec.configs) as Record<string, LabConfigOverlayEntryClient>)
        : null;

    return (
      <div className="space-y-6">
        <div className="rounded-2xl border border-[#3D3830]/12 bg-[#F1ECE3]/75 p-4 text-xs text-[#5C5449]">
          <strong className="font-medium text-[#3D3830]">Strict Non-Subtraction Rule:</strong> Yogas and Doshas never subtract or average into one number. Cancelled Doshas display both original potency and residual state.
        </div>

        <div className="space-y-3">
          <h3 className="font-['Cormorant_Garamond',serif] text-2xl font-medium text-[#3D3830]">
            Yoga Configurations ({yogas.length})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {yogas.map((y) => (
              <div
                key={String(y.configurationId)}
                role="button"
                tabIndex={0}
                onClick={() => onInspectEntity(String(y.entityRef))}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onInspectEntity(String(y.entityRef));
                  }
                }}
                className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 text-left hover:border-[#2D6A4F]/45 transition-colors cursor-pointer space-y-2 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="font-['Cormorant_Garamond',serif] text-xl font-medium text-[#3D3830]">
                      {String(y.name)}
                    </h4>
                    <p className="text-[11px] text-[#8B8275] capitalize">
                      ✓ {humanize(y.category)} · {humanize(y.qualificationState)} · {humanize(y.purityClass)}
                    </p>
                  </div>
                  <ArrowUpRight className="h-3.5 w-3.5 text-[#8B7355] shrink-0" />
                </div>
                <p className="text-[#5C5449]">
                  Strict view: {humanize(y.strictViewQualificationState)} · Trust:{' '}
                  {String(y.dependabilityCeiling)}
                </p>
                {configOverlays && (
                  <LabConfigOverlayBadge
                    entry={configOverlays[String(y.entityRef)]}
                    onInspectOar={onInspectEntity}
                  />
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <h3 className="font-['Cormorant_Garamond',serif] text-2xl font-medium text-[#3D3830]">
            Dosha & Tension Configurations ({doshas.length})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {doshas.map((d) => {
              const mech = d.qualifiedCancellationApplied
                ? 'I05_cancellation'
                : d.hasIndependentCompensation
                ? 'I06_independent_compensation'
                : 'none';
              const vec = asArr(d.vector);
              const dsD02 = vec.find((v) => String(v.dimensionId) === 'DS-D02');
              const dsD07 = vec.find((v) => String(v.dimensionId) === 'DS-D07');
              const origCond = asRec(d.originalCondition);
              const resCond = asRec(d.residualCondition);
              const origScalar =
                typeof dsD02?.scalarValue === 'number'
                  ? dsD02.scalarValue
                  : typeof origCond.originalAfflictionPotencyRatio === 'number'
                  ? origCond.originalAfflictionPotencyRatio
                  : null;
              const resScalar =
                typeof dsD07?.scalarValue === 'number'
                  ? dsD07.scalarValue
                  : typeof resCond.residualAfflictionScalar === 'number'
                  ? resCond.residualAfflictionScalar
                  : null;

              return (
                <div
                  key={String(d.configurationId)}
                  onClick={() => onInspectEntity(String(d.entityRef))}
                  className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 hover:border-[#7A3E36]/40 transition-colors cursor-pointer space-y-3 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="font-['Cormorant_Garamond',serif] text-xl font-medium text-[#3D3830]">
                        {String(d.name)}
                      </h4>
                      <p className="text-[11px] text-[#8B8275] capitalize">
                        − {humanize(d.qualificationState)} · Residual: {humanize(d.residualStatus)}
                      </p>
                    </div>
                    <ArrowUpRight className="h-3.5 w-3.5 text-[#8B7355] shrink-0" />
                  </div>
                  <DualChannelComparator
                    mode="potency_residual"
                    originalValue={origScalar}
                    originalStatusLabel={humanize(d.qualificationState)}
                    residualValue={resScalar}
                    residualStatusLabel={humanize(d.residualStatus)}
                    originalSummary={
                      d.originalConditionSummary ? String(d.originalConditionSummary) : undefined
                    }
                    residualSummary={
                      resCond.residualSummary ? String(resCond.residualSummary) : undefined
                    }
                    mechanismType={mech}
                  />
                  {configOverlays && (
                    <LabConfigOverlayBadge
                      entry={configOverlays[String(d.entityRef)]}
                      onInspectOar={onInspectEntity}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  if (mode === 'modifications') {
    const pml = asArr(data.pmlEntries);
    return (
      <div className="space-y-4">
        <div className="rounded-2xl border border-[#3D3830]/12 bg-[#F1ECE3]/75 p-4 text-xs text-[#5C5449]">
          <strong className="font-medium text-[#3D3830]">
            <JyotishTerm term="Neecha Bhanga">Neecha Bhanga</JyotishTerm> & I05/I06 Audit:
          </strong>{' '}
          I05 Cancellation mitigates the source condition directly; I06 Independent Compensation adds separate strength without erasing original tension.
        </div>
        {pml.length === 0 ? (
          <div className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-8 text-center text-xs text-[#8B8275]">
            No active debilitation cancellation or attenuation rules triggered on this chart.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {pml.map((entry, idx) => {
              const target = asRec(entry.targetEntity);
              const applied = asRec(entry.appliedModification);
              const residual = asRec(entry.residualState);
              const origState = asRec(entry.originalState);
              const resState = asRec(entry.resultingState);
              const mechRaw = String(entry.mechanism || '').toLowerCase();
              const mechType = mechRaw.includes('i06')
                ? 'I06_independent_compensation'
                : mechRaw.includes('i05') || mechRaw.includes('cancel')
                ? 'I05_cancellation'
                : 'attenuation';
              return (
                <div
                  key={idx}
                  onClick={() => target.id && onInspectEntity(String(target.id))}
                  className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 space-y-2.5 cursor-pointer hover:border-[#3D3830]/35"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#3D3830]">
                      {String(entry.mechanism || 'Modification')} · {String(target.id || 'Entity')}
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-[#8B7355]" />
                  </div>
                  <DualChannelComparator
                    mode="potency_residual"
                    originalValue={
                      typeof origState.numericValue === 'number' ? origState.numericValue : null
                    }
                    originalStatusLabel={
                      origState.status ? humanize(origState.status) : 'Baseline preserved'
                    }
                    residualValue={
                      typeof resState.numericValue === 'number' ? resState.numericValue : null
                    }
                    residualStatusLabel={
                      residual.residualStatus ? humanize(residual.residualStatus) : 'Categorical'
                    }
                    originalSummary={String(applied.summary || '')}
                    residualSummary={`Residual status: ${humanize(residual.residualStatus)}`}
                    mechanismType={mechType}
                  />
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // Conflicts (K07 CIR Explorer)
  const cirs = asArr(data.cirRecords);
  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[#3D3830]/12 bg-[#F1ECE3]/75 p-4 text-xs text-[#5C5449]">
        <strong className="font-medium text-[#3D3830]">Competing Signals Preserved:</strong>{' '}
        {String(data.totalCirs ?? cirs.length)} structural tensions detected across Parashari, KP, and Divisional layers. Both poles remain side-by-side.
      </div>
      {cirs.length === 0 ? (
        <div className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-8 text-center text-xs text-[#8B8275]">
          No multi-system conflict records flagged on this chart.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {cirs.slice(0, 20).map((cir) => (
            <div
              key={String(cir.cirId)}
              className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 space-y-2.5 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-['JetBrains_Mono',monospace] font-medium text-[#8B7355]">
                  {String(cir.cirId)} · {String(cir.familyId)}
                </span>
                <span className="text-[#8B8275]">
                  {cir.unresolved ? '◐ Preserved Unresolved' : '✓ Reconciled'}
                </span>
              </div>
              <p className="font-medium text-[#3D3830]">{String(cir.proposition)}</p>
              <DualChannelComparator
                mode="support_constraint"
                supportLabel="Pole A"
                supportValue={1}
                supportSummary={String(cir.poleA || '—')}
                constraintLabel="Pole B"
                constraintValue={1}
                constraintSummary={String(cir.poleB || '—')}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ─── 8. Deliverability & 9 Life Domains ──────────────────────────────────────
const DeliverabilityView: React.FC<{
  mode: 'pathways' | 'domains';
  data: AnyRec;
  onInspectEntity: (ref: string) => void;
}> = ({ mode, data, onInspectEntity }) => {
  if (mode === 'pathways') {
    const fps = asArr(data.fingerprints);
    const bottlenecks = asArr(data.bottlenecks);
    const flowNodes = fps.map((f, i) => ({
      id: `fp-${i}`,
      label: String(f.fingerprintId || `NDS-${i + 1}`),
      tier: 0,
      entityRef: String(f.entityRef || 'ascendant:Ascendant'),
      hasDisjointBackup: true,
      note: String(f.summary || ''),
    }));
    const bnNodes = bottlenecks.map((b, i) => ({
      id: `bn-${i}`,
      label: String(b.bottleneckId || `Bottleneck ${i + 1}`),
      tier: 1,
      entityRef: String(b.entityRef || 'house:1'),
      isBottleneck: true,
      note: String(b.summary || ''),
    }));

    return (
      <div className="space-y-5">
        <DependencyFlowView
          title="Natal Expression & Deliverability Pathways (Independent of Dasha)"
          nodes={[...flowNodes, ...bnNodes]}
          onSelectEntity={onInspectEntity}
        />
      </div>
    );
  }

  // 9 Life Domains
  const domains = asArr(data.domains);
  const heatCols = [
    { key: 'sup', label: '+D_S' },
    { key: 'con', label: '−D_C' },
  ];
  const heatRows = domains.map((d) => ({
    key: String(d.domainId),
    label: String(d.title),
  }));
  const heatCells: HeatMatrixCell[] = domains.flatMap((d) => {
    const sup = asArr<string>(d.supportingArchitectureRefs);
    const con = asArr<string>(d.constrainingArchitectureRefs);
    const ref = String(d.entityRef);
    return [
      {
        rowKey: String(d.domainId),
        colKey: 'sup',
        value: sup.length,
        polarity: 'support' as const,
        entityRef: ref,
      },
      {
        rowKey: String(d.domainId),
        colKey: 'con',
        value: con.length,
        polarity: 'constraint' as const,
        entityRef: ref,
      },
    ];
  });

  return (
    <div className="space-y-6">
      {domains.length > 0 && (
        <DiscreteHeatMatrix
          title="9 Life Domains × Dual Channel Density"
          subtitle="Click any cell to inspect domain deliverability lineage"
          rowHeaders={heatRows}
          colHeaders={heatCols}
          cells={heatCells}
          maxValue={4}
          onCellClick={(cell) => cell.entityRef && onInspectEntity(cell.entityRef)}
        />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {domains.map((dom) => {
          const sup = asArr<string>(dom.supportingArchitectureRefs);
          const con = asArr<string>(dom.constrainingArchitectureRefs);
          const temp = asRec(dom.temporalOverlay);
          return (
            <div
              key={String(dom.domainId)}
              onClick={() => onInspectEntity(String(dom.entityRef))}
              className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 hover:border-[#3D3830]/35 transition-colors cursor-pointer space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-['Cormorant_Garamond',serif] text-2xl font-medium text-[#3D3830]">
                    {String(dom.title)}
                  </h3>
                  <p className="text-xs text-[#8B8275] capitalize">
                    Natal: {humanize(dom.natalDeliverabilityStatus)} · Timing:{' '}
                    {humanize(temp.dynamicTemporalQualification)}
                  </p>
                </div>
                <ArrowUpRight className="h-3.5 w-3.5 text-[#8B7355] shrink-0" />
              </div>

              <DualChannelComparator
                mode="support_constraint"
                supportValue={sup.length}
                supportSummary={sup.slice(0, 3).join(' · ') || 'Baseline structural neutral'}
                constraintValue={con.length}
                constraintSummary={con.slice(0, 3).join(' · ') || 'No primary blockers flagged'}
                maxValue={Math.max(3, sup.length, con.length)}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ─── 9. Temporal: Clocks, Windows, Verification ──────────────────────────────
const TemporalView: React.FC<{
  mode: 'clocks' | 'windows' | 'verification';
  data: AnyRec;
  onInspectEntity: (ref: string) => void;
}> = ({ mode, data, onInspectEntity }) => {
  const intervals = asArr(data.activeIntervals);
  const transitStates = asArr(data.transitStates);
  const windows = asArr(data.analyticalTemporalWindows);
  const transitions = asArr(data.upcomingTransitions);

  const tracks: ClockLaneTrack[] = intervals.map((iv, idx) => ({
    clockId: `vim-${idx}`,
    clockName: `Vimshottari ${String(iv.hierarchyLevel || iv.level || '')}`,
    activeLabel: String(iv.lord || '—'),
    startIso: String(iv.startUtc || ''),
    endIso: String(iv.endUtcExclusive || ''),
    progressFraction: Number(iv.progressFractionAtTarget ?? iv.progressFraction ?? 0.5),
    supportTone: idx === 0 ? 'neutral' : 'support',
    entityRef: iv.lord ? `planet:${String(iv.lord)}` : undefined,
  }));

  const windowMarkers: TemporalWindowMarker[] = windows.map((w, idx) => {
    const dualT = asRec(w.dualChannelsT);
    const vecF = asRec(w.componentVectorF);
    const supArr = asArr(dualT.supportingChannelTS);
    const conArr = asArr(dualT.constrainingChannelTC);
    const cat = String(w.category || '');
    const isCoreKind =
      w.kind === 'W_core' ||
      cat.includes('ATW01') ||
      cat.includes('ATW07') ||
      (!cat && idx % 2 === 0);

    return {
      id: String(w.windowId || `w-${idx}`),
      label: String(w.windowLabel || w.targetRef || w.domainOrScope || w.windowId || `Window ${idx + 1}`),
      kind: isCoreKind ? 'W_core' : 'W_envelope',
      supportScore: typeof w.supportStrength === 'number' ? w.supportStrength : null,
      constraintScore: typeof w.constraintStrength === 'number' ? w.constraintStrength : null,
      supportCount: supArr.length,
      constraintCount: conArr.length,
      rangeLabel: `${String(w.startUtc || '').slice(0, 10)} → ${String(
        w.endUtcExclusive || w.endUtc || ''
      ).slice(0, 10)}`,
      summary: String(
        w.qualificationSummary ||
          vecF.activationScopeSummary ||
          vecF.transitResonanceSummary ||
          w.summary ||
          ''
      ),
    };
  });

  const transitColumns: AnalyticalGridColumn<AnyRec>[] = [
    {
      key: 'planet',
      label: 'Transit Planet',
      sticky: true,
      sortValue: (t) => String(t.planet),
      render: (t) => String(t.planet),
    },
    {
      key: 'sign',
      label: 'Sign',
      render: (t) => formatShortSign(t.sign),
    },
    {
      key: 'house',
      label: 'House from Lagna',
      align: 'right',
      numeric: true,
      sortValue: (t) => Number(t.houseFromLagna ?? 0),
      render: (t) => `H${String(t.houseFromLagna ?? '—')}`,
    },
    {
      key: 'sav',
      label: 'SAV Bindus',
      align: 'right',
      numeric: true,
      sortValue: (t) => (t.savBindus != null ? Number(t.savBindus) : null),
      render: (t) => (t.savBindus != null ? `${String(t.savBindus)} pt` : <BlockedCellValue />),
    },
    {
      key: 'motion',
      label: 'Motion',
      render: (t) => (t.isRetrograde ? 'Retrograde' : 'Direct'),
    },
  ];

  return (
    <div className="space-y-6">
      {(mode === 'clocks' || mode === 'windows') && (
        <MultiClockSwimlane
          referenceDateIso={String(data.referenceDateIso || '')}
          tracks={tracks}
          windows={windowMarkers}
          onSelectTrack={(tr) => tr.entityRef && onInspectEntity(tr.entityRef)}
        />
      )}

      {transitStates.length > 0 && (
        <AnalyticalDataGrid
          rows={transitStates}
          columns={transitColumns}
          getRowKey={(t) => String(t.planet)}
          onRowClick={(t) => onInspectEntity(`planet:${String(t.planet)}`)}
          caption={`Gochar (Sky Transits) on ${String(data.referenceDateIso || '')} — Click any planet to inspect natal vs transit alignment.`}
        />
      )}

      {(mode === 'verification' || transitions.length > 0) && (
        <div className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-['Cormorant_Garamond',serif] text-xl font-medium text-[#3D3830]">
              Upcoming Step Transitions & Natal Immutability Audit
            </h3>
            <span className="font-['JetBrains_Mono',monospace] text-[#2D6A4F]">
              ✓ Natal Immutability: {String(Boolean(data.natalImmutabilityVerified))}
            </span>
          </div>
          {transitions.length === 0 ? (
            <p className="text-[#8B8275]">No immediate Dasha transitions in the active horizon.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {transitions.slice(0, 8).map((t, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between gap-2 rounded-2xl bg-[#FAF7F2] border border-[#3D3830]/10 px-3.5 py-2.5"
                >
                  <span className="font-medium text-[#3D3830] capitalize">
                    {String(t.hierarchyLevel || 'Shift')}: {String(t.fromLord || '—')} →{' '}
                    {String(t.toLord || '—')}
                  </span>
                  <span className="font-['JetBrains_Mono',monospace] tabular-nums text-[#8B8275]">
                    {String(t.transitionUtc || '').slice(0, 10)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// ─── 10. Dependability & Admin Laboratory Views ──────────────────────────────
const DependabilityView: React.FC<{
  data: AnyRec;
  bridge: BridgeProvenanceClient | null;
}> = ({ data, bridge }) => {
  const manifest = asRec(data.datasetManifestSummary);
  return (
    <div className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 space-y-4 text-xs">
      <div className="flex items-center gap-2">
        <ShieldCheck className="h-4 w-4 text-[#2D6A4F]" />
        <h3 className="font-['Cormorant_Garamond',serif] text-xl font-medium text-[#3D3830]">
          Birth-Data Integrity & Epistemic Trust Ledger
        </h3>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-2xl bg-[#FAF7F2] border border-[#3D3830]/10 p-3.5">
          <p className="text-[10px] uppercase text-[#8B8275]">Bridge Status</p>
          <p className="mt-1 font-medium text-[#3D3830] capitalize">
            {humanize(bridge?.bridgeStatus)}
          </p>
        </div>
        <div className="rounded-2xl bg-[#FAF7F2] border border-[#3D3830]/10 p-3.5">
          <p className="text-[10px] uppercase text-[#8B8275]">Canonical Strength</p>
          <p className="mt-1 font-medium text-[#3D3830] capitalize">
            {humanize(bridge?.canonicalStrengthStatus)}
          </p>
        </div>
        <div className="rounded-2xl bg-[#FAF7F2] border border-[#3D3830]/10 p-3.5">
          <p className="text-[10px] uppercase text-[#8B8275]">Dataset Completeness</p>
          <p className="mt-1 font-['JetBrains_Mono',monospace] tabular-nums font-medium text-[#3D3830]">
            {Math.round(
              Number(manifest.completenessRatio ?? bridge?.datasetReadiness?.completenessRatio ?? 1) *
                100
            )}
            %
          </p>
        </div>
      </div>

      {bridge && bridge.caveats.length > 0 && (
        <div className="space-y-1.5 pt-1">
          {bridge.caveats.map((c, idx) => (
            <p key={idx} className="flex items-start gap-1.5 text-[#5C5449]">
              <ShieldAlert className="h-3.5 w-3.5 text-[#B8965A] shrink-0 mt-0.5" />
              <span>{c}</span>
            </p>
          ))}
        </div>
      )}
    </div>
  );
};

// ─── Master Workspace View Switcher ──────────────────────────────────────────
export interface IntelligenceViewRendererProps {
  viewId: ChartIntelligenceViewId;
  sliceKey: ChartIntelligenceSliceKey;
  data: AnyRec;
  epistemic: EpistemicEnvelopeClient | null;
  bridge: BridgeProvenanceClient | null;
  houseFrame: ChartIntelligenceHouseFrame;
  isLabMode?: boolean;
  onInspectEntity: (entityRef: string) => void;
  onNavigateView: (pillar: ChartIntelligencePillarId, view: ChartIntelligenceViewId) => void;
}

const IntelligenceViewRenderer: React.FC<IntelligenceViewRendererProps> = ({
  viewId,
  sliceKey,
  data,
  epistemic,
  bridge,
  houseFrame,
  isLabMode,
  onInspectEntity,
  onNavigateView,
}) => {
  if (data.insufficientInputs) {
    const missing = asArr<string>(data.missingInputs);
    return (
      <div className="rounded-3xl border border-[#7A3E36]/25 bg-[#FDFBF7] p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[#7A3E36]">
            <AlertCircle className="h-5 w-5" />
            <h3 className="font-['Cormorant_Garamond',serif] text-2xl font-medium">
              Birth Chart Inputs Required
            </h3>
          </div>
          <EpistemicBadgeInline category="blocked" />
        </div>
        <p className="text-sm text-[#5C5449]">
          This saved profile is missing foundational coordinates needed to run the deterministic analytical engine ({missing.join(', ') || 'chart coordinates'}). Open Profiles to calculate or refresh the birth chart first.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {epistemic && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#3D3830]/10 pb-3 text-[11px] text-[#8B8275]">
          <EpistemicBadgeInline envelope={epistemic} />
          <span className="font-['JetBrains_Mono',monospace] tabular-nums">
            {epistemic.measurementState} · ceiling: {epistemic.trustCeiling}
          </span>
        </div>
      )}

      {viewId === 'synthesis' && (
        <SynthesisView
          data={data}
          bridge={bridge}
          onInspectEntity={onInspectEntity}
          onNavigateView={onNavigateView}
        />
      )}
      {viewId === 'dependability' && <DependabilityView data={data} bridge={bridge} />}
      {viewId === 'planets' && (
        <PlanetsView
          data={data}
          houseFrame={houseFrame}
          isLabMode={isLabMode}
          onInspectEntity={onInspectEntity}
        />
      )}
      {viewId === 'ascendant' && (
        <AscendantView
          data={data}
          isLabMode={isLabMode}
          onInspectEntity={onInspectEntity}
        />
      )}
      {viewId === 'houses' && (
        <HousesView
          data={data}
          houseFrame={houseFrame}
          isLabMode={isLabMode}
          onInspectEntity={onInspectEntity}
        />
      )}
      {viewId === 'vargas' && <VargasView data={data} onInspectEntity={onInspectEntity} />}
      {(viewId === 'dispositors' || viewId === 'criticality') && (
        <StructuralFlowView
          mode={viewId}
          data={data}
          onInspectEntity={onInspectEntity}
        />
      )}
      {(viewId === 'yogas-doshas' || viewId === 'modifications' || viewId === 'conflicts') && (
        <ConfigurationsView
          mode={viewId}
          data={data}
          isLabMode={isLabMode}
          onInspectEntity={onInspectEntity}
        />
      )}
      {(viewId === 'pathways' || viewId === 'domains') && (
        <DeliverabilityView
          mode={viewId}
          data={data}
          onInspectEntity={onInspectEntity}
        />
      )}
      {(viewId === 'clocks' || viewId === 'windows' || viewId === 'verification') && (
        <TemporalView
          mode={viewId}
          data={data}
          onInspectEntity={onInspectEntity}
        />
      )}
      {viewId === 'sandbox' && isLabMode && (
        <ExperimentalModelSandboxView data={data} onInspectEntity={onInspectEntity} />
      )}
      {viewId === 'refinements' && isLabMode && (
        <RefinementWorkbenchView data={data} onInspectEntity={onInspectEntity} />
      )}
      {/* Fallback if sliceKey mapped unexpectedly */}
      {!sliceKey && (
        <button
          type="button"
          onClick={() => {
            const route = sliceKeyToRoute('overview');
            onNavigateView(route.pillar, route.view);
          }}
        >
          Return to Synthesis
        </button>
      )}
    </div>
  );
};

export default IntelligenceViewRenderer;
