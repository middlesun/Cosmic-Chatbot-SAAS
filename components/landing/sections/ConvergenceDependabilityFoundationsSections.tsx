import React, { useMemo, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  ChevronDown,
  Compass,
  GitBranch,
  Layers,
  Scale,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import {
  AnalyticalCard,
  EpistemicNote,
  ObservatoryBannerShell,
  ResearchSectionHeader,
} from '../ResearchPrimitives';
import DiscreteHeatMatrix, {
  type HeatMatrixCell,
} from '../../app/intelligence/DiscreteHeatMatrix';
import AnalyticalDataGrid, {
  type AnalyticalGridColumn,
} from '../../app/intelligence/AnalyticalDataGrid';
import {
  getPreviewSlice,
  PREVIEW_INTELLIGENCE_PROFILES,
} from '../../app/intelligence/intelligencePreviewFixture';

/* -------------------------------------------------------------------------- */
/*  SECTION 13 DATA: ANALYTICAL CONVERGENCE                                  */
/* -------------------------------------------------------------------------- */

type ReconciliationMode = 'Coexists' | 'Qualifies' | 'Constrains' | 'Modifies';

interface ConvergenceMechanismSpec {
  key: string;
  label: string;
  independentSignals: Array<{ source: string; finding: string }>;
  repeatedMechanisms: Array<{ sharedRoot: string; echoes: string }>;
  reconciliationMode: ReconciliationMode;
  reconciliationNote: string;
  cells: Record<
    'parashari' | 'divisional' | 'kp' | 'jaimini' | 'ashtakavarga',
    {
      value: number;
      display: string;
      polarity: 'support' | 'constraint' | 'neutral' | 'structural';
      tooltip: string;
    }
  >;
}

const CONVERGENCE_MECHANISMS: ConvergenceMechanismSpec[] = [
  {
    key: 'career_mercury',
    label: 'Career & Vocation (10L Mercury)',
    independentSignals: [
      {
        source: 'KP Sub-Lord & Placidus Cusp',
        finding: 'Mercury shifts to H11 Gains cusp with Jupiter Star-Lord backing.',
      },
      {
        source: 'Ashtakavarga & Bhavabala',
        finding: 'H10 Gemini records 518v Bhavabala and 33 SAV bindus (>28 threshold).',
      },
    ],
    repeatedMechanisms: [
      {
        sharedRoot: '10th-Lord Mercury Identity Link',
        echoes:
          'Lagnesh = 10L in D1, D10 Virgo placement, and Mercury Bhava tally derive from the same natal Mercury longitude — grouped once rather than triple-counted.',
      },
    ],
    reconciliationMode: 'Qualifies',
    reconciliationNote:
      'D1 Whole-Sign H12 placement qualifies how 10th-house capacity expresses: strategic advisory and behind-the-scenes synthesis rather than loud public politics.',
    cells: {
      parashari: {
        value: 0.76,
        display: 'H12 · 1.06×',
        polarity: 'structural',
        tooltip: 'Parashari D1: 1L/10L Mercury uncombust in H12 Leo (Friendly)',
      },
      divisional: {
        value: 0.88,
        display: 'D10 Own',
        polarity: 'support',
        tooltip: 'Divisional D10: Mercury in Virgo (Swakshetra)',
      },
      kp: {
        value: 0.84,
        display: 'H11 Link',
        polarity: 'support',
        tooltip: 'KP Placidus: Mercury shifts to H11 network gains cusp',
      },
      jaimini: {
        value: 0.72,
        display: 'AK/AmK',
        polarity: 'structural',
        tooltip: 'Jaimini Karaka alignment reinforces intellectual counsel',
      },
      ashtakavarga: {
        value: 0.9,
        display: '33 SAV',
        polarity: 'support',
        tooltip: 'Ashtakavarga: 33 bindus in 10th house Gemini',
      },
    },
  },
  {
    key: 'advisory_jupiter',
    label: 'Advisory Authority (H1 Jupiter)',
    independentSignals: [
      {
        source: 'D9 Navamsa Exaltation',
        finding: 'Jupiter elevates from D1 Virgo enemy sign into D9 Cancer Exaltation.',
      },
      {
        source: 'D1 Digbala & Gajakesari',
        finding: 'Angular 1st-house placement grants directional strength alongside Moon.',
      },
    ],
    repeatedMechanisms: [
      {
        sharedRoot: 'D1 Virgo Sign Dignity & Dispositor',
        echoes:
          'D1 Virgo Enemy dignity and Mercury-dispositor sensitivity originate from one D1 coordinate and are logged as a single qualifying constraint.',
      },
    ],
    reconciliationMode: 'Modifies',
    reconciliationNote:
      'D9 Exaltation and H1 Digbala modify initial D1 analytical critique into enduring ethical conviction over time.',
    cells: {
      parashari: {
        value: 0.54,
        display: 'Enm · Dig',
        polarity: 'neutral',
        tooltip: 'Parashari D1: Virgo Enemy sign offset by H1 Digbala',
      },
      divisional: {
        value: 0.96,
        display: 'D9 Exl',
        polarity: 'support',
        tooltip: 'Divisional D9: Exalted in Cancer (Vimshopaka 83%)',
      },
      kp: {
        value: 0.8,
        display: 'H10 Star',
        polarity: 'support',
        tooltip: 'KP: Star-Lord link onto 10th cusp',
      },
      jaimini: {
        value: 0.82,
        display: 'Gaja-K',
        polarity: 'support',
        tooltip: 'Jaimini/Parashari Kendra union with Moon in Lagna',
      },
      ashtakavarga: {
        value: 0.86,
        display: '32 SAV',
        polarity: 'support',
        tooltip: 'Ashtakavarga: 32 bindus in Virgo Lagna',
      },
    },
  },
  {
    key: 'partnership_h7',
    label: 'Partnership Integrity (H7 / D9)',
    independentSignals: [
      {
        source: 'D9 Venus & Jupiter Backing',
        finding: 'Venus holds Swakshetra Libra in D9 while 7L Jupiter is D9 Exalted.',
      },
      {
        source: 'Saturn 3rd Aspect Constraint',
        finding: 'Independent Capricorn H5 Saturn casts 3rd Drishti onto Pisces H7.',
      },
    ],
    repeatedMechanisms: [
      {
        sharedRoot: '7th-Lordship & D1 Lagna Position',
        echoes:
          'Jupiter governing both H4 and H7 from Lagna shares one underlying rulership anchor.',
      },
    ],
    reconciliationMode: 'Coexists',
    reconciliationNote:
      'Inner D9 harmony and outer D1 pacing coexist cleanly without subtracting one from the other — indicating high commitment standards.',
    cells: {
      parashari: {
        value: 0.48,
        display: 'Sat 3rd',
        polarity: 'constraint',
        tooltip: 'Parashari D1: Saturn 3rd Drishti pacing onto H7 Pisces',
      },
      divisional: {
        value: 0.92,
        display: 'D9 Own/Exl',
        polarity: 'support',
        tooltip: 'Divisional D9: Venus Swakshetra + Jupiter Exalted',
      },
      kp: {
        value: 0.74,
        display: 'Jup Sub',
        polarity: 'structural',
        tooltip: 'KP H7 Cusp: Jupiter Sub-Lord under Saturn Star',
      },
      jaimini: {
        value: 0.68,
        display: 'DK Link',
        polarity: 'neutral',
        tooltip: 'Jaimini Darakaraka harmonic review',
      },
      ashtakavarga: {
        value: 0.62,
        display: '28 SAV',
        polarity: 'neutral',
        tooltip: 'Ashtakavarga: Exact 28-bindu baseline in H7 Pisces',
      },
    },
  },
  {
    key: 'mastery_saturn',
    label: 'Mastery Anchor (H5 Saturn)',
    independentSignals: [
      {
        source: 'Shadbala 1.24× + Own Sign',
        finding: 'Saturn sits Swakshetra in Capricorn H5 with 544v Bhavabala.',
      },
      {
        source: 'Ashtakavarga 34 SAV Peak',
        finding: 'Capricorn holds the highest Sarvashtakavarga point concentration (34).',
      },
    ],
    repeatedMechanisms: [
      {
        sharedRoot: 'H5 Capricorn Occupancy',
        echoes:
          '5L in H5, Sthana Bala, and H5 Bhavabala reflect the same Capricorn anchor; counted once under foundational capacity.',
      },
    ],
    reconciliationMode: 'Constrains',
    reconciliationNote:
      'Retrograde cadence and 7th Drishti onto H11 constrain impulsive shortcuts while strengthening long-horizon execution.',
    cells: {
      parashari: {
        value: 0.92,
        display: 'Own · 1.24×',
        polarity: 'support',
        tooltip: 'Parashari D1: Swakshetra H5 Saturn (544v)',
      },
      divisional: {
        value: 0.78,
        display: 'D9 Fri',
        polarity: 'support',
        tooltip: 'Divisional D9: Friendly placement in Taurus',
      },
      kp: {
        value: 0.85,
        display: 'H5 Anchor',
        polarity: 'support',
        tooltip: 'KP: Strong 5th-cusp Sub-Lord authority',
      },
      jaimini: {
        value: 0.8,
        display: 'Sthira',
        polarity: 'support',
        tooltip: 'Jaimini stability across fixed/earth signs',
      },
      ashtakavarga: {
        value: 0.95,
        display: '34 SAV',
        polarity: 'support',
        tooltip: 'Ashtakavarga: Chart-peak 34 SAV in Capricorn',
      },
    },
  },
  {
    key: 'base_rahu',
    label: 'Home & Relocation (H4 Rahu)',
    independentSignals: [
      {
        source: 'Nodal Occupancy + Mars 8th',
        finding: 'Rahu occupies H4 Sagittarius while Mars casts 8th Drishti.',
      },
      {
        source: '4L Jupiter Protection',
        finding: '4th-Lord Jupiter in Lagna Kendra preserves underlying domestic resilience.',
      },
    ],
    repeatedMechanisms: [
      {
        sharedRoot: 'Sagittarius H4 Axis',
        echoes:
          'Mean vs. True node convention leaves Rahu firmly in Sagittarius H4 across frames.',
      },
    ],
    reconciliationMode: 'Coexists',
    reconciliationNote:
      'Cross-cultural or modular living shifts coexist with solid long-term residential protection.',
    cells: {
      parashari: {
        value: 0.42,
        display: 'Rahu H4',
        polarity: 'constraint',
        tooltip: 'Parashari D1: Rahu in H4 + Mars 8th Drishti',
      },
      divisional: {
        value: 0.74,
        display: 'D4 Prot',
        polarity: 'support',
        tooltip: 'Divisional support via 4L Jupiter D9 Exaltation',
      },
      kp: {
        value: 0.64,
        display: 'Rahu/Ket',
        polarity: 'neutral',
        tooltip: 'KP H4 Sub-Lord Rahu',
      },
      jaimini: {
        value: 0.58,
        display: 'Chara',
        polarity: 'neutral',
        tooltip: 'Jaimini mobility indication',
      },
      ashtakavarga: {
        value: 0.46,
        display: '25 SAV',
        polarity: 'constraint',
        tooltip: 'Ashtakavarga: 25 bindus in Sagittarius H4',
      },
    },
  },
];

const CONVERGENCE_CAPABILITIES: Array<{ title: string; description: string }> = [
  {
    title: 'Multi-Method Astrological Analysis',
    description:
      'Evaluate Parashari, Divisional, KP Stellar, Jaimini, and Ashtakavarga layers side by side within one disciplined workspace.',
  },
  {
    title: 'Astrological Convergence & Contradiction Analysis',
    description:
      'Surface exactly where distinct calculation methods reinforce one another and where they point in opposing directions.',
  },
  {
    title: 'Independent Evidence Assessment',
    description:
      'Separate genuinely independent astrological confirmations from repeated restatements of the same underlying placement.',
  },
  {
    title: 'Contextual Evidence Authority',
    description:
      'Weight findings according to house frame fit, divisional relevance, and birth-time dependability rather than fixed checklists.',
  },
  {
    title: 'Competing Indication Reconciliation',
    description:
      'Distinguish whether opposing signals coexist, qualify, constrain, or modify one another without flattening nuance.',
  },
  {
    title: 'Cross-Divisional Convergence',
    description:
      'Verify whether D1 Rashi promise aligns with harmonic reinforcement or divergence in D9 Navamsa and D10 Dashamsa.',
  },
  {
    title: 'Astrological Reasoning & Evidence Traceability',
    description:
      'Inspect every supporting condition, contradictory pole, and reconciliation mechanism behind any analytical conclusion.',
  },
  {
    title: 'Analytical Refinement',
    description:
      'Narrow down interpretive hypotheses systematically as independent chart layers clarify conditional factors.',
  },
];

/* -------------------------------------------------------------------------- */
/*  SECTION 14 DATA: CHART DEPENDABILITY & SENSITIVITY                        */
/* -------------------------------------------------------------------------- */

type TimeUncertaintyWindow = '0m' | '5m' | '15m';

interface SensitivityRow {
  id: string;
  finding: string;
  layer: string;
  margin: string;
  statusByWindow: Record<TimeUncertaintyWindow, 'Robust Core' | 'Conditional' | 'Boundary-Sensitive'>;
  noteByWindow: Record<TimeUncertaintyWindow, string>;
}

const SENSITIVITY_ROWS: SensitivityRow[] = [
  {
    id: 'sen-asc',
    finding: 'Virgo Ascendant (14°19′)',
    layer: 'D1 Lagna',
    margin: '14.3° from edge',
    statusByWindow: {
      '0m': 'Robust Core',
      '5m': 'Robust Core',
      '15m': 'Robust Core',
    },
    noteByWindow: {
      '0m': 'Centered mid-sign; ~55 min buffer to sign shift.',
      '5m': 'Shifts ±1.2° within Virgo; sign and lordship unchanged.',
      '15m': 'Shifts ±3.7° within Virgo; D1 Lagna remains invariant.',
    },
  },
  {
    id: 'sen-moon',
    finding: 'Moon Hasta Pada 3 (18°24′)',
    layer: 'Nakshatra & Vimshottari',
    margin: '5.07° Nakshatra',
    statusByWindow: {
      '0m': 'Robust Core',
      '5m': 'Robust Core',
      '15m': 'Robust Core',
    },
    noteByWindow: {
      '0m': 'Moon moves ~0.55°/hr; Hasta Pada 3 anchor verified.',
      '5m': 'Mahadasha balance shifts by < 10 days.',
      '15m': 'Vimshottari Mahadasha and Antardasha stack stays stable.',
    },
  },
  {
    id: 'sen-gaja',
    finding: 'Gajakesari Lagna Union & Saturn H5',
    layer: 'Natal Configuration',
    margin: 'Sign-level invariant',
    statusByWindow: {
      '0m': 'Robust Core',
      '5m': 'Robust Core',
      '15m': 'Robust Core',
    },
    noteByWindow: {
      '0m': '1.24× BPHS Saturn Swakshetra + Moon–Jupiter union verified.',
      '5m': 'All house-sign associations remain unchanged.',
      '15m': 'Core Yoga and house strength structure holds cleanly.',
    },
  },
  {
    id: 'sen-d9',
    finding: 'D9 Navamsa Taurus Lagna (14°19′)',
    layer: 'D9 Divisional Ascendant',
    margin: '0.9° to next Navamsa',
    statusByWindow: {
      '0m': 'Robust Core',
      '5m': 'Conditional',
      '15m': 'Boundary-Sensitive',
    },
    noteByWindow: {
      '0m': 'Locked in Taurus Navamsa at nominal birth minute.',
      '5m': 'Remains near Taurus/Gemini Navamsa border (±1.25°).',
      '15m': 'Can cross Navamsa Lagna edge; check D9 planet positions separately.',
    },
  },
  {
    id: 'sen-kp',
    finding: 'KP H10/H11 Sub-Lord (Mercury / Jupiter)',
    layer: 'KP Placidus Cusps',
    margin: '±1.1° Sub-Lord arc',
    statusByWindow: {
      '0m': 'Robust Core',
      '5m': 'Conditional',
      '15m': 'Boundary-Sensitive',
    },
    noteByWindow: {
      '0m': 'KP H10 Sub-Lord Jupiter and H11 Mercury verified.',
      '5m': 'H10 cusp approaches adjacent Sub-Lord transition.',
      '15m': 'Cuspal Sub-Lords require rectified birth time within ±3 min.',
    },
  },
  {
    id: 'sen-sun',
    finding: 'Sun 27°54′ Ashlesha Boundary',
    layer: 'Sign / Gandanta Edge',
    margin: '2.1° from Leo',
    statusByWindow: {
      '0m': 'Conditional',
      '5m': 'Conditional',
      '15m': 'Conditional',
    },
    noteByWindow: {
      '0m': 'Slow solar motion holds sign, but Gandanta proximity flagged.',
      '5m': 'Sign invariant; BPHS 6.5R vs Modern 5.0R threshold noted.',
      '15m': 'Watchpoint stems from degree edge rather than birth-minute drift.',
    },
  },
  {
    id: 'sen-d60',
    finding: 'D60 Shashtiamsa Ascendant',
    layer: 'Micro-Divisional (D60)',
    margin: '0.5° arc width',
    statusByWindow: {
      '0m': 'Conditional',
      '5m': 'Boundary-Sensitive',
      '15m': 'Boundary-Sensitive',
    },
    noteByWindow: {
      '0m': 'Sensitive to ±2 min clock rounding; use for verified timestamps only.',
      '5m': 'Crosses multiple Shashtiamsa divisions inside ±5 min.',
      '15m': 'Excluded from core conclusions under ±15 min uncertainty.',
    },
  },
];

const RELIABILITY_DIMENSIONS: Array<{
  dimension: string;
  state: string;
  description: string;
}> = [
  {
    dimension: 'Computational Integrity',
    state: 'Verified Local + Canonical',
    description:
      'Every planetary longitude, Shadbala, Bhavabala, Ashtakavarga, and cusp metric completes without missing pipeline checks.',
  },
  {
    dimension: 'Input Stability',
    state: 'Timezone & Coordinates Locked',
    description:
      'Tracks sensitivity to birth-time precision, seconds rounding, and geographic coordinate rounding.',
  },
  {
    dimension: 'Boundary Stability',
    state: 'Cusp & Sandhi Guarded',
    description:
      'Flags placements near sign junctions, Gandanta degrees, Nakshatra padas, and divisional borders.',
  },
  {
    dimension: 'Methodological Stability',
    state: 'Frame Isolation Enforced',
    description:
      'Separates Whole-Sign, Sripati, KP Placidus, and Mean vs. True Node differences explicitly.',
  },
  {
    dimension: 'Dependency Integrity',
    state: 'Traceable Lineage',
    description:
      'Verifies upstream ephemeris, local Shadbala, and divisional tables feeding each derived finding.',
  },
  {
    dimension: 'Source Agreement',
    state: 'Cross-Checked',
    description:
      'Distinguishes shared multi-tradition consensus from methodology-specific interpretations.',
  },
];

const DEPENDABILITY_CAPABILITIES: Array<{ title: string; description: string }> = [
  {
    title: 'Astrological Evidence & Dependability Analysis',
    description:
      'Audit whether each finding rests on solid foundational telemetry or narrow boundary assumptions.',
  },
  {
    title: 'Birth Chart Sensitivity Analysis',
    description:
      'Test how D1, D9, D10, and KP outcomes behave under realistic ±5 min or ±15 min birth-time uncertainty.',
  },
  {
    title: 'Planetary Boundary Sensitivity',
    description:
      'Detect planets positioned close to Rashi Sandhi, Gandanta zones, or house-cusp transitions.',
  },
  {
    title: 'Robust Natal Core Identification',
    description:
      'Isolate enduring conclusions that remain invariant across minor clock and convention shifts.',
  },
  {
    title: 'Methodological Sensitivity Analysis',
    description:
      'Inspect exactly which insights alter when switching house frames, node modes, or strength floors.',
  },
  {
    title: 'Computational Evidence Traceability',
    description:
      'Trace every analytical statement back to verifiable astronomical longitudes and classical formulas.',
  },
  {
    title: 'Dependency Integrity Analysis',
    description:
      'Confirm that downstream domain or timing readings never silently proceed on incomplete upstream inputs.',
  },
  {
    title: 'Analytical Coverage Assessment',
    description:
      'Measure chart readiness across divisional coverage, KP cusp availability, and local strength verification.',
  },
  {
    title: 'Comparative Scenario Analysis',
    description:
      'Compare strict conservative interpretations against broader threshold assumptions side by side.',
  },
  {
    title: 'Evidence Reliability & Stability',
    description:
      'Separate structural stability under input/method variance from claims of empirical predictive certainty.',
  },
];

/* -------------------------------------------------------------------------- */
/*  SECTION 15 DATA: CLASSICAL FOUNDATIONS (ALL 8 GROUPS, 88 PARAMETERS)      */
/* -------------------------------------------------------------------------- */

interface ClassicalFoundationGroup {
  id: string;
  index: string;
  title: string;
  subtitle: string;
  items: string[];
}

const CLASSICAL_FOUNDATION_GROUPS: ClassicalFoundationGroup[] = [
  {
    id: 'planetary-conditions',
    index: '01',
    title: 'Planetary Conditions & Strength',
    subtitle: 'Six-fold strength, operating states, combustion, retrogression & dignities',
    items: [
      'Shadbala',
      'Sthana Bala',
      'Dig Bala',
      'Kala Bala',
      'Cheshta Bala',
      'Naisargika Bala',
      'Drik Bala',
      'Ishta and Kashta Phala',
      'Planetary dignities',
      'Exaltation and debilitation',
      'Moolatrikona',
      'Own-sign placements',
      'Planetary Avasthas',
      'Combustion',
      'Retrogression',
      'Planetary war',
    ],
  },
  {
    id: 'stellar-degree',
    index: '02',
    title: 'Stellar & Degree Intelligence',
    subtitle: 'Lunar mansions, padas, Gandanta borders & KP stellar sub-lords',
    items: [
      '27 Nakshatras',
      '108 Nakshatra padas',
      'Nakshatra lordships',
      'Planetary degrees and longitudes',
      'Stellar dependencies',
      'Degree-sensitive configurations',
      'Gandanta boundaries',
      'Sign and Nakshatra boundary sensitivity',
      'KP stellar and sub-lord relationships',
    ],
  },
  {
    id: 'house-intelligence',
    index: '03',
    title: 'House Intelligence',
    subtitle: 'Bhavabala, lordships, frame-isolated cusps & house interconnections',
    items: [
      'Bhavabala',
      'House lordships',
      'House occupancy',
      'Planetary aspects on houses',
      'Kendra and Trikona relationships',
      'Bhava Chalit',
      'House cusps',
      'KP cuspal analysis',
      'Functional planetary responsibilities',
      'House interconnections',
    ],
  },
  {
    id: 'divisional-intelligence',
    index: '04',
    title: 'Divisional Intelligence',
    subtitle: 'Shodashvarga harmonic charts, Vargottama & Vimshopaka dignity',
    items: [
      'Rashi — D1',
      'Hora — D2',
      'Drekkana — D3',
      'Chaturthamsa — D4',
      'Saptamsa — D7',
      'Navamsa — D9',
      'Dasamsa — D10',
      'Dwadasamsa — D12',
      'Other supported Vargas',
      'Shashtiamsa — D60',
      'Vargottama',
      'Vimshopaka Bala',
      'Cross-divisional reinforcement',
      'Divisional contradictions',
      'Divisional boundary sensitivity',
    ],
  },
  {
    id: 'ashtakavarga-intelligence',
    index: '05',
    title: 'Ashtakavarga Intelligence',
    subtitle: 'Bindu matrices, Bhinna/Sarvashtakavarga & transit filters',
    items: [
      'Bhinna Ashtakavarga',
      'Sarvashtakavarga',
      'Prastara Ashtakavarga',
      'Planetary and sign-specific Bindus',
      'Ashtakavarga reductions where supported',
      'Ashtakavarga-based transit analysis',
    ],
  },
  {
    id: 'relational-configuration',
    index: '06',
    title: 'Relational & Configuration Intelligence',
    subtitle: 'Aspects, friendships, dispositor networks, Yogas, Doshas & Neecha Bhanga',
    items: [
      'Graha Drishti',
      'Planetary conjunctions',
      'Graha Maitri',
      'Natural, temporary and compound relationships',
      'Dispositor chains',
      'Mutual exchanges',
      'Parivartana',
      'Yoga qualification',
      'Yoga potency and purity',
      'Dosha qualification and severity',
      'Neecha Bhanga',
      'Configuration reinforcement',
      'Modification and cancellation mechanisms',
    ],
  },
  {
    id: 'methodological-intelligence',
    index: '07',
    title: 'Methodological Intelligence',
    subtitle: 'Cross-tradition Jyotish synthesis without conflating distinct rules',
    items: [
      'Parashari astrology',
      'Nakshatra-based analysis',
      'Divisional chart analysis',
      'KP astrology',
      'Jaimini astrology',
      'Chara Karakas',
      'Relevant Nadi-based analytical approaches',
      'Multi-method analytical comparisons',
    ],
  },
  {
    id: 'temporal-intelligence',
    index: '08',
    title: 'Temporal Intelligence',
    subtitle: 'Multi-tier planetary periods, sky transits & temporal convergence windows',
    items: [
      'Vimshottari Dasha',
      'Multi-level planetary periods',
      'Additional supported Dasha systems',
      'Planetary transits',
      'Natal–transit relationships',
      'Nakshatra-based timing',
      'Ashtakavarga-based timing',
      'Yoga and Dosha activation',
      'Temporal convergence',
      'Activation windows',
      'Astrological life phases',
    ],
  },
];

/* -------------------------------------------------------------------------- */
/*  COMPONENT                                                                 */
/* -------------------------------------------------------------------------- */

export const ConvergenceDependabilityFoundationsSections: React.FC = () => {
  const previewProfile = PREVIEW_INTELLIGENCE_PROFILES[0];
  const targetDateIso = '2026-12-02';

  const conflictsSlice = useMemo(
    () => getPreviewSlice(previewProfile, 'conflicts', 'whole_sign', targetDateIso),
    [previewProfile]
  );
  const dependabilitySlice = useMemo(
    () => getPreviewSlice(previewProfile, 'dependability', 'whole_sign', targetDateIso),
    [previewProfile]
  );
  const vargasSlice = useMemo(
    () => getPreviewSlice(previewProfile, 'vargas', 'whole_sign', targetDateIso),
    [previewProfile]
  );
  const ascendantSlice = useMemo(
    () => getPreviewSlice(previewProfile, 'ascendant', 'whole_sign', targetDateIso),
    [previewProfile]
  );

  /* --- Section 13 State: Convergence Matrix & Evidence Trace --- */
  const [selectedMechanismKey, setSelectedMechanismKey] = useState<string>('career_mercury');
  const [reconciliationFilter, setReconciliationFilter] = useState<'All' | ReconciliationMode>('All');

  const activeMechanism = useMemo(
    () =>
      CONVERGENCE_MECHANISMS.find((m) => m.key === selectedMechanismKey) ||
      CONVERGENCE_MECHANISMS[0],
    [selectedMechanismKey]
  );

  const matrixHeaders = useMemo(
    () => ({
      rows: CONVERGENCE_MECHANISMS.map((m) => ({ key: m.key, label: m.label })),
      cols: [
        { key: 'parashari', label: 'Parashari D1' },
        { key: 'divisional', label: 'D9 / D10' },
        { key: 'kp', label: 'KP Sub-Lord' },
        { key: 'jaimini', label: 'Jaimini' },
        { key: 'ashtakavarga', label: 'Ashtakavarga' },
      ],
    }),
    []
  );

  const matrixCells: HeatMatrixCell[] = useMemo(() => {
    const out: HeatMatrixCell[] = [];
    for (const mech of CONVERGENCE_MECHANISMS) {
      const entries = Object.entries(mech.cells) as Array<
        [keyof ConvergenceMechanismSpec['cells'], ConvergenceMechanismSpec['cells']['parashari']]
      >;
      for (const [colKey, cellSpec] of entries) {
        out.push({
          rowKey: mech.key,
          colKey,
          value: cellSpec.value,
          displayValue: cellSpec.display,
          polarity: cellSpec.polarity,
          tooltip: cellSpec.tooltip,
        });
      }
    }
    return out;
  }, []);

  const visibleCirRecords = useMemo(() => {
    const rawCirs = (
      conflictsSlice.data as { cirRecords?: Array<Record<string, unknown>> }
    )?.cirRecords;
    const rawRecs = (
      conflictsSlice.data as { reconciliationRecords?: Array<Record<string, unknown>> }
    )?.reconciliationRecords;

    const list = Array.isArray(rawCirs) ? rawCirs : [];
    const recs = Array.isArray(rawRecs) ? rawRecs : [];

    const mapped = list.map((cir, idx) => {
      const cirId = String(cir.cirId || idx);
      const rec = recs.find((r) => String(r.conflictRef) === cirId);
      const mode: ReconciliationMode =
        cirId === 'CIR-01'
          ? 'Modifies'
          : cirId === 'CIR-02'
          ? 'Qualifies'
          : 'Coexists';
      return {
        cirId,
        proposition: String(cir.proposition || ''),
        poleA: String(cir.poleA || ''),
        poleB: String(cir.poleB || ''),
        significance: String(cir.materialSignificance || ''),
        mode,
        reconciliationName: rec
          ? String(rec.mechanismName || '')
          : 'Dual-Frame Isolation Preserved',
        reconciliationRationale: rec
          ? String(rec.rationale || '')
          : 'Whole-Sign and KP Placidus frames are preserved side by side without collapsing.',
      };
    });

    if (reconciliationFilter === 'All') return mapped;
    const filtered = mapped.filter((item) => item.mode === reconciliationFilter);
    return filtered.length > 0 ? filtered : mapped;
  }, [conflictsSlice, reconciliationFilter]);

  const deduplicatedClusterCount = useMemo(() => {
    const clusters = (
      conflictsSlice.data as {
        conflictClusters?: Array<{ deduplicatedEvidenceCount?: number }>;
      }
    )?.conflictClusters;
    return clusters?.[0]?.deduplicatedEvidenceCount ?? 4;
  }, [conflictsSlice]);

  const vargaSupportedCount = useMemo(() => {
    const count = (vargasSlice.data as { supportedCount?: number })?.supportedCount;
    return typeof count === 'number' ? count : 3;
  }, [vargasSlice]);

  /* --- Section 14 State: Birth-Time & Boundary Sensitivity --- */
  const [uncertaintyWindow, setUncertaintyWindow] = useState<TimeUncertaintyWindow>('5m');

  const sensitivityCounts = useMemo(() => {
    let robust = 0;
    let conditional = 0;
    let sensitive = 0;
    for (const row of SENSITIVITY_ROWS) {
      const s = row.statusByWindow[uncertaintyWindow];
      if (s === 'Robust Core') robust += 1;
      else if (s === 'Conditional') conditional += 1;
      else sensitive += 1;
    }
    return { robust, conditional, sensitive };
  }, [uncertaintyWindow]);

  const ascMarginText = useMemo(() => {
    const profile = (
      dependabilitySlice.data as {
        birthDataIntegrityProfile?: { ascendantMarginDeg?: number };
      }
    )?.birthDataIntegrityProfile;
    const deg = profile?.ascendantMarginDeg;
    const ascSign =
      (ascendantSlice.data as { ascendantSign?: string })?.ascendantSign || 'Virgo';
    return `${ascSign} · ${typeof deg === 'number' ? deg.toFixed(2) : '14.32'}° margin`;
  }, [dependabilitySlice, ascendantSlice]);

  const sensitivityColumns: AnalyticalGridColumn<SensitivityRow>[] = useMemo(
    () => [
      {
        key: 'finding',
        label: 'Astrological Finding',
        sticky: true,
        sortValue: (r) => r.finding,
        render: (r) => (
          <div className="space-y-0.5">
            <p className="font-medium text-[#3D3830]">{r.finding}</p>
            <p className="font-research-mono text-[10px] text-[#8B8275]">{r.layer}</p>
          </div>
        ),
      },
      {
        key: 'margin',
        label: 'Edge Margin',
        numeric: true,
        sortValue: (r) => r.margin,
        render: (r) => (
          <span className="font-research-mono text-xs text-[#5C5449]">{r.margin}</span>
        ),
      },
      {
        key: 'status',
        label: 'Stability Classification',
        sortValue: (r) => r.statusByWindow[uncertaintyWindow],
        render: (r) => {
          const st = r.statusByWindow[uncertaintyWindow];
          const cls =
            st === 'Robust Core'
              ? 'text-[#2D6A4F] font-semibold'
              : st === 'Conditional'
              ? 'text-[#7A5E21] font-semibold'
              : 'text-[#7A3E36] font-semibold';
          return <span className={`font-research-mono text-xs ${cls}`}>{st}</span>;
        },
      },
      {
        key: 'note',
        label: 'Sensitivity Behavior',
        render: (r) => (
          <span className="text-xs text-[#5C5449] leading-snug">
            {r.noteByWindow[uncertaintyWindow]}
          </span>
        ),
      },
    ],
    [uncertaintyWindow]
  );

  /* --- Section 15 State: Expandable Classical Foundations (First 2 Open) --- */
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    'planetary-conditions': true,
    'stellar-degree': true,
  });

  const allExpanded = useMemo(
    () => CLASSICAL_FOUNDATION_GROUPS.every((g) => Boolean(openGroups[g.id])),
    [openGroups]
  );

  const toggleGroup = (id: string) => {
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleAllGroups = () => {
    if (allExpanded) {
      setOpenGroups({});
    } else {
      const next: Record<string, boolean> = {};
      for (const g of CLASSICAL_FOUNDATION_GROUPS) {
        next[g.id] = true;
      }
      setOpenGroups(next);
    }
  };

  return (
    <>
      {/* ================================================================== */}
      {/*  SECTION 13: ANALYTICAL CONVERGENCE (#analytical-convergence)       */}
      {/* ================================================================== */}
      <section
        id="analytical-convergence"
        className="scroll-mt-24 border-t border-[#3D3830]/10 bg-[#FAF7F2] py-16 lg:py-24"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
          <ResearchSectionHeader
            eyebrow="MULTI-DIMENSIONAL ASTROLOGICAL REASONING"
            headline="Reconcile Competing Astrological Indications"
            description="Investigate where different astrological observations, methodologies and analytical findings agree, contradict or independently reinforce one another. Go beyond isolated interpretations and understand the relationships between the underlying astrological evidence."
            primaryCtaLabel="Inspect Convergence Workspace"
            primaryCtaTo="/app/intelligence/evidence/convergence?preview=1"
          />

          <ObservatoryBannerShell className="p-5 sm:p-7 lg:p-8 space-y-6">
            {/* Epistemic Guardrail Header */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-[#3D3830]/10 pb-4">
              <div className="space-y-1">
                <p className="font-research-mono text-[11px] uppercase tracking-[0.12em] text-[#8B7355]">
                  Cross-Method Evidence Matrix · Double-Counting Guard Active
                </p>
                <p className="font-research-body text-sm font-medium text-[#3D3830]">
                  Agreement between multiple astrological observations is not presented as automatic proof of predictive accuracy.
                </p>
              </div>
              <div className="font-research-mono text-[11px] text-[#5C5449] flex flex-wrap items-center gap-x-2 gap-y-1 shrink-0">
                <span>{vargaSupportedCount} Active Vargas</span>
                <span aria-hidden="true">·</span>
                <span>{deduplicatedClusterCount} Deduplicated Evidence Clusters</span>
              </div>
            </div>

            {/* Split Matrix + Reasoning Trace */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left: Real DiscreteHeatMatrix across 5 methodologies */}
              <div className="lg:col-span-7 space-y-4">
                <DiscreteHeatMatrix
                  title="Methodological Convergence & Contradiction Matrix"
                  subtitle="Click any cell or mechanism row to inspect independent vs. repeated evidence"
                  cornerLabel="Mechanism"
                  rowHeaders={matrixHeaders.rows}
                  colHeaders={matrixHeaders.cols}
                  cells={matrixCells}
                  onCellClick={(cell) => setSelectedMechanismKey(cell.rowKey)}
                />

                {/* Mechanism Quick Selector Strip */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {CONVERGENCE_MECHANISMS.map((m) => {
                    const active = m.key === activeMechanism.key;
                    return (
                      <button
                        key={m.key}
                        type="button"
                        onClick={() => setSelectedMechanismKey(m.key)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer border whitespace-nowrap shrink-0 ${
                          active
                            ? 'bg-[#4A453D] text-[#FAF7F2] border-[#4A453D]'
                            : 'bg-[#FDFBF7] text-[#5C5449] border-[#3D3830]/12 hover:border-[#3D3830]/30 hover:text-[#3D3830]'
                        }`}
                      >
                        {m.label.split(' (')[0]}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right: Reasoning & Evidence Trace Panel */}
              <div className="lg:col-span-5 rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 space-y-5">
                <div className="flex items-start justify-between gap-3 border-b border-[#3D3830]/10 pb-3">
                  <div>
                    <p className="font-research-mono text-[10px] uppercase tracking-wider text-[#8B7355]">
                      Reasoning &amp; Evidence Trace
                    </p>
                    <h3 className="font-research-display text-base font-semibold text-[#3D3830]">
                      {activeMechanism.label}
                    </h3>
                  </div>
                  <span className="font-research-mono text-xs font-semibold text-[#2D6A4F] shrink-0">
                    {activeMechanism.reconciliationMode}
                  </span>
                </div>

                {/* Independent Supporting Indications */}
                <div className="space-y-2">
                  <p className="font-research-display text-xs font-semibold text-[#2D6A4F]">
                    Independent Supporting Indications (Distinct Mechanisms)
                  </p>
                  <div className="space-y-2">
                    {activeMechanism.independentSignals.map((sig) => (
                      <div
                        key={sig.source}
                        className="rounded-xl border border-[#2D6A4F]/20 bg-[#2D6A4F]/5 px-3.5 py-2.5 space-y-0.5"
                      >
                        <p className="font-research-mono text-[11px] font-medium text-[#2D6A4F]">
                          {sig.source}
                        </p>
                        <p className="text-xs text-[#3D3830] leading-snug">
                          {sig.finding}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Repeated Observations Guard */}
                <div className="space-y-2">
                  <p className="font-research-display text-xs font-semibold text-[#7A5E21]">
                    Repeated Observations Grouped (Anti-Double-Counting)
                  </p>
                  {activeMechanism.repeatedMechanisms.map((rep) => (
                    <div
                      key={rep.sharedRoot}
                      className="rounded-xl border border-[#B8965A]/30 bg-[#B8965A]/8 px-3.5 py-2.5 space-y-0.5"
                    >
                      <p className="font-research-mono text-[11px] font-medium text-[#7A5E21]">
                        Shared Root: {rep.sharedRoot}
                      </p>
                      <p className="text-xs text-[#5C5449] leading-snug">
                        {rep.echoes}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Reconciliation Summary */}
                <div className="rounded-xl border border-[#3D3830]/12 bg-[#FAF7F2] px-3.5 py-3 space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#3D3830]">
                      Reconciliation Resolution
                    </span>
                    <span className="font-research-mono text-[11px] text-[#8B7355]">
                      {activeMechanism.reconciliationMode}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-[#5C5449]">
                    {activeMechanism.reconciliationNote}
                  </p>
                </div>
              </div>
            </div>

            {/* Competing Indications Reconciliation Filter Bar + Fixture Records */}
            <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#3D3830]/10 pb-3.5">
                <div className="space-y-0.5">
                  <p className="font-research-display text-sm font-semibold text-[#3D3830]">
                    Competing Indications Reconciliation Ledger
                  </p>
                  <p className="text-xs text-[#5C5449]">
                    Contrasting chart observations preserved as explicit opposing poles
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {(['All', 'Coexists', 'Qualifies', 'Constrains', 'Modifies'] as const).map(
                    (mode) => {
                      const active = reconciliationFilter === mode;
                      return (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => setReconciliationFilter(mode)}
                          className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                            active
                              ? 'bg-[#4A453D] text-[#FAF7F2]'
                              : 'bg-[#F1ECE3] text-[#5C5449] hover:text-[#3D3830]'
                          }`}
                        >
                          {mode}
                        </button>
                      );
                    }
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {visibleCirRecords.map((item) => (
                  <div
                    key={item.cirId}
                    className="rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2] p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 text-[11px] font-research-mono">
                        <span className="text-[#8B7355]">{item.cirId}</span>
                        <span className="text-[#3D3830] font-semibold">
                          {item.mode}
                        </span>
                      </div>
                      <h4 className="font-research-display text-sm font-semibold text-[#3D3830] leading-snug">
                        {item.proposition}
                      </h4>
                      <div className="space-y-1 text-[11px] leading-snug">
                        <p className="text-[#7A3E36]">Pole A · {item.poleA}</p>
                        <p className="text-[#2D6A4F]">Pole B · {item.poleB}</p>
                      </div>
                    </div>
                    <div className="border-t border-[#3D3830]/10 pt-2 text-[11px] text-[#5C5449]">
                      <span className="font-semibold text-[#3D3830]">
                        {item.reconciliationName}:
                      </span>{' '}
                      {item.reconciliationRationale}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </ObservatoryBannerShell>

          {/* All 8 Comprehensive Convergence Analysis Capabilities */}
          <div className="space-y-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#3D3830]/10 pb-3">
              <h3 className="font-research-display text-lg font-semibold text-[#3D3830]">
                Comprehensive Convergence Analysis
              </h3>
              <span className="font-research-mono text-xs text-[#8B8275]">
                8 Reasoning Capabilities
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {CONVERGENCE_CAPABILITIES.map((cap, idx) => (
                <AnalyticalCard
                  key={cap.title}
                  title={cap.title}
                  description={cap.description}
                  icon={
                    idx % 2 === 0 ? (
                      <Scale className="h-4 w-4" aria-hidden="true" />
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
      {/*  SECTION 14: CHART DEPENDABILITY (#chart-dependability)             */}
      {/* ================================================================== */}
      <section
        id="chart-dependability"
        className="scroll-mt-24 border-t border-[#3D3830]/10 bg-[#F1ECE3] py-16 lg:py-24"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
          <ResearchSectionHeader
            eyebrow="EVIDENCE, RELIABILITY & ANALYTICAL TRANSPARENCY"
            headline="Understand the Dependability of Your Analysis"
            description="Investigate which astrological findings remain stable and which depend on birth-time precision, computational completeness, methodological assumptions or sensitive planetary boundaries."
            primaryCtaLabel="Open Dependability Audit"
            primaryCtaTo="/app/intelligence/evidence/dependability?preview=1"
          />

          {/* Birth-Time & Boundary Sensitivity Inspector */}
          <div className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 sm:p-7 lg:p-8 space-y-6">
            {/* Control Ribbon */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#3D3830]/10 pb-5">
              <div className="space-y-1">
                <p className="font-research-mono text-[11px] uppercase tracking-wider text-[#8B7355]">
                  Birth-Time &amp; Boundary Sensitivity Inspector
                </p>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#5C5449]">
                  <span>
                    <strong className="text-[#3D3830]">Anchor:</strong> {ascMarginText}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-research-mono text-[#2D6A4F]">
                    {sensitivityCounts.robust} Robust Core
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-research-mono text-[#7A5E21]">
                    {sensitivityCounts.conditional} Conditional
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-research-mono text-[#7A3E36]">
                    {sensitivityCounts.sensitive} Boundary-Sensitive
                  </span>
                </div>
              </div>

              {/* Interactive Time-Uncertainty Window Selector */}
              <div
                role="tablist"
                aria-label="Birth time uncertainty window"
                className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-[#EAE3D7]/80 p-1 self-start lg:self-auto"
              >
                {(
                  [
                    { id: '0m', label: 'Exact Time (±0 min)' },
                    { id: '5m', label: '±5 min window' },
                    { id: '15m', label: '±15 min window' },
                  ] as const
                ).map((opt) => {
                  const active = uncertaintyWindow === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setUncertaintyWindow(opt.id)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-[#4A453D] text-[#FAF7F2]'
                          : 'text-[#5C5449] hover:text-[#3D3830]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Real AnalyticalDataGrid */}
            <AnalyticalDataGrid
              rows={SENSITIVITY_ROWS}
              columns={sensitivityColumns}
              getRowKey={(r) => r.id}
              caption={`Stability audit under ${
                uncertaintyWindow === '0m'
                  ? 'Exact Time (±0 min)'
                  : uncertaintyWindow === '5m'
                  ? '±5 minute window'
                  : '±15 minute window'
              }`}
              enableColumnSelector={false}
              enableSelection={false}
            />

            {/* 6 Explicit Evidence Reliability Dimensions Tabular Strip */}
            <div className="space-y-3 pt-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-research-display font-semibold text-[#3D3830]">
                  Six Evidence Reliability Dimensions
                </span>
                <span className="font-research-mono text-[11px] text-[#8B8275]">
                  Structural &amp; Input Verification Axes
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {RELIABILITY_DIMENSIONS.map((item) => (
                  <div
                    key={item.dimension}
                    className="rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2] p-4 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-research-display text-sm font-semibold text-[#3D3830]">
                        {item.dimension}
                      </span>
                      <span className="font-research-mono text-[10px] text-[#2D6A4F] shrink-0">
                        {item.state}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-[#5C5449]">
                      {item.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Mandatory Distinction Footnote */}
            <EpistemicNote className="border-t border-[#3D3830]/10 pt-4 text-[#5C5449]">
              <strong className="text-[#3D3830]">Epistemic Distinction:</strong>{' '}
              Computational and methodological dependability measures structural stability under input/method variance — it is distinct from scientifically established empirical predictive validity.
            </EpistemicNote>
          </div>

          {/* All 10 Comprehensive Dependability Analysis Capabilities */}
          <div className="space-y-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#3D3830]/10 pb-3">
              <h3 className="font-research-display text-lg font-semibold text-[#3D3830]">
                Comprehensive Dependability Analysis
              </h3>
              <span className="font-research-mono text-xs text-[#8B8275]">
                10 Transparency Capabilities
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
              {DEPENDABILITY_CAPABILITIES.map((cap, idx) => (
                <AnalyticalCard
                  key={cap.title}
                  title={cap.title}
                  description={cap.description}
                  icon={
                    idx % 2 === 0 ? (
                      <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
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
      {/*  SECTION 15: CLASSICAL FOUNDATIONS (#classical-foundations)         */}
      {/* ================================================================== */}
      <section
        id="classical-foundations"
        className="scroll-mt-24 border-t border-[#3D3830]/10 bg-[#FAF7F2] py-16 lg:py-24"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <ResearchSectionHeader
              eyebrow="CLASSICAL JYOTISH & COMPUTATIONAL DEPTH"
              headline="Rooted in Classical Astrology. Extended Through Advanced Analytical Intelligence."
              description="CosmicCouncil brings together detailed classical astrological calculations, planetary conditions, divisional charts, stellar placements, planetary relationships and timing methodologies within an interconnected analytical framework."
            />

            <button
              type="button"
              onClick={toggleAllGroups}
              className="self-start lg:self-end rounded-lg border border-[#3D3830]/20 bg-[#FDFBF7] px-4 py-2 text-xs font-medium text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {allExpanded ? 'Collapse All (8 Groups)' : 'Expand All (8 Groups)'}
            </button>
          </div>

          {/* Technical Parameter Accordion Library (All 8 Groups, 88 Parameters) */}
          <div className="space-y-3">
            {CLASSICAL_FOUNDATION_GROUPS.map((group) => {
              const isOpen = Boolean(openGroups[group.id]);
              return (
                <div
                  key={group.id}
                  className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => toggleGroup(group.id)}
                    aria-expanded={isOpen}
                    className="w-full px-5 sm:px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-[#F1ECE3]/55 transition-colors cursor-pointer"
                  >
                    <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                      <span className="font-research-mono text-xs text-[#8B7355] pt-0.5 sm:pt-0 shrink-0">
                        {group.index}
                      </span>
                      <div className="min-w-0 space-y-0.5">
                        <h3 className="font-research-display text-base sm:text-lg font-semibold text-[#3D3830]">
                          {group.title}
                        </h3>
                        <p className="font-research-body text-xs text-[#5C5449] truncate">
                          {group.subtitle}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-research-mono text-[11px] text-[#8B8275] whitespace-nowrap">
                        {group.items.length} parameters
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 text-[#5C5449] transition-transform duration-200 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </div>
                  </button>

                  {isOpen && (
                    <div className="border-t border-[#3D3830]/10 bg-[#FAF7F2]/65 px-5 sm:px-6 py-5">
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-2.5">
                        {group.items.map((item, idx) => (
                          <div
                            key={item}
                            className="flex items-baseline gap-2.5 text-xs sm:text-[13px] text-[#3D3830] py-1 border-b border-[#3D3830]/6"
                          >
                            <span className="font-research-mono text-[10px] text-[#8B8275] shrink-0">
                              {`0${idx + 1}`.slice(-2)}
                            </span>
                            <span className="font-research-body leading-snug">
                              {item}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Quiet Classical Scope Summary */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#3D3830]/10 pt-5 text-xs text-[#5C5449]">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#2D6A4F]" aria-hidden="true" />
              <span>8 Classical Domains</span>
              <span aria-hidden="true">·</span>
              <span>88 Explicit Analytical Parameters</span>
              <span aria-hidden="true">·</span>
              <span>Frame-Isolated Calculation Architecture</span>
            </div>
            <div className="flex items-center gap-2 font-research-mono text-[11px] text-[#8B8275]">
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
              <Activity className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Lahiri · Mean / True Node · D1–D60</span>
            </div>
          </div>
        </div>
      </section>
    </>
  );
};

export default ConvergenceDependabilityFoundationsSections;
