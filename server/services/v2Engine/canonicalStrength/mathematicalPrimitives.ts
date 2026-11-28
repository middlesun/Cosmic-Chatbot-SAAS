/**
 * Canonical Strength Calculation Engine — Pure Mathematical Primitives
 *
 * Pure TypeScript / Web-standard math (zero Node built-ins; Cloudflare Workers safe).
 * Rejects NaN, ±Infinity, and non-finite inputs explicitly instead of silent coercion.
 * Preserves full internal floating precision; rounds only via explicit presentation helpers.
 */

export const CANONICAL_STRENGTH_MATH_VERSION = 'v2.canonical_strength.math.1.0' as const;

export const CANONICAL_STRENGTH_MATH_MODEL_IDS = {
  normalizeAngle360: 'angle_normalize_360',
  shortestCircularArcDeg: 'circular_shortest_arc_deg',
  directedCircularArcDeg: 'circular_directed_arc_deg',
  virupaToRupa: 'virupa_to_rupa_unit',
  rupaToVirupa: 'rupa_to_virupa_unit',
} as const;

export class CanonicalStrengthMathError extends Error {
  code: 'NON_FINITE_INPUT' | 'OUT_OF_RANGE' | 'INVALID_PRECISION';

  constructor(
    message: string,
    code: 'NON_FINITE_INPUT' | 'OUT_OF_RANGE' | 'INVALID_PRECISION' = 'NON_FINITE_INPUT'
  ) {
    super(message);
    this.name = 'CanonicalStrengthMathError';
    this.code = code;
  }
}

export function assertFiniteNumber(value: unknown, label = 'value'): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new CanonicalStrengthMathError(
      `Invalid ${label}: expected a finite number, received ${String(value)}.`,
      'NON_FINITE_INPUT'
    );
  }
  return value;
}

/**
 * Normalizes any finite angle in degrees into [0, 360).
 * Rejects NaN, ±Infinity, and non-number inputs explicitly.
 */
export function normalizeAngle360(theta: number): number {
  const finite = assertFiniteNumber(theta, 'theta');
  const wrapped = ((finite % 360) + 360) % 360;
  // Guard against floating-point edge where negative tiny epsilon wraps to 360, or -0
  if (wrapped === 360 || Object.is(wrapped, -0)) {
    return 0;
  }
  return wrapped;
}

/**
 * Undirected shortest angular distance on the 360° circle in [0, 180].
 * min(|N(a) - N(b)|, 360 - |N(a) - N(b)|)
 */
export function shortestCircularArcDeg(a: number, b: number): number {
  const na = normalizeAngle360(a);
  const nb = normalizeAngle360(b);
  const diff = Math.abs(na - nb);
  return Math.min(diff, 360 - diff);
}

/**
 * Directed forward angular distance from `fromDeg` to `toDeg` in [0, 360).
 * normalizeAngle360(toDeg - fromDeg)
 */
export function directedCircularArcDeg(fromDeg: number, toDeg: number): number {
  const nFrom = normalizeAngle360(fromDeg);
  const nTo = normalizeAngle360(toDeg);
  return normalizeAngle360(nTo - nFrom);
}

/**
 * Signed shortest circular delta from `fromDeg` to `toDeg` in (-180, 180].
 */
export function signedCircularArcDeg(fromDeg: number, toDeg: number): number {
  const forward = directedCircularArcDeg(fromDeg, toDeg);
  return forward > 180 ? forward - 360 : forward;
}

/**
 * Half-open circular interval membership: target in [startDeg, endDeg) modulo 360°.
 */
export function circularIntervalContainsDeg(
  startDeg: number,
  endDeg: number,
  targetDeg: number
): boolean {
  const s = normalizeAngle360(startDeg);
  const e = normalizeAngle360(endDeg);
  const t = normalizeAngle360(targetDeg);
  if (s === e) return false;
  if (s < e) return t >= s && t < e;
  return t >= s || t < e;
}

/**
 * Converts Virupas (Shastiamsas) to Rupas (1 Rupa = 60 Virupas).
 * Preserves full internal floating precision and does NOT clamp negative values.
 */
export function virupaToRupa(virupas: number): number {
  const finite = assertFiniteNumber(virupas, 'virupas');
  const result = finite / 60;
  return Object.is(result, -0) ? 0 : result;
}

/**
 * Converts Rupas to Virupas (1 Rupa = 60 Virupas).
 * Preserves full internal floating precision and does NOT clamp negative values.
 */
export function rupaToVirupa(rupas: number): number {
  const finite = assertFiniteNumber(rupas, 'rupas');
  const result = finite * 60;
  return Object.is(result, -0) ? 0 : result;
}

/**
 * Explicit range validation helper. Does NOT silently clamp out-of-range values.
 */
export function validateBoundedRange(
  value: number,
  min: number,
  max: number,
  label = 'value'
): number {
  const v = assertFiniteNumber(value, label);
  const lo = assertFiniteNumber(min, `${label}.min`);
  const hi = assertFiniteNumber(max, `${label}.max`);
  if (v < lo || v > hi) {
    throw new CanonicalStrengthMathError(
      `Out-of-range ${label}: ${v} is outside [${lo}, ${hi}].`,
      'OUT_OF_RANGE'
    );
  }
  return v;
}

/**
 * Explicit presentation-only rounding helper. Never used inside core calculations.
 */
export function roundStrengthForDisplay(value: number, precision = 2): number {
  const v = assertFiniteNumber(value, 'displayValue');
  if (!Number.isInteger(precision) || precision < 0 || precision > 10) {
    throw new CanonicalStrengthMathError(
      `Invalid display precision "${String(precision)}". Expected integer 0..10.`,
      'INVALID_PRECISION'
    );
  }
  const factor = 10 ** precision;
  const rounded = Math.round((v + Number.EPSILON * Math.sign(v)) * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}
