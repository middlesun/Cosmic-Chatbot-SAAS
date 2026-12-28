import { Router } from 'express';
import { getSupabaseAdmin } from '../lib/supabaseAdmin';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth';
import type { MiniAppDefinition } from '../../components/app/miniAppsTypes';
import { getDynamicMiniAppsPublicCatalog } from '../services/miniAppsRegistry';

const router = Router();

function formatProfileLabel(p: {
  name?: string | null;
  short_name?: string | null;
  is_default?: boolean | null;
}): string {
  const short = typeof p.short_name === 'string' ? p.short_name.trim() : '';
  if (p.is_default) {
    return short ? `You (${short})` : 'You';
  }
  return short || String(p.name || 'Chart');
}

// GET /api/favourites — Aggregated lightweight list of all starred items (Apps, Reports, Chats & Companions, Messages, Profiles)
router.get('/', requireAuth, async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin || !req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const userId = req.appUser.id;

  const [
    favAppsRes,
    favReportsRes,
    bookmarkedConvsV6,
    allUserConvsForMessages,
    allProfilesResV8,
  ] = await Promise.all([
    supabaseAdmin
      .from('user_favorite_apps')
      .select('app_slug, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false }),
    supabaseAdmin
      .from('user_favorite_reports')
      .select('report_catalog_id, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false }),
    supabaseAdmin
      .from('conversations')
      .select(
        'id, title, profile_id, mode_type, pillar, companion_type, companion_persona_json, updated_at, created_at'
      )
      .eq('user_id', userId)
      .eq('is_bookmarked', true)
      .order('updated_at', { ascending: false })
      .limit(100),
    supabaseAdmin
      .from('conversations')
      .select('id, title, profile_id, pillar, companion_persona_json')
      .eq('user_id', userId)
      .limit(200),
    supabaseAdmin
      .from('profiles')
      .select(
        'id, name, short_name, is_default, is_starred, tags, birth_date, birth_city, birth_country, relationship, is_activated, created_at'
      )
      .eq('user_id', userId)
      .order('created_at', { ascending: false }),
  ]);

  // Resolve lightweight profile lookup map (fallback gracefully if migration 008 columns aren't applied yet)
  let profileRows: Array<{
    id: string;
    name: string;
    short_name?: string | null;
    is_default?: boolean | null;
    is_starred?: boolean | null;
    tags?: string[] | null;
    birth_date: string;
    birth_city: string;
    birth_country: string;
    relationship?: string | null;
    is_activated: boolean;
    created_at: string;
  }> = [];

  if (!allProfilesResV8.error && allProfilesResV8.data) {
    profileRows = allProfilesResV8.data as unknown as typeof profileRows;
  } else {
    const profFallback = await supabaseAdmin
      .from('profiles')
      .select('id, name, short_name, is_default, birth_date, birth_city, birth_country, relationship, is_activated, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    if (!profFallback.error && profFallback.data) {
      profileRows = (profFallback.data as unknown as typeof profileRows).map((p) => ({
        ...p,
        is_starred: false,
        tags: [],
      }));
    } else {
      const profBase = await supabaseAdmin
        .from('profiles')
        .select('id, name, birth_date, birth_city, birth_country, relationship, is_activated, created_at')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      profileRows = (profBase.data || []).map((p) => ({
        ...p,
        short_name: null,
        is_default: false,
        is_starred: false,
        tags: [],
      }));
    }
  }

  const profileMap = new Map<string, string>();
  for (const p of profileRows) {
    profileMap.set(p.id, formatProfileLabel(p));
  }

  // 1. Starred Apps
  const { apps: dynamicApps } = await getDynamicMiniAppsPublicCatalog().catch(() => ({
    apps: [] as MiniAppDefinition[],
  }));
  const dynamicBySlug = new Map<string, MiniAppDefinition>(
    dynamicApps.map((a) => [a.slug, a] as const)
  );

  const apps = (!favAppsRes.error && favAppsRes.data ? favAppsRes.data : [])
    .map((row) => {
      const slugKey = String(row.app_slug);
      const def = dynamicBySlug.get(slugKey);
      if (!def) return null;
      return {
        slug: def.slug,
        title: def.title,
        subtitle: def.tagline,
        category: def.categoryLabel || def.category,
        supportsModes: true,
        starredAt: String(row.created_at),
      };
    })
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  // 2. Starred Reports
  let reports: Array<{
    id: string;
    slug: string;
    name: string;
    category: string;
    short_description: string;
    price_credits: number;
    starredAt: string;
  }> = [];

  if (!favReportsRes.error && favReportsRes.data && favReportsRes.data.length > 0) {
    const reportIds = favReportsRes.data.map((r) => String(r.report_catalog_id));
    const starredAtMap = new Map(
      favReportsRes.data.map((r) => [String(r.report_catalog_id), String(r.created_at)])
    );
    const { data: catalogRows } = await supabaseAdmin
      .from('report_catalog')
      .select('id, slug, name, category, short_description, price_credits')
      .in('id', reportIds)
      .eq('is_active', true);

    reports = (catalogRows || []).map((c) => ({
      id: String(c.id),
      slug: String(c.slug),
      name: String(c.name),
      category: String(c.category || 'Research Dossier'),
      short_description: String(c.short_description || ''),
      price_credits: Number(c.price_credits || 0),
      starredAt: starredAtMap.get(String(c.id)) || new Date().toISOString(),
    }));
  }

  // 3. Starred Conversations (Council & Companions)
  let rawBookmarkedConvs: Array<Record<string, unknown>> = [];
  if (!bookmarkedConvsV6.error && bookmarkedConvsV6.data) {
    rawBookmarkedConvs = bookmarkedConvsV6.data as unknown as Array<Record<string, unknown>>;
  } else {
    const convFallback = await supabaseAdmin
      .from('conversations')
      .select('id, title, profile_id, mode_type, updated_at, created_at')
      .eq('user_id', userId)
      .eq('is_bookmarked', true)
      .order('updated_at', { ascending: false })
      .limit(100);
    rawBookmarkedConvs = (convFallback.data || []) as unknown as Array<Record<string, unknown>>;
  }

  const conversations = rawBookmarkedConvs
    .filter((c) => c.pillar !== 'clarity')
    .map((c) => {
      const persona =
        c.companion_persona_json && typeof c.companion_persona_json === 'object'
          ? (c.companion_persona_json as { name?: string; role_label?: string })
          : null;
      const isCompanion = c.pillar === 'companion' || Boolean(persona);
      const profileId = typeof c.profile_id === 'string' ? c.profile_id : null;
      return {
        id: String(c.id),
        title: String(c.title || 'Consultation'),
        kind: isCompanion ? ('companion' as const) : ('council' as const),
        companionName: persona?.name || null,
        companionRole: persona?.role_label || null,
        profile_id: profileId,
        profile_label: profileId ? profileMap.get(profileId) || null : null,
        mode_type: String(c.mode_type || 'reading'),
        updated_at: String(c.updated_at || c.created_at),
      };
    });

  // 4. Starred Messages / Insights across Council & Companion threads
  let convLookupRows: Array<Record<string, unknown>> = [];
  if (!allUserConvsForMessages.error && allUserConvsForMessages.data) {
    convLookupRows = allUserConvsForMessages.data as unknown as Array<Record<string, unknown>>;
  } else {
    const convFallbackForMsgs = await supabaseAdmin
      .from('conversations')
      .select('id, title, profile_id')
      .eq('user_id', userId)
      .limit(200);
    convLookupRows = (convFallbackForMsgs.data || []) as unknown as Array<Record<string, unknown>>;
  }

  let starredMessages: Array<{
    id: string;
    conversation_id: string;
    conversation_title: string;
    kind: 'council' | 'companion';
    profile_id: string | null;
    profile_label: string | null;
    expert_used: string | null;
    snippet: string;
    created_at: string;
  }> = [];

  if (convLookupRows.length > 0) {
    const convLookup = new Map(convLookupRows.map((c) => [String(c.id), c]));
    const { data: msgRows } = await supabaseAdmin
      .from('messages')
      .select('id, conversation_id, content, expert_used, created_at')
      .in(
        'conversation_id',
        convLookupRows.map((c) => String(c.id))
      )
      .eq('is_starred', true)
      .order('created_at', { ascending: false })
      .limit(60);

    starredMessages = (msgRows || []).map((m) => {
      const parent = convLookup.get(String(m.conversation_id));
      const isComp =
        parent?.pillar === 'companion' ||
        Boolean(parent?.companion_persona_json) ||
        String(m.expert_used || '').startsWith('companion:');
      const profileId = typeof parent?.profile_id === 'string' ? parent.profile_id : null;
      const cleanSnippet = String(m.content || '')
        .replace(/^#+\s*/gm, '')
        .replace(/\*\*([^*]+)\*\*/g, '$1')
        .trim()
        .slice(0, 260);
      return {
        id: String(m.id),
        conversation_id: String(m.conversation_id),
        conversation_title: String(parent?.title || 'Consultation'),
        kind: isComp ? ('companion' as const) : ('council' as const),
        profile_id: profileId,
        profile_label: profileId ? profileMap.get(profileId) || null : null,
        expert_used: typeof m.expert_used === 'string' ? m.expert_used : null,
        snippet: cleanSnippet,
        created_at: String(m.created_at),
      };
    });
  }

  // 5. Starred Profiles
  const profiles = profileRows
    .filter((p) => Boolean(p.is_starred))
    .map((p) => ({
      id: p.id,
      name: p.name,
      short_name: p.short_name || null,
      display_label: formatProfileLabel(p),
      is_default: Boolean(p.is_default),
      birth_date: p.birth_date,
      birth_city: p.birth_city,
      birth_country: p.birth_country,
      tags: Array.isArray(p.tags) ? p.tags : [],
      is_activated: Boolean(p.is_activated),
    }));

  res.json({
    apps,
    reports,
    conversations,
    starredMessages,
    profiles,
  });
});

function isMissingRelationError(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  if (err.code === '42P01' || err.code === 'PGRST205') return true;
  const msg = String(err.message || '').toLowerCase();
  return msg.includes('does not exist') || msg.includes('schema cache') || msg.includes('relation');
}

const EXPERIENCE_KEY_RE = /^[a-z0-9_:-]{1,120}$/i;

// GET /api/favourites/experiences — Account-level pinned Chat & App catalogue experiences
router.get('/experiences', requireAuth, async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin || !req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const userId = req.appUser.id;

  const { data: expRows, error: expErr } = await supabaseAdmin
    .from('user_favorite_experiences')
    .select('experience_type, experience_key, created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(200);

  if (!expErr && Array.isArray(expRows)) {
    const items = expRows
      .map((row) => ({
        experienceType: row.experience_type === 'chat' ? 'chat' : 'app',
        experienceKey: String(row.experience_key || '').trim().toLowerCase(),
        createdAt: String(row.created_at || ''),
      }))
      .filter((row) => EXPERIENCE_KEY_RE.test(row.experienceKey));
    res.json({
      items,
      keys: items.map((i) => `${i.experienceType}:${i.experienceKey}`),
      persistedTableAvailable: true,
    });
    return;
  }

  if (!isMissingRelationError(expErr)) {
    res.status(500).json({ error: 'Could not load pinned experiences' });
    return;
  }

  // Graceful fallback when draft_060_user_favorite_experiences.sql has not been applied yet:
  // surface existing Mini-App favourites so the sidebar remains consistent without 500s.
  const { data: legacyApps } = await supabaseAdmin
    .from('user_favorite_apps')
    .select('app_slug, created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(100);

  const fallbackItems = (legacyApps || [])
    .map((row) => ({
      experienceType: 'app' as const,
      experienceKey: String(row.app_slug || '').trim().toLowerCase(),
      createdAt: String(row.created_at || ''),
    }))
    .filter((row) => EXPERIENCE_KEY_RE.test(row.experienceKey));

  res.json({
    items: fallbackItems,
    keys: fallbackItems.map((i) => `${i.experienceType}:${i.experienceKey}`),
    persistedTableAvailable: false,
  });
});

// POST /api/favourites/experiences/toggle — Toggle pinned catalogue experience (strictly separate from Saved items)
router.post('/experiences/toggle', requireAuth, async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin || !req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const userId = req.appUser.id;
  const rawType = typeof req.body?.experienceType === 'string' ? req.body.experienceType.trim().toLowerCase() : '';
  const rawKey = typeof req.body?.experienceKey === 'string' ? req.body.experienceKey.trim().toLowerCase() : '';
  const desired = typeof req.body?.desired === 'boolean' ? req.body.desired : undefined;

  if (rawType !== 'chat' && rawType !== 'app') {
    res.status(400).json({ error: 'Invalid experienceType; expected chat or app' });
    return;
  }
  if (!EXPERIENCE_KEY_RE.test(rawKey)) {
    res.status(400).json({ error: 'Invalid experienceKey' });
    return;
  }

  let tableAvailable = true;
  let nextIsFavorite = Boolean(desired);

  const existingRes = await supabaseAdmin
    .from('user_favorite_experiences')
    .select('id')
    .eq('user_id', userId)
    .eq('experience_type', rawType)
    .eq('experience_key', rawKey)
    .maybeSingle();

  if (existingRes.error && isMissingRelationError(existingRes.error)) {
    tableAvailable = false;
  } else if (existingRes.error) {
    res.status(500).json({ error: 'Could not update favourite experience' });
    return;
  } else {
    const currentlyPinned = Boolean(existingRes.data?.id);
    nextIsFavorite = desired !== undefined ? desired : !currentlyPinned;
    if (nextIsFavorite && !currentlyPinned) {
      const insertRes = await supabaseAdmin.from('user_favorite_experiences').insert({
        user_id: userId,
        experience_type: rawType,
        experience_key: rawKey,
      });
      if (insertRes.error && insertRes.error.code !== '23505') {
        if (isMissingRelationError(insertRes.error)) {
          tableAvailable = false;
        } else {
          res.status(500).json({ error: 'Could not save favourite experience' });
          return;
        }
      }
    } else if (!nextIsFavorite && currentlyPinned) {
      const deleteRes = await supabaseAdmin
        .from('user_favorite_experiences')
        .delete()
        .eq('user_id', userId)
        .eq('experience_type', rawType)
        .eq('experience_key', rawKey);
      if (deleteRes.error) {
        res.status(500).json({ error: 'Could not remove favourite experience' });
        return;
      }
    }
  }

  // Mirror Mini-App slugs to legacy user_favorite_apps so existing Mini-Apps hubs stay in sync.
  let mirroredToLegacyApps = false;
  if (rawType === 'app') {
    const { apps: dynamicApps } = await getDynamicMiniAppsPublicCatalog().catch(() => ({
      apps: [] as MiniAppDefinition[],
    }));
    const isKnownMiniApp = dynamicApps.some((a) => a.slug.toLowerCase() === rawKey);
    if (isKnownMiniApp) {
      if (!tableAvailable && desired === undefined) {
        const legacyCheck = await supabaseAdmin
          .from('user_favorite_apps')
          .select('id')
          .eq('user_id', userId)
          .eq('app_slug', rawKey)
          .maybeSingle();
        nextIsFavorite = !legacyCheck.data?.id;
      }
      if (nextIsFavorite) {
        const { error: legErr } = await supabaseAdmin
          .from('user_favorite_apps')
          .upsert({ user_id: userId, app_slug: rawKey }, { onConflict: 'user_id,app_slug' });
        mirroredToLegacyApps = !legErr;
      } else {
        const { error: legErr } = await supabaseAdmin
          .from('user_favorite_apps')
          .delete()
          .eq('user_id', userId)
          .eq('app_slug', rawKey);
        mirroredToLegacyApps = !legErr;
      }
    }
  }

  res.json({
    experienceType: rawType,
    experienceKey: rawKey,
    key: `${rawType}:${rawKey}`,
    isFavorite: nextIsFavorite,
    persisted: tableAvailable || mirroredToLegacyApps,
    persistedTableAvailable: tableAvailable,
    fallbackReason: tableAvailable ? null : 'table_unavailable',
  });
});

export default router;
