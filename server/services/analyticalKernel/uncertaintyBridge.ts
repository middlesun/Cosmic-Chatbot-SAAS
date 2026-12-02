/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — Uncertainty Bridge & Package 04 Safeguards
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 * Preserves Package 04 5-axis truth (computational, methodological, empirical, propagated trust, sensitivity),
 * selective provisional tainting (Moon Cheshta provisional gate #3, Sun 5.0R vs 6.5R flip gating #5),
 * zero provider substitution, and overlap independence validation.
 */

import type {
  AnalyticalEvidenceRepository,
  CanonicalEvidenceObject,
  PropagatedTrustLevel,
} from './types';
import type { UncertaintyPropagationSummary } from './package05Types';

const repoEvidenceMapCache = new WeakMap<
  AnalyticalEvidenceRepository,
  { len: number; map: Map<string, CanonicalEvidenceObject> }
>();

function getRepoNatalEvidenceMap(
  repo: AnalyticalEvidenceRepository
): Map<string, CanonicalEvidenceObject> {
  const len = repo.natalEvidence.length;
  const cached = repoEvidenceMapCache.get(repo);
  if (cached && cached.len === len) {
    return cached.map;
  }
  const map = new Map<string, CanonicalEvidenceObject>();
  for (const ev of repo.natalEvidence) {
    map.set(ev.evidenceId, ev);
  }
  repoEvidenceMapCache.set(repo, { len, map });
  return map;
}

export function evaluateSelectiveUncertainty(
  evidenceIds: string[],
  repo: AnalyticalEvidenceRepository
): UncertaintyPropagationSummary {
  const affectedEvidenceIds: string[] = [];
  const unaffectedEvidenceIds: string[] = [];
  const inheritedLimitations: string[] = [];
  let worstTrust: PropagatedTrustLevel = 'usable';

  const evidenceMap = getRepoNatalEvidenceMap(repo);

  for (const id of evidenceIds) {
    const ev = evidenceMap.get(id);
    if (!ev) {
      affectedEvidenceIds.push(id);
      continue;
    }

    const isMoonCheshtaProvisional =
      ev.subject.id === 'Moon' &&
      (ev.verification.computational === 'provisional' || ev.verification.computational === 'unverified');

    const isSunExclusionOrFlip =
      ev.subject.id === 'Sun' && ev.verification.methodological === 'contested_or_uncalibrated';

    if (isMoonCheshtaProvisional || isSunExclusionOrFlip || ev.verification.propagatedTrust === 'provisional') {
      affectedEvidenceIds.push(id);
      worstTrust = 'provisional';
      inheritedLimitations.push(`Evidence ${id} tainted by provisional policy or Issue Register gate.`);
    } else if (ev.verification.propagatedTrust === 'blocked') {
      affectedEvidenceIds.push(id);
      worstTrust = 'blocked';
      inheritedLimitations.push(`Evidence ${id} blocked by upstream verification failure.`);
    } else {
      unaffectedEvidenceIds.push(id);
    }
  }

  return {
    trustCeiling: worstTrust,
    inheritedLimitations,
    affectedEvidenceIds,
    unaffectedEvidenceIds,
    strictExcluded: worstTrust === 'blocked',
  };
}
