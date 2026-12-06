import React, { useMemo, useState } from 'react';
import AvailabilityStateBadge from './AvailabilityStateBadge';
import { useOptionalIntelligence } from './IntelligenceContext';
import { SlidingSegmentedControl } from './ui/SlidingSegmentedControl';
import { useContainerBreakpoint } from './ui/useContainerBreakpoint';

export interface ScatterPoint {
  id: string;
  label: string;
  shortLabel?: string;
  entityRef: string;
  x: number | null;
  y: number | null;
  tone?: 'support' | 'mixed' | 'constraint' | 'structural' | 'neutral';
  categoryLabel?: string;
  unavailableReason?: string;
  metricsByKey?: Record<string, number | null>;
}

export interface ScatterAxisPreset {
  id: string;
  label: string;
  xKey: string;
  yKey: string;
  xLabel: string;
  yLabel: string;
  xThreshold?: number;
  yThreshold?: number;
}

export interface CapacityIntegrityScatterplotProps {
  title?: string;
  subtitle?: string;
  points: ScatterPoint[];
  xLabel?: string;
  yLabel?: string;
  xThreshold?: number;
  yThreshold?: number;
  axisPresets?: ScatterAxisPreset[];
  comparedEntityRefs?: string[];
  onSelectEntity?: (entityRef: string) => void;
}

const TONE_SPEC: Record<
  NonNullable<ScatterPoint['tone']>,
  { fill: string; stroke: string; glyph: string; textCls: string }
> = {
  support: {
    fill: '#477D64',
    stroke: '#2F5946',
    glyph: '✓',
    textCls: 'text-[#477D64]',
  },
  mixed: {
    fill: '#B8965A',
    stroke: '#8B7034',
    glyph: '◐',
    textCls: 'text-[#8B6B35]',
  },
  constraint: {
    fill: '#C47C6E',
    stroke: '#A65349',
    glyph: '▲',
    textCls: 'text-[#A65349]',
  },
  structural: {
    fill: '#8D829F',
    stroke: '#685E78',
    glyph: '◆',
    textCls: 'text-[#5C536B]',
  },
  neutral: {
    fill: '#A68B5E',
    stroke: '#7A633E',
    glyph: '●',
    textCls: 'text-[#302E29]',
  },
};

function clamp01(val: number): number {
  return Math.max(0, Math.min(1, val));
}

function isPresetMathematicallyValid(
  preset: ScatterAxisPreset,
  points: ScatterPoint[]
): boolean {
  const xs: number[] = [];
  const ys: number[] = [];
  for (const p of points) {
    const rx = p.metricsByKey?.[preset.xKey] ?? null;
    const ry = p.metricsByKey?.[preset.yKey] ?? null;
    if (
      typeof rx === 'number' &&
      Number.isFinite(rx) &&
      typeof ry === 'number' &&
      Number.isFinite(ry)
    ) {
      xs.push(clamp01(rx));
      ys.push(clamp01(ry));
    }
  }
  if (xs.length < 2) return false;
  const xSpan = Math.max(...xs) - Math.min(...xs);
  const ySpan = Math.max(...ys) - Math.min(...ys);
  // Exclude collapsed zero-variance metrics so tabs never show degenerate flat lines
  return xSpan > 1e-4 && ySpan > 1e-4;
}

const CapacityIntegrityScatterplot: React.FC<CapacityIntegrityScatterplotProps> = ({
  title = 'Capacity vs. Integrity Quadrant Map',
  subtitle = 'Two independent axes plotted side by side — strong-but-constrained planets appear bottom-right.',
  points,
  xLabel = 'Intrinsic Capacity',
  yLabel = 'Dependency Integrity',
  xThreshold = 0.5,
  yThreshold = 0.5,
  axisPresets,
  comparedEntityRefs: comparedProp,
  onSelectEntity,
}) => {
  const { ref: containerRef, isCompact } = useContainerBreakpoint<HTMLDivElement>();
  const intelCtx = useOptionalIntelligence();
  const comparedEntities = useMemo(
    () => comparedProp ?? intelCtx?.comparedEntities ?? [],
    [comparedProp, intelCtx?.comparedEntities]
  );

  // Filter axis presets strictly to non-collapsed mathematical pairs
  const validPresets = useMemo(() => {
    if (!axisPresets || axisPresets.length === 0) return [];
    const filtered = axisPresets.filter((preset) =>
      isPresetMathematicallyValid(preset, points)
    );
    // Keep at least a pair if all collapsed so fallback notice renders cleanly
    return filtered;
  }, [axisPresets, points]);

  const hiddenCollapsedCount =
    (axisPresets?.length || 0) - validPresets.length;

  const [activePresetId, setActivePresetId] = useState<string>(
    validPresets[0]?.id || axisPresets?.[0]?.id || ''
  );
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [selectedPointId, setSelectedPointId] = useState<string | null>(null);

  const activePreset = useMemo(() => {
    if (validPresets.length > 0) {
      return (
        validPresets.find((p) => p.id === activePresetId) || validPresets[0]
      );
    }
    return undefined;
  }, [activePresetId, validPresets]);

  const effXLabel = activePreset?.xLabel || xLabel;
  const effYLabel = activePreset?.yLabel || yLabel;
  const effXThreshold = activePreset?.xThreshold ?? xThreshold;
  const effYThreshold = activePreset?.yThreshold ?? yThreshold;

  const { plotted, unplotted } = useMemo(() => {
    const valid: Array<ScatterPoint & { px: number; py: number }> = [];
    const excluded: ScatterPoint[] = [];

    for (const p of points) {
      const rawX = activePreset
        ? p.metricsByKey?.[activePreset.xKey] ?? null
        : p.x;
      const rawY = activePreset
        ? p.metricsByKey?.[activePreset.yKey] ?? null
        : p.y;
      if (
        typeof rawX === 'number' &&
        Number.isFinite(rawX) &&
        typeof rawY === 'number' &&
        Number.isFinite(rawY)
      ) {
        valid.push({ ...p, px: clamp01(rawX), py: clamp01(rawY) });
      } else {
        excluded.push(p);
      }
    }
    return { plotted: valid, unplotted: excluded };
  }, [activePreset, points]);

  const width = 620;
  const height = 340;
  const padL = 56;
  const padR = 26;
  const padT = 26;
  const padB = 46;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const toSvgX = (v: number) => padL + clamp01(v) * plotW;
  const toSvgY = (v: number) => padT + (1 - clamp01(v)) * plotH;

  const tx = toSvgX(effXThreshold);
  const ty = toSvgY(effYThreshold);

  const activePointId = hoveredId ?? selectedPointId;
  const hoveredPoint = plotted.find((p) => p.id === activePointId) || null;
  const pinnedInPlotCount = plotted.filter((p) =>
    comparedEntities.includes(p.entityRef)
  ).length;

  return (
    <div ref={containerRef} className="min-w-0 border-t border-b border-[#DED6C8] bg-[#FDFBF7] py-4 space-y-3">
      <div className="ci-cq-split-header" data-align="start">
        <div className="ci-cq-split-header-main space-y-0.5 min-w-0">
          <h3 className="ci-display text-[17px] font-semibold tracking-tight text-[#302E29]">
            {title}
          </h3>
          <p className="text-xs text-[#716B60]">{subtitle}</p>
        </div>

        {validPresets.length > 1 && (
          <div className="ci-cq-split-header-actions min-w-0 max-w-full">
            <SlidingSegmentedControl
              items={validPresets.map((preset) => ({
                id: preset.id,
                label: preset.label,
              }))}
              activeId={activePreset?.id || validPresets[0].id}
              onChange={(id) => setActivePresetId(id)}
              size="sm"
              variant="oat-bar"
              shape="pill"
              layout="scroll"
              ariaLabel="Scatterplot axis pair"
            />
          </div>
        )}
      </div>

      {/* Legend strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#8B8275]">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="inline-flex items-center gap-1 text-[#2D6A4F]">
            <span>✓</span> Strong Support
          </span>
          <span className="inline-flex items-center gap-1 text-[#8B6B35]">
            <span>◐</span> Mixed / Conditional
          </span>
          <span className="inline-flex items-center gap-1 text-[#9E4438]">
            <span>▲</span> Constraint / Pressure
          </span>
          <span className="inline-flex items-center gap-1 text-[#5C536B]">
            <span>◆</span> Structural Focus
          </span>
          {pinnedInPlotCount > 0 && (
            <span className="inline-flex items-center gap-1.5 font-medium text-[#3D3830]">
              <span className="inline-block h-2.5 w-2.5 rounded-full border-2 border-[#25221E] bg-[#B8965A]" />
              <span>Pinned to Compare ({pinnedInPlotCount})</span>
            </span>
          )}
        </div>
        {hiddenCollapsedCount > 0 && (
          <span className="font-sans tabular-nums text-[10px] text-[#8B8275]">
            {hiddenCollapsedCount} flat/collapsed axis preset
            {hiddenCollapsedCount > 1 ? 's' : ''} hidden
          </span>
        )}
      </div>

      {plotted.length === 0 ? (
        <div className="rounded-xl border border-[#DED6C8] bg-[#F7F4EE] p-5 text-center space-y-2">
          <AvailabilityStateBadge
            state="missing_input"
            label="Insufficient Eligible Numeric Axes"
          />
          <p className="text-xs text-[#716B60]">
            No entities hold two eligible non-collapsed numeric dimensions simultaneously for this axis pair.
          </p>
        </div>
      ) : (
        <div className="relative rounded-2xl border border-[#DED6C8] bg-[#FAF7F2] p-2 overflow-hidden">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            role="img"
            aria-label={`${title}: ${effXLabel} vs ${effYLabel}`}
            className="w-full h-auto max-h-[360px] select-none"
          >
            {/* Subtle quadrant tints */}
            <rect
              x={tx}
              y={padT}
              width={padL + plotW - tx}
              height={ty - padT}
              fill="#477D64"
              fillOpacity={0.06}
            />
            <rect
              x={tx}
              y={ty}
              width={padL + plotW - tx}
              height={padT + plotH - ty}
              fill="#B8965A"
              fillOpacity={0.07}
            />
            <rect
              x={padL}
              y={ty}
              width={tx - padL}
              height={padT + plotH - ty}
              fill="#C47C6E"
              fillOpacity={0.06}
            />

            {/* Grid ticks (0.25, 0.50, 0.75) */}
            {[0.25, 0.5, 0.75].map((t) => (
              <g key={t}>
                <line
                  x1={toSvgX(t)}
                  y1={padT}
                  x2={toSvgX(t)}
                  y2={padT + plotH}
                  stroke="#DED6C8"
                  strokeDasharray={t === effXThreshold ? '4 3' : '2 4'}
                  strokeWidth={t === effXThreshold ? 1.25 : 0.8}
                />
                <line
                  x1={padL}
                  y1={toSvgY(t)}
                  x2={padL + plotW}
                  y2={toSvgY(t)}
                  stroke="#DED6C8"
                  strokeDasharray={t === effYThreshold ? '4 3' : '2 4'}
                  strokeWidth={t === effYThreshold ? 1.25 : 0.8}
                />
              </g>
            ))}

            {/* Plot boundary */}
            <rect
              x={padL}
              y={padT}
              width={plotW}
              height={plotH}
              fill="none"
              stroke="#C9C3B8"
              strokeWidth={1}
            />

            {/* Quadrant corner guidance labels */}
            <text
              x={padL + plotW - 8}
              y={padT + 16}
              textAnchor="end"
              fontSize={isCompact ? '12.5' : '11.5'}
              fill="#477D64"
              fontFamily="var(--cc-font-body)"
              fontWeight={600}
            >
              {isCompact ? 'High · High' : 'High Capacity · High Integrity'}
            </text>
            <text
              x={padL + plotW - 8}
              y={padT + plotH - 10}
              textAnchor="end"
              fontSize={isCompact ? '12.5' : '11.5'}
              fill="#8B6B35"
              fontFamily="var(--cc-font-body)"
              fontWeight={600}
            >
              {isCompact ? 'High · Constrained' : 'Powerful · Constrained Delivery'}
            </text>
            <text
              x={padL + 8}
              y={padT + 16}
              textAnchor="start"
              fontSize={isCompact ? '12.5' : '11.5'}
              fill="#5C6E7C"
              fontFamily="var(--cc-font-body)"
              fontWeight={600}
            >
              {isCompact ? 'Modest · Protected' : 'Modest Capacity · Protected'}
            </text>
            <text
              x={padL + 8}
              y={padT + plotH - 10}
              textAnchor="start"
              fontSize={isCompact ? '12.5' : '11.5'}
              fill="#A65349"
              fontFamily="var(--cc-font-body)"
              fontWeight={600}
            >
              {isCompact ? 'Low · Fragile' : 'Low Capacity · Fragile'}
            </text>

            {/* Axis numbers */}
            {[0, 0.25, 0.5, 0.75, 1].map((t) => (
              <g key={`lbl-${t}`}>
                <text
                  x={toSvgX(t)}
                  y={padT + plotH + 18}
                  textAnchor="middle"
                  fontSize="12"
                  fontWeight={600}
                  fill="#5C5449"
                  fontFamily="var(--cc-font-body)"
                >
                  {t.toFixed(2)}
                </text>
                <text
                  x={padL - 10}
                  y={toSvgY(t) + 4}
                  textAnchor="end"
                  fontSize="12"
                  fontWeight={600}
                  fill="#5C5449"
                  fontFamily="var(--cc-font-body)"
                >
                  {t.toFixed(2)}
                </text>
              </g>
            ))}

            {/* Axis Titles */}
            <text
              x={padL + plotW / 2}
              y={height - 6}
              textAnchor="middle"
              fontSize="12.5"
              fill="#302E29"
              fontFamily="var(--cc-font-body)"
              fontWeight={700}
            >
              {effXLabel} →
            </text>
            <text
              x={16}
              y={padT + plotH / 2}
              textAnchor="middle"
              fontSize="12.5"
              fill="#302E29"
              fontFamily="var(--cc-font-body)"
              fontWeight={700}
              transform={`rotate(-90 16 ${padT + plotH / 2})`}
            >
              {effYLabel} →
            </text>

            {/* Plotted Points */}
            {plotted.map((pt, idx) => {
              const cx = toSvgX(pt.px);
              const cy = toSvgY(pt.py);
              const spec = TONE_SPEC[pt.tone || 'neutral'];
              const isHover = hoveredId === pt.id;
              const isPinned = comparedEntities.includes(pt.entityRef);
              const labelAbove = cy > padT + 30 && idx % 2 === 0;
              const labelY = labelAbove ? cy - (isPinned ? 16 : 13) : cy + (isPinned ? 24 : 20);

              return (
                <g
                  key={pt.id}
                  tabIndex={onSelectEntity ? 0 : undefined}
                  role={onSelectEntity ? 'button' : undefined}
                  aria-label={`${pt.label}${isPinned ? ' (Pinned)' : ''}: ${effXLabel} ${pt.px.toFixed(
                    2
                  )}, ${effYLabel} ${pt.py.toFixed(2)}`}
                  onMouseEnter={() => setHoveredId(pt.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onFocus={() => setHoveredId(pt.id)}
                  onBlur={() => setHoveredId(null)}
                  onClick={() => {
                    setSelectedPointId(pt.id);
                    onSelectEntity?.(pt.entityRef);
                  }}
                  onKeyDown={(e) => {
                    if (onSelectEntity && (e.key === 'Enter' || e.key === ' ')) {
                      e.preventDefault();
                      setSelectedPointId(pt.id);
                      onSelectEntity(pt.entityRef);
                    }
                  }}
                  className={onSelectEntity ? 'cursor-pointer focus:outline-none' : ''}
                >
                  {/* Generous invisible hit area for mobile taps */}
                  <circle cx={cx} cy={cy} r={22} fill="transparent" />

                  {isPinned && (
                    <>
                      <circle
                        cx={cx}
                        cy={cy}
                        r={15}
                        fill="none"
                        stroke="#B8965A"
                        strokeWidth={2}
                        strokeDasharray="3 2"
                      />
                      <circle
                        cx={cx}
                        cy={cy}
                        r={12}
                        fill="none"
                        stroke="#25221E"
                        strokeWidth={1.75}
                      />
                    </>
                  )}
                  {isHover && (
                    <circle
                      cx={cx}
                      cy={cy}
                      r={16}
                      fill={spec.fill}
                      fillOpacity={0.22}
                    />
                  )}
                  <circle
                    cx={cx}
                    cy={cy}
                    r={isHover || isPinned ? 10.5 : 8.5}
                    fill={spec.fill}
                    stroke="#FDFBF7"
                    strokeWidth={2.5}
                  />
                  <text
                    x={cx}
                    y={labelY}
                    textAnchor="middle"
                    fontSize={isCompact ? '13.5' : isHover || isPinned ? '12.5' : '12'}
                    fontWeight={700}
                    fill={isPinned ? '#25221E' : '#3D3830'}
                    fontFamily="var(--cc-font-body)"
                  >
                    {pt.shortLabel || pt.label}
                    {isPinned ? ' ★' : ''}
                  </text>
                </g>
              );
            })}
          </svg>

          {/* Compact Readout Bar on Hover */}
          <div className="mt-1 flex flex-wrap items-center justify-between gap-2 border-t border-[#DED6C8]/80 px-2 pt-2 text-[11px] text-[#716B60]">
            {hoveredPoint ? (
              <>
                <span className="font-medium text-[#302E29]">
                  {hoveredPoint.label}
                  {comparedEntities.includes(hoveredPoint.entityRef) ? ' · Pinned' : ''}
                  {hoveredPoint.categoryLabel ? ` · ${hoveredPoint.categoryLabel}` : ''}
                </span>
                <span className="ci-num tabular-nums text-[#3D3830]">
                  {effXLabel}: {hoveredPoint.px.toFixed(2)} · {effYLabel}: {hoveredPoint.py.toFixed(2)}
                </span>
              </>
            ) : (
              <span>
                Showing {plotted.length} plotted {plotted.length === 1 ? 'entity' : 'entities'}
                {pinnedInPlotCount > 0 ? ` (${pinnedInPlotCount} pinned)` : ''} · Hover or tap any point to inspect lineage
              </span>
            )}
          </div>
        </div>
      )}

      {/* Explicit Unplotted Strip (Zero missing-to-zero coercion) */}
      {unplotted.length > 0 && (
        <div className="rounded-xl border border-[#DED6C8] bg-[#F7F4EE]/80 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex flex-wrap items-center gap-2">
            <AvailabilityStateBadge state="not_applicable" label="Excluded from Plot" compact />
            <span className="text-[#716B60]">
              {unplotted.map((u) => u.label).join(', ')} — non-scalar or missing axis values kept explicit.
            </span>
          </div>
          {onSelectEntity && (
            <div className="flex flex-wrap gap-1.5">
              {unplotted.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => onSelectEntity(u.entityRef)}
                  className="min-h-[32px] rounded-md border border-[#DED6C8] bg-[#FDFBF7] px-2.5 py-1 text-[10.5px] font-medium text-[#302E29] hover:border-[#B8965A] cursor-pointer"
                >
                  {u.shortLabel || u.label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default CapacityIntegrityScatterplot;
