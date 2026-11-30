/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — Q01 Normalization Engine (N01–N08)
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 * Zero LLM calls, zero live API calls, zero DB writes, zero upstream mutation.
 *
 * Implements N01–N08 with strict Q01ScaleType & unit checks, mathematicalPrimitives.ts
 * circular arithmetic for N03, non-cardinal ordinal preservation (QI04) for N04,
 * R07 concentration/DCI delegation for N05, non-coerced indeterminate null for N07,
 * and explicit sorted monotonic anchors for N08.
 */

import {
  assertFiniteNumber,
  directedCircularArcDeg,
  normalizeAngle360,
  shortestCircularArcDeg,
  validateBoundedRange,
} from '../v2Engine/canonicalStrength/mathematicalPrimitives';
import { evaluateRuleMathModel } from './ruleRegistry';
import { evaluateThreeValuedQualification } from './q01EligibilityAndIndependence';
import {
  Q01_NORMALIZATION_CATALOG,
  assertQ01CardinalizationPolicyRegistered,
  assertQ01NormalizationMethodRegistered,
  buildQ01DeterministicRecordId,
} from './q01Registry';
import {
  Q01NonFabricationError,
  Q01ScaleCompatibilityError,
  Q01UsagePolicyBlockedError,
  type Q01DistributionContract,
  type Q01GatingAuditRecord,
  type Q01IndicatorSpec,
  type Q01MeasurementProperty,
  type Q01MeasurementState,
  type Q01NormalizationMethodId,
  type Q01PiecewiseBoundarySemantics,
  type Q01SaturationModelId,
  type Q01ScaleContract,
  type QuantitativeIndicatorRecord,
} from './q01Types';
import type { EvidenceEntityRef, PropagatedTrustLevel } from './types';

export { evaluateThreeValuedQualification };

function cleanZero(val: number): number {
  return Object.is(val, -0) ? 0 : val;
}

function round6(val: number): number {
  const r = Math.round(val * 1_000_000) / 1_000_000;
  return cleanZero(r);
}

export interface NormalizeQ01IndicatorParams {
  methodId: Q01NormalizationMethodId | 'k05_three_valued_qualification';
  scale: Q01ScaleContract;
  rawValue: number | string | boolean | null | undefined;
  /**
   * N01: Reference standard denominator (e.g., BPHS min rupas) and optional min/clampBounds
   */
  threshold?: number;
  referenceValue?: number;
  minValue?: number;
  maxValue?: number;
  clampBounds?: { min: number; max: number } | null;
  /**
   * N02: Signed neutral-centered deviation (midpoint/halfSpan) OR unsigned bounded [0,1]
   */
  unsignedBounded?: boolean;
  midpoint?: number;
  halfSpan?: number;
  /**
   * N03: Circular / angular proximity parameters (reuses mathematicalPrimitives.ts; descriptive-only)
   */
  angleA?: number;
  angleB?: number;
  orbLimit?: number;
  directed?: boolean;
  /**
   * N04: Discrete ordinal metadata (QI04 non-cardinalized by default; requires registered cardinalizationPolicyId if cardinalized)
   */
  ordinalRank?: number;
  totalLevels?: number;
  categoryLabel?: string | null;
  cardinalizationPolicyId?: string | null;
  /**
   * N05: Structural concentration / density parameters
   */
  shares?: readonly number[];
  basinCounts?: Readonly<Record<string, number>> | readonly number[];
  totalExpectedPopulation?: number;
  edgeCount?: number;
  maxPossibleEdges?: number;
  /**
   * N06: Explicitly registered parameterized saturation (zero default astrological constants)
   */
  saturationModelId?: Q01SaturationModelId;
  saturationRateK?: number;
  asymptoteL?: number;
  /**
   * N07: Piecewise reference anchor knots [(x_k, y_k)], explicit boundary semantics, and provenance
   */
  anchorKnots?: ReadonlyArray<{ x: number; y: number }>;
  boundarySemantics?: Q01PiecewiseBoundarySemantics;
  provenanceNote?: string;
  /**
   * N08: Distribution-relative reference-population contract (blocks live chart calibration)
   */
  distributionContract?: Q01DistributionContract;
  /**
   * If true, throws Q01NonFabricationError when rawValue is missing (null/undefined)
   * on numeric methods instead of returning measurementState='missing'.
   */
  throwOnMissing?: boolean;
}

export interface NormalizeQ01IndicatorResult {
  methodId: Q01NormalizationMethodId | 'k05_three_valued_qualification';
  valid: boolean;
  measurementState: Q01MeasurementState;
  rawValue: number | string | boolean | null;
  normalizedValue: number | null;
  clamped: boolean;
  clampBounds: { min: number; max: number } | null;
  clampedDirection?: 'low' | 'high' | null;
  isDescriptiveOnly?: boolean;
  ordinalDetails: {
    ordinalRank: number;
    totalLevels: number;
    categoryLabel: string | null;
    isCardinalized: boolean;
    cardinalizationPolicyId?: string | null;
  } | null;
  circularDiagnostics?: {
    angleADeg: number;
    angleBDeg: number;
    normalizedAngleA: number;
    normalizedAngleB: number;
    shortestArcDeg: number;
    directedArcDeg: number;
  } | null;
  distributionDetails?: Record<string, unknown> | null;
  formulaTrace: string;
  reason: string;
  provenanceNote: string | null;
  uncalibratedSyntheticOnly: boolean;
  empiricalStatus: 'not_validated';
}

export function assertQ01NormalizationScaleCompatible(
  methodId: Q01NormalizationMethodId,
  scale: Q01ScaleContract,
  options: { unsignedBounded?: boolean; cardinalizationPolicyId?: string | null } = {}
): void {
  const spec = assertQ01NormalizationMethodRegistered(methodId);

  if (scale.scaleType === 'ordinal' && methodId !== 'N04') {
    throw new Q01ScaleCompatibilityError(
      'QI04',
      scale.scaleType,
      `QI04 violation: ordinal scale indicator cannot be silently cardinalized via "${methodId}". Use N04.`
    );
  }

  if (methodId === 'N04' && scale.isCardinalized) {
    const policyId = scale.cardinalizationPolicyId ?? options.cardinalizationPolicyId;
    if (!policyId?.trim()) {
      throw new Q01ScaleCompatibilityError(
        'QI04',
        scale.scaleType,
        'QI04 violation: N04 requires isCardinalized=false unless an explicit registered Q01CardinalizationPolicy is declared.'
      );
    }
    assertQ01CardinalizationPolicyRegistered(policyId);
  }

  if (methodId === 'N02' && options.unsignedBounded !== true) {
    if (
      scale.polarity !== 'bidirectional_signed' &&
      scale.orientation !== 'signed_polarity_preserved'
    ) {
      throw new Q01ScaleCompatibilityError(
        'QI03',
        scale.scaleType,
        `QI03 violation: N02 signed normalization requires bidirectional_signed polarity or signed_polarity_preserved orientation (received polarity="${scale.polarity}", orientation="${scale.orientation}").`
      );
    }
  }

  if (!spec.supportedScales.includes(scale.scaleType)) {
    throw new Q01ScaleCompatibilityError(
      'QI04',
      scale.scaleType,
      `Normalization method "${methodId}" does not support scaleType="${scale.scaleType}" (supported: [${spec.supportedScales.join(', ')}]).`
    );
  }
}

export function normalizeQ01Indicator(
  params: NormalizeQ01IndicatorParams
): NormalizeQ01IndicatorResult {
  const { methodId, scale, rawValue } = params;
  if (methodId === 'k05_three_valued_qualification') {
    const qual = evaluateThreeValuedQualification(
      rawValue as Parameters<typeof evaluateThreeValuedQualification>[0]
    );
    return {
      methodId: 'k05_three_valued_qualification',
      valid: qual.valid,
      measurementState: qual.measurementState,
      rawValue: rawValue ?? 'indeterminate',
      normalizedValue: qual.value,
      clamped: false,
      clampBounds: null,
      isDescriptiveOnly: true,
      ordinalDetails: null,
      formulaTrace: qual.formulaTrace,
      reason: qual.reason,
      provenanceNote:
        params.provenanceNote ??
        'Non-N K05 three-valued qualification gate (logical/categorical, distinct from cardinal potency).',
      uncalibratedSyntheticOnly: false,
      empiricalStatus: 'not_validated',
    };
  }
  const spec = assertQ01NormalizationMethodRegistered(methodId);
  assertQ01NormalizationScaleCompatible(methodId, scale, {
    unsignedBounded: params.unsignedBounded,
    cardinalizationPolicyId: params.cardinalizationPolicyId,
  });

  // Check for missing rawValue on methods that require an input
  if (rawValue === null || rawValue === undefined) {
    const hasAltInputs =
      (methodId === 'N03' &&
        typeof params.angleA === 'number' &&
        typeof params.angleB === 'number') ||
      (methodId === 'N05' &&
        (Boolean(params.shares) ||
          Boolean(params.basinCounts) ||
          typeof params.edgeCount === 'number')) ||
      (methodId === 'N04' && typeof params.ordinalRank === 'number');

    if (!hasAltInputs) {
      if (params.throwOnMissing) {
        throw new Q01NonFabricationError(
          `QI05 violation: missing rawValue for "${methodId}" cannot be fabricated or coerced to 0.`
        );
      }
      return {
        methodId,
        valid: false,
        measurementState: 'missing',
        rawValue: null,
        normalizedValue: null,
        clamped: false,
        clampBounds:
          params.clampBounds !== undefined ? params.clampBounds : (scale.bounds ?? null),
        ordinalDetails: null,
        formulaTrace: `${methodId} -> missing rawValue (QI05 non-fabrication)`,
        reason: 'Missing raw measurement; QI05 forbids fabricating baseline or coercing missing to 0.',
        provenanceNote: params.provenanceNote ?? null,
        uncalibratedSyntheticOnly: spec.calibrationStatus === 'uncalibrated_synthetic_only',
        empiricalStatus: 'not_validated',
      };
    }
  }

  // Reject NaN / ±Infinity strictly for numeric rawValues
  if (typeof rawValue === 'number' && !Number.isFinite(rawValue)) {
    throw new Q01NonFabricationError(
      `QI05 violation: non-finite numeric value (${String(rawValue)}) supplied to ${methodId}.`
    );
  }

  switch (methodId) {
    case 'N01': {
      if (typeof rawValue !== 'number') {
        throw new Q01ScaleCompatibilityError(
          'QI04',
          scale.scaleType,
          `N01 requires numeric rawValue, got ${typeof rawValue}.`
        );
      }
      const refVal = params.threshold ?? params.referenceValue;
      const minV = params.minValue ?? 0;
      if (
        typeof refVal !== 'number' ||
        !Number.isFinite(refVal) ||
        refVal <= minV
      ) {
        throw new Q01NonFabricationError(
          `QI05 violation: N01 requires explicit finite referenceValue/threshold > minValue (received threshold=${String(refVal)}).`
        );
      }
      const res = evaluateRuleMathModel('N01', rawValue, {
        threshold: refVal,
        referenceValue: refVal,
        minValue: params.minValue,
        clampBounds:
          params.clampBounds !== undefined ? params.clampBounds : (scale.bounds ?? null),
      });
      const norm = res.normalizedValue === null ? null : cleanZero(res.normalizedValue);
      return {
        methodId,
        valid: res.valid,
        measurementState: res.valid ? 'measured' : 'missing',
        rawValue,
        normalizedValue: norm,
        clamped: Boolean(res.r07Output?.q01NormalizedOutput?.clamped),
        clampBounds: res.r07Output?.q01NormalizedOutput?.clampBounds ?? null,
        ordinalDetails: null,
        formulaTrace: res.formulaTrace,
        reason: res.reason,
        provenanceNote: params.provenanceNote ?? null,
        uncalibratedSyntheticOnly: false,
        empiricalStatus: 'not_validated',
      };
    }

    case 'N02': {
      if (typeof rawValue !== 'number') {
        throw new Q01ScaleCompatibilityError(
          'QI03',
          scale.scaleType,
          `N02 requires numeric rawValue, got ${typeof rawValue}.`
        );
      }
      if (params.unsignedBounded === true) {
        const minV = params.minValue ?? params.clampBounds?.min ?? scale.bounds?.min;
        const maxV = params.maxValue ?? params.clampBounds?.max ?? scale.bounds?.max;
        if (
          typeof minV !== 'number' ||
          !Number.isFinite(minV) ||
          typeof maxV !== 'number' ||
          !Number.isFinite(maxV) ||
          maxV <= minV
        ) {
          throw new Q01NonFabricationError(
            'QI05 violation: N02 bounded-range requires explicit finite minValue < maxValue (or bounds).'
          );
        }
        const res = evaluateRuleMathModel('N02', rawValue, {
          unsignedBounded: true,
          minValue: minV,
          maxValue: maxV,
          clampBounds: { min: minV, max: maxV },
        });
        const val =
          res.normalizedValue === null
            ? null
            : validateBoundedRange(res.normalizedValue, 0, 1, 'N02.normalizedValue');
        return {
          methodId,
          valid: res.valid,
          measurementState: res.valid ? 'measured' : 'missing',
          rawValue,
          normalizedValue: val === null ? null : cleanZero(val),
          clamped: Boolean(res.r07Output?.q01NormalizedOutput?.clamped),
          clampBounds: { min: 0, max: 1 },
          ordinalDetails: null,
          formulaTrace: res.formulaTrace,
          reason: res.reason,
          provenanceNote: params.provenanceNote ?? null,
          uncalibratedSyntheticOnly: false,
          empiricalStatus: 'not_validated',
        };
      }
      if (
        typeof params.midpoint !== 'number' ||
        !Number.isFinite(params.midpoint) ||
        typeof params.halfSpan !== 'number' ||
        !Number.isFinite(params.halfSpan) ||
        params.halfSpan <= 0
      ) {
        throw new Q01NonFabricationError(
          'QI05 violation: N02 requires explicit finite midpoint and halfSpan > 0.'
        );
      }
      const res = evaluateRuleMathModel('N02', rawValue, {
        midpoint: params.midpoint,
        halfSpan: params.halfSpan,
      });
      const val = res.normalizedValue === null ? null : validateBoundedRange(res.normalizedValue, -1, 1, 'N02.normalizedValue');
      return {
        methodId,
        valid: res.valid,
        measurementState: res.valid ? 'measured' : 'missing',
        rawValue,
        normalizedValue: val === null ? null : cleanZero(val),
        clamped: Boolean(res.r07Output?.q01NormalizedOutput?.clamped),
        clampBounds: { min: -1, max: 1 },
        ordinalDetails: null,
        formulaTrace: res.formulaTrace,
        reason: res.reason,
        provenanceNote: params.provenanceNote ?? null,
        uncalibratedSyntheticOnly: false,
        empiricalStatus: 'not_validated',
      };
    }

    case 'N03': {
      const rawA = params.angleA ?? (typeof rawValue === 'number' ? rawValue : NaN);
      const rawB = params.angleB ?? NaN;
      assertFiniteNumber(rawA, 'N03.angleA');
      assertFiniteNumber(rawB, 'N03.angleB');
      if (
        typeof params.orbLimit !== 'number' ||
        !Number.isFinite(params.orbLimit) ||
        params.orbLimit <= 0
      ) {
        throw new Q01NonFabricationError(
          'QI05 violation: N03 requires explicit finite orbLimit > 0 (never fabricates hidden cutoff orb).'
        );
      }
      const normalizedAngleA = normalizeAngle360(rawA);
      const normalizedAngleB = normalizeAngle360(rawB);
      const shortestArcDeg = shortestCircularArcDeg(normalizedAngleA, normalizedAngleB);
      const directedArcDeg = directedCircularArcDeg(normalizedAngleA, normalizedAngleB);

      const res = evaluateRuleMathModel('N03', normalizedAngleA, {
        angleA: normalizedAngleA,
        angleB: normalizedAngleB,
        orbLimit: params.orbLimit,
      });
      const val = res.normalizedValue === null ? null : validateBoundedRange(res.normalizedValue, 0, 1, 'N03.normalizedValue');
      return {
        methodId,
        valid: res.valid,
        measurementState: res.valid ? 'measured' : 'missing',
        rawValue: typeof rawValue === 'number' ? rawValue : round6(rawA),
        normalizedValue: val === null ? null : cleanZero(val),
        clamped: Boolean(res.r07Output?.q01NormalizedOutput?.clamped),
        clampBounds: { min: 0, max: 1 },
        isDescriptiveOnly: true,
        ordinalDetails: null,
        circularDiagnostics: {
          angleADeg: round6(normalizedAngleA),
          angleBDeg: round6(normalizedAngleB),
          normalizedAngleA: round6(normalizedAngleA),
          normalizedAngleB: round6(normalizedAngleB),
          shortestArcDeg: round6(shortestArcDeg),
          directedArcDeg: round6(directedArcDeg),
        },
        formulaTrace: res.formulaTrace,
        reason: res.reason,
        provenanceNote:
          params.provenanceNote ??
          'N03 geometric proximity is descriptive-only with zero validated astrological weight.',
        uncalibratedSyntheticOnly: false,
        empiricalStatus: 'not_validated',
      };
    }

    case 'N04': {
      const rank = params.ordinalRank;
      const total = params.totalLevels;
      if (
        typeof rank !== 'number' ||
        !Number.isInteger(rank) ||
        rank < 1 ||
        typeof total !== 'number' ||
        !Number.isInteger(total) ||
        rank > total
      ) {
        throw new Q01ScaleCompatibilityError(
          'QI04',
          scale.scaleType,
          `N04 requires integer ordinalRank in [1, totalLevels] (received ordinalRank=${String(rank)}, totalLevels=${String(total)}).`
        );
      }
      const label = params.categoryLabel ?? (typeof rawValue === 'string' ? rawValue : null);
      if (scale.isCardinalized) {
        const policyId = scale.cardinalizationPolicyId ?? params.cardinalizationPolicyId;
        if (!policyId?.trim()) {
          throw new Q01ScaleCompatibilityError(
            'QI04',
            scale.scaleType,
            'QI04 violation: N04 cardinalization requires registered cardinalizationPolicyId.'
          );
        }
        const policy = assertQ01CardinalizationPolicyRegistered(policyId);
        const lookupKey = label ?? '';
        const mappedVal =
          policy.levelMapping[lookupKey] ??
          policy.levelMapping[lookupKey.toLowerCase().trim()] ??
          policy.levelMapping[String(rank)];
        if (typeof mappedVal !== 'number' || !Number.isFinite(mappedVal)) {
          throw new Q01ScaleCompatibilityError(
            'QI04',
            scale.scaleType,
            `QI04 violation: Ordinal label "${lookupKey || rank}" is missing from registered cardinalization policy "${policy.policyId}".`
          );
        }
        const res = evaluateRuleMathModel('N04', label, {
          ordinalRank: rank,
          totalLevels: total,
          categoryLabel: label,
          isCardinalized: true,
          cardinalizationPolicyId: policy.policyId,
          cardinalizedValue: mappedVal,
        });
        return {
          methodId,
          valid: res.valid,
          measurementState: 'measured',
          rawValue: rawValue ?? label ?? rank,
          normalizedValue: res.normalizedValue,
          clamped: false,
          clampBounds: null,
          ordinalDetails: {
            ordinalRank: rank,
            totalLevels: total,
            categoryLabel: label,
            isCardinalized: true,
            cardinalizationPolicyId: policy.policyId,
          },
          formulaTrace: res.formulaTrace,
          reason: res.reason,
          provenanceNote: params.provenanceNote ?? policy.justification,
          uncalibratedSyntheticOnly: false,
          empiricalStatus: 'not_validated',
        };
      }
      const res = evaluateRuleMathModel('N04', typeof rawValue === 'string' ? rawValue : null, {
        ordinalRank: rank,
        totalLevels: total,
        categoryLabel: label,
        isCardinalized: false,
      });
      return {
        methodId,
        valid: res.valid,
        measurementState: 'measured',
        rawValue: rawValue ?? label ?? rank,
        normalizedValue: null,
        clamped: false,
        clampBounds: null,
        ordinalDetails: {
          ordinalRank: rank,
          totalLevels: total,
          categoryLabel: label,
          isCardinalized: false,
          cardinalizationPolicyId: null,
        },
        formulaTrace: res.formulaTrace,
        reason: res.reason,
        provenanceNote: params.provenanceNote ?? null,
        uncalibratedSyntheticOnly: false,
        empiricalStatus: 'not_validated',
      };
    }

    case 'N05': {
      if (params.shares && params.shares.some((s) => !Number.isFinite(s) || s < 0)) {
        throw new Q01NonFabricationError('N05 shares must all be finite and >= 0.');
      }
      const res = evaluateRuleMathModel(
        'N05',
        typeof rawValue === 'number' ? rawValue : null,
        {
          shares: params.shares,
          basinCounts: params.basinCounts,
          totalExpectedPopulation: params.totalExpectedPopulation,
          edgeCount: params.edgeCount,
          maxPossibleEdges: params.maxPossibleEdges,
        }
      );
      if (!res.valid || res.normalizedValue === null) {
        throw new Q01NonFabricationError(`N05 failed: ${res.reason}`);
      }
      const val = validateBoundedRange(res.normalizedValue, 0, 1, 'N05.normalizedValue');
      return {
        methodId,
        valid: true,
        measurementState: 'measured',
        rawValue: typeof rawValue === 'number' ? rawValue : val,
        normalizedValue: cleanZero(val),
        clamped: Boolean(res.r07Output?.q01NormalizedOutput?.clamped),
        clampBounds: { min: 0, max: 1 },
        ordinalDetails: null,
        formulaTrace: res.formulaTrace,
        reason: res.reason,
        provenanceNote: params.provenanceNote ?? null,
        uncalibratedSyntheticOnly: false,
        empiricalStatus: 'not_validated',
      };
    }

    case 'N06': {
      if (typeof rawValue !== 'number') {
        throw new Q01ScaleCompatibilityError(
          'QI04',
          scale.scaleType,
          `N06 requires numeric rawValue, got ${typeof rawValue}.`
        );
      }
      if (rawValue < 0) {
        throw new Q01ScaleCompatibilityError(
          'QI04',
          scale.scaleType,
          `N06 parameterized saturation requires non-negative rawValue >= 0 (received ${rawValue}).`
        );
      }
      if (
        params.saturationModelId !== 'hyperbolic_saturation' &&
        params.saturationModelId !== 'exponential_saturation'
      ) {
        throw new Q01NonFabricationError(
          'QI05 violation: N06 requires explicit saturationModelId ("hyperbolic_saturation" | "exponential_saturation"); zero default astrological constants.'
        );
      }
      if (
        typeof params.saturationRateK !== 'number' ||
        !Number.isFinite(params.saturationRateK) ||
        params.saturationRateK <= 0
      ) {
        throw new Q01NonFabricationError(
          'QI05 violation: N06 requires explicit finite saturationRateK > 0 (zero default astrological constants).'
        );
      }
      const asymL = params.asymptoteL ?? 1;
      if (typeof asymL !== 'number' || !Number.isFinite(asymL) || asymL <= 0) {
        throw new Q01NonFabricationError(
          'QI05 violation: N06 asymptoteL must be finite and > 0.'
        );
      }
      const res = evaluateRuleMathModel('N06', rawValue, {
        saturationModelId: params.saturationModelId,
        saturationRateK: params.saturationRateK,
        asymptoteL: asymL,
      });
      const val =
        res.normalizedValue === null
          ? null
          : validateBoundedRange(res.normalizedValue, 0, asymL, 'N06.normalizedValue');
      return {
        methodId,
        valid: res.valid,
        measurementState: res.valid ? 'measured' : 'missing',
        rawValue,
        normalizedValue: val === null ? null : cleanZero(val),
        clamped: false,
        clampBounds: { min: 0, max: asymL },
        ordinalDetails: null,
        formulaTrace: res.formulaTrace,
        reason: res.reason,
        provenanceNote:
          params.provenanceNote ??
          `uncalibrated_synthetic_only (${params.saturationModelId}, k=${params.saturationRateK}, L=${asymL})`,
        uncalibratedSyntheticOnly: true,
        empiricalStatus: 'not_validated',
      };
    }

    case 'N07': {
      if (typeof rawValue !== 'number') {
        throw new Q01ScaleCompatibilityError(
          'QI04',
          scale.scaleType,
          `N07 piecewise normalization requires numeric rawValue, got ${typeof rawValue}.`
        );
      }
      const knots = params.anchorKnots ?? [];
      if (knots.length < 2) {
        throw new Q01NonFabricationError(
          'N07 requires at least 2 sorted strictly increasing anchorKnots[(x, y)].'
        );
      }
      const boundarySemantics = params.boundarySemantics;
      if (
        boundarySemantics !== 'clamp' &&
        boundarySemantics !== 'reject_out_of_range' &&
        boundarySemantics !== 'extrapolate'
      ) {
        throw new Q01NonFabricationError(
          'N07 requires explicit boundarySemantics ("clamp" | "reject_out_of_range" | "extrapolate").'
        );
      }
      if (!params.provenanceNote?.trim()) {
        throw new Q01NonFabricationError(
          'N07 requires explicit provenanceNote documenting piecewise breakpoints & parameters.'
        );
      }
      for (let i = 0; i < knots.length; i++) {
        assertFiniteNumber(knots[i].x, `N07.anchorKnots[${i}].x`);
        assertFiniteNumber(knots[i].y, `N07.anchorKnots[${i}].y`);
        if (i > 0 && knots[i].x <= knots[i - 1].x) {
          throw new Q01ScaleCompatibilityError(
            'QI04',
            scale.scaleType,
            'N07 requires anchorKnots.x to be strictly increasing (monotonic).'
          );
        }
      }
      const res = evaluateRuleMathModel('N07', rawValue, {
        anchorKnots: knots,
        boundarySemantics,
        provenanceNote: params.provenanceNote,
      });
      if (!res.valid) {
        throw new Q01ScaleCompatibilityError('QI04', scale.scaleType, res.reason);
      }
      return {
        methodId,
        valid: res.valid,
        measurementState: 'measured',
        rawValue,
        normalizedValue: res.normalizedValue === null ? null : cleanZero(res.normalizedValue),
        clamped: Boolean(res.r07Output?.q01NormalizedOutput?.outOfRangeClamped),
        clampBounds: res.r07Output?.q01NormalizedOutput?.clampBounds ?? null,
        clampedDirection: res.r07Output?.q01NormalizedOutput?.clampedDirection ?? null,
        ordinalDetails: null,
        formulaTrace: res.formulaTrace,
        reason: res.reason,
        provenanceNote: params.provenanceNote,
        uncalibratedSyntheticOnly: true,
        empiricalStatus: 'not_validated',
      };
    }

    case 'N08': {
      if (typeof rawValue !== 'number') {
        throw new Q01ScaleCompatibilityError(
          'QI04',
          scale.scaleType,
          `N08 distribution-relative normalization requires numeric rawValue, got ${typeof rawValue}.`
        );
      }
      const contract = params.distributionContract;
      if (!contract) {
        throw new Q01NonFabricationError(
          'N08 requires explicit distributionContract (populationId, referencePopulationCompatible, cohortSize, method, provenanceNote).'
        );
      }
      if (contract.chartPopulationCalibrationAttempt) {
        throw new Q01UsagePolicyBlockedError(
          'N08',
          'analytical',
          'not_validated',
          'N08 live chart-population calibration is strictly blocked until an empirical reference dataset exists.'
        );
      }
      if (
        !contract.referencePopulationCompatible ||
        !Number.isFinite(contract.cohortSize) ||
        contract.cohortSize < 2 ||
        !contract.provenanceNote?.trim()
      ) {
        throw new Q01ScaleCompatibilityError(
          'QI04',
          scale.scaleType,
          'N08 requires referencePopulationCompatible=true, cohortSize >= 2, and explicit provenanceNote.'
        );
      }
      if (
        contract.method === 'z_score' &&
        (typeof contract.referenceMean !== 'number' ||
          !Number.isFinite(contract.referenceMean) ||
          typeof contract.referenceSd !== 'number' ||
          !Number.isFinite(contract.referenceSd) ||
          contract.referenceSd <= 0)
      ) {
        throw new Q01NonFabricationError(
          'N08 z_score strictly requires finite referenceMean and positive dispersion referenceSd > 0.'
        );
      }
      const res = evaluateRuleMathModel('N08', rawValue, {
        distributionContract: contract,
      });
      if (!res.valid) {
        throw new Q01NonFabricationError(res.reason);
      }
      return {
        methodId,
        valid: res.valid,
        measurementState: 'measured',
        rawValue,
        normalizedValue: res.normalizedValue === null ? null : cleanZero(res.normalizedValue),
        clamped: Boolean(res.r07Output?.q01NormalizedOutput?.clamped),
        clampBounds: res.r07Output?.q01NormalizedOutput?.clampBounds ?? null,
        ordinalDetails: null,
        distributionDetails: res.r07Output?.q01NormalizedOutput?.distributionDetails ?? null,
        formulaTrace: res.formulaTrace,
        reason: res.reason,
        provenanceNote: params.provenanceNote ?? contract.provenanceNote,
        uncalibratedSyntheticOnly: true,
        empiricalStatus: 'not_validated',
      };
    }
  }
}

export interface BuildQuantitativeIndicatorRecordParams {
  indexId: string;
  dimensionId: string;
  spec: Omit<
    Pick<Q01IndicatorSpec, 'indicatorKey' | 'property' | 'scale' | 'normalizationMethodId'>,
    'normalizationMethodId'
  > & {
    normalizationMethodId: Q01NormalizationMethodId | 'k05_three_valued_qualification';
  };
  entityRef: EvidenceEntityRef;
  gatingAudit: Q01GatingAuditRecord;
  independenceAuditId?: string | null;
  transitionAuditId?: string | null;
  rawValue: number | string | boolean | null | undefined;
  normalizationContext?: Omit<
    NormalizeQ01IndicatorParams,
    'methodId' | 'scale' | 'rawValue'
  >;
  limitations?: string[];
}

export function buildQuantitativeIndicatorRecord(
  params: BuildQuantitativeIndicatorRecordParams
): QuantitativeIndicatorRecord {
  const {
    indexId,
    dimensionId,
    spec,
    entityRef,
    gatingAudit,
    independenceAuditId = null,
    transitionAuditId = null,
    rawValue,
    normalizationContext,
    limitations = [],
  } = params;

  const indicatorId = buildQ01DeterministicRecordId('qir', [
    indexId,
    dimensionId,
    spec.indicatorKey,
    entityRef.id,
  ]);

  if (!gatingAudit.overallEligible) {
    return {
      indicatorId,
      indexId,
      dimensionId,
      indicatorKey: spec.indicatorKey,
      entityId: entityRef.id,
      entityRef,
      property: spec.property,
      scale: spec.scale,
      measurementState: gatingAudit.resultingMeasurementState,
      rawValue: rawValue ?? null,
      normalizedValue: null,
      normalizationMethodId: spec.normalizationMethodId,
      trustCeiling: gatingAudit.trustCeiling,
      sourceEvidenceIds: gatingAudit.acceptedEvidenceIds,
      gatingAuditId: gatingAudit.auditId,
      independenceAuditId,
      transitionAuditId,
      limitations: [
        ...limitations,
        ...gatingAudit.blockingGates.map((g) => `Blocked by ${g}`),
      ],
      clamped: false,
      clampBounds: spec.scale.bounds ?? null,
      ordinalDetails: null,
      formulaTrace: `gated:${gatingAudit.resultingMeasurementState}`,
      provenanceNote: null,
      empiricalStatus: 'not_validated',
    };
  }

  const norm = normalizeQ01Indicator({
    methodId: spec.normalizationMethodId,
    scale: spec.scale,
    rawValue,
    ...normalizationContext,
  });

  // Preserve gating provisional/taint ceiling cleanly
  let finalState: Q01MeasurementState = norm.measurementState;
  if (
    gatingAudit.resultingMeasurementState === 'provisional' &&
    norm.measurementState === 'measured'
  ) {
    finalState = 'provisional';
  }

  const trustCeiling: PropagatedTrustLevel =
    gatingAudit.trustCeiling === 'blocked'
      ? 'blocked'
      : finalState === 'provisional' || gatingAudit.trustCeiling === 'provisional'
      ? 'provisional'
      : 'usable';

  return {
    indicatorId,
    indexId,
    dimensionId,
    indicatorKey: spec.indicatorKey,
    entityId: entityRef.id,
    entityRef,
    property: spec.property,
    scale: spec.scale,
    measurementState: finalState,
    rawValue: norm.rawValue,
    normalizedValue: norm.normalizedValue,
    normalizationMethodId: spec.normalizationMethodId,
    trustCeiling,
    sourceEvidenceIds: gatingAudit.acceptedEvidenceIds,
    gatingAuditId: gatingAudit.auditId,
    independenceAuditId,
    transitionAuditId,
    limitations: [
      ...limitations,
      ...gatingAudit.taintFlags,
      ...(norm.uncalibratedSyntheticOnly ? ['uncalibrated_synthetic_only'] : []),
    ],
    clamped: norm.clamped,
    clampBounds: norm.clampBounds,
    isDescriptiveOnly: norm.isDescriptiveOnly,
    circularDiagnostics: norm.circularDiagnostics
      ? {
          angleADeg: norm.circularDiagnostics.angleADeg,
          angleBDeg: norm.circularDiagnostics.angleBDeg,
          shortestArcDeg: norm.circularDiagnostics.shortestArcDeg,
          directedArcDeg: norm.circularDiagnostics.directedArcDeg,
        }
      : null,
    distributionDetails: norm.distributionDetails ?? null,
    ordinalDetails: norm.ordinalDetails,
    formulaTrace: norm.formulaTrace,
    provenanceNote: norm.provenanceNote,
    empiricalStatus: 'not_validated',
  };
}
