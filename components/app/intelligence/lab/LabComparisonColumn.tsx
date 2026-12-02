import React from 'react';
import { FlaskConical } from 'lucide-react';
import type { AnalyticalGridColumn } from '../AnalyticalDataGrid';
import type {
  LabConfigOverlayEntryClient,
  LabHouseOverlayEntryClient,
  LabPlanetOverlayEntryClient,
} from '../intelligenceTypes';
import { LabOarPinList } from './LabOarDiagnosticPin';

export const LabExpTag: React.FC<{ label?: string }> = ({ label = 'EXP' }) => (
  <span className="inline-flex items-center gap-1 rounded-md border border-dashed border-[#5D3A58]/60 bg-[#F6EEF4] px-1.5 py-0.5 font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[10px] font-semibold text-[#5D3A58] whitespace-nowrap shrink-0">
    <FlaskConical className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
    <span>{label}</span>
  </span>
);

function fmtExp(val: number | null | undefined): string {
  return typeof val === 'number' && Number.isFinite(val) ? val.toFixed(4) : '∅ null';
}

export interface PlanetLabRowShape {
  entityRef: string;
  name: string;
  kind: string;
}

export function buildLabPlanetColumns<T extends PlanetLabRowShape>(params: {
  planetOverlays: Record<string, LabPlanetOverlayEntryClient>;
  onInspectOar: (entityRef: string) => void;
}): AnalyticalGridColumn<T>[] {
  const { planetOverlays, onInspectOar } = params;

  return [
    {
      key: 'labPhiComparison',
      label: 'EXP PHI (C3 / C5)',
      align: 'right',
      numeric: true,
      sortValue: (row) => planetOverlays[row.entityRef]?.phiC3Hyb50 ?? null,
      render: (row) => {
        const entry = planetOverlays[row.entityRef];
        if (!entry) {
          return <span className="text-[10px] text-[#8B8275]">—</span>;
        }
        const isNode = row.kind.toLowerCase().includes('node');
        return (
          <div className="inline-flex flex-col items-end gap-0.5 rounded-lg border border-dashed border-[#5D3A58]/40 bg-[#F6EEF4]/75 px-2 py-1">
            <div className="inline-flex items-center gap-1.5">
              <LabExpTag label="EXP" />
              <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[11px] font-medium text-[#5D3A58]">
                {isNode
                  ? 'NCI 7D'
                  : `${fmtExp(entry.phiC3Hyb50)} / ${fmtExp(entry.phiC5FlrHyb)}`}
              </span>
            </div>
            <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[9.5px] text-[#5D3A58]/80">
              Canonical: null · PAI_A: {fmtExp(entry.paiAuthA01)}
            </span>
          </div>
        );
      },
    },
    {
      key: 'labOarPins',
      label: 'EXP OAR Pins',
      render: (row) => {
        const entry = planetOverlays[row.entityRef];
        if (!entry) return null;
        return (
          <LabOarPinList
            oarIds={entry.oarPins}
            onInspectOar={onInspectOar}
            maxVisible={3}
            compact
          />
        );
      },
    },
  ];
}

export interface HouseLabRowShape {
  houseNumber?: unknown;
}

export function buildLabHouseColumns<T extends HouseLabRowShape>(params: {
  houseOverlays: Record<string | number, LabHouseOverlayEntryClient>;
  onInspectOar: (entityRef: string) => void;
}): AnalyticalGridColumn<T>[] {
  const { houseOverlays, onInspectOar } = params;

  return [
    {
      key: 'labHouseStrength',
      label: 'EXP HS (35/25/40 vs 60/40)',
      align: 'right',
      numeric: true,
      sortValue: (row) => {
        const h = Number(row.houseNumber);
        return houseOverlays[h]?.hsNonOverlap352540 ?? null;
      },
      render: (row) => {
        const h = Number(row.houseNumber);
        const entry = houseOverlays[h];
        if (!entry) return <span className="text-[10px] text-[#8B8275]">—</span>;
        return (
          <div className="inline-flex flex-col items-end gap-0.5 rounded-lg border border-dashed border-[#5D3A58]/40 bg-[#F6EEF4]/75 px-2 py-1">
            <div className="inline-flex items-center gap-1.5">
              <LabExpTag label="EXP" />
              <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[11px] font-medium text-[#5D3A58]">
                {fmtExp(entry.hsNonOverlap352540)} / {fmtExp(entry.hsComb6040)}
              </span>
            </div>
            <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[9.5px] text-[#5D3A58]/80">
              Canonical: null · Δ={entry.delta !== null ? `${entry.delta >= 0 ? '+' : ''}${entry.delta.toFixed(4)}` : '—'}
            </span>
          </div>
        );
      },
    },
    {
      key: 'labHouseOarPins',
      label: 'EXP OAR',
      render: (row) => {
        const h = Number(row.houseNumber);
        const entry = houseOverlays[h];
        if (!entry) return null;
        return (
          <LabOarPinList
            oarIds={entry.oarPins}
            onInspectOar={onInspectOar}
            maxVisible={2}
            compact
          />
        );
      },
    },
  ];
}

export const LabAscendantOverlayStrip: React.FC<{
  ahiPresetA: number | null;
  ahiPresetB: number | null;
  oar09Delta: number | null;
  oarPins: readonly string[];
  blockedReason: string | null;
  onInspectOar: (entityRef: string) => void;
}> = ({ ahiPresetA, ahiPresetB, oar09Delta, oarPins, blockedReason, onInspectOar }) => {
  return (
    <div className="rounded-2xl border border-dashed border-[#5D3A58]/55 bg-[#F6EEF4] p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs text-[#5D3A58]">
      <div className="space-y-1.5 min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <LabExpTag label="EXP AHI_HIER_CHYB_7030" />
          <span className="font-semibold">Admin Laboratory Overlay (Unapproved)</span>
          <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[10.5px] opacity-80">
            Canonical AHI: null (Independent Axes Locked)
          </span>
        </div>
        {blockedReason ? (
          <p className="text-[11px] text-[#5D3A58]/90">{blockedReason}</p>
        ) : (
          <p className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[11px]">
            Preset A [0.25, 0.40, 0.20, 0.15]: <strong>{fmtExp(ahiPresetA)}</strong> · Preset B [0.25, 0.35, 0.20, 0.20]:{' '}
            <strong>{fmtExp(ahiPresetB)}</strong> · OAR-09 Δ:{' '}
            <strong>
              {oar09Delta !== null ? `${oar09Delta >= 0 ? '+' : ''}${oar09Delta.toFixed(4)}` : '—'}
            </strong>
          </p>
        )}
      </div>
      <LabOarPinList oarIds={oarPins} onInspectOar={onInspectOar} compact={false} />
    </div>
  );
};

export const LabConfigOverlayBadge: React.FC<{
  entry?: LabConfigOverlayEntryClient | null;
  onInspectOar: (entityRef: string) => void;
}> = ({ entry, onInspectOar }) => {
  if (!entry) return null;
  const modelTag = entry.polarClass === 'yoga' ? 'YSI_GATED_HYB50' : 'DSI_A06_BOUNDED';

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className="mt-2 rounded-xl border border-dashed border-[#5D3A58]/45 bg-[#F6EEF4] px-2.5 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5D3A58]"
    >
      <div className="space-y-0.5 min-w-0">
        <div className="flex flex-wrap items-center gap-1.5">
          <LabExpTag label={`EXP ${modelTag}`} />
          <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums font-medium">
            {fmtExp(entry.experimentalScore)}
          </span>
          <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[10px] opacity-75">
            (Canonical: null)
          </span>
        </div>
        {(entry.secondaryLabel || entry.blockedReason) && (
          <p className="text-[10px] text-[#5D3A58]/85 truncate">
            {entry.secondaryLabel || entry.blockedReason}
          </p>
        )}
      </div>
      <LabOarPinList oarIds={entry.oarPins} onInspectOar={onInspectOar} maxVisible={2} compact />
    </div>
  );
};
