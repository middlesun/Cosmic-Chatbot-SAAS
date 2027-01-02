import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  BarChart3,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Database,
  FileJson,
  FolderTree,
  GripVertical,
  LayoutGrid,
  Palette,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Sliders,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import CustomSelect from '../app/CustomSelect';
import { AppIntelligenceInspector } from '../app/AppIntelligenceInspector';
import {
  MINI_APP_ICON_OPTIONS,
  renderMiniAppIcon,
} from '../app/miniAppsClientData';
import type {
  MiniAppCategoryRecord,
  MiniAppRuleItem,
  MiniAppTemplate,
} from '../app/miniAppsTypes';
import {
  normalizeAppIntelligenceConfig,
  type AppCiRepresentation,
  type AppExecutionMode,
  type AppExperienceInspectorTrace,
  type AppIntegrityCheckMode,
  type AppIntelligenceConfig,
  type AppOutputFormat,
  type AppReasoningEffort,
  type AppTradition,
} from '../../lib/appIntelligenceTypes';
import {
  buildExperienceAmbientGradient,
  buildExperienceThemeStyle,
  buildExperienceWallpaperLayer,
  DEFAULT_WALLPAPER_BLUR,
  DEFAULT_WALLPAPER_DIM,
  DEFAULT_WALLPAPER_OPACITY,
  extractPaletteFromImageUrlClientSide,
  normalizeExperienceAppearance,
  normalizeHexColor,
  resolveEffectiveBackdropMode,
  validateSafeWallpaperUrl,
  type ExperienceAppearanceConfig,
  type ExperienceBackdropMode,
  type ExperienceScrimTone,
} from '../../lib/experienceTheme';
import AppsImportExportModal from './AppsImportExportModal';
import type { ModelChoiceOption } from './PromptLibraryManager';
import { getBuiltInAppIconUrl } from '../app/AppsHub';
import { resolveMigratedAssetUrl } from '../../lib/supabaseAssets';

function resolveAdminAppDisplayIcon(
  slug: string | null | undefined,
  customIconUrl?: string | null
): string | null {
  const custom = typeof customIconUrl === 'string' ? customIconUrl.trim() : '';
  if (custom) {
    return resolveMigratedAssetUrl(custom) || custom;
  }
  const cleanSlug = typeof slug === 'string' ? slug.trim() : '';
  if (!cleanSlug) return null;
  const builtIn = getBuiltInAppIconUrl(cleanSlug);
  return builtIn ? resolveMigratedAssetUrl(builtIn) || builtIn : null;
}

interface MiniAppOverrideConfig {
  enabled?: boolean;
  featured_on_home?: boolean;
  model_id?: string | null;
  icon_url?: string | null;
  appearance?: ExperienceAppearanceConfig | null;
  intelligence?: Partial<AppIntelligenceConfig>;
}

interface MiniAppsGovernanceConfig {
  default_model_id: string | null;
  daily_live_runs_soft_cap: number;
  estimated_input_cost_per_million_usd: number;
  estimated_output_cost_per_million_usd: number;
  overrides: Record<string, MiniAppOverrideConfig>;
}

interface PerAppAnalyticsRow {
  slug: string;
  title: string;
  shortTitle: string;
  category: string;
  categoryLabel: string;
  template: string;
  cacheScope: string;
  enabled: boolean;
  featuredOnHome: boolean;
  modelOverride: string | null;
  runs: number;
  liveRuns: number;
  cacheHits: number;
  cacheHitRate: number;
  uniqueUsers: number;
  avgTokensPerLiveRun: number;
  tokensIn: number;
  tokensOut: number;
  totalTokens: number;
  estimatedCostUsd: number;
  favoritesCount: number;
  lastUsedAt: string | null;
}

interface DailySeriesPoint {
  date: string;
  totalRuns: number;
  liveRuns: number;
  cacheHits: number;
  tokensIn: number;
  tokensOut: number;
}

interface TopUserRow {
  userId: string;
  email: string;
  fullName: string | null;
  tier: string;
  totalRuns: number;
  liveRuns: number;
  cacheHits: number;
  totalTokens: number;
  estimatedCostUsd: number;
  lastUsedAt: string;
}

interface AppsAnalyticsResponse {
  periodDays: number;
  usageTableMissing: boolean;
  summary: {
    totalAppsCount: number;
    activeAppsCount: number;
    totalRuns: number;
    liveRuns: number;
    cacheHits: number;
    cacheHitRate: number;
    uniqueUsers: number;
    totalCachedEntries: number;
    totalTokensIn: number;
    totalTokensOut: number;
    totalTokens: number;
    estimatedCostUsd: number;
    avgCostPerActiveUserUsd: number;
    ninetyFiveMarginTargetPerUserUsd: number;
  };
  perApp: PerAppAnalyticsRow[];
  dailySeries: DailySeriesPoint[];
  topUsers: TopUserRow[];
  config: MiniAppsGovernanceConfig;
  effectiveDefaultModel: string;
}

export interface AdminMiniAppRecord {
  slug: string;
  title: string;
  shortTitle: string;
  tagline: string;
  description: string;
  category: string;
  categoryLabel: string;
  template: MiniAppTemplate;
  iconKey: string;
  iconUrl?: string | null;
  appearance?: ExperienceAppearanceConfig | null;
  popular: boolean;
  featuredOnHome: boolean;
  requiresProfile: boolean;
  cacheScope: 'daily' | 'weekly' | 'monthly' | 'chart' | 'none';
  chatSeedPrompt: string;
  estimatedRead: string;
  sortOrder: number;
  isActive: boolean;
  vedicPrompt: string;
  westernPrompt: string;
  systemOverride: string;
  rules: MiniAppRuleItem[];
  inputLabel: string;
  inputPlaceholder: string;
  modelId: string | null;
  isBuiltIn: boolean;
  hasDefaultPrompt: boolean;
  defaultVedicPrompt: string;
  defaultWesternPrompt: string;
  tradition?: AppTradition;
  outputFormat?: AppOutputFormat;
  allowUserFormatToggle?: boolean;
  creditCost?: number;
}

interface AppsManagerResponse {
  apps: AdminMiniAppRecord[];
  categories: MiniAppCategoryRecord[];
  storageSource: 'tables' | 'settings' | 'defaults';
  effectiveDefaultModel: string;
}

interface AppEditorDraft {
  slug: string;
  title: string;
  shortTitle: string;
  tagline: string;
  description: string;
  category: string;
  template: MiniAppTemplate;
  iconKey: string;
  iconUrl: string;
  appearance: ExperienceAppearanceConfig | null;
  popular: boolean;
  featuredOnHome: boolean;
  requiresProfile: boolean;
  cacheScope: 'daily' | 'weekly' | 'monthly' | 'chart' | 'none';
  chatSeedPrompt: string;
  estimatedRead: string;
  vedicPrompt: string;
  westernPrompt: string;
  systemOverride: string;
  rules: MiniAppRuleItem[];
  inputLabel: string;
  inputPlaceholder: string;
  modelId: string;
  isActive: boolean;
}

interface AdminAppsAnalyticsProps {
  modelOptions: ModelChoiceOption[];
  getAccessToken: () => Promise<string | null>;
}

const PROMPT_PLACEHOLDERS: Array<{ token: string; hint: string }> = [
  { token: '{{date}}', hint: 'Full readable date (e.g. Sunday, November 22, 2026)' },
  { token: '{{formatted_date}}', hint: 'Day-Month-Year (e.g. 22 November 2026)' },
  { token: '{{month_year}}', hint: 'Current month & year' },
  { token: '{{year}}', hint: 'Current 4-digit year' },
  { token: '{{profile_name}}', hint: 'Selected profile name' },
  { token: '{{mode}}', hint: 'Vedic or Western' },
  { token: '{{user_inputs}}', hint: 'Form text or prompt entered by user' },
  { token: '{{app_title}}', hint: 'Current app title' },
  { token: '{{app_description}}', hint: 'Current app description' },
  { token: '{{partner_name}}', hint: 'Partner name (for compatibility / matching)' },
  { token: '{{partner_dob}}', hint: 'Partner birth date' },
  { token: '{{relationship_intent}}', hint: 'Relationship matching focus' },
  { token: '{{planet}}', hint: 'Selected planet (for guided quiz)' },
  { token: '{{domain_title}}', hint: 'Selected domain (for breakdown explorer)' },
  { token: '{{topic_label}}', hint: 'Selected topic (for breakdown explorer)' },
];

const TEMPLATE_OPTIONS: Array<{ value: MiniAppTemplate; label: string }> = [
  { value: 'auto_brief', label: 'Auto Brief (Instant Reading)' },
  { value: 'form_reading', label: 'Form Reading (User Prompt + Chart)' },
  { value: 'domain_explorer', label: 'Domain Explorer (Multi-Topic)' },
  { value: 'guided_quiz', label: 'Guided Quiz (Assessment)' },
];

const CUSTOM_APP_TEMPLATE_OPTIONS: Array<{ value: MiniAppTemplate; label: string }> = [
  { value: 'auto_brief', label: 'Auto Brief (Instant Reading)' },
  { value: 'form_reading', label: 'Form Reading (User Prompt + Chart)' },
];

const CACHE_SCOPE_OPTIONS: Array<{
  value: 'daily' | 'weekly' | 'monthly' | 'chart' | 'none';
  label: string;
}> = [
  { value: 'daily', label: 'Daily Cache (1x / day / profile)' },
  { value: 'weekly', label: 'Weekly Cache (1x / ISO week)' },
  { value: 'monthly', label: 'Monthly Cache (1x / month)' },
  { value: 'chart', label: 'Per Chart (Cached indefinitely)' },
  { value: 'none', label: 'Live (No Cache · Unique per input)' },
];

const BUILTIN_INTERACTIVE_SLUGS = new Set([
  'birth-chart-breakdown',
  'planet-strength-tester',
  'love-compatibility',
  'dream-interpreter',
  'affirmations-generator',
  'salary-negotiator',
  'birth-chart-matching',
  'breakup-clarity',
  'relationship-patterns',
  'pet-bond',
]);

const formatUsd = (val: number): string => {
  if (val === 0) return '$0.00';
  if (val < 0.01) return `$${val.toFixed(4)}`;
  return `$${val.toFixed(2)}`;
};

const formatCompactTokens = (tokens: number): string => {
  if (tokens >= 1_000_000) return `${(tokens / 1_000_000).toFixed(2)}M`;
  if (tokens >= 1_000) return `${(tokens / 1_000).toFixed(1)}k`;
  return tokens.toLocaleString();
};

function slugifyAppTitle(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

function approxTokens(text: string): number {
  const len = (text || '').trim().length;
  return len === 0 ? 0 : Math.ceil(len / 4);
}

function toEditorDraft(app: AdminMiniAppRecord): AppEditorDraft {
  return {
    slug: app.slug,
    title: app.title,
    shortTitle: app.shortTitle || app.title,
    tagline: app.tagline,
    description: app.description,
    category: app.category,
    template: app.template,
    iconKey: app.iconKey || 'sparkles',
    iconUrl: app.iconUrl || '',
    appearance: normalizeExperienceAppearance(app.appearance),
    popular: app.popular,
    featuredOnHome: app.featuredOnHome,
    requiresProfile: app.requiresProfile,
    cacheScope: app.cacheScope,
    chatSeedPrompt: app.chatSeedPrompt,
    estimatedRead: app.estimatedRead || '2 min read',
    vedicPrompt: app.vedicPrompt || '',
    westernPrompt: app.westernPrompt || '',
    systemOverride: app.systemOverride || '',
    rules: Array.isArray(app.rules) ? app.rules.map((r) => ({ ...r })) : [],
    inputLabel: app.inputLabel || '',
    inputPlaceholder: app.inputPlaceholder || '',
    modelId: app.modelId || '',
    isActive: app.isActive,
  };
}

function buildBlankDraft(defaultCategory: string): AppEditorDraft {
  return {
    slug: '',
    title: '',
    shortTitle: '',
    tagline: '',
    description: '',
    category: defaultCategory || 'daily_timing',
    template: 'auto_brief',
    iconKey: 'sparkles',
    iconUrl: '',
    appearance: null,
    popular: false,
    featuredOnHome: false,
    requiresProfile: true,
    cacheScope: 'chart',
    chatSeedPrompt: 'Help me reflect further on this reading and apply it practically.',
    estimatedRead: '2 min read',
    vedicPrompt:
      'Provide a grounded, empathetic Vedic (Sidereal Lahiri) reading for {{profile_name}} as of {{formatted_date}}.\n\nCite exact Lagna, Moon Nakshatra, active Dasha/Antardasha, and practical guidance with clear sections and warm, non-fear-based counsel.',
    westernPrompt:
      'Provide a grounded, insightful Western (Tropical Placidus) reading for {{profile_name}} as of {{formatted_date}}.\n\nReference exact Sun, Moon, Rising, key planetary aspects, and constructive next steps.',
    systemOverride: '',
    rules: [],
    inputLabel: 'What would you like this app to focus on?',
    inputPlaceholder: 'Enter a specific question, situation, or context...',
    modelId: '',
    isActive: true,
  };
}

const AdminAppsAnalytics: React.FC<AdminAppsAnalyticsProps> = ({
  modelOptions,
  getAccessToken,
}) => {
  const [subTab, setSubTab] = useState<'manager' | 'categories' | 'analytics' | 'governance' | 'inspector'>('manager');
  const [period, setPeriod] = useState<'7' | '30' | 'all'>('30');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const [data, setData] = useState<AppsAnalyticsResponse | null>(null);
  const [managerData, setManagerData] = useState<AppsManagerResponse | null>(null);
  const [draftConfig, setDraftConfig] = useState<MiniAppsGovernanceConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [clearingSlug, setClearingSlug] = useState<string | null>(null);
  const [duplicatingAppSlug, setDuplicatingAppSlug] = useState<string | null>(null);
  const [togglingAppSlug, setTogglingAppSlug] = useState<string | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // App Manager State
  const [managerSearch, setManagerSearch] = useState('');
  const [managerCategoryFilter, setManagerCategoryFilter] = useState('all');
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [slugTouched, setSlugTouched] = useState(false);
  const [duplicateSourceIntel, setDuplicateSourceIntel] = useState<AppIntelligenceConfig | null>(null);
  const [editorTab, setEditorTab] = useState<'general' | 'prompts'>('general');
  const [showAdvancedIntel, setShowAdvancedIntel] = useState(false);
  const [importExportOpen, setImportExportOpen] = useState(false);
  const [editorDraft, setEditorDraft] = useState<AppEditorDraft | null>(null);
  const [inspectorTraces, setInspectorTraces] = useState<AppExperienceInspectorTrace[]>([]);
  const [inspectorFilterSlug, setInspectorFilterSlug] = useState<string>('');
  const [selectedTraceId, setSelectedTraceId] = useState<string | null>(null);
  const [loadingTraces, setLoadingTraces] = useState(false);
  const [specialistSlugs, setSpecialistSlugs] = useState<
    Array<{ slug: string; displayName: string; category: string; isActive: boolean }>
  >([]);
  const [savingIntel, setSavingIntel] = useState(false);
  const [activePromptField, setActivePromptField] = useState<
    'vedicPrompt' | 'westernPrompt' | 'chatSeedPrompt' | 'systemOverride'
  >('vedicPrompt');
  const [savingApp, setSavingApp] = useState(false);
  const [reorderingApps, setReorderingApps] = useState(false);
  const [draggedAppIdx, setDraggedAppIdx] = useState<number | null>(null);
  const [dragOverAppIdx, setDragOverAppIdx] = useState<number | null>(null);
  const [draggedRuleIdx, setDraggedRuleIdx] = useState<number | null>(null);
  const [dragOverRuleIdx, setDragOverRuleIdx] = useState<number | null>(null);
  const [expandedRuleIds, setExpandedRuleIds] = useState<Record<string, boolean>>({});
  const [confirmDeleteApp, setConfirmDeleteApp] = useState(false);
  const [deletingApp, setDeletingApp] = useState(false);
  const [uploadingAppIcon, setUploadingAppIcon] = useState(false);
  const [appIconUploadError, setAppIconUploadError] = useState<string | null>(null);
  const [extractingAppPalette, setExtractingAppPalette] = useState(false);
  const [appPaletteNotice, setAppPaletteNotice] = useState<{
    tone: 'ok' | 'warn' | 'err';
    message: string;
  } | null>(null);

  // Categories Manager State
  const [newCatLabel, setNewCatLabel] = useState('');
  const [newCatSlug, setNewCatSlug] = useState('');
  const [newCatActive, setNewCatActive] = useState(true);
  const [creatingCategory, setCreatingCategory] = useState(false);
  const [catLabelDrafts, setCatLabelDrafts] = useState<Record<string, string>>({});
  const [busyCatSlug, setBusyCatSlug] = useState<string | null>(null);
  const [reorderingCats, setReorderingCats] = useState(false);
  const [draggedCatIdx, setDraggedCatIdx] = useState<number | null>(null);
  const [dragOverCatIdx, setDragOverCatIdx] = useState<number | null>(null);

  const loadAllData = useCallback(
    async (daysParam = period) => {
      setLoading(true);
      setError(null);
      try {
        const token = await getAccessToken();
        if (!token) throw new Error('Authentication required');

        const [analyticsRes, managerRes] = await Promise.all([
          fetch(`/api/admin/apps/analytics?days=${daysParam}`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
          fetch('/api/admin/apps/manager', {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);

        const [analyticsJson, managerJson] = await Promise.all([
          analyticsRes.json(),
          managerRes.json(),
        ]);

        if (!analyticsRes.ok) {
          throw new Error(analyticsJson.error || 'Failed to load Mini-Apps analytics');
        }
        if (!managerRes.ok) {
          throw new Error(managerJson.error || 'Failed to load Mini-Apps manager');
        }

        setData(analyticsJson as AppsAnalyticsResponse);
        setDraftConfig(analyticsJson.config as MiniAppsGovernanceConfig);

        const nextManager = managerJson as AppsManagerResponse;
        setManagerData(nextManager);

        const nextLabelDrafts: Record<string, string> = {};
        for (const cat of nextManager.categories) {
          nextLabelDrafts[cat.slug] = cat.label;
        }
        setCatLabelDrafts(nextLabelDrafts);

        setSelectedSlug((prev) => {
          if (isCreatingNew) return prev;
          if (prev && nextManager.apps.some((a) => a.slug === prev)) return prev;
          return nextManager.apps[0]?.slug || null;
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load Mini-Apps workspace');
      } finally {
        setLoading(false);
      }
    },
    [getAccessToken, isCreatingNew, period]
  );

  useEffect(() => {
    void loadAllData(period);
  }, [loadAllData, period]);

  // Sync editor draft whenever selected app changes (when not creating new)
  const selectedApp = useMemo(() => {
    if (!managerData || !selectedSlug || isCreatingNew) return null;
    return managerData.apps.find((a) => a.slug === selectedSlug) || null;
  }, [managerData, selectedSlug, isCreatingNew]);

  useEffect(() => {
    if (isCreatingNew) return;
    if (selectedApp) {
      setEditorDraft(toEditorDraft(selectedApp));
      setConfirmDeleteApp(false);
      setAppPaletteNotice(null);
    }
  }, [selectedApp, isCreatingNew]);

  const appModelOptions = useMemo<ModelChoiceOption[]>(() => {
    const base = modelOptions.filter((m) => m.value !== '');
    const defaultLabel =
      managerData?.effectiveDefaultModel || data?.effectiveDefaultModel || 'Utility Model';
    return [
      {
        value: '',
        label: `Mini-Apps Default (${defaultLabel})`,
      },
      ...base,
    ];
  }, [modelOptions, managerData?.effectiveDefaultModel, data?.effectiveDefaultModel]);

  const globalModelOptions = useMemo<ModelChoiceOption[]>(() => {
    const base = modelOptions.filter((m) => m.value !== '');
    return [
      {
        value: '',
        label: 'Inherit Utility Model (from AI Settings)',
      },
      ...base,
    ];
  }, [modelOptions]);

  const categorySelectOptions = useMemo(() => {
    const cats = managerData?.categories || [];
    return cats.map((c) => ({
      value: c.slug,
      label: c.isActive ? c.label : `${c.label} (Hidden)`,
    }));
  }, [managerData?.categories]);

  const categoryFilterOptions = useMemo(() => {
    const cats = managerData?.categories || [];
    return [
      { value: 'all', label: 'All Categories' },
      ...cats.map((c) => ({ value: c.slug, label: c.label })),
    ];
  }, [managerData?.categories]);

  const managerFilteredApps = useMemo(() => {
    if (!managerData) return [];
    const q = managerSearch.trim().toLowerCase();
    return managerData.apps.filter((app) => {
      if (managerCategoryFilter !== 'all' && app.category !== managerCategoryFilter) return false;
      if (!q) return true;
      return (
        app.title.toLowerCase().includes(q) ||
        app.slug.toLowerCase().includes(q) ||
        app.categoryLabel.toLowerCase().includes(q)
      );
    });
  }, [managerData, managerSearch, managerCategoryFilter]);

  const canReorderApps = !managerSearch.trim() && managerCategoryFilter === 'all';

  const appCountByCategory = useMemo(() => {
    const counts = new Map<string, number>();
    for (const app of managerData?.apps || []) {
      counts.set(app.category, (counts.get(app.category) || 0) + 1);
    }
    return counts;
  }, [managerData?.apps]);

  const filteredApps = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    return data.perApp
      .filter((row) => {
        if (categoryFilter !== 'all' && row.category !== categoryFilter) return false;
        if (!q) return true;
        return (
          row.title.toLowerCase().includes(q) ||
          row.slug.toLowerCase().includes(q) ||
          row.categoryLabel.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.runs - a.runs || a.title.localeCompare(b.title));
  }, [data, search, categoryFilter]);

  const maxDailyRuns = useMemo(() => {
    if (!data || data.dailySeries.length === 0) return 1;
    return Math.max(1, ...data.dailySeries.map((d) => d.totalRuns));
  }, [data]);

  const startCreateNewApp = () => {
    const defaultCat = managerData?.categories[0]?.slug || 'daily_timing';
    setIsCreatingNew(true);
    setSlugTouched(false);
    setDuplicateSourceIntel(null);
    setConfirmDeleteApp(false);
    setEditorTab('general');
    setEditorDraft(buildBlankDraft(defaultCat));
    setAppPaletteNotice(null);
    setError(null);
    setFeedback(null);
  };

  const selectExistingApp = (slug: string) => {
    setIsCreatingNew(false);
    setDuplicateSourceIntel(null);
    setSelectedSlug(slug);
    setConfirmDeleteApp(false);
    setError(null);
  };

  const updateAppAppearance = (
    updater: (prev: ExperienceAppearanceConfig | null) => ExperienceAppearanceConfig | null
  ) => {
    setEditorDraft((prev) => {
      if (!prev) return prev;
      return { ...prev, appearance: updater(prev.appearance) };
    });
  };

  const handleExtractAppPalette = async () => {
    const rawUrl = editorDraft?.appearance?.wallpaper?.url || '';
    if (!rawUrl.trim()) {
      setAppPaletteNotice({
        tone: 'warn',
        message: 'Enter a valid https:// or /assets/... wallpaper URL first.',
      });
      return;
    }
    setExtractingAppPalette(true);
    setAppPaletteNotice(null);
    try {
      const result = await extractPaletteFromImageUrlClientSide(rawUrl);
      if (!result.ok) {
        setAppPaletteNotice({
          tone: result.reason === 'cors_blocked' ? 'warn' : 'err',
          message: result.message,
        });
        return;
      }
      updateAppAppearance((prev) => ({
        wallpaper: {
          url: prev?.wallpaper?.url || rawUrl.trim() || null,
          opacity:
            typeof prev?.wallpaper?.opacity === 'number'
              ? prev.wallpaper.opacity
              : DEFAULT_WALLPAPER_OPACITY,
          dim:
            typeof prev?.wallpaper?.dim === 'number'
              ? prev.wallpaper.dim
              : DEFAULT_WALLPAPER_DIM,
          blur:
            typeof prev?.wallpaper?.blur === 'number'
              ? prev.wallpaper.blur
              : DEFAULT_WALLPAPER_BLUR,
          backdrop_mode:
            prev?.wallpaper?.backdrop_mode ||
            (result.avgLuminance < 0.35 ? 'observatory' : 'framed'),
          scrim_tone: prev?.wallpaper?.scrim_tone || 'auto',
          luminance: result.avgLuminance,
        },
        color_theme: {
          mode: 'auto',
          palette: result.palette,
        },
      }));
      setAppPaletteNotice({
        tone: 'ok',
        message: `Extracted a calm WCAG-clamped palette (${result.sampledPixels} sampled pixels). Save this app to publish.`,
      });
    } finally {
      setExtractingAppPalette(false);
    }
  };

  const handleSaveApp = async (flushCache = false) => {
    if (!editorDraft) return;
    if (!editorDraft.title.trim()) {
      setError('App name / title is required.');
      return;
    }
    const rawWallpaperUrl = editorDraft.appearance?.wallpaper?.url || '';
    if (rawWallpaperUrl.trim()) {
      const wallpaperCheck = validateSafeWallpaperUrl(rawWallpaperUrl);
      if (!wallpaperCheck.valid) {
        setError(
          wallpaperCheck.error || 'Wallpaper URL must be a valid https:// URL or relative /... path.'
        );
        return;
      }
    }

    setSavingApp(true);
    setError(null);
    setFeedback(null);

    try {
      const token = await getAccessToken();
      if (!token) throw new Error('Authentication required');

      const activeSlugForSave = editorDraft.slug.trim() || slugifyAppTitle(editorDraft.title);
      const effectiveIntel = normalizeAppIntelligenceConfig(
        (isCreatingNew && duplicateSourceIntel) ||
          draftConfig?.overrides[editorDraft.slug]?.intelligence,
        activeSlugForSave
      );

      const payload = {
        slug: activeSlugForSave,
        title: editorDraft.title.trim(),
        shortTitle: editorDraft.shortTitle.trim() || editorDraft.title.trim(),
        tagline: editorDraft.tagline.trim(),
        description: editorDraft.description.trim(),
        category: editorDraft.category,
        template: editorDraft.template,
        iconKey: editorDraft.iconKey,
        iconUrl: editorDraft.iconUrl.trim() || null,
        appearance: normalizeExperienceAppearance(editorDraft.appearance),
        popular: editorDraft.popular,
        featuredOnHome: editorDraft.featuredOnHome,
        requiresProfile: editorDraft.requiresProfile,
        cacheScope: editorDraft.cacheScope,
        chatSeedPrompt: editorDraft.chatSeedPrompt.trim(),
        estimatedRead: editorDraft.estimatedRead.trim() || '2 min read',
        vedicPrompt: editorDraft.vedicPrompt,
        westernPrompt: editorDraft.westernPrompt,
        systemOverride: editorDraft.systemOverride,
        rules: editorDraft.rules,
        inputLabel: editorDraft.inputLabel.trim(),
        inputPlaceholder: editorDraft.inputPlaceholder.trim(),
        modelId: editorDraft.modelId.trim() || null,
        isActive: editorDraft.isActive,
        intelligence: effectiveIntel,
        flushCache,
      };

      const url = isCreatingNew
        ? '/api/admin/apps/items'
        : `/api/admin/apps/items/${encodeURIComponent(editorDraft.slug)}`;
      const method = isCreatingNew ? 'POST' : 'PUT';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to save Mini-App');

      const savedApp = json.app as AdminMiniAppRecord;
      setIsCreatingNew(false);
      setDuplicateSourceIntel(null);
      setSelectedSlug(savedApp.slug);
      setEditorDraft(toEditorDraft(savedApp));
      setFeedback(
        isCreatingNew
          ? `Created "${savedApp.title}" (${savedApp.slug}) and published to live catalog.`
          : flushCache
            ? `Saved "${savedApp.title}" and flushed cached readings so changes apply immediately.`
            : `Saved "${savedApp.title}" changes live.`
      );
      await loadAllData(period);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save Mini-App');
    } finally {
      setSavingApp(false);
    }
  };

  const handleDeleteApp = async () => {
    if (!selectedApp) return;
    setDeletingApp(true);
    setError(null);
    setFeedback(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error('Authentication required');
      const res = await fetch(`/api/admin/apps/items/${encodeURIComponent(selectedApp.slug)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to delete Mini-App');

      setConfirmDeleteApp(false);
      setSelectedSlug(null);
      setEditorDraft(null);
      setFeedback(`Deleted "${selectedApp.title}" and cleared its cache.`);
      await loadAllData(period);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete Mini-App');
    } finally {
      setDeletingApp(false);
    }
  };

  const handleDuplicateApp = (sourceSlug: string, sourceTitle?: string) => {
    if (!sourceSlug || !managerData) return;
    setError(null);
    setFeedback(null);
    const source = managerData.apps.find((a) => a.slug === sourceSlug);
    if (!source) {
      setError(`App "${sourceSlug}" not found.`);
      return;
    }

    const baseTitle = String(source.title || sourceTitle || 'App').trim();
    const baseShortTitle = String(source.shortTitle || baseTitle).trim();
    const existingTitles = new Set(
      managerData.apps.map((a) => String(a.title || '').trim().toLowerCase())
    );
    let copyNumber = 1;
    let copyTitle = `${baseTitle} (Copy)`;
    while (existingTitles.has(copyTitle.toLowerCase())) {
      copyNumber += 1;
      copyTitle = `${baseTitle} (Copy ${copyNumber})`;
    }
    const copyLabel = copyNumber > 1 ? ` (Copy ${copyNumber})` : ' (Copy)';
    const copyShortTitle = `${baseShortTitle}${copyLabel}`;
    const copySlug = slugifyAppTitle(copyTitle);

    const materializedIntel = normalizeAppIntelligenceConfig(
      draftConfig?.overrides[source.slug]?.intelligence,
      source.slug
    );

    const clonedDraft = toEditorDraft(source);
    clonedDraft.slug = copySlug;
    clonedDraft.title = copyTitle;
    clonedDraft.shortTitle = copyShortTitle;
    clonedDraft.popular = false;
    clonedDraft.featuredOnHome = false;
    clonedDraft.isActive = false;

    setDuplicateSourceIntel(JSON.parse(JSON.stringify(materializedIntel)));
    setIsCreatingNew(true);
    setSlugTouched(false);
    setConfirmDeleteApp(false);
    setEditorTab('general');
    setSelectedSlug(null);
    setEditorDraft(clonedDraft);
    setAppPaletteNotice(null);
    setFeedback(
      `Loaded unsaved copy of "${baseTitle}". Rename it to update the slug automatically, then save to write to Supabase (disabled until enabled).`
    );
  };

  const handleToggleAppActive = async (app: AdminMiniAppRecord, explicitNext?: boolean) => {
    const nextActive = typeof explicitNext === 'boolean' ? explicitNext : !app.isActive;
    if (togglingAppSlug) return;
    setTogglingAppSlug(app.slug);
    setError(null);
    setFeedback(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error('Authentication required');
      const res = await fetch(`/api/admin/apps/items/${encodeURIComponent(app.slug)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ isActive: nextActive }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'Failed to update app status');

      const savedApp = (json.app as AdminMiniAppRecord | undefined) || {
        ...app,
        isActive: nextActive,
      };
      setManagerData((prev) =>
        prev
          ? {
              ...prev,
              apps: prev.apps.map((item) => (item.slug === app.slug ? savedApp : item)),
            }
          : prev
      );
      setDraftConfig((prev) =>
        prev
          ? {
              ...prev,
              overrides: {
                ...prev.overrides,
                [app.slug]: {
                  ...(prev.overrides[app.slug] || {}),
                  enabled: savedApp.isActive,
                },
              },
            }
          : prev
      );
      setData((prev) => {
        if (!prev) return prev;
        const perApp = prev.perApp.map((row) =>
          row.slug === app.slug ? { ...row, enabled: savedApp.isActive } : row
        );
        return {
          ...prev,
          perApp,
          summary: {
            ...prev.summary,
            activeAppsCount: perApp.filter((r) => r.enabled).length,
          },
        };
      });
      setEditorDraft((prev) =>
        prev && prev.slug === app.slug && !isCreatingNew
          ? { ...prev, isActive: savedApp.isActive }
          : prev
      );
      setFeedback(
        savedApp.isActive
          ? `"${savedApp.title}" is now enabled in the user catalog.`
          : `"${savedApp.title}" is now disabled (hidden from users).`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update app visibility');
    } finally {
      setTogglingAppSlug(null);
    }
  };

  const handleMoveAppToIndex = async (fromIndex: number, toIndex: number) => {
    if (!managerData || !canReorderApps || reorderingApps) return;
    if (
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= managerData.apps.length ||
      toIndex >= managerData.apps.length ||
      fromIndex === toIndex
    ) {
      return;
    }

    const nextApps = [...managerData.apps];
    const [moved] = nextApps.splice(fromIndex, 1);
    nextApps.splice(toIndex, 0, moved);

    const orderedSlugs = nextApps.map((a) => a.slug);
    setManagerData({ ...managerData, apps: nextApps });
    setReorderingApps(true);
    setError(null);

    try {
      const token = await getAccessToken();
      if (!token) throw new Error('Authentication required');
      const res = await fetch('/api/admin/apps/items/reorder', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ orderedSlugs }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to reorder apps');
      setFeedback('Updated Mini-Apps display order live.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save app order');
      await loadAllData(period);
    } finally {
      setReorderingApps(false);
    }
  };

  const handleMoveApp = (index: number, direction: -1 | 1) =>
    handleMoveAppToIndex(index, index + direction);

  const handleAddAppRule = () => {
    if (!editorDraft) return;
    const newId = `app_rule_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const nextRule: MiniAppRuleItem = {
      id: newId,
      title: `Rule #${editorDraft.rules.length + 1}`,
      body: '',
      enabled: true,
    };
    setEditorDraft((prev) =>
      prev ? { ...prev, rules: [...prev.rules, nextRule] } : prev
    );
    setExpandedRuleIds((prev) => ({ ...prev, [newId]: true }));
  };

  const moveAppRule = (fromIdx: number, toIdx: number) => {
    if (!editorDraft) return;
    if (
      fromIdx < 0 ||
      toIdx < 0 ||
      fromIdx >= editorDraft.rules.length ||
      toIdx >= editorDraft.rules.length ||
      fromIdx === toIdx
    ) {
      return;
    }
    setEditorDraft((prev) => {
      if (!prev) return prev;
      const next = [...prev.rules];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return { ...prev, rules: next };
    });
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatLabel.trim()) {
      setError('Category label is required.');
      return;
    }
    setCreatingCategory(true);
    setError(null);
    setFeedback(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error('Authentication required');
      const res = await fetch('/api/admin/apps/categories', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          label: newCatLabel.trim(),
          slug: newCatSlug.trim() || undefined,
          isActive: newCatActive,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to create category');

      setNewCatLabel('');
      setNewCatSlug('');
      setNewCatActive(true);
      setFeedback(`Added category "${json.category.label}".`);
      await loadAllData(period);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create category');
    } finally {
      setCreatingCategory(false);
    }
  };

  const handleUpdateCategory = async (
    slug: string,
    patch: { label?: string; isActive?: boolean }
  ) => {
    setBusyCatSlug(slug);
    setError(null);
    setFeedback(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error('Authentication required');
      const res = await fetch(`/api/admin/apps/categories/${encodeURIComponent(slug)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(patch),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to update category');
      setFeedback(`Updated category "${json.category.label}".`);
      await loadAllData(period);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update category');
    } finally {
      setBusyCatSlug(null);
    }
  };

  const handleDeleteCategory = async (slug: string, label: string) => {
    setBusyCatSlug(slug);
    setError(null);
    setFeedback(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error('Authentication required');
      const res = await fetch(`/api/admin/apps/categories/${encodeURIComponent(slug)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to delete category');
      setFeedback(`Deleted category "${label}".`);
      await loadAllData(period);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete category');
    } finally {
      setBusyCatSlug(null);
    }
  };

  const handleMoveCategoryToIndex = async (fromIndex: number, toIndex: number) => {
    if (!managerData || reorderingCats) return;
    if (
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= managerData.categories.length ||
      toIndex >= managerData.categories.length ||
      fromIndex === toIndex
    ) {
      return;
    }

    const nextCats = [...managerData.categories];
    const [moved] = nextCats.splice(fromIndex, 1);
    nextCats.splice(toIndex, 0, moved);

    const orderedSlugs = nextCats.map((c) => c.slug);
    setManagerData({ ...managerData, categories: nextCats });
    setReorderingCats(true);
    setError(null);

    try {
      const token = await getAccessToken();
      if (!token) throw new Error('Authentication required');
      const res = await fetch('/api/admin/apps/categories/reorder', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ orderedSlugs }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to reorder categories');
      setFeedback('Updated category display order live.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reorder categories');
      await loadAllData(period);
    } finally {
      setReorderingCats(false);
    }
  };

  const handleMoveCategory = (index: number, direction: -1 | 1) =>
    handleMoveCategoryToIndex(index, index + direction);

  const handleInsertPlaceholder = (token: string) => {
    if (!editorDraft) return;
    setEditorDraft((prev) => {
      if (!prev) return prev;
      const existing = prev[activePromptField] || '';
      const separator = existing && !existing.endsWith(' ') && !existing.endsWith('\n') ? ' ' : '';
      return {
        ...prev,
        [activePromptField]: `${existing}${separator}${token}`,
      };
    });
  };

  const updateAppOverride = (slug: string, patch: Partial<MiniAppOverrideConfig>) => {
    setDraftConfig((prev) => {
      if (!prev) return prev;
      const existing = prev.overrides[slug] || {};
      return {
        ...prev,
        overrides: {
          ...prev.overrides,
          [slug]: {
            ...existing,
            ...patch,
          },
        },
      };
    });
  };

  const handleSaveConfig = async () => {
    if (!draftConfig) return;
    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/apps/config', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(draftConfig),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to save configuration');
      setFeedback('Mini-Apps governance, model overrides, and cost rates saved and applied live.');
      await loadAllData(period);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save Mini-Apps configuration');
    } finally {
      setSaving(false);
    }
  };

  const loadInspectorTraces = useCallback(
    async (slugOverride?: string) => {
      setLoadingTraces(true);
      try {
        const token = await getAccessToken();
        const slugParam = (slugOverride ?? inspectorFilterSlug).trim();
        const qs = slugParam ? `?slug=${encodeURIComponent(slugParam)}` : '';
        const res = await fetch(`/api/admin/apps/inspector-traces${qs}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) return;
        const json = (await res.json()) as { traces?: AppExperienceInspectorTrace[] };
        const list = Array.isArray(json.traces) ? json.traces : [];
        setInspectorTraces(list);
        if (list.length > 0) {
          setSelectedTraceId((prev) => (prev && list.some((t) => t.traceId === prev) ? prev : list[0].traceId));
        } else {
          setSelectedTraceId(null);
        }
      } catch {
        // Non-fatal
      } finally {
        setLoadingTraces(false);
      }
    },
    [getAccessToken, inspectorFilterSlug]
  );

  const handleClearInspectorTraces = async () => {
    try {
      const token = await getAccessToken();
      const slugParam = inspectorFilterSlug.trim();
      const qs = slugParam ? `?slug=${encodeURIComponent(slugParam)}` : '';
      await fetch(`/api/admin/apps/inspector-traces${qs}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      setInspectorTraces([]);
      setSelectedTraceId(null);
      setFeedback(slugParam ? `Cleared Inspector traces for "${slugParam}".` : 'Cleared all Apps Inspector traces.');
    } catch {
      setError('Failed to clear Inspector traces.');
    }
  };

  const loadSpecialistSlugs = useCallback(async () => {
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/apps/specialist-slugs', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const json = (await res.json()) as {
        slugs?: Array<{ slug: string; displayName: string; category: string; isActive: boolean }>;
      };
      setSpecialistSlugs(Array.isArray(json.slugs) ? json.slugs : []);
    } catch {
      // Non-fatal
    }
  }, [getAccessToken]);

  useEffect(() => {
    if (subTab === 'inspector') {
      void loadInspectorTraces();
    }
    if (subTab === 'manager' && editorTab === 'prompts' && specialistSlugs.length === 0) {
      void loadSpecialistSlugs();
    }
  }, [subTab, editorTab, loadInspectorTraces, loadSpecialistSlugs, specialistSlugs.length]);

  const updateAppIntelligenceDraft = (slug: string, patch: Partial<AppIntelligenceConfig>) => {
    setDraftConfig((prev) => {
      if (!prev) return prev;
      const currentIntel = normalizeAppIntelligenceConfig(prev.overrides[slug]?.intelligence, slug);
      return {
        ...prev,
        overrides: {
          ...prev.overrides,
          [slug]: {
            ...(prev.overrides[slug] || {}),
            intelligence: { ...currentIntel, ...patch },
          },
        },
      };
    });
  };

  const handleSaveAppIntelligence = async (slug: string) => {
    if (!draftConfig) return;
    setSavingIntel(true);
    setError(null);
    setFeedback(null);
    try {
      const token = await getAccessToken();
      const normalized = normalizeAppIntelligenceConfig(draftConfig.overrides[slug]?.intelligence, slug);
      const nextPayload: MiniAppsGovernanceConfig = {
        ...draftConfig,
        overrides: {
          ...draftConfig.overrides,
          [slug]: {
            ...(draftConfig.overrides[slug] || {}),
            intelligence: normalized,
          },
        },
      };
      const res = await fetch('/api/admin/apps/config', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(nextPayload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to save Vedic Intelligence config');
      setDraftConfig(nextPayload);
      setFeedback(`Saved Vedic Intelligence pipeline for "${slug}" (${normalized.execution_mode}).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save Vedic Intelligence config');
    } finally {
      setSavingIntel(false);
    }
  };

  const handleClearCache = async (appSlug?: string) => {
    setClearingSlug(appSlug || '__all__');
    setError(null);
    setFeedback(null);
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/apps/cache-clear', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(appSlug ? { appSlug } : {}),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to clear cache');
      setConfirmClearAll(false);
      setFeedback(
        appSlug
          ? `Cleared cached readings for "${appSlug}". Next visit will generate a fresh reading.`
          : 'Cleared all cached Mini-App outputs across server memory and Supabase.'
      );
      await loadAllData(period);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Cache clear failed');
    } finally {
      setClearingSlug(null);
    }
  };

  if (loading && !data && !managerData) {
    return (
      <div className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-10 text-center text-sm text-[#8B8275]">
        Loading Mini-Apps manager, prompts, and token economics...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header + Sub-tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1.5 rounded-2xl bg-[#F1ECE3] p-1.5">
          <button
            type="button"
            onClick={() => setSubTab('manager')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'manager'
                ? 'bg-[#FDFBF7] text-[#3D3830] shadow-xs'
                : 'text-[#5C5449] hover:text-[#3D3830]'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            <span>Apps Manager ({managerData?.apps.length ?? data?.summary.totalAppsCount ?? 0})</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('categories')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'categories'
                ? 'bg-[#FDFBF7] text-[#3D3830] shadow-xs'
                : 'text-[#5C5449] hover:text-[#3D3830]'
            }`}
          >
            <FolderTree className="h-3.5 w-3.5" />
            <span>Categories ({managerData?.categories.length ?? 0})</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('analytics')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'analytics'
                ? 'bg-[#FDFBF7] text-[#3D3830] shadow-xs'
                : 'text-[#5C5449] hover:text-[#3D3830]'
            }`}
          >
            <BarChart3 className="h-3.5 w-3.5" />
            <span>Usage &amp; Economics</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('governance')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'governance'
                ? 'bg-[#FDFBF7] text-[#3D3830] shadow-xs'
                : 'text-[#5C5449] hover:text-[#3D3830]'
            }`}
          >
            <Sliders className="h-3.5 w-3.5" />
            <span>
              Global Caps ({data?.summary.activeAppsCount ?? 0}/{data?.summary.totalAppsCount ?? 0})
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('inspector')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'inspector'
                ? 'bg-[#FDFBF7] text-[#3D3830] shadow-xs'
                : 'text-[#5C5449] hover:text-[#3D3830]'
            }`}
          >
            <Activity className="h-3.5 w-3.5" />
            <span>Inspector</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          {subTab === 'manager' && (
            <button
              type="button"
              onClick={startCreateNewApp}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-4 py-2 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>New App</span>
            </button>
          )}

          {subTab === 'analytics' && (
            <div className="flex items-center gap-1 rounded-xl bg-[#F1ECE3] p-1">
              {(
                [
                  { id: '7', label: '7d' },
                  { id: '30', label: '30d' },
                  { id: 'all', label: 'All Time' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPeriod(opt.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    period === opt.id
                      ? 'bg-[#4A453D] text-[#FAF7F2]'
                      : 'text-[#5C5449] hover:text-[#3D3830]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}

          {subTab === 'governance' && (
            <button
              type="button"
              disabled={saving || !draftConfig}
              onClick={() => void handleSaveConfig()}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-4 py-2 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{saving ? 'Saving...' : 'Save Changes'}</span>
            </button>
          )}

          {subTab === 'manager' && (
            <button
              type="button"
              onClick={() => setImportExportOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#B8965A]/35 bg-[#F7F1E5] px-3.5 py-2 text-xs font-medium text-[#7A5E2B] hover:bg-[#EFE6D4] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileJson className="h-3.5 w-3.5" />
              <span>Import / Export</span>
            </button>
          )}

          <button
            type="button"
            disabled={loading}
            onClick={() => void loadAllData(period)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-3.5 py-2 text-xs font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-[#7A3E36]/25 bg-[#7A3E36]/8 px-4 py-3 text-xs text-[#7A3E36]">
          {error}
        </div>
      )}

      {feedback && (
        <div className="rounded-2xl border border-[#2D6A4F]/25 bg-[#2D6A4F]/8 px-4 py-3 text-xs text-[#2D6A4F] flex items-center gap-2">
          <Check className="h-4 w-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {data?.usageTableMissing && (
        <div className="rounded-2xl border border-[#B8965A]/45 bg-[#B8965A]/12 p-4 text-xs text-[#3D3830] flex items-start gap-3">
          <AlertTriangle className="h-4 w-4 text-[#8B7355] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold">Migration 007 Required for Persistent App Usage &amp; Cache Logs</p>
            <p className="text-[#5C5449]">
              Run{' '}
              <code className="font-mono text-[11px] bg-[#FAF7F2] px-1.5 py-0.5 rounded">
                supabase/migrations/007_mini_apps_and_usage.sql
              </code>{' '}
              in Supabase SQL Editor to persist Mini-App runs, cache hits, and OpenRouter token economics across deploys.
            </p>
          </div>
        </div>
      )}

      {/* Observatory Night Unit Economics Strip (visible on Analytics & Governance) */}
      {data && (subTab === 'analytics' || subTab === 'governance') && (
        <section className="rounded-3xl bg-gradient-to-br from-[#1F2229] to-[#292D36] p-6 sm:p-7 text-[#F4EFE6]">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-5">
            <div>
              <p className="text-xs text-[#F4EFE6]/65">Total App Runs</p>
              <p className="font-mono text-2xl font-medium tabular-nums mt-1 text-[#F4EFE6]">
                {data.summary.totalRuns.toLocaleString()}
              </p>
              <p className="text-[11px] text-[#F4EFE6]/55 mt-0.5 font-mono tabular-nums">
                {data.summary.uniqueUsers} active {data.summary.uniqueUsers === 1 ? 'member' : 'members'}
              </p>
            </div>

            <div>
              <p className="text-xs text-[#F4EFE6]/65">Cache Efficiency</p>
              <p className="font-mono text-2xl font-medium tabular-nums mt-1 text-[#B8965A]">
                {data.summary.cacheHitRate}%
              </p>
              <p className="text-[11px] text-[#F4EFE6]/55 mt-0.5 font-mono tabular-nums">
                {data.summary.cacheHits.toLocaleString()} cached · {data.summary.liveRuns.toLocaleString()} live
              </p>
            </div>

            <div>
              <p className="text-xs text-[#F4EFE6]/65">Total Tokens</p>
              <p className="font-mono text-2xl font-medium tabular-nums mt-1 text-[#F4EFE6]">
                {formatCompactTokens(data.summary.totalTokens)}
              </p>
              <p className="text-[11px] text-[#F4EFE6]/55 mt-0.5 font-mono tabular-nums">
                In {formatCompactTokens(data.summary.totalTokensIn)} · Out{' '}
                {formatCompactTokens(data.summary.totalTokensOut)}
              </p>
            </div>

            <div>
              <p className="text-xs text-[#F4EFE6]/65">Est. OpenRouter Spend</p>
              <p className="font-mono text-2xl font-medium tabular-nums mt-1 text-[#F4EFE6]">
                {formatUsd(data.summary.estimatedCostUsd)}
              </p>
              <p className="text-[11px] text-[#F4EFE6]/55 mt-0.5 font-mono tabular-nums">
                {formatUsd(data.summary.avgCostPerActiveUserUsd)} / active user
              </p>
            </div>

            <div>
              <p className="text-xs text-[#F4EFE6]/65">95% Margin Benchmark</p>
              <p className="font-mono text-2xl font-medium tabular-nums mt-1 text-[#B8965A]">
                {formatUsd(data.summary.ninetyFiveMarginTargetPerUserUsd)}
              </p>
              <p className="text-[11px] text-[#F4EFE6]/55 mt-0.5">Implied monthly ARPU target</p>
            </div>

            <div>
              <p className="text-xs text-[#F4EFE6]/65">Cached Briefs Stored</p>
              <p className="font-mono text-2xl font-medium tabular-nums mt-1 text-[#F4EFE6]">
                {data.summary.totalCachedEntries.toLocaleString()}
              </p>
              <p className="text-[11px] text-[#F4EFE6]/55 mt-0.5 truncate">
                {data.effectiveDefaultModel}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* SUB-TAB 1: COMPLETE APPS MANAGER (CRUD + PROMPTS + ORDERING) */}
      {subTab === 'manager' && managerData && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT PANE: ORDERED APPS ROSTER */}
          <section className="lg:col-span-4 rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] overflow-hidden">
            <div className="p-4 border-b border-[#3D3830]/10 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-cc-display text-xl font-medium text-[#3D3830]">
                    Display Order &amp; Apps
                  </h2>
                  <p className="text-[11px] text-[#8B8275]">
                    {canReorderApps
                      ? 'Drag rows or use ↑ ↓ to reorder how apps appear in the user hub.'
                      : 'Clear search & category filter to drag & reorder display sequence.'}
                  </p>
                </div>
                {managerData.storageSource !== 'tables' && (
                  <span
                    className="rounded-lg bg-[#F1ECE3] px-2 py-1 text-[10px] font-mono text-[#5C5449]"
                    title="Persisted via platform settings until migration 016 is executed"
                  >
                    Live Sync
                  </span>
                )}
              </div>

              <div className="space-y-2">
                <div className="relative">
                  <Search className="h-3.5 w-3.5 text-[#8B8275] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={managerSearch}
                    onChange={(e) => setManagerSearch(e.target.value)}
                    placeholder="Search apps by name or slug..."
                    className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] pl-8 pr-3 py-2 text-xs text-[#3D3830] placeholder:text-[#8B8275] focus:outline-none focus:border-[#3D3830]/35"
                  />
                </div>
                <CustomSelect
                  value={managerCategoryFilter}
                  onChange={setManagerCategoryFilter}
                  options={categoryFilterOptions}
                  ariaLabel="Filter managed apps by category"
                  size="sm"
                  surface="canvas"
                />
              </div>
            </div>

            <div className="max-h-[680px] overflow-y-auto divide-y divide-[#3D3830]/8">
              {managerFilteredApps.length === 0 ? (
                <div className="p-6 text-center text-xs text-[#8B8275]">
                  No apps match the current search or category filter.
                </div>
              ) : (
                managerFilteredApps.map((app) => {
                  const fullIndex = managerData.apps.findIndex((a) => a.slug === app.slug);
                  const isSelected = !isCreatingNew && selectedSlug === app.slug;
                  const isDragOver = canReorderApps && dragOverAppIdx === fullIndex;

                  return (
                    <div
                      key={app.slug}
                      draggable={canReorderApps && !reorderingApps}
                      onDragStart={() => {
                        if (canReorderApps) setDraggedAppIdx(fullIndex);
                      }}
                      onDragOver={(e) => {
                        if (!canReorderApps) return;
                        e.preventDefault();
                        if (dragOverAppIdx !== fullIndex) setDragOverAppIdx(fullIndex);
                      }}
                      onDragLeave={() => {
                        if (dragOverAppIdx === fullIndex) setDragOverAppIdx(null);
                      }}
                      onDrop={(e) => {
                        if (!canReorderApps) return;
                        e.preventDefault();
                        if (draggedAppIdx !== null && draggedAppIdx !== fullIndex) {
                          void handleMoveAppToIndex(draggedAppIdx, fullIndex);
                        }
                        setDraggedAppIdx(null);
                        setDragOverAppIdx(null);
                      }}
                      onDragEnd={() => {
                        setDraggedAppIdx(null);
                        setDragOverAppIdx(null);
                      }}
                      className={`flex items-center gap-2 px-3 py-3 transition-colors border-l-2 ${
                        isDragOver
                          ? 'border-l-[#B8965A] bg-[#B8965A]/12'
                          : isSelected
                          ? 'border-l-[#3D3830] bg-[#F1ECE3]'
                          : 'border-l-transparent hover:bg-[#FAF7F2]'
                      }`}
                    >
                      {canReorderApps && (
                        <span
                          title="Drag to reorder app"
                          className="cursor-grab text-[#8B8275] hover:text-[#3D3830] shrink-0"
                        >
                          <GripVertical className="h-4 w-4" />
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => selectExistingApp(app.slug)}
                        className="flex-1 min-w-0 flex items-center gap-3 text-left cursor-pointer"
                      >
                        <div
                          className={`h-9 w-9 rounded-xl border overflow-hidden flex items-center justify-center shrink-0 ${
                            app.isActive
                              ? 'bg-[#FAF7F2] border-[#3D3830]/15 text-[#3D3830]'
                              : 'bg-[#F1ECE3] border-[#3D3830]/10 text-[#8B8275] opacity-65 grayscale-[35%]'
                          }`}
                        >
                          {(() => {
                            const displayIcon = resolveAdminAppDisplayIcon(app.slug, app.iconUrl);
                            return displayIcon ? (
                              <img
                                src={displayIcon}
                                alt={`${app.title} icon`}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              renderMiniAppIcon(app.iconKey, 'h-4 w-4')
                            );
                          })()}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <p
                              className={`text-xs font-medium truncate ${
                                app.isActive ? 'text-[#3D3830]' : 'text-[#8B8275] line-through'
                              }`}
                            >
                              {app.title}
                            </p>
                            {!app.isBuiltIn && (
                              <span className="text-[10px] font-medium text-[#8B7355] shrink-0">
                                · Custom
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-[#8B8275] truncate">
                            {app.categoryLabel}
                            {app.tradition === 'vedic' ? ' · Vedic' : app.tradition === 'western' ? ' · Western' : app.tradition === 'universal' ? ' · Universal' : ''}
                            {app.outputFormat === 'structured_dossier' ? ' · Dossier' : ''}
                            {app.creditCost && app.creditCost > 0 ? ` · ${app.creditCost} cr` : ''}
                            {!app.isActive ? ' · Paused' : ''}
                          </p>
                        </div>
                      </button>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          disabled={duplicatingAppSlug === app.slug}
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleDuplicateApp(app.slug, app.title);
                          }}
                          title="Open unsaved copy in editor (saves only when you save)"
                          aria-label={`Duplicate ${app.title}`}
                          className="h-7 w-7 rounded-lg border border-[#3D3830]/12 bg-[#FAF7F2] flex items-center justify-center text-[#5C5449] hover:text-[#3D3830] hover:bg-[#EAE3D7] disabled:opacity-45 cursor-pointer"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={app.isActive}
                          aria-label={`${app.isActive ? 'Disable' : 'Enable'} ${app.title}`}
                          title={app.isActive ? 'Enabled — click to disable' : 'Disabled — click to enable'}
                          disabled={togglingAppSlug === app.slug}
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleToggleAppActive(app);
                          }}
                          className={`relative inline-flex h-5 w-9 items-center rounded-full p-0.5 transition-colors shrink-0 cursor-pointer disabled:opacity-50 ${
                            app.isActive ? 'bg-[#4A453D]' : 'bg-[#D6CEC0]'
                          }`}
                        >
                          <span
                            className={`h-4 w-4 rounded-full bg-[#FDFBF7] shadow-xs transition-transform ${
                              app.isActive ? 'translate-x-4' : 'translate-x-0'
                            }`}
                          />
                        </button>
                        {canReorderApps && (
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              disabled={fullIndex === 0 || reorderingApps}
                              onClick={() => void handleMoveApp(fullIndex, -1)}
                              aria-label={`Move ${app.title} up`}
                              className="h-7 w-7 rounded-lg border border-[#3D3830]/12 bg-[#FAF7F2] flex items-center justify-center text-[#5C5449] hover:text-[#3D3830] hover:bg-[#EAE3D7] disabled:opacity-30 cursor-pointer disabled:cursor-default"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={fullIndex === managerData.apps.length - 1 || reorderingApps}
                              onClick={() => void handleMoveApp(fullIndex, 1)}
                              aria-label={`Move ${app.title} down`}
                              className="h-7 w-7 rounded-lg border border-[#3D3830]/12 bg-[#FAF7F2] flex items-center justify-center text-[#5C5449] hover:text-[#3D3830] hover:bg-[#EAE3D7] disabled:opacity-30 cursor-pointer disabled:cursor-default"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>

          {/* RIGHT PANE: APP & PROMPT EDITOR */}
          <section className="lg:col-span-8 rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] overflow-hidden">
            {!editorDraft ? (
              <div className="p-10 text-center text-sm text-[#8B8275]">
                Select an app on the left or click <strong className="text-[#3D3830]">New App</strong> to configure details, icon, category, and prompts.
              </div>
            ) : (
              <div>
                {/* Editor Header */}
                <div className="p-5 sm:p-6 border-b border-[#3D3830]/10 flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="h-11 w-11 rounded-2xl overflow-hidden bg-[#F1ECE3] border border-[#3D3830]/12 flex items-center justify-center text-[#3D3830] shrink-0">
                      {(() => {
                        const headerIcon = resolveAdminAppDisplayIcon(
                          selectedApp?.slug || editorDraft.slug,
                          editorDraft.iconUrl
                        );
                        return headerIcon ? (
                          <img
                            src={headerIcon}
                            alt={`${editorDraft.title || 'App'} icon`}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          renderMiniAppIcon(editorDraft.iconKey, 'h-5 w-5')
                        );
                      })()}
                    </div>
                    <div className="min-w-0">
                      <h2 className="font-cc-display text-2xl font-medium text-[#3D3830] truncate">
                        {isCreatingNew
                          ? editorDraft.title.trim() || 'Create New Mini-App'
                          : editorDraft.title}
                      </h2>
                      <p className="text-xs font-mono text-[#8B8275] truncate">
                        {isCreatingNew
                          ? `Slug: ${editorDraft.slug || slugifyAppTitle(editorDraft.title) || 'auto-generated'}`
                          : `${selectedApp?.slug} · ${selectedApp?.isBuiltIn ? 'Built-in App' : 'Custom App'}`}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={editorDraft.isActive}
                      disabled={!isCreatingNew && selectedApp ? togglingAppSlug === selectedApp.slug : false}
                      onClick={() => {
                        if (!isCreatingNew && selectedApp) {
                          void handleToggleAppActive(selectedApp, !editorDraft.isActive);
                        } else {
                          setEditorDraft({ ...editorDraft, isActive: !editorDraft.isActive });
                        }
                      }}
                      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer disabled:opacity-50 ${
                        editorDraft.isActive
                          ? 'border-[#3D3830]/18 bg-[#FAF7F2] text-[#3D3830] hover:bg-[#F1ECE3]'
                          : 'border-[#7A3E36]/25 bg-[#F6ECE9] text-[#7A3E36] hover:bg-[#EFDFDB]'
                      }`}
                    >
                      <span
                        className={`relative inline-flex h-4 w-7 items-center rounded-full p-0.5 transition-colors ${
                          editorDraft.isActive ? 'bg-[#4A453D]' : 'bg-[#C9BEB0]'
                        }`}
                      >
                        <span
                          className={`h-3 w-3 rounded-full bg-[#FDFBF7] shadow-xs transition-transform ${
                            editorDraft.isActive ? 'translate-x-3' : 'translate-x-0'
                          }`}
                        />
                      </span>
                      <span>
                        {!isCreatingNew && selectedApp && togglingAppSlug === selectedApp.slug
                          ? 'Updating...'
                          : editorDraft.isActive
                          ? 'Enabled'
                          : 'Disabled'}
                      </span>
                    </button>

                    {!isCreatingNew && selectedApp && selectedApp.cacheScope !== 'none' && (
                      <button
                        type="button"
                        disabled={clearingSlug === selectedApp.slug}
                        onClick={() => void handleClearCache(selectedApp.slug)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-1.5 text-xs font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <Database className="h-3.5 w-3.5" />
                        <span>
                          {clearingSlug === selectedApp.slug ? 'Clearing...' : 'Flush Cache'}
                        </span>
                      </button>
                    )}

                    {!isCreatingNew && selectedApp && (
                      <button
                        type="button"
                        disabled={duplicatingAppSlug === selectedApp.slug}
                        onClick={() => void handleDuplicateApp(selectedApp.slug, selectedApp.title)}
                        title="Open an unsaved copy in the editor (saves only when you save)"
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-1.5 text-xs font-medium text-[#3D3830] hover:bg-[#EAE3D7] transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        <span>
                          {duplicatingAppSlug === selectedApp.slug ? 'Copying…' : 'Duplicate'}
                        </span>
                      </button>
                    )}

                    {!isCreatingNew && selectedApp && (
                      confirmDeleteApp ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={deletingApp}
                            onClick={() => void handleDeleteApp()}
                            className="inline-flex items-center gap-1 rounded-full bg-[#7A3E36] px-3.5 py-1.5 text-xs font-medium text-[#FAF7F2] hover:opacity-90 cursor-pointer disabled:opacity-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>{deletingApp ? 'Deleting...' : 'Confirm Delete'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteApp(false)}
                            className="rounded-full border border-[#3D3830]/15 px-3 py-1.5 text-xs text-[#5C5449] hover:text-[#3D3830] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteApp(true)}
                          className="inline-flex items-center gap-1.5 rounded-full border border-[#7A3E36]/25 bg-[#FAF7F2] px-3.5 py-1.5 text-xs font-medium text-[#7A3E36] hover:bg-[#7A3E36]/10 transition-colors cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Delete</span>
                        </button>
                      )
                    )}
                  </div>
                </div>

                {/* Inner Editor Switcher (Simplified 2-tab workflow with 1 unified Save) */}
                <div className="px-5 sm:px-6 pt-4 border-b border-[#3D3830]/10 flex items-center gap-4">
                  <button
                    type="button"
                    onClick={() => setEditorTab('general')}
                    className={`pb-3 text-xs font-medium border-b-2 transition-colors cursor-pointer ${
                      editorTab === 'general'
                        ? 'border-[#3D3830] text-[#3D3830]'
                        : 'border-transparent text-[#8B8275] hover:text-[#3D3830]'
                    }`}
                  >
                    General &amp; Experience
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditorTab('prompts')}
                    className={`pb-3 text-xs font-medium border-b-2 transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
                      editorTab === 'prompts'
                        ? 'border-[#3D3830] text-[#3D3830]'
                        : 'border-transparent text-[#8B8275] hover:text-[#3D3830]'
                    }`}
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Intelligence &amp; Prompt</span>
                  </button>
                </div>

                {/* EDITOR BODY */}
                <div className="p-5 sm:p-6 space-y-6">
                  {editorTab === 'general' ? (
                    <div className="space-y-5">
                      {/* App Icon (DP) Manager — surfaced at top of General & Experience */}
                      {(() => {
                        const effectiveSlug = selectedApp?.slug || editorDraft.slug;
                        const hasCustomIcon = Boolean(editorDraft.iconUrl.trim());
                        const defaultBuiltInIcon = effectiveSlug ? getBuiltInAppIconUrl(effectiveSlug) : null;
                        const previewIcon = resolveAdminAppDisplayIcon(effectiveSlug, editorDraft.iconUrl);
                        const sourceLabel = hasCustomIcon
                          ? 'Custom DP'
                          : defaultBuiltInIcon
                          ? 'Default Supabase DP'
                          : 'Fallback Vector Icon';

                        return (
                          <div className="space-y-2.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <label className="block text-xs font-medium text-[#5C5449]">
                                  App Icon (DP)
                                </label>
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                                    hasCustomIcon
                                      ? 'bg-[#B8965A]/15 text-[#7B5D2E]'
                                      : defaultBuiltInIcon
                                      ? 'bg-[#EAE3D7] text-[#5C5449]'
                                      : 'bg-[#F1ECE3] text-[#8B8275]'
                                  }`}
                                >
                                  {sourceLabel}
                                </span>
                              </div>
                              {hasCustomIcon && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setAppIconUploadError(null);
                                    setEditorDraft({ ...editorDraft, iconUrl: '' });
                                  }}
                                  className="inline-flex items-center gap-1 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-2.5 py-1 text-[11px] font-medium text-[#7A3E36] hover:bg-[#F1ECE3] transition-colors cursor-pointer"
                                >
                                  <X className="h-3 w-3" />
                                  <span>{defaultBuiltInIcon ? 'Reset to Default DP' : 'Clear Image'}</span>
                                </button>
                              )}
                            </div>

                            <div className="flex flex-col sm:flex-row sm:items-center gap-3 rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-3">
                              <div
                                className="h-14 w-14 rounded-2xl overflow-hidden bg-[#F1ECE3] flex items-center justify-center text-[#5C5449] shrink-0"
                                style={{
                                  boxShadow:
                                    '0 3px 8px rgba(61,56,48,0.14), inset 0 1px 0 rgba(255,252,245,0.7), inset 0 0 0 1px rgba(184,150,90,0.32)',
                                }}
                              >
                                {previewIcon ? (
                                  <img
                                    src={previewIcon}
                                    alt="App icon preview"
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  renderMiniAppIcon(editorDraft.iconKey, 'h-6 w-6')
                                )}
                              </div>

                              <div className="flex-1 min-w-0 space-y-2">
                                <div className="flex flex-wrap items-center gap-2">
                                  <label className="inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-3.5 py-1.5 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] transition-colors cursor-pointer">
                                    <Upload className="h-3.5 w-3.5" />
                                    <span>{uploadingAppIcon ? 'Processing…' : 'Upload App Icon'}</span>
                                    <input
                                      type="file"
                                      accept="image/png,image/jpeg,image/webp"
                                      className="hidden"
                                      disabled={uploadingAppIcon}
                                      onChange={async (e) => {
                                        const file = e.target.files?.[0];
                                        e.target.value = '';
                                        if (!file) return;
                                        setAppIconUploadError(null);
                                        if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
                                          setAppIconUploadError('Please upload a PNG, JPEG, or WebP icon image.');
                                          return;
                                        }
                                        setUploadingAppIcon(true);
                                        try {
                                          const objectUrl = URL.createObjectURL(file);
                                          const dataUrl = await new Promise<string>((resolve, reject) => {
                                            const img = new Image();
                                            img.onload = () => {
                                              try {
                                                const size = 320;
                                                const canvas = document.createElement('canvas');
                                                canvas.width = size;
                                                canvas.height = size;
                                                const ctx = canvas.getContext('2d');
                                                if (!ctx) {
                                                  reject(new Error('Canvas context unavailable'));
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
                                          const res = await fetch('/api/admin/apps/upload-icon', {
                                            method: 'POST',
                                            headers: {
                                              'Content-Type': 'application/json',
                                              Authorization: `Bearer ${token}`,
                                            },
                                            body: JSON.stringify({ dataUrl }),
                                          });
                                          const body = await res.json().catch(() => ({}));
                                          if (!res.ok || !body.icon_url) {
                                            throw new Error(body.error || 'Failed to upload app icon.');
                                          }
                                          setEditorDraft((prev) =>
                                            prev ? { ...prev, iconUrl: body.icon_url } : prev
                                          );
                                          setFeedback('App icon cropped (320×320) and attached — click Save Changes to apply.');
                                        } catch (err) {
                                          setAppIconUploadError(
                                            err instanceof Error ? err.message : 'App icon upload failed.'
                                          );
                                        } finally {
                                          setUploadingAppIcon(false);
                                        }
                                      }}
                                    />
                                  </label>
                                  <span className="text-[11px] text-[#8B8275]">
                                    PNG, JPEG, or WebP · auto-cropped square · click Save Changes to publish
                                  </span>
                                </div>

                                <input
                                  type="text"
                                  value={editorDraft.iconUrl}
                                  onChange={(e) => {
                                    setAppIconUploadError(null);
                                    setEditorDraft({ ...editorDraft, iconUrl: e.target.value });
                                  }}
                                  placeholder={
                                    defaultBuiltInIcon
                                      ? `Using default DP (${defaultBuiltInIcon}) — paste URL to override`
                                      : 'Or paste an image URL (https://...)'
                                  }
                                  className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-xs text-[#3D3830] placeholder:text-[#8B8275] focus:outline-none focus:ring-1 focus:ring-[#B8965A]"
                                />

                                {appIconUploadError && (
                                  <p className="text-[11px] text-[#7A3E36]">{appIconUploadError}</p>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })()}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <label className="block text-xs font-medium text-[#5C5449]">
                            App Name (Displayed on Cards)
                          </label>
                          <input
                            type="text"
                            value={editorDraft.title}
                            onChange={(e) => {
                              const nextTitle = e.target.value;
                              setEditorDraft((prev) => {
                                if (!prev) return prev;
                                return {
                                  ...prev,
                                  title: nextTitle,
                                  slug:
                                    isCreatingNew && !slugTouched
                                      ? slugifyAppTitle(nextTitle)
                                      : prev.slug,
                                };
                              });
                            }}
                            placeholder="e.g. Daily Horoscope"
                            className="w-full min-h-[42px] rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 text-sm text-[#3D3830] focus:outline-none focus:border-[#3D3830]/35"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="block text-xs font-medium text-[#5C5449]">
                            Short Title
                          </label>
                          <input
                            type="text"
                            value={editorDraft.shortTitle}
                            onChange={(e) =>
                              setEditorDraft({ ...editorDraft, shortTitle: e.target.value })
                            }
                            placeholder="Compact label"
                            className="w-full min-h-[42px] rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 text-sm text-[#3D3830] focus:outline-none focus:border-[#3D3830]/35"
                          />
                        </div>
                      </div>

                      {isCreatingNew && (
                        <div className="space-y-1.5">
                          <label className="block text-xs font-medium text-[#5C5449]">
                            URL Slug (Unique identifier)
                          </label>
                          <input
                            type="text"
                            value={editorDraft.slug}
                            onChange={(e) => {
                              setSlugTouched(true);
                              setEditorDraft({
                                ...editorDraft,
                                slug: slugifyAppTitle(e.target.value),
                              });
                            }}
                            placeholder="e.g. annual-solar-return"
                            className="w-full min-h-[42px] rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 text-sm font-mono text-[#3D3830] focus:outline-none focus:border-[#3D3830]/35"
                          />
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="space-y-1.5">
                          <label className="block text-xs font-medium text-[#5C5449]">
                            Category
                          </label>
                          <CustomSelect
                            value={editorDraft.category}
                            onChange={(val) => setEditorDraft({ ...editorDraft, category: val })}
                            options={categorySelectOptions}
                            ariaLabel="Select app category"
                            surface="canvas"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="block text-xs font-medium text-[#5C5449]">
                            App Template
                          </label>
                          <CustomSelect
                            value={editorDraft.template}
                            onChange={(val) =>
                              setEditorDraft({
                                ...editorDraft,
                                template: val as MiniAppTemplate,
                              })
                            }
                            options={
                              isCreatingNew ||
                              (selectedApp &&
                                selectedApp.template !== 'domain_explorer' &&
                                selectedApp.template !== 'guided_quiz')
                                ? CUSTOM_APP_TEMPLATE_OPTIONS
                                : TEMPLATE_OPTIONS
                            }
                            ariaLabel="Select app template"
                            surface="canvas"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="block text-xs font-medium text-[#5C5449]">
                            Cache Behavior
                          </label>
                          <CustomSelect
                            value={editorDraft.cacheScope}
                            onChange={(val) =>
                              setEditorDraft({
                                ...editorDraft,
                                cacheScope: val as AppEditorDraft['cacheScope'],
                              })
                            }
                            options={CACHE_SCOPE_OPTIONS}
                            ariaLabel="Select cache behavior"
                            surface="canvas"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="block text-xs font-medium text-[#5C5449]">
                            Read Estimate
                          </label>
                          <input
                            type="text"
                            value={editorDraft.estimatedRead}
                            onChange={(e) =>
                              setEditorDraft({ ...editorDraft, estimatedRead: e.target.value })
                            }
                            placeholder="2 min read"
                            className="w-full min-h-[42px] rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 text-sm text-[#3D3830] focus:outline-none focus:border-[#3D3830]/35"
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-xs font-medium text-[#5C5449]">
                          OpenRouter Model Override
                        </label>
                        <CustomSelect
                          value={editorDraft.modelId}
                          onChange={(val) => setEditorDraft({ ...editorDraft, modelId: val })}
                          options={appModelOptions}
                          ariaLabel="Model override for this app"
                          surface="canvas"
                        />
                      </div>

                      {draftConfig && (() => {
                        const intelKey = editorDraft.slug || '__new__';
                        const intel = normalizeAppIntelligenceConfig(
                          draftConfig.overrides[intelKey]?.intelligence,
                          editorDraft.slug
                        );
                        return (
                          <div className="rounded-2xl border border-[#E5DCCB] bg-[#FAF7F2] p-4 space-y-3">
                            <p className="text-xs font-semibold text-[#2F2821]">
                              Tradition, Output Format &amp; Credit Pricing
                            </p>
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                              <div className="space-y-1">
                                <label className="block text-[11px] font-medium text-[#5C5449]">
                                  Astrology Tradition
                                </label>
                                <CustomSelect
                                  value={intel.tradition}
                                  onChange={(v) =>
                                    updateAppIntelligenceDraft(intelKey, {
                                      tradition: v as AppTradition,
                                    })
                                  }
                                  options={[
                                    { value: 'vedic', label: 'Vedic Only (Recommended)' },
                                    { value: 'both', label: 'Both Vedic & Western' },
                                    { value: 'western', label: 'Western Only' },
                                    { value: 'universal', label: 'Universal (Non-Astrological)' },
                                  ]}
                                  ariaLabel="Astrology Tradition"
                                  size="sm"
                                  surface="elevated"
                                />
                              </div>

                              <div className="space-y-1">
                                <label className="block text-[11px] font-medium text-[#5C5449]">
                                  Default Output Format
                                </label>
                                <CustomSelect
                                  value={intel.output_format}
                                  onChange={(v) =>
                                    updateAppIntelligenceDraft(intelKey, {
                                      output_format: v as AppOutputFormat,
                                    })
                                  }
                                  options={[
                                    { value: 'narrative', label: 'Narrative Essay' },
                                    { value: 'structured_dossier', label: 'Structured Dossier' },
                                  ]}
                                  ariaLabel="Default Output Format"
                                  size="sm"
                                  surface="elevated"
                                />
                              </div>

                              <div className="space-y-1">
                                <label className="block text-[11px] font-medium text-[#5C5449]">
                                  Credit Price (0 = Free)
                                </label>
                                <input
                                  type="number"
                                  min={0}
                                  max={100000}
                                  step={10}
                                  value={intel.credit_cost}
                                  onChange={(e) =>
                                    updateAppIntelligenceDraft(intelKey, {
                                      credit_cost: Math.max(0, Math.round(Number(e.target.value) || 0)),
                                    })
                                  }
                                  className="w-full min-h-[38px] rounded-xl border border-[#3D3830]/15 bg-[#FFFFFF] px-3 text-xs font-mono text-[#3D3830]"
                                />
                              </div>
                            </div>
                            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#4A453D]">
                              <input
                                type="checkbox"
                                checked={intel.allow_user_format_toggle}
                                onChange={(e) =>
                                  updateAppIntelligenceDraft(intelKey, {
                                    allow_user_format_toggle: e.target.checked,
                                  })
                                }
                                className="accent-[#4A453D]"
                              />
                              <span>Allow users to toggle between Narrative &amp; Structured Dossier</span>
                            </label>
                          </div>
                        );
                      })()}

                      <div className="space-y-1.5">
                        <label className="block text-xs font-medium text-[#5C5449]">
                          Tagline (Shown inside the App view)
                        </label>
                        <input
                          type="text"
                          value={editorDraft.tagline}
                          onChange={(e) =>
                            setEditorDraft({ ...editorDraft, tagline: e.target.value })
                          }
                          placeholder="Concise one-line subtitle..."
                          className="w-full min-h-[42px] rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 text-sm text-[#3D3830] focus:outline-none focus:border-[#3D3830]/35"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-xs font-medium text-[#5C5449]">
                          Description (Shown inside the App header &amp; details)
                        </label>
                        <textarea
                          rows={3}
                          value={editorDraft.description}
                          onChange={(e) =>
                            setEditorDraft({ ...editorDraft, description: e.target.value })
                          }
                          placeholder="Explain what this app explores and how it helps the user..."
                          className="w-full rounded-2xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#3D3830] focus:outline-none focus:border-[#3D3830]/35"
                        />
                      </div>

                      {editorDraft.template === 'form_reading' &&
                        (isCreatingNew || !BUILTIN_INTERACTIVE_SLUGS.has(editorDraft.slug)) && (
                          <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="space-y-1.5">
                              <label className="block text-xs font-medium text-[#5C5449]">
                                Form Input Prompt Label
                              </label>
                              <input
                                type="text"
                                value={editorDraft.inputLabel}
                                onChange={(e) =>
                                  setEditorDraft({ ...editorDraft, inputLabel: e.target.value })
                                }
                                placeholder="What question would you like to explore?"
                                className="w-full min-h-[40px] rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3 text-xs text-[#3D3830] focus:outline-none focus:border-[#3D3830]/35"
                              />
                            </div>
                            <div className="space-y-1.5">
                              <label className="block text-xs font-medium text-[#5C5449]">
                                Form Input Placeholder
                              </label>
                              <input
                                type="text"
                                value={editorDraft.inputPlaceholder}
                                onChange={(e) =>
                                  setEditorDraft({
                                    ...editorDraft,
                                    inputPlaceholder: e.target.value,
                                  })
                                }
                                placeholder="Describe the decision, date, or dream..."
                                className="w-full min-h-[40px] rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3 text-xs text-[#3D3830] focus:outline-none focus:border-[#3D3830]/35"
                              />
                            </div>
                          </div>
                        )}

                      {/* Icon Picker Grid */}
                      <div className="space-y-2">
                        <label className="block text-xs font-medium text-[#5C5449]">
                          Fallback Vector Icon
                        </label>
                        <div className="grid grid-cols-6 sm:grid-cols-11 gap-2">
                          {MINI_APP_ICON_OPTIONS.map((opt) => {
                            const active = editorDraft.iconKey === opt.key;
                            return (
                              <button
                                key={opt.key}
                                type="button"
                                title={opt.label}
                                onClick={() => setEditorDraft({ ...editorDraft, iconKey: opt.key })}
                                className={`h-10 rounded-xl border flex items-center justify-center transition-colors cursor-pointer ${
                                  active
                                    ? 'bg-[#4A453D] border-[#4A453D] text-[#FAF7F2]'
                                    : 'bg-[#FAF7F2] border-[#3D3830]/15 text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3]'
                                }`}
                              >
                                {renderMiniAppIcon(opt.key, 'h-4 w-4')}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Independent Wallpaper & Colour Theme Identity (Admin-only palette extraction) */}
                      {(() => {
                        const appearance = editorDraft.appearance;
                        const wallpaperUrl = appearance?.wallpaper?.url || '';
                        const wallpaperValidation = validateSafeWallpaperUrl(wallpaperUrl);
                        const wallpaperOpacity =
                          typeof appearance?.wallpaper?.opacity === 'number'
                            ? appearance.wallpaper.opacity
                            : DEFAULT_WALLPAPER_OPACITY;
                        const wallpaperDim =
                          typeof appearance?.wallpaper?.dim === 'number'
                            ? appearance.wallpaper.dim
                            : DEFAULT_WALLPAPER_DIM;
                        const wallpaperBlur =
                          typeof appearance?.wallpaper?.blur === 'number'
                            ? appearance.wallpaper.blur
                            : DEFAULT_WALLPAPER_BLUR;
                        const wallpaperBackdropMode: ExperienceBackdropMode =
                          resolveEffectiveBackdropMode(appearance, 'on');
                        const wallpaperScrimTone: ExperienceScrimTone =
                          appearance?.wallpaper?.scrim_tone || 'auto';
                        const wallpaperLuminance = appearance?.wallpaper?.luminance;
                        const colorThemeMode = appearance?.color_theme?.mode || 'default';
                        const themePalette = appearance?.color_theme?.palette || {};
                        const previewThemeStyle = buildExperienceThemeStyle(appearance, null, 'dark_obsidian');
                        const previewWallpaperLayer = buildExperienceWallpaperLayer(appearance);
                        const previewAmbientGradient = buildExperienceAmbientGradient(appearance, null);

                        return (
                          <div className="rounded-2xl border border-[rgba(61,56,48,0.12)] bg-[#FAF7F2] p-4 sm:p-5 space-y-4">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div className="flex items-start gap-2.5 min-w-0">
                                <Palette className="h-4 w-4 text-[#8B7355] mt-0.5 shrink-0" />
                                <div className="space-y-0.5 min-w-0">
                                  <h4 className="text-xs font-semibold text-[#3D3830]">
                                    Wallpaper &amp; Colour Theme Identity
                                  </h4>
                                  <p className="text-[11px] text-[#6E665B] leading-relaxed">
                                    Optional visual mood for this Mini-App’s header &amp; reading canvas. Wallpaper and colour mode are independent — never alters chart or semantic status colors.
                                  </p>
                                </div>
                              </div>
                              {appearance && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setAppPaletteNotice(null);
                                    updateAppAppearance(() => null);
                                  }}
                                  className="inline-flex items-center gap-1.5 rounded-full border border-[rgba(61,56,48,0.16)] bg-[#FFFFFF] px-3 py-1.5 text-[11px] font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#EFEAE0] transition-colors cursor-pointer shrink-0"
                                >
                                  <RotateCcw className="h-3 w-3" />
                                  <span>Reset to Default</span>
                                </button>
                              )}
                            </div>

                            {/* 1. Independent Wallpaper URL & Layer Controls */}
                            <div className="rounded-xl border border-[rgba(61,56,48,0.10)] bg-[#FFFFFF] p-3.5 space-y-3">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8B7355]">
                                  Background Wallpaper (Optional)
                                </span>
                                {wallpaperUrl && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setAppPaletteNotice(null);
                                      updateAppAppearance((prev) => ({
                                        ...(prev || {}),
                                        wallpaper: {
                                          url: null,
                                          opacity: wallpaperOpacity,
                                          dim: wallpaperDim,
                                          blur: wallpaperBlur,
                                          backdrop_mode: appearance?.wallpaper?.backdrop_mode,
                                          scrim_tone: wallpaperScrimTone,
                                          ...(wallpaperLuminance !== undefined
                                            ? { luminance: wallpaperLuminance }
                                            : {}),
                                        },
                                      }));
                                    }}
                                    className="text-[11px] font-medium text-[#7A3E36] hover:underline cursor-pointer"
                                  >
                                    Clear wallpaper
                                  </button>
                                )}
                              </div>

                              <div className="flex flex-col sm:flex-row gap-2">
                                <input
                                  type="text"
                                  value={wallpaperUrl}
                                  onChange={(e) => {
                                    const nextUrl = e.target.value;
                                    setAppPaletteNotice(null);
                                    updateAppAppearance((prev) => ({
                                      ...(prev || {}),
                                      wallpaper: {
                                        url: nextUrl.trim() ? nextUrl : null,
                                        opacity: wallpaperOpacity,
                                        dim: wallpaperDim,
                                        blur: wallpaperBlur,
                                        backdrop_mode: prev?.wallpaper?.backdrop_mode,
                                        scrim_tone: wallpaperScrimTone,
                                        ...(nextUrl.trim() === wallpaperUrl.trim() &&
                                        wallpaperLuminance !== undefined
                                          ? { luminance: wallpaperLuminance }
                                          : {}),
                                      },
                                    }));
                                  }}
                                  placeholder="https://... or /assets/wallpapers/soft-linen.jpg"
                                  aria-label="Mini-App wallpaper image URL"
                                  className={`flex-1 rounded-xl border bg-[#FAF7F2] px-3 py-2 font-mono text-xs text-[#3D3830] focus:outline-none ${
                                    wallpaperUrl && !wallpaperValidation.valid
                                      ? 'border-[#A94438]'
                                      : 'border-[rgba(61,56,48,0.15)] focus:border-[#8B7355]'
                                  }`}
                                />
                                <button
                                  type="button"
                                  disabled={
                                    extractingAppPalette ||
                                    !wallpaperUrl.trim() ||
                                    !wallpaperValidation.valid
                                  }
                                  onClick={() => void handleExtractAppPalette()}
                                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[rgba(184,150,90,0.45)] bg-[#F7F1E5] px-3.5 py-2 text-xs font-semibold text-[#3D3830] hover:bg-[#EFE4CF] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                                >
                                  <Sparkles className="h-3.5 w-3.5 text-[#8B7355]" />
                                  <span>
                                    {extractingAppPalette
                                      ? 'Extracting…'
                                      : 'Extract palette from wallpaper'}
                                  </span>
                                </button>
                              </div>

                              {wallpaperUrl && !wallpaperValidation.valid && (
                                <p className="text-[11px] text-[#7A3E36] flex items-center gap-1.5">
                                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                                  <span>{wallpaperValidation.error}</span>
                                </p>
                              )}

                              {appPaletteNotice && (
                                <div
                                  role="status"
                                  className={`rounded-xl border px-3 py-2 text-[11px] leading-relaxed flex items-start gap-2 ${
                                    appPaletteNotice.tone === 'ok'
                                      ? 'border-[rgba(45,106,79,0.28)] bg-[rgba(45,106,79,0.08)] text-[#24533E]'
                                      : appPaletteNotice.tone === 'warn'
                                        ? 'border-[rgba(184,150,90,0.45)] bg-[#F7F1E5] text-[#5C4A2C]'
                                        : 'border-[rgba(122,62,54,0.28)] bg-[#FBF3F1] text-[#7A3E36]'
                                  }`}
                                >
                                  <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                                  <span>{appPaletteNotice.message}</span>
                                </div>
                              )}

                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                                <div className="space-y-1.5">
                                  <span className="block text-[11px] font-medium text-[#5C5449]">
                                    Backdrop Mode
                                  </span>
                                  <div className="flex flex-wrap gap-1.5">
                                    {(
                                      [
                                        { id: 'monograph', label: 'Monograph' },
                                        { id: 'framed', label: 'Framed' },
                                        { id: 'observatory', label: 'Observatory' },
                                      ] as Array<{ id: ExperienceBackdropMode; label: string }>
                                    ).map((m) => (
                                      <button
                                        key={m.id}
                                        type="button"
                                        onClick={() =>
                                          updateAppAppearance((prev) => ({
                                            ...(prev || {}),
                                            wallpaper: {
                                              url: prev?.wallpaper?.url || null,
                                              opacity: wallpaperOpacity,
                                              dim: wallpaperDim,
                                              blur: wallpaperBlur,
                                              backdrop_mode: m.id,
                                              scrim_tone: wallpaperScrimTone,
                                              ...(wallpaperLuminance !== undefined
                                                ? { luminance: wallpaperLuminance }
                                                : {}),
                                            },
                                          }))
                                        }
                                        className={`rounded-full px-3 py-1 text-[11px] font-semibold border transition-colors cursor-pointer ${
                                          wallpaperBackdropMode === m.id
                                            ? 'border-[#B8965A] bg-[#121210] text-[#ECE7DE]'
                                            : 'border-[rgba(61,56,48,0.14)] bg-[#FAF7F2] text-[#5C5449] hover:text-[#3D3830]'
                                        }`}
                                      >
                                        {m.label}
                                      </button>
                                    ))}
                                  </div>
                                  <p className="text-[10.5px] text-[#6E665B]">
                                    {wallpaperBackdropMode === 'observatory'
                                      ? 'Full-bleed dark smoked glass with soft warm-ivory text and matte gold hairlines.'
                                      : wallpaperBackdropMode === 'framed'
                                        ? 'Rich wallpaper behind a crisp floating warm-ivory reading sheet.'
                                        : 'Calm warm-ivory paper canvas with subtle ambient tone.'}
                                  </p>
                                </div>

                                <div className="space-y-1.5">
                                  <span className="block text-[11px] font-medium text-[#5C5449]">
                                    Scrim Polarity
                                  </span>
                                  <div className="flex flex-wrap gap-1.5">
                                    {(
                                      [
                                        { id: 'auto', label: 'Auto' },
                                        { id: 'dark', label: 'Dark Smoked' },
                                        { id: 'light', label: 'Light Ivory' },
                                      ] as Array<{ id: ExperienceScrimTone; label: string }>
                                    ).map((s) => (
                                      <button
                                        key={s.id}
                                        type="button"
                                        onClick={() =>
                                          updateAppAppearance((prev) => ({
                                            ...(prev || {}),
                                            wallpaper: {
                                              url: prev?.wallpaper?.url || null,
                                              opacity: wallpaperOpacity,
                                              dim: wallpaperDim,
                                              blur: wallpaperBlur,
                                              backdrop_mode: wallpaperBackdropMode,
                                              scrim_tone: s.id,
                                              ...(wallpaperLuminance !== undefined
                                                ? { luminance: wallpaperLuminance }
                                                : {}),
                                            },
                                          }))
                                        }
                                        className={`rounded-full px-3 py-1 text-[11px] font-semibold border transition-colors cursor-pointer ${
                                          wallpaperScrimTone === s.id
                                            ? 'border-[#B8965A] bg-[#121210] text-[#ECE7DE]'
                                            : 'border-[rgba(61,56,48,0.14)] bg-[#FAF7F2] text-[#5C5449] hover:text-[#3D3830]'
                                        }`}
                                      >
                                        {s.label}
                                      </button>
                                    ))}
                                  </div>
                                  <p className="text-[10.5px] text-[#6E665B]">
                                    Auto uses dark smoked veil on moody wallpapers so colours stay rich.
                                  </p>
                                </div>
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                                <label className="space-y-1">
                                  <div className="flex items-center justify-between text-[11px] text-[#5C5449]">
                                    <span>Opacity</span>
                                    <span className="font-mono tabular-nums">
                                      {Math.round(wallpaperOpacity * 100)}%
                                    </span>
                                  </div>
                                  <input
                                    type="range"
                                    min={0}
                                    max={1}
                                    step={0.01}
                                    value={wallpaperOpacity}
                                    onChange={(e) => {
                                      const val = Number(e.target.value);
                                      updateAppAppearance((prev) => ({
                                        ...(prev || {}),
                                        wallpaper: {
                                          url: prev?.wallpaper?.url || null,
                                          opacity: val,
                                          dim: wallpaperDim,
                                          blur: wallpaperBlur,
                                          backdrop_mode: wallpaperBackdropMode,
                                          scrim_tone: wallpaperScrimTone,
                                          ...(wallpaperLuminance !== undefined
                                            ? { luminance: wallpaperLuminance }
                                            : {}),
                                        },
                                      }));
                                    }}
                                    className="w-full accent-[#8B7355]"
                                  />
                                </label>

                                <label className="space-y-1">
                                  <div className="flex items-center justify-between text-[11px] text-[#5C5449]">
                                    <span>Dim Scrim</span>
                                    <span className="font-mono tabular-nums">
                                      {Math.round(wallpaperDim * 100)}%
                                    </span>
                                  </div>
                                  <input
                                    type="range"
                                    min={0}
                                    max={0.85}
                                    step={0.01}
                                    value={wallpaperDim}
                                    onChange={(e) => {
                                      const val = Number(e.target.value);
                                      updateAppAppearance((prev) => ({
                                        ...(prev || {}),
                                        wallpaper: {
                                          url: prev?.wallpaper?.url || null,
                                          opacity: wallpaperOpacity,
                                          dim: val,
                                          blur: wallpaperBlur,
                                          backdrop_mode: wallpaperBackdropMode,
                                          scrim_tone: wallpaperScrimTone,
                                          ...(wallpaperLuminance !== undefined
                                            ? { luminance: wallpaperLuminance }
                                            : {}),
                                        },
                                      }));
                                    }}
                                    className="w-full accent-[#8B7355]"
                                  />
                                </label>

                                <label className="space-y-1">
                                  <div className="flex items-center justify-between text-[11px] text-[#5C5449]">
                                    <span>Blur</span>
                                    <span className="font-mono tabular-nums">
                                      {Math.round(wallpaperBlur)}px
                                    </span>
                                  </div>
                                  <input
                                    type="range"
                                    min={0}
                                    max={16}
                                    step={1}
                                    value={wallpaperBlur}
                                    onChange={(e) => {
                                      const val = Number(e.target.value);
                                      updateAppAppearance((prev) => ({
                                        ...(prev || {}),
                                        wallpaper: {
                                          url: prev?.wallpaper?.url || null,
                                          opacity: wallpaperOpacity,
                                          dim: wallpaperDim,
                                          blur: val,
                                          backdrop_mode: wallpaperBackdropMode,
                                          scrim_tone: wallpaperScrimTone,
                                          ...(wallpaperLuminance !== undefined
                                            ? { luminance: wallpaperLuminance }
                                            : {}),
                                        },
                                      }));
                                    }}
                                    className="w-full accent-[#8B7355]"
                                  />
                                </label>
                              </div>
                            </div>

                            {/* 2. Independent Colour Theme Mode & Swatch Overrides */}
                            <div className="rounded-xl border border-[rgba(61,56,48,0.10)] bg-[#FFFFFF] p-3.5 space-y-3.5">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8B7355]">
                                  Colour Theme Mode
                                </span>
                                <div
                                  role="radiogroup"
                                  aria-label="Mini-App colour theme mode"
                                  className="inline-flex items-center gap-1 rounded-full bg-[#EFEAE0] p-0.5"
                                >
                                  {(
                                    [
                                      { id: 'default', label: 'Default' },
                                      { id: 'auto', label: 'Auto' },
                                      { id: 'custom', label: 'Custom' },
                                    ] as const
                                  ).map((opt) => {
                                    const active = colorThemeMode === opt.id;
                                    return (
                                      <button
                                        key={opt.id}
                                        type="button"
                                        role="radio"
                                        aria-checked={active}
                                        onClick={() => {
                                          updateAppAppearance((prev) => ({
                                            ...(prev || {}),
                                            color_theme: {
                                              mode: opt.id,
                                              palette:
                                                opt.id === 'default'
                                                  ? null
                                                  : prev?.color_theme?.palette || null,
                                            },
                                          }));
                                        }}
                                        className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                                          active
                                            ? 'bg-[#FFFFFF] text-[#3D3830] shadow-[0_1px_2px_rgba(61,56,48,0.12)]'
                                            : 'text-[#5C5449] hover:text-[#3D3830]'
                                        }`}
                                      >
                                        {opt.label}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>

                              {colorThemeMode !== 'default' && (
                                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
                                  {(
                                    [
                                      { key: 'accent', label: 'Accent', fallback: '#B8965A' },
                                      { key: 'secondary', label: 'Secondary', fallback: '#EAE3D7' },
                                      { key: 'navBg', label: 'Nav Strip', fallback: '#1B1916' },
                                      { key: 'surfaceBg', label: 'Surface', fallback: '#FAF7F2' },
                                      { key: 'userBubbleBg', label: 'Highlight', fallback: '#EAE3D7' },
                                    ] as const
                                  ).map((swatch) => {
                                    const currentHex = themePalette[swatch.key] || swatch.fallback;
                                    return (
                                      <label
                                        key={swatch.key}
                                        className="rounded-xl border border-[rgba(61,56,48,0.12)] bg-[#FAF7F2] p-2 space-y-1.5"
                                      >
                                        <span className="block text-[10.5px] font-medium text-[#5C5449]">
                                          {swatch.label}
                                        </span>
                                        <div className="flex items-center gap-1.5">
                                          <input
                                            type="color"
                                            value={normalizeHexColor(currentHex) || swatch.fallback}
                                            onChange={(e) => {
                                              const nextHex =
                                                normalizeHexColor(e.target.value) || swatch.fallback;
                                              updateAppAppearance((prev) => ({
                                                ...(prev || {}),
                                                color_theme: {
                                                  mode: 'custom',
                                                  palette: {
                                                    ...(prev?.color_theme?.palette || {}),
                                                    [swatch.key]: nextHex,
                                                  },
                                                },
                                              }));
                                            }}
                                            className="h-7 w-7 rounded-md border border-[rgba(61,56,48,0.18)] cursor-pointer shrink-0 bg-transparent p-0"
                                            aria-label={`${swatch.label} colour picker`}
                                          />
                                          <input
                                            type="text"
                                            value={themePalette[swatch.key] || ''}
                                            placeholder={swatch.fallback}
                                            onChange={(e) => {
                                              const raw = e.target.value.trim();
                                              updateAppAppearance((prev) => {
                                                const nextPal = {
                                                  ...(prev?.color_theme?.palette || {}),
                                                };
                                                const normalized = normalizeHexColor(raw);
                                                if (normalized) nextPal[swatch.key] = normalized;
                                                else if (!raw) delete nextPal[swatch.key];
                                                else return prev;
                                                return {
                                                  ...(prev || {}),
                                                  color_theme: {
                                                    mode: 'custom',
                                                    palette:
                                                      Object.keys(nextPal).length > 0
                                                        ? nextPal
                                                        : null,
                                                  },
                                                };
                                              });
                                            }}
                                            className="w-full min-w-0 rounded-md border border-[rgba(61,56,48,0.12)] bg-[#FFFFFF] px-1.5 py-1 font-mono text-[10px] text-[#3D3830]"
                                          />
                                        </div>
                                      </label>
                                    );
                                  })}
                                </div>
                              )}

                              {/* Live Scoped Mini-Preview */}
                              <div className="space-y-1.5 pt-1">
                                <span className="text-[10.5px] font-medium text-[#6E665B]">
                                  Live Appearance Preview (contrast-clamped)
                                </span>
                                <div
                                  style={previewThemeStyle}
                                  className="relative overflow-hidden rounded-2xl border border-[rgba(61,56,48,0.14)] shadow-[0_2px_10px_rgba(61,56,48,0.08)]"
                                >
                                  <div
                                    className="flex items-center justify-between px-3.5 py-2 border-b"
                                    style={{
                                      backgroundColor: 'var(--cc-exp-nav-bg)',
                                      color: 'var(--cc-exp-nav-ink)',
                                      borderBottomColor: 'var(--cc-exp-accent)',
                                    }}
                                  >
                                    <span className="text-[11px] font-semibold truncate">
                                      {editorDraft.title || 'Mini-App Preview'}
                                    </span>
                                    <span
                                      className="h-2 w-2 rounded-full shrink-0"
                                      style={{ backgroundColor: 'var(--cc-exp-accent)' }}
                                      aria-hidden="true"
                                    />
                                  </div>

                                  <div
                                    className="relative p-4 space-y-2.5"
                                    style={{
                                      backgroundColor: 'var(--cc-exp-surface)',
                                      color: 'var(--cc-exp-surface-ink)',
                                      backgroundImage:
                                        !previewWallpaperLayer && previewAmbientGradient
                                          ? previewAmbientGradient
                                          : undefined,
                                    }}
                                  >
                                    {previewWallpaperLayer && (
                                      <>
                                        <img
                                          src={previewWallpaperLayer.url}
                                          alt=""
                                          aria-hidden="true"
                                          className="pointer-events-none select-none absolute inset-0 h-full w-full object-cover"
                                          style={{
                                            opacity: previewWallpaperLayer.opacity,
                                            filter:
                                              previewWallpaperLayer.blur > 0
                                                ? `blur(${previewWallpaperLayer.blur}px)`
                                                : undefined,
                                          }}
                                        />
                                        <div
                                          aria-hidden="true"
                                          className="pointer-events-none absolute inset-0"
                                          style={{
                                            backgroundColor: previewWallpaperLayer.scrimRgba,
                                          }}
                                        />
                                      </>
                                    )}

                                    <div
                                      className="relative z-10 space-y-2.5 rounded-xl p-3"
                                      style={
                                        wallpaperBackdropMode === 'framed'
                                          ? {
                                              backgroundColor: 'var(--cc-exp-surface-card)',
                                              border: '1px solid var(--cc-exp-surface-card-border)',
                                              color: 'var(--cc-exp-surface-ink)',
                                            }
                                          : wallpaperBackdropMode === 'observatory'
                                            ? {
                                                backgroundColor: 'var(--cc-exp-surface-card)',
                                                border: '1px solid var(--cc-exp-hairline)',
                                                color: 'var(--cc-exp-surface-ink)',
                                                backdropFilter: 'blur(12px)',
                                              }
                                            : undefined
                                      }
                                    >
                                      <div className="flex items-center justify-between gap-2">
                                        <span
                                          className="rounded-xl border px-3 py-1.5 text-[11px] font-medium"
                                          style={{
                                            backgroundColor: 'var(--cc-exp-user-bubble-bg)',
                                            color: 'var(--cc-exp-user-bubble-ink)',
                                            borderColor: 'var(--cc-exp-user-bubble-border)',
                                          }}
                                        >
                                          Generate Reading
                                        </span>
                                        <span className="text-[10.5px] opacity-80">
                                          {editorDraft.estimatedRead || '2 min read'}
                                        </span>
                                      </div>
                                      <div className="text-[11px] leading-relaxed opacity-95 max-w-[90%]">
                                        A calm, readable surface preserved for long-form chart insight, with restrained matte antique gold hairlines around the frame.
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })()}

                      {/* Visibility & Feature Switches */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#3D3830]/10">
                        {(
                          [
                            {
                              key: 'isActive',
                              label: 'Active in User Catalog',
                              sub: 'Hide or show across Apps Hub & Dashboard',
                            },
                            {
                              key: 'popular',
                              label: 'Show in Most Popular Tab',
                              sub: 'Featured when members filter by Most Popular',
                            },
                            {
                              key: 'featuredOnHome',
                              label: 'Pin to Dashboard Spotlight',
                              sub: 'Included in Overview highlights',
                            },
                            {
                              key: 'requiresProfile',
                              label: 'Requires Birth Chart Profile',
                              sub: 'Prompts profile selection before running',
                            },
                          ] as const
                        ).map((toggle) => {
                          const checked = editorDraft[toggle.key];
                          return (
                            <div
                              key={toggle.key}
                              className="flex items-center justify-between gap-3 rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] px-4 py-3"
                            >
                              <div>
                                <p className="text-xs font-medium text-[#3D3830]">{toggle.label}</p>
                                <p className="text-[11px] text-[#8B8275]">{toggle.sub}</p>
                              </div>
                              <button
                                type="button"
                                role="switch"
                                aria-checked={checked}
                                onClick={() =>
                                  setEditorDraft({
                                    ...editorDraft,
                                    [toggle.key]: !checked,
                                  })
                                }
                                className={`relative inline-flex h-5 w-10 items-center rounded-full p-0.5 transition-colors shrink-0 cursor-pointer ${
                                  checked ? 'bg-[#4A453D]' : 'bg-[#D6CEC0]'
                                }`}
                              >
                                <span
                                  className={`h-4 w-4 rounded-full bg-[#FDFBF7] shadow-xs transition-transform ${
                                    checked ? 'translate-x-5' : 'translate-x-0'
                                  }`}
                                />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    /* PROMPTS BEHIND APP TAB */
                    <div className="space-y-5">
                      <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-4 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-xs font-medium text-[#3D3830]">
                            Dynamic Prompt Placeholders
                          </p>
                          <span className="text-[11px] text-[#8B8275]">
                            Click a token to insert into active field ({activePromptField})
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {PROMPT_PLACEHOLDERS.map((ph) => (
                            <button
                              key={ph.token}
                              type="button"
                              title={ph.hint}
                              onClick={() => handleInsertPlaceholder(ph.token)}
                              className="rounded-lg border border-[#3D3830]/15 bg-[#FDFBF7] px-2.5 py-1 text-[11px] font-mono text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer"
                            >
                              {ph.token}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Vedic Prompt */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <label className="text-xs font-medium text-[#5C5449]">
                            Vedic Mode Prompt Template (Sidereal Lahiri)
                          </label>
                          {!isCreatingNew &&
                            selectedApp?.hasDefaultPrompt &&
                            editorDraft.vedicPrompt !== selectedApp.defaultVedicPrompt && (
                              <button
                                type="button"
                                onClick={() =>
                                  setEditorDraft({
                                    ...editorDraft,
                                    vedicPrompt: selectedApp.defaultVedicPrompt,
                                  })
                                }
                                className="inline-flex items-center gap-1 text-[11px] font-medium text-[#8B7355] hover:text-[#3D3830] cursor-pointer"
                              >
                                <RotateCcw className="h-3 w-3" />
                                <span>Reset to Built-in Default</span>
                              </button>
                            )}
                        </div>
                        <textarea
                          rows={7}
                          value={editorDraft.vedicPrompt}
                          onFocus={() => setActivePromptField('vedicPrompt')}
                          onChange={(e) =>
                            setEditorDraft({ ...editorDraft, vedicPrompt: e.target.value })
                          }
                          placeholder="Instructions sent when running in Vedic mode..."
                          className="w-full rounded-2xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-3 text-xs font-mono leading-relaxed text-[#3D3830] focus:outline-none focus:border-[#3D3830]/35"
                        />
                      </div>

                      {/* Western Prompt (Hidden when App is Vedic-only or Universal!) */}
                      {(() => {
                        const intelKey = editorDraft.slug || '__new__';
                        const activeTradition = normalizeAppIntelligenceConfig(
                          draftConfig?.overrides[intelKey]?.intelligence,
                          editorDraft.slug
                        ).tradition;
                        if (activeTradition !== 'western' && activeTradition !== 'both') {
                          return (
                            <div className="rounded-xl border border-[#E5DCCB] bg-[#FAF7F2] px-3.5 py-2.5 text-[11px] text-[#7B6E60]">
                              Western prompt hidden because this app is set to{' '}
                              <strong className="text-[#3D3830] capitalize">{activeTradition}</strong>. Switch Tradition in <em>General &amp; Experience</em> to enable Western mode.
                            </div>
                          );
                        }
                        return (
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <label className="text-xs font-medium text-[#5C5449]">
                                Western Mode Prompt Template (Tropical Placidus)
                              </label>
                              {!isCreatingNew &&
                                selectedApp?.hasDefaultPrompt &&
                                editorDraft.westernPrompt !== selectedApp.defaultWesternPrompt && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setEditorDraft({
                                        ...editorDraft,
                                        westernPrompt: selectedApp.defaultWesternPrompt,
                                      })
                                    }
                                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[#8B7355] hover:text-[#3D3830] cursor-pointer"
                                  >
                                    <RotateCcw className="h-3 w-3" />
                                    <span>Reset to Built-in Default</span>
                                  </button>
                                )}
                            </div>
                            <textarea
                              rows={6}
                              value={editorDraft.westernPrompt}
                              onFocus={() => setActivePromptField('westernPrompt')}
                              onChange={(e) =>
                                setEditorDraft({ ...editorDraft, westernPrompt: e.target.value })
                              }
                              placeholder="Instructions sent when running in Western mode (optional fallback adapts Vedic prompt)..."
                              className="w-full rounded-2xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-3 text-xs font-mono leading-relaxed text-[#3D3830] focus:outline-none focus:border-[#3D3830]/35"
                            />
                          </div>
                        );
                      })()}

                      {/* Follow-up Chat Seed Prompt */}
                      <div className="space-y-1.5">
                        <label className="block text-xs font-medium text-[#5C5449]">
                          Follow-Up Chat Seed Prompt
                        </label>
                        <textarea
                          rows={2}
                          value={editorDraft.chatSeedPrompt}
                          onFocus={() => setActivePromptField('chatSeedPrompt')}
                          onChange={(e) =>
                            setEditorDraft({ ...editorDraft, chatSeedPrompt: e.target.value })
                          }
                          placeholder="Suggested prompt when user clicks 'Discuss in Chat'..."
                          className="w-full rounded-2xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-2.5 text-xs text-[#3D3830] focus:outline-none focus:border-[#3D3830]/35"
                        />
                      </div>

                      {/* Modular Drag-and-Drop App Rules Stack */}
                      <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <p className="text-xs font-semibold text-[#3D3830]">
                              Modular App Rules Stack ({editorDraft.rules.filter((r) => r.enabled).length} active)
                            </p>
                            <p className="text-[11px] text-[#8B8275] mt-0.5">
                              Drag cards to reorder priority. Enabled rules are injected live into this app&apos;s system directives before execution.
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={handleAddAppRule}
                            className="inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-3.5 py-1.5 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] transition-colors shrink-0 cursor-pointer"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            <span>Add Rule</span>
                          </button>
                        </div>

                        {editorDraft.rules.length === 0 ? (
                          <div className="rounded-xl border border-dashed border-[#3D3830]/20 bg-[#FDFBF7] px-4 py-5 text-center text-xs text-[#8B8275]">
                            No modular rules added to this app yet. Click &ldquo;Add Rule&rdquo; to layer strict output contracts, tone boundaries, or scoring checks.
                          </div>
                        ) : (
                          <div className="space-y-2">
                            {editorDraft.rules.map((rule, idx) => {
                              const isExpanded = Boolean(expandedRuleIds[rule.id]);
                              const enabledOrder = editorDraft.rules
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
                                      moveAppRule(draggedRuleIdx, idx);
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
                                      ? 'border-[#3D3830]/15 bg-[#FDFBF7]'
                                      : 'border-[#3D3830]/10 bg-[#F1ECE3]/60 opacity-75'
                                  }`}
                                >
                                  <div className="flex flex-wrap items-center gap-2 px-3 py-2">
                                    <span
                                      title="Drag to reorder rule"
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
                                      {rule.enabled ? `#${enabledOrder || idx + 1}` : 'Off'}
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
                                      onChange={(e) => {
                                        const val = e.target.value;
                                        setEditorDraft((prev) =>
                                          prev
                                            ? {
                                                ...prev,
                                                rules: prev.rules.map((r) =>
                                                  r.id === rule.id ? { ...r, title: val } : r
                                                ),
                                              }
                                            : prev
                                        );
                                      }}
                                      placeholder="Rule title..."
                                      className="flex-1 min-w-[140px] bg-transparent text-xs font-medium text-[#3D3830] focus:outline-none border-b border-transparent focus:border-[#3D3830]/30 py-0.5"
                                    />

                                    <span className="font-mono text-[11px] tabular-nums text-[#8B8275] shrink-0">
                                      {rule.body.length} chars · ~{approxTokens(rule.body)} tok
                                    </span>

                                    <div className="flex items-center gap-1 shrink-0">
                                      <button
                                        type="button"
                                        disabled={idx === 0}
                                        onClick={() => moveAppRule(idx, idx - 1)}
                                        aria-label="Move rule up"
                                        className="p-1.5 rounded-lg border border-[#3D3830]/12 text-[#5C5449] hover:bg-[#F1ECE3] disabled:opacity-30 cursor-pointer"
                                      >
                                        <ArrowUp className="h-3 w-3" />
                                      </button>
                                      <button
                                        type="button"
                                        disabled={idx === editorDraft.rules.length - 1}
                                        onClick={() => moveAppRule(idx, idx + 1)}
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
                                          setEditorDraft((prev) =>
                                            prev
                                              ? {
                                                  ...prev,
                                                  rules: prev.rules.map((r) =>
                                                    r.id === rule.id ? { ...r, enabled: !r.enabled } : r
                                                  ),
                                                }
                                              : prev
                                          )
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
                                          setEditorDraft((prev) =>
                                            prev
                                              ? {
                                                  ...prev,
                                                  rules: prev.rules.filter((r) => r.id !== rule.id),
                                                }
                                              : prev
                                          )
                                        }
                                        aria-label={`Delete ${rule.title}`}
                                        className="p-1.5 rounded-lg border border-[#7A3E36]/20 text-[#7A3E36] hover:bg-[#7A3E36]/10 cursor-pointer"
                                      >
                                        <Trash2 className="h-3 w-3" />
                                      </button>
                                    </div>
                                  </div>

                                  {isExpanded && (
                                    <div className="px-3 pb-3 pt-1 border-t border-[#3D3830]/8">
                                      <textarea
                                        rows={3}
                                        value={rule.body}
                                        onChange={(e) => {
                                          const val = e.target.value;
                                          setEditorDraft((prev) =>
                                            prev
                                              ? {
                                                  ...prev,
                                                  rules: prev.rules.map((r) =>
                                                    r.id === rule.id ? { ...r, body: val } : r
                                                  ),
                                                }
                                              : prev
                                          );
                                        }}
                                        placeholder="Enter concrete rule instructions (e.g. Never output fear-mongering predictions; highlight one practical date window)..."
                                        className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 text-xs font-mono leading-relaxed text-[#3D3830] focus:outline-none focus:border-[#3D3830]/35 resize-y"
                                      />
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {/* Optional System Prompt Override */}
                      <div className="space-y-1.5">
                        <label className="block text-xs font-medium text-[#5C5449]">
                          Additional System Guardrail / Persona Override (Optional)
                        </label>
                        <textarea
                          rows={3}
                          value={editorDraft.systemOverride}
                          onFocus={() => setActivePromptField('systemOverride')}
                          onChange={(e) =>
                            setEditorDraft({ ...editorDraft, systemOverride: e.target.value })
                          }
                          placeholder="Optional extra tone, word count, or formatting instructions prepended to this app's system prompt..."
                          className="w-full rounded-2xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-2.5 text-xs font-mono text-[#3D3830] focus:outline-none focus:border-[#3D3830]/35"
                        />
                      </div>
                    </div>
                  )}

                  {editorTab === 'prompts' && editorDraft && draftConfig && (() => {
                    const intelKey = editorDraft.slug || '__new__';
                    const intel = normalizeAppIntelligenceConfig(
                      draftConfig.overrides[intelKey]?.intelligence,
                      editorDraft.slug
                    );
                    if (intel.tradition === 'western' || intel.tradition === 'universal') {
                      return null;
                    }
                    const aciOptions = specialistSlugs.filter(
                      (s) =>
                        s.slug.startsWith('aci_') &&
                        s.slug !== intel.general_modifier_slug &&
                        s.slug !== intel.temporal_modifier_slug
                    );
                    const togglePinnedSlug = (slugVal: string) => {
                      const exists = intel.pinned_modifier_slugs.includes(slugVal);
                      const next = exists
                        ? intel.pinned_modifier_slugs.filter((s) => s !== slugVal)
                        : [...intel.pinned_modifier_slugs, slugVal];
                      updateAppIntelligenceDraft(intelKey, { pinned_modifier_slugs: next });
                    };
                    return (
                      <div className="space-y-3 rounded-2xl border border-[#E5DCCB] bg-[#FAF7F2] p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <h3 className="text-xs font-semibold text-[#2F2821]">
                              Vedic Specialist Modifiers (`aci_*`) &amp; Pipeline
                            </h3>
                            <p className="text-[11px] text-[#7B6E60]">
                              Saved automatically with the single <strong>Save App</strong> button below.
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setShowAdvancedIntel((v) => !v)}
                            className="inline-flex items-center gap-1 rounded-full border border-[#D8CBB7] bg-[#FFFFFF] px-3 py-1.5 text-[11px] font-medium text-[#5A4D41] hover:bg-[#F3EEE5] cursor-pointer"
                          >
                            <Sliders className="h-3 w-3" />
                            <span>
                              {showAdvancedIntel ? 'Hide Advanced Settings' : 'Advanced Pipeline Controls'}
                            </span>
                            {showAdvancedIntel ? (
                              <ChevronDown className="h-3 w-3" />
                            ) : (
                              <ChevronRight className="h-3 w-3" />
                            )}
                          </button>
                        </div>

                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-medium text-[#5C5449]">
                              Pinned Specialist Modifiers
                            </span>
                            <button
                              type="button"
                              onClick={() => void loadSpecialistSlugs()}
                              className="text-[11px] font-medium text-[#7E6549] hover:underline cursor-pointer"
                            >
                              Refresh live slugs
                            </button>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {(aciOptions.length > 0
                              ? aciOptions
                              : intel.pinned_modifier_slugs.map((s) => ({
                                  slug: s,
                                  displayName: s,
                                  category: '',
                                  isActive: true,
                                }))
                            ).map((item) => {
                              const active = intel.pinned_modifier_slugs.includes(item.slug);
                              return (
                                <button
                                  key={item.slug}
                                  type="button"
                                  onClick={() => togglePinnedSlug(item.slug)}
                                  className={`rounded-full border px-2.5 py-1 text-[11px] font-mono transition cursor-pointer ${
                                    active
                                      ? 'border-[#4A453D] bg-[#4A453D] text-[#FAF7F2]'
                                      : 'border-[#D8CBB7] bg-white text-[#5A4D41] hover:bg-[#F3EEE5]'
                                  }`}
                                  title={item.displayName}
                                >
                                  {item.slug}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {showAdvancedIntel && (
                          <div className="space-y-3 border-t border-[#E5DCCB] pt-3">
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                              <div className="space-y-1">
                                <label className="block text-[11px] font-medium text-[#5C5449]">Execution Mode</label>
                                <CustomSelect
                                  value={intel.execution_mode}
                                  onChange={(v) =>
                                    updateAppIntelligenceDraft(intelKey, {
                                      execution_mode: v as AppExecutionMode,
                                    })
                                  }
                                  options={[
                                    { value: 'legacy', label: 'Legacy (Simple)' },
                                    { value: 'direct_ci', label: 'Direct CI (Pinned)' },
                                    { value: 'adaptive_ci', label: 'Adaptive CI (JEV)' },
                                  ]}
                                  ariaLabel="Execution Mode"
                                  size="sm"
                                  surface="elevated"
                                />
                              </div>

                              <div className="space-y-1">
                                <label className="block text-[11px] font-medium text-[#5C5449]">CI Representation</label>
                                <CustomSelect
                                  value={intel.representation}
                                  onChange={(v) =>
                                    updateAppIntelligenceDraft(intelKey, {
                                      representation: v as AppCiRepresentation,
                                    })
                                  }
                                  options={[
                                    { value: 'micro', label: 'Micro (Compact)' },
                                    { value: 'domain', label: 'Domain-Scoped' },
                                    { value: 'full', label: 'Full Snapshot' },
                                  ]}
                                  ariaLabel="CI Representation"
                                  size="sm"
                                  surface="elevated"
                                />
                              </div>

                              <div className="space-y-1">
                                <label className="block text-[11px] font-medium text-[#5C5449]">Reasoning Effort</label>
                                <CustomSelect
                                  value={intel.reasoning_effort || 'none'}
                                  onChange={(v) =>
                                    updateAppIntelligenceDraft(intelKey, {
                                      reasoning_effort: v as AppReasoningEffort,
                                    })
                                  }
                                  options={[
                                    { value: 'none', label: 'None (Fast)' },
                                    { value: 'low', label: 'Low' },
                                    { value: 'medium', label: 'Medium' },
                                    { value: 'high', label: 'High (Deep)' },
                                  ]}
                                  ariaLabel="Reasoning Effort"
                                  size="sm"
                                  surface="elevated"
                                />
                              </div>

                              <div className="space-y-1">
                                <label className="block text-[11px] font-medium text-[#5C5449]">Temperature</label>
                                <input
                                  type="number"
                                  step="0.05"
                                  min={0}
                                  max={1.2}
                                  value={intel.temperature}
                                  onChange={(e) =>
                                    updateAppIntelligenceDraft(intelKey, {
                                      temperature: Number(e.target.value) || 0.45,
                                    })
                                  }
                                  className="w-full min-h-[38px] rounded-xl border border-[#3D3830]/15 bg-[#FFFFFF] px-3 text-xs font-mono text-[#3D3830]"
                                />
                              </div>

                              <div className="space-y-1">
                                <label className="block text-[11px] font-medium text-[#5C5449]">Max Output Tokens</label>
                                <input
                                  type="number"
                                  step={256}
                                  min={512}
                                  max={16000}
                                  value={intel.max_tokens}
                                  onChange={(e) =>
                                    updateAppIntelligenceDraft(intelKey, {
                                      max_tokens: Number(e.target.value) || 4096,
                                    })
                                  }
                                  className="w-full min-h-[38px] rounded-xl border border-[#3D3830]/15 bg-[#FFFFFF] px-3 text-xs font-mono text-[#3D3830]"
                                />
                              </div>

                              <div className="space-y-1">
                                <label className="block text-[11px] font-medium text-[#5C5449]">Integrity Gate</label>
                                <CustomSelect
                                  value={intel.integrity_check}
                                  onChange={(v) =>
                                    updateAppIntelligenceDraft(intelKey, {
                                      integrity_check: v as AppIntegrityCheckMode,
                                    })
                                  }
                                  options={[
                                    { value: 'deterministic', label: 'Deterministic' },
                                    { value: 'none', label: 'None' },
                                  ]}
                                  ariaLabel="Integrity Gate"
                                  size="sm"
                                  surface="elevated"
                                />
                              </div>
                            </div>

                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                              {[
                                { key: 'include_temporal_ci' as const, label: 'Include Temporal CI' },
                                { key: 'include_temporal_modifier' as const, label: 'Temporal Modifier (aci_temporal)' },
                                { key: 'include_life_context' as const, label: 'Inject Life Context' },
                                { key: 'strict_ci_only' as const, label: 'Strict CI Only' },
                                { key: 'require_general_modifier' as const, label: 'Require General Modifier' },
                              ].map((toggle) => (
                                <label
                                  key={toggle.key}
                                  className="flex cursor-pointer items-center gap-2 rounded-xl border border-[#E5DCCB] bg-[#FFFFFF] px-3 py-2 text-[11px] text-[#3D3830]"
                                >
                                  <input
                                    type="checkbox"
                                    checked={Boolean(intel[toggle.key])}
                                    onChange={(e) =>
                                      updateAppIntelligenceDraft(intelKey, {
                                        [toggle.key]: e.target.checked,
                                      })
                                    }
                                    className="accent-[#4A453D]"
                                  />
                                  <span>{toggle.label}</span>
                                </label>
                              ))}
                            </div>

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                              <div className="space-y-1">
                                <label className="block text-[11px] font-medium text-[#5C5449]">Master Prompt Slug</label>
                                <input
                                  type="text"
                                  value={intel.master_prompt_slug}
                                  onChange={(e) =>
                                    updateAppIntelligenceDraft(intelKey, {
                                      master_prompt_slug: e.target.value.trim(),
                                    })
                                  }
                                  className="w-full min-h-[36px] rounded-xl border border-[#3D3830]/15 bg-[#FFFFFF] px-3 text-xs font-mono text-[#3D3830]"
                                />
                              </div>
                              <div className="space-y-1">
                                <label className="block text-[11px] font-medium text-[#5C5449]">General Modifier Slug</label>
                                <input
                                  type="text"
                                  value={intel.general_modifier_slug}
                                  onChange={(e) =>
                                    updateAppIntelligenceDraft(intelKey, {
                                      general_modifier_slug: e.target.value.trim(),
                                    })
                                  }
                                  className="w-full min-h-[36px] rounded-xl border border-[#3D3830]/15 bg-[#FFFFFF] px-3 text-xs font-mono text-[#3D3830]"
                                />
                              </div>
                              <div className="space-y-1">
                                <label className="block text-[11px] font-medium text-[#5C5449]">Temporal Modifier Slug</label>
                                <input
                                  type="text"
                                  value={intel.temporal_modifier_slug}
                                  onChange={(e) =>
                                    updateAppIntelligenceDraft(intelKey, {
                                      temporal_modifier_slug: e.target.value.trim(),
                                    })
                                  }
                                  className="w-full min-h-[36px] rounded-xl border border-[#3D3830]/15 bg-[#FFFFFF] px-3 text-xs font-mono text-[#3D3830]"
                                />
                              </div>
                            </div>

                            {intel.execution_mode === 'adaptive_ci' && (
                              <div className="flex items-center gap-3 text-xs text-[#5C5449]">
                                <span>JEV Max Extra Specialists:</span>
                                <input
                                  type="number"
                                  min={0}
                                  max={4}
                                  value={intel.jev_max_specialists}
                                  onChange={(e) =>
                                    updateAppIntelligenceDraft(intelKey, {
                                      jev_max_specialists: Math.max(0, Math.min(4, Number(e.target.value) || 0)),
                                    })
                                  }
                                  className="w-16 rounded-lg border border-[#3D3830]/15 bg-white px-2 py-1 font-mono text-xs"
                                />
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  {/* EDITOR SAVE BAR */}
                  <div className="pt-4 border-t border-[#3D3830]/10 flex flex-wrap items-center justify-between gap-3">
                    <p className="text-[11px] text-[#8B8275]">
                      {isCreatingNew
                        ? 'New apps appear immediately inside user categories and dashboard.'
                        : 'Updates propagate live to both user Apps Hub and Dashboard.'}
                    </p>

                    <div className="flex flex-wrap items-center gap-2">
                      {isCreatingNew ? (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setIsCreatingNew(false);
                              setDuplicateSourceIntel(null);
                              if (managerData.apps[0]) {
                                setSelectedSlug(managerData.apps[0].slug);
                                setEditorDraft(toEditorDraft(managerData.apps[0]));
                              }
                            }}
                            className="rounded-full border border-[#3D3830]/15 px-4 py-2 text-xs font-medium text-[#5C5449] hover:text-[#3D3830] cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            disabled={savingApp}
                            onClick={() => void handleSaveApp(false)}
                            className="inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-5 py-2 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-50 transition-colors cursor-pointer"
                          >
                            <Save className="h-3.5 w-3.5" />
                            <span>{savingApp ? 'Creating...' : 'Create & Publish App'}</span>
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            disabled={savingApp}
                            onClick={() => void handleSaveApp(true)}
                            className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-4 py-2 text-xs font-medium text-[#3D3830] hover:bg-[#F1ECE3] disabled:opacity-50 transition-colors cursor-pointer"
                          >
                            <Database className="h-3.5 w-3.5" />
                            <span>Save &amp; Flush Cache</span>
                          </button>
                          <button
                            type="button"
                            disabled={savingApp}
                            onClick={() => void handleSaveApp(false)}
                            className="inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-5 py-2 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-50 transition-colors cursor-pointer"
                          >
                            <Save className="h-3.5 w-3.5" />
                            <span>{savingApp ? 'Saving...' : 'Save Changes'}</span>
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </section>
        </div>
      )}

      {/* SUB-TAB 2: CATEGORIES & ORDERING MANAGER */}
      {subTab === 'categories' && managerData && (
        <div className="space-y-6">
          <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 sm:p-6">
            <h2 className="font-cc-display text-xl font-medium text-[#3D3830]">
              Add Category
            </h2>
            <p className="text-xs text-[#8B8275] mt-0.5">
              Create categories for the Apps filter strip. <strong className="text-[#3D3830]">All</strong>,{' '}
              <strong className="text-[#3D3830]">Most Popular</strong>, and conditional{' '}
              <strong className="text-[#3D3830]">Favourites</strong> remain pinned automatically before your categories.
            </p>

            <form
              onSubmit={(e) => void handleCreateCategory(e)}
              className="mt-4 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
            >
              <div className="sm:col-span-5 space-y-1.5">
                <label className="block text-xs font-medium text-[#5C5449]">
                  Category Name
                </label>
                <input
                  type="text"
                  value={newCatLabel}
                  onChange={(e) => setNewCatLabel(e.target.value)}
                  placeholder="e.g. Remedies & Rituals"
                  className="w-full min-h-[42px] rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 text-sm text-[#3D3830] focus:outline-none focus:border-[#3D3830]/35"
                />
              </div>

              <div className="sm:col-span-4 space-y-1.5">
                <label className="block text-xs font-medium text-[#5C5449]">
                  Slug (Optional)
                </label>
                <input
                  type="text"
                  value={newCatSlug}
                  onChange={(e) => setNewCatSlug(e.target.value)}
                  placeholder="auto_from_name"
                  className="w-full min-h-[42px] rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 text-sm font-mono text-[#3D3830] focus:outline-none focus:border-[#3D3830]/35"
                />
              </div>

              <div className="sm:col-span-3 flex items-center justify-between sm:justify-end gap-3">
                <label className="inline-flex items-center gap-2 text-xs text-[#5C5449] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newCatActive}
                    onChange={(e) => setNewCatActive(e.target.checked)}
                    className="rounded border-[#3D3830]/25 accent-[#4A453D]"
                  />
                  <span>Active</span>
                </label>

                <button
                  type="submit"
                  disabled={creatingCategory}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-4 py-2.5 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{creatingCategory ? 'Adding...' : 'Add Category'}</span>
                </button>
              </div>
            </form>
          </section>

          <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] overflow-hidden">
            <div className="p-5 sm:p-6 border-b border-[#3D3830]/10">
              <h2 className="font-cc-display text-xl font-medium text-[#3D3830]">
                Category Order &amp; Visibility
              </h2>
              <p className="text-xs text-[#8B8275] mt-0.5">
                Drag rows or use ↑ ↓ to reorder categories, rename inline, toggle visibility, or remove unused categories.
              </p>
            </div>

            <div className="divide-y divide-[#3D3830]/10">
              {managerData.categories.map((cat, idx) => {
                const assignedCount = appCountByCategory.get(cat.slug) || 0;
                const draftLabel = catLabelDrafts[cat.slug] ?? cat.label;
                const labelDirty = draftLabel.trim() && draftLabel.trim() !== cat.label;
                const busy = busyCatSlug === cat.slug;
                const isCatDragOver = dragOverCatIdx === idx;

                return (
                  <div
                    key={cat.slug}
                    draggable={!reorderingCats}
                    onDragStart={() => setDraggedCatIdx(idx)}
                    onDragOver={(e) => {
                      e.preventDefault();
                      if (dragOverCatIdx !== idx) setDragOverCatIdx(idx);
                    }}
                    onDragLeave={() => {
                      if (dragOverCatIdx === idx) setDragOverCatIdx(null);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (draggedCatIdx !== null && draggedCatIdx !== idx) {
                        void handleMoveCategoryToIndex(draggedCatIdx, idx);
                      }
                      setDraggedCatIdx(null);
                      setDragOverCatIdx(null);
                    }}
                    onDragEnd={() => {
                      setDraggedCatIdx(null);
                      setDragOverCatIdx(null);
                    }}
                    className={`px-5 py-4 flex flex-wrap items-center justify-between gap-4 transition-colors border-l-2 ${
                      isCatDragOver
                        ? 'border-l-[#B8965A] bg-[#B8965A]/12'
                        : 'border-l-transparent hover:bg-[#FAF7F2]/70'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-[240px] flex-1">
                      <span
                        title="Drag to reorder category"
                        className="cursor-grab text-[#8B8275] hover:text-[#3D3830] shrink-0"
                      >
                        <GripVertical className="h-4 w-4" />
                      </span>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0 || reorderingCats}
                          onClick={() => void handleMoveCategory(idx, -1)}
                          aria-label={`Move ${cat.label} up`}
                          className="h-8 w-8 rounded-lg border border-[#3D3830]/15 bg-[#FAF7F2] flex items-center justify-center text-[#5C5449] hover:text-[#3D3830] hover:bg-[#EAE3D7] disabled:opacity-30 cursor-pointer disabled:cursor-default"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === managerData.categories.length - 1 || reorderingCats}
                          onClick={() => void handleMoveCategory(idx, 1)}
                          aria-label={`Move ${cat.label} down`}
                          className="h-8 w-8 rounded-lg border border-[#3D3830]/15 bg-[#FAF7F2] flex items-center justify-center text-[#5C5449] hover:text-[#3D3830] hover:bg-[#EAE3D7] disabled:opacity-30 cursor-pointer disabled:cursor-default"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="flex-1 min-w-[180px] max-w-xs flex items-center gap-2">
                        <input
                          type="text"
                          value={draftLabel}
                          onChange={(e) =>
                            setCatLabelDrafts((prev) => ({
                              ...prev,
                              [cat.slug]: e.target.value,
                            }))
                          }
                          className="w-full min-h-[38px] rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 text-sm text-[#3D3830] focus:outline-none focus:border-[#3D3830]/35"
                        />
                        {labelDirty && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              void handleUpdateCategory(cat.slug, { label: draftLabel.trim() })
                            }
                            className="rounded-xl bg-[#4A453D] px-3 py-2 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] shrink-0 cursor-pointer disabled:opacity-50"
                          >
                            Save
                          </button>
                        )}
                      </div>

                      <div className="hidden sm:block text-xs text-[#8B8275] font-mono">
                        {cat.slug}
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <span className="text-xs font-mono tabular-nums text-[#5C5449]">
                        {assignedCount} {assignedCount === 1 ? 'app' : 'apps'}
                      </span>

                      <button
                        type="button"
                        role="switch"
                        aria-checked={cat.isActive}
                        aria-label={`Toggle ${cat.label} active`}
                        disabled={busy}
                        onClick={() =>
                          void handleUpdateCategory(cat.slug, { isActive: !cat.isActive })
                        }
                        className={`relative inline-flex h-5 w-10 items-center rounded-full p-0.5 transition-colors cursor-pointer disabled:opacity-50 ${
                          cat.isActive ? 'bg-[#4A453D]' : 'bg-[#D6CEC0]'
                        }`}
                      >
                        <span
                          className={`h-4 w-4 rounded-full bg-[#FDFBF7] shadow-xs transition-transform ${
                            cat.isActive ? 'translate-x-5' : 'translate-x-0'
                          }`}
                        />
                      </button>

                      <button
                        type="button"
                        disabled={busy || assignedCount > 0}
                        title={
                          assignedCount > 0
                            ? 'Reassign all apps out of this category before deleting'
                            : `Delete ${cat.label}`
                        }
                        onClick={() => void handleDeleteCategory(cat.slug, cat.label)}
                        className="inline-flex items-center gap-1 rounded-full border border-[#7A3E36]/20 bg-[#FAF7F2] px-3 py-1.5 text-[11px] font-medium text-[#7A3E36] hover:bg-[#7A3E36]/10 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                      >
                        <Trash2 className="h-3 w-3" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* SUB-TAB 3: USAGE & TOKEN ECONOMICS */}
      {subTab === 'analytics' && data && (
        <div className="space-y-6">
          {/* Daily Runs & Cache Hit Bar Strip */}
          <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-cc-display text-xl font-medium text-[#3D3830]">
                  Daily App Activity &amp; Cache Savings
                </h2>
                <p className="text-xs text-[#8B8275] mt-0.5">
                  Tracks live AI generations versus zero-cost cached revisits per day.
                </p>
              </div>
              <div className="flex items-center gap-4 text-xs text-[#5C5449]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs bg-[#2D6A4F]" />
                  <span>Cache Hit ($0)</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs bg-[#B8965A]" />
                  <span>Live AI Call</span>
                </span>
              </div>
            </div>

            {data.dailySeries.length === 0 ? (
              <div className="rounded-2xl bg-[#FAF7F2] border border-[#3D3830]/10 py-10 text-center text-xs text-[#8B8275]">
                No Mini-App runs recorded in this period yet. Activity will populate automatically as members explore Apps.
              </div>
            ) : (
              <div className="overflow-x-auto pb-1">
                <div className="min-w-[560px] flex items-end gap-2 h-40 pt-4">
                  {data.dailySeries.map((day) => {
                    const totalPct = Math.max(6, Math.round((day.totalRuns / maxDailyRuns) * 100));
                    const cachePct =
                      day.totalRuns > 0 ? Math.round((day.cacheHits / day.totalRuns) * 100) : 0;
                    const livePct = 100 - cachePct;
                    return (
                      <div
                        key={day.date}
                        className="flex-1 min-w-[20px] flex flex-col items-center gap-1.5 group"
                        title={`${day.date}: ${day.totalRuns} runs (${day.cacheHits} cached, ${day.liveRuns} live · ${(day.tokensIn + day.tokensOut).toLocaleString()} tokens)`}
                      >
                        <span className="font-mono text-[10px] tabular-nums text-[#8B8275] opacity-80 group-hover:opacity-100">
                          {day.totalRuns}
                        </span>
                        <div className="w-full max-w-[28px] h-28 flex flex-col justify-end rounded-t-md bg-[#F1ECE3]/70 overflow-hidden">
                          <div
                            className="w-full flex flex-col justify-end transition-all"
                            style={{ height: `${totalPct}%` }}
                          >
                            {day.liveRuns > 0 && (
                              <div
                                className="w-full bg-[#B8965A]"
                                style={{ height: `${livePct}%` }}
                              />
                            )}
                            {day.cacheHits > 0 && (
                              <div
                                className="w-full bg-[#2D6A4F]"
                                style={{ height: `${cachePct}%` }}
                              />
                            )}
                          </div>
                        </div>
                        <span className="font-mono text-[10px] tabular-nums text-[#8B8275]">
                          {day.date.slice(5)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </section>

          {/* Per-App Usage & Token Table */}
          <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] overflow-hidden">
            <div className="p-5 sm:p-6 border-b border-[#3D3830]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-cc-display text-xl font-medium text-[#3D3830]">
                  Per-App Usage &amp; Cost Breakdown
                </h2>
                <p className="text-xs text-[#8B8275] mt-0.5">
                  Compare popularity, cache hit rate, average token footprint, and estimated spend across all {data.summary.totalAppsCount} apps.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative">
                  <Search className="h-3.5 w-3.5 text-[#8B8275] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Filter apps..."
                    className="w-44 rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] pl-8 pr-3 py-2 text-xs text-[#3D3830] placeholder:text-[#8B8275] focus:outline-none focus:border-[#3D3830]/35"
                  />
                </div>
                <div className="w-40">
                  <CustomSelect
                    value={categoryFilter}
                    onChange={setCategoryFilter}
                    ariaLabel="Filter apps by category"
                    size="sm"
                    surface="canvas"
                    options={categoryFilterOptions}
                  />
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F1ECE3] text-[#5C5449] border-b border-[#3D3830]/10">
                  <tr>
                    <th className="px-5 py-3 font-medium">Mini-App</th>
                    <th className="px-4 py-3 font-medium">Cache Scope</th>
                    <th className="px-4 py-3 font-medium text-right">Runs</th>
                    <th className="px-4 py-3 font-medium text-right">Live / Cached</th>
                    <th className="px-4 py-3 font-medium text-right">Users</th>
                    <th className="px-4 py-3 font-medium text-right">Avg Tok / Live</th>
                    <th className="px-4 py-3 font-medium text-right">Total Tokens</th>
                    <th className="px-4 py-3 font-medium text-right">Est. Cost</th>
                    <th className="px-5 py-3 font-medium text-right">Saved</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#3D3830]/8">
                  {filteredApps.map((app) => (
                    <tr key={app.slug} className="hover:bg-[#FAF7F2]/80 transition-colors">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-[#3D3830]">{app.title}</span>
                          {!app.enabled && (
                            <span className="text-[11px] text-[#7A3E36]">· Paused</span>
                          )}
                        </div>
                        <p className="text-[11px] text-[#8B8275]">
                          {app.categoryLabel} · {app.template.replace('_', ' ')}
                        </p>
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] text-[#5C5449] capitalize">
                        {app.cacheScope}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums font-medium text-[#3D3830]">
                        {app.runs.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-[#5C5449]">
                        {app.liveRuns} / {app.cacheHits}{' '}
                        <span className="text-[#8B8275]">({app.cacheHitRate}%)</span>
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-[#5C5449]">
                        {app.uniqueUsers}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-[#5C5449]">
                        {app.avgTokensPerLiveRun > 0 ? app.avgTokensPerLiveRun.toLocaleString() : '—'}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-[#3D3830]">
                        {app.totalTokens > 0 ? formatCompactTokens(app.totalTokens) : '0'}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-[#3D3830]">
                        {formatUsd(app.estimatedCostUsd)}
                      </td>
                      <td className="px-5 py-3 text-right font-mono tabular-nums text-[#8B8275]">
                        {app.favoritesCount}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Top Active Members Table */}
          <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] overflow-hidden">
            <div className="p-5 sm:p-6 border-b border-[#3D3830]/10">
              <h2 className="font-cc-display text-xl font-medium text-[#3D3830]">
                Most Active Members on Mini-Apps
              </h2>
              <p className="text-xs text-[#8B8275] mt-0.5">
                Helps benchmark heavy-user consumption patterns before locking future pricing tiers.
              </p>
            </div>
            {data.topUsers.length === 0 ? (
              <p className="p-6 text-xs text-[#8B8275]">
                No member Mini-App sessions recorded in this timeframe yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F1ECE3] text-[#5C5449] border-b border-[#3D3830]/10">
                    <tr>
                      <th className="px-5 py-3 font-medium">Member</th>
                      <th className="px-4 py-3 font-medium">Tier</th>
                      <th className="px-4 py-3 font-medium text-right">Total Runs</th>
                      <th className="px-4 py-3 font-medium text-right">Live / Cached</th>
                      <th className="px-4 py-3 font-medium text-right">Tokens Used</th>
                      <th className="px-5 py-3 font-medium text-right">Est. Cost</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#3D3830]/8">
                    {data.topUsers.map((u) => (
                      <tr key={u.userId}>
                        <td className="px-5 py-3">
                          <p className="font-medium text-[#3D3830]">{u.email}</p>
                          {u.fullName && <p className="text-[11px] text-[#8B8275]">{u.fullName}</p>}
                        </td>
                        <td className="px-4 py-3 capitalize text-[#5C5449]">{u.tier}</td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums font-medium text-[#3D3830]">
                          {u.totalRuns.toLocaleString()}
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums text-[#5C5449]">
                          {u.liveRuns} / {u.cacheHits}
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums text-[#3D3830]">
                          {formatCompactTokens(u.totalTokens)}
                        </td>
                        <td className="px-5 py-3 text-right font-mono tabular-nums text-[#3D3830]">
                          {formatUsd(u.estimatedCostUsd)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {/* SUB-TAB 4: GOVERNANCE, MODEL ROUTING & COST CONTROLS */}
      {subTab === 'governance' && data && draftConfig && (
        <div className="space-y-6">
          {/* Global Mini-Apps Controls */}
          <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-cc-display text-xl font-medium text-[#3D3830]">
                  Global Mini-Apps Routing &amp; Margin Guardrails
                </h2>
                <p className="text-xs text-[#8B8275] mt-0.5">
                  Keep Mini-Apps complimentary for members while protecting your 95% target margin with smart model routing, caching, and a generous daily fresh-generation soft cap.
                </p>
              </div>

              <div className="flex items-center gap-2">
                {confirmClearAll ? (
                  <>
                    <button
                      type="button"
                      disabled={clearingSlug === '__all__'}
                      onClick={() => void handleClearCache()}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#7A3E36] px-3.5 py-1.5 text-xs font-medium text-[#FAF7F2] hover:opacity-90 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>{clearingSlug === '__all__' ? 'Clearing...' : 'Confirm Clear All Cache'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClearAll(false)}
                      className="rounded-full border border-[#3D3830]/15 px-3 py-1.5 text-xs text-[#5C5449] hover:text-[#3D3830] cursor-pointer"
                    >
                      Cancel
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmClearAll(true)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-1.5 text-xs font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer"
                  >
                    <Database className="h-3.5 w-3.5" />
                    <span>Clear All Cached Readings</span>
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 pt-2 border-t border-[#3D3830]/10">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#5C5449]">
                  Default Mini-Apps Model
                </label>
                <CustomSelect
                  value={draftConfig.default_model_id || ''}
                  onChange={(val) =>
                    setDraftConfig({
                      ...draftConfig,
                      default_model_id: val || null,
                    })
                  }
                  options={globalModelOptions}
                  ariaLabel="Default OpenRouter model for Mini-Apps"
                  surface="canvas"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#5C5449]">
                  Daily Fresh Runs Cap / User
                </label>
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={draftConfig.daily_live_runs_soft_cap}
                  onChange={(e) =>
                    setDraftConfig({
                      ...draftConfig,
                      daily_live_runs_soft_cap: Math.max(1, Number(e.target.value) || 40),
                    })
                  }
                  className="w-full min-h-[42px] rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 text-sm font-mono tabular-nums text-[#3D3830] focus:outline-none focus:border-[#3D3830]/35"
                />
                <p className="text-[11px] text-[#8B8275]">Cached revisits never count toward cap.</p>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#5C5449]">
                  Est. Input Cost ($ / 1M tok)
                </label>
                <input
                  type="number"
                  min={0}
                  step={0.01}
                  value={draftConfig.estimated_input_cost_per_million_usd}
                  onChange={(e) =>
                    setDraftConfig({
                      ...draftConfig,
                      estimated_input_cost_per_million_usd: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full min-h-[42px] rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 text-sm font-mono tabular-nums text-[#3D3830] focus:outline-none focus:border-[#3D3830]/35"
                />
                <p className="text-[11px] text-[#8B8275]">Used for live margin estimates.</p>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#5C5449]">
                  Est. Output Cost ($ / 1M tok)
                </label>
                <input
                  type="number"
                  min={0}
                  step={0.01}
                  value={draftConfig.estimated_output_cost_per_million_usd}
                  onChange={(e) =>
                    setDraftConfig({
                      ...draftConfig,
                      estimated_output_cost_per_million_usd: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full min-h-[42px] rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 text-sm font-mono tabular-nums text-[#3D3830] focus:outline-none focus:border-[#3D3830]/35"
                />
                <p className="text-[11px] text-[#8B8275]">Matches OpenRouter output rate.</p>
              </div>
            </div>
          </section>

          {/* Per-App Toggle, Home Spotlight & Model Override Matrix */}
          <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] overflow-hidden">
            <div className="p-5 sm:p-6 border-b border-[#3D3830]/10">
              <h2 className="font-cc-display text-xl font-medium text-[#3D3830]">
                Per-App Quick Controls &amp; Model Overrides
              </h2>
              <p className="text-xs text-[#8B8275] mt-0.5">
                Enable or pause Mini-Apps, pin favorites to Home Hub, assign OpenRouter models, or flush caches in bulk.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F1ECE3] text-[#5C5449] border-b border-[#3D3830]/10">
                  <tr>
                    <th className="px-5 py-3 font-medium">Mini-App</th>
                    <th className="px-4 py-3 font-medium text-center">Active</th>
                    <th className="px-4 py-3 font-medium text-center">Home Hub</th>
                    <th className="px-4 py-3 font-medium">Model Override</th>
                    <th className="px-5 py-3 font-medium text-right">Cache</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#3D3830]/8">
                  {data.perApp.map((app) => {
                    const ov = draftConfig.overrides[app.slug] || {};
                    const isEnabled = ov.enabled !== undefined ? ov.enabled : app.enabled;
                    const isFeatured =
                      ov.featured_on_home !== undefined
                        ? ov.featured_on_home
                        : app.featuredOnHome;
                    const currentModel =
                      ov.model_id !== undefined ? ov.model_id || '' : app.modelOverride || '';

                    return (
                      <tr key={app.slug}>
                        <td className="px-5 py-3">
                          <p className="font-medium text-[#3D3830]">{app.title}</p>
                          <p className="text-[11px] text-[#8B8275]">
                            {app.categoryLabel} · {app.cacheScope} cache
                          </p>
                        </td>

                        <td className="px-4 py-3 text-center">
                          <button
                            type="button"
                            role="switch"
                            aria-checked={isEnabled}
                            aria-label={`Toggle ${app.title} active`}
                            onClick={() => updateAppOverride(app.slug, { enabled: !isEnabled })}
                            className={`relative inline-flex h-5 w-10 items-center rounded-full p-0.5 transition-colors cursor-pointer ${
                              isEnabled ? 'bg-[#4A453D]' : 'bg-[#D6CEC0]'
                            }`}
                          >
                            <span
                              className={`h-4 w-4 rounded-full bg-[#FDFBF7] shadow-xs transition-transform ${
                                isEnabled ? 'translate-x-5' : 'translate-x-0'
                              }`}
                            />
                          </button>
                        </td>

                        <td className="px-4 py-3 text-center">
                          <button
                            type="button"
                            role="switch"
                            aria-checked={isFeatured}
                            aria-label={`Pin ${app.title} to Home Hub`}
                            onClick={() =>
                              updateAppOverride(app.slug, { featured_on_home: !isFeatured })
                            }
                            className={`relative inline-flex h-5 w-10 items-center rounded-full p-0.5 transition-colors cursor-pointer ${
                              isFeatured ? 'bg-[#8B7355]' : 'bg-[#D6CEC0]'
                            }`}
                          >
                            <span
                              className={`h-4 w-4 rounded-full bg-[#FDFBF7] shadow-xs transition-transform ${
                                isFeatured ? 'translate-x-5' : 'translate-x-0'
                              }`}
                            />
                          </button>
                        </td>

                        <td className="px-4 py-3 min-w-[240px]">
                          <CustomSelect
                            value={currentModel}
                            onChange={(val) =>
                              updateAppOverride(app.slug, { model_id: val || null })
                            }
                            options={appModelOptions}
                            ariaLabel={`Model override for ${app.title}`}
                            size="sm"
                            surface="canvas"
                          />
                        </td>

                        <td className="px-5 py-3 text-right">
                          {app.cacheScope !== 'none' ? (
                            <button
                              type="button"
                              disabled={clearingSlug === app.slug}
                              onClick={() => void handleClearCache(app.slug)}
                              className="inline-flex items-center gap-1 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-1 text-[11px] font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
                            >
                              <Trash2 className="h-3 w-3" />
                              <span>{clearingSlug === app.slug ? 'Clearing...' : 'Flush'}</span>
                            </button>
                          ) : (
                            <span className="text-[11px] text-[#8B8275]">Live</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* SUB-TAB 5: ADMIN APPS INTELLIGENCE INSPECTOR */}
      {subTab === 'inspector' && (() => {
        const selectedTrace =
          inspectorTraces.find((t) => t.traceId === selectedTraceId) || inspectorTraces[0] || null;
        return (
          <div className="space-y-4">
            <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-cc-display text-xl font-medium text-[#3D3830]">
                    Apps Intelligence Inspector
                  </h2>
                  <p className="text-xs text-[#7B6E60]">
                    Verify live whether an App ran through the shared Vedic Layer 01–04 backbone or fell back to legacy. Zero raw prompt bodies are ever exposed.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={inspectorFilterSlug}
                    onChange={(e) => setInspectorFilterSlug(e.target.value)}
                    placeholder="Filter slug (e.g. wealth-blueprint)"
                    className="min-h-[36px] w-56 rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 text-xs font-mono text-[#3D3830]"
                  />
                  <button
                    type="button"
                    onClick={() => void loadInspectorTraces(inspectorFilterSlug)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-white px-3.5 py-1.5 text-xs font-medium text-[#3D3830] hover:bg-[#F3EEE5] cursor-pointer"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${loadingTraces ? 'animate-spin' : ''}`} />
                    <span>Refresh</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleClearInspectorTraces()}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#E8C5BA] bg-[#FAEDE8] px-3.5 py-1.5 text-xs font-medium text-[#943B2E] hover:bg-[#F4DFD8] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Clear</span>
                  </button>
                </div>
              </div>

              {inspectorTraces.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#D8CBB7] bg-[#FAF7F2] p-8 text-center text-sm text-[#7B6E60]">
                  No runtime traces captured yet. Run <strong>Wealth Blueprint</strong> (or any App) in Vedic mode, then click <strong>Refresh</strong> — or click the Admin-only <strong>Inspect</strong> button right on the reading screen.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                  <div className="space-y-1.5 lg:col-span-4 max-h-[640px] overflow-y-auto pr-1">
                    {inspectorTraces.map((t) => {
                      const active = selectedTrace?.traceId === t.traceId;
                      return (
                        <button
                          key={t.traceId}
                          type="button"
                          onClick={() => setSelectedTraceId(t.traceId)}
                          className={`w-full rounded-xl border p-3 text-left transition cursor-pointer ${
                            active
                              ? 'border-[#7E6549] bg-[#F3EEE5]'
                              : 'border-[#E5DCCB] bg-white hover:bg-[#FAF7F2]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate text-xs font-semibold text-[#2F2821]">
                              {t.appTitle}
                            </span>
                            <span
                              className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                t.sharedBackboneUsed
                                  ? 'bg-[#E9F3EC] text-[#265D3B]'
                                  : 'bg-[#F8EFE2] text-[#8E5B1E]'
                              }`}
                            >
                              {t.sharedBackboneUsed ? t.executionMode : 'legacy'}
                            </span>
                          </div>
                          <div className="mt-1 flex items-center justify-between text-[11px] text-[#7B6E60]">
                            <span className="font-mono">{t.appSlug}</span>
                            <span>{t.astrologyMode}</span>
                          </div>
                          <div className="mt-1 flex items-center justify-between text-[10px] text-[#8B7D6E]">
                            <span>{new Date(t.createdAt).toLocaleTimeString()}</span>
                            <span>
                              {t.cacheHit
                                ? 'cache hit'
                                : `${t.ciEvidence.natalChars.toLocaleString()} ch CI · ${t.output.latencyMs}ms`}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  <div className="lg:col-span-8">
                    {selectedTrace && <AppIntelligenceInspector trace={selectedTrace} />}
                  </div>
                </div>
              )}
            </section>
          </div>
        );
      })()}

      <AppsImportExportModal
        open={importExportOpen}
        onClose={() => setImportExportOpen(false)}
        apps={(managerData?.apps || []).map((a) => ({ slug: a.slug, title: a.title }))}
        selectedSlug={selectedSlug}
        getAccessToken={getAccessToken}
        onImported={async () => {
          await loadAllData(period);
        }}
      />
    </div>
  );
};

export default AdminAppsAnalytics;
