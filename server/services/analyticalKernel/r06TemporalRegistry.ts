/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — R06 Temporal Intelligence Rule Registry
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 * Follows the exact governance pattern of R01 (`r01QualificationRegistry.ts`), R03, and R05 (`r05DeliverabilityRegistry.ts`).
 * Prevents silent hardcoded thresholds or unregistered temporal heuristics from executing.
 */

import {
  R06_TEMPORAL_REGISTRY_VERSION,
  UnregisteredTemporalRuleError,
  type R06TemporalRuleDefinition,
} from './k09Types';

const RAW_R06_RULES: readonly R06TemporalRuleDefinition[] = [
  {
    ruleId: 'R06_TEMP_HALF_OPEN_CHRONOLOGY',
    version: '1.0.0',
    ruleFamily: 'temporal_intelligence',
    ruleClassification: 'mathematical_invariant',
    applicableCapabilities: ['TI01', 'TI02', 'TI16'],
    mathematicalMechanismId: 'TM01',
    requiredEvidence: ['CANONICAL_BIRTH_INSTANT', 'VEDIC_D1_PLANET_LONGITUDE'],
    mechanismId: 'TM01_HALF_OPEN_INTERVALS',
    sourceAttribution: {
      sourceType: 'proprietary',
      referenceCode: 'K09_SPEC_05_LAW_03',
      citation: 'All Dasha intervals and ATWs use strict half-open [startUtc, endUtcExclusive) bounds with explicit year-length basis.',
    },
    verificationStatus: 'verified_internal',
    knownLimitations: ['365.24219 mean tropical vs 365.25 Julian vs 360 Savana conventions shift deep sub-period boundaries.'],
    description: 'Enforces exact gap-free, overlap-free half-open intervals across MD->AD->PD->Sookshma->Prana.',
  },
  {
    ruleId: 'R06_TEMP_MULTI_LEVEL_AUTHORITY_ISOLATION',
    version: '1.0.0',
    ruleFamily: 'temporal_intelligence',
    ruleClassification: 'classical_qualification_rule',
    applicableCapabilities: ['TI02', 'TI03', 'TI04'],
    mathematicalMechanismId: 'TM03',
    requiredEvidence: ['K03_CONTEXTUAL_AUTHORITY', 'K08_RESPONSIBILITY_PROFILES'],
    mechanismId: 'TA01_TA08_AUTHORITY_PROFILE',
    sourceAttribution: {
      sourceType: 'classical',
      referenceCode: 'K09_SPEC_09_LAW_05_LAW_06',
      citation: 'Period lord functional authority is assessed per house lordship and hierarchy level, strictly separate from PHI health.',
    },
    verificationStatus: 'verified_internal',
    knownLimitations: ['No empirical scalar weights exist between MD, AD, PD, Sookshma, and Prana.'],
    description: 'Builds TA01–TA08 profiles and links active lords to K08 per-responsibility profiles without merging dual lordships.',
  },
  {
    ruleId: 'R06_TEMP_CO_PERIOD_RELATIONAL_INTERACTION',
    version: '1.0.0',
    ruleFamily: 'temporal_intelligence',
    ruleClassification: 'classical_methodological_convention',
    applicableCapabilities: ['TI05'],
    mathematicalMechanismId: 'TM02',
    requiredEvidence: ['K04_NIG_GRAPH', 'K05_INTERACTION_INTELLIGENCE'],
    mechanismId: 'CPI01_CPI12_PAIRWISE_INTERACTION',
    sourceAttribution: {
      sourceType: 'classical',
      referenceCode: 'K09_SPEC_12_LAW_07',
      citation: 'Active co-period lords interact across friendship, dispositor chain, aspects, yogas, doshas, and bottlenecks.',
    },
    verificationStatus: 'verified_internal',
    knownLimitations: ['Co-period tension and support remain distinct polarity vectors rather than averaged into one grade.'],
    description: 'Evaluates CPI01–CPI12 pairwise relationships across active MD/AD/PD/Sookshma stacks.',
  },
  {
    ruleId: 'R06_TEMP_CYCLE_SAFE_NATAL_ACTIVATION',
    version: '1.0.0',
    ruleFamily: 'temporal_intelligence',
    ruleClassification: 'mathematical_invariant',
    applicableCapabilities: ['TI06', 'TI07', 'TI08'],
    mathematicalMechanismId: 'TM11',
    requiredEvidence: ['K04_TARJAN_SCC_DISPOSITOR', 'K08_FUNCTIONAL_EXPRESSION_GRAPH'],
    mechanismId: 'TM11_NAG_TARJAN_SAFEGUARD',
    sourceAttribution: {
      sourceType: 'proprietary',
      referenceCode: 'K09_SPEC_14_LAW_08_LAW_09',
      citation: 'Natal activation graph propagation is bounded and damped at Tarjan SCC dispositor cycles to prevent infinite amplification.',
    },
    verificationStatus: 'verified_internal',
    knownLimitations: ['Activated configurations remain conditioned by K08 prerequisites and natal baseline.'],
    description: 'Propagates active period triggers through NAG with SCC damping and evaluates Configuration/Dependency Activation.',
  },
  {
    ruleId: 'R06_TEMP_CONTINUOUS_TRANSIT_PROXIMITY',
    version: '1.0.0',
    ruleFamily: 'temporal_intelligence',
    ruleClassification: 'method_specific_rule',
    applicableCapabilities: ['TI09', 'TI10'],
    mathematicalMechanismId: 'TM04',
    requiredEvidence: ['OFFLINE_MEEUS_SUN_MOON', 'TRANSIT_SNAPSHOT_OPTIONAL'],
    mechanismId: 'TM04_ANGULAR_PROXIMITY_AND_PHASE',
    sourceAttribution: {
      sourceType: 'astronomical',
      referenceCode: 'K09_SPEC_20_TM04',
      citation: 'Computes d = min(|λ1-λ2|, 360-|λ1-λ2|), δ = |d-θ|, linear/quadratic orb kernels, and applying/separating derivative.',
    },
    verificationStatus: 'verified_internal',
    knownLimitations: ['Offline Meeus provides Sun & Moon only; Mars..Ketu require external transitSnapshot or emit full_offline_planetary_ephemeris_unavailable.'],
    description: 'Evaluates true degree-based Transit State (TSR) and Transit–Natal Interaction (TNI01–TNI12) with honest ephemeris disclosure.',
  },
  {
    ruleId: 'R06_TEMP_FOUR_LAYER_TRANSIT_PERIOD_ALIGNMENT',
    version: '1.0.0',
    ruleFamily: 'temporal_intelligence',
    ruleClassification: 'proprietary_analytical_mechanism',
    applicableCapabilities: ['TI11'],
    mathematicalMechanismId: 'TM02',
    requiredEvidence: ['ACTIVE_DASHA_STACK', 'TRANSIT_NATAL_INTERACTIONS'],
    mechanismId: 'TI11_FOUR_LAYER_ALIGNMENT',
    sourceAttribution: {
      sourceType: 'proprietary',
      referenceCode: 'K09_SPEC_22_LAW_11',
      citation: 'Separates Dasha-lord self-transits and multi-layer structural corridors from unanchored transient noise.',
    },
    verificationStatus: 'verified_internal',
    knownLimitations: ['Multi-layer alignment increases structural coherence, never empirical probability.'],
    description: 'Classifies transit triggers against the 4-layer Dasha–Transit alignment hierarchy.',
  },
  {
    ruleId: 'R06_TEMP_LINEAGE_INDEPENDENT_CONVERGENCE',
    version: '1.0.0',
    ruleFamily: 'temporal_intelligence',
    ruleClassification: 'mathematical_invariant',
    applicableCapabilities: ['TI12', 'TI13'],
    mathematicalMechanismId: 'TM07',
    requiredEvidence: ['TEMPORAL_CLOCK_REGISTRY'],
    mechanismId: 'TM06_TM07_CONVERGENCE_AND_DEDUP',
    sourceAttribution: {
      sourceType: 'proprietary',
      referenceCode: 'K09_SPEC_26_LAW_12_LAW_13',
      citation: 'Measures Jaccard & containment concordance while discounting clocks derived from the same natal Moon/Dasha lineage.',
    },
    verificationStatus: 'verified_internal',
    knownLimitations: ['VIMSHOTTARI MD/AD/PD share one lineage and cannot independently confirm one another as separate clocks.'],
    description: 'Computes lineage-independent convergence across methodologically distinct clocks.',
  },
  {
    ruleId: 'R06_TEMP_DUAL_CHANNEL_ATW_SEGMENTATION',
    version: '1.0.0',
    ruleFamily: 'temporal_intelligence',
    ruleClassification: 'mathematical_invariant',
    applicableCapabilities: ['TI14', 'TI15', 'TI17'],
    mathematicalMechanismId: 'TM09',
    requiredEvidence: ['K08_DOMAIN_DELIVERABILITY', 'TEMPORAL_CONFLICT_LEDGER'],
    mechanismId: 'TM09_TM10_DUAL_CHANNEL_NO_PDA',
    sourceAttribution: {
      sourceType: 'proprietary',
      referenceCode: 'K09_SPEC_31_LAW_14_LAW_18',
      citation: 'Retains T(t) = (T_S(t), T_C(t)) and component vector F(t); strictly prohibits universal scalar multiplication P * D * A(t).',
    },
    verificationStatus: 'verified_internal',
    knownLimitations: ['ATW durations and F(t) vectors describe structural activation geometry, not outcome certainty.'],
    description: 'Preserves competing temporal channels and natal baseline non-creation across ATWs and Dynamic Domain Matrix.',
  },
  {
    ruleId: 'R06_TEMP_SENSITIVITY_CORE_ENVELOPE',
    version: '1.0.0',
    ruleFamily: 'temporal_intelligence',
    ruleClassification: 'mathematical_invariant',
    applicableCapabilities: ['TI18'],
    mathematicalMechanismId: 'TM12',
    requiredEvidence: ['CANONICAL_BIRTH_INSTANT', 'TIME_CONVENTION_PERTURBATIONS'],
    mechanismId: 'TM12_WCORE_WENVELOPE_SENSITIVITY',
    sourceAttribution: {
      sourceType: 'proprietary',
      referenceCode: 'K09_SPEC_44_LAW_19',
      citation: 'Computes invariant core W_core = ∩ W_i and plausible envelope W_envelope = ∪ W_i under birth-time & convention shifts.',
    },
    verificationStatus: 'verified_internal',
    knownLimitations: ['Sookshma/Prana sub-periods naturally exhibit higher birth-time and convention sensitivity than Mahadasha.'],
    description: 'Evaluates 7-dimension temporal sensitivity and robust core intervals.',
  },
  {
    ruleId: 'R06_TEMP_HISTORICAL_FALSIFIABILITY_AND_IMMUTABILITY',
    version: '1.0.0',
    ruleFamily: 'temporal_intelligence',
    ruleClassification: 'mathematical_invariant',
    applicableCapabilities: ['TI19', 'TI20'],
    mathematicalMechanismId: 'TM02',
    requiredEvidence: ['K08_COMPLETE_HASH'],
    mechanismId: 'K09_LAW_02_LAW_20_LAW_22',
    sourceAttribution: {
      sourceType: 'proprietary',
      referenceCode: 'K09_SPEC_45_48_LAWS_20_22',
      citation: 'Enforces natal K08 immutability, counterexample retention, deferred automated rectification, and immutable prospective logging.',
    },
    verificationStatus: 'verified_internal',
    knownLimitations: ['Automated birth-time rectification remains explicitly deferred per Law 21.'],
    description: 'Governs historical counterexample tracking, prospective prediction locks, and natal K08 non-mutation.',
  },
] as const;

const R06_RULE_MAP: ReadonlyMap<string, R06TemporalRuleDefinition> = new Map(
  RAW_R06_RULES.map((rule) => [rule.ruleId, rule])
);

export function assertRegisteredR06Rule(ruleId: string): R06TemporalRuleDefinition {
  const rule = R06_RULE_MAP.get(ruleId);
  if (!rule) {
    throw new UnregisteredTemporalRuleError(ruleId);
  }
  return rule;
}

export function getAllR06Rules(): readonly R06TemporalRuleDefinition[] {
  return RAW_R06_RULES;
}

export function getR06RegistrySnapshot(): {
  registryVersion: typeof R06_TEMPORAL_REGISTRY_VERSION;
  totalRules: number;
  rules: readonly R06TemporalRuleDefinition[];
} {
  return {
    registryVersion: R06_TEMPORAL_REGISTRY_VERSION,
    totalRules: RAW_R06_RULES.length,
    rules: RAW_R06_RULES,
  };
}

/**
 * TM01 & TM08: Exact half-open interval overlap [a1, b1) ∩ [a2, b2).
 */
export function computeTemporalIntervalOverlap(
  aStartMs: number,
  aEndMs: number,
  bStartMs: number,
  bEndMs: number
): {
  overlaps: boolean;
  overlapStartMs: number | null;
  overlapEndMs: number | null;
  overlapMs: number;
  overlapFractionOfShorter: number;
} {
  assertRegisteredR06Rule('R06_TEMP_HALF_OPEN_CHRONOLOGY');
  const start = Math.max(aStartMs, bStartMs);
  const end = Math.min(aEndMs, bEndMs);
  if (end <= start) {
    return {
      overlaps: false,
      overlapStartMs: null,
      overlapEndMs: null,
      overlapMs: 0,
      overlapFractionOfShorter: 0,
    };
  }
  const overlapMs = end - start;
  const durA = Math.max(1, aEndMs - aStartMs);
  const durB = Math.max(1, bEndMs - bStartMs);
  const shorter = Math.min(durA, durB);
  return {
    overlaps: true,
    overlapStartMs: start,
    overlapEndMs: end,
    overlapMs,
    overlapFractionOfShorter: Number((overlapMs / shorter).toFixed(6)),
  };
}

/**
 * TM04: Circular angular separation & proximity kernels (binary, linear, quadratic).
 */
export function computeAngularSeparationAndProximity(
  lon1Deg: number,
  lon2Deg: number,
  targetAngleDeg: number,
  orbLimitDeg: number
): {
  angularSeparationDeg: number;
  orbOffsetDeg: number;
  withinOrb: boolean;
  binaryGate: boolean;
  linearProximity: number;
  quadraticProximity: number;
} {
  assertRegisteredR06Rule('R06_TEMP_CONTINUOUS_TRANSIT_PROXIMITY');
  const norm = (x: number) => {
    const m = x % 360;
    return m < 0 ? m + 360 : m;
  };
  const diff = Math.abs(norm(lon1Deg) - norm(lon2Deg));
  const d = Math.min(diff, 360 - diff);
  const delta = Math.abs(d - targetAngleDeg);
  const safeOrb = Math.max(0.0001, orbLimitDeg);
  const withinOrb = delta <= safeOrb;
  const linear = withinOrb ? Math.max(0, 1 - delta / safeOrb) : 0;
  const quadratic = withinOrb ? Math.max(0, 1 - (delta / safeOrb) ** 2) : 0;
  return {
    angularSeparationDeg: Number(d.toFixed(6)),
    orbOffsetDeg: Number(delta.toFixed(6)),
    withinOrb,
    binaryGate: withinOrb,
    linearProximity: Number(linear.toFixed(6)),
    quadraticProximity: Number(quadratic.toFixed(6)),
  };
}

/**
 * Computes strictly directed forward zodiacal arc from `fromLonDeg` to `toLonDeg` in [0, 360)
 * and evaluates proximity to `targetForwardAngleDeg` (e.g. Mars +90°/+210°, Jupiter +120°/+240°,
 * Saturn +60°/+270°, universal 7th +180°, conjunction 0°).
 *
 * Unlike undirected `computeAngularSeparationAndProximity`, Mars in Leo (135°) -> Moon in Taurus (45°)
 * yields forwardArcDeg = 270° (10th house), NOT 90° (4th house).
 * `signedErrDeg` is positive when `fromLonDeg + targetForwardAngleDeg` has moved past `toLonDeg`
 * (monotonic across root crossings for direct planetary motion).
 */
export function computeDirectedForwardAspectProximity(
  fromLonDeg: number,
  toLonDeg: number,
  targetForwardAngleDeg: number,
  orbLimitDeg: number
): {
  directedForwardArcDeg: number;
  signedErrDeg: number;
  orbOffsetDeg: number;
  withinOrb: boolean;
  binaryGate: boolean;
  linearProximity: number;
  quadraticProximity: number;
} {
  assertRegisteredR06Rule('R06_TEMP_CONTINUOUS_TRANSIT_PROXIMITY');
  const norm = (x: number) => {
    const m = x % 360;
    return m < 0 ? m + 360 : m;
  };
  const wrap180 = (x: number) => {
    let r = ((x % 360) + 360) % 360;
    if (r > 180) r -= 360;
    return r;
  };
  const fromNorm = norm(fromLonDeg);
  const toNorm = norm(toLonDeg);
  const targetNorm = norm(targetForwardAngleDeg);
  const forwardArc = norm(toNorm - fromNorm);
  const signedErr = wrap180(norm(fromNorm + targetNorm) - toNorm);
  const delta = Math.abs(signedErr);
  const safeOrb = Math.max(0.0001, orbLimitDeg);
  const withinOrb = delta <= safeOrb;
  const linear = withinOrb ? Math.max(0, 1 - delta / safeOrb) : 0;
  const quadratic = withinOrb ? Math.max(0, 1 - (delta / safeOrb) ** 2) : 0;
  return {
    directedForwardArcDeg: Number(forwardArc.toFixed(6)),
    signedErrDeg: Number(signedErr.toFixed(6)),
    orbOffsetDeg: Number(delta.toFixed(6)),
    withinOrb,
    binaryGate: withinOrb,
    linearProximity: Number(linear.toFixed(6)),
    quadraticProximity: Number(quadratic.toFixed(6)),
  };
}

export interface ParashariWholeSignAspectSpec {
  isParashariAspect: boolean;
  wholeSignHouseOffset: number;
  aspectKind: 'parashari_conjunction' | 'parashari_7th' | 'parashari_special' | null;
  targetForwardAngleDeg: number | null;
  label: string;
}

/**
 * Classical Parashari whole-sign Graha Drishti (strictly directed forward by sign offset,
 * valid across the full target sign independent of degree orb):
 *   - All planets: 7th (+180°)
 *   - Mars: 4th (+90°), 8th (+210°)
 *   - Jupiter: 5th (+120°), 9th (+240°)
 *   - Saturn: 3rd (+60°), 10th (+270°)
 *   - Conjunction (same sign, offset 1): handled separately as 'parashari_conjunction' (0°).
 * Rahu/Ketu follow universal 7th-only unless an explicit node-drishti convention is requested.
 */
export function getParashariWholeSignAspect(
  planet: string,
  fromSignIdx: number,
  toSignIdx: number
): ParashariWholeSignAspectSpec {
  const fromS = ((Math.floor(fromSignIdx) % 12) + 12) % 12;
  const toS = ((Math.floor(toSignIdx) % 12) + 12) % 12;
  const offset = ((toS - fromS + 12) % 12) + 1;

  if (offset === 1) {
    return {
      isParashariAspect: false,
      wholeSignHouseOffset: 1,
      aspectKind: 'parashari_conjunction',
      targetForwardAngleDeg: 0,
      label: 'Conjunction (same sign)',
    };
  }
  if (offset === 7) {
    return {
      isParashariAspect: true,
      wholeSignHouseOffset: 7,
      aspectKind: 'parashari_7th',
      targetForwardAngleDeg: 180,
      label: '7th-house aspect (Parashari)',
    };
  }
  if (planet === 'Mars' && (offset === 4 || offset === 8)) {
    return {
      isParashariAspect: true,
      wholeSignHouseOffset: offset,
      aspectKind: 'parashari_special',
      targetForwardAngleDeg: offset === 4 ? 90 : 210,
      label: `${offset}th-house special aspect (Parashari)`,
    };
  }
  if (planet === 'Jupiter' && (offset === 5 || offset === 9)) {
    return {
      isParashariAspect: true,
      wholeSignHouseOffset: offset,
      aspectKind: 'parashari_special',
      targetForwardAngleDeg: offset === 5 ? 120 : 240,
      label: `${offset}th-house special aspect (Parashari)`,
    };
  }
  if (planet === 'Saturn' && (offset === 3 || offset === 10)) {
    return {
      isParashariAspect: true,
      wholeSignHouseOffset: offset,
      aspectKind: 'parashari_special',
      targetForwardAngleDeg: offset === 3 ? 60 : 270,
      label: `${offset}th-house special aspect (Parashari)`,
    };
  }
  return {
    isParashariAspect: false,
    wholeSignHouseOffset: offset,
    aspectKind: null,
    targetForwardAngleDeg: null,
    label: `${offset}th-house separation (not Parashari drishti)`,
  };
}

/**
 * TM12: Compute robust core W_core = ∩ W_i and plausible envelope W_envelope = ∪ W_i.
 */
export function computeRobustCoreAndEnvelopeIntervals(
  scenarioTargetSets: readonly (readonly string[])[]
): {
  wCore: string[];
  wEnvelope: string[];
} {
  assertRegisteredR06Rule('R06_TEMP_SENSITIVITY_CORE_ENVELOPE');
  if (scenarioTargetSets.length === 0) {
    return { wCore: [], wEnvelope: [] };
  }
  const envelopeSet = new Set<string>();
  for (const list of scenarioTargetSets) {
    for (const item of list) envelopeSet.add(item);
  }
  const firstSet = new Set(scenarioTargetSets[0]);
  const wCore = Array.from(firstSet).filter((item) =>
    scenarioTargetSets.every((list) => list.includes(item))
  );
  return {
    wCore: wCore.sort(),
    wEnvelope: Array.from(envelopeSet).sort(),
  };
}
