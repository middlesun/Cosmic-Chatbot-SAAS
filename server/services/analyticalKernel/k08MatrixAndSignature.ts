/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — K08 Matrix, NDS & Projection Engine
 *
 * Implements Phase 2 of DEV07 (K08 v1.0: DLI10, DLI12–DLI13, DLI15–DLI16, §§15–20, §§23–25, §§30–45):
 *  - Alternative Pathway Intelligence & Jaccard Evidence Overlap Matrix (DLI12, §17, §34)
 *  - Functional Dependency Concentration & Resilience Profile (DLI10, §15, §35)
 *  - 9 Life Domains + Subfunction Proposition Matrices + Domain–Planet Matrix (DLI13, §§18–20)
 *  - Potential–Deliverability Matrix preserving dual channels D = (D_S, D_C) (§§30–32)
 *  - Functional Stress Testing across 5 legitimate assumption scenarios (§36, DM09)
 *  - Natal Planetary Period Deliverability Dossiers (DLI15, §§23–24 — strictly non-chronological)
 *  - Contextual Manifestation Readiness non-astrological contract boundary (DLI16, §25)
 *  - 12-Collection Natal Deliverability Signature (NDS §37) & 12 Descriptive Fingerprints (§38)
 *  - All 20 Chart Intelligence Backend Projections (§45) & 3-Tier Compression (`tier1 < tier2 < tier3`)
 *
 * Pure TypeScript / Web-standard implementation (ZERO `node:*` built-ins; Cloudflare Workers safe).
 * ZERO LLM calls, ZERO live/paid API calls, ZERO database writes, ZERO upstream mutation.
 */

import type { AnalyticalKernelK01ToK07Bundle } from './k05k07Pipeline';
import type { K06LifeDomain } from './k06Types';
import { isKernelInvariantChecksEnabled, sha256Hex } from './lineage';
import type { Q07Q08CombinedPackageResult } from './q07q08Pipeline';
import { evaluateK08CoreDeliverability } from './k08CoreDeliverability';
import { assertRegisteredR05Rule, resolveR05DeliverabilityStatusFromComponents } from './r05DeliverabilityRegistry';
import {
  K08_BACKEND_PRODUCT_IDS,
  K08_DOMAIN_IDS,
  K08_FINGERPRINT_IDS,
  K08_SCHEMA_VERSION,
  type ContextualManifestationReadinessContract,
  type DeliverabilityStatus,
  type FunctionalExpressionPathway,
  type K08BackendProductId,
  type K08CompleteDeliverabilityResult,
  type K08CoreDeliverabilityResult,
  type K08DeliverabilityFingerprintId,
  type K08DependencyConcentrationSummary,
  type K08DomainDeliverabilityProfile,
  type K08DomainId,
  type K08DomainPlanetMatrixCell,
  type K08FingerprintRecord,
  type K08PathwayOverlapPair,
  type K08PlanetaryPeriodDeliverabilityDossier,
  type K08StressScenarioResult,
  type K08SubfunctionCell,
  type K08ThreeTierOutputs,
  type NatalDeliverabilitySignature,
  type PlanetaryResponsibilityDeliverabilityProfile,
  type PossibilitySupportClassification,
  type PotentialDeliverabilityMatrixEntry,
  type PotentialDeliverabilityQuadrant,
} from './k08Types';
import { PLANETARY_STATE_SUBJECTS, type PlanetaryStateSubjectName } from './types';

export interface EvaluateK08CompleteInput {
  k01ToK07: AnalyticalKernelK01ToK07Bundle;
  q07q08: Q07Q08CombinedPackageResult;
  coreResult?: K08CoreDeliverabilityResult;
  /** Strictly read-only non-astrological life context metadata (DLI16 §25); never alters natal hash or PHI/NDS */
  contextMetadata?: Readonly<Record<string, unknown>> | null;
  productionLean?: boolean;
  laboratoryActive?: boolean;
}

const K08_PRODUCTION_BACKEND_KEYS = new Set<K08BackendProductId>([
  'yoga_deliverability_index',
  'dosha_deliverability_index',
  'functional_resilience_profile',
  'residual_constraint_explorer',
  'alternative_pathway_explorer',
  'domain_deliverability_matrices',
  'dependency_concentration_profile',
  'domain_planet_matrix',
]);

interface DomainBlueprint {
  domain: K08DomainId;
  primaryHouses: number[];
  naturalSignificators: PlanetaryStateSubjectName[];
  k06OverlapDomains: K06LifeDomain[];
  subfunctions: Array<{
    subfunctionId: string;
    label: string;
    houses: number[];
    karakas: PlanetaryStateSubjectName[];
    sensitiveDisclaimer?: string;
  }>;
}

const SENSITIVE_ADVISORY_NOTE =
  'Descriptive astrological structure only; never a medical, financial, legal, fertility, or relationship guarantee.';

const DOMAIN_BLUEPRINTS: readonly DomainBlueprint[] = [
  {
    domain: 'wealth',
    primaryHouses: [2, 11, 5, 9],
    naturalSignificators: ['Jupiter', 'Venus', 'Mercury'],
    k06OverlapDomains: ['wealth', 'career'],
    subfunctions: [
      { subfunctionId: 'wealth_income_generation', label: 'Income generation', houses: [11, 10, 2], karakas: ['Jupiter', 'Mercury'] },
      { subfunctionId: 'wealth_accumulation', label: 'Wealth accumulation', houses: [2, 11, 5], karakas: ['Jupiter', 'Venus'] },
      { subfunctionId: 'wealth_financial_stability', label: 'Financial stability', houses: [2, 4, 9], karakas: ['Jupiter', 'Saturn'], sensitiveDisclaimer: SENSITIVE_ADVISORY_NOTE },
      { subfunctionId: 'wealth_enterprise', label: 'Enterprise', houses: [3, 7, 10, 11], karakas: ['Mercury', 'Mars'], sensitiveDisclaimer: SENSITIVE_ADVISORY_NOTE },
      { subfunctionId: 'wealth_asset_acquisition', label: 'Asset acquisition', houses: [4, 2, 11], karakas: ['Venus', 'Mars', 'Moon'] },
      { subfunctionId: 'wealth_resource_retention', label: 'Resource retention', houses: [2, 12, 8], karakas: ['Saturn', 'Jupiter'], sensitiveDisclaimer: SENSITIVE_ADVISORY_NOTE },
    ],
  },
  {
    domain: 'career',
    primaryHouses: [10, 6, 1, 11],
    naturalSignificators: ['Sun', 'Saturn', 'Mercury', 'Mars'],
    k06OverlapDomains: ['career', 'wealth'],
    subfunctions: [
      { subfunctionId: 'career_employment', label: 'Employment', houses: [6, 10, 2], karakas: ['Saturn', 'Mercury'] },
      { subfunctionId: 'career_advancement', label: 'Advancement', houses: [10, 11, 9], karakas: ['Sun', 'Jupiter'] },
      { subfunctionId: 'career_leadership', label: 'Leadership', houses: [1, 10, 5], karakas: ['Sun', 'Mars'] },
      { subfunctionId: 'career_autonomy', label: 'Autonomy', houses: [1, 7, 10], karakas: ['Sun', 'Mars', 'Saturn'] },
      { subfunctionId: 'career_recognition', label: 'Recognition', houses: [10, 11, 9], karakas: ['Sun', 'Jupiter'] },
      { subfunctionId: 'career_enterprise', label: 'Enterprise', houses: [3, 7, 10], karakas: ['Mercury', 'Mars'] },
    ],
  },
  {
    domain: 'relationships',
    primaryHouses: [7, 5, 11, 2],
    naturalSignificators: ['Venus', 'Jupiter', 'Moon'],
    k06OverlapDomains: ['relationships', 'family'],
    subfunctions: [
      { subfunctionId: 'relationships_formation', label: 'Formation', houses: [7, 5, 1], karakas: ['Venus', 'Jupiter'], sensitiveDisclaimer: SENSITIVE_ADVISORY_NOTE },
      { subfunctionId: 'relationships_continuity', label: 'Continuity', houses: [7, 2, 4], karakas: ['Venus', 'Saturn'], sensitiveDisclaimer: SENSITIVE_ADVISORY_NOTE },
      { subfunctionId: 'relationships_cooperation', label: 'Cooperation', houses: [7, 3, 11], karakas: ['Mercury', 'Venus'] },
      { subfunctionId: 'relationships_intimacy', label: 'Intimacy', houses: [7, 8, 12], karakas: ['Venus', 'Moon'], sensitiveDisclaimer: SENSITIVE_ADVISORY_NOTE },
      { subfunctionId: 'relationships_shared_responsibilities', label: 'Shared responsibilities', houses: [7, 8, 2], karakas: ['Saturn', 'Venus'] },
    ],
  },
  {
    domain: 'education',
    primaryHouses: [4, 5, 9, 8],
    naturalSignificators: ['Mercury', 'Jupiter', 'Ketu'],
    k06OverlapDomains: ['education', 'creativity'],
    subfunctions: [
      { subfunctionId: 'education_learning', label: 'Learning', houses: [4, 2, 5], karakas: ['Mercury', 'Moon'] },
      { subfunctionId: 'education_formal_education', label: 'Formal education', houses: [4, 5, 9], karakas: ['Mercury', 'Jupiter'] },
      { subfunctionId: 'education_specialisation', label: 'Specialisation', houses: [5, 8, 9], karakas: ['Mercury', 'Saturn'] },
      { subfunctionId: 'education_research', label: 'Research', houses: [8, 5, 12], karakas: ['Ketu', 'Mercury', 'Saturn'] },
      { subfunctionId: 'education_application', label: 'Application', houses: [3, 5, 10], karakas: ['Mercury', 'Mars'] },
    ],
  },
  {
    domain: 'family',
    primaryHouses: [2, 4, 5],
    naturalSignificators: ['Moon', 'Jupiter', 'Venus'],
    k06OverlapDomains: ['family', 'relationships'],
    subfunctions: [
      { subfunctionId: 'family_household', label: 'Household', houses: [2, 4], karakas: ['Moon', 'Venus'] },
      { subfunctionId: 'family_responsibilities', label: 'Responsibilities', houses: [2, 4, 6], karakas: ['Saturn', 'Moon'] },
      { subfunctionId: 'family_children_indications', label: 'Children-related indications', houses: [5, 9, 2], karakas: ['Jupiter'], sensitiveDisclaimer: SENSITIVE_ADVISORY_NOTE },
    ],
  },
  {
    domain: 'creativity',
    primaryHouses: [5, 3, 1],
    naturalSignificators: ['Venus', 'Mercury', 'Jupiter', 'Moon'],
    k06OverlapDomains: ['creativity', 'education'],
    subfunctions: [
      { subfunctionId: 'creativity_expression', label: 'Expression', houses: [3, 5, 1], karakas: ['Venus', 'Mercury'] },
      { subfunctionId: 'creativity_artistic_mechanisms', label: 'Artistic mechanisms', houses: [5, 3, 2], karakas: ['Venus', 'Moon'] },
      { subfunctionId: 'creativity_innovation', label: 'Innovation', houses: [5, 11, 8], karakas: ['Rahu', 'Mercury'] },
      { subfunctionId: 'creativity_intellectual_production', label: 'Intellectual production', houses: [5, 3, 9], karakas: ['Jupiter', 'Mercury'] },
    ],
  },
  {
    domain: 'residence',
    primaryHouses: [4, 12, 9],
    naturalSignificators: ['Moon', 'Mars', 'Venus', 'Rahu'],
    k06OverlapDomains: ['family', 'wealth'],
    subfunctions: [
      { subfunctionId: 'residence_property', label: 'Property', houses: [4, 2, 11], karakas: ['Mars', 'Venus', 'Moon'] },
      { subfunctionId: 'residence_relocation', label: 'Relocation', houses: [4, 3, 9, 12], karakas: ['Moon', 'Rahu'] },
      { subfunctionId: 'residence_geographical_connections', label: 'Geographical connections', houses: [9, 12, 7], karakas: ['Rahu', 'Jupiter'] },
    ],
  },
  {
    domain: 'social_influence',
    primaryHouses: [11, 10, 9, 1],
    naturalSignificators: ['Sun', 'Jupiter', 'Saturn', 'Rahu'],
    k06OverlapDomains: ['career', 'wealth'],
    subfunctions: [
      { subfunctionId: 'social_networks', label: 'Networks', houses: [11, 3, 7], karakas: ['Mercury', 'Rahu', 'Jupiter'] },
      { subfunctionId: 'social_recognition', label: 'Recognition', houses: [10, 1, 11], karakas: ['Sun', 'Jupiter'] },
      { subfunctionId: 'social_institutional_participation', label: 'Institutional participation', houses: [9, 10, 11], karakas: ['Saturn', 'Jupiter', 'Sun'] },
    ],
  },
  {
    domain: 'spirituality',
    primaryHouses: [9, 12, 5, 8],
    naturalSignificators: ['Jupiter', 'Ketu', 'Saturn', 'Moon'],
    k06OverlapDomains: ['education'],
    subfunctions: [
      { subfunctionId: 'spirituality_philosophical_inquiry', label: 'Philosophical inquiry', houses: [9, 5], karakas: ['Jupiter', 'Ketu'] },
      { subfunctionId: 'spirituality_contemplation', label: 'Contemplation', houses: [12, 8, 4], karakas: ['Ketu', 'Saturn', 'Moon'] },
      { subfunctionId: 'spirituality_traditional_indications', label: 'Traditional indications', houses: [9, 12, 5], karakas: ['Jupiter', 'Ketu'] },
    ],
  },
] as const;

const HOUSE_TO_DOMAINS: Readonly<Record<number, K08DomainId[]>> = (() => {
  const map: Record<number, Set<K08DomainId>> = {};
  for (let h = 1; h <= 12; h += 1) map[h] = new Set();
  for (const bp of DOMAIN_BLUEPRINTS) {
    for (const h of bp.primaryHouses) {
      map[h]?.add(bp.domain);
    }
  }
  const out: Record<number, K08DomainId[]> = {};
  for (let h = 1; h <= 12; h += 1) out[h] = Array.from(map[h]);
  return out;
})();

const PERIOD_LORDS: readonly PlanetaryStateSubjectName[] = [
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
  'Rahu',
  'Ketu',
] as const;

function utf8ByteLength(value: unknown): number {
  return new TextEncoder().encode(JSON.stringify(value)).length;
}

function classifyPossibilitySupport(
  status: DeliverabilityStatus,
  supportingCount: number,
  constrainingCount: number,
  alternativeCount: number
): PossibilitySupportClassification {
  if (status === 'indeterminate' || status === 'not_applicable') return 'indeterminate';
  if (status === 'constrained') return 'constrained';
  if (status === 'conditional') return 'conditionally_supported';
  if (status === 'mixed') return 'mixed';
  if (supportingCount >= 3 && constrainingCount <= 1 && alternativeCount > 0) {
    return 'strongly_supported';
  }
  if (supportingCount > 0) return 'supported';
  return 'weakly_supported';
}

function derivePotentialDeliverabilityQuadrant(
  potentialTier: PotentialDeliverabilityMatrixEntry['potentialTier'],
  status: DeliverabilityStatus
): PotentialDeliverabilityQuadrant {
  if (potentialTier === 'indeterminate' || status === 'indeterminate' || status === 'not_applicable') {
    return 'indeterminate';
  }
  const highDeliverability = status === 'established' || status === 'supported';
  if (potentialTier === 'high') {
    return highDeliverability ? 'aligned_potential' : 'constrained_potential';
  }
  if (potentialTier === 'moderate') {
    return highDeliverability ? 'aligned_potential' : 'constrained_potential';
  }
  return highDeliverability ? 'efficient_expression' : 'limited_mechanism';
}

function downgradeStatus(status: DeliverabilityStatus): DeliverabilityStatus {
  if (status === 'established' || status === 'supported') return 'conditional';
  if (status === 'mixed' || status === 'conditional') return 'constrained';
  return status;
}

function computePathwayOverlapPairs(
  pathways: readonly FunctionalExpressionPathway[]
): K08PathwayOverlapPair[] {
  const pairs: K08PathwayOverlapPair[] = [];
  for (let i = 0; i < pathways.length; i += 1) {
    for (let j = i + 1; j < pathways.length; j += 1) {
      const a = pathways[i];
      const b = pathways[j];
      const setA = new Set(a.evidenceRefs);
      const setB = new Set(b.evidenceRefs);
      const sharedEvidenceIds = a.evidenceRefs.filter((id) => setB.has(id));
      const unionSize = new Set([...setA, ...setB]).size;
      const jaccard = unionSize > 0 ? Number((sharedEvidenceIds.length / unionSize).toFixed(4)) : 0;

      const mandA = new Set([...a.mandatoryComponentRefs, ...a.sharedDependencyRefs]);
      const sharedMandatory = [...new Set([...b.mandatoryComponentRefs, ...b.sharedDependencyRefs])].filter((m) =>
        mandA.has(m)
      );

      // Only preserve meaningful pairs (shared evidence, shared mandatory dependencies, or shared domain overlap)
      const houseA = Number(a.propositionRef.split(':')[1] ?? '0');
      const houseB = Number(b.propositionRef.split(':')[1] ?? '0');
      const domainsA = new Set(HOUSE_TO_DOMAINS[houseA] ?? []);
      const sharesDomain = (HOUSE_TO_DOMAINS[houseB] ?? []).some((d) => domainsA.has(d));

      if (!sharesDomain && sharedEvidenceIds.length === 0 && sharedMandatory.length === 0) {
        continue;
      }

      let alternativeKind: K08PathwayOverlapPair['alternativeKind'] = 'complementary';
      if (jaccard >= 0.65 || (sharedMandatory.length > 0 && jaccard >= 0.35)) {
        alternativeKind = 'apparent_duplicate';
      } else if (a.targetFunctionRef === b.targetFunctionRef) {
        alternativeKind = 'equivalent';
      } else {
        alternativeKind = 'complementary';
      }

      const independentRedundancy =
        alternativeKind !== 'apparent_duplicate' &&
        sharedMandatory.length === 0 &&
        a.qualificationStatus === 'satisfied' &&
        b.qualificationStatus === 'satisfied' &&
        a.deliverabilityStatus !== 'constrained' &&
        b.deliverabilityStatus !== 'constrained';

      pairs.push({
        pathwayAId: a.id,
        pathwayBId: b.id,
        jaccardEvidenceOverlap: jaccard,
        sharedEvidenceIds,
        sharedMandatoryDependencies: sharedMandatory,
        alternativeKind,
        independentRedundancyContributed: independentRedundancy,
      });
    }
  }
  return pairs;
}

export function evaluateK08Complete(
  input: EvaluateK08CompleteInput
): K08CompleteDeliverabilityResult {
  assertRegisteredR05Rule('R05_DELIV_ALTERNATIVE_PATHWAY_INDEPENDENCE');
  assertRegisteredR05Rule('R05_DELIV_TEMPORAL_CONTEXT_QUARANTINE');
  assertRegisteredR05Rule('R05_DELIV_ORIENTATION_SEPARATION');

  const core =
    input.coreResult ??
    evaluateK08CoreDeliverability({
      k01ToK07: input.k01ToK07,
      q07q08: input.q07q08,
    });

  const { k01ToK07, q07q08 } = input;
  const q07 = q07q08.q07ComparativeAndComposite;
  const q08 = q07q08.q08DependabilityAndScenarios;
  const k05 = k01ToK07.k05Interaction;
  const k06 = k01ToK07.k06Structural;

  // =========================================================================
  // 1. Pathway Overlap Matrix & Independence (DLI12, §17, §34)
  // =========================================================================
  const pathwayOverlaps = computePathwayOverlapPairs(core.functionalExpressionPathways);

  const independentAlternativesByPathway = new Map<string, string[]>();
  for (const p of core.functionalExpressionPathways) {
    independentAlternativesByPathway.set(p.id, []);
  }
  for (const pair of pathwayOverlaps) {
    if (pair.independentRedundancyContributed) {
      independentAlternativesByPathway.get(pair.pathwayAId)?.push(pair.pathwayBId);
      independentAlternativesByPathway.get(pair.pathwayBId)?.push(pair.pathwayAId);
    }
  }

  // =========================================================================
  // 2. Functional Dependency Concentration (DLI10, §15, §35)
  // =========================================================================
  const dependencyMap = new Map<string, { pathwayIds: Set<string>; houses: Set<number> }>();
  for (const p of core.functionalExpressionPathways) {
    const hNum = Number(p.propositionRef.split(':')[1] ?? '0');
    const deps = new Set<string>([...p.dependencyRefs, ...p.sharedDependencyRefs]);
    for (const d of deps) {
      const clean = d.replace(/^planet[:_]/i, '');
      const entry = dependencyMap.get(clean) ?? { pathwayIds: new Set(), houses: new Set() };
      entry.pathwayIds.add(p.id);
      if (hNum >= 1 && hNum <= 12) entry.houses.add(hNum);
      dependencyMap.set(clean, entry);
    }
  }

  const totalPathwaysCount = Math.max(1, core.functionalExpressionPathways.length);
  const dependencyConcentrations: K08DependencyConcentrationSummary[] = Array.from(
    dependencyMap.entries()
  )
    .map(([depRef, meta]) => {
      const depDomains = Array.from(
        new Set(Array.from(meta.houses).flatMap((h) => HOUSE_TO_DOMAINS[h] ?? []))
      );
      const matchingProfs = core.responsibilityProfilesByPlanet[depRef] ?? [];
      const conditionStatus: DeliverabilityStatus =
        matchingProfs.length === 0
          ? 'indeterminate'
          : matchingProfs.some((r) => r.deliverabilityStatus === 'constrained')
            ? 'constrained'
            : matchingProfs.some((r) => r.deliverabilityStatus === 'conditional')
              ? 'conditional'
              : matchingProfs.some((r) => r.deliverabilityStatus === 'mixed')
                ? 'mixed'
                : 'supported';
      const dependentIds = Array.from(meta.pathwayIds);
      const replaceable = dependentIds.some(
        (pid) => (independentAlternativesByPathway.get(pid)?.length ?? 0) > 0
      );
      return {
        sharedDependencyRef: depRef,
        dependentPathwayIds: dependentIds,
        dependentDomains: depDomains,
        concentrationShare: Number((dependentIds.length / totalPathwaysCount).toFixed(4)),
        conditionStatus,
        replaceableByAlternative: replaceable,
        noApprovedFdcFormulaNote:
          'K08 §35: No approved scalar FDC formula; concentration reported alongside condition, role, and replaceability.',
      };
    })
    .sort((a, b) => b.concentrationShare - a.concentrationShare || a.sharedDependencyRef.localeCompare(b.sharedDependencyRef));

  // =========================================================================
  // 3. Domain Deliverability & Proposition Subfunctions (DLI13, §§18–19)
  // =========================================================================
  const domainDeliverability = {} as Record<K08DomainId, K08DomainDeliverabilityProfile>;

  for (const bp of DOMAIN_BLUEPRINTS) {
    const subfunctions: K08SubfunctionCell[] = bp.subfunctions.map((sf) => {
      const relevantResps = core.planetaryResponsibilityProfiles.filter(
        (r) =>
          (r.responsibilityKind === 'house_lord' &&
            r.governedHouseNumber !== null &&
            sf.houses.includes(r.governedHouseNumber)) ||
          (r.responsibilityKind === 'natural_karaka' && sf.karakas.includes(r.subject))
      );

      const housePathways = core.functionalExpressionPathways.filter((p) => {
        const hNum = Number(p.propositionRef.split(':')[1] ?? '0');
        return sf.houses.includes(hNum);
      });

      const supportingPathwayRefs = housePathways
        .filter((p) => p.orientation === 'supporting' || p.supportingFindingRefs.length > 0)
        .map((p) => p.id);
      const constrainingPathwayRefs = housePathways
        .filter((p) => p.orientation === 'constraining' || p.constrainingFindingRefs.length > 0)
        .map((p) => p.id);
      const alternativePathwayRefs = Array.from(
        new Set(
          housePathways.flatMap((p) => [
            ...p.alternativeComponentRefs,
            ...(independentAlternativesByPathway.get(p.id) ?? []),
          ])
        )
      );

      const prereqRefs = Array.from(
        new Set(
          core.prerequisiteLedger.records
            .filter((pre) =>
              sf.houses.some((h) => pre.targetRef.includes(`H${h}`) || pre.affectedFunctionRefs.some((f) => f.includes(`house_${h}`))) ||
              relevantResps.some((r) => pre.label.includes(r.subject))
            )
            .map((pre) => pre.id)
        )
      );

      const hasSupp =
        supportingPathwayRefs.length > 0 ||
        relevantResps.some((r) => r.deliverabilityStatus === 'supported' || r.deliverabilityStatus === 'established');
      const hasCons =
        constrainingPathwayRefs.length > 0 ||
        relevantResps.some((r) => r.deliverabilityStatus === 'constrained' || r.constrainingMechanismRefs.length > 0);
      const primaryHouseNum = sf.houses[0];
      const primaryHousePathway = housePathways.find(
        (p) => Number(p.propositionRef.split(':')[1] ?? '0') === primaryHouseNum
      );
      const conditionalHousesCount = housePathways.filter(
        (p) => p.qualificationStatus === 'conditional' || p.deliverabilityStatus === 'conditional'
      ).length;
      const hasHardFail =
        relevantResps.length > 0 &&
        relevantResps.every((r) => r.deliverabilityStatus === 'constrained') &&
        alternativePathwayRefs.length === 0;
      const hasCondGate =
        primaryHousePathway?.qualificationStatus === 'conditional' ||
        primaryHousePathway?.deliverabilityStatus === 'conditional' ||
        (housePathways.length > 0 && conditionalHousesCount > housePathways.length / 2);
      const hasIndet = relevantResps.length === 0 && housePathways.length === 0;

      const status = resolveR05DeliverabilityStatusFromComponents({
        hasQualifiedSupporting: hasSupp,
        hasQualifiedConstraining: hasCons,
        hasHardMandatoryFailure: hasHardFail,
        hasConditionalGate: hasCondGate,
        hasIndeterminateEvidence: hasIndet,
        hasIndependentAlternative: alternativePathwayRefs.length > 0,
      });

      const totalSupportSignals = supportingPathwayRefs.length + relevantResps.reduce((acc, r) => acc + r.supportingMechanismRefs.length, 0);
      const totalConstraintSignals = constrainingPathwayRefs.length + relevantResps.reduce((acc, r) => acc + r.constrainingMechanismRefs.length, 0);

      return {
        domain: bp.domain,
        subfunctionId: sf.subfunctionId,
        label: sf.label,
        primaryHouses: sf.houses,
        significatorEntities: sf.karakas,
        responsibilityIds: relevantResps.map((r) => r.responsibilityId),
        supportingPathwayRefs,
        constrainingPathwayRefs,
        alternativePathwayRefs,
        prerequisiteRefs: prereqRefs,
        deliverabilityStatus: status,
        supportChannelSummary: `${totalSupportSignals} supporting signal(s) across ${supportingPathwayRefs.length} pathway(s)`,
        constraintChannelSummary: `${totalConstraintSignals} constraining signal(s) across ${constrainingPathwayRefs.length} pathway(s)`,
        possibilitySupport: classifyPossibilitySupport(
          status,
          totalSupportSignals,
          totalConstraintSignals,
          alternativePathwayRefs.length
        ),
        disclaimers: sf.sensitiveDisclaimer ? [sf.sensitiveDisclaimer] : [],
      };
    });

    const domainCdrs = core.configurationDeliverabilityRecords.filter((cdr) =>
      cdr.supportingDomainTargets.some((subj) => {
        const resps = core.responsibilityProfilesByPlanet[subj] ?? [];
        return resps.some(
          (r) => r.governedHouseNumber !== null && bp.primaryHouses.includes(r.governedHouseNumber)
        ) || bp.naturalSignificators.includes(subj as PlanetaryStateSubjectName);
      })
    );

    const supportingArchitectureRefs = Array.from(
      new Set([
        ...subfunctions.flatMap((sf) => sf.supportingPathwayRefs),
        ...domainCdrs.filter((c) => c.orientation === 'supporting').map((c) => c.cdrId),
      ])
    );
    const constrainingArchitectureRefs = Array.from(
      new Set([
        ...subfunctions.flatMap((sf) => sf.constrainingPathwayRefs),
        ...domainCdrs.filter((c) => c.orientation === 'constraining').map((c) => c.cdrId),
      ])
    );

    const conditionalSubfunctionsCount = subfunctions.filter(
      (sf) => sf.deliverabilityStatus === 'conditional'
    ).length;
    const domainPrimaryHouse = bp.primaryHouses[0];
    const domainPrimaryHouseStatus = core.houseDeliverabilityProfiles[domainPrimaryHouse]?.deliverabilityStatus;

    const domainStatus = resolveR05DeliverabilityStatusFromComponents({
      hasQualifiedSupporting: subfunctions.some(
        (sf) => sf.deliverabilityStatus === 'supported' || sf.deliverabilityStatus === 'mixed' || sf.deliverabilityStatus === 'conditional'
      ),
      hasQualifiedConstraining: subfunctions.some(
        (sf) => sf.deliverabilityStatus === 'constrained' || sf.deliverabilityStatus === 'mixed' || sf.deliverabilityStatus === 'conditional'
      ),
      hasHardMandatoryFailure: subfunctions.every((sf) => sf.deliverabilityStatus === 'constrained'),
      hasConditionalGate:
        domainPrimaryHouseStatus === 'conditional' ||
        conditionalSubfunctionsCount > subfunctions.length / 2,
      hasIndeterminateEvidence: subfunctions.every((sf) => sf.deliverabilityStatus === 'indeterminate'),
      hasIndependentAlternative: subfunctions.some((sf) => sf.alternativePathwayRefs.length > 0),
    });

    const criticalDepRefs = dependencyConcentrations
      .filter((dc) => dc.dependentDomains.includes(bp.domain))
      .map((dc) => dc.sharedDependencyRef);

    const hasRedundancy = subfunctions.some((sf) => sf.alternativePathwayRefs.length > 0);
    domainDeliverability[bp.domain] = {
      domain: bp.domain,
      subfunctions,
      potentialMechanisms: domainCdrs.map((c) => c.name),
      supportingArchitectureRefs,
      constrainingArchitectureRefs,
      functionalDeliverabilitySummary: domainStatus,
      structuralResilienceNote: hasRedundancy
        ? 'Independent alternative pathway(s) available alongside preserved natal constraints (Law 10).'
        : 'Limited independent redundancy; monitor shared prerequisites carefully.',
      criticalDependencyRefs: criticalDepRefs,
      k06OverlapDomains: bp.k06OverlapDomains.filter((d) => k06.natalStructuralSignature.domainArchitecture.domains[d] !== undefined),
    };
  }

  // =========================================================================
  // 4. Domain–Planet Deliverability Matrix (90 cells = 10 subjects × 9 domains, §20)
  // =========================================================================
  const domainPlanetMatrix: K08DomainPlanetMatrixCell[] = [];
  for (const subject of PLANETARY_STATE_SUBJECTS) {
    const resps = core.responsibilityProfilesByPlanet[subject] ?? [];
    for (const bp of DOMAIN_BLUEPRINTS) {
      // Match strictly per-responsibility (governed houses in domain OR natural karaka for domain OR domain CDR participation)
      const matchingResps = resps.filter((r) => {
        if (r.responsibilityKind === 'house_lord' && r.governedHouseNumber !== null) {
          return bp.primaryHouses.includes(r.governedHouseNumber);
        }
        if (r.responsibilityKind === 'natural_karaka') {
          return bp.naturalSignificators.includes(subject);
        }
        if (r.responsibilityKind === 'lagna_foundation') {
          return bp.primaryHouses.includes(1);
        }
        return false;
      });

      let orientationTag: K08DomainPlanetMatrixCell['orientationTag'] = 'NA';
      let cellStatus: DeliverabilityStatus = 'not_applicable';

      if (matchingResps.length > 0) {
        const hasSupp = matchingResps.some(
          (r) => r.orientation === 'supporting' || r.supportingMechanismRefs.length > 0
        );
        const hasCons = matchingResps.some(
          (r) => r.orientation === 'constraining' || r.constrainingMechanismRefs.length > 0 || r.deliverabilityStatus === 'constrained'
        );
        orientationTag = hasSupp && hasCons ? 'M' : hasCons ? 'C' : hasSupp ? 'S' : 'M';
        cellStatus = resolveR05DeliverabilityStatusFromComponents({
          hasQualifiedSupporting: hasSupp,
          hasQualifiedConstraining: hasCons,
          hasHardMandatoryFailure: matchingResps.every((r) => r.deliverabilityStatus === 'constrained'),
          hasConditionalGate: matchingResps.some((r) => r.deliverabilityStatus === 'conditional'),
          hasIndeterminateEvidence: matchingResps.every((r) => r.deliverabilityStatus === 'indeterminate'),
          hasIndependentAlternative: matchingResps.some((r) => r.alternativePathwayRefs.length > 0),
        });
      }

      const prereqRefs = core.prerequisiteLedger.records
        .filter((pre) => pre.label.includes(subject) && bp.primaryHouses.some((h) => pre.targetRef.includes(`H${h}`)))
        .map((pre) => pre.id);

      domainPlanetMatrix.push({
        planet: subject,
        domain: bp.domain,
        orientationTag,
        responsibilityIds: matchingResps.map((r) => r.responsibilityId),
        deliverabilityStatus: cellStatus,
        prerequisiteRefs: prereqRefs,
        evidenceIds: Array.from(new Set(matchingResps.flatMap((r) => r.sourceEvidenceIds))).slice(0, 12),
      });
    }
  }

  // =========================================================================
  // 5. Potential–Deliverability Matrix & Competing Channels (§§30–32)
  // =========================================================================
  const potentialDeliverabilityMatrix: PotentialDeliverabilityMatrixEntry[] = [];

  for (const cdr of core.configurationDeliverabilityRecords) {
    const potentialTier: PotentialDeliverabilityMatrixEntry['potentialTier'] =
      cdr.formationValidity === 'indeterminate'
        ? 'indeterminate'
        : cdr.formationValidity === 'failed'
          ? 'modest_or_low'
          : cdr.participantIntegrity.allParticipantsVerified
            ? 'high'
            : 'moderate';

    const suppCount = cdr.roleSpecificIntegrity.filter((r) => r.capacityStatus === 'supported').length;
    const consCount = cdr.participantIntegrity.compromisedParticipantIds.length;
    const quadrant = derivePotentialDeliverabilityQuadrant(potentialTier, cdr.deliverabilityStatus);

    potentialDeliverabilityMatrix.push({
      entryId: `pdm_${cdr.cdrId}`,
      targetRef: cdr.configurationEntityId,
      label: cdr.name,
      orientation: cdr.orientation,
      potentialTier,
      deliverabilityStatus: cdr.deliverabilityStatus,
      quadrant,
      categoricalGapNote:
        potentialTier === 'high' && (cdr.deliverabilityStatus === 'constrained' || cdr.deliverabilityStatus === 'conditional')
          ? 'Substantial structural potential coexists with qualified delivery/integrity conditions (§31 categorical gap).'
          : 'Potential formation and deliverability evaluated independently without fabricated P-D subtraction.',
      prerequisiteBlockers: cdr.modificationsAndConflicts.residualConstraints,
      competingAxesPreserved: {
        supportingPathwaysCount: cdr.orientation === 'supporting' ? Math.max(1, suppCount) : 0,
        constrainingPathwaysCount: cdr.orientation === 'constraining' ? Math.max(1, consCount) : consCount,
        simultaneousCompetingForces: suppCount > 0 && consCount > 0,
      },
      sourceEvidenceIds: cdr.sourceEvidenceIds,
    });
  }

  for (let h = 1; h <= 12; h += 1) {
    const hp = core.houseDeliverabilityProfiles[h];
    const virupas = hp.dimensions.bhavabalaVirupas;
    const potentialTier: PotentialDeliverabilityMatrixEntry['potentialTier'] =
      virupas === null
        ? 'indeterminate'
        : virupas >= 420
          ? 'high'
          : virupas >= 330
            ? 'moderate'
            : 'modest_or_low';
    const quadrant = derivePotentialDeliverabilityQuadrant(potentialTier, hp.deliverabilityStatus);

    potentialDeliverabilityMatrix.push({
      entryId: `pdm_house_${h}`,
      targetRef: hp.houseEntityId,
      label: `House ${h} (${hp.wholeSignName ?? 'n/a'})`,
      orientation: hp.orientation,
      potentialTier,
      deliverabilityStatus: hp.deliverabilityStatus,
      quadrant,
      categoricalGapNote: `Potential tier=${potentialTier} (Bhavabala=${virupas !== null ? virupas.toFixed(1) : 'n/a'}) vs delivery=${hp.deliverabilityStatus}.`,
      prerequisiteBlockers: hp.residualConstraints,
      competingAxesPreserved: {
        supportingPathwaysCount: hp.supportingChannels.length,
        constrainingPathwaysCount: hp.constrainingChannels.length,
        simultaneousCompetingForces: hp.supportingChannels.length > 0 && hp.constrainingChannels.length > 0,
      },
      sourceEvidenceIds: hp.sourceEvidenceIds,
    });
  }

  // =========================================================================
  // 6. Functional Stress Testing across 5 Legitimate Scenarios (§36, DM09)
  // =========================================================================
  const baseDomainStatuses: Record<K08DomainId, DeliverabilityStatus> = {} as Record<
    K08DomainId,
    DeliverabilityStatus
  >;
  for (const d of K08_DOMAIN_IDS) {
    baseDomainStatuses[d] = domainDeliverability[d].functionalDeliverabilitySummary;
  }

  const neechaModifiedSubjects = new Set(
    core.planetaryResponsibilityProfiles
      .filter((r) => r.operatingConstraints.neechaBhangaQualifies)
      .map((r) => r.subject)
  );
  const sccSubjects = new Set(
    core.planetaryResponsibilityProfiles
      .filter((r) => r.dependencyProfile.inTarjanSccCycle)
      .map((r) => r.subject)
  );
  const exposedBoundarySubjects = new Set(q08.boundarySensitivityMap.exposedSubjects);
  const apparentDuplicatePathwayIds = new Set(
    pathwayOverlaps
      .filter((p) => p.alternativeKind === 'apparent_duplicate')
      .flatMap((p) => [p.pathwayAId, p.pathwayBId])
  );

  const stressTestScenarios: K08StressScenarioResult[] = [];

  // Scenario 1: Modification excluded (e.g. Neecha Bhanga withheld)
  {
    const affected: Partial<Record<K08DomainId, DeliverabilityStatus>> = {};
    let sfAffected = 0;
    for (const d of K08_DOMAIN_IDS) {
      const cells = domainPlanetMatrix.filter(
        (c) => c.domain === d && c.orientationTag !== 'NA' && neechaModifiedSubjects.has(c.planet)
      );
      if (cells.length > 0) {
        affected[d] = downgradeStatus(baseDomainStatuses[d]);
        sfAffected += domainDeliverability[d].subfunctions.filter((sf) =>
          sf.significatorEntities.some((s) => neechaModifiedSubjects.has(s as PlanetaryStateSubjectName))
        ).length;
      } else {
        affected[d] = baseDomainStatuses[d];
      }
    }
    stressTestScenarios.push({
      scenarioId: 'stress_modification_excluded',
      label: 'Neecha Bhanga / modification relief excluded',
      assumptionKind: 'modification_excluded',
      affectedDomainStatuses: affected,
      affectedSubfunctionCount: sfAffected,
      note:
        neechaModifiedSubjects.size > 0
          ? `Tests sensitivity if modification relief for [${Array.from(neechaModifiedSubjects).join(', ')}] does not hold.`
          : 'No Neecha Bhanga modification active; baseline statuses unchanged.',
    });
  }

  // Scenario 2: Shared dependency / Tarjan cycle constrained
  {
    const affected: Partial<Record<K08DomainId, DeliverabilityStatus>> = {};
    let sfAffected = 0;
    for (const d of K08_DOMAIN_IDS) {
      const hasSharedDep =
        domainDeliverability[d].criticalDependencyRefs.some((dep) =>
          sccSubjects.has(dep as PlanetaryStateSubjectName)
        ) ||
        domainPlanetMatrix.some(
          (c) => c.domain === d && c.orientationTag !== 'NA' && sccSubjects.has(c.planet)
        );
      if (hasSharedDep) {
        affected[d] = downgradeStatus(baseDomainStatuses[d]);
        sfAffected += domainDeliverability[d].subfunctions.length;
      } else {
        affected[d] = baseDomainStatuses[d];
      }
    }
    stressTestScenarios.push({
      scenarioId: 'stress_dependency_constrained',
      label: 'Shared dependency / Tarjan cycle hub constrained',
      assumptionKind: 'dependency_constrained',
      affectedDomainStatuses: affected,
      affectedSubfunctionCount: sfAffected,
      note: `Tests counterfactual constraint across cycle/hub members [${Array.from(sccSubjects).join(', ') || 'none'}].`,
    });
  }

  // Scenario 3: Disputed / methodological-convention rule excluded
  {
    const affected: Partial<Record<K08DomainId, DeliverabilityStatus>> = {};
    let sfAffected = 0;
    const hasCombustionOrWar = core.planetaryResponsibilityProfiles.some(
      (r) => r.operatingConstraints.isCombustCandidate || r.operatingConstraints.inPlanetaryWar
    );
    for (const d of K08_DOMAIN_IDS) {
      const domainHasOperatingDispute = domainPlanetMatrix.some((c) => {
        if (c.domain !== d || c.orientationTag === 'NA') return false;
        const profs = core.responsibilityProfilesByPlanet[c.planet] ?? [];
        return profs.some((p) => p.operatingConstraints.isRetrograde || p.operatingConstraints.isCombustCandidate);
      });
      affected[d] = domainHasOperatingDispute && hasCombustionOrWar ? 'conditional' : baseDomainStatuses[d];
      if (affected[d] !== baseDomainStatuses[d]) {
        sfAffected += domainDeliverability[d].subfunctions.length;
      }
    }
    stressTestScenarios.push({
      scenarioId: 'stress_disputed_rule_excluded',
      label: 'Methodological operating conventions excluded',
      assumptionKind: 'disputed_rule_excluded',
      affectedDomainStatuses: affected,
      affectedSubfunctionCount: sfAffected,
      note: 'Isolates impact of contested retrogression/combustion weighting rules without changing D1 positions.',
    });
  }

  // Scenario 4: Birth-time / Q08 boundary-sensitivity scenario (read-only projection of Q08)
  {
    const affected: Partial<Record<K08DomainId, DeliverabilityStatus>> = {};
    let sfAffected = 0;
    for (const d of K08_DOMAIN_IDS) {
      const touchedByBoundary = domainPlanetMatrix.some(
        (c) => c.domain === d && c.orientationTag !== 'NA' && exposedBoundarySubjects.has(c.planet)
      );
      if (touchedByBoundary || q08.stressTesting.scenarioDeltas.some((sd) => sd.analyticalChanges.totalPropositionChanges > 0)) {
        affected[d] = touchedByBoundary ? downgradeStatus(baseDomainStatuses[d]) : baseDomainStatuses[d];
        if (touchedByBoundary) sfAffected += domainDeliverability[d].subfunctions.length;
      } else {
        affected[d] = baseDomainStatuses[d];
      }
    }
    stressTestScenarios.push({
      scenarioId: 'stress_birth_time_scenario',
      label: 'Q08 plausible birth-time & boundary perturbation',
      assumptionKind: 'birth_time_scenario',
      affectedDomainStatuses: affected,
      affectedSubfunctionCount: sfAffected,
      note: `Reflects Q08 boundary-exposed subjects: [${q08.boundarySensitivityMap.exposedSubjects.join(', ') || 'none'}].`,
    });
  }

  // Scenario 5: Duplicate pathway deduplication
  {
    const affected: Partial<Record<K08DomainId, DeliverabilityStatus>> = {};
    let sfAffected = 0;
    for (const d of K08_DOMAIN_IDS) {
      const domProfile = domainDeliverability[d];
      const dupSfs = domProfile.subfunctions.filter((sf) =>
        sf.supportingPathwayRefs.some((pid) => apparentDuplicatePathwayIds.has(pid))
      );
      if (dupSfs.length > 0 && domProfile.subfunctions.every((sf) => sf.alternativePathwayRefs.length === 0)) {
        affected[d] = downgradeStatus(baseDomainStatuses[d]);
        sfAffected += dupSfs.length;
      } else {
        affected[d] = baseDomainStatuses[d];
      }
    }
    stressTestScenarios.push({
      scenarioId: 'stress_duplicate_pathway_dedup',
      label: 'Apparent duplicate pathways deduplicated',
      assumptionKind: 'duplicate_pathway_deduplication',
      affectedDomainStatuses: affected,
      affectedSubfunctionCount: sfAffected,
      note: `Removed apparent duplicate inflation across ${apparentDuplicatePathwayIds.size} overlapping pathway ref(s).`,
    });
  }

  // =========================================================================
  // 7. Period Lord Natal Deliverability Dossiers (DLI15, §§23–24, strictly non-temporal)
  // =========================================================================
  const periodLordNatalDossiers: Record<string, K08PlanetaryPeriodDeliverabilityDossier> = {};
  for (const lord of PERIOD_LORDS) {
    const resps = core.responsibilityProfilesByPlanet[lord] ?? [];
    const first = resps[0];
    const domainStatuses: Partial<Record<K08DomainId, DeliverabilityStatus>> = {};
    for (const cell of domainPlanetMatrix) {
      if (cell.planet === lord && cell.orientationTag !== 'NA') {
        domainStatuses[cell.domain] = cell.deliverabilityStatus;
      }
    }
    const supportingCdrs = core.configurationDeliverabilityRecords
      .filter((c) => c.orientation === 'supporting' && c.roleSpecificIntegrity.some((r) => r.participantSubject === lord))
      .map((c) => c.cdrId);
    const constrainingCdrs = core.configurationDeliverabilityRecords
      .filter((c) => (c.orientation === 'constraining' || c.roleSpecificIntegrity.some((r) => r.participantSubject === lord && r.isLimitingComponent)) && c.roleSpecificIntegrity.some((r) => r.participantSubject === lord))
      .map((c) => c.cdrId);

    periodLordNatalDossiers[lord] = {
      planet: lord,
      responsibilityIds: resps.map((r) => r.responsibilityId),
      natalCapacitySummary: first
        ? `D1=${first.intrinsicCapacitySnapshot.d1Sign ?? 'n/a'} H${first.intrinsicCapacitySnapshot.d1House ?? 'n/a'} (${first.intrinsicCapacitySnapshot.d1DignityClass ?? 'n/a'}); Shadbala=${first.intrinsicCapacitySnapshot.shadbalaTotalVirupas !== null ? `${first.intrinsicCapacitySnapshot.shadbalaTotalVirupas.toFixed(1)}V` : 'n/a'}`
        : 'Capacity unavailable',
      domainStatuses,
      supportingConfigurationIds: supportingCdrs,
      constrainingConfigurationIds: constrainingCdrs,
      residualConstraints: first?.operatingConstraints.residualConstraints ?? [],
      temporalActivationAssessedInK09: false,
    };
  }

  // =========================================================================
  // 8. Contextual Manifestation Readiness Contract (DLI16, §25)
  // =========================================================================
  const hasContext = Boolean(input.contextMetadata && Object.keys(input.contextMetadata).length > 0);
  const contextualReadinessBoundary: ContextualManifestationReadinessContract = {
    contractType: 'non_astrological_context_boundary',
    mutatesNatalPhiOrNds: false,
    contextProvided: hasContext,
    permissionControlled: true,
    caveat:
      'Life context and personal anchors remain strictly non-astrological and isolated; they never modify PHI, YSI, DSI, or NDS.',
  };

  // =========================================================================
  // 9. 12-Collection NDS (§37) & 12 Fingerprints (§38)
  // =========================================================================
  const yogaDeliverability = core.configurationDeliverabilityRecords.filter(
    (c) => c.orientation === 'supporting'
  );
  const doshaDeliverability = core.configurationDeliverabilityRecords.filter(
    (c) => c.orientation === 'constraining'
  );
  const residualLimitations = Array.from(
    new Set([
      ...core.planetaryResponsibilityProfiles.flatMap((r) => r.operatingConstraints.residualConstraints),
      ...core.configurationDeliverabilityRecords.flatMap((c) => c.modificationsAndConflicts.residualConstraints),
      ...Object.values(core.houseDeliverabilityProfiles).flatMap((h) => h.residualConstraints),
    ])
  );

  const competingAxesPreserved = [
    ...k06.competingAxesForK07.entities.map((e) => {
      const cleanName = e.entityId.replace(/^planet[:_]/i, '');
      const profs = core.responsibilityProfilesByPlanet[cleanName] ?? [];
      const supp = Array.from(
        new Set([...e.supportingPathways, ...profs.flatMap((p) => p.supportingMechanismRefs)])
      );
      const cons = Array.from(
        new Set([...e.constrainingPathways, ...profs.flatMap((p) => p.constrainingMechanismRefs)])
      );
      return {
        entityId: e.entityId,
        supportingPathways: supp,
        constrainingPathways: cons,
        simultaneousCompetingForces: supp.length > 0 && cons.length > 0,
      };
    }),
    ...Object.values(core.houseDeliverabilityProfiles)
      .filter((hp) => hp.supportingChannels.length > 0 && hp.constrainingChannels.length > 0)
      .map((hp) => ({
        entityId: hp.houseEntityId,
        supportingPathways: hp.supportingChannels,
        constrainingPathways: hp.constrainingChannels,
        simultaneousCompetingForces: true,
      })),
  ];

  const anyHighPotencyConstrained = potentialDeliverabilityMatrix.some(
    (e) => e.quadrant === 'constrained_potential'
  );
  const anyStructurallyAligned = potentialDeliverabilityMatrix.some(
    (e) => e.quadrant === 'aligned_potential'
  );
  const anyEfficientModest = potentialDeliverabilityMatrix.some(
    (e) => e.quadrant === 'efficient_expression'
  );
  const anyDependencyLimited = core.bottlenecks.some(
    (b) => b.mathMechanism === 'DM03' || b.limitingRole === 'mandatory'
  ) || dependencyConcentrations.some((d) => d.conditionStatus === 'constrained');
  const anyCompensated = core.planetaryResponsibilityProfiles.some(
    (r) => r.operatingConstraints.residualConstraints.length > 0 && r.alternativePathwayRefs.length > 0
  ) || Object.values(domainDeliverability).some(
    (dom) => dom.constrainingArchitectureRefs.length > 0 && dom.subfunctions.some((sf) => sf.alternativePathwayRefs.length > 0)
  );
  const anyRedundantSupport = pathwayOverlaps.some((p) => p.independentRedundancyContributed);
  const anyConcentrated = dependencyConcentrations.some((d) => d.concentrationShare >= 0.35);
  const anyDistributed = dependencyConcentrations.length >= 4 && !anyConcentrated;
  const anyDivisionalReinforcement = core.planetaryResponsibilityProfiles.some(
    (r) =>
      r.divisionalCorroboration.corroborationKind === 'corroborated' ||
      r.divisionalCorroboration.corroborationKind === 'contrasting_d1_d9'
  );
  const anyCompeting = competingAxesPreserved.some((c) => c.simultaneousCompetingForces);
  const anyConditional = core.prerequisiteLedger.countsByStatus.conditional > 0;
  const anySensitive = stressTestScenarios.some((s) => s.affectedSubfunctionCount > 0);

  const fingerprintMeta: Record<K08DeliverabilityFingerprintId, { active: boolean; summary: string; refs: string[] }> = {
    high_potency_constrained: {
      active: anyHighPotencyConstrained,
      summary: 'High structural potential coexists with constrained or conditional deliverability.',
      refs: potentialDeliverabilityMatrix.filter((e) => e.quadrant === 'constrained_potential').map((e) => e.entryId).slice(0, 8),
    },
    structurally_aligned: {
      active: anyStructurallyAligned,
      summary: 'High or moderate potential aligns with supported functional deliverability.',
      refs: potentialDeliverabilityMatrix.filter((e) => e.quadrant === 'aligned_potential').map((e) => e.entryId).slice(0, 8),
    },
    efficient_modest: {
      active: anyEfficientModest,
      summary: 'Modest potential expresses cleanly where supporting delivery holds.',
      refs: potentialDeliverabilityMatrix.filter((e) => e.quadrant === 'efficient_expression').map((e) => e.entryId).slice(0, 8),
    },
    dependency_limited: {
      active: anyDependencyLimited,
      summary: 'Mandatory or cycle-bound relational dependencies constrain specific pathways.',
      refs: core.bottlenecks.map((b) => b.bottleneckId).slice(0, 8),
    },
    compensated: {
      active: anyCompensated,
      summary: 'Alternative support operates alongside preserved original constraints (Law 10).',
      refs: Object.values(domainDeliverability).flatMap((d) => d.subfunctions.flatMap((sf) => sf.alternativePathwayRefs)).slice(0, 8),
    },
    redundant_support: {
      active: anyRedundantSupport,
      summary: 'Multiple qualified pathways exhibit disjoint canonical evidence sets.',
      refs: pathwayOverlaps.filter((p) => p.independentRedundancyContributed).map((p) => p.pathwayAId).slice(0, 8),
    },
    concentrated: {
      active: anyConcentrated,
      summary: 'Multiple functional domains share one dominant dispositor or hub dependency.',
      refs: dependencyConcentrations.filter((d) => d.concentrationShare >= 0.35).map((d) => d.sharedDependencyRef),
    },
    distributed: {
      active: anyDistributed,
      summary: 'Dependencies spread across distinct planetary hubs without single-point dominance.',
      refs: dependencyConcentrations.map((d) => d.sharedDependencyRef).slice(0, 8),
    },
    divisional_reinforcement: {
      active: anyDivisionalReinforcement,
      summary: 'Cross-frame D1/D9/D10 divisional support or contrast documented without averaging.',
      refs: core.planetaryResponsibilityProfiles.filter((r) => r.divisionalCorroboration.corroborationKind === 'corroborated').map((r) => r.responsibilityId).slice(0, 8),
    },
    competing: {
      active: anyCompeting,
      summary: 'Supporting and constraining mechanisms both hold active readiness on the same entity.',
      refs: competingAxesPreserved.filter((c) => c.simultaneousCompetingForces).map((c) => c.entityId).slice(0, 8),
    },
    conditional: {
      active: anyConditional,
      summary: 'One or more mandatory prerequisites require conditional qualification or modification verification.',
      refs: core.prerequisiteLedger.conditionalUnlockableTargetRefs.slice(0, 8),
    },
    sensitive: {
      active: anySensitive,
      summary: 'Assessed domain statuses shift under legitimate modification, dependency, or boundary perturbations.',
      refs: stressTestScenarios.filter((s) => s.affectedSubfunctionCount > 0).map((s) => s.scenarioId),
    },
  };

  const fingerprints: K08FingerprintRecord[] = K08_FINGERPRINT_IDS.map((fid) => ({
    fingerprintId: fid,
    active: fingerprintMeta[fid].active,
    evidenceRefs: fingerprintMeta[fid].refs,
    summary: fingerprintMeta[fid].summary,
    isDestinyOrPersonalityLabel: false,
  }));

  const natalDeliverabilitySignature: NatalDeliverabilitySignature = {
    schemaVersion: K08_SCHEMA_VERSION,
    chartVersion: core.chartVersion,
    baselineChartHash: core.baselineChartHash,
    independentFromTemporalDasha: true,
    planetaryFunctionalProfiles: core.planetaryResponsibilityProfiles,
    houseProfiles: core.houseDeliverabilityProfiles,
    yogaDeliverability,
    doshaDeliverability,
    dominantPathways: core.functionalExpressionPathways,
    criticalPrerequisites: core.prerequisiteLedger.records,
    dependencyConcentration: dependencyConcentrations,
    bottleneckProfiles: core.bottlenecks,
    alternativeSupport: pathwayOverlaps,
    domainDeliverability,
    residualLimitations,
    functionalRobustness: {
      stressScenarios: stressTestScenarios,
      robustCoreBucketCounts: q08.robustNatalCore.countsByBucket,
      dualViewDivergencesCount: q08.dualViews.divergences.length,
    },
    competingAxesPreserved,
    fingerprints,
    empiricalStatus: 'not_validated',
  };

  // =========================================================================
  // 10. All 20 Backend Projections (§45) & 3-Tier Compression
  // =========================================================================
  const runInvariantChecks = isKernelInvariantChecksEnabled();
  const isProductionPruned =
    Boolean(input.productionLean) && !input.laboratoryActive && !runInvariantChecks;

  const buildK08BackendPayload = (pid: K08BackendProductId): unknown => {
    switch (pid) {
      case 'natal_deliverability_signature':
        return natalDeliverabilitySignature;
      case 'planetary_functional_deliverability':
        return core.responsibilityProfilesByPlanet;
      case 'house_deliverability_profiles':
        return core.houseDeliverabilityProfiles;
      case 'yoga_deliverability_index':
        return yogaDeliverability;
      case 'dosha_deliverability_index':
        return doshaDeliverability;
      case 'potential_deliverability_matrix':
        return potentialDeliverabilityMatrix;
      case 'functional_expression_graph':
        return core.functionalExpressionGraph;
      case 'deliverability_gap_explorer':
        return potentialDeliverabilityMatrix.map((e) => ({
          entryId: e.entryId,
          targetRef: e.targetRef,
          potentialTier: e.potentialTier,
          deliverabilityStatus: e.deliverabilityStatus,
          quadrant: e.quadrant,
          categoricalGapNote: e.categoricalGapNote,
        }));
      case 'prerequisite_ledger':
        return core.prerequisiteLedger;
      case 'functional_bottleneck_map':
        return core.bottlenecks;
      case 'alternative_pathway_explorer':
        return pathwayOverlaps.filter((p) => p.independentRedundancyContributed);
      case 'pathway_overlap_matrix':
        return pathwayOverlaps;
      case 'dependency_concentration_profile':
        return dependencyConcentrations;
      case 'domain_deliverability_matrices':
        return domainDeliverability;
      case 'domain_planet_matrix':
        return domainPlanetMatrix;
      case 'residual_constraint_explorer':
        return residualLimitations;
      case 'functional_resilience_profile':
        return {
          dependencyConcentrations,
          independentRedundantPairsCount: pathwayOverlaps.filter((p) => p.independentRedundancyContributed).length,
          apparentDuplicatesBlockedCount: pathwayOverlaps.filter((p) => p.alternativeKind === 'apparent_duplicate').length,
        };
      case 'functional_robustness_matrix':
        return stressTestScenarios;
      case 'planetary_period_deliverability':
        return periodLordNatalDossiers;
      case 'natal_temporal_readiness_map':
        return {
          contextualBoundary: contextualReadinessBoundary,
          periodLordReadiness: Object.values(periodLordNatalDossiers).map((d) => ({
            planet: d.planet,
            responsibilityCount: d.responsibilityIds.length,
            domainStatuses: d.domainStatuses,
            temporalActivationAssessedInK09: false,
          })),
        };
    }
  };

  const backendProjections = {} as Record<
    K08BackendProductId,
    { productId: K08BackendProductId; payload: unknown }
  >;
  for (const pid of K08_BACKEND_PRODUCT_IDS) {
    if (isProductionPruned && !K08_PRODUCTION_BACKEND_KEYS.has(pid)) continue;
    backendProjections[pid] = {
      productId: pid,
      payload: buildK08BackendPayload(pid),
    };
  }

  const tier1_focused: Record<string, unknown> = {
    schemaVersion: K08_SCHEMA_VERSION,
    baselineChartHash: core.baselineChartHash,
    activeFingerprints: fingerprints.filter((f) => f.active).map((f) => f.fingerprintId),
    domainSummary: Object.fromEntries(
      K08_DOMAIN_IDS.map((d) => [d, domainDeliverability[d].functionalDeliverabilitySummary])
    ),
    houseSummary: Object.fromEntries(
      Object.entries(core.houseDeliverabilityProfiles).map(([h, hp]) => [h, hp.deliverabilityStatus])
    ),
    bottleneckCount: core.bottlenecks.length,
    prerequisiteCounts: core.prerequisiteLedger.countsByStatus,
    competingAxesCount: competingAxesPreserved.filter((c) => c.simultaneousCompetingForces).length,
    canonicalUniversalDeliverabilityScore: null,
    empiricalStatus: 'not_validated',
  };

  const tier2_normalized: Record<string, unknown> = isProductionPruned
    ? {}
    : {
        ...tier1_focused,
        fingerprints,
        domainDeliverability,
        domainPlanetMatrixSummary: domainPlanetMatrix.filter((c) => c.orientationTag !== 'NA'),
        potentialDeliverabilityMatrix,
        dependencyConcentrations,
        stressTestScenarios,
        periodLordNatalDossiers,
        contextualReadinessBoundary,
        bottlenecks: core.bottlenecks,
      };

  const tier3_expanded: Record<string, unknown> = isProductionPruned
    ? {}
    : {
        ...tier2_normalized,
        natalDeliverabilitySignature,
        functionalExpressionGraph: core.functionalExpressionGraph,
        functionalDeliverabilityRecords: core.functionalDeliverabilityRecords,
        domainPlanetMatrix,
        pathwayOverlaps,
      };

  const tier1Bytes = isProductionPruned ? 0 : utf8ByteLength(tier1_focused);
  const tier2Bytes = isProductionPruned ? 0 : utf8ByteLength(tier2_normalized);
  const tier3Bytes = isProductionPruned ? 0 : utf8ByteLength(tier3_expanded);

  const threeTierOutputs: K08ThreeTierOutputs = {
    tier1_focused,
    tier2_normalized,
    tier3_expanded,
    byteSizes: {
      tier1Bytes,
      tier2Bytes,
      tier3Bytes,
      invariantPassed: isProductionPruned
        ? true
        : tier1Bytes < tier2Bytes && tier2Bytes < tier3Bytes,
    },
  };

  // Strict natal invariance: exclude `contextMetadata`, `contextualReadinessBoundary`, and temporal target dates from `k08CompleteHash`
  const k08CompleteHash = sha256Hex(
    JSON.stringify({
      k08CoreHash: core.k08CoreHash,
      domainStatuses: baseDomainStatuses,
      matrixCount: domainPlanetMatrix.length,
      overlapCount: pathwayOverlaps.length,
      dependencyConcentrationRefs: dependencyConcentrations.map((d) => [d.sharedDependencyRef, d.concentrationShare, d.conditionStatus]),
      stressScenarioSummaries: stressTestScenarios.map((s) => [s.scenarioId, s.affectedSubfunctionCount]),
      periodLordKeys: Object.keys(periodLordNatalDossiers),
      activeFingerprints: fingerprints.filter((f) => f.active).map((f) => f.fingerprintId),
      competingAxesCount: competingAxesPreserved.filter((c) => c.simultaneousCompetingForces).length,
    })
  );

  const rulesWithPhase2 = Array.from(
    new Set([
      ...core.r05RulesExecuted,
      'R05_DELIV_ALTERNATIVE_PATHWAY_INDEPENDENCE',
      'R05_DELIV_TEMPORAL_CONTEXT_QUARANTINE',
      'R05_DELIV_ORIENTATION_SEPARATION',
    ])
  );

  return {
    ...core,
    r05RulesExecuted: rulesWithPhase2,
    domainDeliverability,
    domainPlanetMatrix,
    potentialDeliverabilityMatrix,
    pathwayOverlaps,
    dependencyConcentrations,
    stressTestScenarios,
    periodLordNatalDossiers,
    contextualReadinessBoundary,
    natalDeliverabilitySignature,
    backendProjections,
    threeTierOutputs,
    usagePolicyTier: q07.usagePolicyTier,
    k08CompleteHash,
  };
}
