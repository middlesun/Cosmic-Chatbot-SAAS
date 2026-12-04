import React, { useMemo, useState } from 'react';
import AvailabilityStateBadge from './AvailabilityStateBadge';

export interface RadarAxisDef {
  id: string;
  label: string;
  shortLabel?: string;
  description?: string;
  polarity?: 'support' | 'constraint' | 'neutral' | 'structural';
}

export interface RadarEntitySeries {
  id: string;
  entityRef?: string;
  label: string;
  subtitle?: string;
  /** Values in 0..1 normalized range keyed by RadarAxisDef.id. Null/undefined = non-applicable / missing (never coerced to 0). */
  values: Record<string, number | null | undefined>;
  /** Optional formatted strings keyed by RadarAxisDef.id for exact tabular-nums readout (e.g. "0.78" or "78%") */
  formattedValues?: Record<string, string | null | undefined>;
  tone?: 'charcoal' | 'support' | 'bronze' | 'slate';
}

export interface MultiaxisRadarChartProps {
  title?: string;
  subtitle?: string;
  dimensionTag?: string; // e.g. "5D PHI", "7D NCI", "8D AHI"
  axes: RadarAxisDef[];
  /** 1 to 3 overlaid entities */
  series: RadarEntitySeries[];
  selectedAxisId?: string | null;
  onSelectAxis?: (axisId: string) => void;
  onInspectEntity?: (entityRef: string) => void;
  compact?: boolean;
  /** Optional slot for entity comparison selector in header */
  headerAction?: React.ReactNode;
  emptyReason?: string;
}

const SERIES_STYLES: Record<
  'charcoal' | 'support' | 'bronze' | 'slate',
  {
    stroke: string;
    fill: string;
    fillOpacity: number;
    dotFill: string;
    dash?: string;
    swatchCls: string;
    valueCls: string;
  }
> = {
  charcoal: {
    stroke: '#41372E',
    fill: '#477D64',
    fillOpacity: 0.13,
    dotFill: '#41372E',
    swatchCls: 'bg-[#41372E]',
    valueCls: 'text-[#302E29]',
  },
  support: {
    stroke: '#477D64',
    fill: '#477D64',
    fillOpacity: 0.16,
    dotFill: '#477D64',
    swatchCls: 'bg-[#477D64]',
    valueCls: 'text-[#2F5946]',
  },
  bronze: {
    stroke: '#B8965A',
    fill: '#B8965A',
    fillOpacity: 0.14,
    dotFill: '#B8965A',
    dash: '5 3',
    swatchCls: 'bg-[#B8965A]',
    valueCls: 'text-[#8B6B35]',
  },
  slate: {
    stroke: '#5C6E7C',
    fill: '#5C6E7C',
    fillOpacity: 0.11,
    dotFill: '#5C6E7C',
    dash: '2 3',
    swatchCls: 'bg-[#5C6E7C]',
    valueCls: 'text-[#485763]',
  },
};

function clamp01(val: number): number {
  return Math.max(0, Math.min(1, val));
}

function getPointOnCircle(cx: number, cy: number, radius: number, angleRad: number) {
  return {
    x: cx + radius * Math.cos(angleRad),
    y: cy + radius * Math.sin(angleRad),
  };
}

function formatAxisDisplay(
  raw: number | null | undefined,
  customFormatted?: string | null
): string {
  if (customFormatted !== undefined && customFormatted !== null && customFormatted !== '') {
    return customFormatted;
  }
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return 'N/A';
  return clamp01(raw).toFixed(2);
}

const MultiaxisRadarChart: React.FC<MultiaxisRadarChartProps> = ({
  title,
  subtitle,
  dimensionTag,
  axes,
  series,
  selectedAxisId: controlledAxisId,
  onSelectAxis,
  onInspectEntity,
  compact = false,
  headerAction,
  emptyReason,
}) => {
  const [internalAxisId, setInternalAxisId] = useState<string | null>(axes[0]?.id ?? null);
  const activeAxisId =
    controlledAxisId !== undefined ? controlledAxisId : internalAxisId;

  const handleSelectAxis = (axisId: string) => {
    if (controlledAxisId === undefined) {
      setInternalAxisId(axisId);
    }
    onSelectAxis?.(axisId);
  };

  // Enforce 1–3 overlaid entities max
  const visibleSeries = useMemo(() => series.slice(0, 3), [series]);

  const anyValidAxis = useMemo(() => {
    return visibleSeries.some((s) =>
      axes.some((ax) => {
        const v = s.values[ax.id];
        return typeof v === 'number' && Number.isFinite(v);
      })
    );
  }, [axes, visibleSeries]);

  const activeAxis =
    axes.find((a) => a.id === activeAxisId) || axes[0] || null;

  // SVG Geometry (Centered Observatory Canvas with generous horizontal padding so outer 8D labels never clip)
  const size = compact ? 300 : 340;
  const padX = compact ? 32 : 42;
  const padY = 12;
  const cx = size / 2;
  const cy = size / 2;
  const maxR = compact ? 90 : 104;
  const labelR = compact ? 112 : 128;
  const rings = [0.25, 0.5, 0.75, 1.0];
  const n = axes.length;

  const axisAngles = useMemo(
    () =>
      axes.map((_, i) => {
        // Start straight up (-PI/2) and step clockwise
        return -Math.PI / 2 + (2 * Math.PI * i) / Math.max(n, 3);
      }),
    [axes, n]
  );

  // Build ring polygon path strings
  const ringPolygons = useMemo(() => {
    if (n < 3) return [];
    return rings.map((rNorm) => {
      const r = maxR * rNorm;
      const pts = axisAngles
        .map((ang) => {
          const p = getPointOnCircle(cx, cy, r, ang);
          return `${p.x.toFixed(2)},${p.y.toFixed(2)}`;
        })
        .join(' ');
      return { rNorm, pts };
    });
  }, [axisAngles, cx, cy, maxR, n]);

  // Compute series geometry — never coerce null/NaN to 0; split into valid segments
  const computedSeries = useMemo(() => {
    return visibleSeries.map((s, idx) => {
      const toneKey = s.tone || (idx === 0 ? 'charcoal' : idx === 1 ? 'bronze' : 'slate');
      const style = SERIES_STYLES[toneKey];

      const vertices = axes.map((ax, i) => {
        const raw = s.values[ax.id];
        const valid = typeof raw === 'number' && Number.isFinite(raw);
        const norm = valid ? clamp01(raw) : null;
        const pos =
          norm !== null
            ? getPointOnCircle(cx, cy, Math.max(4, norm * maxR), axisAngles[i])
            : null;
        return {
          axisId: ax.id,
          valid,
          norm,
          pos,
          angle: axisAngles[i],
        };
      });

      const allValid = vertices.length >= 3 && vertices.every((v) => v.valid && v.pos);
      const fullPolygonPts = allValid
        ? vertices.map((v) => `${v.pos!.x.toFixed(2)},${v.pos!.y.toFixed(2)}`).join(' ')
        : null;

      // Partial polyline segments if some axes are null
      const segments: Array<Array<{ x: number; y: number }>> = [];
      if (!allValid) {
        let current: Array<{ x: number; y: number }> = [];
        for (const v of vertices) {
          if (v.valid && v.pos) {
            current.push(v.pos);
          } else if (current.length > 0) {
            segments.push(current);
            current = [];
          }
        }
        if (current.length > 0) segments.push(current);
        // Close wrap-around if both first and last are valid and we have >1 segments
        if (
          segments.length > 1 &&
          vertices[0]?.valid &&
          vertices[vertices.length - 1]?.valid
        ) {
          const tail = segments.pop()!;
          segments[0] = [...tail, ...segments[0]];
        }
      }

      return {
        series: s,
        style,
        vertices,
        allValid,
        fullPolygonPts,
        segments,
      };
    });
  }, [axes, axisAngles, cx, cy, maxR, visibleSeries]);

  if (n < 3) {
    return (
      <div className="border-t border-b border-[#DED6C8] py-4 text-xs text-[#716B60]">
        Radar projection requires at least 3 axes.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Header Row */}
      {(title || subtitle || dimensionTag || headerAction) && (
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#DED6C8] pb-2.5">
          <div className="space-y-0.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              {dimensionTag && (
                <span className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums text-[10px] font-semibold uppercase tracking-wider text-[#B8965A]">
                  {dimensionTag}
                </span>
              )}
              {title && (
                <h4 className="ci-display text-[17px] font-semibold tracking-tight text-[#302E29]">
                  {title}
                </h4>
              )}
            </div>
            {subtitle && (
              <p className="text-[11.5px] leading-snug text-[#716B60]">{subtitle}</p>
            )}
          </div>
          {headerAction && <div className="shrink-0">{headerAction}</div>}
        </div>
      )}

      {/* Entity Legend Strip (1–2 Entities) */}
      {visibleSeries.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            {computedSeries.map(({ series: s, style }) => (
              <div key={s.id} className="inline-flex items-center gap-2">
                <span
                  className={`inline-block h-2.5 w-2.5 rounded-full ${style.swatchCls}`}
                />
                {s.entityRef && onInspectEntity ? (
                  <button
                    type="button"
                    onClick={() => onInspectEntity(s.entityRef!)}
                    className="font-semibold text-[#302E29] hover:text-[#B8965A] underline decoration-[#DED6C8] underline-offset-4 cursor-pointer"
                  >
                    {s.label}
                  </button>
                ) : (
                  <span className="font-semibold text-[#302E29]">{s.label}</span>
                )}
                {s.subtitle && (
                  <span className="text-[11px] text-[#716B60]">{s.subtitle}</span>
                )}
              </div>
            ))}
          </div>
          <span className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums text-[10px] text-[#716B60]">
            Independent axes · No composite avg
          </span>
        </div>
      )}

      {!anyValidAxis ? (
        <div className="rounded-xl border border-[#DED6C8] bg-[#F7F4EE] px-4 py-5 text-center space-y-2">
          <AvailabilityStateBadge state="not_applicable" label="No Numeric Axis Vector" />
          <p className="text-xs text-[#716B60]">
            {emptyReason ||
              'All axes on the selected entity are currently non-applicable or unresolved.'}
          </p>
        </div>
      ) : (
        <div
          className={`grid gap-4 items-center ${
            compact
              ? 'grid-cols-1'
              : 'grid-cols-1 md:grid-cols-[minmax(250px,320px)_1fr]'
          }`}
        >
          {/* SVG Observatory Polygon */}
          <div className="relative flex items-center justify-center rounded-2xl border border-[#DED6C8] bg-[#FAF7F2] p-2">
            <svg
              viewBox={`${-padX} ${-padY} ${size + padX * 2} ${size + padY * 2}`}
              role="img"
              aria-label={title || `${axes.length}-axis multi-dimensional profile`}
              className={`w-full h-auto select-none ${
                compact ? 'max-w-[280px]' : 'max-w-[356px]'
              }`}
            >
              {/* Concentric rings */}
              {ringPolygons.map(({ rNorm, pts }) => (
                <polygon
                  key={rNorm}
                  points={pts}
                  fill="none"
                  stroke={rNorm === 0.5 ? '#C9BFA9' : '#DED6C8'}
                  strokeWidth={rNorm === 1 ? 1.15 : 0.85}
                  strokeDasharray={rNorm === 0.5 ? '3 3' : undefined}
                />
              ))}

              {/* Subtle scale markers on top axis (no center composite number!) */}
              {[0.5, 1.0].map((rNorm) => (
                <text
                  key={`scale-${rNorm}`}
                  x={cx + 4}
                  y={cy - maxR * rNorm + 3}
                  fontSize="8.5"
                  fill="#8B8275"
                  fontFamily="Plus Jakarta Sans, sans-serif"
                >
                  {rNorm.toFixed(1)}
                </text>
              ))}

              {/* Spokes + Axis labels */}
              {axes.map((ax, i) => {
                const ang = axisAngles[i];
                const end = getPointOnCircle(cx, cy, maxR, ang);
                const lblPos = getPointOnCircle(cx, cy, labelR, ang);
                const isSelected = activeAxis?.id === ax.id;
                const isConstraint = ax.polarity === 'constraint';
                const primaryRaw = visibleSeries[0]?.values[ax.id];
                const constraintElevated =
                  isConstraint && typeof primaryRaw === 'number' && primaryRaw >= 0.55;

                const cos = Math.cos(ang);
                const sin = Math.sin(ang);
                const textAnchor =
                  Math.abs(cos) < 0.22 ? 'middle' : cos > 0 ? 'start' : 'end';
                const dy = Math.abs(sin) < 0.22 ? 3 : sin > 0 ? 7 : -1;

                return (
                  <g key={ax.id}>
                    <line
                      x1={cx}
                      y1={cy}
                      x2={end.x}
                      y2={end.y}
                      stroke={
                        isSelected
                          ? isConstraint
                            ? '#A65349'
                            : '#B8965A'
                          : constraintElevated
                          ? '#A65349'
                          : '#DED6C8'
                      }
                      strokeWidth={isSelected || constraintElevated ? 1.45 : 0.9}
                      strokeDasharray={isConstraint ? '3 2' : undefined}
                    />
                    <text
                      x={lblPos.x}
                      y={lblPos.y + dy}
                      textAnchor={textAnchor}
                      fontSize={compact ? '9.5' : '10'}
                      fontWeight={isSelected || constraintElevated ? 700 : 600}
                      fill={
                        constraintElevated || (isConstraint && isSelected)
                          ? '#A65349'
                          : isSelected
                          ? '#302E29'
                          : isConstraint
                          ? '#7A3E36'
                          : '#5C5449'
                      }
                      fontFamily="Plus Jakarta Sans, sans-serif"
                      onClick={() => handleSelectAxis(ax.id)}
                      className="cursor-pointer"
                    >
                      {ax.shortLabel || ax.label}
                    </text>
                  </g>
                );
              })}

              {/* Center dot (purely geometric anchor — zero score inside!) */}
              <circle cx={cx} cy={cy} r={2} fill="#C9BFA9" />

              {/* Entity Polygons (draw series 0 then series 1 overlay) */}
              {computedSeries.map(({ series: s, style, fullPolygonPts, segments, vertices }) => (
                <g key={`poly-${s.id}`}>
                  {fullPolygonPts && (
                    <polygon
                      points={fullPolygonPts}
                      fill={style.fill}
                      fillOpacity={style.fillOpacity}
                      stroke={style.stroke}
                      strokeWidth={2}
                      strokeDasharray={style.dash}
                      strokeLinejoin="round"
                    />
                  )}
                  {!fullPolygonPts &&
                    segments.map((seg, segIdx) =>
                      seg.length >= 2 ? (
                        <polyline
                          key={`seg-${segIdx}`}
                          points={seg.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ')}
                          fill="none"
                          stroke={style.stroke}
                          strokeWidth={2}
                          strokeDasharray={style.dash}
                          strokeLinejoin="round"
                        />
                      ) : null
                    )}

                  {/* Clickable Axis Vertices */}
                  {vertices.map((v, vIdx) => {
                    const isSelected = activeAxis?.id === v.axisId;
                    if (!v.valid || !v.pos) {
                      // Explicit N/A hollow ring near origin on the spoke
                      const naPos = getPointOnCircle(cx, cy, maxR * 0.12, v.angle);
                      return (
                        <g
                          key={`${s.id}-na-${vIdx}`}
                          onClick={() => handleSelectAxis(v.axisId)}
                          className="cursor-pointer"
                        >
                          <circle cx={naPos.x} cy={naPos.y} r={14} fill="transparent" />
                          <circle
                            cx={naPos.x}
                            cy={naPos.y}
                            r={3.2}
                            fill="#FAF7F2"
                            stroke="#A65349"
                            strokeWidth={1.3}
                          />
                        </g>
                      );
                    }

                    const isConstraintVertex = axes[vIdx]?.polarity === 'constraint';
                    const isElevatedConstraint =
                      isConstraintVertex && v.norm !== null && v.norm >= 0.55;
                    const dotColor = isElevatedConstraint ? '#A65349' : style.dotFill;

                    return (
                      <g
                        key={`${s.id}-pt-${vIdx}`}
                        tabIndex={0}
                        role="button"
                        aria-label={`${s.label} — ${axes[vIdx]?.label}: ${v.norm?.toFixed(2)}`}
                        onClick={() => handleSelectAxis(v.axisId)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleSelectAxis(v.axisId);
                          }
                        }}
                        className="cursor-pointer focus:outline-none"
                      >
                        <circle cx={v.pos.x} cy={v.pos.y} r={16} fill="transparent" />
                        {isSelected && (
                          <circle
                            cx={v.pos.x}
                            cy={v.pos.y}
                            r={7.5}
                            fill={isElevatedConstraint ? '#A65349' : style.stroke}
                            fillOpacity={0.18}
                          />
                        )}
                        <circle
                          cx={v.pos.x}
                          cy={v.pos.y}
                          r={isSelected ? 4.8 : 3.6}
                          fill={dotColor}
                          stroke="#FDFBF7"
                          strokeWidth={1.4}
                        />
                      </g>
                    );
                  })}
                </g>
              ))}
            </svg>
          </div>

          {/* External Tabular-Nums Axis Readout Strip (Hairline-separated, zero boxed clutter) */}
          <div className="divide-y divide-[#DED6C8] border-t border-b border-[#DED6C8]">
            {axes.map((ax) => {
              const isSelected = activeAxis?.id === ax.id;
              const isConstraint = ax.polarity === 'constraint';
              return (
                <button
                  key={ax.id}
                  type="button"
                  onClick={() => handleSelectAxis(ax.id)}
                  className={`w-full min-h-[44px] px-2.5 py-2 text-left transition-colors cursor-pointer flex items-center justify-between gap-3 ${
                    isSelected
                      ? isConstraint
                        ? 'bg-[#A65349]/[0.07] border-l-2 border-l-[#A65349]'
                        : 'bg-[#EBE5DA]/75 border-l-2 border-l-[#B8965A]'
                      : 'hover:bg-[#F7F4EE]'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`text-xs leading-snug ${
                          isSelected
                            ? 'font-bold text-[#302E29]'
                            : 'font-medium text-[#302E29]'
                        }`}
                      >
                        {ax.label}
                      </span>
                      {isConstraint && (
                        <span className="font-['Plus_Jakarta_Sans',sans-serif] tabular-nums text-[9.5px] uppercase tracking-wider text-[#A65349]">
                          Exposure
                        </span>
                      )}
                    </div>
                    {isSelected && ax.description && (
                      <p className="mt-0.5 text-[11px] leading-snug text-[#716B60]">
                        {ax.description}
                      </p>
                    )}
                  </div>

                  {/* Side-by-side tabular-nums values */}
                  <div className="flex items-center gap-3 shrink-0">
                    {computedSeries.map(({ series: s, style }) => {
                      const raw = s.values[ax.id];
                      const formatted = formatAxisDisplay(
                        raw,
                        s.formattedValues?.[ax.id]
                      );
                      const isNull = formatted === 'N/A';
                      const valueColorCls = isNull
                        ? 'text-[#8B8275]'
                        : isConstraint && typeof raw === 'number'
                        ? raw >= 0.55
                          ? 'text-[#A65349]'
                          : raw < 0.35
                          ? 'text-[#477D64]'
                          : 'text-[#7A5E21]'
                        : style.valueCls;
                      return (
                        <div key={`${ax.id}-${s.id}`} className="text-right">
                          {visibleSeries.length > 1 && (
                            <span className="block text-[9.5px] font-medium text-[#716B60] leading-none mb-0.5">
                              {s.label.slice(0, 6)}
                            </span>
                          )}
                          <span
                            className={`font-['Plus_Jakarta_Sans',sans-serif] tabular-nums tabular-nums text-[12.5px] font-semibold ${valueColorCls}`}
                          >
                            {formatted}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default MultiaxisRadarChart;
