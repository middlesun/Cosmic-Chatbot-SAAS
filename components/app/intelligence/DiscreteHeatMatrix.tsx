import React from 'react';
import Tooltip from '../Tooltip';

export interface HeatMatrixCell {
  rowKey: string;
  colKey: string;
  value: number | null; // normalized 0..1 or raw count
  displayValue?: string;
  polarity?: 'support' | 'constraint' | 'neutral';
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
}

function stepStyle(
  value: number | null,
  maxValue: number,
  polarity: 'support' | 'constraint' | 'neutral'
): string {
  if (value === null || !Number.isFinite(value)) {
    return 'bg-[#EAE3D7] text-[#8B8275]';
  }
  const ratio = maxValue > 0 ? Math.max(0, Math.min(1, value / maxValue)) : 0;
  if (ratio <= 0.05) {
    return 'bg-[#F1ECE3] text-[#8B8275]';
  }
  if (ratio <= 0.33) {
    return 'bg-[#E6DCCB] text-[#5C5449]';
  }
  if (ratio <= 0.66) {
    return polarity === 'constraint'
      ? 'bg-[#D9B8B2] text-[#5B2A24]'
      : 'bg-[#DFD5C5] text-[#3D3830]';
  }
  if (polarity === 'constraint') {
    return 'bg-[#7A3E36] text-[#FAF7F2]';
  }
  if (polarity === 'support') {
    return 'bg-[#2D6A4F] text-[#FAF7F2]';
  }
  return 'bg-[#B8965A] text-[#FAF7F2]';
}

const DiscreteHeatMatrix: React.FC<DiscreteHeatMatrixProps> = ({
  title,
  subtitle,
  rowHeaders,
  colHeaders,
  cells,
  onCellClick,
  maxValue = 1,
}) => {
  const cellMap = React.useMemo(() => {
    const map = new Map<string, HeatMatrixCell>();
    for (const c of cells) {
      map.set(`${c.rowKey}::${c.colKey}`, c);
    }
    return map;
  }, [cells]);

  return (
    <div className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] overflow-hidden">
      {(title || subtitle) && (
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#3D3830]/10 px-4 py-3 sm:px-5">
          {title && (
            <h4 className="font-['Cormorant_Garamond',serif] text-xl font-medium text-[#3D3830]">
              {title}
            </h4>
          )}
          {subtitle && <p className="text-[11px] text-[#8B8275]">{subtitle}</p>}
        </div>
      )}

      <div className="overflow-x-auto p-3 sm:p-4">
        <div
          className="inline-grid gap-px bg-[#3D3830]/12 border border-[#3D3830]/12 rounded-xl overflow-hidden min-w-full"
          style={{
            gridTemplateColumns: `minmax(120px, auto) repeat(${colHeaders.length}, minmax(44px, 1fr))`,
          }}
        >
          {/* Corner cell */}
          <div className="bg-[#FAF7F2] px-2.5 py-2 text-[10px] font-medium uppercase tracking-wider text-[#8B8275] sticky left-0 z-10">
            Entity
          </div>
          {colHeaders.map((col) => (
            <div
              key={col.key}
              className="bg-[#FAF7F2] px-1.5 py-2 text-center font-['JetBrains_Mono',monospace] text-[10px] font-medium text-[#5C5449] truncate"
            >
              {col.label}
            </div>
          ))}

          {rowHeaders.map((row) => (
            <React.Fragment key={row.key}>
              <div className="bg-[#FDFBF7] px-2.5 py-2 text-xs font-medium text-[#3D3830] sticky left-0 z-10 flex items-center truncate">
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
                const labelText =
                  cell.displayValue ??
                  (cell.value === null
                    ? '∅'
                    : Number.isInteger(cell.value)
                    ? String(cell.value)
                    : cell.value.toFixed(1));
                const tip =
                  cell.tooltip ||
                  `${row.label} × ${col.label}: ${
                    cell.value === null ? 'Unavailable' : labelText
                  }`;

                return (
                  <Tooltip key={`${row.key}-${col.key}`} content={tip} placement="top" className="w-full h-full">
                    <button
                      type="button"
                      onClick={() => onCellClick?.(cell)}
                      className={`w-full min-h-[34px] px-1.5 py-1.5 text-center font-['JetBrains_Mono',monospace] tabular-nums text-[11px] font-medium transition-opacity hover:opacity-85 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] ${tone} ${
                        onCellClick ? 'cursor-pointer' : 'cursor-default'
                      }`}
                    >
                      {labelText}
                    </button>
                  </Tooltip>
                );
              })}
            </React.Fragment>
          ))}
        </div>
      </div>
    </div>
  );
};

export default DiscreteHeatMatrix;
