import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  GitBranch,
  ListTree,
  Maximize2,
  Minimize2,
  RefreshCw,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';

import { humanizeCopyText } from './humanizeIntelligence';
import { SlidingSegmentedControl } from './ui/SlidingSegmentedControl';
import { useContainerBreakpoint } from './ui/useContainerBreakpoint';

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
  kind?: 'primary' | 'mutual' | 'backup' | 'bottleneck' | 'aspect' | 'stellar';
  label?: string;
  /** Optional validated canonical scalar; stroke width only varies when explicitly provided. */
  weight?: number | null;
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

const EDGE_COLOR: Record<NonNullable<DependencyFlowEdge['kind']>, string> = {
  primary: '#B8965A',
  mutual: '#8D829F',
  backup: '#2D6A4F',
  bottleneck: '#9E4438',
  aspect: '#718B9B',
  stellar: '#A68B5E',
};

const EDGE_LABEL: Record<NonNullable<DependencyFlowEdge['kind']>, string> = {
  primary: 'Dispositor Link',
  mutual: 'Parivartana / Cycle',
  backup: 'Disjoint Backup',
  bottleneck: 'Bottleneck Conduit',
  aspect: 'Drishti Sightline',
  stellar: 'Stellar Link',
};

const DependencyFlowView: React.FC<DependencyFlowViewProps> = ({
  title = 'Directed Dependency & Cycle Basin Architecture',
  subtitle = 'Interactive topology preserves cyclical feedback loops, bottlenecks, and independent backup routes.',
  nodes,
  edges,
  cycles = [],
  isLabMode = false,
  onSelectEntity,
}) => {
  const { ref: containerRef, width: containerWidth } = useContainerBreakpoint<HTMLDivElement>(
    undefined,
    { trackWidth: true }
  );

  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [dragOrigin, setDragOrigin] = useState<{ x: number; y: number } | null>(null);
  const [expandedModal, setExpandedModal] = useState(false);
  const [userCompactMode, setUserCompactMode] = useState<'chain' | 'graph' | null>(null);

  const isCompactLayout = containerWidth > 0 && containerWidth < 620;
  const effectiveCompactMode: 'chain' | 'graph' = userCompactMode ?? 'chain';

  useEffect(() => {
    if (!expandedModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setExpandedModal(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [expandedModal]);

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

  // Deterministic tier-column layout + transitive upstream/downstream dependency chain traversal
  const {
    positionedNodes,
    derivedEdges,
    nodeById,
    connectedSet,
    upstreamIds,
    downstreamIds,
    highlightedEdgeKeys,
    edgeKindsPresent,
  } = useMemo(() => {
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

    if (!edges) {
      for (const n of nodes) {
        if (!n.targetLabel) continue;
        const target = byLabel.get(n.targetLabel.toLowerCase());
        if (target && target.id !== n.id) {
          const kind: DependencyFlowEdge['kind'] = n.isBottleneck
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

      // Connect Tarjan / mutual exchange cycle members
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

    // Build adjacency lists for transitive upstream & downstream traversal
    const outgoing = new Map<string, string[]>();
    const incoming = new Map<string, string[]>();
    const kindsSet = new Set<NonNullable<DependencyFlowEdge['kind']>>();

    for (const e of computedEdges) {
      kindsSet.add(e.kind || 'primary');
      const out = outgoing.get(e.fromId) || [];
      out.push(e.toId);
      outgoing.set(e.fromId, out);

      const inc = incoming.get(e.toId) || [];
      inc.push(e.fromId);
      incoming.set(e.toId, inc);
    }

    const upstream = new Set<string>();
    const downstream = new Set<string>();
    const connected = new Set<string>();
    const edgeHighlights = new Set<string>();

    if (focusedId) {
      connected.add(focusedId);

      // BFS upstream (nodes feeding into focusedId)
      const upQueue: string[] = [focusedId];
      while (upQueue.length > 0) {
        const curr = upQueue.shift()!;
        for (const prevId of incoming.get(curr) || []) {
          edgeHighlights.add(`${prevId}->${curr}`);
          if (prevId !== focusedId && !upstream.has(prevId)) {
            upstream.add(prevId);
            connected.add(prevId);
            upQueue.push(prevId);
          }
        }
      }

      // BFS downstream (nodes receiving from focusedId)
      const downQueue: string[] = [focusedId];
      while (downQueue.length > 0) {
        const curr = downQueue.shift()!;
        for (const nextId of outgoing.get(curr) || []) {
          edgeHighlights.add(`${curr}->${nextId}`);
          if (nextId !== focusedId && !downstream.has(nextId)) {
            downstream.add(nextId);
            connected.add(nextId);
            downQueue.push(nextId);
          }
        }
      }
    }

    return {
      positionedNodes: positions,
      derivedEdges: computedEdges,
      nodeById: byId,
      connectedSet: connected,
      upstreamIds: upstream,
      downstreamIds: downstream,
      highlightedEdgeKeys: edgeHighlights,
      edgeKindsPresent: Array.from(kindsSet),
    };
  }, [cycles, edges, focusedId, groupedByTier, nodes]);

  const focusedNode = focusedId ? nodeById.get(focusedId)?.node || null : null;

  const hasExplicitWeights = useMemo(
    () =>
      derivedEdges.some(
        (e) => typeof e.weight === 'number' && Number.isFinite(e.weight) && e.weight > 0
      ),
    [derivedEdges]
  );

  const maxEdgeWeight = useMemo(() => {
    if (!hasExplicitWeights) return 1;
    let m = 1;
    for (const e of derivedEdges) {
      if (typeof e.weight === 'number' && Number.isFinite(e.weight) && e.weight > m) {
        m = e.weight;
      }
    }
    return m;
  }, [derivedEdges, hasExplicitWeights]);

  const handleNodeActivate = (node: DependencyFlowNode) => {
    setFocusedId(node.id);
    onSelectEntity?.(node.entityRef);
  };

  const resetViewport = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setFocusedId(null);
  };

  const chainSummaryBar = focusedNode ? (
    <div className="border-t border-[#DED6C8] bg-gradient-to-r from-[#25221E] to-[#2F2B26] text-[#F4EFE6] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-1.5 ci-num tabular-nums text-[11px]">
          <span className="text-[#B8965A] uppercase tracking-wider">Chain Trace</span>
          <span className="text-[#F4EFE6]/50">·</span>
          <span className="text-[#F4EFE6]/80">
            {upstreamIds.size} upstream
          </span>
          <span className="text-[#F4EFE6]/50">→</span>
          <span className="font-semibold text-[#F4EFE6]">{focusedNode.label}</span>
          <span className="text-[#F4EFE6]/50">→</span>
          <span className="text-[#F4EFE6]/80">
            {downstreamIds.size} downstream
          </span>
        </div>
        {focusedNode.note && (
          <p className="text-[11px] text-[#F4EFE6]/75 leading-snug">
            {humanizeCopyText(focusedNode.note, isLabMode)}
          </p>
        )}
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => setFocusedId(null)}
          className="min-h-[34px] rounded-lg border border-[#F4EFE6]/[0.14] px-2.5 py-1 text-[11px] font-semibold text-[#F4EFE6]/85 hover:border-[#B8965A] cursor-pointer"
        >
          Clear Focus
        </button>
        {onSelectEntity && (
          <button
            type="button"
            onClick={() => onSelectEntity(focusedNode.entityRef)}
            className="min-h-[34px] rounded-lg bg-[#B8965A] px-3 py-1 text-[11px] font-extrabold text-[#25221E] hover:bg-[#C9A86B] cursor-pointer"
          >
            Inspect Lineage ↗
          </button>
        )}
      </div>
    </div>
  ) : null;

  const renderSvgTopology = (tall = false) => (
    <div className="rounded-2xl border border-[#DED6C8] bg-[#FAF7F2] overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DED6C8] bg-[#FDFBF7] px-3 py-2">
        <span className="text-[11px] font-medium text-[#8B8275]">
          {focusedNode
            ? `Focused: ${focusedNode.label} (${connectedSet.size} nodes in active chain)`
            : 'Click any node to highlight upstream & downstream chain and open Inspector'}
        </span>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.7, Number((z - 0.15).toFixed(2))))}
            aria-label="Zoom out topology graph"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#DED6C8] bg-[#F7F4EE] font-semibold text-[#3D3830] hover:border-[#B8965A] cursor-pointer"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.8, Number((z + 0.15).toFixed(2))))}
            aria-label="Zoom in topology graph"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#DED6C8] bg-[#F7F4EE] font-semibold text-[#3D3830] hover:border-[#B8965A] cursor-pointer"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={resetViewport}
            aria-label="Reset topology view"
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#DED6C8] bg-[#F7F4EE] px-2.5 text-[11px] font-semibold text-[#3D3830] hover:border-[#B8965A] cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Reset</span>
          </button>
          {!expandedModal && (
            <button
              type="button"
              onClick={() => setExpandedModal(true)}
              aria-label="Expand topology graph full screen"
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#DED6C8] bg-[#F7F4EE] px-2.5 text-[11px] font-bold text-[#3D3830] hover:border-[#B8965A] cursor-pointer"
            >
              <Maximize2 className="h-3 w-3" />
              <span className="ci-cq-hide-narrow">Expand</span>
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
        onTouchStart={(e) => {
          if (e.touches.length === 1) {
            const t = e.touches[0];
            setDragOrigin({ x: t.clientX - pan.x, y: t.clientY - pan.y });
          }
        }}
        onTouchMove={(e) => {
          if (!dragOrigin || e.touches.length !== 1) return;
          const t = e.touches[0];
          setPan({ x: t.clientX - dragOrigin.x, y: t.clientY - dragOrigin.y });
        }}
        onTouchEnd={() => setDragOrigin(null)}
        onTouchCancel={() => setDragOrigin(null)}
        className={`w-full touch-none select-none ${tall ? 'h-[65dvh]' : 'ci-cq-dep-svg'} ${
          dragOrigin ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        <defs>
          {(Object.keys(EDGE_COLOR) as Array<keyof typeof EDGE_COLOR>).map((k) => (
            <marker
              key={k}
              id={`ci-arrow-${k}`}
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill={EDGE_COLOR[k]} />
            </marker>
          ))}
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
                y={22}
                textAnchor="middle"
                fontSize="10"
                fontWeight={600}
                fill="#8B8275"
                fontFamily="var(--cc-font-body)"
              >
                {tier === 0 ? 'BASIN / CORE' : `HOP ${tier}`}
              </text>
            );
          })}

          {/* Directed Edges — Categorical encoding; thickness varies ONLY when edge.weight is an explicit canonical scalar */}
          {derivedEdges.map((edge, idx) => {
            const from = nodeById.get(edge.fromId);
            const to = nodeById.get(edge.toId);
            if (!from || !to) return null;

            const kind = edge.kind || 'primary';
            const edgeKey = `${edge.fromId}->${edge.toId}`;
            const isHighlighted = !focusedId || highlightedEdgeKeys.has(edgeKey);
            const stroke = EDGE_COLOR[kind];
            const marker = `url(#ci-arrow-${kind})`;
            const dash =
              kind === 'backup'
                ? '5 3'
                : kind === 'aspect'
                ? '3 3'
                : kind === 'stellar'
                ? '7 3 2 3'
                : undefined;

            const baseStrokeWidth =
              hasExplicitWeights && typeof edge.weight === 'number' && Number.isFinite(edge.weight)
                ? 1.4 + (edge.weight / maxEdgeWeight) * 1.8
                : 1.7;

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
                key={`${edge.fromId}-${edge.toId}-${kind}-${idx}`}
                d={`M ${sx} ${sy} Q ${cx} ${cy} ${ex} ${ey}`}
                fill="none"
                stroke={stroke}
                strokeWidth={baseStrokeWidth}
                strokeOpacity={isHighlighted ? 0.9 : 0.14}
                strokeDasharray={dash}
                markerEnd={marker}
              />
            );
          })}

          {/* Topology Nodes */}
          {positionedNodes.map(({ node, x, y }) => {
            const isDimmed = Boolean(focusedId && !connectedSet.has(node.id));
            const isFocused = focusedId === node.id;
            const isUpstream = upstreamIds.has(node.id);
            const isDownstream = downstreamIds.has(node.id);

            const stroke = node.isBottleneck
              ? '#9E4438'
              : node.isCycleMember
              ? '#8D829F'
              : node.hasDisjointBackup
              ? '#2D6A4F'
              : '#B8965A';
            const fill = isFocused
              ? '#25221E'
              : isUpstream || isDownstream
              ? '#EFE7D8'
              : '#FDFBF7';
            const textFill = isFocused ? '#F4EFE6' : '#3D3830';
            const subTextFill = isFocused ? '#B8965A' : stroke;

            return (
              <g
                key={node.id}
                opacity={isDimmed ? 0.28 : 1}
                onClick={() => handleNodeActivate(node)}
                className="cursor-pointer"
              >
                {node.isCycleMember && (
                  <circle
                    cx={x}
                    cy={y}
                    r={28}
                    fill="none"
                    stroke="#B8965A"
                    strokeWidth={1.2}
                    strokeDasharray="3 3"
                  />
                )}
                <rect
                  x={x - 44}
                  y={y - 19}
                  width={88}
                  height={38}
                  rx={10}
                  fill={fill}
                  stroke={isFocused ? '#B8965A' : stroke}
                  strokeWidth={isFocused ? 2.1 : 1.4}
                />
                <text
                  x={x}
                  y={y - 1}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight={600}
                  fill={textFill}
                  fontFamily="var(--cc-font-body)"
                >
                  {node.label.length > 12 ? `${node.label.slice(0, 11)}…` : node.label}
                </text>
                <text
                  x={x}
                  y={y + 12}
                  textAnchor="middle"
                  fontSize="9"
                  fill={subTextFill}
                  fontFamily="var(--cc-font-body)"
                >
                  {isUpstream
                    ? '↑ Feeder'
                    : isDownstream
                    ? '↓ Target'
                    : node.isBottleneck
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

      {chainSummaryBar}
    </div>
  );

  // Mobile-first crisp Chain / List view + Tier breakdown
  const renderTierChainList = () => (
    <div className="divide-y divide-[#DED6C8] border-t border-b border-[#DED6C8]">
      {groupedByTier.map(([tier, tierNodes]) => (
        <div key={tier} className="py-3 space-y-2">
          <p className="ci-num tabular-nums text-[10.5px] uppercase tracking-wider text-[#8B8275]">
            {tier === 0
              ? 'Tier 0 · Terminal Basin / Core Anchor'
              : `Tier ${tier} · ${tier}-Hop Pathway`}
          </p>
          <div className="ci-cq-grid-3 gap-2">
            {tierNodes.map((node) => {
              const isFocused = focusedId === node.id;
              const isUpstream = upstreamIds.has(node.id);
              const isDownstream = downstreamIds.has(node.id);
              const isDimmed = Boolean(focusedId && !connectedSet.has(node.id));
              return (
                <button
                  key={node.id}
                  type="button"
                  onClick={() => handleNodeActivate(node)}
                  className={`min-h-[48px] rounded-xl border px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                    isFocused
                      ? 'border-[#25221E] bg-[#25221E] text-[#F4EFE6]'
                      : isUpstream || isDownstream
                      ? 'border-[#B8965A] bg-[#EFE7D8]/70 text-[#3D3830]'
                      : node.isBottleneck
                      ? 'border-[#9E4438]/40 bg-[#FDFBF7] hover:border-[#9E4438] text-[#3D3830]'
                      : node.isCycleMember
                      ? 'border-[#8D829F]/60 bg-[#FDFBF7] hover:border-[#8D829F] text-[#3D3830]'
                      : 'border-[#DED6C8] bg-[#FDFBF7] hover:border-[#B8965A] text-[#3D3830]'
                  } ${isDimmed ? 'opacity-45' : 'opacity-100'}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[13px] font-bold">
                      <span>{node.label}</span>
                      {node.targetLabel && (
                        <>
                          <ArrowRight
                            className={`h-3 w-3 ${
                              isFocused ? 'text-[#B8965A]' : 'text-[#8B8275]'
                            }`}
                          />
                          <span
                            className={isFocused ? 'text-[#F4EFE6]/80' : 'text-[#8B8275]'}
                          >
                            {node.targetLabel}
                          </span>
                        </>
                      )}
                    </span>
                    <span className="ci-num tabular-nums text-[10.5px] font-bold shrink-0">
                      {isFocused
                        ? 'FOCUSED'
                        : isUpstream
                        ? '↑ UPSTREAM'
                        : isDownstream
                        ? '↓ TARGET'
                        : node.isBottleneck
                        ? '▲ BN'
                        : node.hasDisjointBackup
                        ? '✓ SAFE'
                        : node.isCycleMember
                        ? '⟳ CYC'
                        : ''}
                    </span>
                  </div>
                  {node.note && (
                    <p
                      className={`mt-1 text-[11px] leading-snug line-clamp-2 ${
                        isFocused ? 'text-[#F4EFE6]/75' : 'text-[#8B8275]'
                      }`}
                    >
                      {humanizeCopyText(node.note, isLabMode)}
                    </p>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <div
      ref={containerRef}
      className="ci-cq min-w-0 max-w-full rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] ci-cq-card-pad space-y-4"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h3 className="ci-display text-[18px] font-semibold tracking-tight text-[#3D3830]">
            {title}
          </h3>
          <p className="text-xs text-[#8B8275]">{subtitle}</p>
        </div>

        {/* Categorical Edge & Node Legend */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#8B8275]">
          {edgeKindsPresent.map((k) => (
            <span key={k} className="inline-flex items-center gap-1.5">
              <svg width="18" height="8" aria-hidden="true">
                <line
                  x1="0"
                  y1="4"
                  x2="18"
                  y2="4"
                  stroke={EDGE_COLOR[k]}
                  strokeWidth="2"
                  strokeDasharray={
                    k === 'backup'
                      ? '4 2'
                      : k === 'aspect'
                      ? '2 2'
                      : k === 'stellar'
                      ? '5 2 2 2'
                      : undefined
                  }
                />
              </svg>
              <span>{EDGE_LABEL[k]}</span>
            </span>
          ))}
        </div>
      </div>

      {cycles.length > 0 && (
        <div className="space-y-1.5">
          <p className="ci-num tabular-nums text-[10.5px] uppercase tracking-wider text-[#8B8275]">
            {isLabMode
              ? `Tarjan Strongly Connected Cycle Basins (${cycles.length})`
              : `Mutual Exchange Loops (${cycles.length})`}
          </p>
          <div className="flex flex-wrap gap-2">
            {cycles.map((c) => (
              <div
                key={c.id}
                className="inline-flex items-center gap-2 rounded-xl border border-[#8D829F]/40 bg-[#F7F4EE] px-3 py-1.5 text-xs text-[#3D3830]"
              >
                <RefreshCw className="h-3.5 w-3.5 text-[#8D829F] shrink-0" />
                <span className="font-medium">{c.label}:</span>
                <span className="ci-num tabular-nums text-[11px] text-[#8B8275]">
                  {(Array.isArray(c.members) ? c.members : []).join(' ⇄ ')}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* < 620px Container Segmented View Switcher: Crisp Chain List vs Topology Graph */}
      {isCompactLayout && nodes.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <span className="ci-num tabular-nums text-[10px] uppercase tracking-wider text-[#8B8275]">
            View Mode
          </span>
          <SlidingSegmentedControl
            size="sm"
            variant="oat-bar"
            shape="pill"
            layout="scroll"
            ariaLabel="Dependency view mode"
            activeId={effectiveCompactMode}
            onChange={(id) => setUserCompactMode(id as 'chain' | 'graph')}
            items={[
              { id: 'chain', label: 'Chain List', icon: ListTree },
              { id: 'graph', label: 'Graph', icon: GitBranch },
            ]}
          />
        </div>
      )}

      {/* Wide containers (>=620px) show SVG + Tier Chain List; Narrow containers (<620px) switch cleanly */}
      {nodes.length > 0 && (!isCompactLayout || effectiveCompactMode === 'graph') && (
        <div>{renderSvgTopology(false)}</div>
      )}

      {isCompactLayout && effectiveCompactMode === 'chain' && focusedNode && (
        <div className="rounded-xl overflow-hidden border border-[#DED6C8]">
          {chainSummaryBar}
        </div>
      )}

      {groupedByTier.length === 0 ? (
        <p className="text-xs text-[#8B8275]">No directed dependency hops to display.</p>
      ) : (
        (!isCompactLayout || effectiveCompactMode === 'chain') && (
          <div>{renderTierChainList()}</div>
        )
      )}

      {/* Full-Screen Expand Modal for Mobile / Dense Charts */}
      {expandedModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Expanded Dependency Topology"
          className="ci-cq fixed inset-0 z-50 flex flex-col bg-[#FAF7F2] ci-cq-card-pad"
        >
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#DED6C8]">
            <div>
              <h3 className="ci-display text-lg font-semibold text-[#3D3830]">
                {title}
              </h3>
              <p className="text-xs text-[#8B8275]">{subtitle}</p>
            </div>
            <button
              type="button"
              onClick={() => setExpandedModal(false)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#DED6C8] bg-[#FDFBF7] px-3.5 py-1.5 text-xs font-semibold text-[#3D3830] hover:border-[#B8965A] cursor-pointer"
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
