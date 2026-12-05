import type { ShowcaseMenuItem } from './showcaseTypes';

export const OVERVIEW_SHOWCASE_ITEM: ShowcaseMenuItem = {
  id: 'overview',
  menuLabel: 'Overview',
  menuIcon: 'grid',
  layout: 'overview_grid',
  eyebrow: 'PLATFORM OVERVIEW',
  headline: 'A Complete Astrological Intelligence & Guidance Suite',
  plainEnglishBridge:
    'Built around two seamless layers—deep computational clarity for those who want to see the maths, and calm everyday guidance for anyone seeking perspective.',
  subtitle:
    'Explore all 33 specialised capabilities spanning our 20-section Chart Intelligence engine, 12-section Personal Guidance sanctuary and dedicated Professional Use practice suite.',
  primaryCta: {
    label: 'Preview Chart Intelligence',
    to: '/app/intelligence?preview=1',
  },
  secondaryCta: {
    label: 'Explore Pricing',
    scrollToId: 'pricing-section',
  },
  overviewPillars: [
    {
      id: 'pillar_intelligence',
      badge: 'PILLAR 01 · ENGINE',
      title: 'Chart Intelligence',
      tagline: '20 analytical workspaces built atop classical Jyotish.',
      description:
        'Audit planetary capacity, 7D nodal intelligence, 4-axis authority, non-destructive modification ledgers, dispositor graphs, 16 divisional charts, 35–56 deliverability profiles, 24 sensitivity checks and a 19-row desktop software comparison.',
      targetItemId: 'natal_architecture',
      countLabel: '20 Sections · 223 Capabilities',
    },
    {
      id: 'pillar_guidance',
      badge: 'PILLAR 02 · EXPERIENCE',
      title: 'Personal Guidance',
      tagline: '12 everyday pathways from calm dialogue to keepsake PDFs.',
      description:
        'Turn verified multi-system analytics into grounded consultations with 4-lens Deep Council audits, X / 5 pillar convergence, 6 traditions, over 60 bespoke guides, 6 multi-pass PDF reports, 21 live mini-apps and honest AI comparison.',
      targetItemId: 'life_understanding',
      countLabel: '12 Sections · 108 Capabilities',
    },
    {
      id: 'pillar_practitioners',
      badge: 'PILLAR 03 · PRACTICE',
      title: 'Professional Use',
      tagline: 'Dedicated practice suite for consulting astrologers.',
      description:
        'Manage 100–200 client profiles on transparent $19/month Pro and $79/month Guru plans with 20 saved role-bound workspaces, 18 dynamic role bindings, contrarian stress testing, integrated notes and one-click client exports.',
      targetItemId: 'professional_use',
      countLabel: '1 Practice Suite · 12 Capabilities',
    },
  ],
  sectionHeading: 'QUICK JUMP TO ALL 33 CAPABILITY SECTIONS',
  overviewCards: [
    // Chart Intelligence (20 cards)
    {
      targetItemId: 'natal_architecture',
      title: 'Natal Architecture',
      description:
        'Decode 12 emergent structural patterns, angularity, hemispheric balance, sect and multidimensional structural robustness.',
      keywords: ['12 Patterns', 'Angularity', 'Robustness'],
      icon: 'orbit',
    },
    {
      targetItemId: 'chart_potential',
      title: 'Chart Potential',
      description:
        'Separate latent natal promise from practical headroom with dual-channel support and stress accounting.',
      keywords: ['Baseline Strength', 'Dual-Channel', 'Natal Core'],
      icon: 'bar_chart',
    },
    {
      targetItemId: 'foundational_health',
      title: 'Foundational Health',
      description:
        'Audit 8D Ascendant health, Lagnesh vitality, Rashi Sandhi, Gandanta zones, Pushkara padas and Panchang anchors.',
      keywords: ['8D Lagna', 'Gandanta', 'Lagnesh'],
      icon: 'compass',
    },
    {
      targetItemId: 'planetary_health',
      title: 'Planetary Health & Capacity',
      description:
        'Full 6-fold BPHS Shadbala, dedicated 7D Rahu/Ketu nodal intelligence, KP stellar layers and Jaimini Karakas.',
      keywords: ['7D Nodes', 'Shadbala', 'KP & Jaimini'],
      icon: 'gauge',
    },
    {
      targetItemId: 'planetary_authority',
      title: 'Planetary Authority',
      description:
        'Separate strongest, most influential, most critical and most vulnerable planets across 10 contextual authority axes.',
      keywords: ['4-Axis Split', 'Hub Count', 'Influence'],
      icon: 'target',
    },
    {
      targetItemId: 'planetary_interactions',
      title: 'Planetary Interactions',
      description:
        'Non-destructive modification ledger tracking aspects, Panchadha Maitri, Parivartana exchanges and nuanced Neecha Bhanga.',
      keywords: ['Ledger', 'Maitri', 'Neecha Bhanga'],
      icon: 'git_branch',
    },
    {
      targetItemId: 'house_strength',
      title: 'House Strength & Influence',
      description:
        'Bhavabala, SAV/BAV bindus and isolated 3-frame comparison across Whole-Sign, Sripati and KP Placidus.',
      keywords: ['3 House Frames', 'Bhavabala', 'Ashtakavarga'],
      icon: 'home',
    },
    {
      targetItemId: 'structural_dependencies',
      title: 'Structural Dependencies',
      description:
        'Directed dispositor graphs, closed planetary loops, cycle-damped propagation and topological bridge hubs.',
      keywords: ['Dispositor Graph', 'Loops', 'Bridge Hubs'],
      icon: 'network',
    },
    {
      targetItemId: 'yoga_dosha_potency',
      title: 'Yoga & Dosha Potency',
      description:
        '3-tier qualification filtering, 7D potency and severity scoring, shared-pair overlap clusters and mitigation ledgers.',
      keywords: ['7D Potency', '3 Tiers', 'Mitigation'],
      icon: 'sparkles',
    },
    {
      targetItemId: 'cross_divisional',
      title: 'Cross-Divisional Intelligence',
      description:
        'All 16 Shodashavarga charts (D1–D60), all 4 Vimshopaka schemes, D1→D9 inversions and Vargottama locks.',
      keywords: ['D1–D60', 'Vimshopaka', 'Vargottama'],
      icon: 'layers',
    },
    {
      targetItemId: 'functional_deliverability',
      title: 'Functional Deliverability',
      description:
        'Isolate 35–56 disjoint functional responsibilities per chart to see what each planet can reliably deliver.',
      keywords: ['35–56 Roles', 'Readiness', 'Karaka Split'],
      icon: 'search_check',
    },
    {
      targetItemId: 'pathways_constraints',
      title: 'Pathways & Constraints',
      description:
        'Trace expression pathways, delivery prerequisite ledgers, functional bottlenecks and delay versus denial.',
      keywords: ['Prerequisites', 'Bottlenecks', 'Delay vs Denial'],
      icon: 'route',
    },
    {
      targetItemId: 'life_domains',
      title: 'Life Domain Intelligence',
      description:
        'Synthesise 9 canonical life domains—including non-diagnostic Constitutional Vitality—via a 9×10 evidence matrix.',
      keywords: ['9 Domains', '9×10 Matrix', 'Vitality Lens'],
      icon: 'briefcase',
    },
    {
      targetItemId: 'planetary_activation',
      title: 'Planetary Activation',
      description:
        '5-tier Vimshottari Dasha hierarchy, co-lord interaction matrices, propagation graphs and any-date time travel.',
      keywords: ['5-Tier Dasha', 'Co-Lords', 'Time Travel'],
      icon: 'calendar',
    },
    {
      targetItemId: 'timing_intelligence',
      title: 'Timing Intelligence',
      description:
        'Multi-clock convergence windows aligning Dasha, slow Gochar transits, Double Transit checks and Kaksha gates.',
      keywords: ['Multi-Clock', 'Gochar', 'Double Transit'],
      icon: 'clock',
    },
    {
      targetItemId: 'dynamic_life_phases',
      title: 'Dynamic Life Phases',
      description:
        'Dasha Sandhi handover corridors, 12 competing chapter patterns, Timing Radar arcs and strategic pacing.',
      keywords: ['Dasha Sandhi', '12 Chapters', 'Pacing'],
      icon: 'trending_up',
    },
    {
      targetItemId: 'analytical_integrity',
      title: 'Analytical Integrity',
      description:
        '14 conflict families, 8 reconciliation rules, evidence independence, 3-valued logic and 24 stress scenarios.',
      keywords: ['14 Conflicts', '±5 Min Check', 'Provenance'],
      icon: 'shield_check',
    },
    {
      targetItemId: 'analytical_exploration',
      title: 'Analytical Exploration',
      description:
        'Radar plots, scatterplots, click-to-inspect drawers, shift heatmaps and a deterministic perturbation sandbox.',
      keywords: ['Radar & Scatter', 'Sandbox', 'North/South'],
      icon: 'radar',
    },
    {
      targetItemId: 'professional_workstation',
      title: 'Professional Workstation',
      description:
        'Build 1–3 column canvases powered by 18 dynamic role bindings, 6 presets and up to 20 saved workspaces.',
      keywords: ['18 Live Roles', '20 Workspaces', '6 Presets'],
      icon: 'sliders',
    },
    {
      targetItemId: 'vs_professional_software',
      title: 'vs Professional Software',
      description:
        'Balanced 19-row comparison against Jagannatha Hora 8, Parashara’s Light 9, Kala and Solar Fire X.',
      keywords: ['19-Row Matrix', '4 Benchmarks', 'Intelligence Layer'],
      icon: 'scale',
    },

    // Personal Guidance (12 cards)
    {
      targetItemId: 'life_understanding',
      title: 'Life Understanding',
      description:
        'Calm, plain-English perspective for real career, love, money, marriage and family decisions without fear-mongering.',
      keywords: ['Plain English', '8 Questions', 'Zero Hype'],
      icon: 'compass',
    },
    {
      targetItemId: 'personal_analysis',
      title: 'Personal Analysis',
      description:
        'Deterministic X / 5 pillar alignment bands powered by 130+ contextually applied Vedic and Western principles.',
      keywords: ['X / 5 Pillars', '130+ Rules', 'Honest Limits'],
      icon: 'search_check',
    },
    {
      targetItemId: 'in_depth_investigation',
      title: 'In-Depth Investigation',
      description:
        '4 strictly isolated specialist lenses plus a built-in Contrarian Auditor adjudicated into balanced synthesis.',
      keywords: ['4 Isolated Lenses', 'Contrarian Audit', 'Adjudicated'],
      icon: 'layers',
    },
    {
      targetItemId: 'multiple_perspectives',
      title: 'Multiple Perspectives',
      description:
        'Compare Vedic, Western, Hellenistic, Modern psychological astrology, Tarot and Numerology side by side.',
      keywords: ['6 Traditions', 'Pure Systems', 'Convergence'],
      icon: 'globe',
    },
    {
      targetItemId: 'life_phases',
      title: 'Life Phases',
      description:
        'Understand your present season, Dasha Sandhi transitions, Timing Radar arc and upcoming chapter shifts.',
      keywords: ['Timing Radar', 'Transitions', 'Focused Windows'],
      icon: 'calendar',
    },
    {
      targetItemId: 'ai_astrologers',
      title: 'AI Astrologers',
      description:
        'Explore our default Vedic astrologer alongside over 60 bespoke guide personas tailored by tone and method.',
      keywords: ['60+ Personas', 'Learning Mode', 'Specialists'],
      icon: 'users',
    },
    {
      targetItemId: 'personal_consultations',
      title: 'Personal Consultations',
      description:
        'Mobile-native chat with inspectable, deletable personal memory, locked context integrity and voice input.',
      keywords: ['Live Demos', 'Editable Memory', 'Voice Input'],
      icon: 'message_square',
    },
    {
      targetItemId: 'life_reports',
      title: 'Life Reports',
      description:
        'Six curated, platform-configured multi-pass PDF dossiers covering life blueprint, career, marriage, wealth, love and vitality.',
      keywords: ['6 PDF Dossiers', 'Multi-Pass', 'Print Ready'],
      icon: 'book_open',
    },
    {
      targetItemId: 'daily_guidance',
      title: 'Daily Guidance',
      description:
        'Chart-specific daily, weekly and monthly pacing anchored to live sidereal transits over your exact houses.',
      keywords: ['Daily Pulse', 'Weekly Arc', 'Live Transits'],
      icon: 'sun',
    },
    {
      targetItemId: 'specialised_tools',
      title: 'Specialised Tools',
      description:
        'Complete directory of 21 verified mini-apps spanning timing, identity, money & career, love and wellness.',
      keywords: ['21 Mini-Apps', '5 Categories', 'Instant Clarity'],
      icon: 'zap',
    },
    {
      targetItemId: 'personal_workspace',
      title: 'Personal Workspace',
      description:
        'Free Personal Plan with up to 10 profiles, 5,000 signup credits, notes, favourites and one-click export.',
      keywords: ['10 Free Profiles', '5,000 Credits', 'Full Export'],
      icon: 'home',
    },
    {
      targetItemId: 'vs_chatgpt_claude',
      title: 'vs ChatGPT & Claude',
      description:
        'Respectful 14-dimension comparison contrasting general AI chat against a complete astrological observatory.',
      keywords: ['14 Dimensions', 'Ephemeris Core', 'Zero Setup'],
      icon: 'scale',
    },

    // Practitioners (1 card)
    {
      targetItemId: 'professional_use',
      title: 'Professional Use',
      description:
        'Dedicated practice workflow on $19/month Pro and $79/month Guru plans with 100–200 profiles and saved workspaces.',
      keywords: ['100–200 Profiles', 'Pro $19 / Guru $79', 'Client Notes'],
      icon: 'briefcase',
    },
  ],
};

export const PROFESSIONAL_USE_SHOWCASE_ITEM: ShowcaseMenuItem = {
  id: 'professional_use',
  menuGroup: 'PRACTITIONERS',
  menuLabel: 'Professional Use',
  menuIcon: 'briefcase',
  layout: 'capability_grid',
  eyebrow: 'FOR PRACTISING ASTROLOGERS & RESEARCHERS',
  headline: 'Built for Serious Client Practice—From Prep to Delivery',
  plainEnglishBridge:
    'Spend less time wrestling spreadsheets and legacy menus, and more time offering clear, empathetic counsel to your clients.',
  subtitle:
    'Scale smoothly from independent consultations on the Professional Plan ($19/month · 100 profiles) to full client archives on the Guru Plan ($79/month · 200 profiles)—with unlimited free chart activations on every tier.',
  primaryCta: {
    label: 'View Pro & Guru Plans',
    to: '/app/login',
  },
  secondaryCta: {
    label: 'Compare All Plans',
    scrollToId: 'pricing-section',
  },
  sectionHeading: 'PRACTITIONER WORKFLOW & PLAN CAPACITY',
  capabilitiesColumns: 2,
  capabilities: [
    {
      title: 'Professional Plan — $19/month',
      description:
        'Manage up to 100 saved client profiles with 25,000 credits included per cycle (₹1,599 / €18 / AED 70) and full feature access.',
      icon: 'briefcase',
    },
    {
      title: 'Guru Plan — $79/month',
      description:
        'Built for busy practices and archival research: up to 200 saved profiles with 80,000 credits included per cycle (₹6,999 / €74 / AED 290).',
      icon: 'users',
    },
    {
      title: 'Unlimited Free Chart Activations',
      description:
        'Activate, inspect and re-check as many client charts within your plan limit as needed with zero per-chart activation fees.',
      icon: 'sparkles',
    },
    {
      title: '20 Account-Level Saved Workspaces',
      description:
        'Design up to twenty reusable investigative layouts reflecting your own clinical reading sequence across desktop and mobile.',
      icon: 'layers',
    },
    {
      title: '18 Dynamic Role Bindings',
      description:
        'Bind analytical panels to Lagnesh, 10th Lord, Atmakaraka or active Dasha lord so switching client profiles re-binds everything instantly.',
      icon: 'target',
    },
    {
      title: '6 Curated Investigative Presets',
      description:
        'Jump rapidly into pre-built session templates for vocational audits, relationship synthesis, timing checks and Ascendant integrity.',
      icon: 'sliders',
    },
    {
      title: '4-Lens Contrarian Stress Testing',
      description:
        'Pressure-test your own initial reading hypotheses against our isolated 4-lens Deep Council and Contrarian Auditor before meeting a client.',
      icon: 'shield_alert',
    },
    {
      title: 'Birth-Time Sensitivity Diagnostics',
      description:
        'Run 24 deterministic perturbations—including ±5 min recomputation, True/Mean node diffs and 3-frame house shifts—during client intake.',
      icon: 'clock',
    },
    {
      title: 'Multi-Pass Client PDF Dossiers',
      description:
        'Commission clean, platform-configured deep research PDF reports across six core life themes to pair with live client sessions.',
      icon: 'book_open',
    },
    {
      title: 'Saved Instruction Library',
      description:
        'Curate personal intake checklists and structured inquiry templates for consistent session preparation across recurring client questions.',
      icon: 'grid',
    },
    {
      title: 'Integrated Reading Notes & Favourites',
      description:
        'Maintain profile-linked clinical notes, timestamped reflections and bookmarked observations without juggling separate note apps.',
      icon: 'file_search',
    },
    {
      title: 'One-Click Full Export & Backup',
      description:
        'Export structured backups of profiles, notes and transcripts cleanly whenever needed—portable across browser, tablet and phone.',
      icon: 'lock',
    },
  ],
};
