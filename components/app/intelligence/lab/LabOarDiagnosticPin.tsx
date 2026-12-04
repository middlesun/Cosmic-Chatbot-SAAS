import React from 'react';
import { FlaskConical } from 'lucide-react';
import Tooltip from '../../Tooltip';

export interface LabOarDiagnosticPinProps {
  oarId: string;
  onInspectOar: (entityRef: string) => void;
  compact?: boolean;
  title?: string;
}

export const LabOarDiagnosticPin: React.FC<LabOarDiagnosticPinProps> = ({
  oarId,
  onInspectOar,
  compact = false,
  title,
}) => {
  const normalized = oarId.startsWith('oar:') ? oarId.slice(4) : oarId;
  const entityRef = `oar:${normalized}`;
  const label = title || `Inspect Admin Lab Refinement ${normalized}`;

  return (
    <Tooltip content={label} placement="top">
      <button
        type="button"
        aria-label={label}
        onClick={(e) => {
          e.stopPropagation();
          onInspectOar(entityRef);
        }}
        className={`inline-flex items-center gap-1 rounded-md border border-dashed border-[#5D3A58]/55 bg-[#F6EEF4] font-['DM_Sans','Plus_Jakarta_Sans',sans-serif] tabular-nums font-medium text-[#5D3A58] hover:border-[#5D3A58] hover:bg-[#EFE2EC] transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
          compact ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-1 text-[11px]'
        }`}
      >
        <FlaskConical className="h-3 w-3 shrink-0" aria-hidden="true" />
        <span>{normalized}</span>
      </button>
    </Tooltip>
  );
};

export const LabOarPinList: React.FC<{
  oarIds?: readonly string[] | null;
  onInspectOar: (entityRef: string) => void;
  maxVisible?: number;
  compact?: boolean;
}> = ({ oarIds, onInspectOar, maxVisible = 3, compact = true }) => {
  if (!oarIds || oarIds.length === 0) return null;
  const unique = Array.from(new Set(oarIds)).slice(0, maxVisible);

  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      {unique.map((id) => (
        <LabOarDiagnosticPin
          key={id}
          oarId={id}
          onInspectOar={onInspectOar}
          compact={compact}
        />
      ))}
    </span>
  );
};

export default LabOarDiagnosticPin;
