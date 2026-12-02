import React from 'react';
import Tooltip from '../Tooltip';

export interface VectorAxisItem {
  id: string;
  label: string;
  value: number | null;
  displayValue?: string | null;
  aggregationMethodId?: string;
  state?: 'measured' | 'provisional' | 'missing' | 'not_applicable';
  trustCeiling?: string;
  detail?: string;
}

export interface VectorAxisStripProps {
  title?: string;
  subtitle?: string;
  axes: VectorAxisItem[];
  onSelectAxis?: (axis: VectorAxisItem) => void;
  compact?: boolean;
}

function clamp01(val: number): number {
  if (!Number.isFinite(val)) return 0;
  return Math.max(0, Math.min(1, val));
}

function humanizeAxisLabel(raw: string): string {
  return raw.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

const VectorAxisStrip: React.FC<VectorAxisStripProps> = ({
  title,
  subtitle = 'Multidimensional axes preserved unaveraged (no composite collapse)',
  axes,
  onSelectAxis,
  compact = false,
}) => {
  if (axes.length === 0) {
    return (
      <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] px-4 py-3 text-xs text-[#8B8275]">
        No multidimensional vector axes available for this entity.
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {(title || subtitle) && (
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          {title && (
            <p className="text-xs font-medium text-[#3D3830]">{title}</p>
          )}
          {subtitle && (
            <p className="text-[11px] text-[#8B8275]">{subtitle}</p>
          )}
        </div>
      )}

      <div
        className={`grid gap-2 ${
          compact
            ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-5'
            : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
        }`}
      >
        {axes.map((axis) => {
          const hasNumeric = axis.value !== null && Number.isFinite(axis.value);
          const isExplicitUnavailable =
            axis.state === 'missing' || axis.state === 'not_applicable';
          const isEvaluatedNonScalar =
            !hasNumeric &&
            !isExplicitUnavailable &&
            (Boolean(axis.displayValue) || axis.state === 'measured' || axis.state === 'provisional');
          const isMissing = !hasNumeric && !isEvaluatedNonScalar;

          const isProvisional =
            axis.state === 'provisional' ||
            String(axis.trustCeiling || '').toLowerCase() === 'provisional';
          const normalized = hasNumeric ? clamp01(Number(axis.value)) : 0;
          const pct = Math.round(normalized * 100);

          const barColor = isMissing
            ? 'bg-[#8B8275]/40'
            : isEvaluatedNonScalar
            ? isProvisional
              ? 'bg-[#B8965A]/70'
              : 'bg-[#4A453D]/45'
            : isProvisional
            ? 'bg-[#B8965A]'
            : normalized >= 0.65
            ? 'bg-[#2D6A4F]'
            : normalized < 0.4
            ? 'bg-[#7A3E36]'
            : 'bg-[#4A453D]';

          const tip = axis.detail
            ? `${axis.id}: ${axis.detail}`
            : `${axis.id} · ${humanizeAxisLabel(axis.label)} (${
                isMissing
                  ? axis.state === 'not_applicable'
                    ? 'Not Applicable'
                    : 'Blocked / Missing'
                  : isEvaluatedNonScalar
                  ? axis.displayValue || 'Non-scalar A08 vector'
                  : `${normalized.toFixed(2)} / 1.00`
              })`;

          return (
            <Tooltip key={axis.id} content={tip} placement="top" className="w-full">
              <button
                type="button"
                onClick={() => onSelectAxis?.(axis)}
                style={
                  isMissing
                    ? {
                        backgroundImage:
                          'repeating-linear-gradient(-45deg, rgba(61,56,48,0.05) 0px, rgba(61,56,48,0.05) 4px, transparent 4px, transparent 8px)',
                      }
                    : undefined
                }
                className={`w-full rounded-xl border p-2.5 text-left transition-colors ${
                  isMissing
                    ? 'border-[#3D3830]/15 bg-[#EAE3D7]/60'
                    : 'border-[#3D3830]/12 bg-[#FAF7F2] hover:border-[#3D3830]/30'
                } ${onSelectAxis ? 'cursor-pointer' : 'cursor-default'}`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-['JetBrains_Mono',monospace] font-medium text-[#8B7355] truncate">
                    {axis.id}
                  </span>
                  <span className="font-['JetBrains_Mono',monospace] tabular-nums font-medium text-[#3D3830] shrink-0 max-w-[115px] truncate">
                    {isMissing
                      ? axis.state === 'not_applicable'
                        ? '—'
                        : '∅'
                      : hasNumeric
                      ? normalized.toFixed(2)
                      : axis.displayValue || 'A08'}
                  </span>
                </div>

                <p className="mt-0.5 text-[11px] font-medium text-[#5C5449] truncate">
                  {humanizeAxisLabel(axis.label)}
                </p>

                <div className="mt-2 h-1.5 w-full rounded-full bg-[#3D3830]/10 overflow-hidden">
                  {hasNumeric && (
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                      style={{ width: `${Math.max(4, pct)}%` }}
                    />
                  )}
                  {isEvaluatedNonScalar && (
                    <div className={`h-full w-full rounded-full ${barColor}`} />
                  )}
                </div>

                <div className="mt-1 flex items-center justify-between text-[10px] text-[#8B8275]">
                  <span>
                    {axis.state === 'not_applicable'
                      ? '— N/A'
                      : isMissing
                      ? '∅ Missing'
                      : isEvaluatedNonScalar
                      ? isProvisional
                        ? '~ Provisional · A08'
                        : '✓ Vector · A08'
                      : isProvisional
                      ? '~ Provisional'
                      : '✓ Measured'}
                  </span>
                  {axis.trustCeiling && (
                    <span className="font-['JetBrains_Mono',monospace] truncate max-w-[90px]">
                      {axis.trustCeiling}
                    </span>
                  )}
                </div>
              </button>
            </Tooltip>
          );
        })}
      </div>
    </div>
  );
};

export default VectorAxisStrip;
