import React, { useState } from 'react';
import {
  Maximize2,
  Minimize2,
  X,
  Link,
  Unlink,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
} from 'lucide-react';
import Tooltip from '../Tooltip';
import { PANEL_REGISTRY } from './panelRegistry';
import { resolveDynamicEntity, type DynamicEntityRole } from './dynamicEntityResolver';
import { useIntelligence } from './IntelligenceContext';

export interface PanelInstanceConfig {
  id: string;
  panelTypeId: string;
  linkMode: 'synced' | 'independent';
  entityBinding:
    | { mode: 'synced' }
    | { mode: 'fixed'; entityRef: string; label: string }
    | { mode: 'dynamic'; roleKey: DynamicEntityRole };
}

export interface PanelShellCardProps {
  panel: PanelInstanceConfig;
  isExpanded: boolean;
  onUpdatePanel: (updated: PanelInstanceConfig) => void;
  onClose: () => void;
  onToggleExpand: () => void;
  onMoveLeft?: () => void;
  onMoveRight?: () => void;
  children: React.ReactNode;
}

const DYNAMIC_ROLES: Array<{ key: DynamicEntityRole; label: string }> = [
  { key: 'ascendant_lord', label: 'Ascendant Lord (Lagnesh)' },
  { key: 'house_lord_10', label: '10th House Lord (Career)' },
  { key: 'house_lord_7', label: '7th House Lord (Partnership)' },
  { key: 'house_lord_1', label: '1st House Lord' },
  { key: 'strongest_shadbala', label: 'Strongest Shadbala Planet' },
  { key: 'weakest_shadbala', label: 'Weakest Shadbala Planet' },
];

const PanelShellCard: React.FC<PanelShellCardProps> = ({
  panel,
  isExpanded,
  onUpdatePanel,
  onClose,
  onToggleExpand,
  onMoveLeft,
  onMoveRight,
  children,
}) => {
  const { summary, getCachedSlice } = useIntelligence();
  const [menuOpen, setMenuOpen] = useState(false);
  const [entityPickerOpen, setEntityPickerOpen] = useState(false);

  const panelMeta = PANEL_REGISTRY[panel.panelTypeId] || PANEL_REGISTRY['planetary-strength'];

  // Resolve active entity label if bound dynamically or fixed
  const resolvedEntity = React.useMemo(() => {
    if (panel.entityBinding.mode === 'fixed') {
      return { label: panel.entityBinding.label || panel.entityBinding.entityRef };
    }
    if (panel.entityBinding.mode === 'dynamic') {
      const res = resolveDynamicEntity(panel.entityBinding.roleKey, summary, getCachedSlice);
      return res ? { label: res.label, detail: res.detail } : { label: 'Resolved Entity' };
    }
    return null;
  }, [panel.entityBinding, summary, getCachedSlice]);

  return (
    <div
      className={`rounded-3xl border border-[#DED6C8] bg-[#FDFBF7] shadow-sm flex flex-col transition-all overflow-hidden ${
        isExpanded ? 'fixed inset-4 z-50 bg-[#FDFBF7] shadow-2xl' : 'h-full min-h-[380px]'
      }`}
    >
      {/* Panel Header */}
      <div className="flex items-center justify-between border-b border-[#DED6C8] bg-[#EBE5DA]/70 px-3.5 py-2.5">
        <div className="flex items-center gap-2 min-w-0">
          {/* Panel Type Selector Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen(!menuOpen)}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#302E29] hover:text-[#B8965A] cursor-pointer"
            >
              <span className="truncate">{panelMeta.title}</span>
              <ChevronDown className="h-3.5 w-3.5 text-[#716B60]" />
            </button>
            {menuOpen && (
              <>
                <div
                  aria-hidden="true"
                  onClick={() => setMenuOpen(false)}
                  className="fixed inset-0 z-20"
                />
                <div className="absolute left-0 mt-1 w-64 rounded-2xl border border-[#DED6C8] bg-[#FDFBF7] shadow-xl py-1 z-30">
                  {Object.values(PANEL_REGISTRY).map((meta) => (
                    <button
                      key={meta.id}
                      type="button"
                      onClick={() => {
                        onUpdatePanel({ ...panel, panelTypeId: meta.id });
                        setMenuOpen(false);
                      }}
                      className={`w-full text-left px-3 py-2 text-xs flex flex-col gap-0.5 hover:bg-[#EBE5DA]/60 cursor-pointer ${
                        panel.panelTypeId === meta.id ? 'font-bold text-[#302E29] bg-[#EBE5DA]/40' : 'text-[#5C5449]'
                      }`}
                    >
                      <span>{meta.title}</span>
                      <span className="text-[10px] text-[#716B60]">{meta.description}</span>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>

          {resolvedEntity && (
            <span className="rounded-md bg-[#B8965A]/15 px-2 py-0.5 font-['Plus_Jakarta_Sans',sans-serif] tabular-nums text-[10px] font-semibold text-[#8B6B35] truncate hidden sm:inline-block">
              {resolvedEntity.label}
              {resolvedEntity.detail ? ` (${resolvedEntity.detail})` : ''}
            </span>
          )}
        </div>

        {/* Panel Action Controls */}
        <div className="flex items-center gap-1 shrink-0">
          {/* Link / Unlink Mode Toggle */}
          <Tooltip
            content={
              panel.linkMode === 'synced'
                ? 'Synced with workspace focus (Click to make independent)'
                : 'Independent panel state (Click to sync with workspace)'
            }
            placement="bottom"
          >
            <button
              type="button"
              onClick={() =>
                onUpdatePanel({
                  ...panel,
                  linkMode: panel.linkMode === 'synced' ? 'independent' : 'synced',
                  entityBinding: panel.linkMode === 'synced' ? { mode: 'fixed', entityRef: 'planet:Mercury', label: 'Mercury' } : { mode: 'synced' },
                })
              }
              aria-label="Toggle panel sync mode"
              className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                panel.linkMode === 'synced'
                  ? 'border-[#477D64]/40 bg-[#477D64]/10 text-[#2F5946]'
                  : 'border-[#DED6C8] bg-transparent text-[#716B60]'
              }`}
            >
              {panel.linkMode === 'synced' ? <Link className="h-3.5 w-3.5" /> : <Unlink className="h-3.5 w-3.5" />}
            </button>
          </Tooltip>

          {onMoveLeft && (
            <button
              type="button"
              onClick={onMoveLeft}
              aria-label="Move panel left"
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#DED6C8] text-[#716B60] hover:text-[#302E29] cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
          )}

          {onMoveRight && (
            <button
              type="button"
              onClick={onMoveRight}
              aria-label="Move panel right"
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#DED6C8] text-[#716B60] hover:text-[#302E29] cursor-pointer"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          )}

          <Tooltip content={isExpanded ? 'Restore panel width' : 'Expand full width'} placement="bottom">
            <button
              type="button"
              onClick={onToggleExpand}
              aria-label={isExpanded ? 'Restore panel width' : 'Expand full width'}
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#DED6C8] text-[#716B60] hover:text-[#302E29] cursor-pointer"
            >
              {isExpanded ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            </button>
          </Tooltip>

          <Tooltip content="Close panel" placement="bottom">
            <button
              type="button"
              onClick={onClose}
              aria-label="Close panel"
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#DED6C8] text-[#716B60] hover:text-[#A65349] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </Tooltip>
        </div>
      </div>

      {/* Panel Scrollable Body */}
      <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4">
        {children}
      </div>
    </div>
  );
};

export default PanelShellCard;
