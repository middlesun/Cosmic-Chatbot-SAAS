/**
 * CosmicCouncil — Neutral Model-Facing Terminology Helper (Phase 1 CI Reliability)
 *
 * Pure TypeScript / Web-standard module (ZERO `node:*` imports; Cloudflare Workers safe).
 *
 * Maps loaded causal internal kernel tokens (e.g., `bottleneck_*`,
 * `CPI10_bottleneck_amplification_pair`, `shared_bottleneck_tension`) to neutral
 * structural descriptions for model-facing Markdown, digests, and lineage summaries —
 * WITHOUT altering internal kernel enum IDs or `ENTITY_REF_CONTRACT_VERSION`.
 *
 * Preserves genuine independently established constraints and clearly distinguishes
 * `cancelled`, `unresolved`, and `deferred` states from active constraints.
 */

const EXACT_TOKEN_MAP: Record<string, string> = {
  // K09 co-period interaction enum
  CPI10_bottleneck_amplification_pair: 'shared dispositor-cycle membership',
  // T05 cross-domain coupling enum
  shared_bottleneck_tension: 'shared structural dependencies',
  CD04_shared_bottleneck_coupling: 'CD04_shared_dependency_coupling',
  // K06 S04 6-class structural dependency types (prefixed & unprefixed)
  bottleneck_dispositional: 'dispositional convergence',
  dispositional: 'dispositional convergence',
  bottleneck_functional: 'concentrated functional responsibilities',
  functional: 'concentrated functional responsibilities',
  bottleneck_foundational: 'foundational dependency',
  foundational: 'foundational dependency',
  bottleneck_configurational: 'configuration-related dependency',
  configurational: 'configuration-related dependency',
  bottleneck_divisional: 'divisional dependency',
  divisional: 'divisional dependency',
  bottleneck_temporal: 'temporal dependency',
  temporal: 'temporal dependency',
};

/**
 * Map a single internal token (e.g., `CPI10_bottleneck_amplification_pair`,
 * `bottleneck_dispositional`, `shared_bottleneck_tension`) to its neutral
 * model-facing label. Unknown tokens are returned unchanged.
 */
export function neutralizeCiToken(token: unknown): string {
  const raw = typeof token === 'string' ? token.trim() : '';
  if (!raw) return '';
  return EXACT_TOKEN_MAP[raw] ?? raw;
}

/**
 * Neutralize loaded causal terminology inside human-readable CI prose/labels
 * while leaving entity IDs (`planet:*`, `rec_k06_*`, `btn_*`, `prop_*`) and
 * genuine adverse/constraint terminology intact.
 */
export function neutralizeCiProse(text: unknown): string {
  if (typeof text !== 'string' || !text) return '';
  let out = text;

  // Replace exact internal enum codes first (longest matches first)
  out = out.replace(/\bCPI10_bottleneck_amplification_pair\b/g, 'shared dispositor-cycle membership');
  out = out.replace(/\bshared_bottleneck_tension\b/g, 'shared structural dependencies');
  out = out.replace(/\bCD04_shared_bottleneck_coupling\b/g, 'CD04_shared_dependency_coupling');
  out = out.replace(/\bbottleneck_dispositional\b/g, 'dispositional convergence');
  out = out.replace(/\bbottleneck_functional\b/g, 'concentrated functional responsibilities');
  out = out.replace(/\bbottleneck_foundational\b/g, 'foundational dependency');
  out = out.replace(/\bbottleneck_configurational\b/g, 'configuration-related dependency');
  out = out.replace(/\bbottleneck_divisional\b/g, 'divisional dependency');
  out = out.replace(/\bbottleneck_temporal\b/g, 'temporal dependency');

  // Neutralize generic loaded phrases in model-facing prose (skip identifiers with underscores)
  out = out.replace(/\bfunctional bottleneck(s)?\b/gi, (_m, pl) =>
    pl ? 'established functional constraints' : 'established functional constraint'
  );
  out = out.replace(/\blinear functional bottleneck(s)?\b/gi, (_m, pl) =>
    pl ? 'linear functional dependencies' : 'linear functional dependency'
  );
  out = out.replace(/\bDispositor dependency bottleneck through\b/gi, 'Dispositor dependency convergence via');
  out = out.replace(/\bno participant compromise bottleneck\b/gi, 'no active participant compromise constraint');
  out = out.replace(/\bTemporal activation bottlenecks\b/gi, 'Temporal activation dependencies');
  out = out.replace(/\ba configurational bottleneck\b/gi, 'a configuration-related dependency');
  out = out.replace(/\b6-Class Structural Bottleneck\b/gi, '6-Class Structural Dependency');
  out = out.replace(/\bBottleneck Exposure\b/gi, 'Dependency Exposure');
  out = out.replace(/\bstructural vulnerability\b/gi, 'structural dependency');
  out = out.replace(
    /\bsingle-point vulnerabilities and bottleneck constraints\b/gi,
    'concentrated structural dependencies and verified constraints'
  );
  out = out.replace(/\bBottleneck\s+/g, 'Structural Dependency ');

  return out;
}

/**
 * Determine whether a configuration name/ID represents a cancelled configuration
 * (e.g., `Kemadruma Bhanga (Cancelled)`, `Yoga_kemadruma_bhanga_cancelled`).
 */
export function isCancelledConfigurationLabel(nameOrId: unknown): boolean {
  const s = typeof nameOrId === 'string' ? nameOrId : '';
  return /\bcancelled\b|\bcanceled\b|_cancelled\b|_bhanga_cancelled\b/i.test(s);
}

/**
 * Return an explicit model-facing status annotation distinguishing cancelled,
 * unresolved, and deferred records from active constraints.
 */
export function formatStructuralStatusAnnotation(params: {
  nameOrId?: unknown;
  executionStatus?: unknown;
  qualificationResult?: boolean | null;
  integrityStatus?: unknown;
}): string {
  const rawExec = typeof params.executionStatus === 'string' ? params.executionStatus.trim() : '';
  const rawInteg = typeof params.integrityStatus === 'string' ? params.integrityStatus.trim() : '';

  if (isCancelledConfigurationLabel(params.nameOrId)) {
    return rawInteg && rawInteg !== 'intact'
      ? `cancelled (${rawInteg})`
      : 'cancelled';
  }
  if (rawExec === 'unresolved') {
    return 'unresolved (not an active constraint)';
  }
  if (rawExec === 'deferred_to_subsequent_capability') {
    return 'deferred (evaluated in temporal layer)';
  }
  if (rawInteg) {
    return rawInteg;
  }
  if (params.qualificationResult === false) {
    return 'failed_qualification';
  }
  return rawExec || '—';
}

/**
 * Compact Gandanta junction locator for exact water-fire boundary clarity (T17).
 * Water-fire sign junctions occur at 0° Aries (360°/0°), 0° Leo (120°), 0° Sagittarius (240°).
 * Returns null if longitude is invalid or not within `maxOrbDeg` (default 3.333° = 1 pada).
 */
export function describeGandantaJunction(
  lonDeg: number | null | undefined,
  maxOrbDeg = 3.34
): { boundaryLabel: string; boundaryDeg: number; signedOffsetDeg: number } | null {
  if (typeof lonDeg !== 'number' || !Number.isFinite(lonDeg)) return null;
  const norm = ((lonDeg % 360) + 360) % 360;
  const junctions = [
    { deg: 0, label: 'Pi–Ar' },
    { deg: 120, label: 'Cn–Le' },
    { deg: 240, label: 'Sc–Sg' },
  ];
  for (const j of junctions) {
    let diff = norm - j.deg;
    if (diff > 180) diff -= 360;
    if (diff < -180) diff += 360;
    if (Math.abs(diff) <= maxOrbDeg) {
      return {
        boundaryLabel: j.label,
        boundaryDeg: j.deg,
        signedOffsetDeg: Number(diff.toFixed(2)),
      };
    }
  }
  return null;
}

/**
 * Compact whole-sign derived house offset: house number of `targetSignIdx`
 * counted inclusively from `anchorSignIdx` (1..12).
 */
export function inclusiveHouseOffset(
  anchorSignIdx: number | null | undefined,
  targetSignIdx: number | null | undefined
): number | null {
  if (
    typeof anchorSignIdx !== 'number' ||
    !Number.isFinite(anchorSignIdx) ||
    typeof targetSignIdx !== 'number' ||
    !Number.isFinite(targetSignIdx)
  ) {
    return null;
  }
  return ((Math.floor(targetSignIdx) - Math.floor(anchorSignIdx)) % 12 + 12) % 12 + 1;
}

/**
 * Key Bhavat-Bhavam house self-reference (e.g., H10 from H10 = H7, H5 from H5 = H9).
 * Formula: ((h - 1) + (h - 1)) % 12 + 1 = (2*h - 2) % 12 + 1.
 */
export function bhavatBhavamHouse(house: number): number {
  return ((2 * house - 2) % 12 + 12) % 12 + 1;
}

/**
 * Compute classical Badhaka house number from Lagna sign (BPHS convention):
 * Movable (1,11) -> H11; Fixed -> H9; Dual -> H7.
 */
export function getBadhakaHouseFromSign(signName: string | null | undefined): number | null {
  const s = typeof signName === 'string' ? signName.trim().toLowerCase() : '';
  if (!s) return null;
  if (['aries', 'cancer', 'libra', 'capricorn'].includes(s)) return 11;
  if (['taurus', 'leo', 'scorpio', 'aquarius'].includes(s)) return 9;
  if (['gemini', 'virgo', 'sagittarius', 'pisces'].includes(s)) return 7;
  return null;
}
