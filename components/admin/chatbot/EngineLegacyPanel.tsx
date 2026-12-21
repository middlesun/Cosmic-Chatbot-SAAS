import React, { useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  ChevronDown,
  ChevronRight,
  Compass,
  Download,
  Globe,
  Layers,
  RotateCcw,
  Save,
  ShieldCheck,
  Upload,
  Users,
} from 'lucide-react';
import {
  approxTokens,
  type CompanionArchetypeState,
  type EnginePromptBundle,
  type EnginePromptOverridesState,
} from './chatbotControlTypes';
import {
  ScopeBadge,
  StudioSectionCard,
  StudioSubTabStrip,
} from './ChatbotUiPrimitives';
import {
  ENGINE_LEGACY_SUB_TABS,
  type EngineLegacySubTab,
} from './chatbotStudioTypes';

type ScalarEngineKey = Exclude<
  keyof EnginePromptBundle,
  | 'intent_output_contracts'
  | 'fluency_instructions'
  | 'format_contracts'
  | 'deep_audit_lenses'
  | 'western_intent_output_contracts'
  | 'western_fluency_instructions'
  | 'western_format_contracts'
  | 'western_deep_audit_lenses'
  | 'companion_archetypes'
>;

type NestedMapEngineKey =
  | 'intent_output_contracts'
  | 'fluency_instructions'
  | 'format_contracts'
  | 'deep_audit_lenses'
  | 'western_intent_output_contracts'
  | 'western_fluency_instructions'
  | 'western_format_contracts'
  | 'western_deep_audit_lenses';

interface ScalarFieldMeta {
  key: ScalarEngineKey;
  title: string;
  subtitle: string;
  rows: number;
  pathTag?: string;
}

const ACTIVE_SHARED_FIELDS: ScalarFieldMeta[] = [
  {
    key: 'core_council_constitution',
    title: 'Core Council Constitution',
    subtitle: 'Ephemeris grounding, calm strategic counsel, and strict anti-extraction security directives.',
    rows: 6,
    pathTag: 'Legacy O01–O12 · Direct/Western Fallback',
  },
  {
    key: 'short_reply_breakdown_wrapper',
    title: 'Short-Reply Technical Breakdown Wrapper',
    subtitle: 'Controls the concise plain-English reply + hidden <<<TECH_BREAKDOWN>>> block when Short Reply is active.',
    rows: 6,
    pathTag: 'Adaptive CI (Optional Toggle) · Direct CI · Legacy',
  },
  {
    key: 'timing_widget_placement_wrapper',
    title: 'Timing Progress Widget Placement Wrapper',
    subtitle: 'Controls inline placement rules for server-verified [[TIMING_BAR:...]] progress bars.',
    rows: 6,
    pathTag: 'Adaptive CI (Optional Toggle) · Direct CI · Legacy',
  },
  {
    key: 'profile_memory_extractor_prompt',
    title: 'Living Profile & Psychological Memory Extractor',
    subtitle: 'Extracts workplace, children, desires, dreams, problems & milestones from every conversation with source citations.',
    rows: 8,
    pathTag: 'Shared: Council + Companions',
  },
];

const LEGACY_VEDIC_FIELDS: ScalarFieldMeta[] = [
  {
    key: 'vedic_tier1_reasoning_laws',
    title: 'Tier-1 Adjudication Laws',
    subtitle: '8-Tier Judgment Scale, Independent Evidence rule, Command Hierarchy, Operational Yoga/Dosha state & Layer-7 Falsification.',
    rows: 8,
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
    rows: 8,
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
    rows: 7,
  },
];

const LEGACY_VEDIC_GROUPS: Array<{
  key: NestedMapEngineKey;
  title: string;
  subtitle: string;
}> = [
  {
    key: 'intent_output_contracts',
    title: '5 Intent Output Contracts',
    subtitle: 'CONVERSATIONAL, SOFT_HORIZON, HARD_DECISION, TIMING, and PEER_AUDIT structural contracts.',
  },
  {
    key: 'fluency_instructions',
    title: '6 Fluency Ladder Instructions',
    subtitle: 'Simple/Detailed x Beginner/Guided Bridge/Practitioner calibration directives.',
  },
  {
    key: 'format_contracts',
    title: '3 Response Format Contracts',
    subtitle: 'dual_view, short, and detailed Observatory cards/tables formatting.',
  },
  {
    key: 'deep_audit_lenses',
    title: '4 Deep Council Audit Lenses',
    subtitle: 'parashari_divisional, kp_nadi, multi_clock_timing, and contrarian_auditor personas.',
  },
];

const WESTERN_SCALAR_FIELDS: ScalarFieldMeta[] = [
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
    rows: 8,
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

const WESTERN_GROUPS: Array<{
  key: NestedMapEngineKey;
  title: string;
  subtitle: string;
}> = [
  {
    key: 'western_intent_output_contracts',
    title: '5 Western Intent Output Contracts',
    subtitle: 'CONVERSATIONAL, SOFT_HORIZON, HARD_DECISION, TIMING, and PEER_AUDIT structural contracts for Western readings.',
  },
  {
    key: 'western_fluency_instructions',
    title: '6 Western Fluency Ladder Instructions',
    subtitle: 'Simple/Detailed x Beginner/Guided Bridge/Practitioner calibration directives for Tropical astrology.',
  },
  {
    key: 'western_format_contracts',
    title: '3 Western Response Format Contracts',
    subtitle: 'dual_view, short, and detailed Western Observatory cards/tables formatting.',
  },
  {
    key: 'western_deep_audit_lenses',
    title: '4 Western Deep Audit Lenses',
    subtitle: 'hellenistic_sect_dignity, modern_psychological_aspects, multi_clock_western_timing, and contrarian_auditor personas.',
  },
];

const COMPANION_CLARITY_FIELDS: ScalarFieldMeta[] = [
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
    rows: 7,
  },
  {
    key: 'companion_bond_extractor_prompt',
    title: 'Companion Bond & Inside-Reference Extractor',
    subtitle: 'Background template updating per-companion shared summary, user slang cues, tone preferences & inside references.',
    rows: 8,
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

export interface EngineLegacyPanelProps {
  activeSubTab: EngineLegacySubTab;
  engineDefaults: EnginePromptBundle;
  engineOverrides: EnginePromptOverridesState;
  savingEngine: boolean;
  onSelectSubTab: (tab: EngineLegacySubTab) => void;
  onChangeEngineOverrides: (
    updater: (prev: EnginePromptOverridesState) => EnginePromptOverridesState
  ) => void;
  onSaveEnginePromptsOnly: () => void;
  onResetEngineKey: (key: string, subKey?: string) => void;
  onOpenIoModal: (scope: 'engine' | 'birth_chart', focus: 'export' | 'import') => void;
  onOpenPromptLibrary: (slug: string) => void;
  onNavigateAdminSection?: (path: string) => void;
}

export const EngineLegacyPanel: React.FC<EngineLegacyPanelProps> = ({
  activeSubTab,
  engineDefaults,
  engineOverrides,
  savingEngine,
  onSelectSubTab,
  onChangeEngineOverrides,
  onSaveEnginePromptsOnly,
  onResetEngineKey,
  onOpenIoModal,
  onOpenPromptLibrary,
  onNavigateAdminSection,
}) => {
  const [expandedKeys, setExpandedKeys] = useState<Record<string, boolean>>({
    core_council_constitution: true,
    western_core_council_constitution: true,
  });

  const toggleExpand = (key: string) => {
    setExpandedKeys((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const renderScalarCard = (field: ScalarFieldMeta) => {
    const overrideVal = engineOverrides[field.key];
    const defaultVal = engineDefaults[field.key] || '';
    const isCustomized = Boolean(
      typeof overrideVal === 'string' &&
        overrideVal.trim() &&
        overrideVal.trim() !== defaultVal.trim()
    );
    const currentVal = overrideVal ?? defaultVal;
    const isOpen = Boolean(expandedKeys[field.key]);

    return (
      <div
        key={field.key}
        className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] overflow-hidden"
      >
        <div
          onClick={() => toggleExpand(field.key)}
          className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 cursor-pointer hover:bg-[#F1ECE3]/65 transition-colors"
        >
          <div className="flex items-center gap-2 min-w-0 flex-1">
            {isOpen ? (
              <ChevronDown className="h-4 w-4 text-[#5C5449] shrink-0" />
            ) : (
              <ChevronRight className="h-4 w-4 text-[#5C5449] shrink-0" />
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-bold text-[#3D3830]">{field.title}</span>
                <ScopeBadge
                  kind={isCustomized ? 'vedic_mode' : 'inherited'}
                  label={isCustomized ? 'Customized' : 'Code Default'}
                />
                {field.pathTag && (
                  <span className="rounded-md border border-[#3D3830]/12 bg-[#FDFBF7] px-2 py-0.5 text-[10px] font-semibold text-[#5C5449]">
                    {field.pathTag}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-[#8B8275] truncate mt-0.5">{field.subtitle}</p>
            </div>
          </div>
          <span className="font-mono text-[11px] tabular-nums text-[#8B8275] shrink-0">
            {currentVal.length} chars · ~{approxTokens(currentVal)} tokens
          </span>
        </div>

        {isOpen && (
          <div className="px-4 pb-4 pt-3 border-t border-[#3D3830]/10 space-y-2.5 bg-[#FDFBF7]">
            <textarea
              rows={field.rows}
              value={currentVal}
              onChange={(e) =>
                onChangeEngineOverrides((prev) => ({
                  ...prev,
                  [field.key]: e.target.value,
                }))
              }
              className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] p-3.5 font-mono text-xs leading-relaxed text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none resize-y"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[11px] text-[#8B8275]">key: {field.key}</span>
              <button
                type="button"
                disabled={savingEngine || !isCustomized}
                onClick={() => onResetEngineKey(field.key)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-1 text-[11px] font-semibold text-[#5C5449] hover:text-[#3D3830] disabled:opacity-40 cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Reset to Code Default</span>
              </button>
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderNestedGroupCard = (group: {
    key: NestedMapEngineKey;
    title: string;
    subtitle: string;
  }) => {
    const defaultsMap = engineDefaults[group.key] || {};
    const overridesMap = engineOverrides[group.key] || {};
    const subKeys = Object.keys(defaultsMap);
    const customCount = subKeys.filter(
      (sk) => overridesMap[sk] && overridesMap[sk].trim() !== defaultsMap[sk].trim()
    ).length;
    const isOpen = Boolean(expandedKeys[group.key]);

    return (
      <div
        key={group.key}
        className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] overflow-hidden"
      >
        <div
          onClick={() => toggleExpand(group.key)}
          className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 cursor-pointer hover:bg-[#F1ECE3]/65 transition-colors"
        >
          <div className="flex items-center gap-2 min-w-0 flex-1">
            {isOpen ? (
              <ChevronDown className="h-4 w-4 text-[#5C5449] shrink-0" />
            ) : (
              <ChevronRight className="h-4 w-4 text-[#5C5449] shrink-0" />
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-bold text-[#3D3830]">{group.title}</span>
                <ScopeBadge
                  kind={customCount > 0 ? 'vedic_mode' : 'inherited'}
                  label={customCount > 0 ? `${customCount} Customized` : 'Code Default'}
                />
              </div>
              <p className="text-[11px] text-[#8B8275] truncate mt-0.5">{group.subtitle}</p>
            </div>
          </div>
          <span className="font-mono text-[11px] tabular-nums text-[#8B8275] shrink-0">
            {subKeys.length} blocks
          </span>
        </div>

        {isOpen && (
          <div className="px-4 pb-4 pt-3 border-t border-[#3D3830]/10 space-y-4 bg-[#FDFBF7]">
            {subKeys.map((sk) => {
              const val = overridesMap[sk] ?? defaultsMap[sk];
              const skCustom = Boolean(
                overridesMap[sk] && overridesMap[sk].trim() !== defaultsMap[sk].trim()
              );
              return (
                <div key={sk} className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[#3D3830]">{sk}</span>
                      <ScopeBadge
                        kind={skCustom ? 'vedic_mode' : 'inherited'}
                        label={skCustom ? 'Customized' : 'Code Default'}
                      />
                    </div>
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-[11px] tabular-nums text-[#8B8275]">
                        {val.length} chars · ~{approxTokens(val)} tokens
                      </span>
                      {skCustom && (
                        <button
                          type="button"
                          disabled={savingEngine}
                          onClick={() => onResetEngineKey(group.key, sk)}
                          className="text-[11px] font-semibold text-[#7A3E36] hover:underline cursor-pointer"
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
                      onChangeEngineOverrides((prev) => ({
                        ...prev,
                        [group.key]: {
                          ...(prev[group.key] || {}),
                          [sk]: e.target.value,
                        },
                      }))
                    }
                    className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] p-3 font-mono text-xs leading-relaxed text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none resize-y"
                  />
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  const archetypesList: CompanionArchetypeState[] =
    engineOverrides.companion_archetypes && engineOverrides.companion_archetypes.length > 0
      ? engineOverrides.companion_archetypes
      : engineDefaults.companion_archetypes || [];

  const archetypesCustomized = Boolean(
    engineOverrides.companion_archetypes && engineOverrides.companion_archetypes.length > 0
  );

  const headerActions = (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={() => onOpenIoModal(activeSubTab === 'birth_chart' ? 'birth_chart' : 'engine', 'export')}
        className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/18 bg-[#FDFBF7] px-3 py-1.5 text-xs font-semibold text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer"
      >
        <Download className="h-3.5 w-3.5" />
        <span>Export JSON</span>
      </button>
      <button
        type="button"
        onClick={() => onOpenIoModal(activeSubTab === 'birth_chart' ? 'birth_chart' : 'engine', 'import')}
        className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/18 bg-[#FDFBF7] px-3 py-1.5 text-xs font-semibold text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer"
      >
        <Upload className="h-3.5 w-3.5" />
        <span>Import JSON</span>
      </button>
      {activeSubTab !== 'birth_chart' && (
        <>
          <button
            type="button"
            disabled={savingEngine}
            onClick={() => onResetEngineKey('all')}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/18 bg-[#FDFBF7] px-3 py-1.5 text-xs font-semibold text-[#7A3E36] hover:bg-[#7A3E36]/8 disabled:opacity-50 transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset All Engine Defaults</span>
          </button>
          <button
            type="button"
            disabled={savingEngine}
            onClick={onSaveEnginePromptsOnly}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-3.5 py-1.5 text-xs font-semibold text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-50 transition-colors cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" />
            <span>{savingEngine ? 'Saving...' : 'Save Engine Prompts'}</span>
          </button>
        </>
      )}
    </div>
  );

  return (
    <div className="space-y-4">
      <StudioSubTabStrip
        items={ENGINE_LEGACY_SUB_TABS.map((t) => ({
          ...t,
          icon:
            t.key === 'active_shared'
              ? ShieldCheck
              : t.key === 'legacy_vedic'
                ? Layers
                : t.key === 'western_hellenistic'
                  ? Globe
                  : t.key === 'companion_clarity'
                    ? Users
                    : Compass,
        }))}
        activeKey={activeSubTab}
        onSelect={onSelectSubTab}
      />

      {activeSubTab === 'active_shared' && (
        <StudioSectionCard
          title="Active Shared Engine Directives & Wrappers"
          description="Shared safety, formatting wrapper, and longitudinal memory prompts. Each card indicates which execution paths consume it."
          icon={ShieldCheck}
          badge={<ScopeBadge kind="global" />}
          actions={headerActions}
        >
          <div className="rounded-2xl border border-[#B8965A]/40 bg-[#B8965A]/10 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#3D3830]">
                Canonical Master Prompts, Cartridges &amp; Output Formats
              </p>
              <p className="text-[11px] text-[#5C5449] mt-0.5">
                Standalone <span className="font-mono">master_prompts</span>,{' '}
                <span className="font-mono">aci_*</span> specialist cartridges, and{' '}
                <span className="font-mono">aci_format_*</span> outputs are managed in{' '}
                <strong>Prompt Library</strong>.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenPromptLibrary('aci_master')}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-3.5 py-1.5 text-xs font-semibold text-[#FAF7F2] hover:bg-[#38342E] cursor-pointer shrink-0"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>Open Prompt Library</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="space-y-2.5">{ACTIVE_SHARED_FIELDS.map(renderScalarCard)}</div>
        </StudioSectionCard>
      )}

      {activeSubTab === 'legacy_vedic' && (
        <StudioSectionCard
          title="Legacy Vedic Engine (O01–O12)"
          description="Tier-1 laws, anti-cliché rules, Stage 1 router, Deep Audit mandate, contracts, fluency ladder, and lenses used only when Orchestrated Legacy (O01–O12) is active."
          icon={Layers}
          badge={<ScopeBadge kind="legacy" label="Legacy Path" />}
          actions={headerActions}
        >
          <div className="space-y-2.5">
            {LEGACY_VEDIC_FIELDS.map(renderScalarCard)}
            {LEGACY_VEDIC_GROUPS.map(renderNestedGroupCard)}
          </div>
        </StudioSectionCard>
      )}

      {activeSubTab === 'western_hellenistic' && (
        <StudioSectionCard
          title="Western Tropical & Hellenistic Engine"
          description="Strictly isolated Tropical Placidus laws, guardrails, turn modifier, output contracts, fluency instructions, formats, and Deep Audit lenses."
          icon={Globe}
          badge={<ScopeBadge kind="global" label="Western Tropical" />}
          actions={headerActions}
        >
          <div className="space-y-2.5">
            {WESTERN_SCALAR_FIELDS.map(renderScalarCard)}
            {WESTERN_GROUPS.map(renderNestedGroupCard)}
          </div>
        </StudioSectionCard>
      )}

      {activeSubTab === 'companion_clarity' && (
        <StudioSectionCard
          title="Companion & Clarity Engine Prompts"
          description="Shared Companion constitutions, realism baseline, extractors, 6 intake archetype cards, and the off-record Clarity helper prompt."
          icon={Users}
          badge={<ScopeBadge kind="global" />}
          actions={headerActions}
        >
          {onNavigateAdminSection && (
            <div className="rounded-2xl border border-[#3D3830]/14 bg-[#FAF7F2] p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#3D3830]">
                  Individual Companions Live in Companions Authoring Studio
                </p>
                <p className="text-[11px] text-[#5C5449] mt-0.5">
                  Preset personas, portraits, layered Hard/Soft rules, taxonomy, and the Companions Testing Studio are managed under <strong>Companions</strong>.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigateAdminSection('/app/admin/companions')}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-3.5 py-1.5 text-xs font-semibold text-[#FAF7F2] hover:bg-[#38342E] cursor-pointer shrink-0"
              >
                <Users className="h-3.5 w-3.5" />
                <span>Open Companions Authoring Studio</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          <div className="space-y-2.5">
            {COMPANION_CLARITY_FIELDS.map(renderScalarCard)}
          </div>

          <div className="pt-4 border-t border-[#3D3830]/10 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <p className="text-xs font-bold text-[#3D3830]">
                  Companion Archetype Cards &amp; Intake Questions (companion_archetypes)
                </p>
                <ScopeBadge
                  kind={archetypesCustomized ? 'vedic_mode' : 'inherited'}
                  label={archetypesCustomized ? 'Customized' : 'Code Default'}
                />
              </div>
              {archetypesCustomized && (
                <button
                  type="button"
                  disabled={savingEngine}
                  onClick={() => onResetEngineKey('companion_archetypes')}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#7A3E36] hover:underline cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Reset Archetypes</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              {archetypesList.map((arch, aIdx) => (
                <div
                  key={arch.slug}
                  className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-3.5 space-y-2"
                >
                  <span className="font-mono text-[10px] font-bold text-[#8B8275]">
                    {arch.slug}
                  </span>
                  <input
                    type="text"
                    value={arch.label}
                    onChange={(e) => {
                      const next = archetypesList.map((item, i) =>
                        i === aIdx ? { ...item, label: e.target.value } : item
                      );
                      onChangeEngineOverrides((prev) => ({
                        ...prev,
                        companion_archetypes: next,
                      }));
                    }}
                    placeholder="Label"
                    className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-xs font-semibold text-[#3D3830] focus:border-[#3D3830]/35 focus:outline-none"
                  />
                  <textarea
                    rows={2}
                    value={arch.shortDesc}
                    onChange={(e) => {
                      const next = archetypesList.map((item, i) =>
                        i === aIdx ? { ...item, shortDesc: e.target.value } : item
                      );
                      onChangeEngineOverrides((prev) => ({
                        ...prev,
                        companion_archetypes: next,
                      }));
                    }}
                    placeholder="Card summary"
                    className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-xs text-[#5C5449] focus:border-[#3D3830]/35 focus:outline-none resize-none"
                  />
                  <input
                    type="text"
                    value={arch.questionOne}
                    onChange={(e) => {
                      const next = archetypesList.map((item, i) =>
                        i === aIdx ? { ...item, questionOne: e.target.value } : item
                      );
                      onChangeEngineOverrides((prev) => ({
                        ...prev,
                        companion_archetypes: next,
                      }));
                    }}
                    placeholder="Question 1"
                    className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-[11px] text-[#5C5449] focus:border-[#3D3830]/35 focus:outline-none"
                  />
                  {!arch.isSpiritual && (
                    <input
                      type="text"
                      value={arch.questionTwo}
                      onChange={(e) => {
                        const next = archetypesList.map((item, i) =>
                          i === aIdx ? { ...item, questionTwo: e.target.value } : item
                        );
                        onChangeEngineOverrides((prev) => ({
                          ...prev,
                          companion_archetypes: next,
                        }));
                      }}
                      placeholder="Question 2"
                      className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-[11px] text-[#5C5449] focus:border-[#3D3830]/35 focus:outline-none"
                    />
                  )}
                </div>
              ))}
            </div>
          </div>
        </StudioSectionCard>
      )}

      {activeSubTab === 'birth_chart' && (
        <StudioSectionCard
          title="Birth Chart Engine (Canonical Home)"
          description="The duplicate embedded compiler has been removed from Chatbot Studio so there is a single source of truth."
          icon={Compass}
          badge={<ScopeBadge kind="fixed_runtime" label="Canonical Link" />}
          actions={headerActions}
        >
          <div className="rounded-2xl border border-[#3D3830]/14 bg-[#FAF7F2] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5 min-w-0">
              <h4 className="text-sm font-bold text-[#3D3830]">
                Manage AstrologyAPI Parameters &amp; Natal Narrative Kernel
              </h4>
              <p className="text-xs text-[#5C5449] leading-relaxed max-w-2xl">
                Edit AstrologyAPI calculation settings, Layer B Natal Narrative Kernel system &amp;
                user prompts, model overrides, and compiler diagnostics inside the dedicated{' '}
                <strong>Birth Chart Engine</strong> section. You can still Export or Import{' '}
                <span className="font-mono">birth_chart</span> JSON bundles from the buttons above.
              </p>
            </div>

            {onNavigateAdminSection && (
              <button
                type="button"
                onClick={() => onNavigateAdminSection('/app/admin/birth-chart')}
                className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#4A453D] px-5 py-2.5 text-xs font-bold text-[#FAF7F2] hover:bg-[#38342E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Open Birth Chart Engine</span>
                <ArrowUpRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </StudioSectionCard>
      )}
    </div>
  );
};

export default EngineLegacyPanel;
