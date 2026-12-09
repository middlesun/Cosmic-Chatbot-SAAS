/**
 * CosmicCouncil Shared Orchestration Runtime — O01–O04 Task Framing, Depth, Plan & Capability Exposure
 *
 * Phase 1 Upgraded Investigative Brain:
 * - O01 Task Framing & Structured Query/Proposition Decomposition across 25 canonical archetypes
 * - O02 Adaptive Depth Classifier (D0–D5) strictly DECOUPLED from executionMode, with
 *       context-aware follow-up handling and Tier-2 `technicalDirective` depth escalation
 * - O03 Dynamic Investigation Plan unlocking AT01–AT08 (natal, structural, quantitative,
 *       deliverability, conflicts, divisional, methodology, temporal, retrospective)
 * - O04 Progressive Capability Exposure + strict single-tradition guard (Western = 0 Vedic tools!)
 *
 * Pure Web-standard TypeScript (ZERO `node:*` imports; Cloudflare Workers safe).
 */

import { getCapabilitySpec } from '../analyticalToolkit/capabilityRegistry';
import { isRegisteredAnalyticalToolId } from '../analyticalToolkit/toolIds';
import type { K10Proposition } from '../analyticalKernel/k10Types';
import type {
  ExplicitRankingDimension,
  RegisteredAnalyticalToolId,
  RetrievalDepth,
} from '../analyticalToolkit/types';
import type { OpenRouterMessage } from '../openrouter';
import {
  CANONICAL_ARCHETYPE_IDS,
  detectInvestigativeArchetypes,
  extractMentionedDivisions,
  extractMentionedHouses,
  extractMentionedSubjects,
  getArchetypeSpec,
  isValidArchetypeId,
  resolveCouncilMethodologyProfile,
} from './archetypes';
import type {
  AnalyticalDomainBucket,
  InvestigationDepth,
  InvestigativeArchetypeSpec,
  InvestigativeRequirementSpec,
  OrchestrationExecutionMode,
  OrchestrationLlmAdapter,
  OrchestrationPolicyProfile,
  PlannedToolInvocation,
  TaskFramingAndPlan,
  TemporalScopeKind,
  VedicMethodologyLens,
} from './types';

export const DEFAULT_COMPANION_ANALYSIS_TASK_FRAME_PROMPT = `TASK FRAMING & DECOMPOSITION (O01–O04):
Analyze the user's message strictly within this practitioner's methodology and verified birth profile availability.
Decompose the inquiry into:
1. Canonical investigative archetype IDs (1–2 from the allowed list).
2. Explicit temporal scope (none | current_moment | forward_window_search | compare_two_windows | life_phase_arc | retrospective_anchor).
3. Specific planets, houses (1–12), divisional charts (D2–D60), and 1–3 concise testable propositions.
4. Up to 2 high-value bonus registered tool IDs if the inquiry needs a specific additional angle.
5. 1–3 concise analytical objectives and an optional missingLifeContextHint if critical life status is unstated.`;

const TOOL_CEILING_BY_DEPTH: Readonly<Record<InvestigationDepth, number>> = {
  D0: 0,
  D1: 2,
  D2: 4,
  D3: 6,
  D4: 9,
  D5: 12,
};

const DEPTH_RANK: Readonly<Record<InvestigationDepth, number>> = {
  D0: 0,
  D1: 1,
  D2: 2,
  D3: 3,
  D4: 4,
  D5: 5,
};

const CONVERSATIONAL_D0_RE =
  /^(?:(?:hi+|hello+|hey+)(?:[,\s]+(?:how\s+are\s+you|what'?s\s+up|good\s+(?:morning|afternoon|evening)))?|good\s+(?:morning|afternoon|evening)|thanks?|thank\s+you|ok(?:ay)?|got\s+it|how\s+are\s+you|what'?s\s+up|tell\s+me\s+a\s+joke|are\s+you\s+(?:an\s+)?ai|who\s+are\s+you|bye|goodbye|see\s+you)(?:\s+today)?[!?.~\s]*$/i;

const DEEP_COMPARATIVE_RE =
  /\b(?:compare|comparative|versus|vs\.?|conflict|contradict|between\s+\w+\s+and\s+\w+|why\s+did|full\s+audit|deep\s+dive|multi[\s-]?system|cross[\s-]?check|d9|d10|d2|d4|d7|d20|d24|navamsa|dashamsa|shadbala|ashtakavarga|kp\s+sub|jaimini|karaka|both\s+career\s+and|all\s+pillars|job\s+or\s+business|business\s+or\s+job|now\s+or\s+wait)\b/i;

const MULTI_FACTOR_RE =
  /\b(?:when\s+(?:will|should|can|is|could|might|do)|timing|window|dasha|antardasha|pratyantardasha|transit|gochar|saturn|jupiter|rahu|ketu|venus|mars|mercury|sun|moon|career|wealth|finance|money|income|debt|business|startup|marriage|relationship|partner|spouse|divorce|health|vitality|anxiety|stress|child|children|pregnan|education|exam|property|house|abroad|foreign|visa|relocat|legal|court|lawsuit|promotion|job\s+change|offer|retrospective|20[2-3]\d|19\d\d)\b/i;

const ANALYTICAL_FOLLOWUP_CUE_RE =
  /\b(?:what\s+about|how\s+about|and\s+my|next\s+month|next\s+year|next\s+quarter|should\s+i|compare|why\b|tell\s+me\s+more|when\b|offer|that\s+window|could\s+it|dig\s+deeper|go\s+deeper|break\s+down|more\s+detail|what\s+else|which\s+(?:one|month|year|option)|second\s+option|instead|delay|wait|earlier|later)\b/i;

const VALID_TEMPORAL_SCOPES = new Set<TemporalScopeKind>([
  'none',
  'current_moment',
  'forward_window_search',
  'compare_two_windows',
  'life_phase_arc',
  'retrospective_anchor',
]);

const TEMPORAL_DOMAIN_TOOLS = new Set<RegisteredAnalyticalToolId>([
  'findCandidateWindows',
  'compareTimingWindows',
  'getTimingConvergence',
  'getDynamicDomainProfile',
  'getPursuitAlignment',
]);

const RETROSPECTIVE_TOOLS = new Set<RegisteredAnalyticalToolId>([
  'reconstructHistoricalState',
  'getHistoricalAnchors',
  'compareHistoricalPatterns',
  'getPreviousInvestigations',
]);

function extractRecentUserContext(historyMessages?: readonly OpenRouterMessage[]): string {
  if (!historyMessages || historyMessages.length === 0) return '';
  const chunks: string[] = [];
  for (let i = historyMessages.length - 1; i >= 0 && chunks.length < 3; i -= 1) {
    const msg = historyMessages[i];
    if (msg.role !== 'user') continue;
    if (typeof msg.content === 'string') {
      const cleaned = msg.content.trim();
      if (cleaned && !CONVERSATIONAL_D0_RE.test(cleaned)) {
        chunks.push(cleaned.slice(0, 280));
      }
    } else if (Array.isArray(msg.content)) {
      const textParts = msg.content
        .filter((p): p is { type: 'text'; text: string } => p.type === 'text' && typeof p.text === 'string')
        .map((p) => p.text.trim())
        .filter(Boolean);
      const joined = textParts.join(' ');
      if (joined && !CONVERSATIONAL_D0_RE.test(joined)) {
        chunks.push(joined.slice(0, 280));
      }
    }
  }
  return chunks.reverse().join(' | ');
}

export function detectAnalyticalDomain(userPrompt: string): AnalyticalDomainBucket {
  const q = userPrompt.toLowerCase();
  if (/\b(?:career|job|work|promotion|profession|business|startup|vocation|10th\s+house|d10|entrepreneur|offer|resign|layoff)\b/.test(q)) {
    return 'career';
  }
  if (/\b(?:wealth|money|income|salary|finance|savings|debt|loan|investment|2nd\s+house|11th\s+house|d2|prosper|cash\s*flow)\b/.test(q)) {
    return 'wealth';
  }
  if (/\b(?:marriage|love|relationship|partner|spouse|divorce|separat|break[\s-]?up|compatibility|synastry|7th\s+house|d9|navamsa|dating|wedding)\b/.test(q)) {
    return 'relationships';
  }
  if (/\b(?:child|children|baby|pregnan|fertilit|progeny|parenting|d7|saptamsha)\b/.test(q)) {
    return 'family';
  }
  if (/\b(?:educat|study|college|universit|degree|exam|phd|mba|scholarship|d24|siddhamsha)\b/.test(q)) {
    return 'education';
  }
  if (/\b(?:abroad|foreign|visa|immigrat|relocat|property|real\s+estate|buy\s+(?:a\s+)?(?:house|home)|d4|chaturthamsha)\b/.test(q)) {
    return 'residence';
  }
  if (/\b(?:health|wellness|energy|sleep|stress|anxiet|overwhelm|burnout|vitality|6th\s+house|8th\s+house|mental\s+(?:health|peace))\b/.test(q)) {
    return 'health';
  }
  if (/\b(?:spiritual|dharma|karma|purpose|moksha|ketu|9th\s+house|12th\s+house|past[\s-]?life|meditat|d20)\b/.test(q)) {
    return 'spiritual';
  }
  if (/\b(?:when|timing|window|month|year|dasha|mahadasha|antardasha|transit|gochar|retrospective|20[2-3]\d)\b/.test(q)) {
    return 'timing';
  }
  return 'general';
}

export function resolveFocusedLens(
  policy: OrchestrationPolicyProfile
): TaskFramingAndPlan['focusedLens'] {
  if (policy.pillar === 'council') {
    return resolveCouncilMethodologyProfile(policy.actorSlug).focusedLens;
  }
  const strategyText = `${policy.actorSlug} ${policy.specialistExpertise} ${policy.signatureMethodology} ${policy.investigationStrategy}`.toLowerCase();
  if (policy.tradition === 'western') {
    if (/\b(?:hellenistic|whole\s+sign|sect|egyptian\s+bounds|hermetic\s+lots|traditional\s+western)\b/.test(strategyText)) {
      return 'hellenistic';
    }
    return 'western_balanced';
  }
  if (policy.tradition === 'cross_tradition') {
    return null;
  }
  if (/\b(?:kp|krishnamurti|sub[\s-]?lord|cuspal\s+sub|placidus\s+12)\b/.test(strategyText)) {
    return 'kp';
  }
  if (/\b(?:jaimini|atmakaraka|amatyakaraka|darakaraka|karakamsa|rashi\s+drishti)\b/.test(strategyText)) {
    return 'jaimini';
  }
  if (/\b(?:nadi|nakshatra[\s-]?dispositor|stellar\s+jyotish|bhrigu)\b/.test(strategyText)) {
    return 'nakshatra';
  }
  if (/\b(?:ashtakavarga|sav\/bav|bindu\s+specialist)\b/.test(strategyText)) {
    return 'ashtakavarga';
  }
  if (/\b(?:parashari|bphs)\b/.test(strategyText) && !/\b(?:multi[\s-]?method|synthesis|kp|jaimini)\b/.test(strategyText)) {
    return 'parashari';
  }
  return 'balanced';
}

const FACTUAL_EXCLUDED_INTENT_RE =
  /\b(?:why|how\s+(?:will|does|do|is|are|can|could|should)|should\s+i|will\s+i|when\s+(?:will|should|can|is|could|do|does)|best\s+(?:window|time|month|year)|next\s+(?:year|month|quarter|week)|future|predict|forecast|outcome|deliver|promise|block|delay|strength|weak|strongest|weakest|benefic|malefic|good\s+or\s+bad|mean|meaning|impact|effect|career|job|work|business|startup|marriage|relationship|partner|spouse|wealth|money|finance|income|debt|health|child|children|exam|educat|abroad|visa|property|remedy|yoga|dosha|shadbala|ashtakavarga|kp|sub[\s-]?lord|jaimini|karaka|arudha|lal\s*kitab|varga|navamsa|dashamsa|d9|d10|d2|d4|d7|d20|d24|d60|20[2-3]\d|19\d\d)\b/i;

const FACTUAL_DASHA_LOOKUP_RE =
  /^(?:(?:which|what(?:'s|\s+is|\s+are)?|tell\s+me(?:\s+my)?|show\s+me(?:\s+my)?|check(?:\s+my)?)\s+)?(?:my\s+)?(?:current(?:ly)?|running|present|active)?\s*(?:vimshottari\s+)?(?:dasha|mahadasha|antardasha|pratyantardasha|planetary\s+period)(?:\s+(?:am\s+i|i\s+am|is|are|right\s+now|now|today|currently|running|in))?(?:\s+(?:currently|running|right\s+now|now|today|in))*\??$/i;

const FACTUAL_DASHA_CONTAINED_RE =
  /\b(?:which|what(?:'s|\s+is|\s+are)?|tell\s+me|show\s+me|check)\b.*\b(?:current|running|active|present|now|today)?\s*(?:mahadasha|antardasha|pratyantardasha|dasha)\b/i;

const FACTUAL_PLACEMENT_LOOKUP_RE =
  /\b(?:which|what(?:'s|\s+is)?|where(?:'s|\s+is)?|tell\s+me|show\s+me|check)\b.*\b(?:ascendant|lagna|moon\s+sign|sun\s+sign|rashi|nakshatra|pada|birth\s+star|sun|moon|mars|mercury|jupiter|venus|saturn|rahu|ketu)\b/i;

const FACTUAL_PLACEMENT_SUBJECT_TARGET_RE =
  /\b(?:ascendant|lagna|moon\s+sign|sun\s+sign|rashi|nakshatra|pada|birth\s+star|sign|house|placed|located|sitting|position)\b/i;

export function isDeterministicFactualChartLookup(userPrompt: string): boolean {
  const trimmed = String(userPrompt || '').trim();
  if (!trimmed) return false;
  const wordCount = trimmed.split(/\s+/).filter(Boolean).length;
  if (wordCount > 14) return false;
  if (DEEP_COMPARATIVE_RE.test(trimmed) || FACTUAL_EXCLUDED_INTENT_RE.test(trimmed)) {
    return false;
  }
  if (/\band\b/i.test(trimmed) && !/\b(?:mahadasha|dasha|sign)\s+and\s+(?:antardasha|nakshatra|house|pada)\b/i.test(trimmed)) {
    return false;
  }
  if (FACTUAL_DASHA_LOOKUP_RE.test(trimmed) || FACTUAL_DASHA_CONTAINED_RE.test(trimmed)) {
    return true;
  }
  if (FACTUAL_PLACEMENT_LOOKUP_RE.test(trimmed) && FACTUAL_PLACEMENT_SUBJECT_TARGET_RE.test(trimmed)) {
    return true;
  }
  return false;
}

export function classifyAdaptiveDepth(params: {
  userPrompt: string;
  policy: OrchestrationPolicyProfile;
  hasChart: boolean;
  isListenOnly?: boolean;
  hasAttachments?: boolean;
  technicalDirective?: string | null;
  historyMessages?: readonly OpenRouterMessage[];
}): {
  depth: InvestigationDepth;
  rationale: string;
  isConversationalZeroTool: boolean;
  isDeterministicFactualChartLookup: boolean;
} {
  const {
    userPrompt,
    policy,
    hasChart,
    isListenOnly,
    hasAttachments,
    technicalDirective,
    historyMessages,
  } = params;
  const trimmed = userPrompt.trim();
  const hasDirective = Boolean(technicalDirective && technicalDirective.trim().length > 0);
  const combinedForEval = hasDirective ? `${trimmed}\n${technicalDirective!.trim()}` : trimmed;

  // Explicit D0 checks: decoupled strictly from executionMode!
  if (
    isListenOnly ||
    policy.advisoryMode === 'listen_only' ||
    policy.astrologyEntryRule === 'never' ||
    (CONVERSATIONAL_D0_RE.test(trimmed) && !hasAttachments && !hasDirective) ||
    !hasChart
  ) {
    return {
      depth: 'D0',
      rationale: !hasChart
        ? 'No compiled birth profile attached; conversational/non-tool posture (D0).'
        : policy.astrologyEntryRule === 'never' || isListenOnly
        ? 'Companion posture / listen-only boundary locks conversational D0.'
        : 'Conversational greeting or identity turn classified D0 (0 tools even under comprehensive mode).',
      isConversationalZeroTool: true,
      isDeterministicFactualChartLookup: false,
    };
  }

  const isFollowUpTurn = policy.turnCount > 0 || Boolean(historyMessages && historyMessages.length > 0);
  const hasFollowUpCue = ANALYTICAL_FOLLOWUP_CUE_RE.test(trimmed);
  const asksAstrology =
    /\b(?:chart|horoscope|birth|planet|sign|house|ascendant|lagna|moon|sun|dasha|transit|gochar|nakshatra|aspect|saturn|jupiter|mars|venus|mercury|rahu|ketu|kp|jaimini|varga|d9|d10|d2|d4|d7|d20|d24|career|wealth|relationship|marriage|timing|future|next\s+year|job|business|money|debt|health|stress|abroad|visa|property|exam|child)\b/i.test(
      combinedForEval
    );

  // Brief non-astrological first-turn interpersonal message when practitioner waits for invite.
  // CRITICAL Phase 1 fix: active follow-up turns & analytical cues MUST NOT drop to D0!
  if (
    policy.astrologyEntryRule === 'invite_only' &&
    !asksAstrology &&
    !isFollowUpTurn &&
    !hasFollowUpCue &&
    !hasDirective &&
    !hasAttachments &&
    trimmed.length < 140
  ) {
    return {
      depth: 'D0',
      rationale: 'Invite-only practitioner with first-turn non-astrological prompt classified D0 (0 tools).',
      isConversationalZeroTool: true,
      isDeterministicFactualChartLookup: false,
    };
  }

  // Respect explicit default_depth override, while allowing Tier-2 technicalDirective escalation
  if (policy.defaultDepthOverride && policy.defaultDepthOverride !== 'D0') {
    if (hasDirective && DEPTH_RANK[policy.defaultDepthOverride] < DEPTH_RANK.D3) {
      const escalated: InvestigationDepth = DEEP_COMPARATIVE_RE.test(combinedForEval) ? 'D4' : 'D3';
      return {
        depth: escalated,
        rationale: `Tier-2 technical directive escalated configured ${policy.defaultDepthOverride} depth to ${escalated}.`,
        isConversationalZeroTool: false,
        isDeterministicFactualChartLookup: false,
      };
    }
    return {
      depth: policy.defaultDepthOverride,
      rationale: `Using configured practitioner depth target ${policy.defaultDepthOverride}.`,
      isConversationalZeroTool: false,
      isDeterministicFactualChartLookup: false,
    };
  }

  if (!hasDirective && !hasAttachments && isDeterministicFactualChartLookup(trimmed)) {
    return {
      depth: 'D1',
      rationale: 'Direct deterministic factual D1 placement/Dasha lookup classified D1 (lightweight factual tools).',
      isConversationalZeroTool: false,
      isDeterministicFactualChartLookup: true,
    };
  }

  const wordCount = trimmed.split(/\s+/).filter(Boolean).length;
  const hasMultipleDomains =
    (/\b(?:career|job|work|business|startup)\b/i.test(combinedForEval) &&
      /\b(?:wealth|money|finance|income|debt|relationship|marriage|abroad|property)\b/i.test(combinedForEval)) ||
    /\b(?:relationship|marriage)\b/i.test(combinedForEval) &&
      /\b(?:wealth|money|family|child|career)\b/i.test(combinedForEval) ||
    combinedForEval.includes(' and ');

  let depth: InvestigationDepth;
  let rationale: string;

  if (
    (DEEP_COMPARATIVE_RE.test(combinedForEval) && (hasMultipleDomains || wordCount >= 12 || hasDirective)) ||
    /\b(?:exhaustive|complete\s+forensic|everything\s+about\s+my\s+chart|all\s+pillars)\b/i.test(combinedForEval)
  ) {
    depth = wordCount >= 32 || /\bexhaustive|all\s+pillars|everything\s+about\s+my\s+chart\b/i.test(combinedForEval)
      ? 'D5'
      : 'D4';
    rationale = `Comparative / multi-system / multi-domain analytical query requires ${depth} depth + REFINE.`;
  } else if (
    (MULTI_FACTOR_RE.test(combinedForEval) && (wordCount >= 11 || hasMultipleDomains)) ||
    DEEP_COMPARATIVE_RE.test(combinedForEval) ||
    /\b(?:why\s+did|what\s+happened\s+in|compare\s+(?:timing|window|month|quarter|year)|job\s+vs\s+business)\b/i.test(combinedForEval)
  ) {
    depth = 'D3';
    rationale = 'Multi-factor or comparative question requiring promise + constraint + timing synthesis (D3).';
  } else if (MULTI_FACTOR_RE.test(combinedForEval) || asksAstrology || (isFollowUpTurn && hasFollowUpCue)) {
    depth = wordCount >= 6 || (isFollowUpTurn && hasFollowUpCue) ? 'D2' : 'D1';
    rationale =
      depth === 'D2'
        ? isFollowUpTurn && hasFollowUpCue
          ? 'Context-aware analytical follow-up turn mapped to D2 (targeted tools using thread continuity).'
          : 'Focused astrological domain inquiry mapped to D2 (targeted tools).'
        : 'Brief orientation astrological query mapped to D1 (lightweight tools).';
  } else if (isFollowUpTurn) {
    depth = 'D2';
    rationale = 'Active consultation follow-up mapped to D2 to preserve continuous chart investigation.';
  } else {
    depth = 'D1';
    rationale = 'General contextual prompt mapped to D1 lightweight chart check.';
  }

  // Tier-2 Follow-Up Chip Escalation Guarantee: technicalDirective escalates at least to D3
  if (hasDirective && DEPTH_RANK[depth] < DEPTH_RANK.D3) {
    depth = 'D3';
    rationale = `Tier-2 technical directive escalated investigation depth to D3 for deeper AT01–AT08 verification.`;
  }

  return {
    depth,
    rationale,
    isConversationalZeroTool: false,
    isDeterministicFactualChartLookup: false,
  };
}

function isToolOperational(toolId: string): boolean {
  const spec = getCapabilitySpec(toolId);
  return Boolean(spec && spec.status !== 'unavailable' && spec.status !== 'incompatible');
}

function toolDedupKey(item: PlannedToolInvocation): string {
  const houses = item.targetHouses ? item.targetHouses.join(',') : String(item.targetHouse || '');
  const subjects = item.subjects ? item.subjects.join(',') : String(item.subject || '');
  return `${item.toolId}|${subjects}|${houses}|${item.domainId || ''}|${item.division || ''}|${item.dimension || ''}|${item.referenceDateIso || ''}`;
}

function buildLensMethodTools(
  focusedLens: VedicMethodologyLens,
  depth: InvestigationDepth,
  primaryHouse: number
): PlannedToolInvocation[] {
  const rDepth: RetrievalDepth = depth === 'D4' || depth === 'D5' ? 'R2' : 'R1';
  switch (focusedLens) {
    case 'kp':
      return [
        {
          toolId: 'investigateKP',
          retrievalDepth: depth === 'D1' ? 'R1' : 'R2',
          targetHouse: primaryHouse,
          methodology: 'kp',
          reason: 'Primary KP Placidus cuspal sub-lord and 4-level ABCD significator check',
        },
        {
          toolId: 'getKPData',
          retrievalDepth: rDepth,
          methodology: 'kp',
          reason: 'Inspect isolated KP Placidus 12-cusp sub-lord table and stellar links',
        },
      ];
    case 'jaimini':
      return [
        {
          toolId: 'investigateJaimini',
          retrievalDepth: depth === 'D1' ? 'R1' : 'R2',
          methodology: 'jaimini',
          reason: 'Primary Jaimini Chara Karakas (AK..DK), Rashi Drishti, and Karakamsa audit',
        },
        {
          toolId: 'investigateDivisional',
          retrievalDepth: rDepth,
          methodology: 'divisional',
          reason: 'Cross-check Navamsa Swamsa/Karakamsa divisional corroboration',
        },
      ];
    case 'nakshatra':
      return [
        {
          toolId: 'investigateNakshatra',
          retrievalDepth: depth === 'D1' ? 'R1' : 'R2',
          methodology: 'nakshatra',
          reason: 'Inspect stellar Nakshatra lords, Pada alignment, and star-lord linkages',
        },
        {
          toolId: 'getDispositorNetwork',
          retrievalDepth: rDepth,
          methodology: 'structural',
          reason: 'Trace planetary dispositor chains linking stellar combinations',
        },
      ];
    case 'ashtakavarga':
      return [
        {
          toolId: 'investigateAshtakavarga',
          retrievalDepth: depth === 'D1' ? 'R1' : 'R2',
          methodology: 'ashtakavarga',
          reason: 'Evaluate neutral BAV/SAV bindu distribution prioritized by specialist methodology',
        },
        {
          toolId: 'rankPlanets',
          retrievalDepth: 'R2',
          dimension: 'bav_natal_bindus' as ExplicitRankingDimension,
          reason: 'Rank eligible classical planets explicitly on bav_natal_bindus',
        },
      ];
    case 'parashari':
      return [
        {
          toolId: 'investigateParashari',
          retrievalDepth: rDepth,
          methodology: 'vedic_parashari',
          reason: 'Isolated Parashari Rashi, Bhavesha, Yoga, and Graha Drishti audit',
        },
        ...(DEPTH_RANK[depth] >= DEPTH_RANK.D3
          ? [
              {
                toolId: 'investigateClassicalRules' as RegisteredAnalyticalToolId,
                retrievalDepth: 'R1' as RetrievalDepth,
                methodology: 'classical_rules',
                reason: 'Verify registered classical qualification rules and modification lineage',
              },
            ]
          : []),
      ];
    case 'balanced':
    default:
      return [];
  }
}

function buildDynamicVedicToolPlan(params: {
  depth: InvestigationDepth;
  executionMode: OrchestrationExecutionMode;
  archetypes: readonly InvestigativeArchetypeSpec[];
  activeRequirements: readonly InvestigativeRequirementSpec[];
  focusedLens: VedicMethodologyLens;
  k08Domain: string | null;
  mentionedSubjects: readonly string[];
  mentionedHouses: readonly number[];
  mentionedDivisions: readonly string[];
  bonusTools: readonly RegisteredAnalyticalToolId[];
  retrospectiveDateIso?: string | null;
  isDeterministicFactualChartLookup?: boolean;
  userPrompt?: string;
}): PlannedToolInvocation[] {
  const {
    depth,
    executionMode,
    archetypes,
    activeRequirements,
    focusedLens,
    k08Domain,
    mentionedSubjects,
    mentionedHouses,
    mentionedDivisions,
    bonusTools,
    retrospectiveDateIso,
    isDeterministicFactualChartLookup: factualLookup,
    userPrompt,
  } = params;

  const ceiling = TOOL_CEILING_BY_DEPTH[depth];
  if (ceiling <= 0 || executionMode === 'single_pass') {
    return [];
  }
  const effectiveCeiling =
    executionMode === 'tool_assisted' ? Math.min(ceiling, 4) : ceiling;

  const primaryHouse = mentionedHouses[0] ?? archetypes[0]?.defaultHouses[0] ?? 10;
  const candidates: PlannedToolInvocation[] = [];
  const seenKeys = new Set<string>();
  const seenToolIds = new Set<string>();

  const pushIfOperational = (raw: PlannedToolInvocation, allowSameToolDifferentTarget = true) => {
    if (!isToolOperational(raw.toolId)) return;
    const item: PlannedToolInvocation = { ...raw };

    // Bind explicit domainId onto temporal domain tools when archetype specifies one
    if (k08Domain && !item.domainId && TEMPORAL_DOMAIN_TOOLS.has(item.toolId)) {
      item.domainId = k08Domain;
    }
    // Bind explicit retrospective cutoff date on AT08 retrospective tools
    if (retrospectiveDateIso && !item.referenceDateIso && RETROSPECTIVE_TOOLS.has(item.toolId)) {
      item.referenceDateIso = retrospectiveDateIso;
    }
    // Guarantee explicit dimension if rankPlanets was requested as a bonus tool
    if (item.toolId === 'rankPlanets' && !item.dimension) {
      item.dimension = 'q02_ph_d01_intrinsic_capacity';
    }

    const key = toolDedupKey(item);
    if (seenKeys.has(key)) return;
    if (!allowSameToolDifferentTarget && seenToolIds.has(item.toolId)) return;
    seenKeys.add(key);
    seenToolIds.add(item.toolId);
    candidates.push(item);
  };

  if (factualLookup) {
    pushIfOperational({
      toolId: 'getChartOverview',
      retrievalDepth: 'R0',
      requirementId: 'req_d1_factual_overview',
      reason: 'Retrieve verified D1 Lagna, Moon, Nakshatra, and planetary sign placements',
    });
    if (/\b(?:dasha|mahadasha|antardasha|pratyantardasha|period)\b/i.test(userPrompt || '')) {
      pushIfOperational({
        toolId: 'getCurrentPeriods',
        retrievalDepth: 'R1',
        requirementId: 'req_d1_factual_periods',
        reason: 'Retrieve active Vimshottari Mahadasha, Antardasha, and Pratyantardasha stack',
      });
    }
    return candidates.slice(0, effectiveCeiling);
  }

  // 1. Always orient lightly with getChartOverview first on D1–D5 (keeps baseline provenance & Lagna/Moon grounded)
  pushIfOperational({
    toolId: 'getChartOverview',
    retrievalDepth: depth === 'D1' ? 'R0' : 'R1',
    reason: 'Establish ascendant, Moon, Nakshatra, and canonical snapshot provenance baseline',
  });

  // 2. Specialist methodology primacy (enforces distinct investigative footprints for KP, Jaimini, Parashari, Nadi, Ashtakavarga)
  if (focusedLens !== 'balanced') {
    const lensTools = buildLensMethodTools(focusedLens, depth, primaryHouse);
    for (const lt of lensTools.slice(0, depth === 'D1' ? 1 : 2)) {
      pushIfOperational(lt);
    }
  }

  // 3. Archetype mandatory requirements active at current depth (first tool of each requirement first for broad coverage!)
  // When a query pairs a natal domain with explicit timing requirements, interleave the first 2 timing checks
  // right after the lead 2 natal checks so forward/comparative window tools fit cleanly inside D2/D3 budgets.
  const timingReqs = activeRequirements.filter((r) => r.category === 'temporal');
  const otherReqs = activeRequirements.filter((r) => r.category !== 'temporal');
  const orderedReqs =
    timingReqs.length > 0 && otherReqs.length > 2
      ? [...otherReqs.slice(0, 2), ...timingReqs.slice(0, 2), ...otherReqs.slice(2), ...timingReqs.slice(2)]
      : activeRequirements;
  for (const r of orderedReqs) {
    if (r.tools.length > 0) {
      pushIfOperational(r.tools[0]);
    }
  }

  // 4. Explicit user-mentioned planets, houses, and divisions
  for (const subject of mentionedSubjects.slice(0, 2)) {
    if (subject === 'Rahu' || subject === 'Ketu') {
      pushIfOperational(
        {
          toolId: 'getNodalCondition',
          retrievalDepth: DEPTH_RANK[depth] >= DEPTH_RANK.D3 ? 'R2' : 'R1',
          subject,
          reason: `Inspect Q02 7D Nodal Condition Intelligence for user-mentioned ${subject}`,
        },
        false
      );
    } else {
      pushIfOperational({
        toolId: 'getPlanetaryHealth',
        retrievalDepth: DEPTH_RANK[depth] >= DEPTH_RANK.D3 ? 'R2' : 'R1',
        subject,
        reason: `Inspect Q02 5D planetary health for user-mentioned ${subject}`,
      });
    }
  }

  for (const h of mentionedHouses.slice(0, 2)) {
    pushIfOperational({
      toolId: 'getHouseIntelligence',
      retrievalDepth: 'R2',
      targetHouse: h,
      reason: `Verify Bhavesha, occupants, SAV, and multi-frame shifts for user-mentioned House ${h}`,
    });
  }

  for (const div of mentionedDivisions.slice(0, 1)) {
    if (div !== 'D1') {
      pushIfOperational({
        toolId: 'getDivisionalChart',
        retrievalDepth: depth === 'D5' ? 'R3' : 'R2',
        division: div,
        reason: `Cross-check user-mentioned ${div} divisional chart without Varga averaging`,
      });
    }
  }

  // 5. Secondary tools inside active mandatory requirements
  for (const r of activeRequirements) {
    for (const extra of r.tools.slice(1)) {
      pushIfOperational(extra);
    }
  }

  // 6. Validated LLM-suggested bonus tools (if budget remains)
  for (const toolId of bonusTools.slice(0, 2)) {
    pushIfOperational(
      {
        toolId,
        retrievalDepth: DEPTH_RANK[depth] >= DEPTH_RANK.D4 ? 'R2' : 'R1',
        domainId: k08Domain && TEMPORAL_DOMAIN_TOOLS.has(toolId) ? k08Domain : undefined,
        targetHouse:
          toolId === 'getHouseIntelligence' || toolId === 'investigateKP' ? primaryHouse : undefined,
        reason: `Dynamic framing bonus probe selected for query nuance (${toolId})`,
      },
      false
    );
  }

  // 7. Deep audit reliability & cross-method reinforcement on D4/D5 when slots remain
  if (DEPTH_RANK[depth] >= DEPTH_RANK.D4) {
    if (focusedLens === 'balanced') {
      pushIfOperational(
        {
          toolId: 'investigateMultiMethod',
          retrievalDepth: 'R2',
          reason: 'Cross-verify Parashari, KP, Jaimini, and Ashtakavarga concordance for deep audit',
        },
        false
      );
      pushIfOperational(
        {
          toolId: 'getConfigurationDeliverability',
          retrievalDepth: 'R2',
          reason: 'Stress-test yogas, cancellations, and configuration deliverability gates',
        },
        false
      );
    }
    pushIfOperational(
      {
        toolId: 'getChartReliability',
        retrievalDepth: 'R2',
        reason: 'Audit Q08 birth-time sensitivity, cusp proximity, and provisional bounds',
      },
      false
    );
  } else if (depth === 'D3') {
    pushIfOperational(
      {
        toolId: 'getChartReliability',
        retrievalDepth: 'R1',
        reason: 'Verify birth-time integrity and provisional measurement caveats',
      },
      false
    );
  }

  return candidates.slice(0, effectiveCeiling);
}

function mapToK10Domain(domain: AnalyticalDomainBucket): K10Proposition['domain'] {
  if (domain === 'career' || domain === 'wealth' || domain === 'relationships') {
    return domain;
  }
  if (domain === 'timing') {
    return 'temporal';
  }
  return 'general';
}

function buildQuestionAnchoredPropositions(params: {
  userPrompt: string;
  primaryDomain: AnalyticalDomainBucket;
  archetypes: readonly InvestigativeArchetypeSpec[];
  tradition: TaskFramingAndPlan['tradition'];
  focusedLens: TaskFramingAndPlan['focusedLens'];
  mentionedSubjects: readonly string[];
  mentionedHouses: readonly number[];
  llmPropositions: readonly string[];
}): K10Proposition[] {
  const {
    userPrompt,
    primaryDomain,
    archetypes,
    tradition,
    focusedLens,
    mentionedSubjects,
    mentionedHouses,
    llmPropositions,
  } = params;

  const scope: K10Proposition['methodologyScope'] =
    tradition === 'western'
      ? ['western_tropical', 'cross_tradition']
      : focusedLens === 'kp'
      ? ['kp']
      : focusedLens === 'jaimini'
      ? ['jaimini']
      : focusedLens === 'parashari'
      ? ['vedic_parashari']
      : ['vedic_parashari', 'kp', 'jaimini'];

  const primary = archetypes[0];
  const primaryHouses =
    mentionedHouses.length > 0
      ? [...mentionedHouses]
      : primary?.defaultHouses?.length
      ? [...primary.defaultHouses]
      : [1];

  const props: K10Proposition[] = [
    {
      propositionId: `prop_${primary?.id || primaryDomain}_primary`,
      title: primary ? `${primary.label}` : `Primary inquiry deliverability (${primaryDomain})`,
      statement:
        llmPropositions[0]?.trim() ||
        `Verified chart structure and active pathways support grounded counsel regarding: "${userPrompt.trim().slice(0, 150)}".`,
      propositionKind:
        primary?.domain === 'timing' ? 'domain_deliverability' : 'domain_deliverability',
      domain: mapToK10Domain(primary?.domain ?? primaryDomain),
      targetSubjects: mentionedSubjects as K10Proposition['targetSubjects'],
      targetHouses: primaryHouses,
      targetFunctionRefs: [],
      targetConfigurationIds: [],
      methodologyScope: scope,
      initialProposedVerdict: 'conditional',
      temporalExtensionSlot: null,
    },
  ];

  // Comparative split proposition for employment vs entrepreneurship
  if (primary?.id === 'career_job_vs_business') {
    props.push({
      propositionId: 'prop_career_enterprise_risk',
      title: 'Independent enterprise vs. structured service trade-off',
      statement:
        llmPropositions[1]?.trim() ||
        '7th/3rd/11th independent enterprise pathways show sufficient structural backing and acceptable bottleneck exposure relative to 6th/10th structured service.',
      propositionKind: 'domain_deliverability',
      domain: 'career',
      targetSubjects: mentionedSubjects as K10Proposition['targetSubjects'],
      targetHouses: [6, 7, 3, 11],
      targetFunctionRefs: [],
      targetConfigurationIds: [],
      methodologyScope: scope,
      initialProposedVerdict: 'conditional',
      temporalExtensionSlot: null,
    });
  } else if (archetypes[1]) {
    const secondary = archetypes[1];
    props.push({
      propositionId: `prop_${secondary.id}_secondary`,
      title: secondary.label,
      statement:
        llmPropositions[1]?.trim() ||
        `Secondary ${secondary.label.toLowerCase()} testimony aligns with primary structural promise without unaddressed constraints.`,
      propositionKind: 'domain_deliverability',
      domain: mapToK10Domain(secondary.domain),
      targetSubjects: mentionedSubjects as K10Proposition['targetSubjects'],
      targetHouses: [...secondary.defaultHouses],
      targetFunctionRefs: [],
      targetConfigurationIds: [],
      methodologyScope: scope,
      initialProposedVerdict: 'conditional',
      temporalExtensionSlot: null,
    });
  } else if (primaryDomain === 'career' && /\b(?:wealth|money|income|finance|salary)\b/i.test(userPrompt)) {
    props.push({
      propositionId: 'prop_query_wealth_cross',
      title: 'Wealth & financial conversion from career effort',
      statement:
        llmPropositions[1]?.trim() ||
        '2nd/11th wealth pathways sustain tangible financial conversion from career effort.',
      propositionKind: 'domain_deliverability',
      domain: 'wealth',
      targetSubjects: mentionedSubjects as K10Proposition['targetSubjects'],
      targetHouses: [2, 11],
      targetFunctionRefs: [],
      targetConfigurationIds: [],
      methodologyScope: scope,
      initialProposedVerdict: 'conditional',
      temporalExtensionSlot: null,
    });
  }

  return props.slice(0, 3);
}

function buildBlindLensSpecs(params: {
  depth: InvestigationDepth;
  executionMode: OrchestrationExecutionMode;
  policy: OrchestrationPolicyProfile;
  tradition: TaskFramingAndPlan['tradition'];
  focusedLens: TaskFramingAndPlan['focusedLens'];
  temporalScope: TemporalScopeKind;
}): TaskFramingAndPlan['blindLensSpecs'] {
  const { depth, executionMode, policy, tradition, focusedLens, temporalScope } = params;
  if (depth === 'D0' || executionMode === 'single_pass' || executionMode === 'tool_assisted') {
    return [];
  }
  if (executionMode === 'adaptive_multipass' && (depth === 'D1' || depth === 'D2')) {
    return [];
  }

  const personaTag = `${policy.actorDisplayName} (${policy.specialistExpertise || policy.tradition})`;

  // Western / Hellenistic: strictly Tropical text-only blind lenses (0 Vedic findings ever!)
  if (tradition === 'western') {
    const lenses: TaskFramingAndPlan['blindLensSpecs'] = [
      {
        lensId: 'lens_sect_dignity',
        lensTitle: `${personaTag} · Sect & Essential Dignity`,
        focusInstruction:
          'Analyze Diurnal/Nocturnal Sect, Chart Ruler, Mutual Receptions, and Dispositor chains strictly from verified Tropical Western dossier data. Never mention Vedic/Sidereal concepts.',
        methodologyFocus: policy.signatureMethodology || 'Tropical Sect & Dignity',
        evidenceSliceFilter: 'western_all',
      },
      {
        lensId: 'lens_aspects_timing',
        lensTitle: `${personaTag} · Core Aspects & Profections`,
        focusInstruction:
          'Evaluate tight <=2.5 deg Tropical aspects, configurations, Annual Profections, Secondary Progressions, and active outer transits.',
        methodologyFocus: policy.investigationStrategy || 'Tight Aspect & Multi-Clock Timing',
        evidenceSliceFilter: 'western_all',
      },
      {
        lensId: 'lens_falsification',
        lensTitle: `${personaTag} · Contrarian Check`,
        focusInstruction:
          'Identify Contrary-to-Sect friction, detriment bottlenecks, cusp uncertainty, or real-life caveats without referencing Sidereal Jyotish.',
        methodologyFocus: policy.refinementPhilosophy || 'Falsification & Caveat Audit',
        evidenceSliceFilter: 'western_all',
      },
    ];
    return depth === 'D4' || depth === 'D5' ? lenses : lenses.slice(0, 2);
  }

  // Specialist Vedic lenses tailored to focusedLens with genuinely isolated evidence slices!
  if (focusedLens === 'kp') {
    const kpLenses: TaskFramingAndPlan['blindLensSpecs'] = [
      {
        lensId: 'lens_kp_cuspal',
        lensTitle: `${personaTag} · KP Cuspal Sub-Lords`,
        focusInstruction:
          'Examine ONLY isolated KP Placidus cuspal sub-lords, Nakshatra star-lord overrides, and ABCD significators. Flag birth-time sensitivity directly.',
        methodologyFocus: 'KP Placidus Cuspal Sub-Lord Analysis',
        evidenceSliceFilter: 'kp',
      },
      {
        lensId: 'lens_timing_convergence',
        lensTitle: `${personaTag} · Vimshottari & Transit Clocks`,
        focusInstruction:
          'Examine ONLY temporal period/transit evidence (MD/AD/PD lords, candidate windows, concordance). Include paired bracket start/end dates.',
        methodologyFocus: 'KP / Vimshottari Temporal Activation',
        evidenceSliceFilter: 'temporal',
      },
      {
        lensId: 'lens_contrarian_auditor',
        lensTitle: `${personaTag} · Falsification & Sensitivity Audit`,
        focusInstruction:
          'Examine ONLY constraints, conflicts, bottlenecks, and Q08 cusp precision boundaries. Actively challenge fragile minute-sensitive claims.',
        methodologyFocus: policy.refinementPhilosophy || 'Epistemic Contradiction Testing',
        evidenceSliceFilter: 'contrarian',
      },
    ];
    return kpLenses;
  }

  if (focusedLens === 'jaimini') {
    const jaiminiLenses: TaskFramingAndPlan['blindLensSpecs'] = [
      {
        lensId: 'lens_jaimini_karakas',
        lensTitle: `${personaTag} · Chara Karakas & Karakamsa`,
        focusInstruction:
          'Examine ONLY Jaimini Chara Karakas (AK..DK), Rashi Drishti, and Navamsa/Swamsa alignment. Do NOT invent Chara Dasha dates.',
        methodologyFocus: 'Jaimini Karaka & Sign-Aspect Framework',
        evidenceSliceFilter: 'jaimini',
      },
      {
        lensId: 'lens_timing_convergence',
        lensTitle: `${personaTag} · Temporal Activation (Vimshottari)`,
        focusInstruction:
          'Examine ONLY verified Vimshottari/transit findings and explicitly disclose that active timing clocks are Vimshottari (not standalone Chara Dasha).',
        methodologyFocus: 'Verified Temporal Clocks',
        evidenceSliceFilter: 'temporal',
      },
      {
        lensId: 'lens_contrarian_auditor',
        lensTitle: `${personaTag} · Falsification & Bottleneck Check`,
        focusInstruction:
          'Examine ONLY structural constraints, contradictions, and birth-time caveats. Challenge optimistic or fatalistic shortcuts.',
        methodologyFocus: policy.refinementPhilosophy || 'Epistemic Contradiction Testing',
        evidenceSliceFilter: 'contrarian',
      },
    ];
    return jaiminiLenses;
  }

  // Balanced / Parashari / Nakshatra / Ashtakavarga Vedic lenses with strictly isolated slices
  const parashariLens = {
    lensId: 'lens_structural_parashari',
    lensTitle: `${personaTag} · Parashari Structure & Vargas`,
    focusInstruction:
      'Examine ONLY D1 house lords, functional deliverability, Bhava-Chalit shifts, Yogas, and divisional charts (D9/D10/etc.). Do NOT invent degrees.',
    methodologyFocus: policy.signatureMethodology || 'Parashari & Divisional Promise',
    evidenceSliceFilter: 'parashari' as const,
  };
  const kpLens = {
    lensId: 'lens_kp_precision',
    lensTitle: `${personaTag} · KP Sub-Lord Check`,
    focusInstruction:
      'Examine ONLY isolated KP Placidus cuspal sub-lord and Nakshatra stellar link findings strictly within birth-time tolerance. If none are present in your slice, state that honestly.',
    methodologyFocus: 'Isolated KP Verification',
    evidenceSliceFilter: 'kp' as const,
  };
  const jaiminiLens = {
    lensId: 'lens_jaimini_lens',
    lensTitle: `${personaTag} · Jaimini Karakas`,
    focusInstruction:
      'Examine ONLY Jaimini Chara Karakas, Rashi Drishti, and Swamsa/D9 evidence. If absent from your slice, state that clearly without guessing.',
    methodologyFocus: 'Isolated Jaimini Verification',
    evidenceSliceFilter: 'jaimini' as const,
  };
  const temporalLens = {
    lensId: 'lens_timing_convergence',
    lensTitle: `${personaTag} · Multi-Clock Timing`,
    focusInstruction:
      'Examine ONLY Vimshottari Dasha/Antardasha, period-lord responsibilities, transit episodes, and candidate windows with paired bracket dates.',
    methodologyFocus: 'Multi-Clock Timing Convergence',
    evidenceSliceFilter: 'temporal' as const,
  };
  const contrarianLens = {
    lensId: 'lens_contrarian_auditor',
    lensTitle: `${personaTag} · Falsification & Bottleneck Check`,
    focusInstruction:
      'Examine ONLY constraining pathways, conflicts, cancellations, provisional limits, and birth-time sensitivity risks to challenge overclaims.',
    methodologyFocus: policy.refinementPhilosophy || 'Epistemic Contradiction Testing',
    evidenceSliceFilter: 'contrarian' as const,
  };

  if (executionMode === 'comprehensive' && (depth === 'D4' || depth === 'D5')) {
    return temporalScope !== 'none'
      ? [parashariLens, kpLens, temporalLens, contrarianLens]
      : [parashariLens, kpLens, jaiminiLens, contrarianLens];
  }
  return temporalScope !== 'none'
    ? [parashariLens, temporalLens, contrarianLens]
    : [parashariLens, kpLens, contrarianLens];
}

interface StructuredLlmFramingPayload {
  archetypeIds?: unknown;
  temporalScope?: unknown;
  subjects?: unknown;
  houses?: unknown;
  divisions?: unknown;
  propositions?: unknown;
  bonusTools?: unknown;
  objectives?: unknown;
  missingLifeContextHint?: unknown;
}

export async function runTaskFramingAndPlanning(params: {
  userPrompt: string;
  policy: OrchestrationPolicyProfile;
  hasChart: boolean;
  referenceDateIso?: string;
  technicalDirective?: string | null;
  historyMessages?: readonly OpenRouterMessage[];
  isListenOnly?: boolean;
  hasAttachments?: boolean;
  framingModel: string;
  taskFrameOverridePrompt?: string | null;
  llmAdapter?: OrchestrationLlmAdapter;
  abortSignal?: AbortSignal;
}): Promise<TaskFramingAndPlan> {
  const {
    userPrompt,
    policy,
    hasChart,
    technicalDirective,
    historyMessages,
    isListenOnly,
    hasAttachments,
    framingModel,
  } = params;
  const startedAtMs = Date.now();
  const referenceDateIso = params.referenceDateIso || new Date().toISOString().slice(0, 10);

  const depthEval = classifyAdaptiveDepth({
    userPrompt,
    policy,
    hasChart,
    isListenOnly,
    hasAttachments,
    technicalDirective,
    historyMessages,
  });

  const depth = depthEval.depth;
  const executionMode = policy.executionMode;
  const focusedLens = resolveFocusedLens(policy);
  const recentContextText = extractRecentUserContext(historyMessages);
  const combinedPrompt = technicalDirective?.trim()
    ? `${userPrompt}\n${technicalDirective.trim()}`
    : userPrompt;

  // Deterministic archetype & temporal detection (always available as instant baseline & fallback)
  const detected = detectInvestigativeArchetypes({
    userPrompt,
    technicalDirective,
    recentContextText: policy.turnCount > 0 || (historyMessages?.length ?? 0) > 0 ? recentContextText : null,
    referenceDateIso,
  });

  let selectedArchetypes: InvestigativeArchetypeSpec[] = [...detected.archetypes];
  let temporalScope: TemporalScopeKind = detected.temporalScope;
  let temporalHorizon = detected.temporalHorizon;
  let mentionedSubjects = extractMentionedSubjects(combinedPrompt);
  let mentionedHouses = extractMentionedHouses(combinedPrompt);
  let mentionedDivisions = extractMentionedDivisions(combinedPrompt);
  let llmBonusTools: RegisteredAnalyticalToolId[] = [];
  let llmPropositions: string[] = [];
  let missingLifeContextHint: string | null = null;
  let decompositionSource: TaskFramingAndPlan['decompositionSource'] =
    depthEval.isConversationalZeroTool ? 'zero_tool' : 'deterministic_fallback';

  const isWestern = policy.tradition === 'western';
  const toolCeiling = isWestern ? 0 : TOOL_CEILING_BY_DEPTH[depth];

  // Calculate honest AI call ceiling (O12)
  let aiCallCeiling = 1; // Expression only by default
  if (!depthEval.isConversationalZeroTool) {
    if (executionMode === 'comprehensive') {
      aiCallCeiling = depth === 'D4' || depth === 'D5' ? 8 : 5;
    } else if (executionMode === 'adaptive_multipass') {
      aiCallCeiling = depth === 'D4' || depth === 'D5' ? 6 : 3;
    } else if (executionMode === 'tool_assisted') {
      aiCallCeiling = 2;
    } else {
      aiCallCeiling = 1;
    }
    if (typeof policy.maxAiCallsOverride === 'number' && policy.maxAiCallsOverride > 0) {
      aiCallCeiling = Math.min(aiCallCeiling, policy.maxAiCallsOverride);
    }
  }

  let aiCallsUsed = 0;
  let framingTokensIn = 0;
  let framingTokensOut = 0;
  const objectives: string[] = [
    `Address ${detected.primaryDomain} inquiry (${selectedArchetypes.map((a) => a.label).join(' + ')}) in ${policy.actorDisplayName}'s ${policy.tradition} methodology (${depth}, ${executionMode}).`,
  ];
  if (technicalDirective?.trim()) {
    objectives.push(`Honor escalated Tier-2 analytical directive: ${technicalDirective.trim().slice(0, 180)}`);
  }
  if (hasAttachments) {
    objectives.push(
      'Supplemental user image/PDF attachments present: ground natal/timing analysis in verified chart data while integrating attachment observations safely in final synthesis.'
    );
  }

  // Reuse single optional framing utility LLM call on D3–D5 (zero extra LLM calls vs baseline!)
  if (
    !depthEval.isConversationalZeroTool &&
    params.llmAdapter &&
    (executionMode === 'adaptive_multipass' || executionMode === 'comprehensive') &&
    (depth === 'D3' || depth === 'D4' || depth === 'D5') &&
    aiCallCeiling > 2 &&
    !params.abortSignal?.aborted
  ) {
    const taskFramePrompt =
      params.taskFrameOverridePrompt?.trim() || DEFAULT_COMPANION_ANALYSIS_TASK_FRAME_PROMPT;
    const allowedIdsCsv = CANONICAL_ARCHETYPE_IDS.join(', ');
    try {
      const frameRes = await params.llmAdapter.complete({
        stage: 'framing',
        model: framingModel,
        system: `${taskFramePrompt}\nPractitioner Focus: ${policy.specialistExpertise || policy.tradition}\nSignature Methodology: ${policy.signatureMethodology || 'Balanced'}\nTradition: ${policy.tradition}\nReference Date: ${referenceDateIso}`,
        messages: [
          {
            role: 'user',
            content:
              `Decompose this consultation turn into strict JSON with keys:\n` +
              `{"archetypeIds": string[], "temporalScope": string, "subjects": string[], "houses": number[], "divisions": string[], "propositions": string[], "bonusTools": string[], "objectives": string[], "missingLifeContextHint": string|null}\n` +
              `Allowed archetypeIds (pick 1-2): ${allowedIdsCsv}\n` +
              `Allowed temporalScope: none, current_moment, forward_window_search, compare_two_windows, life_phase_arc, retrospective_anchor\n` +
              (isWestern ? `NOTE: Western tradition — set bonusTools to [].\n` : '') +
              (recentContextText ? `Recent prior user turns: "${recentContextText.slice(0, 320)}"\n` : '') +
              (technicalDirective?.trim() ? `Technical directive: "${technicalDirective.trim().slice(0, 260)}"\n` : '') +
              `User question: "${userPrompt.slice(0, 500)}"`,
          },
        ],
        maxTokens: 320,
        temperature: 0.1,
        jsonMode: true,
        disableReasoning: true,
        abortSignal: params.abortSignal,
      });
      aiCallsUsed += 1;
      framingTokensIn += frameRes.tokensIn;
      framingTokensOut += frameRes.tokensOut;

      const parsed = JSON.parse(frameRes.text) as StructuredLlmFramingPayload | string[];
      if (Array.isArray(parsed)) {
        // Backwards-compatible support for legacy mock LLM returning string[] objectives
        for (const item of parsed.slice(0, 3)) {
          if (typeof item === 'string' && item.trim()) {
            objectives.push(item.trim().slice(0, 180));
          }
        }
      } else if (parsed && typeof parsed === 'object') {
        let acceptedStructuredSignal = false;

        if (Array.isArray(parsed.archetypeIds)) {
          const validatedSpecs = parsed.archetypeIds
            .filter((id): id is string => typeof id === 'string' && isValidArchetypeId(id))
            .map((id) => getArchetypeSpec(id)!)
            .slice(0, 2);
          if (validatedSpecs.length > 0) {
            // Merge LLM-validated archetype with deterministic specific match if distinct
            const merged: InvestigativeArchetypeSpec[] = [...validatedSpecs];
            for (const det of detected.archetypes) {
              if (merged.length >= 2) break;
              if (det.id !== 'general_chart_orientation' && !merged.some((m) => m.id === det.id)) {
                merged.push(det);
              }
            }
            selectedArchetypes = merged.slice(0, 2);
            acceptedStructuredSignal = true;
          }
        }

        if (
          typeof parsed.temporalScope === 'string' &&
          VALID_TEMPORAL_SCOPES.has(parsed.temporalScope as TemporalScopeKind) &&
          temporalScope === 'none' &&
          parsed.temporalScope !== 'none'
        ) {
          temporalScope = parsed.temporalScope as TemporalScopeKind;
          if (!temporalHorizon) {
            const refDt = new Date(`${referenceDateIso.slice(0, 10)}T00:00:00.000Z`);
            const addDays = (days: number) => {
              if (Number.isNaN(refDt.getTime())) return referenceDateIso;
              const copy = new Date(refDt.getTime());
              copy.setUTCDate(copy.getUTCDate() + days);
              return copy.toISOString().slice(0, 10);
            };
            const refYear = Number(referenceDateIso.slice(0, 4)) || new Date().getUTCFullYear();
            if (temporalScope === 'current_moment') {
              temporalHorizon = { startDateIso: referenceDateIso, endDateIso: addDays(90) };
            } else if (temporalScope === 'forward_window_search') {
              temporalHorizon = { startDateIso: referenceDateIso, endDateIso: addDays(365) };
            } else if (temporalScope === 'compare_two_windows') {
              temporalHorizon = { startDateIso: referenceDateIso, endDateIso: `${refYear + 1}-12-31` };
            } else if (temporalScope === 'life_phase_arc') {
              temporalHorizon = { startDateIso: referenceDateIso, endDateIso: addDays(365) };
            } else if (temporalScope === 'retrospective_anchor') {
              const targetYear = refYear - 1;
              temporalHorizon = {
                startDateIso: `${targetYear}-01-01`,
                endDateIso: `${targetYear}-12-31`,
                retrospectiveDateIso: `${targetYear}-06-15`,
              };
            }
          }
          acceptedStructuredSignal = true;
        }

        if (Array.isArray(parsed.subjects)) {
          const validSubjects = parsed.subjects
            .filter((s): s is string => typeof s === 'string')
            .flatMap((s) => extractMentionedSubjects(s));
          mentionedSubjects = Array.from(new Set([...mentionedSubjects, ...validSubjects])).slice(0, 5);
        }

        if (Array.isArray(parsed.houses)) {
          const validHouses = parsed.houses
            .map((h) => Number(h))
            .filter((h) => Number.isInteger(h) && h >= 1 && h <= 12);
          mentionedHouses = Array.from(new Set([...mentionedHouses, ...validHouses])).slice(0, 6);
        }

        if (Array.isArray(parsed.divisions)) {
          const validDivs = parsed.divisions
            .filter((d): d is string => typeof d === 'string')
            .flatMap((d) => extractMentionedDivisions(d));
          mentionedDivisions = Array.from(new Set([...mentionedDivisions, ...validDivs])).slice(0, 4);
        }

        if (Array.isArray(parsed.propositions)) {
          llmPropositions = parsed.propositions
            .filter((p): p is string => typeof p === 'string' && p.trim().length >= 8)
            .map((p) => p.trim().slice(0, 220))
            .slice(0, 3);
          if (llmPropositions.length > 0) acceptedStructuredSignal = true;
        }

        if (!isWestern && Array.isArray(parsed.bonusTools)) {
          llmBonusTools = parsed.bonusTools
            .filter(
              (t): t is RegisteredAnalyticalToolId =>
                typeof t === 'string' && isRegisteredAnalyticalToolId(t) && isToolOperational(t)
            )
            .slice(0, 2);
          if (llmBonusTools.length > 0) acceptedStructuredSignal = true;
        }

        if (Array.isArray(parsed.objectives)) {
          for (const item of parsed.objectives.slice(0, 3)) {
            if (typeof item === 'string' && item.trim()) {
              objectives.push(item.trim().slice(0, 180));
            }
          }
        }

        if (typeof parsed.missingLifeContextHint === 'string' && parsed.missingLifeContextHint.trim()) {
          missingLifeContextHint = parsed.missingLifeContextHint.trim().slice(0, 180);
        }

        if (acceptedStructuredSignal) {
          decompositionSource = 'llm_structured';
        }
      }
    } catch {
      // Deterministic framing fallback always holds cleanly
    }
  }

  const domainCarrier = selectedArchetypes.find((a) => a.k08Domain !== null) ?? selectedArchetypes[0];
  const primaryDomain: AnalyticalDomainBucket =
    selectedArchetypes[0]?.domain === 'timing' && selectedArchetypes[1]
      ? selectedArchetypes[1].domain
      : selectedArchetypes[0]?.domain ?? detected.primaryDomain;

  // Deduplicate mandatory requirements across selected archetypes (Vedic only!)
  const allMandatoryRequirements: InvestigativeRequirementSpec[] = [];
  const activeRequirements: InvestigativeRequirementSpec[] = [];
  if (!isWestern && !depthEval.isConversationalZeroTool && policy.tradition === 'vedic') {
    if (depthEval.isDeterministicFactualChartLookup) {
      const ovReq: InvestigativeRequirementSpec = {
        id: 'req_d1_factual_overview',
        label: 'D1 Chart Overview & Natal Baseline',
        category: 'promise',
        minDepth: 'D1',
        tools: [{ toolId: 'getChartOverview', retrievalDepth: 'R0', reason: 'D1 sign/Nakshatra baseline' }],
      };
      allMandatoryRequirements.push(ovReq);
      activeRequirements.push(ovReq);
      if (/\b(?:dasha|mahadasha|antardasha|pratyantardasha|period)\b/i.test(userPrompt)) {
        const dashaReq: InvestigativeRequirementSpec = {
          id: 'req_d1_factual_periods',
          label: 'Active Vimshottari Dasha Stack',
          category: 'temporal',
          minDepth: 'D1',
          tools: [{ toolId: 'getCurrentPeriods', retrievalDepth: 'R1', reason: 'Active Mahadasha/Antardasha dates' }],
        };
        allMandatoryRequirements.push(dashaReq);
        activeRequirements.push(dashaReq);
      }
    } else {
      const seenReqIds = new Set<string>();
      for (const arch of selectedArchetypes) {
        for (const r of arch.mandatoryRequirements) {
          if (seenReqIds.has(r.id)) continue;
          seenReqIds.add(r.id);
          allMandatoryRequirements.push(r);
          if (DEPTH_RANK[r.minDepth] <= DEPTH_RANK[depth]) {
            activeRequirements.push(r);
          }
        }
      }
    }
  }

  const framingHeuristics: string[] = [];
  if (isWestern) {
    framingHeuristics.push(
      'Strictly stay within Tropical Western / Hellenistic astronomy and vocabulary — do NOT mix Sidereal Lahiri positions, Nakshatras, Dashas, Vargas, or KP sub-lords.'
    );
  } else if (!depthEval.isConversationalZeroTool && policy.tradition === 'vedic') {
    const seenH = new Set<string>();
    for (const arch of selectedArchetypes) {
      for (const h of arch.framingHeuristics) {
        if (!seenH.has(h)) {
          seenH.add(h);
          framingHeuristics.push(h);
        }
      }
    }
    if (focusedLens === 'jaimini') {
      framingHeuristics.push(
        'Honest boundary: active deterministic temporal engines compute Vimshottari Dasha & sidereal transits (no standalone Jaimini Chara Dasha engine yet). State this plainly whenever discussing timing.'
      );
    }
  }

  // STRICT TRADITION GUARD: Western & non-Vedic turns execute ZERO Vedic Lahiri AT01–AT08 tools!
  const vedicLensForPlan: VedicMethodologyLens =
    focusedLens &&
    focusedLens !== 'western_balanced' &&
    focusedLens !== 'hellenistic'
      ? focusedLens
      : 'balanced';

  const plannedTools: PlannedToolInvocation[] =
    depthEval.isConversationalZeroTool || isWestern || policy.tradition !== 'vedic'
      ? []
      : buildDynamicVedicToolPlan({
          depth,
          executionMode,
          archetypes: selectedArchetypes,
          activeRequirements,
          focusedLens: vedicLensForPlan,
          k08Domain: domainCarrier?.k08Domain ?? null,
          mentionedSubjects,
          mentionedHouses,
          mentionedDivisions,
          bonusTools: llmBonusTools,
          retrospectiveDateIso: temporalHorizon?.retrospectiveDateIso ?? null,
          isDeterministicFactualChartLookup: depthEval.isDeterministicFactualChartLookup,
          userPrompt,
        });

  const propositions = depthEval.isConversationalZeroTool
    ? []
    : buildQuestionAnchoredPropositions({
        userPrompt,
        primaryDomain,
        archetypes: selectedArchetypes,
        tradition: policy.tradition,
        focusedLens,
        mentionedSubjects,
        mentionedHouses,
        llmPropositions,
      });

  const blindLensSpecs = depthEval.isConversationalZeroTool
    ? []
    : buildBlindLensSpecs({
        depth,
        executionMode,
        policy,
        tradition: policy.tradition,
        focusedLens,
        temporalScope,
      });

  const refineRequired =
    !depthEval.isConversationalZeroTool &&
    !depthEval.isDeterministicFactualChartLookup &&
    policy.tradition === 'vedic' &&
    (depth === 'D4' || depth === 'D5') &&
    (executionMode === 'adaptive_multipass' || executionMode === 'comprehensive');

  const boundedFollowUpLimit =
    policy.tradition === 'vedic' &&
    !depthEval.isDeterministicFactualChartLookup &&
    (executionMode === 'adaptive_multipass' || executionMode === 'comprehensive')
      ? depth === 'D4' || depth === 'D5'
        ? 2
        : 1
      : 0;

  return {
    depth,
    depthRationale: depthEval.rationale,
    isConversationalZeroTool: depthEval.isConversationalZeroTool,
    isDeterministicFactualChartLookup: depthEval.isDeterministicFactualChartLookup,
    analyticalDomain: primaryDomain,
    tradition: policy.tradition,
    archetypeIds: depthEval.isConversationalZeroTool ? [] : selectedArchetypes.map((a) => a.id),
    archetypeLabels: depthEval.isConversationalZeroTool ? [] : selectedArchetypes.map((a) => a.label),
    temporalScope: depthEval.isConversationalZeroTool ? 'none' : temporalScope,
    temporalHorizon: depthEval.isConversationalZeroTool ? null : temporalHorizon,
    focusedLens,
    mandatoryRequirements: allMandatoryRequirements,
    framingHeuristics,
    decompositionSource,
    missingLifeContextHint,
    objectives,
    propositions,
    plannedTools,
    blindLensSpecs,
    budget: {
      executionMode,
      depth,
      toolCeiling,
      aiCallCeiling,
      toolsUsed: 0,
      aiCallsUsed,
      toolsRemaining: toolCeiling,
      aiCallsRemaining: Math.max(0, aiCallCeiling - aiCallsUsed),
      refineRequired,
      boundedFollowUpLimit,
      boundedFollowUpUsed: 0,
      startedAtMs,
      elapsedMs: Math.max(0, Date.now() - startedAtMs),
      aborted: Boolean(params.abortSignal?.aborted),
    },
    framingTokensIn,
    framingTokensOut,
    framingModelUsed: framingModel,
  };
}
