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
  | 'foundations'
  | 'planets'
  | 'houses'
  | 'yogas-doshas'
  | 'structure'
  | 'divisional'
  | 'potential'
  | 'domains'
  | 'timing'
  | 'reliability'
  | 'tools'
  | 'laboratory'
  // Backward-compatible legacy 17-category aliases
  | 'ascendant'
  | 'signs-nakshatras'
  | 'yogas'
  | 'doshas'
  | 'relational'
  | 'structural'
  | 'functional'
  | 'evidence'
  | 'workspace';

/** Backward-compatible pillar identifier union (supports 13+1 canonical modules + legacy 17/7-pillar slugs) */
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
  labLabel?: string;
  title: string;
  labTitle?: string;
  plainEnglish: string;
  labPlainEnglish?: string;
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
  labLabel?: string;
  subtitle: string;
  labSubtitle?: string;
  adminOnly?: boolean;
  views: IntelligenceViewDef[];
}

export function getPillarLabel(pillar: IntelligencePillarDef, isLabMode = false): string {
  return isLabMode && pillar.labLabel ? pillar.labLabel : pillar.label;
}

export function getPillarSubtitle(pillar: IntelligencePillarDef, isLabMode = false): string {
  return isLabMode && pillar.labSubtitle ? pillar.labSubtitle : pillar.subtitle;
}

export function getViewLabel(view: IntelligenceViewDef, isLabMode = false): string {
  return isLabMode && view.labLabel ? view.labLabel : view.label;
}

export function getViewTitle(view: IntelligenceViewDef, isLabMode = false): string {
  return isLabMode && view.labTitle ? view.labTitle : view.title;
}

export function getViewPlainEnglish(view: IntelligenceViewDef, isLabMode = false): string {
  return isLabMode && view.labPlainEnglish ? view.labPlainEnglish : view.plainEnglish;
}

export const INTELLIGENCE_PILLARS: readonly IntelligencePillarDef[] = [
  {
    id: 'birth-chart',
    label: 'Birth Chart',
    subtitle: 'Traditional Kundli, D1–D60 charts, classical tables & calculations',
    views: [
      {
        id: 'birth-chart-full',
        pillarId: 'birth-chart',
        categoryId: 'birth-chart',
        label: 'Full Birth Chart',
        title: 'Full Birth Chart',
        plainEnglish:
          'Complete original Kundli in North & South styles, all 16 divisional charts, KP cusps, Vimshottari & Chara Dashas, Ashtakavarga, Shadbala, Jaimini, Lal Kitab, Western wheel, and exports',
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
  /**
   * IA03 Flagship Redesign Status:
   * - Completed: `overview` (Overview, Structural Signature, Highlights & Contrasts, Reliability),
   *              `planets` (Strength & Health, Planet Explorer, Authority & Influence, Vulnerabilities & Resilience),
   *              `houses` (House Strength, House Lords & Frames, House Explorer).
   * - Pending Owner Review Gate (IA04): remaining 10 modules unchanged.
   */
  {
    id: 'overview',
    label: 'Chart Overview',
    subtitle: 'Executive summary, structural signature, highlights & reliability',
    views: [
      {
        id: 'chart-intelligence-overview',
        pillarId: 'overview',
        categoryId: 'overview',
        label: 'Overview',
        labLabel: 'Chart Intelligence Overview',
        title: 'Chart Overview & Synthesis',
        plainEnglish:
          'Foundational chart anchors, planetary capacity rankings, governance hubs, key highlights, and life-domain signals',
        sliceKey: 'overview',
        rendererViewId: 'synthesis',
        archetype: 'overview',
        availability: 'active',
        jyotishAliases: [
          'Overview',
          'Lagna',
          'Rashi',
          'Mahadasha',
          'Summary',
          'Executive Synthesis',
          'Structural Signature',
          'Highlights',
          'Reliability',
        ],
      },
    ],
  },
  {
    id: 'foundations',
    label: 'Chart Foundations',
    subtitle: 'Ascendant & Lagnesh, Kendra & Trikona, signs, Nakshatras & degrees',
    views: [
      {
        id: 'ascendant-profile',
        pillarId: 'foundations',
        categoryId: 'foundations',
        label: 'Ascendant & Lagnesh',
        title: 'Ascendant & Lagnesh Profile',
        plainEnglish:
          'Rising sign degree, Nakshatra, Lagnesh ruler condition, and Sun–Moon–Ascendant triad',
        sliceKey: 'ascendant',
        rendererViewId: 'ascendant',
        archetype: 'entity_explorer',
        availability: 'active',
        jyotishAliases: [
          'Lagna',
          'Lagnesh',
          'Udaya Lagna',
          'Rising Sign',
          'Chart Ruler',
          'Sun Moon Ascendant',
        ],
      },
      {
        id: 'ascendant-health',
        pillarId: 'foundations',
        categoryId: 'foundations',
        label: 'Ascendant Health',
        labLabel: 'Ascendant Health (8D AHI)',
        title: 'Ascendant Health & Resilience',
        plainEnglish:
          'Multi-dimensional vitality, sign boundary margin, and structural coherence of the rising house',
        labPlainEnglish:
          '8D AHI vitality profile, boundary safety margin, and structural coherence of House 1',
        sliceKey: 'ascendant',
        rendererViewId: 'ascendant',
        archetype: 'entity_explorer',
        presetLens: 'health',
        availability: 'active',
        jyotishAliases: ['Lagna Bala', 'Ascendant Strength', 'Tanu Bhava', 'House 1', 'AHI', '8D AHI'],
      },
      {
        id: 'kendra-trikona-architecture',
        pillarId: 'foundations',
        categoryId: 'foundations',
        label: 'Kendra & Trikona',
        title: 'Kendra & Trikona Architecture',
        plainEnglish:
          'Angular pillars (1, 4, 7, 10) and trinal pillars (1, 5, 9) supporting chart action and purpose',
        sliceKey: 'ascendant',
        rendererViewId: 'ascendant',
        archetype: 'network',
        presetLens: 'kendra_trikona',
        availability: 'active',
        jyotishAliases: ['Kendra', 'Trikona', 'Angles', 'Trines', 'House 1 4 7 10 5 9'],
      },
      {
        id: 'sign-occupancy-governance',
        pillarId: 'foundations',
        categoryId: 'foundations',
        label: 'Signs & Elements',
        title: 'Signs, Elements, Modalities & Sect',
        plainEnglish:
          'Planetary balance across Rashis, elements, modalities, hemispheres, and day/night chart sect',
        sliceKey: 'vargas',
        rendererViewId: 'vargas',
        archetype: 'matrix',
        presetLens: 'sign_governance',
        availability: 'active',
        jyotishAliases: [
          'Rashi',
          'Elements',
          'Modalities',
          'Sect',
          'Hemispheres',
          'Fire Earth Air Water',
        ],
      },
      {
        id: 'nakshatra-distribution',
        pillarId: 'foundations',
        categoryId: 'foundations',
        label: 'Nakshatras & Degrees',
        title: 'Nakshatras, Padas & Degree Boundaries',
        plainEnglish:
          'Lunar mansion placements, padas, Navatara cycles, sign-edge Sandhi/Gandanta cusps, and degree margins',
        sliceKey: 'vargas',
        rendererViewId: 'vargas',
        archetype: 'matrix',
        presetLens: 'nakshatras',
        availability: 'active',
        jyotishAliases: [
          'Nakshatra',
          'Pada',
          'Janma Nakshatra',
          'Tara',
          'Navatara',
          '27 Stars',
          'Star Lord',
          'Sandhi',
          'Gandanta',
          'Rashi Sandhi',
          'Degrees',
          'Avastha',
          'Boundaries',
        ],
      },
    ],
  },
  {
    id: 'planets',
    label: 'Planets',
    subtitle: 'Strength & health, individual explorer, authority & resilience',
    views: [
      {
        id: 'planetary-comparison-matrix',
        pillarId: 'planets',
        categoryId: 'planets',
        label: 'Strength & Health',
        title: 'Planetary Strength & Health Matrix',
        plainEnglish:
          'Compare all 9 Grahas across Shadbala, Ashtakavarga, Vimshopaka, multidimensional health, and nodal axis context',
        sliceKey: 'planets',
        rendererViewId: 'planets',
        archetype: 'matrix',
        availability: 'active',
        jyotishAliases: [
          'Navagraha',
          'Shadbala',
          'Ashtakavarga',
          'Vimshopaka',
          'Dignity',
          'Graha Table',
          'Health Profiles',
          'PHI',
          'NCI',
        ],
      },
      {
        id: 'planet-by-planet-explorer',
        pillarId: 'planets',
        categoryId: 'planets',
        label: 'Planet Explorer',
        title: 'Planet-by-Planet Explorer',
        plainEnglish:
          'Focused inspection of individual Graha coordinates, strength, footprint, and supporting evidence',
        sliceKey: 'planets',
        rendererViewId: 'planets',
        archetype: 'entity_explorer',
        presetLens: 'explorer',
        availability: 'active',
        jyotishAliases: [
          'Sun',
          'Moon',
          'Mars',
          'Mercury',
          'Jupiter',
          'Venus',
          'Saturn',
          'Rahu',
          'Ketu',
          '10-lens',
        ],
      },
      {
        id: 'authority-influence-rankings',
        pillarId: 'planets',
        categoryId: 'planets',
        label: 'Authority & Influence',
        labLabel: 'Authority & Influence (PAI)',
        title: 'Planetary Authority & Influence',
        plainEnglish:
          'House governance reach, dispositor weight, and structural prominence kept distinct from intrinsic strength',
        sliceKey: 'planets',
        rendererViewId: 'planets',
        archetype: 'matrix',
        presetLens: 'authority_rankings',
        availability: 'active',
        jyotishAliases: [
          'Karaka',
          'Atmakaraka',
          'Amatyakaraka',
          'Lordship',
          'Centrality',
          'PAI',
          'Vectors',
        ],
      },
      {
        id: 'planetary-vulnerabilities',
        pillarId: 'planets',
        categoryId: 'planets',
        label: 'Vulnerabilities & Resilience',
        title: 'Planetary Vulnerabilities & Resilience',
        plainEnglish:
          'Combustion, dignity strain, and boundary watchpoints alongside D9 resilience and benefic backing',
        sliceKey: 'planets',
        rendererViewId: 'planets',
        archetype: 'matrix',
        presetLens: 'vulnerabilities',
        availability: 'active',
        jyotishAliases: [
          'Neecha',
          'Affliction',
          'Combustion',
          'Asta',
          'Vargottama',
          'Resilience',
          'Protection',
        ],
      },
    ],
  },
  {
    id: 'houses',
    label: 'Houses',
    subtitle: 'Twelve Bhavas, house lords & Whole-Sign / Sripati / KP frames',
    views: [
      {
        id: 'house-overview',
        pillarId: 'houses',
        categoryId: 'houses',
        label: 'House Strength',
        title: 'House Strength & Watchpoints',
        plainEnglish:
          'Twelve houses evaluated across Whole-Sign, Sripati, and KP Placidus frames with Bhavabala and SAV',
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
        label: 'House Lords & Frames',
        title: 'House Lords & Frame Shifts',
        plainEnglish:
          'Where each house ruler sits, how Whole-Sign vs Sripati/KP cusps shift placements, and outcome channels',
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
        label: 'House Explorer',
        title: 'House-by-House Explorer',
        plainEnglish:
          'Open full evidence, cusp sub-lords, occupants, and cross-frame details for any individual house',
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
    id: 'yogas-doshas',
    label: 'Yogas & Doshas',
    subtitle: 'Benefic combinations, overlapping clusters, afflictions & mitigations',
    views: [
      {
        id: 'qualified-yoga-inventory',
        pillarId: 'yogas-doshas',
        categoryId: 'yogas-doshas',
        label: 'Yogas & Potency',
        title: 'Yogas, Potency & Participants',
        plainEnglish:
          'Benefic combinations verified with participant strength, condition, and qualification integrity',
        sliceKey: 'yogas_doshas',
        rendererViewId: 'yogas-doshas',
        archetype: 'matrix',
        presetLens: 'yogas',
        availability: 'active',
        jyotishAliases: [
          'Raja Yoga',
          'Dhana Yoga',
          'Pancha Mahapurusha',
          'Gajakesari',
          'Budhaditya',
          'Potency',
          'YSI',
        ],
      },
      {
        id: 'shared-yoga-mechanisms',
        pillarId: 'yogas-doshas',
        categoryId: 'yogas-doshas',
        label: 'Yoga Clusters',
        title: 'Shared Yoga Mechanisms & Clusters',
        plainEnglish:
          'Overlapping formation clusters grouped transparently so repeated combinations never inflate chart reading',
        sliceKey: 'yogas_doshas',
        rendererViewId: 'yogas-doshas',
        archetype: 'network',
        presetLens: 'clusters',
        availability: 'active',
        jyotishAliases: ['Overlap Clusters', 'Shared Mechanism', 'Yoga Grouping', 'Modifications'],
      },
      {
        id: 'dosha-inventory',
        pillarId: 'yogas-doshas',
        categoryId: 'yogas-doshas',
        label: 'Doshas & Afflictions',
        title: 'Doshas, Afflictions & Baseline Severity',
        plainEnglish:
          'Challenging formations assessed calmly alongside Yogas without cancelling one against the other',
        sliceKey: 'yogas_doshas',
        rendererViewId: 'yogas-doshas',
        archetype: 'matrix',
        presetLens: 'doshas',
        availability: 'active',
        jyotishAliases: [
          'Mangal Dosha',
          'Kuja Dosha',
          'Kala Sarpa',
          'Kemadruma',
          'Shakat',
          'Grahan',
          'DSI',
        ],
      },
      {
        id: 'cancellation-mitigation',
        pillarId: 'yogas-doshas',
        categoryId: 'yogas-doshas',
        label: 'Cancellation & Mitigation',
        title: 'Cancellation, Mitigation & Remaining Watchpoints',
        labTitle: 'Cancellation, Mitigation & Residual Constraints',
        plainEnglish:
          'Classical cancellation rules separated from independent benefic support and remaining watchpoints',
        labPlainEnglish:
          'Classical I05 cancellation rules separated from I06 compensation and residual watchpoints',
        sliceKey: 'modifications',
        rendererViewId: 'modifications',
        archetype: 'evidence_ledger',
        presetLens: 'cancellation',
        availability: 'active',
        jyotishAliases: [
          'Neecha Bhanga',
          'Dosha Cancellation',
          'Parihara',
          'Mitigation',
          'Residual State',
          'Residuals',
          'I05',
          'I06',
        ],
      },
    ],
  },
  {
    id: 'structure',
    label: 'Chart Structure',
    subtitle: 'Planetary relationships, dispositor chains, matrices & chart resilience',
    views: [
      {
        id: 'planetary-relationship-matrix',
        pillarId: 'structure',
        categoryId: 'structure',
        label: 'Planetary Relationships',
        title: 'Panchadha Maitri & Aspect Relationships',
        plainEnglish:
          'Natural/temporary friendships, mutual exchanges, and planetary Drishti aspect channels',
        sliceKey: 'planets',
        rendererViewId: 'planets',
        archetype: 'matrix',
        presetLens: 'relationships',
        availability: 'active',
        jyotishAliases: ['Panchadha Maitri', 'Naisargika', 'Tatkalika', 'Drishti', 'Aspects', 'Parivartana'],
      },
      {
        id: 'dispositor-networks',
        pillarId: 'structure',
        categoryId: 'structure',
        label: 'Dispositor Chains',
        title: 'Dispositor & Stellar Dependency Chains',
        plainEnglish:
          'Sign-ruler dependency flows, mutual exchanges, closed loops, and KP Star/Sub-Lord chains',
        labPlainEnglish:
          'Sign-ruler dependency flows, Tarjan cycles, mutual exchanges, and KP Star/Sub-Lord chains',
        sliceKey: 'dispositors',
        rendererViewId: 'dispositors',
        archetype: 'network',
        availability: 'active',
        jyotishAliases: [
          'Dispositor',
          'Sign Lord Chain',
          'Parivartana',
          'Star Lord',
          'KP Sub-Lord',
          'Tarjan',
        ],
      },
      {
        id: 'influence-footprints',
        pillarId: 'structure',
        categoryId: 'structure',
        label: 'Influence Matrices',
        title: 'Planetary Footprints & House Interconnection',
        plainEnglish:
          'Full 9×12 planetary influence footprint and 12×12 cross-house interconnection matrix',
        sliceKey: 'planets',
        rendererViewId: 'planets',
        archetype: 'matrix',
        presetLens: 'influence',
        availability: 'active',
        jyotishAliases: ['Footprint', 'Reach', '12x12 Matrix', 'HIM', 'Bhava Sambandha'],
      },
      {
        id: 'dominant-planetary-cores',
        pillarId: 'structure',
        categoryId: 'structure',
        label: 'Structural Patterns',
        title: 'Chart Balance, Hubs & Structural Patterns',
        plainEnglish:
          'Dominant dispositor hubs, authority balance, elements/modalities, angularity, sect, and emergent patterns',
        labPlainEnglish:
          'Dominant basins, Herfindahl authority concentration, elements/modalities, angularity, sect, and emergent patterns',
        sliceKey: 'structural',
        rendererViewId: 'criticality',
        archetype: 'network',
        presetLens: 'cores',
        availability: 'active',
        jyotishAliases: [
          'Final Dispositor',
          'Core Hub',
          'Structural Balance',
          'Herfindahl',
          'Topology',
          'Patterns',
        ],
      },
      {
        id: 'criticality-bottlenecks',
        pillarId: 'structure',
        categoryId: 'structure',
        label: 'Dependencies & Resilience',
        title: 'Critical Dependencies, Backups & Resilience',
        plainEnglish:
          'Single-point structural dependencies alongside independent backup pathways and multi-factor resilience',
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
    subtitle: 'D1 birth chart vs Navamsa, Dashamsa & divisional strength',
    views: [
      {
        id: 'cross-divisional-comparison',
        pillarId: 'divisional',
        categoryId: 'divisional',
        label: 'Divisional Comparison',
        title: 'D1 × D9 × D10 & Varga Comparison',
        plainEnglish:
          'Multi-harmonic overview comparing D1 natal promise against D9 Navamsa and D10 Dashamsa',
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
        label: 'Reinforcement & Contrasts',
        labLabel: 'Vargottama, Pushkara & CF05 Contrasts',
        title: 'Divisional Reinforcement, Vargottama & Contrasts',
        plainEnglish:
          'Planets showing Vargottama stability, Pushkara support, Vimshopaka tiers, or divergent D1 vs D9 standing',
        sliceKey: 'conflicts',
        rendererViewId: 'conflicts',
        archetype: 'evidence_ledger',
        presetLens: 'divisional_conflicts',
        availability: 'active',
        jyotishAliases: [
          'Vargottama',
          'Pushkara',
          'Vimshopaka',
          'Cross-Divisional Divergence',
          'D9 Support',
          'CF05',
        ],
      },
    ],
  },
  {
    id: 'potential',
    label: 'Chart Potential',
    subtitle: 'Functional planet roles, promise vs delivery & expression routes',
    views: [
      {
        id: 'responsibility-matrix',
        pillarId: 'potential',
        categoryId: 'potential',
        label: 'Functional Roles',
        title: 'Functional Roles & House Governance',
        plainEnglish:
          'How each planet serves as Yogakaraka, functional benefic, neutral, or cautionary lord for your Ascendant',
        sliceKey: 'deliverability',
        rendererViewId: 'pathways',
        archetype: 'matrix',
        presetLens: 'responsibilities',
        availability: 'active',
        jyotishAliases: [
          'Functional Benefic',
          'Functional Malefic',
          'Yogakaraka',
          'Maraka',
          'Badhaka',
          '9 Grahas',
        ],
      },
      {
        id: 'potential-vs-deliverability',
        pillarId: 'potential',
        categoryId: 'potential',
        label: 'Potential & Deliverability',
        title: 'Promise vs. Structural Deliverability',
        plainEnglish:
          'Compare innate planetary promise against actual dispositor backing, KP gates, and bottlenecks',
        sliceKey: 'deliverability',
        rendererViewId: 'pathways',
        archetype: 'matrix',
        presetLens: 'potential_deliverability',
        availability: 'active',
        jyotishAliases: [
          'Promise vs Delivery',
          'Potential & Deliverability',
          'Scatterplot',
          'Deliverability',
          'Blockers',
        ],
      },
      {
        id: 'functional-expression-pathways',
        pillarId: 'potential',
        categoryId: 'potential',
        label: 'Expression Pathways',
        title: 'Expression Pathways & Prerequisites',
        plainEnglish:
          'Delivery routes linking house lords, dispositors, and KP cuspal gates with prerequisite checks',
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
    label: 'Life Domains',
    subtitle: 'All nine life domains plus constitutional vitality',
    labSubtitle: 'All nine K08 domains plus constitutional vitality',
    views: [
      {
        id: 'life-domain-overview',
        pillarId: 'domains',
        categoryId: 'domains',
        label: 'All Life Domains',
        title: 'All Life Domains Matrix',
        labTitle: 'Life Domain Overview (All 9 K08 Domains)',
        plainEnglish:
          'Supporting pathways and constraining pressures preserved side by side across all nine life domains',
        sliceKey: 'domains',
        rendererViewId: 'domains',
        archetype: 'overview',
        availability: 'active',
        jyotishAliases: ['Life Areas', 'Domain Matrix', 'Dharma Artha Kama Moksha', 'Personal Development', 'K08'],
      },
      {
        id: 'wealth-matrix',
        pillarId: 'domains',
        categoryId: 'domains',
        label: 'Wealth & Resources',
        title: 'Wealth & Resources',
        plainEnglish:
          'Liquidity, savings, income channels, and financial pressure points (Houses 2, 11, D2 & Jupiter)',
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
        title: 'Career & Vocation',
        plainEnglish:
          'Profession, authority, execution pathways, and workplace responsibilities (House 10 & D10)',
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
        title: 'Relationships & Partnership',
        plainEnglish:
          'Partnership reciprocity, marriage dynamics, and alignment expectations (House 7, Venus & D9)',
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
        title: 'Family, Roots & Lineage',
        plainEnglish:
          'Lineage bonds, household warmth, and emotional continuity (Houses 2, 4 & Moon/Venus)',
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
        plainEnglish:
          'Study capacity, analytical discernment, and mentorship (Houses 4, 5, D24 & Mercury/Jupiter)',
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
        plainEnglish:
          'Creative transmission, discernment, and progeny indicators (House 5, D7 & Jupiter)',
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
        label: 'Residence & Assets',
        title: 'Residence, Relocation & Fixed Assets',
        plainEnglish:
          'Home stability, relocation pulls, and real estate anchors (Houses 4, 12, D4 & Mars)',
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
        title: 'Social Reach, Alliances & Standing',
        plainEnglish:
          'Network reach, collective visibility, and institutional trust (Houses 11, 10 & Rahu/Saturn)',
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
        label: 'Spirituality & Growth',
        title: 'Contemplation, Purpose & Inner Growth',
        plainEnglish:
          'Contemplative practice, dharma, solitude, and personal evolution (Houses 9, 12 & Ketu/Jupiter)',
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
        label: 'Constitutional Vitality',
        title: 'Constitutional Vitality & Resilience (Non-Diagnostic)',
        plainEnglish:
          'Structural vitality indicators across Lagna, House 6 routines, House 8 resilience & Sun',
        sliceKey: 'domains',
        rendererViewId: 'domains',
        archetype: 'domain_lens',
        presetLens: 'health',
        availability: 'partial',
        jyotishAliases: ['Arogya', 'Roga Bhava', 'Vitality', 'Health', 'House 1', 'House 6', 'House 8'],
      },
    ],
  },
  {
    id: 'timing',
    label: 'Timing Intelligence',
    subtitle: 'Dasha periods, sky transits, activation phases & timing windows',
    labSubtitle: 'T01–T08 multi-clock periods, convergence, candidate windows & evaluation',
    views: [
      {
        id: 'current-period-overview',
        pillarId: 'timing',
        categoryId: 'timing',
        label: 'Periods & Transits',
        labLabel: 'T01–T03 Periods & Transits',
        title: 'Active Period Stack & Sky Transits',
        plainEnglish:
          'Multi-level Dasha cycles, year conventions, current Gochar transits & Ashtakavarga bindings',
        sliceKey: 'temporal',
        rendererViewId: 'verification',
        archetype: 'overview',
        availability: 'active',
        jyotishAliases: [
          'Mahadasha',
          'Antardasha',
          'Pratyantardasha',
          'Vimshottari',
          'Gochar',
          'Transits',
          'BAV/SAV',
          'T01',
          'T02',
          'T03',
        ],
      },
      {
        id: 'period-lord-deliverability',
        pillarId: 'timing',
        categoryId: 'timing',
        label: 'Activation & Life Phases',
        labLabel: 'T04–T05 Activation & Phases',
        title: 'Period-Lord Activation & Life Phases',
        plainEnglish:
          'How active Dasha lords unlock natal promise, supporting vs challenging trends & multi-year phases',
        labPlainEnglish:
          'Three-valued activation gates, dual-channel T_S/T_C trends & persistent ELPR life phases',
        sliceKey: 'temporal',
        rendererViewId: 'pathways',
        archetype: 'entity_explorer',
        presetLens: 'period_lords',
        availability: 'active',
        jyotishAliases: [
          'Dasha Lord',
          'YTAP',
          'DTAP',
          'ELPR Phases',
          'T_S / T_C',
          'T04',
          'T05',
          'Natal Immutability',
        ],
      },
      {
        id: 'convergence-and-windows',
        pillarId: 'timing',
        categoryId: 'timing',
        label: 'Convergence & Windows',
        labLabel: 'T06–T07 Convergence & Windows',
        title: 'Multi-Method Convergence & Timing Windows',
        plainEnglish:
          'Multi-clock timing confirmation, blocked vs candidate windows, pursuit calendar & honest Muhurta notes',
        labPlainEnglish:
          'LOMO/LOCO clock confirmation, W_core vs W_envelope windows, pursuit calendar & Muhurta disclosure',
        sliceKey: 'temporal',
        rendererViewId: 'windows',
        archetype: 'overview',
        availability: 'active',
        jyotishAliases: [
          'W_core',
          'W_envelope',
          'LOMO',
          'LOCO',
          'EPR/APR',
          'Pursuit Calendar',
          'Muhurta',
          'T06',
          'T07',
        ],
      },
      {
        id: 'temporal-evaluation',
        pillarId: 'timing',
        categoryId: 'timing',
        label: 'Timing Evaluation',
        labLabel: 'T08 Evaluation & Ledger',
        title: 'Timing Calibration & Life Anchors',
        labTitle: 'Blind vs. Retrospective Evaluator & Sealed PAR Ledger',
        plainEnglish:
          'Uncertainty bounds, robust timing cores, life-event anchors & verifiable prospective notes',
        labPlainEnglish:
          '8D uncertainty, three robust cores, historical anchors & immutable prospective audit records',
        sliceKey: 'temporal',
        rendererViewId: 'verification',
        archetype: 'evidence_ledger',
        availability: 'active',
        jyotishAliases: [
          'T08 Adjudication',
          'T08',
          'PAR',
          'Historical Anchors',
          'Blind vs Retrospective',
          'Prospective PAR',
        ],
      },
    ],
  },
  {
    id: 'reliability',
    label: 'Analytical Reliability',
    subtitle: 'Conflicting influences, birth-data dependability & frame sensitivity',
    views: [
      {
        id: 'conflict-reconciliation',
        pillarId: 'reliability',
        categoryId: 'reliability',
        label: 'Conflicting Influences',
        title: 'Conflicting Influences & Mitigation Audit',
        plainEnglish:
          'Competing multi-system chart signals preserved side by side alongside classical cancellation and mitigation trails',
        labPlainEnglish:
          'Competing multi-system signals preserved side by side alongside I05/I06 modification trails',
        sliceKey: 'conflicts',
        rendererViewId: 'conflicts',
        archetype: 'evidence_ledger',
        availability: 'active',
        jyotishAliases: [
          'Conflict Explorer',
          'Reconciliation',
          'Competing Signals',
          'Neecha Bhanga',
          'CF01',
          'I05',
          'I06',
          'Dual Channel',
        ],
      },
      {
        id: 'birth-data-dependability',
        pillarId: 'reliability',
        categoryId: 'reliability',
        label: 'Dependability & Sensitivity',
        title: 'Birth-Data Dependability & Methodological Sensitivity',
        plainEnglish:
          'Dataset completeness, robust core stability, and sensitivity across house frames and cusp margins',
        sliceKey: 'dependability',
        rendererViewId: 'dependability',
        archetype: 'evidence_ledger',
        availability: 'active',
        jyotishAliases: [
          'Data Dependability',
          'Provenance',
          'Completeness',
          'Robust Core',
          'True vs Mean Node',
          'Sensitivity',
        ],
      },
    ],
  },
  {
    id: 'tools',
    label: 'Analytical Tools',
    subtitle: 'Side-by-side comparison, finding traces & what-if scenarios',
    views: [
      {
        id: 'compare-entities',
        pillarId: 'tools',
        categoryId: 'tools',
        label: 'Compare & Overlay',
        title: 'Compare Entities & Frame Overlay',
        plainEnglish:
          'Compare planets or houses side by side and overlay Whole-Sign, Sripati, and KP house lenses',
        sliceKey: 'planets',
        rendererViewId: 'planets',
        archetype: 'workspace_tool',
        presetLens: 'compare',
        availability: 'active',
        jyotishAliases: ['Compare', 'Side-by-Side', 'Overlay', 'Whole Sign vs KP'],
      },
      {
        id: 'trace-analytical-findings',
        pillarId: 'tools',
        categoryId: 'tools',
        label: 'Trace Findings',
        title: 'Trace Findings & Session Bookmarks',
        plainEnglish:
          'Filter chart factors to inspect evidence trails and manage quick browser session bookmarks',
        sliceKey: 'overview',
        rendererViewId: 'synthesis',
        archetype: 'workspace_tool',
        presetLens: 'trace',
        availability: 'active',
        jyotishAliases: ['Lineage', 'Inspector', 'Evidence Trail', 'Bookmarks', 'Saved Views'],
      },
      {
        id: 'structural-experiments',
        pillarId: 'tools',
        categoryId: 'tools',
        label: 'What-If Analysis',
        title: 'What-If & Sensitivity Scenarios',
        plainEnglish:
          'Test strict vs comprehensive rule thresholds, alternative pathways, and structural resilience',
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
    label: 'Model Lab',
    labLabel: 'Model Lab',
    subtitle: 'Experimental model calibration, provider diffs & analytical diagnostics',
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

export interface LegacyViewMigrationEntry {
  legacyCategory: string;
  legacyViewId: string;
  canonicalModule: ChartIntelligenceCategoryId;
  canonicalViewId: ChartIntelligenceViewId;
  notes?: string;
}

/** Explicit migration table for IA03–IA05: Old Category/View -> Canonical 13+1 Module/Tab */
export const LEGACY_TO_CANONICAL_MODULE_MAP: readonly LegacyViewMigrationEntry[] = [
  { legacyCategory: 'ascendant', legacyViewId: 'ascendant-profile', canonicalModule: 'foundations', canonicalViewId: 'ascendant-profile' },
  { legacyCategory: 'ascendant', legacyViewId: 'ascendant-health', canonicalModule: 'foundations', canonicalViewId: 'ascendant-health' },
  { legacyCategory: 'ascendant', legacyViewId: 'kendra-trikona-architecture', canonicalModule: 'foundations', canonicalViewId: 'kendra-trikona-architecture' },
  { legacyCategory: 'signs-nakshatras', legacyViewId: 'sign-occupancy-governance', canonicalModule: 'foundations', canonicalViewId: 'sign-occupancy-governance' },
  { legacyCategory: 'signs-nakshatras', legacyViewId: 'nakshatra-distribution', canonicalModule: 'foundations', canonicalViewId: 'nakshatra-distribution' },
  { legacyCategory: 'signs-nakshatras', legacyViewId: 'degree-boundary-analysis', canonicalModule: 'foundations', canonicalViewId: 'nakshatra-distribution', notes: 'Consolidated into Nakshatras & Degrees (Degrees sub-tab)' },
  { legacyCategory: 'yogas', legacyViewId: 'qualified-yoga-inventory', canonicalModule: 'yogas-doshas', canonicalViewId: 'qualified-yoga-inventory' },
  { legacyCategory: 'yogas', legacyViewId: 'shared-yoga-mechanisms', canonicalModule: 'yogas-doshas', canonicalViewId: 'shared-yoga-mechanisms' },
  { legacyCategory: 'doshas', legacyViewId: 'dosha-inventory', canonicalModule: 'yogas-doshas', canonicalViewId: 'dosha-inventory' },
  { legacyCategory: 'doshas', legacyViewId: 'cancellation-mitigation', canonicalModule: 'yogas-doshas', canonicalViewId: 'cancellation-mitigation' },
  { legacyCategory: 'relational', legacyViewId: 'planetary-relationship-matrix', canonicalModule: 'structure', canonicalViewId: 'planetary-relationship-matrix' },
  { legacyCategory: 'relational', legacyViewId: 'dispositor-networks', canonicalModule: 'structure', canonicalViewId: 'dispositor-networks' },
  { legacyCategory: 'relational', legacyViewId: 'influence-footprints', canonicalModule: 'structure', canonicalViewId: 'influence-footprints' },
  { legacyCategory: 'structural', legacyViewId: 'dominant-planetary-cores', canonicalModule: 'structure', canonicalViewId: 'dominant-planetary-cores' },
  { legacyCategory: 'structural', legacyViewId: 'criticality-bottlenecks', canonicalModule: 'structure', canonicalViewId: 'criticality-bottlenecks' },
  { legacyCategory: 'functional', legacyViewId: 'responsibility-matrix', canonicalModule: 'potential', canonicalViewId: 'responsibility-matrix' },
  { legacyCategory: 'functional', legacyViewId: 'potential-vs-deliverability', canonicalModule: 'potential', canonicalViewId: 'potential-vs-deliverability' },
  { legacyCategory: 'functional', legacyViewId: 'functional-expression-pathways', canonicalModule: 'potential', canonicalViewId: 'functional-expression-pathways' },
  { legacyCategory: 'evidence', legacyViewId: 'conflict-reconciliation', canonicalModule: 'reliability', canonicalViewId: 'conflict-reconciliation' },
  { legacyCategory: 'evidence', legacyViewId: 'birth-data-dependability', canonicalModule: 'reliability', canonicalViewId: 'birth-data-dependability' },
  { legacyCategory: 'workspace', legacyViewId: 'compare-entities', canonicalModule: 'tools', canonicalViewId: 'compare-entities' },
  { legacyCategory: 'workspace', legacyViewId: 'trace-analytical-findings', canonicalModule: 'tools', canonicalViewId: 'trace-analytical-findings' },
  { legacyCategory: 'workspace', legacyViewId: 'structural-experiments', canonicalModule: 'tools', canonicalViewId: 'structural-experiments' },
];

export const LEGACY_VIEW_ROUTE_MAP: Readonly<
  Record<string, { categoryId: ChartIntelligenceCategoryId; viewId: string }>
> = {
  // Legacy DEV08-B 7-pillar slugs & explicit overview/birth-chart anchors
  overview: { categoryId: 'overview', viewId: 'chart-intelligence-overview' },
  'birth-chart': { categoryId: 'birth-chart', viewId: 'birth-chart-full' },
  kundli: { categoryId: 'birth-chart', viewId: 'birth-chart-full' },
  synthesis: { categoryId: 'overview', viewId: 'chart-intelligence-overview' },
  dependability: { categoryId: 'reliability', viewId: 'birth-data-dependability' },
  planets: { categoryId: 'planets', viewId: 'planetary-comparison-matrix' },
  ascendant: { categoryId: 'foundations', viewId: 'ascendant-profile' },
  'signs-nakshatras': { categoryId: 'foundations', viewId: 'sign-occupancy-governance' },
  houses: { categoryId: 'houses', viewId: 'house-overview' },
  vargas: { categoryId: 'divisional', viewId: 'cross-divisional-comparison' },
  dispositors: { categoryId: 'structure', viewId: 'dispositor-networks' },
  criticality: { categoryId: 'structure', viewId: 'criticality-bottlenecks' },
  'yogas-doshas': { categoryId: 'yogas-doshas', viewId: 'qualified-yoga-inventory' },
  yogas_doshas: { categoryId: 'yogas-doshas', viewId: 'qualified-yoga-inventory' },
  yogas: { categoryId: 'yogas-doshas', viewId: 'qualified-yoga-inventory' },
  doshas: { categoryId: 'yogas-doshas', viewId: 'dosha-inventory' },
  modifications: { categoryId: 'yogas-doshas', viewId: 'cancellation-mitigation' },
  conflicts: { categoryId: 'reliability', viewId: 'conflict-reconciliation' },
  convergence: { categoryId: 'reliability', viewId: 'conflict-reconciliation' },
  evidence: { categoryId: 'reliability', viewId: 'conflict-reconciliation' },
  pathways: { categoryId: 'potential', viewId: 'functional-expression-pathways' },
  deliverability: { categoryId: 'potential', viewId: 'functional-expression-pathways' },
  functional: { categoryId: 'potential', viewId: 'responsibility-matrix' },
  domains: { categoryId: 'domains', viewId: 'life-domain-overview' },
  clocks: { categoryId: 'timing', viewId: 'current-period-overview' },
  temporal: { categoryId: 'timing', viewId: 'current-period-overview' },
  timing: { categoryId: 'timing', viewId: 'current-period-overview' },
  windows: { categoryId: 'timing', viewId: 'convergence-and-windows' },
  verification: { categoryId: 'timing', viewId: 'current-period-overview' },
  workspace: { categoryId: 'tools', viewId: 'compare-entities' },
  sandbox: { categoryId: 'laboratory', viewId: 'experimental-model-comparison' },
  lab_models: { categoryId: 'laboratory', viewId: 'experimental-model-comparison' },
  refinements: { categoryId: 'laboratory', viewId: 'mathematical-refinement' },
  lab_refinements: { categoryId: 'laboratory', viewId: 'mathematical-refinement' },

  // Consolidated Phase-1 retired view slugs (100% backward-compatible redirects)
  'natal-structural-signature': { categoryId: 'structure', viewId: 'dominant-planetary-cores' },
  'chart-highlights-contrasts': { categoryId: 'reliability', viewId: 'conflict-reconciliation' },
  'data-coverage-reliability': { categoryId: 'reliability', viewId: 'birth-data-dependability' },
  'lagnesh-analysis': { categoryId: 'foundations', viewId: 'ascendant-profile' },
  'sun-moon-ascendant-comparison': { categoryId: 'foundations', viewId: 'ascendant-profile' },
  'planetary-overview': { categoryId: 'planets', viewId: 'planetary-comparison-matrix' },
  'planetary-health-profiles': { categoryId: 'planets', viewId: 'planetary-comparison-matrix' },
  'strength-capacity-rankings': { categoryId: 'planets', viewId: 'planetary-comparison-matrix' },
  'planetary-resilience': { categoryId: 'planets', viewId: 'planetary-vulnerabilities' },
  'functional-deliverability': { categoryId: 'potential', viewId: 'responsibility-matrix' },
  'house-comparison-matrix': { categoryId: 'houses', viewId: 'house-overview' },
  'house-strength-profiles': { categoryId: 'houses', viewId: 'house-overview' },
  'house-vulnerability-profiles': { categoryId: 'houses', viewId: 'house-overview' },
  'house-interconnection-matrix': { categoryId: 'structure', viewId: 'influence-footprints' },
  'stellar-lord-dependencies': { categoryId: 'structure', viewId: 'dispositor-networks' },
  'yoga-potency-integrity': { categoryId: 'yogas-doshas', viewId: 'qualified-yoga-inventory' },
  'yoga-participant-analysis': { categoryId: 'yogas-doshas', viewId: 'qualified-yoga-inventory' },
  'yoga-modifications': { categoryId: 'yogas-doshas', viewId: 'shared-yoga-mechanisms' },
  'yoga-activation': { categoryId: 'timing', viewId: 'period-lord-deliverability' },
  'dosha-severity-integrity': { categoryId: 'yogas-doshas', viewId: 'dosha-inventory' },
  'residual-constraints': { categoryId: 'yogas-doshas', viewId: 'cancellation-mitigation' },
  'dosha-activation': { categoryId: 'timing', viewId: 'period-lord-deliverability' },
  'aspect-intelligence': { categoryId: 'structure', viewId: 'planetary-relationship-matrix' },
  'dependency-chains': { categoryId: 'structure', viewId: 'dispositor-networks' },
  'cross-house-relationships': { categoryId: 'structure', viewId: 'influence-footprints' },
  'structural-authority': { categoryId: 'structure', viewId: 'dominant-planetary-cores' },
  'dependency-concentration': { categoryId: 'structure', viewId: 'dominant-planetary-cores' },
  'emergent-chart-patterns': { categoryId: 'structure', viewId: 'dominant-planetary-cores' },
  'alternative-pathways': { categoryId: 'structure', viewId: 'criticality-bottlenecks' },
  'structural-resilience': { categoryId: 'structure', viewId: 'criticality-bottlenecks' },
  'divisional-overview': { categoryId: 'divisional', viewId: 'cross-divisional-comparison' },
  'planetary-divisional-profiles': { categoryId: 'divisional', viewId: 'cross-divisional-comparison' },
  'vargottama-dignity': { categoryId: 'divisional', viewId: 'reinforcement-contradictions' },
  'degree-boundary-analysis': { categoryId: 'foundations', viewId: 'nakshatra-distribution' },
  'potential-vs-deliverability': { categoryId: 'potential', viewId: 'potential-vs-deliverability' },
  'prerequisites-limitations': { categoryId: 'potential', viewId: 'functional-expression-pathways' },
  'configuration-activation': { categoryId: 'timing', viewId: 'period-lord-deliverability' },
  'multi-clock-comparison': { categoryId: 'timing', viewId: 'convergence-and-windows' },
  'transit-relationships': { categoryId: 'timing', viewId: 'current-period-overview' },
  'temporal-windows': { categoryId: 'timing', viewId: 'convergence-and-windows' },
  'supporting-constraining-evidence': { categoryId: 'reliability', viewId: 'conflict-reconciliation' },
  'modification-ledger': { categoryId: 'reliability', viewId: 'conflict-reconciliation' },
  'robust-natal-core': { categoryId: 'reliability', viewId: 'birth-data-dependability' },
  'methodological-sensitivity': { categoryId: 'reliability', viewId: 'birth-data-dependability' },
  'overlay-analytical-perspectives': { categoryId: 'tools', viewId: 'compare-entities' },
  'saved-workspaces': { categoryId: 'tools', viewId: 'trace-analytical-findings' },
};

export const LEGACY_PILLAR_ROUTE_MAP: Readonly<
  Record<string, { categoryId: ChartIntelligenceCategoryId; defaultViewId?: ChartIntelligenceViewId }>
> = {
  // 7-pillar slugs
  kundli: { categoryId: 'birth-chart', defaultViewId: 'birth-chart-full' },
  entities: { categoryId: 'planets', defaultViewId: 'planetary-comparison-matrix' },
  configurations: { categoryId: 'yogas-doshas', defaultViewId: 'qualified-yoga-inventory' },
  deliverability: { categoryId: 'potential', defaultViewId: 'functional-expression-pathways' },
  temporal: { categoryId: 'timing', defaultViewId: 'current-period-overview' },
  houses: { categoryId: 'houses', defaultViewId: 'house-overview' },
  'yogas & doshas': { categoryId: 'yogas-doshas', defaultViewId: 'qualified-yoga-inventory' },
  dispositors: { categoryId: 'structure', defaultViewId: 'dispositor-networks' },
  // 17-category retired slugs -> 13+1 canonical modules
  ascendant: { categoryId: 'foundations', defaultViewId: 'ascendant-profile' },
  'signs-nakshatras': { categoryId: 'foundations', defaultViewId: 'sign-occupancy-governance' },
  yogas: { categoryId: 'yogas-doshas', defaultViewId: 'qualified-yoga-inventory' },
  doshas: { categoryId: 'yogas-doshas', defaultViewId: 'dosha-inventory' },
  relational: { categoryId: 'structure', defaultViewId: 'planetary-relationship-matrix' },
  structural: { categoryId: 'structure', defaultViewId: 'dominant-planetary-cores' },
  functional: { categoryId: 'potential', defaultViewId: 'responsibility-matrix' },
  evidence: { categoryId: 'reliability', defaultViewId: 'conflict-reconciliation' },
  workspace: { categoryId: 'tools', defaultViewId: 'compare-entities' },
};

export function isKnownIntelligenceCategorySlug(rawSlug: string | undefined): boolean {
  const norm = String(rawSlug || '').trim().toLowerCase();
  if (!norm) return false;
  return (
    INTELLIGENCE_PILLARS.some((p) => p.id === norm) ||
    Boolean(LEGACY_PILLAR_ROUTE_MAP[norm])
  );
}

export function resolvePillarAndView(
  pillarParam?: string,
  viewParam?: string,
  allowLab = false
): { pillar: IntelligencePillarDef; view: IntelligenceViewDef } {
  const availablePillars = INTELLIGENCE_PILLARS.filter((p) => !p.adminOnly || allowLab);
  const normPillar = String(pillarParam || '').trim().toLowerCase();
  const normView = String(viewParam || '').trim().toLowerCase();

  // 1. Direct match on canonical 13+1 modules + destination slugs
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

  // 2. Match via legacy view ID (e.g. /overview/dependability, /doshas/cancellation-mitigation)
  if (normView && LEGACY_VIEW_ROUTE_MAP[normView]) {
    const mapped = LEGACY_VIEW_ROUTE_MAP[normView];
    const targetPillar = availablePillars.find((p) => p.id === mapped.categoryId);
    if (targetPillar) {
      const targetView =
        targetPillar.views.find((v) => v.id === mapped.viewId) || targetPillar.views[0];
      return { pillar: targetPillar, view: targetView };
    }
  }

  // 3. Match any destination slug directly even if pillar param differed (e.g. /signs-nakshatras/nakshatra-distribution)
  if (normView) {
    for (const p of availablePillars) {
      const found = p.views.find((v) => v.id === normView);
      if (found) return { pillar: p, view: found };
    }
  }

  // 4. Fallback via legacy pillar / 17-category slug (e.g. /signs-nakshatras -> foundations/sign-occupancy-governance)
  if (normPillar && LEGACY_PILLAR_ROUTE_MAP[normPillar]) {
    const legacyTarget = LEGACY_PILLAR_ROUTE_MAP[normPillar];
    const mappedCat = availablePillars.find((p) => p.id === legacyTarget.categoryId);
    if (mappedCat) {
      const fallbackView =
        (legacyTarget.defaultViewId &&
          mappedCat.views.find((v) => v.id === legacyTarget.defaultViewId)) ||
        mappedCat.views[0];
      return { pillar: mappedCat, view: fallbackView };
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
  bridgeStatus: 'full_canonical' | 'partial_bridged' | 'snapshot_pending' | 'insufficient_inputs';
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

export interface PanelRenderContext {
  panelId: string;
  boundEntityRef: string | null;
  boundEntityLabel?: string;
  boundEntityDetail?: string;
  entityBindingMode: 'synced' | 'fixed' | 'dynamic';
  isEntityPinned: boolean;
  panelFilters?: Record<string, string | number | boolean | string[]>;
  presetLens?: string;
  houseFrameOverride?: ChartIntelligenceHouseFrame;
  targetDateOverride?: string;
  effectiveHouseFrame?: ChartIntelligenceHouseFrame;
  effectiveTargetDate?: string;
  onUpdatePanelHouseFrame?: (frame?: ChartIntelligenceHouseFrame) => void;
  onUpdatePanelTargetDate?: (dateIso?: string) => void;
  onClearPanelFilters?: () => void;
  onTogglePinEntity?: () => void;
}

export function normalizeDomainSlug(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const clean = raw.replace(/^domain:/i, '').trim().toLowerCase();
  if (!clean) return null;
  if (clean === 'relationship' || clean === 'relationships' || clean === 'marriage') {
    return 'relationships';
  }
  if (clean === 'property' || clean === 'residence' || clean === 'home') {
    return 'residence';
  }
  if (clean === 'social' || clean === 'social_influence' || clean === 'influence') {
    return 'social_influence';
  }
  return clean;
}

