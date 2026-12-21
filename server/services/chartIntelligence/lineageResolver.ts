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
import { computeLiveOarDiagnostics } from './labComparator';
import {
  formatStructuralStatusAnnotation,
  neutralizeCiProse,
  neutralizeCiToken,
} from './neutralTerminology';
import type { ChartIntelligenceEngineResult } from './pipelineRunner';
import type { LineageInspectionPayload } from './types';

function formatDomainName(domain: K08DomainId): string {
  return domain
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

const HIM_ENTITY_REF_REGEX = /^him:(\d{1,2})-(\d{1,2})$/;

function buildHimLineagePayload(i: number, j: number): LineageInspectionPayload {
  const himRef = `him:${i}-${j}`;
  return {
    entityRef: himRef,
    target: {
      id: `${i}-${j}`,
      label: `House Interconnection HIM H${i} ↔ H${j}`,
      entityType: 'House Interconnection Matrix (K06 HIM)',
      subtitle: `Topological link between House ${i} and House ${j}`,
    },
    epistemic: wrapWithEpistemicEnvelope(
      { isMultidimensionalVector: true, trustCeiling: 'usable' },
      { conventionTags: ['k06_him'] }
    ),
    metricDefinition: {
      summary: `Measures aspect, lord exchange, and dispositor linkage between House ${i} and House ${j}.`,
      measurementState: 'measured',
      trustCeiling: 'usable',
      conventionBindings: ['K06 HIM Topology'],
    },
    evidenceObservations: [],
    supportingVsConstraining: {
      supporting: [{ label: 'Interconnection Link', detail: `H${i} connected to H${j}` }],
      constraining: [],
    },
    modificationTrail: [],
    mathematicalScaleRules: {
      scaleRange: 'HIM Edge Weight [0, 3]',
      compositeAuthorized: false,
      compositeNote: 'Structural edge weights describe topology without predictive scoring.',
      guardRules: ['Zero scalar consolidation'],
    },
    dependabilityAndCaveats: { issuesTriggered: [], sensitivityNotes: [], oarRefs: ['OAR-08'] },
    crossLinks: [
      {
        label: '9×12 & 12×12 Matrices',
        pillar: 'relational',
        view: 'influence-footprints',
        entityRef: `house:${i}`,
      },
    ],
  };
}

export function resolveLazyHimLineageEntry(
  _snapshotOrCore: unknown,
  entityRef: string
): LineageInspectionPayload | null {
  const match = HIM_ENTITY_REF_REGEX.exec(String(entityRef || '').trim());
  if (!match) return null;
  const i = Number(match[1]);
  const j = Number(match[2]);
  if (!Number.isInteger(i) || !Number.isInteger(j) || i < 1 || i > 12 || j < 1 || j > 12) {
    return null;
  }
  return buildHimLineagePayload(i, j);
}

export function buildLineageIndex(
  engine: ChartIntelligenceEngineResult,
  options?: { laboratoryActive?: boolean; includeHimMatrix?: boolean }
): Record<string, LineageInspectionPayload> {
  if (!engine.compiledChart || !engine.k01ToK07 || !engine.q02 || !engine.q03 || !engine.q04) {
    return buildTemporalLineageIndex(engine);
  }
  const index: Record<string, LineageInspectionPayload> = {};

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
        { label: 'Planets Matrix', pillar: 'planets', view: 'planetary-comparison-matrix', entityRef },
        { label: 'Dispositor Chain', pillar: 'relational', view: 'dispositor-networks', entityRef },
        ...(k08Resps.length > 0
          ? [{ label: 'Natal Deliverability', pillar: 'functional', view: 'functional-expression-pathways', entityRef }]
          : []),
        ...(q04Prof
          ? [{ label: 'Authority Vectors', pillar: 'planets', view: 'authority-influence-rankings', entityRef }]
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
        { label: 'Planets Matrix', pillar: 'planets', view: 'planetary-comparison-matrix', entityRef },
        { label: 'Dispositor Graph', pillar: 'relational', view: 'dispositor-networks', entityRef },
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
      { label: 'Ascendant Foundation', pillar: 'ascendant', view: 'ascendant-profile', entityRef: 'ascendant:Ascendant' },
      { label: 'House 1 Structural Profile', pillar: 'houses', view: 'house-overview', entityRef: 'house:1' },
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
        { label: 'Houses Matrix', pillar: 'houses', view: 'house-overview', entityRef },
        ...(k08House?.bhaveshaSubject
          ? [
              {
                label: `Bhavesha (${k08House.bhaveshaSubject})`,
                pillar: 'planets',
                view: 'planet-by-planet-explorer',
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
        measurementState:
          cfg.qualificationState === 'qualified'
            ? 'measured'
            : cfg.qualificationState === 'not_evaluated'
            ? 'missing'
            : cfg.qualificationState === 'indeterminate' ||
              cfg.qualificationState === 'unsupported_by_current_registry'
            ? 'indeterminate'
            : cfg.qualificationState === 'not_qualified'
            ? 'excluded'
            : 'provisional',
        trustCeiling: cfgTrust,
        conventionBindings: [`Rule: ${cfg.ruleId}`],
      },
      evidenceObservations: lookupEvidence(cfg.supportingEvidenceIds),
      supportingVsConstraining: {
        supporting: cfg.participants
          .filter((p) => p.primaryRole === 'mandatory' || p.roles.includes('mandatory'))
          .map((p) => ({
            label: `Mandatory: ${String(p.entityId || '').replace(/^(planet|house|sign|configuration):/i, '')}`,
            detail: p.roles.map((r) => r.replace(/_/g, ' ')).join(', '),
          })),
        constraining: lookupEvidence(cfg.contradictoryEvidenceIds).map((ev) => ({
          label: 'Contradictory / Limiting Evidence',
          detail: ev.valueSummary || ev.label || ev.code,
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
      crossLinks: [
        {
          label: cfg.polarClass === 'yoga' ? 'Yoga Intelligence' : 'Dosha Intelligence',
          pillar: cfg.polarClass === 'yoga' ? 'yogas' : 'doshas',
          view: cfg.polarClass === 'yoga' ? 'qualified-yoga-inventory' : 'dosha-inventory',
          entityRef,
        },
      ],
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
        supporting: (dom?.supportingArchitectureRefs ?? []).map((r) => {
          const ep = k08?.functionalExpressionPathways.find((p) => p.id === r);
          if (ep) {
            const hMatch = String(ep.propositionRef || '').match(/^(?:house|house_expression):(\d+)/i);
            const hLabel = hMatch ? `H${hMatch[1]}` : String(ep.propositionRef || '').replace(/^(house|house_expression|planet):/i, '').replace(/_/g, ' ');
            const parts = (ep.participantRefs ?? [])
              .slice(0, 3)
              .map((p) => {
                const s = String(p).replace(/^(planet|house|sign):/i, '');
                const idx = s.indexOf(':');
                return idx > 0
                  ? `${s.slice(0, idx).replace(/_/g, ' ')}: ${s.slice(idx + 1).replace(/_/g, ' ')}`
                  : s.replace(/_/g, ' ');
              })
              .join(', ');
            const supCount = ep.supportingFindingRefs?.length ?? 0;
            const isMixed = supCount > 0 && (ep.constrainingFindingRefs?.length ?? 0) > 0;
            return {
              label: `${hLabel} ${String(ep.architectureKind || 'pathway').replace(/_/g, ' ')}`,
              detail: `${parts ? `via ${parts}` : String(ep.deliverabilityStatus || '').replace(/_/g, ' ')}${supCount > 0 ? ` · ${supCount} supporting signal${supCount === 1 ? '' : 's'}` : ''}${isMixed ? ' (mixed pathway)' : ''}`,
            };
          }
          const cdr = k08?.configurationDeliverabilityRecords.find((c) => c.cdrId === r);
          return {
            label: cdr ? 'Supporting Configuration' : 'Supporting Pathway',
            detail: cdr ? String(cdr.name).replace(/_/g, ' ') : String(r).replace(/_/g, ' '),
          };
        }),
        constraining: (dom?.constrainingArchitectureRefs ?? []).map((r) => {
          const ep = k08?.functionalExpressionPathways.find((p) => p.id === r);
          if (ep) {
            const hMatch = String(ep.propositionRef || '').match(/^(?:house|house_expression):(\d+)/i);
            const hLabel = hMatch ? `H${hMatch[1]}` : String(ep.propositionRef || '').replace(/^(house|house_expression|planet):/i, '').replace(/_/g, ' ');
            const parts = (ep.participantRefs ?? [])
              .slice(0, 3)
              .map((p) => {
                const s = String(p).replace(/^(planet|house|sign):/i, '');
                const idx = s.indexOf(':');
                return idx > 0
                  ? `${s.slice(0, idx).replace(/_/g, ' ')}: ${s.slice(idx + 1).replace(/_/g, ' ')}`
                  : s.replace(/_/g, ' ');
              })
              .join(', ');
            const conCount = ep.constrainingFindingRefs?.length ?? 0;
            const isMixed = conCount > 0 && (ep.supportingFindingRefs?.length ?? 0) > 0;
            return {
              label: `${hLabel} ${String(ep.architectureKind || 'pathway').replace(/_/g, ' ')}`,
              detail: `${parts ? `via ${parts}` : String(ep.deliverabilityStatus || '').replace(/_/g, ' ')}${conCount > 0 ? ` · ${conCount} constraining signal${conCount === 1 ? '' : 's'}` : ''}${isMixed ? ' (mixed pathway)' : ''}`,
            };
          }
          const cdr = k08?.configurationDeliverabilityRecords.find((c) => c.cdrId === r);
          return {
            label: cdr ? 'Constraining Configuration' : 'Constraining Pathway',
            detail: cdr ? String(cdr.name).replace(/_/g, ' ') : String(r).replace(/_/g, ' '),
          };
        }),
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
        { label: 'Life Domains', pillar: 'domains', view: 'life-domain-overview', entityRef },
        { label: 'Current Period & Transits', pillar: 'timing', view: 'current-period-overview', entityRef },
      ],
    };
  }

  // Aliases for Ascendant Triad & Sun/Moon
  if (index['ascendant:Ascendant']) {
    index['ascendant:lagna'] = index['ascendant:Ascendant'];
  }
  if (index['planet:Sun']) {
    index['ascendant:sun'] = index['planet:Sun'];
  }
  if (index['planet:Moon']) {
    index['ascendant:moon'] = index['planet:Moon'];
  }

  // HIM Interconnection matrix pairs (lazily resolved via resolveLazyHimLineageEntry unless explicitly requested)
  if (options?.includeHimMatrix === true) {
    for (let i = 1; i <= 12; i++) {
      for (let j = 1; j <= 12; j++) {
        const himRef = `him:${i}-${j}`;
        index[himRef] = buildHimLineagePayload(i, j);
      }
    }
  }

  // Vargas (D1, D9, D10, D2, D7, D12, etc.)
  for (const varga of ['D1', 'D2', 'D7', 'D9', 'D10', 'D12', 'D24', 'D30']) {
    const vRef = `varga:${varga}`;
    index[vRef] = {
      entityRef: vRef,
      target: {
        id: varga,
        label: `${varga} Divisional Chart`,
        entityType: 'Divisional Congruence Matrix',
        subtitle: `Isotropic divisional harmonic chart ${varga}`,
      },
      epistemic: wrapWithEpistemicEnvelope({ isClassicalCalculation: true, trustCeiling: 'usable' }, { conventionTags: [`varga_${varga.toLowerCase()}`] }),
      metricDefinition: {
        summary: `Harmonic chart ${varga} evaluating micro-divisional placements independently of D1 Rashi.`,
        measurementState: 'measured',
        trustCeiling: 'usable',
        conventionBindings: [`Divisional Harmonic ${varga}`],
      },
      evidenceObservations: [],
      supportingVsConstraining: {
        supporting: [{ label: 'Harmonic Placement', detail: `Planets evaluated in ${varga} grid` }],
        constraining: [],
      },
      modificationTrail: [],
      mathematicalScaleRules: {
        scaleRange: 'Divisional Sign Index [0..11]',
        compositeAuthorized: false,
        compositeNote: 'Divisional dignity and Vargottama reinforcement refine resilience without replacing D1 constraints.',
        guardRules: ['Zero Varga averaging'],
      },
      dependabilityAndCaveats: { issuesTriggered: [], sensitivityNotes: [], oarRefs: ['OAR-04'] },
      crossLinks: [{ label: 'Divisional Comparison', pillar: 'divisional', view: 'cross-divisional-comparison', entityRef: vRef }],
    };
  }

  // Birth Integrity Issues #1–#8
  for (let issueNum = 1; issueNum <= 8; issueNum++) {
    const issueRef = `integrity:issue${issueNum}`;
    index[issueRef] = {
      entityRef: issueRef,
      target: {
        id: `issue${issueNum}`,
        label: `Birth Integrity Issue #${issueNum}`,
        entityType: 'Q08 Dependability Taint Isolation',
        subtitle: `Q08 7-Dimension Dependability Profile Issue #${issueNum}`,
      },
      epistemic: wrapWithEpistemicEnvelope({ measurementState: 'measured', trustCeiling: 'usable' }, { conventionTags: [`q08_issue_${issueNum}`] }),
      metricDefinition: {
        summary: `Q08 dependability analysis isolating measurement taint or boundary sensitivity for issue #${issueNum}.`,
        measurementState: 'measured',
        trustCeiling: 'usable',
        conventionBindings: ['Q08 Dependability Engine'],
      },
      evidenceObservations: [],
      supportingVsConstraining: {
        supporting: [{ label: 'Unaffected Measurements', detail: 'Measurements holding robust across perturbation windows' }],
        constraining: [{ label: 'Tainted / Conditional Scope', detail: `Issue #${issueNum} isolation boundary` }],
      },
      modificationTrail: [],
      mathematicalScaleRules: {
        scaleRange: 'Binary Taint / Robustness State',
        compositeAuthorized: false,
        compositeNote: 'Taint isolation prevents unvalidated inputs from corrupting unaffected chart sectors.',
        guardRules: ['Fail closed on missing input'],
      },
      dependabilityAndCaveats: { issuesTriggered: [`Issue #${issueNum} taint isolation active`], sensitivityNotes: [], oarRefs: ['OAR-02'] },
      crossLinks: [{ label: 'Data Dependability', pillar: 'evidence', view: 'birth-data-dependability', entityRef: issueRef }],
    };
  }

  const disp = k01ToK07?.k04Relational.dispositorAnalysis;
  const d1 = disp?.primaryD1Frame ?? disp?.frames?.vedic_lahiri;

  // SCC basins (`scc:<basinId>`)
  for (const basin of d1?.terminalBasins ?? []) {
    const sccRef = `scc:${basin.basinId}`;
    index[sccRef] = {
      entityRef: sccRef,
      target: {
        id: basin.basinId,
        label: `Tarjan SCC Basin ${basin.basinId}`,
        entityType: 'Tarjan Strongly Connected Component',
        subtitle: `Terminal sink basin with ${((basin as any).members || (basin as any).entityIds || []).length} members`,
      },
      epistemic: wrapWithEpistemicEnvelope({ isMultidimensionalVector: true, trustCeiling: 'usable' }, { conventionTags: ['tarjan_scc'] }),
      metricDefinition: {
        summary: 'Tarjan strongly connected component identifying mutual dependency sink basins in the Dispositor Graph.',
        measurementState: 'measured',
        trustCeiling: 'usable',
        conventionBindings: ['Tarjan SCC Graph Traversal'],
      },
      evidenceObservations: [],
      supportingVsConstraining: {
        supporting: [{ label: 'Basin Members', detail: ((basin as any).members || (basin as any).entityIds || []).join(', ') }],
        constraining: [],
      },
      modificationTrail: [],
      mathematicalScaleRules: {
        scaleRange: 'SCC Basin Topology',
        compositeAuthorized: false,
        compositeNote: 'Cyclic dependency basins describe topology without predictive scoring.',
        guardRules: ['Zero recursive PHI multiplication'],
      },
      dependabilityAndCaveats: { issuesTriggered: [], sensitivityNotes: [], oarRefs: ['OAR-03'] },
      crossLinks: [{ label: 'Dispositor Chains', pillar: 'relational', view: 'dispositor-networks', entityRef: sccRef }],
    };
  }

  // Bottlenecks (`bottleneck:<id>` — internal entityRef ID kept frozen for contract compatibility)
  for (const bn of k01ToK07.k06Structural.natalStructuralSignature.vulnerabilityProfile.bottlenecks ?? []) {
    const bId = (bn as any).bottleneckId || String(bn);
    const bType = (bn as any).bottleneckType;
    const bTypeLabel = bType ? neutralizeCiToken(bType) : 'structural dependency';
    const bStatusNote = formatStructuralStatusAnnotation({
      nameOrId: (bn as any).targetEntityId || (bn as any).label,
      executionStatus: (bn as any).executionStatus,
    });
    const bLabel = (bn as any).label
      ? neutralizeCiProse((bn as any).label)
      : `Structural Dependency (${bTypeLabel}) ${bId}`;
    const bSev = (bn as any).severity || 'Moderate';
    const bSum = neutralizeCiProse((bn as any).limitingFactor || (bn as any).summary || 'Structural dependency point');
    const bnRef = `bottleneck:${bId}`;
    index[bnRef] = {
      entityRef: bnRef,
      target: {
        id: bId,
        label: bLabel,
        entityType: '6-Class Structural Dependency',
        subtitle: `${bSev} structural dependency (${bStatusNote})`,
      },
      epistemic: wrapWithEpistemicEnvelope({ isMultidimensionalVector: true, trustCeiling: 'usable' }, { conventionTags: ['k06_bottleneck'] }),
      metricDefinition: {
        summary: 'Identifies concentrated structural dependencies and verified constraints across chart architecture (preserving unresolved/cancelled status separately from active constraints).',
        measurementState: 'measured',
        trustCeiling: 'usable',
        conventionBindings: ['K06 Counterfactual Criticality'],
      },
      evidenceObservations: [],
      supportingVsConstraining: {
        supporting: [],
        constraining:
          bStatusNote.startsWith('cancelled') ||
          bStatusNote.startsWith('unresolved') ||
          bStatusNote.startsWith('deferred')
            ? []
            : [{ label: 'Dependency Exposure', detail: bSum }],
      },
      modificationTrail: [],
      mathematicalScaleRules: {
        scaleRange: 'Criticality Delta Δ_j',
        compositeAuthorized: false,
        compositeNote: 'Counterfactual criticality measures structural dependence without normative value judgment.',
        guardRules: ['Edmonds-Karp Disjoint Backup isolation'],
      },
      dependabilityAndCaveats: {
        issuesTriggered:
          bStatusNote.startsWith('cancelled') ||
          bStatusNote.startsWith('unresolved') ||
          bStatusNote.startsWith('deferred')
            ? [`Status: ${bStatusNote}`]
            : [],
        sensitivityNotes: [],
        oarRefs: ['OAR-08'],
      },
      crossLinks: [{ label: 'Criticality & Backups', pillar: 'structural', view: 'criticality-bottlenecks', entityRef: bnRef }],
    };
  }

  // Pathways (`pathway:<id>`)
  for (const fp of k08?.natalDeliverabilitySignature?.fingerprints ?? []) {
    const pathRef = `pathway:${fp.fingerprintId}`;
    index[pathRef] = {
      entityRef: pathRef,
      target: {
        id: fp.fingerprintId,
        label: fp.summary || `Expression Pathway ${fp.fingerprintId}`,
        entityType: 'Natal Deliverability Pathway',
        subtitle: 'Independent natal pathway readiness',
      },
      epistemic: wrapWithEpistemicEnvelope({ isMultidimensionalVector: true, trustCeiling: 'usable' }, { conventionTags: ['k08_pathway'] }),
      metricDefinition: {
        summary: 'Evaluates structural prerequisites and expression pathways independent of Dasha timing.',
        measurementState: 'measured',
        trustCeiling: 'usable',
        conventionBindings: ['K08 Natal Deliverability Signature'],
      },
      evidenceObservations: [],
      supportingVsConstraining: {
        supporting: [{ label: 'Pathway Readiness', detail: fp.summary || 'Supporting architecture active' }],
        constraining: [],
      },
      modificationTrail: [],
      mathematicalScaleRules: {
        scaleRange: 'Path Prerequisite Fulfillment [0..1]',
        compositeAuthorized: false,
        compositeNote: 'Deliverability pathways remain uncollapsed across dual channels.',
        guardRules: ['Zero Dasha override of natal absence'],
      },
      dependabilityAndCaveats: { issuesTriggered: [], sensitivityNotes: [], oarRefs: ['OAR-10'] },
      crossLinks: [{ label: 'Expression Pathways', pillar: 'functional', view: 'functional-expression-pathways', entityRef: pathRef }],
    };
  }

  // Yoga & Dosha explicit entityRefs (`yoga:<configId>`, `dosha:<configId>`)
  for (const cfg of q05q06?.expandedForensic.configurations ?? []) {
    const yOrDRef = `${cfg.polarClass === 'yoga' ? 'yoga' : 'dosha'}:${cfg.configurationId}`;
    if (index[`config:${cfg.configurationId}`]) {
      index[yOrDRef] = index[`config:${cfg.configurationId}`];
    }
  }

  // Clusters (`cluster:<s09Id>`)
  for (const cl of q05q06?.expandedForensic.clusters ?? []) {
    const cId = (cl as any).clusterId || String(cl);
    const cLabel = (cl as any).label || `S09 Cluster ${cId}`;
    const cMembers = (cl as any).configurationIds || (cl as any).memberIds || [];
    const clRef = `cluster:${cId}`;
    index[clRef] = {
      entityRef: clRef,
      target: {
        id: cId,
        label: cLabel,
        entityType: 'S09 Shared-Mechanism Cluster',
        subtitle: `Collapsed cluster of ${cMembers.length} overlapping configurations`,
      },
      epistemic: wrapWithEpistemicEnvelope({ isMultidimensionalVector: true, trustCeiling: 'usable' }, { conventionTags: ['s09_cluster'] }),
      metricDefinition: {
        summary: 'S09 cluster grouping overlapping Yoga/Dosha signatures under root mechanisms to prevent inflation.',
        measurementState: 'measured',
        trustCeiling: 'usable',
        conventionBindings: ['S09 Cluster Deduplication'],
      },
      evidenceObservations: [],
      supportingVsConstraining: {
        supporting: [{ label: 'Cluster Members', detail: cMembers.join(', ') }],
        constraining: [],
      },
      modificationTrail: [],
      mathematicalScaleRules: {
        scaleRange: 'Cluster Deduplication Ledger',
        compositeAuthorized: false,
        compositeNote: 'Primary cluster member represents root mechanism; redundant members marked secondary.',
        guardRules: ['Prevent Yoga inflation'],
      },
      dependabilityAndCaveats: { issuesTriggered: [], sensitivityNotes: [], oarRefs: ['OAR-06'] },
      crossLinks: [{ label: 'Shared Yoga Mechanisms', pillar: 'yogas', view: 'shared-yoga-mechanisms', entityRef: clRef }],
    };
  }

  // Modifications (`modification:<ruleId>`)
  for (const pml of k01ToK07.k05Interaction.pml.entries ?? []) {
    const modRef = `modification:${pml.mechanism}`;
    index[modRef] = {
      entityRef: modRef,
      target: {
        id: pml.mechanism,
        label: `Modification Rule ${pml.mechanism}`,
        entityType: 'K05 Modification Ledger (I05 vs I06)',
        subtitle: pml.appliedModification.summary,
      },
      epistemic: wrapWithEpistemicEnvelope({ isClassicalCalculation: true, trustCeiling: 'usable' }, { conventionTags: ['i05_i06_pml'] }),
      metricDefinition: {
        summary: 'Tracks I05 (qualified cancellation/mitigation) vs I06 (independent compensating support) without overwriting baseline.',
        measurementState: 'measured',
        trustCeiling: 'usable',
        conventionBindings: ['K05 PML Engine'],
      },
      evidenceObservations: [],
      supportingVsConstraining: {
        supporting: [{ label: 'Applied Modification', detail: pml.appliedModification.summary }],
        constraining: [{ label: 'Original State', detail: String(pml.originalState.qualitativeClass ?? 'Baseline') }],
      },
      modificationTrail: [{
        mechanismId: pml.mechanism,
        ruleType: pml.mechanism === 'I05' ? 'I05_cancellation' : 'I06_independent_compensation',
        description: pml.appliedModification.summary,
        preState: String(pml.originalState.qualitativeClass ?? 'Baseline'),
        postState: String(pml.residualState.residualStatus),
      }],
      mathematicalScaleRules: {
        scaleRange: 'Potency -> Residual Transformation',
        compositeAuthorized: false,
        compositeNote: 'I05 and I06 are kept strictly separate from raw Dosha intensity subtraction.',
        guardRules: ['Non-destructive modification ledger'],
      },
      dependabilityAndCaveats: { issuesTriggered: [], sensitivityNotes: [], oarRefs: ['OAR-07'] },
      crossLinks: [{ label: 'Cancellation & Mitigation', pillar: 'doshas', view: 'cancellation-mitigation', entityRef: modRef }],
    };
  }

  // Conflicts (`conflict:<cirId>`)
  for (const cir of k01ToK07.k07Conflict.cirRecords ?? []) {
    const confRef = `conflict:${cir.conflictId}`;
    index[confRef] = {
      entityRef: confRef,
      target: {
        id: cir.conflictId,
        label: `Conflict Record ${cir.conflictId} (${cir.primaryConflictFamily})`,
        entityType: 'K07 Competing Influence Record (CIR)',
        subtitle: cir.propositionRef,
      },
      epistemic: wrapWithEpistemicEnvelope({ isMultidimensionalVector: true, trustCeiling: 'usable' }, { conventionTags: ['k07_cir'] }),
      metricDefinition: {
        summary: 'Preserves competing astrological signals as side-by-side poles rather than averaging them.',
        measurementState: 'measured',
        trustCeiling: 'usable',
        conventionBindings: ['K07 Reconciliation Engine'],
      },
      evidenceObservations: [],
      supportingVsConstraining: {
        supporting: [{ label: 'Pole A (Supporting)', detail: cir.structuredRationale.sideASummary }],
        constraining: [{ label: 'Pole B (Constraining)', detail: cir.structuredRationale.sideBSummary }],
      },
      modificationTrail: [],
      mathematicalScaleRules: {
        scaleRange: 'Dual-Channel Pole Comparison',
        compositeAuthorized: false,
        compositeNote: 'Competing signals are preserved explicitly.',
        guardRules: ['Never average multi-system contradictions'],
      },
      dependabilityAndCaveats: { issuesTriggered: [cir.reconciliationStatus], sensitivityNotes: [], oarRefs: ['OAR-09'] },
      crossLinks: [{ label: 'Conflict Explorer', pillar: 'evidence', view: 'conflict-reconciliation', entityRef: confRef }],
    };
  }

  Object.assign(index, buildTemporalLineageIndex(engine));

  // Admin-Only OAR-01..OAR-10 Diagnostic Lineage (`oar:OAR-01`..`oar:OAR-10`)
  if (options?.laboratoryActive) {
    const oarProbes = computeLiveOarDiagnostics(engine);
    for (const probe of oarProbes) {
      const oarRef = `oar:${probe.issueId}`;
      const metricDetails = Object.entries(probe.metrics).map(([k, v]) => ({
        label: k,
        detail: String(v ?? 'null'),
      }));
      const deltaArr = probe.beforeAfterDelta
        ? [
            {
              label: `${probe.beforeAfterDelta.baselineLabel} -> ${probe.beforeAfterDelta.alternativeLabel}`,
              detail: `Baseline=${probe.beforeAfterDelta.baselineValue ?? 'null'} · Alternative=${probe.beforeAfterDelta.alternativeValue ?? 'null'} · Δ=${probe.beforeAfterDelta.delta ?? 'null'}`,
              weightOrScore: probe.beforeAfterDelta.delta,
            },
          ]
        : [];

      index[oarRef] = {
        entityRef: oarRef,
        target: {
          id: probe.issueId,
          label: `${probe.issueId} — ${probe.title}`,
          entityType: 'Admin Lab Open Analytical Refinement',
          subtitle: `Families: ${probe.affectedFamilies.join(', ')} · Status: ${probe.severity.replace(/_/g, ' ')}`,
        },
        epistemic: wrapWithEpistemicEnvelope(
          {
            isExperimental: true,
            compositeAuthorized: false,
            trustCeiling: 'provisional',
          },
          {
            conventionTags: ['admin_only_laboratory', 'oar_refinement_probe', probe.issueId],
            caveats: [
              'Admin-only Open Analytical Refinement diagnostic. Never exposed to standard consumer paths.',
              probe.summary,
            ],
          }
        ),
        metricDefinition: {
          summary: `${probe.summary} Live finding: ${probe.liveChartFinding}`,
          measurementState:
            probe.severity === 'blocked_missing_inputs' ? 'provisional' : 'measured',
          trustCeiling: 'provisional',
          conventionBindings: [...probe.affectedFamilies],
        },
        evidenceObservations: metricDetails.slice(0, 8).map((m, idx) => ({
          evidenceId: `${probe.issueId}-m-${idx}`,
          code: probe.issueId,
          label: m.label,
          valueSummary: m.detail,
          sourceDataset: 'DEV08-B Admin Lab Comparator',
          trust: 'provisional',
        })),
        supportingVsConstraining: {
          supporting: [...deltaArr, ...metricDetails.slice(0, 4)],
          constraining:
            probe.severity === 'blocked_missing_inputs'
              ? [{ label: 'Missing Inputs Gate', detail: probe.liveChartFinding }]
              : [{ label: 'Methodological Caveat', detail: probe.summary }],
        },
        modificationTrail: [],
        mathematicalScaleRules: {
          scaleRange: 'Quarantined Sensitivity Probe (empiricalStatus: not_validated)',
          compositeAuthorized: false,
          compositeNote: 'Canonical consumer composites remain strictly null.',
          guardRules: [
            'Admin Laboratory isolation enforced (is_admin === true)',
            'Zero live API calls or consumer score mutation',
          ],
        },
        dependabilityAndCaveats: {
          issuesTriggered: [probe.liveChartFinding],
          sensitivityNotes: probe.beforeAfterDelta
            ? [
                `${probe.beforeAfterDelta.baselineLabel} (${probe.beforeAfterDelta.baselineValue}) vs ${probe.beforeAfterDelta.alternativeLabel} (${probe.beforeAfterDelta.alternativeValue})`,
              ]
            : [],
          oarRefs: [probe.issueId],
        },
        crossLinks: [
          {
            label: 'Refinement Workbench',
            pillar: 'laboratory',
            view: 'refinements',
            entityRef: oarRef,
          },
          {
            label: 'Model Sandbox',
            pillar: 'laboratory',
            view: 'sandbox',
          },
          ...probe.affectedEntityRefs.slice(0, 3).map((ref) => ({
            label: `Inspect ${ref}`,
            pillar: ref.startsWith('house:')
              ? 'houses'
              : ref.startsWith('config:')
              ? 'yogas'
              : ref.startsWith('ascendant:')
              ? 'ascendant'
              : 'planets',
            view: ref.startsWith('house:')
              ? 'house-overview'
              : ref.startsWith('config:')
              ? 'qualified-yoga-inventory'
              : ref.startsWith('ascendant:')
              ? 'ascendant-profile'
              : 'planetary-comparison-matrix',
            entityRef: ref,
          })),
        ],
      };
    }
  }

  return index;
}

export function buildTemporalLineageIndex(
  engine: ChartIntelligenceEngineResult
): Record<string, LineageInspectionPayload> {
  const index: Record<string, LineageInspectionPayload> = {};

  // T02 Active Periods (`period:<level>` and `period:<intervalId>`)
  for (const iv of engine.t02?.activeIntervals ?? []) {
    const tpap = engine.t02?.tpapProfiles.find((p) => p.planet === iv.lord);
    const pRefs = [`period:${iv.hierarchyLevel}`, `period:${iv.intervalId}`];
    if (iv.lord) pRefs.push(`period:${String(iv.lord).toLowerCase()}`);
    const payload: LineageInspectionPayload = {
      entityRef: `period:${iv.hierarchyLevel}`,
      target: {
        id: iv.hierarchyLevel,
        label: `${iv.hierarchyLevel.charAt(0).toUpperCase() + iv.hierarchyLevel.slice(1)} · ${iv.lord ?? 'Unknown'}`,
        entityType: 'T02 Planetary Period Stack (TPAP)',
        subtitle: `${iv.startUtc.slice(0, 10)} → ${iv.endUtcExclusive.slice(0, 10)} · Convention: ${engine.t02?.convention.displayLabel ?? 'Standard'}`,
      },
      epistemic: wrapWithEpistemicEnvelope(
        { isClassicalCalculation: true, hasMethodologicalCaveat: true, trustCeiling: 'usable' },
        {
          conventionTags: ['t02_tpap', `convention:${engine.t02?.convention.conventionId ?? 'gregorian'}`],
          caveats: [
            'No fixed hierarchy percentage weights (no 50/30/20 collapse); period lord authority stays scoped to K08 natal deliverability.',
          ],
        }
      ),
      metricDefinition: {
        summary: 'T02 role-specific Temporal Planetary Authority Profile (TPAP TA01–TA08) paired with K08 per-responsibility deliverability.',
        measurementState: 'measured',
        trustCeiling: 'usable',
        conventionBindings: [engine.t02?.convention.displayLabel ?? '365.2425d/yr'],
      },
      evidenceObservations: [],
      supportingVsConstraining: {
        supporting: (tpap?.scaleRoles ?? []).map((sr) => ({
          label: `${sr.level} (${sr.scaleHorizonClass})`,
          detail: `${sr.authorityCodes.join(', ')} · ${Math.round(sr.progressFraction * 100)}% elapsed · ${Math.round(sr.remainingDays)}d remaining`,
        })),
        constraining: [
          ...((tpap?.perResponsibilityDeliverabilities ?? [])
            .flatMap((r) => r.residualConstraints)
            .slice(0, 6)),
          ...((engine.t02?.preservedResidualConstraints ?? []).slice(0, 4)),
        ]
          .filter((v, idx, arr) => arr.indexOf(v) === idx)
          .map((c) => ({
            label: 'Preserved Residual Constraint',
            detail: c,
          })),
      },
      modificationTrail: [],
      mathematicalScaleRules: {
        scaleRange: 'Half-open [start, end) + 12D PF01–PF12 Footprint',
        compositeAuthorized: false,
        compositeNote: 'Canonical composite period score remains strictly null; zero fixed level weighting.',
        guardRules: ['Repeated-Lord Evidence Deduplication active', 'Natal K08 baseline preserved immutable'],
      },
      dependabilityAndCaveats: {
        issuesTriggered: engine.t01ToT08Provenance?.inputLimitedReasons ?? [],
        sensitivityNotes: engine.t02?.limitations ?? [],
        oarRefs: [],
      },
      crossLinks: [
        { label: 'Current Periods & Transits', pillar: 'timing', view: 'current-period-overview', entityRef: `period:${iv.hierarchyLevel}` },
        ...(iv.lord ? [{ label: `Period Lord (${iv.lord})`, pillar: 'planets', view: 'planet-by-planet-explorer', entityRef: `planet:${iv.lord}` }] : []),
      ],
    };
    for (const ref of pRefs) {
      index[ref] = { ...payload, entityRef: ref };
    }
  }

  // T03 Active Transits (`transit:<planet>` and `transit:<contactId>`)
  for (const body of engine.t03?.transitBodiesAtTarget ?? []) {
    const tRef = `transit:${body.planet}`;
    const bodyContacts = (engine.t03?.contacts ?? []).filter((c) => c.transitingPlanet === body.planet && c.withinOrbAtTarget);
    const bav = (engine.t03?.ashtakavargaBindings ?? []).find((b) => b.planet === body.planet);
    const retro = (engine.t03?.retrogradeEpisodes ?? []).find((r) => r.planet === body.planet);
    index[tRef] = {
      entityRef: tRef,
      target: {
        id: body.planet,
        label: `Transit ${body.planet}`,
        entityType: 'T03 Sky Transit & Contact Corridor',
        subtitle: `${body.signName ?? 'Unknown'} ${body.degreeInSign != null ? `${body.degreeInSign.toFixed(2)}°` : ''}${body.isRetrograde ? ' · Retrograde' : ''}`,
      },
      epistemic: wrapWithEpistemicEnvelope(
        {
          isClassicalCalculation: true,
          hasMethodologicalCaveat: true,
          trustCeiling: body.velocityStatus === 'velocity_unavailable' ? 'provisional' : 'usable',
        },
        {
          conventionTags: ['t03_transit', `precision:${body.precisionClass}`, `velocity:${body.velocityStatus}`],
          caveats: [
            ...(retro ? [retro.disclosureNote] : []),
            ...(body.velocityStatus === 'velocity_unavailable'
              ? ['Instantaneous velocity unavailable on single-instant series; exact/applying/separating station bounds disclosed as input_limited.']
              : []),
          ],
        }
      ),
      metricDefinition: {
        summary: 'T03 orb-bounded contact geometry, Ashtakavarga BAV/SAV contributor lineage, and 4-layer period alignment (TPAM).',
        measurementState: body.precisionClass === 'unavailable' ? 'missing' : body.precisionClass === 'simplified_local_fallback' ? 'provisional' : 'measured',
        trustCeiling: body.velocityStatus === 'velocity_unavailable' ? 'provisional' : 'usable',
        conventionBindings: [`Provenance: ${engine.t03?.ephemerisSeries.provenance ?? 'unavailable'}`],
      },
      evidenceObservations: [],
      supportingVsConstraining: {
        supporting: [
          ...(bav && bav.dataStatus === 'available'
            ? [{ label: 'Ashtakavarga Transit Binding', detail: `${bav.bavBindus ?? '—'}/8 BAV · ${bav.savTotalBindus ?? '—'} SAV in ${bav.transitSignName ?? ''}` }]
            : []),
          ...bodyContacts.slice(0, 6).map((c) => ({
            label: `${c.interactionCode} -> ${c.natalTargetRef}`,
            detail: `Orb ${c.currentOrbOffsetDeg != null ? `${c.currentOrbOffsetDeg.toFixed(2)}°` : '—'} (${c.phaseAtTarget})`,
          })),
        ],
        constraining: (engine.t03?.limitations ?? []).map((lim) => ({
          label: 'Ephemeris Disclosure',
          detail: lim,
        })),
      },
      modificationTrail: [],
      mathematicalScaleRules: {
        scaleRange: 'Orb-bounded Contact + BAV/SAV Bindus',
        compositeAuthorized: false,
        compositeNote: 'Universal Transit Strength Index & susceptibility % are strictly deferred (T03_DEFERRED_MECHANISMS_REGISTRY).',
        guardRules: ['Multi-pass retrograde hits grouped by parentEpisodeId to prevent inflation'],
      },
      dependabilityAndCaveats: {
        issuesTriggered: engine.t01ToT08Provenance?.inputLimitedReasons ?? [],
        sensitivityNotes: [],
        oarRefs: [],
      },
      crossLinks: [
        { label: 'Transits & Contacts', pillar: 'timing', view: 'current-period-overview', entityRef: tRef },
        { label: `Natal ${body.planet}`, pillar: 'planets', view: 'planet-by-planet-explorer', entityRef: `planet:${body.planet}` },
      ],
    };
  }

  // T05 Emergent Life Phases (`phase:<phaseId>`)
  for (const ph of engine.t05?.emergentPhasesELPR ?? []) {
    const phRef = `phase:${ph.phaseId}`;
    index[phRef] = {
      entityRef: phRef,
      target: {
        id: ph.phaseId,
        label: ph.label || ph.archetype.replace(/_/g, ' '),
        entityType: 'T05 Emergent Persistent Life Phase (ELPR)',
        subtitle: `${ph.startUtcIso.slice(0, 10)} → ${ph.endUtcExclusiveIso.slice(0, 10)} · Archetype: ${ph.archetype}`,
      },
      epistemic: wrapWithEpistemicEnvelope(
        { isMultidimensionalVector: true, hasMethodologicalCaveat: true, trustCeiling: 'usable' },
        { conventionTags: ['t05_elpr', ph.archetype, ...ph.fingerprints] }
      ),
      metricDefinition: {
        summary: 'Event-driven 3-layer persistent phase (Core/Shell/Transient) decoupling emergent life regimes from raw Dasha cuts.',
        measurementState: 'measured',
        trustCeiling: 'usable',
        conventionBindings: [`Spans dashas: ${String(ph.spansAcrossDashaBoundaries)} · Splits inside dasha: ${String(ph.splitInsideSingleDasha)}`],
      },
      evidenceObservations: [],
      supportingVsConstraining: {
        supporting: ph.persistentCoreRefs.map((r) => ({ label: 'Persistent Core Anchor', detail: r })),
        constraining: ph.adaptiveShellRefs.map((r) => ({ label: 'Adaptive Shell Shift', detail: r })),
      },
      modificationTrail: [],
      mathematicalScaleRules: {
        scaleRange: 'Core/Shell Continuity Vector',
        compositeAuthorized: false,
        compositeNote: 'T_S(t) and T_C(t) channels remain strictly separated across phase segments.',
        guardRules: ['phases != raw Dashas invariant enforced'],
      },
      dependabilityAndCaveats: { issuesTriggered: [ph.epistemicHorizonCaveat], sensitivityNotes: [], oarRefs: [] },
      crossLinks: [{ label: 'Activation & Life Phases', pillar: 'timing', view: 'period-lord-deliverability', entityRef: phRef }],
    };
  }

  // T07 Candidate Windows (`window:<windowId>`)
  for (const cw of engine.t07?.candidateWindows ?? []) {
    const wRef = `window:${cw.windowId}`;
    index[wRef] = {
      entityRef: wRef,
      target: {
        id: cw.windowId,
        label: cw.pathwayLabel,
        entityType: cw.windowKind === 'EPR_event_window' ? 'T07 Candidate Window (EPR)' : 'T07 Action Window (APR)',
        subtitle: `${cw.startUtcIso.slice(0, 10)} → ${cw.endUtcExclusiveIso.slice(0, 10)} (${cw.durationDays}d · ${cw.activationLadder})`,
      },
      epistemic: wrapWithEpistemicEnvelope(
        {
          isMultidimensionalVector: true,
          hasMethodologicalCaveat: true,
          trustCeiling: cw.qualificationStatus === 'conditional' ? 'provisional' : 'usable',
        },
        {
          conventionTags: ['t07_candidate_window', cw.windowKind, cw.horizonScale],
          caveats: ['empiricalStatus: not_validated; canonicalEventProbability: null (zero % predictions).'],
        }
      ),
      metricDefinition: {
        summary: '14D TimingWindowFingerprint verified via mandatory prerequisite intersection and alternative pathway union.',
        measurementState: cw.qualificationStatus === 'qualified' ? 'measured' : 'provisional',
        trustCeiling: cw.qualificationStatus === 'conditional' ? 'provisional' : 'usable',
        conventionBindings: [`Domain: ${cw.domain}`, `Scale: ${cw.horizonScale}`],
      },
      evidenceObservations: [],
      supportingVsConstraining: {
        supporting: cw.supportingMechanismRefs.map((r) => ({ label: 'Supporting Mechanism', detail: r })),
        constraining: cw.residualConstraintRefs.map((r) => ({ label: 'Residual Constraint', detail: r })),
      },
      modificationTrail: [],
      mathematicalScaleRules: {
        scaleRange: '14D Pareto Window Fingerprint (Non-dominated)',
        compositeAuthorized: false,
        compositeNote: 'Zero universal window weights or event percentages.',
        guardRules: ['Missing mandatory prerequisite blocks EPR window emission'],
      },
      dependabilityAndCaveats: {
        issuesTriggered: cw.excludedGapReasons,
        sensitivityNotes: [`Boundary fragility: ${cw.fingerprint14D.boundaryFragilityLevel}`],
        oarRefs: [],
      },
      crossLinks: [
        { label: 'Convergence & Windows', pillar: 'timing', view: 'convergence-and-windows', entityRef: wRef },
        { label: `Domain (${formatDomainName(cw.domain)})`, pillar: 'domains', view: 'life-domain-overview', entityRef: `domain:${cw.domain}` },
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
  if (entityRef.startsWith('oar:') && !options?.laboratoryActive) {
    return null;
  }
  const item =
    index[entityRef] ??
    (entityRef.startsWith('him:') ? resolveLazyHimLineageEntry(index, entityRef) : null);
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
