import { getSupabaseAdmin } from '../lib/supabaseAdmin';
import { parseYouTubeSourceInput } from './youtubeEngine';
import {
  buildMasterAstrologicalTaxonomy,
  syncMasterKnowledgeLibraries,
} from './knowledgeTaxonomy';
import { invalidateKnowledgeCatalogCache } from './knowledgeCatalogService';
import type {
  KnowledgePublicationStatus,
  KnowledgeTeachingScope,
  KnowledgeTeachingCondition,
} from '../../lib/knowledgeTypes';

async function fetchAllBulkRows<T>(buildQuery: () => any): Promise<T[]> {
  const probe = buildQuery();
  if (probe && typeof probe.range === 'function') {
    const out: T[] = [];
    const pageSize = 1000;
    for (let from = 0; from < 25000; from += pageSize) {
      const { data, error } = await buildQuery().range(from, from + pageSize - 1);
      if (error || !Array.isArray(data)) break;
      out.push(...(data as T[]));
      if (data.length < pageSize) break;
    }
    return out;
  }
  const { data } = await probe;
  return (data || []) as T[];
}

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
  scope: 'editorial' | 'all' = 'editorial'
): Promise<string> {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    if (format === 'csv') {
      return 'youtube_video_id,youtube_url,title,publication_status,language,is_short,editorial_manual_lock,library_slugs,editorial_notes\ndQw4w9WgXcQ,https://www.youtube.com/watch?v=dQw4w9WgXcQ,"Sample Title",approved,en,false,true,"vedic-mars-in-10th-house","Sample note"';
    }
    return JSON.stringify({ exportedAt: new Date().toISOString(), count: 1, records: [{ youtube_video_id: 'dQw4w9WgXcQ', title: 'Sample' }] }, null, 2);
  }

  // Fetch videos and their library links and source associations (NO API keys or secrets)
  const selectCols =
    scope === 'all'
      ? 'id, youtube_video_id, title, channel_id, channel_title, duration_sec, yt_availability, published_at, language, is_short, is_horoscope_or_ephemeral, publication_status, classification_status, editorial_notes, editorial_manual_lock, created_at, updated_at'
      : 'id, youtube_video_id, title, language, is_short, is_horoscope_or_ephemeral, publication_status, classification_status, editorial_notes, editorial_manual_lock, created_at, updated_at';

  const videos = await fetchAllBulkRows<any>(() =>
    supabaseAdmin
      .from('knowledge_videos')
      .select(selectCols)
      .order('id', { ascending: true })
  );

  const videoIds = videos.map((v: any) => v.id);

  const linksData: any[] = [];
  const sourceData: any[] = [];
  for (let i = 0; i < videoIds.length; i += 250) {
    const chunk = videoIds.slice(i, i + 250);
    const [linksRes, sourceRes] = await Promise.all([
      supabaseAdmin
        .from('knowledge_video_libraries')
        .select('video_id, library_id, teaching_scope, condition_json, editorial_rank, is_recommended_start, timestamps_json, editorial_note, is_locked_by_editor')
        .in('video_id', chunk),
      supabaseAdmin
        .from('knowledge_source_videos')
        .select('video_id, source_id, knowledge_sources(youtube_source_id, normalized_url)')
        .in('video_id', chunk),
    ]);
    if (Array.isArray(linksRes.data)) linksData.push(...linksRes.data);
    if (Array.isArray(sourceRes.data)) sourceData.push(...sourceRes.data);
  }

  const libraries = await fetchAllBulkRows<{ id: string; slug: string }>(() =>
    supabaseAdmin.from('knowledge_libraries').select('id, slug').order('id', { ascending: true })
  );

  const librarySlugById = new Map<string, string>();
  for (const l of libraries) {
    librarySlugById.set(String(l.id), String(l.slug));
  }

  const linksByVideoId = new Map<string, any[]>();
  for (const l of linksData) {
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
  for (const s of sourceData) {
    const srcObj = s.knowledge_sources;
    const url = srcObj?.normalized_url || srcObj?.youtube_source_id;
    if (url) {
      const arr = sourcesByVideoId.get(s.video_id) || [];
      arr.push(url);
      sourcesByVideoId.set(s.video_id, arr);
    }
  }

  const filteredVideos =
    scope === 'editorial'
      ? (videos || []).filter((v: any) => {
          const hasLinks = (linksByVideoId.get(v.id) || []).length > 0;
          return (
            hasLinks ||
            Boolean(v.editorial_manual_lock) ||
            v.publication_status === 'approved' ||
            v.publication_status === 'excluded' ||
            Boolean(String(v.editorial_notes || '').trim())
          );
        })
      : videos || [];

  const exportRecords = filteredVideos.map((v: any) => {
    const links = linksByVideoId.get(v.id) || [];
    const sources = sourcesByVideoId.get(v.id) || [];
    return {
      youtube_video_id: v.youtube_video_id,
      youtube_url: `https://www.youtube.com/watch?v=${v.youtube_video_id}`,
      title: v.title,
      ...(scope === 'all'
        ? {
            channel_id: v.channel_id,
            channel_title: v.channel_title,
            duration_sec: v.duration_sec,
            yt_availability: v.yt_availability,
            published_at: v.published_at,
          }
        : {}),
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

  return JSON.stringify({ exportedAt: new Date().toISOString(), scope, count: exportRecords.length, records: exportRecords }, null, 2);
}

function parseCsvLine(line: string): string[] {
  const fields: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          current += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        current += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        fields.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
  }
  fields.push(current.trim());
  return fields;
}

function normalizeStructuredImportPayload(rawData: unknown): StructuredImportRow[] {
  if (typeof rawData === 'string') {
    const trimmed = rawData.trim();
    if (!trimmed) return [];
    try {
      const parsed = JSON.parse(trimmed);
      return normalizeStructuredImportPayload(parsed);
    } catch {
      const lines = trimmed.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      if (lines.length < 2) return [];
      const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
      const out: StructuredImportRow[] = [];
      for (const line of lines.slice(1)) {
        const values = parseCsvLine(line);
        const rec: Record<string, string> = {};
        headers.forEach((h, idx) => {
          rec[h] = values[idx] ?? '';
        });
        const ytInput = rec.youtube_url_or_id || rec.youtube_url || rec.youtube_video_id || values[0] || '';
        const slugsRaw = rec.library_slugs || rec.library_slug || '';
        const slugs = slugsRaw
          .split(/[;|]/)
          .map((s) => s.trim())
          .filter(Boolean);
        let timestampsParsed: Array<{ timeSec: number; label: string }> | undefined;
        if (rec.timestamps || rec.timestamps_json) {
          try {
            const p = JSON.parse(rec.timestamps || rec.timestamps_json);
            if (Array.isArray(p)) timestampsParsed = p;
          } catch {
            // ignore
          }
        }
        let condParsed: KnowledgeTeachingCondition | undefined;
        if (rec.condition_json) {
          try {
            condParsed = JSON.parse(rec.condition_json);
          } catch {
            // ignore
          }
        }
        out.push({
          youtube_url_or_id: ytInput,
          library_slugs: slugs,
          publication_status: (rec.publication_status || undefined) as KnowledgePublicationStatus | undefined,
          teaching_scope: (rec.teaching_scope || undefined) as KnowledgeTeachingScope | undefined,
          condition_json: condParsed,
          editorial_rank: rec.editorial_rank ? Number(rec.editorial_rank) : undefined,
          is_recommended_start:
            rec.is_recommended_start === 'true' ? true : rec.is_recommended_start === 'false' ? false : undefined,
          timestamps_json: timestampsParsed,
          editorial_note: rec.editorial_note || rec.editorial_notes || undefined,
          source_url: rec.source_url || undefined,
        });
      }
      return out;
    }
  }

  if (Array.isArray(rawData)) {
    return rawData.map((item: any) => {
      const assoc = Array.isArray(item?.library_associations) ? item.library_associations : [];
      const librarySlugs = Array.isArray(item?.library_slugs)
        ? item.library_slugs
        : assoc.map((a: any) => a?.library_slug).filter(Boolean);
      return {
        ...item,
        youtube_url_or_id: item?.youtube_url_or_id || item?.youtube_url || item?.youtube_video_id || '',
        library_slugs: librarySlugs,
        editorial_note: item?.editorial_note ?? item?.editorial_notes ?? assoc[0]?.editorial_note,
        timestamps_json: item?.timestamps_json ?? item?.timestamps ?? assoc[0]?.timestamps_json,
        teaching_scope: item?.teaching_scope ?? assoc[0]?.teaching_scope,
        condition_json: item?.condition_json ?? assoc[0]?.condition_json,
        editorial_rank: item?.editorial_rank ?? assoc[0]?.editorial_rank,
        is_recommended_start: item?.is_recommended_start ?? assoc[0]?.is_recommended_start,
      } as StructuredImportRow;
    });
  }

  if (rawData && typeof rawData === 'object') {
    const obj = rawData as Record<string, unknown>;
    if (Array.isArray(obj.records)) {
      return normalizeStructuredImportPayload(obj.records);
    }
    return normalizeStructuredImportPayload([obj]);
  }

  return [];
}

function extractSingleVideoIdFromInput(rawInput: string): string {
  const trimmed = String(rawInput || '').trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(trimmed)) return trimmed;
  try {
    const parsedUrl = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
    const host = parsedUrl.hostname.toLowerCase();
    if (host === 'youtu.be') {
      const seg = parsedUrl.pathname.replace(/^\//, '').split('/')[0] || '';
      if (/^[A-Za-z0-9_-]{11}$/.test(seg)) return seg;
    }
    const vParam = parsedUrl.searchParams.get('v')?.trim() || '';
    if (/^[A-Za-z0-9_-]{11}$/.test(vParam)) return vParam;
    const pathMatch = parsedUrl.pathname.match(/^\/(shorts|embed|live|v)\/([A-Za-z0-9_-]{11})(?:\/|$)/);
    if (pathMatch) return pathMatch[2];
  } catch {
    // Fall back to parseYouTubeSourceInput
  }
  try {
    const parsed = parseYouTubeSourceInput(trimmed);
    return parsed.sourceType === 'single_video' ? parsed.youtubeSourceId : trimmed;
  } catch {
    return trimmed;
  }
}

export async function previewStructuredKnowledgeImport(rawData: unknown): Promise<ImportPreviewResult> {
  const rows = normalizeStructuredImportPayload(rawData);
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    return {
      totalRowsParsed: rows.length,
      validRowsCount: rows.length,
      willCreateVideos: rows.length,
      willUpdateEditorial: 0,
      invalidRows: [],
      missingLibrarySlugs: [],
    };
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

    const videoId = extractSingleVideoIdFromInput(rawInput);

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

  // Check existing videos in DB (chunked for 5,000+ rows)
  const validVideoIds = validRows.map((v) => v.videoId);
  const existingVideoSet = new Set<string>();
  for (let i = 0; i < validVideoIds.length; i += 300) {
    const chunk = validVideoIds.slice(i, i + 300);
    const { data: existingVids } = await supabaseAdmin
      .from('knowledge_videos')
      .select('youtube_video_id')
      .in('youtube_video_id', chunk);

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
  rawInputData: StructuredImportRow[] | string | Record<string, unknown>,
  options: { overwriteLocked?: boolean } = {}
): Promise<{
  createdCount: number;
  updatedCount: number;
  linkedCount: number;
  errors: string[];
}> {
  const rows = normalizeStructuredImportPayload(rawInputData);
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    return {
      createdCount: rows.length,
      updatedCount: 0,
      linkedCount: rows.length,
      errors: [],
    };
  }

  const overwriteLocked = Boolean(options.overwriteLocked);
  let createdCount = 0;
  let updatedCount = 0;
  let linkedCount = 0;
  const errors: string[] = [];

  const libraryIdBySlug = new Map<string, string>();
  const allLibs = await fetchAllBulkRows<{ id: string; slug: string }>(() =>
    supabaseAdmin.from('knowledge_libraries').select('id, slug').order('id', { ascending: true })
  );
  for (const l of allLibs) {
    libraryIdBySlug.set(String(l.slug), String(l.id));
  }

  const requestedSlugs = Array.from(
    new Set(rows.flatMap((r) => (Array.isArray(r?.library_slugs) ? r.library_slugs : [])).filter(Boolean))
  );
  const systemSlugs = new Set(buildMasterAstrologicalTaxonomy().map((t) => t.slug));
  if (requestedSlugs.some((slug) => !libraryIdBySlug.has(slug) && systemSlugs.has(slug))) {
    await syncMasterKnowledgeLibraries(supabaseAdmin);
    const refreshedLibs = await fetchAllBulkRows<{ id: string; slug: string }>(() =>
      supabaseAdmin.from('knowledge_libraries').select('id, slug').order('id', { ascending: true })
    );
    for (const l of refreshedLibs) {
      libraryIdBySlug.set(String(l.slug), String(l.id));
    }
  }

  const nowIso = new Date().toISOString();
  const parsedItems: Array<{ rowIndex: number; videoId: string; row: StructuredImportRow }> = [];

  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const rawInput = String(r?.youtube_url_or_id || '').trim();
    if (!rawInput) continue;
    const videoId = extractSingleVideoIdFromInput(rawInput);
    if (!/^[A-Za-z0-9_-]{11}$/.test(videoId)) {
      errors.push(`Row ${i}: Invalid video ID ${videoId}`);
      continue;
    }
    parsedItems.push({ rowIndex: i, videoId, row: r });
  }

  if (parsedItems.length === 0) {
    return { createdCount, updatedCount, linkedCount, errors };
  }

  // 1. Preload existing videos in chunked .in() queries
  const uniqueYtIds = Array.from(new Set(parsedItems.map((p) => p.videoId)));
  const existingByYtId = new Map<string, { id: string; editorial_manual_lock: boolean }>();
  for (let i = 0; i < uniqueYtIds.length; i += 300) {
    const chunk = uniqueYtIds.slice(i, i + 300);
    const { data: existingVids } = await supabaseAdmin
      .from('knowledge_videos')
      .select('id, youtube_video_id, editorial_manual_lock')
      .in('youtube_video_id', chunk);
    for (const ev of existingVids || []) {
      const rec = ev as any;
      existingByYtId.set(String(rec.youtube_video_id), {
        id: String(rec.id),
        editorial_manual_lock: Boolean(rec.editorial_manual_lock),
      });
    }
  }

  // 2. Bulk insert missing videos (deduplicated by youtube_video_id)
  const newVideoRowsMap = new Map<string, Record<string, unknown>>();
  for (const item of parsedItems) {
    if (!existingByYtId.has(item.videoId) && !newVideoRowsMap.has(item.videoId)) {
      newVideoRowsMap.set(item.videoId, {
        youtube_video_id: item.videoId,
        title: `Imported Video ${item.videoId}`,
        thumbnail_url: `https://i.ytimg.com/vi/${item.videoId}/hqdefault.jpg`,
        publication_status: item.row.publication_status || 'approved',
        editorial_manual_lock: true,
        classification_status: 'clear',
        yt_metadata_fetched_at: nowIso,
      });
    }
  }

  const newPayloads = Array.from(newVideoRowsMap.values());
  for (let i = 0; i < newPayloads.length; i += 200) {
    const chunk = newPayloads.slice(i, i + 200);
    const { data: insertedRows, error: insErr } = await supabaseAdmin
      .from('knowledge_videos')
      .insert(chunk)
      .select('id, youtube_video_id');

    if (insErr || !Array.isArray(insertedRows)) {
      errors.push(`Failed batch inserting videos: ${insErr?.message || 'unknown'}`);
      continue;
    }
    for (const row of insertedRows) {
      const r = row as any;
      existingByYtId.set(String(r.youtube_video_id), {
        id: String(r.id),
        editorial_manual_lock: true,
      });
      createdCount += 1;
    }
  }

  // 3. Apply editorial updates to pre-existing unlocked videos in concurrent chunks
  const updateTasks: Array<() => Promise<void>> = [];
  const seenUpdated = new Set<string>();
  for (const item of parsedItems) {
    const existing = existingByYtId.get(item.videoId);
    if (!existing || newVideoRowsMap.has(item.videoId) || seenUpdated.has(item.videoId)) continue;
    seenUpdated.add(item.videoId);
    if (existing.editorial_manual_lock && !overwriteLocked) continue;

    const patch: Record<string, unknown> = {
      updated_at: nowIso,
      editorial_manual_lock: true,
    };
    if (item.row.publication_status) patch.publication_status = item.row.publication_status;
    if (item.row.editorial_note !== undefined) patch.editorial_notes = item.row.editorial_note;

    updateTasks.push(async () => {
      await supabaseAdmin.from('knowledge_videos').update(patch).eq('id', existing.id);
      updatedCount += 1;
    });
  }
  for (let i = 0; i < updateTasks.length; i += 10) {
    await Promise.all(updateTasks.slice(i, i + 10).map((fn) => fn()));
  }

  // 4. Preload locked links and bulk upsert library associations
  const affectedVideoRowIds = Array.from(
    new Set(
      parsedItems
        .map((p) => existingByYtId.get(p.videoId)?.id)
        .filter((id): id is string => Boolean(id))
    )
  );
  const lockedLinkPairs = new Set<string>();
  if (!overwriteLocked && affectedVideoRowIds.length > 0) {
    for (let i = 0; i < affectedVideoRowIds.length; i += 200) {
      const chunk = affectedVideoRowIds.slice(i, i + 200);
      const { data: lockedLinks } = await supabaseAdmin
        .from('knowledge_video_libraries')
        .select('video_id, library_id')
        .in('video_id', chunk)
        .eq('is_locked_by_editor', true);
      for (const l of lockedLinks || []) {
        const row = l as any;
        lockedLinkPairs.add(`${row.video_id}|${row.library_id}`);
      }
    }
  }

  const linkPayloadMap = new Map<string, Record<string, unknown>>();
  for (const item of parsedItems) {
    const existing = existingByYtId.get(item.videoId);
    if (!existing) continue;
    const videoRowId = existing.id;

    if (Array.isArray(item.row.library_slugs) && item.row.library_slugs.length > 0) {
      for (const slug of item.row.library_slugs) {
        const libId = libraryIdBySlug.get(slug);
        if (!libId) {
          errors.push(`Row ${item.rowIndex}: Library slug '${slug}' not found in database`);
          continue;
        }
        const pairKey = `${videoRowId}|${libId}`;
        if (!overwriteLocked && lockedLinkPairs.has(pairKey)) {
          continue;
        }
        linkPayloadMap.set(pairKey, {
          video_id: videoRowId,
          library_id: libId,
          teaching_scope: item.row.teaching_scope || 'direct',
          condition_json: item.row.condition_json || {},
          assignment_source: 'bulk_import',
          is_locked_by_editor: true,
          editorial_rank: typeof item.row.editorial_rank === 'number' ? item.row.editorial_rank : 100,
          is_recommended_start: Boolean(item.row.is_recommended_start),
          timestamps_json: Array.isArray(item.row.timestamps_json) ? item.row.timestamps_json : [],
          editorial_note: item.row.editorial_note || '',
          updated_at: nowIso,
        });
      }
    }
  }

  const linkPayloads = Array.from(linkPayloadMap.values());
  for (let i = 0; i < linkPayloads.length; i += 200) {
    const chunk = linkPayloads.slice(i, i + 200);
    const { error: linkErr } = await supabaseAdmin
      .from('knowledge_video_libraries')
      .upsert(chunk, { onConflict: 'video_id,library_id' });
    if (!linkErr) {
      linkedCount += chunk.length;
    } else {
      errors.push(`Failed batch linking libraries: ${linkErr.message}`);
    }
  }

  if (createdCount > 0 || updatedCount > 0 || linkedCount > 0) {
    invalidateKnowledgeCatalogCache();
  }

  return { createdCount, updatedCount, linkedCount, errors };
}
