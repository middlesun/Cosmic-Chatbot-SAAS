import React, { useMemo, useState } from 'react';
import AvailabilityStateBadge from './AvailabilityStateBadge';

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
    fill: '#B99A53',
    stroke: '#8B7034',
    glyph: '◐',
    textCls: 'text-[#7A5E21]',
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

const CapacityIntegrityScatterplot: React.FC<CapacityIntegrityScatterplotProps> = ({
  title = 'Capacity vs. Integrity Quadrant Map',
  subtitle = 'Two independent axes plotted side by side — strong-but-constrained planets appear bottom-right.',
  points,
  xLabel = 'Intrinsic Capacity',
  yLabel = 'Dependency Integrity',
  xThreshold = 0.5,
  yThreshold = 0.5,
  axisPresets,
  onSelectEntity,
}) => {
  const [activePresetId, setActivePresetId] = useState<string>(axisPresets?.[0]?.id || '');
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const activePreset = useMemo(
    () => axisPresets?.find((p) => p.id === activePresetId) || axisPresets?.[0],
    [activePresetId, axisPresets]
  );

  const effXLabel = activePreset?.xLabel || xLabel;
  const effYLabel = activePreset?.yLabel || yLabel;
  const effXThreshold = activePreset?.xThreshold ?? xThreshold;
  const effYThreshold = activePreset?.yThreshold ?? yThreshold;

  const { plotted, unplotted } = useMemo(() => {
    const valid: Array<ScatterPoint & { px: number; py: number }> = [];
    const excluded: ScatterPoint[] = [];

    for (const p of points) {
      const rawX = activePreset ? p.metricsByKey?.[activePreset.xKey] ?? null : p.x;
      const rawY = activePreset ? p.metricsByKey?.[activePreset.yKey] ?? null : p.y;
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

  const hoveredPoint = plotted.find((p) => p.id === hoveredId) || null;

  return (
    <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-0.5">
          <h3 className="ci-display text-[17px] font-semibold tracking-tight text-[#302E29]">
            {title}
          </h3>
          <p className="text-xs text-[#716B60]">{subtitle}</p>
        </div>

        {axisPresets && axisPresets.length > 1 && (
          <div
            role="tablist"
            aria-label="Scatterplot axis pair"
            className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-[#EBE5DA]/80 p-1"
          >
            {axisPresets.map((preset) => {
              const active = preset.id === activePreset?.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActivePresetId(preset.id)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#FDFBF7] text-[#302E29] shadow-xs'
                      : 'text-[#716B60] hover:text-[#302E29]'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Legend strip */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#716B60]">
        <span className="inline-flex items-center gap-1 text-[#477D64]">
          <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif]">✓</span> Strong Support
        </span>
        <span className="inline-flex items-center gap-1 text-[#7A5E21]">
          <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif]">◐</span> Mixed / Conditional
        </span>
        <span className="inline-flex items-center gap-1 text-[#A65349]">
          <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif]">▲</span> Constraint / Pressure
        </span>
        <span className="inline-flex items-center gap-1 text-[#5C536B]">
          <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif]">◆</span> Structural Focus
        </span>
      </div>

      {plotted.length === 0 ? (
        <div className="rounded-2xl border border-[#DED6C8] bg-[#F7F4EE] p-6 text-center space-y-2">
          <AvailabilityStateBadge state="missing_input" label="Insufficient Eligible Numeric Axes" />
          <p className="text-xs text-[#716B60]">
            No entities hold two eligible numeric dimensions simultaneously for this axis pair.
          </p>
        </div>
      ) : (
        <div className="relative rounded-2xl border border-[#DED6C8] bg-[#F7F4EE]/75 p-2 overflow-hidden">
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
              fill="#B99A53"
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
              y={padT + 14}
              textAnchor="end"
              fontSize="9.5"
              fill="#477D64"
              fontFamily="Plus Jakarta Sans, DM Sans, sans-serif"
              fontWeight={600}
            >
              High Capacity · High Integrity
            </text>
            <text
              x={padL + plotW - 8}
              y={padT + plotH - 8}
              textAnchor="end"
              fontSize="9.5"
              fill="#7A5E21"
              fontFamily="Plus Jakarta Sans, DM Sans, sans-serif"
              fontWeight={600}
            >
              Powerful · Constrained Delivery
            </text>
            <text
              x={padL + 8}
              y={padT + 14}
              textAnchor="start"
              fontSize="9.5"
              fill="#718B9B"
              fontFamily="Plus Jakarta Sans, DM Sans, sans-serif"
            >
              Modest Capacity · Protected
            </text>
            <text
              x={padL + 8}
              y={padT + plotH - 8}
              textAnchor="start"
              fontSize="9.5"
              fill="#A65349"
              fontFamily="Plus Jakarta Sans, DM Sans, sans-serif"
            >
              Low Capacity · Fragile
            </text>

            {/* Axis numbers */}
            {[0, 0.25, 0.5, 0.75, 1].map((t) => (
              <g key={`lbl-${t}`}>
                <text
                  x={toSvgX(t)}
                  y={padT + plotH + 15}
                  textAnchor="middle"
                  fontSize="9.5"
                  fill="#716B60"
                  fontFamily="DM Sans, Plus Jakarta Sans, sans-serif"
                >
                  {t.toFixed(2)}
                </text>
                <text
                  x={padL - 8}
                  y={toSvgY(t) + 3}
                  textAnchor="end"
                  fontSize="9.5"
                  fill="#716B60"
                  fontFamily="DM Sans, Plus Jakarta Sans, sans-serif"
                >
                  {t.toFixed(2)}
                </text>
              </g>
            ))}

            {/* Axis Titles */}
            <text
              x={padL + plotW / 2}
              y={height - 8}
              textAnchor="middle"
              fontSize="11"
              fill="#302E29"
              fontFamily="Plus Jakarta Sans, DM Sans, sans-serif"
              fontWeight={600}
            >
              {effXLabel} →
            </text>
            <text
              x={14}
              y={padT + plotH / 2}
              textAnchor="middle"
              fontSize="11"
              fill="#302E29"
              fontFamily="Plus Jakarta Sans, DM Sans, sans-serif"
              fontWeight={600}
              transform={`rotate(-90 14 ${padT + plotH / 2})`}
            >
              {effYLabel} →
            </text>

            {/* Plotted Points */}
            {plotted.map((pt, idx) => {
              const cx = toSvgX(pt.px);
              const cy = toSvgY(pt.py);
              const spec = TONE_SPEC[pt.tone || 'neutral'];
              const isHover = hoveredId === pt.id;
              // Stagger label slightly to minimize overlaps
              const labelAbove = cy > padT + 26 && idx % 2 === 0;
              const labelY = labelAbove ? cy - 11 : cy + 17;

              return (
                <g
                  key={pt.id}
                  tabIndex={onSelectEntity ? 0 : undefined}
                  role={onSelectEntity ? 'button' : undefined}
                  aria-label={`${pt.label}: ${effXLabel} ${pt.px.toFixed(2)}, ${effYLabel} ${pt.py.toFixed(2)}`}
                  onMouseEnter={() => setHoveredId(pt.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onFocus={() => setHoveredId(pt.id)}
                  onBlur={() => setHoveredId(null)}
                  onClick={() => onSelectEntity?.(pt.entityRef)}
                  onKeyDown={(e) => {
                    if (onSelectEntity && (e.key === 'Enter' || e.key === ' ')) {
                      e.preventDefault();
                      onSelectEntity(pt.entityRef);
                    }
                  }}
                  className={onSelectEntity ? 'cursor-pointer focus:outline-none' : ''}
                >
                  {isHover && (
                    <circle
                      cx={cx}
                      cy={cy}
                      r={13}
                      fill={spec.fill}
                      fillOpacity={0.18}
                    />
                  )}
                  <circle
                    cx={cx}
                    cy={cy}
                    r={isHover ? 7.5 : 6}
                    fill={spec.fill}
                    stroke="#FDFBF7"
                    strokeWidth={1.75}
                  />
                  <text
                    x={cx}
                    y={labelY}
                    textAnchor="middle"
                    fontSize={isHover ? '11' : '10'}
                    fontWeight={isHover ? 700 : 600}
                    fill="#302E29"
                    fontFamily="Plus Jakarta Sans, DM Sans, sans-serif"
                  >
                    {pt.shortLabel || pt.label}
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
                  {hoveredPoint.categoryLabel ? ` · ${hoveredPoint.categoryLabel}` : ''}
                </span>
                <span className="font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[#302E29]">
                  {effXLabel}: {hoveredPoint.px.toFixed(2)} · {effYLabel}: {hoveredPoint.py.toFixed(2)}
                </span>
              </>
            ) : (
              <span>
                Showing {plotted.length} plotted {plotted.length === 1 ? 'entity' : 'entities'} · Hover or tap any point to inspect lineage
              </span>
            )}
          </div>
        </div>
      )}

      {/* Explicit Unplotted Strip (Zero missing-to-zero coercion) */}
      {unplotted.length > 0 && (
        <div className="rounded-2xl border border-[#DED6C8] bg-[#F7F4EE]/70 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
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
                  className="rounded-md border border-[#DED6C8] bg-[#FDFBF7] px-2 py-0.5 text-[10.5px] font-medium text-[#302E29] hover:border-[#A68B5E] cursor-pointer"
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
