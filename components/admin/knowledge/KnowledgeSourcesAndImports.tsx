import React, { useEffect, useState, useRef, useCallback, useMemo } from 'react';
import {
  Plus,
  Play,
  Pause,
  RotateCcw,
  RefreshCw,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Video,
  Pencil,
  X,
  Search,
  CheckSquare,
  Square,
  ExternalLink,
  Loader2,
  Clock,
  ShieldCheck,
  Server,
} from 'lucide-react';
import CustomSelect from '../../app/CustomSelect';
import type {
  KnowledgePreviewSourceSummary,
  KnowledgePreviewVideoItem,
} from '../../../lib/knowledgeTypes';

interface KnowledgeSourcesAndImportsProps {
  getAccessToken: () => Promise<string | null>;
  onNavigateTab?: (tab: 'review' | 'registry' | 'libraries') => void;
}

function formatDurationShort(sec?: number | null): string {
  if (!sec || sec <= 0) return '';
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${m}:${String(s).padStart(2, '0')}`;
}

function formatRunDateTime(iso?: string | null): string {
  if (!iso) return 'Never run';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Never run';
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function isJobActivelyRunning(job: any): boolean {
  if (!job) return false;
  if (job.isWorkerActive) return true;
  if (job.status !== 'running' && job.status !== 'pending') return false;
  const updatedMs = Date.parse(String(job.updated_at || ''));
  return Number.isFinite(updatedMs) && Date.now() - updatedMs < 30_000;
}

export const KnowledgeSourcesAndImports: React.FC<KnowledgeSourcesAndImportsProps> = ({
  getAccessToken,
  onNavigateTab,
}) => {
  const [sources, setSources] = useState<any[]>([]);
  const [jobs, setJobs] = useState<any[]>([]);
  const [libraries, setLibraries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Import source form state
  const [inputUrls, setInputUrls] = useState('');
  const [defaultTradition, setDefaultTradition] = useState('vedic');
  const [destinationMode, setDestinationMode] = useState<'auto' | 'placement' | 'cosmic'>('auto');
  const [defaultLibrarySlug, setDefaultLibrarySlug] = useState('');
  const [libraryFilter, setLibraryFilter] = useState('');
  const [editorialNotes, setEditorialNotes] = useState('');

  // Pre-import Fetch & Preview state (Meks-style workflow)
  const [fetchingPreview, setFetchingPreview] = useState(false);
  const [loadingMorePreview, setLoadingMorePreview] = useState(false);
  const [startingImport, setStartingImport] = useState(false);
  const [previewSources, setPreviewSources] = useState<KnowledgePreviewSourceSummary[]>([]);
  const [previewItems, setPreviewItems] = useState<KnowledgePreviewVideoItem[]>([]);
  const [previewInvalidInputs, setPreviewInvalidInputs] = useState<Array<{ rawInput: string; error: string }>>([]);
  const [selectedVideoIds, setSelectedVideoIds] = useState<Set<string>>(new Set());
  const [previewFilterTab, setPreviewFilterTab] = useState<'all' | 'new' | 'duplicates' | 'shorts'>('all');
  const [previewSearch, setPreviewSearch] = useState('');
  const [previewUrlSnapshot, setPreviewUrlSnapshot] = useState('');

  // Source inline delete & edit state
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [editingSource, setEditingSource] = useState<any | null>(null);
  const [editDestinationMode, setEditDestinationMode] = useState<'auto' | 'placement' | 'cosmic'>('auto');
  const [editLibraryFilter, setEditLibraryFilter] = useState('');
  const [savingSource, setSavingSource] = useState(false);

  // Active runner job state (status-only polling; execution runs on server)
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const pollTimerRef = useRef<any>(null);

  const loadData = useCallback(async () => {
    try {
      const token = await getAccessToken();
      const headers = { Authorization: `Bearer ${token}` };
      const [srcRes, jobRes, libRes] = await Promise.all([
        fetch('/api/admin/knowledge/sources', { headers }),
        fetch('/api/admin/knowledge/imports', { headers }),
        fetch('/api/admin/knowledge/libraries?compact=true&includeCounts=true', { headers }),
      ]);
      const [srcData, jobData, libData] = await Promise.all([
        srcRes.ok ? srcRes.json() : { sources: [] },
        jobRes.ok ? jobRes.json() : { jobs: [] },
        libRes.ok ? libRes.json() : { libraries: [] },
      ]);
      setSources(srcData.sources || []);
      setJobs(jobData.jobs || []);
      setLibraries(libData.libraries || []);
    } catch (err) {
      setBanner({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to load sources and import jobs',
      });
    } finally {
      setLoading(false);
    }
  }, [getAccessToken]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const placementLibraries = useMemo(
    () => libraries.filter((l) => (l.collection_scope || 'placement') === 'placement'),
    [libraries]
  );

  const cosmicLibraries = useMemo(
    () => libraries.filter((l) => l.collection_scope === 'astrology'),
    [libraries]
  );

  const libraryBySlug = useMemo(() => {
    const map = new Map<string, any>();
    for (const l of libraries) {
      map.set(String(l.slug), l);
    }
    return map;
  }, [libraries]);

  const formatFolderOption = useCallback((l: any) => {
    const approved = Number(l.approved_videos_count || 0);
    const pending = Number(l.pending_videos_count || 0);
    const totalCount = approved + pending;
    const isRoot = l.slug === 'cosmic-library-root';
    const label = isRoot ? `Cosmic Library (Root) — ${l.title}` : l.title;
    const scopeMeta =
      l.collection_scope === 'astrology'
        ? l.theme_group || 'Cosmic Library'
        : l.category || 'Placement';
    return {
      value: String(l.slug),
      label,
      hint: `${scopeMeta} · ${totalCount} video${totalCount === 1 ? '' : 's'} (${approved} approved, ${pending} pending)`,
    };
  }, []);

  const scopedCreateLibraries = useMemo(() => {
    if (destinationMode === 'cosmic') return cosmicLibraries;
    if (destinationMode === 'placement') return placementLibraries;
    return libraries;
  }, [destinationMode, cosmicLibraries, placementLibraries, libraries]);

  const filteredCreateLibraries = useMemo(() => {
    const q = libraryFilter.trim().toLowerCase();
    const list = q
      ? scopedCreateLibraries.filter((l) => {
          const hay = `${l.title || ''} ${l.slug || ''} ${l.theme_group || ''} ${l.category || ''}`.toLowerCase();
          return hay.includes(q);
        })
      : scopedCreateLibraries;
    return list.slice(0, 200);
  }, [scopedCreateLibraries, libraryFilter]);

  const scopedEditLibraries = useMemo(() => {
    if (editDestinationMode === 'cosmic') return cosmicLibraries;
    if (editDestinationMode === 'placement') return placementLibraries;
    return libraries;
  }, [editDestinationMode, cosmicLibraries, placementLibraries, libraries]);

  const filteredEditLibraries = useMemo(() => {
    const q = editLibraryFilter.trim().toLowerCase();
    const list = q
      ? scopedEditLibraries.filter((l) => {
          const hay = `${l.title || ''} ${l.slug || ''} ${l.theme_group || ''} ${l.category || ''}`.toLowerCase();
          return hay.includes(q);
        })
      : scopedEditLibraries;
    return list.slice(0, 200);
  }, [scopedEditLibraries, editLibraryFilter]);

  const handleChangeDestinationMode = (nextMode: 'auto' | 'placement' | 'cosmic') => {
    setDestinationMode(nextMode);
    setLibraryFilter('');
    if (nextMode === 'auto') {
      setDefaultLibrarySlug('');
    } else if (nextMode === 'cosmic') {
      const currentIsCosmic = cosmicLibraries.some((l) => l.slug === defaultLibrarySlug);
      if (!currentIsCosmic) {
        const rootLib = cosmicLibraries.find((l) => l.slug === 'cosmic-library-root');
        setDefaultLibrarySlug(rootLib?.slug || cosmicLibraries[0]?.slug || 'cosmic-library-root');
      }
    } else {
      const currentIsPlacement = placementLibraries.some((l) => l.slug === defaultLibrarySlug);
      if (!currentIsPlacement) {
        setDefaultLibrarySlug(placementLibraries[0]?.slug || '');
      }
    }
  };

  // Fetch Videos (Pre-import discovery & duplicate detection)
  const handleFetchVideos = async (e?: React.FormEvent, urlsOverride?: string) => {
    if (e) e.preventDefault();
    const targetUrls = (urlsOverride ?? inputUrls).trim();
    if (!targetUrls) {
      setBanner({
        type: 'error',
        message: 'Please enter a YouTube Channel URL/@handle, Playlist URL, or Video URL.',
      });
      return;
    }
    setFetchingPreview(true);
    setBanner(null);
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/knowledge/sources/preview', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          urls: targetUrls,
          maxVideosPerSource: 250,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to fetch videos from YouTube');

      const items: KnowledgePreviewVideoItem[] = data.items || [];
      setPreviewSources(data.sources || []);
      setPreviewItems(items);
      setPreviewInvalidInputs(data.invalidInputs || []);
      setPreviewUrlSnapshot(targetUrls);
      setPreviewFilterTab('all');
      setPreviewSearch('');

      // Automatically select all NEW non-short, available videos; auto-reject duplicates
      const autoSelected = new Set<string>();
      for (const item of items) {
        if (!item.alreadyImported && !item.unavailable && !item.isShort) {
          autoSelected.add(item.videoId);
        }
      }
      setSelectedVideoIds(autoSelected);

      if (items.length === 0) {
        setBanner({
          type: 'error',
          message: 'No videos found at the provided YouTube URL(s).',
        });
      }
    } catch (err) {
      setBanner({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to fetch videos',
      });
    } finally {
      setFetchingPreview(false);
    }
  };

  const handleLoadMorePreview = async () => {
    const hasMoreSources = previewSources.filter((s) => Boolean(s.nextPageToken));
    if (hasMoreSources.length === 0 || !previewUrlSnapshot) return;

    setLoadingMorePreview(true);
    setBanner(null);
    try {
      const pageTokensBySource: Record<string, string | null> = {};
      const uploadsPlaylistIdsBySource: Record<string, string | null> = {};
      for (const s of hasMoreSources) {
        pageTokensBySource[s.youtubeSourceId] = s.nextPageToken;
        if (s.uploadsPlaylistId) {
          uploadsPlaylistIdsBySource[s.youtubeSourceId] = s.uploadsPlaylistId;
        }
      }

      const token = await getAccessToken();
      const res = await fetch('/api/admin/knowledge/sources/preview', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          urls: hasMoreSources.map((s) => s.normalizedUrl).join('\n'),
          maxVideosPerSource: 250,
          pageTokensBySource,
          uploadsPlaylistIdsBySource,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load next batch of videos');

      const newItems: KnowledgePreviewVideoItem[] = data.items || [];
      const updatedSourceMap = new Map<string, KnowledgePreviewSourceSummary>(
        (data.sources || []).map((s: KnowledgePreviewSourceSummary) => [s.youtubeSourceId, s])
      );

      setPreviewSources((prev) =>
        prev.map((s) => {
          const next = updatedSourceMap.get(s.youtubeSourceId);
          if (!next) return { ...s, nextPageToken: null };
          return {
            ...s,
            fetchedCount: s.fetchedCount + next.fetchedCount,
            nextPageToken: next.nextPageToken,
          };
        })
      );

      setPreviewItems((prev) => {
        const existingIds = new Set(prev.map((p) => p.videoId));
        const merged = [...prev];
        for (const item of newItems) {
          if (!existingIds.has(item.videoId)) {
            existingIds.add(item.videoId);
            merged.push(item);
          }
        }
        return merged;
      });

      setSelectedVideoIds((prev) => {
        const next = new Set(prev);
        for (const item of newItems) {
          if (!item.alreadyImported && !item.unavailable && !item.isShort) {
            next.add(item.videoId);
          }
        }
        return next;
      });
    } catch (err) {
      setBanner({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to load next videos',
      });
    } finally {
      setLoadingMorePreview(false);
    }
  };

  // Start Import Selected (Server-Side Background Execution)
  const handleImportSelected = async () => {
    const selectedList = previewItems.filter(
      (item) => selectedVideoIds.has(item.videoId) && !item.alreadyImported
    );
    if (selectedList.length === 0) {
      setBanner({
        type: 'error',
        message: 'Select at least one new (non-duplicate) video to import.',
      });
      return;
    }

    setStartingImport(true);
    setBanner(null);
    try {
      const totalTotals = previewSources
        .map((s) => s.totalResultsInYouTube)
        .filter((v): v is number => typeof v === 'number');
      const totalInSource =
        totalTotals.length > 0 ? totalTotals.reduce((a, b) => a + b, 0) : null;

      const resolvedTargetSlug =
        destinationMode === 'auto'
          ? null
          : defaultLibrarySlug || (destinationMode === 'cosmic' ? 'cosmic-library-root' : null);

      const token = await getAccessToken();
      const res = await fetch('/api/admin/knowledge/imports', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          urls: previewUrlSnapshot || inputUrls,
          defaultTradition,
          defaultLibrarySlug: resolvedTargetSlug,
          forceDirectLibrarySlug: resolvedTargetSlug,
          linkExistingToTarget: Boolean(resolvedTargetSlug),
          editorialNotes,
          skipDuplicates: true,
          totalInSource,
          selectedVideos: selectedList.map((item) => ({
            videoId: item.videoId,
            position: item.position,
            sourceId: item.sourceId,
            isShortUrl: item.isShortUrl,
            forceInclude: item.isShort, // admin explicitly opted in if checked
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to start background import');

      // Clear preview panel & form after queuing cleanly
      setPreviewItems([]);
      setPreviewSources([]);
      setSelectedVideoIds(new Set());
      setInputUrls('');
      setEditorialNotes('');
      await loadData();

      if (data.job?.id) {
        setActiveJobId(data.job.id);
      }

      const dupCount = previewStats.duplicates;
      setBanner({
        type: 'success',
        message: `Background import started for ${selectedList.length} video(s)${
          dupCount > 0 ? ` (${dupCount} duplicates automatically rejected)` : ''
        }. Safe to close or switch tabs.`,
      });
    } catch (err) {
      setBanner({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to start import job',
      });
    } finally {
      setStartingImport(false);
    }
  };

  // Direct background import without preview (for bulk automated runs)
  const handleDirectBackgroundImport = async () => {
    if (!inputUrls.trim()) {
      setBanner({
        type: 'error',
        message: 'Please enter at least one YouTube URL, @handle, or playlist ID.',
      });
      return;
    }
    const resolvedTargetSlug =
      destinationMode === 'auto'
        ? null
        : defaultLibrarySlug || (destinationMode === 'cosmic' ? 'cosmic-library-root' : null);
    if (destinationMode === 'placement' && !resolvedTargetSlug) {
      setBanner({
        type: 'error',
        message: 'Select a Placement folder before starting a direct placement import.',
      });
      return;
    }
    setStartingImport(true);
    setBanner(null);
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/knowledge/imports', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          urls: inputUrls,
          defaultTradition,
          defaultLibrarySlug: resolvedTargetSlug,
          forceDirectLibrarySlug: resolvedTargetSlug,
          linkExistingToTarget: Boolean(resolvedTargetSlug),
          editorialNotes,
          skipDuplicates: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to start import job');
      setInputUrls('');
      setEditorialNotes('');
      setPreviewItems([]);
      setPreviewSources([]);
      await loadData();
      if (data.job?.id) {
        setActiveJobId(data.job.id);
      }
      setBanner({
        type: 'success',
        message: 'Full background import queued on server. Safe to navigate away or close this browser.',
      });
    } catch (err) {
      setBanner({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to start background import',
      });
    } finally {
      setStartingImport(false);
    }
  };

  const handleReimportSource = async (source: any) => {
    setBanner(null);
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/knowledge/imports', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          sourceId: source.id,
          defaultTradition: source.default_tradition,
          defaultLibrarySlug: source.default_library_slug || null,
          editorialNotes: source.editorial_notes || '',
          skipDuplicates: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to queue import');
      await loadData();
      if (data.job?.id) {
        setActiveJobId(data.job.id);
      }
      setBanner({
        type: 'success',
        message: `Background sync queued for "${source.title || source.youtube_source_id}" (new videos imported, duplicates rejected).`,
      });
    } catch (err) {
      setBanner({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to start re-import',
      });
    }
  };

  // Status-only polling for active server-side job (NEVER controls server execution)
  const activeJob = useMemo(
    () =>
      jobs.find((j) => j.id === activeJobId) ||
      jobs.find((j) => isJobActivelyRunning(j)) ||
      jobs.find((j) => j.status === 'running' || j.status === 'pending') ||
      jobs[0] ||
      null,
    [jobs, activeJobId]
  );

  const sourceTitleById = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of sources) {
      map.set(String(s.id), String(s.title || s.youtube_source_id || s.normalized_url || 'Source'));
    }
    return map;
  }, [sources]);

  const resolveJobSourceLabel = useCallback(
    (job: any): string => {
      if (!job) return 'Import Job';
      if (job.source_id && sourceTitleById.has(String(job.source_id))) {
        return sourceTitleById.get(String(job.source_id))!;
      }
      const cursorSourceIds = Array.isArray(job.cursor_json?.sourceIds)
        ? (job.cursor_json.sourceIds as string[])
        : [];
      if (cursorSourceIds.length === 1 && sourceTitleById.has(String(cursorSourceIds[0]))) {
        return sourceTitleById.get(String(cursorSourceIds[0]))!;
      }
      if (cursorSourceIds.length > 1) {
        return `${cursorSourceIds.length} Sources`;
      }
      const urls = Array.isArray(job.input_urls_json) ? job.input_urls_json : [];
      if (urls[0]) {
        return String(urls[0]).replace(/^https?:\/\/(www\.)?youtube\.com\//i, '').slice(0, 32);
      }
      return 'Import Job';
    },
    [sourceTitleById]
  );

  const pollActiveJobStatus = useCallback(async (jobId: string) => {
    try {
      const token = await getAccessToken();
      const res = await fetch(`/api/admin/knowledge/imports/${jobId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data.job) {
        setJobs((prev) => prev.map((j) => (j.id === jobId ? data.job : j)));
        if (data.job.status === 'completed') {
          await loadData();
        }
      }
    } catch {
      // Transient network errors shouldn't break polling
    }
  }, [getAccessToken, loadData]);

  useEffect(() => {
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
    if (!activeJob || (activeJob.status !== 'running' && activeJob.status !== 'pending')) {
      return;
    }

    pollTimerRef.current = setInterval(() => {
      void pollActiveJobStatus(activeJob.id);
    }, 2000);

    return () => {
      if (pollTimerRef.current) {
        clearInterval(pollTimerRef.current);
        pollTimerRef.current = null;
      }
    };
  }, [activeJob?.id, activeJob?.status, pollActiveJobStatus]);

  const handlePauseJob = async (jobId: string) => {
    try {
      const token = await getAccessToken();
      const res = await fetch(`/api/admin/knowledge/imports/${jobId}/pause`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok && data.job) {
        setJobs((prev) => prev.map((j) => (j.id === jobId ? data.job : j)));
      }
    } catch {
      // ignore
    }
  };

  const handleResumeJob = async (jobId: string) => {
    try {
      const token = await getAccessToken();
      const res = await fetch(`/api/admin/knowledge/imports/${jobId}/resume`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok && data.job) {
        setJobs((prev) => prev.map((j) => (j.id === jobId ? data.job : j)));
        setActiveJobId(jobId);
      }
    } catch {
      // ignore
    }
  };

  const handleRetryJob = async (jobId: string) => {
    try {
      const token = await getAccessToken();
      const res = await fetch(`/api/admin/knowledge/imports/${jobId}/retry`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok && data.job) {
        setJobs((prev) => prev.map((j) => (j.id === jobId ? data.job : j)));
        setActiveJobId(jobId);
      }
    } catch {
      // ignore
    }
  };

  const handleToggleSource = async (sourceId: string, currentEnabled: boolean) => {
    try {
      const token = await getAccessToken();
      await fetch(`/api/admin/knowledge/sources/${sourceId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ isEnabled: !currentEnabled }),
      });
      await loadData();
    } catch {
      setBanner({ type: 'error', message: 'Failed to update source status.' });
    }
  };

  const handleSaveSourceEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSource) return;
    setSavingSource(true);
    try {
      const token = await getAccessToken();
      const res = await fetch(`/api/admin/knowledge/sources/${editingSource.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          defaultTradition: editingSource.default_tradition,
          defaultLibrarySlug: editingSource.default_library_slug || null,
          editorialNotes: editingSource.editorial_notes || '',
          isEnabled: editingSource.is_enabled !== false,
        }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || 'Failed to update source');
      }
      setEditingSource(null);
      setBanner({ type: 'success', message: 'Source settings updated.' });
      await loadData();
    } catch (err) {
      setBanner({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to save source changes',
      });
    } finally {
      setSavingSource(false);
    }
  };

  const handleDeleteSource = async (sourceId: string) => {
    try {
      const token = await getAccessToken();
      const res = await fetch(`/api/admin/knowledge/sources/${sourceId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to disable source');
      setConfirmDeleteId(null);
      setBanner({ type: 'success', message: 'Trusted source disabled.' });
      await loadData();
    } catch (err) {
      setBanner({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to disable source',
      });
    }
  };

  const handleRefreshSourceMetadata = async (sourceId: string) => {
    setBanner(null);
    try {
      const token = await getAccessToken();
      const res = await fetch(`/api/admin/knowledge/maintenance/refresh-source/${sourceId}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed refreshing source metadata.');
      setBanner({
        type: 'success',
        message: `Source metadata refreshed (${data.refreshedCount ?? 0} videos checked).`,
      });
      await loadData();
    } catch (err) {
      setBanner({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed refreshing source metadata.',
      });
    }
  };

  // Preview statistics & filtering
  const previewStats = useMemo(() => {
    let newCount = 0;
    let duplicates = 0;
    let shorts = 0;
    let unavailable = 0;
    for (const item of previewItems) {
      if (item.alreadyImported) duplicates += 1;
      else if (!item.unavailable) newCount += 1;
      if (item.isShort) shorts += 1;
      if (item.unavailable) unavailable += 1;
    }
    const totalInSourceSum = previewSources
      .map((s) => s.totalResultsInYouTube)
      .filter((v): v is number => typeof v === 'number')
      .reduce((a, b) => a + b, 0);

    return {
      totalFetched: previewItems.length,
      totalInSource: totalInSourceSum > 0 ? totalInSourceSum : null,
      newCount,
      duplicates,
      shorts,
      unavailable,
      selectedCount: previewItems.filter(
        (i) => selectedVideoIds.has(i.videoId) && !i.alreadyImported
      ).length,
      hasMorePages: previewSources.some((s) => Boolean(s.nextPageToken)),
    };
  }, [previewItems, previewSources, selectedVideoIds]);

  const filteredPreviewItems = useMemo(() => {
    const q = previewSearch.trim().toLowerCase();
    return previewItems.filter((item) => {
      if (previewFilterTab === 'new' && (item.alreadyImported || item.unavailable)) return false;
      if (previewFilterTab === 'duplicates' && !item.alreadyImported) return false;
      if (previewFilterTab === 'shorts' && !item.isShort) return false;
      if (q) {
        const hay = `${item.title} ${item.channelTitle || ''} ${item.videoId}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [previewItems, previewFilterTab, previewSearch]);

  const toggleVideoSelection = (item: KnowledgePreviewVideoItem) => {
    if (item.alreadyImported) return;
    setSelectedVideoIds((prev) => {
      const next = new Set(prev);
      if (next.has(item.videoId)) next.delete(item.videoId);
      else next.add(item.videoId);
      return next;
    });
  };

  const selectAllNew = (includeShorts: boolean) => {
    const next = new Set<string>();
    for (const item of previewItems) {
      if (!item.alreadyImported && !item.unavailable && (includeShorts || !item.isShort)) {
        next.add(item.videoId);
      }
    }
    setSelectedVideoIds(next);
  };

  // Compute human-readable live stage for Active Import Job
  const jobTelemetry = useMemo(() => {
    if (!activeJob) return null;
    const counters = activeJob.counters_json || {};
    const cursor = activeJob.cursor_json || {};
    const discovered = Number(counters.discovered || 0);
    const retrieved = Number(counters.retrieved || 0);
    const newlyAdded = Number(counters.newlyAdded || 0);
    const duplicatesSkipped = Number(counters.duplicatesSkipped ?? counters.existingRecognised ?? 0);
    const totalInSource = typeof counters.totalInSource === 'number' ? counters.totalInSource : null;
    const totalSelected = typeof counters.totalSelected === 'number' ? counters.totalSelected : null;
    const denominator = totalSelected || totalInSource || discovered || 0;
    const doneWork = Math.min(denominator || retrieved, retrieved + duplicatesSkipped);
    const progressPct =
      activeJob.status === 'completed'
        ? 100
        : denominator > 0
        ? Math.min(99, Math.round((doneWork / denominator) * 100))
        : discovered > 0
        ? 15
        : 5;

    let stageLabel = 'Queued on server...';
    if (activeJob.status === 'completed') {
      stageLabel = `Import Complete — ${newlyAdded} added${
        duplicatesSkipped > 0 ? `, ${duplicatesSkipped} duplicate(s) rejected` : ''
      }`;
    } else if (activeJob.status === 'paused') {
      stageLabel = `Paused (${doneWork}${denominator ? ` / ${denominator}` : ''} processed) — click Resume to continue`;
    } else if (activeJob.status === 'failed') {
      stageLabel = 'Stopped due to error — click Retry Failed to resume safely';
    } else if (cursor.phase === 'discover') {
      stageLabel = `Discovering videos from YouTube... (${discovered}${
        totalInSource ? ` of ${totalInSource}` : ''
      } discovered)`;
    } else {
      stageLabel = `Importing & classifying videos... (${doneWork}${
        denominator ? ` of ${denominator}` : ''
      } processed)`;
    }

    return {
      counters,
      cursor,
      discovered,
      retrieved,
      newlyAdded,
      duplicatesSkipped,
      totalInSource,
      totalSelected,
      denominator,
      progressPct,
      stageLabel,
      isActivelyRunning: activeJob.status === 'running' || activeJob.status === 'pending',
    };
  }, [activeJob]);

  return (
    <div className="space-y-8">
      {banner && (
        <div
          className={`p-4 rounded-2xl text-sm flex items-center justify-between gap-3 border ${
            banner.type === 'error'
              ? 'bg-[#A94438]/10 border-[#A94438]/20 text-[#A94438]'
              : 'bg-[#2D6A4F]/10 border-[#2D6A4F]/20 text-[#2D6A4F]'
          }`}
        >
          <div className="flex items-center gap-3">
            {banner.type === 'error' ? (
              <AlertTriangle className="h-5 w-5 shrink-0" />
            ) : (
              <CheckCircle2 className="h-5 w-5 shrink-0" />
            )}
            <span>{banner.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="p-1 rounded-lg hover:bg-black/5"
            aria-label="Dismiss message"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Step 1: Fetch Videos Card */}
      <div className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/15 p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-[#3D3830] text-[#FAF7F2]">
              <Video className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#3D3830]">Import YouTube Channels, Playlists & Videos</h3>
              <p className="text-xs text-[#5C5449]">
                For selective imports, click Fetch Videos. For large channels or playlists (500–5,000+ videos), paste URLs and use <strong className="text-[#3D3830]">Skip Preview &amp; Import All in Background</strong> (batched 50/call, duplicates auto-skipped).
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={(e) => void handleFetchVideos(e)} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#5C5449] mb-1.5">
              YouTube Channel URL / @handle, Playlist URL, or Video URL (one per line or comma-separated)
            </label>
            <textarea
              rows={2}
              value={inputUrls}
              onChange={(e) => setInputUrls(e.target.value)}
              placeholder={'https://www.youtube.com/@astrologylover\nhttps://www.youtube.com/playlist?list=PL...'}
              className="w-full rounded-2xl border border-[#3D3830]/15 bg-[#FAF7F2] p-4 text-xs text-[#3D3830] focus:outline-none focus:ring-2 focus:ring-[#B8965A]/40 font-mono"
            />
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#5C5449] mb-1.5">Default Tradition</label>
                <CustomSelect
                  value={defaultTradition}
                  onChange={setDefaultTradition}
                  options={[
                    { value: 'vedic', label: 'Vedic Sidereal' },
                    { value: 'western', label: 'Western Tropical' },
                    { value: 'shared', label: 'Shared / Foundational' },
                  ]}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5C5449] mb-1.5">Destination Mode</label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {[
                    {
                      value: 'auto' as const,
                      title: 'Auto-classify (Placements)',
                      desc: 'Classifier routes by chart topic',
                    },
                    {
                      value: 'placement' as const,
                      title: 'Specific Placement Folder',
                      desc: 'Pin directly to a placement',
                    },
                    {
                      value: 'cosmic' as const,
                      title: 'Cosmic Library',
                      desc: 'Root or curated collection',
                    },
                  ].map((opt) => {
                    const selected = destinationMode === opt.value;
                    return (
                      <label
                        key={opt.value}
                        className={`flex items-start gap-2 rounded-xl border px-3 py-2 cursor-pointer transition-colors ${
                          selected
                            ? 'bg-[#3D3830] text-[#FAF7F2] border-[#3D3830] shadow-xs'
                            : 'bg-[#FAF7F2] text-[#3D3830] border-[#3D3830]/15 hover:bg-[#F1ECE3]'
                        }`}
                      >
                        <input
                          type="radio"
                          name="knowledge-import-destination"
                          value={opt.value}
                          checked={selected}
                          onChange={() => handleChangeDestinationMode(opt.value)}
                          className="mt-0.5 accent-[#B8965A]"
                        />
                        <div className="min-w-0">
                          <div className="text-[11px] font-bold leading-tight">{opt.title}</div>
                          <div
                            className={`text-[10px] mt-0.5 leading-tight ${
                              selected ? 'text-[#FAF7F2]/75' : 'text-[#8B8275]'
                            }`}
                          >
                            {opt.desc}
                          </div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>

            {destinationMode !== 'auto' && (
              <div className="rounded-2xl bg-[#FAF7F2] border border-[#3D3830]/15 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-bold text-[#3D3830]">
                    {destinationMode === 'cosmic'
                      ? 'Choose Cosmic Library Folder'
                      : 'Choose Placement Folder'}
                  </label>
                  <span className="text-[11px] text-[#8B8275] tabular-nums">
                    Showing {filteredCreateLibraries.length} of {scopedCreateLibraries.length} folder
                    {scopedCreateLibraries.length === 1 ? '' : 's'}
                  </span>
                </div>

                <div className="relative">
                  <Search className="h-4 w-4 text-[#8B8275] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={libraryFilter}
                    onChange={(e) => setLibraryFilter(e.target.value)}
                    placeholder={
                      destinationMode === 'cosmic'
                        ? 'Search Cosmic Library folders by title, theme, or slug...'
                        : 'Search Placements by planet, sign, house, nakshatra, or slug...'
                    }
                    className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] pl-10 pr-9 py-2.5 text-xs text-[#3D3830] focus:outline-none focus:ring-2 focus:ring-[#B8965A]/40"
                  />
                  {libraryFilter && (
                    <button
                      type="button"
                      onClick={() => setLibraryFilter('')}
                      aria-label="Clear folder search"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8B8275] hover:text-[#3D3830]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <CustomSelect
                  value={defaultLibrarySlug}
                  onChange={setDefaultLibrarySlug}
                  placeholder={
                    destinationMode === 'cosmic'
                      ? 'Select Cosmic Library folder...'
                      : 'Select Placement folder...'
                  }
                  options={
                    filteredCreateLibraries.length > 0
                      ? filteredCreateLibraries.map(formatFolderOption)
                      : [
                          {
                            value: '',
                            label: 'No folders match your filter',
                            disabled: true,
                          },
                        ]
                  }
                />
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#5C5449] mb-1.5">Editorial Notes / Source Context</label>
            <input
              type="text"
              value={editorialNotes}
              onChange={(e) => setEditorialNotes(e.target.value)}
              placeholder="e.g. Master Parashari teachings on planet houses"
              className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-4 py-2.5 text-xs text-[#3D3830] focus:outline-none focus:ring-2 focus:ring-[#B8965A]/40"
            />
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              disabled={startingImport || fetchingPreview || !inputUrls.trim()}
              onClick={() => void handleDirectBackgroundImport()}
              className="px-4 py-2.5 rounded-xl bg-[#F1ECE3] hover:bg-[#EAE3D7] text-[#3D3830] font-semibold text-xs border border-[#3D3830]/15 transition-colors disabled:opacity-50"
            >
              Skip Preview & Import All in Background
            </button>

            <button
              type="submit"
              disabled={fetchingPreview || startingImport || !inputUrls.trim()}
              className="px-6 py-3 rounded-xl bg-[#4A453D] hover:bg-[#38342E] text-[#FAF7F2] font-semibold text-sm shadow-md transition-all flex items-center gap-2 disabled:opacity-50"
            >
              {fetchingPreview ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Fetching Videos...
                </>
              ) : (
                <>
                  <Search className="h-4 w-4" />
                  Fetch Videos
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Step 2: Meks-Style Fetch & Select Preview Panel */}
      {previewItems.length > 0 && (
        <div className="rounded-3xl bg-[#FDFBF7] border border-[#B8965A]/35 shadow-md overflow-hidden">
          <div className="p-6 border-b border-[#3D3830]/10 bg-[#F1ECE3]/60 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#B8965A]">
                  Step 2 — Review & Select Videos
                </div>
                <h3 className="text-lg font-bold text-[#3D3830] mt-0.5">
                  {previewSources.map((s) => s.title).join(', ')}
                </h3>
                <p className="text-xs text-[#5C5449] mt-0.5">
                  Fetched {previewStats.totalFetched} video(s)
                  {previewStats.totalInSource && previewStats.totalInSource > previewStats.totalFetched
                    ? ` of ${previewStats.totalInSource} total in source`
                    : ''}
                  . Duplicates already in your registry are automatically rejected.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPreviewItems([]);
                    setPreviewSources([]);
                    setSelectedVideoIds(new Set());
                  }}
                  className="px-3.5 py-2 rounded-xl bg-[#FDFBF7] border border-[#3D3830]/15 text-xs font-semibold text-[#5C5449] hover:text-[#3D3830]"
                >
                  Clear Preview
                </button>
                <button
                  type="button"
                  disabled={startingImport || previewStats.selectedCount === 0}
                  onClick={() => void handleImportSelected()}
                  className="px-5 py-2.5 rounded-xl bg-[#2D6A4F] hover:bg-[#23533D] text-white font-bold text-xs shadow-md transition-all flex items-center gap-2 disabled:opacity-50"
                >
                  {startingImport ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Plus className="h-4 w-4" />
                  )}
                  Import Selected ({previewStats.selectedCount})
                </button>
              </div>
            </div>

            {previewInvalidInputs.length > 0 && (
              <div className="p-3 rounded-xl bg-[#A94438]/10 border border-[#A94438]/20 text-xs text-[#A94438]">
                Ignored invalid inputs: {previewInvalidInputs.map((i) => `${i.rawInput} (${i.error})`).join('; ')}
              </div>
            )}

            {/* Preview Summary Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <div className="rounded-2xl bg-[#FDFBF7] border border-[#3D3830]/10 p-3">
                <div className="text-[10px] font-bold uppercase text-[#8B8275]">Fetched / Total</div>
                <div className="text-base font-bold text-[#3D3830] mt-0.5">
                  {previewStats.totalFetched}
                  {previewStats.totalInSource ? ` / ${previewStats.totalInSource}` : ''}
                </div>
              </div>
              <div className="rounded-2xl bg-[#FDFBF7] border border-[#2D6A4F]/20 p-3">
                <div className="text-[10px] font-bold uppercase text-[#2D6A4F]">New Available</div>
                <div className="text-base font-bold text-[#2D6A4F] mt-0.5">{previewStats.newCount}</div>
              </div>
              <div className="rounded-2xl bg-[#FDFBF7] border border-[#B8965A]/30 p-3">
                <div className="text-[10px] font-bold uppercase text-[#8B6B2E]">Duplicates Rejected</div>
                <div className="text-base font-bold text-[#8B6B2E] mt-0.5">{previewStats.duplicates}</div>
              </div>
              <div className="rounded-2xl bg-[#FDFBF7] border border-[#3D3830]/10 p-3">
                <div className="text-[10px] font-bold uppercase text-[#8B8275]">Shorts Detected</div>
                <div className="text-base font-bold text-[#5C5449] mt-0.5">{previewStats.shorts}</div>
              </div>
              <div className="rounded-2xl bg-[#3D3830] text-[#FAF7F2] p-3">
                <div className="text-[10px] font-bold uppercase text-[#B8965A]">Selected to Import</div>
                <div className="text-base font-bold mt-0.5">{previewStats.selectedCount}</div>
              </div>
            </div>

            {/* Filter & Bulk Selection Controls */}
            <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-1.5">
                {(['all', 'new', 'duplicates', 'shorts'] as const).map((tab) => {
                  const label =
                    tab === 'all'
                      ? `All (${previewStats.totalFetched})`
                      : tab === 'new'
                      ? `New (${previewStats.newCount})`
                      : tab === 'duplicates'
                      ? `Duplicates (${previewStats.duplicates})`
                      : `Shorts (${previewStats.shorts})`;
                  return (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setPreviewFilterTab(tab)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                        previewFilterTab === tab
                          ? 'bg-[#3D3830] text-[#FAF7F2]'
                          : 'bg-[#FDFBF7] text-[#5C5449] border border-[#3D3830]/10 hover:bg-[#EAE3D7]'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="h-3.5 w-3.5 text-[#8B8275] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={previewSearch}
                    onChange={(e) => setPreviewSearch(e.target.value)}
                    placeholder="Filter fetched videos..."
                    className="pl-8 pr-3 py-1.5 rounded-xl bg-[#FDFBF7] border border-[#3D3830]/15 text-xs text-[#3D3830] focus:outline-none w-48"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => selectAllNew(false)}
                  className="px-3 py-1.5 rounded-xl bg-[#FDFBF7] border border-[#3D3830]/15 text-xs font-semibold text-[#3D3830] hover:bg-[#EAE3D7]"
                >
                  Select All New
                </button>
                {previewStats.shorts > 0 && (
                  <button
                    type="button"
                    onClick={() => selectAllNew(true)}
                    className="px-3 py-1.5 rounded-xl bg-[#FDFBF7] border border-[#3D3830]/15 text-xs font-semibold text-[#5C5449] hover:bg-[#EAE3D7]"
                  >
                    + Include Shorts
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedVideoIds(new Set())}
                  className="px-3 py-1.5 rounded-xl bg-[#FDFBF7] border border-[#3D3830]/15 text-xs font-semibold text-[#5C5449] hover:bg-[#EAE3D7]"
                >
                  Deselect All
                </button>
              </div>
            </div>
          </div>

          {/* Preview Videos Table */}
          <div className="max-h-[460px] overflow-y-auto overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 z-10 bg-[#FAF7F2] border-b border-[#3D3830]/10 text-[11px] font-bold text-[#8B8275] uppercase tracking-wider">
                <tr>
                  <th className="py-3 pl-6 pr-2 w-10">
                    <button
                      type="button"
                      onClick={() =>
                        previewStats.selectedCount === previewStats.newCount
                          ? setSelectedVideoIds(new Set())
                          : selectAllNew(false)
                      }
                      className="text-[#3D3830] hover:opacity-75"
                      title="Toggle all selectable videos"
                    >
                      {previewStats.selectedCount > 0 && previewStats.selectedCount >= previewStats.newCount ? (
                        <CheckSquare className="h-4 w-4" />
                      ) : (
                        <Square className="h-4 w-4" />
                      )}
                    </button>
                  </th>
                  <th className="py-3 px-3 w-32">Preview</th>
                  <th className="py-3 px-4">Video Title & Channel</th>
                  <th className="py-3 px-4 w-32">Duration</th>
                  <th className="py-3 pr-6 pl-4 w-52">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#3D3830]/10 text-xs text-[#3D3830]">
                {filteredPreviewItems.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-[#8B8275]">
                      No fetched videos match this filter.
                    </td>
                  </tr>
                ) : (
                  filteredPreviewItems.map((item) => {
                    const checked = selectedVideoIds.has(item.videoId) && !item.alreadyImported;
                    const dur = formatDurationShort(item.durationSec);
                    return (
                      <tr
                        key={item.videoId}
                        onClick={() => toggleVideoSelection(item)}
                        className={`transition-colors ${
                          item.alreadyImported
                            ? 'bg-[#F1ECE3]/40 opacity-75 cursor-not-allowed'
                            : checked
                            ? 'bg-[#2D6A4F]/5 hover:bg-[#2D6A4F]/10 cursor-pointer'
                            : 'hover:bg-[#FAF7F2] cursor-pointer'
                        }`}
                      >
                        <td className="py-3 pl-6 pr-2" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            disabled={item.alreadyImported || item.unavailable}
                            checked={checked}
                            onChange={() => toggleVideoSelection(item)}
                            className="h-4 w-4 rounded border-[#3D3830]/30 text-[#2D6A4F] disabled:opacity-40"
                          />
                        </td>
                        <td className="py-3 px-3">
                          <div className="relative w-28 h-16 rounded-xl overflow-hidden bg-[#3D3830]/10 border border-[#3D3830]/10">
                            <img
                              src={item.thumbnailUrl}
                              alt={item.title}
                              className="w-full h-full object-cover"
                            />
                            {dur && (
                              <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-[#25221E]/85 text-[#FAF7F2] text-[10px] font-mono">
                                {dur}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4 min-w-[240px]">
                          <div className="flex items-start gap-2">
                            <a
                              href={`https://www.youtube.com/watch?v=${item.videoId}`}
                              target="_blank"
                              rel="noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="font-semibold text-[#3D3830] hover:underline line-clamp-2 flex-1"
                            >
                              {item.title}
                            </a>
                            <ExternalLink className="h-3.5 w-3.5 text-[#8B8275] shrink-0 mt-0.5" />
                          </div>
                          <div className="text-[11px] text-[#8B8275] mt-1 flex flex-wrap items-center gap-2">
                            <span>{item.channelTitle || item.sourceTitle}</span>
                            {item.publishedAt && (
                              <span>• {new Date(item.publishedAt).toLocaleDateString()}</span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4 font-mono text-[11px] text-[#5C5449]">
                          {dur ? (
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3 w-3 text-[#8B8275]" /> {dur}
                            </span>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td className="py-3 pr-6 pl-4">
                          {item.alreadyImported ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#B8965A]/15 text-[#8B6B2E] text-[11px] font-bold">
                              Duplicate • Already Imported
                            </span>
                          ) : item.unavailable ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#A94438]/10 text-[#A94438] text-[11px] font-bold">
                              Unavailable / Private
                            </span>
                          ) : item.isShort ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#8B8275]/15 text-[#5C5449] text-[11px] font-bold">
                              Short (&lt;60s)
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#2D6A4F]/10 text-[#2D6A4F] text-[11px] font-bold">
                              <ShieldCheck className="h-3.5 w-3.5" /> Ready to Import
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {previewStats.hasMorePages && (
            <div className="px-6 py-4 border-t border-[#3D3830]/10 bg-[#FAF7F2] flex items-center justify-between gap-4">
              <div className="text-xs text-[#5C5449]">
                More videos exist in this channel/playlist.
              </div>
              <button
                type="button"
                disabled={loadingMorePreview}
                onClick={() => void handleLoadMorePreview()}
                className="px-4 py-2 rounded-xl bg-[#F1ECE3] hover:bg-[#EAE3D7] text-[#3D3830] text-xs font-bold border border-[#3D3830]/15 flex items-center gap-2 disabled:opacity-50"
              >
                {loadingMorePreview && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {loadingMorePreview ? 'Loading Next Batch...' : 'Load Next 250 Videos'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Live Background Runner Panel (Warm Obsidian) */}
      {activeJob && jobTelemetry && (
        <div className="rounded-3xl bg-[#25221E] text-[#F4EFE6] border border-white/10 p-6 shadow-xl space-y-5">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-4 border-b border-white/10">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] uppercase tracking-wider text-[#B8965A] font-bold">
                  Server Background Runner
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/10 text-[10px] text-[#F4EFE6]/80">
                  <Server className="h-3 w-3 text-[#B8965A]" />
                  Safe to close browser or switch tabs
                </span>
              </div>

              <div className="flex items-center gap-2.5 pt-0.5">
                {jobTelemetry.isActivelyRunning && (
                  <Loader2 className="h-4 w-4 text-[#B8965A] animate-spin shrink-0" />
                )}
                <h4 className="text-base font-bold text-[#F4EFE6]">{jobTelemetry.stageLabel}</h4>
              </div>

              <div className="text-[11px] text-white/60 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span className="font-semibold text-[#F4EFE6]/85">
                  {resolveJobSourceLabel(activeJob)}
                </span>
                <span>•</span>
                <span className="font-mono">
                  Status:{' '}
                  <span className="uppercase font-semibold text-[#B8965A]">
                    {activeJob.status === 'running' && !isJobActivelyRunning(activeJob)
                      ? 'STOPPED'
                      : activeJob.status}
                  </span>
                </span>
                {activeJob.updated_at && (
                  <>
                    <span>•</span>
                    <span>Updated {formatRunDateTime(activeJob.updated_at)}</span>
                  </>
                )}
                {jobTelemetry.isActivelyRunning && !activeJob.isWorkerActive && (
                  <span className="text-[#E5989B]">(Worker idle — click Resume to continue)</span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {activeJob.status === 'completed' && onNavigateTab && (
                <>
                  <button
                    type="button"
                    onClick={() => onNavigateTab('review')}
                    className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-[#F4EFE6] font-semibold text-xs transition-colors"
                  >
                    Open Review Queue ({jobTelemetry.counters.needsReview || 0})
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigateTab('registry')}
                    className="px-3.5 py-2 rounded-xl bg-[#2D6A4F] hover:bg-[#23533D] text-white font-semibold text-xs transition-colors"
                  >
                    Open Videos
                  </button>
                </>
              )}

              {(activeJob.status === 'running' || activeJob.status === 'pending') && (
                <>
                  {!activeJob.isWorkerActive && (
                    <button
                      type="button"
                      onClick={() => void handleResumeJob(activeJob.id)}
                      className="px-4 py-2 rounded-xl bg-[#2D6A4F] hover:bg-[#23533D] text-white font-semibold text-xs transition-colors flex items-center gap-1.5"
                    >
                      <Play className="h-3.5 w-3.5" /> Resume Job
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void handlePauseJob(activeJob.id)}
                    className="px-4 py-2 rounded-xl bg-[#A94438]/20 border border-[#A94438]/40 hover:bg-[#A94438]/30 text-white font-semibold text-xs transition-colors flex items-center gap-1.5"
                  >
                    <Pause className="h-3.5 w-3.5" /> Pause Job
                  </button>
                </>
              )}

              {activeJob.status === 'paused' && (
                <button
                  type="button"
                  onClick={() => void handleResumeJob(activeJob.id)}
                  className="px-4 py-2 rounded-xl bg-[#2D6A4F] hover:bg-[#23533D] text-white font-semibold text-xs transition-colors flex items-center gap-1.5"
                >
                  <Play className="h-3.5 w-3.5" /> Resume Job
                </button>
              )}

              {activeJob.status === 'failed' && (
                <button
                  type="button"
                  onClick={() => void handleRetryJob(activeJob.id)}
                  className="px-4 py-2 rounded-xl bg-[#B8965A] hover:bg-[#A6834E] text-[#1F2229] font-semibold text-xs transition-colors flex items-center gap-1.5"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Retry Failed
                </button>
              )}
            </div>
          </div>

          {/* Live Progress Bar */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] text-white/65">
              <span>Overall Progress</span>
              <span className="font-mono font-bold text-[#F4EFE6]">{jobTelemetry.progressPct}%</span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-white/10 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  activeJob.status === 'completed'
                    ? 'bg-[#2D6A4F]'
                    : activeJob.status === 'failed'
                    ? 'bg-[#A94438]'
                    : 'bg-[#B8965A]'
                }`}
                style={{ width: `${jobTelemetry.progressPct}%` }}
              />
            </div>
          </div>

          {/* Clean Readable Counters Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3 text-center">
            <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
              <div className="text-[10px] uppercase tracking-wide text-white/55">Discovered</div>
              <div className="text-base font-bold text-[#F4EFE6] font-mono mt-0.5">
                {jobTelemetry.discovered}
                {jobTelemetry.totalInSource ? ` / ${jobTelemetry.totalInSource}` : ''}
              </div>
            </div>
            <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
              <div className="text-[10px] uppercase tracking-wide text-white/55">Imported (New)</div>
              <div className="text-base font-bold text-[#95D5B2] font-mono mt-0.5">
                {jobTelemetry.newlyAdded}
              </div>
            </div>
            <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
              <div className="text-[10px] uppercase tracking-wide text-white/55">Classified</div>
              <div className="text-base font-bold text-[#F4EFE6] font-mono mt-0.5">
                {jobTelemetry.counters.classified || 0}
              </div>
            </div>
            <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
              <div className="text-[10px] uppercase tracking-wide text-white/55">Needs Review</div>
              <div className="text-base font-bold text-[#F4EFE6] font-mono mt-0.5">
                {jobTelemetry.counters.needsReview || 0}
              </div>
            </div>
            <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
              <div className="text-[10px] uppercase tracking-wide text-[#B8965A]">Duplicates Rejected</div>
              <div className="text-base font-bold text-[#B8965A] font-mono mt-0.5">
                {jobTelemetry.duplicatesSkipped}
              </div>
            </div>
            <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
              <div className="text-[10px] uppercase tracking-wide text-white/55">Shorts Excluded</div>
              <div className="text-base font-bold text-[#F4EFE6] font-mono mt-0.5">
                {jobTelemetry.counters.excludedShortsOrHoroscopes || 0}
              </div>
            </div>
            <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
              <div className="text-[10px] uppercase tracking-wide text-white/55">Unavailable</div>
              <div className="text-base font-bold text-[#F4EFE6] font-mono mt-0.5">
                {jobTelemetry.counters.unavailable || 0}
              </div>
            </div>
            <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
              <div className="text-[10px] uppercase tracking-wide text-white/55">Errors</div>
              <div className="text-base font-bold text-[#F4EFE6] font-mono mt-0.5">
                {jobTelemetry.counters.errors || 0}
              </div>
            </div>
          </div>

          {activeJob.last_error_message && (
            <div className="p-3 rounded-xl bg-[#A94438]/20 border border-[#A94438]/40 text-xs text-white/90">
              <strong>Error ({activeJob.last_error_code}):</strong> {activeJob.last_error_message}
            </div>
          )}

          {/* Quick Job Switcher for Recent Jobs */}
          {jobs.length > 1 && (
            <div className="pt-3 border-t border-white/10 flex flex-wrap items-center gap-2 text-[11px]">
              <span className="text-white/50 font-semibold mr-1">Recent Jobs:</span>
              {jobs.slice(0, 6).map((j) => {
                const live = isJobActivelyRunning(j);
                const statusLabel =
                  j.status === 'completed'
                    ? 'Completed'
                    : j.status === 'paused'
                    ? 'Paused'
                    : j.status === 'failed'
                    ? 'Failed'
                    : live
                    ? 'Running'
                    : 'Stopped';
                const sourceName = resolveJobSourceLabel(j);
                const shortName =
                  sourceName.length > 22 ? `${sourceName.slice(0, 20)}…` : sourceName;
                return (
                  <button
                    key={j.id}
                    type="button"
                    onClick={() => setActiveJobId(j.id)}
                    className={`px-2.5 py-1 rounded-lg border transition-colors cursor-pointer ${
                      j.id === activeJob.id
                        ? 'bg-[#B8965A] text-[#1F2229] border-[#B8965A] font-bold'
                        : 'bg-white/5 text-white/75 border-white/10 hover:bg-white/10'
                    }`}
                  >
                    {statusLabel} · {shortName} · {j.counters_json?.newlyAdded || 0} new
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Trusted Sources Table */}
      <div className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/15 overflow-hidden shadow-sm">
        <div className="px-6 py-4 border-b border-[#3D3830]/10 bg-[#F1ECE3]/70 flex items-center justify-between">
          <h3 className="text-base font-bold text-[#3D3830]">Trusted Channels & Playlists ({sources.length})</h3>
          <button
            type="button"
            onClick={() => void loadData()}
            className="p-2 rounded-xl hover:bg-[#3D3830]/10 text-[#5C5449] transition-colors"
            title="Refresh Sources"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#3D3830]/10 bg-[#FAF7F2] text-[11px] font-bold text-[#8B8275] uppercase tracking-wider">
                <th className="py-3 px-6">Channel / Playlist</th>
                <th className="py-3 px-4">Tradition &amp; Library</th>
                <th className="py-3 px-4">Videos Imported</th>
                <th className="py-3 px-4">Last Ran</th>
                <th className="py-3 px-4">Import Status</th>
                <th className="py-3 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#3D3830]/10 text-xs text-[#3D3830]">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-[#8B8275]">
                    Loading trusted sources...
                  </td>
                </tr>
              ) : sources.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-[#8B8275]">
                    No trusted sources imported yet. Paste a channel or playlist URL above and click Fetch Videos.
                  </td>
                </tr>
              ) : (
                sources.map((s) => {
                  // Merge with freshest polled job state from `jobs` if available
                  const liveJob =
                    jobs.find(
                      (j) =>
                        j.source_id === s.id ||
                        (Array.isArray(j.cursor_json?.sourceIds) &&
                          j.cursor_json.sourceIds.includes(s.id))
                    ) ||
                    s.latest_job ||
                    null;

                  const jobCounters = liveJob?.counters_json || {};
                  const jobLiveRunning = isJobActivelyRunning(liveJob);
                  const jobInterrupted =
                    liveJob &&
                    (liveJob.status === 'running' || liveJob.status === 'pending') &&
                    !jobLiveRunning;
                  const importedCount = Number(s.imported_video_count ?? 0);
                  const lastRanIso = liveJob?.updated_at || s.last_imported_at || null;
                  const addedInLastRun = Number(jobCounters.newlyAdded || 0);
                  const processedInLastRun =
                    Number(jobCounters.retrieved || 0) +
                    Number(jobCounters.duplicatesSkipped ?? jobCounters.existingRecognised ?? 0);
                  const totalExpected =
                    Number(jobCounters.totalSelected || jobCounters.totalInSource || jobCounters.discovered || 0);

                  return (
                    <tr key={s.id} className="hover:bg-[#F5EFE6]/50 transition-colors">
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-[#3D3830]">{s.title || s.youtube_source_id}</span>
                          {!s.is_enabled && (
                            <span className="text-[10px] font-semibold text-[#8B8275] bg-[#EAE3D7] px-2 py-0.5 rounded-md">
                              Auto-Sync Off
                            </span>
                          )}
                        </div>
                        <a
                          href={s.normalized_url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[11px] text-[#8B8275] hover:underline truncate block max-w-xs"
                        >
                          {s.normalized_url}
                        </a>
                      </td>

                      <td className="py-4 px-4">
                        <div className="font-semibold uppercase text-[11px] text-[#3D3830]">
                          {s.default_tradition}
                        </div>
                        <div className="text-[11px] text-[#8B8275] truncate max-w-[200px]">
                          {s.default_library_slug === 'cosmic-library-root'
                            ? 'Cosmic Library (Root)'
                            : libraryBySlug.get(String(s.default_library_slug || ''))?.title ||
                              s.default_library_slug ||
                              'Auto-classify'}
                        </div>
                      </td>

                      <td className="py-4 px-4 tabular-nums">
                        <div className="font-bold text-[#3D3830]">
                          {importedCount.toLocaleString()} {importedCount === 1 ? 'video' : 'videos'}
                        </div>
                        {jobLiveRunning && totalExpected > 0 ? (
                          <div className="text-[11px] text-[#8B6B2E] font-medium">
                            {processedInLastRun} / {totalExpected} processed
                          </div>
                        ) : liveJob?.status === 'completed' ? (
                          <div className="text-[11px] text-[#5C5449]">
                            {addedInLastRun > 0 ? `+${addedInLastRun} added last run` : 'No new videos last run'}
                          </div>
                        ) : null}
                      </td>

                      <td className="py-4 px-4 text-[#5C5449] tabular-nums whitespace-nowrap">
                        {formatRunDateTime(lastRanIso)}
                      </td>

                      <td className="py-4 px-4">
                        {jobLiveRunning ? (
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#8B6B2E]">
                            <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />
                            Importing...
                          </span>
                        ) : jobInterrupted || liveJob?.status === 'paused' ? (
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#8B6B2E]">
                            <Pause className="h-3 w-3 shrink-0" />
                            {jobInterrupted ? 'Stopped / Interrupted' : 'Paused'}
                          </span>
                        ) : liveJob?.status === 'failed' ? (
                          <span
                            className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#A94438]"
                            title={liveJob.last_error_message || undefined}
                          >
                            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                            Stopped (Error)
                          </span>
                        ) : liveJob?.status === 'completed' || s.last_imported_at ? (
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#2D6A4F]">
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                            Completed
                          </span>
                        ) : (
                          <span className="text-[11px] font-medium text-[#8B8275]">Not Run Yet</span>
                        )}
                      </td>

                      <td className="py-4 px-6 text-right">
                        {confirmDeleteId === s.id ? (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => void handleDeleteSource(s.id)}
                              className="px-2.5 py-1 rounded-lg bg-[#A94438] text-white text-[11px] font-semibold cursor-pointer"
                            >
                              Confirm Disable
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2.5 py-1 rounded-lg bg-[#F1ECE3] text-[#3D3830] text-[11px] font-semibold cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center justify-end gap-1.5">
                            {jobLiveRunning && liveJob ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => setActiveJobId(liveJob.id)}
                                  className="px-2.5 py-1.5 rounded-xl bg-[#25221E] text-[#FAF7F2] font-semibold text-[11px] transition-colors cursor-pointer"
                                  title="Show live progress in background runner"
                                >
                                  View Progress
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handlePauseJob(liveJob.id)}
                                  className="px-2.5 py-1.5 rounded-xl bg-[#A94438]/12 hover:bg-[#A94438]/20 text-[#A94438] font-semibold text-[11px] inline-flex items-center gap-1 transition-colors cursor-pointer"
                                  title="Pause active import"
                                >
                                  <Pause className="h-3 w-3" />
                                  Pause
                                </button>
                              </>
                            ) : (jobInterrupted || liveJob?.status === 'paused') && liveJob ? (
                              <button
                                type="button"
                                onClick={() => void handleResumeJob(liveJob.id)}
                                className="px-2.5 py-1.5 rounded-xl bg-[#2D6A4F] hover:bg-[#23533D] text-white font-semibold text-[11px] inline-flex items-center gap-1 transition-colors cursor-pointer"
                                title="Resume paused import from last checkpoint"
                              >
                                <Play className="h-3 w-3" />
                                Resume
                              </button>
                            ) : liveJob?.status === 'failed' && liveJob ? (
                              <button
                                type="button"
                                onClick={() => void handleRetryJob(liveJob.id)}
                                className="px-2.5 py-1.5 rounded-xl bg-[#B8965A]/20 hover:bg-[#B8965A]/30 text-[#3D3830] font-semibold text-[11px] inline-flex items-center gap-1 transition-colors cursor-pointer"
                                title="Retry failed import"
                              >
                                <RotateCcw className="h-3 w-3" />
                                Retry
                              </button>
                            ) : null}

                            {!jobLiveRunning && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setInputUrls(s.normalized_url);
                                    void handleFetchVideos(undefined, s.normalized_url);
                                  }}
                                  className="px-2.5 py-1.5 rounded-xl bg-[#4A453D] hover:bg-[#38342E] text-[#FAF7F2] font-semibold text-[11px] transition-colors cursor-pointer"
                                  title="Fetch Videos & Pick Missing Ones"
                                >
                                  Fetch Videos
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleReimportSource(s)}
                                  className="px-2.5 py-1.5 rounded-xl bg-[#F1ECE3] hover:bg-[#EAE3D7] text-[#3D3830] font-semibold text-[11px] transition-colors cursor-pointer"
                                  title="Auto-Import Only New Videos in Background"
                                >
                                  Sync New
                                </button>
                              </>
                            )}

                            <button
                              type="button"
                              onClick={() => {
                                const slug = String(s.default_library_slug || '');
                                const matched = libraryBySlug.get(slug);
                                const mode: 'auto' | 'placement' | 'cosmic' = !slug
                                  ? 'auto'
                                  : slug === 'cosmic-library-root' || matched?.collection_scope === 'astrology'
                                  ? 'cosmic'
                                  : 'placement';
                                setEditDestinationMode(mode);
                                setEditingSource({ ...s });
                                setEditLibraryFilter('');
                              }}
                              className="p-2 rounded-xl hover:bg-[#3D3830]/10 text-[#5C5449] transition-colors cursor-pointer"
                              title="Edit Source Settings"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleRefreshSourceMetadata(s.id)}
                              className="p-2 rounded-xl hover:bg-[#3D3830]/10 text-[#5C5449] transition-colors cursor-pointer"
                              title="Refresh Metadata"
                            >
                              <RefreshCw className="h-4 w-4" />
                            </button>
                            {!s.is_enabled && (
                              <button
                                type="button"
                                onClick={() => void handleToggleSource(s.id, s.is_enabled)}
                                className="px-2 py-1 rounded-lg bg-[#2D6A4F]/10 hover:bg-[#2D6A4F]/20 text-[#2D6A4F] text-[11px] font-semibold cursor-pointer"
                                title="Re-enable Auto-Sync"
                              >
                                Enable
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(s.id)}
                              className="p-2 rounded-xl hover:bg-[#A94438]/10 text-[#A94438] transition-colors cursor-pointer"
                              title="Disable Source"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Source Modal */}
      {editingSource && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#3D3830]/40 backdrop-blur-sm p-4">
          <form
            onSubmit={handleSaveSourceEdit}
            className="w-full max-w-lg rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/15 shadow-2xl overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-[#3D3830]/10 bg-[#F1ECE3]/70 flex items-center justify-between">
              <h4 className="text-sm font-bold text-[#3D3830] truncate">
                Edit Source: {editingSource.title || editingSource.youtube_source_id}
              </h4>
              <button
                type="button"
                onClick={() => setEditingSource(null)}
                className="p-1.5 rounded-xl hover:bg-[#3D3830]/10 text-[#5C5449]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#5C5449] mb-1">Default Tradition</label>
                <CustomSelect
                  value={editingSource.default_tradition || 'vedic'}
                  onChange={(v) => setEditingSource({ ...editingSource, default_tradition: v })}
                  options={[
                    { value: 'vedic', label: 'Vedic Sidereal' },
                    { value: 'western', label: 'Western Tropical' },
                    { value: 'shared', label: 'Shared / Foundational' },
                  ]}
                />
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-[#5C5449] mb-1.5">
                    Default Destination
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { value: 'auto' as const, label: 'Auto-classify' },
                      { value: 'placement' as const, label: 'Placement' },
                      { value: 'cosmic' as const, label: 'Cosmic Library' },
                    ].map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => {
                          setEditDestinationMode(opt.value);
                          setEditLibraryFilter('');
                          if (opt.value === 'auto') {
                            setEditingSource({ ...editingSource, default_library_slug: '' });
                          } else if (opt.value === 'cosmic') {
                            const isCosmic = cosmicLibraries.some(
                              (l) => l.slug === editingSource.default_library_slug
                            );
                            if (!isCosmic) {
                              setEditingSource({
                                ...editingSource,
                                default_library_slug:
                                  cosmicLibraries.find((l) => l.slug === 'cosmic-library-root')?.slug ||
                                  cosmicLibraries[0]?.slug ||
                                  'cosmic-library-root',
                              });
                            }
                          } else {
                            const isPlacement = placementLibraries.some(
                              (l) => l.slug === editingSource.default_library_slug
                            );
                            if (!isPlacement) {
                              setEditingSource({
                                ...editingSource,
                                default_library_slug: placementLibraries[0]?.slug || '',
                              });
                            }
                          }
                        }}
                        className={`px-3 py-2 rounded-xl text-[11px] font-bold border transition-colors cursor-pointer ${
                          editDestinationMode === opt.value
                            ? 'bg-[#3D3830] text-[#FAF7F2] border-[#3D3830]'
                            : 'bg-[#FAF7F2] text-[#5C5449] border-[#3D3830]/15 hover:bg-[#F1ECE3]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {editDestinationMode !== 'auto' && (
                  <div className="space-y-2 rounded-2xl bg-[#FAF7F2] border border-[#3D3830]/12 p-3">
                    <div className="relative">
                      <Search className="h-3.5 w-3.5 text-[#8B8275] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={editLibraryFilter}
                        onChange={(e) => setEditLibraryFilter(e.target.value)}
                        placeholder="Search folders by title, theme, or slug..."
                        className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] pl-8 pr-3 py-2 text-xs text-[#3D3830] focus:outline-none"
                      />
                    </div>
                    <CustomSelect
                      value={editingSource.default_library_slug || ''}
                      onChange={(v) => setEditingSource({ ...editingSource, default_library_slug: v })}
                      options={
                        filteredEditLibraries.length > 0
                          ? filteredEditLibraries.map(formatFolderOption)
                          : [{ value: '', label: 'No folders match your filter', disabled: true }]
                      }
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#5C5449] mb-1">Editorial Notes</label>
                <textarea
                  rows={3}
                  value={editingSource.editorial_notes || ''}
                  onChange={(e) => setEditingSource({ ...editingSource, editorial_notes: e.target.value })}
                  className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] p-3 text-xs text-[#3D3830]"
                />
              </div>

              <div className="flex items-center justify-between rounded-2xl bg-[#FAF7F2] border border-[#3D3830]/12 px-4 py-3">
                <div>
                  <div className="text-xs font-semibold text-[#3D3830]">Trusted Auto-Sync</div>
                  <div className="text-[11px] text-[#5C5449]">
                    Allow scheduled or one-click background syncs for this channel/playlist.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setEditingSource({
                      ...editingSource,
                      is_enabled: editingSource.is_enabled === false,
                    })
                  }
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                    editingSource.is_enabled !== false
                      ? 'bg-[#2D6A4F] text-white'
                      : 'bg-[#EAE3D7] text-[#5C5449]'
                  }`}
                >
                  {editingSource.is_enabled !== false ? 'Enabled' : 'Disabled'}
                </button>
              </div>
            </div>
            <div className="px-6 py-4 border-t border-[#3D3830]/10 bg-[#FAF7F2] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingSource(null)}
                className="px-4 py-2 rounded-xl bg-[#F1ECE3] text-[#3D3830] text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingSource}
                className="px-5 py-2 rounded-xl bg-[#4A453D] hover:bg-[#38342E] text-[#FAF7F2] text-xs font-semibold disabled:opacity-50"
              >
                {savingSource ? 'Saving...' : 'Save Source Settings'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
export default KnowledgeSourcesAndImports;
