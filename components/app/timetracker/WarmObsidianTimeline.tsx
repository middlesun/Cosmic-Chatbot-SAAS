import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  Crosshair,
  Layers,
  Loader2,
} from 'lucide-react';
import type {
  HorizonTimelineDataset,
  IntentLensCatalogItem,
  IntentLensId,
  TimeTrackerDomainId,
  TimeTrackerHorizonId,
  TimelineCatalystSpike,
} from '../../../lib/timeTrackerTypes';
import { getPlanetColorTheme } from '../../../lib/vimshottariHelpers';

export interface TimelineLayerVisibility {
  dasha: boolean;
  transits: boolean;
  domains: boolean;
  convergence: boolean;
}

interface WarmObsidianTimelineProps {
  dataset: HorizonTimelineDataset;
  activeHorizon: TimeTrackerHorizonId;
  onChangeHorizon: (horizon: TimeTrackerHorizonId) => void;
  selectedMomentIndex: number;
  onSelectMomentIndex: (idx: number) => void;
  onPanHorizon: (direction: -1 | 1) => void;
  onJumpToToday: () => void;
  layers: TimelineLayerVisibility;
  onToggleLayer: (layer: keyof TimelineLayerVisibility) => void;
  intentLenses: IntentLensCatalogItem[];
  activeIntentLens: IntentLensId;
  focusedDomainId: TimeTrackerDomainId | null;
  terminology: 'everyday' | 'practitioner';
  onChangeTerminology: (mode: 'everyday' | 'practitioner') => void;
  isLoadingHorizon?: boolean;
  theme?: 'default' | 'violet';
}

const HORIZON_TABS: Array<{ id: TimeTrackerHorizonId; label: string }> = [
  { id: 'intraday', label: 'Intraday' },
  { id: 'week', label: 'Week' },
  { id: 'month', label: 'Month' },
  { id: 'year', label: 'Year' },
  { id: 'lifetime', label: 'Lifetime' },
];

export const WarmObsidianTimeline: React.FC<WarmObsidianTimelineProps> = ({
  dataset,
  activeHorizon,
  onChangeHorizon,
  selectedMomentIndex,
  onSelectMomentIndex,
  onPanHorizon,
  onJumpToToday,
  layers,
  onToggleLayer,
  intentLenses,
  activeIntentLens,
  focusedDomainId,
  terminology,
  onChangeTerminology,
  isLoadingHorizon = false,
  theme = 'default',
}) => {
  const isViolet = theme === 'violet';
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const isPractitioner = terminology === 'practitioner';

  const safeIdx = Math.max(0, Math.min(dataset.moments.length - 1, selectedMomentIndex));
  const currentMoment = dataset.moments[safeIdx] || dataset.moments[0];
  const playheadPct = currentMoment ? currentMoment.positionPct : 0;

  const scrubToClientX = useCallback(
    (clientX: number) => {
      const el = stageRef.current;
      if (!el || dataset.moments.length === 0) return;
      const rect = el.getBoundingClientRect();
      const rawPct = ((clientX - rect.left) / Math.max(1, rect.width)) * 100;
      const clampedPct = Math.max(0, Math.min(100, rawPct));
      let bestIdx = 0;
      let bestDist = Infinity;
      for (let i = 0; i < dataset.moments.length; i++) {
        const d = Math.abs(dataset.moments[i].positionPct - clampedPct);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }
      onSelectMomentIndex(bestIdx);
    },
    [dataset.moments, onSelectMomentIndex]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button[data-catalyst-pin]')) {
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    scrubToClientX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    scrubToClientX(e.clientX);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    setIsDragging(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore if already released
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      onSelectMomentIndex(Math.max(0, safeIdx - 1));
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      onSelectMomentIndex(Math.min(dataset.moments.length - 1, safeIdx + 1));
    }
  };

  const { supportPath, constraintPath } = useMemo(() => {
    const pts = dataset.moments;
    if (pts.length === 0) {
      return { supportPath: '', constraintPath: '' };
    }
    const W = 1000;
    const BASE = 75;
    const AMP = 62;

    const supPoints = pts.map((m) => {
      const x = (m.positionPct / 100) * W;
      const y = BASE - (m.supportBandPct / 100) * AMP;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
    const supArea = `M 0,${BASE} L ${supPoints.join(' L ')} L ${W},${BASE} Z`;

    const conPoints = pts.map((m) => {
      const x = (m.positionPct / 100) * W;
      const y = BASE + (m.constraintBandPct / 100) * AMP;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
    const conArea = `M 0,${BASE} L ${conPoints.join(' L ')} L ${W},${BASE} Z`;

    return { supportPath: supArea, constraintPath: conArea };
  }, [dataset.moments]);

  const visibleDomainTracks = useMemo(() => {
    const lens = intentLenses.find((l) => l.id === activeIntentLens);
    return dataset.domainTracks.filter((dt) => {
      if (focusedDomainId && dt.domainId === focusedDomainId) return true;
      if (lens && lens.id !== 'all') {
        return lens.relevantDomains.includes(dt.domainId);
      }
      return dt.isPrimary;
    });
  }, [activeIntentLens, dataset.domainTracks, focusedDomainId, intentLenses]);

  const snapToCatalyst = (cat: TimelineCatalystSpike) => {
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < dataset.moments.length; i++) {
      const d = Math.abs(dataset.moments[i].positionPct - cat.positionPct);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    onSelectMomentIndex(bestIdx);
  };

  return (
    <section
      aria-label="Interactive Multi-Horizon Timing Explorer"
      className={
        isViolet
          ? 'relative rounded-2xl sm:rounded-3xl bg-gradient-to-b from-[#1B152A] to-[#161124] text-[#FAF7F2] p-4 sm:p-6 shadow-[0_24px_64px_-24px_rgba(13,10,22,0.62)]'
          : 'relative rounded-3xl bg-gradient-to-b from-[#25221E] to-[#2F2B26] text-[#F4EFE6] border border-[#3D3830]/25 p-4 sm:p-6 shadow-[0_24px_64px_-24px_rgba(37,34,30,0.55)]'
      }
    >
      {/* Top Toolbar: Horizon Tabs + Pan/Today + Terminology + Layer Toggles */}
      <div className={`flex flex-col gap-3.5 pb-4 border-b ${isViolet ? 'border-white/[0.08]' : 'border-white/10'}`}>
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <h2 className={`text-lg sm:text-xl font-bold ${isViolet ? 'text-[#FAF7F2]' : 'text-[#F4EFE6]'}`}>
              {dataset.title}
            </h2>
            {isLoadingHorizon && (
              <span className={`inline-flex items-center gap-1 text-xs ${isViolet ? 'text-[#E0BF7A]' : 'text-[#B8965A]'}`}>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Syncing…</span>
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Everyday vs Practitioner Language Toggle */}
            <div
              role="tablist"
              aria-label="Terminology mode"
              className={`inline-flex items-center rounded-xl p-1 ${
                isViolet ? 'bg-[#110D1D]' : 'bg-[#1D1A17]/75 border border-[#F4EFE6]/12'
              }`}
            >
              <button
                type="button"
                role="tab"
                aria-selected={terminology === 'everyday'}
                onClick={() => onChangeTerminology('everyday')}
                className={`min-h-[34px] px-2.5 rounded-lg text-[11px] transition-colors cursor-pointer ${
                  terminology === 'everyday'
                    ? isViolet
                      ? 'bg-[#2A2142] text-[#FAF7F2] font-bold'
                      : 'bg-[#F4EFE6]/18 text-[#F4EFE6] font-bold shadow-[inset_0_1px_0_rgba(244,239,230,0.14)]'
                    : isViolet
                    ? 'text-[#B3A8C5] hover:text-[#FAF7F2] font-semibold'
                    : 'text-[#F4EFE6]/65 hover:text-[#F4EFE6] font-semibold'
                }`}
              >
                Everyday
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={terminology === 'practitioner'}
                onClick={() => onChangeTerminology('practitioner')}
                className={`min-h-[34px] px-2.5 rounded-lg text-[11px] transition-colors cursor-pointer ${
                  terminology === 'practitioner'
                    ? isViolet
                      ? 'bg-[#2A2142] text-[#FAF7F2] font-bold'
                      : 'bg-[#F4EFE6]/18 text-[#F4EFE6] font-bold shadow-[inset_0_1px_0_rgba(244,239,230,0.14)]'
                    : isViolet
                    ? 'text-[#B3A8C5] hover:text-[#FAF7F2] font-semibold'
                    : 'text-[#F4EFE6]/65 hover:text-[#F4EFE6] font-semibold'
                }`}
              >
                Practitioner
              </button>
            </div>

            {/* Horizon Segmented Switcher */}
            <div
              role="tablist"
              aria-label="Time horizon zoom"
              className={`inline-flex items-center rounded-2xl p-1 overflow-x-auto max-w-full ${
                isViolet ? 'bg-[#110D1D] yt-violet-scroll' : 'bg-[#1D1A17]/75 border border-[#F4EFE6]/12 no-scrollbar'
              }`}
            >
              {HORIZON_TABS.map((tab) => {
                const active = tab.id === activeHorizon;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => onChangeHorizon(tab.id)}
                    className={`min-h-[36px] px-3 sm:px-3.5 rounded-xl text-xs transition-colors whitespace-nowrap focus:outline-none cursor-pointer ${
                      isViolet
                        ? active
                          ? 'bg-[#E0BF7A] text-[#171224] font-bold'
                          : 'text-[#D4CBE0] hover:text-[#FAF7F2] hover:bg-white/[0.06] font-semibold'
                        : `focus-visible:ring-2 focus-visible:ring-[#B8965A] ${
                            active
                              ? 'bg-[#B8965A] text-[#25221E] font-bold shadow-[inset_0_1px_0_rgba(255,255,255,0.28)]'
                              : 'text-[#F4EFE6]/75 hover:text-[#F4EFE6] hover:bg-[#F4EFE6]/8 font-semibold'
                          }`
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Second Toolbar Row: Pan/Today + Layer Toggles */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onPanHorizon(-1)}
              disabled={activeHorizon === 'lifetime'}
              aria-label="Pan earlier"
              className={`min-h-[36px] inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-medium disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer ${
                isViolet
                  ? 'bg-[#130E20] text-[#F2EBDD] hover:bg-[#231B38]'
                  : 'border border-white/12 bg-white/5 text-[#F4EFE6]/85 hover:bg-white/10'
              }`}
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Earlier</span>
            </button>
            <button
              type="button"
              onClick={onJumpToToday}
              className={`min-h-[36px] inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                isViolet
                  ? 'border border-[#E0BF7A]/45 bg-[#E0BF7A]/14 text-[#FBE4B4] hover:bg-[#E0BF7A]/24'
                  : 'border border-[#B8965A]/45 bg-[#B8965A]/15 text-[#F4EFE6] hover:bg-[#B8965A]/25'
              }`}
            >
              <Crosshair className={`h-3.5 w-3.5 ${isViolet ? 'text-[#E0BF7A]' : 'text-[#B8965A]'}`} />
              <span>Today</span>
            </button>
            <button
              type="button"
              onClick={() => onPanHorizon(1)}
              disabled={activeHorizon === 'lifetime'}
              aria-label="Pan later"
              className={`min-h-[36px] inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-medium disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer ${
                isViolet
                  ? 'bg-[#130E20] text-[#F2EBDD] hover:bg-[#231B38]'
                  : 'border border-white/12 bg-white/5 text-[#F4EFE6]/85 hover:bg-white/10'
              }`}
            >
              <span className="hidden sm:inline">Later</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Independent Track Toggles */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className={`text-[11px] inline-flex items-center gap-1 mr-1 ${isViolet ? 'text-[#B3A8C5]' : 'text-[#F4EFE6]/50'}`}>
              <Layers className="h-3 w-3" />
              Tracks:
            </span>
            {(
              [
                ['dasha', isPractitioner ? 'Dasha' : 'Life Chapters'],
                ['transits', isPractitioner ? 'Transits' : 'Planets'],
                ['domains', 'Domains'],
                ['convergence', isPractitioner ? 'Convergence' : 'Overlap'],
              ] as Array<[keyof TimelineLayerVisibility, string]>
            ).map(([key, label]) => {
              const on = layers[key];
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={on}
                  onClick={() => onToggleLayer(key)}
                  className={`min-h-[34px] rounded-xl px-2.5 py-1 text-xs font-semibold transition-colors focus:outline-none cursor-pointer ${
                    isViolet
                      ? on
                        ? 'bg-[#E0BF7A]/16 text-[#FBE4B4] border border-[#E0BF7A]/40'
                        : 'bg-[#110D1D] text-[#B3A8C5] hover:text-[#FAF7F2] border border-transparent'
                      : `border focus-visible:ring-2 focus-visible:ring-[#B8965A] ${
                          on
                            ? 'border-[#B8965A]/55 bg-[#B8965A]/15 text-[#F4EFE6]'
                            : 'border-white/10 bg-transparent text-[#F4EFE6]/50 hover:text-[#F4EFE6]/80'
                        }`
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Synchronised Interactive Scrubber Stage */}
      <div className="pt-4 space-y-3">
        <div className={`flex items-center justify-end text-xs ${isViolet ? 'text-[#D4CBE0]' : 'text-[#F4EFE6]/85'}`}>
          <span className="tabular-nums font-medium">
            {currentMoment?.axisLabel} · {currentMoment?.dashaStack.md}–{currentMoment?.dashaStack.ad}–
            {currentMoment?.dashaStack.pd}
          </span>
        </div>

        {/* Playable Multi-Track Canvas */}
        <div
          ref={stageRef}
          role="slider"
          tabIndex={0}
          aria-label="Timeline playhead position"
          aria-valuemin={0}
          aria-valuemax={Math.max(0, dataset.moments.length - 1)}
          aria-valuenow={safeIdx}
          aria-valuetext={currentMoment ? `${currentMoment.axisLabel}: ${currentMoment.plainHeadline}` : ''}
          onKeyDown={handleKeyDown}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className={`relative select-none touch-none rounded-2xl px-2.5 sm:px-3.5 py-3.5 space-y-3.5 cursor-ew-resize focus:outline-none ${
            isViolet
              ? 'bg-[#0D0A16] focus-visible:ring-2 focus-visible:ring-[#E0BF7A]'
              : 'bg-[#1C1916]/75 border border-white/10 focus-visible:ring-2 focus-visible:ring-[#B8965A]'
          }`}
        >
          {/* Today vertical reference line */}
          {dataset.todayMarkerPct !== null && (
            <div
              aria-hidden="true"
              style={{ left: `${dataset.todayMarkerPct}%` }}
              className="pointer-events-none absolute top-2 bottom-2 w-px border-l border-dashed border-[#F4EFE6]/30 z-10"
            >
              <span
                className={`absolute -top-0.5 -translate-x-1/2 rounded px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider ${
                  isViolet ? 'bg-[#2A2142] text-[#FBE4B4]' : 'bg-[#3D3830] text-[#F4EFE6]/85'
                }`}
              >
                Now
              </span>
            </div>
          )}

          {/* Active Brass Playhead Line */}
          <div
            aria-hidden="true"
            style={{ left: `${playheadPct}%` }}
            className={`pointer-events-none absolute top-1 bottom-1 w-0.5 z-20 ${
              isViolet ? 'bg-[#E0BF7A]' : 'bg-[#B8965A]'
            }`}
          >
            <div
              className={`absolute -top-1 -translate-x-1/2 h-3 w-3 rounded-full ring-4 ${
                isViolet ? 'bg-[#E0BF7A] ring-[#E0BF7A]/25' : 'bg-[#B8965A] ring-[#B8965A]/25'
              }`}
            />
            <div
              className={`absolute -bottom-1 -translate-x-1/2 h-2 w-2 rounded-full ${
                isViolet ? 'bg-[#E0BF7A]' : 'bg-[#B8965A]'
              }`}
            />
          </div>

          {/* LAYER 1: Convergence Brackets */}
          {layers.convergence && dataset.convergenceBrackets.length > 0 && (
            <div className="relative h-5">
              <div className="text-[10px] uppercase tracking-wider text-[#B8965A]/80 mb-0.5">
                {isPractitioner ? 'Convergence Windows (W_core)' : 'Multi-Clock Overlap Windows'}
              </div>
              <div className="relative h-2.5 w-full">
                {dataset.convergenceBrackets.map((cb) => (
                  <div
                    key={cb.id}
                    title={`${cb.label} (${cb.wCoreBand}) — ${cb.activeMechanisms.join(' · ')}`}
                    style={{
                      left: `${cb.startPct}%`,
                      width: `${Math.max(2, cb.endPct - cb.startPct)}%`,
                    }}
                    className={`absolute top-0 h-2 rounded-sm border-t-2 ${
                      cb.wCoreBand === 'High'
                        ? 'border-[#B8965A] bg-[#B8965A]/25'
                        : 'border-[#B8965A]/60 bg-[#B8965A]/12'
                    }`}
                  />
                ))}
              </div>
            </div>
          )}

          {/* LAYER 2: Dual-Channel Support (Up) & Constraint (Down) River + Catalyst Pins */}
          <div className="relative">
            <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-[#F4EFE6]/65 mb-1">
              <span className={isViolet ? 'text-[#6EE7B7] font-semibold' : 'text-[#6AC496]'}>
                {isPractitioner ? '▲ Support Channel (T_S)' : '▲ Supportive Momentum'}
              </span>
              <span className={isViolet ? 'text-[#FCA5A5] font-semibold' : 'text-[#E07A6B]'}>
                {isPractitioner ? '▼ Constraint Channel (T_C)' : '▼ Friction & Checks'}
              </span>
            </div>

            <div className="relative h-[132px] sm:h-[150px] w-full">
              <svg
                viewBox="0 0 1000 150"
                preserveAspectRatio="none"
                className="w-full h-full overflow-visible"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id={isViolet ? 'ttSupportGradViolet' : 'ttSupportGrad'} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={isViolet ? '#6EE7B7' : '#2D6A4F'} stopOpacity={isViolet ? '0.68' : '0.88'} />
                    <stop offset="100%" stopColor={isViolet ? '#6EE7B7' : '#2D6A4F'} stopOpacity={isViolet ? '0.1' : '0.18'} />
                  </linearGradient>
                  <linearGradient id={isViolet ? 'ttConstraintGradViolet' : 'ttConstraintGrad'} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={isViolet ? '#FCA5A5' : '#9E4438'} stopOpacity={isViolet ? '0.12' : '0.22'} />
                    <stop offset="100%" stopColor={isViolet ? '#FCA5A5' : '#9E4438'} stopOpacity={isViolet ? '0.68' : '0.88'} />
                  </linearGradient>
                </defs>

                <line x1="0" y1="35" x2="1000" y2="35" stroke="rgba(244,239,230,0.07)" strokeDasharray="4 4" />
                <line x1="0" y1="75" x2="1000" y2="75" stroke="rgba(244,239,230,0.22)" />
                <line x1="0" y1="115" x2="1000" y2="115" stroke="rgba(244,239,230,0.07)" strokeDasharray="4 4" />

                {supportPath && (
                  <path d={supportPath} fill={`url(#${isViolet ? 'ttSupportGradViolet' : 'ttSupportGrad'})`} />
                )}
                {constraintPath && (
                  <path d={constraintPath} fill={`url(#${isViolet ? 'ttConstraintGradViolet' : 'ttConstraintGrad'})`} />
                )}
              </svg>

              {dataset.catalysts.map((cat) => {
                const pinBorder = isViolet ? 'border-[#110D1D]' : 'border-[#1C1916]';
                const pinColor =
                  cat.polarity === 'support'
                    ? `${isViolet ? 'bg-[#6EE7B7]' : 'bg-[#52B788]'} ${pinBorder}`
                    : cat.polarity === 'constraint'
                    ? `${isViolet ? 'bg-[#FCA5A5]' : 'bg-[#D66853]'} ${pinBorder}`
                    : `${isViolet ? 'bg-[#E0BF7A]' : 'bg-[#B8965A]'} ${pinBorder}`;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    data-catalyst-pin="true"
                    title={`${cat.localLabel} · ${cat.label}: ${cat.detail}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      snapToCatalyst(cat);
                    }}
                    style={{ left: `${cat.positionPct}%` }}
                    className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 z-30 p-1.5 group focus:outline-none"
                    aria-label={`Jump to catalyst: ${cat.label}`}
                  >
                    <span
                      className={`block h-2.5 w-2.5 rotate-45 border transition-transform group-hover:scale-125 ${pinColor}`}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* LAYER 3: Dasha Stack Lanes */}
          {layers.dasha && dataset.dashaLanes.length > 0 && (
            <div className="space-y-1.5 pt-2 border-t border-white/8">
              <div className="text-xs font-semibold uppercase tracking-[0.08em] text-[#F4EFE6]/70">
                {isPractitioner ? 'Vimshottari Dasha Stack' : 'Active Dashas'}
              </div>
              {(['MD', 'AD', 'PD'] as const).map((lvl) => {
                const segs = dataset.dashaLanes.filter((d) => d.level === lvl);
                if (segs.length === 0) return null;
                return (
                  <div key={lvl} className="flex items-center gap-2.5">
                    <span className="w-8 text-xs font-semibold text-[#F4EFE6]/75 shrink-0">
                      {lvl}
                    </span>
                    <div className="relative flex-1 h-7 sm:h-8 rounded-lg bg-white/5 overflow-hidden">
                      {segs.map((seg) => {
                        const theme = getPlanetColorTheme(seg.lord);
                        const w = Math.max(1.5, seg.endPct - seg.startPct);
                        return (
                          <div
                            key={seg.id}
                            title={`${lvl} ${seg.lord} (${seg.dateRangeLabel})`}
                            style={{
                              left: `${seg.startPct}%`,
                              width: `${w}%`,
                              backgroundColor: theme.darkBg,
                              borderLeft: `2px solid ${theme.accent}`,
                            }}
                            className="absolute inset-y-0 px-2 flex items-center text-xs sm:text-[13px] font-medium text-[#F4EFE6] truncate"
                          >
                            {w >= 8 ? seg.lord : seg.lord.slice(0, 2)}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* LAYER 4: Transit Ribbons */}
          {layers.transits && dataset.transitRibbons.length > 0 && (
            <div className="space-y-1.5 pt-2 border-t border-white/8">
              <div className="text-xs font-semibold uppercase tracking-[0.08em] text-[#F4EFE6]/70">
                {isPractitioner
                  ? 'Planetary Transits (Sign · Whole-Sign House · ✦ TNI11 Return)'
                  : 'Planetary Sky Positions (✦ Natal Return)'}
              </div>
              {dataset.transitRibbons.map((ribbon) => (
                <div key={ribbon.planet} className="flex items-center gap-2.5">
                  <span className="w-16 sm:w-20 text-xs sm:text-[13px] font-medium text-[#F4EFE6]/85 truncate shrink-0">
                    {ribbon.planet}
                  </span>
                  <div className="relative flex-1 h-7 sm:h-8 rounded-lg bg-white/5 overflow-hidden">
                    {ribbon.segments.map((seg) => {
                      const w = Math.max(1.5, seg.endPct - seg.startPct);
                      const theme = getPlanetColorTheme(ribbon.planet);
                      return (
                        <div
                          key={seg.id}
                          title={`${ribbon.planet} in ${seg.sign} (H${seg.houseFromLagna}${seg.isRetrograde ? ' · Retrograde' : ''}${seg.isSelfTransit ? ' · Natal Return' : ''})`}
                          style={{
                            left: `${seg.startPct}%`,
                            width: `${w}%`,
                            backgroundColor: seg.isSelfTransit
                              ? 'rgba(184, 150, 90, 0.25)'
                              : theme.darkBg,
                            borderRight: '1px solid rgba(255,255,255,0.1)',
                          }}
                          className="absolute inset-y-0 px-2 flex items-center gap-1.5 text-xs sm:text-[13px] font-medium text-[#F4EFE6]/95 truncate"
                        >
                          <span className="truncate">
                            {w >= 12 ? seg.label : seg.sign.slice(0, 3)}
                          </span>
                          {seg.isRetrograde && (
                            <span className="text-[#E07A6B] font-semibold">R</span>
                          )}
                          {seg.isSelfTransit && <span className="text-[#B8965A]">✦</span>}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* LAYER 5: Domain Posture Matrix */}
          {layers.domains && visibleDomainTracks.length > 0 && (
            <div className="space-y-1.5 pt-2 border-t border-white/8">
              <div className="text-xs font-semibold uppercase tracking-[0.08em] text-[#F4EFE6]/70">
                Domain Activation Posture
              </div>
              {visibleDomainTracks.map((dt) => (
                <div key={dt.domainId} className="flex items-center gap-2.5">
                  <span className="w-16 sm:w-20 text-xs sm:text-[13px] font-medium text-[#F4EFE6]/85 truncate shrink-0">
                    {dt.label.split(' ')[0]}
                  </span>
                  <div className="relative flex-1 h-5 sm:h-6 rounded-md bg-white/5 overflow-hidden flex">
                    {dt.segments.map((seg, i) => {
                      const bg =
                        seg.state === 'Core Activated'
                          ? 'rgba(45, 106, 79, 0.72)'
                          : seg.state === 'Contested'
                          ? 'rgba(184, 150, 90, 0.58)'
                          : seg.state === 'Conditional'
                          ? 'rgba(244, 239, 230, 0.22)'
                          : 'rgba(244, 239, 230, 0.06)';
                      return (
                        <div
                          key={`${dt.domainId}-${i}`}
                          style={{
                            width: `${Math.max(0.5, seg.endPct - seg.startPct)}%`,
                            backgroundColor: bg,
                          }}
                          title={`${dt.label}: ${seg.state}`}
                        />
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Time Axis Ticks */}
          <div className="relative h-6 pt-1.5 border-t border-white/10">
            {dataset.axisTicks.map((tick, idx) => {
              const alignClass =
                idx === 0
                  ? 'translate-x-0 text-left'
                  : idx === dataset.axisTicks.length - 1
                  ? '-translate-x-full text-right'
                  : '-translate-x-1/2 text-center';
              return (
                <div
                  key={`${tick.pct}-${idx}`}
                  style={{ left: `${tick.pct}%` }}
                  className={`absolute top-1.5 ${alignClass} text-xs font-medium text-[#F4EFE6]/75 tabular-nums whitespace-nowrap`}
                >
                  {tick.label}
                </div>
              );
            })}
          </div>
        </div>

        {/* Catalyst Quick-Jump Strip */}
        {dataset.catalysts.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-0.5 text-xs">
            <span className="inline-flex items-center gap-1.5 text-[#F4EFE6]/65 shrink-0 font-medium">
              <CalendarClock className="h-3.5 w-3.5 text-[#B8965A]" />
              Key Moments:
            </span>
            {dataset.catalysts.slice(0, 6).map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => snapToCatalyst(cat)}
                className="min-h-[34px] shrink-0 rounded-lg bg-white/[0.07] px-3 py-1.5 text-[#F4EFE6]/90 hover:bg-white/[0.14] transition-colors tabular-nums cursor-pointer"
              >
                <span className="text-[#B8965A] font-medium mr-1.5">{cat.localLabel}</span>
                <span>{cat.label}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default WarmObsidianTimeline;
