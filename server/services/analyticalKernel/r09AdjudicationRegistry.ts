/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — R09 Adjudication & REFINE Rule Registry
 *
 * Pure TypeScript / Web-standard implementation (ZERO `node:*` built-ins; Cloudflare Workers safe).
 * Follows the exact fail-closed governance pattern of R04 (`r04AuthorityRegistry.ts`)
 * and R05 (`r05DeliverabilityRegistry.ts`).
 */

import {
  R09_ADJUDICATION_REGISTRY_VERSION,
  UnregisteredAdjudicationRuleError,
  type K10RuleRegistrySnapshot,
  type R09AdjudicationRuleDefinition,
} from './k10Types';

const RAW_R09_RULES: readonly R09AdjudicationRuleDefinition[] = [
  {
    ruleId: 'R09_VERIFY_PROVENANCE_AND_LINEAGE',
    version: '1.0.0',
    responsibility: 'evidence_verification',
    operation: 'verify',
    title: 'Evidence Provenance, Trust Ceiling & Zero-Coercion Verification',
    specRef: 'K10 / T08 §15 / DEV08-A',
    governingInvariant:
      'Separates verified mathematical, classical, provisional, experimental, and missing/blocked findings; never coerces missing Shadbala/Varga/Bhavabala into zero.',
    provisionalHandling: 'preserve_caveat_cap_verdict',
  },
  {
    ruleId: 'R09_DEDUP_K01_ROOT_LINEAGE',
    version: '1.0.0',
    responsibility: 'lineage_audit',
    operation: 'deduplicate',
    title: 'K01-Rooted Evidence Deduplication & Distinct Mechanism Preservation',
    specRef: 'K10 / K01 Overlap Spec',
    governingInvariant:
      'Collapses multiple derived views of the same K01 root placement/metric into 1 independent lineage unit while preserving genuinely distinct frames/mechanisms (D1 vs D9 vs KP vs K08) separately.',
    provisionalHandling: 'preserve_caveat_cap_verdict',
  },
  {
    ruleId: 'R09_ALIGN_PROPOSITION_AND_PREREQUISITES',
    version: '1.0.0',
    responsibility: 'proposition_alignment',
    operation: 'align',
    title: 'Proposition Decomposition, Prerequisite Gate & Scope Alignment',
    specRef: 'K10 / K08 DM01 / K07 §22',
    governingInvariant:
      'Binds findings and 3-valued prerequisite nodes strictly to the target proposition, domain, house, and methodology scope.',
    provisionalHandling: 'preserve_caveat_cap_verdict',
  },
  {
    ruleId: 'R09_REASSESS_CONTEXTUAL_AUTHORITY_K03',
    version: '1.0.0',
    responsibility: 'authority_reassessment',
    operation: 'prioritise',
    title: 'K03 AC1–AC6 Contextual Authority Reassessment Without Scalar Averaging',
    specRef: 'K10 / K03 R04',
    governingInvariant:
      'High-authority qualified evidence (AC1/AC2) governs proposition qualification over AC5 background noise, while AC6 excluded and provisional items remain capped.',
    provisionalHandling: 'exclude_from_decisive',
  },
  {
    ruleId: 'R09_RECONSTRUCT_FUNCTIONAL_DELIVERABILITY_K08',
    version: '1.0.0',
    responsibility: 'functional_reconstruction',
    operation: 'reconstruct',
    title: 'K08 Functional Expression Pathway & Prerequisite Deliverability Reconstruction',
    specRef: 'K10 / K08 DLI01–DLI14',
    governingInvariant:
      'Tests whether a claimed yoga/placement can actually deliver through its K08 Functional Expression Pathway and mandatory prerequisites; blocks superficial yoga overclaims.',
    provisionalHandling: 'preserve_caveat_cap_verdict',
  },
  {
    ruleId: 'R09_COUNTER_ANALYSIS_DISCONFIRMING_CHALLENGE',
    version: '1.0.0',
    responsibility: 'counter_analysis',
    operation: 'challenge',
    title: 'Structured Counter-Analysis & Disconfirming Hypothesis Challenge',
    specRef: 'K10 / T08 §14 (10 Challenge Categories)',
    governingInvariant:
      'Actively generates and integrates disconfirming challenges across Qualification, Authority, Dependency, Deliverability, Sensitivity/Precision, Independence, and Alternatives.',
    provisionalHandling: 'preserve_caveat_cap_verdict',
  },
  {
    ruleId: 'R09_ADJUDICATE_CONFLICT_PRESERVATION_K07',
    version: '1.0.0',
    responsibility: 'conflict_adjudication',
    operation: 'reconcile',
    title: 'K07 Conflict Preservation & Non-Cancellation Adjudication',
    specRef: 'K10 / K07 CF01–CF14 / CR01–CR09',
    governingInvariant:
      'Evaluates aligned contradictions via K07 mechanisms and K03 authority differentials without erasing competing channels or averaging D_S and D_C.',
    provisionalHandling: 'preserve_caveat_cap_verdict',
  },
  {
    ruleId: 'R09_TEMPORAL_EXTENSION_BOUNDARY_GUARD',
    version: '1.0.0',
    responsibility: 'temporal_adjudication',
    operation: 'compare',
    title: 'Natal-vs-Temporal Scope Quarantine & T08 Extension Hook',
    specRef: 'K10 / T08.01–T08.24',
    governingInvariant:
      'Preserves strict separation between permanent natal structure and transient temporal activation; exposes clean typed extension slots for Batch D T08.',
    provisionalHandling: 'preserve_caveat_cap_verdict',
  },
  {
    ruleId: 'R09_LIMIT_SENSITIVITY_AND_BOUNDED_GAPS_Q08',
    version: '1.0.0',
    responsibility: 'conclusion_limitation',
    operation: 'limit',
    title: 'Q08 Sensitivity Limitation & Missing-Input Verdict Downgrade Gate',
    specRef: 'K10 / Q08 QC-L08..L16',
    governingInvariant:
      'Forces conditional/insufficient_evidence verdicts with explicit limitations and bounded follow-up gap requests when D9/Shadbala/Lagna-boundary dependability is weak or missing.',
    provisionalHandling: 'mark_insufficient',
  },
  {
    ruleId: 'R09_SYNTHESISE_REFINE_VERDICT',
    version: '1.0.0',
    responsibility: 'synthesis',
    operation: 'synthesise',
    title: 'REFINE Non-Summary Intellectual Verdict Synthesis & Overturn Gate',
    specRef: 'K10 / Analytical Toolkit §36',
    governingInvariant:
      'Capable of overturning, weakening, constraining, or marking insufficient_evidence against an initially optimistic hypothesis; records exact transition audit without fabricating confidence percentages.',
    provisionalHandling: 'preserve_caveat_cap_verdict',
  },
] as const;

const R09_RULE_MAP: ReadonlyMap<string, R09AdjudicationRuleDefinition> = new Map(
  RAW_R09_RULES.map((r) => [r.ruleId, r])
);

export function assertRegisteredR09Rule(ruleId: string): R09AdjudicationRuleDefinition {
  const rule = R09_RULE_MAP.get(ruleId);
  if (!rule) {
    throw new UnregisteredAdjudicationRuleError(ruleId);
  }
  return rule;
}

export function getAllR09Rules(): readonly R09AdjudicationRuleDefinition[] {
  return RAW_R09_RULES;
}

export function getR09RegistrySnapshot(): K10RuleRegistrySnapshot {
  return {
    registryVersion: R09_ADJUDICATION_REGISTRY_VERSION,
    totalRules: RAW_R09_RULES.length,
    rules: RAW_R09_RULES,
  };
}
