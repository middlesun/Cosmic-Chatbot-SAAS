# Scripts Archive Volume S5 — Working Notes, Time Tracker & Life Portrait Feature Verification Suites

> **Volume ID:** `S5` | **Scripts:** `10` | **Non-Executable Reference Archive**  
> **Prepared:** `2026-12-26T16:02:00Z` (deterministic raw-byte consolidation; **zero summarisation or edits**)  
> **Fence:** ````ts` (selected deterministically so no embedded backtick conflicts occur)  
> **Freeze / Update Policy:** If a restored script is legitimately updated, update its block, checksum, bytes, line range, and `SCRIPTS_ARCHIVE_INDEX.md` together — verify round-trip equality and hand the updated `.ts` file to the founder for external archive sync.

## Table of Contents

| Anchor | Original Path | Tier | Exact Line Range | Bytes | Lines | EOL | SHA-256 (12) |
| :--- | :--- | :--- | :--- | ---: | ---: | :--- | :--- |
| `S5-01` | `scripts/verifyLifePortrait.ts` | `ON_DEMAND` | `33–820` | 29,668 | 784 | `LF` | `22246bd05369` |
| `S5-02` | `scripts/verifyLifePortraitPhase2.ts` | `ON_DEMAND` | `825–1632` | 26,477 | 804 | `LF` | `667a25ef4053` |
| `S5-03` | `scripts/verifyTimeTrackerPhase1.ts` | `ON_DEMAND` | `1637–1966` | 13,409 | 326 | `LF` | `dfa5e1120d82` |
| `S5-04` | `scripts/verifyTimeTrackerPhase2.ts` | `ON_DEMAND` | `1971–2681` | 27,559 | 707 | `LF` | `9da159b8cc3c` |
| `S5-05` | `scripts/verifyTimeTrackerPhase3.ts` | `ON_DEMAND` | `2686–3226` | 21,700 | 537 | `LF` | `faa3774299b6` |
| `S5-06` | `scripts/verifyWorkingNotesBulkIo.ts` | `ON_DEMAND` | `3231–4314` | 42,531 | 1,080 | `LF` | `341637422a2a` |
| `S5-07` | `scripts/verifyWorkingNotesExecutionDiagnostics.ts` | `ON_DEMAND` | `4319–4973` | 27,102 | 651 | `LF` | `ad45071416d2` |
| `S5-08` | `scripts/verifyWorkingNotesPhase1.ts` | `ON_DEMAND` | `4978–5396` | 17,950 | 415 | `LF` | `6a37981e9e3a` |
| `S5-09` | `scripts/verifyWorkingNotesPhase2.ts` | `ON_DEMAND` | `5401–6419` | 39,807 | 1,015 | `LF` | `bc336adc1c53` |
| `S5-10` | `scripts/verifyWorkingNotesPhase3.ts` | `ON_DEMAND` | `6424–7126` | 27,863 | 699 | `LF` | `d98957061fc3` |

## Targeted Retrieval
```bash
grep -n 'SCRIPT_SOURCE_' scripts/archive-volumes/VOL_S5_FEATURES_NOTES_TIMETRACKER_PORTRAIT.md
```

---

### [S5-01] `scripts/verifyLifePortrait.ts` (`ON_DEMAND`)
**Bytes:** `29,668` | **Lines:** `784` | **SHA-256:** `22246bd053693287a3fd1cda412a8f9a721a255831182a4f2e4e6b9bc370da81`

<!-- SCRIPT_SOURCE_START path="scripts/verifyLifePortrait.ts" anchor="S5-01" tier="ON_DEMAND" sha256="22246bd053693287a3fd1cda412a8f9a721a255831182a4f2e4e6b9bc370da81" bytes="29668" lines="784" line_endings="LF" trailing_newline="true" utf8_bom="false" fence="```" -->
```ts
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
```
<!-- SCRIPT_SOURCE_END path="scripts/verifyLifePortrait.ts" bytes="29668" -->

### [S5-02] `scripts/verifyLifePortraitPhase2.ts` (`ON_DEMAND`)
**Bytes:** `26,477` | **Lines:** `804` | **SHA-256:** `667a25ef4053fcd852396b92b21886366b76431d02b29a15abb4a941518a56e7`

<!-- SCRIPT_SOURCE_START path="scripts/verifyLifePortraitPhase2.ts" anchor="S5-02" tier="ON_DEMAND" sha256="667a25ef4053fcd852396b92b21886366b76431d02b29a15abb4a941518a56e7" bytes="26477" lines="804" line_endings="LF" trailing_newline="true" utf8_bom="false" fence="```" -->
```ts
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
```
<!-- SCRIPT_SOURCE_END path="scripts/verifyLifePortraitPhase2.ts" bytes="26477" -->

### [S5-03] `scripts/verifyTimeTrackerPhase1.ts` (`ON_DEMAND`)
**Bytes:** `13,409` | **Lines:** `326` | **SHA-256:** `dfa5e1120d82ffdd84cf677ac323a4983295b121f7ac0e29465058f5d81755fe`

<!-- SCRIPT_SOURCE_START path="scripts/verifyTimeTrackerPhase1.ts" anchor="S5-03" tier="ON_DEMAND" sha256="dfa5e1120d82ffdd84cf677ac323a4983295b121f7ac0e29465058f5d81755fe" bytes="13409" lines="326" line_endings="LF" trailing_newline="true" utf8_bom="false" fence="```" -->
```ts
/**
 * Time Tracker — Checkpoint 1 Offline Verification & Empirical Benchmark Suite
 *
 * Verifies:
 * 1. Zero `node:*` imports in `server/services/timeTracker/` & `lib/timeTrackerTypes.ts`.
 * 2. Chris 4 pre-sunrise Vedic Solar Day & Hora check (`1985-12-25 04:33:00 IST`, Bardhaman).
 * 3. Global latitudes (London, New York, Tromsø polar night & midnight sun) + IANA DST transitions.
 * 4. Empirical planetary longitude accuracy vs Chris 4 FreeAstroAPI V2 French Ephemeris reference.
 * 5. Real measured Wall ms & CPU ms (`performance.now()` + `process.cpuUsage()`) for:
 *    - Single-day 24h intraday calculation
 *    - 7d / 30d / 90d ephemeris horizon series
 *    - NatalTemporalCore extraction + incremental `runTemporalStageFromCore()` across 1d & 7d.
 *
 * ZERO paid API calls, ZERO LLM calls, ZERO database mutations.
 */

import fs from 'node:fs';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import {
  circularDeltaDeg,
  computeHorizonEphemerisSeries,
  computeIntradayDayBundle,
  computeSiderealPlanetsAtUtcMs,
  getExpectedHoraLord,
  localDateTimeToUtcMs,
  resolveIanaDateTimeParts,
} from '../server/services/timeTracker/intradayAstronomy';
import {
  extractNatalTemporalCore,
  runChartIntelligenceNatalPipeline,
  runTemporalStageFromCore,
} from '../server/services/chartIntelligence/pipelineRunner';
import type { SavedProfileBridgeInput } from '../server/services/chartIntelligence/profileBridge';

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) {
    throw new Error(`TIME TRACKER PHASE 1 ASSERTION FAILED: ${msg}`);
  }
}

function measurePerf<T>(fn: () => T): { result: T; wallMs: number; cpuMs: number } {
  const cpuBefore = process.cpuUsage();
  const t0 = performance.now();
  const result = fn();
  const t1 = performance.now();
  const cpuDiff = process.cpuUsage(cpuBefore);
  return {
    result,
    wallMs: Number((t1 - t0).toFixed(3)),
    cpuMs: Number(((cpuDiff.user + cpuDiff.system) / 1000).toFixed(3)),
  };
}

function scanForNodeBuiltins(targetPath: string): string[] {
  const full = path.resolve(process.cwd(), targetPath);
  const violations: string[] = [];
  const walk = (p: string) => {
    const stat = fs.statSync(p);
    if (stat.isDirectory()) {
      for (const entry of fs.readdirSync(p)) walk(path.join(p, entry));
    } else if (p.endsWith('.ts') || p.endsWith('.tsx')) {
      const text = fs.readFileSync(p, 'utf8');
      if (/\bfrom\s+['"]node:/.test(text) || /\brequire\(['"]node:/.test(text)) {
        violations.push(p);
      }
    }
  };
  walk(full);
  return violations;
}

async function run() {
  console.log('=== TIME TRACKER PHASE 1 VERIFICATION & BENCHMARKS ===\n');

  // 1. Web purity check
  const nodeViolations = [
    ...scanForNodeBuiltins('server/services/timeTracker'),
    ...scanForNodeBuiltins('lib/timeTrackerTypes.ts'),
  ];
  assert(nodeViolations.length === 0, `Found node:* imports: ${nodeViolations.join(', ')}`);
  console.log('[PASS] 1. Web-purity: 0 node:* imports in intradayAstronomy.ts & timeTrackerTypes.ts');

  // 2. Chris 4 pre-sunrise Vedic solar day + Hora verification
  // Birth: 1985-12-25 04:33:00 Asia/Kolkata, Bardhaman (23.25572N, 87.85691E)
  const chris4UtcMs = localDateTimeToUtcMs('1985-12-25', '04:33:00', 'Asia/Kolkata');
  const chris4UtcIso = new Date(chris4UtcMs).toISOString();
  assert(
    chris4UtcIso === '1985-12-24T23:03:00.000Z',
    `Expected 1985-12-24T23:03:00.000Z, got ${chris4UtcIso}`
  );

  const chris4IntradayPerf = measurePerf(() =>
    computeIntradayDayBundle({
      targetUtcIso: chris4UtcIso,
      latitude: 23.25572,
      longitude: 87.85691,
      ianaTimezone: 'Asia/Kolkata',
      locationLabel: 'Bardhaman, West Bengal, India',
    })
  );
  const chris4Bundle = chris4IntradayPerf.result;

  assert(chris4Bundle.vedicDay.isPreSunrise === true, 'Chris 4 birth must be flagged as pre-sunrise');
  assert(
    chris4Bundle.vedicDay.sanskritVara === 'Mangalavara',
    `Expected Mangalavara (Tuesday), got ${chris4Bundle.vedicDay.sanskritVara}`
  );
  assert(chris4Bundle.horas.length === 24, `Expected 24 Horas, got ${chris4Bundle.horas.length}`);
  assert(chris4Bundle.activeHora !== null, 'Active Hora must be resolved');

  const expectedHoraLord = getExpectedHoraLord(
    chris4Bundle.vedicDay.vedicWeekdayIndex,
    chris4Bundle.activeHora.horaIndex1To24
  );
  assert(
    chris4Bundle.activeHora.lord === expectedHoraLord,
    `Expected Hora lord ${expectedHoraLord}, got ${chris4Bundle.activeHora.lord}`
  );

  // Check sunrise for 1985-12-25 morning (nextSunrise of the Dec 24 Vedic day)
  const dec25Morning = computeIntradayDayBundle({
    targetUtcIso: new Date(localDateTimeToUtcMs('1985-12-25', '09:00:00', 'Asia/Kolkata')).toISOString(),
    latitude: 23.25572,
    longitude: 87.85691,
    ianaTimezone: 'Asia/Kolkata',
    locationLabel: 'Bardhaman, West Bengal, India',
  });
  console.log(
    `[PASS] 2. Chris 4 Pre-Sunrise Check: UTC=${chris4UtcIso} | Sunrise Dec25=${dec25Morning.solar.sunriseLocalTime} IST (ref ~06:17:18) | Vedic Day=${chris4Bundle.vedicDay.sanskritVara} (${chris4Bundle.vedicDay.dayRuler}) | Active Hora=#${chris4Bundle.activeHora.horaIndex1To24} (${chris4Bundle.activeHora.lord}) | Rahu Kaal=${chris4Bundle.kalas[0]?.startLocalTime}-${chris4Bundle.kalas[0]?.endLocalTime}`
  );

  // 3. Global latitudes & IANA DST checks
  const londonWinter = computeIntradayDayBundle({
    targetUtcIso: new Date(localDateTimeToUtcMs('2026-12-16', '12:00:00', 'Europe/London')).toISOString(),
    latitude: 51.5074,
    longitude: -0.1278,
    ianaTimezone: 'Europe/London',
    locationLabel: 'London, UK',
  });
  const londonSummer = computeIntradayDayBundle({
    targetUtcIso: new Date(localDateTimeToUtcMs('2026-06-21', '12:00:00', 'Europe/London')).toISOString(),
    latitude: 51.5074,
    longitude: -0.1278,
    ianaTimezone: 'Europe/London',
    locationLabel: 'London, UK',
  });
  assert(londonWinter.solar.isDstActive === false && londonWinter.solar.utcOffsetHours === 0, 'London winter must be GMT +0');
  assert(londonSummer.solar.isDstActive === true && londonSummer.solar.utcOffsetHours === 1, 'London summer must be BST +1');

  // DST transition day in UK: 2026-03-29 (clocks spring forward at 01:00 UTC)
  const londonDstSpring = computeIntradayDayBundle({
    targetUtcIso: new Date(localDateTimeToUtcMs('2026-03-29', '10:00:00', 'Europe/London')).toISOString(),
    latitude: 51.5074,
    longitude: -0.1278,
    ianaTimezone: 'Europe/London',
    locationLabel: 'London, UK',
  });
  assert(londonDstSpring.solar.utcOffsetHours === 1, 'London Mar 29 10:00 must be UTC+1 BST');

  // NY DST check: 2026-11-01 09:00 EDT (-4) vs 2026-11-02 09:00 EST (-5)
  const nyBefore = resolveIanaDateTimeParts(
    localDateTimeToUtcMs('2026-10-31', '12:00:00', 'America/New_York'),
    'America/New_York'
  );
  const nyAfter = resolveIanaDateTimeParts(
    localDateTimeToUtcMs('2026-11-02', '12:00:00', 'America/New_York'),
    'America/New_York'
  );
  assert(nyBefore.utcOffsetHours === -4 && nyAfter.utcOffsetHours === -5, 'NY Nov DST fall-back failed');

  // Polar latitude edge cases (Tromsø, Norway: 69.6492N, 18.9553E)
  const tromsoWinter = computeIntradayDayBundle({
    targetUtcIso: '2026-12-16T11:00:00.000Z',
    latitude: 69.6492,
    longitude: 18.9553,
    ianaTimezone: 'Europe/Oslo',
    locationLabel: 'Tromsø, Norway',
  });
  const tromsoSummer = computeIntradayDayBundle({
    targetUtcIso: '2026-06-21T11:00:00.000Z',
    latitude: 69.6492,
    longitude: 18.9553,
    ianaTimezone: 'Europe/Oslo',
    locationLabel: 'Tromsø, Norway',
  });
  assert(tromsoWinter.solar.polarCondition === 'polar_night', `Expected polar_night, got ${tromsoWinter.solar.polarCondition}`);
  assert(tromsoSummer.solar.polarCondition === 'midnight_sun', `Expected midnight_sun, got ${tromsoSummer.solar.polarCondition}`);
  assert(tromsoWinter.horas.length === 24 && tromsoSummer.horas.length === 24, 'Polar fallback Horas must still yield 24 blocks');
  console.log(
    `[PASS] 3. Global Latitudes & IANA DST: London Win=${londonWinter.solar.sunriseLocalTime}/${londonWinter.solar.sunsetLocalTime} (UTC+0) | Sum=${londonSummer.solar.sunriseLocalTime}/${londonSummer.solar.sunsetLocalTime} (UTC+1) | Tromsø=${tromsoWinter.solar.polarCondition}/${tromsoSummer.solar.polarCondition}`
  );

  // 4. Planetary Longitude Accuracy vs Chris 4 FreeAstroAPI V2 French Ephemeris
  const chris4Fixture = JSON.parse(
    fs.readFileSync(
      path.resolve(process.cwd(), 'scripts/fixtures/charts/chris-4-birth-chart_8e64429a.json'),
      'utf8'
    )
  );
  const refPlanets = chris4Fixture.planets as Array<{ name: string; longitude: number }>;
  const computedPlanets = computeSiderealPlanetsAtUtcMs(chris4UtcMs);

  console.log('\n[BENCHMARK] 4. Sidereal Lahiri Longitude Delta vs Chris 4 FreeAstroAPI V2 (1985-12-24T23:03Z):');
  let maxDeltaAbs = 0;
  let maxDeltaPlanet = '';
  for (const cp of computedPlanets) {
    const ref = refPlanets.find((r) => r.name === cp.name);
    if (!ref) continue;
    const delta = circularDeltaDeg(cp.longitude, ref.longitude);
    const absD = Math.abs(delta);
    if (absD > maxDeltaAbs) {
      maxDeltaAbs = absD;
      maxDeltaPlanet = cp.name;
    }
    console.log(
      `   - ${cp.name.padEnd(8)} computed=${cp.longitude.toFixed(4)}°  ref=${ref.longitude.toFixed(4)}°  delta=${delta >= 0 ? '+' : ''}${delta.toFixed(4)}°`
    );
  }
  console.log(
    `   => Max error across 9 Grahas: ${maxDeltaAbs.toFixed(4)}° (${maxDeltaPlanet}). ${
      maxDeltaAbs > 0.25
        ? 'Conclusion: Outer/inner Keplerian Schlyter terms diverge by >0.25°; VSOP87/truncated-JPL upgrade recommended before claiming sub-0.5° exact-orb precision in Checkout 2.'
        : 'Conclusion: All 9 Grahas within <0.25°.'
    }`
  );

  // 5. Real Measured Wall ms & CPU ms Benchmarks
  console.log('\n[BENCHMARK] 5. Real Measured Wall ms & CPU ms:');

  // Warmup single call first to avoid JIT noise on tiny ops, or report both cold and steady
  const singleIntraday = measurePerf(() =>
    computeIntradayDayBundle({
      targetUtcIso: '2026-12-16T10:30:00.000Z',
      latitude: 51.5074,
      longitude: -0.1278,
      ianaTimezone: 'Europe/London',
    })
  );
  console.log(
    `   - 1-day 24h Intraday Bundle (sunrise/sunset, 24 Horas, Kalas, 24h transitions): wall=${singleIntraday.wallMs}ms, cpu=${singleIntraday.cpuMs}ms`
  );

  const baseNowMs = Date.parse('2026-12-16T12:00:00.000Z');
  const ephem7d = measurePerf(() =>
    computeHorizonEphemerisSeries({ startUtcMs: baseNowMs, sampleCount: 7, stepHours: 24 })
  );
  const ephem30d = measurePerf(() =>
    computeHorizonEphemerisSeries({ startUtcMs: baseNowMs, sampleCount: 30, stepHours: 24 })
  );
  const ephem90d = measurePerf(() =>
    computeHorizonEphemerisSeries({ startUtcMs: baseNowMs, sampleCount: 90, stepHours: 24 })
  );
  console.log(
    `   - Ephemeris sampling (9 Grahas): 7d wall=${ephem7d.wallMs}ms/cpu=${ephem7d.cpuMs}ms | 30d wall=${ephem30d.wallMs}ms/cpu=${ephem30d.cpuMs}ms | 90d wall=${ephem90d.wallMs}ms/cpu=${ephem90d.cpuMs}ms`
  );

  // Run full Natal Pipeline + extractNatalTemporalCore + incremental runTemporalStageFromCore
  const chris4Profile: SavedProfileBridgeInput = {
    id: 'chris4-benchmark',
    name: 'Chris 4',
    short_name: 'Chris 4',
    is_default: true,
    birth_date: '1985-12-25',
    birth_time: '04:33:00',
    birth_city: 'Bardhaman',
    birth_state: 'West Bengal',
    birth_country: 'India',
    latitude: 23.25572,
    longitude: 87.85691,
    timezone_offset: 5.5,
    is_activated: true,
    updated_at: '2026-12-05T00:00:00.000Z',
    chart_json: chris4Fixture,
  };

  const natalPerf = measurePerf(() =>
    runChartIntelligenceNatalPipeline(chris4Profile, { productionLean: true })
  );
  const corePerf = measurePerf(() => extractNatalTemporalCore(natalPerf.result));
  const core = corePerf.result;
  assert(core !== null, 'extractNatalTemporalCore must succeed on Chris 4');

  const temporal1d = measurePerf(() =>
    runTemporalStageFromCore(core, {
      targetDateIso: '2026-12-16',
      targetUtcIso: '2026-12-16T12:00:00.000Z',
      ianaTimezone: 'Europe/London',
    })
  );

  const temporal7d = measurePerf(() => {
    const out = [];
    for (let i = 0; i < 7; i++) {
      const dIso = new Date(baseNowMs + i * 86_400_000).toISOString().slice(0, 10);
      out.push(
        runTemporalStageFromCore(core, {
          targetDateIso: dIso,
          targetUtcIso: `${dIso}T12:00:00.000Z`,
          ianaTimezone: 'Europe/London',
        })
      );
    }
    return out;
  });

  console.log(
    `   - Chris 4 Natal Pipeline (full K01–K08 + Q01–Q08): wall=${natalPerf.wallMs}ms, cpu=${natalPerf.cpuMs}ms`
  );
  console.log(
    `   - Extract NatalTemporalCore (<250KB): wall=${corePerf.wallMs}ms, cpu=${corePerf.cpuMs}ms (jsonBytes=${Buffer.byteLength(JSON.stringify(core), 'utf8')})`
  );
  console.log(
    `   - Incremental runTemporalStageFromCore (1 date, T01–T08 + K09): wall=${temporal1d.wallMs}ms, cpu=${temporal1d.cpuMs}ms`
  );
  console.log(
    `   - Incremental runTemporalStageFromCore (7 dates batch): wall=${temporal7d.wallMs}ms, cpu=${temporal7d.cpuMs}ms (~${(temporal7d.cpuMs / 7).toFixed(2)}ms/day)`
  );

  console.log('\n=== ALL CHECKPOINT 1 VERIFICATIONS PASSED ===');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
```
<!-- SCRIPT_SOURCE_END path="scripts/verifyTimeTrackerPhase1.ts" bytes="13409" -->

### [S5-04] `scripts/verifyTimeTrackerPhase2.ts` (`ON_DEMAND`)
**Bytes:** `27,559` | **Lines:** `707` | **SHA-256:** `9da159b8cc3c541b6a29e09f31c99abff61ccbeb23d03674bf4e8f6533a05244`

<!-- SCRIPT_SOURCE_START path="scripts/verifyTimeTrackerPhase2.ts" anchor="S5-04" tier="ON_DEMAND" sha256="9da159b8cc3c541b6a29e09f31c99abff61ccbeb23d03674bf4e8f6533a05244" bytes="27559" lines="707" line_endings="LF" trailing_newline="true" utf8_bom="false" fence="```" -->
```ts
/**
 * Time Tracker — Checkpoint 2 Complete Deterministic Verification & Benchmark Suite
 *
 * Verifies:
 * 1. Zero `node:*` imports across `server/services/timeTracker/` & `lib/timeTrackerTypes.ts`.
 * 2. 100% Natal/Temporal Kernel Parity: `evaluateNatalAndTemporalParitySlice` &
 *    `buildTimeTrackerDashboardPayload` vs raw `evaluateDev07K08K09Pipeline` +
 *    `resolveT01ToT08Pipeline` across multiple sample dates (MD/AD/PD/SD/PR + all 9 K08 domains).
 * 3. Multi-Instant `buildMultiInstantEphemerisStub` feeding `evaluateT03TransitEngine` for
 *    outer-planet velocities, exact-orb contact passes (`<= 2.2°`), and retrograde stations.
 * 4. Explicit `domainId` switching in `inspectTimeTrackerWindow` (`career` vs `relationships` vs `wealth`).
 * 5. Real measured Wall ms & CPU ms (`performance.now()` + `process.cpuUsage()`) across
 *    dashboard, week, month, year, lifetime, and deep-inspect payloads.
 * 6. Express `createExpressApp()` + Supertest route, `401` auth, `403 PROFILE_FORBIDDEN`
 *    ownership, `202 SNAPSHOT_PENDING`, `400` validation, and epistemic invariants
 *    (`compositeAuthorized: false`, `canonicalEventProbability: null`, `empiricalStatus: 'not_validated'`,
 *    I01 non-subtraction).
 *
 * ZERO paid API calls, ZERO LLM calls, ZERO live Supabase mutations.
 */

import fs from 'node:fs';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import request from 'supertest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createExpressApp } from '../server/app';
import { setSupabaseAdminOverrideForTest } from '../server/lib/supabaseAdmin';
import { clearVerifiedTokenCacheForTests } from '../server/middleware/auth';
import {
  evaluateDev07K08K09Pipeline,
  K08_DOMAIN_IDS,
  normalizeTransitEphemerisSeriesStub,
} from '../server/services/analyticalKernel';
import {
  buildDeterministicTransitSnapshotForDate,
  extractNatalTemporalCore,
  rehydrateNatalBundleFromCore,
  resolveT01ToT08Pipeline,
  runChartIntelligenceNatalPipeline,
  type SavedProfileBridgeInput,
} from '../server/services/chartIntelligence';
import {
  buildMultiInstantEphemerisStub,
  buildTimeTrackerDashboardPayload,
  buildTimeTrackerHorizonPayload,
  evaluateNatalAndTemporalParitySlice,
  extractFiveLevelDashaFromK09,
  inspectTimeTrackerWindow,
  type ProfileCoreResolutionResult,
  type TimeTrackerProfileRowMeta,
} from '../server/services/timeTracker/horizonProjectionService';
import type { TimeTrackerLocationContext } from '../lib/timeTrackerTypes';

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) {
    throw new Error(`TIME TRACKER PHASE 2 ASSERTION FAILED: ${msg}`);
  }
}

async function measurePerfAsync<T>(
  fn: () => Promise<T> | T
): Promise<{ result: T; wallMs: number; cpuMs: number }> {
  const cpuBefore = process.cpuUsage();
  const t0 = performance.now();
  const result = await fn();
  const t1 = performance.now();
  const cpuDiff = process.cpuUsage(cpuBefore);
  return {
    result,
    wallMs: Number((t1 - t0).toFixed(2)),
    cpuMs: Number(((cpuDiff.user + cpuDiff.system) / 1000).toFixed(2)),
  };
}

function scanForNodeBuiltins(targetPath: string): string[] {
  const full = path.resolve(process.cwd(), targetPath);
  const violations: string[] = [];
  const walk = (p: string) => {
    const stat = fs.statSync(p);
    if (stat.isDirectory()) {
      for (const entry of fs.readdirSync(p)) walk(path.join(p, entry));
    } else if (p.endsWith('.ts') || p.endsWith('.tsx')) {
      const text = fs.readFileSync(p, 'utf8');
      if (/\bfrom\s+['"]node:/.test(text) || /\brequire\(['"]node:/.test(text)) {
        violations.push(p);
      }
    }
  };
  walk(full);
  return violations;
}

interface MockDbState {
  users: Array<Record<string, unknown>>;
  profiles: Array<Record<string, unknown>>;
  profile_analytical_snapshots: Array<Record<string, unknown>>;
  daily_transits: Array<Record<string, unknown>>;
  chart_preparation_jobs: Array<Record<string, unknown>>;
}

function createTimeTrackerMockSupabase(db: MockDbState, validTokens: Record<string, { id: string; email: string }>): SupabaseClient {
  class QueryBuilder {
    private rows: Array<Record<string, unknown>>;
    private filters: Array<(r: Record<string, unknown>) => boolean> = [];
    private orderBys: Array<{ col: string; asc: boolean }> = [];
    private limitNum: number | null = null;
    private mode: 'select' | 'insert' | 'upsert' | 'update' = 'select';
    private payload: unknown = null;
    private expectSingle: 'none' | 'single' | 'maybe' = 'none';

    constructor(private table: keyof MockDbState) {
      this.rows = db[table] ?? [];
    }

    select(_cols = '*') {
      return this;
    }

    insert(payload: unknown) {
      this.mode = 'insert';
      this.payload = payload;
      return this;
    }

    upsert(payload: unknown) {
      this.mode = 'upsert';
      this.payload = payload;
      return this;
    }

    update(payload: unknown) {
      this.mode = 'update';
      this.payload = payload;
      return this;
    }

    eq(col: string, val: unknown) {
      this.filters.push((r) => r[col] === val);
      return this;
    }

    neq(col: string, val: unknown) {
      this.filters.push((r) => r[col] !== val);
      return this;
    }

    in(col: string, vals: unknown[]) {
      const set = new Set(vals);
      this.filters.push((r) => set.has(r[col]));
      return this;
    }

    order(col: string, opts?: { ascending?: boolean }) {
      this.orderBys.push({ col, asc: opts?.ascending !== false });
      return this;
    }

    limit(n: number) {
      this.limitNum = n;
      return this;
    }

    single() {
      this.expectSingle = 'single';
      return this.exec();
    }

    maybeSingle() {
      this.expectSingle = 'maybe';
      return this.exec();
    }

    then<TResult1 = unknown, TResult2 = never>(
      onfulfilled?: ((value: { data: unknown; error: null | { message: string } }) => TResult1 | PromiseLike<TResult1>) | null,
      onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null
    ) {
      return this.exec().then(onfulfilled, onrejected);
    }

    private async exec(): Promise<{ data: unknown; error: null | { message: string } }> {
      if (this.mode === 'insert' || this.mode === 'upsert') {
        const items = Array.isArray(this.payload) ? this.payload : [this.payload];
        for (const item of items) {
          this.rows.push({
            id: (item as Record<string, unknown>).id || `job-${this.rows.length + 1}`,
            ...(item as Record<string, unknown>),
          });
        }
        return { data: items, error: null };
      }

      if (this.mode === 'update') {
        for (const r of this.rows) {
          if (this.filters.every((fn) => fn(r))) {
            Object.assign(r, this.payload as Record<string, unknown>);
          }
        }
        return { data: null, error: null };
      }

      let matched = this.rows.filter((r) => this.filters.every((fn) => fn(r)));
      for (const ob of [...this.orderBys].reverse()) {
        matched = [...matched].sort((a, b) => {
          const av = String(a[ob.col] ?? '');
          const bv = String(b[ob.col] ?? '');
          return ob.asc ? av.localeCompare(bv) : bv.localeCompare(av);
        });
      }
      if (this.limitNum !== null) matched = matched.slice(0, this.limitNum);

      if (this.expectSingle === 'single') {
        if (matched.length === 0) return { data: null, error: { message: 'Row not found' } };
        return { data: { ...matched[0] }, error: null };
      }
      if (this.expectSingle === 'maybe') {
        return { data: matched[0] ? { ...matched[0] } : null, error: null };
      }
      return { data: matched.map((m) => ({ ...m })), error: null };
    }
  }

  return {
    auth: {
      async getUser(token: string) {
        const u = validTokens[token];
        if (!u) return { data: { user: null }, error: { message: 'Invalid token' } };
        return {
          data: {
            user: { id: u.id, email: u.email, user_metadata: {} },
          },
          error: null,
        };
      },
    },
    from(table: keyof MockDbState) {
      return new QueryBuilder(table);
    },
  } as unknown as SupabaseClient;
}

async function run() {
  console.log('=== TIME TRACKER PHASE 2 VERIFICATION & BENCHMARKS ===\n');

  // 1. Web-purity check
  const nodeViolations = [
    ...scanForNodeBuiltins('server/services/timeTracker'),
    ...scanForNodeBuiltins('lib/timeTrackerTypes.ts'),
  ];
  assert(nodeViolations.length === 0, `Found node:* imports: ${nodeViolations.join(', ')}`);
  console.log('[PASS] 1. Web-purity: 0 node:* imports in server/services/timeTracker/ & lib/timeTrackerTypes.ts');

  // 2. Load Chris 4 fixture -> NatalTemporalCore + rehydrated bundle
  const chris4Chart = JSON.parse(
    fs.readFileSync(
      path.resolve(process.cwd(), 'scripts/fixtures/charts/chris-4-birth-chart_8e64429a.json'),
      'utf8'
    )
  );
  const chris4Profile: SavedProfileBridgeInput & TimeTrackerProfileRowMeta = {
    id: '11111111-1111-4111-8111-111111111111',
    user_id: 'owner-user-1',
    name: 'Chris 4',
    short_name: 'Chris',
    is_default: true,
    birth_date: '1985-12-25',
    birth_time: '04:33:00',
    birth_city: 'Bardhaman',
    birth_state: 'West Bengal',
    birth_country: 'India',
    current_city: 'London',
    current_country: 'United Kingdom',
    current_timezone_offset: 0,
    latitude: 23.25572,
    longitude: 87.85691,
    timezone_offset: 5.5,
    is_activated: true,
    created_at: '2026-12-01T00:00:00.000Z',
    updated_at: '2026-12-05T00:00:00.000Z',
    chart_json: chris4Chart,
  };

  const natalBundle = runChartIntelligenceNatalPipeline(chris4Profile, { productionLean: true });
  const core = extractNatalTemporalCore(natalBundle);
  assert(core !== null, 'extractNatalTemporalCore must return valid core for Chris 4');
  const rehydratedBundle = rehydrateNatalBundleFromCore(core);
  assert(
    rehydratedBundle?.k01ToK07 && rehydratedBundle?.q07q08 && rehydratedBundle?.k08,
    'rehydrateNatalBundleFromCore must yield complete K01–K08 + Q07–Q08 bundle'
  );

  const testResolution: ProfileCoreResolutionResult = {
    status: 'ok',
    profileMeta: chris4Profile,
    core,
    rehydratedBundle,
    chartJsonLike: chris4Chart,
    cacheTier: 'memory_hit',
    snapshotPendingMessage: null,
  };

  const londonLocation: TimeTrackerLocationContext = {
    id: 'london',
    label: 'London, United Kingdom',
    city: 'London',
    country: 'United Kingdom',
    latitude: 51.5074,
    longitude: -0.1278,
    ianaTimezone: 'Europe/London',
    source: 'profile_current',
  };

  // 2B. Kernel Parity across 3 dates (Today Dec 16, Solstice Jun 21, Nov 16)
  const parityDates = ['2026-12-16', '2026-06-21', '2026-11-16'];
  for (const dIso of parityDates) {
    const utcMs = Date.parse(`${dIso}T12:00:00.000Z`);
    const utcIso = new Date(utcMs).toISOString();
    const dailySnapshot = buildDeterministicTransitSnapshotForDate(dIso, null);
    const rawK08K09 = evaluateDev07K08K09Pipeline({
      k01ToK07Bundle: rehydratedBundle.k01ToK07,
      q07q08Output: rehydratedBundle.q07q08,
      options: {
        referenceDateIso: dIso,
        targetUtcIso: utcIso,
        transitSnapshot: dailySnapshot,
        cachedK08Result: rehydratedBundle.k08,
        productionLean: true,
        laboratoryActive: false,
      },
    });
    const rawT01T08 = resolveT01ToT08Pipeline({
      k01ToK07: rehydratedBundle.k01ToK07,
      q07q08: rehydratedBundle.q07q08,
      k08: rawK08K09.k08Deliverability,
      k09: rawK08K09.k09TemporalIntelligence,
      referenceDateIso: dIso,
      targetUtcIso: utcIso,
      ianaTimezone: 'Europe/London',
      domainId: 'career',
    });

    const ttSlice = evaluateNatalAndTemporalParitySlice({
      rehydratedBundle,
      targetUtcIso: utcIso,
      ianaTimezone: 'Europe/London',
    });
    const ttDasha5 = extractFiveLevelDashaFromK09(ttSlice.k09);

    const dashPayload = await buildTimeTrackerDashboardPayload({
      resolution: testResolution,
      location: londonLocation,
      focusedDateIso: dIso,
    });

    // Verify 5-level MD/AD/PD/SD/PR parity
    const rawStack = rawK08K09.k09TemporalIntelligence.activeStack;
    const rawMd = rawStack.mahadasha ?? null;
    const rawAd = rawStack.antardasha ?? null;
    const rawPd = rawStack.pratyantardasha ?? null;
    const rawSd = rawStack.sookshma ?? null;
    const rawPr = rawStack.prana ?? null;

    assert(ttDasha5.md === rawMd, `[${dIso}] MD mismatch: ${ttDasha5.md} vs ${rawMd}`);
    assert(ttDasha5.ad === rawAd, `[${dIso}] AD mismatch: ${ttDasha5.ad} vs ${rawAd}`);
    assert(ttDasha5.pd === rawPd, `[${dIso}] PD mismatch: ${ttDasha5.pd} vs ${rawPd}`);
    assert(ttDasha5.sd === rawSd, `[${dIso}] SD mismatch: ${ttDasha5.sd} vs ${rawSd}`);
    assert(ttDasha5.pr === rawPr, `[${dIso}] PR mismatch: ${ttDasha5.pr} vs ${rawPr}`);
    assert(dashPayload.activeDasha.md === rawMd && dashPayload.activeDasha.ad === rawAd && dashPayload.activeDasha.pd === rawPd, `[${dIso}] Dashboard Dasha parity failed`);

    // Verify exact T05 (T_S, T_C) counts & salience parity across all 9 K08 domains
    for (const domId of K08_DOMAIN_IDS) {
      const a = ttSlice.t05.domainProfiles[domId];
      const b = rawT01T08.t05.domainProfiles[domId];
      assert(
        a.temporalSupportArchitecture.activeSupportingPathwayRefs.length ===
          b.temporalSupportArchitecture.activeSupportingPathwayRefs.length &&
          a.temporalConstraintArchitecture.deduplicatedConstraintMechanismsCount ===
            b.temporalConstraintArchitecture.deduplicatedConstraintMechanismsCount &&
          a.emphasisProfile.salienceBand === b.emphasisProfile.salienceBand &&
          a.natalDomainBaselineStatus === b.natalDomainBaselineStatus,
        `[${dIso}] T05 parity mismatch on domain ${domId}`
      );
    }

    // Check epistemic invariants on dashboard
    assert(dashPayload.meta.epistemicMeta.compositeAuthorized === false, 'compositeAuthorized must be false');
    assert(dashPayload.meta.epistemicMeta.canonicalEventProbability === null, 'canonicalEventProbability must be null');
    assert(dashPayload.meta.epistemicMeta.empiricalStatus === 'not_validated', 'empiricalStatus must be not_validated');
  }
  console.log('[PASS] 2. 100% Natal/Temporal Kernel Parity across 3 dates (5-level MD/AD/PD/SD/PR + all 9 K08/T05 domains)');

  // 3. Multi-Instant T03 Exact-Orb & Retrograde Station Verification
  const yearStartMs = Date.parse('2026-01-01T12:00:00.000Z');
  const yearEndMs = yearStartMs + 365 * 86_400_000;
  const multiStub = buildMultiInstantEphemerisStub({
    startMs: yearStartMs,
    endMs: yearEndMs,
    sampleCount: 37,
    latitude: 23.25572,
    longitude: 87.85691,
    nodeConvention: 'mean',
    cadence: 'arbitrary_series',
  });
  const normSeries = normalizeTransitEphemerisSeriesStub(multiStub, {
    provenance: 'fixture_verified',
    deriveAdjacentVelocitiesWhenMissing: false,
  });
  assert(
    normSeries.velocitiesAvailableForOuterPlanets === true &&
      normSeries.outerPlanetsSupported === true &&
      normSeries.instants.length >= 30,
    'Multi-instant stub must expose outer planet velocities & multi-instant resolution'
  );
  const yearSlice = evaluateNatalAndTemporalParitySlice({
    rehydratedBundle,
    targetUtcIso: '2026-07-01T12:00:00.000Z',
    ianaTimezone: 'Europe/London',
    horizonStartUtcIso: new Date(yearStartMs).toISOString(),
    horizonEndUtcExclusiveIso: new Date(yearEndMs).toISOString(),
    normalizedEphemerisSeries: normSeries,
  });
  const t03Year = yearSlice.t03;
  const totalPasses = t03Year.contacts.reduce((acc, c) => acc + c.passes.length, 0);
  assert(t03Year.contacts.length > 0 && totalPasses > 0, 'Multi-instant T03 must detect contact passes');
  assert(t03Year.retrogradeEpisodes.length > 0, '365-day multi-instant T03 must detect outer/inner planet station episodes');
  console.log(
    `[PASS] 3. Multi-Instant T03 Year Scan: ${t03Year.contacts.length} contact tracks (${totalPasses} exact-orb passes), ${t03Year.retrogradeEpisodes.length} station episodes`
  );

  // 4. Explicit domainId switching in Deep Window Inspection (must NOT be locked to 'career')
  const inspectCareer = await inspectTimeTrackerWindow({
    resolution: testResolution,
    location: londonLocation,
    targetDateIso: '2026-12-16',
    domainId: 'career',
    intentLensId: 'job',
  });
  const inspectRelationships = await inspectTimeTrackerWindow({
    resolution: testResolution,
    location: londonLocation,
    targetDateIso: '2026-12-16',
    domainId: 'relationships',
    intentLensId: 'marriage',
  });
  const inspectWealth = await inspectTimeTrackerWindow({
    resolution: testResolution,
    location: londonLocation,
    targetDateIso: '2026-12-16',
    domainId: 'wealth',
    intentLensId: 'money',
  });

  assert(inspectCareer.domainId === 'career' && inspectRelationships.domainId === 'relationships' && inspectWealth.domainId === 'wealth', 'inspectTimeTrackerWindow must honor requested domainId');
  assert(
    inspectCareer.propositionRef !== inspectRelationships.propositionRef &&
      inspectRelationships.propositionRef !== inspectWealth.propositionRef,
    'propositionRef must vary by domain/lens'
  );
  assert(
    inspectCareer.t05Domain.supportSummary !== inspectRelationships.t05Domain.supportSummary ||
      inspectCareer.t07Windows.aprRecommendedFocus !== inspectRelationships.t07Windows.aprRecommendedFocus ||
      inspectCareer.t06Convergence.verdict !== inspectRelationships.t06Convergence.verdict,
    'T05/T06/T07 deep inspection outputs must differ between career and relationships'
  );
  console.log(
    `[PASS] 4. Deep Window Domain Switching: career(${inspectCareer.t06Convergence.verdict}) vs relationships(${inspectRelationships.t06Convergence.verdict}) vs wealth(${inspectWealth.t06Convergence.verdict})`
  );

  // 5. Real Measured Wall & CPU ms Benchmarks across all 5 horizons + dashboard + inspect
  console.log('\n[BENCHMARK] 5. Real Measured Wall ms & CPU ms (Chris 4 NatalTemporalCore):');
  const dashBench = await measurePerfAsync(() =>
    buildTimeTrackerDashboardPayload({
      resolution: testResolution,
      location: londonLocation,
      focusedDateIso: '2026-12-16',
    })
  );
  const weekBench = await measurePerfAsync(() =>
    buildTimeTrackerHorizonPayload({
      resolution: testResolution,
      location: londonLocation,
      horizon: 'week',
      focusedDateIso: '2026-12-16',
    })
  );
  const monthBench = await measurePerfAsync(() =>
    buildTimeTrackerHorizonPayload({
      resolution: testResolution,
      location: londonLocation,
      horizon: 'month',
      focusedDateIso: '2026-12-16',
    })
  );
  const yearBench = await measurePerfAsync(() =>
    buildTimeTrackerHorizonPayload({
      resolution: testResolution,
      location: londonLocation,
      horizon: 'year',
      focusedDateIso: '2026-12-16',
    })
  );
  const lifeBench = await measurePerfAsync(() =>
    buildTimeTrackerHorizonPayload({
      resolution: testResolution,
      location: londonLocation,
      horizon: 'lifetime',
      focusedDateIso: '2026-12-16',
    })
  );
  const inspectBench = await measurePerfAsync(() =>
    inspectTimeTrackerWindow({
      resolution: testResolution,
      location: londonLocation,
      targetDateIso: '2026-12-16',
      domainId: 'relationships',
      intentLensId: 'marriage',
    })
  );

  console.log(`   - Dashboard (Intraday + 7-day Week + 9 Domains): wall=${dashBench.wallMs}ms, cpu=${dashBench.cpuMs}ms`);
  console.log(`   - Horizon [week] (${weekBench.result.dataset.moments.length} slices): wall=${weekBench.wallMs}ms, cpu=${weekBench.cpuMs}ms`);
  console.log(`   - Horizon [month] (${monthBench.result.dataset.moments.length} slices): wall=${monthBench.wallMs}ms, cpu=${monthBench.cpuMs}ms`);
  console.log(`   - Horizon [year] (${yearBench.result.dataset.moments.length} slices): wall=${yearBench.wallMs}ms, cpu=${yearBench.cpuMs}ms`);
  console.log(`   - Horizon [lifetime] (${lifeBench.result.dataset.moments.length} slices): wall=${lifeBench.wallMs}ms, cpu=${lifeBench.cpuMs}ms`);
  console.log(`   - Deep Inspect Window (T01-T08): wall=${inspectBench.wallMs}ms, cpu=${inspectBench.cpuMs}ms`);

  // Verify non-subtraction on horizon moments
  for (const m of yearBench.result.dataset.moments) {
    assert(typeof m.supportBandPct === 'number' && typeof m.constraintBandPct === 'number', 'Dual channels must remain numeric and separate');
    assert(m.supportBandPct >= 0 && m.constraintBandPct >= 0, 'Support and Constraint channels cannot net-subtract');
  }

  // 6. Express + Supertest Route, Ownership & Security Checks
  const OWNER_TOKEN = 'test-owner-token';
  const STRANGER_TOKEN = 'test-stranger-token';
  const OWNER_ID = 'owner-user-1';
  const STRANGER_ID = 'stranger-user-2';
  const CHRIS_PROFILE_ID = chris4Profile.id;
  const PENDING_PROFILE_ID = '22222222-2222-4222-8222-222222222222';

  const mockDb: MockDbState = {
    users: [
      {
        id: OWNER_ID,
        email: 'owner@cosmiccouncil.pro',
        full_name: 'Owner User',
        tier: 'pro',
        credits_balance: 50,
        currency_pref: 'USD',
        default_expert: 'vedic_astrologer',
        default_output: 'detailed',
        default_language: 'English',
        referral_code: 'OWN01',
        referred_by: null,
        must_change_password: false,
        is_admin: false,
        account_status: 'active',
        location_country: 'United Kingdom',
        location_city: 'London',
        last_active_at: null,
        created_at: '2026-12-01T00:00:00.000Z',
      },
      {
        id: STRANGER_ID,
        email: 'stranger@cosmiccouncil.pro',
        full_name: 'Stranger User',
        tier: 'personal',
        credits_balance: 10,
        currency_pref: 'USD',
        default_expert: 'vedic_astrologer',
        default_output: 'detailed',
        default_language: 'English',
        referral_code: 'STR01',
        referred_by: null,
        must_change_password: false,
        is_admin: false,
        account_status: 'active',
        location_country: null,
        location_city: null,
        last_active_at: null,
        created_at: '2026-12-01T00:00:00.000Z',
      },
    ],
    profiles: [
      {
        ...chris4Profile,
        analytical_updated_at: '2026-12-05T00:00:00.000Z',
      },
      {
        id: PENDING_PROFILE_ID,
        user_id: OWNER_ID,
        name: 'Pending Chart',
        short_name: 'Pending',
        is_default: false,
        birth_date: null,
        birth_time: null,
        birth_city: null,
        latitude: null,
        longitude: null,
        timezone_offset: null,
        is_activated: true,
        chart_json: null,
        created_at: '2026-12-01T00:00:00.000Z',
        updated_at: '2026-12-01T00:00:00.000Z',
      },
    ],
    profile_analytical_snapshots: [
      {
        profile_id: CHRIS_PROFILE_ID,
        user_id: OWNER_ID,
        status: 'ready',
        natal_temporal_core_json: core,
        snapshot_version: core.engineBundleVersion,
        natal_cache_identity_hash: core.natalCacheIdentityHash,
        updated_at: '2026-12-05T00:00:00.000Z',
      },
    ],
    daily_transits: [],
    chart_preparation_jobs: [],
  };

  clearVerifiedTokenCacheForTests();
  const mockClient = createTimeTrackerMockSupabase(mockDb, {
    [OWNER_TOKEN]: { id: OWNER_ID, email: 'owner@cosmiccouncil.pro' },
    [STRANGER_TOKEN]: { id: STRANGER_ID, email: 'stranger@cosmiccouncil.pro' },
  });
  setSupabaseAdminOverrideForTest(mockClient);

  try {
    const app = createExpressApp();

    // 6A. Public Intent Lenses Catalog
    const lensesRes = await request(app).get('/api/time-tracker/intent-lenses');
    assert(lensesRes.status === 200, `Expected 200 on intent-lenses, got ${lensesRes.status}`);
    assert(
      Array.isArray(lensesRes.body.intentLenses) && lensesRes.body.intentLenses.length >= 9,
      'Expected >=9 intent lenses'
    );

    // 6B. Unauthenticated protection -> 401
    const unauthRes = await request(app).get(`/api/time-tracker/profiles/${CHRIS_PROFILE_ID}/dashboard`);
    assert(unauthRes.status === 401, `Expected 401 without token, got ${unauthRes.status}`);

    // 6C. Foreign ownership -> 403 PROFILE_FORBIDDEN
    const foreignRes = await request(app)
      .get(`/api/time-tracker/profiles/${CHRIS_PROFILE_ID}/dashboard`)
      .set('Authorization', `Bearer ${STRANGER_TOKEN}`);
    assert(
      foreignRes.status === 403 && foreignRes.body.code === 'PROFILE_FORBIDDEN',
      `Expected 403 PROFILE_FORBIDDEN, got ${foreignRes.status}`
    );

    // 6D. Pending snapshot -> 202 SNAPSHOT_PENDING (truthful absence of fake evidence)
    const pendingRes = await request(app)
      .get(`/api/time-tracker/profiles/${PENDING_PROFILE_ID}/dashboard`)
      .set('Authorization', `Bearer ${OWNER_TOKEN}`);
    assert(
      pendingRes.status === 202 && pendingRes.body.snapshotPending === true,
      `Expected 202 SNAPSHOT_PENDING, got ${pendingRes.status}`
    );

    // 6E. Invalid horizon -> 400
    const badHorizonRes = await request(app)
      .get(`/api/time-tracker/profiles/${CHRIS_PROFILE_ID}/horizon?horizon=bogus`)
      .set('Authorization', `Bearer ${OWNER_TOKEN}`);
    assert(badHorizonRes.status === 400, `Expected 400 for invalid horizon, got ${badHorizonRes.status}`);

    // 6F. Live Owner Dashboard -> 200
    const liveDashRes = await request(app)
      .get(`/api/time-tracker/profiles/${CHRIS_PROFILE_ID}/dashboard?date=2026-12-16`)
      .set('Authorization', `Bearer ${OWNER_TOKEN}`);
    assert(liveDashRes.status === 200, `Expected 200 on owner dashboard, got ${liveDashRes.status}`);
    assert(liveDashRes.body.meta?.epistemicMeta?.compositeAuthorized === false, 'compositeAuthorized must be false');
    assert(liveDashRes.body.weekStrip?.length === 7, 'weekStrip must contain 7 days');

    // 6G. Live Owner Year Horizon -> 200
    const liveYearRes = await request(app)
      .get(`/api/time-tracker/profiles/${CHRIS_PROFILE_ID}/horizon?horizon=year&date=2026-12-16`)
      .set('Authorization', `Bearer ${OWNER_TOKEN}`);
    assert(liveYearRes.status === 200, `Expected 200 on owner year horizon, got ${liveYearRes.status}`);
    assert(liveYearRes.body.dataset?.compositeAuthorized === false, 'dataset.compositeAuthorized must be false');

    // 6H. Live Owner Deep Inspect -> 200 with explicit domainId='relationships'
    const liveInspectRes = await request(app)
      .post(`/api/time-tracker/profiles/${CHRIS_PROFILE_ID}/inspect-window`)
      .set('Authorization', `Bearer ${OWNER_TOKEN}`)
      .send({ date: '2026-12-16', domainId: 'relationships', intentLensId: 'marriage' });
    assert(liveInspectRes.status === 200, `Expected 200 on inspect-window, got ${liveInspectRes.status}`);
    assert(liveInspectRes.body.domainId === 'relationships', 'inspect-window must preserve relationships domainId');
    assert(
      liveInspectRes.body.practicalGuardrail?.urgentActionTakesPrecedence === true,
      'inspect-window must preserve practical safety guardrail'
    );

    console.log('[PASS] 6. Express Route, Auth (401), Ownership (403 PROFILE_FORBIDDEN), Pending Snapshot (202), Validation (400), & Epistemic Contracts');
  } finally {
    setSupabaseAdminOverrideForTest(null);
    clearVerifiedTokenCacheForTests();
  }

  console.log('\n=== ALL CHECKPOINT 2 VERIFICATIONS PASSED ===');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
```
<!-- SCRIPT_SOURCE_END path="scripts/verifyTimeTrackerPhase2.ts" bytes="27559" -->

### [S5-05] `scripts/verifyTimeTrackerPhase3.ts` (`ON_DEMAND`)
**Bytes:** `21,700` | **Lines:** `537` | **SHA-256:** `faa3774299b6671ca280257c13946d0b542198c5f9c72e3944ec93fef4def6cd`

<!-- SCRIPT_SOURCE_START path="scripts/verifyTimeTrackerPhase3.ts" anchor="S5-05" tier="ON_DEMAND" sha256="faa3774299b6671ca280257c13946d0b542198c5f9c72e3944ec93fef4def6cd" bytes="21700" lines="537" line_endings="LF" trailing_newline="true" utf8_bom="false" fence="```" -->
```ts
/**
 * Time Tracker — Checkpoint 3 Offline Verification Suite
 *
 * Verifies with ZERO live OpenRouter/LLM API calls and ZERO live Supabase SQL mutations:
 * 1. Web-purity: 0 `node:*` imports across Time Tracker server/lib modules
 * 2. Optional Digest & Working Notes adapter: populated vs graceful unavailable fallback
 * 3. Bounded prompt sizes (never dumps raw 27MB chart/snapshot JSON bundles)
 * 4. Deterministic cache hit (0 credits) + cache invalidation across Lens, Date, Life Context
 * 5. Daily, Weekly, and Monthly Almanac generation & strict citation grounding (strips fake refs)
 * 6. Safety guardrail rejection (`%` probability / gemstone upsells) + atomic credit refund
 * 7. Atomic credit refund on LLM runtime failure + `402` on insufficient credits
 * 8. Express Supertest routes: Preview/unauthenticated `401` lockout + `0` LLM calls
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import request from 'supertest';
import { createExpressApp } from '../server/app';
import {
  extractNatalTemporalCore,
  runChartIntelligenceNatalPipeline,
} from '../server/services/chartIntelligence';
import type { ProfileCoreResolutionResult } from '../server/services/timeTracker/horizonProjectionService';
import {
  buildTimeTrackerAlmanacPrompt,
  clearTimeTrackerAlmanacMemoryCache,
  generateTimeTrackerAlmanac,
  AlmanacInsufficientCreditsError,
  AlmanacSafetyValidationError,
  type AlmanacCompletionRunner,
} from '../server/services/timeTracker/almanacService';
import { resolveProfileDigestAndWorkingNotes } from '../server/services/timeTracker/digestAdapter';
import type { TimeTrackerLocationContext } from '../lib/timeTrackerTypes';

// Mock Supabase client supporting missing-table simulation + atomic credit ledger
function createMockSupabase(opts?: {
  initialCredits?: number;
  simulateMissingDigestAndCacheTables?: boolean;
}) {
  let balance = opts?.initialCredits ?? 100;
  const transactions: Array<{
    txType: string;
    amount: number;
    ref: string;
    desc: string;
  }> = [];
  const cacheRows = new Map<string, Record<string, unknown>>();

  const missingErr = (msg: string) => ({ code: '42P01', message: msg });

  const db = {
    getBalance: () => balance,
    getTransactions: () => [...transactions],
    rpc: async (fnName: string, args: Record<string, unknown>) => {
      const amount = Number(args.p_amount || 0);
      if (fnName === 'deduct_user_credits') {
        if (balance < amount) {
          return { data: null, error: { message: 'Insufficient credits' } };
        }
        balance -= amount;
        transactions.push({
          txType: String(args.p_tx_type),
          amount: -amount,
          ref: String(args.p_reference_id),
          desc: String(args.p_description),
        });
        return { data: balance, error: null };
      }
      if (fnName === 'grant_user_credits') {
        balance += amount;
        transactions.push({
          txType: String(args.p_tx_type),
          amount,
          ref: String(args.p_reference_id),
          desc: String(args.p_description),
        });
        return { data: balance, error: null };
      }
      return { data: null, error: { message: `Unknown RPC: ${fnName}` } };
    },
    from: (table: string) => ({
      select: (_cols: string) => {
        const filters: Record<string, unknown> = {};
        const builder = {
          eq: (col: string, val: unknown) => {
            filters[col] = val;
            return builder;
          },
          order: () => builder,
          limit: async () => {
            if (table === 'profile_working_notes' && opts?.simulateMissingDigestAndCacheTables) {
              return { data: null, error: missingErr('relation "profile_working_notes" does not exist') };
            }
            return { data: [], error: null };
          },
          maybeSingle: async () => {
            if (table === 'profile_analytical_snapshots' && opts?.simulateMissingDigestAndCacheTables) {
              return {
                data: null,
                error: { code: '42703', message: 'column natal_digest_json does not exist' },
              };
            }
            if (table === 'profile_almanac_cache') {
              if (opts?.simulateMissingDigestAndCacheTables) {
                return { data: null, error: missingErr('relation "profile_almanac_cache" does not exist') };
              }
              const key = `${filters.user_id}:${filters.profile_id}:${filters.cache_key}`;
              const row = cacheRows.get(key) || null;
              return { data: row, error: null };
            }
            return { data: null, error: null };
          },
        };
        return builder;
      },
      upsert: async (payload: Record<string, unknown>) => {
        if (table === 'profile_almanac_cache') {
          if (opts?.simulateMissingDigestAndCacheTables) {
            return { data: null, error: missingErr('relation "profile_almanac_cache" does not exist') };
          }
          const key = `${payload.user_id}:${payload.profile_id}:${payload.cache_key}`;
          cacheRows.set(key, payload);
          return { data: payload, error: null };
        }
        return { data: null, error: null };
      },
    }),
  };

  return db;
}

async function main() {
  console.log('=== Time Tracker Phase 3 Verification ===');

  // 1. Web-Purity Check (0 node:* imports in Time Tracker service & shared contracts)
  const webPureFiles = [
    'lib/timeTrackerTypes.ts',
    'server/services/timeTracker/intradayAstronomy.ts',
    'server/services/timeTracker/intentLensesCatalog.ts',
    'server/services/timeTracker/horizonProjectionService.ts',
    'server/services/timeTracker/digestAdapter.ts',
    'server/services/timeTracker/almanacService.ts',
  ];
  for (const rel of webPureFiles) {
    const content = fs.readFileSync(path.join(process.cwd(), rel), 'utf8');
    assert.ok(!/from\s+['"]node:/i.test(content), `Unexpected node:* import in ${rel}`);
  }
  console.log('[PASS] 1. Web-purity verified across all 6 Time Tracker shared/service modules.');

  // 2. Build authoritative Chris 4 NatalTemporalCore fixture from offline disk JSON
  const CHRIS4_FIXTURE_CHART = JSON.parse(
    fs.readFileSync(
      path.resolve(process.cwd(), 'scripts/fixtures/charts/chris-4-birth-chart_8e64429a.json'),
      'utf8'
    )
  );
  const chris4ProfileMeta = {
    id: 'chris4-fixture',
    user_id: 'user-phase3-test',
    name: CHRIS4_FIXTURE_CHART.meta?.name || 'Chris 4',
    short_name: 'Chris 4',
    is_default: true,
    birth_date: CHRIS4_FIXTURE_CHART.meta?.birthDate || '1985-12-25',
    birth_time: CHRIS4_FIXTURE_CHART.meta?.birthTime || '04:33:00',
    birth_city: 'Bardhaman',
    birth_state: 'West Bengal',
    birth_country: 'India',
    current_city: 'London',
    current_country: 'United Kingdom',
    current_timezone_offset: 0,
    latitude: CHRIS4_FIXTURE_CHART.meta?.location?.latitude ?? 23.25572,
    longitude: CHRIS4_FIXTURE_CHART.meta?.location?.longitude ?? 87.85691,
    timezone_offset: CHRIS4_FIXTURE_CHART.meta?.location?.timezoneOffset ?? 5.5,
    is_activated: true,
    updated_at: '2026-12-16T00:00:00Z',
    analytical_updated_at: '2026-12-16T00:00:00Z',
    chart_json: CHRIS4_FIXTURE_CHART as never,
  };
  const natalBundle = runChartIntelligenceNatalPipeline(chris4ProfileMeta, { productionLean: true });
  const natalCore = extractNatalTemporalCore(natalBundle);

  const resolution: ProfileCoreResolutionResult = {
    status: 'ok',
    profileMeta: chris4ProfileMeta,
    core: natalCore,
    rehydratedBundle: natalBundle,
    chartJsonLike: CHRIS4_FIXTURE_CHART,
    cacheTier: 'memory_hit',
    snapshotPendingMessage: null,
  };

  const londonLocation: TimeTrackerLocationContext = {
    id: 'london',
    label: 'London, United Kingdom',
    city: 'London',
    country: 'United Kingdom',
    latitude: 51.5074,
    longitude: -0.1278,
    ianaTimezone: 'Europe/London',
    source: 'query_override',
  };

  // 3. Test Digest Adapter: Unavailable graceful fallback vs Populated Working Notes
  const missingDb = createMockSupabase({ simulateMissingDigestAndCacheTables: true });
  const unavailableDigest = await resolveProfileDigestAndWorkingNotes({
    profileId: 'chris4-fixture',
    userId: 'user-phase3-test',
    domainId: 'career',
    intentLensId: 'job',
    supabaseClient: missingDb,
  });
  assert.equal(unavailableDigest.status, 'digest_unavailable_using_deterministic_context');
  assert.equal(unavailableDigest.workingNotesExcerpts.length, 0);

  const populatedDigest = await resolveProfileDigestAndWorkingNotes({
    profileId: 'chris4-fixture',
    userId: 'user-phase3-test',
    domainId: 'career',
    intentLensId: 'job',
    customDigestProvider: async () => ({
      digestVersion: 'digest_v2_test',
      digestUpdatedAt: '2026-12-16T01:00:00Z',
      natalHighlights: ['Strong 10th house structural foundation with Saturn–Mercury discipline.'],
      timingHighlights: ['Current Antardasha rewards methodical preparation over impulsive switches.'],
      workingNotesExcerpts: [
        {
          id: 'wn-1',
          title: 'Career Transition Working Note',
          summary: 'Verify 10H D10 alignment before committing to external leadership negotiations.',
          entityRefs: ['domain:career', 'dasha:MD:Saturn'],
          updatedAt: '2026-12-15T18:00:00Z',
        },
      ],
    }),
  });
  assert.equal(populatedDigest.status, 'available');
  assert.equal(populatedDigest.workingNotesExcerpts.length, 1);
  console.log('[PASS] 2. Digest Adapter supports both graceful fallback & populated Working Notes.');

  // 4. Verify bounded prompt size & zero raw chart JSON dumping
  clearTimeTrackerAlmanacMemoryCache();
  let llmCalls = 0;
  let capturedSystemPrompt = '';
  let capturedUserPrompt = '';
  let injectHallucinatedRef = true;

  const mockRunner: AlmanacCompletionRunner = async (req) => {
    llmCalls += 1;
    capturedSystemPrompt = req.system;
    capturedUserPrompt = req.messages[0]?.content || '';
    const citedRefs = injectHallucinatedRef
      ? ['domain:career', 'fake:hallucinated_ref_999']
      : ['domain:career'];
    return {
      text: JSON.stringify({
        headline: 'Measured Clarity for Structured Career Moves',
        overview:
          'Your current Vimshottari period blends structured discernment with steady lunar pacing today. Prioritize tangible deliverables while keeping larger negotiations well-documented.',
        activeLensGuidance:
          'Through the Job & Career Move lens, favor structured preparation during supportive morning Horas and keep contracts crisp.',
        practicalGuidance: [
          'Draft key proposals during daytime supportive planetary Horas.',
          'Hold off on rushing unverified agreements during Rahu Kaal.',
        ],
        supportiveWindows: [
          {
            label: 'Morning Focus Window',
            timingWindow: '09:30 – 11:30',
            guidance: 'Constructive alignment for reviewing role scope and outreach.',
            citedRefs,
          },
        ],
        watchfulWindows: [
          {
            label: 'Rahu Kaal Caution',
            timingWindow: 'Rahu Kaal window',
            guidance: 'Avoid hurried commitments; verify details calmly.',
            citedRefs,
          },
        ],
        citedRefs,
      }),
    };
  };

  const mockRuntimeResolver = async () => ({
    apiKey: 'mock-offline-key',
    consultationModel: 'deepseek/deepseek-chat-v3-0324',
    utilityModel: 'deepseek/deepseek-chat-v3-0324',
  });

  // 4A. Daily generation without digest (missing DB tables -> fallback)
  const daily1 = await generateTimeTrackerAlmanac({
    resolution,
    userId: 'user-phase3-test',
    location: londonLocation,
    horizonKind: 'daily',
    focusedDateIso: '2026-12-16',
    intentLensId: 'job',
    profileLifeContextRaw: { career_mode: 'job_salaried', career_role: 'Engineering Lead' },
    skipUserLivingContextFetch: true,
    supabaseClient: missingDb,
    runtimeResolver: mockRuntimeResolver,
    completionRunner: mockRunner,
  });

  assert.equal(llmCalls, 1);
  assert.equal(missingDb.getBalance(), 85); // 100 - 15
  assert.equal(daily1.reading.cacheHit, false);
  assert.equal(daily1.reading.creditCharged, 15);
  assert.equal(daily1.reading.digestStatus, 'digest_unavailable_using_deterministic_context');
  assert.ok(!daily1.reading.sourceAttribution.includes('Enriched with Working Notes'));
  assert.ok(daily1.reading.lifeContextApplied);
  assert.ok(!daily1.reading.citedRefs.includes('fake:hallucinated_ref_999'), 'Hallucinated ref must be stripped');
  assert.ok(daily1.reading.citedRefs.includes('domain:career'));
  assert.ok(capturedUserPrompt.length < 12_000, `Prompt too large: ${capturedUserPrompt.length}`);
  assert.ok(!capturedUserPrompt.includes('natalTruthDossier'), 'Must never dump raw dossier');
  assert.ok(capturedUserPrompt.includes('Engineering Lead'), 'Must apply sanitized life_context_json');
  assert.ok(capturedSystemPrompt.includes('ZERO fear-mongering'), 'System voice/safety check');
  console.log(`[PASS] 3. Bounded prompt (${capturedUserPrompt.length} chars) + hallucinated ref stripped + fallback OK.`);

  // 4B. Cache hit costs 0 credits and 0 LLM calls
  const dailyCached = await generateTimeTrackerAlmanac({
    resolution,
    userId: 'user-phase3-test',
    location: londonLocation,
    horizonKind: 'daily',
    focusedDateIso: '2026-12-16',
    intentLensId: 'job',
    profileLifeContextRaw: { career_mode: 'job_salaried', career_role: 'Engineering Lead' },
    skipUserLivingContextFetch: true,
    supabaseClient: missingDb,
    runtimeResolver: mockRuntimeResolver,
    completionRunner: mockRunner,
  });
  assert.equal(llmCalls, 1, 'Cache hit must not invoke LLM');
  assert.equal(missingDb.getBalance(), 85, 'Cache hit must not deduct credits');
  assert.equal(dailyCached.reading.cacheHit, true);
  assert.equal(dailyCached.reading.creditCharged, 0);

  // 4C. Cache invalidation when Intent Lens changes
  const dailyMoney = await generateTimeTrackerAlmanac({
    resolution,
    userId: 'user-phase3-test',
    location: londonLocation,
    horizonKind: 'daily',
    focusedDateIso: '2026-12-16',
    intentLensId: 'money',
    profileLifeContextRaw: { career_mode: 'job_salaried', career_role: 'Engineering Lead' },
    skipUserLivingContextFetch: true,
    supabaseClient: missingDb,
    runtimeResolver: mockRuntimeResolver,
    completionRunner: mockRunner,
  });
  assert.equal(llmCalls, 2);
  assert.notEqual(dailyMoney.reading.cacheKey, daily1.reading.cacheKey);
  assert.equal(missingDb.getBalance(), 70);

  // 4D. Cache invalidation when focusedDateIso changes
  const dailyNextDay = await generateTimeTrackerAlmanac({
    resolution,
    userId: 'user-phase3-test',
    location: londonLocation,
    horizonKind: 'daily',
    focusedDateIso: '2026-12-17',
    intentLensId: 'job',
    profileLifeContextRaw: { career_mode: 'job_salaried', career_role: 'Engineering Lead' },
    skipUserLivingContextFetch: true,
    supabaseClient: missingDb,
    runtimeResolver: mockRuntimeResolver,
    completionRunner: mockRunner,
  });
  assert.equal(llmCalls, 3);
  assert.notEqual(dailyNextDay.reading.cacheKey, daily1.reading.cacheKey);
  assert.equal(missingDb.getBalance(), 55);

  // 4E. Cache invalidation when life_context_json changes + populated Digest enrichment
  const dailyChangedLifeCtx = await generateTimeTrackerAlmanac({
    resolution,
    userId: 'user-phase3-test',
    location: londonLocation,
    horizonKind: 'daily',
    focusedDateIso: '2026-12-16',
    intentLensId: 'job',
    profileLifeContextRaw: { career_mode: 'business_owner', career_role: 'Founder' },
    skipUserLivingContextFetch: true,
    supabaseClient: missingDb,
    runtimeResolver: mockRuntimeResolver,
    completionRunner: mockRunner,
    customDigestProvider: async () => ({
      digestVersion: 'v2',
      natalHighlights: ['Natal strength in 10th house'],
      timingHighlights: ['Favorable leadership window'],
      workingNotesExcerpts: [],
    }),
  });
  assert.equal(llmCalls, 4);
  assert.notEqual(dailyChangedLifeCtx.reading.cacheKey, daily1.reading.cacheKey);
  assert.equal(dailyChangedLifeCtx.reading.digestStatus, 'available');
  assert.ok(dailyChangedLifeCtx.reading.sourceAttribution.includes('Enriched with Working Notes'));
  assert.equal(missingDb.getBalance(), 40);
  console.log('[PASS] 4. Cache hit (0 credits) + cache invalidation across lens/date/life_context/digest verified.');

  // 5. Weekly & Monthly Almanac horizons
  injectHallucinatedRef = false;
  const weeklyRes = await generateTimeTrackerAlmanac({
    resolution,
    userId: 'user-phase3-test',
    location: londonLocation,
    horizonKind: 'weekly',
    focusedDateIso: '2026-12-16',
    intentLensId: 'business',
    profileLifeContextRaw: { career_mode: 'business_owner' },
    skipUserLivingContextFetch: true,
    supabaseClient: missingDb,
    runtimeResolver: mockRuntimeResolver,
    completionRunner: mockRunner,
  });
  assert.equal(weeklyRes.reading.horizonKind, 'weekly');
  assert.equal(weeklyRes.reading.periodKey, '2026-12-14..2026-12-20');
  assert.equal(missingDb.getBalance(), 25);

  const monthlyRes = await generateTimeTrackerAlmanac({
    resolution,
    userId: 'user-phase3-test',
    location: londonLocation,
    horizonKind: 'monthly',
    focusedDateIso: '2026-12-16',
    intentLensId: 'money',
    profileLifeContextRaw: { career_mode: 'business_owner' },
    skipUserLivingContextFetch: true,
    supabaseClient: missingDb,
    runtimeResolver: mockRuntimeResolver,
    completionRunner: mockRunner,
  });
  assert.equal(monthlyRes.reading.horizonKind, 'monthly');
  assert.equal(monthlyRes.reading.periodKey, '2026-12');
  assert.equal(missingDb.getBalance(), 10);
  console.log('[PASS] 5. Weekly and Monthly Almanac synthesis verified.');

  // 6. Safety Guardrail Rejection + Atomic Credit Refund
  const refundDb = createMockSupabase({ initialCredits: 50, simulateMissingDigestAndCacheTables: true });
  await assert.rejects(
    () =>
      generateTimeTrackerAlmanac({
        resolution,
        userId: 'user-phase3-test',
        location: londonLocation,
        horizonKind: 'daily',
        focusedDateIso: '2026-12-18',
        intentLensId: 'money',
        skipUserLivingContextFetch: true,
        supabaseClient: refundDb,
        runtimeResolver: mockRuntimeResolver,
        completionRunner: async () => ({
          text: JSON.stringify({
            headline: 'Guaranteed Profit Day',
            overview:
              'There is an 88% probability of unexpected windfall today if you buy a yellow sapphire.',
            citedRefs: [],
          }),
        }),
      }),
    (err: unknown) => err instanceof AlmanacSafetyValidationError
  );
  assert.equal(refundDb.getBalance(), 50, 'Credits MUST be refunded when safety guardrail rejects output');

  // 7. LLM Error -> Atomic Credit Refund
  await assert.rejects(
    () =>
      generateTimeTrackerAlmanac({
        resolution,
        userId: 'user-phase3-test',
        location: londonLocation,
        horizonKind: 'daily',
        focusedDateIso: '2026-12-19',
        intentLensId: 'all',
        skipUserLivingContextFetch: true,
        supabaseClient: refundDb,
        runtimeResolver: mockRuntimeResolver,
        completionRunner: async () => {
          throw new Error('Simulated OpenRouter 503 outage');
        },
      }),
    /Simulated OpenRouter 503 outage/
  );
  assert.equal(refundDb.getBalance(), 50, 'Credits MUST be refunded when LLM fails');

  // 8. Insufficient credits -> throws BEFORE calling LLM
  const lowCreditDb = createMockSupabase({ initialCredits: 5, simulateMissingDigestAndCacheTables: true });
  let touchedLlm = false;
  await assert.rejects(
    () =>
      generateTimeTrackerAlmanac({
        resolution,
        userId: 'user-phase3-test',
        location: londonLocation,
        horizonKind: 'daily',
        focusedDateIso: '2026-12-20',
        intentLensId: 'all',
        skipUserLivingContextFetch: true,
        supabaseClient: lowCreditDb,
        runtimeResolver: mockRuntimeResolver,
        completionRunner: async () => {
          touchedLlm = true;
          return { text: '{}' };
        },
      }),
    (err: unknown) => err instanceof AlmanacInsufficientCreditsError
  );
  assert.equal(touchedLlm, false, 'Must never invoke LLM when credits are insufficient');
  assert.equal(lowCreditDb.getBalance(), 5);
  console.log('[PASS] 6–7. Atomic credit refunds on safety rejection & LLM outage + 402 pre-check verified.');

  // 9. Express Supertest Security Checks (Preview / Unauthenticated lockout)
  const app = createExpressApp();
  const postUnauth = await request(app)
    .post('/api/time-tracker/profiles/chris4/almanac')
    .send({ horizonKind: 'daily', date: '2026-12-16', intentLensId: 'job' });
  assert.ok([401, 503].includes(postUnauth.status), `Expected 401/503, got ${postUnauth.status}`);

  const getUnauth = await request(app)
    .get('/api/time-tracker/profiles/chris4/almanac?horizonKind=daily');
  assert.ok([401, 503].includes(getUnauth.status), `Expected 401/503, got ${getUnauth.status}`);
  console.log(`[PASS] 8. Express Supertest Almanac preview/unauthenticated lockout (${postUnauth.status}) verified.`);

  // Quick sanity on buildTimeTrackerAlmanacPrompt symbol export
  assert.equal(typeof buildTimeTrackerAlmanacPrompt, 'function');
  console.log('=== ALL TIME TRACKER PHASE 3 CHECKS PASSED ($0 LLM spend) ===');
}

main().catch((err) => {
  console.error('[FAIL] Time Tracker Phase 3 verification failed:', err);
  process.exit(1);
});
```
<!-- SCRIPT_SOURCE_END path="scripts/verifyTimeTrackerPhase3.ts" bytes="21700" -->

### [S5-06] `scripts/verifyWorkingNotesBulkIo.ts` (`ON_DEMAND`)
**Bytes:** `42,531` | **Lines:** `1,080` | **SHA-256:** `341637422a2a2f9b4768a92d404c7dad2e5095df3943c64a5dc72aac0fd1a288`

<!-- SCRIPT_SOURCE_START path="scripts/verifyWorkingNotesBulkIo.ts" anchor="S5-06" tier="ON_DEMAND" sha256="341637422a2a2f9b4768a92d404c7dad2e5095df3943c64a5dc72aac0fd1a288" bytes="42531" lines="1080" line_endings="LF" trailing_newline="true" utf8_bom="false" fence="```" -->
```ts
/**
 * Offline Acceptance Verification Suite — Bulk Analytical Lens Library Import/Export
 *
 * Verifies:
 *  1. Runtime Purity & Query Discipline:
 *     - Zero `node:*` built-in imports in `lib/workingNotesTypes.ts`, `server/services/workingNotes/`,
 *       and `server/routes/adminWorkingNotes.ts`.
 *     - Zero `select('*')` queries during export, dry-run preview, and committed import.
 *     - Zero OpenRouter/LLM calls or credit RPC invocations.
 *  2. Bulk Export (`GET /api/admin/working-notes/lenses/export`):
 *     - Exports both active and inactive lenses under `cosmiccouncil_analytical_lens_library.1.0`.
 *     - Preserves portable definition fields and excludes DB/history/credential/chart fields.
 *  3. Export -> Import Round-Trip:
 *     - Unmodified export re-imported via dry-run and commit classifies every lens `unchanged`,
 *       increments 0 versions, leaves `previous_versions` untouched, and executes 0 upserts.
 *  4. Mixed Batch (`create`, `update`, `unchanged`), Non-Deletion, Broad Sources, Empty System Prompt,
 *     25-Snapshot Cap & Rollback Compatibility.
 *  5. Strict Validation & All-or-Nothing Atomicity:
 *     - Empty `user_prompt_template`, unknown digest path, retired model ID, duplicate sanitized slugs,
 *       mixed valid+invalid batch rejection (`400`), and simulated `.upsert()` DB failure rollback safety.
 *  6. Stale-Preview Concurrency (`409` on version bump / deletion / slug creation) &
 *     Admin Authorization (`403 ADMIN_LAB_FORBIDDEN` + `Cache-Control: private, no-store`).
 *
 * ZERO live DB calls, ZERO OpenRouter/LLM calls, ZERO queue dispatches.
 */

import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import {
  ANALYTICAL_LENS_LIBRARY_FORMAT_VERSION,
  WORKING_NOTE_CONTEXT_WARNING_TOKENS,
  type AnalyticalLensImportResult,
  type AnalyticalLensLibraryExportPayload,
  type AnalyticalLensRecord,
  type LensVersionSnapshot,
} from '../lib/workingNotesTypes';
import { DEFAULT_OPENROUTER_MODEL, RETIRED_OPENROUTER_MODEL_IDS } from '../lib/modelDefaults';
import adminWorkingNotesRouter from '../server/routes/adminWorkingNotes';
import {
  LENS_COLS,
  rollbackAnalyticalLens,
  setWorkingNotesRepositorySupabaseOverrideForTest,
} from '../server/services/workingNotes/repository';

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) {
    throw new Error(`BULK IO VERIFICATION FAILED: ${msg}`);
  }
}

function scanFilesForPattern(targets: string[], pattern: RegExp): string[] {
  const hits: string[] = [];
  for (const target of targets) {
    if (!fs.existsSync(target)) continue;
    const stat = fs.statSync(target);
    if (stat.isDirectory()) {
      for (const entry of fs.readdirSync(target, { withFileTypes: true })) {
        hits.push(...scanFilesForPattern([path.join(target, entry.name)], pattern));
      }
    } else if (target.endsWith('.ts') || target.endsWith('.tsx')) {
      const content = fs.readFileSync(target, 'utf8');
      if (pattern.test(content)) {
        hits.push(target);
      }
    }
  }
  return hits;
}

function cloneJson<T>(val: T): T {
  return JSON.parse(JSON.stringify(val)) as T;
}

interface MockBulkSupabaseOptions {
  lenses?: AnalyticalLensRecord[];
}

function createMockSupabase(options: MockBulkSupabaseOptions) {
  const lenses: AnalyticalLensRecord[] = cloneJson(options.lenses ?? []);
  const recordedSelects: Array<{ table: string; columns: string }> = [];
  const recordedRpcs: string[] = [];
  let upsertCallCount = 0;
  let simulateNextUpsertFailure = false;
  let lensSeq = 1;

  function makeTableBuilder(table: string) {
    let op: 'select' | 'insert' | 'update' | 'upsert' | 'delete' = 'select';
    let selectCols = '*';
    let insertPayload: Record<string, unknown> | null = null;
    let updatePayload: Record<string, unknown> | null = null;
    let upsertRows: Array<Record<string, unknown>> | null = null;
    let upsertOnConflict = '';
    const eqFilters: Array<[string, unknown]> = [];
    let orderSpecs: Array<{ col: string; asc: boolean }> = [];
    let limitCount: number | null = null;

    const execute = async (expectSingleMode: 'many' | 'maybeSingle' | 'single') => {
      if (op === 'select') {
        recordedSelects.push({ table, columns: selectCols });
        let rows: Array<Record<string, unknown>> = [];
        if (table === 'analytical_lenses') {
          rows = lenses.map((l) => cloneJson(l) as unknown as Record<string, unknown>);
        }
        for (const [k, v] of eqFilters) {
          rows = rows.filter((r) => r[k] === v);
        }
        if (orderSpecs.length > 0) {
          rows.sort((a, b) => {
            for (const { col, asc } of orderSpecs) {
              const av = a[col] ?? '';
              const bv = b[col] ?? '';
              if (av !== bv) {
                return (av < bv ? -1 : 1) * (asc ? 1 : -1);
              }
            }
            return 0;
          });
        }
        if (limitCount !== null) {
          rows = rows.slice(0, limitCount);
        }
        if (expectSingleMode === 'maybeSingle') {
          return { data: rows[0] ?? null, error: null };
        }
        if (expectSingleMode === 'single') {
          return rows[0]
            ? { data: rows[0], error: null }
            : { data: null, error: { code: 'PGRST116', message: 'Not found' } };
        }
        return { data: rows, error: null };
      }

      if (op === 'insert' && table === 'analytical_lenses' && insertPayload) {
        const now = new Date().toISOString();
        const created: AnalyticalLensRecord = {
          id: `00000000-0000-4000-9000-${String(lensSeq++).padStart(12, '0')}`,
          slug: String(insertPayload.slug),
          name: String(insertPayload.name),
          description: String(insertPayload.description ?? ''),
          scope_classification: insertPayload.scope_classification as AnalyticalLensRecord['scope_classification'],
          source_spec_json: cloneJson(
            insertPayload.source_spec_json as AnalyticalLensRecord['source_spec_json']
          ),
          system_prompt: String(insertPayload.system_prompt ?? ''),
          user_prompt_template: String(insertPayload.user_prompt_template ?? ''),
          model_id: (insertPayload.model_id as string | null) ?? null,
          model_params_json: cloneJson(
            (insertPayload.model_params_json as AnalyticalLensRecord['model_params_json']) ?? {}
          ),
          is_active: insertPayload.is_active !== false,
          sort_order: Number(insertPayload.sort_order ?? 100),
          version: Number(insertPayload.version ?? 1),
          previous_versions: cloneJson(
            (insertPayload.previous_versions as AnalyticalLensRecord['previous_versions']) ?? []
          ),
          updated_by: (insertPayload.updated_by as string | null) ?? null,
          created_at: now,
          updated_at: now,
        };
        if (lenses.some((l) => l.slug === created.slug)) {
          return {
            data: null,
            error: { code: '23505', message: 'duplicate key value violates unique constraint' },
          };
        }
        lenses.push(created);
        return { data: cloneJson(created), error: null };
      }

      if (op === 'update' && table === 'analytical_lenses' && updatePayload) {
        const idEq = eqFilters.find(([k]) => k === 'id')?.[1];
        const idx = lenses.findIndex((l) => l.id === idEq);
        if (idx === -1) {
          return { data: null, error: { code: 'PGRST116', message: 'Lens not found' } };
        }
        const next = cloneJson({ ...lenses[idx], ...updatePayload }) as AnalyticalLensRecord;
        lenses[idx] = next;
        return { data: cloneJson(next), error: null };
      }

      if (op === 'upsert' && table === 'analytical_lenses' && upsertRows) {
        recordedSelects.push({ table, columns: selectCols });
        upsertCallCount += 1;

        if (simulateNextUpsertFailure) {
          simulateNextUpsertFailure = false;
          return {
            data: null,
            error: { code: 'XX000', message: 'Simulated atomic PostgREST upsert failure' },
          };
        }

        const conflictCol = upsertOnConflict || 'slug';
        // Apply atomically onto a working copy first so failure simulation leaves 0 partial state
        const nextTable = cloneJson(lenses);
        const applied: AnalyticalLensRecord[] = [];

        for (const rawRow of upsertRows) {
          const row = cloneJson(rawRow) as unknown as AnalyticalLensRecord;
          const existingIdx = nextTable.findIndex(
            (l) => (l as unknown as Record<string, unknown>)[conflictCol] === rawRow[conflictCol]
          );
          if (existingIdx >= 0) {
            nextTable[existingIdx] = row;
          } else {
            nextTable.push(row);
          }
          applied.push(cloneJson(row));
        }

        lenses.length = 0;
        lenses.push(...nextTable);
        return { data: applied, error: null };
      }

      if (op === 'delete' && table === 'analytical_lenses') {
        const idEq = eqFilters.find(([k]) => k === 'id')?.[1];
        const idx = lenses.findIndex((l) => l.id === idEq);
        if (idx !== -1) lenses.splice(idx, 1);
        return { data: null, error: null };
      }

      return { data: null, error: { code: 'UNSUPPORTED_MOCK', message: `Unsupported ${op} on ${table}` } };
    };

    const builder: any = {
      select(cols: string) {
        selectCols = cols;
        return builder;
      },
      insert(payload: Record<string, unknown>) {
        op = 'insert';
        insertPayload = payload;
        return builder;
      },
      update(payload: Record<string, unknown>) {
        op = 'update';
        updatePayload = payload;
        return builder;
      },
      upsert(rows: Array<Record<string, unknown>>, opts?: { onConflict?: string }) {
        op = 'upsert';
        upsertRows = rows;
        upsertOnConflict = opts?.onConflict ?? '';
        return builder;
      },
      delete() {
        op = 'delete';
        return builder;
      },
      eq(col: string, val: unknown) {
        eqFilters.push([col, val]);
        return builder;
      },
      order(col: string, opts?: { ascending?: boolean }) {
        orderSpecs.push({ col, asc: opts?.ascending !== false });
        return builder;
      },
      limit(n: number) {
        limitCount = n;
        return builder;
      },
      maybeSingle() {
        return execute('maybeSingle');
      },
      single() {
        return execute('single');
      },
      then(resolve: (val: unknown) => void, reject?: (err: unknown) => void) {
        return execute('many').then(resolve, reject);
      },
    };
    return builder;
  }

  return {
    lenses,
    recordedSelects,
    recordedRpcs,
    getUpsertCallCount: () => upsertCallCount,
    resetUpsertCallCount: () => {
      upsertCallCount = 0;
    },
    triggerNextUpsertFailure: () => {
      simulateNextUpsertFailure = true;
    },
    client: {
      from(table: string) {
        return makeTableBuilder(table);
      },
      async rpc(fnName: string) {
        recordedRpcs.push(fnName);
        return { data: null, error: { code: '42883', message: `Unexpected RPC call ${fnName}` } };
      },
    } as any,
  };
}

async function dispatchRouterRequest(params: {
  router: express.Router;
  method: 'GET' | 'POST';
  url: string;
  body?: unknown;
  isAdmin?: boolean;
}): Promise<{ status: number; headers: Record<string, string>; body: any }> {
  const app = express();
  app.use(express.json({ limit: '12mb' }));
  app.use((req: any, _res, next) => {
    req.appUser = {
      id: 'admin-bulk-verifier',
      email: 'admin@cosmiccouncil.pro',
      is_admin: params.isAdmin !== false,
    };
    next();
  });
  app.use('/api/admin/working-notes', params.router);

  return new Promise((resolve, reject) => {
    const server = app.listen(0, '127.0.0.1', async () => {
      try {
        const addr = server.address() as { port: number };
        const res = await fetch(`http://127.0.0.1:${addr.port}/api/admin/working-notes${params.url}`, {
          method: params.method,
          headers: params.body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
          body: params.body !== undefined ? JSON.stringify(params.body) : undefined,
        });
        const headers: Record<string, string> = {};
        res.headers.forEach((v, k) => {
          headers[k.toLowerCase()] = v;
        });
        const text = await res.text();
        const parsed = text ? JSON.parse(text) : null;
        resolve({ status: res.status, headers, body: parsed });
      } catch (err) {
        reject(err);
      } finally {
        server.close();
      }
    });
  });
}

function makeSeedSnapshot(version: number, name: string): LensVersionSnapshot {
  return {
    version,
    name,
    description: `Snapshot v${version}`,
    scope_classification: 'natal_only',
    source_spec_json: {
      selectedPaths: ['natal.classicalDossier.ascendant'],
      includeAvailabilityFlags: true,
    },
    system_prompt: `System prompt v${version}`,
    user_prompt_template: `Analyze {{chart_label}} v${version}`,
    model_id: DEFAULT_OPENROUTER_MODEL,
    model_params_json: {},
    archived_at: '2026-12-01T00:00:00.000Z',
  };
}

async function run() {
  const startedAt = Date.now();
  const root = process.cwd();

  // --------------------------------------------------------------------------
  // 1. Runtime Purity & Static Discipline
  // --------------------------------------------------------------------------
  const nodeViolations = scanFilesForPattern(
    [
      path.resolve(root, 'lib/workingNotesTypes.ts'),
      path.resolve(root, 'server/services/workingNotes'),
      path.resolve(root, 'server/routes/adminWorkingNotes.ts'),
    ],
    /(?:from\s+['"]node:|require\(['"]node:)/
  );
  assert(
    nodeViolations.length === 0,
    `Forbidden node:* imports detected in: ${nodeViolations.join(', ')}`
  );
  console.log('[1/6] Web-purity (0 node:* imports in lib/workingNotesTypes, workingNotes service, adminWorkingNotes) verified.');

  // Seed initial analytical lenses
  const seededHistory25: LensVersionSnapshot[] = Array.from({ length: 25 }, (_, i) =>
    makeSeedSnapshot(25 - i, `Seed History ${25 - i}`)
  );

  const initialLenses: AnalyticalLensRecord[] = [
    {
      id: '11111111-1111-4111-8111-111111111111',
      slug: 'lagna-core',
      name: 'Lagna Core Architecture',
      description: 'Foundational ascendant assessment',
      scope_classification: 'natal_only',
      source_spec_json: {
        selectedPaths: ['natal.classicalDossier.ascendant'],
        includeAvailabilityFlags: true,
      },
      system_prompt: 'Ground strictly in Ascendant JSON.',
      user_prompt_template: 'Analyze Lagna for {{chart_label}}:\n{{source_json}}',
      model_id: DEFAULT_OPENROUTER_MODEL,
      model_params_json: { temperature: 0.2, maxTokens: 2048 },
      is_active: true,
      sort_order: 10,
      version: 26,
      previous_versions: seededHistory25,
      updated_by: 'admin-seed-secret-uid',
      created_at: '2026-11-01T00:00:00.000Z',
      updated_at: '2026-12-01T00:00:00.000Z',
    },
    {
      id: '22222222-2222-4222-8222-222222222222',
      slug: 'inactive-dasha-draft',
      name: 'Inactive Dasha Draft',
      description: 'Paused timing template',
      scope_classification: 'timing_dependent',
      source_spec_json: {
        selectedPaths: ['timing.chronologicalIntelligence.activeIntervals'],
        includeAvailabilityFlags: true,
      },
      system_prompt: '',
      user_prompt_template: 'Summarize active Dasha stack:\n{{source_json}}',
      model_id: null,
      model_params_json: {}, // equivalent to { disableReasoning: false }
      is_active: false,
      sort_order: 20,
      version: 3,
      previous_versions: [makeSeedSnapshot(2, 'Inactive v2'), makeSeedSnapshot(1, 'Inactive v1')],
      updated_by: 'admin-seed-secret-uid',
      created_at: '2026-11-05T00:00:00.000Z',
      updated_at: '2026-12-05T00:00:00.000Z',
    },
    {
      id: '33333333-3333-4333-8333-333333333333',
      slug: 'omitted-untouched-lens',
      name: 'Untouched Existing Lens',
      description: 'Must survive partial library imports intact',
      scope_classification: 'natal_only',
      source_spec_json: {
        selectedPaths: ['natal.epistemicFoundation.identity'],
        includeAvailabilityFlags: true,
      },
      system_prompt: 'Keep intact.',
      user_prompt_template: 'Identity check:\n{{source_json}}',
      model_id: null,
      model_params_json: {},
      is_active: true,
      sort_order: 30,
      version: 1,
      previous_versions: [],
      updated_by: null,
      created_at: '2026-11-10T00:00:00.000Z',
      updated_at: '2026-11-10T00:00:00.000Z',
    },
  ];

  const mockDb = createMockSupabase({ lenses: initialLenses });
  setWorkingNotesRepositorySupabaseOverrideForTest(mockDb.client);
  const originalFetch = globalThis.fetch;
  const externalFetchUrls: string[] = [];
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const urlStr = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    if (!urlStr.startsWith('http://127.0.0.1:')) {
      externalFetchUrls.push(urlStr);
      throw new Error(`Unexpected external fetch call during offline Bulk IO test: ${urlStr}`);
    }
    return originalFetch(input, init);
  }) as typeof fetch;

  try {
    // ------------------------------------------------------------------------
    // 2. Bulk Export Verification
    // ------------------------------------------------------------------------
    const exportRes = await dispatchRouterRequest({
      router: adminWorkingNotesRouter,
      method: 'GET',
      url: '/lenses/export',
    });
    assert(exportRes.status === 200, `GET /lenses/export expected 200, got ${exportRes.status}`);
    assert(
      exportRes.headers['cache-control'] === 'private, no-store',
      'GET /lenses/export must set Cache-Control: private, no-store'
    );

    const exported = exportRes.body as AnalyticalLensLibraryExportPayload;
    assert(
      exported.formatVersion === ANALYTICAL_LENS_LIBRARY_FORMAT_VERSION,
      `Unexpected export formatVersion: ${exported.formatVersion}`
    );
    assert(exported.lensCount === 3 && exported.lenses.length === 3, 'Export must include both active and inactive lenses');

    const exportedActive = exported.lenses.find((l) => l.slug === 'lagna-core');
    const exportedInactive = exported.lenses.find((l) => l.slug === 'inactive-dasha-draft');
    assert(exportedActive && exportedActive.is_active === true, 'Active lens missing from export');
    assert(exportedInactive && exportedInactive.is_active === false, 'Inactive lens missing from export');
    assert(
      exportedActive.model_id === DEFAULT_OPENROUTER_MODEL &&
        exportedActive.model_params_json.temperature === 0.2 &&
        exportedActive.sort_order === 10,
      'Exported fields mismatch'
    );

    for (const item of exported.lenses) {
      const rec = item as unknown as Record<string, unknown>;
      for (const forbidden of ['id', 'previous_versions', 'updated_by', 'created_at', 'updated_at']) {
        assert(!(forbidden in rec), `Export must exclude internal DB field "${forbidden}"`);
      }
      assert('slug' in rec && 'name' in rec && 'description' in rec, 'Missing identity fields');
      assert('source_spec_json' in rec && 'system_prompt' in rec && 'user_prompt_template' in rec, 'Missing prompt/source fields');
      assert('model_id' in rec && 'model_params_json' in rec && 'is_active' in rec && 'sort_order' in rec, 'Missing config fields');
    }
    console.log('[2/6] Bulk Export (active + inactive lenses, portable schema, excluded internal fields) verified.');

    // ------------------------------------------------------------------------
    // 3. Full Export -> Import Round-Trip (Unchanged, 0 Version Bumps, 0 Upserts)
    // ------------------------------------------------------------------------
    mockDb.resetUpsertCallCount();
    const roundTripDry = await dispatchRouterRequest({
      router: adminWorkingNotesRouter,
      method: 'POST',
      url: '/lenses/import',
      body: { ...exported, dryRun: true },
    });
    assert(roundTripDry.status === 200, `Round-trip dry-run expected 200, got ${roundTripDry.status}`);
    const dryBody = roundTripDry.body as AnalyticalLensImportResult;
    assert(
      dryBody.dryRun === true &&
        dryBody.committed === false &&
        dryBody.hasErrors === false &&
        dryBody.summary.create === 0 &&
        dryBody.summary.update === 0 &&
        dryBody.summary.unchanged === 3 &&
        dryBody.summary.error === 0,
      `Round-trip dry-run summary mismatch: ${JSON.stringify(dryBody.summary)}`
    );

    const beforeRoundTripSnapshot = cloneJson(mockDb.lenses);
    const roundTripCommit = await dispatchRouterRequest({
      router: adminWorkingNotesRouter,
      method: 'POST',
      url: '/lenses/import',
      body: {
        ...exported,
        dryRun: false,
        concurrencyToken: dryBody.concurrencyToken,
      },
    });
    assert(roundTripCommit.status === 200, `Round-trip commit expected 200, got ${roundTripCommit.status}`);
    const commitBody = roundTripCommit.body as AnalyticalLensImportResult;
    assert(
      commitBody.committed === false &&
        commitBody.summary.unchanged === 3 &&
        commitBody.summary.create === 0 &&
        commitBody.summary.update === 0,
      'Unchanged round-trip commit should report committed: false and 0 mutations'
    );
    assert(mockDb.getUpsertCallCount() === 0, `Expected 0 upserts on unchanged round-trip, got ${mockDb.getUpsertCallCount()}`);
    assert(
      JSON.stringify(mockDb.lenses) === JSON.stringify(beforeRoundTripSnapshot),
      'Unchanged round-trip modified DB lenses or previous_versions'
    );
    console.log('[3/6] Full Export -> Import round-trip (all unchanged, 0 version bumps, 0 upserts) verified.');

    // ------------------------------------------------------------------------
    // 4. Create + Update + Unchanged + Non-Deletion + Rollback Compatibility
    // ------------------------------------------------------------------------
    const mixedBatchPayload = {
      formatVersion: ANALYTICAL_LENS_LIBRARY_FORMAT_VERSION,
      lenses: [
        // CREATE: broad selection + empty system_prompt
        {
          slug: 'Whole Chart Broad Audit', // tests sanitization -> 'whole-chart-broad-audit'
          name: 'Whole Chart Broad Audit',
          description: 'Broad natal+timing lens with empty system prompt',
          source_spec_json: { selectedPaths: ['natal', 'timing'], includeAvailabilityFlags: true },
          system_prompt: '',
          user_prompt_template: 'Synthesize {{chart_label}} on {{target_date_iso}}:\n{{source_json}}',
          model_id: null,
          model_params_json: {},
          is_active: true,
          sort_order: 5,
        },
        // UPDATE: lagna-core (currently v26 with 25 snapshots)
        {
          slug: 'lagna-core',
          name: 'Lagna Core Architecture vNext',
          description: 'Updated description',
          source_spec_json: {
            selectedPaths: ['natal.classicalDossier.ascendant', 'natal.epistemicFoundation.birthTimeAndBoundarySensitivity'],
            includeAvailabilityFlags: true,
          },
          system_prompt: 'Updated Lagna system guidance.',
          user_prompt_template: 'Updated template for {{chart_label}}:\n{{source_json}}',
          model_id: DEFAULT_OPENROUTER_MODEL,
          model_params_json: { temperature: 0.2, maxTokens: 2048 },
          is_active: true,
          sort_order: 10,
        },
        // UNCHANGED: inactive-dasha-draft with cosmetic { disableReasoning: false } vs DB {}
        {
          slug: 'inactive-dasha-draft',
          name: 'Inactive Dasha Draft',
          description: 'Paused timing template',
          source_spec_json: {
            selectedPaths: ['timing.chronologicalIntelligence.activeIntervals'],
            includeAvailabilityFlags: true,
          },
          system_prompt: '',
          user_prompt_template: 'Summarize active Dasha stack:\n{{source_json}}',
          model_id: null,
          model_params_json: { disableReasoning: false },
          is_active: false,
          sort_order: 20,
        },
        // NOTE: 'omitted-untouched-lens' intentionally omitted
      ],
    };

    const mixedPreviewRes = await dispatchRouterRequest({
      router: adminWorkingNotesRouter,
      method: 'POST',
      url: '/lenses/import',
      body: { ...mixedBatchPayload, dryRun: true },
    });
    assert(mixedPreviewRes.status === 200, 'Mixed batch dry-run failed');
    const mixedPreview = mixedPreviewRes.body as AnalyticalLensImportResult;
    assert(
      !mixedPreview.hasErrors &&
        mixedPreview.summary.create === 1 &&
        mixedPreview.summary.update === 1 &&
        mixedPreview.summary.unchanged === 1,
      `Mixed batch preview summary mismatch: ${JSON.stringify(mixedPreview.summary)}`
    );

    const createPreviewItem = mixedPreview.items.find((i) => i.classification === 'create');
    assert(
      createPreviewItem &&
        createPreviewItem.slug === 'whole-chart-broad-audit' &&
        createPreviewItem.scopeClassification === 'timing_dependent' &&
        createPreviewItem.warnings.some((w) => w.includes(WORKING_NOTE_CONTEXT_WARNING_TOKENS.toLocaleString())),
      'Create item should derive timing_dependent and include 400,000-token broad source warning'
    );

    const updatePreviewItem = mixedPreview.items.find((i) => i.slug === 'lagna-core');
    assert(
      updatePreviewItem &&
        updatePreviewItem.classification === 'update' &&
        updatePreviewItem.existingVersion === 26 &&
        updatePreviewItem.nextVersion === 27 &&
        updatePreviewItem.changedFields.includes('name') &&
        updatePreviewItem.changedFields.includes('source_spec_json') &&
        updatePreviewItem.changedFields.includes('system_prompt'),
      `Update preview item mismatch: ${JSON.stringify(updatePreviewItem)}`
    );

    const untouchedBefore = cloneJson(
      mockDb.lenses.find((l) => l.slug === 'omitted-untouched-lens')!
    );
    const unchangedBefore = cloneJson(
      mockDb.lenses.find((l) => l.slug === 'inactive-dasha-draft')!
    );

    mockDb.resetUpsertCallCount();
    const mixedCommitRes = await dispatchRouterRequest({
      router: adminWorkingNotesRouter,
      method: 'POST',
      url: '/lenses/import',
      body: {
        ...mixedBatchPayload,
        dryRun: false,
        expectedVersions: mixedPreview.concurrencyToken.expectedVersions,
        expectedAbsentSlugs: mixedPreview.concurrencyToken.expectedAbsentSlugs,
      },
    });
    assert(mixedCommitRes.status === 200, `Mixed batch commit expected 200, got ${mixedCommitRes.status}`);
    const mixedCommit = mixedCommitRes.body as AnalyticalLensImportResult;
    assert(mixedCommit.committed === true, 'Mixed batch commit must set committed: true');
    assert(mockDb.getUpsertCallCount() === 1, `Expected single atomic upsert call, got ${mockDb.getUpsertCallCount()}`);

    const createdRow = mockDb.lenses.find((l) => l.slug === 'whole-chart-broad-audit');
    assert(
      createdRow &&
        createdRow.version === 1 &&
        createdRow.previous_versions.length === 0 &&
        createdRow.scope_classification === 'timing_dependent' &&
        createdRow.system_prompt === '',
      'Created lens state invalid'
    );

    const updatedRow = mockDb.lenses.find((l) => l.slug === 'lagna-core');
    assert(
      updatedRow &&
        updatedRow.id === '11111111-1111-4111-8111-111111111111' &&
        updatedRow.created_at === '2026-11-01T00:00:00.000Z' &&
        updatedRow.version === 27 &&
        updatedRow.previous_versions.length === 25 &&
        updatedRow.previous_versions[0].version === 26 &&
        updatedRow.previous_versions[0].name === 'Lagna Core Architecture',
      'Updated lens did not preserve id/created_at or archive snapshot properly (capped at 25)'
    );

    const unchangedAfter = mockDb.lenses.find((l) => l.slug === 'inactive-dasha-draft');
    assert(
      JSON.stringify(unchangedAfter) === JSON.stringify(unchangedBefore),
      'Unchanged lens with equivalent defaults must remain untouched'
    );

    const omittedAfter = mockDb.lenses.find((l) => l.slug === 'omitted-untouched-lens');
    assert(
      omittedAfter && JSON.stringify(omittedAfter) === JSON.stringify(untouchedBefore),
      'Omitted DB lens must NOT be deleted or mutated'
    );

    // Rollback compatibility check: restore v26 on lagna-core -> becomes v28 with v26 name/prompt
    const rolledBack = await rollbackAnalyticalLens(
      updatedRow.id,
      26,
      'admin-bulk-verifier'
    );
    assert(
      rolledBack.version === 28 &&
        rolledBack.name === 'Lagna Core Architecture' &&
        rolledBack.system_prompt === 'Ground strictly in Ascendant JSON.' &&
        rolledBack.previous_versions[0].version === 27,
      'Rollback after bulk import failed to restore v26 into v28'
    );
    console.log('[4/6] Mixed batch (create, update, unchanged, non-deletion, empty system_prompt, broad source warning, 25-cap & rollback) verified.');

    // ------------------------------------------------------------------------
    // 5. Strict Validation & All-or-Nothing Atomicity (+ simulated DB failure)
    // ------------------------------------------------------------------------
    const preValidationState = cloneJson(mockDb.lenses);

    const invalidCases: Array<{ label: string; payload: unknown }> = [
      {
        label: 'Empty user_prompt_template',
        payload: {
          formatVersion: ANALYTICAL_LENS_LIBRARY_FORMAT_VERSION,
          lenses: [
            {
              slug: 'empty-user-prompt',
              name: 'Empty User Prompt',
              source_spec_json: { selectedPaths: ['natal.classicalDossier.ascendant'] },
              system_prompt: 'sys',
              user_prompt_template: '   ',
            },
          ],
        },
      },
      {
        label: 'Unknown digest path',
        payload: {
          formatVersion: ANALYTICAL_LENS_LIBRARY_FORMAT_VERSION,
          lenses: [
            {
              slug: 'bad-path-lens',
              name: 'Bad Path Lens',
              source_spec_json: { selectedPaths: ['natal.invalid.path'] },
              system_prompt: 'sys',
              user_prompt_template: 'Analyze {{chart_label}}',
            },
          ],
        },
      },
      {
        label: 'Retired OpenRouter model ID',
        payload: {
          formatVersion: ANALYTICAL_LENS_LIBRARY_FORMAT_VERSION,
          lenses: [
            {
              slug: 'retired-model-bulk',
              name: 'Retired Model Bulk',
              source_spec_json: { selectedPaths: ['natal.classicalDossier.ascendant'] },
              system_prompt: 'sys',
              user_prompt_template: 'Analyze {{chart_label}}',
              model_id: RETIRED_OPENROUTER_MODEL_IDS[0],
            },
          ],
        },
      },
      {
        label: 'Duplicate sanitized slugs',
        payload: {
          formatVersion: ANALYTICAL_LENS_LIBRARY_FORMAT_VERSION,
          lenses: [
            {
              slug: 'Career D10',
              name: 'Career D10 A',
              source_spec_json: { selectedPaths: ['natal.classicalDossier.vargas'] },
              user_prompt_template: 'A {{source_json}}',
            },
            {
              slug: 'career-d10',
              name: 'Career D10 B',
              source_spec_json: { selectedPaths: ['natal.classicalDossier.vargas'] },
              user_prompt_template: 'B {{source_json}}',
            },
          ],
        },
      },
      {
        label: 'Mixed valid + invalid batch (all-or-nothing)',
        payload: {
          formatVersion: ANALYTICAL_LENS_LIBRARY_FORMAT_VERSION,
          lenses: [
            {
              slug: 'valid-new-sibling',
              name: 'Valid New Sibling',
              source_spec_json: { selectedPaths: ['natal.classicalDossier.ascendant'] },
              user_prompt_template: 'Valid {{source_json}}',
            },
            {
              slug: 'omitted-untouched-lens',
              name: 'Updated Untouched Name',
              source_spec_json: { selectedPaths: ['natal.epistemicFoundation.identity'] },
              user_prompt_template: 'Updated {{source_json}}',
            },
            {
              slug: 'broken-sibling',
              name: 'Broken Sibling',
              source_spec_json: { selectedPaths: ['natal.invalid.path'] },
              user_prompt_template: '',
            },
          ],
        },
      },
    ];

    for (const tc of invalidCases) {
      mockDb.resetUpsertCallCount();
      const dryRes = await dispatchRouterRequest({
        router: adminWorkingNotesRouter,
        method: 'POST',
        url: '/lenses/import',
        body: { ...(tc.payload as Record<string, unknown>), dryRun: true },
      });
      assert(dryRes.status === 200, `${tc.label}: dry-run expected 200 with error items, got ${dryRes.status}`);
      const dryResult = dryRes.body as AnalyticalLensImportResult;
      assert(
        dryResult.hasErrors === true && dryResult.summary.error > 0,
        `${tc.label}: dry-run must flag hasErrors: true`
      );
      if (tc.label.includes('Mixed valid + invalid')) {
        assert(
          dryResult.summary.create === 1 &&
            dryResult.summary.update === 1 &&
            dryResult.summary.error === 1,
          `Mixed invalid batch should report create=1, update=1, error=1 (got ${JSON.stringify(dryResult.summary)})`
        );
      }

      const commitRes = await dispatchRouterRequest({
        router: adminWorkingNotesRouter,
        method: 'POST',
        url: '/lenses/import',
        body: { ...(tc.payload as Record<string, unknown>), dryRun: false },
      });
      assert(commitRes.status === 400, `${tc.label}: commit expected 400, got ${commitRes.status}`);
      assert(commitRes.body?.code === 'IMPORT_VALIDATION_FAILED', `${tc.label}: expected IMPORT_VALIDATION_FAILED`);
      assert(mockDb.getUpsertCallCount() === 0, `${tc.label}: commit must perform 0 upserts`);
      assert(
        JSON.stringify(mockDb.lenses) === JSON.stringify(preValidationState),
        `${tc.label}: DB mutated despite rejection`
      );
    }

    // Simulated .upsert() DB failure leaves 0 partial state
    const validUpsertFailPayload = {
      formatVersion: ANALYTICAL_LENS_LIBRARY_FORMAT_VERSION,
      lenses: [
        {
          slug: 'upsert-fail-new',
          name: 'Upsert Fail New',
          source_spec_json: { selectedPaths: ['natal.classicalDossier.ascendant'] },
          user_prompt_template: 'New {{source_json}}',
        },
        {
          slug: 'omitted-untouched-lens',
          name: 'Upsert Fail Update',
          source_spec_json: { selectedPaths: ['natal.epistemicFoundation.identity'] },
          user_prompt_template: 'Updated {{source_json}}',
        },
      ],
    };
    const failPreviewRes = await dispatchRouterRequest({
      router: adminWorkingNotesRouter,
      method: 'POST',
      url: '/lenses/import',
      body: { ...validUpsertFailPayload, dryRun: true },
    });
    const failPreview = failPreviewRes.body as AnalyticalLensImportResult;
    mockDb.triggerNextUpsertFailure();
    const failCommitRes = await dispatchRouterRequest({
      router: adminWorkingNotesRouter,
      method: 'POST',
      url: '/lenses/import',
      body: {
        ...validUpsertFailPayload,
        dryRun: false,
        concurrencyToken: failPreview.concurrencyToken,
      },
    });
    assert(failCommitRes.status === 500, `Simulated upsert failure expected 500, got ${failCommitRes.status}`);
    assert(
      JSON.stringify(mockDb.lenses) === JSON.stringify(preValidationState),
      'Simulated upsert DB failure must leave 0 partial mutations'
    );
    console.log('[5/6] Strict validation, all-or-nothing atomicity, and simulated upsert failure verified.');

    // ------------------------------------------------------------------------
    // 6. Stale-Preview Concurrency (409) & Admin Authorization (403)
    // ------------------------------------------------------------------------
    // 6a. Version bump between preview & commit -> 409
    const staleVersionPayload = {
      formatVersion: ANALYTICAL_LENS_LIBRARY_FORMAT_VERSION,
      lenses: [
        {
          slug: 'omitted-untouched-lens',
          name: 'Concurrent Edit Test',
          source_spec_json: { selectedPaths: ['natal.epistemicFoundation.identity'] },
          user_prompt_template: 'Concurrent {{source_json}}',
        },
      ],
    };
    const previewBeforeBump = (
      await dispatchRouterRequest({
        router: adminWorkingNotesRouter,
        method: 'POST',
        url: '/lenses/import',
        body: { ...staleVersionPayload, dryRun: true },
      })
    ).body as AnalyticalLensImportResult;

    // Simulate concurrent version bump
    const targetForBump = mockDb.lenses.find((l) => l.slug === 'omitted-untouched-lens')!;
    targetForBump.version += 1;

    mockDb.resetUpsertCallCount();
    const bumpedCommit = await dispatchRouterRequest({
      router: adminWorkingNotesRouter,
      method: 'POST',
      url: '/lenses/import',
      body: {
        ...staleVersionPayload,
        dryRun: false,
        concurrencyToken: previewBeforeBump.concurrencyToken,
      },
    });
    assert(
      bumpedCommit.status === 409 && bumpedCommit.body?.code === 'IMPORT_CONFLICT_STALE_PREVIEW',
      `Version bump between preview & commit expected 409 IMPORT_CONFLICT_STALE_PREVIEW, got ${bumpedCommit.status}`
    );
    assert(mockDb.getUpsertCallCount() === 0, 'Stale version conflict must perform 0 upserts');

    // 6b. Deletion between preview & commit -> 409
    const previewBeforeDelete = (
      await dispatchRouterRequest({
        router: adminWorkingNotesRouter,
        method: 'POST',
        url: '/lenses/import',
        body: { ...staleVersionPayload, dryRun: true },
      })
    ).body as AnalyticalLensImportResult;

    const delIdx = mockDb.lenses.findIndex((l) => l.slug === 'omitted-untouched-lens');
    const [removedLens] = mockDb.lenses.splice(delIdx, 1);

    const deletedCommit = await dispatchRouterRequest({
      router: adminWorkingNotesRouter,
      method: 'POST',
      url: '/lenses/import',
      body: {
        ...staleVersionPayload,
        dryRun: false,
        concurrencyToken: previewBeforeDelete.concurrencyToken,
      },
    });
    assert(
      deletedCommit.status === 409 && deletedCommit.body?.code === 'IMPORT_CONFLICT_STALE_PREVIEW',
      `Deletion between preview & commit expected 409, got ${deletedCommit.status}`
    );
    mockDb.lenses.push(removedLens);

    // 6c. New slug created between preview & commit -> 409
    const staleCreatePayload = {
      formatVersion: ANALYTICAL_LENS_LIBRARY_FORMAT_VERSION,
      lenses: [
        {
          slug: 'race-new-lens',
          name: 'Race New Lens',
          source_spec_json: { selectedPaths: ['natal.classicalDossier.ascendant'] },
          user_prompt_template: 'Race {{source_json}}',
        },
      ],
    };
    const previewBeforeCreate = (
      await dispatchRouterRequest({
        router: adminWorkingNotesRouter,
        method: 'POST',
        url: '/lenses/import',
        body: { ...staleCreatePayload, dryRun: true },
      })
    ).body as AnalyticalLensImportResult;

    mockDb.lenses.push({
      ...cloneJson(removedLens),
      id: '44444444-4444-4444-8444-444444444444',
      slug: 'race-new-lens',
      name: 'Created Concurrently',
      version: 1,
    });

    const racedCreateCommit = await dispatchRouterRequest({
      router: adminWorkingNotesRouter,
      method: 'POST',
      url: '/lenses/import',
      body: {
        ...staleCreatePayload,
        dryRun: false,
        concurrencyToken: previewBeforeCreate.concurrencyToken,
      },
    });
    assert(
      racedCreateCommit.status === 409 &&
        racedCreateCommit.body?.code === 'IMPORT_CONFLICT_STALE_PREVIEW',
      `Concurrent slug creation expected 409, got ${racedCreateCommit.status}`
    );

    // 6d. Non-admin authorization checks
    const nonAdminExport = await dispatchRouterRequest({
      router: adminWorkingNotesRouter,
      method: 'GET',
      url: '/lenses/export',
      isAdmin: false,
    });
    assert(
      nonAdminExport.status === 403 &&
        nonAdminExport.body?.code === 'ADMIN_LAB_FORBIDDEN' &&
        nonAdminExport.headers['cache-control'] === 'private, no-store',
      'Non-admin GET /lenses/export must return 403 ADMIN_LAB_FORBIDDEN with private, no-store'
    );

    const nonAdminImport = await dispatchRouterRequest({
      router: adminWorkingNotesRouter,
      method: 'POST',
      url: '/lenses/import',
      body: { ...exported, dryRun: false },
      isAdmin: false,
    });
    assert(
      nonAdminImport.status === 403 &&
        nonAdminImport.body?.code === 'ADMIN_LAB_FORBIDDEN' &&
        nonAdminImport.headers['cache-control'] === 'private, no-store',
      'Non-admin POST /lenses/import must return 403 ADMIN_LAB_FORBIDDEN with private, no-store'
    );

    // Query discipline & zero RPC / OpenRouter checks
    assert(mockDb.recordedSelects.length > 0, 'Expected recorded SELECT queries');
    for (const sel of mockDb.recordedSelects) {
      assert(!sel.columns.includes('*'), `Forbidden select('*') detected on ${sel.table}: ${sel.columns}`);
      if (sel.table === 'analytical_lenses') {
        assert(sel.columns === LENS_COLS, `Expected LENS_COLS on analytical_lenses, got ${sel.columns}`);
      }
    }
    assert(mockDb.recordedRpcs.length === 0, `Expected 0 Supabase RPC calls (credit/other), got ${mockDb.recordedRpcs.join(', ')}`);
    assert(externalFetchUrls.length === 0, `Expected 0 external/OpenRouter fetch calls, got ${externalFetchUrls.join(', ')}`);

    console.log(
      `[6/6] Stale-preview concurrency (409), Admin auth (403), 0 select('*'), and 0 OpenRouter/credit RPC calls verified in ${Date.now() - startedAt} ms.`
    );
  } finally {
    globalThis.fetch = originalFetch;
    setWorkingNotesRepositorySupabaseOverrideForTest(null);
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
```
<!-- SCRIPT_SOURCE_END path="scripts/verifyWorkingNotesBulkIo.ts" bytes="42531" -->

### [S5-07] `scripts/verifyWorkingNotesExecutionDiagnostics.ts` (`ON_DEMAND`)
**Bytes:** `27,102` | **Lines:** `651` | **SHA-256:** `ad45071416d2f2f6b00e333207be01fd216d3f1103ac51890a84c39a01c51ca0`

<!-- SCRIPT_SOURCE_START path="scripts/verifyWorkingNotesExecutionDiagnostics.ts" anchor="S5-07" tier="ON_DEMAND" sha256="ad45071416d2f2f6b00e333207be01fd216d3f1103ac51890a84c39a01c51ca0" bytes="27102" lines="651" line_endings="LF" trailing_newline="true" utf8_bom="false" fence="```" -->
```ts
/**
 * Offline Acceptance Verification Suite — Working Notes Execution Telemetry & Diagnostics
 *
 * Verifies cleanly offline (ZERO real OpenRouter or Supabase network calls):
 *  1. Successful streaming & non-streaming execution captures `finishReason`,
 *     `nativeFinishReason`, `reasoningTokens`, `reasoningChars`, `visibleOutputChars`,
 *     and never persists raw reasoning text.
 *  2. Reasoning-only exhaustion (`finish_reason: 'length'`, 12,000 reasoning tokens,
 *     empty visible content) classifies as `failed` / `reasoning_exhausted` instead of `completed`.
 *  3. Partial truncation (`finish_reason: 'length'`, partial visible markdown) preserves
 *     `output_markdown` for inspection, classifies as `failed` / `truncated` with
 *     `usableAsWorkingNote: false`, and renders as `Truncated (Partial)`.
 *  4. Empty output without reasoning (`finish_reason: 'stop'`, empty content) classifies as
 *     `failed` / `empty_output`.
 *  5. Missing provider telemetry (omitted `finish_reason` / `usage` with valid visible output)
 *     classifies as `completed` with `providerTelemetryMissing: true`.
 *  6. Normal provider HTTP 500 failure finalizes cleanly as `failed` with zero orphan `running` rows.
 *  7. `reasoningEffort` ('low'|'medium'|'high'), `disableReasoning` precedence, proactive legacy
 *     model omission, HTTP 400 fallback disclosure, and `sanitizeLensModelParams` compatibility.
 *  8. Sequential Collection test containing mixed completed + truncated + exhausted lenses.
 */

import { DEFAULT_OPENROUTER_MODEL } from '../lib/modelDefaults';
import {
  classifyRunDiagnosticDisplay,
  extractRunExecutionTelemetry,
  type AnalyticalLensRecord,
  type WorkingNoteRunRecord,
} from '../lib/workingNotesTypes';
import {
  createOpenRouterCompletion,
  resolveReasoningPayloadForModel,
} from '../server/services/openrouter';
import { clearDigestAssemblerCacheForTest } from '../server/services/workingNotes/digestAssembler';
import {
  executeCollectionTest,
  executeSingleLensRun,
  WorkingNoteExecutionError,
  type WorkingNoteExecutionEvent,
} from '../server/services/workingNotes/executionEngine';
import {
  sanitizeLensModelParams,
  setWorkingNotesRepositorySupabaseOverrideForTest,
} from '../server/services/workingNotes/repository';

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) {
    throw new Error(`DIAGNOSTICS VERIFICATION FAILED: ${msg}`);
  }
}

function createDiagnosticsMockSupabase(lenses: AnalyticalLensRecord[]) {
  const runs: WorkingNoteRunRecord[] = [];
  let seq = 1;

  function makeBuilder(table: string) {
    let op: 'select' | 'insert' | 'update' = 'select';
    let insertPayload: Record<string, unknown> | null = null;
    let updatePayload: Record<string, unknown> | null = null;
    const eqFilters: Array<[string, unknown]> = [];
    let inFilter: [string, unknown[]] | null = null;

    const execute = async (mode: 'many' | 'maybeSingle' | 'single') => {
      if (op === 'select') {
        let rows: Array<Record<string, unknown>> =
          table === 'analytical_lenses'
            ? lenses.map((l) => ({ ...l }))
            : table === 'working_note_generation_runs'
              ? runs.map((r) => ({ ...r }))
              : [];

        for (const [k, v] of eqFilters) rows = rows.filter((r) => r[k] === v);
        if (inFilter) {
          const [col, vals] = inFilter;
          const set = new Set(vals);
          rows = rows.filter((r) => set.has(r[col]));
        }
        if (mode === 'maybeSingle') return { data: rows[0] ?? null, error: null };
        if (mode === 'single') {
          return rows[0]
            ? { data: rows[0], error: null }
            : { data: null, error: { code: 'PGRST116', message: 'Not found' } };
        }
        return { data: rows, error: null, count: rows.length };
      }

      if (op === 'insert' && table === 'working_note_generation_runs' && insertPayload) {
        const row: WorkingNoteRunRecord = {
          id: `20000000-0000-4000-8000-${String(seq++).padStart(12, '0')}`,
          run_kind: (insertPayload.run_kind as WorkingNoteRunRecord['run_kind']) ?? 'experimental',
          collection_run_id: (insertPayload.collection_run_id as string | null) ?? null,
          lens_id: (insertPayload.lens_id as string | null) ?? null,
          lens_slug: String(insertPayload.lens_slug ?? ''),
          lens_name: String(insertPayload.lens_name ?? ''),
          lens_version: Number(insertPayload.lens_version ?? 1),
          chart_source_kind: insertPayload.chart_source_kind as WorkingNoteRunRecord['chart_source_kind'],
          profile_id: (insertPayload.profile_id as string | null) ?? null,
          fixture_key: (insertPayload.fixture_key as string | null) ?? null,
          chart_label: String(insertPayload.chart_label ?? ''),
          scope_classification: insertPayload.scope_classification as WorkingNoteRunRecord['scope_classification'],
          target_date_iso: (insertPayload.target_date_iso as string | null) ?? null,
          house_frame: (insertPayload.house_frame as string | null) ?? 'whole_sign',
          engine_bundle_version: (insertPayload.engine_bundle_version as string | null) ?? null,
          digest_schema_version: (insertPayload.digest_schema_version as string | null) ?? null,
          evidence_origin: (insertPayload.evidence_origin as string | null) ?? null,
          natal_cache_identity_hash: (insertPayload.natal_cache_identity_hash as string | null) ?? null,
          temporal_cache_identity_hash: (insertPayload.temporal_cache_identity_hash as string | null) ?? null,
          source_spec_hash: (insertPayload.source_spec_hash as string | null) ?? null,
          assembled_source_hash: (insertPayload.assembled_source_hash as string | null) ?? null,
          assembled_source_bytes: Number(insertPayload.assembled_source_bytes ?? 0),
          estimated_input_tokens: Number(insertPayload.estimated_input_tokens ?? 0),
          status: (insertPayload.status as WorkingNoteRunRecord['status']) ?? 'running',
          model_used: (insertPayload.model_used as string | null) ?? null,
          prompt_snapshot_json: (insertPayload.prompt_snapshot_json as Record<string, unknown>) ?? {},
          output_markdown: String(insertPayload.output_markdown ?? ''),
          tokens_in: Number(insertPayload.tokens_in ?? 0),
          tokens_out: Number(insertPayload.tokens_out ?? 0),
          actual_cost_usd:
            insertPayload.actual_cost_usd !== undefined
              ? (insertPayload.actual_cost_usd as number | null)
              : null,
          latency_ms: Number(insertPayload.latency_ms ?? 0),
          error_message: (insertPayload.error_message as string | null) ?? null,
          created_by: (insertPayload.created_by as string | null) ?? null,
          created_at: new Date().toISOString(),
          completed_at: (insertPayload.completed_at as string | null) ?? null,
        };
        runs.push(row);
        return { data: { ...row }, error: null };
      }

      if (op === 'update' && table === 'working_note_generation_runs' && updatePayload) {
        const idEq = eqFilters.find(([k]) => k === 'id')?.[1];
        const idx = runs.findIndex((r) => r.id === idEq);
        if (idx === -1) return { data: null, error: { code: 'PGRST116', message: 'Not found' } };
        const next = { ...runs[idx], ...updatePayload } as WorkingNoteRunRecord;
        runs[idx] = next;
        return { data: { ...next }, error: null };
      }

      return { data: null, error: { code: 'UNSUPPORTED', message: `Unsupported ${op} on ${table}` } };
    };

    const builder: any = {
      select: () => builder,
      insert: (payload: Record<string, unknown>) => {
        op = 'insert';
        insertPayload = payload;
        return builder;
      },
      update: (payload: Record<string, unknown>) => {
        op = 'update';
        updatePayload = payload;
        return builder;
      },
      eq: (col: string, val: unknown) => {
        eqFilters.push([col, val]);
        return builder;
      },
      in: (col: string, vals: unknown[]) => {
        inFilter = [col, vals];
        return builder;
      },
      order: () => builder,
      maybeSingle: () => execute('maybeSingle'),
      single: () => execute('single'),
      then: (resolve: (val: unknown) => void, reject?: (err: unknown) => void) =>
        execute('many').then(resolve, reject),
    };
    return builder;
  }

  return {
    runs,
    client: { from: (t: string) => makeBuilder(t) } as any,
  };
}

function makeRawSseResponse(events: Array<Record<string, unknown>>) {
  const encoder = new TextEncoder();
  const payload = events.map((e) => `data: ${JSON.stringify(e)}\n\n`).join('') + 'data: [DONE]\n\n';
  return new Response(
    new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(encoder.encode(payload));
        controller.close();
      },
    }),
    { status: 200, headers: { 'Content-Type': 'text/event-stream; charset=utf-8' } }
  );
}

async function run() {
  const startedAt = Date.now();

  // 1. Reasoning payload & validator checks
  assert(
    JSON.stringify(resolveReasoningPayloadForModel('deepseek/deepseek-v4.1-flash-1017', false, 'low')) ===
      '{"effort":"low"}',
    'reasoningEffort=low must map to { effort: "low" }'
  );
  assert(
    JSON.stringify(resolveReasoningPayloadForModel('deepseek/deepseek-v4.1-flash-1017', true, 'high')) ===
      '{"effort":"none"}',
    'disableReasoning=true must override reasoningEffort for hybrid model'
  );
  assert(
    JSON.stringify(resolveReasoningPayloadForModel('openai/o3-mini', true, 'high')) ===
      '{"effort":"low"}',
    'disableReasoning=true must keep mandatory reasoning model at { effort: "low" }'
  );
  assert(
    resolveReasoningPayloadForModel('openai/gpt-4o', false, 'medium') === undefined,
    'Known non-reasoning model must proactively omit reasoning effort'
  );
  const sanitized = sanitizeLensModelParams({
    temperature: 0.25,
    maxTokens: 12000,
    disableReasoning: false,
    reasoningEffort: 'MEDIUM',
  });
  assert(sanitized.reasoningEffort === 'medium', 'sanitizeLensModelParams must normalize reasoningEffort');
  console.log('[1/8] reasoningEffort parameter normalization & disableReasoning precedence verified.');

  const lensA: AnalyticalLensRecord = {
    id: '30000000-0000-4000-8000-000000000001',
    slug: 'diag-lens-a',
    name: 'Diagnostic Lens A',
    description: 'Primary test lens',
    scope_classification: 'natal_only',
    source_spec_json: { selectedPaths: ['natal.classicalDossier.ascendant'], includeAvailabilityFlags: true },
    system_prompt: 'Analyze Ascendant.',
    user_prompt_template: 'Chart: {{chart_label}}',
    model_id: 'deepseek/deepseek-v4.1-flash-1017',
    model_params_json: { temperature: 0.25, maxTokens: 12000, disableReasoning: false, reasoningEffort: 'low' },
    is_active: true,
    sort_order: 10,
    version: 1,
    previous_versions: [],
    created_at: '2026-12-01T00:00:00.000Z',
    updated_at: '2026-12-01T00:00:00.000Z',
  };
  const lensB: AnalyticalLensRecord = {
    ...lensA,
    id: '30000000-0000-4000-8000-000000000002',
    slug: 'diag-lens-b',
    name: 'Diagnostic Lens B',
    sort_order: 20,
  };
  const lensC: AnalyticalLensRecord = {
    ...lensA,
    id: '30000000-0000-4000-8000-000000000003',
    slug: 'diag-lens-c',
    name: 'Diagnostic Lens C',
    sort_order: 30,
  };

  const mockRepo = createDiagnosticsMockSupabase([lensA, lensB, lensC]);
  setWorkingNotesRepositorySupabaseOverrideForTest(mockRepo.client);

  const originalFetch = globalThis.fetch;
  const originalKey = process.env.OPENROUTER_API_KEY;
  process.env.OPENROUTER_API_KEY = 'sk-or-offline-diag-mock';

  type MockBehavior =
    | 'success_stream'
    | 'reasoning_exhausted'
    | 'partial_truncated'
    | 'empty_stop'
    | 'missing_telemetry_nonstream'
    | 'http_500'
    | 'http_400_fallback';

  let behavior: MockBehavior = 'success_stream';
  let capturedBodies: Array<Record<string, unknown>> = [];
  let attemptInRun = 0;

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    if (!url.startsWith('https://openrouter.ai/')) {
      return originalFetch(input, init);
    }

    const parsedBody = init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : {};
    capturedBodies.push(parsedBody);
    attemptInRun += 1;

    if (behavior === 'http_500') {
      return new Response('Upstream 500 Internal Server Error', { status: 500 });
    }

    if (behavior === 'http_400_fallback') {
      if (attemptInRun === 1) {
        return new Response('Unsupported parameter: reasoning.effort is not enabled on this endpoint', {
          status: 400,
        });
      }
      return makeRawSseResponse([
        { choices: [{ delta: { content: '## Fallback Note\nCompleted cleanly after removing reasoning.' }, finish_reason: 'stop', native_finish_reason: 'stop' }] },
        { usage: { prompt_tokens: 900, completion_tokens: 40, cost: 0.0005 } },
      ]);
    }

    if (behavior === 'reasoning_exhausted') {
      return makeRawSseResponse([
        {
          choices: [
            {
              delta: {
                reasoning: 'SECRET_INTERNAL_CHAIN_OF_THOUGHT_DO_NOT_LEAK',
                reasoning_content: 'MORE_PRIVATE_REASONING',
              },
              finish_reason: null,
            },
          ],
        },
        {
          choices: [
            {
              delta: {},
              finish_reason: 'length',
              native_finish_reason: 'length',
            },
          ],
          usage: {
            prompt_tokens: 145970,
            completion_tokens: 12000,
            completion_tokens_details: { reasoning_tokens: 12000 },
            cost: 0.0109,
          },
        },
      ]);
    }

    if (behavior === 'partial_truncated') {
      return makeRawSseResponse([
        {
          choices: [
            {
              delta: {
                reasoning: 'INTERNAL_THOUGHT_CHARS',
              },
              finish_reason: null,
            },
          ],
        },
        {
          choices: [
            {
              delta: { content: '## N01 Partial Working Note\nTruncated mid-sentence' },
              finish_reason: null,
            },
          ],
        },
        {
          choices: [
            {
              delta: {},
              finish_reason: 'length',
              native_finish_reason: 'MAX_TOKENS',
            },
          ],
          usage: {
            prompt_tokens: 202598,
            completion_tokens: 12000,
            completion_tokens_details: { reasoning_tokens: 7400 },
            cost: 0.0209,
          },
        },
      ]);
    }

    if (behavior === 'empty_stop') {
      return makeRawSseResponse([
        {
          choices: [{ delta: {}, finish_reason: 'stop', native_finish_reason: 'stop' }],
          usage: { prompt_tokens: 500, completion_tokens: 0, cost: 0.0001 },
        },
      ]);
    }

    if (behavior === 'missing_telemetry_nonstream') {
      return new Response(
        JSON.stringify({
          choices: [{ message: { content: '## Complete Without Provider Telemetry\nAll good.' } }],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // success_stream
    return makeRawSseResponse([
      {
        choices: [
          {
            delta: { reasoning: 'PRIVATE_REASONING_NEVER_STORED' },
            finish_reason: null,
          },
        ],
      },
      {
        choices: [
          {
            delta: { content: '## Complete Working Note\nGrounded evidence confirmed.' },
            finish_reason: null,
          },
        ],
      },
      {
        choices: [
          {
            delta: {},
            finish_reason: 'stop',
            native_finish_reason: 'end_turn',
          },
        ],
        usage: {
          prompt_tokens: 1200,
          completion_tokens: 320,
          completion_tokens_details: { reasoning_tokens: 180 },
          cost: 0.0018,
        },
      },
    ]);
  }) as typeof fetch;

  try {
    clearDigestAssemblerCacheForTest();

    // 2. Successful stream run + telemetry + zero leaked raw reasoning
    behavior = 'success_stream';
    capturedBodies = [];
    attemptInRun = 0;
    const okRes = await executeSingleLensRun({
      lensId: lensA.id,
      chartSourceKind: 'fixture',
      fixtureKey: 'astroway_chris4',
      stream: true,
    });
    assert(
      (capturedBodies[0]?.reasoning as Record<string, unknown>)?.effort === 'low',
      'Configured reasoningEffort=low must be sent to OpenRouter'
    );
    const okTelem = extractRunExecutionTelemetry(okRes.run);
    assert(okRes.run.status === 'completed', 'Valid run must complete');
    assert(okTelem?.outcomeClassification === 'completed' && okTelem.usableAsWorkingNote === true, 'Outcome must be usable completed');
    assert(okTelem.finishReason === 'stop' && okTelem.nativeFinishReason === 'end_turn', 'Finish reasons must persist');
    assert(okTelem.reasoningTokens === 180 && okTelem.reasoningChars === 'PRIVATE_REASONING_NEVER_STORED'.length, 'Reasoning counts must persist');
    assert(okTelem.visibleOutputChars === okRes.run.output_markdown.length, 'Visible output chars must match markdown length');
    assert(
      !JSON.stringify(okRes.run).includes('PRIVATE_REASONING_NEVER_STORED'),
      'Raw reasoning text must NEVER be persisted in run record'
    );
    console.log('[2/8] Successful run telemetry & non-persistence of raw reasoning verified.');

    // 3. Reasoning-only exhaustion
    behavior = 'reasoning_exhausted';
    attemptInRun = 0;
    let errExhausted: WorkingNoteExecutionError | null = null;
    try {
      await executeSingleLensRun({
        lensId: lensA.id,
        chartSourceKind: 'fixture',
        fixtureKey: 'astroway_chris4',
        stream: true,
      });
    } catch (e) {
      errExhausted = e as WorkingNoteExecutionError;
    }
    assert(errExhausted instanceof WorkingNoteExecutionError && errExhausted.run, 'Reasoning exhaustion must throw with run');
    const exhTelem = extractRunExecutionTelemetry(errExhausted.run);
    const exhDiag = classifyRunDiagnosticDisplay(errExhausted.run);
    assert(errExhausted.run.status === 'failed', 'Reasoning exhaustion must never mark run Completed');
    assert(exhTelem?.outcomeClassification === 'reasoning_exhausted', 'Must classify as reasoning_exhausted');
    assert(exhTelem.usableAsWorkingNote === false && exhTelem.truncated === true, 'Must flag truncated and non-usable');
    assert(exhTelem.reasoningTokens === 12000 && exhTelem.visibleOutputChars === 0, 'Must capture 12000 reasoning tokens & 0 visible chars');
    assert(exhDiag.label === 'Reasoning Exhausted', 'UI classifier must display Reasoning Exhausted');
    assert(
      !JSON.stringify(errExhausted.run).includes('SECRET_INTERNAL_CHAIN_OF_THOUGHT_DO_NOT_LEAK'),
      'Raw reasoning text must NEVER leak into exhausted run record'
    );
    console.log('[3/8] Reasoning-only exhaustion classified as failed (never completed) verified.');

    // 4. Partial truncation preserves partial output as non-usable
    behavior = 'partial_truncated';
    attemptInRun = 0;
    let errTrunc: WorkingNoteExecutionError | null = null;
    try {
      await executeSingleLensRun({
        lensId: lensA.id,
        chartSourceKind: 'fixture',
        fixtureKey: 'astroway_chris4',
        stream: true,
      });
    } catch (e) {
      errTrunc = e as WorkingNoteExecutionError;
    }
    assert(errTrunc instanceof WorkingNoteExecutionError && errTrunc.run, 'Partial truncation must throw with run');
    const truncTelem = extractRunExecutionTelemetry(errTrunc.run);
    const truncDiag = classifyRunDiagnosticDisplay(errTrunc.run);
    assert(errTrunc.statusCode === 422 && errTrunc.run.status === 'failed', 'Truncated run must not be status=completed');
    assert(errTrunc.run.output_markdown.includes('Truncated mid-sentence'), 'Partial output must be preserved for inspection');
    assert(truncTelem?.outcomeClassification === 'truncated' && truncTelem.usableAsWorkingNote === false, 'Must classify as truncated and unusable');
    assert(truncTelem.finishReason === 'length' && truncTelem.nativeFinishReason === 'MAX_TOKENS', 'Must capture finish & native finish reasons');
    assert(truncDiag.label === 'Truncated (Partial)' && truncDiag.tone === 'amber', 'UI classifier must label Truncated (Partial)');
    console.log('[4/8] Partial truncation preserves output for inspection without marking Completed verified.');

    // 5. Empty output without reasoning
    behavior = 'empty_stop';
    attemptInRun = 0;
    let errEmpty: WorkingNoteExecutionError | null = null;
    try {
      await executeSingleLensRun({
        lensId: lensA.id,
        chartSourceKind: 'fixture',
        fixtureKey: 'astroway_chris4',
        stream: true,
      });
    } catch (e) {
      errEmpty = e as WorkingNoteExecutionError;
    }
    assert(errEmpty instanceof WorkingNoteExecutionError && errEmpty.run, 'Empty output must throw with run');
    const emptyTelem = extractRunExecutionTelemetry(errEmpty.run);
    assert(errEmpty.run.status === 'failed' && emptyTelem?.outcomeClassification === 'empty_output', 'Must classify as empty_output');
    console.log('[5/8] Empty output classification verified.');

    // 6. Missing provider telemetry (non-stream) + HTTP 500 failure
    behavior = 'missing_telemetry_nonstream';
    attemptInRun = 0;
    const missingTelRes = await executeSingleLensRun({
      lensId: lensA.id,
      chartSourceKind: 'fixture',
      fixtureKey: 'astroway_chris4',
      stream: false,
    });
    const missingTel = extractRunExecutionTelemetry(missingTelRes.run);
    assert(missingTelRes.run.status === 'completed', 'Valid non-empty output with omitted telemetry must still complete');
    assert(missingTel?.providerTelemetryMissing === true && missingTel.usableAsWorkingNote === true, 'Must flag providerTelemetryMissing=true');

    behavior = 'http_500';
    attemptInRun = 0;
    let err500: WorkingNoteExecutionError | null = null;
    try {
      await executeSingleLensRun({
        lensId: lensA.id,
        chartSourceKind: 'fixture',
        fixtureKey: 'astroway_chris4',
        stream: true,
      });
    } catch (e) {
      err500 = e as WorkingNoteExecutionError;
    }
    assert(err500 instanceof WorkingNoteExecutionError && err500.run?.status === 'failed', 'HTTP 500 must finalize as failed');
    assert(!mockRepo.runs.some((r) => r.status === 'running'), 'Zero orphan running rows allowed');
    console.log('[6/8] Missing provider telemetry & normal HTTP 500 failure verified.');

    // 7. HTTP 400 reasoning fallback disclosure & proactive omission disclosure
    behavior = 'http_400_fallback';
    attemptInRun = 0;
    capturedBodies = [];
    const fallbackRes = await executeSingleLensRun({
      lensId: lensA.id,
      chartSourceKind: 'fixture',
      fixtureKey: 'astroway_chris4',
      stream: true,
    });
    const fbTelem = extractRunExecutionTelemetry(fallbackRes.run);
    assert(
      capturedBodies.length === 2 &&
        'reasoning' in capturedBodies[0] &&
        !('reasoning' in capturedBodies[1]),
      '400 fallback must strip reasoning on retry'
    );
    assert(
      fbTelem?.reasoningFallbackApplied === true && Boolean(fbTelem.reasoningFallbackReason),
      '400 fallback must be disclosed in executionTelemetry'
    );

    // Also test non-streaming proactive omission disclosure for legacy non-reasoning model
    behavior = 'missing_telemetry_nonstream';
    const legacyComp = await createOpenRouterCompletion({
      model: 'openai/gpt-4o',
      messages: [{ role: 'user', content: 'Hello' }],
      reasoningEffort: 'high',
    });
    assert(
      legacyComp.reasoningFallbackApplied === true &&
        Boolean(legacyComp.reasoningFallbackReason?.includes('does not support')),
      'Proactive non-reasoning model omission must disclose reasoningFallbackApplied'
    );
    console.log('[7/8] HTTP 400 & proactive reasoning fallback disclosures verified.');

    // 8. Sequential collection with mixed completed + partial truncated + reasoning exhausted
    let callIdx = 0;
    const collectionEvents: WorkingNoteExecutionEvent[] = [];
    const prevFetch = globalThis.fetch;
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (!url.startsWith('https://openrouter.ai/')) return prevFetch(input, init);
      callIdx += 1;
      if (callIdx === 1) {
        return makeRawSseResponse([
          { choices: [{ delta: { content: '## Lens A Complete' }, finish_reason: 'stop', native_finish_reason: 'stop' }] },
          { usage: { prompt_tokens: 1000, completion_tokens: 50, cost: 0.001 } },
        ]);
      }
      if (callIdx === 2) {
        return makeRawSseResponse([
          { choices: [{ delta: { content: '## Lens B Partial' }, finish_reason: 'length', native_finish_reason: 'length' }] },
          { usage: { prompt_tokens: 1000, completion_tokens: 12000, completion_tokens_details: { reasoning_tokens: 8000 }, cost: 0.01 } },
        ]);
      }
      return makeRawSseResponse([
        { choices: [{ delta: { reasoning: 'ALL_THOUGHT' }, finish_reason: 'length', native_finish_reason: 'length' }] },
        { usage: { prompt_tokens: 1000, completion_tokens: 12000, completion_tokens_details: { reasoning_tokens: 12000 }, cost: 0.01 } },
      ]);
    }) as typeof fetch;

    const colRes = await executeCollectionTest({
      lensIds: [lensA.id, lensB.id, lensC.id],
      chartSourceKind: 'fixture',
      fixtureKey: 'astroway_chris4',
      onEvent: (ev) => collectionEvents.push(ev),
    });

    assert(colRes.runs.length === 3, 'Collection must record all 3 runs');
    assert(colRes.summary.completedCount === 1 && colRes.summary.failedCount === 2, 'Summary must count 1 completed and 2 failed/partial');
    assert(
      colRes.runs[1].output_markdown.includes('Lens B Partial') &&
        extractRunExecutionTelemetry(colRes.runs[1])?.outcomeClassification === 'truncated',
      'Collection must preserve partial output of truncated lens'
    );
    assert(
      collectionEvents.filter((e) => e.type === 'lens_failed' && Boolean(e.run)).length === 2,
      'lens_failed events must include run payload for UI diagnostics'
    );

    console.log(`[8/8] Sequential Collection mixed-outcome diagnostics verified in ${Date.now() - startedAt} ms.`);
  } finally {
    globalThis.fetch = originalFetch;
    setWorkingNotesRepositorySupabaseOverrideForTest(null);
    clearDigestAssemblerCacheForTest();
    if (originalKey === undefined) delete process.env.OPENROUTER_API_KEY;
    else process.env.OPENROUTER_API_KEY = originalKey;
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
```
<!-- SCRIPT_SOURCE_END path="scripts/verifyWorkingNotesExecutionDiagnostics.ts" bytes="27102" -->

### [S5-08] `scripts/verifyWorkingNotesPhase1.ts` (`ON_DEMAND`)
**Bytes:** `17,950` | **Lines:** `415` | **SHA-256:** `6a37981e9e3a61095b46163c2d04b5b5fe67d147bb89a2f61afa6fc8b7025875`

<!-- SCRIPT_SOURCE_START path="scripts/verifyWorkingNotesPhase1.ts" anchor="S5-08" tier="ON_DEMAND" sha256="6a37981e9e3a61095b46163c2d04b5b5fe67d147bb89a2f61afa6fc8b7025875" bytes="17950" lines="415" line_endings="LF" trailing_newline="true" utf8_bom="false" fence="```" -->
```ts
/**
 * Offline Acceptance Verification Suite — Working Notes Generator Phase 1
 *
 * Verifies:
 *  1. Zero `node:*` built-in imports in `lib/workingNotesTypes.ts` & `server/services/workingNotes/`
 *  2. SQL migration `043_working_notes_generator.sql` schema & strict RLS locks
 *  3. Exact runtime parity between `DIGEST_SOURCE_CATALOG` and live `NatalAnalyticalDigest` /
 *     `TimingAnalyticalDigest` extracted from `scripts/fixtures/astroway-chris4-sanitized.json`
 *  4. Hierarchical selection, sub-module token savings, parent+child deduplication,
 *     upward collapse, order-independent canonical hashing, `scope_classification` derivation,
 *     `mandatoryEpistemicHeader` injection, and upstream immutability.
 *
 * ZERO live DB calls, ZERO OpenRouter/LLM calls, ZERO deployments.
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildAnalyticalKernelK03K04Bundle,
  evaluateDev07K08K09Pipeline,
  evaluateK05ToK07FromK04Bundle,
  evaluateQ01FromK07Bundle,
  evaluateQ02FromQ01AndK07,
  evaluateQ03Q04CombinedPackage,
  evaluateQ05Q06CombinedPackage,
  evaluateQ07Q08CombinedPackage,
} from '../server/services/analyticalKernel';
import { sha256Hex } from '../server/services/analyticalKernel/lineage';
import {
  CHART_INTELLIGENCE_BUNDLE_VERSION,
  extractNatalAnalyticalDigest,
  extractTimingAnalyticalDigest,
  runChartIntelligenceTemporalStage,
  type ChartIntelligenceNatalBundle,
} from '../server/services/chartIntelligence';
import {
  compileV2FoundationalChart,
  prepareLayerCAnalyticalInput,
  resolveCanonicalBirthInstant,
} from '../server/services/v2Engine';
import {
  DIGEST_SOURCE_CATALOG,
  deriveScopeClassification,
  normalizeSourceSpec,
} from '../lib/workingNotesTypes';
import { assembleDigestSourcePayload } from '../server/services/workingNotes/sourceSlicer';

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) {
    throw new Error(`PHASE 1 VERIFICATION FAILED: ${msg}`);
  }
}

function scanFilesForNodeBuiltins(pathsToCheck: string[]): string[] {
  const violations: string[] = [];
  for (const target of pathsToCheck) {
    const stat = fs.statSync(target);
    if (stat.isDirectory()) {
      for (const entry of fs.readdirSync(target, { withFileTypes: true })) {
        violations.push(...scanFilesForNodeBuiltins([path.join(target, entry.name)]));
      }
    } else if (target.endsWith('.ts') || target.endsWith('.tsx')) {
      const content = fs.readFileSync(target, 'utf8');
      if (/\bfrom\s+['"]node:/.test(content) || /\brequire\(['"]node:/.test(content)) {
        violations.push(target);
      }
    }
  }
  return violations;
}

function hashDeterministic(val: unknown): string {
  return crypto.createHash('sha256').update(JSON.stringify(val)).digest('hex');
}

async function run() {
  const startedAt = Date.now();
  const root = process.cwd();

  // 1. Web-purity check (0 node:* imports)
  const webPureTargets = [
    path.resolve(root, 'lib/workingNotesTypes.ts'),
    path.resolve(root, 'server/services/workingNotes'),
  ];
  const nodeViolations = scanFilesForNodeBuiltins(webPureTargets);
  assert(
    nodeViolations.length === 0,
    `Found forbidden node:* imports: ${nodeViolations.join(', ')}`
  );
  console.log('[1/6] Web-purity check passed (0 node:* imports).');

  // 2. Migration 043 static sanity check
  const sqlPath = path.resolve(root, 'supabase/migrations/043_working_notes_generator.sql');
  assert(fs.existsSync(sqlPath), 'Missing supabase/migrations/043_working_notes_generator.sql');
  const sql = fs.readFileSync(sqlPath, 'utf8');
  assert(sql.includes('CREATE TABLE IF NOT EXISTS public.analytical_lenses'), 'Missing analytical_lenses DDL');
  assert(sql.includes('CREATE TABLE IF NOT EXISTS public.working_note_generation_runs'), 'Missing working_note_generation_runs DDL');
  assert(sql.includes('ENABLE ROW LEVEL SECURITY'), 'Missing RLS enablement');
  assert(sql.includes('REVOKE ALL ON TABLE public.analytical_lenses FROM PUBLIC, anon, authenticated'), 'Missing strict revoke on analytical_lenses');
  assert(sql.includes('REVOKE ALL ON TABLE public.working_note_generation_runs FROM PUBLIC, anon, authenticated'), 'Missing strict revoke on working_note_generation_runs');
  assert(!sql.includes('CREATE TABLE IF NOT EXISTS public.profile_working_notes'), 'profile_working_notes must remain deferred from Phase 1');
  console.log('[2/6] Migration 043 structural & security guards verified.');

  // 3. Build real Natal & Timing Digests from AstroWay Chris 4
  const awRaw = JSON.parse(
    fs.readFileSync(path.resolve(root, 'scripts/fixtures/astroway-chris4-sanitized.json'), 'utf8')
  );
  const targetDate = '2026-12-15';
  const awInstant = resolveCanonicalBirthInstant(awRaw.canonicalInput);
  const awCompiled = compileV2FoundationalChart({
    instant: awInstant,
    astroWayRaw: awRaw.layerA,
    options: {
      targetDateIso: targetDate,
      includeLocalModules: true,
      preferLocalAshtakavarga: true,
    },
  });
  const awLayerC = prepareLayerCAnalyticalInput(awCompiled);
  const awK01ToK04 = buildAnalyticalKernelK03K04Bundle(awLayerC, {
    productionLean: false,
    laboratoryActive: true,
  });
  const awK01ToK07 = evaluateK05ToK07FromK04Bundle(awK01ToK04, {
    productionLean: false,
    laboratoryActive: true,
  });
  const awQ01 = evaluateQ01FromK07Bundle(awK01ToK07, {
    productionLean: false,
    laboratoryActive: true,
  });
  const awQ02 = evaluateQ02FromQ01AndK07({
    k01ToK07Bundle: awK01ToK07,
    q01Output: awQ01,
    productionLean: false,
    laboratoryActive: true,
  });
  const awQ03Q04 = evaluateQ03Q04CombinedPackage(awK01ToK07, awQ02, {
    q03Options: { angularUncertaintyEnvelopeDeg: 0.1, productionLean: false, laboratoryActive: true },
    q04Options: { productionLean: false, laboratoryActive: true },
  });
  const awQ05Q06 = evaluateQ05Q06CombinedPackage(
    awK01ToK07,
    awQ02,
    awQ03Q04.q03.diagnostic,
    awQ03Q04.q04.diagnostic,
    { productionLean: false, laboratoryActive: true }
  );
  const awQ07Q08 = evaluateQ07Q08CombinedPackage({
    k01ToK07Bundle: awK01ToK07,
    q01Output: awQ01,
    q02Output: awQ02,
    q03Output: awQ03Q04.q03.diagnostic,
    q04Output: awQ03Q04.q04.diagnostic,
    q05q06Output: awQ05Q06,
    options: {
      birthInstant: awInstant,
      scenarios: { budget: { maxScenarios: 20 } },
      productionLean: false,
      laboratoryActive: true,
    },
  });
  const awK08K09 = evaluateDev07K08K09Pipeline({
    k01ToK07Bundle: awK01ToK07,
    q07q08Output: awQ07Q08,
    options: {
      referenceDateIso: targetDate,
      productionLean: false,
      laboratoryActive: true,
    },
  });

  const awNatalBundle: ChartIntelligenceNatalBundle = {
    engineBundleVersion: CHART_INTELLIGENCE_BUNDLE_VERSION,
    profileId: 'chris-4-astroway-sanitized',
    profileUpdatedAt: String(awRaw.sourceStats?.capturedAtUtc || '2026-11-27T11:18:46.958Z'),
    birthInputRevision: awInstant.inputFingerprint,
    chartInputRevision: awCompiled.layerBMaster.canonicalStrength?.chartFingerprint ?? null,
    natalCacheIdentityHash: sha256Hex(
      JSON.stringify({
        version: CHART_INTELLIGENCE_BUNDLE_VERSION,
        k08: awK08K09.natalCacheIdentityHash,
        q07q08: awQ07Q08.cacheIdentityHash,
      })
    ),
    bridge: {
      instant: awInstant,
      compiledFoundationalChart: awCompiled,
      bridgeReport: {
        bridgeStatus: 'full_canonical',
        provenanceSource: 'AstroWay V1 Capture (68/72 endpoints)',
        canonicalLayerAUsed: true,
        canonicalEndpointsUsed: ['astroway_capture'],
        upgradedStrengthLocally: true,
        canonicalStrengthStatus: 'verified_local',
        nodeConvention: 'mean',
        ayanamsa: 'Lahiri',
        houseFrameSupport: { wholeSign: true, sripati: true, placidusKp: true },
        missingInputs: [],
        caveats: [],
        datasetReadiness: {
          minimumChartReady: awCompiled.manifest.minimumChartReadiness.ready,
          comprehensiveFoundationalReady: awCompiled.manifest.comprehensiveFoundationalCompleteness.ready,
          completenessRatio: awCompiled.manifest.comprehensiveFoundationalCompleteness.completenessRatio,
        },
      },
    },
    compiledChart: awCompiled,
    layerCInput: awLayerC,
    k01ToK07: awK01ToK07,
    q01: awQ01,
    q02: awQ02,
    q03: awQ03Q04.q03.diagnostic,
    q04: awQ03Q04.q04.diagnostic,
    q05q06: awQ05Q06,
    q07q08: awQ07Q08,
    k08: awK08K09.k08Deliverability,
    computedAtUtc: '2026-12-15T00:00:00.000Z',
    prunedForProductionLean: false,
  };

  const awEngine = runChartIntelligenceTemporalStage(awNatalBundle, {
    targetDateIso: targetDate,
    targetUtcIso: `${targetDate}T12:00:00.000Z`,
    ianaTimezone: 'Asia/Kolkata',
    productionLean: false,
    laboratoryActive: true,
  });

  const natalDigest = extractNatalAnalyticalDigest({
    natalBundle: awNatalBundle,
    profileMeta: {
      profileId: awRaw.canonicalInput.profileId,
      profileName: awRaw.canonicalInput.name,
      birthDate: awRaw.canonicalInput.birthDate,
      birthTime: awRaw.canonicalInput.birthTime,
      ianaTimezone: awRaw.canonicalInput.ianaTimezone,
    },
  });

  const timingDigest = extractTimingAnalyticalDigest({
    engineResult: awEngine,
    profileMeta: {
      profileId: awRaw.canonicalInput.profileId,
      profileName: awRaw.canonicalInput.name,
    },
  });

  const preNatalDigestHash = hashDeterministic(natalDigest);
  const preTimingDigestHash = hashDeterministic(timingDigest);

  // 4. Verify Catalog Parity against live extracted Digest objects
  const natalCatalog = DIGEST_SOURCE_CATALOG.find((g) => g.digestKind === 'natal')!;
  const timingCatalog = DIGEST_SOURCE_CATALOG.find((g) => g.digestKind === 'timing')!;
  assert(natalCatalog.blocks.length === 8, `Expected 8 natal blocks, got ${natalCatalog.blocks.length}`);
  assert(timingCatalog.blocks.length === 7, `Expected 7 timing blocks, got ${timingCatalog.blocks.length}`);

  for (const block of natalCatalog.blocks) {
    const blockVal = (natalDigest as unknown as Record<string, unknown>)[block.key];
    assert(blockVal && typeof blockVal === 'object', `Missing natal block "${block.key}" in runtime digest`);
    const rec = blockVal as Record<string, unknown>;
    for (const sub of block.subModules) {
      assert(sub.key in rec, `Missing natal sub-module "${block.key}.${sub.key}" in runtime digest`);
    }
  }
  for (const block of timingCatalog.blocks) {
    const blockVal = (timingDigest as unknown as Record<string, unknown>)[block.key];
    assert(blockVal && typeof blockVal === 'object', `Missing timing block "${block.key}" in runtime digest`);
    const rec = blockVal as Record<string, unknown>;
    for (const sub of block.subModules) {
      assert(sub.key in rec, `Missing timing sub-module "${block.key}.${sub.key}" in runtime digest`);
    }
  }
  console.log('[3/6] Hierarchical Digest Source Catalog verified against live AstroWay Chris 4 Natal (8 blocks) & Timing (7 blocks) schemas.');

  // 5. Verify normalization, deduplication, upward collapse & scope derivation
  const dedupParentChild = normalizeSourceSpec({
    selectedPaths: [
      'natal.classicalDossier.planetsAll9',
      'natal',
      'natal.natalK10Adjudication',
      'bogus.invalid.path',
    ],
  });
  assert(
    JSON.stringify(dedupParentChild.spec.selectedPaths) === JSON.stringify(['natal']),
    `Parent 'natal' must supersede children; got ${JSON.stringify(dedupParentChild.spec.selectedPaths)}`
  );
  assert(
    dedupParentChild.invalidPaths.length === 1 && dedupParentChild.invalidPaths[0] === 'bogus.invalid.path',
    'Expected invalid path capture'
  );

  const upwardCollapseBlock = normalizeSourceSpec({
    selectedPaths: [
      'natal.planetaryIntelligence.summaryNotes',
      'natal.planetaryIntelligence.byPlanet',
    ],
  });
  assert(
    JSON.stringify(upwardCollapseBlock.spec.selectedPaths) === JSON.stringify(['natal.planetaryIntelligence']),
    `All sub-modules selected should collapse to block path; got ${JSON.stringify(upwardCollapseBlock.spec.selectedPaths)}`
  );

  assert(
    deriveScopeClassification({ selectedPaths: ['natal.classicalDossier.planetsAll9'] }) === 'natal_only',
    'Expected natal_only scope classification'
  );
  assert(
    deriveScopeClassification({
      selectedPaths: ['natal.natalK10Adjudication', 'timing.chronologicalIntelligence.activeIntervals'],
    }) === 'timing_dependent',
    'Expected timing_dependent scope classification'
  );
  console.log('[4/6] Deduplication, upward collapse, invalid path handling & scope derivation verified.');

  // 6. Verify slicing, token reduction, mandatory epistemic header, order-independence & immutability
  const wholeNatal = assembleDigestSourcePayload({
    natalDigest,
    timingDigest: null,
    sourceSpec: { selectedPaths: ['natal'] },
  });
  const granularNatal = assembleDigestSourcePayload({
    natalDigest,
    timingDigest: null,
    sourceSpec: {
      selectedPaths: [
        'natal.classicalDossier.planetsAll9',
        'natal.classicalDossier.vargas',
      ],
    },
  });
  const granularNatalReordered = assembleDigestSourcePayload({
    natalDigest,
    timingDigest: null,
    sourceSpec: {
      selectedPaths: [
        'natal.classicalDossier.vargas',
        'natal.classicalDossier.planetsAll9',
      ],
    },
  });

  assert(
    granularNatal.assembledSourceBytes < wholeNatal.assembledSourceBytes * 0.35,
    `Expected granular slice (${granularNatal.assembledSourceBytes} B) to be much smaller than whole natal (${wholeNatal.assembledSourceBytes} B)`
  );
  assert(
    granularNatal.sourceSpecHash === granularNatalReordered.sourceSpecHash &&
      granularNatal.assembledSourceHash === granularNatalReordered.assembledSourceHash,
    'Canonical assembly hash must be independent of selection order'
  );
  assert(granularNatal.ignoredInvalidPaths.length === 0, 'Expected 0 invalid paths');
  assert(granularNatal.missingRequestedPaths.length === 0, 'Expected 0 missing paths');

  // Mandatory epistemic header must be present & accurate even when epistemicFoundation was NOT selected
  const parsedGranular = JSON.parse(granularNatal.compactJson) as Record<string, unknown>;
  assert(!('epistemicFoundation' in ((parsedGranular.natal as Record<string, unknown>) ?? {})), 'epistemicFoundation block should not be present when unselected');
  const hdr = granularNatal.mandatoryEpistemicHeader;
  assert(hdr.epistemicLocks.compositeAuthorized === false, 'compositeAuthorized lock must be false');
  assert(hdr.epistemicLocks.canonicalEventProbability === null, 'canonicalEventProbability lock must be null');
  assert(hdr.epistemicLocks.empiricalStatus === 'not_validated', 'empiricalStatus must be not_validated');
  assert(hdr.epistemicLocks.rahuKetuShadbalaBavStrictlyNull === true, 'rahuKetuShadbalaBavStrictlyNull must be true');
  assert(hdr.epistemicLocks.nonSubtractionEnforced === true, 'nonSubtractionEnforced must be true');
  assert(hdr.epistemicLocks.scalarPdaProductBlocked === true, 'scalarPdaProductBlocked must be true');
  assert(hdr.provenance.natalEvidenceOrigin === 'full_canonical', `Expected full_canonical, got ${String(hdr.provenance.natalEvidenceOrigin)}`);
  assert(typeof hdr.identity.profileName === 'string' && hdr.identity.profileName.includes('Chris 4'), `Expected profileName containing Chris 4, got ${String(hdr.identity.profileName)}`);

  // Compact JSON only (no indentation formatting)
  assert(!granularNatal.compactJson.includes('\n  '), 'Compact JSON must not contain pretty-print indentation');

  // Combined cross-digest test + missing timing test
  const combinedSlice = assembleDigestSourcePayload({
    natalDigest,
    timingDigest,
    sourceSpec: {
      selectedPaths: [
        'natal.natalK10Adjudication.domainVerdictsAll9',
        'timing.chronologicalIntelligence.activeIntervals',
        'timing.convergenceAndAdjudicationAll9Domains.crossDomainSummaryTable',
      ],
    },
  });
  assert(combinedSlice.scopeClassification === 'timing_dependent', 'Combined selection must be timing_dependent');
  assert(combinedSlice.mandatoryEpistemicHeader.temporalTarget?.referenceDateIso === targetDate, 'Expected target date in header');
  const parsedCombined = JSON.parse(combinedSlice.compactJson) as Record<string, any>;
  assert(Array.isArray(parsedCombined.timing?.chronologicalIntelligence?.activeIntervals), 'Expected timing activeIntervals in combined slice');
  assert(Array.isArray(parsedCombined.timing?.convergenceAndAdjudicationAll9Domains?.crossDomainSummaryTable), 'Expected crossDomainSummaryTable in combined slice');
  assert(!('byDomain' in (parsedCombined.timing?.convergenceAndAdjudicationAll9Domains ?? {})), 'Unselected sub-module byDomain must be omitted');

  const missingTiming = assembleDigestSourcePayload({
    natalDigest,
    timingDigest: null,
    sourceSpec: { selectedPaths: ['timing.chronologicalIntelligence.activeIntervals'] },
  });
  assert(
    missingTiming.missingRequestedPaths.includes('timing.chronologicalIntelligence.activeIntervals'),
    'Missing timing digest must be recorded in missingRequestedPaths'
  );

  // Upstream immutability check
  assert(hashDeterministic(natalDigest) === preNatalDigestHash, 'NatalAnalyticalDigest was mutated!');
  assert(hashDeterministic(timingDigest) === preTimingDigestHash, 'TimingAnalyticalDigest was mutated!');

  console.log(
    `[5/6] Granular slicing & token budget verified: wholeNatal=${wholeNatal.assembledSourceBytes} B (~${wholeNatal.estimatedInputTokens} tokens) vs planets+vargas=${granularNatal.assembledSourceBytes} B (~${granularNatal.estimatedInputTokens} tokens), combined=${combinedSlice.assembledSourceBytes} B (~${combinedSlice.estimatedInputTokens} tokens).`
  );
  console.log(`[6/6] ALL Phase 1 checks passed in ${Date.now() - startedAt} ms.`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
```
<!-- SCRIPT_SOURCE_END path="scripts/verifyWorkingNotesPhase1.ts" bytes="17950" -->

### [S5-09] `scripts/verifyWorkingNotesPhase2.ts` (`ON_DEMAND`)
**Bytes:** `39,807` | **Lines:** `1,015` | **SHA-256:** `bc336adc1c53bc9b9090f74db78215042c65d931586f507353b3c4a3666fe99e`

<!-- SCRIPT_SOURCE_START path="scripts/verifyWorkingNotesPhase2.ts" anchor="S5-09" tier="ON_DEMAND" sha256="bc336adc1c53bc9b9090f74db78215042c65d931586f507353b3c4a3666fe99e" bytes="39807" lines="1015" line_endings="LF" trailing_newline="true" utf8_bom="false" fence="```" -->
```ts
/**
 * Offline Acceptance Verification Suite — Working Notes Generator Phase 2
 *
 * Verifies:
 *  1. Zero `node:*` built-in imports in `server/services/workingNotes/` & `server/routes/adminWorkingNotes.ts`
 *     and zero fixture imports in `components/` or `lib/`.
 *  2. Fixture registry metadata & privacy isolation (`astroway_chris4`, `freeastroapi_chris4_v2`, `freeastroapi_synthetic_v2`).
 *  3. Digest Assembler:
 *     - On-demand timing skip when `needTiming: false` vs upgrade reuse when `needTiming: true`
 *     - Bounded LRU cache (max 8 entries, hit/miss behavior)
 *     - Inspection tree privacy (no lat/lon in `identitySummary`) + module slicing
 *     - Strict `uploaded_digest` validation (400 on malformed JSON, missing blocks, epistemic locks, `__proto__`)
 *     - `db_profile` + Mode B `persisted_slice_projection` fallback via mocked Supabase
 *  4. Repository CRUD, automatic `scope_classification` derivation, retired model rejection on create/update/rollback,
 *     and zero heavy-column `select('*')` queries.
 *  5. Express Admin Working Notes REST APIs (`/catalog`, `/lenses`, `/charts`, `/inspect-digest`, `/preview-source`, `/runs`)
 *     and `403 ADMIN_LAB_FORBIDDEN` + `Cache-Control: private, no-store`.
 *
 * ZERO live DB calls, ZERO OpenRouter/LLM calls, ZERO queue dispatches.
 */

import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import {
  buildAllNatalSlicesMap,
  projectChartIntelligenceSlice,
  projectOverviewTimingOverlay,
  runChartIntelligenceNatalPipeline,
  runChartIntelligenceTemporalStage,
} from '../server/services/chartIntelligence';
import { setSnapshotStoreSupabaseOverrideForTest } from '../server/services/chartIntelligenceSnapshotStore';
import {
  assembleChartDigests,
  buildDigestInspectionTree,
  clearDigestAssemblerCacheForTest,
  DigestAssemblyError,
  extractDigestModuleSlice,
  getDigestAssemblerCacheStatsForTest,
  setDigestAssemblerSupabaseOverrideForTest,
} from '../server/services/workingNotes/digestAssembler';
import {
  getBenchmarkFixtureEntry,
  listBenchmarkFixtures,
} from '../server/services/workingNotes/fixtureRegistry';
import {
  createAnalyticalLens,
  deleteAnalyticalLens,
  LENS_COLS,
  listChartProfilesForWorkingNotes,
  listWorkingNoteRuns,
  rollbackAnalyticalLens,
  RUN_LIST_COLS,
  setWorkingNotesRepositorySupabaseOverrideForTest,
  updateAnalyticalLens,
  WorkingNotesRepoError,
} from '../server/services/workingNotes/repository';
import { assembleDigestSourcePayload } from '../server/services/workingNotes/sourceSlicer';
import adminWorkingNotesRouter from '../server/routes/adminWorkingNotes';
import type { AnalyticalLensRecord, WorkingNoteRunRecord } from '../lib/workingNotesTypes';
import { DEFAULT_OPENROUTER_MODEL, RETIRED_OPENROUTER_MODEL_IDS } from '../lib/modelDefaults';

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) {
    throw new Error(`PHASE 2 VERIFICATION FAILED: ${msg}`);
  }
}

async function assertRejectsWithStatus(
  fn: () => Promise<unknown>,
  expectedStatus: number,
  label: string
): Promise<void> {
  let caught: unknown = null;
  try {
    await fn();
  } catch (err) {
    caught = err;
  }
  assert(caught !== null, `${label}: expected rejection but resolved`);
  const status = (caught as { statusCode?: number }).statusCode;
  assert(
    status === expectedStatus,
    `${label}: expected statusCode ${expectedStatus}, got ${String(status)} (${String(caught)})`
  );
}

function scanFilesForPattern(targets: string[], pattern: RegExp): string[] {
  const hits: string[] = [];
  for (const target of targets) {
    if (!fs.existsSync(target)) continue;
    const stat = fs.statSync(target);
    if (stat.isDirectory()) {
      for (const entry of fs.readdirSync(target, { withFileTypes: true })) {
        hits.push(...scanFilesForPattern([path.join(target, entry.name)], pattern));
      }
    } else if (target.endsWith('.ts') || target.endsWith('.tsx')) {
      const content = fs.readFileSync(target, 'utf8');
      if (pattern.test(content)) {
        hits.push(target);
      }
    }
  }
  return hits;
}

/**
 * Minimal in-memory Supabase query builder mock supporting `.from()`, `.select()`,
 * `.insert()`, `.update()`, `.delete()`, `.eq()`, `.or()`, `.gt()`, `.order()`,
 * `.limit()`, `.range()`, `.maybeSingle()`, `.single()`, and `.rpc()`.
 */
function createMockSupabase(config: {
  profiles?: Array<Record<string, unknown>>;
  snapshots?: Array<Record<string, unknown>>;
  temporalSnapshots?: Array<Record<string, unknown>>;
  slicesByKey?: Record<string, unknown>;
  lenses?: AnalyticalLensRecord[];
  runs?: WorkingNoteRunRecord[];
  recordedSelects?: Array<{ table: string; columns: string }>;
}) {
  const lenses: AnalyticalLensRecord[] = [...(config.lenses ?? [])];
  const runs: WorkingNoteRunRecord[] = [...(config.runs ?? [])];
  const profiles = config.profiles ?? [];
  const snapshots = config.snapshots ?? [];
  const temporalSnapshots = config.temporalSnapshots ?? [];
  const slicesByKey = config.slicesByKey ?? {};
  const recordedSelects = config.recordedSelects ?? [];
  let lensSeq = 1;

  function makeTableBuilder(table: string) {
    let op: 'select' | 'insert' | 'update' | 'delete' = 'select';
    let selectCols = '*';
    let selectOpts: { count?: string } | undefined;
    let insertPayload: Record<string, unknown> | null = null;
    let updatePayload: Record<string, unknown> | null = null;
    const eqFilters: Array<[string, unknown]> = [];
    let orExpr: string | null = null;
    let rangeBounds: [number, number] | null = null;
    let limitCount: number | null = null;
    let orderSpec: { col: string; asc: boolean } | null = null;

    const execute = async (expectSingleMode: 'many' | 'maybeSingle' | 'single') => {
      if (op === 'select') {
        recordedSelects.push({ table, columns: selectCols });
        let rows: Array<Record<string, unknown>> = [];
        if (table === 'profiles') rows = [...profiles];
        else if (table === 'profile_analytical_snapshots') rows = [...snapshots];
        else if (table === 'profile_temporal_snapshots') rows = [...temporalSnapshots];
        else if (table === 'analytical_lenses') rows = lenses.map((l) => ({ ...l }));
        else if (table === 'working_note_generation_runs') rows = runs.map((r) => ({ ...r }));

        for (const [k, v] of eqFilters) {
          rows = rows.filter((r) => r[k] === v);
        }
        if (orExpr) {
          const m = orExpr.match(/%([^%]+)%/);
          const q = m ? m[1].toLowerCase() : '';
          if (q) {
            rows = rows.filter((r) =>
              ['name', 'short_name', 'birth_city', 'birth_country'].some((field) =>
                String(r[field] || '')
                  .toLowerCase()
                  .includes(q)
              )
            );
          }
        }
        if (orderSpec) {
          const { col, asc } = orderSpec;
          rows.sort((a, b) => {
            const av = a[col] ?? '';
            const bv = b[col] ?? '';
            if (av === bv) return 0;
            return (av < bv ? -1 : 1) * (asc ? 1 : -1);
          });
        }
        const total = rows.length;
        if (rangeBounds) {
          rows = rows.slice(rangeBounds[0], rangeBounds[1] + 1);
        }
        if (limitCount !== null) {
          rows = rows.slice(0, limitCount);
        }

        if (expectSingleMode === 'maybeSingle') {
          return { data: rows[0] ?? null, error: null };
        }
        if (expectSingleMode === 'single') {
          return rows[0]
            ? { data: rows[0], error: null }
            : { data: null, error: { code: 'PGRST116', message: 'Not found' } };
        }
        return { data: rows, error: null, count: selectOpts?.count === 'exact' ? total : undefined };
      }

      if (op === 'insert' && table === 'analytical_lenses' && insertPayload) {
        const now = new Date().toISOString();
        const created: AnalyticalLensRecord = {
          id: `00000000-0000-4000-8000-${String(lensSeq++).padStart(12, '0')}`,
          slug: String(insertPayload.slug),
          name: String(insertPayload.name),
          description: String(insertPayload.description ?? ''),
          scope_classification: insertPayload.scope_classification as AnalyticalLensRecord['scope_classification'],
          source_spec_json: insertPayload.source_spec_json as AnalyticalLensRecord['source_spec_json'],
          system_prompt: String(insertPayload.system_prompt ?? ''),
          user_prompt_template: String(insertPayload.user_prompt_template ?? ''),
          model_id: (insertPayload.model_id as string | null) ?? null,
          model_params_json: (insertPayload.model_params_json as AnalyticalLensRecord['model_params_json']) ?? {},
          is_active: insertPayload.is_active !== false,
          sort_order: Number(insertPayload.sort_order ?? 100),
          version: Number(insertPayload.version ?? 1),
          previous_versions: (insertPayload.previous_versions as AnalyticalLensRecord['previous_versions']) ?? [],
          updated_by: (insertPayload.updated_by as string | null) ?? null,
          created_at: now,
          updated_at: now,
        };
        if (lenses.some((l) => l.slug === created.slug)) {
          return { data: null, error: { code: '23505', message: 'duplicate key value violates unique constraint' } };
        }
        lenses.push(created);
        return { data: { ...created }, error: null };
      }

      if (op === 'update' && table === 'analytical_lenses' && updatePayload) {
        const idEq = eqFilters.find(([k]) => k === 'id')?.[1];
        const idx = lenses.findIndex((l) => l.id === idEq);
        if (idx === -1) {
          return { data: null, error: { code: 'PGRST116', message: 'Lens not found' } };
        }
        const next = { ...lenses[idx], ...updatePayload } as AnalyticalLensRecord;
        lenses[idx] = next;
        return { data: { ...next }, error: null };
      }

      if (op === 'delete' && table === 'analytical_lenses') {
        const idEq = eqFilters.find(([k]) => k === 'id')?.[1];
        const idx = lenses.findIndex((l) => l.id === idEq);
        if (idx !== -1) lenses.splice(idx, 1);
        return { data: null, error: null };
      }

      return { data: null, error: { code: 'UNSUPPORTED_MOCK', message: `Unsupported ${op} on ${table}` } };
    };

    const builder: any = {
      select(cols: string, opts?: { count?: string }) {
        selectCols = cols;
        selectOpts = opts;
        return builder;
      },
      insert(payload: Record<string, unknown>) {
        op = 'insert';
        insertPayload = payload;
        return builder;
      },
      update(payload: Record<string, unknown>) {
        op = 'update';
        updatePayload = payload;
        return builder;
      },
      delete() {
        op = 'delete';
        return builder;
      },
      eq(col: string, val: unknown) {
        eqFilters.push([col, val]);
        return builder;
      },
      or(expr: string) {
        orExpr = expr;
        return builder;
      },
      gt() {
        return builder;
      },
      order(col: string, opts?: { ascending?: boolean }) {
        orderSpec = { col, asc: opts?.ascending !== false };
        return builder;
      },
      range(from: number, to: number) {
        rangeBounds = [from, to];
        return builder;
      },
      limit(n: number) {
        limitCount = n;
        return builder;
      },
      maybeSingle() {
        return execute('maybeSingle');
      },
      single() {
        return execute('single');
      },
      then(resolve: (val: unknown) => void, reject?: (err: unknown) => void) {
        return execute('many').then(resolve, reject);
      },
    };
    return builder;
  }

  return {
    from(table: string) {
      return makeTableBuilder(table);
    },
    async rpc(fnName: string, args: Record<string, unknown>) {
      if (fnName === 'get_natal_snapshot_slice') {
        const snap = snapshots[0];
        const sliceKey = String(args.p_slice_key || '');
        const slicePayload = slicesByKey[sliceKey];
        if (!snap || !slicePayload) {
          return { data: [], error: null };
        }
        return {
          data: [
            {
              natal_cache_identity_hash: snap.natal_cache_identity_hash,
              engine_bundle_version: snap.engine_bundle_version,
              dataset_provenance_json: snap.dataset_provenance_json,
              updated_at: snap.updated_at,
              slice_payload: slicePayload,
            },
          ],
          error: null,
        };
      }
      return { data: null, error: { code: '42883', message: `function ${fnName} does not exist` } };
    },
  } as any;
}

async function dispatchRouterRequest(params: {
  router: express.Router;
  method: 'GET' | 'POST' | 'PUT' | 'DELETE';
  url: string;
  body?: unknown;
  isAdmin?: boolean;
}): Promise<{ status: number; headers: Record<string, string>; body: any }> {
  const app = express();
  app.use(express.json({ limit: '12mb' }));
  app.use((req: any, _res, next) => {
    req.appUser = {
      id: 'admin-test-user-1',
      email: 'admin@cosmiccouncil.pro',
      is_admin: params.isAdmin !== false,
    };
    next();
  });
  app.use('/api/admin/working-notes', params.router);

  return new Promise((resolve, reject) => {
    const server = app.listen(0, '127.0.0.1', async () => {
      try {
        const addr = server.address() as { port: number };
        const res = await fetch(`http://127.0.0.1:${addr.port}/api/admin/working-notes${params.url}`, {
          method: params.method,
          headers: params.body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
          body: params.body !== undefined ? JSON.stringify(params.body) : undefined,
        });
        const headers: Record<string, string> = {};
        res.headers.forEach((v, k) => {
          headers[k.toLowerCase()] = v;
        });
        const text = await res.text();
        const parsed = text ? JSON.parse(text) : null;
        resolve({ status: res.status, headers, body: parsed });
      } catch (err) {
        reject(err);
      } finally {
        server.close();
      }
    });
  });
}

async function run() {
  const startedAt = Date.now();
  const root = process.cwd();

  // 1. Web-purity & client isolation checks
  const nodeViolations = scanFilesForPattern(
    [
      path.resolve(root, 'server/services/workingNotes'),
      path.resolve(root, 'server/routes/adminWorkingNotes.ts'),
    ],
    /(?:from\s+['"]node:|require\(['"]node:)/
  );
  assert(
    nodeViolations.length === 0,
    `Forbidden node:* imports detected in: ${nodeViolations.join(', ')}`
  );

  const clientFixtureLeaks = scanFilesForPattern(
    [path.resolve(root, 'components'), path.resolve(root, 'lib')],
    /(?:from\s+['"][^'"]*(?:fixtureRegistry|scripts\/fixtures|astroway-chris4-sanitized|freeastroapi-v2-synthetic-layer-a-sanitized|chris-4-birth-chart_8e64429a)|(?:import|require)\s*\([^)]*(?:fixtureRegistry|scripts\/fixtures))/
  );
  assert(
    clientFixtureLeaks.length === 0,
    `Raw fixtures or fixtureRegistry leaked into client bundle: ${clientFixtureLeaks.join(', ')}`
  );
  console.log('[1/6] Web-purity (0 node:* imports) & zero client fixture leakage verified.');

  // 2. Benchmark fixture registry
  const fixtures = listBenchmarkFixtures();
  assert(fixtures.length === 3, `Expected 3 benchmark fixtures, got ${fixtures.length}`);
  for (const f of fixtures) {
    assert(f.fixtureKey && f.label && f.description && f.expectedOrigin, `Incomplete fixture metadata: ${JSON.stringify(f)}`);
    assert(!('latitude' in (f as unknown as Record<string, unknown>)), 'Fixture metadata must not leak latitude');
    assert(!('longitude' in (f as unknown as Record<string, unknown>)), 'Fixture metadata must not leak longitude');
  }
  const awEntry = getBenchmarkFixtureEntry('astroway_chris4');
  const faChris4 = getBenchmarkFixtureEntry('freeastroapi_chris4_v2');
  const faSynth = getBenchmarkFixtureEntry('freeastroapi_synthetic_v2');
  assert(awEntry?.executionKind === 'astroway_layer_a', 'astroway_chris4 kind mismatch');
  assert(faChris4?.executionKind === 'saved_profile_bridge', 'freeastroapi_chris4_v2 kind mismatch');
  assert(faSynth?.executionKind === 'saved_profile_bridge', 'freeastroapi_synthetic_v2 kind mismatch');
  assert(getBenchmarkFixtureEntry('nonexistent') === null, 'Unknown fixture should return null');
  console.log('[2/6] Benchmark fixture registry verified (3 fixtures, privacy-safe metadata).');

  // 3. Digest Assembler: on-demand timing skip, cache hit, upgrade reuse, tree & slice, LRU limit, uploaded JSON
  clearDigestAssemblerCacheForTest();

  const awNatalOnly = await assembleChartDigests({
    chartSourceKind: 'fixture',
    fixtureKey: 'astroway_chris4',
    targetDateIso: '2026-12-15',
    houseFrame: 'whole_sign',
    needTiming: false,
  });
  assert(awNatalOnly.natalDigest !== null, 'Expected natalDigest for astroway_chris4');
  assert(awNatalOnly.timingDigest === null, 'timingDigest must be null when needTiming is false');
  assert(awNatalOnly.evidenceOrigin.natal === 'full_canonical', `Expected full_canonical, got ${awNatalOnly.evidenceOrigin.natal}`);
  assert(awNatalOnly.cacheHit === false, 'First call must not be cacheHit');

  const awNatalCacheHit = await assembleChartDigests({
    chartSourceKind: 'fixture',
    fixtureKey: 'astroway_chris4',
    targetDateIso: '2026-12-15',
    houseFrame: 'whole_sign',
    needTiming: false,
  });
  assert(awNatalCacheHit.cacheHit === true, 'Second identical natal-only call must hit LRU cache');
  assert(awNatalCacheHit.timingDigest === null, 'Cached natal-only call should still omit timingDigest when needTiming=false');

  const awUpgradedTiming = await assembleChartDigests({
    chartSourceKind: 'fixture',
    fixtureKey: 'astroway_chris4',
    targetDateIso: '2026-12-15',
    houseFrame: 'whole_sign',
    needTiming: true,
  });
  assert(awUpgradedTiming.natalDigest !== null, 'Upgraded call must retain natalDigest');
  assert(awUpgradedTiming.timingDigest !== null, 'Upgraded call must compute timingDigest');
  assert(awUpgradedTiming.natalReusedFromCache === true, 'Timing upgrade must reuse cached natalBundle');
  assert(awUpgradedTiming.evidenceOrigin.timing === 'full_canonical', 'Expected full_canonical timing origin');

  const awTimingCacheHit = await assembleChartDigests({
    chartSourceKind: 'fixture',
    fixtureKey: 'astroway_chris4',
    targetDateIso: '2026-12-15',
    houseFrame: 'whole_sign',
    needTiming: true,
  });
  assert(awTimingCacheHit.cacheHit === true, 'Subsequent timing call must be full LRU cacheHit');

  // Check FreeAstroAPI Chris 4 + inspection tree privacy + slice extraction
  const faRes = await assembleChartDigests({
    chartSourceKind: 'fixture',
    fixtureKey: 'freeastroapi_chris4_v2',
    targetDateIso: '2026-12-15',
    houseFrame: 'whole_sign',
    needTiming: true,
  });
  assert(faRes.evidenceOrigin.natal === 'partial_bridged', `Expected partial_bridged, got ${faRes.evidenceOrigin.natal}`);
  const tree = buildDigestInspectionTree(faRes);
  assert(tree.groups.length === 2, 'Inspection tree should have natal and timing groups');
  assert(!('latitude' in (tree.identitySummary as unknown as Record<string, unknown>)), 'identitySummary must omit latitude');
  assert(!('longitude' in (tree.identitySummary as unknown as Record<string, unknown>)), 'identitySummary must omit longitude');
  const planetSlice = extractDigestModuleSlice({
    assembled: faRes,
    modulePath: 'natal.classicalDossier.planetsAll9',
  });
  assert(planetSlice.bytes > 200, 'Expected non-empty planetsAll9 slice');
  let badSliceErr: unknown = null;
  try {
    extractDigestModuleSlice({ assembled: faRes, modulePath: 'natal.nonExistent.field' });
  } catch (err) {
    badSliceErr = err;
  }
  assert(
    badSliceErr instanceof DigestAssemblyError && badSliceErr.statusCode === 400,
    'Invalid modulePath must throw DigestAssemblyError(400)'
  );

  // Synthetic fixture check
  const synthRes = await assembleChartDigests({
    chartSourceKind: 'fixture',
    fixtureKey: 'freeastroapi_synthetic_v2',
    targetDateIso: '2026-12-12',
    needTiming: false,
  });
  assert(synthRes.evidenceOrigin.natal === 'partial_bridged', 'Expected partial_bridged for synthetic fixture');

  // Verify LRU eviction at max 8 entries
  for (let i = 1; i <= 10; i++) {
    await assembleChartDigests({
      chartSourceKind: 'fixture',
      fixtureKey: 'freeastroapi_synthetic_v2',
      targetDateIso: `2026-12-${String(10 + i).padStart(2, '0')}`,
      needTiming: false,
    });
  }
  const lruStats = getDigestAssemblerCacheStatsForTest();
  assert(lruStats.size <= 8, `LRU cache exceeded max 8 entries (got ${lruStats.size})`);

  // Uploaded digest validation (valid + invalid)
  const uploadedSingle = await assembleChartDigests({
    chartSourceKind: 'uploaded_digest',
    uploadedDigest: awUpgradedTiming.natalDigest,
    needTiming: false,
  });
  assert(uploadedSingle.natalDigest !== null && uploadedSingle.timingDigest === null, 'Uploaded single natal digest failed');

  const uploadedBundle = await assembleChartDigests({
    chartSourceKind: 'uploaded_digest',
    uploadedDigest: JSON.stringify({
      natalDigest: awUpgradedTiming.natalDigest,
      timingDigest: awUpgradedTiming.timingDigest,
    }),
    needTiming: true,
  });
  assert(uploadedBundle.natalDigest !== null && uploadedBundle.timingDigest !== null, 'Uploaded bundle failed');

  await assertRejectsWithStatus(
    () => assembleChartDigests({ chartSourceKind: 'uploaded_digest', uploadedDigest: '{bad json' }),
    400,
    'Malformed JSON upload'
  );
  await assertRejectsWithStatus(
    () =>
      assembleChartDigests({
        chartSourceKind: 'uploaded_digest',
        uploadedDigest: { digestKind: 'natal_analytical_digest', schemaVersion: '1.0' },
      }),
    400,
    'Missing required blocks upload'
  );
  const badLockDigest = JSON.parse(JSON.stringify(awUpgradedTiming.natalDigest));
  badLockDigest.epistemicFoundation.epistemicLocks.compositeAuthorized = true;
  await assertRejectsWithStatus(
    () => assembleChartDigests({ chartSourceKind: 'uploaded_digest', uploadedDigest: badLockDigest }),
    400,
    'Epistemic lock violation upload'
  );
  const protoJson = '{"__proto__":{"polluted":true},"digestKind":"natal_analytical_digest"}';
  await assertRejectsWithStatus(
    () => assembleChartDigests({ chartSourceKind: 'uploaded_digest', uploadedDigest: protoJson }),
    400,
    'Prototype pollution key upload'
  );
  console.log('[3/6] Digest Assembler (fixtures, on-demand timing, LRU<=8, uploaded JSON validation) verified.');

  // 4. db_profile + Mode B persisted_slice_projection fallback via mocked Supabase
  assert(faChris4.executionKind === 'saved_profile_bridge', 'Need bridgeInput');
  const faBridge = faChris4.bridgeInput;
  const natalBundleForModeB = runChartIntelligenceNatalPipeline(faBridge, {
    productionLean: false,
    laboratoryActive: true,
  });
  const temporalEngineForModeB = runChartIntelligenceTemporalStage(natalBundleForModeB, {
    targetDateIso: '2026-12-15',
    targetUtcIso: '2026-12-15T12:00:00.000Z',
    productionLean: false,
    laboratoryActive: true,
  });
  const natalSlicesMap = buildAllNatalSlicesMap(temporalEngineForModeB);
  const temporalSlice = projectChartIntelligenceSlice(temporalEngineForModeB, 'temporal', {
    houseFrame: 'whole_sign',
    laboratoryActive: false,
  });
  const domainsSlice = projectChartIntelligenceSlice(temporalEngineForModeB, 'domains', {
    houseFrame: 'whole_sign',
    laboratoryActive: false,
  });
  const overviewTiming = projectOverviewTimingOverlay(temporalEngineForModeB);

  const modeBSlicesByKey: Record<string, unknown> = {
    ...natalSlicesMap,
    domains: domainsSlice,
    temporal: temporalSlice,
  };
  const modeBUpdatedAt = '2026-12-15T10:00:00.000Z';
  const modeBMockDb = createMockSupabase({
    profiles: [
      {
        id: 'mode-b-profile-1',
        user_id: 'user-mode-b',
        name: 'Mode B Test Profile',
        short_name: 'Mode B',
        is_default: false,
        birth_date: faBridge.birth_date,
        birth_time: faBridge.birth_time,
        birth_city: faBridge.birth_city,
        birth_state: faBridge.birth_state,
        birth_country: faBridge.birth_country,
        latitude: faBridge.latitude,
        longitude: faBridge.longitude,
        timezone_offset: faBridge.timezone_offset,
        is_activated: true,
        updated_at: modeBUpdatedAt,
        analytical_updated_at: modeBUpdatedAt,
        chart_json: null,
        canonical_layer_a_json: null,
      },
    ],
    snapshots: [
      {
        profile_id: 'mode-b-profile-1',
        user_id: 'user-mode-b',
        natal_cache_identity_hash: natalBundleForModeB.natalCacheIdentityHash,
        engine_bundle_version: natalBundleForModeB.engineBundleVersion,
        bridge_status: 'partial_bridged',
        updated_at: modeBUpdatedAt,
        dataset_provenance_json: {
          profileUpdatedAt: modeBUpdatedAt,
          analyticalUpdatedAt: modeBUpdatedAt,
          bridgeReport: natalBundleForModeB.bridge.bridgeReport,
        },
      },
    ],
    temporalSnapshots: [
      {
        profile_id: 'mode-b-profile-1',
        user_id: 'user-mode-b',
        natal_cache_identity_hash: natalBundleForModeB.natalCacheIdentityHash,
        target_date_iso: '2026-12-15',
        house_frame: 'whole_sign',
        transit_variant_key: 'default',
        expires_at: '2099-01-01T00:00:00.000Z',
        updated_at: modeBUpdatedAt,
        overview_timing_json: overviewTiming,
        temporal_slice_json: temporalSlice,
        domains_slice_json: domainsSlice,
      },
    ],
    slicesByKey: modeBSlicesByKey,
  });

  setDigestAssemblerSupabaseOverrideForTest(modeBMockDb);
  setSnapshotStoreSupabaseOverrideForTest(modeBMockDb);
  try {
    const modeBRes = await assembleChartDigests({
      chartSourceKind: 'db_profile',
      profileId: 'mode-b-profile-1',
      targetDateIso: '2026-12-15',
      houseFrame: 'whole_sign',
      mode: 'mode_b_persisted_slices',
      needTiming: true,
      bypassCache: true,
    });
    assert(
      modeBRes.evidenceOrigin.natal === 'persisted_slice_projection',
      `Expected Mode B natal origin persisted_slice_projection, got ${modeBRes.evidenceOrigin.natal}`
    );
    assert(
      modeBRes.evidenceOrigin.timing === 'persisted_slice_projection',
      `Expected Mode B timing origin persisted_slice_projection, got ${modeBRes.evidenceOrigin.timing}`
    );
    assert(
      (modeBRes.natalDigest?.epistemicFoundation?.omissionsAndLimitations?.structuredOmissions?.length ?? 0) > 0,
      'Mode B persisted slice projection must honestly disclose omissions'
    );
  } finally {
    setDigestAssemblerSupabaseOverrideForTest(null);
    setSnapshotStoreSupabaseOverrideForTest(null);
  }

  // Dry-run source preview check
  const natalOnlyPreview = assembleDigestSourcePayload({
    natalDigest: awUpgradedTiming.natalDigest,
    timingDigest: null,
    sourceSpec: { selectedPaths: ['natal.classicalDossier.planetsAll9'] },
  });
  assert(natalOnlyPreview.scopeClassification === 'natal_only', 'Expected natal_only preview');
  assert(natalOnlyPreview.assembledSourceBytes > 500, 'Expected non-empty natal preview');

  const timingPreview = assembleDigestSourcePayload({
    natalDigest: awUpgradedTiming.natalDigest,
    timingDigest: awUpgradedTiming.timingDigest,
    sourceSpec: {
      selectedPaths: [
        'natal.natalK10Adjudication.summaryCounts',
        'timing.convergenceAndAdjudicationAll9Domains.crossDomainSummaryTable',
      ],
    },
  });
  assert(timingPreview.scopeClassification === 'timing_dependent', 'Expected timing_dependent preview');
  assert(timingPreview.missingRequestedPaths.length === 0, 'Unexpected missing paths in timing preview');
  console.log('[4/6] Mode B persisted_slice_projection & dry-run source preview verified.');

  // 5. Repository CRUD, versioning, rollback, retired model rejection, zero select('*')
  const recordedSelects: Array<{ table: string; columns: string }> = [];
  const seededRetiredHistoryLens: AnalyticalLensRecord = {
    id: '00000000-0000-4000-8000-999999999999',
    slug: 'retired-history-lens',
    name: 'Retired History Test',
    description: '',
    scope_classification: 'natal_only',
    source_spec_json: { selectedPaths: ['natal.classicalDossier.ascendant'], includeAvailabilityFlags: true },
    system_prompt: 'sys',
    user_prompt_template: 'usr',
    model_id: DEFAULT_OPENROUTER_MODEL,
    model_params_json: {},
    is_active: true,
    sort_order: 10,
    version: 2,
    previous_versions: [
      {
        version: 1,
        name: 'Retired History Test v1',
        description: '',
        scope_classification: 'natal_only',
        source_spec_json: { selectedPaths: ['natal.classicalDossier.ascendant'], includeAvailabilityFlags: true },
        system_prompt: 'sys',
        user_prompt_template: 'usr',
        model_id: RETIRED_OPENROUTER_MODEL_IDS[0],
        model_params_json: {},
        archived_at: '2026-12-01T00:00:00.000Z',
      },
    ],
    created_at: '2026-12-01T00:00:00.000Z',
    updated_at: '2026-12-02T00:00:00.000Z',
  };

  const repoMockDb = createMockSupabase({
    lenses: [seededRetiredHistoryLens],
    profiles: [
      {
        id: 'prof-1',
        user_id: 'u-1',
        name: 'Aarav Sharma',
        short_name: 'Aarav',
        is_default: true,
        birth_date: '1990-05-14',
        birth_city: 'Jaipur',
        birth_state: 'Rajasthan',
        birth_country: 'India',
        latitude: 26.9124,
        longitude: 75.7873,
        is_activated: true,
        updated_at: '2026-12-10T00:00:00.000Z',
      },
    ],
    runs: [
      {
        id: 'run-1',
        run_kind: 'experimental',
        collection_run_id: null,
        lens_id: 'lens-1',
        lens_slug: 'natal-dossier',
        lens_name: 'Natal Dossier',
        lens_version: 1,
        chart_source_kind: 'fixture',
        profile_id: null,
        fixture_key: 'astroway_chris4',
        chart_label: 'Chris 4',
        scope_classification: 'natal_only',
        target_date_iso: '2026-12-15',
        house_frame: 'whole_sign',
        engine_bundle_version: 'v2',
        digest_schema_version: '1.0',
        evidence_origin: 'full_canonical',
        natal_cache_identity_hash: 'abc',
        temporal_cache_identity_hash: null,
        source_spec_hash: 'def',
        assembled_source_hash: 'ghi',
        assembled_source_bytes: 1200,
        estimated_input_tokens: 300,
        status: 'completed',
        model_used: DEFAULT_OPENROUTER_MODEL,
        prompt_snapshot_json: { system: 'secret' },
        output_markdown: '# Full Markdown Output',
        tokens_in: 300,
        tokens_out: 150,
        actual_cost_usd: 0.001,
        latency_ms: 900,
        error_message: null,
        created_by: 'admin-test-user-1',
        created_at: '2026-12-10T00:00:00.000Z',
        completed_at: '2026-12-10T00:00:01.000Z',
      },
    ],
    recordedSelects,
  });

  setWorkingNotesRepositorySupabaseOverrideForTest(repoMockDb);
  try {
    // Reject retired model on create
    await assertRejectsWithStatus(
      () =>
        createAnalyticalLens(
          {
            slug: 'bad-model-lens',
            name: 'Bad Model Lens',
            source_spec_json: { selectedPaths: ['natal.classicalDossier.ascendant'] },
            model_id: RETIRED_OPENROUTER_MODEL_IDS[0],
          },
          'admin-test-user-1'
        ),
      400,
      'Create lens with retired model'
    );

    // Create valid natal_only lens
    const created = await createAnalyticalLens(
      {
        slug: 'foundational-strength',
        name: 'Foundational Strength',
        source_spec_json: { selectedPaths: ['natal.classicalDossier.ascendant'] },
        system_prompt: 'Analyze foundational strength.',
        user_prompt_template: 'Focus on {{chartLabel}}',
        model_id: DEFAULT_OPENROUTER_MODEL,
        model_params_json: { temperature: 0.2, maxTokens: 2048 },
      },
      'admin-test-user-1'
    );
    assert(created.scope_classification === 'natal_only', 'Created lens should derive natal_only');
    assert(created.version === 1, 'Initial lens version must be 1');

    // Reject retired model on update
    await assertRejectsWithStatus(
      () =>
        updateAnalyticalLens(
          created.id,
          { model_id: RETIRED_OPENROUTER_MODEL_IDS[0] },
          'admin-test-user-1'
        ),
      400,
      'Update lens with retired model'
    );

    // Update adding timing path -> flips to timing_dependent & increments version
    const updated = await updateAnalyticalLens(
      created.id,
      {
        source_spec_json: {
          selectedPaths: [
            'natal.classicalDossier.ascendant',
            'timing.chronologicalIntelligence.activeIntervals',
          ],
        },
      },
      'admin-test-user-1'
    );
    assert(
      updated.scope_classification === 'timing_dependent',
      'Update adding timing.* must flip scope_classification to timing_dependent'
    );
    assert(updated.version === 2, 'Updated lens version must be 2');
    assert(updated.previous_versions.length === 1 && updated.previous_versions[0].version === 1, 'Version 1 must be archived');

    // Rollback to version 1 -> restores natal_only & increments version to 3
    const rolledBack = await rollbackAnalyticalLens(created.id, 1, 'admin-test-user-1');
    assert(rolledBack.scope_classification === 'natal_only', 'Rollback must restore natal_only');
    assert(rolledBack.version === 3, 'Rollback must increment version to 3');
    assert(rolledBack.previous_versions[0].version === 2, 'Version 2 must be archived on rollback');

    // Reject rollback to retired model snapshot
    await assertRejectsWithStatus(
      () => rollbackAnalyticalLens(seededRetiredHistoryLens.id, 1, 'admin-test-user-1'),
      400,
      'Rollback to retired model snapshot'
    );

    // Verify list queries never use select('*') or heavy columns
    await listWorkingNoteRuns({ limit: 10 });
    await listChartProfilesForWorkingNotes({ q: 'Aarav', limit: 10 });

    const runSelect = recordedSelects.find((s) => s.table === 'working_note_generation_runs');
    assert(runSelect && runSelect.columns === RUN_LIST_COLS, 'listWorkingNoteRuns must use RUN_LIST_COLS');
    assert(!runSelect.columns.includes('output_markdown'), 'RUN_LIST_COLS must omit output_markdown');
    assert(!runSelect.columns.includes('prompt_snapshot_json'), 'RUN_LIST_COLS must omit prompt_snapshot_json');

    const profileSelect = recordedSelects.find((s) => s.table === 'profiles');
    assert(profileSelect && !profileSelect.columns.includes('*'), 'profiles list must never use select(*)');
    assert(!profileSelect.columns.includes('chart_json'), 'profiles list must omit chart_json');
    assert(!profileSelect.columns.includes('canonical_layer_a_json'), 'profiles list must omit canonical_layer_a_json');
    assert(!profileSelect.columns.includes('latitude') && !profileSelect.columns.includes('longitude'), 'profiles list must omit lat/lon');

    const lensSelect = recordedSelects.find((s) => s.table === 'analytical_lenses');
    assert(lensSelect && lensSelect.columns === LENS_COLS, 'lens queries must use LENS_COLS');

    // 6. Admin REST router verification
    const denied = await dispatchRouterRequest({
      router: adminWorkingNotesRouter,
      method: 'GET',
      url: '/catalog',
      isAdmin: false,
    });
    assert(denied.status === 403 && denied.body?.code === 'ADMIN_LAB_FORBIDDEN', 'Non-admin must receive 403 ADMIN_LAB_FORBIDDEN');
    assert(denied.headers['cache-control'] === 'private, no-store', 'Expected private, no-store header');

    const catalogRes = await dispatchRouterRequest({
      router: adminWorkingNotesRouter,
      method: 'GET',
      url: '/catalog',
    });
    assert(catalogRes.status === 200 && Array.isArray(catalogRes.body?.catalog), 'GET /catalog failed');
    assert(catalogRes.headers['cache-control'] === 'private, no-store', 'GET /catalog missing no-store header');

    const inspectTreeRes = await dispatchRouterRequest({
      router: adminWorkingNotesRouter,
      method: 'POST',
      url: '/inspect-digest',
      body: {
        chartSourceKind: 'fixture',
        fixtureKey: 'astroway_chris4',
        includeTiming: false,
      },
    });
    assert(
      inspectTreeRes.status === 200 && inspectTreeRes.body?.inspectionKind === 'tree',
      'POST /inspect-digest tree failed'
    );

    const inspectSliceRes = await dispatchRouterRequest({
      router: adminWorkingNotesRouter,
      method: 'POST',
      url: '/inspect-digest',
      body: {
        chartSourceKind: 'fixture',
        fixtureKey: 'astroway_chris4',
        modulePath: 'natal.classicalDossier.ascendant',
      },
    });
    assert(
      inspectSliceRes.status === 200 && inspectSliceRes.body?.inspectionKind === 'slice',
      'POST /inspect-digest slice failed'
    );

    const previewDraftRes = await dispatchRouterRequest({
      router: adminWorkingNotesRouter,
      method: 'POST',
      url: '/preview-source',
      body: {
        chartSourceKind: 'fixture',
        fixtureKey: 'astroway_chris4',
        sourceSpec: { selectedPaths: ['natal.natalK10Adjudication.summaryCounts'] },
      },
    });
    assert(
      previewDraftRes.status === 200 &&
        previewDraftRes.body?.scopeClassification === 'natal_only' &&
        previewDraftRes.body?.assembledSourceBytes > 200,
      'POST /preview-source with draft sourceSpec failed'
    );

    const previewLensRes = await dispatchRouterRequest({
      router: adminWorkingNotesRouter,
      method: 'POST',
      url: '/preview-source',
      body: {
        chartSourceKind: 'fixture',
        fixtureKey: 'astroway_chris4',
        lensId: created.id,
      },
    });
    assert(previewLensRes.status === 200 && previewLensRes.body?.lensId === created.id, 'POST /preview-source with lensId failed');

    const chartsRes = await dispatchRouterRequest({
      router: adminWorkingNotesRouter,
      method: 'GET',
      url: '/charts?q=Aarav',
    });
    assert(chartsRes.status === 200 && chartsRes.body?.profiles?.length === 1, 'GET /charts failed');

    const runsRes = await dispatchRouterRequest({
      router: adminWorkingNotesRouter,
      method: 'GET',
      url: '/runs',
    });
    assert(runsRes.status === 200 && runsRes.body?.runs?.length === 1, 'GET /runs failed');

    const runDetailRes = await dispatchRouterRequest({
      router: adminWorkingNotesRouter,
      method: 'GET',
      url: '/runs/run-1',
    });
    assert(
      runDetailRes.status === 200 &&
        runDetailRes.body?.run?.output_markdown === '# Full Markdown Output',
      'GET /runs/:id failed'
    );

    const delRes = await dispatchRouterRequest({
      router: adminWorkingNotesRouter,
      method: 'DELETE',
      url: `/lenses/${created.id}`,
    });
    assert(delRes.status === 200 && delRes.body?.ok === true, 'DELETE /lenses/:id failed');
  } finally {
    setWorkingNotesRepositorySupabaseOverrideForTest(null);
  }

  // Also ensure deleteAnalyticalLens error behavior works if needed
  assert(typeof deleteAnalyticalLens === 'function', 'deleteAnalyticalLens exported');
  assert(WorkingNotesRepoError.name === 'WorkingNotesRepoError', 'WorkingNotesRepoError exported');

  console.log('[5/6] Repository CRUD, versioning/rollback, retired model guards, and lightweight queries verified.');
  console.log(`[6/6] All Admin REST endpoints verified offline in ${Date.now() - startedAt} ms.`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
```
<!-- SCRIPT_SOURCE_END path="scripts/verifyWorkingNotesPhase2.ts" bytes="39807" -->

### [S5-10] `scripts/verifyWorkingNotesPhase3.ts` (`ON_DEMAND`)
**Bytes:** `27,863` | **Lines:** `699` | **SHA-256:** `d98957061fc30339f7e0d0c089f3f24bd2a7a84c97ec8626b7c75ad9b76a0ed5`

<!-- SCRIPT_SOURCE_START path="scripts/verifyWorkingNotesPhase3.ts" anchor="S5-10" tier="ON_DEMAND" sha256="d98957061fc30339f7e0d0c089f3f24bd2a7a84c97ec8626b7c75ad9b76a0ed5" bytes="27863" lines="699" line_endings="LF" trailing_newline="true" utf8_bom="false" fence="```" -->
```ts
/**
 * Offline Acceptance Verification Suite — Working Notes Generator Phase 3
 *
 * Verifies:
 *  1. Zero `node:*` built-in imports in `server/services/openrouter.ts`,
 *     `server/services/workingNotes/`, and `server/routes/adminWorkingNotes.ts`,
 *     plus zero user credit mutations.
 *  2. `buildWorkingNoteMessages` epistemic framing & template rendering.
 *  3. Mocked OpenRouter SSE streaming (`streamOpenRouterCompletion` with `usage.cost` & `latencyMs`):
 *     - Single Lens streaming run transitions DB row `running -> completed`
 *     - Records `tokensIn`, `tokensOut`, `actualCostUsd`, `latencyMs`, `assembledSourceHash`
 *  4. OpenRouter HTTP 500 failure transitions DB row `running -> failed` with `error_message`
 *     (zero orphan `running` rows).
 *  5. Sequential Collection test (`2` Lenses: 1 `natal_only`, 1 `timing_dependent`):
 *     - Resolves chart digests once per chart across all lenses
 *     - Creates 2 runs linked by one shared `collection_run_id`
 *     - Computes accurate aggregate totals via `GET /collections/:collectionRunId`
 *  6. Express SSE endpoints (`POST /run`, `POST /run-collection`) and JSON fallback (`stream: false`).
 *
 * ZERO real OpenRouter API calls, ZERO real Supabase network calls.
 */

import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import {
  clearDigestAssemblerCacheForTest,
} from '../server/services/workingNotes/digestAssembler';
import {
  buildWorkingNoteMessages,
  executeCollectionTest,
  executeSingleLensRun,
  WorkingNoteExecutionError,
  type WorkingNoteExecutionEvent,
} from '../server/services/workingNotes/executionEngine';
import {
  setWorkingNotesRepositorySupabaseOverrideForTest,
} from '../server/services/workingNotes/repository';
import adminWorkingNotesRouter from '../server/routes/adminWorkingNotes';
import type { AnalyticalLensRecord, WorkingNoteRunRecord } from '../lib/workingNotesTypes';
import { DEFAULT_OPENROUTER_MODEL } from '../lib/modelDefaults';
import { buildMandatoryEpistemicHeader } from '../server/services/workingNotes/sourceSlicer';

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) {
    throw new Error(`PHASE 3 VERIFICATION FAILED: ${msg}`);
  }
}

function stripComments(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');
}

function scanFilesForPattern(targets: string[], pattern: RegExp): string[] {
  const hits: string[] = [];
  for (const target of targets) {
    if (!fs.existsSync(target)) continue;
    const stat = fs.statSync(target);
    if (stat.isDirectory()) {
      for (const entry of fs.readdirSync(target, { withFileTypes: true })) {
        hits.push(...scanFilesForPattern([path.join(target, entry.name)], pattern));
      }
    } else if (target.endsWith('.ts') || target.endsWith('.tsx')) {
      const content = stripComments(fs.readFileSync(target, 'utf8'));
      if (pattern.test(content)) {
        hits.push(target);
      }
    }
  }
  return hits;
}

function createPhase3MockSupabase(lenses: AnalyticalLensRecord[]) {
  const runs: WorkingNoteRunRecord[] = [];
  const statusHistory: Array<{ runId: string; status: string }> = [];
  let runSeq = 1;

  function makeTableBuilder(table: string) {
    let op: 'select' | 'insert' | 'update' = 'select';
    let insertPayload: Record<string, unknown> | null = null;
    let updatePayload: Record<string, unknown> | null = null;
    const eqFilters: Array<[string, unknown]> = [];
    let inFilter: [string, unknown[]] | null = null;
    let orderSpec: { col: string; asc: boolean } | null = null;

    const execute = async (mode: 'many' | 'maybeSingle' | 'single') => {
      if (op === 'select') {
        let rows: Array<Record<string, unknown>> = [];
        if (table === 'analytical_lenses') rows = lenses.map((l) => ({ ...l }));
        else if (table === 'working_note_generation_runs') rows = runs.map((r) => ({ ...r }));

        for (const [k, v] of eqFilters) {
          rows = rows.filter((r) => r[k] === v);
        }
        if (inFilter) {
          const [col, vals] = inFilter;
          const set = new Set(vals);
          rows = rows.filter((r) => set.has(r[col]));
        }
        if (orderSpec) {
          const { col, asc } = orderSpec;
          rows.sort((a, b) => {
            const av = a[col] ?? '';
            const bv = b[col] ?? '';
            if (av === bv) return 0;
            return (av < bv ? -1 : 1) * (asc ? 1 : -1);
          });
        }
        if (mode === 'maybeSingle') return { data: rows[0] ?? null, error: null };
        if (mode === 'single') {
          return rows[0]
            ? { data: rows[0], error: null }
            : { data: null, error: { code: 'PGRST116', message: 'Not found' } };
        }
        return { data: rows, error: null, count: rows.length };
      }

      if (op === 'insert' && table === 'working_note_generation_runs' && insertPayload) {
        const now = new Date(Date.now() + runSeq * 10).toISOString();
        const created: WorkingNoteRunRecord = {
          id: `10000000-0000-4000-8000-${String(runSeq++).padStart(12, '0')}`,
          run_kind: (insertPayload.run_kind as WorkingNoteRunRecord['run_kind']) ?? 'experimental',
          collection_run_id: (insertPayload.collection_run_id as string | null) ?? null,
          lens_id: (insertPayload.lens_id as string | null) ?? null,
          lens_slug: String(insertPayload.lens_slug ?? ''),
          lens_name: String(insertPayload.lens_name ?? ''),
          lens_version: Number(insertPayload.lens_version ?? 1),
          chart_source_kind: insertPayload.chart_source_kind as WorkingNoteRunRecord['chart_source_kind'],
          profile_id: (insertPayload.profile_id as string | null) ?? null,
          fixture_key: (insertPayload.fixture_key as string | null) ?? null,
          chart_label: String(insertPayload.chart_label ?? ''),
          scope_classification: insertPayload.scope_classification as WorkingNoteRunRecord['scope_classification'],
          target_date_iso: (insertPayload.target_date_iso as string | null) ?? null,
          house_frame: (insertPayload.house_frame as string | null) ?? 'whole_sign',
          engine_bundle_version: (insertPayload.engine_bundle_version as string | null) ?? null,
          digest_schema_version: (insertPayload.digest_schema_version as string | null) ?? null,
          evidence_origin: (insertPayload.evidence_origin as string | null) ?? null,
          natal_cache_identity_hash: (insertPayload.natal_cache_identity_hash as string | null) ?? null,
          temporal_cache_identity_hash: (insertPayload.temporal_cache_identity_hash as string | null) ?? null,
          source_spec_hash: (insertPayload.source_spec_hash as string | null) ?? null,
          assembled_source_hash: (insertPayload.assembled_source_hash as string | null) ?? null,
          assembled_source_bytes: Number(insertPayload.assembled_source_bytes ?? 0),
          estimated_input_tokens: Number(insertPayload.estimated_input_tokens ?? 0),
          status: (insertPayload.status as WorkingNoteRunRecord['status']) ?? 'running',
          model_used: (insertPayload.model_used as string | null) ?? null,
          prompt_snapshot_json: (insertPayload.prompt_snapshot_json as Record<string, unknown>) ?? {},
          output_markdown: String(insertPayload.output_markdown ?? ''),
          tokens_in: Number(insertPayload.tokens_in ?? 0),
          tokens_out: Number(insertPayload.tokens_out ?? 0),
          actual_cost_usd:
            insertPayload.actual_cost_usd !== undefined
              ? (insertPayload.actual_cost_usd as number | null)
              : null,
          latency_ms: Number(insertPayload.latency_ms ?? 0),
          error_message: (insertPayload.error_message as string | null) ?? null,
          created_by: (insertPayload.created_by as string | null) ?? null,
          created_at: now,
          completed_at: (insertPayload.completed_at as string | null) ?? null,
        };
        runs.push(created);
        statusHistory.push({ runId: created.id, status: created.status });
        return { data: { ...created }, error: null };
      }

      if (op === 'update' && table === 'working_note_generation_runs' && updatePayload) {
        const idEq = eqFilters.find(([k]) => k === 'id')?.[1];
        const idx = runs.findIndex((r) => r.id === idEq);
        if (idx === -1) {
          return { data: null, error: { code: 'PGRST116', message: 'Run not found' } };
        }
        const next = { ...runs[idx], ...updatePayload } as WorkingNoteRunRecord;
        runs[idx] = next;
        statusHistory.push({ runId: next.id, status: next.status });
        return { data: { ...next }, error: null };
      }

      return { data: null, error: { code: 'UNSUPPORTED', message: `Unsupported ${op} on ${table}` } };
    };

    const builder: any = {
      select() {
        return builder;
      },
      insert(payload: Record<string, unknown>) {
        op = 'insert';
        insertPayload = payload;
        return builder;
      },
      update(payload: Record<string, unknown>) {
        op = 'update';
        updatePayload = payload;
        return builder;
      },
      eq(col: string, val: unknown) {
        eqFilters.push([col, val]);
        return builder;
      },
      in(col: string, vals: unknown[]) {
        inFilter = [col, vals];
        return builder;
      },
      order(col: string, opts?: { ascending?: boolean }) {
        orderSpec = { col, asc: opts?.ascending !== false };
        return builder;
      },
      maybeSingle() {
        return execute('maybeSingle');
      },
      single() {
        return execute('single');
      },
      then(resolve: (val: unknown) => void, reject?: (err: unknown) => void) {
        return execute('many').then(resolve, reject);
      },
    };
    return builder;
  }

  return {
    runs,
    statusHistory,
    client: {
      from(table: string) {
        return makeTableBuilder(table);
      },
    } as any,
  };
}

function makeSseResponse(chunks: Array<{ content?: string; usage?: Record<string, unknown> }>) {
  const encoder = new TextEncoder();
  const lines = chunks.map((chunk) => {
    const payload: Record<string, unknown> = {
      id: 'gen-mock-1',
      choices: chunk.content
        ? [{ index: 0, delta: { content: chunk.content }, finish_reason: null }]
        : [{ index: 0, delta: {}, finish_reason: 'stop' }],
    };
    if (chunk.usage) {
      payload.usage = chunk.usage;
    }
    return `data: ${JSON.stringify(payload)}\n\n`;
  });
  lines.push('data: [DONE]\n\n');

  let idx = 0;
  const stream = new ReadableStream<Uint8Array>({
    pull(controller) {
      if (idx < lines.length) {
        controller.enqueue(encoder.encode(lines[idx++]));
      } else {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    status: 200,
    headers: { 'Content-Type': 'text/event-stream; charset=utf-8' },
  });
}

async function dispatchAppRequest(params: {
  method: 'GET' | 'POST';
  url: string;
  body?: unknown;
  headers?: Record<string, string>;
  realFetch: typeof fetch;
}): Promise<{ status: number; headers: Record<string, string>; text: string }> {
  const app = express();
  app.use(express.json({ limit: '4mb' }));
  app.use((req: any, _res, next) => {
    req.appUser = {
      id: 'admin-phase3-tester',
      email: 'admin@cosmiccouncil.pro',
      is_admin: true,
    };
    next();
  });
  app.use('/api/admin/working-notes', adminWorkingNotesRouter);

  return new Promise((resolve, reject) => {
    const server = app.listen(0, '127.0.0.1', async () => {
      try {
        const addr = server.address() as { port: number };
        const res = await params.realFetch(
          `http://127.0.0.1:${addr.port}/api/admin/working-notes${params.url}`,
          {
            method: params.method,
            headers: {
              ...(params.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
              ...(params.headers ?? {}),
            },
            body: params.body !== undefined ? JSON.stringify(params.body) : undefined,
          }
        );
        const headers: Record<string, string> = {};
        res.headers.forEach((v, k) => {
          headers[k.toLowerCase()] = v;
        });
        const text = await res.text();
        resolve({ status: res.status, headers, text });
      } catch (err) {
        reject(err);
      } finally {
        server.close();
      }
    });
  });
}

async function run() {
  const startedAt = Date.now();
  const root = process.cwd();

  // 1. Web-purity & zero credit mutation checks
  const nodeViolations = scanFilesForPattern(
    [
      path.resolve(root, 'server/services/openrouter.ts'),
      path.resolve(root, 'server/services/workingNotes'),
      path.resolve(root, 'server/routes/adminWorkingNotes.ts'),
    ],
    /(?:from\s+['"]node:|require\(['"]node:)/
  );
  assert(
    nodeViolations.length === 0,
    `Forbidden node:* imports detected in: ${nodeViolations.join(', ')}`
  );

  const creditLeaks = scanFilesForPattern(
    [
      path.resolve(root, 'server/services/workingNotes'),
      path.resolve(root, 'server/routes/adminWorkingNotes.ts'),
    ],
    /deduct_user_credits|grant_user_credits/
  );
  assert(
    creditLeaks.length === 0,
    `Credit mutation helpers referenced in Working Notes code: ${creditLeaks.join(', ')}`
  );
  console.log('[1/6] Web-purity (0 node:* imports) & zero credit mutations verified.');

  // 2. Prompt framing helper check
  const header = buildMandatoryEpistemicHeader(null, null);
  const framedDefault = buildWorkingNoteMessages({
    systemPrompt: 'Focus on classical natal architecture.',
    userPromptTemplate: 'Examine {{chart_label}} ({{house_frame}}).',
    compactJson: '{"hello":"world"}',
    mandatoryEpistemicHeader: header,
    chartLabel: 'Chris 4 Fixture',
    targetDateIso: '2026-12-15',
    houseFrame: 'whole_sign',
    lensName: 'Natal Structure',
    lensSlug: 'natal-structure',
    scopeClassification: 'natal_only',
  });
  assert(
    framedDefault.system.includes('compositeAuthorized=false') &&
      framedDefault.system.includes("empiricalStatus='not_validated'") &&
      !framedDefault.system.includes('{"hello":"world"}'),
    'System prompt must include epistemic guards and exclude chart JSON'
  );
  assert(
    !framedDefault.embeddedSourceInTemplate &&
      typeof framedDefault.messages[0]?.content === 'string' &&
      framedDefault.messages[0].content.includes('Examine Chris 4 Fixture (whole_sign).') &&
      framedDefault.messages[0].content.includes('{"hello":"world"}'),
    'User prompt template must render placeholders and attach compactJson'
  );

  const framedEmbedded = buildWorkingNoteMessages({
    systemPrompt: '',
    userPromptTemplate: 'Data:\n{{source_json}}\nEnd.',
    compactJson: '{"a":1}',
    mandatoryEpistemicHeader: header,
    chartLabel: 'Chris 4',
    targetDateIso: '2026-12-15',
    houseFrame: 'whole_sign',
    lensName: 'Test',
    lensSlug: 'test',
    scopeClassification: 'natal_only',
  });
  assert(
    framedEmbedded.embeddedSourceInTemplate &&
      framedEmbedded.messages[0].content === 'Data:\n{"a":1}\nEnd.',
    '{{source_json}} placeholder must embed compactJson inline'
  );
  console.log('[2/6] buildWorkingNoteMessages epistemic framing & template substitution verified.');

  // Prepare mocked OpenRouter + Supabase environment
  const originalFetch = globalThis.fetch;
  const originalOpenRouterKey = process.env.OPENROUTER_API_KEY;
  process.env.OPENROUTER_API_KEY = 'sk-or-v1-offline-phase3-mock';

  const natalLens: AnalyticalLensRecord = {
    id: '20000000-0000-4000-8000-000000000001',
    slug: 'natal-foundations',
    name: 'Natal Foundations Lens',
    description: 'Natal only test lens',
    scope_classification: 'natal_only',
    source_spec_json: {
      selectedPaths: ['natal.classicalDossier.ascendant'],
      includeAvailabilityFlags: true,
    },
    system_prompt: 'Analyze the Ascendant foundation.',
    user_prompt_template: 'Chart: {{chart_label}} ({{house_frame}})',
    model_id: DEFAULT_OPENROUTER_MODEL,
    model_params_json: { temperature: 0.2, maxTokens: 1024, disableReasoning: true },
    is_active: true,
    sort_order: 10,
    version: 1,
    previous_versions: [],
    created_at: '2026-12-01T00:00:00.000Z',
    updated_at: '2026-12-01T00:00:00.000Z',
  };

  const timingLens: AnalyticalLensRecord = {
    id: '20000000-0000-4000-8000-000000000002',
    slug: 'timing-convergence',
    name: 'Timing Convergence Lens',
    description: 'Timing dependent test lens',
    scope_classification: 'timing_dependent',
    source_spec_json: {
      selectedPaths: ['timing.convergenceAndAdjudicationAll9Domains.crossDomainSummaryTable'],
      includeAvailabilityFlags: true,
    },
    system_prompt: 'Analyze active convergence.',
    user_prompt_template: 'Chart: {{chart_label}} as of {{target_date_iso}}',
    model_id: DEFAULT_OPENROUTER_MODEL,
    model_params_json: { temperature: 0.25, maxTokens: 2048 },
    is_active: true,
    sort_order: 20,
    version: 2,
    previous_versions: [],
    created_at: '2026-12-01T00:00:00.000Z',
    updated_at: '2026-12-02T00:00:00.000Z',
  };

  const mockRepo = createPhase3MockSupabase([natalLens, timingLens]);
  setWorkingNotesRepositorySupabaseOverrideForTest(mockRepo.client);

  let openRouterCallMode: 'stream_ok' | 'json_ok' | 'http_500' = 'stream_ok';
  let openRouterCallCount = 0;

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    if (!url.startsWith('https://openrouter.ai/')) {
      return originalFetch(input, init);
    }

    openRouterCallCount += 1;
    if (openRouterCallMode === 'http_500') {
      return new Response('Upstream OpenRouter failure', { status: 500 });
    }
    if (openRouterCallMode === 'json_ok') {
      return new Response(
        JSON.stringify({
          choices: [{ message: { content: '## Non-Stream Note\nVerified JSON fallback.' } }],
          usage: { prompt_tokens: 1100, completion_tokens: 45, cost: 0.00125 },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }
    const callIdx = openRouterCallCount;
    return makeSseResponse([
      { content: `## Working Note #${callIdx}\n` },
      { content: 'Evidence grounded strictly in digest.' },
      {
        usage: {
          prompt_tokens: 1500 + callIdx * 100,
          completion_tokens: 60 + callIdx * 10,
          cost: 0.002 + callIdx * 0.001,
        },
      },
    ]);
  }) as typeof fetch;

  try {
    clearDigestAssemblerCacheForTest();

    // 3. Single Lens streaming run (draft override)
    const singleEvents: WorkingNoteExecutionEvent[] = [];
    const singleRes = await executeSingleLensRun({
      lensOverride: {
        name: 'Draft Natal Ascendant',
        sourceSpec: { selectedPaths: ['natal.classicalDossier.ascendant'] },
        systemPrompt: 'Evaluate Ascendant.',
        userPromptTemplate: 'Inspect {{chart_label}}',
        modelId: DEFAULT_OPENROUTER_MODEL,
        modelParams: { temperature: 0.1, maxTokens: 1024 },
      },
      chartSourceKind: 'fixture',
      fixtureKey: 'astroway_chris4',
      houseFrame: 'whole_sign',
      stream: true,
      actorUserId: 'admin-phase3-tester',
      onEvent: (ev) => singleEvents.push(ev),
    });

    assert(singleRes.run.status === 'completed', 'Single lens run must complete');
    assert(singleRes.run.profile_id === null, 'Fixture run must leave profile_id null for FK safety');
    assert(singleRes.run.fixture_key === 'astroway_chris4', 'Fixture key must persist');
    assert(singleRes.run.tokens_in === 1600, `Expected tokens_in 1600, got ${singleRes.run.tokens_in}`);
    assert(singleRes.run.tokens_out === 70, `Expected tokens_out 70, got ${singleRes.run.tokens_out}`);
    assert(
      singleRes.run.actual_cost_usd !== null && Math.abs(singleRes.run.actual_cost_usd - 0.003) < 1e-9,
      `Expected actual_cost_usd 0.003, got ${String(singleRes.run.actual_cost_usd)}`
    );
    assert(singleRes.run.assembled_source_hash && singleRes.run.assembled_source_bytes > 100, 'Assembled source hash/bytes missing');
    assert(
      singleRes.run.output_markdown.includes('Evidence grounded strictly in digest.'),
      'Streamed markdown mismatch'
    );

    const singleTransitions = mockRepo.statusHistory
      .filter((h) => h.runId === singleRes.run.id)
      .map((h) => h.status);
    assert(
      singleTransitions.length === 2 &&
        singleTransitions[0] === 'running' &&
        singleTransitions[1] === 'completed',
      `Expected running -> completed transition, got ${singleTransitions.join(' -> ')}`
    );
    assert(
      singleEvents.some((e) => e.type === 'source_ready') &&
        singleEvents.filter((e) => e.type === 'chunk').length === 2 &&
        singleEvents.some((e) => e.type === 'completed'),
      'Expected source_ready, 2 chunk events, and completed event'
    );
    console.log('[3/6] Single Lens streaming run (running -> completed, usage/cost/hash) verified.');

    // 4. OpenRouter HTTP 500 failure -> running -> failed
    openRouterCallMode = 'http_500';
    let caughtFail: unknown = null;
    try {
      await executeSingleLensRun({
        lensId: natalLens.id,
        chartSourceKind: 'fixture',
        fixtureKey: 'astroway_chris4',
        stream: true,
        actorUserId: 'admin-phase3-tester',
      });
    } catch (err) {
      caughtFail = err;
    }
    assert(caughtFail instanceof WorkingNoteExecutionError, 'Expected WorkingNoteExecutionError on HTTP 500');
    assert(caughtFail.run?.status === 'failed', 'Failed run must finalize status to failed');
    assert(
      Boolean(caughtFail.run?.error_message && caughtFail.run.error_message.includes('500')),
      'Failed run must record error_message'
    );
    assert(
      !mockRepo.runs.some((r) => r.status === 'running'),
      'Zero orphan running rows allowed after error'
    );
    console.log('[4/6] OpenRouter HTTP 500 -> DB running -> failed transition verified.');

    // 5. Sequential Collection Test (1 natal_only + 1 timing_dependent, shared digest + shared collection_run_id)
    openRouterCallMode = 'stream_ok';
    clearDigestAssemblerCacheForTest();
    const callCountBeforeCollection = openRouterCallCount;
    const collectionEvents: WorkingNoteExecutionEvent[] = [];

    const collectionRes = await executeCollectionTest({
      lensIds: [natalLens.id, timingLens.id],
      chartSourceKind: 'fixture',
      fixtureKey: 'astroway_chris4',
      targetDateIso: '2026-12-15',
      houseFrame: 'whole_sign',
      actorUserId: 'admin-phase3-tester',
      onEvent: (ev) => collectionEvents.push(ev),
    });

    assert(openRouterCallCount - callCountBeforeCollection === 2, 'Expected 2 sequential OpenRouter calls');
    assert(collectionRes.runs.length === 2, 'Collection must produce 2 runs');
    assert(
      collectionRes.runs.every((r) => r.collection_run_id === collectionRes.collectionRunId && r.status === 'completed'),
      'Both collection runs must share collection_run_id and complete'
    );
    assert(
      collectionRes.runs[0].scope_classification === 'natal_only' &&
        collectionRes.runs[0].temporal_cache_identity_hash === null &&
        collectionRes.runs[1].scope_classification === 'timing_dependent' &&
        Boolean(collectionRes.runs[1].temporal_cache_identity_hash),
      'Collection must keep natal_only temporal hash null while preserving timing_dependent hash'
    );
    assert(
      collectionRes.summary.completedCount === 2 &&
        collectionRes.summary.failedCount === 0 &&
        collectionRes.summary.totalTokensIn === collectionRes.runs[0].tokens_in + collectionRes.runs[1].tokens_in &&
        collectionRes.summary.totalTokensOut === collectionRes.runs[0].tokens_out + collectionRes.runs[1].tokens_out &&
        collectionRes.summary.totalCostUsd !== null,
      'Collection summary totals mismatch'
    );
    assert(
      collectionEvents.filter((e) => e.type === 'assembling_digest').length === 1,
      'Digest must be resolved once per chart across entire sequential collection'
    );
    assert(
      collectionEvents.filter((e) => e.type === 'lens_started').length === 2 &&
        collectionEvents.filter((e) => e.type === 'lens_completed').length === 2 &&
        collectionEvents.some((e) => e.type === 'collection_completed'),
      'Collection must emit per-lens start/complete and collection_completed events'
    );
    console.log('[5/6] Sequential Collection test (shared digest once, shared collection_run_id, aggregated totals) verified.');

    // 6. Express SSE & JSON fallback routes + GET /collections/:collectionRunId
    openRouterCallMode = 'json_ok';
    const nonStreamRes = await dispatchAppRequest({
      method: 'POST',
      url: '/run',
      body: {
        chartSourceKind: 'fixture',
        fixtureKey: 'astroway_chris4',
        lensId: natalLens.id,
        stream: false,
      },
      realFetch: originalFetch,
    });
    assert(nonStreamRes.status === 200, `POST /run non-stream failed with ${nonStreamRes.status}`);
    const nonStreamJson = JSON.parse(nonStreamRes.text);
    assert(
      nonStreamJson.run?.status === 'completed' &&
        nonStreamJson.run?.output_markdown.includes('Verified JSON fallback.'),
      'POST /run JSON fallback failed'
    );

    openRouterCallMode = 'stream_ok';
    const sseSingleRes = await dispatchAppRequest({
      method: 'POST',
      url: '/run',
      headers: { Accept: 'text/event-stream' },
      body: {
        chartSourceKind: 'fixture',
        fixtureKey: 'astroway_chris4',
        lensId: natalLens.id,
      },
      realFetch: originalFetch,
    });
    assert(
      sseSingleRes.status === 200 &&
        sseSingleRes.headers['content-type']?.includes('text/event-stream') &&
        sseSingleRes.text.includes('"type":"source_ready"') &&
        sseSingleRes.text.includes('"type":"chunk"') &&
        sseSingleRes.text.includes('"type":"completed"'),
      'POST /run SSE streaming failed'
    );

    const sseColRes = await dispatchAppRequest({
      method: 'POST',
      url: '/run-collection',
      headers: { Accept: 'text/event-stream' },
      body: {
        chartSourceKind: 'fixture',
        fixtureKey: 'astroway_chris4',
        lensIds: [natalLens.id, timingLens.id],
      },
      realFetch: originalFetch,
    });
    assert(
      sseColRes.status === 200 &&
        sseColRes.headers['content-type']?.includes('text/event-stream') &&
        sseColRes.text.includes('"type":"collection_completed"'),
      'POST /run-collection SSE streaming failed'
    );

    const colGetRes = await dispatchAppRequest({
      method: 'GET',
      url: `/collections/${collectionRes.collectionRunId}`,
      realFetch: originalFetch,
    });
    assert(colGetRes.status === 200, 'GET /collections/:collectionRunId failed');
    const colGetJson = JSON.parse(colGetRes.text);
    assert(
      colGetJson.collectionRunId === collectionRes.collectionRunId &&
        colGetJson.runs?.length === 2 &&
        colGetJson.summary?.completedCount === 2,
      'GET /collections/:collectionRunId payload mismatch'
    );

    console.log(`[6/6] Express SSE & Collection endpoints verified offline in ${Date.now() - startedAt} ms.`);
  } finally {
    globalThis.fetch = originalFetch;
    setWorkingNotesRepositorySupabaseOverrideForTest(null);
    clearDigestAssemblerCacheForTest();
    if (originalOpenRouterKey === undefined) {
      delete process.env.OPENROUTER_API_KEY;
    } else {
      process.env.OPENROUTER_API_KEY = originalOpenRouterKey;
    }
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
```
<!-- SCRIPT_SOURCE_END path="scripts/verifyWorkingNotesPhase3.ts" bytes="27863" -->

