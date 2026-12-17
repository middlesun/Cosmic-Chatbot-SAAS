import React, { useMemo, useState } from 'react';
import { getSupabaseAssetUrl } from '../../../lib/supabaseAssets';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  ChevronDown,
  Clock,
  Compass,
  GitBranch,
  Layers,
  Network,
  Scale,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import {
  AnalyticalCard,
  EpistemicNote,
  ObservatoryBannerShell,
  ResearchSectionHeader,
} from '../ResearchPrimitives';
import DualChannelComparator from '../../app/intelligence/DualChannelComparator';
import MultiClockSwimlane, {
  type ClockLaneTrack,
  type ClockRegistryChip,
  type TemporalWindowMarker,
} from '../../app/intelligence/MultiClockSwimlane';
import {
  getPreviewSlice,
  PREVIEW_INTELLIGENCE_PROFILES,
} from '../../app/intelligence/intelligencePreviewFixture';

/* -------------------------------------------------------------------------- */
/*  SECTION 10 DATA: FUNCTIONAL DELIVERABILITY                                */
/* -------------------------------------------------------------------------- */

type QualificationState =
  | 'Fully Qualified'
  | 'Conditionally Supported'
  | 'Constrained'
  | 'Unresolved';

interface PathwayShowcaseItem {
  id: string;
  label: string;
  targetDomain: string;
  state: QualificationState;
  inherentConfig: string;
  houseLordCapacity: string;
  prerequisitesSummary: string;
  bottleneckNote: string;
  deliverableExpression: string;
  alternativePathway: string;
  supportCount: number;
  constraintCount: number;
  supportSummary: string;
  constraintSummary: string;
  originalPotency: number;
  residualPotency: number;
  mechanismType: 'I05_cancellation' | 'I06_independent_compensation' | 'attenuation' | 'none';
  prerequisites: string[];
}

const QUALIFICATION_STATES: Array<{
  state: QualificationState;
  badgeTone: string;
  summary: string;
}> = [
  {
    state: 'Fully Qualified',
    badgeTone: 'text-[#2D6A4F]',
    summary: 'Primary carrier uncombust, meets threshold capacity, and carries intact dispositor support.',
  },
  {
    state: 'Conditionally Supported',
    badgeTone: 'text-[#7A5E21]',
    summary: 'Core promise holds, though expression depends on deliberate pacing or divisional compensation.',
  },
  {
    state: 'Constrained',
    badgeTone: 'text-[#7A3E36]',
    summary: 'Significator or house lord faces competing aspects, frame splits, or below-floor capacity.',
  },
  {
    state: 'Unresolved',
    badgeTone: 'text-[#5C5449]',
    summary: 'Close cusp or sign-edge proximity requires birth-minute sensitivity review before locking.',
  },
];

const DELIVERABILITY_CAPABILITIES: Array<{ title: string; description: string }> = [
  {
    title: 'Functional Potential & Deliverability Analysis',
    description:
      'Separate inherent natal promise from the structural conditions actually required for reliable delivery.',
  },
  {
    title: 'Planetary Responsibility Assessment',
    description:
      'Trace what each planet governs by house lordship, karaka role, and functional beneficence or friction.',
  },
  {
    title: 'Functional Pathway & Bottleneck Analysis',
    description:
      'Map serial and parallel delivery routes to pinpoint where a single weak link slows overall expression.',
  },
  {
    title: 'Configuration Prerequisite Analysis',
    description:
      'Audit whether participating lords, combust margins, and sign-lord anchors satisfy classical prerequisites.',
  },
  {
    title: 'Supporting & Limiting Condition Analysis',
    description:
      'Preserve assisting factors and structural constraints as separate evidence channels rather than averaging them.',
  },
  {
    title: 'Potential–Deliverability Gap Analysis',
    description:
      'Identify configurations that appear strong on surface inspection yet carry qualified or delayed expression.',
  },
  {
    title: 'Alternative Functional Pathway Analysis',
    description:
      'Discover secondary planetary routes, divisional elevations, or complementary lords when a primary path strains.',
  },
  {
    title: 'House Functional Deliverability',
    description:
      'Evaluate whether each Bhava can sustainably deliver its affairs across occupants, lords, and SAV support.',
  },
  {
    title: 'Functional Dependency Analysis',
    description:
      'Detect concentrated reliance on a single planet across career, wealth, education, or relationship channels.',
  },
  {
    title: 'Configuration Integrity & Conditional Expression',
    description:
      'Classify outcomes cleanly as fully qualified, conditionally supported, constrained, or unresolved.',
  },
];

/* -------------------------------------------------------------------------- */
/*  SECTION 11 DATA: TIMING INTELLIGENCE                                      */
/* -------------------------------------------------------------------------- */

interface MultiYearTrack {
  label: string;
  note: string;
  segments: Array<{
    startYear: number; // fractional year 2026..2031
    endYear: number;
    tone: 'umber' | 'emerald' | 'brass' | 'terracotta' | 'obsidian';
    caption: string;
  }>;
}

const MULTI_YEAR_CONVERGENCE_TRACKS: MultiYearTrack[] = [
  {
    label: 'Mahadasha',
    note: 'Saturn MD (H5 Swakshetra · 1.24×)',
    segments: [
      { startYear: 2026.0, endYear: 2030.9, tone: 'umber', caption: 'Saturn Mahadasha Baseline' },
    ],
  },
  {
    label: 'Antardasha',
    note: 'Jupiter AD → Mercury AD (May 2028)',
    segments: [
      { startYear: 2026.0, endYear: 2028.38, tone: 'emerald', caption: 'Jupiter Antardasha' },
      { startYear: 2028.38, endYear: 2030.9, tone: 'brass', caption: 'Mercury Antardasha' },
    ],
  },
  {
    label: 'Sub-Periods',
    note: 'Pratyantardasha transitions',
    segments: [
      { startYear: 2026.72, endYear: 2027.08, tone: 'emerald', caption: 'Mercury PD' },
      { startYear: 2027.22, endYear: 2027.85, tone: 'brass', caption: 'Venus PD' },
      { startYear: 2028.65, endYear: 2029.4, tone: 'emerald', caption: 'Saturn / Venus PD' },
    ],
  },
  {
    label: 'Transit Support',
    note: 'Jupiter H10/H11 Gochar & SAV ≥ 31',
    segments: [
      { startYear: 2026.35, endYear: 2027.45, tone: 'emerald', caption: 'Jupiter H10 Gemini (33 SAV)' },
      { startYear: 2028.45, endYear: 2029.55, tone: 'brass', caption: 'Jupiter H11/H12 Transit' },
    ],
  },
  {
    label: 'Yoga Activation',
    note: 'Gajakesari & Trikona–Kendra Sambandha',
    segments: [
      { startYear: 2026.25, endYear: 2028.1, tone: 'brass', caption: 'Gajakesari Lagna Union Active' },
      { startYear: 2028.85, endYear: 2030.15, tone: 'brass', caption: 'Budhaditya Vocational Echo' },
    ],
  },
  {
    label: 'Dosha Activation',
    note: 'Saturn H7 Gochar & H5↔H11 axis pacing',
    segments: [
      { startYear: 2026.15, endYear: 2027.7, tone: 'terracotta', caption: 'Saturn H7 Pacing Watch' },
      { startYear: 2029.3, endYear: 2030.4, tone: 'terracotta', caption: 'Boundary Strain Review' },
    ],
  },
  {
    label: 'Convergence Windows',
    note: 'Independent clocks aligned',
    segments: [
      { startYear: 2026.72, endYear: 2027.38, tone: 'obsidian', caption: 'Core Window 2026–27' },
      { startYear: 2028.65, endYear: 2029.35, tone: 'obsidian', caption: 'Core Window 2028–29' },
    ],
  },
];

const TIMING_CAPABILITIES: Array<{ title: string; description: string }> = [
  {
    title: 'Advanced Astrological Timing Analysis',
    description:
      'Evaluate natal chart structures alongside multi-tier planetary periods and sidereal sky transits.',
  },
  {
    title: 'Planetary Period Deliverability Analysis',
    description:
      'Check whether active Mahadasha and Antardasha lords hold natal capacity to deliver promised affairs.',
  },
  {
    title: 'Yoga & Dosha Activation Analysis',
    description:
      'Track when natal benefics or challenging configurations move from dormant baseline into active engagement.',
  },
  {
    title: 'Multi-Method Timing Convergence',
    description:
      'Compare independent clocks—Vimshottari Dasha, Gochar transits, and KP significators—for shared alignment.',
  },
  {
    title: 'Astrological Life Phase Analysis',
    description:
      'Understand sustained multi-year structural chapters rather than isolated short-lived daily fluctuations.',
  },
  {
    title: 'Dynamic Life Domain Analysis',
    description:
      'Measure shifting temporal support and constraint across career, finances, partnerships, and study.',
  },
  {
    title: 'Co-Period Interaction Analysis',
    description:
      'Assess how Mahadasha, Antardasha, and Pratyantardasha lords cooperate or negotiate competing agendas.',
  },
  {
    title: 'Temporal Window Analysis',
    description:
      'Separate tight consistent core windows from broader multi-year period envelopes.',
  },
  {
    title: 'Natal–Transit Interaction Analysis',
    description:
      'Evaluate Gochar aspects and Ashtakavarga transit strength strictly relative to natal chart promises.',
  },
  {
    title: 'Temporal Transition Analysis',
    description:
      'Inspect cusp periods where ruling lords hand off governance from one planet’s priorities to the next.',
  },
  {
    title: 'Temporal Persistence Analysis',
    description:
      'Distinguish persistent multi-season corridors from brief sub-period spikes.',
  },
  {
    title: 'Natal–Temporal Alignment Analysis',
    description:
      'Verify that temporal activation does not fabricate outcomes absent from the underlying natal chart.',
  },
];

const TIMING_CLASSICAL_FOUNDATIONS: string[] = [
  'Vimshottari Dasha',
  'Mahadasha',
  'Antardasha',
  'Pratyantardasha',
  'Sookshma Dasha',
  'Prana Dasha',
  'Gochara & planetary transits',
  'Ashtakavarga-based transit analysis',
  'Nakshatra-based timing',
  'Planetary degree-sensitive transits',
  'Multiple Dasha systems',
  'Relevant divisional chart conditions',
  'KP & Jaimini timing methodologies (where supported)',
];

/* -------------------------------------------------------------------------- */
/*  SECTION 12 DATA: STANDALONE LIFE DOMAIN INTELLIGENCE (ALL 12 DOMAINS)     */
/* -------------------------------------------------------------------------- */

interface LifeDomainSubfunction {
  name: string;
  houses: string;
  status: 'Supported' | 'Effort' | 'Mixed';
  supportNote: string;
  constraintNote: string;
}

interface LifeDomainProfile {
  id: string;
  title: string;
  shortLabel: string;
  imageUrl?: string;
  imageAlt?: string;
  houses: string;
  planetaryAuthority: string;
  divisionalFocus: string;
  deliverabilityLabel: string;
  timingWindow: string;
  summary: string;
  supportCount: number;
  constraintCount: number;
  supportSummary: string;
  constraintSummary: string;
  crossDomainDependencies: string[];
  subfunctions: LifeDomainSubfunction[];
  disclaimer?: string;
}

const LIFE_DOMAINS: LifeDomainProfile[] = [
  {
    id: 'career',
    title: 'Career & Profession',
    shortLabel: 'Career',
    imageUrl: getSupabaseAssetUrl('assets/landing/life-career.jpg'),
    imageAlt: 'Warm sunlit architectural study representing long-term career and strategic work',
    houses: 'H10 Karma · H1 Lagna · H11 Gains',
    planetaryAuthority: 'Mercury (10L & 1L) · Saturn (Karma Karaka)',
    divisionalFocus: 'D10 Dashamsa (Virgo Lagna)',
    deliverabilityLabel: 'Deliverable with Support',
    timingWindow: 'Saturn MD · Jupiter AD (Active H10 Gochar)',
    summary:
      'Strong 10th-house Bhavabala (518v) and 33 SAV bindus pair with KP H11 Mercury alignment, orienting leadership toward advisory, research, and institutional strategy.',
    supportCount: 5,
    constraintCount: 2,
    supportSummary: '518v H10 Bhavabala · Gajakesari Kendra union · Mercury uncombust (1.06×)',
    constraintSummary: 'D1 H12 contemplative placement · Ketu non-linear vocational shifts',
    crossDomainDependencies: ['Wealth & Finances', 'Education & Intellect', 'Spiritual & Personal Development'],
    subfunctions: [
      {
        name: 'Advisory & Strategic Leadership',
        houses: 'H10 · H1 · H11',
        status: 'Supported',
        supportNote: 'Gajakesari in Lagna + Jupiter H10 transit reinforces authority.',
        constraintNote: 'Behind-the-scenes D1 H12 cadence requires clear external positioning.',
      },
      {
        name: 'Long-Term Craft Mastery',
        houses: 'H5 · H10',
        status: 'Supported',
        supportNote: 'Swakshetra Saturn H5 (1.24×) builds durable domain depth.',
        constraintNote: 'Prefers methodical compounding over rapid pivots.',
      },
      {
        name: 'Public Recognition & Reach',
        houses: 'H10 · H11',
        status: 'Mixed',
        supportNote: 'KP H11 Mercury cusp links effort to network returns.',
        constraintNote: 'Ketu H10 favors substance and autonomy over status politics.',
      },
    ],
  },
  {
    id: 'wealth',
    title: 'Wealth & Finances',
    shortLabel: 'Wealth',
    houses: 'H2 Dhana · H11 Labha · H5 · H8',
    planetaryAuthority: 'Venus (2L & 9L) · Jupiter (Dhana Karaka)',
    divisionalFocus: 'D2 Hora · D9 Navamsa',
    deliverabilityLabel: 'Multifactor Subfunction Breakdown',
    timingWindow: 'Jupiter AD · Venus H11 Activation',
    summary:
      'Financial architecture is decomposed into six distinct functional channels—never flattened into a single generic wealth score.',
    supportCount: 4,
    constraintCount: 2,
    supportSummary: '2nd Lord Venus in 11th Gains · 31 SAV H11 · Jupiter 5th/9th Drishti',
    constraintSummary: 'Saturn 7th Drishti pacing · 22 SAV H8 speculative buffer watchpoint',
    crossDomainDependencies: ['Career & Profession', 'Property & Assets', 'Business & Entrepreneurship'],
    subfunctions: [
      {
        name: 'Income',
        houses: 'H11 · H10 · H2',
        status: 'Supported',
        supportNote: '2L Venus + Sun in H11 (31 SAV) with KP H11 Mercury link.',
        constraintNote: 'Steady scaling tied to skill output rather than windfalls.',
      },
      {
        name: 'Retention',
        houses: 'H2 · H12',
        status: 'Effort',
        supportNote: '29 SAV in Libra H2 preserves baseline liquidity discipline.',
        constraintNote: '1L Mercury in D1 H12 calls for explicit outflow guardrails.',
      },
      {
        name: 'Accumulation',
        houses: 'H2 · H5 · H11',
        status: 'Supported',
        supportNote: 'Swakshetra Saturn H5 + Jupiter 5th aspect rewards long horizons.',
        constraintNote: 'Saturn opposition asks for patient compounding milestones.',
      },
      {
        name: 'Assets',
        houses: 'H4 · H2 · H9',
        status: 'Mixed',
        supportNote: '4L Jupiter in Lagna Kendra (D9 Exalted) protects core value.',
        constraintNote: 'Rahu in H4 favors liquid or modular holdings alongside property.',
      },
      {
        name: 'Obligations',
        houses: 'H6 · H8 · H12',
        status: 'Effort',
        supportNote: '6L Saturn strong in H5 prevents unmanageable debt spiral.',
        constraintNote: 'Low 22 SAV in H8 advises against high-leverage speculation.',
      },
      {
        name: 'Resilience',
        houses: 'H1 · H2 · H9',
        status: 'Supported',
        supportNote: '9L Venus in H11 + 32 SAV Lagna buffers cyclical downturns.',
        constraintNote: 'Maintain 12-month liquidity reserve during transition windows.',
      },
    ],
  },
  {
    id: 'business',
    title: 'Business & Entrepreneurship',
    shortLabel: 'Business',
    houses: 'H7 Trade · H3 Initiative · H11 Gains',
    planetaryAuthority: 'Mercury (Commerce) · Mars (3L Drive)',
    divisionalFocus: 'D10 Dashamsa · D9',
    deliverabilityLabel: 'Deliverable with Structured Execution',
    timingWindow: 'Jupiter AD · Mercury PD',
    summary:
      'Independent enterprise benefits from strong analytical judgment (H5 Saturn, H1 Jupiter) and 11th-house network returns, balanced by deliberate risk calibration.',
    supportCount: 4,
    constraintCount: 2,
    supportSummary: 'H11 Sun–Venus gains axis · 544v H5 strategic planning strength',
    constraintSummary: 'Mars 0.94× Shadbala asks for partnered operational execution',
    crossDomainDependencies: ['Career & Profession', 'Wealth & Finances', 'Marriage & Relationships'],
    subfunctions: [
      {
        name: 'Venture Strategy & Product Design',
        houses: 'H5 · H1',
        status: 'Supported',
        supportNote: 'Swakshetra Saturn in H5 excels at systems and defensible craft.',
        constraintNote: 'High internal standards can slow early launches.',
      },
      {
        name: 'Commercial Partnerships & Contracts',
        houses: 'H7 · H11',
        status: 'Mixed',
        supportNote: 'D9 Venus own-sign & Jupiter exalted back reliable allies.',
        constraintNote: 'Saturn 3rd Drishti requires explicit governance agreements.',
      },
    ],
  },
  {
    id: 'relationships',
    title: 'Marriage & Relationships',
    shortLabel: 'Relationships',
    imageUrl: getSupabaseAssetUrl('assets/landing/life-relationships.jpg'),
    imageAlt: 'Quiet sunlit dialogue across warm travertine table representing committed partnership',
    houses: 'H7 Kalatra · H1 Lagna · D9 Navamsa',
    planetaryAuthority: 'Jupiter (7L & 4L) · Venus (Karaka)',
    divisionalFocus: 'D9 Navamsa (Taurus Lagna · Jupiter Exalted · Venus Own)',
    deliverabilityLabel: 'Mixed Dual Channels · High D9 Depth',
    timingWindow: 'Jupiter AD (7L) alongside Saturn H7 Gochar',
    summary:
      'Outer D1 Virgo caution coexists with strong inner D9 Navamsa elevation (exalted Jupiter, own-sign Venus), pointing toward mature, thoughtful partnership.',
    supportCount: 4,
    constraintCount: 3,
    supportSummary: 'D9 Jupiter Exalted · D9 Venus Swakshetra · Moon–Jupiter 7th Drishti',
    constraintSummary: 'D1 Virgo enemy dignity · Saturn 3rd Drishti pacing onto H7',
    crossDomainDependencies: ['Love & Romance', 'Family & Domestic Life', 'Business & Entrepreneurship'],
    subfunctions: [
      {
        name: 'Long-Term Commitment Integrity',
        houses: 'H7 · D9',
        status: 'Supported',
        supportNote: 'D9 harmonic alignment strengthens loyalty after initial trust forms.',
        constraintNote: 'Deliberate pace and high mutual standards early on.',
      },
      {
        name: 'Daily Reciprocity & Autonomy',
        houses: 'H1 · H7',
        status: 'Mixed',
        supportNote: '28 SAV in Pisces H7 supports balanced give-and-take.',
        constraintNote: 'Transit Saturn H7 asks for explicit shared rhythms.',
      },
    ],
  },
  {
    id: 'romance',
    title: 'Love & Romance',
    shortLabel: 'Romance',
    houses: 'H5 Romance · H7 · H11',
    planetaryAuthority: 'Venus · Saturn (5L in H5) · Moon',
    divisionalFocus: 'D9 Navamsa · D1',
    deliverabilityLabel: 'Thoughtful & Selective Expression',
    timingWindow: 'Jupiter AD · Venus Sub-Periods',
    summary:
      '5th-house Swakshetra Saturn grounds affection in sincerity, shared intellect, and emotional steadiness rather than fleeting impulse.',
    supportCount: 3,
    constraintCount: 2,
    supportSummary: 'Venus H11 warmth · Moon Lagna emotional sensitivity',
    constraintSummary: 'Saturn H5 creates selectivity and measured emotional pacing',
    crossDomainDependencies: ['Marriage & Relationships', 'Children & Parenthood', 'Family & Domestic Life'],
    subfunctions: [
      {
        name: 'Emotional Resonance & Warmth',
        houses: 'H1 · H5 · H11',
        status: 'Supported',
        supportNote: 'Moon–Jupiter Lagna and Venus H11 foster genuine affection.',
        constraintNote: 'Guardedness dissolves slowly until trust is verified.',
      },
    ],
  },
  {
    id: 'family',
    title: 'Family & Domestic Life',
    shortLabel: 'Family',
    imageUrl: getSupabaseAssetUrl('assets/landing/life-family.jpg'),
    imageAlt: 'Warm modern timber interior bathed in morning light representing family and home continuity',
    houses: 'H2 Lineage · H4 Home · H5',
    planetaryAuthority: 'Jupiter (4L) · Venus (2L) · Moon',
    divisionalFocus: 'D4 Chaturthamsa · D12 Dwadasamsa',
    deliverabilityLabel: 'Deliverable with Effort & Flexibility',
    timingWindow: 'Jupiter AD · Steady Baseline',
    summary:
      'Strong 2nd-lord Venus and Lagna-placed 4th-lord Jupiter safeguard family cohesion, while H4 Rahu introduces modern or cross-regional household patterns.',
    supportCount: 3,
    constraintCount: 2,
    supportSummary: '4L Jupiter in Lagna · 2L Venus in H11 · 29 SAV H2',
    constraintSummary: 'Rahu occupancy in H4 · Mars 8th Drishti domestic restlessness',
    crossDomainDependencies: ['Property & Assets', 'Travel & Relocation', 'Children & Parenthood'],
    subfunctions: [
      {
        name: 'Lineage & Household Cohesion',
        houses: 'H2 · H4',
        status: 'Effort',
        supportNote: 'Benefic protection from Lagna Jupiter and H11 Venus.',
        constraintNote: 'Independent household conventions differ from extended norms.',
      },
    ],
  },
  {
    id: 'children',
    title: 'Children & Parenthood',
    shortLabel: 'Children',
    houses: 'H5 Putra · H9 · H11',
    planetaryAuthority: 'Saturn (5L in H5) · Jupiter (Putra Karaka)',
    divisionalFocus: 'D7 Saptamsa · D1 H5 (544v / 34 SAV)',
    deliverabilityLabel: 'Strong Structural Foundation',
    timingWindow: 'Saturn MD · Jupiter AD',
    summary:
      '5th house carries the chart’s highest Bhavabala (544v) and 34 SAV bindus with Jupiter’s 5th aspect onto H5, emphasizing conscientious mentorship.',
    supportCount: 4,
    constraintCount: 1,
    supportSummary: 'Swakshetra 5L in H5 · 34 SAV · Jupiter 5th Drishti',
    constraintSummary: 'Saturnine deliberation on timing and responsibilities',
    crossDomainDependencies: ['Education & Intellect', 'Family & Domestic Life'],
    subfunctions: [
      {
        name: 'Mentorship & Legacy Continuity',
        houses: 'H5 · H9',
        status: 'Supported',
        supportNote: 'H5–H1 Jupiter–Saturn link builds structured care and guidance.',
        constraintNote: 'Avoid overly perfectionistic expectations.',
      },
    ],
  },
  {
    id: 'education',
    title: 'Education & Intellect',
    shortLabel: 'Education',
    houses: 'H4 Foundational · H5 Analysis · H9 Higher Study',
    planetaryAuthority: 'Mercury (Intellect) · Saturn (H5) · Jupiter',
    divisionalFocus: 'D24 Chaturvimshamsa · D1',
    deliverabilityLabel: 'Strongly Supported',
    timingWindow: 'Jupiter AD · Mercury PD (Active)',
    summary:
      'Deep research endurance (Saturn H5 Swakshetra) combines with Lagna Gajakesari comprehension and 9th-house Mars focus for technical and philosophical mastery.',
    supportCount: 5,
    constraintCount: 1,
    supportSummary: '34 SAV H5 · Jupiter 5th/9th Drishti · 30 SAV H9',
    constraintSummary: 'Rahu H4 favors interdisciplinary / non-standard curricula',
    crossDomainDependencies: ['Career & Profession', 'Spiritual & Personal Development'],
    subfunctions: [
      {
        name: 'Analytical & Systems Mastery',
        houses: 'H5 · H4',
        status: 'Supported',
        supportNote: '544v H5 supports sustained, rigorous problem solving.',
        constraintNote: 'Prefers self-directed synthesis over rote memorization.',
      },
      {
        name: 'Higher Research & Synthesis',
        houses: 'H9 · H12',
        status: 'Supported',
        supportNote: 'Jupiter 9th aspect + Lagnesh Mercury H12 aids deep research.',
        constraintNote: 'Balance conceptual breadth with concise output.',
      },
    ],
  },
  {
    id: 'health',
    title: 'Health & Vitality',
    shortLabel: 'Vitality',
    houses: 'H1 Lagna · H6 Resilience · H8 Longevity',
    planetaryAuthority: 'Mercury (1L) · Sun (Vitality Karaka) · Moon',
    divisionalFocus: 'D1 Lagna (492v / 32 SAV)',
    deliverabilityLabel: 'Constitutional Tendency Overview',
    timingWindow: 'Saturn MD · Recovery & Routine Discipline',
    summary:
      'Strong 32 SAV Lagna housing Moon and Digbala Jupiter anchors constitutional adaptability, while 24 SAV in H6 highlights the value of consistent rest and daily routines.',
    supportCount: 3,
    constraintCount: 2,
    supportSummary: 'Moon & Digbala Jupiter in Lagna (32 SAV) · 6L Saturn strong in H5',
    constraintSummary: '24 SAV H6 routine sensitivity · Lagnesh H12 rest recovery need',
    crossDomainDependencies: ['Career & Profession', 'Spiritual & Personal Development'],
    disclaimer:
      'Traditional astrological indications concerning vitality and constitutional tendencies — not medical diagnosis or medical risk assessment.',
    subfunctions: [
      {
        name: 'Constitutional Baseline & Recovery',
        houses: 'H1 · H12',
        status: 'Supported',
        supportNote: 'Lagna benefic occupancy bolsters baseline vitality.',
        constraintNote: '1L in H12 requires protected sleep and cognitive downtime.',
      },
      {
        name: 'Daily Routine & Stress Buffering',
        houses: 'H6 · H8',
        status: 'Effort',
        supportNote: '6L Saturn in H5 responds well to structured habits.',
        constraintNote: '24 SAV H6 flags sensitivity to irregular schedules.',
      },
    ],
  },
  {
    id: 'property',
    title: 'Property & Assets',
    shortLabel: 'Property',
    houses: 'H4 Fixed Holdings · H2 · H11',
    planetaryAuthority: 'Jupiter (4L) · Mars (Bhumi Karaka)',
    divisionalFocus: 'D4 Chaturthamsa · D1 H4 (438v)',
    deliverabilityLabel: 'Mixed Channels · Protected Core',
    timingWindow: 'Jupiter AD supports asset structuring',
    summary:
      '4th-lord Jupiter in Lagna Kendra preserves asset quality over time, while Rahu in H4 and Mars 8th aspect call for careful due diligence on real-estate titles and transitions.',
    supportCount: 3,
    constraintCount: 2,
    supportSummary: '4L Jupiter H1 Digbala · D9 Jupiter Exalted · 2L Venus H11',
    constraintSummary: 'Rahu H4 · Mars 8th aspect · 25 SAV H4',
    crossDomainDependencies: ['Wealth & Finances', 'Travel & Relocation', 'Family & Domestic Life'],
    subfunctions: [
      {
        name: 'Fixed Real-Estate & Holdings',
        houses: 'H4 · H2',
        status: 'Mixed',
        supportNote: 'Jupiter protects long-term underlying asset integrity.',
        constraintNote: 'Thorough structural & contractual inspection advised.',
      },
    ],
  },
  {
    id: 'travel',
    title: 'Travel & Relocation',
    shortLabel: 'Relocation',
    houses: 'H3 Short · H9 Long · H12 Foreign · H4 Base',
    planetaryAuthority: 'Mercury (1L in H12) · Rahu (H4) · Mars (H9)',
    divisionalFocus: 'D4 · D1 H4/H9/H12',
    deliverabilityLabel: 'Active Mobility & Cross-Border Affinity',
    timingWindow: 'Mercury PD & Jupiter H10 Transit',
    summary:
      'Lagnesh in D1 H12 paired with Rahu in H4 and 3rd-lord Mars in H9 naturally supports international networks, academic travel, and flexible relocation.',
    supportCount: 4,
    constraintCount: 2,
    supportSummary: '1L Mercury in H12 · 3L Mars in H9 · Rahu in H4',
    constraintSummary: 'Periodic transitions require anchoring domestic continuity',
    crossDomainDependencies: ['Career & Profession', 'Family & Domestic Life', 'Property & Assets'],
    subfunctions: [
      {
        name: 'International Work & Relocation',
        houses: 'H12 · H9 · H4',
        status: 'Supported',
        supportNote: 'Strong H9–H12 axis supports cross-border collaboration.',
        constraintNote: 'Balance mobility with settled long-term base planning.',
      },
    ],
  },
  {
    id: 'spirituality',
    title: 'Spiritual & Personal Development',
    shortLabel: 'Development',
    imageUrl: getSupabaseAssetUrl('assets/landing/life-growth.jpg'),
    imageAlt: 'Warm sunlit limestone courtyard representing contemplative focus and personal growth',
    houses: 'H9 Dharma · H12 Contemplation · H5 · H1',
    planetaryAuthority: 'Jupiter · Ketu (H10) · Saturn (H5)',
    divisionalFocus: 'D20 Vimsamsa · D9 Navamsa',
    deliverabilityLabel: 'Strongly Supported',
    timingWindow: 'Saturn MD · Jupiter AD · Mercury PD',
    summary:
      'Jupiter’s 9th Drishti onto Taurus H9 (30 SAV), Lagnesh Mercury in H12, and Ketu in H10 align inner inquiry with disciplined daily craft.',
    supportCount: 5,
    constraintCount: 1,
    supportSummary: 'Jupiter 9th Drishti · 1L H12 · Swakshetra Saturn H5 · Ketu H10',
    constraintSummary: 'Integrate contemplative solitude with practical external commitments',
    crossDomainDependencies: ['Education & Intellect', 'Health & Vitality', 'Career & Profession'],
    subfunctions: [
      {
        name: 'Contemplative Discipline & Dharma',
        houses: 'H9 · H12 · H5',
        status: 'Supported',
        supportNote: 'Sustained focus through Saturn H5 + Jupiter philosophical breadth.',
        constraintNote: 'Avoid withdrawing completely from collaborative structures.',
      },
    ],
  },
];

const DOMAIN_ANALYTICS_CARDS: Array<{ title: string; description: string }> = [
  {
    title: 'Domain-Specific Planetary Authority',
    description:
      'Identify which planets govern each life area through house lordship, occupancy, karaka role, and divisional strength.',
  },
  {
    title: 'Domain Support & Constraint Matrices',
    description:
      'Inspect every life domain through two separate evidence channels so strengths never conceal active tensions.',
  },
  {
    title: 'Domain-Specific Yoga Analysis',
    description:
      'Map qualified benefic combinations directly onto the houses and life domains they practically reinforce.',
  },
  {
    title: 'Domain Functional Deliverability',
    description:
      'Distinguish theoretical promise within a life domain from the structural prerequisites required to realize it.',
  },
  {
    title: 'Cross-Domain Dependency Analysis',
    description:
      'Trace how career, wealth, property, family, and vitality share planetary anchors and ripple across one another.',
  },
  {
    title: 'Domain-Specific Timing Analysis',
    description:
      'See which life domains become dynamically highlighted under current Mahadasha, Antardasha, and transit alignments.',
  },
  {
    title: 'Domain Structural Vulnerability',
    description:
      'Locate single-point bottlenecks, low-SAV buffers, or competing planetary aspects affecting sensitive subfunctions.',
  },
  {
    title: 'Comparative Domain Analytics',
    description:
      'Compare readiness, support density, and constraint patterns cleanly side by side across all twelve domains.',
  },
  {
    title: 'Dynamic Domain Analysis',
    description:
      'Track how a domain’s baseline natal capacity interacts with shifting temporal activation windows over time.',
  },
];

/* -------------------------------------------------------------------------- */
/*  COMPONENT                                                                 */
/* -------------------------------------------------------------------------- */

export const DeliverabilityTimingDomainsSections: React.FC = () => {
  const previewProfile = PREVIEW_INTELLIGENCE_PROFILES[0];
  const targetDateIso = '2026-12-02';

  const deliverabilitySlice = useMemo(
    () => getPreviewSlice(previewProfile, 'deliverability', 'whole_sign', targetDateIso),
    [previewProfile]
  );
  const temporalSlice = useMemo(
    () => getPreviewSlice(previewProfile, 'temporal', 'whole_sign', targetDateIso),
    [previewProfile]
  );
  const domainsSlice = useMemo(
    () => getPreviewSlice(previewProfile, 'domains', 'whole_sign', targetDateIso),
    [previewProfile]
  );

  /* --- Section 10: Functional Deliverability Pathways --- */
  const pathwayItems: PathwayShowcaseItem[] = useMemo(() => {
    const rawMatrix = (
      deliverabilitySlice.data as {
        potentialDeliverabilityMatrix?: Array<Record<string, unknown>>;
      }
    )?.potentialDeliverabilityMatrix;

    const base: PathwayShowcaseItem[] = [
      {
        id: 'pw-career',
        label: 'Career & Vocational Authority (Mercury H1/H10)',
        targetDomain: 'Career & Profession',
        state: 'Conditionally Supported',
        inherentConfig: 'Lagnesh + 10L Mercury Uncombust (1.06× Shadbala)',
        houseLordCapacity: 'H10 518v Bhavabala · 33 SAV · KP H11 Cusp',
        prerequisitesSummary: 'Uncombust > 1.0× threshold met · KP H11 bridge active',
        bottleneckNote: 'D1 Whole-Sign H12 splits outer visibility toward advisory research',
        deliverableExpression: 'Research, strategic advisory & institutional craft leadership',
        alternativePathway: 'KP H11 Mercury network route + H5 Swakshetra Saturn',
        supportCount: 3,
        constraintCount: 2,
        supportSummary: '1.06× Shadbala · 518v H10 Bhavabala · KP H11 convergence',
        constraintSummary: 'D1 H12 contemplative placement · Sun dispositor link',
        originalPotency: 0.82,
        residualPotency: 0.71,
        mechanismType: 'attenuation',
        prerequisites: ['Mercury > 1.0× BPHS minimum', 'H10 SAV >= 28 (33 met)', 'KP H11 cusp link'],
      },
      {
        id: 'pw-education',
        label: 'Systems Mastery & Scholarship (Saturn H5)',
        targetDomain: 'Education & Intellect',
        state: 'Fully Qualified',
        inherentConfig: 'Swakshetra Saturn in Capricorn H5 (544v / 34 SAV)',
        houseLordCapacity: '1.24× BPHS Shadbala · No dusthana affliction',
        prerequisitesSummary: 'Own-sign anchor + Jupiter 5th Drishti fully met',
        bottleneckNote: 'No hard blockers · deliberate pacing only',
        deliverableExpression: 'Sustained technical mastery & structured authorship',
        alternativePathway: 'Mercury–Jupiter Kendra–Trikona analytical backup',
        supportCount: 5,
        constraintCount: 1,
        supportSummary: 'Swakshetra H5 · 544v Bhavabala · 34 SAV · Jupiter Drishti',
        constraintSummary: 'Retrograde methodical cadence',
        originalPotency: 0.88,
        residualPotency: 0.88,
        mechanismType: 'none',
        prerequisites: ['Own sign Capricorn', '1.24× BPHS Shadbala', 'Benefic Jupiter 5th Drishti'],
      },
      {
        id: 'pw-rel',
        label: 'Partnership Integrity (Jupiter H7L + Venus)',
        targetDomain: 'Marriage & Relationships',
        state: 'Constrained',
        inherentConfig: '7L Jupiter in Lagna + D9 Exalted Cancer & D9 Venus Own',
        houseLordCapacity: '1.19× Shadbala · D1 Virgo enemy sign dignity',
        prerequisitesSummary: 'Divisional D9 elevation met; D1 pacing constraint active',
        bottleneckNote: 'D1 Virgo enemy dignity + Saturn 3rd Drishti onto H7',
        deliverableExpression: 'High-trust commitment unlocked through deliberate clarity',
        alternativePathway: 'D9 Exalted Jupiter + D9 Swakshetra Venus compensation',
        supportCount: 3,
        constraintCount: 2,
        supportSummary: 'D9 Jupiter Exaltation · H1 Digbala · Moon–Jupiter Kendra',
        constraintSummary: 'D1 Virgo analytical friction · Saturn 3rd Drishti pacing',
        originalPotency: 0.78,
        residualPotency: 0.69,
        mechanismType: 'I06_independent_compensation',
        prerequisites: ['D9 Jupiter Exalted', 'D9 Venus Own Sign', '28 SAV H7 baseline'],
      },
      {
        id: 'pw-sun',
        label: 'Sun 27°54′ Ashlesha Boundary Watch',
        targetDomain: 'Social Reach & Vitality',
        state: 'Unresolved',
        inherentConfig: '12L Sun in Cancer H11 alongside Venus (31 SAV)',
        houseLordCapacity: '1.02× BPHS Shadbala · 2.1° from Gandanta edge',
        prerequisitesSummary: 'Sensitivity check open within ±5 min birth-time margin',
        bottleneckNote: 'Close proximity to Cancer–Leo Nakshatra junction',
        deliverableExpression: 'Verified institutional visibility once birth minute confirmed',
        alternativePathway: '11L Moon in Lagna Kendra remains invariant across ±15 min',
        supportCount: 2,
        constraintCount: 2,
        supportSummary: '31 SAV H11 · Venus association · >1.0× BPHS floor',
        constraintSummary: '2.1° Ashlesha boundary margin · Saturn 7th Drishti',
        originalPotency: 0.68,
        residualPotency: 0.56,
        mechanismType: 'attenuation',
        prerequisites: ['Verify birth time ±5m', 'Confirm Sun Shadbala floor (BPHS 6.5R)'],
      },
    ];

    if (Array.isArray(rawMatrix) && rawMatrix.length > 0) {
      return base;
    }
    return base;
  }, [deliverabilitySlice]);

  const [selectedPathwayId, setSelectedPathwayId] = useState<string>('pw-career');
  const activePathway = useMemo(
    () => pathwayItems.find((p) => p.id === selectedPathwayId) || pathwayItems[0],
    [pathwayItems, selectedPathwayId]
  );

  const prereqCounts = useMemo(() => {
    const ledger = (
      deliverabilitySlice.data as {
        prerequisiteLedger?: {
          countsByStatus?: {
            met?: number;
            conditionally_met?: number;
            blocked?: number;
            unresolved?: number;
          };
        };
      }
    )?.prerequisiteLedger?.countsByStatus;
    return {
      met: ledger?.met ?? 17,
      conditionallyMet: ledger?.conditionally_met ?? 5,
      blocked: ledger?.blocked ?? 0,
      unresolved: ledger?.unresolved ?? 1,
    };
  }, [deliverabilitySlice]);

  /* --- Section 11: Timing MultiClockSwimlane Props --- */
  const [selectedTimingYear, setSelectedTimingYear] = useState<number | null>(null);
  const [showTimingFoundations, setShowTimingFoundations] = useState(true);

  const swimlaneData = useMemo(() => {
    const tData = temporalSlice.data as {
      activeIntervals?: Array<Record<string, unknown>>;
      clockRegistry?: Array<Record<string, unknown>>;
      analyticalTemporalWindows?: Array<Record<string, unknown>>;
    };

    const intervals = Array.isArray(tData?.activeIntervals) ? tData.activeIntervals : [];
    const tracks: ClockLaneTrack[] = intervals.map((item) => {
      const level = String(item.level || '');
      const lord = String(item.lord || '');
      return {
        clockId: String(item.intervalId || `${level}-${lord}`),
        clockName:
          level === 'mahadasha'
            ? 'Vimshottari MD'
            : level === 'antardasha'
            ? 'Vimshottari AD'
            : 'Vimshottari PD',
        activeLabel: `${lord} (${level})`,
        startIso: String(item.startUtc || ''),
        endIso: String(item.endUtcExclusive || ''),
        progressFraction:
          typeof item.progressFraction === 'number' ? item.progressFraction : null,
        supportTone: lord === 'Saturn' ? 'neutral' : 'support',
      };
    });

    // Add Gochar & KP clock tracks from registry
    tracks.push({
      clockId: 'gochar-jup-10',
      clockName: 'Gochar Transit',
      activeLabel: 'Jupiter H10 Gemini (33 SAV) · Saturn H7 Pisces',
      startIso: '2026-05-01',
      endIso: '2027-06-01',
      progressFraction: 0.54,
      supportTone: 'support',
    });

    const registry: ClockRegistryChip[] = (
      Array.isArray(tData?.clockRegistry) ? tData.clockRegistry : []
    ).map((c) => ({
      clockId: String(c.clockId || ''),
      methodologyName: String(c.label || ''),
      tradition: 'Jyotish',
      available: String(c.availability || '') === 'active_computed',
    }));

    const windows: TemporalWindowMarker[] = (
      Array.isArray(tData?.analyticalTemporalWindows)
        ? tData.analyticalTemporalWindows
        : []
    ).map((w) => ({
      id: String(w.windowId || ''),
      label: String(w.windowLabel || ''),
      kind: w.kind === 'W_core' ? 'W_core' : 'W_envelope',
      supportScore: typeof w.supportStrength === 'number' ? w.supportStrength : null,
      constraintScore:
        typeof w.constraintStrength === 'number' ? w.constraintStrength : null,
      rangeLabel: `${String(w.startUtc || '')} → ${String(w.endUtc || '')}`,
      summary: w.qualificationSummary ? String(w.qualificationSummary) : undefined,
    }));

    return { tracks, registry, windows };
  }, [temporalSlice]);

  /* --- Section 12: Standalone 12 Life Domains --- */
  const [selectedDomainId, setSelectedDomainId] = useState<string>('wealth');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const activeDomain = useMemo(
    () => LIFE_DOMAINS.find((d) => d.id === selectedDomainId) || LIFE_DOMAINS[0],
    [selectedDomainId]
  );

  // Pull matching domain telemetry note from preview fixture when present
  const fixtureDomainOverlay = useMemo(() => {
    const rawDomains = (
      domainsSlice.data as { domains?: Array<Record<string, unknown>> }
    )?.domains;
    if (!Array.isArray(rawDomains)) return null;
    const matchKey =
      activeDomain.id === 'romance'
        ? 'relationships'
        : activeDomain.id === 'business'
        ? 'career'
        : activeDomain.id === 'children'
        ? 'family'
        : activeDomain.id === 'property' || activeDomain.id === 'travel'
        ? 'residence'
        : activeDomain.id;
    return rawDomains.find((d) => String(d.domainId) === matchKey) || null;
  }, [domainsSlice, activeDomain.id]);

  const scrollToTimelineAction = () => {
    const el = document.getElementById('timing-convergence-matrix');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  return (
    <>
      {/* ================================================================== */}
      {/*  SECTION 10: FUNCTIONAL DELIVERABILITY (#functional-deliverability) */}
      {/* ================================================================== */}
      <section
        id="functional-deliverability"
        className="scroll-mt-24 border-t border-[#3D3830]/10 bg-[#FAF7F2] py-16 lg:py-24"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
          <ResearchSectionHeader
            eyebrow="POTENTIAL & REALISATION"
            headline="Evaluate Potential Against Deliverability"
            description="Go beyond identifying favourable and unfavourable astrological configurations. Investigate whether participating planets, functional responsibilities, dependencies and supporting conditions are sufficient to express their traditionally indicated potential."
            primaryCtaLabel="Explore Functional Deliverability"
            primaryCtaTo="/app/intelligence?preview=1"
          />

          {/* Interactive Analytical Pathway Panel */}
          <ObservatoryBannerShell className="p-5 sm:p-7 lg:p-8 space-y-6">
            {/* Header & Pathway Selector */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#3D3830]/10 pb-5">
              <div className="space-y-1">
                <p className="font-research-mono text-[11px] uppercase tracking-[0.12em] text-[#8B7355]">
                  Functional Deliverability Pathway Audit · Sample Profile
                </p>
                <p className="font-research-body text-sm font-medium text-[#3D3830]">
                  The presence of an astrological configuration is not equivalent to its ability to deliver its traditionally associated results.
                </p>
              </div>
              <div className="font-research-mono text-[11px] text-[#5C5449] flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="text-[#2D6A4F] font-medium">{prereqCounts.met} Met</span>
                <span aria-hidden="true">·</span>
                <span className="text-[#7A5E21] font-medium">
                  {prereqCounts.conditionallyMet} Conditionally Met
                </span>
                <span aria-hidden="true">·</span>
                <span>{prereqCounts.blocked} Blocked</span>
                <span aria-hidden="true">·</span>
                <span>{prereqCounts.unresolved} Unresolved</span>
              </div>
            </div>

            {/* Pathway Switcher Buttons */}
            <div className="flex flex-wrap items-center gap-2">
              {pathwayItems.map((pw) => {
                const isSelected = pw.id === activePathway.id;
                return (
                  <button
                    key={pw.id}
                    type="button"
                    onClick={() => setSelectedPathwayId(pw.id)}
                    className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 border ${
                      isSelected
                        ? 'bg-[#4A453D] text-[#FAF7F2] border-[#4A453D]'
                        : 'bg-[#FDFBF7] text-[#5C5449] border-[#3D3830]/12 hover:border-[#3D3830]/30 hover:text-[#3D3830]'
                    }`}
                  >
                    {pw.targetDomain}
                  </button>
                );
              })}
            </div>

            {/* Split Pathway Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Top / Left: Prerequisite Pathway Flow + 4 Qualification States */}
              <div className="lg:col-span-6 space-y-5">
                <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-research-display text-base font-semibold text-[#3D3830]">
                      {activePathway.label}
                    </h3>
                    <span className="font-research-mono text-[11px] font-medium text-[#7A5E21]">
                      {activePathway.state}
                    </span>
                  </div>

                  {/* 5-Stage Directed Pathway Diagram */}
                  <div className="space-y-2.5 text-xs">
                    {[
                      {
                        step: '01 · Inherent Configuration',
                        value: activePathway.inherentConfig,
                      },
                      {
                        step: '02 · House Lord Capacity',
                        value: activePathway.houseLordCapacity,
                      },
                      {
                        step: '03 · Qualifying Prerequisites',
                        value: activePathway.prerequisitesSummary,
                      },
                      {
                        step: '04 · Bottleneck Check',
                        value: activePathway.bottleneckNote,
                      },
                    ].map((node) => (
                      <div
                        key={node.step}
                        className="rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2] px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1"
                      >
                        <span className="font-research-mono text-[11px] text-[#8B7355] shrink-0">
                          {node.step}
                        </span>
                        <span className="text-[#3D3830] font-medium sm:text-right">
                          {node.value}
                        </span>
                      </div>
                    ))}

                    {/* Branching Outcome: Deliverable Expression vs Alternative Pathway */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                      <div className="rounded-xl border border-[#2D6A4F]/25 bg-[#2D6A4F]/6 px-3.5 py-2.5 space-y-1">
                        <p className="font-research-mono text-[10px] uppercase tracking-wider text-[#2D6A4F]">
                          Deliverable Expression
                        </p>
                        <p className="text-[#3D3830] font-medium leading-snug">
                          {activePathway.deliverableExpression}
                        </p>
                      </div>
                      <div className="rounded-xl border border-[#B8965A]/35 bg-[#B8965A]/10 px-3.5 py-2.5 space-y-1">
                        <p className="font-research-mono text-[10px] uppercase tracking-wider text-[#7A5E21]">
                          Alternative Pathway
                        </p>
                        <p className="text-[#3D3830] font-medium leading-snug">
                          {activePathway.alternativePathway}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Four Qualification States Taxonomy */}
                <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 sm:p-5 space-y-3">
                  <p className="font-research-display text-xs font-semibold uppercase tracking-wider text-[#8B7355]">
                    Four Explicit Qualification States
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {QUALIFICATION_STATES.map((q) => {
                      const activeState = q.state === activePathway.state;
                      return (
                        <div
                          key={q.state}
                          className={`rounded-xl border p-3 transition-colors ${
                            activeState
                              ? 'border-[#3D3830]/35 bg-[#F1ECE3]/80'
                              : 'border-[#3D3830]/10 bg-[#FAF7F2]/60'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className={`font-semibold ${q.badgeTone}`}>{q.state}</span>
                            {activeState && (
                              <span className="font-research-mono text-[10px] text-[#3D3830]">
                                Active
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-[11px] leading-snug text-[#5C5449]">
                            {q.summary}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Right: Real DualChannelComparator Instances */}
              <div className="lg:col-span-6 space-y-4">
                <DualChannelComparator
                  mode="support_constraint"
                  title="Independent Support & Constraint Channels (Non-Netted)"
                  supportLabel="Supporting Pathways"
                  supportValue={activePathway.supportCount}
                  supportSummary={activePathway.supportSummary}
                  constraintLabel="Constraining Conditions"
                  constraintValue={activePathway.constraintCount}
                  constraintSummary={activePathway.constraintSummary}
                  maxValue={6}
                  prerequisites={activePathway.prerequisites}
                />

                <DualChannelComparator
                  mode="potency_residual"
                  title="Inherent Configuration Potency vs. Residual Deliverability"
                  originalLabel="Inherent Natal Potency (Preserved)"
                  originalValue={activePathway.originalPotency}
                  originalSummary={activePathway.inherentConfig}
                  residualLabel="Net Functional Deliverability"
                  residualValue={activePathway.residualPotency}
                  residualSummary={activePathway.deliverableExpression}
                  mechanismType={activePathway.mechanismType}
                  prerequisites={[`Target Domain: ${activePathway.targetDomain}`]}
                />

                <EpistemicNote>
                  Canonical universal deliverability remains intentionally uncollapsed into a single scalar score; readiness and bottlenecks are preserved per functional pathway.
                </EpistemicNote>
              </div>
            </div>
          </ObservatoryBannerShell>

          {/* All 10 Comprehensive Deliverability Analysis Capabilities */}
          <div className="space-y-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#3D3830]/10 pb-3">
              <h3 className="font-research-display text-lg font-semibold text-[#3D3830]">
                Comprehensive Deliverability Analysis
              </h3>
              <span className="font-research-mono text-xs text-[#8B8275]">
                10 Analytical Capabilities
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
              {DELIVERABILITY_CAPABILITIES.map((cap, idx) => (
                <AnalyticalCard
                  key={cap.title}
                  title={cap.title}
                  description={cap.description}
                  icon={
                    idx % 2 === 0 ? (
                      <Compass className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <GitBranch className="h-4 w-4" aria-hidden="true" />
                    )
                  }
                  meta={`0${idx + 1}`.slice(-2)}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================== */}
      {/*  SECTION 11: PLANETARY ACTIVATION & TIMING (#timing-intelligence)   */}
      {/* ================================================================== */}
      <section
        id="timing-intelligence"
        className="scroll-mt-24 border-t border-[#3D3830]/10 bg-gradient-to-br from-[#1F2229] to-[#292D36] text-[#F4EFE6] py-16 lg:py-24"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
          {/* Dark Observatory Section Header */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-3xl space-y-3">
              <p className="font-research-display text-[11px] font-semibold uppercase tracking-[0.14em] text-[#B8965A]">
                PLANETARY ACTIVATION OVER TIME
              </p>
              <h2
                className="font-research-display text-3xl sm:text-4xl lg:text-[2.5rem] font-semibold tracking-tight text-[#F4EFE6] leading-[1.15]"
                style={{ textWrap: 'balance' }}
              >
                Analyse Planetary Activation Over Time
              </h2>
              <p className="font-research-body text-base leading-relaxed text-[#F4EFE6]/80">
                Investigate how natal configurations, planetary periods, transits and competing astrological influences interact over time. Examine activation windows, changing planetary responsibilities, sustained life phases and the convergence of multiple timing methodologies.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                to="/app/intelligence?preview=1"
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#B8965A] px-5 py-2.5 text-sm font-semibold text-[#1F2229] hover:bg-[#C9A86C] transition-colors whitespace-nowrap shrink-0"
              >
                <span>Explore Timing Intelligence</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <button
                type="button"
                onClick={scrollToTimelineAction}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/20 bg-white/[0.04] px-4 py-2.5 text-sm font-medium text-[#F4EFE6] hover:bg-white/[0.09] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>See It in Action</span>
              </button>
            </div>
          </div>

          {/* Real MultiClockSwimlane Component */}
          <div className="rounded-3xl border border-white/12 overflow-hidden">
            <MultiClockSwimlane
              referenceDateIso={targetDateIso}
              tracks={swimlaneData.tracks}
              windows={swimlaneData.windows}
              clockRegistry={swimlaneData.registry}
            />
          </div>

          {/* Multi-Year 2026–2030 Illustrative Convergence Bar Chart */}
          <div
            id="timing-convergence-matrix"
            className="rounded-3xl border border-white/12 bg-[#1B1E24]/90 p-5 sm:p-7 space-y-5"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
              <div className="space-y-1">
                <p className="font-research-mono text-[11px] uppercase tracking-wider text-[#B8965A]">
                  Multi-Year Temporal Convergence Horizon (2026–2030)
                </p>
                <h3 className="font-research-display text-lg font-semibold text-[#F4EFE6]">
                  Parallel Period, Transit &amp; Configuration Activation Tracks
                </h3>
              </div>

              {/* Interactive Year Inspector Pills */}
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedTimingYear(null)}
                  className={`rounded-md px-2.5 py-1 text-xs font-research-mono transition-colors cursor-pointer ${
                    selectedTimingYear === null
                      ? 'bg-[#B8965A] text-[#1F2229] font-semibold'
                      : 'bg-white/[0.06] text-[#F4EFE6]/75 hover:text-[#F4EFE6]'
                  }`}
                >
                  All
                </button>
                {[2026, 2027, 2028, 2029, 2030].map((yr) => (
                  <button
                    key={yr}
                    type="button"
                    onClick={() => setSelectedTimingYear(yr)}
                    className={`rounded-md px-2.5 py-1 text-xs font-research-mono transition-colors cursor-pointer ${
                      selectedTimingYear === yr
                        ? 'bg-[#B8965A] text-[#1F2229] font-semibold'
                        : 'bg-white/[0.06] text-[#F4EFE6]/75 hover:text-[#F4EFE6]'
                    }`}
                  >
                    {yr}
                  </button>
                ))}
              </div>
            </div>

            {/* Timeline Grid Header */}
            <div className="overflow-x-auto">
              <div className="min-w-[680px] space-y-3">
                <div className="grid grid-cols-12 items-center text-[11px] font-research-mono text-[#F4EFE6]/60 px-1">
                  <div className="col-span-4">Analytical Layer</div>
                  <div className="col-span-8 grid grid-cols-5 text-center">
                    {[2026, 2027, 2028, 2029, 2030].map((yr) => (
                      <span
                        key={yr}
                        className={
                          selectedTimingYear === yr ? 'text-[#B8965A] font-semibold' : ''
                        }
                      >
                        {yr}
                      </span>
                    ))}
                  </div>
                </div>

                {/* 7 Parallel Tracks */}
                <div className="space-y-2.5">
                  {MULTI_YEAR_CONVERGENCE_TRACKS.map((track) => (
                    <div
                      key={track.label}
                      className="grid grid-cols-12 items-center gap-3 rounded-xl border border-white/8 bg-white/[0.025] px-3 py-2.5"
                    >
                      <div className="col-span-4 min-w-0">
                        <p className="font-research-body text-xs font-semibold text-[#F4EFE6] truncate">
                          {track.label}
                        </p>
                        <p className="font-research-mono text-[10px] text-[#F4EFE6]/60 truncate">
                          {track.note}
                        </p>
                      </div>

                      <div className="col-span-8 relative h-6 rounded-md bg-white/[0.05] overflow-hidden">
                        {/* Subtle Year Vertical Grid Lines */}
                        <div className="absolute inset-0 grid grid-cols-5 pointer-events-none">
                          {[2026, 2027, 2028, 2029, 2030].map((yr) => (
                            <div
                              key={yr}
                              className={`border-r border-white/8 last:border-r-0 ${
                                selectedTimingYear === yr ? 'bg-[#B8965A]/12' : ''
                              }`}
                            />
                          ))}
                        </div>

                        {track.segments.map((seg) => {
                          const leftPct = Math.max(
                            0,
                            ((seg.startYear - 2026) / 5) * 100
                          );
                          const widthPct = Math.min(
                            100 - leftPct,
                            ((seg.endYear - seg.startYear) / 5) * 100
                          );
                          const toneCls =
                            seg.tone === 'emerald'
                              ? 'bg-[#2D6A4F] text-[#F4EFE6]'
                              : seg.tone === 'brass'
                              ? 'bg-[#B8965A] text-[#1F2229] font-semibold'
                              : seg.tone === 'terracotta'
                              ? 'bg-[#7A3E36] text-[#F4EFE6]'
                              : seg.tone === 'obsidian'
                              ? 'bg-[#F4EFE6] text-[#1F2229] font-semibold'
                              : 'bg-[#4A453D] text-[#F4EFE6]';

                          return (
                            <div
                              key={`${track.label}-${seg.caption}`}
                              title={seg.caption}
                              style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                              className={`absolute top-1 bottom-1 rounded px-2 flex items-center text-[10px] font-research-mono truncate ${toneCls}`}
                            >
                              <span className="truncate">{seg.caption}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Mandatory Epistemic Caveat */}
            <div className="border-t border-white/10 pt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#F4EFE6]/70">
              <p className="font-research-body">
                <span className="font-semibold text-[#B8965A]">Epistemic Boundary:</span>{' '}
                Conceptual demonstration of overlapping analytical windows, not an actual prediction. Temporal activation indicates when a natal factor becomes analytically highlighted, not deterministic real-world manifestation.
              </p>
              <span className="font-research-mono text-[11px] text-[#F4EFE6]/55 shrink-0">
                Lahiri · 365.2422d/yr
              </span>
            </div>
          </div>

          {/* All 12 Comprehensive Timing Analysis Capabilities */}
          <div className="space-y-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-white/12 pb-3">
              <h3 className="font-research-display text-lg font-semibold text-[#F4EFE6]">
                Comprehensive Timing Analysis Capabilities
              </h3>
              <span className="font-research-mono text-xs text-[#B8965A]">
                12 Timing Dimensions
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {TIMING_CAPABILITIES.map((cap, idx) => (
                <div
                  key={cap.title}
                  className="rounded-2xl border border-white/10 bg-white/[0.035] p-5 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#B8965A]">
                      <Clock className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="font-research-mono text-[11px] text-[#F4EFE6]/55">
                      {`0${idx + 1}`.slice(-2)}
                    </span>
                  </div>
                  <h4 className="font-research-display text-base font-semibold text-[#F4EFE6] leading-snug">
                    {cap.title}
                  </h4>
                  <p className="font-research-body text-xs leading-relaxed text-[#F4EFE6]/75">
                    {cap.description}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Classical Foundations Index (13 items) */}
          <div className="rounded-2xl border border-white/12 bg-white/[0.03] p-5 sm:p-6 space-y-4">
            <button
              type="button"
              onClick={() => setShowTimingFoundations((prev) => !prev)}
              aria-expanded={showTimingFoundations}
              className="w-full flex items-center justify-between gap-4 text-left cursor-pointer"
            >
              <div className="space-y-0.5">
                <p className="font-research-mono text-[11px] uppercase tracking-wider text-[#B8965A]">
                  Classical Astrological Foundations · Timing Methodology
                </p>
                <p className="font-research-display text-base font-semibold text-[#F4EFE6]">
                  13 Underlying Temporal Frameworks &amp; Dasha Architectures
                </p>
              </div>
              <ChevronDown
                className={`h-4 w-4 text-[#B8965A] transition-transform duration-200 ${
                  showTimingFoundations ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            {showTimingFoundations && (
              <div className="pt-2 border-t border-white/10 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-[#F4EFE6]/80">
                {TIMING_CLASSICAL_FOUNDATIONS.map((term, i) => (
                  <React.Fragment key={term}>
                    <span className="font-research-body">{term}</span>
                    {i < TIMING_CLASSICAL_FOUNDATIONS.length - 1 && (
                      <span aria-hidden="true" className="text-[#B8965A]/65">
                        ·
                      </span>
                    )}
                  </React.Fragment>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ================================================================== */}
      {/*  SECTION 12: STANDALONE LIFE DOMAIN INTELLIGENCE (#life-domains)   */}
      {/* ================================================================== */}
      <section
        id="life-domains"
        className="scroll-mt-24 border-t border-[#3D3830]/10 bg-[#F1ECE3] py-16 lg:py-24"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
          <ResearchSectionHeader
            eyebrow="DOMAIN-SPECIFIC ASTROLOGICAL INTELLIGENCE"
            headline="Analyse Every Major Life Domain"
            description="Investigate the combined planetary influences, house responsibilities, supporting configurations, structural constraints and activation periods associated with individual areas of your life through comprehensive domain-specific astrological intelligence."
            primaryCtaLabel="Open Full Domain Matrix"
            primaryCtaTo="/app/intelligence/domains?preview=1"
          />

          {/* Interactive 12-Domain Explorer + Analytical Inspector */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Left Column: All 12 Life Domain Selector */}
            <div className="lg:col-span-5 rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between border-b border-[#3D3830]/10 pb-3">
                <span className="font-research-display text-sm font-semibold text-[#3D3830]">
                  Select a Life Domain
                </span>
                <span className="font-research-mono text-[11px] text-[#8B8275]">
                  12 Domains
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-1.5">
                {LIFE_DOMAINS.map((dom, idx) => {
                  const isActive = dom.id === activeDomain.id;
                  return (
                    <button
                      key={dom.id}
                      type="button"
                      onClick={() => setSelectedDomainId(dom.id)}
                      className={`w-full text-left rounded-xl px-3.5 py-2.5 transition-colors cursor-pointer flex items-center justify-between gap-3 border ${
                        isActive
                          ? 'bg-[#4A453D] text-[#FAF7F2] border-[#4A453D]'
                          : 'bg-[#FAF7F2]/70 text-[#3D3830] border-transparent hover:border-[#3D3830]/15 hover:bg-[#F1ECE3]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className={`font-research-mono text-[10px] ${
                              isActive ? 'text-[#B8965A]' : 'text-[#8B8275]'
                            }`}
                          >
                            {`0${idx + 1}`.slice(-2)}
                          </span>
                          <span className="font-research-body text-xs sm:text-sm font-medium truncate">
                            {dom.title}
                          </span>
                        </div>
                      </div>
                      <span
                        className={`font-research-mono text-[10px] shrink-0 ${
                          isActive ? 'text-[#FAF7F2]/80' : 'text-[#8B8275]'
                        }`}
                      >
                        {dom.subfunctions.length} sub
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right Column: Adjacent Domain Analytical Inspector */}
            <div className="lg:col-span-7 rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] overflow-hidden flex flex-col">
              {/* Top Domain Visual Banner (Grounded Photo or Architectural Header) */}
              {activeDomain.imageUrl && !failedImages[activeDomain.id] ? (
                <div className="relative h-48 sm:h-56 w-full overflow-hidden bg-[#1F2229]">
                  <img
                    src={activeDomain.imageUrl}
                    alt={activeDomain.imageAlt || activeDomain.title}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setFailedImages((prev) => ({ ...prev, [activeDomain.id]: true }))
                    }
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#1F2229]/90 via-[#1F2229]/45 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-end justify-between gap-2 text-[#FAF7F2]">
                    <div className="space-y-1">
                      <p className="font-research-mono text-[11px] uppercase tracking-wider text-[#B8965A]">
                        {activeDomain.houses}
                      </p>
                      <h3 className="font-research-display text-2xl font-semibold">
                        {activeDomain.title}
                      </h3>
                    </div>
                    <span className="font-research-mono text-xs text-[#F4EFE6]/85">
                      {activeDomain.deliverabilityLabel}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="relative bg-gradient-to-br from-[#1F2229] to-[#292D36] p-5 sm:p-6 text-[#F4EFE6]">
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                    <div className="space-y-1">
                      <p className="font-research-mono text-[11px] uppercase tracking-wider text-[#B8965A]">
                        {activeDomain.houses}
                      </p>
                      <h3 className="font-research-display text-2xl font-semibold">
                        {activeDomain.title}
                      </h3>
                    </div>
                    <span className="font-research-mono text-xs text-[#F4EFE6]/80">
                      {activeDomain.deliverabilityLabel}
                    </span>
                  </div>
                </div>
              )}

              {/* Inspector Body */}
              <div className="p-5 sm:p-6 space-y-5 flex-1">
                <p className="font-research-body text-sm leading-relaxed text-[#5C5449]">
                  {activeDomain.summary}
                </p>

                {/* Explicit Health & Vitality Disclaimer */}
                {activeDomain.disclaimer && (
                  <div className="rounded-xl border border-[#7A3E36]/25 bg-[#7A3E36]/6 px-4 py-3 text-xs text-[#7A3E36] flex items-start gap-2.5">
                    <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <span className="font-semibold">Scope Disclaimer:</span>{' '}
                      {activeDomain.disclaimer}
                    </div>
                  </div>
                )}

                {/* Planetary Authority, Divisional Focus & Active Timing Preview */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 border-y border-[#3D3830]/10 py-3.5 text-xs">
                  <div className="space-y-0.5">
                    <p className="text-[11px] text-[#8B8275]">Planetary Authority</p>
                    <p className="font-medium text-[#3D3830]">
                      {activeDomain.planetaryAuthority}
                    </p>
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-[11px] text-[#8B8275]">Divisional Lens</p>
                    <p className="font-medium text-[#3D3830]">
                      {activeDomain.divisionalFocus}
                    </p>
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-[11px] text-[#8B8275]">Active Timing Window</p>
                    <p className="font-research-mono text-[11px] font-medium text-[#2D6A4F]">
                      {activeDomain.timingWindow}
                    </p>
                  </div>
                </div>

                {/* Subfunction Breakdown Matrix (Wealth shows all 6: Income, Retention, Accumulation, Assets, Obligations, Resilience) */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-research-display font-semibold text-[#3D3830]">
                      Subfunction Matrix ({activeDomain.subfunctions.length})
                    </span>
                    <span className="font-research-mono text-[11px] text-[#8B8275]">
                      Supporting vs. Limiting Channels
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {activeDomain.subfunctions.map((sub) => (
                      <div
                        key={sub.name}
                        className="rounded-xl border border-[#3D3830]/12 bg-[#FAF7F2] p-3 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-[#3D3830]">
                            {sub.name}
                          </span>
                          <span
                            className={`font-research-mono text-[10px] font-medium ${
                              sub.status === 'Supported'
                                ? 'text-[#2D6A4F]'
                                : sub.status === 'Effort'
                                ? 'text-[#7A5E21]'
                                : 'text-[#7A3E36]'
                            }`}
                          >
                            {sub.status} · {sub.houses}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#2D6A4F] leading-snug">
                          + {sub.supportNote}
                        </p>
                        <p className="text-[11px] text-[#7A3E36] leading-snug">
                          − {sub.constraintNote}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Real DualChannelComparator for Selected Domain */}
                <DualChannelComparator
                  mode="support_constraint"
                  title={`${activeDomain.title} · Support vs. Constraint Balance`}
                  supportValue={activeDomain.supportCount}
                  supportSummary={activeDomain.supportSummary}
                  constraintValue={activeDomain.constraintCount}
                  constraintSummary={activeDomain.constraintSummary}
                  maxValue={6}
                  prerequisites={
                    fixtureDomainOverlay
                      ? [
                          `Temporal Signal: ${String(
                            (
                              fixtureDomainOverlay.temporalOverlay as {
                                activeSupportSignals?: string[];
                              }
                            )?.activeSupportSignals?.[0] || activeDomain.timingWindow
                          )}`,
                        ]
                      : [activeDomain.timingWindow]
                  }
                />

                {/* Cross-Domain Dependencies */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-[#5C5449]">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="font-semibold text-[#3D3830]">
                      Cross-Domain Dependencies:
                    </span>
                    {activeDomain.crossDomainDependencies.map((dep, idx) => (
                      <React.Fragment key={dep}>
                        <span>{dep}</span>
                        {idx < activeDomain.crossDomainDependencies.length - 1 && (
                          <span aria-hidden="true" className="text-[#8B8275]">
                            ·
                          </span>
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* All 9 Specialised Life Domain Analytics Cards */}
          <div className="space-y-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#3D3830]/10 pb-3">
              <h3 className="font-research-display text-lg font-semibold text-[#3D3830]">
                Specialised Life Domain Analytics
              </h3>
              <span className="font-research-mono text-xs text-[#8B8275]">
                9 Domain Analytical Capabilities
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {DOMAIN_ANALYTICS_CARDS.map((card, idx) => (
                <AnalyticalCard
                  key={card.title}
                  title={card.title}
                  description={card.description}
                  icon={
                    idx % 4 === 0 ? (
                      <Layers className="h-4 w-4" aria-hidden="true" />
                    ) : idx % 4 === 1 ? (
                      <Scale className="h-4 w-4" aria-hidden="true" />
                    ) : idx % 4 === 2 ? (
                      <Network className="h-4 w-4" aria-hidden="true" />
                    ) : idx % 4 === 3 ? (
                      <Activity className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Sparkles className="h-4 w-4" aria-hidden="true" />
                    )
                  }
                  meta={`0${idx + 1}`.slice(-2)}
                />
              ))}
            </div>
          </div>

          <EpistemicNote>
            Domain matrices evaluate traditional house, lord, karaka, and divisional interactions independently across subfunctions rather than collapsing complex areas like Wealth or Relationships into a single verdict.
          </EpistemicNote>
        </div>
      </section>
    </>
  );
};

export default DeliverabilityTimingDomainsSections;
