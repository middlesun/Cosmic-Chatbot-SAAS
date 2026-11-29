/**
 * Canonical Strength Calculation Engine — Phase 5 (S09): Canonical Selection Policy
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 *
 * Explicitly governs how downstream analytical layers (K01-K04) distinguish:
 *   - `'selected_analytical_input'`: Eligible canonical calculation selected as primary input
 *   - `'canonical_calculated'`: Deterministic Canonical Strength Engine calculation
 *   - `'provider_observation'`: Upstream provider strength payload (e.g., AstroWay/FreeAstroAPI)
 *   - `'alternative_convention'`: Preserved non-primary classical/software convention (e.g., AstroWay Placidus midpoint Bhavabala or Sun 5.0 Rupa threshold)
 *   - `'provisional_observation'`: Incomplete, partial, unverified, or provisional calculation/observation
 *
 * Non-Negotiable Rules:
 *   - Zero silent averaging across conventions or between provider and canonical numbers.
 *   - Zero silent coercion of missing/partial values to 0.
 *   - Partial subtotals NEVER promote to `COMPLETE` / `selected_analytical_input`.
 *   - `empiricalStatus` remains `'not_validated'` until external JHora/PyJHora/SwissEph validation.
 */

import type { LayerBMasterChartRecord } from '../types';
import type { CanonicalStrengthEngineResult } from './strengthCompiler';
import {
  CANONICAL_STRENGTH_SCHEMA_VERSION,
  CLASSICAL_STRENGTH_HOUSES,
  CLASSICAL_STRENGTH_PLANETS,
  type ClassicalStrengthHouse,
  type ClassicalStrengthPlanet,
  type StrengthApplicabilityStatus,
  type StrengthEmpiricalStatus,
  type StrengthSelectionSourceRole,
} from './types';

export type CanonicalStrengthDomain =
  | 'shadbala'
  | 'bhavabala'
  | 'ishta_kashta'
  | 'minimum_strength';

export interface SelectionSourceCandidate {
  role: StrengthSelectionSourceRole;
  sourceKind: 'canonical_calculated' | 'provider_observation' | 'alternative_convention' | 'provisional_observation';
  calculationId: string | null;
  conventionId: string | null;
  applicabilityStatus: StrengthApplicabilityStatus | 'PROVIDER_REPORTED' | 'UNAVAILABLE';
  valueSummary: number | string | null;
  unit: string | null;
  notes: string[];
}

export interface CanonicalStrengthSelectionDecision {
  domain: CanonicalStrengthDomain;
  subjectType: 'planet' | 'house';
  subjectId: string;
  selectedRole: StrengthSelectionSourceRole;
  selectedSourceKind: 'canonical_calculated' | 'provider_observation' | 'provisional_observation' | 'unavailable';
  selectedCalculationId: string | null;
  selectedConventionId: string | null;
  applicabilityStatus: StrengthApplicabilityStatus | 'UNAVAILABLE';
  eligibleForCanonicalPrimary: boolean;
  isProvisional: boolean;
  fallbackApplied: boolean;
  fallbackReason: string | null;
  empiricalStatus: StrengthEmpiricalStatus;
  nonAveragingGuarantee: true;
  availableSources: SelectionSourceCandidate[];
  caveats: string[];
}

export interface CanonicalStrengthDatasetSelectionSummary {
  domain: CanonicalStrengthDomain;
  eligibleCount: number;
  totalEntities: number;
  provisionalCount: number;
  unavailableOrBlockedCount: number;
  recommendedManifestState: 'internally_verified' | 'provisional' | 'unavailable';
  selectedPrimarySourceKind:
    | 'canonical_calculated'
    | 'mixed_canonical_and_provisional'
    | 'provisional_observation'
    | 'unavailable';
  caveats: string[];
}

export interface CanonicalStrengthSelectionPolicyResult {
  schemaVersion: typeof CANONICAL_STRENGTH_SCHEMA_VERSION;
  chartFingerprint: string;
  policyVersion: 's09.selection_policy.1.0';
  empiricalStatus: StrengthEmpiricalStatus;
  nonAveragingGuarantee: true;
  zeroCoercionGuarantee: true;
  shadbalaByPlanet: Record<ClassicalStrengthPlanet, CanonicalStrengthSelectionDecision>;
  bhavabalaByHouse: Record<ClassicalStrengthHouse, CanonicalStrengthSelectionDecision>;
  ishtaKashtaByPlanet: Record<ClassicalStrengthPlanet, CanonicalStrengthSelectionDecision>;
  minimumStrengthByPlanet: Record<ClassicalStrengthPlanet, CanonicalStrengthSelectionDecision>;
  excludedEntities: {
    Rahu: 'NOT_APPLICABLE';
    Ketu: 'NOT_APPLICABLE';
    Ascendant: 'NOT_APPLICABLE';
  };
  datasetSummaries: Record<CanonicalStrengthDomain, CanonicalStrengthDatasetSelectionSummary>;
}

function asObj(val: unknown): Record<string, unknown> | null {
  return val && typeof val === 'object' && !Array.isArray(val)
    ? (val as Record<string, unknown>)
    : null;
}

function numOrNull(val: unknown): number | null {
  return typeof val === 'number' && Number.isFinite(val) ? val : null;
}

function normalizeName(raw: unknown): string {
  return typeof raw === 'string' ? raw.trim().toLowerCase() : '';
}

function findProviderShadbalaRow(
  master: LayerBMasterChartRecord | null | undefined,
  planet: ClassicalStrengthPlanet
): { totalVirupas: number; rupas: number; requiredRupas: number; ratio: number } | null {
  const row = master?.shadbalaReconciliation?.data?.perPlanet?.find(
    (p) => normalizeName(p.planet) === planet.toLowerCase()
  );
  if (!row?.provider) return null;
  if (!Number.isFinite(row.provider.totalVirupas) || row.provider.totalVirupas <= 0) return null;
  return {
    totalVirupas: row.provider.totalVirupas,
    rupas: row.provider.rupas,
    requiredRupas: row.provider.requiredRupas,
    ratio: row.provider.ratio,
  };
}

function findProviderIshtaKashta(
  master: LayerBMasterChartRecord | null | undefined,
  planet: ClassicalStrengthPlanet
): { ishta: number | null; kashta: number | null } | null {
  const ikObj = asObj(master?.providerExtendedDatasets?.ishtaKashtaPhala);
  const byPlanet = asObj(ikObj?.byPlanet);
  if (!byPlanet) return null;
  for (const [k, v] of Object.entries(byPlanet)) {
    if (normalizeName(k) === planet.toLowerCase()) {
      const entry = asObj(v);
      if (!entry) return null;
      const ishta = numOrNull(entry.ishta);
      const kashta = numOrNull(entry.kashta);
      if (ishta === null && kashta === null) return null;
      return { ishta, kashta };
    }
  }
  return null;
}

function findProviderBhavabalaHouse(
  master: LayerBMasterChartRecord | null | undefined,
  house: ClassicalStrengthHouse
): { totalVirupas: number | null; totalRupas: number | null } | null {
  const bb = asObj(master?.providerExtendedDatasets?.bhavabala);
  const houses = Array.isArray(bb?.houses) ? bb!.houses : [];
  for (const raw of houses) {
    const hObj = asObj(raw);
    if (!hObj) continue;
    if (numOrNull(hObj.house) === house) {
      const totalVirupas = numOrNull(hObj.totalVirupa ?? hObj.totalVirupas);
      const totalRupas = numOrNull(hObj.totalRupa ?? hObj.totalRupas);
      if (totalVirupas === null && totalRupas === null) return null;
      return { totalVirupas, totalRupas };
    }
  }
  return null;
}

function summarizeDomainDecisions(
  domain: CanonicalStrengthDomain,
  decisions: CanonicalStrengthSelectionDecision[],
  extraCaveats: string[] = []
): CanonicalStrengthDatasetSelectionSummary {
  const totalEntities = decisions.length;
  const eligibleCount = decisions.filter((d) => d.eligibleForCanonicalPrimary).length;
  const provisionalCount = decisions.filter(
    (d) => !d.eligibleForCanonicalPrimary && d.selectedSourceKind !== 'unavailable'
  ).length;
  const unavailableOrBlockedCount = decisions.filter(
    (d) => d.selectedSourceKind === 'unavailable'
  ).length;

  const caveats = Array.from(
    new Set([
      ...extraCaveats,
      ...decisions.flatMap((d) => d.caveats),
    ])
  ).slice(0, 12);

  let recommendedManifestState: CanonicalStrengthDatasetSelectionSummary['recommendedManifestState'] =
    'unavailable';
  let selectedPrimarySourceKind: CanonicalStrengthDatasetSelectionSummary['selectedPrimarySourceKind'] =
    'unavailable';

  if (eligibleCount === totalEntities && totalEntities > 0 && extraCaveats.length === 0) {
    recommendedManifestState = 'internally_verified';
    selectedPrimarySourceKind = 'canonical_calculated';
  } else if (eligibleCount === totalEntities && totalEntities > 0) {
    // e.g., minimum_strength with convention flip caveat stays provisional
    recommendedManifestState = 'provisional';
    selectedPrimarySourceKind = 'canonical_calculated';
  } else if (eligibleCount > 0 || provisionalCount > 0) {
    recommendedManifestState = 'provisional';
    selectedPrimarySourceKind =
      eligibleCount > 0 ? 'mixed_canonical_and_provisional' : 'provisional_observation';
  }

  return {
    domain,
    eligibleCount,
    totalEntities,
    provisionalCount,
    unavailableOrBlockedCount,
    recommendedManifestState,
    selectedPrimarySourceKind,
    caveats,
  };
}

export function evaluateCanonicalStrengthSelectionPolicy(
  engineResult: CanonicalStrengthEngineResult,
  master?: LayerBMasterChartRecord | null
): CanonicalStrengthSelectionPolicyResult {
  const shadbalaByPlanet = {} as Record<ClassicalStrengthPlanet, CanonicalStrengthSelectionDecision>;
  const ishtaKashtaByPlanet = {} as Record<ClassicalStrengthPlanet, CanonicalStrengthSelectionDecision>;
  const minimumStrengthByPlanet = {} as Record<ClassicalStrengthPlanet, CanonicalStrengthSelectionDecision>;
  const bhavabalaByHouse = {} as Record<ClassicalStrengthHouse, CanonicalStrengthSelectionDecision>;

  for (const planet of CLASSICAL_STRENGTH_PLANETS) {
    // 1. Shadbala selection
    const pSum = engineResult.shadbala.byPlanet[planet];
    const pRec = pSum.totalVirupasRecord;
    const provSb = findProviderShadbalaRow(master, planet);
    const sbSources: SelectionSourceCandidate[] = [];

    const canonicalEligible =
      pSum.applicabilityStatus === 'COMPLETE' &&
      pSum.totalVirupas !== null &&
      Number.isFinite(pSum.totalVirupas) &&
      pRec.computationalVerification === 'verified_internal';

    if (canonicalEligible) {
      sbSources.push({
        role: 'selected_analytical_input',
        sourceKind: 'canonical_calculated',
        calculationId: pRec.calculationId,
        conventionId: pRec.conventionId,
        applicabilityStatus: pSum.applicabilityStatus,
        valueSummary: pSum.totalVirupas,
        unit: 'virupas',
        notes: [
          'Canonical 6-family Shadbala is COMPLETE and internally verified; promoted to selected_analytical_input without replacing provider observation.',
        ],
      });
    } else if (
      pSum.applicabilityStatus === 'PROVISIONAL' ||
      pSum.applicabilityStatus === 'PARTIALLY_CALCULATED'
    ) {
      sbSources.push({
        role: 'provisional_observation',
        sourceKind: 'provisional_observation',
        calculationId: pRec.calculationId,
        conventionId: pRec.conventionId,
        applicabilityStatus: pSum.applicabilityStatus,
        valueSummary: pSum.totalVirupas ?? pSum.knownComponentSubtotalVirupas,
        unit: 'virupas',
        notes: [
          `Canonical Shadbala for ${planet} has status "${pSum.applicabilityStatus}"${
            pSum.missingOrBlockedFamilies.length > 0
              ? ` (missing/blocked: ${pSum.missingOrBlockedFamilies.join(', ')})`
              : ''
          }; cannot be promoted as non-provisional selected_analytical_input.`,
        ],
      });
    }

    if (provSb) {
      sbSources.push({
        role: 'provider_observation',
        sourceKind: 'provider_observation',
        calculationId: null,
        conventionId: 'PROVIDER_SHADBALA_OBSERVATION',
        applicabilityStatus: 'PROVIDER_REPORTED',
        valueSummary: provSb.totalVirupas,
        unit: 'virupas',
        notes: ['Preserved upstream provider Shadbala observation (never overwritten or averaged).'],
      });
    }

    const sbCaveats = [...pRec.limitations];
    if (provSb && pSum.totalVirupas !== null) {
      const delta = Number((pSum.totalVirupas - provSb.totalVirupas).toFixed(2));
      sbCaveats.push(`Canonical vs provider observation delta=${delta} Virupas (preserved unaveraged).`);
    }

    shadbalaByPlanet[planet] = {
      domain: 'shadbala',
      subjectType: 'planet',
      subjectId: planet,
      selectedRole: canonicalEligible
        ? 'selected_analytical_input'
        : 'provisional_observation',
      selectedSourceKind: canonicalEligible
        ? 'canonical_calculated'
        : pSum.applicabilityStatus === 'PROVISIONAL' ||
          pSum.applicabilityStatus === 'PARTIALLY_CALCULATED' ||
          pSum.totalVirupas !== null ||
          provSb !== null
        ? 'provisional_observation'
        : 'unavailable',
      selectedCalculationId:
        canonicalEligible ||
        pSum.applicabilityStatus === 'PROVISIONAL' ||
        pSum.applicabilityStatus === 'PARTIALLY_CALCULATED' ||
        pSum.totalVirupas !== null
          ? pRec.calculationId
          : null,
      selectedConventionId: pRec.conventionId,
      applicabilityStatus: pSum.applicabilityStatus,
      eligibleForCanonicalPrimary: canonicalEligible,
      isProvisional: !canonicalEligible,
      fallbackApplied: !canonicalEligible,
      fallbackReason: canonicalEligible
        ? null
        : pSum.applicabilityStatus === 'PROVISIONAL'
        ? 'Canonical Shadbala carries a provisional family/subcomponent; retained as provisional_observation.'
        : pSum.applicabilityStatus === 'PARTIALLY_CALCULATED'
        ? `Partial Shadbala (${pSum.missingOrBlockedFamilies.join(', ')}) cannot masquerade as COMPLETE; fallback to provisional/provider observation.`
        : provSb
        ? 'Canonical Shadbala blocked; falling back to provider_observation with provisional ceiling.'
        : 'Both canonical and provider Shadbala unavailable (zero-coercion guard).',
      empiricalStatus: 'not_validated',
      nonAveragingGuarantee: true,
      availableSources: sbSources,
      caveats: sbCaveats,
    };

    // 2. Ishta / Kashta selection
    const ikSum = engineResult.ishtaKashta.byPlanet[planet];
    const ikRec = ikSum.record;
    const provIk = findProviderIshtaKashta(master, planet);
    const ikSources: SelectionSourceCandidate[] = [];
    const ikEligible =
      ikRec.applicabilityStatus === 'COMPLETE' &&
      ikSum.value !== null &&
      ikRec.computationalVerification === 'verified_internal';

    if (ikEligible) {
      ikSources.push({
        role: 'selected_analytical_input',
        sourceKind: 'canonical_calculated',
        calculationId: ikRec.calculationId,
        conventionId: ikRec.conventionId,
        applicabilityStatus: ikRec.applicabilityStatus,
        valueSummary: `${ikSum.value!.ishtaVirupas.toFixed(2)}/${ikSum.value!.kashtaVirupas.toFixed(2)}`,
        unit: 'virupas',
        notes: ['Canonical independent geometric Ishta/Kashta is COMPLETE.'],
      });
    } else if (ikSum.value !== null) {
      ikSources.push({
        role: 'provisional_observation',
        sourceKind: 'provisional_observation',
        calculationId: ikRec.calculationId,
        conventionId: ikRec.conventionId,
        applicabilityStatus: ikRec.applicabilityStatus,
        valueSummary: `${ikSum.value.ishtaVirupas.toFixed(2)}/${ikSum.value.kashtaVirupas.toFixed(2)}`,
        unit: 'virupas',
        notes: [`Canonical Ishta/Kashta is ${ikRec.applicabilityStatus}.`],
      });
    }

    if (provIk) {
      ikSources.push({
        role: 'provider_observation',
        sourceKind: 'provider_observation',
        calculationId: null,
        conventionId: 'PROVIDER_ISHTA_KASHTA_OBSERVATION',
        applicabilityStatus: 'PROVIDER_REPORTED',
        valueSummary: `${provIk.ishta ?? 'null'}/${provIk.kashta ?? 'null'}`,
        unit: 'virupas',
        notes: ['Preserved upstream provider Ishta/Kashta observation (yellow quality on AstroWay).'],
      });
    }

    ishtaKashtaByPlanet[planet] = {
      domain: 'ishta_kashta',
      subjectType: 'planet',
      subjectId: planet,
      selectedRole: ikEligible
        ? 'selected_analytical_input'
        : 'provisional_observation',
      selectedSourceKind: ikEligible
        ? 'canonical_calculated'
        : ikSum.value !== null || provIk !== null
        ? 'provisional_observation'
        : 'unavailable',
      selectedCalculationId: ikSum.value !== null ? ikRec.calculationId : null,
      selectedConventionId: ikRec.conventionId,
      applicabilityStatus: ikRec.applicabilityStatus,
      eligibleForCanonicalPrimary: ikEligible,
      isProvisional: !ikEligible,
      fallbackApplied: !ikEligible,
      fallbackReason: ikEligible
        ? null
        : provIk
        ? 'Canonical Ishta/Kashta not COMPLETE; falling back to provisional/provider observation.'
        : 'Canonical and provider Ishta/Kashta unavailable.',
      empiricalStatus: 'not_validated',
      nonAveragingGuarantee: true,
      availableSources: ikSources,
      caveats: [...ikRec.limitations],
    };

    // 3. Minimum strength threshold selection (BPHS 6.5 vs Modern 5.0 Sun)
    const msSum = engineResult.minimumStrength.byPlanet[planet];
    const msRec = msSum.record;
    const msEligible =
      canonicalEligible &&
      msSum.applicabilityStatus === 'COMPLETE' &&
      msSum.evaluation !== null &&
      msRec.computationalVerification === 'verified_internal';
    const msSources: SelectionSourceCandidate[] = [];

    if (msSum.evaluation) {
      msSources.push({
        role: msEligible ? 'selected_analytical_input' : 'provisional_observation',
        sourceKind: msEligible ? 'canonical_calculated' : 'provisional_observation',
        calculationId: msRec.calculationId,
        conventionId: msRec.conventionId,
        applicabilityStatus: msSum.applicabilityStatus,
        valueSummary: msSum.evaluation.ratio,
        unit: 'ratio',
        notes: [
          `Evaluated against ${msSum.evaluation.conventionId} (${msSum.evaluation.requiredRupas} Rupas required).`,
        ],
      });
      if (planet === 'Sun') {
        msSources.push({
          role: 'alternative_convention',
          sourceKind: 'alternative_convention',
          calculationId: msRec.calculationId,
          conventionId: 'MIN_STRENGTH_MODERN_5_0_SUN',
          applicabilityStatus: msSum.applicabilityStatus,
          valueSummary: msSum.evaluation.modern5_0Comparison.ratio,
          unit: 'ratio',
          notes: [
            'Issue #5 Sun 5.0 Rupas software threshold preserved alongside BPHS 6.5 Rupas without averaging.',
          ],
        });
      }
    }

    const msCaveats = [...msRec.limitations];
    if (planet === 'Sun' && msSum.evaluation?.flipsPassFailBetween5_0And6_5) {
      msCaveats.push(
        'Issue #5 convention sensitivity: Sun minimum strength pass/fail flips between BPHS 6.5 Rupas and Modern 5.0 Rupas.'
      );
    }

    minimumStrengthByPlanet[planet] = {
      domain: 'minimum_strength',
      subjectType: 'planet',
      subjectId: planet,
      selectedRole: msEligible ? 'selected_analytical_input' : 'provisional_observation',
      selectedSourceKind: msEligible
        ? 'canonical_calculated'
        : msSum.evaluation !== null
        ? 'provisional_observation'
        : 'unavailable',
      selectedCalculationId: msSum.evaluation ? msRec.calculationId : null,
      selectedConventionId: msRec.conventionId,
      applicabilityStatus: msSum.applicabilityStatus,
      eligibleForCanonicalPrimary: msEligible,
      isProvisional: !msEligible || Boolean(msSum.evaluation?.flipsPassFailBetween5_0And6_5),
      fallbackApplied: !msEligible,
      fallbackReason: msEligible
        ? null
        : 'Minimum strength ratio inherits upstream Shadbala completeness/provisional gate.',
      empiricalStatus: 'not_validated',
      nonAveragingGuarantee: true,
      availableSources: msSources,
      caveats: msCaveats,
    };
  }

  // 4. Bhavabala (Sripati canonical vs AstroWay Placidus midpoint alternative vs raw provider)
  for (const h of CLASSICAL_STRENGTH_HOUSES) {
    const hSum = engineResult.bhavabala.canonical.byHouse[h];
    const hRec = hSum.totalVirupasRecord;
    const astroAlt = engineResult.bhavabala.astroWayPlacidusMidpointComparison?.byHouse[h] ?? null;
    const provBb = findProviderBhavabalaHouse(master, h);

    const hEligible =
      hSum.applicabilityStatus === 'COMPLETE' &&
      hSum.totalVirupas !== null &&
      Number.isFinite(hSum.totalVirupas) &&
      hRec.computationalVerification === 'verified_internal';

    const bbSources: SelectionSourceCandidate[] = [];
    if (hEligible) {
      bbSources.push({
        role: 'selected_analytical_input',
        sourceKind: 'canonical_calculated',
        calculationId: hRec.calculationId,
        conventionId: hRec.conventionId,
        applicabilityStatus: hSum.applicabilityStatus,
        valueSummary: hSum.totalVirupas,
        unit: 'virupas',
        notes: [
          `Canonical Sripati Bhavabala for H${h} is COMPLETE and internally verified (zero averaging with Placidus midpoint).`,
        ],
      });
    } else if (
      hSum.applicabilityStatus === 'PROVISIONAL' ||
      hSum.applicabilityStatus === 'PARTIALLY_CALCULATED'
    ) {
      bbSources.push({
        role: 'provisional_observation',
        sourceKind: 'provisional_observation',
        calculationId: hRec.calculationId,
        conventionId: hRec.conventionId,
        applicabilityStatus: hSum.applicabilityStatus,
        valueSummary: hSum.totalVirupas ?? hSum.knownComponentSubtotalVirupas,
        unit: 'virupas',
        notes: [
          `Canonical Sripati Bhavabala for H${h} has status "${hSum.applicabilityStatus}"${
            hSum.missingOrBlockedComponents.length > 0
              ? ` (missing/blocked: ${hSum.missingOrBlockedComponents.join(', ')})`
              : ''
          }; held under provisional ceiling.`,
        ],
      });
    }

    if (astroAlt) {
      bbSources.push({
        role: 'alternative_convention',
        sourceKind: 'alternative_convention',
        calculationId: astroAlt.totalVirupasRecord.calculationId,
        conventionId: astroAlt.totalVirupasRecord.conventionId,
        applicabilityStatus: astroAlt.applicabilityStatus,
        valueSummary: astroAlt.totalVirupas ?? astroAlt.knownComponentSubtotalVirupas,
        unit: 'virupas',
        notes: [
          'AstroWay Placidus midpoint-as-BHAVA_MADHYA alternative convention (Issue #1) preserved without averaging.',
        ],
      });
    }

    if (provBb) {
      bbSources.push({
        role: 'provider_observation',
        sourceKind: 'provider_observation',
        calculationId: null,
        conventionId: 'PROVIDER_BHAVABALA_OBSERVATION',
        applicabilityStatus: 'PROVIDER_REPORTED',
        valueSummary: provBb.totalVirupas ?? provBb.totalRupas,
        unit: provBb.totalVirupas !== null ? 'virupas' : 'rupas',
        notes: ['Preserved upstream provider Bhavabala observation (yellow quality on AstroWay).'],
      });
    }

    bhavabalaByHouse[h] = {
      domain: 'bhavabala',
      subjectType: 'house',
      subjectId: `H${h}`,
      selectedRole: hEligible ? 'selected_analytical_input' : 'provisional_observation',
      selectedSourceKind: hEligible
        ? 'canonical_calculated'
        : hSum.applicabilityStatus === 'PROVISIONAL' ||
          hSum.applicabilityStatus === 'PARTIALLY_CALCULATED' ||
          hSum.totalVirupas !== null ||
          provBb !== null
        ? 'provisional_observation'
        : 'unavailable',
      selectedCalculationId:
        hEligible ||
        hSum.applicabilityStatus === 'PROVISIONAL' ||
        hSum.applicabilityStatus === 'PARTIALLY_CALCULATED' ||
        hSum.totalVirupas !== null
          ? hRec.calculationId
          : null,
      selectedConventionId: hRec.conventionId,
      applicabilityStatus: hSum.applicabilityStatus,
      eligibleForCanonicalPrimary: hEligible,
      isProvisional: !hEligible,
      fallbackApplied: !hEligible,
      fallbackReason: hEligible
        ? null
        : hSum.applicabilityStatus === 'PROVISIONAL'
        ? `Canonical Bhavabala H${h} depends on provisional Shadbala Bhavadhipati or input caveats.`
        : hSum.applicabilityStatus === 'PARTIALLY_CALCULATED'
        ? `Partial Bhavabala H${h} (${hSum.missingOrBlockedComponents.join(', ')}) withheld from COMPLETE promotion.`
        : provBb
        ? `Canonical Bhavabala H${h} blocked; provider_observation retained under provisional ceiling.`
        : `Both canonical and provider Bhavabala unavailable for H${h}.`,
      empiricalStatus: 'not_validated',
      nonAveragingGuarantee: true,
      availableSources: bbSources,
      caveats: [...hRec.limitations],
    };
  }

  const sunFlip = Boolean(
    engineResult.minimumStrength.byPlanet.Sun.evaluation?.flipsPassFailBetween5_0And6_5
  );

  const datasetSummaries: Record<CanonicalStrengthDomain, CanonicalStrengthDatasetSelectionSummary> = {
    shadbala: summarizeDomainDecisions('shadbala', Object.values(shadbalaByPlanet)),
    bhavabala: summarizeDomainDecisions('bhavabala', Object.values(bhavabalaByHouse)),
    ishta_kashta: summarizeDomainDecisions('ishta_kashta', Object.values(ishtaKashtaByPlanet)),
    minimum_strength: summarizeDomainDecisions(
      'minimum_strength',
      Object.values(minimumStrengthByPlanet),
      sunFlip
        ? [
            'Issue #5 Sun minimum strength threshold flips pass/fail between BPHS 6.5 Rupas and Modern 5.0 Rupas; dataset held provisional.',
          ]
        : []
    ),
  };

  return {
    schemaVersion: CANONICAL_STRENGTH_SCHEMA_VERSION,
    chartFingerprint: engineResult.chartFingerprint,
    policyVersion: 's09.selection_policy.1.0',
    empiricalStatus: 'not_validated',
    nonAveragingGuarantee: true,
    zeroCoercionGuarantee: true,
    shadbalaByPlanet,
    bhavabalaByHouse,
    ishtaKashtaByPlanet,
    minimumStrengthByPlanet,
    excludedEntities: {
      Rahu: 'NOT_APPLICABLE',
      Ketu: 'NOT_APPLICABLE',
      Ascendant: 'NOT_APPLICABLE',
    },
    datasetSummaries,
  };
}
