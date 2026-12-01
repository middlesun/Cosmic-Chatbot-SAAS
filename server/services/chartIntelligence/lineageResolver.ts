/**
 * Chart Intelligence (DEV08-B) — Entity Lineage Inspector Builder & Resolver
 *
 * Constructs an on-demand inspection dossier (`LineageInspectionPayload`) for any
 * clickable `entityRef` (`planet:<Name>`, `ascendant:Ascendant`, `house:<1..12>`,
 * `config:<configurationId>`, `domain:<domainId>`), exposing K01 evidence observations,
 * supporting vs constraining channels, I05/I06 modification trails, non-collapse scale
 * guards, dependability caveats, and cross-pillar navigation links.
 *
 * Pure TypeScript / Web-standard module (zero Node built-ins; Cloudflare Workers safe).
 */

import {
  K08_DOMAIN_IDS,
  Q02_CLASSICAL_PLANETS,
  Q02_LUNAR_NODES,
  type K08DomainId,
  type Q02ClassicalPlanet,
  type Q02LunarNode,
  type Q04PlanetarySubject,
} from '../analyticalKernel';
import { wrapWithEpistemicEnvelope } from './accessPolicy';
import type { ChartIntelligenceEngineResult } from './pipelineRunner';
import type { LineageInspectionPayload } from './types';

function formatDomainName(domain: K08DomainId): string {
  return domain
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

export function buildLineageIndex(
  engine: ChartIntelligenceEngineResult
): Record<string, LineageInspectionPayload> {
  const index: Record<string, LineageInspectionPayload> = {};
  if (!engine.compiledChart || !engine.k01ToK07 || !engine.q02 || !engine.q03 || !engine.q04) {
    return index;
  }

  const { k01ToK07, q02, q03, q04, q05q06, k08 } = engine;
  const k01ById = new Map(k01ToK07.k01Repository.natalEvidence.map((ev) => [ev.evidenceId, ev]));
  const pmlEntries = k01ToK07.k05Interaction.pml.entries ?? [];
  const cirRecords = k01ToK07.k07Conflict.cirRecords ?? [];
  const vedicPlanets = engine.compiledChart.layerBMaster.frames.vedicLahiri.data?.planets ?? [];

  const lookupEvidence = (ids: readonly string[]) =>
    ids
      .slice(0, 12)
      .map((id) => k01ById.get(id))
      .filter((ev): ev is NonNullable<typeof ev> => Boolean(ev))
      .map((ev) => ({
        evidenceId: ev.evidenceId,
        code: ev.observation.code,
        label: ev.observation.label,
        valueSummary: ev.observation.summary,
        sourceDataset: ev.sourceDatasets.map((d) => d.datasetKey).join(', ') || ev.frame,
        trust: ev.verification.propagatedTrust,
      }));

  // 1. Classical 7 Planets
  for (const planet of Q02_CLASSICAL_PLANETS) {
    const entityRef = `planet:${planet}`;
    const q02Prof = q02.expandedForensic.planetaryHealthProfiles[planet];
    const q02Compact = q02.normalizedCanonical.classicalPlanetsCompact[planet];
    const q04Prof = q04.expandedForensic.planetaryAuthorityProfiles[planet as Q04PlanetarySubject];
    const k08Resps = k08?.responsibilityProfilesByPlanet[planet] ?? [];
    const vedicPos = vedicPlanets.find((p) => String(p.name) === planet);

    const supporting: Array<{ label: string; detail: string; weightOrScore?: number | null }> = [];
    const constraining: Array<{ label: string; detail: string; weightOrScore?: number | null }> = [];

    for (const s of q02Prof.competingInfluences.supportingChannels) {
      supporting.push({
        label: s.sourceMechanism,
        detail: s.description,
        weightOrScore: s.numericValueIfCompatible,
      });
    }
    for (const c of q02Prof.competingInfluences.constrainingChannels) {
      constraining.push({
        label: c.sourceMechanism,
        detail: c.description,
        weightOrScore: c.numericValueIfCompatible,
      });
    }

    const planetPmls = pmlEntries
      .filter((e) => e.targetEntity.id === entityRef || e.targetEntity.id === planet)
      .slice(0, 8);
    const modificationTrail =
      planetPmls.length > 0
        ? planetPmls.map((e) => ({
            mechanismId: e.mechanism,
            ruleType:
              e.mechanism === 'I05'
                ? ('I05_cancellation' as const)
                : e.mechanism === 'I06'
                ? ('I06_independent_compensation' as const)
                : ('attenuation' as const),
            description: e.appliedModification.summary,
            preState: String(e.originalState.qualitativeClass ?? e.originalState.status),
            postState: String(e.residualState.residualStatus),
          }))
        : [
            {
              mechanismId: 'NONE',
              ruleType: 'none' as const,
              description: 'No active K05 cancellation or attenuation modifications recorded for this planet.',
              preState: String(vedicPos?.dignity ?? 'Baseline'),
              postState: String(vedicPos?.dignity ?? 'Baseline'),
            },
          ];

    const linkedCirs = cirRecords
      .filter((c) => c.subjects.includes(entityRef) || c.subjects.includes(planet))
      .map((c) => `${c.conflictId} (${c.primaryConflictFamily}): ${c.propositionRef}`);

    index[entityRef] = {
      entityRef,
      target: {
        id: planet,
        label: planet,
        entityType: 'Classical Planet',
        subtitle: vedicPos
          ? `${String(vedicPos.sign)} · House ${String(vedicPos.house)} · ${String(vedicPos.nakshatra)}`
          : 'Classical Planet',
      },
      epistemic: wrapWithEpistemicEnvelope(
        {
          isMultidimensionalVector: true,
          trustCeiling: q02Compact.trustCeiling,
        },
        {
          conventionTags: [
            `ayanamsa:${engine.bridge.bridgeReport.ayanamsa}`,
            `strength:${engine.bridge.bridgeReport.canonicalStrengthStatus}`,
          ],
          caveats: q02Compact.modificationsAndChannelsCompact.unresolvedConstraints,
        }
      ),
      metricDefinition: {
        summary:
          '5D Planetary Health Profile (PHI: intrinsic capacity, positional integrity, operating condition, dependency integrity, divisional condition) paired separately with 10D Authority (PAI).',
        measurementState: q02Compact.dimensionRecordsCompact[0]?.measurementState ?? 'measured',
        trustCeiling: q02Compact.trustCeiling,
        conventionBindings: [
          `Shadbala BPHS Min: ${q02Compact.shadbalaBphsVsModern.bphsMinRupas} Rupas`,
          `D1 vs D9: ${q02Compact.positionalAndDivisionalCompact.divisionalClassification}`,
        ],
      },
      evidenceObservations: lookupEvidence(q02Prof.evidenceLineage.sourceEvidenceIds),
      supportingVsConstraining: { supporting, constraining },
      modificationTrail,
      mathematicalScaleRules: {
        scaleRange: 'Normalized [0, 1] per dimension vector (non-collapsed A08)',
        compositeAuthorized: false,
        compositeNote:
          'Canonical composite PHI & PAI remain strictly null; strengths and constraints are never averaged across dimensions.',
        guardRules: [
          'QI02: K03 authority classes never multiplied into scores',
          'QI06: Shadbala Sthana Bala and D1 dignity overlap deduplicated',
          'Q02-R03: Original debilitation preserved when Neecha Bhanga applies',
        ],
      },
      dependabilityAndCaveats: {
        issuesTriggered: [
          ...(q02Compact.shadbalaBphsVsModern.issue5FlipsPassFail
            ? ['Sun Shadbala 6.5R vs 5.0R threshold sensitivity flips pass/fail']
            : []),
          ...linkedCirs.slice(0, 4),
        ],
        sensitivityNotes: q02Compact.dependabilityCompact.passFailFlippedScenarios,
        oarRefs: ['OAR-01', 'OAR-02', 'OAR-03'],
      },
      crossLinks: [
        { label: 'Planets Matrix', pillar: 'Planets', view: 'planets', entityRef },
        { label: 'Dispositor Chain', pillar: 'Dispositors', view: 'dispositors', entityRef },
        ...(k08Resps.length > 0
          ? [{ label: 'Natal Deliverability', pillar: 'Deliverability', view: 'deliverability', entityRef }]
          : []),
        ...(q04Prof
          ? [{ label: 'Authority Profile (10D)', pillar: 'Planets', view: 'planets', entityRef }]
          : []),
      ],
    };
  }

  // 2. Lunar Nodes (Rahu, Ketu)
  for (const node of Q02_LUNAR_NODES) {
    const entityRef = `planet:${node}`;
    const nciProf = q02.expandedForensic.nodalConditionProfiles[node];
    const nciCompact = q02.normalizedCanonical.nodalProfilesCompact[node];
    const vedicPos = vedicPlanets.find((p) => String(p.name) === node);

    index[entityRef] = {
      entityRef,
      target: {
        id: node,
        label: node,
        entityType: 'Lunar Node (Chaya Graha)',
        subtitle: vedicPos
          ? `${String(vedicPos.sign)} · House ${String(vedicPos.house)} · ${String(vedicPos.nakshatra)}`
          : 'Lunar Node',
      },
      epistemic: wrapWithEpistemicEnvelope(
        {
          isMultidimensionalVector: true,
          trustCeiling: nciCompact.reliabilityCeiling,
          hasMethodologicalCaveat: true,
        },
        {
          conventionTags: [`node_convention:${nciCompact.nodeCalculationConvention}`],
          caveats: [
            'Lunar nodes do not receive fabricated Shadbala or Ashtakavarga BAV points and are never ranked against classical planets.',
          ],
        }
      ),
      metricDefinition: {
        summary:
          '7-Dimension Nodal Condition Intelligence (NCI): positional placement, sign dispositor, stellar dispositor, association/aspect, nodal axis, divisional, and K05 dependency.',
        measurementState: 'provisional',
        trustCeiling: nciCompact.reliabilityCeiling,
        conventionBindings: [`Node Ephemeris: ${nciCompact.nodeCalculationConvention}`],
      },
      evidenceObservations: lookupEvidence(nciProf.evidenceAndQ01Audits.sourceEvidenceIds),
      supportingVsConstraining: {
        supporting: [
          {
            label: 'Sign Dispositor Conduit',
            detail: `Condition transmitted via sign lord (${nciProf.signDispositor.d1SignLord ?? 'Unknown'})`,
          },
          {
            label: 'Nakshatra Dispositor',
            detail: `Stellar conduit (${nciProf.stellarDispositor.nakshatraLord ?? 'Unknown'})`,
          },
        ],
        constraining: nciProf.modificationAndDependency.k05UnresolvedRequirements.map((r) => ({
          label: 'Unresolved Dependency',
          detail: r,
        })),
      },
      modificationTrail: [],
      mathematicalScaleRules: {
        scaleRange: '7D Nodal Vector (NCI-D01..NCI-D07)',
        compositeAuthorized: false,
        compositeNote: 'Canonical composite NCI remains null; Shadbala/BAV fabrication explicitly blocked.',
        guardRules: [
          'G03 Non-Fabrication: Zero Shadbala/BAV imputed for Rahu/Ketu',
          'Cross-category ranking with classical 7 planets blocked',
        ],
      },
      dependabilityAndCaveats: {
        issuesTriggered: ['Mean vs True node convention sensitivity check (QS02)'],
        sensitivityNotes: nciCompact.qs02MeanVsTrueSensitivity
          ? [`Rank changed under Mean vs True sensitivity: ${String(nciCompact.qs02MeanVsTrueSensitivity.rankChanged)}`]
          : [],
        oarRefs: ['OAR-04'],
      },
      crossLinks: [
        { label: 'Planets Matrix', pillar: 'Planets', view: 'planets', entityRef },
        { label: 'Dispositor Graph', pillar: 'Dispositors', view: 'dispositors', entityRef },
      ],
    };
  }

  // 3. Ascendant
  const fsp = q03.expandedForensic.foundationalStructuralProfile;
  index['ascendant:Ascendant'] = {
    entityRef: 'ascendant:Ascendant',
    target: {
      id: 'Ascendant',
      label: 'Lagna (Ascendant)',
      entityType: 'Foundational Structural Anchor',
      subtitle: `${q03.focusedConsumption.ascendantSign ?? 'Unknown'} · Lagnesh: ${q03.focusedConsumption.lagneshPlanet ?? 'Unknown'}`,
    },
    epistemic: wrapWithEpistemicEnvelope(
      {
        isMultidimensionalVector: true,
        hasMethodologicalCaveat: true,
      },
      {
        conventionTags: ['ascendant_not_planet', `ayanamsa:${engine.bridge.bridgeReport.ayanamsa}`],
        caveats: ['Ascendant Health Index measures chart-structural coherence, never physical or medical health.'],
      }
    ),
    metricDefinition: {
      summary: '8D Foundational Structural Vector A = [P, L, H, R, N, D, V, S] anchoring Lagna, Lagnesh, 1st house, Kendras, Trikonas, and D1/D9 coherence.',
      measurementState: 'measured',
      trustCeiling: q03.focusedConsumption.dependabilitySummary.overallCeiling,
      conventionBindings: [`Ayanamsa: ${engine.bridge.bridgeReport.ayanamsa}`],
    },
    evidenceObservations: lookupEvidence(q03.focusedConsumption.evidenceRetrievalRefs),
    supportingVsConstraining: {
      supporting: fsp.supportAndConstraintChannels.supportingUnitsOrMechanisms.map((c) => ({
        label: c.mechanismId,
        detail: c.description || 'Foundational support',
      })),
      constraining: fsp.supportAndConstraintChannels.constrainingMechanisms.map((c) => ({
        label: c.mechanismId,
        detail: c.description || 'Foundational constraint',
      })),
    },
    modificationTrail: [],
    mathematicalScaleRules: {
      scaleRange: '8D AHI Vector (AH-D01..AH-D08)',
      compositeAuthorized: false,
      compositeNote: 'Canonical composite AHI remains strictly null.',
      guardRules: ['AHL03: Zero planetary dignity/combustion/Shadbala applied to Ascendant'],
    },
    dependabilityAndCaveats: {
      issuesTriggered: q03.focusedConsumption.importantConflicts,
      sensitivityNotes: ['Cusp/Sign boundary sensitivity tested under ±birth-time scenarios'],
      oarRefs: ['OAR-05'],
    },
    crossLinks: [
      { label: 'Ascendant Foundation', pillar: 'Ascendant', view: 'ascendant', entityRef: 'ascendant:Ascendant' },
      { label: 'House 1 Structural Profile', pillar: 'Houses', view: 'houses', entityRef: 'house:1' },
    ],
  };

  // 4. Twelve Houses
  for (let h = 1; h <= 12; h++) {
    const entityRef = `house:${h}`;
    const k08House = k08?.houseDeliverabilityProfiles[h];
    index[entityRef] = {
      entityRef,
      target: {
        id: String(h),
        label: `House ${h}${k08House?.wholeSignName ? ` (${k08House.wholeSignName})` : ''}`,
        entityType: 'House Architecture & Deliverability',
        subtitle: `Bhavesha: ${k08House?.bhaveshaSubject ?? 'Unknown'} · Status: ${k08House?.deliverabilityStatus ?? 'indeterminate'}`,
      },
      epistemic: wrapWithEpistemicEnvelope(
        { isMultidimensionalVector: true, hasMethodologicalCaveat: true },
        { conventionTags: ['whole_sign_sripati_kp_separated'] }
      ),
      metricDefinition: {
        summary: 'Integrates Bhavabala (canonical strength), Sarvashtakavarga (SAV), Bhavesha condition, occupants across Whole-Sign / Sripati / KP, and K08 deliverability channels.',
        measurementState: k08House?.dimensions.bhavabalaVirupas != null ? 'measured' : 'provisional',
        trustCeiling: 'usable',
        conventionBindings: ['Bhavabala computed via Local V2 Canonical Strength'],
      },
      evidenceObservations: lookupEvidence(k08House?.sourceEvidenceIds ?? []),
      supportingVsConstraining: {
        supporting: (k08House?.supportingChannels ?? []).map((s) => ({ label: 'Support', detail: s })),
        constraining: (k08House?.constrainingChannels ?? []).map((c) => ({ label: 'Constraint', detail: c })),
      },
      modificationTrail: [],
      mathematicalScaleRules: {
        scaleRange: 'Multi-axis House Vector + Virupas / SAV Bindus',
        compositeAuthorized: false,
        compositeNote: 'Canonical House Strength / Vulnerability scalar composites remain strictly null.',
        guardRules: ['Whole-Sign, Sripati, and KP Placidus never merged into a single hybrid placement'],
      },
      dependabilityAndCaveats: {
        issuesTriggered: k08House?.residualConstraints ?? [],
        sensitivityNotes: [
          `Sripati shifted occupants: ${(k08House?.framesPreserved.sripatiShiftedOccupants ?? []).join(', ') || 'None'}`,
        ],
        oarRefs: ['OAR-08', 'OAR-09'],
      },
      crossLinks: [
        { label: 'Houses Workbench', pillar: 'Houses', view: 'houses', entityRef },
        ...(k08House?.bhaveshaSubject
          ? [
              {
                label: `Bhavesha (${k08House.bhaveshaSubject})`,
                pillar: 'Planets',
                view: 'planets',
                entityRef: `planet:${k08House.bhaveshaSubject}`,
              },
            ]
          : []),
      ],
    };
  }

  // 5. Configurations (Yogas & Doshas)
  for (const cfg of q05q06?.expandedForensic.configurations ?? []) {
    const entityRef = `config:${cfg.configurationId}`;
    const cfgTrust = cfg.dependability.overallDependabilityCeiling;
    const cfgAffectedByProvisional = cfg.dependability.provisionalEvidenceIds.length > 0;
    index[entityRef] = {
      entityRef,
      target: {
        id: cfg.configurationId,
        label: cfg.name,
        entityType: cfg.polarClass === 'yoga' ? 'Yoga Configuration (YSI)' : 'Dosha Configuration (DSI)',
        subtitle: `${cfg.qualificationState.replace(/_/g, ' ')} · ${cfg.chartFrame}`,
      },
      epistemic: wrapWithEpistemicEnvelope(
        {
          isMultidimensionalVector: true,
          trustCeiling: cfgTrust,
          hasMethodologicalCaveat: cfgAffectedByProvisional,
        },
        {
          conventionTags: [`polarity:${cfg.polarClass}`, `purity:${cfg.purityClass}`],
          caveats: cfg.limitations,
        }
      ),
      metricDefinition: {
        summary:
          cfg.polarClass === 'yoga'
            ? '7D Yoga Strength Intelligence (formation purity, potency, participant health, dependency, structural significance, reinforcement, residual constraints).'
            : '7D Dosha Strength Intelligence (mechanism severity, original baseline, structural exposure, mitigation/cancellation vs independent compensation, residual severity).',
        measurementState: cfg.qualificationState === 'qualified' ? 'measured' : 'provisional',
        trustCeiling: cfgTrust,
        conventionBindings: [`Rule: ${cfg.ruleId}`],
      },
      evidenceObservations: lookupEvidence(cfg.supportingEvidenceIds),
      supportingVsConstraining: {
        supporting: cfg.participants
          .filter((p) => p.primaryRole === 'mandatory' || p.roles.includes('mandatory'))
          .map((p) => ({ label: `Mandatory: ${p.entityId}`, detail: p.roles.join(', ') })),
        constraining: cfg.contradictoryEvidenceIds.map((id) => ({
          label: 'Contradictory / Limiting Evidence',
          detail: id,
        })),
      },
      modificationTrail: [],
      mathematicalScaleRules: {
        scaleRange: '7D Vector (YS-D01..D07 / DS-D01..D07)',
        compositeAuthorized: false,
        compositeNote: 'Canonical YSI/DSI scalars remain null; Yogas and Doshas never cancel by subtraction.',
        guardRules: ['Three-valued formation gate (true / false / indeterminate)'],
      },
      dependabilityAndCaveats: {
        issuesTriggered: cfg.limitations,
        sensitivityNotes: [],
        oarRefs: ['OAR-06', 'OAR-07'],
      },
      crossLinks: [{ label: 'Yogas & Doshas', pillar: 'Yogas & Doshas', view: 'yogas_doshas', entityRef }],
    };
  }

  // 6. Nine Life Domains
  for (const domainId of K08_DOMAIN_IDS) {
    const entityRef = `domain:${domainId}`;
    const dom = k08?.domainDeliverability[domainId];
    index[entityRef] = {
      entityRef,
      target: {
        id: domainId,
        label: formatDomainName(domainId),
        entityType: 'Life Domain Deliverability',
        subtitle: `Natal Status: ${dom?.functionalDeliverabilitySummary ?? 'indeterminate'}`,
      },
      epistemic: wrapWithEpistemicEnvelope(
        { isMultidimensionalVector: true, hasMethodologicalCaveat: true },
        { conventionTags: ['dual_channel_ds_dc'] }
      ),
      metricDefinition: {
        summary: 'Proposition-level life-domain deliverability separating independent Support (D_S) and Constraint (D_C) channels across primary houses, karakas, and Vargas.',
        measurementState: 'measured',
        trustCeiling: 'usable',
        conventionBindings: ['K08-L05: Dual competing orientation preserved'],
      },
      evidenceObservations: [],
      supportingVsConstraining: {
        supporting: (dom?.supportingArchitectureRefs ?? []).map((r) => ({ label: 'Supporting Pathway', detail: r })),
        constraining: (dom?.constrainingArchitectureRefs ?? []).map((r) => ({ label: 'Constraining Pathway', detail: r })),
      },
      modificationTrail: [],
      mathematicalScaleRules: {
        scaleRange: 'Dual Channel D = (D_S, D_C)',
        compositeAuthorized: false,
        compositeNote: 'Support and constraint channels are never subtracted into a single life-domain score.',
        guardRules: ['K09 temporal activation cannot manufacture outcomes contradicted by natal absence'],
      },
      dependabilityAndCaveats: {
        issuesTriggered: dom?.criticalDependencyRefs ?? [],
        sensitivityNotes: [dom?.structuralResilienceNote ?? ''],
        oarRefs: ['OAR-10'],
      },
      crossLinks: [
        { label: 'Life Domains', pillar: 'Domains', view: 'domains', entityRef },
        { label: 'Timing & Windows', pillar: 'Temporal', view: 'temporal', entityRef },
      ],
    };
  }

  return index;
}

export function resolveLineageEntity(
  index: Record<string, LineageInspectionPayload>,
  entityRef: string,
  options?: { laboratoryActive?: boolean }
): LineageInspectionPayload | null {
  const item = index[entityRef];
  if (!item) return null;
  if (options?.laboratoryActive) {
    return item;
  }
  return {
    ...item,
    dependabilityAndCaveats: {
      ...item.dependabilityAndCaveats,
      oarRefs: [],
    },
  };
}
