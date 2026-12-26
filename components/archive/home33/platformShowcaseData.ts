export type ShowcaseIconKey =
  | 'activity'
  | 'alert_triangle'
  | 'arrow_left_right'
  | 'bar_chart'
  | 'book_open'
  | 'briefcase'
  | 'calendar'
  | 'clock'
  | 'compass'
  | 'cpu'
  | 'eye'
  | 'file_search'
  | 'flame'
  | 'gauge'
  | 'git_branch'
  | 'globe'
  | 'grid'
  | 'heart'
  | 'heart_pulse'
  | 'home'
  | 'layers'
  | 'lightbulb'
  | 'line_chart'
  | 'lock'
  | 'message_square'
  | 'network'
  | 'orbit'
  | 'radar'
  | 'route'
  | 'scale'
  | 'search_check'
  | 'shield_alert'
  | 'shield_check'
  | 'sliders'
  | 'sparkles'
  | 'sun'
  | 'target'
  | 'trending_up'
  | 'user_check'
  | 'users'
  | 'wallet'
  | 'zap';

export interface ShowcaseCapabilityItem {
  title: string;
  description: string;
  icon: ShowcaseIconKey;
}

export interface ShowcaseOverviewCard {
  targetItemId: string;
  title: string;
  description: string;
  keywords: [string, string, string];
  icon: ShowcaseIconKey;
}

export interface TemporalSwimlaneBar {
  startPct: number;
  widthPct: number;
  tone: 'mahadasha' | 'antardasha' | 'transit' | 'yoga' | 'convergence';
}

export interface TemporalSwimlaneRow {
  label: string;
  detail: string;
  bars: TemporalSwimlaneBar[];
}

export interface ShowcaseComparisonRow {
  icon: ShowcaseIconKey;
  dimension: string;
  genericAi: string;
  cosmicCouncil: string;
}

export interface ShowcaseEcosystemPipelineStep {
  label: string;
  icon?: ShowcaseIconKey;
}

export interface ShowcaseComparisonEcosystem {
  eyebrow: string;
  headline: string;
  description: string;
  genericAiTitle: string;
  genericAiSubtitle: string;
  genericAiSteps: string[];
  cosmicCouncilTitle: string;
  cosmicCouncilSubtitle: string;
  cosmicCouncilSteps: ShowcaseEcosystemPipelineStep[];
  closingStatement: string;
}

export type PerspectiveImageKey =
  | 'vedic'
  | 'western'
  | 'hellenistic'
  | 'modern'
  | 'tarot'
  | 'numerology';

export interface ShowcasePerspectiveCard {
  id: string;
  title: string;
  roleLabel: string;
  isPrimaryFoundation?: boolean;
  description: string;
  imageKey: PerspectiveImageKey;
  imageAlt: string;
}

export type ShowcaseItemLayout =
  | 'overview_grid'
  | 'capability_grid'
  | 'temporal_split'
  | 'comparison_matrix'
  | 'perspectives_grid'
  | 'ai_astrologers_masonry'
  | 'daily_guidance_apps'
  | 'chat_demos';

export type ShowcaseMenuGroup =
  | 'FOUNDATIONAL INTELLIGENCE'
  | 'ADVANCED ANALYSIS'
  | 'TEMPORAL INTELLIGENCE'
  | 'PERSONALISED EXPERIENCE'
  | 'WHO CAN USE';

export interface ShowcaseMenuItem {
  id: string;
  menuGroup?: ShowcaseMenuGroup;
  menuLabel: string;
  menuIcon: ShowcaseIconKey;
  layout: ShowcaseItemLayout;
  eyebrow: string;
  headline: string;
  subtitle: string;
  primaryCta?: {
    label: string;
    to: string;
  };
  secondaryCta?: {
    label: string;
    scrollToId: string;
  };
  sectionHeading?: string;
  overviewCards?: ShowcaseOverviewCard[];
  capabilities?: ShowcaseCapabilityItem[];
  capabilitiesColumns?: 2 | 3 | 4;
  temporalCard?: {
    title: string;
    years: string[];
    rows: TemporalSwimlaneRow[];
    caption: string;
  };
  comparisonRows?: ShowcaseComparisonRow[];
  comparisonEcosystem?: ShowcaseComparisonEcosystem;
  comparisonFootnote?: string;
  perspectiveCards?: ShowcasePerspectiveCard[];
  perspectiveClosingStatement?: string;
}

export const PLATFORM_SHOWCASE_ITEMS: ShowcaseMenuItem[] = [
  {
    id: 'overview',
    menuGroup: 'FOUNDATIONAL INTELLIGENCE',
    menuLabel: 'Overview',
    menuIcon: 'grid',
    layout: 'overview_grid',
    eyebrow: 'ADVANCED BIRTH CHART INTELLIGENCE',
    headline: 'A Complete Astrological Intelligence Suite',
    subtitle:
      'Explore every critical dimension of your birth chart through specialised, computationally advanced astrological analysis.',
    overviewCards: [
      {
        targetItemId: 'chart_potential',
        title: 'Chart Potential',
        description:
          'Assess the health, strength and functional capabilities of planets, houses, yogas and doshas.',
        keywords: ['Planetary Health', 'House Strength', 'Yoga & Dosha Analysis'],
        icon: 'bar_chart',
      },
      {
        targetItemId: 'planetary_interactions',
        title: 'Planetary Interactions',
        description:
          'Decode how planets and houses interact, reinforce, contradict and modify one another.',
        keywords: ['Dependencies', 'Conflicts & Reconciliation', 'Modifications'],
        icon: 'git_branch',
      },
      {
        targetItemId: 'chart_structure',
        title: 'Chart Structure',
        description:
          'Examine the overall structural balance, critical support, vulnerabilities and chart robustness.',
        keywords: ['Structural Strength', 'Vulnerabilities', 'Criticality Analysis'],
        icon: 'orbit',
      },
      {
        targetItemId: 'life_domains',
        title: 'Life Domains',
        description:
          'Investigate the combined planetary indications, support and constraints across key areas of life.',
        keywords: ['Career & Profession', 'Wealth & Resources', 'Relationships'],
        icon: 'compass',
      },
      {
        targetItemId: 'pathways_outcomes',
        title: 'Pathways & Outcomes',
        description:
          'Distinguish theoretical potential from practical deliverability and explore alternative pathways under varying conditions.',
        keywords: ['Functional Potential', 'Bottlenecks', 'Alternative Pathways'],
        icon: 'route',
      },
      {
        targetItemId: 'planetary_activation',
        title: 'Planetary Activation',
        description:
          'Analyse how natal configurations unfold over time through planetary periods, transits and multiple timing methodologies.',
        keywords: ['Timing Analysis', 'Period Deliverability', 'Activation Windows'],
        icon: 'calendar',
      },
      {
        targetItemId: 'timing_intelligence',
        title: 'Timing Intelligence',
        description:
          "Explore when and how your chart's potential becomes active through planetary periods, transits and multiple timing techniques.",
        keywords: ['Planetary Periods', 'Transit Convergence', 'Opportunity Windows'],
        icon: 'clock',
      },
      {
        targetItemId: 'analytical_exploration',
        title: 'Analytical Exploration',
        description:
          'Go beyond ready-made interpretations and explore your chart like a researcher with interactive tools and structured views.',
        keywords: ['Comparative Matrices', 'Influence Mapping', 'What-If Exploration'],
        icon: 'layers',
      },
      {
        targetItemId: 'analytical_integrity',
        title: 'Analytical Integrity',
        description:
          'Understand the reasoning behind every interpretation through evidence traceability, conflict reconciliation and sensitivity checks.',
        keywords: ['Evidence Traceability', 'Sensitivity Analysis', 'Dependability'],
        icon: 'shield_check',
      },
      {
        targetItemId: 'ai_consultations',
        title: 'AI Consultations',
        description:
          'Explore the questions that matter with AI astrologers who understand your birth chart, personal circumstances and changing phases.',
        keywords: ['Personal Astrologer', 'Multiple Perspectives', 'Full-Chart Reasoning'],
        icon: 'message_square',
      },
      {
        targetItemId: 'ai_astrologers',
        title: 'AI Astrologers',
        description:
          'Meet dedicated spiritual guides and astrological specialists across Vedic, Western, Evolutionary, and Tarot traditions.',
        keywords: ['Vedic & Western', 'Tarot Guides', 'Diverse Styles'],
        icon: 'users',
      },
      {
        targetItemId: 'daily_guidance',
        title: 'Daily Guidance',
        description:
          'Access personalised daily, weekly, and monthly horoscopes, live transits, Dasha tracking, and specialised chart tools.',
        keywords: ['Daily Horoscope', 'Live Transits', 'Dasha & Breakdown'],
        icon: 'sun',
      },
      {
        targetItemId: 'chat_demos',
        title: 'Chat',
        description:
          'Read full one-on-one consultation dialogues across career, love, repeating patterns, life transitions, and interactive Tarot spreads.',
        keywords: ['Live Transcripts', 'Tarot in Chat', 'Contextual Counsel'],
        icon: 'message_square',
      },
      {
        targetItemId: 'ai_comparison',
        title: 'AI Comparison',
        description:
          'See how dedicated chart calculations, multidimensional analytics and integrated investigations go beyond general-purpose AI.',
        keywords: ['Calculation Engine', 'Investigation Workflows', 'Connected Ecosystem'],
        icon: 'scale',
      },
      {
        targetItemId: 'personal_use',
        title: 'Personal Use',
        description:
          'Chat with your personal astrologer, get deep synthesized interpretations, ask unlimited follow-ups and learn at your own pace.',
        keywords: ['Personal Astrologer', 'Follow Ups', 'Private & Secure'],
        icon: 'user_check',
      },
      {
        targetItemId: 'professional_use',
        title: 'Professional Use',
        description:
          'Refine your analysis with 600+ data points, manage client histories, add your own formulas and generate custom reports.',
        keywords: ['Client Management', 'Custom Formulas', 'Report Generator'],
        icon: 'briefcase',
      },
    ],
  },
  {
    id: 'chart_structure',
    menuGroup: 'FOUNDATIONAL INTELLIGENCE',
    menuLabel: 'Chart Structure',
    menuIcon: 'orbit',
    layout: 'capability_grid',
    eyebrow: 'CHART STRUCTURE & FOUNDATIONS',
    headline: 'Analyse Your Chart Structure',
    subtitle:
      'Examine the overall structural balance, critical support, vulnerabilities and chart robustness. Understand how the core framework of your chart shapes its unique expression.',
    primaryCta: {
      label: 'Explore Chart Structure',
      to: '/app/intelligence?preview=1',
    },
    secondaryCta: {
      label: 'See It in Action',
      scrollToId: 'observatory-showcase',
    },
    sectionHeading: 'COMPREHENSIVE STRUCTURE ANALYSIS',
    capabilitiesColumns: 4,
    capabilities: [
      {
        title: 'Structural Balance Analysis',
        description:
          'Assess the distribution of planets across signs, houses and elements to evaluate overall chart equilibrium.',
        icon: 'scale',
      },
      {
        title: 'Chart Strength Assessment',
        description:
          'Measure core and supportive planetary strength using essential dignities, aspects and house placement.',
        icon: 'bar_chart',
      },
      {
        title: 'Angular Emphasis Analysis',
        description:
          "Evaluate the influence of angular houses (1st, 4th, 7th, 10th) on your chart's structure and life direction.",
        icon: 'compass',
      },
      {
        title: 'Elemental & Modality Profile',
        description:
          'Understand the balance of elements (fire, earth, air, water) and modalities (cardinal, fixed, mutable) in your chart.',
        icon: 'flame',
      },
      {
        title: 'House Distribution Analysis',
        description:
          'Assess planetary concentration across houses, identify key focal areas and potential imbalances.',
        icon: 'home',
      },
      {
        title: 'Aspect Framework Analysis',
        description:
          'Map major aspect patterns, configurations and their structural impact on chart dynamics and integration.',
        icon: 'zap',
      },
      {
        title: 'Planetary Sect & Hemisphere',
        description:
          'Analyse day/night sect and planetary distribution across hemispheres (eastern/western, northern/southern).',
        icon: 'sun',
      },
      {
        title: 'Dominant Planet Analysis',
        description:
          'Identify chart rulers, dominant planets and key dispositor chains that shape overall chart expression.',
        icon: 'orbit',
      },
      {
        title: 'Configuration Patterns',
        description:
          'Detect and analyse major chart patterns (e.g. T-Squares, Grand Trines, Yods) and their functional significance.',
        icon: 'grid',
      },
      {
        title: 'Chart Cohesion & Integration',
        description:
          "Evaluate how well the chart's components work together, highlighting areas of natural flow and structural friction.",
        icon: 'user_check',
      },
      {
        title: 'Support & Challenge Dynamics',
        description:
          'Identify structural sources of strength, resilience and potential pressure points within the chart.',
        icon: 'shield_check',
      },
      {
        title: 'Overall Robustness Index',
        description:
          'A holistic assessment of chart stability, adaptability and capacity to handle change and external influences.',
        icon: 'gauge',
      },
    ],
  },
  {
    id: 'chart_potential',
    menuGroup: 'FOUNDATIONAL INTELLIGENCE',
    menuLabel: 'Chart Potential',
    menuIcon: 'bar_chart',
    layout: 'capability_grid',
    eyebrow: 'ADVANCED BIRTH CHART INTELLIGENCE',
    headline: "Evaluate Your Chart's Potential",
    subtitle:
      'Go beyond conventional strength calculations. Assess the health, potency, integrity and functional capabilities of planets, houses, yogas and doshas through multidimensional astrological analysis.',
    primaryCta: {
      label: 'Explore Chart Intelligence',
      to: '/app/intelligence?preview=1',
    },
    secondaryCta: {
      label: 'See It in Action',
      scrollToId: 'observatory-showcase',
    },
    sectionHeading: 'COMPREHENSIVE ANALYTICAL CAPABILITIES',
    capabilitiesColumns: 4,
    capabilities: [
      {
        title: 'Multidimensional Planetary Health Assessment',
        description:
          'Evaluate intrinsic capacity, positional integrity, operating conditions, dependency health and divisional condition.',
        icon: 'orbit',
      },
      {
        title: 'Planetary Authority & Influence Analysis',
        description:
          'Distinguish planetary strength from structural importance and functional responsibility.',
        icon: 'bar_chart',
      },
      {
        title: 'Planetary & House Dependency Analysis',
        description:
          'Trace interconnected relationships, dispositor chains and indirect dependencies.',
        icon: 'git_branch',
      },
      {
        title: 'Yoga Potency & Integrity Analysis',
        description:
          'Assess qualification, participant strength, reinforcement and limiting conditions.',
        icon: 'shield_check',
      },
      {
        title: 'Multidimensional House Strength Analysis',
        description:
          'Evaluate house lords, occupants, aspects, dependencies and divisional support.',
        icon: 'home',
      },
      {
        title: 'Conflict, Reinforcement & Reconciliation Analysis',
        description:
          'Examine competing indications, mutual reinforcement, compensation and constraints.',
        icon: 'zap',
      },
      {
        title: 'Structural Strength & Vulnerability Analysis',
        description:
          'Identify concentrated dependencies, structural weaknesses and alternative supporting mechanisms.',
        icon: 'layers',
      },
      {
        title: 'Dosha Severity & Mitigation Analysis',
        description:
          'Examine original afflictions, cancellation conditions and residual constraints.',
        icon: 'shield_alert',
      },
      {
        title: 'Cross-Divisional Planetary Analysis',
        description:
          'Identify planetary reinforcement, deterioration and conflicting conditions across divisional charts.',
        icon: 'grid',
      },
      {
        title: 'Ascendant Health Assessment',
        description:
          'Examine the foundational condition of the chart and its governing planet.',
        icon: 'user_check',
      },
      {
        title: 'Planetary Dominance & Structural Criticality',
        description:
          'Identify planets on which multiple important astrological mechanisms depend.',
        icon: 'radar',
      },
      {
        title: 'Advanced Comparative Chart Analytics',
        description:
          'Rank and compare planets, houses and configurations across compatible analytical dimensions.',
        icon: 'scale',
      },
    ],
  },
  {
    id: 'planetary_interactions',
    menuGroup: 'FOUNDATIONAL INTELLIGENCE',
    menuLabel: 'Planetary Interactions',
    menuIcon: 'git_branch',
    layout: 'capability_grid',
    eyebrow: 'PLANETARY INTERACTIONS & INFLUENCES',
    headline: 'Decode Complex Planetary Interactions',
    subtitle:
      'Investigate how planets, houses and astrological configurations interact, reinforce, contradict and modify one another. Identify the dominant mechanisms, critical dependencies and limiting conditions within your chart.',
    primaryCta: {
      label: 'Explore Interaction Analysis',
      to: '/app/intelligence?preview=1',
    },
    secondaryCta: {
      label: 'See It in Action',
      scrollToId: 'observatory-showcase',
    },
    sectionHeading: 'COMPREHENSIVE INTERACTION ANALYSIS',
    capabilitiesColumns: 3,
    capabilities: [
      {
        title: 'Planetary & House Dependency Analysis',
        description:
          'Trace interconnected relationships, dispositor chains and indirect dependencies.',
        icon: 'git_branch',
      },
      {
        title: 'Conflict, Reinforcement & Reconciliation Analysis',
        description:
          'Examine competing indications, mutual reinforcement, compensation and constraints.',
        icon: 'zap',
      },
      {
        title: 'Functional Potential & Deliverability Analysis',
        description:
          'Distinguish theoretical astrological potential from the conditions supporting its expression.',
        icon: 'compass',
      },
      {
        title: 'Structural Strength & Vulnerability Analysis',
        description:
          'Identify concentrated dependencies, structural weaknesses and alternative supporting mechanisms.',
        icon: 'shield_check',
      },
      {
        title: 'Planetary Modification & Cancellation Analysis',
        description:
          'Trace how original planetary conditions change through Neecha Bhanga and other modification mechanisms.',
        icon: 'arrow_left_right',
      },
      {
        title: 'Planetary Dominance & Structural Criticality',
        description:
          'Identify planets on which multiple important astrological mechanisms depend.',
        icon: 'radar',
      },
      {
        title: 'Planetary Influence Mapping',
        description:
          'Visualise the complete footprint of planetary governance, aspects and indirect influences.',
        icon: 'network',
      },
      {
        title: 'Functional Pathway & Bottleneck Analysis',
        description:
          'Identify prerequisites, limiting conditions and alternative pathways.',
        icon: 'route',
      },
      {
        title: 'Astrological Convergence & Contradiction Analysis',
        description:
          'Examine where different analytical findings agree, disagree or share underlying evidence.',
        icon: 'scale',
      },
      {
        title: 'Comprehensive Life Domain Analysis',
        description:
          'Investigate the combined planetary responsibilities, support and constraints associated with career, wealth, relationships and well-being.',
        icon: 'grid',
      },
      {
        title: 'Astrological Reasoning & Evidence Traceability',
        description:
          'Inspect the calculations, classical conditions and analytical mechanisms behind individual findings.',
        icon: 'search_check',
      },
      {
        title: 'Astrological Evidence & Dependability Analysis',
        description:
          'Distinguish robust findings from those affected by missing data or methodological uncertainty.',
        icon: 'file_search',
      },
      {
        title: 'Birth Chart Sensitivity Analysis',
        description:
          'Investigate which findings remain stable under supported birth-time and methodological variations.',
        icon: 'sliders',
      },
    ],
  },
  {
    id: 'analytical_exploration',
    menuGroup: 'ADVANCED ANALYSIS',
    menuLabel: 'Analytical Exploration',
    menuIcon: 'layers',
    layout: 'capability_grid',
    eyebrow: 'ANALYTICAL EXPLORATION & CHART INVESTIGATION',
    headline: 'Investigate Every Layer of Your Birth Chart',
    subtitle:
      'Go beyond ready-made interpretations and explore your chart like a researcher. CosmicCouncil provides a powerful analytical workspace with interactive tools, multiple views and structured investigation capabilities for deeper, more nuanced understanding.',
    sectionHeading: 'A POWERFUL WORKSPACE FOR DEEPER ASTROLOGICAL ANALYSIS',
    capabilitiesColumns: 2,
    capabilities: [
      {
        title: 'Interactive Chart Analytics',
        description:
          'Explore your chart through multiple analytical lenses, with detailed breakdowns and dynamic views.',
        icon: 'bar_chart',
      },
      {
        title: 'Comparative Matrices',
        description:
          'Compare planets, houses, combinations and chart factors through structured matrices and scoring views.',
        icon: 'grid',
      },
      {
        title: 'Influence Mapping',
        description:
          'Visualise how planets, houses and configurations interact, reinforce or challenge each other.',
        icon: 'network',
      },
      {
        title: 'Multi-Layer Chart Exploration',
        description:
          'Examine natal, divisional and other supported charts together to uncover deeper patterns and consistency.',
        icon: 'layers',
      },
      {
        title: 'Structural Experiments',
        description:
          'Test different scenarios, strengthen or modify key factors and observe potential shifts in the overall chart.',
        icon: 'sliders',
      },
      {
        title: 'Analytical Trace & Reasoning',
        description:
          'See the key indicators, step-by-step analysis and factors behind each interpretation.',
        icon: 'search_check',
      },
      {
        title: 'Pattern & Combination Analysis',
        description:
          'Investigate yogas, themes and recurring patterns, along with their supporting and limiting conditions.',
        icon: 'git_branch',
      },
      {
        title: 'What-If Exploration',
        description:
          'Examine alternative possibilities, timing variations and different analytical perspectives on the same question.',
        icon: 'lightbulb',
      },
      {
        title: 'Chart Referencing & Annotations',
        description:
          'Save key insights, add your own notes and build a personal knowledge base for ongoing exploration.',
        icon: 'book_open',
      },
      {
        title: 'Multi-Method Perspectives',
        description:
          'View insights through different astrological techniques and analytical frameworks to gain a more balanced view.',
        icon: 'compass',
      },
      {
        title: 'Timing & Event Correlation',
        description:
          'Connect chart patterns with planetary periods and transits to explore how and when key themes may unfold.',
        icon: 'clock',
      },
      {
        title: 'Personalised Investigation Space',
        description:
          'A flexible, research-friendly workspace designed for deep study, learning and long-term chart exploration.',
        icon: 'radar',
      },
    ],
  },
  {
    id: 'analytical_integrity',
    menuGroup: 'ADVANCED ANALYSIS',
    menuLabel: 'Analytical Integrity',
    menuIcon: 'shield_check',
    layout: 'capability_grid',
    eyebrow: 'ANALYTICAL INTEGRITY & INTERPRETATION TRANSPARENCY',
    headline: 'Understand the Reasoning Behind Every Interpretation',
    subtitle:
      'Explore not just the interpretation, but the analysis behind it. CosmicCouncil examines multiple indications, resolves conflicting signals, assesses sensitivity (including birth time), and brings together insights from diverse methodologies for a more reliable and nuanced view.',
    sectionHeading: 'A RIGOROUS & TRANSPARENT ANALYTICAL FRAMEWORK',
    capabilitiesColumns: 2,
    capabilities: [
      {
        title: 'Evidence Traceability',
        description:
          'See the key chart indications, factors and analytical steps that lead to each interpretation.',
        icon: 'search_check',
      },
      {
        title: 'Conflict Reconciliation',
        description:
          'Examine conflicting indications, understand why they arise and how they are weighed and resolved.',
        icon: 'scale',
      },
      {
        title: 'Birth Chart Sensitivity',
        description:
          'Understand how changes in birth time or key chart factors may influence the analysis and potential outcomes.',
        icon: 'clock',
      },
      {
        title: 'Methodological Convergence',
        description:
          'Compare insights across multiple supported astrological techniques to identify consistent and stronger signals.',
        icon: 'layers',
      },
      {
        title: 'Dependability Assessment',
        description:
          'Get a clear sense of the relative strength of an interpretation based on supporting evidence and context.',
        icon: 'shield_check',
      },
      {
        title: 'Multi-Factor Analysis',
        description:
          'Evaluate combinations, strengths, afflictions, cancellations and modifying influences together, rather than in isolation.',
        icon: 'grid',
      },
      {
        title: 'Interpretation Refinement',
        description:
          'Explore the analysis at greater depth, ask follow-ups and examine alternative possibilities before drawing conclusions.',
        icon: 'sliders',
      },
      {
        title: 'Contextual & Conditional Results',
        description:
          'Understand how timing, life context and enabling conditions may influence when and how a potential can manifest.',
        icon: 'arrow_left_right',
      },
      {
        title: 'Multiple Perspectives',
        description:
          'View the same question through different analytical lenses and interpretive approaches.',
        icon: 'compass',
      },
      {
        title: 'Clear Analytical Rationale',
        description:
          'Understand the reasoning, key assumptions and contextual considerations behind each conclusion.',
        icon: 'file_search',
      },
      {
        title: 'Uncertainty & Nuance',
        description:
          'See where the signals are strong, where they are mixed and what factors may lead to different outcomes.',
        icon: 'alert_triangle',
      },
      {
        title: 'A More Balanced & Reliable View',
        description:
          'Move beyond one-dimensional readings with a structured, evidence-aware and nuanced analysis of your chart.',
        icon: 'eye',
      },
    ],
  },
  {
    id: 'pathways_outcomes',
    menuGroup: 'ADVANCED ANALYSIS',
    menuLabel: 'Pathways & Outcomes',
    menuIcon: 'route',
    layout: 'capability_grid',
    eyebrow: 'PATHWAYS & OUTCOMES',
    headline: 'Understand Your Pathways & Outcomes',
    subtitle:
      'Distinguish theoretical potential from practical deliverability and explore alternative pathways under varying conditions. Identify likely outcomes, opportunities and areas of growth.',
    primaryCta: {
      label: 'Explore Pathways & Outcomes',
      to: '/app/intelligence?preview=1',
    },
    secondaryCta: {
      label: 'See It in Action',
      scrollToId: 'observatory-showcase',
    },
    sectionHeading: 'COMPREHENSIVE PATHWAY & OUTCOME ANALYSIS',
    capabilitiesColumns: 4,
    capabilities: [
      {
        title: 'Functional Potential Analysis',
        description:
          'Identify core potentials, natural talents and practical applications across life areas.',
        icon: 'compass',
      },
      {
        title: 'Bottlenecks & Constraints',
        description:
          'Detect limiting patterns, recurring challenges and areas of resistance that may hinder progress.',
        icon: 'target',
      },
      {
        title: 'Alternative Pathway Mapping',
        description:
          'Explore multiple possible trajectories and their trade-offs under different timing and choice scenarios.',
        icon: 'git_branch',
      },
      {
        title: 'Outcome Probability Analysis',
        description:
          'Assess the likelihood and timing of key outcomes, with supportive and challenging conditions.',
        icon: 'bar_chart',
      },
      {
        title: 'Timing & Activation Windows',
        description:
          'Identify favourable periods, optimal timing for key actions and natural cycles for progress.',
        icon: 'calendar',
      },
      {
        title: 'Decision Impact Analysis',
        description:
          'Evaluate how different choices and external factors may shift outcomes and long-term trajectories.',
        icon: 'zap',
      },
      {
        title: 'Risk & Resilience Assessment',
        description:
          'Understand potential risks, exposure areas and your capacity to adapt, recover and grow stronger.',
        icon: 'shield_alert',
      },
      {
        title: 'Growth & Advancement Pathways',
        description:
          'Reveal high-leverage opportunities, expansion areas and strategies for sustainable long-term growth.',
        icon: 'trending_up',
      },
      {
        title: 'Opportunity Landscape',
        description:
          'Highlight favourable influences, resource support and openings for meaningful progress.',
        icon: 'lightbulb',
      },
      {
        title: 'External Influence Analysis',
        description:
          'Assess the role of key people, environments and broader trends in shaping your pathways and outcomes.',
        icon: 'users',
      },
      {
        title: 'Achievement & Fulfilment Outlook',
        description:
          'Evaluate long-term potential for success, recognition and personal fulfilment across key life domains.',
        icon: 'shield_check',
      },
      {
        title: 'Adaptation & Course Correction',
        description:
          'Identify when and how to pivot, recalibrate or refine your path for better alignment with evolving goals and conditions.',
        icon: 'route',
      },
    ],
  },
  {
    id: 'life_domains',
    menuGroup: 'ADVANCED ANALYSIS',
    menuLabel: 'Life Domains',
    menuIcon: 'compass',
    layout: 'capability_grid',
    eyebrow: 'LIFE DOMAINS & APPLICATIONS',
    headline: 'Explore Your Life Domains',
    subtitle:
      'Investigate the combined planetary indications, support and constraints across key areas of life. Understand your inherent tendencies, opportunities and growth areas.',
    primaryCta: {
      label: 'Explore Life Domains',
      to: '/app/intelligence?preview=1',
    },
    secondaryCta: {
      label: 'See It in Action',
      scrollToId: 'observatory-showcase',
    },
    sectionHeading: 'COMPREHENSIVE LIFE DOMAIN ANALYSIS',
    capabilitiesColumns: 4,
    capabilities: [
      {
        title: 'Career & Profession',
        description:
          'Evaluate vocational potential, work style, success indicators and professional timing.',
        icon: 'briefcase',
      },
      {
        title: 'Wealth & Resources',
        description:
          'Analyse financial potential, income patterns, resource management and long-term stability.',
        icon: 'wallet',
      },
      {
        title: 'Relationships & Partnership',
        description:
          'Understand relationship dynamics, compatibility patterns and timing for key commitments.',
        icon: 'heart',
      },
      {
        title: 'Health & Vitality',
        description:
          'Assess overall vitality, potential sensitivities and supportive practices for long-term well-being.',
        icon: 'heart_pulse',
      },
      {
        title: 'Education & Learning',
        description:
          'Identify learning style, intellectual strengths and potential for higher studies or specialised training.',
        icon: 'book_open',
      },
      {
        title: 'Home & Family',
        description:
          'Explore domestic life, family dynamics, ancestral influences and prospects for property and stability.',
        icon: 'home',
      },
      {
        title: 'Travel & Relocation',
        description:
          'Analyse travel potential, foreign connections and favourable periods for relocation or living abroad.',
        icon: 'globe',
      },
      {
        title: 'Spirituality & Growth',
        description:
          'Examine inner development, belief systems, higher purpose and indicators of spiritual evolution.',
        icon: 'sparkles',
      },
      {
        title: 'Social Life & Networks',
        description:
          'Understand social influence, friendships, community support and involvement in groups or organisations.',
        icon: 'users',
      },
      {
        title: 'Creativity & Self-Expression',
        description:
          'Assess creative potential, artistic talents and avenues for authentic self-expression and fulfilment.',
        icon: 'lightbulb',
      },
      {
        title: 'Personal Development',
        description:
          'Identify key growth themes, strengths to build on and challenges that drive evolution.',
        icon: 'trending_up',
      },
      {
        title: 'Life Balance & Well-being',
        description:
          'Evaluate how different life areas interact, identify imbalances and strategies for greater harmony and fulfilment.',
        icon: 'scale',
      },
    ],
  },
  {
    id: 'planetary_activation',
    menuGroup: 'TEMPORAL INTELLIGENCE',
    menuLabel: 'Planetary Activation',
    menuIcon: 'calendar',
    layout: 'temporal_split',
    eyebrow: 'PLANETARY ACTIVATION OVER TIME',
    headline: 'Analyse Planetary Activation Over Time',
    subtitle:
      'Investigate how natal configurations, planetary periods, transits and competing astrological influences interact over time. Examine activation windows, changing planetary responsibilities and the convergence of multiple timing methodologies.',
    primaryCta: {
      label: 'Explore Timing Intelligence',
      to: '/app/intelligence?preview=1',
    },
    secondaryCta: {
      label: 'See It in Action',
      scrollToId: 'observatory-showcase',
    },
    sectionHeading: 'COMPREHENSIVE TIMING ANALYSIS',
    capabilities: [
      {
        title: 'Advanced Astrological Timing Analysis',
        description:
          'Examine planetary periods, transits and natal configurations together.',
        icon: 'calendar',
      },
      {
        title: 'Planetary Period Deliverability Analysis',
        description:
          'Evaluate the capacity, responsibilities and interactions of active Dasha lords.',
        icon: 'bar_chart',
      },
      {
        title: 'Yoga & Dosha Activation Analysis',
        description:
          'Investigate when natal configurations receive temporal reinforcement or encounter constraints.',
        icon: 'sparkles',
      },
      {
        title: 'Multi-Method Timing Convergence',
        description:
          'Compare overlapping and conflicting indications across timing methodologies.',
        icon: 'layers',
      },
      {
        title: 'Dynamic Life Domain Analysis',
        description:
          'Examine changing astrological support and constraints across individual life domains.',
        icon: 'trending_up',
      },
      {
        title: 'Astrological Life Phase Analysis',
        description:
          'Identify sustained periods of changing planetary emphasis and structural conditions.',
        icon: 'clock',
      },
    ],
    temporalCard: {
      title: 'Illustrative Temporal Analysis',
      years: ['2026', '2027', '2028', '2029', '2030'],
      rows: [
        {
          label: 'Mahadasha',
          detail: 'Primary planetary epoch framing life-level priority',
          bars: [{ startPct: 0, widthPct: 100, tone: 'mahadasha' }],
        },
        {
          label: 'Antardasha',
          detail: 'Sub-period modulation across house rulerships',
          bars: [
            { startPct: 12, widthPct: 24, tone: 'antardasha' },
            { startPct: 39, widthPct: 24, tone: 'antardasha' },
            { startPct: 66, widthPct: 27, tone: 'antardasha' },
          ],
        },
        {
          label: 'Transit Support',
          detail: 'Gochar cross-activation across key natal degrees',
          bars: [
            { startPct: 8, widthPct: 14, tone: 'transit' },
            { startPct: 38, widthPct: 15, tone: 'transit' },
            { startPct: 68, widthPct: 13, tone: 'transit' },
          ],
        },
        {
          label: 'Yoga Activation',
          detail: 'Natal promise release when period lords align',
          bars: [
            { startPct: 20, widthPct: 16, tone: 'yoga' },
            { startPct: 48, widthPct: 14, tone: 'yoga' },
            { startPct: 78, widthPct: 15, tone: 'yoga' },
          ],
        },
        {
          label: 'Convergence',
          detail: 'Multi-clock overlap windows across methods',
          bars: [
            { startPct: 14, widthPct: 14, tone: 'convergence' },
            { startPct: 44, widthPct: 11, tone: 'convergence' },
            { startPct: 72, widthPct: 11, tone: 'convergence' },
          ],
        },
      ],
      caption:
        'Conceptual demonstration of overlapping analytical windows, not an actual prediction.',
    },
  },
  {
    id: 'timing_intelligence',
    menuGroup: 'TEMPORAL INTELLIGENCE',
    menuLabel: 'Timing Intelligence',
    menuIcon: 'clock',
    layout: 'capability_grid',
    eyebrow: 'TIMING INTELLIGENCE & LIFE PHASES',
    headline: 'Understand Your Life Through Time',
    subtitle:
      "Explore when and how your chart's potential becomes active through planetary periods, transits and multiple timing techniques. Examine key life phases, opportunity windows and their significance in the context of your birth chart.",
    sectionHeading: 'COMPREHENSIVE TIMING INTELLIGENCE ANALYSIS',
    capabilitiesColumns: 2,
    capabilities: [
      {
        title: 'Planetary Period Analysis',
        description:
          'Examine the influence, themes and focus areas of major and sub-periods (e.g. Dasha / Antar-dasha).',
        icon: 'calendar',
      },
      {
        title: 'Transit Analysis',
        description:
          'Understand how current and upcoming transits interact with your natal chart to trigger key developments.',
        icon: 'orbit',
      },
      {
        title: 'Multi-Timing Convergence',
        description:
          'Compare insights across multiple timing techniques to identify high-probability periods.',
        icon: 'layers',
      },
      {
        title: 'Opportunity Windows',
        description:
          'Identify favourable timeframes for important actions, initiatives and decision-making.',
        icon: 'target',
      },
      {
        title: 'Life Phase Mapping',
        description:
          'Explore the broader flow of your life across major phases, transitions and recurring cycles.',
        icon: 'clock',
      },
      {
        title: 'Activation Triggers',
        description:
          'Pinpoint which planetary influences activate specific chart promises and life domains.',
        icon: 'bar_chart',
      },
      {
        title: 'Period Overlaps & Intensity',
        description:
          'Understand overlapping influences, period intensity and their combined impact on your chart.',
        icon: 'zap',
      },
      {
        title: 'Favourable & Challenging Periods',
        description:
          'Gain a balanced view of supportive phases and periods that may require greater care and planning.',
        icon: 'trending_up',
      },
      {
        title: 'Key Life Events & Themes',
        description:
          'Investigate time windows for major life themes such as career, relationships, finances, relocation or personal growth.',
        icon: 'sparkles',
      },
      {
        title: 'Dynamic Life Domains',
        description:
          'See how timing influences different areas of life (career, wealth, relationships, health, etc.) across various periods.',
        icon: 'arrow_left_right',
      },
      {
        title: 'Timing Sensitivity Analysis',
        description:
          'Assess how changes in key factors (e.g. birth time) may influence the timing and nature of results.',
        icon: 'sliders',
      },
      {
        title: 'Planning & Readiness Guidance',
        description:
          'Translate timing insights into practical guidance to make the most of favourable periods and navigate tougher phases.',
        icon: 'shield_check',
      },
    ],
  },
  {
    id: 'multiple_perspectives',
    menuGroup: 'PERSONALISED EXPERIENCE',
    menuLabel: 'Multiple Perspectives',
    menuIcon: 'globe',
    layout: 'perspectives_grid',
    eyebrow: 'MULTIPLE TRADITIONS. BROADER PERSPECTIVES.',
    headline: 'One Birth Chart. Many Perspectives.',
    subtitle:
      'While Vedic astrology forms the analytical foundation of CosmicCouncil, explore complementary astrological traditions and interpretive disciplines through specialised AI consultants. Discover recurring themes, alternative perspectives and areas of convergence across different methodologies.',
    perspectiveCards: [
      {
        id: 'vedic',
        title: 'Vedic Astrology',
        roleLabel: 'Primary Analytical Foundation',
        isPrimaryFoundation: true,
        description:
          'Parāśari, Jaimini, KP, Nakshatra analysis, divisional charts, planetary strengths, yogas and traditional timing systems.',
        imageKey: 'vedic',
        imageAlt:
          'Traditional Vedic diamond Kundali birth chart with golden planetary symbols on warm ivory parchment',
      },
      {
        id: 'western',
        title: 'Western Astrology',
        roleLabel: 'Complementary Consultation',
        description:
          'Tropical zodiac, Placidus houses, planetary aspects, progressions, transits and natal chart interpretations.',
        imageKey: 'western',
        imageAlt: 'Precision engraved brass celestial Western zodiac wheel',
      },
      {
        id: 'hellenistic',
        title: 'Hellenistic Astrology',
        roleLabel: 'Complementary Consultation',
        description:
          'Whole Sign houses, Sect, Hermetic Lots, Egyptian Bounds, Annual Profections and traditional planetary condition.',
        imageKey: 'hellenistic',
        imageAlt:
          'Ancient Greek brass armillary sphere, astrolabe, and classical celestial manuscripts',
      },
      {
        id: 'modern',
        title: 'Modern Astrology',
        roleLabel: 'Complementary Consultation',
        description:
          'Psychological and evolutionary astrology exploring personality, behavioural patterns, emotional dynamics and personal growth.',
        imageKey: 'modern',
        imageAlt:
          'Minimalist human profile blended with delicate golden constellations and orbital paths',
      },
      {
        id: 'tarot',
        title: 'Tarot',
        roleLabel: 'Complementary Consultation',
        description:
          'Symbolic exploration of personal dilemmas, relationships, life circumstances and alternative possibilities through reflective card readings.',
        imageKey: 'tarot',
        imageAlt:
          'Three illustrated Tarot cards featuring sun, crescent moon, and star botanical engravings',
      },
      {
        id: 'numerology',
        title: 'Numerology',
        roleLabel: 'Complementary Consultation',
        description:
          'Explore the traditional symbolic significance of birth dates, names, life path numbers, personal year cycles and recurring numerical patterns.',
        imageKey: 'numerology',
        imageAlt:
          'Golden numerals 1 through 9 arranged within a concentric celestial geometric mandala',
      },
    ],
    perspectiveClosingStatement:
      'Different traditions. Distinct perspectives. A broader understanding of yourself.',
  },
  {
    id: 'ai_astrologers',
    menuGroup: 'PERSONALISED EXPERIENCE',
    menuLabel: 'AI Astrologers',
    menuIcon: 'users',
    layout: 'ai_astrologers_masonry',
    eyebrow: 'AI ASTROLOGERS & SPIRITUAL GUIDES',
    headline: 'Meet your spiritual guides.',
    subtitle:
      'Personal astrologers, esoteric specialists, and spiritual guides across Vedic, Western, Evolutionary, and Tarot traditions.',
  },
  {
    id: 'ai_consultations',
    menuGroup: 'PERSONALISED EXPERIENCE',
    menuLabel: 'AI Consultations',
    menuIcon: 'message_square',
    layout: 'capability_grid',
    eyebrow: 'PERSONALISED AI ASTROLOGICAL CONSULTATIONS',
    headline: 'Beyond a Conventional Astrology Consultation',
    subtitle:
      'Explore the questions that matter to you with AI astrologers who understand your birth chart, personal circumstances and changing life phases. Experience deeper astrological analysis, multiple perspectives and meaningful conversations at your own pace.',
    sectionHeading: 'THE INTELLIGENT ASTROLOGICAL CONSULTATION EXPERIENCE',
    capabilitiesColumns: 2,
    capabilities: [
      {
        title: 'Your Personal AI Astrologer',
        description:
          'Experience one-on-one consultations grounded in your birth chart, aspirations, personal circumstances and challenges.',
        icon: 'user_check',
      },
      {
        title: 'Comprehensive Birth Chart Analysis',
        description:
          'Go beyond prominent placements through the systematic examination of hundreds of interconnected chart indicators.',
        icon: 'orbit',
      },
      {
        title: 'Specialised Astrological Intelligence',
        description:
          'Benefit from dedicated chart calculations, advanced analytical frameworks and astrology-specific reasoning.',
        icon: 'cpu',
      },
      {
        title: 'Synthesised & Balanced Interpretations',
        description:
          'Explore interpretations that reconcile planetary strengths, yogas, afflictions, cancellations and conflicting influences.',
        icon: 'scale',
      },
      {
        title: 'One Chart, Multiple Perspectives',
        description:
          'Consult different AI astrologers with distinctive analytical approaches, specialisations and interpretive philosophies.',
        icon: 'users',
      },
      {
        title: 'Advanced Timing Analysis',
        description:
          'Explore changing life phases, planetary periods, transits and activation windows through multiple timing methodologies.',
        icon: 'calendar',
      },
      {
        title: 'An Astrologer Who Knows Your Story',
        description:
          'Build upon your personal history, previous consultations, current circumstances and evolving aspirations.',
        icon: 'book_open',
      },
      {
        title: 'Unhurried, In-Depth Consultations',
        description:
          'Explore complex questions, ask follow-ups and revisit previous conversations without the pressure of a scheduled appointment.',
        icon: 'message_square',
      },
      {
        title: 'Transparent Astrological Reasoning',
        description:
          'Question interpretations, examine supporting chart indicators and understand the reasoning behind astrological conclusions.',
        icon: 'search_check',
      },
      {
        title: 'Astrology Without Fear',
        description:
          'Explore challenging influences through balanced, non-fatalistic interpretations that acknowledge uncertainty.',
        icon: 'shield_check',
      },
      {
        title: 'Personal Guidance for Everyday Life',
        description:
          'Discuss relationships, career, finances, ambitions and personal dilemmas alongside personalised horoscopes and current influences.',
        icon: 'compass',
      },
      {
        title: 'A Private Space for Personal Exploration',
        description:
          'Discuss sensitive questions and deeply personal circumstances in a private consultation environment, at your own pace.',
        icon: 'lock',
      },
    ],
  },
  {
    id: 'daily_guidance',
    menuGroup: 'PERSONALISED EXPERIENCE',
    menuLabel: 'Daily Guidance',
    menuIcon: 'sun',
    layout: 'daily_guidance_apps',
    eyebrow: 'DAILY GUIDANCE & ASTROLOGY APPS',
    headline: 'Explore every dimension of your chart.',
    subtitle: 'Specialised astrological tools for deeper exploration.',
  },
  {
    id: 'ai_comparison',
    menuGroup: 'PERSONALISED EXPERIENCE',
    menuLabel: 'AI Comparison',
    menuIcon: 'scale',
    layout: 'comparison_matrix',
    eyebrow: 'PURPOSE-BUILT ASTROLOGICAL INTELLIGENCE',
    headline: 'Beyond What General-Purpose AI Can Offer',
    subtitle:
      'Astrological knowledge alone is not astrological intelligence. CosmicCouncil combines dedicated chart calculations, multidimensional planetary analytics, specialised investigation frameworks and personalised AI consultations within one integrated platform.',
    sectionHeading: 'CAPABILITY',
    comparisonRows: [
      {
        icon: 'cpu',
        dimension: 'Dedicated Calculation Engine',
        genericAi:
          'Requires supplied chart data, external tools or appropriate integrations.',
        cosmicCouncil:
          'Integrated astrological calculation architecture that generates accurate, structured chart data for analysis.',
      },
      {
        icon: 'orbit',
        dimension: 'Comprehensive Chart Intelligence',
        genericAi:
          'Analysis depends on the completeness of the information provided.',
        cosmicCouncil:
          'Hundreds of interconnected astrological indicators organised into specialised analytical systems.',
      },
      {
        icon: 'bar_chart',
        dimension: 'Multidimensional Planetary Evaluation',
        genericAi:
          'Can interpret planetary strengths when relevant calculations are available.',
        cosmicCouncil:
          'Dedicated evaluation of planetary health, potency, authority, vulnerabilities and functional capabilities.',
      },
      {
        icon: 'git_branch',
        dimension: 'Planetary Interaction Intelligence',
        genericAi:
          'Must reconstruct complex planetary relationships from supplied information.',
        cosmicCouncil:
          'Structured analysis of dependencies, reinforcement, afflictions, cancellations and modifying influences.',
      },
      {
        icon: 'grid',
        dimension: 'Cross-Divisional Chart Analysis',
        genericAi:
          'Requires reliable divisional chart data and appropriate analytical instructions.',
        cosmicCouncil:
          'Integrated divisional chart analysis to examine reinforcement, contradictions and planetary condition across chart layers.',
      },
      {
        icon: 'clock',
        dimension: 'Advanced Timing Intelligence',
        genericAi:
          'Depends on supplied planetary periods, transit data and timing calculations.',
        cosmicCouncil:
          'Integrated timing frameworks examining planetary periods, transits, activation windows and methodological convergence.',
      },
      {
        icon: 'sliders',
        dimension: 'Multi-Step Astrological Investigation',
        genericAi:
          'Analytical depth depends on prompting, available tools and reasoning workflow.',
        cosmicCouncil:
          'Specialised investigation workflows designed to examine, challenge, reconcile and refine interpretations.',
      },
      {
        icon: 'route',
        dimension: 'Potential vs Deliverability Analysis',
        genericAi:
          'Requires explicit instructions and supporting astrological data to make this distinction.',
        cosmicCouncil:
          'Dedicated analysis of chart potential, functional pathways, prerequisites, bottlenecks and limiting conditions.',
      },
      {
        icon: 'shield_check',
        dimension: 'Evidence & Dependability Analysis',
        genericAi:
          'Requires deliberate verification of chart inputs and astrological assumptions.',
        cosmicCouncil:
          'Structured evidence traceability, methodological limitations and sensitivity analysis.',
      },
      {
        icon: 'users',
        dimension: 'Independent Astrological Perspectives',
        genericAi:
          'Requires configuring different prompts, methodologies or specialised agents.',
        cosmicCouncil:
          'Dedicated AI astrologers with distinct expertise, analytical methodologies and interpretive philosophies.',
      },
      {
        icon: 'message_square',
        dimension: 'Continuous Personal Consultations',
        genericAi:
          'Personalisation depends on conversation history, memory settings and supplied context.',
        cosmicCouncil:
          'Chart-linked consultations that build upon your personal circumstances, previous discussions and evolving life context.',
      },
      {
        icon: 'layers',
        dimension: 'Integrated Astrological Workspace',
        genericAi:
          'Requires assembling charts, calculations, conversations and analytical tools.',
        cosmicCouncil:
          'Birth chart profiles, interactive analytics, timing intelligence and AI consultations within one connected environment.',
      },
    ],
    comparisonEcosystem: {
      eyebrow: 'THE BIGGER PICTURE',
      headline:
        "It's Not Just a Chatbot. It's a Complete Astrological Intelligence Ecosystem.",
      description:
        'While general-purpose AI can discuss astrological concepts, CosmicCouncil brings together the calculations, data, analytical depth and consultation experience that serious astrological analysis requires.',
      genericAiTitle: 'General-Purpose AI',
      genericAiSubtitle: 'AI that understands astrology.',
      genericAiSteps: [
        'User-supplied chart data',
        'General-purpose AI reasoning',
        'Astrological interpretation',
      ],
      cosmicCouncilTitle: 'CosmicCouncil',
      cosmicCouncilSubtitle: 'AI backed by astrological intelligence.',
      cosmicCouncilSteps: [
        { label: 'Dedicated Chart Calculations', icon: 'orbit' },
        { label: 'Multidimensional Chart Intelligence', icon: 'git_branch' },
        { label: 'Planetary & Timing Analytics', icon: 'line_chart' },
        { label: 'Specialised Investigation & Refinement', icon: 'search_check' },
        { label: 'Personalised AI Consultation', icon: 'user_check' },
      ],
      closingStatement:
        'More than an AI model. An entire astrological intelligence ecosystem.',
    },
  },
  {
    id: 'chat_demos',
    menuGroup: 'PERSONALISED EXPERIENCE',
    menuLabel: 'Chat',
    menuIcon: 'message_square',
    layout: 'chat_demos',
    eyebrow: 'ONE-ON-ONE CONSULTATION DEMOS',
    headline: 'One-on-One Consultation',
    subtitle:
      'Chat with AI astrologers who deeply understand you, your chart and your current phase. Unlike human astrologers, an AI astrologer fully understands the context of your life and explore your questions in as much depth as you need. Without rushing through a consultation or having to explain your circumstances all over again.',
  },
  {
    id: 'personal_use',
    menuGroup: 'WHO CAN USE',
    menuLabel: 'Personal Use',
    menuIcon: 'user_check',
    layout: 'capability_grid',
    eyebrow: 'FOR PERSONAL USE',
    headline: 'Personal Guidance Without Time or Scope Limits',
    subtitle:
      'Designed for personal use and for professional consultants - both. Easily switch between casual friendly chat and highly technical breakdown.',
    sectionHeading: 'FOR PERSONAL USE',
    capabilitiesColumns: 2,
    capabilities: [
      {
        title: 'Your personal astrologer',
        description:
          "Chat just like you're chatting with your personal astrologer. Get genuine guidance for you and your loved ones on any topic.",
        icon: 'user_check',
      },
      {
        title: 'Deep analysis',
        description:
          'Unlike human astrologers who are time and scope bound, AI takes your entire birth chart into consideration for every interpretation',
        icon: 'layers',
      },
      {
        title: 'Synthesized interpretations',
        description:
          'Get accurate, balanced predictions that are based on synthesized interpretations across different techniques, disciplines & planetary strengths',
        icon: 'scale',
      },
      {
        title: 'Ask follow ups freely',
        description:
          'Ask as many follow up questions, technical clarifications or remedial guidance as possible without worrying about time',
        icon: 'message_square',
      },
      {
        title: 'Never repeat your story',
        description:
          'Your life story, birth chart, ongoing conversation, current life affairs & dilemmas are all saved - never having to repeat yourself',
        icon: 'book_open',
      },
      {
        title: 'No fear mongering',
        description:
          'We understand the limits of astrology hence our AI is designed to show possibilities with confidence scoring and not give absolute verdicts',
        icon: 'shield_check',
      },
      {
        title: 'Learn astrology',
        description:
          "The 'Learning Mode' is designed for astrology enthusiasts and professionals to deepen your understanding and improve their skills.",
        icon: 'lightbulb',
      },
      {
        title: 'Fully private & secure',
        description:
          'Except for your Birth Chart details, everything is encrypted. All your conversations are fully private & secured',
        icon: 'lock',
      },
      {
        title: 'No monthly fees',
        description:
          'Unlike most apps charging monthly subscription, VedicAstro does not charge you a fixed fees. You only pay for what you use',
        icon: 'wallet',
      },
    ],
  },
  {
    id: 'professional_use',
    menuGroup: 'WHO CAN USE',
    menuLabel: 'Professional Use',
    menuIcon: 'briefcase',
    layout: 'capability_grid',
    eyebrow: 'FOR PROFESSIONAL USE',
    headline: 'Professional Tools Built Around Your Practice',
    subtitle:
      'Designed for personal use and for professional consultants - both. Easily switch between casual friendly chat and highly technical breakdown.',
    sectionHeading: 'FOR PROFESSIONAL USE',
    capabilitiesColumns: 2,
    capabilities: [
      {
        title: 'Refine your analysis',
        description:
          'VedicAstro can help you refine your own analysis, score planetary combinations and get deeper technical understanding of any chart',
        icon: 'sliders',
      },
      {
        title: '600+ Data points',
        description:
          'Have the most advanced birth chart breakdown, use them as you like - answer complex questions, discover unseen patterns',
        icon: 'cpu',
      },
      {
        title: 'Client satisfaction',
        description:
          'Always have your clients life story, historical analysis, current affairs, challenges, family history & notes in one place',
        icon: 'heart',
      },
      {
        title: 'Client management',
        description:
          'Save hundreds of profiles with all historical data, add notes for each client, easily search and switch between profiles',
        icon: 'users',
      },
      {
        title: 'Add your own formulas',
        description:
          'Add your own custom prompts, formulas & and logic making each analysis based around your signature style',
        icon: 'git_branch',
      },
      {
        title: 'Important date tracker',
        description:
          'Add reminders for important dates, dasha and transit changes and follow ups for your clients',
        icon: 'calendar',
      },
      {
        title: 'Generate reports quickly',
        description:
          'Setup your own reports generator based on your personal logic, using your own prompts and output style',
        icon: 'file_search',
      },
      {
        title: 'Your data is completely yours',
        description:
          'All your analysis, conversations, custom prompts, historical data are not only private but you can export them in one click',
        icon: 'lock',
      },
      {
        title: 'Just $29/month',
        description:
          'For a flat monthly fee, save upto 100 profiles, with 5GB of storage. Bring all your analysis, reporting, question & answer in one place.',
        icon: 'wallet',
      },
    ],
  },
];
