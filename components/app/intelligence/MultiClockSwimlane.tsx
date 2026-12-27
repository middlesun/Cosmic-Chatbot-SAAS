import React from 'react';
import { humanizeCopyText } from './humanizeIntelligence';

export interface ClockLaneTrack {
  clockId: string;
  clockName: string;
  activeLabel: string;
  startIso?: string;
  endIso?: string;
  progressFraction?: number | null;
  supportTone?: 'support' | 'constraint' | 'neutral';
  entityRef?: string;
}

export interface TemporalWindowMarker {
  id: string;
  label: string;
  kind: 'W_core' | 'W_envelope';
  supportScore: number | null; // 0..1 when calibrated, else null
  constraintScore: number | null; // 0..1 when calibrated, else null
  supportCount?: number;
  constraintCount?: number;
  rangeLabel: string;
  summary?: string;
}

export interface ClockRegistryChip {
  clockId: string;
  methodologyName: string;
  tradition: string;
  available: boolean;
  lineageRootFamily?: string;
  yearLengthConventionDays?: number | null;
  roles?: string[];
  maturityLevel?: string;
  applicabilityStatus?: string;
}

export interface MultiClockSwimlaneProps {
  referenceDateIso: string;
  tracks: ClockLaneTrack[];
  windows?: TemporalWindowMarker[];
  clockRegistry?: ClockRegistryChip[];
  isLabMode?: boolean;
  onSelectTrack?: (track: ClockLaneTrack) => void;
}

const MultiClockSwimlane: React.FC<MultiClockSwimlaneProps> = ({
  referenceDateIso,
  tracks,
  windows = [],
  clockRegistry = [],
  isLabMode = false,
  onSelectTrack,
}) => {
  const activeClocks = clockRegistry.filter((c) => c.available);
  const futureClocks = clockRegistry.filter((c) => !c.available);

  return (
    <div className="min-w-0 rounded-3xl bg-gradient-to-br from-[#25221E] to-[#2F2B26] border border-[#3D3830]/20 ci-cq-card-pad text-[#F4EFE6] space-y-5">
      <div className="ci-cq-split-header">
        <div className="ci-cq-split-header-main min-w-0">
          <p className="ci-num tabular-nums text-[11px] uppercase tracking-wider text-[#B8965A] font-medium">
            Unified Temporal Clocks · Target {referenceDateIso}
          </p>
          <h3 className="ci-display ci-cq-title-xl font-semibold tracking-tight">
            Active Period Stack &amp; Multi-Clock Convergence Ribbon
          </h3>
        </div>
        <div className="ci-cq-split-header-actions flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-[#F4EFE6]/75">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#2D6A4F]" />
            <span>{isLabMode ? 'T_S(t) Support' : 'Supporting Timing'}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#7A3E36]" />
            <span>{isLabMode ? 'T_C(t) Constraint' : 'Constraining Timing'}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-4 rounded-[2px] bg-[#B8965A]/35 border border-[#B8965A]" />
            <span>{isLabMode ? 'W_core' : 'Consistent Core'}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-4 rounded-[2px] border border-dashed border-[#F4EFE6]/50" />
            <span>{isLabMode ? 'W_envelope' : 'Extended Window'}</span>
          </span>
        </div>
      </div>

      {activeClocks.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 border-b border-white/[0.06] pb-3.5 text-[11px]">
          <span className="text-[#F4EFE6]/65 uppercase tracking-wider text-[10px] mr-1">
            Active in Snapshot:
          </span>
          {activeClocks.map((clk) => (
            <span
              key={clk.clockId}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#B8965A]/45 bg-[#B8965A]/[0.12] px-2.5 py-1 text-[#F4EFE6]"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[#2D6A4F]" />
              <span>{humanizeCopyText(clk.methodologyName, isLabMode)}</span>
              {clk.yearLengthConventionDays && (
                <span className="ci-num tabular-nums text-[10px] text-[#F4EFE6]/65">
                  · {clk.yearLengthConventionDays.toFixed(2)}d
                </span>
              )}
            </span>
          ))}
        </div>
      )}

      {/* Synchronized Horizontal Clock Lanes */}
      <div className="space-y-2.5">
        {tracks.map((track) => {
          const hasProgress =
            typeof track.progressFraction === 'number' && Number.isFinite(track.progressFraction);
          const pct = hasProgress
            ? Math.max(4, Math.min(100, Math.round(Number(track.progressFraction) * 100)))
            : null;
          const barColor =
            track.supportTone === 'support'
              ? 'bg-[#2D6A4F]'
              : track.supportTone === 'constraint'
              ? 'bg-[#7A3E36]'
              : 'bg-[#B8965A]';

          return (
            <button
              key={track.clockId}
              type="button"
              onClick={() => onSelectTrack?.(track)}
              className={`w-full min-h-[44px] rounded-2xl border border-white/[0.06] bg-white/[0.04] p-3 text-left transition-colors hover:border-[#B8965A]/45 ${
                onSelectTrack ? 'cursor-pointer' : 'cursor-default'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-xs min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#B8965A] shrink-0">
                    {track.clockName}
                  </span>
                  <span className="font-bold text-[#F4EFE6] break-words">{track.activeLabel}</span>
                </div>
                <span className="ci-num tabular-nums text-[11px] font-semibold text-[#F4EFE6]/75 shrink-0">
                  {track.startIso
                    ? `${track.startIso.slice(0, 10)} → ${track.endIso?.slice(0, 10) || '—'}`
                    : pct !== null
                    ? `${pct}%`
                    : '—'}
                </span>
              </div>

              <div className="mt-2 relative h-2.5 w-full rounded-full bg-white/10 overflow-hidden">
                {pct !== null ? (
                  <div
                    className={`h-full rounded-full transition-[width] duration-300 ${barColor}`}
                    style={{ width: `${pct}%` }}
                  />
                ) : (
                  <div className="h-full w-full border-t border-dashed border-white/25" />
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Diverging T_S(t) / T_C(t) Ribbon + Core vs Envelope Markers */}
      {windows.length > 0 && (
        <div className="space-y-2.5 pt-1 border-t border-white/[0.06]">
          <p className="text-[11px] uppercase tracking-wider text-[#F4EFE6]/70">
            Snapshot Activation Ribbon —{' '}
            {isLabMode
              ? 'W_core (Shaded) vs W_envelope (Dashed)'
              : 'Consistent Core (Shaded) vs Extended Window (Dashed)'}
          </p>
          <div className="ci-cq-grid-2 gap-3">
            {windows.map((w) => {
              const hasSupScore = w.supportScore !== null && Number.isFinite(w.supportScore);
              const hasConScore = w.constraintScore !== null && Number.isFinite(w.constraintScore);
              const supCnt = typeof w.supportCount === 'number' ? w.supportCount : null;
              const conCnt = typeof w.constraintCount === 'number' ? w.constraintCount : null;
              const maxCnt = Math.max(1, supCnt ?? 0, conCnt ?? 0);

              const sPct = hasSupScore
                ? Math.max(8, Math.min(100, Math.round(Number(w.supportScore) * 100)))
                : supCnt !== null && supCnt > 0
                ? Math.max(12, Math.round((supCnt / maxCnt) * 100))
                : 0;
              const cPct = hasConScore
                ? Math.max(8, Math.min(100, Math.round(Number(w.constraintScore) * 100)))
                : conCnt !== null && conCnt > 0
                ? Math.max(12, Math.round((conCnt / maxCnt) * 100))
                : 0;
              const isCore = w.kind === 'W_core';

              return (
                <div
                  key={w.id}
                  className={`rounded-2xl p-3.5 text-xs space-y-2 ${
                    isCore
                      ? 'bg-[#B8965A]/15 border border-[#B8965A]/45'
                      : 'bg-white/[0.02] border border-dashed border-white/25'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium text-[#F4EFE6] truncate">{w.label}</span>
                    <span className="ci-num tabular-nums text-[10px] text-[#B8965A] shrink-0">
                      {isLabMode ? w.kind : isCore ? 'Consistent Core' : 'Extended Window'} · {w.rangeLabel}
                    </span>
                  </div>

                  {/* Diverging dual-channel bars around center baseline */}
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <span className="w-11 ci-num tabular-nums text-[10px] text-[#7DD3A8]">
                        {isLabMode ? '+T_S' : '+Sup'}
                      </span>
                      <div className="flex-1 h-2.5 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#2D6A4F]"
                          style={{ width: `${sPct}%` }}
                        />
                      </div>
                      <span className="w-12 text-right ci-num tabular-nums text-[10px] text-[#F4EFE6]/75">
                        {hasSupScore ? `${sPct}%` : supCnt !== null ? `${supCnt} sig` : '—'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-11 ci-num tabular-nums text-[10px] text-[#E5988B]">
                        {isLabMode ? '−T_C' : '−Con'}
                      </span>
                      <div className="flex-1 h-2.5 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#9E4438]"
                          style={{ width: `${cPct}%` }}
                        />
                      </div>
                      <span className="w-12 text-right ci-num tabular-nums text-[10px] text-[#F4EFE6]/75">
                        {hasConScore ? `${cPct}%` : conCnt !== null ? `${conCnt} sig` : '—'}
                      </span>
                    </div>
                  </div>

                  {w.summary && (
                    <p className="text-[11px] text-[#F4EFE6]/75 leading-snug">
                      {humanizeCopyText(w.summary, isLabMode)}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {futureClocks.length > 0 && (
        <div className="border-t border-white/[0.06] pt-3 flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-[#F4EFE6]/65">
          <span className="uppercase tracking-wider text-[10px]">
            Supporting Lenses &amp; Input-Limited Clocks:
          </span>
          <div className="flex flex-wrap items-center gap-2.5">
            {futureClocks.map((clk) => (
              <span key={clk.clockId} className="inline-flex items-center gap-1 text-[#F4EFE6]/75">
                <span>{humanizeCopyText(clk.methodologyName, isLabMode)}</span>
                {(clk.maturityLevel || clk.applicabilityStatus) && (
                  <span className="ci-num tabular-nums text-[9.5px] text-[#B8965A]">
                    ({[clk.maturityLevel, clk.applicabilityStatus?.replace(/_/g, ' ')].filter(Boolean).join(' · ')})
                  </span>
                )}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default MultiClockSwimlane;
