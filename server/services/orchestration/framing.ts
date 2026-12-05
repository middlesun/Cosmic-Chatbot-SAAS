/**
 * CosmicCouncil Shared Orchestration Runtime — O01–O04 Task Framing, Depth, Plan & Capability Exposure
 *
 * Implements:
 * - O01 Task Framing & Query Decomposition (using `companion_analysis_task_frame_prompt` + intentRouter guards)
 * - O02 Adaptive Depth Classifier (D0–D5) strictly DECOUPLED from executionMode
 * - O03 Dynamic Investigation Plan tailored to Practitioner Policy (DEV12 independence)
 * - O04 Progressive Capability Exposure (filters out unavailable P5–P7 tools cleanly)
 *
 * Pure Web-standard TypeScript (ZERO `node:*` imports; Cloudflare Workers safe).
 */

import { getCapabilitySpec } from '../analyticalToolkit/capabilityRegistry';
import type { K10Proposition } from '../analyticalKernel/k10Types';
import type { ExplicitRankingDimension, RetrievalDepth } from '../analyticalToolkit/types';
import type {
  InvestigationDepth,
  OrchestrationExecutionMode,
  OrchestrationLlmAdapter,
  OrchestrationPolicyProfile,
  PlannedToolInvocation,
  TaskFramingAndPlan,
} from './types';

export const DEFAULT_COMPANION_ANALYSIS_TASK_FRAME_PROMPT = `TASK FRAMING & DECOMPOSITION (O01–O04):
Analyze the user's message strictly within this practitioner's methodology and the user's verified birth profile availability.
Determine:
1. Whether this turn is conversational / non-astrological (D0 — 0 tools) or requires natal/timing analysis (D1–D5).
2. Specific testable analytical questions (propositions) anchored to the user's real inquiry.
3. Minimum sufficient tool probes aligned with the practitioner's signature methodology and specialist expertise.`;

const TOOL_CEILING_BY_DEPTH: Readonly<Record<InvestigationDepth, number>> = {
  D0: 0,
  D1: 1,
  D2: 2,
  D3: 3,
  D4: 6,
  D5: 9,
};

const CONVERSATIONAL_D0_RE =
  /^(?:(?:hi+|hello+|hey+)(?:[,\s]+(?:how\s+are\s+you|what'?s\s+up|good\s+(?:morning|afternoon|evening)))?|good\s+(?:morning|afternoon|evening)|thanks?|thank\s+you|ok(?:ay)?|got\s+it|how\s+are\s+you|what'?s\s+up|tell\s+me\s+a\s+joke|are\s+you\s+(?:an\s+)?ai|who\s+are\s+you)(?:\s+today)?[!?.~\s]*$/i;

const DEEP_COMPARATIVE_RE =
  /\b(?:compare|comparative|versus|vs\.?|conflict|contradict|between\s+\w+\s+and\s+\w+|why\s+did|full\s+audit|deep\s+dive|multi[\s-]?system|cross[\s-]?check|d9|d10|navamsa|dashamsa|shadbala|ashtakavarga|kp\s+sub|jaimini|karaka|both\s+career\s+and|all\s+pillars)\b/i;

const MULTI_FACTOR_RE =
  /\b(?:when\s+will|timing|dasha|antardasha|transit|gochar|saturn|jupiter|rahu|ketu|career|wealth|finance|business|marriage|relationship|partner|health|relocat|promotion|job\s+change|startup)\b/i;

export function detectAnalyticalDomain(
  userPrompt: string
): TaskFramingAndPlan['analyticalDomain'] {
  const q = userPrompt.toLowerCase();
  if (/\b(?:career|job|work|promotion|profession|business|startup|vocation|10th\s+house|d10)\b/.test(q)) {
    return 'career';
  }
  if (/\b(?:wealth|money|income|salary|finance|savings|debt|investment|2nd\s+house|11th\s+house|d2)\b/.test(q)) {
    return 'wealth';
  }
  if (/\b(?:marriage|love|relationship|partner|spouse|compatibility|synastry|7th\s+house|d9|navamsa)\b/.test(q)) {
    return 'relationships';
  }
  if (/\b(?:health|wellness|energy|sleep|stress|vitality|6th\s+house|8th\s+house)\b/.test(q)) {
    return 'health';
  }
  if (/\b(?:spiritual|dharma|karma|purpose|moksha|ketu|9th\s+house|12th\s+house|past[\s-]?life)\b/.test(q)) {
    return 'spiritual';
  }
  if (/\b(?:when|timing|window|month|year|dasha|mahadasha|antardasha|transit|gochar)\b/.test(q)) {
    return 'timing';
  }
  return 'general';
}

export function classifyAdaptiveDepth(params: {
  userPrompt: string;
  policy: OrchestrationPolicyProfile;
  hasChart: boolean;
  isListenOnly?: boolean;
  hasAttachments?: boolean;
}): { depth: InvestigationDepth; rationale: string; isConversationalZeroTool: boolean } {
  const { userPrompt, policy, hasChart, isListenOnly, hasAttachments } = params;
  const trimmed = userPrompt.trim();

  // Explicit D0 checks: decoupled strictly from executionMode!
  if (
    isListenOnly ||
    policy.advisoryMode === 'listen_only' ||
    policy.astrologyEntryRule === 'never' ||
    (CONVERSATIONAL_D0_RE.test(trimmed) && !hasAttachments) ||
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
    };
  }

  // Non-astrological brief interpersonal message when companion waits for invite
  const asksAstrology =
    /\b(?:chart|horoscope|birth|planet|sign|house|ascendant|lagna|moon|sun|dasha|transit|gochar|nakshatra|aspect|saturn|jupiter|mars|venus|mercury|rahu|ketu|kp|jaimini|varga|d9|d10|career|wealth|relationship|marriage|timing|future|next\s+year)\b/i.test(
      trimmed
    );
  if (policy.astrologyEntryRule === 'invite_only' && !asksAstrology && !hasAttachments && trimmed.length < 140) {
    return {
      depth: 'D0',
      rationale: 'Invite-only practitioner with non-astrological prompt classified D0 (0 tools).',
      isConversationalZeroTool: true,
    };
  }

  // If explicit default_depth override exists for genuine analytical turn, respect it cleanly
  if (policy.defaultDepthOverride && policy.defaultDepthOverride !== 'D0') {
    return {
      depth: policy.defaultDepthOverride,
      rationale: `Using configured practitioner depth target ${policy.defaultDepthOverride}.`,
      isConversationalZeroTool: false,
    };
  }

  const wordCount = trimmed.split(/\s+/).filter(Boolean).length;
  const hasMultipleDomains =
    (/\b(?:career|job|work)\b/i.test(trimmed) && /\b(?:wealth|money|finance|income|relationship|marriage)\b/i.test(trimmed)) ||
    trimmed.includes(' and ');

  if (
    (DEEP_COMPARATIVE_RE.test(trimmed) && (hasMultipleDomains || wordCount >= 18)) ||
    /\b(?:exhaustive|complete\s+forensic|everything\s+about\s+my\s+chart)\b/i.test(trimmed)
  ) {
    const depth: InvestigationDepth = wordCount >= 32 || /\bexhaustive|all\s+pillars\b/i.test(trimmed) ? 'D5' : 'D4';
    return {
      depth,
      rationale: `Comparative / multi-system / multi-domain analytical query requires ${depth} depth + REFINE.`,
      isConversationalZeroTool: false,
    };
  }

  if (MULTI_FACTOR_RE.test(trimmed) && (wordCount >= 14 || hasMultipleDomains)) {
    return {
      depth: 'D3',
      rationale: 'Multi-factor question requiring structural promise + strength + timing synthesis (D3).',
      isConversationalZeroTool: false,
    };
  }

  if (MULTI_FACTOR_RE.test(trimmed) || asksAstrology) {
    return {
      depth: wordCount >= 8 ? 'D2' : 'D1',
      rationale:
        wordCount >= 8
          ? 'Focused astrological domain inquiry mapped to D2 (1–2 targeted tools).'
          : 'Brief orientation astrological query mapped to D1 (0–1 tool).',
      isConversationalZeroTool: false,
    };
  }

  return {
    depth: 'D1',
    rationale: 'General contextual prompt mapped to D1 lightweight chart check.',
    isConversationalZeroTool: false,
  };
}

function isToolOperational(toolId: string): boolean {
  const spec = getCapabilitySpec(toolId);
  return Boolean(spec && spec.status !== 'unavailable' && spec.status !== 'incompatible');
}

function buildMethodologyToolPlan(params: {
  depth: InvestigationDepth;
  executionMode: OrchestrationExecutionMode;
  domain: TaskFramingAndPlan['analyticalDomain'];
  policy: OrchestrationPolicyProfile;
  userPrompt: string;
}): PlannedToolInvocation[] {
  const { depth, executionMode, domain, policy, userPrompt } = params;
  const ceiling = TOOL_CEILING_BY_DEPTH[depth];
  if (ceiling <= 0 || executionMode === 'single_pass') {
    return [];
  }

  const effectiveCeiling =
    executionMode === 'tool_assisted' ? Math.min(ceiling, 2) : ceiling;

  const strategyText = `${policy.specialistExpertise} ${policy.signatureMethodology} ${policy.investigationStrategy}`.toLowerCase();
  const isWestern = policy.tradition === 'western' || /\b(?:western|tropical|hellenistic|sect|dispositor)\b/.test(strategyText);
  const prefersKp = !isWestern && /\b(?:kp|krishnamurti|sub[\s-]?lord|placidus|cusp|precision)\b/.test(strategyText);
  const prefersJaimini = !isWestern && /\b(?:jaimini|atmakaraka|amatyakaraka|chara\s+dasha|karakamsa)\b/.test(strategyText);
  const prefersAshtakavarga = !isWestern && /\b(?:ashtakavarga|sav|bav|bindu|shadbala|strength)\b/.test(strategyText);
  const prefersRelational = domain === 'relationships' || /\b(?:synastry|relationship|navamsa|d9|venus|7th)\b/.test(strategyText);

  const candidates: PlannedToolInvocation[] = [];
  const pushIfOperational = (item: PlannedToolInvocation) => {
    if (!isToolOperational(item.toolId)) return;
    if (candidates.some((c) => c.toolId === item.toolId && c.subject === item.subject && c.targetHouse === item.targetHouse)) {
      return;
    }
    candidates.push(item);
  };

  // Base orientation always begins cleanly at R0/R1
  pushIfOperational({
    toolId: 'getChartOverview',
    retrievalDepth: depth === 'D1' ? 'R0' : 'R1',
    reason: 'Establish ascendant, moon, nakshatra & active chart reliability baseline',
  });

  // Methodology-specific investigative routing (enforces DEV12 Practitioner Independence!)
  if (prefersKp) {
    pushIfOperational({
      toolId: 'investigateKP',
      retrievalDepth: depth === 'D4' || depth === 'D5' ? 'R2' : 'R1',
      targetHouse: domain === 'career' ? 10 : domain === 'wealth' ? 2 : domain === 'relationships' ? 7 : 10,
      methodology: 'kp',
      reason: 'KP Sub-Lord & cusp promise check prioritized by practitioner methodology',
    });
  }

  if (prefersJaimini) {
    pushIfOperational({
      toolId: 'investigateJaimini',
      retrievalDepth: 'R2',
      methodology: 'jaimini',
      reason: 'Jaimini Karakas & sign-aspect framework prioritized by practitioner methodology',
    });
  }

  if (isWestern) {
    pushIfOperational({
      toolId: 'getDispositorNetwork',
      retrievalDepth: depth === 'D4' || depth === 'D5' ? 'R2' : 'R1',
      methodology: 'western_tropical',
      reason: 'Trace planetary dispositor chains and mutual receptions per practitioner methodology',
    });
    pushIfOperational({
      toolId: 'getPlanetaryRelationships',
      retrievalDepth: depth === 'D4' || depth === 'D5' ? 'R2' : 'R1',
      methodology: 'western_tropical',
      reason: 'Inspect planetary aspect geometry and structural reception links',
    });
  }

  if (domain === 'career' || domain === 'wealth' || domain === 'relationships' || domain === 'spiritual') {
    const mappedDomain =
      domain === 'wealth'
        ? 'wealth'
        : domain === 'career'
        ? 'career'
        : domain === 'relationships'
        ? 'relationships'
        : 'spirituality';
    pushIfOperational({
      toolId: 'getDomainIntelligence',
      retrievalDepth: depth === 'D4' || depth === 'D5' ? 'R2' : 'R1',
      domainId: mappedDomain,
      reason: `Inspect K08 functional pathways and bottlenecks for ${mappedDomain}`,
    });
  } else if (domain === 'health') {
    pushIfOperational({
      toolId: 'getAscendantHealth',
      retrievalDepth: 'R1',
      reason: 'Inspect Ascendant vitality baseline and 6th/8th structural load',
    });
  }

  if (domain === 'wealth' || domain === 'health' || /\b(?:wealth|money|2nd|11th|career|10th)\b/i.test(userPrompt)) {
    pushIfOperational({
      toolId: 'getHouseIntelligence',
      retrievalDepth: 'R2',
      targetHouse: domain === 'wealth' ? 11 : domain === 'relationships' ? 7 : domain === 'health' ? 6 : 10,
      reason: 'Verify house lord, karaka, and functional deliverability for primary target house',
    });
  }

  if (prefersAshtakavarga || depth === 'D3' || depth === 'D4' || depth === 'D5') {
    const dim: ExplicitRankingDimension = prefersAshtakavarga ? 'bav_natal_bindus' : 'q02_ph_d01_intrinsic_capacity';
    pushIfOperational({
      toolId: 'rankPlanets',
      retrievalDepth: 'R2',
      dimension: dim,
      reason: `Rank classical planetary capacity explicitly on ${dim}`,
    });
  }

  if (!isWestern && (prefersRelational || domain === 'career' || depth === 'D4' || depth === 'D5')) {
    pushIfOperational({
      toolId: 'getDivisionalChart',
      retrievalDepth: depth === 'D5' ? 'R3' : 'R2',
      division: domain === 'career' ? 'D10' : 'D9',
      reason: `Cross-check ${domain === 'career' ? 'D10 Dashamsa' : 'D9 Navamsa'} structural maturity`,
    });
  }

  if (depth === 'D4' || depth === 'D5') {
    pushIfOperational({
      toolId: 'getConfigurationDeliverability',
      retrievalDepth: 'R2',
      reason: 'Stress-test yogas, cancellations, and configuration deliverability gates',
    });
    pushIfOperational({
      toolId: 'getCurrentPeriods',
      retrievalDepth: 'R1',
      reason: 'Inspect current Dasha hierarchy with honest T01/AT06 scope disclosure',
    });
    pushIfOperational({
      toolId: 'getChartReliability',
      retrievalDepth: 'R2',
      reason: 'Audit Q08 birth-time sensitivity, cusp proximity, and provisional bounds',
    });
  } else if (depth === 'D3') {
    pushIfOperational({
      toolId: 'getChartReliability',
      retrievalDepth: 'R1',
      reason: 'Verify birth-time integrity and provisional measurement caveats',
    });
  }

  return candidates.slice(0, effectiveCeiling);
}

function buildQuestionAnchoredPropositions(params: {
  userPrompt: string;
  domain: TaskFramingAndPlan['analyticalDomain'];
  tradition: TaskFramingAndPlan['tradition'];
}): K10Proposition[] {
  const { domain, tradition, userPrompt } = params;
  const scope: K10Proposition['methodologyScope'] =
    tradition === 'western'
      ? ['western_tropical', 'cross_tradition']
      : ['vedic_parashari', 'kp', 'jaimini'];

  const props: K10Proposition[] = [
    {
      propositionId: `prop_query_${domain}`,
      title: `Primary inquiry deliverability (${domain})`,
      statement: `Chart structure and active pathways support grounded conclusions regarding: "${userPrompt.trim().slice(0, 140)}".`,
      propositionKind: 'domain_deliverability',
      domain:
        domain === 'timing'
          ? 'temporal'
          : domain === 'spiritual' || domain === 'health'
          ? 'general'
          : domain,
      targetSubjects: [],
      targetHouses: domain === 'career' ? [10, 6] : domain === 'wealth' ? [2, 11] : domain === 'relationships' ? [7] : [1],
      targetFunctionRefs: [],
      targetConfigurationIds: [],
      methodologyScope: scope,
      initialProposedVerdict: 'conditional',
      temporalExtensionSlot: null,
    },
  ];

  if (domain === 'career' && /\b(?:wealth|money|income|finance)\b/i.test(userPrompt)) {
    props.push({
      propositionId: 'prop_query_wealth_cross',
      title: 'Secondary inquiry deliverability (wealth & gains)',
      statement: '2nd/11th wealth pathways sustain tangible financial conversion from career effort.',
      propositionKind: 'domain_deliverability',
      domain: 'wealth',
      targetSubjects: [],
      targetHouses: [2, 11],
      targetFunctionRefs: [],
      targetConfigurationIds: [],
      methodologyScope: scope,
      initialProposedVerdict: 'conditional',
      temporalExtensionSlot: null,
    });
  }

  return props;
}

function buildBlindLensSpecs(params: {
  depth: InvestigationDepth;
  executionMode: OrchestrationExecutionMode;
  policy: OrchestrationPolicyProfile;
  tradition: TaskFramingAndPlan['tradition'];
}): TaskFramingAndPlan['blindLensSpecs'] {
  const { depth, executionMode, policy, tradition } = params;
  if (depth === 'D0' || executionMode === 'single_pass' || executionMode === 'tool_assisted') {
    return [];
  }
  if (executionMode === 'adaptive_multipass' && (depth === 'D1' || depth === 'D2')) {
    return [];
  }

  const personaTag = `${policy.actorDisplayName} (${policy.specialistExpertise || policy.tradition})`;

  if (tradition === 'western') {
    const lenses = [
      {
        lensId: 'lens_sect_dignity',
        lensTitle: `${personaTag} · Sect & Essential Dignity`,
        focusInstruction: 'Analyze Diurnal/Nocturnal Sect, Chart Ruler, Mutual Receptions, and Dispositor chains strictly from verified data.',
        methodologyFocus: policy.signatureMethodology || 'Tropical Sect & Dignity',
      },
      {
        lensId: 'lens_aspects_timing',
        lensTitle: `${personaTag} · Core Aspects & Profections`,
        focusInstruction: 'Evaluate tight <=2.5 deg aspects, configurations, and Profection/Progressed timing limits.',
        methodologyFocus: policy.investigationStrategy || 'Tight Aspect & Multi-Clock Timing',
      },
      {
        lensId: 'lens_falsification',
        lensTitle: `${personaTag} · Contrarian Check`,
        focusInstruction: 'Identify Contrary-to-Sect friction, detriment bottlenecks, cusp uncertainty, or real-life caveats.',
        methodologyFocus: policy.refinementPhilosophy || 'Falsification & Caveat Audit',
      },
    ];
    return depth === 'D4' || depth === 'D5' ? lenses : lenses.slice(0, 2);
  }

  const vedicLenses = [
    {
      lensId: 'lens_structural_parashari',
      lensTitle: `${personaTag} · Structural Promise & Vargas`,
      focusInstruction:
        'Examine D1 house lords, functional deliverability, Bhava-Chalit shifts, and relevant Vargas (D9/D10) without inventing degrees.',
      methodologyFocus: policy.signatureMethodology || 'Parashari & Divisional Promise',
    },
    {
      lensId: 'lens_kp_jaimini_precision',
      lensTitle: `${personaTag} · KP Sub-Lords & Jaimini`,
      focusInstruction:
        'Verify KP cusp sub-lord significators, Nakshatra dispositors, and Jaimini Karakas strictly within birth-time tolerance.',
      methodologyFocus: policy.investigationStrategy || 'KP & Jaimini Precision',
    },
    {
      lensId: 'lens_timing_convergence',
      lensTitle: `${personaTag} · Multi-Clock Timing`,
      focusInstruction:
        'Check Vimshottari Mahadasha/Antardasha, SAV bindus, and Double Transit alignment with paired bracket dates.',
      methodologyFocus: 'Multi-Clock Timing Convergence',
    },
    {
      lensId: 'lens_contrarian_auditor',
      lensTitle: `${personaTag} · Falsification & Bottleneck Check`,
      focusInstruction:
        'Actively challenge optimistic or fatalistic readings: surface cancellations, provisional Shadbala limits, and birth-time risk.',
      methodologyFocus: policy.refinementPhilosophy || 'Epistemic Contradiction Testing',
    },
  ];

  if (executionMode === 'comprehensive' && (depth === 'D4' || depth === 'D5')) {
    return vedicLenses;
  }
  return vedicLenses.slice(0, depth === 'D3' || depth === 'D4' || depth === 'D5' ? 3 : 2);
}

export async function runTaskFramingAndPlanning(params: {
  userPrompt: string;
  policy: OrchestrationPolicyProfile;
  hasChart: boolean;
  isListenOnly?: boolean;
  hasAttachments?: boolean;
  framingModel: string;
  taskFrameOverridePrompt?: string | null;
  llmAdapter?: OrchestrationLlmAdapter;
  abortSignal?: AbortSignal;
}): Promise<TaskFramingAndPlan> {
  const { userPrompt, policy, hasChart, isListenOnly, hasAttachments, framingModel } = params;
  const startedAtMs = Date.now();

  const depthEval = classifyAdaptiveDepth({
    userPrompt,
    policy,
    hasChart,
    isListenOnly,
    hasAttachments,
  });

  const depth = depthEval.depth;
  const domain = detectAnalyticalDomain(userPrompt);
  const executionMode = policy.executionMode;
  const toolCeiling = TOOL_CEILING_BY_DEPTH[depth];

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
    `Address ${domain} inquiry in ${policy.actorDisplayName}'s ${policy.tradition} methodology (${depth}, ${executionMode}).`,
  ];
  if (hasAttachments) {
    objectives.push(
      'Supplemental user image/PDF attachments present: ground natal/timing analysis in verified chart data while integrating attachment observations safely in final synthesis.'
    );
  }

  // Optional LLM task-framing enrichment when multi-pass & budget allows (skipped on D0/single_pass)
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
    try {
      const frameRes = await params.llmAdapter.complete({
        stage: 'framing',
        model: framingModel,
        system: `${taskFramePrompt}\nPractitioner Focus: ${policy.specialistExpertise || policy.tradition}\nSignature Methodology: ${policy.signatureMethodology || 'Balanced'}`,
        messages: [
          {
            role: 'user',
            content: `Return 1-3 concise analytical sub-objectives (JSON array of strings) for: "${userPrompt.slice(0, 500)}"`,
          },
        ],
        maxTokens: 220,
        temperature: 0.1,
        jsonMode: true,
        disableReasoning: true,
        abortSignal: params.abortSignal,
      });
      aiCallsUsed += 1;
      framingTokensIn += frameRes.tokensIn;
      framingTokensOut += frameRes.tokensOut;
      const parsed = JSON.parse(frameRes.text);
      const list = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.objectives)
        ? parsed.objectives
        : [];
      for (const item of list.slice(0, 3)) {
        if (typeof item === 'string' && item.trim()) {
          objectives.push(item.trim().slice(0, 180));
        }
      }
    } catch {
      // Deterministic framing fallback always holds cleanly
    }
  }

  const plannedTools = depthEval.isConversationalZeroTool
    ? []
    : buildMethodologyToolPlan({
        depth,
        executionMode,
        domain,
        policy,
        userPrompt,
      });

  const propositions = depthEval.isConversationalZeroTool
    ? []
    : buildQuestionAnchoredPropositions({
        userPrompt,
        domain,
        tradition: policy.tradition,
      });

  const blindLensSpecs = depthEval.isConversationalZeroTool
    ? []
    : buildBlindLensSpecs({
        depth,
        executionMode,
        policy,
        tradition: policy.tradition,
      });

  const refineRequired =
    !depthEval.isConversationalZeroTool &&
    (depth === 'D4' || depth === 'D5') &&
    (executionMode === 'adaptive_multipass' || executionMode === 'comprehensive');

  return {
    depth,
    depthRationale: depthEval.rationale,
    isConversationalZeroTool: depthEval.isConversationalZeroTool,
    analyticalDomain: domain,
    tradition: policy.tradition,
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
      boundedFollowUpLimit: executionMode === 'adaptive_multipass' || executionMode === 'comprehensive' ? 1 : 0,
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
