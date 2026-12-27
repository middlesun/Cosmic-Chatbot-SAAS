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
    cellClass: 'border border-[#3D3830]/[0.14] bg-[#F1ECE3] text-[#5C5449]',
    bannerClass: 'border-[#3D3830]/15 bg-[#F1ECE3]/80 text-[#3D3830]',
  },
  not_applicable: {
    glyph: 'N/A',
    label: 'Not Applicable',
    shortLabel: 'N/A',
    description: 'This classical rule or metric does not apply to this entity class (e.g., lunar nodes do not use Shadbala).',
    cellClass: 'border border-[#3D3830]/[0.14] bg-[#F1ECE3] text-[#8B8275]',
    bannerClass: 'border-[#3D3830]/[0.14] bg-[#F1ECE3]/75 text-[#3D3830]',
  },
  missing_input: {
    glyph: '∅',
    label: 'Missing Input',
    shortLabel: 'Missing',
    description: 'Required birth coordinate or ephemeris layer is unavailable; never coerced to zero.',
    cellClass: 'border border-[#3D3830]/[0.18] bg-[#EAE3D7] text-[#5C5449]',
    bannerClass: 'border-[#3D3830]/[0.18] bg-[#EAE3D7]/70 text-[#3D3830]',
    hatched: true,
  },
  blocked: {
    glyph: '⊘',
    label: 'Blocked by Prerequisite',
    shortLabel: 'Blocked',
    description: 'Evaluation halted because a required structural prerequisite or mathematical gate was not met.',
    cellClass: 'border border-[#9E4438]/30 bg-[rgba(158,68,56,0.10)] text-[#9E4438]',
    bannerClass: 'border-[#9E4438]/[0.28] bg-[rgba(158,68,56,0.08)] text-[#3D3830]',
    hatched: true,
  },
  provisional: {
    glyph: '~',
    label: 'Provisional · Sensitive',
    shortLabel: 'Provisional',
    description: 'Computed from partial inputs or near a sign/cusp sensitivity margin; verify birth-time tolerance.',
    cellClass: 'border border-[#B8965A]/35 bg-[rgba(184,150,90,0.15)] text-[#8B6D34]',
    bannerClass: 'border-[#B8965A]/[0.32] bg-[rgba(184,150,90,0.10)] text-[#3D3830]',
  },
  failed_retry: {
    glyph: '!',
    label: 'Evaluation Failed',
    shortLabel: 'Retry',
    description: 'This data slice encountered a transient computation or loading failure.',
    cellClass: 'border border-[#9E4438]/35 bg-[rgba(158,68,56,0.12)] text-[#9E4438]',
    bannerClass: 'border-[#9E4438]/[0.32] bg-[rgba(158,68,56,0.09)] text-[#3D3830]',
  },
  deferred: {
    glyph: '…',
    label: 'Deferred Scope',
    shortLabel: 'Deferred',
    description: 'Interactive view staged over live baseline slices; dedicated deeper module scheduled in an upcoming release.',
    cellClass: 'border border-[#5D3A58]/[0.28] bg-[#5D3A58]/[0.08] text-[#5D3A58]',
    bannerClass: 'border-[#5D3A58]/25 bg-[#5D3A58]/[0.07] text-[#3D3830]',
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
            className="ci-num text-[10px] font-semibold"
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
          className="inline-flex items-center gap-1 rounded-md border border-[#9E4438]/30 bg-[#FDFBF7] px-1.5 py-0.5 text-[10.5px] font-semibold text-[#9E4438] hover:bg-[#F1ECE3] transition-colors cursor-pointer"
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
      className={`ci-cq ci-cq-split-header rounded-2xl border p-4 ${spec.bannerClass} ${className}`}
    >
      <div className="ci-cq-split-header-main space-y-1 min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="ci-num text-xs font-semibold">
            {spec.glyph}
          </span>
          <p className="text-[13px] font-semibold text-[#3D3830]">
            {title || spec.label}
          </p>
        </div>
        <p className="text-xs text-[#5C5449] leading-relaxed">
          {message || spec.description}
        </p>
        {items && items.length > 0 && (
          <p className="ci-num text-[11px] text-[#5C5449] pt-0.5">
            {items.join(' · ')}
          </p>
        )}
      </div>

      {onRetry && (
        <div className="ci-cq-split-header-actions">
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl bg-[#25221E] px-3.5 py-1.5 text-xs font-extrabold text-[#FAF7F2] hover:bg-[#332E28] transition-colors motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>{retryLabel}</span>
          </button>
        </div>
      )}
    </div>
  );
};

export default AvailabilityStateBadge;
