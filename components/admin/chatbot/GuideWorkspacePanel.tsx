import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  BookOpen,
  ChevronDown,
  ChevronRight,
  Download,
  Eye,
  EyeOff,
  GripVertical,
  Lock,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import AstrologerAvatar from '../../app/AstrologerAvatar';
import CustomSelect from '../../app/CustomSelect';
import {
  CHAT_STYLE_OPTIONS,
  type ChatStyle,
} from '../../app/chatTypes';
import EffectiveGuideConfigCard, {
  type EffectiveAiRuntimeSnapshot,
  type EffectiveConfigNavTarget,
} from '../EffectiveGuideConfigCard';
import {
  ScopeBadge,
  StudioSectionCard,
  StudioSubTabStrip,
  TactileSwitchCard,
} from './ChatbotUiPrimitives';
import {
  GUIDE_SUB_TABS,
  type GuideWorkspaceSubTab,
  VEDIC_COUNCIL_SLUGS,
} from './chatbotStudioTypes';

export interface GuideFeatureFlagItem {
  key: string;
  label: string;
  description: string;
}

export interface GuideModularRuleItem {
  id: string;
  title: string;
  body: string;
  enabled: boolean;
  source_slug?: string | null;
  updated_at?: string;
}

export interface GuideOutputFormatOption {
  slug: string;
  display_name: string;
  version: number;
  char_count: number;
  is_active: boolean;
}

export interface GuideSystemPromptEditorState {
  id: string | null;
  slug: string;
  display_name: string;
  subtitle: string | null;
  prompt_body: string;
  default_prompt_body: string;
  model_id: string | null;
  is_active: boolean;
  version: number;
  updated_at: string | null;
}

export interface GuideWorkspaceMeta {
  slug: string;
  displayName: string;
  subtitle: string;
  pillar: 'council' | 'companion' | 'clarity';
  hasSystemPromptRow: boolean;
  defaultWelcomeTitle: string;
  defaultWelcomeSubtitle: string;
  isCustom?: boolean;
}

export interface GuideWorkspaceState {
  slug: string;
  isCustomized: boolean;
  welcome_title: string;
  welcome_subtitle: string;
  general_ready_message: string;
  composer_placeholder: string;
  chat_style?: ChatStyle;
  features: Record<string, boolean | undefined>;
  modular_rules: GuideModularRuleItem[];
  has_custom_modular_rules: boolean;
  suggestions: {
    enabled: boolean;
    [key: string]: unknown;
  };
  model_id: string | null;
  output_format_slug?: string | null;
  avatar_url?: string | null;
}

export interface GuideWorkspacePanelProps {
  selectedGuide: string;
  activeGuideMeta: GuideWorkspaceMeta;
  activeGuide: GuideWorkspaceState;
  activeSystemPrompt: GuideSystemPromptEditorState | null;
  activeSubTab: GuideWorkspaceSubTab;
  onSelectSubTab: (tab: GuideWorkspaceSubTab) => void;
  vedicExecutionMode: 'legacy_o01_o12' | 'direct_ci' | 'adaptive_ci';
  directCiMasterPromptSlug?: string;
  directCiDefaultRepresentation?: 'micro' | 'domain' | 'full';
  adaptiveCiConfig?: Record<string, unknown>;
  globalDefaultOutput: string;
  globalFeatures: Record<string, boolean | undefined>;
  globalDefaultSuggestionsEnabled?: boolean;
  aiRuntime: EffectiveAiRuntimeSnapshot | null;
  isCurrentGuideCustomized: boolean;
  resetting: boolean;
  uploadingGuideDp: boolean;
  guideDpError: string | null;
  guideModelDropdownOptions: Array<{ value: string; label: string; hint?: string; description?: string }>;
  outputFormatPrompts: GuideOutputFormatOption[];
  featureToggles: GuideFeatureFlagItem[];
  libraryImportOptions: Array<{ value: string; label: string; description?: string }>;
  expandedRuleIds: Record<string, boolean>;
  onToggleRuleExpand: (ruleId: string) => void;
  onUpdateActiveGuide: (updater: (prev: GuideWorkspaceState) => GuideWorkspaceState) => void;
  onUpdateActiveSystemPrompt: (
    updater: (prev: GuideSystemPromptEditorState) => GuideSystemPromptEditorState
  ) => void;
  onResetGuideScope: (scope: 'all' | 'system_prompt' | 'features' | 'welcome' | 'rules') => void;
  onUploadGuideDp: (file: File) => Promise<void>;
  onRemoveGuideDp: () => void;
  onAddCustomRule: () => void;
  onImportFromLibrary: (promptId: string) => void;
  onMoveModularRule: (fromIdx: number, toIdx: number) => void;
  onOpenIoModal: (scope: 'all' | 'guide' | 'rules', focus: 'export' | 'import') => void;
  onNavigateTarget: (target: EffectiveConfigNavTarget) => void;
  onOpenPromptLibrary: (slug: string) => void;
  onNavigateAdminSection?: (path: string) => void;
  isDefaultExpert?: boolean;
  onDeleteGuide?: () => void;
  nonPromptEditorSlot?: React.ReactNode;
}

const VEDIC_COUNCIL_SET = new Set<string>(VEDIC_COUNCIL_SLUGS);

function approxTokens(text: string): number {
  const len = (text || '').trim().length;
  return len === 0 ? 0 : Math.ceil(len / 4);
}

function getPillarBadgeLabel(slug: string, pillar: 'council' | 'companion' | 'clarity'): string {
  if (VEDIC_COUNCIL_SET.has(slug)) return 'Vedic Council';
  if (slug === 'western_astrologer' || slug === 'hellenistic_astrologer') {
    return 'Western & Hellenistic';
  }
  if (slug === 'learn_astrology') return 'Learning & Utility';
  if (pillar === 'companion') return 'Companion';
  if (pillar === 'clarity') return 'Clarity';
  return 'Council';
}

export const GuideWorkspacePanel: React.FC<GuideWorkspacePanelProps> = ({
  selectedGuide,
  activeGuideMeta,
  activeGuide,
  activeSystemPrompt,
  activeSubTab,
  onSelectSubTab,
  vedicExecutionMode,
  directCiMasterPromptSlug,
  directCiDefaultRepresentation,
  adaptiveCiConfig,
  globalDefaultOutput,
  globalFeatures,
  globalDefaultSuggestionsEnabled,
  aiRuntime,
  isCurrentGuideCustomized,
  resetting,
  uploadingGuideDp,
  guideDpError,
  guideModelDropdownOptions,
  outputFormatPrompts,
  featureToggles,
  libraryImportOptions,
  expandedRuleIds,
  onToggleRuleExpand,
  onUpdateActiveGuide,
  onUpdateActiveSystemPrompt,
  onResetGuideScope,
  onUploadGuideDp,
  onRemoveGuideDp,
  onAddCustomRule,
  onImportFromLibrary,
  onMoveModularRule,
  onOpenIoModal,
  onNavigateTarget,
  onOpenPromptLibrary,
  onNavigateAdminSection,
  isDefaultExpert = false,
  onDeleteGuide,
  nonPromptEditorSlot,
}) => {
  const headerDpInputRef = useRef<HTMLInputElement | null>(null);
  const welcomeDpInputRef = useRef<HTMLInputElement | null>(null);
  const [draggedRuleIdx, setDraggedRuleIdx] = useState<number | null>(null);
  const [dragOverRuleIdx, setDragOverRuleIdx] = useState<number | null>(null);

  const isVedicCouncil = activeGuideMeta.pillar === 'council' && VEDIC_COUNCIL_SET.has(selectedGuide);
  const aci = adaptiveCiConfig && typeof adaptiveCiConfig === 'object' ? adaptiveCiConfig : {};
  const aciMasterSlug =
    typeof aci.master_prompt_slug === 'string' && aci.master_prompt_slug.trim()
      ? aci.master_prompt_slug.trim()
      : 'aci_master';
  const directMasterSlug = directCiMasterPromptSlug?.trim() || '';

  const isPromptActive = activeGuideMeta.hasSystemPromptRow
    ? (activeSystemPrompt?.is_active ?? true)
    : true;
  const displayName = activeSystemPrompt?.display_name?.trim() || activeGuideMeta.displayName;
  const displaySubtitle = activeSystemPrompt?.subtitle || activeGuideMeta.subtitle;

  const isPromptCustomized = Boolean(
    activeSystemPrompt &&
      activeSystemPrompt.prompt_body.trim() !== activeSystemPrompt.default_prompt_body.trim()
  );

  const enabledRulesCount = activeGuide.modular_rules.filter(
    (r) => r.enabled && r.body.trim()
  ).length;
  const enabledRulesCombinedText = activeGuide.modular_rules
    .filter((r) => r.enabled && r.body.trim())
    .map((r) => r.body.trim())
    .join('\n\n');

  const handleDpFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    await onUploadGuideDp(file);
  };

  const renderDpControls = (inputRef: React.RefObject<HTMLInputElement | null>, compact = false) => (
    <>
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={(e) => void handleDpFileSelect(e)}
      />
      <button
        type="button"
        disabled={uploadingGuideDp}
        onClick={() => inputRef.current?.click()}
        className={`inline-flex items-center gap-1.5 rounded-lg border border-[#3D3830]/20 bg-[#FDFBF7] font-semibold text-[#3D3830] hover:bg-[#F1ECE3] disabled:opacity-50 transition-colors cursor-pointer ${
          compact ? 'px-2.5 py-1 text-[11px]' : 'px-3 py-1.5 text-xs'
        }`}
      >
        <Upload className={compact ? 'h-3 w-3' : 'h-3.5 w-3.5'} />
        <span>
          {uploadingGuideDp ? 'Uploading…' : activeGuide.avatar_url ? 'Replace DP' : 'Upload DP'}
        </span>
      </button>
      {activeGuide.avatar_url && (
        <button
          type="button"
          disabled={uploadingGuideDp}
          onClick={onRemoveGuideDp}
          className={`inline-flex items-center gap-1.5 rounded-lg border border-[#7A3E36]/25 bg-[#FDFBF7] font-semibold text-[#7A3E36] hover:bg-[#7A3E36]/8 transition-colors cursor-pointer ${
            compact ? 'px-2.5 py-1 text-[11px]' : 'px-3 py-1.5 text-xs'
          }`}
        >
          <Trash2 className={compact ? 'h-3 w-3' : 'h-3.5 w-3.5'} />
          <span>Remove</span>
        </button>
      )}
    </>
  );

  return (
    <div className="space-y-4">
      {/* Persistent Guide Identity Header Band (modeled on Companions Studio) */}
      <section className="rounded-2xl border border-[#3D3830]/15 bg-[#FDFBF7] overflow-hidden">
        <div className="bg-[#E8E0D2] border-b border-[#3D3830]/12 px-5 py-4 flex flex-col gap-3">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3.5 min-w-0">
              <div className="shrink-0">
                <AstrologerAvatar
                  name={displayName}
                  slug={selectedGuide}
                  avatarUrl={activeGuide.avatar_url ?? null}
                  size="lg"
                />
              </div>

              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-bold text-[#3D3830] tracking-tight truncate">
                    {displayName}
                  </h2>

                  {/* Locked Slug Badge */}
                  <span
                    title="Slugs are immutable foreign keys across conversations, overrides, and prompt rows."
                    className="inline-flex items-center gap-1 rounded-md border border-[#3D3830]/20 bg-[#FDFBF7]/85 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#5C5449]"
                  >
                    <Lock className="h-2.5 w-2.5 text-[#8B8275]" />
                    <span>{selectedGuide}</span>
                  </span>

                  <span className="inline-flex items-center rounded-md border border-[#B8965A]/45 bg-[#B8965A]/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#3D3830]">
                    {getPillarBadgeLabel(selectedGuide, activeGuideMeta.pillar)}
                  </span>

                  {isCurrentGuideCustomized && (
                    <ScopeBadge kind="guide_override" label="Customized" />
                  )}
                </div>

                <p className="text-xs text-[#5C5449] leading-snug max-w-2xl">
                  {displaySubtitle}
                </p>

                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  {renderDpControls(headerDpInputRef, true)}
                  <span className="text-[11px] text-[#5C5449]">
                    Need to reorder guides?{' '}
                    <button
                      type="button"
                      onClick={() =>
                        onNavigateTarget({ section: 'defaults_ordering', tab: 'ordering' })
                      }
                      className="font-semibold text-[#3D3830] underline decoration-[#3D3830]/35 underline-offset-2 hover:text-[#4A453D] cursor-pointer"
                    >
                      Open Defaults &amp; Ordering
                    </button>
                  </span>
                </div>
                {guideDpError && (
                  <p className="text-[11px] font-medium text-[#7A3E36]">{guideDpError}</p>
                )}
              </div>
            </div>

            {/* Right Identity Actions */}
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {activeGuideMeta.hasSystemPromptRow && activeSystemPrompt ? (
                <button
                  type="button"
                  role="switch"
                  aria-checked={activeSystemPrompt.is_active}
                  onClick={() =>
                    onUpdateActiveSystemPrompt((sp) => ({
                      ...sp,
                      is_active: !sp.is_active,
                    }))
                  }
                  className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    activeSystemPrompt.is_active
                      ? 'border-[#2D6A4F]/35 bg-[#2D6A4F]/12 text-[#2D6A4F] hover:bg-[#2D6A4F]/18'
                      : 'border-[#3D3830]/20 bg-[#FDFBF7] text-[#5C5449] hover:bg-[#F1ECE3]'
                  }`}
                >
                  {activeSystemPrompt.is_active ? (
                    <Eye className="h-3.5 w-3.5" />
                  ) : (
                    <EyeOff className="h-3.5 w-3.5" />
                  )}
                  <span>{activeSystemPrompt.is_active ? 'Active in Chat' : 'Hidden'}</span>
                  <span
                    aria-hidden="true"
                    className={`relative inline-flex h-[18px] w-[32px] items-center rounded-full transition-colors ${
                      activeSystemPrompt.is_active ? 'bg-[#2D6A4F]' : 'bg-[#3D3830]/25'
                    }`}
                  >
                    <span
                      className={`inline-block h-[13px] w-[13px] rounded-full bg-[#FDFBF7] transition-transform ${
                        activeSystemPrompt.is_active ? 'translate-x-[16px]' : 'translate-x-[2px]'
                      }`}
                    />
                  </span>
                </button>
              ) : (
                <span
                  title="Visibility for Companion and Clarity is managed from their dedicated engine settings."
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7]/75 px-3 py-1.5 text-[11px] font-semibold text-[#5C5449]"
                >
                  <Lock className="h-3 w-3 text-[#8B8275]" />
                  <span>{isPromptActive ? 'Engine Managed' : 'Hidden'}</span>
                </span>
              )}

              <button
                type="button"
                onClick={() => onOpenIoModal('guide', 'export')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#3D3830]/20 bg-[#FDFBF7] px-3 py-1.5 text-xs font-semibold text-[#3D3830] hover:bg-[#FAF7F2] cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Export</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenIoModal('guide', 'import')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#3D3830]/20 bg-[#FDFBF7] px-3 py-1.5 text-xs font-semibold text-[#3D3830] hover:bg-[#FAF7F2] cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>Import</span>
              </button>

              {isCurrentGuideCustomized && (
                <button
                  type="button"
                  disabled={resetting}
                  onClick={() => onResetGuideScope('all')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#7A3E36]/30 bg-[#FDFBF7] px-3 py-1.5 text-xs font-semibold text-[#7A3E36] hover:bg-[#7A3E36]/8 disabled:opacity-50 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset Guide Scope</span>
                </button>
              )}

              {activeGuideMeta.hasSystemPromptRow && onDeleteGuide && (
                <button
                  type="button"
                  disabled={isDefaultExpert}
                  title={
                    isDefaultExpert
                      ? 'Change Default Council Guide in Defaults & Ordering before removing this astrologer.'
                      : activeGuideMeta.isCustom
                        ? `Permanently delete ${displayName}`
                        : `Hide ${displayName} from front-end users`
                  }
                  onClick={onDeleteGuide}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#7A3E36]/35 bg-[#FDFBF7] px-3 py-1.5 text-xs font-semibold text-[#7A3E36] hover:bg-[#7A3E36]/10 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>{activeGuideMeta.isCustom ? 'Delete' : 'Hide / Remove'}</span>
                </button>
              )}
            </div>
          </div>

          <p className="text-[10px] text-[#5C5449] flex items-center gap-1.5 border-t border-[#3D3830]/10 pt-2">
            <Lock className="h-3 w-3 text-[#8B8275] shrink-0" />
            <span>
              Slug <span className="font-mono font-semibold">{selectedGuide}</span> is locked because it acts as an immutable foreign key across conversations, message history, and guide overrides.
            </span>
          </p>
        </div>

        {/* 5 Clean Non-Scrolling Sub-Tabs */}
        <div className="px-4 py-3 bg-[#FDFBF7]">
          <StudioSubTabStrip
            items={GUIDE_SUB_TABS}
            activeKey={activeSubTab}
            onSelect={onSelectSubTab}
          />
        </div>
      </section>

      {/* Non-prompt guide link banner (Companion & Clarity) */}
      {!activeGuideMeta.hasSystemPromptRow && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#B8965A]/45 bg-[#B8965A]/12 px-4 py-3 text-xs text-[#3D3830]">
          <div className="min-w-0 flex-1 leading-relaxed">
            {selectedGuide === 'companion' ? (
              <>
                <strong>Companion Studio link:</strong> Individual preset personas, portraits, layered Hard/Soft rules, and per-companion AI models are authored in <strong>Companions Authoring Studio</strong>. Engine-level Constitution and Matcher defaults remain editable below.
              </>
            ) : (
              <>
                <strong>Clarity engine prompt:</strong> Clarity has no row in <span className="font-mono">system_prompts</span>. Its persona prompt is stored under <strong>Engine &amp; Legacy → Companion &amp; Clarity</strong> (also editable below).
              </>
            )}
          </div>
          {selectedGuide === 'companion' && onNavigateAdminSection ? (
            <button
              type="button"
              onClick={() => onNavigateAdminSection('/app/admin/companions')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#3D3830]/20 bg-[#FDFBF7] px-3 py-1.5 text-[11px] font-semibold text-[#3D3830] hover:bg-[#EAE3D7] shrink-0 cursor-pointer"
            >
              <span>Open Companions Studio</span>
              <ArrowUpRight className="h-3 w-3" />
            </button>
          ) : selectedGuide === 'clarity' ? (
            <button
              type="button"
              onClick={() =>
                onNavigateTarget({ section: 'engine_legacy', tab: 'companion_clarity' })
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#3D3830]/20 bg-[#FDFBF7] px-3 py-1.5 text-[11px] font-semibold text-[#3D3830] hover:bg-[#EAE3D7] shrink-0 cursor-pointer"
            >
              <span>Open Companion &amp; Clarity Defaults</span>
              <ArrowUpRight className="h-3 w-3" />
            </button>
          ) : null}
        </div>
      )}

      {/* SUB-TAB 1: EFFECTIVE CONFIG */}
      {activeSubTab === 'effective' && (
        <EffectiveGuideConfigCard
          guideSlug={selectedGuide}
          guideName={displayName}
          pillar={activeGuideMeta.pillar}
          vedicExecutionMode={vedicExecutionMode}
          directCiMasterPromptSlug={directCiMasterPromptSlug}
          directCiDefaultRepresentation={directCiDefaultRepresentation}
          adaptiveCiConfig={adaptiveCiConfig}
          globalDefaultOutput={globalDefaultOutput}
          guideModelId={activeSystemPrompt?.model_id ?? activeGuide.model_id ?? null}
          guideOutputFormatSlug={activeGuide.output_format_slug ?? null}
          guideSystemPromptCustomized={isPromptCustomized}
          guideSystemPromptChars={activeSystemPrompt?.prompt_body.length ?? 0}
          guideSystemPromptVersion={activeSystemPrompt?.version ?? null}
          aiRuntime={aiRuntime}
          onNavigateTarget={onNavigateTarget}
          onOpenPromptLibrary={onOpenPromptLibrary}
        />
      )}

      {/* SUB-TAB 2: SYSTEM PROMPT */}
      {activeSubTab === 'prompt' && (
        <div className="space-y-4">
          {/* Honest Adaptive CI / Direct CI disclosure banner for Vedic Council guides */}
          {isVedicCouncil && vedicExecutionMode === 'adaptive_ci' && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[#B8965A]/50 bg-[#B8965A]/14 px-4 py-3.5 text-xs text-[#3D3830]">
              <div className="flex items-start gap-2.5 min-w-0">
                <AlertTriangle className="h-4 w-4 text-[#8B6A2F] shrink-0 mt-0.5" />
                <div className="min-w-0 leading-relaxed">
                  <p className="font-bold">Shared Master Prompt active in Adaptive CI</p>
                  <p className="text-[#5C5449] mt-0.5">
                    Adaptive CI currently loads the shared Master Prompt (
                    <span className="font-mono font-semibold text-[#3D3830]">{aciMasterSlug}</span>
                    ) across all Vedic Council guides. This guide&apos;s individual System Prompt body is used in Legacy O01–O12 mode (or after future practitioner-specific inheritance work).
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onOpenPromptLibrary(aciMasterSlug)}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#3D3830]/20 bg-[#FDFBF7] px-3 py-1.5 text-[11px] font-semibold text-[#3D3830] hover:bg-[#EAE3D7] shrink-0 cursor-pointer"
              >
                <BookOpen className="h-3 w-3" />
                <span>Open {aciMasterSlug}</span>
              </button>
            </div>
          )}

          {isVedicCouncil && vedicExecutionMode === 'direct_ci' && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[#B8965A]/50 bg-[#B8965A]/14 px-4 py-3.5 text-xs text-[#3D3830]">
              <div className="flex items-start gap-2.5 min-w-0">
                <AlertTriangle className="h-4 w-4 text-[#8B6A2F] shrink-0 mt-0.5" />
                <div className="min-w-0 leading-relaxed">
                  <p className="font-bold">Shared Master Prompt active in Direct CI</p>
                  <p className="text-[#5C5449] mt-0.5">
                    Direct CI currently loads the shared master prompt (
                    <span className="font-mono font-semibold text-[#3D3830]">
                      {directMasterSlug || 'Unassigned'}
                    </span>
                    ). This guide&apos;s individual System Prompt body is used only in Legacy O01–O12 mode.
                  </p>
                </div>
              </div>
              {directMasterSlug && (
                <button
                  type="button"
                  onClick={() => onOpenPromptLibrary(directMasterSlug)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#3D3830]/20 bg-[#FDFBF7] px-3 py-1.5 text-[11px] font-semibold text-[#3D3830] hover:bg-[#EAE3D7] shrink-0 cursor-pointer"
                >
                  <BookOpen className="h-3 w-3" />
                  <span>Open {directMasterSlug}</span>
                </button>
              )}
            </div>
          )}

          {activeGuideMeta.hasSystemPromptRow && activeSystemPrompt ? (
            <StudioSectionCard
              title={`${displayName} — System Prompt & Overrides`}
              description={
                <>
                  Stored in <span className="font-mono">system_prompts[slug=&quot;{selectedGuide}&quot;]</span> · v
                  <span className="font-mono tabular-nums">{activeSystemPrompt.version}</span>
                </>
              }
              badge={
                <ScopeBadge
                  kind={isPromptCustomized ? 'guide_override' : 'inherited'}
                  label={isPromptCustomized ? 'Customized' : 'Code Default'}
                />
              }
              actions={
                <button
                  type="button"
                  disabled={resetting}
                  onClick={() => onResetGuideScope('system_prompt')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#3D3830]/20 bg-[#FDFBF7] px-3 py-1.5 text-xs font-semibold text-[#5C5449] hover:text-[#3D3830] hover:bg-[#FAF7F2] disabled:opacity-50 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset to Code Default</span>
                </button>
              }
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <label className="block space-y-1.5">
                  <span className="text-xs font-bold text-[#3D3830]">Display Name</span>
                  <input
                    type="text"
                    value={activeSystemPrompt.display_name}
                    onChange={(e) =>
                      onUpdateActiveSystemPrompt((sp) => ({
                        ...sp,
                        display_name: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-bold text-[#3D3830]">Subtitle</span>
                  <input
                    type="text"
                    value={activeSystemPrompt.subtitle || ''}
                    onChange={(e) =>
                      onUpdateActiveSystemPrompt((sp) => ({
                        ...sp,
                        subtitle: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none"
                  />
                </label>

                <div className="space-y-1.5">
                  <span className="text-xs font-bold text-[#3D3830]">
                    OpenRouter Model Override
                  </span>
                  <CustomSelect
                    value={activeSystemPrompt.model_id || '__inherit__'}
                    onChange={(val) => {
                      const resolvedVal = val === '__inherit__' ? null : val;
                      onUpdateActiveSystemPrompt((sp) => ({
                        ...sp,
                        model_id: resolvedVal,
                      }));
                      onUpdateActiveGuide((g) => ({ ...g, model_id: resolvedVal }));
                    }}
                    ariaLabel="Guide OpenRouter model override"
                    surface="canvas"
                    className="w-full"
                    options={guideModelDropdownOptions}
                  />
                </div>

                {activeGuideMeta.pillar === 'council' && (
                  <div className="space-y-1.5">
                    <span className="text-xs font-bold text-[#3D3830]">
                      Council Output Format (<span className="font-mono font-normal">Adaptive CI</span>)
                    </span>
                    <CustomSelect
                      value={activeGuide.output_format_slug || '__global_default__'}
                      onChange={(val) =>
                        onUpdateActiveGuide((g) => ({
                          ...g,
                          output_format_slug: val === '__global_default__' ? null : val,
                        }))
                      }
                      ariaLabel="Guide Output Format override"
                      surface="canvas"
                      className="w-full"
                      options={[
                        {
                          value: '__global_default__',
                          label: 'Use Global Default Output Format',
                        },
                        ...outputFormatPrompts.map((ofp) => ({
                          value: ofp.slug,
                          label: `${ofp.display_name} (${ofp.slug} · v${ofp.version} · ${ofp.char_count} chars${ofp.is_active ? '' : ' · inactive'})`,
                        })),
                      ]}
                    />
                  </div>
                )}
              </div>

              <div className="space-y-1.5 pt-2 border-t border-[#3D3830]/10">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#3D3830]">
                    Core System Instructions
                  </span>
                  <span className="font-mono text-[11px] tabular-nums text-[#5C5449]">
                    {activeSystemPrompt.prompt_body.length.toLocaleString()} chars · ~
                    {approxTokens(activeSystemPrompt.prompt_body).toLocaleString()} tokens
                  </span>
                </div>
                <textarea
                  rows={12}
                  value={activeSystemPrompt.prompt_body}
                  onChange={(e) =>
                    onUpdateActiveSystemPrompt((sp) => ({
                      ...sp,
                      prompt_body: e.target.value,
                    }))
                  }
                  className="w-full rounded-2xl border border-[#3D3830]/15 bg-[#FAF7F2] p-4 font-mono text-xs leading-relaxed text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none resize-y"
                />
              </div>
            </StudioSectionCard>
          ) : (
            nonPromptEditorSlot || null
          )}
        </div>
      )}

      {/* SUB-TAB 3: FEATURES */}
      {activeSubTab === 'features' && (
        <StudioSectionCard
          title={`${displayName} — Feature Controls`}
          description={`Toggle composer and reply capabilities specifically for ${displayName}.`}
          actions={
            <button
              type="button"
              disabled={resetting}
              onClick={() => onResetGuideScope('features')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#3D3830]/20 bg-[#FDFBF7] px-3 py-1.5 text-xs font-semibold text-[#5C5449] hover:text-[#3D3830] hover:bg-[#FAF7F2] disabled:opacity-50 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Features</span>
            </button>
          }
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {featureToggles.map((feat) => {
              const enabled = Boolean(activeGuide.features[feat.key]);
              const globalVal = Boolean(globalFeatures[feat.key]);
              const isOverridden = enabled !== globalVal;
              return (
                <TactileSwitchCard
                  key={feat.key}
                  checked={enabled}
                  label={feat.label}
                  description={feat.description}
                  badge={
                    <ScopeBadge
                      kind={isOverridden ? 'guide_override' : 'inherited'}
                      label={isOverridden ? 'Guide Override' : 'Inherited'}
                    />
                  }
                  onChange={() =>
                    onUpdateActiveGuide((g) => ({
                      ...g,
                      isCustomized: true,
                      features: {
                        ...g.features,
                        [feat.key]: !enabled,
                      },
                    }))
                  }
                />
              );
            })}

            {/* Master Suggestions Switch */}
            <TactileSwitchCard
              checked={Boolean(activeGuide.suggestions.enabled)}
              label="Enable Suggestions (Followups & Deeper analysis)"
              description={`Master switch for ${displayName}. When OFF, skips Stage 4 suggestion LLM calls completely.`}
              badge={
                <ScopeBadge
                  kind={
                    typeof globalDefaultSuggestionsEnabled === 'boolean' &&
                    Boolean(activeGuide.suggestions.enabled) !== globalDefaultSuggestionsEnabled
                      ? 'guide_override'
                      : 'inherited'
                  }
                  label={
                    typeof globalDefaultSuggestionsEnabled === 'boolean' &&
                    Boolean(activeGuide.suggestions.enabled) !== globalDefaultSuggestionsEnabled
                      ? 'Guide Override'
                      : 'Inherited'
                  }
                />
              }
              onChange={() =>
                onUpdateActiveGuide((g) => ({
                  ...g,
                  isCustomized: true,
                  suggestions: {
                    ...g.suggestions,
                    enabled: !g.suggestions.enabled,
                  },
                  features: {
                    ...g.features,
                    followups: !g.suggestions.enabled,
                  },
                }))
              }
            />
          </div>
        </StudioSectionCard>
      )}

      {/* SUB-TAB 4: WELCOME & IDENTITY */}
      {activeSubTab === 'welcome' && (
        <StudioSectionCard
          title={`${displayName} — Welcome Copy & Display Picture`}
          description={`Greeting headline, subtitle, general-ready banner, composer placeholder, chat style, and 320×320 portrait for ${displayName}.`}
          actions={
            <button
              type="button"
              disabled={resetting}
              onClick={() => onResetGuideScope('welcome')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#3D3830]/20 bg-[#FDFBF7] px-3 py-1.5 text-xs font-semibold text-[#5C5449] hover:text-[#3D3830] hover:bg-[#FAF7F2] disabled:opacity-50 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Welcome Copy</span>
            </button>
          }
        >
          {/* Dedicated Display Picture Card */}
          <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <AstrologerAvatar
                name={displayName}
                slug={selectedGuide}
                avatarUrl={activeGuide.avatar_url ?? null}
                size="lg"
              />
              <div className="min-w-0 space-y-0.5">
                <p className="text-xs font-bold text-[#3D3830]">Display Picture (DP)</p>
                <p className="text-[11px] text-[#5C5449] leading-relaxed">
                  Square 320×320 portrait shown across chat tabs, sidebar, headers, and the switcher. Falls back to initials when empty.
                </p>
                {guideDpError && (
                  <p className="text-[11px] font-medium text-[#7A3E36]">{guideDpError}</p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0 flex-wrap">
              {renderDpControls(welcomeDpInputRef, false)}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-bold text-[#3D3830]">New Chat Headline</span>
              <input
                type="text"
                value={activeGuide.welcome_title}
                onChange={(e) =>
                  onUpdateActiveGuide((g) => ({
                    ...g,
                    isCustomized: true,
                    welcome_title: e.target.value,
                  }))
                }
                placeholder={activeGuideMeta.defaultWelcomeTitle || "I'm ready"}
                className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-bold text-[#3D3830]">Optional Subtitle</span>
              <input
                type="text"
                value={activeGuide.welcome_subtitle}
                onChange={(e) =>
                  onUpdateActiveGuide((g) => ({
                    ...g,
                    isCustomized: true,
                    welcome_subtitle: e.target.value,
                  }))
                }
                placeholder={activeGuideMeta.defaultWelcomeSubtitle || 'Optional calm helper line...'}
                className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none"
              />
            </label>

            <label className="block space-y-1.5 md:col-span-2">
              <span className="text-xs font-bold text-[#3D3830]">General Chart Ready Message</span>
              <textarea
                rows={2}
                value={activeGuide.general_ready_message}
                onChange={(e) =>
                  onUpdateActiveGuide((g) => ({
                    ...g,
                    isCustomized: true,
                    general_ready_message: e.target.value,
                  }))
                }
                className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none resize-y"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-bold text-[#3D3830]">Composer Placeholder Text</span>
              <input
                type="text"
                value={activeGuide.composer_placeholder}
                onChange={(e) =>
                  onUpdateActiveGuide((g) => ({
                    ...g,
                    isCustomized: true,
                    composer_placeholder: e.target.value,
                  }))
                }
                className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none"
              />
            </label>

            <div className="space-y-1.5">
              <span className="text-xs font-bold text-[#3D3830]">Default Chat Render Style</span>
              <CustomSelect
                value={activeGuide.chat_style || 'structured'}
                onChange={(val) =>
                  onUpdateActiveGuide((g) => ({
                    ...g,
                    isCustomized: true,
                    chat_style: val as ChatStyle,
                  }))
                }
                ariaLabel="Select default chat render style for guide"
                surface="canvas"
                className="w-full"
                options={CHAT_STYLE_OPTIONS.map((opt) => ({
                  value: opt.value,
                  label: opt.label,
                  hint: opt.description,
                }))}
              />
              <p className="text-[11px] text-[#5C5449]">
                {CHAT_STYLE_OPTIONS.find(
                  (o) => o.value === (activeGuide.chat_style || 'structured')
                )?.description || 'Controls message layout and typography in the chat thread.'}
              </p>
            </div>
          </div>
        </StudioSectionCard>
      )}

      {/* SUB-TAB 5: RULES STACK */}
      {activeSubTab === 'rules' && (
        <StudioSectionCard
          title={`${displayName} — Modular Rules Stack`}
          description={
            <>
              Drag cards to reorder priority. Enabled blocks combine as <span className="font-mono">RULE #1, RULE #2…</span> at runtime (in Adaptive CI, requires the Modular Rules module toggle).
            </>
          }
          badge={
            <span className="rounded-md border border-[#3D3830]/15 bg-[#FDFBF7] px-2 py-0.5 font-mono text-[10px] font-bold tabular-nums text-[#5C5449]">
              {enabledRulesCount} enabled · {enabledRulesCombinedText.length.toLocaleString()} chars · ~
              {approxTokens(enabledRulesCombinedText).toLocaleString()} tokens
            </span>
          }
          actions={
            <>
              <button
                type="button"
                onClick={() => onOpenIoModal('rules', 'export')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#3D3830]/20 bg-[#FDFBF7] px-3 py-1.5 text-xs font-semibold text-[#3D3830] hover:bg-[#FAF7F2] cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Export Rules</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenIoModal('rules', 'import')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#3D3830]/20 bg-[#FDFBF7] px-3 py-1.5 text-xs font-semibold text-[#3D3830] hover:bg-[#FAF7F2] cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>Import Rules</span>
              </button>
              <button
                type="button"
                disabled={resetting}
                onClick={() => onResetGuideScope('rules')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#3D3830]/20 bg-[#FDFBF7] px-3 py-1.5 text-xs font-semibold text-[#5C5449] hover:text-[#3D3830] hover:bg-[#FAF7F2] disabled:opacity-50 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset Guide Rules</span>
              </button>
            </>
          }
        >
          {/* Add / Import Toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-3">
            <button
              type="button"
              onClick={onAddCustomRule}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#4A453D] px-4 py-2 text-xs font-semibold text-[#FAF7F2] hover:bg-[#38342E] transition-colors shrink-0 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Custom Rule</span>
            </button>

            {libraryImportOptions.length > 0 && (
              <div className="flex-1 min-w-0 flex items-center gap-2">
                <span className="text-xs text-[#5C5449] shrink-0">Import from Prompt Library:</span>
                <div className="flex-1 min-w-0">
                  <CustomSelect
                    value=""
                    onChange={(promptId) => onImportFromLibrary(promptId)}
                    placeholder="Choose a library prompt to append..."
                    ariaLabel="Import prompt from library into guide rules"
                    surface="elevated"
                    size="sm"
                    className="w-full"
                    options={libraryImportOptions}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Draggable Modular Rule Cards */}
          <div className="space-y-2.5">
            {activeGuide.modular_rules.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#3D3830]/20 bg-[#FAF7F2] p-6 text-center text-xs text-[#5C5449]">
                No modular rule blocks yet for this guide. Click &ldquo;Add Custom Rule&rdquo; or import one from Prompt Library.
              </div>
            ) : (
              activeGuide.modular_rules.map((rule, idx) => {
                const isExpanded = Boolean(expandedRuleIds[rule.id]);
                const enabledOrder = activeGuide.modular_rules
                  .slice(0, idx + 1)
                  .filter((r) => r.enabled && r.body.trim()).length;

                return (
                  <div
                    key={rule.id}
                    draggable
                    onDragStart={() => setDraggedRuleIdx(idx)}
                    onDragOver={(e) => {
                      e.preventDefault();
                      if (dragOverRuleIdx !== idx) setDragOverRuleIdx(idx);
                    }}
                    onDragLeave={() => {
                      if (dragOverRuleIdx === idx) setDragOverRuleIdx(null);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (draggedRuleIdx !== null && draggedRuleIdx !== idx) {
                        onMoveModularRule(draggedRuleIdx, idx);
                      }
                      setDraggedRuleIdx(null);
                      setDragOverRuleIdx(null);
                    }}
                    onDragEnd={() => {
                      setDraggedRuleIdx(null);
                      setDragOverRuleIdx(null);
                    }}
                    className={`rounded-2xl border transition-all ${
                      dragOverRuleIdx === idx
                        ? 'border-[#B8965A] bg-[#B8965A]/10'
                        : rule.enabled
                          ? 'border-[#3D3830]/18 bg-[#FAF7F2]'
                          : 'border-[#3D3830]/10 bg-[#F1ECE3]/65 opacity-80'
                    }`}
                  >
                    <div className="flex flex-wrap items-center gap-2 px-3.5 py-2.5">
                      <span
                        title="Drag to reorder"
                        className="cursor-grab text-[#8B8275] hover:text-[#3D3830] shrink-0"
                      >
                        <GripVertical className="h-4 w-4" />
                      </span>

                      <span
                        className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums shrink-0 ${
                          rule.enabled
                            ? 'bg-[#2D6A4F] text-[#FAF7F2]'
                            : 'bg-[#EAE3D7] text-[#8B8275]'
                        }`}
                      >
                        {rule.enabled ? `#${enabledOrder}` : 'OFF'}
                      </span>

                      <button
                        type="button"
                        onClick={() => onToggleRuleExpand(rule.id)}
                        className="p-1 text-[#5C5449] hover:text-[#3D3830] cursor-pointer shrink-0"
                        aria-label={isExpanded ? 'Collapse rule' : 'Expand rule'}
                      >
                        {isExpanded ? (
                          <ChevronDown className="h-4 w-4" />
                        ) : (
                          <ChevronRight className="h-4 w-4" />
                        )}
                      </button>

                      <input
                        type="text"
                        value={rule.title}
                        onChange={(e) =>
                          onUpdateActiveGuide((g) => ({
                            ...g,
                            has_custom_modular_rules: true,
                            modular_rules: g.modular_rules.map((r) =>
                              r.id === rule.id ? { ...r, title: e.target.value } : r
                            ),
                          }))
                        }
                        className="flex-1 min-w-[140px] bg-transparent text-sm font-semibold text-[#3D3830] focus:outline-none border-b border-transparent focus:border-[#3D3830]/30 py-0.5"
                      />

                      <span className="font-mono text-[11px] tabular-nums text-[#5C5449] shrink-0">
                        {rule.body.length} chars · ~{approxTokens(rule.body)} tokens
                      </span>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => onMoveModularRule(idx, idx - 1)}
                          aria-label="Move rule up"
                          className="p-1.5 rounded-lg border border-[#3D3830]/12 text-[#5C5449] hover:bg-[#F1ECE3] disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === activeGuide.modular_rules.length - 1}
                          onClick={() => onMoveModularRule(idx, idx + 1)}
                          aria-label="Move rule down"
                          className="p-1.5 rounded-lg border border-[#3D3830]/12 text-[#5C5449] hover:bg-[#F1ECE3] disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="h-3 w-3" />
                        </button>

                        <button
                          type="button"
                          role="switch"
                          aria-checked={rule.enabled}
                          aria-label={`Toggle ${rule.title}`}
                          onClick={() =>
                            onUpdateActiveGuide((g) => ({
                              ...g,
                              has_custom_modular_rules: true,
                              modular_rules: g.modular_rules.map((r) =>
                                r.id === rule.id ? { ...r, enabled: !r.enabled } : r
                              ),
                            }))
                          }
                          className={`relative inline-flex h-[22px] w-[40px] shrink-0 items-center rounded-full transition-colors cursor-pointer mx-1 ${
                            rule.enabled ? 'bg-[#2D6A4F]' : 'bg-[#3D3830]/25'
                          }`}
                        >
                          <span
                            className={`inline-block h-[16px] w-[16px] rounded-full bg-[#FDFBF7] shadow-xs transition-transform ${
                              rule.enabled ? 'translate-x-[21px]' : 'translate-x-[3px]'
                            }`}
                          />
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            onUpdateActiveGuide((g) => ({
                              ...g,
                              has_custom_modular_rules: true,
                              modular_rules: g.modular_rules.filter((r) => r.id !== rule.id),
                            }))
                          }
                          aria-label={`Delete ${rule.title}`}
                          className="p-1.5 rounded-lg border border-[#3D3830]/12 text-[#8B8275] hover:text-[#7A3E36] hover:bg-[#7A3E36]/8 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="px-4 pb-4 pt-2 border-t border-[#3D3830]/10 space-y-2">
                        {rule.source_slug && (
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5C5449]">
                            <span>
                              Imported from Prompt Library slug:{' '}
                              <span className="font-mono font-semibold">{rule.source_slug}</span>
                            </span>
                            <button
                              type="button"
                              onClick={() => onOpenPromptLibrary(rule.source_slug!)}
                              className="inline-flex items-center gap-1 rounded-md border border-[#3D3830]/15 bg-[#FDFBF7] px-2 py-0.5 text-[10px] font-semibold text-[#3D3830] hover:bg-[#EAE3D7] cursor-pointer"
                            >
                              <BookOpen className="h-2.5 w-2.5" />
                              <span>Open Source</span>
                            </button>
                          </div>
                        )}
                        <textarea
                          rows={7}
                          value={rule.body}
                          onChange={(e) =>
                            onUpdateActiveGuide((g) => ({
                              ...g,
                              has_custom_modular_rules: true,
                              modular_rules: g.modular_rules.map((r) =>
                                r.id === rule.id ? { ...r, body: e.target.value } : r
                              ),
                            }))
                          }
                          placeholder="Write concise behavioral instructions injected for this rule block..."
                          className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] p-3.5 font-mono text-xs leading-relaxed text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none resize-y"
                        />
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </StudioSectionCard>
      )}
    </div>
  );
};

export default GuideWorkspacePanel;
