/**
 * Subphase 3.2 Verification Harness — Snapshot Persistence, Selective Retrieval,
 * & All 14 Chart Intelligence Dashboard Pillars Rendering (100% OFFLINE: ZERO LLM / LIVE API / LIVE DB CALLS)
 *
 * Run:
 *   npx tsx scripts/verifySubphase32DashboardAndSnapshots.ts
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import type { SupabaseClient } from '@supabase/supabase-js';

import {
  buildAllNatalSlicesMap,
  buildLineageIndex,
  buildMultiFrameSlicesMap,
  buildTemporalLineageIndex,
  CHART_INTELLIGENCE_BUNDLE_VERSION,
  CHART_INTELLIGENCE_HOUSE_FRAMES,
  computeProfileAnalyticalRevisions,
  extractNatalTemporalCore,
  invalidateProfileChartIntelligenceCache,
  projectChartIntelligenceSlice,
  projectOverviewTimingOverlay,
  runChartIntelligenceNatalPipeline,
  runChartIntelligenceTemporalStage,
  setNatalPipelineObserverForTest,
  type ChartIntelligenceEngineResult,
  type ChartIntelligenceHouseFrame,
  type ChartIntelligenceNatalBundle,
  type ChartIntelligenceSliceKey,
  type SavedProfileBridgeInput,
} from '../server/services/chartIntelligence';
import {
  compressFrameSlicesMapForStorage,
  compressJsonForStorage,
  compressSliceMapForStorage,
  decompressJsonFromStorage,
  isCompressedJsonEnvelope,
} from '../server/services/chartIntelligence/compression';
import {
  persistSnapshotToSupabase,
  setSnapshotStoreSupabaseOverrideForTest,
  upsertTemporalSnapshotToSupabase,
} from '../server/services/chartIntelligenceSnapshotStore';
import { setSupabaseAdminOverrideForTest } from '../server/lib/supabaseAdmin';
import { clearVerifiedTokenCacheForTests } from '../server/middleware/auth';
import intelligenceRouter from '../server/routes/intelligence';
import type { CompiledChartData } from '../server/services/chartCompiler';

import { AuthContext, type AppUser, type AuthContextValue } from '../components/app/AuthContext';
import {
  IntelligenceContext,
  type IntelligenceContextValue,
} from '../components/app/intelligence/IntelligenceContext';
import IntelligenceViewRenderer from '../components/app/intelligence/IntelligenceViewRenderer';
import {
  INTELLIGENCE_PILLARS,
  type BridgeProvenanceClient,
  type IntelligenceProfileMeta,
  type IntelligenceSliceResponse,
  type IntelligenceSummaryResponse,
} from '../components/app/intelligence/intelligenceTypes';
import { DEFAULT_WORKSTATION_STATE } from '../components/app/intelligence/workstationPresets';

const NATAL_SLICE_KEYS: ChartIntelligenceSliceKey[] = [
  'overview',
  'dependability',
  'planets',
  'ascendant',
  'houses',
  'vargas',
  'dispositors',
  'structural',
  'yogas_doshas',
  'modifications',
  'conflicts',
  'deliverability',
];

const TEMPORAL_SLICE_KEYS: ChartIntelligenceSliceKey[] = ['domains', 'temporal'];
const ALL_CONSUMER_SLICE_KEYS: ChartIntelligenceSliceKey[] = [
  ...NATAL_SLICE_KEYS,
  ...TEMPORAL_SLICE_KEYS,
];

function jsonBytes(val: unknown): number {
  return Buffer.byteLength(JSON.stringify(val), 'utf8');
}

function loadChartFixture(fileName: string): CompiledChartData {
  const fullPath = path.resolve(process.cwd(), 'scripts/fixtures/charts', fileName);
  assert(fs.existsSync(fullPath), `Missing chart fixture: ${fullPath}`);
  return JSON.parse(fs.readFileSync(fullPath, 'utf8')) as CompiledChartData;
}

function buildSavedProfileFromChart(
  raw: CompiledChartData,
  profileId: string,
  nameOverride?: string
): SavedProfileBridgeInput & { user_id: string } {
  const rec = raw as unknown as Record<string, unknown>;
  const meta = (rec.meta ?? {}) as Record<string, unknown>;
  const loc = (meta.location ?? {}) as Record<string, unknown>;
  const input = (rec.inputDetails ?? rec.input_details ?? {}) as Record<string, unknown>;
  const name = nameOverride || String(meta.name || input.name || 'Fixture Profile');
  const birthDate = String(meta.birthDate || input.dateOfBirth || '1985-12-25');
  const birthTime = String(meta.birthTime || input.timeOfBirth || '04:33:00');
  const place = String(input.place || input.birthPlace || 'Bardhaman');

  return {
    id: profileId,
    user_id: '00000000-0000-4000-8000-000000000001',
    name,
    short_name: name.split(' ')[0],
    is_default: true,
    birth_date: birthDate,
    birth_time: birthTime,
    birth_city: place,
    birth_state: null,
    birth_country: 'India',
    latitude: Number(loc.latitude ?? input.latitude ?? 23.25572),
    longitude: Number(loc.longitude ?? input.longitude ?? 87.85691),
    timezone_offset: Number(loc.timezoneOffset ?? input.timezone ?? 5.5),
    is_activated: true,
    updated_at: '2026-12-10T08:00:00.000Z',
    analytical_updated_at: '2026-12-10T08:00:00.000Z',
    chart_json: raw,
  };
}

function verifyMigrationContracts() {
  const migrationsDir = path.resolve(process.cwd(), 'supabase/migrations');
  const m025 = fs.readFileSync(path.join(migrationsDir, '025_profile_analytical_snapshots.sql'), 'utf8');
  const m028 = fs.readFileSync(path.join(migrationsDir, '028_snapshot_rpc_and_temporal_cache.sql'), 'utf8');
  const m029 = fs.readFileSync(path.join(migrationsDir, '029_snapshot_compression.sql'), 'utf8');
  const m038 = fs.readFileSync(path.join(migrationsDir, '038_profile_analytical_updated_at.sql'), 'utf8');
  const m039 = fs.readFileSync(path.join(migrationsDir, '039_profile_canonical_layer_a.sql'), 'utf8');

  assert(/CREATE TABLE IF NOT EXISTS public\.profile_analytical_snapshots/i.test(m025));
  assert(/ENABLE ROW LEVEL SECURITY/i.test(m025));
  assert(/auth\.uid\(\) = user_id/i.test(m025));

  assert(/CREATE TABLE IF NOT EXISTS public\.profile_temporal_snapshots/i.test(m028));
  assert(/CREATE OR REPLACE FUNCTION public\.get_natal_snapshot_slice/i.test(m028));
  assert(/CREATE OR REPLACE FUNCTION public\.get_natal_snapshot_lineage_entry/i.test(m028));
  assert(/s\.slices_json -> p_slice_key/i.test(m028));

  assert(/__codec/i.test(m029));
  assert(/lineage_index_json \? '__codec'/i.test(m029));

  assert(/analytical_updated_at/i.test(m038));
  assert(/canonical_layer_a_json/i.test(m039));
  console.log('✓ Step 1: Supabase snapshot migrations (025, 028, 029, 038, 039) verified on disk.');
}

function createSnapshotTestSupabaseDb() {
  const users = new Map<string, Record<string, unknown>>();
  const profiles = new Map<string, Record<string, unknown>>();
  const snapshots = new Map<string, Record<string, unknown>>();
  const temporalSnapshots = new Map<string, Record<string, unknown>>();
  const dailyTransits = new Map<string, Record<string, unknown>>();
  const prepQueue = new Map<string, Record<string, unknown>>();

  const snapshotsKey = (r: Record<string, unknown>) =>
    `${r.profile_id}::${r.natal_cache_identity_hash}::${r.engine_bundle_version}`;
  const temporalKey = (r: Record<string, unknown>) =>
    `${r.profile_id}::${r.target_date_iso}::${r.transit_variant_key}::${r.engine_bundle_version}`;

  const client = {
    auth: {
      async getUser(token: string) {
        const userId = token.startsWith('token-') ? token.slice('token-'.length) : token;
        const u = users.get(userId);
        if (!u) {
          return { data: { user: null }, error: { message: 'Invalid token' } };
        }
        return {
          data: {
            user: {
              id: u.id,
              email: u.email,
              user_metadata: { full_name: u.full_name },
            },
          },
          error: null,
        };
      },
    },

    async rpc(fnName: string, args: Record<string, unknown>) {
      if (fnName === 'get_natal_snapshot_slice') {
        const rows = Array.from(snapshots.values()).filter(
          (r) =>
            r.profile_id === args.p_profile_id &&
            r.user_id === args.p_user_id &&
            r.engine_bundle_version === args.p_bundle_version
        );
        if (rows.length === 0) return { data: [], error: null };
        const row = rows[0];
        const houseFrame = String(args.p_house_frame || 'whole_sign');
        const sliceKey = String(args.p_slice_key);
        const slicesJson = (row.slices_json ?? {}) as Record<string, unknown>;
        const frameSlices = (row.frame_slices_json ?? {}) as Record<string, Record<string, unknown>>;
        const slicePayload =
          houseFrame === 'whole_sign'
            ? slicesJson[sliceKey] ?? null
            : frameSlices?.[houseFrame]?.[sliceKey] ?? slicesJson[sliceKey] ?? null;
        return {
          data: [
            {
              natal_cache_identity_hash: row.natal_cache_identity_hash,
              engine_bundle_version: row.engine_bundle_version,
              bridge_status: row.bridge_status,
              dataset_provenance_json: row.dataset_provenance_json,
              slice_payload: slicePayload,
              updated_at: row.updated_at,
            },
          ],
          error: null,
        };
      }

      if (fnName === 'get_natal_snapshot_lineage_entry') {
        const rows = Array.from(snapshots.values()).filter(
          (r) =>
            r.profile_id === args.p_profile_id &&
            r.user_id === args.p_user_id &&
            r.engine_bundle_version === args.p_bundle_version
        );
        if (rows.length === 0) return { data: [], error: null };
        const row = rows[0];
        const idx = (row.lineage_index_json ?? {}) as Record<string, unknown>;
        const entityRef = String(args.p_entity_ref);
        return {
          data: [
            {
              natal_cache_identity_hash: row.natal_cache_identity_hash,
              engine_bundle_version: row.engine_bundle_version,
              dataset_provenance_json: row.dataset_provenance_json,
              lineage_entry: '__codec' in idx ? idx : idx[entityRef] ?? null,
              updated_at: row.updated_at,
            },
          ],
          error: null,
        };
      }

      if (fnName === 'enqueue_profile_preparation') {
        return { data: null, error: null };
      }

      return { data: null, error: { code: '42883', message: `Unknown RPC ${fnName}` } };
    },

    from(table: string) {
      const filters: Array<{ op: 'eq' | 'gt' | 'lt' | 'in'; col: string; val: unknown }> = [];
      let selectCols: string[] | null = null;
      let limitVal = 1000;
      let orderByCol: string | null = null;
      let orderAsc = true;

      const storeForTable = () => {
        if (table === 'users') return users;
        if (table === 'profiles') return profiles;
        if (table === 'profile_analytical_snapshots') return snapshots;
        if (table === 'profile_temporal_snapshots') return temporalSnapshots;
        if (table === 'daily_transits') return dailyTransits;
        if (table === 'profile_preparation_queue') return prepQueue;
        return new Map<string, Record<string, unknown>>();
      };

      const pickCols = (row: Record<string, unknown>) => {
        if (!selectCols || selectCols.includes('*')) return { ...row };
        const out: Record<string, unknown> = {};
        for (const c of selectCols) {
          if (c in row) out[c] = row[c];
        }
        return out;
      };

      const queryRows = () => {
        let rows = Array.from(storeForTable().values()).filter((r) =>
          filters.every((f) => {
            if (f.op === 'eq') return r[f.col] === f.val;
            if (f.op === 'gt') return String(r[f.col] || '') > String(f.val || '');
            if (f.op === 'lt') return String(r[f.col] || '') < String(f.val || '');
            if (f.op === 'in') return Array.isArray(f.val) && f.val.includes(r[f.col]);
            return true;
          })
        );
        if (orderByCol) {
          const col = orderByCol;
          rows = rows.sort((a, b) => {
            const av = String(a[col] || '');
            const bv = String(b[col] || '');
            return orderAsc ? av.localeCompare(bv) : bv.localeCompare(av);
          });
        }
        return rows.slice(0, limitVal).map(pickCols);
      };

      const builder: Record<string, unknown> = {
        select(cols = '*') {
          selectCols = cols === '*' ? null : cols.split(',').map((s) => s.trim()).filter(Boolean);
          return builder;
        },
        eq(col: string, val: unknown) {
          filters.push({ op: 'eq', col, val });
          return builder;
        },
        gt(col: string, val: unknown) {
          filters.push({ op: 'gt', col, val });
          return builder;
        },
        lt(col: string, val: unknown) {
          filters.push({ op: 'lt', col, val });
          return builder;
        },
        in(col: string, val: unknown) {
          filters.push({ op: 'in', col, val });
          return builder;
        },
        order(col: string, opts?: { ascending?: boolean }) {
          orderByCol = col;
          orderAsc = opts?.ascending !== false;
          return builder;
        },
        limit(n: number) {
          limitVal = n;
          return builder;
        },
        async maybeSingle() {
          const rows = queryRows();
          return { data: rows[0] ?? null, error: null };
        },
        async single() {
          const rows = queryRows();
          return rows[0]
            ? { data: rows[0], error: null }
            : { data: null, error: { code: 'PGRST116', message: 'Not found' } };
        },
        async upsert(payload: Record<string, unknown> | Array<Record<string, unknown>>) {
          const list = Array.isArray(payload) ? payload : [payload];
          const store = storeForTable();
          const nowIso = new Date().toISOString();
          for (const item of list) {
            const row: Record<string, unknown> = { ...item, updated_at: item.updated_at ?? nowIso };
            if (table === 'profile_analytical_snapshots') {
              store.set(snapshotsKey(row), row);
            } else if (table === 'profile_temporal_snapshots') {
              store.set(temporalKey(row), row);
            } else {
              store.set(String(row.id ?? `${store.size + 1}`), row);
            }
          }
          return { data: list, error: null };
        },
        update(patch: Record<string, unknown>) {
          return {
            async eq(col: string, val: unknown) {
              const store = storeForTable();
              for (const [k, row] of store.entries()) {
                if (row[col] === val) {
                  store.set(k, { ...row, ...patch });
                }
              }
              return { data: null, error: null };
            },
          };
        },
        then(resolve: (val: { data: unknown[]; error: null }) => void) {
          resolve({ data: queryRows(), error: null });
        },
      };

      return builder;
    },
  };

  return {
    client: client as unknown as SupabaseClient,
    users,
    profiles,
    snapshots,
    temporalSnapshots,
  };
}

function buildUserContextValue(user: AppUser): AuthContextValue {
  return {
    isConfigured: true,
    isLoading: false,
    isPreviewMode: false,
    session: null,
    authUser: null,
    appUser: user,
    stats: { savedProfiles: 1, successfulReferrals: 0 },
    astrologyMode: 'vedic',
    setAstrologyMode: () => {},
    isPasswordRecovery: false,
    error: null,
    refreshUser: async () => {},
    clearPasswordRecovery: () => {},
    enterPreviewMode: () => {},
    exitPreviewMode: () => {},
    signOut: async () => {},
    getAccessToken: async () => `token-${user.id}`,
  };
}

function buildMockIntelligenceContextValue(params: {
  profileMeta: IntelligenceProfileMeta;
  chartJson: CompiledChartData;
  summary: IntelligenceSummaryResponse;
  slicesByKeyAndFrame: Map<string, IntelligenceSliceResponse>;
  isLabMode: boolean;
  canUseLabMode: boolean;
  houseFrame: ChartIntelligenceHouseFrame;
  targetDate: string;
}): IntelligenceContextValue {
  const {
    profileMeta,
    chartJson,
    summary,
    slicesByKeyAndFrame,
    isLabMode,
    canUseLabMode,
    houseFrame,
    targetDate,
  } = params;

  const getCachedSlice = (
    sliceKey: ChartIntelligenceSliceKey,
    opts?: { houseFrame?: ChartIntelligenceHouseFrame; targetDate?: string }
  ): IntelligenceSliceResponse | null => {
    const frame = opts?.houseFrame || houseFrame;
    const d = opts?.targetDate || targetDate;
    return (
      slicesByKeyAndFrame.get(`${frame}::${d}::${sliceKey}`) ??
      slicesByKeyAndFrame.get(`${frame}::${targetDate}::${sliceKey}`) ??
      slicesByKeyAndFrame.get(`whole_sign::${targetDate}::${sliceKey}`) ??
      null
    );
  };

  return {
    profiles: [profileMeta],
    activeProfileId: profileMeta.id,
    setActiveProfileId: () => {},
    targetDate,
    setTargetDate: () => {},
    houseFrame,
    setHouseFrame: () => {},
    isLabMode,
    setIsLabMode: () => {},
    canUseLabMode,
    isPreviewMode: false,
    loadingProfiles: false,
    loadingSummary: false,
    loadingSlice: false,
    refreshing: false,
    error: null,
    profilesError: null,
    summaryError: null,
    preparingState: null,
    hasBootstrappedCurrentConfig: true,
    setActiveViewSliceKey: () => {},
    getSliceError: () => null,
    summary,
    getCachedSlice,
    loadSlice: async () => {},
    loadSlicesBatch: async () => {},
    retryProfiles: async () => {},
    retrySummary: async () => {},
    checkSnapshotReady: async () => {},
    retrySlice: async () => {},
    refreshSnapshot: async () => {},
    activeInspectorRef: null,
    inspectorOpen: false,
    inspectorLoading: false,
    inspectorError: null,
    inspectorData: null,
    openInspector: () => {},
    closeInspector: () => {},
    runLabProviderDiff: async () => null,
    acquireTransits: async () => ({ ok: true }),
    comparedEntities: [],
    setComparedEntities: () => {},
    toggleComparedEntity: () => {},
    clearComparedEntities: () => {},
    focusedHouse: null,
    setFocusedHouse: () => {},
    focusedDomain: null,
    setFocusedDomain: () => {},
    timeHorizonPreset: 'current',
    setTimeHorizonPreset: () => {},
    fontSizeMode: 'medium',
    setFontSize: () => {},
    isWorkstationMode: false,
    setIsWorkstationMode: () => {},
    workstationState: DEFAULT_WORKSTATION_STATE,
    updateWorkstationState: () => {},
    resetWorkstationState: () => {},
    savedWorkspaces: [],
    savedWorkspacesLimit: 20,
    loadingSavedWorkspaces: false,
    savingWorkspace: false,
    savedWorkspacesError: null,
    activeWorkspaceId: null,
    activePresetId: null,
    activeWorkspaceName: 'Default',
    isWorkspaceDirty: false,
    workspacesModalOpen: false,
    workspacesModalTab: 'presets',
    openWorkspacesModal: () => {},
    closeWorkspacesModal: () => {},
    loadSavedWorkspaces: async () => {},
    applyWorkspacePreset: () => {},
    loadSavedWorkspace: () => {},
    saveCurrentWorkspaceAsNew: async () => ({ ok: true }),
    overwriteSavedWorkspace: async () => ({ ok: true }),
    renameSavedWorkspace: async () => ({ ok: true }),
    duplicateSavedWorkspace: async () => ({ ok: true }),
    deleteSavedWorkspace: async () => ({ ok: true }),
    chartStyle: 'north',
    setChartStyle: () => {},
    chartJson: chartJson as unknown as IntelligenceContextValue['chartJson'],
    chartJsonProfileId: profileMeta.id,
    chartDailyTransits: null,
    chartProfileGender: 'male',
    chartDossier: null,
    chartLifeContextCompleteness: 0.75,
    loadingChartJson: false,
    chartJsonError: null,
    loadChartJson: async () => {},
    retryChartJson: async () => {},
    updateCachedDossier: () => {},
    chartProvenance: {
      profileIdMatches: true,
      chartAscendantSign: String(
        ((chartJson as unknown as Record<string, unknown>).ascendant as { sign?: string } | undefined)?.sign || ''
      ),
      summaryAscendantSign: String(
        ((summary.overview?.anchors as Record<string, unknown> | undefined)?.ascendant as Record<string, unknown> | undefined)?.sign || ''
      ),
      ascendantMatches: true,
      ayanamsha: 'Lahiri',
      providerLabel: 'deterministic',
      generatedAt: profileMeta.updated_at,
      nodeConvention: 'true',
      nodeConventionExplicit: true,
      activeHouseFrame: houseFrame,
      houseFrameNote: null,
      shadbalaNote: '7-planet Shadbala',
      provenanceMismatchNote: null,
    },
  };
}

async function run() {
  const startedAt = Date.now();
  verifyMigrationContracts();

  // Check pillar count invariant: 14 Chart Intelligence pillars
  assert.equal(
    INTELLIGENCE_PILLARS.length,
    14,
    `Expected 14 Chart Intelligence pillars, got ${INTELLIGENCE_PILLARS.length}`
  );

  // 2. Verify snapshot compression & size budgets across all 3 repo chart fixtures
  const fixtureFiles = [
    'chris-3-birth-chart_0f73e755.json',
    'chris-4-birth-chart_8e64429a.json',
    'chris-new-birth-chart_c00320ea.json',
  ];
  const targetDateIso = new Date().toISOString().slice(0, 10);
  const altTargetDateIso = targetDateIso === '2026-12-15' ? '2026-12-16' : '2026-12-15';

  let primaryEngine: ChartIntelligenceEngineResult | null = null;
  let primaryNatalBundle: ChartIntelligenceNatalBundle | null = null;
  let primaryChart: CompiledChartData | null = null;
  let primaryProfile: (SavedProfileBridgeInput & { user_id: string }) | null = null;

  for (let i = 0; i < fixtureFiles.length; i++) {
    const fName = fixtureFiles[i];
    const chart = loadChartFixture(fName);
    const profile = buildSavedProfileFromChart(
      chart,
      `11111111-1111-4111-8111-11111111110${i + 1}`,
      fName.replace(/\.json$/, '')
    );
    const natalEngine = await runChartIntelligenceNatalPipeline(profile, { laboratoryActive: false });
    const fullEngine = runChartIntelligenceTemporalStage(natalEngine, {
      targetDateIso,
      laboratoryActive: false,
    });
    const natalSlices = buildAllNatalSlicesMap(fullEngine);
    for (const sk of NATAL_SLICE_KEYS) {
      assert(natalSlices[sk], `[${fName}] missing natal slice '${sk}'`);
    }
    const frameSlices = buildMultiFrameSlicesMap(fullEngine);
    assert(frameSlices.sripati && frameSlices.placidus, `[${fName}] missing sripati/placidus pre-projected frames`);

    const compressedSlices = await compressSliceMapForStorage(
      natalSlices as unknown as Record<string, Record<string, unknown>>
    );
    const compressedFrames = await compressFrameSlicesMapForStorage(frameSlices);
    assert(isCompressedJsonEnvelope(compressedSlices.overview), `[${fName}] overview slice must use gzip envelope`);
    const decompressedOverview = await decompressJsonFromStorage(compressedSlices.overview);
    assert(
      JSON.stringify(decompressedOverview) === JSON.stringify(natalSlices.overview),
      `[${fName}] overview gzip round-trip mismatch`
    );

    const lineageIndex = buildLineageIndex(fullEngine);
    const compressedLineage = await compressJsonForStorage(lineageIndex);
    const temporalCore = extractNatalTemporalCore(natalEngine);
    const compressedTemporalCore = await compressJsonForStorage(temporalCore);

    const domainsSlice = projectChartIntelligenceSlice(fullEngine, 'domains', {
      houseFrame: 'whole_sign',
      laboratoryActive: false,
    });
    const temporalSlice = projectChartIntelligenceSlice(fullEngine, 'temporal', {
      houseFrame: 'whole_sign',
      laboratoryActive: false,
    });
    assert(domainsSlice.data && temporalSlice.data, `[${fName}] missing temporal slices`);

    const compressedTotalBytes =
      jsonBytes(natalSlices.overview?.data ?? {}) +
      jsonBytes(compressedSlices) +
      jsonBytes(compressedFrames) +
      jsonBytes(compressedLineage) +
      jsonBytes(compressedTemporalCore);
    assert(
      compressedTotalBytes < 450 * 1024,
      `[${fName}] compressed snapshot row ${(compressedTotalBytes / 1024).toFixed(1)} KB exceeds 450 KB budget`
    );
    console.log(
      `✓ Step 2 [${fName}]: 12 natal + 2 temporal slices + sripati/placidus verified (${(
        compressedTotalBytes / 1024
      ).toFixed(1)} KB total compressed)`
    );

    if (fName.includes('chris-4')) {
      primaryEngine = fullEngine;
      primaryNatalBundle = natalEngine;
      primaryChart = chart;
      primaryProfile = profile;
    }
  }

  assert(
    primaryEngine && primaryNatalBundle && primaryChart && primaryProfile,
    'chris-4 primary fixture must be prepared'
  );

  // 3. Persist snapshot into simulated Supabase & hit EVERY Express /api/intelligence/* endpoint under cold CF Worker mode with 0 pipeline calls
  const db = createSnapshotTestSupabaseDb();
  setSupabaseAdminOverrideForTest(db.client);
  setSnapshotStoreSupabaseOverrideForTest(db.client);
  clearVerifiedTokenCacheForTests();

  const ownerId = primaryProfile.user_id;
  const adminId = '00000000-0000-4000-8000-000000000099';
  const baseUser = (id: string, isAdmin: boolean): AppUser => ({
    id,
    email: `${id}@cosmiccouncil.test`,
    full_name: isAdmin ? 'Admin Tester' : 'Owner Tester',
    tier: 'guru',
    credits_balance: 500,
    currency_pref: 'USD',
    default_expert: 'vedic_astrologer',
    default_output: 'balanced',
    default_language: 'english',
    referral_code: `REF-${id.slice(0, 6)}`,
    referred_by: null,
    must_change_password: false,
    is_admin: isAdmin,
    account_status: 'active',
    created_at: '2026-12-01T00:00:00.000Z',
  });
  db.users.set(ownerId, baseUser(ownerId, false) as unknown as Record<string, unknown>);
  db.users.set(adminId, baseUser(adminId, true) as unknown as Record<string, unknown>);
  db.profiles.set(primaryProfile.id, {
    ...primaryProfile,
    updated_at: primaryProfile.updated_at,
    analytical_updated_at: primaryProfile.analytical_updated_at,
  });

  // Persist compressed natal snapshot + today's temporal snapshot
  const natalSlices = buildAllNatalSlicesMap(primaryEngine);
  const frameSlices = buildMultiFrameSlicesMap(primaryEngine);
  const lineageIndex = buildLineageIndex(primaryEngine);
  const natalTemporalCore = extractNatalTemporalCore(primaryNatalBundle);

  const primaryRevisions = computeProfileAnalyticalRevisions(primaryProfile);
  await persistSnapshotToSupabase(ownerId, String(primaryProfile.updated_at), {
    profileId: primaryProfile.id,
    userId: ownerId,
    natalCacheIdentityHash: primaryEngine.natalCacheIdentityHash,
    engineBundleVersion: CHART_INTELLIGENCE_BUNDLE_VERSION,
    birthInputRevision: primaryRevisions.birthInputRevision,
    chartInputRevision: primaryRevisions.chartInputRevision,
    bridgeStatus: primaryEngine.bridge.bridgeReport.bridgeStatus,
    bridgeReport: primaryEngine.bridge.bridgeReport,
    summaryProjection: natalSlices.overview?.data ?? {},
    natalSlices: natalSlices as unknown as Record<string, Record<string, unknown>>,
    frameSlices,
    lineageIndex,
    natalTemporalCore,
    updatedAtUtc: String(primaryProfile.updated_at),
  });
  assert(db.snapshots.size === 1, 'persistSnapshotToSupabase must persist snapshot row');

  const domainsToday = projectChartIntelligenceSlice(primaryEngine, 'domains', {
    houseFrame: 'whole_sign',
    laboratoryActive: false,
  });
  const temporalToday = projectChartIntelligenceSlice(primaryEngine, 'temporal', {
    houseFrame: 'whole_sign',
    laboratoryActive: false,
  });

  await upsertTemporalSnapshotToSupabase({
    profileId: primaryProfile.id,
    userId: ownerId,
    natalCacheIdentityHash: primaryEngine.natalCacheIdentityHash,
    targetDateIso,
    houseFrame: 'whole_sign',
    transitVariantKey: 'deterministic_local',
    temporalSlice: temporalToday,
    domainsSlice: domainsToday,
    overviewTiming: projectOverviewTimingOverlay(primaryEngine),
    timingRadar: null,
  });
  assert(db.temporalSnapshots.size === 1, 'upsertTemporalSnapshotToSupabase must persist temporal snapshot row');

  // Clear in-process cache to force cold selective retrieval from simulated Supabase
  invalidateProfileChartIntelligenceCache(primaryProfile.id);

  let pipelineCalls = 0;
  setNatalPipelineObserverForTest(() => {
    pipelineCalls += 1;
  });
  const prevCf = process.env.CLOUDFLARE_WORKER;
  process.env.CLOUDFLARE_WORKER = '1';

  const app = express();
  app.use(express.json());
  app.use('/api/intelligence', intelligenceRouter);
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address() as { port: number };
  const baseUrl = `http://127.0.0.1:${address.port}/api/intelligence`;

  const fetchJson = async (
    method: 'GET' | 'POST',
    urlPath: string,
    token: string,
    body?: Record<string, unknown>
  ) => {
    const res = await fetch(`${baseUrl}${urlPath}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    const json = JSON.parse(text) as Record<string, unknown>;
    return { status: res.status, json };
  };

  let fetchedSummary: IntelligenceSummaryResponse | null = null;
  const fetchedSlices = new Map<string, IntelligenceSliceResponse>();

  try {
    const ownerToken = `token-${ownerId}`;

    // Bootstrap
    const bootstrapRes = await fetchJson(
      'GET',
      `/profiles/${primaryProfile.id}/bootstrap?sliceKey=overview&houseFrame=whole_sign&targetDateIso=${targetDateIso}`,
      ownerToken
    );
    assert.equal(bootstrapRes.status, 200, `bootstrap expected 200, got ${bootstrapRes.status}`);
    fetchedSummary = bootstrapRes.json as unknown as IntelligenceSummaryResponse;

    // Summary
    const summaryRes = await fetchJson(
      'GET',
      `/profiles/${primaryProfile.id}/summary?houseFrame=whole_sign&targetDateIso=${targetDateIso}`,
      ownerToken
    );
    assert.equal(summaryRes.status, 200, `summary expected 200, got ${summaryRes.status}`);

    // All 14 consumer slices across all 3 house frames
    for (const frame of CHART_INTELLIGENCE_HOUSE_FRAMES) {
      for (const sliceKey of ALL_CONSUMER_SLICE_KEYS) {
        const res = await fetchJson(
          'GET',
          `/profiles/${primaryProfile.id}/slice/${sliceKey}?houseFrame=${frame}&targetDateIso=${targetDateIso}`,
          ownerToken
        );
        assert.equal(
          res.status,
          200,
          `GET /slice/${sliceKey}?houseFrame=${frame} expected 200, got ${res.status}: ${JSON.stringify(res.json)}`
        );
        const payload = res.json as unknown as IntelligenceSliceResponse;
        fetchedSlices.set(`${frame}::${targetDateIso}::${sliceKey}`, payload);
      }
    }

    // Batch fetch (Overview Tab 2/3/4 slices + primary explorer slices)
    const batchRes = await fetchJson(
      'POST',
      `/profiles/${primaryProfile.id}/slices/batch`,
      ownerToken,
      {
        slices: ['overview', 'structural', 'dispositors', 'dependability', 'conflicts', 'planets'],
        houseFrame: 'whole_sign',
        targetDateIso,
      }
    );
    assert.equal(batchRes.status, 200, `slices/batch expected 200, got ${batchRes.status}`);

    // Alternate date temporal resolution from NatalTemporalCore (MUST run 0 natal recomputations!)
    const altTemporalRes = await fetchJson(
      'GET',
      `/profiles/${primaryProfile.id}/slice/temporal?houseFrame=whole_sign&targetDateIso=${altTargetDateIso}`,
      ownerToken
    );
    assert.equal(altTemporalRes.status, 200, `alt targetDate temporal expected 200, got ${altTemporalRes.status}`);

    // Selective lineage & entity-ref lookup
    const lineageRes = await fetchJson(
      'GET',
      `/profiles/${primaryProfile.id}/lineage?entityRef=planet:Sun`,
      ownerToken
    );
    assert.equal(lineageRes.status, 200, `lineage expected 200, got ${lineageRes.status}`);
    const entityRes = await fetchJson(
      'GET',
      `/profiles/${primaryProfile.id}/entity-ref?entityRef=planet:Sun`,
      ownerToken
    );
    assert.equal(entityRes.status, 200, `entity-ref expected 200, got ${entityRes.status}`);

    assert.equal(
      pipelineCalls,
      0,
      `Expected 0 fallback natal pipeline executions across all cached snapshot reads, got ${pipelineCalls}`
    );
    console.log(
      `✓ Step 3: Cold selective retrieval across bootstrap, summary, 42 frame×slice routes, batch, alternate-date temporal, and lineage passed with ${pipelineCalls} fallback natal recomputations.`
    );

    // Epistemic & Shape Assertions on live cached payloads
    const overviewData = fetchedSummary.overview as Record<string, unknown>;
    const houseExtremes = (overviewData.houseExtremes ?? {}) as Record<string, unknown>;
    assert(
      Array.isArray(houseExtremes.savByHouse) && houseExtremes.savByHouse.length === 12,
      'overview.houseExtremes.savByHouse must be a 12-item array'
    );
    const structuralData = fetchedSlices.get(`whole_sign::${targetDateIso}::structural`)!.data;
    assert(
      Array.isArray(structuralData.authorityConcentration),
      'structural.authorityConcentration must be an array of scope objects'
    );
    const depData = fetchedSlices.get(`whole_sign::${targetDateIso}::dependability`)!.data;
    const integrityProfile = (
      (depData.birthDataIntegrityProfile as Record<string, unknown> | undefined)
        ?.birthDataIntegrityProfile as Record<string, unknown> | undefined
    );
    assert(
      integrityProfile && 'plausibleTimeInterval' in integrityProfile,
      'dependability slice must expose plausibleTimeInterval'
    );
    const canonicalComposites = (fetchedSummary as unknown as { canonicalComposites?: Record<string, unknown> })
      .canonicalComposites;
    assert.equal(canonicalComposites?.compositeAuthorized, false, '§0 compositeAuthorized must be false');
    assert.equal(canonicalComposites?.canonicalCompositePhi, null, '§0 canonicalCompositePhi must be null');
    const planetsData = fetchedSlices.get(`whole_sign::${targetDateIso}::planets`)!.data;
    const lunarNodes = (planetsData.lunarNodes ?? []) as Array<Record<string, unknown>>;
    for (const node of lunarNodes) {
      const shadbala = node.shadbala as Record<string, unknown> | null | undefined;
      assert(
        shadbala == null || shadbala.bphsRatio == null,
        `§0 Rahu/Ketu isolation: ${String(node.planet)} must not carry non-null Shadbala ratio`
      );
    }

    // 4. Render ALL 14 Chart Intelligence dashboard pillars & all views via React SSR from the cached snapshot payloads!
    const labEngine = await runChartIntelligenceNatalPipeline(
      { ...primaryProfile },
      { laboratoryActive: true }
    );
    const labFullEngine = runChartIntelligenceTemporalStage(labEngine, {
      targetDateIso,
      laboratoryActive: true,
    });
    const labModelsProjected = projectChartIntelligenceSlice(labFullEngine, 'lab_models', {
      houseFrame: 'whole_sign',
      laboratoryActive: true,
    });
    const labRefinementsProjected = projectChartIntelligenceSlice(labFullEngine, 'lab_refinements', {
      houseFrame: 'whole_sign',
      laboratoryActive: true,
    });

    const makeLabSliceResp = (
      sliceKey: 'lab_models' | 'lab_refinements',
      projected: typeof labModelsProjected
    ): IntelligenceSliceResponse => ({
      profileId: primaryProfile.id,
      sliceKey,
      targetDateIso,
      houseFrame: 'whole_sign',
      laboratoryActive: true,
      epistemic: projected.epistemic as unknown as IntelligenceSliceResponse['epistemic'],
      cache: fetchedSummary!.cache,
      data: projected.data,
    });
    fetchedSlices.set(
      `whole_sign::${targetDateIso}::lab_models`,
      makeLabSliceResp('lab_models', labModelsProjected)
    );
    fetchedSlices.set(
      `whole_sign::${targetDateIso}::lab_refinements`,
      makeLabSliceResp('lab_refinements', labRefinementsProjected)
    );

    const profileMeta: IntelligenceProfileMeta = {
      id: primaryProfile.id,
      name: primaryProfile.name,
      short_name: primaryProfile.short_name ?? 'Chris4',
      is_default: true,
      birth_date: primaryProfile.birth_date,
      birth_time: primaryProfile.birth_time,
      birth_city: primaryProfile.birth_city,
      birth_state: primaryProfile.birth_state ?? null,
      birth_country: primaryProfile.birth_country,
      latitude: Number(primaryProfile.latitude),
      longitude: Number(primaryProfile.longitude),
      timezone_offset: Number(primaryProfile.timezone_offset),
      is_activated: true,
      updated_at: String(primaryProfile.updated_at || ''),
    };

    const bridge = (fetchedSummary.bridge ?? primaryEngine.bridge.bridgeReport) as unknown as BridgeProvenanceClient;

    let renderedViewsCount = 0;
    const pillarsRendered = new Set<string>();

    for (const pillar of INTELLIGENCE_PILLARS) {
      const useLab = pillar.id === 'laboratory';
      const activeUser = baseUser(useLab ? adminId : ownerId, useLab);
      const authCtx = buildUserContextValue(activeUser);
      const intelCtx = buildMockIntelligenceContextValue({
        profileMeta,
        chartJson: primaryChart,
        summary: fetchedSummary,
        slicesByKeyAndFrame: fetchedSlices,
        isLabMode: useLab,
        canUseLabMode: useLab,
        houseFrame: 'whole_sign',
        targetDate: targetDateIso,
      });

      for (const view of pillar.views) {
        const cached = intelCtx.getCachedSlice(view.sliceKey, {
          houseFrame: 'whole_sign',
          targetDate: targetDateIso,
        });
        assert(cached, `Missing cached slice '${view.sliceKey}' for pillar '${pillar.id}' view '${view.id}'`);

        const html = renderToStaticMarkup(
          React.createElement(
            MemoryRouter,
            { initialEntries: [`/app/intelligence?pillar=${pillar.id}&view=${view.id}`] },
            React.createElement(
              AuthContext.Provider,
              { value: authCtx },
              React.createElement(
                IntelligenceContext.Provider,
                { value: intelCtx },
                React.createElement(IntelligenceViewRenderer, {
                  viewId: view.rendererViewId,
                  destination: view,
                  sliceKey: view.sliceKey,
                  data: cached.data,
                  epistemic: cached.epistemic,
                  bridge,
                  houseFrame: 'whole_sign',
                  isLabMode: useLab,
                  onInspectEntity: () => {},
                  onNavigateView: () => {},
                })
              )
            )
          )
        );

        assert(
          html.length > 200,
          `Rendered HTML for ${pillar.id}/${view.id} is suspiciously short (${html.length} chars)`
        );
        assert(
          !/Birth Chart Inputs Required|SNAPSHOT_PENDING|Administrator Laboratory Mode Required/i.test(
            html
          ),
          `Unexpected blocked/pending banner rendered for ${pillar.id}/${view.id}`
        );
        const leakMatch = html.match(/>(?:NaN|undefined)<|\bNaN\b|:\s*undefined\b/i);
        assert(
          !leakMatch,
          `Found leaked NaN/undefined text token in ${pillar.id}/${view.id}: ${
            leakMatch ? html.slice(Math.max(0, (leakMatch.index ?? 0) - 40), (leakMatch.index ?? 0) + 60) : ''
          }`
        );

        // Bug #1 assertion on Overview Band 2 (GovernanceLordshipMap SAV points rendered)
        if (pillar.id === 'overview' && view.id === 'chart-intelligence-overview') {
          assert(
            />\d{1,2}p<\/text>/.test(html),
            'Bug #1 regression: Overview GovernanceLordshipMap must render SAV point labels (e.g. 28p) from array savByHouse'
          );
        }

        // Bug #2 assertion on Overview Tab 2 (Structural Signature -> Authority Concentration)
        if (pillar.id === 'overview' && view.id === 'structural-signature') {
          assert(
            /% share/.test(html),
            'Bug #2 regression: Overview structural-signature must render Authority Concentration "% share" rankings'
          );
          assert(
            />\d{1,2}p<\/text>/.test(html),
            'Bug #1 regression: Overview structural-signature GovernanceLordshipMap must render SAV point labels'
          );
        }

        // Bug #3 assertion on Overview Tab 4 (Reliability -> plausibleTimeInterval rendered)
        if (pillar.id === 'overview' && view.id === 'reliability') {
          assert(
            /Window:/.test(html) && !/Window:\s*Recorded birth time/.test(html),
            'Bug #3 regression: Overview reliability must render plausibleTimeInterval minute window when present'
          );
        }

        renderedViewsCount += 1;
        pillarsRendered.add(pillar.id);
      }
    }

    assert.equal(
      pillarsRendered.size,
      14,
      `All 14 Chart Intelligence pillars must render; rendered ${pillarsRendered.size}`
    );

    // Also verify alternate house frames (`sripati`, `placidus`) render Overview + Houses without error
    for (const altFrame of ['sripati', 'placidus'] as const) {
      const ovView = INTELLIGENCE_PILLARS.find((p) => p.id === 'overview')!.views[0];
      const hView = INTELLIGENCE_PILLARS.find((p) => p.id === 'houses')!.views[0];
      const authCtx = buildUserContextValue(baseUser(ownerId, false));
      const intelCtx = buildMockIntelligenceContextValue({
        profileMeta,
        chartJson: primaryChart,
        summary: fetchedSummary,
        slicesByKeyAndFrame: fetchedSlices,
        isLabMode: false,
        canUseLabMode: false,
        houseFrame: altFrame,
        targetDate: targetDateIso,
      });
      for (const v of [ovView, hView]) {
        const cached = intelCtx.getCachedSlice(v.sliceKey, { houseFrame: altFrame, targetDate: targetDateIso })!;
        const html = renderToStaticMarkup(
          React.createElement(
            MemoryRouter,
            null,
            React.createElement(
              AuthContext.Provider,
              { value: authCtx },
              React.createElement(
                IntelligenceContext.Provider,
                { value: intelCtx },
                React.createElement(IntelligenceViewRenderer, {
                  viewId: v.rendererViewId,
                  destination: v,
                  sliceKey: v.sliceKey,
                  data: cached.data,
                  epistemic: cached.epistemic,
                  bridge,
                  houseFrame: altFrame,
                  isLabMode: false,
                  onInspectEntity: () => {},
                  onNavigateView: () => {},
                })
              )
            )
          )
        );
        assert(html.length > 200, `Alternate frame ${altFrame} failed to render ${v.id}`);
      }
    }

    console.log(
      `✓ Step 4: All 14 Chart Intelligence pillars (${renderedViewsCount} views + Sripati/Placidus frames) rendered cleanly from cached snapshot payloads in ${
        Date.now() - startedAt
      }ms.`
    );
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    if (prevCf === undefined) delete process.env.CLOUDFLARE_WORKER;
    else process.env.CLOUDFLARE_WORKER = prevCf;
    setNatalPipelineObserverForTest(null);
    setSupabaseAdminOverrideForTest(null);
    setSnapshotStoreSupabaseOverrideForTest(null);
    clearVerifiedTokenCacheForTests();
  }
}

run().catch((err) => {
  console.error('❌ Subphase 3.2 verification failed:', err);
  process.exit(1);
});
