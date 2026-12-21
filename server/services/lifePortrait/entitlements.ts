/**
 * CosmicCouncil Life Portrait — Entitlements, Atomic Credit Locking & Refund Safeguards
 *
 * Guarantees:
 * - Strict profile ownership enforcement (403 on unauthorized, 404 on missing).
 * - Activated Vedic Sidereal guard.
 * - At most ONE complimentary `Life` profile per user account (enforced both
 *   via query and DB partial unique index `uq_life_portrait_one_complimentary_life_per_user`).
 * - Atomic `deduct_user_credits` before generation starts, and single-execution
 *   idempotent `grant_user_credits(tx_type='refund')` if generation fails with 0
 *   completed sections in that domain.
 * - Retry resumes incomplete/failed sections with ZERO extra credit charge.
 */

import type {
  LifePortraitAdminConfig,
  LifePortraitArticle,
  LifePortraitCardSummary,
  LifePortraitDiscoveryBlueprint,
  LifePortraitDomainEntitlementState,
  LifePortraitDomainKey,
  LifePortraitEditionStatus,
  LifePortraitPricingConfig,
  LifePortraitProfileResponse,
  LifePortraitRetryResponse,
  LifePortraitUnlockResponse,
  LifePortraitUnlockSource,
} from '../../../lib/lifePortraitTypes';
import { scheduleBackgroundTask } from '../../lib/backgroundTask';
import { logger } from '../../lib/logger';
import type { AnalyticalToolkitGateway } from '../analyticalToolkit/gateway';
import type { CompiledChartData } from '../chartCompiler';
import {
  loadNatalDedupSelectively,
  loadNatalMarkdownSelectively,
  loadTemporalSnapshotColumns,
} from '../chartIntelligenceSnapshotStore';
import { CURRENT_NATAL_DOSSIER_VERSION } from '../natalDossierDeterministic';
import { isOpenRouterConfiguredAsync } from '../openrouter';
import {
  buildDiscoveryBlueprint,
  LIFE_PORTRAIT_DOMAINS,
  normalizeChartForBlueprint,
} from './discoveryBlueprint';
import {
  buildCardRowsForDomain,
  generateDomainSectionsBatchWithDeps,
  sectionRowToArticle,
  type CompleteLlmFn,
} from './editorialGenerator';
import {
  assembleLifePortraitChartEvidence,
  type OptionalNatalDigestInput,
} from './evidenceAssembler';
import {
  LifePortraitRepoConflictError,
  LifePortraitRepoError,
  type LifePortraitEditionRow,
  type LifePortraitProfileHeader,
  type LifePortraitRepositoryAdapter,
  type LifePortraitSectionRow,
  type LifePortraitTopicRow,
  type LifePortraitUnlockRow,
} from './repository';

export class LifePortraitHttpError extends Error {
  readonly status: number;
  readonly code: string;
  constructor(status: number, message: string, code = 'LIFE_PORTRAIT_ERROR') {
    super(message);
    this.name = 'LifePortraitHttpError';
    this.status = status;
    this.code = code;
  }
}

export interface LifePortraitExecutionDeps {
  toolkitGateway?: AnalyticalToolkitGateway | null;
  optionalDigest?: OptionalNatalDigestInput | null;
  completeLlm?: CompleteLlmFn;
  modelResolver?: () => Promise<string>;
  scheduleTask?: (task: () => Promise<void>) => void;
  isAiConfigured?: () => Promise<boolean>;
}

const ALL_DOMAIN_KEYS: readonly LifePortraitDomainKey[] = [
  'life',
  'relationships',
  'career',
  'wealth',
  'wellbeing',
  'evolution',
];

function resolveProfileLabel(header: Pick<LifePortraitProfileHeader, 'name' | 'short_name'>): string {
  return (header.short_name || header.name || 'Profile').trim() || 'Profile';
}

function detectUnsupportedMethodology(chart: CompiledChartData | null): string | null {
  if (!chart) return null;
  let obj: unknown = chart;
  if (typeof obj === 'string') {
    try {
      obj = JSON.parse(obj);
    } catch {
      return null;
    }
  }
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return null;
  const rec = obj as Record<string, unknown>;
  const meta =
    rec.meta && typeof rec.meta === 'object' && !Array.isArray(rec.meta)
      ? (rec.meta as Record<string, unknown>)
      : undefined;
  const sys = String(
    meta?.astrologySystem ??
      meta?.system ??
      meta?.tradition ??
      rec.tradition ??
      rec.astrologySystem ??
      ''
  )
    .trim()
    .toLowerCase();
  const ayanamsha = String(meta?.ayanamsha ?? '').trim().toLowerCase();
  if (
    sys.includes('western') ||
    sys.includes('tropical') ||
    sys.includes('hellenistic') ||
    ayanamsha.includes('tropical') ||
    ayanamsha.includes('western')
  ) {
    return 'Life Portrait is currently available for Vedic Sidereal charts.';
  }
  const hasSiderealPlanets =
    Array.isArray(rec.planets) &&
    rec.planets.some((p) => p && typeof p === 'object');
  if (!hasSiderealPlanets && rec.western && typeof rec.western === 'object') {
    return 'Life Portrait is currently available for Vedic Sidereal charts.';
  }
  return null;
}

function toHttpError(err: unknown, fallbackMessage: string, fallbackCode: string): LifePortraitHttpError {
  if (err instanceof LifePortraitHttpError) return err;
  if (err instanceof LifePortraitRepoError) {
    return new LifePortraitHttpError(err.status, err.message, err.code);
  }
  const msg = err instanceof Error ? err.message : fallbackMessage;
  return new LifePortraitHttpError(500, fallbackMessage || msg, fallbackCode);
}

function assertAuthorizedProfile(
  header: LifePortraitProfileHeader | null,
  actorUserId: string,
  actorIsAdmin: boolean
): LifePortraitProfileHeader {
  if (!header) {
    throw new LifePortraitHttpError(404, 'Birth profile not found.', 'PROFILE_NOT_FOUND');
  }
  if (header.user_id !== actorUserId && !actorIsAdmin) {
    throw new LifePortraitHttpError(
      403,
      'You do not have permission to access this profile.',
      'PROFILE_FORBIDDEN'
    );
  }
  return header;
}

function computeDomainStatus(
  sections: LifePortraitSectionRow[],
  isUnlocked: boolean
): LifePortraitEditionStatus {
  if (!isUnlocked) return 'blueprint_ready';
  if (sections.length === 0) return 'blueprint_ready';
  const generating = sections.some((s) => s.generation_status === 'generating');
  const pending = sections.some((s) => s.generation_status === 'pending');
  const complete = sections.filter((s) => s.generation_status === 'complete').length;
  const failed = sections.filter((s) => s.generation_status === 'failed').length;

  if (generating || pending) return 'generating';
  if (complete > 0 && failed > 0) return 'partial';
  if (failed > 0 && complete === 0) return 'failed';
  if (complete === sections.length) return 'complete';
  return 'blueprint_ready';
}

export function buildDomainStates(params: {
  blueprint: LifePortraitDiscoveryBlueprint | null;
  sections: LifePortraitSectionRow[];
  unlocks: LifePortraitUnlockRow[];
  pricing: LifePortraitPricingConfig;
  complimentaryUsedUnlock: LifePortraitUnlockRow | null;
  profileId: string;
}): Record<LifePortraitDomainKey, LifePortraitDomainEntitlementState> {
  const unlockByDomain = new Map(params.unlocks.map((u) => [u.domain_key, u]));
  const result = {} as Record<LifePortraitDomainKey, LifePortraitDomainEntitlementState>;

  for (const key of ALL_DOMAIN_KEYS) {
    const unlock = unlockByDomain.get(key) ?? null;
    const isActiveUnlock = Boolean(unlock && !unlock.refunded_at);
    const domainSections = params.sections.filter((s) => s.domain_key === key);
    const domBp = params.blueprint?.domains.find((d) => d.meta.key === key);
    const bpSectionCount = domBp
      ? (domBp.overviewCard ? 1 : 0) + domBp.foundationalCards.length + domBp.patternCards.length
      : 0;
    const totalSections =
      domainSections.length > 0 ? domainSections.length : bpSectionCount;

    const completedSections = domainSections.filter(
      (s) => s.generation_status === 'complete'
    ).length;
    const failedSections = domainSections.filter(
      (s) => s.generation_status === 'failed'
    ).length;
    const pendingSections = domainSections.filter(
      (s) => s.generation_status === 'pending' || s.generation_status === 'generating'
    ).length;

    const complimentaryEligible =
      key === 'life' &&
      params.pricing.complimentaryFirstLifeEnabled &&
      (!params.complimentaryUsedUnlock ||
        params.complimentaryUsedUnlock.profile_id === params.profileId);

    const creditCost =
      key === 'life' && complimentaryEligible ? 0 : params.pricing.creditCosts[key];

    const firstErr =
      domainSections.find((s) => s.generation_status === 'failed')?.technical_notes_json
        ?.errorMessage ?? null;

    result[key] = {
      domainKey: key,
      isUnlocked: isActiveUnlock,
      isComplimentary: Boolean(
        isActiveUnlock && unlock?.unlock_source === 'complimentary_life'
      ) || complimentaryEligible,
      complimentaryEligible,
      creditCost,
      unlockSource: isActiveUnlock ? unlock?.unlock_source ?? null : null,
      unlockedAt: isActiveUnlock ? unlock?.unlocked_at ?? null : null,
      refunded: Boolean(unlock?.refunded_at),
      generationStatus: computeDomainStatus(domainSections, isActiveUnlock),
      totalSections,
      completedSections,
      failedSections,
      pendingSections,
      errorMessage: firstErr,
    };
  }

  return result;
}

function hydrateBlueprintWithPersistedState(params: {
  blueprint: LifePortraitDiscoveryBlueprint;
  sections: LifePortraitSectionRow[];
  domainStates: Record<LifePortraitDomainKey, LifePortraitDomainEntitlementState>;
}): {
  blueprint: LifePortraitDiscoveryBlueprint;
  articlesById: Record<string, LifePortraitArticle>;
  bookOrder: Array<{ domainKey: LifePortraitDomainKey; sectionIds: string[] }>;
} {
  const sectionByKey = new Map(
    params.sections.map((s) => [`${s.domain_key}:${s.topic_slug}`, s])
  );
  const articlesById: Record<string, LifePortraitArticle> = {};

  const domains = params.blueprint.domains.map((dom) => {
    const state = params.domainStates[dom.meta.key];
    const isUnlocked = state.isUnlocked;
    const isComplimentary = state.unlockSource === 'complimentary_life';

    const hydrateCard = (card: LifePortraitCardSummary): LifePortraitCardSummary => {
      const row = sectionByKey.get(`${dom.meta.key}:${card.id}`);
      const isReady = Boolean(row && row.generation_status === 'complete' && row.body_markdown);
      if (isReady && row) {
        articlesById[card.id] = sectionRowToArticle(row, dom.meta, card);
      }
      return {
        ...card,
        isUnlocked,
        hasArticle: isReady,
        generationStatus: row?.generation_status,
      };
    };

    const overviewCard = dom.overviewCard ? hydrateCard(dom.overviewCard) : null;
    const foundationalCards = dom.foundationalCards.map(hydrateCard);
    const patternCards = dom.patternCards.map(hydrateCard);

    let unlockStateLabel = `${state.creditCost} Credits to Unlock`;
    if (isUnlocked) {
      if (state.generationStatus === 'generating') {
        unlockStateLabel = `Composing (${state.completedSections}/${state.totalSections} ready)`;
      } else if (state.generationStatus === 'partial') {
        unlockStateLabel = `Partial (${state.completedSections}/${state.totalSections} ready)`;
      } else if (state.generationStatus === 'failed') {
        unlockStateLabel = 'Generation Failed (Refunded)';
      } else if (isComplimentary) {
        unlockStateLabel = 'Complimentary Edition';
      } else {
        unlockStateLabel = 'Unlocked Edition';
      }
    } else if (state.complimentaryEligible) {
      unlockStateLabel = 'Complimentary First-Profile Edition';
    }

    return {
      ...dom,
      isUnlocked,
      isComplimentary,
      unlockStateLabel,
      overviewCard,
      foundationalCards,
      patternCards,
    };
  });

  const signatureDiscoveries = params.blueprint.signatureDiscoveries.map((sig) => {
    const st = params.domainStates[sig.domainKey];
    return {
      ...sig,
      isUnlocked: st.isUnlocked,
      isComplimentaryPreview: st.complimentaryEligible || st.unlockSource === 'complimentary_life',
    };
  });

  const bookOrder = domains.map((dom) => {
    const sectionIds: string[] = [];
    if (dom.overviewCard) sectionIds.push(dom.overviewCard.id);
    for (const c of dom.foundationalCards) sectionIds.push(c.id);
    for (const c of dom.patternCards) sectionIds.push(c.id);
    return {
      domainKey: dom.meta.key,
      sectionIds,
    };
  });

  return {
    blueprint: {
      ...params.blueprint,
      signatureDiscoveries,
      domains,
    },
    articlesById,
    bookOrder,
  };
}

/**
 * Single-execution idempotent refund helper:
 * Marks `life_portrait_unlocks.refunded_at` atomically BEFORE issuing credits so
 * concurrent or duplicate refund invocations never double-credit the user.
 */
export async function issueIdempotentRefund(params: {
  repo: LifePortraitRepositoryAdapter;
  unlock: LifePortraitUnlockRow;
  reason: string;
}): Promise<{ refunded: boolean; creditsGranted: number }> {
  const { repo, unlock, reason } = params;
  if (unlock.refunded_at || unlock.credits_charged <= 0) {
    // Still mark complimentary unlock refunded if it failed completely so user regains eligibility
    if (!unlock.refunded_at && unlock.credits_charged === 0) {
      const refundRef = `lp_refund_${unlock.id}`;
      await repo.markUnlockRefunded(unlock.id, refundRef);
      return { refunded: true, creditsGranted: 0 };
    }
    return { refunded: false, creditsGranted: 0 };
  }

  const refundRef = `lp_refund_${unlock.id}`;
  const marked = await repo.markUnlockRefunded(unlock.id, refundRef);
  if (!marked) {
    // Already refunded earlier
    return { refunded: false, creditsGranted: 0 };
  }

  await repo.grantCredits({
    userId: unlock.user_id,
    amount: unlock.credits_charged,
    txType: 'refund',
    referenceId: refundRef,
    description: `Automatic Life Portrait refund (${unlock.domain_key}): ${reason}`,
  });

  return { refunded: true, creditsGranted: unlock.credits_charged };
}

export async function getLifePortraitProfileView(params: {
  repo: LifePortraitRepositoryAdapter;
  profileId: string;
  actorUserId: string;
  actorIsAdmin: boolean;
}): Promise<LifePortraitProfileResponse> {
  const { repo, profileId, actorUserId, actorIsAdmin } = params;
  let header: LifePortraitProfileHeader;
  try {
    header = assertAuthorizedProfile(
      await repo.loadProfileHeader(profileId),
      actorUserId,
      actorIsAdmin
    );
  } catch (err) {
    throw toHttpError(err, 'Unable to load this birth profile.', 'PROFILE_LOAD_FAILED');
  }

  let pricing: LifePortraitPricingConfig;
  let adminConfig: LifePortraitAdminConfig | null;
  let userCreditsBalance: number;
  let complimentaryUsedUnlock: LifePortraitUnlockRow | null;
  let existingEdition: LifePortraitEditionRow | null;
  let unlocks: LifePortraitUnlockRow[];
  try {
    [
      pricing,
      adminConfig,
      userCreditsBalance,
      complimentaryUsedUnlock,
      existingEdition,
      unlocks,
    ] = await Promise.all([
      repo.getPricingConfig(),
      repo.getAdminConfig ? repo.getAdminConfig().catch(() => null) : Promise.resolve(null),
      repo.getUserCreditsBalance(actorUserId),
      repo.getComplimentaryLifeUnlockForUser(actorUserId),
      repo.getEditionByProfile(profileId, 'vedic_sidereal'),
      repo.listUnlocksByProfile(profileId),
    ]);
  } catch (err) {
    throw toHttpError(err, 'Unable to load Life Portrait configuration.', 'EDITION_BUILD_FAILED');
  }

  const profileLabel = resolveProfileLabel(header);
  const defaultReadingMode = adminConfig?.defaultViewMode ?? 'explore';

  if (!header.is_activated) {
    const emptyStates = buildDomainStates({
      blueprint: null,
      sections: [],
      unlocks,
      pricing,
      complimentaryUsedUnlock,
      profileId,
    });
    return {
      editionId: existingEdition?.id ?? null,
      isPrototype: false,
      profileId,
      profileLabel,
      methodology: 'vedic_sidereal',
      isActivated: false,
      notActivated: true,
      unsupportedMethodology: null,
      isStale: false,
      generationStatus: 'blueprint_ready',
      blueprint: null,
      articlesById: {},
      bookOrder: [],
      domainStates: emptyStates,
      userCreditsBalance,
      complimentaryLifeUsedProfileId: complimentaryUsedUnlock?.profile_id ?? null,
      defaultReadingMode,
      errorCode: 'PROFILE_NOT_ACTIVATED',
    };
  }

  let edition: LifePortraitEditionRow | null = existingEdition;
  let isStale = false;

  if (edition && edition.birth_input_revision !== header.birthInputRevision) {
    isStale = true;
  }

  if (!edition) {
    let fullProfile;
    try {
      fullProfile = await repo.loadProfileChartPayload(profileId);
    } catch (err) {
      throw toHttpError(err, 'Unable to load birth chart data.', 'PROFILE_CHART_LOAD_FAILED');
    }

    if (!fullProfile?.chart_json) {
      const emptyStates = buildDomainStates({
        blueprint: null,
        sections: [],
        unlocks,
        pricing,
        complimentaryUsedUnlock,
        profileId,
      });
      return {
        editionId: null,
        isPrototype: false,
        profileId,
        profileLabel,
        methodology: 'vedic_sidereal',
        isActivated: true,
        notActivated: false,
        preparing: true,
        unsupportedMethodology: null,
        isStale: false,
        generationStatus: 'blueprint_ready',
        blueprint: null,
        articlesById: {},
        bookOrder: [],
        domainStates: emptyStates,
        userCreditsBalance,
        complimentaryLifeUsedProfileId: complimentaryUsedUnlock?.profile_id ?? null,
        defaultReadingMode,
        errorCode: 'SNAPSHOT_PENDING',
        errorSummary: 'Still preparing this chart’s Life Portrait. Please check back in a moment or switch profiles.',
      };
    }

    const unsupportedMsg = detectUnsupportedMethodology(fullProfile.chart_json);
    if (unsupportedMsg) {
      const emptyStates = buildDomainStates({
        blueprint: null,
        sections: [],
        unlocks,
        pricing,
        complimentaryUsedUnlock,
        profileId,
      });
      return {
        editionId: null,
        isPrototype: false,
        profileId,
        profileLabel,
        methodology: 'vedic_sidereal',
        isActivated: true,
        notActivated: false,
        unsupportedMethodology: unsupportedMsg,
        isStale: false,
        generationStatus: 'blueprint_ready',
        blueprint: null,
        articlesById: {},
        bookOrder: [],
        domainStates: emptyStates,
        userCreditsBalance,
        complimentaryLifeUsedProfileId: complimentaryUsedUnlock?.profile_id ?? null,
        defaultReadingMode,
        errorCode: 'UNSUPPORTED_METHODOLOGY',
      };
    }

    const normalizedChart = normalizeChartForBlueprint(fullProfile.chart_json);
    if (!normalizedChart) {
      const emptyStates = buildDomainStates({
        blueprint: null,
        sections: [],
        unlocks,
        pricing,
        complimentaryUsedUnlock,
        profileId,
      });
      return {
        editionId: null,
        isPrototype: false,
        profileId,
        profileLabel,
        methodology: 'vedic_sidereal',
        isActivated: true,
        notActivated: false,
        preparing: true,
        unsupportedMethodology: null,
        isStale: false,
        generationStatus: 'blueprint_ready',
        blueprint: null,
        articlesById: {},
        bookOrder: [],
        domainStates: emptyStates,
        userCreditsBalance,
        complimentaryLifeUsedProfileId: complimentaryUsedUnlock?.profile_id ?? null,
        defaultReadingMode,
        errorCode: 'SNAPSHOT_PENDING',
        errorSummary: 'This chart snapshot is still incomplete. Refresh shortly or switch to another profile.',
      };
    }

    const activeTopics = await repo.listActiveTopics().catch(() => [] as LifePortraitTopicRow[]);
    let freshBlueprint: LifePortraitDiscoveryBlueprint;
    try {
      freshBlueprint = buildDiscoveryBlueprint(normalizedChart, {
        label: profileLabel,
        unlockedDomains: unlocks.filter((u) => !u.refunded_at).map((u) => u.domain_key),
        complimentaryDomains: ['life'],
        availableArticleIds: new Set<string>(),
        topics: activeTopics,
        adminConfig,
      });
    } catch (err) {
      logger.error('[life-portrait/entitlements] Blueprint build failed', {
        stage: 'buildDiscoveryBlueprint',
        profileId,
        message: err instanceof Error ? err.message : String(err),
      });
      throw new LifePortraitHttpError(
        500,
        'Unable to assemble the Life Portrait blueprint for this chart.',
        'EDITION_BUILD_FAILED'
      );
    }

    try {
      edition = await repo.upsertEdition({
        user_id: header.user_id,
        profile_id: profileId,
        methodology: 'vedic_sidereal',
        birth_input_revision: header.birthInputRevision,
        dossier_version: CURRENT_NATAL_DOSSIER_VERSION,
        blueprint_json: freshBlueprint,
        generation_status: 'blueprint_ready',
      });
    } catch (err) {
      throw toHttpError(err, 'Unable to save the Life Portrait edition.', 'EDITION_BUILD_FAILED');
    }
  }

  const sections = await repo.listSectionsByEdition(edition.id);
  const domainStates = buildDomainStates({
    blueprint: edition.blueprint_json,
    sections,
    unlocks,
    pricing,
    complimentaryUsedUnlock,
    profileId,
  });

  const hydrated = hydrateBlueprintWithPersistedState({
    blueprint: edition.blueprint_json,
    sections,
    domainStates,
  });

  return {
    editionId: edition.id,
    isPrototype: false,
    profileId,
    profileLabel,
    methodology: 'vedic_sidereal',
    isActivated: true,
    notActivated: false,
    unsupportedMethodology: null,
    isStale,
    generationStatus: isStale ? 'stale' : edition.generation_status,
    blueprint: hydrated.blueprint,
    articlesById: hydrated.articlesById,
    bookOrder: hydrated.bookOrder,
    domainStates,
    userCreditsBalance,
    complimentaryLifeUsedProfileId: complimentaryUsedUnlock?.profile_id ?? null,
    defaultReadingMode,
    errorSummary: edition.error_summary,
  };
}

export async function unlockDomainAndStartGeneration(params: {
  repo: LifePortraitRepositoryAdapter;
  profileId: string;
  domainKey: LifePortraitDomainKey;
  actorUserId: string;
  actorIsAdmin: boolean;
  deps?: LifePortraitExecutionDeps;
}): Promise<LifePortraitUnlockResponse> {
  const { repo, profileId, domainKey, actorUserId, actorIsAdmin, deps } = params;

  const fullProfile = await repo.loadProfileChartPayload(profileId);
  assertAuthorizedProfile(fullProfile, actorUserId, actorIsAdmin);

  if (!fullProfile || !fullProfile.is_activated || !fullProfile.chart_json) {
    throw new LifePortraitHttpError(
      400,
      'Activate this birth profile first before unlocking Life Portrait chapters.',
      'PROFILE_NOT_ACTIVATED'
    );
  }

  const unsupported = detectUnsupportedMethodology(fullProfile.chart_json);
  if (unsupported) {
    throw new LifePortraitHttpError(400, unsupported, 'UNSUPPORTED_METHODOLOGY');
  }

  const isAiReady = deps?.isAiConfigured
    ? await deps.isAiConfigured()
    : await isOpenRouterConfiguredAsync();
  if (!isAiReady && !deps?.completeLlm) {
    throw new LifePortraitHttpError(
      503,
      'AI synthesis service is currently unavailable. No credits were charged.',
      'AI_UNAVAILABLE'
    );
  }

  const profileLabel = resolveProfileLabel(fullProfile);
  const existingUnlock = await repo.getUnlockByProfileDomain(profileId, domainKey);
  const [adminConfig, existingEdition] = await Promise.all([
    repo.getAdminConfig ? repo.getAdminConfig().catch(() => null) : Promise.resolve(null),
    repo.getEditionByProfile(profileId, 'vedic_sidereal'),
  ]);
  let edition = existingEdition;

  if (!edition || edition.birth_input_revision !== fullProfile.birthInputRevision) {
    const [unlocksNow, allTopics] = await Promise.all([
      repo.listUnlocksByProfile(profileId),
      repo.listActiveTopics().catch(() => [] as LifePortraitTopicRow[]),
    ]);
    const bp = buildDiscoveryBlueprint(fullProfile.chart_json, {
      label: profileLabel,
      unlockedDomains: unlocksNow.filter((u) => !u.refunded_at).map((u) => u.domain_key),
      complimentaryDomains: ['life'],
      topics: allTopics,
      adminConfig,
    });
    edition = await repo.upsertEdition({
      user_id: fullProfile.user_id,
      profile_id: profileId,
      methodology: 'vedic_sidereal',
      birth_input_revision: fullProfile.birthInputRevision,
      dossier_version: CURRENT_NATAL_DOSSIER_VERSION,
      blueprint_json: bp,
      generation_status: edition?.generation_status === 'generating' ? 'generating' : 'blueprint_ready',
    });
  }

  // Already unlocked? Never double-charge.
  if (existingUnlock && !existingUnlock.refunded_at) {
    const existingSecs = await repo.listSectionsByEdition(edition.id, domainKey);
    const bal = await repo.getUserCreditsBalance(actorUserId);
    return {
      unlocked: true,
      alreadyUnlocked: true,
      domainKey,
      unlockSource: existingUnlock.unlock_source,
      creditsCharged: 0,
      creditsBalanceAfter: bal,
      editionId: edition.id,
      totalSections: existingSecs.length,
      generationStatus: computeDomainStatus(existingSecs, true),
    };
  }

  const [pricing, complimentaryExisting, activeTopics] = await Promise.all([
    repo.getPricingConfig(),
    repo.getComplimentaryLifeUnlockForUser(actorUserId),
    repo.listActiveTopics(domainKey),
  ]);

  const canUseComplimentary =
    domainKey === 'life' &&
    pricing.complimentaryFirstLifeEnabled &&
    !complimentaryExisting;

  const unlockSource: LifePortraitUnlockSource = canUseComplimentary
    ? 'complimentary_life'
    : 'credits';
  const creditsCharged = unlockSource === 'complimentary_life' ? 0 : pricing.creditCosts[domainKey];

  let creditsBalanceAfter = await repo.getUserCreditsBalance(actorUserId);

  if (creditsCharged > 0) {
    if (creditsBalanceAfter < creditsCharged) {
      throw new LifePortraitHttpError(
        402,
        `Insufficient credits. You need ${creditsCharged} credits to unlock ${domainKey}, and currently have ${creditsBalanceAfter}.`,
        'INSUFFICIENT_CREDITS'
      );
    }
    creditsBalanceAfter = await repo.deductCredits({
      userId: actorUserId,
      amount: creditsCharged,
      referenceId: `lp_unlock_${profileId}_${domainKey}`,
      description: `Life Portrait unlock: ${profileLabel} — ${LIFE_PORTRAIT_DOMAINS.find((d) => d.key === domainKey)?.editorialTitle || domainKey}`,
    });
  }

  let unlockRow: LifePortraitUnlockRow;
  try {
    unlockRow = await repo.createOrReactivateUnlock({
      user_id: actorUserId,
      profile_id: profileId,
      domain_key: domainKey,
      unlock_source: unlockSource,
      credits_charged: creditsCharged,
      edition_id: edition.id,
    });
  } catch (err) {
    if (creditsCharged > 0) {
      await repo.grantCredits({
        userId: actorUserId,
        amount: creditsCharged,
        txType: 'refund',
        referenceId: `lp_setup_refund_${profileId}_${domainKey}_${Date.now()}`,
        description: `Refund: failed to record Life Portrait unlock (${domainKey})`,
      });
    }
    if (err instanceof LifePortraitRepoConflictError) {
      throw new LifePortraitHttpError(
        409,
        'Your complimentary Life chapter has already been used on another profile. Confirm credit unlock to continue.',
        err.code
      );
    }
    throw err;
  }

  const birthTimeCaution =
    edition.blueprint_json.chartSummary.birthTimeCaution ?? null;
  const { skeletons } = buildCardRowsForDomain({
    blueprint: edition.blueprint_json,
    domainKey,
    editionId: edition.id,
    userId: fullProfile.user_id,
    profileId,
    birthTimeCaution,
  });

  try {
    await repo.upsertSectionSkeletons(skeletons);
    await repo.updateEditionStatus(edition.id, 'generating', null);
  } catch (err) {
    await issueIdempotentRefund({
      repo,
      unlock: unlockRow,
      reason: err instanceof Error ? err.message : 'Section queue initialization failed',
    });
    throw err;
  }

  const topicsBySlug = new Map<string, LifePortraitTopicRow>(
    activeTopics.map((t) => [t.slug, t])
  );

  const runGenerationTask = async () => {
    try {
      const freshness = {
        profileUpdatedAt: (fullProfile as unknown as { updated_at?: string | null }).updated_at ?? null,
        analyticalUpdatedAt:
          (fullProfile as unknown as { analytical_updated_at?: string | null }).analytical_updated_at ?? null,
      };
      const todayIso = new Date().toISOString().slice(0, 10);
      const evidenceBundle = await assembleLifePortraitChartEvidence({
        profileId,
        profileLabel,
        chart: fullProfile.chart_json!,
        actorUserId,
        actorIsAdmin,
        toolkitGateway: deps?.toolkitGateway ?? null,
        optionalDigest: deps?.optionalDigest ?? null,
        loadFullNatalMarkdown: async () =>
          (await loadNatalMarkdownSelectively(profileId, fullProfile.user_id, freshness, 'full'))
            ?.markdown ?? null,
        loadNatalDedup: async () =>
          (await loadNatalDedupSelectively(profileId, fullProfile.user_id, freshness))?.dedup ?? null,
        loadTemporalDedup: async () =>
          (
            await loadTemporalSnapshotColumns({
              profileId,
              userId: fullProfile.user_id,
              profileUpdatedAt: freshness,
              targetDateIso: todayIso,
              houseFrame: 'whole_sign',
              selectTemporalDedup: true,
            })
          )?.temporalDedup ?? null,
      });

      const batchRes = await generateDomainSectionsBatchWithDeps({
        repo,
        evidenceBundle,
        blueprint: edition!.blueprint_json,
        editionId: edition!.id,
        domainKey,
        topicsBySlug,
        adminConfig,
        batchSize: 2,
        completeLlm: deps?.completeLlm,
        modelResolver: deps?.modelResolver,
      });

      if (batchRes.hasZeroCompletedInDomain) {
        await issueIdempotentRefund({
          repo,
          unlock: unlockRow,
          reason: 'All domain sections failed during generation',
        });
      }
    } catch (err) {
      logger.error('[life-portrait/entitlements] Generation task failed', {
        profileId,
        domainKey,
        error: err,
      });
      await repo.updateEditionStatus(
        edition!.id,
        'failed',
        err instanceof Error ? err.message : 'Generation failed'
      );
      await issueIdempotentRefund({
        repo,
        unlock: unlockRow,
        reason: err instanceof Error ? err.message : 'Unhandled generation failure',
      });
    }
  };

  const schedule = deps?.scheduleTask ?? scheduleBackgroundTask;
  schedule(runGenerationTask);

  return {
    unlocked: true,
    domainKey,
    unlockSource,
    creditsCharged,
    creditsBalanceAfter,
    editionId: edition.id,
    totalSections: skeletons.length,
    generationStatus: 'generating',
  };
}

export async function retryDomainGeneration(params: {
  repo: LifePortraitRepositoryAdapter;
  profileId: string;
  domainKey: LifePortraitDomainKey;
  actorUserId: string;
  actorIsAdmin: boolean;
  deps?: LifePortraitExecutionDeps;
}): Promise<LifePortraitRetryResponse> {
  const { repo, profileId, domainKey, actorUserId, actorIsAdmin, deps } = params;
  const fullProfile = await repo.loadProfileChartPayload(profileId);
  assertAuthorizedProfile(fullProfile, actorUserId, actorIsAdmin);

  if (!fullProfile?.chart_json || !fullProfile.is_activated) {
    throw new LifePortraitHttpError(400, 'Birth profile chart is unavailable.', 'PROFILE_NOT_ACTIVATED');
  }

  const unlock = await repo.getUnlockByProfileDomain(profileId, domainKey);
  if (!unlock || unlock.refunded_at) {
    throw new LifePortraitHttpError(
      402,
      'This chapter is not currently active or was refunded. Unlock it again to generate.',
      'UNLOCK_REQUIRED'
    );
  }

  const edition = await repo.getEditionByProfile(profileId, 'vedic_sidereal');
  if (!edition) {
    throw new LifePortraitHttpError(404, 'Life Portrait edition not found.', 'EDITION_NOT_FOUND');
  }

  const resetCount = await repo.resetFailedSectionsToPending(edition.id, domainKey);
  const sections = await repo.listSectionsByEdition(edition.id, domainKey);
  const pendingCount = sections.filter(
    (s) => s.generation_status === 'pending' || s.generation_status === 'failed'
  ).length;

  if (pendingCount === 0 && resetCount === 0) {
    return {
      domainKey,
      editionId: edition.id,
      queuedSections: 0,
      generationStatus: computeDomainStatus(sections, true),
    };
  }

  await repo.updateEditionStatus(edition.id, 'generating', null);
  const [activeTopics, adminConfig] = await Promise.all([
    repo.listActiveTopics(domainKey),
    repo.getAdminConfig ? repo.getAdminConfig().catch(() => null) : Promise.resolve(null),
  ]);
  const topicsBySlug = new Map(activeTopics.map((t) => [t.slug, t]));
  const profileLabel = resolveProfileLabel(fullProfile);

  const runRetryTask = async () => {
    try {
      const freshness = {
        profileUpdatedAt: (fullProfile as unknown as { updated_at?: string | null }).updated_at ?? null,
        analyticalUpdatedAt:
          (fullProfile as unknown as { analytical_updated_at?: string | null }).analytical_updated_at ?? null,
      };
      const todayIso = new Date().toISOString().slice(0, 10);
      const evidenceBundle = await assembleLifePortraitChartEvidence({
        profileId,
        profileLabel,
        chart: fullProfile.chart_json!,
        actorUserId,
        actorIsAdmin,
        toolkitGateway: deps?.toolkitGateway ?? null,
        optionalDigest: deps?.optionalDigest ?? null,
        loadFullNatalMarkdown: async () =>
          (await loadNatalMarkdownSelectively(profileId, fullProfile.user_id, freshness, 'full'))
            ?.markdown ?? null,
        loadNatalDedup: async () =>
          (await loadNatalDedupSelectively(profileId, fullProfile.user_id, freshness))?.dedup ?? null,
        loadTemporalDedup: async () =>
          (
            await loadTemporalSnapshotColumns({
              profileId,
              userId: fullProfile.user_id,
              profileUpdatedAt: freshness,
              targetDateIso: todayIso,
              houseFrame: 'whole_sign',
              selectTemporalDedup: true,
            })
          )?.temporalDedup ?? null,
      });

      await generateDomainSectionsBatchWithDeps({
        repo,
        evidenceBundle,
        blueprint: edition.blueprint_json,
        editionId: edition.id,
        domainKey,
        topicsBySlug,
        adminConfig,
        batchSize: 2,
        completeLlm: deps?.completeLlm,
        modelResolver: deps?.modelResolver,
      });
    } catch (err) {
      logger.error('[life-portrait/retry] Retry generation failed', {
        profileId,
        domainKey,
        error: err,
      });
      await repo.updateEditionStatus(
        edition.id,
        'partial',
        err instanceof Error ? err.message : 'Retry failed'
      );
    }
  };

  const schedule = deps?.scheduleTask ?? scheduleBackgroundTask;
  schedule(runRetryTask);

  return {
    domainKey,
    editionId: edition.id,
    queuedSections: pendingCount,
    generationStatus: 'generating',
  };
}

export async function refreshProfileBlueprint(params: {
  repo: LifePortraitRepositoryAdapter;
  profileId: string;
  actorUserId: string;
  actorIsAdmin: boolean;
  deps?: LifePortraitExecutionDeps;
}): Promise<LifePortraitProfileResponse> {
  const { repo, profileId, actorUserId, actorIsAdmin, deps } = params;
  const fullProfile = await repo.loadProfileChartPayload(profileId);
  assertAuthorizedProfile(fullProfile, actorUserId, actorIsAdmin);

  if (!fullProfile?.is_activated || !fullProfile.chart_json) {
    throw new LifePortraitHttpError(
      400,
      'Activate this birth profile before refreshing Life Portrait.',
      'PROFILE_NOT_ACTIVATED'
    );
  }

  const unsupported = detectUnsupportedMethodology(fullProfile.chart_json);
  if (unsupported) {
    throw new LifePortraitHttpError(400, unsupported, 'UNSUPPORTED_METHODOLOGY');
  }

  const [unlocks, adminConfig, activeTopics] = await Promise.all([
    repo.listUnlocksByProfile(profileId),
    repo.getAdminConfig ? repo.getAdminConfig().catch(() => null) : Promise.resolve(null),
    repo.listActiveTopics().catch(() => [] as LifePortraitTopicRow[]),
  ]);
  const activeUnlockedDomains = unlocks
    .filter((u) => !u.refunded_at)
    .map((u) => u.domain_key);

  const profileLabel = resolveProfileLabel(fullProfile);
  const freshBlueprint = buildDiscoveryBlueprint(fullProfile.chart_json, {
    label: profileLabel,
    unlockedDomains: activeUnlockedDomains,
    complimentaryDomains: ['life'],
    topics: activeTopics,
    adminConfig,
  });

  const edition = await repo.upsertEdition({
    user_id: fullProfile.user_id,
    profile_id: profileId,
    methodology: 'vedic_sidereal',
    birth_input_revision: fullProfile.birthInputRevision,
    dossier_version: CURRENT_NATAL_DOSSIER_VERSION,
    blueprint_json: freshBlueprint,
    generation_status: activeUnlockedDomains.length > 0 ? 'generating' : 'blueprint_ready',
  });

  // Queue fresh section skeletons for any unlocked domains without extra charges
  for (const domKey of activeUnlockedDomains) {
    const { skeletons } = buildCardRowsForDomain({
      blueprint: freshBlueprint,
      domainKey: domKey,
      editionId: edition.id,
      userId: fullProfile.user_id,
      profileId,
      birthTimeCaution: freshBlueprint.chartSummary.birthTimeCaution,
    });
    await repo.upsertSectionSkeletons(skeletons);
  }

  if (activeUnlockedDomains.length > 0) {
    const topicsBySlug = new Map(activeTopics.map((t) => [t.slug, t]));
    const schedule = deps?.scheduleTask ?? scheduleBackgroundTask;
    schedule(async () => {
      try {
        const freshness = {
          profileUpdatedAt: (fullProfile as unknown as { updated_at?: string | null }).updated_at ?? null,
          analyticalUpdatedAt:
            (fullProfile as unknown as { analytical_updated_at?: string | null }).analytical_updated_at ?? null,
        };
        const todayIso = new Date().toISOString().slice(0, 10);
        const evidenceBundle = await assembleLifePortraitChartEvidence({
          profileId,
          profileLabel,
          chart: fullProfile.chart_json!,
          actorUserId,
          actorIsAdmin,
          toolkitGateway: deps?.toolkitGateway ?? null,
          optionalDigest: deps?.optionalDigest ?? null,
          loadFullNatalMarkdown: async () =>
            (await loadNatalMarkdownSelectively(profileId, fullProfile.user_id, freshness, 'full'))
              ?.markdown ?? null,
          loadNatalDedup: async () =>
            (await loadNatalDedupSelectively(profileId, fullProfile.user_id, freshness))?.dedup ?? null,
          loadTemporalDedup: async () =>
            (
              await loadTemporalSnapshotColumns({
                profileId,
                userId: fullProfile.user_id,
                profileUpdatedAt: freshness,
                targetDateIso: todayIso,
                houseFrame: 'whole_sign',
                selectTemporalDedup: true,
              })
            )?.temporalDedup ?? null,
        });
        for (const domKey of activeUnlockedDomains) {
          await generateDomainSectionsBatchWithDeps({
            repo,
            evidenceBundle,
            blueprint: freshBlueprint,
            editionId: edition.id,
            domainKey: domKey,
            topicsBySlug,
            adminConfig,
            batchSize: 2,
            completeLlm: deps?.completeLlm,
            modelResolver: deps?.modelResolver,
          });
        }
      } catch (err) {
        logger.error('[life-portrait/refresh] Background refresh generation failed', {
          profileId,
          error: err,
        });
      }
    });
  }

  return getLifePortraitProfileView({
    repo,
    profileId,
    actorUserId,
    actorIsAdmin,
  });
}
