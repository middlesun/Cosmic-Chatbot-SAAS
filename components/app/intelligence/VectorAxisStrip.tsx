import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import Tooltip from '../Tooltip';
import AvailabilityStateBadge from './AvailabilityStateBadge';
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

const HUMAN_AXIS_NAMES: Record<string, string> = {
  'PH-D01': 'Intrinsic Capacity',
  'PH-D02': 'Positional Integrity',
  'PH-D03': 'Operating Condition',
  'PH-D04': 'Dependency Integrity',
  'PH-D05': 'Divisional Support',
  'AH-D01': 'Lagna Sign Purity',
  'AH-D02': 'Lagnesh Condition',
  'AH-D03': 'Angular Strength',
  'AH-D04': 'Benefic Protection',
  'AH-D05': 'Affliction Exposure',
  'AH-D06': 'Nakshatra Stability',
  'AH-D07': 'Navamsa Congruence',
  'AH-D08': 'Boundary Margin',
};

function clamp01(val: number): number {
  if (!Number.isFinite(val)) return 0;
  return Math.max(0, Math.min(1, val));
}

function resolveHumanAxisName(axis: VectorAxisItem): string {
  const byId = HUMAN_AXIS_NAMES[axis.id];
  if (byId) return byId;
  const raw = axis.label || axis.id;
  if (HUMAN_AXIS_NAMES[raw]) return HUMAN_AXIS_NAMES[raw];
  return raw.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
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
            ? 'bg-[#C9C3B8]'
            : isEvaluatedNonScalar
            ? isProvisional
              ? 'bg-[#B99A53]'
              : 'bg-[#8D829F]'
            : axis.polarity === 'constraint'
            ? normalized >= 0.55
              ? 'bg-[#A65349]'
              : normalized >= 0.35
              ? 'bg-[#C47C6E]'
              : 'bg-[#477D64]'
            : isProvisional
            ? 'bg-[#B99A53]'
            : normalized >= 0.7
            ? 'bg-[#477D64]'
            : normalized >= 0.45
            ? 'bg-[#82A58A]'
            : 'bg-[#C47C6E]';

          const valueColor = isMissing
            ? 'text-[#716B60]'
            : isProvisional
            ? 'text-[#7A5E21]'
            : axis.polarity === 'constraint'
            ? normalized >= 0.55
              ? 'text-[#A65349]'
              : normalized < 0.35
              ? 'text-[#477D64]'
              : 'text-[#7A5E21]'
            : normalized >= 0.7
            ? 'text-[#477D64]'
            : normalized < 0.4
            ? 'text-[#A65349]'
            : 'text-[#302E29]';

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
                className={`group w-full min-h-[44px] rounded-2xl border p-3 text-left transition-colors ${
                  isMissing
                    ? 'border-[#C9C3B8] bg-[#EBE5DA]/55'
                    : axis.polarity === 'constraint' && normalized >= 0.55
                    ? 'border-[#A65349]/40 bg-[#A65349]/[0.04] hover:border-[#A65349]'
                    : 'border-[#DED6C8] bg-[#F7F4EE]/75 hover:border-[#A68B5E] hover:bg-[#FDFBF7]'
                } ${onSelectAxis ? 'cursor-pointer' : 'cursor-default'}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-[12px] font-semibold text-[#302E29] leading-snug break-words">
                      {humanName}
                    </p>
                    {(isLabMode || axis.polarity === 'constraint') && (
                      <p className="font-['JetBrains_Mono',monospace] text-[9.5px] text-[#716B60] mt-0.5">
                        {isLabMode ? axis.id : ''}
                        {isLabMode && axis.polarity === 'constraint' ? ' · ' : ''}
                        {axis.polarity === 'constraint' ? (
                          <span className="text-[#A65349]">Constraint Load</span>
                        ) : null}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <span
                      className={`font-['JetBrains_Mono',monospace] tabular-nums text-[12.5px] font-semibold ${valueColor} text-right leading-tight`}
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
                      <ArrowUpRight className="h-3 w-3 text-[#A68B5E] opacity-55 group-hover:opacity-100 shrink-0" />
                    )}
                  </div>
                </div>

                {/* Segmented + Proportional Bar Visualization */}
                {segmented && hasNumeric ? (
                  <div className="mt-2.5 grid grid-cols-5 gap-1" aria-hidden="true">
                    {[1, 2, 3, 4, 5].map((step) => (
                      <div
                        key={step}
                        className={`h-1.5 rounded-full transition-colors ${
                          step <= activeSegments ? barColor : 'bg-[#DED6C8]/80'
                        }`}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="mt-2.5 h-1.5 w-full rounded-full bg-[#DED6C8]/80 overflow-hidden">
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
                    <span className="inline-flex items-center gap-1 text-[#477D64] font-medium">
                      <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif]">✓</span>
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
                    <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[10px] text-[#716B60] truncate max-w-[85px]">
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
