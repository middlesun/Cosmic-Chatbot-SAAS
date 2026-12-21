import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Download,
  Eye,
  EyeOff,
  GripVertical,
  ListOrdered,
  Plus,
  Sliders,
  Trash2,
  Upload,
} from 'lucide-react';
import CustomSelect from '../../app/CustomSelect';
import {
  CHAT_NUMERIC_FONT_CLASSES,
  CHAT_NUMERIC_FONT_OPTIONS,
  type ChatNumericFont,
} from '../../app/chatTypes';
import type { PromptRecipeRecord } from '../PromptLibraryManager';
import type {
  ChatbotConfigState,
  ChatbotPromptSummary,
} from './chatbotControlTypes';
import {
  ScopeBadge,
  StudioSectionCard,
  StudioSubTabStrip,
} from './ChatbotUiPrimitives';
import { DEFAULTS_SUB_TABS, type DefaultsSubTab } from './chatbotStudioTypes';

export interface DefaultsOrderingPanelProps {
  config: ChatbotConfigState;
  activeSubTab: DefaultsSubTab;
  expertsList: ChatbotPromptSummary[];
  modesList: ChatbotPromptSummary[];
  outputsList: ChatbotPromptSummary[];
  languagesList: ChatbotPromptSummary[];
  recipeByModeSlug: Map<string, PromptRecipeRecord>;
  togglingPromptId: string | null;
  onSelectSubTab: (tab: DefaultsSubTab) => void;
  onChangeConfig: (next: ChatbotConfigState) => void;
  onMoveSlugInOrder: (
    listKey: 'expert_order' | 'mode_order' | 'language_order',
    orderedItems: ChatbotPromptSummary[],
    idx: number,
    delta: -1 | 1
  ) => void;
  onReorderSlugInOrder?: (
    listKey: 'expert_order' | 'mode_order' | 'language_order',
    orderedItems: ChatbotPromptSummary[],
    fromIdx: number,
    toIdx: number
  ) => void;
  onAddAstrologer?: () => void;
  onDeleteAstrologer?: (item: ChatbotPromptSummary) => void;
  onTogglePromptActive: (item: ChatbotPromptSummary) => void;
  onOpenIoModal: (focus: 'export' | 'import') => void;
}

type OrderFilterKey = 'all' | 'expert_order' | 'mode_order' | 'language_order';

export const DefaultsOrderingPanel: React.FC<DefaultsOrderingPanelProps> = ({
  config,
  activeSubTab,
  expertsList,
  modesList,
  outputsList,
  languagesList,
  recipeByModeSlug,
  togglingPromptId,
  onSelectSubTab,
  onChangeConfig,
  onMoveSlugInOrder,
  onReorderSlugInOrder,
  onAddAstrologer,
  onDeleteAstrologer,
  onTogglePromptActive,
  onOpenIoModal,
}) => {
  const [orderFilter, setOrderFilter] = useState<OrderFilterKey>('all');
  const [dragState, setDragState] = useState<{
    listKey: 'expert_order' | 'mode_order' | 'language_order';
    idx: number;
  } | null>(null);
  const [dragOverState, setDragOverState] = useState<{
    listKey: 'expert_order' | 'mode_order' | 'language_order';
    idx: number;
  } | null>(null);

  const selectedFont = config.chat_numeric_font || 'dm_sans';
  const numericPreviewCls =
    CHAT_NUMERIC_FONT_CLASSES[selectedFont] || CHAT_NUMERIC_FONT_CLASSES.dm_sans;

  const groups: Array<{
    title: string;
    subtitle: string;
    key: 'expert_order' | 'mode_order' | 'language_order';
    items: ChatbotPromptSummary[];
  }> = [
    {
      title: 'Council Order & Visibility',
      subtitle: 'Display sequence and active toggle for practitioner options in Chat.',
      key: 'expert_order',
      items: expertsList,
    },
    {
      title: 'Modes & Life Focus Order',
      subtitle: 'Sequence and visibility for consultation life-focus modes and bound recipes.',
      key: 'mode_order',
      items: modesList,
    },
    {
      title: 'Languages Order & Visibility',
      subtitle: 'Display sequence and active toggle for supported response languages.',
      key: 'language_order',
      items: languagesList,
    },
  ];

  const visibleGroups =
    orderFilter === 'all' ? groups : groups.filter((g) => g.key === orderFilter);

  const ioActions = (
    <div className="flex flex-wrap items-center gap-2">
      {onAddAstrologer && (
        <button
          type="button"
          onClick={onAddAstrologer}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-3.5 py-1.5 text-xs font-bold text-[#FAF7F2] hover:bg-[#38342E] transition-colors cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Add Astrologer</span>
        </button>
      )}
      <button
        type="button"
        onClick={() => onOpenIoModal('export')}
        className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/18 bg-[#FDFBF7] px-3 py-1.5 text-xs font-semibold text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer"
      >
        <Download className="h-3.5 w-3.5" />
        <span>Export</span>
      </button>
      <button
        type="button"
        onClick={() => onOpenIoModal('import')}
        className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/18 bg-[#FDFBF7] px-3 py-1.5 text-xs font-semibold text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer"
      >
        <Upload className="h-3.5 w-3.5" />
        <span>Import</span>
      </button>
    </div>
  );

  return (
    <div className="space-y-4">
      <StudioSubTabStrip
        items={DEFAULTS_SUB_TABS.map((t) => ({
          ...t,
          icon: t.key === 'defaults' ? Sliders : ListOrdered,
        }))}
        activeKey={activeSubTab}
        onSelect={onSelectSubTab}
      />

      {activeSubTab === 'defaults' && (
        <StudioSectionCard
          title="Global Consultation Defaults"
          description="Platform-wide starting selections for guide, focus mode, output style, language, tone, length, and numeric typography."
          icon={Sliders}
          badge={<ScopeBadge kind="global" />}
          actions={ioActions}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <span className="text-xs font-bold text-[#3D3830]">Default Council Guide</span>
              <CustomSelect
                value={config.default_expert}
                onChange={(val) => onChangeConfig({ ...config, default_expert: val })}
                ariaLabel="Default council guide"
                surface="canvas"
                className="w-full"
                options={expertsList.map((p) => ({
                  value: p.slug,
                  label: p.display_name,
                }))}
              />
            </div>

            <div className="space-y-1.5">
              <span className="text-xs font-bold text-[#3D3830]">Default Mode / Focus</span>
              <CustomSelect
                value={config.default_mode}
                onChange={(val) => onChangeConfig({ ...config, default_mode: val })}
                ariaLabel="Default mode"
                surface="canvas"
                className="w-full"
                options={modesList.map((p) => ({
                  value: p.slug,
                  label: p.display_name,
                }))}
              />
            </div>

            <div className="space-y-1.5">
              <span className="text-xs font-bold text-[#3D3830]">Default Output Style</span>
              <CustomSelect
                value={config.default_output}
                onChange={(val) => onChangeConfig({ ...config, default_output: val })}
                ariaLabel="Default output format"
                surface="canvas"
                className="w-full"
                options={outputsList.map((p) => ({
                  value: p.slug,
                  label: p.display_name,
                }))}
              />
            </div>

            <div className="space-y-1.5">
              <span className="text-xs font-bold text-[#3D3830]">Default Language</span>
              <CustomSelect
                value={config.default_language}
                onChange={(val) => onChangeConfig({ ...config, default_language: val })}
                ariaLabel="Default language"
                surface="canvas"
                className="w-full"
                options={languagesList.map((p) => ({
                  value: p.slug,
                  label: p.display_name,
                }))}
              />
            </div>

            <div className="space-y-1.5">
              <span className="text-xs font-bold text-[#3D3830]">Default Tone</span>
              <CustomSelect
                value={config.default_tone}
                onChange={(val) =>
                  onChangeConfig({
                    ...config,
                    default_tone: val === 'friendly' ? 'friendly' : 'technical',
                  })
                }
                ariaLabel="Default tone"
                surface="canvas"
                className="w-full"
                options={[
                  { value: 'technical', label: 'Technical (Jyotish depth)' },
                  { value: 'friendly', label: 'Friendly (Plain everyday language)' },
                ]}
              />
            </div>

            <div className="space-y-1.5">
              <span className="text-xs font-bold text-[#3D3830]">Default Length</span>
              <CustomSelect
                value={config.default_response_length}
                onChange={(val) =>
                  onChangeConfig({
                    ...config,
                    default_response_length: val === 'short' ? 'short' : 'detailed',
                  })
                }
                ariaLabel="Default length"
                surface="canvas"
                className="w-full"
                options={[
                  { value: 'detailed', label: 'Detailed explanation' },
                  { value: 'short', label: 'Short & direct' },
                ]}
              />
            </div>
          </div>

          <div className="pt-4 border-t border-[#3D3830]/10 grid grid-cols-1 lg:grid-cols-3 gap-4 items-end">
            <div className="space-y-1.5">
              <span className="text-xs font-bold text-[#3D3830]">
                Chat Numeric &amp; Telemetry Font
              </span>
              <CustomSelect
                value={selectedFont}
                onChange={(val) =>
                  onChangeConfig({
                    ...config,
                    chat_numeric_font: val as ChatNumericFont,
                  })
                }
                ariaLabel="Chat numeric and telemetry font"
                surface="canvas"
                className="w-full"
                options={CHAT_NUMERIC_FONT_OPTIONS.map((o) => ({
                  value: o.value,
                  label: o.label,
                }))}
              />
            </div>

            <div className="lg:col-span-2 rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] px-4 py-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#8B8275]">
                Live Preview
              </span>
              <p className="text-xs text-[#5C5449]">
                Until December{' '}
                <span className={`${numericPreviewCls} text-[#3D3830] font-semibold`}>2028</span>{' '}
                (started February{' '}
                <span className={`${numericPreviewCls} text-[#3D3830] font-semibold`}>2026</span>) ·{' '}
                <span className={`${numericPreviewCls} text-[#3D3830] font-semibold`}>
                  14°22&apos;
                </span>{' '}
                ·{' '}
                <span className={`${numericPreviewCls} text-[#3D3830] font-semibold`}>5/5</span>
              </p>
            </div>
          </div>
        </StudioSectionCard>
      )}

      {activeSubTab === 'ordering' && (
        <StudioSectionCard
          title="Dropdown Ordering & Visibility"
          description="Control display sequence and live visibility for Council guides, focus modes, and languages in Chat. Visibility toggles save immediately."
          icon={ListOrdered}
          badge={<ScopeBadge kind="global" />}
          actions={ioActions}
        >
          <div className="flex flex-wrap items-center gap-1.5 pb-1">
            {(
              [
                { key: 'all' as const, label: 'All 3 Lists' },
                {
                  key: 'expert_order' as const,
                  label: `Council (${expertsList.filter((i) => i.is_active).length}/${expertsList.length})`,
                },
                {
                  key: 'mode_order' as const,
                  label: `Modes (${modesList.filter((i) => i.is_active).length}/${modesList.length})`,
                },
                {
                  key: 'language_order' as const,
                  label: `Languages (${languagesList.filter((i) => i.is_active).length}/${languagesList.length})`,
                },
              ] as const
            ).map((chip) => {
              const active = orderFilter === chip.key;
              return (
                <button
                  key={chip.key}
                  type="button"
                  onClick={() => setOrderFilter(chip.key)}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'border-[#4A453D] bg-[#4A453D] text-[#FAF7F2]'
                      : 'border-[#3D3830]/14 bg-[#FAF7F2] text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3]'
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>

          <div
            className={
              orderFilter === 'all'
                ? 'grid grid-cols-1 xl:grid-cols-3 gap-4 items-start'
                : 'space-y-4'
            }
          >
            {visibleGroups.map((group) => (
              <div
                key={group.key}
                className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] overflow-hidden"
              >
                <div className="flex items-center justify-between gap-2 border-b border-[#3D3830]/10 bg-[#F1ECE3]/75 px-4 py-2.5">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#3D3830] truncate">{group.title}</p>
                    <p className="text-[10px] text-[#8B8275] truncate">{group.subtitle}</p>
                  </div>
                  <span className="font-mono text-[11px] font-bold tabular-nums text-[#3D3830] bg-[#FDFBF7] border border-[#3D3830]/12 rounded-md px-2 py-0.5 shrink-0">
                    {group.items.filter((i) => i.is_active).length}/{group.items.length}
                  </span>
                </div>

                <div className="divide-y divide-[#3D3830]/10 px-3">
                  {group.items.map((item, idx) => {
                    const boundRecipe =
                      group.key === 'mode_order' ? recipeByModeSlug.get(item.slug) : null;
                    const isDefaultExpert =
                      group.key === 'expert_order' && item.slug === config.default_expert;
                    const isDragging =
                      dragState?.listKey === group.key && dragState.idx === idx;
                    const isDropTarget =
                      dragOverState?.listKey === group.key &&
                      dragOverState.idx === idx &&
                      dragState?.listKey === group.key &&
                      dragState.idx !== idx;

                    return (
                      <div
                        key={item.id}
                        draggable={Boolean(onReorderSlugInOrder)}
                        onDragStart={(e) => {
                          if (!onReorderSlugInOrder) return;
                          setDragState({ listKey: group.key, idx });
                          e.dataTransfer.effectAllowed = 'move';
                          e.dataTransfer.setData('text/plain', `${group.key}:${idx}`);
                        }}
                        onDragOver={(e) => {
                          if (
                            !onReorderSlugInOrder ||
                            !dragState ||
                            dragState.listKey !== group.key ||
                            dragState.idx === idx
                          ) {
                            return;
                          }
                          e.preventDefault();
                          e.dataTransfer.dropEffect = 'move';
                          if (
                            dragOverState?.listKey !== group.key ||
                            dragOverState.idx !== idx
                          ) {
                            setDragOverState({ listKey: group.key, idx });
                          }
                        }}
                        onDragLeave={() => {
                          if (
                            dragOverState?.listKey === group.key &&
                            dragOverState.idx === idx
                          ) {
                            setDragOverState(null);
                          }
                        }}
                        onDrop={(e) => {
                          if (!onReorderSlugInOrder) return;
                          e.preventDefault();
                          if (
                            dragState &&
                            dragState.listKey === group.key &&
                            dragState.idx !== idx
                          ) {
                            onReorderSlugInOrder(group.key, group.items, dragState.idx, idx);
                          }
                          setDragState(null);
                          setDragOverState(null);
                        }}
                        onDragEnd={() => {
                          setDragState(null);
                          setDragOverState(null);
                        }}
                        className={`flex items-center justify-between gap-2 py-2.5 transition-colors rounded-lg ${
                          isDropTarget
                            ? 'bg-[#B8965A]/15 ring-2 ring-[#B8965A] px-1.5'
                            : ''
                        } ${isDragging ? 'opacity-45' : ''}`}
                      >
                        <div className="min-w-0 flex items-center gap-1.5">
                          {onReorderSlugInOrder && (
                            <span
                              title="Drag to reorder"
                              className="cursor-grab active:cursor-grabbing text-[#8B8275] hover:text-[#3D3830] shrink-0"
                            >
                              <GripVertical className="h-3.5 w-3.5" />
                            </span>
                          )}
                          <span className="font-mono text-[11px] tabular-nums text-[#8B8275] w-5 shrink-0">
                            {idx + 1}.
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#3D3830] truncate">
                              {item.display_name}
                              {isDefaultExpert && (
                                <span className="ml-1.5 rounded bg-[#B8965A]/20 px-1.5 py-0.5 text-[9px] font-bold uppercase text-[#3D3830]">
                                  Default
                                </span>
                              )}
                            </p>
                            <p className="text-[10px] text-[#8B8275] truncate">
                              <span className="font-mono">{item.slug}</span>
                              {boundRecipe
                                ? ` · ${boundRecipe.name} (${boundRecipe.steps_json.filter((s) => s.enabled).length} steps)`
                                : ''}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => onMoveSlugInOrder(group.key, group.items, idx, -1)}
                            aria-label={`Move ${item.display_name} up`}
                            className="p-1.5 rounded-lg border border-[#3D3830]/14 bg-[#FDFBF7] text-[#5C5449] hover:bg-[#F1ECE3] disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowUp className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === group.items.length - 1}
                            onClick={() => onMoveSlugInOrder(group.key, group.items, idx, 1)}
                            aria-label={`Move ${item.display_name} down`}
                            className="p-1.5 rounded-lg border border-[#3D3830]/14 bg-[#FDFBF7] text-[#5C5449] hover:bg-[#F1ECE3] disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowDown className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            disabled={togglingPromptId === item.id}
                            onClick={() => onTogglePromptActive(item)}
                            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-bold uppercase tracking-wide transition-colors cursor-pointer disabled:opacity-50 ${
                              item.is_active
                                ? 'border-[#2D6A4F]/35 bg-[#2D6A4F]/12 text-[#2D6A4F] hover:bg-[#2D6A4F]/18'
                                : 'border-[#3D3830]/18 bg-[#EAE3D7] text-[#5C5449] hover:bg-[#E0D7C8]'
                            }`}
                          >
                            {item.is_active ? (
                              <Eye className="h-3 w-3" />
                            ) : (
                              <EyeOff className="h-3 w-3" />
                            )}
                            <span>{item.is_active ? 'Visible' : 'Hidden'}</span>
                          </button>
                          {group.key === 'expert_order' && onDeleteAstrologer && (
                            <button
                              type="button"
                              disabled={isDefaultExpert}
                              title={
                                isDefaultExpert
                                  ? 'Change Default Council Guide before removing this astrologer.'
                                  : `Delete or hide ${item.display_name}`
                              }
                              aria-label={`Delete ${item.display_name}`}
                              onClick={() => onDeleteAstrologer(item)}
                              className="p-1.5 rounded-lg border border-[#3D3830]/14 bg-[#FDFBF7] text-[#8B8275] hover:text-[#7A3E36] hover:border-[#7A3E36]/30 hover:bg-[#7A3E36]/8 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </StudioSectionCard>
      )}
    </div>
  );
};

export default DefaultsOrderingPanel;
