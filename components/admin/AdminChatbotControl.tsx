import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  Columns2,
  Download,
  EyeOff,
  Maximize2,
  Menu,
  MessageSquare,
  Plus,
  RefreshCw,
  Save,
} from 'lucide-react';
import ChatWorkspace from '../app/ChatWorkspace';
import type { ModelChoiceOption, PromptRecipeRecord } from './PromptLibraryManager';
import ChatbotEngineImportExportModal, {
  type ChatbotEngineIoScope,
} from './ChatbotEngineImportExportModal';
import type { EffectiveAiRuntimeSnapshot } from './EffectiveGuideConfigCard';
import type { AiSettingsResponse } from './AdminAiSettings';
import ChatbotStudioSidebar, {
  type SidebarGuideItem,
} from './chatbot/ChatbotStudioSidebar';
import StudioOverviewPanel from './chatbot/StudioOverviewPanel';
import GuideWorkspacePanel from './chatbot/GuideWorkspacePanel';
import GuideSpecialPromptsSlot from './chatbot/GuideSpecialPromptsSlot';
import CoreExecutionPanel from './chatbot/CoreExecutionPanel';
import SpecialistCataloguePanel from './chatbot/SpecialistCataloguePanel';
import RoutingJevPanel from './chatbot/RoutingJevPanel';
import ModelsInferencePanel, {
  type GlobalAiDraftState,
} from './chatbot/ModelsInferencePanel';
import DefaultsOrderingPanel from './chatbot/DefaultsOrderingPanel';
import ChatUtilitiesPanel from './chatbot/ChatUtilitiesPanel';
import CanonicalPlaybooksPanel from './chatbot/CanonicalPlaybooksPanel';
import EngineLegacyPanel from './chatbot/EngineLegacyPanel';
import DiagnosticsPanel from './chatbot/DiagnosticsPanel';
import UnsavedChangesModal from './chatbot/UnsavedChangesModal';
import AddAstrologerModal from './chatbot/AddAstrologerModal';
import DeleteAstrologerModal from './chatbot/DeleteAstrologerModal';
import { ScopeBadge } from './chatbot/ChatbotUiPrimitives';
import { useChatbotNavState } from './chatbot/useChatbotNavState';
import {
  DIRTY_SCOPE_LABELS,
  STUDIO_NAV_ITEMS,
  buildPromptLibraryUrl,
  type DefaultsSubTab,
  type DirtyScope,
  type EngineLegacySubTab,
  type GuideWorkspaceSubTab,
  type StudioSection,
  type UtilitiesSubTab,
} from './chatbot/chatbotStudioTypes';
import {
  GUIDE_FEATURE_TOGGLES,
  mergeOrderedSlugs,
  type ChatbotConfigState,
  type ChatbotPromptSummary,
  type EnginePromptBundle,
  type EnginePromptOverridesState,
  type GuideCatalogMetaItem,
  type GuideSystemPromptState,
  type LibraryPromptOption,
  type MasterPromptOption,
  type PlaybookCatalogItem,
  type PlaybookOverrideItem,
  type ResolvedGuideConfigState,
  type RuntimeManifestResponse,
  type SuggestionsConfigState,
  type ToolPromptState,
} from './chatbot/chatbotControlTypes';

interface AdminChatbotControlProps {
  getAccessToken: () => Promise<string | null>;
  modelOptions?: ModelChoiceOption[];
  aiSettings?: AiSettingsResponse | null;
  onAiSettingsUpdated?: (updated: AiSettingsResponse) => void;
  onPromptsChanged?: () => void;
  onNavigateAdminSection?: (path: string) => void;
}

const buildGlobalAiDraft = (
  settings: AiSettingsResponse | null | undefined,
  runtime: EffectiveAiRuntimeSnapshot | null | undefined
): GlobalAiDraftState => {
  const settingsLimits = settings?.token_limits as
    | (Partial<GlobalAiDraftState['token_limits']> & { companion_detailed?: number })
    | undefined;
  const runtimeLimits = runtime?.tokenLimits as
    | Partial<GlobalAiDraftState['token_limits']>
    | undefined;
  return {
    consultation_model:
      settings?.consultation_model || runtime?.consultationModel || '',
    utility_model: settings?.utility_model || runtime?.utilityModel || '',
    jev_classifier_enabled:
      typeof settings?.jev_classifier_enabled === 'boolean'
        ? settings.jev_classifier_enabled
        : Boolean(runtime?.jevClassifierEnabled),
    jev_model: settings?.jev_model || runtime?.jevModel || 'typesafe/jev-1.14',
    token_limits: {
      chat_short: settingsLimits?.chat_short ?? runtimeLimits?.chat_short ?? 1000,
      chat_detailed: settingsLimits?.chat_detailed ?? runtimeLimits?.chat_detailed ?? 4096,
      companion_detailed:
        settingsLimits?.companion_detailed ?? runtimeLimits?.companion_detailed ?? 2000,
      report_pass: settingsLimits?.report_pass ?? runtimeLimits?.report_pass ?? 6144,
      utility: settingsLimits?.utility ?? runtimeLimits?.utility ?? 1000,
      max_history_turns:
        settingsLimits?.max_history_turns ?? runtimeLimits?.max_history_turns ?? 16,
    },
  };
};

const hasCompanionEngineOverrides = (overrides: EnginePromptOverridesState): boolean =>
  Boolean(
    overrides.companion_constitution?.trim() ||
      overrides.companion_realism_baseline?.trim() ||
      overrides.companion_chart_presence_prompt?.trim() ||
      overrides.companion_return_greeting_prompt?.trim() ||
      overrides.companion_bond_extractor_prompt?.trim() ||
      overrides.profile_memory_extractor_prompt?.trim() ||
      overrides.companion_matcher_instructions?.trim() ||
      (overrides.companion_archetypes && overrides.companion_archetypes.length > 0)
  );

const AdminChatbotControl: React.FC<AdminChatbotControlProps> = ({
  getAccessToken,
  modelOptions = [],
  aiSettings = null,
  onAiSettingsUpdated,
  onPromptsChanged,
  onNavigateAdminSection,
}) => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [togglingPromptId, setTogglingPromptId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [uploadingGuideDp, setUploadingGuideDp] = useState(false);
  const [guideDpError, setGuideDpError] = useState<string | null>(null);

  // Core config & catalog state
  const [config, setConfig] = useState<ChatbotConfigState | null>(null);
  const [suggestionsConfig, setSuggestionsConfig] = useState<SuggestionsConfigState | null>(null);
  const [prompts, setPrompts] = useState<ChatbotPromptSummary[]>([]);
  const [libraryPrompts, setLibraryPrompts] = useState<LibraryPromptOption[]>([]);
  const [masterPrompts, setMasterPrompts] = useState<MasterPromptOption[]>([]);
  const [outputFormatPrompts, setOutputFormatPrompts] = useState<MasterPromptOption[]>([]);
  const [recipes, setRecipes] = useState<PromptRecipeRecord[]>([]);
  const [pipelineLoggingEnabled, setPipelineLoggingEnabled] = useState(false);
  const [togglingPipelineLogging, setTogglingPipelineLogging] = useState(false);
  const [adminInspectorCaptureEnabled, setAdminInspectorCaptureEnabled] = useState<boolean>(() =>
    Boolean(aiSettings?.admin_inspector_capture_enabled ?? true)
  );
  const [togglingInspectorCapture, setTogglingInspectorCapture] = useState(false);

  // Per-guide & runtime state
  const [guidesMeta, setGuidesMeta] = useState<GuideCatalogMetaItem[]>([]);
  const [perGuideConfigs, setPerGuideConfigs] = useState<Record<string, ResolvedGuideConfigState>>({});
  const [guideSystemPrompts, setGuideSystemPrompts] = useState<Record<string, GuideSystemPromptState>>({});
  const [toolPrompts, setToolPrompts] = useState<Record<string, ToolPromptState>>({});
  const [aiRuntime, setAiRuntime] = useState<EffectiveAiRuntimeSnapshot | null>(null);
  const [savingToolSlug, setSavingToolSlug] = useState<string | null>(null);

  // URL-synced Chatbot Studio navigation
  const {
    section: studioSection,
    selectedGuide,
    subTab: studioSubTab,
    currentStudioUrl,
    applyNav: applyStudioNav,
  } = useChatbotNavState('vedic_astrologer');
  const [mobileStudioMenuOpen, setMobileStudioMenuOpen] = useState(false);

  const guideSubTab: GuideWorkspaceSubTab =
    studioSection === 'guides' &&
    (studioSubTab === 'effective' ||
      studioSubTab === 'prompt' ||
      studioSubTab === 'features' ||
      studioSubTab === 'welcome' ||
      studioSubTab === 'rules')
      ? studioSubTab
      : 'effective';

  const defaultsSubTab: DefaultsSubTab =
    studioSection === 'defaults_ordering' && studioSubTab === 'ordering'
      ? 'ordering'
      : 'defaults';

  const utilitySubTab: UtilitiesSubTab =
    studioSection === 'chat_utilities' &&
    (studioSubTab === 'expand' ||
      studioSubTab === 'refine' ||
      studioSubTab === 'suggestions')
      ? studioSubTab
      : 'discover';

  const engineSubTab: EngineLegacySubTab =
    studioSection === 'engine_legacy' &&
    (studioSubTab === 'legacy_vedic' ||
      studioSubTab === 'western_hellenistic' ||
      studioSubTab === 'companion_clarity' ||
      studioSubTab === 'birth_chart')
      ? studioSubTab
      : 'active_shared';

  // Saved baseline snapshots for per-scope dirty tracking & discard
  const [savedConfigSnap, setSavedConfigSnap] = useState<string>('');
  const [savedConfigObj, setSavedConfigObj] = useState<ChatbotConfigState | null>(null);
  const [savedSuggestionsSnap, setSavedSuggestionsSnap] = useState<string>('');
  const [savedSuggestionsObj, setSavedSuggestionsObj] = useState<SuggestionsConfigState | null>(null);
  const [savedEngineSnap, setSavedEngineSnap] = useState<string>('');
  const [savedEngineObj, setSavedEngineObj] = useState<EnginePromptOverridesState>({});
  const [savedGuideSnaps, setSavedGuideSnaps] = useState<Record<string, string>>({});
  const [savedPerGuideObjs, setSavedPerGuideObjs] = useState<Record<string, ResolvedGuideConfigState>>({});
  const [savedGuidePromptObjs, setSavedGuidePromptObjs] = useState<Record<string, GuideSystemPromptState>>({});
  const [aiDraft, setAiDraft] = useState<GlobalAiDraftState>(() =>
    buildGlobalAiDraft(aiSettings, null)
  );
  const [savedAiDraftSnap, setSavedAiDraftSnap] = useState<string>('');
  const [savedAiDraftObj, setSavedAiDraftObj] = useState<GlobalAiDraftState | null>(null);

  // Unsaved-changes guard modal state
  const [pendingNav, setPendingNav] = useState<{
    section?: StudioSection;
    guide?: string;
    tab?: string;
    scopes: DirtyScope[];
    label: string;
  } | null>(null);

  // Rules, engine, playbooks, manifest, and preview state
  const [expandedRuleIds, setExpandedRuleIds] = useState<Record<string, boolean>>({});
  const [engineDefaults, setEngineDefaults] = useState<EnginePromptBundle | null>(null);
  const [engineOverrides, setEngineOverrides] = useState<EnginePromptOverridesState>({});
  const [savingEngine, setSavingEngine] = useState(false);
  const [canonicalPlaybooks, setCanonicalPlaybooks] = useState<PlaybookCatalogItem[]>([]);
  const [playbookOverrides, setPlaybookOverrides] = useState<Record<string, PlaybookOverrideItem>>({});
  const [savingPlaybookId, setSavingPlaybookId] = useState<string | null>(null);
  const [manifest, setManifest] = useState<RuntimeManifestResponse | null>(null);
  const [manifestLoading, setManifestLoading] = useState(false);

  // Import/Export modal state
  const [ioModalOpen, setIoModalOpen] = useState(false);
  const [ioModalScope, setIoModalScope] = useState<ChatbotEngineIoScope>('all');
  const [ioModalFocus, setIoModalFocus] = useState<'export' | 'import' | null>(null);

  // Live preview workbench state
  const [showLivePreview, setShowLivePreview] = useState(false);
  const [previewExpanded, setPreviewExpanded] = useState(false);
  const [previewKey, setPreviewKey] = useState(1);

  // Add / Delete astrologer modal state
  const [addAstrologerOpen, setAddAstrologerOpen] = useState(false);
  const [deleteTargetGuide, setDeleteTargetGuide] = useState<{
    slug: string;
    displayName: string;
    isBuiltIn: boolean;
  } | null>(null);
  const [deletingGuide, setDeletingGuide] = useState(false);
  const [deleteGuideError, setDeleteGuideError] = useState<string | null>(null);

  const openIoModal = (
    scope: ChatbotEngineIoScope,
    focus: 'export' | 'import' | null = null
  ) => {
    setIoModalScope(scope);
    setIoModalFocus(focus);
    setIoModalOpen(true);
  };

  useEffect(() => {
    if (typeof aiSettings?.admin_inspector_capture_enabled === 'boolean') {
      setAdminInspectorCaptureEnabled(aiSettings.admin_inspector_capture_enabled);
    }
  }, [aiSettings?.admin_inspector_capture_enabled]);

  const serializeGuideSnapshot = useCallback(
    (
      guide: ResolvedGuideConfigState | null | undefined,
      sp: GuideSystemPromptState | null | undefined
    ): string => {
      if (!guide) return '';
      return JSON.stringify({
        welcome_title: guide.welcome_title,
        welcome_subtitle: guide.welcome_subtitle,
        general_ready_message: guide.general_ready_message,
        composer_placeholder: guide.composer_placeholder,
        chat_style: guide.chat_style ?? null,
        features: guide.features,
        modular_rules: guide.modular_rules,
        suggestions: guide.suggestions,
        model_id: sp?.model_id ?? guide.model_id ?? null,
        output_format_slug: guide.output_format_slug ?? null,
        discover_prompt_override: guide.discover_prompt_override ?? null,
        avatar_url: guide.avatar_url ?? null,
        sp_display_name: sp?.display_name ?? null,
        sp_subtitle: sp?.subtitle ?? null,
        sp_prompt_body: sp?.prompt_body ?? null,
        sp_is_active: sp?.is_active ?? null,
      });
    },
    []
  );

  const loadChatbotSettings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/settings/chatbot', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load chatbot settings');
      const loadedConfig = data.config as ChatbotConfigState;
      const loadedSuggestions = (data.suggestionsConfig || null) as SuggestionsConfigState | null;
      const loadedPerGuide = (data.perGuideConfigs || {}) as Record<string, ResolvedGuideConfigState>;
      const loadedPrompts = (data.guideSystemPrompts || {}) as Record<string, GuideSystemPromptState>;
      const loadedEngineOverrides = (data.enginePrompts?.overrides || {}) as EnginePromptOverridesState;

      setConfig(loadedConfig);
      setSavedConfigObj(loadedConfig);
      setSavedConfigSnap(JSON.stringify(loadedConfig));
      setPipelineLoggingEnabled(Boolean(data.pipelineLoggingEnabled));
      if (typeof data.adminInspectorCaptureEnabled === 'boolean') {
        setAdminInspectorCaptureEnabled(data.adminInspectorCaptureEnabled);
      }
      if (loadedSuggestions) {
        setSuggestionsConfig(loadedSuggestions);
        setSavedSuggestionsObj(loadedSuggestions);
        setSavedSuggestionsSnap(JSON.stringify(loadedSuggestions));
      }
      setPrompts(data.prompts || []);
      setLibraryPrompts(data.libraryPrompts || []);
      setMasterPrompts(data.masterPrompts || []);
      setOutputFormatPrompts(data.outputFormatPrompts || []);
      setRecipes(data.recipes || []);
      setGuidesMeta(data.guidesMeta || []);
      setPerGuideConfigs(loadedPerGuide);
      setSavedPerGuideObjs(loadedPerGuide);
      setGuideSystemPrompts(loadedPrompts);
      setSavedGuidePromptObjs(loadedPrompts);

      const guideSnaps: Record<string, string> = {};
      for (const slug of Object.keys(loadedPerGuide)) {
        guideSnaps[slug] = serializeGuideSnapshot(loadedPerGuide[slug], loadedPrompts[slug]);
      }
      setSavedGuideSnaps(guideSnaps);

      if (data.toolPrompts && typeof data.toolPrompts === 'object') {
        setToolPrompts(data.toolPrompts as Record<string, ToolPromptState>);
      }
      if (data.aiRuntime && typeof data.aiRuntime === 'object') {
        setAiRuntime(data.aiRuntime as EffectiveAiRuntimeSnapshot);
      }
      if (data.enginePrompts) {
        setEngineDefaults(data.enginePrompts.defaults || null);
        setEngineOverrides(loadedEngineOverrides);
        setSavedEngineObj(loadedEngineOverrides);
        setSavedEngineSnap(JSON.stringify(loadedEngineOverrides));
      }
      setCanonicalPlaybooks(data.canonicalPlaybooks || []);
      setPlaybookOverrides(data.playbookOverrides || {});
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load chatbot settings');
    } finally {
      setLoading(false);
    }
  }, [getAccessToken, serializeGuideSnapshot]);

  useEffect(() => {
    void loadChatbotSettings();
  }, [loadChatbotSettings]);

  const loadRuntimeManifest = useCallback(
    async (guideSlug: string) => {
      setManifestLoading(true);
      try {
        const token = await getAccessToken();
        const res = await fetch(
          `/api/admin/chatbot-settings/runtime-manifest?guide=${encodeURIComponent(guideSlug)}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to load runtime manifest');
        setManifest(data as RuntimeManifestResponse);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load runtime manifest');
      } finally {
        setManifestLoading(false);
      }
    },
    [getAccessToken]
  );

  useEffect(() => {
    if (studioSection === 'diagnostics' && !loading) {
      void loadRuntimeManifest(selectedGuide);
    }
  }, [studioSection, selectedGuide, loading, loadRuntimeManifest]);

  const activeGuide = perGuideConfigs[selectedGuide] || null;
  const activeGuideMeta = useMemo(
    () =>
      guidesMeta.find((g) => g.slug === selectedGuide) ||
      activeGuide?.meta ||
      guidesMeta[0] ||
      null,
    [guidesMeta, selectedGuide, activeGuide]
  );
  const activeSystemPrompt = guideSystemPrompts[selectedGuide] || null;

  const guideModelDropdownOptions = useMemo(
    () => [
      { value: '__inherit__', label: 'Inherit Global Consultation Model' },
      ...modelOptions.map((m) => ({
        value: m.value,
        label: m.label,
        description: m.description,
      })),
    ],
    [modelOptions]
  );

  const expertsList = useMemo(
    () =>
      mergeOrderedSlugs(
        prompts.filter(
          (p) =>
            p.category === 'expert' ||
            p.category === 'learn' ||
            p.slug === 'learn_astrology'
        ),
        config?.expert_order || []
      ),
    [prompts, config?.expert_order]
  );

  const modesList = useMemo(
    () =>
      mergeOrderedSlugs(
        prompts.filter((p) => p.category === 'mode' && p.slug !== 'learn_astrology'),
        config?.mode_order || []
      ),
    [prompts, config?.mode_order]
  );

  const languagesList = useMemo(
    () =>
      mergeOrderedSlugs(
        prompts.filter((p) => p.category === 'language'),
        config?.language_order || []
      ),
    [prompts, config?.language_order]
  );

  const outputsList = useMemo(
    () => prompts.filter((p) => p.category === 'output'),
    [prompts]
  );

  const recipeByModeSlug = useMemo(() => {
    const map = new Map<string, PromptRecipeRecord>();
    for (const r of recipes) {
      if (r.is_active && r.target_type === 'mode' && r.target_slug) {
        map.set(r.target_slug, r);
      }
    }
    return map;
  }, [recipes]);

  const libraryImportOptions = useMemo(
    () =>
      libraryPrompts.map((p) => ({
        value: p.id,
        label: `${p.display_name} (${p.category})`,
        description: p.subtitle || p.slug,
      })),
    [libraryPrompts]
  );

  const updateActiveGuide = (
    updater: (prev: ResolvedGuideConfigState) => ResolvedGuideConfigState
  ) => {
    setPerGuideConfigs((prev) => {
      const current = prev[selectedGuide];
      if (!current) return prev;
      return { ...prev, [selectedGuide]: updater(current) };
    });
  };

  const moveSlugInOrder = (
    listKey: 'expert_order' | 'mode_order' | 'language_order',
    orderedItems: ChatbotPromptSummary[],
    idx: number,
    delta: -1 | 1
  ) => {
    if (!config) return;
    const nextIdx = idx + delta;
    if (nextIdx < 0 || nextIdx >= orderedItems.length) return;
    const copy = orderedItems.map((i) => i.slug);
    const [moved] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, moved);
    setConfig({ ...config, [listKey]: copy });
  };

  const reorderSlugInOrder = (
    listKey: 'expert_order' | 'mode_order' | 'language_order',
    orderedItems: ChatbotPromptSummary[],
    fromIdx: number,
    toIdx: number
  ) => {
    if (!config || fromIdx === toIdx) return;
    if (
      fromIdx < 0 ||
      fromIdx >= orderedItems.length ||
      toIdx < 0 ||
      toIdx >= orderedItems.length
    ) {
      return;
    }
    const copy = orderedItems.map((i) => i.slug);
    const [moved] = copy.splice(fromIdx, 1);
    copy.splice(toIdx, 0, moved);
    setConfig({ ...config, [listKey]: copy });
    if (listKey === 'expert_order') {
      setFeedback('Astrologer dropdown order updated — click Save Global to publish.');
    }
  };

  const reorderSidebarGuides = (fromSlug: string, toSlug: string) => {
    if (!config || fromSlug === toSlug) return;
    const councilSlugs = sidebarGuides
      .filter((g) => g.pillar === 'council')
      .map((g) => g.slug);
    const fromIdx = councilSlugs.indexOf(fromSlug);
    const toIdx = councilSlugs.indexOf(toSlug);
    if (fromIdx === -1 || toIdx === -1 || fromIdx === toIdx) return;
    const copy = [...councilSlugs];
    const [moved] = copy.splice(fromIdx, 1);
    copy.splice(toIdx, 0, moved);
    setConfig({ ...config, expert_order: copy });
    setFeedback('Astrologer dropdown order updated — click Save Global to publish.');
  };

  const handleCreateAstrologer = async (payload: {
    display_name: string;
    slug: string;
    subtitle: string;
    prompt_body: string;
    model_id: string | null;
    is_active: boolean;
  }) => {
    setError(null);
    setFeedback(null);
    const token = await getAccessToken();
    const res = await fetch('/api/admin/settings/chatbot/guides', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error((data as { error?: string }).error || 'Failed to add astrologer.');
    }
    const createdSlug = (data as { guideSlug?: string }).guideSlug || payload.slug;
    await loadChatbotSettings();
    applyStudioNav({ section: 'guides', guide: createdSlug, tab: 'prompt' });
    setFeedback(`Added "${payload.display_name}" and appended it to the Chat dropdown order.`);
    setPreviewKey((k) => k + 1);
    onPromptsChanged?.();
  };

  const handleRequestDeleteGuide = (slug: string, displayName: string, isBuiltIn: boolean) => {
    setDeleteGuideError(null);
    setDeleteTargetGuide({ slug, displayName, isBuiltIn });
  };

  const handleConfirmDeleteGuide = async () => {
    if (!deleteTargetGuide) return;
    setDeletingGuide(true);
    setDeleteGuideError(null);
    setError(null);
    setFeedback(null);
    try {
      const token = await getAccessToken();
      const res = await fetch(
        `/api/admin/settings/chatbot/guides/${encodeURIComponent(deleteTargetGuide.slug)}`,
        {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error((data as { error?: string }).error || 'Failed to remove astrologer.');
      }
      const wasHidden = Boolean((data as { hidden?: boolean }).hidden);
      const removedName = deleteTargetGuide.displayName;
      const removedSlug = deleteTargetGuide.slug;
      setDeleteTargetGuide(null);
      await loadChatbotSettings();
      if (!wasHidden && selectedGuide === removedSlug) {
        const fallbackSlug = config?.default_expert || 'vedic_astrologer';
        applyStudioNav({ section: 'guides', guide: fallbackSlug, tab: 'effective' });
      }
      setFeedback(
        wasHidden
          ? `"${removedName}" is now hidden from front-end users and can be re-enabled anytime.`
          : `Deleted "${removedName}" from prompts and dropdown ordering.`
      );
      setPreviewKey((k) => k + 1);
      onPromptsChanged?.();
    } catch (err) {
      setDeleteGuideError(err instanceof Error ? err.message : 'Unable to remove astrologer.');
    } finally {
      setDeletingGuide(false);
    }
  };

  const handleTogglePipelineLogging = async () => {
    setTogglingPipelineLogging(true);
    setError(null);
    setFeedback(null);
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/chatbot-logs/toggle', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ enabled: !pipelineLoggingEnabled }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not update pipeline logging setting');
      const confirmed = Boolean(data.enabled);
      setPipelineLoggingEnabled(confirmed);
      setFeedback(`Chatbot pipeline diagnostics logging is now ${confirmed ? 'ON' : 'OFF'}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to toggle pipeline logging');
    } finally {
      setTogglingPipelineLogging(false);
    }
  };

  const handleToggleInspectorCapture = async () => {
    setTogglingInspectorCapture(true);
    setError(null);
    setFeedback(null);
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/chatbot-logs/inspector-toggle', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ enabled: !adminInspectorCaptureEnabled }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not update Admin Inspector capture setting');
      }
      const confirmed = Boolean(data.adminInspectorCaptureEnabled);
      setAdminInspectorCaptureEnabled(confirmed);
      if (aiSettings) {
        onAiSettingsUpdated?.({
          ...aiSettings,
          admin_inspector_capture_enabled: confirmed,
        });
      }
      setFeedback(`Admin Consultation Inspector capture is now ${confirmed ? 'ON' : 'OFF'}.`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to toggle Admin Inspector capture'
      );
    } finally {
      setTogglingInspectorCapture(false);
    }
  };

  const handleTogglePromptActive = async (item: ChatbotPromptSummary) => {
    setTogglingPromptId(item.id);
    setError(null);
    setFeedback(null);
    try {
      const token = await getAccessToken();
      const res = await fetch(`/api/admin/prompts/${item.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ is_active: !item.is_active }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update visibility');
      setPrompts((prev) =>
        prev.map((p) => (p.id === item.id ? { ...p, is_active: !item.is_active } : p))
      );
      setFeedback(`${item.display_name} is now ${!item.is_active ? 'visible' : 'hidden'} in Chat.`);
      onPromptsChanged?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to toggle visibility');
    } finally {
      setTogglingPromptId(null);
    }
  };

  // Per-scope dirty tracking
  const guideDirty = useMemo(() => {
    if (!activeGuide || !savedGuideSnaps[selectedGuide]) return false;
    return (
      serializeGuideSnapshot(activeGuide, activeSystemPrompt) !==
      savedGuideSnaps[selectedGuide]
    );
  }, [activeGuide, activeSystemPrompt, selectedGuide, savedGuideSnaps, serializeGuideSnapshot]);

  const globalDirty = useMemo(
    () => Boolean(config && savedConfigSnap && JSON.stringify(config) !== savedConfigSnap),
    [config, savedConfigSnap]
  );

  const suggestionsDirty = useMemo(
    () =>
      Boolean(
        suggestionsConfig &&
          savedSuggestionsSnap &&
          JSON.stringify(suggestionsConfig) !== savedSuggestionsSnap
      ),
    [suggestionsConfig, savedSuggestionsSnap]
  );

  const engineDirty = useMemo(
    () => Boolean(savedEngineSnap && JSON.stringify(engineOverrides) !== savedEngineSnap),
    [engineOverrides, savedEngineSnap]
  );

  const aiSettingsDirty = useMemo(
    () => Boolean(savedAiDraftSnap && JSON.stringify(aiDraft) !== savedAiDraftSnap),
    [aiDraft, savedAiDraftSnap]
  );

  useEffect(() => {
    if (aiSettingsDirty) return;
    if (!aiSettings && !aiRuntime) return;
    const next = buildGlobalAiDraft(aiSettings, aiRuntime);
    const nextSnap = JSON.stringify(next);
    if (nextSnap !== savedAiDraftSnap) {
      setAiDraft(next);
      setSavedAiDraftObj(next);
      setSavedAiDraftSnap(nextSnap);
    }
  }, [aiSettings, aiRuntime, aiSettingsDirty, savedAiDraftSnap]);

  const dirtyScopes = useMemo<DirtyScope[]>(() => {
    const list: DirtyScope[] = [];
    if (guideDirty) list.push('guide');
    if (globalDirty) list.push('global');
    if (suggestionsDirty) list.push('suggestions');
    if (engineDirty) list.push('engine');
    if (aiSettingsDirty) list.push('ai_settings');
    return list;
  }, [guideDirty, globalDirty, suggestionsDirty, engineDirty, aiSettingsDirty]);

  useEffect(() => {
    if (dirtyScopes.length === 0) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [dirtyScopes.length]);

  const discardDirtyScopes = (scopes: DirtyScope[]) => {
    for (const scope of scopes) {
      if (scope === 'guide' && savedPerGuideObjs[selectedGuide]) {
        setPerGuideConfigs((prev) => ({ ...prev, [selectedGuide]: savedPerGuideObjs[selectedGuide] }));
        if (savedGuidePromptObjs[selectedGuide]) {
          setGuideSystemPrompts((prev) => ({
            ...prev,
            [selectedGuide]: savedGuidePromptObjs[selectedGuide],
          }));
        }
      } else if (scope === 'global' && savedConfigObj) {
        setConfig(savedConfigObj);
      } else if (scope === 'suggestions' && savedSuggestionsObj) {
        setSuggestionsConfig(savedSuggestionsObj);
      } else if (scope === 'engine') {
        setEngineOverrides(savedEngineObj);
      } else if (scope === 'ai_settings' && savedAiDraftObj) {
        setAiDraft(savedAiDraftObj);
      }
    }
  };

  const getDirtyScopesForSection = (section: StudioSection): DirtyScope[] => {
    const scopes: DirtyScope[] = [];
    if (section === 'guides' && guideDirty) scopes.push('guide');
    if (
      (section === 'core_execution' ||
        section === 'specialists' ||
        section === 'routing' ||
        section === 'defaults_ordering') &&
      globalDirty
    ) {
      scopes.push('global');
    }
    if (section === 'models') {
      if (aiSettingsDirty) scopes.push('ai_settings');
      if (globalDirty) scopes.push('global');
    }
    if (section === 'chat_utilities' && suggestionsDirty) scopes.push('suggestions');
    if (section === 'engine_legacy' && engineDirty) scopes.push('engine');
    return scopes;
  };

  function guardedNavigate(target: {
    section?: StudioSection;
    guide?: string;
    tab?: string;
  }) {
    const nextSection = target.section ?? studioSection;
    const nextGuide = target.guide ?? selectedGuide;
    const switchingGuide = nextGuide !== selectedGuide;
    const switchingSection = nextSection !== studioSection;

    let blockingScopes: DirtyScope[] = [];
    if (switchingGuide && guideDirty) {
      blockingScopes = ['guide'];
    } else if (switchingSection) {
      blockingScopes = getDirtyScopesForSection(studioSection);
    }

    if (blockingScopes.length > 0) {
      const targetMeta = STUDIO_NAV_ITEMS.find((i) => i.key === nextSection);
      const targetGuideName = guidesMeta.find((g) => g.slug === nextGuide)?.displayName || nextGuide;
      setPendingNav({
        ...target,
        scopes: blockingScopes,
        label: switchingGuide ? targetGuideName : targetMeta?.label || nextSection,
      });
      return;
    }
    applyStudioNav(target);
  }

  const openPromptInLibrary = (slug: string) => {
    const clean = slug.trim();
    if (!clean || !onNavigateAdminSection) return;
    onNavigateAdminSection(buildPromptLibraryUrl({ slug: clean, returnUrl: currentStudioUrl }));
  };

  const handleSaveScoped = async (requestedScopes?: DirtyScope[]): Promise<boolean> => {
    const targets = requestedScopes && requestedScopes.length > 0 ? requestedScopes : dirtyScopes;
    if (targets.length === 0) {
      setFeedback('All changes are already saved.');
      return true;
    }
    if (!config && !targets.every((t) => t === 'ai_settings')) return false;

    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      const token = await getAccessToken();
      const headers = {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      };
      const savedLabels: string[] = [];
      const requests: Array<{ scope: DirtyScope; promise: Promise<Response> }> = [];

      if (targets.includes('guide') && activeGuide) {
        const sp = guideSystemPrompts[selectedGuide];
        const guidePayload: Record<string, unknown> = {
          welcome_title: activeGuide.welcome_title,
          welcome_subtitle: activeGuide.welcome_subtitle,
          general_ready_message: activeGuide.general_ready_message,
          composer_placeholder: activeGuide.composer_placeholder,
          ...(activeGuide.chat_style ? { chat_style: activeGuide.chat_style } : {}),
          features: activeGuide.features,
          modular_rules: activeGuide.modular_rules,
          suggestions: activeGuide.suggestions,
          model_id: activeGuide.model_id || null,
          output_format_slug: activeGuide.output_format_slug || null,
          discover_prompt_override:
            typeof activeGuide.discover_prompt_override === 'string' &&
            activeGuide.discover_prompt_override.trim()
              ? activeGuide.discover_prompt_override
              : null,
          avatar_url: activeGuide.avatar_url ?? null,
        };
        if (activeGuideMeta?.hasSystemPromptRow && sp) {
          guidePayload.display_name = sp.display_name;
          guidePayload.subtitle = sp.subtitle;
          guidePayload.prompt_body = sp.prompt_body;
          guidePayload.model_id = sp.model_id || null;
          guidePayload.is_active = sp.is_active;
        }
        requests.push({
          scope: 'guide',
          promise: fetch(`/api/admin/settings/chatbot/guide/${encodeURIComponent(selectedGuide)}`, {
            method: 'PUT',
            headers,
            body: JSON.stringify(guidePayload),
          }),
        });
        savedLabels.push(activeGuideMeta?.displayName || selectedGuide);
      }

      if (targets.includes('global') && config) {
        const globalPayload: ChatbotConfigState = {
          ...config,
          expert_order: expertsList.map((i) => i.slug),
          mode_order: modesList.map((i) => i.slug),
          language_order: languagesList.map((i) => i.slug),
        };
        requests.push({
          scope: 'global',
          promise: fetch('/api/admin/settings/chatbot', {
            method: 'PUT',
            headers,
            body: JSON.stringify(globalPayload),
          }),
        });
        savedLabels.push('Global settings');
      }

      if (targets.includes('suggestions') && suggestionsConfig) {
        requests.push({
          scope: 'suggestions',
          promise: fetch('/api/admin/settings/suggestions', {
            method: 'PUT',
            headers,
            body: JSON.stringify(suggestionsConfig),
          }),
        });
        savedLabels.push('Suggestions');
      }

      if (targets.includes('engine')) {
        requests.push({
          scope: 'engine',
          promise: fetch('/api/admin/settings/chatbot/engine-prompts', {
            method: 'PUT',
            headers,
            body: JSON.stringify(engineOverrides),
          }),
        });
        savedLabels.push('Engine prompts');
      }

      if (targets.includes('ai_settings')) {
        // Strictly non-secret partial update: omit openrouter_api_key, custom_models, and orchestration_stage_models
        const aiPayload = {
          consultation_model: aiDraft.consultation_model,
          utility_model: aiDraft.utility_model,
          jev_classifier_enabled: aiDraft.jev_classifier_enabled,
          jev_model: aiDraft.jev_model,
          token_limits: {
            chat_short: aiDraft.token_limits.chat_short,
            chat_detailed: aiDraft.token_limits.chat_detailed,
            companion_detailed: aiDraft.token_limits.companion_detailed,
            report_pass: aiDraft.token_limits.report_pass,
            utility: aiDraft.token_limits.utility,
            max_history_turns: aiDraft.token_limits.max_history_turns,
          },
        };
        requests.push({
          scope: 'ai_settings',
          promise: fetch('/api/admin/settings/ai', {
            method: 'PUT',
            headers,
            body: JSON.stringify(aiPayload),
          }),
        });
        savedLabels.push('Global AI Defaults');
      }

      const responses = await Promise.all(requests.map((r) => r.promise));
      const parsedByScope = new Map<DirtyScope, unknown>();
      for (let idx = 0; idx < responses.length; idx += 1) {
        const r = responses[idx];
        const body = await r.json().catch(() => ({}));
        if (!r.ok) {
          throw new Error((body as { error?: string })?.error || 'Failed while saving settings.');
        }
        parsedByScope.set(requests[idx].scope, body);
      }

      if (targets.includes('guide') && activeGuide) {
        const sp = guideSystemPrompts[selectedGuide];
        const snap = serializeGuideSnapshot(activeGuide, sp);
        setSavedGuideSnaps((prev) => ({ ...prev, [selectedGuide]: snap }));
        setSavedPerGuideObjs((prev) => ({ ...prev, [selectedGuide]: activeGuide }));
        if (sp) setSavedGuidePromptObjs((prev) => ({ ...prev, [selectedGuide]: sp }));
      }
      if (targets.includes('global') && config) {
        const nextGlobal = {
          ...config,
          expert_order: expertsList.map((i) => i.slug),
          mode_order: modesList.map((i) => i.slug),
          language_order: languagesList.map((i) => i.slug),
        };
        setSavedConfigObj(nextGlobal);
        setSavedConfigSnap(JSON.stringify(nextGlobal));
        setConfig(nextGlobal);
      }
      if (targets.includes('suggestions') && suggestionsConfig) {
        setSavedSuggestionsObj(suggestionsConfig);
        setSavedSuggestionsSnap(JSON.stringify(suggestionsConfig));
      }
      if (targets.includes('engine')) {
        setSavedEngineObj(engineOverrides);
        setSavedEngineSnap(JSON.stringify(engineOverrides));
      }
      if (targets.includes('ai_settings')) {
        const updatedAi = parsedByScope.get('ai_settings') as AiSettingsResponse | undefined;
        if (updatedAi && typeof updatedAi === 'object') {
          onAiSettingsUpdated?.(updatedAi);
          const nextLimits = updatedAi.token_limits as
            | (Partial<GlobalAiDraftState['token_limits']> & { companion_detailed?: number })
            | undefined;
          const nextRuntime: EffectiveAiRuntimeSnapshot = {
            consultationModel: updatedAi.consultation_model,
            utilityModel: updatedAi.utility_model,
            jevClassifierEnabled: Boolean(updatedAi.jev_classifier_enabled),
            jevModel: updatedAi.jev_model || '',
            tokenLimits: nextLimits || {},
            keySource: updatedAi.keySource,
            maskedKey: updatedAi.maskedKey,
          };
          setAiRuntime(nextRuntime);
          const syncedDraft = buildGlobalAiDraft(updatedAi, nextRuntime);
          setAiDraft(syncedDraft);
          setSavedAiDraftObj(syncedDraft);
          setSavedAiDraftSnap(JSON.stringify(syncedDraft));
        } else {
          setSavedAiDraftObj(aiDraft);
          setSavedAiDraftSnap(JSON.stringify(aiDraft));
        }
      }

      if (studioSection === 'diagnostics') void loadRuntimeManifest(selectedGuide);
      setFeedback(`Saved ${savedLabels.join(', ')}.`);
      setPreviewKey((k) => k + 1);
      onPromptsChanged?.();
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save chatbot configuration');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleResetGuideScope = async (
    scope: 'welcome' | 'features' | 'rules' | 'suggestions' | 'system_prompt' | 'discover' | 'all'
  ) => {
    setResetting(true);
    setError(null);
    setFeedback(null);
    try {
      const token = await getAccessToken();
      const res = await fetch(
        `/api/admin/settings/chatbot/guide/${encodeURIComponent(selectedGuide)}/reset`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ scope }),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to reset guide scope');
      await loadChatbotSettings();
      if (studioSection === 'diagnostics') void loadRuntimeManifest(selectedGuide);
      setFeedback(
        `Reset ${scope === 'all' ? 'all settings' : scope.replace('_', ' ')} for ${
          activeGuideMeta?.displayName || selectedGuide
        } back to defaults.`
      );
      setPreviewKey((k) => k + 1);
      onPromptsChanged?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reset guide settings');
    } finally {
      setResetting(false);
    }
  };

  const handleUploadGuideDp = async (file: File) => {
    setGuideDpError(null);
    setUploadingGuideDp(true);
    try {
      if (!/^image\/(png|jpeg|webp)$/i.test(file.type)) {
        throw new Error('Please choose a PNG, JPEG, or WebP image.');
      }
      if (file.size > 5 * 1024 * 1024) {
        throw new Error('Image must be smaller than 5 MB.');
      }
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const objectUrl = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => {
          try {
            const size = 320;
            const canvas = document.createElement('canvas');
            canvas.width = size;
            canvas.height = size;
            const ctx = canvas.getContext('2d');
            if (!ctx) return reject(new Error('Could not initialize image cropper.'));
            const minSide = Math.min(img.width, img.height);
            const sx = Math.max(0, (img.width - minSide) / 2);
            const sy = Math.max(0, (img.height - minSide) / 2);
            ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
            let encoded = canvas.toDataURL('image/webp', 0.86);
            if (!encoded.startsWith('data:image/webp')) encoded = canvas.toDataURL('image/jpeg', 0.88);
            resolve(encoded);
          } catch (err) {
            reject(err);
          } finally {
            URL.revokeObjectURL(objectUrl);
          }
        };
        img.onerror = () => {
          URL.revokeObjectURL(objectUrl);
          reject(new Error('Could not decode selected image.'));
        };
        img.src = objectUrl;
      });
      const token = await getAccessToken();
      if (!token) throw new Error('Admin session required.');
      const res = await fetch('/api/admin/companions/upload-dp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ dataUrl }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.avatar_url) {
        throw new Error(data.error || 'Failed to upload display picture.');
      }
      updateActiveGuide((g) => ({ ...g, isCustomized: true, avatar_url: data.avatar_url }));
      setFeedback('Display picture cropped (320×320) and attached — click Save to apply.');
    } catch (err) {
      setGuideDpError(err instanceof Error ? err.message : 'Display picture upload failed.');
    } finally {
      setUploadingGuideDp(false);
    }
  };

  const handleRemoveGuideDp = () => {
    setGuideDpError(null);
    updateActiveGuide((g) => ({ ...g, isCustomized: true, avatar_url: null }));
    setFeedback('Display picture cleared — click Save to apply.');
  };

  const moveModularRule = (fromIdx: number, toIdx: number) => {
    if (!activeGuide || toIdx < 0 || toIdx >= activeGuide.modular_rules.length) return;
    updateActiveGuide((prev) => {
      const copy = [...prev.modular_rules];
      const [moved] = copy.splice(fromIdx, 1);
      copy.splice(toIdx, 0, moved);
      return { ...prev, modular_rules: copy, has_custom_modular_rules: true };
    });
  };

  const handleAddCustomRule = () => {
    const newId = `custom_rule_${Date.now()}`;
    updateActiveGuide((prev) => ({
      ...prev,
      has_custom_modular_rules: true,
      modular_rules: [
        ...prev.modular_rules,
        {
          id: newId,
          title: `Custom Rule #${prev.modular_rules.length + 1}`,
          body: '',
          enabled: true,
          source_slug: null,
        },
      ],
    }));
    setExpandedRuleIds((prev) => ({ ...prev, [newId]: true }));
  };

  const handleImportFromLibrary = (promptId: string) => {
    const match = libraryPrompts.find((p) => p.id === promptId);
    if (!match || !activeGuide) return;
    const newId = `lib_${match.slug}_${Date.now()}`;
    updateActiveGuide((prev) => ({
      ...prev,
      has_custom_modular_rules: true,
      modular_rules: [
        ...prev.modular_rules,
        {
          id: newId,
          title: `${match.display_name} (${match.category})`,
          body: match.prompt_body,
          enabled: true,
          source_slug: match.slug,
        },
      ],
    }));
    setExpandedRuleIds((prev) => ({ ...prev, [newId]: true }));
    setFeedback(`Imported "${match.display_name}" into modular rules. Click Save to apply.`);
  };

  const handleSaveToolPrompt = async (
    slug: 'question_generator' | 'prompt_expander' | 'prompt_optimizer'
  ) => {
    const entry = toolPrompts[slug];
    if (!entry) return;
    setSavingToolSlug(slug);
    setError(null);
    setFeedback(null);
    try {
      const token = await getAccessToken();
      const headers = {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      };
      const res = entry.id
        ? await fetch(`/api/admin/prompts/${encodeURIComponent(entry.id)}`, {
            method: 'PUT',
            headers,
            body: JSON.stringify({
              display_name: entry.display_name,
              subtitle: entry.subtitle,
              prompt_body: entry.prompt_body,
              model_id: entry.model_id || null,
              is_active: entry.is_active,
            }),
          })
        : await fetch('/api/admin/prompts', {
            method: 'POST',
            headers,
            body: JSON.stringify({
              slug: entry.slug,
              category: 'tool',
              display_name: entry.display_name || entry.label,
              subtitle: entry.subtitle || '',
              prompt_body: entry.prompt_body,
              model_id: entry.model_id || null,
              is_active: entry.is_active,
            }),
          });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `Failed to save ${entry.label} prompt`);
      await loadChatbotSettings();
      onPromptsChanged?.();
      setFeedback(`Saved shared ${entry.label} prompt (synced with Prompt Library).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save utility prompt');
    } finally {
      setSavingToolSlug(null);
    }
  };

  const handleSaveEnginePromptsOnly = async () => {
    setSavingEngine(true);
    setError(null);
    setFeedback(null);
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/settings/chatbot/engine-prompts', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(engineOverrides),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save engine prompts');
      const nextOv = data.overrides || {};
      setEngineOverrides(nextOv);
      setSavedEngineObj(nextOv);
      setSavedEngineSnap(JSON.stringify(nextOv));
      setFeedback('Engine prompt overrides saved.');
      if (studioSection === 'diagnostics') void loadRuntimeManifest(selectedGuide);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save engine prompts');
    } finally {
      setSavingEngine(false);
    }
  };

  const handleResetEngineKey = async (key: string, subKey?: string) => {
    setSavingEngine(true);
    setError(null);
    setFeedback(null);
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/settings/chatbot/engine-prompts/reset', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ key, subKey }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to reset engine prompt');
      const nextOv = data.overrides || {};
      setEngineOverrides(nextOv);
      setSavedEngineObj(nextOv);
      setSavedEngineSnap(JSON.stringify(nextOv));
      setFeedback(`Reset ${subKey ? `${key}.${subKey}` : key} back to Code Default.`);
      if (studioSection === 'diagnostics') void loadRuntimeManifest(selectedGuide);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reset engine prompt');
    } finally {
      setSavingEngine(false);
    }
  };

  const handleSavePlaybookOverride = async (pbId: string) => {
    const entry = playbookOverrides[pbId];
    if (!entry) return;
    setSavingPlaybookId(pbId);
    setError(null);
    setFeedback(null);
    try {
      const token = await getAccessToken();
      const res = await fetch(`/api/admin/settings/chatbot/playbooks/${encodeURIComponent(pbId)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(entry),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save playbook override');
      setPlaybookOverrides(data.overrides || {});
      setFeedback(`Playbook ${pbId} override saved.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save playbook override');
    } finally {
      setSavingPlaybookId(null);
    }
  };

  const handleResetPlaybookOverride = async (pbId: string) => {
    setSavingPlaybookId(pbId);
    setError(null);
    setFeedback(null);
    try {
      const token = await getAccessToken();
      const res = await fetch(`/api/admin/settings/chatbot/playbooks/${encodeURIComponent(pbId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to reset playbook override');
      setPlaybookOverrides(data.overrides || {});
      setFeedback(`Playbook ${pbId} restored to code default.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reset playbook override');
    } finally {
      setSavingPlaybookId(null);
    }
  };

  if (loading || !config) {
    return (
      <div className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-8 text-center text-sm text-[#8B8275]">
        Loading chatbot configuration...
      </div>
    );
  }

  const isGuideCustomized = (slug: string): boolean => {
    const meta = guidesMeta.find((g) => g.slug === slug);
    const resolved = perGuideConfigs[slug];
    const sp = guideSystemPrompts[slug];
    const hasPromptCustom = Boolean(
      meta?.hasSystemPromptRow &&
        sp &&
        (sp.prompt_body.trim() !== sp.default_prompt_body.trim() || Boolean(sp.model_id))
    );
    const hasClarityCustom =
      slug === 'clarity' && Boolean(engineOverrides.clarity_helper_system_prompt?.trim());
    const hasCompanionCustom = slug === 'companion' && hasCompanionEngineOverrides(engineOverrides);
    return Boolean(resolved?.isCustomized || hasPromptCustom || hasClarityCustom || hasCompanionCustom);
  };

  const isCurrentGuideCustomized = isGuideCustomized(selectedGuide);
  const activeStudioMeta =
    STUDIO_NAV_ITEMS.find((i) => i.key === studioSection) || STUDIO_NAV_ITEMS[0];

  const orderIndex = new Map<string, number>();
  (config.expert_order || []).forEach((slug, idx) => orderIndex.set(slug, idx));
  const sidebarGuides: SidebarGuideItem[] = guidesMeta
    .map((g) => {
      const resolved = perGuideConfigs[g.slug];
      const sp = guideSystemPrompts[g.slug];
      return {
        slug: g.slug,
        displayName: sp?.display_name?.trim() || g.displayName,
        subtitle: g.subtitle,
        pillar: g.pillar,
        avatarUrl: resolved?.avatar_url ?? null,
        isActive: g.hasSystemPromptRow ? sp?.is_active !== false : true,
        isCustomized: isGuideCustomized(g.slug),
        isReorderable: g.pillar === 'council',
        isCustom: Boolean(g.isCustom),
      };
    })
    .sort((a, b) => {
      if (a.pillar === 'council' && b.pillar !== 'council') return -1;
      if (a.pillar !== 'council' && b.pillar === 'council') return 1;
      if (a.pillar === 'council' && b.pillar === 'council') {
        const ia = orderIndex.has(a.slug) ? orderIndex.get(a.slug)! : 1000;
        const ib = orderIndex.has(b.slug) ? orderIndex.get(b.slug)! : 1000;
        if (ia !== ib) return ia - ib;
      }
      return 0;
    });

  const contextualIoScope: ChatbotEngineIoScope = 'all';

  const saveButtonLabel = saving
    ? 'Saving...'
    : dirtyScopes.length === 0
      ? 'Saved'
      : dirtyScopes.length === 1
        ? `Save ${DIRTY_SCOPE_LABELS[dirtyScopes[0]]}`
        : `Save (${dirtyScopes.length})`;

  const sidebarDirtyMap = {
    guide: guideDirty,
    global: globalDirty,
    suggestions: suggestionsDirty,
    engine: engineDirty,
  };

  return (
    <div className="space-y-4 md:flex md:flex-col md:flex-1 md:min-h-0 md:space-y-3 md:overflow-hidden">
      {/* Studio Header Bar */}
      <div className="rounded-3xl border border-[#3D3830]/14 bg-[#FDFBF7] overflow-hidden shrink-0">
        <div className="flex flex-wrap items-center justify-between gap-3 bg-[#E8E0D2] border-b border-[#3D3830]/12 px-4 sm:px-5 py-3.5">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileStudioMenuOpen(true)}
              aria-label="Open Chatbot Studio navigation"
              className="md:hidden p-2 rounded-xl border border-[#3D3830]/18 bg-[#FDFBF7] text-[#3D3830] shrink-0 cursor-pointer"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-cc-display text-2xl font-medium text-[#3D3830] leading-none">
                  Chatbot Studio
                </h2>
                <ScopeBadge
                  kind={
                    studioSection === 'guides'
                      ? 'guide_override'
                      : studioSection === 'core_execution' ||
                          studioSection === 'specialists' ||
                          studioSection === 'routing'
                        ? 'vedic_mode'
                        : studioSection === 'engine_legacy' || studioSection === 'playbooks'
                          ? 'legacy'
                          : 'global'
                  }
                  label={
                    studioSection === 'guides'
                      ? activeGuideMeta?.displayName || selectedGuide
                      : activeStudioMeta.label
                  }
                />
                {dirtyScopes.length > 0 && (
                  <span className="inline-flex items-center rounded-md border border-[#B8965A]/55 bg-[#B8965A]/20 px-2 py-0.5 text-[10px] font-bold text-[#3D3830] whitespace-nowrap">
                    Unsaved: {dirtyScopes.map((s) => DIRTY_SCOPE_LABELS[s]).join(' · ')}
                  </span>
                )}
              </div>
              <p className="text-xs text-[#5C5449] mt-1 truncate">
                {studioSection === 'guides'
                  ? activeGuideMeta?.subtitle || activeStudioMeta.description
                  : activeStudioMeta.description}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setAddAstrologerOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-3.5 py-2 text-xs font-bold text-[#FAF7F2] hover:bg-[#38342E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Astrologer</span>
            </button>
            <button
              type="button"
              onClick={() => openIoModal(contextualIoScope, null)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/18 bg-[#FDFBF7] px-3.5 py-2 text-xs font-semibold text-[#3D3830] hover:bg-[#FAF7F2] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 text-[#8B7355]" />
              <span>Import / Export</span>
            </button>
            <button
              type="button"
              onClick={() =>
                setShowLivePreview((prev) => {
                  const next = !prev;
                  if (!next) setPreviewExpanded(false);
                  return next;
                })
              }
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                showLivePreview
                  ? 'border-[#3D3830]/30 bg-[#3D3830] text-[#FAF7F2]'
                  : 'border-[#3D3830]/18 bg-[#FDFBF7] text-[#3D3830] hover:bg-[#FAF7F2]'
              }`}
            >
              {showLivePreview ? (
                <EyeOff className="h-3.5 w-3.5" />
              ) : (
                <MessageSquare className="h-3.5 w-3.5" />
              )}
              <span>{showLivePreview ? 'Hide Chat' : 'Test Live Chat'}</span>
            </button>
            {showLivePreview && (
              <>
                <button
                  type="button"
                  onClick={() => setPreviewExpanded((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/18 bg-[#FDFBF7] px-3 py-2 text-xs font-medium text-[#5C5449] hover:text-[#3D3830] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {previewExpanded ? (
                    <>
                      <Columns2 className="h-3.5 w-3.5" />
                      <span>Split</span>
                    </>
                  ) : (
                    <>
                      <Maximize2 className="h-3.5 w-3.5" />
                      <span>Full</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewKey((k) => k + 1)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/18 bg-[#FDFBF7] px-3 py-2 text-xs font-medium text-[#5C5449] hover:text-[#3D3830] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Reload</span>
                </button>
              </>
            )}
            <button
              type="button"
              disabled={saving || dirtyScopes.length === 0}
              onClick={() => void handleSaveScoped()}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-default ${
                dirtyScopes.length > 0
                  ? 'bg-[#4A453D] text-[#FAF7F2] hover:bg-[#38342E]'
                  : 'bg-[#3D3830]/12 text-[#5C5449]'
              }`}
            >
              <Save className="h-3.5 w-3.5" />
              <span>{saveButtonLabel}</span>
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-[#7A3E36]/25 bg-[#7A3E36]/8 px-4 py-3 text-xs text-[#7A3E36] shrink-0">
          {error}
        </div>
      )}
      {feedback && (
        <div className="flex items-center gap-2 rounded-2xl border border-[#2D6A4F]/25 bg-[#2D6A4F]/8 px-4 py-3 text-xs text-[#2D6A4F] shrink-0">
          <Check className="h-3.5 w-3.5 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Mobile Slide-Over Sidebar */}
      {mobileStudioMenuOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <button
            type="button"
            aria-label="Dismiss studio navigation"
            onClick={() => setMobileStudioMenuOpen(false)}
            className="fixed inset-0 bg-[#1F2229]/45 backdrop-blur-xs"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full border-r border-[#3D3830]/18 shadow-2xl overflow-hidden">
            <ChatbotStudioSidebar
              activeSection={studioSection}
              selectedGuide={selectedGuide}
              guides={sidebarGuides}
              onSelectSection={(sec) => guardedNavigate({ section: sec })}
              onSelectGuide={(slug) =>
                guardedNavigate({ section: 'guides', guide: slug, tab: guideSubTab })
              }
              onAddAstrologer={() => setAddAstrologerOpen(true)}
              onReorderGuides={reorderSidebarGuides}
              dirtyScopes={sidebarDirtyMap}
              onCloseMobile={() => setMobileStudioMenuOpen(false)}
            />
          </aside>
        </div>
      )}

      {/* Two-Pane Studio Layout (Fixed Left Sidebar + Independently Scrollable Right Panel) */}
      <div className="flex items-start md:items-stretch gap-5 min-w-0 md:flex-1 md:min-h-0 md:overflow-hidden">
        <aside className="hidden md:flex md:flex-col w-64 shrink-0 h-full min-h-0 rounded-3xl border border-[#3D3830]/14 overflow-hidden">
          <ChatbotStudioSidebar
            activeSection={studioSection}
            selectedGuide={selectedGuide}
            guides={sidebarGuides}
            onSelectSection={(sec) => guardedNavigate({ section: sec })}
            onSelectGuide={(slug) =>
              guardedNavigate({ section: 'guides', guide: slug, tab: guideSubTab })
            }
            onAddAstrologer={() => setAddAstrologerOpen(true)}
            onReorderGuides={reorderSidebarGuides}
            dirtyScopes={sidebarDirtyMap}
          />
        </aside>

        <div className="flex-1 min-w-0 md:h-full md:overflow-y-auto md:pr-1 pb-6">
          <div
            className={
              showLivePreview && !previewExpanded
                ? 'grid grid-cols-1 xl:grid-cols-12 gap-5 items-start'
                : 'space-y-5'
            }
          >
            {(!showLivePreview || !previewExpanded) && (
              <div className={showLivePreview ? 'xl:col-span-6 space-y-5 min-w-0' : 'space-y-5 min-w-0'}>
                {studioSection === 'overview' && (
                  <StudioOverviewPanel
                    vedicExecutionMode={config.vedic_execution_mode || 'legacy_o01_o12'}
                    directCiMasterPromptSlug={config.direct_ci_master_prompt_slug}
                    directCiDefaultRepresentation={config.direct_ci_default_representation}
                    adaptiveCiConfig={config.adaptive_ci_config}
                    selectedGuideSlug={selectedGuide}
                    selectedGuideName={activeGuideMeta?.displayName || selectedGuide}
                    selectedGuideCustomized={isCurrentGuideCustomized}
                    selectedGuideModelId={activeSystemPrompt?.model_id ?? activeGuide?.model_id ?? null}
                    guides={guidesMeta.map((g) => {
                      const resolved = perGuideConfigs[g.slug];
                      const sp = guideSystemPrompts[g.slug];
                      return {
                        slug: g.slug,
                        displayName: sp?.display_name?.trim() || g.displayName,
                        pillar: g.pillar,
                        isActive: g.hasSystemPromptRow ? sp?.is_active !== false : true,
                        isCustomized: isGuideCustomized(g.slug),
                        modelId: sp?.model_id ?? resolved?.model_id ?? null,
                      };
                    })}
                    globalConsultationModel={
                      aiRuntime?.consultationModel || aiSettings?.consultation_model || ''
                    }
                    globalUtilityModel={aiRuntime?.utilityModel || aiSettings?.utility_model || ''}
                    jevModel={aiRuntime?.jevModel || ''}
                    pipelineLoggingEnabled={pipelineLoggingEnabled}
                    getAccessToken={getAccessToken}
                    onNavigateTarget={(target) => guardedNavigate(target)}
                    onOpenPromptLibrary={openPromptInLibrary}
                    onNavigateAdminSection={onNavigateAdminSection}
                  />
                )}

                {studioSection === 'guides' && activeGuide && activeGuideMeta && (
                  <GuideWorkspacePanel
                    selectedGuide={selectedGuide}
                    activeGuideMeta={activeGuideMeta}
                    activeGuide={activeGuide as unknown as import('./chatbot/GuideWorkspacePanel').GuideWorkspaceState}
                    activeSystemPrompt={activeSystemPrompt}
                    activeSubTab={guideSubTab}
                    onSelectSubTab={(key) => applyStudioNav({ section: 'guides', tab: key })}
                    vedicExecutionMode={config.vedic_execution_mode || 'legacy_o01_o12'}
                    directCiMasterPromptSlug={config.direct_ci_master_prompt_slug}
                    directCiDefaultRepresentation={config.direct_ci_default_representation}
                    adaptiveCiConfig={config.adaptive_ci_config}
                    globalDefaultOutput={config.default_output}
                    globalFeatures={config.features as unknown as Record<string, boolean | undefined>}
                    globalDefaultSuggestionsEnabled={
                      suggestionsConfig
                        ? Boolean(
                            suggestionsConfig.followups_enabled ||
                              suggestionsConfig.deeper_analysis_enabled
                          )
                        : undefined
                    }
                    aiRuntime={
                      aiRuntime ||
                      (aiSettings
                        ? {
                            consultationModel: aiSettings.consultation_model,
                            utilityModel: aiSettings.utility_model,
                            jevClassifierEnabled: Boolean(aiSettings.jev_classifier_enabled),
                            jevModel: aiSettings.jev_model || '',
                            tokenLimits: aiSettings.token_limits || {},
                            keySource: aiSettings.keySource,
                            maskedKey: aiSettings.maskedKey,
                          }
                        : null)
                    }
                    isCurrentGuideCustomized={isCurrentGuideCustomized}
                    resetting={resetting}
                    uploadingGuideDp={uploadingGuideDp}
                    guideDpError={guideDpError}
                    guideModelDropdownOptions={guideModelDropdownOptions}
                    outputFormatPrompts={outputFormatPrompts}
                    featureToggles={GUIDE_FEATURE_TOGGLES}
                    libraryImportOptions={libraryImportOptions}
                    expandedRuleIds={expandedRuleIds}
                    onToggleRuleExpand={(ruleId) =>
                      setExpandedRuleIds((prev) => ({ ...prev, [ruleId]: !prev[ruleId] }))
                    }
                    onUpdateActiveGuide={(updater) =>
                      updateActiveGuide((prev) =>
                        updater(
                          prev as unknown as import('./chatbot/GuideWorkspacePanel').GuideWorkspaceState
                        ) as unknown as ResolvedGuideConfigState
                      )
                    }
                    onUpdateActiveSystemPrompt={(updater) => {
                      if (!activeSystemPrompt) return;
                      setGuideSystemPrompts((prev) => ({
                        ...prev,
                        [selectedGuide]: updater(prev[selectedGuide] || activeSystemPrompt),
                      }));
                    }}
                    onResetGuideScope={(scope) => void handleResetGuideScope(scope)}
                    onUploadGuideDp={handleUploadGuideDp}
                    onRemoveGuideDp={handleRemoveGuideDp}
                    onAddCustomRule={handleAddCustomRule}
                    onImportFromLibrary={handleImportFromLibrary}
                    onMoveModularRule={moveModularRule}
                    onOpenIoModal={openIoModal}
                    onNavigateTarget={(target) => guardedNavigate(target)}
                    onOpenPromptLibrary={openPromptInLibrary}
                    onNavigateAdminSection={onNavigateAdminSection}
                    isDefaultExpert={selectedGuide === config.default_expert}
                    onDeleteGuide={() =>
                      handleRequestDeleteGuide(
                        selectedGuide,
                        activeSystemPrompt?.display_name?.trim() ||
                          activeGuideMeta.displayName ||
                          selectedGuide,
                        !activeGuideMeta.isCustom
                      )
                    }
                    nonPromptEditorSlot={
                      engineDefaults &&
                      (selectedGuide === 'clarity' || selectedGuide === 'companion') ? (
                        <GuideSpecialPromptsSlot
                          selectedGuide={selectedGuide}
                          activeGuide={activeGuide}
                          engineDefaults={engineDefaults}
                          engineOverrides={engineOverrides}
                          resetting={resetting}
                          guideModelDropdownOptions={guideModelDropdownOptions}
                          onUpdateActiveGuide={updateActiveGuide}
                          onChangeEngineOverrides={setEngineOverrides}
                          onResetSystemPrompt={() => void handleResetGuideScope('system_prompt')}
                          onNavigateAdminSection={onNavigateAdminSection}
                        />
                      ) : null
                    }
                  />
                )}

                {studioSection === 'core_execution' && (
                  <CoreExecutionPanel
                    vedicExecutionMode={config.vedic_execution_mode || 'legacy_o01_o12'}
                    directCiMasterPromptSlug={config.direct_ci_master_prompt_slug}
                    directCiDefaultRepresentation={config.direct_ci_default_representation}
                    directCiStrictNoLegacyFallback={config.direct_ci_strict_no_legacy_fallback}
                    directCiAllowDomainEscalation={config.direct_ci_allow_domain_escalation}
                    adaptiveCiConfig={config.adaptive_ci_config}
                    masterPrompts={masterPrompts}
                    outputFormatPrompts={outputFormatPrompts}
                    onChangeMode={(mode) => setConfig({ ...config, vedic_execution_mode: mode })}
                    onChangeDirectCi={(patch) => setConfig({ ...config, ...patch })}
                    onChangeAdaptiveCi={(nextAdaptive) =>
                      setConfig({
                        ...config,
                        adaptive_ci_config: nextAdaptive as unknown as Record<string, unknown>,
                      })
                    }
                    onOpenPromptLibrary={openPromptInLibrary}
                    onNavigateTarget={(target) => guardedNavigate(target)}
                    onOpenIoModal={(scope, focus) => openIoModal(scope, focus)}
                  />
                )}

                {studioSection === 'specialists' && (
                  <SpecialistCataloguePanel
                    adaptiveCiConfig={config.adaptive_ci_config}
                    masterPrompts={masterPrompts}
                    onChangeAdaptiveCi={(nextAdaptive) =>
                      setConfig({
                        ...config,
                        adaptive_ci_config: nextAdaptive as unknown as Record<string, unknown>,
                      })
                    }
                    onOpenPromptLibrary={openPromptInLibrary}
                    onOpenIoModal={(focus) => openIoModal('specialists', focus)}
                  />
                )}

                {studioSection === 'routing' && (
                  <RoutingJevPanel
                    adaptiveCiConfig={config.adaptive_ci_config}
                    platformJevModel={
                      aiDraft.jev_model || aiRuntime?.jevModel || 'typesafe/jev-1.14'
                    }
                    selectedGuideSlug={selectedGuide}
                    getAccessToken={getAccessToken}
                    onChangeAdaptiveCi={(nextAdaptive) =>
                      setConfig({
                        ...config,
                        adaptive_ci_config: nextAdaptive as unknown as Record<string, unknown>,
                      })
                    }
                  />
                )}

                {studioSection === 'models' && (
                  <ModelsInferencePanel
                    aiSettings={aiSettings}
                    draft={aiDraft}
                    dirty={aiSettingsDirty}
                    saving={saving}
                    modelOptions={modelOptions}
                    adaptiveCiConfig={config.adaptive_ci_config}
                    onChangeDraft={setAiDraft}
                    onSaveGlobalAi={() => void handleSaveScoped(['ai_settings'])}
                    onChangeAdaptiveCi={(nextAdaptive) =>
                      setConfig({
                        ...config,
                        adaptive_ci_config: nextAdaptive as unknown as Record<string, unknown>,
                      })
                    }
                    onNavigateAdminSection={onNavigateAdminSection}
                    onOpenIoModal={(scope, focus) => openIoModal(scope, focus)}
                  />
                )}

                {studioSection === 'defaults_ordering' && (
                  <DefaultsOrderingPanel
                    config={config}
                    activeSubTab={defaultsSubTab}
                    expertsList={expertsList}
                    modesList={modesList}
                    outputsList={outputsList}
                    languagesList={languagesList}
                    recipeByModeSlug={recipeByModeSlug}
                    togglingPromptId={togglingPromptId}
                    onSelectSubTab={(tab) =>
                      applyStudioNav({ section: 'defaults_ordering', tab })
                    }
                    onChangeConfig={setConfig}
                    onMoveSlugInOrder={moveSlugInOrder}
                    onReorderSlugInOrder={reorderSlugInOrder}
                    onAddAstrologer={() => setAddAstrologerOpen(true)}
                    onDeleteAstrologer={(item) => {
                      const meta = guidesMeta.find((g) => g.slug === item.slug);
                      handleRequestDeleteGuide(
                        item.slug,
                        item.display_name,
                        meta ? !meta.isCustom : true
                      );
                    }}
                    onTogglePromptActive={(item) => void handleTogglePromptActive(item)}
                    onOpenIoModal={(focus) => openIoModal('global_defaults', focus)}
                  />
                )}

                {studioSection === 'chat_utilities' && activeGuide && (
                  <ChatUtilitiesPanel
                    activeSubTab={utilitySubTab}
                    selectedGuide={selectedGuide}
                    activeGuideMeta={activeGuideMeta}
                    activeGuide={activeGuide}
                    toolPrompts={toolPrompts}
                    engineDefaults={engineDefaults}
                    engineOverrides={engineOverrides}
                    savingToolSlug={savingToolSlug}
                    savingEngine={savingEngine}
                    resetting={resetting}
                    onSelectSubTab={(tab) => applyStudioNav({ section: 'chat_utilities', tab })}
                    onChangeToolPrompt={(slug, nextPromptBody) =>
                      setToolPrompts((prev) => ({
                        ...prev,
                        [slug]: { ...prev[slug], prompt_body: nextPromptBody },
                      }))
                    }
                    onSaveToolPrompt={(slug) => void handleSaveToolPrompt(slug)}
                    onUpdateActiveGuide={updateActiveGuide}
                    onResetGuideScope={(scope) => void handleResetGuideScope(scope)}
                    onChangeEngineOverrides={setEngineOverrides}
                    onSaveEnginePromptsOnly={() => void handleSaveEnginePromptsOnly()}
                    onResetEngineKey={(key) => void handleResetEngineKey(key)}
                    onOpenPromptLibrary={openPromptInLibrary}
                  />
                )}

                {studioSection === 'playbooks' && (
                  <CanonicalPlaybooksPanel
                    canonicalPlaybooks={canonicalPlaybooks}
                    playbookOverrides={playbookOverrides}
                    savingPlaybookId={savingPlaybookId}
                    onChangePlaybookOverride={(pbId, updater) =>
                      setPlaybookOverrides((prev) => ({
                        ...prev,
                        [pbId]: updater(prev[pbId]),
                      }))
                    }
                    onSavePlaybookOverride={(pbId) => void handleSavePlaybookOverride(pbId)}
                    onResetPlaybookOverride={(pbId) => void handleResetPlaybookOverride(pbId)}
                    onOpenIoModal={(focus) => openIoModal('playbooks', focus)}
                  />
                )}

                {studioSection === 'engine_legacy' && engineDefaults && (
                  <EngineLegacyPanel
                    activeSubTab={engineSubTab}
                    engineDefaults={engineDefaults}
                    engineOverrides={engineOverrides}
                    savingEngine={savingEngine}
                    onSelectSubTab={(tab) => applyStudioNav({ section: 'engine_legacy', tab })}
                    onChangeEngineOverrides={setEngineOverrides}
                    onSaveEnginePromptsOnly={() => void handleSaveEnginePromptsOnly()}
                    onResetEngineKey={(key, subKey) => void handleResetEngineKey(key, subKey)}
                    onOpenIoModal={(scope, focus) => openIoModal(scope, focus)}
                    onOpenPromptLibrary={openPromptInLibrary}
                    onNavigateAdminSection={onNavigateAdminSection}
                  />
                )}

                {studioSection === 'diagnostics' && (
                  <DiagnosticsPanel
                    selectedGuide={selectedGuide}
                    selectedGuideName={activeGuideMeta?.displayName || selectedGuide}
                    pipelineLoggingEnabled={pipelineLoggingEnabled}
                    togglingPipelineLogging={togglingPipelineLogging}
                    adminInspectorCaptureEnabled={adminInspectorCaptureEnabled}
                    togglingInspectorCapture={togglingInspectorCapture}
                    manifest={manifest}
                    manifestLoading={manifestLoading}
                    onTogglePipelineLogging={() => void handleTogglePipelineLogging()}
                    onToggleInspectorCapture={() => void handleToggleInspectorCapture()}
                    onRefreshManifest={() => void loadRuntimeManifest(selectedGuide)}
                    onNavigateAdminSection={onNavigateAdminSection}
                  />
                )}
              </div>
            )}

            {showLivePreview && (
              <div className={previewExpanded ? 'w-full' : 'xl:col-span-6 xl:sticky xl:top-6'}>
                <div className="rounded-3xl border border-[#3D3830]/18 bg-[#FAF7F2] overflow-hidden flex flex-col h-[700px] shadow-sm">
                  <div className="flex items-center justify-between gap-2 border-b border-[#3D3830]/12 bg-[#F1ECE3] px-4 py-2.5 shrink-0">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[#3D3830] truncate">
                        Live Chatbot Test Workbench
                      </p>
                      <p className="text-[11px] text-[#8B8275] truncate">
                        Real AI stream using your saved prompts, modular rules, and engine overrides
                      </p>
                    </div>
                    <span className="font-mono text-[11px] tabular-nums text-[#8B8275] shrink-0">
                      Session #{previewKey}
                    </span>
                  </div>
                  <div className="flex-1 min-h-0 flex">
                    <ChatWorkspace key={previewKey} embeddedPreview />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <UnsavedChangesModal
        isOpen={Boolean(pendingNav)}
        dirtyScopes={pendingNav?.scopes || []}
        targetLabel={pendingNav?.label}
        saving={saving}
        onCancel={() => setPendingNav(null)}
        onDiscardAndContinue={() => {
          if (!pendingNav) return;
          const target = pendingNav;
          discardDirtyScopes(target.scopes);
          setPendingNav(null);
          applyStudioNav({ section: target.section, guide: target.guide, tab: target.tab });
        }}
        onSaveAndContinue={() => {
          if (!pendingNav) return;
          const target = pendingNav;
          void handleSaveScoped(target.scopes).then((ok) => {
            if (!ok) return;
            setPendingNav(null);
            applyStudioNav({ section: target.section, guide: target.guide, tab: target.tab });
          });
        }}
      />

      <ChatbotEngineImportExportModal
        isOpen={ioModalOpen}
        onClose={() => setIoModalOpen(false)}
        selectedGuide={selectedGuide}
        selectedGuideName={activeGuideMeta?.displayName || selectedGuide}
        initialScope={ioModalScope}
        initialFocus={ioModalFocus}
        getAccessToken={getAccessToken}
        onNavigateAdminSection={onNavigateAdminSection}
        onImportSuccess={async (msg) => {
          await loadChatbotSettings();
          if (studioSection === 'diagnostics') void loadRuntimeManifest(selectedGuide);
          setFeedback(msg);
          setPreviewKey((k) => k + 1);
          onPromptsChanged?.();
        }}
      />
      <AddAstrologerModal
        isOpen={addAstrologerOpen}
        modelOptions={guideModelDropdownOptions}
        onClose={() => setAddAstrologerOpen(false)}
        onCreate={handleCreateAstrologer}
      />

      <DeleteAstrologerModal
        isOpen={Boolean(deleteTargetGuide)}
        guideName={deleteTargetGuide?.displayName || ''}
        guideSlug={deleteTargetGuide?.slug || ''}
        isBuiltIn={Boolean(deleteTargetGuide?.isBuiltIn)}
        deleting={deletingGuide}
        error={deleteGuideError}
        onClose={() => {
          if (deletingGuide) return;
          setDeleteTargetGuide(null);
          setDeleteGuideError(null);
        }}
        onConfirm={() => void handleConfirmDeleteGuide()}
      />
    </div>
  );
};

export default AdminChatbotControl;
