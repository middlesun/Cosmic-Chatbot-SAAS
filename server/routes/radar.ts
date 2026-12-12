import { Router } from 'express';
import { getSupabaseAdmin } from '../lib/supabaseAdmin';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth';
import { buildTimingRadarForProfile } from '../services/timingRadar';
import { geocodeBirthLocation, isAstrologyApiConfigured } from '../services/astrologyApi';
import {
  compileBirthChart,
  compileBirthChartLocalDeterministicFallback,
  hasMinimalBirthCoordinates,
  type CompiledChartData,
} from '../services/chartCompiler';

const router = Router();

router.get('/', requireAuth, async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin || !req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const requestedProfileId = typeof req.query.profileId === 'string' ? req.query.profileId : '';
  const rawMode = typeof req.query.mode === 'string' ? req.query.mode.trim().toLowerCase() : '';
  const mode: 'vedic' | 'western' =
    rawMode === 'western'
      ? 'western'
      : rawMode === 'vedic'
      ? 'vedic'
      : req.appUser.default_astrology_mode === 'western'
      ? 'western'
      : 'vedic';

  interface RadarProfileRow {
    id: string;
    name: string;
    short_name?: string | null;
    is_default?: boolean | null;
    birth_date: string;
    birth_city: string;
    birth_country?: string | null;
    latitude?: number | null;
    longitude?: number | null;
    is_activated: boolean;
  }

  let candidateProfiles: RadarProfileRow[] | null = null;

  const primaryRes = await supabaseAdmin
    .from('profiles')
    .select(
      'id, name, short_name, is_default, birth_date, birth_city, birth_country, latitude, longitude, is_activated'
    )
    .eq('user_id', req.appUser.id)
    .order('activated_at', { ascending: false, nullsFirst: false });

  if (primaryRes.error) {
    // Fallback if 002_v2_foundations.sql columns are not yet applied in Postgres
    const fallbackRes = await supabaseAdmin
      .from('profiles')
      .select('id, name, birth_date, birth_city, birth_country, latitude, longitude, is_activated')
      .eq('user_id', req.appUser.id)
      .order('created_at', { ascending: false });

    if (fallbackRes.error) {
      res.status(500).json({ error: 'Failed to load profiles for Timing Radar' });
      return;
    }

    candidateProfiles = (fallbackRes.data || []).map((row) => ({
      ...row,
      short_name: null,
      is_default: false,
    }));
  } else {
    candidateProfiles = (primaryRes.data || []) as RadarProfileRow[];
  }

  const eligibleProfiles = (candidateProfiles || []).filter(
    (p) =>
      Boolean(p.is_activated) ||
      (Boolean(p.birth_date) &&
        (Boolean(p.birth_city) ||
          hasMinimalBirthCoordinates({
            birthDate: p.birth_date,
            latitude: p.latitude,
            longitude: p.longitude,
          })))
  );

  const list = [...eligibleProfiles].sort((a, b) => {
    const aDef = a.is_default ? 1 : 0;
    const bDef = b.is_default ? 1 : 0;
    if (bDef !== aDef) return bDef - aDef;
    const aAct = a.is_activated ? 1 : 0;
    const bAct = b.is_activated ? 1 : 0;
    return bAct - aAct;
  });

  if (list.length === 0) {
    res.json({
      hasActivatedProfile: false,
      profiles: [],
      radar: null,
    });
    return;
  }

  const targetMeta =
    (requestedProfileId ? list.find((p) => p.id === requestedProfileId) : null) || list[0];

  const radarMetaColumnsLegacy =
    'id, user_id, name, short_name, is_default, birth_date, birth_time, birth_city, birth_state, birth_country, latitude, longitude, timezone_offset, is_activated, updated_at';
  const radarMetaColumns = `${radarMetaColumnsLegacy}, analytical_updated_at`;

  let { data: targetMetaRow, error: targetMetaErr } = await supabaseAdmin
    .from('profiles')
    .select(radarMetaColumns)
    .eq('id', targetMeta.id)
    .eq('user_id', req.appUser.id)
    .maybeSingle();

  if (
    targetMetaErr &&
    (targetMetaErr.code === '42703' ||
      targetMetaErr.code === 'PGRST204' ||
      /analytical_updated_at/i.test(String(targetMetaErr.message || '')))
  ) {
    const legacyMeta = await supabaseAdmin
      .from('profiles')
      .select(radarMetaColumnsLegacy)
      .eq('id', targetMeta.id)
      .eq('user_id', req.appUser.id)
      .maybeSingle();
    targetMetaRow = legacyMeta.data as typeof targetMetaRow;
    targetMetaErr = legacyMeta.error;
  }

  const serializedProfiles = list.map((p) => ({
    id: p.id,
    name: p.name,
    short_name: p.short_name ?? null,
    is_default: Boolean(p.is_default),
    birth_date: p.birth_date,
    birth_city: p.birth_city,
  }));

  if (targetMetaErr || !targetMetaRow) {
    res.json({
      hasActivatedProfile: false,
      profiles: serializedProfiles,
      radar: null,
    });
    return;
  }

  let lazyCompiled = false;
  let compilationSource: 'stored' | 'live_lazy_compiled' | 'local_deterministic_fallback' = 'stored';

  const lazyLoadOrCompileChartJson = async (): Promise<CompiledChartData | null> => {
    let { data: chartRow, error: chartRowErr } = await supabaseAdmin
      .from('profiles')
      .select('chart_json, canonical_layer_a_json')
      .eq('id', targetMetaRow.id)
      .eq('user_id', req.appUser!.id)
      .maybeSingle();

    if (
      chartRowErr &&
      (chartRowErr.code === '42703' ||
        chartRowErr.code === 'PGRST204' ||
        /canonical_layer_a_json/i.test(String(chartRowErr.message || '')))
    ) {
      const legacyChart = await supabaseAdmin
        .from('profiles')
        .select('chart_json')
        .eq('id', targetMetaRow.id)
        .eq('user_id', req.appUser!.id)
        .maybeSingle();
      chartRow = legacyChart.data as typeof chartRow;
    }

    if (chartRow && (chartRow as Record<string, unknown>).canonical_layer_a_json !== undefined) {
      (targetMetaRow as Record<string, unknown>).canonical_layer_a_json =
        (chartRow as Record<string, unknown>).canonical_layer_a_json ?? null;
    }

    let resolvedChartJson = (chartRow?.chart_json as CompiledChartData | null) ?? null;

    if (!resolvedChartJson && targetMetaRow.birth_date) {
      if (isAstrologyApiConfigured() && targetMetaRow.birth_city) {
        try {
          const compiled = await compileBirthChart({
            name: targetMetaRow.name,
            birthDate: targetMetaRow.birth_date,
            birthTime: targetMetaRow.birth_time || '12:00:00',
            birthCity: targetMetaRow.birth_city,
            birthState: targetMetaRow.birth_state || null,
            birthCountry: targetMetaRow.birth_country || '',
            latitude: targetMetaRow.latitude ?? null,
            longitude: targetMetaRow.longitude ?? null,
            timezoneOffset: targetMetaRow.timezone_offset ?? null,
          });
          await supabaseAdmin
            .from('profiles')
            .update({
              latitude: compiled.location.latitude,
              longitude: compiled.location.longitude,
              timezone_offset: compiled.location.timezoneOffset,
              chart_json: compiled.chartJson,
              chart_text_context: compiled.chartTextContext,
              is_activated: true,
              activated_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            })
            .eq('id', targetMetaRow.id)
            .eq('user_id', req.appUser!.id);
          resolvedChartJson = compiled.chartJson;
          targetMetaRow.is_activated = true;
          lazyCompiled = true;
          compilationSource = 'live_lazy_compiled';
        } catch {
          // Fall through cleanly to local deterministic fallback
        }
      }

      if (!resolvedChartJson) {
        try {
          let lat = targetMetaRow.latitude ?? null;
          let lon = targetMetaRow.longitude ?? null;
          let tz = targetMetaRow.timezone_offset ?? null;
          if (
            (lat === null || lon === null || !Number.isFinite(Number(lat)) || !Number.isFinite(Number(lon))) &&
            targetMetaRow.birth_city &&
            targetMetaRow.birth_country
          ) {
            const geo = await geocodeBirthLocation(
              targetMetaRow.birth_city,
              targetMetaRow.birth_state || null,
              targetMetaRow.birth_country,
              targetMetaRow.birth_date,
              targetMetaRow.birth_time || '12:00:00'
            );
            lat = geo.latitude;
            lon = geo.longitude;
            tz = geo.timezoneOffset;
          }
          if (
            hasMinimalBirthCoordinates({
              birthDate: targetMetaRow.birth_date,
              latitude: lat,
              longitude: lon,
            })
          ) {
            const localCompiled = compileBirthChartLocalDeterministicFallback({
              name: targetMetaRow.name,
              birthDate: targetMetaRow.birth_date,
              birthTime: targetMetaRow.birth_time || '12:00:00',
              birthCity: targetMetaRow.birth_city || '',
              birthState: targetMetaRow.birth_state || null,
              birthCountry: targetMetaRow.birth_country || '',
              latitude: lat,
              longitude: lon,
              timezoneOffset: tz,
              mode,
            });
            resolvedChartJson = localCompiled.chartJson;
            targetMetaRow.latitude = localCompiled.location.latitude;
            targetMetaRow.longitude = localCompiled.location.longitude;
            targetMetaRow.timezone_offset = localCompiled.location.timezoneOffset;
            lazyCompiled = true;
            compilationSource = 'local_deterministic_fallback';
          }
        } catch {
          // Non-fatal: report uncompiled state below
        }
      }
    }

    return resolvedChartJson;
  };

  const referenceDateIso =
    typeof req.query.referenceDateIso === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.query.referenceDateIso.trim())
      ? req.query.referenceDateIso.trim()
      : undefined;
  const includeProse = req.query.includeProse === 'true';

  try {
    let prefetchedChartJson: CompiledChartData | null = null;
    if (mode === 'western' || !targetMetaRow.is_activated) {
      prefetchedChartJson = await lazyLoadOrCompileChartJson();
      if (!prefetchedChartJson) {
        res.json({
          hasActivatedProfile: false,
          profiles: serializedProfiles,
          radar: null,
        });
        return;
      }
    }

    const radar = await buildTimingRadarForProfile({
      profileId: targetMeta.id,
      profileName: targetMeta.name,
      chartJson: prefetchedChartJson,
      userId: req.appUser.id,
      loadFallbackChartJson: prefetchedChartJson ? undefined : lazyLoadOrCompileChartJson,
      mode,
      profileMeta: targetMetaRow as unknown as Record<string, unknown>,
      referenceDateIso,
      includeProse,
    });

    res.json({
      hasActivatedProfile: true,
      lazyCompiled,
      compilationSource,
      mode,
      profiles: serializedProfiles,
      radar,
    });
  } catch (err) {
    if (
      err instanceof Error &&
      ((err as Error & { code?: string }).code === 'SNAPSHOT_PENDING' ||
        err.message.startsWith('SNAPSHOT_PENDING'))
    ) {
      res.setHeader('Cache-Control', 'no-store');
      res.status(202).json({
        status: 'preparing',
        code: 'SNAPSHOT_PENDING',
        message: 'Chart intelligence snapshot is being prepared.',
        retryAfterMs: 2000,
        hasActivatedProfile: true,
        profiles: serializedProfiles,
        radar: null,
      });
      return;
    }
    if (err instanceof Error && err.message.startsWith('MISSING_CHART_FALLBACK')) {
      res.json({
        hasActivatedProfile: false,
        profiles: serializedProfiles,
        radar: null,
      });
      return;
    }
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Unable to compile Timing Radar',
    });
  }
});

export default router;
