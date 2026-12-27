import React from 'react';
export { AdaptiveSplitHeader, type AdaptiveSplitHeaderProps } from './ui/AdaptiveSplitHeader';

export interface ArchetypeMetadataItem {
  label: string;
  value: string;
  mono?: boolean;
  tone?: 'default' | 'support' | 'mixed' | 'constraint' | 'info';
}

const TONE_CLS: Record<NonNullable<ArchetypeMetadataItem['tone']>, string> = {
  default: 'text-[#3D3830]',
  support: 'text-[#2D6A4F]',
  mixed: 'text-[#8B6D34]',
  constraint: 'text-[#9E4438]',
  info: 'text-[#5C5449]',
};

export const ArchetypeMetadataStrip: React.FC<{
  items: ArchetypeMetadataItem[];
  className?: string;
}> = ({ items, className = '' }) => {
  if (items.length === 0) return null;
  return (
    <div
      className={`min-w-0 flex flex-wrap items-center gap-x-3.5 gap-y-1 border-b border-[#3D3830]/[0.12] pb-2 text-[12px] text-[#5C5449] ${className}`}
    >
      {items.map((item, idx) => (
        <React.Fragment key={`${item.label}-${idx}`}>
          {idx > 0 && (
            <span aria-hidden="true" className="text-[#8B8275]/55">
              ·
            </span>
          )}
          <span className="inline-flex flex-wrap items-baseline gap-1.5 max-w-full min-w-0">
            <span>{item.label}:</span>
            <span
              className={`font-semibold break-words ${item.mono ? 'ci-num tabular-nums' : ''} ${
                TONE_CLS[item.tone || 'default']
              }`}
            >
              {item.value}
            </span>
          </span>
        </React.Fragment>
      ))}
    </div>
  );
};

interface BaseArchetypeProps {
  metadata?: ArchetypeMetadataItem[];
  controls?: React.ReactNode;
  children: React.ReactNode;
  secondary?: React.ReactNode;
}

/** 1. Comparative Matrix Archetype (Planetary/House/Divisional Grids + Optional Quadrant) */
export const ComparativeMatrixArchetype: React.FC<BaseArchetypeProps> = ({
  metadata = [],
  controls,
  children,
  secondary,
}) => (
  <div className="min-w-0 space-y-4">
    {(metadata.length > 0 || controls) && (
      <div className="min-w-0 border-b border-[#DED6C8] pb-2.5 space-y-2">
        {metadata.length > 0 && <ArchetypeMetadataStrip items={metadata} className="border-b-0 pb-0" />}
        {controls && <div className="min-w-0 flex flex-wrap items-center justify-between gap-2">{controls}</div>}
      </div>
    )}
    <div className="min-w-0 space-y-4">{children}</div>
    {secondary && <div className="min-w-0 space-y-3.5">{secondary}</div>}
  </div>
);

/** 2. Entity Explorer Archetype (Master Entity Selector + Split/Stacked Dimension Breakdown) */
export const EntityExplorerArchetype: React.FC<{
  hero?: React.ReactNode;
  selectorStrip?: React.ReactNode;
  metadata?: ArchetypeMetadataItem[];
  children: React.ReactNode;
  inspectorNote?: React.ReactNode;
}> = ({ hero, selectorStrip, metadata = [], children, inspectorNote }) => (
  <div className="min-w-0 space-y-4">
    {hero}
    {(metadata.length > 0 || selectorStrip) && (
      <div className="min-w-0 border-b border-[#DED6C8] pb-2.5 space-y-2">
        {metadata.length > 0 && <ArchetypeMetadataStrip items={metadata} className={selectorStrip ? 'pb-2' : 'border-b-0 pb-0'} />}
        {selectorStrip && <div className="min-w-0">{selectorStrip}</div>}
      </div>
    )}
    <div className="min-w-0">{children}</div>
    {inspectorNote}
  </div>
);

/** 3. Relational Topology Archetype (KPI Strip + Directed Graph + Matrix Breakdown) */
export const RelationalTopologyArchetype: React.FC<{
  summaryStrip?: React.ReactNode;
  graph: React.ReactNode;
  secondary?: React.ReactNode;
}> = ({ summaryStrip, graph, secondary }) => (
  <div className="min-w-0 space-y-4">
    {summaryStrip && <div className="min-w-0">{summaryStrip}</div>}
    <div className="min-w-0">{graph}</div>
    {secondary && <div className="min-w-0 space-y-3.5">{secondary}</div>}
  </div>
);

/** 4. Configuration Ledger Archetype (Yoga/Dosha Filter Bar + Card Ledger + Overlap/Residual Trail) */
export const ConfigurationLedgerArchetype: React.FC<BaseArchetypeProps> = ({
  metadata = [],
  controls,
  children,
  secondary,
}) => (
  <div className="min-w-0 space-y-4">
    {(metadata.length > 0 || controls) && (
      <div className="min-w-0 border-b border-[#DED6C8] pb-2.5 space-y-2">
        {metadata.length > 0 && <ArchetypeMetadataStrip items={metadata} className={controls ? 'pb-2' : 'border-b-0 pb-0'} />}
        {controls && <div className="min-w-0">{controls}</div>}
      </div>
    )}
    <div className="min-w-0">{children}</div>
    {secondary && <div className="min-w-0 space-y-3.5">{secondary}</div>}
  </div>
);

/** 5. Life Domain Matrix Archetype (Focused Lens Card + Dual-Channel Domain Grid + Density Heatmap) */
export const LifeDomainMatrixArchetype: React.FC<{
  metadata?: ArchetypeMetadataItem[];
  focusedDomain?: React.ReactNode;
  children: React.ReactNode;
  matrix?: React.ReactNode;
}> = ({ metadata = [], focusedDomain, children, matrix }) => (
  <div className="min-w-0 space-y-4">
    {metadata.length > 0 && <ArchetypeMetadataStrip items={metadata} />}
    {focusedDomain && <div className="min-w-0">{focusedDomain}</div>}
    <div className="min-w-0">{children}</div>
    {matrix && <div className="min-w-0">{matrix}</div>}
  </div>
);

/** 6. Temporal Convergence Archetype (Dark Observatory Clock Swimlane + Transit Grid + Transitions) */
export const TemporalConvergenceArchetype: React.FC<{
  timeline: React.ReactNode;
  metadata?: ArchetypeMetadataItem[];
  children?: React.ReactNode;
  secondary?: React.ReactNode;
}> = ({ timeline, metadata = [], children, secondary }) => (
  <div className="min-w-0 space-y-4">
    <div className="min-w-0">{timeline}</div>
    {metadata.length > 0 && <ArchetypeMetadataStrip items={metadata} />}
    {children && <div className="min-w-0">{children}</div>}
    {secondary && <div className="min-w-0">{secondary}</div>}
  </div>
);

/** 7. Evidence Audit Archetype (Readiness Status + Conflict/Modification Ledgers + Sensitivity) */
export const EvidenceAuditArchetype: React.FC<BaseArchetypeProps> = ({
  metadata = [],
  controls,
  children,
  secondary,
}) => (
  <div className="min-w-0 space-y-4">
    {(metadata.length > 0 || controls) && (
      <div className="min-w-0 border-b border-[#DED6C8] pb-2.5 space-y-2">
        {metadata.length > 0 && <ArchetypeMetadataStrip items={metadata} className={controls ? 'pb-2' : 'border-b-0 pb-0'} />}
        {controls && <div className="min-w-0">{controls}</div>}
      </div>
    )}
    <div className="min-w-0 space-y-4">{children}</div>
    {secondary && <div className="min-w-0 space-y-3.5">{secondary}</div>}
  </div>
);
