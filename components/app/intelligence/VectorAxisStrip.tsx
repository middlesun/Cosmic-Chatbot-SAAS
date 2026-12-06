import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import Tooltip from '../Tooltip';
import AvailabilityStateBadge from './AvailabilityStateBadge';
import {
  ALL_CANONICAL_AXIS_LABELS,
  normalizeCanonicalAxisId,
  resolveCanonicalAxisLabel,
} from './canonicalAxes';
import { formatTrustCeiling, humanizeCopyText } from './humanizeIntelligence';

export interface VectorAxisItem {
  id: string;
  label: string;
  value: number | null;
  displayValue?: string | null;
  aggregationMethodId?: string;
  state?: 'measured' | 'provisional' | 'missing' | 'not_applicable';
  trustCeiling?: string;
  detail?: string;
  entityRef?: string;
  polarity?: 'support' | 'constraint' | 'neutral' | 'structural';
}

export interface VectorAxisStripProps {
  title?: string;
  subtitle?: string;
  axes: VectorAxisItem[];
  onSelectAxis?: (axis: VectorAxisItem) => void;
  compact?: boolean;
  segmented?: boolean;
  isLabMode?: boolean;
}

function clamp01(val: number): number {
  if (!Number.isFinite(val)) return 0;
  return Math.max(0, Math.min(1, val));
}

function resolveHumanAxisName(axis: VectorAxisItem): string {
  const normId = normalizeCanonicalAxisId(axis.id);
  const byId = ALL_CANONICAL_AXIS_LABELS[normId];
  if (byId) return byId;
  const raw = axis.label || axis.id;
  if (ALL_CANONICAL_AXIS_LABELS[raw]) return ALL_CANONICAL_AXIS_LABELS[raw];
  return resolveCanonicalAxisLabel(normId, raw);
}

const VectorAxisStrip: React.FC<VectorAxisStripProps> = ({
  title,
  subtitle,
  axes,
  onSelectAxis,
  compact = false,
  segmented = true,
  isLabMode = false,
}) => {
  const effectiveSubtitle =
    subtitle !== undefined
      ? humanizeCopyText(subtitle, isLabMode)
      : isLabMode
      ? 'Unaveraged dimensions preserved independently · Non-collapsed'
      : 'Each dimension shown separately without averaging';
  if (axes.length === 0) {
    return (
      <div className="rounded-2xl border border-[#DED6C8] bg-[#F7F4EE] px-4 py-3 text-xs text-[#716B60]">
        No multidimensional vector axes available for this entity.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {(title || effectiveSubtitle) && (
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          {title && (
            <p className="ci-display text-[15px] font-semibold text-[#302E29]">
              {title}
            </p>
          )}
          {effectiveSubtitle && (
            <p className="text-[11px] text-[#716B60]">{effectiveSubtitle}</p>
          )}
        </div>
      )}

      <div
        className={`grid gap-2.5 ${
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
          const activeSegments = hasNumeric ? Math.max(1, Math.round(normalized * 5)) : 0;

          const barColor = isMissing
            ? 'bg-[#D6CEC2]'
            : isEvaluatedNonScalar
            ? isProvisional
              ? 'bg-[#B8965A]'
              : 'bg-[#5D3A58]/70'
            : axis.polarity === 'constraint'
            ? normalized >= 0.55
              ? 'bg-[#9E4438]'
              : normalized >= 0.35
              ? 'bg-[#B8965A]'
              : 'bg-[#2D6A4F]'
            : isProvisional
            ? 'bg-[#B8965A]'
            : normalized >= 0.7
            ? 'bg-[#2D6A4F]'
            : normalized >= 0.45
            ? 'bg-[#5E8D74]'
            : 'bg-[#9E4438]';

          const valueColor = isMissing
            ? 'text-[#8B8275]'
            : isProvisional
            ? 'text-[#8B6D34]'
            : axis.polarity === 'constraint'
            ? normalized >= 0.55
              ? 'text-[#9E4438]'
              : normalized < 0.35
              ? 'text-[#2D6A4F]'
              : 'text-[#8B6D34]'
            : normalized >= 0.7
            ? 'text-[#2D6A4F]'
            : normalized < 0.4
            ? 'text-[#9E4438]'
            : 'text-[#3D3830]';

          const humanName = resolveHumanAxisName(axis);
          const cleanDetail = axis.detail ? humanizeCopyText(axis.detail, isLabMode) : '';
          const tip = cleanDetail
            ? isLabMode
              ? `${axis.id} · ${humanName}: ${cleanDetail}`
              : `${humanName}: ${cleanDetail}`
            : `${isLabMode ? `${axis.id} · ` : ''}${humanName} (${
                isMissing
                  ? axis.state === 'not_applicable'
                    ? 'Not Applicable'
                    : 'Blocked / Missing'
                  : isEvaluatedNonScalar
                  ? axis.displayValue || (isLabMode ? 'Non-scalar A08 vector' : 'Multi-axis profile')
                  : `${normalized.toFixed(2)} / 1.00 (${pct}%)`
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
                          'repeating-linear-gradient(-45deg, rgba(48,46,41,0.04) 0px, rgba(48,46,41,0.04) 4px, transparent 4px, transparent 8px)',
                      }
                    : undefined
                }
                className={`group w-full min-h-[44px] rounded-2xl border p-3.5 text-left transition-colors ${
                  isMissing
                    ? 'border-[#3D3830]/15 bg-[#F1ECE3]/70'
                    : axis.polarity === 'constraint' && normalized >= 0.55
                    ? 'border-[#9E4438]/30 bg-[rgba(158,68,56,0.06)] hover:border-[#9E4438]/55'
                    : 'border-[#3D3830]/12 bg-[#F7F4EE]/85 hover:border-[#B8965A] hover:bg-[#FDFBF7]'
                } ${onSelectAxis ? 'cursor-pointer' : 'cursor-default'}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-[12px] font-semibold text-[#3D3830] leading-snug break-words">
                      {humanName}
                    </p>
                    {(isLabMode || axis.polarity === 'constraint') && (
                      <p className="ci-num tabular-nums text-[9.5px] text-[#8B8275] mt-0.5">
                        {isLabMode ? axis.id : ''}
                        {isLabMode && axis.polarity === 'constraint' ? ' · ' : ''}
                        {axis.polarity === 'constraint' ? (
                          <span className="text-[#9E4438]">Constraint Load</span>
                        ) : null}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <span
                      className={`ci-num tabular-nums text-[12.5px] font-semibold ${valueColor} text-right leading-tight`}
                    >
                      {isMissing
                        ? axis.state === 'not_applicable'
                          ? '—'
                          : '∅'
                        : hasNumeric
                        ? normalized.toFixed(2)
                        : axis.displayValue || (isLabMode ? 'A08' : 'Evaluated')}
                    </span>
                    {onSelectAxis && (
                      <ArrowUpRight className="h-3 w-3 text-[#B8965A] opacity-60 group-hover:opacity-100 shrink-0" />
                    )}
                  </div>
                </div>

                {/* Segmented + Proportional Bar Visualization */}
                {segmented && hasNumeric ? (
                  <div className="mt-2.5 grid grid-cols-5 gap-1" aria-hidden="true">
                    {[1, 2, 3, 4, 5].map((step) => (
                      <div
                        key={step}
                        className={`h-2 rounded-full transition-colors ${
                          step <= activeSegments ? barColor : 'bg-[#ECE5D9]'
                        }`}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="mt-2.5 h-2 w-full rounded-full bg-[#ECE5D9] overflow-hidden">
                    {hasNumeric && (
                      <div
                        className={`h-full rounded-full transition-[width] duration-300 ${barColor}`}
                        style={{ width: `${Math.max(4, pct)}%` }}
                      />
                    )}
                    {isEvaluatedNonScalar && (
                      <div className={`h-full w-full rounded-full ${barColor}`} />
                    )}
                  </div>
                )}

                <div className="mt-2 flex items-center justify-between gap-1.5 text-[10.5px]">
                  {axis.state === 'not_applicable' ? (
                    <AvailabilityStateBadge state="not_applicable" compact />
                  ) : isMissing ? (
                    <AvailabilityStateBadge state="missing_input" compact />
                  ) : isProvisional ? (
                    <AvailabilityStateBadge
                      state="provisional"
                      label={
                        isEvaluatedNonScalar
                          ? isLabMode
                            ? 'Provisional · A08'
                            : 'Provisional · Multi-Axis'
                          : 'Provisional'
                      }
                      compact
                    />
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[#2D6A4F] font-medium">
                      <span className="ci-num">✓</span>
                      <span>
                        {isEvaluatedNonScalar
                          ? isLabMode
                            ? 'Vector · A08'
                            : 'Multi-Axis'
                          : isLabMode
                          ? 'Measured'
                          : 'Calculated'}
                      </span>
                    </span>
                  )}

                  {axis.trustCeiling && (
                    <span className="ci-num text-[10px] text-[#8B8275] truncate max-w-[85px]">
                      {formatTrustCeiling(axis.trustCeiling, isLabMode)}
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
