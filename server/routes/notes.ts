import crypto from 'crypto';
import { Router } from 'express';
import type { SupabaseClient } from '@supabase/supabase-js';
import { getSupabaseAdmin } from '../lib/supabaseAdmin';
import { logger } from '../lib/logger';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth';

const router = Router();

const VALID_SOURCES = new Set(['personal', 'council', 'companion', 'apps', 'reports']);
const VALID_NOTE_TYPES = new Set(['insight', 'conversation']);

export interface NoteTranscriptMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  expert_used?: string | null;
  created_at?: string | null;
  timingWidgets?: unknown[] | null;
  tarotSpread?: unknown | null;
  entityCitations?: unknown[] | null;
}

export interface NoteTranscriptSnapshot {
  conversationTitle: string;
  expertSlug?: string | null;
  expertName?: string | null;
  avatarUrl?: string | null;
  astrologyMode?: 'vedic' | 'western' | null;
  profileId?: string | null;
  profileLabel?: string | null;
  savedAt: string;
  messageCount: number;
  messages: NoteTranscriptMessage[];
}

interface FallbackNoteRow {
  id: string;
  profile_id: string | null;
  source_type: string;
  source_ref_id: string | null;
  astrology_mode: 'vedic' | 'western' | null;
  note_type: 'insight' | 'conversation';
  transcript_json: NoteTranscriptSnapshot | null;
  title: string;
  content: string;
  created_at: string;
  updated_at: string;
}

const memoryUserNotes = new Map<string, FallbackNoteRow[]>();

const NOTES_BASE_COLS =
  'id, profile_id, source_type, source_ref_id, astrology_mode, title, content, created_at, updated_at';
const NOTES_V46_COLS =
  'id, profile_id, source_type, source_ref_id, astrology_mode, note_type, transcript_json, title, content, created_at, updated_at';

function isMissingNotesTableError(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  if (err.code === '42P01' || err.code === 'PGRST205') return true;
  const msg = String(err.message || '').toLowerCase();
  return (
    msg.includes('could not find the table') ||
    (msg.includes('relation') && msg.includes('notes') && msg.includes('does not exist'))
  );
}

function isMissingNotesV46ColumnsError(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  if (err.code === '42703' || err.code === 'PGRST204') return true;
  const msg = String(err.message || '').toLowerCase();
  return msg.includes('note_type') || msg.includes('transcript_json');
}

function sanitizeAvatarUrlForSnapshot(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('/') ||
    /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)
  ) {
    return trimmed.slice(0, 360_000);
  }
  return null;
}

function sanitizeTranscriptSnapshot(raw: unknown): NoteTranscriptSnapshot | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const rawMessages = Array.isArray(obj.messages) ? obj.messages : null;
  if (!rawMessages || rawMessages.length === 0) return null;

  const messages: NoteTranscriptMessage[] = [];
  for (let i = 0; i < Math.min(300, rawMessages.length); i++) {
    const item = rawMessages[i];
    if (!item || typeof item !== 'object') continue;
    const m = item as Record<string, unknown>;
    const role = m.role === 'user' ? 'user' : m.role === 'assistant' ? 'assistant' : null;
    const content = typeof m.content === 'string' ? m.content.slice(0, 24000) : '';
    if (!role || !content.trim()) continue;
    messages.push({
      id: typeof m.id === 'string' && m.id.trim() ? m.id.trim().slice(0, 120) : `snap-msg-${i}`,
      role,
      content,
      expert_used:
        typeof m.expert_used === 'string' && m.expert_used.trim()
          ? m.expert_used.trim().slice(0, 80)
          : null,
      created_at:
        typeof m.created_at === 'string' && m.created_at.trim()
          ? m.created_at.trim().slice(0, 48)
          : null,
      ...(Array.isArray(m.timingWidgets) && m.timingWidgets.length > 0
        ? { timingWidgets: m.timingWidgets.slice(0, 12) }
        : {}),
      ...(m.tarotSpread && typeof m.tarotSpread === 'object' ? { tarotSpread: m.tarotSpread } : {}),
      ...(Array.isArray(m.entityCitations) && m.entityCitations.length > 0
        ? { entityCitations: m.entityCitations.slice(0, 40) }
        : {}),
    });
  }

  if (messages.length === 0) return null;

  const conversationTitle =
    typeof obj.conversationTitle === 'string' && obj.conversationTitle.trim()
      ? obj.conversationTitle.trim().slice(0, 180)
      : 'Saved Conversation';

  return {
    conversationTitle,
    expertSlug:
      typeof obj.expertSlug === 'string' && obj.expertSlug.trim()
        ? obj.expertSlug.trim().slice(0, 80)
        : null,
    expertName:
      typeof obj.expertName === 'string' && obj.expertName.trim()
        ? obj.expertName.trim().slice(0, 120)
        : null,
    avatarUrl: sanitizeAvatarUrlForSnapshot(obj.avatarUrl),
    astrologyMode:
      obj.astrologyMode === 'vedic' || obj.astrologyMode === 'western'
        ? obj.astrologyMode
        : null,
    profileId:
      typeof obj.profileId === 'string' && obj.profileId.trim()
        ? obj.profileId.trim().slice(0, 120)
        : null,
    profileLabel:
      typeof obj.profileLabel === 'string' && obj.profileLabel.trim()
        ? obj.profileLabel.trim().slice(0, 120)
        : null,
    savedAt:
      typeof obj.savedAt === 'string' && obj.savedAt.trim()
        ? obj.savedAt.trim().slice(0, 48)
        : new Date().toISOString(),
    messageCount: messages.length,
    messages,
  };
}

function normalizeNoteRow(row: Record<string, unknown>): FallbackNoteRow {
  const noteType =
    row.note_type === 'conversation' ? 'conversation' : 'insight';
  const transcriptJson =
    row.transcript_json && typeof row.transcript_json === 'object'
      ? (row.transcript_json as NoteTranscriptSnapshot)
      : null;
  return {
    id: String(row.id),
    profile_id: typeof row.profile_id === 'string' ? row.profile_id : null,
    source_type: typeof row.source_type === 'string' ? row.source_type : 'personal',
    source_ref_id: typeof row.source_ref_id === 'string' ? row.source_ref_id : null,
    astrology_mode:
      row.astrology_mode === 'vedic' || row.astrology_mode === 'western'
        ? row.astrology_mode
        : null,
    note_type: noteType,
    transcript_json: transcriptJson,
    title: typeof row.title === 'string' ? row.title : 'Saved Note',
    content: typeof row.content === 'string' ? row.content : '',
    created_at: typeof row.created_at === 'string' ? row.created_at : new Date().toISOString(),
    updated_at: typeof row.updated_at === 'string' ? row.updated_at : new Date().toISOString(),
  };
}

async function readFallbackNotes(supabaseAdmin: SupabaseClient, userId: string): Promise<FallbackNoteRow[]> {
  try {
    const { data, error } = await supabaseAdmin
      .from('platform_settings')
      .select('value_json')
      .eq('key', `user_notes:${userId}`)
      .maybeSingle();

    if (!error && data?.value_json && typeof data.value_json === 'object') {
      const rawItems = (data.value_json as { items?: unknown }).items;
      if (Array.isArray(rawItems)) {
        const items = rawItems.map((item) => normalizeNoteRow(item as Record<string, unknown>));
        memoryUserNotes.set(userId, items);
        return items;
      }
    }
  } catch {
    // Fall through to in-memory fallback
  }
  return memoryUserNotes.get(userId) || [];
}

async function writeFallbackNotes(
  supabaseAdmin: SupabaseClient,
  userId: string,
  items: FallbackNoteRow[]
): Promise<void> {
  memoryUserNotes.set(userId, items);
  try {
    await supabaseAdmin.from('platform_settings').upsert(
      {
        key: `user_notes:${userId}`,
        value_json: { items },
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'key' }
    );
  } catch {
    // In-memory store remains updated for current server lifecycle
  }
}

async function resolveProfileLabels(
  supabaseAdmin: SupabaseClient,
  profileIds: string[]
): Promise<Map<string, string>> {
  const profileMap = new Map<string, string>();
  if (profileIds.length === 0) return profileMap;

  const { data: profs } = await supabaseAdmin
    .from('profiles')
    .select('id, name, short_name, is_default')
    .in('id', profileIds);

  for (const p of profs || []) {
    const label = p.is_default
      ? p.short_name
        ? `You (${p.short_name})`
        : 'You'
      : String(p.short_name || p.name);
    profileMap.set(String(p.id), label);
  }
  return profileMap;
}

// GET /api/notes — List notes for current user with optional filters
router.get('/', requireAuth, async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin || !req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const source = typeof req.query.source === 'string' ? req.query.source.trim() : '';
  const sourceRefId =
    typeof req.query.sourceRefId === 'string' ? req.query.sourceRefId.trim().slice(0, 140) : '';
  const noteType = typeof req.query.noteType === 'string' ? req.query.noteType.trim() : '';
  const profileId = typeof req.query.profileId === 'string' ? req.query.profileId.trim() : '';
  const astrologyMode = typeof req.query.astrologyMode === 'string' ? req.query.astrologyMode.trim() : '';

  const runListQuery = async (includeV46: boolean) => {
    let query = supabaseAdmin
      .from('notes')
      .select(includeV46 ? NOTES_V46_COLS : NOTES_BASE_COLS)
      .eq('user_id', req.appUser!.id)
      .order('created_at', { ascending: false })
      .limit(200);

    if (source && VALID_SOURCES.has(source)) {
      query = query.eq('source_type', source);
    }
    if (sourceRefId) {
      query = query.eq('source_ref_id', sourceRefId);
    }
    if (includeV46 && noteType && VALID_NOTE_TYPES.has(noteType)) {
      query = query.eq('note_type', noteType);
    }
    if (profileId) {
      query = query.eq('profile_id', profileId);
    }
    if (astrologyMode === 'vedic' || astrologyMode === 'western') {
      query = query.eq('astrology_mode', astrologyMode);
    }
    return query;
  };

  try {
    let migration046Pending = false;
    let { data, error } = await runListQuery(true);

    if (error && isMissingNotesV46ColumnsError(error)) {
      migration046Pending = true;
      const baseRes = await runListQuery(false);
      data = baseRes.data;
      error = baseRes.error;
    }

    if (error) {
      if (isMissingNotesTableError(error)) {
        const fallbackAll = await readFallbackNotes(supabaseAdmin, req.appUser.id);
        const filtered = fallbackAll.filter((n) => {
          if (source && VALID_SOURCES.has(source) && n.source_type !== source) return false;
          if (sourceRefId && n.source_ref_id !== sourceRefId) return false;
          if (noteType && VALID_NOTE_TYPES.has(noteType) && n.note_type !== noteType) return false;
          if (profileId && n.profile_id !== profileId) return false;
          if ((astrologyMode === 'vedic' || astrologyMode === 'western') && n.astrology_mode !== astrologyMode) {
            return false;
          }
          return true;
        });
        const profileIds = Array.from(
          new Set(filtered.map((n) => n.profile_id).filter((id): id is string => Boolean(id)))
        );
        const profileMap = await resolveProfileLabels(supabaseAdmin, profileIds);
        res.json({
          notes: filtered.map((n) => ({
            ...n,
            profile_label:
              n.transcript_json?.profileLabel ||
              (n.profile_id ? profileMap.get(String(n.profile_id)) || null : null),
          })),
          migrationPending: false,
        });
        return;
      }
      res.status(500).json({ error: error.message || 'Could not load notes.' });
      return;
    }

    let normalized = ((data || []) as unknown as Array<Record<string, unknown>>).map(normalizeNoteRow);
    // If migration 046 is pending, merge any conversation snapshots saved in fallback storage
    if (migration046Pending) {
      const fallbackAll = await readFallbackNotes(supabaseAdmin, req.appUser.id);
      const fallbackConvos = fallbackAll.filter((n) => n.note_type === 'conversation');
      if (fallbackConvos.length > 0) {
        const seenIds = new Set(normalized.map((n) => n.id));
        const extra = fallbackConvos.filter((n) => !seenIds.has(n.id));
        normalized = [...normalized, ...extra].sort((a, b) =>
          String(b.created_at).localeCompare(String(a.created_at))
        );
      }
    }

    if (sourceRefId) {
      normalized = normalized.filter((n) => n.source_ref_id === sourceRefId);
    }
    if (noteType && VALID_NOTE_TYPES.has(noteType)) {
      normalized = normalized.filter((n) => n.note_type === noteType);
    }

    const profileIds = Array.from(
      new Set(normalized.map((n) => n.profile_id).filter((id): id is string => Boolean(id)))
    );
    const profileMap = await resolveProfileLabels(supabaseAdmin, profileIds);

    const notes = normalized.map((n) => ({
      ...n,
      profile_label:
        n.transcript_json?.profileLabel ||
        (n.profile_id ? profileMap.get(String(n.profile_id)) || null : null),
    }));

    res.json({ notes, migrationPending: migration046Pending });
  } catch {
    const fallbackAll = await readFallbackNotes(supabaseAdmin, req.appUser.id);
    const filtered = sourceRefId
      ? fallbackAll.filter((n) => n.source_ref_id === sourceRefId)
      : fallbackAll;
    res.json({ notes: filtered, migrationPending: false });
  }
});

// POST /api/notes — Create / 1-click save an insight or immutable conversation transcript snapshot
router.post('/', requireAuth, async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin || !req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const body = (req.body || {}) as {
    title?: unknown;
    content?: unknown;
    source_type?: unknown;
    source_ref_id?: unknown;
    profile_id?: unknown;
    astrology_mode?: unknown;
    note_type?: unknown;
    transcript_json?: unknown;
  };

  const noteType: 'insight' | 'conversation' =
    body.note_type === 'conversation' ? 'conversation' : 'insight';
  const transcriptSnapshot =
    noteType === 'conversation' ? sanitizeTranscriptSnapshot(body.transcript_json) : null;

  const title = typeof body.title === 'string' ? body.title.trim().slice(0, 180) : '';
  const maxContentLen = noteType === 'conversation' ? 120000 : 40000;
  const content = typeof body.content === 'string' ? body.content.trim().slice(0, maxContentLen) : '';
  const sourceType =
    typeof body.source_type === 'string' && VALID_SOURCES.has(body.source_type.trim())
      ? body.source_type.trim()
      : noteType === 'conversation'
        ? 'council'
        : 'personal';
  const sourceRefId =
    typeof body.source_ref_id === 'string' && body.source_ref_id.trim()
      ? body.source_ref_id.trim().slice(0, 140)
      : null;
  const astrologyMode =
    body.astrology_mode === 'vedic' || body.astrology_mode === 'western'
      ? body.astrology_mode
      : null;

  let profileId: string | null =
    typeof body.profile_id === 'string' && body.profile_id.trim() ? body.profile_id.trim() : null;

  if (!content) {
    res.status(400).json({ error: 'Note content is required.' });
    return;
  }
  if (noteType === 'conversation' && !transcriptSnapshot) {
    res.status(400).json({ error: 'Conversation transcript messages are required.' });
    return;
  }

  if (profileId) {
    const { data: ownedProfile } = await supabaseAdmin
      .from('profiles')
      .select('id')
      .eq('id', profileId)
      .eq('user_id', req.appUser.id)
      .maybeSingle();
    if (!ownedProfile) {
      profileId = null;
    }
  }

  const resolvedTitle =
    title ||
    transcriptSnapshot?.conversationTitle ||
    content
      .replace(/^#+\s*/gm, '')
      .split('\n')
      .find((line) => line.trim().length > 0)
      ?.trim()
      .slice(0, 100) ||
    'Saved Note';

  try {
    // Prevent accidental duplicate saves of the exact same source_ref_id + source_type + note_type
    if (sourceRefId && sourceType !== 'personal' && noteType === 'insight') {
      const { data: existing, error: existingErr } = await supabaseAdmin
        .from('notes')
        .select(NOTES_BASE_COLS)
        .eq('user_id', req.appUser.id)
        .eq('source_type', sourceType)
        .eq('source_ref_id', sourceRefId)
        .maybeSingle();
      if (!existingErr && existing) {
        res.json({ note: normalizeNoteRow(existing as unknown as Record<string, unknown>), alreadySaved: true });
        return;
      }
    }

    // For conversation snapshots, avoid creating duplicate rows when nothing changed since the latest saved revision.
    if (sourceRefId && noteType === 'conversation' && transcriptSnapshot) {
      const incomingCount = transcriptSnapshot.messageCount;
      const incomingLastMsgId =
        transcriptSnapshot.messages[transcriptSnapshot.messages.length - 1]?.id || null;

      const isSameRevision = (candidate: { transcript_json?: NoteTranscriptSnapshot | null } | null | undefined): boolean => {
        const snap = candidate?.transcript_json;
        if (!snap || !Array.isArray(snap.messages) || snap.messages.length === 0) return false;
        const savedLastMsgId = snap.messages[snap.messages.length - 1]?.id || null;
        return snap.messageCount === incomingCount && savedLastMsgId === incomingLastMsgId;
      };

      const latestRes = await supabaseAdmin
        .from('notes')
        .select(NOTES_V46_COLS)
        .eq('user_id', req.appUser.id)
        .eq('source_ref_id', sourceRefId)
        .eq('note_type', 'conversation')
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (!latestRes.error && latestRes.data) {
        const normalizedLatest = normalizeNoteRow(latestRes.data as unknown as Record<string, unknown>);
        if (isSameRevision(normalizedLatest)) {
          res.json({ note: normalizedLatest, alreadySaved: true, unchanged: true });
          return;
        }
      } else if (isMissingNotesV46ColumnsError(latestRes.error) || isMissingNotesTableError(latestRes.error)) {
        const fallbackList = await readFallbackNotes(supabaseAdmin, req.appUser.id);
        const latestFallback = fallbackList.find(
          (n) => n.note_type === 'conversation' && n.source_ref_id === sourceRefId
        );
        if (latestFallback && isSameRevision(latestFallback)) {
          res.json({
            note: latestFallback,
            alreadySaved: true,
            unchanged: true,
            migrationPending: isMissingNotesV46ColumnsError(latestRes.error),
          });
          return;
        }
      }
    }

    const baseInsert = {
      user_id: req.appUser.id,
      profile_id: profileId,
      source_type: sourceType,
      source_ref_id: sourceRefId,
      astrology_mode: astrologyMode,
      title: resolvedTitle,
      content,
    };

    const { data: inserted, error } = await supabaseAdmin
      .from('notes')
      .insert({
        ...baseInsert,
        note_type: noteType,
        transcript_json: transcriptSnapshot,
      })
      .select(NOTES_V46_COLS)
      .single();

    if (error || !inserted) {
      // Pre-migration 046 fallback: keep rich transcript intact inside fallback store AND/OR base table
      if (isMissingNotesV46ColumnsError(error)) {
        if (noteType === 'conversation' && transcriptSnapshot) {
          const existingList = await readFallbackNotes(supabaseAdmin, req.appUser.id);
          const now = new Date().toISOString();
          const created: FallbackNoteRow = {
            id: crypto.randomUUID(),
            profile_id: profileId,
            source_type: sourceType,
            source_ref_id: sourceRefId,
            astrology_mode: astrologyMode,
            note_type: 'conversation',
            transcript_json: transcriptSnapshot,
            title: resolvedTitle,
            content,
            created_at: now,
            updated_at: now,
          };
          await writeFallbackNotes(
            supabaseAdmin,
            req.appUser.id,
            [created, ...existingList].slice(0, 200)
          );
          res.status(201).json({ note: created, alreadySaved: false, unchanged: false, migrationPending: true });
          return;
        }
        const baseRes = await supabaseAdmin
          .from('notes')
          .insert(baseInsert)
          .select(NOTES_BASE_COLS)
          .single();
        if (!baseRes.error && baseRes.data) {
          res.status(201).json({
            note: normalizeNoteRow(baseRes.data as unknown as Record<string, unknown>),
            alreadySaved: false,
            migrationPending: true,
          });
          return;
        }
      }

      if (isMissingNotesTableError(error)) {
        const existingList = await readFallbackNotes(supabaseAdmin, req.appUser.id);
        if (sourceRefId && sourceType !== 'personal' && noteType === 'insight') {
          const dup = existingList.find(
            (n) => n.source_type === sourceType && n.source_ref_id === sourceRefId
          );
          if (dup) {
            res.json({ note: dup, alreadySaved: true });
            return;
          }
        }
        const now = new Date().toISOString();
        const created: FallbackNoteRow = {
          id: crypto.randomUUID(),
          profile_id: profileId,
          source_type: sourceType,
          source_ref_id: sourceRefId,
          astrology_mode: astrologyMode,
          note_type: noteType,
          transcript_json: transcriptSnapshot,
          title: resolvedTitle,
          content,
          created_at: now,
          updated_at: now,
        };
        await writeFallbackNotes(supabaseAdmin, req.appUser.id, [created, ...existingList].slice(0, 200));
        res.status(201).json({ note: created, alreadySaved: false });
        return;
      }

      logger.error('[notes] Failed to insert note', { error });
      res.status(500).json({
        error: error?.message || 'Unable to save note right now.',
      });
      return;
    }

    res.status(201).json({
      note: normalizeNoteRow(inserted as unknown as Record<string, unknown>),
      alreadySaved: false,
    });
  } catch (err) {
    logger.error('[notes] Unexpected error saving note', { error: err });
    res.status(500).json({
      error: 'Unable to save note right now.',
    });
  }
});

// PATCH /api/notes/:id — Update a personal note or title/content
router.patch('/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin || !req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const noteId = String(req.params.id || '').trim();
  const body = (req.body || {}) as { title?: unknown; content?: unknown };
  const updates: Record<string, string> = { updated_at: new Date().toISOString() };

  if (typeof body.title === 'string' && body.title.trim()) {
    updates.title = body.title.trim().slice(0, 180);
  }
  if (typeof body.content === 'string' && body.content.trim()) {
    updates.content = body.content.trim().slice(0, 40000);
  }

  if (Object.keys(updates).length <= 1) {
    res.status(400).json({ error: 'No valid update fields supplied.' });
    return;
  }

  let { data, error } = await supabaseAdmin
    .from('notes')
    .update(updates)
    .eq('id', noteId)
    .eq('user_id', req.appUser.id)
    .select(NOTES_V46_COLS)
    .maybeSingle();

  if (error && isMissingNotesV46ColumnsError(error)) {
    const baseRes = await supabaseAdmin
      .from('notes')
      .update(updates)
      .eq('id', noteId)
      .eq('user_id', req.appUser.id)
      .select(NOTES_BASE_COLS)
      .maybeSingle();
    data = baseRes.data
      ? { ...baseRes.data, note_type: 'insight', transcript_json: null }
      : null;
    error = baseRes.error;
  }

  if (error && isMissingNotesTableError(error)) {
    const existingList = await readFallbackNotes(supabaseAdmin, req.appUser.id);
    const idx = existingList.findIndex((n) => n.id === noteId);
    if (idx === -1) {
      res.status(404).json({ error: 'Note not found.' });
      return;
    }
    const updated: FallbackNoteRow = {
      ...existingList[idx],
      ...(updates.title ? { title: updates.title } : {}),
      ...(updates.content ? { content: updates.content } : {}),
      updated_at: updates.updated_at,
    };
    const nextList = [...existingList];
    nextList[idx] = updated;
    await writeFallbackNotes(supabaseAdmin, req.appUser.id, nextList);
    res.json({ note: updated });
    return;
  }

  if (error || !data) {
    res.status(404).json({ error: 'Note not found.' });
    return;
  }

  res.json({ note: normalizeNoteRow(data as unknown as Record<string, unknown>) });
});

// DELETE /api/notes/:id — Delete a note
router.delete('/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin || !req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const noteId = String(req.params.id || '').trim();
  const { error } = await supabaseAdmin
    .from('notes')
    .delete()
    .eq('id', noteId)
    .eq('user_id', req.appUser.id);

  // Always clean fallback list as well in case this was a pre-migration 046 conversation snapshot
  const existingFallback = await readFallbackNotes(supabaseAdmin, req.appUser.id);
  if (existingFallback.some((n) => n.id === noteId)) {
    await writeFallbackNotes(
      supabaseAdmin,
      req.appUser.id,
      existingFallback.filter((n) => n.id !== noteId)
    );
  }

  if (error && !isMissingNotesTableError(error)) {
    res.status(500).json({ error: 'Could not delete note.' });
    return;
  }

  res.json({ deleted: true, id: noteId });
});

export default router;
