import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Maximize2,
  Minimize2,
  RefreshCw,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';

import { humanizeCopyText } from './humanizeIntelligence';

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

export interface DependencyFlowEdge {
  fromId: string;
  toId: string;
  kind?: 'primary' | 'mutual' | 'backup' | 'bottleneck';
  label?: string;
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
  edges?: DependencyFlowEdge[];
  cycles?: DependencyCycleHub[];
  isLabMode?: boolean;
  onSelectEntity?: (entityRef: string) => void;
}

interface PositionedNode {
  node: DependencyFlowNode;
  x: number;
  y: number;
}

const DependencyFlowView: React.FC<DependencyFlowViewProps> = ({
  title = 'Directed Dependency & Cycle Basin Architecture',
  subtitle = 'Interactive topology preserves cyclical feedback loops, bottlenecks, and independent backup routes.',
  nodes,
  edges,
  cycles = [],
  isLabMode = false,
  onSelectEntity,
}) => {
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [dragOrigin, setDragOrigin] = useState<{ x: number; y: number } | null>(null);
  const [expandedModal, setExpandedModal] = useState(false);

  const groupedByTier = useMemo(() => {
    const map = new Map<number, DependencyFlowNode[]>();
    for (const node of nodes) {
      const t = Math.max(0, node.tier);
      const list = map.get(t) || [];
      list.push(node);
      map.set(t, list);
    }
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
  }, [nodes]);

  const svgWidth = 840;
  const svgHeight = 360;

  // Deterministic clean tier-column layout for SVG graph
  const { positionedNodes, derivedEdges, nodeById, connectedSet } = useMemo(() => {
    const positions: PositionedNode[] = [];
    const byId = new Map<string, PositionedNode>();
    const byLabel = new Map<string, DependencyFlowNode>();

    for (const n of nodes) {
      byLabel.set(n.label.toLowerCase(), n);
      byLabel.set(n.id.toLowerCase(), n);
    }

    const tierCount = Math.max(1, groupedByTier.length);
    const colSpacing = tierCount === 1 ? 0 : (svgWidth - 180) / (tierCount - 1);

    groupedByTier.forEach(([, tierNodes], tierIndex) => {
      const x = tierCount === 1 ? svgWidth / 2 : 90 + tierIndex * colSpacing;
      const rowCount = tierNodes.length;
      const topPad = 48;
      const usableH = svgHeight - 96;
      const stepY = rowCount <= 1 ? 0 : usableH / (rowCount - 1);

      tierNodes.forEach((n, rowIdx) => {
        const y = rowCount <= 1 ? svgHeight / 2 : topPad + rowIdx * stepY;
        const pos = { node: n, x, y };
        positions.push(pos);
        byId.set(n.id, pos);
      });
    });

    const computedEdges: DependencyFlowEdge[] = edges ? [...edges] : [];
    const seenEdge = new Set<string>(
      computedEdges.map((e) => `${e.fromId}->${e.toId}:${e.kind || 'primary'}`)
    );

    // Derive targetLabel edges automatically when explicit edges aren't provided
    if (!edges) {
      for (const n of nodes) {
        if (!n.targetLabel) continue;
        const target = byLabel.get(n.targetLabel.toLowerCase());
        if (target && target.id !== n.id) {
          const kind = n.isBottleneck
            ? 'bottleneck'
            : n.hasDisjointBackup
            ? 'backup'
            : 'primary';
          const key = `${n.id}->${target.id}:${kind}`;
          if (!seenEdge.has(key)) {
            seenEdge.add(key);
            computedEdges.push({ fromId: n.id, toId: target.id, kind });
          }
        }
      }

      // Connect Tarjan cycle members with mutual exchange arcs
      for (const cyc of cycles) {
        for (let i = 0; i < cyc.members.length; i++) {
          const a = byLabel.get(cyc.members[i].toLowerCase());
          const b = byLabel.get(cyc.members[(i + 1) % cyc.members.length].toLowerCase());
          if (a && b && a.id !== b.id) {
            const key = `${a.id}->${b.id}:mutual`;
            if (!seenEdge.has(key)) {
              seenEdge.add(key);
              computedEdges.push({ fromId: a.id, toId: b.id, kind: 'mutual' });
            }
          }
        }
      }
    }

    const connected = new Set<string>();
    if (focusedId) {
      connected.add(focusedId);
      for (const e of computedEdges) {
        if (e.fromId === focusedId) connected.add(e.toId);
        if (e.toId === focusedId) connected.add(e.fromId);
      }
    }

    return {
      positionedNodes: positions,
      derivedEdges: computedEdges,
      nodeById: byId,
      connectedSet: connected,
    };
  }, [cycles, edges, focusedId, groupedByTier, nodes]);

  const focusedNode = focusedId ? nodeById.get(focusedId)?.node || null : null;

  const resetViewport = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setFocusedId(null);
  };

  const renderSvgTopology = (tall = false) => (
    <div className="rounded-2xl border border-[#DED6C8] bg-[#F7F4EE]/80 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DED6C8] bg-[#FDFBF7] px-3 py-2">
        <span className="text-[11px] font-medium text-[#716B60]">
          {focusedNode
            ? `Focused: ${focusedNode.label} (${connectedSet.size} linked nodes)`
            : 'Click any node to highlight dependency path · Drag canvas to pan'}
        </span>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.7, Number((z - 0.15).toFixed(2))))}
            aria-label="Zoom out topology graph"
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#DED6C8] bg-[#F7F4EE] text-[#302E29] hover:border-[#A68B5E] cursor-pointer"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.8, Number((z + 0.15).toFixed(2))))}
            aria-label="Zoom in topology graph"
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#DED6C8] bg-[#F7F4EE] text-[#302E29] hover:border-[#A68B5E] cursor-pointer"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={resetViewport}
            aria-label="Reset topology view"
            className="inline-flex h-7 items-center gap-1 rounded-lg border border-[#DED6C8] bg-[#F7F4EE] px-2 text-[10.5px] font-medium text-[#302E29] hover:border-[#A68B5E] cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Reset</span>
          </button>
          {!expandedModal && (
            <button
              type="button"
              onClick={() => setExpandedModal(true)}
              aria-label="Expand topology graph full screen"
              className="inline-flex h-7 items-center gap-1 rounded-lg border border-[#DED6C8] bg-[#F7F4EE] px-2 text-[10.5px] font-medium text-[#302E29] hover:border-[#A68B5E] cursor-pointer"
            >
              <Maximize2 className="h-3 w-3" />
              <span className="hidden sm:inline">Expand</span>
            </button>
          )}
        </div>
      </div>

      <svg
        viewBox={`0 0 ${svgWidth} ${svgHeight}`}
        onMouseDown={(e) => setDragOrigin({ x: e.clientX - pan.x, y: e.clientY - pan.y })}
        onMouseMove={(e) => {
          if (!dragOrigin) return;
          setPan({ x: e.clientX - dragOrigin.x, y: e.clientY - dragOrigin.y });
        }}
        onMouseUp={() => setDragOrigin(null)}
        onMouseLeave={() => setDragOrigin(null)}
        className={`w-full select-none ${tall ? 'h-[65dvh]' : 'h-[260px] sm:h-[320px]'} ${
          dragOrigin ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        <defs>
          <marker
            id="ci-arrow-primary"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#A68B5E" />
          </marker>
          <marker
            id="ci-arrow-bottleneck"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#A65349" />
          </marker>
          <marker
            id="ci-arrow-backup"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#477D64" />
          </marker>
          <marker
            id="ci-arrow-mutual"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#8D829F" />
          </marker>
        </defs>

        <g
          transform={`translate(${pan.x + (svgWidth * (1 - zoom)) / 2}, ${
            pan.y + (svgHeight * (1 - zoom)) / 2
          }) scale(${zoom})`}
        >
          {/* Tier Column Headers */}
          {groupedByTier.map(([tier], tierIndex) => {
            const tierCount = Math.max(1, groupedByTier.length);
            const colSpacing = tierCount === 1 ? 0 : (svgWidth - 180) / (tierCount - 1);
            const x = tierCount === 1 ? svgWidth / 2 : 90 + tierIndex * colSpacing;
            return (
              <text
                key={`hdr-${tier}`}
                x={x}
                y={20}
                textAnchor="middle"
                fontSize="10"
                fontWeight={600}
                fill="#716B60"
                fontFamily="DM Sans, Plus Jakarta Sans, sans-serif"
              >
                {tier === 0 ? 'BASIN / CORE' : `HOP ${tier}`}
              </text>
            );
          })}

          {/* Directed Edges & Mutual Curves */}
          {derivedEdges.map((edge, idx) => {
            const from = nodeById.get(edge.fromId);
            const to = nodeById.get(edge.toId);
            if (!from || !to) return null;

            const isHighlighted =
              !focusedId || edge.fromId === focusedId || edge.toId === focusedId;
            const stroke =
              edge.kind === 'bottleneck'
                ? '#A65349'
                : edge.kind === 'backup'
                ? '#477D64'
                : edge.kind === 'mutual'
                ? '#8D829F'
                : '#A68B5E';
            const marker =
              edge.kind === 'bottleneck'
                ? 'url(#ci-arrow-bottleneck)'
                : edge.kind === 'backup'
                ? 'url(#ci-arrow-backup)'
                : edge.kind === 'mutual'
                ? 'url(#ci-arrow-mutual)'
                : 'url(#ci-arrow-primary)';

            const dx = to.x - from.x;
            const dy = to.y - from.y;
            const dist = Math.max(1, Math.hypot(dx, dy));
            const r = 24;
            const sx = from.x + (dx / dist) * r;
            const sy = from.y + (dy / dist) * r;
            const ex = to.x - (dx / dist) * (r + 5);
            const ey = to.y - (dy / dist) * (r + 5);

            const cx = (sx + ex) / 2 - dy * 0.16;
            const cy = (sy + ey) / 2 + dx * 0.12;

            return (
              <path
                key={`${edge.fromId}-${edge.toId}-${idx}`}
                d={`M ${sx} ${sy} Q ${cx} ${cy} ${ex} ${ey}`}
                fill="none"
                stroke={stroke}
                strokeWidth={isHighlighted ? 2 : 1.1}
                strokeOpacity={isHighlighted ? 0.85 : 0.2}
                strokeDasharray={edge.kind === 'backup' ? '4 3' : undefined}
                markerEnd={marker}
              />
            );
          })}

          {/* Topology Nodes */}
          {positionedNodes.map(({ node, x, y }) => {
            const isDimmed = Boolean(focusedId && !connectedSet.has(node.id));
            const isFocused = focusedId === node.id;

            const stroke = node.isBottleneck
              ? '#A65349'
              : node.isCycleMember
              ? '#8D829F'
              : node.hasDisjointBackup
              ? '#477D64'
              : '#A68B5E';
            const fill = isFocused ? '#E9DDC7' : '#FDFBF7';

            return (
              <g
                key={node.id}
                opacity={isDimmed ? 0.3 : 1}
                onClick={() => setFocusedId((prev) => (prev === node.id ? null : node.id))}
                onDoubleClick={() => onSelectEntity?.(node.entityRef)}
                className="cursor-pointer"
              >
                {node.isCycleMember && (
                  <circle
                    cx={x}
                    cy={y}
                    r={27}
                    fill="none"
                    stroke="#B99A53"
                    strokeWidth={1.25}
                    strokeDasharray="3 3"
                  />
                )}
                <rect
                  x={x - 42}
                  y={y - 18}
                  width={84}
                  height={36}
                  rx={12}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={isFocused ? 2.2 : 1.4}
                />
                <text
                  x={x}
                  y={y - 1}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight={600}
                  fill="#302E29"
                  fontFamily="Plus Jakarta Sans, DM Sans, sans-serif"
                >
                  {node.label.length > 12 ? `${node.label.slice(0, 11)}…` : node.label}
                </text>
                <text
                  x={x}
                  y={y + 12}
                  textAnchor="middle"
                  fontSize="9"
                  fill={stroke}
                  fontFamily="DM Sans, Plus Jakarta Sans, sans-serif"
                >
                  {node.isBottleneck
                    ? '▲ Bottleneck'
                    : node.isCycleMember
                    ? '⟳ Cycle'
                    : node.hasDisjointBackup
                    ? '✓ Backup'
                    : node.isTerminal
                    ? '◆ Basin'
                    : `Tier ${node.tier}`}
                </text>
              </g>
            );
          })}
        </g>
      </svg>

      {focusedNode && onSelectEntity && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#DED6C8] bg-[#FDFBF7] px-3.5 py-2 text-xs">
          <span className="text-[#302E29]">
            <strong>{focusedNode.label}</strong>
            {focusedNode.note ? ` — ${humanizeCopyText(focusedNode.note, isLabMode)}` : ''}
          </span>
          <button
            type="button"
            onClick={() => onSelectEntity(focusedNode.entityRef)}
            className="rounded-lg bg-[#37342E] px-3 py-1 text-[11px] font-medium text-[#F7F4EE] hover:bg-[#302E29] cursor-pointer"
          >
            Inspect Entity Lineage
          </button>
        </div>
      )}
    </div>
  );

  return (
    <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-4 sm:p-5 space-y-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h3 className="ci-display text-[17px] font-semibold tracking-tight text-[#302E29]">
            {title}
          </h3>
          <p className="text-xs text-[#716B60]">{subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#716B60]">
          <span className="inline-flex items-center gap-1 text-[#A65349]">
            <span aria-hidden="true" className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif]">
              ▲
            </span>
            <span>Bottleneck</span>
          </span>
          <span className="inline-flex items-center gap-1 text-[#477D64]">
            <span aria-hidden="true" className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif]">
              ✓
            </span>
            <span>Disjoint Backup</span>
          </span>
          <span className="inline-flex items-center gap-1 text-[#5C536B]">
            <RefreshCw className="h-3 w-3" />
            <span>{isLabMode ? 'Tarjan Cycle Hub' : 'Mutual Exchange Hub'}</span>
          </span>
        </div>
      </div>

      {cycles.length > 0 && (
        <div className="space-y-2">
          <p className="text-[11px] uppercase tracking-wider text-[#716B60] font-semibold">
            {isLabMode
              ? `Tarjan Strongly Connected Cycle Basins (${cycles.length})`
              : `Mutual Exchange Loops (${cycles.length})`}
          </p>
          <div className="flex flex-wrap gap-2">
            {cycles.map((c) => (
              <div
                key={c.id}
                className="inline-flex items-center gap-2 rounded-2xl border border-[#8D829F]/40 bg-[#8D829F]/[0.08] px-3.5 py-2 text-xs text-[#302E29]"
              >
                <RefreshCw className="h-3.5 w-3.5 text-[#8D829F] shrink-0" />
                <span className="font-medium">{c.label}:</span>
                <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[11px] text-[#716B60]">
                  {c.members.join(' ⇄ ')}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {nodes.length > 0 && renderSvgTopology(false)}

      {groupedByTier.length === 0 ? (
        <p className="text-xs text-[#716B60]">No directed dependency hops to display.</p>
      ) : (
        <div className="space-y-3">
          {groupedByTier.map(([tier, tierNodes]) => (
            <div
              key={tier}
              className="rounded-2xl border border-[#DED6C8] bg-[#F7F4EE]/75 p-3.5 space-y-2.5"
            >
              <p className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[10px] uppercase tracking-wider text-[#716B60]">
                {tier === 0
                  ? 'Tier 0 · Terminal Basin / Self-Disposited'
                  : `Tier ${tier} · ${tier}-Hop Pathway`}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {tierNodes.map((node) => (
                  <button
                    key={node.id}
                    type="button"
                    onClick={() => onSelectEntity?.(node.entityRef)}
                    className={`rounded-xl border p-3 text-left transition-colors ${
                      node.isBottleneck
                        ? 'border-[#C47C6E]/55 bg-[#FDFBF7] hover:border-[#A65349]'
                        : node.isCycleMember
                        ? 'border-[#8D829F]/55 bg-[#FDFBF7] hover:border-[#8D829F]'
                        : 'border-[#DED6C8] bg-[#FDFBF7] hover:border-[#A68B5E]'
                    } ${onSelectEntity ? 'cursor-pointer' : 'cursor-default'}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-[#302E29]">
                        <span>{node.label}</span>
                        {node.targetLabel && (
                          <>
                            <ArrowRight className="h-3 w-3 text-[#716B60]" />
                            <span className="text-[#716B60]">{node.targetLabel}</span>
                          </>
                        )}
                      </span>
                      <span className="inline-flex items-center gap-1 font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[11px] shrink-0">
                        {node.isBottleneck && (
                          <span title="Bottleneck dependency" className="text-[#A65349]">
                            ▲
                          </span>
                        )}
                        {node.hasDisjointBackup && (
                          <span title="Disjoint backup available" className="text-[#477D64]">
                            ✓
                          </span>
                        )}
                      </span>
                    </div>
                    {node.note && (
                      <p className="mt-1 text-[11px] text-[#716B60] leading-snug line-clamp-2">
                        {humanizeCopyText(node.note, isLabMode)}
                      </p>
                    )}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Full-Screen Expand Modal for Mobile / Complex Charts */}
      {expandedModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Expanded Dependency Topology"
          className="fixed inset-0 z-50 flex flex-col bg-[#F7F4EE] p-4 sm:p-6"
        >
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#DED6C8]">
            <div>
              <h3 className="ci-display text-lg font-semibold text-[#302E29]">
                {title}
              </h3>
              <p className="text-xs text-[#716B60]">{subtitle}</p>
            </div>
            <button
              type="button"
              onClick={() => setExpandedModal(false)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#DED6C8] bg-[#FDFBF7] px-3 py-1.5 text-xs font-medium text-[#302E29] cursor-pointer"
            >
              <Minimize2 className="h-3.5 w-3.5" />
              <span>Close</span>
            </button>
          </div>
          <div className="mt-4 flex-1 min-h-0">{renderSvgTopology(true)}</div>
        </div>
      )}
    </div>
  );
};

export default DependencyFlowView;
