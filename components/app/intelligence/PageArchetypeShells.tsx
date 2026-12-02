import React from 'react';

export interface ArchetypeMetadataItem {
  label: string;
  value: string;
  mono?: boolean;
  tone?: 'default' | 'support' | 'mixed' | 'constraint' | 'info';
}

const TONE_CLS: Record<NonNullable<ArchetypeMetadataItem['tone']>, string> = {
  default: 'text-[#302E29]',
  support: 'text-[#477D64]',
  mixed: 'text-[#7A5E21]',
  constraint: 'text-[#A65349]',
  info: 'text-[#718B9B]',
};

export const ArchetypeMetadataStrip: React.FC<{
  items: ArchetypeMetadataItem[];
  className?: string;
}> = ({ items, className = '' }) => {
  if (items.length === 0) return null;
  return (
    <div
      className={`flex flex-wrap items-center gap-x-3.5 gap-y-1.5 border-b border-[#DED6C8] pb-3 text-[12px] text-[#716B60] ${className}`}
    >
      {items.map((item, idx) => (
        <React.Fragment key={`${item.label}-${idx}`}>
          {idx > 0 && (
            <span aria-hidden="true" className="text-[#C9C3B8]">
              ·
            </span>
          )}
          <span className="inline-flex items-baseline gap-1.5 whitespace-nowrap">
            <span>{item.label}:</span>
            <span
              className={`font-medium ${item.mono ? "font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums" : ''} ${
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
  <div className="space-y-5">
    {(metadata.length > 0 || controls) && (
      <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] px-4 py-3 space-y-2.5">
        {metadata.length > 0 && <ArchetypeMetadataStrip items={metadata} className="border-b-0 pb-0" />}
        {controls && <div className="flex flex-wrap items-center justify-between gap-2">{controls}</div>}
      </div>
    )}
    <div className="space-y-5">{children}</div>
    {secondary && <div className="space-y-4">{secondary}</div>}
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
  <div className="space-y-5">
    {hero}
    {(metadata.length > 0 || selectorStrip) && (
      <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-4 space-y-3">
        {metadata.length > 0 && <ArchetypeMetadataStrip items={metadata} />}
        {selectorStrip}
      </div>
    )}
    <div>{children}</div>
    {inspectorNote}
  </div>
);

/** 3. Relational Topology Archetype (KPI Strip + Directed Graph + Matrix Breakdown) */
export const RelationalTopologyArchetype: React.FC<{
  summaryStrip?: React.ReactNode;
  graph: React.ReactNode;
  secondary?: React.ReactNode;
}> = ({ summaryStrip, graph, secondary }) => (
  <div className="space-y-5">
    {summaryStrip}
    <div>{graph}</div>
    {secondary && <div className="space-y-4">{secondary}</div>}
  </div>
);

/** 4. Configuration Ledger Archetype (Yoga/Dosha Filter Bar + Card Ledger + Overlap/Residual Trail) */
export const ConfigurationLedgerArchetype: React.FC<BaseArchetypeProps> = ({
  metadata = [],
  controls,
  children,
  secondary,
}) => (
  <div className="space-y-5">
    {(metadata.length > 0 || controls) && (
      <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-4 space-y-3">
        {metadata.length > 0 && <ArchetypeMetadataStrip items={metadata} />}
        {controls}
      </div>
    )}
    <div>{children}</div>
    {secondary && <div className="space-y-4">{secondary}</div>}
  </div>
);

/** 5. Life Domain Matrix Archetype (Focused Lens Card + Dual-Channel Domain Grid + Density Heatmap) */
export const LifeDomainMatrixArchetype: React.FC<{
  metadata?: ArchetypeMetadataItem[];
  focusedDomain?: React.ReactNode;
  children: React.ReactNode;
  matrix?: React.ReactNode;
}> = ({ metadata = [], focusedDomain, children, matrix }) => (
  <div className="space-y-5">
    {metadata.length > 0 && (
      <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] px-4 py-3">
        <ArchetypeMetadataStrip items={metadata} className="border-b-0 pb-0" />
      </div>
    )}
    {focusedDomain}
    <div>{children}</div>
    {matrix}
  </div>
);

/** 6. Temporal Convergence Archetype (Dark Observatory Clock Swimlane + Transit Grid + Transitions) */
export const TemporalConvergenceArchetype: React.FC<{
  timeline: React.ReactNode;
  metadata?: ArchetypeMetadataItem[];
  children?: React.ReactNode;
  secondary?: React.ReactNode;
}> = ({ timeline, metadata = [], children, secondary }) => (
  <div className="space-y-5">
    {timeline}
    {metadata.length > 0 && (
      <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] px-4 py-3">
        <ArchetypeMetadataStrip items={metadata} className="border-b-0 pb-0" />
      </div>
    )}
    {children}
    {secondary}
  </div>
);

/** 7. Evidence Audit Archetype (Readiness Status + Conflict/Modification Ledgers + Sensitivity) */
export const EvidenceAuditArchetype: React.FC<BaseArchetypeProps> = ({
  metadata = [],
  controls,
  children,
  secondary,
}) => (
  <div className="space-y-5">
    {(metadata.length > 0 || controls) && (
      <div className="rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] p-4 space-y-2.5">
        {metadata.length > 0 && <ArchetypeMetadataStrip items={metadata} />}
        {controls}
      </div>
    )}
    <div className="space-y-5">{children}</div>
    {secondary && <div className="space-y-4">{secondary}</div>}
  </div>
);
