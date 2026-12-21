import { Router, type Response } from 'express';
import { getSupabaseAdmin } from '../lib/supabaseAdmin';
import { logger } from '../lib/logger';
import {
  requireAdmin,
  requireAuth,
  type AuthenticatedRequest,
} from '../middleware/auth';
import { checkRateLimit } from '../services/abuseGuard';
import { getOrFetchDailyTransits } from '../services/astrologyApi';
import {
  CHART_INTELLIGENCE_BUNDLE_VERSION,
  CHART_INTELLIGENCE_HOUSE_FRAMES,
  type ChartIntelligenceHouseFrame,
} from '../services/chartIntelligence';
import {
  HYBRID_MD_K08_DOMAINS,
  type HybridMdDomainId,
  type TemporalDedupDocument,
} from '../services/chartIntelligence/dedupTypes';
import {
  renderHybridMarkdown,
  renderTemporalHybridMarkdown,
} from '../services/chartIntelligence/markdownRenderer';
import {
  assemblePortableFullMarkdown,
  assemblePortableTemporalRefreshMarkdown,
  validateTargetDateIso,
} from '../services/chartIntelligence/portableExportBuilder';
import {
  loadNatalDedupSelectively,
  loadNatalMarkdownSelectively,
  loadTemporalSnapshotColumns,
  regenerateAndPersistTemporalMarkdown,
  TEMPORAL_MD_ASTRO_EPOCH,
  type SnapshotFreshnessExpectation,
} from '../services/chartIntelligenceSnapshotStore';

const router = Router();

// Strictly protect every Admin CI Data Export endpoint behind auth + admin guard
router.use(requireAuth, requireAdmin);

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const EXPORT_VARIANTS = [
  'micro_natal',
  'full_natal',
  'micro_temporal',
  'full_temporal',
  'micro_combined',
  'full_combined',
  'domain_slice',
  'portable_natal',
  'portable_temporal',
  'natal_dedup_json',
  'temporal_dedup_json',
] as const;

type AdminCiExportVariant = (typeof EXPORT_VARIANTS)[number];

const EXPORT_VARIANT_SET = new Set<string>(EXPORT_VARIANTS);
const DOMAIN_SET = new Set<string>(HYBRID_MD_K08_DOMAINS);
const HOUSE_FRAME_SET = new Set<string>(CHART_INTELLIGENCE_HOUSE_FRAMES);

const DAILY_TRANSIT_FETCH_TIMEOUT_MS = 3000;
const PROFILE_LIST_LIMIT = 200;

interface LightweightProfileRow {
  id: string;
  user_id: string;
  name: string;
  short_name?: string | null;
  is_default?: boolean | null;
  birth_date?: string | null;
  birth_time?: string | null;
  birth_city?: string | null;
  birth_country?: string | null;
  is_activated?: boolean | null;
  updated_at?: string | null;
  analytical_updated_at?: string | null;
}

function setPrivateNoStoreHeaders(res: Response): void {
  res.setHeader('Cache-Control', 'private, no-store, no-cache, must-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Vary', 'Authorization');
}

function isMissingColumnError(
  err: { code?: string; message?: string } | null | undefined
): boolean {
  if (!err) return false;
  const code = String(err.code || '').toUpperCase();
  const msg = String(err.message || '');
  return (
    code === '42703' ||
    code === 'PGRST204' ||
    (/column/i.test(msg) && /(does not exist|schema cache)/i.test(msg))
  );
}

function sanitizeFilenameSegment(raw: string, fallback: string): string {
  const cleaned = String(raw || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return cleaned || fallback;
}

function buildAdminExportFilename(params: {
  profileLabel: string;
  variant: AdminCiExportVariant;
  targetDateIso?: string | null;
  domain?: HybridMdDomainId | null;
}): string {
  const slug = sanitizeFilenameSegment(params.profileLabel, 'chart');
  const isJson = params.variant.endsWith('_json');
  const ext = isJson ? 'json' : 'md';
  const dateSuffix = params.targetDateIso ? `-${params.targetDateIso}` : '';
  const domainSuffix = params.domain ? `-${params.domain}` : '';

  switch (params.variant) {
    case 'micro_natal':
      return `${slug}-ci-micro-natal.${ext}`;
    case 'full_natal':
      return `${slug}-ci-full-natal.${ext}`;
    case 'micro_temporal':
      return `${slug}-ci-micro-temporal${dateSuffix}.${ext}`;
    case 'full_temporal':
      return `${slug}-ci-full-temporal${dateSuffix}.${ext}`;
    case 'micro_combined':
      return `${slug}-ci-micro-combined${dateSuffix}.${ext}`;
    case 'full_combined':
      return `${slug}-ci-full-combined${dateSuffix}.${ext}`;
    case 'domain_slice':
      return `${slug}-ci-domain${domainSuffix}${dateSuffix}.${ext}`;
    case 'portable_natal':
      return `${slug}-portable-natal${dateSuffix}.${ext}`;
    case 'portable_temporal':
      return `${slug}-portable-temporal${dateSuffix}.${ext}`;
    case 'natal_dedup_json':
      return `${slug}-natal-dedup.${ext}`;
    case 'temporal_dedup_json':
      return `${slug}-temporal-dedup${dateSuffix}.${ext}`;
  }
}

function buildFreshness(row: LightweightProfileRow): SnapshotFreshnessExpectation {
  return {
    profileUpdatedAt: String(row.analytical_updated_at || row.updated_at || ''),
    analyticalUpdatedAt: row.analytical_updated_at ?? null,
  };
}

function byteLengthUtf8(text: string): number {
  return new TextEncoder().encode(text).byteLength;
}

function isCurrentTemporalEpochKey(key: string | null | undefined): boolean {
  if (!key) return false;
  return (
    key.startsWith(`daily_provider_${TEMPORAL_MD_ASTRO_EPOCH}:`) ||
    key === `deterministic_local_${TEMPORAL_MD_ASTRO_EPOCH}`
  );
}

async function fetchProfileRowById(
  supabaseAdmin: NonNullable<ReturnType<typeof getSupabaseAdmin>>,
  profileId: string
): Promise<LightweightProfileRow | null> {
  const colsModern =
    'id, user_id, name, short_name, is_default, birth_date, birth_time, birth_city, birth_country, is_activated, updated_at, analytical_updated_at';
  const colsLegacy =
    'id, user_id, name, short_name, is_default, birth_date, birth_time, birth_city, birth_country, is_activated, updated_at';

  let res = await supabaseAdmin
    .from('profiles')
    .select(colsModern)
    .eq('id', profileId)
    .maybeSingle();

  if (res.error && isMissingColumnError(res.error)) {
    res = await supabaseAdmin
      .from('profiles')
      .select(colsLegacy)
      .eq('id', profileId)
      .maybeSingle();
  }

  if (res.error || !res.data) return null;
  return res.data as unknown as LightweightProfileRow;
}

async function resolveTodayDailyTransits(targetDateIso: string) {
  const todayIso = new Date().toISOString().slice(0, 10);
  if (targetDateIso !== todayIso) {
    return null;
  }
  let timerId: ReturnType<typeof setTimeout> | undefined;
  try {
    const daily = await Promise.race([
      getOrFetchDailyTransits(),
      new Promise<null>((resolve) => {
        timerId = setTimeout(() => resolve(null), DAILY_TRANSIT_FETCH_TIMEOUT_MS);
      }),
    ]);
    if (daily?.planets && daily.planets.length > 0) {
      return daily;
    }
    return null;
  } catch {
    return null;
  } finally {
    if (timerId !== undefined) clearTimeout(timerId);
  }
}

async function loadOrRegenerateTemporalForAdmin(params: {
  profile: LightweightProfileRow;
  freshness: SnapshotFreshnessExpectation;
  natalCacheIdentityHash: string;
  targetDateIso: string;
  houseFrame: ChartIntelligenceHouseFrame;
  profileLabel: string;
  allowRegen: boolean;
  needMdFull?: boolean;
}): Promise<{
  temporalDedup: TemporalDedupDocument;
  temporalMdFull: string | null;
  source: string;
  transitVariantKey: string | null;
} | null> {
  const existing = await loadTemporalSnapshotColumns({
    profileId: params.profile.id,
    userId: params.profile.user_id,
    profileUpdatedAt: params.freshness,
    natalCacheIdentityHash: params.natalCacheIdentityHash,
    targetDateIso: params.targetDateIso,
    houseFrame: params.houseFrame,
    selectTemporalDedup: true,
    selectTemporalMdFull: Boolean(params.needMdFull),
  });

  if (existing?.temporalDedup && isCurrentTemporalEpochKey(existing.transitVariantKey)) {
    return {
      temporalDedup: existing.temporalDedup,
      temporalMdFull: existing.temporalMdFull ?? null,
      source: 'temporal_snapshot_cache',
      transitVariantKey: existing.transitVariantKey ?? null,
    };
  }

  if (params.allowRegen) {
    const daily = await resolveTodayDailyTransits(params.targetDateIso);
    const regen = await regenerateAndPersistTemporalMarkdown({
      profileId: params.profile.id,
      userId: params.profile.user_id,
      freshnessExpectation: params.freshness,
      natalCacheIdentityHash: params.natalCacheIdentityHash,
      targetDateIso: params.targetDateIso,
      houseFrame: params.houseFrame,
      mode: 'full',
      profileLabel: params.profileLabel,
      suppliedDailyPlanets: daily?.planets ?? null,
      suppliedTransitDateIso: daily?.transitDate ?? null,
      suppliedProviderSource: daily?.providerId ?? null,
      suppliedTransitSource: daily?.source ?? null,
      suppliedReferenceUtcIso: daily?.referenceUtcIso ?? null,
    });
    if (regen?.temporalDedup) {
      const variantKey =
        daily?.planets && daily.planets.length > 0 && daily.source === 'provider_api'
          ? `daily_provider_${TEMPORAL_MD_ASTRO_EPOCH}:${params.targetDateIso}`
          : `deterministic_local_${TEMPORAL_MD_ASTRO_EPOCH}`;
      return {
        temporalDedup: regen.temporalDedup,
        temporalMdFull: regen.markdown || null,
        source: regen.source,
        transitVariantKey: variantKey,
      };
    }
  }

  if (existing?.temporalDedup) {
    return {
      temporalDedup: existing.temporalDedup,
      temporalMdFull: existing.temporalMdFull ?? null,
      source: 'temporal_snapshot_legacy_epoch',
      transitVariantKey: existing.transitVariantKey ?? null,
    };
  }

  return null;
}

// GET /api/admin/ci-exports/profiles?scope=mine|all&q=<search>
// Strictly lightweight select — never selects chart_json or compressed CI blobs.
router.get('/profiles', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin || !req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const rl = checkRateLimit(`admin-ci-export-list:${req.appUser.id}`, 60, 60_000);
  if (!rl.allowed) {
    res.status(429).json({ error: 'Too many requests. Please wait a moment.' });
    return;
  }

  const scopeRaw = typeof req.query.scope === 'string' ? req.query.scope.trim().toLowerCase() : 'mine';
  const scope = scopeRaw === 'all' ? 'all' : 'mine';
  const queryText = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase().slice(0, 80) : '';

  const colsModern =
    'id, user_id, name, short_name, is_default, birth_date, birth_time, birth_city, birth_country, is_activated, updated_at, analytical_updated_at';
  const colsLegacy =
    'id, user_id, name, short_name, is_default, birth_date, birth_time, birth_city, birth_country, is_activated, updated_at';

  const runProfileQuery = (cols: string) => {
    let q = supabaseAdmin
      .from('profiles')
      .select(cols)
      .order('updated_at', { ascending: false })
      .limit(PROFILE_LIST_LIMIT);
    if (scope === 'mine') {
      q = q.eq('user_id', req.appUser!.id);
    }
    return q;
  };

  let profRes = await runProfileQuery(colsModern);
  if (profRes.error && isMissingColumnError(profRes.error)) {
    profRes = await runProfileQuery(colsLegacy);
  }

  if (profRes.error) {
    logger.warn('[adminCiExports] Failed listing profiles', { code: profRes.error.code });
    res.status(500).json({ error: 'Unable to load profiles for CI export.' });
    return;
  }

  const rows = ((profRes.data || []) as unknown as LightweightProfileRow[]);
  const uniqueUserIds = Array.from(new Set(rows.map((r) => r.user_id).filter(Boolean)));
  const profileIds = rows.map((r) => r.id).filter(Boolean);

  const userEmailMap = new Map<string, string>();
  if (uniqueUserIds.length > 0) {
    const { data: userRows } = await supabaseAdmin
      .from('users')
      .select('id, email')
      .in('id', uniqueUserIds);
    for (const u of (userRows || []) as Array<{ id: string; email?: string | null }>) {
      if (u.id && u.email) userEmailMap.set(u.id, u.email);
    }
  }

  const snapshotMap = new Map<
    string,
    {
      hasNatalSnapshot: boolean;
      engineBundleVersion: string | null;
      bridgeStatus: string | null;
      natalCacheIdentityHash: string | null;
      snapshotUpdatedAt: string | null;
    }
  >();

  if (profileIds.length > 0) {
    // Header-only select — NEVER fetches compressed JSON or Markdown blobs in list routes
    const { data: snapRows, error: snapErr } = await supabaseAdmin
      .from('profile_analytical_snapshots')
      .select(
        'profile_id, user_id, natal_cache_identity_hash, engine_bundle_version, bridge_status, updated_at'
      )
      .in('profile_id', profileIds)
      .eq('engine_bundle_version', CHART_INTELLIGENCE_BUNDLE_VERSION)
      .order('updated_at', { ascending: false });

    if (!snapErr && Array.isArray(snapRows)) {
      for (const s of snapRows as Array<Record<string, unknown>>) {
        const pid = String(s.profile_id || '');
        if (!pid || snapshotMap.has(pid)) continue;
        snapshotMap.set(pid, {
          hasNatalSnapshot: true,
          engineBundleVersion: s.engine_bundle_version ? String(s.engine_bundle_version) : null,
          bridgeStatus: s.bridge_status ? String(s.bridge_status) : null,
          natalCacheIdentityHash: s.natal_cache_identity_hash
            ? String(s.natal_cache_identity_hash)
            : null,
          snapshotUpdatedAt: s.updated_at ? String(s.updated_at) : null,
        });
      }
    }
  }

  const items = rows
    .map((r) => {
      const snap = snapshotMap.get(r.id);
      const ownerEmail = userEmailMap.get(r.user_id) || null;
      return {
        id: r.id,
        userId: r.user_id,
        isOwnedByAdmin: r.user_id === req.appUser!.id,
        ownerEmail,
        name: r.name,
        shortName: r.short_name ?? null,
        isDefault: Boolean(r.is_default),
        birthDate: r.birth_date ?? null,
        birthCity: r.birth_city ?? null,
        birthCountry: r.birth_country ?? null,
        isActivated: Boolean(r.is_activated),
        updatedAt: r.updated_at ?? null,
        hasNatalSnapshot: Boolean(snap?.hasNatalSnapshot),
        engineBundleVersion: snap?.engineBundleVersion ?? null,
        bridgeStatus: snap?.bridgeStatus ?? null,
        natalCacheIdentityHash: snap?.natalCacheIdentityHash ?? null,
        snapshotUpdatedAt: snap?.snapshotUpdatedAt ?? null,
      };
    })
    .filter((item) => {
      if (!queryText) return true;
      return (
        (item.name || '').toLowerCase().includes(queryText) ||
        (item.shortName || '').toLowerCase().includes(queryText) ||
        (item.birthCity || '').toLowerCase().includes(queryText) ||
        (item.birthCountry || '').toLowerCase().includes(queryText) ||
        (item.ownerEmail || '').toLowerCase().includes(queryText) ||
        item.id.toLowerCase().includes(queryText)
      );
    });

  setPrivateNoStoreHeaders(res);
  res.json({
    scope,
    temporalEpoch: TEMPORAL_MD_ASTRO_EPOCH,
    bundleVersion: CHART_INTELLIGENCE_BUNDLE_VERSION,
    profiles: items,
  });
});

// POST /api/admin/ci-exports/profiles/:profileId/download
// Admin-only free download of any CI data format without deducting user credits.
router.post('/profiles/:profileId/download', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin || !req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const rl = checkRateLimit(`admin-ci-export-dl:${req.appUser.id}`, 30, 60_000);
  if (!rl.allowed) {
    res.status(429).json({ error: 'Rate limit exceeded. Please wait before downloading again.' });
    return;
  }

  const profileId = String(req.params.profileId || '').trim();
  if (!UUID_REGEX.test(profileId)) {
    res.status(400).json({ error: 'Invalid profile ID.' });
    return;
  }

  const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
  const rawVariant = typeof body.variant === 'string' ? body.variant.trim() : '';
  if (!EXPORT_VARIANT_SET.has(rawVariant)) {
    res.status(400).json({ error: 'Unsupported CI export variant.' });
    return;
  }
  const variant = rawVariant as AdminCiExportVariant;

  const rawHouseFrame = typeof body.houseFrame === 'string' ? body.houseFrame.trim() : 'whole_sign';
  const houseFrame: ChartIntelligenceHouseFrame = HOUSE_FRAME_SET.has(rawHouseFrame)
    ? (rawHouseFrame as ChartIntelligenceHouseFrame)
    : 'whole_sign';

  const todayIso = new Date().toISOString().slice(0, 10);
  const targetDateRaw =
    typeof body.targetDateIso === 'string' && body.targetDateIso.trim()
      ? body.targetDateIso.trim()
      : todayIso;
  const validatedTargetDate = validateTargetDateIso(targetDateRaw);
  if (!validatedTargetDate) {
    res.status(400).json({ error: 'Invalid target date. Expected YYYY-MM-DD (1900–2100).' });
    return;
  }

  let domain: HybridMdDomainId | null = null;
  if (variant === 'domain_slice') {
    const rawDomain = typeof body.domain === 'string' ? body.domain.trim() : '';
    if (!DOMAIN_SET.has(rawDomain)) {
      res.status(400).json({
        error: `Please select a valid domain (${HYBRID_MD_K08_DOMAINS.join(', ')}).`,
      });
      return;
    }
    domain = rawDomain as HybridMdDomainId;
  }

  const includeCoordinates = body.includeCoordinates === true;
  const includeTemporal = body.includeTemporal !== false;
  const allowTemporalRegen = body.allowTemporalRegen !== false;

  try {
    const profile = await fetchProfileRowById(supabaseAdmin, profileId);
    if (!profile) {
      res.status(404).json({ error: 'Profile not found.' });
      return;
    }

    const { data: ownerRow } = await supabaseAdmin
      .from('users')
      .select('email')
      .eq('id', profile.user_id)
      .maybeSingle();
    const ownerEmail = (ownerRow as { email?: string | null } | null)?.email ?? null;

    const profileLabel = String(profile.short_name || profile.name || 'Chart').trim();
    const freshness = buildFreshness(profile);

    let content = '';
    let mimeType = 'text/markdown; charset=utf-8';
    let source = '';
    let natalCacheIdentityHash: string | null = null;
    let engineBundleVersion: string | null = null;
    let temporalTransitVariantKey: string | null = null;
    let includesTemporalOut = false;
    let effectiveTargetDate: string | null = null;

    // 1. Direct stored Natal Markdown (exact sheets used by Chat / Full Natal)
    if (variant === 'micro_natal' || variant === 'full_natal') {
      const format = variant === 'full_natal' ? 'full' : 'micro';
      const mdRes = await loadNatalMarkdownSelectively(
        profile.id,
        profile.user_id,
        freshness,
        format
      );
      if (mdRes?.markdown) {
        content = mdRes.markdown;
        source = format === 'full' ? `natal_md_full_gz (${mdRes.cacheTier})` : `natal_md_micro (${mdRes.cacheTier})`;
        natalCacheIdentityHash = mdRes.header.natalCacheIdentityHash;
        engineBundleVersion = mdRes.header.engineBundleVersion;
      } else {
        // Fallback: render directly from natal_dedup_gz if markdown column wasn't populated
        const dedupRes = await loadNatalDedupSelectively(profile.id, profile.user_id, freshness);
        if (!dedupRes?.dedup) {
          res.status(404).json({
            error:
              'No fresh Natal Chart Intelligence snapshot is stored for this profile yet. Open Chart Intelligence once for this chart to build it.',
          });
          return;
        }
        const rendered = renderHybridMarkdown(dedupRes.dedup, null, {
          mode: format,
          profileLabel,
        });
        content = rendered.markdown;
        source = `rendered_from_natal_dedup_gz (${dedupRes.cacheTier})`;
        natalCacheIdentityHash = dedupRes.header.natalCacheIdentityHash;
        engineBundleVersion = dedupRes.header.engineBundleVersion;
      }
    } else {
      // All remaining variants need natal_dedup_gz
      const dedupRes = await loadNatalDedupSelectively(profile.id, profile.user_id, freshness);
      if (!dedupRes?.dedup) {
        res.status(404).json({
          error:
            'No fresh Natal Chart Intelligence snapshot (`natal_dedup_gz`) is stored for this profile yet. Open Chart Intelligence once for this chart to build it.',
        });
        return;
      }

      natalCacheIdentityHash = dedupRes.header.natalCacheIdentityHash;
      engineBundleVersion = dedupRes.header.engineBundleVersion;

      if (variant === 'natal_dedup_json') {
        content = JSON.stringify(dedupRes.dedup, null, 2);
        mimeType = 'application/json; charset=utf-8';
        source = `natal_dedup_gz (${dedupRes.cacheTier})`;
      } else {
        const needsTemporal =
          variant === 'micro_temporal' ||
          variant === 'full_temporal' ||
          variant === 'micro_combined' ||
          variant === 'full_combined' ||
          variant === 'portable_temporal' ||
          variant === 'temporal_dedup_json' ||
          (variant === 'domain_slice' && includeTemporal) ||
          (variant === 'portable_natal' && includeTemporal);

        let temporalLoaded: Awaited<ReturnType<typeof loadOrRegenerateTemporalForAdmin>> = null;
        if (needsTemporal) {
          effectiveTargetDate = validatedTargetDate;
          temporalLoaded = await loadOrRegenerateTemporalForAdmin({
            profile,
            freshness,
            natalCacheIdentityHash,
            targetDateIso: validatedTargetDate,
            houseFrame,
            profileLabel,
            allowRegen: allowTemporalRegen,
            needMdFull: variant === 'full_temporal',
          });
        }

        const requiresTemporal =
          variant === 'micro_temporal' ||
          variant === 'full_temporal' ||
          variant === 'portable_temporal' ||
          variant === 'temporal_dedup_json';

        if (requiresTemporal && !temporalLoaded) {
          res.status(404).json({
            error: `No Temporal CI snapshot is available for ${validatedTargetDate}. Enable auto-refresh from the saved natal core or verify Migration 044 temporal columns exist.`,
          });
          return;
        }

        temporalTransitVariantKey = temporalLoaded?.transitVariantKey ?? null;
        includesTemporalOut = Boolean(temporalLoaded);

        if (variant === 'temporal_dedup_json') {
          content = JSON.stringify(temporalLoaded!.temporalDedup, null, 2);
          mimeType = 'application/json; charset=utf-8';
          source = temporalLoaded!.source;
        } else if (variant === 'micro_temporal') {
          const rendered = renderTemporalHybridMarkdown(temporalLoaded!.temporalDedup, {
            mode: 'micro',
            profileLabel,
          });
          content = rendered.markdown;
          source = `${temporalLoaded!.source} -> render(micro)`;
        } else if (variant === 'full_temporal') {
          if (temporalLoaded!.temporalMdFull) {
            content = temporalLoaded!.temporalMdFull;
            source = `${temporalLoaded!.source} (temporal_md_full_gz)`;
          } else {
            const rendered = renderTemporalHybridMarkdown(temporalLoaded!.temporalDedup, {
              mode: 'full',
              profileLabel,
            });
            content = rendered.markdown;
            source = `${temporalLoaded!.source} -> render(full)`;
          }
        } else if (variant === 'micro_combined' || variant === 'full_combined') {
          const mode = variant === 'full_combined' ? 'full' : 'micro';
          const rendered = renderHybridMarkdown(
            dedupRes.dedup,
            temporalLoaded?.temporalDedup ?? null,
            { mode, profileLabel }
          );
          content = rendered.markdown;
          source = temporalLoaded
            ? `natal_dedup_gz + ${temporalLoaded.source} -> render(${mode})`
            : `natal_dedup_gz (no temporal) -> render(${mode})`;
          includesTemporalOut = rendered.includesTemporal;
        } else if (variant === 'domain_slice' && domain) {
          const rendered = renderHybridMarkdown(
            dedupRes.dedup,
            includeTemporal ? (temporalLoaded?.temporalDedup ?? null) : null,
            { mode: 'domain', domain, profileLabel }
          );
          content = rendered.markdown;
          source = rendered.includesTemporal
            ? `natal_dedup_gz + ${temporalLoaded?.source || 'temporal'} -> domain(${domain})`
            : `natal_dedup_gz -> domain(${domain})`;
          includesTemporalOut = rendered.includesTemporal;
        } else if (variant === 'portable_natal') {
          const assembled = assemblePortableFullMarkdown({
            natalDedup: dedupRes.dedup,
            temporalDedup: includeTemporal ? (temporalLoaded?.temporalDedup ?? null) : null,
            profileId: profile.id,
            profileLabel,
            includeCoordinates,
            targetDateIso: includeTemporal ? validatedTargetDate : null,
          });
          content = assembled.markdown;
          source = `portable_natal_assembler${includeTemporal && temporalLoaded ? ' + temporal' : ''}`;
          includesTemporalOut = assembled.includesTemporal;
          effectiveTargetDate = assembled.targetDateIso;
        } else if (variant === 'portable_temporal') {
          const assembled = assemblePortableTemporalRefreshMarkdown({
            natalDedup: dedupRes.dedup,
            temporalDedup: temporalLoaded!.temporalDedup,
            profileId: profile.id,
            profileLabel,
            includeCoordinates,
            targetDateIso: validatedTargetDate,
          });
          content = assembled.markdown;
          source = `portable_temporal_assembler (${temporalLoaded!.source})`;
          includesTemporalOut = true;
          effectiveTargetDate = validatedTargetDate;
        }
      }
    }

    const bytes = byteLengthUtf8(content);
    const filename = buildAdminExportFilename({
      profileLabel,
      variant,
      targetDateIso: effectiveTargetDate,
      domain,
    });

    setPrivateNoStoreHeaders(res);
    res.json({
      ok: true,
      filename,
      mimeType,
      content,
      metadata: {
        profileId: profile.id,
        profileLabel,
        ownerEmail,
        isOwnedByAdmin: profile.user_id === req.appUser.id,
        variant,
        targetDateIso: effectiveTargetDate,
        houseFrame,
        domain,
        source,
        bytes,
        approxTokensDiv4: Math.ceil(bytes / 4),
        natalCacheIdentityHash,
        engineBundleVersion,
        temporalEpoch: TEMPORAL_MD_ASTRO_EPOCH,
        temporalTransitVariantKey,
        includesTemporal: includesTemporalOut,
        includesCoordinates: variant.startsWith('portable_') ? includeCoordinates : true,
        generatedAtUtc: new Date().toISOString(),
      },
    });
  } catch (err) {
    logger.error('[adminCiExports] Unexpected export failure', {
      profileId,
      variant,
      error: err,
    });
    res.status(500).json({ error: 'Unable to export CI data for this profile right now.' });
  }
});

export default router;
