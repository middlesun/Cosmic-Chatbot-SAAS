import React, { useState } from 'react';
import { Plus, LayoutGrid, Columns2, Columns3, RotateCcw } from 'lucide-react';
import Tooltip from '../Tooltip';
import PanelShellCard, { type PanelInstanceConfig } from './PanelShellCard';
import { PANEL_REGISTRY } from './panelRegistry';

export interface WorkstationColumn {
  id: string;
  widthPct: number;
  panelIds: string[];
}

export interface WorkstationState {
  columns: WorkstationColumn[];
  panelsById: Record<string, PanelInstanceConfig>;
  expandedPanelId: string | null;
}

const DEFAULT_WORKSTATION_STATE: WorkstationState = {
  columns: [
    { id: 'col-1', widthPct: 50, panelIds: ['panel-1'] },
    { id: 'col-2', widthPct: 50, panelIds: ['panel-2'] },
  ],
  panelsById: {
    'panel-1': {
      id: 'panel-1',
      panelTypeId: 'planetary-strength',
      linkMode: 'synced',
      entityBinding: { mode: 'synced' },
    },
    'panel-2': {
      id: 'panel-2',
      panelTypeId: 'house-matrix',
      linkMode: 'synced',
      entityBinding: { mode: 'synced' },
    },
  },
  expandedPanelId: null,
};

export interface WorkstationCanvasProps {
  renderPanelContent: (panel: PanelInstanceConfig) => React.ReactNode;
}

const WorkstationCanvas: React.FC<WorkstationCanvasProps> = ({ renderPanelContent }) => {
  const [state, setState] = useState<WorkstationState>(() => {
    if (typeof window === 'undefined') return DEFAULT_WORKSTATION_STATE;
    try {
      const saved = localStorage.getItem('cc_ci_workstation_state_v1');
      if (saved) {
        return JSON.parse(saved);
      }
    } catch {}
    return DEFAULT_WORKSTATION_STATE;
  });

  const [mobileActivePanelId, setMobileActivePanelId] = useState<string>(
    DEFAULT_WORKSTATION_STATE.columns[0]?.panelIds[0] || 'panel-1'
  );

  const saveState = (next: WorkstationState) => {
    setState(next);
    try {
      localStorage.setItem('cc_ci_workstation_state_v1', JSON.stringify(next));
    } catch {}
  };

  const handleUpdatePanel = (updated: PanelInstanceConfig) => {
    saveState({
      ...state,
      panelsById: {
        ...state.panelsById,
        [updated.id]: updated,
      },
    });
  };

  const handleClosePanel = (panelId: string) => {
    const newColumns = state.columns
      .map((col) => ({
        ...col,
        panelIds: col.panelIds.filter((id) => id !== panelId),
      }))
      .filter((col) => col.panelIds.length > 0);

    const newPanels = { ...state.panelsById };
    delete newPanels[panelId];

    if (newColumns.length === 0) {
      saveState(DEFAULT_WORKSTATION_STATE);
      return;
    }

    saveState({
      ...state,
      columns: newColumns,
      panelsById: newPanels,
      expandedPanelId: state.expandedPanelId === panelId ? null : state.expandedPanelId,
    });
  };

  const handleAddPanel = (panelTypeId = 'planet-explorer') => {
    const newPanelId = `panel-${Date.now()}`;
    const newPanel: PanelInstanceConfig = {
      id: newPanelId,
      panelTypeId,
      linkMode: 'synced',
      entityBinding: { mode: 'synced' },
    };

    const targetCol = state.columns[0] || { id: 'col-1', widthPct: 100, panelIds: [] };
    const updatedColumns = state.columns.length === 0
      ? [{ id: 'col-1', widthPct: 100, panelIds: [newPanelId] }]
      : state.columns.map((c, i) => (i === 0 ? { ...c, panelIds: [...c.panelIds, newPanelId] } : c));

    saveState({
      ...state,
      columns: updatedColumns,
      panelsById: {
        ...state.panelsById,
        [newPanelId]: newPanel,
      },
    });
    setMobileActivePanelId(newPanelId);
  };

  const handleToggleExpand = (panelId: string) => {
    saveState({
      ...state,
      expandedPanelId: state.expandedPanelId === panelId ? null : panelId,
    });
  };

  const applyColumnPreset = (preset: '50/50' | '30/70' | '70/30' | 'single') => {
    if (preset === '50/50') {
      saveState({
        ...state,
        columns: [
          { id: 'col-1', widthPct: 50, panelIds: state.columns[0]?.panelIds || ['panel-1'] },
          { id: 'col-2', widthPct: 50, panelIds: state.columns[1]?.panelIds || state.columns[0]?.panelIds.slice(1) || ['panel-2'] },
        ],
      });
    } else if (preset === '30/70') {
      saveState({
        ...state,
        columns: [
          { id: 'col-1', widthPct: 30, panelIds: state.columns[0]?.panelIds || ['panel-1'] },
          { id: 'col-2', widthPct: 70, panelIds: state.columns[1]?.panelIds || ['panel-2'] },
        ],
      });
    } else if (preset === '70/30') {
      saveState({
        ...state,
        columns: [
          { id: 'col-1', widthPct: 70, panelIds: state.columns[0]?.panelIds || ['panel-1'] },
          { id: 'col-2', widthPct: 30, panelIds: state.columns[1]?.panelIds || ['panel-2'] },
        ],
      });
    } else if (preset === 'single') {
      const allPanelIds = Object.keys(state.panelsById);
      saveState({
        ...state,
        columns: [{ id: 'col-1', widthPct: 100, panelIds: allPanelIds.length > 0 ? allPanelIds : ['panel-1'] }],
      });
    }
  };

  const allPanelEntries = Object.values(state.panelsById);

  return (
    <div className="space-y-4">
      {/* Workstation Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DED6C8] bg-[#EBE5DA]/80 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <LayoutGrid className="h-4 w-4 text-[#B8965A]" />
          <span className="text-xs font-bold text-[#302E29]">
            Workstation Canvas ({allPanelEntries.length} active panel{allPanelEntries.length === 1 ? '' : 's'})
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Layout Presets */}
          <div className="hidden sm:inline-flex items-center gap-1 rounded-xl border border-[#DED6C8] bg-[#FDFBF7] p-1 text-xs">
            <button
              type="button"
              onClick={() => applyColumnPreset('50/50')}
              className="px-2.5 py-1 rounded-lg text-[#5C5449] hover:bg-[#EBE5DA] font-medium cursor-pointer"
            >
              50/50
            </button>
            <button
              type="button"
              onClick={() => applyColumnPreset('30/70')}
              className="px-2.5 py-1 rounded-lg text-[#5C5449] hover:bg-[#EBE5DA] font-medium cursor-pointer"
            >
              30/70
            </button>
            <button
              type="button"
              onClick={() => applyColumnPreset('70/30')}
              className="px-2.5 py-1 rounded-lg text-[#5C5449] hover:bg-[#EBE5DA] font-medium cursor-pointer"
            >
              70/30
            </button>
            <button
              type="button"
              onClick={() => applyColumnPreset('single')}
              className="px-2.5 py-1 rounded-lg text-[#5C5449] hover:bg-[#EBE5DA] font-medium cursor-pointer"
            >
              Single
            </button>
          </div>

          <button
            type="button"
            onClick={() => handleAddPanel('planetary-strength')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#41372E] px-3.5 py-2 text-xs font-semibold text-[#F4EFE6] hover:bg-[#302E29] transition-colors cursor-pointer shadow-xs"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Panel</span>
          </button>
        </div>
      </div>

      {/* Mobile / Tablet Panel Tab Switcher (<1024px) */}
      <div className="lg:hidden flex items-center gap-1.5 overflow-x-auto pb-2 border-b border-[#DED6C8]">
        {allPanelEntries.map((p, idx) => {
          const meta = PANEL_REGISTRY[p.panelTypeId] || { title: `Panel ${idx + 1}` };
          const isActive = mobileActivePanelId === p.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => setMobileActivePanelId(p.id)}
              className={`shrink-0 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'bg-[#41372E] text-[#F4EFE6]'
                  : 'border border-[#DED6C8] bg-[#FDFBF7] text-[#5C5449] hover:border-[#B8965A]'
              }`}
            >
              {idx + 1}. {meta.title}
            </button>
          );
        })}
      </div>

      {/* Mobile Single Active Panel View (<1024px) */}
      <div className="lg:hidden">
        {allPanelEntries
          .filter((p) => p.id === mobileActivePanelId)
          .map((panel) => (
            <PanelShellCard
              key={panel.id}
              panel={panel}
              isExpanded={state.expandedPanelId === panel.id}
              onUpdatePanel={handleUpdatePanel}
              onClose={() => handleClosePanel(panel.id)}
              onToggleExpand={() => handleToggleExpand(panel.id)}
            >
              {renderPanelContent(panel)}
            </PanelShellCard>
          ))}
      </div>

      {/* Desktop Multi-Column Grid (>=1024px) */}
      <div className="hidden lg:grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 items-start">
        {state.columns.map((col) => (
          <div key={col.id} className="space-y-4 flex flex-col">
            {col.panelIds.map((panelId) => {
              const panel = state.panelsById[panelId];
              if (!panel) return null;
              return (
                <PanelShellCard
                  key={panel.id}
                  panel={panel}
                  isExpanded={state.expandedPanelId === panel.id}
                  onUpdatePanel={handleUpdatePanel}
                  onClose={() => handleClosePanel(panel.id)}
                  onToggleExpand={() => handleToggleExpand(panel.id)}
                >
                  {renderPanelContent(panel)}
                </PanelShellCard>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
};

export default WorkstationCanvas;
