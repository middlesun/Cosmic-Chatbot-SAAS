import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Download,
  Layers,
  Lock,
  Plus,
  RotateCcw,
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
import { formatFixedUsd, unitsToUsd, usdToUnits } from '../../../lib/currency';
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
  isCompanionCompatibleWithTradition,
  resolveTopicPalette,
  type ConsultationDeliverable,
  type ConsultationExecutionStrategy,
  type ConsultationGenerationOverrides,
  type ConsultationSheetMode,
  type ConsultationTraditionMode,
  type ConsultationVerificationOverrides,
  type InstantClarityGlobalSettings,
  type InstantClarityReasoningEffort,
  type IntakeFieldSpec,
  type IntakeFieldType,
  type InternalProfileTier,
} from '../../../lib/instantClaritySchema';
import type {
  AdminAuthorCandidate,
  AdminInstantClarityProduct,
  AdminInstantClarityTopic,
  CreditPackLike,
  PlaybookStarterMeta,
  ResolvedPromptRef,
} from './types';

type EditorSubTab = 'identity' | 'questions' | 'sales' | 'intake' | 'intelligence';

interface ProductEditorialEditorProps {
  product: AdminInstantClarityProduct | null;
  isCreating: boolean;
  initialCreateDraft?: AdminInstantClarityProduct | null;
  allProducts: AdminInstantClarityProduct[];
  topics: AdminInstantClarityTopic[];
  authorCandidates?: AdminAuthorCandidate[];
  prompts: SystemPromptRecord[];
  recipes: PromptRecipeRecord[];
  modelOptions: ModelChoiceOption[];
  creditPacks: CreditPackLike[];
  globalSettings: InstantClarityGlobalSettings;
  resolvedPrompts: Record<string, ResolvedPromptRef>;
  promptReadinessDisclaimer?: string;
  getAccessToken: () => Promise<string | null>;
  onSaved: (product: AdminInstantClarityProduct, isNew: boolean) => void;
  onDeleted: (productId: string) => void;
  onDuplicated?: (product: AdminInstantClarityProduct) => void;
  onRequestDuplicate?: (product: AdminInstantClarityProduct) => void;
  onDirtyChange?: (dirty: boolean) => void;
  onCancelCreate?: () => void;
  onOpenImportExport?: (
    focus: 'export' | 'import' | null,
    targetProduct?: AdminInstantClarityProduct | null
  ) => void;
}

const TRADITION_OPTIONS = [
  {
    value: 'vedic',
    label: 'Vedic Astrology',
    hint: 'Simplified Jyotish workspace with inherited Master System & Chart Intelligence',
  },
  {
    value: 'western',
    label: 'Western Astrology',
    hint: 'Non-Vedic Tropical consultation controls',
  },
  {
    value: 'dual',
    label: 'Dual (Vedic & Western)',
    hint: 'Full legacy cross-tradition controls preserved',
  },
];

const EXECUTION_STRATEGY_OPTIONS = [
  {
    value: 'unified',
    label: 'Unified (default)',
    hint: 'Single cohesive Vedic synthesis call using assembled evidence brief',
  },
  {
    value: 'investigation_and_synthesis',
    label: 'Investigation + Synthesis',
    hint: 'Focused analytical pass followed by editorial consultation synthesis',
  },
  {
    value: 'multi_pass',
    label: 'Multi-pass chain',
    hint: 'Run the explicit sequential synthesis passes configured below',
  },
];

const SHEET_MODE_OPTIONS = [
  { value: 'micro', label: 'Micro CI', hint: 'Focused single-question snapshot' },
  { value: 'domain', label: 'Domain CI', hint: 'Domain-scoped evidence & timing' },
  { value: 'full', label: 'Full CI', hint: 'Comprehensive chart intelligence dossier' },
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

const REASONING_EFFORT_OPTIONS = [
  { value: 'none', label: 'None' },
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'auto', label: 'Auto' },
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

function compactObject<T extends object>(obj: T): Partial<T> | undefined {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
    if (v !== undefined && v !== null && v !== '') {
      out[k] = v;
    }
  }
  return Object.keys(out).length > 0 ? (out as Partial<T>) : undefined;
}

function resolvePromptDisplay(
  slug: string | null | undefined,
  resolvedPrompts: Record<string, ResolvedPromptRef>,
  prompts: SystemPromptRecord[]
): { slug: string; name: string; exists: boolean; version: number | null } {
  const clean = typeof slug === 'string' ? slug.trim() : '';
  if (!clean) return { slug: '', name: 'Not configured', exists: false, version: null };
  const fromApi = resolvedPrompts[clean];
  if (fromApi && fromApi.exists) {
    return {
      slug: clean,
      name: fromApi.display_name || clean,
      exists: true,
      version: fromApi.version ?? null,
    };
  }
  const fromLib = prompts.find((p) => p.slug === clean);
  if (fromLib) {
    return {
      slug: clean,
      name: fromLib.display_name || clean,
      exists: true,
      version: fromLib.version ?? null,
    };
  }
  return { slug: clean, name: clean, exists: false, version: null };
}

const FieldHeader: React.FC<{
  label: string;
  description?: string;
  badge?: React.ReactNode;
}> = ({ label, description, badge }) => (
  <div className="mb-1.5 flex flex-wrap items-start justify-between gap-2">
    <div className="min-w-0">
      <label className="block text-xs font-semibold text-[#3D3830]">{label}</label>
      {description && (
        <p className="text-[11.5px] text-[#8B8275] leading-snug mt-0.5">{description}</p>
      )}
    </div>
    {badge && <div className="shrink-0">{badge}</div>}
  </div>
);

const SourceControlMeta: React.FC<{
  isOverridden: boolean;
  globalLabel: string;
  onReset: () => void;
}> = ({ isOverridden, globalLabel, onReset }) => (
  <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-[11px]">
    {isOverridden ? (
      <>
        <span className="font-medium text-[#9A7C44]">
          Overridden <span className="text-[#8B8275] font-normal">· global: {globalLabel}</span>
        </span>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1 font-medium text-[#5C5449] hover:text-[#3D3830] cursor-pointer"
        >
          <RotateCcw className="h-3 w-3" />
          Reset to global
        </button>
      </>
    ) : (
      <span className="text-[#8B8275]">Inherited · {globalLabel}</span>
    )}
  </div>
);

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
  authorCandidates = [],
  prompts,
  recipes,
  modelOptions,
  creditPacks,
  globalSettings,
  resolvedPrompts,
  promptReadinessDisclaimer = 'Prompt readiness verifies configuration completeness only — not guaranteed end-to-end execution or commercial QA approval.',
  getAccessToken,
  onSaved,
  onDeleted,
  onDuplicated,
  onRequestDuplicate,
  onDirtyChange,
  onCancelCreate,
  onOpenImportExport,
  initialCreateDraft = null,
}) => {
  const [subTab, setSubTab] = useState<EditorSubTab>('identity');

  // Identity & Placement
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [category, setCategory] = useState('Instant Clarity');
  const [topicId, setTopicId] = useState('');
  const [authorCompanionId, setAuthorCompanionId] = useState('');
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

  // Intelligence & Prompts — core & extended CI fields
  const [traditionMode, setTraditionMode] = useState<ConsultationTraditionMode>('dual');
  const [executionStrategy, setExecutionStrategy] =
    useState<ConsultationExecutionStrategy>('unified');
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
  const [specialistModifiers, setSpecialistModifiers] = useState<string[]>([]);
  const [investigativeInstructions, setInvestigativeInstructions] = useState('');
  const [outputFormatSlug, setOutputFormatSlug] = useState('');
  const [generationOverrides, setGenerationOverrides] =
    useState<ConsultationGenerationOverrides>({});
  const [verificationOverrides, setVerificationOverrides] =
    useState<ConsultationVerificationOverrides>({});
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
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [duplicating, setDuplicating] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [baselineSnapshot, setBaselineSnapshot] = useState('');
  const loadedProductKeyRef = useRef<string>('');

  // Playbook starter modal
  const [playbookModalOpen, setPlaybookModalOpen] = useState(false);
  const [playbooks, setPlaybooks] = useState<PlaybookStarterMeta[]>([]);
  const [playbooksLoading, setPlaybooksLoading] = useState(false);
  const [playbookSearch, setPlaybookSearch] = useState('');

  const currentSnapshot = useMemo(
    () =>
      JSON.stringify({
        name,
        slug,
        category,
        topicId,
        authorCompanionId,
        isActive,
        isFeatured,
        isCustomTemplate,
        requiresSynastry,
        priceCredits,
        sortOrder,
        deliveryCopy,
        estimatedDurationLabel,
        shortDesc,
        longDesc,
        customerQuestion,
        altQuestions,
        aboutMarkdown,
        deliverables,
        methodologyMarkdown,
        artworkUrl,
        importantNoteMarkdown,
        intakeFields,
        complementarySlugs,
        traditionMode,
        executionStrategy,
        internalProfileTier,
        sheetMode,
        ciDomain,
        includeTemporal,
        requiresTimingStack,
        requiredVargasText,
        requiredHousesText,
        requiredKpCuspsText,
        requiredKarakasText,
        pinnedModifiers,
        specialistModifiers,
        investigativeInstructions,
        outputFormatSlug,
        generationOverrides,
        verificationOverrides,
        reportPromptSlugs,
        sourcePlaybookIds,
        modelId,
        steps,
        verifEnabled,
        verifRequireCoverage,
        verifAutoCorrect,
        verifMaxPasses,
      }),
    [
      name,
      slug,
      category,
      topicId,
      authorCompanionId,
      isActive,
      isFeatured,
      isCustomTemplate,
      requiresSynastry,
      priceCredits,
      sortOrder,
      deliveryCopy,
      estimatedDurationLabel,
      shortDesc,
      longDesc,
      customerQuestion,
      altQuestions,
      aboutMarkdown,
      deliverables,
      methodologyMarkdown,
      artworkUrl,
      importantNoteMarkdown,
      intakeFields,
      complementarySlugs,
      traditionMode,
      executionStrategy,
      internalProfileTier,
      sheetMode,
      ciDomain,
      includeTemporal,
      requiresTimingStack,
      requiredVargasText,
      requiredHousesText,
      requiredKpCuspsText,
      requiredKarakasText,
      pinnedModifiers,
      specialistModifiers,
      investigativeInstructions,
      outputFormatSlug,
      generationOverrides,
      verificationOverrides,
      reportPromptSlugs,
      sourcePlaybookIds,
      modelId,
      steps,
      verifEnabled,
      verifRequireCoverage,
      verifAutoCorrect,
      verifMaxPasses,
    ]
  );

  const isDirty = Boolean(baselineSnapshot) && currentSnapshot !== baselineSnapshot;

  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  useEffect(() => {
    const sourceRecord = isCreating ? initialCreateDraft : product;
    const loadKey = isCreating
      ? initialCreateDraft
        ? `__dup__:${initialCreateDraft.id}:${initialCreateDraft.slug}`
        : '__creating__'
      : product?.id || '__none__';
    loadedProductKeyRef.current = loadKey;
    setSlugTouched(false);
    setConfirmDelete(false);
    setFeedback(null);
    setError(null);
    setAdvancedOpen(false);

    if (!sourceRecord) {
      const defaultTopicId = topics.find((t) => t.is_default)?.id || topics[0]?.id || '';
      const defaultDelivs: ConsultationDeliverable[] = [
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
      ];
      const defaultSteps: ReportStepDraft[] = [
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
      ];
      const dv = defaultVerificationConfig();
      setName('');
      setSlug('');
      setCategory('Instant Clarity');
      setTopicId(defaultTopicId);
      setAuthorCompanionId('');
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
      setDeliverables(defaultDelivs);
      setMethodologyMarkdown('');
      setArtworkUrl('');
      setImportantNoteMarkdown('');
      setIntakeFields([]);
      setComplementarySlugs([]);
      setTraditionMode('vedic');
      setExecutionStrategy('unified');
      setInternalProfileTier('standard');
      setSheetMode(globalSettings.default_ci_sheet_mode || 'domain');
      setCiDomain('');
      setIncludeTemporal(globalSettings.default_include_temporal ?? true);
      setRequiresTimingStack(true);
      setRequiredVargasText('D1, D9');
      setRequiredHousesText('');
      setRequiredKpCuspsText('');
      setRequiredKarakasText('');
      setPinnedModifiers([globalSettings.general_modifier_slug || 'aci_general']);
      setSpecialistModifiers([]);
      setInvestigativeInstructions('');
      setOutputFormatSlug('');
      setGenerationOverrides({});
      setVerificationOverrides({});
      setReportPromptSlugs([]);
      setSourcePlaybookIds([]);
      setModelId('');
      setSteps(defaultSteps);
      setVerifEnabled(dv.enabled);
      setVerifRequireCoverage(dv.requireDeliverableCoverage);
      setVerifAutoCorrect(dv.autoCorrectEnabled);
      setVerifMaxPasses(String(dv.maxAutoCorrectPasses));
      setBaselineSnapshot('');
      return;
    }

    const ci = defaultCiConfig(sourceRecord.ci_config_json || undefined);
    const vf = enforceMandatoryVerification(
      sourceRecord.is_active !== false,
      Number(sourceRecord.price_credits ?? 0),
      sourceRecord.verification_config_json || undefined
    );

    const nextTradition: ConsultationTraditionMode =
      ci.traditionMode === 'vedic' || ci.traditionMode === 'western' || ci.traditionMode === 'dual'
        ? ci.traditionMode
        : 'dual';
    const nextStrategy: ConsultationExecutionStrategy =
      ci.executionStrategy === 'unified' ||
      ci.executionStrategy === 'investigation_and_synthesis' ||
      ci.executionStrategy === 'multi_pass'
        ? ci.executionStrategy
        : 'unified';

    setName(sourceRecord.name || '');
    setSlug(sourceRecord.slug || '');
    setCategory(sourceRecord.category || 'Instant Clarity');
    setTopicId(sourceRecord.topic_id || '');
    setAuthorCompanionId(sourceRecord.author_companion_id || '');
    setIsActive(sourceRecord.is_active !== false);
    setIsFeatured(sourceRecord.is_featured === true);
    setIsCustomTemplate(sourceRecord.is_custom_order_template === true);
    setRequiresSynastry(sourceRecord.requires_synastry === true);
    setPriceCredits(Number(sourceRecord.price_credits ?? 0));
    setSortOrder(Number(sourceRecord.sort_order ?? 10));
    setDeliveryCopy(sourceRecord.delivery_copy || '');
    setEstimatedDurationLabel(sourceRecord.estimated_duration_label || '');
    setShortDesc(sourceRecord.short_description || '');
    setLongDesc(sourceRecord.long_description || '');
    setCustomerQuestion(sourceRecord.customer_question || '');
    setAltQuestions(
      Array.isArray(sourceRecord.alt_questions_json) ? sourceRecord.alt_questions_json : []
    );
    setAboutMarkdown(sourceRecord.about_markdown || '');
    setDeliverables(
      Array.isArray(sourceRecord.deliverables_json) ? sourceRecord.deliverables_json : []
    );
    setMethodologyMarkdown(sourceRecord.methodology_markdown || '');
    setArtworkUrl(sourceRecord.artwork_url || '');
    setImportantNoteMarkdown(sourceRecord.important_note_markdown || '');
    setIntakeFields(
      Array.isArray(sourceRecord.intake_schema_json) ? sourceRecord.intake_schema_json : []
    );
    setComplementarySlugs(
      Array.isArray(sourceRecord.complementary_slugs_json)
        ? sourceRecord.complementary_slugs_json
        : []
    );
    setTraditionMode(nextTradition);
    setExecutionStrategy(nextStrategy);
    setInternalProfileTier(sourceRecord.internal_profile_tier || 'standard');
    setSheetMode(ci.sheetMode);
    setCiDomain(ci.domain || '');
    setIncludeTemporal(ci.includeTemporal);
    setRequiresTimingStack(ci.requiresTimingStack);
    setRequiredVargasText((ci.requiredVargas || []).join(', '));
    setRequiredHousesText((ci.requiredHouses || []).join(', '));
    setRequiredKpCuspsText((ci.requiredKpCusps || []).join(', '));
    setRequiredKarakasText((ci.requiredKarakas || []).join(', '));
    setPinnedModifiers(ci.pinnedModifiers || ['aci_general']);
    setSpecialistModifiers(Array.isArray(ci.specialistModifiers) ? ci.specialistModifiers : []);
    setInvestigativeInstructions(
      typeof ci.investigativeInstructions === 'string' ? ci.investigativeInstructions : ''
    );
    setOutputFormatSlug(typeof ci.outputFormatSlug === 'string' ? ci.outputFormatSlug : '');
    setGenerationOverrides(ci.generationOverrides ? { ...ci.generationOverrides } : {});
    setVerificationOverrides(ci.verificationOverrides ? { ...ci.verificationOverrides } : {});
    setReportPromptSlugs(ci.reportPromptSlugs || []);
    setSourcePlaybookIds(
      Array.isArray(sourceRecord.source_playbook_ids_json)
        ? sourceRecord.source_playbook_ids_json
        : []
    );
    setModelId(sourceRecord.model_id || '');
    setSteps(
      Array.isArray(sourceRecord.prompt_chain_json)
        ? sourceRecord.prompt_chain_json.map((s, idx) => ({
            stepNumber: idx + 1,
            title: s.title || `Pass ${idx + 1}`,
            instruction: s.instruction || '',
            promptSlugs: Array.isArray(s.promptSlugs) ? s.promptSlugs : [],
            recipeSlug: s.recipeSlug || '',
            modelId: s.modelId || '',
          }))
        : []
    );
    setVerifEnabled(vf.enabled);
    setVerifRequireCoverage(vf.requireDeliverableCoverage);
    setVerifAutoCorrect(vf.autoCorrectEnabled);
    setVerifMaxPasses(String(vf.maxAutoCorrectPasses));
    setBaselineSnapshot('');
  }, [product?.id, isCreating, initialCreateDraft?.id, initialCreateDraft?.slug]);

  // Capture clean baseline snapshot immediately after React applies loaded state
  useEffect(() => {
    if (!baselineSnapshot && loadedProductKeyRef.current) {
      setBaselineSnapshot(currentSnapshot);
    }
  }, [currentSnapshot, baselineSnapshot]);

  const isPaidActive = isActive && priceCredits > 0;
  const isVedic = traditionMode === 'vedic';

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

  const selectedAuthor = useMemo(
    () => authorCandidates.find((c) => c.id === authorCompanionId) || null,
    [authorCandidates, authorCompanionId]
  );
  const authorIsIncompatible = Boolean(
    selectedAuthor && !isCompanionCompatibleWithTradition(selectedAuthor.chart_access, traditionMode)
  );
  const authorOptions = useMemo(() => {
    const compatible = authorCandidates.filter((c) =>
      isCompanionCompatibleWithTradition(c.chart_access, traditionMode)
    );
    const list = [
      {
        value: '',
        label: 'None (House / Cosmic Council)',
        hint: 'Unassigned editorial attribution',
      },
      ...compatible.map((c) => ({
        value: c.id,
        label: c.is_active === false ? `${c.name} (Inactive)` : c.name,
        hint: [c.short_name || c.slug, c.is_active === false ? 'Hidden publicly until active' : c.headline]
          .filter(Boolean)
          .join(' · '),
      })),
    ];
    if (selectedAuthor && !compatible.some((c) => c.id === selectedAuthor.id)) {
      list.splice(1, 0, {
        value: selectedAuthor.id,
        label: `${selectedAuthor.name} (Incompatible)`,
        hint: `Not compatible with ${traditionMode} tradition — please change or clear`,
      });
    }
    return list;
  }, [authorCandidates, traditionMode, selectedAuthor]);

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

  // Specialist master modifiers exclude core global inherited modifiers so nothing is duplicated
  const specialistModifierPrompts = useMemo(() => {
    const coreSet = new Set(
      [
        globalSettings.general_modifier_slug,
        globalSettings.comprehensive_modifier_slug,
        globalSettings.temporal_modifier_slug,
        globalSettings.master_prompt_slug,
      ].filter(Boolean)
    );
    return prompts
      .filter((p) => p.slug.startsWith('aci_') && !coreSet.has(p.slug))
      .sort((a, b) => a.display_name.localeCompare(b.display_name));
  }, [prompts, globalSettings]);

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

  const outputFormatOptions = useMemo(() => {
    const globalFmt = resolvePromptDisplay(
      globalSettings.default_output_format_slug,
      resolvedPrompts,
      prompts
    );
    return [
      {
        value: '',
        label: globalSettings.default_output_format_slug
          ? `Inherit global (${globalFmt.name})`
          : 'Inherit global (default consultation structure)',
      },
      ...prompts.map((p) => ({
        value: p.slug,
        label: p.display_name,
        hint: `${p.slug}${p.category ? ` · ${p.category}` : ''}`,
      })),
    ];
  }, [prompts, globalSettings.default_output_format_slug, resolvedPrompts]);

  const optionalPromptOptions = useMemo(
    () => (inheritLabel: string) => [
      { value: '', label: inheritLabel },
      ...prompts.map((p) => ({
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
    if (pb.requiredVargas.length > 0) setRequiredVargasText(pb.requiredVargas.join(', '));
    if (pb.requiredHouses.length > 0) setRequiredHousesText(pb.requiredHouses.join(', '));
    if (pb.requiredKpCusps.length > 0) setRequiredKpCuspsText(pb.requiredKpCusps.join(', '));
    if (pb.requiredKarakas.length > 0) setRequiredKarakasText(pb.requiredKarakas.join(', '));
    setRequiresTimingStack(pb.requiresTimingStack);
    if (pb.requiresSynastry) setRequiresSynastry(true);
    if (!customerQuestion.trim() && pb.title) setCustomerQuestion(pb.title);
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

  const setGenOverride = <K extends keyof ConsultationGenerationOverrides>(
    key: K,
    value: ConsultationGenerationOverrides[K]
  ) => {
    setGenerationOverrides((prev) => {
      const next = { ...prev };
      if (value === undefined || value === null || (value as unknown) === '') {
        delete next[key];
      } else {
        next[key] = value;
      }
      return next;
    });
  };

  const setVerifOverride = <K extends keyof ConsultationVerificationOverrides>(
    key: K,
    value: ConsultationVerificationOverrides[K]
  ) => {
    setVerificationOverrides((prev) => {
      const next = { ...prev };
      if (value === undefined || value === null || (value as unknown) === '') {
        delete next[key];
      } else {
        next[key] = value;
      }
      return next;
    });
  };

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

      const cleanedGenOverrides = compactObject(generationOverrides);
      const cleanedVerifOverrides = compactObject(verificationOverrides);
      const resolvedModelId = (isVedic ? generationOverrides.modelId : modelId) || modelId || null;

      const payload = {
        slug: slug || name,
        name,
        category,
        topic_id: topicId || null,
        author_companion_id: authorCompanionId || null,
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
        // Preserves ALL legacy & extended ci_config_json fields untouched even when hidden in Vedic mode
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
          traditionMode,
          executionStrategy,
          specialistModifiers,
          investigativeInstructions: investigativeInstructions.trim() || null,
          outputFormatSlug: outputFormatSlug.trim() || null,
          ...(cleanedGenOverrides ? { generationOverrides: cleanedGenOverrides } : {}),
          ...(cleanedVerifOverrides ? { verificationOverrides: cleanedVerifOverrides } : {}),
        },
        verification_config_json: verificationConfig,
        source_playbook_ids_json: sourcePlaybookIds,
        model_id: resolvedModelId,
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
      setBaselineSnapshot(currentSnapshot);
      onSaved(saved, isCreating);
      setFeedback(
        isCreating
          ? saved.is_active === false
            ? `Saved "${saved.name}" (${saved.slug}) as a draft. Toggle Active when ready to publish.`
            : `Published "${saved.name}" and invalidated storefront cache.`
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
    if (!product) return;
    if (onRequestDuplicate) {
      onRequestDuplicate(product);
      return;
    }
    if (!onDuplicated) return;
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

  const toggleSpecialistModifier = (modSlug: string) => {
    setSpecialistModifiers((prev) =>
      prev.includes(modSlug) ? prev.filter((s) => s !== modSlug) : [...prev, modSlug]
    );
  };

  const previewImg = safeImageSrc(artworkUrl);
  const canSave = !saving && name.trim().length > 0 && Boolean(shortDesc.trim() || customerQuestion.trim());

  const inputClass =
    'w-full rounded-xl border border-[#3D3830]/14 bg-[#FAF7F2] px-3 py-2 text-xs text-[#3D3830] placeholder:text-[#8B8275]/75 focus:border-[#4A453D] focus:outline-none';
  const monoInputClass =
    'w-full rounded-xl border border-[#3D3830]/14 bg-[#FAF7F2] px-3 py-2 font-mono text-xs tabular-nums text-[#3D3830] placeholder:text-[#8B8275]/75 focus:border-[#4A453D] focus:outline-none';

  const masterRef = resolvePromptDisplay(globalSettings.master_prompt_slug, resolvedPrompts, prompts);
  const generalRef = resolvePromptDisplay(
    globalSettings.general_modifier_slug,
    resolvedPrompts,
    prompts
  );
  const comprehensiveRef = resolvePromptDisplay(
    globalSettings.comprehensive_modifier_slug,
    resolvedPrompts,
    prompts
  );
  const temporalRef = resolvePromptDisplay(
    globalSettings.temporal_modifier_slug,
    resolvedPrompts,
    prompts
  );
  const globalFmtRef = resolvePromptDisplay(
    globalSettings.default_output_format_slug,
    resolvedPrompts,
    prompts
  );

  const subTabs: Array<{ id: EditorSubTab; label: string }> = [
    { id: 'identity', label: 'Overview' },
    { id: 'questions', label: 'Questions' },
    { id: 'sales', label: 'Editorial' },
    { id: 'intake', label: 'Intake' },
    { id: 'intelligence', label: 'Intelligence & Prompts' },
  ];

  // Shared Sequential Synthesis Chain editor (used directly in non-Vedic, inside Advanced in Vedic)
  const renderSynthesisChainEditor = () => (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-[#8B7355]" />
          <h4 className="text-xs font-semibold text-[#3D3830]">
            Sequential Synthesis Chain ({steps.length} {steps.length === 1 ? 'Pass' : 'Passes'})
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

      <div className="space-y-3.5">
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
                  className="flex-1 rounded-xl border border-[#3D3830]/14 bg-[#FDFBF7] px-3 py-1.5 text-xs font-medium text-[#3D3830]"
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
                <FieldHeader
                  label="Composable Recipe (optional)"
                  description="Attach a reusable Prompt Library block sequence."
                />
                <CustomSelect
                  value={step.recipeSlug || ''}
                  onChange={(val) => updateStep(idx, { recipeSlug: val })}
                  options={recipeOptions}
                />
              </div>
              <div>
                <FieldHeader
                  label="Pass Model Override (optional)"
                  description="Overrides the product model for this pass only."
                />
                <CustomSelect
                  value={step.modelId || ''}
                  onChange={(val) => updateStep(idx, { modelId: val })}
                  options={[{ value: '', label: 'Inherit Report Model' }, ...modelOptions]}
                />
              </div>
            </div>

            <div className="space-y-2">
              <FieldHeader
                label="Reusable Prompt Library Modules"
                description="Stacked in the exact order attached below."
              />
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
                  className="rounded-xl border border-[#3D3830]/14 bg-[#FDFBF7] px-3 py-1.5 text-xs font-medium text-[#3D3830] hover:bg-[#EAE3D7] disabled:opacity-40 cursor-pointer shrink-0"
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
              <FieldHeader
                label="Pass-Specific Instructions"
                description="Editorial or analytical directives scoped to this pass."
              />
              <textarea
                rows={4}
                value={step.instruction}
                onChange={(e) => updateStep(idx, { instruction: e.target.value })}
                placeholder="Write specific synthesis rules for this pass…"
                className="w-full rounded-xl border border-[#3D3830]/14 bg-[#FDFBF7] px-3 py-2 font-mono text-xs text-[#3D3830] leading-relaxed focus:border-[#4A453D] focus:outline-none"
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  // Shared Verification & AutoCorrect Summary/Controls card
  const renderVerificationLockCard = () => {
    const isDeterministicMode =
      (globalSettings.verification_mode ?? 'deterministic_only') === 'deterministic_only';
    return (
      <div
        className={`rounded-2xl border p-4 space-y-3 ${
          isDeterministicMode
            ? 'border-[#8B7355]/30 bg-[#F7F1E5]/70'
            : 'border-[#2D6A4F]/25 bg-[#2D6A4F]/6'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck
              className={`h-4 w-4 ${isDeterministicMode ? 'text-[#7A5E2B]' : 'text-[#2D6A4F]'}`}
            />
            <span
              className={`text-xs font-semibold ${
                isDeterministicMode ? 'text-[#3D3830]' : 'text-[#1F4B37]'
              }`}
            >
              {isDeterministicMode
                ? 'Essential Integrity Gate Active (LLM Verification Inactive)'
                : 'Mandatory Verification & AutoCorrect'}
            </span>
          </div>
          {isPaidActive && (
            <span
              className={`inline-flex items-center gap-1 text-[11px] font-medium ${
                isDeterministicMode ? 'text-[#7A5E2B]' : 'text-[#2D6A4F]'
              }`}
            >
              <Lock className="h-3 w-3" />
              {isDeterministicMode
                ? 'Global policy: deterministic_only'
                : 'Locked ON for paid active consultations'}
            </span>
          )}
        </div>
        {isDeterministicMode ? (
          <div className="space-y-2 text-[11.5px] text-[#5C5449] leading-relaxed">
            <p>
              <strong>Effective policy:</strong> Essential Integrity (deterministic checks + at most 1 bounded recovery attempt beyond planned synthesis passes). Independent LLM verification and AutoCorrect are <strong>currently inactive</strong> under global setting{' '}
              <code className="text-[11px] bg-[#EAE3D7]/70 px-1 py-0.5 rounded">
                deterministic_only
              </code>
              .
            </p>
            <p className="text-[11px] text-[#6E665B]">
              Stored per-product verification &amp; AutoCorrect settings remain preserved below for when{' '}
              <code className="text-[10.5px] bg-[#EAE3D7]/70 px-1 py-0.5 rounded">
                full_llm_verify_autocorrect
              </code>{' '}
              is reactivated in Global Settings.
            </p>
          </div>
        ) : (
          <p className="text-[11.5px] text-[#3A4A3E] leading-relaxed">
            Audits deliverable coverage, blocks fabricated probabilities, composite scores, and fatalistic/medical claims, and runs bounded AutoCorrect + re-verification before publication.
          </p>
        )}
        {isVedic && isPaidActive ? (
          <div
            className={`flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] ${
              isDeterministicMode ? 'text-[#5C5449]' : 'text-[#1F4B37]'
            }`}
          >
            <span>
              {isDeterministicMode
                ? 'Stored verifier: Enabled (inactive)'
                : 'Verifier: Enabled'}
            </span>
            <span>·</span>
            <span>
              {isDeterministicMode
                ? 'Deliverables check: Essential Integrity'
                : 'Deliverables check: Required'}
            </span>
            <span>·</span>
            <span>
              {isDeterministicMode
                ? `Stored AutoCorrect: Enabled (inactive · max ${globalSettings.max_autocorrect_passes} ${globalSettings.max_autocorrect_passes === 1 ? 'pass' : 'passes'})`
                : `AutoCorrect: Enabled (max ${globalSettings.max_autocorrect_passes} ${globalSettings.max_autocorrect_passes === 1 ? 'pass' : 'passes'})`}
            </span>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <label
              className={`inline-flex items-center gap-2 ${
                isDeterministicMode ? 'text-[#5C5449]' : 'text-[#1F4B37]'
              }`}
            >
              <input
                type="checkbox"
                checked={isPaidActive ? true : verifEnabled}
                disabled={isPaidActive}
                onChange={(e) => setVerifEnabled(e.target.checked)}
                className="accent-[#2D6A4F]"
              />
              Verification enabled
            </label>
            <label
              className={`inline-flex items-center gap-2 ${
                isDeterministicMode ? 'text-[#5C5449]' : 'text-[#1F4B37]'
              }`}
            >
              <input
                type="checkbox"
                checked={isPaidActive ? true : verifRequireCoverage}
                disabled={isPaidActive}
                onChange={(e) => setVerifRequireCoverage(e.target.checked)}
                className="accent-[#2D6A4F]"
              />
              Require deliverables
            </label>
            <label
              className={`inline-flex items-center gap-2 ${
                isDeterministicMode ? 'text-[#5C5449]' : 'text-[#1F4B37]'
              }`}
            >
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
        )}
      </div>
    );
  };

  return (
    <div className="flex flex-col min-w-0">
      {/* Persistent Sticky Editor Header */}
      <div className="sticky top-0 z-20 bg-[#FDFBF7]/95 backdrop-blur-sm border-b border-[#3D3830]/12 px-5 sm:px-6 pt-4 pb-3 space-y-3 rounded-t-3xl">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-cc-display text-xl font-medium text-[#3D3830] truncate">
                {isCreating ? 'New product' : name || 'Edit product'}
              </h3>
              {isDirty && (
                <span className="text-[11px] font-medium text-[#9A7C44]">
                  Unsaved changes
                </span>
              )}
              {isFeatured && (
                <span className="text-[11px] font-medium text-[#5E4A24]">· Featured</span>
              )}
              {requiresSynastry && (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#7A3E36]">
                  · <Users className="h-3 w-3" /> Synastry
                </span>
              )}
            </div>
            <p className="text-[11px] text-[#8B8275] mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
              <span className="font-mono">{slug || 'auto-slug'}</span>
              <span>·</span>
              <span>
                {traditionMode === 'vedic'
                  ? 'Vedic'
                  : traditionMode === 'western'
                  ? 'Western'
                  : 'Dual'}
              </span>
              <span>·</span>
              <span className="font-mono tabular-nums">{formatFixedUsd(priceCredits)}</span>
              <span className="font-mono tabular-nums text-[#8B8275]">({priceCredits.toLocaleString()} units)</span>
              {!isCreating && product?.promptReadiness && (
                <>
                  <span>·</span>
                  <span
                    className={
                      product.promptReadiness.ready
                        ? 'font-medium text-[#2D6A4F]'
                        : product.promptReadiness.missingSlugs.length > 0 ||
                            product.promptReadiness.emptySlugs.length > 0
                          ? 'font-medium text-[#A94438]'
                          : 'font-medium text-[#8B8275]'
                    }
                    title={promptReadinessDisclaimer}
                  >
                    {product.promptReadiness.ready
                      ? 'Ready'
                      : product.promptReadiness.missingSlugs.length > 0
                        ? `Missing prompt: ${product.promptReadiness.missingSlugs.join(', ')}`
                        : product.promptReadiness.emptySlugs.length > 0
                          ? `Empty prompt: ${product.promptReadiness.emptySlugs.join(', ')}`
                          : 'Audit unavailable'}
                  </span>
                </>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {/* Inline Status Toggle */}
            <button
              type="button"
              onClick={() => setIsActive((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                isActive
                  ? 'border-[#2D6A4F]/30 bg-[#2D6A4F]/8 text-[#2D6A4F]'
                  : 'border-[#3D3830]/15 bg-[#F1ECE3] text-[#5C5449]'
              }`}
              title="Toggle storefront visibility"
            >
              {isActive ? 'Active' : 'Draft'}
            </button>

            {isCreating && onCancelCreate && (
              <button
                type="button"
                onClick={onCancelCreate}
                className="inline-flex items-center gap-1 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-1.5 text-xs font-medium text-[#5C5449] hover:bg-[#EAE3D7] cursor-pointer"
              >
                Cancel
              </button>
            )}

            {!isCreating && product && (onRequestDuplicate || onDuplicated) && (
              <button
                type="button"
                disabled={duplicating || saving}
                onClick={() => void handleDuplicate()}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-1.5 text-xs font-medium text-[#3D3830] hover:bg-[#EAE3D7] disabled:opacity-50 cursor-pointer"
                title="Open unsaved copy in editor (saves only when you click Save draft)"
              >
                <Copy className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{duplicating ? 'Copying…' : 'Duplicate'}</span>
              </button>
            )}

            {!isCreating && product && onOpenImportExport && (
              <button
                type="button"
                onClick={() => onOpenImportExport('export', product)}
                className="inline-flex items-center gap-1 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-2.5 py-1.5 text-xs font-medium text-[#3D3830] hover:bg-[#EAE3D7] cursor-pointer"
                title="Export this product as JSON"
                aria-label="Export JSON"
              >
                <Download className="h-3.5 w-3.5" />
              </button>
            )}

            {onOpenImportExport && (
              <button
                type="button"
                onClick={() => onOpenImportExport('import', product)}
                className="inline-flex items-center gap-1 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-2.5 py-1.5 text-xs font-medium text-[#3D3830] hover:bg-[#EAE3D7] cursor-pointer"
                title="Import single or bulk product JSON"
                aria-label="Import JSON"
              >
                <Upload className="h-3.5 w-3.5" />
              </button>
            )}

            <button
              type="button"
              disabled={!canSave}
              onClick={() => void handleSave()}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-4 py-1.5 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-45 cursor-pointer"
            >
              <Save className="h-3.5 w-3.5" />
              {saving
                ? 'Saving…'
                : isCreating
                ? isActive
                  ? 'Publish product'
                  : 'Save draft'
                : 'Save changes'}
            </button>
          </div>
        </div>

        {/* Sub-tabs */}
        <div className="flex flex-wrap gap-1">
          {subTabs.map((tab) => {
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubTab(tab.id)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#EAE3D7] text-[#3D3830]'
                    : 'text-[#5C5449] hover:bg-[#F1ECE3]/80 hover:text-[#3D3830]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Editor Content Body */}
      <div className="p-5 sm:p-6 space-y-5">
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

        {/* Sub-tab 1: Overview (Identity & Placement) */}
        {subTab === 'identity' && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <FieldHeader
                  label="Consultation Title"
                  description="Displayed on storefront cards, checkout, and report headers."
                />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => {
                    const nextName = e.target.value;
                    setName(nextName);
                    if (isCreating && !slugTouched) {
                      setSlug(
                        nextName
                          .trim()
                          .toLowerCase()
                          .replace(/[^a-z0-9]+/g, '-')
                          .replace(/^-+|-+$/g, '')
                          .slice(0, 64)
                      );
                    }
                  }}
                  placeholder="e.g. Career Pivot & Promotion Window"
                  className={inputClass}
                />
              </div>
              <div>
                <FieldHeader
                  label="URL Slug"
                  description="Stable identifier used in links and JSON import/export."
                />
                <input
                  type="text"
                  value={slug}
                  disabled={!isCreating}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setSlug(e.target.value);
                  }}
                  placeholder="career-pivot-window"
                  className={`${monoInputClass} disabled:opacity-60`}
                />
              </div>
              <div>
                <FieldHeader
                  label="Topic Group"
                  description="Controls storefront topic placement and mineral accent tone."
                />
                <CustomSelect value={topicId} onChange={setTopicId} options={topicOptions} />
              </div>
              <div>
                <FieldHeader
                  label="Author / Consultant"
                  description="Editorial attribution only — does not alter analytical configuration."
                />
                <CustomSelect
                  value={authorCompanionId}
                  onChange={setAuthorCompanionId}
                  options={authorOptions}
                />
                {authorIsIncompatible && selectedAuthor ? (
                  <p className="mt-1 text-[11px] text-[#9E513A]">
                    {selectedAuthor.name} is not compatible with the selected {traditionMode} tradition. Choose a compatible Guide or clear to None before saving.
                  </p>
                ) : selectedAuthor?.is_active === false ? (
                  <p className="mt-1 text-[11px] text-[#8B7355]">
                    {selectedAuthor.name} is currently inactive — attribution stays hidden publicly until activated.
                  </p>
                ) : null}
              </div>
              <div>
                <FieldHeader
                  label="Legacy Category"
                  description="Backward-compatible label for legacy reports catalogue."
                />
                <input
                  type="text"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="Instant Clarity, Career & Vocation…"
                  className={inputClass}
                />
              </div>
              <div>
                <FieldHeader
                  label="Price (USD)"
                  description="Fixed consultation price deducted in USD from the user's wallet (1,000 units = $1.00; refunded automatically on failure)."
                />
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={unitsToUsd(priceCredits)}
                  onChange={(e) => setPriceCredits(Math.max(0, usdToUnits(e.target.value)))}
                  className={monoInputClass}
                />
                <p className="mt-1 text-[11px] text-[#8B8275] font-mono tabular-nums">
                  {formatFixedUsd(priceCredits)} · {priceCredits.toLocaleString()} internal units
                  {inrEquivalent ? ` · ≈ ₹${inrEquivalent.amount.toLocaleString()} INR` : ''}
                </p>
              </div>
              <div>
                <FieldHeader
                  label="Sort Order"
                  description="Lower numbers appear earlier inside topic groupings."
                />
                <input
                  type="number"
                  value={sortOrder}
                  onChange={(e) => setSortOrder(Number(e.target.value) || 0)}
                  className={monoInputClass}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <FieldHeader
                  label="Delivery Copy (Storefront)"
                  description="Quiet expectation line shown beneath the purchase action."
                />
                <input
                  type="text"
                  value={deliveryCopy}
                  onChange={(e) => setDeliveryCopy(e.target.value)}
                  placeholder="Delivered in minutes with interactive follow-up chat."
                  className={inputClass}
                />
              </div>
              <div>
                <FieldHeader
                  label="Estimated Duration Label"
                  description="Short turnaround indicator shown on sales preview."
                />
                <input
                  type="text"
                  value={estimatedDurationLabel}
                  onChange={(e) => setEstimatedDurationLabel(e.target.value)}
                  placeholder="e.g. 2–4 min"
                  className={inputClass}
                />
              </div>
            </div>

            <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] px-4 py-3.5 space-y-2">
              <div className="text-xs font-semibold text-[#3D3830]">Visibility &amp; Flags</div>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#3D3830]">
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
            </div>

            <div>
              <FieldHeader
                label="Short Storefront Summary"
                description="Concise one-line overview used on catalogue cards and fallbacks."
              />
              <input
                type="text"
                value={shortDesc}
                onChange={(e) => setShortDesc(e.target.value)}
                placeholder="Concise summary for report catalog and cards."
                className={inputClass}
              />
            </div>

            <div>
              <FieldHeader
                label="Legacy Detailed Description (Markdown)"
                description="Preserved untouched for legacy Deep Research report listings."
              />
              <RichMarkdownEditor value={longDesc} onChange={setLongDesc} rows={4} />
            </div>
          </div>
        )}

        {/* Sub-tab 2: Questions */}
        {subTab === 'questions' && (
          <div className="space-y-5">
            <div className="space-y-2">
              <FieldHeader
                label="Primary Natural-Language Question Bubble"
                description="Customer-facing question displayed in discovery chips and auto-included in the consultation mandate."
              />
              <input
                type="text"
                value={customerQuestion}
                onChange={(e) => setCustomerQuestion(e.target.value)}
                placeholder="e.g. When is my career momentum likely to shift?"
                className="w-full rounded-xl border border-[#3D3830]/14 bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#3D3830] focus:border-[#4A453D] focus:outline-none"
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
              <FieldHeader
                label="Alternate Phrasings"
                description="Everyday ways customers ask this question. Improves discovery & matcher recall without altering JEV routing."
              />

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
                  className={`flex-1 ${inputClass}`}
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
                  Add phrasing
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

        {/* Sub-tab 3: Editorial (Micro Sales Page + Live Preview) */}
        {subTab === 'sales' && (
          <div className="grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-6 items-start">
            <div className="space-y-5 min-w-0">
              <div>
                <FieldHeader
                  label="Optional Artwork URL"
                  description="Supports https://, http://, or relative /path assets."
                />
                <input
                  type="text"
                  value={artworkUrl}
                  onChange={(e) => setArtworkUrl(e.target.value)}
                  placeholder="/assets/plates/career-window.webp"
                  className={monoInputClass}
                />
              </div>

              <div>
                <FieldHeader
                  label="01 — About your analysis (Markdown)"
                  description="Calm, grounded introduction to what this consultation examines."
                />
                <RichMarkdownEditor value={aboutMarkdown} onChange={setAboutMarkdown} rows={4} />
              </div>

              {/* 02 — Deliverables */}
              <div className="space-y-2.5 border-t border-[#3D3830]/10 pt-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <FieldHeader
                    label={`02 — What you will discover (${deliverables.length})`}
                    description="Single source of truth for storefront promises and the mandatory completeness verifier."
                  />
                  <button
                    type="button"
                    onClick={addDeliverable}
                    className="inline-flex items-center gap-1 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-1.5 text-xs font-medium text-[#3D3830] hover:bg-[#EAE3D7] cursor-pointer shrink-0"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add deliverable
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
                          className="w-32 rounded-lg border border-[#3D3830]/14 bg-[#FDFBF7] px-2.5 py-1.5 font-mono text-[11px] text-[#5C5449]"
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
                          className="flex-1 min-w-[180px] rounded-lg border border-[#3D3830]/14 bg-[#FDFBF7] px-2.5 py-1.5 text-xs text-[#3D3830]"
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
                <FieldHeader
                  label="03 — How we investigate (Markdown)"
                  description="Plain-English explanation of the analytical method and classical lineage."
                />
                <RichMarkdownEditor
                  value={methodologyMarkdown}
                  onChange={setMethodologyMarkdown}
                  rows={4}
                />
              </div>
            </div>

            {/* Live Miniature Storefront Preview */}
            <aside className="xl:sticky xl:top-28 rounded-3xl border border-[#3D3830]/14 bg-[#FAF7F2] overflow-hidden">
              <div className="px-4 py-2.5 border-b border-[#3D3830]/10 bg-[#F1ECE3]/70 flex items-center justify-between text-[10px] uppercase tracking-wider text-[#8B8275]">
                <span>Storefront preview</span>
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
                      {formatFixedUsd(priceCredits)}
                    </span>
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
                  Personalise &amp; Begin
                </div>
                {deliveryCopy && (
                  <p className="text-center text-[10px] text-[#8B8275]">{deliveryCopy}</p>
                )}
              </div>
            </aside>
          </div>
        )}

        {/* Sub-tab 4: Intake */}
        {subTab === 'intake' && (
          <div className="space-y-5">
            <div>
              <FieldHeader
                label="Important Note (Markdown)"
                description="Shown during personalisation to help buyers provide helpful Desh-Kaal-Patra context."
              />
              <textarea
                rows={3}
                value={importantNoteMarkdown}
                onChange={(e) => setImportantNoteMarkdown(e.target.value)}
                placeholder="e.g. Share current city/context and any known deadlines so guidance stays grounded in real-life circumstances."
                className={inputClass}
              />
            </div>

            <div className="space-y-3 border-t border-[#3D3830]/10 pt-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <FieldHeader
                  label={`Structured Intake Questions (${intakeFields.length})`}
                  description="Validated server-side at checkout and auto-included in the consultation mandate."
                />
                <button
                  type="button"
                  onClick={addIntakeField}
                  className="inline-flex items-center gap-1 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-1.5 text-xs font-medium text-[#3D3830] hover:bg-[#EAE3D7] cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add field
                </button>
              </div>

              {intakeFields.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#3D3830]/15 px-4 py-6 text-center text-xs text-[#8B8275]">
                  No custom intake fields configured. Only birth profile &amp; optional context will be requested.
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
                          <FieldHeader label="Field ID" />
                          <input
                            type="text"
                            value={field.id}
                            onChange={(e) =>
                              setIntakeFields((prev) =>
                                prev.map((f, i) => (i === idx ? { ...f, id: e.target.value } : f))
                              )
                            }
                            className="w-full rounded-lg border border-[#3D3830]/14 bg-[#FDFBF7] px-2.5 py-1.5 font-mono text-xs text-[#3D3830]"
                          />
                        </div>
                        <div>
                          <FieldHeader label="Input Type" />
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
                          <label className="inline-flex items-center gap-2 text-xs font-medium text-[#3D3830] cursor-pointer">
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
                          className="w-full rounded-lg border border-[#3D3830]/14 bg-[#FDFBF7] px-2.5 py-1.5 text-xs text-[#3D3830]"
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
                          className="w-full rounded-lg border border-[#3D3830]/14 bg-[#FDFBF7] px-2.5 py-1.5 text-xs text-[#3D3830]"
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
                          <FieldHeader
                            label="Dropdown Options"
                            description="Comma-separated list of choices."
                          />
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
                            className="w-full rounded-lg border border-[#3D3830]/14 bg-[#FDFBF7] px-2.5 py-1.5 text-xs text-[#3D3830]"
                          />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-3 border-t border-[#3D3830]/10 pt-4">
              <FieldHeader
                label={`Complementary Cross-Sell Suggestions (${complementarySlugs.length})`}
                description="Quietly suggested alongside this consultation when relevant."
              />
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
                          {cand.slug} · {formatFixedUsd(cand.price_credits)}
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
            {/* Explicit Astrological Tradition Selector */}
            <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4">
              <div className="max-w-md">
                <FieldHeader
                  label="Astrological tradition"
                  description="Selecting Vedic Astrology simplifies this tab to inherited Global Settings & Jyotish Chart Intelligence. Stored legacy fields are preserved on save."
                />
                <CustomSelect
                  value={traditionMode}
                  onChange={(val) => setTraditionMode(val as ConsultationTraditionMode)}
                  options={TRADITION_OPTIONS}
                />
              </div>
            </div>

            {isVedic ? (
              /* ──────────────── SIMPLIFIED VEDIC VIEW ──────────────── */
              <div className="space-y-5">
                {/* 1. Inherited Intelligence (read-only locked rows) */}
                <section className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 sm:p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#3D3830]/10 pb-2.5">
                    <div>
                      <h4 className="text-xs font-semibold text-[#3D3830]">
                        Inherited Intelligence
                      </h4>
                      <p className="text-[11.5px] text-[#8B8275]">
                        Managed centrally in Global Settings &amp; Prompt Library and locked on Vedic consultations.
                      </p>
                    </div>
                  </div>

                  <div className="divide-y divide-[#3D3830]/8 text-xs">
                    {[
                      {
                        label: 'Master System Prompt',
                        value: masterRef.name,
                        meta: masterRef.slug,
                        missing: !masterRef.exists,
                      },
                      {
                        label: 'General Master Modifier',
                        value: generalRef.name,
                        meta: generalRef.slug,
                        missing: !generalRef.exists,
                      },
                      {
                        label: 'Comprehensive Consultation Modifier',
                        value: comprehensiveRef.name,
                        meta: comprehensiveRef.slug,
                        missing: !comprehensiveRef.exists,
                      },
                      {
                        label: 'Core Integrity',
                        value: 'No fabricated probabilities, no composite scores, Rahu/Ketu null isolation',
                        meta: 'Enforced runtime invariants',
                        missing: false,
                      },
                    ].map((row) => (
                      <div
                        key={row.label}
                        className="py-2.5 flex flex-wrap items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-[#3D3830]">{row.label}</div>
                          <div
                            className={`text-[11.5px] truncate ${
                              row.missing ? 'text-[#7A3E36]' : 'text-[#5C5449]'
                            }`}
                          >
                            {row.value}{' '}
                            {row.meta && (
                              <span className="font-mono text-[10.5px] text-[#8B8275]">
                                · {row.meta}
                              </span>
                            )}
                          </div>
                        </div>
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#5C5449] shrink-0">
                          <Lock className="h-3 w-3 text-[#8B8275]" />
                          Inherited
                        </span>
                      </div>
                    ))}
                  </div>
                </section>

                {/* 2. Chart Intelligence (clean radio group + Include Temporal toggle) */}
                <section className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 sm:p-5 space-y-4">
                  <FieldHeader
                    label="Chart Intelligence"
                    description="Choose how deeply computed natal & divisional evidence is assembled for this consultation."
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5" role="radiogroup" aria-label="Chart Intelligence depth">
                    {SHEET_MODE_OPTIONS.map((opt) => {
                      const selected = sheetMode === opt.value;
                      return (
                        <label
                          key={opt.value}
                          className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-3 cursor-pointer transition-colors ${
                            selected
                              ? 'border-[#4A453D] bg-[#FDFBF7] text-[#3D3830]'
                              : 'border-[#3D3830]/12 bg-[#FDFBF7]/50 text-[#5C5449] hover:bg-[#FDFBF7]'
                          }`}
                        >
                          <input
                            type="radio"
                            name="vedic-ci-sheet-mode"
                            value={opt.value}
                            checked={selected}
                            onChange={() => setSheetMode(opt.value as ConsultationSheetMode)}
                            className="mt-0.5 accent-[#4A453D]"
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-[#3D3830]">{opt.label}</div>
                            <p className="text-[11px] text-[#8B8275] leading-snug mt-0.5">
                              {opt.hint}
                            </p>
                          </div>
                        </label>
                      );
                    })}
                  </div>

                  <label className="flex items-start gap-3 rounded-xl border border-[#3D3830]/12 bg-[#FDFBF7] px-3.5 py-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeTemporal}
                      onChange={(e) => setIncludeTemporal(e.target.checked)}
                      className="mt-0.5 accent-[#4A453D]"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#3D3830]">
                        Include Temporal Intelligence
                      </div>
                      <p className="text-[11.5px] text-[#8B8275] mt-0.5">
                        Attaches Dasha &amp; Gochar timing layers (T01–T08) and activates the Temporal Master Modifier automatically.
                      </p>
                    </div>
                  </label>
                </section>

                {/* 3. Specialist Master Modifiers */}
                <section className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 sm:p-5 space-y-3.5">
                  <FieldHeader
                    label="Specialist Master Modifiers"
                    description="Optional domain-focused Prompt Library modifiers layered onto this Vedic consultation."
                  />

                  <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <span className="font-semibold text-[#3D3830]">
                        Temporal Master Modifier:{' '}
                      </span>
                      <span className="text-[#5C5449]">{temporalRef.name}</span>
                      <span className="font-mono text-[10.5px] text-[#8B8275]">
                        {' '}
                        · {temporalRef.slug}
                      </span>
                    </div>
                    <span
                      className={`text-[11px] font-medium shrink-0 ${
                        includeTemporal ? 'text-[#2D6A4F]' : 'text-[#8B8275]'
                      }`}
                    >
                      {includeTemporal ? 'Auto-attached (Temporal ON)' : 'Skipped (Temporal OFF)'}
                    </span>
                  </div>

                  {specialistModifierPrompts.length === 0 ? (
                    <p className="text-xs text-[#8B8275] py-2">
                      No additional <span className="font-mono">aci_*</span> specialist prompts found in Prompt Library.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {specialistModifierPrompts.map((mod) => {
                        const checked = specialistModifiers.includes(mod.slug);
                        return (
                          <label
                            key={mod.slug}
                            className={`flex items-start gap-2.5 rounded-xl border px-3 py-2.5 cursor-pointer transition-colors ${
                              checked
                                ? 'border-[#B8965A] bg-[#F5EFE3]/60 text-[#3D3830]'
                                : 'border-[#3D3830]/10 bg-[#FDFBF7] text-[#5C5449] hover:bg-[#F1ECE3]/60'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleSpecialistModifier(mod.slug)}
                              className="mt-0.5 accent-[#4A453D]"
                            />
                            <div className="min-w-0">
                              <div className="text-xs font-medium text-[#3D3830] truncate">
                                {mod.display_name}
                              </div>
                              <div className="font-mono text-[10.5px] text-[#8B8275] truncate">
                                {mod.slug}
                              </div>
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  )}
                </section>

                {/* 4. Product-specific Investigative Instructions */}
                <section className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 sm:p-5 space-y-2">
                  <FieldHeader
                    label="Product-specific investigative instructions"
                    description="Tailored analytical angle for this product. The customer’s question, deliverables, and intake responses are auto-included at runtime."
                  />
                  <textarea
                    rows={5}
                    value={investigativeInstructions}
                    onChange={(e) => setInvestigativeInstructions(e.target.value)}
                    placeholder="Specify what to examine deeply, classical combinations to prioritize, or practical framing for this consultation…"
                    className="w-full rounded-xl border border-[#3D3830]/14 bg-[#FDFBF7] px-3.5 py-2.5 text-xs text-[#3D3830] leading-relaxed placeholder:text-[#8B8275]/75 focus:border-[#4A453D] focus:outline-none"
                  />
                </section>

                {/* 5. Generation & Presentation (Inherited vs Overridden + Reset to global) */}
                <section className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 sm:p-5 space-y-4">
                  <FieldHeader
                    label="Generation &amp; Presentation"
                    description="Each control inherits from Global Settings until overridden. Technical token ceiling is kept separate from editorial target word length."
                  />

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <FieldHeader label="Model" />
                      <CustomSelect
                        value={generationOverrides.modelId || ''}
                        onChange={(val) => setGenOverride('modelId', val || null)}
                        options={[
                          {
                            value: '',
                            label: `Inherit global (${
                              globalSettings.default_generation_model || 'platform default'
                            })`,
                          },
                          ...modelOptions,
                        ]}
                      />
                      <SourceControlMeta
                        isOverridden={Boolean(generationOverrides.modelId)}
                        globalLabel={globalSettings.default_generation_model || 'platform default'}
                        onReset={() => setGenOverride('modelId', null)}
                      />
                    </div>

                    <div>
                      <FieldHeader label="Output Format" />
                      <CustomSelect
                        value={outputFormatSlug}
                        onChange={setOutputFormatSlug}
                        options={outputFormatOptions}
                      />
                      <SourceControlMeta
                        isOverridden={Boolean(outputFormatSlug)}
                        globalLabel={
                          globalSettings.default_output_format_slug
                            ? globalFmtRef.name
                            : 'default consultation structure'
                        }
                        onReset={() => setOutputFormatSlug('')}
                      />
                    </div>

                    <div>
                      <FieldHeader label="Temperature" />
                      <input
                        type="number"
                        min={0}
                        max={2}
                        step={0.05}
                        value={
                          generationOverrides.temperature !== undefined &&
                          generationOverrides.temperature !== null
                            ? generationOverrides.temperature
                            : ''
                        }
                        onChange={(e) =>
                          setGenOverride(
                            'temperature',
                            e.target.value === ''
                              ? null
                              : Math.min(2, Math.max(0, Number(e.target.value) || 0))
                          )
                        }
                        placeholder={`Global: ${globalSettings.default_temperature}`}
                        className="w-full rounded-xl border border-[#3D3830]/14 bg-[#FDFBF7] px-3 py-2 font-mono text-xs tabular-nums text-[#3D3830] placeholder:text-[#8B8275]"
                      />
                      <SourceControlMeta
                        isOverridden={
                          generationOverrides.temperature !== undefined &&
                          generationOverrides.temperature !== null
                        }
                        globalLabel={String(globalSettings.default_temperature)}
                        onReset={() => setGenOverride('temperature', null)}
                      />
                    </div>

                    <div>
                      <FieldHeader label="Reasoning Effort" />
                      <CustomSelect
                        value={generationOverrides.reasoningEffort || ''}
                        onChange={(val) =>
                          setGenOverride(
                            'reasoningEffort',
                            val ? (val as InstantClarityReasoningEffort) : null
                          )
                        }
                        options={[
                          {
                            value: '',
                            label: `Inherit global (${globalSettings.default_reasoning_effort})`,
                          },
                          ...REASONING_EFFORT_OPTIONS,
                        ]}
                      />
                      <SourceControlMeta
                        isOverridden={Boolean(generationOverrides.reasoningEffort)}
                        globalLabel={globalSettings.default_reasoning_effort}
                        onReset={() => setGenOverride('reasoningEffort', null)}
                      />
                    </div>

                    <div>
                      <FieldHeader
                        label="Primary Max Output Tokens"
                        description="Starting capacity for standard synthesis (512–64,000)."
                      />
                      <input
                        type="number"
                        min={512}
                        max={64000}
                        step={100}
                        value={
                          generationOverrides.maxOutputTokens !== undefined &&
                          generationOverrides.maxOutputTokens !== null
                            ? generationOverrides.maxOutputTokens
                            : ''
                        }
                        onChange={(e) =>
                          setGenOverride(
                            'maxOutputTokens',
                            e.target.value === ''
                              ? null
                              : Math.min(64000, Math.max(512, Math.round(Number(e.target.value) || 512)))
                          )
                        }
                        placeholder={`Global: ${globalSettings.default_max_output_tokens}`}
                        className="w-full rounded-xl border border-[#3D3830]/14 bg-[#FDFBF7] px-3 py-2 font-mono text-xs tabular-nums text-[#3D3830] placeholder:text-[#8B8275]"
                      />
                      <SourceControlMeta
                        isOverridden={
                          generationOverrides.maxOutputTokens !== undefined &&
                          generationOverrides.maxOutputTokens !== null
                        }
                        globalLabel={globalSettings.default_max_output_tokens.toLocaleString()}
                        onReset={() => setGenOverride('maxOutputTokens', null)}
                      />
                    </div>

                    <div>
                      <FieldHeader
                        label="Comprehensive Max Tokens"
                        description="Comprehensive / multi-pass / synastry starting capacity (512–64,000)."
                      />
                      <input
                        type="number"
                        min={512}
                        max={64000}
                        step={100}
                        value={
                          generationOverrides.comprehensiveMaxOutputTokens !== undefined &&
                          generationOverrides.comprehensiveMaxOutputTokens !== null
                            ? generationOverrides.comprehensiveMaxOutputTokens
                            : ''
                        }
                        onChange={(e) =>
                          setGenOverride(
                            'comprehensiveMaxOutputTokens',
                            e.target.value === ''
                              ? null
                              : Math.min(64000, Math.max(512, Math.round(Number(e.target.value) || 512)))
                          )
                        }
                        placeholder={`Global: ${globalSettings.comprehensive_max_output_tokens ?? 24576}`}
                        className="w-full rounded-xl border border-[#3D3830]/14 bg-[#FDFBF7] px-3 py-2 font-mono text-xs tabular-nums text-[#3D3830] placeholder:text-[#8B8275]"
                      />
                      <SourceControlMeta
                        isOverridden={
                          generationOverrides.comprehensiveMaxOutputTokens !== undefined &&
                          generationOverrides.comprehensiveMaxOutputTokens !== null
                        }
                        globalLabel={(globalSettings.comprehensive_max_output_tokens ?? 24576).toLocaleString()}
                        onReset={() => setGenOverride('comprehensiveMaxOutputTokens', null)}
                      />
                    </div>

                    <div>
                      <FieldHeader
                        label="Editorial Synthesis Max Tokens"
                        description="Final multi-pass editorial pass starting capacity (512–64,000)."
                      />
                      <input
                        type="number"
                        min={512}
                        max={64000}
                        step={100}
                        value={
                          generationOverrides.editorialMaxOutputTokens !== undefined &&
                          generationOverrides.editorialMaxOutputTokens !== null
                            ? generationOverrides.editorialMaxOutputTokens
                            : ''
                        }
                        onChange={(e) =>
                          setGenOverride(
                            'editorialMaxOutputTokens',
                            e.target.value === ''
                              ? null
                              : Math.min(64000, Math.max(512, Math.round(Number(e.target.value) || 512)))
                          )
                        }
                        placeholder={`Global: ${globalSettings.editorial_synthesis_max_output_tokens ?? 16384}`}
                        className="w-full rounded-xl border border-[#3D3830]/14 bg-[#FDFBF7] px-3 py-2 font-mono text-xs tabular-nums text-[#3D3830] placeholder:text-[#8B8275]"
                      />
                      <SourceControlMeta
                        isOverridden={
                          generationOverrides.editorialMaxOutputTokens !== undefined &&
                          generationOverrides.editorialMaxOutputTokens !== null
                        }
                        globalLabel={(globalSettings.editorial_synthesis_max_output_tokens ?? 16384).toLocaleString()}
                        onReset={() => setGenOverride('editorialMaxOutputTokens', null)}
                      />
                    </div>

                    <div>
                      <FieldHeader
                        label="Target Report Length (Words)"
                        description="Editorial length target passed separately from token cap."
                      />
                      <input
                        type="number"
                        min={200}
                        max={12000}
                        step={100}
                        value={
                          generationOverrides.targetReportLengthWords !== undefined &&
                          generationOverrides.targetReportLengthWords !== null
                            ? generationOverrides.targetReportLengthWords
                            : ''
                        }
                        onChange={(e) =>
                          setGenOverride(
                            'targetReportLengthWords',
                            e.target.value === ''
                              ? null
                              : Math.min(
                                  12000,
                                  Math.max(200, Math.round(Number(e.target.value) || 200))
                                )
                          )
                        }
                        placeholder={`Global: ${globalSettings.default_target_report_length_words}`}
                        className="w-full rounded-xl border border-[#3D3830]/14 bg-[#FDFBF7] px-3 py-2 font-mono text-xs tabular-nums text-[#3D3830] placeholder:text-[#8B8275]"
                      />
                      <SourceControlMeta
                        isOverridden={
                          generationOverrides.targetReportLengthWords !== undefined &&
                          generationOverrides.targetReportLengthWords !== null
                        }
                        globalLabel={`${globalSettings.default_target_report_length_words.toLocaleString()} words`}
                        onReset={() => setGenOverride('targetReportLengthWords', null)}
                      />
                    </div>
                  </div>
                </section>

                {/* 6. Mandatory Verification & AutoCorrect Summary */}
                {renderVerificationLockCard()}

                {/* 7. Advanced Execution Settings (collapsed by default) */}
                <section className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setAdvancedOpen((v) => !v)}
                    className="w-full flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 text-left hover:bg-[#F1ECE3]/60 transition-colors cursor-pointer"
                  >
                    <div>
                      <div className="text-xs font-semibold text-[#3D3830]">
                        Advanced Execution Settings
                      </div>
                      <p className="text-[11.5px] text-[#8B8275]">
                        Execution strategy, sequential synthesis chain, legacy playbook/CI overrides, and per-product verifier overrides.
                      </p>
                    </div>
                    {advancedOpen ? (
                      <ChevronDown className="h-4 w-4 text-[#5C5449] shrink-0" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-[#5C5449] shrink-0" />
                    )}
                  </button>

                  {advancedOpen && (
                    <div className="border-t border-[#3D3830]/10 px-4 sm:px-5 py-5 space-y-6 bg-[#FDFBF7]">
                      {/* Execution Strategy */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <FieldHeader
                            label="Execution strategy"
                            description="Unified is recommended for Vedic consultations using the assembled evidence brief."
                          />
                          <CustomSelect
                            value={executionStrategy}
                            onChange={(val) =>
                              setExecutionStrategy(val as ConsultationExecutionStrategy)
                            }
                            options={EXECUTION_STRATEGY_OPTIONS}
                          />
                        </div>
                        <div>
                          <FieldHeader
                            label="Internal Profile Tier"
                            description="Internal-only depth tag."
                          />
                          <CustomSelect
                            value={internalProfileTier}
                            onChange={(val) => setInternalProfileTier(val as InternalProfileTier)}
                            options={INTERNAL_TIER_OPTIONS}
                          />
                        </div>
                      </div>

                      {/* Legacy Playbook Metadata */}
                      <div className="space-y-2.5 border-t border-[#3D3830]/10 pt-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <FieldHeader
                            label="Legacy Playbook Metadata (Read-Only)"
                            description="Stored playbook references preserved untouched on save."
                          />
                          <button
                            type="button"
                            onClick={() => void openPlaybookPicker()}
                            className="inline-flex items-center gap-1.5 rounded-full border border-[#9A7C44]/40 bg-[#FAF7F2] px-3 py-1.5 text-xs font-medium text-[#5E4A24] hover:bg-[#EAE3D7] cursor-pointer"
                          >
                            <Sparkles className="h-3.5 w-3.5" />
                            Import from playbook
                          </button>
                        </div>
                        {sourcePlaybookIds.length > 0 ? (
                          <div className="flex flex-wrap gap-1.5">
                            {sourcePlaybookIds.map((id) => (
                              <span
                                key={id}
                                className="inline-flex items-center gap-1 rounded-md bg-[#EAE3D7] px-2 py-0.5 font-mono text-[10.5px] text-[#3D3830]"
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
                        ) : (
                          <p className="text-[11px] text-[#8B8275]">No linked legacy playbooks.</p>
                        )}
                      </div>

                      {/* Legacy CI Override Controls (preserved untouched unless edited) */}
                      <div className="space-y-3 border-t border-[#3D3830]/10 pt-4">
                        <FieldHeader
                          label="Legacy CI Metadata &amp; Recipe Overrides"
                          description="Preserved automatically for backward compatibility. Leave untouched unless explicitly overriding domain or varga metadata."
                        />
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                          <div>
                            <FieldHeader label="CI Domain override" />
                            <input
                              type="text"
                              value={ciDomain}
                              onChange={(e) => setCiDomain(e.target.value)}
                              placeholder="e.g. career, marriage"
                              className={inputClass}
                            />
                          </div>
                          <div>
                            <FieldHeader label="Required Vargas" />
                            <input
                              type="text"
                              value={requiredVargasText}
                              onChange={(e) => setRequiredVargasText(e.target.value)}
                              placeholder="D1, D9, D10"
                              className={monoInputClass}
                            />
                          </div>
                          <div>
                            <FieldHeader label="Required Houses" />
                            <input
                              type="text"
                              value={requiredHousesText}
                              onChange={(e) => setRequiredHousesText(e.target.value)}
                              placeholder="2, 6, 10, 11"
                              className={monoInputClass}
                            />
                          </div>
                          <div>
                            <FieldHeader label="Required KP Cusps" />
                            <input
                              type="text"
                              value={requiredKpCuspsText}
                              onChange={(e) => setRequiredKpCuspsText(e.target.value)}
                              placeholder="2, 7, 11"
                              className={monoInputClass}
                            />
                          </div>
                          <div>
                            <FieldHeader label="Required Karakas" />
                            <input
                              type="text"
                              value={requiredKarakasText}
                              onChange={(e) => setRequiredKarakasText(e.target.value)}
                              placeholder="AK, AmK, DK"
                              className={monoInputClass}
                            />
                          </div>
                          <div className="flex items-end pb-2">
                            <label className="inline-flex items-center gap-2 text-xs font-medium text-[#3D3830] cursor-pointer">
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
                      </div>

                      {/* Per-product Verification & AutoCorrect overrides */}
                      <div className="space-y-4 border-t border-[#3D3830]/10 pt-4">
                        <FieldHeader
                          label="Per-product Verification &amp; AutoCorrect Overrides"
                          description="Leave blank to inherit from Global Settings."
                        />
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <FieldHeader label="Verifier Prompt Override" />
                            <CustomSelect
                              value={verificationOverrides.promptSlug || ''}
                              onChange={(val) => setVerifOverride('promptSlug', val || null)}
                              options={optionalPromptOptions('Inherit global verifier prompt')}
                            />
                            <SourceControlMeta
                              isOverridden={Boolean(verificationOverrides.promptSlug)}
                              globalLabel={globalSettings.verification_prompt_slug || 'built-in'}
                              onReset={() => setVerifOverride('promptSlug', null)}
                            />
                          </div>
                          <div>
                            <FieldHeader label="Verifier Model Override" />
                            <CustomSelect
                              value={verificationOverrides.modelId || ''}
                              onChange={(val) => setVerifOverride('modelId', val || null)}
                              options={[
                                { value: '', label: 'Inherit global verifier model' },
                                ...modelOptions,
                              ]}
                            />
                            <SourceControlMeta
                              isOverridden={Boolean(verificationOverrides.modelId)}
                              globalLabel={globalSettings.verification_model || 'inherit generation'}
                              onReset={() => setVerifOverride('modelId', null)}
                            />
                          </div>
                          <div>
                            <FieldHeader label="Verifier Temperature" />
                            <input
                              type="number"
                              min={0}
                              max={2}
                              step={0.05}
                              value={
                                verificationOverrides.temperature !== undefined &&
                                verificationOverrides.temperature !== null
                                  ? verificationOverrides.temperature
                                  : ''
                              }
                              onChange={(e) =>
                                setVerifOverride(
                                  'temperature',
                                  e.target.value === ''
                                    ? null
                                    : Math.min(2, Math.max(0, Number(e.target.value) || 0))
                                )
                              }
                              placeholder={`Global: ${globalSettings.verification_temperature}`}
                              className={monoInputClass}
                            />
                            <SourceControlMeta
                              isOverridden={
                                verificationOverrides.temperature !== undefined &&
                                verificationOverrides.temperature !== null
                              }
                              globalLabel={String(globalSettings.verification_temperature)}
                              onReset={() => setVerifOverride('temperature', null)}
                            />
                          </div>
                          <div>
                            <FieldHeader label="Verifier Max Output Tokens" />
                            <input
                              type="number"
                              min={512}
                              max={32768}
                              step={100}
                              value={
                                verificationOverrides.maxOutputTokens !== undefined &&
                                verificationOverrides.maxOutputTokens !== null
                                  ? verificationOverrides.maxOutputTokens
                                  : ''
                              }
                              onChange={(e) =>
                                setVerifOverride(
                                  'maxOutputTokens',
                                  e.target.value === ''
                                    ? null
                                    : Math.min(32768, Math.max(512, Math.round(Number(e.target.value) || 512)))
                                )
                              }
                              placeholder={`Global: ${globalSettings.verification_max_output_tokens}`}
                              className={monoInputClass}
                            />
                            <SourceControlMeta
                              isOverridden={
                                verificationOverrides.maxOutputTokens !== undefined &&
                                verificationOverrides.maxOutputTokens !== null
                              }
                              globalLabel={globalSettings.verification_max_output_tokens.toLocaleString()}
                              onReset={() => setVerifOverride('maxOutputTokens', null)}
                            />
                          </div>
                          <div>
                            <FieldHeader label="Post-Correction Verifier Max Tokens" />
                            <input
                              type="number"
                              min={512}
                              max={32768}
                              step={100}
                              value={
                                verificationOverrides.postCorrectionMaxOutputTokens !== undefined &&
                                verificationOverrides.postCorrectionMaxOutputTokens !== null
                                  ? verificationOverrides.postCorrectionMaxOutputTokens
                                  : ''
                              }
                              onChange={(e) =>
                                setVerifOverride(
                                  'postCorrectionMaxOutputTokens',
                                  e.target.value === ''
                                    ? null
                                    : Math.min(32768, Math.max(512, Math.round(Number(e.target.value) || 512)))
                                )
                              }
                              placeholder={`Global: ${globalSettings.post_correction_verification_max_output_tokens ?? 8192}`}
                              className={monoInputClass}
                            />
                            <SourceControlMeta
                              isOverridden={
                                verificationOverrides.postCorrectionMaxOutputTokens !== undefined &&
                                verificationOverrides.postCorrectionMaxOutputTokens !== null
                              }
                              globalLabel={(globalSettings.post_correction_verification_max_output_tokens ?? 8192).toLocaleString()}
                              onReset={() => setVerifOverride('postCorrectionMaxOutputTokens', null)}
                            />
                          </div>
                          <div>
                            <FieldHeader label="AutoCorrect Prompt Override" />
                            <CustomSelect
                              value={verificationOverrides.autoCorrectPromptSlug || ''}
                              onChange={(val) =>
                                setVerifOverride('autoCorrectPromptSlug', val || null)
                              }
                              options={optionalPromptOptions('Inherit global AutoCorrect prompt')}
                            />
                            <SourceControlMeta
                              isOverridden={Boolean(verificationOverrides.autoCorrectPromptSlug)}
                              globalLabel={globalSettings.autocorrect_prompt_slug || 'built-in'}
                              onReset={() => setVerifOverride('autoCorrectPromptSlug', null)}
                            />
                          </div>
                          <div>
                            <FieldHeader label="AutoCorrect Model Override" />
                            <CustomSelect
                              value={verificationOverrides.autoCorrectModelId || ''}
                              onChange={(val) =>
                                setVerifOverride('autoCorrectModelId', val || null)
                              }
                              options={[
                                { value: '', label: 'Inherit global AutoCorrect model' },
                                ...modelOptions,
                              ]}
                            />
                            <SourceControlMeta
                              isOverridden={Boolean(verificationOverrides.autoCorrectModelId)}
                              globalLabel={globalSettings.autocorrect_model || 'inherit generation'}
                              onReset={() => setVerifOverride('autoCorrectModelId', null)}
                            />
                          </div>
                          <div>
                            <FieldHeader label="AutoCorrect Max Output Tokens" />
                            <input
                              type="number"
                              min={512}
                              max={64000}
                              step={100}
                              value={
                                verificationOverrides.autoCorrectMaxOutputTokens !== undefined &&
                                verificationOverrides.autoCorrectMaxOutputTokens !== null
                                  ? verificationOverrides.autoCorrectMaxOutputTokens
                                  : ''
                              }
                              onChange={(e) =>
                                setVerifOverride(
                                  'autoCorrectMaxOutputTokens',
                                  e.target.value === ''
                                    ? null
                                    : Math.min(64000, Math.max(512, Math.round(Number(e.target.value) || 512)))
                                )
                              }
                              placeholder={`Global: ${globalSettings.autocorrect_max_output_tokens}`}
                              className={monoInputClass}
                            />
                            <SourceControlMeta
                              isOverridden={
                                verificationOverrides.autoCorrectMaxOutputTokens !== undefined &&
                                verificationOverrides.autoCorrectMaxOutputTokens !== null
                              }
                              globalLabel={globalSettings.autocorrect_max_output_tokens.toLocaleString()}
                              onReset={() => setVerifOverride('autoCorrectMaxOutputTokens', null)}
                            />
                          </div>
                        </div>
                      </div>

                      {/* Sequential Synthesis Chain */}
                      <div className="border-t border-[#3D3830]/10 pt-4">
                        {renderSynthesisChainEditor()}
                      </div>
                    </div>
                  )}
                </section>
              </div>
            ) : (
              /* ──────────────── NON-VEDIC / DUAL FULL LEGACY VIEW (INTACT) ──────────────── */
              <div className="space-y-5">
                {/* Playbook Starter Import Banner */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#B8965A]/30 bg-[#F5EFE3]/55 px-4 py-3">
                  <div className="flex items-start gap-2.5">
                    <BookOpen className="h-4 w-4 text-[#9A7C44] shrink-0 mt-0.5" />
                    <div className="text-xs">
                      <div className="font-semibold text-[#3D3830]">
                        Playbook Starter Metadata (Read-Only)
                      </div>
                      <p className="text-[11.5px] text-[#5C5449]">
                        Seed required Vargas, houses, KP cusps, karakas &amp; intake hints from canonical playbooks without overwriting your methodology copy.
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

                {renderVerificationLockCard()}

                {/* Internal Profile Tier + Model Override + CI Config */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div>
                    <FieldHeader
                      label="Internal Profile Tier"
                      description="Internal-only depth classification."
                    />
                    <CustomSelect
                      value={internalProfileTier}
                      onChange={(val) => setInternalProfileTier(val as InternalProfileTier)}
                      options={INTERNAL_TIER_OPTIONS}
                    />
                  </div>
                  <div>
                    <FieldHeader
                      label="CI Sheet Mode"
                      description="Depth of computed chart intelligence sheet."
                    />
                    <CustomSelect
                      value={sheetMode}
                      onChange={(val) => setSheetMode(val as ConsultationSheetMode)}
                      options={SHEET_MODE_OPTIONS}
                    />
                  </div>
                  <div>
                    <FieldHeader
                      label="Default Consultation Model Override"
                      description="Optional model override for this product."
                    />
                    <CustomSelect
                      value={modelId}
                      onChange={setModelId}
                      options={[{ value: '', label: 'Use Platform Default Model' }, ...modelOptions]}
                    />
                  </div>
                  <div>
                    <FieldHeader label="CI Domain (optional)" />
                    <input
                      type="text"
                      value={ciDomain}
                      onChange={(e) => setCiDomain(e.target.value)}
                      placeholder="e.g. career, marriage, finance"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <FieldHeader label="Required Vargas (comma-separated)" />
                    <input
                      type="text"
                      value={requiredVargasText}
                      onChange={(e) => setRequiredVargasText(e.target.value)}
                      placeholder="D1, D9, D10"
                      className={monoInputClass}
                    />
                  </div>
                  <div>
                    <FieldHeader label="Required Houses (1–12)" />
                    <input
                      type="text"
                      value={requiredHousesText}
                      onChange={(e) => setRequiredHousesText(e.target.value)}
                      placeholder="2, 6, 10, 11"
                      className={monoInputClass}
                    />
                  </div>
                  <div>
                    <FieldHeader label="Required KP Cusps (1–12)" />
                    <input
                      type="text"
                      value={requiredKpCuspsText}
                      onChange={(e) => setRequiredKpCuspsText(e.target.value)}
                      placeholder="2, 7, 11"
                      className={monoInputClass}
                    />
                  </div>
                  <div>
                    <FieldHeader label="Required Karakas" />
                    <input
                      type="text"
                      value={requiredKarakasText}
                      onChange={(e) => setRequiredKarakasText(e.target.value)}
                      placeholder="AK, AmK, DK"
                      className={monoInputClass}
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
                    <FieldHeader
                      label="Pinned aci_* Modifiers"
                      description="Explicitly attached Analytical Chart Intelligence modifiers."
                    />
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
                        className="rounded-xl border border-[#3D3830]/14 bg-[#FDFBF7] px-3 py-1.5 text-xs font-medium text-[#3D3830] disabled:opacity-40 cursor-pointer"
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
                    <FieldHeader
                      label="Pinned report_* Prompt Library Slugs"
                      description="Additional report prompt blocks attached to this product."
                    />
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
                        className="rounded-xl border border-[#3D3830]/14 bg-[#FDFBF7] px-3 py-1.5 text-xs font-medium text-[#3D3830] disabled:opacity-40 cursor-pointer"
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

                <div className="border-t border-[#3D3830]/10 pt-5">
                  {renderSynthesisChainEditor()}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Delete footer */}
        {!isCreating && product && (
          <div className="flex items-center justify-end pt-4 border-t border-[#3D3830]/10">
            {confirmDelete ? (
              <div className="flex items-center gap-2 text-xs">
                <span className="text-[#7A3E36]">Delete this product?</span>
                <button
                  type="button"
                  onClick={() => void handleDelete()}
                  className="rounded-full bg-[#7A3E36] px-3 py-1 text-[#FAF7F2] font-medium cursor-pointer"
                >
                  Yes, delete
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
                Delete product
              </button>
            )}
          </div>
        )}
      </div>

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
                <p className="text-[11.5px] text-[#8B8275]">
                  Seeds technical CI requirements &amp; optional intake prompts. Never modifies methodology copy or canonicalPlaybooks.ts.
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
                className={inputClass}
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
                        Seed metadata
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
