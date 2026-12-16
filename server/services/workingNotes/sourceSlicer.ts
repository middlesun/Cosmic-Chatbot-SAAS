/**
 * CosmicCouncil — Hierarchical Digest Source Slicer (Phase 1)
 *
 * Transforms selected hierarchical paths from `NatalAnalyticalDigest` and/or
 * `TimingAnalyticalDigest` into a deduplicated, provenance-locked compact JSON payload
 * ready for Admin inspection, token estimation, and OpenRouter Working Notes synthesis.
 *
 * Guarantees:
 *  - Pure TypeScript / Web-standard module (ZERO `node:*` imports; Cloudflare Workers safe).
 *  - Compact JSON serialization ONLY in v1 (`JSON.stringify`, no Markdown transformation).
 *  - Always injects `mandatoryEpistemicHeader` (~1–2 KB) regardless of selected blocks so
 *    identity, conventions, omissions, and epistemic locks can never be stripped.
 *  - Never mutates upstream `NatalAnalyticalDigest` or `TimingAnalyticalDigest` objects.
 */

import { sha256Hex } from '../analyticalKernel/lineage';
import type {
  NatalAnalyticalDigest,
  TimingAnalyticalDigest,
} from '../chartIntelligence/analyticalDigestTypes';
import {
  DIGEST_SOURCE_CATALOG,
  deriveScopeClassification,
  getCatalogBlockByPath,
  normalizeSourceSpec,
  parseDigestSelectionNode,
  type AssembledSectionStat,
  type AssembledSourceResult,
  type DigestSelectionNode,
  type MandatoryEpistemicHeader,
  type WorkingNoteSourceSpec,
} from '../../../lib/workingNotesTypes';

export interface AssembleDigestSourceParams {
  natalDigest?: NatalAnalyticalDigest | null;
  timingDigest?: TimingAnalyticalDigest | null;
  sourceSpec: Partial<WorkingNoteSourceSpec> | null | undefined;
}

const textEncoder = new TextEncoder();

function utf8ByteLength(str: string): number {
  return textEncoder.encode(str).length;
}

function estimateTokensFromBytes(bytes: number): number {
  if (!Number.isFinite(bytes) || bytes <= 0) return 0;
  return Math.ceil(bytes / 4);
}

function asRec(val: unknown): Record<string, unknown> | null {
  return val !== null && typeof val === 'object' && !Array.isArray(val)
    ? (val as Record<string, unknown>)
    : null;
}

function collectOmissionHighlights(
  natalDigest?: NatalAnalyticalDigest | null,
  timingDigest?: TimingAnalyticalDigest | null
): { count: number; highlights: string[] } {
  const highlights: string[] = [];
  let total = 0;

  const natalOmissions = natalDigest?.epistemicFoundation?.omissionsAndLimitations?.structuredOmissions;
  if (Array.isArray(natalOmissions)) {
    total += natalOmissions.length;
    for (const item of natalOmissions.slice(0, 6)) {
      const rec = asRec(item);
      if (rec?.fieldOrBlock && rec?.status) {
        highlights.push(`natal:${String(rec.fieldOrBlock)} (${String(rec.status)})`);
      }
    }
  }

  const timingOmissions =
    timingDigest?.epistemicFoundation?.omissionsAndLimitations?.structuredOmissions;
  if (Array.isArray(timingOmissions)) {
    total += timingOmissions.length;
    for (const item of timingOmissions.slice(0, 6)) {
      const rec = asRec(item);
      if (rec?.fieldOrBlock && rec?.status) {
        highlights.push(`timing:${String(rec.fieldOrBlock)} (${String(rec.status)})`);
      }
    }
  }

  if (total > highlights.length) {
    highlights.push(`+${total - highlights.length} additional structured omissions`);
  }

  return { count: total, highlights };
}

/**
 * Builds a compact, ~1–2 KB mandatory epistemic & identity header from whichever digest(s)
 * are present so every Working Note preserves chart identity, calculation conventions,
 * provenance, omissions summary, and non-negotiable epistemic locks.
 */
export function buildMandatoryEpistemicHeader(
  natalDigest?: NatalAnalyticalDigest | null,
  timingDigest?: TimingAnalyticalDigest | null
): MandatoryEpistemicHeader {
  const natalEp = natalDigest?.epistemicFoundation;
  const timingEp = timingDigest?.epistemicFoundation;
  const omissions = collectOmissionHighlights(natalDigest, timingDigest);

  return {
    schemaVersion: 'working_note_epistemic_header.1.0',
    digestSchemaVersions: {
      natal: natalDigest?.schemaVersion ?? null,
      timing: timingDigest?.schemaVersion ?? null,
    },
    identity: {
      profileId: natalEp?.identity?.profileId ?? timingEp?.profileId ?? null,
      profileName: natalEp?.identity?.profileName ?? timingEp?.profileName ?? null,
      birthDate: natalEp?.identity?.birthDate ?? null,
      birthTime: natalEp?.identity?.birthTime ?? null,
      birthTimePrecision: natalEp?.identity?.birthTimePrecision ?? null,
      birthTimeUncertaintyMinutes: natalEp?.identity?.birthTimeUncertaintyMinutes ?? null,
      ianaTimezone: natalEp?.identity?.ianaTimezone ?? timingEp?.ianaTimezone ?? null,
    },
    temporalTarget: timingEp
      ? {
          referenceDateIso: timingEp.referenceDateIso ?? '',
          targetUtcIso: timingEp.targetUtcIso ?? null,
          ianaTimezone: timingEp.ianaTimezone ?? null,
        }
      : null,
    conventions: {
      tradition: 'vedic_sidereal',
      ayanamsa: natalEp?.traditionAndConventions?.ayanamsa ?? null,
      ayanamsaDegrees: natalEp?.traditionAndConventions?.ayanamsaDegrees ?? null,
      nodeConvention: natalEp?.traditionAndConventions?.nodeConvention ?? null,
      primaryHouseSystem: natalEp?.traditionAndConventions?.primaryHouseSystem ?? null,
      supportedHouseFrames: Array.isArray(natalEp?.traditionAndConventions?.supportedHouseFrames)
        ? [...natalEp.traditionAndConventions.supportedHouseFrames]
        : [],
    },
    provenance: {
      natalEvidenceOrigin: natalEp?.provenance?.evidenceOrigin ?? null,
      bridgeStatus: natalEp?.provenance?.bridgeStatus ?? null,
      canonicalStrengthStatus: natalEp?.provenance?.canonicalStrengthStatus ?? null,
      timingEvidenceOrigin: timingEp?.evidenceOrigin ?? null,
      ephemerisProvenance: timingEp?.ephemerisProvenance ?? null,
      precisionClass: timingEp?.precisionClass ?? null,
      omissionCount: omissions.count,
      omissionHighlights: omissions.highlights,
    },
    epistemicLocks: {
      compositeAuthorized: false,
      canonicalEventProbability: null,
      empiricalStatus:
        natalEp?.epistemicLocks?.empiricalStatus ??
        timingEp?.epistemicLocks?.empiricalStatus ??
        'not_validated',
      rahuKetuShadbalaBavStrictlyNull: true,
      nonSubtractionEnforced: true,
      scalarPdaProductBlocked: true,
    },
  };
}

function buildDigestRootEnvelope(digest: NatalAnalyticalDigest | TimingAnalyticalDigest): Record<string, unknown> {
  if (digest.digestKind === 'natal_analytical_digest') {
    return {
      schemaVersion: digest.schemaVersion,
      digestKind: digest.digestKind,
      sourceInputFingerprint: digest.sourceInputFingerprint,
      natalCacheIdentityHash: digest.natalCacheIdentityHash,
    };
  }
  return {
    schemaVersion: digest.schemaVersion,
    digestKind: digest.digestKind,
    sourceInputFingerprint: digest.sourceInputFingerprint,
    natalCacheIdentityHash: digest.natalCacheIdentityHash,
    temporalCacheIdentityHash: digest.temporalCacheIdentityHash,
  };
}

/**
 * Assemble a compact JSON source payload strictly matching the requested hierarchical
 * digest paths without modifying upstream digest objects or using Node built-ins.
 */
export function assembleDigestSourcePayload(
  params: AssembleDigestSourceParams
): AssembledSourceResult {
  const { spec: normalizedSourceSpec, invalidPaths } = normalizeSourceSpec(params.sourceSpec);
  const scopeClassification = deriveScopeClassification(normalizedSourceSpec);
  const includeAvailabilityFlags = normalizedSourceSpec.includeAvailabilityFlags !== false;

  const resolvedNodes: DigestSelectionNode[] = [];
  for (const path of normalizedSourceSpec.selectedPaths) {
    const parsed = parseDigestSelectionNode(path);
    if (parsed) resolvedNodes.push(parsed);
  }

  const mandatoryEpistemicHeader = buildMandatoryEpistemicHeader(
    params.natalDigest,
    params.timingDigest
  );

  const missingRequestedPaths: string[] = [];
  const perSectionStats: AssembledSectionStat[] = [];

  const headerJson = JSON.stringify(mandatoryEpistemicHeader);
  const headerBytes = utf8ByteLength(headerJson);
  perSectionStats.push({
    path: 'mandatoryEpistemicHeader',
    digestKind: 'epistemic_header',
    label: 'Mandatory Epistemic Header',
    bytes: headerBytes,
    estimatedTokens: estimateTokensFromBytes(headerBytes),
    present: true,
  });

  const payloadObject: Record<string, unknown> = {
    mandatoryEpistemicHeader,
  };

  const natalNodes = resolvedNodes.filter((n) => n.digestKind === 'natal');
  const timingNodes = resolvedNodes.filter((n) => n.digestKind === 'timing');

  const sliceDigestGroup = (
    digestKey: 'natal' | 'timing',
    digest: NatalAnalyticalDigest | TimingAnalyticalDigest | null | undefined,
    nodes: DigestSelectionNode[]
  ) => {
    if (nodes.length === 0) return;
    if (!digest) {
      for (const n of nodes) {
        missingRequestedPaths.push(n.path);
        perSectionStats.push({
          path: n.path,
          digestKind: digestKey,
          label: n.path,
          bytes: 0,
          estimatedTokens: 0,
          present: false,
        });
      }
      return;
    }

    const digestRecord = digest as unknown as Record<string, unknown>;
    const catalogGroup = DIGEST_SOURCE_CATALOG.find((g) => g.digestKind === digestKey)!;

    // Whole-digest selection
    if (nodes.some((n) => n.blockKey === null)) {
      const wholeDigestCopy: Record<string, unknown> = {
        ...buildDigestRootEnvelope(digest),
      };
      for (const blockDesc of catalogGroup.blocks) {
        if (blockDesc.key in digestRecord) {
          wholeDigestCopy[blockDesc.key] = digestRecord[blockDesc.key];
        }
      }
      payloadObject[digestKey] = wholeDigestCopy;

      const bytes = utf8ByteLength(JSON.stringify(wholeDigestCopy));
      perSectionStats.push({
        path: digestKey,
        digestKind: digestKey,
        label: catalogGroup.label,
        bytes,
        estimatedTokens: estimateTokensFromBytes(bytes),
        present: true,
      });
      return;
    }

    const assembledDigest: Record<string, unknown> = {
      ...buildDigestRootEnvelope(digest),
    };

    // Group selected nodes by blockKey so multiple sub-modules under the same block merge cleanly
    const byBlock = new Map<string, DigestSelectionNode[]>();
    for (const node of nodes) {
      if (!node.blockKey) continue;
      const list = byBlock.get(node.blockKey) ?? [];
      list.push(node);
      byBlock.set(node.blockKey, list);
    }

    for (const [blockKey, blockNodes] of byBlock.entries()) {
      const rawBlock = digestRecord[blockKey];
      const blockPath = `${digestKey}.${blockKey}`;
      const blockDescriptor = getCatalogBlockByPath(blockPath);

      if (rawBlock === undefined || rawBlock === null) {
        for (const n of blockNodes) {
          missingRequestedPaths.push(n.path);
          perSectionStats.push({
            path: n.path,
            digestKind: digestKey,
            label: n.path,
            bytes: 0,
            estimatedTokens: 0,
            present: false,
          });
        }
        continue;
      }

      // Whole block selected
      if (blockNodes.some((n) => n.subModuleKey === null)) {
        assembledDigest[blockKey] = rawBlock;
        const bytes = utf8ByteLength(JSON.stringify(rawBlock));
        perSectionStats.push({
          path: blockPath,
          digestKind: digestKey,
          label: blockDescriptor?.label ?? blockPath,
          bytes,
          estimatedTokens: estimateTokensFromBytes(bytes),
          present: true,
        });
        continue;
      }

      // Specific sub-modules selected within this block
      const blockObj = asRec(rawBlock);
      if (!blockObj) {
        for (const n of blockNodes) {
          missingRequestedPaths.push(n.path);
          perSectionStats.push({
            path: n.path,
            digestKind: digestKey,
            label: n.path,
            bytes: 0,
            estimatedTokens: 0,
            present: false,
          });
        }
        continue;
      }

      const slicedBlock: Record<string, unknown> = {};
      if (includeAvailabilityFlags && Array.isArray(blockDescriptor?.metadataKeys)) {
        for (const metaKey of blockDescriptor.metadataKeys) {
          if (metaKey in blockObj && blockObj[metaKey] !== undefined) {
            slicedBlock[metaKey] = blockObj[metaKey];
          }
        }
      }

      for (const subNode of blockNodes) {
        if (!subNode.subModuleKey) continue;
        const subDesc = blockDescriptor?.subModules.find((s) => s.key === subNode.subModuleKey);
        if (subNode.subModuleKey in blockObj) {
          const val = blockObj[subNode.subModuleKey];
          slicedBlock[subNode.subModuleKey] = val;
          const bytes = utf8ByteLength(JSON.stringify(val));
          perSectionStats.push({
            path: subNode.path,
            digestKind: digestKey,
            label: subDesc?.label ?? subNode.path,
            bytes,
            estimatedTokens: estimateTokensFromBytes(bytes),
            present: true,
          });
        } else {
          missingRequestedPaths.push(subNode.path);
          perSectionStats.push({
            path: subNode.path,
            digestKind: digestKey,
            label: subDesc?.label ?? subNode.path,
            bytes: 0,
            estimatedTokens: 0,
            present: false,
          });
        }
      }

      assembledDigest[blockKey] = slicedBlock;
    }

    payloadObject[digestKey] = assembledDigest;
  };

  sliceDigestGroup('natal', params.natalDigest, natalNodes);
  sliceDigestGroup('timing', params.timingDigest, timingNodes);

  const compactJson = JSON.stringify(payloadObject);
  const assembledSourceBytes = utf8ByteLength(compactJson);
  const estimatedInputTokens = estimateTokensFromBytes(assembledSourceBytes);
  const sourceSpecHash = sha256Hex(JSON.stringify(normalizedSourceSpec));
  const assembledSourceHash = sha256Hex(compactJson);

  return {
    scopeClassification,
    normalizedSourceSpec,
    resolvedNodes,
    ignoredInvalidPaths: invalidPaths,
    missingRequestedPaths,
    mandatoryEpistemicHeader,
    payloadObject,
    compactJson,
    assembledSourceBytes,
    estimatedInputTokens,
    sourceSpecHash,
    assembledSourceHash,
    perSectionStats,
  };
}
