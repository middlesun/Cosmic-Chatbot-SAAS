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
      <div className="min-w-0 rounded-2xl border border-[#3D3830]/[0.12] bg-[#F7F4EE]/85 p-4 space-y-2.5">
        {(props.title || props.classificationLabel) && (
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
            {props.title && <p className="text-xs font-semibold text-[#3D3830]">{props.title}</p>}
            <span className="ci-num tabular-nums text-[10.5px] font-medium text-[#8B8275]">
              {props.classificationLabel || (props.isLabMode ? 'Frame-Isolated Contrast' : 'Neutral Pole Contrast')}
            </span>
          </div>
        )}

        <div className="ci-cq-grid-2 gap-3">
          <div className="min-w-0 rounded-xl border border-[#3D3830]/[0.12] bg-[#FDFBF7] p-3 space-y-1">
            <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-[11px]">
              <span className="font-semibold text-[#3D3830]">
                {props.poleALabel || 'D1 Rashi Pole'}
              </span>
              {props.poleAValue && (
                <span className="ci-num tabular-nums font-semibold text-[#8B6D34]">
                  {props.poleAValue}
                </span>
              )}
            </div>
            {props.poleASummary && (
              <p className="text-[11px] text-[#5C5449] leading-snug">{props.poleASummary}</p>
            )}
          </div>

          <div className="min-w-0 rounded-xl border border-[#3D3830]/[0.12] bg-[#FDFBF7] p-3 space-y-1">
            <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-[11px]">
              <span className="font-semibold text-[#3D3830]">
                {props.poleBLabel || 'D9 / D10 Divisional Pole'}
              </span>
              {props.poleBValue && (
                <span className="ci-num tabular-nums font-semibold text-[#5C5449]">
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
          <div className="border-t border-[#3D3830]/10 pt-2 text-[11px] text-[#5C5449]">
            <span className="font-medium text-[#3D3830]">Context: </span>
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
      <div className="min-w-0 rounded-2xl border border-[#3D3830]/[0.12] bg-[#F7F4EE]/85 p-4 space-y-3">
        {props.title && (
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
            <p className="text-xs font-semibold text-[#3D3830]">{props.title}</p>
            <span className="text-[10px] ci-num tabular-nums text-[#8B8275]">
              {props.isLabMode ? 'Independent D_S ≠ D_C' : 'Separate channels (not netted)'}
            </span>
          </div>
        )}

        <div className="ci-cq-grid-2 gap-3 items-stretch">
          {/* Supporting Channel */}
          <div className="min-w-0 flex flex-col rounded-xl border border-[#2D6A4F]/[0.22] bg-[#FDFBF7] p-3 gap-2 overflow-hidden">
            <div className="flex items-start justify-between gap-2 text-[11px] min-w-0">
              <span className="inline-flex items-start gap-1 font-semibold text-[#2D6A4F] min-w-0">
                <span aria-hidden="true" className="ci-num tabular-nums shrink-0">
                  +
                </span>
                <span className="leading-tight break-words">
                  {props.supportLabel || (props.isLabMode ? 'Support (D_S)' : 'Supporting Factors')}
                </span>
              </span>
              <span className="ci-num tabular-nums font-semibold text-[#2D6A4F] shrink-0">
                {Number.isInteger(props.supportValue)
                  ? props.supportValue
                  : props.supportValue.toFixed(2)}
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-[#ECE5D9] overflow-hidden shrink-0">
              <div
                className="h-full rounded-full bg-[#2D6A4F] transition-[width] duration-300"
                style={{ width: `${props.supportValue > 0 ? Math.max(6, supPct) : 0}%` }}
              />
            </div>
            {props.supportSummary && (
              <p className="text-[11px] text-[#5C5449] leading-snug break-words [overflow-wrap:anywhere] min-w-0">
                {props.supportSummary}
              </p>
            )}
          </div>

          {/* Constraining Channel */}
          <div className="min-w-0 flex flex-col rounded-xl border border-[#9E4438]/25 bg-[#FDFBF7] p-3 gap-2 overflow-hidden">
            <div className="flex items-start justify-between gap-2 text-[11px] min-w-0">
              <span className="inline-flex items-start gap-1 font-semibold text-[#9E4438] min-w-0">
                <span aria-hidden="true" className="ci-num tabular-nums shrink-0">
                  −
                </span>
                <span className="leading-tight break-words">
                  {props.constraintLabel || (props.isLabMode ? 'Constraint (D_C)' : 'Constraining Factors')}
                </span>
              </span>
              <span className="ci-num tabular-nums font-semibold text-[#9E4438] shrink-0">
                {Number.isInteger(props.constraintValue)
                  ? props.constraintValue
                  : props.constraintValue.toFixed(2)}
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-[#ECE5D9] overflow-hidden shrink-0">
              <div
                className="h-full rounded-full bg-[#9E4438] transition-[width] duration-300"
                style={{ width: `${props.constraintValue > 0 ? Math.max(6, conPct) : 0}%` }}
              />
            </div>
            {props.constraintSummary && (
              <p className="text-[11px] text-[#5C5449] leading-snug break-words [overflow-wrap:anywhere] min-w-0">
                {props.constraintSummary}
              </p>
            )}
          </div>
        </div>

        {props.prerequisites && props.prerequisites.length > 0 && (
          <div className="border-t border-[#3D3830]/10 pt-2 text-[11px] text-[#5C5449]">
            <span className="font-medium text-[#3D3830]">Prerequisites: </span>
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
          tone: 'text-[#2D6A4F] bg-[rgba(45,106,79,0.10)] border-[#2D6A4F]/25',
        }
      : props.mechanismType === 'I06_independent_compensation'
      ? {
          glyph: '◐',
          label: props.isLabMode ? 'I06 Independent Compensation' : 'Independent Benefic Support',
          tone: 'text-[#8B6D34] bg-[rgba(184,150,90,0.15)] border-[#B8965A]/30',
        }
      : props.mechanismType === 'attenuation'
      ? {
          glyph: '~',
          label: 'Attenuation Applied',
          tone: 'text-[#5C5449] bg-[#F1ECE3] border-[#3D3830]/15',
        }
      : {
          glyph: '◆',
          label: 'Baseline Unmodified',
          tone: 'text-[#5C5449] bg-[#F1ECE3] border-[#3D3830]/[0.14]',
        };

  return (
    <div className="min-w-0 rounded-2xl border border-[#3D3830]/[0.12] bg-[#F7F4EE]/85 p-4 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {props.title && <p className="text-xs font-semibold text-[#3D3830]">{props.title}</p>}
        <span
          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-medium ${mechanismTag.tone}`}
        >
          <span className="ci-num">{mechanismTag.glyph}</span>
          <span>{mechanismTag.label}</span>
        </span>
      </div>

      <div className="space-y-2">
        <div>
          <div className="flex items-center justify-between gap-2 text-[11px] text-[#5C5449]">
            <span>{props.originalLabel || 'Original Baseline Potency (Preserved)'}</span>
            <span className="ci-num tabular-nums capitalize">
              {origHasNum ? `${Math.round(origPct)}%` : props.originalStatusLabel || 'Categorical'}
            </span>
          </div>
          {origHasNum ? (
            <div className="mt-1 h-2.5 w-full rounded-full border border-dashed border-[#9E4438]/55 bg-transparent p-0.5">
              <div
                className="h-full rounded-full border border-[#9E4438]/55 bg-transparent"
                style={{ width: `${Math.max(4, origPct)}%` }}
              />
            </div>
          ) : (
            <div className="mt-1 h-2.5 w-full rounded-full border border-dashed border-[#8B8275]/45 bg-[#3D3830]/[0.03]" />
          )}
          {props.originalSummary && (
            <p className="mt-1 text-[11px] text-[#5C5449]">{props.originalSummary}</p>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between gap-2 text-[11px] text-[#3D3830] font-medium">
            <span>{props.residualLabel || 'Residual Condition'}</span>
            <span className="ci-num tabular-nums capitalize">
              {resHasNum ? `${Math.round(resPct)}%` : props.residualStatusLabel || 'Categorical'}
            </span>
          </div>
          {resHasNum ? (
            <div className="mt-1 h-2.5 w-full rounded-full bg-[#ECE5D9] overflow-hidden">
              <div
                className={`h-full rounded-full transition-[width] duration-300 ${
                  props.mechanismType === 'I05_cancellation'
                    ? 'bg-[#2D6A4F]'
                    : props.mechanismType === 'I06_independent_compensation'
                    ? 'bg-[#B8965A]'
                    : 'bg-[#9E4438]'
                }`}
                style={{ width: `${Math.max(4, resPct)}%` }}
              />
            </div>
          ) : (
            <div className="mt-1 h-2.5 w-full rounded-full bg-[#ECE5D9] overflow-hidden">
              <div
                className={`h-full w-full opacity-55 ${
                  props.mechanismType === 'I05_cancellation'
                    ? 'bg-[#2D6A4F]'
                    : props.mechanismType === 'I06_independent_compensation'
                    ? 'bg-[#B8965A]'
                    : 'bg-[#9E4438]'
                }`}
              />
            </div>
          )}
          {props.residualSummary && (
            <p className="mt-1 text-[11px] text-[#5C5449]">{props.residualSummary}</p>
          )}
        </div>
      </div>

      {props.prerequisites && props.prerequisites.length > 0 && (
        <div className="border-t border-[#3D3830]/10 pt-2 text-[11px] text-[#5C5449]">
          <span className="font-medium text-[#3D3830]">Prerequisites: </span>
          <span>{props.prerequisites.join(' · ')}</span>
        </div>
      )}
    </div>
  );
};

export default DualChannelComparator;
