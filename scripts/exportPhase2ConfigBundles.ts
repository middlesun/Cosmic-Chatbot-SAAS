import fs from 'node:fs';
import path from 'node:path';
import {
  DEFAULT_COMPANION_SPECIALIZATIONS,
  type GlobalCompanionIntelligenceBundle,
} from '../lib/companionV2Schema';
import {
  CORE_COUNCIL_CONSTITUTION,
  EXPERT_OPTIONS,
} from '../server/services/promptDefaults';
import {
  DEFAULT_COMPANION_ANALYSIS_INVESTIGATION_PROMPT,
  DEFAULT_COMPANION_ANALYSIS_MEMORY_EXTRACTION_PROMPT,
  DEFAULT_COMPANION_ANALYSIS_REFINE_PROMPT,
  DEFAULT_COMPANION_ANALYSIS_TASK_FRAME_PROMPT,
  DEFAULT_COMPANION_ARCHETYPES,
  DEFAULT_COMPANION_BOND_EXTRACTOR_PROMPT,
  DEFAULT_COMPANION_CHART_PRESENCE_PROMPT,
  DEFAULT_COMPANION_CONSTITUTION,
  DEFAULT_COMPANION_EMPATHY_FIRST_GUARDRAIL,
  DEFAULT_COMPANION_GROUP_CONFIGS,
  DEFAULT_COMPANION_LISTEN_ONLY_GUARDRAIL,
  DEFAULT_COMPANION_MATCHER_INSTRUCTIONS,
  DEFAULT_COMPANION_NEUTRAL_VERIFICATION_PROMPT,
  DEFAULT_COMPANION_REALISM_BASELINE,
  DEFAULT_COMPANION_RETURN_GREETING_PROMPT,
  DEFAULT_COMPANION_SKILL_RULES,
  DEFAULT_FLUENCY_INSTRUCTIONS,
  DEFAULT_FORMAT_CONTRACTS,
  DEFAULT_INTENT_OUTPUT_CONTRACTS,
  DEFAULT_SHORT_REPLY_BREAKDOWN_WRAPPER,
  DEFAULT_VEDIC_ANTI_CLICHE_RULES,
  DEFAULT_VEDIC_TIER1_REASONING_LAWS,
  DEFAULT_VEDIC_TURN_MODIFIER_PROMPT,
  type GuideSlug,
} from '../server/services/enginePromptDefaults';
import {
  DEFAULT_CONVERSATIONAL_RULES,
  buildDefaultModularRulesForGuide,
} from '../server/services/platformSettings';
import { DEFAULT_COMPANION_ANALYSIS_RESPONSE_STRATEGY_PROMPT } from '../server/services/orchestration/expression';
import { resolveCouncilMethodologyProfile } from '../server/services/orchestration/archetypes';
import { DEFAULT_COMPANION_PRESETS } from '../server/services/companionPresets';
import { ensureCompanionV2Initialized } from '../server/services/companionV2Mapper';
import {
  buildCompanionSnapshot,
  getBlankV2Templates,
} from '../server/services/companionV2Service';

const EXPORT_DIR = path.resolve(process.cwd(), 'docs/phase2-exports');

function writeJson(filename: string, data: unknown): void {
  fs.mkdirSync(EXPORT_DIR, { recursive: true });
  const outPath = path.join(EXPORT_DIR, filename);
  fs.writeFileSync(outPath, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
  console.log(`Generated ${path.relative(process.cwd(), outPath)}`);
}

async function main() {
  const exportedAt = new Date().toISOString();

  // A. Complete Flagship Vedic Council Configuration (canonical v1 bundle + reference methodology policies)
  const vedicGuideSlugs: GuideSlug[] = [
    'vedic_astrologer',
    'parashari',
    'kp_precision',
    'jaimini',
    'western_astrologer',
    'hellenistic_astrologer',
    'learn_astrology',
  ];

  const perGuideRules: Record<string, { displayName: string; modular_rules: ReturnType<typeof buildDefaultModularRulesForGuide> }> = {};
  for (const g of vedicGuideSlugs) {
    const seed = EXPERT_OPTIONS.find((e) => e.slug === g);
    perGuideRules[g] = {
      displayName: seed?.display_name || g,
      modular_rules: buildDefaultModularRulesForGuide(g, DEFAULT_CONVERSATIONAL_RULES),
    };
  }

  const guideSystemPrompts: Record<
    string,
    { displayName: string; subtitle: string; prompt_body: string }
  > = {};
  for (const slug of ['vedic_astrologer', 'parashari', 'kp_precision', 'jaimini']) {
    const opt = EXPERT_OPTIONS.find((e) => e.slug === slug);
    if (opt) {
      guideSystemPrompts[slug] = {
        displayName: opt.display_name,
        subtitle: opt.subtitle,
        prompt_body: opt.prompt_body,
      };
    }
  }

  const flagshipVedicBundle = {
    schema: 'cosmic_council.chatbot_engine_bundle.v1',
    exportedAt,
    scope: 'flagship_vedic_council',
    notes:
      'Canonical non-secret Flagship Vedic Council & Focused Lens defaults. Importable into Admin -> Chatbot Control -> Import Config (uses code defaults cleanly; live Admin DB overrides remain untouched until explicitly imported).',
    enginePrompts: {
      overrides: {},
      defaults: {
        core_council_constitution: CORE_COUNCIL_CONSTITUTION,
        vedic_tier1_reasoning_laws: DEFAULT_VEDIC_TIER1_REASONING_LAWS,
        vedic_anti_cliche_rules: DEFAULT_VEDIC_ANTI_CLICHE_RULES,
        vedic_turn_modifier_prompt: DEFAULT_VEDIC_TURN_MODIFIER_PROMPT,
        short_reply_breakdown_wrapper: DEFAULT_SHORT_REPLY_BREAKDOWN_WRAPPER,
        intent_output_contracts: DEFAULT_INTENT_OUTPUT_CONTRACTS,
        fluency_instructions: DEFAULT_FLUENCY_INSTRUCTIONS,
        format_contracts: DEFAULT_FORMAT_CONTRACTS,
      },
    },
    rules: {
      global_conversational_rules: DEFAULT_CONVERSATIONAL_RULES,
      per_guide: perGuideRules,
    },
    councilPromptsReference: {
      guideSystemPrompts,
      methodologyProfiles: {
        vedic_astrologer: resolveCouncilMethodologyProfile('vedic_astrologer'),
        parashari: resolveCouncilMethodologyProfile('parashari'),
        kp_precision: resolveCouncilMethodologyProfile('kp_precision'),
        jaimini: resolveCouncilMethodologyProfile('jaimini'),
      },
      orchestrationPolicySummary: {
        runtime: 'O01-O12 Shared Adaptive Orchestration Runtime',
        analyticalFoundation: 'K01-K10 / Q01-Q08 / T01-T08 / AT01-AT08',
        legacySutraExecution: false,
        defaultExecutionMode: 'adaptive_multipass',
        deepAuditExecutionMode: 'comprehensive',
        defaultMaxDepth: 'D4',
        verifyContradictions: true,
        temperature: 0.45,
      },
    },
  };
  writeJson('A-flagship-vedic-council-config.json', flagshipVedicBundle);

  // B. Representative Vedic Astrologer Companion V2 Config (`dev`)
  const devPreset = DEFAULT_COMPANION_PRESETS.find((p) => p.slug === 'dev');
  if (!devPreset) {
    throw new Error('Could not find canonical Vedic companion preset "dev".');
  }
  const devInitialized = {
    ...devPreset,
    personality_v2_json: ensureCompanionV2Initialized(devPreset),
  };
  const devBundle = {
    bundle_type: 'cosmic_council_companion_v2',
    schema_version: 2,
    exported_at: exportedAt,
    companion: {
      ...buildCompanionSnapshot(devInitialized),
      published_version: 1,
      export_stage: 'published',
    },
  };
  writeJson('B-representative-vedic-astrologer-dev.v2.json', devBundle);

  // C. Shared Global Companion Intelligence Config (V2)
  const sharedGlobalCompanionConfig: GlobalCompanionIntelligenceBundle = {
    bundle_type: 'cosmic_council_companion_global_v2',
    schema_version: 2,
    exported_at: exportedAt,
    companion_constitution: DEFAULT_COMPANION_CONSTITUTION,
    companion_realism_baseline: DEFAULT_COMPANION_REALISM_BASELINE,
    companion_listen_only_guardrail: DEFAULT_COMPANION_LISTEN_ONLY_GUARDRAIL,
    companion_empathy_first_guardrail: DEFAULT_COMPANION_EMPATHY_FIRST_GUARDRAIL,
    companion_chart_presence_prompt: DEFAULT_COMPANION_CHART_PRESENCE_PROMPT,
    companion_return_greeting_prompt: DEFAULT_COMPANION_RETURN_GREETING_PROMPT,
    companion_bond_extractor_prompt: DEFAULT_COMPANION_BOND_EXTRACTOR_PROMPT,
    companion_matcher_instructions: DEFAULT_COMPANION_MATCHER_INSTRUCTIONS,
    companion_neutral_verification_prompt: DEFAULT_COMPANION_NEUTRAL_VERIFICATION_PROMPT,
    companion_analysis_task_frame_prompt: DEFAULT_COMPANION_ANALYSIS_TASK_FRAME_PROMPT,
    companion_analysis_investigation_prompt: DEFAULT_COMPANION_ANALYSIS_INVESTIGATION_PROMPT,
    companion_analysis_refine_prompt: DEFAULT_COMPANION_ANALYSIS_REFINE_PROMPT,
    companion_analysis_response_strategy_prompt: DEFAULT_COMPANION_ANALYSIS_RESPONSE_STRATEGY_PROMPT,
    companion_analysis_memory_extraction_prompt: DEFAULT_COMPANION_ANALYSIS_MEMORY_EXTRACTION_PROMPT,
    companion_skill_rules: { ...DEFAULT_COMPANION_SKILL_RULES },
    companion_group_configs: {
      spiritual_guides: {
        ...DEFAULT_COMPANION_GROUP_CONFIGS.spiritual_guides,
        default_chart_access: { ...DEFAULT_COMPANION_GROUP_CONFIGS.spiritual_guides.default_chart_access },
      },
      everyday_companions: {
        ...DEFAULT_COMPANION_GROUP_CONFIGS.everyday_companions,
        default_chart_access: { ...DEFAULT_COMPANION_GROUP_CONFIGS.everyday_companions.default_chart_access },
      },
      life_companions: {
        ...DEFAULT_COMPANION_GROUP_CONFIGS.life_companions,
        default_chart_access: { ...DEFAULT_COMPANION_GROUP_CONFIGS.life_companions.default_chart_access },
      },
    },
    companion_archetypes: DEFAULT_COMPANION_ARCHETYPES,
    companion_specializations: DEFAULT_COMPANION_SPECIALIZATIONS,
  };
  writeJson('C-shared-global-companion-config.v2.json', sharedGlobalCompanionConfig);

  // D. Reusable Templates (Single Companion V2, Global Companion V2, and Chatbot Engine Import v1)
  const templates = getBlankV2Templates();
  writeJson('D-template-blank-companion.v2.json', templates.companionTemplate);
  writeJson('D-template-blank-global-companion.v2.json', templates.globalConfigTemplate);

  const councilImportTemplate = {
    schema: 'cosmic_council.chatbot_engine_bundle.v1',
    exportedAt,
    scope: 'engine',
    enginePrompts: {
      overrides: {
        core_council_constitution: CORE_COUNCIL_CONSTITUTION,
        vedic_tier1_reasoning_laws: DEFAULT_VEDIC_TIER1_REASONING_LAWS,
        vedic_anti_cliche_rules: DEFAULT_VEDIC_ANTI_CLICHE_RULES,
        vedic_turn_modifier_prompt: DEFAULT_VEDIC_TURN_MODIFIER_PROMPT,
      },
    },
    rules: {
      global_conversational_rules: DEFAULT_CONVERSATIONAL_RULES,
      per_guide: {
        vedic_astrologer: perGuideRules.vedic_astrologer,
      },
    },
  };
  writeJson('D-template-council-engine-import.v1.json', councilImportTemplate);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
