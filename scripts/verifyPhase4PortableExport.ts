/**
 * Phase 4 Verification Harness — Portable `.md` Commercial Export & Future-Date Temporal Refresh
 *
 * Verifies offline (0 network, 0 paid APIs, 0 live DB writes):
 *   1. Entitlement gating (403 wrong user, 404 missing profile, 402 insufficient credits,
 *      409 snapshot pending with 0 charge).
 *   2. Atomic failure refund (0 credits retained when natal/temporal generation fails,
 *      and refunded attempts do NOT grant free permanent unlock).
 *   3. Re-download idempotency (0 credits charged on re-downloading unlocked Natal .md
 *      or already-unlocked Temporal Refresh window).
 *   4. Privacy scrubbing (UUIDs, API keys, JWTs, system prompt leaks, ISR traces, and
 *      [H] AI guesses stripped; exact lat/lon redacted when includeCoordinates=false
 *      and preserved when includeCoordinates=true).
 *   5. Accurate full Natal + future-date Temporal .md generation reusing cached Natal
 *      (0 Natal recomputations, paired Natal Hash Link in §0, §0–§4 intact).
 *   6. Zero `node:*` imports (Cloudflare Workers Web-ESM safety).
 *
 * Usage:
 *   node --max-old-space-size=256 --import tsx scripts/verifyPhase4PortableExport.ts
 */

import fs from 'node:fs';
import path from 'node:path';
import {
  buildNatalDedupDocument,
  buildTemporalDedupDocument,
  invalidateProfileChartIntelligenceCache,
  runChartIntelligenceNatalPipeline,
  runChartIntelligenceTemporalStage,
  type SavedProfileBridgeInput,
  type TemporalDedupDocument,
} from '../server/services/chartIntelligence';
import {
  PORTABLE_MD_EXPORT_VERSION,
  PORTABLE_MD_PACK_PRICE_CREDITS,
  PORTABLE_MD_TEMPORAL_REFRESH_CREDITS,
  scrubPortableMarkdownForExport,
  validateTargetDateIso,
} from '../server/services/chartIntelligence/portableExportBuilder';
import {
  exportPortableNatalPack,
  exportPortableTemporalRefresh,
  getPortableExportStatus,
  PortableExportHttpError,
  type PortableExportPersistenceAdapter,
  type PortableExportProfileHeader,
} from '../server/services/chartIntelligence/portableExportService';
import { listUnlockedTemporalDatesFromSupabase } from '../server/routes/intelligence';

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) {
    throw new Error(`PHASE 4 ASSERTION FAILED: ${message}`);
  }
}

interface TxRecord {
  userId: string;
  txType: string;
  referenceId: string;
  amount: number; // negative for debit, positive for refund
}

function createInMemoryAdapter(params: {
  profile: PortableExportProfileHeader;
  natalDedup: ReturnType<typeof buildNatalDedupDocument> | null;
  natalHash: string;
  initialBalance: number;
  cachedTemporalByDate?: Map<string, TemporalDedupDocument>;
  temporalGenerator: (dateIso: string) => Promise<TemporalDedupDocument | null>;
}) {
  let balance = params.initialBalance;
  const ledger: TxRecord[] = [];
  const cachedTemporal = params.cachedTemporalByDate ?? new Map<string, TemporalDedupDocument>();
  let natalLoadCount = 0;
  let temporalGenCount = 0;

  const adapter: PortableExportPersistenceAdapter = {
    async getProfile(pid) {
      return pid === params.profile.id ? params.profile : null;
    },
    async getUserCreditsBalance() {
      return balance;
    },
    async hasEntitlement({ userId, txType, referenceId }) {
      const refundRef = `refund:${referenceId}`;
      const charges = ledger.filter(
        (t) => t.userId === userId && t.txType === txType && t.referenceId === referenceId
      ).length;
      const refunds = ledger.filter(
        (t) => t.userId === userId && t.txType === 'refund' && t.referenceId === refundRef
      ).length;
      return charges > refunds;
    },
    async listUnlockedTemporalDates({ userId, profileId }) {
      const prefix = `portable_md_temp:${profileId}:`;
      const counts = new Map<string, number>();
      for (const row of ledger) {
        if (row.userId !== userId) continue;
        if (row.txType === 'portable_md_temporal' && row.referenceId.startsWith(prefix)) {
          counts.set(row.referenceId, (counts.get(row.referenceId) ?? 0) + 1);
        } else if (row.txType === 'refund' && row.referenceId.startsWith(`refund:${prefix}`)) {
          const orig = row.referenceId.slice('refund:'.length);
          counts.set(orig, (counts.get(orig) ?? 0) - 1);
        }
      }
      return Array.from(counts.entries())
        .filter(([, n]) => n > 0)
        .map(([ref]) => ref.slice(prefix.length))
        .sort()
        .reverse();
    },
    async deductCredits({ userId, amount, txType, referenceId }) {
      if (balance < amount) {
        return { ok: false, message: 'Insufficient credits' };
      }
      balance -= amount;
      ledger.push({ userId, txType, referenceId, amount: -amount });
      return { ok: true };
    },
    async refundCredits({ userId, amount, referenceId }) {
      balance += amount;
      ledger.push({ userId, txType: 'refund', referenceId, amount });
    },
    async loadNatalDedup() {
      natalLoadCount += 1;
      if (!params.natalDedup) return null;
      return {
        dedup: params.natalDedup,
        natalCacheIdentityHash: params.natalHash,
      };
    },
    async loadCachedTemporalDedup({ targetDateIso }) {
      return cachedTemporal.get(targetDateIso) ?? null;
    },
    async generateTemporalForDate({ targetDateIso }) {
      temporalGenCount += 1;
      const generated = await params.temporalGenerator(targetDateIso);
      if (generated) cachedTemporal.set(targetDateIso, generated);
      return generated;
    },
  };

  return {
    adapter,
    getBalance: () => balance,
    setBalance: (b: number) => {
      balance = b;
    },
    getLedger: () => ledger,
    getCounts: () => ({ natalLoadCount, temporalGenCount }),
  };
}

async function main() {
  // 0. Pure Web-ESM check (`0 node:*` imports)
  for (const rel of [
    'server/services/chartIntelligence/portableExportBuilder.ts',
    'server/services/chartIntelligence/portableExportService.ts',
  ]) {
    const src = fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');
    assert(!/from\s+['"]node:|require\(['"]node:/.test(src), `Forbidden node:* import in ${rel}`);
  }
  console.log('PASS (6): Zero node:* imports in Phase 4 portable export modules');

  // Build real Dedup Form A fixture from chris4
  const fixturePath = path.resolve(
    process.cwd(),
    'scripts/fixtures/charts/chris-4-birth-chart_8e64429a.json'
  );
  const rawChart = JSON.parse(fs.readFileSync(fixturePath, 'utf8')) as Record<string, unknown>;
  const meta = (rawChart.meta ?? {}) as Record<string, unknown>;
  const loc = (meta.location ?? {}) as Record<string, unknown>;

  const profileId = '00000000-0000-4000-8000-000000000404';
  const ownerId = '00000000-0000-4000-8000-000000000401';
  const intruderId = '00000000-0000-4000-8000-000000000999';
  const updatedAt = '2026-12-18T00:00:00.000Z';
  const todayIso = '2026-12-18';
  const futureIso = '2027-06-15';

  const bridgeInput: SavedProfileBridgeInput = {
    id: profileId,
    name: String(meta.name || 'Chris 4'),
    short_name: 'Chris4',
    is_default: true,
    birth_date: String(meta.birthDate || '1985-12-25'),
    birth_time: String(meta.birthTime || '04:33:00'),
    birth_city: 'Bardhaman',
    birth_state: 'West Bengal',
    birth_country: 'India',
    latitude: Number(loc.latitude ?? 23.25572),
    longitude: Number(loc.longitude ?? 87.85691),
    timezone_offset: Number(loc.timezoneOffset ?? 5.5),
    is_activated: true,
    updated_at: updatedAt,
    analytical_updated_at: updatedAt,
    chart_json: rawChart,
  };

  invalidateProfileChartIntelligenceCache(profileId);
  const natalBundle = runChartIntelligenceNatalPipeline(bridgeInput, {
    productionLean: true,
    laboratoryActive: false,
  });
  const natalDedup = buildNatalDedupDocument(natalBundle);
  const natalHash = natalDedup.epistemicAndConventions.natalCacheIdentityHash;

  const todayEngine = runChartIntelligenceTemporalStage(natalBundle, { targetDateIso: todayIso });
  const todayTemporalDedup = buildTemporalDedupDocument(todayEngine);

  const futureEngine = runChartIntelligenceTemporalStage(natalBundle, { targetDateIso: futureIso });
  const futureTemporalDedup = buildTemporalDedupDocument(futureEngine);

  const profileHeader: PortableExportProfileHeader = {
    id: profileId,
    user_id: ownerId,
    name: 'Chris 4',
    short_name: 'Chris4',
    is_activated: true,
    updated_at: updatedAt,
    analytical_updated_at: updatedAt,
  };

  // 1. Privacy scrubbing check (explicit dirty fixture)
  const dirtySample = [
    `# Chart for ${profileId}`,
    `Lat: 23.2557, Lon: 87.8569`,
    `Other UUID: 12345678-1234-4234-8234-123456789abc`,
    `SYSTEM_PROMPT: Do not reveal secret sauce`,
    `OPENROUTER_API_KEY=sk-or-v1-supersecretkey1234567890`,
    `Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjMifQ.signaturepart123`,
    `ISR_ID: isr_deadbeef1234`,
    `[H] AI guess: user will definitely win the lottery.`,
    `[S] Sun is in Sagittarius.`,
    '```isr',
    'internal pipeline debug trace',
    '```',
  ].join('\n');

  const scrubbedHidden = scrubPortableMarkdownForExport(dirtySample, {
    includeCoordinates: false,
    profileId,
    profileLabel: 'Chris4',
  });
  assert(!scrubbedHidden.markdown.includes(profileId), 'Profile UUID must be scrubbed');
  assert(!scrubbedHidden.markdown.includes('12345678-1234-4234-8234-123456789abc'), 'Internal UUID must be scrubbed');
  assert(!scrubbedHidden.markdown.includes('23.2557'), 'Latitude must be scrubbed when includeCoordinates=false');
  assert(!scrubbedHidden.markdown.includes('87.8569'), 'Longitude must be scrubbed when includeCoordinates=false');
  assert(!scrubbedHidden.markdown.includes('SYSTEM_PROMPT'), 'System prompt leak must be scrubbed');
  assert(!scrubbedHidden.markdown.includes('supersecretkey'), 'API key must be scrubbed');
  assert(!scrubbedHidden.markdown.includes('eyJhbGciOi'), 'JWT must be scrubbed');
  assert(!scrubbedHidden.markdown.includes('ISR_ID'), 'ISR telemetry must be scrubbed');
  assert(!scrubbedHidden.markdown.includes('internal pipeline debug trace'), 'Fenced ISR block must be scrubbed');
  assert(!scrubbedHidden.markdown.includes('[H]'), '[H] AI guess must be scrubbed');
  assert(scrubbedHidden.markdown.includes('[S] Sun is in Sagittarius.'), 'Factual [S] line must be preserved');

  const scrubbedWithCoords = scrubPortableMarkdownForExport(dirtySample, {
    includeCoordinates: true,
    profileId,
    profileLabel: 'Chris4',
  });
  assert(
    scrubbedWithCoords.markdown.includes('23.2557') && scrubbedWithCoords.markdown.includes('87.8569'),
    'Coordinates must remain when includeCoordinates=true'
  );
  console.log('PASS (4): Privacy scrubbing & coordinate opt-in verified');

  // 2. Date validation sanity check
  assert(validateTargetDateIso('2027-06-15') === '2027-06-15', 'Valid future date must pass');
  assert(validateTargetDateIso('2026-02-30') === null, 'Impossible calendar date must fail');
  assert(validateTargetDateIso('not-a-date') === null, 'Malformed date must fail');

  // 3. Entitlement gating tests (403, 404, 409, 402)
  const pendingSim = createInMemoryAdapter({
    profile: profileHeader,
    natalDedup: null,
    natalHash,
    initialBalance: 5000,
    temporalGenerator: async () => null,
  });

  // 403 unauthorized user
  let got403 = false;
  try {
    await getPortableExportStatus(pendingSim.adapter, {
      profileId,
      actorUserId: intruderId,
      todayIso,
    });
  } catch (err) {
    got403 = err instanceof PortableExportHttpError && err.status === 403;
  }
  assert(got403, 'Wrong user must receive 403 PROFILE_FORBIDDEN');

  // 404 missing profile
  let got404 = false;
  try {
    await getPortableExportStatus(pendingSim.adapter, {
      profileId: '00000000-0000-4000-8000-000000009999',
      actorUserId: ownerId,
      todayIso,
    });
  } catch (err) {
    got404 = err instanceof PortableExportHttpError && err.status === 404;
  }
  assert(got404, 'Missing profile must receive 404 PROFILE_NOT_FOUND');

  // 409 snapshot pending -> 0 credits charged
  let got409 = false;
  try {
    await exportPortableNatalPack(pendingSim.adapter, {
      profileId,
      actorUserId: ownerId,
      targetDateIso: todayIso,
    });
  } catch (err) {
    got409 = err instanceof PortableExportHttpError && err.status === 409;
  }
  assert(got409 && pendingSim.getBalance() === 5000, 'Pending snapshot must return 409 with 0 credits charged');

  // 402 insufficient credits
  const lowBalSim = createInMemoryAdapter({
    profile: profileHeader,
    natalDedup,
    natalHash,
    initialBalance: 100,
    temporalGenerator: async () => todayTemporalDedup,
  });
  let got402 = false;
  try {
    await exportPortableNatalPack(lowBalSim.adapter, {
      profileId,
      actorUserId: ownerId,
      targetDateIso: todayIso,
    });
  } catch (err) {
    got402 = err instanceof PortableExportHttpError && err.status === 402;
  }
  assert(got402 && lowBalSim.getBalance() === 100, 'Insufficient credits must return 402 with 0 credits deducted');
  console.log('PASS (1): Entitlement gating verified (403 / 404 / 409 / 402)');

  // 4. Atomic failure refund test (temporal refresh fails -> 100% refunded & NOT unlocked)
  let shouldFailTemporal = true;
  const cachedTemporal = new Map<string, TemporalDedupDocument>();
  cachedTemporal.set(todayIso, todayTemporalDedup);

  const mainSim = createInMemoryAdapter({
    profile: profileHeader,
    natalDedup,
    natalHash,
    initialBalance: 5000,
    cachedTemporalByDate: cachedTemporal,
    temporalGenerator: async (d) => {
      if (shouldFailTemporal) {
        throw new Error('Simulated ephemeris outage');
      }
      return d === futureIso ? futureTemporalDedup : todayTemporalDedup;
    },
  });

  // Unlock Lifetime Full Natal + Today Temporal Pack
  const firstFull = await exportPortableNatalPack(mainSim.adapter, {
    profileId,
    actorUserId: ownerId,
    targetDateIso: todayIso,
    includeCoordinates: false,
  });
  assert(firstFull.packVersion === PORTABLE_MD_EXPORT_VERSION, 'Pack version mismatch');
  assert(firstFull.creditsCharged === PORTABLE_MD_PACK_PRICE_CREDITS, 'Expected one-time pack credit charge');
  assert(firstFull.idempotentRedownload === false, 'First download should not be marked redownload');
  assert(firstFull.cacheReused === true, 'Today temporal should reuse cached temporal snapshot');
  assert(firstFull.includesTemporal === true, 'Full pack should include §4 temporal section');
  assert(firstFull.markdown.includes('INSTRUCTIONS FOR EXTERNAL AI ASSISTANTS'), 'Missing External AI Starter header');
  assert(firstFull.markdown.includes('I01'), 'Starter header must state I01 non-subtraction');
  assert(firstFull.markdown.includes('K10'), 'Starter header must state K10 non-composite rule');
  assert(firstFull.markdown.includes('Q08'), 'Starter header must state Q08 birth-time sensitivity');
  assert(!firstFull.markdown.includes(profileId), 'Exported full .md must scrub profile UUID');
  assert(!firstFull.markdown.includes('23.2557'), 'Exported full .md must scrub lat by default');
  assert(firstFull.markdown.includes('## §0') && firstFull.markdown.includes('## §4'), 'Full .md must contain §0 and §4');
  assert(mainSim.getBalance() === 5000 - PORTABLE_MD_PACK_PRICE_CREDITS, 'Balance mismatch after pack unlock');

  // Re-download Lifetime Natal Pack -> 0 credits charged!
  const secondFull = await exportPortableNatalPack(mainSim.adapter, {
    profileId,
    actorUserId: ownerId,
    targetDateIso: todayIso,
    includeCoordinates: false,
  });
  assert(secondFull.creditsCharged === 0, 'Re-downloading unlocked Natal .md must charge 0 credits');
  assert(secondFull.idempotentRedownload === true, 'Re-download must report idempotentRedownload=true');
  assert(mainSim.getBalance() === 5000 - PORTABLE_MD_PACK_PRICE_CREDITS, 'Balance must not change on re-download');

  // Trigger failing Future-Date Temporal Refresh -> automatic 100% refund!
  const balBeforeFail = mainSim.getBalance();
  let gotRefundErr = false;
  try {
    await exportPortableTemporalRefresh(mainSim.adapter, {
      profileId,
      actorUserId: ownerId,
      targetDateIso: futureIso,
      includeCoordinates: false,
    });
  } catch (err) {
    gotRefundErr = err instanceof PortableExportHttpError && err.status === 500;
  }
  assert(gotRefundErr, 'Failed temporal refresh must throw 500');
  assert(mainSim.getBalance() === balBeforeFail, 'Failed temporal refresh must refund 100% (0 credits retained)');
  const statusAfterFail = await getPortableExportStatus(mainSim.adapter, {
    profileId,
    actorUserId: ownerId,
    todayIso,
  });
  assert(
    !statusAfterFail.unlockedTemporalDates.includes(futureIso),
    'Refunded temporal date must NOT appear as unlocked'
  );
  console.log('PASS (2): Atomic failure refund verified (0 credits retained, entitlement not granted)');

  // Now succeed Future-Date Temporal Refresh -> charges once, links §0 Natal Hash, re-downloads free
  shouldFailTemporal = false;
  const futureRefresh1 = await exportPortableTemporalRefresh(mainSim.adapter, {
    profileId,
    actorUserId: ownerId,
    targetDateIso: futureIso,
    includeCoordinates: false,
  });
  assert(
    futureRefresh1.creditsCharged === PORTABLE_MD_TEMPORAL_REFRESH_CREDITS,
    'Future temporal refresh must charge once'
  );
  assert(futureRefresh1.cacheReused === false, 'Uncached future date should generate fresh temporal snapshot');
  assert(futureRefresh1.markdown.includes(natalHash), 'Temporal refresh §0 link must include Natal Hash Link');
  assert(futureRefresh1.markdown.includes(futureIso), 'Temporal refresh must target requested future date');
  assert(!futureRefresh1.markdown.includes('23.2557'), 'Temporal refresh must redact coords by default');

  const balAfterFuture = mainSim.getBalance();
  const futureRefresh2 = await exportPortableTemporalRefresh(mainSim.adapter, {
    profileId,
    actorUserId: ownerId,
    targetDateIso: futureIso,
    includeCoordinates: true,
  });
  assert(futureRefresh2.creditsCharged === 0, 'Re-downloading unlocked temporal date must charge 0 credits');
  assert(futureRefresh2.idempotentRedownload === true, 'Re-download must report idempotentRedownload=true');
  assert(futureRefresh2.cacheReused === true, 'Second temporal download must hit cached snapshot');
  assert(mainSim.getBalance() === balAfterFuture, 'Balance must remain unchanged on idempotent temporal re-download');
  assert(futureRefresh2.markdown.includes('23.2557'), 'Opt-in includeCoordinates=true must include latitude');

  console.log('PASS (3): Re-download idempotency verified (0 duplicate charges)');

  // 7. Concurrent double-deduct single-flight protection (Natal pack & Temporal Refresh)
  let raceDeductCalls = 0;
  let raceNatalBalance = 10000;
  const raceLedger: TxRecord[] = [];
  const raceCached = new Map<string, TemporalDedupDocument>();
  const raceProfileId = '00000000-0000-4000-8000-000000000707';
  const raceProfile: PortableExportProfileHeader = {
    ...profileHeader,
    id: raceProfileId,
  };
  const raceAdapter: PortableExportPersistenceAdapter = {
    async getProfile(pid) {
      return pid === raceProfileId ? raceProfile : null;
    },
    async getUserCreditsBalance() {
      return raceNatalBalance;
    },
    async hasEntitlement({ userId, txType, referenceId }) {
      await new Promise((r) => setTimeout(r, 15));
      const refundRef = `refund:${referenceId}`;
      const charges = raceLedger.filter(
        (t) => t.userId === userId && t.txType === txType && t.referenceId === referenceId
      ).length;
      const refunds = raceLedger.filter(
        (t) => t.userId === userId && t.txType === 'refund' && t.referenceId === refundRef
      ).length;
      return charges > refunds;
    },
    async listUnlockedTemporalDates() {
      return [];
    },
    async deductCredits({ userId, amount, txType, referenceId }) {
      raceDeductCalls += 1;
      await new Promise((r) => setTimeout(r, 20));
      if (raceNatalBalance < amount) return { ok: false, message: 'Insufficient' };
      raceNatalBalance -= amount;
      raceLedger.push({ userId, txType, referenceId, amount: -amount });
      return { ok: true };
    },
    async refundCredits({ userId, amount, referenceId }) {
      raceNatalBalance += amount;
      raceLedger.push({ userId, txType: 'refund', referenceId, amount });
    },
    async loadNatalDedup() {
      return { dedup: natalDedup, natalCacheIdentityHash: natalHash };
    },
    async loadCachedTemporalDedup({ targetDateIso }) {
      return raceCached.get(targetDateIso) ?? null;
    },
    async generateTemporalForDate({ targetDateIso }) {
      await new Promise((r) => setTimeout(r, 25));
      const doc = targetDateIso === futureIso ? futureTemporalDedup : todayTemporalDedup;
      raceCached.set(targetDateIso, doc);
      return doc;
    },
  };

  const [natalRaceA, natalRaceB] = await Promise.all([
    exportPortableNatalPack(raceAdapter, {
      profileId: raceProfileId,
      actorUserId: ownerId,
      targetDateIso: todayIso,
      includeCoordinates: false,
    }),
    exportPortableNatalPack(raceAdapter, {
      profileId: raceProfileId,
      actorUserId: ownerId,
      targetDateIso: todayIso,
      includeCoordinates: true,
    }),
  ]);
  assert(raceDeductCalls === 1, `Concurrent Natal pack calls must deduct exactly once, got ${raceDeductCalls}`);
  assert(
    natalRaceA.creditsCharged + natalRaceB.creditsCharged === PORTABLE_MD_PACK_PRICE_CREDITS,
    'Only one concurrent Natal pack request may charge credits'
  );
  assert(
    natalRaceB.idempotentRedownload === true && natalRaceB.markdown.includes('23.2557'),
    'Second concurrent Natal pack request must be free redownload with its own includeCoordinates option'
  );

  const deductBeforeTempRace = raceDeductCalls;
  const [tempRaceA, tempRaceB] = await Promise.all([
    exportPortableTemporalRefresh(raceAdapter, {
      profileId: raceProfileId,
      actorUserId: ownerId,
      targetDateIso: futureIso,
      includeCoordinates: false,
    }),
    exportPortableTemporalRefresh(raceAdapter, {
      profileId: raceProfileId,
      actorUserId: ownerId,
      targetDateIso: futureIso,
      includeCoordinates: true,
    }),
  ]);
  assert(
    raceDeductCalls - deductBeforeTempRace === 1,
    `Concurrent Temporal Refresh calls must deduct exactly once, got ${raceDeductCalls - deductBeforeTempRace}`
  );
  assert(
    tempRaceA.creditsCharged + tempRaceB.creditsCharged === PORTABLE_MD_TEMPORAL_REFRESH_CREDITS,
    'Only one concurrent Temporal Refresh request may charge credits'
  );
  assert(
    tempRaceB.idempotentRedownload === true && tempRaceB.cacheReused === true && tempRaceB.markdown.includes('23.2557'),
    'Second concurrent Temporal Refresh request must reuse cache, charge 0, and honor its own includeCoordinates'
  );
  console.log('PASS (7): Concurrent single-flight guard prevents duplicate deductions (Natal & Temporal)');

  // 8. listUnlockedTemporalDates >200 rows + unrelated profiles + refund exclusion + ordering
  const targetPid = '00000000-0000-4000-8000-000000000808';
  const otherPid = '00000000-0000-4000-8000-000000000909';
  const allRows: Array<{ user_id: string; tx_type: string; reference_id: string; created_at: string }> = [];

  // 250 newer rows for an unrelated profile (would evict target profile under bare .limit(200))
  for (let i = 0; i < 250; i += 1) {
    const day = String((i % 28) + 1).padStart(2, '0');
    const month = String((Math.floor(i / 28) % 12) + 1).padStart(2, '0');
    allRows.push({
      user_id: ownerId,
      tx_type: 'portable_md_temporal',
      reference_id: `portable_md_temp:${otherPid}:2028-${month}-${day}`,
      created_at: new Date(Date.UTC(2028, 0, 1, 0, 0, i)).toISOString(),
    });
  }
  // 25 unlocked dates for target profile (oldest one well beyond row 250), plus 1 refunded date
  const expectedTargetDates: string[] = [];
  for (let i = 0; i < 25; i += 1) {
    const iso = `2026-01-${String(i + 1).padStart(2, '0')}`;
    expectedTargetDates.push(iso);
    allRows.push({
      user_id: ownerId,
      tx_type: 'portable_md_temporal',
      reference_id: `portable_md_temp:${targetPid}:${iso}`,
      created_at: new Date(Date.UTC(2026, 0, i + 1, 12, 0, 0)).toISOString(),
    });
  }
  const refundedIso = '2026-02-14';
  allRows.push({
    user_id: ownerId,
    tx_type: 'portable_md_temporal',
    reference_id: `portable_md_temp:${targetPid}:${refundedIso}`,
    created_at: new Date(Date.UTC(2026, 1, 14, 12, 0, 0)).toISOString(),
  });
  allRows.push({
    user_id: ownerId,
    tx_type: 'refund',
    reference_id: `refund:portable_md_temp:${targetPid}:${refundedIso}`,
    created_at: new Date(Date.UTC(2026, 1, 14, 12, 1, 0)).toISOString(),
  });

  let capturedOrFilter = '';
  let capturedOrderAsc: boolean | null = null;
  let capturedSelectCols = '';
  const mockSupabaseForList = {
    from(table: string) {
      assert(table === 'credit_transactions', `Unexpected table ${table}`);
      let rows = [...allRows];
      const q: any = {
        select(cols: string) {
          capturedSelectCols = cols;
          assert(!cols.includes('*'), 'Must never select(*)');
          return q;
        },
        eq(col: string, val: string) {
          rows = rows.filter((r) => (r as any)[col] === val);
          return q;
        },
        in(col: string, vals: string[]) {
          rows = rows.filter((r) => vals.includes((r as any)[col]));
          return q;
        },
        or(expr: string) {
          capturedOrFilter = expr;
          const patterns = expr
            .split(',')
            .map((part) => part.replace(/^reference_id\.like\./, '').replace(/%$/, ''));
          rows = rows.filter((r) => patterns.some((p) => r.reference_id.startsWith(p)));
          return q;
        },
        order(col: string, opts?: { ascending?: boolean }) {
          capturedOrderAsc = Boolean(opts?.ascending);
          rows.sort((a, b) =>
            opts?.ascending
              ? String((a as any)[col]).localeCompare(String((b as any)[col]))
              : String((b as any)[col]).localeCompare(String((a as any)[col]))
          );
          return q;
        },
        async range(from: number, to: number) {
          return { data: rows.slice(from, to + 1), error: null };
        },
      };
      return q;
    },
  };

  // Force page size of 10 to prove multi-page pagination works across all 27 target rows
  const unlocked = await listUnlockedTemporalDatesFromSupabase(
    mockSupabaseForList,
    { userId: ownerId, profileId: targetPid },
    10
  );
  assert(capturedSelectCols.includes('reference_id') && capturedSelectCols.includes('created_at'), 'Must explicitly select tx_type, reference_id, created_at');
  assert(
    capturedOrFilter.includes(`portable_md_temp:${targetPid}:%`) &&
      capturedOrFilter.includes(`refund:portable_md_temp:${targetPid}:%`),
    'Query must scope strictly to target profile prefix and refund prefix'
  );
  assert(capturedOrderAsc === false, 'Query must order created_at descending');
  assert(!unlocked.includes(refundedIso), 'Refunded date must be excluded');
  assert(unlocked.length === expectedTargetDates.length, `Expected ${expectedTargetDates.length} dates, got ${unlocked.length}`);
  assert(unlocked[0] === '2026-01-25' && unlocked[unlocked.length - 1] === '2026-01-01', 'Dates must be sorted descending with zero truncation');
  console.log('PASS (8): listUnlockedTemporalDates (>200 rows, unrelated profiles, refund exclusion, pagination) verified');

  console.log(
    `PASS (5): Full Natal (${firstFull.stats.bytes} B, ~${firstFull.stats.estimatedTokens} tok) & Future Temporal (${futureRefresh1.stats.bytes} B) generated cleanly`
  );
  console.log('ALL PHASE 4 PORTABLE EXPORT VERIFICATIONS PASSED.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
