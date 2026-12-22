import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  LayoutList,
  Plus,
  ScrollText,
  Tags,
  Users,
  Wrench,
} from 'lucide-react';
import { resolveTopicPalette } from '../../lib/instantClaritySchema';
import type {
  ModelChoiceOption,
  PromptRecipeRecord,
  SystemPromptRecord,
} from './PromptLibraryManager';
import TopicsManagerTab from './instantClarity/TopicsManagerTab';
import OrdersDiagnosticsTab from './instantClarity/OrdersDiagnosticsTab';
import FunnelAnalyticsTab from './instantClarity/FunnelAnalyticsTab';
import ProductEditorialEditor from './instantClarity/ProductEditorialEditor';
import type {
  AdminInstantClarityProduct,
  AdminInstantClarityTopic,
  CreditPackLike,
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

type StudioTab = 'products' | 'topics' | 'orders' | 'analytics';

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
  const [recipes, setRecipes] = useState<PromptRecipeRecord[]>([]);
  const [loadingStudio, setLoadingStudio] = useState(true);
  const [studioNotice, setStudioNotice] = useState<string | null>(null);

  const [selectedId, setSelectedId] = useState<string | null>(reports[0]?.id || null);
  const [isCreating, setIsCreating] = useState(false);

  const loadStudioData = useCallback(async () => {
    setLoadingStudio(true);
    try {
      const token = await getAccessToken();
      const headers = { Authorization: `Bearer ${token}` };
      const [topicsRes, productsRes, recipesRes] = await Promise.all([
        fetch('/api/admin/instant-clarity/topics', { headers }).catch(() => null),
        fetch('/api/admin/instant-clarity/products', { headers }).catch(() => null),
        fetch('/api/admin/recipes', { headers }).catch(() => null),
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
      }

      if (recipesRes && recipesRes.ok) {
        const data = await recipesRes.json();
        if (Array.isArray(data.recipes)) setRecipes(data.recipes);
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

  // Prefer Instant Clarity products list (includes Phase 1 columns), fall back to legacy `reports` prop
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

  const selectedProduct = useMemo(
    () => effectiveProducts.find((p) => p.id === selectedId) || null,
    [effectiveProducts, selectedId]
  );

  const handleSaved = (saved: AdminInstantClarityProduct, isNew: boolean) => {
    setProducts((prev) => {
      if (isNew) return [...prev, saved];
      const exists = prev.some((p) => p.id === saved.id);
      return exists ? prev.map((p) => (p.id === saved.id ? saved : p)) : [...prev, saved];
    });
    onReportSaved(saved, isNew);
    if (isNew) {
      setIsCreating(false);
      setSelectedId(saved.id);
    }
  };

  const handleDeleted = (deletedId: string) => {
    setProducts((prev) => prev.filter((p) => p.id !== deletedId));
    onReportDeleted(deletedId);
    const next = effectiveProducts.find((p) => p.id !== deletedId)?.id || null;
    setSelectedId(next);
  };

  const tabs: Array<{ id: StudioTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'products', label: 'Products & Reports', icon: LayoutList },
    { id: 'topics', label: 'Topics', icon: Tags },
    { id: 'orders', label: 'Orders & Diagnostics', icon: Wrench },
    { id: 'analytics', label: 'Funnel Analytics', icon: BarChart3 },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-cc-display text-2xl font-medium text-[#3D3830]">
            Instant Clarity & Reports Studio
          </h2>
          <p className="mt-1 text-xs text-[#5C5449]">
            Zero-deploy control over consultation topics, 3-part micro sales pages, credit-pack pricing previews, multi-pass prompt chains, order diagnostics, and privacy-safe funnel analytics.
          </p>
        </div>
        {activeTab === 'products' && (
          <button
            type="button"
            onClick={() => {
              setIsCreating(true);
              setSelectedId(null);
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-4 py-2 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            New Consultation
          </button>
        )}
      </div>

      {/* Top Studio Tab Bar */}
      <div className="flex flex-wrap gap-2 border-b border-[#3D3830]/12 pb-3">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium transition-colors cursor-pointer ${
                active
                  ? 'bg-[#4A453D] text-[#FAF7F2]'
                  : 'bg-[#F1ECE3]/70 text-[#5C5449] hover:bg-[#EAE3D7]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {studioNotice && (
        <div className="rounded-2xl border border-[#B8965A]/30 bg-[#F5EFE3]/70 px-4 py-3 text-xs text-[#5E4A24]">
          {studioNotice}
        </div>
      )}

      {/* Tab 1: Products & Reports */}
      {activeTab === 'products' && (
        <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-5 items-start">
          {/* Left Catalog List */}
          <div className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/12 overflow-hidden divide-y divide-[#3D3830]/8">
            {loadingStudio && effectiveProducts.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#8B8275]">Loading catalog…</div>
            ) : effectiveProducts.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#8B8275]">
                <ScrollText className="h-6 w-6 mx-auto mb-2" />
                No consultations or reports yet.
              </div>
            ) : (
              effectiveProducts.map((item) => {
                const active = !isCreating && item.id === selectedId;
                const topic = item.topic_id ? topicById.get(item.topic_id) : null;
                const palette = resolveTopicPalette(
                  topic || { color_token: 'aged_brass', accent_hex: null, tint_bg_hex: null }
                );
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setIsCreating(false);
                      setSelectedId(item.id);
                    }}
                    className={`w-full text-left p-4 transition-colors cursor-pointer ${
                      active ? 'bg-[#EAE3D7]/75' : 'hover:bg-[#FAF7F2]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: palette.accentHex }}
                          title={topic?.name || item.category}
                        />
                        <span className="text-xs font-semibold text-[#3D3830] truncate">
                          {item.name}
                        </span>
                      </div>
                      <span className="font-mono text-[11px] tabular-nums text-[#8B7355] shrink-0">
                        {item.price_credits.toLocaleString()} cr
                      </span>
                    </div>
                    <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-[#8B8275]">
                      <span className="truncate">{topic?.name || item.category}</span>
                      <span className="font-mono text-[10px] shrink-0 inline-flex items-center gap-1">
                        {item.requires_synastry && <Users className="h-2.5 w-2.5 text-[#63353E]" />}
                        {item.prompt_chain_json?.length || 0} passes
                        {item.is_featured ? ' · ★' : ''}
                        {!item.is_active ? ' · Hidden' : ''}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Right Rich Editorial & Legacy Chain Editor */}
          <ProductEditorialEditor
            product={selectedProduct}
            isCreating={isCreating}
            allProducts={effectiveProducts}
            topics={topics}
            prompts={prompts}
            recipes={recipes}
            modelOptions={modelOptions}
            creditPacks={creditPacks}
            getAccessToken={getAccessToken}
            onSaved={handleSaved}
            onDeleted={handleDeleted}
          />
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

      {/* Tab 3: Orders & Diagnostics */}
      {activeTab === 'orders' && <OrdersDiagnosticsTab getAccessToken={getAccessToken} />}

      {/* Tab 4: Funnel Analytics */}
      {activeTab === 'analytics' && <FunnelAnalyticsTab getAccessToken={getAccessToken} />}
    </div>
  );
};

export default AdminReportsManager;
