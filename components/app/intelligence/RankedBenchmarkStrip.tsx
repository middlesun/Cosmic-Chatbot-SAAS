import React from 'react';
import { ArrowUpRight, Pin } from 'lucide-react';
import Tooltip from '../Tooltip';
import AvailabilityStateBadge from './AvailabilityStateBadge';
import { useContainerBreakpoint } from './ui/useContainerBreakpoint';

export interface RankedBenchmarkItem {
  id: string;
  entityRef: string;
  label: string;
  shortLabel?: string;
  subtitle?: string;
  value: number;
  formattedValue: string;
  secondaryMetric?: string;
  statusNote?: string;
  polarity?: 'support' | 'mixed' | 'constraint' | 'neutral';
}

export interface RankedExcludedItem {
  id: string;
  entityRef: string;
  label: string;
  reason: string;
}

export interface RankedBenchmarkStripProps {
  title?: string;
  subtitle?: string;
  items: RankedBenchmarkItem[];
  threshold?: {
    value: number;
    label: string;
  };
  maxScale?: number;
  excludedItems?: RankedExcludedItem[];
  excludedLabel?: string;
  comparedEntityRefs?: string[];
  onToggleCompare?: (entityRef: string) => void;
  onInspectEntity?: (entityRef: string) => void;
  headerAction?: React.ReactNode;
}

const POLARITY_FILL: Record<NonNullable<RankedBenchmarkItem['polarity']>, string> = {
  support: 'bg-[#2D6A4F]',
  mixed: 'bg-[#B8965A]',
  constraint: 'bg-[#9E4438]',
  neutral: 'bg-[#5C5449]',
};

const POLARITY_TEXT: Record<NonNullable<RankedBenchmarkItem['polarity']>, string> = {
  support: 'text-[#2D6A4F]',
  mixed: 'text-[#8B6D34]',
  constraint: 'text-[#9E4438]',
  neutral: 'text-[#3D3830]',
};

const RankedBenchmarkStrip: React.FC<RankedBenchmarkStripProps> = ({
  title,
  subtitle,
  items,
  threshold,
  maxScale,
  excludedItems = [],
  excludedLabel = 'Not Applicable (Shadow Node)',
  comparedEntityRefs = [],
  onToggleCompare,
  onInspectEntity,
  headerAction,
}) => {
  const { ref: containerRef, isNarrowOrBelow } = useContainerBreakpoint<HTMLDivElement>();

  const effectiveMax = React.useMemo(() => {
    if (typeof maxScale === 'number' && maxScale > 0) return maxScale;
    const itemMax = items.reduce(
      (m, it) => (Number.isFinite(it.value) ? Math.max(m, it.value) : m),
      0
    );
    const thVal = threshold?.value ?? 0;
    return Math.max(itemMax * 1.1, thVal * 1.25, 1);
  }, [items, maxScale, threshold?.value]);

  const thresholdPct =
    threshold && effectiveMax > 0
      ? Math.max(4, Math.min(96, (threshold.value / effectiveMax) * 100))
      : null;

  return (
    <div ref={containerRef} className="space-y-2.5 min-w-0">
      {(title || subtitle || headerAction) && (
        <div className="ci-cq-split-header border-b border-[#3D3830]/[0.12] pb-2" data-align="end">
          <div className="ci-cq-split-header-main min-w-0">
            {title && (
              <h3 className="ci-display text-[17px] font-semibold tracking-tight text-[#3D3830]">
                {title}
              </h3>
            )}
            {subtitle && (
              <p className="text-[11.5px] text-[#5C5449]">{subtitle}</p>
            )}
          </div>
          <div className="ci-cq-split-header-actions flex flex-wrap items-center gap-3">
            {threshold && (
              <span className="inline-flex items-center gap-1.5 ci-num tabular-nums text-[10.5px] text-[#5C5449]">
                <span className="inline-block h-3 w-px border-l border-dashed border-[#3D3830]" />
                {threshold.label}
              </span>
            )}
            {headerAction}
          </div>
        </div>
      )}

      {items.length === 0 ? (
        <div className="border-b border-[#DED6C8] py-4 text-xs text-[#716B60]">
          No scalar benchmark rows available for this view.
        </div>
      ) : (
        <div className="divide-y divide-[#DED6C8] border-b border-[#DED6C8]">
          {items.map((item, idx) => {
            const pct =
              effectiveMax > 0
                ? Math.max(2, Math.min(100, (Math.max(0, item.value) / effectiveMax) * 100))
                : 0;
            const polarity =
              item.polarity ||
              (threshold
                ? item.value >= threshold.value
                  ? 'support'
                  : item.value >= threshold.value * 0.85
                  ? 'mixed'
                  : 'constraint'
                : 'neutral');
            const isPinned = comparedEntityRefs.includes(item.entityRef);

            return (
              <div
                key={item.id}
                className={`group grid items-center py-3 px-2 transition-colors min-h-[48px] min-w-0 ${
                  isNarrowOrBelow
                    ? 'grid-cols-[minmax(0,1fr)_auto] gap-x-2.5 gap-y-1.5'
                    : 'grid-cols-[minmax(120px,34%)_minmax(0,1fr)_auto] gap-3'
                } ${isPinned ? 'bg-[#EBE5DA]/55' : 'hover:bg-[#F7F4EE]'}`}
              >
                {/* Rank + Entity Name */}
                <button
                  type="button"
                  onClick={() => onInspectEntity?.(item.entityRef)}
                  disabled={!onInspectEntity}
                  className={`flex items-center gap-2.5 min-w-0 text-left ${
                    onInspectEntity ? 'cursor-pointer' : 'cursor-default'
                  }`}
                >
                  <span className="ci-num tabular-nums text-xs font-semibold text-[#8B8275] w-5 shrink-0">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-[14px] font-bold text-[#3D3830] group-hover:text-[#B8965A] truncate">
                        {item.label}
                      </span>
                      {onInspectEntity && (
                        <ArrowUpRight className="w-3.5 h-3.5 text-[#8B8275] opacity-0 group-hover:opacity-100 shrink-0 transition-opacity" />
                      )}
                    </div>
                    {item.subtitle && (
                      <p className="text-[12px] text-[#5C5449] truncate leading-tight">
                        {item.subtitle}
                      </p>
                    )}
                  </div>
                </button>

                {/* Horizontal Bar + Threshold Marker */}
                <div
                  className={`relative min-w-0 flex items-center cursor-pointer ${
                    isNarrowOrBelow ? 'col-span-2 order-3 h-5 pl-7' : 'h-7'
                  }`}
                  onClick={() => onInspectEntity?.(item.entityRef)}
                >
                  <div className="relative w-full h-2.5 rounded-full bg-[#ECE5D9] overflow-visible">
                    <div
                      className={`h-full rounded-full transition-[width] duration-300 ${POLARITY_FILL[polarity]}`}
                      style={{ width: `${pct.toFixed(1)}%` }}
                    />
                    {thresholdPct !== null && (
                      <div
                        className="absolute -top-2 -bottom-2 -translate-x-1/2 flex items-center justify-center"
                        style={{ left: `${thresholdPct.toFixed(1)}%` }}
                      >
                        <Tooltip
                          content={threshold?.label}
                          placement="top"
                          className="h-full px-1 items-center cursor-help"
                        >
                          <span className="block h-full w-[2px] bg-[#3D3830]/80 shadow-sm" />
                        </Tooltip>
                      </div>
                    )}
                  </div>
                </div>

                {/* Right-Aligned Tabular Values + Compare Pin */}
                <div
                  className={`flex items-center gap-2 shrink-0 ${
                    isNarrowOrBelow ? 'order-2' : ''
                  }`}
                >
                  <div className="text-right">
                    <div
                      className={`ci-num tabular-nums font-bold leading-tight ${
                        isNarrowOrBelow ? 'text-[15px]' : 'text-lg'
                      } ${POLARITY_TEXT[polarity]}`}
                    >
                      {item.formattedValue}
                    </div>
                    {item.secondaryMetric && (
                      <div className="ci-num tabular-nums text-[11px] font-semibold text-[#5C5449] leading-tight mt-0.5">
                        {item.secondaryMetric}
                      </div>
                    )}
                  </div>

                  {onToggleCompare && (
                    <Tooltip
                      content={isPinned ? 'Pinned to compare' : 'Pin to compare'}
                      placement="top"
                    >
                      <button
                        type="button"
                        onClick={() => onToggleCompare(item.entityRef)}
                        aria-label={
                          isPinned
                            ? `Remove ${item.label} from comparison`
                            : `Pin ${item.label} to compare`
                        }
                        className={`min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-xl border font-semibold transition-colors cursor-pointer ${
                          isPinned
                            ? 'bg-[#25221E] border-[#25221E] text-[#FAF7F2]'
                            : 'bg-transparent border-[#3D3830]/15 text-[#5C5449] hover:border-[#B8965A] hover:text-[#3D3830]'
                        }`}
                      >
                        <Pin className="w-3.5 h-3.5" />
                      </button>
                    </Tooltip>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Dedicated Shadow Node / Not Applicable Footer Tray */}
      {excludedItems.length > 0 && (
        <div className="rounded-xl border border-[#3D3830]/[0.12] bg-[#F1ECE3]/65 px-3 py-2.5 space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <AvailabilityStateBadge state="not_applicable" label={excludedLabel} compact />
            <span className="ci-num tabular-nums text-[10px] text-[#8B8275]">
              Explicit null · Never coerced to 0
            </span>
          </div>
          <div className="divide-y divide-[#3D3830]/10">
            {excludedItems.map((ex) => (
              <div
                key={ex.id}
                className="flex flex-wrap items-center justify-between gap-2 py-1.5 text-xs"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <button
                    type="button"
                    onClick={() => onInspectEntity?.(ex.entityRef)}
                    disabled={!onInspectEntity}
                    className={`font-bold text-[#3D3830] ${
                      onInspectEntity
                        ? 'hover:text-[#B8965A] underline decoration-[#3D3830]/20 underline-offset-4 cursor-pointer'
                        : ''
                    }`}
                  >
                    {ex.label}
                  </button>
                  <span className="text-[11px] text-[#5C5449]">{ex.reason}</span>
                </div>
                <span className="ci-num tabular-nums text-[11px] text-[#8B8275]">
                  N/A
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default RankedBenchmarkStrip;
