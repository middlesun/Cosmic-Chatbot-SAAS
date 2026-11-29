/**
 * Canonical Strength Calculation Engine — Phase 3 (S05): Bhavadhipati Bala (Lordship Strength)
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 * Resolves each house's lord strictly from the selected `HouseGeometryContract` and binds
 * that lord's canonical Shadbala total without ever falling back to raw provider Shadbala.
 * Explicitly propagates `PROVISIONAL`, `PARTIALLY_CALCULATED`, and `BLOCKED_MISSING_INPUT`.
 */

import type { CanonicalShadbalaCompilationResult } from '../shadbala/shadbalaCompiler';
import {
  aggregateMethodologicalVerification,
  createStrengthCalculationRecord,
  isMethodologicallyEligibleForCanonicalPrimary,
} from '../shadbala/recordHelper';
import {
  CLASSICAL_STRENGTH_HOUSES,
  type ClassicalStrengthHouse,
  type ClassicalStrengthPlanet,
  type NormalizedStrengthInputBundle,
  type StrengthApplicabilityStatus,
  type StrengthCalculationRecord,
} from '../types';
import type { HouseGeometryContract } from './houseReferenceResolver';

export interface BhavadhipatiBalaResult {
  conventionId: 'BHAVABALA_BHAVADHIPATI_BPHS';
  byHouse: Record<ClassicalStrengthHouse, StrengthCalculationRecord<number | null>>;
}

export function computeBhavadhipatiBala(params: {
  bundle: NormalizedStrengthInputBundle;
  houseContracts: Record<ClassicalStrengthHouse, HouseGeometryContract>;
  shadbala: CanonicalShadbalaCompilationResult;
}): BhavadhipatiBalaResult {
  const { bundle, houseContracts, shadbala } = params;
  const conventionId = 'BHAVABALA_BHAVADHIPATI_BPHS' as const;
  const byHouse = {} as Record<ClassicalStrengthHouse, StrengthCalculationRecord<number | null>>;

  for (const h of CLASSICAL_STRENGTH_HOUSES) {
    const contract = houseContracts[h];
    const houseEntityId = `H${h}`;
    const houseSystem = contract.houseSystem;

    if (
      contract.applicabilityStatus !== 'COMPLETE' ||
      contract.houseLord === null ||
      contract.houseSign === null
    ) {
      const reason = `Bhavadhipati Bala blocked for ${houseEntityId} (${houseSystem}): house sign/lord unresolved (${contract.missingInputs.join(', ') || 'missing house geometry'}). Never falls back silently to provider Shadbala.`;
      byHouse[h] = createStrengthCalculationRecord<number | null>({
        calculationId: `bhavabala:bhavadhipati:${houseEntityId}:${houseSystem}:${conventionId}`,
        chartVersion: bundle.chartFingerprint,
        entityType: 'house',
        entityId: houseEntityId,
        label: `House ${h}`,
        calculationFamily: 'bhavabala',
        componentId: 'bhavadhipati_bala',
        conventionId,
        applicabilityStatus: 'BLOCKED_MISSING_INPUT',
        resolvedInputRefs: [],
        missingInputs:
          contract.missingInputs.length > 0
            ? [...contract.missingInputs]
            : [`houseGeometry.${houseEntityId}.houseLord`],
        sourceEvidenceRefs: [...contract.sourceEvidenceRefs],
        mathematicalModelRef: 'bhava_lord_shadbala_dependency',
        ruleRefs: ['K02_HOUSE_GOVERNANCE_BHAVADHIPATI'],
        intermediateValues: {
          houseNumber: h,
          houseSystem,
          houseSign: contract.houseSign,
          houseLord: contract.houseLord,
          bhavaMadhya: contract.bhavaMadhya,
          providerFallbackAttempted: false,
        },
        rawResult: null,
        resultUnit: 'virupas',
        displayPrecision: 2,
        computationalVerification: 'blocked',
        sensitivity: {
          birthTimeSensitive: true,
          sandhiOrBoundaryRisk: false,
          conventionSensitive: true,
          uncertaintySources: ['input_uncertainty', 'dependency_uncertainty'],
          notes: [reason],
        },
        limitations: [reason, ...contract.limitations],
        dependencyRefs: [`house_geometry:${houseSystem}:${houseEntityId}:${contract.conventionId}`],
      });
      continue;
    }

    const lord: ClassicalStrengthPlanet = contract.houseLord;
    const lordShadbala = shadbala.byPlanet[lord];
    const lordRecord = lordShadbala.totalVirupasRecord;

    const status: StrengthApplicabilityStatus = lordShadbala.applicabilityStatus;
    const isResolved =
      (status === 'COMPLETE' || status === 'PROVISIONAL') &&
      lordShadbala.totalVirupas !== null &&
      Number.isFinite(lordShadbala.totalVirupas);

    const inheritedLordMethodological = aggregateMethodologicalVerification(
      'classical_standard',
      [contract.verificationStatus, lordRecord.methodologicalVerification]
    );
    const lordMethodologicallyDisputed =
      !isMethodologicallyEligibleForCanonicalPrimary(inheritedLordMethodological);

    const limitations = [...contract.limitations, ...lordRecord.limitations];
    if (!isResolved) {
      limitations.push(
        `House ${h} (${houseSystem}) lord ${lord} Shadbala status is ${status} (missing families: [${lordShadbala.missingOrBlockedFamilies.join(', ')}]); Bhavadhipati Bala set to null rather than promoting partial subtotal (${lordShadbala.knownComponentSubtotalVirupas?.toFixed(2) ?? 'null'}V) or falling back to provider Shadbala.`
      );
    } else if (status === 'PROVISIONAL') {
      limitations.push(
        `House ${h} (${houseSystem}) lord ${lord} carries PROVISIONAL Shadbala status propagated upstream.`
      );
    } else if (lordMethodologicallyDisputed) {
      limitations.push(
        `House ${h} (${houseSystem}) lord ${lord} Shadbala carries methodologicalVerification=${inheritedLordMethodological}; Bhavadhipati Bala (${lordShadbala.totalVirupas?.toFixed(2) ?? 'null'}V) is held provisional for analytical authority without downgrading unaffected houses.`
      );
    }

    const sourceEvidenceRefs = Array.from(
      new Set([
        ...contract.sourceEvidenceRefs,
        ...lordRecord.sourceEvidenceRefs,
        `shadbala:${lord}:total`,
      ])
    );

    byHouse[h] = createStrengthCalculationRecord<number | null>({
      calculationId: `bhavabala:bhavadhipati:${houseEntityId}:${houseSystem}:${conventionId}`,
      chartVersion: bundle.chartFingerprint,
      entityType: 'house',
      entityId: houseEntityId,
      label: `House ${h}`,
      calculationFamily: 'bhavabala',
      componentId: 'bhavadhipati_bala',
      conventionId,
      applicabilityStatus: status,
      resolvedInputRefs: [
        `house_geometry:${houseSystem}:${houseEntityId}:${contract.conventionId}`,
        ...(isResolved ? [lordRecord.calculationId] : []),
      ],
      missingInputs: [...lordRecord.missingInputs],
      sourceEvidenceRefs,
      mathematicalModelRef: 'bhava_lord_shadbala_dependency',
      ruleRefs: ['K02_HOUSE_GOVERNANCE_BHAVADHIPATI'],
      intermediateValues: {
        houseNumber: h,
        houseSystem,
        houseSignIndex: contract.houseSignIndex,
        houseSign: contract.houseSign,
        houseLord: lord,
        bhavaMadhya: contract.bhavaMadhya,
        lordShadbalaStatus: status,
        lordShadbalaMethodologicalVerification: lordRecord.methodologicalVerification,
        inheritedMethodologicalVerification: inheritedLordMethodological,
        lordShadbalaVirupas: lordShadbala.totalVirupas,
        lordShadbalaRupas: lordShadbala.totalRupas,
        lordKnownComponentSubtotalVirupas: lordShadbala.knownComponentSubtotalVirupas,
        lordMissingOrBlockedFamilies: lordShadbala.missingOrBlockedFamilies,
        providerFallbackAttempted: false,
      },
      rawResult: isResolved ? lordShadbala.totalVirupas : null,
      resultUnit: 'virupas',
      displayPrecision: 2,
      computationalVerification:
        status === 'COMPLETE'
          ? 'verified_internal'
          : status === 'PROVISIONAL'
          ? 'provisional'
          : 'blocked',
      methodologicalVerificationOverride: inheritedLordMethodological,
      sensitivity: {
        birthTimeSensitive: lordRecord.sensitivity.birthTimeSensitive || h === 1 || h === 10,
        sandhiOrBoundaryRisk:
          lordRecord.sensitivity.sandhiOrBoundaryRisk ||
          (contract.bhavaMadhya !== null &&
            ((contract.bhavaMadhya % 30) < 2 || (contract.bhavaMadhya % 30) > 28)),
        conventionSensitive: true,
        uncertaintySources: Array.from(
          new Set([
            ...lordRecord.sensitivity.uncertaintySources,
            'methodological_variation',
            ...(!isResolved || status === 'PROVISIONAL' || lordMethodologicallyDisputed
              ? (['dependency_uncertainty'] as const)
              : []),
          ])
        ),
        notes: Array.from(new Set(limitations)),
      },
      limitations: Array.from(new Set(limitations)),
      dependencyRefs: [
        `house_geometry:${houseSystem}:${houseEntityId}:${contract.conventionId}`,
        lordRecord.calculationId,
      ],
    });
  }

  return {
    conventionId,
    byHouse,
  };
}
