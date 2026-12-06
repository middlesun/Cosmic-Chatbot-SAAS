export type ChartIntelligenceHouseFrame = 'whole_sign' | 'sripati' | 'placidus';

export type ChartIntelligenceSliceKey =
  | 'overview'
  | 'planets'
  | 'ascendant'
  | 'houses'
  | 'vargas'
  | 'dispositors'
  | 'structural'
  | 'yogas_doshas'
  | 'modifications'
  | 'conflicts'
  | 'deliverability'
  | 'domains'
  | 'temporal'
  | 'dependability'
  | 'lab_models'
  | 'lab_refinements';

export type ChartIntelligenceCategoryId =
  | 'birth-chart'
  | 'overview'
  | 'ascendant'
  | 'planets'
  | 'houses'
  | 'signs-nakshatras'
  | 'yogas'
  | 'doshas'
  | 'relational'
  | 'structural'
  | 'divisional'
  | 'functional'
  | 'domains'
  | 'timing'
  | 'evidence'
  | 'workspace'
  | 'laboratory';

/** Backward-compatible pillar identifier union (supports 17 categories + legacy 7-pillar slugs) */
export type ChartIntelligencePillarId =
  | ChartIntelligenceCategoryId
  | 'entities'
  | 'configurations'
  | 'deliverability'
  | 'temporal';

export type LegacyIntelligenceRendererViewId =
  | 'birth-chart'
  | 'synthesis'
  | 'dependability'
  | 'planets'
  | 'ascendant'
  | 'houses'
  | 'vargas'
  | 'dispositors'
  | 'criticality'
  | 'yogas-doshas'
  | 'modifications'
  | 'conflicts'
  | 'pathways'
  | 'domains'
  | 'clocks'
  | 'windows'
  | 'verification'
  | 'sandbox'
  | 'refinements';

export type ChartIntelligenceViewId = string;

export type IntelligenceViewArchetype =
  | 'overview'
  | 'matrix'
  | 'entity_explorer'
  | 'network'
  | 'domain_lens'
  | 'timeline'
  | 'evidence_ledger'
  | 'workspace_tool'
  | 'laboratory';

export type IntelligenceViewAvailability = 'active' | 'partial' | 'deferred';

export interface IntelligenceViewDef {
  id: ChartIntelligenceViewId;
  pillarId: ChartIntelligenceCategoryId;
  categoryId: ChartIntelligenceCategoryId;
  label: string;
  title: string;
  plainEnglish: string;
  sliceKey: ChartIntelligenceSliceKey;
  rendererViewId: LegacyIntelligenceRendererViewId;
  archetype: IntelligenceViewArchetype;
  presetLens?: string;
  defaultTab?: string;
  availability: IntelligenceViewAvailability;
  jyotishAliases: readonly string[];
  adminOnly?: boolean;
}

export interface IntelligencePillarDef {
  id: ChartIntelligenceCategoryId;
  label: string;
  subtitle: string;
  adminOnly?: boolean;
  views: IntelligenceViewDef[];
}

export const INTELLIGENCE_PILLARS: readonly IntelligencePillarDef[] = [
  {
    id: 'birth-chart',
    label: 'Birth Chart',
    subtitle: 'Complete Kundli, D1–D60 divisional charts, Dashas, KP, Ashtakavarga & Western wheel',
    views: [
      {
        id: 'birth-chart-full',
        pillarId: 'birth-chart',
        categoryId: 'birth-chart',
        label: 'Full Birth Chart (D1–D60)',
        title: 'Full Birth Chart (D1–D60)',
        plainEnglish:
          'Complete original Kundli in North & South styles, all 16 Shodashvarga divisional charts, KP cusps, Vimshottari & Chara Dashas, Ashtakavarga, Shadbala, Jaimini, Lal Kitab, Western Tropical wheel, and PDF/JSON exports',
        sliceKey: 'overview',
        rendererViewId: 'birth-chart',
        archetype: 'overview',
        availability: 'active',
        jyotishAliases: [
          'Kundli',
          'Kundali',
          'Janma Patrika',
          'Lagna',
          'Rashi',
          'Navamsa',
          'Shodashvarga',
          'D1–D60',
          'D1',
          'D9',
          'D10',
          'D60',
          'Bhava Chalit',
          'KP',
          'Ashtakavarga',
          'Sarvashtakavarga',
          'Shadbala',
          'Jaimini',
          'Karakamsha',
          'Swamsa',
          'Lal Kitab',
          'Varshaphal',
          'Vimshottari',
          'Dashas',
          'Western',
          'Tropical',
          'PDF Export',
        ],
      },
    ],
  },
  {
    id: 'overview',
    label: 'Overview',
    subtitle: 'Executive chart synthesis, structural hubs & top discoveries',
    views: [
      {
        id: 'chart-intelligence-overview',
        pillarId: 'overview',
        categoryId: 'overview',
        label: 'Chart Intelligence Overview',
        title: 'Chart Intelligence Overview',
        plainEnglish: 'Foundational anchors, capacity rankings, governance hubs, key discoveries, and life-domain signals',
        sliceKey: 'overview',
        rendererViewId: 'synthesis',
        archetype: 'overview',
        availability: 'active',
        jyotishAliases: ['Lagna', 'Rashi', 'Mahadasha', 'Summary', 'Executive Synthesis', 'Chart Structure'],
      },
    ],
  },
  {
    id: 'ascendant',
    label: 'Ascendant Intelligence',
    subtitle: 'Rising sign, Lagnesh & foundational angles',
    views: [
      {
        id: 'ascendant-profile',
        pillarId: 'ascendant',
        categoryId: 'ascendant',
        label: 'Ascendant & Lagnesh Profile',
        title: 'Ascendant & Lagnesh Profile',
        plainEnglish: 'Rising sign degree, Nakshatra, Lagnesh ruler condition, and Sun–Moon–Ascendant triad',
        sliceKey: 'ascendant',
        rendererViewId: 'ascendant',
        archetype: 'entity_explorer',
        availability: 'active',
        jyotishAliases: ['Lagna', 'Lagnesh', 'Udaya Lagna', 'Rising Sign', 'Chart Ruler', 'Sun Moon Ascendant'],
      },
      {
        id: 'ascendant-health',
        pillarId: 'ascendant',
        categoryId: 'ascendant',
        label: 'Ascendant Health & Resilience',
        title: 'Ascendant Health & Resilience',
        plainEnglish: 'Multi-dimensional vitality, boundary margin, and structural coherence of the rising house',
        sliceKey: 'ascendant',
        rendererViewId: 'ascendant',
        archetype: 'entity_explorer',
        presetLens: 'health',
        availability: 'active',
        jyotishAliases: ['Lagna Bala', 'Ascendant Strength', 'Tanu Bhava', 'House 1', 'AHI'],
      },
      {
        id: 'kendra-trikona-architecture',
        pillarId: 'ascendant',
        categoryId: 'ascendant',
        label: 'Kendra & Trikona Architecture',
        title: 'Kendra & Trikona Architecture',
        plainEnglish: 'Angular pillars (1, 4, 7, 10) and trinal pillars (1, 5, 9) supporting chart action and purpose',
        sliceKey: 'ascendant',
        rendererViewId: 'ascendant',
        archetype: 'network',
        presetLens: 'kendra_trikona',
        availability: 'active',
        jyotishAliases: ['Kendra', 'Trikona', 'Angles', 'Trines', 'House 1 4 7 10 5 9'],
      },
    ],
  },
  {
    id: 'planets',
    label: 'Planetary Intelligence',
    subtitle: 'All nine Grahas compared across dimensions',
    views: [
      {
        id: 'planetary-comparison-matrix',
        pillarId: 'planets',
        categoryId: 'planets',
        label: 'Comparison, Strength & Health Matrix',
        title: 'Planetary Comparison, Strength & Health',
        plainEnglish: 'Compare all 9 Grahas across Shadbala, BAV, Vimshopaka, 5D health profiles, and nodal axis isolation',
        sliceKey: 'planets',
        rendererViewId: 'planets',
        archetype: 'matrix',
        availability: 'active',
        jyotishAliases: ['Navagraha', 'Shadbala', 'Ashtakavarga', 'Vimshopaka', 'Dignity', 'Graha Table', 'Health Profiles'],
      },
      {
        id: 'planet-by-planet-explorer',
        pillarId: 'planets',
        categoryId: 'planets',
        label: 'Planet-by-Planet Explorer',
        title: 'Planet-by-Planet Explorer',
        plainEnglish: 'Deep 10-lens inspection of individual Graha coordinates, strength, footprint, and evidence lineage',
        sliceKey: 'planets',
        rendererViewId: 'planets',
        archetype: 'entity_explorer',
        presetLens: 'explorer',
        availability: 'active',
        jyotishAliases: ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu'],
      },
      {
        id: 'authority-influence-rankings',
        pillarId: 'planets',
        categoryId: 'planets',
        label: 'Authority & Influence Vectors',
        title: 'Authority & Influence Vectors',
        plainEnglish: 'House governance reach, dispositor weight, and structural prominence kept distinct from strength',
        sliceKey: 'planets',
        rendererViewId: 'planets',
        archetype: 'matrix',
        presetLens: 'authority_rankings',
        availability: 'active',
        jyotishAliases: ['Karaka', 'Atmakaraka', 'Amatyakaraka', 'Lordship', 'Centrality', 'PAI'],
      },
      {
        id: 'planetary-vulnerabilities',
        pillarId: 'planets',
        categoryId: 'planets',
        label: 'Vulnerabilities & Resilience',
        title: 'Planetary Vulnerabilities & Resilience',
        plainEnglish: 'Combustion, dignity strain, and boundary watchpoints alongside D9 resilience and benefic backing',
        sliceKey: 'planets',
        rendererViewId: 'planets',
        archetype: 'matrix',
        presetLens: 'vulnerabilities',
        availability: 'active',
        jyotishAliases: ['Neecha', 'Affliction', 'Combustion', 'Asta', 'Vargottama', 'Resilience', 'Protection'],
      },
    ],
  },
  {
    id: 'houses',
    label: 'House Intelligence',
    subtitle: 'Twelve Bhavas, lords & multi-frame placements',
    views: [
      {
        id: 'house-overview',
        pillarId: 'houses',
        categoryId: 'houses',
        label: 'House Matrix, Strength & Watchpoints',
        title: 'House Matrix & Strength Intelligence',
        plainEnglish: 'Twelve houses evaluated across Whole-Sign, Sripati, and KP Placidus frames with Bhavabala and SAV',
        sliceKey: 'houses',
        rendererViewId: 'houses',
        archetype: 'overview',
        availability: 'active',
        jyotishAliases: ['Bhava', '12 Houses', 'Sripati', 'Placidus', 'Whole Sign', 'Bhavabala', 'SAV'],
      },
      {
        id: 'house-lord-analysis',
        pillarId: 'houses',
        categoryId: 'houses',
        label: 'House Lord & Frame Shifts',
        title: 'House Lord & Frame Shift Analysis',
        plainEnglish: 'Where each Bhavesha sits, how Whole-Sign vs Sripati/KP cusps shift placements, and outcome channels',
        sliceKey: 'houses',
        rendererViewId: 'houses',
        archetype: 'entity_explorer',
        presetLens: 'house_lords',
        availability: 'active',
        jyotishAliases: ['Bhavesh', 'Bhavadhipati', 'House Ruler', 'Lord Placement', 'KP Sub-Lord'],
      },
      {
        id: 'house-by-house-explorer',
        pillarId: 'houses',
        categoryId: 'houses',
        label: 'House-by-House Explorer',
        title: 'House-by-House Explorer',
        plainEnglish: 'Open full evidence, cusp sub-lords, occupants, and cross-frame details for any individual house',
        sliceKey: 'houses',
        rendererViewId: 'houses',
        archetype: 'entity_explorer',
        presetLens: 'explorer',
        availability: 'active',
        jyotishAliases: ['First House', 'Career House', 'Marriage House', 'Bhava Inspector'],
      },
    ],
  },
  {
    id: 'signs-nakshatras',
    label: 'Signs & Nakshatras',
    subtitle: 'Rashis, Elements, Modalities, Sect & Lunar Mansions',
    views: [
      {
        id: 'sign-occupancy-governance',
        pillarId: 'signs-nakshatras',
        categoryId: 'signs-nakshatras',
        label: 'Signs, Elements, Modalities & Sect',
        title: 'Sign Occupancy, Elements & Chart Sect',
        plainEnglish: 'Planetary balance across Rashis, elements, modalities, hemispheres, and diurnal/nocturnal sect',
        sliceKey: 'vargas',
        rendererViewId: 'vargas',
        archetype: 'matrix',
        presetLens: 'sign_governance',
        availability: 'active',
        jyotishAliases: ['Rashi', 'Elements', 'Modalities', 'Sect', 'Hemispheres', 'Fire Earth Air Water'],
      },
      {
        id: 'nakshatra-distribution',
        pillarId: 'signs-nakshatras',
        categoryId: 'signs-nakshatras',
        label: 'Nakshatra & Pada Distribution',
        title: 'Nakshatra & Pada Distribution',
        plainEnglish: 'Lunar mansion placements, padas, Tara cycles, and Nakshatra ruler dependencies across the chart',
        sliceKey: 'vargas',
        rendererViewId: 'vargas',
        archetype: 'matrix',
        presetLens: 'nakshatras',
        availability: 'active',
        jyotishAliases: ['Nakshatra', 'Pada', 'Janma Nakshatra', 'Tara', '27 Stars', 'Star Lord'],
      },
      {
        id: 'degree-boundary-analysis',
        pillarId: 'signs-nakshatras',
        categoryId: 'signs-nakshatras',
        label: 'Degree, Sandhi & Gandanta',
        title: 'Degree, Sandhi & Gandanta Analysis',
        plainEnglish: 'Sign-edge cusps, Gandanta/Rashi Sandhi proximity, and birth-time degree margins',
        sliceKey: 'ascendant',
        rendererViewId: 'ascendant',
        archetype: 'entity_explorer',
        presetLens: 'boundary',
        availability: 'active',
        jyotishAliases: ['Sandhi', 'Gandanta', 'Rashi Sandhi', 'Degrees', 'Avastha'],
      },
    ],
  },
  {
    id: 'yogas',
    label: 'Yoga Intelligence',
    subtitle: 'Benefic formations, potency & shared mechanisms',
    views: [
      {
        id: 'qualified-yoga-inventory',
        pillarId: 'yogas',
        categoryId: 'yogas',
        label: 'Qualified Yogas & Potency',
        title: 'Qualified Yogas, Potency & Participants',
        plainEnglish: 'Benefic combinations verified with three-valued logic, participant condition, and coverage integrity',
        sliceKey: 'yogas_doshas',
        rendererViewId: 'yogas-doshas',
        archetype: 'matrix',
        presetLens: 'yogas',
        availability: 'active',
        jyotishAliases: ['Raja Yoga', 'Dhana Yoga', 'Pancha Mahapurusha', 'Gajakesari', 'Budhaditya', 'Potency'],
      },
      {
        id: 'shared-yoga-mechanisms',
        pillarId: 'yogas',
        categoryId: 'yogas',
        label: 'Shared Mechanisms & Clusters',
        title: 'Shared Mechanisms & Deduplicated Clusters',
        plainEnglish: 'Overlapping formation clusters grouped transparently so repeated combinations never inflate strength',
        sliceKey: 'yogas_doshas',
        rendererViewId: 'yogas-doshas',
        archetype: 'network',
        presetLens: 'clusters',
        availability: 'active',
        jyotishAliases: ['Overlap Clusters', 'Shared Mechanism', 'Yoga Grouping', 'Modifications'],
      },
    ],
  },
  {
    id: 'doshas',
    label: 'Dosha Intelligence',
    subtitle: 'Structural challenges, mitigations & residuals',
    views: [
      {
        id: 'dosha-inventory',
        pillarId: 'doshas',
        categoryId: 'doshas',
        label: 'Dosha Inventory & Baseline',
        title: 'Dosha Inventory & Baseline Severity',
        plainEnglish: 'Challenging formations assessed calmly alongside Yogas without subtractive cancellation',
        sliceKey: 'yogas_doshas',
        rendererViewId: 'yogas-doshas',
        archetype: 'matrix',
        presetLens: 'doshas',
        availability: 'active',
        jyotishAliases: ['Mangal Dosha', 'Kuja Dosha', 'Kala Sarpa', 'Kemadruma', 'Shakat', 'Grahan'],
      },
      {
        id: 'cancellation-mitigation',
        pillarId: 'doshas',
        categoryId: 'doshas',
        label: 'Cancellation, Mitigation & Residuals',
        title: 'Cancellation, Mitigation & Residual Constraints',
        plainEnglish: 'Classical I05 cancellation rules separated from I06 compensation and residual watchpoints',
        sliceKey: 'modifications',
        rendererViewId: 'modifications',
        archetype: 'evidence_ledger',
        presetLens: 'cancellation',
        availability: 'active',
        jyotishAliases: ['Neecha Bhanga', 'Dosha Cancellation', 'Parihara', 'Mitigation', 'Residual State'],
      },
    ],
  },
  {
    id: 'relational',
    label: 'Relational Intelligence',
    subtitle: 'Aspects, friendships, dispositor chains & matrices',
    views: [
      {
        id: 'planetary-relationship-matrix',
        pillarId: 'relational',
        categoryId: 'relational',
        label: 'Maitri & Aspect Relationships',
        title: 'Panchadha Maitri & Aspect Intelligence',
        plainEnglish: 'Natural/temporary friendships, mutual exchanges, and planetary Drishti channels',
        sliceKey: 'planets',
        rendererViewId: 'planets',
        archetype: 'matrix',
        presetLens: 'relationships',
        availability: 'active',
        jyotishAliases: ['Panchadha Maitri', 'Naisargika', 'Tatkalika', 'Drishti', 'Aspects', 'Parivartana'],
      },
      {
        id: 'dispositor-networks',
        pillarId: 'relational',
        categoryId: 'relational',
        label: 'Dispositor & Stellar Chains',
        title: 'Dispositor Networks & Stellar Dependencies',
        plainEnglish: 'Sign-ruler dependency flows, Tarjan cycles, mutual exchanges, and KP Star/Sub-Lord chains',
        sliceKey: 'dispositors',
        rendererViewId: 'dispositors',
        archetype: 'network',
        availability: 'active',
        jyotishAliases: ['Dispositor', 'Sign Lord Chain', 'Parivartana', 'Star Lord', 'KP Sub-Lord'],
      },
      {
        id: 'influence-footprints',
        pillarId: 'relational',
        categoryId: 'relational',
        label: '9×12 & 12×12 Influence Matrices',
        title: 'Planetary Footprints & House Interconnection',
        plainEnglish: 'Full 9×12 planetary influence footprint and 12×12 cross-house interconnection matrix',
        sliceKey: 'planets',
        rendererViewId: 'planets',
        archetype: 'matrix',
        presetLens: 'influence',
        availability: 'active',
        jyotishAliases: ['Footprint', 'Reach', '12x12 Matrix', 'HIM', 'Bhava Sambandha'],
      },
    ],
  },
  {
    id: 'structural',
    label: 'Structural Intelligence',
    subtitle: 'Chart balance, hubs, bottlenecks & resilience',
    views: [
      {
        id: 'dominant-planetary-cores',
        pillarId: 'structural',
        categoryId: 'structural',
        label: 'Structural Cores, Balance & Patterns',
        title: 'Chart Structure, Cores & Authority Balance',
        plainEnglish: 'Dominant basins, authority concentration, elements/modalities, angularity, sect, and emergent patterns',
        sliceKey: 'structural',
        rendererViewId: 'criticality',
        archetype: 'network',
        presetLens: 'cores',
        availability: 'active',
        jyotishAliases: ['Final Dispositor', 'Core Hub', 'Structural Balance', 'Herfindahl', 'Topology', 'Patterns'],
      },
      {
        id: 'criticality-bottlenecks',
        pillarId: 'structural',
        categoryId: 'structural',
        label: 'Bottlenecks, Backups & Resilience',
        title: 'Criticality, Bottlenecks & Alternative Pathways',
        plainEnglish: 'Single-point structural dependencies alongside disjoint backup pathways and multi-factor resilience',
        sliceKey: 'structural',
        rendererViewId: 'criticality',
        archetype: 'network',
        availability: 'active',
        jyotishAliases: ['Bottleneck', 'Single Point of Failure', 'Backup Routes', 'Redundancy', 'Resilience'],
      },
    ],
  },
  {
    id: 'divisional',
    label: 'Divisional Intelligence',
    subtitle: 'D1 birth chart vs Navamsa, Dashamsa & Vargas',
    views: [
      {
        id: 'cross-divisional-comparison',
        pillarId: 'divisional',
        categoryId: 'divisional',
        label: 'D1 × D9 × D10 & Varga Matrix',
        title: 'Cross-Divisional & Varga Comparison',
        plainEnglish: 'Multi-harmonic chart overview comparing D1 natal promise against D9 Navamsa and D10 Dashamsa',
        sliceKey: 'vargas',
        rendererViewId: 'vargas',
        archetype: 'matrix',
        presetLens: 'd1_d9',
        availability: 'active',
        jyotishAliases: ['Varga', 'Shodashvarga', 'Navamsa', 'D9', 'Dashamsa', 'D10', 'D1 vs D9'],
      },
      {
        id: 'reinforcement-contradictions',
        pillarId: 'divisional',
        categoryId: 'divisional',
        label: 'Vargottama, Vimshopaka & Contrasts',
        title: 'Divisional Reinforcement, Vargottama & Divergence',
        plainEnglish: 'Planets showing Vargottama stability, Vimshopaka tiers, or divergent D1 vs D9 standing',
        sliceKey: 'conflicts',
        rendererViewId: 'conflicts',
        archetype: 'evidence_ledger',
        presetLens: 'divisional_conflicts',
        availability: 'active',
        jyotishAliases: ['Vargottama', 'Vimshopaka', 'Cross-Divisional Divergence', 'D9 Support'],
      },
    ],
  },
  {
    id: 'functional',
    label: 'Functional Intelligence',
    subtitle: 'House responsibilities & delivery capacity',
    views: [
      {
        id: 'responsibility-matrix',
        pillarId: 'functional',
        categoryId: 'functional',
        label: 'Roles & Potential vs. Deliverability',
        title: 'Functional Responsibility & Deliverability Matrix',
        plainEnglish: 'How house lordships and Karakattwa responsibilities translate from potential into delivery',
        sliceKey: 'deliverability',
        rendererViewId: 'pathways',
        archetype: 'matrix',
        presetLens: 'responsibilities',
        availability: 'active',
        jyotishAliases: ['Functional Benefic', 'Functional Malefic', 'Yogakaraka', 'Maraka', 'Promise vs Delivery'],
      },
      {
        id: 'functional-expression-pathways',
        pillarId: 'functional',
        categoryId: 'functional',
        label: 'Expression Pathways & Prerequisites',
        title: 'Expression Pathways, Prerequisites & Bottlenecks',
        plainEnglish: 'Delivery routes linking house lords, dispositors, and KP cuspal gates with prerequisite checks',
        sliceKey: 'deliverability',
        rendererViewId: 'pathways',
        archetype: 'network',
        availability: 'active',
        jyotishAliases: ['Expression Pathways', 'KP Sub-Lord', 'Prerequisites', 'Delay Conditions'],
      },
    ],
  },
  {
    id: 'domains',
    label: 'Life Domain Intelligence',
    subtitle: 'All nine K08 domains plus constitutional vitality',
    views: [
      {
        id: 'life-domain-overview',
        pillarId: 'domains',
        categoryId: 'domains',
        label: 'All 9 Life Domains Matrix',
        title: 'Life Domain Overview (All 9 K08 Domains)',
        plainEnglish: 'Supporting signals and constraining pressures preserved side by side across all nine life domains',
        sliceKey: 'domains',
        rendererViewId: 'domains',
        archetype: 'overview',
        availability: 'active',
        jyotishAliases: ['Life Areas', 'Domain Matrix', 'Dharma Artha Kama Moksha', 'Personal Development'],
      },
      {
        id: 'wealth-matrix',
        pillarId: 'domains',
        categoryId: 'domains',
        label: 'Wealth & Resources',
        title: 'Wealth & Resources Matrix',
        plainEnglish: 'Liquidity, savings, income channels, and financial pressure points (Houses 2, 11, D2 & Jupiter)',
        sliceKey: 'domains',
        rendererViewId: 'domains',
        archetype: 'domain_lens',
        presetLens: 'wealth',
        availability: 'active',
        jyotishAliases: ['Dhana', 'Artha', 'Finance', 'House 2', 'House 11', 'Income'],
      },
      {
        id: 'career-matrix',
        pillarId: 'domains',
        categoryId: 'domains',
        label: 'Career & Vocation',
        title: 'Career & Vocation Matrix',
        plainEnglish: 'Profession, authority, execution pathways, and workplace responsibilities (House 10 & D10)',
        sliceKey: 'domains',
        rendererViewId: 'domains',
        archetype: 'domain_lens',
        presetLens: 'career',
        availability: 'active',
        jyotishAliases: ['Karma Bhava', 'Dashamsa', 'D10', 'Profession', 'House 10', 'Vocation'],
      },
      {
        id: 'relationship-matrix',
        pillarId: 'domains',
        categoryId: 'domains',
        label: 'Relationships & Partnership',
        title: 'Relationships & Partnership Matrix',
        plainEnglish: 'Partnership reciprocity, marriage dynamics, and alignment expectations (House 7, Venus & D9)',
        sliceKey: 'domains',
        rendererViewId: 'domains',
        archetype: 'domain_lens',
        presetLens: 'relationship',
        availability: 'active',
        jyotishAliases: ['Kalatra Bhava', 'Marriage', 'Partnership', 'House 7', 'Navamsa', 'Venus'],
      },
      {
        id: 'family-children',
        pillarId: 'domains',
        categoryId: 'domains',
        label: 'Family & Roots',
        title: 'Family, Roots & Lineage Matrix',
        plainEnglish: 'Lineage bonds, household warmth, and emotional continuity (Houses 2, 4 & Moon/Venus)',
        sliceKey: 'domains',
        rendererViewId: 'domains',
        archetype: 'domain_lens',
        presetLens: 'family',
        availability: 'active',
        jyotishAliases: ['Kutumba', 'Family', 'Roots', 'House 2', 'House 4'],
      },
      {
        id: 'education-knowledge',
        pillarId: 'domains',
        categoryId: 'domains',
        label: 'Education & Learning',
        title: 'Education & Intellectual Depth',
        plainEnglish: 'Study capacity, analytical discernment, and mentorship (Houses 4, 5, D24 & Mercury/Jupiter)',
        sliceKey: 'domains',
        rendererViewId: 'domains',
        archetype: 'domain_lens',
        presetLens: 'education',
        availability: 'active',
        jyotishAliases: ['Vidya', 'Budha', 'Study', 'Wisdom', 'House 4', 'House 5', 'D24'],
      },
      {
        id: 'creativity-expression',
        pillarId: 'domains',
        categoryId: 'domains',
        label: 'Creativity & Expression',
        title: 'Creativity, Children & Expression',
        plainEnglish: 'Creative transmission, speculative judgment, and progeny indicators (House 5, D7 & Jupiter)',
        sliceKey: 'domains',
        rendererViewId: 'domains',
        archetype: 'domain_lens',
        presetLens: 'creativity',
        availability: 'active',
        jyotishAliases: ['Putra Bhava', 'Saptamsa', 'D7', 'House 5', 'Creativity', 'Children'],
      },
      {
        id: 'property-assets',
        pillarId: 'domains',
        categoryId: 'domains',
        label: 'Residence, Relocation & Assets',
        title: 'Residence, Relocation & Fixed Assets',
        plainEnglish: 'Home stability, relocation pulls, and real estate anchors (Houses 4, 12, D4 & Mars)',
        sliceKey: 'domains',
        rendererViewId: 'domains',
        archetype: 'domain_lens',
        presetLens: 'property',
        availability: 'active',
        jyotishAliases: ['Bhumi', 'Sukha Bhava', 'Relocation', 'Travel', 'Real Estate', 'House 4', 'D4'],
      },
      {
        id: 'social-influence',
        pillarId: 'domains',
        categoryId: 'domains',
        label: 'Social Reach & Standing',
        title: 'Social Reach, Alliances & Public Standing',
        plainEnglish: 'Network reach, collective visibility, and institutional leverage (Houses 11, 10 & Rahu/Saturn)',
        sliceKey: 'domains',
        rendererViewId: 'domains',
        archetype: 'domain_lens',
        presetLens: 'social_influence',
        availability: 'active',
        jyotishAliases: ['Labha Bhava', 'Social Influence', 'Networks', 'House 11', 'Public Standing'],
      },
      {
        id: 'spirituality-transformation',
        pillarId: 'domains',
        categoryId: 'domains',
        label: 'Spirituality & Inner Growth',
        title: 'Contemplation, Purpose & Inner Transformation',
        plainEnglish: 'Contemplative practice, dharma, solitude, and personal evolution (Houses 9, 12 & Ketu/Jupiter)',
        sliceKey: 'domains',
        rendererViewId: 'domains',
        archetype: 'domain_lens',
        presetLens: 'spirituality',
        availability: 'active',
        jyotishAliases: ['Moksha', 'Dharma', 'Tapa', 'House 9', 'House 12', 'Ketu', 'Personal Development'],
      },
      {
        id: 'health-vitality',
        pillarId: 'domains',
        categoryId: 'domains',
        label: 'Health & Vitality (Constitutional)',
        title: 'Constitutional Vitality & Resilience (Non-Diagnostic)',
        plainEnglish: 'Structural vitality indicators across Lagna, House 6 routines, House 8 resilience & Sun',
        sliceKey: 'domains',
        rendererViewId: 'domains',
        archetype: 'domain_lens',
        presetLens: 'health',
        availability: 'partial',
        jyotishAliases: ['Arogya', 'Roga Bhava', 'Vitality', 'House 1', 'House 6', 'House 8'],
      },
    ],
  },
  {
    id: 'timing',
    label: 'Timing Intelligence',
    subtitle: 'T01–T08 multi-clock periods, convergence, candidate windows & evaluation',
    views: [
      {
        id: 'current-period-overview',
        pillarId: 'timing',
        categoryId: 'timing',
        label: 'T01–T03 Periods & Transits',
        title: 'Active Period Stack, Conventions & Sky Transits',
        plainEnglish: 'Multi-level Dasha periods, explicit year conventions, orb-bounded transits & Ashtakavarga bindings',
        sliceKey: 'temporal',
        rendererViewId: 'verification',
        archetype: 'overview',
        availability: 'active',
        jyotishAliases: ['Mahadasha', 'Antardasha', 'Pratyantardasha', 'Vimshottari', 'Gochar', 'Transits', 'BAV/SAV'],
      },
      {
        id: 'period-lord-deliverability',
        pillarId: 'timing',
        categoryId: 'timing',
        label: 'T04–T05 Activation & Phases',
        title: 'Period-Lord Activation, Dual Channels & Life Phases',
        plainEnglish: 'Three-valued activation gates, dual-channel T_S/T_C trends & persistent emergent life phases',
        sliceKey: 'temporal',
        rendererViewId: 'pathways',
        archetype: 'entity_explorer',
        presetLens: 'period_lords',
        availability: 'active',
        jyotishAliases: ['Dasha Lord', 'YTAP', 'DTAP', 'ELPR Phases', 'T_S / T_C', 'Natal Immutability'],
      },
      {
        id: 'convergence-and-windows',
        pillarId: 'timing',
        categoryId: 'timing',
        label: 'T06–T07 Convergence & Windows',
        title: 'Multi-Method Convergence, Pursuit Calendar & Muhurta',
        plainEnglish: 'LOMO/LOCO clock confirmation, blocked vs candidate windows, pursuit calendar & honest Muhurta disclosure',
        sliceKey: 'temporal',
        rendererViewId: 'windows',
        archetype: 'overview',
        availability: 'active',
        jyotishAliases: ['W_core', 'W_envelope', 'LOMO', 'LOCO', 'EPR/APR', 'Pursuit Calendar', 'Muhurta'],
      },
      {
        id: 'temporal-evaluation',
        pillarId: 'timing',
        categoryId: 'timing',
        label: 'T08 Evaluation & Ledger',
        title: 'Blind vs. Retrospective Evaluator & Sealed PAR Ledger',
        plainEnglish: '8D uncertainty, three robust cores, historical anchors & immutable prospective audit records',
        sliceKey: 'temporal',
        rendererViewId: 'verification',
        archetype: 'evidence_ledger',
        availability: 'active',
        jyotishAliases: ['T08 Adjudication', 'Historical Anchors', 'Blind vs Retrospective', 'Prospective PAR'],
      },
    ],
  },
  {
    id: 'evidence',
    label: 'Evidence & Reliability',
    subtitle: 'Conflicts, modifications & birth-data audit',
    views: [
      {
        id: 'conflict-reconciliation',
        pillarId: 'evidence',
        categoryId: 'evidence',
        label: 'Conflicts, Dual Channels & Modifications',
        title: 'Conflict Reconciliation & Modification Ledger',
        plainEnglish: 'Competing multi-system signals preserved side by side alongside I05/I06 modification trails',
        sliceKey: 'conflicts',
        rendererViewId: 'conflicts',
        archetype: 'evidence_ledger',
        availability: 'active',
        jyotishAliases: ['Conflict Explorer', 'Reconciliation', 'Competing Signals', 'Neecha Bhanga', 'CF01', 'Dual Channel'],
      },
      {
        id: 'birth-data-dependability',
        pillarId: 'evidence',
        categoryId: 'evidence',
        label: 'Dependability, Robust Core & Sensitivity',
        title: 'Birth-Data Dependability & Methodological Sensitivity',
        plainEnglish: 'Dataset completeness, robust core stability, and sensitivity across house frames and cusp margins',
        sliceKey: 'dependability',
        rendererViewId: 'dependability',
        archetype: 'evidence_ledger',
        availability: 'active',
        jyotishAliases: ['Data Dependability', 'Provenance', 'Completeness', 'Robust Core', 'True vs Mean Node', 'Sensitivity'],
      },
    ],
  },
  {
    id: 'workspace',
    label: 'Analytical Workspace',
    subtitle: 'Cross-entity comparison, traces & scenario testing',
    views: [
      {
        id: 'compare-entities',
        pillarId: 'workspace',
        categoryId: 'workspace',
        label: 'Compare Entities & Frame Overlay',
        title: 'Compare Entities & Perspective Overlay',
        plainEnglish: 'Compare planets or houses side by side and overlay Whole-Sign, Sripati, and KP house lenses',
        sliceKey: 'planets',
        rendererViewId: 'planets',
        archetype: 'workspace_tool',
        presetLens: 'compare',
        availability: 'active',
        jyotishAliases: ['Compare', 'Side-by-Side', 'Overlay', 'Whole Sign vs KP'],
      },
      {
        id: 'trace-analytical-findings',
        pillarId: 'workspace',
        categoryId: 'workspace',
        label: 'Trace Findings & Saved Views',
        title: 'Trace Analytical Findings & Saved Views',
        plainEnglish: 'Filter chart factors to inspect evidence trails and manage quick workspace bookmarks',
        sliceKey: 'overview',
        rendererViewId: 'synthesis',
        archetype: 'workspace_tool',
        presetLens: 'trace',
        availability: 'active',
        jyotishAliases: ['Lineage', 'Inspector', 'Evidence Trail', 'Bookmarks', 'Saved Views'],
      },
      {
        id: 'structural-experiments',
        pillarId: 'workspace',
        categoryId: 'workspace',
        label: 'What-If & Sensitivity Scenarios',
        title: 'Structural Experiments & Sensitivity Scenarios',
        plainEnglish: 'Stress-test strict vs comprehensive rules, alternative pathways, and structural resilience',
        sliceKey: 'structural',
        rendererViewId: 'criticality',
        archetype: 'workspace_tool',
        presetLens: 'experiments',
        availability: 'active',
        jyotishAliases: ['Scenarios', 'What-If', 'Structural Simulation', 'Strict vs Comprehensive'],
      },
    ],
  },
  {
    id: 'laboratory',
    label: 'Administrator Laboratory',
    subtitle: 'Internal model calibration & OAR workbench',
    adminOnly: true,
    views: [
      {
        id: 'experimental-model-comparison',
        pillarId: 'laboratory',
        categoryId: 'laboratory',
        label: 'Experimental Model Comparison',
        title: 'Experimental Model Comparison',
        plainEnglish: 'Unapproved experimental model evaluations quarantined from user-facing guidance',
        sliceKey: 'lab_models',
        rendererViewId: 'sandbox',
        archetype: 'laboratory',
        availability: 'active',
        jyotishAliases: ['Experimental Sandbox', 'PHI', 'AHI', 'PAI', 'YSI', 'DSI'],
        adminOnly: true,
      },
      {
        id: 'mathematical-refinement',
        pillarId: 'laboratory',
        categoryId: 'laboratory',
        label: 'Mathematical Refinement',
        title: 'Mathematical Refinement',
        plainEnglish: 'Zero-vs-null verification and sensitivity calibration workbench',
        sliceKey: 'lab_refinements',
        rendererViewId: 'refinements',
        archetype: 'laboratory',
        availability: 'active',
        jyotishAliases: ['Zero vs Null', 'Calibration', 'Refinement Workbench'],
        adminOnly: true,
      },
      {
        id: 'provider-comparison',
        pillarId: 'laboratory',
        categoryId: 'laboratory',
        label: 'Provider Comparison',
        title: 'Provider Comparison',
        plainEnglish: 'Cross-provider ephemeris, cusp midpoint, and Shadbala reconciliation diff',
        sliceKey: 'lab_refinements',
        rendererViewId: 'refinements',
        archetype: 'laboratory',
        defaultTab: 'provider-diff',
        availability: 'active',
        jyotishAliases: ['AstroWay', 'FreeAstroAPI', 'Shadbala Diff', 'Provider Diff'],
        adminOnly: true,
      },
      {
        id: 'outstanding-analytical-issues',
        pillarId: 'laboratory',
        categoryId: 'laboratory',
        label: 'Outstanding Analytical Issues',
        title: 'Outstanding Analytical Issues',
        plainEnglish: 'Open analytical refinement probes (OAR-01..10) & diagnostic register',
        sliceKey: 'lab_refinements',
        rendererViewId: 'refinements',
        archetype: 'laboratory',
        defaultTab: 'oar',
        availability: 'active',
        jyotishAliases: ['OAR-01', 'OAR-03', 'OAR-09', 'Open Refinements', 'Diagnostics'],
        adminOnly: true,
      },
    ],
  },
];

export const ALL_INTELLIGENCE_VIEWS: readonly IntelligenceViewDef[] =
  INTELLIGENCE_PILLARS.flatMap((p) => p.views);

const LEGACY_VIEW_ROUTE_MAP: Readonly<
  Record<string, { categoryId: ChartIntelligenceCategoryId; viewId: string }>
> = {
  // Legacy DEV08-B 7-pillar slugs & explicit overview/birth-chart anchors
  overview: { categoryId: 'overview', viewId: 'chart-intelligence-overview' },
  'birth-chart': { categoryId: 'birth-chart', viewId: 'birth-chart-full' },
  kundli: { categoryId: 'birth-chart', viewId: 'birth-chart-full' },
  synthesis: { categoryId: 'overview', viewId: 'chart-intelligence-overview' },
  dependability: { categoryId: 'evidence', viewId: 'birth-data-dependability' },
  planets: { categoryId: 'planets', viewId: 'planetary-comparison-matrix' },
  ascendant: { categoryId: 'ascendant', viewId: 'ascendant-profile' },
  houses: { categoryId: 'houses', viewId: 'house-overview' },
  vargas: { categoryId: 'divisional', viewId: 'cross-divisional-comparison' },
  dispositors: { categoryId: 'relational', viewId: 'dispositor-networks' },
  criticality: { categoryId: 'structural', viewId: 'criticality-bottlenecks' },
  'yogas-doshas': { categoryId: 'yogas', viewId: 'qualified-yoga-inventory' },
  yogas_doshas: { categoryId: 'yogas', viewId: 'qualified-yoga-inventory' },
  modifications: { categoryId: 'doshas', viewId: 'cancellation-mitigation' },
  conflicts: { categoryId: 'evidence', viewId: 'conflict-reconciliation' },
  convergence: { categoryId: 'evidence', viewId: 'conflict-reconciliation' },
  pathways: { categoryId: 'functional', viewId: 'functional-expression-pathways' },
  deliverability: { categoryId: 'functional', viewId: 'functional-expression-pathways' },
  domains: { categoryId: 'domains', viewId: 'life-domain-overview' },
  clocks: { categoryId: 'timing', viewId: 'current-period-overview' },
  temporal: { categoryId: 'timing', viewId: 'current-period-overview' },
  timing: { categoryId: 'timing', viewId: 'current-period-overview' },
  windows: { categoryId: 'timing', viewId: 'convergence-and-windows' },
  verification: { categoryId: 'timing', viewId: 'current-period-overview' },
  sandbox: { categoryId: 'laboratory', viewId: 'experimental-model-comparison' },
  lab_models: { categoryId: 'laboratory', viewId: 'experimental-model-comparison' },
  refinements: { categoryId: 'laboratory', viewId: 'mathematical-refinement' },
  lab_refinements: { categoryId: 'laboratory', viewId: 'mathematical-refinement' },

  // Consolidated Phase-1 retired view slugs (100% backward-compatible redirects)
  'natal-structural-signature': { categoryId: 'structural', viewId: 'dominant-planetary-cores' },
  'chart-highlights-contrasts': { categoryId: 'evidence', viewId: 'conflict-reconciliation' },
  'data-coverage-reliability': { categoryId: 'evidence', viewId: 'birth-data-dependability' },
  'lagnesh-analysis': { categoryId: 'ascendant', viewId: 'ascendant-profile' },
  'sun-moon-ascendant-comparison': { categoryId: 'ascendant', viewId: 'ascendant-profile' },
  'planetary-overview': { categoryId: 'planets', viewId: 'planetary-comparison-matrix' },
  'planetary-health-profiles': { categoryId: 'planets', viewId: 'planetary-comparison-matrix' },
  'strength-capacity-rankings': { categoryId: 'planets', viewId: 'planetary-comparison-matrix' },
  'planetary-resilience': { categoryId: 'planets', viewId: 'planetary-vulnerabilities' },
  'functional-deliverability': { categoryId: 'functional', viewId: 'responsibility-matrix' },
  'house-comparison-matrix': { categoryId: 'houses', viewId: 'house-overview' },
  'house-strength-profiles': { categoryId: 'houses', viewId: 'house-overview' },
  'house-vulnerability-profiles': { categoryId: 'houses', viewId: 'house-overview' },
  'house-interconnection-matrix': { categoryId: 'relational', viewId: 'influence-footprints' },
  'stellar-lord-dependencies': { categoryId: 'relational', viewId: 'dispositor-networks' },
  'yoga-potency-integrity': { categoryId: 'yogas', viewId: 'qualified-yoga-inventory' },
  'yoga-participant-analysis': { categoryId: 'yogas', viewId: 'qualified-yoga-inventory' },
  'yoga-modifications': { categoryId: 'yogas', viewId: 'shared-yoga-mechanisms' },
  'yoga-activation': { categoryId: 'timing', viewId: 'period-lord-deliverability' },
  'dosha-severity-integrity': { categoryId: 'doshas', viewId: 'dosha-inventory' },
  'residual-constraints': { categoryId: 'doshas', viewId: 'cancellation-mitigation' },
  'dosha-activation': { categoryId: 'timing', viewId: 'period-lord-deliverability' },
  'aspect-intelligence': { categoryId: 'relational', viewId: 'planetary-relationship-matrix' },
  'dependency-chains': { categoryId: 'relational', viewId: 'dispositor-networks' },
  'cross-house-relationships': { categoryId: 'relational', viewId: 'influence-footprints' },
  'structural-authority': { categoryId: 'structural', viewId: 'dominant-planetary-cores' },
  'dependency-concentration': { categoryId: 'structural', viewId: 'dominant-planetary-cores' },
  'emergent-chart-patterns': { categoryId: 'structural', viewId: 'dominant-planetary-cores' },
  'alternative-pathways': { categoryId: 'structural', viewId: 'criticality-bottlenecks' },
  'structural-resilience': { categoryId: 'structural', viewId: 'criticality-bottlenecks' },
  'divisional-overview': { categoryId: 'divisional', viewId: 'cross-divisional-comparison' },
  'planetary-divisional-profiles': { categoryId: 'divisional', viewId: 'cross-divisional-comparison' },
  'vargottama-dignity': { categoryId: 'divisional', viewId: 'reinforcement-contradictions' },
  'potential-vs-deliverability': { categoryId: 'functional', viewId: 'responsibility-matrix' },
  'prerequisites-limitations': { categoryId: 'functional', viewId: 'functional-expression-pathways' },
  'configuration-activation': { categoryId: 'timing', viewId: 'period-lord-deliverability' },
  'multi-clock-comparison': { categoryId: 'timing', viewId: 'convergence-and-windows' },
  'transit-relationships': { categoryId: 'timing', viewId: 'current-period-overview' },
  'temporal-windows': { categoryId: 'timing', viewId: 'convergence-and-windows' },
  'supporting-constraining-evidence': { categoryId: 'evidence', viewId: 'conflict-reconciliation' },
  'modification-ledger': { categoryId: 'evidence', viewId: 'conflict-reconciliation' },
  'robust-natal-core': { categoryId: 'evidence', viewId: 'birth-data-dependability' },
  'methodological-sensitivity': { categoryId: 'evidence', viewId: 'birth-data-dependability' },
  'overlay-analytical-perspectives': { categoryId: 'workspace', viewId: 'compare-entities' },
  'saved-workspaces': { categoryId: 'workspace', viewId: 'trace-analytical-findings' },
};

const LEGACY_PILLAR_ROUTE_MAP: Readonly<Record<string, ChartIntelligenceCategoryId>> = {
  kundli: 'birth-chart',
  entities: 'planets',
  configurations: 'yogas',
  deliverability: 'functional',
  temporal: 'timing',
  houses: 'houses',
  'yogas & doshas': 'yogas',
  dispositors: 'relational',
};

export function resolvePillarAndView(
  pillarParam?: string,
  viewParam?: string,
  allowLab = false
): { pillar: IntelligencePillarDef; view: IntelligenceViewDef } {
  const availablePillars = INTELLIGENCE_PILLARS.filter((p) => !p.adminOnly || allowLab);
  const normPillar = String(pillarParam || '').trim().toLowerCase();
  const normView = String(viewParam || '').trim().toLowerCase();

  // 1. Direct match on the 16 categories + destination slugs
  const directPillar = availablePillars.find((p) => p.id === normPillar);
  if (directPillar) {
    const exactView = directPillar.views.find((v) => v.id === normView);
    if (exactView) {
      return { pillar: directPillar, view: exactView };
    }
    if (normView && LEGACY_VIEW_ROUTE_MAP[normView]) {
      const mapped = LEGACY_VIEW_ROUTE_MAP[normView];
      const mappedPillar = availablePillars.find((p) => p.id === mapped.categoryId);
      if (mappedPillar) {
        const mappedView =
          mappedPillar.views.find((v) => v.id === mapped.viewId) || mappedPillar.views[0];
        return { pillar: mappedPillar, view: mappedView };
      }
    }
    return { pillar: directPillar, view: directPillar.views[0] };
  }

  // 2. Match via legacy view ID (e.g. /overview/dependability, /entities/houses, /configurations/yogas-doshas)
  if (normView && LEGACY_VIEW_ROUTE_MAP[normView]) {
    const mapped = LEGACY_VIEW_ROUTE_MAP[normView];
    const targetPillar = availablePillars.find((p) => p.id === mapped.categoryId);
    if (targetPillar) {
      const targetView =
        targetPillar.views.find((v) => v.id === mapped.viewId) || targetPillar.views[0];
      return { pillar: targetPillar, view: targetView };
    }
  }

  // 3. Match any destination slug directly even if pillar param differed
  if (normView) {
    for (const p of availablePillars) {
      const found = p.views.find((v) => v.id === normView);
      if (found) return { pillar: p, view: found };
    }
  }

  // 4. Fallback via legacy pillar name
  if (normPillar && LEGACY_PILLAR_ROUTE_MAP[normPillar]) {
    const mappedCat = availablePillars.find(
      (p) => p.id === LEGACY_PILLAR_ROUTE_MAP[normPillar]
    );
    if (mappedCat) {
      return { pillar: mappedCat, view: mappedCat.views[0] };
    }
  }

  // Bare /app/intelligence MUST explicitly default to Overview (not INTELLIGENCE_PILLARS[0], which is Birth Chart)
  const defaultOverviewPillar =
    availablePillars.find((p) => p.id === 'overview') || availablePillars[0];
  const defaultOverviewView =
    defaultOverviewPillar.views.find((v) => v.id === 'chart-intelligence-overview') ||
    defaultOverviewPillar.views[0];
  return { pillar: defaultOverviewPillar, view: defaultOverviewView };
}

export type EpistemicCategoryCode =
  | 'verified'
  | 'classical'
  | 'a08_vector'
  | 'experimental'
  | 'approved'
  | 'blocked'
  | 'provisional';

export interface EpistemicEnvelopeClient {
  epistemicCategory: string;
  epistemicLabel: string;
  measurementState: 'measured' | 'provisional' | 'missing' | 'not_applicable';
  trustCeiling: string;
  empiricalStatus: 'not_validated';
  compositeAuthorized: false;
  conventionTags: string[];
  caveats: string[];
}

export function normalizeEpistemicCategory(
  envelope?: Partial<EpistemicEnvelopeClient> | null,
  explicit?: EpistemicCategoryCode
): EpistemicCategoryCode {
  if (explicit) return explicit;
  if (!envelope) return 'classical';
  const rawRecord = envelope as Record<string, unknown>;
  const cat = String(envelope.epistemicCategory || rawRecord.category || '').toLowerCase();
  const state = String(envelope.measurementState || '').toLowerCase();
  const trust = String(envelope.trustCeiling || '').toLowerCase();

  if (state === 'missing' || state === 'not_applicable' || trust === 'blocked') return 'blocked';
  if (cat.includes('experimental') || cat.includes('sandbox')) return 'experimental';
  if (cat.includes('approved') || cat.includes('model')) return 'approved';
  if (cat.includes('vector') || cat.includes('multidimensional')) return 'a08_vector';
  if (state === 'provisional' || trust === 'provisional' || cat.includes('provisional')) return 'provisional';
  if (cat.includes('verified') || trust === 'usable' || trust === 'verified') return 'verified';
  return 'classical';
}

export interface BridgeProvenanceClient {
  bridgeStatus: 'full_canonical' | 'partial_bridged' | 'insufficient_inputs';
  provenanceSource: string;
  upgradedStrengthLocally: boolean;
  canonicalStrengthStatus: 'verified_local' | 'provisional_local' | 'blocked_missing_inputs';
  nodeConvention: 'mean' | 'true' | 'unspecified';
  ayanamsa: string;
  houseFrameSupport: {
    wholeSign: boolean;
    sripati: boolean;
    placidusKp: boolean;
  };
  missingInputs: string[];
  caveats: string[];
  datasetReadiness: {
    minimumChartReady: boolean;
    comprehensiveFoundationalReady: boolean;
    completenessRatio: number;
  };
}

export interface IntelligenceProfileMeta {
  id: string;
  name: string;
  short_name?: string | null;
  is_default: boolean;
  birth_date: string;
  birth_time: string;
  birth_city: string;
  birth_state?: string | null;
  birth_country: string;
  latitude: number;
  longitude: number;
  timezone_offset: number;
  is_activated: boolean;
  updated_at: string;
}

export interface IntelligenceCacheMeta {
  engineBundleVersion: string;
  natalCacheIdentityHash: string;
  temporalCacheIdentityHash: string;
  cacheTier: 'memory_hit' | 'supabase_hit' | 'computed_fresh';
  natalReusedFromCache: boolean;
  computedAtUtc: string;
}

export interface IntelligenceSummaryResponse {
  profile: IntelligenceProfileMeta;
  access: {
    tier: 'personal' | 'pro' | 'guru';
    isAdmin: boolean;
    canViewStandardIntelligence: boolean;
    canToggleLaboratoryMode: boolean;
  };
  laboratoryActive: boolean;
  bridge: BridgeProvenanceClient;
  cache: IntelligenceCacheMeta;
  canonicalComposites: {
    compositeAuthorized: false;
    [key: string]: null | false;
  };
  overview: Record<string, unknown>;
}

export interface IntelligenceSliceResponse {
  profileId: string;
  sliceKey: ChartIntelligenceSliceKey;
  targetDateIso: string;
  houseFrame: ChartIntelligenceHouseFrame;
  laboratoryActive: boolean;
  epistemic: EpistemicEnvelopeClient;
  cache: IntelligenceCacheMeta;
  data: Record<string, unknown>;
}

export interface LineageInspectionPayloadClient {
  entityRef: string;
  target: {
    id: string;
    label: string;
    entityType: string;
    subtitle: string;
  };
  epistemic: EpistemicEnvelopeClient;
  metricDefinition: {
    summary: string;
    measurementState: string;
    trustCeiling: string;
    conventionBindings: string[];
  };
  evidenceObservations: Array<{
    evidenceId: string;
    code: string;
    label: string;
    valueSummary: string;
    sourceDataset: string;
    trust: string;
  }>;
  supportingVsConstraining: {
    supporting: Array<{ label: string; detail: string; weightOrScore?: number | null }>;
    constraining: Array<{ label: string; detail: string; weightOrScore?: number | null }>;
  };
  modificationTrail: Array<{
    mechanismId: string;
    ruleType: 'I05_cancellation' | 'I06_independent_compensation' | 'attenuation' | 'none';
    description: string;
    preState: string;
    postState: string;
  }>;
  mathematicalScaleRules: {
    scaleRange: string;
    compositeAuthorized: false;
    compositeNote: string;
    guardRules: string[];
  };
  dependabilityAndCaveats: {
    issuesTriggered: string[];
    sensitivityNotes: string[];
    oarRefs: string[];
  };
  crossLinks: Array<{
    label: string;
    pillar: ChartIntelligencePillarId | string;
    view: ChartIntelligenceViewId | ChartIntelligenceSliceKey;
    entityRef?: string;
  }>;
}

export const JYOTISH_TERM_GLOSSARY: Readonly<Record<string, string>> = {
  Lagna: 'Rising sign at birth — foundational structural anchor',
  Lagnesh: 'Ruler of the Ascendant sign',
  Mahadasha: 'Major planetary life-chapter cycle',
  Antardasha: 'Secondary sub-period inside a Mahadasha',
  Pratyantardasha: 'Fine-grained timing phase inside an Antardasha',
  Gochar: 'Current planetary transit movement in the sky',
  Navamsa: 'D9 divisional chart showing inner resilience & partnership alignment',
  Shadbala: 'Classical six-fold planetary strength measured in Rupas',
  Bhavabala: 'Classical house strength measured in Virupas & Rupas',
  Sarvashtakavarga: 'Combined 12-house point tally (SAV bindus) measuring house support',
  'Neecha Bhanga': 'Classical cancellation/redemption of a planet’s debilitation',
  'KP Sub-Lord': 'Micro-division ruler determining house delivery in KP astrology',
  Dispositor: 'Sign ruler receiving and channeling a planet’s energy',
  Parivartana: 'Mutual sign exchange linking two planets across houses',
};

export function formatShortSign(sign: unknown): string {
  return typeof sign === 'string' && sign.trim() ? sign.trim() : '—';
}

export function formatNumber(val: unknown, decimals = 2): string {
  if (typeof val === 'number' && Number.isFinite(val)) {
    return val.toFixed(decimals);
  }
  return '—';
}

export function sliceKeyToRoute(
  key: ChartIntelligenceSliceKey
): { pillar: ChartIntelligenceCategoryId; view: ChartIntelligenceViewId } {
  if (key === 'overview') {
    return { pillar: 'overview', view: 'chart-intelligence-overview' };
  }
  const mapped = LEGACY_VIEW_ROUTE_MAP[key];
  if (mapped) return { pillar: mapped.categoryId, view: mapped.viewId };
  const found = ALL_INTELLIGENCE_VIEWS.find(
    (v) => v.categoryId !== 'birth-chart' && v.sliceKey === key
  );
  if (found) return { pillar: found.categoryId, view: found.id };
  return { pillar: 'overview', view: 'chart-intelligence-overview' };
}

// ─── Phase 6 Admin Laboratory Client Interfaces ──────────────────────────────
export interface LabPhiPlanetEvaluationClient {
  planet: string;
  entityRef: string;
  dimensions: {
    'PH-D01': number | null;
    'PH-D02': number | null;
    'PH-D03': number | null;
    'PH-D04': number | null;
    'PH-D05': number | null;
  };
  phiC3Hyb50: number | null;
  phiC3W25Sensitivity: number | null;
  phiC5FlrHyb: number | null;
  floorDelta: number | null;
  a01: number | null;
  a02: number | null;
  partialDiagnosticWithoutShadbala: number | null;
  sunIssue5Delta: number | null;
  blockedReason: string | null;
}

export interface LabAhiEvaluationClient {
  entityRef: 'ascendant:Ascendant';
  lagneshPlanet: string | null;
  canonicalCompositeAhi: null;
  corePresetAWeights: readonly number[];
  corePresetBWeights: readonly number[];
  coreInputs: {
    ahD01SafetyMargin: number | null;
    ahD02LagneshPhiA01: number | null;
    ahD03H1NonOverlap: number | null;
    ahD04AlignPathways: number | null;
    ahD05KendraTrikona: number | null;
    ahD06DciConcentration: number | null;
    ahD08Resilience: number | null;
  };
  ahiPresetA: number | null;
  ahiPresetB: number | null;
  oar09Delta: number | null;
  partialProxyWithoutLagneshShadbala: number | null;
  flat6BaselineNoLagnesh: number | null;
  blockedReason: string | null;
}

export interface LabPaiSubjectEvaluationClient {
  subject: string;
  entityRef: string;
  isNode: boolean;
  authInputs: Record<string, number | null>;
  infInputs: Record<string, number | null>;
  paiAuthA01: number | null;
  paiAuthGovSensitivity: number | null;
  paiInfA02: number | null;
}

export interface LabYsiConfigEvaluationClient {
  entityRef: string;
  configurationId: string;
  name: string;
  qualificationState: string;
  conditionCoverageRatio: number;
  isClusterPrimary: boolean;
  dimensions: {
    ysD02Normalized: number | null;
    ysD02RawRatio: number | null;
    ysD03Normalized: number | null;
    ysD04Normalized: number | null;
    ysD07Distinct: number | null;
  };
  ysiGatedHyb50: number | null;
  blockedReason: string | null;
}

export interface LabDsiConfigEvaluationClient {
  entityRef: string;
  configurationId: string;
  name: string;
  qualificationState: string;
  residualStatus: string;
  rawDsD02: number | null;
  origNorm: number | null;
  residualNormM0: number | null;
  residualNormPartialProbeM40: number | null;
  hasI05Cancellation: boolean;
  hasI06Compensation: boolean;
  blockedReason: string | null;
}

export interface LabHouseEvaluationClient {
  houseNumber: number;
  entityRef: string;
  lordPlanet: string | null;
  lordCapacityNorm: number | null;
  digPlusDrishtiVirupas: number | null;
  digDrishtiNorm: number | null;
  bhavabalaVirupas: number | null;
  savBindus: number | null;
  savNorm: number | null;
  hsNonOverlap352540: number | null;
  hsComb6040: number | null;
  delta6040MinusNonOverlap: number | null;
  constrainingChannelsCount: number;
  residualConstraintsCount: number;
  blockedReason: string | null;
}

export interface LabExperimentalModelsEvaluationClient {
  registerVersion: string;
  canonicalComposites: Record<string, null | false>;
  empiricalStatus: 'not_validated';
  phiByPlanet: Record<string, LabPhiPlanetEvaluationClient>;
  nciNodes: Array<{
    node: 'Rahu' | 'Ketu';
    entityRef: string;
    canonicalCompositeNci: null;
    shadbalaAndBavFabricated: false;
    nodeConvention: string;
    dimensionCount: number;
  }>;
  ahi: LabAhiEvaluationClient;
  paiBySubject: Record<string, LabPaiSubjectEvaluationClient>;
  ysiByConfig: LabYsiConfigEvaluationClient[];
  dsiByConfig: LabDsiConfigEvaluationClient[];
  houses: LabHouseEvaluationClient[];
  houseParetoGroupIds: string[][];
}

export interface OarDiagnosticProbeClient {
  issueId: string;
  title: string;
  affectedFamilies: string[];
  status: string;
  triggered: boolean;
  severity: 'active_on_chart' | 'informational' | 'blocked_missing_inputs';
  summary: string;
  liveChartFinding: string;
  affectedEntityRefs: string[];
  metrics: Record<string, string | number | boolean | null>;
  beforeAfterDelta: {
    baselineLabel: string;
    baselineValue: number | null;
    alternativeLabel: string;
    alternativeValue: number | null;
    delta: number | null;
  } | null;
}

export interface ZeroVsNullAuditClient {
  auditId: string;
  family: string;
  title: string;
  subjectRef: string;
  zeroBehaviorExpected: string;
  nullBehaviorExpected: string;
  observedZeroValue: number | null;
  observedNullValue: number | null;
  distinctionVerified: boolean;
  notes: string;
}

export interface LabPlanetOverlayEntryClient {
  entityRef: string;
  phiC3Hyb50: number | null;
  phiC5FlrHyb: number | null;
  paiAuthA01: number | null;
  paiInfA02: number | null;
  oarPins: string[];
  blockedReason: string | null;
}

export interface LabHouseOverlayEntryClient {
  entityRef: string;
  hsNonOverlap352540: number | null;
  hsComb6040: number | null;
  delta: number | null;
  oarPins: string[];
  blockedReason: string | null;
}

export interface LabConfigOverlayEntryClient {
  entityRef: string;
  polarClass: 'yoga' | 'dosha';
  experimentalScore: number | null;
  secondaryLabel: string | null;
  oarPins: string[];
  blockedReason: string | null;
}

export interface LabProviderDiffReportClient {
  profileId: string;
  generatedAtUtc: string;
  zeroLiveApiCalls: true;
  empiricalStatus: 'not_validated';
  canonicalCompositesAuthorized: false;
  availableSnapshots: {
    localV2Canonical: boolean;
    savedLegacyChartJson: boolean;
    cachedAstroWaySession: {
      sessionId: string;
      status: string;
      successfulCount: number;
      totalPlannedCount: number;
    } | null;
    cachedFreeAstroApiSummary: boolean;
  };
  canonicalStrengthSummary: {
    chartFingerprint: string;
    empiricalStatus: string;
    empiricalBadgeText: string;
    houseGeometrySummary: {
      canonicalHouseSystem: string;
      sripatiVsAstroWayHouse1Swing: {
        sripatiSign: string | null;
        sripatiLord: string | null;
        sripatiMadhyaDeg: number | null;
        astroWayPlacidusMidpointSign: string | null;
        astroWayPlacidusMidpointLord: string | null;
        astroWayPlacidusMidpointMadhyaDeg: number | null;
        bhavadhipatiSwingVirupas: number | null;
      };
    };
    providerVsCanonicalComparison: {
      discrepancyCountsByCategory?: Record<string, number>;
      alignmentChecklist?: Array<{
        itemId: string;
        label: string;
        status: string;
        notes: string;
      }>;
      deltaRows?: Array<{
        entityType: string;
        entityId: string;
        component: string;
        referenceProvider: string;
        canonicalValue: number | string | null;
        referenceValue: number | string | null;
        deltaVirupas: number | null;
      }>;
    };
    issueRegisterDispositions: Array<{
      issueNumber: number;
      title: string;
      disposition: string;
      verifiedObservations: string;
      openExternalBoundary: string;
    }>;
  } | null;
  shadbalaReconciliation: {
    authoritativeDesignation: string;
    sunThresholdInvestigation?: {
      providerSunRupas: number | null;
      ratioAt5_0Threshold: number | null;
      ratioAt6_5Threshold: number | null;
      flipsPassFailStatus: boolean;
    };
    perPlanet?: Array<{
      planet: string;
      provider: {
        totalVirupas: number;
        rupas: number;
        ratio: number;
        cheshtaBala: number | null;
      } | null;
      legacyLocal: {
        totalVirupas: number;
        rupas: number;
        ratio: number;
        chestaBala: number;
      } | null;
      deltas?: {
        totalVirupasProviderMinusLocal: number | null;
        ratioProviderMinusLocal: number | null;
      };
    }>;
    methodologicalInvestigation?: {
      cheshtaBalaZeroLuminaries?: {
        detectedOnProvider: boolean;
        sunProviderCheshta: number | null;
        moonProviderCheshta: number | null;
        ishtaKashtaImpactNote: string;
      };
    };
  } | null;
  limitations: string[];
}
