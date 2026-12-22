import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Check,
  Copy,
  Download,
  Layers,
  Lock,
  Plus,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import CustomSelect from '../../app/CustomSelect';
import RichMarkdownEditor from '../RichMarkdownEditor';
import type {
  ModelChoiceOption,
  PromptRecipeRecord,
  SystemPromptRecord,
} from '../PromptLibraryManager';
import type { ReportStepDraft } from '../AdminReportsManager';
import {
  defaultCiConfig,
  defaultVerificationConfig,
  deriveCurrencyEquivalent,
  enforceMandatoryVerification,
  resolveTopicPalette,
  type ConsultationDeliverable,
  type ConsultationSheetMode,
  type IntakeFieldSpec,
  type IntakeFieldType,
  type InternalProfileTier,
} from '../../../lib/instantClaritySchema';
import type {
  AdminInstantClarityProduct,
  AdminInstantClarityTopic,
  CreditPackLike,
  PlaybookStarterMeta,
} from './types';

type EditorSubTab = 'identity' | 'questions' | 'sales' | 'intake' | 'intelligence';

interface ProductEditorialEditorProps {
  product: AdminInstantClarityProduct | null;
  isCreating: boolean;
  allProducts: AdminInstantClarityProduct[];
  topics: AdminInstantClarityTopic[];
  prompts: SystemPromptRecord[];
  recipes: PromptRecipeRecord[];
  modelOptions: ModelChoiceOption[];
  creditPacks: CreditPackLike[];
  getAccessToken: () => Promise<string | null>;
  onSaved: (product: AdminInstantClarityProduct, isNew: boolean) => void;
  onDeleted: (productId: string) => void;
  onDuplicated?: (product: AdminInstantClarityProduct) => void;
  onOpenImportExport?: (
    focus: 'export' | 'import' | null,
    targetProduct?: AdminInstantClarityProduct | null
  ) => void;
}

const SHEET_MODE_OPTIONS = [
  { value: 'micro', label: 'Micro sheet', hint: 'Focused single-question snapshot' },
  { value: 'domain', label: 'Domain sheet', hint: 'Domain-scoped evidence & timing' },
  { value: 'full', label: 'Full dossier', hint: 'Comprehensive chart intelligence' },
];

const INTERNAL_TIER_OPTIONS = [
  { value: 'focused', label: 'Focused', hint: 'Single topic, compact scope' },
  { value: 'standard', label: 'Standard', hint: 'Default consultation depth' },
  { value: 'deep', label: 'Deep', hint: 'Multi-varga & extended timing' },
  { value: 'comprehensive', label: 'Comprehensive', hint: 'Flagship full-life depth' },
];

const INTAKE_TYPE_OPTIONS = [
  { value: 'text', label: 'Short text' },
  { value: 'textarea', label: 'Multi-line text' },
  { value: 'select', label: 'Dropdown choice' },
  { value: 'boolean', label: 'Yes / No toggle' },
  { value: 'number', label: 'Number' },
];

const AUTOCORRECT_PASS_OPTIONS = [
  { value: '1', label: '1 AutoCorrect pass' },
  { value: '2', label: '2 AutoCorrect passes' },
];

function parseCommaList(raw: string): string[] {
  return Array.from(
    new Set(
      raw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    )
  );
}

function parseHouseList(raw: string): number[] {
  return Array.from(
    new Set(
      raw
        .split(',')
        .map((s) => Number(s.trim()))
        .filter((n) => Number.isInteger(n) && n >= 1 && n <= 12)
    )
  );
}

function safeImageSrc(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith('/')) return trimmed;
  return null;
}

/**
 * Pure-React miniature Markdown preview (never uses dangerouslySetInnerHTML).
 */
const SafePreviewMarkdown: React.FC<{ text: string; emptyCopy: string }> = ({ text, emptyCopy }) => {
  const lines = useMemo(
    () =>
      text
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .slice(0, 6),
    [text]
  );

  if (lines.length === 0) {
    return <p className="text-[11px] italic text-[#8B8275]">{emptyCopy}</p>;
  }

  return (
    <div className="space-y-1.5 text-[11px] leading-relaxed text-[#5C5449]">
      {lines.map((line, i) => {
        if (line.startsWith('### ')) {
          return (
            <div key={i} className="font-semibold text-[#3D3830]">
              {line.slice(4)}
            </div>
          );
        }
        if (line.startsWith('## ') || line.startsWith('# ')) {
          return (
            <div key={i} className="font-semibold text-[#3D3830]">
              {line.replace(/^#+\s*/, '')}
            </div>
          );
        }
        if (line.startsWith('- ') || line.startsWith('* ')) {
          return (
            <div key={i} className="flex items-start gap-1.5">
              <span className="mt-1.5 h-1 w-1 rounded-full bg-[#B8965A] shrink-0" />
              <span>{line.slice(2)}</span>
            </div>
          );
        }
        return <p key={i}>{line.replace(/\*\*/g, '')}</p>;
      })}
    </div>
  );
};

const ProductEditorialEditor: React.FC<ProductEditorialEditorProps> = ({
  product,
  isCreating,
  allProducts,
  topics,
  prompts,
  recipes,
  modelOptions,
  creditPacks,
  getAccessToken,
  onSaved,
  onDeleted,
  onDuplicated,
  onOpenImportExport,
}) => {
  const [subTab, setSubTab] = useState<EditorSubTab>('identity');

  // Identity & Placement
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [category, setCategory] = useState('Instant Clarity');
  const [topicId, setTopicId] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);
  const [isCustomTemplate, setIsCustomTemplate] = useState(false);
  const [requiresSynastry, setRequiresSynastry] = useState(false);
  const [priceCredits, setPriceCredits] = useState(2500);
  const [sortOrder, setSortOrder] = useState(10);
  const [deliveryCopy, setDeliveryCopy] = useState('');
  const [estimatedDurationLabel, setEstimatedDurationLabel] = useState('');
  const [shortDesc, setShortDesc] = useState('');
  const [longDesc, setLongDesc] = useState('');

  // Customer Questions
  const [customerQuestion, setCustomerQuestion] = useState('');
  const [altQuestions, setAltQuestions] = useState<string[]>([]);
  const [newAltQuestion, setNewAltQuestion] = useState('');

  // Micro Sales Page
  const [aboutMarkdown, setAboutMarkdown] = useState('');
  const [deliverables, setDeliverables] = useState<ConsultationDeliverable[]>([]);
  const [methodologyMarkdown, setMethodologyMarkdown] = useState('');
  const [artworkUrl, setArtworkUrl] = useState('');

  // Intake & Cross-Sell
  const [importantNoteMarkdown, setImportantNoteMarkdown] = useState('');
  const [intakeFields, setIntakeFields] = useState<IntakeFieldSpec[]>([]);
  const [complementarySlugs, setComplementarySlugs] = useState<string[]>([]);

  // Intelligence & Prompts
  const [internalProfileTier, setInternalProfileTier] = useState<InternalProfileTier>('standard');
  const [sheetMode, setSheetMode] = useState<ConsultationSheetMode>('domain');
  const [ciDomain, setCiDomain] = useState('');
  const [includeTemporal, setIncludeTemporal] = useState(true);
  const [requiresTimingStack, setRequiresTimingStack] = useState(true);
  const [requiredVargasText, setRequiredVargasText] = useState('D1, D9');
  const [requiredHousesText, setRequiredHousesText] = useState('');
  const [requiredKpCuspsText, setRequiredKpCuspsText] = useState('');
  const [requiredKarakasText, setRequiredKarakasText] = useState('');
  const [pinnedModifiers, setPinnedModifiers] = useState<string[]>(['aci_general']);
  const [reportPromptSlugs, setReportPromptSlugs] = useState<string[]>([]);
  const [sourcePlaybookIds, setSourcePlaybookIds] = useState<string[]>([]);
  const [modelId, setModelId] = useState('');
  const [steps, setSteps] = useState<ReportStepDraft[]>([]);
  const [pendingSlugByStep, setPendingSlugByStep] = useState<Record<number, string>>({});
  const [pendingAciSlug, setPendingAciSlug] = useState('');
  const [pendingReportPromptSlug, setPendingReportPromptSlug] = useState('');

  // Mandatory Verification
  const [verifEnabled, setVerifEnabled] = useState(true);
  const [verifRequireCoverage, setVerifRequireCoverage] = useState(true);
  const [verifAutoCorrect, setVerifAutoCorrect] = useState(true);
  const [verifMaxPasses, setVerifMaxPasses] = useState('1');

  // UI state
  const [saving, setSaving] = useState(false);
  const [duplicating, setDuplicating] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Playbook starter modal
  const [playbookModalOpen, setPlaybookModalOpen] = useState(false);
  const [playbooks, setPlaybooks] = useState<PlaybookStarterMeta[]>([]);
  const [playbooksLoading, setPlaybooksLoading] = useState(false);
  const [playbookSearch, setPlaybookSearch] = useState('');

  useEffect(() => {
    setConfirmDelete(false);
    setFeedback(null);
    setError(null);

    if (isCreating || !product) {
      setName('');
      setSlug('');
      setCategory('Instant Clarity');
      setTopicId(topics.find((t) => t.is_default)?.id || topics[0]?.id || '');
      setIsActive(true);
      setIsFeatured(false);
      setIsCustomTemplate(false);
      setRequiresSynastry(false);
      setPriceCredits(2500);
      setSortOrder(allProducts.length + 1);
      setDeliveryCopy('Delivered in minutes with an interactive follow-up thread.');
      setEstimatedDurationLabel('2–4 min');
      setShortDesc('');
      setLongDesc('');
      setCustomerQuestion('');
      setAltQuestions([]);
      setAboutMarkdown('');
      setDeliverables([
        {
          id: 'core_answer',
          title: 'Direct answer to your primary question',
          description: 'Grounded in Dasha, Gochar, and relevant divisional charts.',
          required_for_verifier: true,
        },
        {
          id: 'timing_windows',
          title: 'Key supportive & cautious timing windows',
          description: 'Practical windows without fatalism or fabricated percentages.',
          required_for_verifier: true,
        },
      ]);
      setMethodologyMarkdown('');
      setArtworkUrl('');
      setImportantNoteMarkdown('');
      setIntakeFields([]);
      setComplementarySlugs([]);
      setInternalProfileTier('standard');
      setSheetMode('domain');
      setCiDomain('');
      setIncludeTemporal(true);
      setRequiresTimingStack(true);
      setRequiredVargasText('D1, D9');
      setRequiredHousesText('');
      setRequiredKpCuspsText('');
      setRequiredKarakasText('');
      setPinnedModifiers(['aci_general']);
      setReportPromptSlugs([]);
      setSourcePlaybookIds([]);
      setModelId('');
      setSteps([
        {
          stepNumber: 1,
          title: 'Pass 1 · Natal & Divisional Foundation',
          instruction:
            'Analyze Lagna, Moon, relevant Bhavas, divisional Vargas, and Ashtakavarga bindus from the natal chart.',
          promptSlugs: [],
          recipeSlug: '',
          modelId: '',
        },
        {
          stepNumber: 2,
          title: 'Pass 2 · Editorial Synthesis & Dasha Timing',
          instruction:
            'Synthesize all findings into a clear, publication-ready consultation with Dasha/Gochar timing windows and direct answers to every deliverable.',
          promptSlugs: [],
          recipeSlug: '',
          modelId: '',
        },
      ]);
      const dv = defaultVerificationConfig();
      setVerifEnabled(dv.enabled);
      setVerifRequireCoverage(dv.requireDeliverableCoverage);
      setVerifAutoCorrect(dv.autoCorrectEnabled);
      setVerifMaxPasses(String(dv.maxAutoCorrectPasses));
      return;
    }

    setName(product.name || '');
    setSlug(product.slug || '');
    setCategory(product.category || 'Instant Clarity');
    setTopicId(product.topic_id || '');
    setIsActive(product.is_active !== false);
    setIsFeatured(product.is_featured === true);
    setIsCustomTemplate(product.is_custom_order_template === true);
    setRequiresSynastry(product.requires_synastry === true);
    setPriceCredits(Number(product.price_credits ?? 0));
    setSortOrder(Number(product.sort_order ?? 10));
    setDeliveryCopy(product.delivery_copy || '');
    setEstimatedDurationLabel(product.estimated_duration_label || '');
    setShortDesc(product.short_description || '');
    setLongDesc(product.long_description || '');
    setCustomerQuestion(product.customer_question || '');
    setAltQuestions(Array.isArray(product.alt_questions_json) ? product.alt_questions_json : []);
    setAboutMarkdown(product.about_markdown || '');
    setDeliverables(Array.isArray(product.deliverables_json) ? product.deliverables_json : []);
    setMethodologyMarkdown(product.methodology_markdown || '');
    setArtworkUrl(product.artwork_url || '');
    setImportantNoteMarkdown(product.important_note_markdown || '');
    setIntakeFields(Array.isArray(product.intake_schema_json) ? product.intake_schema_json : []);
    setComplementarySlugs(
      Array.isArray(product.complementary_slugs_json) ? product.complementary_slugs_json : []
    );
    setInternalProfileTier(product.internal_profile_tier || 'standard');
    const ci = defaultCiConfig(product.ci_config_json || undefined);
    setSheetMode(ci.sheetMode);
    setCiDomain(ci.domain || '');
    setIncludeTemporal(ci.includeTemporal);
    setRequiresTimingStack(ci.requiresTimingStack);
    setRequiredVargasText((ci.requiredVargas || []).join(', '));
    setRequiredHousesText((ci.requiredHouses || []).join(', '));
    setRequiredKpCuspsText((ci.requiredKpCusps || []).join(', '));
    setRequiredKarakasText((ci.requiredKarakas || []).join(', '));
    setPinnedModifiers(ci.pinnedModifiers || ['aci_general']);
    setReportPromptSlugs(ci.reportPromptSlugs || []);
    setSourcePlaybookIds(
      Array.isArray(product.source_playbook_ids_json) ? product.source_playbook_ids_json : []
    );
    setModelId(product.model_id || '');
    setSteps(
      Array.isArray(product.prompt_chain_json)
        ? product.prompt_chain_json.map((s, idx) => ({
            stepNumber: idx + 1,
            title: s.title || `Pass ${idx + 1}`,
            instruction: s.instruction || '',
            promptSlugs: Array.isArray(s.promptSlugs) ? s.promptSlugs : [],
            recipeSlug: s.recipeSlug || '',
            modelId: s.modelId || '',
          }))
        : []
    );
    const vf = enforceMandatoryVerification(
      product.is_active !== false,
      Number(product.price_credits ?? 0),
      product.verification_config_json || undefined
    );
    setVerifEnabled(vf.enabled);
    setVerifRequireCoverage(vf.requireDeliverableCoverage);
    setVerifAutoCorrect(vf.autoCorrectEnabled);
    setVerifMaxPasses(String(vf.maxAutoCorrectPasses));
  }, [product?.id, isCreating]);

  const isPaidActive = isActive && priceCredits > 0;

  const usdEquivalent = useMemo(
    () => deriveCurrencyEquivalent(priceCredits, creditPacks, 'USD'),
    [priceCredits, creditPacks]
  );
  const inrEquivalent = useMemo(
    () => deriveCurrencyEquivalent(priceCredits, creditPacks, 'INR'),
    [priceCredits, creditPacks]
  );

  const selectedTopic = useMemo(
    () => topics.find((t) => t.id === topicId) || null,
    [topics, topicId]
  );
  const topicPalette = useMemo(
    () =>
      resolveTopicPalette(
        selectedTopic || { color_token: 'aged_brass', accent_hex: null, tint_bg_hex: null }
      ),
    [selectedTopic]
  );

  const topicOptions = useMemo(
    () => [
      { value: '', label: 'Unassigned (legacy report)' },
      ...topics.map((t) => ({
        value: t.id,
        label: t.name,
        hint: t.is_active ? t.slug : `${t.slug} · hidden`,
      })),
    ],
    [topics]
  );

  const promptBySlug = useMemo(() => new Map(prompts.map((p) => [p.slug, p])), [prompts]);

  const promptPickerOptions = useMemo(
    () => [
      { value: '', label: 'Attach Prompt Library block…' },
      ...prompts.map((p) => ({
        value: p.slug,
        label: `[${p.category}] ${p.display_name}`,
        hint: p.slug,
      })),
    ],
    [prompts]
  );

  const aciPromptOptions = useMemo(
    () => [
      { value: '', label: 'Pin aci_* modifier…' },
      ...prompts
        .filter((p) => p.slug.startsWith('aci_') || p.category.toLowerCase().includes('aci'))
        .map((p) => ({
          value: p.slug,
          label: p.display_name,
          hint: p.slug,
        })),
    ],
    [prompts]
  );

  const reportPromptOptions = useMemo(
    () => [
      { value: '', label: 'Pin report_* prompt…' },
      ...prompts
        .filter((p) => p.slug.startsWith('report_') || p.category.toLowerCase().includes('report'))
        .map((p) => ({
          value: p.slug,
          label: p.display_name,
          hint: p.slug,
        })),
    ],
    [prompts]
  );

  const recipeOptions = useMemo(
    () => [
      { value: '', label: 'No Composable Recipe attached' },
      ...recipes.map((r) => ({
        value: r.slug,
        label: `${r.name} (${r.steps_json?.length || 0} blocks)`,
        hint: r.slug,
      })),
    ],
    [recipes]
  );

  const complementaryCandidates = useMemo(
    () => allProducts.filter((p) => p.slug && p.slug !== (product?.slug || slug)),
    [allProducts, product?.slug, slug]
  );

  const openPlaybookPicker = async () => {
    setPlaybookModalOpen(true);
    if (playbooks.length > 0) return;
    setPlaybooksLoading(true);
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/instant-clarity/playbooks', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.playbooks)) {
        setPlaybooks(data.playbooks);
      }
    } catch {
      // handled gracefully via empty state
    } finally {
      setPlaybooksLoading(false);
    }
  };

  const applyPlaybookStarter = (pb: PlaybookStarterMeta) => {
    setCiDomain((prev) => prev || pb.domain || '');
    if (pb.requiredVargas.length > 0) {
      setRequiredVargasText(pb.requiredVargas.join(', '));
    }
    if (pb.requiredHouses.length > 0) {
      setRequiredHousesText(pb.requiredHouses.join(', '));
    }
    if (pb.requiredKpCusps.length > 0) {
      setRequiredKpCuspsText(pb.requiredKpCusps.join(', '));
    }
    if (pb.requiredKarakas.length > 0) {
      setRequiredKarakasText(pb.requiredKarakas.join(', '));
    }
    setRequiresTimingStack(pb.requiresTimingStack);
    if (pb.requiresSynastry) setRequiresSynastry(true);
    if (!customerQuestion.trim() && pb.title) {
      setCustomerQuestion(pb.title);
    }
    if (pb.clarifyIfMissing.length > 0) {
      setIntakeFields((prev) => {
        const existingIds = new Set(prev.map((f) => f.id));
        const additions: IntakeFieldSpec[] = [];
        pb.clarifyIfMissing.forEach((hint, idx) => {
          const id = `pb_${pb.id.replace(/[^a-z0-9_]/gi, '_').slice(0, 18)}_${idx + 1}`.toLowerCase();
          if (!existingIds.has(id)) {
            additions.push({
              id,
              label: hint.slice(0, 120),
              type: 'text',
              placeholder: 'Optional context…',
              required: false,
              help_text: `Imported from ${pb.shortLabel}`,
            });
          }
        });
        return [...prev, ...additions];
      });
    }
    setSourcePlaybookIds((prev) => (prev.includes(pb.id) ? prev : [...prev, pb.id]));
    setPlaybookModalOpen(false);
    setFeedback(
      `Imported read-only metadata from "${pb.shortLabel}" (methodology copy preserved untouched).`
    );
  };

  const filteredPlaybooks = useMemo(() => {
    const q = playbookSearch.trim().toLowerCase();
    if (!q) return playbooks;
    return playbooks.filter(
      (pb) =>
        pb.title.toLowerCase().includes(q) ||
        pb.shortLabel.toLowerCase().includes(q) ||
        pb.domain.toLowerCase().includes(q) ||
        pb.id.toLowerCase().includes(q)
    );
  }, [playbooks, playbookSearch]);

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      const token = await getAccessToken();
      const verificationConfig = enforceMandatoryVerification(isActive, priceCredits, {
        enabled: isPaidActive ? true : verifEnabled,
        requireDeliverableCoverage: isPaidActive ? true : verifRequireCoverage,
        autoCorrectEnabled: isPaidActive ? true : verifAutoCorrect,
        maxAutoCorrectPasses: Number(verifMaxPasses) === 2 ? 2 : 1,
      });

      const payload = {
        slug: slug || name,
        name,
        category,
        topic_id: topicId || null,
        short_description: shortDesc || customerQuestion,
        long_description: longDesc || null,
        price_credits: priceCredits,
        sort_order: sortOrder,
        is_active: isActive,
        is_featured: isFeatured,
        is_custom_order_template: isCustomTemplate,
        requires_synastry: requiresSynastry,
        delivery_copy: deliveryCopy || null,
        estimated_duration_label: estimatedDurationLabel || null,
        customer_question: customerQuestion || null,
        alt_questions_json: altQuestions.filter((q) => q.trim().length > 0),
        about_markdown: aboutMarkdown,
        deliverables_json: deliverables,
        methodology_markdown: methodologyMarkdown,
        artwork_url: artworkUrl.trim() || null,
        important_note_markdown: importantNoteMarkdown.trim() || null,
        intake_schema_json: intakeFields,
        complementary_slugs_json: complementarySlugs,
        internal_profile_tier: internalProfileTier,
        ci_config_json: {
          sheetMode,
          domain: ciDomain.trim() || null,
          includeTemporal,
          requiresTimingStack,
          pinnedModifiers,
          reportPromptSlugs,
          requiredVargas: parseCommaList(requiredVargasText),
          requiredHouses: parseHouseList(requiredHousesText),
          requiredKpCusps: parseHouseList(requiredKpCuspsText),
          requiredKarakas: parseCommaList(requiredKarakasText),
        },
        verification_config_json: verificationConfig,
        source_playbook_ids_json: sourcePlaybookIds,
        model_id: modelId || null,
        prompt_chain_json: steps.map((s, idx) => ({
          stepNumber: idx + 1,
          title: s.title,
          instruction: s.instruction,
          promptSlugs: s.promptSlugs?.filter(Boolean) || [],
          recipeSlug: s.recipeSlug || null,
          modelId: s.modelId || null,
        })),
      };

      const url = isCreating
        ? '/api/admin/instant-clarity/products'
        : `/api/admin/instant-clarity/products/${product?.id}`;
      const method = isCreating ? 'POST' : 'PATCH';
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save consultation');
      const saved = (data.product || data.report) as AdminInstantClarityProduct;
      onSaved(saved, isCreating);
      setFeedback(
        isCreating
          ? `Published "${saved.name}" and invalidated storefront cache.`
          : `Saved "${saved.name}" and refreshed live storefront cache.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!product) return;
    setSaving(true);
    setError(null);
    try {
      const token = await getAccessToken();
      const res = await fetch(`/api/admin/instant-clarity/products/${product.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not delete consultation');
      onDeleted(product.id);
      setConfirmDelete(false);
      setFeedback('Consultation removed and storefront cache invalidated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed');
    } finally {
      setSaving(false);
    }
  };

  const handleDuplicate = async () => {
    if (!product || !onDuplicated) return;
    setDuplicating(true);
    setError(null);
    setFeedback(null);
    try {
      const token = await getAccessToken();
      const res = await fetch(
        `/api/admin/instant-clarity/products/${encodeURIComponent(product.id)}/duplicate`,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not duplicate consultation');
      const cloned = (data.product || data.report) as AdminInstantClarityProduct;
      onDuplicated(cloned);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Duplicate failed');
    } finally {
      setDuplicating(false);
    }
  };

  const updateStep = (idx: number, patch: Partial<ReportStepDraft>) => {
    setSteps((prev) => prev.map((s, i) => (i === idx ? { ...s, ...patch } : s)));
  };

  const moveStep = (idx: number, dir: -1 | 1) => {
    setSteps((prev) => {
      const target = idx + dir;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      [next[idx], next[target]] = [next[target], next[idx]];
      return next.map((s, i) => ({ ...s, stepNumber: i + 1 }));
    });
  };

  const addDeliverable = () => {
    setDeliverables((prev) => [
      ...prev,
      {
        id: `d_${Date.now().toString(36).slice(-4)}_${prev.length + 1}`,
        title: '',
        description: null,
        required_for_verifier: true,
      },
    ]);
  };

  const moveDeliverable = (idx: number, dir: -1 | 1) => {
    setDeliverables((prev) => {
      const target = idx + dir;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  const addIntakeField = () => {
    setIntakeFields((prev) => [
      ...prev,
      {
        id: `field_${prev.length + 1}`,
        label: '',
        type: 'text',
        placeholder: null,
        required: false,
        help_text: null,
      },
    ]);
  };

  const moveAltQuestion = (idx: number, dir: -1 | 1) => {
    setAltQuestions((prev) => {
      const target = idx + dir;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  const previewImg = safeImageSrc(artworkUrl);

  const subTabs: Array<{ id: EditorSubTab; label: string }> = [
    { id: 'identity', label: 'Identity & Placement' },
    { id: 'questions', label: 'Customer Questions' },
    { id: 'sales', label: 'Micro Sales Page' },
    { id: 'intake', label: 'Intake & Cross-Sell' },
    { id: 'intelligence', label: 'Intelligence & Prompts' },
  ];

  return (
    <div className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/12 p-5 sm:p-6 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#3D3830]/10 pb-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-cc-display text-xl font-medium text-[#3D3830] truncate">
              {isCreating ? 'New Consultation Product' : name || 'Edit Consultation'}
            </h3>
            {isFeatured && (
              <span className="rounded-md bg-[#F5EFE3] border border-[#D7C49E] px-2 py-0.5 text-[10px] font-medium text-[#5E4A24]">
                Featured
              </span>
            )}
            {requiresSynastry && (
              <span className="inline-flex items-center gap-1 rounded-md bg-[#F6EDEF] border border-[#D8BAC0] px-2 py-0.5 text-[10px] font-medium text-[#63353E]">
                <Users className="h-3 w-3" />
                Synastry
              </span>
            )}
          </div>
          <p className="text-[11px] font-mono text-[#8B8275] mt-0.5">
            {slug || 'auto-generated-slug'} · {steps.length} synthesis pass{steps.length === 1 ? '' : 'es'} ·{' '}
            {priceCredits.toLocaleString()} cr
            {usdEquivalent ? ` (≈ $${usdEquivalent.amount.toFixed(2)} USD)` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {!isCreating && product && onDuplicated && (
            <button
              type="button"
              disabled={duplicating || saving}
              onClick={() => void handleDuplicate()}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/18 bg-[#FAF7F2] px-3.5 py-2 text-xs font-medium text-[#3D3830] hover:bg-[#EAE3D7] disabled:opacity-50 cursor-pointer"
              title="Clone all fields into a new draft consultation"
            >
              <Copy className="h-3.5 w-3.5" />
              {duplicating ? 'Copying…' : 'Duplicate'}
            </button>
          )}
          {!isCreating && product && onOpenImportExport && (
            <button
              type="button"
              onClick={() => onOpenImportExport('export', product)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/18 bg-[#FAF7F2] px-3 py-2 text-xs font-medium text-[#3D3830] hover:bg-[#EAE3D7] cursor-pointer"
              title="Export this consultation as JSON"
            >
              <Download className="h-3.5 w-3.5" />
              Export
            </button>
          )}
          {onOpenImportExport && (
            <button
              type="button"
              onClick={() => onOpenImportExport('import', product)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/18 bg-[#FAF7F2] px-3 py-2 text-xs font-medium text-[#3D3830] hover:bg-[#EAE3D7] cursor-pointer"
              title="Import single or bulk consultation JSON"
            >
              <Upload className="h-3.5 w-3.5" />
              Import
            </button>
          )}
          <button
            type="button"
            disabled={saving || !name.trim() || !(shortDesc.trim() || customerQuestion.trim())}
            onClick={() => void handleSave()}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-5 py-2 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-50 cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? 'Saving…' : isCreating ? 'Publish Consultation' : 'Save Changes'}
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

      {/* Sub-tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-[#3D3830]/10 pb-3">
        {subTabs.map((tab) => {
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                active
                  ? 'bg-[#4A453D] text-[#FAF7F2]'
                  : 'bg-[#F1ECE3]/70 text-[#5C5449] hover:bg-[#EAE3D7]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Sub-tab 1: Identity & Placement */}
      {subTab === 'identity' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-[11px] font-medium text-[#5C5449] mb-1">
                Consultation Title
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Career Pivot & Promotion Window"
                className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 text-xs text-[#3D3830]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#5C5449] mb-1">
                URL Slug
              </label>
              <input
                type="text"
                value={slug}
                disabled={!isCreating}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="career-pivot-window"
                className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 font-mono text-xs text-[#5C5449] disabled:opacity-65"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#5C5449] mb-1">
                Topic Group
              </label>
              <CustomSelect value={topicId} onChange={setTopicId} options={topicOptions} />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#5C5449] mb-1">
                Legacy Category
              </label>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Instant Clarity, Career & Vocation…"
                className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 text-xs text-[#3D3830]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#5C5449] mb-1">
                Credit Price
              </label>
              <input
                type="number"
                min={0}
                value={priceCredits}
                onChange={(e) => setPriceCredits(Math.max(0, Number(e.target.value) || 0))}
                className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 font-mono text-xs tabular-nums text-[#3D3830]"
              />
              <p className="mt-1 text-[10px] text-[#8B8275]">
                {usdEquivalent
                  ? `≈ $${usdEquivalent.amount.toFixed(2)} USD${
                      inrEquivalent ? ` · ₹${inrEquivalent.amount.toLocaleString()} INR` : ''
                    } (derived from ${usdEquivalent.sourcePackName || usdEquivalent.sourcePackSlug || 'active credit pack'})`
                  : 'No active credit pack price configured (zero hardcoded rates).'}
              </p>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#5C5449] mb-1">
                Sort Order
              </label>
              <input
                type="number"
                value={sortOrder}
                onChange={(e) => setSortOrder(Number(e.target.value) || 0)}
                className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 font-mono text-xs tabular-nums text-[#3D3830]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[11px] font-medium text-[#5C5449] mb-1">
                Delivery Copy (Storefront)
              </label>
              <input
                type="text"
                value={deliveryCopy}
                onChange={(e) => setDeliveryCopy(e.target.value)}
                placeholder="Delivered in minutes with interactive follow-up chat."
                className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 text-xs text-[#3D3830]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#5C5449] mb-1">
                Estimated Duration Label
              </label>
              <input
                type="text"
                value={estimatedDurationLabel}
                onChange={(e) => setEstimatedDurationLabel(e.target.value)}
                placeholder="e.g. 2–4 min"
                className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 text-xs text-[#3D3830]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] px-4 py-3 text-xs text-[#3D3830]">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="accent-[#4A453D]"
              />
              Visible in Store
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="accent-[#4A453D]"
              />
              Featured Consultation
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isCustomTemplate}
                onChange={(e) => setIsCustomTemplate(e.target.checked)}
                className="accent-[#4A453D]"
              />
              Custom Order Template
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={requiresSynastry}
                onChange={(e) => setRequiresSynastry(e.target.checked)}
                className="accent-[#4A453D]"
              />
              Dual-chart Synastry (Partner Profile)
            </label>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-[#5C5449] mb-1">
              Short Storefront Summary
            </label>
            <input
              type="text"
              value={shortDesc}
              onChange={(e) => setShortDesc(e.target.value)}
              placeholder="Concise summary for report catalog and cards."
              className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 text-xs text-[#3D3830]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-[#5C5449] mb-1.5">
              Legacy Detailed Description (Markdown — preserved for Deep Research reports)
            </label>
            <RichMarkdownEditor value={longDesc} onChange={setLongDesc} rows={4} />
          </div>
        </div>
      )}

      {/* Sub-tab 2: Customer Questions */}
      {subTab === 'questions' && (
        <div className="space-y-5">
          <div className="space-y-2">
            <label className="block text-[11px] font-medium text-[#5C5449]">
              Primary Natural-Language Question Bubble
            </label>
            <input
              type="text"
              value={customerQuestion}
              onChange={(e) => setCustomerQuestion(e.target.value)}
              placeholder="e.g. When is my career momentum likely to shift?"
              className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#3D3830]"
            />
            {customerQuestion.trim() && (
              <div className="pt-1">
                <span
                  className="inline-block rounded-2xl border px-4 py-2 text-xs font-medium"
                  style={{
                    backgroundColor: topicPalette.tintBgHex,
                    borderColor: topicPalette.borderHex,
                    color: topicPalette.textHex,
                  }}
                >
                  “{customerQuestion.trim()}”
                </span>
              </div>
            )}
          </div>

          <div className="space-y-3 border-t border-[#3D3830]/10 pt-4">
            <div>
              <h4 className="text-xs font-semibold text-[#3D3830]">
                Alternate Phrasings (for discovery & commercial matcher)
              </h4>
              <p className="text-[11px] text-[#8B8275] mt-0.5">
                Everyday ways customers ask this question. Improves matcher recall without changing JEV routing.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={newAltQuestion}
                onChange={(e) => setNewAltQuestion(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && newAltQuestion.trim()) {
                    e.preventDefault();
                    setAltQuestions((prev) => [...prev, newAltQuestion.trim()]);
                    setNewAltQuestion('');
                  }
                }}
                placeholder="e.g. Why am I not getting promoted right now?"
                className="flex-1 rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 text-xs text-[#3D3830]"
              />
              <button
                type="button"
                disabled={!newAltQuestion.trim()}
                onClick={() => {
                  if (!newAltQuestion.trim()) return;
                  setAltQuestions((prev) => [...prev, newAltQuestion.trim()]);
                  setNewAltQuestion('');
                }}
                className="inline-flex items-center gap-1 rounded-full bg-[#4A453D] px-4 py-2 text-xs font-medium text-[#FAF7F2] disabled:opacity-40 cursor-pointer shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Phrasing
              </button>
            </div>

            {altQuestions.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#3D3830]/15 px-4 py-5 text-center text-xs text-[#8B8275]">
                No alternate phrasings added yet.
              </div>
            ) : (
              <div className="space-y-2">
                {altQuestions.map((q, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-2 rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2] px-3 py-2"
                  >
                    <input
                      type="text"
                      value={q}
                      onChange={(e) =>
                        setAltQuestions((prev) =>
                          prev.map((item, i) => (i === idx ? e.target.value : item))
                        )
                      }
                      className="flex-1 bg-transparent text-xs text-[#3D3830] focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveAltQuestion(idx, -1)}
                      className="rounded-lg p-1 text-[#5C5449] hover:bg-[#EAE3D7] disabled:opacity-30 cursor-pointer"
                      aria-label="Move question up"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === altQuestions.length - 1}
                      onClick={() => moveAltQuestion(idx, 1)}
                      className="rounded-lg p-1 text-[#5C5449] hover:bg-[#EAE3D7] disabled:opacity-30 cursor-pointer"
                      aria-label="Move question down"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setAltQuestions((prev) => prev.filter((_, i) => i !== idx))}
                      className="rounded-lg p-1 text-[#7A3E36] hover:bg-[#7A3E36]/10 cursor-pointer"
                      aria-label="Remove question"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Sub-tab 3: Micro Sales Page + Live Miniature Storefront Preview */}
      {subTab === 'sales' && (
        <div className="grid grid-cols-1 xl:grid-cols-[1fr_340px] gap-6 items-start">
          <div className="space-y-5 min-w-0">
            <div>
              <label className="block text-[11px] font-medium text-[#5C5449] mb-1">
                Optional Artwork URL (https://, http://, or /path)
              </label>
              <input
                type="text"
                value={artworkUrl}
                onChange={(e) => setArtworkUrl(e.target.value)}
                placeholder="/assets/plates/career-window.webp"
                className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 font-mono text-xs text-[#3D3830]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[#5C5449] mb-1.5">
                01 — About your analysis (Markdown)
              </label>
              <RichMarkdownEditor value={aboutMarkdown} onChange={setAboutMarkdown} rows={4} />
            </div>

            {/* 02 — Deliverables */}
            <div className="space-y-2.5 border-t border-[#3D3830]/10 pt-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h4 className="text-xs font-semibold text-[#3D3830]">
                    02 — What you will discover ({deliverables.length})
                  </h4>
                  <p className="text-[11px] text-[#8B8275]">
                    Single source of truth for storefront promises and the mandatory verifier checklist.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addDeliverable}
                  className="inline-flex items-center gap-1 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-1.5 text-xs font-medium text-[#3D3830] hover:bg-[#EAE3D7] cursor-pointer shrink-0"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Deliverable
                </button>
              </div>

              <div className="space-y-3">
                {deliverables.map((deliv, idx) => (
                  <div
                    key={deliv.id || idx}
                    className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-3.5 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={deliv.id}
                        onChange={(e) =>
                          setDeliverables((prev) =>
                            prev.map((d, i) => (i === idx ? { ...d, id: e.target.value } : d))
                          )
                        }
                        placeholder="id"
                        className="w-32 rounded-lg border border-[#3D3830]/15 bg-[#FDFBF7] px-2.5 py-1.5 font-mono text-[11px] text-[#5C5449]"
                      />
                      <input
                        type="text"
                        value={deliv.title}
                        onChange={(e) =>
                          setDeliverables((prev) =>
                            prev.map((d, i) => (i === idx ? { ...d, title: e.target.value } : d))
                          )
                        }
                        placeholder="Deliverable title shown to buyers…"
                        className="flex-1 min-w-[180px] rounded-lg border border-[#3D3830]/15 bg-[#FDFBF7] px-2.5 py-1.5 text-xs text-[#3D3830]"
                      />
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveDeliverable(idx, -1)}
                          className="rounded-lg p-1 text-[#5C5449] hover:bg-[#EAE3D7] disabled:opacity-30 cursor-pointer"
                          aria-label="Move deliverable up"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === deliverables.length - 1}
                          onClick={() => moveDeliverable(idx, 1)}
                          className="rounded-lg p-1 text-[#5C5449] hover:bg-[#EAE3D7] disabled:opacity-30 cursor-pointer"
                          aria-label="Move deliverable down"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setDeliverables((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="rounded-lg p-1 text-[#7A3E36] hover:bg-[#7A3E36]/10 cursor-pointer"
                          aria-label="Remove deliverable"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <input
                      type="text"
                      value={deliv.description || ''}
                      onChange={(e) =>
                        setDeliverables((prev) =>
                          prev.map((d, i) =>
                            i === idx ? { ...d, description: e.target.value || null } : d
                          )
                        )
                      }
                      placeholder="Optional plain-English subtitle…"
                      className="w-full rounded-lg border border-[#3D3830]/12 bg-[#FDFBF7] px-2.5 py-1.5 text-[11px] text-[#5C5449]"
                    />
                    <label className="inline-flex items-center gap-2 text-[11px] text-[#5C5449] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={deliv.required_for_verifier !== false}
                        onChange={(e) =>
                          setDeliverables((prev) =>
                            prev.map((d, i) =>
                              i === idx ? { ...d, required_for_verifier: e.target.checked } : d
                            )
                          )
                        }
                        className="accent-[#4A453D]"
                      />
                      Required for completeness verifier
                    </label>
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t border-[#3D3830]/10 pt-4">
              <label className="block text-[11px] font-medium text-[#5C5449] mb-1.5">
                03 — How we investigate (Markdown — plain-English classical lineage)
              </label>
              <RichMarkdownEditor
                value={methodologyMarkdown}
                onChange={setMethodologyMarkdown}
                rows={4}
              />
            </div>
          </div>

          {/* Live Miniature Storefront Preview */}
          <aside className="xl:sticky xl:top-6 rounded-3xl border border-[#3D3830]/15 bg-[#FAF7F2] overflow-hidden shadow-xs">
            <div className="px-4 py-2.5 border-b border-[#3D3830]/10 bg-[#F1ECE3]/70 flex items-center justify-between text-[10px] uppercase tracking-wider text-[#8B8275]">
              <span>Live Storefront Preview</span>
              <span>{estimatedDurationLabel || 'Instant Clarity'}</span>
            </div>

            {previewImg && (
              <div className="h-32 w-full bg-[#EAE3D7] overflow-hidden">
                <img
                  src={previewImg}
                  alt={name || 'Consultation artwork'}
                  className="h-full w-full object-cover"
                />
              </div>
            )}

            <div className="p-4 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-medium"
                  style={{
                    backgroundColor: topicPalette.tintBgHex,
                    borderColor: topicPalette.borderHex,
                    color: topicPalette.textHex,
                  }}
                >
                  {selectedTopic?.name || category || 'Instant Clarity'}
                </span>
                {requiresSynastry && (
                  <span className="inline-flex items-center gap-1 rounded-md border border-[#D8BAC0] bg-[#F6EDEF] px-2 py-0.5 text-[10px] font-medium text-[#63353E]">
                    <Users className="h-2.5 w-2.5" />
                    2 Charts
                  </span>
                )}
              </div>

              <div className="space-y-1">
                <h4 className="font-cc-display text-lg font-medium leading-snug text-[#3D3830]">
                  {customerQuestion.trim() || name.trim() || 'Your consultation question'}
                </h4>
                <div className="flex items-baseline gap-2 text-xs">
                  <span className="font-mono font-semibold tabular-nums text-[#3D3830]">
                    {priceCredits.toLocaleString()} credits
                  </span>
                  {usdEquivalent && (
                    <span className="text-[11px] text-[#8B8275]">
                      ≈ ${usdEquivalent.amount.toFixed(2)} USD
                    </span>
                  )}
                </div>
              </div>

              <div className="space-y-1.5 border-t border-[#3D3830]/10 pt-3">
                <div className="font-mono text-[10px] uppercase tracking-wider text-[#9A7C44]">
                  01 — About your analysis
                </div>
                <SafePreviewMarkdown
                  text={aboutMarkdown}
                  emptyCopy="Add a calm, grounded overview of this consultation."
                />
              </div>

              <div className="space-y-1.5 border-t border-[#3D3830]/10 pt-3">
                <div className="font-mono text-[10px] uppercase tracking-wider text-[#9A7C44]">
                  02 — What you will discover
                </div>
                {deliverables.length === 0 ? (
                  <p className="text-[11px] italic text-[#8B8275]">No deliverables listed yet.</p>
                ) : (
                  <ul className="space-y-1.5 text-[11px] text-[#5C5449]">
                    {deliverables.map((d, i) => (
                      <li key={d.id || i} className="flex items-start gap-2">
                        <Check className="h-3.5 w-3.5 text-[#2D6A4F] shrink-0 mt-0.5" />
                        <div>
                          <span className="font-medium text-[#3D3830]">
                            {d.title || 'Untitled deliverable'}
                          </span>
                          {d.description && (
                            <p className="text-[10px] text-[#8B8275]">{d.description}</p>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="space-y-1.5 border-t border-[#3D3830]/10 pt-3">
                <div className="font-mono text-[10px] uppercase tracking-wider text-[#9A7C44]">
                  03 — How we investigate
                </div>
                <SafePreviewMarkdown
                  text={methodologyMarkdown}
                  emptyCopy="Explain the Jyotish/analytical lens in plain English."
                />
              </div>

              <div className="rounded-xl bg-[#4A453D] px-3 py-2 text-center text-[11px] font-medium text-[#FAF7F2]">
                Personalise & Begin
              </div>
              {deliveryCopy && (
                <p className="text-center text-[10px] text-[#8B8275]">{deliveryCopy}</p>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* Sub-tab 4: Intake & Cross-Sell */}
      {subTab === 'intake' && (
        <div className="space-y-5">
          <div>
            <label className="block text-[11px] font-medium text-[#5C5449] mb-1">
              Important Note (shown during personalisation — Markdown)
            </label>
            <textarea
              rows={3}
              value={importantNoteMarkdown}
              onChange={(e) => setImportantNoteMarkdown(e.target.value)}
              placeholder="e.g. Share current city/context and any known deadlines so guidance stays grounded in real-life circumstances."
              className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 text-xs text-[#3D3830]"
            />
          </div>

          <div className="space-y-3 border-t border-[#3D3830]/10 pt-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h4 className="text-xs font-semibold text-[#3D3830]">
                  Structured Intake Questions ({intakeFields.length})
                </h4>
                <p className="text-[11px] text-[#8B8275]">
                  Validated server-side at checkout against <code>intake_answers_json</code>.
                </p>
              </div>
              <button
                type="button"
                onClick={addIntakeField}
                className="inline-flex items-center gap-1 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-1.5 text-xs font-medium text-[#3D3830] hover:bg-[#EAE3D7] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Field
              </button>
            </div>

            {intakeFields.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#3D3830]/15 px-4 py-6 text-center text-xs text-[#8B8275]">
                No custom intake fields configured. Only birth profile & optional context will be requested.
              </div>
            ) : (
              <div className="space-y-3">
                {intakeFields.map((field, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 space-y-3"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[10px] uppercase tracking-wider text-[#8B8275] mb-1">
                          Field ID
                        </label>
                        <input
                          type="text"
                          value={field.id}
                          onChange={(e) =>
                            setIntakeFields((prev) =>
                              prev.map((f, i) => (i === idx ? { ...f, id: e.target.value } : f))
                            )
                          }
                          className="w-full rounded-lg border border-[#3D3830]/15 bg-[#FDFBF7] px-2.5 py-1.5 font-mono text-xs text-[#3D3830]"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] uppercase tracking-wider text-[#8B8275] mb-1">
                          Type
                        </label>
                        <CustomSelect
                          value={field.type}
                          onChange={(val) =>
                            setIntakeFields((prev) =>
                              prev.map((f, i) =>
                                i === idx ? { ...f, type: val as IntakeFieldType } : f
                              )
                            )
                          }
                          options={INTAKE_TYPE_OPTIONS}
                          size="sm"
                        />
                      </div>
                      <div className="flex items-end justify-between gap-2 pb-1">
                        <label className="inline-flex items-center gap-2 text-xs text-[#3D3830] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={field.required}
                            onChange={(e) =>
                              setIntakeFields((prev) =>
                                prev.map((f, i) =>
                                  i === idx ? { ...f, required: e.target.checked } : f
                                )
                              )
                            }
                            className="accent-[#4A453D]"
                          />
                          Required
                        </label>
                        <button
                          type="button"
                          onClick={() => setIntakeFields((prev) => prev.filter((_, i) => i !== idx))}
                          className="rounded-lg p-1.5 text-[#7A3E36] hover:bg-[#7A3E36]/10 cursor-pointer"
                          aria-label="Remove intake field"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        value={field.label}
                        onChange={(e) =>
                          setIntakeFields((prev) =>
                            prev.map((f, i) => (i === idx ? { ...f, label: e.target.value } : f))
                          )
                        }
                        placeholder="Question label shown to user…"
                        className="w-full rounded-lg border border-[#3D3830]/15 bg-[#FDFBF7] px-2.5 py-1.5 text-xs text-[#3D3830]"
                      />
                      <input
                        type="text"
                        value={field.placeholder || ''}
                        onChange={(e) =>
                          setIntakeFields((prev) =>
                            prev.map((f, i) =>
                              i === idx ? { ...f, placeholder: e.target.value || null } : f
                            )
                          )
                        }
                        placeholder="Placeholder (optional)"
                        className="w-full rounded-lg border border-[#3D3830]/15 bg-[#FDFBF7] px-2.5 py-1.5 text-xs text-[#3D3830]"
                      />
                    </div>

                    <input
                      type="text"
                      value={field.help_text || ''}
                      onChange={(e) =>
                        setIntakeFields((prev) =>
                          prev.map((f, i) =>
                            i === idx ? { ...f, help_text: e.target.value || null } : f
                          )
                        )
                      }
                      placeholder="Short helper note (optional)"
                      className="w-full rounded-lg border border-[#3D3830]/12 bg-[#FDFBF7] px-2.5 py-1.5 text-[11px] text-[#5C5449]"
                    />

                    {field.type === 'select' && (
                      <div>
                        <label className="block text-[10px] uppercase tracking-wider text-[#8B8275] mb-1">
                          Dropdown Options (comma-separated)
                        </label>
                        <input
                          type="text"
                          value={(field.options || []).join(', ')}
                          onChange={(e) =>
                            setIntakeFields((prev) =>
                              prev.map((f, i) =>
                                i === idx ? { ...f, options: parseCommaList(e.target.value) } : f
                              )
                            )
                          }
                          placeholder="Option A, Option B, Option C"
                          className="w-full rounded-lg border border-[#3D3830]/15 bg-[#FDFBF7] px-2.5 py-1.5 text-xs text-[#3D3830]"
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-3 border-t border-[#3D3830]/10 pt-4">
            <div>
              <h4 className="text-xs font-semibold text-[#3D3830]">
                Complementary Cross-Sell Suggestions ({complementarySlugs.length})
              </h4>
              <p className="text-[11px] text-[#8B8275]">
                Quietly suggested alongside this consultation when relevant.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {complementaryCandidates.map((cand) => {
                const checked = complementarySlugs.includes(cand.slug);
                return (
                  <label
                    key={cand.slug}
                    className={`flex items-start gap-2.5 rounded-xl border px-3 py-2.5 text-xs cursor-pointer transition-colors ${
                      checked
                        ? 'border-[#B8965A] bg-[#F5EFE3]/60 text-[#3D3830]'
                        : 'border-[#3D3830]/10 bg-[#FAF7F2] text-[#5C5449] hover:bg-[#F1ECE3]/60'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setComplementarySlugs((prev) =>
                          prev.includes(cand.slug)
                            ? prev.filter((s) => s !== cand.slug)
                            : [...prev, cand.slug]
                        )
                      }
                      className="mt-0.5 accent-[#4A453D]"
                    />
                    <div className="min-w-0">
                      <div className="font-medium truncate">{cand.name}</div>
                      <div className="font-mono text-[10px] text-[#8B8275] truncate">
                        {cand.slug} · {cand.price_credits.toLocaleString()} cr
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Sub-tab 5: Intelligence & Prompts */}
      {subTab === 'intelligence' && (
        <div className="space-y-5">
          {/* Playbook Starter Import Banner */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#B8965A]/30 bg-[#F5EFE3]/55 px-4 py-3">
            <div className="flex items-start gap-2.5">
              <BookOpen className="h-4 w-4 text-[#9A7C44] shrink-0 mt-0.5" />
              <div className="text-xs">
                <div className="font-semibold text-[#3D3830]">
                  Playbook Starter Metadata (Read-Only)
                </div>
                <p className="text-[11px] text-[#5C5449]">
                  Seed required Vargas, houses, KP cusps, karakas & intake hints from canonical playbooks without overwriting your methodology copy.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void openPlaybookPicker()}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#9A7C44]/40 bg-[#FDFBF7] px-3.5 py-1.5 text-xs font-medium text-[#5E4A24] hover:bg-[#EAE3D7] cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Import from Playbook
            </button>
          </div>

          {sourcePlaybookIds.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="text-[#8B8275]">Linked playbooks:</span>
              {sourcePlaybookIds.map((id) => (
                <span
                  key={id}
                  className="inline-flex items-center gap-1 rounded-md bg-[#EAE3D7] px-2 py-0.5 font-mono text-[10px] text-[#3D3830]"
                >
                  {id}
                  <button
                    type="button"
                    onClick={() =>
                      setSourcePlaybookIds((prev) => prev.filter((x) => x !== id))
                    }
                    className="text-[#7A3E36] cursor-pointer"
                    aria-label={`Remove ${id}`}
                  >
                    <X className="h-2.5 w-2.5" />
                  </button>
                </span>
              ))}
            </div>
          )}

          {/* Mandatory Verification Card (Locked ON for active paid SKUs) */}
          <div className="rounded-2xl border border-[#2D6A4F]/25 bg-[#2D6A4F]/6 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#2D6A4F]" />
                <span className="text-xs font-semibold text-[#1F4B37]">
                  Mandatory Factual Verification & AutoCorrect
                </span>
              </div>
              {isPaidActive && (
                <span className="inline-flex items-center gap-1 rounded-md border border-[#2D6A4F]/30 bg-[#FDFBF7] px-2 py-0.5 text-[10px] font-medium text-[#2D6A4F]">
                  <Lock className="h-2.5 w-2.5" />
                  Locked ON for active paid consultations
                </span>
              )}
            </div>
            <p className="text-[11px] text-[#3A4A3E]">
              Checks deliverable coverage, blocks fabricated probabilities, composite scalar scores, and fatalistic/medical claims, and runs bounded AutoCorrect before delivery.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <label className="inline-flex items-center gap-2 text-[#1F4B37]">
                <input
                  type="checkbox"
                  checked={isPaidActive ? true : verifEnabled}
                  disabled={isPaidActive}
                  onChange={(e) => setVerifEnabled(e.target.checked)}
                  className="accent-[#2D6A4F]"
                />
                Verification enabled
              </label>
              <label className="inline-flex items-center gap-2 text-[#1F4B37]">
                <input
                  type="checkbox"
                  checked={isPaidActive ? true : verifRequireCoverage}
                  disabled={isPaidActive}
                  onChange={(e) => setVerifRequireCoverage(e.target.checked)}
                  className="accent-[#2D6A4F]"
                />
                Require deliverables
              </label>
              <label className="inline-flex items-center gap-2 text-[#1F4B37]">
                <input
                  type="checkbox"
                  checked={isPaidActive ? true : verifAutoCorrect}
                  disabled={isPaidActive}
                  onChange={(e) => setVerifAutoCorrect(e.target.checked)}
                  className="accent-[#2D6A4F]"
                />
                AutoCorrect enabled
              </label>
              <CustomSelect
                value={verifMaxPasses}
                onChange={setVerifMaxPasses}
                options={AUTOCORRECT_PASS_OPTIONS}
                size="sm"
              />
            </div>
          </div>

          {/* Internal Profile Tier + Model Override + CI Config */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-[11px] font-medium text-[#5C5449] mb-1">
                Internal Profile Tier{' '}
                <span className="text-[10px] text-[#9A7C44]">(Internal only)</span>
              </label>
              <CustomSelect
                value={internalProfileTier}
                onChange={(val) => setInternalProfileTier(val as InternalProfileTier)}
                options={INTERNAL_TIER_OPTIONS}
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#5C5449] mb-1">
                CI Sheet Mode
              </label>
              <CustomSelect
                value={sheetMode}
                onChange={(val) => setSheetMode(val as ConsultationSheetMode)}
                options={SHEET_MODE_OPTIONS}
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#5C5449] mb-1">
                Default Consultation Model Override
              </label>
              <CustomSelect
                value={modelId}
                onChange={setModelId}
                options={[{ value: '', label: 'Use Platform Default Model' }, ...modelOptions]}
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#5C5449] mb-1">
                CI Domain (optional)
              </label>
              <input
                type="text"
                value={ciDomain}
                onChange={(e) => setCiDomain(e.target.value)}
                placeholder="e.g. career, marriage, finance"
                className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 text-xs text-[#3D3830]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#5C5449] mb-1">
                Required Vargas (comma-separated)
              </label>
              <input
                type="text"
                value={requiredVargasText}
                onChange={(e) => setRequiredVargasText(e.target.value)}
                placeholder="D1, D9, D10"
                className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 font-mono text-xs text-[#3D3830]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#5C5449] mb-1">
                Required Houses (1–12)
              </label>
              <input
                type="text"
                value={requiredHousesText}
                onChange={(e) => setRequiredHousesText(e.target.value)}
                placeholder="2, 6, 10, 11"
                className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 font-mono text-xs text-[#3D3830]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#5C5449] mb-1">
                Required KP Cusps (1–12)
              </label>
              <input
                type="text"
                value={requiredKpCuspsText}
                onChange={(e) => setRequiredKpCuspsText(e.target.value)}
                placeholder="2, 7, 11"
                className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 font-mono text-xs text-[#3D3830]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#5C5449] mb-1">
                Required Karakas
              </label>
              <input
                type="text"
                value={requiredKarakasText}
                onChange={(e) => setRequiredKarakasText(e.target.value)}
                placeholder="AK, AmK, DK"
                className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 font-mono text-xs text-[#3D3830]"
              />
            </div>
            <div className="flex flex-col justify-end gap-2 pb-1 text-xs text-[#3D3830]">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeTemporal}
                  onChange={(e) => setIncludeTemporal(e.target.checked)}
                  className="accent-[#4A453D]"
                />
                Include Temporal Layer (T01–T08)
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={requiresTimingStack}
                  onChange={(e) => setRequiresTimingStack(e.target.checked)}
                  className="accent-[#4A453D]"
                />
                Requires Timing Stack
              </label>
            </div>
          </div>

          {/* Pinned aci_* and report_* Prompt Slugs */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-4">
            <div className="space-y-2">
              <label className="block text-[10px] uppercase tracking-wider text-[#8B8275]">
                Pinned aci_* Modifiers
              </label>
              <div className="flex gap-2">
                <div className="flex-1">
                  <CustomSelect
                    value={pendingAciSlug}
                    onChange={setPendingAciSlug}
                    options={aciPromptOptions}
                    size="sm"
                  />
                </div>
                <button
                  type="button"
                  disabled={!pendingAciSlug}
                  onClick={() => {
                    if (!pendingAciSlug) return;
                    setPinnedModifiers((prev) =>
                      prev.includes(pendingAciSlug) ? prev : [...prev, pendingAciSlug]
                    );
                    setPendingAciSlug('');
                  }}
                  className="rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-xs font-medium text-[#3D3830] disabled:opacity-40 cursor-pointer"
                >
                  + Pin
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {pinnedModifiers.map((mod) => (
                  <span
                    key={mod}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#EAE3D7] px-2 py-0.5 font-mono text-[10px] text-[#3D3830]"
                  >
                    {mod}
                    <button
                      type="button"
                      onClick={() =>
                        setPinnedModifiers((prev) => prev.filter((x) => x !== mod))
                      }
                      className="text-[#7A3E36] cursor-pointer"
                    >
                      <X className="h-2.5 w-2.5" />
                    </button>
                  </span>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-[10px] uppercase tracking-wider text-[#8B8275]">
                Pinned report_* Prompt Library Slugs
              </label>
              <div className="flex gap-2">
                <div className="flex-1">
                  <CustomSelect
                    value={pendingReportPromptSlug}
                    onChange={setPendingReportPromptSlug}
                    options={reportPromptOptions}
                    size="sm"
                  />
                </div>
                <button
                  type="button"
                  disabled={!pendingReportPromptSlug}
                  onClick={() => {
                    if (!pendingReportPromptSlug) return;
                    setReportPromptSlugs((prev) =>
                      prev.includes(pendingReportPromptSlug)
                        ? prev
                        : [...prev, pendingReportPromptSlug]
                    );
                    setPendingReportPromptSlug('');
                  }}
                  className="rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-xs font-medium text-[#3D3830] disabled:opacity-40 cursor-pointer"
                >
                  + Pin
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {reportPromptSlugs.map((ps) => (
                  <span
                    key={ps}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#EAE3D7] px-2 py-0.5 font-mono text-[10px] text-[#3D3830]"
                  >
                    {ps}
                    <button
                      type="button"
                      onClick={() =>
                        setReportPromptSlugs((prev) => prev.filter((x) => x !== ps))
                      }
                      className="text-[#7A3E36] cursor-pointer"
                    >
                      <X className="h-2.5 w-2.5" />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Sequential Synthesis Chain (100% preserved legacy editor) */}
          <div className="space-y-3 border-t border-[#3D3830]/10 pt-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-[#8B7355]" />
                <h4 className="text-sm font-semibold text-[#3D3830]">
                  Sequential Synthesis Chain ({steps.length} Passes)
                </h4>
              </div>
              <button
                type="button"
                onClick={() =>
                  setSteps((prev) => [
                    ...prev,
                    {
                      stepNumber: prev.length + 1,
                      title: `Pass ${prev.length + 1} · Deep Synthesis`,
                      instruction: '',
                      promptSlugs: [],
                      recipeSlug: '',
                      modelId: '',
                    },
                  ])
                }
                className="inline-flex items-center gap-1 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-1.5 text-xs font-medium text-[#3D3830] hover:bg-[#EAE3D7]/70 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Pass
              </button>
            </div>

            <div className="space-y-4">
              {steps.map((step, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                      <span className="font-mono text-xs font-semibold text-[#8B7355]">
                        Pass {idx + 1}
                      </span>
                      <input
                        type="text"
                        value={step.title}
                        onChange={(e) => updateStep(idx, { title: e.target.value })}
                        placeholder="Pass title…"
                        className="flex-1 rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-xs font-medium text-[#3D3830]"
                      />
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveStep(idx, -1)}
                        className="rounded-lg p-1.5 text-[#5C5449] hover:bg-[#EAE3D7] disabled:opacity-30 cursor-pointer"
                        aria-label="Move pass up"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === steps.length - 1}
                        onClick={() => moveStep(idx, 1)}
                        className="rounded-lg p-1.5 text-[#5C5449] hover:bg-[#EAE3D7] disabled:opacity-30 cursor-pointer"
                        aria-label="Move pass down"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      {steps.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setSteps((prev) =>
                              prev
                                .filter((_, i) => i !== idx)
                                .map((s, i) => ({ ...s, stepNumber: i + 1 }))
                            )
                          }
                          className="rounded-lg p-1.5 text-[#7A3E36] hover:bg-[#7A3E36]/10 cursor-pointer"
                          aria-label="Remove pass"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] uppercase tracking-wider text-[#8B8275] mb-1">
                        Composable Recipe (optional)
                      </label>
                      <CustomSelect
                        value={step.recipeSlug || ''}
                        onChange={(val) => updateStep(idx, { recipeSlug: val })}
                        options={recipeOptions}
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase tracking-wider text-[#8B8275] mb-1">
                        Pass Model Override (optional)
                      </label>
                      <CustomSelect
                        value={step.modelId || ''}
                        onChange={(val) => updateStep(idx, { modelId: val })}
                        options={[{ value: '', label: 'Inherit Report Model' }, ...modelOptions]}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-[10px] uppercase tracking-wider text-[#8B8275]">
                      Reusable Prompt Library Modules (stacked in order)
                    </label>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <div className="flex-1">
                        <CustomSelect
                          value={pendingSlugByStep[idx] || ''}
                          onChange={(val) =>
                            setPendingSlugByStep((prev) => ({ ...prev, [idx]: val }))
                          }
                          options={promptPickerOptions}
                        />
                      </div>
                      <button
                        type="button"
                        disabled={!pendingSlugByStep[idx]}
                        onClick={() => {
                          const slugToAdd = pendingSlugByStep[idx];
                          if (!slugToAdd) return;
                          const curr = step.promptSlugs || [];
                          if (!curr.includes(slugToAdd)) {
                            updateStep(idx, { promptSlugs: [...curr, slugToAdd] });
                          }
                          setPendingSlugByStep((prev) => ({ ...prev, [idx]: '' }));
                        }}
                        className="rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-xs font-medium text-[#3D3830] hover:bg-[#EAE3D7] disabled:opacity-40 cursor-pointer shrink-0"
                      >
                        + Attach
                      </button>
                    </div>
                    {step.promptSlugs && step.promptSlugs.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {step.promptSlugs.map((ps) => (
                          <span
                            key={ps}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#EAE3D7] px-2.5 py-1 text-[11px] text-[#3D3830]"
                          >
                            <span className="font-medium">
                              {promptBySlug.get(ps)?.display_name || ps}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                updateStep(idx, {
                                  promptSlugs: (step.promptSlugs || []).filter((x) => x !== ps),
                                })
                              }
                              className="text-[#7A3E36] hover:opacity-75 cursor-pointer"
                              aria-label={`Remove ${ps}`}
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase tracking-wider text-[#8B8275] mb-1">
                      Pass-Specific Instructions
                    </label>
                    <textarea
                      rows={4}
                      value={step.instruction}
                      onChange={(e) => updateStep(idx, { instruction: e.target.value })}
                      placeholder="Write specific synthesis rules for this pass…"
                      className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-2 font-mono text-xs text-[#3D3830] leading-relaxed"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Delete footer */}
      {!isCreating && product && (
        <div className="flex items-center justify-end pt-3 border-t border-[#3D3830]/10">
          {confirmDelete ? (
            <div className="flex items-center gap-2 text-xs">
              <span className="text-[#7A3E36]">Delete this consultation product?</span>
              <button
                type="button"
                onClick={() => void handleDelete()}
                className="rounded-full bg-[#7A3E36] px-3 py-1 text-[#FAF7F2] font-medium cursor-pointer"
              >
                Yes, Delete
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="rounded-full border border-[#3D3830]/15 px-3 py-1 text-[#5C5449] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="inline-flex items-center gap-1 text-xs text-[#7A3E36] hover:underline cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete Consultation
            </button>
          )}
        </div>
      )}

      {/* Read-Only Playbook Starter Modal */}
      {playbookModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#3D3830]/40 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Import Read-Only Playbook Metadata"
        >
          <div className="w-full max-w-2xl max-h-[85vh] flex flex-col rounded-3xl border border-[#3D3830]/15 bg-[#FAF7F2] shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-[#3D3830]/10 bg-[#FDFBF7]">
              <div>
                <h3 className="font-cc-display text-xl font-medium text-[#3D3830]">
                  Playbook Starter Metadata (Read-Only)
                </h3>
                <p className="text-[11px] text-[#8B8275]">
                  Seeds technical CI requirements & optional intake prompts. Never modifies methodology copy or canonicalPlaybooks.ts.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPlaybookModalOpen(false)}
                className="rounded-full p-2 text-[#5C5449] hover:bg-[#EAE3D7] cursor-pointer"
                aria-label="Close playbook picker"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="px-6 py-3 border-b border-[#3D3830]/8 bg-[#FDFBF7]">
              <input
                type="text"
                value={playbookSearch}
                onChange={(e) => setPlaybookSearch(e.target.value)}
                placeholder="Search playbooks by domain, title, or ID…"
                className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 text-xs text-[#3D3830]"
              />
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-3">
              {playbooksLoading ? (
                <div className="py-10 text-center text-xs text-[#8B8275]">
                  Loading read-only playbook metadata…
                </div>
              ) : filteredPlaybooks.length === 0 ? (
                <div className="py-10 text-center text-xs text-[#8B8275]">
                  No playbooks match your search.
                </div>
              ) : (
                filteredPlaybooks.map((pb) => (
                  <div
                    key={pb.id}
                    className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="text-xs font-semibold text-[#3D3830]">{pb.title}</div>
                        <div className="font-mono text-[10px] text-[#8B8275] mt-0.5">
                          {pb.id} · domain: {pb.domain}
                          {pb.requiresSynastry ? ' · synastry' : ''}
                          {pb.requiresTimingStack ? ' · timing stack' : ''}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => applyPlaybookStarter(pb)}
                        className="rounded-full bg-[#4A453D] px-3.5 py-1.5 text-[11px] font-medium text-[#FAF7F2] hover:bg-[#38342E] cursor-pointer"
                      >
                        Seed Metadata
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-[#5C5449]">
                      <div>
                        <span className="text-[#8B8275]">Vargas:</span>{' '}
                        {pb.requiredVargas.join(', ') || '—'}
                      </div>
                      <div>
                        <span className="text-[#8B8275]">Houses:</span>{' '}
                        {pb.requiredHouses.join(', ') || '—'}
                      </div>
                      <div>
                        <span className="text-[#8B8275]">KP Cusps:</span>{' '}
                        {pb.requiredKpCusps.join(', ') || '—'}
                      </div>
                      <div>
                        <span className="text-[#8B8275]">Karakas:</span>{' '}
                        {pb.requiredKarakas.join(', ') || '—'}
                      </div>
                    </div>

                    {pb.nextHops.length > 0 && (
                      <div className="text-[11px] text-[#5C5449]">
                        <span className="text-[#8B8275]">Next hops:</span> {pb.nextHops.join(', ')}
                      </div>
                    )}
                    {pb.clarifyIfMissing.length > 0 && (
                      <div className="text-[11px] text-[#5C5449]">
                        <span className="text-[#8B8275]">Clarify hints:</span>{' '}
                        {pb.clarifyIfMissing.join(' · ')}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProductEditorialEditor;
