import React, { useState } from 'react';
import Tooltip from '../Tooltip';

export interface HeatMatrixCell {
  rowKey: string;
  colKey: string;
  value: number | null; // normalized 0..1 or raw count
  displayValue?: string;
  polarity?: 'support' | 'constraint' | 'neutral' | 'structural';
  tooltip?: string;
  entityRef?: string;
}

export interface DiscreteHeatMatrixProps {
  title?: string;
  subtitle?: string;
  rowHeaders: Array<{ key: string; label: string }>;
  colHeaders: Array<{ key: string; label: string }>;
  cells: HeatMatrixCell[];
  onCellClick?: (cell: HeatMatrixCell) => void;
  maxValue?: number;
  cornerLabel?: string;
  showLegend?: boolean;
}

function stepStyle(
  value: number | null,
  maxValue: number,
  polarity: 'support' | 'constraint' | 'neutral' | 'structural'
): string {
  if (value === null || !Number.isFinite(value)) {
    return 'bg-[#EAE3D7] text-[#716B60]';
  }
  const ratio = maxValue > 0 ? Math.max(0, Math.min(1, value / maxValue)) : 0;
  if (ratio <= 0.02) {
    return 'bg-[#F7F4EE] text-[#716B60]/70';
  }
  if (ratio <= 0.34) {
    if (polarity === 'constraint') return 'bg-[#C47C6E]/20 text-[#A65349]';
    if (polarity === 'support') return 'bg-[#82A58A]/25 text-[#35634D]';
    if (polarity === 'structural') return 'bg-[#8D829F]/20 text-[#5C536B]';
    return 'bg-[#E9DDC7]/65 text-[#302E29]';
  }
  if (ratio <= 0.67) {
    if (polarity === 'constraint') return 'bg-[#C47C6E]/60 text-[#302E29]';
    if (polarity === 'support') return 'bg-[#82A58A]/70 text-[#1F3A2D]';
    if (polarity === 'structural') return 'bg-[#8D829F]/55 text-[#FDFBF7]';
    return 'bg-[#B99A53]/55 text-[#302E29]';
  }
  if (polarity === 'constraint') {
    return 'bg-[#A65349] text-[#FAF7F2]';
  }
  if (polarity === 'support') {
    return 'bg-[#477D64] text-[#FAF7F2]';
  }
  if (polarity === 'structural') {
    return 'bg-[#8D829F] text-[#FAF7F2]';
  }
  return 'bg-[#A68B5E] text-[#FAF7F2]';
}

const DiscreteHeatMatrix: React.FC<DiscreteHeatMatrixProps> = ({
  title,
  subtitle,
  rowHeaders,
  colHeaders,
  cells,
  onCellClick,
  maxValue = 1,
  cornerLabel = 'Entity',
  showLegend = true,
}) => {
  const [hovered, setHovered] = useState<{ rowKey: string; colKey: string } | null>(null);

  const cellMap = React.useMemo(() => {
    const map = new Map<string, HeatMatrixCell>();
    for (const c of cells) {
      map.set(`${c.rowKey}::${c.colKey}`, c);
    }
    return map;
  }, [cells]);

  const minColWidth = colHeaders.length >= 10 ? 38 : 48;

  return (
    <div className="rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] overflow-hidden">
      {(title || subtitle || showLegend) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DED6C8] px-4 py-3 sm:px-5">
          <div>
            {title && (
              <h4 className="ci-display text-[17px] font-semibold tracking-tight text-[#302E29]">
                {title}
              </h4>
            )}
            {subtitle && <p className="text-[11px] text-[#716B60]">{subtitle}</p>}
          </div>

          {showLegend && (
            <div className="flex flex-wrap items-center gap-3 text-[10.5px] text-[#716B60]">
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#EAE3D7] border border-[#C9C3B8]" />
                <span>∅ Unavailable</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#82A58A]/70" />
                <span>Moderate</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#477D64]" />
                <span>Strong Support</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#A65349]" />
                <span>Constraint</span>
              </span>
            </div>
          )}
        </div>
      )}

      <div className="overflow-x-auto p-3 sm:p-4">
        <div
          className="inline-grid gap-px bg-[#DED6C8] border border-[#DED6C8] rounded-xl overflow-hidden min-w-full"
          style={{
            gridTemplateColumns: `minmax(120px, auto) repeat(${colHeaders.length}, minmax(${minColWidth}px, 1fr))`,
          }}
        >
          {/* Corner cell */}
          <div className="bg-[#F7F4EE] px-2.5 py-2 text-[10px] font-semibold uppercase tracking-wider text-[#716B60] sticky left-0 z-20">
            {cornerLabel}
          </div>
          {colHeaders.map((col) => {
            const colActive = hovered?.colKey === col.key;
            return (
              <div
                key={col.key}
                className={`px-1.5 py-2 text-center font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] text-[10px] font-semibold truncate transition-colors ${
                  colActive ? 'bg-[#E9DDC7] text-[#302E29]' : 'bg-[#F7F4EE] text-[#716B60]'
                }`}
              >
                {col.label}
              </div>
            );
          })}

          {rowHeaders.map((row) => {
            const rowActive = hovered?.rowKey === row.key;
            return (
              <React.Fragment key={row.key}>
                <div
                  className={`px-2.5 py-2 text-xs font-medium sticky left-0 z-10 flex items-center truncate transition-colors border-r border-[#DED6C8]/60 ${
                    rowActive ? 'bg-[#E9DDC7] text-[#302E29]' : 'bg-[#FDFBF7] text-[#302E29]'
                  }`}
                >
                  {row.label}
                </div>
                {colHeaders.map((col) => {
                  const cell = cellMap.get(`${row.key}::${col.key}`) || {
                    rowKey: row.key,
                    colKey: col.key,
                    value: null,
                    polarity: 'neutral' as const,
                  };
                  const polarity = cell.polarity || 'neutral';
                  const tone = stepStyle(cell.value, maxValue, polarity);
                  const isZero = cell.value !== null && Number.isFinite(cell.value) && cell.value === 0;
                  const labelText =
                    cell.displayValue ??
                    (cell.value === null
                      ? '∅'
                      : isZero
                      ? '·'
                      : Number.isInteger(cell.value)
                      ? String(cell.value)
                      : cell.value.toFixed(1));
                  const tip =
                    cell.tooltip ||
                    `${row.label} × ${col.label}: ${
                      cell.value === null ? 'Unavailable' : isZero ? '0 (No link)' : labelText
                    }`;
                  const isCrosshair =
                    hovered !== null &&
                    (hovered.rowKey === row.key || hovered.colKey === col.key);
                  const isExactCell =
                    hovered?.rowKey === row.key && hovered?.colKey === col.key;

                  return (
                    <Tooltip
                      key={`${row.key}-${col.key}`}
                      content={tip}
                      placement="top"
                      className="w-full h-full"
                    >
                      <button
                        type="button"
                        onMouseEnter={() => setHovered({ rowKey: row.key, colKey: col.key })}
                        onMouseLeave={() => setHovered(null)}
                        onClick={() => onCellClick?.(cell)}
                        className={`w-full min-h-[34px] px-1 py-1.5 text-center font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums text-[11px] font-medium transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A68B5E] ${tone} ${
                          isExactCell
                            ? 'ring-2 ring-inset ring-[#302E29]'
                            : isCrosshair
                            ? 'brightness-[0.96]'
                            : ''
                        } ${onCellClick ? 'cursor-pointer' : 'cursor-default'}`}
                      >
                        {labelText}
                      </button>
                    </Tooltip>
                  );
                })}
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default DiscreteHeatMatrix;
