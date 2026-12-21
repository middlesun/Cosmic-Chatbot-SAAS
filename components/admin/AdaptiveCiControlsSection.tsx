import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Layers,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import CustomSelect from '../app/CustomSelect';
import AdminJevRouterTester from './AdminJevRouterTester';

export interface AdaptiveCiCartridgeState {
  slug: string;
  label: string;
  routingDescription: string;
  mandatory: boolean;
  enabled: boolean;
  published: boolean;
  order: number;
}

export interface AdaptiveCiModuleTogglesState {
  enable_core_constitution_addon: boolean;
  enable_tier1_laws: boolean;
  enable_anti_cliche_rules: boolean;
  enable_turn_modifier: boolean;
  enable_intent_contracts: boolean;
  enable_fluency_instructions: boolean;
  enable_legacy_format_contracts: boolean;
  enable_modular_rules: boolean;
  enable_legacy_priority_rules: boolean;
  enable_legacy_formula_cartridges: boolean;
  enable_canonical_playbooks: boolean;
}

export interface AdaptiveCiConfigState {
  master_prompt_slug: string;
  general_cartridge_slug: string;
  temporal_modifier_slug?: string;
  default_output_format_slug: string;
  max_specialists: number;
  jev_enabled: boolean;
  jev_timeout_ms: number;
  jev_model: string;
  prompt_budget_warn_chars: number;
  reasoning_effort?: 'none' | 'auto' | 'low' | 'medium' | 'high';
  max_output_tokens?: number | null;
  toggles: AdaptiveCiModuleTogglesState;
  cartridges: AdaptiveCiCartridgeState[];
}

export interface AdaptiveCiPromptOption {
  id: string;
  slug: string;
  category?: string;
  display_name: string;
  subtitle?: string | null;
  is_active: boolean;
  version: number;
  char_count: number;
}

interface ReadinessApiPayload {
  vedicExecutionMode: string;
  readiness: {
    readyForGeneralConsultations: boolean;
    masterPrompt: { slug: string | null; status: string; charCount: number; message: string };
    generalCartridge: { slug: string | null; status: string; charCount: number; message: string };
    outputFormat: {
      slug: string | null;
      status: string;
      charCount: number;
      source?: string;
      message: string;
    };
    jevConfigured: boolean;
    eligibleSpecialistCount: number;
    specialists: Array<{
      slug: string;
      label: string;
      status: 'eligible' | 'draft_empty' | 'disabled' | 'missing_db' | 'no_description';
      charCount: number;
      reason?: string;
    }>;
    counts: {
      totalSpecialists: number;
      eligibleForRouting: number;
      draft: number;
      disabled: number;
      missing: number;
    };
    warnings: string[];
  };
}

const EMPTY_TOGGLES: AdaptiveCiModuleTogglesState = {
  enable_core_constitution_addon: false,
  enable_tier1_laws: false,
  enable_anti_cliche_rules: false,
  enable_turn_modifier: false,
  enable_intent_contracts: false,
  enable_fluency_instructions: false,
  enable_legacy_format_contracts: false,
  enable_modular_rules: false,
  enable_legacy_priority_rules: false,
  enable_legacy_formula_cartridges: false,
  enable_canonical_playbooks: false,
};

function normalizeAdaptiveConfig(raw?: Record<string, unknown> | null): AdaptiveCiConfigState {
  const r = raw && typeof raw === 'object' ? raw : {};
  const rawToggles =
    r.toggles && typeof r.toggles === 'object' ? (r.toggles as Record<string, unknown>) : {};
  const toggles: AdaptiveCiModuleTogglesState = {
    enable_core_constitution_addon: rawToggles.enable_core_constitution_addon === true,
    enable_tier1_laws: rawToggles.enable_tier1_laws === true,
    enable_anti_cliche_rules: rawToggles.enable_anti_cliche_rules === true,
    enable_turn_modifier: rawToggles.enable_turn_modifier === true,
    enable_intent_contracts: rawToggles.enable_intent_contracts === true,
    enable_fluency_instructions: rawToggles.enable_fluency_instructions === true,
    enable_legacy_format_contracts: rawToggles.enable_legacy_format_contracts === true,
    enable_modular_rules: rawToggles.enable_modular_rules === true,
    enable_legacy_priority_rules: rawToggles.enable_legacy_priority_rules === true,
    enable_legacy_formula_cartridges: rawToggles.enable_legacy_formula_cartridges === true,
    enable_canonical_playbooks: rawToggles.enable_canonical_playbooks === true,
  };
  const cartridges: AdaptiveCiCartridgeState[] = Array.isArray(r.cartridges)
    ? r.cartridges
        .filter((c): c is Record<string, unknown> => Boolean(c) && typeof c === 'object')
        .map((c, idx) => ({
          slug: typeof c.slug === 'string' ? c.slug : '',
          label: typeof c.label === 'string' ? c.label : '',
          routingDescription:
            typeof c.routingDescription === 'string' ? c.routingDescription : '',
          mandatory: c.mandatory === true,
          enabled: c.enabled !== false,
          published: c.published === true,
          order: typeof c.order === 'number' && Number.isFinite(c.order) ? c.order : idx + 1,
        }))
        .sort((a, b) => a.order - b.order)
    : [];

  return {
    master_prompt_slug: typeof r.master_prompt_slug === 'string' ? r.master_prompt_slug : '',
    general_cartridge_slug:
      typeof r.general_cartridge_slug === 'string' ? r.general_cartridge_slug : '',
    temporal_modifier_slug:
      typeof r.temporal_modifier_slug === 'string' ? r.temporal_modifier_slug : 'aci_temporal',
    default_output_format_slug:
      typeof r.default_output_format_slug === 'string' ? r.default_output_format_slug : '',
    max_specialists:
      typeof r.max_specialists === 'number' && Number.isFinite(r.max_specialists)
        ? Math.max(0, Math.min(6, Math.round(r.max_specialists)))
        : 2,
    jev_enabled: r.jev_enabled !== false,
    jev_timeout_ms:
      typeof r.jev_timeout_ms === 'number' && Number.isFinite(r.jev_timeout_ms)
        ? Math.max(500, Math.min(10000, Math.round(r.jev_timeout_ms)))
        : 2500,
    jev_model: typeof r.jev_model === 'string' ? r.jev_model : '',
    prompt_budget_warn_chars:
      typeof r.prompt_budget_warn_chars === 'number' && Number.isFinite(r.prompt_budget_warn_chars)
        ? Math.max(4000, Math.round(r.prompt_budget_warn_chars))
        : 48000,
    reasoning_effort:
      r.reasoning_effort === 'auto' ||
      r.reasoning_effort === 'low' ||
      r.reasoning_effort === 'medium' ||
      r.reasoning_effort === 'high' ||
      r.reasoning_effort === 'none'
        ? r.reasoning_effort
        : 'none',
    max_output_tokens: (() => {
      if (r.max_output_tokens === null || r.max_output_tokens === undefined || r.max_output_tokens === '') {
        return null;
      }
      const n = Number(r.max_output_tokens);
      if (!Number.isFinite(n) || n <= 0) return null;
      return Math.max(400, Math.min(32768, Math.round(n)));
    })(),
    toggles: { ...EMPTY_TOGGLES, ...toggles },
    cartridges,
  };
}

interface AdaptiveCiControlsSectionProps {
  value?: Record<string, unknown>;
  onChange: (next: AdaptiveCiConfigState) => void;
  masterPrompts: AdaptiveCiPromptOption[];
  outputFormatPrompts: AdaptiveCiPromptOption[];
  getAccessToken: () => Promise<string | null>;
  activeMode: 'legacy_o01_o12' | 'direct_ci' | 'adaptive_ci';
  selectedGuideSlug: string;
}

const MAX_SPECIALIST_OPTIONS = ['0', '1', '2', '3', '4', '5', '6'].map((v) => ({
  value: v,
  label:
    v === '0'
      ? '0 (General only — Jev routing bypassed)'
      : v === '2'
      ? '2 specialists (Recommended default)'
      : `${v} specialist${v === '1' ? '' : 's'}`,
}));

const REASONING_EFFORT_OPTIONS = [
  { value: 'none', label: 'Off (default — fast, no reasoning tokens)' },
  { value: 'auto', label: 'Enabled / Auto (model default reasoning)' },
  { value: 'low', label: 'Low (light reasoning effort)' },
  { value: 'medium', label: 'Medium (balanced reasoning effort)' },
  { value: 'high', label: 'High (deep reasoning effort)' },
];

const TOGGLE_GROUPS: Array<{
  title: string;
  subtitle: string;
  items: Array<{ key: keyof AdaptiveCiModuleTogglesState; label: string; desc: string }>;
}> = [
  {
    title: 'Global Governance (Adaptive CI only)',
    subtitle: 'Off by default so General + Specialist Master Cartridges can be evaluated cleanly first.',
    items: [
      {
        key: 'enable_core_constitution_addon',
        label: 'Core Constitution Add-on',
        desc: 'Appends the shared Core Council Constitution beneath the mandatory integrity floor.',
      },
      {
        key: 'enable_tier1_laws',
        label: 'Tier-1 Adjudication Laws',
        desc: 'Injects the Vedic Tier-1 Adjudication Laws from Engine Prompts.',
      },
      {
        key: 'enable_anti_cliche_rules',
        label: 'Anti-Cliché Rules',
        desc: 'Injects voice & anti-cliché guardrails.',
      },
      {
        key: 'enable_turn_modifier',
        label: 'Turn Verification Modifier',
        desc: 'Appends the transient turn verification prompt inside the system prompt (never saved in user history).',
      },
    ],
  },
  {
    title: 'Presentation & Guidance (Adaptive CI only)',
    subtitle: 'Council Output Format is the default presentation authority when these stay off.',
    items: [
      {
        key: 'enable_intent_contracts',
        label: 'Intent Contracts',
        desc: 'Appends legacy intent-archetype output structure instructions.',
      },
      {
        key: 'enable_fluency_instructions',
        label: 'Fluency Instructions',
        desc: 'Appends beginner / guided bridge / practitioner wording instructions.',
      },
      {
        key: 'enable_legacy_format_contracts',
        label: 'Legacy Format Contracts',
        desc: 'Appends legacy voice & short/detailed format contracts (may compete with Output Format).',
      },
      {
        key: 'enable_modular_rules',
        label: 'Modular Rules Stack',
        desc: 'Includes per-guide modular conversational rules in Adaptive CI.',
      },
    ],
  },
  {
    title: 'Legacy Analytical Assets (Pending Review)',
    subtitle: 'Flagged for compatibility review — Adaptive CI never invokes legacy chart_json slicing.',
    items: [
      {
        key: 'enable_legacy_priority_rules',
        label: 'Legacy Priority Rules',
        desc: 'Records compatibility warning; legacy priority rules rely on deprecated chart trigger flags.',
      },
      {
        key: 'enable_legacy_formula_cartridges',
        label: 'Legacy Formula Cartridges',
        desc: 'Records compatibility warning; use Specialist Master Cartridges instead.',
      },
      {
        key: 'enable_canonical_playbooks',
        label: 'Canonical Playbooks',
        desc: 'Records compatibility warning; bypassed in favor of Jev specialist routing.',
      },
    ],
  },
];

const AdaptiveCiControlsSection: React.FC<AdaptiveCiControlsSectionProps> = ({
  value,
  onChange,
  masterPrompts,
  outputFormatPrompts,
  getAccessToken,
  activeMode,
  selectedGuideSlug,
}) => {
  const cfg = useMemo(() => normalizeAdaptiveConfig(value), [value]);
  const [expanded, setExpanded] = useState(activeMode === 'adaptive_ci');
  const [catalogueExpanded, setCatalogueExpanded] = useState(false);
  const [readiness, setReadiness] = useState<ReadinessApiPayload | null>(null);
  const [readinessLoading, setReadinessLoading] = useState(false);
  const [readinessError, setReadinessError] = useState<string | null>(null);
  const [newSlug, setNewSlug] = useState('aci_');
  const [newLabel, setNewLabel] = useState('');
  const [newDescription, setNewDescription] = useState('');

  useEffect(() => {
    if (activeMode === 'adaptive_ci') {
      setExpanded(true);
    }
  }, [activeMode]);

  const loadReadiness = useCallback(async () => {
    setReadinessLoading(true);
    setReadinessError(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error('Admin session token unavailable.');
      const res = await fetch(
        `/api/admin/adaptive-ci/readiness?guideSlug=${encodeURIComponent(selectedGuideSlug)}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const data = (await res.json()) as ReadinessApiPayload & { error?: string };
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      setReadiness(data);
    } catch (err) {
      setReadinessError(err instanceof Error ? err.message : 'Unable to fetch readiness.');
    } finally {
      setReadinessLoading(false);
    }
  }, [getAccessToken, selectedGuideSlug]);

  useEffect(() => {
    if (expanded) {
      void loadReadiness();
    }
  }, [expanded, loadReadiness]);

  const promptBySlug = useMemo(() => {
    const map = new Map<string, AdaptiveCiPromptOption>();
    for (const p of masterPrompts) map.set(p.slug, p);
    return map;
  }, [masterPrompts]);

  const masterPromptOptions = useMemo(
    () => [
      { value: '', label: '— Select Master Prompt (e.g. aci_master) —' },
      ...masterPrompts
        .filter((p) => !p.slug.startsWith('aci_') || p.slug === 'aci_master')
        .map((p) => ({
          value: p.slug,
          label: `${p.display_name} (${p.slug} · v${p.version} · ${p.char_count} chars${p.is_active ? '' : ' · inactive'})`,
        })),
    ],
    [masterPrompts]
  );

  const generalCartridgeOptions = useMemo(() => {
    const aciRows = masterPrompts.filter(
      (p) => p.slug.startsWith('aci_') && p.slug !== 'aci_master'
    );
    const ordered = aciRows.length > 0 ? aciRows : masterPrompts;
    return [
      { value: '', label: '— Select General Master Cartridge (e.g. aci_general) —' },
      ...ordered.map((p) => ({
        value: p.slug,
        label: `${p.display_name} (${p.slug} · v${p.version} · ${p.char_count} chars${p.is_active ? '' : ' · inactive'})`,
      })),
    ];
  }, [masterPrompts]);

  const temporalModifierOptions = useMemo(() => {
    const aciRows = masterPrompts.filter(
      (p) => p.slug.startsWith('aci_') && p.slug !== 'aci_master'
    );
    const ordered = aciRows.length > 0 ? aciRows : masterPrompts;
    return [
      { value: '', label: '— Disabled (no automatic Temporal Modifier) —' },
      ...ordered.map((p) => ({
        value: p.slug,
        label: `${p.display_name} (${p.slug} · v${p.version} · ${p.char_count} chars${p.is_active ? '' : ' · inactive'})`,
      })),
    ];
  }, [masterPrompts]);

  const outputFormatOptions = useMemo(
    () => [
      { value: '', label: '— Select Default Output Format (e.g. aci_format_default) —' },
      ...outputFormatPrompts.map((p) => ({
        value: p.slug,
        label: `${p.display_name} (${p.slug} · v${p.version} · ${p.char_count} chars${p.is_active ? '' : ' · inactive'})`,
      })),
    ],
    [outputFormatPrompts]
  );

  const availableCartridgeSlugs = useMemo(
    () =>
      masterPrompts
        .filter((p) => p.slug.startsWith('aci_') && p.slug !== 'aci_master')
        .map((p) => ({
          value: p.slug,
          label: `${p.display_name} (${p.slug} · ${p.char_count} chars)`,
        })),
    [masterPrompts]
  );

  const updateCfg = (patch: Partial<AdaptiveCiConfigState>) => {
    onChange({ ...cfg, ...patch });
  };

  const updateToggle = (key: keyof AdaptiveCiModuleTogglesState, nextVal: boolean) => {
    onChange({
      ...cfg,
      toggles: { ...cfg.toggles, [key]: nextVal },
    });
  };

  const updateCartridge = (index: number, patch: Partial<AdaptiveCiCartridgeState>) => {
    const next = cfg.cartridges.map((c, idx) => (idx === index ? { ...c, ...patch } : c));
    onChange({ ...cfg, cartridges: next });
  };

  const moveCartridge = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= cfg.cartridges.length) return;
    const next = [...cfg.cartridges];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    onChange({
      ...cfg,
      cartridges: next.map((c, i) => ({ ...c, order: i + 1 })),
    });
  };

  const removeCartridgeFromCatalogue = (index: number) => {
    const entry = cfg.cartridges[index];
    if (!entry || entry.mandatory) return;
    const next = cfg.cartridges
      .filter((_, idx) => idx !== index)
      .map((c, i) => ({ ...c, order: i + 1 }));
    onChange({ ...cfg, cartridges: next });
  };

  const addSpecialistCartridge = () => {
    const cleanSlug = newSlug
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, '_');
    if (!cleanSlug || cleanSlug === 'aci_') return;
    if (cfg.cartridges.some((c) => c.slug === cleanSlug)) return;
    const next: AdaptiveCiCartridgeState[] = [
      ...cfg.cartridges,
      {
        slug: cleanSlug,
        label: newLabel.trim() || cleanSlug,
        routingDescription: newDescription.trim(),
        mandatory: false,
        enabled: false,
        published: false,
        order: cfg.cartridges.length + 1,
      },
    ];
    onChange({ ...cfg, cartridges: next });
    setNewSlug('aci_');
    setNewLabel('');
    setNewDescription('');
  };

  const getSpecialistStatusPill = (entry: AdaptiveCiCartridgeState) => {
    if (entry.mandatory) {
      return {
        label: 'Mandatory',
        cls: 'bg-[#2D6A4F]/12 text-[#2D6A4F] border-[#2D6A4F]/25',
      };
    }
    const dbPrompt = promptBySlug.get(entry.slug);
    if (!entry.enabled) {
      return {
        label: 'Disabled',
        cls: 'bg-[#EAE3D7] text-[#5C5449] border-[#3D3830]/12',
      };
    }
    if (!dbPrompt) {
      return {
        label: 'Missing DB Prompt',
        cls: 'bg-[#7A3E36]/12 text-[#7A3E36] border-[#7A3E36]/25',
      };
    }
    if (!entry.published || dbPrompt.char_count <= 0 || !dbPrompt.is_active) {
      return {
        label: 'Draft/Empty',
        cls: 'bg-[#B8965A]/15 text-[#3D3830] border-[#B8965A]/35',
      };
    }
    if (!entry.routingDescription.trim()) {
      return {
        label: 'Draft/Empty',
        cls: 'bg-[#B8965A]/15 text-[#3D3830] border-[#B8965A]/35',
      };
    }
    return {
      label: 'Ready for Jev',
      cls: 'bg-[#2D6A4F]/12 text-[#2D6A4F] border-[#2D6A4F]/25',
    };
  };

  const countsLocal = useMemo(() => {
    let ready = 0;
    let draft = 0;
    let disabled = 0;
    let missing = 0;
    for (const c of cfg.cartridges) {
      if (c.mandatory) continue;
      const pill = getSpecialistStatusPill(c).label;
      if (pill === 'Ready for Jev') ready += 1;
      else if (pill === 'Disabled') disabled += 1;
      else if (pill === 'Missing DB Prompt') missing += 1;
      else draft += 1;
    }
    return { ready, draft, disabled, missing, total: cfg.cartridges.filter((c) => !c.mandatory).length };
  }, [cfg.cartridges, promptBySlug]);

  return (
    <div className="rounded-2xl border border-[#B8965A]/35 bg-[#FDFBF7] overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="w-full flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-left hover:bg-[#FAF7F2]/80 transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-2.5">
          {expanded ? (
            <ChevronDown className="h-4 w-4 text-[#8B8275]" />
          ) : (
            <ChevronRight className="h-4 w-4 text-[#8B8275]" />
          )}
          <Layers className="h-4 w-4 text-[#B8965A]" />
          <div>
            <p className="text-xs font-semibold text-[#3D3830]">
              Adaptive CI Configuration (Always editable before live switch)
            </p>
            <p className="text-[11px] text-[#8B8275]">
              Principal assets, Readiness Checklist, ~20 Specialist Master Cartridges, Jev controls &amp; Adaptive-only module toggles.
            </p>
          </div>
        </div>
        <span
          className={`rounded px-2 py-0.5 text-[10px] font-medium border ${
            activeMode === 'adaptive_ci'
              ? 'bg-[#2D6A4F]/12 text-[#2D6A4F] border-[#2D6A4F]/25'
              : 'bg-[#EAE3D7] text-[#5C5449] border-[#3D3830]/12'
          }`}
        >
          {activeMode === 'adaptive_ci' ? 'Live Mode Active' : 'Staging / Preview'}
        </span>
      </button>

      {expanded && (
        <div className="border-t border-[#3D3830]/10 p-4 sm:p-5 space-y-6 bg-[#FAF7F2]/60">
          {/* Readiness Checklist (Saved Server State) */}
          <div className="space-y-3 rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-bold text-[#3D3830]">
                  Configuration Readiness Checklist
                </p>
                <p className="text-[11px] text-[#8B8275]">
                  Saved server checks. Save settings first to refresh server state. Local editor counts:{' '}
                  <span className="font-mono text-[#3D3830]">{countsLocal.ready}</span> ready ·{' '}
                  <span className="font-mono text-[#3D3830]">{countsLocal.draft}</span> draft ·{' '}
                  <span className="font-mono text-[#3D3830]">{countsLocal.disabled}</span> disabled ·{' '}
                  <span className="font-mono text-[#3D3830]">{countsLocal.missing}</span> missing.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void loadReadiness()}
                disabled={readinessLoading}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-1.5 text-[11px] font-semibold text-[#3D3830] hover:bg-[#EAE3D7]/60 disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw className={`h-3 w-3 ${readinessLoading ? 'animate-spin' : ''}`} />
                <span>Refresh Readiness</span>
              </button>
            </div>

            {readinessError && (
              <div className="rounded-lg border border-[#7A3E36]/25 bg-[#7A3E36]/8 px-3 py-2 text-[11px] text-[#7A3E36]">
                {readinessError}
              </div>
            )}

            {readiness && (
              <div className="space-y-2.5 text-[11px]">
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                  {[
                    {
                      label: 'Master Prompt',
                      ok: readiness.readiness.masterPrompt.status === 'ready',
                      detail: readiness.readiness.masterPrompt.slug
                        ? `${readiness.readiness.masterPrompt.slug} (${readiness.readiness.masterPrompt.charCount} chars)`
                        : 'Unassigned',
                    },
                    {
                      label: 'General Cartridge',
                      ok: readiness.readiness.generalCartridge.status === 'ready',
                      detail: readiness.readiness.generalCartridge.slug
                        ? `${readiness.readiness.generalCartridge.slug} (${readiness.readiness.generalCartridge.charCount} chars)`
                        : 'Unassigned',
                    },
                    {
                      label: 'Output Format',
                      ok: readiness.readiness.outputFormat.status === 'ready',
                      detail: readiness.readiness.outputFormat.slug
                        ? `${readiness.readiness.outputFormat.slug} (${readiness.readiness.outputFormat.source || 'global'})`
                        : 'Unassigned',
                    },
                    {
                      label: 'Jev Catalogue',
                      ok:
                        readiness.readiness.jevConfigured &&
                        readiness.readiness.counts.eligibleForRouting > 0,
                      detail: `${readiness.readiness.counts.eligibleForRouting} ready · ${readiness.readiness.counts.draft} draft · ${readiness.readiness.counts.disabled} disabled`,
                    },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className={`rounded-xl border px-3 py-2 flex items-start gap-2 ${
                        item.ok
                          ? 'border-[#2D6A4F]/25 bg-[#2D6A4F]/6'
                          : 'border-[#7A3E36]/25 bg-[#7A3E36]/6'
                      }`}
                    >
                      {item.ok ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#2D6A4F] shrink-0 mt-0.5" />
                      ) : (
                        <AlertTriangle className="h-3.5 w-3.5 text-[#7A3E36] shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0">
                        <p className="font-bold text-[#3D3830]">{item.label}</p>
                        <p className="font-mono text-[10px] text-[#5C5449] truncate">
                          {item.detail}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
                {readiness.readiness.warnings.length > 0 && (
                  <ul className="space-y-1 rounded-xl border border-[#B8965A]/30 bg-[#B8965A]/8 px-3 py-2 text-[#5C5449]">
                    {readiness.readiness.warnings.map((w, i) => (
                      <li key={i}>• {w}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          {/* 1. Core Intelligence */}
          <div className="space-y-4 rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 sm:p-5">
            <div className="border-b border-[#3D3830]/10 pb-2.5">
              <p className="text-sm font-bold text-[#3D3830]">1. Core Intelligence</p>
              <p className="text-[11px] text-[#8B8275]">
                Mandatory integrity floor and principal system assets loaded on every Adaptive CI consultation.
              </p>
            </div>

            <div className="flex items-start gap-2.5 rounded-xl border border-[#2D6A4F]/25 bg-[#2D6A4F]/8 px-3.5 py-2.5 text-[11px] text-[#3D3830]">
              <ShieldCheck className="h-4 w-4 text-[#2D6A4F] shrink-0 mt-0.5" />
              <span>
                <strong>Always Active (Non-Toggleable):</strong> Mandatory Integrity, Security &amp; No-Fabrication Floor (allows qualitative likelihood, forbids fabricated numerical probabilities) plus complete Migration 044 Micro + Temporal CI Markdown. Zero legacy <span className="font-mono">chart_json</span> slicing is ever used in Adaptive CI.
              </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-[#3D3830]">
                  Master Prompt <span className="font-mono font-normal text-[#8B8275]">(aci_master)</span>
                </label>
                <CustomSelect
                  value={cfg.master_prompt_slug}
                  onChange={(val) => updateCfg({ master_prompt_slug: val })}
                  ariaLabel="Adaptive CI Master Prompt"
                  surface="canvas"
                  className="w-full"
                  options={masterPromptOptions}
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-[#3D3830]">
                  General Cartridge <span className="font-mono font-normal text-[#8B8275]">(aci_general)</span>
                </label>
                <CustomSelect
                  value={cfg.general_cartridge_slug}
                  onChange={(val) => updateCfg({ general_cartridge_slug: val })}
                  ariaLabel="Adaptive CI General Cartridge"
                  surface="canvas"
                  className="w-full"
                  options={generalCartridgeOptions}
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-[#3D3830]">
                  Temporal Modifier <span className="font-mono font-normal text-[#8B8275]">(aci_temporal)</span>
                </label>
                <CustomSelect
                  value={cfg.temporal_modifier_slug ?? 'aci_temporal'}
                  onChange={(val) => updateCfg({ temporal_modifier_slug: val })}
                  ariaLabel="Adaptive CI Temporal Modifier"
                  surface="canvas"
                  className="w-full"
                  options={temporalModifierOptions}
                />
              </div>
            </div>
            <p className="text-[11px] text-[#8B8275]">
              Create or edit these prompts inside <strong>Prompt Library</strong> under the <strong>Master Prompts</strong> or <strong>Master Cartridges</strong> filter tabs.
            </p>
          </div>

          {/* 2. Methodological Intelligence */}
          <div className="space-y-4 rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 sm:p-5">
            <div className="border-b border-[#3D3830]/10 pb-2.5">
              <p className="text-sm font-bold text-[#3D3830]">2. Methodological Intelligence</p>
              <p className="text-[11px] text-[#8B8275]">
                Specialist Master Cartridge catalogue routed by Jev, plus Adaptive-only governance and legacy compatibility flags.
              </p>
            </div>

            {/* Specialist Master Cartridge Catalogue Editor */}
            <div className="rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2] p-3.5 space-y-3">
              <button
                type="button"
                onClick={() => setCatalogueExpanded((v) => !v)}
                className="w-full flex flex-wrap items-center justify-between gap-2 text-left cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  {catalogueExpanded ? (
                    <ChevronDown className="h-4 w-4 text-[#8B8275]" />
                  ) : (
                    <ChevronRight className="h-4 w-4 text-[#8B8275]" />
                  )}
                  <div>
                    <p className="text-xs font-bold text-[#3D3830]">
                      Specialist Master Cartridge Catalogue ({countsLocal.total} specialists)
                    </p>
                    <p className="text-[11px] text-[#8B8275]">
                      Removing an entry only removes it from Jev routing — it never deletes the underlying <span className="font-mono">system_prompts</span> row.
                    </p>
                  </div>
                </div>
                <span className="font-mono text-[11px] text-[#5C5449]">
                  {countsLocal.ready} Ready · {countsLocal.draft} Draft · {countsLocal.disabled} Disabled · {countsLocal.missing} Missing
                </span>
              </button>

              {catalogueExpanded && (
                <div className="space-y-3 pt-2">
                  <div className="divide-y divide-[#3D3830]/10 rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] max-h-[520px] overflow-y-auto">
                    {cfg.cartridges.map((entry, idx) => {
                      const pill = getSpecialistStatusPill(entry);
                      return (
                        <div key={`${entry.slug}-${idx}`} className="p-3 space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2 min-w-0">
                              <span className="font-mono text-[11px] text-[#8B8275]">
                                #{entry.order}
                              </span>
                              <span
                                className={`rounded border px-1.5 py-0.5 text-[10px] font-medium ${pill.cls}`}
                              >
                                {pill.label}
                              </span>
                              <input
                                type="text"
                                value={entry.label}
                                onChange={(e) => updateCartridge(idx, { label: e.target.value })}
                                placeholder="Domain label"
                                className="rounded-lg border border-[#3D3830]/15 bg-[#FAF7F2] px-2.5 py-1 text-xs font-semibold text-[#3D3830] w-44"
                              />
                              <input
                                type="text"
                                value={entry.slug}
                                disabled={entry.mandatory}
                                onChange={(e) =>
                                  updateCartridge(idx, {
                                    slug: e.target.value
                                      .toLowerCase()
                                      .replace(/[^a-z0-9_-]/g, '_'),
                                  })
                                }
                                placeholder="aci_domain"
                                className="rounded-lg border border-[#3D3830]/15 bg-[#FAF7F2] px-2.5 py-1 font-mono text-[11px] text-[#5C5449] w-40 disabled:opacity-65"
                              />
                            </div>

                            <div className="flex items-center gap-2 text-[11px]">
                              {!entry.mandatory && (
                                <>
                                  <label className="inline-flex items-center gap-1 cursor-pointer font-medium text-[#3D3830]">
                                    <input
                                      type="checkbox"
                                      checked={entry.enabled}
                                      onChange={(e) =>
                                        updateCartridge(idx, { enabled: e.target.checked })
                                      }
                                      className="accent-[#4A453D]"
                                    />
                                    Enabled
                                  </label>
                                  <label className="inline-flex items-center gap-1 cursor-pointer font-medium text-[#3D3830]">
                                    <input
                                      type="checkbox"
                                      checked={entry.published}
                                      onChange={(e) =>
                                        updateCartridge(idx, { published: e.target.checked })
                                      }
                                      className="accent-[#2D6A4F]"
                                    />
                                    Published
                                  </label>
                                </>
                              )}
                              <button
                                type="button"
                                onClick={() => moveCartridge(idx, -1)}
                                disabled={idx === 0}
                                title="Move up"
                                className="rounded p-1 border border-[#3D3830]/12 bg-[#FAF7F2] text-[#5C5449] hover:bg-[#EAE3D7]/60 disabled:opacity-35 cursor-pointer"
                              >
                                <ArrowUp className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => moveCartridge(idx, 1)}
                                disabled={idx === cfg.cartridges.length - 1}
                                title="Move down"
                                className="rounded p-1 border border-[#3D3830]/12 bg-[#FAF7F2] text-[#5C5449] hover:bg-[#EAE3D7]/60 disabled:opacity-35 cursor-pointer"
                              >
                                <ArrowDown className="h-3 w-3" />
                              </button>
                              {!entry.mandatory && (
                                <button
                                  type="button"
                                  onClick={() => removeCartridgeFromCatalogue(idx)}
                                  title="Remove from routing catalogue (does not delete DB prompt)"
                                  className="rounded p-1 border border-[#7A3E36]/20 bg-[#FAF7F2] text-[#7A3E36] hover:bg-[#7A3E36]/10 cursor-pointer"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              )}
                            </div>
                          </div>

                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-[10px] text-[#8B8275]">
                              <span className="font-bold text-[#5C5449]">Routing Description</span>
                              <span className="italic">Sent to Jev only — keep concise</span>
                            </div>
                            <input
                              type="text"
                              value={entry.routingDescription}
                              onChange={(e) =>
                                updateCartridge(idx, { routingDescription: e.target.value })
                              }
                              placeholder="Short domain cues for Jev routing..."
                              className="w-full rounded-lg border border-[#3D3830]/12 bg-[#FAF7F2] px-2.5 py-1.5 text-[11px] text-[#3D3830]"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Add specialist entry */}
                  <div className="rounded-xl border border-dashed border-[#B8965A]/45 bg-[#FDFBF7] p-3 space-y-2">
                    <p className="text-xs font-bold text-[#3D3830]">
                      Add Specialist to Routing Catalogue
                    </p>
                    <div className="grid gap-2 sm:grid-cols-4">
                      {availableCartridgeSlugs.length > 0 ? (
                        <CustomSelect
                          size="sm"
                          value={newSlug}
                          onChange={(val) => {
                            setNewSlug(val);
                            const match = promptBySlug.get(val);
                            if (match && !newLabel.trim()) setNewLabel(match.display_name);
                          }}
                          ariaLabel="Pick existing aci_ cartridge slug"
                          surface="canvas"
                          options={[
                            { value: 'aci_', label: '— Custom aci_ slug —' },
                            ...availableCartridgeSlugs,
                          ]}
                        />
                      ) : null}
                      <input
                        type="text"
                        value={newSlug}
                        onChange={(e) => setNewSlug(e.target.value)}
                        placeholder="aci_domain_slug"
                        className="rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-2.5 py-1.5 font-mono text-xs text-[#3D3830]"
                      />
                      <input
                        type="text"
                        value={newLabel}
                        onChange={(e) => setNewLabel(e.target.value)}
                        placeholder="Display label"
                        className="rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-2.5 py-1.5 text-xs text-[#3D3830]"
                      />
                      <button
                        type="button"
                        onClick={addSpecialistCartridge}
                        className="inline-flex items-center justify-center gap-1 rounded-xl bg-[#4A453D] px-3 py-1.5 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add Specialist
                      </button>
                    </div>
                    <input
                      type="text"
                      value={newDescription}
                      onChange={(e) => setNewDescription(e.target.value)}
                      placeholder="Routing description — Sent to Jev only — keep concise"
                      className="w-full rounded-xl border border-[#3D3830]/12 bg-[#FAF7F2] px-2.5 py-1.5 text-[11px] text-[#3D3830]"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Governance & Legacy Compatibility Toggles */}
            <div className="space-y-4 pt-1">
              {TOGGLE_GROUPS.filter(
                (g) => !g.title.startsWith('Presentation & Guidance')
              ).map((group) => (
                <div key={group.title} className="space-y-2">
                  <div>
                    <p className="text-xs font-bold text-[#3D3830]">{group.title}</p>
                    <p className="text-[11px] text-[#8B8275]">{group.subtitle}</p>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {group.items.map((item) => (
                      <label
                        key={item.key}
                        className="flex items-start gap-2 rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2] p-2.5 text-[11px] cursor-pointer hover:border-[#3D3830]/20 transition-colors"
                      >
                        <input
                          type="checkbox"
                          checked={Boolean(cfg.toggles[item.key])}
                          onChange={(e) => updateToggle(item.key, e.target.checked)}
                          className="mt-0.5 accent-[#4A453D]"
                        />
                        <span>
                          <strong className="font-bold text-[#3D3830]">{item.label}</strong>
                          <span className="block text-[10px] text-[#8B8275] mt-0.5">
                            {item.desc}
                          </span>
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 3. Routing & Orchestration (Jev) */}
          <div className="space-y-4 rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 sm:p-5">
            <div className="border-b border-[#3D3830]/10 pb-2.5">
              <p className="text-sm font-bold text-[#3D3830]">3. Routing &amp; Orchestration (Jev)</p>
              <p className="text-[11px] text-[#8B8275]">
                Lightweight classifier that selects eligible specialist cartridges before the primary consultation call.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5 items-end">
              <label className="flex items-center gap-2 rounded-xl border border-[#3D3830]/12 bg-[#FAF7F2] px-3 py-2 text-xs text-[#3D3830] cursor-pointer sm:col-span-2 lg:col-span-1">
                <input
                  type="checkbox"
                  checked={cfg.jev_enabled}
                  onChange={(e) => updateCfg({ jev_enabled: e.target.checked })}
                  className="accent-[#4A453D]"
                />
                <span className="font-bold">Jev Enabled</span>
              </label>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-[#3D3830]">Max Specialists</label>
                <CustomSelect
                  size="sm"
                  value={String(cfg.max_specialists)}
                  onChange={(val) => updateCfg({ max_specialists: Number(val) || 0 })}
                  ariaLabel="Max specialist cartridges"
                  surface="canvas"
                  className="w-full"
                  options={MAX_SPECIALIST_OPTIONS}
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-[#3D3830]">Timeout (ms)</label>
                <input
                  type="number"
                  min={500}
                  max={10000}
                  step={100}
                  value={cfg.jev_timeout_ms}
                  onChange={(e) =>
                    updateCfg({
                      jev_timeout_ms: Math.max(500, Math.min(10000, Number(e.target.value) || 2500)),
                    })
                  }
                  className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-1.5 font-mono text-xs text-[#3D3830]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-[#3D3830]">Jev Model Override</label>
                <input
                  type="text"
                  value={cfg.jev_model}
                  onChange={(e) => updateCfg({ jev_model: e.target.value })}
                  placeholder="Default platform Jev model"
                  className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-1.5 font-mono text-xs text-[#3D3830]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-[#3D3830]">Budget Warn (chars)</label>
                <input
                  type="number"
                  min={4000}
                  max={250000}
                  step={1000}
                  value={cfg.prompt_budget_warn_chars}
                  onChange={(e) =>
                    updateCfg({
                      prompt_budget_warn_chars: Math.max(4000, Number(e.target.value) || 48000),
                    })
                  }
                  className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-1.5 font-mono text-xs text-[#3D3830]"
                />
              </div>
            </div>

            <div className="pt-2">
              <AdminJevRouterTester
                getAccessToken={getAccessToken}
                cartridgeOverrides={cfg.cartridges}
                maxSpecialistsDefault={cfg.max_specialists}
                timeoutMsDefault={cfg.jev_timeout_ms}
                guideSlug={selectedGuideSlug}
              />
            </div>
          </div>

          {/* 4. Inference Configuration */}
          <div className="space-y-4 rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 sm:p-5">
            <div className="border-b border-[#3D3830]/10 pb-2.5">
              <p className="text-sm font-bold text-[#3D3830]">4. Inference Configuration</p>
              <p className="text-[11px] text-[#8B8275]">
                Core reasoning and completion ceilings applied to the single primary consultation model in Adaptive CI.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 items-start">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-[#3D3830]">
                  Primary Reasoning Effort
                </label>
                <CustomSelect
                  size="sm"
                  value={cfg.reasoning_effort ?? 'none'}
                  onChange={(val) =>
                    updateCfg({
                      reasoning_effort:
                        val === 'auto' || val === 'low' || val === 'medium' || val === 'high'
                          ? val
                          : 'none',
                    })
                  }
                  ariaLabel="Adaptive CI primary reasoning effort"
                  surface="canvas"
                  className="w-full"
                  options={REASONING_EFFORT_OPTIONS}
                />
                <p className="text-[10px] text-[#8B8275]">
                  <strong>Enabled / Auto</strong> sends <span className="font-mono">{`{"enabled":true}`}</span>. Explicitly enabled reasoning is never silently disabled on HTTP 400 — failures are preserved in Inspector logs.
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-[#3D3830]">
                  Max Output Tokens (Adaptive CI ceiling)
                </label>
                <input
                  type="number"
                  min={400}
                  max={32768}
                  step={256}
                  value={cfg.max_output_tokens ?? ''}
                  placeholder="Inherit global Detailed Max (e.g. 16384)"
                  onChange={(e) => {
                    const raw = e.target.value.trim();
                    if (!raw) {
                      updateCfg({ max_output_tokens: null });
                      return;
                    }
                    const parsed = Number(raw);
                    updateCfg({
                      max_output_tokens: Number.isFinite(parsed)
                        ? Math.max(1, Math.min(32768, Math.round(parsed)))
                        : null,
                    });
                  }}
                  onBlur={() => {
                    if (typeof cfg.max_output_tokens === 'number' && cfg.max_output_tokens < 400) {
                      updateCfg({ max_output_tokens: 400 });
                    }
                  }}
                  className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-1.5 font-mono text-xs tabular-nums text-[#3D3830]"
                />
                <p className="text-[10px] text-[#8B8275]">
                  Blank inherits <strong>AI Settings → Detailed Reply Max Tokens</strong>. Reasoning tokens and visible answer share this ceiling.
                </p>
              </div>
            </div>

            {/* Truthful read-only runtime defaults */}
            <div className="grid gap-3 sm:grid-cols-2 rounded-xl border border-[#3D3830]/10 bg-[#F1ECE3]/55 px-3.5 py-3 text-[11px]">
              <div>
                <p className="font-bold text-[#3D3830]">Temperature (Read-only pipeline default)</p>
                <p className="font-mono text-[#5C5449] mt-0.5">0.45</p>
                <p className="text-[10px] text-[#8B8275] mt-0.5">
                  Adaptive CI uses <span className="font-mono">0.45</span> by default inside <span className="font-mono">adaptiveCiConsultation.ts</span>.
                </p>
              </div>
              <div>
                <p className="font-bold text-[#3D3830]">Chart Representation (Read-only)</p>
                <p className="font-mono text-[#5C5449] mt-0.5">Micro CI + Temporal CI</p>
                <p className="text-[10px] text-[#8B8275] mt-0.5">
                  Adaptive CI always injects complete Migration 044 Micro + Temporal Markdown (Direct CI uses its own selector above).
                </p>
              </div>
            </div>
          </div>

          {/* 5. Response Presentation */}
          <div className="space-y-4 rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 sm:p-5">
            <div className="border-b border-[#3D3830]/10 pb-2.5">
              <p className="text-sm font-bold text-[#3D3830]">5. Response Presentation</p>
              <p className="text-[11px] text-[#8B8275]">
                Council Output Format is the default presentation authority. Optional presentation add-ons are OFF by default.
              </p>
            </div>

            <div className="max-w-md space-y-1.5">
              <label className="block text-xs font-bold text-[#3D3830]">
                Default Output Format <span className="font-mono font-normal text-[#8B8275]">(aci_format_*)</span>
              </label>
              <CustomSelect
                value={cfg.default_output_format_slug}
                onChange={(val) => updateCfg({ default_output_format_slug: val })}
                ariaLabel="Adaptive CI Default Output Format"
                surface="canvas"
                className="w-full"
                options={outputFormatOptions}
              />
            </div>

            {TOGGLE_GROUPS.filter((g) => g.title.startsWith('Presentation & Guidance')).map(
              (group) => (
                <div key={group.title} className="space-y-2 pt-1">
                  <div>
                    <p className="text-xs font-bold text-[#3D3830]">{group.title}</p>
                    <p className="text-[11px] text-[#8B8275]">{group.subtitle}</p>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {group.items.map((item) => (
                      <label
                        key={item.key}
                        className="flex items-start gap-2 rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2] p-2.5 text-[11px] cursor-pointer hover:border-[#3D3830]/20 transition-colors"
                      >
                        <input
                          type="checkbox"
                          checked={Boolean(cfg.toggles[item.key])}
                          onChange={(e) => updateToggle(item.key, e.target.checked)}
                          className="mt-0.5 accent-[#4A453D]"
                        />
                        <span>
                          <strong className="font-bold text-[#3D3830]">{item.label}</strong>
                          <span className="block text-[10px] text-[#8B8275] mt-0.5">
                            {item.desc}
                          </span>
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              )
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default AdaptiveCiControlsSection;
