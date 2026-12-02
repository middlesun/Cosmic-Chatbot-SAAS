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
}

export type DualChannelComparatorProps =
  | DualChannelSupportConstraintProps
  | DualChannelPotencyResidualProps;

function pctWidth(val: number, maxVal = 1): number {
  if (!Number.isFinite(val) || maxVal <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((val / maxVal) * 100)));
}

const DualChannelComparator: React.FC<DualChannelComparatorProps> = (props) => {
  if (props.mode === 'support_constraint') {
    const maxVal = props.maxValue ?? Math.max(1, props.supportValue, props.constraintValue);
    const supPct = pctWidth(props.supportValue, maxVal);
    const conPct = pctWidth(props.constraintValue, maxVal);

    return (
      <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-3.5 space-y-2.5">
        {props.title && (
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-[#3D3830]">{props.title}</p>
            <span className="text-[10px] font-['JetBrains_Mono',monospace] text-[#8B8275]">
              Non-cancelling D_S / D_C
            </span>
          </div>
        )}

        <div className="space-y-2">
          <div>
            <div className="flex items-center justify-between text-[11px]">
              <span className="inline-flex items-center gap-1 font-medium text-[#2D6A4F]">
                <span aria-hidden="true" className="font-['JetBrains_Mono',monospace] font-bold">+</span>
                <span>{props.supportLabel || 'Supporting Channel (D_S)'}</span>
              </span>
              <span className="font-['JetBrains_Mono',monospace] tabular-nums text-[#2D6A4F]">
                {Number.isInteger(props.supportValue)
                  ? props.supportValue
                  : props.supportValue.toFixed(2)}
              </span>
            </div>
            <div className="mt-1 h-2 w-full rounded-full bg-[#2D6A4F]/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#2D6A4F] transition-all duration-300"
                style={{ width: `${props.supportValue > 0 ? Math.max(6, supPct) : 0}%` }}
              />
            </div>
            {props.supportSummary && (
              <p className="mt-1 text-[11px] text-[#5C5449] leading-snug">{props.supportSummary}</p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between text-[11px]">
              <span className="inline-flex items-center gap-1 font-medium text-[#7A3E36]">
                <span aria-hidden="true" className="font-['JetBrains_Mono',monospace] font-bold">−</span>
                <span>{props.constraintLabel || 'Constraining Channel (D_C)'}</span>
              </span>
              <span className="font-['JetBrains_Mono',monospace] tabular-nums text-[#7A3E36]">
                {Number.isInteger(props.constraintValue)
                  ? props.constraintValue
                  : props.constraintValue.toFixed(2)}
              </span>
            </div>
            <div className="mt-1 h-2 w-full rounded-full bg-[#7A3E36]/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#7A3E36] transition-all duration-300"
                style={{ width: `${props.constraintValue > 0 ? Math.max(6, conPct) : 0}%` }}
              />
            </div>
            {props.constraintSummary && (
              <p className="mt-1 text-[11px] text-[#5C5449] leading-snug">
                {props.constraintSummary}
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  const origHasNum = props.originalValue !== null && Number.isFinite(props.originalValue);
  const resHasNum = props.residualValue !== null && Number.isFinite(props.residualValue);
  const origPct = origHasNum ? pctWidth(Number(props.originalValue), 1) : 0;
  const resPct = resHasNum ? pctWidth(Number(props.residualValue), 1) : 0;
  const mechanismTag =
    props.mechanismType === 'I05_cancellation'
      ? { glyph: '✓', label: 'I05 Qualified Cancellation', tone: 'text-[#2D6A4F] bg-[#E8F0EC] border-[#2D6A4F]/25' }
      : props.mechanismType === 'I06_independent_compensation'
      ? { glyph: '◐', label: 'I06 Independent Compensation', tone: 'text-[#7D5E22] bg-[#F7F0E2] border-[#B8965A]/35' }
      : props.mechanismType === 'attenuation'
      ? { glyph: '~', label: 'Attenuation Applied', tone: 'text-[#5C5449] bg-[#F1ECE3] border-[#3D3830]/20' }
      : { glyph: '◆', label: 'Baseline Unmodified', tone: 'text-[#5C5449] bg-[#F1ECE3] border-[#3D3830]/15' };

  return (
    <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-3.5 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {props.title && <p className="text-xs font-medium text-[#3D3830]">{props.title}</p>}
        <span
          className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-medium ${mechanismTag.tone}`}
        >
          <span className="font-['JetBrains_Mono',monospace]">{mechanismTag.glyph}</span>
          <span>{mechanismTag.label}</span>
        </span>
      </div>

      <div className="space-y-2">
        <div>
          <div className="flex items-center justify-between gap-2 text-[11px] text-[#5C5449]">
            <span>{props.originalLabel || 'Original Baseline Potency (Preserved)'}</span>
            <span className="font-['JetBrains_Mono',monospace] tabular-nums capitalize">
              {origHasNum ? `${Math.round(origPct)}%` : props.originalStatusLabel || 'Categorical'}
            </span>
          </div>
          {origHasNum ? (
            <div className="mt-1 h-2.5 w-full rounded-full border border-dashed border-[#3D3830]/35 bg-transparent p-0.5">
              <div
                className="h-full rounded-full border border-[#3D3830]/45 bg-transparent"
                style={{ width: `${Math.max(4, origPct)}%` }}
              />
            </div>
          ) : (
            <div className="mt-1 h-2 w-full rounded-full border border-dashed border-[#3D3830]/25 bg-[#3D3830]/[0.03]" />
          )}
          {props.originalSummary && (
            <p className="mt-1 text-[11px] text-[#8B8275]">{props.originalSummary}</p>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between gap-2 text-[11px] text-[#3D3830] font-medium">
            <span>{props.residualLabel || 'Residual Condition'}</span>
            <span className="font-['JetBrains_Mono',monospace] tabular-nums capitalize">
              {resHasNum ? `${Math.round(resPct)}%` : props.residualStatusLabel || 'Categorical'}
            </span>
          </div>
          {resHasNum ? (
            <div className="mt-1 h-2.5 w-full rounded-full bg-[#3D3830]/10 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  props.mechanismType === 'I05_cancellation'
                    ? 'bg-[#2D6A4F]'
                    : props.mechanismType === 'I06_independent_compensation'
                    ? 'bg-[#B8965A]'
                    : 'bg-[#7A3E36]'
                }`}
                style={{ width: `${Math.max(4, resPct)}%` }}
              />
            </div>
          ) : (
            <div className="mt-1 h-2 w-full rounded-full bg-[#3D3830]/10 overflow-hidden">
              <div
                className={`h-full w-full opacity-45 ${
                  props.mechanismType === 'I05_cancellation'
                    ? 'bg-[#2D6A4F]'
                    : props.mechanismType === 'I06_independent_compensation'
                    ? 'bg-[#B8965A]'
                    : 'bg-[#7A3E36]'
                }`}
              />
            </div>
          )}
          {props.residualSummary && (
            <p className="mt-1 text-[11px] text-[#5C5449]">{props.residualSummary}</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default DualChannelComparator;
