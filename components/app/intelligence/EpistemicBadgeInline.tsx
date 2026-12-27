import React, { useState } from 'react';
import Tooltip from '../Tooltip';
import {
  normalizeEpistemicCategory,
  type EpistemicCategoryCode,
  type EpistemicEnvelopeClient,
} from './intelligenceTypes';
import { humanizeCopyText } from './humanizeIntelligence';

interface EpistemicStyleSpec {
  glyph: string;
  shortLabel: string;
  fullLabel: string;
  description: string;
  containerClass: string;
  style?: React.CSSProperties;
}

function getEpistemicSpecs(isLabMode: boolean): Record<EpistemicCategoryCode, EpistemicStyleSpec> {
  return {
  verified: {
    glyph: '✓',
    shortLabel: 'Verified',
    fullLabel: 'Verified Ephemeris / Calculation',
    description:
      'Directly measured from verified sidereal birth-instant coordinates or deterministic local math.',
    containerClass:
      'border border-[#2D6A4F]/25 bg-[rgba(45,106,79,0.10)] text-[#2D6A4F]',
  },
  classical: {
    glyph: '◆',
    shortLabel: 'Classical Rule',
    fullLabel: 'Classical Jyotish Formulation',
    description:
      'Evaluated deterministically using codified Parashari, KP, or Jaimini classical criteria.',
    containerClass:
      'border border-[#3D3830]/[0.14] bg-[#F1ECE3] text-[#5C5449]',
  },
    a08_vector: {
      glyph: '◐',
      shortLabel: isLabMode ? 'A08 Vector' : 'Multi-Axis',
      fullLabel: isLabMode ? 'A08 Non-Collapsed Vector' : 'Multi-Axis Profile',
      description:
        'Preserved as unaveraged multi-axis dimensions; never collapsed into a single composite score.',
      containerClass:
        'border border-[#B8965A]/35 bg-[rgba(184,150,90,0.15)] text-[#8B6D34]',
    },
    experimental: {
      glyph: 'EXP',
      shortLabel: 'Experimental',
      fullLabel: isLabMode ? 'Experimental Spec (Quarantined)' : 'Experimental View',
      description: isLabMode
        ? 'Unapproved experimental mathematical specification (`empiricalStatus: not_validated`). Admin sandbox only.'
        : 'Exploratory view kept separate from standard chart readings.',
      containerClass:
        'border border-dashed border-[#5D3A58]/50 bg-[#F6EEF4] text-[#5D3A58]',
    },
    approved: {
      glyph: '✓',
      shortLabel: 'Approved Spec',
      fullLabel: 'Approved Chart Method',
      description:
        'Evaluated using transparent rules with independent axes preserved.',
      containerClass:
        'border border-[#2D6A4F]/25 bg-[rgba(45,106,79,0.10)] text-[#2D6A4F]',
    },
    blocked: {
      glyph: '∅',
      shortLabel: 'Needs Inputs',
      fullLabel: 'Missing Required Inputs',
      description:
        'Cannot be computed reliably because required birth chart details or frame prerequisites are missing.',
      containerClass:
        'border border-[#3D3830]/20 bg-[#EAE3D7] text-[#5C5449]',
      style: {
        backgroundImage:
          'repeating-linear-gradient(-45deg, rgba(61,56,48,0.06) 0px, rgba(61,56,48,0.06) 4px, transparent 4px, transparent 8px)',
      },
    },
    provisional: {
      glyph: '~',
      shortLabel: 'Provisional',
      fullLabel: 'Provisional / Sensitivity Caveat',
      description:
        'Usable with explicit sensitivity notes (such as node convention, boundary proximity, or partial inputs).',
      containerClass:
        'border border-[#B8965A]/35 bg-[rgba(184,150,90,0.15)] text-[#8B6D34]',
    },
  };
}

export interface EpistemicBadgeInlineProps {
  category?: EpistemicCategoryCode;
  envelope?: Partial<EpistemicEnvelopeClient> | null;
  labelOverride?: string;
  compact?: boolean;
  caveatNote?: string;
  isLabMode?: boolean;
  className?: string;
}

const EpistemicBadgeInline: React.FC<EpistemicBadgeInlineProps> = ({
  category,
  envelope,
  labelOverride,
  compact = false,
  caveatNote,
  isLabMode = false,
  className = '',
}) => {
  const [tapOpen, setTapOpen] = useState(false);
  const resolvedCategory = normalizeEpistemicCategory(envelope, category);
  const spec = getEpistemicSpecs(isLabMode)[resolvedCategory];

  const displayLabel = labelOverride || (compact ? spec.shortLabel : spec.fullLabel);
  const rawCaveat =
    caveatNote ||
    (envelope?.caveats && envelope.caveats.length > 0 ? envelope.caveats[0] : undefined);
  const caveatSummary = rawCaveat ? humanizeCopyText(rawCaveat, isLabMode) : undefined;
  const tooltipText = caveatSummary
    ? `${spec.fullLabel} — ${spec.description} Note: ${caveatSummary}`
    : `${spec.fullLabel} — ${spec.description}`;

  return (
    <span className={`inline-flex flex-col items-start ${className}`}>
      <Tooltip content={tooltipText} placement="top">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setTapOpen((prev) => !prev);
          }}
          aria-expanded={tapOpen}
          style={spec.style}
          className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-0.5 text-[11px] font-semibold leading-tight transition-opacity hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A]/40 cursor-pointer ${spec.containerClass}`}
        >
          <span
            aria-hidden="true"
            className="ci-num text-[10px] font-semibold tracking-tight shrink-0"
          >
            {spec.glyph}
          </span>
          <span className="truncate">{displayLabel}</span>
        </button>
      </Tooltip>
      {tapOpen && (
        <span
          role="note"
          className="mt-1.5 max-w-xs rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-2.5 py-1.5 text-[11px] leading-snug text-[#5C5449] shadow-sm"
        >
          <span className="font-medium text-[#3D3830]">{spec.fullLabel}:</span>{' '}
          {spec.description}
          {caveatSummary ? ` (${caveatSummary})` : ''}
        </span>
      )}
    </span>
  );
};

export default EpistemicBadgeInline;
