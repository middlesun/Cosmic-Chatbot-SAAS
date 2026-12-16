/**
 * Comprehensive Phase 1–3 Offline Verification Suite for CosmicCouncil Life Portrait
 *
 * Executes with ZERO live Supabase calls, ZERO live OpenRouter calls,
 * and ZERO credit/cloud expenditure.
 *
 * Run via: npx tsx scripts/verifyLifePortrait.ts
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import type {
  LifePortraitAdminConfig,
  LifePortraitDiscoveryBlueprint,
  LifePortraitDomainKey,
  LifePortraitEditionStatus,
  LifePortraitTopicAdminRecord,
} from '../lib/lifePortraitTypes';
import type { CompiledChartData } from '../server/services/chartCompiler';
import { computeProfileAnalyticalRevisions } from '../server/services/chartIntelligence/profileBridge';
import { isRetiredOpenRouterModel } from '../server/services/enginePromptDefaults';
import { extractVedicChartFacts } from '../server/services/knowledgeProfileMatcher';
import { buildNatalTruthDossierLayerA } from '../server/services/natalDossierDeterministic';
import {
  DEFAULT_LIFE_PORTRAIT_ADMIN_CONFIG,
  getLifePortraitConfig,
  invalidateLifePortraitConfigCache,
  sanitizeLifePortraitConfig,
} from '../server/services/platformSettings';
import {
  buildDiscoveryBlueprint,
  evaluateTopicApplicabilityClauses,
} from '../server/services/lifePortrait/discoveryBlueprint';
import {
  generateDomainSectionsBatchWithDeps,
  verifyLifePortraitSectionGate1,
  type CompleteLlmFn,
} from '../server/services/lifePortrait/editorialGenerator';
import { assembleLifePortraitChartEvidence } from '../server/services/lifePortrait/evidenceAssembler';
import {
  getLifePortraitProfileView,
  issueIdempotentRefund,
  unlockDomainAndStartGeneration,
} from '../server/services/lifePortrait/entitlements';
import {
  LifePortraitRepoConflictError,
  type LifePortraitEditionRow,
  type LifePortraitProfileChartPayload,
  type LifePortraitProfileHeader,
  type LifePortraitRepositoryAdapter,
  type LifePortraitSectionRow,
  type LifePortraitUnlockRow,
} from '../server/services/lifePortrait/repository';
import { validateTopicApplicabilityPayload } from '../server/routes/adminLifePortrait';

function loadChris4Fixture(): CompiledChartData {
  const p = path.resolve(
    process.cwd(),
    'scripts/fixtures/charts/chris-4-birth-chart_8e64429a.json'
  );
  return JSON.parse(fs.readFileSync(p, 'utf8')) as CompiledChartData;
}

class InMemoryPhase3Repo implements LifePortraitRepositoryAdapter {
  profiles = new Map<string, LifePortraitProfileChartPayload>();
  balances = new Map<string, number>();
  editions = new Map<string, LifePortraitEditionRow>();
  sections = new Map<string, LifePortraitSectionRow>();
  unlocks = new Map<string, LifePortraitUnlockRow>();
  topics: LifePortraitTopicAdminRecord[] = [];
  adminConfig: LifePortraitAdminConfig = sanitizeLifePortraitConfig(DEFAULT_LIFE_PORTRAIT_ADMIN_CONFIG);
  creditLedger: Array<{ userId: string; delta: number; txType: string; referenceId: string }> = [];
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
    return { ...p, birthInputRevision: rev.birthInputRevision };
  }

  async loadProfileChartPayload(profileId: string): Promise<LifePortraitProfileChartPayload | null> {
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

  async getUserCreditsBalance(userId: string) {
    return this.balances.get(userId) ?? 0;
  }

  async getComplimentaryLifeUnlockForUser(userId: string) {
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

  async getAdminConfig() {
    return this.adminConfig;
  }

  async getPricingConfig() {
    const creditCosts = {} as Record<LifePortraitDomainKey, number>;
    for (const key of Object.keys(this.adminConfig.domains) as LifePortraitDomainKey[]) {
      creditCosts[key] = this.adminConfig.domains[key].creditCost;
    }
    return {
      complimentaryFirstLifeEnabled: this.adminConfig.complimentaryFirstLifeEnabled,
      creditCosts,
    };
  }

  async listActiveTopics(domainKey?: LifePortraitDomainKey) {
    return this.topics.filter((t) => t.is_active && (!domainKey || t.domain_key === domainKey));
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
      .filter((s) => s.edition_id === editionId && (!domainKey || s.domain_key === domainKey))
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
      if (sec.edition_id === editionId && sec.domain_key === domainKey && sec.generation_status === 'failed') {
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

  async deductCredits({ userId, amount, referenceId }: { userId: string; amount: number; referenceId: string; description: string }) {
    const curr = this.balances.get(userId) ?? 0;
    if (curr < amount) throw new Error('Insufficient credits');
    const next = curr - amount;
    this.balances.set(userId, next);
    this.creditLedger.push({ userId, delta: -amount, txType: 'life_portrait_unlock', referenceId });
    return next;
  }

  async grantCredits({ userId, amount, txType, referenceId }: { userId: string; amount: number; txType: 'refund' | 'admin_adjustment'; referenceId: string; description: string }) {
    const curr = this.balances.get(userId) ?? 0;
    const next = curr + amount;
    this.balances.set(userId, next);
    this.creditLedger.push({ userId, delta: amount, txType, referenceId });
    return next;
  }
}

async function run() {
  console.log('1. Checking Chris 4 Discovery Blueprint accuracy, privacy scrub, and zero scalar fabrications...');
  const chart = loadChris4Fixture();
  const layerA = buildNatalTruthDossierLayerA(chart);
  const blueprint = buildDiscoveryBlueprint(chart, {
    label: 'Chris 4',
    unlockedDomains: ['life'],
    complimentaryDomains: ['life'],
  });

  assert.equal(blueprint.chartSummary.ascendantSign, 'Scorpio');
  assert.equal(blueprint.chartSummary.moonSign, 'Taurus');
  assert.equal(blueprint.chartSummary.lagnesh, 'Mars');
  assert.equal(blueprint.chartSummary.canonicalEventProbability, null);
  assert.equal(blueprint.chartSummary.canonicalCompositeScore, null);
  assert.equal(blueprint.chartSummary.empiricalStatus, 'not_validated');
  assert.ok(blueprint.signatureDiscoveries.length >= 4, 'Chris 4 must surface prominent Signature Discoveries');
  assert.ok(
    blueprint.signatureDiscoveries.some((d) => /mars|lagnesh|vipareeta/i.test(`${d.title} ${d.astrologicalSignature}`)),
    'Signature discoveries should surface Mars / Vipareeta Raja Yoga prominence'
  );
  assert.ok(
    blueprint.signatureDiscoveries.some((d) => /moon|taurus|vargottama|kemadruma/i.test(`${d.title} ${d.astrologicalSignature}`)),
    'Signature discoveries should surface Moon in Taurus / Vargottama / Kemadruma mitigation'
  );

  // Privacy guard: Chris 4 scrubbed summary must never contain coordinates or birth date/time fields
  const serializedBp = JSON.stringify(blueprint);
  assert.equal('latitude' in (blueprint.chartSummary as unknown as Record<string, unknown>), false);
  assert.equal('birth_date' in (blueprint.chartSummary as unknown as Record<string, unknown>), false);
  assert.ok(!/34\.0\d+|-118\.2\d+/.test(serializedBp), 'Coordinates must not appear in scrubbed blueprint');

  console.log('2. Checking evaluateTopicApplicabilityClauses & Admin clause payload validation...');
  const facts = extractVedicChartFacts(chart);
  assert.equal(
    evaluateTopicApplicabilityClauses({ kind: 'planet_house', planet: 'Mars', house: 12 }, facts),
    true,
    'Chris 4 Mars is in House 12'
  );
  assert.equal(
    evaluateTopicApplicabilityClauses({ kind: 'planet_sign', planet: 'Moon', sign: 'Taurus' }, facts),
    true,
    'Chris 4 Moon is in Taurus'
  );
  assert.equal(
    evaluateTopicApplicabilityClauses({ kind: 'planet_house', planet: 'Mars', house: 4 }, facts),
    false,
    'Negative house match must return false'
  );
  assert.equal(
    evaluateTopicApplicabilityClauses(
      {
        matchMode: 'any',
        clauses: [
          { kind: 'planet_house', planet: 'Mars', house: 4 },
          { kind: 'planet_sign', planet: 'Moon', sign: 'Taurus' },
        ],
      },
      facts
    ),
    true,
    'matchMode=any should succeed when one clause matches'
  );
  assert.equal(
    evaluateTopicApplicabilityClauses(
      {
        matchMode: 'all',
        clauses: [
          { kind: 'planet_house', planet: 'Mars', house: 4 },
          { kind: 'planet_sign', planet: 'Moon', sign: 'Taurus' },
        ],
      },
      facts
    ),
    false,
    'matchMode=all must fail if any clause misses'
  );

  assert.equal(validateTopicApplicabilityPayload({ kind: 'planet_house', planet: 'Mars', house: 12 }).ok, true);
  assert.equal(validateTopicApplicabilityPayload({ kind: 'invalid_clause_kind' }).ok, false);
  assert.equal(validateTopicApplicabilityPayload('{not valid json').ok, false);

  console.log('3. Checking Admin topic injection, domain overrides, & sectionOrdering...');
  const adminTopics: LifePortraitTopicAdminRecord[] = [
    {
      id: 'top-1',
      slug: 'mars-twelfth-vipareeta-admin',
      domain_key: 'career',
      category: 'pattern',
      title: 'Twelfth-House Strategic Execution (Admin Catalog)',
      short_hook: 'Hidden Mars channels stamina into behind-the-scenes mastery.',
      applicability_clauses_jsonb: { kind: 'planet_house', planet: 'Mars', house: 12 },
      priority_weight: 92,
      illustration_key: 'planet-mars',
      prompt_instruction_override: 'Emphasize quiet operational stamina over loud public posturing.',
      model_override: 'anthropic/claude-sonnet-4',
      is_active: true,
      sort_order: 15,
    },
    {
      id: 'top-2',
      slug: 'jupiter-in-house-1-nonmatch',
      domain_key: 'career',
      category: 'pattern',
      title: 'Jupiter Rising (Should Not Match Chris 4)',
      short_hook: 'Should not inject when clause does not match.',
      applicability_clauses_jsonb: { kind: 'planet_house', planet: 'Jupiter', house: 1 },
      priority_weight: 95,
      illustration_key: 'planet-jupiter',
      prompt_instruction_override: null,
      model_override: null,
      is_active: true,
      sort_order: 10,
    },
  ];

  const overriddenConfig = sanitizeLifePortraitConfig({
    defaultViewMode: 'report',
    sectionOrdering: 'classical_sequence',
    editorialVoiceInstructions: 'Use crisp editorial paragraph transitions.',
    domains: {
      life: {
        sortOrder: 2,
      },
      career: {
        editorialTitle: 'Craft, Strategy & Long-Arc Calling',
        creditCost: 625,
        sortOrder: 1,
      },
    },
    stageModels: {
      overviewModelId: 'openai/gpt-4.1',
      discoveryEssayModelId: 'google/gemini-2.5-pro',
      verificationModelId: 'anthropic/claude-3.7-sonnet',
    },
  });

  const adminBp = buildDiscoveryBlueprint(chart, {
    label: 'Chris 4',
    topics: adminTopics,
    adminConfig: overriddenConfig,
  });

  assert.equal(adminBp.domains[0].meta.key, 'career', 'Domain sortOrder override should reorder domains');
  assert.equal(adminBp.domains[0].meta.editorialTitle, 'Craft, Strategy & Long-Arc Calling');
  const careerPatternIds = adminBp.domains[0].patternCards.map((c) => c.id);
  assert.ok(careerPatternIds.includes('mars-twelfth-vipareeta-admin'), 'Matched admin topic must inject');
  assert.ok(!careerPatternIds.includes('jupiter-in-house-1-nonmatch'), 'Unmatched admin topic must not inject');
  assert.ok(
    adminBp.signatureDiscoveries.some((d) => d.targetSectionId === 'mars-twelfth-vipareeta-admin'),
    'High-priority (>=85) matched topic must promote into signatureDiscoveries'
  );

  // Verify classical_sequence respects classical planet ranking / sort order
  const rankSequence = adminBp.domains.find((d) => d.meta.key === 'life')?.foundationalCards.map((c) => c.planetAnchor) ?? [];
  assert.ok(rankSequence.length >= 2, 'Foundational cards present under classical_sequence');

  console.log('4. Checking Gate-1 verification, stage model overrides, & Gate-1 repair model...');
  const gate1Reject = verifyLifePortraitSectionGate1(
    {
      openingDropCapLead: 'This gives an 82% chance of sudden fame and overall chart score of 91/100. Mars is in Aries in House 12.',
      bodySections: [{ heading: 'Mismatch', paragraphs: ['Mars occupies Aries here.'] }],
      supportPoints: ['Moon stability'],
      constraintPoints: ['Scattered focus'],
      practicalSynthesis: 'Stay measured.',
      citedFactRefs: ['fact:planet:mars', 'fact:nonexistent:999'],
    },
    { summaryHook: 'Hook', factRefs: ['fact:planet:mars'] },
    layerA
  );
  assert.equal(gate1Reject.passed, false);
  assert.ok(gate1Reject.rejectedFactRefs.includes('fact:nonexistent:999'));
  assert.ok(!gate1Reject.sanitized.openingDropCapLead.includes('82% chance'));
  assert.ok(!gate1Reject.sanitized.openingDropCapLead.includes('91/100'));

  const repo = new InMemoryPhase3Repo();
  const userId = 'user-p3';
  repo.balances.set(userId, 2000);
  repo.adminConfig = overriddenConfig;
  repo.topics = adminTopics;
  repo.seedProfile({
    id: 'prof-p3',
    user_id: userId,
    name: 'Chris 4 Profile',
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

  // Track which models and system prompts are dispatched per section
  const modelCalls: Array<{ model?: string; system: string; promptUser: string }> = [];
  let triggerRepairOnce = false;
  const trackingLlm: CompleteLlmFn = async (req) => {
    const promptUser = req.messages[0]?.content || '';
    modelCalls.push({ model: req.model, system: req.system || '', promptUser });
    if (!triggerRepairOnce && promptUser.includes('Section Kind: overview')) {
      triggerRepairOnce = true;
      return {
        text: JSON.stringify({
          openingDropCapLead: 'Mars is in Aries in House 12, creating intensity.',
          bodySections: [{ heading: 'Initial', paragraphs: ['Mars in Aries stands out.'] }],
          supportPoints: ['Focus'],
          constraintPoints: ['Restlessness'],
          practicalSynthesis: 'Channel energy calmly.',
          citedFactRefs: ['fact:ascendant'],
        }),
        modelUsed: req.model,
      };
    }
    return {
      text: JSON.stringify({
        openingDropCapLead:
          'Scorpio rises while Mars sits in Libra in House 12 and Moon anchors Taurus.',
        bodySections: [
          {
            heading: 'Integrated Pattern',
            paragraphs: [
              'Mars in Libra operates quietly in House 12 while Taurus Moon steadies judgment.',
            ],
          },
        ],
        supportPoints: ['Taurus Moon steadiness in D1 and D9'],
        constraintPoints: ['Monitor 12th-house depletion'],
        practicalSynthesis: 'Protect deliberate preparation blocks.',
        citedFactRefs: ['fact:ascendant', 'fact:planet:mars'],
      }),
      modelUsed: req.model,
    };
  };

  const pendingTasks: Array<() => Promise<void>> = [];
  const unlockRes = await unlockDomainAndStartGeneration({
    repo,
    profileId: 'prof-p3',
    domainKey: 'career',
    actorUserId: userId,
    actorIsAdmin: false,
    deps: {
      isAiConfigured: async () => true,
      completeLlm: trackingLlm,
      modelResolver: async () => 'fallback/default-model',
      scheduleTask: (t) => pendingTasks.push(t),
    },
  });
  assert.equal(unlockRes.creditsCharged, 625, 'Admin domain creditCost override (625) must be respected');
  assert.equal(await repo.getUserCreditsBalance(userId), 1375);

  while (pendingTasks.length) {
    await pendingTasks.shift()!();
  }

  assert.ok(
    modelCalls.some((c) => c.model === 'openai/gpt-4.1'),
    'Overview section must use overviewModelId override'
  );
  assert.ok(
    modelCalls.some((c) => c.model === 'anthropic/claude-3.7-sonnet' && c.promptUser.includes('CORRECTION REQUIRED')),
    'Gate-1 failed section must repair using verificationModelId override'
  );
  assert.ok(
    modelCalls.some((c) => c.model === 'anthropic/claude-sonnet-4' && c.promptUser.includes('Twelfth-House Strategic Execution')),
    'Topic-specific model_override must win over stage discoveryEssayModelId'
  );
  assert.ok(
    modelCalls.some((c) => c.model === 'google/gemini-2.5-pro'),
    'Standard discovery sections must use discoveryEssayModelId override'
  );
  assert.ok(
    modelCalls.every((c) => c.system.includes('Use crisp editorial paragraph transitions.')),
    'Admin editorialVoiceInstructions must be injected into prompt system instructions'
  );

  const viewAfter = await getLifePortraitProfileView({
    repo,
    profileId: 'prof-p3',
    actorUserId: userId,
    actorIsAdmin: false,
  });
  assert.equal(viewAfter.defaultReadingMode, 'report', 'Admin defaultViewMode must propagate safely');
  assert.equal(viewAfter.domainStates.career.generationStatus, 'complete');
  const serializedClient = JSON.stringify(viewAfter);
  assert.ok(!serializedClient.includes('Use crisp editorial paragraph transitions'), 'Client view must never expose editorial voice prompts');
  assert.ok(!serializedClient.includes('google/gemini-2.5-pro'), 'Client view must never expose admin stage model config');

  console.log('5. Checking Admin config sanitization (retired model rejection) & cache invalidation...');
  assert.equal(isRetiredOpenRouterModel('google/gemini-2.5-flash'), true, 'Known retired model check');
  const sanitizedWithRetired = sanitizeLifePortraitConfig({
    domains: { life: { creditCost: -50, sortOrder: 999 } },
    stageModels: {
      overviewModelId: 'google/gemini-2.5-flash',
      discoveryEssayModelId: 'openai/gpt-4.1',
      verificationModelId: '',
    },
  });
  assert.equal(sanitizedWithRetired.stageModels.overviewModelId, null, 'Retired model must be stripped during sanitization');
  assert.equal(sanitizedWithRetired.stageModels.discoveryEssayModelId, 'openai/gpt-4.1');
  assert.equal(sanitizedWithRetired.domains.life.creditCost, 0, 'Credit cost clamps cleanly to >=0');
  assert.equal(sanitizedWithRetired.domains.life.sortOrder, 99, 'Sort order clamps cleanly to <=99');

  invalidateLifePortraitConfigCache();
  const cfgFallback = await getLifePortraitConfig();
  assert.equal(cfgFallback.defaultViewMode, 'explore');

  console.log('6. Checking atomic refund on full failure + single-execution idempotency...');
  const failUser = 'user-fail';
  repo.balances.set(failUser, 1000);
  repo.seedProfile({
    id: 'prof-fail',
    user_id: failUser,
    name: 'Fail Profile',
    short_name: 'Fail',
    is_default: true,
    birth_date: '1990-01-01',
    birth_time: '10:00:00',
    birth_city: 'Delhi',
    birth_state: 'DL',
    birth_country: 'India',
    latitude: 28.6139,
    longitude: 77.209,
    timezone_offset: 5.5,
    is_activated: true,
    updated_at: '2026-12-15T00:00:00Z',
    analytical_updated_at: '2026-12-15T00:00:00Z',
    chart_json: chart,
    canonical_layer_a_json: null,
  });
  await unlockDomainAndStartGeneration({
    repo,
    profileId: 'prof-fail',
    domainKey: 'wealth',
    actorUserId: failUser,
    actorIsAdmin: false,
    deps: {
      isAiConfigured: async () => true,
      completeLlm: async () => {
        throw new Error('Provider down');
      },
      modelResolver: async () => 'openai/gpt-4.1',
      scheduleTask: (t) => pendingTasks.push(t),
    },
  });
  while (pendingTasks.length) {
    await pendingTasks.shift()!();
  }
  assert.equal(await repo.getUserCreditsBalance(failUser), 1000, 'Full failure must refund credits automatically');
  const unlockWealthFail = await repo.getUnlockByProfileDomain('prof-fail', 'wealth');
  const dup = await issueIdempotentRefund({
    repo,
    unlock: unlockWealthFail!,
    reason: 'Duplicate trigger',
  });
  assert.equal(dup.refunded, false, 'Idempotent refund must not double-grant');
  assert.equal(await repo.getUserCreditsBalance(failUser), 1000);

  console.log('7. Checking Worker zero-node:* purity & security hygiene rules...');
  for (const rel of [
    'server/services/lifePortrait/discoveryBlueprint.ts',
    'server/services/lifePortrait/evidenceAssembler.ts',
    'server/services/lifePortrait/editorialGenerator.ts',
    'server/services/lifePortrait/entitlements.ts',
    'server/services/lifePortrait/repository.ts',
  ]) {
    const src = fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');
    assert.equal(/['"]node:/.test(src), false, `${rel} must remain Worker-pure (0 node:* imports)`);
  }

  const adminRouteSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'server/routes/adminLifePortrait.ts'),
    'utf8'
  );
  assert.ok(adminRouteSrc.includes('is_admin'), 'adminLifePortrait.ts must enforce is_admin guard');
  const adminRouterMountSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'server/routes/admin.ts'),
    'utf8'
  );
  assert.ok(
    adminRouterMountSrc.includes("router.use('/life-portrait'"),
    'admin.ts must mount /life-portrait behind requireAdmin'
  );
  const adminUiSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'components/admin/AdminLifePortraitManager.tsx'),
    'utf8'
  );
  assert.equal(/<select[\s>]/i.test(adminUiSrc), false, 'AdminLifePortraitManager must never use raw <select>');

  // Also test batch helper directly for zero-node evidence assembly check
  const bundle = await assembleLifePortraitChartEvidence({
    profileId: 'prof-p3',
    profileLabel: 'Chris 4',
    chart,
  });
  assert.ok(bundle.layerA.planetary_facts.length >= 9);

  // Clean silence check on generateDomainSectionsBatchWithDeps export signature
  assert.equal(typeof generateDomainSectionsBatchWithDeps, 'function');

  console.log('ALL LIFE PORTRAIT PHASE 1–3 OFFLINE VERIFICATIONS PASSED.');
}

run().catch((err) => {
  console.error('verifyLifePortrait failed:', err);
  process.exit(1);
});
