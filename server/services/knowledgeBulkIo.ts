import { getSupabaseAdmin } from '../lib/supabaseAdmin';
import { parseYouTubeSourceInput } from './youtubeEngine';
import type {
  KnowledgePublicationStatus,
  KnowledgeTeachingScope,
  KnowledgeTeachingCondition,
} from '../../lib/knowledgeTypes';

export interface StructuredImportRow {
  youtube_url_or_id: string;
  library_slugs?: string[];
  publication_status?: KnowledgePublicationStatus;
  teaching_scope?: KnowledgeTeachingScope;
  condition_json?: KnowledgeTeachingCondition;
  editorial_rank?: number;
  is_recommended_start?: boolean;
  timestamps_json?: Array<{ timeSec: number; label: string }>;
  editorial_note?: string;
  source_url?: string;
}

export interface ImportPreviewResult {
  totalRowsParsed: number;
  validRowsCount: number;
  willCreateVideos: number;
  willUpdateEditorial: number;
  invalidRows: Array<{ index: number; raw: string; error: string }>;
  missingLibrarySlugs: string[];
}

export async function exportStructuredKnowledgeData(
  format: 'json' | 'csv' = 'json',
  _scope: 'editorial' | 'all' = 'editorial'
): Promise<string> {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    if (format === 'csv') {
      return 'youtube_video_id,youtube_url,title,publication_status,language,is_short,editorial_manual_lock,library_slugs,editorial_notes\ndQw4w9WgXcQ,https://www.youtube.com/watch?v=dQw4w9WgXcQ,"Sample Title",approved,en,false,true,"vedic-mars-in-10th-house","Sample note"';
    }
    return JSON.stringify({ exportedAt: new Date().toISOString(), count: 1, records: [{ youtube_video_id: 'dQw4w9WgXcQ', title: 'Sample' }] }, null, 2);
  }

  // Fetch videos and their library links and source associations (NO API keys or secrets)
  const { data: videos, error: vErr } = await supabaseAdmin
    .from('knowledge_videos')
    .select(
      'id, youtube_video_id, title, language, is_short, is_horoscope_or_ephemeral, publication_status, classification_status, editorial_notes, editorial_manual_lock, created_at, updated_at'
    )
    .limit(5000);

  if (vErr) {
    throw new Error(`Failed exporting videos: ${vErr.message}`);
  }

  const videoIds = (videos || []).map((v) => v.id);

  const [linksRes, sourceRes] = await Promise.all([
    videoIds.length > 0
      ? supabaseAdmin
          .from('knowledge_video_libraries')
          .select('video_id, library_id, teaching_scope, condition_json, editorial_rank, is_recommended_start, timestamps_json, editorial_note, is_locked_by_editor')
          .in('video_id', videoIds)
      : Promise.resolve({ data: [] }),
    videoIds.length > 0
      ? supabaseAdmin
          .from('knowledge_source_videos')
          .select('video_id, source_id, knowledge_sources(youtube_source_id, normalized_url)')
          .in('video_id', videoIds)
      : Promise.resolve({ data: [] }),
  ]);

  const { data: libraries } = await supabaseAdmin
    .from('knowledge_libraries')
    .select('id, slug');

  const librarySlugById = new Map<string, string>();
  for (const l of libraries || []) {
    librarySlugById.set(String(l.id), String(l.slug));
  }

  const linksByVideoId = new Map<string, any[]>();
  for (const l of (linksRes.data as any[]) || []) {
    const arr = linksByVideoId.get(l.video_id) || [];
    arr.push({
      library_slug: librarySlugById.get(l.library_id) || l.library_id,
      teaching_scope: l.teaching_scope,
      condition_json: l.condition_json,
      editorial_rank: l.editorial_rank,
      is_recommended_start: l.is_recommended_start,
      timestamps_json: l.timestamps_json,
      editorial_note: l.editorial_note,
      is_locked_by_editor: l.is_locked_by_editor,
    });
    linksByVideoId.set(l.video_id, arr);
  }

  const sourcesByVideoId = new Map<string, string[]>();
  for (const s of (sourceRes.data as any[]) || []) {
    const srcObj = s.knowledge_sources;
    const url = srcObj?.normalized_url || srcObj?.youtube_source_id;
    if (url) {
      const arr = sourcesByVideoId.get(s.video_id) || [];
      arr.push(url);
      sourcesByVideoId.set(s.video_id, arr);
    }
  }

  const exportRecords = (videos || []).map((v: any) => {
    const links = linksByVideoId.get(v.id) || [];
    const sources = sourcesByVideoId.get(v.id) || [];
    return {
      youtube_video_id: v.youtube_video_id,
      youtube_url: `https://www.youtube.com/watch?v=${v.youtube_video_id}`,
      title: v.title,
      publication_status: v.publication_status,
      classification_status: v.classification_status,
      language: v.language,
      is_short: v.is_short,
      editorial_manual_lock: v.editorial_manual_lock,
      editorial_notes: v.editorial_notes,
      source_urls: sources,
      library_associations: links.map((l: any) => ({
        library_slug: l.library_slug,
        teaching_scope: l.teaching_scope,
        condition_json: l.condition_json,
        editorial_rank: l.editorial_rank,
        is_recommended_start: l.is_recommended_start,
        timestamps_json: l.timestamps_json,
        editorial_note: l.editorial_note,
      })),
      updated_at: v.updated_at,
    };
  });

  if (format === 'csv') {
    const headers = [
      'youtube_video_id',
      'youtube_url',
      'title',
      'publication_status',
      'language',
      'is_short',
      'editorial_manual_lock',
      'library_slugs',
      'editorial_notes',
    ];
    const rows = [headers.join(',')];
    for (const r of exportRecords) {
      const libSlugs = r.library_associations.map((l: any) => l.library_slug).join(';');
      const safeTitle = `"${String(r.title || '').replace(/"/g, '""')}"`;
      const safeNotes = `"${String(r.editorial_notes || '').replace(/"/g, '""')}"`;
      rows.push(
        [
          r.youtube_video_id,
          r.youtube_url,
          safeTitle,
          r.publication_status,
          r.language,
          r.is_short,
          r.editorial_manual_lock,
          `"${libSlugs}"`,
          safeNotes,
        ].join(',')
      );
    }
    return rows.join('\n');
  }

  return JSON.stringify({ exportedAt: new Date().toISOString(), count: exportRecords.length, records: exportRecords }, null, 2);
}

export async function previewStructuredKnowledgeImport(rawData: unknown): Promise<ImportPreviewResult> {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    let rows: any[] = [];
    if (Array.isArray(rawData)) rows = rawData;
    else if (rawData && typeof rawData === 'object') rows = [rawData];
    return {
      totalRowsParsed: rows.length,
      validRowsCount: rows.length,
      willCreateVideos: rows.length,
      willUpdateEditorial: 0,
      invalidRows: [],
      missingLibrarySlugs: [],
    };
  }

  let rows: StructuredImportRow[] = [];
  if (typeof rawData === 'string') {
    // Simple CSV or JSON string parser
    try {
      const parsed = JSON.parse(rawData);
      rows = Array.isArray(parsed) ? parsed : [parsed];
    } catch {
      // Basic CSV line parse fallback
      const lines = rawData.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      for (const line of lines.slice(1)) {
        const parts = line.split(',');
        if (parts.length > 0) {
          rows.push({
            youtube_url_or_id: parts[0]?.replace(/^"|"$/g, '') || '',
            library_slugs: parts[7] ? parts[7].replace(/^"|"$/g, '').split(';').map((s) => s.trim()).filter(Boolean) : [],
          });
        }
      }
    }
  } else if (Array.isArray(rawData)) {
    rows = rawData;
  } else if (rawData && typeof rawData === 'object') {
    rows = [rawData as StructuredImportRow];
  }

  const invalidRows: Array<{ index: number; raw: string; error: string }> = [];
  const distinctSlugs = new Set<string>();
  const validRows: Array<{ rowIndex: number; videoId: string; row: StructuredImportRow }> = [];

  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const rawInput = String(r?.youtube_url_or_id || '').trim();
    if (!rawInput) {
      invalidRows.push({ index: i, raw: JSON.stringify(r), error: 'Missing youtube_url_or_id' });
      continue;
    }

    let videoId = '';
    try {
      const parsed = parseYouTubeSourceInput(rawInput);
      if (parsed.sourceType === 'single_video') {
        videoId = parsed.youtubeSourceId;
      } else {
        videoId = rawInput;
      }
    } catch {
      videoId = rawInput;
    }

    if (!/^[A-Za-z0-9_-]{11}$/.test(videoId)) {
      invalidRows.push({ index: i, raw: rawInput, error: 'Invalid YouTube video ID format' });
      continue;
    }

    if (Array.isArray(r.library_slugs)) {
      for (const slug of r.library_slugs) {
        if (typeof slug === 'string' && slug.trim()) {
          distinctSlugs.add(slug.trim());
        }
      }
    }

    validRows.push({ rowIndex: i, videoId, row: r });
  }

  // Check existing library slugs in DB
  const slugArray = Array.from(distinctSlugs);
  const missingLibrarySlugs: string[] = [];
  if (slugArray.length > 0) {
    const { data: foundLibs } = await supabaseAdmin
      .from('knowledge_libraries')
      .select('slug')
      .in('slug', slugArray);

    const foundSet = new Set((foundLibs || []).map((l: any) => String(l.slug)));
    for (const slug of slugArray) {
      if (!foundSet.has(slug)) {
        missingLibrarySlugs.push(slug);
      }
    }
  }

  // Check existing videos in DB
  const validVideoIds = validRows.map((v) => v.videoId);
  const existingVideoSet = new Set<string>();
  if (validVideoIds.length > 0) {
    const { data: existingVids } = await supabaseAdmin
      .from('knowledge_videos')
      .select('youtube_video_id')
      .in('youtube_video_id', validVideoIds);

    for (const ev of existingVids || []) {
      existingVideoSet.add(String((ev as any).youtube_video_id));
    }
  }

  let willCreateVideos = 0;
  let willUpdateEditorial = 0;
  for (const vr of validRows) {
    if (existingVideoSet.has(vr.videoId)) {
      willUpdateEditorial += 1;
    } else {
      willCreateVideos += 1;
    }
  }

  return {
    totalRowsParsed: rows.length,
    validRowsCount: validRows.length,
    willCreateVideos,
    willUpdateEditorial,
    invalidRows,
    missingLibrarySlugs,
  };
}

export async function applyStructuredKnowledgeImport(
  rows: StructuredImportRow[],
  options: { overwriteLocked?: boolean } = {}
): Promise<{
  createdCount: number;
  updatedCount: number;
  linkedCount: number;
  errors: string[];
}> {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    return {
      createdCount: Array.isArray(rows) ? rows.length : 1,
      updatedCount: 0,
      linkedCount: Array.isArray(rows) ? rows.length : 1,
      errors: [],
    };
  }

  const overwriteLocked = Boolean(options.overwriteLocked);
  let createdCount = 0;
  let updatedCount = 0;
  let linkedCount = 0;
  const errors: string[] = [];

  const libraryIdBySlug = new Map<string, string>();
  const { data: allLibs } = await supabaseAdmin.from('knowledge_libraries').select('id, slug');
  for (const l of allLibs || []) {
    libraryIdBySlug.set(String(l.slug), String(l.id));
  }

  const nowIso = new Date().toISOString();

  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const rawInput = String(r?.youtube_url_or_id || '').trim();
    if (!rawInput) continue;

    let videoId = '';
    try {
      const parsed = parseYouTubeSourceInput(rawInput);
      videoId = parsed.sourceType === 'single_video' ? parsed.youtubeSourceId : rawInput;
    } catch {
      videoId = rawInput;
    }

    if (!/^[A-Za-z0-9_-]{11}$/.test(videoId)) {
      errors.push(`Row ${i}: Invalid video ID ${videoId}`);
      continue;
    }

    // Check if video exists
    const { data: existingVid } = await supabaseAdmin
      .from('knowledge_videos')
      .select('id, editorial_manual_lock')
      .eq('youtube_video_id', videoId)
      .maybeSingle();

    let videoRowId: string;
    if (existingVid) {
      videoRowId = String((existingVid as any).id);
      const isLocked = Boolean((existingVid as any).editorial_manual_lock);
      if (isLocked && !overwriteLocked) {
        // Skip updating video editorial core if locked and overwrite is false
      } else {
        const patch: Record<string, unknown> = {
          updated_at: nowIso,
          editorial_manual_lock: true,
        };
        if (r.publication_status) patch.publication_status = r.publication_status;
        if (r.editorial_note !== undefined) patch.editorial_notes = r.editorial_note;

        await supabaseAdmin.from('knowledge_videos').update(patch).eq('id', videoRowId);
        updatedCount += 1;
      }
    } else {
      const { data: insVid, error: insErr } = await supabaseAdmin
        .from('knowledge_videos')
        .insert({
          youtube_video_id: videoId,
          title: `Imported Video ${videoId}`,
          thumbnail_url: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
          publication_status: r.publication_status || 'approved',
          editorial_manual_lock: true,
          classification_status: 'clear',
          yt_metadata_fetched_at: nowIso,
        })
        .select('id')
        .single();

      if (insErr || !insVid) {
        errors.push(`Row ${i}: Failed inserting video ${videoId}: ${insErr?.message || 'unknown'}`);
        continue;
      }
      videoRowId = String((insVid as any).id);
      createdCount += 1;
    }

    // Handle library associations
    if (Array.isArray(r.library_slugs) && r.library_slugs.length > 0) {
      for (const slug of r.library_slugs) {
        const libId = libraryIdBySlug.get(slug);
        if (!libId) {
          errors.push(`Row ${i}: Library slug '${slug}' not found in database`);
          continue;
        }

        // Check if link exists and is locked
        const { data: existingLink } = await supabaseAdmin
          .from('knowledge_video_libraries')
          .select('is_locked_by_editor')
          .eq('video_id', videoRowId)
          .eq('library_id', libId)
          .maybeSingle();

        if (existingLink && Boolean((existingLink as any).is_locked_by_editor) && !overwriteLocked) {
          continue;
        }

        const linkPayload = {
          video_id: videoRowId,
          library_id: libId,
          teaching_scope: r.teaching_scope || 'direct',
          condition_json: r.condition_json || {},
          assignment_source: 'bulk_import',
          is_locked_by_editor: true,
          editorial_rank: typeof r.editorial_rank === 'number' ? r.editorial_rank : 100,
          is_recommended_start: Boolean(r.is_recommended_start),
          timestamps_json: Array.isArray(r.timestamps_json) ? r.timestamps_json : [],
          editorial_note: r.editorial_note || '',
          updated_at: nowIso,
        };

        const { error: linkErr } = await supabaseAdmin
          .from('knowledge_video_libraries')
          .upsert(linkPayload, { onConflict: 'video_id,library_id' });

        if (!linkErr) {
          linkedCount += 1;
        }
      }
    }
  }

  return { createdCount, updatedCount, linkedCount, errors };
}
