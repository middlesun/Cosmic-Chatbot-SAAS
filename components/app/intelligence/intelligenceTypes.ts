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

/** Backward-compatible pillar identifier union (supports 16 categories + legacy 7-pillar slugs) */
export type ChartIntelligencePillarId =
  | ChartIntelligenceCategoryId
  | 'entities'
  | 'configurations'
  | 'deliverability'
  | 'temporal';

export type LegacyIntelligenceRendererViewId =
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
    id: 'overview',
    label: 'Overview',
    subtitle: 'Chart summary & trust foundation',
    views: [
      {
        id: 'chart-intelligence-overview',
        pillarId: 'overview',
        categoryId: 'overview',
        label: 'Chart Intelligence Overview',
        title: 'Chart Intelligence Overview',
        plainEnglish: 'Foundational chart anchors, active life-chapter periods, and domain signals',
        sliceKey: 'overview',
        rendererViewId: 'synthesis',
        archetype: 'overview',
        availability: 'active',
        jyotishAliases: ['Lagna', 'Rashi', 'Mahadasha', 'Summary', 'Executive Synthesis'],
      },
      {
        id: 'natal-structural-signature',
        pillarId: 'overview',
        categoryId: 'overview',
        label: 'Natal Structural Signature',
        title: 'Natal Structural Signature',
        plainEnglish: 'Core planetary balance, configuration counts, and enduring chart architecture',
        sliceKey: 'overview',
        rendererViewId: 'synthesis',
        archetype: 'overview',
        presetLens: 'signature',
        availability: 'active',
        jyotishAliases: ['Kundli', 'Natal Chart', 'Structural Core', 'Yogas', 'Doshas'],
      },
      {
        id: 'chart-highlights-contrasts',
        pillarId: 'overview',
        categoryId: 'overview',
        label: 'Chart Highlights & Contrasts',
        title: 'Chart Highlights & Contrasts',
        plainEnglish: 'Supporting strengths and opposing tensions held side by side without cancellation',
        sliceKey: 'conflicts',
        rendererViewId: 'conflicts',
        archetype: 'evidence_ledger',
        presetLens: 'highlights',
        availability: 'active',
        jyotishAliases: ['Strengths', 'Tensions', 'Contrasts', 'Competing Signals'],
      },
      {
        id: 'data-coverage-reliability',
        pillarId: 'overview',
        categoryId: 'overview',
        label: 'Data Coverage & Reliability',
        title: 'Data Coverage & Reliability',
        plainEnglish: 'Chart completeness, astronomical calculation source, and birth-time sensitivity',
        sliceKey: 'dependability',
        rendererViewId: 'dependability',
        archetype: 'evidence_ledger',
        availability: 'active',
        jyotishAliases: ['Ayanamsa', 'Lahiri', 'Birth Time', 'Completeness', 'Provenance'],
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
        label: 'Ascendant Profile',
        title: 'Ascendant Profile',
        plainEnglish: 'Rising sign degree, Nakshatra placement, and foundational structural orientation',
        sliceKey: 'ascendant',
        rendererViewId: 'ascendant',
        archetype: 'entity_explorer',
        availability: 'active',
        jyotishAliases: ['Lagna', 'Udaya Lagna', 'Rising Sign', 'Nakshatra', 'Pada'],
      },
      {
        id: 'lagnesh-analysis',
        pillarId: 'ascendant',
        categoryId: 'ascendant',
        label: 'Lagnesh Analysis',
        title: 'Lagnesh Analysis',
        plainEnglish: 'Chart ruler condition, placement strength, and directional support for the rising sign',
        sliceKey: 'ascendant',
        rendererViewId: 'ascendant',
        archetype: 'entity_explorer',
        presetLens: 'lagnesh',
        availability: 'active',
        jyotishAliases: ['Lagnesh', 'Ascendant Lord', 'Lagna Lord', 'Chart Ruler'],
      },
      {
        id: 'ascendant-health',
        pillarId: 'ascendant',
        categoryId: 'ascendant',
        label: 'Ascendant Health',
        title: 'Ascendant Health',
        plainEnglish: 'Multi-dimensional vitality, boundary margin, and resilience of the rising house',
        sliceKey: 'ascendant',
        rendererViewId: 'ascendant',
        archetype: 'entity_explorer',
        presetLens: 'health',
        availability: 'active',
        jyotishAliases: ['Lagna Bala', 'Ascendant Strength', 'Tanu Bhava', 'House 1'],
      },
      {
        id: 'kendra-trikona-architecture',
        pillarId: 'ascendant',
        categoryId: 'ascendant',
        label: 'Kendra & Trikona Architecture',
        title: 'Kendra & Trikona Architecture',
        plainEnglish: 'Angular pillars and trinal pillars supporting chart action and purpose',
        sliceKey: 'ascendant',
        rendererViewId: 'ascendant',
        archetype: 'network',
        presetLens: 'kendra_trikona',
        availability: 'active',
        jyotishAliases: ['Kendra', 'Trikona', 'Angles', 'Trines', 'House 1 4 7 10 5 9'],
      },
      {
        id: 'sun-moon-ascendant-comparison',
        pillarId: 'ascendant',
        categoryId: 'ascendant',
        label: 'Sun–Moon–Ascendant Comparison',
        title: 'Sun–Moon–Ascendant Comparison',
        plainEnglish: 'Comparing the three primary chart anchors: identity, emotional mind, and life vessel',
        sliceKey: 'overview',
        rendererViewId: 'synthesis',
        archetype: 'matrix',
        presetLens: 'triad',
        availability: 'active',
        jyotishAliases: ['Surya', 'Chandra', 'Lagna', 'Sudarshan', 'Foundational Triad'],
      },
    ],
  },
  {
    id: 'planets',
    label: 'Planetary Intelligence',
    subtitle: 'All nine Grahas compared across dimensions',
    views: [
      {
        id: 'planetary-overview',
        pillarId: 'planets',
        categoryId: 'planets',
        label: 'Planetary Overview',
        title: 'Planetary Overview',
        plainEnglish: 'Complete summary of all seven classical planets and the lunar nodes',
        sliceKey: 'planets',
        rendererViewId: 'planets',
        archetype: 'overview',
        availability: 'active',
        jyotishAliases: ['Navagraha', 'Grahas', 'Rahu', 'Ketu', 'Planetary Matrix'],
      },
      {
        id: 'planetary-comparison-matrix',
        pillarId: 'planets',
        categoryId: 'planets',
        label: 'Planetary Comparison Matrix',
        title: 'Planetary Comparison Matrix',
        plainEnglish: 'Side-by-side comparison of placement, strength, dignity, and influence per planet',
        sliceKey: 'planets',
        rendererViewId: 'planets',
        archetype: 'matrix',
        availability: 'active',
        jyotishAliases: ['Shadbala', 'Ashtakavarga', 'Vimshopaka', 'Dignity', 'Graha Table'],
      },
      {
        id: 'planetary-health-profiles',
        pillarId: 'planets',
        categoryId: 'planets',
        label: 'Planetary Health Profiles',
        title: 'Planetary Health Profiles',
        plainEnglish: 'Operating integrity, combustion, retrogression, and dignity condition across planets',
        sliceKey: 'planets',
        rendererViewId: 'planets',
        archetype: 'entity_explorer',
        presetLens: 'health',
        availability: 'active',
        jyotishAliases: ['Asta', 'Combustion', 'Vakri', 'Retrograde', 'Exalted', 'Debilitated'],
      },
      {
        id: 'strength-capacity-rankings',
        pillarId: 'planets',
        categoryId: 'planets',
        label: 'Strength & Capacity Rankings',
        title: 'Strength & Capacity Rankings',
        plainEnglish: 'Six-fold classical strength, bindu support, and divisional capacity rankings',
        sliceKey: 'planets',
        rendererViewId: 'planets',
        archetype: 'matrix',
        presetLens: 'strength_rankings',
        availability: 'active',
        jyotishAliases: ['Shadbala', 'Rupas', 'BAV', 'Vimshopaka', 'Ishta', 'Kashta'],
      },
      {
        id: 'authority-influence-rankings',
        pillarId: 'planets',
        categoryId: 'planets',
        label: 'Authority & Influence Rankings',
        title: 'Authority & Influence Rankings',
        plainEnglish: 'House governance reach, structural centrality, and chart-wide planetary prominence',
        sliceKey: 'planets',
        rendererViewId: 'planets',
        archetype: 'matrix',
        presetLens: 'authority_rankings',
        availability: 'active',
        jyotishAliases: ['Karaka', 'Atmakaraka', 'Amatyakaraka', 'Lordship', 'Centrality'],
      },
      {
        id: 'planetary-vulnerabilities',
        pillarId: 'planets',
        categoryId: 'planets',
        label: 'Planetary Vulnerabilities',
        title: 'Planetary Vulnerabilities',
        plainEnglish: 'Pressure points, affliction exposure, and operational constraints per planet',
        sliceKey: 'planets',
        rendererViewId: 'planets',
        archetype: 'matrix',
        presetLens: 'vulnerabilities',
        availability: 'active',
        jyotishAliases: ['Neecha', 'Affliction', 'Papa Kartari', 'Sandhi', 'Constraint'],
      },
      {
        id: 'planetary-resilience',
        pillarId: 'planets',
        categoryId: 'planets',
        label: 'Planetary Resilience',
        title: 'Planetary Resilience',
        plainEnglish: 'Benefic protection, dispositor backing, and recovery capacity under strain',
        sliceKey: 'planets',
        rendererViewId: 'planets',
        archetype: 'matrix',
        presetLens: 'resilience',
        availability: 'active',
        jyotishAliases: ['Shubha', 'Neecha Bhanga', 'Navamsa', 'Vargottama', 'Protection'],
      },
      {
        id: 'functional-deliverability',
        pillarId: 'planets',
        categoryId: 'planets',
        label: 'Functional Deliverability',
        title: 'Functional Deliverability',
        plainEnglish: 'Whether each planet can smoothly deliver its promised house responsibilities',
        sliceKey: 'deliverability',
        rendererViewId: 'pathways',
        archetype: 'network',
        presetLens: 'planet_deliverability',
        availability: 'active',
        jyotishAliases: ['Yogakaraka', 'Maraka', 'Badhaka', 'KP Sub-Lord', 'Functional Nature'],
      },
      {
        id: 'planet-by-planet-explorer',
        pillarId: 'planets',
        categoryId: 'planets',
        label: 'Planet-by-Planet Explorer',
        title: 'Planet-by-Planet Explorer',
        plainEnglish: 'Inspect individual Graha lineage, coordinates, and multidimensional metrics',
        sliceKey: 'planets',
        rendererViewId: 'planets',
        archetype: 'entity_explorer',
        presetLens: 'explorer',
        availability: 'active',
        jyotishAliases: ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu'],
      },
    ],
  },
  {
    id: 'houses',
    label: 'House Intelligence',
    subtitle: 'Twelve Bhavas, lords & house-to-house links',
    views: [
      {
        id: 'house-overview',
        pillarId: 'houses',
        categoryId: 'houses',
        label: 'House Overview',
        title: 'House Intelligence',
        plainEnglish: 'Twelve houses evaluated across Whole-Sign, Sripati, and KP Placidus frames',
        sliceKey: 'houses',
        rendererViewId: 'houses',
        archetype: 'overview',
        availability: 'active',
        jyotishAliases: ['Bhava', '12 Houses', 'Sripati', 'Placidus', 'Whole Sign', 'Houses & Topology'],
      },
      {
        id: 'house-comparison-matrix',
        pillarId: 'houses',
        categoryId: 'houses',
        label: 'House Comparison Matrix',
        title: 'House Comparison Matrix',
        plainEnglish: 'Compare Bhavabala, Sarvashtakavarga points, occupants, and lord placements',
        sliceKey: 'houses',
        rendererViewId: 'houses',
        archetype: 'matrix',
        availability: 'active',
        jyotishAliases: ['Bhavabala', 'Sarvashtakavarga', 'SAV', 'Bindus', 'Bhava Matrix'],
      },
      {
        id: 'house-strength-profiles',
        pillarId: 'houses',
        categoryId: 'houses',
        label: 'House Strength Profiles',
        title: 'House Strength Profiles',
        plainEnglish: 'Houses ranked by classical strength, bindu support, and supportive aspects',
        sliceKey: 'houses',
        rendererViewId: 'houses',
        archetype: 'matrix',
        presetLens: 'strength',
        availability: 'active',
        jyotishAliases: ['Bhavabala', 'Bhavadhipati', 'Bhava Digbala', 'SAV Points'],
      },
      {
        id: 'house-vulnerability-profiles',
        pillarId: 'houses',
        categoryId: 'houses',
        label: 'House Vulnerability Profiles',
        title: 'House Vulnerability Profiles',
        plainEnglish: 'Dusthana pressure, malefic affliction, and constrained house channels',
        sliceKey: 'houses',
        rendererViewId: 'houses',
        archetype: 'matrix',
        presetLens: 'vulnerabilities',
        availability: 'active',
        jyotishAliases: ['Dusthana', 'Trik Bhava', 'House 6 8 12', 'Affliction', 'Constraint'],
      },
      {
        id: 'house-interconnection-matrix',
        pillarId: 'houses',
        categoryId: 'houses',
        label: 'House Interconnection Matrix',
        title: 'House Interconnection Matrix',
        plainEnglish: 'Full 12×12 map showing how house lords and occupants link across all houses',
        sliceKey: 'structural',
        rendererViewId: 'criticality',
        archetype: 'matrix',
        presetLens: 'house_matrix',
        availability: 'active',
        jyotishAliases: ['Bhava Sambandha', '12x12 Matrix', 'House Linkage', 'Topology'],
      },
      {
        id: 'house-lord-analysis',
        pillarId: 'houses',
        categoryId: 'houses',
        label: 'House Lord Analysis',
        title: 'House Lord Analysis',
        plainEnglish: 'Where each Bhava ruler sits, its capacity, and how it shapes house outcomes',
        sliceKey: 'houses',
        rendererViewId: 'houses',
        archetype: 'entity_explorer',
        presetLens: 'house_lords',
        availability: 'active',
        jyotishAliases: ['Bhavesh', 'Bhavadhipati', 'House Ruler', 'Lord Placement'],
      },
      {
        id: 'house-by-house-explorer',
        pillarId: 'houses',
        categoryId: 'houses',
        label: 'House-by-House Explorer',
        title: 'House-by-House Explorer',
        plainEnglish: 'Open full evidence and cross-frame details for any individual house',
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
    subtitle: 'Zodiac signs, lunar mansions & degree zones',
    views: [
      {
        id: 'sign-occupancy-governance',
        pillarId: 'signs-nakshatras',
        categoryId: 'signs-nakshatras',
        label: 'Sign Occupancy & Governance',
        title: 'Sign Occupancy & Governance',
        plainEnglish: 'Distribution of planets across Rashis, elements, modalities, and sign rulers',
        sliceKey: 'vargas',
        rendererViewId: 'vargas',
        archetype: 'matrix',
        presetLens: 'sign_governance',
        availability: 'active',
        jyotishAliases: ['Rashi', 'Sign Lord', 'Movable Fixed Dual', 'Fire Earth Air Water'],
      },
      {
        id: 'nakshatra-distribution',
        pillarId: 'signs-nakshatras',
        categoryId: 'signs-nakshatras',
        label: 'Nakshatra Distribution',
        title: 'Nakshatra Distribution',
        plainEnglish: 'Lunar mansion placements, padas, and Nakshatra ruler patterns across the chart',
        sliceKey: 'vargas',
        rendererViewId: 'vargas',
        archetype: 'matrix',
        presetLens: 'nakshatras',
        availability: 'active',
        jyotishAliases: ['Nakshatra', 'Pada', 'Janma Nakshatra', 'Tara', '27 Stars'],
      },
      {
        id: 'stellar-lord-dependencies',
        pillarId: 'signs-nakshatras',
        categoryId: 'signs-nakshatras',
        label: 'Stellar Lord Dependencies',
        title: 'Stellar Lord Dependencies',
        plainEnglish: 'How Nakshatra rulers and KP Star/Sub-Lords relay results across planets',
        sliceKey: 'dispositors',
        rendererViewId: 'dispositors',
        archetype: 'network',
        presetLens: 'stellar_lords',
        availability: 'active',
        jyotishAliases: ['Nakshatra Lord', 'Star Lord', 'KP Sub-Lord', 'Dispositor'],
      },
      {
        id: 'degree-boundary-analysis',
        pillarId: 'signs-nakshatras',
        categoryId: 'signs-nakshatras',
        label: 'Degree & Boundary Analysis',
        title: 'Degree & Boundary Analysis',
        plainEnglish: 'Sign-edge cusps, Gandanta/Sandhi proximity, and birth-time degree margins',
        sliceKey: 'ascendant',
        rendererViewId: 'ascendant',
        archetype: 'entity_explorer',
        presetLens: 'boundary',
        availability: 'partial',
        jyotishAliases: ['Sandhi', 'Gandanta', 'Rashi Sandhi', 'Degrees', 'Avastha'],
      },
    ],
  },
  {
    id: 'yogas',
    label: 'Yoga Intelligence',
    subtitle: 'Benefic formations, participants & overlaps',
    views: [
      {
        id: 'qualified-yoga-inventory',
        pillarId: 'yogas',
        categoryId: 'yogas',
        label: 'Qualified Yoga Inventory',
        title: 'Qualified Yoga Inventory',
        plainEnglish: 'Planetary combinations verified with three-valued logic (never forced yes/no)',
        sliceKey: 'yogas_doshas',
        rendererViewId: 'yogas-doshas',
        archetype: 'matrix',
        presetLens: 'yogas',
        availability: 'active',
        jyotishAliases: ['Raja Yoga', 'Dhana Yoga', 'Pancha Mahapurusha', 'Gajakesari', 'Budhaditya'],
      },
      {
        id: 'yoga-potency-integrity',
        pillarId: 'yogas',
        categoryId: 'yogas',
        label: 'Yoga Potency & Integrity',
        title: 'Yoga Potency & Integrity',
        plainEnglish: 'Purity class, condition coverage, and dependability ceiling for each active Yoga',
        sliceKey: 'yogas_doshas',
        rendererViewId: 'yogas-doshas',
        archetype: 'entity_explorer',
        presetLens: 'yoga_potency',
        availability: 'active',
        jyotishAliases: ['Yoga Strength', 'Purity', 'Qualification', 'Coverage'],
      },
      {
        id: 'yoga-participant-analysis',
        pillarId: 'yogas',
        categoryId: 'yogas',
        label: 'Yoga Participant Analysis',
        title: 'Yoga Participant Analysis',
        plainEnglish: 'Condition and authority of the planets forming each benefic combination',
        sliceKey: 'yogas_doshas',
        rendererViewId: 'yogas-doshas',
        archetype: 'entity_explorer',
        presetLens: 'yoga_participants',
        availability: 'active',
        jyotishAliases: ['Yoga Karaka', 'Participants', 'Formation Lords'],
      },
      {
        id: 'shared-yoga-mechanisms',
        pillarId: 'yogas',
        categoryId: 'yogas',
        label: 'Shared Yoga Mechanisms',
        title: 'Shared Yoga Mechanisms',
        plainEnglish: 'Overlapping formation clusters grouped so repeated names never inflate strength',
        sliceKey: 'yogas_doshas',
        rendererViewId: 'yogas-doshas',
        archetype: 'network',
        presetLens: 'clusters',
        availability: 'active',
        jyotishAliases: ['Overlap Clusters', 'Shared Mechanism', 'Yoga Grouping'],
      },
      {
        id: 'yoga-modifications',
        pillarId: 'yogas',
        categoryId: 'yogas',
        label: 'Yoga Modifications',
        title: 'Yoga Modifications',
        plainEnglish: 'Contextual reinforcements, attenuation, and structural qualifiers affecting Yogas',
        sliceKey: 'modifications',
        rendererViewId: 'modifications',
        archetype: 'evidence_ledger',
        presetLens: 'yoga_mods',
        availability: 'active',
        jyotishAliases: ['Yoga Bhanga', 'Reinforcement', 'Qualifiers', 'Modifications'],
      },
      {
        id: 'yoga-activation',
        pillarId: 'yogas',
        categoryId: 'yogas',
        label: 'Yoga Activation',
        title: 'Yoga Activation',
        plainEnglish: 'Timing periods and transits engaging the planets behind qualified Yogas',
        sliceKey: 'temporal',
        rendererViewId: 'windows',
        archetype: 'timeline',
        presetLens: 'yoga_activation',
        availability: 'partial',
        jyotishAliases: ['Dasha Activation', 'Gochar', 'Mahadasha', 'Yoga Timing'],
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
        label: 'Dosha Inventory',
        title: 'Dosha Inventory',
        plainEnglish: 'Challenging formations assessed calmly alongside independent Yogas without subtraction',
        sliceKey: 'yogas_doshas',
        rendererViewId: 'yogas-doshas',
        archetype: 'matrix',
        presetLens: 'doshas',
        availability: 'active',
        jyotishAliases: ['Mangal Dosha', 'Kuja Dosha', 'Kala Sarpa', 'Kemadruma', 'Shakat', 'Grahan'],
      },
      {
        id: 'dosha-severity-integrity',
        pillarId: 'doshas',
        categoryId: 'doshas',
        label: 'Dosha Severity & Integrity',
        title: 'Dosha Severity & Integrity',
        plainEnglish: 'Baseline affliction potency kept transparent separately from cancellation relief',
        sliceKey: 'yogas_doshas',
        rendererViewId: 'yogas-doshas',
        archetype: 'entity_explorer',
        presetLens: 'dosha_severity',
        availability: 'active',
        jyotishAliases: ['Original Potency', 'Affliction', 'Dosha Strength'],
      },
      {
        id: 'cancellation-mitigation',
        pillarId: 'doshas',
        categoryId: 'doshas',
        label: 'Cancellation & Mitigation',
        title: 'Cancellation & Mitigation',
        plainEnglish: 'Classical cancellation rules separated cleanly from independent benefic support',
        sliceKey: 'modifications',
        rendererViewId: 'modifications',
        archetype: 'evidence_ledger',
        presetLens: 'cancellation',
        availability: 'active',
        jyotishAliases: ['Neecha Bhanga', 'Dosha Cancellation', 'Parihara', 'Mitigation', 'Compensation'],
      },
      {
        id: 'residual-constraints',
        pillarId: 'doshas',
        categoryId: 'doshas',
        label: 'Residual Constraints',
        title: 'Residual Constraints',
        plainEnglish: 'Remaining friction or structural watchpoints retained after rule-based mitigation',
        sliceKey: 'yogas_doshas',
        rendererViewId: 'yogas-doshas',
        archetype: 'evidence_ledger',
        presetLens: 'residual',
        availability: 'active',
        jyotishAliases: ['Residual State', 'Remaining Tension', 'Unmitigated'],
      },
      {
        id: 'dosha-activation',
        pillarId: 'doshas',
        categoryId: 'doshas',
        label: 'Dosha Activation',
        title: 'Dosha Activation',
        plainEnglish: 'Life-chapter periods and transit alignments touching Dosha participants',
        sliceKey: 'temporal',
        rendererViewId: 'windows',
        archetype: 'timeline',
        presetLens: 'dosha_activation',
        availability: 'partial',
        jyotishAliases: ['Dashas', 'Gochar', 'Sade Sati', 'Activation Windows'],
      },
    ],
  },
  {
    id: 'relational',
    label: 'Relational Intelligence',
    subtitle: 'Aspects, friendships, exchanges & chains',
    views: [
      {
        id: 'planetary-relationship-matrix',
        pillarId: 'relational',
        categoryId: 'relational',
        label: 'Planetary Relationship Matrix',
        title: 'Planetary Relationship Matrix',
        plainEnglish: 'Natural and temporary friendships, mutual exchanges, and planetary pairings',
        sliceKey: 'planets',
        rendererViewId: 'planets',
        archetype: 'matrix',
        presetLens: 'relationships',
        availability: 'active',
        jyotishAliases: ['Panchadha Maitri', 'Naisargika', 'Tatkalika', 'Friendship', 'Parivartana'],
      },
      {
        id: 'aspect-intelligence',
        pillarId: 'relational',
        categoryId: 'relational',
        label: 'Aspect Intelligence',
        title: 'Aspect Intelligence',
        plainEnglish: 'Planetary sight channels, special aspects, and directional house influences',
        sliceKey: 'dispositors',
        rendererViewId: 'dispositors',
        archetype: 'network',
        presetLens: 'aspects',
        availability: 'partial',
        jyotishAliases: ['Drishti', 'Graha Drishti', 'Rashi Drishti', 'Aspects', 'Sight'],
      },
      {
        id: 'dispositor-networks',
        pillarId: 'relational',
        categoryId: 'relational',
        label: 'Dispositor Networks',
        title: 'Dispositor Networks',
        plainEnglish: 'Sign-ruler dependency flows, mutual exchanges, and cyclical reinforcement loops',
        sliceKey: 'dispositors',
        rendererViewId: 'dispositors',
        archetype: 'network',
        availability: 'active',
        jyotishAliases: ['Dispositor', 'Sign Lord Chain', 'Parivartana', 'Mutual Reception'],
      },
      {
        id: 'dependency-chains',
        pillarId: 'relational',
        categoryId: 'relational',
        label: 'Dependency Chains',
        title: 'Dependency Chains',
        plainEnglish: 'How outcomes flow from occupant planets through sign and Nakshatra dispositors',
        sliceKey: 'dispositors',
        rendererViewId: 'dispositors',
        archetype: 'network',
        presetLens: 'chains',
        availability: 'active',
        jyotishAliases: ['Root Dispositor', 'Dependency Tree', 'Chain', 'Cycles'],
      },
      {
        id: 'influence-footprints',
        pillarId: 'relational',
        categoryId: 'relational',
        label: 'Influence Footprints',
        title: 'Influence Footprints',
        plainEnglish: 'Where each planet projects authority across houses, configurations, and nodes',
        sliceKey: 'planets',
        rendererViewId: 'planets',
        archetype: 'matrix',
        presetLens: 'influence',
        availability: 'active',
        jyotishAliases: ['Footprint', 'Reach', 'Lordship Reach', 'Domain Projection'],
      },
      {
        id: 'cross-house-relationships',
        pillarId: 'relational',
        categoryId: 'relational',
        label: 'Cross-House Relationships',
        title: 'Cross-House Relationships',
        plainEnglish: 'Directional connections linking house lords, placements, and aspected houses',
        sliceKey: 'structural',
        rendererViewId: 'criticality',
        archetype: 'matrix',
        presetLens: 'house_links',
        availability: 'active',
        jyotishAliases: ['House Links', 'Sambandha', '12x12 House Graph'],
      },
    ],
  },
  {
    id: 'structural',
    label: 'Structural Intelligence',
    subtitle: 'Chart hubs, bottlenecks & alternative paths',
    views: [
      {
        id: 'dominant-planetary-cores',
        pillarId: 'structural',
        categoryId: 'structural',
        label: 'Dominant Planetary Cores',
        title: 'Dominant Planetary Cores',
        plainEnglish: 'Planets and cyclical basins anchoring the overall structure of the chart',
        sliceKey: 'structural',
        rendererViewId: 'criticality',
        archetype: 'network',
        presetLens: 'cores',
        availability: 'active',
        jyotishAliases: ['Final Dispositor', 'Core Hub', 'Cycle Basin', 'Planetary Hub'],
      },
      {
        id: 'structural-authority',
        pillarId: 'structural',
        categoryId: 'structural',
        label: 'Structural Authority',
        title: 'Structural Authority',
        plainEnglish: 'How governing weight distributes across planets and sign rulers',
        sliceKey: 'dispositors',
        rendererViewId: 'dispositors',
        archetype: 'matrix',
        presetLens: 'authority',
        availability: 'active',
        jyotishAliases: ['Authority Distribution', 'Structural Weight', 'Centrality'],
      },
      {
        id: 'dependency-concentration',
        pillarId: 'structural',
        categoryId: 'structural',
        label: 'Dependency Concentration',
        title: 'Dependency Concentration',
        plainEnglish: 'Whether chart power is concentrated in one planet or balanced across many',
        sliceKey: 'dispositors',
        rendererViewId: 'dispositors',
        archetype: 'matrix',
        presetLens: 'concentration',
        availability: 'active',
        jyotishAliases: ['Concentration', 'Herfindahl', 'Single Anchor', 'Dominance'],
      },
      {
        id: 'criticality-bottlenecks',
        pillarId: 'structural',
        categoryId: 'structural',
        label: 'Criticality & Bottlenecks',
        title: 'Criticality & Bottlenecks',
        plainEnglish: 'Single-point structural dependencies where multiple life areas rely on one planet',
        sliceKey: 'structural',
        rendererViewId: 'criticality',
        archetype: 'network',
        availability: 'active',
        jyotishAliases: ['Bottleneck', 'Single Point of Failure', 'Critical Planet', 'Structural Graph'],
      },
      {
        id: 'alternative-pathways',
        pillarId: 'structural',
        categoryId: 'structural',
        label: 'Alternative Pathways',
        title: 'Alternative Pathways',
        plainEnglish: 'Secondary supporting channels and backup routes when primary pathways face strain',
        sliceKey: 'structural',
        rendererViewId: 'criticality',
        archetype: 'network',
        presetLens: 'backups',
        availability: 'active',
        jyotishAliases: ['Backup Routes', 'Secondary Channel', 'Redundancy', 'Alternative Delivery'],
      },
      {
        id: 'structural-resilience',
        pillarId: 'structural',
        categoryId: 'structural',
        label: 'Structural Resilience',
        title: 'Structural Resilience',
        plainEnglish: 'Capacity of the chart architecture to absorb stress through independent supports',
        sliceKey: 'structural',
        rendererViewId: 'criticality',
        archetype: 'overview',
        presetLens: 'resilience',
        availability: 'active',
        jyotishAliases: ['Resilience', 'Chart Stability', 'Independent Support'],
      },
      {
        id: 'emergent-chart-patterns',
        pillarId: 'structural',
        categoryId: 'structural',
        label: 'Emergent Chart Patterns',
        title: 'Emergent Chart Patterns',
        plainEnglish: 'Whole-chart topological patterns emerging from house and planet clustering',
        sliceKey: 'structural',
        rendererViewId: 'criticality',
        archetype: 'overview',
        presetLens: 'patterns',
        availability: 'active',
        jyotishAliases: ['Chart Patterns', 'Hemisphere', 'Clustering', 'Topology'],
      },
    ],
  },
  {
    id: 'divisional',
    label: 'Divisional Intelligence',
    subtitle: 'Navamsa, Dashamsa & harmonic alignment',
    views: [
      {
        id: 'divisional-overview',
        pillarId: 'divisional',
        categoryId: 'divisional',
        label: 'Divisional Overview',
        title: 'Divisional Overview',
        plainEnglish: 'Summary across D1 birth chart, D9 Navamsa, D10 Dashamsa, and key harmonic charts',
        sliceKey: 'vargas',
        rendererViewId: 'vargas',
        archetype: 'overview',
        availability: 'active',
        jyotishAliases: ['Varga', 'Shodashvarga', 'Navamsa', 'D9', 'Dashamsa', 'D10'],
      },
      {
        id: 'planetary-divisional-profiles',
        pillarId: 'divisional',
        categoryId: 'divisional',
        label: 'Planetary Divisional Profiles',
        title: 'Planetary Divisional Profiles',
        plainEnglish: 'How each planet is placed across D1, D9, D10, and Vimshopaka dignity tiers',
        sliceKey: 'vargas',
        rendererViewId: 'vargas',
        archetype: 'matrix',
        presetLens: 'planet_vargas',
        availability: 'active',
        jyotishAliases: ['Vimshopaka', 'D9 Placement', 'D10 Placement', 'Varga Bala'],
      },
      {
        id: 'cross-divisional-comparison',
        pillarId: 'divisional',
        categoryId: 'divisional',
        label: 'Cross-Divisional Comparison',
        title: 'Cross-Divisional Comparison',
        plainEnglish: 'Comparing outer natal promise in D1 against inner resilience in D9 Navamsa',
        sliceKey: 'vargas',
        rendererViewId: 'vargas',
        archetype: 'matrix',
        presetLens: 'd1_d9',
        availability: 'active',
        jyotishAliases: ['D1 vs D9', 'Navamsa Congruence', 'Pushkara Navamsa'],
      },
      {
        id: 'reinforcement-contradictions',
        pillarId: 'divisional',
        categoryId: 'divisional',
        label: 'Reinforcement & Contradictions',
        title: 'Reinforcement & Contradictions',
        plainEnglish: 'Places where divisional strength reinforces D1 or reveals quiet divergence',
        sliceKey: 'conflicts',
        rendererViewId: 'conflicts',
        archetype: 'evidence_ledger',
        presetLens: 'divisional_conflicts',
        availability: 'active',
        jyotishAliases: ['Cross-Divisional Divergence', 'D9 Support', 'Contradiction'],
      },
      {
        id: 'vargottama-dignity',
        pillarId: 'divisional',
        categoryId: 'divisional',
        label: 'Vargottama & Dignity',
        title: 'Vargottama & Dignity',
        plainEnglish: 'Planets holding identical signs across D1 and D9 plus harmonic dignity echoes',
        sliceKey: 'vargas',
        rendererViewId: 'vargas',
        archetype: 'matrix',
        presetLens: 'vargottama',
        availability: 'active',
        jyotishAliases: ['Vargottama', 'Devalokamsa', 'Parijatamsa', 'Varga Dignity'],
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
        label: 'Responsibility Matrix',
        title: 'Responsibility Matrix',
        plainEnglish: 'How functional roles, house lordships, and significations map across planets',
        sliceKey: 'deliverability',
        rendererViewId: 'pathways',
        archetype: 'matrix',
        presetLens: 'responsibilities',
        availability: 'active',
        jyotishAliases: ['Functional Benefic', 'Functional Malefic', 'Yogakaraka', 'Maraka'],
      },
      {
        id: 'potential-vs-deliverability',
        pillarId: 'functional',
        categoryId: 'functional',
        label: 'Potential vs. Deliverability',
        title: 'Potential vs. Deliverability',
        plainEnglish: 'Distinguishing innate chart promise from practical structural delivery capacity',
        sliceKey: 'deliverability',
        rendererViewId: 'pathways',
        archetype: 'matrix',
        presetLens: 'potential_delivery',
        availability: 'active',
        jyotishAliases: ['Promise vs Delivery', 'Natal Potential', 'Deliverability'],
      },
      {
        id: 'functional-expression-pathways',
        pillarId: 'functional',
        categoryId: 'functional',
        label: 'Functional Expression Pathways',
        title: 'Functional Expression Pathways',
        plainEnglish: 'Step-by-step delivery routes connecting house lords, dispositors, and KP layers',
        sliceKey: 'deliverability',
        rendererViewId: 'pathways',
        archetype: 'network',
        availability: 'active',
        jyotishAliases: ['Expression Pathways', 'KP Sub-Lord', 'Delivery Route'],
      },
      {
        id: 'prerequisites-limitations',
        pillarId: 'functional',
        categoryId: 'functional',
        label: 'Prerequisites & Limitations',
        title: 'Prerequisites & Limitations',
        plainEnglish: 'Missing conditions, bottlenecks, or delays that govern when promise can manifest',
        sliceKey: 'deliverability',
        rendererViewId: 'pathways',
        archetype: 'evidence_ledger',
        presetLens: 'prerequisites',
        availability: 'active',
        jyotishAliases: ['Prerequisites', 'Bottlenecks', 'Delay Conditions', 'Constraints'],
      },
    ],
  },
  {
    id: 'domains',
    label: 'Life Domain Intelligence',
    subtitle: 'Nine real-world life domains analyzed independently',
    views: [
      {
        id: 'life-domain-overview',
        pillarId: 'domains',
        categoryId: 'domains',
        label: 'Life Domain Overview',
        title: 'Life Domain Overview',
        plainEnglish: 'Supporting signals and constraining pressures shown side by side across all nine domains',
        sliceKey: 'domains',
        rendererViewId: 'domains',
        archetype: 'overview',
        availability: 'active',
        jyotishAliases: ['Life Areas', 'Domain Matrix', 'Dharma Artha Kama Moksha'],
      },
      {
        id: 'wealth-matrix',
        pillarId: 'domains',
        categoryId: 'domains',
        label: 'Wealth Matrix',
        title: 'Wealth Matrix',
        plainEnglish: 'Resources, savings, income channels, and financial pressure points (Houses 2, 11 & Jupiter)',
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
        label: 'Career Matrix',
        title: 'Career Matrix',
        plainEnglish: 'Vocation, leadership, public standing, and work responsibilities (Houses 10, 6 & Dashamsa)',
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
        label: 'Relationship Matrix',
        title: 'Relationship Matrix',
        plainEnglish: 'Partnership harmony, marriage dynamics, and mutual expectations (House 7, Venus & D9)',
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
        label: 'Family & Children',
        title: 'Family & Children',
        plainEnglish: 'Lineage roots, home warmth, creative legacy, and offspring indicators (Houses 2, 4 & 5)',
        sliceKey: 'domains',
        rendererViewId: 'domains',
        archetype: 'domain_lens',
        presetLens: 'family',
        availability: 'active',
        jyotishAliases: ['Kutumba', 'Putra Bhava', 'Children', 'Family', 'House 5', 'Saptamsa'],
      },
      {
        id: 'education-knowledge',
        pillarId: 'domains',
        categoryId: 'domains',
        label: 'Education & Knowledge',
        title: 'Education & Knowledge',
        plainEnglish: 'Learning capacity, analytical depth, mentorship, and higher study (Houses 4, 5, 9 & Mercury)',
        sliceKey: 'domains',
        rendererViewId: 'domains',
        archetype: 'domain_lens',
        presetLens: 'education',
        availability: 'active',
        jyotishAliases: ['Vidya', 'Budha', 'Study', 'Wisdom', 'House 4', 'House 5', 'House 9'],
      },
      {
        id: 'health-vitality',
        pillarId: 'domains',
        categoryId: 'domains',
        label: 'Health & Vitality',
        title: 'Health & Vitality',
        plainEnglish: 'Constitutional resilience, recovery capacity, and stress watchpoints (Lagna, 6, 8 & Sun)',
        sliceKey: 'domains',
        rendererViewId: 'domains',
        archetype: 'domain_lens',
        presetLens: 'health',
        availability: 'partial',
        jyotishAliases: ['Arogya', 'Roga Bhava', 'Vitality', 'House 1', 'House 6', 'House 8'],
      },
      {
        id: 'property-assets',
        pillarId: 'domains',
        categoryId: 'domains',
        label: 'Property & Assets',
        title: 'Property & Assets',
        plainEnglish: 'Real estate, home stability, vehicles, and fixed holdings (House 4, Mars & Chaturthamsa)',
        sliceKey: 'domains',
        rendererViewId: 'domains',
        archetype: 'domain_lens',
        presetLens: 'property',
        availability: 'active',
        jyotishAliases: ['Bhumi', 'Sukha Bhava', 'Real Estate', 'Home', 'House 4', 'D4'],
      },
      {
        id: 'spirituality-transformation',
        pillarId: 'domains',
        categoryId: 'domains',
        label: 'Spirituality & Transformation',
        title: 'Spirituality & Transformation',
        plainEnglish: 'Inner contemplation, dharma, solitude, and deep transitions (Houses 8, 9, 12 & Ketu)',
        sliceKey: 'domains',
        rendererViewId: 'domains',
        archetype: 'domain_lens',
        presetLens: 'spirituality',
        availability: 'active',
        jyotishAliases: ['Moksha', 'Dharma', 'Tapa', 'House 9', 'House 12', 'Ketu', 'Jupiter'],
      },
    ],
  },
  {
    id: 'timing',
    label: 'Timing Intelligence',
    subtitle: 'Dashas, sky transits & activation windows',
    views: [
      {
        id: 'current-period-overview',
        pillarId: 'timing',
        categoryId: 'timing',
        label: 'Current Period Overview',
        title: 'Current Period Overview',
        plainEnglish: 'Active Mahadasha, Antardasha, and Pratyantardasha stack for the selected date',
        sliceKey: 'temporal',
        rendererViewId: 'verification',
        archetype: 'overview',
        availability: 'active',
        jyotishAliases: ['Mahadasha', 'Antardasha', 'Pratyantardasha', 'Vimshottari', 'Timing Ledger'],
      },
      {
        id: 'period-lord-deliverability',
        pillarId: 'timing',
        categoryId: 'timing',
        label: 'Period Lord Deliverability',
        title: 'Period Lord Deliverability',
        plainEnglish: 'How well active Dasha lords can express their natal responsibilities right now',
        sliceKey: 'deliverability',
        rendererViewId: 'pathways',
        archetype: 'entity_explorer',
        presetLens: 'period_lords',
        availability: 'active',
        jyotishAliases: ['Dasha Lord', 'Bhukti Lord', 'Deliverability', 'Natal Immutability'],
      },
      {
        id: 'configuration-activation',
        pillarId: 'timing',
        categoryId: 'timing',
        label: 'Configuration Activation',
        title: 'Configuration Activation',
        plainEnglish: 'Which natal Yogas, Doshas, and structural themes are highlighted in this timeframe',
        sliceKey: 'temporal',
        rendererViewId: 'windows',
        archetype: 'timeline',
        presetLens: 'configs',
        availability: 'active',
        jyotishAliases: ['Yoga Activation', 'Dosha Activation', 'Corridors', 'Gochar'],
      },
      {
        id: 'multi-clock-comparison',
        pillarId: 'timing',
        categoryId: 'timing',
        label: 'Multi-Clock Comparison',
        title: 'Timing Convergence',
        plainEnglish: 'Synchronized Vimshottari, Chara, KP, and sky transit timing tracks',
        sliceKey: 'temporal',
        rendererViewId: 'clocks',
        archetype: 'timeline',
        availability: 'active',
        jyotishAliases: ['Timing Convergence', 'Vimshottari', 'Chara Dasha', 'Multi-Clock', 'Gochar'],
      },
      {
        id: 'transit-relationships',
        pillarId: 'timing',
        categoryId: 'timing',
        label: 'Transit Relationships',
        title: 'Transit Relationships',
        plainEnglish: 'Current sky planets mapped against natal houses and Sarvashtakavarga bindu support',
        sliceKey: 'temporal',
        rendererViewId: 'clocks',
        archetype: 'matrix',
        presetLens: 'transits',
        availability: 'active',
        jyotishAliases: ['Gochar', 'Transits', 'SAV Bindus', 'Saturn Transit', 'Jupiter Transit'],
      },
      {
        id: 'temporal-windows',
        pillarId: 'timing',
        categoryId: 'timing',
        label: 'Temporal Windows',
        title: 'Temporal Windows',
        plainEnglish: 'Core and envelope activation windows with supporting and constraining channels',
        sliceKey: 'temporal',
        rendererViewId: 'windows',
        archetype: 'timeline',
        availability: 'active',
        jyotishAliases: ['Activation Windows', 'Core Window', 'Envelope Window', 'Step Transitions'],
      },
    ],
  },
  {
    id: 'evidence',
    label: 'Evidence & Reliability',
    subtitle: 'Conflicts, modifications & birth-data audit',
    views: [
      {
        id: 'supporting-constraining-evidence',
        pillarId: 'evidence',
        categoryId: 'evidence',
        label: 'Supporting & Constraining Evidence',
        title: 'Supporting & Constraining Evidence',
        plainEnglish: 'Dual-channel inspection keeping positive and limiting factors uncollapsed',
        sliceKey: 'conflicts',
        rendererViewId: 'conflicts',
        archetype: 'evidence_ledger',
        presetLens: 'dual_channels',
        availability: 'active',
        jyotishAliases: ['Evidence', 'Dual Channel', 'Non-Averaging', 'Support vs Constraint'],
      },
      {
        id: 'conflict-reconciliation',
        pillarId: 'evidence',
        categoryId: 'evidence',
        label: 'Conflict & Reconciliation',
        title: 'Conflict & Reconciliation',
        plainEnglish: 'Multi-system tensions preserved with rule-qualified reconciliation rationale',
        sliceKey: 'conflicts',
        rendererViewId: 'conflicts',
        archetype: 'evidence_ledger',
        availability: 'active',
        jyotishAliases: ['Conflict Explorer', 'Reconciliation', 'Competing Signals'],
      },
      {
        id: 'modification-ledger',
        pillarId: 'evidence',
        categoryId: 'evidence',
        label: 'Modification Ledger',
        title: 'Modification Ledger',
        plainEnglish: 'Debilitation cancellations, attenuation rules, and independent compensating supports',
        sliceKey: 'modifications',
        rendererViewId: 'modifications',
        archetype: 'evidence_ledger',
        availability: 'active',
        jyotishAliases: ['Neecha Bhanga', 'Modification', 'Cancellation', 'Compensation'],
      },
      {
        id: 'robust-natal-core',
        pillarId: 'evidence',
        categoryId: 'evidence',
        label: 'Robust Natal Core',
        title: 'Robust Natal Core',
        plainEnglish: 'Findings that remain stable across small birth-time shifts and rule variations',
        sliceKey: 'overview',
        rendererViewId: 'synthesis',
        archetype: 'overview',
        presetLens: 'robust_core',
        availability: 'active',
        jyotishAliases: ['Robust Core', 'Stability', 'Birth-Time Tolerance'],
      },
      {
        id: 'methodological-sensitivity',
        pillarId: 'evidence',
        categoryId: 'evidence',
        label: 'Methodological Sensitivity',
        title: 'Methodological Sensitivity',
        plainEnglish: 'How house frame choices, node conventions, or cusp boundaries affect readings',
        sliceKey: 'dependability',
        rendererViewId: 'dependability',
        archetype: 'evidence_ledger',
        presetLens: 'sensitivity',
        availability: 'active',
        jyotishAliases: ['Sensitivity', 'True vs Mean Node', 'Sripati vs Whole Sign', 'Boundary'],
      },
      {
        id: 'birth-data-dependability',
        pillarId: 'evidence',
        categoryId: 'evidence',
        label: 'Birth-Data Dependability',
        title: 'Birth-Data Dependability',
        plainEnglish: 'Dataset readiness, strength provenance, and chart input completeness audit',
        sliceKey: 'dependability',
        rendererViewId: 'dependability',
        archetype: 'evidence_ledger',
        availability: 'active',
        jyotishAliases: ['Data Dependability', 'Provenance', 'Completeness', 'Birth Data'],
      },
    ],
  },
  {
    id: 'workspace',
    label: 'Analytical Workspace',
    subtitle: 'Cross-entity tools, traces & saved views',
    views: [
      {
        id: 'compare-entities',
        pillarId: 'workspace',
        categoryId: 'workspace',
        label: 'Compare Entities',
        title: 'Compare Entities',
        plainEnglish: 'Inspect and compare planetary strengths, authorities, and house links side by side',
        sliceKey: 'planets',
        rendererViewId: 'planets',
        archetype: 'workspace_tool',
        presetLens: 'compare',
        availability: 'active',
        jyotishAliases: ['Compare', 'Side-by-Side', 'Planetary Comparison'],
      },
      {
        id: 'overlay-analytical-perspectives',
        pillarId: 'workspace',
        categoryId: 'workspace',
        label: 'Overlay Analytical Perspectives',
        title: 'Overlay Analytical Perspectives',
        plainEnglish: 'Examine how Parashari, Sripati, and KP house lenses frame the same placements',
        sliceKey: 'houses',
        rendererViewId: 'houses',
        archetype: 'workspace_tool',
        presetLens: 'overlay',
        availability: 'active',
        jyotishAliases: ['Overlay', 'Whole Sign vs KP', 'Multi-System Overlay'],
      },
      {
        id: 'trace-analytical-findings',
        pillarId: 'workspace',
        categoryId: 'workspace',
        label: 'Trace Analytical Findings',
        title: 'Trace Analytical Findings',
        plainEnglish: 'Select any chart element to open its evidence trail and methodological lineage',
        sliceKey: 'overview',
        rendererViewId: 'synthesis',
        archetype: 'workspace_tool',
        presetLens: 'trace',
        availability: 'active',
        jyotishAliases: ['Lineage', 'Inspector', 'Evidence Trail', 'Source Data'],
      },
      {
        id: 'structural-experiments',
        pillarId: 'workspace',
        categoryId: 'workspace',
        label: 'Structural Experiments',
        title: 'Structural Experiments',
        plainEnglish: 'Explore alternative pathways and structural resilience scenarios safely',
        sliceKey: 'structural',
        rendererViewId: 'criticality',
        archetype: 'workspace_tool',
        presetLens: 'experiments',
        availability: 'partial',
        jyotishAliases: ['Scenarios', 'What-If', 'Structural Simulation'],
      },
      {
        id: 'saved-workspaces',
        pillarId: 'workspace',
        categoryId: 'workspace',
        label: 'Saved Workspaces',
        title: 'Saved Workspaces',
        plainEnglish: 'Quick access to your recent investigative views and chart configurations',
        sliceKey: 'overview',
        rendererViewId: 'synthesis',
        archetype: 'workspace_tool',
        presetLens: 'saved',
        availability: 'deferred',
        jyotishAliases: ['Bookmarks', 'Saved Views', 'Workspace History'],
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
  synthesis: { categoryId: 'overview', viewId: 'chart-intelligence-overview' },
  dependability: { categoryId: 'evidence', viewId: 'birth-data-dependability' },
  planets: { categoryId: 'planets', viewId: 'planetary-overview' },
  ascendant: { categoryId: 'ascendant', viewId: 'ascendant-profile' },
  houses: { categoryId: 'houses', viewId: 'house-overview' },
  vargas: { categoryId: 'divisional', viewId: 'divisional-overview' },
  dispositors: { categoryId: 'relational', viewId: 'dispositor-networks' },
  criticality: { categoryId: 'structural', viewId: 'criticality-bottlenecks' },
  'yogas-doshas': { categoryId: 'yogas', viewId: 'qualified-yoga-inventory' },
  yogas_doshas: { categoryId: 'yogas', viewId: 'qualified-yoga-inventory' },
  modifications: { categoryId: 'evidence', viewId: 'modification-ledger' },
  conflicts: { categoryId: 'evidence', viewId: 'conflict-reconciliation' },
  pathways: { categoryId: 'functional', viewId: 'functional-expression-pathways' },
  deliverability: { categoryId: 'functional', viewId: 'functional-expression-pathways' },
  domains: { categoryId: 'domains', viewId: 'life-domain-overview' },
  clocks: { categoryId: 'timing', viewId: 'multi-clock-comparison' },
  temporal: { categoryId: 'timing', viewId: 'multi-clock-comparison' },
  windows: { categoryId: 'timing', viewId: 'temporal-windows' },
  verification: { categoryId: 'timing', viewId: 'current-period-overview' },
  sandbox: { categoryId: 'laboratory', viewId: 'experimental-model-comparison' },
  lab_models: { categoryId: 'laboratory', viewId: 'experimental-model-comparison' },
  refinements: { categoryId: 'laboratory', viewId: 'mathematical-refinement' },
  lab_refinements: { categoryId: 'laboratory', viewId: 'mathematical-refinement' },
};

const LEGACY_PILLAR_ROUTE_MAP: Readonly<Record<string, ChartIntelligenceCategoryId>> = {
  entities: 'planets',
  configurations: 'yogas',
  deliverability: 'functional',
  temporal: 'timing',
  houses: 'houses',
  'yogas & doshas': 'yogas',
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
    const directView =
      directPillar.views.find((v) => v.id === normView) ||
      (normView && LEGACY_VIEW_ROUTE_MAP[normView]
        ? directPillar.views.find((v) => v.id === LEGACY_VIEW_ROUTE_MAP[normView].viewId)
        : undefined) ||
      directPillar.views[0];
    return { pillar: directPillar, view: directView };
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

  return { pillar: availablePillars[0], view: availablePillars[0].views[0] };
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
  const mapped = LEGACY_VIEW_ROUTE_MAP[key];
  if (mapped) return { pillar: mapped.categoryId, view: mapped.viewId };
  const found = ALL_INTELLIGENCE_VIEWS.find((v) => v.sliceKey === key);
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
