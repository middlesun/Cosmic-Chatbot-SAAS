import React from 'react';
import { ArrowRight, RefreshCw } from 'lucide-react';

export interface DependencyFlowNode {
  id: string;
  label: string;
  targetLabel?: string;
  tier: number;
  entityRef: string;
  isBottleneck?: boolean;
  hasDisjointBackup?: boolean;
  isCycleMember?: boolean;
  isTerminal?: boolean;
  note?: string;
}

export interface DependencyCycleHub {
  id: string;
  members: string[];
  label: string;
}

export interface DependencyFlowViewProps {
  title?: string;
  subtitle?: string;
  nodes: DependencyFlowNode[];
  cycles?: DependencyCycleHub[];
  onSelectEntity?: (entityRef: string) => void;
}

const DependencyFlowView: React.FC<DependencyFlowViewProps> = ({
  title = 'Directed Dependency & Cycle Basin Architecture',
  subtitle = 'Ordered swimlanes keep cyclic feedback loops explicit instead of breaking chains.',
  nodes,
  cycles = [],
  onSelectEntity,
}) => {
  const groupedByTier = React.useMemo(() => {
    const map = new Map<number, DependencyFlowNode[]>();
    for (const node of nodes) {
      const t = Math.max(0, node.tier);
      const list = map.get(t) || [];
      list.push(node);
      map.set(t, list);
    }
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
  }, [nodes]);

  return (
    <div className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 space-y-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h3 className="font-['Cormorant_Garamond',serif] text-xl font-medium text-[#3D3830]">
            {title}
          </h3>
          <p className="text-xs text-[#8B8275]">{subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#5C5449]">
          <span className="inline-flex items-center gap-1 text-[#7A3E36]">
            <span aria-hidden="true" className="font-['JetBrains_Mono',monospace]">▲</span>
            <span>Bottleneck</span>
          </span>
          <span className="inline-flex items-center gap-1 text-[#2D6A4F]">
            <span aria-hidden="true" className="font-['JetBrains_Mono',monospace]">✓</span>
            <span>Disjoint Backup</span>
          </span>
          <span className="inline-flex items-center gap-1 text-[#8B6926]">
            <RefreshCw className="h-3 w-3" />
            <span>Tarjan Cycle Hub</span>
          </span>
        </div>
      </div>

      {cycles.length > 0 && (
        <div className="space-y-2">
          <p className="text-[11px] uppercase tracking-wider text-[#8B8275] font-medium">
            Tarjan Strongly Connected Cycle Basins ({cycles.length})
          </p>
          <div className="flex flex-wrap gap-2.5">
            {cycles.map((c) => (
              <div
                key={c.id}
                className="inline-flex items-center gap-2 rounded-2xl border border-[#B8965A]/40 bg-[#F7F0E2] px-3.5 py-2 text-xs text-[#3D3830]"
              >
                <RefreshCw className="h-3.5 w-3.5 text-[#8B6926] shrink-0" />
                <span className="font-medium">{c.label}:</span>
                <span className="font-['JetBrains_Mono',monospace] text-[11px] text-[#5C5449]">
                  {c.members.join(' ⇄ ')}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {groupedByTier.length === 0 ? (
        <p className="text-xs text-[#8B8275]">No directed dependency hops to display.</p>
      ) : (
        <div className="space-y-3">
          {groupedByTier.map(([tier, tierNodes]) => (
            <div
              key={tier}
              className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-3.5 space-y-2.5"
            >
              <p className="font-['JetBrains_Mono',monospace] text-[10px] uppercase tracking-wider text-[#8B8275]">
                {tier === 0 ? 'Tier 0 · Terminal Basin / Self-Disposited' : `Tier ${tier} · ${tier}-Hop Pathway`}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {tierNodes.map((node) => (
                  <button
                    key={node.id}
                    type="button"
                    onClick={() => onSelectEntity?.(node.entityRef)}
                    className={`rounded-xl border p-3 text-left transition-colors ${
                      node.isBottleneck
                        ? 'border-[#7A3E36]/35 bg-[#FDFBF7] hover:border-[#7A3E36]'
                        : node.isCycleMember
                        ? 'border-[#B8965A]/45 bg-[#FDFBF7] hover:border-[#B8965A]'
                        : 'border-[#3D3830]/12 bg-[#FDFBF7] hover:border-[#3D3830]/35'
                    } ${onSelectEntity ? 'cursor-pointer' : 'cursor-default'}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-[#3D3830]">
                        <span>{node.label}</span>
                        {node.targetLabel && (
                          <>
                            <ArrowRight className="h-3 w-3 text-[#8B8275]" />
                            <span className="text-[#5C5449]">{node.targetLabel}</span>
                          </>
                        )}
                      </span>
                      <span className="inline-flex items-center gap-1 font-['JetBrains_Mono',monospace] text-[11px] shrink-0">
                        {node.isBottleneck && (
                          <span title="Bottleneck dependency" className="text-[#7A3E36]">
                            ▲
                          </span>
                        )}
                        {node.hasDisjointBackup && (
                          <span title="Disjoint backup available" className="text-[#2D6A4F]">
                            ✓
                          </span>
                        )}
                      </span>
                    </div>
                    {node.note && (
                      <p className="mt-1 text-[11px] text-[#8B8275] leading-snug line-clamp-2">
                        {node.note}
                      </p>
                    )}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default DependencyFlowView;
