import React from 'react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import AvailabilityStateBadge, { type SevenStateAvailability } from './AvailabilityStateBadge';

export interface ModificationFlowEntry {
  id: string;
  entityRef?: string;
  entityLabel: string;
  mechanismLabel: string;
  mechanismType: 'I05_cancellation' | 'I06_independent_compensation' | 'attenuation' | 'none';
  originalCondition: {
    statusLabel: string;
    numericValue?: number | null;
    summary?: string;
  };
  reinforcementOrCancellation?: {
    applied: boolean;
    ruleLabel: string;
    summary?: string;
    availability?: SevenStateAvailability;
  };
  independentCompensation?: {
    applied: boolean;
    ruleLabel: string;
    summary?: string;
    availability?: SevenStateAvailability;
  };
  remainingConstraints?: {
    summary: string;
    items?: string[];
  };
  residualState: {
    statusLabel: string;
    numericValue?: number | null;
    summary?: string;
  };
}

export interface ModificationLedgerViewProps {
  entries: ModificationFlowEntry[];
  onInspectEntity?: (entityRef: string) => void;
  compact?: boolean;
  emptyMessage?: string;
}

const STEP_LABELS = [
  { num: '01', label: 'Original Condition' },
  { num: '02', label: 'Reinforcement / Cancellation [I05]' },
  { num: '03', label: 'Independent Compensation [I06]' },
  { num: '04', label: 'Remaining Constraints' },
  { num: '05', label: 'Residual State' },
] as const;

const ModificationLedgerView: React.FC<ModificationLedgerViewProps> = ({
  entries,
  onInspectEntity,
  compact = false,
  emptyMessage = 'No debilitation cancellation, attenuation, or independent compensation trails recorded.',
}) => {
  if (entries.length === 0) {
    return (
      <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-5 text-center space-y-2">
        <AvailabilityStateBadge state="evaluated_absent" label="No Modification Rules Triggered" />
        <p className="text-xs text-[#716B60]">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {entries.map((entry) => {
        const mechTone =
          entry.mechanismType === 'I05_cancellation'
            ? { glyph: '✓', cls: 'text-[#477D64]', border: 'border-[#477D64]/30' }
            : entry.mechanismType === 'I06_independent_compensation'
            ? { glyph: '◐', cls: 'text-[#B99A53]', border: 'border-[#B99A53]/40' }
            : entry.mechanismType === 'attenuation'
            ? { glyph: '~', cls: 'text-[#718B9B]', border: 'border-[#718B9B]/35' }
            : { glyph: '◆', cls: 'text-[#716B60]', border: 'border-[#DED6C8]' };

        const step2Applied =
          entry.reinforcementOrCancellation?.applied ?? entry.mechanismType === 'I05_cancellation';
        const step3Applied =
          entry.independentCompensation?.applied ??
          entry.mechanismType === 'I06_independent_compensation';

        return (
          <div
            key={entry.id}
            className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-4 sm:p-5 space-y-3.5"
          >
            {/* Header Row */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DED6C8]/80 pb-3">
              <div className="min-w-0 space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-['Manrope',sans-serif] text-[15px] font-semibold text-[#302E29]">
                    {entry.entityLabel}
                  </span>
                  <span className="text-[#DED6C8]">·</span>
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-medium ${mechTone.cls}`}
                  >
                    <span className="font-['JetBrains_Mono',monospace]">{mechTone.glyph}</span>
                    <span>{entry.mechanismLabel}</span>
                  </span>
                </div>
              </div>

              {entry.entityRef && onInspectEntity && (
                <button
                  type="button"
                  onClick={() => onInspectEntity(entry.entityRef!)}
                  className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-[#DED6C8] bg-[#F7F4EE] px-2.5 py-1 text-[11px] font-medium text-[#302E29] hover:border-[#A68B5E] transition-colors cursor-pointer"
                >
                  <span>Inspect Lineage</span>
                  <ArrowUpRight className="h-3 w-3 text-[#A68B5E]" />
                </button>
              )}
            </div>

            {/* 5-Stage Modification Stepper */}
            <div
              className={`grid gap-2.5 ${
                compact
                  ? 'grid-cols-1'
                  : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-5'
              }`}
            >
              {/* 01 Original Condition */}
              <div className="rounded-2xl border border-dashed border-[#C47C6E]/45 bg-[#F7F4EE] p-3 space-y-1">
                <div className="flex items-center justify-between gap-1 text-[10px] font-semibold uppercase tracking-wider text-[#716B60]">
                  <span className="font-['JetBrains_Mono',monospace] text-[#A65349]">
                    {STEP_LABELS[0].num}
                  </span>
                  {!compact && <ArrowRight className="hidden lg:block h-3 w-3 text-[#C9C3B8]" />}
                </div>
                <p className="text-[11.5px] font-semibold text-[#302E29]">
                  {STEP_LABELS[0].label}
                </p>
                <p className="font-['JetBrains_Mono',monospace] tabular-nums text-[11px] text-[#A65349] capitalize">
                  {entry.originalCondition.numericValue != null
                    ? `${Math.round(entry.originalCondition.numericValue * 100)}% · `
                    : ''}
                  {entry.originalCondition.statusLabel}
                </p>
                {entry.originalCondition.summary && (
                  <p className="text-[11px] text-[#716B60] leading-snug">
                    {entry.originalCondition.summary}
                  </p>
                )}
              </div>

              {/* 02 Reinforcement / Cancellation [I05] */}
              <div
                className={`rounded-2xl border p-3 space-y-1 ${
                  step2Applied
                    ? 'border-[#477D64]/40 bg-[#477D64]/[0.05]'
                    : 'border-[#DED6C8] bg-[#F7F4EE]/60'
                }`}
              >
                <div className="flex items-center justify-between gap-1 text-[10px] font-semibold uppercase tracking-wider text-[#716B60]">
                  <span
                    className={`font-['JetBrains_Mono',monospace] ${
                      step2Applied ? 'text-[#477D64]' : 'text-[#716B60]'
                    }`}
                  >
                    {STEP_LABELS[1].num}
                  </span>
                  {!compact && <ArrowRight className="hidden lg:block h-3 w-3 text-[#C9C3B8]" />}
                </div>
                <p className="text-[11.5px] font-semibold text-[#302E29]">
                  {STEP_LABELS[1].label}
                </p>
                {step2Applied ? (
                  <>
                    <p className="text-[11px] font-medium text-[#477D64]">
                      ✓ {entry.reinforcementOrCancellation?.ruleLabel || 'I05 Cancellation Active'}
                    </p>
                    {entry.reinforcementOrCancellation?.summary && (
                      <p className="text-[11px] text-[#716B60] leading-snug">
                        {entry.reinforcementOrCancellation.summary}
                      </p>
                    )}
                  </>
                ) : (
                  <AvailabilityStateBadge
                    state={entry.reinforcementOrCancellation?.availability || 'evaluated_absent'}
                    compact
                  />
                )}
              </div>

              {/* 03 Independent Compensation [I06] */}
              <div
                className={`rounded-2xl border p-3 space-y-1 ${
                  step3Applied
                    ? 'border-[#B99A53]/45 bg-[#B99A53]/[0.08]'
                    : 'border-[#DED6C8] bg-[#F7F4EE]/60'
                }`}
              >
                <div className="flex items-center justify-between gap-1 text-[10px] font-semibold uppercase tracking-wider text-[#716B60]">
                  <span
                    className={`font-['JetBrains_Mono',monospace] ${
                      step3Applied ? 'text-[#B99A53]' : 'text-[#716B60]'
                    }`}
                  >
                    {STEP_LABELS[2].num}
                  </span>
                  {!compact && <ArrowRight className="hidden lg:block h-3 w-3 text-[#C9C3B8]" />}
                </div>
                <p className="text-[11.5px] font-semibold text-[#302E29]">
                  {STEP_LABELS[2].label}
                </p>
                {step3Applied ? (
                  <>
                    <p className="text-[11px] font-medium text-[#7A5E21]">
                      ◐ {entry.independentCompensation?.ruleLabel || 'Separate Benefic Backing'}
                    </p>
                    {entry.independentCompensation?.summary && (
                      <p className="text-[11px] text-[#716B60] leading-snug">
                        {entry.independentCompensation.summary}
                      </p>
                    )}
                  </>
                ) : (
                  <AvailabilityStateBadge
                    state={entry.independentCompensation?.availability || 'evaluated_absent'}
                    compact
                  />
                )}
              </div>

              {/* 04 Remaining Constraints */}
              <div className="rounded-2xl border border-[#DED6C8] bg-[#F7F4EE] p-3 space-y-1">
                <div className="flex items-center justify-between gap-1 text-[10px] font-semibold uppercase tracking-wider text-[#716B60]">
                  <span className="font-['JetBrains_Mono',monospace] text-[#C47C6E]">
                    {STEP_LABELS[3].num}
                  </span>
                  {!compact && <ArrowRight className="hidden lg:block h-3 w-3 text-[#C9C3B8]" />}
                </div>
                <p className="text-[11.5px] font-semibold text-[#302E29]">
                  {STEP_LABELS[3].label}
                </p>
                <p className="text-[11px] text-[#716B60] leading-snug">
                  {entry.remainingConstraints?.summary || 'Watchpoints preserved alongside mitigation'}
                </p>
                {entry.remainingConstraints?.items && entry.remainingConstraints.items.length > 0 && (
                  <ul className="space-y-0.5 text-[10.5px] text-[#A65349]">
                    {entry.remainingConstraints.items.slice(0, 2).map((item, idx) => (
                      <li key={idx} className="truncate">
                        − {item}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* 05 Residual State */}
              <div className={`rounded-2xl border p-3 space-y-1 bg-[#FDFBF7] ${mechTone.border}`}>
                <div className="flex items-center justify-between gap-1 text-[10px] font-semibold uppercase tracking-wider text-[#716B60]">
                  <span className={`font-['JetBrains_Mono',monospace] ${mechTone.cls}`}>
                    {STEP_LABELS[4].num}
                  </span>
                </div>
                <p className="text-[11.5px] font-semibold text-[#302E29]">
                  {STEP_LABELS[4].label}
                </p>
                <p
                  className={`font-['JetBrains_Mono',monospace] tabular-nums text-[11px] font-semibold capitalize ${mechTone.cls}`}
                >
                  {entry.residualState.numericValue != null
                    ? `${Math.round(entry.residualState.numericValue * 100)}% · `
                    : ''}
                  {entry.residualState.statusLabel}
                </p>
                {entry.residualState.summary && (
                  <p className="text-[11px] text-[#716B60] leading-snug">
                    {entry.residualState.summary}
                  </p>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default ModificationLedgerView;
