import React from 'react';
import { RefreshCw } from 'lucide-react';
import Tooltip from '../Tooltip';

export type SevenStateAvailability =
  | 'evaluated_absent'
  | 'not_applicable'
  | 'missing_input'
  | 'blocked'
  | 'provisional'
  | 'failed_retry'
  | 'deferred';

interface StateSpec {
  glyph: string;
  label: string;
  shortLabel: string;
  description: string;
  cellClass: string;
  bannerClass: string;
  hatched?: boolean;
}

const STATE_SPECS: Record<SevenStateAvailability, StateSpec> = {
  evaluated_absent: {
    glyph: '—',
    label: 'Evaluated · Not Present',
    shortLabel: 'Not Present',
    description: 'Checked deterministically on this chart and confirmed absent (not missing data).',
    cellClass: 'border border-[#DED6C8] bg-[#F7F4EE] text-[#718B9B]',
    bannerClass: 'border-[#718B9B]/30 bg-[#718B9B]/[0.06] text-[#302E29]',
  },
  not_applicable: {
    glyph: 'N/A',
    label: 'Not Applicable',
    shortLabel: 'N/A',
    description: 'This classical rule or metric does not apply to this entity class (e.g., lunar nodes do not use Shadbala).',
    cellClass: 'border border-[#DED6C8] bg-[#EBE5DA]/80 text-[#716B60]',
    bannerClass: 'border-[#DED6C8] bg-[#EBE5DA]/60 text-[#302E29]',
  },
  missing_input: {
    glyph: '∅',
    label: 'Missing Input',
    shortLabel: 'Missing',
    description: 'Required birth coordinate or ephemeris layer is unavailable; never coerced to zero.',
    cellClass: 'border border-[#C9C3B8] bg-[#EAE3D7] text-[#716B60]',
    bannerClass: 'border-[#C9C3B8] bg-[#EAE3D7]/70 text-[#302E29]',
    hatched: true,
  },
  blocked: {
    glyph: '⊘',
    label: 'Blocked by Prerequisite',
    shortLabel: 'Blocked',
    description: 'Evaluation halted because a required structural prerequisite or mathematical gate was not met.',
    cellClass: 'border border-[#C47C6E]/45 bg-[#C47C6E]/[0.09] text-[#A65349]',
    bannerClass: 'border-[#A65349]/30 bg-[#A65349]/[0.06] text-[#302E29]',
    hatched: true,
  },
  provisional: {
    glyph: '~',
    label: 'Provisional · Sensitive',
    shortLabel: 'Provisional',
    description: 'Computed from partial inputs or near a sign/cusp sensitivity margin; verify birth-time tolerance.',
    cellClass: 'border border-[#B99A53]/40 bg-[#B99A53]/[0.12] text-[#7A5E21]',
    bannerClass: 'border-[#B99A53]/35 bg-[#B99A53]/[0.08] text-[#302E29]',
  },
  failed_retry: {
    glyph: '!',
    label: 'Evaluation Failed',
    shortLabel: 'Retry',
    description: 'This data slice encountered a transient computation or loading failure.',
    cellClass: 'border border-[#A65349]/45 bg-[#A65349]/[0.12] text-[#A65349]',
    bannerClass: 'border-[#A65349]/35 bg-[#A65349]/[0.08] text-[#302E29]',
  },
  deferred: {
    glyph: '…',
    label: 'Deferred Scope',
    shortLabel: 'Deferred',
    description: 'Interactive view staged over live baseline slices; dedicated deeper module scheduled in an upcoming release.',
    cellClass: 'border border-[#8D829F]/40 bg-[#8D829F]/[0.10] text-[#5C536B]',
    bannerClass: 'border-[#8D829F]/35 bg-[#8D829F]/[0.08] text-[#302E29]',
  },
};

const HATCH_BG: React.CSSProperties = {
  backgroundImage:
    'repeating-linear-gradient(-45deg, rgba(48,46,41,0.05) 0px, rgba(48,46,41,0.05) 4px, transparent 4px, transparent 8px)',
};

export interface AvailabilityStateBadgeProps {
  state: SevenStateAvailability;
  label?: string;
  detail?: string;
  compact?: boolean;
  onRetry?: () => void;
  className?: string;
}

export const AvailabilityStateBadge: React.FC<AvailabilityStateBadgeProps> = ({
  state,
  label,
  detail,
  compact = false,
  onRetry,
  className = '',
}) => {
  const spec = STATE_SPECS[state];
  const display = label || (compact ? spec.shortLabel : spec.label);
  const tip = detail ? `${spec.label}: ${detail}` : `${spec.label} — ${spec.description}`;

  return (
    <span className={`inline-flex items-center gap-1.5 ${className}`}>
      <Tooltip content={tip} placement="top">
        <span
          style={spec.hatched ? HATCH_BG : undefined}
          className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10.5px] font-medium leading-tight whitespace-nowrap ${spec.cellClass}`}
        >
          <span
            aria-hidden="true"
            className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[10px] font-semibold"
          >
            {spec.glyph}
          </span>
          <span>{display}</span>
        </span>
      </Tooltip>
      {state === 'failed_retry' && onRetry && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onRetry();
          }}
          className="inline-flex items-center gap-1 rounded-md border border-[#A65349]/35 bg-[#FDFBF7] px-1.5 py-0.5 text-[10.5px] font-medium text-[#A65349] hover:bg-[#EBE5DA] transition-colors cursor-pointer"
        >
          <RefreshCw className="h-2.5 w-2.5" />
          <span>Retry</span>
        </button>
      )}
    </span>
  );
};

export interface AvailabilityStateBannerProps {
  state: SevenStateAvailability;
  title?: string;
  message?: string;
  items?: string[];
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
}

export const AvailabilityStateBanner: React.FC<AvailabilityStateBannerProps> = ({
  state,
  title,
  message,
  items,
  onRetry,
  retryLabel = 'Retry Evaluation',
  className = '',
}) => {
  const spec = STATE_SPECS[state];

  return (
    <div
      role="status"
      style={spec.hatched ? HATCH_BG : undefined}
      className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${spec.bannerClass} ${className}`}
    >
      <div className="space-y-1 min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-xs font-semibold">
            {spec.glyph}
          </span>
          <p className="text-[13px] font-semibold text-[#302E29]">
            {title || spec.label}
          </p>
        </div>
        <p className="text-xs text-[#716B60] leading-relaxed">
          {message || spec.description}
        </p>
        {items && items.length > 0 && (
          <p className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[11px] text-[#716B60] pt-0.5">
            {items.join(' · ')}
          </p>
        )}
      </div>

      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl bg-[#37342E] px-3.5 py-1.5 text-xs font-medium text-[#F7F4EE] hover:bg-[#302E29] transition-colors cursor-pointer self-start sm:self-center"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>{retryLabel}</span>
        </button>
      )}
    </div>
  );
};

export default AvailabilityStateBadge;
