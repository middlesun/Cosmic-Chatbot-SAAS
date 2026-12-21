import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronRight,
  Columns2,
  Cpu,
  Database,
  Download,
  Eye,
  EyeOff,
  FileCode2,
  GripVertical,
  Info,
  Layers,
  Maximize2,
  MessageSquare,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Sliders,
  Sparkles,
  Star,
  Terminal,
  Trash2,
  Upload,
  Wrench,
} from 'lucide-react';
import CustomSelect from '../app/CustomSelect';
import ChatWorkspace from '../app/ChatWorkspace';
import AstrologerAvatar from '../app/AstrologerAvatar';
import type { ModelChoiceOption, PromptRecipeRecord } from './PromptLibraryManager';
import ChatbotEngineImportExportModal, {
  type ChatbotEngineIoScope,
} from './ChatbotEngineImportExportModal';
import AdminBirthChartCompiler from './AdminBirthChartCompiler';
import AdaptiveCiControlsSection from './AdaptiveCiControlsSection';
import EffectiveGuideConfigCard, {
  type EffectiveAiRuntimeSnapshot,
} from './EffectiveGuideConfigCard';
import type { AiSettingsResponse } from './AdminAiSettings';
import {
  LayoutDashboard,
  ArrowUpRight,
  BookOpen,
  Activity,
} from 'lucide-react';

interface ChatbotFeaturesConfig {
  voice_input: boolean;
  listen_tts: boolean;
  whatsapp_share: boolean;
  attachments: boolean;
  quick_tools: boolean;
  followups: boolean;
  auto_intake: boolean;
  memory_summary: boolean;
}

import {
  CHAT_NUMERIC_FONT_CLASSES,
  CHAT_NUMERIC_FONT_OPTIONS,
  CHAT_STYLE_OPTIONS,
  type ChatNumericFont,
  type ChatStyle,
} from '../app/chatTypes';

interface ChatbotConfigState {
  welcome_title: string;
  welcome_subtitle: string;
  general_ready_message: string;
  composer_placeholder: string;
  default_expert: string;
  default_mode: string;
  default_output: string;
  default_language: string;
  default_tone: 'friendly' | 'technical';
  default_response_length: 'short' | 'detailed';
  chat_numeric_font?: ChatNumericFont;
  expert_order: string[];
  mode_order: string[];
  language_order: string[];
  features: ChatbotFeaturesConfig;
  conversational_rules: string;
  vedic_execution_mode?: 'legacy_o01_o12' | 'direct_ci' | 'adaptive_ci';
  direct_ci_master_prompt_slug?: string;
  direct_ci_default_representation?: 'micro' | 'domain' | 'full';
  direct_ci_strict_no_legacy_fallback?: boolean;
  direct_ci_allow_domain_escalation?: boolean;
  adaptive_ci_config?: Record<string, unknown>;
}

interface MasterPromptOption {
  id: string;
  slug: string;
  category?: string;
  display_name: string;
  subtitle?: string | null;
  is_active: boolean;
  version: number;
  updated_at?: string | null;
  char_count: number;
}

interface SuggestionsConfigState {
  followups_enabled: boolean;
  deeper_analysis_enabled: boolean;
  default_expanded: boolean;
  max_followups: number;
  max_deeper_analysis: number;
  followups_rules: string;
  deeper_analysis_rules: string;
}

interface GuideSuggestionsState extends SuggestionsConfigState {
  enabled: boolean;
}

interface ModularRuleBlock {
  id: string;
  title: string;
  body: string;
  enabled: boolean;
  source_slug?: string | null;
  updated_at?: string;
}

interface GuideCatalogMetaItem {
  slug: string;
  displayName: string;
  subtitle: string;
  pillar: 'council' | 'companion' | 'clarity';
  hasSystemPromptRow: boolean;
  defaultSuggestionsEnabled: boolean;
  defaultWelcomeTitle: string;
  defaultWelcomeSubtitle: string;
  defaultGeneralReadyMessage: string;
  defaultComposerPlaceholder: string;
}

interface ResolvedGuideConfigState {
  slug: string;
  meta: GuideCatalogMetaItem;
  isCustomized: boolean;
  welcome_title: string;
  welcome_subtitle: string;
  general_ready_message: string;
  composer_placeholder: string;
  chat_style?: ChatStyle;
  features: ChatbotFeaturesConfig;
  modular_rules: ModularRuleBlock[];
  has_custom_modular_rules: boolean;
  combined_rules_text: string;
  suggestions: GuideSuggestionsState;
  model_id: string | null;
  output_format_slug?: string | null;
  discover_prompt_override?: string | null;
  avatar_url?: string | null;
}

interface ToolPromptState {
  id: string | null;
  slug: 'question_generator' | 'prompt_expander' | 'prompt_optimizer';
  label: string;
  display_name: string;
  subtitle: string | null;
  prompt_body: string;
  default_prompt_body: string;
  model_id: string | null;
  is_active: boolean;
  version: number;
  updated_at: string | null;
}

interface GuideSystemPromptState {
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

interface CompanionArchetypeState {
  slug: string;
  label: string;
  shortDesc: string;
  questionOne: string;
  questionTwo: string;
  isSpiritual?: boolean;
}

interface EnginePromptBundle {
  core_council_constitution: string;
  companion_constitution: string;
  companion_realism_baseline: string;
  companion_chart_presence_prompt: string;
  companion_return_greeting_prompt: string;
  companion_bond_extractor_prompt: string;
  profile_memory_extractor_prompt: string;
  companion_archetypes: CompanionArchetypeState[];
  companion_matcher_instructions: string;
  clarity_helper_system_prompt: string;
  vedic_tier1_reasoning_laws: string;
  vedic_anti_cliche_rules: string;
  intent_output_contracts: Record<string, string>;
  fluency_instructions: Record<string, string>;
  format_contracts: Record<string, string>;
  stage1_router_prompt: string;
  deep_audit_lenses: Record<string, string>;
  deep_audit_adjudicator_mandate: string;
  vedic_turn_modifier_prompt: string;
  short_reply_breakdown_wrapper: string;
  timing_widget_placement_wrapper: string;
  stage4_aligned_suggestions_prompt: string;
  stage4_fast_more_suggestions_prompt: string;
  western_core_council_constitution: string;
  western_tier1_reasoning_laws: string;
  western_anti_cliche_rules: string;
  western_intent_output_contracts: Record<string, string>;
  western_fluency_instructions: Record<string, string>;
  western_format_contracts: Record<string, string>;
  western_deep_audit_lenses: Record<string, string>;
  western_deep_audit_adjudicator_mandate: string;
  western_turn_modifier_prompt: string;
  western_stage4_aligned_suggestions_prompt: string;
  western_stage4_fast_more_suggestions_prompt: string;
  natal_narrative_kernel_system_prompt: string;
  natal_narrative_kernel_user_prompt: string;
}

interface EnginePromptOverridesState {
  core_council_constitution?: string;
  companion_constitution?: string;
  companion_realism_baseline?: string;
  companion_chart_presence_prompt?: string;
  companion_return_greeting_prompt?: string;
  companion_bond_extractor_prompt?: string;
  profile_memory_extractor_prompt?: string;
  companion_archetypes?: CompanionArchetypeState[];
  companion_matcher_instructions?: string;
  clarity_helper_system_prompt?: string;
  vedic_tier1_reasoning_laws?: string;
  vedic_anti_cliche_rules?: string;
  intent_output_contracts?: Record<string, string>;
  fluency_instructions?: Record<string, string>;
  format_contracts?: Record<string, string>;
  stage1_router_prompt?: string;
  deep_audit_lenses?: Record<string, string>;
  deep_audit_adjudicator_mandate?: string;
  vedic_turn_modifier_prompt?: string;
  short_reply_breakdown_wrapper?: string;
  timing_widget_placement_wrapper?: string;
  stage4_aligned_suggestions_prompt?: string;
  stage4_fast_more_suggestions_prompt?: string;
  western_core_council_constitution?: string;
  western_tier1_reasoning_laws?: string;
  western_anti_cliche_rules?: string;
  western_intent_output_contracts?: Record<string, string>;
  western_fluency_instructions?: Record<string, string>;
  western_format_contracts?: Record<string, string>;
  western_deep_audit_lenses?: Record<string, string>;
  western_deep_audit_adjudicator_mandate?: string;
  western_turn_modifier_prompt?: string;
  western_stage4_aligned_suggestions_prompt?: string;
  western_stage4_fast_more_suggestions_prompt?: string;
  natal_narrative_kernel_system_prompt?: string;
  natal_narrative_kernel_user_prompt?: string;
}

interface PlaybookCatalogItem {
  id: string;
  domain: string;
  title: string;
  shortLabel: string;
  defaultIntent: string;
  requiredHouses: number[];
  requiredVargas: string[];
  requiresTimingStack: boolean;
  requiresSynastry: boolean;
  formulaSlugs: string[];
}

interface PlaybookOverrideItem {
  requiresTimingStack?: boolean;
  formulaSlugs?: string[];
  customInstructions?: string;
  updated_at?: string;
}

interface LibraryPromptOption {
  id: string;
  slug: string;
  category: string;
  display_name: string;
  subtitle?: string | null;
  prompt_body: string;
}

interface ChatbotPromptSummary {
  id: string;
  slug: string;
  category: string;
  display_name: string;
  subtitle?: string | null;
  is_active: boolean;
  model_id?: string | null;
  sort_order?: number | null;
}

interface RuntimeManifestResponse {
  guide: string;
  guideMeta: GuideCatalogMetaItem;
  executionMode?: 'legacy_o01_o12' | 'direct_ci' | 'adaptive_ci';
  adaptiveCiAssetStatus?: Array<{
    asset: string;
    category: string;
    status: 'available' | 'configured' | 'enabled' | 'dynamic_jev_selected' | 'bypassed_or_disabled';
    details: string;
  }>;
  resolvedModels: {
    consultationModel: string;
    utilityModel: string;
    jevModel: string;
    guideModelOverride: string | null;
    effectiveModel: string;
  };
  runtimeFiles: Array<{
    step: string;
    filePath: string;
    modelResolved: string;
    notes: string;
  }>;
  promptStack: Array<{
    order: number;
    layer: string;
    source: 'Database' | 'Code Default';
    dbLocation: string;
    status: 'Active' | 'Disabled';
    chars: number;
    approxTokens: number;
    preview: string;
    fullText: string;
  }>;
  overrideWarnings: Array<{
    severity: 'warn' | 'info';
    message: string;
  }>;
  databaseTables: Array<{
    table: string;
    purpose: string;
    count: number;
    details: string;
  }>;
}

type GuideSubTab =
  | 'overview'
  | 'astrologers'
  | 'adaptive_ci'
  | 'models'
  | 'prompt_library'
  | 'chat_utilities'
  | 'global_defaults'
  | 'diagnostics';

type AstrologerSectionTab = 'prompt' | 'features' | 'welcome' | 'rules';

const SUGGESTION_COUNT_OPTIONS = ['1', '2', '3', '4', '5', '6'].map((v) => ({
  value: v,
  label: `${v} items`,
}));

interface AdminChatbotControlProps {
  getAccessToken: () => Promise<string | null>;
  modelOptions?: ModelChoiceOption[];
  aiSettings?: AiSettingsResponse | null;
  onPromptsChanged?: () => void;
  onNavigateAdminSection?: (path: string) => void;
}

const GUIDE_FEATURE_TOGGLES: Array<{
  key: keyof ChatbotFeaturesConfig;
  label: string;
  description: string;
}> = [
  {
    key: 'voice_input',
    label: 'Voice dictation in composer',
    description: 'Allows members to speak questions using the microphone button.',
  },
  {
    key: 'listen_tts',
    label: 'One-tap Listen (read aloud)',
    description: 'Shows the browser speech playback icon on AI replies.',
  },
  {
    key: 'whatsapp_share',
    label: 'Share on WhatsApp',
    description: 'Shows the monochrome WhatsApp share icon on AI replies.',
  },
  {
    key: 'attachments',
    label: 'Image & PDF chart attachments',
    description: 'Allows members to upload or paste chart screenshots and PDFs.',
  },
  {
    key: 'quick_tools',
    label: 'Prompt helper tools (Discover, Expand, Refine)',
    description: 'Shows Discover, Expand, and Refine inside the composer drawer.',
  },
  {
    key: 'auto_intake',
    label: 'Natural chat birth-detail capture',
    description: 'Detects birth details typed in chat and offers one-tap chart creation.',
  },
  {
    key: 'memory_summary',
    label: 'Longitudinal profile memory',
    description: 'Updates and carries forward a concise memory summary per birth profile.',
  },
];

function mergeOrderedSlugs(items: ChatbotPromptSummary[], savedOrder: string[]): ChatbotPromptSummary[] {
  const indexMap = new Map<string, number>();
  savedOrder.forEach((slug, idx) => indexMap.set(slug, idx));
  return [...items].sort((a, b) => {
    const idxA = indexMap.has(a.slug) ? indexMap.get(a.slug)! : 1000 + (a.sort_order ?? 100);
    const idxB = indexMap.has(b.slug) ? indexMap.get(b.slug)! : 1000 + (b.sort_order ?? 100);
    if (idxA !== idxB) return idxA - idxB;
    return a.display_name.localeCompare(b.display_name);
  });
}

function approxTokens(text: string): number {
  const len = (text || '').trim().length;
  return len === 0 ? 0 : Math.ceil(len / 4);
}

const SUB_TABS: Array<{
  key: GuideSubTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { key: 'overview', label: 'Overview', icon: LayoutDashboard },
  { key: 'astrologers', label: 'Astrologers', icon: MessageSquare },
  { key: 'adaptive_ci', label: 'Adaptive CI', icon: Layers },
  { key: 'models', label: 'Models & Inference', icon: Cpu },
  { key: 'prompt_library', label: 'Prompt Library', icon: BookOpen },
  { key: 'chat_utilities', label: 'Chat Utilities', icon: Sparkles },
  { key: 'global_defaults', label: 'Global Defaults & Ordering', icon: Sliders },
  { key: 'diagnostics', label: 'Diagnostics', icon: Activity },
];

const ENGINE_SCALAR_FIELDS: Array<{
  key:
    | 'core_council_constitution'
    | 'vedic_tier1_reasoning_laws'
    | 'vedic_anti_cliche_rules'
    | 'stage1_router_prompt'
    | 'deep_audit_adjudicator_mandate'
    | 'vedic_turn_modifier_prompt'
    | 'short_reply_breakdown_wrapper'
    | 'timing_widget_placement_wrapper'
    | 'profile_memory_extractor_prompt'
    | 'companion_constitution'
    | 'companion_realism_baseline'
    | 'companion_chart_presence_prompt'
    | 'companion_return_greeting_prompt'
    | 'companion_bond_extractor_prompt'
    | 'companion_matcher_instructions'
    | 'clarity_helper_system_prompt';
  title: string;
  subtitle: string;
  rows: number;
}> = [
  {
    key: 'core_council_constitution',
    title: 'Core Council Constitution',
    subtitle: 'Ephemeris grounding, calm strategic counsel, and strict anti-extraction security directives.',
    rows: 6,
  },
  {
    key: 'vedic_tier1_reasoning_laws',
    title: 'Tier-1 Adjudication Laws',
    subtitle: '8-Tier Judgment Scale, Independent Evidence rule, Command Hierarchy, Operational Yoga/Dosha state & Layer-7 Falsification.',
    rows: 9,
  },
  {
    key: 'vedic_anti_cliche_rules',
    title: 'Voice & Anti-Cliché Guardrails',
    subtitle: 'Banned AI phrases, direct "you" address, and calm "sitting across the table" cadence.',
    rows: 6,
  },
  {
    key: 'stage1_router_prompt',
    title: 'Stage 1 Intent & Playbook Router Prompt',
    subtitle: 'Classifies every Vedic Astrologer question into a Canonical Playbook ID, Intent archetype, and user fluency.',
    rows: 10,
  },
  {
    key: 'deep_audit_adjudicator_mandate',
    title: 'Deep Audit Adjudicator Mandate',
    subtitle: 'Synthesizes the 4 parallel lenses cleanly without mentioning "4 lenses" or internal machinery.',
    rows: 6,
  },
  {
    key: 'vedic_turn_modifier_prompt',
    title: 'Turn-Level Vedic Verification Modifier',
    subtitle: 'Transient 7-point forensic check injected per outbound turn without persisting in conversation history.',
    rows: 8,
  },
  {
    key: 'short_reply_breakdown_wrapper',
    title: 'Short-Reply Technical Breakdown Wrapper',
    subtitle: 'Controls the concise plain-English reply + hidden <<<TECH_BREAKDOWN>>> block when Short Reply is active.',
    rows: 6,
  },
  {
    key: 'timing_widget_placement_wrapper',
    title: 'Timing Progress Widget Placement Wrapper',
    subtitle: 'Controls inline placement rules for server-verified [[TIMING_BAR:...]] progress bars.',
    rows: 6,
  },
  {
    key: 'profile_memory_extractor_prompt',
    title: 'Living Profile & Psychological Memory Extractor',
    subtitle: 'Extracts workplace, children, desires, dreams, problems & milestones from every conversation with source citations.',
    rows: 10,
  },
  {
    key: 'companion_constitution',
    title: 'Companion Safety & Presence Constitution',
    subtitle: 'Controls human texting rhythm, non-yes-man honesty, and strict platonic/non-clinical boundaries.',
    rows: 7,
  },
  {
    key: 'companion_realism_baseline',
    title: 'Companion Anti-AI Realism Baseline',
    subtitle: 'Universal anti-cliché and varied natural reply pacing always active across all companions.',
    rows: 6,
  },
  {
    key: 'companion_chart_presence_prompt',
    title: 'Companion Chart Adaptability & Depth Directive',
    subtitle: 'Controls human-first casual conversation while unlocking full holistic birth-chart / divination access when invited.',
    rows: 6,
  },
  {
    key: 'companion_return_greeting_prompt',
    title: 'Companion Returning Greeting Template',
    subtitle: 'Dynamic template ({{NAME}}, {{TIMING_CTX}}, {{BOND_STAGE}}, {{MEMORY_LINE}}) for returning users opening a new chat.',
    rows: 8,
  },
  {
    key: 'companion_bond_extractor_prompt',
    title: 'Companion Bond & Inside-Reference Extractor',
    subtitle: 'Background template updating per-companion shared summary, user slang cues, tone preferences & inside references.',
    rows: 9,
  },
  {
    key: 'companion_matcher_instructions',
    title: 'Companion 4-Persona Matcher Instructions',
    subtitle: 'Governs 2 Female + 2 Male realistic companion generation during intake matching.',
    rows: 6,
  },
  {
    key: 'clarity_helper_system_prompt',
    title: 'Clarity Helper System Prompt',
    subtitle: 'Core instructions for the off-record Clarity sidekick pillar.',
    rows: 7,
  },
];

const WESTERN_ENGINE_SCALAR_FIELDS: Array<{
  key:
    | 'western_core_council_constitution'
    | 'western_tier1_reasoning_laws'
    | 'western_anti_cliche_rules'
    | 'western_deep_audit_adjudicator_mandate'
    | 'western_turn_modifier_prompt';
  title: string;
  subtitle: string;
  rows: number;
}> = [
  {
    key: 'western_core_council_constitution',
    title: 'Western Council Constitution',
    subtitle: 'Tropical Placidus grounding, calm strategic counsel, and strict anti-extraction security directives.',
    rows: 6,
  },
  {
    key: 'western_tier1_reasoning_laws',
    title: 'Western Tier-1 Adjudication Laws',
    subtitle: 'Sect (Day/Night), Essential Dignity, Chart Ruler, Tight Aspect Orbs (<=2°), and 5-Tier Truth Gate hierarchy.',
    rows: 9,
  },
  {
    key: 'western_anti_cliche_rules',
    title: 'Western Voice & Anti-Cliché Guardrails',
    subtitle: 'Zero Vedic/Sidereal drift, zero astrology clichés, and grounded Western Psychological/Hellenistic cadence.',
    rows: 6,
  },
  {
    key: 'western_deep_audit_adjudicator_mandate',
    title: 'Western Deep Audit Adjudicator Mandate',
    subtitle: 'Synthesizes the 4 parallel Western lenses cleanly without mentioning internal machinery.',
    rows: 6,
  },
  {
    key: 'western_turn_modifier_prompt',
    title: 'Turn-Level Western Verification Modifier',
    subtitle: 'Transient 5-point Tropical verification check injected per outbound turn without persisting in conversation history.',
    rows: 7,
  },
];

const AdminChatbotControl: React.FC<AdminChatbotControlProps> = ({
  getAccessToken,
  modelOptions = [],
  aiSettings = null,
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
  const guideDpInputRef = React.useRef<HTMLInputElement | null>(null);

  // Global chatbot & catalog state
  const [config, setConfig] = useState<ChatbotConfigState | null>(null);
  const [suggestionsConfig, setSuggestionsConfig] = useState<SuggestionsConfigState | null>(null);
  const [prompts, setPrompts] = useState<ChatbotPromptSummary[]>([]);
  const [libraryPrompts, setLibraryPrompts] = useState<LibraryPromptOption[]>([]);
  const [masterPrompts, setMasterPrompts] = useState<MasterPromptOption[]>([]);
  const [outputFormatPrompts, setOutputFormatPrompts] = useState<MasterPromptOption[]>([]);
  const [recipes, setRecipes] = useState<PromptRecipeRecord[]>([]);
  const [pipelineLoggingEnabled, setPipelineLoggingEnabled] = useState(false);
  const [togglingPipelineLogging, setTogglingPipelineLogging] = useState(false);
  const [showGlobalCatalogDrawer, setShowGlobalCatalogDrawer] = useState(false);

  // Per-guide & runtime state
  const [guidesMeta, setGuidesMeta] = useState<GuideCatalogMetaItem[]>([]);
  const [perGuideConfigs, setPerGuideConfigs] = useState<Record<string, ResolvedGuideConfigState>>({});
  const [guideSystemPrompts, setGuideSystemPrompts] = useState<Record<string, GuideSystemPromptState>>({});
  const [toolPrompts, setToolPrompts] = useState<Record<string, ToolPromptState>>({});
  const [aiRuntime, setAiRuntime] = useState<EffectiveAiRuntimeSnapshot | null>(null);
  const [savingToolSlug, setSavingToolSlug] = useState<string | null>(null);
  const [selectedGuide, setSelectedGuide] = useState<string>('vedic_astrologer');
  const [sectionTab, setSectionTab] = useState<GuideSubTab>('overview');
  const [astrologerSubTab, setAstrologerSubTab] = useState<AstrologerSectionTab>('prompt');
  const [utilitySection, setUtilitySection] = useState<'discover' | 'expand' | 'refine' | 'suggestions'>('discover');

  // Rules stack UI state
  const [expandedRuleIds, setExpandedRuleIds] = useState<Record<string, boolean>>({});
  const [draggedRuleIdx, setDraggedRuleIdx] = useState<number | null>(null);
  const [dragOverRuleIdx, setDragOverRuleIdx] = useState<number | null>(null);

  // Engine & Playbook state
  const [engineDefaults, setEngineDefaults] = useState<EnginePromptBundle | null>(null);
  const [engineOverrides, setEngineOverrides] = useState<EnginePromptOverridesState>({});
  const [engineTraditionTab, setEngineTraditionTab] = useState<'vedic' | 'western' | 'birth_chart'>('vedic');
  const [expandedEngineSection, setExpandedEngineSection] = useState<Record<string, boolean>>({
    core_council_constitution: true,
    western_core_council_constitution: true,
  });
  const [savingEngine, setSavingEngine] = useState(false);

  // Export / Import JSON Modal state
  const [ioModalOpen, setIoModalOpen] = useState(false);
  const [ioModalScope, setIoModalScope] = useState<ChatbotEngineIoScope>('all');
  const [ioModalFocus, setIoModalFocus] = useState<'export' | 'import' | null>(null);

  const openIoModal = (
    scope: ChatbotEngineIoScope,
    focus: 'export' | 'import' | null = null
  ) => {
    setIoModalScope(scope);
    setIoModalFocus(focus);
    setIoModalOpen(true);
  };

  const [canonicalPlaybooks, setCanonicalPlaybooks] = useState<PlaybookCatalogItem[]>([]);
  const [playbookOverrides, setPlaybookOverrides] = useState<Record<string, PlaybookOverrideItem>>({});
  const [playbookSearch, setPlaybookSearch] = useState('');
  const [playbookDomainFilter, setPlaybookDomainFilter] = useState('all');
  const [expandedPlaybookId, setExpandedPlaybookId] = useState<string | null>(null);
  const [savingPlaybookId, setSavingPlaybookId] = useState<string | null>(null);

  // Runtime manifest tab state
  const [manifest, setManifest] = useState<RuntimeManifestResponse | null>(null);
  const [manifestLoading, setManifestLoading] = useState(false);
  const [expandedStackOrders, setExpandedStackOrders] = useState<Record<number, boolean>>({});

  // Live preview workbench state
  const [showLivePreview, setShowLivePreview] = useState(false);
  const [previewExpanded, setPreviewExpanded] = useState(false);
  const [previewKey, setPreviewKey] = useState(1);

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
      setConfig(data.config);
      setPipelineLoggingEnabled(Boolean(data.pipelineLoggingEnabled));
      if (data.suggestionsConfig) {
        setSuggestionsConfig(data.suggestionsConfig as SuggestionsConfigState);
      }
      setPrompts(data.prompts || []);
      setLibraryPrompts(data.libraryPrompts || []);
      setMasterPrompts(data.masterPrompts || []);
      setOutputFormatPrompts(data.outputFormatPrompts || []);
      setRecipes(data.recipes || []);
      setGuidesMeta(data.guidesMeta || []);
      setPerGuideConfigs(data.perGuideConfigs || {});
      setGuideSystemPrompts(data.guideSystemPrompts || {});
      if (data.toolPrompts && typeof data.toolPrompts === 'object') {
        setToolPrompts(data.toolPrompts as Record<string, ToolPromptState>);
      }
      if (data.aiRuntime && typeof data.aiRuntime === 'object') {
        setAiRuntime(data.aiRuntime as EffectiveAiRuntimeSnapshot);
      }
      if (data.enginePrompts) {
        setEngineDefaults(data.enginePrompts.defaults || null);
        setEngineOverrides(data.enginePrompts.overrides || {});
      }
      setCanonicalPlaybooks(data.canonicalPlaybooks || []);
      setPlaybookOverrides(data.playbookOverrides || {});
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load chatbot settings');
    } finally {
      setLoading(false);
    }
  }, [getAccessToken]);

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
    if (sectionTab === 'diagnostics' && !loading) {
      void loadRuntimeManifest(selectedGuide);
    }
  }, [sectionTab, selectedGuide, loading, loadRuntimeManifest]);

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

  const guideSelectorOptions = useMemo(() => {
    return guidesMeta.map((g) => {
      const resolved = perGuideConfigs[g.slug];
      const sp = guideSystemPrompts[g.slug];
      const hasPromptCustom =
        g.hasSystemPromptRow &&
        sp &&
        (sp.prompt_body.trim() !== sp.default_prompt_body.trim() || Boolean(sp.model_id));
      const hasClarityCustom =
        g.slug === 'clarity' && Boolean(engineOverrides.clarity_helper_system_prompt?.trim());
      const hasCompanionCustom =
        g.slug === 'companion' &&
        Boolean(
          engineOverrides.companion_constitution?.trim() ||
            engineOverrides.companion_realism_baseline?.trim() ||
            engineOverrides.companion_chart_presence_prompt?.trim() ||
            engineOverrides.companion_return_greeting_prompt?.trim() ||
            engineOverrides.companion_bond_extractor_prompt?.trim() ||
            engineOverrides.profile_memory_extractor_prompt?.trim() ||
            engineOverrides.companion_matcher_instructions?.trim() ||
            (engineOverrides.companion_archetypes && engineOverrides.companion_archetypes.length > 0)
        );
      const customTag =
        resolved?.isCustomized || hasPromptCustom || hasClarityCustom || hasCompanionCustom
          ? ' · Customized'
          : '';
      return {
        value: g.slug,
        label: `${g.displayName}${customTag}`,
        description: `${g.pillar.toUpperCase()} · ${g.subtitle}`,
      };
    });
  }, [guidesMeta, perGuideConfigs, guideSystemPrompts, engineOverrides]);

  const guideModelDropdownOptions = useMemo(() => {
    return [
      { value: '__inherit__', label: 'Inherit Global Consultation Model' },
      ...modelOptions.map((m) => ({
        value: m.value,
        label: m.label,
        description: m.description,
      })),
    ];
  }, [modelOptions]);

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

  const updateActiveGuide = (updater: (prev: ResolvedGuideConfigState) => ResolvedGuideConfigState) => {
    setPerGuideConfigs((prev) => {
      const current = prev[selectedGuide];
      if (!current) return prev;
      return {
        ...prev,
        [selectedGuide]: updater(current),
      };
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
    const slugs = orderedItems.map((i) => i.slug);
    const copy = [...slugs];
    const [moved] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, moved);
    setConfig({ ...config, [listKey]: copy });
  };

  const handleTogglePipelineLogging = async () => {
    setTogglingPipelineLogging(true);
    setError(null);
    setFeedback(null);
    try {
      const token = await getAccessToken();
      const nextEnabled = !pipelineLoggingEnabled;
      const res = await fetch('/api/admin/chatbot-logs/toggle', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ enabled: nextEnabled }),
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
      if (!res.ok) throw new Error(data.error || 'Could not update prompt visibility');

      setPrompts((prev) =>
        prev.map((p) => (p.id === item.id ? { ...p, is_active: !item.is_active } : p))
      );
      setFeedback(`${item.display_name} is now ${!item.is_active ? 'visible' : 'hidden'} in Chat.`);
      setPreviewKey((k) => k + 1);
      onPromptsChanged?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to toggle visibility');
    } finally {
      setTogglingPromptId(null);
    }
  };

  const handleSaveAll = async () => {
    if (!config) return;
    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      const token = await getAccessToken();
      const headers = {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      };

      const requests: Array<Promise<Response>> = [];

      // 1. Save currently selected guide overrides + system prompt / pillar overrides
      if (activeGuide) {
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
        requests.push(
          fetch(`/api/admin/settings/chatbot/guide/${encodeURIComponent(selectedGuide)}`, {
            method: 'PUT',
            headers,
            body: JSON.stringify(guidePayload),
          })
        );
      }

      // 2. Save Global Chatbot catalog/order defaults
      const globalPayload: ChatbotConfigState = {
        ...config,
        expert_order: expertsList.map((i) => i.slug),
        mode_order: modesList.map((i) => i.slug),
        language_order: languagesList.map((i) => i.slug),
      };
      requests.push(
        fetch('/api/admin/settings/chatbot', {
          method: 'PUT',
          headers,
          body: JSON.stringify(globalPayload),
        })
      );

      // 3. Save Global Suggestions defaults (if present)
      if (suggestionsConfig) {
        requests.push(
          fetch('/api/admin/settings/suggestions', {
            method: 'PUT',
            headers,
            body: JSON.stringify(suggestionsConfig),
          })
        );
      }

      // 4. Save Engine Prompt Overrides
      requests.push(
        fetch('/api/admin/settings/chatbot/engine-prompts', {
          method: 'PUT',
          headers,
          body: JSON.stringify(engineOverrides),
        })
      );

      const responses = await Promise.all(requests);
      for (const r of responses) {
        if (!r.ok) {
          const errData = await r.json().catch(() => ({}));
          throw new Error(errData.error || 'Failed while saving settings.');
        }
      }

      await loadChatbotSettings();
      if (sectionTab === 'diagnostics') {
        void loadRuntimeManifest(selectedGuide);
      }
      setFeedback(
        `Saved ${activeGuideMeta?.displayName || selectedGuide}, global defaults, and engine prompt overrides.`
      );
      setPreviewKey((k) => k + 1);
      onPromptsChanged?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save chatbot configuration');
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
      if (sectionTab === 'diagnostics') {
        void loadRuntimeManifest(selectedGuide);
      }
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

  // Modular Rules helpers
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
    setFeedback(`Imported "${match.display_name}" into ${activeGuideMeta?.displayName || selectedGuide}'s modular rules stack. Click Save to apply.`);
  };

  // Engine prompts save / reset helpers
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
      setEngineOverrides(data.overrides || {});
      setFeedback('Engine prompt overrides saved.');
      if (sectionTab === 'diagnostics') {
        void loadRuntimeManifest(selectedGuide);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save engine prompts');
    } finally {
      setSavingEngine(false);
    }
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
      let res: Response;
      if (entry.id) {
        res = await fetch(`/api/admin/prompts/${encodeURIComponent(entry.id)}`, {
          method: 'PUT',
          headers,
          body: JSON.stringify({
            display_name: entry.display_name,
            subtitle: entry.subtitle,
            prompt_body: entry.prompt_body,
            model_id: entry.model_id || null,
            is_active: entry.is_active,
          }),
        });
      } else {
        res = await fetch('/api/admin/prompts', {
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
      }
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
      setEngineOverrides(data.overrides || {});
      setFeedback(`Reset ${subKey ? `${key}.${subKey}` : key} back to Code Default.`);
      if (sectionTab === 'diagnostics') {
        void loadRuntimeManifest(selectedGuide);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reset engine prompt');
    } finally {
      setSavingEngine(false);
    }
  };

  // Playbook helpers
  const playbookDomains = useMemo(() => {
    const set = new Set<string>(canonicalPlaybooks.map((p) => p.domain));
    return [
      { value: 'all', label: `All Domains (${canonicalPlaybooks.length})` },
      ...Array.from(set)
        .sort()
        .map((d) => ({ value: d, label: d.charAt(0).toUpperCase() + d.slice(1) })),
    ];
  }, [canonicalPlaybooks]);

  const filteredPlaybooks = useMemo(() => {
    const q = playbookSearch.trim().toLowerCase();
    return canonicalPlaybooks.filter((pb) => {
      if (playbookDomainFilter !== 'all' && pb.domain !== playbookDomainFilter) return false;
      if (!q) return true;
      return (
        pb.id.toLowerCase().includes(q) ||
        pb.title.toLowerCase().includes(q) ||
        pb.shortLabel.toLowerCase().includes(q) ||
        pb.formulaSlugs.some((f) => f.toLowerCase().includes(q))
      );
    });
  }, [canonicalPlaybooks, playbookSearch, playbookDomainFilter]);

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

  const libraryImportOptions = useMemo(
    () =>
      libraryPrompts.map((p) => ({
        value: p.id,
        label: `${p.display_name} (${p.category})`,
        description: p.subtitle || p.slug,
      })),
    [libraryPrompts]
  );

  if (loading || !config) {
    return (
      <div className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-8 text-center text-sm text-[#8B8275]">
        Loading chatbot configuration...
      </div>
    );
  }

  const enabledRulesCount = activeGuide
    ? activeGuide.modular_rules.filter((r) => r.enabled && r.body.trim()).length
    : 0;
  const enabledRulesCombinedText = activeGuide
    ? activeGuide.modular_rules
        .filter((r) => r.enabled && r.body.trim())
        .map((r) => r.body.trim())
        .join('\n\n')
    : '';
  const isCurrentGuideCustomized = Boolean(
    activeGuide?.isCustomized ||
      (activeGuideMeta?.hasSystemPromptRow &&
        activeSystemPrompt &&
        (activeSystemPrompt.prompt_body.trim() !== activeSystemPrompt.default_prompt_body.trim() ||
          Boolean(activeSystemPrompt.model_id))) ||
      (selectedGuide === 'clarity' && Boolean(engineOverrides.clarity_helper_system_prompt?.trim())) ||
      (selectedGuide === 'companion' &&
        Boolean(
          engineOverrides.companion_constitution?.trim() ||
            engineOverrides.companion_realism_baseline?.trim() ||
            engineOverrides.companion_chart_presence_prompt?.trim() ||
            engineOverrides.companion_return_greeting_prompt?.trim() ||
            engineOverrides.companion_bond_extractor_prompt?.trim() ||
            engineOverrides.profile_memory_extractor_prompt?.trim() ||
            engineOverrides.companion_matcher_instructions?.trim() ||
            (engineOverrides.companion_archetypes && engineOverrides.companion_archetypes.length > 0)
        ))
  );

  return (
    <div className="space-y-5">
      {/* Top Action Header & Per-Guide Selector Bar */}
      <div className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] px-5 py-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-cc-display text-2xl font-medium text-[#3D3830]">
              Chatbot Experience &amp; Controls
            </h2>
            <p className="text-xs text-[#8B8275] mt-0.5">
              Select any personality or guide below to configure its system prompt, features, welcome copy, modular rules, suggestions, and engine contracts.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setShowLivePreview((prev) => {
                  const next = !prev;
                  if (!next) setPreviewExpanded(false);
                  return next;
                });
              }}
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                showLivePreview
                  ? 'border-[#3D3830]/30 bg-[#3D3830] text-[#FAF7F2]'
                  : 'border-[#3D3830]/18 bg-[#FAF7F2] text-[#3D3830] hover:bg-[#F1ECE3]'
              }`}
            >
              {showLivePreview ? <EyeOff className="h-3.5 w-3.5" /> : <MessageSquare className="h-3.5 w-3.5" />}
              <span>{showLivePreview ? 'Hide Live Chatbot' : 'Test Live Chatbot'}</span>
            </button>

            {showLivePreview && (
              <>
                <button
                  type="button"
                  onClick={() => setPreviewExpanded((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-2 text-xs font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {previewExpanded ? (
                    <>
                      <Columns2 className="h-3.5 w-3.5" />
                      <span>Split View</span>
                    </>
                  ) : (
                    <>
                      <Maximize2 className="h-3.5 w-3.5" />
                      <span>Full Preview</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setPreviewKey((k) => k + 1)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-2 text-xs font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Reload Chat</span>
                </button>
              </>
            )}

            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSaveAll()}
              className="inline-flex items-center gap-2 rounded-full bg-[#4A453D] px-5 py-2 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{saving ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        </div>

        {/* Guide Selector Strip */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-[#3D3830]/10">
          <div className="flex flex-wrap items-center gap-3 flex-1 min-w-0">
            <span className="text-xs font-bold text-[#3D3830] shrink-0">
              Active Guide / Personality:
            </span>
            <div className="w-full sm:w-80">
              <CustomSelect
                value={selectedGuide}
                onChange={(val) => setSelectedGuide(val)}
                ariaLabel="Select chatbot guide or personality"
                surface="canvas"
                size="sm"
                className="w-full"
                options={guideSelectorOptions}
              />
            </div>
            <span
              className={`inline-flex items-center rounded-lg border px-2.5 py-1 text-[11px] font-medium shrink-0 ${
                isCurrentGuideCustomized
                  ? 'border-[#B8965A]/40 bg-[#B8965A]/12 text-[#3D3830]'
                  : 'border-[#3D3830]/12 bg-[#F1ECE3] text-[#8B8275]'
              }`}
            >
              {isCurrentGuideCustomized ? 'Customized' : 'Code / Global Default'}
            </span>
          </div>

          {isCurrentGuideCustomized && (
            <button
              type="button"
              disabled={resetting}
              onClick={() => void handleResetGuideScope('all')}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#7A3E36]/25 bg-[#FAF7F2] px-3.5 py-1.5 text-xs font-medium text-[#7A3E36] hover:bg-[#7A3E36]/8 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset All for {activeGuideMeta?.displayName || selectedGuide}</span>
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-[#7A3E36]/25 bg-[#7A3E36]/8 px-4 py-3 text-xs text-[#7A3E36]">
          {error}
        </div>
      )}

      {feedback && (
        <div className="flex items-center gap-2 rounded-2xl border border-[#2D6A4F]/25 bg-[#2D6A4F]/8 px-4 py-3 text-xs text-[#2D6A4F]">
          <Check className="h-3.5 w-3.5 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Main Content Area: Full Controls, Split Controls + Live Chat, or Full Live Chat */}
      <div
        className={
          showLivePreview && !previewExpanded
            ? 'grid grid-cols-1 xl:grid-cols-12 gap-6 items-start'
            : 'space-y-5'
        }
      >
        {(!showLivePreview || !previewExpanded) && (
          <div className={showLivePreview ? 'xl:col-span-6 space-y-5' : 'space-y-5'}>
            {/* 8 Clean Purpose-Driven Tabs */}
            <div className="flex flex-wrap items-center gap-1.5 rounded-2xl bg-[#F1ECE3] p-1.5 w-full">
              {SUB_TABS.map((t) => {
                const Icon = t.icon;
                const active = sectionTab === t.key;
                return (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setSectionTab(t.key)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#FDFBF7] text-[#3D3830] font-bold shadow-xs'
                        : 'text-[#5C5449] font-semibold hover:text-[#3D3830]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>

            {/* TAB 1: OVERVIEW */}
            {sectionTab === 'overview' && (
              <div className="space-y-5">
                <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 sm:p-6 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="font-cc-display text-2xl font-medium text-[#3D3830]">
                        Chatbot Command Center
                      </h3>
                      <p className="text-xs text-[#8B8275] mt-0.5">
                        One clear workspace for astrologer overrides, Adaptive CI, Chat Utilities, global defaults, and diagnostics.
                      </p>
                    </div>
                    <span
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold ${
                        config.vedic_execution_mode === 'adaptive_ci'
                          ? 'border-[#2D6A4F]/30 bg-[#2D6A4F]/10 text-[#2D6A4F]'
                          : 'border-[#B8965A]/40 bg-[#B8965A]/12 text-[#3D3830]'
                      }`}
                    >
                      Vedic Mode:{' '}
                      {config.vedic_execution_mode === 'adaptive_ci'
                        ? 'Adaptive CI'
                        : config.vedic_execution_mode === 'direct_ci'
                        ? 'Direct CI'
                        : 'Legacy O01–O12'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-4 space-y-1">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#8B8275]">
                        Selected Guide
                      </p>
                      <p className="text-sm font-bold text-[#3D3830] truncate">
                        {activeGuideMeta?.displayName || selectedGuide}
                      </p>
                      <p className="text-[11px] text-[#5C5449]">
                        {isCurrentGuideCustomized ? 'Custom overrides active' : 'Using global defaults'}
                      </p>
                    </div>

                    <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-4 space-y-1">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#8B8275]">
                        Primary Model
                      </p>
                      <p className="font-mono text-xs font-bold text-[#3D3830] truncate">
                        {activeGuide?.model_id || aiRuntime?.consultationModel || aiSettings?.consultation_model || '—'}
                      </p>
                      <p className="text-[11px] text-[#5C5449]">
                        {activeGuide?.model_id ? 'Guide override' : 'Global default'}
                      </p>
                    </div>

                    <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-4 space-y-1">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#8B8275]">
                        Utility Model
                      </p>
                      <p className="font-mono text-xs font-bold text-[#3D3830] truncate">
                        {aiRuntime?.utilityModel || aiSettings?.utility_model || '—'}
                      </p>
                      <p className="text-[11px] text-[#5C5449]">
                        Discover · Expand · Refine · Suggestions
                      </p>
                    </div>

                    <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-4 space-y-1">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#8B8275]">
                        Pipeline Logging
                      </p>
                      <p className={`text-sm font-bold ${pipelineLoggingEnabled ? 'text-[#2D6A4F]' : 'text-[#5C5449]'}`}>
                        {pipelineLoggingEnabled ? 'Recording Enabled' : 'Disabled'}
                      </p>
                      <p className="text-[11px] text-[#5C5449]">
                        Toggle in Diagnostics tab
                      </p>
                    </div>
                  </div>
                </section>

                <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 sm:p-6 space-y-4">
                  <h4 className="font-cc-display text-xl font-medium text-[#3D3830]">
                    Jump to Section
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {[
                      {
                        tab: 'astrologers' as GuideSubTab,
                        title: 'Astrologers',
                        desc: 'Effective config card, system prompt, model/format overrides, features, welcome copy & rules stack.',
                      },
                      {
                        tab: 'adaptive_ci' as GuideSubTab,
                        title: 'Adaptive CI',
                        desc: 'Execution mode switch + Core, Methodological, Jev Routing, Inference & Presentation groups.',
                      },
                      {
                        tab: 'models' as GuideSubTab,
                        title: 'Models & Inference',
                        desc: 'Live global AI defaults snapshot + link to OpenRouter Custom Model Registry & Test Model.',
                      },
                      {
                        tab: 'prompt_library' as GuideSubTab,
                        title: 'Prompt Library',
                        desc: 'Engine & Formulas, Canonical Playbooks, and link to Master Prompts & Cartridges CRUD.',
                      },
                      {
                        tab: 'chat_utilities' as GuideSubTab,
                        title: 'Chat Utilities',
                        desc: 'Manage Discover (shared + per-guide override), Expand, Refine & Stage 4 Suggestions.',
                      },
                      {
                        tab: 'global_defaults' as GuideSubTab,
                        title: 'Global Defaults & Ordering',
                        desc: 'Platform defaults for expert, mode, output, language, tone, font & dropdown ordering.',
                      },
                      {
                        tab: 'diagnostics' as GuideSubTab,
                        title: 'Diagnostics',
                        desc: 'Pipeline logging switch, live prompt stack manifest & link to Consultation Inspector.',
                      },
                    ].map((card) => (
                      <button
                        key={card.tab}
                        type="button"
                        onClick={() => setSectionTab(card.tab)}
                        className="group rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 text-left hover:border-[#3D3830]/28 hover:bg-[#F1ECE3]/65 transition-colors cursor-pointer space-y-1.5"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-bold text-[#3D3830]">{card.title}</span>
                          <ArrowUpRight className="h-3.5 w-3.5 text-[#8B8275] group-hover:text-[#3D3830]" />
                        </div>
                        <p className="text-xs text-[#8B8275] leading-relaxed">{card.desc}</p>
                      </button>
                    ))}
                  </div>
                </section>
              </div>
            )}

            {/* TAB 4: MODELS & INFERENCE (Read-only global snapshot + single link to AI Settings) */}
            {sectionTab === 'models' && (
              <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 sm:p-6 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#3D3830]/10 pb-4">
                  <div>
                    <h3 className="font-cc-display text-xl font-medium text-[#3D3830]">
                      Models &amp; Inference (Global Source of Truth)
                    </h3>
                    <p className="text-xs text-[#8B8275] mt-0.5 max-w-2xl">
                      Read-only snapshot of active global OpenRouter assignments. Manage the OpenRouter Custom Model Registry, run explicit Test Model checks, and update global defaults inside <strong>AI Settings</strong> so there are never duplicate editors.
                    </p>
                  </div>
                  {onNavigateAdminSection && (
                    <button
                      type="button"
                      onClick={() => onNavigateAdminSection('/app/admin/ai-settings')}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-4 py-2 text-xs font-semibold text-[#FAF7F2] hover:bg-[#38342E] cursor-pointer"
                    >
                      <span>Open AI Settings &amp; Registry</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-4 space-y-1">
                    <p className="text-xs font-bold text-[#3D3830]">Global Consultation Model</p>
                    <p className="font-mono text-xs text-[#5C5449] break-all">
                      {aiSettings?.consultation_model || aiRuntime?.consultationModel || 'Not loaded'}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-4 space-y-1">
                    <p className="text-xs font-bold text-[#3D3830]">Global Utility / Tool Model</p>
                    <p className="font-mono text-xs text-[#5C5449] break-all">
                      {aiSettings?.utility_model || aiRuntime?.utilityModel || 'Not loaded'}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-4 space-y-1">
                    <p className="text-xs font-bold text-[#3D3830]">Platform Jev Model</p>
                    <p className="font-mono text-xs text-[#5C5449] break-all">
                      {aiRuntime?.jevModel || 'Not configured'}
                    </p>
                    <p className="text-[11px] text-[#8B8275]">
                      Stage 1 Decisions: {aiRuntime?.jevClassifierEnabled ? 'Enabled' : 'Disabled'}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-4 space-y-1">
                    <p className="text-xs font-bold text-[#3D3830]">OpenRouter API Key</p>
                    <p className="font-mono text-xs text-[#5C5449]">
                      {aiSettings?.maskedKey || aiRuntime?.maskedKey || 'No key loaded'}
                    </p>
                    <p className="text-[11px] text-[#8B8275]">
                      Source: {aiSettings?.keySource || aiRuntime?.keySource || 'none'}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-4 space-y-1">
                    <p className="text-xs font-bold text-[#3D3830]">Registered Custom Models</p>
                    <p className="font-mono text-sm font-bold text-[#3D3830]">
                      {aiSettings?.custom_models?.length ?? 0}
                    </p>
                    <p className="text-[11px] text-[#8B8275]">
                      Persist immediately when added/removed in AI Settings
                    </p>
                  </div>
                  <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-4 space-y-1">
                    <p className="text-xs font-bold text-[#3D3830]">Token Limits (Global)</p>
                    <p className="font-mono text-[11px] text-[#5C5449]">
                      Short: {aiRuntime?.tokenLimits?.chat_short ?? '—'} · Detailed: {aiRuntime?.tokenLimits?.chat_detailed ?? '—'} · Utility: {aiRuntime?.tokenLimits?.utility ?? '—'}
                    </p>
                    <p className="text-[11px] text-[#8B8275]">
                      History turns: {aiRuntime?.tokenLimits?.max_history_turns ?? '—'}
                    </p>
                  </div>
                </div>
              </section>
            )}

            {/* TAB 2: ASTROLOGERS (Effective Config Card + sub-tabs) */}
            {sectionTab === 'astrologers' && activeGuide && (
              <div className="space-y-5">
                <EffectiveGuideConfigCard
                  guideSlug={selectedGuide}
                  guideName={activeGuideMeta?.displayName || selectedGuide}
                  pillar={activeGuideMeta?.pillar || 'council'}
                  vedicExecutionMode={config.vedic_execution_mode || 'legacy_o01_o12'}
                  directCiMasterPromptSlug={config.direct_ci_master_prompt_slug}
                  directCiDefaultRepresentation={config.direct_ci_default_representation}
                  adaptiveCiConfig={config.adaptive_ci_config}
                  globalDefaultOutput={config.default_output}
                  guideModelId={activeSystemPrompt?.model_id ?? activeGuide.model_id ?? null}
                  guideOutputFormatSlug={activeGuide.output_format_slug ?? null}
                  guideSystemPromptCustomized={Boolean(
                    activeSystemPrompt &&
                      activeSystemPrompt.prompt_body.trim() !==
                        activeSystemPrompt.default_prompt_body.trim()
                  )}
                  guideSystemPromptChars={activeSystemPrompt?.prompt_body.length ?? 0}
                  guideSystemPromptVersion={activeSystemPrompt?.version ?? null}
                  aiRuntime={
                    aiRuntime ||
                    (aiSettings
                      ? {
                          consultationModel: aiSettings.consultation_model,
                          utilityModel: aiSettings.utility_model,
                          jevClassifierEnabled: false,
                          jevModel: '',
                          tokenLimits: aiSettings.token_limits || {},
                          keySource: aiSettings.keySource,
                          maskedKey: aiSettings.maskedKey,
                        }
                      : null)
                  }
                  onJumpTab={(t) => setSectionTab(t)}
                />

                <div className="flex flex-wrap items-center gap-1.5 rounded-2xl bg-[#F1ECE3] p-1 w-fit">
                  {(
                    [
                      { key: 'prompt' as const, label: 'System Prompt & Model', icon: Terminal },
                      { key: 'features' as const, label: 'Features', icon: Sliders },
                      { key: 'welcome' as const, label: 'Welcome & Avatar', icon: Sparkles },
                      { key: 'rules' as const, label: 'Rules Stack', icon: Layers },
                    ] as const
                  ).map((sub) => {
                    const SubIcon = sub.icon;
                    const isActiveSub = astrologerSubTab === sub.key;
                    return (
                      <button
                        key={sub.key}
                        type="button"
                        onClick={() => setAstrologerSubTab(sub.key)}
                        className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs transition-colors whitespace-nowrap cursor-pointer ${
                          isActiveSub
                            ? 'bg-[#FDFBF7] text-[#3D3830] font-bold shadow-xs'
                            : 'text-[#5C5449] font-semibold hover:text-[#3D3830]'
                        }`}
                      >
                        <SubIcon className="h-3.5 w-3.5" />
                        <span>{sub.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ASTROLOGER SUB-TAB: SYSTEM PROMPT & MODEL OVERRIDE */}
            {sectionTab === 'astrologers' && astrologerSubTab === 'prompt' && (
              <div className="space-y-5">
                {activeGuideMeta?.hasSystemPromptRow && activeSystemPrompt ? (
                  <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 sm:p-6 space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-cc-display text-xl font-medium text-[#3D3830]">
                            {activeGuideMeta.displayName} — System Prompt
                          </h3>
                          <span
                            className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${
                              activeSystemPrompt.prompt_body.trim() !==
                              activeSystemPrompt.default_prompt_body.trim()
                                ? 'bg-[#B8965A]/15 text-[#3D3830]'
                                : 'bg-[#F1ECE3] text-[#8B8275]'
                            }`}
                          >
                            {activeSystemPrompt.prompt_body.trim() !==
                            activeSystemPrompt.default_prompt_body.trim()
                              ? 'Customized'
                              : 'Code Default'}
                          </span>
                        </div>
                        <p className="text-xs text-[#8B8275] mt-0.5">
                          Stored in <span className="font-mono">system_prompts[slug=&quot;{selectedGuide}&quot;]</span> · v
                          <span className="font-mono tabular-nums">{activeSystemPrompt.version}</span>
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setGuideSystemPrompts((prev) => ({
                              ...prev,
                              [selectedGuide]: {
                                ...activeSystemPrompt,
                                is_active: !activeSystemPrompt.is_active,
                              },
                            }))
                          }
                          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                            activeSystemPrompt.is_active
                              ? 'border-[#2D6A4F]/30 bg-[#2D6A4F]/10 text-[#2D6A4F]'
                              : 'border-[#3D3830]/15 bg-[#F1ECE3] text-[#8B8275]'
                          }`}
                        >
                          {activeSystemPrompt.is_active ? (
                            <Eye className="h-3.5 w-3.5" />
                          ) : (
                            <EyeOff className="h-3.5 w-3.5" />
                          )}
                          <span>{activeSystemPrompt.is_active ? 'Active in Chat' : 'Hidden'}</span>
                        </button>

                        <button
                          type="button"
                          disabled={resetting}
                          onClick={() => void handleResetGuideScope('system_prompt')}
                          className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-1.5 text-xs font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>Reset to Code Default</span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <label className="block space-y-1.5">
                        <span className="text-xs font-bold text-[#3D3830]">Display Name</span>
                        <input
                          type="text"
                          value={activeSystemPrompt.display_name}
                          onChange={(e) =>
                            setGuideSystemPrompts((prev) => ({
                              ...prev,
                              [selectedGuide]: {
                                ...activeSystemPrompt,
                                display_name: e.target.value,
                              },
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
                            setGuideSystemPrompts((prev) => ({
                              ...prev,
                              [selectedGuide]: {
                                ...activeSystemPrompt,
                                subtitle: e.target.value,
                              },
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
                            setGuideSystemPrompts((prev) => ({
                              ...prev,
                              [selectedGuide]: {
                                ...activeSystemPrompt,
                                model_id: resolvedVal,
                              },
                            }));
                            updateActiveGuide((g) => ({ ...g, model_id: resolvedVal }));
                          }}
                          ariaLabel="Guide OpenRouter model override"
                          surface="canvas"
                          className="w-full"
                          options={guideModelDropdownOptions}
                        />
                      </div>

                      {activeGuideMeta?.pillar === 'council' && activeGuide && (
                        <div className="space-y-1.5 sm:col-span-2">
                          <span className="text-xs font-bold text-[#3D3830]">
                            Council Output Format (<span className="font-mono">Adaptive CI · aci_format_*</span>)
                          </span>
                          <CustomSelect
                            value={activeGuide.output_format_slug || '__global_default__'}
                            onChange={(val) =>
                              updateActiveGuide((g) => ({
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
                          <p className="text-[11px] text-[#8B8275]">
                            Lets each Council astrologer (e.g., No Jargon, Friendly, Technical, Few Words) share the same analytical cartridges while presenting differently.
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#3D3830]">
                          Core System Instructions
                        </span>
                        <span className="font-mono text-[11px] tabular-nums text-[#8B8275]">
                          {activeSystemPrompt.prompt_body.length} chars · ~
                          {approxTokens(activeSystemPrompt.prompt_body)} tokens
                        </span>
                      </div>
                      <textarea
                        rows={11}
                        value={activeSystemPrompt.prompt_body}
                        onChange={(e) =>
                          setGuideSystemPrompts((prev) => ({
                            ...prev,
                            [selectedGuide]: {
                              ...activeSystemPrompt,
                              prompt_body: e.target.value,
                            },
                          }))
                        }
                        className="w-full rounded-2xl border border-[#3D3830]/15 bg-[#FAF7F2] p-4 font-mono text-xs leading-relaxed text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none resize-y"
                      />
                    </div>
                  </section>
                ) : selectedGuide === 'clarity' && engineDefaults ? (
                  <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 sm:p-6 space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-cc-display text-xl font-medium text-[#3D3830]">
                            Clarity — Off-Record Helper Prompt
                          </h3>
                          <span
                            className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${
                              engineOverrides.clarity_helper_system_prompt?.trim()
                                ? 'bg-[#B8965A]/15 text-[#3D3830]'
                                : 'bg-[#F1ECE3] text-[#8B8275]'
                            }`}
                          >
                            {engineOverrides.clarity_helper_system_prompt?.trim()
                              ? 'Customized'
                              : 'Code Default'}
                          </span>
                        </div>
                        <p className="text-xs text-[#8B8275] mt-0.5">
                          Controls Clarity&apos;s off-record helper persona in <span className="font-mono">server/services/companionEngine.ts</span>.
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={resetting}
                        onClick={() => void handleResetGuideScope('system_prompt')}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-1.5 text-xs font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>Reset to Code Default</span>
                      </button>
                    </div>

                    {activeGuide && (
                      <div className="max-w-sm space-y-1.5">
                        <span className="text-xs font-bold text-[#3D3830]">
                          OpenRouter Model Override
                        </span>
                        <CustomSelect
                          value={activeGuide.model_id || '__inherit__'}
                          onChange={(val) =>
                            updateActiveGuide((g) => ({
                              ...g,
                              model_id: val === '__inherit__' ? null : val,
                            }))
                          }
                          ariaLabel="Clarity OpenRouter model override"
                          surface="canvas"
                          className="w-full"
                          options={guideModelDropdownOptions}
                        />
                      </div>
                    )}

                    {(() => {
                      const val =
                        engineOverrides.clarity_helper_system_prompt ??
                        engineDefaults.clarity_helper_system_prompt;
                      return (
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-[#3D3830]">
                              CLARITY_HELPER_SYSTEM_PROMPT
                            </span>
                            <span className="font-mono text-[11px] tabular-nums text-[#8B8275]">
                              {val.length} chars · ~{approxTokens(val)} tokens
                            </span>
                          </div>
                          <textarea
                            rows={10}
                            value={val}
                            onChange={(e) =>
                              setEngineOverrides((prev) => ({
                                ...prev,
                                clarity_helper_system_prompt: e.target.value,
                              }))
                            }
                            className="w-full rounded-2xl border border-[#3D3830]/15 bg-[#FAF7F2] p-4 font-mono text-xs leading-relaxed text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none resize-y"
                          />
                        </div>
                      );
                    })()}
                  </section>
                ) : selectedGuide === 'companion' && engineDefaults ? (
                  <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 sm:p-6 space-y-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-cc-display text-xl font-medium text-[#3D3830]">
                            Companion — Constitution, Matcher &amp; Archetypes
                          </h3>
                          <span
                            className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${
                              engineOverrides.companion_constitution?.trim() ||
                              engineOverrides.companion_matcher_instructions?.trim() ||
                              (engineOverrides.companion_archetypes &&
                                engineOverrides.companion_archetypes.length > 0)
                                ? 'bg-[#B8965A]/15 text-[#3D3830]'
                                : 'bg-[#F1ECE3] text-[#8B8275]'
                            }`}
                          >
                            {engineOverrides.companion_constitution?.trim() ||
                            engineOverrides.companion_matcher_instructions?.trim() ||
                            (engineOverrides.companion_archetypes &&
                              engineOverrides.companion_archetypes.length > 0)
                              ? 'Customized'
                              : 'Code Default'}
                          </span>
                        </div>
                        <p className="text-xs text-[#8B8275] mt-0.5">
                          Controls Companion safety/boundaries, 4-person matching rules, and the 6 Companion archetype setup cards.
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={resetting}
                        onClick={() => void handleResetGuideScope('system_prompt')}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-1.5 text-xs font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>Reset Companion Prompts</span>
                      </button>
                    </div>

                    {activeGuide && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <span className="text-xs font-bold text-[#3D3830]">
                            OpenRouter Model Override
                          </span>
                          <CustomSelect
                            value={activeGuide.model_id || '__inherit__'}
                            onChange={(val) =>
                              updateActiveGuide((g) => ({
                                ...g,
                                model_id: val === '__inherit__' ? null : val,
                              }))
                            }
                            ariaLabel="Companion OpenRouter model override"
                            surface="canvas"
                            className="w-full"
                            options={guideModelDropdownOptions}
                          />
                        </div>
                        <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] px-4 py-3 text-xs text-[#5C5449]">
                          Individual preset personas, portraits, layered Hard/Soft rules, and per-companion AI models are managed in the dedicated{' '}
                          <span className="font-semibold text-[#3D3830]">Companions</span> admin section.
                        </div>
                      </div>
                    )}

                    {(() => {
                      const constVal =
                        engineOverrides.companion_constitution ??
                        engineDefaults.companion_constitution;
                      const realismVal =
                        engineOverrides.companion_realism_baseline ??
                        engineDefaults.companion_realism_baseline;
                      const chartPresenceVal =
                        engineOverrides.companion_chart_presence_prompt ??
                        engineDefaults.companion_chart_presence_prompt;
                      const returnGreetingVal =
                        engineOverrides.companion_return_greeting_prompt ??
                        engineDefaults.companion_return_greeting_prompt;
                      const bondExtractorVal =
                        engineOverrides.companion_bond_extractor_prompt ??
                        engineDefaults.companion_bond_extractor_prompt;
                      const profileExtractorVal =
                        engineOverrides.profile_memory_extractor_prompt ??
                        engineDefaults.profile_memory_extractor_prompt;
                      const matcherVal =
                        engineOverrides.companion_matcher_instructions ??
                        engineDefaults.companion_matcher_instructions;
                      const archetypesList =
                        engineOverrides.companion_archetypes &&
                        engineOverrides.companion_archetypes.length > 0
                          ? engineOverrides.companion_archetypes
                          : engineDefaults.companion_archetypes;

                      return (
                        <>
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-[#3D3830]">
                                COMPANION_CONSTITUTION
                              </span>
                              <span className="font-mono text-[11px] tabular-nums text-[#8B8275]">
                                {constVal.length} chars · ~{approxTokens(constVal)} tokens
                              </span>
                            </div>
                            <textarea
                              rows={7}
                              value={constVal}
                              onChange={(e) =>
                                setEngineOverrides((prev) => ({
                                  ...prev,
                                  companion_constitution: e.target.value,
                                }))
                              }
                              className="w-full rounded-2xl border border-[#3D3830]/15 bg-[#FAF7F2] p-4 font-mono text-xs leading-relaxed text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none resize-y"
                            />
                          </div>

                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-[#3D3830]">
                                COMPANION_REALISM_BASELINE
                              </span>
                              <span className="font-mono text-[11px] tabular-nums text-[#8B8275]">
                                {realismVal.length} chars · ~{approxTokens(realismVal)} tokens
                              </span>
                            </div>
                            <textarea
                              rows={5}
                              value={realismVal}
                              onChange={(e) =>
                                setEngineOverrides((prev) => ({
                                  ...prev,
                                  companion_realism_baseline: e.target.value,
                                }))
                              }
                              className="w-full rounded-2xl border border-[#3D3830]/15 bg-[#FAF7F2] p-4 font-mono text-xs leading-relaxed text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none resize-y"
                            />
                          </div>

                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-[#3D3830]">
                                COMPANION_CHART_PRESENCE_PROMPT
                              </span>
                              <span className="font-mono text-[11px] tabular-nums text-[#8B8275]">
                                {chartPresenceVal.length} chars · ~{approxTokens(chartPresenceVal)} tokens
                              </span>
                            </div>
                            <textarea
                              rows={5}
                              value={chartPresenceVal}
                              onChange={(e) =>
                                setEngineOverrides((prev) => ({
                                  ...prev,
                                  companion_chart_presence_prompt: e.target.value,
                                }))
                              }
                              className="w-full rounded-2xl border border-[#3D3830]/15 bg-[#FAF7F2] p-4 font-mono text-xs leading-relaxed text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none resize-y"
                            />
                          </div>

                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-[#3D3830]">
                                COMPANION_RETURN_GREETING_PROMPT
                              </span>
                              <span className="font-mono text-[11px] tabular-nums text-[#8B8275]">
                                {returnGreetingVal.length} chars · ~{approxTokens(returnGreetingVal)} tokens
                              </span>
                            </div>
                            <textarea
                              rows={7}
                              value={returnGreetingVal}
                              onChange={(e) =>
                                setEngineOverrides((prev) => ({
                                  ...prev,
                                  companion_return_greeting_prompt: e.target.value,
                                }))
                              }
                              className="w-full rounded-2xl border border-[#3D3830]/15 bg-[#FAF7F2] p-4 font-mono text-xs leading-relaxed text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none resize-y"
                            />
                          </div>

                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-[#3D3830]">
                                COMPANION_BOND_EXTRACTOR_PROMPT
                              </span>
                              <span className="font-mono text-[11px] tabular-nums text-[#8B8275]">
                                {bondExtractorVal.length} chars · ~{approxTokens(bondExtractorVal)} tokens
                              </span>
                            </div>
                            <textarea
                              rows={8}
                              value={bondExtractorVal}
                              onChange={(e) =>
                                setEngineOverrides((prev) => ({
                                  ...prev,
                                  companion_bond_extractor_prompt: e.target.value,
                                }))
                              }
                              className="w-full rounded-2xl border border-[#3D3830]/15 bg-[#FAF7F2] p-4 font-mono text-xs leading-relaxed text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none resize-y"
                            />
                          </div>

                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-[#3D3830]">
                                PROFILE_MEMORY_EXTRACTOR_PROMPT (Shared Council + Companion Psychological Archivist)
                              </span>
                              <span className="font-mono text-[11px] tabular-nums text-[#8B8275]">
                                {profileExtractorVal.length} chars · ~{approxTokens(profileExtractorVal)} tokens
                              </span>
                            </div>
                            <textarea
                              rows={9}
                              value={profileExtractorVal}
                              onChange={(e) =>
                                setEngineOverrides((prev) => ({
                                  ...prev,
                                  profile_memory_extractor_prompt: e.target.value,
                                }))
                              }
                              className="w-full rounded-2xl border border-[#3D3830]/15 bg-[#FAF7F2] p-4 font-mono text-xs leading-relaxed text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none resize-y"
                            />
                          </div>

                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-[#3D3830]">
                                COMPANION_MATCHER_INSTRUCTIONS
                              </span>
                              <span className="font-mono text-[11px] tabular-nums text-[#8B8275]">
                                {matcherVal.length} chars · ~{approxTokens(matcherVal)} tokens
                              </span>
                            </div>
                            <textarea
                              rows={6}
                              value={matcherVal}
                              onChange={(e) =>
                                setEngineOverrides((prev) => ({
                                  ...prev,
                                  companion_matcher_instructions: e.target.value,
                                }))
                              }
                              className="w-full rounded-2xl border border-[#3D3830]/15 bg-[#FAF7F2] p-4 font-mono text-xs leading-relaxed text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none resize-y"
                            />
                          </div>

                          <div className="space-y-3 pt-2 border-t border-[#3D3830]/10">
                            <p className="text-xs font-medium text-[#3D3830]">
                              Companion Archetype Cards &amp; Intake Questions (COMPANION_ARCHETYPES)
                            </p>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                              {archetypesList.map((arch, aIdx) => (
                                <div
                                  key={arch.slug}
                                  className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-3.5 space-y-2.5"
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="font-mono text-[11px] text-[#8B8275]">
                                      {arch.slug}
                                    </span>
                                  </div>
                                  <input
                                    type="text"
                                    value={arch.label}
                                    onChange={(e) => {
                                      const next = archetypesList.map((item, i) =>
                                        i === aIdx ? { ...item, label: e.target.value } : item
                                      );
                                      setEngineOverrides((prev) => ({
                                        ...prev,
                                        companion_archetypes: next,
                                      }));
                                    }}
                                    placeholder="Label"
                                    className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-xs font-medium text-[#3D3830] focus:outline-none"
                                  />
                                  <textarea
                                    rows={2}
                                    value={arch.shortDesc}
                                    onChange={(e) => {
                                      const next = archetypesList.map((item, i) =>
                                        i === aIdx ? { ...item, shortDesc: e.target.value } : item
                                      );
                                      setEngineOverrides((prev) => ({
                                        ...prev,
                                        companion_archetypes: next,
                                      }));
                                    }}
                                    placeholder="Card summary"
                                    className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-xs text-[#5C5449] focus:outline-none resize-none"
                                  />
                                  <input
                                    type="text"
                                    value={arch.questionOne}
                                    onChange={(e) => {
                                      const next = archetypesList.map((item, i) =>
                                        i === aIdx ? { ...item, questionOne: e.target.value } : item
                                      );
                                      setEngineOverrides((prev) => ({
                                        ...prev,
                                        companion_archetypes: next,
                                      }));
                                    }}
                                    placeholder="Question 1"
                                    className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-[11px] text-[#5C5449] focus:outline-none"
                                  />
                                  {!arch.isSpiritual && (
                                    <input
                                      type="text"
                                      value={arch.questionTwo}
                                      onChange={(e) => {
                                        const next = archetypesList.map((item, i) =>
                                          i === aIdx
                                            ? { ...item, questionTwo: e.target.value }
                                            : item
                                        );
                                        setEngineOverrides((prev) => ({
                                          ...prev,
                                          companion_archetypes: next,
                                        }));
                                      }}
                                      placeholder="Question 2"
                                      className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-[11px] text-[#5C5449] focus:outline-none"
                                    />
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        </>
                      );
                    })()}
                  </section>
                ) : null}
              </div>
            )}

            {/* TAB 7: GLOBAL DEFAULTS & DROPDOWN ORDERING (Always Expanded) */}
            {sectionTab === 'global_defaults' && (
              <div className="space-y-5">
                <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] overflow-hidden">
                  <div className="px-5 py-4 sm:px-6 border-b border-[#3D3830]/10">
                    <h3 className="font-cc-display text-xl font-medium text-[#3D3830]">
                      Global Consultation Defaults &amp; Dropdown Ordering
                    </h3>
                    <p className="text-xs text-[#8B8275] mt-0.5">
                      Platform-wide defaults for expert, focus mode, output style, language, tone, numeric font, and visible dropdown order.
                    </p>
                  </div>

                  <div className="px-5 pb-5 sm:px-6 sm:pb-6 pt-5 space-y-6">
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        <div className="space-y-1.5">
                          <span className="text-xs font-bold text-[#3D3830]">
                            Default Council Guide
                          </span>
                          <CustomSelect
                            value={config.default_expert}
                            onChange={(val) => setConfig({ ...config, default_expert: val })}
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
                          <span className="text-xs font-bold text-[#3D3830]">
                            Default Mode / Focus
                          </span>
                          <CustomSelect
                            value={config.default_mode}
                            onChange={(val) => setConfig({ ...config, default_mode: val })}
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
                          <span className="text-xs font-bold text-[#3D3830]">
                            Default Output Style
                          </span>
                          <CustomSelect
                            value={config.default_output}
                            onChange={(val) => setConfig({ ...config, default_output: val })}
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
                          <span className="text-xs font-bold text-[#3D3830]">
                            Default Language
                          </span>
                          <CustomSelect
                            value={config.default_language}
                            onChange={(val) => setConfig({ ...config, default_language: val })}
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
                              setConfig({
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
                              setConfig({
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

                        <div className="space-y-1.5 sm:col-span-2">
                          <span className="text-xs font-bold text-[#3D3830]">
                            Chat Numeric &amp; Telemetry Font
                          </span>
                          <CustomSelect
                            value={config.chat_numeric_font || 'dm_sans'}
                            onChange={(val) =>
                              setConfig({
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
                          {(() => {
                            const selectedFont = config.chat_numeric_font || 'dm_sans';
                            const cls =
                              CHAT_NUMERIC_FONT_CLASSES[selectedFont] ||
                              CHAT_NUMERIC_FONT_CLASSES.dm_sans;
                            return (
                              <p className="rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2] px-3 py-1.5 text-xs text-[#5C5449]">
                                Live preview: Until December{' '}
                                <span className={`${cls} text-[#3D3830]`}>2028</span> (started February{' '}
                                <span className={`${cls} text-[#3D3830]`}>2026</span>) ·{' '}
                                <span className={`${cls} text-[#3D3830]`}>14°22&apos;</span> ·{' '}
                                <span className={`${cls} text-[#3D3830]`}>5/5</span>
                              </p>
                            );
                          })()}
                        </div>

                      </div>

                      {/* Ordering Lists */}
                      {(
                        [
                          {
                            title: 'Council Order & Visibility',
                            key: 'expert_order' as const,
                            items: expertsList,
                          },
                          {
                            title: 'Modes & Life Focus Order',
                            key: 'mode_order' as const,
                            items: modesList,
                          },
                          {
                            title: 'Languages Order & Visibility',
                            key: 'language_order' as const,
                            items: languagesList,
                          },
                        ] as const
                      ).map((group) => (
                        <div key={group.key} className="space-y-2 pt-2 border-t border-[#3D3830]/10">
                          <div className="flex items-center justify-between">
                            <p className="text-xs font-medium text-[#3D3830]">{group.title}</p>
                            <span className="font-mono text-[11px] tabular-nums text-[#8B8275]">
                              {group.items.filter((i) => i.is_active).length}/{group.items.length} active
                            </span>
                          </div>
                          <div className="divide-y divide-[#3D3830]/10 rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] px-3.5">
                            {group.items.map((item, idx) => {
                              const boundRecipe =
                                group.key === 'mode_order' ? recipeByModeSlug.get(item.slug) : null;
                              return (
                                <div
                                  key={item.id}
                                  className="flex items-center justify-between gap-3 py-2"
                                >
                                  <div className="min-w-0 flex items-center gap-2.5">
                                    <span className="font-mono text-xs tabular-nums text-[#8B8275] w-5">
                                      {idx + 1}.
                                    </span>
                                    <div className="min-w-0">
                                      <p className="text-xs font-medium text-[#3D3830] truncate">
                                        {item.display_name}
                                      </p>
                                      <p className="text-[11px] text-[#8B8275] truncate">
                                        {item.slug}
                                        {boundRecipe
                                          ? ` · Recipe: ${boundRecipe.name} (${boundRecipe.steps_json.filter((s) => s.enabled).length} steps)`
                                          : ''}
                                      </p>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-1.5 shrink-0">
                                    <button
                                      type="button"
                                      disabled={idx === 0}
                                      onClick={() =>
                                        moveSlugInOrder(group.key, group.items, idx, -1)
                                      }
                                      aria-label={`Move ${item.display_name} up`}
                                      className="p-1.5 rounded-lg border border-[#3D3830]/12 text-[#5C5449] hover:bg-[#F1ECE3] disabled:opacity-30 cursor-pointer"
                                    >
                                      <ArrowUp className="h-3 w-3" />
                                    </button>
                                    <button
                                      type="button"
                                      disabled={idx === group.items.length - 1}
                                      onClick={() =>
                                        moveSlugInOrder(group.key, group.items, idx, 1)
                                      }
                                      aria-label={`Move ${item.display_name} down`}
                                      className="p-1.5 rounded-lg border border-[#3D3830]/12 text-[#5C5449] hover:bg-[#F1ECE3] disabled:opacity-30 cursor-pointer"
                                    >
                                      <ArrowDown className="h-3 w-3" />
                                    </button>
                                    <button
                                      type="button"
                                      disabled={togglingPromptId === item.id}
                                      onClick={() => void handleTogglePromptActive(item)}
                                      className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                                        item.is_active
                                          ? 'border-[#2D6A4F]/25 bg-[#2D6A4F]/8 text-[#2D6A4F]'
                                          : 'border-[#3D3830]/15 bg-[#F1ECE3] text-[#8B8275]'
                                      }`}
                                    >
                                      {item.is_active ? (
                                        <Eye className="h-3 w-3" />
                                      ) : (
                                        <EyeOff className="h-3 w-3" />
                                      )}
                                      <span>{item.is_active ? 'Visible' : 'Hidden'}</span>
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                  </div>
                </section>
              </div>
            )}

            {/* TAB 3: ADAPTIVE CI & EXECUTION MODE */}
            {sectionTab === 'adaptive_ci' && (
              <div className="space-y-5">
                <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 sm:p-6 space-y-4">
                  <div className="border-b border-[#3D3830]/10 pb-3">
                    <h3 className="font-cc-display text-xl font-medium text-[#3D3830]">
                      Vedic Consultation Execution Mode
                    </h3>
                    <p className="text-xs text-[#8B8275] mt-0.5">
                      Switch safely between Orchestrated Legacy (O01–O12), single-pass Direct CI, and Adaptive CI (specialist cartridges + Jev).
                    </p>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-[#3D3830]">
                        Execution Path
                      </label>
                      <CustomSelect
                        value={config.vedic_execution_mode || 'legacy_o01_o12'}
                        onChange={(val) =>
                          setConfig({
                            ...config,
                            vedic_execution_mode:
                              val === 'direct_ci' || val === 'adaptive_ci'
                                ? val
                                : 'legacy_o01_o12',
                          })
                        }
                        ariaLabel="Vedic consultation execution path"
                        surface="canvas"
                        className="w-full"
                        options={[
                          { value: 'direct_ci', label: 'Direct CI (baseline control)' },
                          {
                            value: 'adaptive_ci',
                            label: 'Adaptive CI (specialist cartridges + Jev)',
                          },
                          {
                            value: 'legacy_o01_o12',
                            label: 'Orchestrated Legacy (O01–O12)',
                          },
                        ]}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-[#3D3830]">
                        Direct CI Representation
                      </label>
                      <CustomSelect
                        value={config.direct_ci_default_representation || 'micro'}
                        onChange={(val) =>
                          setConfig({
                            ...config,
                            direct_ci_default_representation:
                              val === 'domain' || val === 'full' ? val : 'micro',
                          })
                        }
                        ariaLabel="Default CI representation"
                        surface="canvas"
                        className="w-full"
                        options={[
                          { value: 'micro', label: 'Micro CI (Default fast baseline)' },
                          { value: 'domain', label: 'Domain CI (On-demand from Dedup)' },
                          { value: 'full', label: 'Full CI (Comprehensive sheet)' },
                        ]}
                      />
                    </div>

                    <div className="space-y-1.5 sm:col-span-2">
                      <label className="block text-xs font-bold text-[#3D3830]">
                        Direct CI Master Prompt <span className="font-mono font-normal text-[#8B8275]">(master_prompts · vedic_astrologer)</span>
                      </label>
                      <CustomSelect
                        value={config.direct_ci_master_prompt_slug || ''}
                        onChange={(val) =>
                          setConfig({
                            ...config,
                            direct_ci_master_prompt_slug: val,
                          })
                        }
                        ariaLabel="Direct CI Master Prompt"
                        surface="canvas"
                        className="w-full"
                        options={[
                          { value: '', label: '— Select saved Master Prompt —' },
                          ...masterPrompts.map((mp) => ({
                            value: mp.slug,
                            label: `${mp.display_name} (${mp.slug}${mp.category ? ` · ${mp.category}` : ''} · v${mp.version} · ${mp.char_count} chars${mp.is_active ? '' : ' · inactive'})`,
                          })),
                        ]}
                      />
                    </div>

                    <label className="flex items-start gap-2.5 text-xs text-[#5C5449] cursor-pointer rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2] p-3">
                      <input
                        type="checkbox"
                        checked={config.direct_ci_strict_no_legacy_fallback !== false}
                        onChange={(e) =>
                          setConfig({
                            ...config,
                            direct_ci_strict_no_legacy_fallback: e.target.checked,
                          })
                        }
                        className="mt-0.5 accent-[#4A453D]"
                      />
                      <span>
                        <strong className="font-bold text-[#3D3830]">Strict no legacy fallback</strong>{' '}
                        — Block (0 credits) if Master Prompt or Migration 044 CI is unavailable rather than substituting legacy slices.
                      </span>
                    </label>

                    <label className="flex items-start gap-2.5 text-xs text-[#5C5449] cursor-pointer rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2] p-3">
                      <input
                        type="checkbox"
                        checked={config.direct_ci_allow_domain_escalation !== false}
                        onChange={(e) =>
                          setConfig({
                            ...config,
                            direct_ci_allow_domain_escalation: e.target.checked,
                          })
                        }
                        className="mt-0.5 accent-[#4A453D]"
                      />
                      <span>
                        <strong className="font-bold text-[#3D3830]">Allow Domain / Full escalation</strong>{' '}
                        — Render Domain CI or Full CI on demand for deep audits or targeted probes.
                      </span>
                    </label>
                  </div>
                </section>

                <AdaptiveCiControlsSection
                  value={config.adaptive_ci_config}
                  onChange={(nextAdaptive) =>
                    setConfig({
                      ...config,
                      adaptive_ci_config: nextAdaptive as unknown as Record<string, unknown>,
                    })
                  }
                  masterPrompts={masterPrompts}
                  outputFormatPrompts={outputFormatPrompts}
                  getAccessToken={getAccessToken}
                  activeMode={config.vedic_execution_mode || 'legacy_o01_o12'}
                  selectedGuideSlug={selectedGuide}
                />
              </div>
            )}

            {/* ASTROLOGER SUB-TAB: FEATURES */}
            {sectionTab === 'astrologers' && astrologerSubTab === 'features' && activeGuide && (
              <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-cc-display text-xl font-medium text-[#3D3830]">
                      {activeGuideMeta?.displayName || selectedGuide} — Feature Controls
                    </h3>
                    <p className="text-xs text-[#8B8275] mt-0.5">
                      Toggle composer &amp; reply capabilities specifically for {activeGuideMeta?.displayName || selectedGuide}.
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={resetting}
                    onClick={() => void handleResetGuideScope('features')}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-1.5 text-xs font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Reset Features</span>
                  </button>
                </div>

                <div className="divide-y divide-[#3D3830]/10">
                  {GUIDE_FEATURE_TOGGLES.map((feat) => {
                    const enabled = Boolean(activeGuide.features[feat.key]);
                    return (
                      <div
                        key={feat.key}
                        className="flex items-center justify-between gap-4 py-3 first:pt-1"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[#3D3830]">{feat.label}</p>
                          <p className="text-xs text-[#8B8275] mt-0.5">{feat.description}</p>
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={enabled}
                          aria-label={feat.label}
                          onClick={() =>
                            updateActiveGuide((g) => ({
                              ...g,
                              isCustomized: true,
                              features: {
                                ...g.features,
                                [feat.key]: !enabled,
                              },
                            }))
                          }
                          className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors cursor-pointer ${
                            enabled ? 'bg-[#4A453D]' : 'bg-[#D6CEC0]'
                          }`}
                        >
                          <span
                            className={`h-5 w-5 rounded-full bg-[#FDFBF7] shadow-xs transition-transform ${
                              enabled ? 'translate-x-5' : 'translate-x-0'
                            }`}
                          />
                        </button>
                      </div>
                    );
                  })}

                  {/* Master Suggestions Switch (synced cleanly with Suggestions tab) */}
                  <div className="flex items-center justify-between gap-4 py-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#3D3830]">
                        Enable Suggestions (Followups &amp; Deeper analysis)
                      </p>
                      <p className="text-xs text-[#8B8275] mt-0.5">
                        Master switch for {activeGuideMeta?.displayName || selectedGuide}. When OFF, skips Stage 4 suggestion LLM calls completely and hides suggestion cards.
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={Boolean(activeGuide.suggestions.enabled)}
                      aria-label="Enable Suggestions for guide"
                      onClick={() =>
                        updateActiveGuide((g) => ({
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
                      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors cursor-pointer ${
                        activeGuide.suggestions.enabled ? 'bg-[#4A453D]' : 'bg-[#D6CEC0]'
                      }`}
                    >
                      <span
                        className={`h-5 w-5 rounded-full bg-[#FDFBF7] shadow-xs transition-transform ${
                          activeGuide.suggestions.enabled ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>

                </div>
              </section>
            )}

            {/* ASTROLOGER SUB-TAB: WELCOME & AVATAR */}
            {sectionTab === 'astrologers' && astrologerSubTab === 'welcome' && activeGuide && (
              <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-cc-display text-xl font-medium text-[#3D3830]">
                      {activeGuideMeta?.displayName || selectedGuide} — Welcome &amp; Input Copy
                    </h3>
                    <p className="text-xs text-[#8B8275] mt-0.5">
                      Customize the greeting headline, subtitle, general-ready banner, and composer placeholder shown when {activeGuideMeta?.displayName || selectedGuide} is active.
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={resetting}
                    onClick={() => void handleResetGuideScope('welcome')}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-1.5 text-xs font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Reset Welcome Copy</span>
                  </button>
                </div>

                <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <AstrologerAvatar
                      name={activeGuideMeta?.displayName || selectedGuide}
                      slug={selectedGuide}
                      avatarUrl={activeGuide.avatar_url ?? null}
                      size="lg"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[#3D3830]">
                        Display Picture (DP)
                      </p>
                      <p className="text-[11px] text-[#8B8275] mt-0.5 leading-relaxed">
                        Square 320×320 portrait shown across chat tabs, sidebar, headers, and the astrologer switcher. Falls back to initials if empty.
                      </p>
                      {guideDpError && (
                        <p className="text-[11px] text-[#7A3E36] mt-1">{guideDpError}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 flex-wrap">
                    <input
                      ref={guideDpInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (!file) return;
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
                                if (!ctx) {
                                  reject(new Error('Could not initialize image cropper.'));
                                  return;
                                }
                                const minSide = Math.min(img.width, img.height);
                                const sx = Math.max(0, (img.width - minSide) / 2);
                                const sy = Math.max(0, (img.height - minSide) / 2);
                                ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
                                let encoded = canvas.toDataURL('image/webp', 0.86);
                                if (!encoded.startsWith('data:image/webp')) {
                                  encoded = canvas.toDataURL('image/jpeg', 0.88);
                                }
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
                          updateActiveGuide((g) => ({
                            ...g,
                            isCustomized: true,
                            avatar_url: data.avatar_url,
                          }));
                          setFeedback('Display picture cropped (320×320) and attached — click Save to apply.');
                        } catch (err) {
                          setGuideDpError(err instanceof Error ? err.message : 'Display picture upload failed.');
                        } finally {
                          setUploadingGuideDp(false);
                        }
                      }}
                    />
                    <button
                      type="button"
                      disabled={uploadingGuideDp}
                      onClick={() => guideDpInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#3D3830]/20 bg-[#FDFBF7] px-3 py-1.5 text-xs font-medium text-[#3D3830] hover:bg-[#F1ECE3] disabled:opacity-50 transition-colors cursor-pointer"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      <span>
                        {uploadingGuideDp
                          ? 'Uploading…'
                          : activeGuide.avatar_url
                          ? 'Replace DP'
                          : 'Upload DP'}
                      </span>
                    </button>
                    {activeGuide.avatar_url && (
                      <button
                        type="button"
                        disabled={uploadingGuideDp}
                        onClick={() => {
                          setGuideDpError(null);
                          updateActiveGuide((g) => ({
                            ...g,
                            isCustomized: true,
                            avatar_url: null,
                          }));
                          setFeedback('Display picture cleared — click Save to apply.');
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[#7A3E36]/25 bg-[#FDFBF7] px-3 py-1.5 text-xs font-medium text-[#7A3E36] hover:bg-[#7A3E36]/8 transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Remove</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <label className="block space-y-1.5">
                    <span className="text-xs font-bold text-[#3D3830]">New Chat Headline</span>
                    <input
                      type="text"
                      value={activeGuide.welcome_title}
                      onChange={(e) =>
                        updateActiveGuide((g) => ({
                          ...g,
                          isCustomized: true,
                          welcome_title: e.target.value,
                        }))
                      }
                      placeholder={activeGuideMeta?.defaultWelcomeTitle || "I'm ready"}
                      className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <span className="text-xs font-bold text-[#3D3830]">
                      Optional Subtitle
                    </span>
                    <input
                      type="text"
                      value={activeGuide.welcome_subtitle}
                      onChange={(e) =>
                        updateActiveGuide((g) => ({
                          ...g,
                          isCustomized: true,
                          welcome_subtitle: e.target.value,
                        }))
                      }
                      placeholder={
                        activeGuideMeta?.defaultWelcomeSubtitle || 'Optional calm helper line...'
                      }
                      className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none"
                    />
                  </label>
                </div>

                <label className="block space-y-1.5">
                  <span className="text-xs font-bold text-[#3D3830]">
                    General Chart Ready Message
                  </span>
                  <textarea
                    rows={2}
                    value={activeGuide.general_ready_message}
                    onChange={(e) =>
                      updateActiveGuide((g) => ({
                        ...g,
                        isCustomized: true,
                        general_ready_message: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none resize-y"
                  />
                </label>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <label className="block space-y-1.5">
                    <span className="text-xs font-bold text-[#3D3830]">
                      Composer Placeholder Text
                    </span>
                    <input
                      type="text"
                      value={activeGuide.composer_placeholder}
                      onChange={(e) =>
                        updateActiveGuide((g) => ({
                          ...g,
                          isCustomized: true,
                          composer_placeholder: e.target.value,
                        }))
                      }
                      className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none"
                    />
                  </label>

                  <div className="space-y-1.5">
                    <span className="text-xs font-bold text-[#3D3830]">
                      Default Chat Render Style
                    </span>
                    <CustomSelect
                      value={activeGuide.chat_style || 'structured'}
                      onChange={(val) =>
                        updateActiveGuide((g) => ({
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
                        description: opt.description,
                      }))}
                    />
                    <p className="text-[11px] text-[#8B8275]">
                      {CHAT_STYLE_OPTIONS.find((o) => o.value === (activeGuide.chat_style || 'structured'))
                        ?.description || 'Controls message layout and typography in the chat thread.'}
                    </p>
                  </div>
                </div>
              </section>
            )}

            {/* ASTROLOGER SUB-TAB: MODULAR DRAG-AND-DROP RULES STACK */}
            {sectionTab === 'astrologers' && astrologerSubTab === 'rules' && activeGuide && (
              <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-cc-display text-xl font-medium text-[#3D3830]">
                        {activeGuideMeta?.displayName || selectedGuide} — Modular Rules Stack
                      </h3>
                      <span className="rounded-lg border border-[#3D3830]/12 bg-[#F1ECE3] px-2.5 py-0.5 font-mono text-[11px] tabular-nums text-[#5C5449]">
                        {enabledRulesCount} enabled · {enabledRulesCombinedText.length} chars · ~
                        {approxTokens(enabledRulesCombinedText)} tokens
                      </span>
                    </div>
                    <p className="text-xs text-[#8B8275] mt-0.5 max-w-2xl">
                      Drag cards to reorder priority. All enabled blocks combine automatically as <span className="font-mono">RULE #1, RULE #2...</span> at runtime for this guide. For global Vedic/Western rules across all modes, you can also edit <span className="font-medium text-[#5C5449]">Tier 1 Laws</span> or <span className="font-medium text-[#5C5449]">Format Contracts</span> in the Engine Contracts tab.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openIoModal('rules', 'export')}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-1.5 text-xs font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Export Rules</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openIoModal('rules', 'import')}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-1.5 text-xs font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      <span>Import Rules</span>
                    </button>
                    <button
                      type="button"
                      disabled={resetting}
                      onClick={() => void handleResetGuideScope('rules')}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-1.5 text-xs font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Reset Guide Rules</span>
                    </button>
                  </div>
                </div>

                {/* Add / Import Toolbar */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-3 rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-3">
                  <button
                    type="button"
                    onClick={handleAddCustomRule}
                    className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#4A453D] px-4 py-2 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] transition-colors shrink-0 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add Custom Rule</span>
                  </button>

                  {libraryImportOptions.length > 0 && (
                    <div className="flex-1 min-w-0 flex items-center gap-2">
                      <span className="text-xs text-[#8B8275] shrink-0">Import from Prompt Library:</span>
                      <div className="flex-1 min-w-0">
                        <CustomSelect
                          value=""
                          onChange={(promptId) => handleImportFromLibrary(promptId)}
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
                    <div className="rounded-2xl border border-dashed border-[#3D3830]/20 bg-[#FAF7F2] p-6 text-center text-xs text-[#8B8275]">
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
                              moveModularRule(draggedRuleIdx, idx);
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
                              ? 'border-[#B8965A] bg-[#B8965A]/8'
                              : rule.enabled
                              ? 'border-[#3D3830]/15 bg-[#FAF7F2]'
                              : 'border-[#3D3830]/10 bg-[#F1ECE3]/60 opacity-75'
                          }`}
                        >
                          {/* Collapsible Header */}
                          <div className="flex flex-wrap items-center gap-2 px-3.5 py-2.5">
                            <span
                              title="Drag to reorder"
                              className="cursor-grab text-[#8B8275] hover:text-[#3D3830] shrink-0"
                            >
                              <GripVertical className="h-4 w-4" />
                            </span>

                            <span
                              className={`rounded-md px-2 py-0.5 font-mono text-[11px] tabular-nums shrink-0 ${
                                rule.enabled
                                  ? 'bg-[#3D3830] text-[#FAF7F2]'
                                  : 'bg-[#EAE3D7] text-[#8B8275]'
                              }`}
                            >
                              {rule.enabled ? `#${enabledOrder}` : 'Off'}
                            </span>

                            <button
                              type="button"
                              onClick={() =>
                                setExpandedRuleIds((prev) => ({
                                  ...prev,
                                  [rule.id]: !prev[rule.id],
                                }))
                              }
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
                                updateActiveGuide((g) => ({
                                  ...g,
                                  has_custom_modular_rules: true,
                                  modular_rules: g.modular_rules.map((r) =>
                                    r.id === rule.id ? { ...r, title: e.target.value } : r
                                  ),
                                }))
                              }
                              className="flex-1 min-w-[140px] bg-transparent text-sm font-medium text-[#3D3830] focus:outline-none border-b border-transparent focus:border-[#3D3830]/30 py-0.5"
                            />

                            <span className="font-mono text-[11px] tabular-nums text-[#8B8275] shrink-0">
                              {rule.body.length} chars · ~{approxTokens(rule.body)} tokens
                            </span>

                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => moveModularRule(idx, idx - 1)}
                                aria-label="Move rule up"
                                className="p-1.5 rounded-lg border border-[#3D3830]/12 text-[#5C5449] hover:bg-[#F1ECE3] disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowUp className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === activeGuide.modular_rules.length - 1}
                                onClick={() => moveModularRule(idx, idx + 1)}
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
                                  updateActiveGuide((g) => ({
                                    ...g,
                                    has_custom_modular_rules: true,
                                    modular_rules: g.modular_rules.map((r) =>
                                      r.id === rule.id ? { ...r, enabled: !r.enabled } : r
                                    ),
                                  }))
                                }
                                className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors cursor-pointer mx-1 ${
                                  rule.enabled ? 'bg-[#4A453D]' : 'bg-[#D6CEC0]'
                                }`}
                              >
                                <span
                                  className={`h-4 w-4 rounded-full bg-[#FDFBF7] shadow-xs transition-transform ${
                                    rule.enabled ? 'translate-x-4' : 'translate-x-0'
                                  }`}
                                />
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  updateActiveGuide((g) => ({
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

                          {/* Expandable Editor */}
                          {isExpanded && (
                            <div className="px-4 pb-4 pt-1 border-t border-[#3D3830]/10 space-y-2">
                              {rule.source_slug && (
                                <p className="text-[11px] text-[#8B8275]">
                                  Imported from Prompt Library slug: <span className="font-mono">{rule.source_slug}</span>
                                </p>
                              )}
                              <textarea
                                rows={7}
                                value={rule.body}
                                onChange={(e) =>
                                  updateActiveGuide((g) => ({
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
              </section>
            )}

            {/* TAB 6: CHAT UTILITIES (Discover, Expand, Refine, Suggestions) */}
            {sectionTab === 'chat_utilities' && activeGuide && (
              <div className="space-y-5">
                <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 sm:p-6 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="font-cc-display text-xl font-medium text-[#3D3830]">
                        Chat Utilities — Discover, Expand, Refine &amp; Suggestions
                      </h3>
                      <p className="text-xs text-[#8B8275] mt-0.5 max-w-2xl">
                        Single editing home for composer prompt helpers and post-answer Stage 4 suggestions. Shared helper prompts sync live with <strong>Prompt Library</strong>.
                        <strong> Discover</strong> and <strong>Suggestions</strong> remain cleanly separated pipelines.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 rounded-2xl bg-[#F1ECE3] p-1 w-fit">
                    {(
                      [
                        { key: 'discover' as const, label: 'Discover' },
                        { key: 'expand' as const, label: 'Expand' },
                        { key: 'refine' as const, label: 'Refine' },
                        { key: 'suggestions' as const, label: 'Suggestions (Stage 4)' },
                      ] as const
                    ).map((u) => (
                      <button
                        key={u.key}
                        type="button"
                        onClick={() => setUtilitySection(u.key)}
                        className={`rounded-xl px-3.5 py-1.5 text-xs transition-colors whitespace-nowrap cursor-pointer ${
                          utilitySection === u.key
                            ? 'bg-[#FDFBF7] text-[#3D3830] font-bold shadow-xs'
                            : 'text-[#5C5449] font-semibold hover:text-[#3D3830]'
                        }`}
                      >
                        {u.label}
                      </button>
                    ))}
                  </div>
                </section>

                {/* Shared Helper Prompt Editors: Discover / Expand / Refine */}
                {(utilitySection === 'discover' ||
                  utilitySection === 'expand' ||
                  utilitySection === 'refine') &&
                  (() => {
                    const slug: 'question_generator' | 'prompt_expander' | 'prompt_optimizer' =
                      utilitySection === 'discover'
                        ? 'question_generator'
                        : utilitySection === 'expand'
                        ? 'prompt_expander'
                        : 'prompt_optimizer';
                    const entry = toolPrompts[slug];
                    if (!entry) {
                      return (
                        <div className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-6 text-xs text-[#8B8275]">
                          Loading {utilitySection} prompt template...
                        </div>
                      );
                    }
                    const isCustomized =
                      entry.prompt_body.trim() !== entry.default_prompt_body.trim();
                    return (
                      <div className="space-y-5">
                        <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 sm:p-6 space-y-4">
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <h4 className="font-cc-display text-xl font-medium text-[#3D3830]">
                                  {entry.label} — Shared Default Prompt
                                </h4>
                                <span
                                  className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase ${
                                    isCustomized
                                      ? 'bg-[#B8965A]/15 text-[#3D3830]'
                                      : 'bg-[#F1ECE3] text-[#5C5449]'
                                  }`}
                                >
                                  {isCustomized ? 'Customized' : 'Code Default'}
                                </span>
                              </div>
                              <p className="text-xs text-[#8B8275] mt-0.5">
                                Backward-compatible slug:{' '}
                                <span className="font-mono text-[#3D3830]">{entry.slug}</span> · v
                                {entry.version} · Synced with Prompt Library
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  setToolPrompts((prev) => ({
                                    ...prev,
                                    [slug]: {
                                      ...entry,
                                      prompt_body: entry.default_prompt_body,
                                    },
                                  }))
                                }
                                className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-1.5 text-xs font-semibold text-[#5C5449] hover:text-[#3D3830] cursor-pointer"
                              >
                                <RotateCcw className="h-3.5 w-3.5" />
                                <span>Restore Seed</span>
                              </button>
                              <button
                                type="button"
                                disabled={savingToolSlug === slug}
                                onClick={() => void handleSaveToolPrompt(slug)}
                                className="inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-4 py-1.5 text-xs font-semibold text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-50 cursor-pointer"
                              >
                                <Save className="h-3.5 w-3.5" />
                                <span>
                                  {savingToolSlug === slug
                                    ? 'Saving...'
                                    : `Save Shared ${entry.label}`}
                                </span>
                              </button>
                            </div>
                          </div>

                          <div className="space-y-1.5">
                            <label className="block text-xs font-bold text-[#3D3830]">
                              Shared Prompt Instructions
                            </label>
                            <textarea
                              rows={10}
                              value={entry.prompt_body}
                              onChange={(e) =>
                                setToolPrompts((prev) => ({
                                  ...prev,
                                  [slug]: {
                                    ...entry,
                                    prompt_body: e.target.value,
                                  },
                                }))
                              }
                              className="w-full rounded-2xl border border-[#3D3830]/15 bg-[#FAF7F2] p-4 font-mono text-xs leading-relaxed text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none resize-y"
                            />
                            <p className="text-[11px] text-[#8B8275]">
                              Runs in <span className="font-mono">server/services/geminiOrchestrator.ts</span> (<span className="font-mono">runQuickTool</span>) using the global Utility Model.
                            </p>
                          </div>
                        </section>

                        {utilitySection === 'discover' && (
                          <section className="rounded-3xl border border-[#B8965A]/35 bg-[#FDFBF7] p-5 sm:p-6 space-y-4">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <h4 className="font-cc-display text-xl font-medium text-[#3D3830]">
                                    Discover Override — {activeGuideMeta?.displayName || selectedGuide}
                                  </h4>
                                  <span
                                    className={`rounded border px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                                      activeGuide.discover_prompt_override?.trim()
                                        ? 'border-[#B8965A]/45 bg-[#B8965A]/15 text-[#3D3830]'
                                        : 'border-[#3D3830]/12 bg-[#F1ECE3] text-[#5C5449]'
                                    }`}
                                  >
                                    {activeGuide.discover_prompt_override?.trim()
                                      ? 'Override Active'
                                      : 'Inherited from Shared'}
                                  </span>
                                </div>
                                <p className="text-xs text-[#8B8275] mt-0.5">
                                  Optional per-astrologer or Companion override stored in <span className="font-mono">per_guide_chatbot_config</span>. Leave blank to inherit the Shared Discover Prompt above.
                                </p>
                              </div>
                              <button
                                type="button"
                                disabled={resetting || !activeGuide.discover_prompt_override?.trim()}
                                onClick={() => void handleResetGuideScope('discover')}
                                className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-1.5 text-xs font-semibold text-[#5C5449] hover:text-[#3D3830] disabled:opacity-40 cursor-pointer"
                              >
                                <RotateCcw className="h-3.5 w-3.5" />
                                <span>Clear Override</span>
                              </button>
                            </div>

                            <div className="space-y-1.5">
                              <label className="block text-xs font-bold text-[#3D3830]">
                                Custom Discover Prompt for {activeGuideMeta?.displayName || selectedGuide}
                              </label>
                              <textarea
                                rows={7}
                                value={activeGuide.discover_prompt_override || ''}
                                onChange={(e) =>
                                  updateActiveGuide((g) => ({
                                    ...g,
                                    isCustomized: true,
                                    discover_prompt_override: e.target.value,
                                  }))
                                }
                                placeholder="Leave blank to inherit Shared Discover Prompt..."
                                className="w-full rounded-2xl border border-[#3D3830]/15 bg-[#FAF7F2] p-4 font-mono text-xs leading-relaxed text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none resize-y"
                              />
                              <p className="text-[11px] text-[#8B8275]">
                                Click top-right <strong>Save Changes</strong> to persist per-guide Discover overrides. Future astrologers and Companions can opt in here without code changes.
                              </p>
                            </div>
                          </section>
                        )}
                      </div>
                    );
                  })()}

                {/* Post-Answer Suggestions (Stage 4) */}
                {utilitySection === 'suggestions' && (
              <div className="space-y-5">
                {engineDefaults && (
                  <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 sm:p-6 space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h4 className="font-cc-display text-xl font-medium text-[#3D3830]">
                          Shared Stage 4 Suggestions Templates
                        </h4>
                        <p className="text-xs text-[#8B8275] mt-0.5">
                          Independently executed after replies in <span className="font-mono">server/services/suggestionEngine.ts</span>. Separate from Discover.
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={savingEngine}
                        onClick={() => void handleSaveEnginePromptsOnly()}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-4 py-1.5 text-xs font-semibold text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-50 cursor-pointer"
                      >
                        <Save className="h-3.5 w-3.5" />
                        <span>{savingEngine ? 'Saving...' : 'Save Templates'}</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 gap-4">
                      {(
                        [
                          {
                            key: 'stage4_aligned_suggestions_prompt' as const,
                            label: 'Vedic Stage 4 Aligned Suggestions Prompt',
                            rows: 6,
                          },
                          {
                            key: 'stage4_fast_more_suggestions_prompt' as const,
                            label: 'Vedic Stage 4 "Load More" Suggestions Prompt',
                            rows: 4,
                          },
                          {
                            key: 'western_stage4_aligned_suggestions_prompt' as const,
                            label: 'Western Stage 4 Aligned Suggestions Prompt',
                            rows: 6,
                          },
                          {
                            key: 'western_stage4_fast_more_suggestions_prompt' as const,
                            label: 'Western Stage 4 "Load More" Suggestions Prompt',
                            rows: 4,
                          },
                        ] as const
                      ).map((tpl) => {
                        const val = engineOverrides[tpl.key] ?? engineDefaults[tpl.key];
                        const isCustom =
                          typeof engineOverrides[tpl.key] === 'string' &&
                          engineOverrides[tpl.key]!.trim() !== engineDefaults[tpl.key].trim();
                        return (
                          <div key={tpl.key} className="space-y-1.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <label className="text-xs font-bold text-[#3D3830] flex items-center gap-2">
                                <span>{tpl.label}</span>
                                <span
                                  className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                                    isCustom
                                      ? 'bg-[#B8965A]/15 text-[#3D3830]'
                                      : 'bg-[#F1ECE3] text-[#5C5449]'
                                  }`}
                                >
                                  {isCustom ? 'Customized' : 'Default'}
                                </span>
                              </label>
                              {isCustom && (
                                <button
                                  type="button"
                                  disabled={savingEngine}
                                  onClick={() => void handleResetEngineKey(tpl.key)}
                                  className="text-[11px] font-semibold text-[#7A3E36] hover:underline cursor-pointer"
                                >
                                  Reset to Default
                                </button>
                              )}
                            </div>
                            <textarea
                              rows={tpl.rows}
                              value={val}
                              onChange={(e) =>
                                setEngineOverrides((prev) => ({
                                  ...prev,
                                  [tpl.key]: e.target.value,
                                }))
                              }
                              className="w-full rounded-2xl border border-[#3D3830]/15 bg-[#FAF7F2] p-3.5 font-mono text-xs leading-relaxed text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none resize-y"
                            />
                          </div>
                        );
                      })}
                    </div>
                  </section>
                )}

                <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 sm:p-6 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="font-cc-display text-xl font-medium text-[#3D3830]">
                        {activeGuideMeta?.displayName || selectedGuide} — Suggestions Controls
                      </h3>
                      <p className="text-xs text-[#8B8275] mt-0.5">
                        Enable or disable Followup &amp; Deeper analysis suggestions for this specific guide and customize generation rules.
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={resetting}
                      onClick={() => void handleResetGuideScope('suggestions')}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-1.5 text-xs font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Reset Suggestions</span>
                    </button>
                  </div>

                  {/* Master Enable Suggestions Switch */}
                  <div
                    className={`flex items-center justify-between gap-4 rounded-2xl border p-4 ${
                      activeGuide.suggestions.enabled
                        ? 'border-[#2D6A4F]/25 bg-[#2D6A4F]/6'
                        : 'border-[#7A3E36]/20 bg-[#7A3E36]/6'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#3D3830]">
                        Enable Suggestions for {activeGuideMeta?.displayName || selectedGuide}
                      </p>
                      <p className="text-xs text-[#5C5449] mt-0.5">
                        {activeGuide.suggestions.enabled
                          ? 'Active — runs Stage 4 suggestion generation and shows Option A cards beneath replies.'
                          : 'Disabled — completely skips Stage 4 OpenRouter calls (zero suggestion token spend) and hides suggestion cards in Chat.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={activeGuide.suggestions.enabled}
                      aria-label="Enable suggestions master switch"
                      onClick={() =>
                        updateActiveGuide((g) => ({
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
                      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors cursor-pointer ${
                        activeGuide.suggestions.enabled ? 'bg-[#4A453D]' : 'bg-[#D6CEC0]'
                      }`}
                    >
                      <span
                        className={`h-5 w-5 rounded-full bg-[#FDFBF7] shadow-xs transition-transform ${
                          activeGuide.suggestions.enabled ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="divide-y divide-[#3D3830]/10">
                    {(
                      [
                        {
                          key: 'followups_enabled' as const,
                          label: 'Enable Followup column',
                          description:
                            'Generates natural, everyday next questions tailored to the user’s reading.',
                        },
                        {
                          key: 'deeper_analysis_enabled' as const,
                          label: 'Enable Deeper analysis column',
                          description:
                            'Generates Grandmaster multi-system analytical lenses with hidden technical directives.',
                        },
                        {
                          key: 'default_expanded' as const,
                          label: 'Expand suggestions by default',
                          description:
                            'Default expanded state for new replies (members can still toggle in Chat Settings).',
                        },
                      ] as const
                    ).map((toggle) => {
                      const enabled = Boolean(activeGuide.suggestions[toggle.key]);
                      return (
                        <div
                          key={toggle.key}
                          className="flex items-center justify-between gap-4 py-3 first:pt-1 last:pb-0"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-[#3D3830]">{toggle.label}</p>
                            <p className="text-xs text-[#8B8275] mt-0.5">{toggle.description}</p>
                          </div>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={enabled}
                            aria-label={toggle.label}
                            onClick={() =>
                              updateActiveGuide((g) => ({
                                ...g,
                                isCustomized: true,
                                suggestions: {
                                  ...g.suggestions,
                                  [toggle.key]: !enabled,
                                },
                              }))
                            }
                            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors cursor-pointer ${
                              enabled ? 'bg-[#4A453D]' : 'bg-[#D6CEC0]'
                            }`}
                          >
                            <span
                              className={`h-5 w-5 rounded-full bg-[#FDFBF7] shadow-xs transition-transform ${
                                enabled ? 'translate-x-5' : 'translate-x-0'
                              }`}
                            />
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#3D3830]/10">
                    <div className="space-y-1.5">
                      <span className="text-xs font-bold text-[#3D3830]">
                        Max Followups per reply
                      </span>
                      <CustomSelect
                        value={String(activeGuide.suggestions.max_followups)}
                        onChange={(val) =>
                          updateActiveGuide((g) => ({
                            ...g,
                            isCustomized: true,
                            suggestions: {
                              ...g.suggestions,
                              max_followups: Number(val) || 4,
                            },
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
                        Max Deeper analysis items per reply
                      </span>
                      <CustomSelect
                        value={String(activeGuide.suggestions.max_deeper_analysis)}
                        onChange={(val) =>
                          updateActiveGuide((g) => ({
                            ...g,
                            isCustomized: true,
                            suggestions: {
                              ...g.suggestions,
                              max_deeper_analysis: Number(val) || 4,
                            },
                          }))
                        }
                        ariaLabel="Maximum deeper analysis suggestions per reply"
                        surface="canvas"
                        className="w-full"
                        options={SUGGESTION_COUNT_OPTIONS}
                      />
                    </div>
                  </div>
                </section>

                <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 sm:p-6 space-y-4">
                  <h4 className="font-cc-display text-lg font-medium text-[#3D3830]">
                    Followups Generation Rules ({activeGuideMeta?.displayName || selectedGuide})
                  </h4>
                  <textarea
                    rows={7}
                    value={activeGuide.suggestions.followups_rules}
                    onChange={(e) =>
                      updateActiveGuide((g) => ({
                        ...g,
                        isCustomized: true,
                        suggestions: {
                          ...g.suggestions,
                          followups_rules: e.target.value,
                        },
                      }))
                    }
                    className="w-full rounded-2xl border border-[#3D3830]/15 bg-[#FAF7F2] p-4 font-mono text-xs leading-relaxed text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none resize-y"
                  />
                  <div className="flex justify-end text-xs font-mono tabular-nums text-[#8B8275]">
                    {activeGuide.suggestions.followups_rules.length} / 4000 chars
                  </div>
                </section>

                <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 sm:p-6 space-y-4">
                  <h4 className="font-cc-display text-lg font-medium text-[#3D3830]">
                    Deeper Analysis Grandmaster Rules ({activeGuideMeta?.displayName || selectedGuide})
                  </h4>
                  <textarea
                    rows={9}
                    value={activeGuide.suggestions.deeper_analysis_rules}
                    onChange={(e) =>
                      updateActiveGuide((g) => ({
                        ...g,
                        isCustomized: true,
                        suggestions: {
                          ...g.suggestions,
                          deeper_analysis_rules: e.target.value,
                        },
                      }))
                    }
                    className="w-full rounded-2xl border border-[#3D3830]/15 bg-[#FAF7F2] p-4 font-mono text-xs leading-relaxed text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none resize-y"
                  />
                  <div className="flex justify-end text-xs font-mono tabular-nums text-[#8B8275]">
                    {activeGuide.suggestions.deeper_analysis_rules.length} / 5000 chars
                  </div>
                </section>
              </div>
                )}
              </div>
            )}

            {/* TAB 5: PROMPT LIBRARY + ENGINE PROMPTS & CANONICAL PLAYBOOKS */}
            {sectionTab === 'prompt_library' && (
              <div className="rounded-3xl border border-[#B8965A]/35 bg-[#FDFBF7] p-5 flex flex-wrap items-center justify-between gap-3 mb-5">
                <div>
                  <p className="text-sm font-bold text-[#3D3830]">
                    Master Prompts, Cartridges, Output Formats &amp; Tool Prompts
                  </p>
                  <p className="text-xs text-[#8B8275] mt-0.5">
                    Edit standalone prompt records in the full <strong>Prompt Library</strong>. Stage 4 Suggestions prompts live under <strong>Chat Utilities</strong> to avoid duplicate editors.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSectionTab('chat_utilities')}
                    className="rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-1.5 text-xs font-semibold text-[#3D3830] hover:bg-[#EAE3D7]/60 cursor-pointer"
                  >
                    Chat Utilities
                  </button>
                  {onNavigateAdminSection && (
                    <button
                      type="button"
                      onClick={() => onNavigateAdminSection('/app/admin/prompts')}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-4 py-1.5 text-xs font-semibold text-[#FAF7F2] hover:bg-[#38342E] cursor-pointer"
                    >
                      <span>Open Prompt Library</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            )}
            {sectionTab === 'prompt_library' && engineDefaults && (
              <div className="space-y-6">
                <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 sm:p-6 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="font-cc-display text-xl font-medium text-[#3D3830]">
                        Underlying Engine Prompts, Laws &amp; Contracts
                      </h3>
                      <p className="text-xs text-[#8B8275] mt-0.5 max-w-2xl">
                        Every hardcoded prompt across the Council, Vedic &amp; Western Tropical Stages 1–4, Deep Audit, Companion, and Clarity engines is editable here with instant code-default fallback.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="inline-flex flex-wrap items-center rounded-xl bg-[#F1ECE3] p-1">
                        <button
                          type="button"
                          onClick={() => setEngineTraditionTab('vedic')}
                          className={`rounded-lg px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                            engineTraditionTab === 'vedic'
                              ? 'bg-[#FDFBF7] text-[#3D3830] shadow-xs'
                              : 'text-[#5C5449] hover:text-[#3D3830]'
                          }`}
                        >
                          Vedic &amp; Shared Engine
                        </button>
                        <button
                          type="button"
                          onClick={() => setEngineTraditionTab('western')}
                          className={`rounded-lg px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                            engineTraditionTab === 'western'
                              ? 'bg-[#FDFBF7] text-[#3D3830] shadow-xs'
                              : 'text-[#5C5449] hover:text-[#3D3830]'
                          }`}
                        >
                          Western Tropical Engine
                        </button>
                        <button
                          type="button"
                          onClick={() => setEngineTraditionTab('birth_chart')}
                          className={`rounded-lg px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                            engineTraditionTab === 'birth_chart'
                              ? 'bg-[#FDFBF7] text-[#3D3830] shadow-xs'
                              : 'text-[#5C5449] hover:text-[#3D3830]'
                          }`}
                        >
                          Birth Chart Compiler
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          openIoModal(
                            engineTraditionTab === 'birth_chart' ? 'birth_chart' : 'engine',
                            'export'
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-1.5 text-xs font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Export JSON</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          openIoModal(
                            engineTraditionTab === 'birth_chart' ? 'birth_chart' : 'engine',
                            'import'
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-1.5 text-xs font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer"
                      >
                        <Upload className="h-3.5 w-3.5" />
                        <span>Import JSON</span>
                      </button>
                      {engineTraditionTab !== 'birth_chart' && (
                        <>
                          <button
                            type="button"
                            disabled={savingEngine}
                            onClick={() => void handleResetEngineKey('all')}
                            className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-1.5 text-xs font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            <span>Reset All Engine Defaults</span>
                          </button>
                          <button
                            type="button"
                            disabled={savingEngine}
                            onClick={() => void handleSaveEnginePromptsOnly()}
                            className="inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-4 py-1.5 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-50 transition-colors cursor-pointer"
                          >
                            <Save className="h-3.5 w-3.5" />
                            <span>{savingEngine ? 'Saving...' : 'Save Engine Prompts'}</span>
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {engineTraditionTab === 'birth_chart' ? (
                    <AdminBirthChartCompiler
                      getAccessToken={getAccessToken}
                      modelOptions={modelOptions}
                      compact
                      onSaved={() => {
                        void loadChatbotSettings();
                        onPromptsChanged?.();
                      }}
                    />
                  ) : (
                    <>
                  {/* Scalar Engine Prompt Accordions */}
                  <div className="space-y-2.5">
                    {(engineTraditionTab === 'western'
                      ? WESTERN_ENGINE_SCALAR_FIELDS
                      : ENGINE_SCALAR_FIELDS
                    ).map((field) => {
                      const overrideVal = engineOverrides[field.key];
                      const isCustomized = Boolean(
                        typeof overrideVal === 'string' &&
                          overrideVal.trim() &&
                          overrideVal.trim() !== engineDefaults[field.key].trim()
                      );
                      const currentVal = overrideVal ?? engineDefaults[field.key];
                      const isOpen = Boolean(expandedEngineSection[field.key]);

                      return (
                        <div
                          key={field.key}
                          className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] overflow-hidden"
                        >
                          <div
                            onClick={() =>
                              setExpandedEngineSection((prev) => ({
                                ...prev,
                                [field.key]: !prev[field.key],
                              }))
                            }
                            className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 cursor-pointer hover:bg-[#F1ECE3]/55 transition-colors"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              {isOpen ? (
                                <ChevronDown className="h-4 w-4 text-[#5C5449] shrink-0" />
                              ) : (
                                <ChevronRight className="h-4 w-4 text-[#5C5449] shrink-0" />
                              )}
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-sm font-medium text-[#3D3830]">
                                    {field.title}
                                  </span>
                                  <span
                                    className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${
                                      isCustomized
                                        ? 'bg-[#B8965A]/20 text-[#3D3830]'
                                        : 'bg-[#EAE3D7] text-[#8B8275]'
                                    }`}
                                  >
                                    {isCustomized ? 'Customized' : 'Code Default'}
                                  </span>
                                </div>
                                <p className="text-[11px] text-[#8B8275] truncate">
                                  {field.subtitle}
                                </p>
                              </div>
                            </div>

                            <span className="font-mono text-[11px] tabular-nums text-[#8B8275] shrink-0">
                              {currentVal.length} chars · ~{approxTokens(currentVal)} tokens
                            </span>
                          </div>

                          {isOpen && (
                            <div className="px-4 pb-4 pt-2 border-t border-[#3D3830]/10 space-y-2.5">
                              <textarea
                                rows={field.rows}
                                value={currentVal}
                                onChange={(e) =>
                                  setEngineOverrides((prev) => ({
                                    ...prev,
                                    [field.key]: e.target.value,
                                  }))
                                }
                                className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] p-3.5 font-mono text-xs leading-relaxed text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none resize-y"
                              />
                              <div className="flex items-center justify-between">
                                <span className="font-mono text-[11px] text-[#8B8275]">
                                  key: {field.key}
                                </span>
                                <button
                                  type="button"
                                  disabled={savingEngine || !isCustomized}
                                  onClick={() => void handleResetEngineKey(field.key)}
                                  className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1 text-[11px] font-medium text-[#5C5449] hover:text-[#3D3830] disabled:opacity-40 cursor-pointer"
                                >
                                  <RotateCcw className="h-3 w-3" />
                                  <span>Reset to Code Default</span>
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}

                    {/* Nested Record Groups: Intent Contracts, Fluency Instructions, Format Contracts, Deep Audit Lenses */}
                    {(engineTraditionTab === 'western'
                      ? ([
                          {
                            key: 'western_intent_output_contracts' as const,
                            title: '5 Western Intent Output Contracts',
                            subtitle:
                              'CONVERSATIONAL, SOFT_HORIZON, HARD_DECISION, TIMING, and PEER_AUDIT structural contracts for Western readings.',
                          },
                          {
                            key: 'western_fluency_instructions' as const,
                            title: '6 Western Fluency Ladder Instructions',
                            subtitle:
                              'Simple/Detailed x Beginner/Guided Bridge/Practitioner calibration directives for Tropical astrology.',
                          },
                          {
                            key: 'western_format_contracts' as const,
                            title: '3 Western Response Format Contracts',
                            subtitle: 'dual_view, short, and detailed Western Observatory cards/tables formatting.',
                          },
                          {
                            key: 'western_deep_audit_lenses' as const,
                            title: '4 Western Deep Audit Lenses',
                            subtitle:
                              'hellenistic_sect_dignity, modern_psychological_aspects, multi_clock_western_timing, and contrarian_auditor personas.',
                          },
                        ] as const)
                      : ([
                          {
                            key: 'intent_output_contracts' as const,
                            title: '5 Intent Output Contracts',
                            subtitle:
                              'CONVERSATIONAL, SOFT_HORIZON, HARD_DECISION, TIMING, and PEER_AUDIT structural contracts.',
                          },
                          {
                            key: 'fluency_instructions' as const,
                            title: '6 Fluency Ladder Instructions',
                            subtitle:
                              'Simple/Detailed x Beginner/Guided Bridge/Practitioner calibration directives.',
                          },
                          {
                            key: 'format_contracts' as const,
                            title: '3 Response Format Contracts',
                            subtitle: 'dual_view, short, and detailed Observatory cards/tables formatting.',
                          },
                          {
                            key: 'deep_audit_lenses' as const,
                            title: '4 Deep Council Audit Lenses',
                            subtitle:
                              'parashari_divisional, kp_nadi, multi_clock_timing, and contrarian_auditor personas.',
                          },
                        ] as const)
                    ).map((group) => {
                      const defaultsMap = engineDefaults[group.key] || {};
                      const overridesMap = engineOverrides[group.key] || {};
                      const subKeys = Object.keys(defaultsMap);
                      const customCount = subKeys.filter(
                        (sk) =>
                          overridesMap[sk] &&
                          overridesMap[sk].trim() !== defaultsMap[sk].trim()
                      ).length;
                      const isOpen = Boolean(expandedEngineSection[group.key]);

                      return (
                        <div
                          key={group.key}
                          className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] overflow-hidden"
                        >
                          <div
                            onClick={() =>
                              setExpandedEngineSection((prev) => ({
                                ...prev,
                                [group.key]: !prev[group.key],
                              }))
                            }
                            className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 cursor-pointer hover:bg-[#F1ECE3]/55 transition-colors"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              {isOpen ? (
                                <ChevronDown className="h-4 w-4 text-[#5C5449] shrink-0" />
                              ) : (
                                <ChevronRight className="h-4 w-4 text-[#5C5449] shrink-0" />
                              )}
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-sm font-medium text-[#3D3830]">
                                    {group.title}
                                  </span>
                                  <span
                                    className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${
                                      customCount > 0
                                        ? 'bg-[#B8965A]/20 text-[#3D3830]'
                                        : 'bg-[#EAE3D7] text-[#8B8275]'
                                    }`}
                                  >
                                    {customCount > 0 ? `${customCount} Customized` : 'Code Default'}
                                  </span>
                                </div>
                                <p className="text-[11px] text-[#8B8275] truncate">
                                  {group.subtitle}
                                </p>
                              </div>
                            </div>
                            <span className="font-mono text-[11px] tabular-nums text-[#8B8275]">
                              {subKeys.length} blocks
                            </span>
                          </div>

                          {isOpen && (
                            <div className="px-4 pb-4 pt-3 border-t border-[#3D3830]/10 space-y-4">
                              {subKeys.map((sk) => {
                                const val = overridesMap[sk] ?? defaultsMap[sk];
                                const skCustom = Boolean(
                                  overridesMap[sk] &&
                                    overridesMap[sk].trim() !== defaultsMap[sk].trim()
                                );
                                return (
                                  <div key={sk} className="space-y-1.5">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                      <div className="flex items-center gap-2">
                                        <span className="font-mono text-xs font-medium text-[#3D3830]">
                                          {sk}
                                        </span>
                                        <span
                                          className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                                            skCustom
                                              ? 'bg-[#B8965A]/20 text-[#3D3830]'
                                              : 'bg-[#EAE3D7] text-[#8B8275]'
                                          }`}
                                        >
                                          {skCustom ? 'Customized' : 'Code Default'}
                                        </span>
                                      </div>
                                      <div className="flex items-center gap-2">
                                        <span className="font-mono text-[11px] tabular-nums text-[#8B8275]">
                                          {val.length} chars · ~{approxTokens(val)} tokens
                                        </span>
                                        {skCustom && (
                                          <button
                                            type="button"
                                            disabled={savingEngine}
                                            onClick={() => void handleResetEngineKey(group.key, sk)}
                                            className="text-[11px] text-[#7A3E36] hover:underline cursor-pointer"
                                          >
                                            Reset
                                          </button>
                                        )}
                                      </div>
                                    </div>
                                    <textarea
                                      rows={4}
                                      value={val}
                                      onChange={(e) =>
                                        setEngineOverrides((prev) => ({
                                          ...prev,
                                          [group.key]: {
                                            ...(prev[group.key] || {}),
                                            [sk]: e.target.value,
                                          },
                                        }))
                                      }
                                      className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] p-3 font-mono text-xs leading-relaxed text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none resize-y"
                                    />
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                    </>
                  )}
                </section>

                {/* Canonical Playbooks Viewer & Override Editor */}
                <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 sm:p-6 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="font-cc-display text-xl font-medium text-[#3D3830]">
                        Canonical Playbooks ({canonicalPlaybooks.length}) &amp; Per-Playbook Overrides
                      </h3>
                      <p className="text-xs text-[#8B8275] mt-0.5">
                        Inspect every Vedic routing playbook, bound formula cartridges, required Vargas, or add custom domain instructions &amp; timing overrides.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs tabular-nums text-[#8B8275] mr-1">
                        {Object.keys(playbookOverrides).length} customized
                      </span>
                      <button
                        type="button"
                        onClick={() => openIoModal('playbooks', 'export')}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-1.5 text-xs font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Export Playbooks</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openIoModal('playbooks', 'import')}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-1.5 text-xs font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer"
                      >
                        <Upload className="h-3.5 w-3.5" />
                        <span>Import Playbooks</span>
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3">
                    <div className="relative flex-1">
                      <Search className="h-3.5 w-3.5 text-[#8B8275] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={playbookSearch}
                        onChange={(e) => setPlaybookSearch(e.target.value)}
                        placeholder="Search by ID (MAR_01, CAR_02), question title, or formula slug..."
                        className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] pl-9 pr-3.5 py-2 text-xs text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none"
                      />
                    </div>
                    <div className="w-full sm:w-56">
                      <CustomSelect
                        value={playbookDomainFilter}
                        onChange={setPlaybookDomainFilter}
                        ariaLabel="Filter playbooks by domain"
                        surface="canvas"
                        size="sm"
                        className="w-full"
                        options={playbookDomains}
                      />
                    </div>
                  </div>

                  <div className="max-h-[540px] overflow-y-auto space-y-2 pr-1">
                    {filteredPlaybooks.map((pb) => {
                      const ov = playbookOverrides[pb.id];
                      const isExpanded = expandedPlaybookId === pb.id;
                      const effectiveTiming =
                        ov?.requiresTimingStack !== undefined
                          ? ov.requiresTimingStack
                          : pb.requiresTimingStack;
                      const effectiveFormulas =
                        ov?.formulaSlugs && ov.formulaSlugs.length > 0
                          ? ov.formulaSlugs
                          : pb.formulaSlugs;

                      return (
                        <div
                          key={pb.id}
                          className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] overflow-hidden"
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedPlaybookId((prev) => (prev === pb.id ? null : pb.id))
                            }
                            className="w-full flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-left hover:bg-[#F1ECE3]/55 transition-colors cursor-pointer"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="font-mono text-xs font-semibold text-[#3D3830] shrink-0">
                                {pb.id}
                              </span>
                              <span className="rounded bg-[#EAE3D7] px-1.5 py-0.5 text-[10px] font-medium text-[#5C5449] uppercase shrink-0">
                                {pb.domain}
                              </span>
                              {ov && (
                                <span className="rounded bg-[#B8965A]/20 px-1.5 py-0.5 text-[10px] font-medium text-[#3D3830] shrink-0">
                                  Customized
                                </span>
                              )}
                              <span className="text-xs text-[#3D3830] truncate">{pb.title}</span>
                            </div>
                            <span className="font-mono text-[11px] text-[#8B8275] shrink-0">
                              {pb.defaultIntent} · {pb.requiredVargas.join('/')}
                            </span>
                          </button>

                          {isExpanded && (
                            <div className="px-4 pb-4 pt-3 border-t border-[#3D3830]/10 space-y-3 bg-[#FDFBF7]">
                              <div className="flex flex-wrap gap-3 text-[11px] text-[#5C5449]">
                                <span>
                                  Houses: <strong className="font-mono">{pb.requiredHouses.join(', ')}</strong>
                                </span>
                                <span>
                                  Vargas: <strong className="font-mono">{pb.requiredVargas.join(', ')}</strong>
                                </span>
                                <span>
                                  Intent: <strong className="font-mono">{pb.defaultIntent}</strong>
                                </span>
                              </div>

                              <div className="flex items-center justify-between gap-3">
                                <span className="text-xs font-medium text-[#3D3830]">
                                  Requires Multi-Clock Timing Stack (Dasha + Gochar)
                                </span>
                                <button
                                  type="button"
                                  role="switch"
                                  aria-checked={effectiveTiming}
                                  onClick={() =>
                                    setPlaybookOverrides((prev) => ({
                                      ...prev,
                                      [pb.id]: {
                                        ...(prev[pb.id] || {}),
                                        requiresTimingStack: !effectiveTiming,
                                      },
                                    }))
                                  }
                                  className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors cursor-pointer ${
                                    effectiveTiming ? 'bg-[#4A453D]' : 'bg-[#D6CEC0]'
                                  }`}
                                >
                                  <span
                                    className={`h-4 w-4 rounded-full bg-[#FDFBF7] shadow-xs transition-transform ${
                                      effectiveTiming ? 'translate-x-4' : 'translate-x-0'
                                    }`}
                                  />
                                </button>
                              </div>

                              <label className="block space-y-1">
                                <span className="text-xs font-bold text-[#3D3830]">
                                  Formula Cartridge Slugs (comma-separated)
                                </span>
                                <input
                                  type="text"
                                  value={effectiveFormulas.join(', ')}
                                  onChange={(e) =>
                                    setPlaybookOverrides((prev) => ({
                                      ...prev,
                                      [pb.id]: {
                                        ...(prev[pb.id] || {}),
                                        formulaSlugs: e.target.value
                                          .split(',')
                                          .map((s) => s.trim())
                                          .filter(Boolean),
                                      },
                                    }))
                                  }
                                  className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 font-mono text-xs text-[#3D3830] focus:outline-none"
                                />
                              </label>

                              <label className="block space-y-1">
                                <span className="text-xs font-bold text-[#3D3830]">
                                  Playbook-Specific Override Guidance (injected when routed to {pb.id})
                                </span>
                                <textarea
                                  rows={3}
                                  value={ov?.customInstructions || ''}
                                  onChange={(e) =>
                                    setPlaybookOverrides((prev) => ({
                                      ...prev,
                                      [pb.id]: {
                                        ...(prev[pb.id] || {}),
                                        customInstructions: e.target.value,
                                      },
                                    }))
                                  }
                                  placeholder="Optional domain nuances or constraints specific to this question playbook..."
                                  className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] p-3 font-mono text-xs text-[#3D3830] focus:outline-none resize-y"
                                />
                              </label>

                              <div className="flex items-center justify-end gap-2">
                                {ov && (
                                  <button
                                    type="button"
                                    disabled={savingPlaybookId === pb.id}
                                    onClick={() => void handleResetPlaybookOverride(pb.id)}
                                    className="inline-flex items-center gap-1 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-1.5 text-xs font-medium text-[#7A3E36] hover:bg-[#7A3E36]/8 cursor-pointer"
                                  >
                                    <RotateCcw className="h-3 w-3" />
                                    <span>Reset to Default</span>
                                  </button>
                                )}
                                <button
                                  type="button"
                                  disabled={savingPlaybookId === pb.id || !ov}
                                  onClick={() => void handleSavePlaybookOverride(pb.id)}
                                  className="inline-flex items-center gap-1 rounded-full bg-[#4A453D] px-3.5 py-1.5 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-40 cursor-pointer"
                                >
                                  <Save className="h-3 w-3" />
                                  <span>
                                    {savingPlaybookId === pb.id ? 'Saving...' : 'Save Playbook Override'}
                                  </span>
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              </div>
            )}

            {/* TAB 8: DIAGNOSTICS (Logging Toggle, Inspector Link & Runtime Manifest) */}
            {sectionTab === 'diagnostics' && (
              <div className="space-y-5">
                <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 sm:p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#3D3830]">
                        Chatbot Pipeline Diagnostics Logging (Global)
                      </p>
                      <p className="text-xs text-[#8B8275] mt-0.5">
                        Records Stage 1–4 decisions, latency, and token telemetry in Chatbot Logs (updates immediately).
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        role="switch"
                        disabled={togglingPipelineLogging}
                        aria-checked={pipelineLoggingEnabled}
                        aria-label="Chatbot pipeline diagnostics logging"
                        onClick={() => void handleTogglePipelineLogging()}
                        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors cursor-pointer disabled:opacity-50 ${
                          pipelineLoggingEnabled ? 'bg-[#4A453D]' : 'bg-[#D6CEC0]'
                        }`}
                      >
                        <span
                          className={`h-5 w-5 rounded-full bg-[#FDFBF7] shadow-xs transition-transform ${
                            pipelineLoggingEnabled ? 'translate-x-5' : 'translate-x-0'
                          }`}
                        />
                      </button>
                      {onNavigateAdminSection && (
                        <button
                          type="button"
                          onClick={() => onNavigateAdminSection('/app/admin/chatbot-logs')}
                          className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-1.5 text-xs font-semibold text-[#3D3830] hover:bg-[#EAE3D7]/60 cursor-pointer"
                        >
                          <span>Open Inspector Logs</span>
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </section>
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] px-5 py-4">
                  <div>
                    <h3 className="font-cc-display text-xl font-medium text-[#3D3830]">
                      Active Files, Prompt Stack &amp; Override Manifest — {activeGuideMeta?.displayName || selectedGuide}
                    </h3>
                    <p className="text-xs text-[#8B8275] mt-0.5">
                      Live read-only verification of every backend TypeScript module, resolved model, precedence stack, contradiction check, and database source powering this guide.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={manifestLoading}
                    onClick={() => void loadRuntimeManifest(selectedGuide)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-1.5 text-xs font-medium text-[#3D3830] hover:bg-[#F1ECE3] disabled:opacity-50 cursor-pointer"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${manifestLoading ? 'animate-spin' : ''}`} />
                    <span>Refresh Manifest</span>
                  </button>
                </div>

                {manifestLoading && !manifest ? (
                  <div className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-8 text-center text-xs text-[#8B8275]">
                    Inspecting live runtime manifest...
                  </div>
                ) : manifest ? (
                  <>
                    {manifest.executionMode && (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#B8965A]/30 bg-[#B8965A]/8 px-4 py-2.5 text-xs">
                        <span className="font-medium text-[#3D3830]">
                          Active Vedic Execution Mode:{' '}
                          <span className="font-mono font-semibold">
                            {manifest.executionMode === 'adaptive_ci'
                              ? 'Adaptive CI (specialist cartridges + Jev)'
                              : manifest.executionMode === 'direct_ci'
                              ? 'Direct CI (baseline control)'
                              : 'Orchestrated Legacy (O01–O12)'}
                          </span>
                        </span>
                        <span className="text-[11px] text-[#5C5449]">
                          Statuses reflect actual runtime participation vs. bypassed layers.
                        </span>
                      </div>
                    )}

                    {/* Adaptive CI Asset & Layer Classification */}
                    {manifest.adaptiveCiAssetStatus && manifest.adaptiveCiAssetStatus.length > 0 && (
                      <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 space-y-3">
                        <h4 className="font-cc-display text-lg font-medium text-[#3D3830]">
                          Adaptive CI Asset Participation Matrix
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                          {manifest.adaptiveCiAssetStatus.map((row, idx) => {
                            const badgeCls =
                              row.status === 'enabled'
                                ? 'bg-[#2D6A4F]/12 text-[#2D6A4F]'
                                : row.status === 'configured'
                                ? 'bg-[#B8965A]/20 text-[#3D3830]'
                                : row.status === 'dynamic_jev_selected'
                                ? 'bg-[#4A453D]/12 text-[#3D3830]'
                                : row.status === 'available'
                                ? 'bg-[#EAE3D7] text-[#5C5449]'
                                : 'bg-[#7A3E36]/12 text-[#7A3E36]';
                            return (
                              <div
                                key={`${row.asset}-${idx}`}
                                className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] px-3.5 py-2.5 space-y-1"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span className="text-xs font-medium text-[#3D3830]">
                                    {row.asset}
                                  </span>
                                  <span
                                    className={`rounded px-2 py-0.5 font-mono text-[10px] font-medium ${badgeCls}`}
                                  >
                                    {row.status}
                                  </span>
                                </div>
                                <p className="text-[11px] text-[#8B8275]">
                                  {row.category} · {row.details}
                                </p>
                              </div>
                            );
                          })}
                        </div>
                      </section>
                    )}

                    {/* Override Warnings */}
                    {manifest.overrideWarnings.length > 0 && (
                      <div className="space-y-2">
                        {manifest.overrideWarnings.map((w, idx) => (
                          <div
                            key={idx}
                            className={`flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-xs ${
                              w.severity === 'warn'
                                ? 'border-[#7A3E36]/30 bg-[#7A3E36]/8 text-[#7A3E36]'
                                : 'border-[#B8965A]/35 bg-[#B8965A]/10 text-[#3D3830]'
                            }`}
                          >
                            {w.severity === 'warn' ? (
                              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                            ) : (
                              <Info className="h-4 w-4 shrink-0 mt-0.5 text-[#B8965A]" />
                            )}
                            <span>{w.message}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Resolved Models Strip */}
                    <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 space-y-3">
                      <h4 className="font-cc-display text-lg font-medium text-[#3D3830]">
                        Resolved OpenRouter Models
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                        <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-3">
                          <p className="text-[11px] text-[#8B8275]">Effective Guide Model</p>
                          <p className="font-mono font-medium text-[#3D3830] mt-1 truncate">
                            {manifest.resolvedModels.effectiveModel}
                          </p>
                        </div>
                        <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-3">
                          <p className="text-[11px] text-[#8B8275]">Global Consultation</p>
                          <p className="font-mono text-[#5C5449] mt-1 truncate">
                            {manifest.resolvedModels.consultationModel}
                          </p>
                        </div>
                        <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-3">
                          <p className="text-[11px] text-[#8B8275]">Utility / Stage 4</p>
                          <p className="font-mono text-[#5C5449] mt-1 truncate">
                            {manifest.resolvedModels.utilityModel}
                          </p>
                        </div>
                        <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-3">
                          <p className="text-[11px] text-[#8B8275]">Stage 1 Jev Router</p>
                          <p className="font-mono text-[#5C5449] mt-1 truncate">
                            {manifest.resolvedModels.jevModel}
                          </p>
                        </div>
                      </div>
                    </section>

                    {/* 1. Runtime Code Files Executed */}
                    <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 space-y-3">
                      <div className="flex items-center gap-2">
                        <FileCode2 className="h-4 w-4 text-[#5C5449]" />
                        <h4 className="font-cc-display text-lg font-medium text-[#3D3830]">
                          Runtime Code Files Executed (Exact Order)
                        </h4>
                      </div>
                      <div className="divide-y divide-[#3D3830]/10 rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2]">
                        {manifest.runtimeFiles.map((rf, i) => (
                          <div key={i} className="p-3.5 space-y-1">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-xs font-medium text-[#3D3830]">
                                  {i + 1}. {rf.filePath}
                                </span>
                                <span className="rounded bg-[#EAE3D7] px-2 py-0.5 text-[11px] text-[#5C5449]">
                                  {rf.step}
                                </span>
                              </div>
                              <span className="font-mono text-[11px] text-[#8B8275]">
                                {rf.modelResolved}
                              </span>
                            </div>
                            <p className="text-xs text-[#5C5449]">{rf.notes}</p>
                          </div>
                        ))}
                      </div>
                    </section>

                    {/* 2. Prompt & Rule Precedence Stack */}
                    <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Layers className="h-4 w-4 text-[#5C5449]" />
                          <h4 className="font-cc-display text-lg font-medium text-[#3D3830]">
                            Prompt &amp; Rule Precedence Stack (Lowest → Highest)
                          </h4>
                        </div>
                        <span className="font-mono text-xs tabular-nums text-[#8B8275]">
                          {manifest.promptStack.reduce(
                            (acc, s) => acc + (s.status === 'Active' ? s.approxTokens : 0),
                            0
                          )}{' '}
                          ~active tokens
                        </span>
                      </div>

                      <div className="space-y-2">
                        {manifest.promptStack.map((item) => {
                          const expanded = Boolean(expandedStackOrders[item.order]);
                          return (
                            <div
                              key={item.order}
                              className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-3.5 space-y-2"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-2 min-w-0">
                                  <span className="font-mono text-xs font-semibold text-[#3D3830]">
                                    #{item.order}
                                  </span>
                                  <span className="text-xs font-medium text-[#3D3830]">
                                    {item.layer}
                                  </span>
                                  <span
                                    className={`rounded px-2 py-0.5 text-[10px] font-medium ${
                                      item.source === 'Database'
                                        ? 'bg-[#B8965A]/20 text-[#3D3830]'
                                        : 'bg-[#EAE3D7] text-[#5C5449]'
                                    }`}
                                  >
                                    {item.source}
                                  </span>
                                  <span
                                    className={`rounded px-2 py-0.5 text-[10px] font-medium ${
                                      item.status === 'Active'
                                        ? 'bg-[#2D6A4F]/12 text-[#2D6A4F]'
                                        : 'bg-[#7A3E36]/12 text-[#7A3E36]'
                                    }`}
                                  >
                                    {item.status}
                                  </span>
                                </div>

                                <div className="flex items-center gap-2 shrink-0">
                                  <span className="font-mono text-[11px] tabular-nums text-[#8B8275]">
                                    {item.chars} chars · ~{item.approxTokens} tokens
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setExpandedStackOrders((prev) => ({
                                        ...prev,
                                        [item.order]: !prev[item.order],
                                      }))
                                    }
                                    className="text-[11px] font-medium text-[#3D3830] hover:underline cursor-pointer"
                                  >
                                    {expanded ? 'Hide text' : 'Inspect text'}
                                  </button>
                                </div>
                              </div>

                              <p className="font-mono text-[11px] text-[#8B8275] truncate">
                                Source: {item.dbLocation}
                              </p>

                              {expanded ? (
                                <pre className="whitespace-pre-wrap rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3 font-mono text-[11px] leading-relaxed text-[#3D3830] max-h-72 overflow-y-auto">
                                  {item.fullText}
                                </pre>
                              ) : (
                                <p className="text-[11px] text-[#5C5449] line-clamp-2">
                                  {item.preview}
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </section>

                    {/* 3. Database Tables & Linked Records */}
                    <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 space-y-3">
                      <div className="flex items-center gap-2">
                        <Database className="h-4 w-4 text-[#5C5449]" />
                        <h4 className="font-cc-display text-lg font-medium text-[#3D3830]">
                          Database Tables &amp; Linked Records
                        </h4>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {manifest.databaseTables.map((tbl) => (
                          <div
                            key={tbl.table}
                            className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-3.5 space-y-1"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono text-xs font-medium text-[#3D3830]">
                                {tbl.table}
                              </span>
                              <span className="rounded bg-[#EAE3D7] px-2 py-0.5 font-mono text-[11px] tabular-nums text-[#3D3830]">
                                {tbl.count}
                              </span>
                            </div>
                            <p className="text-[11px] text-[#5C5449]">{tbl.purpose}</p>
                            <p className="text-[11px] text-[#8B8275]">{tbl.details}</p>
                          </div>
                        ))}
                      </div>
                    </section>
                  </>
                ) : null}
              </div>
            )}
          </div>
        )}

        {/* Live Interactive Chatbot Test Frame */}
        {showLivePreview && (
          <div
            className={
              previewExpanded ? 'w-full' : 'xl:col-span-6 xl:sticky xl:top-6'
            }
          >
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

      <ChatbotEngineImportExportModal
        isOpen={ioModalOpen}
        onClose={() => setIoModalOpen(false)}
        selectedGuide={selectedGuide}
        selectedGuideName={activeGuideMeta?.displayName || selectedGuide}
        initialScope={ioModalScope}
        initialFocus={ioModalFocus}
        getAccessToken={getAccessToken}
        onImportSuccess={async (msg) => {
          await loadChatbotSettings();
          if (sectionTab === 'diagnostics') {
            void loadRuntimeManifest(selectedGuide);
          }
          setFeedback(msg);
          setPreviewKey((k) => k + 1);
          onPromptsChanged?.();
        }}
      />
    </div>
  );
};

export default AdminChatbotControl;
