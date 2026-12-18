/**
 * CosmicCouncil Shared Orchestration Runtime — Server-Side Supabase Toolkit Repository
 *
 * Implements `ToolkitProfileRepository` against Supabase Admin for P3 production runs:
 * - Server-side ownership verification (`user_id === actorUserId || actorIsAdmin`)
 * - Non-destructive snapshot persistence into `profile_analytical_snapshots`
 * - Zero mutation to `profiles.chart_json`, zero credit deduction
 *
 * Pure Web-standard TypeScript (ZERO `node:*` imports; Cloudflare Workers safe).
 */

import { getSupabaseAdmin } from '../../lib/supabaseAdmin';
import type {
  AuthorizedProfileRecord,
  SnapshotBundle,
  ToolkitProfileRepository,
} from '../analyticalToolkit/types';
import {
  buildAllNatalSlicesMap,
  buildLineageIndex,
  buildMultiFrameSlicesMap,
  CHART_INTELLIGENCE_BUNDLE_VERSION,
  compressFrameSlicesMapForStorage,
  compressJsonForStorage,
  compressSliceMapForStorage,
  extractNatalTemporalCore,
  projectChartIntelligenceSlice,
  rehydrateNatalBundleFromCore,
} from '../chartIntelligence';
import {
  enqueueProfilePreparationJob,
  loadLineageEntrySelectively,
  loadNatalDedupSelectively,
  loadNatalSliceSelectively,
  loadNatalTemporalCoreSelectively,
  loadTemporalSnapshotColumns,
} from '../chartIntelligenceSnapshotStore';

const TOOLKIT_PROFILE_COLUMNS_LEGACY =
  'id, user_id, name, short_name, is_default, birth_date, birth_time, birth_city, birth_state, birth_country, latitude, longitude, timezone_offset, is_activated, updated_at, chart_json';
const TOOLKIT_PROFILE_COLUMNS_WITH_ANALYTICAL_TS = `${TOOLKIT_PROFILE_COLUMNS_LEGACY}, analytical_updated_at`;
const TOOLKIT_PROFILE_COLUMNS_WITH_CANONICAL_ONLY = `${TOOLKIT_PROFILE_COLUMNS_LEGACY}, canonical_layer_a_json`;
const TOOLKIT_PROFILE_COLUMNS = `${TOOLKIT_PROFILE_COLUMNS_LEGACY}, analytical_updated_at, canonical_layer_a_json`;

function isMissingToolkitProfileColumnError(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  const code = String(err.code || '').toUpperCase();
  const msg = String(err.message || '');
  return (
    code === '42703' ||
    code === 'PGRST204' ||
    (/column/i.test(msg) && /(does not exist|schema cache)/i.test(msg))
  );
}

export function createSupabaseToolkitRepository(
  preloadedProfile?: {
    id: string;
    user_id?: string;
    name: string;
    short_name?: string | null;
    is_default?: boolean | null;
    birth_date: string;
    birth_time: string;
    birth_city: string;
    birth_state?: string | null;
    birth_country: string;
    latitude?: number | string | null;
    longitude?: number | string | null;
    timezone_offset?: number | string | null;
    is_activated?: boolean | null;
    updated_at?: string | null;
    analytical_updated_at?: string | null;
    chart_json?: Record<string, unknown> | null;
    canonical_layer_a_json?: Record<string, unknown> | null;
  } | null
): ToolkitProfileRepository {
  return {
    async resolveAuthorizedProfile({ profileId, actorUserId, actorIsAdmin }) {
      if (
        preloadedProfile &&
        preloadedProfile.id === profileId &&
        preloadedProfile.chart_json &&
        (!preloadedProfile.user_id ||
          preloadedProfile.user_id === actorUserId ||
          Boolean(actorIsAdmin))
      ) {
        const record: AuthorizedProfileRecord = {
          userId: preloadedProfile.user_id || actorUserId,
          profile: {
            id: preloadedProfile.id,
            name: preloadedProfile.name,
            short_name: preloadedProfile.short_name ?? null,
            is_default: Boolean(preloadedProfile.is_default),
            birth_date: preloadedProfile.birth_date,
            birth_time: preloadedProfile.birth_time,
            birth_city: preloadedProfile.birth_city,
            birth_state: preloadedProfile.birth_state ?? null,
            birth_country: preloadedProfile.birth_country,
            latitude: Number(preloadedProfile.latitude ?? 0),
            longitude: Number(preloadedProfile.longitude ?? 0),
            timezone_offset: Number(preloadedProfile.timezone_offset ?? 0),
            is_activated: Boolean(preloadedProfile.is_activated),
            updated_at: String(preloadedProfile.updated_at || ''),
            analytical_updated_at: preloadedProfile.analytical_updated_at ?? null,
            chart_json: preloadedProfile.chart_json,
            canonical_layer_a_json: preloadedProfile.canonical_layer_a_json ?? null,
          },
          hasExistingSnapshot: false,
        };
        return { ok: true, record };
      }

      const supabaseAdmin = getSupabaseAdmin();
      if (!supabaseAdmin) {
        return { ok: false, reason: 'not_found', message: 'Supabase admin client is unavailable.' };
      }

      let { data, error } = await supabaseAdmin
        .from('profiles')
        .select(TOOLKIT_PROFILE_COLUMNS)
        .eq('id', profileId)
        .maybeSingle();

      if (error && isMissingToolkitProfileColumnError(error)) {
        const msg = String(error.message || '');
        const missingTs = /analytical_updated_at/i.test(msg);
        const missingCan = /canonical_layer_a_json/i.test(msg);
        const retryCols =
          missingTs && !missingCan
            ? TOOLKIT_PROFILE_COLUMNS_WITH_CANONICAL_ONLY
            : missingCan && !missingTs
              ? TOOLKIT_PROFILE_COLUMNS_WITH_ANALYTICAL_TS
              : TOOLKIT_PROFILE_COLUMNS_LEGACY;
        const retry = await supabaseAdmin
          .from('profiles')
          .select(retryCols)
          .eq('id', profileId)
          .maybeSingle();
        data = retry.data as unknown as typeof data;
        error = retry.error;
        if (error && isMissingToolkitProfileColumnError(error) && retryCols !== TOOLKIT_PROFILE_COLUMNS_LEGACY) {
          const legacy = await supabaseAdmin
            .from('profiles')
            .select(TOOLKIT_PROFILE_COLUMNS_LEGACY)
            .eq('id', profileId)
            .maybeSingle();
          data = legacy.data as unknown as typeof data;
          error = legacy.error;
        }
      }

      if (error || !data) {
        return { ok: false, reason: 'not_found', message: `Profile "${profileId}" was not found.` };
      }

      if (data.user_id !== actorUserId && !actorIsAdmin) {
        return {
          ok: false,
          reason: 'forbidden',
          message: 'Unauthorized profile access: ownership verification failed.',
        };
      }

      const record: AuthorizedProfileRecord = {
        userId: String(data.user_id),
        profile: {
          id: String(data.id),
          name: String(data.name || ''),
          short_name: data.short_name ?? null,
          is_default: Boolean(data.is_default),
          birth_date: String(data.birth_date || ''),
          birth_time: String(data.birth_time || ''),
          birth_city: String(data.birth_city || ''),
          birth_state: data.birth_state ?? null,
          birth_country: String(data.birth_country || ''),
          latitude: Number(data.latitude ?? 0),
          longitude: Number(data.longitude ?? 0),
          timezone_offset: Number(data.timezone_offset ?? 0),
          is_activated: Boolean(data.is_activated),
          updated_at: String(data.updated_at || ''),
          analytical_updated_at: (data as Record<string, unknown>).analytical_updated_at
            ? String((data as Record<string, unknown>).analytical_updated_at)
            : null,
          chart_json: (data.chart_json as Record<string, unknown> | null) ?? null,
          canonical_layer_a_json:
            ((data as Record<string, unknown>).canonical_layer_a_json as Record<string, unknown> | null) ??
            null,
        },
        hasExistingSnapshot: false,
      };
      return { ok: true, record };
    },

    async loadPersistedNatalBundle({
      profileId,
      userId,
      profileUpdatedAt,
      analyticalUpdatedAt,
      birthInputRevision,
      chartInputRevision,
    }) {
      const coreRes = await loadNatalTemporalCoreSelectively(profileId, userId, {
        profileUpdatedAt,
        analyticalUpdatedAt: analyticalUpdatedAt ?? null,
        birthInputRevision: birthInputRevision ?? null,
        chartInputRevision: chartInputRevision ?? null,
      });
      if (!coreRes?.core) {
        return null;
      }
      const natalBundle = rehydrateNatalBundleFromCore(coreRes.core);
      return {
        natalBundle,
        isPartialCoreRehydration: true,
        cacheTier: 'supabase_core_rehydrated' as const,
      };
    },

    async loadPersistedNatalSlice({
      profileId,
      userId,
      profileUpdatedAt,
      analyticalUpdatedAt,
      sliceKey,
      houseFrame,
      birthInputRevision,
      chartInputRevision,
    }) {
      const res = await loadNatalSliceSelectively(
        profileId,
        userId,
        {
          profileUpdatedAt,
          analyticalUpdatedAt: analyticalUpdatedAt ?? null,
          birthInputRevision: birthInputRevision ?? null,
          chartInputRevision: chartInputRevision ?? null,
        },
        String(sliceKey),
        houseFrame
      );
      if (!res?.record?.slice) {
        return null;
      }
      return {
        sliceKey,
        houseFrame,
        epistemic: (res.record.slice.epistemic as unknown as Record<string, unknown>) ?? {},
        data: (res.record.slice.data as unknown as Record<string, unknown>) ?? {},
        cacheTier: res.cacheTier,
      };
    },

    async loadPersistedLineageEntry({
      profileId,
      userId,
      profileUpdatedAt,
      analyticalUpdatedAt,
      entityRef,
      birthInputRevision,
      chartInputRevision,
    }) {
      const res = await loadLineageEntrySelectively(
        profileId,
        userId,
        {
          profileUpdatedAt,
          analyticalUpdatedAt: analyticalUpdatedAt ?? null,
          birthInputRevision: birthInputRevision ?? null,
          chartInputRevision: chartInputRevision ?? null,
        },
        entityRef
      );
      if (!res?.lineage) {
        return null;
      }
      return {
        entityRef,
        lineage: res.lineage,
        cacheTier: res.cacheTier,
      };
    },

    async loadPersistedTemporalSnapshot({
      profileId,
      userId,
      profileUpdatedAt,
      analyticalUpdatedAt,
      natalCacheIdentityHash,
      referenceDateIso,
      houseFrame,
      transitVariantKey,
      sliceKey,
      birthInputRevision,
      chartInputRevision,
    }) {
      const freshness = {
        profileUpdatedAt,
        analyticalUpdatedAt: analyticalUpdatedAt ?? null,
        birthInputRevision: birthInputRevision ?? null,
        chartInputRevision: chartInputRevision ?? null,
      };
      const selectTemporal = sliceKey === 'temporal';
      const selectDomains = sliceKey === 'domains';
      let row = await loadTemporalSnapshotColumns({
        profileId,
        userId,
        profileUpdatedAt: freshness,
        natalCacheIdentityHash,
        targetDateIso: referenceDateIso,
        houseFrame,
        transitVariantKey,
        selectTemporalSlice: selectTemporal,
        selectDomainsSlice: selectDomains,
      });
      if (!row && houseFrame !== 'whole_sign') {
        row = await loadTemporalSnapshotColumns({
          profileId,
          userId,
          profileUpdatedAt: freshness,
          natalCacheIdentityHash,
          targetDateIso: referenceDateIso,
          houseFrame: 'whole_sign',
          transitVariantKey,
          selectTemporalSlice: selectTemporal,
          selectDomainsSlice: selectDomains,
        });
      }
      if (!row) return null;
      const chosen = selectDomains ? row.domainsSlice : row.temporalSlice;
      if (!chosen) return null;
      return {
        sliceKey,
        houseFrame: row.houseFrame,
        epistemic: (chosen.epistemic as unknown as Record<string, unknown>) ?? {},
        data: (chosen.data as unknown as Record<string, unknown>) ?? {},
        cacheTier: 'supabase_hit' as const,
      };
    },

    async loadPersistedNatalDedup({
      profileId,
      userId,
      profileUpdatedAt,
      analyticalUpdatedAt,
      birthInputRevision,
      chartInputRevision,
    }) {
      const res = await loadNatalDedupSelectively(profileId, userId, {
        profileUpdatedAt,
        analyticalUpdatedAt: analyticalUpdatedAt ?? null,
        birthInputRevision: birthInputRevision ?? null,
        chartInputRevision: chartInputRevision ?? null,
      });
      if (!res?.dedup) return null;
      return {
        dedup: res.dedup,
        header: {
          natalCacheIdentityHash: res.header.natalCacheIdentityHash,
          engineBundleVersion: res.header.engineBundleVersion,
          bridgeStatus: res.header.bridgeStatus,
          profileUpdatedAt: res.header.profileUpdatedAt,
        },
        cacheTier: res.cacheTier,
      };
    },

    async loadPersistedTemporalDedup({
      profileId,
      userId,
      profileUpdatedAt,
      analyticalUpdatedAt,
      natalCacheIdentityHash,
      referenceDateIso,
      houseFrame,
      transitVariantKey,
      birthInputRevision,
      chartInputRevision,
    }) {
      const freshness = {
        profileUpdatedAt,
        analyticalUpdatedAt: analyticalUpdatedAt ?? null,
        birthInputRevision: birthInputRevision ?? null,
        chartInputRevision: chartInputRevision ?? null,
      };
      let row = await loadTemporalSnapshotColumns({
        profileId,
        userId,
        profileUpdatedAt: freshness,
        natalCacheIdentityHash,
        targetDateIso: referenceDateIso,
        houseFrame,
        transitVariantKey,
        selectTemporalDedup: true,
      });
      if (!row && houseFrame !== 'whole_sign') {
        row = await loadTemporalSnapshotColumns({
          profileId,
          userId,
          profileUpdatedAt: freshness,
          natalCacheIdentityHash,
          targetDateIso: referenceDateIso,
          houseFrame: 'whole_sign',
          transitVariantKey,
          selectTemporalDedup: true,
        });
      }
      if (!row?.temporalDedup) return null;
      return {
        dedup: row.temporalDedup,
        houseFrame: row.houseFrame,
        targetDateIso: row.targetDateIso,
        cacheTier: 'supabase_hit' as const,
      };
    },

    async enqueuePreparationIfMissing({ profileId, userId, profileUpdatedAt, bundleVersion }) {
      return enqueueProfilePreparationJob({
        profileId,
        userId,
        profileUpdatedAt,
        bundleVersion,
      });
    },

    async saveGeneratedSnapshotNonDestructive(snapshot: SnapshotBundle): Promise<void> {
      const supabaseAdmin = getSupabaseAdmin();
      if (!supabaseAdmin) return;
      try {
        const overviewProjection = projectChartIntelligenceSlice(snapshot.engineResult, 'overview', {
          houseFrame: 'whole_sign',
          laboratoryActive: false,
        });
        let natalSlicesSerializable: Record<string, Record<string, unknown>> | null = {};
        {
          let natalSlicesRaw: Record<
            string,
            { epistemic: unknown; data: Record<string, unknown> }
          > | null = buildAllNatalSlicesMap(snapshot.engineResult);
          for (const [k, v] of Object.entries(natalSlicesRaw)) {
            natalSlicesSerializable[k] = {
              epistemic: v.epistemic,
              data: v.data,
            };
          }
          natalSlicesRaw = null;
        }
        let frameSlices: Record<string, Record<string, unknown>> | null = buildMultiFrameSlicesMap(
          snapshot.engineResult
        );
        let natalTemporalCore: ReturnType<typeof extractNatalTemporalCore> | null =
          extractNatalTemporalCore(snapshot.natalBundle);
        let lineageIndex: Record<string, unknown> | null = buildLineageIndex(snapshot.engineResult);

        const compressedSlices = await compressSliceMapForStorage(natalSlicesSerializable);
        natalSlicesSerializable = null;
        const compressedFrameSlices = await compressFrameSlicesMapForStorage(frameSlices);
        frameSlices = null;
        const compressedLineage = await compressJsonForStorage(lineageIndex);
        lineageIndex = null;
        const compressedTemporalCore = await compressJsonForStorage(natalTemporalCore);
        const birthInputRevision =
          snapshot.natalBundle.birthInputRevision ?? natalTemporalCore.birthInputRevision ?? null;
        const chartInputRevision =
          snapshot.natalBundle.chartInputRevision ?? natalTemporalCore.chartInputRevision ?? null;
        natalTemporalCore = null;

        const persistedUpdatedAt = String(snapshot.natalBundle.profileUpdatedAt || '').trim();
        const basePayload = {
          profile_id: snapshot.profileId,
          user_id: snapshot.ownerUserId,
          natal_cache_identity_hash: snapshot.natalBundle.natalCacheIdentityHash,
          engine_bundle_version: CHART_INTELLIGENCE_BUNDLE_VERSION,
          bridge_status: snapshot.bridgeStatus,
          dataset_provenance_json: {
            profileUpdatedAt: persistedUpdatedAt,
            ...(birthInputRevision ? { birthInputRevision } : {}),
            ...(chartInputRevision ? { chartInputRevision } : {}),
            chartVersion: snapshot.chartVersion,
            bridgeReport: snapshot.bridgeReport,
            lazyBridgeOrigin: 'o01_o12_orchestrator',
          },
          summary_projection_json: overviewProjection.data,
          slices_json: compressedSlices,
          lineage_index_json: compressedLineage,
          updated_at: new Date().toISOString(),
        };

        const fullPayload = {
          ...basePayload,
          frame_slices_json: compressedFrameSlices,
          natal_temporal_core_json: compressedTemporalCore,
        };

        const { error } = await supabaseAdmin
          .from('profile_analytical_snapshots')
          .upsert(fullPayload, {
            onConflict: 'profile_id,natal_cache_identity_hash,engine_bundle_version',
          });
        if (error && (error.code === '42703' || /column .* does not exist/i.test(String(error.message || '')))) {
          await supabaseAdmin.from('profile_analytical_snapshots').upsert(basePayload, {
            onConflict: 'profile_id,natal_cache_identity_hash,engine_bundle_version',
          });
        }
      } catch {
        // Non-fatal persistence — never interrupt live consultation flow
      }
    },
  };
}
