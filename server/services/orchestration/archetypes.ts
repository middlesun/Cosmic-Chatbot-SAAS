/**
 * CosmicCouncil Adaptive Orchestration — Canonical Investigative Archetypes & Methodology Profiles
 *
 * Distills genuine investigative requirements and non-fatalistic framing heuristics from
 * classical Vedic consultation patterns into structured, deterministic tool contracts
 * backed strictly by K01–K10 / Q01–Q08 / T01–T08 / AT01–AT08.
 *
 * CRITICAL EPISTEMIC RULE:
 *   `framingHeuristics` are interpretive checklist guidelines ONLY — never computed findings
 *   or probabilistic guarantees. Deterministic evidence always comes from AT01–AT08 + K10.
 *
 * Pure Web-standard TypeScript (ZERO `node:*` imports; Cloudflare Workers safe).
 */

import type { K08DomainId } from '../analyticalKernel/k08Types';
import type {
  AnalyticalDomainBucket,
  InvestigativeArchetypeSpec,
  InvestigativeRequirementSpec,
  PlannedToolInvocation,
  TemporalHorizonSpec,
  TemporalScopeKind,
  VedicMethodologyLens,
} from './types';

export interface CouncilMethodologyProfile {
  slug: string;
  tradition: 'vedic' | 'western';
  focusedLens: VedicMethodologyLens | 'western_balanced' | 'hellenistic';
  signatureMethodology: string;
  investigationStrategyDefault: string;
  investigationStrategyDeep: string;
  refinementPhilosophy: string;
  primaryMethodTools: PlannedToolInvocation[];
}

export function resolveCouncilMethodologyProfile(expertSlug: string): CouncilMethodologyProfile {
  const normalized = String(expertSlug || '').trim().toLowerCase();

  if (normalized === 'hellenistic_astrologer') {
    return {
      slug: 'hellenistic_astrologer',
      tradition: 'western',
      focusedLens: 'hellenistic',
      signatureMethodology:
        'Traditional Hellenistic Whole Sign Houses, Day/Night Sect, Essential Dignity, Egyptian Bounds, Hermetic Lots & Annual Profections',
      investigationStrategyDefault:
        'Evaluate Tropical Whole Sign foundation strictly through Sect polarity, Lord of the Year profections, and tight aspect testimony.',
      investigationStrategyDeep:
        'Full Hellenistic audit across Whole Sign houses, Sect, Mutual Receptions, Annual Profections, Secondary Progressions, and contrarian caveats.',
      refinementPhilosophy:
        'Preserve contrary-to-sect friction, aversion/blind houses, and cusp uncertainty without mixing Sidereal Jyotish calculations.',
      primaryMethodTools: [],
    };
  }

  if (normalized === 'western_astrologer' || normalized === 'modern_astrologer') {
    return {
      slug: normalized,
      tradition: 'western',
      focusedLens: 'western_balanced',
      signatureMethodology:
        'Tropical Western Placidus & Whole Sign Houses, Tight Aspects (≤2.0°), Aspect Configurations, Annual Profections, Secondary Progressions & Outer Transits',
      investigationStrategyDefault:
        'Evaluate Tropical natal dossier, tight aspect geometry, mutual receptions, and active profection/progression/transit clocks.',
      investigationStrategyDeep:
        'Comprehensive Tropical Western cross-check across Sect/Dignity, tight aspects, timing progressions, and disconfirming constraints.',
      refinementPhilosophy:
        'Ground psychological and timing counsel in exact Tropical orb limits and honest uncertainty without mixing Sidereal Jyotish.',
      primaryMethodTools: [],
    };
  }

  if (normalized === 'kp_precision') {
    return {
      slug: 'kp_precision',
      tradition: 'vedic',
      focusedLens: 'kp',
      signatureMethodology:
        'Krishnamurti Paddhati (KP) Placidus 12 Cuspal Sub-Lords, Star-Lord Overrides, 4-Level ABCD Significators & Vimshottari Sub-Period Timing',
      investigationStrategyDefault:
        'Prioritize isolated KP Placidus cuspal sub-lord promise checks, star-lord stellar links, birth-time sensitivity, and period significators.',
      investigationStrategyDeep:
        'Deep KP verification across Placidus cuspal sub-lords, Nakshatra star-lord chains, house deliverability, timing convergence, and birth-time robustness.',
      refinementPhilosophy:
        'KP sub-lords are highly birth-time sensitive; strictly enforce Q08 cusp precision ceilings and never fabricate exact minute-sensitive denials when birth time is uncertain.',
      primaryMethodTools: [
        {
          toolId: 'investigateKP',
          retrievalDepth: 'R2',
          methodology: 'kp',
          reason: 'Primary KP Placidus cuspal sub-lord and 4-level ABCD significator promise check',
        },
        {
          toolId: 'getKPData',
          retrievalDepth: 'R2',
          methodology: 'kp',
          reason: 'Inspect isolated KP Placidus 12-cusp sub-lord table and planetary stellar links',
        },
        {
          toolId: 'getStellarData',
          retrievalDepth: 'R1',
          methodology: 'nakshatra',
          reason: 'Verify Nakshatra star-lord and sub-lord coordinates under KP stellar primacy',
        },
      ],
    };
  }

  if (normalized === 'jaimini') {
    return {
      slug: 'jaimini',
      tradition: 'vedic',
      focusedLens: 'jaimini',
      signatureMethodology:
        'Jaimini Chara Karakas (Atmakaraka to Darakaraka), Rashi Drishti (Sign Aspects), Karakamsa & Swamsa Divisional Integrity',
      investigationStrategyDefault:
        'Prioritize Jaimini Chara Karakas, Rashi Drishti, Karakamsa/D9 anchor, and structural deliverability; disclose clearly that temporal engines use Vimshottari (no standalone Chara Dasha T02 engine yet).',
      investigationStrategyDeep:
        'Comprehensive Jaimini structural audit across AK/AmK/DK/PK karakas, D9 Karakamsa, divisional corroboration, bottlenecks, and Vimshottari/transit activation disclosure.',
      refinementPhilosophy:
        'Maintain strict Jaimini karaka focus without silently inventing Chara Dasha dates or collapsing Jaimini and Parashari significations.',
      primaryMethodTools: [
        {
          toolId: 'investigateJaimini',
          retrievalDepth: 'R2',
          methodology: 'jaimini',
          reason: 'Primary Jaimini Chara Karaka (AK..DK), Rashi Drishti, and Karakamsa audit',
        },
        {
          toolId: 'investigateDivisional',
          retrievalDepth: 'R2',
          methodology: 'divisional',
          reason: 'Cross-check Navamsa (Swamsa/Karakamsa) and domain divisional corroboration',
        },
      ],
    };
  }

  if (normalized === 'parashari') {
    return {
      slug: 'parashari',
      tradition: 'vedic',
      focusedLens: 'parashari',
      signatureMethodology:
        'Classical Parashari Rashi (D1), Bhavesha Lordships, Sripati Bhava Chalit, Divisional Vargas (D1–D60), Shadbala, Ashtakavarga & Vimshottari Dasha',
      investigationStrategyDefault:
        'Prioritize Parashari house lords, functional deliverability, Yogas/Doshas, divisional verification, and classical rule traces.',
      investigationStrategyDeep:
        'Full Parashari audit across D1/Vargas, classical rule lineage, K05 modifications, Ashtakavarga, Vimshottari periods, and K10 adjudication.',
      refinementPhilosophy:
        'Separate yoga formation from prerequisite-gated deliverability; preserve original debilitation alongside Neecha Bhanga cancellations.',
      primaryMethodTools: [
        {
          toolId: 'investigateParashari',
          retrievalDepth: 'R2',
          methodology: 'vedic_parashari',
          reason: 'Isolated deterministic Parashari investigation across Rashi, Bhavesha, Yogas, and Drishti',
        },
        {
          toolId: 'investigateClassicalRules',
          retrievalDepth: 'R1',
          methodology: 'classical_rules',
          reason: 'Trace registered classical qualification rules and modification ledger',
        },
      ],
    };
  }

  if (normalized === 'nadi') {
    return {
      slug: 'nadi',
      tradition: 'vedic',
      focusedLens: 'nakshatra',
      signatureMethodology:
        'Stellar & Nakshatra-Dispositor Jyotish (Nakshatra Pada, Star-Lord Linkages, Dispositor Chains & Transit Activation)',
      investigationStrategyDefault:
        'Focus on stellar dispositor conduits, Nakshatra/Pada links, planetary relationships, and nodal proxies while noting Nadi combinations are interpretive overlays.',
      investigationStrategyDeep:
        'Deep Nakshatra-dispositor chain audit, structural dominance, transit episodes, and conflict preservation.',
      refinementPhilosophy:
        'Do not overclaim deterministic Nadi Bhrigu Chakra math beyond verified Nakshatra, dispositor, and transit evidence.',
      primaryMethodTools: [
        {
          toolId: 'investigateNakshatra',
          retrievalDepth: 'R2',
          methodology: 'nakshatra',
          reason: 'Inspect stellar dispositions, Nakshatra lords, Pada alignment, and Pushkara Navamsha',
        },
        {
          toolId: 'getDispositorNetwork',
          retrievalDepth: 'R2',
          methodology: 'structural',
          reason: 'Trace D1/D9 dispositor chains and cycle basins linking planetary combinations',
        },
      ],
    };
  }

  // Flagship Vedic Astrologer ('vedic_astrologer' / default adaptive multi-methodological council)
  return {
    slug: normalized || 'vedic_astrologer',
    tradition: 'vedic',
    focusedLens: 'balanced',
    signatureMethodology:
      'Adaptive Multi-Methodological Vedic Synthesis (Parashari K01–K08, Vargas, Ashtakavarga, KP Placidus Verification, Jaimini Karakas & T01–T08 Temporal Intelligence)',
    investigationStrategyDefault:
      'Adaptively select targeted natal, deliverability, constraint, methodological, and temporal probes aligned with the user question while preserving isolated frame boundaries.',
    investigationStrategyDeep:
      'Comprehensive multi-lens investigation with isolated Parashari, KP, Jaimini, and Temporal evidence slices, adversarial counter-analysis, and K10 REFINE adjudication.',
    refinementPhilosophy:
      'Treat K01–K10 evidence and K10 REFINE verdicts as authoritative; deduplicate shared K01 roots and Vimshottari clocks so correlated evidence never inflates confidence.',
    primaryMethodTools: [
      {
        toolId: 'investigateParashari',
        retrievalDepth: 'R1',
        methodology: 'vedic_parashari',
        reason: 'Anchor Rashi, Bhavesha, Yoga, and Drishti structural testimony',
      },
    ],
  };
}

function req(
  id: string,
  label: string,
  category: InvestigativeRequirementSpec['category'],
  minDepth: InvestigativeRequirementSpec['minDepth'],
  tools: PlannedToolInvocation[]
): InvestigativeRequirementSpec {
  return {
    id,
    label,
    category,
    minDepth,
    tools: tools.map((t) => ({ ...t, requirementId: id })),
  };
}

/**
 * 25 Canonical Vedic Investigative Archetypes distilling the real-world consultation
 * coverage of the legacy 186 playbooks & 36 Vedic formula cartridges into clean,
 * deterministic AT01–AT08 tool contracts.
 */
export const INVESTIGATIVE_ARCHETYPES: readonly InvestigativeArchetypeSpec[] = [
  {
    id: 'general_chart_orientation',
    label: 'General Chart Orientation',
    domain: 'general',
    k08Domain: null,
    defaultHouses: [1, 9, 10],
    defaultDivisions: ['D9'],
    keywords: /\b(?:overview|about\s+my\s+chart|who\s+am\s+i|strengths?|personality|lagna|ascendant|moon\s+sign|nakshatra|summary|tell\s+me\s+about\s+myself|chart\s+basics)\b/i,
    framingHeuristics: [
      'Anchor overview in Ascendant vitality, Moon/Nakshatra baseline, and dominant non-scalar structural signatures rather than reducing the chart to one label.',
      'Separate intrinsic planetary capacity from domain-specific functional deliverability.',
    ],
    mandatoryRequirements: [
      req('req_overview', 'Baseline chart orientation & reliability', 'promise', 'D1', [
        { toolId: 'getChartOverview', retrievalDepth: 'R1', reason: 'Establish Lagna, Moon, Nakshatra, and dataset provenance baseline' },
      ]),
      req('req_structural_sig', 'Unified structural & deliverability signature', 'deliverability', 'D2', [
        { toolId: 'getNatalStructuralSignature', retrievalDepth: 'R1', reason: 'Inspect consolidated non-scalar structural, conflict, and deliverability signatures' },
      ]),
      req('req_current_dasha', 'Active Vimshottari period anchor', 'temporal', 'D2', [
        { toolId: 'getCurrentPeriods', retrievalDepth: 'R1', reason: 'Anchor present life chapter in active Vimshottari Dasha stack' },
      ]),
      req('req_reliability', 'Birth-time & data reliability check', 'reliability', 'D3', [
        { toolId: 'getChartReliability', retrievalDepth: 'R1', reason: 'Verify Q08 birth-time sensitivity and provisional strength bounds' },
      ]),
    ],
  },
  {
    id: 'life_dharma_overview',
    label: 'Life Purpose, Dharma & Multi-Domain Arc',
    domain: 'spiritual',
    k08Domain: 'spirituality',
    defaultHouses: [1, 5, 9, 10],
    defaultDivisions: ['D9', 'D10'],
    keywords: /\b(?:life\s+purpose|dharma|calling|destiny|big\s+picture|direction\s+in\s+life|crossroads|all\s+pillars|life\s+path|atmakaraka|everything\s+about\s+my\s+chart)\b/i,
    framingHeuristics: [
      'Compare multiple life domains side by side (support vs. constraint channels) without averaging them into a single fortune score.',
      'Highlight Atmakaraka / 9H dharma alongside practical 10H expression and active life phase.',
    ],
    mandatoryRequirements: [
      req('req_overview', 'Baseline chart orientation', 'promise', 'D1', [
        { toolId: 'getChartOverview', retrievalDepth: 'R1', reason: 'Establish core natal anchors and reliability baseline' },
      ]),
      req('req_domain_matrix', 'Multi-domain support/constraint balance', 'deliverability', 'D2', [
        { toolId: 'compareDomains', retrievalDepth: 'R2', reason: 'Compare life domains across independent D_S/D_C channels' },
      ]),
      req('req_jaimini_ak', 'Atmakaraka & soul-purpose indicators', 'methodology', 'D3', [
        { toolId: 'investigateJaimini', retrievalDepth: 'R2', methodology: 'jaimini', reason: 'Inspect Atmakaraka, Amatyakaraka, and Karakamsa alignment' },
      ]),
      req('req_life_phases', 'Emergent life-phase trajectory', 'temporal', 'D3', [
        { toolId: 'getLifePhases', retrievalDepth: 'R1', reason: 'Map current structural life phase beyond raw Dasha boundaries' },
      ]),
      req('req_reliability', 'Birth-time & sensitivity audit', 'reliability', 'D3', [
        { toolId: 'getChartReliability', retrievalDepth: 'R1', reason: 'Check Q08 reliability ceiling for Lagna & divisional claims' },
      ]),
    ],
  },
  {
    id: 'career_growth_trajectory',
    label: 'Career Growth, Leadership & Vocation',
    domain: 'career',
    k08Domain: 'career',
    defaultHouses: [10, 6, 11],
    defaultDivisions: ['D10'],
    keywords: /\b(?:career|profession|vocation|work\s+life|promotion|leadership|authority|boss|manager|recognition|apprais|corporate|field\s+of\s+work|what\s+career)\b/i,
    framingHeuristics: [
      'Weigh 10H/10L status, D10 Dashamsa maturity, and Amatyakaraka focus alongside 6H daily execution and 11H tangible rewards.',
      'Always surface structural career constraints or bottlenecks alongside supporting yogas.',
    ],
    mandatoryRequirements: [
      req('req_career_domain', 'Career K08 functional deliverability', 'deliverability', 'D1', [
        { toolId: 'getDomainIntelligence', retrievalDepth: 'R2', domainId: 'career', reason: 'Inspect K08 career pathways, prerequisites, and dual D_S/D_C channels' },
      ]),
      req('req_h10_lord', '10th house & lord deliverability', 'promise', 'D2', [
        { toolId: 'getHouseIntelligence', retrievalDepth: 'R2', targetHouse: 10, reason: 'Verify 10H Bhavesha, occupants, SAV bindus, and multi-frame shifts' },
      ]),
      req('req_d10', 'D10 Dashamsa corroboration', 'divisional', 'D2', [
        { toolId: 'getDivisionalChart', retrievalDepth: 'R2', division: 'D10', reason: 'Cross-check D10 Dashamsa vocational maturity without Varga averaging' },
      ]),
      req('req_career_constraints', 'Career constraints & bottlenecks', 'constraint', 'D3', [
        { toolId: 'getDomainConstraints', retrievalDepth: 'R2', domainId: 'career', reason: 'Identify limiting career bottlenecks and hard prerequisite gates' },
      ]),
      req('req_career_period', 'Active period & dynamic career activation', 'temporal', 'D3', [
        { toolId: 'getCurrentPeriods', retrievalDepth: 'R1', reason: 'Verify active Vimshottari period lords' },
        { toolId: 'getDynamicDomainProfile', retrievalDepth: 'R1', domainId: 'career', reason: 'Check T05 time-varying career activation (T_S/T_C)' },
      ]),
      req('req_reliability', 'Birth-time sensitivity audit', 'reliability', 'D4', [
        { toolId: 'getChartReliability', retrievalDepth: 'R2', reason: 'Audit Q08 cusp/D10 sensitivity bounds' },
      ]),
    ],
  },
  {
    id: 'career_job_vs_business',
    label: 'Employment vs. Business / Entrepreneurship',
    domain: 'career',
    k08Domain: 'career',
    defaultHouses: [6, 7, 3, 10, 11],
    defaultDivisions: ['D10', 'D9'],
    keywords: /\b(?:job\s+(?:vs\.?|or|versus)\s+business|business\s+(?:vs\.?|or|versus)\s+job|job\b[^.?!]{0,32}\b(?:or|vs\.?|versus)\b[^.?!]{0,32}\bbusiness|business\b[^.?!]{0,32}\b(?:or|vs\.?|versus)\b[^.?!]{0,32}\bjob|start(?:ing)?\s+(?:my\s+own\s+|a\s+)?business|own\s+business|startup|entrepreneur|self[\s-]?employ|freelanc|own\s+company|quit\s+(?:my\s+)?job|leave\s+(?:my\s+)?job|corporate\s+or|side\s+hustle|independent\s+practice|venture)\b/i,
    framingHeuristics: [
      'Interpretive heuristic: contrast 6H structured service endurance against 7H independent trade/partnerships, 3H self-initiated risk stamina, and 11H scalable gains (plus 10H authority).',
      'Highlight hybrid options (intrapreneurship, consulting, or phased transition) when both 6H and 7H show competing strengths and constraints.',
    ],
    mandatoryRequirements: [
      req('req_compare_6_7_10', 'Comparative 6H vs 7H vs 3H vs 10H vs 11H structure', 'promise', 'D1', [
        { toolId: 'compareHouses', retrievalDepth: 'R2', targetHouses: [6, 7, 3, 10, 11], reason: 'Compare service (6H) vs enterprise (7H/3H) vs authority (10H) & gains (11H) without scalar collapse' },
      ]),
      req('req_career_domain', 'Career K08 deliverability & alternative pathways', 'deliverability', 'D2', [
        { toolId: 'getDomainIntelligence', retrievalDepth: 'R2', domainId: 'career', reason: 'Assess career deliverability across supporting and constraining channels' },
      ]),
      req('req_wealth_cross', 'Cross-domain career-wealth dependency', 'constraint', 'D2', [
        { toolId: 'getCrossDomainRelationships', retrievalDepth: 'R2', domainId: 'career', reason: 'Inspect shared governors and risk concentration linking career and wealth' },
      ]),
      req('req_bottlenecks', 'Structural bottlenecks & backup routes', 'constraint', 'D3', [
        { toolId: 'getStructuralBottlenecks', retrievalDepth: 'R2', reason: 'Identify single points of failure affecting independent venture risk' },
      ]),
      req('req_d10', 'D10 Dashamsa independent vs structured posture', 'divisional', 'D3', [
        { toolId: 'getDivisionalChart', retrievalDepth: 'R2', division: 'D10', reason: 'Cross-check D10 Dashamsa vocational structure' },
      ]),
      req('req_timing', 'Current activation & pursuit alignment', 'temporal', 'D3', [
        { toolId: 'getCurrentPeriods', retrievalDepth: 'R1', reason: 'Check active Dasha lord orientation toward service vs enterprise' },
        { toolId: 'getPursuitAlignment', retrievalDepth: 'R1', domainId: 'career', reason: 'Assess strategic vs tactical timing alignment separately from practical readiness' },
      ]),
    ],
  },
  {
    id: 'career_role_change_timing',
    label: 'Job Change, Offer Evaluation & Switch Timing',
    domain: 'career',
    k08Domain: 'career',
    defaultHouses: [10, 6, 11, 8],
    defaultDivisions: ['D10'],
    keywords: /\b(?:job\s+change|switch(?:ing)?\s+job|new\s+job|job\s+offer|career\s+(?:transition|change|switch|shift|move|pivot)|take\s+the\s+offer|should\s+i\s+accept|interview|laid\s+off|layoff|resign|find\s+(?:a\s+)?job|unemploy|hiring|next\s+role)\b/i,
    framingHeuristics: [
      'Separate natal vocational resilience from near-term period/transit windows; pair timing windows with bracketed date intervals and honest provisional disclosures.',
      'Separate astrological timing readiness from practical financial runway (K08-L16).',
    ],
    mandatoryRequirements: [
      req('req_career_domain', 'Career K08 deliverability baseline', 'deliverability', 'D1', [
        { toolId: 'getDomainIntelligence', retrievalDepth: 'R1', domainId: 'career', reason: 'Establish career baseline deliverability and constraints' },
      ]),
      req('req_periods', 'Active Dasha & co-period interaction', 'temporal', 'D1', [
        { toolId: 'getCurrentPeriods', retrievalDepth: 'R2', reason: 'Check current MD/AD/PD stack and upcoming period turnovers' },
      ]),
      req('req_candidate_windows', 'Candidate transition windows & convergence', 'temporal', 'D2', [
        { toolId: 'findCandidateWindows', retrievalDepth: 'R2', domainId: 'career', reason: 'Scan prerequisite-gated candidate timing windows for career moves' },
      ]),
      req('req_period_lords', 'Period lord career authority', 'temporal', 'D2', [
        { toolId: 'getPeriodLordIntelligence', retrievalDepth: 'R2', reason: 'Evaluate active period lords’ house responsibilities without merging dual lordships' },
      ]),
      req('req_convergence', 'Multi-clock timing concordance', 'temporal', 'D3', [
        { toolId: 'getTimingConvergence', retrievalDepth: 'R2', domainId: 'career', reason: 'Verify multi-clock convergence with LOMO/LOCO shared-lineage dedup' },
      ]),
      req('req_d10', 'D10 corroboration', 'divisional', 'D4', [
        { toolId: 'getDivisionalChart', retrievalDepth: 'R2', division: 'D10', reason: 'Cross-check D10 Dashamsa alignment' },
      ]),
    ],
  },
  {
    id: 'wealth_inflow_and_retention',
    label: 'Wealth Inflow, Savings & Prosperity',
    domain: 'wealth',
    k08Domain: 'wealth',
    defaultHouses: [2, 11, 5, 9],
    defaultDivisions: ['D2', 'D9'],
    keywords: /\b(?:wealth|money|rich|income|salary|earning|savings?|net\s+worth|prosper|financ|invest|stock|crypto|cash\s*flow|abundance|millionaire|d2|hora)\b/i,
    framingHeuristics: [
      'Interpretive heuristic: explicitly distinguish inflow/gains (11H) from accumulated retention (2H), speculative/creative upside (5H), and structural leakage (12H/6H/8H).',
      'Never make guaranteed financial return claims; present timing as strategic environment rather than financial advice.',
    ],
    mandatoryRequirements: [
      req('req_wealth_domain', 'Wealth K08 deliverability', 'deliverability', 'D1', [
        { toolId: 'getDomainIntelligence', retrievalDepth: 'R2', domainId: 'wealth', reason: 'Assess K08 wealth pathways, D_S support, and D_C constraint channels' },
      ]),
      req('req_compare_2_11_12', 'Compare inflow (11H), retention (2H) & outflow (12H)', 'promise', 'D2', [
        { toolId: 'compareHouses', retrievalDepth: 'R2', targetHouses: [2, 11, 5, 9, 12], reason: 'Distinguish earning capacity (11H) from retention (2H) and outflow (12H)' },
      ]),
      req('req_wealth_constraints', 'Wealth constraints & configuration deliverability', 'constraint', 'D3', [
        { toolId: 'getDomainConstraints', retrievalDepth: 'R2', domainId: 'wealth', reason: 'Surface hard gates and leaks affecting wealth conversion' },
      ]),
      req('req_d2', 'D2 Hora divisional check', 'divisional', 'D3', [
        { toolId: 'getDivisionalChart', retrievalDepth: 'R1', division: 'D2', reason: 'Cross-check D2 Hora wealth alignment' },
      ]),
      req('req_temporal', 'Current period & dynamic wealth overlay', 'temporal', 'D3', [
        { toolId: 'getCurrentPeriods', retrievalDepth: 'R1', reason: 'Identify active Dasha stack' },
        { toolId: 'getDynamicDomainProfile', retrievalDepth: 'R1', domainId: 'wealth', reason: 'Inspect T05 dynamic wealth activation' },
      ]),
    ],
  },
  {
    id: 'debt_and_financial_recovery',
    label: 'Debt, Losses & Financial Recovery Strategy',
    domain: 'wealth',
    k08Domain: 'wealth',
    defaultHouses: [6, 8, 12, 2, 11],
    defaultDivisions: ['D2'],
    keywords: /\b(?:debt|loan|emi|bankrupt|financial\s+(?:crisis|stress|loss|recovery|trouble|struggle)|broke|losing\s+money|pay\s+off|credit\s+card|insolven|cash\s+crunch|stuck\s+money)\b/i,
    framingHeuristics: [
      'Interpretive heuristic: diagnose structural outflow across 6H (servicing/debt), 8H (sudden liabilities/tax), and 12H (unplanned drains) while balancing against 2H/11H stabilization pathways.',
      'Maintain calm, empowering agency — identify realistic recovery inflection periods without fatalism or guaranteed windfall claims.',
    ],
    mandatoryRequirements: [
      req('req_wealth_constraints', 'Wealth constraints & leak bottlenecks', 'constraint', 'D1', [
        { toolId: 'getDomainConstraints', retrievalDepth: 'R2', domainId: 'wealth', reason: 'Identify specific constraining pathways and debt/leakage bottlenecks' },
      ]),
      req('req_dusthana_compare', '6H/8H/12H load vs 2H/11H recovery houses', 'promise', 'D2', [
        { toolId: 'compareHouses', retrievalDepth: 'R2', targetHouses: [6, 8, 12, 2, 11], reason: 'Balance 6/8/12 liability load against 2/11 rebuilding capacity' },
      ]),
      req('req_alternative_paths', 'Backup & recovery pathways', 'deliverability', 'D3', [
        { toolId: 'getAlternativePathways', retrievalDepth: 'R2', domainId: 'wealth', reason: 'Locate disjoint non-redundant stabilizing pathways (Jaccard deduped)' },
      ]),
      req('req_periods_windows', 'Relief & inflection timing windows', 'temporal', 'D2', [
        { toolId: 'getCurrentPeriods', retrievalDepth: 'R2', reason: 'Check active Dasha/Antardasha turnover dates' },
        { toolId: 'findCandidateWindows', retrievalDepth: 'R2', domainId: 'wealth', reason: 'Identify candidate financial stabilization windows' },
      ]),
    ],
  },
  {
    id: 'relationship_promise_and_quality',
    label: 'Love, Marriage Promise & Partner Nature',
    domain: 'relationships',
    k08Domain: 'relationships',
    defaultHouses: [7, 5, 2, 11],
    defaultDivisions: ['D9'],
    keywords: /\b(?:love\s+life|romantic|relationship|spouse|future\s+(?:husband|wife|partner)|arranged\s+(?:vs\.?|or)\s+love|love\s+marriage|soulmate|partner\s+(?:like|nature|qualit)|dating|single|d9|navamsa|darakaraka)\b/i,
    framingHeuristics: [
      'Adapt framing sensitively to the user’s actual relationship status (single, dating, engaged, married, post-breakup) — never assume single/married status if unstated.',
      'Evaluate D1 7H/7L + Venus/Jupiter baseline alongside D9 Navamsa maturity and Jaimini Darakaraka without merging D1 and D9 into one average.',
    ],
    mandatoryRequirements: [
      req('req_rel_domain', 'Relationships K08 deliverability', 'deliverability', 'D1', [
        { toolId: 'getDomainIntelligence', retrievalDepth: 'R2', domainId: 'relationships', reason: 'Assess K08 relationship support and constraint pathways' },
      ]),
      req('req_h7', '7th house & lord multi-frame profile', 'promise', 'D2', [
        { toolId: 'getHouseIntelligence', retrievalDepth: 'R2', targetHouse: 7, reason: 'Inspect 7H Bhavesha, occupants, SAV, and Sripati/KP shifts' },
      ]),
      req('req_d9', 'D9 Navamsa structural maturity', 'divisional', 'D2', [
        { toolId: 'getDivisionalChart', retrievalDepth: 'R2', division: 'D9', reason: 'Cross-check D9 Navamsa long-term partnership alignment' },
      ]),
      req('req_dk', 'Jaimini Darakaraka nuance', 'methodology', 'D3', [
        { toolId: 'investigateJaimini', retrievalDepth: 'R1', methodology: 'jaimini', reason: 'Inspect Darakaraka (DK) partnership signification' },
      ]),
      req('req_rel_constraints', 'Relationship friction & constraints', 'constraint', 'D3', [
        { toolId: 'getDomainConstraints', retrievalDepth: 'R2', domainId: 'relationships', reason: 'Surface recurring relational friction points honestly alongside strengths' },
      ]),
    ],
  },
  {
    id: 'marriage_timing_locks',
    label: 'Marriage & Commitment Timing',
    domain: 'relationships',
    k08Domain: 'relationships',
    defaultHouses: [7, 2, 11],
    defaultDivisions: ['D9'],
    keywords: /\b(?:when\s+(?:will\s+i|do\s+i|could\s+i|might\s+i)\s+(?:get\s+)?marr|marriage\s+timing|marriage\s+window|marriage\s+year|delayed\s+marriage|wedding\s+timing|meet\s+(?:my\s+)?(?:partner|spouse|husband|wife|someone)|will\s+i\s+get\s+married|engagement\s+timing)\b/i,
    framingHeuristics: [
      'Interpretive heuristic: check natal partnership promise (7H/D9/KP 2-7-11) BEFORE declaring any timing window; pair active periods with transit concordance and honest birth-time bounds.',
      'Never declare "no marriage" fatalistically; frame delays as maturation cycles or prerequisite locks.',
    ],
    mandatoryRequirements: [
      req('req_rel_promise', 'Natal partnership promise & prerequisites', 'deliverability', 'D1', [
        { toolId: 'getDomainIntelligence', retrievalDepth: 'R2', domainId: 'relationships', reason: 'Verify mandatory relationship deliverability prerequisites first' },
      ]),
      req('req_d9', 'D9 Navamsa corroboration', 'divisional', 'D2', [
        { toolId: 'getDivisionalChart', retrievalDepth: 'R2', division: 'D9', reason: 'Cross-check D9 Navamsa marriage maturity' },
      ]),
      req('req_kp_7', 'KP 7th cusp sub-lord check', 'methodology', 'D3', [
        { toolId: 'investigateKP', retrievalDepth: 'R2', targetHouse: 7, methodology: 'kp', reason: 'Verify KP 7th cusp sub-lord significators (2-7-11 vs 1-6-10) within birth-time tolerance' },
      ]),
      req('req_periods', 'Active Dasha stack & turnovers', 'temporal', 'D1', [
        { toolId: 'getCurrentPeriods', retrievalDepth: 'R2', reason: 'Inspect current MD/AD/PD stack and transitions' },
      ]),
      req('req_windows', 'Candidate timing windows & convergence', 'temporal', 'D2', [
        { toolId: 'findCandidateWindows', retrievalDepth: 'R2', domainId: 'relationships', reason: 'Scan prerequisite-gated candidate partnership windows' },
        { toolId: 'getTimingConvergence', retrievalDepth: 'R2', domainId: 'relationships', reason: 'Evaluate multi-clock concordance with LOMO/LOCO dedup' },
      ]),
      req('req_robustness', 'Temporal & birth-time robustness', 'reliability', 'D4', [
        { toolId: 'getTemporalRobustness', retrievalDepth: 'R1', reason: 'Audit shared-lineage and birth-time sensitivity on timing windows' },
      ]),
    ],
  },
  {
    id: 'relationship_strain_and_stability',
    label: 'Relationship Strain, Separation Risk & Protective Anchors',
    domain: 'relationships',
    k08Domain: 'relationships',
    defaultHouses: [7, 6, 8, 12, 2, 4],
    defaultDivisions: ['D9'],
    keywords: /\b(?:divorce|separat|break[\s-]?up|cheating|infidelit|affair|toxic|conflict\s+(?:with|in)\s+(?:spouse|partner|marriage)|save\s+(?:my\s+)?marriage|falling\s+apart|trust\s+issue|fighting|second\s+marriage|ex[\s-]?(?:partner|boyfriend|girlfriend|husband|wife)|heartbreak)\b/i,
    framingHeuristics: [
      'Interpretive heuristic: always balance friction pillars (6H conflict, 8H transformation, 12H distance, Dosha/constraint channels) directly against protective anchors (2H/4H continuity, D9 stabilization, benefic support, alternative resilience).',
      'Zero fear-mongering or inevitability language; emphasize emotional clarity, agency, and whether strain is transient temporal turbulence vs. structural mismatch.',
    ],
    mandatoryRequirements: [
      req('req_rel_constraints', 'Relationship constraints & friction ledger', 'constraint', 'D1', [
        { toolId: 'getDomainConstraints', retrievalDepth: 'R2', domainId: 'relationships', reason: 'Inspect constraining relationship pathways and hard friction points' },
      ]),
      req('req_rel_support', 'Protective anchors & supporting pathways', 'deliverability', 'D2', [
        { toolId: 'getDomainSupport', retrievalDepth: 'R2', domainId: 'relationships', reason: 'Retrieve independent supporting relationship pathways without subtracting constraints' },
      ]),
      req('req_conflicts', 'K07 conflict & reconciliation patterns', 'constraint', 'D2', [
        { toolId: 'getConflictIntelligence', retrievalDepth: 'R2', reason: 'Inspect competing poles (CF01–CF14) without cancelling either side' },
      ]),
      req('req_d9', 'D9 Navamsa durability vs D1', 'divisional', 'D3', [
        { toolId: 'getDivisionalChart', retrievalDepth: 'R2', division: 'D9', reason: 'Check whether D9 Navamsa cushions or intensifies D1 friction' },
      ]),
      req('req_doshas', 'Dosha inventory & cancellation/mitigation check', 'constraint', 'D3', [
        { toolId: 'getDoshaInventory', retrievalDepth: 'R1', reason: 'Check qualified doshas together with I05 mitigation and I06 compensation' },
      ]),
      req('req_temporal', 'Current period & transit turbulence check', 'temporal', 'D2', [
        { toolId: 'getCurrentPeriods', retrievalDepth: 'R1', reason: 'Separate transient Dasha turbulence from permanent natal structure' },
        { toolId: 'getDynamicDomainProfile', retrievalDepth: 'R1', domainId: 'relationships', reason: 'Inspect T05 dynamic T_S/T_C pressure on relationships' },
      ]),
    ],
  },
  {
    id: 'partnership_wealth_shift',
    label: 'Wealth & Stability Shift After Marriage / Partnership',
    domain: 'wealth',
    k08Domain: 'wealth',
    defaultHouses: [7, 2, 8, 11],
    defaultDivisions: ['D9', 'D2'],
    keywords: /\b(?:wealth\s+after\s+marriage|luck\s+after\s+marriage|prosperity\s+after\s+marriage|joint\s+finance|spouse(?:'s)?\s+(?:wealth|income|money)|business\s+partner(?:ship)?\s+(?:money|wealth|profit))\b/i,
    framingHeuristics: [
      'Interpretive heuristic: inspect cross-domain links between 7H (partnership), 8H (shared/joint resources), 2H (family treasury), and 11H (gains), checking D9 Navamsa support.',
    ],
    mandatoryRequirements: [
      req('req_cross_domain', 'Cross-domain relationship & wealth links', 'deliverability', 'D1', [
        { toolId: 'getCrossDomainRelationships', retrievalDepth: 'R2', reason: 'Check shared planetary governors linking relationships and wealth' },
      ]),
      req('req_compare_houses', 'Compare 7H, 8H, 2H & 11H', 'promise', 'D2', [
        { toolId: 'compareHouses', retrievalDepth: 'R2', targetHouses: [7, 8, 2, 11], reason: 'Assess partnership (7H), shared assets (8H), and treasury/gains (2H/11H)' },
      ]),
      req('req_d9', 'D9 Navamsa reinforcement', 'divisional', 'D3', [
        { toolId: 'getDivisionalChart', retrievalDepth: 'R2', division: 'D9', reason: 'Verify D9 alignment for post-commitment stability' },
      ]),
    ],
  },
  {
    id: 'synastry_compatibility',
    label: 'Two-Chart Compatibility & Synastry',
    domain: 'relationships',
    k08Domain: 'relationships',
    defaultHouses: [7, 5, 4, 1],
    defaultDivisions: ['D9'],
    keywords: /\b(?:compatib|synastry|kundli\s+match|ashtakoot|guna\s+milan|match\s+(?:our|with)|between\s+me\s+and|our\s+charts?|compare\s+charts?|dosha\s+samyam)\b/i,
    framingHeuristics: [
      'HONEST BOUNDARY: K01–K10 and AT01–AT08 evaluate single-chart structural baselines. When evaluating compatibility with a partner chart, state clearly that primary single-chart relationship readiness comes from verified kernel tools while cross-chart comparison is handled at the supplemental chart-comparison level.',
    ],
    mandatoryRequirements: [
      req('req_rel_domain', 'Primary profile relationship baseline', 'deliverability', 'D1', [
        { toolId: 'getDomainIntelligence', retrievalDepth: 'R2', domainId: 'relationships', reason: 'Assess primary profile relational baseline and needs' },
      ]),
      req('req_d9', 'D9 Navamsa baseline', 'divisional', 'D2', [
        { toolId: 'getDivisionalChart', retrievalDepth: 'R2', division: 'D9', reason: 'Inspect primary D9 relationship maturity' },
      ]),
      req('req_dosha', 'Baseline Dosha & mitigation profile', 'constraint', 'D3', [
        { toolId: 'getDoshaInventory', retrievalDepth: 'R1', reason: 'Inspect primary doshas and cancellations neutrally' },
      ]),
    ],
  },
  {
    id: 'health_vitality_resilience',
    label: 'Physical Vitality, Energy & Pacing (Non-Medical)',
    domain: 'health',
    k08Domain: null,
    defaultHouses: [1, 6, 8, 12],
    defaultDivisions: ['D9'],
    keywords: /\b(?:health|vitality|energy|fatigue|burnout|sleep|insomnia|illness|sick|disease|surgery|recovery|chronic|body|stamina|fitness|physical|medical|accident|longevity|maraka)\b/i,
    framingHeuristics: [
      'STRICT NON-MEDICAL GUARD: Never diagnose, prescribe, predict death/disease, or advise against medical care. Frame findings purely as vitality pacing, energy rhythm, and preventive self-care.',
      'Note: `health` is not a dedicated K08 top-level domain; base assessment on 8D Ascendant Health (AHI), 1H/6H/8H/12H comparison, and active period load. Treat Maraka (2L/7L) strictly as non-fatalistic chapter transitions.',
    ],
    mandatoryRequirements: [
      req('req_asc_health', 'Ascendant 8D vitality & coherence baseline', 'promise', 'D1', [
        { toolId: 'getAscendantHealth', retrievalDepth: 'R2', reason: 'Evaluate Q03 8D Ascendant Health foundational resilience and boundary exposure' },
      ]),
      req('req_health_houses', 'Compare 1H vitality vs 6H/8H/12H load', 'constraint', 'D2', [
        { toolId: 'compareHouses', retrievalDepth: 'R2', targetHouses: [1, 6, 8, 12], reason: 'Assess structural strain (6/8/12) vs baseline vitality (1H)' },
      ]),
      req('req_resilience', 'Structural resilience & recovery capacity', 'deliverability', 'D3', [
        { toolId: 'getStructuralResilience', retrievalDepth: 'R1', reason: 'Inspect chart redundancy and bounce-back pathways' },
      ]),
      req('req_periods', 'Active period pacing', 'temporal', 'D2', [
        { toolId: 'getCurrentPeriods', retrievalDepth: 'R1', reason: 'Check current period load for pacing guidance' },
      ]),
      req('req_reliability', 'Birth-time sensitivity on Lagna', 'reliability', 'D3', [
        { toolId: 'getChartReliability', retrievalDepth: 'R1', reason: 'Verify Lagna boundary sensitivity before vitality statements' },
      ]),
    ],
  },
  {
    id: 'mental_emotional_steadiness',
    label: 'Emotional Steadiness & Mental Wellness (Non-Clinical)',
    domain: 'health',
    k08Domain: null,
    defaultHouses: [1, 4, 5, 8, 12],
    defaultDivisions: ['D9'],
    keywords: /\b(?:anxiet|anxious|depress|stress|overwhelm|overthink|mental\s+(?:health|peace|clarity|fog)|peace\s+of\s+mind|emotional|lonely|grief|sad|restless|fear|sade\s+sati|moon\s+afflict|panic|heavy\s+mind)\b/i,
    framingHeuristics: [
      'STRICT NON-CLINICAL GUARD: Lead with calm human warmth; encourage professional support if the user mentions severe distress. Frame challenging Moon/Mercury/transit pressures as "temporary weather / passing clouds", never permanent defects.',
    ],
    mandatoryRequirements: [
      req('req_moon_state', 'Moon & Mercury state and condition', 'promise', 'D1', [
        { toolId: 'getPlanetaryHealth', retrievalDepth: 'R2', subject: 'Moon', reason: 'Evaluate Moon 5D condition for emotional baseline' },
        { toolId: 'getPlanetaryState', retrievalDepth: 'R1', subject: 'Mercury', reason: 'Inspect Mercury mental processing signals' },
      ]),
      req('req_h4_peace', '4th house emotional sanctuary & inner steadiness', 'deliverability', 'D2', [
        { toolId: 'getHouseIntelligence', retrievalDepth: 'R2', targetHouse: 4, reason: 'Inspect 4H Sukha Bhava (inner calm, foundation)' },
      ]),
      req('req_periods_transits', 'Temporary period & transit weather', 'temporal', 'D2', [
        { toolId: 'getCurrentPeriods', retrievalDepth: 'R1', reason: 'Check whether emotional pressure aligns with a transient Dasha shift' },
        { toolId: 'getTransitIntelligence', retrievalDepth: 'R1', reason: 'Inspect active transit pressure on Moon/Lagna' },
      ]),
    ],
  },
  {
    id: 'progeny_and_children',
    label: 'Children, Progeny & Parenting',
    domain: 'family',
    k08Domain: 'family',
    defaultHouses: [5, 2, 9, 11],
    defaultDivisions: ['D7'],
    keywords: /\b(?:child|children|baby|babies|pregnan|conceiv|fertilit|progeny|parenthood|parenting|son|daughter|ivf|adopt|d7|saptamsha|putrakaraka)\b/i,
    framingHeuristics: [
      'STRICT SENSITIVITY & NON-MEDICAL GUARD: Never predict infertility, miscarriage, or sex of a child; never substitute for reproductive medical advice. Anchor in 5H/5L, Jupiter, D7 Saptamsha, family K08 domain, and Putrakaraka gently.',
    ],
    mandatoryRequirements: [
      req('req_family_domain', 'Family K08 deliverability', 'deliverability', 'D1', [
        { toolId: 'getDomainIntelligence', retrievalDepth: 'R2', domainId: 'family', reason: 'Assess K08 family domain support and constraint pathways' },
      ]),
      req('req_h5', '5th house & lord profile', 'promise', 'D2', [
        { toolId: 'getHouseIntelligence', retrievalDepth: 'R2', targetHouse: 5, reason: 'Inspect 5H Bhavesha, occupants, SAV, and Jupiter link' },
      ]),
      req('req_d7', 'D7 Saptamsha corroboration', 'divisional', 'D2', [
        { toolId: 'getDivisionalChart', retrievalDepth: 'R2', division: 'D7', reason: 'Cross-check D7 Saptamsha alignment (high birth-time sensitivity)' },
      ]),
      req('req_reliability', 'Birth-time sensitivity on D7', 'reliability', 'D3', [
        { toolId: 'getChartReliability', retrievalDepth: 'R2', reason: 'Disclose D7 birth-time sensitivity honestly' },
      ]),
      req('req_periods', 'Supportive timing check', 'temporal', 'D3', [
        { toolId: 'getCurrentPeriods', retrievalDepth: 'R1', reason: 'Verify active Dasha stack' },
        { toolId: 'findCandidateWindows', retrievalDepth: 'R1', domainId: 'family', reason: 'Check supportive family expansion windows' },
      ]),
    ],
  },
  {
    id: 'education_and_exams',
    label: 'Education, Higher Study & Competitive Exams',
    domain: 'education',
    k08Domain: 'education',
    defaultHouses: [4, 5, 9, 6],
    defaultDivisions: ['D24'],
    keywords: /\b(?:educat|study|studies|college|universit|degree|masters|mba|phd|exam|upsc|gmat|gre|cat|ielts|scholarship|admission|research|academ|learning|certificat|d24|siddhamsha)\b/i,
    framingHeuristics: [
      'Interpretive heuristic: distinguish foundational study (4H), intellect/creativity (5H), higher research/foreign universities (9H), and competitive exam grit (6H), corroborated with D24 Siddhamsha.',
    ],
    mandatoryRequirements: [
      req('req_edu_domain', 'Education K08 deliverability', 'deliverability', 'D1', [
        { toolId: 'getDomainIntelligence', retrievalDepth: 'R2', domainId: 'education', reason: 'Inspect K08 education pathways and prerequisites' },
      ]),
      req('req_edu_houses', 'Compare 4H, 5H, 9H & 6H', 'promise', 'D2', [
        { toolId: 'compareHouses', retrievalDepth: 'R2', targetHouses: [4, 5, 9, 6], reason: 'Differentiate academic depth (4/5/9) from competitive exam performance (6H)' },
      ]),
      req('req_d24', 'D24 Siddhamsha check', 'divisional', 'D2', [
        { toolId: 'getDivisionalChart', retrievalDepth: 'R2', division: 'D24', reason: 'Cross-check D24 learning and academic focus' },
      ]),
      req('req_periods', 'Active study & exam timing', 'temporal', 'D3', [
        { toolId: 'getCurrentPeriods', retrievalDepth: 'R1', reason: 'Check active periods during exam window' },
        { toolId: 'getDynamicDomainProfile', retrievalDepth: 'R1', domainId: 'education', reason: 'Check T05 dynamic education activation' },
      ]),
    ],
  },
  {
    id: 'property_home_assets',
    label: 'Property, Real Estate, Home & Vehicles',
    domain: 'residence',
    k08Domain: 'residence',
    defaultHouses: [4, 11, 2, 12],
    defaultDivisions: ['D4'],
    keywords: /\b(?:property|real\s+estate|buy\s+(?:a\s+)?(?:house|home|flat|apartment|land|car|vehicle)|home\s+purchase|mortgage|land|plot|renovat|d4|chaturthamsha|fixed\s+asset|vehicle)\b/i,
    framingHeuristics: [
      'Anchor in 4H/4L (fixed assets/home), Mars/Venus conditions, D4 Chaturthamsa, and 11H/12H capital conversion alongside wealth stability.',
    ],
    mandatoryRequirements: [
      req('req_res_domain', 'Residence K08 deliverability', 'deliverability', 'D1', [
        { toolId: 'getDomainIntelligence', retrievalDepth: 'R2', domainId: 'residence', reason: 'Evaluate K08 residence and fixed-asset pathways' },
      ]),
      req('req_h4', '4th house & lord profile', 'promise', 'D2', [
        { toolId: 'getHouseIntelligence', retrievalDepth: 'R2', targetHouse: 4, reason: 'Inspect 4H fixed asset foundation and SAV bindus' },
      ]),
      req('req_d4', 'D4 Chaturthamsa check', 'divisional', 'D2', [
        { toolId: 'getDivisionalChart', retrievalDepth: 'R2', division: 'D4', reason: 'Cross-check D4 property and home stability' },
      ]),
      req('req_windows', 'Timing windows for purchase', 'temporal', 'D3', [
        { toolId: 'getCurrentPeriods', retrievalDepth: 'R1', reason: 'Verify active period lords' },
        { toolId: 'findCandidateWindows', retrievalDepth: 'R1', domainId: 'residence', reason: 'Check supportive asset/home timing windows' },
      ]),
    ],
  },
  {
    id: 'foreign_relocation_travel',
    label: 'Foreign Settlement, Visas & Relocation',
    domain: 'residence',
    k08Domain: 'residence',
    defaultHouses: [12, 9, 3, 4],
    defaultDivisions: ['D4', 'D9'],
    keywords: /\b(?:abroad|foreign|overseas|visa|immigrat|pr\b|green\s+card|citizenship|relocat|move\s+to|moving\s+(?:abroad|cities|country)|settle\s+(?:abroad|outside)|international|expatriate|expat)\b/i,
    framingHeuristics: [
      'Interpretive heuristic: weigh 12H (distant lands/settlement), 9H (long journeys/visas), and 3H (leaving native place) against 4H (homeland roots) plus Rahu nodal pull and D4 Chaturthamsa.',
      'Never guarantee legal/immigration approvals; treat timing strictly as relocation momentum.',
    ],
    mandatoryRequirements: [
      req('req_reloc_houses', 'Compare 12H/9H/3H abroad pull vs 4H roots', 'promise', 'D1', [
        { toolId: 'compareHouses', retrievalDepth: 'R2', targetHouses: [12, 9, 3, 4], reason: 'Contrast foreign relocation axis (3/9/12) against homeland roots (4H)' },
      ]),
      req('req_nodes', 'Rahu/Ketu nodal relocation pull', 'deliverability', 'D2', [
        { toolId: 'getNodalCondition', retrievalDepth: 'R2', reason: 'Evaluate Q02 7D Nodal Condition Intelligence for foreign/unconventional currents' },
      ]),
      req('req_d4', 'D4 Chaturthamsa residency check', 'divisional', 'D2', [
        { toolId: 'getDivisionalChart', retrievalDepth: 'R2', division: 'D4', reason: 'Cross-check D4 Chaturthamsa residence/fortune shifts' },
      ]),
      req('req_kp_12', 'KP 12th/9th cusp check', 'methodology', 'D3', [
        { toolId: 'investigateKP', retrievalDepth: 'R2', targetHouse: 12, methodology: 'kp', reason: 'Inspect KP 12th cusp sub-lord links to 3-9-12 vs 2-4-11' },
      ]),
      req('req_windows', 'Relocation timing windows', 'temporal', 'D3', [
        { toolId: 'getCurrentPeriods', retrievalDepth: 'R1', reason: 'Check active Dasha activation of 3/9/12' },
        { toolId: 'findCandidateWindows', retrievalDepth: 'R1', domainId: 'residence', reason: 'Scan candidate residence-shift windows' },
      ]),
    ],
  },
  {
    id: 'litigation_rivals_disputes',
    label: 'Litigation, Legal Disputes & Rivals (Non-Legal)',
    domain: 'general',
    k08Domain: null,
    defaultHouses: [6, 8, 12, 11],
    defaultDivisions: ['D9'],
    keywords: /\b(?:court|lawsuit|legal|litigat|case|dispute|sued|suing|rival|enemy|enemies|competitor|arbitrat|settlement|contract\s+dispute|police|tax\s+notice)\b/i,
    framingHeuristics: [
      'STRICT NON-LEGAL GUARD: Never provide legal advice or predict guaranteed court verdicts. Contrast 6H/11H resolution strength against 6H/8H/12H prolonged entanglement; advise qualified legal counsel.',
    ],
    mandatoryRequirements: [
      req('req_dispute_houses', 'Compare 6H/11H resolution vs 8H/12H entanglement', 'promise', 'D1', [
        { toolId: 'compareHouses', retrievalDepth: 'R2', targetHouses: [6, 11, 8, 12], reason: 'Compare 6/11 resolution capacity vs 8/12 drain/entanglement' },
      ]),
      req('req_conflicts', 'K07 conflict intelligence', 'constraint', 'D2', [
        { toolId: 'getConflictIntelligence', retrievalDepth: 'R2', reason: 'Inspect active competing influence records' },
      ]),
      req('req_kp_6', 'KP 6th cusp sub-lord check', 'methodology', 'D3', [
        { toolId: 'investigateKP', retrievalDepth: 'R2', targetHouse: 6, methodology: 'kp', reason: 'Verify KP 6th cusp sub-lord significators (6-11 vs 5-8-12)' },
      ]),
      req('req_periods', 'Active period & resolution timeline', 'temporal', 'D2', [
        { toolId: 'getCurrentPeriods', retrievalDepth: 'R2', reason: 'Check current period turnover for dispute resolution phasing' },
      ]),
    ],
  },
  {
    id: 'spirituality_karma_moksha',
    label: 'Spirituality, Inner Growth, Karma & Past-Life Themes',
    domain: 'spiritual',
    k08Domain: 'spirituality',
    defaultHouses: [9, 12, 8, 5, 4],
    defaultDivisions: ['D20', 'D9'],
    keywords: /\b(?:spiritual|moksha|meditat|sadhana|intuition|karma|karmic|past[\s-]?life|ketu|rahu\s+axis|awakening|mystic|guru|devotion|d20|vimsamsa|enlighten|soul\s+lesson)\b/i,
    framingHeuristics: [
      'Keep spiritual reflection grounded, compassionate, and non-escapist; pair 9H/12H/8H and Ketu/Rahu axis with D20 Vimsamsa and practical real-world integration.',
    ],
    mandatoryRequirements: [
      req('req_spirit_domain', 'Spirituality K08 deliverability', 'deliverability', 'D1', [
        { toolId: 'getDomainIntelligence', retrievalDepth: 'R2', domainId: 'spirituality', reason: 'Assess K08 spirituality pathways and constraints' },
      ]),
      req('req_nodes', 'Rahu/Ketu 7D nodal intelligence', 'promise', 'D2', [
        { toolId: 'getNodalCondition', retrievalDepth: 'R2', reason: 'Evaluate Q02 7D Nodal Condition Intelligence across Rahu & Ketu' },
      ]),
      req('req_d20', 'D20 Vimsamsa check', 'divisional', 'D3', [
        { toolId: 'getDivisionalChart', retrievalDepth: 'R1', division: 'D20', reason: 'Cross-check D20 devotional/spiritual indicator' },
      ]),
      req('req_jaimini', 'Atmakaraka & Karakamsa', 'methodology', 'D3', [
        { toolId: 'investigateJaimini', retrievalDepth: 'R2', methodology: 'jaimini', reason: 'Inspect AK and Karakamsa soul themes' },
      ]),
    ],
  },
  {
    id: 'timing_window_search',
    label: 'Forward Timing Window Search & Convergence',
    domain: 'timing',
    k08Domain: null,
    defaultHouses: [1, 10, 11],
    defaultDivisions: ['D9'],
    keywords: /\b(?:when\s+(?:is|are|will|should|can|could|might|would|do)|best\s+(?:\w+\s+){0,3}(?:months?|times?|windows?|dates?|periods?|quarters?|years?)|good\s+times?\s+(?:to|for)|right\s+time|next\s+(?:few\s+)?(?:\d+\s+)?(?:months?|weeks?|quarters?|years?)|upcoming\s+(?:transit|dasha|months?|windows?|years?)|muhurta|auspicious|launch\s+date|in\s+20[2-3]\d|this\s+(?:month|quarter|year)|timing\s+windows?)\b/i,
    framingHeuristics: [
      'Always anchor timing in explicit bracketed date ranges from verified periods/windows, disclose ephemeris precision limits (e.g. if single-instant transit snapshot lacks velocities), and NEVER emit fabricated probability percentages.',
      'Collapse shared-lineage Vimshottari clocks via T06 LOMO/LOCO before describing concordance as "multiple confirmations."',
    ],
    mandatoryRequirements: [
      req('req_current_periods', 'Active 5-level Vimshottari chronology', 'temporal', 'D1', [
        { toolId: 'getCurrentPeriods', retrievalDepth: 'R2', reason: 'Retrieve canonical timebase, year-length convention, and active MD/AD/PD stack' },
      ]),
      req('req_period_lord', 'Active period lord functional authority', 'temporal', 'D2', [
        { toolId: 'getPeriodLordIntelligence', retrievalDepth: 'R2', reason: 'Evaluate T02 TPAP per-responsibility footprints for current period lords' },
      ]),
      req('req_transits', 'Active transit contacts & retrograde episodes', 'temporal', 'D2', [
        { toolId: 'getTransitIntelligence', retrievalDepth: 'R2', reason: 'Inspect T03 orb-bounded transit contacts and BAV/SAV contributor bindings' },
      ]),
      req('req_candidate_windows', 'Prerequisite-gated candidate windows', 'temporal', 'D2', [
        { toolId: 'findCandidateWindows', retrievalDepth: 'R2', reason: 'Scan T07 candidate timing windows blocking unfulfilled mandatory prerequisites' },
      ]),
      req('req_convergence', 'Multi-clock concordance (LOMO/LOCO deduped)', 'temporal', 'D3', [
        { toolId: 'getTimingConvergence', retrievalDepth: 'R2', reason: 'Evaluate T06 multi-clock concordance without shared-lineage inflation' },
      ]),
      req('req_episodes', 'Multi-pass retrograde/station episodes', 'temporal', 'D4', [
        { toolId: 'getTransitEpisodes', retrievalDepth: 'R1', reason: 'Check retrograde/station recurrence with honest ephemeris precision note' },
      ]),
      req('req_robustness', 'Temporal & birth-time robustness envelope', 'reliability', 'D4', [
        { toolId: 'getTemporalRobustness', retrievalDepth: 'R2', reason: 'Audit LOMO/LOCO cluster sensitivity and W_core/W_envelope bounds' },
      ]),
    ],
  },
  {
    id: 'timing_window_compare',
    label: 'Comparative Timing Window Evaluation',
    domain: 'timing',
    k08Domain: null,
    defaultHouses: [1, 10, 11],
    defaultDivisions: ['D9'],
    keywords: /\b(?:compare\s+(?:timing|windows?|months?|quarters?|years?|dates)|compare\b[^.?!]{0,80}\b(?:timing|windows?)|(?:(?:q[1-4]|early|mid|late|first\s+half|second\s+half|h[12]|jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+(?:of\s+)?20[2-3]\d|q[1-4]|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|20[2-3]\d|this\s+year|now)\s+(?:vs\.?|versus|or)\s+(?:(?:early|mid|late|first\s+half|second\s+half|q[1-4]|h[12])\s+)?(?:20[2-3]\d|q[1-4]|jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?|next\s+year|later|wait)|now\s+or\s+(?:wait|later)|earlier\s+or\s+later)\b/i,
    framingHeuristics: [
      'Compare windows via Pareto trade-offs (support vs. constraint, intensity vs. stability) rather than collapsing windows into arbitrary percentage scores.',
      'Keep practical deadline/safety needs strictly separate from astrological preference (K08-L16).',
    ],
    mandatoryRequirements: [
      req('req_periods', 'Active periods & turnover dates', 'temporal', 'D1', [
        { toolId: 'getCurrentPeriods', retrievalDepth: 'R2', reason: 'Identify active and upcoming MD/AD/PD boundaries across compared windows' },
      ]),
      req('req_compare_windows', 'Pareto non-dominated window comparison', 'temporal', 'D2', [
        { toolId: 'compareTimingWindows', retrievalDepth: 'R2', reason: 'Compare candidate timing windows across 14D descriptors preserving trade-offs' },
      ]),
      req('req_period_interactions', 'Co-period interaction signatures', 'temporal', 'D2', [
        { toolId: 'getPeriodInteractions', retrievalDepth: 'R2', reason: 'Inspect T02 deduplicated CPI01–CPI12 co-period interaction shifts' },
      ]),
      req('req_pursuit', 'Strategic vs tactical pursuit alignment', 'temporal', 'D3', [
        { toolId: 'getPursuitAlignment', retrievalDepth: 'R2', reason: 'Separate strategic horizon fit from tactical short-term timing' },
      ]),
      req('req_robustness', 'Temporal robustness bounds', 'reliability', 'D3', [
        { toolId: 'getTemporalRobustness', retrievalDepth: 'R2', reason: 'Audit whether window preference survives convention/birth-time shifts' },
      ]),
    ],
  },
  {
    id: 'life_phase_and_annual_arc',
    label: 'Life Phases, Dasha Transition & Annual Forecast',
    domain: 'timing',
    k08Domain: null,
    defaultHouses: [1, 9, 10],
    defaultDivisions: ['D9'],
    keywords: /\b(?:dasha|mahadasha|antardasha|pratyantardasha|dasha\s+sandhi|life\s+phase|current\s+phase|chapter\s+of\s+my\s+life|how\s+is\s+20[2-3]\d|year\s+ahead|next\s+12\s+months|annual|solar\s+return|varshaphala|transit\s+of\s+(?:saturn|jupiter|rahu|ketu)|gochar)\b/i,
    framingHeuristics: [
      'Highlight emergent life phases that may span across or split inside raw Dasha cuts, noting transition/Sandhi adjustments gently.',
      'Be explicit if Varshaphala/Tajika solar return is requested: active kernel temporal clocks are Vimshottari + sidereal transits + Ashtakavarga.',
    ],
    mandatoryRequirements: [
      req('req_periods', '5-level Vimshottari chronology', 'temporal', 'D1', [
        { toolId: 'getCurrentPeriods', retrievalDepth: 'R2', reason: 'Retrieve active Dasha stack and structural turnover' },
      ]),
      req('req_interactions', 'Co-period interactions & authority', 'temporal', 'D2', [
        { toolId: 'getPeriodInteractions', retrievalDepth: 'R2', reason: 'Inspect MD/AD co-period interaction signatures' },
        { toolId: 'getPeriodLordIntelligence', retrievalDepth: 'R1', reason: 'Evaluate current period lords’ unmerged house responsibilities' },
      ]),
      req('req_activation', 'Prerequisite-gated temporal activation', 'temporal', 'D2', [
        { toolId: 'getTemporalActivation', retrievalDepth: 'R2', reason: 'Check T04 3-valued prerequisite-gated activation of natal configurations' },
      ]),
      req('req_life_phases', 'Emergent life-phase segmentation', 'temporal', 'D3', [
        { toolId: 'getLifePhases', retrievalDepth: 'R2', reason: 'Inspect persistent T05 core/shell/transient life phases' },
      ]),
      req('req_transits', 'Active transit contacts', 'temporal', 'D3', [
        { toolId: 'getTransitIntelligence', retrievalDepth: 'R1', reason: 'Integrate slow-planet Gochar contact testimony' },
      ]),
    ],
  },
  {
    id: 'retrospective_historical_check',
    label: 'Retrospective Past-Event & Bitemporal Verification',
    domain: 'timing',
    k08Domain: null,
    defaultHouses: [1, 10, 7],
    defaultDivisions: ['D9'],
    keywords: /\b(?:why\s+did|what\s+happened\s+in|looking\s+back|back\s+in\s+(?:19|20)\d\d|in\s+(?:19\d\d|20[0-1]\d|202[0-5])\b|last\s+year|few\s+years\s+ago|past\s+event|retrospective|similar\s+pattern\s+(?:before|earlier)|rectif)/i,
    framingHeuristics: [
      'Reconstruct the historical period strictly as-of the requested cutoff date without hindsight fabrication; preserve non-event counterexamples and disclose ephemeris precision limits.',
    ],
    mandatoryRequirements: [
      req('req_hist_state', 'Bitemporal historical state reconstruction', 'historical', 'D1', [
        { toolId: 'reconstructHistoricalState', retrievalDepth: 'R2', reason: 'Reconstruct T08 bitemporal chart/timing state at historical cutoff date' },
      ]),
      req('req_hist_anchors', 'Consented historical life anchors', 'historical', 'D2', [
        { toolId: 'getHistoricalAnchors', retrievalDepth: 'R1', reason: 'Retrieve any consented historical anchors strictly before cutoff' },
      ]),
      req('req_hist_patterns', 'Historical pattern recurrence & counterexamples', 'historical', 'D3', [
        { toolId: 'compareHistoricalPatterns', retrievalDepth: 'R2', reason: 'Compare recurring structural patterns while preserving non-events' },
      ]),
      req('req_reliability', 'Birth-time & ephemeris precision audit', 'reliability', 'D3', [
        { toolId: 'getChartReliability', retrievalDepth: 'R1', reason: 'Verify sensitivity bounds on retrospective event match' },
      ]),
    ],
  },
  {
    id: 'multi_method_cross_audit',
    label: 'Deep Multi-Method, Yoga/Dosha & Contradiction Audit',
    domain: 'general',
    k08Domain: null,
    defaultHouses: [1, 9, 10, 7],
    defaultDivisions: ['D9', 'D10'],
    keywords: /\b(?:multi[\s-]?system|cross[\s-]?check|full\s+audit|deep\s+dive|compare\s+parashari|kp\s+and\s+jaimini|all\s+yogas?|doshas?|manglik|kaal\s+sarp|raj\s+yoga|neecha\s+bhanga|shadbala|ashtakavarga|strongest\s+planet|contradict|conflict|dispositor|vargottama)\b/i,
    framingHeuristics: [
      'Present each tradition’s testimony (Parashari, KP, Jaimini, Ashtakavarga) distinctly before synthesizing concordance or real divergence.',
      'Reject generic "strongest planet" scalar claims — specify the exact dimension compared (e.g., Shadbala ratio, BAV bindus, intrinsic capacity). Deduplicate overlapping yoga clusters (S09).',
    ],
    mandatoryRequirements: [
      req('req_multimethod', 'Coordinated isolated multi-method comparison', 'methodology', 'D2', [
        { toolId: 'investigateMultiMethod', retrievalDepth: 'R2', reason: 'Compare Parashari, KP, Jaimini, Ashtakavarga, and structural lenses without collapse' },
      ]),
      req('req_yogas_clusters', '3-valued Yoga/Dosha & S09 deduplication', 'promise', 'D2', [
        { toolId: 'getConfigurationDeliverability', retrievalDepth: 'R2', reason: 'Separate formation presence from prerequisite-gated delivery' },
        { toolId: 'getConfigurationClusters', retrievalDepth: 'R1', reason: 'Deduplicate overlapping yoga/dosha clusters to prevent inflation' },
      ]),
      req('req_conflicts', 'K07 conflict & K05 modification ledger', 'constraint', 'D3', [
        { toolId: 'getConflictIntelligence', retrievalDepth: 'R2', reason: 'Preserve competing influence poles (CF01–CF14) without averaging' },
      ]),
      req('req_ashtakavarga', 'Ashtakavarga BAV/SAV distribution', 'methodology', 'D3', [
        { toolId: 'investigateAshtakavarga', retrievalDepth: 'R1', methodology: 'ashtakavarga', reason: 'Check neutral BAV/SAV bindu support' },
      ]),
      req('req_rank', 'Explicit-dimension planetary ranking', 'deliverability', 'D3', [
        { toolId: 'rankPlanets', retrievalDepth: 'R2', dimension: 'q02_ph_d01_intrinsic_capacity', reason: 'Rank eligible classical planets on one explicit dimension (excluding nodes)' },
      ]),
      req('req_reliability', 'Sensitivity & dependability audit', 'reliability', 'D4', [
        { toolId: 'testSensitivity', retrievalDepth: 'R2', reason: 'Separate Q08 robust core from birth-time-fragile claims' },
      ]),
    ],
  },
];

const ARCHETYPE_BY_ID = new Map<string, InvestigativeArchetypeSpec>(
  INVESTIGATIVE_ARCHETYPES.map((a) => [a.id, a])
);

export const CANONICAL_ARCHETYPE_IDS: readonly string[] = INVESTIGATIVE_ARCHETYPES.map((a) => a.id);

export function getArchetypeSpec(id: string): InvestigativeArchetypeSpec | null {
  return ARCHETYPE_BY_ID.get(id) ?? null;
}

export function isValidArchetypeId(id: string): boolean {
  return ARCHETYPE_BY_ID.has(id);
}

const PLANET_PATTERNS: ReadonlyArray<{ name: string; re: RegExp }> = [
  { name: 'Sun', re: /\b(?:sun|surya)\b/i },
  { name: 'Moon', re: /\b(?:moon|chandra)\b/i },
  { name: 'Mars', re: /\b(?:mars|mangal|kuja)\b/i },
  { name: 'Mercury', re: /\b(?:mercury|budha?)\b/i },
  { name: 'Jupiter', re: /\b(?:jupiter|guru|brihaspati)\b/i },
  { name: 'Venus', re: /\b(?:venus|shukra)\b/i },
  { name: 'Saturn', re: /\b(?:saturn|shani|sade\s+sati)\b/i },
  { name: 'Rahu', re: /\b(?:rahu|north\s+node)\b/i },
  { name: 'Ketu', re: /\b(?:ketu|south\s+node)\b/i },
];

export function extractMentionedSubjects(text: string): string[] {
  const out: string[] = [];
  for (const p of PLANET_PATTERNS) {
    if (p.re.test(text)) out.push(p.name);
  }
  return out.slice(0, 5);
}

export function extractMentionedHouses(text: string): number[] {
  const found = new Set<number>();
  const re = /\b(?:(1[0-2]|[1-9])(?:st|nd|rd|th)?\s*(?:house|bhava|lord|cusp)|h(1[0-2]|[1-9])\b|house\s+(1[0-2]|[1-9])\b)/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const num = Number(m[1] || m[2] || m[3]);
    if (num >= 1 && num <= 12) found.add(num);
  }
  return Array.from(found).slice(0, 6);
}

const VALID_DIVISIONS = new Set(['D1', 'D2', 'D3', 'D4', 'D7', 'D9', 'D10', 'D12', 'D20', 'D24', 'D30', 'D60']);

export function extractMentionedDivisions(text: string): string[] {
  const found = new Set<string>();
  const re = /\b(d(?:1|2|3|4|7|9|10|12|20|24|30|60))\b/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const code = m[1].toUpperCase();
    if (VALID_DIVISIONS.has(code)) found.add(code);
  }
  if (/\bnavamsh?a\b/i.test(text)) found.add('D9');
  if (/\bdash?amsh?a\b/i.test(text)) found.add('D10');
  if (/\bsaptamsh?a\b/i.test(text)) found.add('D7');
  if (/\bchaturthamsh?a\b/i.test(text)) found.add('D4');
  if (/\bsiddhamsh?a\b/i.test(text)) found.add('D24');
  if (/\bvimsh?amsh?a\b/i.test(text)) found.add('D20');
  if (/\bhora\b/i.test(text)) found.add('D2');
  return Array.from(found).slice(0, 4);
}

export function extractTemporalScopeAndHorizon(
  text: string,
  referenceDateIso: string
): { scope: TemporalScopeKind; horizon: TemporalHorizonSpec | null } {
  const refYear = Number(referenceDateIso.slice(0, 4)) || new Date().getUTCFullYear();
  const q = text.toLowerCase();

  // Extract explicit 4-digit years
  const years = Array.from(new Set((text.match(/\b(19\d\d|20[0-4]\d)\b/g) || []).map(Number))).sort(
    (a, b) => a - b
  );
  const pastYears = years.filter((y) => y < refYear);
  const futureYears = years.filter((y) => y >= refYear);

  // Explicit comparison between timing windows
  if (
    /\b(?:compare\s+(?:timing|windows?|months?|quarters?|years?|dates)|compare\b[^.?!]{0,80}\b(?:timing|windows?)|now\s+or\s+(?:wait|later)|earlier\s+or\s+later|(?:(?:q[1-4]|early|mid|late|first\s+half|second\s+half|h[12]|jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+(?:of\s+)?20[2-3]\d|q[1-4]|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|20[2-3]\d|this\s+year|now)\s+(?:vs\.?|versus|or)\s+(?:(?:early|mid|late|first\s+half|second\s+half|q[1-4]|h[12])\s+)?(?:20[2-3]\d|q[1-4]|jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?|next\s+year|later|wait))\b/i.test(
      q
    ) ||
    futureYears.length >= 2
  ) {
    const startYear = futureYears[0] ?? refYear;
    const endYear = futureYears[futureYears.length - 1] ?? refYear + 1;
    return {
      scope: 'compare_two_windows',
      horizon: {
        startDateIso: `${startYear}-01-01`,
        endDateIso: `${Math.max(endYear, startYear + 1)}-12-31`,
        comparisonLabels: futureYears.length >= 2 ? futureYears.map(String) : undefined,
      },
    };
  }

  // Retrospective / past verification
  if (
    pastYears.length > 0 &&
    /\b(?:why\s+did|what\s+happened|back\s+in|during|in\s+(?:19|20)\d\d|retrospective|last\s+year|earlier|past)\b/i.test(
      q
    )
  ) {
    const targetYear = pastYears[pastYears.length - 1];
    return {
      scope: 'retrospective_anchor',
      horizon: {
        startDateIso: `${targetYear}-01-01`,
        endDateIso: `${targetYear}-12-31`,
        retrospectiveDateIso: `${targetYear}-06-15`,
      },
    };
  }
  if (/\b(?:last\s+year|why\s+did\s+.*\s+happen|few\s+years\s+ago|looking\s+back|past\s+event)\b/i.test(q)) {
    const targetYear = refYear - 1;
    return {
      scope: 'retrospective_anchor',
      horizon: {
        startDateIso: `${targetYear}-01-01`,
        endDateIso: `${targetYear}-12-31`,
        retrospectiveDateIso: `${targetYear}-06-15`,
      },
    };
  }

  // Forward window search
  if (
    /\b(?:when\s+(?:will|should|can|is|are|could|might|do|would)|best\s+(?:\w+\s+){0,3}(?:months?|times?|windows?|dates?|periods?|quarters?|years?)|good\s+times?|right\s+time|timing\s+windows?|muhurta|auspicious|next\s+(?:month|week|quarter|year)|next\s+(?:few|\d+|two|three|four|five|six|twelve)\s+(?:months?|weeks?|quarters?|years?)|upcoming\s+(?:months?|windows?|years?))\b/i.test(
      q
    ) ||
    futureYears.length > 0
  ) {
    const startIso = futureYears[0] && futureYears[0] > refYear ? `${futureYears[0]}-01-01` : referenceDateIso;
    const wordToNum: Record<string, number> = {
      few: 3,
      two: 2,
      three: 3,
      four: 4,
      five: 5,
      six: 6,
      twelve: 12,
    };
    const nextYearsMatch = q.match(/\bnext\s+(\d+|two|three|four|five)\s+years?\b/i);
    const nextMonthsMatch = q.match(/\bnext\s+(\d+|few|two|three|six|twelve)\s+months?\b/i);
    const explicitYearsSpan = nextYearsMatch
      ? Math.max(1, Math.min(5, Number(nextYearsMatch[1]) || wordToNum[nextYearsMatch[1].toLowerCase()] || 1))
      : null;
    const explicitMonthsSpan = nextMonthsMatch
      ? Math.max(1, Math.min(24, Number(nextMonthsMatch[1]) || wordToNum[nextMonthsMatch[1].toLowerCase()] || 3))
      : null;

    const endYear =
      futureYears[futureYears.length - 1] ??
      (explicitYearsSpan
        ? refYear + explicitYearsSpan
        : /\bnext\s+month\b/i.test(q)
        ? refYear
        : refYear + 1);
    const endIso =
      futureYears.length > 0
        ? `${Math.max(endYear, refYear + 1)}-12-31`
        : explicitYearsSpan !== null
        ? addDaysIso(referenceDateIso, explicitYearsSpan * 365)
        : explicitMonthsSpan !== null
        ? addDaysIso(referenceDateIso, Math.round(explicitMonthsSpan * 30.5) + 5)
        : /\bnext\s+month\b/i.test(q)
        ? addDaysIso(referenceDateIso, 60)
        : `${Math.max(endYear, refYear + 1)}-12-31`;
    return {
      scope: 'forward_window_search',
      horizon: { startDateIso: startIso, endDateIso: endIso },
    };
  }

  // Life phase / annual arc
  if (/\b(?:life\s+phase|current\s+phase|chapter|year\s+ahead|annual|varshaphala|mahadasha|dasha\s+sandhi|sade\s+sati)\b/i.test(q)) {
    return {
      scope: 'life_phase_arc',
      horizon: {
        startDateIso: referenceDateIso,
        endDateIso: addDaysIso(referenceDateIso, 365),
      },
    };
  }

  // Current moment check
  if (/\b(?:right\s+now|currently|current\s+dasha|today|this\s+week|this\s+month|transit|gochar|dasha|antardasha)\b/i.test(q)) {
    return {
      scope: 'current_moment',
      horizon: {
        startDateIso: referenceDateIso,
        endDateIso: addDaysIso(referenceDateIso, 90),
      },
    };
  }

  return { scope: 'none', horizon: null };
}

function addDaysIso(baseIso: string, days: number): string {
  const dt = new Date(`${baseIso.slice(0, 10)}T00:00:00.000Z`);
  if (Number.isNaN(dt.getTime())) return baseIso;
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

/**
 * Deterministic multi-archetype detection with specificity priority (returns 1–2 archetypes).
 * Also considers optional `contextText` (e.g. technicalDirective or recent user history on short follow-ups).
 */
export function detectInvestigativeArchetypes(params: {
  userPrompt: string;
  technicalDirective?: string | null;
  recentContextText?: string | null;
  referenceDateIso: string;
}): {
  archetypes: InvestigativeArchetypeSpec[];
  primaryDomain: AnalyticalDomainBucket;
  k08Domain: K08DomainId | null;
  temporalScope: TemporalScopeKind;
  temporalHorizon: TemporalHorizonSpec | null;
} {
  const combinedPrimary = [params.userPrompt, params.technicalDirective || '']
    .filter(Boolean)
    .join('\n');
  const temporal = extractTemporalScopeAndHorizon(combinedPrimary, params.referenceDateIso);

  const specificityOrder: string[] = [
    'timing_window_compare',
    'retrospective_historical_check',
    'career_job_vs_business',
    'career_role_change_timing',
    'debt_and_financial_recovery',
    'partnership_wealth_shift',
    'synastry_compatibility',
    'relationship_strain_and_stability',
    'marriage_timing_locks',
    'progeny_and_children',
    'education_and_exams',
    'foreign_relocation_travel',
    'property_home_assets',
    'litigation_rivals_disputes',
    'mental_emotional_steadiness',
    'health_vitality_resilience',
    'multi_method_cross_audit',
    'career_growth_trajectory',
    'wealth_inflow_and_retention',
    'relationship_promise_and_quality',
    'spirituality_karma_moksha',
    'timing_window_search',
    'life_phase_and_annual_arc',
    'life_dharma_overview',
    'general_chart_orientation',
  ];

  const matched: InvestigativeArchetypeSpec[] = [];
  for (const id of specificityOrder) {
    const spec = ARCHETYPE_BY_ID.get(id);
    if (!spec) continue;
    if (spec.keywords.test(combinedPrimary)) {
      matched.push(spec);
      if (matched.length >= 2) break;
    }
  }

  // If short follow-up didn't explicitly restate its domain (e.g. "What about next month?"),
  // inherit the domain archetype from recent conversation context cleanly.
  const isOnlyTimingOrEmpty =
    matched.length === 0 ||
    (matched.length === 1 &&
      (matched[0].id === 'timing_window_search' ||
        matched[0].id === 'timing_window_compare' ||
        matched[0].id === 'life_phase_and_annual_arc' ||
        matched[0].id === 'retrospective_historical_check'));

  if (isOnlyTimingOrEmpty && params.recentContextText?.trim()) {
    for (const id of specificityOrder) {
      if (matched.some((m) => m.id === id)) continue;
      if (id === 'general_chart_orientation') continue;
      const spec = ARCHETYPE_BY_ID.get(id);
      if (spec && spec.keywords.test(params.recentContextText)) {
        matched.push(spec);
        break;
      }
    }
  }

  // Pair a domain archetype with timing_window_search / compare when temporal scope demands it
  if (
    matched.length === 1 &&
    matched[0].domain !== 'timing' &&
    (temporal.scope === 'compare_two_windows' || temporal.scope === 'forward_window_search')
  ) {
    const timingId =
      temporal.scope === 'compare_two_windows' ? 'timing_window_compare' : 'timing_window_search';
    const timingSpec = ARCHETYPE_BY_ID.get(timingId);
    if (timingSpec && matched[0].id !== 'marriage_timing_locks' && matched[0].id !== 'career_role_change_timing') {
      matched.push(timingSpec);
    }
  } else if (
    matched.length === 1 &&
    matched[0].id !== 'retrospective_historical_check' &&
    temporal.scope === 'retrospective_anchor'
  ) {
    const retroSpec = ARCHETYPE_BY_ID.get('retrospective_historical_check');
    if (retroSpec) matched.push(retroSpec);
  }

  if (matched.length === 0) {
    if (temporal.scope === 'compare_two_windows') {
      matched.push(ARCHETYPE_BY_ID.get('timing_window_compare')!);
    } else if (temporal.scope === 'retrospective_anchor') {
      matched.push(ARCHETYPE_BY_ID.get('retrospective_historical_check')!);
    } else if (temporal.scope === 'forward_window_search') {
      matched.push(ARCHETYPE_BY_ID.get('timing_window_search')!);
    } else if (temporal.scope === 'life_phase_arc' || temporal.scope === 'current_moment') {
      matched.push(ARCHETYPE_BY_ID.get('life_phase_and_annual_arc')!);
    } else {
      matched.push(ARCHETYPE_BY_ID.get('general_chart_orientation')!);
    }
  }

  // Prefer the non-timing domain archetype as primary k08Domain if paired with timing
  const domainCarrier = matched.find((a) => a.k08Domain !== null) ?? matched[0];
  const primaryDomain = matched[0].domain === 'timing' && matched[1] ? matched[1].domain : matched[0].domain;

  return {
    archetypes: matched.slice(0, 2),
    primaryDomain,
    k08Domain: domainCarrier.k08Domain,
    temporalScope: temporal.scope,
    temporalHorizon: temporal.horizon,
  };
}
