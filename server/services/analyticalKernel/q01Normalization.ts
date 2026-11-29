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
import {
  Q01_NORMALIZATION_CATALOG,
  assertQ01NormalizationMethodRegistered,
  buildQ01DeterministicRecordId,
} from './q01Registry';
import {
  Q01NonFabricationError,
  Q01ScaleCompatibilityError,
  type Q01GatingAuditRecord,
  type Q01IndicatorSpec,
  type Q01MeasurementProperty,
  type Q01MeasurementState,
  type Q01NormalizationMethodId,
  type Q01ScaleContract,
  type QuantitativeIndicatorRecord,
} from './q01Types';
import type { EvidenceEntityRef, PropagatedTrustLevel } from './types';

function cleanZero(val: number): number {
  return Object.is(val, -0) ? 0 : val;
}

function round6(val: number): number {
  const r = Math.round(val * 1_000_000) / 1_000_000;
  return cleanZero(r);
}

export interface NormalizeQ01IndicatorParams {
  methodId: Q01NormalizationMethodId;
  scale: Q01ScaleContract;
  rawValue: number | string | boolean | null | undefined;
  /**
   * N01: Sufficiency ratio denominator (e.g., BPHS min rupas) and optional min/clampBounds
   */
  threshold?: number;
  minValue?: number;
  clampBounds?: { min: number; max: number } | null;
  /**
   * N02: Signed neutral-centered deviation (e.g., midpoint=4, halfSpan=4 for BAV)
   */
  midpoint?: number;
  halfSpan?: number;
  /**
   * N03: Circular / angular proximity parameters (reuses mathematicalPrimitives.ts)
   */
  angleA?: number;
  angleB?: number;
  orbLimit?: number;
  directed?: boolean;
  /**
   * N04: Discrete ordinal metadata (QI04 non-cardinalized by default)
   */
  ordinalRank?: number;
  totalLevels?: number;
  categoryLabel?: string | null;
  /**
   * N05: Structural concentration / density parameters
   */
  shares?: readonly number[];
  basinCounts?: Readonly<Record<string, number>> | readonly number[];
  totalExpectedPopulation?: number;
  edgeCount?: number;
  maxPossibleEdges?: number;
  /**
   * N06: Thresholded hazard / exposure bounds
   */
  safeThreshold?: number;
  criticalThreshold?: number;
  /**
   * N08: Piecewise-linear anchor knots [(x_k, y_k)] and provenance
   */
  anchorKnots?: ReadonlyArray<{ x: number; y: number }>;
  provenanceNote?: string;
  /**
   * If true, throws Q01NonFabricationError when rawValue is missing (null/undefined)
   * on numeric methods instead of returning measurementState='missing'.
   */
  throwOnMissing?: boolean;
}

export interface NormalizeQ01IndicatorResult {
  methodId: Q01NormalizationMethodId;
  valid: boolean;
  measurementState: Q01MeasurementState;
  rawValue: number | string | boolean | null;
  normalizedValue: number | null;
  clamped: boolean;
  clampBounds: { min: number; max: number } | null;
  clampedDirection?: 'low' | 'high' | null;
  ordinalDetails: {
    ordinalRank: number;
    totalLevels: number;
    categoryLabel: string | null;
    isCardinalized: false;
  } | null;
  circularDiagnostics?: {
    normalizedAngleA: number;
    normalizedAngleB: number;
    shortestArcDeg: number;
    directedArcDeg: number;
  } | null;
  formulaTrace: string;
  reason: string;
  provenanceNote: string | null;
  uncalibratedSyntheticOnly: boolean;
  empiricalStatus: 'not_validated';
}

export function assertQ01NormalizationScaleCompatible(
  methodId: Q01NormalizationMethodId,
  scale: Q01ScaleContract
): void {
  const spec = assertQ01NormalizationMethodRegistered(methodId);

  if (scale.scaleType === 'ordinal' && methodId !== 'N04') {
    throw new Q01ScaleCompatibilityError(
      'QI04',
      scale.scaleType,
      `QI04 violation: ordinal scale indicator cannot be silently cardinalized via "${methodId}". Use N04 to preserve discrete rank.`
    );
  }

  if (methodId === 'N04' && scale.isCardinalized) {
    throw new Q01ScaleCompatibilityError(
      'QI04',
      scale.scaleType,
      'QI04 violation: N04 requires isCardinalized=false and refuses silent cardinal scoring of ordinal ladders.'
    );
  }

  if (methodId === 'N02') {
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
  const spec = assertQ01NormalizationMethodRegistered(methodId);
  assertQ01NormalizationScaleCompatible(methodId, scale);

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
        clampBounds: params.clampBounds ?? scale.bounds ?? null,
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
      if (
        typeof params.threshold !== 'number' ||
        !Number.isFinite(params.threshold) ||
        params.threshold <= (params.minValue ?? 0)
      ) {
        throw new Q01NonFabricationError(
          `QI05 violation: N01 requires explicit finite threshold > minValue (received threshold=${String(params.threshold)}).`
        );
      }
      const res = evaluateRuleMathModel('N01', rawValue, {
        threshold: params.threshold,
        minValue: params.minValue,
        clampBounds: params.clampBounds ?? scale.bounds ?? null,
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
        rawValue: round6(shortestArcDeg),
        normalizedValue: val === null ? null : cleanZero(val),
        clamped: Boolean(res.r07Output?.q01NormalizedOutput?.clamped),
        clampBounds: { min: 0, max: 1 },
        ordinalDetails: null,
        circularDiagnostics: {
          normalizedAngleA: round6(normalizedAngleA),
          normalizedAngleB: round6(normalizedAngleB),
          shortestArcDeg: round6(shortestArcDeg),
          directedArcDeg: round6(directedArcDeg),
        },
        formulaTrace: res.formulaTrace,
        reason: res.reason,
        provenanceNote: params.provenanceNote ?? null,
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
      const res = evaluateRuleMathModel('N04', typeof rawValue === 'string' ? rawValue : null, {
        ordinalRank: rank,
        totalLevels: total,
        categoryLabel: params.categoryLabel ?? (typeof rawValue === 'string' ? rawValue : null),
        isCardinalized: scale.isCardinalized,
      });
      return {
        methodId,
        valid: res.valid,
        measurementState: 'measured',
        rawValue: rawValue ?? params.categoryLabel ?? rank,
        normalizedValue: null,
        clamped: false,
        clampBounds: null,
        ordinalDetails: {
          ordinalRank: rank,
          totalLevels: total,
          categoryLabel: params.categoryLabel ?? (typeof rawValue === 'string' ? rawValue : null),
          isCardinalized: false,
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
      if (
        typeof params.safeThreshold !== 'number' ||
        !Number.isFinite(params.safeThreshold) ||
        typeof params.criticalThreshold !== 'number' ||
        !Number.isFinite(params.criticalThreshold) ||
        params.safeThreshold === params.criticalThreshold
      ) {
        throw new Q01NonFabricationError(
          'QI05 violation: N06 requires finite distinct safeThreshold and criticalThreshold.'
        );
      }
      const res = evaluateRuleMathModel('N06', rawValue, {
        safeThreshold: params.safeThreshold,
        criticalThreshold: params.criticalThreshold,
      });
      const val =
        res.normalizedValue === null
          ? null
          : validateBoundedRange(res.normalizedValue, 0, 1, 'N06.normalizedValue');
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
        provenanceNote: params.provenanceNote ?? 'uncalibrated_synthetic_only unless classically fixed',
        uncalibratedSyntheticOnly: true,
        empiricalStatus: 'not_validated',
      };
    }

    case 'N07': {
      if (rawValue !== true && rawValue !== false && rawValue !== 'indeterminate') {
        throw new Q01ScaleCompatibilityError(
          'QI04',
          scale.scaleType,
          `N07 accepts strictly boolean true/false or "indeterminate", received ${String(rawValue)}.`
        );
      }
      const res = evaluateRuleMathModel('N07', rawValue, {});
      const state: Q01MeasurementState =
        rawValue === 'indeterminate' ? 'indeterminate' : 'measured';
      return {
        methodId,
        valid: res.valid,
        measurementState: state,
        rawValue,
        normalizedValue: res.normalizedValue,
        clamped: false,
        clampBounds: { min: 0, max: 1 },
        ordinalDetails: null,
        formulaTrace: res.formulaTrace,
        reason: res.reason,
        provenanceNote: params.provenanceNote ?? null,
        uncalibratedSyntheticOnly: false,
        empiricalStatus: 'not_validated',
      };
    }

    case 'N08': {
      if (typeof rawValue !== 'number') {
        throw new Q01ScaleCompatibilityError(
          'QI04',
          scale.scaleType,
          `N08 requires numeric rawValue, got ${typeof rawValue}.`
        );
      }
      const knots = params.anchorKnots ?? [];
      if (knots.length < 2) {
        throw new Q01NonFabricationError(
          'N08 requires at least 2 sorted strictly increasing anchorKnots[(x, y)].'
        );
      }
      if (!params.provenanceNote?.trim()) {
        throw new Q01NonFabricationError(
          'N08 requires explicit provenanceNote documenting anchor knots.'
        );
      }
      for (let i = 0; i < knots.length; i++) {
        assertFiniteNumber(knots[i].x, `N08.anchorKnots[${i}].x`);
        assertFiniteNumber(knots[i].y, `N08.anchorKnots[${i}].y`);
        if (i > 0 && knots[i].x <= knots[i - 1].x) {
          throw new Q01ScaleCompatibilityError(
            'QI04',
            scale.scaleType,
            'N08 requires anchorKnots.x to be strictly increasing (monotonic).'
          );
        }
      }
      const res = evaluateRuleMathModel('N08', rawValue, {
        anchorKnots: knots,
        provenanceNote: params.provenanceNote,
      });
      return {
        methodId,
        valid: res.valid,
        measurementState: res.valid ? 'measured' : 'missing',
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
  }
}

export interface BuildQuantitativeIndicatorRecordParams {
  indexId: string;
  dimensionId: string;
  spec: Pick<
    Q01IndicatorSpec,
    'indicatorKey' | 'property' | 'scale' | 'normalizationMethodId'
  >;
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
    ordinalDetails: norm.ordinalDetails,
    formulaTrace: norm.formulaTrace,
    provenanceNote: norm.provenanceNote,
    empiricalStatus: 'not_validated',
  };
}
