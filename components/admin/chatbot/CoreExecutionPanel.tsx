import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Download,
  Layers,
  ShieldCheck,
  Sliders,
  Upload,
} from 'lucide-react';
import CustomSelect from '../../app/CustomSelect';
import {
  type AdaptiveCiConfigState,
  type AdaptiveCiModuleTogglesState,
  type AdaptiveCiPromptOption,
  normalizeAdaptiveConfig,
} from '../AdaptiveCiControlsSection';
import {
  ScopeBadge,
  SharedScopeWarning,
  StudioSectionCard,
  TactileSwitchCard,
} from './ChatbotUiPrimitives';
import type { StudioSection } from './chatbotStudioTypes';

export interface CoreExecutionPanelProps {
  vedicExecutionMode: 'legacy_o01_o12' | 'direct_ci' | 'adaptive_ci';
  directCiMasterPromptSlug?: string;
  directCiDefaultRepresentation?: 'micro' | 'domain' | 'full';
  directCiStrictNoLegacyFallback?: boolean;
  directCiAllowDomainEscalation?: boolean;
  adaptiveCiConfig?: Record<string, unknown>;
  masterPrompts: AdaptiveCiPromptOption[];
  outputFormatPrompts: AdaptiveCiPromptOption[];
  onChangeMode: (mode: 'legacy_o01_o12' | 'direct_ci' | 'adaptive_ci') => void;
  onChangeDirectCi: (patch: {
    direct_ci_master_prompt_slug?: string;
    direct_ci_default_representation?: 'micro' | 'domain' | 'full';
    direct_ci_strict_no_legacy_fallback?: boolean;
    direct_ci_allow_domain_escalation?: boolean;
  }) => void;
  onChangeAdaptiveCi: (next: AdaptiveCiConfigState) => void;
  onOpenPromptLibrary: (slug: string) => void;
  onNavigateTarget: (target: { section: StudioSection; guide?: string; tab?: string }) => void;
  onOpenIoModal?: (scope: 'adaptive_ci', focus: 'export' | 'import') => void;
}

const EXECUTION_PATHS: Array<{
  value: 'adaptive_ci' | 'direct_ci' | 'legacy_o01_o12';
  title: string;
  tag: string;
  summary: string;
}> = [
  {
    value: 'adaptive_ci',
    title: 'Adaptive CI',
    tag: 'Specialist Cartridges + Jev',
    summary:
      'Single-pass Migration 044 Micro + Temporal CI with Jev-routed specialist cartridges and Council Output Format.',
  },
  {
    value: 'direct_ci',
    title: 'Direct CI',
    tag: 'Single-Pass Baseline Control',
    summary:
      'Sends a single shared master prompt with selectable Micro, Domain, or Full CI representation for baseline checks.',
  },
  {
    value: 'legacy_o01_o12',
    title: 'Orchestrated Legacy',
    tag: 'O01–O12 Pipeline',
    summary:
      'Classic multi-stage orchestration pipeline loading per-guide system prompts, laws, playbooks, and legacy slices.',
  },
];

const TOGGLE_TABS: Array<{
  id: 'governance' | 'presentation' | 'compatibility';
  label: string;
  subtitle: string;
  items: Array<{ key: keyof AdaptiveCiModuleTogglesState; label: string; desc: string }>;
}> = [
  {
    id: 'governance',
    label: 'Global Governance',
    subtitle:
      'Off by default so General + Specialist Master Cartridges can be evaluated cleanly first.',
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
        desc: 'Appends the transient turn verification prompt inside the system prompt.',
      },
    ],
  },
  {
    id: 'presentation',
    label: 'Presentation & Guidance',
    subtitle:
      'Council Output Format is the default presentation authority when these remain off.',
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
    id: 'compatibility',
    label: 'Legacy Compatibility',
    subtitle:
      'Flagged for compatibility review — Adaptive CI never invokes legacy chart_json slicing.',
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

export const CoreExecutionPanel: React.FC<CoreExecutionPanelProps> = ({
  vedicExecutionMode,
  directCiMasterPromptSlug,
  directCiDefaultRepresentation,
  directCiStrictNoLegacyFallback,
  directCiAllowDomainEscalation,
  adaptiveCiConfig,
  masterPrompts,
  outputFormatPrompts,
  onChangeMode,
  onChangeDirectCi,
  onChangeAdaptiveCi,
  onOpenPromptLibrary,
  onNavigateTarget,
  onOpenIoModal,
}) => {
  const cfg = useMemo(() => normalizeAdaptiveConfig(adaptiveCiConfig), [adaptiveCiConfig]);
  const [toggleTab, setToggleTab] = useState<'governance' | 'presentation' | 'compatibility'>('governance');
  const [togglesOpen, setTogglesOpen] = useState(vedicExecutionMode === 'adaptive_ci');
  const [inactiveDirectOpen, setInactiveDirectOpen] = useState(false);
  const [inactiveAciOpen, setInactiveAciOpen] = useState(false);

  const updateCfg = (patch: Partial<AdaptiveCiConfigState>) => {
    onChangeAdaptiveCi({ ...cfg, ...patch });
  };

  const updateToggle = (key: keyof AdaptiveCiModuleTogglesState, next: boolean) => {
    updateCfg({ toggles: { ...cfg.toggles, [key]: next } });
  };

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

  const directMasterOptions = useMemo(
    () => [
      { value: '', label: '— Select saved Master Prompt —' },
      ...masterPrompts.map((mp) => ({
        value: mp.slug,
        label: `${mp.display_name} (${mp.slug}${mp.category ? ` · ${mp.category}` : ''} · v${mp.version} · ${mp.char_count} chars${mp.is_active ? '' : ' · inactive'})`,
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
      { value: '', label: '— Disabled (Do not load Temporal Modifier) —' },
      ...ordered.map((p) => ({
        value: p.slug,
        label: `${p.display_name} (${p.slug} · v${p.version} · ${p.char_count} chars${p.is_active ? '' : ' · inactive'})`,
      })),
    ];
  }, [masterPrompts]);

  const outputFormatOptions = useMemo(
    () => [
      { value: '', label: '— Use Global Default Output Format —' },
      ...outputFormatPrompts.map((p) => ({
        value: p.slug,
        label: `${p.display_name} (${p.slug} · v${p.version} · ${p.char_count} chars${p.is_active ? '' : ' · inactive'})`,
      })),
    ],
    [outputFormatPrompts]
  );

  const renderLibraryBtn = (slug?: string | null) => {
    const clean = (slug || '').trim();
    if (!clean) return null;
    return (
      <button
        type="button"
        onClick={() => onOpenPromptLibrary(clean)}
        className="inline-flex items-center gap-1 rounded-lg border border-[#3D3830]/18 bg-[#FDFBF7] px-2.5 py-1 text-[10px] font-semibold text-[#3D3830] hover:bg-[#EAE3D7] transition-colors shrink-0 cursor-pointer"
      >
        <BookOpen className="h-3 w-3 text-[#5C5449]" />
        <span>Open in Prompt Library</span>
      </button>
    );
  };

  const renderAdaptiveAssetsFields = (staging = false) => (
    <div className="space-y-4">
      {!staging && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-[#2D6A4F]/30 bg-[#2D6A4F]/8 px-4 py-3 text-xs text-[#3D3830]">
          <ShieldCheck className="h-4 w-4 text-[#2D6A4F] shrink-0 mt-0.5" />
          <div className="min-w-0 leading-relaxed">
            <span className="font-bold text-[#2D6A4F]">Mandatory Integrity Floor — Always Active: </span>
            Non-toggleable safety, epistemology &amp; no-fabrication floor plus complete Migration 044 Micro + Temporal CI Markdown. Zero legacy <span className="font-mono">chart_json</span> slicing is used in Adaptive CI.
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Master Prompt */}
        <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#3D3830]">Master Prompt</span>
            <ScopeBadge kind="vedic_mode" label="Shared" />
          </div>
          <CustomSelect
            value={cfg.master_prompt_slug}
            onChange={(val) => updateCfg({ master_prompt_slug: val })}
            ariaLabel="Adaptive CI Master Prompt"
            surface="elevated"
            className="w-full"
            options={masterPromptOptions}
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[10px] text-[#5C5449] truncate">
              {cfg.master_prompt_slug || 'Unassigned'}
            </span>
            {renderLibraryBtn(cfg.master_prompt_slug)}
          </div>
        </div>

        {/* General Cartridge */}
        <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#3D3830]">General Cartridge</span>
            <ScopeBadge kind="vedic_mode" label="Shared" />
          </div>
          <CustomSelect
            value={cfg.general_cartridge_slug}
            onChange={(val) => updateCfg({ general_cartridge_slug: val })}
            ariaLabel="Adaptive CI General Cartridge"
            surface="elevated"
            className="w-full"
            options={generalCartridgeOptions}
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[10px] text-[#5C5449] truncate">
              {cfg.general_cartridge_slug || 'Unassigned'}
            </span>
            {renderLibraryBtn(cfg.general_cartridge_slug)}
          </div>
        </div>

        {/* Temporal Modifier */}
        <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#3D3830]">Temporal Modifier</span>
            <ScopeBadge kind="vedic_mode" label="Shared" />
          </div>
          <CustomSelect
            value={cfg.temporal_modifier_slug ?? 'aci_temporal'}
            onChange={(val) => updateCfg({ temporal_modifier_slug: val })}
            ariaLabel="Adaptive CI Temporal Modifier"
            surface="elevated"
            className="w-full"
            options={temporalModifierOptions}
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[10px] text-[#5C5449] truncate">
              {cfg.temporal_modifier_slug || 'Disabled'}
            </span>
            {renderLibraryBtn(cfg.temporal_modifier_slug)}
          </div>
        </div>
      </div>

      {/* Default Output Format */}
      <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 flex flex-col md:flex-row md:items-end justify-between gap-3">
        <div className="flex-1 min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-[#3D3830]">
              Default Output Format (<span className="font-mono font-normal">aci_format_*</span>)
            </span>
            <ScopeBadge kind="vedic_mode" label="Fallback Authority" />
          </div>
          <CustomSelect
            value={cfg.default_output_format_slug}
            onChange={(val) => updateCfg({ default_output_format_slug: val })}
            ariaLabel="Adaptive CI Default Output Format"
            surface="elevated"
            className="w-full"
            options={outputFormatOptions}
          />
        </div>
        {renderLibraryBtn(cfg.default_output_format_slug)}
      </div>
    </div>
  );

  const renderDirectCiFields = () => (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-3.5 space-y-2.5">
          <span className="block text-xs font-bold text-[#3D3830]">Direct CI Representation</span>
          <CustomSelect
            value={directCiDefaultRepresentation || 'micro'}
            onChange={(val) =>
              onChangeDirectCi({
                direct_ci_default_representation:
                  val === 'domain' || val === 'full' ? val : 'micro',
              })
            }
            ariaLabel="Default Direct CI representation"
            surface="elevated"
            className="w-full"
            options={[
              { value: 'micro', label: 'Micro CI (Default fast baseline)' },
              { value: 'domain', label: 'Domain CI (On-demand from Dedup)' },
              { value: 'full', label: 'Full CI (Comprehensive sheet)' },
            ]}
          />
        </div>

        <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-3.5 space-y-2.5">
          <span className="block text-xs font-bold text-[#3D3830]">
            Direct CI Master Prompt
          </span>
          <CustomSelect
            value={directCiMasterPromptSlug || ''}
            onChange={(val) => onChangeDirectCi({ direct_ci_master_prompt_slug: val })}
            ariaLabel="Direct CI Master Prompt"
            surface="elevated"
            className="w-full"
            options={directMasterOptions}
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[10px] text-[#5C5449] truncate">
              {directCiMasterPromptSlug || 'Unassigned'}
            </span>
            {renderLibraryBtn(directCiMasterPromptSlug)}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <TactileSwitchCard
          checked={directCiStrictNoLegacyFallback !== false}
          onChange={(next) =>
            onChangeDirectCi({ direct_ci_strict_no_legacy_fallback: next })
          }
          label="Strict no legacy fallback"
          description="Block (0 credits) if Master Prompt or Migration 044 CI is unavailable rather than substituting legacy slices."
        />
        <TactileSwitchCard
          checked={directCiAllowDomainEscalation !== false}
          onChange={(next) =>
            onChangeDirectCi({ direct_ci_allow_domain_escalation: next })
          }
          label="Allow Domain / Full escalation"
          description="Render Domain CI or Full CI on demand for deep audits or targeted probes."
        />
      </div>
    </div>
  );

  const activeToggleGroup = TOGGLE_TABS.find((t) => t.id === toggleTab) || TOGGLE_TABS[0];
  const activeTogglesCount = Object.values(cfg.toggles).filter(Boolean).length;

  return (
    <div className="space-y-5">
      <SharedScopeWarning
        title="Vedic-wide execution settings"
        message={
          <>
            These execution settings apply to <strong>all Vedic Council guides</strong> (Vedic Astrologer, Parashari, KP, Jaimini). Western, Hellenistic, Companions, and Clarity are unaffected.
          </>
        }
      />

      {/* Execution Path Selector (Symmetric 3-column radio cards) */}
      <StudioSectionCard
        title="Vedic Consultation Execution Path"
        description="Choose one active pipeline. Inactive pipeline settings are collapsed below so values never contradict."
        icon={Layers}
        badge={
          <ScopeBadge
            kind="vedic_mode"
            label={
              vedicExecutionMode === 'adaptive_ci'
                ? 'Adaptive CI Active'
                : vedicExecutionMode === 'direct_ci'
                  ? 'Direct CI Active'
                  : 'Legacy Active'
            }
          />
        }
        actions={
          onOpenIoModal ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenIoModal('adaptive_ci', 'export')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#3D3830]/20 bg-[#FDFBF7] px-3 py-1.5 text-xs font-semibold text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Export</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenIoModal('adaptive_ci', 'import')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#3D3830]/20 bg-[#FDFBF7] px-3 py-1.5 text-xs font-semibold text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>Import</span>
              </button>
            </div>
          ) : undefined
        }
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {EXECUTION_PATHS.map((opt) => {
            const selected = vedicExecutionMode === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => onChangeMode(opt.value)}
                className={`rounded-2xl border p-4 text-left flex flex-col justify-between gap-2.5 transition-colors cursor-pointer ${
                  selected
                    ? 'border-[#2D6A4F]/50 bg-[#2D6A4F]/10 ring-1 ring-[#2D6A4F]/25'
                    : 'border-[#3D3830]/14 bg-[#FAF7F2] hover:border-[#3D3830]/28 hover:bg-[#F1ECE3]/70'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-sm font-bold text-[#3D3830]">{opt.title}</span>
                    {selected ? (
                      <CheckCircle2 className="h-4 w-4 text-[#2D6A4F] shrink-0" />
                    ) : (
                      <span className="h-4 w-4 rounded-full border border-[#3D3830]/30 shrink-0" />
                    )}
                  </div>
                  <p className="text-[11px] font-semibold text-[#5C5449]">{opt.tag}</p>
                  <p className="text-[11px] text-[#5C5449] leading-relaxed">{opt.summary}</p>
                </div>
                <span
                  className={`text-[10px] font-bold uppercase tracking-wide ${
                    selected ? 'text-[#2D6A4F]' : 'text-[#8B8275]'
                  }`}
                >
                  {selected ? 'Active Path' : 'Select Path'}
                </span>
              </button>
            );
          })}
        </div>
      </StudioSectionCard>

      {/* ACTIVE PATH CONFIGURATION */}
      {vedicExecutionMode === 'adaptive_ci' && (
        <>
          <StudioSectionCard
            title="Core Adaptive CI Assets"
            description="Principal shared prompt assets loaded on every Vedic Council consultation under Adaptive CI."
            badge={<ScopeBadge kind="vedic_mode" label="Active" />}
            actions={
              <button
                type="button"
                onClick={() => onNavigateTarget({ section: 'specialists' })}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#3D3830]/20 bg-[#FDFBF7] px-3 py-1.5 text-xs font-semibold text-[#3D3830] hover:bg-[#FAF7F2] cursor-pointer"
              >
                <span>Manage Specialists</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            }
          >
            {renderAdaptiveAssetsFields(false)}
          </StudioSectionCard>

          {/* Compact Collapsible Module Toggles */}
          <section className="rounded-2xl border border-[#3D3830]/15 bg-[#FDFBF7] overflow-hidden">
            <button
              type="button"
              onClick={() => setTogglesOpen((v) => !v)}
              className="w-full flex flex-wrap items-center justify-between gap-3 bg-[#E8E0D2] border-b border-[#3D3830]/12 px-5 py-3.5 text-left cursor-pointer"
            >
              <div className="flex items-center gap-2 min-w-0">
                {togglesOpen ? (
                  <ChevronDown className="h-4 w-4 text-[#5C5449]" />
                ) : (
                  <ChevronRight className="h-4 w-4 text-[#5C5449]" />
                )}
                <Sliders className="h-4 w-4 text-[#5C5449]" />
                <span className="text-sm font-bold text-[#3D3830]">
                  Optional Governance, Presentation &amp; Compatibility Toggles
                </span>
              </div>
              <span className="rounded-md border border-[#3D3830]/15 bg-[#FDFBF7] px-2 py-0.5 font-mono text-[10px] font-bold text-[#5C5449]">
                {activeTogglesCount} enabled
              </span>
            </button>

            {togglesOpen && (
              <div className="p-5 space-y-4">
                <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[#3D3830]/10 bg-[#EAE3D7]/65 p-1">
                  {TOGGLE_TABS.map((t) => {
                    const active = t.id === toggleTab;
                    const count = t.items.filter((i) => cfg.toggles[i.key]).length;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setToggleTab(t.id)}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#FDFBF7] text-[#3D3830] font-bold shadow-xs border border-[#3D3830]/12'
                            : 'text-[#5C5449] font-semibold hover:text-[#3D3830]'
                        }`}
                      >
                        <span>{t.label}</span>
                        <span className="font-mono text-[10px] text-[#8B8275]">
                          {count}/{t.items.length}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <p className="text-xs text-[#5C5449]">{activeToggleGroup.subtitle}</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {activeToggleGroup.items.map((item) => (
                    <TactileSwitchCard
                      key={item.key}
                      checked={Boolean(cfg.toggles[item.key])}
                      onChange={(next) => updateToggle(item.key, next)}
                      label={item.label}
                      description={item.desc}
                    />
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Collapsed Inactive Direct CI */}
          <section className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] overflow-hidden">
            <button
              type="button"
              onClick={() => setInactiveDirectOpen((v) => !v)}
              className="w-full flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-left hover:bg-[#F1ECE3]/80 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2 min-w-0">
                {inactiveDirectOpen ? (
                  <ChevronDown className="h-4 w-4 text-[#8B8275]" />
                ) : (
                  <ChevronRight className="h-4 w-4 text-[#8B8275]" />
                )}
                <span className="text-xs font-bold text-[#5C5449]">
                  Inactive Compatibility Settings (Direct CI — not used while Adaptive CI is active)
                </span>
              </div>
              <ScopeBadge kind="inherited" label="Inactive" />
            </button>
            {inactiveDirectOpen && (
              <div className="border-t border-[#3D3830]/10 p-5 bg-[#FDFBF7]">
                {renderDirectCiFields()}
              </div>
            )}
          </section>
        </>
      )}

      {vedicExecutionMode === 'direct_ci' && (
        <>
          <StudioSectionCard
            title="Active Direct CI Settings"
            description="Single-pass baseline control using a shared Master Prompt and selectable CI representation."
            badge={<ScopeBadge kind="vedic_mode" label="Active" />}
          >
            {renderDirectCiFields()}
          </StudioSectionCard>

          <section className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] overflow-hidden">
            <button
              type="button"
              onClick={() => setInactiveAciOpen((v) => !v)}
              className="w-full flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-left hover:bg-[#F1ECE3]/80 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2 min-w-0">
                {inactiveAciOpen ? (
                  <ChevronDown className="h-4 w-4 text-[#8B8275]" />
                ) : (
                  <ChevronRight className="h-4 w-4 text-[#8B8275]" />
                )}
                <span className="text-xs font-bold text-[#5C5449]">
                  Staging / Preview — Adaptive CI Assets (not active until switched to Adaptive CI)
                </span>
              </div>
              <ScopeBadge kind="inherited" label="Staging" />
            </button>
            {inactiveAciOpen && (
              <div className="border-t border-[#3D3830]/10 p-5 bg-[#FDFBF7]">
                {renderAdaptiveAssetsFields(true)}
              </div>
            )}
          </section>
        </>
      )}

      {vedicExecutionMode === 'legacy_o01_o12' && (
        <>
          <StudioSectionCard
            title="Orchestrated Legacy (O01–O12) Active"
            description="Vedic Council consultations currently use the multi-stage O01–O12 pipeline with per-guide system prompts and Engine contracts."
            badge={<ScopeBadge kind="legacy" label="Active" />}
            actions={
              <button
                type="button"
                onClick={() =>
                  onNavigateTarget({ section: 'engine_legacy', tab: 'legacy_vedic' })
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#3D3830]/20 bg-[#FDFBF7] px-3 py-1.5 text-xs font-semibold text-[#3D3830] hover:bg-[#FAF7F2] cursor-pointer"
              >
                <span>Open Legacy Vedic Prompts</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            }
          >
            <p className="text-xs text-[#5C5449] leading-relaxed">
              Per-guide System Prompts, Tier-1 laws, intent contracts, and canonical playbooks govern Vedic replies while Legacy O01–O12 is active. Adaptive CI and Direct CI settings remain safely staged below without affecting live traffic.
            </p>
          </StudioSectionCard>

          <section className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] overflow-hidden">
            <button
              type="button"
              onClick={() => setInactiveAciOpen((v) => !v)}
              className="w-full flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-left hover:bg-[#F1ECE3]/80 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2 min-w-0">
                {inactiveAciOpen ? (
                  <ChevronDown className="h-4 w-4 text-[#8B8275]" />
                ) : (
                  <ChevronRight className="h-4 w-4 text-[#8B8275]" />
                )}
                <span className="text-xs font-bold text-[#5C5449]">
                  Staging / Inactive — Adaptive CI &amp; Direct CI Settings
                </span>
              </div>
              <ScopeBadge kind="inherited" label="Staging" />
            </button>
            {inactiveAciOpen && (
              <div className="border-t border-[#3D3830]/10 p-5 space-y-5 bg-[#FDFBF7]">
                {renderAdaptiveAssetsFields(true)}
                <div className="pt-4 border-t border-[#3D3830]/10">{renderDirectCiFields()}</div>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
};

export default CoreExecutionPanel;
