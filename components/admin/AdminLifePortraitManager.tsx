import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  Compass,
  Eye,
  Image as ImageIcon,
  Layers,
  Loader2,
  Plus,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import CustomSelect, { type CustomSelectOption } from '../app/CustomSelect';
import LifePortraitIllustration from '../app/lifePortrait/LifePortraitIllustration';
import type { ModelChoiceOption } from './PromptLibraryManager';
import {
  LIFE_PORTRAIT_ILLUSTRATION_REGISTRY,
  type LifePortraitAdminConfig,
  type LifePortraitDiscoveryBlueprint,
  type LifePortraitDomainKey,
  type LifePortraitIllustrationMeta,
  type LifePortraitReadingMode,
  type LifePortraitSectionKind,
  type LifePortraitSectionOrdering,
  type LifePortraitTopicAdminRecord,
} from '../../lib/lifePortraitTypes';

interface AdminLifePortraitManagerProps {
  getAccessToken: () => Promise<string | null>;
  modelOptions: ModelChoiceOption[];
}

type StudioSubTab =
  | 'domains'
  | 'topics'
  | 'prompts-models'
  | 'illustrations'
  | 'preview';

interface PromptRecipeOption {
  slug: string;
  name: string;
  target_type: string;
  is_active: boolean;
}

const DOMAIN_ORDER: readonly LifePortraitDomainKey[] = [
  'life',
  'relationships',
  'career',
  'wealth',
  'wellbeing',
  'evolution',
];

const DOMAIN_LABELS: Record<LifePortraitDomainKey, string> = {
  life: 'I · Life',
  relationships: 'II · Relationships',
  career: 'III · Career',
  wealth: 'IV · Wealth',
  wellbeing: 'V · Wellbeing',
  evolution: 'VI · Evolution',
};

const CLAUSE_KIND_OPTIONS: CustomSelectOption[] = [
  { value: 'planet_house', label: 'Planet in House (D1)' },
  { value: 'planet_sign', label: 'Planet in Sign (D1)' },
  { value: 'ascendant', label: 'Ascendant Sign' },
  { value: 'ascendant_lord', label: 'Lagnesh Placement' },
  { value: 'house_lordship', label: 'House Lord Placement' },
  { value: 'conjunction', label: 'Planetary Conjunction' },
  { value: 'yoga_dosha', label: 'Classical Yoga / Dosha' },
  { value: 'special_condition', label: 'Special Condition (Vargottama / Neecha Bhanga / Combust)' },
  { value: 'divisional_placement', label: 'Divisional (D9 / D10) Placement' },
];

const PLANET_OPTIONS: CustomSelectOption[] = [
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
  'Rahu',
  'Ketu',
].map((p) => ({ value: p, label: p }));

const SIGN_OPTIONS: CustomSelectOption[] = [
  'Aries',
  'Taurus',
  'Gemini',
  'Cancer',
  'Leo',
  'Virgo',
  'Libra',
  'Scorpio',
  'Sagittarius',
  'Capricorn',
  'Aquarius',
  'Pisces',
].map((s) => ({ value: s, label: s }));

const HOUSE_OPTIONS: CustomSelectOption[] = Array.from({ length: 12 }, (_, idx) => ({
  value: String(idx + 1),
  label: `House ${idx + 1}`,
}));

const CATEGORY_OPTIONS: CustomSelectOption[] = [
  { value: 'foundational', label: 'Foundational Placement' },
  { value: 'pattern', label: 'Chart Pattern / Contrast' },
  { value: 'overview', label: 'Domain Overview Override' },
];

interface TopicFormDraft {
  id: string | null;
  slug: string;
  domain_key: LifePortraitDomainKey;
  category: LifePortraitSectionKind;
  title: string;
  short_hook: string;
  priority_weight: number;
  sort_order: number;
  illustration_key: string;
  model_override: string;
  prompt_instruction_override: string;
  applicability_clauses_json_text: string;
  is_active: boolean;
}

function emptyTopicDraft(domain: LifePortraitDomainKey = 'life'): TopicFormDraft {
  return {
    id: null,
    slug: '',
    domain_key: domain,
    category: 'pattern',
    title: '',
    short_hook: '',
    priority_weight: 60,
    sort_order: 100,
    illustration_key: `domain-${domain}`,
    model_override: '',
    prompt_instruction_override: '',
    applicability_clauses_json_text: '{}',
    is_active: true,
  };
}

export const AdminLifePortraitManager: React.FC<AdminLifePortraitManagerProps> = ({
  getAccessToken,
  modelOptions,
}) => {
  const [subTab, setSubTab] = useState<StudioSubTab>('domains');
  const [loading, setLoading] = useState(true);
  const [savingConfig, setSavingConfig] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [config, setConfig] = useState<LifePortraitAdminConfig | null>(null);
  const [topics, setTopics] = useState<LifePortraitTopicAdminRecord[]>([]);
  const [illustrations, setIllustrations] = useState<LifePortraitIllustrationMeta[]>([
    ...LIFE_PORTRAIT_ILLUSTRATION_REGISTRY,
  ]);
  const [promptRecipes, setPromptRecipes] = useState<PromptRecipeOption[]>([]);
  const [aiRuntime, setAiRuntime] = useState<{
    consultationModel: string;
    openrouterReady: boolean;
  } | null>(null);

  // Topics CRUD & clause builder state
  const [topicFilterDomain, setTopicFilterDomain] = useState<'all' | LifePortraitDomainKey>('all');
  const [editingTopic, setEditingTopic] = useState<TopicFormDraft | null>(null);
  const [savingTopic, setSavingTopic] = useState(false);
  const [clauseKind, setClauseKind] = useState<string>('planet_house');
  const [clausePlanet, setClausePlanet] = useState<string>('Mars');
  const [clauseSign, setClauseSign] = useState<string>('Libra');
  const [clauseHouse, setClauseHouse] = useState<string>('12');
  const [clauseExtraText, setClauseExtraText] = useState<string>('');
  const [copiedIllustrationKey, setCopiedIllustrationKey] = useState<string | null>(null);

  // Blueprint dry-run preview state
  const [previewProfileInput, setPreviewProfileInput] = useState<string>('reference');
  const [previewLoading, setPreviewLoading] = useState<boolean>(false);
  const [previewResult, setPreviewResult] = useState<{
    profileId: string;
    totalTopicsEvaluated: number;
    matchedTopicSlugs: string[];
    blueprint: LifePortraitDiscoveryBlueprint;
  } | null>(null);

  const loadStudio = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error('Not signed in.');
      const res = await fetch('/api/admin/life-portrait/config', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body.error || 'Failed to load Life Portrait studio configuration.');
      }
      setConfig(body.config as LifePortraitAdminConfig);
      setTopics(Array.isArray(body.topics) ? body.topics : []);
      if (Array.isArray(body.illustrations)) {
        setIllustrations(body.illustrations);
      }
      setPromptRecipes(Array.isArray(body.promptRecipes) ? body.promptRecipes : []);
      setAiRuntime(body.aiRuntime || null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load Life Portrait Studio.');
    } finally {
      setLoading(false);
    }
  }, [getAccessToken]);

  useEffect(() => {
    void loadStudio();
  }, [loadStudio]);

  const illustrationOptions: CustomSelectOption[] = useMemo(
    () =>
      illustrations.map((ill) => ({
        value: ill.key,
        label: ill.label,
        description: ill.assetLabel,
      })),
    [illustrations]
  );

  const recipeOptions: CustomSelectOption[] = useMemo(
    () => [
      { value: '', label: 'Built-in Editorial Prompt System (Default)' },
      ...promptRecipes.map((r) => ({
        value: r.slug,
        label: r.name,
        description: `${r.slug}${r.is_active ? '' : ' (inactive)'}`,
      })),
    ],
    [promptRecipes]
  );

  const handleSaveConfig = async () => {
    if (!config) return;
    setSavingConfig(true);
    setError(null);
    setNotice(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error('Not signed in.');
      const res = await fetch('/api/admin/life-portrait/config', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ config }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body.error || 'Failed to save Life Portrait configuration.');
      }
      setConfig(body.config as LifePortraitAdminConfig);
      setNotice('Life Portrait configuration saved and server cache invalidated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSavingConfig(false);
    }
  };

  const handleAppendClause = () => {
    if (!editingTopic) return;
    let nextClause: Record<string, unknown>;
    if (clauseKind === 'planet_house') {
      nextClause = { kind: 'planet_house', planet: clausePlanet, house: Number(clauseHouse) };
    } else if (clauseKind === 'planet_sign') {
      nextClause = { kind: 'planet_sign', planet: clausePlanet, sign: clauseSign };
    } else if (clauseKind === 'ascendant') {
      nextClause = { kind: 'ascendant', ascendantSign: clauseSign };
    } else if (clauseKind === 'ascendant_lord') {
      nextClause = { kind: 'ascendant_lord', inHouse: Number(clauseHouse) };
    } else if (clauseKind === 'house_lordship') {
      nextClause = {
        kind: 'house_lordship',
        lordOfHouse: Number(clauseHouse),
        inHouse: Number(clauseExtraText) || 1,
      };
    } else if (clauseKind === 'conjunction') {
      nextClause = {
        kind: 'conjunction',
        planet: clausePlanet,
        secondaryPlanet: clauseExtraText.trim() || 'Moon',
      };
    } else if (clauseKind === 'yoga_dosha') {
      nextClause = {
        kind: 'yoga_dosha',
        yogaName: clauseExtraText.trim() || 'vipareeta-raja-yoga',
      };
    } else if (clauseKind === 'special_condition') {
      nextClause = {
        kind: 'special_condition',
        planet: clausePlanet,
        planetCondition: clauseExtraText.trim() || 'vargottama',
      };
    } else {
      nextClause = {
        kind: 'divisional_placement',
        divisionalChart: 'D9',
        planet: clausePlanet,
        sign: clauseSign,
      };
    }

    try {
      const parsed = JSON.parse(editingTopic.applicability_clauses_json_text || '{}');
      let updatedPayload: Record<string, unknown>;
      if (Array.isArray(parsed?.clauses)) {
        updatedPayload = {
          ...parsed,
          clauses: [...parsed.clauses, nextClause],
        };
      } else if (parsed && typeof parsed === 'object' && typeof parsed.kind === 'string') {
        updatedPayload = {
          clauses: [parsed, nextClause],
          matchMode: 'all',
        };
      } else {
        updatedPayload = { clauses: [nextClause], matchMode: 'all' };
      }
      setEditingTopic({
        ...editingTopic,
        applicability_clauses_json_text: JSON.stringify(updatedPayload, null, 2),
      });
    } catch {
      setEditingTopic({
        ...editingTopic,
        applicability_clauses_json_text: JSON.stringify(
          { clauses: [nextClause], matchMode: 'all' },
          null,
          2
        ),
      });
    }
  };

  const handleSaveTopic = async () => {
    if (!editingTopic) return;
    setSavingTopic(true);
    setError(null);
    setNotice(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error('Not signed in.');

      const parsedClauses = JSON.parse(editingTopic.applicability_clauses_json_text || '{}');
      const payload = {
        slug: editingTopic.slug,
        domain_key: editingTopic.domain_key,
        category: editingTopic.category,
        title: editingTopic.title,
        short_hook: editingTopic.short_hook,
        priority_weight: editingTopic.priority_weight,
        sort_order: editingTopic.sort_order,
        illustration_key: editingTopic.illustration_key,
        model_override: editingTopic.model_override || null,
        prompt_instruction_override: editingTopic.prompt_instruction_override || null,
        applicability_clauses_jsonb: parsedClauses,
        is_active: editingTopic.is_active,
      };

      const isEdit = Boolean(editingTopic.id);
      const url = isEdit
        ? `/api/admin/life-portrait/topics/${encodeURIComponent(editingTopic.id!)}`
        : '/api/admin/life-portrait/topics';
      const res = await fetch(url, {
        method: isEdit ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body.error || 'Failed to save topic.');
      }

      const savedTopic = body.topic as LifePortraitTopicAdminRecord;
      setTopics((prev) =>
        isEdit
          ? prev.map((t) => (t.id === savedTopic.id ? savedTopic : t))
          : [...prev, savedTopic].sort((a, b) => a.sort_order - b.sort_order)
      );
      setEditingTopic(null);
      setNotice(`Topic "${savedTopic.title}" saved.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save topic.');
    } finally {
      setSavingTopic(false);
    }
  };

  const handleDeleteTopic = async (topic: LifePortraitTopicAdminRecord) => {
    setError(null);
    setNotice(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error('Not signed in.');
      const res = await fetch(`/api/admin/life-portrait/topics/${encodeURIComponent(topic.id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body.error || 'Failed to delete topic.');
      }
      setTopics((prev) => prev.filter((t) => t.id !== topic.id));
      setNotice(`Topic "${topic.title}" removed.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  const handleRunPreview = async () => {
    setPreviewLoading(true);
    setError(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error('Not signed in.');
      const res = await fetch('/api/admin/life-portrait/blueprint-preview', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          profileId: previewProfileInput.trim() || 'reference',
          configOverride: config ?? undefined,
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body.error || 'Blueprint dry-run failed.');
      }
      setPreviewResult(body);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Blueprint dry-run failed.');
    } finally {
      setPreviewLoading(false);
    }
  };

  const filteredTopics = useMemo(
    () =>
      topicFilterDomain === 'all'
        ? topics
        : topics.filter((t) => t.domain_key === topicFilterDomain),
    [topicFilterDomain, topics]
  );

  if (loading || !config) {
    return (
      <div className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-8 flex items-center justify-center gap-2.5 text-sm text-[#5C5449]">
        <Loader2 className="h-4 w-4 animate-spin text-[#B8965A]" />
        <span>Loading Life Portrait Studio...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Studio Sub-Navigation & Save Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-1.5 rounded-2xl bg-[#F1ECE3] p-1">
          {(
            [
              { id: 'domains', label: 'Domains & Pricing', icon: BookOpen },
              { id: 'topics', label: `Topics & Rules (${topics.length})`, icon: Layers },
              { id: 'prompts-models', label: 'Prompts & Models', icon: Sparkles },
              { id: 'illustrations', label: 'Illustrations', icon: ImageIcon },
              { id: 'preview', label: 'Blueprint Preview', icon: Eye },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubTab(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#FDFBF7] text-[#3D3830] shadow-xs'
                    : 'text-[#5C5449] hover:text-[#3D3830]'
                }`}
              >
                <Icon className="h-3.5 w-3.5 text-[#8B7355]" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => void loadStudio()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-2 text-xs font-medium text-[#5C5449] hover:text-[#3D3830] cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Reload</span>
          </button>
          <button
            type="button"
            disabled={savingConfig}
            onClick={() => void handleSaveConfig()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#4A453D] px-4 py-2 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-50 cursor-pointer"
          >
            {savingConfig ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            <span>Save Studio Config</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-[#7A3E36]/25 bg-[#7A3E36]/8 px-4 py-3 text-xs text-[#7A3E36]">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-2xl border border-[#2D6A4F]/25 bg-[#2D6A4F]/8 px-4 py-3 text-xs text-[#2D6A4F]">
          {notice}
        </div>
      )}

      {/* SUBTAB 1: DOMAINS & PRICING */}
      {subTab === 'domains' && (
        <div className="space-y-5">
          <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 sm:p-6 space-y-4">
            <h2 className="font-cc-display text-xl font-medium text-[#3D3830]">
              Global Entitlement & Presentation Policy
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <label className="flex items-start gap-3 rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.complimentaryFirstLifeEnabled}
                  onChange={(e) =>
                    setConfig({ ...config, complimentaryFirstLifeEnabled: e.target.checked })
                  }
                  className="mt-0.5 h-4 w-4 accent-[#4A453D]"
                />
                <span className="space-y-1">
                  <span className="block text-xs font-semibold text-[#3D3830]">
                    Complimentary First Life Edition
                  </span>
                  <span className="block text-[11px] text-[#5C5449]">
                    Grants every account one free Chapter I (Life) unlock on its first profile.
                  </span>
                </span>
              </label>

              <div className="space-y-1.5">
                <label className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8B8275]">
                  Default Reading Mode
                </label>
                <CustomSelect
                  value={config.defaultViewMode}
                  onChange={(val) =>
                    setConfig({ ...config, defaultViewMode: val as LifePortraitReadingMode })
                  }
                  options={[
                    { value: 'explore', label: 'Explore Mode (Discoveries + Modal Reader)' },
                    { value: 'report', label: 'Report Mode (Full Digital Book)' },
                  ]}
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8B8275]">
                  Section Ordering Policy
                </label>
                <CustomSelect
                  value={config.sectionOrdering}
                  onChange={(val) =>
                    setConfig({ ...config, sectionOrdering: val as LifePortraitSectionOrdering })
                  }
                  options={[
                    { value: 'prominence', label: 'Prominence & Priority Weight First' },
                    { value: 'classical_sequence', label: 'Classical Planetary Sequence' },
                  ]}
                />
              </div>
            </div>
          </section>

          <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {DOMAIN_ORDER.map((key) => {
              const dom = config.domains[key];
              return (
                <div
                  key={key}
                  className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 space-y-4"
                >
                  <div className="flex items-center justify-between gap-3 border-b border-[#3D3830]/10 pb-3">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8B8275]">
                        {DOMAIN_LABELS[key]}
                      </p>
                      <h3 className="font-cc-display text-lg font-medium text-[#3D3830]">
                        {dom.editorialTitle}
                      </h3>
                    </div>
                    <label className="inline-flex items-center gap-2 text-xs text-[#5C5449] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={dom.isActive}
                        onChange={(e) =>
                          setConfig({
                            ...config,
                            domains: {
                              ...config.domains,
                              [key]: { ...dom, isActive: e.target.checked },
                            },
                          })
                        }
                        className="h-4 w-4 accent-[#4A453D]"
                      />
                      <span>Active</span>
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1 sm:col-span-2">
                      <label className="block text-[11px] font-medium text-[#8B8275]">
                        Editorial Title
                      </label>
                      <input
                        type="text"
                        value={dom.editorialTitle}
                        onChange={(e) =>
                          setConfig({
                            ...config,
                            domains: {
                              ...config.domains,
                              [key]: { ...dom, editorialTitle: e.target.value },
                            },
                          })
                        }
                        className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 text-xs text-[#3D3830]"
                      />
                    </div>

                    <div className="space-y-1 sm:col-span-2">
                      <label className="block text-[11px] font-medium text-[#8B8275]">
                        Subtitle
                      </label>
                      <textarea
                        rows={2}
                        value={dom.subtitle}
                        onChange={(e) =>
                          setConfig({
                            ...config,
                            domains: {
                              ...config.domains,
                              [key]: { ...dom, subtitle: e.target.value },
                            },
                          })
                        }
                        className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 text-xs text-[#3D3830]"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="block text-[11px] font-medium text-[#8B8275]">
                        Credit Price
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={10000}
                        value={dom.creditCost}
                        onChange={(e) =>
                          setConfig({
                            ...config,
                            domains: {
                              ...config.domains,
                              [key]: {
                                ...dom,
                                creditCost: Math.max(0, Math.floor(Number(e.target.value) || 0)),
                              },
                            },
                          })
                        }
                        className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 text-xs font-mono tabular-nums text-[#3D3830]"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="block text-[11px] font-medium text-[#8B8275]">
                        Display Order
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={99}
                        value={dom.sortOrder}
                        onChange={(e) =>
                          setConfig({
                            ...config,
                            domains: {
                              ...config.domains,
                              [key]: {
                                ...dom,
                                sortOrder: Math.max(1, Math.floor(Number(e.target.value) || 1)),
                              },
                            },
                          })
                        }
                        className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 text-xs font-mono tabular-nums text-[#3D3830]"
                      />
                    </div>

                    <div className="space-y-1 sm:col-span-2">
                      <label className="block text-[11px] font-medium text-[#8B8275]">
                        Banner Illustration Plate
                      </label>
                      <CustomSelect
                        value={dom.illustrationKey}
                        onChange={(val) =>
                          setConfig({
                            ...config,
                            domains: {
                              ...config.domains,
                              [key]: { ...dom, illustrationKey: val },
                            },
                          })
                        }
                        options={illustrationOptions}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </section>
        </div>
      )}

      {/* SUBTAB 2: TOPICS & APPLICABILITY RULES */}
      {subTab === 'topics' && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 sm:p-5">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-56">
                <CustomSelect
                  value={topicFilterDomain}
                  onChange={(val) => setTopicFilterDomain(val as 'all' | LifePortraitDomainKey)}
                  options={[
                    { value: 'all', label: `All Domains (${topics.length})` },
                    ...DOMAIN_ORDER.map((dk) => ({
                      value: dk,
                      label: `${DOMAIN_LABELS[dk]} (${topics.filter((t) => t.domain_key === dk).length})`,
                    })),
                  ]}
                />
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                setEditingTopic(
                  emptyTopicDraft(topicFilterDomain === 'all' ? 'life' : topicFilterDomain)
                )
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#4A453D] px-4 py-2 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>New Discovery Topic</span>
            </button>
          </div>

          {editingTopic && (
            <section className="rounded-3xl border border-[#B8965A]/45 bg-[#FDFBF7] p-5 sm:p-6 space-y-5">
              <div className="flex items-center justify-between gap-3 border-b border-[#3D3830]/10 pb-3">
                <h3 className="font-cc-display text-xl font-medium text-[#3D3830]">
                  {editingTopic.id ? `Edit Topic · ${editingTopic.slug}` : 'Create Discovery Topic'}
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingTopic(null)}
                  className="text-xs text-[#5C5449] hover:text-[#3D3830] cursor-pointer"
                >
                  Cancel
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="block text-[11px] font-medium text-[#8B8275]">Slug</label>
                  <input
                    type="text"
                    disabled={Boolean(editingTopic.id)}
                    value={editingTopic.slug}
                    onChange={(e) => setEditingTopic({ ...editingTopic, slug: e.target.value })}
                    placeholder="e.g. saturn-10th-house-craft"
                    className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 text-xs font-mono text-[#3D3830] disabled:opacity-60"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] font-medium text-[#8B8275]">Domain</label>
                  <CustomSelect
                    value={editingTopic.domain_key}
                    onChange={(val) =>
                      setEditingTopic({
                        ...editingTopic,
                        domain_key: val as LifePortraitDomainKey,
                      })
                    }
                    options={DOMAIN_ORDER.map((dk) => ({
                      value: dk,
                      label: DOMAIN_LABELS[dk],
                    }))}
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] font-medium text-[#8B8275]">Category</label>
                  <CustomSelect
                    value={editingTopic.category}
                    onChange={(val) =>
                      setEditingTopic({
                        ...editingTopic,
                        category: val as LifePortraitSectionKind,
                      })
                    }
                    options={CATEGORY_OPTIONS}
                  />
                </div>

                <div className="space-y-1 md:col-span-2">
                  <label className="block text-[11px] font-medium text-[#8B8275]">Title</label>
                  <input
                    type="text"
                    value={editingTopic.title}
                    onChange={(e) => setEditingTopic({ ...editingTopic, title: e.target.value })}
                    placeholder="Editorial heading for this chart discovery"
                    className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 text-xs text-[#3D3830]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] font-medium text-[#8B8275]">
                    Priority Weight (1–100)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={editingTopic.priority_weight}
                    onChange={(e) =>
                      setEditingTopic({
                        ...editingTopic,
                        priority_weight: Math.max(
                          1,
                          Math.min(100, Math.round(Number(e.target.value) || 50))
                        ),
                      })
                    }
                    className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 text-xs font-mono tabular-nums text-[#3D3830]"
                  />
                </div>

                <div className="space-y-1 md:col-span-3">
                  <label className="block text-[11px] font-medium text-[#8B8275]">
                    Short Editorial Hook
                  </label>
                  <textarea
                    rows={2}
                    value={editingTopic.short_hook}
                    onChange={(e) =>
                      setEditingTopic({ ...editingTopic, short_hook: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 text-xs text-[#3D3830]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-medium text-[#8B8275]">
                    Illustration Plate
                  </label>
                  <CustomSelect
                    value={editingTopic.illustration_key}
                    onChange={(val) =>
                      setEditingTopic({ ...editingTopic, illustration_key: val })
                    }
                    options={illustrationOptions}
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] font-medium text-[#8B8275]">
                    Topic Model Override
                  </label>
                  <CustomSelect
                    value={editingTopic.model_override}
                    onChange={(val) => setEditingTopic({ ...editingTopic, model_override: val })}
                    options={modelOptions}
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] font-medium text-[#8B8275]">Sort Order</label>
                  <input
                    type="number"
                    min={0}
                    max={9999}
                    value={editingTopic.sort_order}
                    onChange={(e) =>
                      setEditingTopic({
                        ...editingTopic,
                        sort_order: Math.max(0, Math.round(Number(e.target.value) || 0)),
                      })
                    }
                    className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 text-xs font-mono tabular-nums text-[#3D3830]"
                  />
                </div>

                {/* Clause Predicate Quick Builder */}
                <div className="md:col-span-3 rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 space-y-3">
                  <p className="text-xs font-semibold text-[#3D3830]">
                    Deterministic Applicability Clause Builder
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 items-end">
                    <div className="space-y-1">
                      <label className="block text-[10px] text-[#8B8275]">Predicate Kind</label>
                      <CustomSelect
                        value={clauseKind}
                        onChange={setClauseKind}
                        options={CLAUSE_KIND_OPTIONS}
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-[10px] text-[#8B8275]">Planet</label>
                      <CustomSelect
                        value={clausePlanet}
                        onChange={setClausePlanet}
                        options={PLANET_OPTIONS}
                      />
                    </div>
                    {clauseKind === 'planet_sign' ||
                    clauseKind === 'ascendant' ||
                    clauseKind === 'divisional_placement' ? (
                      <div className="space-y-1">
                        <label className="block text-[10px] text-[#8B8275]">Sign</label>
                        <CustomSelect
                          value={clauseSign}
                          onChange={setClauseSign}
                          options={SIGN_OPTIONS}
                        />
                      </div>
                    ) : (
                      <div className="space-y-1">
                        <label className="block text-[10px] text-[#8B8275]">House</label>
                        <CustomSelect
                          value={clauseHouse}
                          onChange={setClauseHouse}
                          options={HOUSE_OPTIONS}
                        />
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={handleAppendClause}
                      className="min-h-[38px] rounded-xl border border-[#3D3830]/20 bg-[#FDFBF7] px-3 py-2 text-xs font-medium text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
                    >
                      + Append Clause
                    </button>
                  </div>
                  {(clauseKind === 'yoga_dosha' ||
                    clauseKind === 'special_condition' ||
                    clauseKind === 'conjunction' ||
                    clauseKind === 'house_lordship') && (
                    <input
                      type="text"
                      value={clauseExtraText}
                      onChange={(e) => setClauseExtraText(e.target.value)}
                      placeholder={
                        clauseKind === 'yoga_dosha'
                          ? 'Yoga key (e.g. vipareeta-raja-yoga, kemadruma-yoga)'
                          : clauseKind === 'special_condition'
                          ? 'Condition (e.g. vargottama, neecha_bhanga, combust, retrograde)'
                          : clauseKind === 'conjunction'
                          ? 'Secondary planet (e.g. Moon)'
                          : 'Target house number (e.g. 12)'
                      }
                      className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-2 text-xs text-[#3D3830]"
                    />
                  )}
                  <div className="space-y-1">
                    <label className="block text-[11px] font-medium text-[#8B8275]">
                      Applicability Clauses JSON (`{'{}'}` matches all Vedic charts)
                    </label>
                    <textarea
                      rows={5}
                      value={editingTopic.applicability_clauses_json_text}
                      onChange={(e) =>
                        setEditingTopic({
                          ...editingTopic,
                          applicability_clauses_json_text: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-2 text-xs font-mono text-[#3D3830]"
                    />
                  </div>
                </div>

                <div className="space-y-1 md:col-span-3">
                  <label className="block text-[11px] font-medium text-[#8B8275]">
                    Topic Editorial Prompt Instruction Override (Optional)
                  </label>
                  <textarea
                    rows={3}
                    value={editingTopic.prompt_instruction_override}
                    onChange={(e) =>
                      setEditingTopic({
                        ...editingTopic,
                        prompt_instruction_override: e.target.value,
                      })
                    }
                    placeholder="Specific interpretive nuance or classical emphasis for this topic..."
                    className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 text-xs text-[#3D3830]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <label className="inline-flex items-center gap-2 text-xs text-[#3D3830] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingTopic.is_active}
                    onChange={(e) =>
                      setEditingTopic({ ...editingTopic, is_active: e.target.checked })
                    }
                    className="h-4 w-4 accent-[#4A453D]"
                  />
                  <span>Active in Blueprint Matching</span>
                </label>
                <button
                  type="button"
                  disabled={savingTopic}
                  onClick={() => void handleSaveTopic()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#4A453D] px-5 py-2.5 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-50 cursor-pointer"
                >
                  {savingTopic ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Save className="h-3.5 w-3.5" />
                  )}
                  <span>{editingTopic.id ? 'Update Topic' : 'Create Topic'}</span>
                </button>
              </div>
            </section>
          )}

          <div className="grid grid-cols-1 gap-3">
            {filteredTopics.length === 0 ? (
              <div className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-8 text-center text-xs text-[#5C5449]">
                No custom catalog topics match this filter yet.
              </div>
            ) : (
              filteredTopics.map((topic) => (
                <div
                  key={topic.id}
                  className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#8B8275]">
                      <span className="font-mono">{topic.slug}</span>
                      <span>·</span>
                      <span>{DOMAIN_LABELS[topic.domain_key]}</span>
                      <span>·</span>
                      <span className="capitalize">{topic.category}</span>
                      <span>·</span>
                      <span className="tabular-nums">Weight {topic.priority_weight}</span>
                      {!topic.is_active && (
                        <>
                          <span>·</span>
                          <span className="text-[#7A3E36]">Inactive</span>
                        </>
                      )}
                    </div>
                    <h4 className="font-cc-display text-lg font-medium text-[#3D3830]">
                      {topic.title}
                    </h4>
                    <p className="text-xs text-[#5C5449] line-clamp-2">{topic.short_hook}</p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        setEditingTopic({
                          id: topic.id,
                          slug: topic.slug,
                          domain_key: topic.domain_key,
                          category: topic.category,
                          title: topic.title,
                          short_hook: topic.short_hook,
                          priority_weight: topic.priority_weight,
                          sort_order: topic.sort_order,
                          illustration_key: topic.illustration_key,
                          model_override: topic.model_override || '',
                          prompt_instruction_override: topic.prompt_instruction_override || '',
                          applicability_clauses_json_text: JSON.stringify(
                            topic.applicability_clauses_jsonb || {},
                            null,
                            2
                          ),
                          is_active: topic.is_active,
                        })
                      }
                      className="rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-1.5 text-xs font-medium text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteTopic(topic)}
                      aria-label={`Delete ${topic.title}`}
                      className="rounded-xl border border-[#7A3E36]/20 bg-[#FAF7F2] p-2 text-[#7A3E36] hover:bg-[#7A3E36]/10 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* SUBTAB 3: PROMPTS & STAGE MODELS */}
      {subTab === 'prompts-models' && (
        <div className="space-y-5">
          <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#3D3830]/10 pb-3">
              <div>
                <h2 className="font-cc-display text-xl font-medium text-[#3D3830]">
                  Per-Stage OpenRouter Model Overrides
                </h2>
                <p className="text-xs text-[#5C5449]">
                  Empty overrides inherit the platform Consultation Model (
                  <span className="font-mono">{aiRuntime?.consultationModel || 'default'}</span>).
                </p>
              </div>
              <span
                className={`text-xs font-medium ${
                  aiRuntime?.openrouterReady ? 'text-[#2D6A4F]' : 'text-[#7A3E36]'
                }`}
              >
                {aiRuntime?.openrouterReady ? 'OpenRouter Ready' : 'OpenRouter Key Missing'}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8B8275]">
                  Domain Overview Synthesis
                </label>
                <CustomSelect
                  value={config.stageModels.overviewModelId || ''}
                  onChange={(val) =>
                    setConfig({
                      ...config,
                      stageModels: {
                        ...config.stageModels,
                        overviewModelId: val || null,
                      },
                    })
                  }
                  options={modelOptions}
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8B8275]">
                  Individual Discovery Essays
                </label>
                <CustomSelect
                  value={config.stageModels.discoveryEssayModelId || ''}
                  onChange={(val) =>
                    setConfig({
                      ...config,
                      stageModels: {
                        ...config.stageModels,
                        discoveryEssayModelId: val || null,
                      },
                    })
                  }
                  options={modelOptions}
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8B8275]">
                  Gate-1 Repair / Verification Pass
                </label>
                <CustomSelect
                  value={config.stageModels.verificationModelId || ''}
                  onChange={(val) =>
                    setConfig({
                      ...config,
                      stageModels: {
                        ...config.stageModels,
                        verificationModelId: val || null,
                      },
                    })
                  }
                  options={modelOptions}
                />
              </div>
            </div>
          </section>

          <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 sm:p-6 space-y-4">
            <h2 className="font-cc-display text-xl font-medium text-[#3D3830]">
              Editorial Voice & Prompt Recipe Governance
            </h2>

            <div className="space-y-1.5 max-w-md">
              <label className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8B8275]">
                Optional Linked Prompt Recipe
              </label>
              <CustomSelect
                value={config.promptRecipeSlug || ''}
                onChange={(val) =>
                  setConfig({
                    ...config,
                    promptRecipeSlug: val || null,
                  })
                }
                options={recipeOptions}
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8B8275]">
                House Editorial Voice & Method Instructions
              </label>
              <textarea
                rows={6}
                value={config.editorialVoiceInstructions}
                onChange={(e) =>
                  setConfig({ ...config, editorialVoiceInstructions: e.target.value })
                }
                className="w-full rounded-2xl border border-[#3D3830]/15 bg-[#FAF7F2] px-4 py-3 text-xs leading-relaxed text-[#3D3830]"
              />
              <p className="text-[11px] text-[#8B8275]">
                Injected alongside Gate-1 grounding invariants and whole-chart Layer A evidence during section synthesis.
              </p>
            </div>
          </section>
        </div>
      )}

      {/* SUBTAB 4: ILLUSTRATION REGISTRY */}
      {subTab === 'illustrations' && (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {illustrations.map((plate) => {
            const isCopied = copiedIllustrationKey === plate.key;
            return (
              <div
                key={plate.key}
                className="overflow-hidden rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] flex flex-col justify-between"
              >
                <div className="relative h-36 w-full bg-[#25221E]">
                  <LifePortraitIllustration
                    planetAnchor={plate.planetAnchor}
                    illustrationKey={plate.key}
                    variant="plate"
                    className="h-full w-full"
                  />
                </div>
                <div className="p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] text-[#8B7355]">{plate.key}</span>
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard?.writeText(plate.key);
                        setCopiedIllustrationKey(plate.key);
                        window.setTimeout(() => setCopiedIllustrationKey(null), 1500);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#3D3830]/12 bg-[#FAF7F2] px-2 py-1 text-[11px] text-[#5C5449] hover:text-[#3D3830] cursor-pointer"
                    >
                      {isCopied ? <Check className="h-3 w-3 text-[#2D6A4F]" /> : null}
                      <span>{isCopied ? 'Copied' : 'Copy key'}</span>
                    </button>
                  </div>
                  <h3 className="font-cc-display text-base font-medium text-[#3D3830]">
                    {plate.label}
                  </h3>
                  <p className="text-xs text-[#5C5449] leading-relaxed">{plate.notes}</p>
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* SUBTAB 5: ZERO-COST DETERMINISTIC BLUEPRINT PREVIEW */}
      {subTab === 'preview' && (
        <div className="space-y-5">
          <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-1 flex-1 max-w-md">
                <label className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8B8275]">
                  Target Chart (`reference` or Profile UUID)
                </label>
                <input
                  type="text"
                  value={previewProfileInput}
                  onChange={(e) => setPreviewProfileInput(e.target.value)}
                  placeholder="reference"
                  className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-2.5 text-xs font-mono text-[#3D3830]"
                />
              </div>
              <button
                type="button"
                disabled={previewLoading}
                onClick={() => void handleRunPreview()}
                className="inline-flex items-center gap-2 rounded-xl bg-[#4A453D] px-5 py-2.5 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-50 cursor-pointer"
              >
                {previewLoading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Compass className="h-3.5 w-3.5" />
                )}
                <span>Run Zero-Cost Blueprint Dry-Run</span>
              </button>
            </div>
            <p className="text-[11px] text-[#8B8275]">
              Evaluates deterministic Discovery Blueprint + current Studio config + active catalog predicates with 0 OpenRouter tokens and 0 credit mutations.
            </p>
          </section>

          {previewResult && (
            <div className="space-y-4">
              <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#3D3830]/10 pb-3">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#8B8275]">
                      Scrubbed Chart Summary
                    </p>
                    <h3 className="font-cc-display text-xl font-medium text-[#3D3830]">
                      {previewResult.blueprint.chartSummary.label} —{' '}
                      {previewResult.blueprint.chartSummary.archetypeLabel}
                    </h3>
                  </div>
                  <span className="font-mono tabular-nums text-xs text-[#5C5449]">
                    Matched Topics: {previewResult.matchedTopicSlugs.length} /{' '}
                    {previewResult.totalTopicsEvaluated}
                  </span>
                </div>
                <p className="text-xs text-[#5C5449]">
                  {previewResult.blueprint.chartSummary.chartSummaryNote}
                </p>
                {previewResult.matchedTopicSlugs.length > 0 && (
                  <p className="text-[11px] font-mono text-[#8B7355]">
                    Matched slugs: {previewResult.matchedTopicSlugs.join(', ')}
                  </p>
                )}
              </section>

              <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 space-y-3">
                <h4 className="font-cc-display text-lg font-medium text-[#3D3830]">
                  Ranked Signature Discoveries ({previewResult.blueprint.signatureDiscoveries.length})
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {previewResult.blueprint.signatureDiscoveries.map((sig) => (
                    <div
                      key={sig.id}
                      className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-3.5 space-y-1"
                    >
                      <div className="flex items-center justify-between text-[11px] text-[#8B8275]">
                        <span className="tabular-nums">Rank #{sig.prominenceRank}</span>
                        <span>{sig.domainTitle}</span>
                      </div>
                      <p className="text-xs font-semibold text-[#3D3830]">{sig.title}</p>
                      <p className="text-[11px] text-[#5C5449]">{sig.astrologicalSignature}</p>
                    </div>
                  ))}
                </div>
              </section>

              <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 space-y-3">
                <h4 className="font-cc-display text-lg font-medium text-[#3D3830]">
                  Domain Mapping Breakdown ({previewResult.blueprint.domains.length} Active)
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {previewResult.blueprint.domains.map((dom) => (
                    <div
                      key={dom.meta.key}
                      className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-3.5 space-y-1"
                    >
                      <p className="text-[11px] text-[#8B8275]">Chapter {dom.meta.chapterRoman}</p>
                      <p className="text-xs font-semibold text-[#3D3830]">
                        {dom.meta.editorialTitle}
                      </p>
                      <p className="text-[11px] font-mono tabular-nums text-[#5C5449]">
                        {dom.discoveryCount} sections ({dom.foundationalCards.length} foundational ·{' '}
                        {dom.patternCards.length} patterns)
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AdminLifePortraitManager;
