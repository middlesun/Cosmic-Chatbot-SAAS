import React, { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import {
  Search,
  CheckCircle2,
  AlertTriangle,
  Lock,
  Play,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  Bookmark,
  X,
  Plus,
  Trash2,
  Sparkles,
  Clock,
} from 'lucide-react';
import CustomSelect from '../../app/CustomSelect';

interface KnowledgeReviewAndVideosProps {
  getAccessToken: () => Promise<string | null>;
  defaultMode?: 'review' | 'registry';
}

const PLANET_OPTIONS = [
  { value: '', label: 'All Planets' },
  ...['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu', 'Uranus', 'Neptune', 'Pluto'].map(
    (p) => ({ value: p.toLowerCase(), label: p })
  ),
];

const HOUSE_OPTIONS = [
  { value: '', label: 'All Houses' },
  ...Array.from({ length: 12 }, (_, idx) => ({
    value: String(idx + 1),
    label: `${idx + 1}${idx === 0 ? 'st' : idx === 1 ? 'nd' : idx === 2 ? 'rd' : 'th'} House`,
  })),
];

const SIGN_OPTIONS = [
  { value: '', label: 'All Signs' },
  ...[
    'Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo',
    'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces',
  ].map((s) => ({ value: s.toLowerCase(), label: s })),
];

const LIFE_AREA_OPTIONS = [
  { value: '', label: 'All Life Areas' },
  { value: 'career', label: 'Career & Calling' },
  { value: 'relationships', label: 'Relationships & Love' },
  { value: 'marriage', label: 'Marriage & Partnership' },
  { value: 'finances', label: 'Wealth & Finances' },
  { value: 'health', label: 'Health & Vitality' },
  { value: 'education', label: 'Education & Mind' },
  { value: 'spirituality', label: 'Spirituality & Moksha' },
  { value: 'family', label: 'Family & Lineage' },
  { value: 'home', label: 'Home & Property' },
  { value: 'timing', label: 'Timing & Transits' },
  { value: 'remedies', label: 'Remedies & Practice' },
  { value: 'foundations', label: 'Chart Foundations' },
];

const NAKSHATRA_LIST = [
  'Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra', 'Punarvasu', 'Pushya', 'Ashlesha',
  'Magha', 'Purva Phalguni', 'Uttara Phalguni', 'Hasta', 'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha',
  'Mula', 'Purva Ashadha', 'Uttara Ashadha', 'Shravana', 'Dhanishta', 'Shatabhisha', 'Purva Bhadrapada', 'Uttara Bhadrapada', 'Revati',
];

function formatDuration(sec?: number | null): string {
  if (!sec || sec <= 0) return '';
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  if (m >= 60) {
    const h = Math.floor(m / 60);
    const remM = m % 60;
    return `${h}h ${remM}m`;
  }
  return `${m}m ${String(s).padStart(2, '0')}s`;
}

export const KnowledgeReviewAndVideos: React.FC<KnowledgeReviewAndVideosProps> = ({
  getAccessToken,
  defaultMode = 'review',
}) => {
  const [mode, setMode] = useState<'review' | 'registry'>(defaultMode);
  const [videos, setVideos] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState<number>(25);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [pubStatusFilter, setPubStatusFilter] = useState(defaultMode === 'review' ? 'needs_review' : '');
  const [classificationFilter, setClassificationFilter] = useState('');
  const [traditionFilter, setTraditionFilter] = useState('');
  const [lifeAreaFilter, setLifeAreaFilter] = useState('');
  const [availabilityFilter, setAvailabilityFilter] = useState('');
  const [teachingScopeFilter, setTeachingScopeFilter] = useState('');
  const [planetFilter, setPlanetFilter] = useState('');
  const [houseFilter, setHouseFilter] = useState('');
  const [signFilter, setSignFilter] = useState('');
  const [nakshatraFilter, setNakshatraFilter] = useState('');
  const [isShortFilter, setIsShortFilter] = useState('false');
  const [contentChannelFilter, setContentChannelFilter] = useState('');
  const [showMoreFilters, setShowMoreFilters] = useState(false);

  const [sources, setSources] = useState<any[]>([]);
  const [libraries, setLibraries] = useState<any[]>([]);
  const [selectedSourceId, setSelectedSourceId] = useState('');
  const [selectedLibraryId, setSelectedLibraryId] = useState('');
  const [filterLibSearch, setFilterLibSearch] = useState('');

  // Selection for bulk actions
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkActionType, setBulkActionType] = useState('');
  const [bulkLibrarySlug, setBulkLibrarySlug] = useState('');
  const [bulkLibSearch, setBulkLibSearch] = useState('');
  const [bulkLibScopeFilter, setBulkLibScopeFilter] = useState<'all' | 'astrology' | 'placement'>('all');
  const [bulkLifeArea, setBulkLifeArea] = useState('career');
  const [bulkLanguage, setBulkLanguage] = useState('');
  const [reclassifyingId, setReclassifyingId] = useState<string | null>(null);
  const [batchReclassifying, setBatchReclassifying] = useState(false);
  const [batchProgressLabel, setBatchProgressLabel] = useState('');
  const [approvingFilteredTopic, setApprovingFilteredTopic] = useState(false);

  // Quick edit modal / drawer
  const [activeVideo, setActiveVideo] = useState<any | null>(null);
  const [showPlayerModal, setShowPlayerModal] = useState(false);
  const [savingVideo, setSavingVideo] = useState(false);
  const [removedLibrarySlugs, setRemovedLibrarySlugs] = useState<string[]>([]);
  const [addedLibraryLinks, setAddedLibraryLinks] = useState<any[]>([]);
  const [newLinkSearch, setNewLinkSearch] = useState('');
  const [newLinkScopeFilter, setNewLinkScopeFilter] = useState<'all' | 'astrology' | 'placement'>('all');
  const [newLinkSlug, setNewLinkSlug] = useState('');
  const [newLinkScope, setNewLinkScope] = useState('direct');
  const [newLinkAscendant, setNewLinkAscendant] = useState('');
  const [newLinkTimeSec, setNewLinkTimeSec] = useState('');
  const [newLinkTimeLabel, setNewLinkTimeLabel] = useState('');

  // Sync mode when tab switches between Review Queue and Video Library
  useEffect(() => {
    setMode(defaultMode);
    setPubStatusFilter(defaultMode === 'review' ? 'needs_review' : '');
    setPage(1);
    setSelectedIds([]);
  }, [defaultMode]);

  const metaLoadedRef = useRef(false);

  const loadMetadata = useCallback(
    async (force = false) => {
      if (metaLoadedRef.current && !force) return;
      try {
        const token = await getAccessToken();
        const headers = { Authorization: `Bearer ${token}` };
        const [srcRes, libRes] = await Promise.all([
          fetch('/api/admin/knowledge/sources', { headers }),
          fetch('/api/admin/knowledge/libraries?compact=true', { headers }),
        ]);
        const [srcData, libData] = await Promise.all([
          srcRes.ok ? srcRes.json() : null,
          libRes.ok ? libRes.json() : null,
        ]);
        if (srcData) setSources(srcData.sources || []);
        if (libData) setLibraries(libData.libraries || []);
        if (srcData && libData) {
          metaLoadedRef.current = true;
        }
      } catch {
        // non-fatal metadata fetch failure; next explicit refresh can retry
      }
    },
    [getAccessToken]
  );

  useEffect(() => {
    void loadMetadata(false);
  }, [loadMetadata]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const token = await getAccessToken();
      const headers = { Authorization: `Bearer ${token}` };

      const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
      });
      if (searchQuery) params.set('search', searchQuery);
      if (pubStatusFilter) params.set('publicationStatus', pubStatusFilter);
      if (classificationFilter) params.set('classificationStatus', classificationFilter);
      if (selectedSourceId) params.set('sourceId', selectedSourceId);
      if (selectedLibraryId) params.set('libraryId', selectedLibraryId);
      if (traditionFilter) params.set('tradition', traditionFilter);
      if (lifeAreaFilter) params.set('lifeArea', lifeAreaFilter);
      if (availabilityFilter) params.set('availability', availabilityFilter);
      if (teachingScopeFilter) params.set('teachingScope', teachingScopeFilter);
      if (planetFilter) params.set('planet', planetFilter);
      if (houseFilter) params.set('house', houseFilter);
      if (signFilter) params.set('sign', signFilter);
      if (nakshatraFilter) params.set('nakshatra', nakshatraFilter);
      if (isShortFilter !== 'all') params.set('isShort', isShortFilter);
      if (contentChannelFilter) params.set('contentChannel', contentChannelFilter);

      const vidRes = await fetch(`/api/admin/knowledge/videos?${params.toString()}`, { headers });
      const vidData = vidRes.ok ? await vidRes.json() : { videos: [], total: 0 };

      setVideos(vidData.videos || []);
      setTotal(vidData.total || 0);
    } catch {
      setBanner({ type: 'error', message: 'Failed to load videos from registry.' });
    } finally {
      setLoading(false);
    }
  }, [
    getAccessToken,
    page,
    limit,
    searchQuery,
    pubStatusFilter,
    classificationFilter,
    selectedSourceId,
    selectedLibraryId,
    traditionFilter,
    lifeAreaFilter,
    availabilityFilter,
    teachingScopeFilter,
    planetFilter,
    houseFilter,
    signFilter,
    nakshatraFilter,
    isShortFilter,
    contentChannelFilter,
  ]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const matchesLibQuery = useCallback((l: any, query: string, scopeFilter: 'all' | 'astrology' | 'placement') => {
    const isAstrology = l.collection_scope === 'astrology';
    if (scopeFilter === 'astrology' && !isAstrology) return false;
    if (scopeFilter === 'placement' && isAstrology) return false;
    if (!query) return true;
    return (
      String(l.title || '').toLowerCase().includes(query) ||
      String(l.slug || '').toLowerCase().includes(query) ||
      String(l.theme_group || '').toLowerCase().includes(query)
    );
  }, []);

  const filterLibOptions = useMemo(() => {
    const q = filterLibSearch.trim().toLowerCase();
    const list = libraries.filter((l) => matchesLibQuery(l, q, 'all'));
    return list.slice(0, 150);
  }, [libraries, filterLibSearch, matchesLibQuery]);

  const bulkLibOptions = useMemo(() => {
    const q = bulkLibSearch.trim().toLowerCase();
    const list = libraries.filter((l) => matchesLibQuery(l, q, bulkLibScopeFilter));
    return list.slice(0, 150);
  }, [libraries, bulkLibSearch, bulkLibScopeFilter, matchesLibQuery]);

  const modalLibOptions = useMemo(() => {
    const q = newLinkSearch.trim().toLowerCase();
    const list = libraries.filter((l) => matchesLibQuery(l, q, newLinkScopeFilter));
    return list.slice(0, 150);
  }, [libraries, newLinkSearch, newLinkScopeFilter, matchesLibQuery]);

  const openQuickEditModal = (video: any) => {
    setActiveVideo({ ...video });
    setRemovedLibrarySlugs([]);
    setAddedLibraryLinks([]);
    setNewLinkSearch('');
    setNewLinkSlug('');
    setNewLinkScope('direct');
    setNewLinkAscendant('');
    setNewLinkTimeSec('');
    setNewLinkTimeLabel('');
    setShowPlayerModal(true);
  };

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(videos.map((v) => v.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleExecuteBulkAction = async () => {
    if (selectedIds.length === 0 || !bulkActionType) return;
    setBanner(null);
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/knowledge/videos/bulk', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          videoIds: selectedIds,
          action: bulkActionType,
          librarySlug: bulkLibrarySlug || undefined,
          lifeArea: bulkActionType === 'set_life_area' ? bulkLifeArea : undefined,
          language: bulkLanguage || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setSelectedIds([]);
        setBulkActionType('');
        setBanner({
          type: 'success',
          message: `Bulk action '${data.action || bulkActionType}' applied to ${data.affectedCount ?? selectedIds.length} videos.`,
        });
        await loadData();
      } else {
        setBanner({ type: 'error', message: data.error || 'Bulk action failed.' });
      }
    } catch {
      setBanner({ type: 'error', message: 'Bulk action failed.' });
    }
  };

  const handleBulkApproveFilteredTopic = async () => {
    if (!selectedLibraryId) return;
    setApprovingFilteredTopic(true);
    setBanner(null);
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/knowledge/videos/bulk', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          action: 'approve',
          applyToFilter: true,
          libraryId: selectedLibraryId,
          sourceId: selectedSourceId || undefined,
          includeLocked: false,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Failed bulk approving filtered topic');
      }
      setSelectedIds([]);
      setBanner({
        type: 'success',
        message: `Bulk approved ${data.updatedCount ?? data.affectedCount ?? 0} eligible video(s) across "${data.libraryTitle || 'Filtered Topic'}" (${data.skippedCount ?? 0} skipped).`,
      });
      await loadData();
    } catch (err) {
      setBanner({
        type: 'error',
        message: err instanceof Error ? err.message : 'Bulk filtered approval failed.',
      });
    } finally {
      setApprovingFilteredTopic(false);
    }
  };

  const handleReclassifyVideo = async (videoId: string) => {
    setReclassifyingId(videoId);
    setBanner(null);
    try {
      const token = await getAccessToken();
      const res = await fetch(`/api/admin/knowledge/videos/${videoId}/reclassify`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Reclassification failed.');
      }
      setBanner({
        type: 'success',
        message: `Reclassified video (${data.linkedCount ?? data.result?.libraryMatches?.length ?? 0} library link(s) saved).`,
      });
      await loadData();
    } catch (err) {
      setBanner({
        type: 'error',
        message: err instanceof Error ? err.message : 'Reclassification failed.',
      });
    } finally {
      setReclassifyingId(null);
    }
  };

  const handleBatchReclassifyAll = async () => {
    setBatchReclassifying(true);
    setBatchProgressLabel('Syncing taxonomy...');
    setBanner(null);
    try {
      const token = await getAccessToken();
      const syncRes = await fetch('/api/admin/knowledge/libraries/sync-taxonomy', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const syncData = await syncRes.json().catch(() => ({}));
      if (!syncRes.ok) {
        throw new Error(syncData.error || 'Taxonomy sync failed before batch reclassification.');
      }

      let offset = 0;
      let totalProcessed = 0;
      let totalUpdated = 0;
      let totalSkippedLocked = 0;
      let totalLinked = 0;

      for (let guard = 0; guard < 200; guard++) {
        const res = await fetch('/api/admin/knowledge/videos/reclassify-all', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            offset,
            limit: 100,
            onlyMissingLinks: false,
            includeExcluded: false,
            skipTaxonomySync: true,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || 'Batch reclassification failed.');
        }

        totalProcessed += Number(data.processedInBatch || 0);
        totalUpdated += Number(data.updatedVideos || 0);
        totalSkippedLocked += Number(data.skippedLocked || 0);
        totalLinked += Number(data.linkedPairs || 0);

        const totalVideos = Number(data.totalVideos || totalProcessed || 0);
        setBatchProgressLabel(
          `${Math.min(totalProcessed, totalVideos)}/${totalVideos} (${totalSkippedLocked} locked skipped)`
        );

        if (!data.hasMore) break;
        offset = Number(data.nextOffset || offset + 100);
      }

      setBanner({
        type: 'success',
        message: `Batch reclassification complete: processed ${totalProcessed} video(s), updated ${totalUpdated}, synced ${totalLinked} link(s), preserved ${totalSkippedLocked} manually locked video(s).`,
      });
      await loadData();
    } catch (err) {
      setBanner({
        type: 'error',
        message: err instanceof Error ? err.message : 'Batch reclassification failed.',
      });
    } finally {
      setBatchReclassifying(false);
      setBatchProgressLabel('');
    }
  };

  const handleAddLibraryLink = () => {
    if (!newLinkSlug) return;
    const libObj = libraries.find((l) => l.slug === newLinkSlug);
    const parsedTime = Number(newLinkTimeSec);
    const timestampsJson =
      newLinkTimeSec.trim() !== '' && !Number.isNaN(parsedTime) && parsedTime >= 0
        ? [{ timeSec: parsedTime, label: newLinkTimeLabel.trim() || 'Key Moment' }]
        : [];
    const linkEntry = {
      librarySlug: newLinkSlug,
      libraryTitle: libObj?.title || newLinkSlug,
      teachingScope: newLinkScope || 'direct',
      conditionJson: newLinkAscendant ? { ascendantSign: newLinkAscendant } : {},
      editorialRank: 100,
      isRecommendedStart: false,
      timestampsJson,
      editorialNote: '',
    };
    setRemovedLibrarySlugs((prev) => prev.filter((s) => s !== newLinkSlug));
    setAddedLibraryLinks((prev) => [...prev.filter((p) => p.librarySlug !== newLinkSlug), linkEntry]);
    if (
      libObj?.collection_scope === 'astrology' &&
      activeVideo &&
      (activeVideo.publication_status === 'imported' ||
        activeVideo.publication_status === 'classified' ||
        activeVideo.publication_status === 'needs_review')
    ) {
      setActiveVideo((prev: any) =>
        prev
          ? {
              ...prev,
              publication_status: 'approved',
              editorial_manual_lock: true,
            }
          : prev
      );
    }
    setNewLinkSlug('');
    setNewLinkAscendant('');
    setNewLinkTimeSec('');
    setNewLinkTimeLabel('');
  };

  const handleSaveVideoChanges = async () => {
    if (!activeVideo) return;
    setSavingVideo(true);
    setBanner(null);
    try {
      const token = await getAccessToken();
      const res = await fetch(`/api/admin/knowledge/videos/${activeVideo.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          publicationStatus: activeVideo.publication_status,
          language: activeVideo.language,
          editorialNotes: activeVideo.editorial_notes,
          isShort: Boolean(activeVideo.is_short),
          isHoroscopeOrEphemeral: Boolean(activeVideo.is_horoscope_or_ephemeral),
          editorialManualLock: Boolean(activeVideo.editorial_manual_lock),
          libraryLinks: addedLibraryLinks.length > 0 ? addedLibraryLinks : undefined,
          removeLibrarySlugs: removedLibrarySlugs.length > 0 ? removedLibrarySlugs : undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Failed to save video changes.');
      }
      setShowPlayerModal(false);
      setActiveVideo(null);
      setBanner({ type: 'success', message: 'Video editorial decisions saved.' });
      await loadData();
    } catch (err) {
      setBanner({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed saving video changes.',
      });
    } finally {
      setSavingVideo(false);
    }
  };

  const displayedModalLibraries = useMemo(() => {
    if (!activeVideo) return [];
    const existing = (activeVideo.libraries || [])
      .filter((l: any) => !removedLibrarySlugs.includes(l.library?.slug || ''))
      .filter((l: any) => !addedLibraryLinks.some((a) => a.librarySlug === l.library?.slug));

    const addedFormatted = addedLibraryLinks.map((a) => ({
      library: { slug: a.librarySlug, title: a.libraryTitle },
      teaching_scope: a.teachingScope,
      condition_json: a.conditionJson,
      timestamps_json: a.timestampsJson,
      isPendingAdd: true,
    }));
    return [...existing, ...addedFormatted];
  }, [activeVideo, removedLibrarySlugs, addedLibraryLinks]);

  return (
    <div className="space-y-6">
      {banner && (
        <div
          className={`p-4 rounded-2xl text-xs flex items-center justify-between gap-3 border ${
            banner.type === 'error'
              ? 'bg-[#A94438]/10 border-[#A94438]/20 text-[#A94438]'
              : 'bg-[#2D6A4F]/10 border-[#2D6A4F]/20 text-[#2D6A4F]'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {banner.type === 'error' ? (
              <AlertTriangle className="h-4 w-4 shrink-0" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            )}
            <span className="font-medium">{banner.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="p-1 rounded-lg hover:bg-black/5"
            aria-label="Dismiss banner"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Mode Toggle & Filters Bar */}
      <div className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/15 p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2 bg-[#F1ECE3] p-1.5 rounded-2xl">
            <button
              type="button"
              onClick={() => { setMode('review'); setPubStatusFilter('needs_review'); setPage(1); }}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
                mode === 'review' ? 'bg-[#3D3830] text-[#FAF7F2] shadow-sm' : 'text-[#5C5449] hover:text-[#3D3830]'
              }`}
            >
              Review Queue
            </button>
            <button
              type="button"
              onClick={() => { setMode('registry'); setPubStatusFilter(''); setPage(1); }}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
                mode === 'registry' ? 'bg-[#3D3830] text-[#FAF7F2] shadow-sm' : 'text-[#5C5449] hover:text-[#3D3830]'
              }`}
            >
              All Video Registry
            </button>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-72">
              <Search className="absolute left-3.5 top-3 h-4 w-4 text-[#8B8275]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
                placeholder="Search titles or video IDs..."
                className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] pl-10 pr-4 py-2 text-xs text-[#3D3830] focus:outline-none focus:ring-2 focus:ring-[#B8965A]/40"
              />
            </div>
            <button
              type="button"
              disabled={batchReclassifying}
              onClick={() => void handleBatchReclassifyAll()}
              className="px-3 py-2 rounded-xl bg-[#FAF7F2] hover:bg-[#EAE3D7] text-[#3D3830] text-xs font-semibold border border-[#3D3830]/15 transition-colors flex items-center gap-1.5 disabled:opacity-50 whitespace-nowrap"
              title="Re-run deterministic classifier across unlocked videos while preserving manual locks"
            >
              <Sparkles className={`h-3.5 w-3.5 text-[#B8965A] ${batchReclassifying ? 'animate-pulse' : ''}`} />
              <span>
                {batchReclassifying
                  ? `Reclassifying ${batchProgressLabel}`
                  : 'Batch Reclassify (Respect Locks)'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setShowMoreFilters((prev) => !prev)}
              className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                showMoreFilters
                  ? 'bg-[#3D3830] text-[#FAF7F2] border-[#3D3830]'
                  : 'bg-[#F1ECE3] text-[#3D3830] border-[#3D3830]/15 hover:bg-[#EAE3D7]'
              }`}
            >
              {showMoreFilters ? 'Less Filters' : 'More Filters'}
            </button>
            <button
              type="button"
              onClick={() => {
                void loadMetadata(true);
                void loadData();
              }}
              className="p-2 rounded-xl bg-[#F1ECE3] hover:bg-[#EAE3D7] text-[#3D3830] transition-colors"
              title="Refresh"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Primary Filter Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-2 border-t border-[#3D3830]/10">
          <div>
            <label className="block text-[11px] font-semibold text-[#8B8275] mb-1">Publication Status</label>
            <CustomSelect
              value={pubStatusFilter}
              onChange={(v) => { setPubStatusFilter(v); setPage(1); }}
              options={[
                { value: '', label: 'All Statuses' },
                { value: 'imported', label: 'Imported' },
                { value: 'classified', label: 'Classified' },
                { value: 'needs_review', label: 'Needs Review' },
                { value: 'approved', label: 'Approved' },
                { value: 'excluded', label: 'Excluded' },
                { value: 'unavailable', label: 'Unavailable' },
              ]}
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#8B8275] mb-1">Content Channel</label>
            <CustomSelect
              value={contentChannelFilter}
              onChange={(v) => { setContentChannelFilter(v); setPage(1); }}
              options={[
                { value: '', label: 'All Channels' },
                { value: 'personal_chart', label: 'Personal Chart' },
                { value: 'transit_evergreen', label: 'Transits (Evergreen)' },
                { value: 'transit_forecast', label: 'Transits (Forecasts)' },
                { value: 'cosmic_library', label: 'Cosmic Library' },
                { value: 'foundational', label: 'Foundational' },
              ]}
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#8B8275] mb-1">Source Filter</label>
            <CustomSelect
              value={selectedSourceId}
              onChange={(v) => { setSelectedSourceId(v); setPage(1); }}
              options={[
                { value: '', label: 'All Sources' },
                ...sources.map((s) => ({ value: s.id, label: s.title || s.youtube_source_id })),
              ]}
            />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1 gap-2">
              <label className="block text-[11px] font-semibold text-[#8B8275]">Library Assignment</label>
              <input
                type="text"
                value={filterLibSearch}
                onChange={(e) => setFilterLibSearch(e.target.value)}
                placeholder="Search..."
                className="w-24 rounded-md border border-[#3D3830]/15 bg-[#FAF7F2] px-2 py-0.5 text-[10px] text-[#3D3830]"
              />
            </div>
            <CustomSelect
              value={selectedLibraryId}
              onChange={(v) => { setSelectedLibraryId(v); setPage(1); }}
              options={[
                { value: '', label: 'All Libraries' },
                ...filterLibOptions.map((l) => ({
                  value: l.id,
                  label: l.collection_scope === 'astrology' ? `[Astrology] ${l.title}` : l.title,
                  hint:
                    l.collection_scope === 'astrology'
                      ? [l.theme_group || 'Astrology', l.slug].filter(Boolean).join(' · ')
                      : l.slug,
                })),
              ]}
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#8B8275] mb-1">Shorts Filter</label>
            <CustomSelect
              value={isShortFilter}
              onChange={(v) => { setIsShortFilter(v); setPage(1); }}
              options={[
                { value: 'all', label: 'Include Shorts & Longform' },
                { value: 'false', label: 'Hide Shorts (Longform Only)' },
                { value: 'true', label: 'Shorts Only' },
              ]}
            />
          </div>
        </div>

        {/* Advanced Astronomical & Editorial Filters */}
        {showMoreFilters && (
          <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-3 pt-3 border-t border-[#3D3830]/10">
            <div>
              <label className="block text-[11px] font-semibold text-[#8B8275] mb-1">Classification Status</label>
              <CustomSelect
                value={classificationFilter}
                onChange={(v) => { setClassificationFilter(v); setPage(1); }}
                options={[
                  { value: '', label: 'All Classification States' },
                  { value: 'unclassified', label: 'Unclassified' },
                  { value: 'matched_exact', label: 'Matched Exact' },
                  { value: 'matched_multi', label: 'Matched Multi' },
                  { value: 'ambiguous', label: 'Ambiguous' },
                  { value: 'unmapped', label: 'Unmapped' },
                  { value: 'conflict_playlist', label: 'Playlist Conflict' },
                ]}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#8B8275] mb-1">Tradition</label>
              <CustomSelect
                value={traditionFilter}
                onChange={(v) => { setTraditionFilter(v); setPage(1); }}
                options={[
                  { value: '', label: 'All Traditions' },
                  { value: 'vedic', label: 'Vedic Sidereal' },
                  { value: 'western', label: 'Western Tropical' },
                  { value: 'shared', label: 'Shared Foundations' },
                ]}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#8B8275] mb-1">Life Area</label>
              <CustomSelect
                value={lifeAreaFilter}
                onChange={(v) => { setLifeAreaFilter(v); setPage(1); }}
                options={LIFE_AREA_OPTIONS}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#8B8275] mb-1">YouTube Availability</label>
              <CustomSelect
                value={availabilityFilter}
                onChange={(v) => { setAvailabilityFilter(v); setPage(1); }}
                options={[
                  { value: '', label: 'All Availability' },
                  { value: 'available', label: 'Available' },
                  { value: 'unlisted', label: 'Unlisted' },
                  { value: 'private', label: 'Private' },
                  { value: 'deleted', label: 'Deleted' },
                  { value: 'embed_disabled', label: 'Embed Disabled' },
                ]}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#8B8275] mb-1">Teaching Scope</label>
              <CustomSelect
                value={teachingScopeFilter}
                onChange={(v) => { setTeachingScopeFilter(v); setPage(1); }}
                options={[
                  { value: '', label: 'All Scopes' },
                  { value: 'direct', label: 'Direct' },
                  { value: 'supportive', label: 'Supportive' },
                  { value: 'contextual', label: 'Contextual' },
                  { value: 'foundational', label: 'Foundational' },
                ]}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#8B8275] mb-1">Planet</label>
              <CustomSelect
                value={planetFilter}
                onChange={(v) => { setPlanetFilter(v); setPage(1); }}
                options={PLANET_OPTIONS}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#8B8275] mb-1">House</label>
              <CustomSelect
                value={houseFilter}
                onChange={(v) => { setHouseFilter(v); setPage(1); }}
                options={HOUSE_OPTIONS}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#8B8275] mb-1">Sign</label>
              <CustomSelect
                value={signFilter}
                onChange={(v) => { setSignFilter(v); setPage(1); }}
                options={SIGN_OPTIONS}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#8B8275] mb-1">Nakshatra</label>
              <CustomSelect
                value={nakshatraFilter}
                onChange={(v) => { setNakshatraFilter(v); setPage(1); }}
                options={[
                  { value: '', label: 'All Nakshatras' },
                  ...NAKSHATRA_LIST.map((n) => ({ value: n.toLowerCase(), label: n })),
                ]}
              />
            </div>
            <div className="flex items-end">
              <button
                type="button"
                onClick={() => {
                  setClassificationFilter('');
                  setTraditionFilter('');
                  setLifeAreaFilter('');
                  setAvailabilityFilter('');
                  setTeachingScopeFilter('');
                  setPlanetFilter('');
                  setHouseFilter('');
                  setSignFilter('');
                  setNakshatraFilter('');
                  setSelectedSourceId('');
                  setSelectedLibraryId('');
                  setContentChannelFilter('');
                  setSearchQuery('');
                  setPage(1);
                }}
                className="w-full py-2.5 rounded-xl bg-[#F1ECE3] hover:bg-[#EAE3D7] text-[#3D3830] text-xs font-semibold border border-[#3D3830]/15"
              >
                Reset All Filters
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Floating Bulk Action Toolbar */}
      {selectedIds.length > 0 && (
        <div className="sticky top-4 z-20 rounded-2xl bg-[#3D3830] text-[#FAF7F2] p-4 shadow-xl flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs font-bold">
            <span className="px-2 py-0.5 rounded-lg bg-[#B8965A] text-[#1F2229]">{selectedIds.length}</span>
            <span>Videos Selected</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <CustomSelect
              value={bulkActionType}
              onChange={setBulkActionType}
              placeholder="Select Bulk Action"
              variant="dark"
              size="sm"
              options={[
                { value: 'approve', label: 'Approve Selected' },
                { value: 'exclude', label: 'Exclude Selected' },
                { value: 'mark_needs_review', label: 'Mark Needs Review' },
                { value: 'assign_library', label: 'Assign to Library...' },
                { value: 'remove_library', label: 'Remove from Library...' },
                { value: 'set_life_area', label: 'Tag Life Area...' },
                { value: 'set_language', label: 'Set Language...' },
              ]}
            />

            {(bulkActionType === 'assign_library' || bulkActionType === 'remove_library') && (
              <div className="flex flex-wrap items-center gap-1.5">
                <div className="inline-flex items-center rounded-xl bg-[#4A453D] p-0.5 border border-white/15">
                  {(['all', 'astrology', 'placement'] as const).map((sc) => (
                    <button
                      key={sc}
                      type="button"
                      onClick={() => setBulkLibScopeFilter(sc)}
                      className={`px-2 py-1 rounded-lg text-[10px] font-bold transition-colors cursor-pointer ${
                        bulkLibScopeFilter === sc
                          ? 'bg-[#B8965A] text-[#1F2229]'
                          : 'text-[#FAF7F2]/80 hover:text-white'
                      }`}
                    >
                      {sc === 'all' ? 'All' : sc === 'astrology' ? 'Astrology' : 'Placements'}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={bulkLibSearch}
                  onChange={(e) => setBulkLibSearch(e.target.value)}
                  placeholder="Filter..."
                  className="rounded-xl bg-[#4A453D] text-white px-2.5 py-1.5 text-xs border border-white/25 focus:outline-none w-28"
                />
                <CustomSelect
                  value={bulkLibrarySlug}
                  onChange={setBulkLibrarySlug}
                  placeholder="Choose Library"
                  variant="dark"
                  size="sm"
                  minMenuWidth={300}
                  options={bulkLibOptions.map((l) => ({
                    value: l.slug,
                    label: l.collection_scope === 'astrology' ? `[Astrology] ${l.title}` : l.title,
                    hint:
                      l.collection_scope === 'astrology'
                        ? [l.theme_group || 'Astrology', l.slug].filter(Boolean).join(' · ')
                        : l.slug,
                  }))}
                />
              </div>
            )}

            {bulkActionType === 'set_life_area' && (
              <CustomSelect
                value={bulkLifeArea}
                onChange={setBulkLifeArea}
                variant="dark"
                size="sm"
                options={LIFE_AREA_OPTIONS.filter((o) => o.value !== '')}
              />
            )}

            {bulkActionType === 'set_language' && (
              <input
                type="text"
                value={bulkLanguage}
                onChange={(e) => setBulkLanguage(e.target.value)}
                placeholder="en, hi, etc."
                className="rounded-xl bg-[#4A453D] text-white px-3 py-1.5 text-xs border border-white/25 focus:outline-none w-24"
              />
            )}

            <button
              type="button"
              onClick={() => void handleExecuteBulkAction()}
              disabled={!bulkActionType}
              className="px-4 py-2 rounded-xl bg-[#B8965A] hover:bg-[#A6834E] text-[#1F2229] font-bold text-xs transition-colors shadow-sm disabled:opacity-50"
            >
              Apply Bulk Action
            </button>
          </div>
        </div>
      )}

      {/* Filtered Topic Bulk Approval Bar (across all pages, not capped at page checkboxes) */}
      {selectedLibraryId && (
        <div className="rounded-2xl bg-[#FDFBF7] border border-[#B8965A]/35 px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-xs">
          <div className="min-w-0 text-xs text-[#3D3830]">
            <span className="font-bold">Filtered Topic:</span>{' '}
            <span>{libraries.find((l) => l.id === selectedLibraryId)?.title || selectedLibraryId}</span>
            <span className="ml-2 text-[#8B8275]">
              (Approves eligible pending/classified videos across all pages; preserves excluded, unavailable &amp; locked records)
            </span>
          </div>
          <button
            type="button"
            disabled={approvingFilteredTopic}
            onClick={() => void handleBulkApproveFilteredTopic()}
            className="px-4 py-2 rounded-xl bg-[#2D6A4F] hover:bg-[#23533D] text-white text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>
              {approvingFilteredTopic
                ? 'Approving Topic...'
                : 'Bulk Approve All Eligible in Filtered Topic'}
            </span>
          </button>
        </div>
      )}

      {/* Videos List */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 px-2 text-xs text-[#8B8275]">
          <div>Showing page {page} of {Math.max(1, Math.ceil(total / limit))} ({total} total videos)</div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-semibold text-[#8B8275]">Per page</span>
              <div className="w-24">
                <CustomSelect
                  value={String(limit)}
                  onChange={(v) => {
                    const nextLimit = Number(v);
                    if (nextLimit === 25 || nextLimit === 50 || nextLimit === 100) {
                      setLimit(nextLimit);
                      setPage(1);
                      setSelectedIds([]);
                    }
                  }}
                  size="xs"
                  options={[
                    { value: '25', label: '25 / page' },
                    { value: '50', label: '50 / page' },
                    { value: '100', label: '100 / page' },
                  ]}
                />
              </div>
            </div>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={selectedIds.length === videos.length && videos.length > 0}
                onChange={handleSelectAll}
                className="h-4 w-4 rounded border-[#3D3830]/30 text-[#4A453D]"
              />
              <span className="font-semibold text-[#3D3830]">Select All on Page</span>
            </label>
          </div>
        </div>

        {loading ? (
          <div className="py-20 text-center text-[#8B8275]">Loading video registry...</div>
        ) : videos.length === 0 ? (
          <div className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/15 py-16 px-6 text-center space-y-3">
            <div className="text-sm font-bold text-[#3D3830]">
              {pubStatusFilter === 'needs_review'
                ? 'No videos currently waiting in Needs Review'
                : 'No videos matched the current filters'}
            </div>
            <p className="text-xs text-[#5C5449] max-w-md mx-auto">
              {pubStatusFilter === 'needs_review'
                ? 'Videos that matched libraries clearly during import go directly to Classified in the Video Library, or an active background import may still be processing.'
                : 'Try resetting active filters or switching to view all imported statuses.'}
            </p>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-2">
              {pubStatusFilter === 'needs_review' && (
                <button
                  type="button"
                  onClick={() => {
                    setPubStatusFilter('');
                    setMode('registry');
                    setPage(1);
                  }}
                  className="px-4 py-2 rounded-xl bg-[#4A453D] hover:bg-[#38342E] text-[#FAF7F2] text-xs font-semibold transition-colors"
                >
                  View All Imported & Classified Videos
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  void loadMetadata(true);
                  void loadData();
                }}
                className="px-4 py-2 rounded-xl bg-[#F1ECE3] hover:bg-[#EAE3D7] text-[#3D3830] text-xs font-semibold border border-[#3D3830]/15 transition-colors"
              >
                Refresh List
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {videos.map((v) => {
              const isSelected = selectedIds.includes(v.id);
              const evidence = v.classification_evidence_json || {};
              const conflictReason = evidence.playlistConflictReason || evidence.conflictWarning;
              const durationLabel = formatDuration(v.duration_sec);

              return (
                <div
                  key={v.id}
                  className={`rounded-3xl bg-[#FDFBF7] border transition-all p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 ${
                    isSelected ? 'border-[#B8965A] ring-2 ring-[#B8965A]/20 bg-[#FAF7F2]' : 'border-[#3D3830]/15 hover:border-[#3D3830]/30'
                  }`}
                >
                  <div className="flex items-start gap-4 min-w-0 flex-1">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => handleToggleSelect(v.id)}
                      className="mt-1 h-4 w-4 rounded border-[#3D3830]/30 text-[#4A453D]"
                    />

                    {/* Thumbnail */}
                    <div className="relative shrink-0 w-32 h-20 rounded-2xl bg-[#3D3830]/10 overflow-hidden border border-[#3D3830]/10">
                      <img
                        src={v.thumbnail_url || `https://i.ytimg.com/vi/${v.youtube_video_id}/hqdefault.jpg`}
                        alt={v.title}
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => openQuickEditModal(v)}
                        className="absolute inset-0 bg-black/30 hover:bg-black/50 flex items-center justify-center text-white transition-colors"
                      >
                        <Play className="h-6 w-6 fill-white" />
                      </button>
                      {durationLabel && (
                        <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/75 text-white font-mono text-[10px]">
                          {durationLabel}
                        </span>
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                          v.publication_status === 'approved'
                            ? 'bg-[#2D6A4F]/10 text-[#2D6A4F]'
                            : v.publication_status === 'needs_review'
                            ? 'bg-[#B8965A]/15 text-[#8B6528]'
                            : v.publication_status === 'excluded' || v.publication_status === 'unavailable'
                            ? 'bg-[#A94438]/10 text-[#A94438]'
                            : 'bg-[#8B8275]/15 text-[#5C5449]'
                        }`}>
                          {v.publication_status}
                        </span>

                        {v.classification_status && (
                          <span className="px-2 py-0.5 rounded-md bg-[#F1ECE3] text-[#5C5449] text-[10px] font-semibold">
                            {v.classification_status}
                          </span>
                        )}

                        {v.content_channel && (
                          <span className="px-2 py-0.5 rounded-md bg-[#B8965A]/12 text-[#5C5449] font-mono text-[10px] font-semibold border border-[#B8965A]/25">
                            {v.content_channel}
                          </span>
                        )}

                        {v.applicability_json?.mode && (
                          <span className="px-2 py-0.5 rounded-md bg-[#FAF7F2] text-[#8B8275] font-mono text-[10px] border border-[#3D3830]/10">
                            {v.applicability_json.mode}
                          </span>
                        )}

                        {v.yt_availability && v.yt_availability !== 'ok' && v.yt_availability !== 'available' && (
                          <span className="px-2 py-0.5 rounded-md bg-[#A94438]/10 text-[#A94438] text-[10px] font-bold uppercase">
                            {v.yt_availability}
                          </span>
                        )}

                        {v.editorial_manual_lock && (
                          <span className="flex items-center gap-1 text-[10px] text-[#2D6A4F] font-bold bg-[#2D6A4F]/10 px-2 py-0.5 rounded-md">
                            <Lock className="h-3 w-3" /> Locked
                          </span>
                        )}

                        <span className="text-[11px] text-[#8B8275] font-mono">{v.youtube_video_id}</span>
                        {v.language && (
                          <span className="text-[10px] uppercase font-mono text-[#8B8275]">[{v.language}]</span>
                        )}
                      </div>

                      <h4 className="text-sm font-bold text-[#3D3830] line-clamp-1">{v.title}</h4>
                      <p className="text-xs text-[#5C5449] line-clamp-1">{v.channel_title || 'Unknown Channel'}</p>

                      {conflictReason && (
                        <div className="p-2 rounded-xl bg-[#B8965A]/15 border border-[#B8965A]/30 text-[#7A3E36] text-[11px] flex items-center gap-2">
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                          <span>Playlist vs. Title Conflict: {String(conflictReason)}</span>
                        </div>
                      )}

                      {v.publication_status === 'needs_review' && (
                        <div className="p-2 rounded-xl bg-[#B8965A]/10 border border-[#B8965A]/25 text-[#5C5449] text-[11px]">
                          <span className="font-semibold text-[#7A3E36]">Fail-closed reason: </span>
                          {v.applicability_json?.predicateSummary ||
                            evidence.explanation ||
                            `Held for manual review (${v.classification_status || 'ambiguous'}).`}
                        </div>
                      )}

                      {v.publication_status !== 'needs_review' &&
                        (v.applicability_json?.predicateSummary || evidence.explanation) && (
                          <p className="text-[11px] text-[#8B8275] line-clamp-1">
                            {String(v.applicability_json?.predicateSummary || evidence.explanation)}
                          </p>
                        )}

                      {/* Linked Libraries Chips */}
                      <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                        {v.libraries?.map((l: any, idx: number) => (
                          <span
                            key={idx}
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-medium ${
                              l.library?.collection_scope === 'astrology'
                                ? 'bg-[#B8965A]/15 text-[#3D3830] border border-[#B8965A]/30'
                                : 'bg-[#F1ECE3] text-[#3D3830]'
                            }`}
                          >
                            <Bookmark className="h-3 w-3 text-[#B8965A]" />
                            {l.library?.collection_scope === 'astrology' ? '[Astrology] ' : ''}
                            {l.library?.title || l.library?.slug}
                            {l.teaching_scope && (
                              <span className="text-[9px] text-[#8B8275] uppercase">({l.teaching_scope})</span>
                            )}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
                    {!v.editorial_manual_lock && (
                      <button
                        type="button"
                        disabled={reclassifyingId === v.id}
                        onClick={() => void handleReclassifyVideo(v.id)}
                        className="px-3 py-2 rounded-xl bg-[#FAF7F2] hover:bg-[#F1ECE3] text-[#5C5449] font-semibold text-xs transition-colors flex items-center gap-1.5 border border-[#3D3830]/15 disabled:opacity-50"
                        title="Re-run deterministic classifier"
                      >
                        <Sparkles className={`h-3.5 w-3.5 ${reclassifyingId === v.id ? 'animate-pulse text-[#B8965A]' : ''}`} />
                        {reclassifyingId === v.id ? 'Running...' : 'Reclassify'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openQuickEditModal(v)}
                      className="px-4 py-2 rounded-xl bg-[#F1ECE3] hover:bg-[#EAE3D7] text-[#3D3830] font-semibold text-xs transition-colors flex items-center gap-1.5 border border-[#3D3830]/15"
                    >
                      <SlidersHorizontal className="h-3.5 w-3.5" /> Quick Edit & Review
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {total > limit && (
          <div className="flex items-center justify-center gap-3 pt-4">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="p-2.5 rounded-xl bg-[#FDFBF7] border border-[#3D3830]/15 text-[#3D3830] disabled:opacity-40 hover:bg-[#FAF7F2]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="text-xs font-semibold text-[#5C5449]">Page {page} of {Math.ceil(total / limit)}</span>
            <button
              type="button"
              disabled={page >= Math.ceil(total / limit)}
              onClick={() => setPage((p) => p + 1)}
              className="p-2.5 rounded-xl bg-[#FDFBF7] border border-[#3D3830]/15 text-[#3D3830] disabled:opacity-40 hover:bg-[#FAF7F2]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      {/* Quick Edit & Player Modal */}
      {showPlayerModal && activeVideo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#3D3830]/40 backdrop-blur-sm p-4">
          <div className="w-full max-w-4xl rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/15 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#3D3830]/10 bg-[#F1ECE3]/70">
              <h3 className="text-base font-bold text-[#3D3830] truncate">{activeVideo.title}</h3>
              <button
                type="button"
                onClick={() => { setShowPlayerModal(false); setActiveVideo(null); }}
                className="p-2 rounded-xl hover:bg-[#3D3830]/15 text-[#5C5449]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-6 flex-1">
              {/* YouTube No-Cookie Embed Player (Loaded on demand, zero dangerouslySetInnerHTML) */}
              <div className="aspect-video w-full rounded-2xl bg-[#25221E] overflow-hidden shadow-inner border border-[#3D3830]/20">
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${activeVideo.youtube_video_id}`}
                  title={activeVideo.title}
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#5C5449] mb-1">Publication Status</label>
                      <CustomSelect
                        value={activeVideo.publication_status}
                        onChange={(v) => setActiveVideo({ ...activeVideo, publication_status: v })}
                        options={[
                          { value: 'imported', label: 'Imported' },
                          { value: 'classified', label: 'Classified' },
                          { value: 'needs_review', label: 'Needs Review' },
                          { value: 'approved', label: 'Approved' },
                          { value: 'excluded', label: 'Excluded' },
                          { value: 'unavailable', label: 'Unavailable' },
                        ]}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#5C5449] mb-1">Language Code</label>
                      <input
                        type="text"
                        value={activeVideo.language || 'en'}
                        onChange={(e) => setActiveVideo({ ...activeVideo, language: e.target.value })}
                        placeholder="en, hi, etc."
                        className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2.5 text-xs text-[#3D3830]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#5C5449] mb-1">Editorial Notes</label>
                    <textarea
                      rows={3}
                      value={activeVideo.editorial_notes || ''}
                      onChange={(e) => setActiveVideo({ ...activeVideo, editorial_notes: e.target.value })}
                      className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] p-3 text-xs text-[#3D3830]"
                    />
                  </div>

                  <div className="space-y-2 pt-1">
                    <label className="flex items-center gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(activeVideo.is_short)}
                        onChange={(e) => setActiveVideo({ ...activeVideo, is_short: e.target.checked })}
                        className="h-4 w-4 rounded border-[#3D3830]/30 text-[#4A453D]"
                      />
                      <span className="text-xs font-medium text-[#3D3830]">Mark as YouTube Short</span>
                    </label>
                    <label className="flex items-center gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(activeVideo.is_horoscope_or_ephemeral)}
                        onChange={(e) => setActiveVideo({ ...activeVideo, is_horoscope_or_ephemeral: e.target.checked })}
                        className="h-4 w-4 rounded border-[#3D3830]/30 text-[#4A453D]"
                      />
                      <span className="text-xs font-medium text-[#3D3830]">Ephemeral / Daily Horoscope Forecast</span>
                    </label>
                    <label className="flex items-center gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(activeVideo.editorial_manual_lock)}
                        onChange={(e) => setActiveVideo({ ...activeVideo, editorial_manual_lock: e.target.checked })}
                        className="h-4 w-4 rounded border-[#3D3830]/30 text-[#4A453D]"
                      />
                      <span className="text-xs font-semibold text-[#3D3830]">Lock Editorial Decisions (Prevent Auto-Reclassify)</span>
                    </label>
                  </div>
                </div>

                {/* Linked Libraries Manager */}
                <div className="space-y-4 bg-[#FAF7F2] p-4 rounded-2xl border border-[#3D3830]/10">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-[#3D3830] uppercase tracking-wider">
                      Linked Libraries ({displayedModalLibraries.length})
                    </h4>
                  </div>

                  <div className="space-y-2 max-h-44 overflow-y-auto">
                    {displayedModalLibraries.length === 0 ? (
                      <div className="text-xs text-[#8B8275] py-4 text-center">No libraries assigned yet.</div>
                    ) : (
                      displayedModalLibraries.map((l: any, idx: number) => {
                        const slug = l.library?.slug || '';
                        const asc = l.condition_json?.ascendantSign;
                        const tsCount = Array.isArray(l.timestamps_json) ? l.timestamps_json.length : 0;
                        return (
                          <div key={`${slug}-${idx}`} className="flex items-center justify-between p-2.5 rounded-xl bg-[#FDFBF7] border border-[#3D3830]/10 text-xs gap-2">
                            <div className="min-w-0 flex-1">
                              <div className="font-semibold text-[#3D3830] truncate">{l.library?.title || slug}</div>
                              <div className="flex items-center gap-2 text-[10px] text-[#8B8275]">
                                <span className="uppercase">{l.teaching_scope}</span>
                                {asc && <span>• Asc: {asc}</span>}
                                {tsCount > 0 && (
                                  <span className="inline-flex items-center gap-0.5 text-[#B8965A]">
                                    <Clock className="h-2.5 w-2.5" /> {tsCount} timestamp(s)
                                  </span>
                                )}
                                {l.isPendingAdd && <span className="text-[#2D6A4F] font-semibold">• Pending Save</span>}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                if (l.isPendingAdd) {
                                  setAddedLibraryLinks((prev) => prev.filter((a) => a.librarySlug !== slug));
                                } else if (slug) {
                                  setRemovedLibrarySlugs((prev) => [...prev, slug]);
                                }
                              }}
                              className="p-1.5 rounded-lg hover:bg-[#A94438]/10 text-[#A94438]"
                              title="Remove link"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* Add New Library Link */}
                  <div className="pt-3 border-t border-[#3D3830]/10 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-[#5C5449]">Assign Library</span>
                      <div className="flex items-center gap-1.5">
                        <div className="inline-flex items-center rounded-lg bg-[#F1ECE3] p-0.5 border border-[#3D3830]/10">
                          {(['all', 'astrology', 'placement'] as const).map((sc) => (
                            <button
                              key={sc}
                              type="button"
                              onClick={() => setNewLinkScopeFilter(sc)}
                              className={`px-2 py-0.5 rounded-md text-[10px] font-semibold transition-colors cursor-pointer ${
                                newLinkScopeFilter === sc
                                  ? 'bg-[#3D3830] text-[#FAF7F2]'
                                  : 'text-[#5C5449] hover:text-[#3D3830]'
                              }`}
                            >
                              {sc === 'all' ? 'All' : sc === 'astrology' ? 'Astrology' : 'Placement'}
                            </button>
                          ))}
                        </div>
                        <input
                          type="text"
                          value={newLinkSearch}
                          onChange={(e) => setNewLinkSearch(e.target.value)}
                          placeholder="Search libraries..."
                          className="w-32 rounded-lg border border-[#3D3830]/15 bg-[#FDFBF7] px-2.5 py-1 text-[11px] text-[#3D3830]"
                        />
                      </div>
                    </div>
                    <CustomSelect
                      value={newLinkSlug}
                      onChange={setNewLinkSlug}
                      placeholder="Select target library or Astrology collection..."
                      size="sm"
                      options={modalLibOptions.map((l) => ({
                        value: l.slug,
                        label: l.collection_scope === 'astrology' ? `[Astrology] ${l.title}` : l.title,
                        hint:
                          l.collection_scope === 'astrology'
                            ? [l.theme_group || 'Astrology', l.slug].filter(Boolean).join(' · ')
                            : l.slug,
                      }))}
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <CustomSelect
                        value={newLinkScope}
                        onChange={setNewLinkScope}
                        size="xs"
                        options={[
                          { value: 'direct', label: 'Scope: Direct' },
                          { value: 'supportive', label: 'Scope: Supportive' },
                          { value: 'contextual', label: 'Scope: Contextual' },
                          { value: 'foundational', label: 'Scope: Foundational' },
                        ]}
                      />
                      <CustomSelect
                        value={newLinkAscendant}
                        onChange={setNewLinkAscendant}
                        size="xs"
                        options={[
                          { value: '', label: 'Any Ascendant' },
                          ...SIGN_OPTIONS.filter((s) => s.value !== ''),
                        ]}
                      />
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <input
                        type="number"
                        min={0}
                        value={newLinkTimeSec}
                        onChange={(e) => setNewLinkTimeSec(e.target.value)}
                        placeholder="Start sec (opt)"
                        className="rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-2.5 py-1.5 text-[11px] text-[#3D3830]"
                      />
                      <input
                        type="text"
                        value={newLinkTimeLabel}
                        onChange={(e) => setNewLinkTimeLabel(e.target.value)}
                        placeholder="Topic label (opt)"
                        className="col-span-2 rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-2.5 py-1.5 text-[11px] text-[#3D3830]"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={!newLinkSlug}
                      onClick={handleAddLibraryLink}
                      className="w-full py-2 rounded-xl bg-[#F1ECE3] hover:bg-[#EAE3D7] text-[#3D3830] font-semibold text-xs border border-[#3D3830]/15 flex items-center justify-center gap-1.5 disabled:opacity-50"
                    >
                      <Plus className="h-3.5 w-3.5" /> Stage Library Assignment
                    </button>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-[#3D3830]/10 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => { setShowPlayerModal(false); setActiveVideo(null); }}
                  className="px-5 py-2.5 rounded-xl bg-[#F1ECE3] text-[#3D3830] font-semibold text-xs"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={savingVideo}
                  onClick={() => void handleSaveVideoChanges()}
                  className="px-6 py-2.5 rounded-xl bg-[#4A453D] hover:bg-[#38342E] text-[#FAF7F2] font-semibold text-xs shadow-md disabled:opacity-50"
                >
                  {savingVideo ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
export default KnowledgeReviewAndVideos;
