import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Copy,
  Download,
  FileJson,
  LayoutList,
  Plus,
  ScrollText,
  Search,
  Settings2,
  Tags,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import CustomSelect from '../app/CustomSelect';
import {
  DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS,
  resolveTopicPalette,
  type InstantClarityGlobalSettings,
} from '../../lib/instantClaritySchema';
import type {
  ModelChoiceOption,
  PromptRecipeRecord,
  SystemPromptRecord,
} from './PromptLibraryManager';
import TopicsManagerTab from './instantClarity/TopicsManagerTab';
import OrdersDiagnosticsTab from './instantClarity/OrdersDiagnosticsTab';
import FunnelAnalyticsTab from './instantClarity/FunnelAnalyticsTab';
import GlobalSettingsTab from './instantClarity/GlobalSettingsTab';
import ProductEditorialEditor from './instantClarity/ProductEditorialEditor';
import ProductImportExportModal from './instantClarity/ProductImportExportModal';
import type {
  AdminAuthorCandidate,
  AdminInstantClarityProduct,
  AdminInstantClarityTopic,
  CreditPackLike,
  ResolvedPromptRef,
} from './instantClarity/types';

export interface ReportStepDraft {
  stepNumber: number;
  title: string;
  instruction: string;
  promptSlugs?: string[];
  recipeSlug?: string | null;
  modelId?: string | null;
}

export interface AdminReportRecord {
  id: string;
  slug: string;
  name: string;
  category: string;
  short_description: string;
  long_description: string | null;
  price_credits: number;
  sort_order: number;
  is_active: boolean;
  model_id?: string | null;
  prompt_chain_json: ReportStepDraft[];
}

interface AdminReportsManagerProps {
  reports: AdminReportRecord[];
  prompts: SystemPromptRecord[];
  modelOptions: ModelChoiceOption[];
  getAccessToken: () => Promise<string | null>;
  onReportSaved: (report: AdminReportRecord, isNew?: boolean) => void;
  onReportDeleted: (reportId: string) => void;
}

type StudioTab = 'products' | 'topics' | 'orders' | 'analytics' | 'settings';

type PendingNavAction =
  | { type: 'select'; id: string }
  | { type: 'create' }
  | { type: 'tab'; tab: StudioTab };

const TRADITION_FILTER_OPTIONS = [
  { value: 'all', label: 'All traditions' },
  { value: 'vedic', label: 'Vedic' },
  { value: 'western', label: 'Western' },
  { value: 'dual', label: 'Dual' },
];

const STATUS_FILTER_OPTIONS = [
  { value: 'all', label: 'All statuses' },
  { value: 'active', label: 'Active' },
  { value: 'draft', label: 'Draft' },
];

function getTraditionLabel(item: AdminInstantClarityProduct): { key: string; label: string } {
  const raw = item.ci_config_json?.traditionMode;
  if (raw === 'vedic') return { key: 'vedic', label: 'Vedic' };
  if (raw === 'western') return { key: 'western', label: 'Western' };
  return { key: 'dual', label: 'Dual' };
}

function getTypeLabel(item: AdminInstantClarityProduct): string {
  const passes = Array.isArray(item.prompt_chain_json) ? item.prompt_chain_json.length : 0;
  if (item.is_custom_order_template) return 'Template';
  if (item.requires_synastry) return 'Synastry';
  if (passes > 1) return 'Package';
  return 'Consultation';
}

function slugifyProductName(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

const AdminReportsManager: React.FC<AdminReportsManagerProps> = ({
  reports,
  prompts,
  modelOptions,
  getAccessToken,
  onReportSaved,
  onReportDeleted,
}) => {
  const [activeTab, setActiveTab] = useState<StudioTab>('products');
  const [topics, setTopics] = useState<AdminInstantClarityTopic[]>([]);
  const [products, setProducts] = useState<AdminInstantClarityProduct[]>([]);
  const [creditPacks, setCreditPacks] = useState<CreditPackLike[]>([]);
  const [authorCandidates, setAuthorCandidates] = useState<AdminAuthorCandidate[]>([]);
  const [recipes, setRecipes] = useState<PromptRecipeRecord[]>([]);
  const [globalSettings, setGlobalSettings] = useState<InstantClarityGlobalSettings>(
    DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS
  );
  const [resolvedPrompts, setResolvedPrompts] = useState<Record<string, ResolvedPromptRef>>({});
  const [promptReadinessDisclaimer, setPromptReadinessDisclaimer] = useState<string>(
    'Prompt readiness verifies configuration completeness only — not guaranteed end-to-end execution or commercial QA approval.'
  );
  const [loadingStudio, setLoadingStudio] = useState(true);
  const [studioNotice, setStudioNotice] = useState<string | null>(null);
  const [studioError, setStudioError] = useState<string | null>(null);

  const [selectedId, setSelectedId] = useState<string | null>(reports[0]?.id || null);
  const [isCreating, setIsCreating] = useState(false);
  const [duplicateSource, setDuplicateSource] = useState<AdminInstantClarityProduct | null>(null);
  const [editorDirty, setEditorDirty] = useState(false);
  const [pendingAction, setPendingAction] = useState<PendingNavAction | null>(null);

  // Sidebar search & filters
  const [searchQuery, setSearchQuery] = useState('');
  const [traditionFilter, setTraditionFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const [importExportOpen, setImportExportOpen] = useState(false);
  const [importExportFocus, setImportExportFocus] = useState<'export' | 'import' | null>(null);
  const [importExportProduct, setImportExportProduct] =
    useState<AdminInstantClarityProduct | null>(null);
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null);

  const loadStudioData = useCallback(async () => {
    setLoadingStudio(true);
    try {
      const token = await getAccessToken();
      const headers = { Authorization: `Bearer ${token}` };
      const [topicsRes, productsRes, recipesRes, settingsRes] = await Promise.all([
        fetch('/api/admin/instant-clarity/topics', { headers }).catch(() => null),
        fetch('/api/admin/instant-clarity/products', { headers }).catch(() => null),
        fetch('/api/admin/recipes', { headers }).catch(() => null),
        fetch('/api/admin/instant-clarity/settings', { headers }).catch(() => null),
      ]);

      if (topicsRes && topicsRes.ok) {
        const data = await topicsRes.json();
        if (Array.isArray(data.topics)) setTopics(data.topics);
      } else if (topicsRes && topicsRes.status === 503) {
        setStudioNotice(
          'Instant Clarity tables are not yet provisioned on this database; showing legacy reports fallback.'
        );
      }

      if (productsRes && productsRes.ok) {
        const data = await productsRes.json();
        if (Array.isArray(data.products)) setProducts(data.products);
        if (Array.isArray(data.creditPacks)) setCreditPacks(data.creditPacks);
        if (Array.isArray(data.authorCandidates)) setAuthorCandidates(data.authorCandidates);
        if (typeof data.promptReadinessDisclaimer === 'string' && data.promptReadinessDisclaimer.trim()) {
          setPromptReadinessDisclaimer(data.promptReadinessDisclaimer.trim());
        }
      }

      if (recipesRes && recipesRes.ok) {
        const data = await recipesRes.json();
        if (Array.isArray(data.recipes)) setRecipes(data.recipes);
      }

      if (settingsRes && settingsRes.ok) {
        const data = await settingsRes.json();
        if (data.settings && typeof data.settings === 'object') {
          setGlobalSettings({
            ...DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS,
            ...data.settings,
          });
        }
        if (data.resolvedPrompts && typeof data.resolvedPrompts === 'object') {
          setResolvedPrompts(data.resolvedPrompts as Record<string, ResolvedPromptRef>);
        }
      }
    } catch {
      // Keep graceful fallback to `reports` prop
    } finally {
      setLoadingStudio(false);
    }
  }, [getAccessToken]);

  useEffect(() => {
    void loadStudioData();
  }, [loadStudioData]);

  // Prefer Instant Clarity products list, fall back to legacy `reports` prop
  const effectiveProducts: AdminInstantClarityProduct[] = useMemo(() => {
    if (products.length > 0) return products;
    return reports.map((r) => ({
      ...r,
      prompt_chain_json: Array.isArray(r.prompt_chain_json) ? r.prompt_chain_json : [],
    }));
  }, [products, reports]);

  useEffect(() => {
    if (isCreating) return;
    if (!selectedId && effectiveProducts.length > 0) {
      setSelectedId(effectiveProducts[0].id);
    } else if (
      selectedId &&
      effectiveProducts.length > 0 &&
      !effectiveProducts.some((p) => p.id === selectedId)
    ) {
      setSelectedId(effectiveProducts[0].id);
    }
  }, [effectiveProducts, selectedId, isCreating]);

  const topicById = useMemo(() => new Map(topics.map((t) => [t.id, t])), [topics]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return effectiveProducts.filter((item) => {
      if (traditionFilter !== 'all') {
        const t = getTraditionLabel(item).key;
        if (t !== traditionFilter) return false;
      }
      if (statusFilter === 'active' && !item.is_active) return false;
      if (statusFilter === 'draft' && item.is_active) return false;
      if (!q) return true;
      const topicName = item.topic_id ? topicById.get(item.topic_id)?.name || '' : '';
      return (
        item.name.toLowerCase().includes(q) ||
        (item.slug || '').toLowerCase().includes(q) ||
        (item.category || '').toLowerCase().includes(q) ||
        topicName.toLowerCase().includes(q)
      );
    });
  }, [effectiveProducts, searchQuery, traditionFilter, statusFilter, topicById]);

  const selectedProduct = useMemo(
    () => effectiveProducts.find((p) => p.id === selectedId) || null,
    [effectiveProducts, selectedId]
  );

  const executeNavAction = (action: PendingNavAction) => {
    setEditorDirty(false);
    setPendingAction(null);
    if (action.type === 'select') {
      setActiveTab('products');
      setDuplicateSource(null);
      setIsCreating(false);
      setSelectedId(action.id);
    } else if (action.type === 'create') {
      setActiveTab('products');
      setDuplicateSource(null);
      setIsCreating(true);
      setSelectedId(null);
    } else if (action.type === 'tab') {
      setActiveTab(action.tab);
    }
  };

  const requestNavAction = (action: PendingNavAction) => {
    if (action.type === 'select' && !isCreating && action.id === selectedId && activeTab === 'products') {
      return;
    }
    if (action.type === 'create' && isCreating && activeTab === 'products') {
      return;
    }
    if (action.type === 'tab' && action.tab === activeTab) {
      return;
    }
    if (activeTab === 'products' && editorDirty) {
      setPendingAction(action);
      return;
    }
    executeNavAction(action);
  };

  const handleSaved = (saved: AdminInstantClarityProduct, isNew: boolean) => {
    setEditorDirty(false);
    setProducts((prev) => {
      if (isNew) return [...prev, saved];
      const exists = prev.some((p) => p.id === saved.id);
      return exists ? prev.map((p) => (p.id === saved.id ? saved : p)) : [...prev, saved];
    });
    onReportSaved(saved, isNew);
    if (isNew) {
      setDuplicateSource(null);
      setIsCreating(false);
      setSelectedId(saved.id);
    }
  };

  const handleDeleted = (deletedId: string) => {
    setEditorDirty(false);
    setProducts((prev) => prev.filter((p) => p.id !== deletedId));
    onReportDeleted(deletedId);
    const next = effectiveProducts.find((p) => p.id !== deletedId)?.id || null;
    setSelectedId(next);
  };

  const handleDuplicated = (cloned: AdminInstantClarityProduct) => {
    setStudioError(null);
    setEditorDirty(false);
    setDuplicateSource(null);
    setProducts((prev) => [...prev, cloned]);
    onReportSaved(cloned, true);
    setIsCreating(false);
    setSelectedId(cloned.id);
    setStudioNotice(
      `Duplicated as draft "${cloned.name}" (${cloned.slug}). Review and toggle Active when ready to publish.`
    );
  };

  const handleDuplicateById = (item: AdminInstantClarityProduct) => {
    setStudioError(null);
    setEditorDirty(false);
    const baseName = String(item.name || 'Consultation').trim();
    const existingNames = new Set(
      effectiveProducts.map((p) => String(p.name || '').trim().toLowerCase())
    );
    let copyNum = 1;
    let copyName = `${baseName} (Copy)`;
    while (existingNames.has(copyName.toLowerCase())) {
      copyNum += 1;
      copyName = `${baseName} (Copy ${copyNum})`;
    }
    const unsavedCopy: AdminInstantClarityProduct = {
      ...item,
      name: copyName,
      slug: slugifyProductName(copyName),
      is_active: false,
      is_featured: false,
      sort_order: Number(item.sort_order ?? effectiveProducts.length) + 1,
      prompt_chain_json: Array.isArray(item.prompt_chain_json)
        ? item.prompt_chain_json.map((s) => ({
            ...s,
            promptSlugs: Array.isArray(s.promptSlugs) ? [...s.promptSlugs] : [],
          }))
        : [],
    };
    setActiveTab('products');
    setDuplicateSource(unsavedCopy);
    setIsCreating(true);
    setSelectedId(null);
    setStudioNotice(
      `Loaded unsaved copy of "${baseName}". Rename it to update the URL slug automatically, then click Save draft to save to Supabase.`
    );
  };

  const handleExportSingleFromRow = async (item: AdminInstantClarityProduct) => {
    setStudioError(null);
    try {
      const token = await getAccessToken();
      const res = await fetch(
        `/api/admin/instant-clarity/products/${encodeURIComponent(item.id)}/export`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed to export consultation');
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `cosmic-council-report-${item.slug || item.id}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setStudioNotice(`Exported "${item.name}" as JSON.`);
    } catch (err) {
      setStudioError(err instanceof Error ? err.message : 'Failed to export consultation');
    }
  };

  const openImportExport = (
    focus: 'export' | 'import' | null,
    targetProduct: AdminInstantClarityProduct | null = null
  ) => {
    setImportExportFocus(focus);
    setImportExportProduct(targetProduct);
    setImportExportOpen(true);
  };

  const tabs: Array<{
    id: StudioTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'products', label: 'Products', icon: LayoutList },
    { id: 'topics', label: 'Topics', icon: Tags },
    { id: 'orders', label: 'Orders', icon: Wrench },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'settings', label: 'Global Settings', icon: Settings2 },
  ];

  const hasActiveFilter =
    searchQuery.trim().length > 0 || traditionFilter !== 'all' || statusFilter !== 'all';

  return (
    <div className="space-y-4">
      {/* Studio Top Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-cc-display text-2xl font-medium text-[#3D3830]">
            Instant Clarity
          </h2>
          <p className="mt-0.5 text-xs text-[#5C5449]">
            Consultations, topics, orders, funnel analytics, and inherited global settings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => openImportExport(null, selectedProduct)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-3.5 py-2 text-xs font-medium text-[#3D3830] hover:bg-[#EAE3D7] cursor-pointer"
          >
            <FileJson className="h-3.5 w-3.5 text-[#9A7C44]" />
            Import / Export
          </button>
          <button
            type="button"
            onClick={() => requestNavAction({ type: 'create' })}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-4 py-2 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            New product
          </button>
        </div>
      </div>

      {/* Clean Studio Tab Bar */}
      <div className="flex flex-wrap gap-1.5 border-b border-[#3D3830]/12 pb-2.5">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => requestNavAction({ type: 'tab', tab: tab.id })}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                active
                  ? 'bg-[#4A453D] text-[#FAF7F2]'
                  : 'text-[#5C5449] hover:bg-[#F1ECE3] hover:text-[#3D3830]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {studioError && (
        <div className="rounded-2xl border border-[#7A3E36]/25 bg-[#7A3E36]/8 px-4 py-3 text-xs text-[#7A3E36]">
          {studioError}
        </div>
      )}

      {studioNotice && (
        <div className="rounded-2xl border border-[#B8965A]/30 bg-[#F5EFE3]/70 px-4 py-3 text-xs text-[#5E4A24] flex items-center justify-between gap-2">
          <span>{studioNotice}</span>
          <button
            type="button"
            onClick={() => setStudioNotice(null)}
            className="text-[11px] font-medium text-[#8B7355] hover:text-[#3D3830] cursor-pointer shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Tab 1: Products — Desktop Independent-Scroll Split Workspace */}
      {activeTab === 'products' && (
        <div className="flex flex-col md:h-[calc(100vh-14.5rem)] md:min-h-[580px]">
          <div className="flex flex-col md:flex-row gap-4 md:flex-1 md:min-h-0 md:overflow-hidden">
            {/* Left Product Catalogue Sidebar (pinned search/filter + independent scroll) */}
            <aside className="w-full md:w-[300px] lg:w-[312px] shrink-0 flex flex-col md:h-full md:min-h-0 rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/12 overflow-hidden">
              {/* Pinned Search & Filters */}
              <div className="shrink-0 p-3.5 border-b border-[#3D3830]/10 bg-[#FDFBF7] space-y-2.5">
                <div className="relative">
                  <Search className="h-3.5 w-3.5 text-[#8B8275] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search products or slugs…"
                    aria-label="Search products"
                    className="w-full rounded-xl border border-[#3D3830]/14 bg-[#FAF7F2] pl-8 pr-7 py-1.5 text-xs text-[#3D3830] placeholder:text-[#8B8275] focus:border-[#4A453D] focus:outline-none"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear search"
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-[#8B8275] hover:text-[#3D3830] cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <CustomSelect
                    value={traditionFilter}
                    onChange={setTraditionFilter}
                    options={TRADITION_FILTER_OPTIONS}
                    size="sm"
                  />
                  <CustomSelect
                    value={statusFilter}
                    onChange={setStatusFilter}
                    options={STATUS_FILTER_OPTIONS}
                    size="sm"
                  />
                </div>

                <div className="flex items-center justify-between text-[11px] text-[#8B8275]">
                  <span>
                    Showing{' '}
                    <span className="font-mono tabular-nums text-[#3D3830]">
                      {filteredProducts.length}
                    </span>{' '}
                    of {effectiveProducts.length}
                  </span>
                  {hasActiveFilter && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setTraditionFilter('all');
                        setStatusFilter('all');
                      }}
                      className="font-medium text-[#5C5449] hover:text-[#3D3830] cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              {/* Scrollable Product List */}
              <div className="flex-1 min-h-0 max-h-[340px] md:max-h-none overflow-y-auto divide-y divide-[#3D3830]/8">
                {loadingStudio && effectiveProducts.length === 0 ? (
                  <div className="p-8 text-center text-xs text-[#8B8275]">Loading catalogue…</div>
                ) : filteredProducts.length === 0 ? (
                  <div className="p-8 text-center text-xs text-[#8B8275]">
                    <ScrollText className="h-5 w-5 mx-auto mb-2 text-[#8B8275]" />
                    {effectiveProducts.length === 0
                      ? 'No consultations or reports yet.'
                      : 'No products match your filters.'}
                  </div>
                ) : (
                  filteredProducts.map((item) => {
                    const active = !isCreating && item.id === selectedId;
                    const topic = item.topic_id ? topicById.get(item.topic_id) : null;
                    const palette = resolveTopicPalette(
                      topic || { color_token: 'aged_brass', accent_hex: null, tint_bg_hex: null }
                    );
                    const tradition = getTraditionLabel(item);
                    const typeLabel = getTypeLabel(item);
                    return (
                      <div
                        key={item.id}
                        className={`px-3.5 py-3 transition-colors ${
                          active
                            ? 'bg-[#EAE3D7]/80 ring-1 ring-inset ring-[#3D3830]/12'
                            : 'hover:bg-[#FAF7F2]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => requestNavAction({ type: 'select', id: item.id })}
                          className="w-full text-left cursor-pointer"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className="h-2 w-2 rounded-full shrink-0"
                                style={{ backgroundColor: palette.accentHex }}
                                title={topic?.name || item.category}
                              />
                              <span
                                className={`text-xs truncate ${
                                  active
                                    ? 'font-semibold text-[#3D3830]'
                                    : 'font-medium text-[#3D3830]'
                                }`}
                              >
                                {item.name}
                              </span>
                            </div>
                            <span className="font-mono text-[11px] tabular-nums text-[#8B7355] shrink-0">
                              {item.price_credits.toLocaleString()} cr
                            </span>
                          </div>

                          <div className="mt-1 pl-4 flex items-center justify-between gap-2 text-[11px] text-[#8B8275]">
                            <span className="truncate">
                              {tradition.label} · {typeLabel}
                            </span>
                            <span className="shrink-0 inline-flex items-center gap-1 text-[10.5px]">
                              {item.requires_synastry && (
                                <Users className="h-2.5 w-2.5 text-[#7A3E36]" />
                              )}
                              {item.is_active ? (
                                <span className="text-[#2D6A4F]">Active</span>
                              ) : (
                                <span className="text-[#7A3E36]">Draft</span>
                              )}
                            </span>
                          </div>

                          {item.promptReadiness && (
                            <div
                              className="mt-1 pl-4 text-[10.5px] leading-snug"
                              title={promptReadinessDisclaimer}
                            >
                              {item.promptReadiness.ready ? (
                                <span className="text-[#2D6A4F]">Ready</span>
                              ) : item.promptReadiness.missingSlugs.length > 0 ? (
                                <span className="text-[#A94438]">
                                  Missing prompt: {item.promptReadiness.missingSlugs.join(', ')}
                                </span>
                              ) : item.promptReadiness.emptySlugs.length > 0 ? (
                                <span className="text-[#A94438]">
                                  Empty prompt: {item.promptReadiness.emptySlugs.join(', ')}
                                </span>
                              ) : (
                                <span className="text-[#8B8275]">Audit unavailable</span>
                              )}
                            </div>
                          )}
                        </button>

                        <div className="mt-2 flex items-center gap-1.5 pl-4">
                          <button
                            type="button"
                            disabled={duplicatingId === item.id}
                            onClick={() => handleDuplicateById(item)}
                            className="inline-flex items-center gap-1 rounded-md border border-[#3D3830]/12 bg-[#FAF7F2] px-2 py-0.5 text-[10px] font-medium text-[#5C5449] hover:bg-[#EAE3D7] hover:text-[#3D3830] disabled:opacity-50 cursor-pointer"
                            title="Open unsaved copy in editor (saves only when you click Save draft)"
                          >
                            <Copy className="h-2.5 w-2.5" />
                            {duplicatingId === item.id ? 'Copying…' : 'Duplicate'}
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleExportSingleFromRow(item)}
                            className="inline-flex items-center gap-1 rounded-md border border-[#3D3830]/12 bg-[#FAF7F2] px-2 py-0.5 text-[10px] font-medium text-[#5C5449] hover:bg-[#EAE3D7] hover:text-[#3D3830] cursor-pointer"
                            title="Export this product as JSON"
                          >
                            <Download className="h-2.5 w-2.5" />
                            Export
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </aside>

            {/* Right Product Editor Panel (independent scroll with sticky internal header) */}
            <div className="flex-1 min-w-0 md:h-full md:min-h-0 md:overflow-y-auto rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/12">
              <ProductEditorialEditor
                product={selectedProduct}
                isCreating={isCreating}
                initialCreateDraft={duplicateSource}
                allProducts={effectiveProducts}
                topics={topics}
                authorCandidates={authorCandidates}
                prompts={prompts}
                recipes={recipes}
                modelOptions={modelOptions}
                creditPacks={creditPacks}
                globalSettings={globalSettings}
                resolvedPrompts={resolvedPrompts}
                promptReadinessDisclaimer={promptReadinessDisclaimer}
                getAccessToken={getAccessToken}
                onSaved={handleSaved}
                onDeleted={handleDeleted}
                onDuplicated={handleDuplicated}
                onRequestDuplicate={handleDuplicateById}
                onDirtyChange={setEditorDirty}
                onCancelCreate={() => {
                  setEditorDirty(false);
                  setDuplicateSource(null);
                  setIsCreating(false);
                  if (!selectedId && effectiveProducts[0]) {
                    setSelectedId(effectiveProducts[0].id);
                  }
                }}
                onOpenImportExport={(focus, target) => openImportExport(focus, target ?? null)}
              />
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Topics */}
      {activeTab === 'topics' && (
        <TopicsManagerTab
          topics={topics}
          products={effectiveProducts}
          getAccessToken={getAccessToken}
          onTopicsChanged={loadStudioData}
        />
      )}

      {/* Tab 3: Orders */}
      {activeTab === 'orders' && <OrdersDiagnosticsTab getAccessToken={getAccessToken} />}

      {/* Tab 4: Analytics */}
      {activeTab === 'analytics' && <FunnelAnalyticsTab getAccessToken={getAccessToken} />}

      {/* Tab 5: Global Settings */}
      {activeTab === 'settings' && (
        <GlobalSettingsTab
          getAccessToken={getAccessToken}
          prompts={prompts}
          modelOptions={modelOptions}
          initialSettings={globalSettings}
          initialResolvedPrompts={resolvedPrompts}
          onSettingsSaved={(payload) => {
            setGlobalSettings(payload.settings);
            setResolvedPrompts(payload.resolvedPrompts);
          }}
        />
      )}

      {/* Unsaved Changes Confirmation Dialog */}
      {pendingAction && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#3D3830]/40 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Unsaved changes"
        >
          <div className="w-full max-w-md rounded-3xl border border-[#3D3830]/15 bg-[#FAF7F2] p-6 shadow-xl space-y-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-[#9A7C44] shrink-0 mt-0.5" />
              <div>
                <h3 className="font-cc-display text-lg font-medium text-[#3D3830]">
                  Discard unsaved changes?
                </h3>
                <p className="mt-1 text-xs text-[#5C5449] leading-relaxed">
                  You have unsaved edits in the current product. Stay on this product to save them, or discard and continue.
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPendingAction(null)}
                className="rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-4 py-2 text-xs font-medium text-[#3D3830] hover:bg-[#EAE3D7] cursor-pointer"
              >
                Keep editing
              </button>
              <button
                type="button"
                onClick={() => executeNavAction(pendingAction)}
                className="rounded-full bg-[#7A3E36] px-4 py-2 text-xs font-medium text-[#FAF7F2] hover:bg-[#64322B] cursor-pointer"
              >
                Discard &amp; continue
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Portable Single & Bulk Import / Export Modal */}
      <ProductImportExportModal
        isOpen={importExportOpen}
        onClose={() => setImportExportOpen(false)}
        getAccessToken={getAccessToken}
        products={effectiveProducts}
        focusProduct={importExportProduct}
        initialFocus={importExportFocus}
        onImportComplete={async (summaryMessage, lastProductId) => {
          await loadStudioData();
          if (lastProductId) {
            setEditorDirty(false);
            setIsCreating(false);
            setSelectedId(lastProductId);
          }
          setStudioNotice(summaryMessage);
        }}
      />
    </div>
  );
};

export default AdminReportsManager;
