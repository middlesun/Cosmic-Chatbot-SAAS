import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Bot,
  Briefcase,
  Check,
  Clock,
  Compass,
  Cpu,
  FileText,
  GitBranch,
  GraduationCap,
  Heart,
  Layers,
  MessageSquareText,
  Scale,
  Search,
  ShieldCheck,
  Users,
  Wallet,
} from 'lucide-react';
import ChartViewer, { type VedicTabId } from '../../app/ChartViewer';
import {
  PREVIEW_CHART_JSON,
  PREVIEW_DAILY_TRANSITS,
} from '../../app/previewFixtures';
import type { PublicCompanionCard } from '../../app/chatTypes';
import { isConsultantCatalogEntryAllowed } from '../../../lib/companionV2Schema';
import { FLAGSHIP_CONSULTATION_SCENARIOS } from '../flagshipTranscripts';
import {
  AnalyticalCard,
  EpistemicNote,
  ObservatoryBannerShell,
  ResearchSectionHeader,
} from '../ResearchPrimitives';
import { getSupabaseImageUrl } from '../../../lib/supabaseAssets';

const guideDevImg = getSupabaseImageUrl('guide_vedic_dev_1795649705038.jpg');
const guideNandiniImg = getSupabaseImageUrl('guide_vedic_nandini_1795649705091.jpg');
const guideMarcImg = getSupabaseImageUrl('guide_western_marc_1795649706257.jpg');
const guideAnanyaImg = getSupabaseImageUrl('guide_tarot_ananya_1795649706141.jpg');
const guideLunaImg = getSupabaseImageUrl('guide_astro_luna_1795650264334.jpg');
const guideSofiaImg = getSupabaseImageUrl('guide_astro_sofia_1795650265131.jpg');

/* -------------------------------------------------------------------------- */
/*  SECTION 16 DATA: INTERACTIVE CHART ANALYTICS WORKSPACE                    */
/* -------------------------------------------------------------------------- */

type WorkspaceModeKey =
  | 'inspect'
  | 'compare'
  | 'trace'
  | 'overlay'
  | 'experiment'
  | 'understand';

interface WorkspaceModeSpec {
  id: WorkspaceModeKey;
  label: string;
  vedicTab: VedicTabId;
  summary: string;
  activeFocus: string;
  coordinateTag: string;
}

const WORKSPACE_MODES: WorkspaceModeSpec[] = [
  {
    id: 'inspect',
    label: 'Inspect',
    vedicTab: 'planets',
    summary:
      'Audit individual planetary capacity, Nakshatra pada, dignity, retrograde state, combustion proximity, and dispositor backing.',
    activeFocus: 'Planetary Ledger · Dignities, Nakshatras & Dispositors',
    coordinateTag: 'D1 · Sidereal Lahiri · Whole Sign & Placidus',
  },
  {
    id: 'compare',
    label: 'Compare',
    vedicTab: 'vargas',
    summary:
      'Evaluate how natal chart promises hold up or transform across D9 Navamsa, D10 Dasamsa, D2 Hora, D4, and D12 divisional layers.',
    activeFocus: 'Divisional Continuity · D1 vs D9 vs D10 Matrix',
    coordinateTag: 'Varga Cross-Check · 16 Classical Divisions',
  },
  {
    id: 'trace',
    label: 'Trace',
    vedicTab: 'kp',
    summary:
      'Follow Placidus cusp longitudes down through Sign Lord, Star Lord, and Sub-Lord chains to separate headline affinity from delivery.',
    activeFocus: 'KP Stellar Chain · Cusp Sub-Lords & ABCD Significators',
    coordinateTag: 'KP Placidus · 249-Sub Table Precision',
  },
  {
    id: 'overlay',
    label: 'Overlay',
    vedicTab: 'chart',
    summary:
      'Switch North and South Indian chart orientations while projecting daily planetary Gochar transits directly onto natal houses.',
    activeFocus: 'Chart Geometry · Natal Rashi, Navamsa & Transit Overlay',
    coordinateTag: 'Gochar Sync · Live Ephemeris Overlay',
  },
  {
    id: 'experiment',
    label: 'Experiment',
    vedicTab: 'dasha',
    summary:
      'Step across active Vimshottari Mahadasha, Antardasha, and Pratyantardasha windows to inspect how lords activate dormant houses.',
    activeFocus: 'Temporal Activation · Mahadasha · Antardasha · Pratyantardasha',
    coordinateTag: 'Vimshottari 120-Yr Cycle · Sub-Period Tree',
  },
  {
    id: 'understand',
    label: 'Understand',
    vedicTab: 'shadbala',
    summary:
      'Synthesise six-fold Shadbala virupas, Sarvashtakavarga bindu support, and Jaimini Chara Karakas in one structured surface.',
    activeFocus: 'Multi-System Strength · Shadbala · Ashtakavarga · Jaimini',
    coordinateTag: 'Shadbala Virupas · SAV Threshold ≥ 28',
  },
];

const WORKSPACE_CAPABILITIES_20: Array<{ code: string; label: string }> = [
  { code: '01', label: 'Interactive D1, D9 & D10 chart toggling' },
  { code: '02', label: 'North & South Indian diagram switching' },
  { code: '03', label: 'Sidereal & Western Tropical mode parity' },
  { code: '04', label: 'Multi-planet dignity & combustion audit' },
  { code: '05', label: 'Nakshatra, Pada & Star-Lord traceability' },
  { code: '06', label: 'KP Placidus Cuspal Sub-Lord inspector' },
  { code: '07', label: 'KP ABCD planet-house signification tiers' },
  { code: '08', label: 'Vimshottari Mahadasha-Antara-Pratyantara tree' },
  { code: '09', label: 'Live daily Gochar transit overlay on natal lagna' },
  { code: '10', label: 'Six-component Shadbala strength breakdown' },
  { code: '11', label: 'Bhavabala house resilience scoring' },
  { code: '12', label: 'Ashtakavarga & Sarvashtakavarga bindu grid' },
  { code: '13', label: 'Jaimini Chara Karakas (AK, AmK, DK) matrix' },
  { code: '14', label: 'Navamsa (D9) Vargottama & Pushkara detection' },
  { code: '15', label: 'Dasamsa (D10) vocational axis comparison' },
  { code: '16', label: 'Dispositor dependency & mutual exchange view' },
  { code: '17', label: 'Neecha Bhanga & modification lineage trace' },
  { code: '18', label: 'Birth-time cusp & lagna boundary sensitivity' },
  { code: '19', label: 'Multi-profile switching across chart library' },
  { code: '20', label: 'Zero-jargon hover definitions for every metric' },
];

/* -------------------------------------------------------------------------- */
/*  SECTION 17 DATA: AI-POWERED ASTROLOGICAL INVESTIGATION                    */
/* -------------------------------------------------------------------------- */

interface AiInvestigationSample {
  id: string;
  elementLabel: string;
  chartFactor: string;
  evidenceRows: Array<{ layer: string; reading: string }>;
  userPrompt: string;
  sampleOutput: string[];
  reconciliationTakeaway: string;
}

const AI_INVESTIGATION_SAMPLES: AiInvestigationSample[] = [
  {
    id: '10l-d10',
    elementLabel: '10th Lord in D10',
    chartFactor: 'Mercury (H10 Lord) · Gemini D1 → Leo D10',
    evidenceRows: [
      { layer: 'Rashi (D1)', reading: 'Mercury rules H10 Gemini; seated in H2 Libra (Swati)' },
      { layer: 'Dasamsa (D10)', reading: 'Mercury shifts to H10 Leo aspected by Jupiter (D10 H2)' },
      { layer: 'KP 10th Cusp', reading: 'Sub-Lord Mercury signifies houses 2, 10, 11 (Star-Lord Rahu)' },
      { layer: 'Dasha State', reading: 'Activated during Jupiter–Mercury Antardasha window' },
    ],
    userPrompt:
      'Does my 10th lord support shifting from specialist execution into independent advisory leadership?',
    sampleOutput: [
      'In D1, your 10th lord Mercury connects vocational output (H10) directly with articulated value and client income (H2 Libra), rather than isolated back-office execution.',
      'In D10 Dasamsa, Mercury anchors the 10th Leo axis under Jupiter’s 9th aspect—indicating authority built through domain synthesis and counsel rather than rigid hierarchy.',
      'KP 10th Cuspal Sub-Lord confirms 2-10-11 financial delivery once the Jupiter–Mercury sub-period opens, suggesting staged advisory piloting prior to full transition.',
    ],
    reconciliationTakeaway:
      'High vocational promise; recognition lags until communication-focused Antardasha triggers.',
  },
  {
    id: 'saturn-moon',
    elementLabel: 'Saturn–Moon Aspect',
    chartFactor: 'Saturn (Capricorn H5) → Moon (Cancer H11)',
    evidenceRows: [
      { layer: 'Orb & Aspect', reading: 'Exact 7th-house mutual opposition across Cancer–Capricorn (2°14′)' },
      { layer: 'Dignity', reading: 'Saturn own-sign Capricorn (strong); Moon own-sign Cancer (full)' },
      { layer: 'Ashtakavarga', reading: 'Moon Bhinnashtakavarga H11 = 5 bindus; Saturn H5 = 6 bindus' },
      { layer: 'Modification', reading: 'Mutual exchange avoided; mutual dignity prevents debilitation stress' },
    ],
    userPrompt:
      'Is Saturn’s opposition to my natal Moon an emotional liability or a source of steadiness?',
    sampleOutput: [
      'Classical texts flag Saturn–Moon oppositions for emotional caution or heavy self-expectation, yet here both planets occupy their own domiciles (Cancer and Capricorn).',
      'Rather than depleting lunar adaptability, strong-sign mutual aspect compresses impulsive highs into disciplined long-horizon execution and quiet emotional endurance.',
      'Notice the trade-off: relational warmth requires deliberate conscious expression so practical duty does not read as emotional distance.',
    ],
    reconciliationTakeaway:
      'Structurally resilient; tension produces discipline rather than fragility when pacing is respected.',
  },
  {
    id: 'neecha-bhanga',
    elementLabel: 'Neecha Bhanga Check',
    chartFactor: 'Mars in Cancer H11 · Cancellation Audit',
    evidenceRows: [
      { layer: 'Raw State', reading: 'Mars at 18°30′ Cancer (Debilitated in H11, Ashlesha Pada 1)' },
      { layer: 'Cancellation 1', reading: 'Moon (dispositor of Mars) occupies Kendra/Trikona strength in own sign' },
      { layer: 'Cancellation 2', reading: 'Exaltation lord Jupiter aspects natal Lagna & Mars axis' },
      { layer: 'D9 Navamsa', reading: 'Mars improves to Sagittarius (Friendly) in D9' },
    ],
    userPrompt:
      'How should I interpret debilitated Mars in my 11th house when textbooks warn about setbacks?',
    sampleOutput: [
      'A surface reading stops at debilitation. Auditing modification rules reveals a clean two-condition Neecha Bhanga: dispositor Moon stands strong in own Cancer, while Mars upgrades to friendly fire sign Sagittarius in D9.',
      'In practical terms, direct confrontation or rushed short-term wins underperform, whereas calibrated persistence and collaborative alliances compound steadily after early friction.',
    ],
    reconciliationTakeaway:
      'Nominal debilitation is structurally modified; effort shifts from force to strategic timing.',
  },
  {
    id: 'active-antardasha',
    elementLabel: 'Active Antardasha Window',
    chartFactor: 'Jupiter MD · Saturn AD · Transit Jupiter in Gemini',
    evidenceRows: [
      { layer: 'Mahadasha Lord', reading: 'Jupiter rules H4 & H7; seated in H9 Taurus (Krutika)' },
      { layer: 'Antardasha Lord', reading: 'Saturn rules H5 & H6; 5th/9th relationship from Mahadasha lord' },
      { layer: 'Double Transit', reading: 'Transit Jupiter (H10) & Saturn (H7) jointly aspect H2 & H4' },
      { layer: 'Deliverability', reading: 'Bhavabala H7 = 482v · SAV H10 = 33 bindus (High Execution)' },
    ],
    userPrompt:
      'Why does this 14-month window feel simultaneously busy at work and demanding at home?',
    sampleOutput: [
      'Your Jupiter Mahadasha opens broader long-range commitments (H7/H9), while the active Saturn Antardasha pulls daily operational scrutiny (H6) into focus.',
      'Because transit Jupiter and Saturn jointly illuminate your 10th and 4th axes, structural changes in responsibility require deliberate boundary-setting between professional ambition and household recovery.',
    ],
    reconciliationTakeaway:
      'Convergent operational growth phase; pacing commitments prevents domestic overextension.',
  },
];

const AI_ANALYSIS_CAPABILITIES_12: Array<{ title: string; detail: string }> = [
  {
    title: 'Multi-System Evidence Retrieval',
    detail: 'Reads Parashari, KP Sub-Lord, Jaimini, and Ashtakavarga tables together.',
  },
  {
    title: 'Direct Question-to-Factor Mapping',
    detail: 'Connects plain-English questions to exact houses, lords, and Vargas.',
  },
  {
    title: 'Condition & Cancellation Checking',
    detail: 'Automatically audits Neecha Bhanga, Vipareeta, and combustion qualifiers.',
  },
  {
    title: 'Cross-Divisional Reconciliation',
    detail: 'Compares D1 natal promise against D9, D10, D2, and D4 confirmation.',
  },
  {
    title: 'Dasha Deliverability Filtering',
    detail: 'Separates dormant chart traits from what the active Mahadasha can deliver.',
  },
  {
    title: 'Transit Convergence Inspection',
    detail: 'Weighs slow Saturn/Jupiter shifts against natal Moon and Ascendant sensitivity.',
  },
  {
    title: 'Hypothesis Testing & Counter-Checks',
    detail: 'Surfaces contradicting indicators instead of cherry-picking confirmation.',
  },
  {
    title: 'Plain-English Translation',
    detail: 'Explains technical Jyotish mechanisms without sacrificing source accuracy.',
  },
  {
    title: 'Birth-Time Sensitivity Awareness',
    detail: 'Flags insights that depend on tight Lagna or KP cusp boundary tolerances.',
  },
  {
    title: 'Life-Context Conditioning',
    detail: 'Incorporates user age, life stage, and real constraints into interpretation.',
  },
  {
    title: 'Structured Reasoning Output',
    detail: 'Organizes findings by mechanism, timing window, and practical trade-offs.',
  },
  {
    title: 'Non-Fatalistic Guardrails',
    detail: 'Frames probability and agency constructively without fear-based claims.',
  },
];

/* -------------------------------------------------------------------------- */
/*  SECTION 18 DATA: PERSONALISED AI ASTROLOGERS                              */
/* -------------------------------------------------------------------------- */

interface FallbackAiAstrologer {
  slug: string;
  name: string;
  aiLabel: string;
  tradition: string;
  tagline: string;
  focusAreas: string[];
  portrait: string;
  scenarioId: string;
}

const FALLBACK_AI_ASTROLOGERS: FallbackAiAstrologer[] = [
  {
    slug: 'dev',
    name: 'Dev',
    aiLabel: 'AI Vedic Practitioner · Parashari & KP',
    tradition: 'Parashari · KP Stellar · D10 Strategy',
    tagline:
      'Translates dense Dasha windows, career axes, and KP sub-lord promise into calm, strategic counsel.',
    focusAreas: ['Career & Vocation', 'Timing Windows', 'Dharma & Transitions'],
    portrait: guideDevImg,
    scenarioId: 'career-timing',
  },
  {
    slug: 'nandini',
    name: 'Nandini',
    aiLabel: 'AI Relational Astrologer · D9 Navamsa',
    tradition: 'Vedic Relational · D9 Navamsa · Venus-Moon',
    tagline:
      'Explores attachment cycles, partnership maturity, and Navamsa compatibility with grounded warmth.',
    focusAreas: ['Marriage & Partnership', 'Love & Attachment', 'Emotional Patterns'],
    portrait: guideNandiniImg,
    scenarioId: 'love-relationships',
  },
  {
    slug: 'kavya',
    name: 'Kavya',
    aiLabel: 'AI Evolutionary Guide · Nodal Synthesis',
    tradition: 'Rahu-Ketu Nodes · Psychological Patterns',
    tagline:
      'Examines recurring life chapters, nodal drives, and long-arc purpose beyond surface events.',
    focusAreas: ['Recurring Cycles', 'Self-Inquiry', 'Life Direction'],
    portrait: guideSofiaImg,
    scenarioId: 'recurring-life-patterns',
  },
  {
    slug: 'marc',
    name: 'Marc',
    aiLabel: 'AI Western & Relocation Astrologer',
    tradition: 'Tropical Aspects · Progressions · Turns',
    tagline:
      'Maps major life transitions, relocation options, and outer-planet transits with pragmatic clarity.',
    focusAreas: ['Life Transitions', 'Relocation', 'Progressions'],
    portrait: guideMarcImg,
    scenarioId: 'life-transitions',
  },
  {
    slug: 'anya',
    name: 'Anya',
    aiLabel: 'AI Karmic & Archetypal Practitioner',
    tradition: 'Karmic Axes · D60 Roots · Reflective Counsel',
    tagline:
      'Connects deep chart motifs with reflective pacing and constructive personal agency.',
    focusAreas: ['Karmic Motifs', 'Inner Resilience', 'D60 Depth'],
    portrait: guideAnanyaImg,
    scenarioId: 'recurring-life-patterns',
  },
  {
    slug: 'luna',
    name: 'Luna',
    aiLabel: 'AI Lunar & Psychological Astrologer',
    tradition: 'Lunar Cycles · Synastry · Daily Transits',
    tagline:
      'Brings nuanced clarity to emotional bandwidth, lunar timing, and interpersonal rhythm.',
    focusAreas: ['Emotional Rhythm', 'Synastry', 'Monthly Cycles'],
    portrait: guideLunaImg,
    scenarioId: 'love-relationships',
  },
];

const CONSULTATION_EXPERIENCE_12: string[] = [
  'Specialised AI astrologers calibrated to distinct traditions',
  'Full natal, divisional, Dasha, and transit memory loaded per thread',
  'Switch conversational depth from plain English to technical breakdown',
  'Ask targeted follow-up questions across career, relationships, and timing',
  'Inspect how active planetary periods interact with personal choices',
  'Compare alternative decisions against upcoming 12–36 month windows',
  'Zero fear-mongering, superstition, or paid ritual upsells',
  'Multi-profile context switching for self, partner, family, or clients',
  'Structured follow-up prompts surfaced cleanly after every reply',
  'Long-horizon thread continuity that remembers what matters to you',
  'Voice-ready composer and distraction-free reading layout',
  'Transparently framed as an AI practitioner anchored in your telemetry',
];

const PORTRAIT_BY_SLUG: Record<string, string> = {
  dev: guideDevImg,
  nandini: guideNandiniImg,
  marc: guideMarcImg,
  anya: guideAnanyaImg,
  ananya: guideAnanyaImg,
  bella: guideAnanyaImg,
  luna: guideLunaImg,
  sofia: guideSofiaImg,
  kavya: guideSofiaImg,
};

/* -------------------------------------------------------------------------- */
/*  SECTION 19 DATA: REPORTS CATALOG MIRROR (CLIENT-SAFE)                     */
/* -------------------------------------------------------------------------- */

interface ReportCategoryPreview {
  slug: string;
  categoryTitle: string;
  reportTitle: string;
  passes: number;
  credits: number;
  summary: string;
  methodologyNote: string;
  caveat?: string;
  icon: React.ReactNode;
}

const CORE_REPORT_CATEGORIES: ReportCategoryPreview[] = [
  {
    slug: 'life-blueprint-dossier',
    categoryTitle: 'Comprehensive Life Blueprint',
    reportTitle: 'Life Blueprint Deep Research Dossier',
    passes: 4,
    credits: 4000,
    summary:
      'Audits Rashi (D1), Navamsa (D9), Dasamsa (D10), KP Cuspal Sub-Lords, Jaimini Chara Karakas, and a 36-month Dasha-Gochar strategic horizon.',
    methodologyNote: 'Parashari · KP Stellar · Jaimini · 36-Month Forecast',
    icon: <Compass className="h-4 w-4" aria-hidden="true" />,
  },
  {
    slug: 'career-vocation-masterplan',
    categoryTitle: 'Career & Profession',
    reportTitle: 'Career, Vocation & D10 Strategy Report',
    passes: 4,
    credits: 2500,
    summary:
      'Evaluates 10th-house authority, 6th service vs. 7th independent enterprise balance, D10 Dasamsa, Amatyakaraka, and role-transition timing.',
    methodologyNote: 'H10/D10 · KP 2-6-10-11 · SAV Artha Bindus',
    icon: <Briefcase className="h-4 w-4" aria-hidden="true" />,
  },
  {
    slug: 'wealth-prosperity-audit',
    categoryTitle: 'Wealth & Finances',
    reportTitle: 'Wealth, Dhana Yogas & Asset Timing Audit',
    passes: 4,
    credits: 2500,
    summary:
      'Distinguishes steady compounding channels from speculative volatility across D2 Hora, D4 fixed assets, and 11th vs. 12th Ashtakavarga pacing.',
    methodologyNote: 'Dhana Yogas · D2/D4 · KP 2-6-11 vs 5-8-12',
    caveat: 'Analytical financial timing overview; not regulated investment advice.',
    icon: <Wallet className="h-4 w-4" aria-hidden="true" />,
  },
  {
    slug: 'marriage-navamsa-dossier',
    categoryTitle: 'Marriage & Relationships',
    reportTitle: 'Marriage, Partnership & D9 Navamsa Report',
    passes: 4,
    credits: 3000,
    summary:
      'Examines 7th-house architecture, Venus/Jupiter condition, Navamsa maturation, Jaimini Darakaraka traits, and commitment windows.',
    methodologyNote: 'H7/D9 Navamsa · Darakaraka · KP 7th Cusp',
    icon: <Users className="h-4 w-4" aria-hidden="true" />,
  },
  {
    slug: 'love-timeline-report',
    categoryTitle: 'Love & Romance',
    reportTitle: 'Love & Romantic Timing Horizon Report',
    passes: 4,
    credits: 2200,
    summary:
      'Maps 5th/7th/11th attraction chemistry, Venus–Moon attachment patterns, karmic resonance triggers, and 18-month encounter windows.',
    methodologyNote: 'H5/H7 Axis · Venus-Moon · 18-Month Horizon',
    icon: <Heart className="h-4 w-4" aria-hidden="true" />,
  },
  {
    slug: 'health-vitality-constitution',
    categoryTitle: 'Health & Vitality',
    reportTitle: 'Vitality, Constitution & Resilience Report',
    passes: 4,
    credits: 2200,
    summary:
      'Assesses Lagna stamina, Sun vitality, Moon nervous recovery rhythms, and Ashtakavarga load zones across upcoming Dasha pacing phases.',
    methodologyNote: 'Lagna · Sun/Moon · Preventive Constitutional Pacing',
    caveat: 'Preventive wellness & energy pacing framework only — not medical diagnosis.',
    icon: <Activity className="h-4 w-4" aria-hidden="true" />,
  },
];

const PRODUCT_SURFACE_TIERS: Array<{
  title: string;
  role: string;
  summary: string;
  bestFor: string;
}> = [
  {
    title: 'Static Chart Data',
    role: 'Calculation Foundation',
    summary:
      'Exact ephemeris longitudes, Nakshatras, Vargas, Dashas, and tabular planetary positions.',
    bestFor: 'Baseline astronomical verification',
  },
  {
    title: 'Interactive Chart Intelligence',
    role: 'Diagnostic Workspace',
    summary:
      'Explore strength, dependency networks, divisional continuity, and timing convergence live.',
    bestFor: 'Self-guided pattern investigation',
  },
  {
    title: 'Personalised AI Consultations',
    role: 'Conversational Inquiry',
    summary:
      'Ask nuanced personal questions and iterate with specialist AI astrologers anchored in your telemetry.',
    bestFor: 'Real-time clarification & life context',
  },
  {
    title: 'Comprehensive Analytical Reports',
    role: 'Multi-Pass Dossier',
    summary:
      'Receive structured 4-pass executive documents synthesizing D1–D60, KP, Jaimini, and timing.',
    bestFor: 'Long-form reference & written strategy',
  },
];

/* -------------------------------------------------------------------------- */
/*  SECTION 20 DATA: PERSONAL & PROFESSIONAL WORKSPACES                       */
/* -------------------------------------------------------------------------- */

interface WorkspaceAudienceSpec {
  id: string;
  title: string;
  subtitle: string;
  profileCapacity: string;
  icon: React.ReactNode;
  highlights: string[];
  workflowLink: string;
  workflowCta: string;
}

const WORKSPACE_AUDIENCES: WorkspaceAudienceSpec[] = [
  {
    id: 'individuals',
    title: 'For Individuals',
    subtitle: 'Personal clarity without needing technical astrology fluency',
    profileCapacity: '10 Profiles · Personal Tier',
    icon: <Compass className="h-4 w-4" aria-hidden="true" />,
    highlights: [
      'Translate planetary periods and natal placements into calm, practical timing context.',
      'Manage charts for yourself, partners, and close family in one organized library.',
      'Combine instant chart intelligence with guided AI consultations and written dossiers.',
    ],
    workflowLink: '/app/home?preview=1',
    workflowCta: 'Preview Personal Workspace',
  },
  {
    id: 'students',
    title: 'For Astrology Students',
    subtitle: 'Inspect the exact classical rules behind every analytical conclusion',
    profileCapacity: '10–100 Profiles · Research Mode',
    icon: <GraduationCap className="h-4 w-4" aria-hidden="true" />,
    highlights: [
      'Trace how Neecha Bhanga, retrograde dignity, and divisional shifts modify textbook rules.',
      'Side-by-side Parashari, KP Sub-Lord, Jaimini, and Ashtakavarga verification tables.',
      'Use AI investigation prompts to test classical hypotheses against live sample charts.',
    ],
    workflowLink: '/app/intelligence?preview=1',
    workflowCta: 'Open Learning Workspace',
  },
  {
    id: 'experienced',
    title: 'For Experienced Astrologers',
    subtitle: 'Eliminate manual arithmetic while preserving full interpretive rigor',
    profileCapacity: '100 Profiles · Professional Tier',
    icon: <Scale className="h-4 w-4" aria-hidden="true" />,
    highlights: [
      'Audit dependency chains, Bhavabala scores, and multi-clock convergence in seconds.',
      'Verify birth-time cusp sensitivity and sub-lord shifts before committing to a reading.',
      'Built as an analytical resource that supports practitioner judgment rather than replacing it.',
    ],
    workflowLink: '/app/intelligence/temporal/timing?preview=1',
    workflowCta: 'Explore Timing Matrix',
  },
  {
    id: 'practitioners',
    title: 'For Professional Practitioners',
    subtitle: 'Structured client dossiers, rapid chart prep, and deep pattern recall',
    profileCapacity: '200 Profiles · Guru Tier',
    icon: <Layers className="h-4 w-4" aria-hidden="true" />,
    highlights: [
      'Maintain up to 200 organized client charts with fast switching across workspaces.',
      'Generate structured pre-session synthesis across D1–D60, KP, Jaimini, and Gochar.',
      'Keep human practitioner discretion firmly at the center of client counsel.',
    ],
    workflowLink: '/app/apps?preview=1',
    workflowCta: 'View Practitioner Tools',
  },
];

/* -------------------------------------------------------------------------- */
/*  SECTION 21 DATA: INTEGRATED 6-PILLAR ARCHITECTURE                         */
/* -------------------------------------------------------------------------- */

interface IntegratedPillarStep {
  step: string;
  title: string;
  role: string;
  description: string;
  outputLabel: string;
  to: string;
  icon: React.ReactNode;
}

const INTEGRATED_PILLARS: IntegratedPillarStep[] = [
  {
    step: '01',
    title: 'Birth Chart',
    role: 'Astronomical Coordinates',
    description:
      'High-precision Sidereal & Tropical ephemeris, Placidus cusps, Nakshatras, and divisional Vargas.',
    outputLabel: 'Coordinate Base',
    to: '/app/home?preview=1',
    icon: <Compass className="h-4 w-4" aria-hidden="true" />,
  },
  {
    step: '02',
    title: 'Chart Intelligence',
    role: 'Structural Diagnostics',
    description:
      'Multidimensional planetary health, dependency chains, cancellations, and architectural robustness.',
    outputLabel: 'Structural State',
    to: '/app/intelligence?preview=1',
    icon: <Cpu className="h-4 w-4" aria-hidden="true" />,
  },
  {
    step: '03',
    title: 'Timing Intelligence',
    role: 'Temporal Activation',
    description:
      'Synchronises Dasha deliverability, Ashtakavarga load, and daily transits across multi-year horizons.',
    outputLabel: 'Active Windows',
    to: '/app/intelligence/temporal/timing?preview=1',
    icon: <Clock className="h-4 w-4" aria-hidden="true" />,
  },
  {
    step: '04',
    title: 'Chart Analysis',
    role: 'AI Investigation',
    description:
      'Evidence-grounded reasoning across complex career, relational, financial, and life-direction inquiries.',
    outputLabel: 'Structured Synthesis',
    to: '/app/chat?preview=1',
    icon: <Search className="h-4 w-4" aria-hidden="true" />,
  },
  {
    step: '05',
    title: 'AI Astrologers',
    role: 'Personalised Counsel',
    description:
      'Interactive dialogue with specialised AI practitioners trained across Jyotish and Western methods.',
    outputLabel: 'Contextual Clarity',
    to: '/app/companions?preview=1',
    icon: <Bot className="h-4 w-4" aria-hidden="true" />,
  },
  {
    step: '06',
    title: 'Astrological Reports',
    role: 'Multi-Pass Dossiers',
    description:
      'Comprehensive written blueprints integrating every layer into a lasting personal strategy document.',
    outputLabel: 'Executive Blueprint',
    to: '/app/reports?preview=1',
    icon: <FileText className="h-4 w-4" aria-hidden="true" />,
  },
];

/* -------------------------------------------------------------------------- */
/*  COMPONENT                                                                 */
/* -------------------------------------------------------------------------- */

const ProductExperienceSections: React.FC = () => {
  // Section 16: Interactive Chart Analytics Tab State
  const [activeWorkspaceTab, setActiveWorkspaceTab] = useState<WorkspaceModeKey>('inspect');
  const activeWorkspaceSpec = useMemo(
    () => WORKSPACE_MODES.find((m) => m.id === activeWorkspaceTab) || WORKSPACE_MODES[0],
    [activeWorkspaceTab]
  );

  // Section 17: AI-Powered Investigation Element Switcher
  const [activeInvestigationId, setActiveInvestigationId] = useState<string>(
    AI_INVESTIGATION_SAMPLES[0].id
  );
  const activeInvestigation = useMemo(
    () =>
      AI_INVESTIGATION_SAMPLES.find((item) => item.id === activeInvestigationId) ||
      AI_INVESTIGATION_SAMPLES[0],
    [activeInvestigationId]
  );

  // Section 18: Personalised AI Astrologers Live Catalog + Transcript Sync
  const [liveCompanions, setLiveCompanions] = useState<PublicCompanionCard[]>([]);
  const [selectedAstrologerSlug, setSelectedAstrologerSlug] = useState<string>('dev');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let cancelled = false;
    fetch('/api/public/companions')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        const rawList: PublicCompanionCard[] = Array.isArray(data.companions)
          ? data.companions
          : Array.isArray(data)
            ? data
            : [];
        const filtered = rawList.filter((item) => isConsultantCatalogEntryAllowed(item));
        if (filtered.length > 0) {
          setLiveCompanions(filtered.slice(0, 6));
        }
      })
      .catch(() => {
        // Silently keep local fallback practitioners
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const displayedAstrologers = useMemo(() => {
    if (liveCompanions.length > 0) {
      return liveCompanions.map((c) => {
        const slugLower = String(c.slug || '').toLowerCase();
        const fallbackMatch =
          FALLBACK_AI_ASTROLOGERS.find((f) => f.slug === slugLower) ||
          FALLBACK_AI_ASTROLOGERS[0];
        const fallbackScenario =
          FLAGSHIP_CONSULTATION_SCENARIOS.find(
            (s) => s.companionName.toLowerCase() === String(c.name || '').toLowerCase()
          )?.id || fallbackMatch.scenarioId;
        return {
          slug: c.slug,
          name: c.name,
          aiLabel: c.card_subtitle
            ? `AI Practitioner · ${c.card_subtitle}`
            : `AI Practitioner · ${c.primary_expertise || 'Vedic & Analytical Astrology'}`,
          tradition: [c.primary_expertise, ...(c.secondary_expertise || []).slice(0, 2)]
            .filter(Boolean)
            .join(' · '),
          tagline: c.tagline || c.short_bio || fallbackMatch.tagline,
          focusAreas:
            (c.discoverable_tags && c.discoverable_tags.length > 0
              ? c.discoverable_tags.slice(0, 3)
              : fallbackMatch.focusAreas),
          portrait:
            c.avatar_url ||
            PORTRAIT_BY_SLUG[slugLower] ||
            fallbackMatch.portrait,
          scenarioId: fallbackScenario,
        };
      });
    }
    return FALLBACK_AI_ASTROLOGERS;
  }, [liveCompanions]);

  const activeAstrologer = useMemo(
    () =>
      displayedAstrologers.find((a) => a.slug === selectedAstrologerSlug) ||
      displayedAstrologers[0] ||
      FALLBACK_AI_ASTROLOGERS[0],
    [displayedAstrologers, selectedAstrologerSlug]
  );

  const activeTranscript = useMemo(
    () =>
      FLAGSHIP_CONSULTATION_SCENARIOS.find((s) => s.id === activeAstrologer.scenarioId) ||
      FLAGSHIP_CONSULTATION_SCENARIOS[0],
    [activeAstrologer]
  );

  // Section 20: Selected Workspace Audience
  const [selectedAudienceId, setSelectedAudienceId] = useState<string>(
    WORKSPACE_AUDIENCES[0].id
  );
  const activeAudience = useMemo(
    () =>
      WORKSPACE_AUDIENCES.find((w) => w.id === selectedAudienceId) ||
      WORKSPACE_AUDIENCES[0],
    [selectedAudienceId]
  );

  // Section 21: Highlighted Pillar
  const [activePillarStep, setActivePillarStep] = useState<string>('02');

  return (
    <>
      {/* ==================================================================== */}
      {/* SECTION 16: INTERACTIVE CHART ANALYTICS (#interactive-analytics)     */}
      {/* ==================================================================== */}
      <section
        id="interactive-analytics"
        className="scroll-mt-24 border-t border-[#3D3830]/10 bg-[#FAF7F2] py-20 lg:py-28"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
          <ResearchSectionHeader
            eyebrow="EXPLORE. COMPARE. INVESTIGATE."
            headline="Your Birth Chart, Transformed into an Interactive Analytical Workspace"
            description="Step out of static PDF tables and inspect your chart dynamically. Switch analytical lenses—from raw planetary dignities and divisional continuity to KP cuspal sub-lords and live transit overlays—inside one coherent workspace."
            primaryCtaLabel="Open Full Chart Intelligence"
            primaryCtaTo="/app/intelligence?preview=1"
            secondaryCtaLabel="Launch Interactive Chat"
            secondaryCtaTo="/app/chat?preview=1"
          />

          {/* Interactive 6-Mode Switcher + Embedded Live ChartViewer */}
          <div className="rounded-3xl border border-[#3D3830]/14 bg-[#FDFBF7] shadow-sm overflow-hidden">
            {/* Control Strip */}
            <div className="border-b border-[#3D3830]/10 bg-[#F1ECE3]/75 px-4 sm:px-6 py-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div
                role="tablist"
                aria-label="Chart analytics inspection modes"
                className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0"
              >
                {WORKSPACE_MODES.map((mode) => {
                  const isActive = mode.id === activeWorkspaceTab;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveWorkspaceTab(mode.id)}
                      className={`px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[#4A453D] text-[#FAF7F2] shadow-xs'
                          : 'bg-[#FDFBF7] text-[#5C5449] border border-[#3D3830]/12 hover:bg-[#FAF7F2] hover:text-[#3D3830]'
                      }`}
                    >
                      {mode.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2 text-[11px] font-research-mono text-[#8B8275]">
                <span>Sample Chart · Aarav Mehta</span>
                <span aria-hidden="true">·</span>
                <span className="text-[#3D3830] font-medium">
                  {activeWorkspaceSpec.coordinateTag}
                </span>
              </div>
            </div>

            {/* Mode Briefing Strip */}
            <div className="border-b border-[#3D3830]/10 bg-[#FAF7F2]/65 px-5 sm:px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="space-y-1 max-w-3xl">
                <p className="font-research-mono text-[11px] uppercase tracking-[0.08em] text-[#8B7355]">
                  {activeWorkspaceSpec.activeFocus}
                </p>
                <p className="font-research-body text-sm text-[#5C5449] leading-relaxed">
                  {activeWorkspaceSpec.summary}
                </p>
              </div>
              <Link
                to="/app/intelligence?preview=1"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#3D3830] hover:text-[#4A453D] border-b border-[#3D3830]/35 pb-0.5 whitespace-nowrap shrink-0 self-start md:self-center"
              >
                <span>Inspect Full Telemetry</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            {/* Live ChartViewer Workspace */}
            <div className="p-3 sm:p-5 bg-[#FAF7F2] max-h-[760px] overflow-y-auto">
              <ChartViewer
                key={activeWorkspaceSpec.vedicTab}
                chart={PREVIEW_CHART_JSON}
                dailyTransits={PREVIEW_DAILY_TRANSITS}
                initialMode="vedic"
                initialVedicTab={activeWorkspaceSpec.vedicTab}
              />
            </div>
          </div>

          {/* 20-Item Analytical Workspace Capabilities Matrix */}
          <div className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-6 sm:p-8 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[#3D3830]/10 pb-4">
              <div className="space-y-1">
                <p className="font-research-mono text-[11px] uppercase tracking-[0.12em] text-[#8B7355]">
                  WORKSPACE SPECIFICATION · 20 CAPABILITIES
                </p>
                <h3 className="font-research-display text-xl sm:text-2xl font-semibold text-[#3D3830]">
                  Analytical Workspace Capabilities
                </h3>
              </div>
              <EpistemicNote>
                Interactive preview runs deterministic sidereal &amp; tropical calculations cleanly in your browser.
              </EpistemicNote>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-3">
              {WORKSPACE_CAPABILITIES_20.map((cap) => (
                <div
                  key={cap.code}
                  className="flex items-start gap-2.5 py-1.5 border-b border-[#3D3830]/6 last:border-b-0"
                >
                  <span className="font-research-mono text-[11px] text-[#7A5E31] tabular-nums pt-0.5 shrink-0">
                    {cap.code}
                  </span>
                  <span className="font-research-body text-xs sm:text-[13px] leading-snug text-[#3D3830]">
                    {cap.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ==================================================================== */}
      {/* SECTION 17: AI-POWERED ASTROLOGICAL ANALYSIS (#ai-analysis)          */}
      {/* ==================================================================== */}
      <section
        id="ai-analysis"
        className="scroll-mt-24 border-t border-[#3D3830]/10 bg-[#F1ECE3]/55 py-20 lg:py-28"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
          <ResearchSectionHeader
            eyebrow="ADVANCED ASTROLOGICAL INVESTIGATION"
            headline="Investigate Complex Questions with AI"
            description="General chatbots improvise astrology from memory. CosmicCouncil anchors every AI investigation directly to deterministic chart coordinates, divisional confirmations, KP Sub-Lords, and active Dasha rules."
            primaryCtaLabel="Explore AI Chart Analysis"
            primaryCtaTo="/app/chat?preview=1"
          />

          {/* Interactive Element-to-Investigation Workbench */}
          <div className="rounded-3xl border border-[#3D3830]/14 bg-[#FDFBF7] overflow-hidden shadow-sm">
            {/* Factor Selector Bar */}
            <div className="border-b border-[#3D3830]/10 bg-[#FAF7F2] px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
                <span className="font-research-mono text-[11px] uppercase tracking-[0.1em] text-[#8B8275] mr-1 whitespace-nowrap">
                  Select Chart Mechanism:
                </span>
                {AI_INVESTIGATION_SAMPLES.map((sample) => {
                  const isActive = sample.id === activeInvestigation.id;
                  return (
                    <button
                      key={sample.id}
                      type="button"
                      onClick={() => setActiveInvestigationId(sample.id)}
                      className={`px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[#4A453D] text-[#FAF7F2]'
                          : 'bg-[#FDFBF7] text-[#5C5449] border border-[#3D3830]/12 hover:bg-[#F1ECE3] hover:text-[#3D3830]'
                      }`}
                    >
                      {sample.elementLabel}
                    </button>
                  );
                })}
              </div>

              <span className="font-research-mono text-[11px] text-[#8B7355] tabular-nums whitespace-nowrap">
                Sample workspace output · Grounded synthesis
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12">
              {/* Left: Structured Chart Evidence */}
              <div className="lg:col-span-5 border-b lg:border-b-0 lg:border-r border-[#3D3830]/10 bg-[#F8F4EC] p-6 space-y-5">
                <div className="space-y-1">
                  <p className="font-research-mono text-[11px] uppercase tracking-[0.1em] text-[#8B7355]">
                    STEP 1 · DETERMINISTIC TELEMETRY INPUT
                  </p>
                  <h3 className="font-research-display text-lg font-semibold text-[#3D3830]">
                    {activeInvestigation.chartFactor}
                  </h3>
                </div>

                <div className="divide-y divide-[#3D3830]/10 rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7]">
                  {activeInvestigation.evidenceRows.map((row) => (
                    <div key={row.layer} className="p-3.5 space-y-1">
                      <p className="font-research-mono text-[11px] font-medium text-[#8B8275]">
                        {row.layer}
                      </p>
                      <p className="font-research-body text-xs sm:text-[13px] text-[#3D3830] leading-snug">
                        {row.reading}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="rounded-xl border border-[#2D6A4F]/20 bg-[#2D6A4F]/6 p-4 space-y-1">
                  <p className="font-research-mono text-[11px] font-semibold text-[#2D6A4F]">
                    SYNTHESIS SIGNAL
                  </p>
                  <p className="font-research-body text-xs text-[#3D3830] leading-relaxed">
                    {activeInvestigation.reconciliationTakeaway}
                  </p>
                </div>
              </div>

              {/* Right: Sample Multi-System AI Investigation */}
              <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6 bg-[#FDFBF7]">
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#3D3830]/10 pb-3">
                    <span className="font-research-mono text-[11px] uppercase tracking-[0.1em] text-[#8B7355]">
                      STEP 2 · SAMPLE MULTI-SYSTEM REASONING
                    </span>
                    <span className="font-research-mono text-[11px] text-[#8B8275]">
                      Illustrative Chart Audit · Not Live Inference
                    </span>
                  </div>

                  {/* Inquiry */}
                  <div className="rounded-2xl border border-[#3D3830]/10 bg-[#F1ECE3]/65 p-4 space-y-1">
                    <p className="font-research-mono text-[11px] text-[#8B8275]">
                      User Question
                    </p>
                    <p className="font-research-body text-sm font-medium text-[#3D3830] leading-relaxed">
                      “{activeInvestigation.userPrompt}”
                    </p>
                  </div>

                  {/* Reasoning Steps */}
                  <div className="space-y-3">
                    {activeInvestigation.sampleOutput.map((paragraph, idx) => (
                      <div key={idx} className="flex items-start gap-3">
                        <span className="font-research-mono text-[11px] text-[#7A5E31] tabular-nums pt-1 shrink-0">
                          0{idx + 1}
                        </span>
                        <p className="font-research-body text-sm text-[#5C5449] leading-relaxed">
                          {paragraph}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t border-[#3D3830]/10 flex flex-wrap items-center justify-between gap-4">
                  <EpistemicNote>
                    In the live workspace, follow-ups reference your actual chart &amp; selected analytical focus.
                  </EpistemicNote>
                  <Link
                    to="/app/chat?preview=1"
                    className="inline-flex items-center gap-2 rounded-lg bg-[#4A453D] px-4 py-2 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>Explore AI Chart Analysis</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* 12 Analytical Capabilities */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {AI_ANALYSIS_CAPABILITIES_12.map((item, index) => (
              <AnalyticalCard
                key={item.title}
                title={item.title}
                description={item.detail}
                meta={`CAP · ${String(index + 1).padStart(2, '0')}`}
                icon={<GitBranch className="h-4 w-4" aria-hidden="true" />}
              />
            ))}
          </div>
        </div>
      </section>

      {/* ==================================================================== */}
      {/* SECTION 18: PERSONALISED AI ASTROLOGERS (#ai-astrologers)            */}
      {/* ==================================================================== */}
      <section
        id="ai-astrologers"
        className="scroll-mt-24 border-t border-[#3D3830]/10 bg-[#FAF7F2] py-20 lg:py-28"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
          <ResearchSectionHeader
            eyebrow="PERSONALISED ASTROLOGICAL CONSULTATIONS"
            headline="Find an Astrologer Who Understands Your Chart"
            description="Consult specialist AI astrologers—each calibrated to distinct Jyotish and Western analytical methodologies, conversational clarity, and your personal birth-chart telemetry."
            primaryCtaLabel="Meet Your AI Astrologers"
            primaryCtaTo="/app/companions?preview=1"
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left 7 Cols: Live Specialist AI Astrologer Grid */}
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {displayedAstrologers.map((astrologer) => {
                const isSelected = astrologer.slug === activeAstrologer.slug;
                const imgFailed = failedImages[astrologer.slug];
                return (
                  <button
                    key={astrologer.slug}
                    type="button"
                    onClick={() => setSelectedAstrologerSlug(astrologer.slug)}
                    className={`text-left rounded-2xl border p-5 transition-all cursor-pointer flex flex-col justify-between gap-4 ${
                      isSelected
                        ? 'border-[#4A453D] bg-[#FDFBF7] ring-1 ring-[#4A453D]/25 shadow-sm'
                        : 'border-[#3D3830]/12 bg-[#FDFBF7] hover:border-[#3D3830]/28'
                    }`}
                  >
                    <div className="space-y-3.5">
                      <div className="flex items-start gap-3.5">
                        <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-[#3D3830]/12 bg-gradient-to-br from-[#EAE3D7] to-[#D8CEBE] flex items-center justify-center">
                          {!imgFailed && astrologer.portrait ? (
                            <img
                              src={astrologer.portrait}
                              alt={`${astrologer.name} — Specialist AI Astrologer`}
                              referrerPolicy="no-referrer"
                              onError={() =>
                                setFailedImages((prev) => ({
                                  ...prev,
                                  [astrologer.slug]: true,
                                }))
                              }
                              className="h-full w-full object-cover object-top"
                            />
                          ) : (
                            <span className="font-research-display text-lg font-semibold text-[#3D3830]">
                              {astrologer.name.slice(0, 2).toUpperCase()}
                            </span>
                          )}
                        </div>

                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-2">
                            <h3 className="font-research-display text-lg font-semibold text-[#3D3830] truncate">
                              {astrologer.name}
                            </h3>
                            {isSelected && (
                              <span className="font-research-mono text-[10px] uppercase tracking-wider text-[#2D6A4F]">
                                Active Preview
                              </span>
                            )}
                          </div>
                          <p className="font-research-mono text-[11px] text-[#8B7355] leading-snug">
                            {astrologer.aiLabel}
                          </p>
                        </div>
                      </div>

                      <p className="font-research-body text-xs sm:text-[13px] text-[#5C5449] leading-relaxed">
                        {astrologer.tagline}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-[#3D3830]/8 space-y-1">
                      <p className="font-research-mono text-[11px] text-[#8B8275] truncate">
                        {astrologer.focusAreas.join(' · ')}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Right 5 Cols: Interactive Consultation Transcript Preview */}
            <div className="lg:col-span-5 rounded-3xl border border-[#3D3830]/14 bg-[#FDFBF7] overflow-hidden shadow-sm">
              <div className="border-b border-[#3D3830]/10 bg-[#1F2229] px-5 py-4 text-[#F4EFE6] flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-research-mono text-[10px] uppercase tracking-[0.12em] text-[#B8965A]">
                    AI CONSULTATION TRANSCRIPT · {activeTranscript.situationLabel.toUpperCase()}
                  </p>
                  <p className="font-research-display text-base font-semibold truncate">
                    {activeTranscript.companionName} · Specialist AI Guide
                  </p>
                </div>
                <MessageSquareText className="h-4 w-4 text-[#B8965A] shrink-0" aria-hidden="true" />
              </div>

              <div className="p-5 space-y-3.5 max-h-[430px] overflow-y-auto bg-[#FAF7F2]/60">
                {activeTranscript.lines.slice(0, 7).map((line, index) => {
                  const isUser = line.sender === 'user';
                  return (
                    <div
                      key={index}
                      className={`rounded-2xl p-3.5 text-xs sm:text-[13px] leading-relaxed ${
                        isUser
                          ? 'ml-6 bg-[#4A453D] text-[#FAF7F2]'
                          : 'mr-4 border border-[#3D3830]/10 bg-[#FDFBF7] text-[#3D3830]'
                      }`}
                    >
                      <p
                        className={`font-research-mono text-[10px] uppercase tracking-wider mb-1 ${
                          isUser ? 'text-[#EAE3D7]' : 'text-[#8B7355]'
                        }`}
                      >
                        {isUser ? 'Client Inquiry' : `${activeTranscript.companionName} (AI)`}
                      </p>
                      <p className="font-research-body">{line.text}</p>
                    </div>
                  );
                })}
              </div>

              <div className="border-t border-[#3D3830]/10 bg-[#FDFBF7] px-5 py-4 flex items-center justify-between gap-3">
                <span className="font-research-body text-xs text-[#8B8275]">
                  Simulated preview transcript · Grounded in chart data
                </span>
                <Link
                  to="/app/companions?preview=1"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#3D3830] hover:underline whitespace-nowrap shrink-0"
                >
                  <span>Start Consultation</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>

          {/* 12 Consultation Experience Standards */}
          <div className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-6 sm:p-8 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#3D3830]/10 pb-3.5">
              <h3 className="font-research-display text-lg sm:text-xl font-semibold text-[#3D3830]">
                12 Standards of the AI Consultation Experience
              </h3>
              <span className="font-research-mono text-[11px] text-[#8B8275]">
                Transparently AI · Telemetry-Anchored
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-2.5">
              {CONSULTATION_EXPERIENCE_12.map((point) => (
                <div key={point} className="flex items-start gap-2.5 py-1">
                  <Check
                    className="h-4 w-4 text-[#2D6A4F] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span className="font-research-body text-xs sm:text-[13px] text-[#5C5449] leading-snug">
                    {point}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ==================================================================== */}
      {/* SECTION 19: COMPREHENSIVE ASTROLOGICAL REPORTS (#reports)            */}
      {/* ==================================================================== */}
      <section
        id="reports"
        className="scroll-mt-24 border-t border-[#3D3830]/10 bg-[#F1ECE3]/55 py-20 lg:py-28"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
          <ResearchSectionHeader
            eyebrow="IN-DEPTH ASTROLOGICAL REPORTS"
            headline="Explore the Bigger Picture"
            description="When you want an enduring, structured synthesis rather than a quick exchange, generate multi-pass analytical reports tailored to your birth chart, active cycles, and personal questions."
            primaryCtaLabel="Explore Astrological Reports"
            primaryCtaTo="/app/reports?preview=1"
          />

          {/* 6 Core Report Categories */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {CORE_REPORT_CATEGORIES.map((rep) => (
              <article
                key={rep.slug}
                className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-6 flex flex-col justify-between gap-5 hover:border-[#3D3830]/25 transition-colors"
              >
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#3D3830]/10 bg-[#F1ECE3] text-[#3D3830]">
                      {rep.icon}
                    </span>
                    <span className="font-research-mono text-[11px] text-[#8B8275] tabular-nums">
                      {rep.passes} Passes · {rep.credits.toLocaleString()} credits
                    </span>
                  </div>

                  <div className="space-y-1">
                    <p className="font-research-mono text-[11px] uppercase tracking-[0.08em] text-[#8B7355]">
                      {rep.categoryTitle}
                    </p>
                    <h3 className="font-research-display text-lg font-semibold text-[#3D3830] leading-snug">
                      {rep.reportTitle}
                    </h3>
                  </div>

                  <p className="font-research-body text-sm text-[#5C5449] leading-relaxed">
                    {rep.summary}
                  </p>
                </div>

                <div className="pt-3.5 border-t border-[#3D3830]/10 space-y-2">
                  <p className="font-research-mono text-[11px] text-[#8B8275]">
                    {rep.methodologyNote}
                  </p>
                  {rep.caveat && (
                    <p className="font-research-body text-[11px] text-[#7A3E36] leading-snug">
                      {rep.caveat}
                    </p>
                  )}
                </div>
              </article>
            ))}
          </div>

          {/* 4-Layer Architectural Clarity Strip */}
          <div className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-6 sm:p-8 space-y-5">
            <div className="space-y-1">
              <p className="font-research-mono text-[11px] uppercase tracking-[0.12em] text-[#8B7355]">
                CLARITY ACROSS PLATFORM SURFACES
              </p>
              <h3 className="font-research-display text-xl font-semibold text-[#3D3830]">
                How Static Data, Intelligence, Consultations &amp; Reports Complement Each Other
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {PRODUCT_SURFACE_TIERS.map((tier, idx) => (
                <div
                  key={tier.title}
                  className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <span className="font-research-mono text-[11px] text-[#7A5E31] tabular-nums">
                      LAYER 0{idx + 1} · {tier.role.toUpperCase()}
                    </span>
                    <h4 className="font-research-display text-base font-semibold text-[#3D3830]">
                      {tier.title}
                    </h4>
                    <p className="font-research-body text-xs text-[#5C5449] leading-relaxed">
                      {tier.summary}
                    </p>
                  </div>
                  <p className="font-research-mono text-[11px] text-[#8B8275] pt-2 border-t border-[#3D3830]/8">
                    {tier.bestFor}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ==================================================================== */}
      {/* SECTION 20: PERSONAL & PROFESSIONAL WORKSPACES (#workspaces)         */}
      {/* ==================================================================== */}
      <section
        id="workspaces"
        className="scroll-mt-24 border-t border-[#3D3830]/10 bg-[#FAF7F2] py-20 lg:py-28"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
          <ResearchSectionHeader
            eyebrow="BUILT FOR EVERY LEVEL OF ASTROLOGICAL EXPLORATION"
            headline="One Platform. Multiple Ways to Explore Astrology."
            description="Whether you are exploring your own life timing or preparing 200 client dossiers, CosmicCouncil adapts its analytical depth without dumbing down the underlying sky."
            primaryCtaLabel="Explore Astrology Apps & Tools"
            primaryCtaTo="/app/apps?preview=1"
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Audience Selector Stack */}
            <div className="lg:col-span-5 flex flex-col gap-3">
              {WORKSPACE_AUDIENCES.map((aud) => {
                const isActive = aud.id === activeAudience.id;
                return (
                  <button
                    key={aud.id}
                    type="button"
                    onClick={() => setSelectedAudienceId(aud.id)}
                    className={`text-left rounded-2xl border p-5 transition-all cursor-pointer flex items-start gap-4 ${
                      isActive
                        ? 'border-[#4A453D] bg-[#FDFBF7] ring-1 ring-[#4A453D]/20 shadow-sm'
                        : 'border-[#3D3830]/12 bg-[#FDFBF7] hover:border-[#3D3830]/28'
                    }`}
                  >
                    <span
                      className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
                        isActive
                          ? 'border-[#4A453D] bg-[#4A453D] text-[#FAF7F2]'
                          : 'border-[#3D3830]/10 bg-[#F1ECE3] text-[#3D3830]'
                      }`}
                    >
                      {aud.icon}
                    </span>
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-research-display text-lg font-semibold text-[#3D3830]">
                          {aud.title}
                        </h3>
                        <span className="font-research-mono text-[11px] text-[#8B7355] tabular-nums">
                          {aud.profileCapacity}
                        </span>
                      </div>
                      <p className="font-research-body text-xs sm:text-[13px] text-[#5C5449] leading-relaxed">
                        {aud.subtitle}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Active Audience Workspace Detail Panel */}
            <div className="lg:col-span-7 rounded-3xl border border-[#3D3830]/14 bg-[#FDFBF7] p-6 sm:p-8 flex flex-col justify-between gap-6">
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#3D3830]/10 pb-4">
                  <div className="space-y-1">
                    <p className="font-research-mono text-[11px] uppercase tracking-[0.12em] text-[#8B7355]">
                      {activeAudience.profileCapacity}
                    </p>
                    <h3 className="font-research-display text-2xl font-semibold text-[#3D3830]">
                      {activeAudience.title}
                    </h3>
                  </div>
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-[#3D3830]/10 bg-[#F1ECE3] text-[#3D3830]">
                    {activeAudience.icon}
                  </span>
                </div>

                <p className="font-research-body text-sm sm:text-base text-[#5C5449] leading-relaxed">
                  {activeAudience.subtitle}. Switch seamlessly between simplified explanatory synthesis and full classical matrices across your chart profiles.
                </p>

                <div className="space-y-3">
                  {activeAudience.highlights.map((hl, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-3 rounded-xl border border-[#3D3830]/8 bg-[#FAF7F2] p-4"
                    >
                      <ShieldCheck
                        className="h-4 w-4 text-[#2D6A4F] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <p className="font-research-body text-sm text-[#3D3830] leading-relaxed">
                        {hl}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-[#3D3830]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <EpistemicNote>
                  CosmicCouncil operates as an analytical resource supporting practitioner &amp; individual judgment—never replacing personal discretion.
                </EpistemicNote>
                <Link
                  to={activeAudience.workflowLink}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#4A453D] px-4 py-2.5 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] transition-colors whitespace-nowrap shrink-0"
                >
                  <span>{activeAudience.workflowCta}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ==================================================================== */}
      {/* SECTION 21: INTEGRATED COSMICCOUNCIL EXPERIENCE (#integrated-experience) */}
      {/* ==================================================================== */}
      <section
        id="integrated-experience"
        className="scroll-mt-24 border-t border-[#3D3830]/10 bg-[#FAF7F2] py-20 lg:py-28"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
          <ObservatoryBannerShell tone="dark" className="p-7 sm:p-10 lg:p-12 space-y-10">
            <ResearchSectionHeader
              theme="dark"
              eyebrow="FROM ANALYSIS TO UNDERSTANDING"
              headline="More Clarity. Deeper Insights."
              description="Every workspace in CosmicCouncil shares the same astronomical and analytical spine—moving cleanly from verified birth coordinates to live diagnostic intelligence, temporal timing, conversational inquiry, and deep written reports."
              primaryCtaLabel="Explore Live Workspace Preview"
              primaryCtaTo="/app/home?preview=1"
              secondaryCtaLabel="Start With Your Birth Chart"
              secondaryCtaTo="/app/login"
            />

            {/* Connected 6-Pillar Architecture Flow */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {INTEGRATED_PILLARS.map((pillar) => {
                const isHighlighted = pillar.step === activePillarStep;
                return (
                  <div
                    key={pillar.step}
                    onMouseEnter={() => setActivePillarStep(pillar.step)}
                    className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 transition-colors ${
                      isHighlighted
                        ? 'border-[#B8965A]/65 bg-white/8'
                        : 'border-white/12 bg-white/[0.03] hover:border-white/25'
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-research-mono text-[11px] text-[#B8965A] tabular-nums">
                          PILLAR {pillar.step} · {pillar.outputLabel.toUpperCase()}
                        </span>
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/12 bg-white/5 text-[#F4EFE6]">
                          {pillar.icon}
                        </span>
                      </div>

                      <div className="space-y-1">
                        <h3 className="font-research-display text-lg font-semibold text-[#F4EFE6]">
                          {pillar.title}
                        </h3>
                        <p className="font-research-mono text-[11px] text-[#C8C0B4]">
                          {pillar.role}
                        </p>
                      </div>

                      <p className="font-research-body text-xs sm:text-[13px] text-[#D7D0C5] leading-relaxed">
                        {pillar.description}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-white/10">
                      <Link
                        to={pillar.to}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B8965A] hover:text-[#DFC18A] transition-colors"
                      >
                        <span>Open {pillar.title}</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </ObservatoryBannerShell>
        </div>
      </section>
    </>
  );
};

export default ProductExperienceSections;
