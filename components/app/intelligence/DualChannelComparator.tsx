import React from 'react';

export interface DualChannelSupportConstraintProps {
  mode: 'support_constraint';
  title?: string;
  supportLabel?: string;
  supportValue: number; // 0..1 or count scale
  supportSummary?: string;
  constraintLabel?: string;
  constraintValue: number; // 0..1 or count scale
  constraintSummary?: string;
  maxValue?: number;
  prerequisites?: string[];
  isLabMode?: boolean;
}

export interface DualChannelPotencyResidualProps {
  mode: 'potency_residual';
  title?: string;
  originalLabel?: string;
  originalValue: number | null; // 0..1 or null if unquantified categorical baseline
  originalStatusLabel?: string;
  originalSummary?: string;
  residualLabel?: string;
  residualValue: number | null; // 0..1 or null if unquantified categorical residual
  residualStatusLabel?: string;
  residualSummary?: string;
  mechanismType: 'I05_cancellation' | 'I06_independent_compensation' | 'attenuation' | 'none';
  prerequisites?: string[];
  isLabMode?: boolean;
}

export interface DualChannelPoleContrastProps {
  mode: 'pole_contrast';
  title?: string;
  poleALabel?: string;
  poleAValue?: string;
  poleASummary?: string;
  poleBLabel?: string;
  poleBValue?: string;
  poleBSummary?: string;
  classificationLabel?: string;
  prerequisites?: string[];
  isLabMode?: boolean;
}

export type DualChannelComparatorProps =
  | DualChannelSupportConstraintProps
  | DualChannelPotencyResidualProps
  | DualChannelPoleContrastProps;

function pctWidth(val: number, maxVal = 1): number {
  if (!Number.isFinite(val) || maxVal <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((val / maxVal) * 100)));
}

const DualChannelComparator: React.FC<DualChannelComparatorProps> = (props) => {
  if (props.mode === 'pole_contrast') {
    return (
      <div className="rounded-2xl border border-[#DED6C8] bg-[#F7F4EE]/85 p-3.5 space-y-2.5">
        {(props.title || props.classificationLabel) && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            {props.title && <p className="text-xs font-semibold text-[#302E29]">{props.title}</p>}
            <span className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums text-[10.5px] font-medium text-[#716B60]">
              {props.classificationLabel || (props.isLabMode ? 'Frame-Isolated Contrast' : 'Neutral Pole Contrast')}
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div className="rounded-xl border border-[#DED6C8] bg-[#FDFBF7] p-2.5 space-y-1">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="font-semibold text-[#302E29]">
                {props.poleALabel || 'D1 Rashi Pole'}
              </span>
              {props.poleAValue && (
                <span className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums font-semibold text-[#B8965A]">
                  {props.poleAValue}
                </span>
              )}
            </div>
            {props.poleASummary && (
              <p className="text-[11px] text-[#5C5449] leading-snug">{props.poleASummary}</p>
            )}
          </div>

          <div className="rounded-xl border border-[#DED6C8] bg-[#FDFBF7] p-2.5 space-y-1">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="font-semibold text-[#302E29]">
                {props.poleBLabel || 'D9 / D10 Divisional Pole'}
              </span>
              {props.poleBValue && (
                <span className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums font-semibold text-[#5C5449]">
                  {props.poleBValue}
                </span>
              )}
            </div>
            {props.poleBSummary && (
              <p className="text-[11px] text-[#5C5449] leading-snug">{props.poleBSummary}</p>
            )}
          </div>
        </div>

        {props.prerequisites && props.prerequisites.length > 0 && (
          <div className="border-t border-[#DED6C8] pt-2 text-[11px] text-[#716B60]">
            <span className="font-medium text-[#302E29]">Context: </span>
            <span>{props.prerequisites.join(' · ')}</span>
          </div>
        )}
      </div>
    );
  }

  if (props.mode === 'support_constraint') {
    const maxVal = props.maxValue ?? Math.max(1, props.supportValue, props.constraintValue);
    const supPct = pctWidth(props.supportValue, maxVal);
    const conPct = pctWidth(props.constraintValue, maxVal);

    return (
      <div className="rounded-2xl border border-[#DED6C8] bg-[#F7F4EE]/80 p-3.5 space-y-3">
        {props.title && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold text-[#302E29]">{props.title}</p>
            <span className="text-[10px] font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums text-[#716B60]">
              {props.isLabMode ? 'Independent D_S ≠ D_C' : 'Separate channels (not netted)'}
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Supporting Channel */}
          <div className="rounded-xl border border-[#477D64]/25 bg-[#FDFBF7] p-2.5 space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="inline-flex items-center gap-1 font-semibold text-[#477D64]">
                <span aria-hidden="true" className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums">
                  +
                </span>
                <span>{props.supportLabel || (props.isLabMode ? 'Support (D_S)' : 'Supporting Factors')}</span>
              </span>
              <span className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums font-semibold text-[#477D64]">
                {Number.isInteger(props.supportValue)
                  ? props.supportValue
                  : props.supportValue.toFixed(2)}
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-[#477D64]/12 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#477D64] transition-all duration-300"
                style={{ width: `${props.supportValue > 0 ? Math.max(6, supPct) : 0}%` }}
              />
            </div>
            {props.supportSummary && (
              <p className="text-[11px] text-[#716B60] leading-snug">{props.supportSummary}</p>
            )}
          </div>

          {/* Constraining Channel */}
          <div className="rounded-xl border border-[#C47C6E]/35 bg-[#FDFBF7] p-2.5 space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="inline-flex items-center gap-1 font-semibold text-[#A65349]">
                <span aria-hidden="true" className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums">
                  −
                </span>
                <span>{props.constraintLabel || (props.isLabMode ? 'Constraint (D_C)' : 'Constraining Factors')}</span>
              </span>
              <span className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums font-semibold text-[#A65349]">
                {Number.isInteger(props.constraintValue)
                  ? props.constraintValue
                  : props.constraintValue.toFixed(2)}
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-[#C47C6E]/15 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#C47C6E] transition-all duration-300"
                style={{ width: `${props.constraintValue > 0 ? Math.max(6, conPct) : 0}%` }}
              />
            </div>
            {props.constraintSummary && (
              <p className="text-[11px] text-[#716B60] leading-snug">{props.constraintSummary}</p>
            )}
          </div>
        </div>

        {props.prerequisites && props.prerequisites.length > 0 && (
          <div className="border-t border-[#DED6C8] pt-2 text-[11px] text-[#716B60]">
            <span className="font-medium text-[#302E29]">Prerequisites: </span>
            <span>{props.prerequisites.join(' · ')}</span>
          </div>
        )}
      </div>
    );
  }

  const origHasNum = props.originalValue !== null && Number.isFinite(props.originalValue);
  const resHasNum = props.residualValue !== null && Number.isFinite(props.residualValue);
  const origPct = origHasNum ? pctWidth(Number(props.originalValue), 1) : 0;
  const resPct = resHasNum ? pctWidth(Number(props.residualValue), 1) : 0;
  const mechanismTag =
    props.mechanismType === 'I05_cancellation'
      ? {
          glyph: '✓',
          label: props.isLabMode ? 'I05 Qualified Cancellation' : 'Qualified Cancellation',
          tone: 'text-[#477D64] bg-[#477D64]/10 border-[#477D64]/30',
        }
      : props.mechanismType === 'I06_independent_compensation'
      ? {
          glyph: '◐',
          label: props.isLabMode ? 'I06 Independent Compensation' : 'Independent Benefic Support',
          tone: 'text-[#7A5E21] bg-[#B99A53]/12 border-[#B99A53]/35',
        }
      : props.mechanismType === 'attenuation'
      ? {
          glyph: '~',
          label: 'Attenuation Applied',
          tone: 'text-[#718B9B] bg-[#718B9B]/10 border-[#718B9B]/30',
        }
      : {
          glyph: '◆',
          label: 'Baseline Unmodified',
          tone: 'text-[#716B60] bg-[#EBE5DA]/70 border-[#DED6C8]',
        };

  return (
    <div className="rounded-2xl border border-[#DED6C8] bg-[#F7F4EE]/80 p-3.5 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {props.title && <p className="text-xs font-semibold text-[#302E29]">{props.title}</p>}
        <span
          className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-medium ${mechanismTag.tone}`}
        >
          <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif]">{mechanismTag.glyph}</span>
          <span>{mechanismTag.label}</span>
        </span>
      </div>

      <div className="space-y-2">
        <div>
          <div className="flex items-center justify-between gap-2 text-[11px] text-[#716B60]">
            <span>{props.originalLabel || 'Original Baseline Potency (Preserved)'}</span>
            <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums capitalize">
              {origHasNum ? `${Math.round(origPct)}%` : props.originalStatusLabel || 'Categorical'}
            </span>
          </div>
          {origHasNum ? (
            <div className="mt-1 h-2.5 w-full rounded-full border border-dashed border-[#C47C6E]/60 bg-transparent p-0.5">
              <div
                className="h-full rounded-full border border-[#A65349]/55 bg-transparent"
                style={{ width: `${Math.max(4, origPct)}%` }}
              />
            </div>
          ) : (
            <div className="mt-1 h-2 w-full rounded-full border border-dashed border-[#C9C3B8] bg-[#302E29]/[0.03]" />
          )}
          {props.originalSummary && (
            <p className="mt-1 text-[11px] text-[#716B60]">{props.originalSummary}</p>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between gap-2 text-[11px] text-[#302E29] font-medium">
            <span>{props.residualLabel || 'Residual Condition'}</span>
            <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums capitalize">
              {resHasNum ? `${Math.round(resPct)}%` : props.residualStatusLabel || 'Categorical'}
            </span>
          </div>
          {resHasNum ? (
            <div className="mt-1 h-2.5 w-full rounded-full bg-[#DED6C8]/75 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  props.mechanismType === 'I05_cancellation'
                    ? 'bg-[#477D64]'
                    : props.mechanismType === 'I06_independent_compensation'
                    ? 'bg-[#B99A53]'
                    : 'bg-[#C47C6E]'
                }`}
                style={{ width: `${Math.max(4, resPct)}%` }}
              />
            </div>
          ) : (
            <div className="mt-1 h-2 w-full rounded-full bg-[#DED6C8]/75 overflow-hidden">
              <div
                className={`h-full w-full opacity-55 ${
                  props.mechanismType === 'I05_cancellation'
                    ? 'bg-[#477D64]'
                    : props.mechanismType === 'I06_independent_compensation'
                    ? 'bg-[#B99A53]'
                    : 'bg-[#C47C6E]'
                }`}
              />
            </div>
          )}
          {props.residualSummary && (
            <p className="mt-1 text-[11px] text-[#716B60]">{props.residualSummary}</p>
          )}
        </div>
      </div>

      {props.prerequisites && props.prerequisites.length > 0 && (
        <div className="border-t border-[#DED6C8] pt-2 text-[11px] text-[#716B60]">
          <span className="font-medium text-[#302E29]">Prerequisites: </span>
          <span>{props.prerequisites.join(' · ')}</span>
        </div>
      )}
    </div>
  );
};

export default DualChannelComparator;
