import React from 'react';
import {
  BookOpen,
  Compass,
  RotateCcw,
  Save,
  Sparkles,
  Wand2,
} from 'lucide-react';
import CustomSelect from '../../app/CustomSelect';
import {
  approxTokens,
  type EnginePromptBundle,
  type EnginePromptOverridesState,
  type GuideCatalogMetaItem,
  type ResolvedGuideConfigState,
  type ToolPromptState,
} from './chatbotControlTypes';
import {
  ScopeBadge,
  StudioSectionCard,
  StudioSubTabStrip,
  TactileSwitchCard,
} from './ChatbotUiPrimitives';
import { UTILITIES_SUB_TABS, type UtilitiesSubTab } from './chatbotStudioTypes';

export interface ChatUtilitiesPanelProps {
  activeSubTab: UtilitiesSubTab;
  selectedGuide: string;
  activeGuideMeta: GuideCatalogMetaItem | null;
  activeGuide: ResolvedGuideConfigState;
  toolPrompts: Record<string, ToolPromptState>;
  engineDefaults: EnginePromptBundle | null;
  engineOverrides: EnginePromptOverridesState;
  savingToolSlug: string | null;
  savingEngine: boolean;
  resetting: boolean;
  onSelectSubTab: (tab: UtilitiesSubTab) => void;
  onChangeToolPrompt: (
    slug: 'question_generator' | 'prompt_expander' | 'prompt_optimizer',
    nextPromptBody: string
  ) => void;
  onSaveToolPrompt: (slug: 'question_generator' | 'prompt_expander' | 'prompt_optimizer') => void;
  onUpdateActiveGuide: (
    updater: (prev: ResolvedGuideConfigState) => ResolvedGuideConfigState
  ) => void;
  onResetGuideScope: (scope: 'discover' | 'suggestions') => void;
  onChangeEngineOverrides: (
    updater: (prev: EnginePromptOverridesState) => EnginePromptOverridesState
  ) => void;
  onSaveEnginePromptsOnly: () => void;
  onResetEngineKey: (key: string) => void;
  onOpenPromptLibrary: (slug: string) => void;
}

const SUGGESTION_COUNT_OPTIONS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'].map((v) => ({
  value: v,
  label: `${v} items`,
}));

const STAGE4_TEMPLATE_FIELDS = [
  {
    key: 'stage4_aligned_suggestions_prompt' as const,
    label: 'Vedic Stage 4 Aligned Suggestions Prompt',
    tradition: 'Vedic Sidereal',
    rows: 6,
  },
  {
    key: 'stage4_fast_more_suggestions_prompt' as const,
    label: 'Vedic Stage 4 "Load More" Prompt',
    tradition: 'Vedic Sidereal',
    rows: 4,
  },
  {
    key: 'western_stage4_aligned_suggestions_prompt' as const,
    label: 'Western Stage 4 Aligned Suggestions Prompt',
    tradition: 'Western Tropical',
    rows: 6,
  },
  {
    key: 'western_stage4_fast_more_suggestions_prompt' as const,
    label: 'Western Stage 4 "Load More" Prompt',
    tradition: 'Western Tropical',
    rows: 4,
  },
] as const;

export const ChatUtilitiesPanel: React.FC<ChatUtilitiesPanelProps> = ({
  activeSubTab,
  selectedGuide,
  activeGuideMeta,
  activeGuide,
  toolPrompts,
  engineDefaults,
  engineOverrides,
  savingToolSlug,
  savingEngine,
  resetting,
  onSelectSubTab,
  onChangeToolPrompt,
  onSaveToolPrompt,
  onUpdateActiveGuide,
  onResetGuideScope,
  onChangeEngineOverrides,
  onSaveEnginePromptsOnly,
  onResetEngineKey,
  onOpenPromptLibrary,
}) => {
  const guideLabel = activeGuideMeta?.displayName || selectedGuide;

  const renderSharedToolEditor = (
    slug: 'question_generator' | 'prompt_expander' | 'prompt_optimizer'
  ) => {
    const entry = toolPrompts[slug];
    if (!entry) {
      return (
        <StudioSectionCard
          title="Shared Utility Prompt"
          badge={<ScopeBadge kind="global" />}
        >
          <p className="text-xs text-[#8B8275]">Loading {activeSubTab} prompt template...</p>
        </StudioSectionCard>
      );
    }

    const isCustomized = entry.prompt_body.trim() !== entry.default_prompt_body.trim();
    const hasOverride = Boolean(activeGuide.discover_prompt_override?.trim());

    return (
      <div className="space-y-4">
        <StudioSectionCard
          title={`${entry.label} — Shared Default Prompt`}
          description={
            <>
              Slug: <span className="font-mono text-[#3D3830]">{entry.slug}</span> · v
              {entry.version} · Runs in{' '}
              <span className="font-mono">geminiOrchestrator.ts (runQuickTool)</span> via the
              global Utility Model.
            </>
          }
          icon={slug === 'question_generator' ? Compass : Wand2}
          badge={
            <div className="flex items-center gap-1.5">
              <ScopeBadge kind="global" />
              <ScopeBadge
                kind={isCustomized ? 'vedic_mode' : 'inherited'}
                label={isCustomized ? 'Customized' : 'Code Default'}
              />
            </div>
          }
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenPromptLibrary(entry.slug)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/18 bg-[#FDFBF7] px-3 py-1.5 text-xs font-semibold text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer"
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span>Open in Prompt Library</span>
              </button>
              <button
                type="button"
                disabled={!isCustomized}
                onClick={() => onChangeToolPrompt(slug, entry.default_prompt_body)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/18 bg-[#FDFBF7] px-3 py-1.5 text-xs font-semibold text-[#5C5449] hover:text-[#3D3830] disabled:opacity-40 transition-colors cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Restore Seed</span>
              </button>
              <button
                type="button"
                disabled={savingToolSlug === slug}
                onClick={() => onSaveToolPrompt(slug)}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-3.5 py-1.5 text-xs font-semibold text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-50 transition-colors cursor-pointer"
              >
                <Save className="h-3.5 w-3.5" />
                <span>
                  {savingToolSlug === slug ? 'Saving...' : `Save Shared ${entry.label}`}
                </span>
              </button>
            </div>
          }
        >
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-bold text-[#3D3830]">Shared Prompt Instructions</label>
              <span className="font-mono text-[11px] tabular-nums text-[#8B8275]">
                {entry.prompt_body.length} chars · ~{approxTokens(entry.prompt_body)} tokens
              </span>
            </div>
            <textarea
              rows={9}
              value={entry.prompt_body}
              onChange={(e) => onChangeToolPrompt(slug, e.target.value)}
              className="w-full rounded-2xl border border-[#3D3830]/15 bg-[#FAF7F2] p-4 font-mono text-xs leading-relaxed text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none resize-y"
            />
          </div>
        </StudioSectionCard>

        {activeSubTab === 'discover' && (
          <StudioSectionCard
            title={`Discover Override — ${guideLabel}`}
            description={
              <>
                Optional per-guide override stored in{' '}
                <span className="font-mono">per_guide_chatbot_config</span>. Leave blank to
                inherit the shared <span className="font-mono">question_generator</span> prompt.
                Completely separate from Stage 4 post-answer Suggestions.
              </>
            }
            icon={Compass}
            badge={
              <ScopeBadge
                kind={hasOverride ? 'guide_override' : 'inherited'}
                label={hasOverride ? 'Guide Override' : 'Inherited'}
              />
            }
            actions={
              <button
                type="button"
                disabled={resetting || !hasOverride}
                onClick={() => onResetGuideScope('discover')}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/18 bg-[#FDFBF7] px-3 py-1.5 text-xs font-semibold text-[#5C5449] hover:text-[#3D3830] disabled:opacity-40 transition-colors cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Clear Override</span>
              </button>
            }
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-bold text-[#3D3830]">
                  Custom Discover Prompt for {guideLabel}
                </label>
                <span className="font-mono text-[11px] tabular-nums text-[#8B8275]">
                  {(activeGuide.discover_prompt_override || '').length} chars
                </span>
              </div>
              <textarea
                rows={7}
                value={activeGuide.discover_prompt_override || ''}
                onChange={(e) =>
                  onUpdateActiveGuide((g) => ({
                    ...g,
                    isCustomized: true,
                    discover_prompt_override: e.target.value,
                  }))
                }
                placeholder="Leave blank to inherit Shared Discover Prompt..."
                className="w-full rounded-2xl border border-[#3D3830]/15 bg-[#FAF7F2] p-4 font-mono text-xs leading-relaxed text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none resize-y"
              />
              <p className="text-[11px] text-[#8B8275]">
                Use the top-right <strong>Save Guide</strong> button to persist this per-guide
                override independently of the shared tool prompt above.
              </p>
            </div>
          </StudioSectionCard>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <StudioSubTabStrip
        items={UTILITIES_SUB_TABS.map((u) => ({
          ...u,
          icon:
            u.key === 'discover'
              ? Compass
              : u.key === 'suggestions'
                ? Sparkles
                : Wand2,
        }))}
        activeKey={activeSubTab}
        onSelect={onSelectSubTab}
      />

      {activeSubTab === 'discover' && renderSharedToolEditor('question_generator')}
      {activeSubTab === 'expand' && renderSharedToolEditor('prompt_expander')}
      {activeSubTab === 'refine' && renderSharedToolEditor('prompt_optimizer')}

      {activeSubTab === 'suggestions' && (
        <div className="space-y-4">
          <StudioSectionCard
            title={`${guideLabel} — Stage 4 Suggestions Controls`}
            description="Post-answer Followup & Deeper Analysis cards (executed independently in suggestionEngine.ts, separate from composer Discover)."
            icon={Sparkles}
            badge={<ScopeBadge kind="guide_override" label={`Guide: ${guideLabel}`} />}
            actions={
              <button
                type="button"
                disabled={resetting}
                onClick={() => onResetGuideScope('suggestions')}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/18 bg-[#FDFBF7] px-3 py-1.5 text-xs font-semibold text-[#5C5449] hover:text-[#3D3830] disabled:opacity-40 transition-colors cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset Suggestions</span>
              </button>
            }
          >
            <TactileSwitchCard
              checked={activeGuide.suggestions.enabled}
              onChange={(next) =>
                onUpdateActiveGuide((g) => ({
                  ...g,
                  isCustomized: true,
                  suggestions: { ...g.suggestions, enabled: next },
                  features: { ...g.features, followups: next },
                }))
              }
              label={`Enable Suggestions for ${guideLabel}`}
              description={
                activeGuide.suggestions.enabled
                  ? 'Active — runs Stage 4 suggestion generation and shows suggestion cards beneath replies.'
                  : 'Disabled — completely skips Stage 4 OpenRouter calls (zero token spend) and hides suggestion cards.'
              }
            />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <TactileSwitchCard
                checked={Boolean(activeGuide.suggestions.followups_enabled)}
                onChange={(next) =>
                  onUpdateActiveGuide((g) => ({
                    ...g,
                    isCustomized: true,
                    suggestions: { ...g.suggestions, followups_enabled: next },
                  }))
                }
                label="Followup Column"
                description="Natural everyday next questions tailored to the reading."
              />
              <TactileSwitchCard
                checked={Boolean(activeGuide.suggestions.deeper_analysis_enabled)}
                onChange={(next) =>
                  onUpdateActiveGuide((g) => ({
                    ...g,
                    isCustomized: true,
                    suggestions: { ...g.suggestions, deeper_analysis_enabled: next },
                  }))
                }
                label="Deeper Analysis Column"
                description="Multi-system analytical lenses with hidden technical cues."
              />
              <TactileSwitchCard
                checked={Boolean(activeGuide.suggestions.default_expanded)}
                onChange={(next) =>
                  onUpdateActiveGuide((g) => ({
                    ...g,
                    isCustomized: true,
                    suggestions: { ...g.suggestions, default_expanded: next },
                  }))
                }
                label="Expand by Default"
                description="Default card state for new replies in Chat."
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#3D3830]/10">
              <div className="space-y-1.5">
                <span className="text-xs font-bold text-[#3D3830]">Max Followups per Reply</span>
                <CustomSelect
                  value={String(activeGuide.suggestions.max_followups)}
                  onChange={(val) =>
                    onUpdateActiveGuide((g) => ({
                      ...g,
                      isCustomized: true,
                      suggestions: { ...g.suggestions, max_followups: Number(val) || 8 },
                    }))
                  }
                  ariaLabel="Maximum followups per reply"
                  surface="canvas"
                  className="w-full"
                  options={SUGGESTION_COUNT_OPTIONS}
                />
              </div>

              <div className="space-y-1.5">
                <span className="text-xs font-bold text-[#3D3830]">
                  Max Deeper Analysis Items per Reply
                </span>
                <CustomSelect
                  value={String(activeGuide.suggestions.max_deeper_analysis)}
                  onChange={(val) =>
                    onUpdateActiveGuide((g) => ({
                      ...g,
                      isCustomized: true,
                      suggestions: { ...g.suggestions, max_deeper_analysis: Number(val) || 4 },
                    }))
                  }
                  ariaLabel="Maximum deeper analysis suggestions per reply"
                  surface="canvas"
                  className="w-full"
                  options={SUGGESTION_COUNT_OPTIONS}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2 border-t border-[#3D3830]/10">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-bold text-[#3D3830]">
                    Followups Generation Rules
                  </label>
                  <span className="font-mono text-[11px] tabular-nums text-[#8B8275]">
                    {activeGuide.suggestions.followups_rules.length} / 4000
                  </span>
                </div>
                <textarea
                  rows={7}
                  value={activeGuide.suggestions.followups_rules}
                  onChange={(e) =>
                    onUpdateActiveGuide((g) => ({
                      ...g,
                      isCustomized: true,
                      suggestions: { ...g.suggestions, followups_rules: e.target.value },
                    }))
                  }
                  className="w-full rounded-2xl border border-[#3D3830]/15 bg-[#FAF7F2] p-3.5 font-mono text-xs leading-relaxed text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none resize-y"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-bold text-[#3D3830]">
                    Deeper Analysis Grandmaster Rules
                  </label>
                  <span className="font-mono text-[11px] tabular-nums text-[#8B8275]">
                    {activeGuide.suggestions.deeper_analysis_rules.length} / 5000
                  </span>
                </div>
                <textarea
                  rows={7}
                  value={activeGuide.suggestions.deeper_analysis_rules}
                  onChange={(e) =>
                    onUpdateActiveGuide((g) => ({
                      ...g,
                      isCustomized: true,
                      suggestions: {
                        ...g.suggestions,
                        deeper_analysis_rules: e.target.value,
                      },
                    }))
                  }
                  className="w-full rounded-2xl border border-[#3D3830]/15 bg-[#FAF7F2] p-3.5 font-mono text-xs leading-relaxed text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none resize-y"
                />
              </div>
            </div>
          </StudioSectionCard>

          {engineDefaults && (
            <StudioSectionCard
              title="Shared Stage 4 Suggestions Templates"
              description="Global Vedic & Western templates executed after replies in suggestionEngine.ts. Strictly isolated per tradition and separate from Discover."
              icon={Sparkles}
              badge={<ScopeBadge kind="global" />}
              actions={
                <button
                  type="button"
                  disabled={savingEngine}
                  onClick={onSaveEnginePromptsOnly}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-3.5 py-1.5 text-xs font-semibold text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-50 transition-colors cursor-pointer"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>{savingEngine ? 'Saving...' : 'Save Templates'}</span>
                </button>
              }
            >
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {STAGE4_TEMPLATE_FIELDS.map((tpl) => {
                  const val = engineOverrides[tpl.key] ?? engineDefaults[tpl.key];
                  const isCustom =
                    typeof engineOverrides[tpl.key] === 'string' &&
                    engineOverrides[tpl.key]!.trim() !== engineDefaults[tpl.key].trim();
                  return (
                    <div
                      key={tpl.key}
                      className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-3.5 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                          <span className="text-xs font-bold text-[#3D3830]">{tpl.label}</span>
                          <ScopeBadge
                            kind={isCustom ? 'vedic_mode' : 'inherited'}
                            label={isCustom ? 'Customized' : 'Code Default'}
                          />
                        </div>
                        {isCustom && (
                          <button
                            type="button"
                            disabled={savingEngine}
                            onClick={() => onResetEngineKey(tpl.key)}
                            className="text-[11px] font-semibold text-[#7A3E36] hover:underline cursor-pointer"
                          >
                            Reset
                          </button>
                        )}
                      </div>
                      <textarea
                        rows={tpl.rows}
                        value={val}
                        onChange={(e) =>
                          onChangeEngineOverrides((prev) => ({
                            ...prev,
                            [tpl.key]: e.target.value,
                          }))
                        }
                        className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] p-3 font-mono text-xs leading-relaxed text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none resize-y"
                      />
                      <div className="flex items-center justify-between text-[10px] font-mono text-[#8B8275]">
                        <span>{tpl.tradition}</span>
                        <span>
                          {val.length} chars · ~{approxTokens(val)} tokens
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </StudioSectionCard>
          )}
        </div>
      )}
    </div>
  );
};

export default ChatUtilitiesPanel;
