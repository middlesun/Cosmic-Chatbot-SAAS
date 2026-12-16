/**
 * Offline Phase 2 Verification Suite for CosmicCouncil Life Portrait
 *
 * Executes with ZERO live Supabase calls, ZERO live OpenRouter calls,
 * and ZERO credit/cloud expenditure.
 *
 * Run via: npx tsx scripts/verifyLifePortraitPhase2.ts
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import type {
  LifePortraitDiscoveryBlueprint,
  LifePortraitDomainKey,
  LifePortraitEditionStatus,
} from '../lib/lifePortraitTypes';
import type { CompiledChartData } from '../server/services/chartCompiler';
import { computeProfileAnalyticalRevisions } from '../server/services/chartIntelligence/profileBridge';
import { buildNatalTruthDossierLayerA } from '../server/services/natalDossierDeterministic';
import {
  verifyLifePortraitSectionGate1,
  type CompleteLlmFn,
} from '../server/services/lifePortrait/editorialGenerator';
import {
  assembleLifePortraitChartEvidence,
  buildSectionEvidencePacket,
} from '../server/services/lifePortrait/evidenceAssembler';
import {
  getLifePortraitProfileView,
  issueIdempotentRefund,
  LifePortraitHttpError,
  refreshProfileBlueprint,
  retryDomainGeneration,
  unlockDomainAndStartGeneration,
} from '../server/services/lifePortrait/entitlements';
import {
  DEFAULT_LIFE_PORTRAIT_PRICING,
  LifePortraitRepoConflictError,
  type LifePortraitEditionRow,
  type LifePortraitProfileChartPayload,
  type LifePortraitProfileHeader,
  type LifePortraitRepositoryAdapter,
  type LifePortraitSectionRow,
  type LifePortraitTopicRow,
  type LifePortraitUnlockRow,
} from '../server/services/lifePortrait/repository';

function loadChris4Fixture(): CompiledChartData {
  const p = path.resolve(
    process.cwd(),
    'scripts/fixtures/charts/chris-4-birth-chart_8e64429a.json'
  );
  return JSON.parse(fs.readFileSync(p, 'utf8')) as CompiledChartData;
}

class InMemoryLifePortraitRepo implements LifePortraitRepositoryAdapter {
  profiles = new Map<string, LifePortraitProfileChartPayload>();
  balances = new Map<string, number>();
  editions = new Map<string, LifePortraitEditionRow>();
  sections = new Map<string, LifePortraitSectionRow>();
  unlocks = new Map<string, LifePortraitUnlockRow>();
  topics: LifePortraitTopicRow[] = [];
  creditLedger: Array<{
    userId: string;
    delta: number;
    txType: string;
    referenceId: string;
    description: string;
  }> = [];
  private seq = 1;

  seedProfile(p: Omit<LifePortraitProfileChartPayload, 'birthInputRevision'>) {
    const rev = computeProfileAnalyticalRevisions({
      birth_date: p.birth_date,
      birth_time: p.birth_time,
      latitude: p.latitude,
      longitude: p.longitude,
      timezone_offset: p.timezone_offset,
      is_activated: p.is_activated,
    });
    this.profiles.set(p.id, { ...p, birthInputRevision: rev.birthInputRevision });
  }

  async loadProfileHeader(profileId: string): Promise<LifePortraitProfileHeader | null> {
    const p = this.profiles.get(profileId);
    if (!p) return null;
    const rev = computeProfileAnalyticalRevisions({
      birth_date: p.birth_date,
      birth_time: p.birth_time,
      latitude: p.latitude,
      longitude: p.longitude,
      timezone_offset: p.timezone_offset,
      is_activated: p.is_activated,
    });
    return {
      ...p,
      birthInputRevision: rev.birthInputRevision,
    };
  }

  async loadProfileChartPayload(
    profileId: string
  ): Promise<LifePortraitProfileChartPayload | null> {
    const p = this.profiles.get(profileId);
    if (!p) return null;
    const rev = computeProfileAnalyticalRevisions({
      birth_date: p.birth_date,
      birth_time: p.birth_time,
      latitude: p.latitude,
      longitude: p.longitude,
      timezone_offset: p.timezone_offset,
      is_activated: p.is_activated,
    });
    return { ...p, birthInputRevision: rev.birthInputRevision };
  }

  async getUserCreditsBalance(userId: string): Promise<number> {
    return this.balances.get(userId) ?? 0;
  }

  async getComplimentaryLifeUnlockForUser(
    userId: string
  ): Promise<LifePortraitUnlockRow | null> {
    for (const u of this.unlocks.values()) {
      if (
        u.user_id === userId &&
        u.domain_key === 'life' &&
        u.unlock_source === 'complimentary_life' &&
        !u.refunded_at
      ) {
        return u;
      }
    }
    return null;
  }

  async getPricingConfig() {
    return DEFAULT_LIFE_PORTRAIT_PRICING;
  }

  async listActiveTopics(domainKey?: LifePortraitDomainKey) {
    return this.topics.filter(
      (t) => t.is_active && (!domainKey || t.domain_key === domainKey)
    );
  }

  async getEditionByProfile(profileId: string, methodology = 'vedic_sidereal') {
    for (const ed of this.editions.values()) {
      if (ed.profile_id === profileId && ed.methodology === methodology) return ed;
    }
    return null;
  }

  async getEditionById(editionId: string) {
    return this.editions.get(editionId) ?? null;
  }

  async upsertEdition(input: {
    user_id: string;
    profile_id: string;
    methodology?: string;
    birth_input_revision: string;
    dossier_version: number;
    blueprint_json: LifePortraitDiscoveryBlueprint;
    generation_status: LifePortraitEditionStatus;
    error_summary?: string | null;
  }) {
    const existing = await this.getEditionByProfile(
      input.profile_id,
      input.methodology || 'vedic_sidereal'
    );
    const now = new Date().toISOString();
    const row: LifePortraitEditionRow = existing
      ? {
          ...existing,
          birth_input_revision: input.birth_input_revision,
          dossier_version: input.dossier_version,
          blueprint_json: input.blueprint_json,
          generation_status: input.generation_status,
          error_summary: input.error_summary ?? null,
          updated_at: now,
        }
      : {
          id: `ed_${this.seq++}`,
          user_id: input.user_id,
          profile_id: input.profile_id,
          methodology: input.methodology || 'vedic_sidereal',
          birth_input_revision: input.birth_input_revision,
          dossier_version: input.dossier_version,
          blueprint_json: input.blueprint_json,
          generation_status: input.generation_status,
          error_summary: input.error_summary ?? null,
          created_at: now,
          updated_at: now,
        };
    this.editions.set(row.id, row);
    return row;
  }

  async updateEditionStatus(
    editionId: string,
    generation_status: LifePortraitEditionStatus,
    error_summary: string | null = null
  ) {
    const ed = this.editions.get(editionId);
    if (ed) {
      ed.generation_status = generation_status;
      ed.error_summary = error_summary;
      ed.updated_at = new Date().toISOString();
    }
  }

  async listSectionsByEdition(editionId: string, domainKey?: LifePortraitDomainKey) {
    return Array.from(this.sections.values())
      .filter(
        (s) =>
          s.edition_id === editionId && (!domainKey || s.domain_key === domainKey)
      )
      .sort((a, b) => a.sort_order - b.sort_order);
  }

  async upsertSectionSkeletons(rows: Parameters<LifePortraitRepositoryAdapter['upsertSectionSkeletons']>[0]) {
    const inserted: LifePortraitSectionRow[] = [];
    const now = new Date().toISOString();
    for (const r of rows) {
      const existing = Array.from(this.sections.values()).find(
        (s) =>
          s.edition_id === r.edition_id &&
          s.domain_key === r.domain_key &&
          s.topic_slug === r.topic_slug
      );
      if (existing) {
        inserted.push(existing);
        continue;
      }
      const created: LifePortraitSectionRow = {
        id: `sec_${this.seq++}`,
        edition_id: r.edition_id,
        user_id: r.user_id,
        profile_id: r.profile_id,
        domain_key: r.domain_key,
        topic_slug: r.topic_slug,
        section_kind: r.section_kind,
        title: r.title,
        prominence_rank: r.prominence_rank,
        subtitle: r.subtitle,
        summary_hook: r.summary_hook,
        body_markdown: '',
        support_points_json: [],
        constraint_points_json: [],
        technical_notes_json: r.technical_notes_json,
        cited_fact_refs_json: r.cited_fact_refs_json,
        verification_status: 'verified_deterministic',
        generation_status: 'pending',
        model_used: null,
        sort_order: r.sort_order,
        created_at: now,
        updated_at: now,
      };
      this.sections.set(created.id, created);
      inserted.push(created);
    }
    return inserted;
  }

  async updateSectionRow(
    sectionId: string,
    patch: Parameters<LifePortraitRepositoryAdapter['updateSectionRow']>[1]
  ) {
    const sec = this.sections.get(sectionId);
    if (!sec) return;
    Object.assign(sec, patch, { updated_at: new Date().toISOString() });
  }

  async resetFailedSectionsToPending(editionId: string, domainKey: LifePortraitDomainKey) {
    let count = 0;
    for (const sec of this.sections.values()) {
      if (
        sec.edition_id === editionId &&
        sec.domain_key === domainKey &&
        sec.generation_status === 'failed'
      ) {
        sec.generation_status = 'pending';
        count++;
      }
    }
    return count;
  }

  async listUnlocksByProfile(profileId: string) {
    return Array.from(this.unlocks.values()).filter((u) => u.profile_id === profileId);
  }

  async getUnlockByProfileDomain(profileId: string, domainKey: LifePortraitDomainKey) {
    for (const u of this.unlocks.values()) {
      if (u.profile_id === profileId && u.domain_key === domainKey) return u;
    }
    return null;
  }

  async createOrReactivateUnlock(input: {
    user_id: string;
    profile_id: string;
    domain_key: LifePortraitDomainKey;
    unlock_source: 'complimentary_life' | 'credits' | 'admin_grant';
    credits_charged: number;
    edition_id: string;
  }) {
    if (input.unlock_source === 'complimentary_life') {
      const existingComp = await this.getComplimentaryLifeUnlockForUser(input.user_id);
      if (existingComp && existingComp.profile_id !== input.profile_id) {
        throw new LifePortraitRepoConflictError(
          'Complimentary Life already claimed',
          'COMPLIMENTARY_ALREADY_USED'
        );
      }
    }
    const existing = await this.getUnlockByProfileDomain(input.profile_id, input.domain_key);
    if (existing) {
      if (!existing.refunded_at) return existing;
      existing.unlock_source = input.unlock_source;
      existing.credits_charged = input.credits_charged;
      existing.edition_id = input.edition_id;
      existing.refunded_at = null;
      existing.refund_reference_id = null;
      existing.unlocked_at = new Date().toISOString();
      return existing;
    }
    const row: LifePortraitUnlockRow = {
      id: `unl_${this.seq++}`,
      user_id: input.user_id,
      profile_id: input.profile_id,
      domain_key: input.domain_key,
      unlock_source: input.unlock_source,
      credits_charged: input.credits_charged,
      edition_id: input.edition_id,
      refunded_at: null,
      refund_reference_id: null,
      unlocked_at: new Date().toISOString(),
    };
    this.unlocks.set(row.id, row);
    return row;
  }

  async markUnlockRefunded(unlockId: string, refundReferenceId: string) {
    const u = this.unlocks.get(unlockId);
    if (!u || u.refunded_at) return false;
    u.refunded_at = new Date().toISOString();
    u.refund_reference_id = refundReferenceId;
    return true;
  }

  async deductCredits({
    userId,
    amount,
    referenceId,
    description,
  }: {
    userId: string;
    amount: number;
    referenceId: string;
    description: string;
  }) {
    const curr = this.balances.get(userId) ?? 0;
    if (curr < amount) throw new Error('Insufficient credits');
    const next = curr - amount;
    this.balances.set(userId, next);
    this.creditLedger.push({
      userId,
      delta: -amount,
      txType: 'life_portrait_unlock',
      referenceId,
      description,
    });
    return next;
  }

  async grantCredits({
    userId,
    amount,
    txType,
    referenceId,
    description,
  }: {
    userId: string;
    amount: number;
    txType: 'refund' | 'admin_adjustment';
    referenceId: string;
    description: string;
  }) {
    const curr = this.balances.get(userId) ?? 0;
    const next = curr + amount;
    this.balances.set(userId, next);
    this.creditLedger.push({ userId, delta: amount, txType, referenceId, description });
    return next;
  }
}

async function run() {
  console.log('1. Checking Worker-safe zero node:* imports...');
  for (const rel of [
    'server/services/lifePortrait/discoveryBlueprint.ts',
    'server/services/lifePortrait/evidenceAssembler.ts',
    'server/services/lifePortrait/editorialGenerator.ts',
  ]) {
    const src = fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');
    assert.equal(
      /['"]node:/.test(src),
      false,
      `Worker-safe module ${rel} must not contain node:* imports`
    );
  }

  const chart = loadChris4Fixture();
  const layerA = buildNatalTruthDossierLayerA(chart);

  console.log('2. Verifying Gate-1 fact_index, D1 placement, and anti-fabrication checks...');
  const gate1Bad = verifyLifePortraitSectionGate1(
    {
      openingDropCapLead:
        'There is a 78% chance of promotion with an overall chart score of 88/100. Mars is in Aries in House 12.',
      bodySections: [{ heading: 'Test', paragraphs: ['Mars in Aries stands out.'] }],
      supportPoints: ['Good D9'],
      constraintPoints: ['Friction in 12th'],
      practicalSynthesis: 'Stay steady.',
      citedFactRefs: ['fact:planet:mars', 'fact:fabricated:xyz'],
    },
    { summaryHook: 'Fallback', factRefs: ['fact:planet:mars'] },
    layerA
  );
  assert.equal(gate1Bad.passed, false, 'D1 sign mismatch (Mars in Aries vs Libra) must fail Gate-1');
  assert.ok(gate1Bad.rejectedFactRefs.includes('fact:fabricated:xyz'));
  assert.ok(!gate1Bad.sanitized.openingDropCapLead.includes('78% chance'));
  assert.ok(!gate1Bad.sanitized.openingDropCapLead.includes('88/100'));

  const gate1Good = verifyLifePortraitSectionGate1(
    {
      openingDropCapLead:
        'Scorpio rises while Mars sits in Libra in House 12 and rises to exalted Capricorn in Navamsa (D9).',
      bodySections: [
        {
          heading: 'Rashi & Navamsa Synthesis',
          paragraphs: [
            'In Rashi, Mars in Libra operates behind the scenes, while in D9 Mars in Capricorn gains remarkable authority.',
          ],
          pullQuote: 'Quiet mastery compounds over decades.',
        },
      ],
      supportPoints: ['D9 Mars exaltation in Capricorn'],
      constraintPoints: ['Guard against 12th-house energy leakage'],
      practicalSynthesis: 'Protect focused uninterrupted work blocks.',
      citedFactRefs: ['fact:planet:mars', 'fact:ascendant'],
    },
    { summaryHook: 'Fallback', factRefs: ['fact:planet:mars'] },
    layerA
  );
  assert.equal(gate1Good.passed, true, 'Accurate D1 placement + D9 contrast must pass Gate-1');

  console.log('3. Testing Evidence Assembler & Optional Natal Digest Adapter (no arbitrary limits)...');
  const evidenceBundle = await assembleLifePortraitChartEvidence({
    profileId: 'prof-a',
    profileLabel: 'Chris 4',
    chart,
    optionalDigest: {
      archetypeSummary: 'Quiet strategic specialist with Vargottama Moon balance',
      domainHighlights: { life: ['Lagnesh Mars H12 -> D9 Exalted'] },
    },
  });
  assert.ok(evidenceBundle.triggeredLaws.length >= 3, 'Should trigger multiple formula cartridges');
  const packet = buildSectionEvidencePacket(
    evidenceBundle,
    'life',
    {
      id: 'life-overview',
      domainKey: 'life',
      sectionKind: 'overview',
      title: "Life's Purpose",
      subtitle: 'Overview',
      prominenceRank: 1,
      kickerLabel: 'Chapter I',
      astrologicalSignature: 'Scorpio Lagna',
      summaryHook: 'Overview hook',
      planetAnchor: 'Sun',
      illustrationKey: 'domain-life',
      isUnlocked: true,
      hasArticle: false,
      readMinutesEstimate: 7,
      factRefs: ['fact:ascendant'],
    }
  );
  assert.equal(
    packet.wholeChartPlanets.find((p) => p.planet === 'Rahu')?.shadbalaVirupas,
    null,
    'Rahu must keep null Shadbala'
  );
  assert.equal(
    packet.wholeChartPlanets.find((p) => p.planet === 'Ketu')?.ashtakavargaBindusTotal,
    null,
    'Ketu must keep null Ashtakavarga'
  );
  assert.ok(packet.optionalDigestHighlights.length >= 2);

  console.log('4. Setting up InMemoryRepo for Entitlements, Complimentary Life, Refunds & Retry...');
  const repo = new InMemoryLifePortraitRepo();
  const userId = 'user-1';
  repo.balances.set(userId, 1000);
  repo.seedProfile({
    id: 'prof-a',
    user_id: userId,
    name: 'Chris 4 Primary',
    short_name: 'Chris',
    is_default: true,
    birth_date: '1988-11-12',
    birth_time: '07:45:00',
    birth_city: 'Chennai',
    birth_state: 'TN',
    birth_country: 'India',
    latitude: 13.0827,
    longitude: 80.2707,
    timezone_offset: 5.5,
    is_activated: true,
    updated_at: '2026-12-15T00:00:00Z',
    analytical_updated_at: '2026-12-15T00:00:00Z',
    chart_json: chart,
    canonical_layer_a_json: null,
  });
  repo.seedProfile({
    id: 'prof-b',
    user_id: userId,
    name: 'Secondary Profile',
    short_name: 'Second',
    is_default: false,
    birth_date: '1991-04-20',
    birth_time: '14:20:00',
    birth_city: 'Bengaluru',
    birth_state: 'KA',
    birth_country: 'India',
    latitude: 12.9716,
    longitude: 77.5946,
    timezone_offset: 5.5,
    is_activated: true,
    updated_at: '2026-12-15T00:00:00Z',
    analytical_updated_at: '2026-12-15T00:00:00Z',
    chart_json: chart,
    canonical_layer_a_json: null,
  });

  // Ownership check: wrong user must fail 403
  await assert.rejects(
    () =>
      getLifePortraitProfileView({
        repo,
        profileId: 'prof-a',
        actorUserId: 'intruder-user',
        actorIsAdmin: false,
      }),
    (err: unknown) => err instanceof LifePortraitHttpError && err.status === 403
  );

  // Privacy check & initial blueprint view
  const initialViewA = await getLifePortraitProfileView({
    repo,
    profileId: 'prof-a',
    actorUserId: userId,
    actorIsAdmin: false,
  });
  const serializedInitial = JSON.stringify(initialViewA);
  assert.ok(!serializedInitial.includes('1988-11-12'), 'Birth date must never leak to client');
  assert.ok(!serializedInitial.includes('07:45:00'), 'Birth time must never leak to client');
  assert.ok(!serializedInitial.includes('80.2707'), 'Longitude must never leak to client');
  assert.equal(initialViewA.domainStates.life.complimentaryEligible, true);
  assert.equal(initialViewA.domainStates.life.creditCost, 0);

  // Mock LLM returning valid grounded JSON
  const pendingTasks: Array<() => Promise<void>> = [];
  const goodLlm: CompleteLlmFn = async () => ({
    text: JSON.stringify({
      openingDropCapLead:
        'Scorpio rises in Anuradha while Mars sits in Libra in House 12, rising to exalted Capricorn in Navamsa.',
      bodySections: [
        {
          heading: 'Quiet Strategic Authority',
          paragraphs: [
            'Mars in House 12 Libra focuses strategic preparation behind the scenes while Moon in Taurus stabilizes emotional judgment.',
          ],
          pullQuote: 'Depth precedes visibility.',
        },
      ],
      supportPoints: ['Exalted Moon in Taurus provides calm continuity.'],
      constraintPoints: ['Guard against scattered twelfth-house commitments.'],
      practicalSynthesis: 'Protect uninterrupted deep work blocks.',
      citedFactRefs: ['fact:ascendant', 'fact:planet:mars'],
    }),
    modelUsed: 'mock/test-model',
  });

  // Unlock Profile A Life -> Complimentary (0 credits charged)
  const unlockA = await unlockDomainAndStartGeneration({
    repo,
    profileId: 'prof-a',
    domainKey: 'life',
    actorUserId: userId,
    actorIsAdmin: false,
    deps: {
      isAiConfigured: async () => true,
      completeLlm: goodLlm,
      modelResolver: async () => 'mock/test-model',
      scheduleTask: (t) => pendingTasks.push(t),
    },
  });
  assert.equal(unlockA.unlockSource, 'complimentary_life');
  assert.equal(unlockA.creditsCharged, 0);
  assert.equal(await repo.getUserCreditsBalance(userId), 1000);
  while (pendingTasks.length) {
    await pendingTasks.shift()!();
  }

  // Verify Explore Mode and Report Mode read identical persisted rows
  const afterViewA = await getLifePortraitProfileView({
    repo,
    profileId: 'prof-a',
    actorUserId: userId,
    actorIsAdmin: false,
  });
  assert.equal(afterViewA.domainStates.life.generationStatus, 'complete');
  const lifeBookIds = afterViewA.bookOrder.find((b) => b.domainKey === 'life')?.sectionIds ?? [];
  assert.ok(lifeBookIds.length >= 6, 'Should generate all mapped sections with no arbitrary cap');
  for (const secId of lifeBookIds) {
    assert.ok(
      afterViewA.articlesById[secId],
      `Book section ${secId} must exist in articlesById shared by Explore & Report mode`
    );
  }

  // Profile B Life must NOT be complimentary (charges 400 credits)
  const viewB = await getLifePortraitProfileView({
    repo,
    profileId: 'prof-b',
    actorUserId: userId,
    actorIsAdmin: false,
  });
  assert.equal(viewB.domainStates.life.complimentaryEligible, false);
  assert.equal(viewB.domainStates.life.creditCost, 400);

  console.log('5. Verifying atomic failure refund + single-execution idempotency...');
  const failingLlm: CompleteLlmFn = async () => {
    throw new Error('Simulated OpenRouter outage');
  };
  const unlockBFail = await unlockDomainAndStartGeneration({
    repo,
    profileId: 'prof-b',
    domainKey: 'life',
    actorUserId: userId,
    actorIsAdmin: false,
    deps: {
      isAiConfigured: async () => true,
      completeLlm: failingLlm,
      modelResolver: async () => 'mock/test-model',
      scheduleTask: (t) => pendingTasks.push(t),
    },
  });
  assert.equal(unlockBFail.unlockSource, 'credits');
  assert.equal(unlockBFail.creditsCharged, 400);
  assert.equal(await repo.getUserCreditsBalance(userId), 600);

  // Run failing generation -> must automatically refund 400 credits back to 1000
  while (pendingTasks.length) {
    await pendingTasks.shift()!();
  }
  assert.equal(
    await repo.getUserCreditsBalance(userId),
    1000,
    'Failed unlock with 0 completed sections must automatically refund all charged credits'
  );
  const unlockRowB = await repo.getUnlockByProfileDomain('prof-b', 'life');
  assert.ok(unlockRowB?.refunded_at, 'Unlock row must record refunded_at');

  // Second call to issueIdempotentRefund must do NOTHING (no double refund)
  const dupRefund = await issueIdempotentRefund({
    repo,
    unlock: unlockRowB!,
    reason: 'Duplicate trigger test',
  });
  assert.equal(dupRefund.refunded, false);
  assert.equal(dupRefund.creditsGranted, 0);
  assert.equal(await repo.getUserCreditsBalance(userId), 1000);

  console.log('6. Verifying partial failure & zero-charge retry...');
  let callIdx = 0;
  const partialLlm: CompleteLlmFn = async (req) => {
    callIdx++;
    if (callIdx >= 3 && callIdx <= 5) {
      throw new Error('Transient rate limit on batch 2');
    }
    return goodLlm(req);
  };
  const unlockWealth = await unlockDomainAndStartGeneration({
    repo,
    profileId: 'prof-a',
    domainKey: 'wealth',
    actorUserId: userId,
    actorIsAdmin: false,
    deps: {
      isAiConfigured: async () => true,
      completeLlm: partialLlm,
      modelResolver: async () => 'mock/test-model',
      scheduleTask: (t) => pendingTasks.push(t),
    },
  });
  assert.equal(unlockWealth.creditsCharged, 500);
  assert.equal(await repo.getUserCreditsBalance(userId), 500);
  while (pendingTasks.length) {
    await pendingTasks.shift()!();
  }

  const partialView = await getLifePortraitProfileView({
    repo,
    profileId: 'prof-a',
    actorUserId: userId,
    actorIsAdmin: false,
  });
  assert.equal(partialView.domainStates.wealth.generationStatus, 'partial');
  assert.ok(partialView.domainStates.wealth.failedSections > 0);
  // Balance stays 500 (no refund on partial since completed sections > 0)
  assert.equal(await repo.getUserCreditsBalance(userId), 500);

  const ledgerCountBeforeRetry = repo.creditLedger.length;
  const retryRes = await retryDomainGeneration({
    repo,
    profileId: 'prof-a',
    domainKey: 'wealth',
    actorUserId: userId,
    actorIsAdmin: false,
    deps: {
      completeLlm: goodLlm,
      modelResolver: async () => 'mock/test-model',
      scheduleTask: (t) => pendingTasks.push(t),
    },
  });
  assert.ok(retryRes.queuedSections > 0);
  while (pendingTasks.length) {
    await pendingTasks.shift()!();
  }
  assert.equal(
    repo.creditLedger.length,
    ledgerCountBeforeRetry,
    'Retry must NOT deduct any credits'
  );
  const completedAfterRetry = await getLifePortraitProfileView({
    repo,
    profileId: 'prof-a',
    actorUserId: userId,
    actorIsAdmin: false,
  });
  assert.equal(completedAfterRetry.domainStates.wealth.generationStatus, 'complete');

  console.log('7. Verifying birth_input_revision staleness detection vs non-birth metadata...');
  const profA = repo.profiles.get('prof-a')!;
  profA.short_name = 'Christopher Renamed';
  profA.updated_at = '2026-12-16T01:00:00Z';
  const nonBirthView = await getLifePortraitProfileView({
    repo,
    profileId: 'prof-a',
    actorUserId: userId,
    actorIsAdmin: false,
  });
  assert.equal(nonBirthView.isStale, false, 'Renaming short_name must NOT mark edition stale');

  // Now change actual birth time
  profA.birth_time = '09:30:00';
  const birthChangedView = await getLifePortraitProfileView({
    repo,
    profileId: 'prof-a',
    actorUserId: userId,
    actorIsAdmin: false,
  });
  assert.equal(birthChangedView.isStale, true, 'Changing birth_time MUST mark edition stale');

  // Refresh blueprint without charging extra credits
  const refreshed = await refreshProfileBlueprint({
    repo,
    profileId: 'prof-a',
    actorUserId: userId,
    actorIsAdmin: false,
    deps: {
      completeLlm: goodLlm,
      modelResolver: async () => 'mock/test-model',
      scheduleTask: (t) => pendingTasks.push(t),
    },
  });
  while (pendingTasks.length) {
    await pendingTasks.shift()!();
  }
  assert.equal(refreshed.isStale, false);
  assert.equal(await repo.getUserCreditsBalance(userId), 500);

  console.log('ALL PHASE 2 OFFLINE VERIFICATIONS PASSED (0 live DB / 0 OpenRouter calls).');
}

run().catch((err) => {
  console.error('Verification failed:', err);
  process.exit(1);
});
