/**
 * CosmicCouncil — Complete Read-Only Audit & Lossless Chatbot Configuration Exporter
 *
 * ZERO mutations to any application source, prompt, config, schema, or database.
 * Writes ONLY under `scripts/experiments/output/audit_bundle/`.
 * NEVER reads or exports API keys, credentials, tokens, or customer data.
 */

import fs from 'node:fs';
import path from 'node:path';

import * as epd from '../../server/services/enginePromptDefaults';
import * as pd from '../../server/services/promptDefaults';
import * as ps from '../../server/services/platformSettings';
import * as cp from '../../server/services/companionPresets';
import * as fcs from '../../server/services/formulaCartridgesSeed';
import * as wfs from '../../server/services/westernFormulaSeed';
import * as cplay from '../../server/services/canonicalPlaybooks';
import * as oFrame from '../../server/services/orchestration/framing';
import * as oInv from '../../server/services/orchestration/investigation';
import * as oAdj from '../../server/services/orchestration/adjudication';
import * as oExpr from '../../server/services/orchestration/expression';
import * as oMem from '../../server/services/orchestration/memory';
import * as c2s from '../../lib/companionV2Schema';
import {
  DEFAULT_OPENROUTER_MODEL,
  RETIRED_OPENROUTER_MODEL_IDS,
} from '../../lib/modelDefaults';
import {
  PROMPT_EXTRACTION_REFUSAL,
  DUPLICATE_CHART_NETWORK_ERROR,
} from '../../server/services/abuseGuard';
import { INTENT_LENSES_CATALOG, K08_TO_TIME_TRACKER_DOMAIN, TIME_TRACKER_TO_K08_DOMAIN } from '../../server/services/timeTracker/intentLensesCatalog';
import { buildDeepAuditLensPrompts } from '../../server/services/deepCouncilAudit';
import { USE_DECOUPLED_STAGE4_SUGGESTIONS } from '../../server/services/vedicAstrologerEngine';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'scripts/experiments/output/audit_bundle');
const DATA_DIR = path.join(OUT_DIR, 'data');
const ASSEMBLIES_DIR = path.join(OUT_DIR, 'chatbot_runtime_assemblies');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(ASSEMBLIES_DIR, { recursive: true });

// ---------- Helpers ----------
function measureText(text: string) {
  const bytes = Buffer.byteLength(text, 'utf8');
  const chars = text.length;
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const lines = text.split('\n').length;
  return {
    lines,
    words,
    chars,
    bytes,
    // No local BPE tokenizer package is installed in package.json — transparent ratio estimates only
    est_tokens_chars_div_4: Math.round(chars / 4),
    est_tokens_bytes_div_3_5: Math.round(bytes / 3.5),
    est_tokens_words_x_1_35: Math.round(words * 1.35),
  };
}

function scrubSecrets(obj: unknown): unknown {
  if (Array.isArray(obj)) return obj.map(scrubSecrets);
  if (obj && typeof obj === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
      if (/api_key|secret|token|password|credential|private_key/i.test(k) && !/max.?tokens|token_weight|token_limits|tokens_?in|tokens_?out|estimated_?tokens/i.test(k)) {
        out[k] = '[REDACTED_SECRET_FIELD]';
      } else {
        out[k] = scrubSecrets(v);
      }
    }
    return out;
  }
  return obj;
}

function readRel(relPath: string): string {
  const full = path.join(ROOT, relPath);
  return fs.existsSync(full) ? fs.readFileSync(full, 'utf8') : '';
}

function mdCodeBlock(text: string, lang = 'text'): string {
  const fence = text.includes('````') ? '`````' : text.includes('```') ? '````' : '```';
  return `${fence}${lang}\n${text}\n${fence}`;
}

function writeOut(relPath: string, content: string) {
  const full = path.join(OUT_DIR, relPath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content, 'utf8');
}

function safeJson(v: unknown): string {
  return JSON.stringify(scrubSecrets(v), null, 2);
}

// ---------- Collect All Prompt Constants Losslessly ----------
interface PromptAssetRecord {
  id: string;
  displayName: string;
  category:
    | 'astrological_reasoning'
    | 'astrological_methodology'
    | 'interpretive_heuristics'
    | 'conversational_behaviour'
    | 'presentation_and_formatting'
    | 'application_integration'
    | 'auxiliary_intelligence'
    | 'safety_privacy_security'
    | 'companion_global'
    | 'orchestration_o01_o12'
    | 'insights_and_life_portrait'
    | 'legacy_or_isolated';
  sourceFile: string;
  sourceSymbol: string;
  dbStorageHint: string;
  runtimeStatus: 'ACTIVE_CODE_DEFAULT' | 'CONDITIONAL' | 'AUXILIARY_FEATURE' | 'LEGACY_OR_BYPASSED' | 'EMPTY_SHIM_OVERRIDDEN_BY_ORCHESTRATION';
  scope: 'shared' | 'vedic' | 'western' | 'companion' | 'utility' | 'admin';
  injectionStage: string;
  precedenceNote: string;
  content: string;
  metrics: ReturnType<typeof measureText>;
}

const promptAssets: PromptAssetRecord[] = [];
function addAsset(a: Omit<PromptAssetRecord, 'metrics'>) {
  promptAssets.push({ ...a, metrics: measureText(a.content) });
}

// Core Constitutions & Tier-1 Laws
addAsset({
  id: 'core_council_constitution_vedic',
  displayName: 'Core Council Constitution (Vedic)',
  category: 'astrological_reasoning',
  sourceFile: 'server/services/enginePromptDefaults.ts',
  sourceSymbol: 'DEFAULT_CORE_COUNCIL_CONSTITUTION',
  dbStorageHint: 'platform_settings:engine_prompt_overrides.core_council_constitution / system_prompts',
  runtimeStatus: 'ACTIVE_CODE_DEFAULT',
  scope: 'vedic',
  injectionStage: 'Stage 3 / O12 EXPRESS — Layer 1 (Top)',
  precedenceNote: 'Highest system instruction block on Vedic Council turns.',
  content: String(epd.DEFAULT_CORE_COUNCIL_CONSTITUTION),
});
addAsset({
  id: 'core_council_constitution_western',
  displayName: 'Core Council Constitution (Western Tropical)',
  category: 'astrological_reasoning',
  sourceFile: 'server/services/enginePromptDefaults.ts',
  sourceSymbol: 'WESTERN_CORE_COUNCIL_CONSTITUTION',
  dbStorageHint: 'platform_settings:engine_prompt_overrides.western_core_council_constitution',
  runtimeStatus: 'ACTIVE_CODE_DEFAULT',
  scope: 'western',
  injectionStage: 'Stage 3 / O12 EXPRESS — Layer 1 (Top)',
  precedenceNote: 'Highest system instruction block on Western/Modern/Hellenistic Council turns.',
  content: String(epd.WESTERN_CORE_COUNCIL_CONSTITUTION),
});
addAsset({
  id: 'vedic_tier1_reasoning_laws',
  displayName: 'Vedic Tier-1 Interpretive & Adjudication Laws (Rules 1–9)',
  category: 'astrological_reasoning',
  sourceFile: 'server/services/enginePromptDefaults.ts',
  sourceSymbol: 'DEFAULT_VEDIC_TIER1_REASONING_LAWS',
  dbStorageHint: 'platform_settings:engine_prompt_overrides.vedic_tier1_reasoning_laws',
  runtimeStatus: 'ACTIVE_CODE_DEFAULT',
  scope: 'vedic',
  injectionStage: 'Stage 3 / O12 EXPRESS — effectiveDirectives (ABOVE Expert Prompt in precedence!)',
  precedenceNote: 'Contains 8-tier classifications, Independent Evidence Honesty, Activation Gate, D1-vs-D9 boundary, K10 adherence, paired Dasha date bracket rule, Operational Yoga/Dosha state naming, zero-fabrication.',
  content: String(epd.DEFAULT_VEDIC_TIER1_REASONING_LAWS),
});
addAsset({
  id: 'western_tier1_reasoning_laws',
  displayName: 'Western Tropical Tier-1 Adjudication Laws',
  category: 'astrological_reasoning',
  sourceFile: 'server/services/enginePromptDefaults.ts',
  sourceSymbol: 'WESTERN_TIER1_REASONING_LAWS',
  dbStorageHint: 'platform_settings:engine_prompt_overrides.western_tier1_reasoning_laws',
  runtimeStatus: 'ACTIVE_CODE_DEFAULT',
  scope: 'western',
  injectionStage: 'Stage 3 / O12 EXPRESS — effectiveDirectives',
  precedenceNote: 'Isolated Western Tropical counterpart to Vedic Tier-1 Laws.',
  content: String(epd.WESTERN_TIER1_REASONING_LAWS),
});

// Voice, Conversational, Empathy, Realism
addAsset({
  id: 'vedic_anti_cliche_rules',
  displayName: 'Vedic Voice & Anti-Cliché Guardrails',
  category: 'conversational_behaviour',
  sourceFile: 'server/services/enginePromptDefaults.ts',
  sourceSymbol: 'DEFAULT_VEDIC_ANTI_CLICHE_RULES',
  dbStorageHint: 'platform_settings:engine_prompt_overrides.vedic_anti_cliche_rules',
  runtimeStatus: 'ACTIVE_CODE_DEFAULT',
  scope: 'vedic',
  injectionStage: 'Stage 3 / O12 EXPRESS — effectiveDirectives',
  precedenceNote: 'Bans third-person "the native", salutations, user name repetition, dramatic filler clichés, decorative em-dashes.',
  content: String(epd.DEFAULT_VEDIC_ANTI_CLICHE_RULES),
});
addAsset({
  id: 'western_anti_cliche_rules',
  displayName: 'Western Voice & Anti-Cliché Guardrails',
  category: 'conversational_behaviour',
  sourceFile: 'server/services/enginePromptDefaults.ts',
  sourceSymbol: 'WESTERN_ANTI_CLICHE_RULES',
  dbStorageHint: 'platform_settings:engine_prompt_overrides.western_anti_cliche_rules',
  runtimeStatus: 'ACTIVE_CODE_DEFAULT',
  scope: 'western',
  injectionStage: 'Stage 3 / O12 EXPRESS — effectiveDirectives',
  precedenceNote: 'Western Tropical anti-cliché guardrail set.',
  content: String(epd.WESTERN_ANTI_CLICHE_RULES),
});
addAsset({
  id: 'global_conversational_rules',
  displayName: 'Global Conversational Naturalness & Continuity Rules',
  category: 'conversational_behaviour',
  sourceFile: 'server/services/platformSettings.ts',
  sourceSymbol: 'DEFAULT_CONVERSATIONAL_RULES',
  dbStorageHint: 'platform_settings:chatbot_config.conversational_rules',
  runtimeStatus: 'ACTIVE_CODE_DEFAULT',
  scope: 'shared',
  injectionStage: 'O12 EXPRESS — policy.conversationalRulesPrompt',
  precedenceNote: 'Injected on Council & Companion turns; overlaps with anti-cliché rules.',
  content: String(ps.DEFAULT_CONVERSATIONAL_RULES),
});
addAsset({
  id: 'timing_bracket_dates_rule',
  displayName: 'Timing Date Range Bracket Rule (Bidirectional Same-Format)',
  category: 'presentation_and_formatting',
  sourceFile: 'server/services/platformSettings.ts',
  sourceSymbol: 'DEFAULT_TIMING_BRACKET_DATES_RULE',
  dbStorageHint: 'platform_settings:per_guide_chatbot_config.*.modular_rules (timing_bracket_dates)',
  runtimeStatus: 'ACTIVE_CODE_DEFAULT',
  scope: 'shared',
  injectionStage: 'Modular Rule Block / Timing contract',
  precedenceNote: 'Pure presentation rule — safe to preserve independently outside master astrological reasoning.',
  content: String(ps.DEFAULT_TIMING_BRACKET_DATES_RULE),
});

// Intent Output Contracts (Vedic & Western)
for (const [k, v] of Object.entries(epd.DEFAULT_INTENT_OUTPUT_CONTRACTS)) {
  addAsset({
    id: `vedic_intent_contract_${k.toLowerCase()}`,
    displayName: `Vedic Intent Output Contract — ${k}`,
    category: k === 'TIMING' ? 'interpretive_heuristics' : 'presentation_and_formatting',
    sourceFile: 'server/services/enginePromptDefaults.ts',
    sourceSymbol: `DEFAULT_INTENT_OUTPUT_CONTRACTS.${k}`,
    dbStorageHint: `platform_settings:engine_prompt_overrides.intent_output_contracts.${k}`,
    runtimeStatus: 'CONDITIONAL',
    scope: 'vedic',
    injectionStage: 'Stage 3 / O12 EXPRESS — effectiveDirectives (selected by Stage 1 intent)',
    precedenceNote: k === 'TIMING'
      ? 'CRITICAL: Contains Dasha Sandhi <10% rule, Chara Dasha reference, Double Transit, SAV bindus, Slow-Planet Ingresses, KP Sub-Lord, paired dates!'
      : 'Selected dynamically by Stage 1 intent classifier.',
    content: String(v),
  });
}
for (const [k, v] of Object.entries(epd.WESTERN_INTENT_OUTPUT_CONTRACTS)) {
  addAsset({
    id: `western_intent_contract_${k.toLowerCase()}`,
    displayName: `Western Intent Output Contract — ${k}`,
    category: 'presentation_and_formatting',
    sourceFile: 'server/services/enginePromptDefaults.ts',
    sourceSymbol: `WESTERN_INTENT_OUTPUT_CONTRACTS.${k}`,
    dbStorageHint: `platform_settings:engine_prompt_overrides.western_intent_output_contracts.${k}`,
    runtimeStatus: 'CONDITIONAL',
    scope: 'western',
    injectionStage: 'Stage 3 / O12 EXPRESS — effectiveDirectives (selected by Stage 1 intent)',
    precedenceNote: 'Isolated Western Tropical intent contract.',
    content: String(v),
  });
}

// Fluency Instructions
for (const [k, v] of Object.entries(epd.DEFAULT_FLUENCY_INSTRUCTIONS)) {
  addAsset({
    id: `vedic_fluency_${k}`,
    displayName: `Vedic Fluency Directive — ${k}`,
    category: 'presentation_and_formatting',
    sourceFile: 'server/services/enginePromptDefaults.ts',
    sourceSymbol: `DEFAULT_FLUENCY_INSTRUCTIONS.${k}`,
    dbStorageHint: `platform_settings:engine_prompt_overrides.fluency_instructions.${k}`,
    runtimeStatus: 'CONDITIONAL',
    scope: 'vedic',
    injectionStage: 'Stage 3 / O12 EXPRESS — effectiveDirectives (outputLength × fluencyTier)',
    precedenceNote: 'Governs jargon translation density (Beginner, Guided Bridge, Practitioner × Simple/Detailed).',
    content: String(v),
  });
}
for (const [k, v] of Object.entries(epd.WESTERN_FLUENCY_INSTRUCTIONS)) {
  addAsset({
    id: `western_fluency_${k}`,
    displayName: `Western Fluency Directive — ${k}`,
    category: 'presentation_and_formatting',
    sourceFile: 'server/services/enginePromptDefaults.ts',
    sourceSymbol: `WESTERN_FLUENCY_INSTRUCTIONS.${k}`,
    dbStorageHint: `platform_settings:engine_prompt_overrides.western_fluency_instructions.${k}`,
    runtimeStatus: 'CONDITIONAL',
    scope: 'western',
    injectionStage: 'Stage 3 / O12 EXPRESS — effectiveDirectives',
    precedenceNote: 'Isolated Western Tropical fluency instruction.',
    content: String(v),
  });
}

// Format Contracts & Wrappers
for (const [k, v] of Object.entries(epd.DEFAULT_FORMAT_CONTRACTS)) {
  addAsset({
    id: `vedic_format_${k}`,
    displayName: `Vedic Format Contract — ${k}`,
    category: 'presentation_and_formatting',
    sourceFile: 'server/services/enginePromptDefaults.ts',
    sourceSymbol: `DEFAULT_FORMAT_CONTRACTS.${k}`,
    dbStorageHint: `platform_settings:engine_prompt_overrides.format_contracts.${k}`,
    runtimeStatus: 'CONDITIONAL',
    scope: 'vedic',
    injectionStage: 'Stage 3 / O12 EXPRESS — effectiveDirectives',
    precedenceNote: 'Controls dual-view, short (150–230w), and detailed Observatory card/table formatting.',
    content: String(v),
  });
}
for (const [k, v] of Object.entries(epd.WESTERN_FORMAT_CONTRACTS)) {
  addAsset({
    id: `western_format_${k}`,
    displayName: `Western Format Contract — ${k}`,
    category: 'presentation_and_formatting',
    sourceFile: 'server/services/enginePromptDefaults.ts',
    sourceSymbol: `WESTERN_FORMAT_CONTRACTS.${k}`,
    dbStorageHint: `platform_settings:engine_prompt_overrides.western_format_contracts.${k}`,
    runtimeStatus: 'CONDITIONAL',
    scope: 'western',
    injectionStage: 'Stage 3 / O12 EXPRESS — effectiveDirectives',
    precedenceNote: 'Isolated Western format contract.',
    content: String(v),
  });
}
addAsset({
  id: 'short_reply_breakdown_wrapper',
  displayName: 'Short-Reply + Collapsible Technical Breakdown Wrapper',
  category: 'presentation_and_formatting',
  sourceFile: 'server/services/enginePromptDefaults.ts',
  sourceSymbol: 'DEFAULT_SHORT_REPLY_BREAKDOWN_WRAPPER',
  dbStorageHint: 'platform_settings:engine_prompt_overrides.short_reply_breakdown_wrapper',
  runtimeStatus: 'CONDITIONAL',
  scope: 'shared',
  injectionStage: 'Stage 3 / O12 EXPRESS — effectiveDirectives (when Simple/Short reply active)',
  precedenceNote: 'Emits <<<TECH_BREAKDOWN>>>...<<<END_TECH_BREAKDOWN>>> parsed by vedicAstrologerEngine.extractTechBreakdown.',
  content: String(epd.DEFAULT_SHORT_REPLY_BREAKDOWN_WRAPPER),
});
addAsset({
  id: 'timing_widget_placement_wrapper',
  displayName: 'Timing Progress Widget Placement Wrapper',
  category: 'application_integration',
  sourceFile: 'server/services/enginePromptDefaults.ts',
  sourceSymbol: 'DEFAULT_TIMING_WIDGET_PLACEMENT_WRAPPER',
  dbStorageHint: 'platform_settings:engine_prompt_overrides.timing_widget_placement_wrapper',
  runtimeStatus: 'CONDITIONAL',
  scope: 'shared',
  injectionStage: 'Stage 3 / O12 EXPRESS — effectiveDirectives (when timingWidgets present)',
  precedenceNote: 'Pure UI anchor contract for inline timing widgets.',
  content: String(epd.DEFAULT_TIMING_WIDGET_PLACEMENT_WRAPPER),
});

// Turn Modifiers & Stage 1 Router
addAsset({
  id: 'stage1_router_prompt',
  displayName: 'Stage 1 Intent & Playbook Router Prompt',
  category: 'application_integration',
  sourceFile: 'server/services/enginePromptDefaults.ts',
  sourceSymbol: 'DEFAULT_STAGE1_ROUTER_PROMPT',
  dbStorageHint: 'platform_settings:engine_prompt_overrides.stage1_router_prompt',
  runtimeStatus: 'ACTIVE_CODE_DEFAULT',
  scope: 'shared',
  injectionStage: 'Stage 1 — Pre-consultation routing (utility model)',
  precedenceNote: 'Classifies playbook_id, intent, fluency, prompt_extraction, clarification, synastry, complexity.',
  content: String(epd.DEFAULT_STAGE1_ROUTER_PROMPT),
});
addAsset({
  id: 'vedic_turn_modifier_prompt',
  displayName: 'Vedic Turn Verification Pre-Flight Modifier',
  category: 'interpretive_heuristics',
  sourceFile: 'server/services/enginePromptDefaults.ts',
  sourceSymbol: 'DEFAULT_VEDIC_TURN_MODIFIER_PROMPT',
  dbStorageHint: 'platform_settings:engine_prompt_overrides.vedic_turn_modifier_prompt',
  runtimeStatus: 'ACTIVE_CODE_DEFAULT',
  scope: 'vedic',
  injectionStage: 'Stage 3 / O12 EXPRESS — effectiveDirectives',
  precedenceNote: 'Silent Vedic synthesis fidelity pre-flight check.',
  content: String(epd.DEFAULT_VEDIC_TURN_MODIFIER_PROMPT),
});
addAsset({
  id: 'western_turn_modifier_prompt',
  displayName: 'Western Turn Verification Pre-Flight Modifier',
  category: 'interpretive_heuristics',
  sourceFile: 'server/services/enginePromptDefaults.ts',
  sourceSymbol: 'DEFAULT_WESTERN_TURN_MODIFIER_PROMPT',
  dbStorageHint: 'platform_settings:engine_prompt_overrides.western_turn_modifier_prompt',
  runtimeStatus: 'ACTIVE_CODE_DEFAULT',
  scope: 'western',
  injectionStage: 'Stage 3 / O12 EXPRESS — effectiveDirectives',
  precedenceNote: 'Silent 5-point Tropical verification check.',
  content: String(epd.DEFAULT_WESTERN_TURN_MODIFIER_PROMPT),
});

// Suggestions (ALL variants!)
addAsset({
  id: 'suggestions_followups_rules',
  displayName: 'Follow-Up Suggestions Rules ("followups")',
  category: 'auxiliary_intelligence',
  sourceFile: 'server/services/platformSettings.ts',
  sourceSymbol: 'DEFAULT_FOLLOWUPS_RULES',
  dbStorageHint: 'platform_settings:suggestions_config.followups_rules (and per-guide overrides)',
  runtimeStatus: 'AUXILIARY_FEATURE',
  scope: 'shared',
  injectionStage: 'Inline <<<SUGGESTIONS_JSON>>> OR Stage 4 / Load More',
  precedenceNote: 'Shared across Vedic, Western, and Companion (when not overridden by Companion texting prompt).',
  content: String(ps.DEFAULT_FOLLOWUPS_RULES),
});
addAsset({
  id: 'suggestions_deeper_analysis_rules',
  displayName: 'Deeper Analysis Suggestions Rules ("deeper_analysis" Grandmaster)',
  category: 'auxiliary_intelligence',
  sourceFile: 'server/services/platformSettings.ts',
  sourceSymbol: 'DEFAULT_DEEPER_ANALYSIS_RULES',
  dbStorageHint: 'platform_settings:suggestions_config.deeper_analysis_rules (and per-guide overrides)',
  runtimeStatus: 'AUXILIARY_FEATURE',
  scope: 'shared',
  injectionStage: 'Inline <<<SUGGESTIONS_JSON>>> OR Stage 4 / Load More',
  precedenceNote: 'Generates user-facing text + hidden technical_directive (1–2 sentences) injected into the next turn.',
  content: String(ps.DEFAULT_DEEPER_ANALYSIS_RULES),
});
addAsset({
  id: 'stage4_aligned_suggestions_vedic',
  displayName: 'Stage 4 Decoupled Aligned Suggestions Prompt (Vedic)',
  category: 'auxiliary_intelligence',
  sourceFile: 'server/services/enginePromptDefaults.ts',
  sourceSymbol: 'DEFAULT_STAGE4_ALIGNED_SUGGESTIONS_PROMPT',
  dbStorageHint: 'platform_settings:engine_prompt_overrides.stage4_aligned_suggestions_prompt',
  runtimeStatus: 'AUXILIARY_FEATURE',
  scope: 'vedic',
  injectionStage: 'Post-response async call (server/routes/chat.ts:5338) when USE_DECOUPLED_STAGE4_SUGGESTIONS=true',
  precedenceNote: 'Receives ONLY playbookId, domain, convergenceBand, userQuestion(600), assistantAnswer(1500), nextHops, legacy unusedContradictions — NOT Hybrid .md / K06 / K08 / K10!',
  content: String(epd.DEFAULT_STAGE4_ALIGNED_SUGGESTIONS_PROMPT),
});
addAsset({
  id: 'stage4_fast_more_suggestions_vedic',
  displayName: 'Stage 4 Fast Load-More Suggestions Prompt (Vedic)',
  category: 'auxiliary_intelligence',
  sourceFile: 'server/services/enginePromptDefaults.ts',
  sourceSymbol: 'DEFAULT_STAGE4_FAST_MORE_SUGGESTIONS_PROMPT',
  dbStorageHint: 'platform_settings:engine_prompt_overrides.stage4_fast_more_suggestions_prompt',
  runtimeStatus: 'AUXILIARY_FEATURE',
  scope: 'vedic',
  injectionStage: 'POST /api/chat/messages/:id/suggestions/more (chat.ts:5937)',
  precedenceNote: 'Lightweight fast-path; skips loading chart_json & Stage 2.',
  content: String(epd.DEFAULT_STAGE4_FAST_MORE_SUGGESTIONS_PROMPT),
});
addAsset({
  id: 'stage4_aligned_suggestions_western',
  displayName: 'Stage 4 Decoupled Aligned Suggestions Prompt (Western)',
  category: 'auxiliary_intelligence',
  sourceFile: 'server/services/enginePromptDefaults.ts',
  sourceSymbol: 'WESTERN_STAGE4_ALIGNED_SUGGESTIONS_PROMPT',
  dbStorageHint: 'platform_settings:engine_prompt_overrides.western_stage4_aligned_suggestions_prompt',
  runtimeStatus: 'AUXILIARY_FEATURE',
  scope: 'western',
  injectionStage: 'Post-response async call (Western Council)',
  precedenceNote: 'Isolated Western Tropical Stage 4 prompt.',
  content: String(epd.WESTERN_STAGE4_ALIGNED_SUGGESTIONS_PROMPT),
});
addAsset({
  id: 'stage4_fast_more_suggestions_western',
  displayName: 'Stage 4 Fast Load-More Suggestions Prompt (Western)',
  category: 'auxiliary_intelligence',
  sourceFile: 'server/services/enginePromptDefaults.ts',
  sourceSymbol: 'WESTERN_STAGE4_FAST_MORE_SUGGESTIONS_PROMPT',
  dbStorageHint: 'platform_settings:engine_prompt_overrides.western_stage4_fast_more_suggestions_prompt',
  runtimeStatus: 'AUXILIARY_FEATURE',
  scope: 'western',
  injectionStage: 'POST /api/chat/messages/:id/suggestions/more (Western Council)',
  precedenceNote: 'Isolated Western fast Load-More prompt.',
  content: String(epd.WESTERN_STAGE4_FAST_MORE_SUGGESTIONS_PROMPT),
});

// Deep Audit Lenses & Adjudicators
for (const [k, v] of Object.entries(epd.DEFAULT_DEEP_AUDIT_LENSES)) {
  addAsset({
    id: `vedic_deep_audit_lens_${k}`,
    displayName: `Vedic Deep Audit Lens — ${k}`,
    category: 'astrological_methodology',
    sourceFile: 'server/services/enginePromptDefaults.ts',
    sourceSymbol: `DEFAULT_DEEP_AUDIT_LENSES.${k}`,
    dbStorageHint: `platform_settings:engine_prompt_overrides.deep_audit_lenses.${k}`,
    runtimeStatus: 'CONDITIONAL',
    scope: 'vedic',
    injectionStage: 'Deep Audit parallel lens calls (server/services/deepCouncilAudit.ts)',
    precedenceNote: 'Only invoked when deepAudit=true (explicit toggle or deep_audit suggestion action).',
    content: String(v),
  });
}
addAsset({
  id: 'vedic_deep_audit_adjudicator',
  displayName: 'Vedic Deep Audit Adjudicator Mandate (Tier 1 Rule 10)',
  category: 'astrological_reasoning',
  sourceFile: 'server/services/enginePromptDefaults.ts',
  sourceSymbol: 'DEFAULT_DEEP_AUDIT_ADJUDICATOR_MANDATE',
  dbStorageHint: 'platform_settings:engine_prompt_overrides.deep_audit_adjudicator_mandate',
  runtimeStatus: 'CONDITIONAL',
  scope: 'vedic',
  injectionStage: 'Deep Audit synthesis pass',
  precedenceNote: 'Enforces Truth Gate Conflict Hierarchy & seamless single voice.',
  content: String(epd.DEFAULT_DEEP_AUDIT_ADJUDICATOR_MANDATE),
});
for (const [k, v] of Object.entries(epd.WESTERN_DEEP_AUDIT_LENSES)) {
  addAsset({
    id: `western_deep_audit_lens_${k}`,
    displayName: `Western Deep Audit Lens — ${k}`,
    category: 'astrological_methodology',
    sourceFile: 'server/services/enginePromptDefaults.ts',
    sourceSymbol: `WESTERN_DEEP_AUDIT_LENSES.${k}`,
    dbStorageHint: `platform_settings:engine_prompt_overrides.western_deep_audit_lenses.${k}`,
    runtimeStatus: 'CONDITIONAL',
    scope: 'western',
    injectionStage: 'Deep Audit parallel lens calls (Western)',
    precedenceNote: 'Isolated Western Tropical Deep Audit lens.',
    content: String(v),
  });
}
addAsset({
  id: 'western_deep_audit_adjudicator',
  displayName: 'Western Deep Audit Adjudicator Mandate',
  category: 'astrological_reasoning',
  sourceFile: 'server/services/enginePromptDefaults.ts',
  sourceSymbol: 'WESTERN_DEEP_AUDIT_ADJUDICATOR_MANDATE',
  dbStorageHint: 'platform_settings:engine_prompt_overrides.western_deep_audit_adjudicator_mandate',
  runtimeStatus: 'CONDITIONAL',
  scope: 'western',
  injectionStage: 'Deep Audit synthesis pass (Western)',
  precedenceNote: 'Isolated Western Deep Audit synthesis mandate.',
  content: String(epd.WESTERN_DEEP_AUDIT_ADJUDICATOR_MANDATE),
});

// Clarity & Companion Globals
addAsset({
  id: 'clarity_helper_system_prompt',
  displayName: 'Clarity Sidekick Helper System Prompt',
  category: 'auxiliary_intelligence',
  sourceFile: 'server/services/enginePromptDefaults.ts',
  sourceSymbol: 'DEFAULT_CLARITY_HELPER_SYSTEM_PROMPT',
  dbStorageHint: 'platform_settings:engine_prompt_overrides.clarity_helper_system_prompt',
  runtimeStatus: 'AUXILIARY_FEATURE',
  scope: 'utility',
  injectionStage: 'Clarity off-record sidekick endpoint',
  precedenceNote: 'Intentionally off-record from birth chart memory; helps refine Council questions.',
  content: String(epd.DEFAULT_CLARITY_HELPER_SYSTEM_PROMPT),
});
addAsset({
  id: 'companion_constitution',
  displayName: 'Companion Safety & Presence Constitution',
  category: 'companion_global',
  sourceFile: 'server/services/enginePromptDefaults.ts',
  sourceSymbol: 'DEFAULT_COMPANION_CONSTITUTION',
  dbStorageHint: 'platform_settings:engine_prompt_overrides.companion_constitution',
  runtimeStatus: 'ACTIVE_CODE_DEFAULT',
  scope: 'companion',
  injectionStage: 'Companion turns — O12 EXPRESS Layer 1',
  precedenceNote: 'Always active on Companion pillar.',
  content: String(epd.DEFAULT_COMPANION_CONSTITUTION),
});
addAsset({
  id: 'companion_empathy_first_guardrail',
  displayName: 'Companion Empathy-First Guardrail',
  category: 'companion_global',
  sourceFile: 'server/services/enginePromptDefaults.ts',
  sourceSymbol: 'DEFAULT_COMPANION_EMPATHY_FIRST_GUARDRAIL',
  dbStorageHint: 'platform_settings:engine_prompt_overrides.companion_empathy_first_guardrail',
  runtimeStatus: 'ACTIVE_CODE_DEFAULT',
  scope: 'companion',
  injectionStage: 'O12 EXPRESS — policy.empathyGuardrailPrompt',
  precedenceNote: 'Active on Companion turns.',
  content: String(epd.DEFAULT_COMPANION_EMPATHY_FIRST_GUARDRAIL),
});
addAsset({
  id: 'companion_listen_only_guardrail',
  displayName: 'Companion Listen-Only Guardrail',
  category: 'companion_global',
  sourceFile: 'server/services/enginePromptDefaults.ts',
  sourceSymbol: 'DEFAULT_COMPANION_LISTEN_ONLY_GUARDRAIL',
  dbStorageHint: 'platform_settings:engine_prompt_overrides.companion_listen_only_guardrail',
  runtimeStatus: 'CONDITIONAL',
  scope: 'companion',
  injectionStage: 'Companion turns (when listen-only advisory mode active)',
  precedenceNote: 'Legacy/conditional guardrail preserved.',
  content: String(epd.DEFAULT_COMPANION_LISTEN_ONLY_GUARDRAIL),
});
addAsset({
  id: 'companion_realism_baseline',
  displayName: 'Companion Anti-AI Realism Baseline',
  category: 'companion_global',
  sourceFile: 'server/services/enginePromptDefaults.ts',
  sourceSymbol: 'DEFAULT_COMPANION_REALISM_BASELINE',
  dbStorageHint: 'platform_settings:engine_prompt_overrides.companion_realism_baseline',
  runtimeStatus: 'ACTIVE_CODE_DEFAULT',
  scope: 'companion',
  injectionStage: 'O12 EXPRESS — policy.realismBaselinePrompt',
  precedenceNote: 'Bans robotic clichés and bans ending every turn with a follow-up question.',
  content: String(epd.DEFAULT_COMPANION_REALISM_BASELINE),
});
addAsset({
  id: 'companion_chart_presence_prompt',
  displayName: 'Companion Chart Adaptability & Depth Directive',
  category: 'companion_global',
  sourceFile: 'server/services/enginePromptDefaults.ts',
  sourceSymbol: 'DEFAULT_COMPANION_CHART_PRESENCE_PROMPT',
  dbStorageHint: 'platform_settings:engine_prompt_overrides.companion_chart_presence_prompt',
  runtimeStatus: 'CONDITIONAL',
  scope: 'companion',
  injectionStage: 'Chart-skilled Companion turns',
  precedenceNote: 'Governs how Companions weave chart awareness organically.',
  content: String(epd.DEFAULT_COMPANION_CHART_PRESENCE_PROMPT),
});
addAsset({
  id: 'companion_neutral_verification_prompt',
  displayName: 'Companion Neutral Analytical Verification Standards',
  category: 'companion_global',
  sourceFile: 'server/services/enginePromptDefaults.ts',
  sourceSymbol: 'DEFAULT_COMPANION_NEUTRAL_VERIFICATION_PROMPT',
  dbStorageHint: 'platform_settings:engine_prompt_overrides.companion_neutral_verification_prompt',
  runtimeStatus: 'CONDITIONAL',
  scope: 'companion',
  injectionStage: 'O01–O12 Companion analysis policy',
  precedenceNote: 'Non-fabrication & neutral verification baseline.',
  content: String(epd.DEFAULT_COMPANION_NEUTRAL_VERIFICATION_PROMPT),
});
addAsset({
  id: 'companion_return_greeting_prompt',
  displayName: 'Companion Returning Greeting Template',
  category: 'companion_global',
  sourceFile: 'server/services/enginePromptDefaults.ts',
  sourceSymbol: 'DEFAULT_COMPANION_RETURN_GREETING_PROMPT',
  dbStorageHint: 'platform_settings:engine_prompt_overrides.companion_return_greeting_prompt',
  runtimeStatus: 'AUXILIARY_FEATURE',
  scope: 'companion',
  injectionStage: 'Returning Companion session opener',
  precedenceNote: 'Template with {{NAME}} / {{ROLE_LABEL}} placeholders.',
  content: String(epd.DEFAULT_COMPANION_RETURN_GREETING_PROMPT),
});
addAsset({
  id: 'companion_matcher_instructions',
  displayName: 'Companion Persona Matcher Instructions',
  category: 'companion_global',
  sourceFile: 'server/services/enginePromptDefaults.ts',
  sourceSymbol: 'DEFAULT_COMPANION_MATCHER_INSTRUCTIONS',
  dbStorageHint: 'platform_settings:engine_prompt_overrides.companion_matcher_instructions',
  runtimeStatus: 'AUXILIARY_FEATURE',
  scope: 'companion',
  injectionStage: 'Companion discovery/matcher helper',
  precedenceNote: 'Standalone matching prompt.',
  content: String(epd.DEFAULT_COMPANION_MATCHER_INSTRUCTIONS),
});

// Companion skill rules & group configs (serialized verbatim)
addAsset({
  id: 'companion_skill_rules_map',
  displayName: 'Companion Skill Rules Map (All Skill Levels)',
  category: 'companion_global',
  sourceFile: 'server/services/enginePromptDefaults.ts',
  sourceSymbol: 'DEFAULT_COMPANION_SKILL_RULES',
  dbStorageHint: 'platform_settings:engine_prompt_overrides.companion_skill_rules',
  runtimeStatus: 'ACTIVE_CODE_DEFAULT',
  scope: 'companion',
  injectionStage: 'Companion prompt builder (by skill level)',
  precedenceNote: 'Controls chart-skilled vs everyday companion capabilities.',
  content: safeJson(epd.DEFAULT_COMPANION_SKILL_RULES),
});
addAsset({
  id: 'companion_group_configs_map',
  displayName: 'Companion Group Configs Map',
  category: 'companion_global',
  sourceFile: 'server/services/enginePromptDefaults.ts',
  sourceSymbol: 'DEFAULT_COMPANION_GROUP_CONFIGS',
  dbStorageHint: 'platform_settings:engine_prompt_overrides.companion_group_configs',
  runtimeStatus: 'ACTIVE_CODE_DEFAULT',
  scope: 'companion',
  injectionStage: 'Companion prompt builder & catalog UI',
  precedenceNote: 'Group labels/defaults across Consultant & Companion groups.',
  content: safeJson(epd.DEFAULT_COMPANION_GROUP_CONFIGS),
});
addAsset({
  id: 'companion_archetypes_map',
  displayName: 'Companion Archetypes Catalog',
  category: 'companion_global',
  sourceFile: 'server/services/enginePromptDefaults.ts',
  sourceSymbol: 'DEFAULT_COMPANION_ARCHETYPES',
  dbStorageHint: 'code_default only (Authoring Studio presets)',
  runtimeStatus: 'ACTIVE_CODE_DEFAULT',
  scope: 'companion',
  injectionStage: 'Companions Authoring Studio template picker',
  precedenceNote: 'Archetype prompts & metadata.',
  content: safeJson(epd.DEFAULT_COMPANION_ARCHETYPES),
});

// Memory & Continuity Prompts
addAsset({
  id: 'memory_deep_profile_extractor',
  displayName: 'Living Profile & Psychological Memory Extractor',
  category: 'auxiliary_intelligence',
  sourceFile: 'server/services/enginePromptDefaults.ts',
  sourceSymbol: 'DEFAULT_PROFILE_MEMORY_EXTRACTOR_PROMPT',
  dbStorageHint: 'platform_settings:engine_prompt_overrides.profile_memory_extractor_prompt',
  runtimeStatus: 'AUXILIARY_FEATURE',
  scope: 'shared',
  injectionStage: 'Post-turn background extraction (memoryArchivist.ts)',
  precedenceNote: 'Extracts objective user-stated real-world facts into deep_profile_json.',
  content: String(epd.DEFAULT_PROFILE_MEMORY_EXTRACTOR_PROMPT),
});
addAsset({
  id: 'memory_companion_bond_extractor',
  displayName: 'Companion Bond & Inside-Reference Extractor',
  category: 'companion_global',
  sourceFile: 'server/services/enginePromptDefaults.ts',
  sourceSymbol: 'DEFAULT_COMPANION_BOND_EXTRACTOR_PROMPT',
  dbStorageHint: 'platform_settings:engine_prompt_overrides.companion_bond_extractor_prompt',
  runtimeStatus: 'AUXILIARY_FEATURE',
  scope: 'companion',
  injectionStage: 'Post-turn Companion bond update (memoryArchivist.ts)',
  precedenceNote: 'Private per-companion continuity notes.',
  content: String(epd.DEFAULT_COMPANION_BOND_EXTRACTOR_PROMPT),
});
addAsset({
  id: 'memory_rolling_thread_compactor',
  displayName: 'Rolling Thread Memory Compactor',
  category: 'auxiliary_intelligence',
  sourceFile: 'server/services/enginePromptDefaults.ts',
  sourceSymbol: 'DEFAULT_MEMORY_ROLLING_THREAD_COMPACTOR_PROMPT',
  dbStorageHint: 'platform_settings:engine_prompt_overrides.memory_rolling_thread_compactor_prompt',
  runtimeStatus: 'AUXILIARY_FEATURE',
  scope: 'shared',
  injectionStage: 'History compaction beyond 14–20 verbatim turns',
  precedenceNote: 'Compacts older conversation turns into thread_memory_summary.',
  content: String(epd.DEFAULT_MEMORY_ROLLING_THREAD_COMPACTOR_PROMPT),
});
addAsset({
  id: 'memory_profile_synthesizer',
  displayName: 'Longitudinal Profile Memory Synthesizer (<280w)',
  category: 'auxiliary_intelligence',
  sourceFile: 'server/services/enginePromptDefaults.ts',
  sourceSymbol: 'DEFAULT_MEMORY_PROFILE_SYNTHESIZER_PROMPT',
  dbStorageHint: 'platform_settings:engine_prompt_overrides.memory_profile_synthesizer_prompt',
  runtimeStatus: 'AUXILIARY_FEATURE',
  scope: 'shared',
  injectionStage: 'Post-turn profile_memory_summary update (memoryArchivist.ts)',
  precedenceNote: 'Cross-session per-profile summary capped at 280 words.',
  content: String(epd.DEFAULT_MEMORY_PROFILE_SYNTHESIZER_PROMPT),
});

// O01–O12 Orchestration Live Prompts (note empty shims in enginePromptDefaults vs real defaults in orchestration/*.ts!)
addAsset({
  id: 'o01_o04_task_frame_prompt',
  displayName: 'O01–O04 Task Framing & Decomposition Prompt (Orchestration Runtime)',
  category: 'orchestration_o01_o12',
  sourceFile: 'server/services/orchestration/framing.ts',
  sourceSymbol: 'DEFAULT_COMPANION_ANALYSIS_TASK_FRAME_PROMPT',
  dbStorageHint: 'platform_settings:engine_prompt_overrides.companion_analysis_task_frame_prompt (NOTE: enginePromptDefaults shim is empty string!)',
  runtimeStatus: 'ACTIVE_CODE_DEFAULT',
  scope: 'shared',
  injectionStage: 'O01–O04 FRAME stage',
  precedenceNote: 'Active whenever LLM framing is enabled.',
  content: String(oFrame.DEFAULT_COMPANION_ANALYSIS_TASK_FRAME_PROMPT),
});
addAsset({
  id: 'o07_blind_investigation_prompt',
  displayName: 'O07 Independent Blind Investigation Lens Prompt (Orchestration Runtime)',
  category: 'orchestration_o01_o12',
  sourceFile: 'server/services/orchestration/investigation.ts',
  sourceSymbol: 'DEFAULT_COMPANION_ANALYSIS_INVESTIGATION_PROMPT',
  dbStorageHint: 'platform_settings:engine_prompt_overrides.companion_analysis_investigation_prompt',
  runtimeStatus: 'CONDITIONAL',
  scope: 'shared',
  injectionStage: 'O07 INVESTIGATE stage (skipped in single_pass)',
  precedenceNote: 'Skipped cleanly when executionMode = single_pass.',
  content: String(oInv.DEFAULT_COMPANION_ANALYSIS_INVESTIGATION_PROMPT),
});
addAsset({
  id: 'o09_o10_refine_adjudication_prompt',
  displayName: 'O09–O10 Adjudication & Epistemic REFINE Prompt (Orchestration Runtime)',
  category: 'orchestration_o01_o12',
  sourceFile: 'server/services/orchestration/adjudication.ts',
  sourceSymbol: 'DEFAULT_COMPANION_ANALYSIS_REFINE_PROMPT',
  dbStorageHint: 'platform_settings:engine_prompt_overrides.companion_analysis_refine_prompt',
  runtimeStatus: 'CONDITIONAL',
  scope: 'shared',
  injectionStage: 'O09–O10 ADJUDICATE stage (LLM counter-analysis skipped in single_pass)',
  precedenceNote: 'Skipped cleanly when executionMode = single_pass.',
  content: String(oAdj.DEFAULT_COMPANION_ANALYSIS_REFINE_PROMPT),
});
addAsset({
  id: 'o12_expression_response_strategy_prompt',
  displayName: 'O12 Expression & Communication Strategy Prompt (Orchestration Runtime)',
  category: 'orchestration_o01_o12',
  sourceFile: 'server/services/orchestration/expression.ts',
  sourceSymbol: 'DEFAULT_COMPANION_ANALYSIS_RESPONSE_STRATEGY_PROMPT',
  dbStorageHint: 'platform_settings:engine_prompt_overrides.companion_analysis_response_strategy_prompt',
  runtimeStatus: 'ACTIVE_CODE_DEFAULT',
  scope: 'shared',
  injectionStage: 'O12 EXPRESS — Layer 5 (ALWAYS injected in expression.ts:602)',
  precedenceNote: 'Always concatenated into systemPrompt unless isolated.',
  content: String(oExpr.DEFAULT_COMPANION_ANALYSIS_RESPONSE_STRATEGY_PROMPT),
});
addAsset({
  id: 'o11_memory_extraction_c5_prompt',
  displayName: 'O11 Memory Extraction & C5 Isolation Policy (Orchestration Runtime)',
  category: 'orchestration_o01_o12',
  sourceFile: 'server/services/orchestration/memory.ts',
  sourceSymbol: 'DEFAULT_COMPANION_ANALYSIS_MEMORY_EXTRACTION_PROMPT',
  dbStorageHint: 'platform_settings:engine_prompt_overrides.companion_analysis_memory_extraction_prompt',
  runtimeStatus: 'AUXILIARY_FEATURE',
  scope: 'shared',
  injectionStage: 'O11 MEMORY stage',
  precedenceNote: 'Enforces C5 practitioner-isolated vs shared memory boundaries.',
  content: String(oMem.DEFAULT_COMPANION_ANALYSIS_MEMORY_EXTRACTION_PROMPT),
});

// Insights & Natal Narrative Kernel Prompts
for (const [id, name, sym, val] of [
  ['natal_narrative_kernel_system', 'Natal Narrative Kernel System Prompt (Layer B)', 'DEFAULT_NATAL_NARRATIVE_KERNEL_SYSTEM_PROMPT', epd.DEFAULT_NATAL_NARRATIVE_KERNEL_SYSTEM_PROMPT],
  ['natal_narrative_kernel_user', 'Natal Narrative Kernel User Prompt (Layer B)', 'DEFAULT_NATAL_NARRATIVE_KERNEL_USER_PROMPT', epd.DEFAULT_NATAL_NARRATIVE_KERNEL_USER_PROMPT],
  ['insights_investigation_system', 'Chart Insights Stage 1 Investigation System Prompt', 'DEFAULT_INSIGHTS_INVESTIGATION_SYSTEM_PROMPT', epd.DEFAULT_INSIGHTS_INVESTIGATION_SYSTEM_PROMPT],
  ['insights_investigation_user', 'Chart Insights Stage 1 Investigation User Prompt', 'DEFAULT_INSIGHTS_INVESTIGATION_USER_PROMPT', epd.DEFAULT_INSIGHTS_INVESTIGATION_USER_PROMPT],
  ['insights_understanding_system', 'Chart Insights Stage 2 Understanding System Prompt', 'DEFAULT_INSIGHTS_UNDERSTANDING_SYSTEM_PROMPT', epd.DEFAULT_INSIGHTS_UNDERSTANDING_SYSTEM_PROMPT],
  ['insights_understanding_user', 'Chart Insights Stage 2 Understanding User Prompt', 'DEFAULT_INSIGHTS_UNDERSTANDING_USER_PROMPT', epd.DEFAULT_INSIGHTS_UNDERSTANDING_USER_PROMPT],
] as const) {
  addAsset({
    id,
    displayName: name,
    category: 'insights_and_life_portrait',
    sourceFile: 'server/services/enginePromptDefaults.ts',
    sourceSymbol: sym,
    dbStorageHint: `platform_settings:engine_prompt_overrides.${id}`,
    runtimeStatus: 'AUXILIARY_FEATURE',
    scope: 'vedic',
    injectionStage: 'Chart Insights / Life Portrait generation (separate from live chat)',
    precedenceNote: 'Feeds Chart Insights pages which link into chat via Ask Council.',
    content: String(val),
  });
}

// Safety / AbuseGuard
addAsset({
  id: 'abuse_guard_prompt_extraction_refusal',
  displayName: 'Prompt Extraction Refusal Message',
  category: 'safety_privacy_security',
  sourceFile: 'server/services/abuseGuard.ts',
  sourceSymbol: 'PROMPT_EXTRACTION_REFUSAL',
  dbStorageHint: 'code_default only',
  runtimeStatus: 'ACTIVE_CODE_DEFAULT',
  scope: 'shared',
  injectionStage: 'Pre/post security filter (detectPromptExtractionAttempt / containsInternalPromptLeak)',
  precedenceNote: 'Hard safety refusal string — MUST RETAIN regardless of Master Prompt integration.',
  content: String(PROMPT_EXTRACTION_REFUSAL),
});
addAsset({
  id: 'abuse_guard_duplicate_chart_error',
  displayName: 'Duplicate Free Chart Network Error',
  category: 'safety_privacy_security',
  sourceFile: 'server/services/abuseGuard.ts',
  sourceSymbol: 'DUPLICATE_CHART_NETWORK_ERROR',
  dbStorageHint: 'code_default only',
  runtimeStatus: 'ACTIVE_CODE_DEFAULT',
  scope: 'shared',
  injectionStage: 'Profile activation abuse guard',
  precedenceNote: 'Hard abuse-control message (exempts pro/guru tiers).',
  content: String(DUPLICATE_CHART_NETWORK_ERROR),
});

// ALL_DEFAULT_PROMPTS (includes Council experts, Modes, Quick Tools, Legacy/Retired, and Formula/Priority Cartridges!)
const toolAndExpertPrompts = pd.ALL_DEFAULT_PROMPTS || [];
for (const p of toolAndExpertPrompts) {
  const legacySlugs = pd.LEGACY_VEDIC_SUBSYSTEM_SLUGS as Set<string> | string[] | undefined;
  const isLegacySlug = legacySlugs instanceof Set ? legacySlugs.has(p.slug) : Array.isArray(legacySlugs) ? legacySlugs.includes(p.slug) : false;
  const isLegacy =
    (p.category === 'formula_cartridge' || p.category === 'priority_rule' || isLegacySlug);
  const cat: PromptAssetRecord['category'] =
    p.category === 'tool'
      ? 'auxiliary_intelligence'
      : p.category === 'formula_cartridge' || p.category === 'priority_rule'
      ? 'legacy_or_isolated'
      : p.category === 'output' || p.category === 'language'
      ? 'presentation_and_formatting'
      : 'astrological_methodology';
  addAsset({
    id: `system_prompt_${p.category}_${p.slug}`,
    displayName: `System Prompt [${p.category}] — ${p.display_name || p.name || p.slug}`,
    category: cat,
    sourceFile: 'server/services/promptDefaults.ts',
    sourceSymbol: `ALL_DEFAULT_PROMPTS[slug="${p.slug}"]`,
    dbStorageHint: `system_prompts table (slug="${p.slug}", category="${p.category}")`,
    runtimeStatus: isLegacy ? 'LEGACY_OR_BYPASSED' : 'ACTIVE_CODE_DEFAULT',
    scope: /western|hellenistic|w_/i.test(p.slug) ? 'western' : p.category === 'tool' ? 'utility' : p.category === 'output' || p.category === 'language' ? 'shared' : 'vedic',
    injectionStage: p.category === 'tool' ? 'Quick Tools modal endpoint' : isLegacy ? 'Bypassed on Vedic Council Stage 2 (still active on Western / legacy / Life Portrait)' : 'Stage 3 / O12 EXPRESS — sanitizedExpertBody / mode recipe',
    precedenceNote: isLegacy ? 'Excluded from new Vedic Council path per geminiOrchestrator.ts:1285–1288; retained for Western & reference.' : `Default seed in system_prompts (is_active=${p.is_active !== false}).`,
    content: String(p.prompt_body ?? p.content ?? p.prompt ?? p.system_prompt ?? ''),
  });
}

// ---------- Scan Ask Council Entry Points Across Codebase ----------
const askCouncilHits: Array<{ file: string; line: number; snippet: string }> = [];
function scanDir(relDir: string) {
  const abs = path.join(ROOT, relDir);
  if (!fs.existsSync(abs)) return;
  for (const ent of fs.readdirSync(abs, { withFileTypes: true })) {
    if (ent.name === 'node_modules' || ent.name === '.git' || ent.name === 'dist') continue;
    const childRel = path.join(relDir, ent.name);
    if (ent.isDirectory()) scanDir(childRel);
    else if (/\.(ts|tsx)$/.test(ent.name)) {
      const txt = fs.readFileSync(path.join(ROOT, childRel), 'utf8');
      if (/buildAskCouncilUrl|buildAskCouncilPlanetPrompt|buildAskCouncilVideoPrompt|Ask Council/.test(txt)) {
        const lines = txt.split('\n');
        lines.forEach((ln, idx) => {
          if (/buildAskCouncilUrl|buildAskCouncilPlanetPrompt|buildAskCouncilVideoPrompt|askCouncilPrompt|handleAskCouncil|Ask Council/.test(ln)) {
            const contextStart = Math.max(0, idx - 1);
            const contextEnd = Math.min(lines.length, idx + 8);
            askCouncilHits.push({
              file: childRel,
              line: idx + 1,
              snippet: lines.slice(contextStart, contextEnd).join('\n').trim().slice(0, 600),
            });
          }
        });
      }
    }
  }
}
scanDir('components');
scanDir('lib');

// ---------- Export Structured Data Files (`data/`) ----------
const companionsRaw = cp.DEFAULT_COMPANION_PRESETS || [];
const companionSummary = companionsRaw.map((c: any) => ({
  slug: c.slug,
  name: c.name,
  companion_group: c.companion_group,
  is_active: c.is_active,
  chart_access: c.chart_access,
  skill_level: c.skill_level,
  advisory_mode: c.advisory_mode,
  chat_style: c.chat_style,
  temperature: c.temperature,
  model_id: c.model_id ?? null,
  has_v2_personality: Boolean(c.personality_v2_json),
  v2_ai_identity_disclosure: c.personality_v2_json?.ai_identity_disclosure ?? 'default',
  v2_has_signature_methodology: Boolean(c.personality_v2_json?.signature_methodology?.trim()),
  system_prompt_chars: String(c.system_prompt || '').length,
  backstory_chars: String(c.backstory || '').length,
}));

fs.writeFileSync(
  path.join(DATA_DIR, 'companion_roster_complete.json'),
  safeJson({
    exportedAt: new Date().toISOString(),
    provenance: 'code_default (server/services/companionPresets.ts — live DB companions table UNVERIFIED_EXTERNAL)',
    totalCount: companionsRaw.length,
    activeCount: companionsRaw.filter((c: any) => c.is_active !== false).length,
    consultantsOnlyMode: c2s.CONSULTANTS_ONLY_MODE,
    allowedChatStyles: epd.ALLOWED_CHAT_STYLES,
    defaultPersonalityV2Schema: c2s.DEFAULT_COMPANION_PERSONALITY_V2,
    defaultSpecializations: c2s.DEFAULT_COMPANION_SPECIALIZATIONS,
    runtimeConsumptionAudit: {
      signature_methodology: 'CONSUMED (companionEngine.ts:1917, 3295, 3321)',
      ai_identity_disclosure: 'CONSUMED (companionEngine.ts:2583–2587 — defaults to natural_immersion_honest_when_asked)',
      analytical_investigation_strategy: 'NOT PRESENT as dedicated column in lib/companionV2Schema.ts — lives in system_prompt / signature_methodology / O01–O12 overrides',
      verification_discipline: 'NOT PRESENT as dedicated column in lib/companionV2Schema.ts — governed globally by DEFAULT_COMPANION_NEUTRAL_VERIFICATION_PROMPT & O09–O10',
      case_memory_boundaries: 'GOVERNED by O11 C5 isolation (filterMemoryForCompanionC5 in server/services/orchestration/memory.ts)',
      temperature: 'CONSUMED (sanitized via sanitizeCompanionTemperature)',
      model_id: 'CONSUMED (per-companion override ahead of global consultation_model)',
    },
    rosterSummary: companionSummary,
    fullPresetsUnabridged: companionsRaw,
  }),
  'utf8'
);

fs.writeFileSync(
  path.join(DATA_DIR, 'formula_cartridges_vedic.json'),
  safeJson({
    exportedAt: new Date().toISOString(),
    provenance: 'code_default (server/services/formulaCartridgesSeed.ts)',
    runtimeStatus: 'BYPASSED on new Vedic Council Stage 2 (V2/K/Q/T/AT/O01-O12). Retained for reference, presets catalog, & lifePortrait/evidenceAssembler.',
    formulaCartridgesCount: fcs.FORMULA_CARTRIDGES_SEED.length,
    priorityRulesCount: fcs.PRIORITY_RULES_SEED.length,
    formulaCartridges: fcs.FORMULA_CARTRIDGES_SEED,
    priorityRules: fcs.PRIORITY_RULES_SEED,
  }),
  'utf8'
);

fs.writeFileSync(
  path.join(DATA_DIR, 'formula_cartridges_western.json'),
  safeJson({
    exportedAt: new Date().toISOString(),
    provenance: 'code_default (server/services/westernFormulaSeed.ts)',
    runtimeStatus: 'ACTIVE on Western/Hellenistic Council Stage 2 (westernContextSlicer.ts).',
    formulaCartridgesCount: wfs.WESTERN_FORMULA_CARTRIDGES_SEED.length,
    priorityRulesCount: wfs.WESTERN_PRIORITY_RULES_SEED.length,
    formulaCartridges: wfs.WESTERN_FORMULA_CARTRIDGES_SEED,
    priorityRules: wfs.WESTERN_PRIORITY_RULES_SEED,
  }),
  'utf8'
);

fs.writeFileSync(
  path.join(DATA_DIR, 'canonical_playbooks_complete.json'),
  safeJson({
    exportedAt: new Date().toISOString(),
    provenance: 'code_default (server/services/canonicalPlaybooks.ts)',
    count: cplay.CANONICAL_PLAYBOOKS.length,
    summary: cplay.getPlaybooksCatalogSummary(),
    playbooksUnabridged: cplay.CANONICAL_PLAYBOOKS,
  }),
  'utf8'
);

fs.writeFileSync(
  path.join(DATA_DIR, 'tool_prompts_complete.json'),
  safeJson({
    exportedAt: new Date().toISOString(),
    provenance: 'code_default (server/services/promptDefaults.ts)',
    toolPrompts: pd.TOOL_PROMPTS,
    modeOptions: pd.MODE_OPTIONS,
    outputOptions: pd.OUTPUT_OPTIONS,
    languageOptions: pd.LANGUAGE_OPTIONS,
    analysisLensOptions: pd.ANALYSIS_LENS_OPTIONS,
    expertOptions: pd.EXPERT_OPTIONS,
    legacyRetiredCouncilOptions: pd.LEGACY_RETIRED_COUNCIL_OPTIONS,
    legacyVedicSubsystemSlugs: pd.LEGACY_VEDIC_SUBSYSTEM_SLUGS,
  }),
  'utf8'
);

fs.writeFileSync(
  path.join(DATA_DIR, 'ask_council_entrypoints.json'),
  safeJson({
    exportedAt: new Date().toISOString(),
    urlBuilder: 'lib/vimshottariHelpers.ts:988 (buildAskCouncilUrl)',
    supportedQueryParams: ['pillar', 'new', 'expert', 'profileId', 'prompt', 'entityRef', 'formationId', 'chartVersion'],
    noteOnWhatPasses: 'Passes natural-language `prompt`, `profileId`, `expert`, and optional `entityRef`/`formationId`/`chartVersion`. Does NOT pass full displayed interpretation text, originating UI card JSON, or selected Time Tracker horizon slice/date unless embedded in `prompt` string.',
    totalMatches: askCouncilHits.length,
    hits: askCouncilHits,
  }),
  'utf8'
);

fs.writeFileSync(
  path.join(DATA_DIR, 'temporal_capabilities_inventory.json'),
  safeJson({
    exportedAt: new Date().toISOString(),
    capabilities: [
      {
        module: 'Time Tracker — Intraday Astronomy Engine',
        file: 'server/services/timeTracker/intradayAstronomy.ts',
        webPureZeroNode: true,
        paidApiRequired: false,
        dateRangeAndGranularity: 'Any local date, 24h Sunrise-to-Sunrise, 25 slices, 24 Planetary Horas, Rahu Kaal, Yamaganda, Gulika, Abhijit Muhurta, Moon Nakshatra/Pada/Tithi transitions, historical/future IANA TZ + DST',
        ephemerisMethod: 'NOAA/Meeus high-precision Sun/Moon + Schlyter planets (Sidereal Lahiri)',
        connectedToChatConsultation: false,
      },
      {
        module: 'Time Tracker — Multi-Horizon Projection Service',
        file: 'server/services/timeTracker/horizonProjectionService.ts',
        webPureZeroNode: true,
        paidApiRequired: false,
        dateRangeAndGranularity: 'Intraday (25 slices) | Week (15 slices) | Month (16 slices) | Year / 365d (13 slices) | 90-Year Lifetime (19 slices, 90×365.2422d). Evaluates K09 + T01–T05 + T03 retrogradeEpisodes + multi-instant ephemeris stub via buildMultiInstantEphemerisStub()!',
        connectedToChatConsultation: false,
        reuseOpportunity: 'HIGH — already computes multi-day/multi-year sidereal positions, exact contacts, and retrograde stations in pure TS with 0 paid APIs, completely disconnected from consultation Temporal .md!',
      },
      {
        module: 'Time Tracker — Personalised Almanac Service',
        file: 'server/services/timeTracker/almanacService.ts',
        webPureZeroNode: true,
        paidApiRequired: 'LLM only (OpenRouter, cached in migration 042 table, 15 credits default)',
        dateRangeAndGranularity: 'Daily / Weekly / Monthly prose briefings grounded in T01–T08 + life_context_json',
        connectedToChatConsultation: false,
      },
      {
        module: 'Daily Transits Service',
        file: 'server/services/dailyTransitsService.ts',
        webPureZeroNode: true,
        paidApiRequired: 'Optional FreeAstrologyAPI for today only; deterministic_ephemeris fallback',
        dateRangeAndGranularity: 'Single day (today) + slowTransitPairs + upcomingTransitionsText (cached in daily_transits)',
        connectedToChatConsultation: 'YES — injected redundantly as gocharFeedText on top of vedicTemporalMd §4.2!',
      },
      {
        module: 'Timing Radar',
        file: 'server/services/timingRadar.ts',
        webPureZeroNode: true,
        paidApiRequired: 'LLM optional for daily/monthly brief headlines',
        dateRangeAndGranularity: 'Today + Current Month + Dasha ladder + Saturn/Jupiter Lagna/Moon/SAV shifts',
        connectedToChatConsultation: 'NO (separate dashboard widget; shares natal/temporal snapshot store)',
      },
      {
        module: 'Consultation Temporal .md (Migration 044)',
        file: 'server/services/chartIntelligence/markdownRenderer.ts + temporalEvaluationService.ts',
        webPureZeroNode: true,
        paidApiRequired: false,
        dateRangeAndGranularity: 'Birth–100+ year Vimshottari MD/AD (§1.8), 5-level active stack + 4 upcoming transitions (§4.1), SINGLE-INSTANT Gochar (§4.2, H_WS currently "—"), T04/T05/T06–T08 capped at quarterly ceiling under simplified_local_fallback',
        connectedToChatConsultation: 'YES — loaded via loadConsultationMarkdownBundle (hardcoded mode: micro)',
      },
    ],
    intentLensesCatalog: INTENT_LENSES_CATALOG,
    domainMappings: { K08_TO_TIME_TRACKER_DOMAIN, TIME_TRACKER_TO_K08_DOMAIN },
  }),
  'utf8'
);

// ---------- Representative Assembled Runtime Requests (`chatbot_runtime_assemblies/`) ----------
const masterPromptPath = path.join(ROOT, 'public/assets/aistudio/Paste_December_19__2026_-_3_15AM_47be2b87');
const masterPromptText = fs.existsSync(masterPromptPath) ? fs.readFileSync(masterPromptPath, 'utf8') : '[Master Prompt file not found]';
const awMicroMd = readRel('scripts/experiments/output/chris4-aw.micro.md');
const awDomainMd = readRel('scripts/experiments/output/chris4-aw.domain_career.md');
const awFullMd = readRel('scripts/experiments/output/chris4-aw.full.md');
const awTempSplitIdx = awMicroMd.indexOf('## §4 Temporal');
const awMicroNatal = awTempSplitIdx > 0 ? awMicroMd.slice(0, awTempSplitIdx).trim() : awMicroMd;
const awMicroTemp = awTempSplitIdx > 0 ? awMicroMd.slice(awTempSplitIdx).trim() : '';
const awFullTempIdx = awFullMd.indexOf('## §4 Temporal');
const awFullNatal = awFullTempIdx > 0 ? awFullMd.slice(0, awFullTempIdx).trim() : awFullMd;
const awFullTemp = awFullTempIdx > 0 ? awFullMd.slice(awFullTempIdx).trim() : '';

const mockLivingCtx = 'User-stated context (synthetic fixture astroway_chris4): Exploring career direction & business consolidation during Jupiter Mahadasha. No medical/legal claims requested.';
const mockMemory = 'Prior session memory (synthetic): User previously asked about overall chart themes and prefers grounded plain-English explanations paired with technical evidence.';
const mockGochar = '[Synthetic Daily Transit Feed duplicate of §4.2]: Jupiter Leo 3.18° (R), Saturn Pis 13.98° (D), Mars Leo 12.77° (D), Rahu Cap 29.48° (R), Ketu Can 29.48° (R).';
const mockIsrBrief = '[Representative O05–O10 ISR Evidence Brief — truncated summary stub in offline export]: In live runtime this block duplicates key D1/D9/K10 verdicts, prerequisite gates, and active Dasha stack alongside `vedicMdBlock` (typically ~4–12 KB depending on depth/domain).';
const mockAnchors = 'Sun in Sagittarius H2, Moon in Taurus H7, Mars in Libra H12, Mercury in Scorpio H1, Jupiter in Capricorn H3 (Neecha Bhanga), Venus in Sagittarius H2, Saturn in Scorpio H1, Ascendant Scorpio.';
const vedicCouncilOutputContract = `VEDIC CONSULTATION OUTPUT CONTRACT:\nAnswer the user's question directly and thoroughly from the verified orchestration evidence brief. Respect K10 status, preserve tensions, and never fabricate missing placements or probabilities.`;

interface AssemblySpec {
  filename: string;
  title: string;
  scenario: string;
  executionPath: string;
  model: string;
  blocks: Array<{ source: string; duplicateOf?: string; conflictsWith?: string; content: string }>;
  userMessage: string;
}

const assemblies: AssemblySpec[] = [
  {
    filename: '01_standard_vedic_consultation.md',
    title: '01 — Standard Vedic Council Consultation (Current Runtime)',
    scenario: 'General Vedic question on active profile `astroway_chris4` (Detailed, Guided Bridge).',
    executionPath: 'geminiOrchestrator.ts:1542 -> loadConsultationMarkdownBundle(mode:"micro") -> orchestration/expression.ts:597–635',
    model: DEFAULT_OPENROUTER_MODEL,
    blocks: [
      { source: 'DEFAULT_CORE_COUNCIL_CONSTITUTION', content: epd.DEFAULT_CORE_COUNCIL_CONSTITUTION },
      { source: 'DEFAULT_CONVERSATIONAL_RULES', duplicateOf: 'DEFAULT_VEDIC_ANTI_CLICHE_RULES', content: ps.DEFAULT_CONVERSATIONAL_RULES },
      { source: 'DEFAULT_COMPANION_ANALYSIS_RESPONSE_STRATEGY_PROMPT (expression.ts:602)', content: oExpr.DEFAULT_COMPANION_ANALYSIS_RESPONSE_STRATEGY_PROMPT },
      { source: 'DEFAULT_VEDIC_TIER1_REASONING_LAWS', content: epd.DEFAULT_VEDIC_TIER1_REASONING_LAWS },
      { source: 'DEFAULT_VEDIC_ANTI_CLICHE_RULES', duplicateOf: 'DEFAULT_CONVERSATIONAL_RULES', content: epd.DEFAULT_VEDIC_ANTI_CLICHE_RULES },
      { source: 'DEFAULT_INTENT_OUTPUT_CONTRACTS.SOFT_HORIZON', content: epd.DEFAULT_INTENT_OUTPUT_CONTRACTS.SOFT_HORIZON },
      { source: 'DEFAULT_FLUENCY_INSTRUCTIONS.detailed_guided_bridge', content: epd.DEFAULT_FLUENCY_INSTRUCTIONS.detailed_guided_bridge },
      { source: 'DEFAULT_FORMAT_CONTRACTS.detailed', content: epd.DEFAULT_FORMAT_CONTRACTS.detailed },
      { source: 'DEFAULT_VEDIC_TURN_MODIFIER_PROMPT', content: epd.DEFAULT_VEDIC_TURN_MODIFIER_PROMPT },
      { source: 'VEDIC CONSULTATION OUTPUT CONTRACT (geminiOrchestrator.ts:1437)', content: vedicCouncilOutputContract },
      { source: 'livingContextText (synthetic)', content: mockLivingCtx },
      { source: 'profileMemoryText (synthetic)', content: mockMemory },
      { source: 'isrEvidenceBrief (O05–O10 stub)', duplicateOf: 'vedicMdBlock', content: mockIsrBrief },
      { source: 'vedicConsultationMarkdown (mode: "micro", Snapshot 044)', content: awMicroNatal },
      { source: 'vedicTemporalMarkdown (Snapshot 044)', content: awMicroTemp },
      { source: 'gocharFeedText (dailyTransitsService)', duplicateOf: 'vedicTemporalMarkdown §4.2', content: mockGochar },
      { source: 'authorizedAnchors (slice 0..16)', duplicateOf: 'vedicConsultationMarkdown §1.2', content: mockAnchors },
    ],
    userMessage: 'How is my overall career and financial direction shaping up over the next few years?',
  },
  {
    filename: '02_detailed_technical_consultation.md',
    title: '02 — Detailed Technical / Peer Audit Consultation (Current Runtime)',
    scenario: 'Practitioner-tier forensic technical question (`PEER_AUDIT` intent, Detailed mode). Notice runtime STILL hardcodes `mode: "micro"`!',
    executionPath: 'geminiOrchestrator.ts:1549 (mode hardcoded "micro") -> expression.ts:597–635',
    model: DEFAULT_OPENROUTER_MODEL,
    blocks: [
      { source: 'DEFAULT_CORE_COUNCIL_CONSTITUTION', content: epd.DEFAULT_CORE_COUNCIL_CONSTITUTION },
      { source: 'DEFAULT_CONVERSATIONAL_RULES', content: ps.DEFAULT_CONVERSATIONAL_RULES },
      { source: 'DEFAULT_VEDIC_TIER1_REASONING_LAWS', content: epd.DEFAULT_VEDIC_TIER1_REASONING_LAWS },
      { source: 'DEFAULT_VEDIC_ANTI_CLICHE_RULES', content: epd.DEFAULT_VEDIC_ANTI_CLICHE_RULES },
      { source: 'DEFAULT_INTENT_OUTPUT_CONTRACTS.PEER_AUDIT', content: epd.DEFAULT_INTENT_OUTPUT_CONTRACTS.PEER_AUDIT },
      { source: 'DEFAULT_FLUENCY_INSTRUCTIONS.detailed_practitioner', content: epd.DEFAULT_FLUENCY_INSTRUCTIONS.detailed_practitioner },
      { source: 'DEFAULT_FORMAT_CONTRACTS.detailed', content: epd.DEFAULT_FORMAT_CONTRACTS.detailed },
      { source: 'vedicConsultationMarkdown (HARDCODED "micro" — missing K06, K08 pathways, K10 catalog, Jaimini!)', content: awMicroNatal },
      { source: 'vedicTemporalMarkdown (Snapshot 044)', content: awMicroTemp },
    ],
    userMessage: 'Audit my Jupiter Neecha Bhanga, the four-planet dispositor loop, D9/D10 links, and KP 10th cusp sub-lord.',
  },
  {
    filename: '03_short_dual_view_consultation.md',
    title: '03 — Short / Dual-View Consultation (Current Runtime)',
    scenario: 'Short reply ON + collapsible `<<<TECH_BREAKDOWN>>>` wrapper.',
    executionPath: 'geminiOrchestrator.ts -> expression.ts (short + short_reply_breakdown_wrapper + dual_view)',
    model: DEFAULT_OPENROUTER_MODEL,
    blocks: [
      { source: 'DEFAULT_CORE_COUNCIL_CONSTITUTION', content: epd.DEFAULT_CORE_COUNCIL_CONSTITUTION },
      { source: 'DEFAULT_VEDIC_TIER1_REASONING_LAWS', content: epd.DEFAULT_VEDIC_TIER1_REASONING_LAWS },
      { source: 'DEFAULT_FLUENCY_INSTRUCTIONS.short_beginner', content: epd.DEFAULT_FLUENCY_INSTRUCTIONS.short_beginner },
      { source: 'DEFAULT_FORMAT_CONTRACTS.short', content: epd.DEFAULT_FORMAT_CONTRACTS.short },
      { source: 'DEFAULT_FORMAT_CONTRACTS.dual_view', content: epd.DEFAULT_FORMAT_CONTRACTS.dual_view },
      { source: 'DEFAULT_SHORT_REPLY_BREAKDOWN_WRAPPER', content: epd.DEFAULT_SHORT_REPLY_BREAKDOWN_WRAPPER },
      { source: 'vedicConsultationMarkdown (mode: "micro")', content: awMicroNatal },
      { source: 'vedicTemporalMarkdown', content: awMicroTemp },
    ],
    userMessage: 'In short, should I focus on stability or expansion right now?',
  },
  {
    filename: '04_timing_specific_consultation.md',
    title: '04 — Timing-Specific Consultation (Current Runtime)',
    scenario: 'Multi-clock timing question (`TIMING` intent). Notice `TIMING` contract demands Chara Dasha & Double Transit & Ingresses while `vedicTemporalMarkdown` is single-instant fallback!',
    executionPath: 'geminiOrchestrator.ts -> expression.ts (`TIMING` + `DEFAULT_TIMING_BRACKET_DATES_RULE` + `DEFAULT_TIMING_WIDGET_PLACEMENT_WRAPPER`)',
    model: DEFAULT_OPENROUTER_MODEL,
    blocks: [
      { source: 'DEFAULT_CORE_COUNCIL_CONSTITUTION', content: epd.DEFAULT_CORE_COUNCIL_CONSTITUTION },
      { source: 'DEFAULT_VEDIC_TIER1_REASONING_LAWS', content: epd.DEFAULT_VEDIC_TIER1_REASONING_LAWS },
      { source: 'DEFAULT_INTENT_OUTPUT_CONTRACTS.TIMING', conflictsWith: 'Single-instant fallback temporal sheet lacks Chara Dasha & future transit ingresses!', content: epd.DEFAULT_INTENT_OUTPUT_CONTRACTS.TIMING },
      { source: 'DEFAULT_TIMING_BRACKET_DATES_RULE', duplicateOf: 'Rule 7 inside DEFAULT_VEDIC_TIER1_REASONING_LAWS', content: ps.DEFAULT_TIMING_BRACKET_DATES_RULE },
      { source: 'DEFAULT_TIMING_WIDGET_PLACEMENT_WRAPPER', content: epd.DEFAULT_TIMING_WIDGET_PLACEMENT_WRAPPER },
      { source: 'vedicConsultationMarkdown (mode: "micro")', content: awMicroNatal },
      { source: 'vedicTemporalMarkdown (SINGLE-INSTANT 2026-12-15, H_WS=—, ceiling=quarterly)', content: awMicroTemp },
      { source: 'gocharFeedText (dailyTransitsService)', duplicateOf: 'vedicTemporalMarkdown §4.2', content: mockGochar },
    ],
    userMessage: 'Which of the next three years is best for launching a major business initiative?',
  },
  {
    filename: '05_conversational_followup.md',
    title: '05 — Conversational Follow-Up Turn',
    scenario: 'Follow-up turn referencing previous response with `14–20` verbatim turns + thread summary.',
    executionPath: 'geminiOrchestrator.ts -> expression.ts (`CONVERSATIONAL` + history window)',
    model: DEFAULT_OPENROUTER_MODEL,
    blocks: [
      { source: 'DEFAULT_CORE_COUNCIL_CONSTITUTION', content: epd.DEFAULT_CORE_COUNCIL_CONSTITUTION },
      { source: 'DEFAULT_CONVERSATIONAL_RULES', content: ps.DEFAULT_CONVERSATIONAL_RULES },
      { source: 'DEFAULT_INTENT_OUTPUT_CONTRACTS.CONVERSATIONAL', content: epd.DEFAULT_INTENT_OUTPUT_CONTRACTS.CONVERSATIONAL },
      { source: 'thread_memory_summary (compacted older turns, max 1600 chars)', content: '[Synthetic rolling thread summary: Earlier turns established Jupiter MD / Venus AD focus and Scorpio Lagna whole-sign framing.]' },
      { source: 'vedicConsultationMarkdown (mode: "micro")', content: awMicroNatal },
    ],
    userMessage: 'That resonates — how does that actually feel day to day?',
  },
  {
    filename: '06_deeper_analysis_submission.md',
    title: '06 — Deeper Analysis Suggestion Submission (with Hidden `technical_directive`)',
    scenario: 'User clicks one Deeper Analysis suggestion. `ChatWorkspace.tsx:4860` passes `item.technical_directive` as hidden instruction with `bypassClarification: true`.',
    executionPath: 'ChatWorkspace.tsx:4860 -> POST /api/chat/stream -> geminiOrchestrator.ts (`technicalDirective` injected into `effectiveDirectives`)',
    model: DEFAULT_OPENROUTER_MODEL,
    blocks: [
      { source: 'HIDDEN technical_directive (from Deeper Analysis item)', content: 'Check 2nd/11th house KP Cuspal Sub-Lords, Jupiter Neecha Bhanga cancellation in D9 Cancer, and Jupiter-Venus AD dispositor exchange before concluding wealth delivery.' },
      { source: 'DEFAULT_VEDIC_TIER1_REASONING_LAWS', content: epd.DEFAULT_VEDIC_TIER1_REASONING_LAWS },
      { source: 'DEFAULT_INTENT_OUTPUT_CONTRACTS.PEER_AUDIT', content: epd.DEFAULT_INTENT_OUTPUT_CONTRACTS.PEER_AUDIT },
      { source: 'vedicConsultationMarkdown (mode: "micro")', content: awMicroNatal },
      { source: 'vedicTemporalMarkdown', content: awMicroTemp },
    ],
    userMessage: 'Does Jupiter’s debilitation in my 3rd house limit wealth delivery even with Neecha Bhanga?',
  },
  {
    filename: '07_multi_select_suggestions.md',
    title: '07 — Multiple Selected Suggestions Submitted Together (Single Combined Call)',
    scenario: 'User multi-selects 3 suggestions (`MAX_BULK_SELECT=4` in `SuggestionsPanel.tsx:47`). `ChatWorkspace.tsx:4883–4906` merges texts into numbered list AND joins `technical_directive` values with `" | "` into ONE combined request!',
    executionPath: 'SuggestionsPanel.tsx:228 -> ChatWorkspace.tsx:4883 (`handleInsertSuggestions`) -> ONE POST /api/chat/stream call',
    model: DEFAULT_OPENROUTER_MODEL,
    blocks: [
      { source: 'COMBINED pendingTechnicalDirective (" | " joined)', content: 'Check Jupiter-Mars-Saturn-Venus dispositor loop reachability | Compare Mercury (H1, lord H8/11) vs Saturn (H1, lord H3/4) for authority | Inspect Venus AD (2026-04..2028-12) H7/12 commercialization vs H2 wealth.' },
      { source: 'DEFAULT_CORE_COUNCIL_CONSTITUTION', content: epd.DEFAULT_CORE_COUNCIL_CONSTITUTION },
      { source: 'DEFAULT_VEDIC_TIER1_REASONING_LAWS', content: epd.DEFAULT_VEDIC_TIER1_REASONING_LAWS },
      { source: 'vedicConsultationMarkdown (mode: "micro")', content: awMicroNatal },
    ],
    userMessage: '1. Investigate whether the four-planet dispositor loop slows Jupiter’s wealth delivery.\n2. Compare Mercury and Saturn as sources of professional authority.\n3. Check what shifts financially during Jupiter–Venus Antardasha.',
  },
  {
    filename: '08_ask_council_cross_module.md',
    title: '08 — Ask Council Request Originating From Another Module',
    scenario: 'User clicks "Ask Council" from Dasha Explorer / Life Portrait / Time Tracker (`buildAskCouncilUrl` in `lib/vimshottariHelpers.ts:988`).',
    executionPath: 'Module UI -> `/app/chat?pillar=council&new=1&expert=vedic_astrologer&profileId=...&prompt=...&entityRef=...` -> ChatWorkspace.tsx:1294–1445 -> normal Council stream',
    model: DEFAULT_OPENROUTER_MODEL,
    blocks: [
      { source: 'URL Query Payload (actual fields passed)', content: 'pillar=council&new=1&expert=vedic_astrologer&profileId=astroway_chris4&entityRef=planet:Jupiter&chartVersion=v2&prompt=Interpret+this+Vimshottari+period...' },
      { source: 'NOTE ON MISSING CONTEXT', content: 'Originating card UI interpretation prose, Time Tracker horizon slice, and specific rendered table values are NOT passed separately — only the natural-language prompt and optional entityRef/formationId/chartVersion.' },
      { source: 'DEFAULT_CORE_COUNCIL_CONSTITUTION', content: epd.DEFAULT_CORE_COUNCIL_CONSTITUTION },
      { source: 'vedicConsultationMarkdown (mode: "micro")', content: awMicroNatal },
    ],
    userMessage: 'Interpret this Vimshottari period (Jupiter MD / Venus AD, 2026-04-14 to 2028-12-13) for my career and finances.',
  },
  {
    filename: '09_deep_audit.md',
    title: '09 — Deep Audit (4 Parallel Lenses + Adjudicator Mandate)',
    scenario: 'Explicit `deepAudit: true` mode (`deepCouncilAudit.ts` — 4 isolated lens calls + Tier 1 Rule 10 Adjudicator synthesis).',
    executionPath: 'POST /api/chat/stream (deepAudit=true) -> deepCouncilAudit.ts (`buildDeepAuditLensPrompts`) -> 4 parallel LLM calls + 1 synthesis call',
    model: DEFAULT_OPENROUTER_MODEL,
    blocks: [
      { source: 'Lens 1 — parashari_divisional', content: epd.DEFAULT_DEEP_AUDIT_LENSES.parashari_divisional },
      { source: 'Lens 2 — kp_nadi', content: epd.DEFAULT_DEEP_AUDIT_LENSES.kp_nadi },
      { source: 'Lens 3 — multi_clock_timing', content: epd.DEFAULT_DEEP_AUDIT_LENSES.multi_clock_timing },
      { source: 'Lens 4 — contrarian_auditor', content: epd.DEFAULT_DEEP_AUDIT_LENSES.contrarian_auditor },
      { source: 'Synthesis Adjudicator — DEFAULT_DEEP_AUDIT_ADJUDICATOR_MANDATE', content: epd.DEFAULT_DEEP_AUDIT_ADJUDICATOR_MANDATE },
    ],
    userMessage: 'Run a full forensic deep audit on my career prospects in Jupiter–Venus.',
  },
  {
    filename: '10_clarity_helper.md',
    title: '10 — Clarity Off-Record Sidekick Helper',
    scenario: 'Off-record helper tab (NO birth chart, NO memory writes, NO Suggestions).',
    executionPath: 'Clarity endpoint -> DEFAULT_CLARITY_HELPER_SYSTEM_PROMPT',
    model: DEFAULT_OPENROUTER_MODEL,
    blocks: [
      { source: 'DEFAULT_CLARITY_HELPER_SYSTEM_PROMPT', content: epd.DEFAULT_CLARITY_HELPER_SYSTEM_PROMPT },
    ],
    userMessage: 'What is the difference between Mahadasha and Antardasha, and how should I ask the Council about mine?',
  },
  {
    filename: '11_chart_skilled_companion.md',
    title: '11 — Chart-Skilled Companion Consultation (e.g. Dev)',
    scenario: 'Chart-skilled Companion on shared O01–O12 orchestration runtime (`geminiOrchestrator.ts:1874`, also hardcoded `mode: "micro"`!).',
    executionPath: 'geminiOrchestrator.ts:1759–1895 -> loadConsultationMarkdownBundle(mode:"micro") -> expression.ts',
    model: DEFAULT_OPENROUTER_MODEL,
    blocks: [
      { source: 'DEFAULT_COMPANION_CONSTITUTION', content: epd.DEFAULT_COMPANION_CONSTITUTION },
      { source: 'DEFAULT_COMPANION_EMPATHY_FIRST_GUARDRAIL', content: epd.DEFAULT_COMPANION_EMPATHY_FIRST_GUARDRAIL },
      { source: 'DEFAULT_COMPANION_REALISM_BASELINE', content: epd.DEFAULT_COMPANION_REALISM_BASELINE },
      { source: 'DEFAULT_COMPANION_CHART_PRESENCE_PROMPT', content: epd.DEFAULT_COMPANION_CHART_PRESENCE_PROMPT },
      { source: 'Companion Preset System Prompt (first active chart-skilled preset — full text in companion_roster_complete.json)', content: String((companionsRaw.find((c: any) => c.slug === 'dev') || companionsRaw[0])?.system_prompt || '') },
      { source: 'vedicConsultationMarkdown (mode: "micro")', content: awMicroNatal },
      { source: 'vedicTemporalMarkdown', content: awMicroTemp },
    ],
    userMessage: 'I feel like I’ve been working hard for years with slow visible returns. What does this season want from me?',
  },
  {
    filename: '12_suggestions_stage4_and_loadmore.md',
    title: '12 — Suggestions Generation (Inline Contract vs Stage 4 Aligned vs Load More)',
    scenario: 'Side-by-side exact prompts sent for decoupled Stage 4 (`suggestionEngine.ts:780`), Fast Load More (`suggestionEngine.ts:1012`), AND legacy inline block (`geminiOrchestrator.ts:967`).',
    executionPath: `USE_DECOUPLED_STAGE4_SUGGESTIONS=${USE_DECOUPLED_STAGE4_SUGGESTIONS} -> chat.ts:5338 (Stage 4) / chat.ts:5937 (Load More)`,
    model: 'utility_model (default: ' + DEFAULT_OPENROUTER_MODEL + ')',
    blocks: [
      { source: 'DEFAULT_STAGE4_ALIGNED_SUGGESTIONS_PROMPT (Primary Vedic Post-Turn)', content: epd.DEFAULT_STAGE4_ALIGNED_SUGGESTIONS_PROMPT },
      { source: 'DEFAULT_STAGE4_FAST_MORE_SUGGESTIONS_PROMPT (POST /messages/:id/suggestions/more)', content: epd.DEFAULT_STAGE4_FAST_MORE_SUGGESTIONS_PROMPT },
      { source: 'DEFAULT_FOLLOWUPS_RULES (Admin style block)', content: ps.DEFAULT_FOLLOWUPS_RULES },
      { source: 'DEFAULT_DEEPER_ANALYSIS_RULES (Admin style block)', content: ps.DEFAULT_DEEPER_ANALYSIS_RULES },
      { source: 'ACTUAL STAGE 4 DATA ENVELOPE NOTE', content: 'Stage 4 receives ONLY: Playbook ID, Domain, Convergence Band, userQuestion(600 chars), assistantAnswer(1500 chars), playbook nextHops, and legacy stage2Pkg unusedContradictions. It does NOT receive Hybrid .md, K06 findings, K08 pathways, or K10 catalog!' },
    ],
    userMessage: '[Triggered automatically post-turn or on "Load more" click]',
  },
  {
    filename: '13_proposed_master_prompt_single_pass.md',
    title: '13 — [HYPOTHETICAL OFFLINE ONLY] Proposed Master Prompt v1.0 Single-Pass Assembly',
    scenario: 'Offline comparison assembly ONLY — NOT active in production. Shows clean lean single-call assembly with `AW Full` (testing reference) and zero duplicate `isrBrief`/`gocharFeedText`.',
    executionPath: 'HYPOTHETICAL: executionMode="single_pass" + mode="full" + Master Prompt v1.0 + thin presentation/safety tail',
    model: DEFAULT_OPENROUTER_MODEL,
    blocks: [
      { source: 'Master System Prompt v1.0 (Paste_December_19__2026_-_3_15AM_47be2b87)', content: masterPromptText },
      { source: 'RETAINED SEPARATE SAFETY REFUSAL', content: PROMPT_EXTRACTION_REFUSAL },
      { source: 'RETAINED SEPARATE PRESENTATION RULE (candidate)', content: ps.DEFAULT_TIMING_BRACKET_DATES_RULE },
      { source: 'RETAINED SEPARATE FLUENCY DIRECTIVE (example: detailed_guided_bridge)', content: epd.DEFAULT_FLUENCY_INSTRUCTIONS.detailed_guided_bridge },
      { source: 'livingContextText (synthetic)', content: mockLivingCtx },
      { source: 'profileMemoryText (synthetic)', content: mockMemory },
      { source: 'vedicConsultationMarkdown (mode: "full" — testing reference)', content: awFullNatal },
      { source: 'vedicTemporalMarkdown (full — Snapshot 044)', content: awFullTemp },
    ],
    userMessage: 'How is my overall career and financial direction shaping up over the next few years?',
  },
];

const assemblyManifest: Array<Record<string, unknown>> = [];
for (const a of assemblies) {
  const fullCombined = a.blocks.map((b) => b.content).join('\n\n---\n\n') + `\n\nUSER: ${a.userMessage}`;
  const m = measureText(fullCombined);
  const blockRows = a.blocks.map((b, i) => {
    const bm = measureText(b.content);
    return {
      order: i + 1,
      source: b.source,
      duplicateOf: b.duplicateOf || null,
      conflictsWith: b.conflictsWith || null,
      ...bm,
    };
  });
  assemblyManifest.push({
    file: a.filename,
    title: a.title,
    executionPath: a.executionPath,
    model: a.model,
    blocksCount: a.blocks.length,
    duplicateBlocksCount: a.blocks.filter((b) => b.duplicateOf).length,
    conflictBlocksCount: a.blocks.filter((b) => b.conflictsWith).length,
    totals: m,
    blocks: blockRows,
  });

  const md = [
    `# ${a.title}`,
    '',
    `- **Scenario:** ${a.scenario}`,
    `- **Execution Path:** \`${a.executionPath}\``,
    `- **Model:** \`${a.model}\``,
    `- **Total Measured Size:** \`${m.bytes.toLocaleString()} bytes\` | \`${m.chars.toLocaleString()} chars\` | \`${m.words.toLocaleString()} words\` | \`${m.lines.toLocaleString()} lines\``,
    `- **Transparent Token Estimates *(no local BPE tokenizer installed in package.json)*:** \`~${m.est_tokens_chars_div_4.toLocaleString()}\` (\`chars/4\`) | \`~${m.est_tokens_bytes_div_3_5.toLocaleString()}\` (\`bytes/3.5\`) | \`~${m.est_tokens_words_x_1_35.toLocaleString()}\` (\`words×1.35\`)`,
    '',
    '## Block Ordering & Source Annotations',
    '| # | Source Block | Bytes | ~Tokens (`chars/4`) | Duplicate / Conflict Note |',
    '| ---: | :--- | ---: | ---: | :--- |',
    ...blockRows.map(
      (b) =>
        `| ${b.order} | ${b.source} | ${b.bytes.toLocaleString()} | ~${b.est_tokens_chars_div_4.toLocaleString()} | ${[b.duplicateOf ? `DUP of ${b.duplicateOf}` : '', b.conflictsWith ? `CONFLICT: ${b.conflictsWith}` : ''].filter(Boolean).join('; ') || '—'} |`
    ),
    '',
    '## Full Assembled Payload (Verbatim, Unabridged)',
    ...a.blocks.flatMap((b, i) => [
      `### Block ${i + 1}: ${b.source}`,
      ...(b.duplicateOf ? [`> **Duplication flag:** Overlaps with \`${b.duplicateOf}\`.`] : []),
      ...(b.conflictsWith ? [`> **Conflict flag:** ${b.conflictsWith}`] : []),
      mdCodeBlock(b.content, 'markdown'),
      '',
    ]),
    '## User Message',
    mdCodeBlock(a.userMessage, 'text'),
    '',
  ].join('\n');

  writeOut(`chatbot_runtime_assemblies/${a.filename}`, md);
}

writeOut('chatbot_runtime_assemblies/manifest.json', safeJson({
  generatedAt: new Date().toISOString(),
  fixture: 'astroway_chris4 (synthetic/authorised test fixture — zero customer data)',
  tokenizerInstalledInPackageJson: false,
  note: 'Token counts are explicit ratio estimates (chars/4, bytes/3.5, words*1.35).',
  assemblies: assemblyManifest,
}));

// ---------- Dedicated Complete Machine-Readable Export: chatbot_configuration_complete.json ----------
const configExport = {
  schema: 'cosmic_council.complete_chatbot_audit_export.v1',
  exportedAt: new Date().toISOString(),
  provenanceNote: 'VERIFIED_CODE_DEFAULTS from repository disk. Live Supabase DB overrides (system_prompts, platform_settings, companions, recipes, Migration 044 columns) are UNVERIFIED_EXTERNAL — see live_configuration_export_guide.md.',
  secretsIncluded: false,
  customerDataIncluded: false,
  modelDefaults: {
    DEFAULT_OPENROUTER_MODEL,
    RETIRED_OPENROUTER_MODEL_IDS,
    BUILTIN_MODEL_SUGGESTIONS: ps.BUILTIN_MODEL_SUGGESTIONS,
  },
  suggestionsFeatureFlag: {
    USE_DECOUPLED_STAGE4_SUGGESTIONS,
    maxBulkSelectUi: 4,
    askLaterCapPerConversation: 50,
  },
  defaultAiSettings: scrubSecrets(ps.DEFAULT_AI_SETTINGS),
  defaultChatbotConfig: ps.DEFAULT_CHATBOT_CONFIG,
  defaultSuggestionsConfig: ps.DEFAULT_SUGGESTIONS_CONFIG,
  defaultBirthChartConversionConfig: ps.DEFAULT_BIRTH_CHART_CONVERSION_CONFIG,
  defaultMiniAppsConfig: ps.DEFAULT_MINI_APPS_CONFIG,
  defaultPricingConfig: ps.DEFAULT_PRICING_CONFIG,
  defaultLifePortraitConfig: ps.DEFAULT_LIFE_PORTRAIT_ADMIN_CONFIG,
  guideCatalogMeta: epd.ALL_GUIDE_CATALOG_META,
  guideSlugs: epd.GUIDE_SLUGS,
  allowedChatStyles: epd.ALLOWED_CHAT_STYLES,
  defaultModularRulesByGuide: Object.fromEntries(
    epd.GUIDE_SLUGS.map((slug: any) => [slug, ps.buildDefaultModularRulesForGuide(slug, '')])
  ),
  enginePromptDefaultsBundle: ps.getEnginePromptDefaultsBundle(),
  promptAssetsCount: promptAssets.length,
  promptAssets,
  companionSchema: {
    consultantsOnlyMode: c2s.CONSULTANTS_ONLY_MODE,
    defaultPersonalityV2: c2s.DEFAULT_COMPANION_PERSONALITY_V2,
    defaultSpecializations: c2s.DEFAULT_COMPANION_SPECIALIZATIONS,
    totalPresets: companionsRaw.length,
    note: 'Full unabridged 65-companion presets stored in data/companion_roster_complete.json to keep top-level JSON nimble.',
  },
  externalDataFiles: [
    'data/companion_roster_complete.json',
    'data/formula_cartridges_vedic.json',
    'data/formula_cartridges_western.json',
    'data/canonical_playbooks_complete.json',
    'data/tool_prompts_complete.json',
    'data/ask_council_entrypoints.json',
    'data/temporal_capabilities_inventory.json',
  ],
};
writeOut('chatbot_configuration_complete.json', safeJson(configExport));

// ---------- Dedicated Lossless Human-Readable Library: chatbot_prompt_library.md ----------
const categoriesOrder: Array<[PromptAssetRecord['category'], string]> = [
  ['astrological_reasoning', 'A. Astrological Reasoning & Adjudication Laws'],
  ['astrological_methodology', 'B. Astrological Methodologies, Deep Audit Lenses & Expert System Prompts'],
  ['interpretive_heuristics', 'C. Timing & Interpretive Heuristics (incl. Dasha Sandhi <10%, Turn Modifiers)'],
  ['conversational_behaviour', 'D. Conversational Naturalness, Voice & Anti-Cliché Guardrails'],
  ['presentation_and_formatting', 'E. Presentation, Fluency Ladder, Format & Paired-Date Contracts'],
  ['application_integration', 'F. Application Integration (Stage 1 Router, Timing Widget Placement)'],
  ['auxiliary_intelligence', 'G. Auxiliary Intelligence (Suggestions, Clarity, Memory, Quick Tools)'],
  ['companion_global', 'H. Companions Global Instructions, Guardrails, Skill & Group Configs'],
  ['orchestration_o01_o12', 'I. O01–O12 Orchestration Runtime Prompts'],
  ['insights_and_life_portrait', 'J. Chart Insights & Natal Narrative Kernel Prompts'],
  ['safety_privacy_security', 'K. Safety, Privacy, Anti-Extraction & Abuse Controls'],
  ['legacy_or_isolated', 'L. Legacy / Bypassed Vedic Formula & Priority Cartridges (Reference — Full JSON in data/)'],
];

const libLines: string[] = [
  '# CosmicCouncil — Complete Unabridged Chatbot Prompt Library',
  '',
  `> **Lossless code-default export** generated \`${new Date().toISOString()}\`. **${promptAssets.length} total prompt assets**, zero truncation, zero paraphrasing. Live Supabase DB overrides are \`UNVERIFIED_EXTERNAL\` — see \`live_configuration_export_guide.md\`.`,
  '> Note: Full 65-companion presets are in `data/companion_roster_complete.json`; unabridged Vedic/Western formula cartridges are also mirrored in `data/formula_cartridges_{vedic,western}.json`; canonical playbooks are in `data/canonical_playbooks_complete.json`.',
  '',
  '## Table of Contents',
  ...categoriesOrder.map(([cat, label]) => {
    const count = promptAssets.filter((a) => a.category === cat).length;
    return `- **${label}** (${count} assets)`;
  }),
  '',
];

for (const [cat, label] of categoriesOrder) {
  const items = promptAssets.filter((a) => a.category === cat);
  if (items.length === 0) continue;
  libLines.push(`## ${label}`, '');
  for (const item of items) {
    libLines.push(
      `### ${item.displayName}`,
      `- **ID:** \`${item.id}\` | **Scope:** \`${item.scope}\` | **Status:** \`${item.runtimeStatus}\``,
      `- **Source:** \`${item.sourceFile}\` → \`${item.sourceSymbol}\``,
      `- **DB Storage Hint:** \`${item.dbStorageHint}\``,
      `- **Injection Stage:** ${item.injectionStage}`,
      `- **Notes / Precedence:** ${item.precedenceNote}`,
      `- **Size:** \`${item.metrics.bytes.toLocaleString()} bytes\` | \`${item.metrics.words.toLocaleString()} words\` | \`~${item.metrics.est_tokens_chars_div_4.toLocaleString()} tok (chars/4 est.)\``,
      '',
      mdCodeBlock(item.content, item.content.trim().startsWith('{') || item.content.trim().startsWith('[') ? 'json' : 'text'),
      ''
    );
  }
}
writeOut('chatbot_prompt_library.md', libLines.join('\n'));

// ---------- chatbot_configuration_index.md ----------
const cfgIdxLines: string[] = [
  '# CosmicCouncil — Chatbot Configuration & Asset Index',
  '',
  `Generated \`${new Date().toISOString()}\` | **${promptAssets.length} prompt assets** | **${companionsRaw.length} companion presets** | **${cplay.CANONICAL_PLAYBOOKS.length} canonical playbooks** | **${fcs.FORMULA_CARTRIDGES_SEED.length} Vedic + ${wfs.WESTERN_FORMULA_CARTRIDGES_SEED.length} Western formula cartridges**.`,
  '',
  '> **Provenance reminder:** Every entry below reflects **verified code defaults (`IMPLEMENTED`)**. Live Supabase overrides remain `UNVERIFIED_EXTERNAL`. Token counts are transparent ratio estimates (`chars/4`; no local BPE tokenizer package is installed in `package.json`).',
  '',
  '## Complete Prompt Asset Register',
  '| ID | Display Name | Category | Scope | Status | Source | Bytes | ~Tok (`c/4`) |',
  '| :--- | :--- | :--- | :---: | :--- | :--- | ---: | ---: |',
  ...promptAssets.map(
    (a) =>
      `| \`${a.id}\` | ${a.displayName.replace(/\|/g, '/')} | \`${a.category}\` | \`${a.scope}\` | \`${a.runtimeStatus}\` | \`${a.sourceFile}\` | ${a.metrics.bytes.toLocaleString()} | ~${a.metrics.est_tokens_chars_div_4.toLocaleString()} |`
  ),
  '',
  '## Global Default Settings (`server/services/platformSettings.ts`)',
  '| Setting | Default Value | Storage Key | Operational Status |',
  '| :--- | :--- | :--- | :--- |',
  `| \`DEFAULT_OPENROUTER_MODEL\` | \`${DEFAULT_OPENROUTER_MODEL}\` | \`platform_settings:ai_settings\` | \`ACTIVE\` |`,
  `| \`jev_classifier_enabled\` | \`${ps.DEFAULT_AI_SETTINGS.jev_classifier_enabled}\` (\`${ps.DEFAULT_AI_SETTINGS.jev_model}\`) | \`platform_settings:ai_settings\` | \`ACTIVE\` |`,
  `| \`chatbot_pipeline_logging_enabled\` | \`${ps.DEFAULT_AI_SETTINGS.chatbot_pipeline_logging_enabled}\` | \`platform_settings:ai_settings\` | \`ACTIVE\` |`,
  `| \`admin_inspector_capture_enabled\` | \`${ps.DEFAULT_AI_SETTINGS.admin_inspector_capture_enabled}\` | \`platform_settings:ai_settings\` | \`ACTIVE\` |`,
  `| \`token_limits.chat_short / chat_detailed / companion_detailed / utility / max_history_turns\` | \`${ps.DEFAULT_AI_SETTINGS.token_limits.chat_short} / ${ps.DEFAULT_AI_SETTINGS.token_limits.chat_detailed} / ${ps.DEFAULT_AI_SETTINGS.token_limits.companion_detailed} / ${ps.DEFAULT_AI_SETTINGS.token_limits.utility} / ${ps.DEFAULT_AI_SETTINGS.token_limits.max_history_turns}\` | \`platform_settings:ai_settings.token_limits\` | \`ACTIVE\` |`,
  `| \`orchestration_stage_models\` | all \`null\` (falls back to consultation/utility model) | \`platform_settings:ai_settings.orchestration_stage_models\` | \`ACTIVE\` |`,
  `| \`USE_DECOUPLED_STAGE4_SUGGESTIONS\` | \`${USE_DECOUPLED_STAGE4_SUGGESTIONS}\` | Code constant \`vedicAstrologerEngine.ts:33\` | \`ACTIVE\` (switches inline vs Stage 4) |`,
  `| \`suggestions_config.max_followups / max_deeper_analysis\` | \`${ps.DEFAULT_SUGGESTIONS_CONFIG.max_followups} / ${ps.DEFAULT_SUGGESTIONS_CONFIG.max_deeper_analysis}\` | \`platform_settings:suggestions_config\` | \`ACTIVE\` |`,
  `| \`MAX_BULK_SELECT\` | \`4\` | Code constant \`SuggestionsPanel.tsx:47\` | \`ACTIVE\` |`,
  `| \`ask_later_json\` cap | \`50\` items / conversation | \`conversations.ask_later_json\` | \`ACTIVE\` |`,
  `| \`CONSULTANTS_ONLY_MODE\` | \`${c2s.CONSULTANTS_ONLY_MODE}\` | Code constant \`lib/companionV2Schema.ts\` | \`ACTIVE\` |`,
  `| \`chatbot_config.features\` | \`${JSON.stringify(ps.DEFAULT_CHATBOT_CONFIG.features)}\` | \`platform_settings:chatbot_config.features\` | \`ACTIVE\` |`,
  `| \`chatbot_config.default_expert / mode / output / language\` | \`${ps.DEFAULT_CHATBOT_CONFIG.default_expert} / ${ps.DEFAULT_CHATBOT_CONFIG.default_mode} / ${ps.DEFAULT_CHATBOT_CONFIG.default_output} / ${ps.DEFAULT_CHATBOT_CONFIG.default_language}\` | \`platform_settings:chatbot_config\` | \`ACTIVE\` |`,
  '',
  '## Companions Field Wiring Status (`lib/companionV2Schema.ts` vs `companionEngine.ts`)',
  '| Field / Concept | Stored in Schema? | Consumed at Runtime? | Where / Caveat |',
  '| :--- | :---: | :---: | :--- |',
  '| `signature_methodology` | YES | YES | `companionEngine.ts:1917, 3295, 3321` |',
  '| `ai_identity_disclosure` | YES | YES | `companionEngine.ts:2583–2587` (default: `natural_immersion_honest_when_asked` — **not** always upfront!) |',
  '| `system_prompt` / `backstory` / `core_identity` / `linguistic_fingerprints` / `conversational_habits` | YES | YES | `companionEngine.ts` prompt builder |',
  '| `temperature` / `model_id` / `chat_style` | YES | YES | Per-companion overrides |',
  '| `analytical_investigation_strategy` | NO (no dedicated V2 column) | N/A | Only via `system_prompt` / `signature_methodology` / `O01–O12` global overrides |',
  '| `verification_discipline` | NO (no dedicated V2 column) | Global only | `DEFAULT_COMPANION_NEUTRAL_VERIFICATION_PROMPT` + `O09–O10` |',
  '| `case_memory_boundaries` (C5 isolation) | Global/mode policy | YES | `filterMemoryForCompanionC5` (`orchestration/memory.ts`) |',
  '',
];
writeOut('chatbot_configuration_index.md', cfgIdxLines.join('\n'));

// ---------- 01_intellectual_asset_inventory.md ----------
writeOut('01_intellectual_asset_inventory.md', cfgIdxLines.join('\n').replace(
  '# CosmicCouncil — Chatbot Configuration & Asset Index',
  '# 01 — Intellectual Asset Inventory'
));

// ---------- 02_complete_prompt_library.md ----------
writeOut('02_complete_prompt_library.md', [
  '# 02 — Complete Prompt Library (Index & Lossless Links)',
  '',
  'To avoid bloating the bundle with duplicate multi-megabyte copies while keeping every single word **100% unabridged and lossless**, the complete original prompt texts live in:',
  '',
  '1. **[`chatbot_prompt_library.md`](./chatbot_prompt_library.md)** — Complete, unabridged verbatim text of all **' + promptAssets.length + '** prompt assets (Constitutions, Tier-1 Laws, Anti-Cliché, Conversational, Timing Brackets, Intent Contracts, Fluency Ladder, Format Contracts, Stage 1 Router, Stage 4 & Load More Suggestions, Deep Audit Lenses & Adjudicator, Clarity, Companions Globals, Memory Extractors, O01–O12 Runtime Prompts, Chart Insights/Narrative Kernels, Safety/AbuseGuard, and `ALL_DEFAULT_PROMPTS`).',
  '2. **[`chatbot_configuration_complete.json`](./chatbot_configuration_complete.json)** — Machine-readable lossless JSON mirroring every asset + settings bundle + default modular rules + guide metadata.',
  '3. **[`data/companion_roster_complete.json`](./data/companion_roster_complete.json)** — All **' + companionsRaw.length + '** unabridged Companion presets (`system_prompt`, `backstory`, `personality_v2_json`, etc.).',
  '4. **[`data/formula_cartridges_vedic.json`](./data/formula_cartridges_vedic.json)** — Unabridged **' + fcs.FORMULA_CARTRIDGES_SEED.length + '** Vedic Formula Cartridges & **' + fcs.PRIORITY_RULES_SEED.length + '** Priority Rules (historical/reference; bypassed on new Vedic Council Stage 2).',
  '5. **[`data/formula_cartridges_western.json`](./data/formula_cartridges_western.json)** — Unabridged **' + wfs.WESTERN_FORMULA_CARTRIDGES_SEED.length + '** Western Formula Cartridges & **' + wfs.WESTERN_PRIORITY_RULES_SEED.length + '** Priority Rules (ACTIVE on Western Council).',
  '6. **[`data/canonical_playbooks_complete.json`](./data/canonical_playbooks_complete.json)** — All **' + cplay.CANONICAL_PLAYBOOKS.length + '** Canonical Playbooks.',
  '7. **[`data/tool_prompts_complete.json`](./data/tool_prompts_complete.json)** — Question Generator, Expander, Optimizer + Mode/Output/Language/Lens/Expert option catalogs.',
  '',
].join('\n'));

// ---------- 03_configuration_and_feature_inventory.md ----------
writeOut('03_configuration_and_feature_inventory.md', [
  '# 03 — Configuration & Feature Inventory',
  '',
  '## Administration Surfaces & Existing Export Endpoints',
  '| Admin Area | Primary Read/Export Endpoints (`server/routes/admin.ts`) | Storage | Provenance |',
  '| :--- | :--- | :--- | :--- |',
  '| **Chatbot Experience & Controls** | `GET /api/admin/settings/chatbot`, `GET /api/admin/settings/chatbot/export?scope=all&includeDefaults=1`, `GET /api/admin/chatbot-settings/runtime-manifest` | `platform_settings` | Code defaults verified; live DB `UNVERIFIED_EXTERNAL` |',
  '| **Prompt Library** | `GET /api/admin/prompts` | `system_prompts` | Code defaults in `promptDefaults.ts`; live DB `UNVERIFIED_EXTERNAL` |',
  '| **AI Settings & Stage Models** | `GET /api/admin/settings/ai`, `GET /api/admin/settings/ai/overrides` | `platform_settings` | Secrets masked; live DB `UNVERIFIED_EXTERNAL` |',
  '| **Suggestions Config** | `GET /api/admin/settings/suggestions` | `platform_settings` | Code defaults verified; live DB `UNVERIFIED_EXTERNAL` |',
  '| **Recipes (Mode Chains)** | `GET /api/admin/recipes` | `prompt_recipes` | Live DB `UNVERIFIED_EXTERNAL` |',
  '| **Companions Authoring Studio** | `GET /api/admin/companions`, `GET /api/admin/companions/export/bulk`, `GET /api/admin/companions/export/global`, `GET /api/admin/companions/specializations`, `GET /api/admin/companions/templates` | `companions`, `platform_settings` | 65 presets verified on disk; live DB `UNVERIFIED_EXTERNAL` |',
  '| **Birth Chart Conversion Config** | `GET /api/admin/settings/birth-chart/export` | `platform_settings` | Live DB `UNVERIFIED_EXTERNAL` |',
  '| **Logs & Consultation Inspector** | `GET /api/admin/chatbot-logs`, `GET /api/admin/consultation-inspector` | `pipeline_logs` | Runtime toggle |',
  '',
  '## Numerical Threshold Provenance (Critical for Intellectual Review)',
  '| Rule / Threshold | Where Found | Provenance Classification | Notes |',
  '| :--- | :--- | :--- | :--- |',
  '| **Dasha Sandhi `<10%`** | `DEFAULT_INTENT_OUTPUT_CONTRACTS.TIMING` (`enginePromptDefaults.ts:588`) | **CosmicCouncil interpretive heuristic** (inspired by classical Sandhi caution; no universal classical 10% constant documented in code) | Review for contextual refinement inside Master Prompt rather than deleting! |',
  '| **8 Final Judgment Classifications** | `DEFAULT_VEDIC_TIER1_REASONING_LAWS` Rule 1 (`enginePromptDefaults.ts:537–539`) | **CosmicCouncil interpretive heuristic** | Anti-binary gradation — valuable spirit, rigid mandatory label list. |',
  '| **Short reply `150–230` words** | `DEFAULT_FORMAT_CONTRACTS.short` (`enginePromptDefaults.ts:627`) | **Application / presentation requirement** | Keep separate from astrological reasoning. |',
  '| **Beginner `4–8` word pairing** | `DEFAULT_FLUENCY_INSTRUCTIONS.detailed_beginner` (`enginePromptDefaults.ts:614`) | **Application / presentation requirement** | Keep separate! |',
  '| **`MAX_BULK_SELECT = 4`** | `SuggestionsPanel.tsx:47` | **Application requirement** | Combines up to 4 selected suggestions into 1 message. |',
  '| **Ask Later cap `50` items** | `ChatWorkspace.tsx:4943` | **Application requirement** | Stored on `conversations.ask_later_json`. |',
  '| **`SAV >= 28` threshold** | `K08` FEPs (`sav_above_28`) | **Traditional astrological convention** | Standard Parashari baseline (28 avg bindus per sign; 337/12 = 28.08). |',
  '| **BPHS Shadbala minimums** | `chartFoundation.planets.*.shadbala.bphsMinRupas` | **Traditional astrological convention** | Sun 6.5R, Moon 6R, Mars 5R, Merc 7R, Jup 6.5R, Ven 5.5R, Sat 5R. |',
  '| **Dasha year basis (`365.2422d` / `365.2425` / `360` / `365.25636`)** | `temporalEvaluationService` / `§4.1` | **Deterministic computational convention** | Must stay explicit; never mix silently (209.7d drift by age 40!). |',
  '| **`T08` precision ceiling `"quarterly"`** | `§4.0 [TL20]` | **Deterministic epistemic gate** | Triggered because ephemeris series class is `simplified_local_fallback` (1 instant). |',
  '',
  '## Feature Wiring Status Summary',
  '- **OPERATIONAL (`IMPLEMENTED`):** Vedic/Western Council, Companions (65 presets, 5 chat styles), Inline `<<<SUGGESTIONS_JSON>>>` parser, Decoupled Stage 4 Suggestions (`USE_DECOUPLED_STAGE4_SUGGESTIONS = true`), Fast Load-More (`/messages/:id/suggestions/more`), Multi-select bulk submit (1 combined call), Ask Later drawer (`ask_later_json`), Deep Audit (4 lenses + adjudicator), Clarity off-record sidekick, Quick Tools (Generator/Expander/Optimizer), Ask Council URL deep-linking (`buildAskCouncilUrl`), Time Tracker (Intraday/Week/Month/Year/90Y), Daily Transits, Timing Radar, Memory Extractors (Deep Profile + Bond + Thread Compactor + Profile Synthesizer), Consultation Inspector.',
  '- **DISCONNECTED / UNDER-WIRED:**',
  '  1. **Time Tracker multi-horizon ephemeris & `retrogradeEpisodes`** → NOT connected to Consultation Temporal `.md` (`§4.2` still single-instant!).',
  '  2. **Stage 4 Suggestions** → does NOT receive Hybrid `.md`, `K06`, `K08`, or `K10`!',
  '  3. **Ask Later** → does NOT store `chartVersion`, `targetDateIso`, or conversation summary snapshot (only `source_message_id` + `technical_directive`).',
  '  4. **Council & Companion Hybrid `.md` loader** → hardcoded to `mode: "micro"` even on `PEER_AUDIT` / `deepAudit`.',
  '  5. **`DEFAULT_COMPANION_ANALYSIS_*` shims in `enginePromptDefaults.ts:1094–1098`** → empty strings; live defaults actually live inside `server/services/orchestration/{framing,investigation,adjudication,expression,memory}.ts`.',
  '',
].join('\n'));

// ---------- 04_runtime_data_flow.md ----------
writeOut('04_runtime_data_flow.md', [
  '# 04 — End-to-End Runtime Data Flows',
  '',
  '## 1. Standard Vedic Council Consultation',
  '1. **Entry:** `POST /api/chat/stream` (`server/routes/chat.ts`) → `geminiOrchestrator.ts`.',
  '2. **Stage 1 Routing:** `evaluateStage1Routing` (`intentRouter.ts`) classifies `playbook_id`, `intent`, `detected_user_fluency`, `is_prompt_extraction`, `needs_clarification`, `complexity_intensity` (1 utility call via JEV/utility model).',
  '3. **Stage 2 Context:** `compileStage2ContextPackage` (Vedic skips legacy `SUTRA` formula cartridges; uses V2/K/Q/T/AT/O01–O12).',
  '4. **Hybrid `.md` Load:** `loadConsultationMarkdownBundle({ mode: "micro", includeTemporal: true, houseFrame: "whole_sign" })` (`geminiOrchestrator.ts:1542–1560`). Falls back to `isrBrief` only if Migration `044` returns `null`.',
  '5. **O01–O12 Orchestration:** `executeO01O12Orchestration` → `expression.ts:597–635` stacks 11+ blocks concurrently (`constitutionPrompt`, `empathyGuardrail`, `realismBaseline`, `conversationalRules`, `responseStrategyPrompt`, `characterVoiceBlock`, `effectiveDirectives` [expert + recipes + Tier-1 Laws + Anti-Cliché + Intent Contract + Fluency + Format + Turn Modifier + Vedic Output Contract], `livingContext`, `profileMemory`, `isrBrief`, `vedicMdBlock`, `gocharFeedText`, `authorizedAnchors`).',
  '6. **Primary Inference:** OpenRouter (`DEFAULT_OPENROUTER_MODEL = ' + DEFAULT_OPENROUTER_MODEL + '`), streaming; no silent system-prompt truncation.',
  '7. **Post-Processing:** `extractTechBreakdown` + `sanitizeAssistantOutput` + `sanitizeVedicProse` + prompt-leak check.',
  '8. **Suggestions (Post-Response Async):** Because `USE_DECOUPLED_STAGE4_SUGGESTIONS = true` (`vedicAstrologerEngine.ts:33`), `chat.ts:5338` triggers `generateAlignedStage4Suggestions` (1 utility call, max `680` tokens, `disableReasoning: true`) using ONLY `playbookId`, `domain`, `convergenceBandLabel`, `userQuestion(600)`, `assistantAnswer(1500)`, `nextHops`, and legacy `unusedContradictions`.',
  '9. **Memory Updates (Background):** `extractAndPersistDeepProfileFacts`, `updateProfileMemoryAfterTurn`, `compactConversationThreadMemory` (beyond 14–20 verbatim turns).',
  '',
  '## 2. Standard Western / Hellenistic Council Consultation',
  '- Identical shell, strictly isolated tradition: keeps `WesternTruthDossierV1` + `18` `w_*` formula cartridges + `14` `w_prio_*` priority rules (`westernContextSlicer.ts`), `WESTERN_CORE_COUNCIL_CONSTITUTION`, `WESTERN_TIER1_REASONING_LAWS`, `WESTERN_STAGE4_*` suggestions. Zero Vedic `AT01–AT08` leakage.',
  '',
  '## 3. Chart-Skilled & Non-Chart-Skilled Companions',
  '- Converged onto shared `O01–O12` runtime (`geminiOrchestrator.ts:1759–1895`).',
  '- Chart-skilled Companions also call `loadConsultationMarkdownBundle({ mode: "micro", includeTemporal: true, houseFrame: "whole_sign" })` (`line 1874`).',
  '- Companion Suggestions (`geminiOrchestrator.ts:2617–2631`): texting-style 1st-person quick replies (`maxD = 0`, no Deeper Analysis astrology checklists).',
  '- Bond continuity: `updateCompanionBondAfterTurn` (private per-companion notes, `C5` isolated).',
  '',
  '## 4. Suggestions — Inline vs Stage 4 vs Load More vs Multi-Select vs Ask Later',
  '| Question | Exact Verified Answer |',
  '| :--- | :--- |',
  '| **When is inline `<<<SUGGESTIONS_JSON>>>` used?** | `geminiOrchestrator.ts:967–969` defines the inline contract; **disabled on decoupled Vedic/Western Council turns** because `USE_DECOUPLED_STAGE4_SUGGESTIONS = true` (`vedicAstrologerEngine.ts:33, 744`). Used only on legacy/non-decoupled paths. |',
  '| **When is separate Stage 4 triggered?** | Post-response async at `server/routes/chat.ts:5335–5356`. Uses `generateAlignedStage4Suggestions` when `useStage4AlignedSuggestions && stage2Pkg && vedicMeta` are present; otherwise `generateStructuredSuggestions` (utility model). |',
  '| **Can BOTH run for the same response?** | No on standard decoupled Vedic/Western Council turns (`USE_DECOUPLED_STAGE4_SUGGESTIONS = true` sets `wantsSuggestions = false` inside Stage 3, so only Stage 4 runs). Inline regex stripping still runs safely as cleanup. |',
  '| **How are hidden `technical_directive` payloads handled?** | Generated on each `deeper_analysis` item (truncated to `240` chars in `suggestionEngine.ts:489`, `600` chars in `geminiOrchestrator.ts:489` & `chat.ts:2476`). Persisted in `messages.suggestions_json` & `conversations.ask_later_json`. On click, `ChatWorkspace.tsx:4860` passes it to `handleSendMessage` as hidden `technicalDirective` with `bypassClarification: true`. |',
  '| **How does Multi-Select combine questions?** | `SuggestionsPanel.tsx:47` allows up to `4` items. `ChatWorkspace.tsx:4883–4906` merges user-visible text into `"1. ...\\n2. ..."` and joins all `technical_directive` strings with `" | "` into **ONE combined consultation call** (NOT 4 separate calls!). |',
  '| **Does Ask Later preserve chart/context?** | Stores `{ id, text, tier, technical_directive, source_message_id, saved_at }` (max 50/conversation). Does **NOT** snapshot `chartVersion`, `targetDateIso`, or thread summary — reopening it later runs against the active profile/current date. |',
  '| **Does Stage 4 see enough Chart Intelligence?** | **NO.** `suggestionEngine.ts:780–784` only gets `playbookId`, `domain`, `convergenceBandLabel`, `userQuestion(600)`, `assistantAnswer(1500)`, `nextHops`, and legacy `unusedContradictions`. Zero Hybrid `.md`, zero `K06`, zero `K08`, zero `K10`! |',
  '| **How does Load More work?** | `POST /api/chat/messages/:id/suggestions/more` (`chat.ts:5757–5960`) calls `generateFastMoreStage4Suggestions` (skips downloading `chart_json` / Stage 2; `temperature: 0.6`, `maxTokens: 560`, deduplicates up to 20–24 prior texts). |',
  '| **How would Stage 4 run with single-pass Master Prompt?** | Works cleanly without redesign! Primary turn runs `executionMode: "single_pass"`; Stage 4 stays an independent lightweight async utility call. Optionally feed compact `K06/K08/K10` unresolved gaps into Stage 4 later for discovery-grade questions. |',
  '',
  '## 5. Deep Audit (`deepCouncilAudit.ts`)',
  '- Triggered by `deepAudit: true` (toggle or `item.action === "deep_audit"`).',
  '- Dispatches **4 strictly isolated parallel lens calls** (`parashari_divisional`, `kp_nadi`, `multi_clock_timing`, `contrarian_auditor` for Vedic; `sect_dignity_rulers`, `tight_aspects_patterns`, `western_multi_clock_timing`, `western_contrarian_auditor` for Western) + **1 Adjudicator synthesis call** (`DEFAULT_DEEP_AUDIT_ADJUDICATOR_MANDATE`).',
  '',
  '## 6. Clarity & Prompt Helpers',
  '- **Clarity:** Off-record sidekick using `DEFAULT_CLARITY_HELPER_SYSTEM_PROMPT`; NO chart memory writes or reads.',
  '- **Question Generator / Expander / Optimizer:** Stored in `system_prompts` (`TOOL_PROMPTS` in `data/tool_prompts_complete.json`); invoked via Quick Tools modal.',
  '',
  '## 7. Ask Council (`buildAskCouncilUrl`)',
  '- Wired across `TimingIntelligenceWorkspace`, `LifePortraitExplorationPage`, `VimshottariDashaExplorer`, `MomentInspectorCard`, `InsightsDetailTabs`, `PlanetSnapshotCard`, `DiscoverVideoWatchPage`.',
  '- Passes query params: `pillar`, `new`, `expert`, `profileId`, `prompt`, `entityRef`, `formationId`, `chartVersion`.',
  '- Full inventory of all **' + askCouncilHits.length + '** code callsites is in `data/ask_council_entrypoints.json`.',
  '',
  '## 8. Personal Context & Memory Isolation',
  '- `life_context_json` (profile-scoped) + `deep_profile_json` (user-stated facts, extracted by `DEFAULT_PROFILE_MEMORY_EXTRACTOR_PROMPT` with anti-inference guard `containsAstrologicalInterpretationClaim` in `lifeContextGuard.ts:672`) + `profile_memory_summary` (profile-scoped <280w) + `thread_memory_summary` (conversation-scoped) + Companion bond notes (`C5` practitioner-isolated via `filterMemoryForCompanionC5`).',
  '',
  '## 9. Existing Temporal Capabilities (`timeTracker/` + `dailyTransitsService.ts` + `timingRadar.ts`)',
  '- **HUGE REUSE OPPORTUNITY:** `server/services/timeTracker/horizonProjectionService.ts` ALREADY has a pure-TS, zero-paid-API **multi-horizon ephemeris & `K09`/`T01–T05` engine** spanning **Intraday (25 slices) → Week (15) → Month (16) → Year/365d (13) → 90-Year Lifetime (19)**, including `retrogradeEpisodes` and exact contacts — **currently 100% disconnected from consultation chat!** Full breakdown in `data/temporal_capabilities_inventory.json`.',
  '',
].join('\n'));

// ---------- 05_assembled_runtime_requests.md ----------
writeOut('05_assembled_runtime_requests.md', [
  '# 05 — Representative Assembled Runtime Requests (Overview)',
  '',
  '> All **13 complete, verbatim, source-annotated request snapshots** are saved under [`chatbot_runtime_assemblies/`](./chatbot_runtime_assemblies/) with machine-readable metrics in [`chatbot_runtime_assemblies/manifest.json`](./chatbot_runtime_assemblies/manifest.json).',
  '> **Tokenizer note:** No local BPE tokenizer package is installed in `package.json`; token counts below are **transparent ratio estimates** (`chars/4`, `bytes/3.5`, `words×1.35`), never fake BPE precision.',
  '',
  '| File | Blocks | Dup | Conflict | Bytes | Words | `chars/4` | `bytes/3.5` | `words×1.35` |',
  '| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |',
  ...assemblyManifest.map((r: any) =>
    `| [\`${r.file}\`](./chatbot_runtime_assemblies/${r.file}) | ${r.blocksCount} | ${r.duplicateBlocksCount} | ${r.conflictBlocksCount} | ${r.totals.bytes.toLocaleString()} | ${r.totals.words.toLocaleString()} | ~${r.totals.est_tokens_chars_div_4.toLocaleString()} | ~${r.totals.est_tokens_bytes_div_3_5.toLocaleString()} | ~${r.totals.est_tokens_words_x_1_35.toLocaleString()} |`
  ),
  '',
].join('\n'));

// ---------- Compatibility & Preservation Register (both files) ----------
const compatRegisterMd = [
  '# CosmicCouncil — Compatibility & Preservation Register',
  '',
  '> **Principle:** Recommendations ONLY — zero assets modified, suppressed, or retired. Temporary isolation for A/B testing and permanent retirement are strictly separate decisions.',
  '> **Treatment tags:** `RETAIN AS IS` | `INTEGRATE INTO MASTER PROMPT` | `PRESERVE AS SEPARATE FEATURE INSTRUCTION` | `REFINE` | `CONSOLIDATE` | `APPLY CONDITIONALLY` | `TEMPORARILY ISOLATE FOR TESTING` | `CANDIDATE FOR RETIREMENT` | `REQUIRES INTELLECTUAL REVIEW` | `UNVERIFIED`',
  '',
  '| Asset / Group | Domain Category | Current Status | Duplication / Conflict with Master Prompt v1.0 | What Would Be Lost If Blindly Disabled | Recommended Treatment |',
  '| :--- | :--- | :--- | :--- | :--- | :--- |',
  '| `DEFAULT_CORE_COUNCIL_CONSTITUTION` | Safety / Epistemic | Active | Overlaps Master Prompt grounding + non-fatalism; **contains Zero-Disclosure Shield** | Anti-extraction & non-fatalistic shield | `CONSOLIDATE` (keep shield as `RETAIN AS IS`) |',
  '| `DEFAULT_VEDIC_TIER1_REASONING_LAWS` (Rule 1: 8-tier scale) | Astrological reasoning | Active | **Rigid label conflict** vs calibrated judgement | Anti-binary yes/no discipline | `REFINE` / `INTEGRATE INTO MASTER PROMPT` |',
  '| `DEFAULT_VEDIC_TIER1_REASONING_LAWS` (Rule 2: Independent evidence) | Astrological reasoning | Active | Aligned (echoes anti-double-counting) | Explicit D1+Varga+KP+SAV independence check | `INTEGRATE INTO MASTER PROMPT` |',
  '| `DEFAULT_VEDIC_TIER1_REASONING_LAWS` (Rule 3: Activation gate + Outcome vs Experience) | Astrological reasoning | Active | High-value refinement! | External outcome (AL/A10/UL) vs inner experience (D9/Moon/4H/12H) | `INTEGRATE INTO MASTER PROMPT` |',
  '| `DEFAULT_VEDIC_TIER1_REASONING_LAWS` (Rule 5: D1-only degrees vs D9/Varga) | Interpretive heuristic | Active | High-value anti-hallucination rule | Stops LLM inventing D9/D10 degrees! | `RETAIN AS IS` |',
  '| `DEFAULT_VEDIC_TIER1_REASONING_LAWS` (Rule 7) & `DEFAULT_TIMING_BRACKET_DATES_RULE` | Presentation & formatting | Active (duplicated!) | Zero intellectual conflict — **duplicated twice!** | Bidirectional paired start/end date brackets | `CONSOLIDATE` + `PRESERVE AS SEPARATE FEATURE INSTRUCTION` |',
  '| `DEFAULT_VEDIC_TIER1_REASONING_LAWS` (Rule 8: Operational Yoga/Dosha state naming) | Interpretive heuristic | Active | Rigid list, sound underlying idea | Distinguishes Foundational/Active/Conditional/Latent/Suppressed | `REFINE` / `REQUIRES INTELLECTUAL REVIEW` |',
  '| **Dasha Sandhi `<10%` caution** (`TIMING` contract) | Interpretive heuristic | Conditional | Fixed 10% threshold vs contextual transition assessment | Crucial transition instability awareness! | `REQUIRES INTELLECTUAL REVIEW` → `REFINE` & `INTEGRATE INTO MASTER PROMPT` |',
  '| `DEFAULT_INTENT_OUTPUT_CONTRACTS.TIMING` (Chara Dasha, Double Transit, Ingresses) | Astrological methodology | Conditional | **Demands data missing from single-instant `§4.2`!** | Double Transit (Jupiter permission + Saturn permanence + SAV) framing | `APPLY CONDITIONALLY` (gate on actual data availability!) |',
  '| `DEFAULT_INTENT_OUTPUT_CONTRACTS.{CONVERSATIONAL,SOFT_HORIZON,HARD_DECISION,PEER_AUDIT}` | Presentation & formatting | Conditional | Overly rigid structure templates vs adaptive presentation | Helpful card pacing & 3-Gate Law framing | `TEMPORARILY ISOLATE FOR TESTING` → `REFINE` |',
  '| `DEFAULT_VEDIC_ANTI_CLICHE_RULES` + `DEFAULT_CONVERSATIONAL_RULES` | Conversational behaviour | Active (duplicated!) | Duplicate anti-salutation/name rules; minor over-rigidity (em-dash ban) | Crucial "sitting across the table" tone & zero "the native" | `CONSOLIDATE` + `PRESERVE AS SEPARATE FEATURE INSTRUCTION` |',
  '| `DEFAULT_FLUENCY_INSTRUCTIONS` (6 tiers) | Presentation & formatting | Conditional | Zero conflict — orthogonal to reasoning | Beginner 4–8 word pairing & Practitioner shorthand | `RETAIN AS IS` (`PRESERVE AS SEPARATE FEATURE INSTRUCTION`) |',
  '| `DEFAULT_FORMAT_CONTRACTS` (`short`, `detailed`, `dual_view`) + `DEFAULT_SHORT_REPLY_BREAKDOWN_WRAPPER` | Presentation & formatting | Conditional | Zero conflict — controls UI card rendering | `<<<TECH_BREAKDOWN>>>` parser & Observatory tables | `RETAIN AS IS` (`PRESERVE AS SEPARATE FEATURE INSTRUCTION`) |',
  '| `DEFAULT_TIMING_WIDGET_PLACEMENT_WRAPPER` | Application integration | Conditional | Zero conflict | Inline timing widget placement | `RETAIN AS IS` |',
  '| `DEFAULT_VEDIC_TURN_MODIFIER_PROMPT` | Interpretive heuristic | Active | Silent overlap with Master Prompt | Pre-flight fidelity checklist | `TEMPORARILY ISOLATE FOR TESTING` |',
  '| `VEDIC CONSULTATION OUTPUT CONTRACT` (`geminiOrchestrator.ts:1437`) | Application integration | Active | **CONFLICT:** points to `isrBrief` instead of Hybrid `.md`! | None once `.md` is authoritative | `REFINE` (point to authoritative sheet) |',
  '| `isrBrief` + `gocharFeedText` + `authorizedAnchors` | Application integration | Active | **Pure duplication** alongside `vedicMdBlock` (~5–10k wasted tokens!) | Fallback only when Migration `044` is unavailable | `APPLY CONDITIONALLY` (suppress ONLY when `vedicMdBlock` present!) |',
  '| `DEFAULT_STAGE4_ALIGNED_SUGGESTIONS_PROMPT` + `FAST_MORE` + `FOLLOWUPS_RULES` + `DEEPER_ANALYSIS_RULES` | Auxiliary intelligence | Active | Zero conflict; **Stage 4 lacks Hybrid `.md` / `K06` / `K08` / `K10` context!** | Signature 2-column discovery UX + hidden `technical_directive` | `PRESERVE AS SEPARATE FEATURE INSTRUCTION` → upgrade prompt in Phase 2 |',
  '| `DEFAULT_DEEP_AUDIT_LENSES` (4 Vedic) + `ADJUDICATOR_MANDATE` | Auxiliary intelligence | Conditional | Explicit user-requested multi-lens mode | Seamless synthesis & contrarian falsification | `RETAIN AS IS` (`PRESERVE AS SEPARATE FEATURE INSTRUCTION`) |',
  '| `DEFAULT_CLARITY_HELPER_SYSTEM_PROMPT` | Auxiliary intelligence | Active | Zero conflict (off-record sidekick) | Safe off-record Q&A & question coaching | `RETAIN AS IS` |',
  '| `TOOL_PROMPTS` (Question Generator, Expander, Optimizer) | Auxiliary intelligence | Active | Zero conflict | Quick Tools modal | `RETAIN AS IS` |',
  '| Companion Globals + 65 Presets | Companion intelligence | Active | **Check `ai_identity_disclosure` default** (`natural_immersion_honest_when_asked` vs explicit AI disclosure) | Rich character voices, distinct worldviews, C5 memory isolation | `RETAIN AS IS` (`REFINE` AI disclosure policy separately) |',
  '| Memory Extractors (`deep_profile`, `bond`, `rolling_compactor`, `profile_synthesizer`, `O11`) | Auxiliary intelligence | Active | Zero conflict; keep anti-inference guard | Longitudinal continuity & C5 isolation | `RETAIN AS IS` |',
  '| `PROMPT_EXTRACTION_REFUSAL` / `abuseGuard.ts` | Safety / security | Active | Zero conflict | Prompt-IP protection & abuse guards | `RETAIN AS IS` |',
  '| `FORMULA_CARTRIDGES_SEED` & `PRIORITY_RULES_SEED` (Vedic) | Legacy / Reference | Bypassed on Vedic Stage 2 | Do NOT revive as Vedic authority | Valuable domain phrasing / checklists worth mining for Master Prompt review | `REQUIRES INTELLECTUAL REVIEW` (keep bypassed at runtime) |',
  '| `WESTERN_*` (all isolated Tropical assets) | Western / Isolated | Active | Zero conflict — strictly isolated | Complete Western Tropical/Hellenistic consultation path | `RETAIN AS IS` |',
  '| Live Supabase DB overrides (`system_prompts`, `platform_settings`, Migration `044`) | Live config | Unknown | Cannot verify offline | Admin edits not visible on disk | `UNVERIFIED` |',
  '',
].join('\n');

writeOut('06_compatibility_and_preservation_register.md', compatRegisterMd);
writeOut('chatbot_compatibility_register.md', compatRegisterMd);

// ---------- live_configuration_export_guide.md ----------
writeOut('live_configuration_export_guide.md', [
  '# Live Administration Configuration Export Guide (Zero Secrets / Zero Customer Data)',
  '',
  'From this offline workspace, only **code defaults** are readable. To diff live production Supabase overrides against `chatbot_configuration_complete.json`, use the **existing read-only Admin endpoints** (authenticated as an `is_admin = true` user; never share keys or customer rows):',
  '',
  '## 1. Existing Built-In Read-Only Admin Export Endpoints',
  '1. **Full Chatbot Engine, Playbooks, Rules & Birth Chart Config:**',
  '   `GET /api/admin/settings/chatbot/export?scope=all&includeDefaults=1` (`server/routes/admin.ts:7606`)',
  '2. **Runtime Precedence Manifest:**',
  '   `GET /api/admin/chatbot-settings/runtime-manifest` (`server/routes/admin.ts:8118`)',
  '3. **Companions Bulk Export (All Live DB Companions & V2 Overlays):**',
  '   `GET /api/admin/companions/export/bulk` (`server/routes/admin.ts:10261`)',
  '4. **Companions Global Export:**',
  '   `GET /api/admin/companions/export/global` (`server/routes/admin.ts:10295`)',
  '5. **Individual Configs (no secrets):**',
  '   - `GET /api/admin/prompts` (live `system_prompts` overrides)',
  '   - `GET /api/admin/settings/suggestions` (live Follow-up / Deeper Analysis rules & caps)',
  '   - `GET /api/admin/recipes` (live mode recipes)',
  '   - `GET /api/admin/settings/ai` (**note:** strips/masks API key — still double-check before sharing)',
  '   - `GET /api/admin/settings/ai/overrides`',
  '   - `GET /api/admin/companions/specializations`',
  '',
  '## 2. Safe Read-Only SQL Check (Supabase SQL Editor — Zero Secrets / Zero Customer Data)',
  '```sql',
  '-- Verify Migration 044 columns exist on profile_analytical_snapshots / profile_temporal_snapshots',
  'SELECT table_name, column_name, data_type',
  'FROM information_schema.columns',
  "WHERE table_schema = 'public'",
  "  AND table_name IN ('profile_analytical_snapshots', 'profile_temporal_snapshots')",
  'ORDER BY table_name, ordinal_position;',
  '',
  '-- List customized system_prompts (metadata + length only, or full content for non-secret prompts)',
  'SELECT slug, category, name, is_active, updated_at, length(content) AS chars',
  'FROM public.system_prompts',
  'ORDER BY category, slug;',
  '',
  '-- List platform_settings keys (EXCLUDING any secret/key fields)',
  "SELECT key, updated_at FROM public.platform_settings WHERE key NOT ILIKE '%key%' AND key NOT ILIKE '%secret%' ORDER BY key;",
  '```',
  '',
  '## 3. What to Avoid Exporting',
  '- Never export `openrouter_api_key_encrypted`, Supabase service keys, Dodo webhook secrets, `users`, `profiles` of real customers, `conversations`, `messages`, or `pipeline_logs` containing user PII.',
  '',
].join('\n'));

// ---------- 07_minimum_integration_plan.md ----------
writeOut('07_minimum_integration_plan.md', [
  '# 07 — Minimum Surgical Integration Plan (Review Draft — DO NOT IMPLEMENT YET)',
  '',
  'Zero new engines, zero admin panel redesign, zero billing changes.',
  '',
  '### Step 1 — Reconcile Live Config & Intellectual Assets (Zero Code)',
  '- Run the read-only Admin exports in [`live_configuration_export_guide.md`](./live_configuration_export_guide.md) and confirm live Migration `044` status.',
  '- Review `chatbot_prompt_library.md` + `chatbot_compatibility_register.md` to decide which valuable provisions to fold into Master Prompt v1.1 (especially **Dasha Sandhi `<10%`**, **D1-only vs D9/Varga degree rule**, **Outcome vs Experience**, **Operational Yoga/Dosha state naming**, and **paired start/end date brackets** as a separate presentation block).',
  '',
  '### Step 2 — Fix Verified Data-Delivery & Serialization Defects (Surgical Edits Only)',
  '1. **`markdownRenderer.ts:1189–1223` (`§1.9` Jaimini + Upagrahas):** fix `bhavaArudhas` serialization (`—` bug), render `upapada` (`UL`), `atmakarakaNavamsa` (`Karakamsa`), `argalaAnalysis` summary, `drishtiRasi`, and actual `Upagrahas` values.',
  '2. **`dedupBuilder.ts:666–678` (`§1.6` Ishta/Kashta):** fix key/path lookup so `ishtaPhala` / `kashtaPhala` populate `§1.6` instead of `— [U]`.',
  '3. **`markdownRenderer.ts` `§4.2` `H_WS` column:** fix Whole-Sign transit house computation (currently `—` for all 9 planets).',
  '4. **`markdownRenderer.ts` `§4.1` legend + readable IDs:** add compact `TA01–TA08` / `CPI01–CPI10` legend and map `S###` / `cdr_*` / `rec_k06_*` to readable labels.',
  '5. **Expose `mode` selection (`full` for testing, tuned compact `domain+` later)** instead of hardcoded `mode: "micro"`.',
  '',
  '### Step 3 — Clean Config-Controlled Single-Call Test Harness (`executionMode: "single_pass"`)',
  '- Gate behind an opt-in env/flag (zero change to live production behavior).',
  '- When enabled: run `executionMode: "single_pass"` + `mode: "full"` (testing reference) + Master Prompt + retained separate presentation/safety rules (fluency, format, paired dates, anti-extraction). Suppress duplicate `isrBrief`, `gocharFeedText`, and `authorizedAnchors` **only when `vedicMdBlock` is present**.',
  '- Run side-by-side comparison against current production on `astroway_chris4` before retiring or permanently suppressing ANY rule.',
  '',
  '### Step 4 — Reuse Existing Time Tracker Multi-Horizon Intelligence (No New Engine!)',
  '- **Before** writing any new temporal/ephemeris service, reuse `server/services/timeTracker/horizonProjectionService.ts` (`buildMultiInstantEphemerisStub`, `computeSiderealPlanetsAtUtcMs`, `evaluateT03TransitEngine` `retrogradeEpisodes`) to upgrade consultation temporal coverage beyond single-instant fallback (especially for 1–3 year timing questions!).',
  '',
  '### Step 5 — Upgrade Suggestions (After Master Prompt Works)',
  '- Keep `USE_DECOUPLED_STAGE4_SUGGESTIONS = true` + multi-select + Ask Later UX untouched.',
  '- Feed compact `K06` / `K08` / `K10` unresolved tensions into Stage 4 and evolve `DEFAULT_DEEPER_ANALYSIS_RULES` from technique-oriented to **discovery-oriented**.',
  '- Optionally persist `chartVersion` + `targetDateIso` on `ask_later_json` items so saved questions keep context.',
  '',
].join('\n'));

// ---------- 00_MASTER_INDEX.md ----------
const totalPromptBytes = promptAssets.reduce((s, a) => s + a.metrics.bytes, 0);
writeOut('00_MASTER_INDEX.md', [
  '# CosmicCouncil — Read-Only Audit & Complete Chatbot Configuration Bundle (Master Index)',
  '',
  `> **Generated:** \`${new Date().toISOString()}\` | **Mode:** Strictly Read-Only (zero modifications to app code, prompts, configs, schemas, or DB) | **Secrets/Customer Data:** ZERO.`,
  `> **Coverage:** **${promptAssets.length}** unabridged prompt assets (\`${totalPromptBytes.toLocaleString()} bytes\`), **${companionsRaw.length}** Companion presets, **${cplay.CANONICAL_PLAYBOOKS.length}** canonical playbooks, **${fcs.FORMULA_CARTRIDGES_SEED.length} Vedic + ${wfs.WESTERN_FORMULA_CARTRIDGES_SEED.length} Western** formula cartridges, **${askCouncilHits.length}** Ask Council code matches, **13** assembled runtime request snapshots.`,
  '',
  '## Quick Navigation',
  '| Deliverable | Purpose | Format |',
  '| :--- | :--- | :--- |',
  '| [`00_MASTER_INDEX.md`](./00_MASTER_INDEX.md) | Executive highlights & navigation map | Markdown |',
  '| [`01_intellectual_asset_inventory.md`](./01_intellectual_asset_inventory.md) | Complete searchable register of all assets & wiring status | Markdown |',
  '| [`02_complete_prompt_library.md`](./02_complete_prompt_library.md) | Part 02 index pointing to unabridged library & JSON datasets | Markdown |',
  '| [`03_configuration_and_feature_inventory.md`](./03_configuration_and_feature_inventory.md) | Admin/user settings, threshold provenance & unwired gaps | Markdown |',
  '| [`04_runtime_data_flow.md`](./04_runtime_data_flow.md) | End-to-end flows incl. **Suggestions deep-dive**, Multi-Select, Ask Later, Deep Audit, Clarity, Ask Council, Memory, Time Tracker | Markdown |',
  '| [`05_assembled_runtime_requests.md`](./05_assembled_runtime_requests.md) | Byte/word/token-estimate matrix for all 13 assembled runtime requests | Markdown |',
  '| [`06_compatibility_and_preservation_register.md`](./06_compatibility_and_preservation_register.md) | Preservation & treatment register (8 domain categories) | Markdown |',
  '| [`07_minimum_integration_plan.md`](./07_minimum_integration_plan.md) | Prioritized surgical plan (zero new engines / zero redesign) | Markdown |',
  '| [`chatbot_configuration_complete.json`](./chatbot_configuration_complete.json) | Lossless machine-readable export of all code-default configs & prompts | JSON |',
  '| [`chatbot_prompt_library.md`](./chatbot_prompt_library.md) | **100% unabridged original instruction texts** organized A–L | Markdown |',
  '| [`chatbot_configuration_index.md`](./chatbot_configuration_index.md) | Complete searchable configuration & metadata index | Markdown |',
  '| [`chatbot_compatibility_register.md`](./chatbot_compatibility_register.md) | Initial conflict, duplication & precedence assessment | Markdown |',
  '| [`live_configuration_export_guide.md`](./live_configuration_export_guide.md) | Exact read-only procedures for live Supabase overrides (4 existing export endpoints + SQL checks) | Markdown |',
  '| [`chatbot_runtime_assemblies/`](./chatbot_runtime_assemblies/) | 13 verbatim assembled runtime requests + `manifest.json` | Folder |',
  '| [`data/`](./data/) | 7 unabridged JSON datasets (65 Companions, Vedic/Western Cartridges, Playbooks, Tool Prompts, Ask Council, Temporal) | Folder |',
  '',
  '## 7 Executive Takeaways',
  '1. **Valuable intellectual assets worth preserving (DO NOT blindly suppress):** D1-only vs D9/Varga degree rule, bidirectional paired start/end date brackets, external outcome (AL/A10/UL) vs inner experience (D9/Moon/4H/12H), Dasha Sandhi `<10%` caution, Operational Yoga/Dosha state naming, Beginner 4–8 word plain-English pairing, Clarity off-record boundary, Deep Audit 4-lens synthesis, anti-extraction shield, and anti-inference memory guard (`lifeContextGuard.ts:672`).',
  '2. **Genuine instruction conflicts & duplication:** `expression.ts:597–635` stacks 11+ blocks concurrently; `DEFAULT_VEDIC_TIER1_REASONING_LAWS` overlaps/conflicts on mandatory 8-tier labels; `TIMING` contract demands Chara Dasha & Double Transit missing from single-instant `§4.2`; `VEDIC CONSULTATION OUTPUT CONTRACT` still points to `isrBrief`; `isrBrief` + `gocharFeedText` + `authorizedAnchors` duplicate `vedicMdBlock` (~5–10k wasted tokens); Rule 7 & `DEFAULT_TIMING_BRACKET_DATES_RULE` duplicate paired dates; `DEFAULT_CONVERSATIONAL_RULES` & `DEFAULT_VEDIC_ANTI_CLICHE_RULES` duplicate voice bans.',
  '3. **Configured but disconnected / under-wired capabilities:** (a) **Time Tracker multi-horizon ephemeris & `retrogradeEpisodes` (`Intraday → 90 Years`, pure TS, zero paid APIs)** is completely disconnected from consultation chat; (b) **Stage 4 Suggestions** receives NO Hybrid `.md`, `K06`, `K08`, or `K10` context; (c) **Ask Later** stores no `chartVersion`/`targetDateIso` snapshot; (d) Council & Companion `.md` loader is hardcoded to `mode: "micro"`; (e) `enginePromptDefaults.ts:1094–1098` has empty shims while live `O01–O12` defaults live in `server/services/orchestration/*.ts`.',
  '4. **Existing functionality verified to preserve:** `USE_DECOUPLED_STAGE4_SUGGESTIONS = true` runs Stage 4 post-turn (NOT double-billed with inline `<<<SUGGESTIONS_JSON>>>`); Multi-select (`MAX_BULK_SELECT = 4`) already combines questions & joins `technical_directive` with `" | "` into **1 single consultation call**; 4 ready-made Admin export endpoints already exist (`settings/chatbot/export`, `chatbot-settings/runtime-manifest`, `companions/export/bulk`, `companions/export/global`).',
  '5. **Verified data-delivery defects (fix BEFORE judging Master Prompt v1.0):** hardcoded `micro`, `§1.9` Jaimini `bhavaArudhas=—` + dropped `UL`/`Karakamsa`/`Argala`/`Upagrahas`, `§1.6` Ishta/Kashta `— [U]` lookup mismatch, `§4.2` `H_WS: —`, `§4.5` identical 9-domain rows, `K06` empty `Observation` column, opaque `S###`/`cdr_*`/`TA##`/`CPI##` IDs, `K10` `prop_domain:*` `0S/0C/1M`, `Q02`/`Q03` `null` values.',
  '6. **Companion AI disclosure note:** `lib/companionV2Schema.ts` defaults `ai_identity_disclosure` to `natural_immersion_honest_when_asked` — worth reviewing if founder prefers upfront AI persona disclosure.',
  '7. **Remaining external verification (`UNVERIFIED_EXTERNAL`):** Live Supabase Migration `044` columns, live `system_prompts`, `platform_settings`, `prompt_recipes`, and live `companions` DB overrides (cannot be read from offline workspace — follow `live_configuration_export_guide.md`).',
  '',
].join('\n'));

console.log('✅ Audit bundle exported cleanly to:', OUT_DIR);
console.log('Prompt assets exported:', promptAssets.length);
console.log('Total prompt bytes:', totalPromptBytes);
console.log('Companion presets exported:', companionsRaw.length);
console.log('Ask Council hits found:', askCouncilHits.length);
console.log('Assembled runtime snapshots:', assemblies.length);
