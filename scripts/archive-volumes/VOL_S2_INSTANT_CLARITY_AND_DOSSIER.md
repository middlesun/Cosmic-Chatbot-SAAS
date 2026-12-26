# Scripts Archive Volume S2 — Instant Clarity Phase/Modernization/Compact/Corrective Suites, Curated 20 & Signature Dossier

> **Volume ID:** `S2` | **Scripts:** `14` | **Non-Executable Reference Archive**  
> **Prepared:** `2026-12-26T16:02:00Z` (deterministic raw-byte consolidation; **zero summarisation or edits**)  
> **Fence:** ````ts` (selected deterministically so no embedded backtick conflicts occur)  
> **Freeze / Update Policy:** If a restored script is legitimately updated, update its block, checksum, bytes, line range, and `SCRIPTS_ARCHIVE_INDEX.md` together — verify round-trip equality and hand the updated `.ts` file to the founder for external archive sync.

## Table of Contents

| Anchor | Original Path | Tier | Exact Line Range | Bytes | Lines | EOL | SHA-256 (12) |
| :--- | :--- | :--- | :--- | ---: | ---: | :--- | :--- |
| `S2-01` | `scripts/verifyCuratedCatalogue20.ts` | `ON_DEMAND` | `37–268` | 11,081 | 228 | `LF` | `c18ad84e008c` |
| `S2-02` | `scripts/verifyInstantClarityCompactVerification.ts` | `ON_DEMAND` | `273–875` | 26,193 | 599 | `LF` | `8ed1b0d23040` |
| `S2-03` | `scripts/verifyInstantClarityCompletion.ts` | `ON_DEMAND` | `880–2712` | 77,650 | 1,829 | `LF` | `56b60a8e0a60` |
| `S2-04` | `scripts/verifyInstantClarityCorrective.ts` | `ON_DEMAND` | `2717–3651` | 38,765 | 931 | `LF` | `a9f517af0564` |
| `S2-05` | `scripts/verifyInstantClarityPhase1.ts` | `ON_DEMAND` | `3656–3883` | 9,777 | 224 | `LF` | `bcf561a860d3` |
| `S2-06` | `scripts/verifyInstantClarityPhase1Modernization.ts` | `ON_DEMAND` | `3888–4160` | 11,875 | 269 | `LF` | `b52be3e58132` |
| `S2-07` | `scripts/verifyInstantClarityPhase2.ts` | `ON_DEMAND` | `4165–5178` | 40,424 | 1,010 | `LF` | `238258ae245b` |
| `S2-08` | `scripts/verifyInstantClarityPhase2Modernization.ts` | `ON_DEMAND` | `5183–5668` | 19,087 | 482 | `LF` | `5e90b97328ce` |
| `S2-09` | `scripts/verifyInstantClarityPhase3.ts` | `ON_DEMAND` | `5673–6025` | 15,225 | 349 | `LF` | `d000e67d6ead` |
| `S2-10` | `scripts/verifyInstantClarityRefinement.ts` | `ON_DEMAND` | `6030–6362` | 13,735 | 329 | `LF` | `2ec12fa26da5` |
| `S2-11` | `scripts/verifyInstantClarityVerificationAndTrace.ts` | `ON_DEMAND` | `6367–7232` | 37,548 | 862 | `LF` | `8555a2123a8a` |
| `S2-12` | `scripts/verifyInstantClarityVerifierFixes.ts` | `ON_DEMAND` | `7237–8182` | 37,717 | 942 | `LF` | `9b16cac7fad9` |
| `S2-13` | `scripts/verifySignatureDossier.ts` | `ON_DEMAND` | `8187–8636` | 19,898 | 446 | `LF` | `6ee14c45997d` |
| `S2-14` | `scripts/verifySignatureDossierPdf.ts` | `ON_DEMAND` | `8641–8954` | 13,595 | 310 | `LF` | `6e4a6ef59752` |

## Targeted Retrieval
```bash
grep -n 'SCRIPT_SOURCE_' scripts/archive-volumes/VOL_S2_INSTANT_CLARITY_AND_DOSSIER.md
```

---

### [S2-01] `scripts/verifyCuratedCatalogue20.ts` (`ON_DEMAND`)
**Bytes:** `11,081` | **Lines:** `228` | **SHA-256:** `c18ad84e008c40c153b182a2bbf75fffcb3222eff8d455f115a699d6d337306e`

<!-- SCRIPT_SOURCE_START path="scripts/verifyCuratedCatalogue20.ts" anchor="S2-01" tier="ON_DEMAND" sha256="c18ad84e008c40c153b182a2bbf75fffcb3222eff8d455f115a699d6d337306e" bytes="11081" lines="228" line_endings="LF" trailing_newline="true" utf8_bom="false" fence="```" -->
```ts
/**
 * Offline Verification Script — Curated Starter Catalogue (20 Products)
 *
 * Verifies verbatim integrity, pricing rules, topic organisation, empty-topic
 * filtering, valid Playbook IDs, valid specialist cartridge slugs, canonical
 * K08 domain IDs, Admin JSON import round-trip (zero field loss), investigative
 * mandate assembly, deliverable verification coverage, and SQL migration safety.
 *
 * Zero network, zero Supabase, zero OpenRouter calls.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  DEFAULT_INSTANT_CLARITY_TOPICS,
  DEFAULT_PILOT_INSTANT_CLARITY_PRODUCTS,
  RETIRED_LEGACY_REPORT_SLUGS,
} from '../server/services/instantClarityDefaults';
import { DEFAULT_REPORT_CATALOG } from '../server/services/reportDefaults';
import { PLAYBOOKS_BY_ID } from '../server/services/canonicalPlaybooks';
import { DEFAULT_ADAPTIVE_CI_CARTRIDGES } from '../server/services/platformSettings';
import { isHybridMdDomainId } from '../server/services/chartIntelligence/domainMapping';
import {
  extractInstantClarityProductFields,
  parseImportProductItems,
} from '../server/routes/adminInstantClarity';
import { buildInvestigativeMandate } from '../server/services/instantClarityMandate';
import { runDeterministicVerificationChecks } from '../server/services/instantClarityVerification';

function run() {
  const products = DEFAULT_PILOT_INSTANT_CLARITY_PRODUCTS;
  const topics = DEFAULT_INSTANT_CLARITY_TOPICS;

  // 1. Exact counts & zero legacy resurrection
  assert.equal(products.length, 20, 'Expected exactly 20 curated starter products');
  assert.equal(DEFAULT_REPORT_CATALOG.length, 0, 'Legacy DEFAULT_REPORT_CATALOG must be retired');
  assert.equal(RETIRED_LEGACY_REPORT_SLUGS.length, 18, 'Expected 18 explicitly retired legacy slugs');
  assert.equal(topics.length, 8, 'All 8 canonical topics must remain defined');

  // 2. Approved topic names, preserved slugs & defaults
  const topicBySlug = new Map(topics.map((t) => [t.slug, t]));
  assert.equal(topicBySlug.get('love')?.name, 'Love & Relationships');
  assert.equal(topicBySlug.get('children')?.name, 'Children & Parenthood');
  assert.equal(topicBySlug.get('career')?.name, 'Career, Profession & Business');
  assert.equal(topicBySlug.get('marriage')?.default_product_slug, 'marriage-prospects-timing');
  assert.equal(topicBySlug.get('married-life')?.default_product_slug, 'your-married-life');
  assert.equal(topicBySlug.get('love')?.default_product_slug, 'love-romantic-opportunities');
  assert.equal(topicBySlug.get('children')?.default_product_slug, 'parenthood-family-expansion');
  assert.equal(topicBySlug.get('career')?.default_product_slug, 'ideal-career-professional-calling');
  for (const emptySlug of ['birth-chart', 'wealth', 'life-phases']) {
    assert.equal(topicBySlug.get(emptySlug)?.default_product_slug, null);
  }

  // 3. Topic population & empty-topic filtering check
  const countsByTopic = new Map<string, number>();
  for (const p of products) {
    assert.ok(p.topic_slug && topicBySlug.has(p.topic_slug), `Invalid topic_slug for ${p.slug}`);
    countsByTopic.set(p.topic_slug, (countsByTopic.get(p.topic_slug) || 0) + 1);
  }
  assert.equal(countsByTopic.get('marriage'), 4);
  assert.equal(countsByTopic.get('married-life'), 3);
  assert.equal(countsByTopic.get('love'), 3);
  assert.equal(countsByTopic.get('children'), 2);
  assert.equal(countsByTopic.get('career'), 8);
  assert.equal(countsByTopic.get('birth-chart') || 0, 0);
  assert.equal(countsByTopic.get('wealth') || 0, 0);
  assert.equal(countsByTopic.get('life-phases') || 0, 0);

  // 4. Slugs, pricing, synastry & deliverables invariants
  const retiredSet = new Set(RETIRED_LEGACY_REPORT_SLUGS);
  const seenSlugs = new Set<string>();
  const seenMethodologies = new Set<string>();
  const validCartridges = new Set(DEFAULT_ADAPTIVE_CI_CARTRIDGES.map((c) => c.slug));
  const synastrySlugs: string[] = [];

  for (const p of products) {
    assert.ok(!seenSlugs.has(p.slug), `Duplicate slug: ${p.slug}`);
    assert.ok(!retiredSet.has(p.slug), `Curated product collides with retired slug: ${p.slug}`);
    seenSlugs.add(p.slug);

    assert.ok(
      [12000, 15000, 20000].includes(p.price_credits),
      `Unexpected price ${p.price_credits} on ${p.slug}`
    );
    assert.ok(p.customer_question.length <= 220, `Opening hook > 220 chars on ${p.slug}`);
    assert.equal(p.deliverables_json.length, 5, `${p.slug} must have 5 deliverables`);
    for (const d of p.deliverables_json) {
      assert.ok(d.title.trim().length > 0);
      assert.ok((d.description || '').trim().length > 0, `Missing description on ${p.slug}:${d.id}`);
      assert.equal(d.required_for_verifier, true);
    }

    // Methodology must be product-specific (no repeated boilerplate)
    assert.ok(
      !seenMethodologies.has(p.methodology_markdown),
      `Duplicate methodology_markdown on ${p.slug}`
    );
    seenMethodologies.add(p.methodology_markdown);

    if (p.requires_synastry) synastrySlugs.push(p.slug);

    // Playbook IDs must exist in canonical registry
    for (const pbId of p.source_playbook_ids_json) {
      assert.ok(Boolean(PLAYBOOKS_BY_ID[pbId]), `Unknown Playbook ID "${pbId}" on ${p.slug}`);
    }

    // Specialist modifiers must exist in Adaptive CI cartridge taxonomy
    const ci = p.ci_config_json;
    assert.equal(ci.traditionMode, 'vedic');
    assert.equal(ci.executionStrategy, 'unified');
    assert.equal(ci.includeTemporal, true);
    assert.ok(
      ci.domain && isHybridMdDomainId(ci.domain),
      `Invalid canonical K08 domain "${String(ci.domain)}" on ${p.slug}`
    );
    assert.ok((ci.specialistModifiers || []).length >= 1, `Missing specialist modifier on ${p.slug}`);
    for (const modSlug of ci.specialistModifiers || []) {
      assert.ok(validCartridges.has(modSlug), `Unknown specialist slug "${modSlug}" on ${p.slug}`);
      assert.notEqual(modSlug, 'aci_general', 'Do not duplicate aci_general in specialistModifiers');
      assert.notEqual(modSlug, 'aci_temporal', 'Do not duplicate aci_temporal in specialistModifiers');
    }
    assert.ok((ci.investigativeInstructions || '').trim().length >= 100);
    assert.ok((ci.investigativeInstructions || '').length <= 8000);
  }

  assert.deepEqual(
    synastrySlugs.sort(),
    ['commitment-wedding-timing', 'marriage-compatibility'],
    'Only #09 and #10 should require dual-chart synastry'
  );

  // Verify specific full-CI cross-domain assignments
  const bySlug = new Map(products.map((p) => [p.slug, p]));
  for (const fullSlug of [
    'meet-your-future-spouse',
    'life-after-marriage',
    'launching-growing-your-business',
    'career-life-arc',
  ]) {
    assert.equal(bySlug.get(fullSlug)?.ci_config_json.sheetMode, 'full', `${fullSlug} must use full CI`);
  }
  assert.equal(bySlug.get('reconciliation-unfinished-love')?.requires_synastry, false);
  assert.equal(bySlug.get('marriage-prospects-timing')?.price_credits, 15000);
  assert.equal(bySlug.get('meet-your-future-spouse')?.price_credits, 15000);

  // 5. Verify JSON import file round-trips through extractInstantClarityProductFields cleanly
  const importRaw = JSON.parse(
    fs.readFileSync('docs/catalogue/instant_clarity_curated_20_import.json', 'utf8')
  );
  assert.equal(importRaw.schema, 'cosmic_council_instant_clarity_products_v1');
  const parsedItems = parseImportProductItems(importRaw);
  assert.ok(parsedItems && parsedItems.length === 20, 'JSON import must parse 20 items');
  for (const item of parsedItems) {
    const res = extractInstantClarityProductFields(item, {
      effectiveIsActive: item.is_active === true,
      effectivePriceCredits: Number(item.price_credits),
    });
    assert.equal(res.ok, true, `Import extraction failed for ${String(item.slug)}: ${res.ok ? '' : res.error}`);
    if (res.ok) {
      const ciOut = res.fields.ci_config_json as Record<string, unknown>;
      const ciIn = item.ci_config_json as Record<string, unknown>;
      assert.deepEqual(ciOut.specialistModifiers, ciIn.specialistModifiers);
      assert.equal(ciOut.sheetMode, ciIn.sheetMode);
      assert.equal(ciOut.domain, ciIn.domain);
      assert.equal(ciOut.investigativeInstructions, ciIn.investigativeInstructions);
      assert.equal((res.fields.deliverables_json as unknown[]).length, 5);
    }
  }

  // 6. Verify unified investigative mandate & deterministic deliverable verification on samples
  for (const sampleSlug of [
    'marriage-prospects-timing',
    'reconciliation-unfinished-love',
    'marriage-compatibility',
    'launching-growing-your-business',
  ]) {
    const p = bySlug.get(sampleSlug)!;
    const mandate = buildInvestigativeMandate({
      reportTitle: p.name,
      reportCategory: p.category,
      astrologyMode: 'vedic',
      customerQuestion: p.customer_question,
      deliverables: p.deliverables_json,
      investigativeInstructions: p.ci_config_json.investigativeInstructions,
      intakeAnswers:
        sampleSlug === 'reconciliation-unfinished-love'
          ? { former_partner_context: 'Separated 4 months ago; no current contact.' }
          : { stage: 'Test sample' },
      isSynastry: p.requires_synastry,
    });
    assert.equal(mandate.structured.deliverables.length, 5);
    for (const d of p.deliverables_json) {
      assert.ok(mandate.text.includes(d.id), `Mandate missing deliverable ID ${d.id}`);
    }
    const checkMissing = runDeterministicVerificationChecks({
      markdown: '# Short Draft\nThis draft skips the required deliverables.',
      deliverables: p.deliverables_json,
      config: p.verification_config_json,
    });
    assert.equal(checkMissing.passed, false, 'Verifier must flag missing deliverables');
    assert.ok(checkMissing.defectsFound.length >= 5, 'Verifier must report all missing deliverables');
  }

  // 7. Verify safe SQL migration invariants
  const sql = fs.readFileSync('supabase/migrations/049_curated_catalogue_20_replacement.sql', 'utf8');
  assert.ok(sql.includes('BEGIN;'));
  assert.ok(sql.includes('COMMIT;'));
  assert.ok(!/\bDELETE\s+FROM\b/i.test(sql), 'SQL migration must NOT delete historical rows');
  assert.ok(!/\bTRUNCATE\b/i.test(sql), 'SQL migration must NOT truncate tables');
  const updateMatch = sql.match(/UPDATE\s+public\.report_catalog\s+SET\s+is_active\s*=\s*false[^;]*;/i);
  assert.ok(updateMatch, 'SQL migration must deactivate retired legacy products');
  assert.ok(
    /WHERE\s+slug\s+IN\s*\(/i.test(updateMatch[0]),
    'SQL migration must restrict deactivation strictly via WHERE slug IN (...)'
  );
  for (const retiredSlug of RETIRED_LEGACY_REPORT_SLUGS) {
    assert.ok(sql.includes(`'${retiredSlug}'`), `SQL missing explicit retired slug: ${retiredSlug}`);
  }
  const onConflictMatches = sql.match(/ON CONFLICT \(slug\) DO NOTHING;/g) || [];
  assert.ok(
    onConflictMatches.length >= 28,
    `Expected >= 28 ON CONFLICT (slug) DO NOTHING guards (8 topics + 20 products), got ${onConflictMatches.length}`
  );

  console.log('PASS: verifyCuratedCatalogue20 — all 20 products, JSON import, mandate, verifier & SQL invariants verified!');
}

run();
```
<!-- SCRIPT_SOURCE_END path="scripts/verifyCuratedCatalogue20.ts" bytes="11081" -->

### [S2-02] `scripts/verifyInstantClarityCompactVerification.ts` (`ON_DEMAND`)
**Bytes:** `26,193` | **Lines:** `599` | **SHA-256:** `8ed1b0d230404c9f0a190a7f1ce0d016ecb84ec12c95fb1ee0473f38ccbe4fa0`

<!-- SCRIPT_SOURCE_START path="scripts/verifyInstantClarityCompactVerification.ts" anchor="S2-02" tier="ON_DEMAND" sha256="8ed1b0d230404c9f0a190a7f1ce0d016ecb84ec12c95fb1ee0473f38ccbe4fa0" bytes="26193" lines="599" line_endings="LF" trailing_newline="true" utf8_bom="false" fence="```" -->
```ts
/**
 * Offline Regression Suite: Instant Clarity Compact Exception-Based Verification
 *
 * Covers:
 *  1. Compact exception-based partition verifier prompt (no routine confirmed enum, no rationale, capsule="")
 *  2. Partition-aware truncation retry reminder (drops routine confirmed, no "120-200 words" conflict)
 *  3. Overflow / coverageIncomplete fail-closed safeguard (cannot silently omit defects or publish)
 *  4. Incomplete cross-partition coverage is never treated as confirmation
 *  5. Compact claim references preserve Chart A/B identity & temporal context
 *  6. Global adjudication compact serialization (no null,2 bloat), 100% contradicted preservation, retained evidence
 *  7. Post-correction parity (same compact partition contract, retry reminder & overflow blocker)
 *  8. Accurate verifierRan / verifierAttempted / verifierParsed / verificationState='failed' telemetry + refund
 *  9. Customer questions, intake context & mandatory deliverables remain intact
 *
 * ZERO live DB, LLM API spend, or external network calls.
 * Run: npx tsx scripts/verifyInstantClarityCompactVerification.ts
 */

import assert from 'node:assert/strict';
import {
  DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS,
  buildReportOrderDiagnosticSummary,
  type ConsultationDeliverable,
  type ReportOrderTrace,
} from '../lib/instantClaritySchema';
import {
  ADJUDICATION_RESOLVED_PREVIEW_CAP,
  PARTITION_DEFECT_TARGET,
  VerificationPipelineError,
  verifyAndAutoCorrectConsultation,
} from '../server/services/instantClarityVerification';
import type { ResolvedMasterPromptRecord } from '../server/services/adaptiveCiConsultation';
import { createInMemoryToolkitRepository } from '../server/services/analyticalToolkit';
import {
  processReportOrderWithDeps,
  type ReportCatalogRecord,
  type ReportOrderRecord,
  type ReportProfileRecord,
  type ReportWorkerPersistenceAdapter,
} from '../server/workers/reportWorker';

let passed = 0;
let failed = 0;

async function test(name: string, fn: () => Promise<void> | void) {
  try {
    await fn();
    passed += 1;
    console.log(`PASS  ${name}`);
  } catch (err) {
    failed += 1;
    console.error(`FAIL  ${name}`);
    console.error(err);
  }
}

const DELIVERABLES: ConsultationDeliverable[] = [
  { id: 'parenthood_potential', title: 'Your Parenthood Potential', description: '5th house & D7', required_for_verifier: true },
  { id: 'timing_windows', title: 'Strongest Family Expansion Windows', description: 'Dasha & Gochar windows', required_for_verifier: true },
];

const CLEAN_DRAFT = `# Parenthood & Family Expansion (Vedic Sidereal)

## Your Parenthood Potential
Chart A shows strong 5th-house support alongside Jupiter's qualitative guidance, while Chart B maintains separate relational context.

## Strongest Family Expansion Windows
During the active 2026-2028 Jupiter MD / Saturn AD window, supportive qualitative family-expansion themes arise; Chart A remains strictly separate from Chart B.

## Personal Question Response
Addressing your specific question on 2027 planning: review your medical readiness alongside this qualitative timing window.
`;

const MULTI_CHUNK_EVIDENCE = [
  '=== CHART A (PRIMARY PROFILE: Ananya) ===',
  '## D1 Planetary Positions & 5th House\n' + 'Sun Aries 10 deg; Jupiter Cancer 15 deg; 5th house Leo.\n'.repeat(90),
  '## D7 Saptamsa Analysis\n' + 'D7 Lagna Aquarius; Jupiter aspects 5th house qualitatively.\n'.repeat(90),
  '=== CHART B (PARTNER PROFILE: Rohan) ===',
  '## Temporal Stack & Vimshottari Dasha (2026-2028)\n' + 'Active Jupiter MD / Saturn AD [2026-01-01, 2028-06-01); Jupiter transit Cancer.\n'.repeat(90),
].join('\n\n');

function makeFoundPrompt(slug: string, body: string): ResolvedMasterPromptRecord {
  return {
    status: 'found',
    slug,
    category: 'adaptive_ci',
    displayName: slug,
    version: 3,
    updatedAt: '2026-12-01T00:00:00.000Z',
    modelId: null,
    promptBody: body,
    charCount: body.length,
    contentHash: `hash_${slug}`,
    source: 'db',
  };
}

const CAPSULE =
  'This qualitative Vedic Sidereal review examines Chart A (Ananya) and Chart B (Rohan) separately across D1, D7 Saptamsa, and active 2026-2028 Jupiter MD / Saturn AD timing windows. Key supportive themes and honest constraints are kept strictly separate without probabilities or medical claims. Chart Version: A:v2|B:v2.';

async function main() {
  // 1. Compact exception-based partition prompt contract
  await test('1. Partition prompt enforces exception-based compact contract without routine enumeration or rationale', async () => {
    let chunkSystem = '';
    let chunkUser = '';
    await verifyAndAutoCorrectConsultation({
      draftMarkdown: CLEAN_DRAFT,
      groundedEvidenceBrief: MULTI_CHUNK_EVIDENCE,
      deliverables: DELIVERABLES,
      reportTitle: 'Parenthood & Family Expansion',
      astrologyMode: 'vedic',
      chartVersion: 'A:v2|B:v2',
      contextBudgetChars: 9_000,
      overflowStrategy: 'multi_pass_section_preserving',
      completeLlm: async (p) => {
        if (p.stage === 'verify_initial_chunk_1') {
          chunkSystem = p.system;
          chunkUser = p.prompt;
        }
        return {
          text: JSON.stringify({
            passed: true,
            defectsFound: [],
            claimAttributions: [],
            correctiveInstructions: '',
            reportSummaryCapsule: p.purpose === 'adjudicate' ? CAPSULE : '',
          }),
          totalTokens: 80,
        };
      },
    });
    assert.ok(/Do NOT enumerate routine "confirmed" claims/i.test(chunkSystem), 'Must forbid routine confirmed enumeration');
    assert.ok(/Do NOT include "rationale"/i.test(chunkSystem), 'Must forbid rationale field');
    assert.ok(/"reportSummaryCapsule":\s*""/i.test(chunkSystem), 'Schema must force empty capsule on partition calls');
    assert.ok(/ALWAYS set "reportSummaryCapsule" to ""/i.test(chunkSystem), 'Must instruct empty capsule');
    assert.ok(/coverageIncomplete/i.test(chunkSystem) && /overflowCount/i.test(chunkSystem), 'Must specify overflow flags');
    assert.ok(/Omitted claims are NOT treated as confirmed/i.test(chunkSystem), 'Must clarify omitted != confirmed');
    assert.ok(/Chart A\/B/i.test(chunkSystem) && /temporal period/i.test(chunkSystem), 'Must preserve chart identity & temporal precision');
    assert.ok(chunkUser.includes('EXCEPTION-BASED PARTITION AUDIT'), 'Chunk note must reinforce exception-based contract');
    assert.ok(!chunkSystem.includes('120-200 words'), 'Partition prompt must not ask for 120-200 word capsule');
  });

  // 2. Partition truncation retry reminder drops routine confirmed & removes 120-200 word conflict
  await test('2. Truncation retry reminder on partition chunks forces compactness and removes 120-200 words conflict', async () => {
    let chunk1Attempt1 = 0;
    let attempt2Prompt = '';
    await verifyAndAutoCorrectConsultation({
      draftMarkdown: CLEAN_DRAFT,
      groundedEvidenceBrief: MULTI_CHUNK_EVIDENCE,
      deliverables: DELIVERABLES,
      reportTitle: 'Parenthood & Family Expansion',
      astrologyMode: 'vedic',
      chartVersion: 'A:v2|B:v2',
      contextBudgetChars: 9_000,
      overflowStrategy: 'multi_pass_section_preserving',
      maxVerifierRetries: 2,
      verifyMaxTokens: 8_192,
      completeLlm: async (p) => {
        if (p.stage === 'verify_initial_chunk_1') {
          chunk1Attempt1 += 1;
          if (chunk1Attempt1 === 1) {
            return {
              text: '{"passed":false,"claimAttributions":[{"claim":"Truncated',
              finishReason: 'length',
              completionTokens: 10_240,
              totalTokens: 25_000,
            };
          }
          attempt2Prompt = p.prompt;
        }
        return {
          text: JSON.stringify({
            passed: true,
            defectsFound: [],
            claimAttributions: [],
            correctiveInstructions: '',
            reportSummaryCapsule: p.purpose === 'adjudicate' ? CAPSULE : '',
          }),
          totalTokens: 80,
        };
      },
    });
    assert.equal(chunk1Attempt1, 2, 'Expected 2 attempts on Chunk 1');
    assert.ok(/PARTITION TRUNCATION RECOVERY/i.test(attempt2Prompt), 'Must send partition-specific retry note');
    assert.ok(/Omit ALL routine "confirmed" entries/i.test(attempt2Prompt), 'Must instruct omitting routine confirmed entries');
    assert.ok(/Omit "rationale"/i.test(attempt2Prompt), 'Must instruct omitting rationale');
    assert.ok(/ALWAYS set "reportSummaryCapsule": ""/i.test(attempt2Prompt), 'Must force empty capsule on retry');
    assert.ok(/coverageIncomplete/i.test(attempt2Prompt), 'Must preserve overflow flag instruction on retry');
    assert.ok(!/120-200 words/i.test(attempt2Prompt), 'Must NOT contain conflicting 120-200 word capsule instruction');
  });

  // 3. Overflow / > target material defects & coverageIncomplete block publication
  await test('3. coverageIncomplete / overflowCount > 0 blocks publication even if adjudicator returns passed: true', async () => {
    let caught: unknown = null;
    try {
      await verifyAndAutoCorrectConsultation({
        draftMarkdown: CLEAN_DRAFT,
        groundedEvidenceBrief: MULTI_CHUNK_EVIDENCE,
        deliverables: DELIVERABLES,
        reportTitle: 'Parenthood & Family Expansion',
        astrologyMode: 'vedic',
        chartVersion: 'A:v2|B:v2',
        contextBudgetChars: 9_000,
        overflowStrategy: 'multi_pass_section_preserving',
        maxAutoCorrectPasses: 1,
        completeLlm: async (p) => {
          if (p.stage?.includes('_chunk_1')) {
            return {
              text: JSON.stringify({
                passed: false,
                defectsFound: Array.from({ length: PARTITION_DEFECT_TARGET + 1 }, (_, i) => ({
                  code: 'factual_grounding',
                  severity: 'major',
                  message: `Material defect ${i + 1} in Chart A D7.`,
                })),
                coverageIncomplete: true,
                overflowCount: 3,
                correctiveInstructions: 'Resolve all overflow findings.',
                reportSummaryCapsule: '',
              }),
              totalTokens: 120,
            };
          }
          if (p.stage?.startsWith('autocorrect_pass_')) {
            return { text: CLEAN_DRAFT, totalTokens: 100 };
          }
          // Even a falsely approving adjudicator MUST NOT override incomplete coverage!
          return {
            text: JSON.stringify({
              passed: true,
              defectsFound: [],
              correctiveInstructions: '',
              reportSummaryCapsule: CAPSULE,
            }),
            totalTokens: 100,
          };
        },
      });
    } catch (err) {
      caught = err;
    }
    assert.ok(caught instanceof VerificationPipelineError, 'Overflow/incomplete coverage must fail closed');
    assert.equal(caught.code, 'VERIFICATION_DEFECTS_UNRESOLVED');
    assert.ok(
      caught.details.remainingDefects.some(
        (d) => d.code === 'coverage_gap' && /incomplete verification coverage/i.test(d.message) && /3 additional/i.test(d.message)
      ),
      'Must preserve explicit incomplete-coverage blocker with overflow count'
    );
  });

  // 4. Compact claim serialization, 100% contradiction preservation, omitted != confirmed, retained evidence
  await test('4. Adjudication uses compact JSON, keeps 100% contradictions, caps confirmed preview, and retains evidence', async () => {
    const anchorWords = [
      'alpha', 'bravo', 'charlie', 'delta', 'echo', 'foxtrot', 'golf', 'hotel', 'india', 'juliet',
      'kilo', 'lima', 'mike', 'november', 'oscar', 'papa', 'quebec', 'romeo', 'sierra', 'tango',
      'uniform', 'victor', 'whiskey', 'xray', 'yankee',
    ];
    let adjPrompt = '';
    let adjSystem = '';
    let caught: unknown = null;
    try {
      await verifyAndAutoCorrectConsultation({
        draftMarkdown: CLEAN_DRAFT,
        groundedEvidenceBrief: MULTI_CHUNK_EVIDENCE,
        deliverables: DELIVERABLES,
        reportTitle: 'Parenthood & Family Expansion',
        astrologyMode: 'vedic',
        chartVersion: 'A:v2|B:v2',
        contextBudgetChars: 12_000,
        overflowStrategy: 'multi_pass_section_preserving',
        maxAutoCorrectPasses: 1,
        completeLlm: async (p) => {
          if (p.stage?.includes('_chunk_1')) {
            return {
              text: JSON.stringify({
                passed: false,
                defectsFound: [],
                claimAttributions: [
                  { claim: 'Chart A 2027 Jupiter AD lordship conflicts with D1 evidence', status: 'contradicted', evidenceSection: 'Chart A D1' },
                  ...anchorWords.slice(0, ADJUDICATION_RESOLVED_PREVIEW_CAP + 5).map((word) => ({
                    claim: `Chart A anchor ${word} window`,
                    status: 'cross_partition_dependent',
                    evidenceSection: 'Chart B Temporal',
                  })),
                ],
                correctiveInstructions: '',
                reportSummaryCapsule: '',
              }),
              totalTokens: 120,
            };
          }
          if (p.stage?.includes('_chunk_2')) {
            return {
              text: JSON.stringify({
                passed: true,
                defectsFound: [],
                claimAttributions: [
                  { claim: 'Chart A 2027 Jupiter AD lordship conflicts with D1 evidence', status: 'confirmed', evidenceSection: 'Chart B Temporal' },
                  ...anchorWords.slice(0, ADJUDICATION_RESOLVED_PREVIEW_CAP + 5).map((word) => ({
                    claim: `Chart A anchor ${word} window`,
                    status: 'confirmed',
                    evidenceSection: 'Chart B Temporal',
                  })),
                ],
                correctiveInstructions: '',
                reportSummaryCapsule: '',
              }),
              totalTokens: 120,
            };
          }
          if (p.stage === 'adjudicate_global') {
            adjPrompt = p.prompt;
            adjSystem = p.system;
          }
          if (p.stage?.startsWith('autocorrect_pass_')) {
            return { text: CLEAN_DRAFT, totalTokens: 100 };
          }
          return {
            text: JSON.stringify({ passed: true, defectsFound: [], reportSummaryCapsule: CAPSULE }),
            totalTokens: 100,
          };
        },
      });
    } catch (err) {
      caught = err;
    }
    assert.ok(adjPrompt.includes('omitted claims are NOT confirmed'), 'Must warn adjudicator omitted claims != confirmed');
    assert.ok(adjPrompt.includes('Chart A 2027 Jupiter AD lordship conflicts with D1 evidence'), 'Must retain contradicted claim with Chart A + temporal context');
    assert.ok(adjPrompt.includes('(+5 additional confirmed anchor(s))'), 'Must cap confirmed anchors preview with count');
    assert.ok(adjPrompt.includes('AUTHORITATIVE EVIDENCE (ADJUDICATION VIEW):'), 'Must retain authoritative evidence section');
    assert.ok(!adjPrompt.includes('\n  {\n    "claim":'), 'Must serialize compactly (no null, 2 pretty-printing bloat)');
    assert.ok(/Omitted claims from partition audits are NOT confirmed/i.test(adjSystem), 'Adjudicator system prompt must state omitted != confirmed');
    assert.ok(caught instanceof VerificationPipelineError, 'Contradiction must still block publication');
  });

  // 5. Post-correction parity & customer questions/intake preserved in AutoCorrect
  await test('5. Post-correction chunks enforce compact contract, retry note & overflow block; AutoCorrect keeps customer context', async () => {
    let autoCorrectPrompt = '';
    let postChunk1RetryPrompt = '';
    let postChunk1Attempts = 0;
    let caught: unknown = null;
    try {
      await verifyAndAutoCorrectConsultation({
        draftMarkdown: CLEAN_DRAFT,
        groundedEvidenceBrief: MULTI_CHUNK_EVIDENCE,
        deliverables: DELIVERABLES,
        reportTitle: 'Parenthood & Family Expansion',
        astrologyMode: 'vedic',
        chartVersion: 'A:v2|B:v2',
        customerQuestionsText: 'Should we plan around late 2027 relocation?',
        intakeSummaryText: 'Family stage: Planning first child',
        contextBudgetChars: 9_000,
        overflowStrategy: 'multi_pass_section_preserving',
        maxVerifierRetries: 2,
        maxAutoCorrectPasses: 1,
        completeLlm: async (p) => {
          if (p.stage === 'verify_initial_chunk_1') {
            return {
              text: JSON.stringify({
                passed: false,
                defectsFound: [{ code: 'personalisation_gap', severity: 'major', message: 'Expand late 2027 relocation tie-in.' }],
                claimAttributions: [],
                correctiveInstructions: 'Tie 2027 question directly to Chart A D7.',
                reportSummaryCapsule: '',
              }),
              totalTokens: 90,
            };
          }
          if (p.stage === 'adjudicate_global') {
            return {
              text: JSON.stringify({
                passed: false,
                defectsFound: [{ code: 'personalisation_gap', severity: 'major', message: 'Expand late 2027 relocation tie-in.' }],
                correctiveInstructions: 'Tie 2027 question directly to Chart A D7.',
                reportSummaryCapsule: '',
              }),
              totalTokens: 90,
            };
          }
          if (p.stage === 'autocorrect_pass_1') {
            autoCorrectPrompt = p.prompt;
            return { text: CLEAN_DRAFT, totalTokens: 120 };
          }
          if (p.stage === 'verify_post_correction_chunk_1') {
            postChunk1Attempts += 1;
            if (postChunk1Attempts === 1) {
              return { text: '{"passed":false', finishReason: 'length', completionTokens: 10_240, totalTokens: 20_000 };
            }
            postChunk1RetryPrompt = p.prompt;
            return {
              text: JSON.stringify({
                passed: false,
                defectsFound: [],
                coverageIncomplete: true,
                overflowCount: 1,
                correctiveInstructions: '',
                reportSummaryCapsule: '',
              }),
              totalTokens: 90,
            };
          }
          return {
            text: JSON.stringify({ passed: true, defectsFound: [], reportSummaryCapsule: CAPSULE }),
            totalTokens: 90,
          };
        },
      });
    } catch (err) {
      caught = err;
    }
    assert.ok(autoCorrectPrompt.includes('Should we plan around late 2027 relocation?'), 'AutoCorrect must keep customer questions');
    assert.ok(autoCorrectPrompt.includes('Family stage: Planning first child'), 'AutoCorrect must keep intake summary');
    assert.ok(autoCorrectPrompt.includes('Your Parenthood Potential'), 'AutoCorrect must keep mandatory deliverables');
    assert.equal(postChunk1Attempts, 2, 'Post-correction chunk 1 should retry once after truncation');
    assert.ok(/PARTITION TRUNCATION RECOVERY/i.test(postChunk1RetryPrompt), 'Post-correction retry must use compact partition note');
    assert.ok(!/120-200 words/i.test(postChunk1RetryPrompt), 'Post-correction retry must not ask for 120-200 word capsule');
    assert.ok(caught instanceof VerificationPipelineError, 'Post-correction overflow must block publication');
  });

  // 6. Accurate verifierRan / verifierAttempted / verifierParsed / verificationState='failed' telemetry + refund
  await test('6. Two truncated verifier calls report verificationState=failed (NOT skipped), verifierAttempted=true, verifierParsed=false, and refund', async () => {
    const savedTraces: ReportOrderTrace[] = [];
    const refunded: number[] = [];
    const orderUpdates: Array<Record<string, unknown>> = [];
    const order: ReportOrderRecord = {
      id: '9aa6fb5f-6ec3-446b-8a0b-78e087d50c72',
      user_id: 'usr_compact',
      profile_id: 'prof_compact',
      partner_profile_id: null,
      report_catalog_id: 'cat_compact',
      status: 'queued',
      credits_charged: 15000,
      astrology_mode: 'vedic',
      user_questions: 'What about late 2027?',
    };
    const catalogItem: ReportCatalogRecord = {
      id: 'cat_compact',
      slug: 'parenthood-family-expansion',
      name: 'Parenthood & Family Expansion',
      category: 'Children & Parenthood',
      price_credits: 15000,
      is_active: true,
      customer_question: 'When are our strongest family expansion windows?',
      deliverables_json: DELIVERABLES,
      ci_config_json: {
        sheetMode: 'domain',
        domain: 'family',
        includeTemporal: true,
        executionStrategy: 'unified',
        specialistModifiers: ['aci_children'],
      },
      verification_config_json: {
        enabled: true,
        autoCorrectEnabled: true,
        maxAutoCorrectPasses: 1,
        maxVerifierRetries: 2,
        contextBudgetChars: 9_000,
        verificationMaxOutputTokens: 8_192,
      },
    };
    const profile: ReportProfileRecord = {
      id: 'prof_compact',
      user_id: 'usr_compact',
      name: 'Ananya',
      short_name: 'Ananya',
      is_default: true,
      birth_date: '1992-05-14',
      birth_time: '08:30',
      birth_city: 'Mumbai',
      birth_state: 'Maharashtra',
      birth_country: 'India',
      latitude: 19.076,
      longitude: 72.8777,
      timezone_offset: 5.5,
      is_activated: true,
      updated_at: '2026-12-20T00:00:00.000Z',
      analytical_updated_at: '2026-12-20T00:00:00.000Z',
      chart_json: { version: 'v2' },
      chart_text_context: 'Minimal fallback chart text',
    };
    const toolkitRepo = createInMemoryToolkitRepository([]);
    const adapter: ReportWorkerPersistenceAdapter = {
      isLlmConfigured: async () => true,
      getOrder: async () => order,
      getProfile: async () => profile,
      getCatalogItem: async () => catalogItem,
      getUser: async () => ({ id: 'usr_compact', email: 'ananya@example.com', full_name: 'Ananya' }),
      updateOrder: async (_id, fields) => {
        orderUpdates.push(fields);
        Object.assign(order, fields);
      },
      refundCredits: async ({ amount }) => {
        refunded.push(amount);
      },
      getToolkitRepository: () => toolkitRepo,
      loadReportMarkdownSheet: async () => ({
        mode: 'domain',
        domain: 'family',
        markdown: MULTI_CHUNK_EVIDENCE,
        natalMarkdown: MULTI_CHUNK_EVIDENCE,
        temporalMarkdown: '## Temporal Stack\nActive 2026-2028 Jupiter MD / Saturn AD.',
        bundleHash: 'bundle_hash_compact',
        bundleVersion: 'bundle_v2',
        includesTemporal: true,
      }),
      getGlobalSettings: async () => ({
        ...DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS,
        verification_mode: 'full_llm_verify_autocorrect',
        trace_retention_days: 90,
        verifier_context_budget_chars: 9_000,
        verification_max_output_tokens: 8_192,
        max_verifier_retries: 2,
      }),
      resolveMasterPrompt: async (slug) => {
        if (!slug) return makeFoundPrompt('none', '');
        return makeFoundPrompt(slug, `PROMPT_BODY_${slug}`);
      },
      getTransitsText: async () => 'Daily Gochar Transit Summary',
      getRuntimeConfig: async () => ({ consultationModel: 'test/main-model', reportPassMaxTokens: 4096 }),
      resolveRecipe: async () => null,
      resolvePromptBodies: async (slugs) => {
        const out: Record<string, string> = {};
        for (const s of slugs) out[s] = `BODY_${s}`;
        return out;
      },
      completeLlmPass: async () => CLEAN_DRAFT,
      completeLlmPassWithUsage: async ({ purpose }) => {
        if (purpose === 'verify') {
          return {
            text: '{"passed":false,"claimAttributions":[{"claim":"trunc',
            model: 'test/verifier-model',
            durationMs: 120,
            finishReason: 'length',
            promptTokens: 30_000,
            completionTokens: 10_240,
            totalTokens: 40_240,
            reasoningTokens: 0,
            costUsd: 0.01,
          };
        }
        return {
          text: CLEAN_DRAFT,
          model: 'test/main-model',
          durationMs: 140,
          promptTokens: 1_200,
          completionTokens: 400,
          totalTokens: 1_600,
          costUsd: 0.002,
        };
      },
      generateFollowups: async () => ['Explore 2027 planning window'],
      buildAndUploadPdf: async () => {},
      scheduleBackgroundTask: () => {},
      createReportFollowupConversation: async () => 'convo_compact_1',
      sendReadyEmail: async () => {},
      saveOrderTrace: async (trace) => {
        savedTraces.push(trace);
      },
    };

    const result = await processReportOrderWithDeps(order.id, adapter);
    assert.equal(result.ok, false);
    assert.equal(result.errorCode, 'VERIFIER_EXECUTION_FAILED');
    assert.deepEqual(refunded, [15000], 'Must issue full automatic refund');

    const finalTrace = savedTraces[savedTraces.length - 1];
    assert.ok(finalTrace, 'Expected persisted final trace');
    assert.equal(finalTrace.isFinal, true);
    assert.equal(finalTrace.verificationState, 'failed', 'Must NOT report skipped after attempted verifier calls');
    assert.equal(finalTrace.verifierRan, true);
    assert.equal(finalTrace.verifierAttempted, true);
    assert.equal(finalTrace.verifierParsed, false);
    assert.equal(
      finalTrace.metrics.verifierCalls,
      4,
      'Expected 2 attempts on multi-section chunk_1 + 2 bounded attempts on sub_1 before failing closed'
    );
    assert.ok(
      finalTrace.stages.some((s) => s.stage === 'verify_initial_chunk_1_sub_1'),
      'Expected §07 bounded narrower sub-partitioning on multi-section chunk_1'
    );

    const summary = buildReportOrderDiagnosticSummary(finalTrace, { order });
    assert.equal(summary.verification.state, 'failed');
    assert.equal(summary.verification.verifierRan, true);
    assert.equal(summary.verification.verifierAttempted, true);
    assert.equal(summary.verification.verifierParsed, false);
    assert.equal(summary.verification.failureClassification, 'output_truncated');
  });

  console.log(`\nCompact verification regression complete: ${passed} passed, ${failed} failed.`);
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
```
<!-- SCRIPT_SOURCE_END path="scripts/verifyInstantClarityCompactVerification.ts" bytes="26193" -->

### [S2-03] `scripts/verifyInstantClarityCompletion.ts` (`ON_DEMAND`)
**Bytes:** `77,650` | **Lines:** `1,829` | **SHA-256:** `56b60a8e0a60e6e53497267b47497d417a4e2dfc1aadbd5af316810b23422f16`

<!-- SCRIPT_SOURCE_START path="scripts/verifyInstantClarityCompletion.ts" anchor="S2-03" tier="ON_DEMAND" sha256="56b60a8e0a60e6e53497267b47497d417a4e2dfc1aadbd5af316810b23422f16" bytes="77650" lines="1829" line_endings="LF" trailing_newline="true" utf8_bom="false" fence="```" -->
```ts
/**
 * Offline Regression Suite: Instant Clarity Final Stabilisation & Completion (§07, §09, §10, §11, §15)
 *
 * Covers all 15 verification scenarios:
 *  1. Package consultation retains configured specialistModifiers & never invokes Custom router
 *  2. Custom Vedic single-domain consultation routes via classifyAdaptiveCiRouting contract ($0 extra debit)
 *  3. Custom Vedic multi-domain consultation + checkpoint reuse across retries without re-routing
 *  4. Missing / empty / unavailable required Specialist Modifier fails closed (REQUIRED_PROMPT_MISSING) + refund
 *  5. Complete promptResolution provenance in trace & compact Diagnostic Summary (zero prompt body leaks)
 *  6. AutoCorrect receives exact originally resolved synthesis methodology as subordinate preservation framework
 *  7. Customer questions, intake context, deliverables & follow-up orchestration_meta preserved
 *  8. Compact exception-based partition verification contract intact
 *  9. Bounded overflow continuation RECOVERS unreported defects when continuation sets coverageIncomplete=false
 * 10. Bounded overflow continuation FAILS CLOSED when continuation still overflows or omits explicit false
 * 11. Bounded narrower section-preserving repartitioning on unrecovered multi-section truncation
 * 12. Adjudication contradiction non-discard & bounded adjudication continuation
 * 13. Post-correction verification parity with initial pass overflow continuation
 * 14. Accurate routing/verification telemetry & $0 extra customer charge
 * 15. Dual-chart separation, temporal evidence preservation & zero secret/prompt leakage in Diagnostic Summary
 *
 * ZERO live DB, LLM API spend, or external network calls.
 * Run: npx tsx scripts/verifyInstantClarityCompletion.ts
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS,
  buildReportOrderDiagnosticSummary,
  isWesternReportCatalogConfig,
  resolveEffectiveInstantClarityConfig,
  type ConsultationDeliverable,
  type ReportOrderTrace,
} from '../lib/instantClaritySchema';
import {
  checkVedicReportPromptReadiness,
  invalidatePromptReadinessCache,
  placeBatchOrdersWithDeps,
  placeSingleOrderWithDeps,
  type CheckoutPersistenceAdapter,
} from '../server/services/instantClarityCheckout';
import {
  DEFAULT_ADAPTIVE_CI_CONFIG,
  type AdaptiveCiConfig,
} from '../server/services/platformSettings';
import type { AdaptiveCiRoutingInput, AdaptiveCiRoutingResult } from '../server/services/intentRouter';
import {
  MAX_AUTOCORRECT_METHODOLOGY_CHARS,
  MAX_PARTITION_SUBSPLIT_DEPTH,
  MAX_TOTAL_SUBCHUNKS_PER_PASS,
  VerificationPipelineError,
  buildAutoCorrectMethodologyPreservationBlock,
  verifyAndAutoCorrectConsultation,
} from '../server/services/instantClarityVerification';
import type { ResolvedMasterPromptRecord } from '../server/services/adaptiveCiConsultation';
import { createInMemoryToolkitRepository } from '../server/services/analyticalToolkit';
import {
  handleReportQueueMessage,
  processReportOrderWithDeps,
  type ReportCatalogRecord,
  type ReportOrderRecord,
  type ReportProfileRecord,
  type ReportWorkerPersistenceAdapter,
} from '../server/workers/reportWorker';

let passed = 0;
let failed = 0;

async function test(name: string, fn: () => Promise<void> | void) {
  try {
    await fn();
    passed += 1;
    console.log(`PASS  ${name}`);
  } catch (err) {
    failed += 1;
    console.error(`FAIL  ${name}`);
    console.error(err);
  }
}

const DELIVERABLES: ConsultationDeliverable[] = [
  { id: 'core_analysis', title: 'Core Analysis', description: 'Primary chart assessment', required_for_verifier: true },
  { id: 'timing_windows', title: 'Timing Windows', description: 'Dasha & Gochar guidance', required_for_verifier: true },
];

const CLEAN_DRAFT = `# Personal Strategic Consultation (Vedic Sidereal)

## Core Analysis
Chart A shows balanced 10th-house and 7th-house structural indicators kept strictly separate from Chart B.

## Timing Windows
During the active 2026-2028 Jupiter MD / Saturn AD window, measured qualitative pacing themes emerge without guaranteed outcomes.

## Personal Question Response
Addressing your specific question on 2027 transition planning: align practical commitments with your readiness.
`;

const CAPSULE =
  'This qualitative Vedic Sidereal review examines Chart A and Chart B separately across structural placements and active 2026-2028 Jupiter MD / Saturn AD timing windows. Supportive themes and honest constraints remain separate without probability claims, composite scores, or medical advice. Chart Version: A:v2|B:v2.';

const MULTI_SECTION_EVIDENCE = [
  '=== CHART A (PRIMARY PROFILE: Ananya) ===',
  '## D1 Planetary Positions & Ascendant\n' + 'Sun Aries 10 deg; Moon Taurus 12 deg; Jupiter Cancer 15 deg.\n'.repeat(65),
  '## D9 Navamsa Assessment\n' + 'D9 Lagna Pisces; Venus Libra 7th house qualitative note.\n'.repeat(65),
  '## D10 Dasamsa Career Structure\n' + 'D10 Lagna Capricorn; Saturn Aquarius 2nd house steady effort.\n'.repeat(65),
  '=== CHART B (PARTNER PROFILE: Rohan) ===',
  '## Temporal Stack & Vimshottari Dasha (2026-2028)\n' + 'Active Jupiter MD / Saturn AD [2026-01-01, 2028-06-01); Jupiter transit Cancer.\n'.repeat(65),
].join('\n\n');

function mkPrompt(slug: string, body: string, version = 4): ResolvedMasterPromptRecord {
  return {
    status: 'found',
    slug,
    category: 'adaptive_ci',
    displayName: slug,
    version,
    updatedAt: '2026-12-20T00:00:00.000Z',
    modelId: null,
    promptBody: body,
    charCount: body.length,
    contentHash: `hash_${slug}_v${version}`,
    source: 'db',
  };
}

function mkMissingPrompt(slug: string): ResolvedMasterPromptRecord {
  return {
    status: 'missing',
    slug,
    category: null,
    displayName: null,
    version: null,
    updatedAt: null,
    modelId: null,
    promptBody: null,
    charCount: 0,
    contentHash: null,
    source: 'missing',
  };
}

function mkProfile(id: string, name: string): ReportProfileRecord {
  return {
    id,
    user_id: 'usr_comp',
    name,
    short_name: name,
    is_default: id === 'prof_a',
    birth_date: '1992-05-14',
    birth_time: '08:30',
    birth_city: 'Mumbai',
    birth_state: 'Maharashtra',
    birth_country: 'India',
    latitude: 19.076,
    longitude: 72.8777,
    timezone_offset: 5.5,
    is_activated: true,
    updated_at: '2026-12-20T00:00:00.000Z',
    analytical_updated_at: '2026-12-20T00:00:00.000Z',
    chart_json: { version: 'v2' },
    chart_text_context: 'Minimal fallback chart text',
    life_context_json: { current_role: 'Product leader' } as unknown as ReportProfileRecord['life_context_json'],
  };
}

function mkAdaptiveConfig(enabledSlugs: string[], maxSpecialists = 2): AdaptiveCiConfig {
  return {
    ...DEFAULT_ADAPTIVE_CI_CONFIG,
    jev_enabled: true,
    max_specialists: maxSpecialists,
    cartridges: DEFAULT_ADAPTIVE_CI_CONFIG.cartridges.map((c) => ({
      ...c,
      enabled: c.mandatory || enabledSlugs.includes(c.slug),
      published: c.mandatory || enabledSlugs.includes(c.slug),
    })),
  };
}

function mkRoutingResult(selected: string[], costUsd = 0.0004): AdaptiveCiRoutingResult {
  return {
    source: 'jev',
    jevAttempted: true,
    model: 'typesafe/jev-1.14',
    endpoint: 'https://openrouter.ai/api/v1/decisions',
    catalogueVersion: 'cat_v1_test',
    eligibleSlugs: ['aci_career', 'aci_marriage', 'aci_children'],
    eligibleCatalogue: [],
    rawResponse: { selected },
    rawClassifiedSlugs: selected,
    selectedSpecialistSlugs: selected,
    excludedByLimitSlugs: [],
    intent: 'TEMPORAL_PREDICTIVE',
    legacyIntent: 'TIMING',
    fluency: 'guided_bridge',
    nativeConfidence: { primarySpecialist: 0.91, secondarySpecialist: 0.84, intent: 0.89, fluency: 0.8 },
    latencyMs: 145,
    routingCallsCount: 1,
    estimatedCostUsd: costUsd,
    costBasis: 'reported',
    fallbackUsed: false,
    fallbackReason: null,
    error: null,
    historyTurnsCount: 0,
    questionLength: 64,
    maxSpecialistsApplied: 2,
  };
}

function createWorkerHarness(opts: {
  order: ReportOrderRecord;
  catalogItem: ReportCatalogRecord;
  promptBodies: Record<string, ResolvedMasterPromptRecord>;
  withPartner?: boolean;
  adaptiveConfig?: AdaptiveCiConfig;
  routeFn?: (input: AdaptiveCiRoutingInput) => Promise<AdaptiveCiRoutingResult>;
  onAutoCorrectPrompt?: (prompt: string, system: string) => void;
  forceAutoCorrectOnce?: boolean;
  verificationMode?: 'deterministic_only' | 'full_llm_verify_autocorrect';
  evidenceMarkdown?: string;
  synthesisHandler?: (callIndex: number, prompt: string) => {
    text: string;
    finishReason?: string | null;
  };
}) {
  const savedTraces: ReportOrderTrace[] = [];
  const refunded: number[] = [];
  const synthesisSystems: string[] = [];
  const routingInputs: AdaptiveCiRoutingInput[] = [];
  let followUpPayload: Record<string, unknown> | null = null;
  let verifyCount = 0;
  let synthesisCount = 0;
  let adjudicationCount = 0;
  let autoCorrectCount = 0;

  const profileA = mkProfile('prof_a', 'Ananya');
  const profileB = mkProfile('prof_b', 'Rohan');
  const toolkitRepo = createInMemoryToolkitRepository([]);

  const adapter: ReportWorkerPersistenceAdapter = {
    isLlmConfigured: async () => true,
    getOrder: async () => opts.order,
    getProfile: async (id) => (id === 'prof_b' ? profileB : profileA),
    getCatalogItem: async () => opts.catalogItem,
    getUser: async () => ({ id: 'usr_comp', email: 'ananya@example.com', full_name: 'Ananya' }),
    updateOrder: async (_id, fields) => {
      Object.assign(opts.order, fields);
    },
    refundCredits: async ({ amount }) => {
      refunded.push(amount);
    },
    getToolkitRepository: () => toolkitRepo,
    loadReportMarkdownSheet: async () => ({
      mode: 'domain',
      domain: 'career',
      markdown: opts.evidenceMarkdown ?? MULTI_SECTION_EVIDENCE,
      natalMarkdown: '## D1 Chart\nSun Aries 10 deg; Jupiter Cancer 15 deg.',
      temporalMarkdown: '## Temporal Stack\nActive 2026-2028 Jupiter MD / Saturn AD.',
      bundleHash: 'bundle_hash_comp',
      bundleVersion: 'bundle_v2',
      includesTemporal: true,
    }),
    getGlobalSettings: async () => ({
      ...DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS,
      verification_mode: opts.verificationMode ?? 'full_llm_verify_autocorrect',
      trace_retention_days: 90,
      verifier_context_budget_chars: 120_000,
    }),
    resolveMasterPrompt: async (slug) => {
      if (!slug) return mkMissingPrompt('');
      return opts.promptBodies[slug] || mkMissingPrompt(slug);
    },
    getAdaptiveCiConfig: async () => opts.adaptiveConfig ?? mkAdaptiveConfig(['aci_career', 'aci_marriage', 'aci_children']),
    routeCustomSpecialists: async (input) => {
      routingInputs.push(input);
      if (opts.routeFn) return opts.routeFn(input);
      return mkRoutingResult(['aci_career']);
    },
    getTransitsText: async () => 'Gochar Jupiter transit Cancer',
    getRuntimeConfig: async () => ({ consultationModel: 'test/main-model', reportPassMaxTokens: 4096 }),
    resolveRecipe: async () => null,
    resolvePromptBodies: async () => ({}),
    completeLlmPass: async () => CLEAN_DRAFT,
    completeLlmPassWithUsage: async ({ purpose, system, prompt }) => {
      if (purpose === 'synthesis') {
        synthesisCount += 1;
        synthesisSystems.push(system);
        const custom = opts.synthesisHandler?.(synthesisCount, prompt);
        return {
          text: custom?.text ?? CLEAN_DRAFT,
          model: 'test/main-model',
          durationMs: 110,
          promptTokens: 1_500,
          completionTokens: 450,
          totalTokens: 1_950,
          costUsd: 0.003,
          finishReason: custom?.finishReason ?? 'stop',
        };
      }
      if (purpose === 'autocorrect') {
        autoCorrectCount += 1;
        opts.onAutoCorrectPrompt?.(prompt, system);
        return {
          text: CLEAN_DRAFT,
          model: 'test/autocorrect-model',
          durationMs: 100,
          promptTokens: 1_200,
          completionTokens: 420,
          totalTokens: 1_620,
          costUsd: 0.0025,
        };
      }
      if (purpose === 'adjudication') {
        adjudicationCount += 1;
      }
      verifyCount += 1;
      if (opts.forceAutoCorrectOnce && verifyCount === 1) {
        return {
          text: JSON.stringify({
            passed: false,
            defectsFound: [{ code: 'tone_violation', severity: 'major', message: 'Tighten wording in Core Analysis.' }],
            correctiveInstructions: 'Refine Core Analysis tone while keeping personal context.',
            reportSummaryCapsule: '',
          }),
          model: 'test/verifier-model',
          durationMs: 90,
          promptTokens: 900,
          completionTokens: 180,
          totalTokens: 1_080,
          costUsd: 0.001,
        };
      }
      return {
        text: JSON.stringify({
          passed: true,
          defectsFound: [],
          correctiveInstructions: '',
          reportSummaryCapsule: CAPSULE,
        }),
        model: 'test/verifier-model',
        durationMs: 80,
        promptTokens: 900,
        completionTokens: 160,
        totalTokens: 1_060,
        costUsd: 0.001,
      };
    },
    generateFollowups: async () => ['How do 2027 windows compare?'],
    buildAndUploadPdf: async () => {},
    scheduleBackgroundTask: () => {},
    createReportFollowupConversation: async ({ suggestionsPayload }) => {
      followUpPayload = suggestionsPayload;
      return 'convo_comp_1';
    },
    sendReadyEmail: async () => {},
    saveOrderTrace: async (trace) => {
      savedTraces.push(trace);
    },
  };

  return {
    adapter,
    savedTraces,
    refunded,
    synthesisSystems,
    routingInputs,
    getFollowUpPayload: () => followUpPayload,
    getCallCounts: () => ({
      synthesisCount,
      verifyCount,
      adjudicationCount,
      autoCorrectCount,
    }),
  };
}

function basePromptBodies(extra?: Record<string, ResolvedMasterPromptRecord>): Record<string, ResolvedMasterPromptRecord> {
  return {
    jyotish_intelligence_ai_master_prompt: mkPrompt('jyotish_intelligence_ai_master_prompt', 'SECRET_MASTER_DOCTRINE_XYZ'),
    aci_general: mkPrompt('aci_general', 'SECRET_GENERAL_MODIFIER_XYZ'),
    aci_temporal: mkPrompt('aci_temporal', 'SECRET_TEMPORAL_MODIFIER_XYZ'),
    aci_comprehensive_consultation: mkPrompt('aci_comprehensive_consultation', 'SECRET_COMPREHENSIVE_MODIFIER_XYZ'),
    aci_format_editorial: mkPrompt('aci_format_editorial', 'SECRET_OUTPUT_FORMAT_XYZ'),
    aci_career: mkPrompt('aci_career', 'SECRET_SPECIALIST_CAREER_DOCTRINE'),
    aci_marriage: mkPrompt('aci_marriage', 'SECRET_SPECIALIST_MARRIAGE_DOCTRINE'),
    aci_children: mkPrompt('aci_children', 'SECRET_SPECIALIST_CHILDREN_DOCTRINE'),
    ...extra,
  };
}

async function main() {
  // 1. Package consultation retains configured specialistModifiers & never invokes Custom router
  await test('1. Package consultation keeps configured specialistModifiers untouched & skips Custom router', async () => {
    const order: ReportOrderRecord = {
      id: 'ord_pkg_1',
      user_id: 'usr_comp',
      profile_id: 'prof_a',
      report_catalog_id: 'cat_pkg',
      status: 'queued',
      credits_charged: 15000,
      astrology_mode: 'vedic',
      user_questions: 'When should I switch jobs?',
    };
    const catalogItem: ReportCatalogRecord = {
      id: 'cat_pkg',
      slug: 'career-blueprint',
      name: 'Career Blueprint',
      category: 'Career',
      price_credits: 15000,
      is_active: true,
      is_custom_order_template: false,
      deliverables_json: DELIVERABLES,
      ci_config_json: {
        sheetMode: 'domain',
        domain: 'career',
        includeTemporal: true,
        executionStrategy: 'unified',
        specialistModifiers: ['aci_career'],
      },
    };
    const h = createWorkerHarness({ order, catalogItem, promptBodies: basePromptBodies() });
    const res = await processReportOrderWithDeps(order.id, h.adapter);
    assert.equal(res.ok, true);
    assert.equal(h.routingInputs.length, 0, 'Package order must NEVER invoke Custom router');
    assert.ok(h.synthesisSystems[0].includes('SECRET_SPECIALIST_CAREER_DOCTRINE'));
    const trace = h.savedTraces[h.savedTraces.length - 1];
    assert.equal(trace.promptResolution?.selectionSource, 'package_config');
    assert.deepEqual(trace.promptResolution?.requestedSlugs, ['aci_career']);
    assert.deepEqual(trace.promptResolution?.selectedSlugs, ['aci_career']);
    assert.equal(trace.resolvedConfig.sources.specialistModifiers, 'override');
  });

  // 2. Custom Vedic single-domain routing + $0 extra charge
  await test('2. Custom Vedic single-domain consultation routes via JEV contract with $0 extra charge', async () => {
    const order: ReportOrderRecord = {
      id: 'ord_cust_1',
      user_id: 'usr_comp',
      profile_id: 'prof_a',
      partner_profile_id: 'prof_b',
      report_catalog_id: 'cat_cust',
      status: 'queued',
      credits_charged: 10000,
      astrology_mode: 'vedic',
      user_questions: 'Should I take the executive VP offer in 2027?',
      custom_question_text: 'Evaluating relocation and leadership transition.',
      intake_answers_json: { current_stage: 'Mid-career pivot' },
    };
    const catalogItem: ReportCatalogRecord = {
      id: 'cat_cust',
      slug: 'custom-consultation-template',
      name: 'Custom Consultation',
      category: 'Custom',
      price_credits: 10000,
      is_active: true,
      is_custom_order_template: true,
      deliverables_json: DELIVERABLES,
      ci_config_json: {
        sheetMode: 'domain',
        includeTemporal: true,
        executionStrategy: 'unified',
        specialistModifiers: [],
      },
    };
    const h = createWorkerHarness({
      order,
      catalogItem,
      promptBodies: basePromptBodies(),
      withPartner: true,
      routeFn: async () => mkRoutingResult(['aci_career'], 0.00042),
    });
    const res = await processReportOrderWithDeps(order.id, h.adapter);
    assert.equal(res.ok, true);
    assert.equal(h.routingInputs.length, 1);
    assert.ok(h.routingInputs[0].userPrompt.includes('executive VP offer in 2027'));
    assert.ok(h.routingInputs[0].userPrompt.includes('Mid-career pivot'));
    assert.ok(h.routingInputs[0].userPrompt.includes('Dual-chart / partner synastry'));
    assert.ok(h.synthesisSystems[0].includes('SECRET_SPECIALIST_CAREER_DOCTRINE'));
    assert.equal(order.credits_charged, 10000, 'Customer must NOT be charged extra for routing');
    assert.deepEqual(h.refunded, []);
    const trace = h.savedTraces[h.savedTraces.length - 1];
    assert.equal(trace.promptResolution?.selectionSource, 'custom_routing');
    assert.deepEqual(trace.promptResolution?.selectedSlugs, ['aci_career']);
    assert.equal(trace.resolvedConfig.sources.specialistModifiers, 'custom_routing');
    const summary = buildReportOrderDiagnosticSummary(trace);
    assert.equal(summary.cost.byPurpose.routingUsd, 0.00042);
    assert.equal(summary.promptResolution?.routingSummary?.source, 'jev');
  });

  // 3. Custom multi-domain + checkpoint reuse across retry
  await test('3. Custom Vedic multi-domain persists routing in checkpoint and reuses on retry without re-calling router', async () => {
    const order: ReportOrderRecord = {
      id: 'ord_cust_multi',
      user_id: 'usr_comp',
      profile_id: 'prof_a',
      report_catalog_id: 'cat_cust_multi',
      status: 'queued',
      credits_charged: 12000,
      astrology_mode: 'vedic',
      user_questions: 'How will my marriage and career evolve together in 2027?',
      checkpoint_json: {
        version: 1,
        stageKey: 'primary_pass_1',
        updatedAt: '2026-12-20T00:00:00.000Z',
        primaryStepsValid: false,
        primaryCompletedCount: 0,
        expectedPrimarySteps: 1,
        customSpecialistRouting: {
          selectedSlugs: ['aci_marriage', 'aci_career'],
          routingSummary: mkRoutingResult(['aci_marriage', 'aci_career'], 0.0005),
          resolvedAt: '2026-12-20T00:00:00.000Z',
        },
      },
    };
    const catalogItem: ReportCatalogRecord = {
      id: 'cat_cust_multi',
      slug: 'custom-consultation-template',
      name: 'Custom Consultation',
      category: 'Custom',
      price_credits: 12000,
      is_active: true,
      is_custom_order_template: true,
      deliverables_json: DELIVERABLES,
      ci_config_json: {
        sheetMode: 'domain',
        includeTemporal: true,
        executionStrategy: 'unified',
        specialistModifiers: [],
      },
    };
    const h = createWorkerHarness({ order, catalogItem, promptBodies: basePromptBodies() });
    const res = await processReportOrderWithDeps(order.id, h.adapter);
    assert.equal(res.ok, true);
    assert.equal(h.routingInputs.length, 0, 'Retry with checkpoint MUST NOT re-invoke router');
    assert.ok(h.synthesisSystems[0].includes('SECRET_SPECIALIST_MARRIAGE_DOCTRINE'));
    assert.ok(h.synthesisSystems[0].includes('SECRET_SPECIALIST_CAREER_DOCTRINE'));
    const trace = h.savedTraces[h.savedTraces.length - 1];
    assert.equal(trace.promptResolution?.routingSummary?.reusedFromCheckpoint, true);
    assert.deepEqual(trace.promptResolution?.selectedSlugs, ['aci_marriage', 'aci_career']);
    const meta = (h.getFollowUpPayload()?.orchestration_meta || {}) as Record<string, unknown>;
    assert.equal(meta.specialistSelectionSource, 'custom_routing');
    assert.deepEqual(meta.selectedSpecialistSlugs, ['aci_marriage', 'aci_career']);
  });

  // 4. Missing & empty required Specialist Modifier fail-safe + atomic refund
  await test('4. Missing or empty required Package Specialist Modifier fails closed with REQUIRED_PROMPT_MISSING and refund', async () => {
    for (const badRecord of [
      mkMissingPrompt('aci_children'),
      mkPrompt('aci_children', '   '),
    ]) {
      const order: ReportOrderRecord = {
        id: 'ord_missing_spec',
        user_id: 'usr_comp',
        profile_id: 'prof_a',
        report_catalog_id: 'cat_miss',
        status: 'queued',
        credits_charged: 15000,
        astrology_mode: 'vedic',
      };
      const catalogItem: ReportCatalogRecord = {
        id: 'cat_miss',
        slug: 'parenthood',
        name: 'Parenthood',
        category: 'Family',
        price_credits: 15000,
        is_active: true,
        deliverables_json: DELIVERABLES,
        ci_config_json: {
          sheetMode: 'domain',
          includeTemporal: true,
          executionStrategy: 'unified',
          specialistModifiers: ['aci_children'],
        },
      };
      const h = createWorkerHarness({
        order,
        catalogItem,
        promptBodies: basePromptBodies({ aci_children: badRecord }),
      });
      const res = await processReportOrderWithDeps(order.id, h.adapter);
      assert.equal(res.ok, false);
      assert.equal(res.errorCode, 'REQUIRED_PROMPT_MISSING');
      assert.deepEqual(h.refunded, [15000], 'Must refund atomically when required prompt fails');
      assert.equal(h.synthesisSystems.length, 0, 'Must NOT silently run synthesis with generic astrology');
      const trace = h.savedTraces[h.savedTraces.length - 1];
      const summary = buildReportOrderDiagnosticSummary(trace);
      if (badRecord.status === 'missing') {
        assert.deepEqual(summary.promptResolution?.missingRequiredSlugs, ['aci_children']);
      } else {
        assert.deepEqual(summary.promptResolution?.emptyRequiredSlugs, ['aci_children']);
      }
    }
  });

  // 5 & 6 & 7 & 15. AutoCorrect receives original resolved methodology + zero prompt leakage in Diagnostic Summary
  await test('5-7 & 15. AutoCorrect receives exact original synthesis methodology; Diagnostic Summary leaks ZERO prompt bodies', async () => {
    let capturedAcPrompt = '';
    let capturedAcSystem = '';
    const order: ReportOrderRecord = {
      id: 'ord_ac_meth',
      user_id: 'usr_comp',
      profile_id: 'prof_a',
      report_catalog_id: 'cat_ac',
      status: 'queued',
      credits_charged: 15000,
      astrology_mode: 'vedic',
      user_questions: 'Should I take the role before June 2027?',
      intake_answers_json: { role_goal: 'VP Engineering' },
    };
    const catalogItem: ReportCatalogRecord = {
      id: 'cat_ac',
      slug: 'career-timing',
      name: 'Career Timing',
      category: 'Career',
      price_credits: 15000,
      is_active: true,
      deliverables_json: DELIVERABLES,
      ci_config_json: {
        sheetMode: 'domain',
        includeTemporal: true,
        executionStrategy: 'unified',
        specialistModifiers: ['aci_career'],
        outputFormatSlug: 'aci_format_editorial',
      },
    };
    const h = createWorkerHarness({
      order,
      catalogItem,
      promptBodies: basePromptBodies(),
      forceAutoCorrectOnce: true,
      onAutoCorrectPrompt: (prompt, system) => {
        capturedAcPrompt = prompt;
        capturedAcSystem = system;
      },
    });
    const res = await processReportOrderWithDeps(order.id, h.adapter);
    assert.equal(res.ok, true);
    assert.ok(capturedAcSystem.includes('Preserve valid discovery, interpretative depth, editorial quality and intended scope'));
    assert.ok(capturedAcPrompt.includes('SUBORDINATE PRESERVATION FRAMEWORK'));
    assert.ok(capturedAcPrompt.includes('SECRET_MASTER_DOCTRINE_XYZ'));
    assert.ok(capturedAcPrompt.includes('SECRET_GENERAL_MODIFIER_XYZ'));
    assert.ok(capturedAcPrompt.includes('SECRET_SPECIALIST_CAREER_DOCTRINE'));
    assert.ok(capturedAcPrompt.includes('SECRET_TEMPORAL_MODIFIER_XYZ'));
    assert.ok(capturedAcPrompt.includes('SECRET_COMPREHENSIVE_MODIFIER_XYZ'));
    assert.ok(capturedAcPrompt.includes('SECRET_OUTPUT_FORMAT_XYZ'));
    assert.ok(capturedAcPrompt.includes('Should I take the role before June 2027?'));
    assert.ok(capturedAcPrompt.includes('VP Engineering'));

    const trace = h.savedTraces[h.savedTraces.length - 1];
    assert.equal(trace.promptResolution?.autoCorrectMethodologyDelivered, true);
    assert.ok(trace.promptResolution?.autoCorrectMethodologyKeys?.includes('specialist:aci_career'));

    const summary = buildReportOrderDiagnosticSummary(trace);
    const summaryStr = JSON.stringify(summary);
    assert.ok(!summaryStr.includes('SECRET_MASTER_DOCTRINE_XYZ'), 'Diagnostic summary must NEVER leak prompt bodies');
    assert.ok(!summaryStr.includes('SECRET_SPECIALIST_CAREER_DOCTRINE'), 'Diagnostic summary must NEVER leak specialist bodies');
    assert.equal(summary.promptResolution?.autoCorrectMethodologyDelivered, true);
    assert.ok(summary.exclusions.includes('full_prompts_and_prompt_components'));
  });

  // 9. Bounded overflow continuation RECOVERS unreported material findings
  await test('9. Bounded overflow continuation recovers unreported defects when continuation explicitly sets coverageIncomplete=false', async () => {
    const stages: string[] = [];
    let acPrompt = '';
    const res = await verifyAndAutoCorrectConsultation({
      draftMarkdown: CLEAN_DRAFT,
      groundedEvidenceBrief: MULTI_SECTION_EVIDENCE,
      deliverables: DELIVERABLES,
      reportTitle: 'Parenthood & Career Review',
      astrologyMode: 'vedic',
      chartVersion: 'A:v2|B:v2',
      contextBudgetChars: 9_500,
      overflowStrategy: 'multi_pass_section_preserving',
      maxAutoCorrectPasses: 1,
      completeLlm: async (p) => {
        stages.push(p.stage || '');
        if (p.stage === 'verify_initial_chunk_1') {
          return {
            text: JSON.stringify({
              passed: false,
              defectsFound: [{ code: 'factual_grounding', severity: 'major', message: 'Defect 1 from chunk 1 initial.' }],
              coverageIncomplete: true,
              overflowCount: 1,
              correctiveInstructions: 'Fix defect 1.',
              reportSummaryCapsule: '',
            }),
            totalTokens: 100,
          };
        }
        if (p.stage === 'verify_initial_chunk_1_cont_1') {
          assert.ok(p.prompt.includes('BOUNDED OVERFLOW CONTINUATION (1 OF 1)'));
          assert.ok(p.prompt.includes('Defect 1 from chunk 1 initial'));
          return {
            text: JSON.stringify({
              passed: false,
              defectsFound: [{ code: 'nakshatra_lord_error', severity: 'major', message: 'Defect 2 recovered in continuation.' }],
              coverageIncomplete: false,
              overflowCount: 0,
              correctiveInstructions: 'Fix defect 2.',
              reportSummaryCapsule: '',
            }),
            totalTokens: 100,
          };
        }
        if (p.stage === 'autocorrect_pass_1') {
          acPrompt = p.prompt;
          return { text: CLEAN_DRAFT, totalTokens: 120 };
        }
        if (p.stage?.startsWith('adjudicate_global')) {
          return {
            text: JSON.stringify({
              passed: false,
              defectsFound: [
                { code: 'factual_grounding', severity: 'major', message: 'Defect 1 from chunk 1 initial.' },
                { code: 'nakshatra_lord_error', severity: 'major', message: 'Defect 2 recovered in continuation.' },
              ],
              correctiveInstructions: 'Fix defects 1 and 2.',
              reportSummaryCapsule: '',
            }),
            totalTokens: 100,
          };
        }
        return {
          text: JSON.stringify({ passed: true, defectsFound: [], reportSummaryCapsule: CAPSULE }),
          totalTokens: 80,
        };
      },
    });
    assert.ok(stages.includes('verify_initial_chunk_1_cont_1'), 'Expected bounded continuation stage');
    assert.ok(acPrompt.includes('Defect 1 from chunk 1 initial'), 'Must preserve initial defect');
    assert.ok(acPrompt.includes('Defect 2 recovered in continuation'), 'Must preserve recovered continuation defect');
    assert.ok(!acPrompt.includes('Incomplete verification coverage'), 'Recovered overflow must NOT leave false coverage_gap');
    assert.equal(res.verificationJson.passed, true);
  });

  // 10. Bounded overflow continuation FAILS CLOSED when continuation omits explicit false
  await test('10. Overflow continuation fails closed when continuation omits explicit coverageIncomplete=false', async () => {
    let caught: unknown = null;
    try {
      await verifyAndAutoCorrectConsultation({
        draftMarkdown: CLEAN_DRAFT,
        groundedEvidenceBrief: MULTI_SECTION_EVIDENCE,
        deliverables: DELIVERABLES,
        reportTitle: 'Test Fail Closed',
        astrologyMode: 'vedic',
        chartVersion: 'A:v2|B:v2',
        contextBudgetChars: 9_500,
        overflowStrategy: 'multi_pass_section_preserving',
        maxAutoCorrectPasses: 1,
        completeLlm: async (p) => {
          if (p.stage === 'verify_initial_chunk_1' || p.stage === 'verify_post_correction_chunk_1') {
            return {
              text: JSON.stringify({ passed: false, defectsFound: [], coverageIncomplete: true, overflowCount: 2, reportSummaryCapsule: '' }),
              totalTokens: 80,
            };
          }
          if (p.stage === 'verify_initial_chunk_1_cont_1' || p.stage === 'verify_post_correction_chunk_1_cont_1') {
            // Deliberately omits coverageIncomplete: false
            return {
              text: JSON.stringify({ passed: true, defectsFound: [], reportSummaryCapsule: '' }),
              totalTokens: 80,
            };
          }
          if (p.stage === 'autocorrect_pass_1') return { text: CLEAN_DRAFT, totalTokens: 80 };
          return {
            text: JSON.stringify({ passed: true, defectsFound: [], reportSummaryCapsule: CAPSULE }),
            totalTokens: 80,
          };
        },
      });
    } catch (err) {
      caught = err;
    }
    assert.ok(caught instanceof VerificationPipelineError);
    assert.equal(caught.code, 'VERIFICATION_DEFECTS_UNRESOLVED');
    assert.ok(caught.details.remainingDefects.some((d) => d.code === 'coverage_gap'));
  });

  // 11. Narrower section-preserving sub-partitioning on unrecovered multi-section truncation
  await test('11. Unrecovered truncation on multi-section partition triggers bounded sub-partitioning (depth<=1)', async () => {
    const calledStages: string[] = [];
    const res = await verifyAndAutoCorrectConsultation({
      draftMarkdown: CLEAN_DRAFT,
      groundedEvidenceBrief: MULTI_SECTION_EVIDENCE,
      deliverables: DELIVERABLES,
      reportTitle: 'Subsplit Test',
      astrologyMode: 'vedic',
      chartVersion: 'A:v2|B:v2',
      // Budget chosen so Chunk 1 bundles >=2 sections (D1 + D9) while still overflowing total
      contextBudgetChars: 13_500,
      overflowStrategy: 'multi_pass_section_preserving',
      maxVerifierRetries: 1,
      verifyMaxTokens: 8_192,
      completeLlm: async (p) => {
        calledStages.push(p.stage || '');
        if (p.stage === 'verify_initial_chunk_1') {
          return {
            text: '{"passed":false',
            finishReason: 'length',
            completionTokens: 8_192,
            totalTokens: 16_000,
          };
        }
        return {
          text: JSON.stringify({ passed: true, defectsFound: [], claimAttributions: [], reportSummaryCapsule: p.purpose === 'adjudicate' ? CAPSULE : '' }),
          totalTokens: 90,
        };
      },
    });
    assert.equal(res.verificationJson.passed, true);
    assert.ok(calledStages.some((s) => s.includes('_chunk_1_sub_1')), `Expected _sub_1 stage, got: ${calledStages.join(', ')}`);
    assert.ok(calledStages.some((s) => s.includes('_chunk_1_sub_2')), `Expected _sub_2 stage, got: ${calledStages.join(', ')}`);
    assert.equal(MAX_PARTITION_SUBSPLIT_DEPTH, 1);
    assert.equal(MAX_TOTAL_SUBCHUNKS_PER_PASS, 8);
  });

  // 12. Adjudication continuation recovers cleanly only when explicit false & preserves contradictions
  await test('12. Global adjudication continuation preserves contradictions and clears overflow only on explicit false', async () => {
    const stages: string[] = [];
    let caught: unknown = null;
    try {
      await verifyAndAutoCorrectConsultation({
        draftMarkdown: CLEAN_DRAFT,
        groundedEvidenceBrief: MULTI_SECTION_EVIDENCE,
        deliverables: DELIVERABLES,
        reportTitle: 'Adjudication Continuation',
        astrologyMode: 'vedic',
        chartVersion: 'A:v2|B:v2',
        contextBudgetChars: 9_500,
        overflowStrategy: 'multi_pass_section_preserving',
        maxAutoCorrectPasses: 1,
        completeLlm: async (p) => {
          stages.push(p.stage || '');
          if (p.stage === 'verify_initial_chunk_1' || p.stage === 'verify_post_correction_chunk_1') {
            return {
              text: JSON.stringify({
                passed: false,
                defectsFound: [],
                claimAttributions: [{ claim: 'Chart A D1 contradicts D9 Mars placement', status: 'contradicted', evidenceSection: 'Chart A D1' }],
                reportSummaryCapsule: '',
              }),
              totalTokens: 80,
            };
          }
          if (p.stage === 'adjudicate_global' || p.stage === 'adjudicate_post_correction') {
            return {
              text: JSON.stringify({
                passed: true,
                defectsFound: [],
                coverageIncomplete: true,
                overflowCount: 1,
                reportSummaryCapsule: '',
              }),
              totalTokens: 80,
            };
          }
          if (p.stage === 'adjudicate_global_cont_1' || p.stage === 'adjudicate_post_correction_cont_1') {
            return {
              text: JSON.stringify({
                passed: true,
                defectsFound: [],
                coverageIncomplete: false,
                overflowCount: 0,
                reportSummaryCapsule: '',
              }),
              totalTokens: 80,
            };
          }
          if (p.stage === 'autocorrect_pass_1') return { text: CLEAN_DRAFT, totalTokens: 80 };
          return {
            text: JSON.stringify({ passed: true, defectsFound: [], reportSummaryCapsule: CAPSULE }),
            totalTokens: 80,
          };
        },
      });
    } catch (err) {
      caught = err;
    }
    assert.ok(stages.includes('adjudicate_global_cont_1'), 'Expected adjudication continuation call');
    assert.ok(caught instanceof VerificationPipelineError, 'Unresolved contradiction must NEVER be erased');
    assert.ok(
      caught.details.remainingDefects.some((d) => /contradiction/i.test(d.message)),
      'Must preserve contradicted claim blocker'
    );
    assert.ok(
      !caught.details.remainingDefects.some((d) => d.code === 'coverage_gap'),
      'Recovered adjudication overflow must NOT leave false coverage_gap'
    );
  });

  // 13. Methodology preservation: 96k allowance avoids silent truncation & flags pathological overflow
  await test('13. buildAutoCorrectMethodologyPreservationBlock preserves realistic ~55k stack intact and flags overflow non-silently', () => {
    const realistic = buildAutoCorrectMethodologyPreservationBlock({
      masterPrompt: 'M'.repeat(12_000),
      generalModifier: 'G'.repeat(10_000),
      specialistModifiers: [
        { slug: 'aci_career', label: 'Career', body: 'C'.repeat(9_000) },
        { slug: 'aci_business', label: 'Business', body: 'B'.repeat(9_000) },
      ],
      temporalModifier: 'T'.repeat(8_000),
      comprehensiveModifier: 'P'.repeat(4_000),
      outputFormat: 'F'.repeat(3_000),
    });
    assert.equal(realistic.truncated, false, 'Realistic 55k Vedic stack must NOT truncate');
    assert.deepEqual(realistic.truncatedKeys, []);
    assert.equal(realistic.totalRawChars, 55_000);
    assert.equal(realistic.totalRenderedChars, 55_000);
    assert.ok(!realistic.block.includes('METHODOLOGY BUDGET NOTICE'));

    const huge = 'X'.repeat(60_000);
    const overflow = buildAutoCorrectMethodologyPreservationBlock({
      masterPrompt: huge,
      generalModifier: 'GENERAL_OK',
      specialistModifiers: [{ slug: 'aci_career', label: 'Career', body: huge }],
      temporalModifier: 'TEMPORAL_OK',
      comprehensiveModifier: 'COMP_OK',
      outputFormat: 'FORMAT_OK',
    });
    assert.equal(overflow.truncated, true, 'Pathological 120k+ stack must flag truncated=true');
    assert.ok(overflow.truncatedKeys.includes('master_prompt'));
    assert.ok(overflow.truncatedKeys.includes('specialist:aci_career'));
    assert.ok(!overflow.truncatedKeys.includes('general_modifier'), 'Small sections must NOT be shrunk');
    assert.ok(overflow.block.includes('SUBORDINATE PRESERVATION FRAMEWORK'));
    assert.ok(overflow.block.includes('METHODOLOGY BUDGET NOTICE'));
    assert.ok(overflow.block.includes('GENERAL_OK'));
    assert.ok(overflow.block.includes('TEMPORAL_OK'));
    assert.ok(
      overflow.block.length <= MAX_AUTOCORRECT_METHODOLOGY_CHARS + 1_200,
      `Expected bounded preservation block, got ${overflow.block.length} chars`
    );
  });

  // 14. Vedic-exclusive checkout rejects Western single, batch & Western template BEFORE debit
  await test('14. Checkout rejects Western requests and Western templates before debit/activation and defaults omitted mode to vedic', async () => {
    let debitCalls = 0;
    let activateCalls = 0;
    let insertCalls = 0;
    const makeCheckoutDeps = (opts?: { westernTemplate?: boolean }): CheckoutPersistenceAdapter => ({
      isLlmConfigured: async () => true,
      isAstrologyApiConfigured: () => true,
      findOrdersByIdempotencyKeys: async () => [],
      getCatalogItem: async (id) => ({
        id,
        slug: opts?.westernTemplate ? 'western-natal' : 'career-blueprint',
        name: opts?.westernTemplate ? 'Western Natal' : 'Career Blueprint',
        price_credits: 5000,
        is_active: true,
        ci_config_json: opts?.westernTemplate ? { traditionMode: 'western' } : { traditionMode: 'vedic' },
      }),
      getProfileById: async (id) => ({
        id,
        user_id: 'u_vedic_only',
        name: 'Test User',
        is_activated: false,
        birth_date: '1990-01-01',
        birth_time: '10:00',
        birth_city: 'Mumbai',
        birth_country: 'India',
      }),
      compileAndActivateProfile: async () => {
        activateCalls += 1;
      },
      deductCredits: async () => {
        debitCalls += 1;
        return { ok: true };
      },
      refundCredits: async () => ({ ok: true }),
      insertOrder: async (payload) => {
        insertCalls += 1;
        return {
          data: {
            id: `ord_${insertCalls}`,
            user_id: String(payload.user_id),
            profile_id: String(payload.profile_id),
            report_catalog_id: String(payload.report_catalog_id),
            astrology_mode: String(payload.astrology_mode),
            credits_charged: Number(payload.credits_charged),
            status: 'queued',
          },
        };
      },
      recordFunnelEvent: async () => {},
      enqueueOrder: () => {},
    });

    // a) Explicit single Western request
    const rSingleWest = await placeSingleOrderWithDeps(
      {
        item: { reportCatalogId: 'cat_1', profileId: 'p1', astrologyMode: 'western' },
        actor: { id: 'u_vedic_only', creditsBalance: 50000, defaultAstrologyMode: 'vedic' },
        appOrigin: 'https://test.local',
      },
      makeCheckoutDeps()
    );
    assert.equal(rSingleWest.ok, false);
    assert.equal(rSingleWest.code, 'VEDIC_ONLY_REPORT');
    assert.equal(rSingleWest.httpStatus, 400);

    // b) Batch containing 1 Western item fails atomically before debit/activation
    const rBatchMixed = await placeBatchOrdersWithDeps(
      {
        items: [
          { reportCatalogId: 'cat_1', profileId: 'p1', astrologyMode: 'vedic' },
          { reportCatalogId: 'cat_1', profileId: 'p1', astrologyMode: 'western' },
        ],
        actor: { id: 'u_vedic_only', creditsBalance: 50000 },
        appOrigin: 'https://test.local',
      },
      makeCheckoutDeps()
    );
    assert.equal(rBatchMixed.ok, false);
    assert.equal(rBatchMixed.code, 'VEDIC_ONLY_REPORT');

    // c) Western-configured catalog template rejected before debit/activation
    const rWestCat = await placeSingleOrderWithDeps(
      {
        item: { reportCatalogId: 'cat_west', profileId: 'p1', astrologyMode: 'vedic' },
        actor: { id: 'u_vedic_only', creditsBalance: 50000 },
        appOrigin: 'https://test.local',
      },
      makeCheckoutDeps({ westernTemplate: true })
    );
    assert.equal(rWestCat.ok, false);
    assert.equal(rWestCat.code, 'VEDIC_ONLY_REPORT');
    assert.equal(debitCalls, 0, 'Zero debits on any rejected Western checkout');
    assert.equal(activateCalls, 0, 'Zero chart activations on rejected Western checkout');
    assert.equal(insertCalls, 0, 'Zero order inserts on rejected Western checkout');

    // d) Omitted astrologyMode resolves to 'vedic' even if user's Chat default is 'western'
    const rDefault = await placeSingleOrderWithDeps(
      {
        item: { reportCatalogId: 'cat_1', profileId: 'p1' },
        actor: { id: 'u_vedic_only', creditsBalance: 50000, defaultAstrologyMode: 'western' },
        appOrigin: 'https://test.local',
      },
      makeCheckoutDeps()
    );
    assert.equal(rDefault.ok, true);
    assert.equal(rDefault.orders?.[0]?.astrology_mode, 'vedic');
    assert.equal(isWesternReportCatalogConfig({ traditionMode: 'western' }), true);
    assert.equal(isWesternReportCatalogConfig({ traditionMode: 'vedic' }), false);
    assert.equal(isWesternReportCatalogConfig({ traditionMode: 'dual' }), false);
  });

  // 15. Vedic-exclusive queue & worker execution eligibility + Western preserved outside IC
  await test('15. Queue consumer & worker reject unfinalized Western orders without LLM calls and refund cleanly', async () => {
    const order: ReportOrderRecord = {
      id: 'ord_west_q_1',
      user_id: 'usr_comp',
      profile_id: 'prof_a',
      report_catalog_id: 'cat_west_q_1',
      status: 'queued',
      credits_charged: 15000,
      astrology_mode: 'western',
      user_questions: 'Western test order',
    };
    const catalogItem: ReportCatalogRecord = {
      id: 'cat_west_q_1',
      slug: 'career-blueprint',
      name: 'Career Blueprint',
      category: 'Career',
      price_credits: 15000,
      is_active: true,
      is_custom_order_template: false,
      deliverables_json: DELIVERABLES,
      ci_config_json: { traditionMode: 'vedic', specialistModifiers: ['aci_career'] },
    };
    const h = createWorkerHarness({ order, catalogItem, promptBodies: basePromptBodies() });
    const qRes = await handleReportQueueMessage(
      { body: { orderId: order.id, astrologyMode: 'western' } },
      { deps: h.adapter }
    );
    assert.equal(qRes.action, 'ack');
    assert.equal(qRes.reason, 'vedic_only_rejected');
    assert.equal(h.synthesisSystems.length, 0, 'Must NEVER invoke synthesis LLM for Western report execution');
    assert.equal(h.refunded.length, 1, 'Must refund unrefunded paid Western order once');
  });

  // 16. Granular Admin configurability matrix & precedence preserved
  await test('16. Admin configurability matrix preserves Micro/Domain/Full CI, temporal toggle, multiple specialists, strategy, format, and model overrides', () => {
    const { effective: microCfg, sources: microSrc } = resolveEffectiveInstantClarityConfig(
      DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS,
      {
        traditionMode: 'vedic',
        sheetMode: 'micro',
        includeTemporal: false,
        specialistModifiers: ['aci_career', 'aci_business'],
        executionStrategy: 'investigation_and_synthesis',
        outputFormatSlug: 'aci_format_executive',
        generationOverrides: { modelId: 'anthropic/claude-test', temperature: 0.25, reasoningEffort: 'high', maxOutputTokens: 18000 },
        verificationOverrides: { autoCorrectMaxOutputTokens: 20000 },
      },
      {}
    );
    assert.equal(microCfg.sheetMode, 'micro');
    assert.equal(microCfg.includeTemporal, false);
    assert.deepEqual(microCfg.specialistModifiers, ['aci_career', 'aci_business']);
    assert.equal(microSrc.specialistModifiers, 'override');
    assert.equal(microCfg.executionStrategy, 'investigation_and_synthesis');
    assert.equal(microCfg.outputFormatSlug, 'aci_format_executive');
    assert.equal(microCfg.generation.modelId, 'anthropic/claude-test');
    assert.equal(microCfg.generation.temperature, 0.25);
    assert.equal(microCfg.generation.reasoningEffort, 'high');
    assert.equal(microCfg.generation.maxOutputTokens, 18000);
    assert.equal(microCfg.autoCorrect.maxOutputTokens, 20000);
    assert.equal(microSrc.masterPromptSlug, 'locked_inherited');
    assert.equal(microSrc.generalModifierSlug, 'locked_inherited');
    assert.equal(microSrc.comprehensiveModifierSlug, 'locked_inherited');

    const { effective: fullCfg } = resolveEffectiveInstantClarityConfig(
      DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS,
      {
        traditionMode: 'vedic',
        sheetMode: 'full',
        includeTemporal: true,
        executionStrategy: 'multi_pass',
      },
      {}
    );
    assert.equal(fullCfg.sheetMode, 'full');
    assert.equal(fullCfg.includeTemporal, true);
    assert.equal(fullCfg.executionStrategy, 'multi_pass');
  });

  // 17. Phase 4 — deterministic_only default publishes with 0 verifier/adjudication/AutoCorrect calls & honest summary
  await test('17. deterministic_only default publishes valid Vedic report with 0 LLM verify/adj/AutoCorrect calls and honest Diagnostic Summary', async () => {
    const prevEnv = process.env.INSTANT_CLARITY_VERIFICATION_MODE;
    delete process.env.INSTANT_CLARITY_VERIFICATION_MODE;
    try {
      assert.equal(DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS.verification_mode, 'deterministic_only');
      const order: ReportOrderRecord = {
        id: 'ord_det_default_1',
        user_id: 'usr_comp',
        profile_id: 'prof_a',
        report_catalog_id: 'cat_det_1',
        status: 'queued',
        credits_charged: 15000,
        astrology_mode: 'vedic',
        user_questions: 'When should I evaluate marriage readiness?',
      };
      const catalogItem: ReportCatalogRecord = {
        id: 'cat_det_1',
        slug: 'marriage-prospects-timing',
        name: 'Marriage Prospects & Timing',
        category: 'Marriage',
        price_credits: 15000,
        is_active: true,
        deliverables_json: DELIVERABLES,
        ci_config_json: {
          sheetMode: 'domain',
          domain: 'marriage',
          includeTemporal: true,
          executionStrategy: 'unified',
          specialistModifiers: ['aci_marriage'],
        },
      };
      const h = createWorkerHarness({
        order,
        catalogItem,
        promptBodies: basePromptBodies(),
        verificationMode: DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS.verification_mode,
      });
      const res = await processReportOrderWithDeps(order.id, h.adapter);
      assert.equal(res.ok, true);
      assert.deepEqual(h.getCallCounts(), {
        synthesisCount: 1,
        verifyCount: 0,
        adjudicationCount: 0,
        autoCorrectCount: 0,
      });
      assert.deepEqual(h.refunded, []);
      const trace = h.savedTraces[h.savedTraces.length - 1];
      assert.equal(trace.verificationState, 'deterministic_only');
      assert.equal(trace.verificationMode, 'deterministic_only');
      assert.equal(trace.independentLlmVerificationPerformed, false);
      const summary = buildReportOrderDiagnosticSummary(trace);
      assert.equal(summary.verification.state, 'deterministic_only');
      assert.equal(summary.verification.mode, 'deterministic_only');
      assert.equal(summary.verification.independentLlmVerificationPerformed, false);
      assert.equal(summary.verification.verifierRan, false);
      assert.equal(summary.verification.verifierAttempted, false);
      assert.equal(summary.verification.verifierParsed, false);
      assert.equal(summary.tokenTotals.verifierCalls ?? 0, 0);
      assert.equal(summary.tokenTotals.adjudicationCalls ?? 0, 0);
      assert.equal(summary.tokenTotals.autoCorrectCalls ?? 0, 0);
    } finally {
      if (prevEnv === undefined) delete process.env.INSTANT_CLARITY_VERIFICATION_MODE;
      else process.env.INSTANT_CLARITY_VERIFICATION_MODE = prevEnv;
    }
  });

  // 18. Phase 4 — deterministic_only recoverable objective blocker (fabricated_probability + truncation) triggers max 1 retry
  await test('18. deterministic_only retries recoverable objective blockers (fabricated_probability & truncation) at most once and publishes', async () => {
    const scenarios = [
      {
        id: 'ord_det_retry_prob',
        firstText: `${CLEAN_DRAFT}\nThere is a 78% probability of marriage occurring in 2027.\n`,
        firstFinish: 'stop',
      },
      {
        id: 'ord_det_retry_trunc',
        firstText: `${CLEAN_DRAFT}\n## Trailing incomplete note\nThis paragraph cuts off mid`,
        firstFinish: 'length',
      },
    ];
    for (const sc of scenarios) {
      const order: ReportOrderRecord = {
        id: sc.id,
        user_id: 'usr_comp',
        profile_id: 'prof_a',
        report_catalog_id: 'cat_det_retry',
        status: 'queued',
        credits_charged: 15000,
        astrology_mode: 'vedic',
        user_questions: 'Evaluate career transition timing.',
      };
      const catalogItem: ReportCatalogRecord = {
        id: 'cat_det_retry',
        slug: 'career-timing-retry',
        name: 'Career Timing',
        category: 'Career',
        price_credits: 15000,
        is_active: true,
        deliverables_json: DELIVERABLES,
        ci_config_json: {
          sheetMode: 'domain',
          domain: 'career',
          includeTemporal: true,
          executionStrategy: 'unified',
          specialistModifiers: ['aci_career'],
        },
      };
      const h = createWorkerHarness({
        order,
        catalogItem,
        promptBodies: basePromptBodies(),
        verificationMode: 'deterministic_only',
        synthesisHandler: (callIdx) =>
          callIdx === 1
            ? { text: sc.firstText, finishReason: sc.firstFinish }
            : { text: CLEAN_DRAFT, finishReason: 'stop' },
      });
      const res = await processReportOrderWithDeps(order.id, h.adapter);
      assert.equal(res.ok, true, `Expected retry recovery for ${sc.id}`);
      assert.deepEqual(h.getCallCounts(), {
        synthesisCount: 2,
        verifyCount: 0,
        adjudicationCount: 0,
        autoCorrectCount: 0,
      });
      assert.deepEqual(h.refunded, []);
      const trace = h.savedTraces[h.savedTraces.length - 1];
      assert.equal(trace.verificationState, 'deterministic_only');
      assert.equal(trace.independentLlmVerificationPerformed, false);
    }
  });

  // 19. Phase 4 — deterministic_only persistent genuine blocker after retry refunds atomically & persists failed trace
  await test('19. deterministic_only refunds atomically and persists failed trace when blocker persists after 1 bounded retry', async () => {
    const order: ReportOrderRecord = {
      id: 'ord_det_persist_fail',
      user_id: 'usr_comp',
      profile_id: 'prof_a',
      report_catalog_id: 'cat_det_fail',
      status: 'queued',
      credits_charged: 15000,
      astrology_mode: 'vedic',
      user_questions: 'Will I get promoted?',
    };
    const catalogItem: ReportCatalogRecord = {
      id: 'cat_det_fail',
      slug: 'career-fail',
      name: 'Career Fail',
      category: 'Career',
      price_credits: 15000,
      is_active: true,
      deliverables_json: DELIVERABLES,
      ci_config_json: {
        sheetMode: 'domain',
        domain: 'career',
        includeTemporal: true,
        executionStrategy: 'unified',
        specialistModifiers: ['aci_career'],
      },
    };
    const h = createWorkerHarness({
      order,
      catalogItem,
      promptBodies: basePromptBodies(),
      verificationMode: 'deterministic_only',
      synthesisHandler: () => ({
        text: `${CLEAN_DRAFT}\nThere is a 92% probability of promotion within six months.\n`,
        finishReason: 'stop',
      }),
    });
    const res = await processReportOrderWithDeps(order.id, h.adapter);
    assert.equal(res.ok, false);
    assert.equal(res.errorCode, 'DETERMINISTIC_INTEGRITY_BLOCKED');
    assert.deepEqual(h.getCallCounts(), {
      synthesisCount: 2,
      verifyCount: 0,
      adjudicationCount: 0,
      autoCorrectCount: 0,
    });
    assert.deepEqual(h.refunded, [15000]);
    const trace = h.savedTraces[h.savedTraces.length - 1];
    assert.equal(trace.verificationState, 'failed');
    assert.equal(trace.verificationMode, 'deterministic_only');
    assert.equal(trace.independentLlmVerificationPerformed, false);
    assert.equal(trace.errorCode, 'DETERMINISTIC_INTEGRITY_BLOCKED');
  });

  // 20. Phase 4 — non-blocking warnings do NOT trigger refund or retry when objective checks pass
  await test('20. Non-blocking warnings (internal_identifier_leak, temporal_depth_gap, partial missing_deliverable) do NOT trigger refund', async () => {
    const order: ReportOrderRecord = {
      id: 'ord_det_warn_only',
      user_id: 'usr_comp',
      profile_id: 'prof_a',
      report_catalog_id: 'cat_det_warn',
      status: 'queued',
      credits_charged: 15000,
      astrology_mode: 'vedic',
      user_questions: 'When are my timing windows for 2027?',
    };
    const catalogItem: ReportCatalogRecord = {
      id: 'cat_det_warn',
      slug: 'career-timing-warn',
      name: 'Career Timing',
      category: 'Career',
      price_credits: 15000,
      is_active: true,
      deliverables_json: [
        { id: 'core_analysis', title: 'Core Analysis', description: 'Primary chart assessment', required_for_verifier: true },
        { id: 'relocation_strategy', title: 'Relocation Execution Matrix', description: 'Detailed cross-border logistics', required_for_verifier: true },
      ],
      ci_config_json: {
        sheetMode: 'domain',
        domain: 'career',
        includeTemporal: true,
        executionStrategy: 'unified',
        specialistModifiers: ['aci_career'],
      },
    };
    // Triggers: internal_identifier_leak (`PAC`), temporal_depth_gap (evidence has PD, draft omits PD), partial missing_deliverable (core_analysis matched, relocation_strategy missing)
    const warningDraft = `# Personal Strategic Consultation (Vedic Sidereal)\n\n## Core Analysis\nChart A shows balanced 10th-house indicators (internal tag \`PAC\` note).\n\n## Personal Question Response\nDuring 2026-2028 Jupiter MD / Saturn AD, focus on measured steps.\n`;
    const h = createWorkerHarness({
      order,
      catalogItem,
      promptBodies: basePromptBodies(),
      verificationMode: 'deterministic_only',
      evidenceMarkdown: `${MULTI_SECTION_EVIDENCE}\n\nPratyantardasha: Jupiter MD / Saturn AD / Venus PD [2027-01-01, 2027-05-01).`,
      synthesisHandler: () => ({ text: warningDraft, finishReason: 'stop' }),
    });
    const res = await processReportOrderWithDeps(order.id, h.adapter);
    assert.equal(res.ok, true, 'Non-blocking heuristic warnings must NOT fail or refund valid report');
    assert.deepEqual(h.getCallCounts(), {
      synthesisCount: 1,
      verifyCount: 0,
      adjudicationCount: 0,
      autoCorrectCount: 0,
    });
    assert.deepEqual(h.refunded, []);
    const trace = h.savedTraces[h.savedTraces.length - 1];
    const summary = buildReportOrderDiagnosticSummary(trace);
    const warnCodes = new Set(summary.verification.warningCodes || []);
    assert.ok(warnCodes.has('internal_identifier_leak'), `Expected internal_identifier_leak warning, got ${[...warnCodes]}`);
    assert.ok(warnCodes.has('temporal_depth_gap'), `Expected temporal_depth_gap warning, got ${[...warnCodes]}`);
    assert.ok(warnCodes.has('missing_deliverable'), `Expected partial missing_deliverable warning, got ${[...warnCodes]}`);
  });

  // 21. Phase 4 — preserved full_llm_verify_autocorrect executes cleanly offline via env override
  await test('21. INSTANT_CLARITY_VERIFICATION_MODE=full_llm_verify_autocorrect still runs full preserved verify/AutoCorrect pipeline offline', async () => {
    const prevEnv = process.env.INSTANT_CLARITY_VERIFICATION_MODE;
    process.env.INSTANT_CLARITY_VERIFICATION_MODE = 'full_llm_verify_autocorrect';
    try {
      const order: ReportOrderRecord = {
        id: 'ord_full_env_1',
        user_id: 'usr_comp',
        profile_id: 'prof_a',
        report_catalog_id: 'cat_full_env',
        status: 'queued',
        credits_charged: 15000,
        astrology_mode: 'vedic',
        user_questions: 'Review career direction.',
      };
      const catalogItem: ReportCatalogRecord = {
        id: 'cat_full_env',
        slug: 'career-full-env',
        name: 'Career Blueprint',
        category: 'Career',
        price_credits: 15000,
        is_active: true,
        deliverables_json: DELIVERABLES,
        ci_config_json: {
          sheetMode: 'domain',
          domain: 'career',
          includeTemporal: true,
          executionStrategy: 'unified',
          specialistModifiers: ['aci_career'],
        },
      };
      const h = createWorkerHarness({
        order,
        catalogItem,
        promptBodies: basePromptBodies(),
        verificationMode: 'deterministic_only', // env override MUST take precedence
        forceAutoCorrectOnce: true,
      });
      const res = await processReportOrderWithDeps(order.id, h.adapter);
      assert.equal(res.ok, true);
      const counts = h.getCallCounts();
      assert.equal(counts.synthesisCount, 1);
      assert.ok(counts.verifyCount >= 2, `Expected initial + post-correction verify calls, got ${counts.verifyCount}`);
      assert.equal(counts.autoCorrectCount, 1);
      const trace = h.savedTraces[h.savedTraces.length - 1];
      assert.equal(trace.verificationMode, 'full_llm_verify_autocorrect');
      assert.equal(trace.independentLlmVerificationPerformed, true);
    } finally {
      if (prevEnv === undefined) delete process.env.INSTANT_CLARITY_VERIFICATION_MODE;
      else process.env.INSTANT_CLARITY_VERIFICATION_MODE = prevEnv;
    }
  });

  // 22. Phase 4 — Phase 2 pre-purchase readiness gate rejects missing mandatory prompts BEFORE activation/debit/insert
  await test('22. Pre-purchase readiness gate blocks Packages missing any mandatory prompt before activation/debit/insert while allowing Custom empty specialistModifiers', async () => {
    const missingCases: Array<{ label: string; omitSlug: string; ciConfig: Record<string, unknown> }> = [
      { label: 'masterPromptSlug', omitSlug: 'jyotish_intelligence_ai_master_prompt', ciConfig: { traditionMode: 'vedic', includeTemporal: true, specialistModifiers: ['aci_career'] } },
      { label: 'generalModifierSlug', omitSlug: 'aci_general', ciConfig: { traditionMode: 'vedic', includeTemporal: true, specialistModifiers: ['aci_career'] } },
      { label: 'temporalModifierSlug', omitSlug: 'aci_temporal', ciConfig: { traditionMode: 'vedic', includeTemporal: true, specialistModifiers: ['aci_career'] } },
      { label: 'comprehensiveModifierSlug', omitSlug: 'aci_comprehensive_consultation', ciConfig: { traditionMode: 'vedic', includeTemporal: true, comprehensiveModifierSlug: 'aci_comprehensive_consultation', specialistModifiers: ['aci_career'] } },
      { label: 'specialistModifiers', omitSlug: 'aci_emotional', ciConfig: { traditionMode: 'vedic', includeTemporal: true, specialistModifiers: ['aci_emotional'] } },
    ];

    for (const mc of missingCases) {
      let debitCalls = 0;
      let activateCalls = 0;
      let insertCalls = 0;
      const prompts = basePromptBodies();
      delete prompts[mc.omitSlug];
      const deps: CheckoutPersistenceAdapter = {
        isLlmConfigured: async () => true,
        isAstrologyApiConfigured: () => true,
        findOrdersByIdempotencyKeys: async () => [],
        getGlobalSettings: async () => ({ ...DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS }),
        resolveMasterPrompt: async (slug) => prompts[slug] ?? mkMissingPrompt(slug),
        getCatalogItem: async (id) => ({
          id,
          slug: 'pkg-readiness-test',
          name: 'Readiness Test Package',
          price_credits: 15000,
          is_active: true,
          is_custom_order_template: false,
          ci_config_json: mc.ciConfig,
        }),
        getProfileById: async (id) => ({
          id,
          user_id: 'u_ready',
          name: 'Test User',
          is_activated: false,
          birth_date: '1990-01-01',
          birth_time: '10:00',
          birth_city: 'Mumbai',
          birth_country: 'India',
        }),
        compileAndActivateProfile: async () => { activateCalls += 1; },
        deductCredits: async () => { debitCalls += 1; return { ok: true }; },
        refundCredits: async () => ({ ok: true }),
        insertOrder: async () => { insertCalls += 1; return { data: { id: 'ord_should_not_exist' } }; },
        recordFunnelEvent: async () => {},
        enqueueOrder: () => {},
      };
      const out = await placeSingleOrderWithDeps(
        {
          item: { reportCatalogId: 'cat_pkg_miss', profileId: 'p1', astrologyMode: 'vedic' },
          actor: { id: 'u_ready', creditsBalance: 50000 },
          appOrigin: 'https://test.local',
        },
        deps
      );
      assert.equal(out.ok, false, `Expected rejection when ${mc.label} missing`);
      assert.equal(out.httpStatus, 400, `Expected HTTP 400 for missing ${mc.label}`);
      assert.equal(out.code, 'REQUIRED_PROMPT_MISSING', `Expected REQUIRED_PROMPT_MISSING for ${mc.label}`);
      assert.equal(debitCalls, 0, `Debit must NOT happen when ${mc.label} missing`);
      assert.equal(activateCalls, 0, `Activation must NOT happen when ${mc.label} missing`);
      assert.equal(insertCalls, 0, `Insert must NOT happen when ${mc.label} missing`);
    }

    // Custom consultation with specialistModifiers: [] and valid core prompts MUST pass
    let customInserts = 0;
    const validPrompts = basePromptBodies();
    const customDeps: CheckoutPersistenceAdapter = {
      isLlmConfigured: async () => true,
      isAstrologyApiConfigured: () => true,
      findOrdersByIdempotencyKeys: async () => [],
      getGlobalSettings: async () => ({ ...DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS }),
      resolveMasterPrompt: async (slug) => validPrompts[slug] ?? mkMissingPrompt(slug),
      getCatalogItem: async (id) => ({
        id,
        slug: 'custom-consultation-template',
        name: 'Custom Consultation',
        price_credits: 5000,
        is_active: true,
        is_custom_order_template: true,
        ci_config_json: { traditionMode: 'vedic', includeTemporal: true, specialistModifiers: [] },
      }),
      getProfileById: async (id) => ({
        id,
        user_id: 'u_ready',
        name: 'Test User',
        is_activated: true,
        birth_date: '1990-01-01',
        birth_time: '10:00',
        birth_city: 'Mumbai',
        birth_country: 'India',
      }),
      compileAndActivateProfile: async () => {},
      deductCredits: async () => ({ ok: true }),
      refundCredits: async () => ({ ok: true }),
      insertOrder: async (payload) => {
        customInserts += 1;
        return {
          data: {
            id: `ord_cust_ok_${customInserts}`,
            user_id: String(payload.user_id),
            profile_id: String(payload.profile_id),
            report_catalog_id: String(payload.report_catalog_id),
            astrology_mode: String(payload.astrology_mode),
            credits_charged: Number(payload.credits_charged),
            status: 'queued',
          },
        };
      },
      recordFunnelEvent: async () => {},
      enqueueOrder: () => {},
    };
    const customOut = await placeSingleOrderWithDeps(
      {
        item: { reportCatalogId: 'cat_custom_ok', profileId: 'p1', astrologyMode: 'vedic', userQuestions: 'Career direction?' },
        actor: { id: 'u_ready', creditsBalance: 50000 },
        appOrigin: 'https://test.local',
      },
      customDeps
    );
    assert.equal(customOut.ok, true, 'Custom template with empty specialistModifiers and valid core prompts must pass');
    assert.equal(customInserts, 1);
  });

  // 23. Final Audit — worker comprehensive_modifier requiredness matches checkout
  await test('23. Worker fails closed with REQUIRED_PROMPT_MISSING and atomic refund when configured comprehensive_modifier is missing or empty', async () => {
    for (const mode of ['missing', 'empty'] as const) {
      const order: ReportOrderRecord = {
        id: `ord_comp_req_${mode}`,
        user_id: 'usr_comp',
        profile_id: 'prof_a',
        report_catalog_id: `cat_comp_req_${mode}`,
        status: 'queued',
        credits_charged: 15000,
        astrology_mode: 'vedic',
        user_questions: 'Career outlook?',
      };
      const catalogItem: ReportCatalogRecord = {
        id: `cat_comp_req_${mode}`,
        slug: `career-comp-${mode}`,
        name: 'Career Comprehensive Parity',
        category: 'Career',
        price_credits: 15000,
        is_active: true,
        deliverables_json: DELIVERABLES,
        ci_config_json: {
          sheetMode: 'domain',
          domain: 'career',
          includeTemporal: true,
          executionStrategy: 'unified',
          comprehensiveModifierSlug: 'aci_comprehensive_consultation',
          specialistModifiers: ['aci_career'],
        },
      };
      const prompts = basePromptBodies();
      if (mode === 'missing') {
        delete prompts.aci_comprehensive_consultation;
      } else {
        prompts.aci_comprehensive_consultation = {
          ...prompts.aci_comprehensive_consultation,
          promptBody: '   ',
          charCount: 0,
        };
      }
      const h = createWorkerHarness({
        order,
        catalogItem,
        promptBodies: prompts,
        verificationMode: 'deterministic_only',
      });
      const res = await processReportOrderWithDeps(order.id, h.adapter);
      assert.equal(res.ok, false, `Expected failure for ${mode} comprehensive_modifier`);
      assert.equal(res.errorCode, 'REQUIRED_PROMPT_MISSING');
      assert.deepEqual(h.refunded, [15000]);
      assert.equal(h.getCallCounts().synthesisCount, 0);
      const trace = h.savedTraces[h.savedTraces.length - 1];
      const compEntry = trace.promptResolution?.components.find(
        (c) => c.role === 'comprehensive_modifier'
      );
      assert.ok(compEntry, 'Expected comprehensive_modifier entry in promptResolution');
      assert.equal(compEntry!.required, true);
      assert.equal(compEntry!.delivered, false);
    }
  });

  // 24. Final Audit — multi_pass / investigation_and_synthesis completing 2 planned passes still gets 1 additional recovery attempt (final pass only)
  await test('24. Multi-pass report completing 2 planned passes gets 1 recovery attempt regenerating only final synthesis pass', async () => {
    const order: ReportOrderRecord = {
      id: 'ord_multipass_recovery',
      user_id: 'usr_comp',
      profile_id: 'prof_a',
      report_catalog_id: 'cat_multipass_rec',
      status: 'queued',
      credits_charged: 15000,
      astrology_mode: 'vedic',
      user_questions: 'Deep career investigation?',
    };
    const catalogItem: ReportCatalogRecord = {
      id: 'cat_multipass_rec',
      slug: 'career-multipass',
      name: 'Career Investigation + Synthesis',
      category: 'Career',
      price_credits: 15000,
      is_active: true,
      deliverables_json: DELIVERABLES,
      prompt_chain_json: [
        { stepNumber: 1, title: 'Pass 1 Investigation', instruction: 'INVESTIGATION_MARKER_ONLY' },
        { stepNumber: 2, title: 'Pass 2 Final Synthesis', instruction: 'FINAL_SYNTHESIS_MARKER' },
      ],
      ci_config_json: {
        sheetMode: 'domain',
        domain: 'career',
        includeTemporal: true,
        executionStrategy: 'investigation_and_synthesis',
        specialistModifiers: ['aci_career'],
      },
    };
    const seenPrompts: string[] = [];
    const h = createWorkerHarness({
      order,
      catalogItem,
      promptBodies: basePromptBodies(),
      verificationMode: 'deterministic_only',
      synthesisHandler: (callIndex, prompt) => {
        seenPrompts.push(prompt);
        if (callIndex === 1) {
          return { text: '### Investigation Notes\nChart A 10th house analysis.', finishReason: 'stop' };
        }
        if (callIndex === 2) {
          // Final synthesis pass contains a blocking probability claim
          return {
            text: `${CLEAN_DRAFT}\nThere is a 91% probability of a job offer next quarter.\n`,
            finishReason: 'stop',
          };
        }
        // Recovery attempt cleans the final synthesis output
        return { text: CLEAN_DRAFT, finishReason: 'stop' };
      },
    });
    const res = await processReportOrderWithDeps(order.id, h.adapter);
    assert.equal(res.ok, true, 'Multi-pass report should recover with 1 additional attempt beyond 2 planned passes');
    assert.deepEqual(h.getCallCounts(), {
      synthesisCount: 3,
      verifyCount: 0,
      adjudicationCount: 0,
      autoCorrectCount: 0,
    });
    assert.deepEqual(h.refunded, []);
    assert.ok(seenPrompts[0].includes('INVESTIGATION_MARKER_ONLY'));
    assert.ok(seenPrompts[1].includes('FINAL_SYNTHESIS_MARKER'));
    assert.ok(
      seenPrompts[2].includes('FINAL_SYNTHESIS_MARKER'),
      'Recovery attempt must regenerate ONLY the final synthesis pass'
    );
    assert.ok(
      seenPrompts[2].includes('INTEGRITY CORRECTION PASS'),
      'Recovery attempt must include integrity correction directive'
    );
    assert.equal(order.checkpoint_json?.recoveryAttemptsUsed, 1);
  });

  // 25. Final Audit — truncation recovery shares the single recovery allowance with deterministic integrity correction
  await test('25. Truncation recovery consumes the 1 shared recovery attempt so blocking integrity defect does NOT trigger a 3rd synthesis call', async () => {
    const order: ReportOrderRecord = {
      id: 'ord_shared_recovery_cap',
      user_id: 'usr_comp',
      profile_id: 'prof_a',
      report_catalog_id: 'cat_shared_cap',
      status: 'queued',
      credits_charged: 15000,
      astrology_mode: 'vedic',
      user_questions: 'Career trajectory?',
    };
    const catalogItem: ReportCatalogRecord = {
      id: 'cat_shared_cap',
      slug: 'career-shared-cap',
      name: 'Career Unified Cap',
      category: 'Career',
      price_credits: 15000,
      is_active: true,
      deliverables_json: DELIVERABLES,
      ci_config_json: {
        sheetMode: 'domain',
        domain: 'career',
        includeTemporal: true,
        executionStrategy: 'unified',
        specialistModifiers: ['aci_career'],
      },
    };
    const h = createWorkerHarness({
      order,
      catalogItem,
      promptBodies: basePromptBodies(),
      verificationMode: 'deterministic_only',
      synthesisHandler: (callIndex) => {
        if (callIndex === 1) {
          // Truncates -> consumes the 1 shared recovery attempt
          return { text: `${CLEAN_DRAFT}\n[cut off`, finishReason: 'length' };
        }
        // Retry finishes cleanly, but has blocking probability defect -> MUST NOT trigger a 3rd call
        return {
          text: `${CLEAN_DRAFT}\nThere is an 88% probability of promotion.\n`,
          finishReason: 'stop',
        };
      },
    });
    const res = await processReportOrderWithDeps(order.id, h.adapter);
    assert.equal(res.ok, false);
    assert.equal(res.errorCode, 'DETERMINISTIC_INTEGRITY_BLOCKED');
    assert.deepEqual(h.getCallCounts(), {
      synthesisCount: 2,
      verifyCount: 0,
      adjudicationCount: 0,
      autoCorrectCount: 0,
    });
    assert.deepEqual(h.refunded, [15000]);
    assert.equal(order.checkpoint_json?.recoveryAttemptsUsed, 1);
  });

  // 26. Final Audit — prompt readiness cache invalidation & admin route mutation wiring
  await test('26. Prompt readiness cache invalidation & admin Prompt Library + IC settings route wiring', async () => {
    invalidatePromptReadinessCache();
    let resolverCalls = 0;
    const prompts = basePromptBodies();
    const resolvePrompt = async (slug: string): Promise<ResolvedMasterPromptRecord> => {
      resolverCalls += 1;
      return prompts[slug] ?? mkMissingPrompt(slug);
    };
    const ciCfg = {
      traditionMode: 'vedic',
      includeTemporal: true,
      comprehensiveModifierSlug: 'aci_comprehensive_consultation',
      specialistModifiers: ['aci_career'],
    };

    // Custom injected resolvers bypass the global cache (`useGlobalCache = !params.resolver`)
    // so test resolvers never pollute global state, while deduplicating slugs per call.
    const r1 = await checkVedicReportPromptReadiness({
      ciConfig: ciCfg,
      globalSettings: DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS,
      resolver: resolvePrompt,
    });
    assert.equal(r1.ready, true);
    assert.equal(resolverCalls, 5, 'Expected 5 unique required Vedic slugs resolved once');

    delete prompts.aci_career;
    invalidatePromptReadinessCache();
    const r2 = await checkVedicReportPromptReadiness({
      ciConfig: ciCfg,
      globalSettings: DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS,
      resolver: resolvePrompt,
    });
    assert.equal(r2.ready, false);
    assert.ok(r2.missingSlugs.includes('aci_career'));
    invalidatePromptReadinessCache();

    // Static cache + route wiring checks
    const checkoutSrc = fs.readFileSync('server/services/instantClarityCheckout.ts', 'utf8');
    assert.ok(
      checkoutSrc.includes('const useGlobalCache = !params.resolver;'),
      'Default resolver must use global readiness cache'
    );
    assert.ok(
      checkoutSrc.includes('promptReadinessCache.clear();'),
      'invalidatePromptReadinessCache must clear promptReadinessCache'
    );
    const icRouteSrc = fs.readFileSync('server/routes/instantClarity.ts', 'utf8');
    assert.ok(
      /export function invalidateInstantClarityCatalogCache\(\): void \{[\s\S]*?invalidatePromptReadinessCache\(\);/.test(
        icRouteSrc
      ),
      'invalidateInstantClarityCatalogCache must call invalidatePromptReadinessCache'
    );
    const adminSrc = fs.readFileSync('server/routes/admin.ts', 'utf8');
    const adminPromptInvalidations = (
      adminSrc.match(/invalidatePromptCache\(\);\s*\n\s*invalidateInstantClarityCatalogCache\(\);/g) || []
    ).length;
    assert.ok(
      adminPromptInvalidations >= 5,
      `Expected >= 5 Prompt Library mutations calling invalidateInstantClarityCatalogCache(), found ${adminPromptInvalidations}`
    );
    const icAdminSrc = fs.readFileSync('server/routes/adminInstantClarity.ts', 'utf8');
    assert.ok(
      /router\.put\('\/settings'[\s\S]*?invalidateInstantClarityCatalogCache\(\);/.test(icAdminSrc),
      'PUT /settings in adminInstantClarity.ts must call invalidateInstantClarityCatalogCache()'
    );
  });

  // 27. Final Audit — Admin ProductEditorialEditor reflects global verification_mode honestly
  await test('27. ProductEditorialEditor reflects deterministic_only honestly without removing stored settings', async () => {
    const editorSrc = fs.readFileSync(
      'components/admin/instantClarity/ProductEditorialEditor.tsx',
      'utf8'
    );
    assert.ok(editorSrc.includes("globalSettings.verification_mode ?? 'deterministic_only'"));
    assert.ok(editorSrc.includes('Essential Integrity Gate Active (LLM Verification Inactive)'));
    assert.ok(editorSrc.includes('Stored per-product verification &amp; AutoCorrect settings remain preserved'));
    assert.ok(editorSrc.includes('Locked ON for paid active consultations'));
  });

  console.log(`\nInstant Clarity completion regression complete: ${passed} passed, ${failed} failed.`);
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
```
<!-- SCRIPT_SOURCE_END path="scripts/verifyInstantClarityCompletion.ts" bytes="77650" -->

### [S2-04] `scripts/verifyInstantClarityCorrective.ts` (`ON_DEMAND`)
**Bytes:** `38,765` | **Lines:** `931` | **SHA-256:** `a9f517af0564b1c1903159fbdf91c9f0cf2da4ad9f4d338833379198e86a8803`

<!-- SCRIPT_SOURCE_START path="scripts/verifyInstantClarityCorrective.ts" anchor="S2-04" tier="ON_DEMAND" sha256="a9f517af0564b1c1903159fbdf91c9f0cf2da4ad9f4d338833379198e86a8803" bytes="38765" lines="931" line_endings="LF" trailing_newline="true" utf8_bom="false" fence="```" -->
```ts
import assert from 'node:assert/strict';
import {
  NAKSHATRA_LORD_MAP,
  VerificationPipelineError,
  deduplicateDefects,
  isPartitionScopeCaveatOnly,
  partitionEvidenceForVerification,
  runDeterministicVerificationChecks,
  verifyAndAutoCorrectConsultation,
  type VerificationDefect,
  type VerificationLlmCallParams,
} from '../server/services/instantClarityVerification';
import { isKnownApiPath } from '../server/lib/apiRoutesManifest';
import {
  buildReportOrderDiagnosticSummary,
  type InstantClarityDeliverable,
  type ReportOrderTrace,
} from '../lib/instantClaritySchema';
import { buildInvestigativeMandate } from '../server/services/instantClarityMandate';
import {
  resolveReportStageTimeoutMs,
  ensureReportFollowupConversationWithDeps,
} from '../server/workers/reportWorker';
import { buildAdaptiveCiSystemPrompt } from '../server/services/adaptiveCiConsultation';
import { DEFAULT_ADAPTIVE_CI_CONFIG } from '../server/services/platformSettings';
import {
  setSnapshotStoreSupabaseOverrideForTest,
  loadConsultationMarkdownBundle,
} from '../server/services/chartIntelligenceSnapshotStore';

let passed = 0;
let failed = 0;

async function test(name: string, fn: () => Promise<void> | void): Promise<void> {
  try {
    await fn();
    passed += 1;
    console.log(`  PASS  ${name}`);
  } catch (err) {
    failed += 1;
    console.error(`  FAIL  ${name}`);
    console.error('       ', err instanceof Error ? err.stack || err.message : String(err));
  }
}

function makeLargeMultiSectionEvidence(): string {
  const rows = Array.from(
    { length: 90 },
    (_, i) =>
      `| Planet_${i % 9} | House ${(i % 12) + 1} | ${10 + (i % 18)}° | Note row ${i} describing classical placement strength and lordship interactions with extended commentary. |`
  ).join('\n');
  const sec1 = [
    '## 1. D1 Natal & KP Sub-Lord Foundations',
    'Chart A · Unit: degrees (sidereal Lahiri)',
    '| Planet | House | Degree | Classical Details |',
    '| --- | --- | --- | --- |',
    rows,
  ].join('\n');

  const sec2 = [
    '## 2. Ashtakavarga & Shadbala Quantitative Profile',
    'Chart A · SAV bindus (out of 337 total)',
    '5th house SAV = 31 bindus (supportive for child & mentoring connection).',
    'Jupiter is placed in the 5th house in Cancer (exalted), Moon in Rohini (Moon lordship).',
    'Active Vimshottari stack on 2026-12-25: Jupiter MD / Saturn AD / Mercury PD (2026-11-01 to 2027-03-15).',
    'Elapsed Antardasha: Jupiter MD / Ketu AD (2024-02-01 to 2025-01-08).',
    'Upcoming Antardasha: Jupiter MD / Mercury AD (2027-06-01 to 2029-09-07).',
    'X'.repeat(6000),
  ].join('\n');

  return `${sec1}\n\n${sec2}`;
}

function makeSampleDeliverables(): InstantClarityDeliverable[] {
  return [
    {
      id: 'emotional_temperament',
      title: 'Emotional Temperament & Learning Style',
      description: 'Core temperament, curiosity, and nurturing rhythm.',
      required_for_verifier: true,
    },
    {
      id: 'communication_bridges',
      title: 'Communication & Trust Bridges',
      description: 'Listening habits and emotional safety patterns.',
      required_for_verifier: true,
    },
    {
      id: 'timing_windows',
      title: 'Supportive Timing Windows (2026–2027)',
      description: 'Active Mahadasha, Antardasha, and Pratyantardasha periods.',
      required_for_verifier: true,
    },
    {
      id: 'specific_questions',
      title: 'Answers to Your Specific Parenting Questions',
      description: 'Direct answers addressing submitted parent questions.',
      required_for_verifier: true,
    },
    {
      id: 'practical_guidance',
      title: 'Practical Everyday Guidance',
      description: 'Grounded, non-fatalistic daily parenting actions.',
      required_for_verifier: true,
    },
  ];
}

function makeCompliantDraft(extra = ''): string {
  return [
    '# Understanding Your Child & Parenting Journey',
    '',
    '## 1. Emotional Temperament & Learning Style',
    'With the Moon in Rohini (ruled by the Moon) and exalted Jupiter in the 5th house, curiosity and emotional warmth stand out as durable natal themes.',
    '',
    '## 2. Communication & Trust Bridges',
    'Structured listening works best alongside visual storytelling and predictable routines.',
    '',
    '## 3. Supportive Timing Windows (2026–2027)',
    'On 2026-12-25, the active period is Jupiter Mahadasha, Saturn Antardasha, and Mercury Pratyantardasha (2026-11-01 to 2027-03-15). The earlier Ketu Antardasha (2024-02-01 to 2025-01-08) has already elapsed and shaped prior transitions.',
    '',
    '## 4. Answers to Your Specific Parenting Questions',
    'Question 1 (School transition in March 2027): Mercury Pratyantardasha supports gradual preparation and clear check-ins before the upcoming Mercury Antardasha begins in June 2027.',
    'Question 2 (Music vs coding): Both benefit from patient mentorship during the current Saturn Antardasha discipline phase.',
    '',
    '## 5. Practical Everyday Guidance',
    'Keep evenings calm, invite questions without pressure, and remember that astrological timing complements real-world educational and parental judgement.',
    extra,
  ]
    .filter(Boolean)
    .join('\n');
}

async function run(): Promise<void> {
  console.log('\nInstant Clarity Corrective Implementation — Offline Regression Suite\n');

  // 1. All 27 classical Nakshatras
  await test('NAKSHATRA_LORD_MAP covers all 27 classical nakshatras with accurate Vimshottari lords', () => {
    assert.equal(NAKSHATRA_LORD_MAP.length, 27);
    const byName = new Map(NAKSHATRA_LORD_MAP.map((n) => [n.canonical, n.lord]));
    assert.equal(byName.get('Ashwini'), 'Ketu');
    assert.equal(byName.get('Rohini'), 'Moon');
    assert.equal(byName.get('Krittika'), 'Sun');
    assert.equal(byName.get('Mrigashira'), 'Mars');
    assert.equal(byName.get('Ardra'), 'Rahu');
    assert.equal(byName.get('Punarvasu'), 'Jupiter');
    assert.equal(byName.get('Pushya'), 'Saturn');
    assert.equal(byName.get('Ashlesha'), 'Mercury');
    assert.equal(byName.get('Bharani'), 'Venus');
    assert.equal(byName.get('Revati'), 'Mercury');
  });

  // 2. Nakshatra lordship guard (flags wrong lord, skips explicit sign-lord mentions)
  await test('Deterministic nakshatra guard flags Rohini ruled by Venus and skips Taurus sign-lord mention', () => {
    const bad = runDeterministicVerificationChecks({
      markdown: makeCompliantDraft('Also, Moon in Rohini (ruled by Venus) brings artistic sensitivity.'),
      deliverables: makeSampleDeliverables(),
      astrologyMode: 'vedic',
      isPremium: true,
    });
    assert.ok(bad.defectsFound.some((d) => d.code === 'nakshatra_lord_error'), 'Expected nakshatra_lord_error for Rohini ruled by Venus');

    const signLordSafe = runDeterministicVerificationChecks({
      markdown: makeCompliantDraft('Moon in Rohini (Taurus, sign lord Venus) brings artistic sensitivity.'),
      deliverables: makeSampleDeliverables(),
      astrologyMode: 'vedic',
      isPremium: true,
    });
    assert.ok(!signLordSafe.defectsFound.some((d) => d.code === 'nakshatra_lord_error'), 'Should NOT flag explicit sign lord phrase');
  });

  // 3. Internal identifier leak guard vs legitimate Jyotish terminology
  await test('Internal identifier leak guard catches k10Hash/CPI10_/ATIG/`PAC`/him:/oar: while preserving Jyotish prose', () => {
    const leaked = runDeterministicVerificationChecks({
      markdown: makeCompliantDraft('Internal refs: k10Hash abc123, CPI10_STRENGTH, ATIG summary, `PAC` note, him:d1_05, oar:10.'),
      deliverables: makeSampleDeliverables(),
      astrologyMode: 'vedic',
      isPremium: true,
    });
    const leakDefects = leaked.defectsFound.filter((d) => d.code === 'internal_identifier_leak');
    assert.ok(leakDefects.length >= 1, 'Expected internal_identifier_leak defect');

    const clean = runDeterministicVerificationChecks({
      markdown: makeCompliantDraft('Classical Jyotish terms such as Mahadasha, Gochar, Navamsa, Ashtakavarga, Shadbala, and KP Sub-Lord remain clear for readers.'),
      deliverables: makeSampleDeliverables(),
      astrologyMode: 'vedic',
      isPremium: true,
    });
    assert.ok(!clean.defectsFound.some((d) => d.code === 'internal_identifier_leak'), 'Should not flag classical Jyotish terms');
  });

  // 4. Contextual Dasha chronology guard
  await test('Contextual Dasha chronology guard flags elapsed Ketu AD framed as active, permits past-tense description', () => {
    const evidence = makeLargeMultiSectionEvidence();
    const wrong = runDeterministicVerificationChecks({
      markdown: makeCompliantDraft('You are currently in Jupiter MD / Ketu AD, which shapes your child right now.'),
      deliverables: makeSampleDeliverables(),
      astrologyMode: 'vedic',
      isPremium: true,
      groundedEvidenceBrief: evidence,
      targetDateIso: '2026-12-25',
    });
    assert.ok(wrong.defectsFound.some((d) => d.code === 'dasha_chronology_error'), 'Expected dasha_chronology_error when elapsed Ketu AD is framed as active');

    const right = runDeterministicVerificationChecks({
      markdown: makeCompliantDraft(),
      deliverables: makeSampleDeliverables(),
      astrologyMode: 'vedic',
      isPremium: true,
      groundedEvidenceBrief: evidence,
      targetDateIso: '2026-12-25',
    });
    assert.ok(!right.defectsFound.some((d) => d.code === 'dasha_chronology_error'), 'Should allow past-tense reference to elapsed Ketu AD');
  });

  // 5. Predictive mandate temporal depth guard
  await test('Temporal depth guard blocks predictive consultation when temporal evidence unavailable or PD omitted when provided', () => {
    const missingTemporal = runDeterministicVerificationChecks({
      markdown: makeCompliantDraft(),
      deliverables: makeSampleDeliverables(),
      astrologyMode: 'vedic',
      isPremium: true,
      temporalRequired: true,
      temporalEvidenceAvailable: false,
      targetDateIso: '2026-12-25',
    });
    assert.ok(missingTemporal.defectsFound.some((d) => d.code === 'temporal_depth_gap'), 'Expected temporal_depth_gap when temporal evidence unavailable');

    const pdEvidence = 'Active Vimshottari stack: Jupiter MD / Saturn AD / Mercury PD (2026-11-01 to 2027-03-15)';
    const missingPd = runDeterministicVerificationChecks({
      markdown: makeCompliantDraft().replace(/Pratyantardasha/gi, 'phase'),
      deliverables: makeSampleDeliverables(),
      astrologyMode: 'vedic',
      isPremium: true,
      groundedEvidenceBrief: pdEvidence,
      temporalRequired: true,
      temporalEvidenceAvailable: true,
      targetDateIso: '2026-12-25',
    });
    assert.ok(missingPd.defectsFound.some((d) => d.code === 'temporal_depth_gap'), 'Expected temporal_depth_gap when PD evidence present but ignored');
  });

  // 6. Partition caveat detector & semantic deduplication
  await test('isPartitionScopeCaveatOnly & semantic deduplicateDefects collapse duplicate findings and retain max severity', () => {
    assert.equal(
      isPartitionScopeCaveatOnly('This is only Chunk 1 of 2 (D1/KP/Ashtakavarga partition); the draft cannot be certified as a complete report until Chunk 2 is merged and all five deliverables are verified structurally.'),
      true
    );
    assert.equal(
      isPartitionScopeCaveatOnly('Draft states Rohini is ruled by Venus instead of Moon.'),
      false
    );

    const dupes: VerificationDefect[] = [
      {
        code: 'factual_grounding',
        severity: 'minor',
        message: 'Draft incorrectly states Moon in Rohini is ruled by Venus rather than Moon.',
        excerpt: 'Moon in Rohini (ruled by Venus)',
        sourceChunk: 1,
      },
      {
        code: 'factual_grounding',
        severity: 'critical',
        message: 'Draft incorrectly says Moon in Rohini is ruled by Venus instead of the Moon.',
        excerpt: 'Moon in Rohini (ruled by Venus)',
        sourceChunk: 2,
      },
    ];
    const deduped = deduplicateDefects(dupes);
    assert.equal(deduped.length, 1, 'Expected semantic duplicates to merge');
    assert.equal(deduped[0].severity, 'critical', 'Expected highest severity (critical) preserved');
  });

  // 7. Table header preservation across oversized section splits
  await test('partitionEvidenceForVerification preserves markdown table header & separator rows on split continuation chunks', () => {
    const evidence = makeLargeMultiSectionEvidence();
    const res = partitionEvidenceForVerification({
      evidence,
      availableEvidenceChars: 6500,
    });
    assert.equal(res.ok, true, 'Expected partitioning to succeed');
    if (!res.ok) return;
    assert.ok(res.chunks.length >= 2, `Expected multiple chunks, got ${res.chunks.length}`);
    const continuation = res.chunks.find((c) => /continued/i.test(c.text));
    assert.ok(continuation, 'Expected a continuation chunk');
    assert.ok(continuation!.text.includes('| Planet | House | Degree | Classical Details |'), 'Expected table header preserved');
    assert.ok(continuation!.text.includes('| --- | --- | --- | --- |'), 'Expected separator row preserved');
    assert.ok(continuation!.text.includes('Chart A'), 'Expected chart label preserved');
  });

  // 8. Single-partition fast path skips global adjudication
  await test('Single-partition verification fast path performs zero adjudication calls', async () => {
    const calls: VerificationLlmCallParams[] = [];
    const res = await verifyAndAutoCorrectConsultation({
      draftMarkdown: makeCompliantDraft(),
      groundedEvidenceBrief: 'Short natal & temporal evidence: Moon in Rohini (Moon), exalted Jupiter in 5th house, Jupiter MD / Saturn AD / Mercury PD on 2026-12-25.',
      deliverables: makeSampleDeliverables(),
      reportTitle: 'Parenting Check',
      astrologyMode: 'vedic',
      chartVersion: 'v2-test',
      targetDateIso: '2026-12-25',
      temporalRequired: true,
      temporalEvidenceAvailable: true,
      completeLlm: async (p) => {
        calls.push(p);
        return {
          text: JSON.stringify({
            passed: true,
            summary: 'All grounded.',
            defectsFound: [],
            reportSummaryCapsule: 'Concise parenting capsule.',
          }),
          promptTokens: 200,
          completionTokens: 50,
          totalTokens: 250,
          costUsd: 0.001,
          finishReason: 'stop',
        };
      },
    });
    assert.equal(res.usage.adjudicationCalls, 0);
    assert.equal(res.usage.verifierCalls, 1);
    assert.equal(res.usage.autoCorrectCalls, 0);
    assert.ok(!calls.some((c) => c.purpose === 'adjudicate'));
  });

  // 9. Multi-partition cross-partition confirmation resolves cleanly (zero false positives)
  await test('Multi-partition verification reconciles cross_partition_dependent claims and ignores partition-scope-only caveats', async () => {
    const evidence = makeLargeMultiSectionEvidence();
    const purposes: string[] = [];
    const res = await verifyAndAutoCorrectConsultation({
      draftMarkdown: makeCompliantDraft(),
      groundedEvidenceBrief: evidence,
      deliverables: makeSampleDeliverables(),
      reportTitle: 'Understanding Your Child & Parenting Journey',
      astrologyMode: 'vedic',
      chartVersion: 'v2-pkg',
      contextBudgetChars: 14000,
      overflowStrategy: 'chunk',
      targetDateIso: '2026-12-25',
      temporalRequired: true,
      temporalEvidenceAvailable: true,
      customerQuestionsText: 'Q1: School transition in March 2027? Q2: Music vs coding?',
      intakeSummaryText: 'STRUCTURED INTAKE CONTEXT:\n- child_age: 7\n- primary_concern: emotional confidence',
      completeLlm: async (p) => {
        purposes.push(p.purpose);
        if (p.purpose === 'verify') {
          if (p.chunkIndex === 1) {
            return {
              text: JSON.stringify({
                passed: false,
                summary: 'This is only Chunk 1 of 2 (D1/KP/Ashtakavarga partition); the draft cannot be certified as a complete report until Chunk 2 is merged and all five deliverables are verified structurally.',
                defectsFound: [],
                claimAttributions: [
                  {
                    claim: '5th house SAV = 31 bindus',
                    status: 'cross_partition_dependent',
                    evidenceRef: 'Ashtakavarga partition',
                    note: 'Not present in Chunk 1.',
                  },
                ],
              }),
              promptTokens: 300,
              completionTokens: 80,
              totalTokens: 380,
              costUsd: 0.001,
              finishReason: 'stop',
            };
          }
          return {
            text: JSON.stringify({
              passed: true,
              summary: 'Partition verified.',
              defectsFound: [],
              claimAttributions: [
                {
                  claim: '5th house SAV = 31 bindus',
                  status: 'confirmed',
                  evidenceRef: 'Section 2 SAV line',
                  note: 'Confirmed in Chunk 2.',
                },
              ],
            }),
            promptTokens: 300,
            completionTokens: 80,
            totalTokens: 380,
            costUsd: 0.001,
            finishReason: 'stop',
          };
        }
        assert.equal(p.purpose, 'adjudicate');
        assert.ok(p.prompt.includes('cross_partition_dependent') || p.prompt.includes('SAV = 31'), 'Adjudicator must see claim reconciliation');
        return {
          text: JSON.stringify({
            passed: true,
            summary: 'All claims reconciled and deliverables covered.',
            defectsFound: [],
            reportSummaryCapsule: 'Parenting dossier verified across all partitions.',
          }),
          promptTokens: 250,
          completionTokens: 70,
          totalTokens: 320,
          costUsd: 0.0008,
          finishReason: 'stop',
        };
      },
    });
    assert.ok(purposes.includes('adjudicate'), `Expected global adjudication call; saw purposes=${purposes.join(',')}`);
    assert.equal(res.usage.adjudicationCalls, 1);
    assert.equal(res.verificationJson.remainingDefects.length, 0);
  });

  // 10. Genuine cross-partition contradiction is NEVER erased by confirmation in another chunk
  await test('Genuine cross-partition contradiction stays a publication blocker even if another chunk marks confirmed', async () => {
    const evidence = makeLargeMultiSectionEvidence();
    await assert.rejects(
      async () => {
        await verifyAndAutoCorrectConsultation({
          draftMarkdown: makeCompliantDraft(),
          groundedEvidenceBrief: evidence,
          deliverables: makeSampleDeliverables(),
          reportTitle: 'Understanding Your Child & Parenting Journey',
          astrologyMode: 'vedic',
          chartVersion: 'v2-pkg',
          contextBudgetChars: 14000,
          overflowStrategy: 'chunk',
          maxAutoCorrectPasses: 0,
          completeLlm: async (p) => {
            if (p.purpose === 'verify') {
              if (p.chunkIndex === 1) {
                return {
                  text: JSON.stringify({
                    passed: true,
                    summary: 'Chunk 1 ok',
                    defectsFound: [],
                    claimAttributions: [
                      {
                        claim: 'Jupiter sits in 5th house exalted',
                        status: 'confirmed',
                        evidenceRef: 'Chunk 1 line',
                        note: 'Matches local table.',
                      },
                    ],
                  }),
                  promptTokens: 100,
                  completionTokens: 40,
                  totalTokens: 140,
                  costUsd: 0.0005,
                  finishReason: 'stop',
                };
              }
              return {
                text: JSON.stringify({
                  passed: false,
                  summary: 'Contradiction detected.',
                  defectsFound: [],
                  claimAttributions: [
                    {
                      claim: 'Jupiter sits in 5th house exalted',
                      status: 'contradicted',
                      evidenceRef: 'Chunk 2 D1 contradiction',
                      note: 'Contradicted by secondary table.',
                    },
                  ],
                }),
                promptTokens: 100,
                completionTokens: 40,
                totalTokens: 140,
                costUsd: 0.0005,
                finishReason: 'stop',
              };
            }
            // Even if adjudicator tried to return passed: true with 0 defects, reconciliation must keep blocker!
            return {
              text: JSON.stringify({
                passed: true,
                summary: 'Ignoring contradiction',
                defectsFound: [],
              }),
              promptTokens: 120,
              completionTokens: 40,
              totalTokens: 160,
              costUsd: 0.0005,
              finishReason: 'stop',
            };
          },
        });
      },
      (err: unknown) => {
        assert.ok(err instanceof VerificationPipelineError, `Expected VerificationPipelineError, got ${String(err)}`);
        assert.equal(err.code, 'VERIFICATION_DEFECTS_UNRESOLVED');
        assert.ok(
          err.details.remainingDefects.some((d) => /contradiction/i.test(d.message)),
          'Expected forced contradiction blocker'
        );
        return true;
      }
    );
  });

  // 11. Truncated/malformed global adjudication fails closed
  await test('Truncated global adjudication fails closed with VERIFIER_EXECUTION_FAILED', async () => {
    const evidence = makeLargeMultiSectionEvidence();
    await assert.rejects(
      async () => {
        await verifyAndAutoCorrectConsultation({
          draftMarkdown: makeCompliantDraft(),
          groundedEvidenceBrief: evidence,
          deliverables: makeSampleDeliverables(),
          reportTitle: 'Parenting Package',
          astrologyMode: 'vedic',
          chartVersion: 'v2-pkg',
          contextBudgetChars: 14000,
          overflowStrategy: 'chunk',
          maxVerifierRetries: 0,
          completeLlm: async (p) => {
            if (p.purpose === 'verify') {
              return {
                text: JSON.stringify({ passed: true, summary: 'ok', defectsFound: [] }),
                promptTokens: 100,
                completionTokens: 30,
                totalTokens: 130,
                costUsd: 0.0005,
                finishReason: 'stop',
              };
            }
            return {
              text: '{"passed": true, "summary": "cut off',
              promptTokens: 100,
              completionTokens: 200,
              totalTokens: 300,
              costUsd: 0.0008,
              finishReason: 'length',
            };
          },
        });
      },
      (err: unknown) => {
        assert.ok(err instanceof VerificationPipelineError, `Expected VerificationPipelineError, got ${String(err)}`);
        assert.equal(err.code, 'VERIFIER_EXECUTION_FAILED');
        return true;
      }
    );
  });

  // 12. AutoCorrect integrity: custom prompt precedence, customer context delivered, corrected draft verified & published
  await test('AutoCorrect respects custom prompt precedence, receives customer context, and corrected draft is re-verified & published', async () => {
    let verifyPass = 0;
    let sawCustomAutoCorrectPrompt = false;
    let sawCustomerQuestionsInAutoCorrect = false;
    let sawIntakeInAutoCorrect = false;
    let postVerifyReceivedCorrectedDraft = false;

    const res = await verifyAndAutoCorrectConsultation({
      draftMarkdown: makeCompliantDraft('Moon in Rohini (ruled by Venus).'),
      groundedEvidenceBrief: 'Moon in Rohini (lord Moon). Jupiter MD / Saturn AD / Mercury PD active on 2026-12-25.',
      deliverables: makeSampleDeliverables(),
      reportTitle: 'Understanding Your Child & Parenting Journey',
      astrologyMode: 'vedic',
      chartVersion: 'v2-ac',
      targetDateIso: '2026-12-25',
      temporalRequired: true,
      temporalEvidenceAvailable: true,
      autoCorrectPromptBody: 'CUSTOM_AUTOCORRECT_PRECEDENCE_MARKER',
      customerQuestionsText: 'UNIQUE_USER_Q_77: How should we support her piano audition?',
      intakeSummaryText: 'STRUCTURED INTAKE CONTEXT:\n- child_hobby: Piano & Robotics\n- school_city: Pune',
      completeLlm: async (p) => {
        if (p.purpose === 'autocorrect') {
          sawCustomAutoCorrectPrompt = p.system.includes('CUSTOM_AUTOCORRECT_PRECEDENCE_MARKER');
          sawCustomerQuestionsInAutoCorrect = p.prompt.includes('UNIQUE_USER_Q_77');
          sawIntakeInAutoCorrect = p.prompt.includes('Piano & Robotics');
          return {
            text: makeCompliantDraft('Also addressing UNIQUE_USER_Q_77: piano audition benefits from calm practice.'),
            promptTokens: 400,
            completionTokens: 350,
            totalTokens: 750,
            costUsd: 0.002,
            finishReason: 'stop',
          };
        }
        verifyPass += 1;
        if (verifyPass === 1) {
          return {
            text: JSON.stringify({
              passed: false,
              summary: 'Found Rohini lord error.',
              defectsFound: [
                {
                  code: 'nakshatra_lord_error',
                  severity: 'critical',
                  message: 'Rohini is ruled by Moon, not Venus.',
                  excerpt: 'Rohini (ruled by Venus)',
                },
              ],
            }),
            promptTokens: 200,
            completionTokens: 60,
            totalTokens: 260,
            costUsd: 0.001,
            finishReason: 'stop',
          };
        }
        postVerifyReceivedCorrectedDraft =
          !p.prompt.includes('Rohini (ruled by Venus)') &&
          p.prompt.includes('piano audition benefits from calm practice');
        return {
          text: JSON.stringify({
            passed: true,
            summary: 'Corrected draft verified.',
            defectsFound: [],
            reportSummaryCapsule: 'Corrected parenting dossier.',
          }),
          promptTokens: 220,
          completionTokens: 60,
          totalTokens: 280,
          costUsd: 0.001,
          finishReason: 'stop',
        };
      },
    });
    assert.equal(sawCustomAutoCorrectPrompt, true, 'Custom AutoCorrect prompt must take precedence');
    assert.equal(sawCustomerQuestionsInAutoCorrect, true, 'Customer questions must be delivered to AutoCorrect');
    assert.equal(sawIntakeInAutoCorrect, true, 'Intake summary must be delivered to AutoCorrect');
    assert.equal(postVerifyReceivedCorrectedDraft, true, 'Re-verification must inspect the corrected draft, not original');
    assert.ok(res.finalMarkdown.includes('piano audition benefits from calm practice'));
    assert.equal(res.usage.autoCorrectCalls, 1);
    assert.equal(res.usage.verifierCalls, 2);
  });

  // 13. Adaptive CI prompt temporal notice distinguishes disabled vs unavailable
  await test('Adaptive CI prompt distinguishes includeTemporalRequested=false from genuinely unavailable temporal snapshot', () => {
    const baseParams = {
      adaptiveConfig: DEFAULT_ADAPTIVE_CI_CONFIG,
      masterPrompt: { status: 'missing' as const, slug: null, promptBody: null, version: null, hash: null },
      generalCartridge: { status: 'missing' as const, slug: null, promptBody: null, version: null, hash: null },
      temporalModifier: null,
      specialistCartridges: [],
      comprehensiveConsultationModifier: null,
      outputFormatPrompt: { status: 'missing' as const, slug: null, promptBody: null, version: null, hash: null },
      outputFormatSource: 'missing' as const,
      natalMarkdown: '### Natal Sheet\nMoon in Rohini.',
      temporalMarkdown: null,
      profile: {
        id: 'p1',
        name: 'Aarav',
        birth_date: '2019-04-12',
        birth_time: '09:15',
        birth_city: 'Pune',
        birth_country: 'India',
      },
      languageSlug: 'english',
      outputSlug: 'detailed',
      responseLength: 'detailed' as const,
      toneMode: 'friendly' as const,
      effectiveFluency: 'guided_bridge' as const,
      legacyIntent: 'SOFT_HORIZON' as const,
      targetDateIso: '2026-12-25',
      turnCount: 1,
    };

    const disabled = buildAdaptiveCiSystemPrompt({ ...baseParams, includeTemporalRequested: false });
    assert.ok(disabled.systemPrompt.includes('was not requested for this consultation mode'));
    assert.ok(!disabled.systemPrompt.includes('is UNAVAILABLE for this consultation'));

    const unavailable = buildAdaptiveCiSystemPrompt({ ...baseParams, includeTemporalRequested: true });
    assert.ok(unavailable.systemPrompt.includes('is UNAVAILABLE for this consultation'));
  });

  // 14. Worker API route manifest includes /api/account and /api/notifications
  await test('apiRoutesManifest routes /api/account/summary and /api/notifications while rejecting unknown paths', () => {
    assert.equal(isKnownApiPath('/api/account/summary'), true);
    assert.equal(isKnownApiPath('/api/account/receipt/order/123'), true);
    assert.equal(isKnownApiPath('/api/notifications'), true);
    assert.equal(isKnownApiPath('/api/notifications/read-all'), true);
    assert.equal(isKnownApiPath('/api/nonexistent-endpoint'), false);
  });

  // 15. Inspector Diagnostic Summary propagates consultationRef, call breakdowns, and temporal telemetry
  await test('buildReportOrderDiagnosticSummary exposes consultationRef, call breakdowns, adjudicationUsd, and temporal flags', () => {
    const mockTrace = {
      schemaVersion: 'ic_order_trace.1.0',
      orderId: '63a555c1-bf46-4f71-bd5d-8e1800557e50',
      consultationRef: 'CC-63A555C1BF46',
      userId: 'user-1',
      productId: 'prod-1',
      productSlug: 'parenting-journey',
      productName: 'Understanding Your Child & Parenting Journey',
      astrologyMode: 'vedic',
      capturedAt: '2026-12-25T00:00:00.000Z',
      retentionExpiresAt: '2027-03-25T00:00:00.000Z',
      finalStatus: 'completed',
      isFinal: true,
      errorCode: null,
      errorMessage: null,
      investigativeMandate: { structured: {}, text: 'mandate' },
      profileSnapshots: { chartA: null, chartB: null },
      resolvedConfig: {
        globalDefaults: {},
        productOverrides: {},
        effective: { sheetMode: 'domain', includeTemporal: true },
        sources: {},
        runtimeModels: { baseModel: 'm1', verifyModel: 'm2', autoCorrectModel: 'm3' },
      },
      promptAssembly: {
        totalChars: 100,
        totalApproxTokens: 25,
        assembledSystemPrompt: 'sys',
        assembledUserPrompt: 'usr',
        components: [],
        reportOnlyModifiers: [],
        legacyPinnedDirectiveText: null,
      },
      evidencePayload: {
        sourcePipeline: 'shared_analytical_toolkit_k10_t08',
        mode: 'vedic',
        domain: 'children',
        sheetMode: 'domain',
        sheetSource: 'snapshot_044',
        includeTemporal: true,
        includeTemporalRequested: true,
        includeTemporalDelivered: true,
        temporalRegenerated: true,
        temporalSource: 'regenerated_live',
        temporalUnavailableReason: null,
        chartVersion: 'v2',
        k10Hash: 'h1',
        t08Hash: 'h2',
        natalChars: 1000,
        temporalChars: 600,
        combinedChars: 1600,
        combinedMarkdown: 'comb',
        natalMarkdown: 'nat',
        temporalMarkdown: 'tmp',
        partnerMarkdown: null,
        transitsText: null,
        overflowLog: [],
      },
      stages: [
        {
          stage: 'verify_call_1',
          purpose: 'verify',
          attempt: 1,
          chunkIndex: 1,
          totalChunks: 2,
          requestParams: { model: 'm2', maxTokens: 4000, jsonMode: true, provider: 'openrouter' },
          systemPrompt: 's',
          userPrompt: 'u',
          rawResponse: '{}',
          parsedJson: null,
          durationMs: 500,
          promptTokens: 100,
          completionTokens: 50,
          totalTokens: 150,
          costUsd: 0.001,
          error: null,
          startedAt: '2026-12-25T00:00:00.000Z',
          completedAt: '2026-12-25T00:00:00.500Z',
          status: 'completed',
        },
        {
          stage: 'adjudicate_call_2',
          purpose: 'adjudicate',
          attempt: 1,
          chunkIndex: null,
          totalChunks: 2,
          requestParams: { model: 'm2', maxTokens: 4000, jsonMode: true, provider: 'openrouter' },
          systemPrompt: 's',
          userPrompt: 'u',
          rawResponse: '{}',
          parsedJson: null,
          durationMs: 400,
          promptTokens: 80,
          completionTokens: 40,
          totalTokens: 120,
          costUsd: 0.0007,
          error: null,
          startedAt: '2026-12-25T00:00:00.500Z',
          completedAt: '2026-12-25T00:00:00.900Z',
          status: 'completed',
        },
      ],
      deterministicFindings: { initial: [], final: [] },
      defectsFound: [],
      remainingDefects: [],
      autoCorrected: false,
      autoCorrectPasses: 0,
      verifierRan: true,
      finalMarkdown: 'ok',
      reportSummaryCapsule: 'ok',
      metrics: {
        promptTokens: 180,
        completionTokens: 90,
        totalTokens: 270,
        synthesisPasses: 1,
        verificationCalls: 2,
        verifierCalls: 1,
        adjudicationCalls: 1,
        autoCorrectCalls: 0,
        costUsd: 0.0017,
        totalDurationMs: 900,
      },
      orderMeta: {
        creditsCharged: 1500,
        attemptCount: 1,
        maxAttempts: 3,
      },
      privacyMetadata: {
        exportMode: 'full_admin',
        redactedCategories: ['operational_secrets'],
        secretRedactionApplied: true,
        containsSensitiveConsultationData: true,
      },
    } as unknown as ReportOrderTrace;

    const summary = buildReportOrderDiagnosticSummary(mockTrace);
    assert.equal(summary.consultationRef, 'CC-63A555C1BF46');
    assert.equal(summary.tokenTotals.verifierCalls, 1);
    assert.equal(summary.tokenTotals.adjudicationCalls, 1);
    assert.equal(summary.tokenTotals.autoCorrectCalls, 0);
    assert.equal(summary.cost.byPurpose.adjudicationUsd, 0.0007);
    assert.equal(summary.evidenceMetrics.includeTemporalRequested, true);
    assert.equal(summary.evidenceMetrics.includeTemporalDelivered, true);
    assert.equal(summary.evidenceMetrics.temporalRegenerated, true);
    assert.equal(summary.evidenceMetrics.temporalSource, 'regenerated_live');
    assert.equal(resolveReportStageTimeoutMs('adjudicate'), resolveReportStageTimeoutMs('verify'));
  });

  // 16. Package personalisation end-to-end (mandate + follow-up conversation link)
  await test('Package personalisation flows cleanly into builtMandate and linked follow-up conversation orchestration_meta', async () => {
    const mandate = buildInvestigativeMandate({
      reportTitle: 'Understanding Your Child & Parenting Journey',
      reportCategory: 'Family',
      astrologyMode: 'vedic',
      customerQuestion: 'How can we nurture our child?',
      deliverables: makeSampleDeliverables(),
      intakeAnswers: {
        child_age: '7',
        learning_preference: 'Visual & music',
        _requested_consultant_slug: 'vedic_astrologer',
      },
      userQuestions: 'Q1: School change in March 2027? Q2: Music vs coding?',
      customQuestionText: 'Should we postpone switching schools until June?',
      targetReportLengthWords: 1800,
      maxOutputTokens: 4000,
      language: 'English',
      isSynastry: true,
    });
    assert.ok(mandate.text.includes('School change in March 2027'));
    assert.ok(mandate.text.includes('postpone switching schools until June'));
    assert.ok(mandate.text.includes('Visual & music'));

    let capturedSuggestions: Record<string, unknown> | null = null;
    await ensureReportFollowupConversationWithDeps({
      orderId: 'ord-pkg-1',
      userId: 'u-1',
      profileId: 'p-1',
      existingLinkedConversationId: null,
      title: 'Parenting Journey',
      introMarkdown: 'Report body',
      wordCount: 500,
      expertUsed: 'vedic_astrologer',
      languageUsed: 'English',
      userQuestionForFollowups: 'Q1: School change in March 2027?\n\nShould we postpone switching schools until June?',
      assistantAnswerExcerpt: 'Report excerpt',
      buildSuggestionsPayload: (followups) => {
        const payload = {
          followups,
          orchestration_meta: {
            customerContext: {
              userQuestions: 'Q1: School change in March 2027? Q2: Music vs coding?',
              customQuestionText: 'Should we postpone switching schools until June?',
              intakeAnswers: { child_age: '7', learning_preference: 'Visual & music' },
            },
          },
        };
        capturedSuggestions = payload;
        return payload;
      },
      deps: {
        generateFollowups: async () => ['What changes in June 2027?'],
        findExistingReportFollowupConversation: async () => null,
        createReportFollowupConversation: async (args: { suggestionsPayload: Record<string, unknown> }) => {
          assert.ok(args.suggestionsPayload);
          return 'conv-1';
        },
      } as unknown as Parameters<typeof ensureReportFollowupConversationWithDeps>[0]['deps'],
    });
    assert.ok(capturedSuggestions);
    const meta = (capturedSuggestions as { orchestration_meta: { customerContext: { intakeAnswers: Record<string, string> } } }).orchestration_meta;
    assert.equal(meta.customerContext.intakeAnswers.learning_preference, 'Visual & music');
  });

  // 17. Snapshot store domain mode unavailable temporal reports honest reason (no silent null)
  await test('loadConsultationMarkdownBundle handles missing domain snapshot gracefully without throwing', async () => {
    const queryChain = {
      eq: () => queryChain,
      order: () => queryChain,
      limit: () => queryChain,
      maybeSingle: async () => ({ data: null, error: null }),
    };
    setSnapshotStoreSupabaseOverrideForTest({
      from: () => ({
        select: () => queryChain,
      }),
    } as never);
    try {
      const res = await loadConsultationMarkdownBundle({
        profileId: 'prof-missing',
        userId: 'user-1',
        freshnessExpectation: { profileUpdatedAt: null, analyticalUpdatedAt: null },
        mode: 'domain',
        domain: 'children',
        targetDateIso: '2026-12-25',
        houseFrame: 'whole_sign',
        includeTemporal: true,
        regenerateTemporalIfMissing: false,
      });
      assert.equal(res, null);
    } finally {
      setSnapshotStoreSupabaseOverrideForTest(null);
    }
  });

  console.log(`\nSummary: ${passed} passed, ${failed} failed\n`);
  if (failed > 0) {
    process.exit(1);
  }
}

void run();
```
<!-- SCRIPT_SOURCE_END path="scripts/verifyInstantClarityCorrective.ts" bytes="38765" -->

### [S2-05] `scripts/verifyInstantClarityPhase1.ts` (`ON_DEMAND`)
**Bytes:** `9,777` | **Lines:** `224` | **SHA-256:** `bcf561a860d3660553269f95804a4b88b8b6d3d6aa697b6bdff9041b6124c39c`

<!-- SCRIPT_SOURCE_START path="scripts/verifyInstantClarityPhase1.ts" anchor="S2-05" tier="ON_DEMAND" sha256="bcf561a860d3660553269f95804a4b88b8b6d3d6aa697b6bdff9041b6124c39c" bytes="9777" lines="224" line_endings="LF" trailing_newline="true" utf8_bom="false" fence="```" -->
```ts
/**
 * Offline verification for Instant Clarity — Phase 1
 * Verifies shared schema validation, real credit-pack currency derivation,
 * funnel event privacy scrubbing, legacy '(0-100)' label scrubbing,
 * migration 047 structural safety, and pilot seed composition.
 *
 * Run: npx tsx scripts/verifyInstantClarityPhase1.ts
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  deriveCurrencyEquivalent,
  EDITORIAL_COLOR_PALETTE,
  enforceMandatoryVerification,
  resolveTopicPalette,
  sanitizeFunnelEventPayload,
  scrubLegacyScoringLabels,
  validateInstantClarityProduct,
  validateTopicInput,
} from '../lib/instantClaritySchema';
import {
  DEFAULT_INSTANT_CLARITY_TOPICS,
  DEFAULT_PILOT_INSTANT_CLARITY_PRODUCTS,
} from '../server/services/instantClarityDefaults';

let passed = 0;

function check(label: string, fn: () => void) {
  fn();
  passed += 1;
  console.log(`PASS [${passed}] ${label}`);
}

check('Migration 047 exists, is additive, enables RLS, and avoids duplicate linked_report_order_id', () => {
  const sqlPath = path.resolve(process.cwd(), 'supabase/migrations/047_instant_clarity.sql');
  assert.ok(fs.existsSync(sqlPath), '047_instant_clarity.sql must exist');
  const sql = fs.readFileSync(sqlPath, 'utf8');
  assert.match(sql, /create table if not exists public\.instant_clarity_topics/i);
  assert.match(sql, /create table if not exists public\.instant_clarity_events/i);
  assert.match(sql, /alter table public\.report_catalog/i);
  assert.match(sql, /alter table public\.report_orders/i);
  assert.match(sql, /idx_report_orders_user_idempotency/i);
  assert.match(sql, /idx_report_orders_lease_scan/i);
  assert.match(sql, /idx_report_orders_batch_id/i);
  assert.match(sql, /alter table public\.instant_clarity_topics enable row level security/i);
  assert.match(sql, /alter table public\.instant_clarity_events enable row level security/i);
  assert.ok(!/drop table/i.test(sql), 'Must contain zero DROP TABLE statements');
  assert.ok(!/linked_report_order_id/i.test(sql), 'Must NOT duplicate conversations.linked_report_id');
});

check('lib/instantClaritySchema.ts has zero node:* imports', () => {
  const src = fs.readFileSync(path.resolve(process.cwd(), 'lib/instantClaritySchema.ts'), 'utf8');
  assert.ok(!/from\s+['"]node:/.test(src), 'Pure TS schema must not import node:*');
});

check('PromptLibraryManager isolates report_ prefix cleanly from Master Modifiers & Master Prompts', () => {
  const src = fs.readFileSync(path.resolve(process.cwd(), 'components/admin/PromptLibraryManager.tsx'), 'utf8');
  assert.match(src, /LOGICAL_REPORT_PROMPTS/);
  assert.match(src, /isReportPrompt/);
  assert.match(src, /setDraftSlug\('report_'\)/);
  assert.ok(src.includes("!p.slug.startsWith('report_')"), 'Must exclude report_ from other master_prompts buckets');
});

check('Currency derivation uses ONLY real credit_packs and returns null when empty/invalid', () => {
  assert.equal(deriveCurrencyEquivalent(5000, [], 'USD'), null);
  assert.equal(deriveCurrencyEquivalent(5000, null, 'USD'), null);
  assert.equal(deriveCurrencyEquivalent(5000, [{ slug: 'bad', credits: 0, prices: { USD: 10 } }], 'USD'), null);
  assert.equal(
    deriveCurrencyEquivalent(5000, [{ slug: 'inactive', credits: 10000, is_active: false, prices: { USD: 12 } }], 'USD'),
    null
  );

  const realPacks = [
    { slug: 'pack_10k', name: 'Observatory Essential', credits: 10000, prices: { USD: 12, INR: 1000 } },
    { slug: 'pack_30k', name: 'Council Deep Practice', credits: 30000, prices: { USD: 32, INR: 2700 } },
  ];
  const usd = deriveCurrencyEquivalent(5000, realPacks, 'USD');
  assert.ok(usd);
  assert.equal(usd.amount, 6);
  assert.equal(usd.sourcePackSlug, 'pack_10k');
  assert.equal(usd.isAssumedRate, false);

  const inr = deriveCurrencyEquivalent(5000, realPacks, 'INR');
  assert.ok(inr);
  assert.equal(inr.amount, 500);
});

check('Funnel event sanitizer strips personal context, birth data, emails, and unknown events', () => {
  assert.equal(sanitizeFunnelEventPayload({ event_name: 'not_allowed' }), null);
  const scrubbed = sanitizeFunnelEventPayload({
    event_name: 'custom_search_intent',
    session_id: 'sess_abc-123',
    topic_slug: 'Marriage',
    product_slug: 'marriage-timing',
    step_name: 'explore',
    intent_tag: 'delayed wedding',
    metadata_json: {
      source: 'instant_clarity',
      count: 3,
      user_question: 'My ex cheated in 2024',
      birth_date: '1991-05-14',
      latitude: 28.61,
      email: 'alice@example.com',
      context_text: 'private narrative',
      note: 'contact bob@test.com on 2025-01-01',
    },
  });
  assert.ok(scrubbed);
  assert.equal(scrubbed.topic_slug, 'marriage');
  assert.equal(scrubbed.intent_tag, 'delayed wedding');
  assert.deepEqual(scrubbed.metadata_json, { source: 'instant_clarity', count: 3 });

  const emailTag = sanitizeFunnelEventPayload({
    event_name: 'custom_search_intent',
    intent_tag: 'help me alice@example.com',
  });
  assert.equal(emailTag?.intent_tag, null);
});

check('Legacy (0-100) scoring labels are scrubbed cleanly without breaking punctuation', () => {
  assert.equal(
    scrubLegacyScoringLabels('Career, luck, and financial growth after marriage (0-100 index)?'),
    'Career, luck, and financial growth after marriage?'
  );
  assert.equal(
    scrubLegacyScoringLabels('Synastry: Compatibility & separation risk audit (0-100)?'),
    'Synastry: Compatibility & separation risk audit?'
  );
  assert.equal(
    scrubLegacyScoringLabels('Couple compatibility and risk score'),
    'Couple compatibility & key risk factors'
  );
});

check('Mandatory verification stays locked ON for active paid products', () => {
  const locked = enforceMandatoryVerification(true, 5000, {
    enabled: false,
    autoCorrectEnabled: false,
    requireDeliverableCoverage: false,
  });
  assert.equal(locked.enabled, true);
  assert.equal(locked.autoCorrectEnabled, true);
  assert.equal(locked.requireDeliverableCoverage, true);
  assert.equal(locked.blockCompositeScores, true);
  assert.equal(locked.blockFabricatedProbabilities, true);
});

check('Topic validation enforces valid hex overrides and bounded max_visible_questions', () => {
  const bad = validateTopicInput({ name: 'Marriage', accent_hex: 'pink' });
  assert.equal(bad.ok, false);
  const ok = validateTopicInput({
    name: 'Marriage',
    color_token: 'dusty_rose',
    accent_hex: '#9C5C68',
    max_visible_questions: 99,
  });
  assert.equal(ok.ok, true);
  assert.equal(ok.value?.max_visible_questions, 50);
  const pal = resolveTopicPalette(ok.value!);
  assert.equal(pal.accentHex, EDITORIAL_COLOR_PALETTE.dusty_rose.accentHex);
});

check('Pilot seed has exact 8 topics: Birth Chart first, Marriage default, Marriage != Married Life', () => {
  assert.equal(DEFAULT_INSTANT_CLARITY_TOPICS.length, 8);
  assert.equal(DEFAULT_INSTANT_CLARITY_TOPICS[0].slug, 'birth-chart');
  assert.equal(DEFAULT_INSTANT_CLARITY_TOPICS[0].sort_order, 1);
  const slugs = DEFAULT_INSTANT_CLARITY_TOPICS.map((t) => t.slug);
  assert.deepEqual(slugs, [
    'birth-chart',
    'marriage',
    'love',
    'career',
    'wealth',
    'married-life',
    'children',
    'life-phases',
  ]);
  const defaults = DEFAULT_INSTANT_CLARITY_TOPICS.filter((t) => t.is_default);
  assert.equal(defaults.length, 1);
  assert.equal(defaults[0].slug, 'marriage');
  assert.equal(defaults[0].default_product_slug, 'marriage-timing');
  assert.ok(slugs.includes('marriage') && slugs.includes('married-life'));
});

check('Pilot products validate cleanly, cover 12 items, include synastry, and have zero prohibited scores', () => {
  assert.equal(DEFAULT_PILOT_INSTANT_CLARITY_PRODUCTS.length, 12);
  const synastryCount = DEFAULT_PILOT_INSTANT_CLARITY_PRODUCTS.filter((p) => p.requires_synastry).length;
  assert.ok(synastryCount >= 1, 'Pilot catalog must include at least one dual-chart synastry item');

  const topicSlugs = new Set(DEFAULT_INSTANT_CLARITY_TOPICS.map((t) => t.slug));
  const productSlugs = new Set<string>();

  for (const product of DEFAULT_PILOT_INSTANT_CLARITY_PRODUCTS) {
    assert.ok(!productSlugs.has(product.slug), `Duplicate product slug: ${product.slug}`);
    productSlugs.add(product.slug);
    assert.ok(product.topic_slug && topicSlugs.has(product.topic_slug), `Invalid topic_slug for ${product.slug}`);
    const res = validateInstantClarityProduct(product);
    assert.equal(res.ok, true, `Validation failed for ${product.slug}: ${res.errors.join(', ')}`);
    assert.ok(product.deliverables_json.length >= 3, `${product.slug} should have >=3 deliverables`);
    assert.ok(product.methodology_markdown.length >= 80, `${product.slug} needs editorial methodology copy`);
    assert.equal(product.verification_config_json.autoCorrectEnabled, true);
    assert.equal(product.verification_config_json.enabled, true);

    const combinedText = [
      product.name,
      product.short_description,
      product.long_description || '',
      product.customer_question,
      product.about_markdown,
      product.methodology_markdown,
      ...product.alt_questions_json,
    ].join(' ');
    assert.ok(!/0\s*[-–—]\s*100/i.test(combinedText), `${product.slug} contains prohibited 0-100 score text`);
    assert.ok(!/\b\d{1,3}\s*%\s*(?:chance|probability|likelihood)/i.test(combinedText), `${product.slug} contains prohibited probability %`);
  }

  assert.ok(productSlugs.has('marriage-timing'), 'Default marriage-timing pilot must exist');
  assert.ok(productSlugs.has('current-dasha-analysis'), 'Birth Chart current-dasha-analysis pilot must exist');
  assert.ok(productSlugs.has('career-stagnation'), 'Career stagnation pilot must exist');
});

console.log(`\nALL ${passed} PHASE 1 CHECKS PASSED.`);
```
<!-- SCRIPT_SOURCE_END path="scripts/verifyInstantClarityPhase1.ts" bytes="9777" -->

### [S2-06] `scripts/verifyInstantClarityPhase1Modernization.ts` (`ON_DEMAND`)
**Bytes:** `11,875` | **Lines:** `269` | **SHA-256:** `b52be3e58132bec24bcff063ec6e37174a1cf2f7a9d6c5b1ebade219090d79c7`

<!-- SCRIPT_SOURCE_START path="scripts/verifyInstantClarityPhase1Modernization.ts" anchor="S2-06" tier="ON_DEMAND" sha256="b52be3e58132bec24bcff063ec6e37174a1cf2f7a9d6c5b1ebade219090d79c7" bytes="11875" lines="269" line_endings="LF" trailing_newline="true" utf8_bom="false" fence="```" -->
```ts
/**
 * Offline unit verification for Phase 1 of Vedic Instant Clarity Modernization.
 * Verifies:
 *  - sanitizeConsultationCiConfig preserves legacy + all 7 new Vedic fields & sanitizes invalid inputs
 *  - sanitizeInstantClarityGlobalSettings applies defaults and clamps bounds
 *  - resolveEffectiveInstantClarityConfig provenance ('locked_inherited' | 'global' | 'override'),
 *    specialistModifiers fallback from legacy pinnedModifiers, distinct maxOutputTokens vs
 *    targetReportLengthWords, and legacyModelId fallback
 *  - extractInstantClarityProductFields round-trip compatibility for legacy v1 and new Vedic payloads
 *  - Zero node:* imports in lib/instantClaritySchema.ts
 *  - Draft migration SQL safety (additive only, Admin-only RLS, idempotent prompt seed)
 *
 * Run: npx tsx scripts/verifyInstantClarityPhase1Modernization.ts
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS,
  defaultCiConfig,
  resolveEffectiveInstantClarityConfig,
  sanitizeConsultationCiConfig,
  sanitizeInstantClarityGlobalSettings,
} from '../lib/instantClaritySchema';
import { extractInstantClarityProductFields } from '../server/routes/adminInstantClarity';

let passed = 0;

function check(label: string, fn: () => void) {
  fn();
  passed += 1;
  console.log(`PASS [${passed}] ${label}`);
}

check('lib/instantClaritySchema.ts remains pure TS with zero node:* imports', () => {
  const src = fs.readFileSync(path.resolve(process.cwd(), 'lib/instantClaritySchema.ts'), 'utf8');
  assert.ok(!/from\s+['"]node:/.test(src), 'Pure TS schema must not import node:*');
});

check('sanitizeConsultationCiConfig preserves all legacy and new Vedic fields and rejects invalid bounds', () => {
  const cleaned = sanitizeConsultationCiConfig({
    sheetMode: 'full',
    domain: 'marriage',
    includeTemporal: true,
    pinnedModifiers: ['aci_general', 'aci_marriage', 'aci_temporal'],
    reportPromptSlugs: ['report_marriage_core'],
    requiredVargas: ['D1', 'D9', 'D7'],
    requiredHouses: [1, 7, 13, 0, 11],
    requiredKpCusps: [7, 2, 11, -1],
    requiredKarakas: ['DK', 'AK'],
    requiresTimingStack: true,
    traditionMode: 'vedic',
    executionStrategy: 'investigation_and_synthesis',
    specialistModifiers: ['aci_marriage', 'aci_navamsa'],
    investigativeInstructions: '  Synthesize promise, delays, and timing together.  ',
    outputFormatSlug: 'editorial_longform',
    generationOverrides: {
      modelId: 'anthropic/claude-sonnet-4',
      temperature: 99, // invalid -> should drop
      reasoningEffort: 'ultra', // invalid -> should drop
      maxOutputTokens: 6400,
      targetReportLengthWords: 2800,
    },
    verificationOverrides: {
      promptSlug: 'ic_verify_strict',
      modelId: 'openai/gpt-4.1-mini',
      temperature: 0.1,
      reasoningEffort: 'low',
      maxOutputTokens: 2000,
      autoCorrectPromptSlug: 'ic_autocorrect_v1',
      autoCorrectModelId: 'anthropic/claude-sonnet-4',
      autoCorrectTemperature: 0.25,
      autoCorrectReasoningEffort: 'none',
      autoCorrectMaxOutputTokens: 5600,
    },
  });

  assert.equal(cleaned.sheetMode, 'full');
  assert.equal(cleaned.domain, 'marriage');
  assert.deepEqual(cleaned.requiredHouses, [1, 7, 11]);
  assert.deepEqual(cleaned.requiredKpCusps, [7, 2, 11]);
  assert.equal(cleaned.traditionMode, 'vedic');
  assert.equal(cleaned.executionStrategy, 'investigation_and_synthesis');
  assert.deepEqual(cleaned.specialistModifiers, ['aci_marriage', 'aci_navamsa']);
  assert.equal(cleaned.investigativeInstructions, 'Synthesize promise, delays, and timing together.');
  assert.equal(cleaned.outputFormatSlug, 'editorial_longform');
  assert.equal(cleaned.generationOverrides?.modelId, 'anthropic/claude-sonnet-4');
  assert.equal(cleaned.generationOverrides?.temperature, 2); // clamped to max valid 2.0
  assert.equal(cleaned.generationOverrides?.reasoningEffort, null); // invalid -> null
  assert.equal(cleaned.generationOverrides?.maxOutputTokens, 6400);
  assert.equal(cleaned.generationOverrides?.targetReportLengthWords, 2800);
  assert.equal(cleaned.verificationOverrides?.promptSlug, 'ic_verify_strict');
  assert.equal(cleaned.verificationOverrides?.autoCorrectTemperature, 0.25);
  assert.equal(cleaned.verificationOverrides?.autoCorrectMaxOutputTokens, 5600);
});

check('sanitizeInstantClarityGlobalSettings applies defaults and clamps bounds safely', () => {
  const defaults = sanitizeInstantClarityGlobalSettings(null);
  assert.deepEqual(defaults, DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS);

  const clamped = sanitizeInstantClarityGlobalSettings({
    master_prompt_slug: 'custom_aci_master',
    default_temperature: 5,
    default_reasoning_effort: 'invalid_effort',
    default_max_output_tokens: 999999,
    default_target_report_length_words: 10,
    max_verifier_retries: 99,
    max_autocorrect_passes: 0,
    verifier_context_budget_chars: 100,
    verifier_overflow_strategy: 'fail_overflow',
    trace_retention_days: 9999,
  });

  assert.equal(clamped.master_prompt_slug, 'custom_aci_master');
  assert.equal(clamped.default_temperature, 2); // clamped to [0, 2]
  assert.equal(clamped.default_reasoning_effort, DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS.default_reasoning_effort);
  assert.equal(clamped.default_max_output_tokens, 64000);
  assert.equal(clamped.default_target_report_length_words, 200);
  assert.equal(clamped.max_verifier_retries, 4);
  assert.equal(clamped.max_autocorrect_passes, 1);
  assert.equal(clamped.verifier_context_budget_chars, 16000);
  assert.equal(clamped.verifier_overflow_strategy, 'fail_overflow');
  assert.equal(clamped.trace_retention_days, 3650);
});

check('resolveEffectiveInstantClarityConfig returns exact provenance flags and fallback behavior', () => {
  // Legacy product without explicit specialistModifiers or overrides
  const legacyRes = resolveEffectiveInstantClarityConfig(
    DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS,
    {
      sheetMode: 'domain',
      includeTemporal: true,
      pinnedModifiers: ['aci_general', 'aci_temporal', 'aci_career_specialist'],
    },
    { legacyModelId: 'google/gemini-2.5-pro' }
  );

  assert.equal(legacyRes.sources.masterPromptSlug, 'locked_inherited');
  assert.equal(legacyRes.sources.generalModifierSlug, 'locked_inherited');
  assert.equal(legacyRes.sources.comprehensiveModifierSlug, 'locked_inherited');
  assert.equal(legacyRes.sources.temporalModifierSlug, 'locked_inherited');
  assert.equal(legacyRes.sources.generationModelId, 'override');
  assert.equal(legacyRes.sources.generationTemperature, 'global');
  assert.equal(legacyRes.sources.generationMaxOutputTokens, 'global');
  assert.equal(legacyRes.sources.generationTargetReportLengthWords, 'global');
  assert.equal(legacyRes.effective.traditionMode, 'dual');
  assert.equal(legacyRes.effective.executionStrategy, 'unified');
  assert.deepEqual(legacyRes.effective.specialistModifiers, ['aci_career_specialist']);
  assert.equal(legacyRes.effective.generation.modelId, 'google/gemini-2.5-pro');
  assert.equal(legacyRes.effective.generation.maxOutputTokens, 16384);
  assert.equal(legacyRes.effective.generation.targetReportLengthWords, 2200);

  // Explicit Vedic product with includeTemporal=false and distinct overrides
  const vedicRes = resolveEffectiveInstantClarityConfig(
    DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS,
    {
      traditionMode: 'vedic',
      executionStrategy: 'multi_pass',
      sheetMode: 'full',
      includeTemporal: false,
      specialistModifiers: ['aci_marriage'],
      outputFormatSlug: 'structured_brief',
      generationOverrides: {
        temperature: 0.25,
        reasoningEffort: 'medium',
        maxOutputTokens: 8192,
        targetReportLengthWords: 3200,
      },
      verificationOverrides: {
        temperature: 0.05,
        autoCorrectMaxOutputTokens: 7000,
      },
    }
  );

  assert.equal(vedicRes.effective.temporalModifierSlug, null);
  assert.equal(vedicRes.sources.temporalModifierSlug, 'global');
  assert.equal(vedicRes.sources.sheetMode, 'override');
  assert.equal(vedicRes.sources.includeTemporal, 'override');
  assert.equal(vedicRes.sources.outputFormatSlug, 'override');
  assert.equal(vedicRes.sources.generationTemperature, 'override');
  assert.equal(vedicRes.sources.generationReasoningEffort, 'override');
  assert.equal(vedicRes.sources.generationMaxOutputTokens, 'override');
  assert.equal(vedicRes.sources.generationTargetReportLengthWords, 'override');
  assert.equal(vedicRes.sources.verificationTemperature, 'override');
  assert.equal(vedicRes.sources.autoCorrectMaxOutputTokens, 'override');
  assert.equal(vedicRes.sources.verificationModelId, 'global');
  assert.equal(vedicRes.effective.generation.maxOutputTokens, 8192);
  assert.equal(vedicRes.effective.generation.targetReportLengthWords, 3200);
});

check('Old v1 and new Vedic ci_config_json round-trip cleanly through extractInstantClarityProductFields', () => {
  // Old v1 payload (no new optional Vedic fields)
  const oldRes = extractInstantClarityProductFields(
    {
      ci_config_json: {
        sheetMode: 'domain',
        domain: 'career',
        includeTemporal: true,
        pinnedModifiers: ['aci_general'],
        reportPromptSlugs: ['report_career'],
        requiredVargas: ['D1', 'D10'],
        requiredHouses: [10],
        requiredKpCusps: [10],
        requiredKarakas: ['AmK'],
        requiresTimingStack: true,
      },
    },
    { effectiveIsActive: true, effectivePriceCredits: 2500 }
  );
  assert.equal(oldRes.ok, true);
  if (oldRes.ok) {
    const ci = oldRes.fields.ci_config_json as Record<string, unknown>;
    assert.equal(ci.domain, 'career');
    assert.equal(ci.traditionMode, undefined);
    assert.equal(ci.executionStrategy, undefined);
  }

  // New Vedic payload
  const newCi = defaultCiConfig({
    sheetMode: 'full',
    traditionMode: 'vedic',
    executionStrategy: 'investigation_and_synthesis',
    specialistModifiers: ['aci_marriage'],
    investigativeInstructions: 'Keep analysis integrated.',
    outputFormatSlug: 'journal_essay',
    generationOverrides: {
      temperature: 0.35,
      reasoningEffort: 'low',
      maxOutputTokens: 6000,
      targetReportLengthWords: 2500,
    },
    verificationOverrides: {
      promptSlug: 'ic_verifier_v2',
      autoCorrectPromptSlug: 'ic_autocorrect_v2',
    },
  });
  const newRes = extractInstantClarityProductFields(
    { ci_config_json: newCi },
    { effectiveIsActive: true, effectivePriceCredits: 5000 }
  );
  assert.equal(newRes.ok, true);
  if (newRes.ok) {
    assert.deepEqual(newRes.fields.ci_config_json, newCi);
  }
});

check('Draft migration draft_048 is additive, uses Admin-only RLS, and seeds aci_comprehensive_consultation idempotently', () => {
  const sqlPath = path.resolve(
    process.cwd(),
    'supabase/migrations/drafts/draft_048_instant_clarity_modernization.sql'
  );
  assert.ok(fs.existsSync(sqlPath), 'draft_048_instant_clarity_modernization.sql must exist');
  const sql = fs.readFileSync(sqlPath, 'utf8');
  assert.match(sql, /DRAFT MIGRATION/i);
  assert.match(sql, /profile_snapshot_json\s+jsonb/i);
  assert.match(sql, /partner_profile_snapshot_json\s+jsonb/i);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS public\.report_order_traces/i);
  assert.match(sql, /expires_at\s+timestamptz/i);
  assert.match(sql, /ALTER TABLE public\.report_order_traces ENABLE ROW LEVEL SECURITY/i);
  assert.match(sql, /u\.is_admin\s*=\s*true/i);
  assert.ok(!/FOR SELECT USING \(true\)/i.test(sql), 'Must have zero public SELECT policy');
  assert.ok(!/DROP TABLE/i.test(sql), 'Must contain zero DROP TABLE statements');
  assert.match(sql, /'aci_comprehensive_consultation'/);
  assert.match(sql, /ON CONFLICT \(slug\) DO NOTHING/i);
});

console.log(`\nALL ${passed} PHASE 1 MODERNIZATION CHECKS PASSED.`);
```
<!-- SCRIPT_SOURCE_END path="scripts/verifyInstantClarityPhase1Modernization.ts" bytes="11875" -->

### [S2-07] `scripts/verifyInstantClarityPhase2.ts` (`ON_DEMAND`)
**Bytes:** `40,424` | **Lines:** `1,010` | **SHA-256:** `238258ae245bcbd1b5d1503296b144b31e47789a2526104b2688c106ab4fab66`

<!-- SCRIPT_SOURCE_START path="scripts/verifyInstantClarityPhase2.ts" anchor="S2-07" tier="ON_DEMAND" sha256="238258ae245bcbd1b5d1503296b144b31e47789a2526104b2688c106ab4fab66" bytes="40424" lines="1010" line_endings="LF" trailing_newline="true" utf8_bom="false" fence="```" -->
```ts
/**
 * Offline verification suite for Instant Clarity — Phase 2
 *
 * Tests all 3 commercial launch blocker fixes + mandatory Verification/AutoCorrect
 * + decoupled PDF + persistent Turn 2+ Report-to-Chat context:
 *  (a) Duplicate idempotency_key returns HTTP 200 existing order without double-charging
 *  (b) Atomic 2-order batch checkout + independent terminal failure refund (zero double-refund)
 *  (c) Custom consultation without accepted scope returns 409 CUSTOM_SCOPE_NOT_ACCEPTED (0 charges)
 *  (d) Durable DB lease claim & expired lease recovery (re-queue vs exhausted terminal refund)
 *  (e) Mandatory Verifier/AutoCorrect catches (0-100 score), 85% probability, Rahu/Ketu 0, missing deliverable
 *  (f) Decoupled web-first completion succeeds (status=completed, capsule populated) even when PDF fails (pdf_status=failed) + token/cost capture
 *  (g) Persistent multi-turn Report-to-Chat loader uses conversations.linked_report_id, enforces ownership, omits step_outputs_json, injects PRIOR INSTANT CLARITY ANALYSIS CONTEXT
 *
 * Run: npx tsx scripts/verifyInstantClarityPhase2.ts
 * ZERO live paid API calls, ZERO live Supabase writes.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  placeBatchOrdersWithDeps,
  placeSingleOrderWithDeps,
  type CheckoutCatalogRow,
  type CheckoutOrderRecord,
  type CheckoutPersistenceAdapter,
  type CheckoutProfileRow,
} from '../server/services/instantClarityCheckout';
import {
  createInMemoryToolkitRepository,
} from '../server/services/analyticalToolkit';
import type { SavedProfileBridgeInput } from '../server/services/chartIntelligence/profileBridge';
import {
  claimReportOrderLeaseWithDeps,
  processReportOrderWithDeps,
  recoverStaleReportOrdersWithDeps,
  type ReportCatalogRecord,
  type ReportOrderRecord,
  type ReportProfileRecord,
  type ReportWorkerPersistenceAdapter,
} from '../server/workers/reportWorker';
import {
  verifyAndAutoCorrectConsultation,
} from '../server/services/instantClarityVerification';
import {
  loadLinkedReportContextForTurn,
  type LinkedReportLookupAdapter,
} from '../server/routes/chat';
import {
  formatPriorInstantClarityContextBlock,
} from '../server/services/geminiOrchestrator';
import type { ConsultationDeliverable } from '../lib/instantClaritySchema';

let passed = 0;

async function test(label: string, fn: () => void | Promise<void>) {
  await fn();
  passed += 1;
  console.log(`PASS [${passed}] ${label}`);
}

function loadChris4Fixture(): {
  profile: ReportProfileRecord;
  legacyProfile: SavedProfileBridgeInput;
} {
  const raw = JSON.parse(
    fs.readFileSync(
      path.resolve(process.cwd(), 'scripts/fixtures/charts/chris-4-birth-chart_8e64429a.json'),
      'utf8'
    )
  ) as Record<string, unknown>;
  const input = (raw.input ?? raw) as Record<string, unknown>;
  const vedic = (raw.vedic_calculate ?? raw.vedic ?? raw.chart_data ?? raw) as Record<string, unknown>;
  const planets = Array.isArray(vedic.planets) ? vedic.planets : [];
  const houses = Array.isArray(vedic.houses) ? vedic.houses : [];

  const chartJson = {
    meta: { astrologyProvider: 'freeastroapi', nodeConvention: 'mean' },
    planets,
    houses,
    ascendant: vedic.ascendant ?? planets.find((p: Record<string, unknown>) => p.name === 'Ascendant'),
    vargas: vedic.vargas,
    ashtakavarga: vedic.ashtakavarga,
    yogas: vedic.yogas,
    vimshottariDasha: vedic.vimshottari_dasha ?? vedic.dashas,
  };

  const legacyProfile: SavedProfileBridgeInput = {
    id: 'prof_chris4_ic_p2',
    name: 'Chris 4',
    short_name: 'Chris4',
    is_default: true,
    birth_date: String(input.birth_date || '1986-04-15'),
    birth_time: String(input.birth_time || '14:30:00'),
    birth_city: String(input.city || 'London'),
    birth_state: null,
    birth_country: String(input.country || 'United Kingdom'),
    latitude: Number(input.latitude ?? 51.5074),
    longitude: Number(input.longitude ?? -0.1278),
    timezone_offset: Number(input.timezone_offset ?? 1),
    is_activated: true,
    updated_at: '2026-12-05T00:00:00.000Z',
    chart_json: chartJson as unknown as SavedProfileBridgeInput['chart_json'],
  };

  const profile: ReportProfileRecord = {
    id: legacyProfile.id,
    user_id: 'user_ic_p2',
    name: legacyProfile.name,
    short_name: legacyProfile.short_name,
    is_default: true,
    birth_date: legacyProfile.birth_date,
    birth_time: legacyProfile.birth_time,
    birth_city: legacyProfile.birth_city,
    birth_state: legacyProfile.birth_state,
    birth_country: legacyProfile.birth_country,
    latitude: legacyProfile.latitude,
    longitude: legacyProfile.longitude,
    timezone_offset: legacyProfile.timezone_offset,
    is_activated: true,
    updated_at: legacyProfile.updated_at,
    chart_json: chartJson as Record<string, unknown>,
  };

  return { profile, legacyProfile };
}

function createInMemoryCheckoutHarness() {
  const orders: CheckoutOrderRecord[] = [];
  const deductCalls: Array<{ userId: string; amount: number; referenceId: string }> = [];
  const refundCalls: Array<{ userId: string; amount: number; referenceId: string }> = [];
  const enqueued: string[] = [];
  const events: Array<{ productSlug?: string | null; metadata?: Record<string, unknown> }> = [];
  let seq = 0;

  const catalog: Record<string, CheckoutCatalogRow> = {
    cat_marriage: {
      id: 'cat_marriage',
      slug: 'marriage-timing',
      name: 'Marriage Timing Deep Analysis',
      category: 'Marriage',
      price_credits: 5000,
      is_active: true,
      topic_slug: 'marriage',
      requires_synastry: false,
      intake_schema_json: [
        { id: 'relationship_status', label: 'Current relationship status', type: 'text', required: true },
      ],
    },
    cat_synastry: {
      id: 'cat_synastry',
      slug: 'synastry-compatibility',
      name: 'Dual-Chart Synastry Audit',
      category: 'Marriage',
      price_credits: 7500,
      is_active: true,
      topic_slug: 'married-life',
      requires_synastry: true,
      intake_schema_json: [],
    },
    cat_custom: {
      id: 'cat_custom',
      slug: 'custom-question',
      name: 'Custom Consultation',
      category: 'Custom',
      price_credits: 0,
      is_active: true,
      is_custom_order_template: true,
      intake_schema_json: [],
    },
  };

  const profiles: Record<string, CheckoutProfileRow> = {
    prof_a: {
      id: 'prof_a',
      user_id: 'user_1',
      name: 'Aarav',
      is_activated: true,
      birth_date: '1991-05-14',
      birth_time: '08:30',
      birth_city: 'Jaipur',
      birth_country: 'India',
    },
    prof_b: {
      id: 'prof_b',
      user_id: 'user_1',
      name: 'Meera',
      is_activated: false,
      birth_date: '1993-09-22',
      birth_time: '16:10',
      birth_city: 'Pune',
      birth_country: 'India',
    },
    prof_other: {
      id: 'prof_other',
      user_id: 'user_stranger',
      name: 'Stranger',
      is_activated: true,
      birth_date: '1990-01-01',
      birth_time: '10:00',
      birth_city: 'Delhi',
      birth_country: 'India',
    },
  };

  const compiledProfiles: string[] = [];

  const deps: CheckoutPersistenceAdapter = {
    isLlmConfigured: async () => true,
    isAstrologyApiConfigured: () => true,
    findOrdersByIdempotencyKeys: async (userId, keys) =>
      orders.filter((o) => o.user_id === userId && o.idempotency_key && keys.includes(o.idempotency_key)),
    getCatalogItem: async (id) => catalog[id] ?? null,
    getCustomTemplateCatalogItem: async () => catalog.cat_custom,
    getProfileById: async (id) => (profiles[id] ? { ...profiles[id] } : null),
    compileAndActivateProfile: async (p) => {
      compiledProfiles.push(p.id);
      profiles[p.id].is_activated = true;
    },
    deductCredits: async ({ userId, amount, referenceId }) => {
      deductCalls.push({ userId, amount, referenceId });
      return { ok: true };
    },
    refundCredits: async ({ userId, amount, referenceId }) => {
      refundCalls.push({ userId, amount, referenceId });
    },
    insertOrder: async (payload) => {
      seq += 1;
      const rec: CheckoutOrderRecord = {
        id: `ord_${seq}`,
        user_id: String(payload.user_id),
        profile_id: String(payload.profile_id),
        partner_profile_id: (payload.partner_profile_id as string | null) ?? null,
        report_catalog_id: String(payload.report_catalog_id),
        astrology_mode: (payload.astrology_mode as string | null) ?? 'vedic',
        user_questions: (payload.user_questions as string | null) ?? null,
        intake_answers_json: (payload.intake_answers_json as Record<string, unknown> | null) ?? null,
        custom_question_text: (payload.custom_question_text as string | null) ?? null,
        custom_scope_accepted_at: (payload.custom_scope_accepted_at as string | null) ?? null,
        idempotency_key: (payload.idempotency_key as string | null) ?? null,
        batch_id: (payload.batch_id as string | null) ?? null,
        credits_charged: Number(payload.credits_charged || 0),
        status: String(payload.status || 'queued'),
        pdf_status: String(payload.pdf_status || 'pending'),
        created_at: new Date().toISOString(),
      };
      orders.push(rec);
      return { data: rec };
    },
    deleteOrdersByIds: async (ids) => {
      for (const id of ids) {
        const idx = orders.findIndex((o) => o.id === id);
        if (idx >= 0) orders.splice(idx, 1);
      }
    },
    recordFunnelEvent: async ({ productSlug, metadata }) => {
      events.push({ productSlug, metadata });
    },
    enqueueOrder: (orderId) => {
      enqueued.push(orderId);
    },
  };

  return { orders, deductCalls, refundCalls, enqueued, events, compiledProfiles, deps };
}

function createInMemoryWorkerStore(initialOrders: ReportOrderRecord[]) {
  const store = new Map<string, Record<string, unknown>>();
  for (const o of initialOrders) {
    store.set(o.id, { ...o });
  }
  const refunds: Array<{ orderId: string; userId: string; amount: number }> = [];
  const heartbeats: string[] = [];

  const getRow = (id: string) => store.get(id) ?? null;

  const methods: Pick<
    ReportWorkerPersistenceAdapter,
    | 'getOrder'
    | 'updateOrder'
    | 'refundCredits'
    | 'tryMarkRefunded'
    | 'claimOrderLease'
    | 'heartbeatOrderLease'
    | 'listExpiredLeaseOrders'
    | 'requeueOrder'
  > = {
    getOrder: async (id) => {
      const r = getRow(id);
      return r ? ({ ...r } as unknown as ReportOrderRecord) : null;
    },
    updateOrder: async (id, fields) => {
      const r = getRow(id);
      if (!r) return;
      Object.assign(r, fields);
    },
    refundCredits: async ({ userId, amount, orderId }) => {
      refunds.push({ orderId, userId, amount });
    },
    tryMarkRefunded: async (orderId, reason, refundedAtIso) => {
      const r = getRow(orderId);
      if (!r || r.refunded_at) return false;
      r.status = 'failed';
      r.progress_step = 'Failed — credits refunded automatically';
      r.error_message = reason;
      r.refunded_at = refundedAtIso;
      r.lease_owner = null;
      r.lease_expires_at = null;
      return true;
    },
    claimOrderLease: async (orderId, workerId, leaseSeconds) => {
      const r = getRow(orderId);
      if (!r) return null;
      const nowMs = Date.now();
      const nowIso = new Date(nowMs).toISOString();
      const expiresMs = r.lease_expires_at ? Date.parse(String(r.lease_expires_at)) : NaN;
      const isExpired = !Number.isFinite(expiresMs) || expiresMs < nowMs;
      const attempts = Number(r.attempt_count || 0);
      const maxAttempts = Math.max(1, Number(r.max_attempts || 3));
      const canClaim =
        (r.status === 'queued' && (isExpired || !r.lease_owner)) ||
        (r.status === 'processing' && isExpired);
      if (!canClaim || attempts >= maxAttempts) return null;
      r.status = 'processing';
      r.lease_owner = workerId;
      r.lease_expires_at = new Date(nowMs + leaseSeconds * 1000).toISOString();
      r.last_heartbeat_at = nowIso;
      r.attempt_count = attempts + 1;
      return { ...r } as unknown as ReportOrderRecord;
    },
    heartbeatOrderLease: async (orderId, workerId, leaseSeconds) => {
      const r = getRow(orderId);
      if (!r || r.lease_owner !== workerId) return false;
      const nowMs = Date.now();
      r.last_heartbeat_at = new Date(nowMs).toISOString();
      r.lease_expires_at = new Date(nowMs + leaseSeconds * 1000).toISOString();
      heartbeats.push(orderId);
      return true;
    },
    listExpiredLeaseOrders: async (nowIso, limit = 25) => {
      const nowMs = Date.parse(nowIso);
      const out: ReportOrderRecord[] = [];
      for (const r of store.values()) {
        if (r.status !== 'processing' && r.status !== 'queued') continue;
        if (!r.lease_expires_at) continue;
        if (Date.parse(String(r.lease_expires_at)) < nowMs) {
          out.push({ ...r } as unknown as ReportOrderRecord);
        }
        if (out.length >= limit) break;
      }
      return out;
    },
    requeueOrder: async (orderId, nextStep) => {
      const r = getRow(orderId);
      if (!r || (r.status !== 'processing' && r.status !== 'queued')) return false;
      r.status = 'queued';
      r.lease_owner = null;
      r.lease_expires_at = null;
      r.progress_step = nextStep;
      return true;
    },
  };

  return { store, refunds, heartbeats, methods };
}

async function main() {
  // Purity check: zero node:* imports in instantClarityVerification.ts
  await test('instantClarityVerification.ts has zero node:* imports (Worker-pure)', () => {
    const src = fs.readFileSync(
      path.resolve(process.cwd(), 'server/services/instantClarityVerification.ts'),
      'utf8'
    );
    assert.ok(!/from\s+['"]node:/.test(src), 'Verification engine must not import node:*');
  });

  // Case (a): Duplicate idempotency_key returns HTTP 200 without double-charging
  await test('(a) Duplicate idempotency_key replays HTTP 200 existing order without double-charging', async () => {
    const h = createInMemoryCheckoutHarness();
    const actor = { id: 'user_1', creditsBalance: 50000, defaultAstrologyMode: 'vedic' };

    const first = await placeSingleOrderWithDeps(
      {
        actor,
        idempotencyKey: 'idem_single_001',
        appOrigin: 'https://app.cosmiccouncil.pro',
        item: {
          reportCatalogId: 'cat_marriage',
          profileId: 'prof_a',
          intakeAnswers: { relationship_status: 'Single' },
          userQuestions: 'When is a favorable commitment window?',
        },
      },
      h.deps
    );
    assert.equal(first.ok, true);
    assert.equal(first.httpStatus, 201);
    assert.equal(first.idempotentReplay, false);
    assert.equal(h.deductCalls.length, 1);
    assert.equal(h.deductCalls[0].amount, 5000);
    assert.equal(h.enqueued.length, 1);
    assert.equal(h.events.length, 1);
    assert.ok(!('user_questions' in (h.events[0].metadata || {})), 'Funnel event must stay privacy-safe');

    const replay = await placeSingleOrderWithDeps(
      {
        actor,
        idempotencyKey: 'idem_single_001',
        appOrigin: 'https://app.cosmiccouncil.pro',
        item: {
          reportCatalogId: 'cat_marriage',
          profileId: 'prof_a',
          intakeAnswers: { relationship_status: 'Single' },
        },
      },
      h.deps
    );
    assert.equal(replay.ok, true);
    assert.equal(replay.httpStatus, 200);
    assert.equal(replay.idempotentReplay, true);
    assert.equal(replay.orders?.[0].id, first.orders?.[0].id);
    assert.equal(h.deductCalls.length, 1, 'Duplicate idempotency_key must NEVER deduct credits twice');
    assert.equal(h.enqueued.length, 1, 'Replay must not re-enqueue duplicate generation job');
  });

  // Case (b): Atomic batch of 2 (with synastry activation + ownership) + independent failure refund
  await test('(b) Batch of 2 charges atomically once; terminal failure of order 2 refunds ONLY order 2 (no double-refund)', async () => {
    const h = createInMemoryCheckoutHarness();
    const actor = { id: 'user_1', creditsBalance: 50000, defaultAstrologyMode: 'vedic' };

    // Missing required intake answer rejected cleanly before charging
    const badIntake = await placeSingleOrderWithDeps(
      {
        actor,
        appOrigin: 'https://app.cosmiccouncil.pro',
        item: {
          reportCatalogId: 'cat_marriage',
          profileId: 'prof_a',
          intakeAnswers: {},
        },
      },
      h.deps
    );
    assert.equal(badIntake.ok, false);
    assert.equal(badIntake.httpStatus, 400);
    assert.equal(badIntake.code, 'INVALID_INTAKE_ANSWERS');
    assert.equal(h.deductCalls.length, 0);

    // Synastry with another user's profile rejected (403)
    const badSynastry = await placeSingleOrderWithDeps(
      {
        actor,
        appOrigin: 'https://app.cosmiccouncil.pro',
        item: {
          reportCatalogId: 'cat_synastry',
          profileId: 'prof_a',
          partnerProfileId: 'prof_other',
        },
      },
      h.deps
    );
    assert.equal(badSynastry.ok, false);
    assert.equal(badSynastry.httpStatus, 403);
    assert.equal(badSynastry.code, 'PROFILE_FORBIDDEN');
    assert.equal(h.deductCalls.length, 0);

    // Valid batch of 2 (ignores client-supplied price!)
    const batchRes = await placeBatchOrdersWithDeps(
      {
        actor,
        idempotencyKey: 'idem_batch_001',
        appOrigin: 'https://app.cosmiccouncil.pro',
        items: [
          {
            reportCatalogId: 'cat_marriage',
            profileId: 'prof_a',
            intakeAnswers: { relationship_status: 'Dating' },
            agreedPriceCredits: 1, // ignored server-side!
          },
          {
            reportCatalogId: 'cat_synastry',
            profileId: 'prof_a',
            partnerProfileId: 'prof_b',
            agreedPriceCredits: 1, // ignored server-side!
          },
        ],
      },
      h.deps
    );
    assert.equal(batchRes.ok, true);
    assert.equal(batchRes.httpStatus, 201);
    assert.ok(batchRes.batchId, 'Batch orders must share batch_id');
    assert.equal(batchRes.orders?.length, 2);
    assert.equal(batchRes.orders?.[0].batch_id, batchRes.batchId);
    assert.equal(batchRes.orders?.[1].batch_id, batchRes.batchId);
    assert.equal(h.deductCalls.length, 1, 'Batch checkout must charge atomically ONCE');
    assert.equal(h.deductCalls[0].amount, 12500, 'Server must charge sum of catalog prices (5000 + 7500)');
    assert.deepEqual(h.compiledProfiles, ['prof_b'], 'Unactivated partner profile must be compiled before charging');
    assert.equal(h.enqueued.length, 2);

    // Replay batch returns HTTP 200 without charging
    const batchReplay = await placeBatchOrdersWithDeps(
      {
        actor,
        idempotencyKey: 'idem_batch_001',
        appOrigin: 'https://app.cosmiccouncil.pro',
        items: [
          { reportCatalogId: 'cat_marriage', profileId: 'prof_a', intakeAnswers: { relationship_status: 'Dating' } },
          { reportCatalogId: 'cat_synastry', profileId: 'prof_a', partnerProfileId: 'prof_b' },
        ],
      },
      h.deps
    );
    assert.equal(batchReplay.ok, true);
    assert.equal(batchReplay.httpStatus, 200);
    assert.equal(batchReplay.idempotentReplay, true);
    assert.equal(h.deductCalls.length, 1);

    // Independent worker failure on item 2 refunds ONLY item 2; item 1 stays completed
    const { profile, legacyProfile } = loadChris4Fixture();
    const toolkitRepo = createInMemoryToolkitRepository([
      {
        userId: 'user_1',
        profile: { ...legacyProfile, id: 'prof_a' },
        hasExistingSnapshot: false,
        creditsRemainingSnapshot: 50000,
      },
    ]);
    const workerStore = createInMemoryWorkerStore([
      {
        id: batchRes.orders![0].id,
        user_id: 'user_1',
        profile_id: 'prof_a',
        report_catalog_id: 'cat_marriage',
        credits_charged: 5000,
        status: 'queued',
        batch_id: batchRes.batchId,
        attempt_count: 0,
        max_attempts: 3,
      },
      {
        id: batchRes.orders![1].id,
        user_id: 'user_1',
        profile_id: 'prof_a',
        partner_profile_id: 'prof_b',
        report_catalog_id: 'cat_synastry',
        credits_charged: 7500,
        status: 'queued',
        batch_id: batchRes.batchId,
        attempt_count: 0,
        max_attempts: 3,
      },
    ]);

    const makeWorkerDeps = (failLlm: boolean): ReportWorkerPersistenceAdapter => ({
      isLlmConfigured: async () => true,
      ...workerStore.methods,
      getProfile: async (pid) => ({ ...profile, id: pid, user_id: 'user_1' }),
      getCatalogItem: async (cid) => ({
        id: cid,
        name: cid === 'cat_synastry' ? 'Dual-Chart Synastry' : 'Marriage Timing',
        category: 'Marriage',
        price_credits: cid === 'cat_synastry' ? 7500 : 5000,
        is_active: true,
        deliverables_json: [
          { id: 'overview', title: 'Core Dynamics Overview', required_for_verifier: true },
        ],
      }),
      getUser: async () => ({ id: 'user_1', email: 'user@example.com', full_name: 'Aarav', default_language: 'en' }),
      getToolkitRepository: () => toolkitRepo,
      getTransitsText: async () => 'Gochar Snapshot',
      getRuntimeConfig: async () => ({ consultationModel: 'test/mock', reportPassMaxTokens: 2048 }),
      resolveRecipe: async () => null,
      resolvePromptBodies: async () => ({}),
      completeLlmPass: async ({ jsonMode }) => {
        if (failLlm) throw new Error('Simulated OpenRouter failure on item 2');
        if (jsonMode) {
          return JSON.stringify({
            passed: true,
            defectsFound: [],
            reportSummaryCapsule: 'Core Dynamics Overview summary for Marriage Timing chartVersion=v2. '.repeat(6),
          });
        }
        return '## Core Dynamics Overview\n\nGrounded synthesis without fabricated percentages or scores.';
      },
      generateFollowups: async () => ['Explore 7th house timing'],
      buildAndUploadPdf: async () => {},
      scheduleBackgroundTask: () => {},
      createReportFollowupConversation: async () => 'convo_batch_1',
      sendReadyEmail: async () => {},
    });

    const item1Res = await processReportOrderWithDeps(batchRes.orders![0].id, makeWorkerDeps(false));
    assert.equal(item1Res.ok, true);
    assert.equal(workerStore.store.get(batchRes.orders![0].id)?.status, 'completed');

    const item2Res = await processReportOrderWithDeps(batchRes.orders![1].id, makeWorkerDeps(true));
    assert.equal(item2Res.ok, false);
    assert.equal(workerStore.store.get(batchRes.orders![1].id)?.status, 'failed');
    assert.equal(workerStore.store.get(batchRes.orders![0].id)?.status, 'completed', 'Item 1 MUST remain completed');
    assert.equal(workerStore.refunds.length, 1);
    assert.equal(workerStore.refunds[0].orderId, batchRes.orders![1].id);
    assert.equal(workerStore.refunds[0].amount, 7500);

    // Calling failure/recovery again must NOT double-refund item 2
    const retryRes = await processReportOrderWithDeps(batchRes.orders![1].id, makeWorkerDeps(true));
    assert.equal(retryRes.ok, false);
    assert.equal(workerStore.refunds.length, 1, 'refunded_at guard must prevent double-refund');
  });

  // Case (c): Custom order without accepted scope blocked with 409 CUSTOM_SCOPE_NOT_ACCEPTED
  await test('(c) Custom consultation without accepted scope returns 409 CUSTOM_SCOPE_NOT_ACCEPTED and deducts 0 credits', async () => {
    const h = createInMemoryCheckoutHarness();
    const actor = { id: 'user_1', creditsBalance: 50000 };

    const blockedNoCatalog = await placeSingleOrderWithDeps(
      {
        actor,
        appOrigin: 'https://app.cosmiccouncil.pro',
        item: {
          profileId: 'prof_a',
          customQuestionText: 'Should I relocate to Singapore and change industries?',
        },
      },
      h.deps
    );
    assert.equal(blockedNoCatalog.ok, false);
    assert.equal(blockedNoCatalog.httpStatus, 409);
    assert.equal(blockedNoCatalog.code, 'CUSTOM_SCOPE_NOT_ACCEPTED');

    const blockedTemplate = await placeSingleOrderWithDeps(
      {
        actor,
        appOrigin: 'https://app.cosmiccouncil.pro',
        item: {
          reportCatalogId: 'cat_custom',
          profileId: 'prof_a',
          customQuestionText: 'Deep dive on family business transition',
          scopeAccepted: false,
          agreedPriceCredits: 6000,
        },
      },
      h.deps
    );
    assert.equal(blockedTemplate.ok, false);
    assert.equal(blockedTemplate.httpStatus, 409);
    assert.equal(blockedTemplate.code, 'CUSTOM_SCOPE_NOT_ACCEPTED');
    assert.equal(h.deductCalls.length, 0, 'Unaccepted custom order must deduct 0 credits');

    const accepted = await placeSingleOrderWithDeps(
      {
        actor,
        appOrigin: 'https://app.cosmiccouncil.pro',
        item: {
          reportCatalogId: 'cat_custom',
          profileId: 'prof_a',
          customQuestionText: 'Deep dive on family business transition',
          scopeAccepted: true,
          agreedPriceCredits: 6000,
        },
      },
      h.deps
    );
    assert.equal(accepted.ok, true);
    assert.equal(accepted.httpStatus, 201);
    assert.equal(h.deductCalls.length, 1);
    assert.equal(h.deductCalls[0].amount, 6000);
  });

  // Case (d): Durable lease claim + expired lease recovery sweep
  await test('(d) Expired leases are reclaimed/re-queued; exhausted orders are failed and refunded exactly once', async () => {
    const pastIso = new Date(Date.now() - 600_000).toISOString();
    const nowIso = new Date().toISOString();

    const ws = createInMemoryWorkerStore([
      {
        id: 'ord_retryable',
        user_id: 'user_1',
        profile_id: 'prof_a',
        report_catalog_id: 'cat_marriage',
        credits_charged: 5000,
        status: 'processing',
        lease_owner: 'dead-worker-1',
        lease_expires_at: pastIso,
        attempt_count: 1,
        max_attempts: 3,
      },
      {
        id: 'ord_exhausted',
        user_id: 'user_1',
        profile_id: 'prof_a',
        report_catalog_id: 'cat_marriage',
        credits_charged: 5000,
        status: 'processing',
        lease_owner: 'dead-worker-2',
        lease_expires_at: pastIso,
        attempt_count: 3,
        max_attempts: 3,
      },
    ]);

    const dummyDeps = {
      ...ws.methods,
    } as ReportWorkerPersistenceAdapter;

    // Direct lease claim on expired retryable order succeeds
    const claimed = await claimReportOrderLeaseWithDeps('ord_retryable', 'worker-new', 120, ws.methods);
    assert.ok(claimed, 'Expired lease with remaining attempts must be claimable');
    assert.equal(claimed?.lease_owner, 'worker-new');
    assert.equal(claimed?.attempt_count, 2);

    // Second worker cannot steal active fresh lease
    const stolen = await claimReportOrderLeaseWithDeps('ord_retryable', 'worker-intruder', 120, ws.methods);
    assert.equal(stolen, null, 'Active unexpired lease must block concurrent duplicate execution');

    // Expire ord_retryable again and run recovery sweep
    ws.store.get('ord_retryable')!.lease_expires_at = pastIso;
    const requeuedIds: string[] = [];
    const sweep1 = await recoverStaleReportOrdersWithDeps(dummyDeps, {
      nowIso,
      onRequeue: (o) => requeuedIds.push(o.id),
    });
    assert.deepEqual(sweep1.requeued, ['ord_retryable']);
    assert.deepEqual(sweep1.refunded, ['ord_exhausted']);
    assert.deepEqual(requeuedIds, ['ord_retryable']);
    assert.equal(ws.store.get('ord_retryable')?.status, 'queued');
    assert.equal(ws.store.get('ord_exhausted')?.status, 'failed');
    assert.ok(ws.store.get('ord_exhausted')?.refunded_at);
    assert.equal(ws.refunds.length, 1);

    // Second sweep must skip already-finalized/re-queued orders (zero double-refund)
    const sweep2 = await recoverStaleReportOrdersWithDeps(dummyDeps, { nowIso });
    assert.equal(sweep2.refunded.length, 0);
    assert.equal(ws.refunds.length, 1);
  });

  // Case (e): Mandatory Verifier + AutoCorrect catches injected defects & repairs draft
  await test('(e) Mandatory Verifier/AutoCorrect catches (0-100 score), 85% probability, Rahu/Ketu 0, and missing deliverable', async () => {
    const deliverables: ConsultationDeliverable[] = [
      { id: 'timing_windows', title: 'Timing Windows', required_for_verifier: true },
      { id: 'risk_factors', title: 'Key Constraints and Risks', required_for_verifier: true },
      { id: 'remedial_guidance', title: 'Grounded Practical Guidance', required_for_verifier: true },
    ];

    const badDraft = `
# Marriage Outlook

Overall compatibility score (0-100 score) looks strong, with an 85% probability of marriage this year.
Rahu's Shadbala is 0 and Ketu Ashtakavarga is 0 in this chart.

## Timing Windows
Jupiter and Venus period opens constructive relational focus.
`.trim();

    let autocorrectCalled = false;
    let verifyCalls = 0;
    const res = await verifyAndAutoCorrectConsultation({
      draftMarkdown: badDraft,
      groundedEvidenceBrief: 'Grounded CI evidence brief: Saturn/Jupiter constraints separated from Venus support.',
      deliverables,
      reportTitle: 'Marriage Timing Deep Analysis',
      astrologyMode: 'vedic',
      chartVersion: 'v2-test-123',
      priceCredits: 5000,
      isActive: true,
      completeLlm: async ({ purpose }) => {
        if (purpose === 'verify') {
          verifyCalls += 1;
          if (verifyCalls === 1) {
            return {
              text: JSON.stringify({
                passed: false,
                defectsFound: [
                  { code: 'fabricated_probability', severity: 'critical', message: 'Contains 85% probability.' },
                ],
                correctiveInstructions: 'Remove prohibited probability, scalar score, Rahu/Ketu 0s, and add missing sections.',
                reportSummaryCapsule: 'Bad draft capsule mentioning 85% probability should be discarded.',
              }),
              promptTokens: 200,
              completionTokens: 100,
              totalTokens: 300,
              costUsd: 0.002,
            };
          }
          return {
            text: JSON.stringify({
              passed: true,
              defectsFound: [],
              correctiveInstructions: '',
              reportSummaryCapsule:
                'Marriage Timing Deep Analysis summary for chartVersion v2-test-123. Venus and Jupiter periods highlight constructive commitment windows while Saturn places pacing constraints on the seventh house. Rahu and Ketu remain excluded from classical seven-planet Shadbala and Ashtakavarga calculations. Practical guidance emphasizes clear communication, shared expectations, and real-world readiness. Empirical status is not_validated and no event probabilities or composite scores are asserted.',
            }),
            promptTokens: 200,
            completionTokens: 100,
            totalTokens: 300,
            costUsd: 0.002,
          };
        }
        autocorrectCalled = true;
        return {
          text: `
# Marriage Timing Deep Analysis

## Timing Windows
Venus and Jupiter periods highlight constructive commitment windows without claiming predictive percentages.

## Key Constraints and Risks
Saturn places pacing constraints on the seventh house. Rahu and Ketu are excluded from classical seven-planet Shadbala and Ashtakavarga calculations (not applicable).

## Grounded Practical Guidance
Focus on clear communication, shared expectations, and real-world readiness.
`.trim(),
          promptTokens: 400,
          completionTokens: 250,
          totalTokens: 650,
          costUsd: 0.005,
        };
      },
    });

    assert.equal(verifyCalls, 2, 'Phase 3 requires independent LLM re-verification after AutoCorrect');
    assert.equal(autocorrectCalled, true, 'AutoCorrect must trigger automatically when defects are found');
    assert.equal(res.verificationJson.autoCorrected, true);
    assert.equal(res.verificationJson.passed, true);
    assert.equal(res.verificationJson.remainingDefects.length, 0);
    const codes = new Set(res.verificationJson.defectsFound.map((d) => d.code));
    assert.ok(codes.has('composite_score'), 'Must catch (0-100 score)');
    assert.ok(codes.has('fabricated_probability'), 'Must catch 85% probability');
    assert.ok(codes.has('rahu_ketu_isolation'), 'Must catch Rahu/Ketu 0');
    assert.ok(codes.has('missing_deliverable'), 'Must catch missing required deliverable');
    assert.ok(!res.finalMarkdown.includes('85% probability'));
    assert.ok(!res.finalMarkdown.includes('0-100 score'));
    assert.ok(res.reportSummaryCapsule.includes('v2-test-123'), 'Capsule must carry chartVersion');
    assert.ok(!res.reportSummaryCapsule.includes('85% probability'), 'Capsule must not retain defective text');
    assert.equal(res.usage.totalTokens, 1250);
    assert.equal(res.usage.costUsd, 0.009);
  });

  // Case (f): Decoupled PDF failure leaves web edition completed + captures tokens/cost
  await test('(f) Web edition completes (status=completed, capsule populated) even when PDF upload fails (pdf_status=failed)', async () => {
    const { profile, legacyProfile } = loadChris4Fixture();
    const toolkitRepo = createInMemoryToolkitRepository([
      {
        userId: 'user_ic_p2',
        profile: legacyProfile,
        hasExistingSnapshot: false,
        creditsRemainingSnapshot: 50000,
      },
    ]);
    const ws = createInMemoryWorkerStore([
      {
        id: 'ord_pdf_fail',
        user_id: 'user_ic_p2',
        profile_id: profile.id,
        report_catalog_id: 'cat_career',
        credits_charged: 5000,
        status: 'queued',
        attempt_count: 0,
        max_attempts: 3,
      },
    ]);

    const pendingTasks: Array<() => Promise<void>> = [];
    const adapter: ReportWorkerPersistenceAdapter = {
      isLlmConfigured: async () => true,
      ...ws.methods,
      getProfile: async () => profile,
      getCatalogItem: async (): Promise<ReportCatalogRecord> => ({
        id: 'cat_career',
        name: 'Career Direction Audit',
        category: 'Career',
        price_credits: 5000,
        is_active: true,
        prompt_chain_json: [
          { stepNumber: 1, title: 'Pass 1 · Structural Brief', instruction: 'Summarize grounded career drivers.' },
          { stepNumber: 2, title: 'Pass 2 · Final Synthesis', instruction: 'Deliver the final Career Drivers dossier.' },
        ],
        deliverables_json: [
          { id: 'career_drivers', title: 'Career Drivers', required_for_verifier: true },
        ],
      }),
      getUser: async () => ({ id: 'user_ic_p2', email: 'test@example.com', full_name: 'Chris' }),
      getToolkitRepository: () => toolkitRepo,
      getTransitsText: async () => 'Daily Gochar Mock',
      getRuntimeConfig: async () => ({ consultationModel: 'test/mock', reportPassMaxTokens: 2048 }),
      resolveRecipe: async () => null,
      resolvePromptBodies: async () => ({}),
      completeLlmPass: async () => 'unused',
      completeLlmPassWithUsage: async ({ jsonMode }) => {
        if (jsonMode) {
          return {
            text: JSON.stringify({
              passed: true,
              defectsFound: [],
              reportSummaryCapsule:
                'Career Direction Audit grounded summary highlighting tenth house structural drivers, active dasha timeline, and explicit empirical limitations. '.repeat(4),
            }),
            promptTokens: 300,
            completionTokens: 120,
            totalTokens: 420,
            costUsd: 0.003,
          };
        }
        return {
          text: '## Career Drivers\n\nGrounded synthesis discussing tenth house authority, timing windows, and practical steps.',
          promptTokens: 500,
          completionTokens: 200,
          totalTokens: 700,
          costUsd: 0.004,
        };
      },
      generateFollowups: async () => ['Review next career timing window'],
      buildAndUploadPdf: async () => {
        throw new Error('Simulated Supabase Storage 503 during PDF upload');
      },
      scheduleBackgroundTask: (task) => {
        pendingTasks.push(task);
      },
      createReportFollowupConversation: async () => 'convo_pdf_fail',
      sendReadyEmail: async () => {},
    };

    const runRes = await processReportOrderWithDeps('ord_pdf_fail', adapter);
    assert.equal(runRes.ok, true);
    assert.equal(ws.store.get('ord_pdf_fail')?.status, 'completed', 'Web edition must complete BEFORE async PDF');
    assert.equal(ws.store.get('ord_pdf_fail')?.pdf_status, 'pending');
    assert.ok(String(ws.store.get('ord_pdf_fail')?.report_summary_capsule || '').length > 40);
    assert.equal(ws.store.get('ord_pdf_fail')?.generation_cost_usd, 0.011, '2 synthesis passes (0.004*2) + 1 verifier (0.003)');
    const tokenTotals = ws.store.get('ord_pdf_fail')?.generation_tokens_json as {
      totalTokens: number;
      synthesisPasses: number;
      verificationCalls: number;
    };
    assert.equal(tokenTotals.totalTokens, 1820);
    assert.equal(tokenTotals.synthesisPasses, 2);
    assert.equal(tokenTotals.verificationCalls, 1);
    assert.ok(ws.heartbeats.length >= 2, 'Lease heartbeat must renew between passes and verifier');
    assert.equal(ws.refunds.length, 0, 'PDF failure must NEVER refund a completed verified web report');

    // Run deferred PDF task and verify pdf_status transitions to 'failed' without affecting status='completed'
    assert.equal(pendingTasks.length, 1);
    await pendingTasks[0]();
    assert.equal(ws.store.get('ord_pdf_fail')?.pdf_status, 'failed');
    assert.equal(ws.store.get('ord_pdf_fail')?.status, 'completed');
  });

  // Case (g): Persistent Turn 2+ Report-to-Chat context loader & prompt block
  await test('(g) Turn 2+ Report-to-Chat loader reuses linked_report_id, enforces ownership, and injects summary capsule', async () => {
    const adapter: LinkedReportLookupAdapter = {
      getOrderSummary: async (orderId, userId) => {
        if (orderId !== 'ord_linked_1' || userId !== 'user_owner') return null;
        return {
          id: 'ord_linked_1',
          user_id: 'user_owner',
          report_catalog_id: 'cat_marriage',
          astrology_mode: 'vedic',
          partner_profile_id: 'prof_partner',
          report_summary_capsule:
            'Report: Marriage Timing Deep Analysis (Vedic Sidereal)\nChart Version: v2-2026-12-05\nCore Summary: Venus period supports commitment planning while Saturn requires steady pacing.',
          created_at: '2026-12-05T10:00:00.000Z',
          completed_at: '2026-12-05T10:03:00.000Z',
        };
      },
      getCatalogName: async () => 'Marriage Timing Deep Analysis',
    };

    // Wrong user cannot read capsule
    const forbidden = await loadLinkedReportContextForTurn(
      { linkedReportId: 'ord_linked_1', userId: 'user_other' },
      adapter
    );
    assert.equal(forbidden, null);

    // Owner gets grounded summary capsule
    const ctx = await loadLinkedReportContextForTurn(
      { linkedReportId: 'ord_linked_1', userId: 'user_owner' },
      adapter
    );
    assert.ok(ctx);
    assert.equal(ctx?.reportName, 'Marriage Timing Deep Analysis');
    assert.equal(ctx?.chartVersion, 'v2-2026-12-05');
    assert.equal(ctx?.partnerProfileId, 'prof_partner');

    const block = formatPriorInstantClarityContextBlock(ctx!);
    assert.ok(block.includes('PRIOR INSTANT CLARITY ANALYSIS CONTEXT'));
    assert.ok(block.includes('Marriage Timing Deep Analysis'));
    assert.ok(block.includes('v2-2026-12-05'));
    assert.ok(block.includes('Venus period supports commitment planning'));

    // Guard against accidental heavy column loading in chat.ts
    const chatSrc = fs.readFileSync(path.resolve(process.cwd(), 'server/routes/chat.ts'), 'utf8');
    const loaderIdx = chatSrc.indexOf('loadLinkedReportContextForTurn');
    assert.ok(loaderIdx > 0);
    assert.ok(
      !chatSrc.slice(loaderIdx, loaderIdx + 1200).includes("select('*')"),
      'Linked report loader must never use select(*)'
    );
    const callIdx = chatSrc.indexOf("from('report_orders')");
    assert.ok(callIdx > 0);
    const selectSnippet = chatSrc.slice(callIdx, callIdx + 260);
    assert.ok(!selectSnippet.includes('step_outputs_json'), 'Linked report loader must never fetch step_outputs_json');
  });

  console.log(`\nALL ${passed} INSTANT CLARITY PHASE 2 CHECKS PASSED.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
```
<!-- SCRIPT_SOURCE_END path="scripts/verifyInstantClarityPhase2.ts" bytes="40424" -->

### [S2-08] `scripts/verifyInstantClarityPhase2Modernization.ts` (`ON_DEMAND`)
**Bytes:** `19,087` | **Lines:** `482` | **SHA-256:** `5e90b97328ce1375ea60a0e085499e071d55fdc78a6f40ee483279e7b287c8ab`

<!-- SCRIPT_SOURCE_START path="scripts/verifyInstantClarityPhase2Modernization.ts" anchor="S2-08" tier="ON_DEMAND" sha256="5e90b97328ce1375ea60a0e085499e071d55fdc78a6f40ee483279e7b287c8ab" bytes="19087" lines="482" line_endings="LF" trailing_newline="true" utf8_bom="false" fence="```" -->
```ts
/**
 * Offline unit verification for Phase 2 of Vedic Instant Clarity Modernization.
 *
 * Verifies:
 *  1. Pure Web-standard `instantClarityMandate.ts` (zero node:* imports) & structured/text output
 *  2. Vedic run inherits master + general + comprehensive + conditional temporal + specialist
 *     modifiers through shared `buildAdaptiveCiSystemPrompt()` with zero truncation
 *  3. Vedic run with valid Migration 044 sheet executes lightweight provenance only (2 calls, not 9)
 *  4. `includeTemporal: false` omits temporal modifier on Vedic run
 *  5. `temperature`, `maxTokens`, `reasoningEffort`, and separate `targetReportLengthWords`
 *     are forwarded properly for synthesis, verify, and autocorrect passes
 *  6. Western run NEVER receives Vedic prompts or Vedic Migration 044 sheets
 *  7. Dual-chart synastry keeps Chart A and Chart B strictly separated
 *  8. Execution strategies: 'unified' runs 1 primary call; 'multi_pass' runs sequential passes
 *
 * Run: npx tsx scripts/verifyInstantClarityPhase2Modernization.ts
 * ZERO live paid API calls, ZERO live Supabase writes.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createInMemoryToolkitRepository } from '../server/services/analyticalToolkit';
import type { SavedProfileBridgeInput } from '../server/services/chartIntelligence/profileBridge';
import { buildInvestigativeMandate } from '../server/services/instantClarityMandate';
import {
  DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS,
  type InstantClarityGlobalSettings,
} from '../lib/instantClaritySchema';
import {
  processReportOrderWithDeps,
  type ReportCatalogRecord,
  type ReportLlmPassParams,
  type ReportOrderRecord,
  type ReportProfileRecord,
  type ReportWorkerPersistenceAdapter,
} from '../server/workers/reportWorker';
import type { ResolvedMasterPromptRecord } from '../server/services/adaptiveCiConsultation';

let passed = 0;

async function test(label: string, fn: () => void | Promise<void>) {
  await fn();
  passed += 1;
  console.log(`PASS [${passed}] ${label}`);
}

function loadChris4Profile(id = 'prof_chart_a', name = 'Chart A Native'): {
  profile: ReportProfileRecord;
  legacyProfile: SavedProfileBridgeInput;
} {
  const raw = JSON.parse(
    fs.readFileSync(
      path.resolve(process.cwd(), 'scripts/fixtures/charts/chris-4-birth-chart_8e64429a.json'),
      'utf8'
    )
  ) as Record<string, unknown>;
  const input = (raw.input ?? raw) as Record<string, unknown>;
  const vedic = (raw.vedic_calculate ?? raw.vedic ?? raw.chart_data ?? raw) as Record<string, unknown>;
  const planets = Array.isArray(vedic.planets) ? vedic.planets : [];
  const houses = Array.isArray(vedic.houses) ? vedic.houses : [];

  const chartJson = {
    meta: { astrologyProvider: 'freeastroapi', nodeConvention: 'mean' },
    planets,
    houses,
    ascendant: vedic.ascendant ?? planets.find((p: Record<string, unknown>) => p.name === 'Ascendant'),
    vargas: vedic.vargas,
    ashtakavarga: vedic.ashtakavarga,
    yogas: vedic.yogas,
    vimshottariDasha: vedic.vimshottari_dasha ?? vedic.dashas,
  };

  const legacyProfile: SavedProfileBridgeInput = {
    id,
    name,
    short_name: name,
    is_default: true,
    birth_date: String(input.birth_date || '1986-04-15'),
    birth_time: String(input.birth_time || '14:30:00'),
    birth_city: String(input.city || 'London'),
    birth_state: null,
    birth_country: String(input.country || 'United Kingdom'),
    latitude: Number(input.latitude ?? 51.5074),
    longitude: Number(input.longitude ?? -0.1278),
    timezone_offset: Number(input.timezone_offset ?? 1),
    is_activated: true,
    updated_at: '2026-12-05T00:00:00.000Z',
    chart_json: chartJson as unknown as SavedProfileBridgeInput['chart_json'],
  };

  const profile: ReportProfileRecord = {
    id,
    user_id: 'user_p2_mod',
    name,
    short_name: name,
    is_default: true,
    birth_date: legacyProfile.birth_date,
    birth_time: legacyProfile.birth_time,
    birth_city: legacyProfile.birth_city,
    birth_state: legacyProfile.birth_state,
    birth_country: legacyProfile.birth_country,
    latitude: legacyProfile.latitude,
    longitude: legacyProfile.longitude,
    timezone_offset: legacyProfile.timezone_offset,
    is_activated: true,
    updated_at: legacyProfile.updated_at,
    chart_json: chartJson as Record<string, unknown>,
  };

  return { profile, legacyProfile };
}

function mkPromptRecord(slug: string, body: string): ResolvedMasterPromptRecord {
  return {
    status: 'found',
    slug,
    category: slug === 'jyotish_intelligence_ai_master_prompt' ? 'system' : 'master_prompts',
    displayName: `Prompt ${slug}`,
    version: 1,
    updatedAt: '2026-12-22T00:00:00.000Z',
    modelId: null,
    promptBody: body,
    charCount: body.length,
    contentHash: `hash_${slug}`,
    source: 'db',
  };
}

function createHarness(opts: {
  mode: 'vedic' | 'western';
  catalog: ReportCatalogRecord;
  withPartner?: boolean;
  with044Sheet?: boolean;
  globalSettings?: Partial<InstantClarityGlobalSettings>;
}) {
  const chartA = loadChris4Profile('prof_a', 'Aarav Primary');
  const chartB = loadChris4Profile('prof_b', 'Meera Partner');
  const llmCalls: ReportLlmPassParams[] = [];
  const resolvedMasterPromptSlugs: string[] = [];
  let loadSheetCalls = 0;

  const promptFixtures: Record<string, string> = {
    jyotish_intelligence_ai_master_prompt: 'MASTER_PROMPT_BODY_VERBATIM_MARKER',
    aci_general: 'GENERAL_MODIFIER_BODY_VERBATIM_MARKER',
    aci_temporal: 'TEMPORAL_MODIFIER_BODY_VERBATIM_MARKER',
    aci_comprehensive_consultation: 'COMPREHENSIVE_CONSULTATION_BODY_MARKER',
    aci_marriage: 'SPECIALIST_MARRIAGE_CARTRIDGE_MARKER',
    aci_format_editorial: 'OUTPUT_FORMAT_EDITORIAL_MARKER',
  };

  const order: ReportOrderRecord = {
    id: 'ord_p2_mod_1',
    user_id: 'user_p2_mod',
    profile_id: chartA.profile.id,
    partner_profile_id: opts.withPartner ? chartB.profile.id : null,
    report_catalog_id: opts.catalog.id,
    astrology_mode: opts.mode,
    user_questions: 'Will relocating next year help my career?',
    intake_answers_json: {
      relationship_status: 'Single',
      _requested_consultant_slug: 'vedic_astrologer',
    },
    credits_charged: 5000,
    status: 'queued',
  };

  const settings: InstantClarityGlobalSettings = {
    ...DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS,
    default_output_format_slug: 'aci_format_editorial',
    default_temperature: 0.42,
    default_reasoning_effort: 'low',
    default_max_output_tokens: 5500,
    default_target_report_length_words: 2400,
    verification_temperature: 0.12,
    verification_reasoning_effort: 'none',
    verification_max_output_tokens: 2100,
    autocorrect_temperature: 0.28,
    autocorrect_reasoning_effort: 'medium',
    autocorrect_max_output_tokens: 5200,
    ...(opts.globalSettings || {}),
  };

  const deps: ReportWorkerPersistenceAdapter = {
    isLlmConfigured: async () => true,
    getOrder: async () => order,
    getProfile: async (id) =>
      id === chartA.profile.id ? chartA.profile : opts.withPartner && id === chartB.profile.id ? chartB.profile : null,
    getCatalogItem: async () => opts.catalog,
    getUser: async () => ({ id: 'user_p2_mod', email: 'test@example.com', default_language: 'English' }),
    updateOrder: async () => {},
    refundCredits: async () => {},
    getToolkitRepository: (profile) =>
      createInMemoryToolkitRepository([
        {
          userId: 'user_p2_mod',
          profile: profile.id === chartA.profile.id ? chartA.legacyProfile : chartB.legacyProfile,
          hasExistingSnapshot: false,
          creditsRemainingSnapshot: 50000,
        },
      ]),
    loadReportMarkdownSheet: opts.with044Sheet
      ? async ({ profile, mode, domain, includesTemporal }) => {
          loadSheetCalls += 1;
          assert.equal(mode, 'vedic', 'Western must NEVER invoke Vedic 044 sheet loader');
          return {
            mode: 'domain',
            domain,
            markdown: `NATAL_044_${profile.name}::D1/D9::${includesTemporal ? 'WITH_TEMPORAL' : 'NATAL_ONLY'}`,
            natalMarkdown: `NATAL_044_ONLY_${profile.name}`,
            temporalMarkdown: includesTemporal ? `TEMPORAL_044_ONLY_${profile.name}` : null,
            bundleHash: `hash_${profile.id}`,
            bundleVersion: 'ci_v3',
            includesTemporal: Boolean(includesTemporal),
          };
        }
      : undefined,
    getGlobalSettings: async () => settings,
    resolveMasterPrompt: async (slug) => {
      const s = String(slug || '').trim();
      resolvedMasterPromptSlugs.push(s);
      if (s && promptFixtures[s]) {
        return mkPromptRecord(s, promptFixtures[s]);
      }
      return {
        status: 'missing',
        slug: s || null,
        category: null,
        displayName: null,
        version: null,
        updatedAt: null,
        modelId: null,
        promptBody: null,
        charCount: 0,
        contentHash: null,
        source: 'missing',
      };
    },
    getTransitsText: async () => 'GOCHAR_TODAY_MARKER',
    getRuntimeConfig: async () => ({
      consultationModel: 'anthropic/claude-sonnet-4',
      reportPassMaxTokens: 4000,
    }),
    resolveRecipe: async () => null,
    resolvePromptBodies: async () => ({}),
    completeLlmPass: async (params) => {
      llmCalls.push(params);
      if (params.purpose === 'verify') {
        return JSON.stringify({
          passed: true,
          defects: [],
          deliverablesCovered: ['promise', 'timing'],
          deliverablesMissing: [],
        });
      }
      return '# Marriage Analysis\n\n## Promise\nGrounded finding.\n\n## Timing\nWindow guidance.';
    },
    generateFollowups: async () => ['Follow up 1?'],
    buildAndUploadPdf: async () => {},
    scheduleBackgroundTask: (t) => {
      void t();
    },
    createReportFollowupConversation: async () => 'conv_1',
    sendReadyEmail: async () => {},
  };

  return { deps, llmCalls, resolvedMasterPromptSlugs, getLoadSheetCalls: () => loadSheetCalls };
}

async function main() {
  await test('instantClarityMandate.ts has zero node:* imports and builds structured + text mandate cleanly', () => {
    const src = fs.readFileSync(
      path.resolve(process.cwd(), 'server/services/instantClarityMandate.ts'),
      'utf8'
    );
    assert.ok(!/from\s+['"]node:/.test(src), 'Pure helper must have zero node:* imports');

    const built = buildInvestigativeMandate({
      reportTitle: 'Marriage Timing & Prospects',
      reportCategory: 'Marriage',
      astrologyMode: 'vedic',
      customerQuestion: 'When is marriage most supported?',
      deliverables: [
        { id: 'promise', title: 'Marriage Promise', description: 'Natal potential' },
        { id: 'timing', title: 'Timing Windows', description: 'Active periods' },
      ],
      investigativeInstructions: 'Integrate promise and timing as one cohesive inquiry.',
      intakeAnswers: { status: 'Single', _requested_consultant_slug: 'vedic_astrologer' },
      userQuestions: 'Is arranged or love more likely?',
      targetReportLengthWords: 2600,
      maxOutputTokens: 6000,
      isSynastry: false,
    });

    assert.equal(built.structured.primaryQuestion, 'When is marriage most supported?');
    assert.equal(built.structured.deliverables.length, 2);
    assert.ok(!('_requested_consultant_slug' in built.structured.intakeAnswers));
    assert.equal(built.structured.intakeAnswers.status, 'Single');
    assert.match(built.text, /2,600 words/);
    assert.match(built.text, /6000 tokens/);
    assert.match(built.text, /Integrate promise and timing/);
    assert.match(built.text, /Is arranged or love more likely\?/);
  });

  await test('Vedic run inherits master + general + comprehensive + conditional temporal + specialist via buildAdaptiveCiSystemPrompt', async () => {
    const h = createHarness({
      mode: 'vedic',
      with044Sheet: true,
      catalog: {
        id: 'cat_marriage',
        slug: 'marriage-timing',
        name: 'Marriage Timing & Prospects',
        category: 'Marriage',
        customer_question: 'When is marriage most supported?',
        price_credits: 5000,
        is_active: true,
        deliverables_json: [
          { id: 'promise', title: 'Promise', description: 'Natal indicators' },
          { id: 'timing', title: 'Timing', description: 'Dasha & transit windows' },
        ],
        ci_config_json: {
          traditionMode: 'vedic',
          executionStrategy: 'unified',
          sheetMode: 'domain',
          domain: 'relationships',
          includeTemporal: true,
          specialistModifiers: ['aci_marriage'],
          investigativeInstructions: 'Keep one cohesive narrative.',
          generationOverrides: {
            temperature: 0.31,
            reasoningEffort: 'medium',
            maxOutputTokens: 6200,
            targetReportLengthWords: 2800,
          },
          verificationOverrides: {
            temperature: 0.08,
            reasoningEffort: 'low',
            maxOutputTokens: 2500,
          },
        },
        prompt_chain_json: [
          { stepNumber: 1, title: 'Pass 1', instruction: 'Primary pass' },
          { stepNumber: 2, title: 'Pass 2', instruction: 'Ignored in unified mode' },
        ],
      },
    });

    const res = await processReportOrderWithDeps('ord_p2_mod_1', h.deps, undefined, 'vedic');
    assert.equal(res.ok, true, res.error);
    assert.equal(res.dossier?.lightweightProvenanceOnly, true);
    assert.equal(res.dossier?.toolCallsExecuted.length, 2, 'Should run ONLY 2 lightweight provenance calls on 044 Vedic runs');

    const synthCalls = h.llmCalls.filter((c) => c.purpose === 'synthesis');
    assert.equal(synthCalls.length, 1, 'Strategy A (unified) must execute exactly 1 synthesis call');
    const sys = synthCalls[0].system;
    assert.ok(sys.includes('MASTER_PROMPT_BODY_VERBATIM_MARKER'));
    assert.ok(sys.includes('GENERAL_MODIFIER_BODY_VERBATIM_MARKER'));
    assert.ok(sys.includes('TEMPORAL_MODIFIER_BODY_VERBATIM_MARKER'));
    assert.ok(sys.includes('SPECIALIST_MARRIAGE_CARTRIDGE_MARKER'));
    assert.ok(sys.includes('COMPREHENSIVE_CONSULTATION_BODY_MARKER'));
    assert.ok(sys.includes('OUTPUT_FORMAT_EDITORIAL_MARKER'));
    assert.ok(sys.includes('NATAL_044_ONLY_Aarav Primary'));
    assert.ok(sys.includes('TEMPORAL_044_ONLY_Aarav Primary'));

    // Comprehensive modifier must appear BEFORE output format in assembled prompt
    assert.ok(
      sys.indexOf('COMPREHENSIVE_CONSULTATION_BODY_MARKER') <
        sys.indexOf('OUTPUT_FORMAT_EDITORIAL_MARKER')
    );

    // Inference parameters forwarded properly
    assert.equal(synthCalls[0].temperature, 0.31);
    assert.equal(synthCalls[0].reasoningEffort, 'medium');
    assert.equal(synthCalls[0].disableReasoning, false);
    assert.equal(synthCalls[0].maxTokens, 6200);
    assert.match(synthCalls[0].prompt, /2,800 words/);

    // Verify pass receives its own overrides
    const verifyCalls = h.llmCalls.filter((c) => c.purpose === 'verify');
    assert.ok(verifyCalls.length >= 1);
    assert.equal(verifyCalls[0].temperature, 0.08);
    assert.equal(verifyCalls[0].reasoningEffort, 'low');
    assert.equal(verifyCalls[0].maxTokens, 2500);
  });

  await test('Vedic run with includeTemporal=false omits temporal modifier', async () => {
    const h = createHarness({
      mode: 'vedic',
      with044Sheet: true,
      catalog: {
        id: 'cat_natal',
        name: 'Natal Blueprint',
        category: 'Birth Chart',
        price_credits: 5000,
        is_active: true,
        ci_config_json: {
          sheetMode: 'full',
          includeTemporal: false,
          executionStrategy: 'unified',
        },
      },
    });
    const res = await processReportOrderWithDeps('ord_p2_mod_1', h.deps, undefined, 'vedic');
    assert.equal(res.ok, true);
    const synth = h.llmCalls.find((c) => c.purpose === 'synthesis')!;
    assert.ok(!synth.system.includes('TEMPORAL_MODIFIER_BODY_VERBATIM_MARKER'));
    assert.ok(!h.resolvedMasterPromptSlugs.includes('aci_temporal'));
  });

  await test('Western run NEVER receives Vedic prompts or Vedic Migration 044 sheets', async () => {
    const h = createHarness({
      mode: 'western',
      with044Sheet: true,
      catalog: {
        id: 'cat_west',
        name: 'Western Relationship Audit',
        category: 'Relationships',
        price_credits: 5000,
        is_active: true,
        ci_config_json: {
          traditionMode: 'vedic', // must still NOT leak into Western execution!
          specialistModifiers: ['aci_marriage'],
          pinnedModifiers: ['aci_general', 'aci_marriage'],
        },
      },
    });

    const res = await processReportOrderWithDeps('ord_p2_mod_1', h.deps, undefined, 'western');
    assert.equal(res.ok, true);
    assert.equal(h.getLoadSheetCalls(), 0, 'Western must never call loadReportMarkdownSheet');
    assert.equal(h.resolvedMasterPromptSlugs.length, 0, 'Western must never resolve Vedic master prompts');
    const synth = h.llmCalls.find((c) => c.purpose === 'synthesis')!;
    assert.ok(!synth.system.includes('MASTER_PROMPT_BODY_VERBATIM_MARKER'));
    assert.ok(!synth.system.includes('GENERAL_MODIFIER_BODY_VERBATIM_MARKER'));
    assert.ok(!synth.system.includes('SPECIALIST_MARRIAGE_CARTRIDGE_MARKER'));
    assert.ok(!synth.system.includes('NATAL_044_'));
    assert.match(synth.system, /Western Tropical/);
  });

  await test('Dual-chart synastry keeps Chart A and Chart B strictly separated', async () => {
    const h = createHarness({
      mode: 'vedic',
      with044Sheet: true,
      withPartner: true,
      catalog: {
        id: 'cat_synastry',
        name: 'Marriage Compatibility',
        category: 'Marriage',
        price_credits: 7500,
        is_active: true,
        ci_config_json: {
          sheetMode: 'domain',
          domain: 'relationships',
          includeTemporal: true,
          executionStrategy: 'multi_pass',
        },
        prompt_chain_json: [
          { stepNumber: 1, title: 'Pass 1 · Chart Comparison', instruction: 'Compare A and B' },
          { stepNumber: 2, title: 'Pass 2 · Synthesis', instruction: 'Final synthesis' },
        ],
      },
    });

    const res = await processReportOrderWithDeps('ord_p2_mod_1', h.deps, undefined, 'vedic');
    assert.equal(res.ok, true);
    const synthCalls = h.llmCalls.filter((c) => c.purpose === 'synthesis');
    assert.equal(synthCalls.length, 2, 'multi_pass strategy must run both configured passes');
    assert.ok(synthCalls[0].system.includes('NATAL_044_ONLY_Aarav Primary'));
    assert.ok(synthCalls[0].system.includes('CHART B — PARTNER PROFILE'));
    assert.ok(synthCalls[0].system.includes('NATAL_044_Meera Partner'));
    assert.match(synthCalls[0].prompt, /CHART A: Aarav Primary/);
    assert.match(synthCalls[0].prompt, /CHART B: Meera Partner/);
    assert.match(synthCalls[0].prompt, /DUAL-CHART SYNASTRY DISCIPLINE/);
  });

  console.log(`\nALL ${passed} PHASE 2 MODERNIZATION CHECKS PASSED.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
```
<!-- SCRIPT_SOURCE_END path="scripts/verifyInstantClarityPhase2Modernization.ts" bytes="19087" -->

### [S2-09] `scripts/verifyInstantClarityPhase3.ts` (`ON_DEMAND`)
**Bytes:** `15,225` | **Lines:** `349` | **SHA-256:** `d000e67d6eadaa6726d200520cf74e49b783fee7f05e0b8d9d4451192d9283aa`

<!-- SCRIPT_SOURCE_START path="scripts/verifyInstantClarityPhase3.ts" anchor="S2-09" tier="ON_DEMAND" sha256="d000e67d6eadaa6726d200520cf74e49b783fee7f05e0b8d9d4451192d9283aa" bytes="15225" lines="349" line_endings="LF" trailing_newline="true" utf8_bom="false" fence="```" -->
```ts
/**
 * Offline verification suite for Instant Clarity — Phase 3
 *
 * Verifies:
 *  1. Pure TS (`0 node:*` imports) in `server/services/instantClarityMatcher.ts`
 *  2. Zero dependency on flagship JEV routing (`intentRouter` / `canonicalPlaybooks`)
 *  3. Commercial matcher accuracy across realistic customer queries (marriage delay,
 *     career stagnation / promotion, Sade Sati / current dasha, partner compatibility
 *     synastry, money stuck, cheating / divorce, fertility / baby, completely novel
 *     unrelated query returning `canRequestCustom=true` with zero forced matches)
 *  4. Secondary-domain complementary detection strictly excludes the current product
 *  5. Public catalog DTO sanitizer strips internal fields (`prompt_chain_json`, `model_id`,
 *     `internal_profile_tier`, `ci_config_json`, `verification_config_json`,
 *     `source_playbook_ids_json`, `system_prompt`)
 *  6. Analytics sanitizer & intent tagger reject/strip raw personal narratives, birth
 *     details, emails, dates, and disallowed event names
 *  7. Cache invalidation helper clears cached catalog state cleanly
 *  8. `deriveDefaultSelection` uses Admin DB flags with zero hardcoded slugs
 *  9. Static safety checks on `server/routes/instantClarity.ts` & `server/app.ts` mount
 *
 * Run: npx tsx scripts/verifyInstantClarityPhase3.ts
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  DEFAULT_INSTANT_CLARITY_TOPICS,
  DEFAULT_PILOT_INSTANT_CLARITY_PRODUCTS,
} from '../server/services/instantClarityDefaults';
import {
  extractSanitizedIntentTag,
  matchCommercialProducts,
  matchComplementarySuggestion,
  toPublicInstantClarityProductDTO,
  toPublicInstantClarityTopicDTO,
  type PublicCatalogProduct,
  type PublicCatalogTopic,
} from '../server/services/instantClarityMatcher';
import {
  deriveDefaultSelection,
  invalidateInstantClarityCatalogCache,
  isInstantClarityCatalogCached,
  loadInstantClarityCatalogCached,
  type PublicInstantClarityCatalogPayload,
} from '../server/routes/instantClarity';
import { sanitizeFunnelEventPayload } from '../lib/instantClaritySchema';

let passed = 0;

async function test(label: string, fn: () => void | Promise<void>) {
  await fn();
  passed += 1;
  console.log(`PASS [${passed}] ${label}`);
}

function buildPilotPublicCatalog(): {
  topics: PublicCatalogTopic[];
  products: PublicCatalogProduct[];
} {
  const topics = DEFAULT_INSTANT_CLARITY_TOPICS.map((t, i) =>
    toPublicInstantClarityTopicDTO({
      ...t,
      id: `topic_${i + 1}`,
    } as unknown as Record<string, unknown>)
  );

  const topicById = new Map<string, PublicCatalogTopic>();
  const topicIdBySlug = new Map<string, string>();
  for (const t of topics) {
    if (t.id) {
      topicById.set(t.id, t);
      topicIdBySlug.set(t.slug, t.id);
    }
  }

  const products = DEFAULT_PILOT_INSTANT_CLARITY_PRODUCTS.map((p, i) =>
    toPublicInstantClarityProductDTO(
      {
        ...p,
        id: `prod_${i + 1}`,
        topic_id: p.topic_slug ? topicIdBySlug.get(p.topic_slug) || null : null,
      } as unknown as Record<string, unknown>,
      topicById
    )
  );

  return { topics, products };
}

async function main() {
  const { topics, products } = buildPilotPublicCatalog();

  await test('instantClarityMatcher.ts is pure TS (0 node:* imports) and isolated from JEV/playbooks', () => {
    const src = fs.readFileSync(
      path.resolve(process.cwd(), 'server/services/instantClarityMatcher.ts'),
      'utf8'
    );
    assert.ok(!/from\s+['"]node:/.test(src), 'Matcher must have zero node:* imports');
    assert.ok(!/intentRouter|evaluateStage1Routing|canonicalPlaybooks|openrouter/i.test(src.replace(/\/\*[\s\S]*?\*\//g, '')), 'Matcher must not import flagship JEV, playbooks, or LLM clients');
  });

  await test('Matcher recommends marriage-delays for "delayed wedding" phrasing', () => {
    const res = matchCommercialProducts({
      query: 'Why is there a delayed wedding in my life and proposals falling through?',
      products,
    });
    assert.equal(res.canRequestCustom, true);
    assert.ok(res.suggestions.length >= 1 && res.suggestions.length <= 3);
    assert.equal(res.suggestions[0].slug, 'marriage-delays');
    assert.ok(res.suggestions[0].relevanceReason.length > 10);
  });

  await test('Matcher recommends career-stagnation for "not getting promoted" phrasing', () => {
    const res = matchCommercialProducts({
      query: 'I am not getting promoted and feel completely stuck at work',
      products,
    });
    assert.equal(res.canRequestCustom, true);
    assert.ok(res.suggestions.length >= 1);
    assert.equal(res.suggestions[0].slug, 'career-stagnation');
    assert.ok(res.suggestions[0].relevanceReason.toLowerCase().includes('career'));
  });

  await test('Matcher recommends current-dasha-analysis for Sade Sati / current dasha queries', () => {
    const res = matchCommercialProducts({
      query: 'What is my current dasha and Sade Sati doing to my life phase right now?',
      products,
    });
    assert.equal(res.canRequestCustom, true);
    assert.ok(res.suggestions.length >= 1);
    const slugs = res.suggestions.map((s) => s.slug);
    assert.ok(slugs.includes('current-dasha-analysis') || slugs.includes('upcoming-mahadasha-sandhi'));
  });

  await test('Matcher recommends synastry dual-chart reading for partner compatibility queries', () => {
    const res = matchCommercialProducts({
      query: 'Check partner compatibility and synastry across both charts for us',
      products,
    });
    assert.equal(res.canRequestCustom, true);
    assert.ok(res.suggestions.length >= 1);
    assert.equal(res.suggestions[0].slug, 'relationship-compatibility-synastry');
    assert.equal(res.suggestions[0].requiresSynastry, true);
  });

  await test('Matcher handles money stuck, partner cheating/divorce, and everyday novel phrasing', () => {
    const wealthRes = matchCommercialProducts({ query: 'My money feels stuck and I cannot save', products });
    assert.equal(wealthRes.suggestions[0]?.slug, 'financial-growth-cashflow');

    const crisisRes = matchCommercialProducts({ query: 'I suspect my partner cheating and fear divorce', products });
    assert.equal(crisisRes.suggestions[0]?.slug, 'marriage-crisis-stability');

    // Fertility/baby has no pilot SKU yet — must NOT crash and MUST return canRequestCustom=true
    const fertilityRes = matchCommercialProducts({
      query: 'When is a good period for fertility and having a baby?',
      products,
    });
    assert.equal(fertilityRes.canRequestCustom, true);
    assert.ok(fertilityRes.customPolicyNote.includes('No credits are charged'));

    // Completely novel unrelated query returns 0 forced matches + canRequestCustom=true
    const novelRes = matchCommercialProducts({
      query: 'Should I adopt a rescue golden retriever and build a cedar greenhouse in Vermont?',
      products,
    });
    assert.equal(novelRes.suggestions.length, 0, 'Novel unrelated query must not force irrelevant SKUs');
    assert.equal(novelRes.canRequestCustom, true);
  });

  await test('matchComplementarySuggestion detects secondary domain and excludes current product', () => {
    const res = matchComplementarySuggestion({
      contextText: 'I am exploring marriage timing, though my job feels stuck and I have not gotten a promotion.',
      currentProductSlug: 'marriage-timing',
      products,
    });
    assert.ok(res.suggestion, 'Must detect secondary career mention');
    assert.equal(res.matchedTheme, 'career');
    assert.notEqual(res.suggestion?.slug, 'marriage-timing', 'Must strictly exclude current product');
    assert.equal(res.suggestion?.topicSlug, 'career');

    // Same-topic mention does not suggest the current product itself
    const wealthSelf = matchComplementarySuggestion({
      contextText: 'My cashflow and savings have felt tight all year.',
      currentProductSlug: 'financial-growth-cashflow',
      products,
    });
    assert.equal(wealthSelf.suggestion, null, 'Must not bounce the same primary topic back as complementary');
  });

  await test('Public catalog DTO sanitizer strips all internal prompt, model, and tier fields', () => {
    const poisonedRow: Record<string, unknown> = {
      id: 'cat_secret_test',
      slug: 'secret-test',
      name: 'Career Audit (0-100 index)',
      category: 'Instant Clarity',
      topic_id: topics[0].id,
      short_description: 'Public description (0-100)',
      price_credits: 5000,
      sort_order: 1,
      is_active: true,
      customer_question: 'When will my career lift (0-100 score)?',
      alt_questions_json: ['Career lift?'],
      is_featured: true,
      is_custom_order_template: false,
      requires_synastry: false,
      about_markdown: 'Clean editorial copy',
      deliverables_json: [{ id: 'd1', title: 'Core Drivers', required_for_verifier: true }],
      methodology_markdown: 'Methodology copy',
      intake_schema_json: [],
      complementary_slugs_json: [],
      // Sensitive internal fields that MUST NEVER appear in the DTO:
      prompt_chain_json: [{ instruction: 'SECRET SYSTEM PROMPT' }],
      model_id: 'anthropic/claude-opus-secret',
      internal_profile_tier: 'comprehensive',
      ci_config_json: { pinnedModifiers: ['aci_secret'] },
      verification_config_json: { enabled: true },
      source_playbook_ids_json: ['CAR_01'],
      system_prompt: 'DO NOT LEAK',
    };

    const topicLookup = new Map<string, PublicCatalogTopic>();
    if (topics[0].id) topicLookup.set(topics[0].id, topics[0]);

    const dto = toPublicInstantClarityProductDTO(poisonedRow, topicLookup) as unknown as Record<string, unknown>;
    for (const forbidden of [
      'prompt_chain_json',
      'model_id',
      'internal_profile_tier',
      'ci_config_json',
      'verification_config_json',
      'source_playbook_ids_json',
      'system_prompt',
    ]) {
      assert.equal(forbidden in dto, false, `Public DTO leaked internal field: ${forbidden}`);
    }
    assert.ok(!JSON.stringify(dto).includes('SECRET SYSTEM PROMPT'));
    assert.ok(!JSON.stringify(dto).includes('claude-opus-secret'));
    assert.ok(!String(dto.name).includes('0-100'), 'Legacy scoring labels must be scrubbed');
    assert.ok(!String(dto.customerQuestion).includes('0-100'));
  });

  await test('Analytics sanitizer and intent tagger reject personal narratives, birth data, emails, and unknown events', () => {
    // Coarse intent tagger never echoes raw names/emails/dates
    const sensitiveTag = extractSanitizedIntentTag(
      'My name is Alice Smith born 1991-05-14 email alice@example.com having delayed wedding issues'
    );
    assert.equal(sensitiveTag, 'marriage delay');
    assert.ok(!sensitiveTag!.includes('alice'));
    assert.ok(!sensitiveTag!.includes('1991'));

    const novelPrivateTag = extractSanitizedIntentTag('John Doe secret diary entry born 1988-02-11 john@test.com');
    assert.equal(novelPrivateTag, 'novel_custom_query');

    // Funnel event sanitizer rejects disallowed events and drops private metadata keys
    assert.equal(sanitizeFunnelEventPayload({ event_name: 'unauthorized_event' }), null);
    const scrubbed = sanitizeFunnelEventPayload({
      event_name: 'personalise_started',
      topic_slug: 'marriage',
      product_slug: 'marriage-timing',
      intent_tag: 'help me bob@example.com',
      metadata_json: {
        step: 'intake',
        user_question: 'My private story',
        birth_date: '1990-04-01',
        email: 'bob@example.com',
        latitude: 19.07,
        longitude: 72.87,
        full_name: 'Bob',
        intake_answers: { secret: 'yes' },
      },
    });
    assert.ok(scrubbed);
    assert.equal(scrubbed?.intent_tag, null);
    assert.deepEqual(scrubbed?.metadata_json, { step: 'intake' });
  });

  await test('Catalog cache caches hits and invalidateInstantClarityCatalogCache() clears state', async () => {
    invalidateInstantClarityCatalogCache();
    assert.equal(isInstantClarityCatalogCached(), false);

    let loadCount = 0;
    const loader = async (): Promise<PublicInstantClarityCatalogPayload> => {
      loadCount += 1;
      return {
        topics,
        defaultSelection: deriveDefaultSelection(topics, products),
        products,
        creditPacksSummary: [],
        fetchedAt: new Date().toISOString(),
      };
    };

    const first = await loadInstantClarityCatalogCached(loader, 60_000);
    assert.equal(first.cacheHit, false);
    assert.equal(loadCount, 1);
    assert.equal(isInstantClarityCatalogCached(), true);

    const second = await loadInstantClarityCatalogCached(loader, 60_000);
    assert.equal(second.cacheHit, true);
    assert.equal(loadCount, 1, 'Second read must hit in-memory cache');

    invalidateInstantClarityCatalogCache();
    assert.equal(isInstantClarityCatalogCached(), false);

    const third = await loadInstantClarityCatalogCached(loader, 60_000);
    assert.equal(third.cacheHit, false);
    assert.equal(loadCount, 2, 'Read after invalidation must reload fresh catalog');

    invalidateInstantClarityCatalogCache();
  });

  await test('deriveDefaultSelection follows Admin DB flags with zero hardcoded defaults', () => {
    const pilotDefault = deriveDefaultSelection(topics, products);
    assert.deepEqual(pilotDefault, { topicSlug: 'marriage', productSlug: 'marriage-timing' });

    // Flip default to career in-memory to prove zero hardcoding
    const flippedTopics = topics.map((t) => ({
      ...t,
      isDefault: t.slug === 'career',
    }));
    const flippedDefault = deriveDefaultSelection(flippedTopics, products);
    assert.deepEqual(flippedDefault, { topicSlug: 'career', productSlug: 'career-stagnation' });
  });

  await test('Route safety audit: explicit columns, zero secret leaks, mounted at /api/instant-clarity', () => {
    const routeSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'server/routes/instantClarity.ts'),
      'utf8'
    );
    const appSrc = fs.readFileSync(path.resolve(process.cwd(), 'server/app.ts'), 'utf8');

    assert.ok(appSrc.includes("'/api/instant-clarity'"), 'Router must be mounted at /api/instant-clarity');
    assert.ok(!/\.select\(\s*['"]\*['"]\s*\)/.test(routeSrc), 'Must never use select(*)');
    assert.ok(!/prompt_chain_json|internal_profile_tier|model_id|ci_config_json/.test(routeSrc.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')), 'Public router must never select or reference internal prompt/model/tier fields');
    assert.ok(!/final_markdown|step_outputs_json/.test(routeSrc.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')), '/my-orders must omit heavy final_markdown and step_outputs_json');
    assert.ok(!routeSrc.includes("'marriage-timing'"), 'Router must not hardcode default product slugs');
    assert.ok(routeSrc.includes("status(202)"), 'POST /events must respond 202');
    assert.ok(routeSrc.includes("requireAuth"), 'GET /my-orders must require authentication');
    assert.ok(routeSrc.includes("checkRateLimit"), 'Public POST endpoints must be rate-limited');
  });

  console.log(`\nALL ${passed} INSTANT CLARITY PHASE 3 CHECKS PASSED.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
```
<!-- SCRIPT_SOURCE_END path="scripts/verifyInstantClarityPhase3.ts" bytes="15225" -->

### [S2-10] `scripts/verifyInstantClarityRefinement.ts` (`ON_DEMAND`)
**Bytes:** `13,735` | **Lines:** `329` | **SHA-256:** `2ec12fa26da515cb3bc8bf55061a8f711bbe4ebac4826b8dd3cc0ff9b545e318`

<!-- SCRIPT_SOURCE_START path="scripts/verifyInstantClarityRefinement.ts" anchor="S2-10" tier="ON_DEMAND" sha256="2ec12fa26da515cb3bc8bf55061a8f711bbe4ebac4826b8dd3cc0ff9b545e318" bytes="13735" lines="329" line_endings="LF" trailing_newline="true" utf8_bom="false" fence="```" -->
```ts
/**
 * Offline Verification — Instant Clarity Search, 20/60-Product Scaling,
 * Multi-Package Batch Checkout Safety, and Admin Test Migration.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  DEFAULT_INSTANT_CLARITY_TOPICS,
  DEFAULT_PILOT_INSTANT_CLARITY_PRODUCTS,
} from '../server/services/instantClarityDefaults';
import {
  getEffectiveSearchTags,
  searchAndGroupPackages,
} from '../components/instantClarity/searchPackages';
import {
  placeBatchOrdersWithDeps,
  type CheckoutCatalogRow,
  type CheckoutOrderRecord,
  type CheckoutPersistenceAdapter,
  type CheckoutProfileRow,
} from '../server/services/instantClarityCheckout';
import type { InstantClarityProductDTO } from '../components/instantClarity/types';

function toDTO(p: (typeof DEFAULT_PILOT_INSTANT_CLARITY_PRODUCTS)[number], idx: number): InstantClarityProductDTO {
  const topic = DEFAULT_INSTANT_CLARITY_TOPICS.find((t) => t.slug === p.topic_slug);
  return {
    id: `cat-${idx + 1}`,
    slug: p.slug,
    name: p.name,
    topicId: topic ? `topic-${topic.slug}` : null,
    topicSlug: p.topic_slug || null,
    topicName: topic?.name || null,
    customerQuestion: p.customer_question,
    altQuestions: p.alt_questions_json || [],
    shortDescription: p.short_description,
    isFeatured: Boolean(p.is_featured),
    isCustomOrderTemplate: Boolean(p.is_custom_order_template),
    requiresSynastry: Boolean(p.requires_synastry),
    aboutMarkdown: p.about_markdown,
    deliverables: p.deliverables_json,
    methodologyMarkdown: p.methodology_markdown,
    artworkUrl: null,
    intakeSchema: p.intake_schema_json || [],
    importantNoteMarkdown: p.important_note_markdown || null,
    complementarySlugs: [],
    priceCredits: p.price_credits,
    deliveryCopy: p.delivery_copy || null,
    estimatedDurationLabel: p.estimated_duration_label || null,
    sortOrder: p.sort_order ?? idx + 1,
  };
}

async function main() {
  // 1. Real 20-product catalogue tests
  const products20 = DEFAULT_PILOT_INSTANT_CLARITY_PRODUCTS.map(toDTO);
  assert.equal(products20.length, 20, 'Expected 20 curated starter products');

  // Every curated slug must have search tags
  for (const p of products20) {
    const tags = getEffectiveSearchTags(p);
    assert.ok(tags.length >= 5, `Product ${p.slug} should have curated search tags (got ${tags.length})`);
  }

  // All Topics browsing returns all 20
  const allBrowse = searchAndGroupPackages({ products: products20, activeTopicSlug: null, query: '' });
  assert.equal(allBrowse.primaryMatches.length, 20);
  assert.equal(allBrowse.totalPrimaryCount, 20);

  // Per-topic counts
  const expectedCounts: Record<string, number> = {
    marriage: 4,
    love: 3,
    'married-life': 3,
    children: 2,
    career: 8,
    wealth: 0,
    'birth-chart': 0,
    'life-phases': 0,
  };
  for (const [slug, expected] of Object.entries(expectedCounts)) {
    const res = searchAndGroupPackages({ products: products20, activeTopicSlug: slug, query: '' });
    assert.equal(res.primaryMatches.length, expected, `Topic ${slug} expected ${expected} products`);
  }

  // Ranked title > tag > hook/deliverable checks
  const compatSearch = searchAndGroupPackages({
    products: products20,
    activeTopicSlug: null,
    query: 'Marriage Compatibility',
  });
  assert.equal(compatSearch.primaryMatches[0]?.slug, 'marriage-compatibility', 'Exact title must rank #1');

  const exSearch = searchAndGroupPackages({
    products: products20,
    activeTopicSlug: null,
    query: 'reconcile',
  });
  assert.equal(exSearch.primaryMatches[0]?.slug, 'reconciliation-unfinished-love');

  const startupSearch = searchAndGroupPackages({
    products: products20,
    activeTopicSlug: null,
    query: 'startup',
  });
  assert.ok(
    startupSearch.primaryMatches.slice(0, 2).some((p) => p.slug === 'job-vs-business-entrepreneurial-potential')
  );

  // Deliverable/hook search works (broadened scope)
  const firstDeliverableWord = products20[0].deliverables[0]?.title.split(/\s+/).find((w) => w.length >= 6);
  if (firstDeliverableWord) {
    const delSearch = searchAndGroupPackages({
      products: products20,
      activeTopicSlug: null,
      query: firstDeliverableWord,
    });
    assert.ok(delSearch.primaryMatches.length >= 1, `Expected deliverable term "${firstDeliverableWord}" to match`);
  }

  // Cross-topic secondary matches when filtered to a single topic
  const crossTopic = searchAndGroupPackages({
    products: products20,
    activeTopicSlug: 'children',
    query: 'promotion',
  });
  assert.equal(crossTopic.primaryMatches.length, 0);
  assert.ok(crossTopic.otherTopicMatches.some((p) => p.slug === 'career-growth-next-breakthrough'));

  // 2. Simulated 60-product catalogue scaling test
  const extraTopics = ['wealth', 'birth-chart', 'life-phases', 'career', 'marriage', 'love', 'children', 'married-life'];
  const products60: InstantClarityProductDTO[] = [
    ...products20,
    ...Array.from({ length: 40 }, (_, i) => {
      const topicSlug = extraTopics[i % extraTopics.length];
      return {
        ...products20[i % products20.length],
        id: `sim-cat-${i + 21}`,
        slug: `simulated-package-${i + 21}`,
        name: `Simulated Investigation ${i + 21} — ${topicSlug.replace(/-/g, ' ')}`,
        topicSlug,
        topicName: topicSlug,
        shortDescription: `Targeted diagnostic outlook for scenario ${i + 21}.`,
        deliverables: [
          {
            id: `sim-del-${i}`,
            title: `Key Milestone ${i + 21}`,
            description: `Actionable clarity for milestone ${i + 21} with unique token zyrx${i + 21}.`,
          },
        ],
        priceCredits: 12000 + (i % 3) * 3000,
        sortOrder: 21 + i,
      };
    }),
  ];
  assert.equal(products60.length, 60);

  const t0 = performance.now();
  const simAll = searchAndGroupPackages({ products: products60, activeTopicSlug: null, query: '' });
  const simQuery = searchAndGroupPackages({ products: products60, activeTopicSlug: null, query: 'zyrx35' });
  const elapsedMs = performance.now() - t0;
  assert.equal(simAll.primaryMatches.length, 60);
  assert.equal(simQuery.primaryMatches[0]?.slug, 'simulated-package-35');
  assert.ok(elapsedMs < 150, `60-product search should be instant (took ${elapsedMs.toFixed(1)}ms)`);

  // 3. Batch checkout safety tests (mixed single + duplicate synastry + idempotency + rollback + 402)
  const catalogMap = new Map<string, CheckoutCatalogRow>([
    [
      'cat-single',
      { id: 'cat-single', slug: 'career-growth', name: 'Career Growth', price_credits: 15000, is_active: true, requires_synastry: false },
    ],
    [
      'cat-synastry',
      { id: 'cat-synastry', slug: 'marriage-compatibility', name: 'Marriage Compatibility', price_credits: 15000, is_active: true, requires_synastry: true },
    ],
  ]);
  const profilesMap = new Map<string, CheckoutProfileRow>([
    ['p-primary', { id: 'p-primary', user_id: 'u-1', name: 'Aarav', is_activated: true, birth_date: '1994-08-19', birth_time: '06:45', birth_city: 'Mumbai', birth_country: 'India' }],
    ['p-b1', { id: 'p-b1', user_id: 'u-1', name: 'Meera', is_activated: true, birth_date: '1996-03-11', birth_time: '14:20', birth_city: 'Bengaluru', birth_country: 'India' }],
    ['p-b2', { id: 'p-b2', user_id: 'u-1', name: 'Diya', is_activated: true, birth_date: '1995-07-02', birth_time: '09:10', birth_city: 'Pune', birth_country: 'India' }],
  ]);

  let balance = 100000;
  let storedOrders: CheckoutOrderRecord[] = [];
  let enqueued: string[] = [];
  let failOnInsertIdx = -1;
  let insertCounter = 0;

  const adapter: CheckoutPersistenceAdapter = {
    isLlmConfigured: async () => true,
    isAstrologyApiConfigured: () => true,
    findOrdersByIdempotencyKeys: async (userId, keys) =>
      storedOrders.filter((o) => o.user_id === userId && o.idempotency_key && keys.includes(o.idempotency_key)),
    getCatalogItem: async (id) => catalogMap.get(id) ?? null,
    getProfileById: async (id) => profilesMap.get(id) ?? null,
    compileAndActivateProfile: async () => {},
    deductCredits: async ({ amount }) => {
      if (balance < amount) return { ok: false, error: 'Insufficient credits' };
      balance -= amount;
      return { ok: true };
    },
    refundCredits: async ({ amount }) => {
      balance += amount;
    },
    insertOrder: async (payload) => {
      const idx = insertCounter++;
      if (idx === failOnInsertIdx) {
        return { data: null, error: 'Simulated DB insert failure' };
      }
      const rec: CheckoutOrderRecord = {
        id: `ord-${storedOrders.length + 1}`,
        user_id: String(payload.user_id),
        profile_id: String(payload.profile_id),
        partner_profile_id: (payload.partner_profile_id as string | null) ?? null,
        report_catalog_id: String(payload.report_catalog_id),
        user_questions: (payload.user_questions as string | null) ?? null,
        idempotency_key: (payload.idempotency_key as string | null) ?? null,
        batch_id: (payload.batch_id as string | null) ?? null,
        credits_charged: Number(payload.credits_charged),
        status: 'queued',
      };
      storedOrders.push(rec);
      return { data: rec };
    },
    deleteOrdersByIds: async (ids) => {
      storedOrders = storedOrders.filter((o) => !ids.includes(o.id));
    },
    recordFunnelEvent: async () => {},
    enqueueOrder: (orderId) => {
      enqueued.push(orderId);
    },
  };

  // Mixed batch: 1 single + 2 copies of same synastry package with distinct partners & contexts
  const batchRes = await placeBatchOrdersWithDeps(
    {
      actor: { id: 'u-1', creditsBalance: balance },
      idempotencyKey: 'key-mixed-1',
      appOrigin: 'https://cosmiccouncil.chat',
      items: [
        { reportCatalogId: 'cat-single', profileId: 'p-primary', userQuestions: 'Career Q1', agreedPriceCredits: 1 }, // spoofed client price ignored
        { reportCatalogId: 'cat-synastry', profileId: 'p-primary', partnerProfileId: 'p-b1', userQuestions: 'With Meera' },
        { reportCatalogId: 'cat-synastry', profileId: 'p-primary', partnerProfileId: 'p-b2', userQuestions: 'With Diya' },
      ],
    },
    adapter
  );
  assert.equal(batchRes.ok, true);
  assert.equal(batchRes.httpStatus, 201);
  assert.equal(batchRes.totalCreditsCharged, 45000, 'Server must compute authoritative 3×15,000=45,000 total');
  assert.equal(balance, 55000);
  assert.equal(enqueued.length, 3);
  assert.equal(storedOrders[0].batch_id, storedOrders[1].batch_id);
  assert.equal(storedOrders[1].partner_profile_id, 'p-b1');
  assert.equal(storedOrders[2].partner_profile_id, 'p-b2');
  assert.equal(storedOrders[1].user_questions, 'With Meera');
  assert.equal(storedOrders[2].user_questions, 'With Diya');

  // Idempotent replay — zero double charge
  const replay = await placeBatchOrdersWithDeps(
    {
      actor: { id: 'u-1', creditsBalance: balance },
      idempotencyKey: 'key-mixed-1',
      appOrigin: 'https://cosmiccouncil.chat',
      items: [
        { reportCatalogId: 'cat-single', profileId: 'p-primary', userQuestions: 'Career Q1' },
        { reportCatalogId: 'cat-synastry', profileId: 'p-primary', partnerProfileId: 'p-b1', userQuestions: 'With Meera' },
        { reportCatalogId: 'cat-synastry', profileId: 'p-primary', partnerProfileId: 'p-b2', userQuestions: 'With Diya' },
      ],
    },
    adapter
  );
  assert.equal(replay.idempotentReplay, true);
  assert.equal(balance, 55000, 'Replay must not charge twice');

  // Partial insert failure rolls back inserted rows & refunds full batch charge
  insertCounter = 0;
  failOnInsertIdx = 1;
  const balBeforeFail = balance;
  const ordCountBeforeFail = storedOrders.length;
  const failRes = await placeBatchOrdersWithDeps(
    {
      actor: { id: 'u-1', creditsBalance: balance },
      idempotencyKey: 'key-rollback-test',
      appOrigin: 'https://cosmiccouncil.chat',
      items: [
        { reportCatalogId: 'cat-single', profileId: 'p-primary' },
        { reportCatalogId: 'cat-single', profileId: 'p-primary' },
      ],
    },
    adapter
  );
  assert.equal(failRes.ok, false);
  assert.equal(balance, balBeforeFail, 'Full batch charge must be refunded on partial insert failure');
  assert.equal(storedOrders.length, ordCountBeforeFail, 'Partially inserted rows must be deleted');

  // 402 insufficient credits returns requiredCredits / availableCredits
  failOnInsertIdx = -1;
  balance = 5000;
  const shortRes = await placeBatchOrdersWithDeps(
    {
      actor: { id: 'u-1', creditsBalance: 5000 },
      idempotencyKey: 'key-short-test',
      appOrigin: 'https://cosmiccouncil.chat',
      items: [{ reportCatalogId: 'cat-single', profileId: 'p-primary' }],
    },
    adapter
  );
  assert.equal(shortRes.httpStatus, 402);
  assert.equal(shortRes.details?.requiredCredits, 15000);
  assert.equal(shortRes.details?.availableCredits, 5000);

  // 4. Static checks on migration 050 & worker zero-credit refund guard
  const mig050 = fs.readFileSync('supabase/migrations/050_report_orders_is_test_order.sql', 'utf8');
  assert.match(mig050, /ADD COLUMN IF NOT EXISTS is_test_order boolean NOT NULL DEFAULT false/i);

  const workerSrc = fs.readFileSync('server/workers/reportWorker.ts', 'utf8');
  assert.match(workerSrc, /if\s*\(\s*shouldRefund\s*&&\s*order\.credits_charged\s*>\s*0\s*\)/);
  assert.match(workerSrc, /if\s*\(\s*order\.credits_charged\s*>\s*0\s*\)/);

  console.log(
    `PASS: verifyInstantClarityRefinement — 20 & 60 product search (${elapsedMs.toFixed(1)}ms), mixed/duplicate batch checkout, idempotency, rollback refund, 402 contract, migration 050, and zero-credit refund guards all passed!`
  );
}

main().catch((err) => {
  console.error('FAIL:', err);
  process.exit(1);
});
```
<!-- SCRIPT_SOURCE_END path="scripts/verifyInstantClarityRefinement.ts" bytes="13735" -->

### [S2-11] `scripts/verifyInstantClarityVerificationAndTrace.ts` (`ON_DEMAND`)
**Bytes:** `37,548` | **Lines:** `862` | **SHA-256:** `8555a2123a8a96bf3ab4671ba9746cf043857be8fddaa7777985c290ffbcbd9a`

<!-- SCRIPT_SOURCE_START path="scripts/verifyInstantClarityVerificationAndTrace.ts" anchor="S2-11" tier="ON_DEMAND" sha256="8555a2123a8a96bf3ab4671ba9746cf043857be8fddaa7777985c290ffbcbd9a" bytes="37548" lines="862" line_endings="LF" trailing_newline="true" utf8_bom="false" fence="```" -->
```ts
/**
 * Offline Phase 3 Verification Suite:
 *  - Verification & AutoCorrect hardening (zero silent truncation, bounded retries,
 *    section-preserving chunk overflow, fail_overflow, renewed post-correction verification)
 *  - Complete immutable un-truncated ReportOrderTrace capture & secret redaction
 *  - Worker failure/refund behavior + trace persistence on both completed & failed runs
 *  - Customer-facing isolation & Admin-only trace endpoint registration checks
 *
 * ZERO live DB or LLM API spend.
 * Run: npx tsx scripts/verifyInstantClarityVerificationAndTrace.ts
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS,
  scrubReportOrderTraceSecrets,
  type ConsultationDeliverable,
  type ReportOrderTrace,
} from '../lib/instantClaritySchema';
import {
  VerificationPipelineError,
  verifyAndAutoCorrectConsultation,
  type VerificationLlmCallParams,
} from '../server/services/instantClarityVerification';
import {
  processReportOrderWithDeps,
  type ReportCatalogRecord,
  type ReportOrderRecord,
  type ReportProfileRecord,
  type ReportWorkerPersistenceAdapter,
} from '../server/workers/reportWorker';
import type { ResolvedMasterPromptRecord } from '../server/services/adaptiveCiConsultation';
import { createInMemoryToolkitRepository } from '../server/services/analyticalToolkit';

let passed = 0;
let failed = 0;

async function test(name: string, fn: () => Promise<void> | void) {
  try {
    await fn();
    passed += 1;
    console.log(`PASS  ${name}`);
  } catch (err) {
    failed += 1;
    console.error(`FAIL  ${name}`);
    console.error(err);
  }
}

function makeFoundPrompt(slug: string, body: string): ResolvedMasterPromptRecord {
  return {
    status: 'found',
    slug,
    category: 'adaptive_ci',
    displayName: slug,
    version: 3,
    updatedAt: '2026-12-01T00:00:00.000Z',
    modelId: null,
    promptBody: body,
    charCount: body.length,
    contentHash: `hash_${slug}`,
    source: 'db',
  };
}

function makeMinimalProfile(id: string, name: string): ReportProfileRecord {
  return {
    id,
    user_id: 'user_p3',
    name,
    short_name: name.split(' ')[0],
    is_default: id === 'prof_a',
    birth_date: '1991-06-14',
    birth_time: '08:30',
    birth_city: 'Bengaluru',
    birth_state: 'Karnataka',
    birth_country: 'India',
    latitude: 12.9716,
    longitude: 77.5946,
    timezone_offset: 5.5,
    is_activated: true,
    updated_at: '2026-12-10T00:00:00.000Z',
    analytical_updated_at: '2026-12-10T00:00:00.000Z',
    chart_json: { mock: true },
    chart_text_context: 'Minimal fallback chart text',
  };
}

const DEFAULT_DELIVERABLES: ConsultationDeliverable[] = [
  { id: 'career_trajectory', title: 'Career Trajectory', required_for_verifier: true },
  { id: 'timing_windows', title: 'Timing Windows', required_for_verifier: true },
];

const CLEAN_DRAFT = `
# Career Clarity Dossier (Vedic)

## Career Trajectory
Tenth house structure points to methodical leadership and steady growth in systems architecture. Rahu and Ketu are excluded from classical seven-planet Shadbala and Ashtakavarga calculations (not applicable).

## Timing Windows
Active Jupiter-Saturn periods frame paced responsibility rather than abrupt leaps. Empirical status is not_validated; no probability percentages or composite scores are asserted.
`.trim();

const CLEAN_CAPSULE =
  'Career Clarity Dossier summary for chartVersion v2-p3-001. Tenth house structure indicates methodical leadership and steady growth in systems architecture. Active Jupiter-Saturn periods emphasize paced responsibility. Rahu and Ketu remain excluded from classical seven-planet Shadbala and Ashtakavarga calculations. Empirical status is not_validated and no event probability percentages or scalar composite scores are authorized. Practical agency and real-world obligations always take precedence over timing guidance.';

async function main() {
  // 1. Clean draft -> 0 AutoCorrect calls, 1 verify call
  await test('1. Clean draft publishes directly with 0 AutoCorrect calls and 1 verify_initial call', async () => {
    const calls: VerificationLlmCallParams[] = [];
    const res = await verifyAndAutoCorrectConsultation({
      draftMarkdown: CLEAN_DRAFT,
      groundedEvidenceBrief: 'D1 Lagna: Cancer. 10th house Aries. Jupiter Mahadasha, Saturn Antardasha.',
      deliverables: DEFAULT_DELIVERABLES,
      reportTitle: 'Career Clarity Dossier',
      astrologyMode: 'vedic',
      chartVersion: 'v2-p3-001',
      investigativeMandateText: 'INVESTIGATIVE MANDATE\n- Primary Question: How should I navigate the next 18 months?\n- Required Deliverables: Career Trajectory, Timing Windows',
      priceCredits: 5000,
      isActive: true,
      verifyModel: 'test/verifier-model',
      verifyTemperature: 0.1,
      verifyMaxTokens: 2000,
      completeLlm: async (p) => {
        calls.push(p);
        assert.equal(p.purpose, 'verify');
        assert.ok(p.prompt.includes('How should I navigate the next 18 months?'), 'Mandate must be passed into verifier');
        return {
          text: JSON.stringify({
            passed: true,
            defectsFound: [],
            correctiveInstructions: '',
            reportSummaryCapsule: CLEAN_CAPSULE,
          }),
          model: 'test/verifier-model',
          durationMs: 42,
          promptTokens: 210,
          completionTokens: 90,
          totalTokens: 300,
          costUsd: 0.0015,
        };
      },
    });

    assert.equal(calls.length, 1);
    assert.equal(res.verificationJson.autoCorrected, false);
    assert.equal(res.verificationJson.autoCorrectPasses, 0);
    assert.equal(res.verificationJson.passed, true);
    assert.equal(res.traceStages.length, 1);
    assert.equal(res.traceStages[0].stage, 'verify_initial');
    assert.equal(res.traceStages[0].durationMs, 42);
    assert.equal(res.traceStages[0].requestParams.model, 'test/verifier-model');
    assert.equal(res.overflowLogs.length, 1);
    assert.equal(res.overflowLogs[0].overflowed, false);
  });

  // 2a. Defective draft -> AutoCorrect + renewed independent verification (passes)
  await test('2a. Defective draft triggers AutoCorrect AND renewed verify_post_correction', async () => {
    const stagesSeen: string[] = [];
    const badDraft = `
# Career Clarity Dossier (Vedic)

## Career Trajectory
There is an 88% probability of promotion and an overall score of 82/100.
`.trim();

    const res = await verifyAndAutoCorrectConsultation({
      draftMarkdown: badDraft,
      groundedEvidenceBrief: 'Grounded evidence: Saturn pacing 10th house; Rahu/Ketu Shadbala is null.',
      deliverables: DEFAULT_DELIVERABLES,
      reportTitle: 'Career Clarity Dossier',
      astrologyMode: 'vedic',
      chartVersion: 'v2-p3-002',
      maxAutoCorrectPasses: 1,
      priceCredits: 5000,
      isActive: true,
      verifyModel: 'test/verifier',
      autoCorrectModel: 'test/autocorrect',
      completeLlm: async (p) => {
        stagesSeen.push(p.stage || p.purpose);
        if (p.stage === 'verify_initial') {
          return {
            text: JSON.stringify({
              passed: false,
              defectsFound: [
                { code: 'fabricated_probability', severity: 'critical', message: '88% probability detected' },
              ],
              correctiveInstructions: 'Remove probabilities/scores and add Timing Windows.',
              reportSummaryCapsule: '',
            }),
            promptTokens: 150,
            completionTokens: 80,
            totalTokens: 230,
            costUsd: 0.001,
          };
        }
        if (p.purpose === 'autocorrect') {
          return {
            text: CLEAN_DRAFT,
            promptTokens: 300,
            completionTokens: 200,
            totalTokens: 500,
            costUsd: 0.004,
          };
        }
        return {
          text: JSON.stringify({
            passed: true,
            defectsFound: [],
            reportSummaryCapsule: CLEAN_CAPSULE,
          }),
          promptTokens: 160,
          completionTokens: 70,
          totalTokens: 230,
          costUsd: 0.001,
        };
      },
    });

    assert.deepEqual(stagesSeen, ['verify_initial', 'autocorrect_pass_1', 'verify_post_correction']);
    assert.equal(res.verificationJson.autoCorrected, true);
    assert.equal(res.verificationJson.autoCorrectPasses, 1);
    assert.equal(res.verificationJson.passed, true);
    assert.equal(res.usage.totalTokens, 960);
    assert.equal(res.usage.costUsd, 0.006);
  });

  // 2b. Unresolved critical/major defects after maxAutoCorrectPasses -> throws VERIFICATION_DEFECTS_UNRESOLVED
  await test('2b. Unresolved critical/major defects after maxAutoCorrectPasses fail controlled', async () => {
    let caught: unknown = null;
    try {
      await verifyAndAutoCorrectConsultation({
        draftMarkdown: CLEAN_DRAFT,
        groundedEvidenceBrief: 'Evidence: Mars combust in D9.',
        deliverables: DEFAULT_DELIVERABLES,
        reportTitle: 'Career Clarity Dossier',
        astrologyMode: 'vedic',
        chartVersion: 'v2-p3-003',
        maxAutoCorrectPasses: 1,
        priceCredits: 5000,
        isActive: true,
        completeLlm: async (p) => {
          if (p.purpose === 'verify') {
            return {
              text: JSON.stringify({
                passed: false,
                defectsFound: [
                  { code: 'factual_grounding', severity: 'major', message: 'Still contradicts Mars combustion in D9.' },
                ],
                correctiveInstructions: 'Fix Mars combustion claim.',
              }),
              totalTokens: 100,
            };
          }
          return { text: CLEAN_DRAFT, totalTokens: 150 };
        },
      });
    } catch (err) {
      caught = err;
    }

    assert.ok(caught instanceof VerificationPipelineError);
    assert.equal(caught.code, 'VERIFICATION_DEFECTS_UNRESOLVED');
    assert.equal(caught.details.traceStages.length, 3);
    assert.equal(caught.details.remainingDefects.length, 1);
    assert.equal(caught.details.remainingDefects[0].code, 'factual_grounding');
  });

  // 3. Verifier failure / unparseable JSON retries up to maxVerifierRetries and NEVER publishes unverified
  await test('3. Verifier error / unparseable JSON retries up to maxVerifierRetries and throws VERIFIER_EXECUTION_FAILED', async () => {
    let attempts = 0;
    let caught: unknown = null;
    try {
      await verifyAndAutoCorrectConsultation({
        draftMarkdown: CLEAN_DRAFT,
        groundedEvidenceBrief: 'Evidence brief.',
        deliverables: DEFAULT_DELIVERABLES,
        reportTitle: 'Career Clarity Dossier',
        astrologyMode: 'vedic',
        chartVersion: 'v2-p3-004',
        maxVerifierRetries: 2,
        priceCredits: 5000,
        isActive: true,
        completeLlm: async () => {
          attempts += 1;
          if (attempts === 1) throw new Error('Simulated 502 upstream timeout');
          if (attempts === 2) return { text: 'NOT_VALID_JSON{{{{', totalTokens: 50 };
          return { text: '   ', totalTokens: 20 };
        },
      });
    } catch (err) {
      caught = err;
    }

    assert.equal(attempts, 3, 'Must attempt 1 initial + 2 retries');
    assert.ok(caught instanceof VerificationPipelineError);
    assert.equal(caught.code, 'VERIFIER_EXECUTION_FAILED');
    assert.equal(caught.details.traceStages.length, 3);
    assert.equal(caught.details.traceStages[0].attempt, 1);
    assert.equal(caught.details.traceStages[1].attempt, 2);
    assert.equal(caught.details.traceStages[2].attempt, 3);
    assert.ok(caught.details.traceStages[0].error?.includes('502 upstream timeout'));
  });

  // 4a. Large evidence (>14,000 chars) & draft (>18,000 chars) inside budget -> single call with ZERO slicing
  await test('4a. Large evidence (>14k) and draft (>18k) fit inside budget with ZERO silent truncation', async () => {
    const lateEvidenceMarker = 'LATE_EVIDENCE_MARKER_BEYOND_18K_T06_SATURN_RETURN';
    const lateDraftMarker = 'LATE_DRAFT_MARKER_BEYOND_19K_ACTION_PLAN';
    const largeEvidence =
      '=== CHART A (PRIMARY PROFILE: Ananya) ===\n## D1 Natal\n' +
      'Detailed planetary evidence line for D1 natal placement.\n'.repeat(280) +
      `\n## T06 Temporal Windows\n${lateEvidenceMarker}\n`;
    const largeDraft =
      CLEAN_DRAFT +
      '\n\n' +
      'Additional grounded synthesis paragraph examining real-world career agency and constraints. '.repeat(220) +
      `\n\n${lateDraftMarker}`;

    assert.ok(largeEvidence.length > 14_000, `Expected evidence > 14000, got ${largeEvidence.length}`);
    assert.ok(largeDraft.length > 18_000, `Expected draft > 18000, got ${largeDraft.length}`);

    let capturedPrompt = '';
    const res = await verifyAndAutoCorrectConsultation({
      draftMarkdown: largeDraft,
      groundedEvidenceBrief: largeEvidence,
      deliverables: DEFAULT_DELIVERABLES,
      reportTitle: 'Career Clarity Dossier',
      astrologyMode: 'vedic',
      chartVersion: 'v2-p3-005',
      contextBudgetChars: 120_000,
      completeLlm: async (p) => {
        capturedPrompt = p.prompt;
        return {
          text: JSON.stringify({
            passed: true,
            defectsFound: [],
            reportSummaryCapsule: CLEAN_CAPSULE,
          }),
          totalTokens: 500,
        };
      },
    });

    assert.ok(capturedPrompt.includes(lateEvidenceMarker), 'Evidence past 14,000 chars must NOT be sliced');
    assert.ok(capturedPrompt.includes(lateDraftMarker), 'Draft past 18,000 chars must NOT be sliced');
    assert.equal(res.traceStages.length, 1);
    assert.equal(res.overflowLogs[0].overflowed, false);
    assert.equal(res.overflowLogs[0].totalChunks, 1);
  });

  // 4b. Over budget with multi_pass_section_preserving -> chunks keep Chart A/B headers, adjudicator receives findings, and cannot silently discard contradictions or missing deliverables
  await test('4b. Over-budget evidence partitions by section, preserving Chart A/B headers and preventing silent adjudication discard', async () => {
    const lateMarker = 'CHART_B_LATE_MARKER_T08_PRECISION';
    const chartEvidence = [
      '=== CHART A (PRIMARY PROFILE: Ananya) ===',
      '## D1 Lagna & Houses (Chart A)',
      'Chart A D1 structured evidence line for natal analysis.\n'.repeat(60),
      '## D9 Navamsa (Chart A)',
      'Chart A D9 divisional evidence line for commitment analysis.\n'.repeat(60),
      '=== CHART B (PARTNER PROFILE: Rohan) ===',
      '## D1 Lagna & Houses (Chart B)',
      'Chart B D1 structured evidence line for partner analysis.\n'.repeat(60),
      '## T08 Temporal Window (Chart B)',
      `${lateMarker}\n` + 'Chart B T08 temporal convergence line.\n'.repeat(30),
    ].join('\n\n');

    // Part 1: Chunk findings reach adjudicate_global; resolved non-contradicted partition findings pass cleanly
    const chunkPrompts: string[] = [];
    let adjudicationPromptSeen = '';
    const res = await verifyAndAutoCorrectConsultation({
      draftMarkdown: CLEAN_DRAFT,
      groundedEvidenceBrief: chartEvidence,
      deliverables: DEFAULT_DELIVERABLES,
      reportTitle: 'Synastry Relationship Audit',
      astrologyMode: 'vedic',
      chartVersion: 'A:v2|B:v2',
      contextBudgetChars: 7_500,
      overflowStrategy: 'multi_pass_section_preserving',
      completeLlm: async (p) => {
        if (p.stage?.startsWith('verify_initial_chunk_')) {
          chunkPrompts.push(p.prompt);
          const idx = p.chunkIndex || 1;
          return {
            text: JSON.stringify({
              passed: idx !== 1 && idx !== 2,
              defectsFound:
                idx === 1
                  ? [{ code: 'factual_grounding', severity: 'major', message: 'Defect discovered in chunk 1.' }]
                  : idx === 2
                    ? [{ code: 'coverage_gap', severity: 'minor', message: 'Minor note discovered in chunk 2.' }]
                    : [],
              correctiveInstructions: idx === 1 ? 'Fix chunk 1 defect.' : '',
            }),
            totalTokens: 120,
          };
        }
        if (p.purpose === 'adjudicate') {
          adjudicationPromptSeen = p.prompt;
          return {
            text: JSON.stringify({
              passed: true,
              defectsFound: [],
              reportSummaryCapsule: CLEAN_CAPSULE,
            }),
            totalTokens: 140,
          };
        }
        if (p.purpose === 'autocorrect') {
          return { text: CLEAN_DRAFT, totalTokens: 200 };
        }
        return {
          text: JSON.stringify({
            passed: true,
            defectsFound: [],
            reportSummaryCapsule: CLEAN_CAPSULE,
          }),
          totalTokens: 120,
        };
      },
    });

    assert.ok(chunkPrompts.length >= 2, `Expected >=2 chunks, got ${chunkPrompts.length}`);
    for (const cp of chunkPrompts) {
      assert.ok(cp.includes('=== CHART A (PRIMARY PROFILE: Ananya) ==='), 'Every chunk must preserve Chart A banner');
      assert.ok(cp.includes('=== CHART B (PARTNER PROFILE: Rohan) ==='), 'Every chunk must preserve Chart B banner');
      assert.ok(cp.includes('Career Trajectory'), 'Every chunk must preserve complete draft');
    }
    assert.ok(
      chunkPrompts.some((cp) => cp.includes(lateMarker)),
      'Late Chart B evidence marker must be present in a verification chunk'
    );
    assert.ok(res.overflowLogs[0].overflowed, 'Overflow log must record overflowed=true');
    assert.equal(res.overflowLogs[0].totalChunks, chunkPrompts.length);
    assert.ok(adjudicationPromptSeen.includes('chunk 1'), 'Global adjudicator must receive chunk 1 finding');
    assert.ok(adjudicationPromptSeen.includes('chunk 2'), 'Global adjudicator must receive chunk 2 finding');

    // Part 2: Global adjudicator (initial & post-correction) CANNOT silently discard a genuine material contradiction
    let contradictionAdjudicated = false;
    let contradictionPostAdjudicated = false;
    let contradictionErr: unknown = null;
    try {
      await verifyAndAutoCorrectConsultation({
        draftMarkdown: CLEAN_DRAFT,
        groundedEvidenceBrief: chartEvidence,
        deliverables: DEFAULT_DELIVERABLES,
        reportTitle: 'Synastry Relationship Audit',
        astrologyMode: 'vedic',
        chartVersion: 'A:v2|B:v2',
        contextBudgetChars: 7_500,
        overflowStrategy: 'multi_pass_section_preserving',
        maxAutoCorrectPasses: 1,
        completeLlm: async (p) => {
          if (p.stage?.includes('_chunk_')) {
            const idx = p.chunkIndex || 1;
            return {
              text: JSON.stringify({
                passed: idx !== 1,
                defectsFound: [],
                claimAttributions:
                  idx === 1
                    ? [{ claim: 'Chart A D9 lordship placement contradicts D1 evidence', status: 'contradicted', evidenceSection: 'Chart A D9', rationale: 'Direct contradiction' }]
                    : [{ claim: 'Chart A D9 lordship placement contradicts D1 evidence', status: 'confirmed', evidenceSection: 'Chart B', rationale: 'Cannot erase contradiction' }],
              }),
              totalTokens: 100,
            };
          }
          if (p.stage?.startsWith('autocorrect_pass_')) {
            return { text: CLEAN_DRAFT, totalTokens: 100 };
          }
          if (p.stage === 'adjudicate_global') {
            contradictionAdjudicated = true;
          }
          if (p.stage === 'adjudicate_post_correction') {
            contradictionPostAdjudicated = true;
          }
          // Intentionally misleading adjudicator attempt to approve despite contradiction
          return {
            text: JSON.stringify({
              passed: true,
              defectsFound: [],
              reportSummaryCapsule: CLEAN_CAPSULE,
            }),
            totalTokens: 100,
          };
        },
      });
    } catch (err) {
      contradictionErr = err;
    }
    assert.ok(contradictionAdjudicated, 'Part 2 must actually invoke adjudicate_global');
    assert.ok(contradictionPostAdjudicated, 'Part 2 must actually invoke adjudicate_post_correction');
    assert.ok(contradictionErr instanceof VerificationPipelineError, 'Genuine contradiction must fail publication');
    assert.equal(contradictionErr.code, 'VERIFICATION_DEFECTS_UNRESOLVED');
    assert.ok(
      contradictionErr.details.remainingDefects.some((d) => /contradiction/i.test(d.message)),
      'Forced contradiction blocker must remain in remainingDefects'
    );

    // Part 3: Global adjudicator (initial & post-correction) CANNOT silently discard a genuinely missing required deliverable
    let missingDelivAdjudicated = false;
    let missingDelivErr: unknown = null;
    try {
      await verifyAndAutoCorrectConsultation({
        draftMarkdown: '# Brief Note\n\nGeneral reflection without the required sections.',
        groundedEvidenceBrief: chartEvidence,
        deliverables: DEFAULT_DELIVERABLES,
        reportTitle: 'Synastry Relationship Audit',
        astrologyMode: 'vedic',
        chartVersion: 'A:v2|B:v2',
        contextBudgetChars: 7_500,
        overflowStrategy: 'multi_pass_section_preserving',
        maxAutoCorrectPasses: 1,
        completeLlm: async (p) => {
          if (p.stage?.startsWith('autocorrect_pass_')) {
            return { text: '# Brief Note\n\nStill missing all required sections.', totalTokens: 100 };
          }
          if (p.stage === 'adjudicate_global') {
            missingDelivAdjudicated = true;
          }
          return {
            text: JSON.stringify({
              passed: true,
              defectsFound: [],
              reportSummaryCapsule: CLEAN_CAPSULE,
            }),
            totalTokens: 100,
          };
        },
      });
    } catch (err) {
      missingDelivErr = err;
    }
    assert.ok(missingDelivAdjudicated, 'Part 3 must actually invoke adjudicate_global');
    assert.ok(missingDelivErr instanceof VerificationPipelineError, 'Missing required deliverable must fail publication even if adjudicator returns passed: true');
    assert.equal(missingDelivErr.code, 'VERIFICATION_DEFECTS_UNRESOLVED');
    assert.ok(
      missingDelivErr.details.remainingDefects.some((d) => d.code === 'missing_deliverable'),
      'Deterministic missing_deliverable blocker must remain in remainingDefects'
    );
  });

  // 4c. Over budget with fail_overflow -> throws VERIFIER_CONTEXT_OVERFLOW
  await test('4c. Over-budget evidence with fail_overflow throws VERIFIER_CONTEXT_OVERFLOW', async () => {
    const bigEvidence = 'Evidence line for overflow test.\n'.repeat(300);
    let caught: unknown = null;
    try {
      await verifyAndAutoCorrectConsultation({
        draftMarkdown: CLEAN_DRAFT,
        groundedEvidenceBrief: bigEvidence,
        deliverables: DEFAULT_DELIVERABLES,
        reportTitle: 'Career Clarity Dossier',
        astrologyMode: 'vedic',
        chartVersion: 'v2-p3-006',
        contextBudgetChars: 4_500,
        overflowStrategy: 'fail_overflow',
        completeLlm: async () => {
          throw new Error('Should not call LLM on fail_overflow');
        },
      });
    } catch (err) {
      caught = err;
    }

    assert.ok(caught instanceof VerificationPipelineError);
    assert.equal(caught.code, 'VERIFIER_CONTEXT_OVERFLOW');
    assert.equal(caught.details.overflowLogs[0].overflowed, true);
    assert.equal(caught.details.overflowLogs[0].strategy, 'fail_overflow');
  });

  // 5a. Complete processReportOrderWithDeps trace capture + secret redaction WITHOUT truncation
  await test('5a. Worker captures complete un-truncated ReportOrderTrace with operational secrets redacted', async () => {
    const prevKey = process.env.OPENROUTER_API_KEY;
    const fakeSecret = 'sk-or-v1-testsecretkey9988776655443322';
    process.env.OPENROUTER_API_KEY = fakeSecret;

    try {
      const profileA = makeMinimalProfile('prof_a', 'Ananya Rao');
      const profileB = makeMinimalProfile('prof_b', 'Rohan Mehta');
      const hugeNatalMarker = 'UNTRUNCATED_NATAL_EVIDENCE_END_MARKER_24000';
      const hugeNatal =
        '# Micro CI Natal Evidence\n' +
        'Planetary dignity and Ashtakavarga detail line.\n'.repeat(420) +
        `\n${hugeNatalMarker}`;
      assert.ok(hugeNatal.length > 20_000);

      const savedTraces: ReportOrderTrace[] = [];
      const orderUpdates: Array<Record<string, unknown>> = [];
      const refunds: number[] = [];

      const order: ReportOrderRecord = {
        id: 'ord_trace_full',
        user_id: 'user_p3',
        profile_id: 'prof_a',
        partner_profile_id: 'prof_b',
        report_catalog_id: 'cat_synastry',
        astrology_mode: 'vedic',
        user_questions: `Evaluate compatibility with Bearer eyFakeTokenValue12345 and ${fakeSecret}`,
        credits_charged: 8000,
        status: 'queued',
      };

      const catalog: ReportCatalogRecord = {
        id: 'cat_synastry',
        slug: 'synastry-deep',
        name: 'Synastry Deep Investigation',
        category: 'Relationships',
        price_credits: 8000,
        is_active: true,
        customer_question: 'How do our charts interact over the next two years?',
        deliverables_json: DEFAULT_DELIVERABLES,
        ci_config_json: {
          sheetMode: 'domain',
          domain: 'relationships',
          includeTemporal: true,
          executionStrategy: 'unified',
          specialistModifiers: ['aci_spec_rel'],
          reportPromptSlugs: ['report_synastry_extra'],
        },
      };

      const toolkitRepo = createInMemoryToolkitRepository([]);
      const adapter: ReportWorkerPersistenceAdapter = {
        isLlmConfigured: async () => true,
        getOrder: async () => order,
        getProfile: async (id) => (id === 'prof_b' ? profileB : profileA),
        getCatalogItem: async () => catalog,
        getUser: async () => ({ id: 'user_p3', email: 'ananya@example.com', full_name: 'Ananya Rao' }),
        updateOrder: async (_id, fields) => {
          orderUpdates.push(fields);
        },
        refundCredits: async ({ amount }) => {
          refunds.push(amount);
        },
        getToolkitRepository: () => toolkitRepo,
        loadReportMarkdownSheet: async () => ({
          mode: 'domain',
          domain: 'relationships',
          markdown: hugeNatal,
          natalMarkdown: hugeNatal,
          temporalMarkdown: '## Temporal T06\nJupiter-Venus window.',
          bundleHash: 'bundle_hash_abc',
          bundleVersion: 'bundle_v2',
          includesTemporal: true,
        }),
        getGlobalSettings: async () => ({
          ...DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS,
          verification_mode: 'full_llm_verify_autocorrect',
          trace_retention_days: 90,
        }),
        resolveMasterPrompt: async (slug) => {
          if (!slug) return makeFoundPrompt('none', '');
          return makeFoundPrompt(slug, `VERBATIM_PROMPT_BODY_FOR_${slug}_FULL_TEXT`);
        },
        getTransitsText: async () => 'Daily Gochar Transit Summary',
        getRuntimeConfig: async () => ({ consultationModel: 'test/main-model', reportPassMaxTokens: 4096 }),
        resolveRecipe: async () => null,
        resolvePromptBodies: async (slugs) => {
          const out: Record<string, string> = {};
          for (const s of slugs) out[s] = `VERBATIM_REPORT_ONLY_MODIFIER_${s}`;
          return out;
        },
        completeLlmPass: async () => 'unused',
        completeLlmPassWithUsage: async ({ purpose }) => {
          if (purpose === 'verify') {
            return {
              text: JSON.stringify({
                passed: true,
                defectsFound: [],
                reportSummaryCapsule: CLEAN_CAPSULE,
              }),
              model: 'test/verifier-override',
              durationMs: 55,
              promptTokens: 400,
              completionTokens: 120,
              totalTokens: 520,
              costUsd: 0.0025,
            };
          }
          return {
            text: CLEAN_DRAFT,
            model: 'test/main-model',
            durationMs: 140,
            promptTokens: 900,
            completionTokens: 300,
            totalTokens: 1200,
            costUsd: 0.006,
          };
        },
        generateFollowups: async () => ['Explore Jupiter-Venus timing window'],
        buildAndUploadPdf: async () => {},
        scheduleBackgroundTask: () => {},
        createReportFollowupConversation: async () => 'convo_p3_1',
        sendReadyEmail: async () => {},
        saveOrderTrace: async (trace) => {
          savedTraces.push(trace);
        },
      };

      const runRes = await processReportOrderWithDeps('ord_trace_full', adapter);
      assert.equal(runRes.ok, true);
      assert.equal(refunds.length, 0);
      assert.ok(savedTraces.length >= 1, 'At least one trace snapshot must be saved');
      const finalTraces = savedTraces.filter((t) => t.isFinal === true);
      assert.equal(finalTraces.length, 1, 'Exactly one terminal final trace (isFinal=true) must be persisted');
      const intermediateTraces = savedTraces.slice(0, -1);
      for (const it of intermediateTraces) {
        assert.equal(it.isFinal, false, 'Incremental live traces must remain non-final');
        assert.notEqual(it.finalStatus, 'completed', 'Intermediate trace must not mark completed prematurely');
        const itSerialized = JSON.stringify(it);
        assert.ok(!itSerialized.includes(fakeSecret), 'Intermediate live traces must redact OPENROUTER_API_KEY');
        assert.ok(!itSerialized.includes('eyFakeTokenValue12345'), 'Intermediate live traces must redact Bearer token');
      }

      const trace = savedTraces[savedTraces.length - 1];
      assert.equal(trace.isFinal, true, 'Last saved trace must be the terminal final trace');
      assert.equal(trace.schemaVersion, 'ic_order_trace.1.0');
      assert.equal(trace.finalStatus, 'completed');
      assert.ok(typeof trace.consultationRef === 'string' && trace.consultationRef.startsWith('CC-'), 'Final trace must propagate consultationRef');
      assert.equal(trace.profileSnapshots.chartA.name, 'Ananya Rao');
      assert.equal(trace.profileSnapshots.chartB?.name, 'Rohan Mehta');
      assert.ok(trace.evidencePayload.combinedMarkdown.includes(hugeNatalMarker), 'Evidence must NOT be truncated in trace');
      assert.ok(
        trace.promptAssembly.assembledSystemPrompt.includes(
          `VERBATIM_PROMPT_BODY_FOR_${DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS.master_prompt_slug}_FULL_TEXT`
        ),
        'Assembled system prompt must include verbatim master prompt body'
      );
      assert.ok(
        trace.promptAssembly.components.some((c) => c.body.includes('VERBATIM_PROMPT_BODY_FOR_aci_general_FULL_TEXT')),
        'Prompt components must carry verbatim bodies'
      );
      assert.equal(trace.promptAssembly.reportOnlyModifiers.length, 1);
      assert.equal(trace.promptAssembly.reportOnlyModifiers[0].body, 'VERBATIM_REPORT_ONLY_MODIFIER_report_synastry_extra');
      assert.equal(trace.stages.length, 2);
      assert.equal(trace.stages[0].stage, 'primary_pass_1');
      assert.equal(trace.stages[1].stage, 'verify_initial');
      assert.equal(trace.metrics.totalTokens, 1720);
      assert.equal(trace.metrics.costUsd, 0.0085);

      const serialized = JSON.stringify(trace);
      assert.ok(!serialized.includes(fakeSecret), 'OPENROUTER_API_KEY must be redacted');
      assert.ok(!serialized.includes('eyFakeTokenValue12345'), 'Bearer token must be redacted');
      assert.ok(serialized.includes('[REDACTED_KEY]') || serialized.includes('[REDACTED_OPENROUTER_API_KEY]'));
      assert.ok(serialized.includes('Bearer [REDACTED]'));

      const retentionMs = Date.parse(trace.retentionExpiresAt) - Date.parse(trace.capturedAt);
      const retentionDays = retentionMs / 86_400_000;
      assert.ok(retentionDays > 89 && retentionDays < 91, `Expected ~90d retention, got ${retentionDays}`);
      assert.ok(orderUpdates.some((u) => u.status === 'completed'));
    } finally {
      if (prevKey === undefined) delete process.env.OPENROUTER_API_KEY;
      else process.env.OPENROUTER_API_KEY = prevKey;
    }
  });

  // 5b. Worker failure during verification triggers refund AND persists failed trace
  await test('5b. Worker verifier exhaustion refunds credits and persists failed trace', async () => {
    const profileA = makeMinimalProfile('prof_a', 'Ananya Rao');
    const savedTraces: ReportOrderTrace[] = [];
    const refunds: number[] = [];

    const adapter: ReportWorkerPersistenceAdapter = {
      isLlmConfigured: async () => true,
      getOrder: async () => ({
        id: 'ord_trace_fail',
        user_id: 'user_p3',
        profile_id: 'prof_a',
        report_catalog_id: 'cat_career',
        astrology_mode: 'vedic',
        credits_charged: 5000,
        status: 'queued',
      }),
      getProfile: async () => profileA,
      getCatalogItem: async () => ({
        id: 'cat_career',
        name: 'Career Audit',
        category: 'Career',
        price_credits: 5000,
        is_active: true,
        deliverables_json: DEFAULT_DELIVERABLES,
      }),
      getUser: async () => ({ id: 'user_p3', email: 'ananya@example.com' }),
      updateOrder: async () => {},
      refundCredits: async ({ amount }) => {
        refunds.push(amount);
      },
      getToolkitRepository: () => createInMemoryToolkitRepository([]),
      getGlobalSettings: async () => ({
        ...DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS,
        verification_mode: 'full_llm_verify_autocorrect',
        max_verifier_retries: 1,
      }),
      resolveMasterPrompt: async (slug) => makeFoundPrompt(slug || 'default', 'body'),
      getTransitsText: async () => '',
      getRuntimeConfig: async () => ({ consultationModel: 'test/main', reportPassMaxTokens: 2048 }),
      resolveRecipe: async () => null,
      resolvePromptBodies: async () => ({}),
      completeLlmPass: async () => 'unused',
      completeLlmPassWithUsage: async ({ purpose }) => {
        if (purpose === 'verify') {
          throw new Error('Upstream verifier 503');
        }
        return { text: CLEAN_DRAFT, totalTokens: 500, costUsd: 0.003 };
      },
      generateFollowups: async () => [],
      buildAndUploadPdf: async () => {},
      createReportFollowupConversation: async () => null,
      sendReadyEmail: async () => {},
      saveOrderTrace: async (t) => {
        savedTraces.push(t);
      },
    };

    const runRes = await processReportOrderWithDeps('ord_trace_fail', adapter);
    assert.equal(runRes.ok, false);
    assert.equal(runRes.errorCode, 'VERIFIER_EXECUTION_FAILED');
    assert.deepEqual(refunds, [5000], 'Credits must be refunded when verification fails');
    assert.ok(savedTraces.length >= 1, 'Failed trace must be persisted');
    const finalFailTraces = savedTraces.filter((t) => t.isFinal === true);
    assert.equal(finalFailTraces.length, 1, 'Exactly one terminal failed trace (isFinal=true) must be persisted');
    for (const it of savedTraces.slice(0, -1)) {
      assert.equal(it.isFinal, false, 'Incremental live traces must remain non-final');
    }
    const finalFailTrace = savedTraces[savedTraces.length - 1];
    assert.equal(finalFailTrace.isFinal, true, 'Last saved trace must be the terminal failed trace');
    assert.equal(finalFailTrace.finalStatus, 'failed');
    assert.equal(finalFailTrace.errorCode, 'VERIFIER_EXECUTION_FAILED');
    assert.ok(typeof finalFailTrace.consultationRef === 'string' && finalFailTrace.consultationRef.startsWith('CC-'), 'Failed trace must propagate consultationRef');
    assert.equal(finalFailTrace.stages.length, 3, '1 primary pass + 2 failed verify attempts');
  });

  // 6. Customer-facing isolation & Admin route hardening checks
  await test('6. reports.ts never exposes report_order_traces; adminInstantClarity.ts protects trace & download behind requireAdmin', async () => {
    const reportsSrc = fs.readFileSync(path.resolve('server/routes/reports.ts'), 'utf8');
    assert.ok(!reportsSrc.includes('report_order_traces'), 'Customer-facing reports.ts must never access report_order_traces');

    const adminSrc = fs.readFileSync(path.resolve('server/routes/adminInstantClarity.ts'), 'utf8');
    assert.ok(adminSrc.includes('router.use(requireAuth, requireAdmin)'), 'adminInstantClarity must enforce requireAuth + requireAdmin');
    assert.ok(adminSrc.includes("router.get('/orders/:id/trace'"), 'Missing GET /orders/:id/trace');
    assert.ok(adminSrc.includes("router.get('/orders/:id/trace/download'"), 'Missing GET /orders/:id/trace/download');
    assert.ok(adminSrc.includes('Content-Disposition'), 'Download endpoint must set Content-Disposition attachment header');
    assert.ok(adminSrc.includes('scrubReportOrderTraceSecrets'), 'Admin trace endpoints must scrub operational secrets');

    // Direct secret scrubbing unit check (no truncation on >20k string)
    const longValue = 'X'.repeat(21_000) + ' Authorization: Bearer abc.def.ghi sk-or-v1-secret1234567890';
    const scrubbed = scrubReportOrderTraceSecrets({ body: longValue, authorization: 'secret' });
    assert.equal(scrubbed.authorization, '[REDACTED]');
    assert.ok(scrubbed.body.length > 21_000, 'Secret scrubbing must never truncate long payloads');
    assert.ok(!scrubbed.body.includes('abc.def.ghi'));
    assert.ok(!scrubbed.body.includes('sk-or-v1-secret1234567890'));
  });

  console.log(`\nPhase 3 verification complete: ${passed} passed, ${failed} failed.`);
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
```
<!-- SCRIPT_SOURCE_END path="scripts/verifyInstantClarityVerificationAndTrace.ts" bytes="37548" -->

### [S2-12] `scripts/verifyInstantClarityVerifierFixes.ts` (`ON_DEMAND`)
**Bytes:** `37,717` | **Lines:** `942` | **SHA-256:** `9b16cac7fad9eb27dc544e4b560810cd82e99765b2002941381add6ae7acc37a`

<!-- SCRIPT_SOURCE_START path="scripts/verifyInstantClarityVerifierFixes.ts" anchor="S2-12" tier="ON_DEMAND" sha256="9b16cac7fad9eb27dc544e4b560810cd82e99765b2002941381add6ae7acc37a" bytes="37717" lines="942" line_endings="LF" trailing_newline="true" utf8_bom="false" fence="```" -->
```ts
/**
 * Instant Clarity — Targeted Offline Verification Suite for:
 *  - Verifier & AutoCorrect output-truncation detection & failure-aware retry/escalation
 *  - Concise verifier JSON contract & deterministic fallback capsule
 *  - Post-correction re-verification truncation inheritance
 *  - Compact PII-free Diagnostic Summary export & terminal vs published immutability distinction
 *  - Zero node:* imports in pure Web-Standard modules
 *
 * Run: npx tsx scripts/verifyInstantClarityVerifierFixes.ts
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  AUTOCORRECT_ADAPTIVE_CEILING,
  buildReportOrderDiagnosticSummary,
  clampTokenBudgetToModel,
  DEFAULT_AUTOCORRECT_MAX_TOKENS,
  DEFAULT_COMPREHENSIVE_SYNTHESIS_MAX_TOKENS,
  DEFAULT_EDITORIAL_SYNTHESIS_MAX_TOKENS,
  DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS,
  DEFAULT_POST_CORRECTION_VERIFICATION_MAX_TOKENS,
  DEFAULT_PRIMARY_SYNTHESIS_MAX_TOKENS,
  DEFAULT_VERIFICATION_MAX_TOKENS,
  resolveEffectiveInstantClarityConfig,
  resolveModelOutputTokenLimit,
  SYNTHESIS_ADAPTIVE_CEILING,
  VERIFIER_ADAPTIVE_CEILING,
  type ReportOrderTrace,
} from '../lib/instantClaritySchema';
import {
  AUTOCORRECT_ESCALATION_HARD_CAP,
  computeAdaptiveAutoCorrectMaxTokens,
  computeAdaptiveVerificationMaxTokens,
  computeEscalatedAutoCorrectMaxTokens,
  computeEscalatedSynthesisMaxTokens,
  computeEscalatedVerifierMaxTokens,
  DEFAULT_AUTOCORRECT_MAX_OUTPUT_TOKENS,
  DEFAULT_POST_VERIFY_MAX_OUTPUT_TOKENS,
  DEFAULT_VERIFY_MAX_OUTPUT_TOKENS,
  isFinishReasonTruncated,
  looksLikeTruncatedJson,
  VERIFIER_ESCALATION_HARD_CAP,
  VerificationPipelineError,
  verifyAndAutoCorrectConsultation,
  type VerificationLlmCallParams,
} from '../server/services/instantClarityVerification';

let passed = 0;
let failed = 0;

async function test(name: string, fn: () => Promise<void> | void) {
  try {
    await fn();
    passed += 1;
    console.log(`PASS  ${name}`);
  } catch (err) {
    failed += 1;
    console.error(`FAIL  ${name}`);
    console.error(err instanceof Error ? err.stack || err.message : err);
  }
}

const CLEAN_DRAFT = `# Executive Synthesis
Your natal 7th house dynamics point to measured relational commitments maturing over Saturn and Venus sub-periods.

## Timing Windows
Between late 2026 and mid-2027, transit factors support deliberate conversation and clearer boundaries. Practical circumstances and personal readiness govern decisions.

## Practical Guidance
Focus on steady communication, financial alignment, and realistic timelines. This analysis is grounded in deterministic chart calculations and is not empirically validated predictive certainty.`;

const DELIVERABLES = [
  {
    id: 'exec_synth',
    title: 'Executive Synthesis',
    description: 'Core relational synthesis',
    required_for_verifier: true,
  },
  {
    id: 'timing',
    title: 'Timing Windows',
    description: 'Major timing periods',
    required_for_verifier: true,
  },
  {
    id: 'guidance',
    title: 'Practical Guidance',
    description: 'Grounded recommendations',
    required_for_verifier: true,
  },
];

function makeBaseTrace(overrides: Partial<ReportOrderTrace> = {}): ReportOrderTrace {
  const effective = resolveEffectiveInstantClarityConfig(
    DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS,
    null,
    { astrologyMode: 'vedic', hasSynastry: false }
  );
  return {
    schemaVersion: 'ic_order_trace.1.0',
    orderId: '9b7c4cbf-0000-0000-0000-000000000001',
    userId: 'user-secret-uuid-1234',
    productId: 'prod-1',
    productSlug: 'custom-consultation-template',
    productName: 'Custom Consultation',
    astrologyMode: 'vedic',
    capturedAt: '2026-12-25T00:00:00.000Z',
    retentionExpiresAt: '2027-03-25T00:00:00.000Z',
    finalStatus: 'failed',
    isFinal: true,
    lifecycleState: 'refunded',
    costIsPartial: false,
    costDisplayState: 'final',
    verificationState: 'skipped',
    errorCode: 'VERIFIER_EXECUTION_FAILED',
    errorMessage:
      'Independent verifier output was truncated (finish_reason=length, maxTokens=2400) contact user@example.com at 28.6139, 77.2090.',
    failureClassification: 'output_truncated',
    consultationRef: 'CC-TEST1234ABCD',
    dispatchState: 'sent',
    dispatchAttempts: 1,
    attemptNumber: 1,
    investigativeMandate: {
      structured: { question: 'PRIVATE_USER_QUESTION_DO_NOT_EXPORT' },
      text: 'PRIVATE_MANDATE_TEXT_DO_NOT_EXPORT',
    },
    profileSnapshots: {
      chartA: {
        id: 'profile-secret-a',
        name: 'Alice SecretName',
        shortName: 'Alice',
        birthDate: '1992-05-14',
        birthTime: '08:42',
        birthCity: 'Jaipur',
        birthState: 'Rajasthan',
        birthCountry: 'India',
        latitude: 26.9124,
        longitude: 75.7873,
        timezoneOffset: 5.5,
        updatedAt: '2026-12-01T00:00:00.000Z',
        analyticalUpdatedAt: '2026-12-01T00:00:00.000Z',
      },
      chartB: null,
    },
    resolvedConfig: {
      globalDefaults: {
        ...DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS,
        verification_max_output_tokens: 2400,
      },
      productOverrides: null,
      effective: {
        ...effective.effective,
        verification: {
          ...effective.effective.verification,
          maxOutputTokens: 2400,
        },
      },
      sources: effective.sources,
      runtimeModels: {
        baseModel: 'google/gemini-2.5-flash',
        verifyModel: 'google/gemini-2.5-flash',
        autoCorrectModel: 'google/gemini-2.5-flash',
      },
    },
    promptAssembly: {
      totalChars: 80000,
      totalApproxTokens: 20000,
      assembledSystemPrompt: 'TOP_SECRET_SYSTEM_PROMPT_BODY',
      assembledUserPrompt: 'TOP_SECRET_USER_PROMPT_BODY',
      components: [],
      reportOnlyModifiers: [],
      legacyPinnedDirectiveText: null,
    },
    evidencePayload: {
      sourcePipeline: 'ci_ti_v2',
      mode: 'vedic',
      domain: 'general',
      sheetMode: 'domain',
      sheetSource: 'canonical',
      includeTemporal: true,
      chartVersion: 'v2.1.0',
      partnerChartVersion: null,
      k10Hash: 'k10hash',
      t08Hash: 't08hash',
      partnerK10Hash: null,
      partnerT08Hash: null,
      natalChars: 30000,
      temporalChars: 20000,
      combinedChars: 50000,
      combinedMarkdown: 'MASSIVE_CI_TI_EVIDENCE_PAYLOAD_'.repeat(500),
      natalMarkdown: 'MASSIVE_NATAL_PAYLOAD_'.repeat(300),
      temporalMarkdown: 'MASSIVE_TEMPORAL_PAYLOAD_'.repeat(300),
      partnerMarkdown: null,
      transitsText: 'MASSIVE_TRANSITS_TEXT_'.repeat(200),
      overflowLog: [],
    },
    stages: [
      {
        stage: 'primary_synthesis_1',
        purpose: 'synthesis',
        attempt: 1,
        chunkIndex: null,
        totalChunks: null,
        requestParams: {
          model: 'google/gemini-2.5-flash',
          temperature: 0.4,
          reasoningEffort: 'none',
          disableReasoning: true,
          maxTokens: 4800,
          jsonMode: false,
        },
        systemPrompt: 'SECRET_SYNTH_SYS_PROMPT',
        userPrompt: 'SECRET_SYNTH_USER_PROMPT',
        rawResponse: 'FULL_DRAFT_REPORT_BODY_'.repeat(400),
        parsedJson: null,
        durationMs: 25000,
        promptTokens: 59551,
        completionTokens: 4625,
        totalTokens: 64176,
        costUsd: 0.0085,
        error: null,
        startedAt: '2026-12-25T00:00:00.000Z',
        completedAt: '2026-12-25T00:00:25.000Z',
        status: 'completed',
        cachedTokens: 20000,
        reasoningTokens: 0,
        finishReason: 'stop',
      },
      {
        stage: 'verify_initial',
        purpose: 'verify',
        attempt: 1,
        chunkIndex: null,
        totalChunks: null,
        requestParams: {
          model: 'google/gemini-2.5-flash',
          temperature: 0.1,
          reasoningEffort: 'none',
          disableReasoning: true,
          maxTokens: 2400,
          jsonMode: true,
        },
        systemPrompt: 'SECRET_VERIF_SYS_PROMPT',
        userPrompt: 'SECRET_VERIF_USER_PROMPT',
        rawResponse: '{"passed":false,"defectsFound":[',
        parsedJson: null,
        durationMs: 9000,
        promptTokens: 31184,
        completionTokens: 2400,
        totalTokens: 33584,
        costUsd: 0.0019,
        error: 'Independent verifier output was truncated (finish_reason=length, maxTokens=2400)',
        startedAt: '2026-12-25T00:00:25.000Z',
        completedAt: '2026-12-25T00:00:34.000Z',
        status: 'failed',
        cachedTokens: 14000,
        reasoningTokens: 0,
        finishReason: 'length',
        normalizedErrorCode: 'VERIFIER_OUTPUT_TRUNCATED',
        failureKind: 'output_truncated',
      },
    ],
    deterministicFindings: {
      initial: {
        passed: true,
        checksRun: ['prob', 'composite'],
        defectsFound: [],
        deliverablesCovered: ['exec_synth'],
        deliverablesMissing: [],
      },
      final: {
        passed: true,
        checksRun: ['prob', 'composite'],
        defectsFound: [],
        deliverablesCovered: ['exec_synth'],
        deliverablesMissing: [],
      },
    },
    defectsFound: [],
    remainingDefects: [],
    autoCorrected: false,
    autoCorrectPasses: 0,
    verifierRan: false,
    finalMarkdown: null,
    reportSummaryCapsule: null,
    metrics: {
      promptTokens: 90735,
      completionTokens: 7025,
      totalTokens: 97760,
      synthesisPasses: 1,
      verificationCalls: 1,
      costUsd: 0.0104,
      totalDurationMs: 34000,
      cachedTokens: 34000,
      reasoningTokens: 0,
    },
    privacyMetadata: {
      exportMode: 'full_admin',
      redactedCategories: [],
      secretRedactionApplied: true,
      containsSensitiveConsultationData: true,
    },
    checkpointInventory: {
      hasStepOutputs: true,
      stepOutputsCount: 1,
      stepOutputsByteSize: 18500,
      checkpointType: 'phase02_structured',
      primaryStepsValid: true,
      primaryCompletedCount: 1,
      expectedPrimarySteps: 1,
      hasAutoCorrectedDraft: false,
      autoCorrectPasses: 0,
      savedStages: [],
    },
    reconciliation: {
      status: 'refunded',
      chargeMatchConfidence: 'exact_fk',
      refundMatchConfidence: 'exact_fk',
      chargeTxId: 'tx-charge-secret-1',
      chargeReferenceId: 'order:9b7c4cbf',
      refundTxId: 'tx-refund-secret-1',
      creditsCharged: 5000,
      expectedNetCredits: 0,
      matchedChargeAmount: -5000,
      matchedRefundAmount: 5000,
      batchId: null,
      batchSiblingCount: null,
      batchTotalCredits: null,
      batchRefundedCredits: null,
      ambiguousCandidateCount: 0,
      transactions: [],
      notes: [],
    },
    orderMeta: {
      batchId: null,
      chargeTxId: 'tx-charge-secret-1',
      chargeReferenceId: 'order:9b7c4cbf',
      refundTxId: 'tx-refund-secret-1',
      recoveryHold: false,
      recoveryHoldReason: null,
      recoveryHoldAt: null,
      isTestOrder: false,
      creditsCharged: 5000,
      refundedAt: '2026-12-25T00:01:00.000Z',
      attemptCount: 1,
      maxAttempts: 3,
      leaseOwner: null,
      leaseExpiresAt: null,
      lastHeartbeatAt: null,
      lastProgressAt: '2026-12-25T00:00:34.000Z',
      queuedAt: '2026-12-24T23:59:58.000Z',
      dispatchedAt: '2026-12-24T23:59:59.000Z',
      stageKey: 'verify_failed',
      stageStartedAt: '2026-12-25T00:00:00.000Z',
      progressStep: 'Verification failed',
      linkedConversationId: 'conv-secret-1',
      createdAt: '2026-12-24T23:59:58.000Z',
      completedAt: null,
    },
    ...overrides,
  };
}

async function main() {
  await test('approved starting output budgets & adaptive ceilings match across schema and verifier', () => {
    assert.equal(DEFAULT_PRIMARY_SYNTHESIS_MAX_TOKENS, 16_384);
    assert.equal(DEFAULT_COMPREHENSIVE_SYNTHESIS_MAX_TOKENS, 24_576);
    assert.equal(DEFAULT_EDITORIAL_SYNTHESIS_MAX_TOKENS, 16_384);
    assert.equal(DEFAULT_VERIFICATION_MAX_TOKENS, 8_192);
    assert.equal(DEFAULT_POST_CORRECTION_VERIFICATION_MAX_TOKENS, 8_192);
    assert.equal(DEFAULT_AUTOCORRECT_MAX_TOKENS, 16_384);
    assert.equal(SYNTHESIS_ADAPTIVE_CEILING, 32_768);
    assert.equal(VERIFIER_ADAPTIVE_CEILING, 16_384);
    assert.equal(AUTOCORRECT_ADAPTIVE_CEILING, 32_768);

    assert.equal(DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS.default_max_output_tokens, 16_384);
    assert.equal(DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS.comprehensive_max_output_tokens, 24_576);
    assert.equal(DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS.editorial_synthesis_max_output_tokens, 16_384);
    assert.equal(DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS.verification_max_output_tokens, 8_192);
    assert.equal(DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS.post_correction_verification_max_output_tokens, 8_192);
    assert.equal(DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS.autocorrect_max_output_tokens, 16_384);

    assert.equal(DEFAULT_VERIFY_MAX_OUTPUT_TOKENS, 8_192);
    assert.equal(DEFAULT_POST_VERIFY_MAX_OUTPUT_TOKENS, 8_192);
    assert.equal(DEFAULT_AUTOCORRECT_MAX_OUTPUT_TOKENS, 16_384);
    assert.equal(VERIFIER_ESCALATION_HARD_CAP, 16_384);
    assert.equal(AUTOCORRECT_ESCALATION_HARD_CAP, 32_768);

    assert.equal(computeEscalatedSynthesisMaxTokens(16_384), 24_576);
    assert.equal(computeEscalatedSynthesisMaxTokens(24_576), 32_768);
    assert.equal(computeEscalatedSynthesisMaxTokens(32_768), 32_768);

    assert.equal(computeEscalatedVerifierMaxTokens(2_400), 6_496);
    assert.equal(computeEscalatedVerifierMaxTokens(4_800), 9_600);
    assert.equal(computeEscalatedVerifierMaxTokens(8_192), VERIFIER_ESCALATION_HARD_CAP);
    assert.equal(computeEscalatedVerifierMaxTokens(VERIFIER_ESCALATION_HARD_CAP), VERIFIER_ESCALATION_HARD_CAP);

    assert.equal(computeEscalatedAutoCorrectMaxTokens(4_800), 12_992);
    assert.equal(computeEscalatedAutoCorrectMaxTokens(16_384), 24_576);
    assert.equal(computeEscalatedAutoCorrectMaxTokens(24_576), AUTOCORRECT_ESCALATION_HARD_CAP);
    assert.equal(computeEscalatedAutoCorrectMaxTokens(AUTOCORRECT_ESCALATION_HARD_CAP), AUTOCORRECT_ESCALATION_HARD_CAP);
  });

  await test('truncation helpers detect finish_reason variants and unclosed JSON', () => {
    assert.equal(isFinishReasonTruncated('length'), true);
    assert.equal(isFinishReasonTruncated('max_tokens'), true);
    assert.equal(isFinishReasonTruncated('max_output_tokens'), true);
    assert.equal(isFinishReasonTruncated('incomplete'), true);
    assert.equal(isFinishReasonTruncated('stop'), false);
    assert.equal(isFinishReasonTruncated(null), false);
    assert.equal(looksLikeTruncatedJson('{"passed": false, "defectsFound": [{"code": "foo"'), true);
    assert.equal(looksLikeTruncatedJson('{"passed": true, "defectsFound": [], "correctiveInstructions": "", "reportSummaryCapsule": ""}'), false);
    assert.equal(looksLikeTruncatedJson('NOT_VALID_JSON{{{{'), false);
  });

  await test('verifier escalates maxTokens on finish_reason=length and succeeds without repeating 2400', async () => {
    const seenMaxTokens: number[] = [];
    const seenPrompts: string[] = [];
    const result = await verifyAndAutoCorrectConsultation({
      draftMarkdown: CLEAN_DRAFT,
      groundedEvidenceBrief: 'Grounded chart facts: Saturn in 7th house, Venus sub-period 2026-2027.',
      deliverables: DELIVERABLES,
      reportTitle: 'Custom Consultation',
      astrologyMode: 'vedic',
      chartVersion: 'v2.1.0',
      verifyMaxTokens: 2400,
      maxVerifierRetries: 2,
      completeLlm: async (p: VerificationLlmCallParams) => {
        seenMaxTokens.push(p.maxTokens);
        seenPrompts.push(p.prompt);
        if (seenMaxTokens.length === 1) {
          return {
            text: '{"passed":false,"defectsFound":[{"code":"coverage_gap"',
            finishReason: 'length',
            promptTokens: 31184,
            completionTokens: 2400,
            totalTokens: 33584,
            costUsd: 0.002,
          };
        }
        return {
          text: JSON.stringify({
            passed: true,
            defectsFound: [],
            correctiveInstructions: '',
            reportSummaryCapsule: '',
          }),
          finishReason: 'stop',
          promptTokens: 31184,
          completionTokens: 180,
          totalTokens: 31364,
          costUsd: 0.001,
        };
      },
    });
    assert.deepEqual(seenMaxTokens, [2400, 6496]);
    assert.ok(seenPrompts[1].includes('OUTPUT TRUNCATION RECOVERY'));
    assert.equal(result.traceStages[0].failureKind, 'output_truncated');
    assert.equal(result.traceStages[0].normalizedErrorCode, 'VERIFIER_OUTPUT_TRUNCATED');
    assert.equal(result.traceStages[0].requestParams.maxTokens, 2400);
    assert.equal(result.traceStages[1].requestParams.maxTokens, 6496);
    assert.equal(result.verificationJson.passed, true);
    // Fallback capsule guarantees grounded summary when verifier returns empty capsule
    assert.ok(result.reportSummaryCapsule.includes('v2.1.0'));
  });

  await test('verifier stops immediately when already at hard cap (zero identical truncation retries)', async () => {
    let calls = 0;
    let caught: VerificationPipelineError | null = null;
    try {
      await verifyAndAutoCorrectConsultation({
        draftMarkdown: CLEAN_DRAFT,
        groundedEvidenceBrief: 'Grounded chart facts.',
        deliverables: DELIVERABLES,
        reportTitle: 'Custom Consultation',
        astrologyMode: 'vedic',
        chartVersion: 'v2.1.0',
        verifyMaxTokens: VERIFIER_ESCALATION_HARD_CAP,
        maxVerifierRetries: 3,
        completeLlm: async () => {
          calls += 1;
          return {
            text: '{"passed": true}', // EVEN partial valid JSON MUST be rejected when finish_reason=length!
            finishReason: 'length',
            promptTokens: 1000,
            completionTokens: VERIFIER_ESCALATION_HARD_CAP,
          };
        },
      });
    } catch (err) {
      caught = err as VerificationPipelineError;
    }
    assert.ok(caught instanceof VerificationPipelineError);
    assert.equal(caught!.code, 'VERIFIER_EXECUTION_FAILED');
    assert.equal(caught!.details.failureClassification, 'output_truncated');
    assert.equal(calls, 1);
  });

  await test('verifier detects unclosed JSON without finishReason and escalates maxTokens', async () => {
    const seenMaxTokens: number[] = [];
    const result = await verifyAndAutoCorrectConsultation({
      draftMarkdown: CLEAN_DRAFT,
      groundedEvidenceBrief: 'Grounded chart facts.',
      deliverables: DELIVERABLES,
      reportTitle: 'Package Consultation',
      astrologyMode: 'vedic',
      chartVersion: 'v2.1.0',
      verifyMaxTokens: 2400,
      maxVerifierRetries: 2,
      completeLlm: async (p) => {
        seenMaxTokens.push(p.maxTokens);
        if (seenMaxTokens.length === 1) {
          return {
            text: '{"passed": false, "defectsFound": [{"code": "coverage_gap", "severity": "minor", "message": "cutoff',
            finishReason: null,
          };
        }
        return {
          text: JSON.stringify({
            passed: true,
            defectsFound: [],
            correctiveInstructions: '',
            reportSummaryCapsule: '',
          }),
          finishReason: 'stop',
        };
      },
    });
    assert.deepEqual(seenMaxTokens, [2400, 6496]);
    assert.equal(result.traceStages[0].failureKind, 'output_truncated');
    assert.equal(result.verificationJson.passed, true);
  });

  await test('verifier classifies malformed non-JSON and HTTP 400 properly', async () => {
    let malformedCalls = 0;
    let errMalformed: VerificationPipelineError | null = null;
    try {
      await verifyAndAutoCorrectConsultation({
        draftMarkdown: CLEAN_DRAFT,
        groundedEvidenceBrief: 'Evidence.',
        deliverables: DELIVERABLES,
        reportTitle: 'Malformed Test',
        astrologyMode: 'vedic',
        chartVersion: 'v2.1.0',
        maxVerifierRetries: 2,
        completeLlm: async () => {
          malformedCalls += 1;
          return { text: 'NOT_VALID_JSON{{{{', finishReason: 'stop' };
        },
      });
    } catch (err) {
      errMalformed = err as VerificationPipelineError;
    }
    assert.ok(errMalformed instanceof VerificationPipelineError);
    assert.equal(malformedCalls, 3);
    assert.equal(errMalformed!.details.failureClassification, 'malformed_response');
    assert.equal(errMalformed!.details.traceStages[0].normalizedErrorCode, 'VERIFIER_MALFORMED_JSON');

    let nonRetryCalls = 0;
    let err400: VerificationPipelineError | null = null;
    try {
      await verifyAndAutoCorrectConsultation({
        draftMarkdown: CLEAN_DRAFT,
        groundedEvidenceBrief: 'Evidence.',
        deliverables: DELIVERABLES,
        reportTitle: '400 Test',
        astrologyMode: 'vedic',
        chartVersion: 'v2.1.0',
        maxVerifierRetries: 2,
        completeLlm: async () => {
          nonRetryCalls += 1;
          const e = new Error('Bad request') as Error & { status?: number };
          e.status = 400;
          throw e;
        },
      });
    } catch (err) {
      err400 = err as VerificationPipelineError;
    }
    assert.ok(err400 instanceof VerificationPipelineError);
    assert.equal(nonRetryCalls, 1);
    assert.equal(err400!.details.failureClassification, 'non_retryable_provider_error');
  });

  await test('AutoCorrect detects truncation, escalates once, and re-verification inherits escalation', async () => {
    const log: Array<{ purpose: string; maxTokens: number; attempt?: number }> = [];
    const result = await verifyAndAutoCorrectConsultation({
      draftMarkdown: CLEAN_DRAFT,
      groundedEvidenceBrief: 'Evidence.',
      deliverables: DELIVERABLES,
      reportTitle: 'AutoCorrect Escalation Test',
      astrologyMode: 'vedic',
      chartVersion: 'v2.1.0',
      verifyMaxTokens: 2400,
      autoCorrectMaxTokens: 4800,
      maxVerifierRetries: 2,
      completeLlm: async (p) => {
        log.push({ purpose: p.purpose, maxTokens: p.maxTokens, attempt: p.attempt });
        if (p.purpose === 'verify' && p.stage === 'verify_initial') {
          return {
            text: JSON.stringify({
              passed: false,
              defectsFound: [
                {
                  code: 'factual_grounding',
                  severity: 'major',
                  message: 'Clarify Saturn period dates.',
                },
              ],
              correctiveInstructions: 'Refine timing wording.',
              reportSummaryCapsule: '',
            }),
            finishReason: 'stop',
          };
        }
        if (p.purpose === 'autocorrect') {
          if (p.attempt === 1) {
            return { text: `${CLEAN_DRAFT}\n\nTRUNCATED_END`, finishReason: 'length' };
          }
          return { text: `${CLEAN_DRAFT}\n\nSaturn period refined accurately.`, finishReason: 'stop' };
        }
        if (p.purpose === 'verify' && p.stage === 'verify_post_correction') {
          if (p.attempt === 1) {
            return { text: '{"passed": true, "defectsFound": [', finishReason: 'length' };
          }
          return {
            text: JSON.stringify({
              passed: true,
              defectsFound: [],
              correctiveInstructions: '',
              reportSummaryCapsule: '',
            }),
            finishReason: 'stop',
          };
        }
        throw new Error(`Unexpected call: ${p.purpose} / ${p.stage}`);
      },
    });
    assert.deepEqual(log, [
      { purpose: 'verify', maxTokens: 2400, attempt: 1 },
      { purpose: 'autocorrect', maxTokens: 4800, attempt: 1 },
      { purpose: 'autocorrect', maxTokens: 12992, attempt: 2 },
      { purpose: 'verify', maxTokens: 2400, attempt: 1 },
      { purpose: 'verify', maxTokens: 6496, attempt: 2 },
    ]);
    assert.equal(result.verificationJson.passed, true);
    assert.equal(result.verificationJson.autoCorrected, true);
    assert.equal(result.verificationJson.autoCorrectPasses, 1);
  });

  await test('double-truncated AutoCorrect is rejected without running post-correction verify', async () => {
    let postVerifyCalled = false;
    let caught: VerificationPipelineError | null = null;
    try {
      await verifyAndAutoCorrectConsultation({
        draftMarkdown: CLEAN_DRAFT,
        groundedEvidenceBrief: 'Evidence.',
        deliverables: DELIVERABLES,
        reportTitle: 'AutoCorrect Fail Test',
        astrologyMode: 'vedic',
        chartVersion: 'v2.1.0',
        autoCorrectMaxTokens: 4800,
        completeLlm: async (p) => {
          if (p.purpose === 'verify' && p.stage === 'verify_initial') {
            return {
              text: JSON.stringify({
                passed: false,
                defectsFound: [{ code: 'tone_violation', severity: 'major', message: 'Tone too blunt.' }],
                correctiveInstructions: 'Soften tone.',
                reportSummaryCapsule: '',
              }),
              finishReason: 'stop',
            };
          }
          if (p.purpose === 'autocorrect') {
            return { text: `${CLEAN_DRAFT} CUTOFF`, finishReason: 'length' };
          }
          postVerifyCalled = true;
          return { text: '{}', finishReason: 'stop' };
        },
      });
    } catch (err) {
      caught = err as VerificationPipelineError;
    }
    assert.ok(caught instanceof VerificationPipelineError);
    assert.equal(caught!.code, 'VERIFICATION_DEFECTS_UNRESOLVED');
    assert.equal(caught!.details.failureClassification, 'output_truncated');
    assert.equal(postVerifyCalled, false);
  });

  await test('buildReportOrderDiagnosticSummary produces compact PII-free summary distinguishing terminal states', () => {
    const refundedSummary = buildReportOrderDiagnosticSummary(makeBaseTrace(), {
      exportedAt: '2026-12-25T01:00:00.000Z',
    });
    const json = JSON.stringify(refundedSummary);
    const bytes = Buffer.byteLength(json, 'utf8');
    assert.ok(bytes < 8_192, `Expected compact summary < 8 KB, got ${bytes} bytes`);
    assert.equal(refundedSummary.schemaVersion, 'ic_diagnostic_summary.1.0');
    assert.equal(refundedSummary.isImmutablePublishedReport, false);
    assert.equal(refundedSummary.isTerminalRefunded, true);
    assert.equal(refundedSummary.terminalStateLabel, 'Terminal · Refunded');
    assert.equal(refundedSummary.verification.failureClassification, 'output_truncated');
    assert.equal(refundedSummary.effectiveTokenLimits.verificationMaxOutputTokens, 2400);
    assert.equal(refundedSummary.effectiveTokenLimits.comprehensiveMaxOutputTokens, 24_576);
    assert.equal(refundedSummary.effectiveTokenLimits.editorialMaxOutputTokens, 16_384);
    assert.equal(refundedSummary.effectiveTokenLimits.synthesisAdaptiveCeiling, 32_768);
    assert.equal(refundedSummary.effectiveTokenLimits.verificationAdaptiveCeiling, 16_384);
    assert.equal(refundedSummary.effectiveTokenLimits.autoCorrectAdaptiveCeiling, 32_768);
    assert.equal(refundedSummary.effectiveTokenLimits.modelOutputCaps.baseModelMaxOutputTokens, 65_536);
    assert.equal(refundedSummary.effectiveTokenLimits.modelOutputCaps.baseModelCapSource, 'known_model_cap');
    assert.equal(refundedSummary.cost.byPurpose.synthesisUsd, 0.0085);
    assert.equal(refundedSummary.cost.byPurpose.verifyUsd, 0.0019);
    assert.equal(refundedSummary.checkpoints?.primaryStepsValid, true);

    // Ensure zero sensitive/massive payloads leak
    for (const forbidden of [
      'PRIVATE_USER_QUESTION_DO_NOT_EXPORT',
      'PRIVATE_MANDATE_TEXT_DO_NOT_EXPORT',
      'TOP_SECRET_SYSTEM_PROMPT_BODY',
      'TOP_SECRET_USER_PROMPT_BODY',
      'MASSIVE_CI_TI_EVIDENCE_PAYLOAD_',
      'FULL_DRAFT_REPORT_BODY_',
      'Alice SecretName',
      '1992-05-14',
      'Jaipur',
      '26.9124',
      '28.6139',
      'user@example.com',
      'user-secret-uuid-1234',
      'profile-secret-a',
      'tx-charge-secret-1',
      'tx-refund-secret-1',
    ]) {
      assert.equal(json.includes(forbidden), false, `Forbidden string leaked into diagnostic summary: ${forbidden}`);
    }

    const publishedSummary = buildReportOrderDiagnosticSummary(
      makeBaseTrace({
        finalStatus: 'completed',
        lifecycleState: 'completed',
        isFinal: true,
        orderMeta: {
          ...makeBaseTrace().orderMeta!,
          refundedAt: null,
        },
        reconciliation: {
          ...makeBaseTrace().reconciliation!,
          status: 'reconciled',
        },
      })
    );
    assert.equal(publishedSummary.isImmutablePublishedReport, true);
    assert.equal(publishedSummary.isTerminalRefunded, false);
    assert.equal(publishedSummary.terminalStateLabel, 'Published (Immutable)');

    const failedSummary = buildReportOrderDiagnosticSummary(
      makeBaseTrace({
        finalStatus: 'failed',
        lifecycleState: 'failed',
        isFinal: true,
        orderMeta: {
          ...makeBaseTrace().orderMeta!,
          refundedAt: null,
        },
        reconciliation: {
          ...makeBaseTrace().reconciliation!,
          status: 'reconciled',
        },
      })
    );
    assert.equal(failedSummary.isImmutablePublishedReport, false);
    assert.equal(failedSummary.isTerminalFailed, true);
    assert.equal(failedSummary.terminalStateLabel, 'Terminal · Failed');
  });

  await test('adaptive AutoCorrect & verifier scaling handles long reports and respects model caps', () => {
    // ~18,000-token source draft (68,400 chars) on Gemini 2.5 Pro scales AutoCorrect headroom well above 16,384
    const longAc = computeAdaptiveAutoCorrectMaxTokens({
      baseMaxTokens: 16_384,
      draftChars: 68_400,
      actualDraftCompletionTokens: 18_000,
      defectCount: 5,
      modelId: 'google/gemini-2.5-pro',
    });
    assert.equal(longAc.estimatedSourceTokens, 18_000);
    assert.ok(longAc.effectiveTokens >= 26_348, `Expected >=26348, got ${longAc.effectiveTokens}`);
    assert.ok(longAc.effectiveTokens <= 32_768);
    assert.equal(longAc.clampedByModel, false);
    assert.ok(longAc.upliftReasons.includes('source_report_reconstruction_headroom'));
    assert.ok(longAc.upliftReasons.includes('multi_defect_repair_headroom'));

    // Same long report on GPT-4o Mini is cleanly clamped to 16,384
    const miniAc = computeAdaptiveAutoCorrectMaxTokens({
      baseMaxTokens: 16_384,
      draftChars: 68_400,
      actualDraftCompletionTokens: 18_000,
      defectCount: 5,
      modelId: 'openai/gpt-4o-mini',
    });
    assert.equal(miniAc.effectiveTokens, 16_384);
    assert.equal(miniAc.adaptiveCeiling, 16_384);
    assert.equal(miniAc.clampedByModel, true);

    // Claude 3.5 Sonnet & Gemini 2.0 Flash clamp verifier & synthesis to 8,192
    assert.equal(resolveModelOutputTokenLimit('anthropic/claude-3.5-sonnet').maxOutputTokens, 8_192);
    assert.equal(resolveModelOutputTokenLimit('google/gemini-2.0-flash').maxOutputTokens, 8_192);
    assert.equal(clampTokenBudgetToModel(24_576, 'google/gemini-2.0-flash', 32_768).effectiveTokens, 8_192);
    assert.equal(clampTokenBudgetToModel(32_768, 'anthropic/claude-sonnet-4', 32_768).effectiveTokens, 32_768);
    assert.equal(clampTokenBudgetToModel(32_768, 'vendor/custom-unknown-model', 32_768).effectiveTokens, 32_768);

    // Chunked + high-deliverable + long-draft verifier uplifts safely up to 16,384
    const longVerify = computeAdaptiveVerificationMaxTokens({
      baseMaxTokens: 8_192,
      draftChars: 40_000,
      evidenceChars: 90_000,
      deliverableCount: 10,
      chunkCount: 3,
      deterministicDefectCount: 4,
      isPostCorrection: false,
      modelId: 'google/gemini-2.5-flash',
    });
    assert.ok(longVerify.effectiveTokens >= 14_336);
    assert.ok(longVerify.effectiveTokens <= 16_384);
    assert.equal(longVerify.clampedByModel, false);
    assert.ok(longVerify.upliftReasons.includes('chunked_evidence_verification'));
    assert.ok(longVerify.upliftReasons.includes('high_deliverable_count'));

    // Same complex verification on Claude 3.5 Sonnet clamps cleanly to 8,192
    const clampedVerify = computeAdaptiveVerificationMaxTokens({
      baseMaxTokens: 8_192,
      draftChars: 40_000,
      evidenceChars: 90_000,
      deliverableCount: 10,
      chunkCount: 3,
      deterministicDefectCount: 4,
      isPostCorrection: false,
      modelId: 'anthropic/claude-3.5-sonnet',
    });
    assert.equal(clampedVerify.effectiveTokens, 8_192);
    assert.equal(clampedVerify.adaptiveCeiling, 8_192);
    assert.equal(clampedVerify.clampedByModel, true);
  });

  await test('chunked verification (verify_initial_chunk_2) uplifts capacity, escalates on truncation, and succeeds', async () => {
    const chunkCalls: Array<{ stage?: string; maxTokens: number; attempt?: number }> = [];
    const bigEvidence = [
      '## D1 Natal Chart Foundations\n' + 'Planetary placement line with exact Sidereal degrees.\n'.repeat(120),
      '## D9 Navamsa & Marriage Analysis\n' + 'Navamsa lordship and Venus-Jupiter relationship note.\n'.repeat(120),
    ].join('\n\n');

    const result = await verifyAndAutoCorrectConsultation({
      draftMarkdown: CLEAN_DRAFT,
      groundedEvidenceBrief: bigEvidence,
      deliverables: DELIVERABLES,
      reportTitle: 'Understanding Your Child & Parenting Journey',
      astrologyMode: 'vedic',
      chartVersion: 'v2.1.0',
      contextBudgetChars: 9_000,
      overflowStrategy: 'multi_pass_section_preserving',
      verifyModel: 'google/gemini-2.5-flash',
      verifyMaxTokens: 8_192,
      completeLlm: async (p) => {
        chunkCalls.push({ stage: p.stage, maxTokens: p.maxTokens, attempt: p.attempt });
        if (p.stage === 'verify_initial_chunk_2' && p.attempt === 1) {
          return {
            text: '{"passed":false,"defectsFound":[{"code":"coverage_gap"',
            finishReason: 'length',
          };
        }
        return {
          text: JSON.stringify({
            passed: true,
            defectsFound: [],
            correctiveInstructions: '',
            reportSummaryCapsule: '',
          }),
          finishReason: 'stop',
        };
      },
    });

    assert.ok(
      chunkCalls.some((c) => c.stage === 'verify_initial_chunk_2'),
      `Expected chunked verify_initial_chunk_2 call, got ${JSON.stringify(chunkCalls)}`
    );
    const chunk2Calls = chunkCalls.filter((c) => c.stage === 'verify_initial_chunk_2');
    assert.equal(chunk2Calls.length, 2);
    // Chunked verification starts adaptively at >= 10,240 and escalates to 16,384 on truncation
    assert.ok(chunk2Calls[0].maxTokens >= 10_240);
    assert.equal(chunk2Calls[1].maxTokens, 16_384);
    assert.equal(result.verificationJson.passed, true);
    assert.ok(result.overflowLogs.some((l) => l.overflowed && l.totalChunks >= 2));
  });

  await test('static checks: admin route, inspector badge/button, synthesis truncation guard, admin clamps, max_tokens only, and zero node:* imports', () => {
    const schemaSrc = fs.readFileSync(path.resolve('lib/instantClaritySchema.ts'), 'utf8');
    const verifSrc = fs.readFileSync(path.resolve('server/services/instantClarityVerification.ts'), 'utf8');
    const workerSrc = fs.readFileSync(path.resolve('server/workers/reportWorker.ts'), 'utf8');
    const platformSrc = fs.readFileSync(path.resolve('server/services/platformSettings.ts'), 'utf8');
    const openrouterSrc = fs.readFileSync(path.resolve('server/services/openrouter.ts'), 'utf8');
    const globalTabSrc = fs.readFileSync(path.resolve('components/admin/instantClarity/GlobalSettingsTab.tsx'), 'utf8');
    const editorSrc = fs.readFileSync(path.resolve('components/admin/instantClarity/ProductEditorialEditor.tsx'), 'utf8');
    const adminRouteSrc = fs.readFileSync(path.resolve('server/routes/adminInstantClarity.ts'), 'utf8');
    const inspectorSrc = fs.readFileSync(
      path.resolve('components/admin/instantClarity/ReportOrderInspectorView.tsx'),
      'utf8'
    );

    assert.equal(/from ['"]node:/.test(schemaSrc), false, 'lib/instantClaritySchema.ts must have 0 node:* imports');
    assert.equal(/from ['"]node:/.test(verifSrc), false, 'instantClarityVerification.ts must have 0 node:* imports');
    assert.ok(workerSrc.includes('SYNTHESIS_OUTPUT_TRUNCATED'));
    assert.ok(workerSrc.includes('computeEscalatedSynthesisMaxTokens'));
    assert.ok(workerSrc.includes('postVerifyMaxTokens'));
    assert.ok(workerSrc.includes('draftCompletionTokens: lastPrimaryCompletionTokens'));
    assert.ok(platformSrc.includes('report_pass: 16384'));
    assert.equal(openrouterSrc.includes('max_completion_tokens'), false, 'Do not send unsupported max_completion_tokens to OpenRouter');
    assert.ok(globalTabSrc.includes('max={64000}'));
    assert.ok(globalTabSrc.includes('max={32768}'));
    assert.ok(globalTabSrc.includes('comprehensive_max_output_tokens'));
    assert.ok(globalTabSrc.includes('editorial_synthesis_max_output_tokens'));
    assert.ok(globalTabSrc.includes('post_correction_verification_max_output_tokens'));
    assert.ok(editorSrc.includes('max={64000}'));
    assert.ok(editorSrc.includes('max={32768}'));
    assert.ok(editorSrc.includes('comprehensiveMaxOutputTokens'));
    assert.ok(editorSrc.includes('editorialMaxOutputTokens'));
    assert.ok(editorSrc.includes('postCorrectionMaxOutputTokens'));
    assert.ok(editorSrc.includes('autoCorrectMaxOutputTokens'));
    assert.ok(adminRouteSrc.includes("modeParam === 'diagnostic-summary'"));
    assert.ok(adminRouteSrc.includes('buildReportOrderDiagnosticSummary'));
    assert.ok(inspectorSrc.includes("handleDownloadJson('diagnostic-summary')"));
    assert.ok(inspectorSrc.includes('Diagnostic Summary'));
    assert.ok(inspectorSrc.includes('Published (Immutable)'));
    assert.ok(inspectorSrc.includes('Terminal · Refunded'));
  });

  console.log(`\nSummary: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
}

void main();
```
<!-- SCRIPT_SOURCE_END path="scripts/verifyInstantClarityVerifierFixes.ts" bytes="37717" -->

### [S2-13] `scripts/verifySignatureDossier.ts` (`ON_DEMAND`)
**Bytes:** `19,898` | **Lines:** `446` | **SHA-256:** `6ee14c45997d0a553fdecc9e720d12973a9985480bc85d95423d223ac782c5ba`

<!-- SCRIPT_SOURCE_START path="scripts/verifySignatureDossier.ts" anchor="S2-13" tier="ON_DEMAND" sha256="6ee14c45997d0a553fdecc9e720d12973a9985480bc85d95423d223ac782c5ba" bytes="19898" lines="446" line_endings="LF" trailing_newline="true" utf8_bom="false" fence="```" -->
```ts
/**
 * Offline verification suite for Phase 1 Signature Dossier contract:
 *   1. Multi-chapter two-layer parsing, timing metadata, callouts, malformed/unclosed recovery (zero lost text).
 *   2. Legacy unstructured reports: isStructured=false, safe stripping of <<<SIMPLE_READING>>> markers, clickable Index.
 *   3. buildAdaptiveCiSystemPrompt: disableDualReading=true emits zero <<<SIMPLE_READING>>>; default/ChatBot path emits it verbatim.
 *   4. shouldApplySignatureDossierFormat: default/missing/dossier slugs apply; custom non-dossier Admin override preserved.
 *   5. detectEditorialLeakWarnings: flags internal codes/jargon without mutating prose or flagging classical Jyotisha terms.
 *   6. splitMarkdownIntoTranslationChunks: keeps semantic fences intact on long two-layer reports & round-trips cleanly.
 *   7. Long 6-chapter two-layer capacity check (~12k–16k+ output tokens) across defaults, model caps & escalation.
 *   8. Static purity check: 0 `node:*` imports and 0 bare Node built-in imports in `lib/signatureDossier.ts`.
 *
 * Run: npx tsx scripts/verifySignatureDossier.ts
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildDossierIndex,
  detectEditorialLeakWarnings,
  parseSignatureDossier,
  shouldApplySignatureDossierFormat,
  SIGNATURE_DOSSIER_FORMAT_INSTRUCTIONS,
} from '../lib/signatureDossier';
import {
  clampTokenBudgetToModel,
  DEFAULT_COMPREHENSIVE_SYNTHESIS_MAX_TOKENS,
  DEFAULT_EDITORIAL_SYNTHESIS_MAX_TOKENS,
  DEFAULT_PRIMARY_SYNTHESIS_MAX_TOKENS,
  SYNTHESIS_ADAPTIVE_CEILING,
} from '../lib/instantClaritySchema';
import { computeEscalatedSynthesisMaxTokens } from '../server/services/instantClarityVerification';
import { splitMarkdownIntoTranslationChunks } from '../server/services/reportTranslation';
import { buildAdaptiveCiSystemPrompt } from '../server/services/adaptiveCiConsultation';
import { DEFAULT_ADAPTIVE_CI_CONFIG } from '../server/services/platformSettings';

let passed = 0;
let failed = 0;

function runTest(name: string, fn: () => void): void {
  try {
    fn();
    passed += 1;
    console.log(`  PASS  ${name}`);
  } catch (err) {
    failed += 1;
    console.error(`  FAIL  ${name}`);
    console.error(`        ${err instanceof Error ? err.message : String(err)}`);
  }
}

function makeRichChapter(num: number, title: string, readingParas: number, foundationParas: number): string {
  const nn = String(num).padStart(2, '0');
  const readingBody = Array.from({ length: readingParas }, (_, idx) =>
    `Personal paragraph ${idx + 1} for ${title}: Relationships often mature when your inner readiness meets steady real-world timing. Notice how expectations soften into clearer commitments when patience, honesty, and mutual respect guide each choice rather than urgency or comparison.`
  ).join('\n\n');
  const foundationsBody = Array.from({ length: foundationParas }, (_, idx) =>
    `Technical paragraph ${idx + 1} for ${title}: Examining whole-sign House 7, Navamsa (D9) Venus and Mars placements, Darakaraka dignity, Vimshottari Mahadasha and Antardasha intervals, Shadbala basis, Sarvashtakavarga distribution, and directional Graha Drishti reveals both supportive alignment and competing constraints across the chart.`
  ).join('\n\n');

  const timingBlock =
    num === 2
      ? `:::timing label="Venus Antardasha" tier="antardasha" start="2026-04-12" end="2028-12-13" sub_label="Mercury Pratyantardasha" sub_start="2026-09-01" sub_end="2026-12-20"\nA notable relational activation phase within the broader Jupiter Mahadasha.\n:::/timing\n\n`
      : '';

  return [
    `:::chapter id="ch-${nn}" number="${nn}" title="${title}" subtitle="Exploratory lens ${nn}"`,
    `## Chapter ${nn} · ${title}`,
    '',
    timingBlock + `:::reading headline="A bespoke headline for ${title}"`,
    readingBody,
    `:::/reading`,
    '',
    `:::foundations title="The astrological foundations"`,
    foundationsBody,
    `:::/foundations`,
    '',
    `:::callout title="Reflection for this chapter" tone="guidance"`,
    `Stay grounded in direct communication and real-world compatibility.`,
    `:::/callout`,
    `:::/chapter`,
  ].join('\n');
}

console.log('\n[verifySignatureDossier] Running Phase 1 offline acceptance suite...\n');

// Test 1: Multi-chapter structured dossier parsing + timing metadata + malformed fence safety
runTest('1a. parseSignatureDossier parses multi-chapter two-layer output with timing & callout', () => {
  const doc = [
    '# Marriage Prospects & Timing (Vedic Sidereal)',
    '',
    'This overview introduces the core arc of your consultation calmly and clearly.',
    '',
    makeRichChapter(1, 'Core Marriage Architecture', 2, 2),
    '',
    makeRichChapter(2, 'Understanding the Timing', 2, 2),
    '',
    'Thank you for reading this CosmicCouncil dossier.',
  ].join('\n');

  const parsed = parseSignatureDossier(doc);
  assert.equal(parsed.isStructured, true);
  assert.equal(parsed.chapters.length, 2);
  assert.equal(parsed.hasLegacySimpleReadingTags, false);
  assert.equal(parsed.strippedRawMarkerCount, 0);
  assert.match(parsed.preamble, /Marriage Prospects & Timing/);
  assert.match(parsed.closing, /Thank you for reading/);

  const ch2 = parsed.chapters[1];
  assert.equal(ch2.id, 'ch-02');
  assert.equal(ch2.number, '02');
  assert.equal(ch2.title, 'Understanding the Timing');
  assert.equal(ch2.subtitle, 'Exploratory lens 02');
  assert.equal(ch2.reading?.headline, 'A bespoke headline for Understanding the Timing');
  assert.ok((ch2.reading?.body.length ?? 0) > 200);
  assert.equal(ch2.foundations?.title, 'The astrological foundations');
  assert.ok((ch2.foundations?.body.length ?? 0) > 200);
  assert.equal(ch2.timings.length, 1);
  assert.equal(ch2.timings[0].tier, 'antardasha');
  assert.equal(ch2.timings[0].startIso, '2026-04-12');
  assert.equal(ch2.timings[0].endIso, '2028-12-13');
  assert.equal(ch2.timings[0].subLabel, 'Mercury Pratyantardasha');
  assert.equal(ch2.timings[0].subStartIso, '2026-09-01');
  assert.equal(ch2.timings[0].subEndIso, '2026-12-20');
  assert.equal(ch2.callouts.length, 1);
  assert.equal(ch2.callouts[0].tone, 'guidance');
  assert.equal(ch2.malformed, undefined);

  const index = buildDossierIndex(parsed);
  assert.deepEqual(index, [
    { id: 'ch-01', number: '01', title: 'Core Marriage Architecture', subtitle: 'Exploratory lens 01' },
    { id: 'ch-02', number: '02', title: 'Understanding the Timing', subtitle: 'Exploratory lens 02' },
  ]);
});

runTest('1b. parseSignatureDossier rejects invalid/fabricated dates and recovers malformed fences with zero lost text', () => {
  const malformedDoc = [
    ':::chapter id="ch-01" number="01" title="Incomplete Chapter"',
    ':::timing label="Bad Dates" tier="antardasha" start="2028-02-30" end="late 2028"',
    'Timing note preserved safely.',
    ':::/timing',
    ':::reading headline="Still preserved"',
    'Crucial personal paragraph that must NEVER be lost even without a closing fence.',
    ':::foundations',
    'Crucial technical paragraph with Navamsa Venus in Libra that must NEVER be lost.',
    ':::chapter id="ch-02" number="02" title="Next Chapter"',
    'Loose prose inside chapter two.',
  ].join('\n');

  const parsed = parseSignatureDossier(malformedDoc);
  assert.equal(parsed.isStructured, true);
  assert.equal(parsed.chapters.length, 2);
  assert.equal(parsed.chapters[0].malformed, true);
  assert.equal(parsed.chapters[0].timings[0].startIso, null);
  assert.equal(parsed.chapters[0].timings[0].endIso, null);
  assert.match(parsed.chapters[0].timings[0].note, /Timing note preserved safely/);
  assert.match(parsed.chapters[0].reading?.body || '', /Crucial personal paragraph/);
  assert.match(parsed.chapters[0].foundations?.body || '', /Navamsa Venus in Libra/);
  assert.equal(parsed.chapters[1].malformed, true);
  assert.match(parsed.chapters[1].body, /Loose prose inside chapter two/);
});

// Test 2: Legacy unstructured reports + stray <<<SIMPLE_READING>>> marker stripping
runTest('2. Legacy report parses with isStructured=false, strips raw markers safely, and builds Index', () => {
  const legacyDoc = [
    '# Classic Marriage Report',
    '',
    'Opening framing sentence.',
    '',
    '## Core Themes',
    'Detailed analysis of the seventh house and Jupiter aspect.',
    '',
    '## Timing Windows',
    'Venus Antardasha unfolds gradually over the cycle.',
    '',
    '<<<SIMPLE_READING>>>',
    'Warm everyday prose that must stay intact after stripping raw marker tags.',
    '<<<END_SIMPLE_READING>>>',
    '<<<STRAY_MARKER>>>',
  ].join('\n');

  const parsed = parseSignatureDossier(legacyDoc);
  assert.equal(parsed.isStructured, false);
  assert.equal(parsed.hasLegacySimpleReadingTags, true);
  assert.equal(parsed.strippedRawMarkerCount, 3);
  assert.equal(parsed.chapters.length, 2);
  assert.ok(!JSON.stringify(parsed).includes('<<<SIMPLE_READING>>>'));
  assert.ok(!JSON.stringify(parsed).includes('<<<END_SIMPLE_READING>>>'));
  assert.ok(!JSON.stringify(parsed).includes('<<<STRAY_MARKER>>>'));
  // Ensure prose inside the stripped tags was NOT deleted!
  assert.match(parsed.chapters[1].body, /Warm everyday prose that must stay intact/);

  const index = buildDossierIndex(parsed);
  assert.equal(index.length, 2);
  assert.equal(index[0].title, 'Core Themes');
  assert.equal(index[1].title, 'Timing Windows');
});

// Test 3: buildAdaptiveCiSystemPrompt Dual Reading opt-out vs default ChatBot path
runTest('3. buildAdaptiveCiSystemPrompt disables Dual Reading only when disableDualReading=true', () => {
  const baseParams = {
    adaptiveConfig: DEFAULT_ADAPTIVE_CI_CONFIG,
    masterPrompt: {
      status: 'found' as const,
      slug: 'jyotish_master',
      displayName: 'Jyotish Master',
      promptBody: 'Authoritative Vedic methodology.',
      source: 'db' as const,
      version: 1,
      contentHash: 'hash1',
    },
    generalCartridge: {
      status: 'found' as const,
      slug: 'aci_general',
      displayName: 'General',
      promptBody: 'General framing.',
      source: 'db' as const,
      version: 1,
      contentHash: 'hash2',
    },
    specialistCartridges: [],
    outputFormatPrompt: {
      status: 'found' as const,
      slug: 'signature_dossier_default',
      displayName: 'Signature Dossier Default',
      promptBody: SIGNATURE_DOSSIER_FORMAT_INSTRUCTIONS,
      source: 'override' as const,
      version: 1,
      contentHash: 'sig1',
    },
    outputFormatSource: 'global_default' as const,
    natalMarkdown: '## Natal Chart\nSun in Scorpio.',
    profile: {
      id: 'prof-1',
      name: 'Test Reader',
      short_name: 'Test',
      is_default: true,
      birth_date: '1992-05-10',
      birth_time: '08:30',
      birth_city: 'Pune',
      birth_state: 'MH',
      birth_country: 'India',
      latitude: 18.52,
      longitude: 73.85,
      timezone_offset: 5.5,
      is_activated: true,
      updated_at: null,
      chart_json: null,
      chart_text_context: null,
      profile_memory_summary: null,
    },
    languageSlug: 'English',
    outputSlug: 'detailed',
    responseLength: 'detailed' as const,
    toneMode: 'friendly' as const,
    effectiveFluency: 'guided_bridge' as const,
    legacyIntent: 'TIMING' as const,
    targetDateIso: '2026-12-25',
    turnCount: 1,
  };

  // Default / ChatBot path MUST preserve Dual Reading verbatim.
  const chatBotBuilt = buildAdaptiveCiSystemPrompt(baseParams);
  assert.match(chatBotBuilt.systemPrompt, /<<<SIMPLE_READING>>>/);
  assert.match(chatBotBuilt.systemPrompt, /<<<END_SIMPLE_READING>>>/);
  assert.ok(chatBotBuilt.components.some((c) => c.key === 'aci_dual_reading_layer'));

  // Instant Clarity path MUST suppress Dual Reading completely.
  const icBuilt = buildAdaptiveCiSystemPrompt({
    ...baseParams,
    disableDualReading: true,
  });
  assert.equal(icBuilt.systemPrompt.includes('DUAL READING OUTPUT LAYER'), false);
  assert.equal(
    icBuilt.components.some((c) => c.key === 'aci_dual_reading_layer'),
    false
  );
  // Note: SIGNATURE_DOSSIER_FORMAT_INSTRUCTIONS intentionally contains a single prohibition line mentioning <<<SIMPLE_READING>>>;
  // verify specifically with empty output format that ZERO dual-reading instruction leaks from buildAdaptiveCiSystemPrompt.
  const icNoFormat = buildAdaptiveCiSystemPrompt({
    ...baseParams,
    outputFormatPrompt: {
      status: 'missing',
      slug: null,
      displayName: null,
      promptBody: '',
      source: 'db',
      version: null,
      contentHash: null,
    },
    disableDualReading: true,
  });
  assert.equal(icNoFormat.systemPrompt.includes('<<<SIMPLE_READING>>>'), false);
  assert.equal(icNoFormat.systemPrompt.includes('<<<END_SIMPLE_READING>>>'), false);
  assert.ok(
    icNoFormat.disabledOrBypassedModules.some((m) => m.includes('aci_dual_reading_layer'))
  );
});

// Test 4: shouldApplySignatureDossierFormat respects Admin overrides
runTest('4. shouldApplySignatureDossierFormat applies by default and preserves custom Admin non-dossier overrides', () => {
  assert.equal(shouldApplySignatureDossierFormat({ outputFormatSlug: null, outputFormatBody: null }), true);
  assert.equal(shouldApplySignatureDossierFormat({ outputFormatSlug: 'elegant_structured_dossier', outputFormatBody: 'Custom prose guidance.' }), true);
  assert.equal(shouldApplySignatureDossierFormat({ outputFormatSlug: 'custom_brief', outputFormatBody: '' }), true);
  assert.equal(shouldApplySignatureDossierFormat({ outputFormatSlug: 'compact_executive_memo', outputFormatBody: 'Deliver 5 crisp bullet points.' }), false);
});

// Test 5: detectEditorialLeakWarnings flags internal jargon without touching prose or classical Jyotisha terms
runTest('5. detectEditorialLeakWarnings flags leaks and preserves legitimate classical Jyotisha terms', () => {
  const cleanJyotisha =
    'In Navamsa, Venus acts as Darakaraka during Venus Antardasha. Shadbala, Bhavabala, Ashtakavarga, Vimshottari Mahadasha, Mula Nakshatra Pada 1, Gandanta boundary conventions, Graha Drishti, and KP Sub-Lord remain valid classical references at 01:30 UTC.';
  assert.deepEqual(detectEditorialLeakWarnings(cleanJyotisha), []);

  const leaky =
    'Kernel K08 and Q03 plus T06 with AT02 show LOCO and LOMO divergence. The temporal engine relied on a fallback ephemeris to assign a deliverability rating and cross-clock survival. Timing headline: Venus rises. <<<SIMPLE_READING>>>';
  const originalSnapshot = leaky;
  const warnings = detectEditorialLeakWarnings(leaky);
  assert.equal(leaky, originalSnapshot); // Never mutates input!

  const tokens = new Set(warnings.map((w) => w.token));
  for (const expected of [
    'K01–K10',
    'Q01–Q08',
    'T01–T08',
    'AT01–AT08',
    'LOCO',
    'LOMO',
    'temporal engine',
    'fallback ephemeris',
    'deliverability rating',
    'cross-clock survival',
    'Timing headline:',
    '<<<SIMPLE_READING>>>',
  ]) {
    assert.ok(tokens.has(expected), `Expected leak warning for "${expected}"`);
  }
});

// Test 6: Translation chunking preserves semantic fence integrity on long two-layer reports
runTest('6. splitMarkdownIntoTranslationChunks preserves semantic fence integrity on long 6-chapter dossier', () => {
  const sixChapters = [
    '# Marriage Prospects & Timing (Vedic Sidereal)',
    '',
    'A calm introductory overview before Chapter 01.',
    '',
    makeRichChapter(1, 'Relational Foundation', 4, 5),
    '',
    makeRichChapter(2, 'Understanding the Timing', 4, 5),
    '',
    makeRichChapter(3, 'Navamsa Perspectives', 4, 5),
    '',
    makeRichChapter(4, 'Communication & Shared Values', 4, 5),
    '',
    makeRichChapter(5, 'Navigating Competing Influences', 4, 5),
    '',
    makeRichChapter(6, 'Scope of the Interpretation & Key Takeaways', 4, 5),
  ].join('\n');

  const chunks = splitMarkdownIntoTranslationChunks(sixChapters, 3800);
  assert.ok(chunks.length >= 4, `Expected multi-chunk split, got ${chunks.length}`);

  // No chunk may ever cut a fence tag marker in half.
  for (const [idx, chunk] of chunks.entries()) {
    assert.ok(!/:::[a-z]{0,3}$/m.test(chunk.replace(/:::\s*$/gm, '').replace(/:::(?:chapter|reading|foundations|timing|callout)\b/gi, '')), `Chunk ${idx} has suspicious partial fence`);
    const chapterOpens = (chunk.match(/^:::chapter\b/gim) || []).length;
    const chapterCloses = (chunk.match(/^:::\/chapter\s*$/gim) || []).length;
    assert.ok(chapterOpens <= 6 && chapterCloses <= 6);
  }

  // Reassembled chunks must parse back identically into all 6 chapters with both layers intact.
  const reassembled = chunks.join('\n\n');
  const reparsed = parseSignatureDossier(reassembled);
  assert.equal(reparsed.isStructured, true);
  assert.equal(reparsed.chapters.length, 6);
  for (const ch of reparsed.chapters) {
    assert.ok(ch.reading && ch.reading.body.length > 200, `Chapter ${ch.id} lost reading layer`);
    assert.ok(ch.foundations && ch.foundations.body.length > 200, `Chapter ${ch.id} lost foundations layer`);
  }
});

// Test 7: Long 6-chapter two-layer capacity & escalation audit check
runTest('7. Long 6-chapter two-layer report fits within capacity & escalation ceilings', () => {
  const longDossier = [
    '# Comprehensive Marriage Signature Dossier (Vedic Sidereal)',
    '',
    'Overview framing for a deep two-layer dossier.',
    '',
    ...Array.from({ length: 6 }, (_, i) => makeRichChapter(i + 1, `Chapter Theme ${i + 1}`, 12, 16)),
  ].join('\n');

  const approxChars = longDossier.length;
  const approxTokens = Math.ceil(approxChars / 4);
  assert.ok(approxTokens >= 10_000, `Expected >=10k simulated tokens, got ${approxTokens}`);

  // Confirm all 6 chapters and concluding chapter survive parsing cleanly.
  const parsed = parseSignatureDossier(longDossier);
  assert.equal(parsed.isStructured, true);
  assert.equal(parsed.chapters.length, 6);
  assert.equal(parsed.chapters[5].title, 'Chapter Theme 6');
  assert.equal(parsed.chapters[5].malformed, undefined);

  // Check real worker/schema budgets & escalation curves.
  assert.ok(DEFAULT_PRIMARY_SYNTHESIS_MAX_TOKENS >= 16_384);
  assert.ok(DEFAULT_COMPREHENSIVE_SYNTHESIS_MAX_TOKENS >= 24_576);
  assert.ok(DEFAULT_EDITORIAL_SYNTHESIS_MAX_TOKENS >= 16_384);
  assert.ok(SYNTHESIS_ADAPTIVE_CEILING >= 32_768);

  const deepSeekEscalated = computeEscalatedSynthesisMaxTokens(
    DEFAULT_COMPREHENSIVE_SYNTHESIS_MAX_TOKENS,
    clampTokenBudgetToModel(SYNTHESIS_ADAPTIVE_CEILING, 'deepseek/deepseek-v4.1-flash-1017', SYNTHESIS_ADAPTIVE_CEILING).effectiveTokens
  );
  assert.equal(deepSeekEscalated, 32_768);
  assert.ok(approxTokens < DEFAULT_COMPREHENSIVE_SYNTHESIS_MAX_TOKENS);

  const gpt4oClamped = clampTokenBudgetToModel(
    DEFAULT_COMPREHENSIVE_SYNTHESIS_MAX_TOKENS,
    'openai/gpt-4o',
    SYNTHESIS_ADAPTIVE_CEILING
  );
  assert.equal(gpt4oClamped.effectiveTokens, 16_384);
  assert.equal(gpt4oClamped.clampedByModel, true);

  const editorialEscalated = computeEscalatedSynthesisMaxTokens(
    DEFAULT_EDITORIAL_SYNTHESIS_MAX_TOKENS,
    SYNTHESIS_ADAPTIVE_CEILING
  );
  assert.equal(editorialEscalated, 24_576);
});

// Test 8: Static purity check (0 node:* imports inside lib/signatureDossier.ts)
runTest('8. lib/signatureDossier.ts has zero node:* or bare Node built-in imports', () => {
  const filePath = path.resolve(process.cwd(), 'lib/signatureDossier.ts');
  const src = fs.readFileSync(filePath, 'utf8');
  assert.equal(/\bfrom\s+['"]node:/.test(src), false, 'Found forbidden node:* import');
  assert.equal(/\bimport\s+['"]node:/.test(src), false, 'Found forbidden node:* side-effect import');
  assert.equal(
    /\bfrom\s+['"](?:fs|path|crypto|http|https|os|url|stream|buffer|util|child_process)['"]/.test(src),
    false,
    'Found forbidden bare Node built-in import'
  );
});

console.log(`\n[verifySignatureDossier] Completed: ${passed} passed, ${failed} failed.\n`);
if (failed > 0) {
  process.exit(1);
}
```
<!-- SCRIPT_SOURCE_END path="scripts/verifySignatureDossier.ts" bytes="19898" -->

### [S2-14] `scripts/verifySignatureDossierPdf.ts` (`ON_DEMAND`)
**Bytes:** `13,595` | **Lines:** `310` | **SHA-256:** `6e4a6ef597523b5fad949c93ad2631285612a187ecdb47725fafd914f86b5f2e`

<!-- SCRIPT_SOURCE_START path="scripts/verifySignatureDossierPdf.ts" anchor="S2-14" tier="ON_DEMAND" sha256="6e4a6ef597523b5fad949c93ad2631285612a187ecdb47725fafd914f86b5f2e" bytes="13595" lines="310" line_endings="LF" trailing_newline="true" utf8_bom="false" fence="```" -->
```ts
import assert from 'node:assert/strict';
import zlib from 'node:zlib';
import { PDFArray, PDFDict, PDFDocument, PDFName, PDFRawStream, PDFString } from 'pdf-lib';
import {
  PDF_FOOTER_LINK_URL,
  PdfUnsupportedScriptError,
  detectUnsupportedPdfScript,
  generateReportPdfBuffer,
} from '../server/services/pdfGenerator';

function decodePdfStreamText(rawStream: string): string {
  const parts: string[] = [rawStream];
  // Decode PDF hex strings <...> produced by pdf-lib StandardFonts
  const hexMatches = rawStream.match(/<[0-9A-Fa-f]{2,}>/g) || [];
  for (const hm of hexMatches) {
    const hex = hm.slice(1, -1);
    if (hex.length % 2 === 0) {
      parts.push(Buffer.from(hex, 'hex').toString('latin1'));
    }
  }
  return parts.join('\n');
}

function extractPdfTextAndStreams(pdfDoc: PDFDocument): string {
  const chunks: string[] = [];
  for (const [, obj] of pdfDoc.context.enumerateIndirectObjects()) {
    if (obj instanceof PDFRawStream) {
      const raw = obj.getContents();
      const filter = obj.dict.get(PDFName.of('Filter'));
      const isFlate =
        filter?.toString() === '/FlateDecode' ||
        (filter instanceof PDFArray &&
          filter.asArray().some((item) => item.toString() === '/FlateDecode'));
      if (isFlate) {
        try {
          chunks.push(decodePdfStreamText(zlib.inflateSync(Buffer.from(raw)).toString('latin1')));
          continue;
        } catch {
          // fall through to raw decode
        }
      }
      chunks.push(decodePdfStreamText(Buffer.from(raw).toString('latin1')));
    }
  }
  return chunks.join('\n');
}

function collectPageAnnotations(pdfDoc: PDFDocument, pageIndex: number): PDFDict[] {
  const page = pdfDoc.getPages()[pageIndex];
  const annots = page.node.get(PDFName.of('Annots'));
  if (!(annots instanceof PDFArray)) return [];
  const results: PDFDict[] = [];
  for (const item of annots.asArray()) {
    const resolved = pdfDoc.context.lookup(item);
    if (resolved instanceof PDFDict) results.push(resolved);
  }
  return results;
}

async function run() {
  let passed = 0;
  const check = async (name: string, fn: () => Promise<void> | void) => {
    await fn();
    passed++;
    console.log(`PASS: ${name}`);
  };

  // 1. Structured multi-chapter two-layer dossier PDF
  const structuredMarkdown = `# Marriage & Partnership Timing

A concise opening note on approaching partnership themes with *patience* and **grounded agency**.

:::chapter id="chapter-timing" number="01" title="Relationship Timing & Windows" subtitle="Key seasons ahead"
:::reading headline="A steadier season for mutual commitment"
Across the next few years, your relationship themes move toward greater **consistency** and emotional honesty. Rather than forcing rapid decisions, steady effort builds lasting trust.

> Good timing supports wise choices; it never replaces real-world dialogue.

- Prioritize clear expectations in early conversations.
- Allow shared routines to prove reliability over time.
:::/reading
:::timing label="Jupiter Mahadasha" tier="mahadasha" start="2020-01-01" end="2036-01-01" sub_label="Venus Antardasha" sub_start="2025-06-01" sub_end="2028-02-01"
A supportive long-term backdrop for partnership maturity and shared values.
:::/timing
:::foundations title="Dasha & Seventh House Analysis"
The classical **Navamsa (D9)** and seventh-house lord placements show constructive support alongside Saturnine discipline. Note traditional terms such as Mahādaśā, Navāṁśa, Ṣaḍbala, and Śani transliterate cleanly.

| Period | Primary Theme | Practical Focus |
| --- | --- | --- |
| 2025-2026 | Emotional clarity | Shared expectations |
| 2026-2028 | Deeper commitment | Long-term planning |
:::/foundations
:::callout title="Practical reflection" tone="guidance"
Real-world communication, safety, and mutual respect always outweigh astrological timing notes.
:::/callout
:::/chapter

:::chapter id="chapter-patterns" number="02" title="Emotional Patterns & Compatibility"
:::reading headline="How closeness becomes durable"
Partnership thrives when warmth is matched by dependable follow-through and unhurried listening.
:::/reading
:::timing label="Missing date note" tier="highlight"
Qualitative timing reflection without fabricated dates.
:::/timing
:::foundations title="Moon, Venus & Relational Foundations"
Moon and Venus relationships highlight a preference for calm domestic rhythm and intellectual rapport.
:::/foundations
:::/chapter`;

  let structuredBuf: Buffer = Buffer.alloc(0);
  let structuredDoc!: PDFDocument;
  let structuredStreams = '';

  await check('Generates valid multi-page structured two-layer PDF', async () => {
    structuredBuf = await generateReportPdfBuffer({
      orderId: 'ord-phase3-test-1234',
      reportTitle: 'Marriage & Partnership Timing',
      category: 'Relationships · Vedic Astrology (Sidereal)',
      profileName: 'Aarav Sharma',
      birthSummary: '1992-05-14 08:30 · Mumbai, India',
      generatedAt: '2026-12-25T12:00:00.000Z',
      finalMarkdown: structuredMarkdown,
      disableRemoteArtwork: true,
      todayIso: '2026-12-25',
    });
    assert.ok(structuredBuf.byteLength > 4000, 'PDF buffer should be non-trivial');
    assert.equal(structuredBuf.subarray(0, 5).toString('ascii'), '%PDF-');
    structuredDoc = await PDFDocument.load(structuredBuf);
    assert.ok(structuredDoc.getPageCount() >= 2, 'Expected cover+Index page plus interior chapter pages');
    structuredStreams = extractPdfTextAndStreams(structuredDoc);
  });

  await check('PDF metadata and copy exclude legacy PRO / Multi-Pass / SIMPLE_READING strings', () => {
    assert.equal(structuredDoc.getAuthor(), 'CosmicCouncil');
    assert.equal(structuredDoc.getCreator(), 'CosmicCouncil');
    assert.ok(!/cosmic\s+council\s+pro/i.test(structuredStreams), 'Must not contain Cosmic Council PRO');
    assert.ok(!/multi[- ]?pass/i.test(structuredStreams), 'Must not expose Multi-Pass strategy');
    assert.ok(!structuredStreams.includes('<<<SIMPLE_READING>>>'), 'Must not leak SIMPLE_READING tag');
    assert.ok(!structuredStreams.includes('END_SIMPLE_READING'), 'Must not leak END_SIMPLE_READING tag');
  });

  await check('Includes truthful tradition subtitle and zero-padded XX / YY interior footer', () => {
    const total = structuredDoc.getPageCount();
    const pad = total >= 100 ? 3 : 2;
    const expectedPage2 = `${String(2).padStart(pad, '0')} / ${String(total).padStart(pad, '0')}`;
    assert.ok(structuredStreams.includes('Vedic Astrology'), 'Missing truthful tradition subtitle');
    assert.ok(structuredStreams.includes('Sidereal Zodiac'), 'Missing Sidereal Zodiac subtitle');
    assert.ok(
      structuredStreams.includes(expectedPage2),
      `Expected zero-padded footer "${expectedPage2}" in PDF streams`
    );
    assert.ok(
      structuredStreams.includes('You are here'),
      'Expected You are here marker on active timing bar'
    );
  });

  await check('Includes real clickable URI annotations pointing to https://cosmiccouncil.chat on every page', () => {
    for (let i = 0; i < structuredDoc.getPageCount(); i++) {
      const annots = collectPageAnnotations(structuredDoc, i);
      const uriHits = annots.filter((dict) => {
        const action = dict.get(PDFName.of('A'));
        if (!(action instanceof PDFDict)) return false;
        const s = action.get(PDFName.of('S'));
        const uri = action.get(PDFName.of('URI'));
        return (
          s?.toString() === '/URI' &&
          uri instanceof PDFString &&
          uri.decodeText() === PDF_FOOTER_LINK_URL
        );
      });
      assert.ok(
        uriHits.length >= 1,
        `Page ${i + 1} missing clickable URI link annotation to ${PDF_FOOTER_LINK_URL}`
      );
    }
  });

  await check('Includes clickable internal GoTo Index links on Cover Page', () => {
    const coverAnnots = collectPageAnnotations(structuredDoc, 0);
    const goToCount = coverAnnots.filter((dict) => dict.get(PDFName.of('Dest')) instanceof PDFArray).length;
    assert.equal(goToCount, 2, 'Expected 2 clickable internal Index links for 2 chapters');
  });

  await check('Contains vector shading/path operators for parchment cards and timing bars', () => {
    assert.ok(structuredStreams.includes(' re'), 'Expected vector rectangle drawing commands');
    assert.ok(structuredStreams.includes(' c'), 'Expected curved path/circle drawing commands');
  });

  // 2. Legacy unstructured report with stray <<<SIMPLE_READING>>> markers
  await check('Legacy unstructured report renders cleanly with zero stray markers', async () => {
    const legacyMd = `<<<SIMPLE_READING>>>
Legacy opening interpretation that should render cleanly without raw tags.
<<<END_SIMPLE_READING>>>

## Overview
A grounded legacy summary section with **bold emphasis**.

## Next Twelve Months
A second legacy section containing <<<STRAY_CUSTOM_TAG>>> that must be stripped defensively.

| Window | Notes |
| --- | --- |
| Q1 | Steady progress |`;

    const buf = await generateReportPdfBuffer({
      orderId: 'ord-legacy-5678',
      reportTitle: 'Career Guidance Report',
      category: 'Career',
      profileName: 'Maya Patel',
      birthSummary: '1990-11-03 14:15 · London, UK',
      generatedAt: '2026-12-20T09:00:00.000Z',
      finalMarkdown: legacyMd,
      disableRemoteArtwork: true,
    });
    const doc = await PDFDocument.load(buf);
    const streams = extractPdfTextAndStreams(doc);
    assert.ok(doc.getPageCount() >= 2);
    assert.ok(!streams.includes('SIMPLE_READING'));
    assert.ok(!streams.includes('STRAY_CUSTOM_TAG'));
    assert.ok(!/cosmic\s+council\s+pro/i.test(streams));
    assert.ok(!/multi[- ]?pass/i.test(streams));
  });

  // 3. Translated Latin-script compatibility (Spanish/French/German accents)
  await check('Latin-script translated report (Spanish/French/German accents) is accepted and generates PDF', async () => {
    const latinMd = `:::chapter id="resumen" number="01" title="El Próximo Año"
:::reading headline="Un corazón más sereno"
Durante este año, tu intuición y tus decisiones prácticas trabajan con mayor armonía. Café, élan, Übung y Straße también se renderizan correctamente.
:::/reading
:::foundations title="Fundamentos astrológicos"
Los períodos planetarios favorecen la constancia y la claridad emocional.
:::/foundations
:::/chapter`;
    const checkRes = detectUnsupportedPdfScript(latinMd);
    assert.equal(checkRes.supported, true);
    const buf = await generateReportPdfBuffer({
      orderId: 'ord-es-9999',
      reportTitle: 'Informe de Relaciones',
      category: 'Relationships',
      profileName: 'Elena Ruiz',
      birthSummary: '1994-03-19 10:00 · Madrid, Spain',
      generatedAt: '2026-12-25T10:00:00.000Z',
      finalMarkdown: latinMd,
      languageCode: 'es',
      languageName: 'Spanish',
      disableRemoteArtwork: true,
    });
    assert.ok(buf.byteLength > 3000);
    const doc = await PDFDocument.load(buf);
    assert.ok(doc.getPageCount() >= 2);
  });

  // 4. Non-Latin script safety (Devanagari, Arabic, CJK)
  await check('Non-Latin scripts are honestly flagged and rejected instead of emitting tofu glyphs', async () => {
    const hindi = 'यह आपके आने वाले वर्ष का विस्तृत ज्योतिषीय विश्लेषण है और इसमें कई महत्वपूर्ण चरण शामिल हैं।';
    const arabic = 'هذا تحليل فلكي مفصل للعام القادم يتضمن العديد من المراحل المهمة للعلاقات والعمل.';
    const cjk = '这是您未来一年的详细占星分析报告，涵盖感情、事业以及重要的人生时间窗口。';

    const hiRes = detectUnsupportedPdfScript(hindi);
    assert.equal(hiRes.supported, false);
    assert.ok(hiRes.detectedScripts.includes('Devanagari'));

    const arRes = detectUnsupportedPdfScript(arabic);
    assert.equal(arRes.supported, false);
    assert.ok(arRes.detectedScripts.includes('Arabic'));

    const cjkRes = detectUnsupportedPdfScript(cjk);
    assert.equal(cjkRes.supported, false);
    assert.ok(cjkRes.detectedScripts.includes('CJK'));

    await assert.rejects(
      () =>
        generateReportPdfBuffer({
          orderId: 'ord-hi-0001',
          reportTitle: 'Marriage Report',
          category: 'Relationships',
          profileName: 'Riya',
          birthSummary: '1995-07-02 06:00 · Delhi, India',
          generatedAt: '2026-12-25T10:00:00.000Z',
          finalMarkdown: hindi,
          disableRemoteArtwork: true,
        }),
      (err: unknown) => err instanceof PdfUnsupportedScriptError && err.code === 'PDF_SCRIPT_UNSUPPORTED'
    );
  });

  // 5. Invalid cover artwork bytes never crash PDF generation
  await check('Gracefully falls back to solid Warm Obsidian cover if artwork bytes are invalid', async () => {
    const buf = await generateReportPdfBuffer({
      orderId: 'ord-badimg-0002',
      reportTitle: 'Annual Forecast',
      category: 'General',
      profileName: 'Dev',
      birthSummary: '1991-01-20 12:00 · Bengaluru, India',
      generatedAt: '2026-12-25T10:00:00.000Z',
      finalMarkdown: '## Overview\n\nValid body text even with broken artwork bytes.',
      coverImageBytes: new Uint8Array([1, 2, 3, 4, 5]),
    });
    const doc = await PDFDocument.load(buf);
    assert.ok(doc.getPageCount() >= 2);
  });

  console.log(`\nVERIFY_SIGNATURE_DOSSIER_PDF: ${passed} passed, 0 failed`);
}

run().catch((err) => {
  console.error('VERIFY_SIGNATURE_DOSSIER_PDF FAILED:', err);
  process.exit(1);
});
```
<!-- SCRIPT_SOURCE_END path="scripts/verifySignatureDossierPdf.ts" bytes="13595" -->

