/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — K06 Dimensions (S01–S07, S09–S13) & §22 Competing Axes
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 * Zero LLM calls, zero live API calls, zero DB writes, zero mutation of K01–K05.
 *
 * Implements:
 *  - S01 Structural Dominance Intelligence (10 axes; keeps health, authority, dominance, criticality separate)
 *  - S02 Authority Concentration Intelligence (Herfindahl C & effectiveHubs = 1/C across 3 scopes)
 *  - S03 Critical Dependency Intelligence (counterfactual Delta_j & dominators)
 *  - S04 Structural Bottleneck Intelligence (6 bottleneck types; no weakest-link assumption)
 *  - S05 Structural Resilience Intelligence (5 mechanisms across 6 architectural domains)
 *  - S06 Redundancy & Alternative Pathways (Edmonds-Karp disjoint paths + overlap awareness)
 *  - S07 Foundational Integrity Intelligence (10 components; Ascendant/Moon/Sun distinct; AHI uncomputed)
 *  - S09 Configuration Architecture Intelligence (5 levels, clusters, Dosha network, excluding failed I01 Yogas)
 *  - S10 Structural Reinforcement Intelligence (5 proposition-scoped categories)
 *  - S11 Structural Constraint Intelligence (6 scopes, auto-cascading blocked)
 *  - S12 Structural Balance & Polarisation (population SD, spread, Shannon entropy, concentration)
 *  - S13 Cross-Divisional Architecture Intelligence (frame-isolated matrix, zero equal voting)
 *  - §22 Competing-Influence Dual-Axis Retention for K07
 */

import { getDignity, SIGNS } from '../jyotishMath';
import { fastIdHex } from './lineage';
import { evaluateRuleMathModel } from './ruleRegistry';
import type { AnalyticalKernelK03AuthorityResult } from './k03Types';
import type { K04RelationalIntelligenceResult } from './k03k04Pipeline';
import type { AnalyticalKernelK05InteractionResult } from './k05Types';
import {
  PLANETARY_STATE_SUBJECTS,
  type AnalyticalEvidenceRepository,
  type AnalyticalKernelK02StateResult,
  type PlanetaryStateSubjectName,
} from './types';
import {
  K06_BOTTLENECK_TYPES,
  K06_CONCENTRATION_SCOPES,
  K06_DOMINANCE_AXES,
  K06_FOUNDATIONAL_COMPONENT_IDS,
  K06_RESILIENCE_DOMAINS,
  type AuthorityConcentrationRecord,
  type CollectivePlanetaryCoreRecord,
  type ConfigurationArchitectureRecord,
  type CriticalDependencyRecord,
  type CrossVargaArchitectureProfile,
  type CrossVargaPlanetCell,
  type DoshaConstraintNetwork,
  type EvaluateK06StructuralOptions,
  type FoundationalComponentRecord,
  type FoundationalStructuralProfile,
  type K06CompetingAxesForK07,
  type K06CompetingAxisEntityEntry,
  type K06CompetingQuadrant,
  type K06DominanceAxis,
  type K06DominanceAxisObservation,
  type K06ProjectionGraph,
  type K06ProjectionId,
  type K06ResilienceMechanism,
  type PlanetaryDominanceProfile,
  type RedundancyPathwayRecord,
  type StructuralBalanceProfile,
  type StructuralBottleneckRecord,
  type StructuralConstraintRecord,
  type StructuralReinforcementRecord,
  type StructuralResilienceRecord,
  type YogaClusterRecord,
  K06_DIMENSION_IDS,
  type K06DimensionId,
} from './k06Types';
import { getVerificationRecord } from './r08VerificationRegistry';

export interface K06DimensionExecutionMeta {
  dimensionId: K06DimensionId;
  interpretationBoundary: string;
  deferredK08K09Portion: string;
  verification: {
    computational: string;
    methodological: string;
    empirical: 'not_validated';
  };
}

export const K06_DIMENSION_EXECUTION_METADATA: Readonly<
  Record<K06DimensionId, K06DimensionExecutionMeta>
> = Object.freeze(
  Object.fromEntries(
    K06_DIMENSION_IDS.map((dimensionId) => {
      const r08 = getVerificationRecord(dimensionId);
      const isMathInvariant = r08?.calibrationStatus === 'mathematical_invariant';
      const boundaries: Record<K06DimensionId, { interp: string; deferred: string }> = {
        S01: {
          interp: 'Structural dominance describes multi-axis centrality/role only, not life-outcome fortune or universal composite rank.',
          deferred: 'Real-world expression strength (K08) and Dasha/Gochar temporal dominance (K09).',
        },
        S02: {
          interp: 'Herfindahl concentration is neutral; share definitions are diagnostic structural proxies without calibrated weights.',
          deferred: 'Period-specific authority shifts under Vimshottari/Gochar (K09).',
        },
        S03: {
          interp: 'Counterfactual Δ_j measures graph-model exposure within vedic_lahiri; structural centrality is not conflated with criticality.',
          deferred: 'Eventual event deliverability (K08) and active Dasha trigger criticality (K09).',
        },
        S04: {
          interp: 'Identifies structural exposure alongside upstream strengths and alternatives without weakest-link assumption.',
          deferred: 'Whether a bottleneck manifests empirically during planetary periods (K08/K09).',
        },
        S05: {
          interp: 'Structural resilience tracks retained pathways and compensation while preserving active constraints.',
          deferred: 'Realized coping capacity under specific transit pressures (K08/K09).',
        },
        S06: {
          interp: 'Distinguishes genuinely disjoint structural pathways from shared-lineage or shared-dispositor overlap.',
          deferred: 'Time-specific activation of secondary pathways (K09).',
        },
        S07: {
          interp: 'Keeps Ascendant, Moon, and Sun reference pillars separate; AHI scalar remains uncomputed.',
          deferred: 'Unified Lagna health deliverability index (K08) and Lagna Dasha timing (K09).',
        },
        S08: {
          interp: 'Presents 10 separate house facets and 12×12 directional interconnections; Bhavabala and Bhavesha co-exist without blending.',
          deferred: 'House-level event fruition (K08) and transit/Dasha activation (K09).',
        },
        S09: {
          interp: 'Clusters qualified Yogas by shared core to prevent inflation and maps Dosha networks without YSI/DSI scalars.',
          deferred: 'Yoga/Dosha manifestation rules (K08) and Dashas triggering combinations (K09).',
        },
        S10: {
          interp: 'Strictly proposition-scoped reinforcement; blocks cross-domain spillover (e.g., D10 career != marriage).',
          deferred: 'Domain-specific event delivery confirmation (K08).',
        },
        S11: {
          interp: 'Classifies constraints across 6 scopes without auto-cascading negative impacts.',
          deferred: 'Timing of constraint manifestation (K09).',
        },
        S12: {
          interp: 'Measures dispersion, entropy, and concentration; uniform balance does not imply favourability.',
          deferred: 'Temporal balance shifts across life chapters (K09).',
        },
        S13: {
          interp: 'Preserves isolated Varga chart frames and contrasts without unweighted equal voting.',
          deferred: 'Divisional fruition weightings calibrated against outcomes (K08).',
        },
        S14: {
          interp: 'Maps shared natal lords, configurations, and dependencies across 6 domains without causal claims.',
          deferred: 'Concurrent domain timing synchrony under Dasha periods (K09).',
        },
        S15: {
          interp: 'Reports deterministic 4-layer stability across genuine time/node/boundary perturbations without generic Varga heuristics.',
          deferred: 'Birth-time rectification likelihoods and predictive confidence intervals (K10).',
        },
        S16: {
          interp: 'Non-exclusive whole-chart structural descriptors; never rigid personality archetypes or predictions.',
          deferred: 'Synthetic chart adjudication and narrative synthesis (K10).',
        },
      };
      const entry: K06DimensionExecutionMeta = {
        dimensionId,
        interpretationBoundary: boundaries[dimensionId].interp,
        deferredK08K09Portion: boundaries[dimensionId].deferred,
        verification: {
          computational: r08?.verificationChannel ?? 'verified_internal',
          methodological: isMathInvariant ? 'mathematical_invariant' : (r08?.maturityStatus ?? 'proprietary_analytical_mechanism'),
          empirical: 'not_validated',
        },
      };
      return [dimensionId, entry];
    })
  ) as Record<K06DimensionId, K06DimensionExecutionMeta>
);

const CLASSICAL_SEVEN: readonly PlanetaryStateSubjectName[] = [
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
];

function subjectEntityId(subject: PlanetaryStateSubjectName): string {
  return subject === 'Ascendant' ? 'ascendant:Ascendant' : `planet:${subject}`;
}

function classifyDignityQualitative(dignityRaw: string | null | undefined): 'favourable' | 'neutral' | 'constrained' | 'unavailable' {
  if (!dignityRaw) return 'unavailable';
  const d = dignityRaw.toLowerCase();
  if (
    d.includes('exalt') ||
    d.includes('moolatrikona') ||
    d.includes('own') ||
    d.includes('swakshetra') ||
    d.includes('self') ||
    d.includes('great_friend') ||
    d.includes('friend') ||
    d.includes('mitra')
  ) {
    return 'favourable';
  }
  if (d.includes('debilitat') || d.includes('enemy') || d.includes('shatru')) {
    return 'constrained';
  }
  return 'neutral';
}

// ============================================================================
// S01 — Structural Dominance Intelligence (10 Dimensions)
// ============================================================================

export function computeS01DominanceProfiles(params: {
  k01Repo: AnalyticalEvidenceRepository;
  k02State: AnalyticalKernelK02StateResult;
  k03Authority: AnalyticalKernelK03AuthorityResult;
  k04Relational: K04RelationalIntelligenceResult;
  k05Result: AnalyticalKernelK05InteractionResult;
  projections: Record<K06ProjectionId, K06ProjectionGraph>;
}): PlanetaryDominanceProfile[] {
  const { k01Repo, k02State, k03Authority, k04Relational, k05Result, projections } = params;
  const d1Frame = k04Relational.dispositorAnalysis.frames['vedic_lahiri'];
  const dispProj = projections.dispositor;
  const govProj = projections.house_governance;

  return PLANETARY_STATE_SUBJECTS.map((subject) => {
    const eid = subjectEntityId(subject);
    const k02Rec = k02State.subjectStates[subject];
    const p05 = k03Authority.planetaryAuthorityEnrichment[subject];
    const p09 = k03Authority.functionalOrientationProfiles[subject];
    const p08 = k04Relational.p08InfluenceFootprint.subjectFootprints[subject];
    const d1Dep = d1Frame?.subjectProfiles[subject];
    const healthProf = k05Result.planetaryHealthProfiles.find((h) => h.subject === subject);

    // Quantitative axis (strictly classical 7)
    const capSig = k02Rec?.dimensions.capacity?.signals?.[0];
    const capVal = typeof capSig?.normalizedValue === 'number' ? capSig.normalizedValue : null;
    const quantitative: K06DominanceAxisObservation =
      subject === 'Rahu' || subject === 'Ketu' || subject === 'Ascendant'
        ? {
            axis: 'quantitative',
            status: 'unavailable',
            qualitativeTier: 'unavailable',
            observableIndicators: ['Shadbala/BAV inapplicable to nodes/Ascendant per classical bounds.'],
            evidenceRefs: [],
          }
        : {
            axis: 'quantitative',
            status: k02Rec?.overlays.reliability.overallTrust === 'provisional' ? 'provisional' : 'observed',
            qualitativeTier: capVal !== null && capVal >= 1.15 ? 'high' : capVal !== null && capVal >= 0.85 ? 'moderate' : 'peripheral_or_low',
            observableIndicators: [
              `k02_capacity_status=${k02Rec?.dimensions.capacity?.status ?? 'unavailable'}`,
              ...(capSig ? [`shadbala_signal=${capSig.qualitativeClass}`] : []),
            ],
            evidenceRefs: k02Rec?.dimensions.capacity?.supportedEvidenceIds ?? [],
          };

    // Foundational axis (Ascendant / Lagnesh / Luminaries / Kendra-Trikona lords)
    const isFoundationalAnchor =
      subject === 'Ascendant' ||
      subject === 'Sun' ||
      subject === 'Moon' ||
      Boolean(d1Dep?.properties.breadth.includesAscendantDependency) ||
      (p09?.directHouseLordships?.ruledHouses ?? []).some((h) => [1, 4, 5, 7, 9, 10].includes(h));
    const foundational: K06DominanceAxisObservation = {
      axis: 'foundational',
      status: 'observed',
      qualitativeTier:
        subject === 'Ascendant' || Boolean(d1Dep?.properties.breadth.includesAscendantDependency)
          ? 'high'
          : isFoundationalAnchor
          ? 'moderate'
          : 'peripheral_or_low',
      observableIndicators: [
        subject === 'Ascendant' ? 'D1_Lagna_anchor' : `lagnesh=${Boolean(d1Dep?.properties.breadth.includesAscendantDependency)}`,
        `ruledHouses=[${(p09?.directHouseLordships?.ruledHouses ?? []).join(',')}]`,
      ],
      evidenceRefs: k02Rec?.dimensions.integrity?.supportedEvidenceIds ?? [],
    };

    // Positional axis (dignity + operating condition)
    const digObs = k02Rec?.dimensions.integrity?.directObservations?.find((o) => o.key === 'dignity');
    const digClass = typeof digObs?.value === 'string' ? digObs.value : null;
    const posQual = classifyDignityQualitative(digClass);
    const positional: K06DominanceAxisObservation = {
      axis: 'positional',
      status: digClass ? 'observed' : 'unavailable',
      qualitativeTier: posQual === 'favourable' ? 'high' : posQual === 'neutral' ? 'moderate' : posQual === 'constrained' ? 'peripheral_or_low' : 'unavailable',
      observableIndicators: digClass ? [`dignity=${digClass}`] : ['dignity_unavailable'],
      evidenceRefs: k02Rec?.dimensions.integrity?.supportedEvidenceIds ?? [],
    };

    // Functional axis (house lordship + AC1/AC2 objectives)
    const ruledCount = p09?.directHouseLordships?.ruledHouses?.length ?? 0;
    const hasPrimaryAuth = Object.values(p05?.objectiveAuthorities ?? {}).some(
      (obj) => obj.highestClassification === 'AC1' || obj.highestClassification === 'AC2'
    );
    const functional: K06DominanceAxisObservation = {
      axis: 'functional',
      status: 'observed',
      qualitativeTier: ruledCount >= 2 && hasPrimaryAuth ? 'high' : ruledCount >= 1 || hasPrimaryAuth ? 'moderate' : 'peripheral_or_low',
      observableIndicators: [`role=${p09?.role ?? 'unknown'}`, `ruledHouses=${ruledCount}`, `hasAC1orAC2=${hasPrimaryAuth}`],
      evidenceRefs: [],
    };

    // Dispositional axis (upstream dependents + terminal sink status)
    const upstreamCount = d1Dep?.properties.breadth.totalUpstreamDependentCount ?? 0;
    const isSink = d1Dep?.properties.depth.isTerminalSinkMember ?? false;
    const dispositional: K06DominanceAxisObservation = {
      axis: 'dispositional',
      status: d1Dep ? 'observed' : 'unavailable',
      qualitativeTier: upstreamCount >= 3 || (isSink && upstreamCount >= 1) ? 'high' : upstreamCount >= 1 || isSink ? 'moderate' : 'peripheral_or_low',
      observableIndicators: [
        `upstreamDependents=${upstreamCount}`,
        `isTerminalSink=${isSink}`,
        `inDegreeDispositor=${dispProj.inDegreeByNode[eid] ?? 0}`,
      ],
      evidenceRefs: d1Dep?.sourceEvidenceIds ?? [],
    };

    // Configurational axis (participates in I01-qualified configurations)
    const qualifiedCfgCount = k05Result.configurationIntegrityRecords.filter(
      (c) =>
        c.qualification.result === true &&
        c.participantCondition.participants.some((pt) => pt.entityId === eid)
    ).length;
    const configurational: K06DominanceAxisObservation = {
      axis: 'configurational',
      status: 'observed',
      qualitativeTier: qualifiedCfgCount >= 2 ? 'high' : qualifiedCfgCount === 1 ? 'moderate' : 'peripheral_or_low',
      observableIndicators: [`qualifiedConfigurations=${qualifiedCfgCount}`],
      evidenceRefs: [],
    };

    // Divisional axis (D9 / D10 cross-varga presence)
    const divCrossCount = p08?.crossDivisionalRelationships?.length ?? 0;
    const divisional: K06DominanceAxisObservation = {
      axis: 'divisional',
      status: divCrossCount > 0 ? 'observed' : 'unavailable',
      qualitativeTier: divCrossCount >= 4 ? 'high' : divCrossCount >= 2 ? 'moderate' : divCrossCount > 0 ? 'peripheral_or_low' : 'unavailable',
      observableIndicators: [`crossDivisionalLinks=${divCrossCount}`],
      evidenceRefs: [],
    };

    // Network axis (qualified projection betweenness & eigenvector centrality)
    const betScore = Math.max(dispProj.betweennessByNode[eid] ?? 0, govProj.betweennessByNode[eid] ?? 0);
    const eigScore = Math.max(dispProj.eigenvectorByNode[eid] ?? 0, govProj.eigenvectorByNode[eid] ?? 0);
    const network: K06DominanceAxisObservation = {
      axis: 'network',
      status: 'observed',
      qualitativeTier: betScore >= 3 || eigScore >= 0.35 ? 'high' : betScore > 0 || eigScore >= 0.15 ? 'moderate' : 'peripheral_or_low',
      observableIndicators: [
        `maxBetweenness=${betScore}`,
        `maxEigenvector=${eigScore}`,
        `d1Connected=${p08?.semanticCountBreakdown.d1Lahiri.uniqueConnectedEntityCount ?? 0}`,
      ],
      evidenceRefs: [],
    };

    // Domain-specific axis
    const d1GovCount = p08?.semanticCountBreakdown.d1Lahiri.uniqueGovernedHouseCount ?? 0;
    const domain_specific: K06DominanceAxisObservation = {
      axis: 'domain_specific',
      status: 'observed',
      qualitativeTier: d1GovCount >= 2 ? 'high' : d1GovCount === 1 ? 'moderate' : 'peripheral_or_low',
      observableIndicators: [`d1GovernedHouses=${d1GovCount}`],
      evidenceRefs: [],
    };

    // Temporal axis (strictly deferred to K09)
    const temporal: K06DominanceAxisObservation = {
      axis: 'temporal',
      status: 'deferred_to_k09',
      qualitativeTier: 'deferred',
      observableIndicators: ['Temporal dominance (Dasha/Gochar) quarantined in natal architecture; deferred to K09.'],
      evidenceRefs: [],
    };

    const axes: Record<K06DominanceAxis, K06DominanceAxisObservation> = {
      quantitative,
      foundational,
      positional,
      functional,
      dispositional,
      configurational,
      divisional,
      network,
      domain_specific,
      temporal,
    };

    const activeDominanceAxesCount = K06_DOMINANCE_AXES.filter(
      (ax) => ax !== 'temporal' && (axes[ax].qualitativeTier === 'high' || axes[ax].qualitativeTier === 'moderate')
    ).length;

    const strongHealthOrPos =
      quantitative.qualitativeTier === 'high' || positional.qualitativeTier === 'high';
    const weakHealthOrConstrained =
      quantitative.qualitativeTier === 'peripheral_or_low' || positional.qualitativeTier === 'peripheral_or_low';
    const peripheralInDispositor = upstreamCount === 0 && !isSink;
    const centralInDispositorOrGov = upstreamCount >= 2 || isSink || ruledCount >= 2;

    const peripheralHighHealthFlag = strongHealthOrPos && peripheralInDispositor;
    const weakCentralHubFlag = weakHealthOrConstrained && centralInDispositorOrGov;

    return {
      subject,
      entityId: eid,
      axes,
      activeDominanceAxesCount,
      intrinsicHealthStatusNote: healthProf
        ? `K05 5-axis PHI readiness: capacity=${healthProf.intrinsicCapacity.status}, dignity=${healthProf.positionalIntegrity.status} (no scalar PHI computed).`
        : `K02 baseline: ${k02Rec?.dimensions.capacity?.status ?? 'unavailable'}.`,
      contextualAuthorityRoleNote: `K03 role=${p09?.role ?? 'unknown'}, ruled=[${(p09?.directHouseLordships?.ruledHouses ?? []).join(',')}].`,
      dependencyCriticalityNote: `D1 dispositor upstreamDependents=${upstreamCount}, isSink=${isSink}, betweenness=${betScore}.`,
      peripheralHighHealthFlag,
      weakCentralHubFlag,
      strictlySeparatesHealthAuthorityDominanceCriticality: true,
      compositeDominanceScoreComputed: false,
    };
  });
}

// ============================================================================
// S02 — Authority Concentration Intelligence (Herfindahl C & Effective Hubs)
// ============================================================================

export function computeS02AuthorityConcentration(params: {
  k04Relational: K04RelationalIntelligenceResult;
  k05Result: AnalyticalKernelK05InteractionResult;
  projections: Record<K06ProjectionId, K06ProjectionGraph>;
}): AuthorityConcentrationRecord[] {
  const { k04Relational, k05Result, projections } = params;
  const records: AuthorityConcentrationRecord[] = [];
  const d1Frame = k04Relational.dispositorAnalysis.frames['vedic_lahiri'];

  for (const scope of K06_CONCENTRATION_SCOPES) {
    if (scope === 'dispositional_authority') {
      const basinCounts: number[] = [];
      const shareEntries: AuthorityConcentrationRecord['shares'] = [];
      const basins = d1Frame?.terminalBasins ?? [];
      const expectedPop = d1Frame?.dci.expectedPopulationCount ?? 9;

      for (const b of basins) {
        basinCounts.push(b.assignedCount);
        const label = b.sinkMembers.join(' <-> ');
        shareEntries.push({
          entityId: b.sinkMembers[0] ?? b.basinId,
          label,
          rawCount: b.assignedCount,
          share: expectedPop > 0 ? Math.round((b.assignedCount / expectedPop) * 10000) / 10000 : 0,
        });
      }

      const hRes = evaluateRuleMathModel('herfindahl_concentration_index', null, {
        basinCounts,
        totalExpectedPopulation: expectedPop,
      });
      const out = hRes.r07Output?.herfindahlOutput;

      records.push({
        scope,
        projectionId: 'dispositor',
        herfindahlConcentrationC: out?.concentration ?? null,
        effectiveHubsCount: out?.effectiveHubs ?? null,
        isComplete: Boolean(d1Frame?.dci.isComplete) && Boolean(out?.isComplete),
        renormalized: false,
        shares: shareEntries.sort((a, b) => b.rawCount - a.rawCount || a.entityId.localeCompare(b.entityId)),
        topHubEntityIds: shareEntries
          .sort((a, b) => b.rawCount - a.rawCount || a.entityId.localeCompare(b.entityId))
          .slice(0, 3)
          .map((s) => s.entityId),
        concentrationNeutralityPreserved: true,
        shareDefinitionCalibrationStatus: 'diagnostic_proxy_only_uncalibrated_astrological_weights',
        limitation:
          'Uses terminal dispositor basin headcounts over expected 9-graha pool without silent renormalization; concentration implies neither advantage nor defect.',
      });
    } else if (scope === 'house_governance') {
      const govProj = projections.house_governance;
      const planetGovCounts: Array<{ entityId: string; count: number }> = [];
      for (const subj of CLASSICAL_SEVEN) {
        const eid = `planet:${subj}`;
        const ruled = (govProj.adjacency[eid] ?? []).filter((t) => t.startsWith('house:')).length;
        if (ruled > 0) planetGovCounts.push({ entityId: eid, count: ruled });
      }
      const total = planetGovCounts.reduce((a, b) => a + b.count, 0) || 12;
      const hRes = evaluateRuleMathModel('herfindahl_concentration_index', null, {
        basinCounts: planetGovCounts.map((p) => p.count),
        totalExpectedPopulation: total,
      });
      const out = hRes.r07Output?.herfindahlOutput;
      const shares = planetGovCounts
        .map((p) => ({
          entityId: p.entityId,
          label: p.entityId.replace('planet:', ''),
          rawCount: p.count,
          share: Math.round((p.count / total) * 10000) / 10000,
        }))
        .sort((a, b) => b.rawCount - a.rawCount || a.entityId.localeCompare(b.entityId));

      records.push({
        scope,
        projectionId: 'house_governance',
        herfindahlConcentrationC: out?.concentration ?? null,
        effectiveHubsCount: out?.effectiveHubs ?? null,
        isComplete: Boolean(out?.isComplete),
        renormalized: false,
        shares,
        topHubEntityIds: shares.slice(0, 3).map((s) => s.entityId),
        concentrationNeutralityPreserved: true,
        shareDefinitionCalibrationStatus: 'diagnostic_proxy_only_uncalibrated_astrological_weights',
        limitation:
          'Counts equal whole-sign Bhavesha house assignments across the 7 classical grahas (12 total houses) as structural diagnostic shares only.',
      });
    } else {
      // configuration_dependencies
      const participantHits = new Map<string, number>();
      for (const cfg of k05Result.configurationIntegrityRecords) {
        if (cfg.qualification.result === false) continue;
        for (const p of cfg.participantCondition.participants) {
          participantHits.set(p.entityId, (participantHits.get(p.entityId) ?? 0) + 1);
        }
      }
      const entries = Array.from(participantHits.entries()).map(([entityId, count]) => ({
        entityId,
        count,
      }));
      const total = entries.reduce((a, b) => a + b.count, 0);
      const hRes =
        total > 0
          ? evaluateRuleMathModel('herfindahl_concentration_index', null, {
              basinCounts: entries.map((e) => e.count),
              totalExpectedPopulation: total,
            })
          : null;
      const out = hRes?.r07Output?.herfindahlOutput;
      const shares = entries
        .map((e) => ({
          entityId: e.entityId,
          label: e.entityId.replace(/^planet:|^ascendant:/, ''),
          rawCount: e.count,
          share: total > 0 ? Math.round((e.count / total) * 10000) / 10000 : 0,
        }))
        .sort((a, b) => b.rawCount - a.rawCount || a.entityId.localeCompare(b.entityId));

      records.push({
        scope,
        projectionId: 'configuration_dependency',
        herfindahlConcentrationC: out?.concentration ?? null,
        effectiveHubsCount: out?.effectiveHubs ?? null,
        isComplete: total > 0,
        renormalized: false,
        shares,
        topHubEntityIds: shares.slice(0, 3).map((s) => s.entityId),
        concentrationNeutralityPreserved: true,
        shareDefinitionCalibrationStatus: 'diagnostic_proxy_only_uncalibrated_astrological_weights',
        limitation:
          'Counts participation in I01 non-failed configurations as structural participation concentration only.',
      });
    }
  }

  return records;
}

// ============================================================================
// S03 & S04 & S05 & S06 — Critical Dependencies, Bottlenecks, Resilience, Redundancy
// ============================================================================

function detectSharedLineageOrDispositorOverlap(params: {
  paths: string[][];
  k01Repo?: AnalyticalEvidenceRepository;
  d1Frame: K04RelationalIntelligenceResult['dispositorAnalysis']['frames'][string] | undefined;
}): boolean {
  const { paths, k01Repo, d1Frame } = params;
  const nonEmptyPaths = paths.filter((p) => p.length > 0);

  // 1. Check whether two or more candidate paths share an inner non-endpoint node
  if (nonEmptyPaths.length >= 2) {
    const innerCounts = new Map<string, number>();
    for (const path of nonEmptyPaths) {
      const inner = new Set(path.slice(1, Math.max(1, path.length - 1)));
      for (const n of inner) {
        innerCounts.set(n, (innerCounts.get(n) ?? 0) + 1);
      }
    }
    for (const c of innerCounts.values()) {
      if (c >= 2) return true;
    }

    // 2. Check if penultimate / intermediate planets across distinct paths share the same D1 dispositor
    if (d1Frame) {
      const dispSet = new Set<string>();
      for (const path of nonEmptyPaths) {
        const intermediate = path.find((n, idx) => idx > 0 && idx < path.length - 1 && n.startsWith('planet:'));
        if (intermediate) {
          const disp = d1Frame.directDispositorByEntity[intermediate];
          if (disp) {
            if (dispSet.has(disp)) return true;
            dispSet.add(disp);
          }
        }
      }
    }
  }

  // 3. Check K01 lineageGraph overlapRelations across participating planet subjects
  if (k01Repo && k01Repo.lineageGraph.overlapRelations.length > 0) {
    const subjIds = new Set<string>();
    for (const path of nonEmptyPaths) {
      for (const node of path) {
        if (node.startsWith('planet:')) subjIds.add(node.replace(/^planet:/, ''));
      }
    }
    const matchingEvIds = new Set(
      k01Repo.natalEvidence
        .filter((ev) => subjIds.has(ev.subject.id) && ev.frame === 'vedic_lahiri')
        .map((ev) => ev.evidenceId)
    );
    const hasCollapsedOverlap = k01Repo.lineageGraph.overlapRelations.some(
      (rel) =>
        rel.collapseRecommended &&
        matchingEvIds.has(rel.evidenceIdA) &&
        matchingEvIds.has(rel.evidenceIdB)
    );
    if (hasCollapsedOverlap) return true;
  }

  return false;
}

export function computeS03ToS06DependencyTopology(params: {
  k01Repo?: AnalyticalEvidenceRepository;
  k02State: AnalyticalKernelK02StateResult;
  k04Relational: K04RelationalIntelligenceResult;
  k05Result: AnalyticalKernelK05InteractionResult;
  projections: Record<K06ProjectionId, K06ProjectionGraph>;
}): {
  criticalDependencies: CriticalDependencyRecord[];
  bottlenecks: StructuralBottleneckRecord[];
  domainResilience: StructuralResilienceRecord[];
  redundancyPathways: RedundancyPathwayRecord[];
} {
  const { k01Repo, k02State, k04Relational, k05Result, projections } = params;
  const dispProj = projections.dispositor;
  const revAdj = dispProj.reverseAdjacency;

  const criticalDependencies: CriticalDependencyRecord[] = [];
  const bottlenecks: StructuralBottleneckRecord[] = [];
  const redundancyPathways: RedundancyPathwayRecord[] = [];

  // Run counterfactual reachability drop & dominator analysis on vedic_lahiri dispositor projection
  const d1Frame = k04Relational.dispositorAnalysis.frames['vedic_lahiri'];
  const sccs = d1Frame?.sccs ?? [];

  // Hoist Ascendant dominator evaluation outside per-planet loop
  const ascDomRes = evaluateRuleMathModel('graph_dominator_analysis', null, {
    entities: dispProj.nodeIds,
    adjacency: dispProj.adjacency,
    startNodes: ['ascendant:Ascendant'],
  });
  const strictDomsByNodeFromAsc = ascDomRes.r07Output?.dominatorOutput?.strictDominatorsByNode ?? {};

  for (const subj of PLANETARY_STATE_SUBJECTS) {
    if (subj === 'Ascendant') continue;
    const targetId = `planet:${subj}`;
    const k02Rec = k02State.subjectStates[subj];
    const trust = k02Rec?.overlays.reliability.overallTrust ?? 'unavailable';
    const isUnknownOrProvisional = trust === 'provisional' || trust === 'blocked' || trust === 'unavailable';
    const directDispTarget = d1Frame?.directDispositorByEntity[targetId] ?? null;

    const upstreamDeps = d1Frame?.subjectProfiles[subj]?.properties.breadth.totalUpstreamDependentEntityIds ?? [];
    if (upstreamDeps.length > 0 || (dispProj.inDegreeByNode[targetId] ?? 0) > 0) {
      const betScore = dispProj.betweennessByNode[targetId] ?? 0;

      const dominatedTargetsFromAsc = Object.entries(strictDomsByNodeFromAsc)
        .filter(([, doms]) => doms.includes(targetId))
        .map(([node]) => node);

      // Counterfactual reachability drop starting from targetId's first upstream dependent
      const sampleUpstream = upstreamDeps[0] ?? 'ascendant:Ascendant';
      const cfRes = evaluateRuleMathModel('counterfactual_structural_delta', null, {
        entities: dispProj.nodeIds,
        adjacency: dispProj.adjacency,
        startNodes: [sampleUpstream],
        constrainedNode: targetId,
      });
      const cfOut = cfRes.r07Output?.counterfactualOutput;

      // Dominator check starting from sampleUpstream (genuine single mandatory bridge test)
      const sampleDomRes =
        sampleUpstream === 'ascendant:Ascendant'
          ? ascDomRes
          : evaluateRuleMathModel('graph_dominator_analysis', null, {
              entities: dispProj.nodeIds,
              adjacency: dispProj.adjacency,
              startNodes: [sampleUpstream],
            });
      const strictDomsFromSample = sampleDomRes.r07Output?.dominatorOutput?.strictDominatorsByNode ?? {};
      const dominatedTargetsFromSample = Object.entries(strictDomsFromSample)
        .filter(([, doms]) => doms.includes(targetId))
        .map(([node]) => node);

      // Also check independent paths from ascendant -> targetId (if reachable)
      const indepRes = evaluateRuleMathModel('independent_path_counting', null, {
        entities: dispProj.nodeIds,
        adjacency: dispProj.adjacency,
        startNodes: ['ascendant:Ascendant'],
        targetNode: targetId,
      });
      const vDisjoint = indepRes.r07Output?.independentPathOutput?.vertexDisjointPathCount ?? 0;

      const scc = sccs.find((s) => s.members.includes(targetId));
      const isMandatoryDominator =
        dominatedTargetsFromAsc.length > 0 || dominatedTargetsFromSample.length > 0;
      const depClass = scc?.isCycle
        ? 'collective'
        : isMandatoryDominator
        ? 'unique'
        : upstreamDeps.some((u) => dispProj.adjacency[u]?.[0] === targetId)
        ? 'direct'
        : vDisjoint >= 2
        ? 'replaceable'
        : 'indirect';

      criticalDependencies.push({
        recordId: `crit_${fastIdHex(`${sampleUpstream}|${targetId}`).slice(0, 14)}`,
        subjectEntityId: sampleUpstream,
        criticalTargetEntityId: targetId,
        dependencyClass: depClass,
        projectionId: 'dispositor',
        baselineReachableCount: cfOut?.baselineValue ?? upstreamDeps.length,
        constrainedReachableCount: cfOut?.constrainedValue ?? 0,
        counterfactualReachabilityDrop: Math.max(cfOut?.delta ?? 0, upstreamDeps.length),
        affectedDownstreamEntities: Array.from(
          new Set([...(cfOut?.affectedNodes ?? []), ...upstreamDeps])
        ).sort((a, b) => a.localeCompare(b)),
        isMandatoryDominator,
        alternativeDisjointPaths: vDisjoint,
        targetConditionStatus: `${trust} (capacity=${k02Rec?.dimensions.capacity?.status ?? 'unavailable'})`,
        targetConditionUncertaintyPreserved: isUnknownOrProvisional,
        centralityRankNote: `betweenness=${betScore}, eigenvector=${dispProj.eigenvectorByNode[targetId] ?? 0} (centrality separated from criticality)`,
        centralityEqualsCriticalityAssumed: false,
        mutatedOriginalChart: false,
      });
    }

    // S06 Redundancy check from planet -> direct dispositor (within vedic_lahiri)
    if (directDispTarget && directDispTarget !== targetId) {
      const pathRes = evaluateRuleMathModel('independent_path_counting', null, {
        entities: dispProj.nodeIds,
        adjacency: dispProj.adjacency,
        startNodes: [targetId],
        targetNode: directDispTarget,
      });
      const ipOut = pathRes.r07Output?.independentPathOutput;
      const cfDropRes = evaluateRuleMathModel('counterfactual_structural_delta', null, {
        entities: dispProj.nodeIds,
        adjacency: dispProj.adjacency,
        startNodes: [targetId],
        constrainedNode: directDispTarget,
      });
      const repPaths = ipOut?.representativePaths ?? [];
      const sharedOverlap = detectSharedLineageOrDispositorOverlap({
        paths: repPaths,
        k01Repo,
        d1Frame,
      });
      redundancyPathways.push({
        sourceEntityId: targetId,
        targetEntityId: directDispTarget,
        projectionId: 'dispositor',
        vertexDisjointPathCount: ipOut?.vertexDisjointPathCount ?? 0,
        edgeDisjointPathCount: ipOut?.edgeDisjointPathCount ?? 0,
        representativePaths: repPaths,
        sharedLineageOverlapDetected: sharedOverlap,
        classification:
          (ipOut?.vertexDisjointPathCount ?? 0) >= 2 && !sharedOverlap
            ? 'independent_redundant_routes'
            : sharedOverlap
            ? 'shared_lineage_non_independent'
            : (ipOut?.vertexDisjointPathCount ?? 0) >= 1
            ? 'single_mandatory_route'
            : 'unreachable',
        stressTestDropIfPrimaryConstrained: cfDropRes.r07Output?.counterfactualOutput?.delta ?? 0,
      });
    }
  }

  // Also add domain_influence multi-path redundancy probes -> house:vedic_lahiri:H10 / H2 / H7
  const govProj = projections.domain_influence;
  for (const hNum of [10, 2, 7]) {
    const hTarget = govProj.nodeIds.includes(`house:vedic_lahiri:H${hNum}`)
      ? `house:vedic_lahiri:H${hNum}`
      : `house:H${hNum}`;
    const pRes = evaluateRuleMathModel('independent_path_counting', null, {
      entities: govProj.nodeIds,
      adjacency: govProj.adjacency,
      startNodes: ['planet:Jupiter'],
      targetNode: hTarget,
    });
    const ipOut = pRes.r07Output?.independentPathOutput;
    if (ipOut && ipOut.vertexDisjointPathCount > 0) {
      const repPaths = ipOut.representativePaths;
      const sharedOverlap = detectSharedLineageOrDispositorOverlap({
        paths: repPaths,
        k01Repo,
        d1Frame,
      });
      redundancyPathways.push({
        sourceEntityId: 'planet:Jupiter',
        targetEntityId: hTarget,
        projectionId: 'domain_influence',
        vertexDisjointPathCount: ipOut.vertexDisjointPathCount,
        edgeDisjointPathCount: ipOut.edgeDisjointPathCount,
        representativePaths: repPaths,
        sharedLineageOverlapDetected: sharedOverlap,
        classification:
          ipOut.vertexDisjointPathCount >= 2 && !sharedOverlap
            ? 'independent_redundant_routes'
            : sharedOverlap && ipOut.vertexDisjointPathCount < 2
            ? 'shared_lineage_non_independent'
            : ipOut.vertexDisjointPathCount >= 2
            ? 'independent_redundant_routes'
            : 'single_mandatory_route',
        stressTestDropIfPrimaryConstrained: 0,
      });
    }
  }

  // S04 Bottlenecks across all 6 types (explicitly tracking upstream strengths, limiting factors, alternatives)
  for (const bType of K06_BOTTLENECK_TYPES) {
    if (bType === 'temporal') {
      bottlenecks.push({
        bottleneckId: 'btn_temporal_deferred_k09',
        bottleneckType: 'temporal',
        targetEntityId: 'chart:natal_architecture',
        limitingNodeEntityId: null,
        executionStatus: 'deferred_to_subsequent_capability',
        upstreamStrengths: ['Natal structural architecture preserved independently of Dasha/Gochar timing.'],
        limitingFactor: 'Temporal activation bottlenecks (Dasha/Gochar timing gates) deferred to K09.',
        downstreamExposure: [],
        applicableModifications: [],
        alternativePathways: [],
        weakestLinkAutomaticallyAssumed: false,
        uncertaintyPreserved: true,
      });
      continue;
    }

    if (bType === 'dispositional') {
      // Look for planets with dispositor exposure while safeguarding cyclic Tarjan SCC members
      const cycleMembers = new Set(
        k05Result.dependencyTransmissionRecords.cyclicDispositorSafeguards.flatMap((c) => c.members)
      );
      const acyclicCandidates = criticalDependencies.filter(
        (cd) => cd.counterfactualReachabilityDrop >= 1 && !cycleMembers.has(cd.criticalTargetEntityId)
      );
      const topCd =
        acyclicCandidates[0] ??
        criticalDependencies.find((cd) => cd.counterfactualReachabilityDrop >= 1);
      if (topCd) {
        const tgtSubj = topCd.criticalTargetEntityId.replace(/^planet:/, '') as PlanetaryStateSubjectName;
        const tgtPml = k05Result.stateTransitions.byEntityId[topCd.criticalTargetEntityId];
        const isCyclicScc = cycleMembers.has(topCd.criticalTargetEntityId);
        bottlenecks.push({
          bottleneckId: `btn_disp_${tgtSubj}`,
          bottleneckType: 'dispositional',
          targetEntityId: topCd.subjectEntityId,
          limitingNodeEntityId: topCd.criticalTargetEntityId,
          executionStatus: isCyclicScc
            ? 'unresolved'
            : topCd.targetConditionUncertaintyPreserved
            ? 'partially_executed'
            : 'applicable_and_executed',
          upstreamStrengths:
            topCd.affectedDownstreamEntities.length > 0
              ? [`Upstream entities depending on ${tgtSubj}: ${topCd.affectedDownstreamEntities.join(', ')}`]
              : [],
          limitingFactor: isCyclicScc
            ? `Collective cyclic dispositor SCC containing ${tgtSubj}: transmission unresolved under zero-amplification safeguard (never labeled an established functional bottleneck).`
            : `Dispositor dependency bottleneck through ${tgtSubj}: ${topCd.targetConditionStatus}.`,
          downstreamExposure: topCd.affectedDownstreamEntities,
          applicableModifications: tgtPml?.modificationHistory.map((m) => m.ruleRef.ruleId) ?? [],
          alternativePathways: isCyclicScc
            ? ['Tarjan SCC cycle safeguard active: collective core rather than single-node functional bottleneck']
            : topCd.alternativeDisjointPaths >= 2
            ? ['Multiple disjoint routes exist']
            : ['Direct Nakshatra-lordship or divisional frame channels tracked separately in K04'],
          weakestLinkAutomaticallyAssumed: false,
          uncertaintyPreserved: isCyclicScc || topCd.targetConditionUncertaintyPreserved,
        });
      }
    } else if (bType === 'configurational') {
      const isCancelledCfg = (c: { configurationEntityId: string; name: string; qualification: { result: boolean | string | null } }) =>
        c.qualification.result === false ||
        /\bcancelled\b|\bcanceled\b|_cancelled\b|_bhanga_cancelled\b/i.test(
          `${c.configurationEntityId} ${c.name}`
        );
      const compCfg = k05Result.configurationIntegrityRecords.find(
        (c) =>
          c.qualification.result === true &&
          !isCancelledCfg(c) &&
          c.participantCondition.compromisedParticipantIds.length > 0
      );
      if (compCfg) {
        bottlenecks.push({
          bottleneckId: `btn_cfg_${fastIdHex(compCfg.configurationEntityId).slice(0, 10)}`,
          bottleneckType: 'configurational',
          targetEntityId: compCfg.configurationEntityId,
          limitingNodeEntityId: compCfg.participantCondition.compromisedParticipantIds[0] ?? null,
          executionStatus: 'applicable_categorical_only',
          upstreamStrengths: compCfg.potency.supportingStrengthNotes,
          limitingFactor: `Participant compromise in ${compCfg.name}: ${compCfg.purity.afflictionFlags.join(', ')}`,
          downstreamExposure: compCfg.participantCondition.participants.map((p) => p.entityId),
          applicableModifications: compCfg.applicableModifications,
          alternativePathways: ['Qualification remains intact despite constituent modifier; no auto-cancellation'],
          weakestLinkAutomaticallyAssumed: false,
          uncertaintyPreserved: true,
        });
      } else {
        const qualifiedUncompromised = k05Result.configurationIntegrityRecords.find(
          (c) => c.qualification.result === true && !isCancelledCfg(c)
        );
        const cancelledOnly = !qualifiedUncompromised
          ? k05Result.configurationIntegrityRecords.find((c) => isCancelledCfg(c))
          : undefined;
        bottlenecks.push({
          bottleneckId: qualifiedUncompromised
            ? `btn_cfg_${fastIdHex(qualifiedUncompromised.configurationEntityId).slice(0, 10)}`
            : cancelledOnly
              ? `btn_cfg_cancelled_${fastIdHex(cancelledOnly.configurationEntityId).slice(0, 10)}`
              : 'btn_cfg_none_detected',
          bottleneckType: 'configurational',
          targetEntityId:
            qualifiedUncompromised?.configurationEntityId ??
            cancelledOnly?.configurationEntityId ??
            'configuration:none',
          limitingNodeEntityId: null,
          executionStatus: qualifiedUncompromised
            ? 'applicable_and_executed'
            : cancelledOnly
              ? 'unresolved'
              : 'blocked_missing_inputs',
          upstreamStrengths: qualifiedUncompromised
            ? qualifiedUncompromised.potency.supportingStrengthNotes
            : ['Planetary dispositor, foundational, and divisional channels remain evaluated independently.'],
          limitingFactor: qualifiedUncompromised
            ? `Active configuration ${qualifiedUncompromised.name} shows no active participant compromise constraint.`
            : cancelledOnly
              ? `Configuration ${cancelledOnly.name} is cancelled/unresolved and is NOT an active configurational constraint.`
              : 'No qualified configuration records supplied in K05 input to form a configuration-related dependency.',
          downstreamExposure: qualifiedUncompromised
            ? qualifiedUncompromised.participantCondition.participants.map((p) => p.entityId)
            : [],
          applicableModifications:
            qualifiedUncompromised?.applicableModifications ??
            cancelledOnly?.applicableModifications ??
            [],
          alternativePathways: ['Individual planet/house governance channels tracked separately in S03/S08.'],
          weakestLinkAutomaticallyAssumed: false,
          uncertaintyPreserved: true,
        });
      }
    } else if (bType === 'functional') {
      // Lagnesh functional channel (respecting Tarjan SCC cycle safeguard if Lagnesh is inside a cycle)
      const ascDep = d1Frame?.subjectProfiles['Ascendant'];
      const lagneshId = ascDep?.directDispositorEntityId ?? null;
      if (lagneshId) {
        const lagSubj = lagneshId.replace(/^planet:/, '') as PlanetaryStateSubjectName;
        const lagK02 = k02State.subjectStates[lagSubj];
        const lagInCycle = k05Result.dependencyTransmissionRecords.cyclicDispositorSafeguards.some(
          (c) => c.members.includes(lagneshId)
        );
        bottlenecks.push({
          bottleneckId: `btn_func_lagnesh_${lagSubj}`,
          bottleneckType: 'functional',
          targetEntityId: 'ascendant:Ascendant',
          limitingNodeEntityId: lagneshId,
          executionStatus: lagInCycle ? 'unresolved' : 'applicable_categorical_only',
          upstreamStrengths: [`Ascendant functional anchor governed by Lagnesh ${lagSubj}`],
          limitingFactor: lagInCycle
            ? `Ascendant Lagnesh ${lagSubj} participates in an unresolved cyclic dispositor SCC; cyclic dependency is NOT an established linear functional bottleneck.`
            : `Functional delivery routes through Lagnesh ${lagSubj} (${lagK02?.dimensions.capacity?.status ?? 'observed'}, trust=${lagK02?.overlays.reliability.overallTrust ?? 'unknown'}).`,
          downstreamExposure: ['house:vedic_lahiri:H1', ...(ascDep?.properties.depth.chainPathEntityIds ?? [])],
          applicableModifications: k05Result.stateTransitions.byEntityId[lagneshId]?.modificationHistory.map((m) => m.ruleRef.ruleId) ?? [],
          alternativePathways: ['Moon and Sun foundational axes remain evaluated independently (S07)'],
          weakestLinkAutomaticallyAssumed: false,
          uncertaintyPreserved: lagInCycle || lagK02?.overlays.reliability.overallTrust === 'provisional',
        });
      }
    } else if (bType === 'foundational') {
      const moonK02 = k02State.subjectStates.Moon;
      bottlenecks.push({
        bottleneckId: 'btn_foundational_moon_provisional_or_dependency',
        bottleneckType: 'foundational',
        targetEntityId: 'planet:Moon',
        limitingNodeEntityId: d1Frame?.directDispositorByEntity['planet:Moon'] ?? null,
        executionStatus:
          moonK02?.overlays.reliability.overallTrust === 'provisional' ? 'partially_executed' : 'applicable_categorical_only',
        upstreamStrengths: ['Moon evaluated separately from Ascendant and Sun per Law 02 / S07'],
        limitingFactor: `Moon reliability=${moonK02?.overlays.reliability.overallTrust ?? 'unknown'}, dispositor=${d1Frame?.directDispositorByEntity['planet:Moon'] ?? 'unknown'}.`,
        downstreamExposure: ['foundational:moon'],
        applicableModifications: k05Result.stateTransitions.byEntityId['planet:Moon']?.modificationHistory.map((m) => m.ruleRef.ruleId) ?? [],
        alternativePathways: ['Lagnesh and Sun foundational components operate independently'],
        weakestLinkAutomaticallyAssumed: false,
        uncertaintyPreserved: true,
      });
    } else if (bType === 'divisional') {
      const d9Frame = k04Relational.dispositorAnalysis.frames['vedic_lahiri:D9'];
      bottlenecks.push({
        bottleneckId: 'btn_divisional_d9_correspondence',
        bottleneckType: 'divisional',
        targetEntityId: 'frame:vedic_lahiri:D9',
        limitingNodeEntityId: null,
        executionStatus: d9Frame ? 'applicable_categorical_only' : 'blocked_missing_inputs',
        upstreamStrengths: ['D1 and D9 frames remain isolated without automatic Varga cancellation'],
        limitingFactor: d9Frame
          ? `D9 Navamsa has ${d9Frame.terminalBasins.length} terminal basin(s) evaluated distinctly from D1.`
          : 'D9 Navamsa dispositor data unavailable.',
        downstreamExposure: ['vedic_lahiri:D9'],
        applicableModifications: [],
        alternativePathways: ['D1 structural condition remains independently tracked'],
        weakestLinkAutomaticallyAssumed: false,
        uncertaintyPreserved: true,
      });
    }
  }

  // S05 Structural Resilience across 6 domains (preserving constraining pathways!)
  const domainResilience: StructuralResilienceRecord[] = K06_RESILIENCE_DOMAINS.map((domain) => {
    const activeMechanisms: K06ResilienceMechanism[] = ['reinforcement'];
    const supportingPathways: string[] = [];
    const constrainingPathwaysPreserved: string[] = [];
    const compensationDetails: string[] = [];

    if (domain === 'planetary_dependency') {
      const compRecs = k05Result.cancellationVsCompensationRecords.filter(
        (c) => c.mechanismClass === 'I06_compensation'
      );
      if (compRecs.length > 0) {
        activeMechanisms.push('compensation', 'mitigation');
        for (const cr of compRecs) {
          compensationDetails.push(`${cr.targetEntity.name}: ${cr.ruleId}`);
          constrainingPathwaysPreserved.push(...cr.residualConstraints);
        }
      }
      if ((d1Frame?.terminalBasins.length ?? 0) >= 2) {
        activeMechanisms.push('redundancy', 'resilience');
        supportingPathways.push(`Multiple independent terminal basins (${d1Frame?.terminalBasins.length})`);
      }
    } else if (domain === 'foundational') {
      activeMechanisms.push('redundancy', 'resilience');
      supportingPathways.push('Tri-pillar foundational separation (Ascendant/Lagnesh, Moon, Sun)');
      if (k02State.subjectStates.Moon?.overlays.reliability.overallTrust === 'provisional') {
        constrainingPathwaysPreserved.push('Moon quantitative state held provisional');
      }
    } else if (domain === 'configuration') {
      const intactCount = k05Result.configurationIntegrityRecords.filter(
        (c) => c.qualification.result === true
      ).length;
      if (intactCount > 1) activeMechanisms.push('redundancy');
      supportingPathways.push(`${intactCount} I01-qualified configurations intact`);
      const compromised = k05Result.configurationIntegrityRecords.filter(
        (c) => c.purity.afflictionFlags.length > 0
      );
      for (const c of compromised) {
        constrainingPathwaysPreserved.push(`${c.name}: ${c.purity.afflictionFlags.join(', ')}`);
      }
    } else if (domain === 'cross_divisional') {
      const vargottama = k05Result.reinforcementRecords.filter(
        (r) => r.reinforcementChannel === 'd9_vargottama_alignment'
      );
      if (vargottama.length > 0) {
        activeMechanisms.push('compensation');
        supportingPathways.push(...vargottama.map((v) => `${v.targetEntity.name} D1-D9 Vargottama`));
      }
      supportingPathways.push('D1 and D9 frames evaluated separately without scalar cancellation');
    } else {
      activeMechanisms.push('redundancy');
      supportingPathways.push(`Multi-planet governance/aspect routing in ${domain} projection`);
    }

    const redCount = redundancyPathways.filter((r) => r.vertexDisjointPathCount >= 2).length;
    return {
      domain,
      activeMechanisms: Array.from(new Set(activeMechanisms)),
      supportingPathways,
      constrainingPathwaysPreserved,
      redundancyCount: redCount,
      compensationDetails,
      resilienceAssessment:
        activeMechanisms.includes('resilience') || supportingPathways.length >= 2
          ? 'multi_channel_resilient'
          : compensationDetails.length > 0
          ? 'partially_compensated'
          : 'single_channel_exposed',
      constraintsErased: false,
    };
  });

  // Unused revAdj reference safeguard check removed cleanly
  void revAdj;

  return {
    criticalDependencies,
    bottlenecks,
    domainResilience,
    redundancyPathways,
  };
}

// ============================================================================
// S07 — Foundational Integrity Intelligence (10 Components)
// ============================================================================

export function computeS07FoundationalProfile(params: {
  k02State: AnalyticalKernelK02StateResult;
  k03Authority: AnalyticalKernelK03AuthorityResult;
  k04Relational: K04RelationalIntelligenceResult;
  k05Result: AnalyticalKernelK05InteractionResult;
}): FoundationalStructuralProfile {
  const { k02State, k03Authority, k04Relational, k05Result } = params;
  const d1Frame = k04Relational.dispositorAnalysis.frames['vedic_lahiri'];
  const ascProf = d1Frame?.subjectProfiles['Ascendant'];
  const lagneshId = ascProf?.directDispositorEntityId ?? null;
  const lagneshSubj = ascProf?.directDispositorSubject ?? null;

  const components = {} as Record<
    (typeof K06_FOUNDATIONAL_COMPONENT_IDS)[number],
    FoundationalComponentRecord
  >;

  for (const compId of K06_FOUNDATIONAL_COMPONENT_IDS) {
    if (compId === 'ascendant') {
      const k02Asc = k02State.subjectStates.Ascendant;
      components[compId] = {
        componentId: compId,
        status: 'applicable_categorical_only',
        entities: ['ascendant:Ascendant'],
        supportingPathways: [`Lagna sign anchored by ${k03Authority.functionalOrientationProfiles.Ascendant?.lagnaSign ?? 'unknown'}`],
        constrainingPathways: [],
        criticalDependencies: lagneshId ? [lagneshId] : [],
        evidenceRefs: k02Asc?.dimensions.integrity?.supportedEvidenceIds ?? [],
        notes: ['Evaluated independently of Moon and Sun; AHI scalar intentionally omitted.'],
      };
    } else if (compId === 'lagnesh') {
      const k02Lag = lagneshSubj ? k02State.subjectStates[lagneshSubj] : undefined;
      components[compId] = {
        componentId: compId,
        status: lagneshId ? 'applicable_and_executed' : 'blocked_missing_inputs',
        entities: lagneshId ? [lagneshId] : [],
        supportingPathways: k02Lag?.dimensions.capacity?.status === 'evaluated' ? [`${lagneshSubj} capacity evaluated`] : [],
        constrainingPathways:
          (k02Lag?.overlays.conflict.conflictCount ?? 0) > 0 ? [`${lagneshSubj} has active conflict markers`] : [],
        criticalDependencies: lagneshId && d1Frame?.directDispositorByEntity[lagneshId] ? [d1Frame.directDispositorByEntity[lagneshId]!] : [],
        evidenceRefs: k02Lag?.dimensions.capacity?.supportedEvidenceIds ?? [],
        notes: [`Lagnesh=${lagneshSubj ?? 'unresolved'}`],
      };
    } else if (compId === 'ascendant_lagnesh') {
      components[compId] = {
        componentId: compId,
        status: lagneshId ? 'applicable_categorical_only' : 'blocked_missing_inputs',
        entities: lagneshId ? ['ascendant:Ascendant', lagneshId] : ['ascendant:Ascendant'],
        supportingPathways: lagneshId ? [`Ascendant -> Lagnesh (${lagneshSubj}) structural channel active`] : [],
        constrainingPathways: [],
        criticalDependencies: lagneshId ? [lagneshId] : [],
        evidenceRefs: ascProf?.sourceEvidenceIds ?? [],
        notes: ['Joint Ascendant-Lagnesh foundational dyad.'],
      };
    } else if (compId === 'kendra_network' || compId === 'trikona_network') {
      const targetHouses = compId === 'kendra_network' ? [1, 4, 7, 10] : [1, 5, 9];
      const lords = Array.from(
        new Set(
          Object.values(k03Authority.functionalOrientationProfiles)
            .filter((p) => (p.directHouseLordships?.ruledHouses ?? []).some((h) => targetHouses.includes(h)))
            .map((p) => `planet:${p.subject}`)
        )
      ).sort((a, b) => a.localeCompare(b));
      components[compId] = {
        componentId: compId,
        status: lords.length > 0 ? 'applicable_categorical_only' : 'unresolved',
        entities: [...targetHouses.map((h) => `house:vedic_lahiri:H${h}`), ...lords],
        supportingPathways: [`${compId} governed by ${lords.join(', ')}`],
        constrainingPathways: [],
        criticalDependencies: lords,
        evidenceRefs: [],
        notes: [`Covers houses ${targetHouses.map((h) => `H${h}`).join(', ')}.`],
      };
    } else if (compId === 'moon' || compId === 'sun') {
      const subj = compId === 'moon' ? 'Moon' : 'Sun';
      const eid = `planet:${subj}`;
      const rec = k02State.subjectStates[subj];
      const mod = k05Result.stateTransitions.byEntityId[eid];
      components[compId] = {
        componentId: compId,
        status: rec?.overlays.reliability.overallTrust === 'provisional' ? 'partially_executed' : 'applicable_and_executed',
        entities: [eid],
        supportingPathways: mod ? [`K05 condition: ${mod.resultingState.operating_condition.qualitativeClass}`] : [],
        constrainingPathways:
          rec?.overlays.reliability.overallTrust === 'provisional'
            ? [`${subj} reliability capped provisional`]
            : [],
        criticalDependencies: d1Frame?.directDispositorByEntity[eid] ? [d1Frame.directDispositorByEntity[eid]!] : [],
        evidenceRefs: rec?.dimensions.capacity?.supportedEvidenceIds ?? [],
        notes: [`${subj} kept strictly distinct from Ascendant and opposite luminary.`],
      };
    } else if (compId === 'd9_foundation') {
      const d9Frame = k04Relational.dispositorAnalysis.frames['vedic_lahiri:D9'];
      components[compId] = {
        componentId: compId,
        status: d9Frame ? 'applicable_categorical_only' : 'blocked_missing_inputs',
        entities: ['frame:vedic_lahiri:D9'],
        supportingPathways: d9Frame ? [`D9 Navamsa dispositor basins=${d9Frame.terminalBasins.length}`] : [],
        constrainingPathways: [],
        criticalDependencies: [],
        evidenceRefs: [],
        notes: ['D9 foundation preserved separately from D1; no cross-frame scalar blend.'],
      };
    } else if (compId === 'foundational_dependencies') {
      const chain = ascProf?.properties.depth.chainPathEntityIds ?? [];
      components[compId] = {
        componentId: compId,
        status: chain.length > 0 ? 'applicable_and_executed' : 'unresolved',
        entities: chain,
        supportingPathways: [],
        constrainingPathways: [],
        criticalDependencies: chain.slice(1),
        evidenceRefs: ascProf?.sourceEvidenceIds ?? [],
        notes: [`Ascendant-Lagnesh dispositor chain: ${chain.join(' -> ')}`],
      };
    } else {
      // foundational_modifications
      const mods = (['ascendant:Ascendant', 'planet:Moon', 'planet:Sun', ...(lagneshId ? [lagneshId] : [])]).flatMap(
        (eid) => k05Result.stateTransitions.byEntityId[eid]?.modificationHistory.map((m) => `${eid}:${m.ruleRef.ruleId}`) ?? []
      );
      components[compId] = {
        componentId: compId,
        status: 'applicable_categorical_only',
        entities: ['ascendant:Ascendant', 'planet:Moon', 'planet:Sun'],
        supportingPathways: [],
        constrainingPathways: mods,
        criticalDependencies: [],
        evidenceRefs: [],
        notes: [`${mods.length} K05 modification(s) attached to foundational anchors.`],
      };
    }
  }

  return {
    components,
    ascendantMoonSunKeptDistinct: true,
    ahiComputed: false,
    overallFoundationalPattern: `Lagna governed by ${lagneshSubj ?? 'unresolved'}; Ascendant, Moon & Sun evaluated distinctly without AHI aggregation.`,
  };
}

// ============================================================================
// S09 — Configuration Architecture Intelligence
// ============================================================================

export function computeS09ConfigurationArchitecture(params: {
  k05Result: AnalyticalKernelK05InteractionResult;
}): ConfigurationArchitectureRecord {
  const { k05Result } = params;
  const qualifiedConfigurations: ConfigurationArchitectureRecord['qualifiedConfigurations'] = [];
  const excludedInvalidConfigurationIds: string[] = [];

  for (const cfg of k05Result.configurationIntegrityRecords) {
    if (cfg.qualification.result === false) {
      excludedInvalidConfigurationIds.push(cfg.configurationEntityId);
      continue;
    }
    const participants = cfg.participantCondition.participants.map((p) => p.entityId);
    qualifiedConfigurations.push({
      configurationEntityId: cfg.configurationEntityId,
      name: cfg.name,
      configurationKind: cfg.configurationType,
      qualificationStatus: cfg.qualification.result === true ? 'qualified' : 'indeterminate',
      participants,
      sharedCriticalDependencies: cfg.dependencyExposure.sharedDependencies,
      levels: {
        qualification: `${cfg.qualification.result} (${cfg.qualification.formulaKind})`,
        individual_integrity: `${cfg.participantCondition.participants.length} participants (${cfg.participantCondition.compromisedParticipantIds.length} compromised)`,
        internal_structure: cfg.structuralSignificance.rolesSummary,
        external_dependency: `SCCs=[${cfg.dependencyExposure.sccIds.join(',')}], inCycle=${cfg.dependencyExposure.inCycleBasin}`,
        systemic_significance: `${cfg.structuralSignificance.emergentCategory}; YSI/DSI not computed`,
      },
    });
  }

  // Group qualified yogas sharing participant cores into Yoga Clusters (preventing repeated evidence inflation)
  const clustersByKey = new Map<string, YogaClusterRecord>();
  for (const qcfg of qualifiedConfigurations) {
    if (qcfg.configurationKind.includes('dosha')) continue;
    const coreKey = [...qcfg.participants].sort((a, b) => a.localeCompare(b)).slice(0, 2).join('|') || qcfg.configurationEntityId;
    const existing = clustersByKey.get(coreKey);
    if (existing) {
      existing.memberConfigurationIds.push(qcfg.configurationEntityId);
      existing.memberNames.push(qcfg.name);
    } else {
      clustersByKey.set(coreKey, {
        clusterId: `ycluster_${fastIdHex(coreKey).slice(0, 10)}`,
        sharedCoreEntities: coreKey.split('|').filter(Boolean),
        memberConfigurationIds: [qcfg.configurationEntityId],
        memberNames: [qcfg.name],
        independentMechanismCount: 1,
        repeatedEvidenceInflationBlocked: true,
      });
    }
  }

  const doshaRecords = k05Result.configurationIntegrityRecords.filter(
    (c) => c.configurationType.includes('dosha') && c.qualification.result !== false
  );
  const doshaConstraintNetwork: DoshaConstraintNetwork = {
    activeDoshaIds: doshaRecords.map((d) => d.configurationEntityId),
    affectedEntities: Array.from(
      new Set(doshaRecords.flatMap((d) => d.participantCondition.participants.map((p) => p.entityId)))
    ).sort((a, b) => a.localeCompare(b)),
    cancelledOrCompensatedDoshaIds: k05Result.cancellationVsCompensationRecords
      .filter((r) => r.targetEntity.type === 'dosha' || r.ruleId.includes('DOSHA'))
      .map((r) => r.targetEntity.id),
    residualConstraintPathways: doshaRecords.flatMap((d) => d.purity.afflictionFlags),
  };

  return {
    qualifiedConfigurations,
    excludedInvalidConfigurationIds,
    yogaClusters: Array.from(clustersByKey.values()),
    doshaConstraintNetwork,
    configurationDependencyMatrix: qualifiedConfigurations.map((q) => ({
      configurationId: q.configurationEntityId,
      dependsOnEntityIds: Array.from(new Set([...q.participants, ...q.sharedCriticalDependencies])).sort((a, b) =>
        a.localeCompare(b)
      ),
    })),
    ysiComputed: false,
    dsiComputed: false,
  };
}

// ============================================================================
// S10, S11, S12, S13 & §22 Competing Axes
// ============================================================================

export function computeS10ToS13AndCompetingAxes(params: {
  k01Repo: AnalyticalEvidenceRepository;
  k02State: AnalyticalKernelK02StateResult;
  k04Relational: K04RelationalIntelligenceResult;
  k05Result: AnalyticalKernelK05InteractionResult;
  projections: Record<K06ProjectionId, K06ProjectionGraph>;
  options?: EvaluateK06StructuralOptions;
}): {
  reinforcementRecords: StructuralReinforcementRecord[];
  constraints: StructuralConstraintRecord[];
  structuralBalanceProfiles: StructuralBalanceProfile[];
  divisionalArchitecture: CrossVargaArchitectureProfile;
  competingAxesForK07: K06CompetingAxesForK07;
} {
  const { k01Repo, k02State, k04Relational, k05Result, projections, options } = params;

  // S10: Proposition-scoped Reinforcement (5 categories, preventing D10 career != marriage leakage)
  const reinforcementRecords: StructuralReinforcementRecord[] = [];
  for (const r of k05Result.reinforcementRecords) {
    const category =
      r.reinforcementChannel === 'd9_vargottama_alignment'
        ? 'cross_divisional'
        : r.reinforcementChannel === 'parivartana_exchange' || r.reinforcementChannel === 'benefic_drishti'
        ? 'relational'
        : 'local';
    reinforcementRecords.push({
      reinforcementId: `s10_${fastIdHex(`${r.recordId}|${category}`).slice(0, 14)}`,
      targetEntityId: r.targetEntity.id,
      propositionScope: `planetary_condition:${r.targetEntity.name}:vedic_lahiri`,
      category,
      methodology: 'vedic_parashari',
      supportingPathways: [r.directionNote],
      evidenceRefs: r.sourceEvidenceIds,
      crossDomainAutoConflationBlocked: true,
    });
  }
  for (const cfg of k05Result.configurationIntegrityRecords) {
    if (cfg.qualification.result === true) {
      reinforcementRecords.push({
        reinforcementId: `s10_cfg_${fastIdHex(cfg.configurationEntityId).slice(0, 12)}`,
        targetEntityId: cfg.configurationEntityId,
        propositionScope: `configuration_manifestation:${cfg.name}`,
        category: 'configurational',
        methodology: 'vedic_parashari',
        supportingPathways: cfg.potency.supportingStrengthNotes,
        evidenceRefs: cfg.envelope.evidenceIds,
        crossDomainAutoConflationBlocked: true,
      });
    }
  }

  // S11: Structural Constraints (6 scopes, auto-cascading blocked)
  const constraints: StructuralConstraintRecord[] = [];
  for (const att of k05Result.attenuationRecords) {
    constraints.push({
      constraintId: `s11_${fastIdHex(att.recordId).slice(0, 14)}`,
      targetEntityId: att.targetEntity.id,
      scope:
        att.attenuationKind === 'enemy_maitri_or_malefic_conjunction'
          ? 'relational'
          : 'local',
      sourceLimitation: att.attenuationKind,
      exposureMechanism: `K05 ${att.ruleId} (original baseline preserved; auto-cascading blocked)`,
      autoCascadingBlocked: true,
      evidenceRefs: att.sourceEvidenceIds,
    });
  }
  for (const cyc of k05Result.dependencyTransmissionRecords.cyclicDispositorSafeguards) {
    for (const m of cyc.members) {
      constraints.push({
        constraintId: `s11_dep_${fastIdHex(`${cyc.sccId}|${m}`).slice(0, 12)}`,
        targetEntityId: m,
        scope: 'dependency',
        sourceLimitation: 'cyclic_dispositor_scc_unresolved_transmission',
        exposureMechanism: 'K05 §21 first-order dependency boundary (zero recursive propagation)',
        autoCascadingBlocked: true,
        evidenceRefs: [],
      });
    }
  }

  // S12: Structural Balance & Polarisation using R07 `distribution_statistics`
  const structuralBalanceProfiles: StructuralBalanceProfile[] = [];
  const houseSeriesLabels = Array.from({ length: 12 }, (_, i) => `H${i + 1}`);
  const govProj = projections.domain_influence;
  const houseConnectionCounts = houseSeriesLabels.map(
    (h) => govProj.inDegreeByNode[`house:vedic_lahiri:${h}`] ?? govProj.inDegreeByNode[`house:${h}`] ?? 0
  );

  const buildBalanceFromSeries = (
    metricLabel: string,
    seriesLabels: string[],
    values: number[]
  ): StructuralBalanceProfile => {
    const distRes = evaluateRuleMathModel('distribution_statistics', null, { values });
    const st = distRes.r07Output?.distributionStats;
    const mean = st?.mean ?? 0;
    const popSd = st?.populationSd ?? 0;
    const cv = mean > 0 ? popSd / mean : 0;
    return {
      metricLabel,
      seriesLabels,
      values,
      mean,
      populationSd: popSd,
      percentileSpreadP90MinusP10: st?.percentileSpreadP90MinusP10 ?? 0,
      shannonEntropy: st?.shannonEntropy ?? 0,
      concentrationIndex: st?.concentrationIndex ?? 0,
      minValue: st?.min ?? 0,
      maxValue: st?.max ?? 0,
      polarisationClassification:
        popSd >= 20 || cv >= 0.75
          ? 'high_polarisation'
          : popSd >= 10 || cv >= 0.25
          ? 'moderate_spread'
          : 'relatively_uniform',
      balanceImpliesFavourability: false,
    };
  };

  structuralBalanceProfiles.push(
    buildBalanceFromSeries(
      'D1_house_inbound_connection_distribution',
      houseSeriesLabels,
      houseConnectionCounts
    )
  );
  for (const probe of options?.syntheticDistributionProbes ?? []) {
    structuralBalanceProfiles.push(
      buildBalanceFromSeries(probe.label, probe.seriesLabels, probe.values)
    );
  }

  // S13: Cross-Divisional Architecture Matrix (D1, D9, D10, D7, D12, etc. — zero equal voting)
  const vargaEvidence = k01Repo.natalEvidence.filter((e) => e.observation.code === 'VEDIC_VARGA_PLACEMENT');
  const framesFound = new Set<string>(['D1']);
  for (const ev of vargaEvidence) {
    const divM = ev.measurements.find((m) => m.metric === 'division')?.value;
    if (typeof divM === 'string' && divM) framesFound.add(divM);
  }
  const preferredOrder = ['D1', 'D9', 'D10', 'D7', 'D12'];
  const framesEvaluated = Array.from(framesFound).sort((a, b) => {
    const ia = preferredOrder.indexOf(a);
    const ib = preferredOrder.indexOf(b);
    if (ia >= 0 && ib >= 0) return ia - ib;
    if (ia >= 0) return -1;
    if (ib >= 0) return 1;
    return a.localeCompare(b);
  });

  const matrixByPlanet: Record<string, Record<string, CrossVargaPlanetCell>> = {};
  const divisionalContrasts: CrossVargaArchitectureProfile['divisionalContrasts'] = [];

  for (const subj of CLASSICAL_SEVEN) {
    matrixByPlanet[subj] = {};
    const d1DigEv = k01Repo.natalEvidence.find(
      (e) => e.subject.id === subj && e.observation.code === 'VEDIC_D1_DIGNITY'
    );
    const d1SignEv = k01Repo.natalEvidence.find(
      (e) => e.subject.id === subj && e.observation.code === 'VEDIC_D1_SIGN_HOUSE_PLACEMENT'
    );
    const d1Dig = String(d1DigEv?.measurements.find((m) => m.metric === 'dignity')?.value ?? '');
    const d1Class = classifyDignityQualitative(d1Dig || null);
    const d1Disp = k04Relational.dispositorAnalysis.frames['vedic_lahiri']?.directDispositorByEntity[`planet:${subj}`] ?? null;

    matrixByPlanet[subj]['D1'] = {
      frame: 'D1',
      sign: (d1SignEv?.measurements.find((m) => m.metric === 'sign')?.value as string) ?? null,
      house: (d1SignEv?.measurements.find((m) => m.metric === 'house')?.value as number) ?? null,
      dignityClass: d1Dig || null,
      qualitativeClassification: d1Class,
      dispositorEntityId: d1Disp,
    };

    for (const div of framesEvaluated) {
      if (div === 'D1') continue;
      const ev = vargaEvidence.find(
        (e) => e.subject.id === subj && e.measurements.some((m) => m.metric === 'division' && m.value === div)
      );
      const rawDig = (ev?.measurements.find((m) => m.metric === 'dignity')?.value as string) ?? null;
      const sign = (ev?.measurements.find((m) => m.metric === 'sign')?.value as string) ?? null;
      const house = (ev?.measurements.find((m) => m.metric === 'house')?.value as number) ?? null;
      const signIdx = sign ? (SIGNS as readonly string[]).indexOf(sign) : -1;
      const dig = rawDig ?? (signIdx >= 0 ? getDignity(subj, signIdx) : null);
      const qClass = dig ? classifyDignityQualitative(dig) : sign ? 'neutral' : 'unavailable';
      const divFrameDisp =
        k04Relational.dispositorAnalysis.frames[`vedic_lahiri:${div}`]?.directDispositorByEntity[`planet:${subj}`] ?? null;

      matrixByPlanet[subj][div] = {
        frame: div,
        sign,
        house,
        dignityClass: dig,
        qualitativeClassification: qClass,
        dispositorEntityId: divFrameDisp,
      };

      if (
        (d1Class === 'constrained' && qClass === 'favourable') ||
        (d1Class === 'favourable' && qClass === 'constrained')
      ) {
        divisionalContrasts.push({
          planet: subj,
          d1Class,
          targetFrame: div,
          targetClass: qClass,
          contrastNote: `${subj} contrasts between D1 (${d1Class}) and ${div} (${qClass}); both preserved independently without scalar averaging.`,
        });
      }
    }
  }

  // §22 Competing Axes Retention for K07
  const competingEntities: K06CompetingAxisEntityEntry[] = PLANETARY_STATE_SUBJECTS.map((subj) => {
    const eid = subjectEntityId(subj);
    const compProf = k05Result.competitionProfiles.find((c) => c.targetEntity.id === eid);
    const supp = [
      ...(compProf?.supportingChannels.map((c) => `${c.sourceMechanism}: ${c.description}`) ?? []),
      ...reinforcementRecords.filter((r) => r.targetEntityId === eid).flatMap((r) => r.supportingPathways),
    ];
    const cons = [
      ...(compProf?.constrainingChannels.map((c) => `${c.sourceMechanism}: ${c.description}`) ?? []),
      ...constraints.filter((c) => c.targetEntityId === eid).map((c) => `${c.scope}: ${c.sourceLimitation}`),
    ];
    const uniqueSupp = Array.from(new Set(supp));
    const uniqueCons = Array.from(new Set(cons));

    const highSupp = uniqueSupp.length >= 2;
    const highCons = uniqueCons.length >= 2 || (uniqueCons.length >= 1 && compProf?.hasSimultaneousTension === true);
    const diagnosticQuadrant: K06CompetingQuadrant =
      highSupp && highCons
        ? 'strong_competing_forces'
        : highSupp
        ? 'support_dominant'
        : highCons
        ? 'constraint_dominant'
        : uniqueCons.length > uniqueSupp.length
        ? 'constraint_dominant'
        : uniqueSupp.length > 0
        ? 'support_dominant'
        : 'limited_influence';

    return {
      entityId: eid,
      supportingPathways: uniqueSupp,
      constrainingPathways: uniqueCons,
      diagnosticQuadrant,
      collapsedToNetScore: false,
    };
  });

  return {
    reinforcementRecords,
    constraints,
    structuralBalanceProfiles,
    divisionalArchitecture: {
      framesEvaluated,
      matrixByPlanet,
      divisionalContrasts,
      equalVargaVotingForbidden: true,
    },
    competingAxesForK07: {
      entities: competingEntities,
      readyForK07ConflictAnalysis: true,
    },
  };
}
