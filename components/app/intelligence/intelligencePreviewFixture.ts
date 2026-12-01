import { PREVIEW_PROFILES } from '../previewFixtures';
import type {
  BridgeProvenanceClient,
  ChartIntelligenceHouseFrame,
  ChartIntelligenceSliceKey,
  EpistemicEnvelopeClient,
  IntelligenceCacheMeta,
  IntelligenceProfileMeta,
  IntelligenceSliceResponse,
  IntelligenceSummaryResponse,
  LineageInspectionPayloadClient,
} from './intelligenceTypes';

export const PREVIEW_INTELLIGENCE_PROFILES: IntelligenceProfileMeta[] = PREVIEW_PROFILES.map((p) => ({
  id: p.id,
  name: `${p.short_name || p.name} (Preview Sample Chart)`,
  short_name: p.short_name ?? 'Sample',
  is_default: Boolean(p.is_default),
  birth_date: p.birth_date || '1992-08-14',
  birth_time: '09:15:00',
  birth_city: p.birth_city || 'Mumbai',
  birth_state: null,
  birth_country: p.birth_country || 'India',
  latitude: 19.076,
  longitude: 72.8777,
  timezone_offset: 5.5,
  is_activated: true,
  updated_at: '2026-11-17T00:00:00.000Z',
}));

const PREVIEW_BRIDGE: BridgeProvenanceClient = {
  bridgeStatus: 'full_canonical',
  provenanceSource: 'Preview Sample Chart (Static Epistemic Fixture)',
  upgradedStrengthLocally: true,
  canonicalStrengthStatus: 'verified_local',
  nodeConvention: 'mean',
  ayanamsa: 'Lahiri',
  houseFrameSupport: { wholeSign: true, sripati: true, placidusKp: true },
  missingInputs: [],
  caveats: [
    'Preview Sample Chart: static read-only epistemic dossier. Sign in to evaluate saved birth charts.',
  ],
  datasetReadiness: {
    minimumChartReady: true,
    comprehensiveFoundationalReady: true,
    completenessRatio: 1,
  },
};

function makeCacheMeta(targetDateIso: string): IntelligenceCacheMeta {
  return {
    engineBundleVersion: 'preview.dev08b.2.0',
    natalCacheIdentityHash: 'preview-natal-sample',
    temporalCacheIdentityHash: `preview-temporal-${targetDateIso}`,
    cacheTier: 'memory_hit',
    natalReusedFromCache: true,
    computedAtUtc: '2026-11-17T08:00:00.000Z',
  };
}

function makeEpistemic(
  overrides?: Partial<EpistemicEnvelopeClient>
): EpistemicEnvelopeClient {
  return {
    epistemicCategory: 'a08_multidimensional_vector',
    epistemicLabel: 'A08 Vector · Preview Sample Chart',
    measurementState: 'measured',
    trustCeiling: 'usable',
    empiricalStatus: 'not_validated',
    compositeAuthorized: false,
    conventionTags: ['preview_sample_chart', 'ayanamsa:Lahiri', 'node:mean'],
    caveats: PREVIEW_BRIDGE.caveats,
    ...overrides,
  };
}

const PREVIEW_OVERVIEW_DATA: Record<string, unknown> = {
  anchors: {
    ascendant: {
      entityRef: 'ascendant:Ascendant',
      sign: 'Virgo',
      degreeInSign: 14.32,
      dms: '14°19′',
      nakshatra: 'Hasta',
      pada: 2,
      lagnesh: 'Mercury',
    },
    sun: {
      entityRef: 'planet:Sun',
      sign: 'Cancer',
      house: 11,
      degreeInSign: 27.9,
      dms: '27°54′',
      nakshatra: 'Ashlesha',
      dignity: 'Friendly',
    },
    moon: {
      entityRef: 'planet:Moon',
      sign: 'Virgo',
      house: 1,
      degreeInSign: 18.4,
      dms: '18°24′',
      nakshatra: 'Hasta',
      pada: 3,
      dignity: 'Neutral',
    },
  },
  houseFrameSupport: { wholeSign: true, sripati: true, placidusKp: true },
  kpAvailable: true,
  robustCoreCounts: { robustFindingsCount: 18, provisionalFindingsCount: 2 },
  configurationCounts: { qualifiedYogasCount: 4, qualifiedDoshasCount: 1 },
  qualifiedYogasPreview: [
    { configurationId: 'budha_aditya', name: 'Budhaditya Yoga', qualificationState: 'qualified' },
    { configurationId: 'gaja_kesari', name: 'Gajakesari Yoga', qualificationState: 'qualified' },
  ],
  doshaHighlightsPreview: [
    {
      configurationId: 'shani_mangala_drishti',
      name: 'Saturn–Mars Mutual Aspect',
      qualificationState: 'qualified',
    },
  ],
  deliverabilityFingerprints: [
    { id: 'NDS-02', summary: 'Strong 10th & 11th house advisory pathway readiness.' },
  ],
  temporalFingerprints: [
    { id: 'K09-01', summary: 'Saturn–Jupiter period aligns with 10th-house transit support.' },
  ],
  activeDashaStack: {
    mahadasha: 'Saturn',
    antardasha: 'Jupiter',
    pratyantardasha: 'Mercury',
  },
  activeIntervals: [
    {
      intervalId: 'md-saturn',
      level: 'mahadasha',
      lord: 'Saturn',
      startUtc: '2018-04-10T00:00:00.000Z',
      endUtcExclusive: '2037-04-10T00:00:00.000Z',
      progressFraction: 0.45,
    },
    {
      intervalId: 'ad-jupiter',
      level: 'antardasha',
      lord: 'Jupiter',
      startUtc: '2025-11-04T00:00:00.000Z',
      endUtcExclusive: '2028-05-17T00:00:00.000Z',
      progressFraction: 0.41,
    },
    {
      intervalId: 'pd-mercury',
      level: 'pratyantardasha',
      lord: 'Mercury',
      startUtc: '2026-09-20T00:00:00.000Z',
      endUtcExclusive: '2027-01-28T00:00:00.000Z',
      progressFraction: 0.58,
    },
  ],
  domainPulse: [
    {
      domainId: 'career',
      entityRef: 'domain:career',
      label: 'Career & Vocation',
      natalDeliverabilityStatus: 'deliverable_with_support',
      dynamicTemporalQualification: 'actively_supported',
    },
    {
      domainId: 'wealth',
      entityRef: 'domain:wealth',
      label: 'Wealth & Resources',
      natalDeliverabilityStatus: 'deliverable_with_effort',
      dynamicTemporalQualification: 'moderately_active',
    },
    {
      domainId: 'relationships',
      entityRef: 'domain:relationships',
      label: 'Relationships & Partnership',
      natalDeliverabilityStatus: 'mixed_dual_channels',
      dynamicTemporalQualification: 'baseline_watch',
    },
    {
      domainId: 'education',
      entityRef: 'domain:education',
      label: 'Learning & Intellect',
      natalDeliverabilityStatus: 'deliverable_with_support',
      dynamicTemporalQualification: 'actively_supported',
    },
    {
      domainId: 'family',
      entityRef: 'domain:family',
      label: 'Family & Roots',
      natalDeliverabilityStatus: 'deliverable_with_effort',
      dynamicTemporalQualification: 'dormant_baseline_preserved',
    },
    {
      domainId: 'creativity',
      entityRef: 'domain:creativity',
      label: 'Creativity & Expression',
      natalDeliverabilityStatus: 'deliverable_with_support',
      dynamicTemporalQualification: 'moderately_active',
    },
    {
      domainId: 'residence',
      entityRef: 'domain:residence',
      label: 'Home & Relocation',
      natalDeliverabilityStatus: 'mixed_dual_channels',
      dynamicTemporalQualification: 'dormant_baseline_preserved',
    },
    {
      domainId: 'social_influence',
      entityRef: 'domain:social_influence',
      label: 'Social Reach & Standing',
      natalDeliverabilityStatus: 'deliverable_with_support',
      dynamicTemporalQualification: 'actively_supported',
    },
    {
      domainId: 'spirituality',
      entityRef: 'domain:spirituality',
      label: 'Contemplation & Inner Path',
      natalDeliverabilityStatus: 'deliverable_with_support',
      dynamicTemporalQualification: 'moderately_active',
    },
  ],
};

export function getPreviewSummary(
  profile: IntelligenceProfileMeta,
  targetDateIso: string
): IntelligenceSummaryResponse {
  return {
    profile,
    access: {
      tier: 'pro',
      isAdmin: false,
      canViewStandardIntelligence: true,
      canToggleLaboratoryMode: false,
    },
    laboratoryActive: false,
    bridge: PREVIEW_BRIDGE,
    cache: makeCacheMeta(targetDateIso),
    canonicalComposites: { compositeAuthorized: false },
    overview: PREVIEW_OVERVIEW_DATA,
  };
}

export function getPreviewSlice(
  profile: IntelligenceProfileMeta,
  sliceKey: ChartIntelligenceSliceKey,
  houseFrame: ChartIntelligenceHouseFrame,
  targetDateIso: string
): IntelligenceSliceResponse {
  let data: Record<string, unknown> = PREVIEW_OVERVIEW_DATA;
  let epistemic = makeEpistemic();

  if (sliceKey === 'planets') {
    data = {
      houseFrame,
      classicalPlanets: [
        {
          entityRef: 'planet:Sun',
          planet: 'Sun',
          kind: 'classical_planet',
          canonicalCompositePhi: null,
          canonicalCompositePai: null,
          compositeAuthorized: false,
          trustCeiling: 'usable',
          positions: {
            sign: 'Cancer',
            degreeInSign: 27.9,
            dms: '27°54′',
            nakshatra: 'Ashlesha',
            pada: 4,
            d1House: 11,
            sripatiHouse: 11,
            kpHouse: 11,
            activeFrameHouse: 11,
            d1Dignity: 'Friendly',
            d9Sign: 'Pisces',
            d9Dignity: 'Friendly',
            isVargottama: false,
            isGandanta: true,
          },
          operating: { isRetrograde: false, isCombust: false, angularStrengthClass: 'Panapara' },
          shadbala: {
            totalRupas: 6.4,
            bphsMinRupas: 6.5,
            passesBphsMin: false,
            issue5FlipsPassFail: true,
          },
          functionalOrientation: {
            role: '12th Lord',
            governedHouses: [12],
            isYogakaraka: false,
            isConditionalMaraka: false,
          },
          phiDimensions: [
            { dimensionId: 'PHI-D01', dimensionKey: 'intrinsic_capacity', measurementState: 'measured', scalarValue: 0.64, trustCeiling: 'provisional' },
            { dimensionId: 'PHI-D02', dimensionKey: 'positional_integrity', measurementState: 'measured', scalarValue: 0.72, trustCeiling: 'usable' },
            { dimensionId: 'PHI-D03', dimensionKey: 'operating_condition', measurementState: 'measured', scalarValue: 0.58, trustCeiling: 'usable' },
            { dimensionId: 'PHI-D04', dimensionKey: 'dependency_integrity', measurementState: 'measured', scalarValue: 0.71, trustCeiling: 'usable' },
            { dimensionId: 'PHI-D05', dimensionKey: 'divisional_condition', measurementState: 'measured', scalarValue: 0.68, trustCeiling: 'usable' },
          ],
          paiVector: [],
          k07LinkedCirsCount: 1,
          deliverabilityResponsibilitiesCount: 2,
        },
        {
          entityRef: 'planet:Mercury',
          planet: 'Mercury',
          kind: 'classical_planet',
          canonicalCompositePhi: null,
          canonicalCompositePai: null,
          compositeAuthorized: false,
          trustCeiling: 'usable',
          positions: {
            sign: 'Leo',
            degreeInSign: 12.1,
            dms: '12°06′',
            nakshatra: 'Magha',
            pada: 4,
            d1House: 12,
            sripatiHouse: 12,
            kpHouse: 11,
            activeFrameHouse: houseFrame === 'placidus' ? 11 : 12,
            d1Dignity: 'Friendly',
            d9Sign: 'Cancer',
            d9Dignity: 'Neutral',
            isVargottama: false,
            isGandanta: false,
          },
          operating: { isRetrograde: false, isCombust: false, angularStrengthClass: 'Apoklima' },
          shadbala: {
            totalRupas: 7.45,
            bphsMinRupas: 7.0,
            passesBphsMin: true,
            issue5FlipsPassFail: false,
          },
          functionalOrientation: {
            role: 'Lagnesh & 10th Lord',
            governedHouses: [1, 10],
            isYogakaraka: false,
            isConditionalMaraka: false,
          },
          phiDimensions: [
            { dimensionId: 'PHI-D01', dimensionKey: 'intrinsic_capacity', measurementState: 'measured', scalarValue: 0.79, trustCeiling: 'usable' },
            { dimensionId: 'PHI-D02', dimensionKey: 'positional_integrity', measurementState: 'measured', scalarValue: 0.66, trustCeiling: 'usable' },
            { dimensionId: 'PHI-D03', dimensionKey: 'operating_condition', measurementState: 'measured', scalarValue: 0.74, trustCeiling: 'usable' },
            { dimensionId: 'PHI-D04', dimensionKey: 'dependency_integrity', measurementState: 'measured', scalarValue: 0.81, trustCeiling: 'usable' },
            { dimensionId: 'PHI-D05', dimensionKey: 'divisional_condition', measurementState: 'measured', scalarValue: 0.69, trustCeiling: 'usable' },
          ],
          paiVector: [],
          k07LinkedCirsCount: 0,
          deliverabilityResponsibilitiesCount: 3,
        },
        {
          entityRef: 'planet:Jupiter',
          planet: 'Jupiter',
          kind: 'classical_planet',
          canonicalCompositePhi: null,
          canonicalCompositePai: null,
          compositeAuthorized: false,
          trustCeiling: 'usable',
          positions: {
            sign: 'Virgo',
            degreeInSign: 21.6,
            dms: '21°36′',
            nakshatra: 'Hasta',
            pada: 4,
            d1House: 1,
            sripatiHouse: 1,
            kpHouse: 1,
            activeFrameHouse: 1,
            d1Dignity: 'Enemy',
            d9Sign: 'Cancer',
            d9Dignity: 'Exalted',
            isVargottama: false,
            isGandanta: false,
          },
          operating: { isRetrograde: false, isCombust: false, angularStrengthClass: 'Kendra' },
          shadbala: {
            totalRupas: 7.82,
            bphsMinRupas: 6.5,
            passesBphsMin: true,
            issue5FlipsPassFail: false,
          },
          functionalOrientation: {
            role: '4th & 7th Lord (Kendradhipati)',
            governedHouses: [4, 7],
            isYogakaraka: false,
            isConditionalMaraka: true,
          },
          phiDimensions: [
            { dimensionId: 'PHI-D01', dimensionKey: 'intrinsic_capacity', measurementState: 'measured', scalarValue: 0.84, trustCeiling: 'usable' },
            { dimensionId: 'PHI-D02', dimensionKey: 'positional_integrity', measurementState: 'measured', scalarValue: 0.59, trustCeiling: 'usable' },
            { dimensionId: 'PHI-D03', dimensionKey: 'operating_condition', measurementState: 'measured', scalarValue: 0.77, trustCeiling: 'usable' },
            { dimensionId: 'PHI-D04', dimensionKey: 'dependency_integrity', measurementState: 'measured', scalarValue: 0.72, trustCeiling: 'usable' },
            { dimensionId: 'PHI-D05', dimensionKey: 'divisional_condition', measurementState: 'measured', scalarValue: 0.91, trustCeiling: 'usable' },
          ],
          paiVector: [],
          k07LinkedCirsCount: 1,
          deliverabilityResponsibilitiesCount: 4,
        },
      ],
      lunarNodes: [
        {
          entityRef: 'planet:Rahu',
          planet: 'Rahu',
          kind: 'lunar_node',
          canonicalCompositeNci: null,
          compositeAuthorized: false,
          shadbalaAndBavFabricated: false,
          nodeCalculationConvention: 'mean',
          reliabilityCeiling: 'provisional',
          positions: {
            sign: 'Sagittarius',
            dms: '04°18′',
            nakshatra: 'Mula',
            pada: 2,
            d1House: 4,
            sripatiHouse: 4,
            kpHouse: 4,
            activeFrameHouse: 4,
          },
          dimensions: [],
          dispositorSummary: {
            signDispositor: { d1SignLord: 'Jupiter' },
            stellarDispositor: { nakshatraLord: 'Ketu' },
          },
        },
        {
          entityRef: 'planet:Ketu',
          planet: 'Ketu',
          kind: 'lunar_node',
          canonicalCompositeNci: null,
          compositeAuthorized: false,
          shadbalaAndBavFabricated: false,
          nodeCalculationConvention: 'mean',
          reliabilityCeiling: 'provisional',
          positions: {
            sign: 'Gemini',
            dms: '04°18′',
            nakshatra: 'Mrigashira',
            pada: 4,
            d1House: 10,
            sripatiHouse: 10,
            kpHouse: 10,
            activeFrameHouse: 10,
          },
          dimensions: [],
          dispositorSummary: {
            signDispositor: { d1SignLord: 'Mercury' },
            stellarDispositor: { nakshatraLord: 'Mars' },
          },
        },
      ],
    };
  } else if (sliceKey === 'houses') {
    data = {
      houseFrame,
      houses: [
        {
          houseNumber: 1,
          entityRef: 'house:1',
          wholeSignName: 'Virgo',
          activeFrameSign: 'Virgo',
          bhaveshaSubject: 'Mercury',
          bhaveshaPlacedInHouse: houseFrame === 'placidus' ? 11 : 12,
          bhavabalaVirupas: 492,
          savBindus: 32,
          activeOccupants: ['Moon', 'Jupiter'],
          shiftedFromWholeSign: [],
          deliverabilityStatus: 'deliverable_with_support',
          cuspDetails: { kpSubLord: 'Mercury' },
        },
        {
          houseNumber: 10,
          entityRef: 'house:10',
          wholeSignName: 'Gemini',
          activeFrameSign: 'Gemini',
          bhaveshaSubject: 'Mercury',
          bhaveshaPlacedInHouse: houseFrame === 'placidus' ? 11 : 12,
          bhavabalaVirupas: 518,
          savBindus: 33,
          activeOccupants: ['Ketu'],
          shiftedFromWholeSign: [],
          deliverabilityStatus: 'deliverable_with_support',
          cuspDetails: { kpSubLord: 'Jupiter' },
        },
        {
          houseNumber: 11,
          entityRef: 'house:11',
          wholeSignName: 'Cancer',
          activeFrameSign: 'Cancer',
          bhaveshaSubject: 'Moon',
          bhaveshaPlacedInHouse: 1,
          bhavabalaVirupas: 446,
          savBindus: 31,
          activeOccupants: houseFrame === 'placidus' ? ['Sun', 'Mercury'] : ['Sun'],
          shiftedFromWholeSign: houseFrame === 'placidus' ? ['Mercury'] : [],
          deliverabilityStatus: 'deliverable_with_support',
          cuspDetails: { kpSubLord: 'Venus' },
        },
      ],
    };
  } else if (sliceKey === 'domains') {
    data = {
      referenceDateIso: targetDateIso,
      domains: (PREVIEW_OVERVIEW_DATA.domainPulse as Array<Record<string, unknown>>).map((d) => ({
        entityRef: d.entityRef,
        domainId: d.domainId,
        title: d.label,
        subtitle: 'Dual Support (D_S) and Constraint (D_C) channels preserved uncollapsed',
        natalDeliverabilityStatus: d.natalDeliverabilityStatus,
        structuralResilienceNote: 'Primary pathway supported by Lagna & D9 alignment.',
        supportingArchitectureRefs: ['D1 Kendra foundation', 'D9 Navamsa exaltation link'],
        constrainingArchitectureRefs: ['Saturn slow-maturation discipline'],
        criticalDependencyRefs: [],
        subfunctions: [],
        temporalOverlay: {
          dynamicTemporalQualification: d.dynamicTemporalQualification,
          activeSupportSignals: ['Saturn–Jupiter period resonance'],
          activeConstraintSignals: [],
          activeTransitInteractions: ['Jupiter Gochar supportive'],
          natalNonCreationEnforced: true,
        },
      })),
    };
  } else if (sliceKey === 'dependability') {
    epistemic = makeEpistemic({
      epistemicCategory: 'classical_calculation',
      epistemicLabel: 'Data Dependability · Preview Sample Chart',
    });
    data = {
      bridgeProvenance: PREVIEW_BRIDGE,
      datasetManifestSummary: {
        minimumChartReady: true,
        comprehensiveReady: true,
        completenessRatio: 1,
        missingKeys: [],
      },
    };
  } else if (sliceKey === 'temporal') {
    epistemic = makeEpistemic({
      epistemicCategory: 'classical_calculation',
      epistemicLabel: 'Multi-Clock Convergence · Preview Sample Chart',
    });
    data = {
      referenceDateIso: targetDateIso,
      natalImmutabilityVerified: true,
      activeStack: PREVIEW_OVERVIEW_DATA.activeDashaStack,
      activeIntervals: PREVIEW_OVERVIEW_DATA.activeIntervals,
      transitStates: [
        { planet: 'Jupiter', sign: 'Gemini', houseFromLagna: 10, savBindus: 33, isRetrograde: true },
        { planet: 'Saturn', sign: 'Pisces', houseFromLagna: 7, savBindus: 29, isRetrograde: false },
        { planet: 'Rahu', sign: 'Aquarius', houseFromLagna: 6, savBindus: 31, isRetrograde: true },
      ],
      analyticalTemporalWindows: [
        {
          windowId: 'ATW-01',
          windowLabel: 'Advisory Mandate Alignment (Core)',
          startUtc: '2026-11-01',
          endUtc: '2027-01-28',
          qualificationSummary: 'Saturn–Jupiter–Mercury period converges with Jupiter 10H Gochar (SAV 33).',
        },
      ],
      upcomingTransitions: [
        { hierarchyLevel: 'pratyantardasha', fromLord: 'Mercury', toLord: 'Ketu', transitionUtc: '2027-01-28' },
      ],
    };
  }

  return {
    profileId: profile.id,
    sliceKey,
    targetDateIso,
    houseFrame,
    laboratoryActive: false,
    epistemic,
    cache: makeCacheMeta(targetDateIso),
    data,
  };
}

export function getPreviewLineage(
  entityRef: string,
  houseFrame: ChartIntelligenceHouseFrame
): LineageInspectionPayloadClient {
  const cleanName = entityRef.replace(/^(planet|house|domain|config|ascendant):/, '');
  return {
    entityRef,
    target: {
      id: cleanName,
      label: `${cleanName} (Preview Sample Chart)`,
      entityType: entityRef.startsWith('planet:')
        ? 'Planetary Lineage Sample'
        : entityRef.startsWith('house:')
        ? 'House Structural Lineage'
        : entityRef.startsWith('domain:')
        ? 'Life Domain Deliverability'
        : 'Foundational Anchor',
      subtitle: `Static read-only epistemic trace · ${houseFrame.replace('_', ' ')} frame`,
    },
    epistemic: makeEpistemic(),
    metricDefinition: {
      summary:
        'Multidimensional vector preserving supporting vs constraining pathways separately without collapsing into an unvalidated scalar composite.',
      measurementState: 'measured',
      trustCeiling: 'usable',
      conventionBindings: [`Ayanamsa: Lahiri`, `House Frame: ${houseFrame}`],
    },
    evidenceObservations: [
      {
        evidenceId: 'preview-ev-01',
        code: 'K01_POS_VERIFIED',
        label: 'D1 Sidereal Placement',
        valueSummary: `${cleanName} placement verified in saved preview chart coordinates.`,
        sourceDataset: 'vedic_calculate',
        trust: 'usable',
      },
      {
        evidenceId: 'preview-ev-02',
        code: 'K01_D9_CORROB',
        label: 'D9 Navamsa Alignment',
        valueSummary: 'Divisional Navamsa placement evaluated independently from D1.',
        sourceDataset: 'vargas_d9',
        trust: 'usable',
      },
    ],
    supportingVsConstraining: {
      supporting: [
        { label: 'Primary Structural Pathway', detail: 'Kendra / Trikona alignment and D9 support.' },
        { label: 'Dispositor Conduit', detail: 'Channelled cleanly through Lagna / 10th-lord network.' },
      ],
      constraining: [
        { label: 'Boundary Sensitivity', detail: 'Mean vs True node & threshold boundary awareness (Issue #5 / OAR-02).' },
      ],
    },
    modificationTrail: [
      {
        mechanismId: 'I05 / I06 Audit',
        ruleType: 'none',
        description: 'Original condition preserved transparently alongside any mitigating factors.',
        preState: 'Baseline D1',
        postState: 'Unmodified Baseline',
      },
    ],
    mathematicalScaleRules: {
      scaleRange: 'Normalized [0, 1] per dimension vector (non-collapsed A08)',
      compositeAuthorized: false,
      compositeNote:
        'Canonical composite indices remain strictly null until empirical calibration completes.',
      guardRules: [
        'Support (D_S) and Constraint (D_C) channels are never subtracted.',
        'Whole-Sign, Sripati, and KP Placidus frames remain isolated.',
      ],
    },
    dependabilityAndCaveats: {
      issuesTriggered: ['Preview Sample Chart: sign in to run full K01–K09 diagnostics on saved profiles.'],
      sensitivityNotes: ['Sun Shadbala threshold sensitivity tracked transparently where applicable.'],
      oarRefs: [],
    },
    crossLinks: [
      { label: 'Executive Synthesis', pillar: 'overview', view: 'synthesis', entityRef },
      { label: 'Planetary Matrix', pillar: 'entities', view: 'planets', entityRef },
      { label: 'Life Domain Matrix', pillar: 'deliverability', view: 'domains', entityRef },
    ],
  };
}
