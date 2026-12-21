/**
 * CosmicCouncil Analytical Kernel — Shadbala Dual-Basis Integrity Helper (AUD-13)
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 * Compares provider-reported Shadbala totals (`provider_total`) against exact 6-component sums
 * (`sthana + dig + kala + cheshta + naisargika + drik` = `sum6_components`) without silently
 * picking one over the other when they diverge or flip BPHS PASS/LOW status.
 */

import type { CanonicalEvidenceObject } from './types';

export type ShadbalaDualBasisStatus =
  | 'consistent'
  | 'discrepancy_detected'
  | 'disputed_pass_low_flip'
  | 'single_basis_only'
  | 'unavailable';

export interface ShadbalaDualBasisEvaluation {
  providerTotalVirupas: number | null;
  providerTotalRupas: number | null;
  providerBphsRatio: number | null;
  providerPassBphs: boolean | null;
  componentSumVirupas: number | null;
  componentSumRupas: number | null;
  componentSumBphsRatio: number | null;
  componentSumPassBphs: boolean | null;
  providerVsComponentDiffVirupas: number | null;
  discrepancyDetected: boolean;
  passLowFlip: boolean;
  measurementStatus: ShadbalaDualBasisStatus;
  basisNote: string | null;
}

const DISCREPANCY_TOLERANCE_VIRUPAS = 1.0;

function roundNum(n: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(n * factor) / factor;
}

function getMetricNum(
  ev: CanonicalEvidenceObject | undefined | null,
  metric: string
): number | null {
  if (!ev) return null;
  const hit = ev.measurements.find((m) => m.metric === metric);
  return typeof hit?.value === 'number' && Number.isFinite(hit.value) ? hit.value : null;
}

/**
 * Evaluates both `provider_total` and `sum6_components` for a SHADBALA_MAJOR_SIX_BALA (or
 * canonical Shadbala) evidence object against its BPHS minimum rupa requirement.
 * Whenever a discrepancy flips PASS/LOW, sets `measurementStatus = 'disputed_pass_low_flip'`
 * so downstream kernels propagate uncertainty instead of silently choosing one basis.
 */
export function evaluateShadbalaDualBasis(
  ev: CanonicalEvidenceObject | undefined | null,
  bphsMinRupas: number | null
): ShadbalaDualBasisEvaluation {
  if (!ev) {
    return {
      providerTotalVirupas: null,
      providerTotalRupas: null,
      providerBphsRatio: null,
      providerPassBphs: null,
      componentSumVirupas: null,
      componentSumRupas: null,
      componentSumBphsRatio: null,
      componentSumPassBphs: null,
      providerVsComponentDiffVirupas: null,
      discrepancyDetected: false,
      passLowFlip: false,
      measurementStatus: 'unavailable',
      basisNote: null,
    };
  }

  const rawProvVirupas = getMetricNum(ev, 'total_virupas');
  const rawProvRupas = getMetricNum(ev, 'total_rupas');
  const providerTotalVirupas =
    rawProvVirupas !== null
      ? roundNum(rawProvVirupas, 2)
      : rawProvRupas !== null
        ? roundNum(rawProvRupas * 60, 2)
        : null;
  const providerTotalRupas =
    rawProvRupas !== null
      ? roundNum(rawProvRupas, 3)
      : rawProvVirupas !== null
        ? roundNum(rawProvVirupas / 60, 3)
        : null;

  const sthana = getMetricNum(ev, 'sthana_bala');
  const dig = getMetricNum(ev, 'dig_bala');
  const kala = getMetricNum(ev, 'kala_bala');
  const cheshta = getMetricNum(ev, 'cheshta_bala');
  const naisargika = getMetricNum(ev, 'naisargika_bala');
  const drik = getMetricNum(ev, 'drik_bala');

  const allSixPresent =
    sthana !== null &&
    dig !== null &&
    kala !== null &&
    cheshta !== null &&
    naisargika !== null &&
    drik !== null;

  const componentSumVirupas = allSixPresent
    ? roundNum(sthana + dig + kala + cheshta + naisargika + drik, 2)
    : null;
  const componentSumRupas =
    componentSumVirupas !== null ? roundNum(componentSumVirupas / 60, 3) : null;

  const providerBphsRatio =
    providerTotalRupas !== null && bphsMinRupas !== null && bphsMinRupas > 0
      ? roundNum(providerTotalRupas / bphsMinRupas, 4)
      : null;
  const componentSumBphsRatio =
    componentSumRupas !== null && bphsMinRupas !== null && bphsMinRupas > 0
      ? roundNum(componentSumRupas / bphsMinRupas, 4)
      : null;

  const providerPassBphs =
    providerTotalRupas !== null && bphsMinRupas !== null
      ? providerTotalRupas >= bphsMinRupas
      : null;
  const componentSumPassBphs =
    componentSumRupas !== null && bphsMinRupas !== null
      ? componentSumRupas >= bphsMinRupas
      : null;

  const providerVsComponentDiffVirupas =
    componentSumVirupas !== null && providerTotalVirupas !== null
      ? roundNum(componentSumVirupas - providerTotalVirupas, 2)
      : null;

  const discrepancyDetected =
    providerVsComponentDiffVirupas !== null &&
    Math.abs(providerVsComponentDiffVirupas) > DISCREPANCY_TOLERANCE_VIRUPAS;

  const passLowFlip =
    providerPassBphs !== null &&
    componentSumPassBphs !== null &&
    providerPassBphs !== componentSumPassBphs;

  let measurementStatus: ShadbalaDualBasisStatus;
  if (providerTotalVirupas === null && componentSumVirupas === null) {
    measurementStatus = 'unavailable';
  } else if (providerTotalVirupas === null || componentSumVirupas === null) {
    measurementStatus = 'single_basis_only';
  } else if (passLowFlip) {
    measurementStatus = 'disputed_pass_low_flip';
  } else if (discrepancyDetected) {
    measurementStatus = 'discrepancy_detected';
  } else {
    measurementStatus = 'consistent';
  }

  let basisNote: string | null = null;
  if (
    discrepancyDetected &&
    providerTotalVirupas !== null &&
    componentSumVirupas !== null &&
    providerVsComponentDiffVirupas !== null
  ) {
    const sign = providerVsComponentDiffVirupas >= 0 ? '+' : '';
    const provLabel = providerPassBphs === null ? 'n/a' : providerPassBphs ? 'PASS' : 'LOW';
    const sumLabel = componentSumPassBphs === null ? 'n/a' : componentSumPassBphs ? 'PASS' : 'LOW';
    basisNote =
      `provider_total=${providerTotalVirupas}V/${providerTotalRupas}R (BPHS ${provLabel}) vs ` +
      `sum6_components=${componentSumVirupas}V/${componentSumRupas}R (BPHS ${sumLabel}), ` +
      `diff=${sign}${providerVsComponentDiffVirupas}V` +
      (passLowFlip
        ? ' — disputed PASS/LOW flip pending external validation (JHora/PyJHora/Swiss Ephemeris).'
        : ' — both bases retained.');
  }

  return {
    providerTotalVirupas,
    providerTotalRupas,
    providerBphsRatio,
    providerPassBphs,
    componentSumVirupas,
    componentSumRupas,
    componentSumBphsRatio,
    componentSumPassBphs,
    providerVsComponentDiffVirupas,
    discrepancyDetected,
    passLowFlip,
    measurementStatus,
    basisNote,
  };
}
