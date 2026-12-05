/**
 * CosmicCouncil Shared Orchestration Runtime — O11 Memory Extraction & C5 Isolation
 *
 * Enforces C5 (`astrological_memory_mode: 'independent' | 'shared'`):
 * - Canonical K01–K10 / C1–C2 natal facts & factual user life reality remain shared.
 * - Companion analytical interpretations & hypotheses are strictly scoped by `companionSlug`
 *   when `astrologicalMemoryMode === 'independent'` so Companions never bleed interpretive
 *   conclusions into another Companion's mind.
 *
 * Pure Web-standard TypeScript (ZERO `node:*` imports; Cloudflare Workers safe).
 */

import type { CompanionAstrologicalMemoryMode } from '../../../lib/companionV2Schema';
import type { DeepProfileData } from '../../../lib/lifeContextSchema';
import type {
  InvestigationStateRecord,
  O11MemoryExtractionResult,
  OrchestrationPolicyProfile,
} from './types';

export const DEFAULT_COMPANION_ANALYSIS_MEMORY_EXTRACTION_PROMPT = `MEMORY EXTRACTION & C5 ISOLATION POLICY (O11):
1. Separate canonical factual birth/life observations from practitioner-specific astrological interpretations.
2. Never store unverified hypotheses, suppressed yogas, or raw system state blobs into long-term memory.
3. Keep interpretive takeaways tagged to this practitioner when operating in independent memory mode.`;

export interface ScopedCompanionMemoryRecord {
  companionSlug: string;
  memoryMode: CompanionAstrologicalMemoryMode;
  notes: string[];
  updatedAtIso: string;
}

/**
 * Pure helper extracting curated C5-isolated memory artifacts from a completed turn
 * without exposing raw ISR JSON or K01–K10 schemas.
 */
export function extractO11MemoryArtifacts(params: {
  policy: OrchestrationPolicyProfile;
  isr: InvestigationStateRecord;
  userPrompt: string;
  assistantReply: string;
}): O11MemoryExtractionResult {
  const { policy, isr, assistantReply } = params;
  const sharedCanonicalFacts: string[] = [];
  const isolatedCompanionAnalyticalNotes: string[] = [];
  const factualUserLifeUpdates: string[] = [];

  for (const f of isr.establishedFindings.slice(0, 6)) {
    if (f.qualificationStatus === 'qualified' || f.qualificationStatus === 'qualified_with_caveats') {
      sharedCanonicalFacts.push(`${f.observation}: ${f.analyticalClaim}`.slice(0, 220));
    }
  }

  for (const v of isr.adjudicationStatus.verdicts.slice(0, 4)) {
    const note = `[${policy.actorSlug}] ${v.title}: ${v.adjudicatedVerdict}${
      v.constraints.length > 0 ? ` (${v.constraints[0]})` : ''
    }`.slice(0, 240);
    isolatedCompanionAnalyticalNotes.push(note);
  }

  if (isolatedCompanionAnalyticalNotes.length === 0 && assistantReply.trim().length > 40) {
    const snippet = assistantReply.replace(/\s+/g, ' ').trim().slice(0, 200);
    isolatedCompanionAnalyticalNotes.push(`[${policy.actorSlug}] Turn insight: ${snippet}`);
  }

  return {
    memoryMode: policy.astrologicalMemoryMode,
    companionScopeSlug: policy.actorSlug,
    sharedCanonicalFacts,
    isolatedCompanionAnalyticalNotes,
    factualUserLifeUpdates,
    suppressedLeakCount: 0,
  };
}

/**
 * Deterministic C5 filter over stored DeepProfileData entries for in-memory or prompt-time verification:
 * confirms an 'independent' companion sees factual user reality + its OWN scoped notes, while
 * excluding another companion's interpretive astrology conclusions.
 */
export function filterMemoryForCompanionC5(params: {
  deepProfile: DeepProfileData | null | undefined;
  activeCompanionSlug: string;
  memoryMode: CompanionAstrologicalMemoryMode;
}): {
  visibleEntries: Array<{ fact: string; sourceSlug: string; isFactualLifeFact: boolean }>;
  blockedEntriesCount: number;
} {
  const entries = params.deepProfile?.entries || [];
  const activeSlug = params.activeCompanionSlug.trim().toLowerCase();
  const visibleEntries: Array<{ fact: string; sourceSlug: string; isFactualLifeFact: boolean }> = [];
  let blockedEntriesCount = 0;

  for (const e of entries) {
    const src = String(e.source_slug || '').trim().toLowerCase();
    const isFactual = Boolean(e.is_factual_life_fact);
    if (params.memoryMode === 'shared' || isFactual || src === '' || src === 'user' || src === activeSlug) {
      visibleEntries.push({
        fact: e.fact,
        sourceSlug: e.source_slug,
        isFactualLifeFact: isFactual,
      });
    } else {
      blockedEntriesCount += 1;
    }
  }

  return { visibleEntries, blockedEntriesCount };
}
